package app.kerno

import android.Manifest
import android.app.Activity
import android.app.ActivityManager
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.Build
import android.os.PowerManager
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.OpenableColumns
import android.provider.Settings
import android.util.Base64
import android.view.WindowManager
import android.webkit.MimeTypeMap
import android.webkit.WebView
import androidx.activity.result.ActivityResult
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.core.view.WindowInsetsControllerCompat
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.io.ByteArrayOutputStream
import java.io.File
import org.json.JSONArray
import org.json.JSONObject

/** What Kerno asks Android for. src/phone.rs is the other end. */
@TauriPlugin
class KernoPlugin(private val activity: Activity) : Plugin(activity) {
  private val finger = Fingerprint(activity)
  private var wifi: WifiManager.MulticastLock? = null
  /** What another app has shared, or the notification that was touched, until the page takes it. */
  private var news: Intent? = null

  override fun load(webView: WebView) {
    Page.web = webView
    keep(activity.intent)
    // the page stops the AI when the phone gets too hot
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) try {
      power().addThermalStatusListener(activity.mainExecutor) { s -> Page.tell("heat", JSONObject().put("s", s)) }
    } catch (e: Exception) {}
  }

  override fun onNewIntent(intent: Intent) {
    keep(intent)
    Page.tell("news")
  }

  private fun keep(i: Intent?) {
    // opened again from the list of recent apps, the same intent comes back: it was already dealt with
    if (i == null || i.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
    if (i.action == Intent.ACTION_SEND || i.action == Intent.ACTION_SEND_MULTIPLE || i.action == Reminders.OPEN) news = i
  }

  // the other devices say where they are with messages to the whole wifi, which Android throws away without this
  override fun onResume(activity: AppCompatActivity) {
    try {
      val w = activity.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
      wifi = w.createMulticastLock("kerno").apply { setReferenceCounted(false); acquire() }
    } catch (e: Exception) {}
    Page.tell("front")
  }

  override fun onPause(activity: AppCompatActivity) {
    try { wifi?.release() } catch (e: Exception) {}
    wifi = null
    Page.tell("back")
  }

  private fun ok(v: Boolean) = JSObject().apply { put("ok", v) }

  @Command
  fun about(invoke: Invoke) {
    val name = try { Settings.Global.getString(activity.contentResolver, Settings.Global.DEVICE_NAME) } catch (e: Exception) { null }
    invoke.resolve(JSObject().apply {
      put("name", name ?: Build.MODEL)
      put("android", Build.VERSION.RELEASE)
      put("top", Page.top.toDouble())
      put("bottom", Page.bottom.toDouble())
    })
  }

  /** The icons of the bars of the system, dark on a light page and light on a dark one. */
  @Command
  fun bars(invoke: Invoke) {
    val dark = invoke.getArgs().optBoolean("dark")
    activity.runOnUiThread {
      WindowInsetsControllerCompat(activity.window, activity.window.decorView).apply {
        isAppearanceLightStatusBars = !dark
        isAppearanceLightNavigationBars = !dark
      }
      activity.window.decorView.setBackgroundColor(activity.getColor(if (dark) R.color.page_dark else R.color.page_light))
    }
    invoke.resolve()
  }

  /** A small vibration, with the touches that the motor of each phone knows how to make. src/app/buzz.js says when. It goes as
   *  what an app plays, not as the touch of the system, which many people have off without knowing: Kerno has its own setting. */
  @Command
  fun buzz(invoke: Invoke) {
    val v = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) (activity.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
    else @Suppress("DEPRECATION") (activity.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator)
    if (!v.hasVibrator()) return invoke.resolve(ok(false))
    val e = touch(v, invoke.getArgs().optString("k"))
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) v.vibrate(e, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA))
    else @Suppress("DEPRECATION") v.vibrate(e, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).build())
    invoke.resolve(ok(true))
  }

  private fun touch(v: Vibrator, k: String): VibrationEffect {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && k == "ok") {
      val up = VibrationEffect.Composition.PRIMITIVE_TICK
      val end = VibrationEffect.Composition.PRIMITIVE_CLICK
      if (v.areAllPrimitivesSupported(up, end)) return VibrationEffect.startComposition().addPrimitive(up, 0.6f).addPrimitive(end, 1f, 70).compose()
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      val id = when (k) {
        "hold" -> VibrationEffect.EFFECT_HEAVY_CLICK
        "no" -> VibrationEffect.EFFECT_DOUBLE_CLICK
        "tick" -> VibrationEffect.EFFECT_TICK
        else -> VibrationEffect.EFFECT_CLICK
      }
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R || v.areEffectsSupported(id)[0] != Vibrator.VIBRATION_EFFECT_SUPPORT_NO) return VibrationEffect.createPredefined(id)
    }
    return when (k) {
      "hold" -> VibrationEffect.createOneShot(30, VibrationEffect.DEFAULT_AMPLITUDE)
      "no" -> VibrationEffect.createWaveform(longArrayOf(0, 20, 60, 20), -1)
      "ok" -> VibrationEffect.createWaveform(longArrayOf(0, 12, 50, 22), -1)
      "tick" -> VibrationEffect.createOneShot(10, VibrationEffect.DEFAULT_AMPLITUDE)
      else -> VibrationEffect.createOneShot(15, VibrationEffect.DEFAULT_AMPLITUDE)
    }
  }

  private fun power() = activity.getSystemService(Context.POWER_SERVICE) as PowerManager

  /** How hot the phone is, and why Kerno was closed the last time (ApplicationExitInfo), if it was being used. */
  @Command
  fun health(invoke: Invoke) {
    val r = JSObject()
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) r.put("heat", power().currentThermalStatus)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        val m = activity.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        m.getHistoricalProcessExitReasons(null, 0, 8).firstOrNull { it.processName == activity.packageName }?.let {
          r.put("why", it.reason)
          r.put("front", it.importance <= ActivityManager.RunningAppProcessInfo.IMPORTANCE_VISIBLE)
        }
      }
    } catch (e: Exception) {}
    invoke.resolve(r)
  }

  @Command
  fun awake(invoke: Invoke) {
    val on = invoke.getArgs().optBoolean("on")
    activity.runOnUiThread {
      if (on) activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }
    invoke.resolve()
  }

  @Command
  fun open(invoke: Invoke) {
    try {
      activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(invoke.getArgs().getString("url"))))
      invoke.resolve()
    } catch (e: ActivityNotFoundException) {
      invoke.reject("No se pudo abrir el enlace")
    }
  }

  @Command
  fun copy(invoke: Invoke) {
    val t = invoke.getArgs().optString("text")
    activity.runOnUiThread {
      activity.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Kerno", t))
      invoke.resolve()
    }
  }

  // ---------- reminders ----------

  @Command
  fun plan(invoke: Invoke) {
    Reminders.plan(activity, invoke.getArgs().optJSONArray("next") ?: JSONArray())
    invoke.resolve()
  }

  @Command
  fun notice(invoke: Invoke) {
    val a = invoke.getArgs()
    Reminders.show(activity, a.optString("id"), a.optString("title"), a.optString("body"))
    invoke.resolve()
  }

  /** Whether notifications are allowed. With `ask`, it asks if it has not been said yet. */
  @Command
  fun notices(invoke: Invoke) {
    val ask = invoke.getArgs().optBoolean("ask")
    if (!ask || Reminders.allowed(activity) || Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
      invoke.resolve(ok(Reminders.allowed(activity)))
      return
    }
    activity.runOnUiThread {
      (activity as MainActivity).requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS)) {
        invoke.resolve(ok(Reminders.allowed(activity)))
      }
    }
  }

  // ---------- files ----------

  private fun mime(name: String): String =
    MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase()) ?: "application/octet-stream"

  @Command
  fun save(invoke: Invoke) {
    val name = invoke.getArgs().optString("name")
    val i = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime(name)).putExtra(Intent.EXTRA_TITLE, name)
    startActivityForResult(invoke, i, "saved")
  }

  @ActivityCallback
  fun saved(invoke: Invoke, result: ActivityResult) {
    val to = result.data?.data
    if (result.resultCode != Activity.RESULT_OK || to == null) {
      invoke.resolve(ok(false))
      return
    }
    val from = File(invoke.getArgs().optString("path"))
    Thread {
      try {
        activity.contentResolver.openOutputStream(to, "wt")!!.use { out -> from.inputStream().use { it.copyTo(out) } }
        invoke.resolve(ok(true))
      } catch (e: Exception) {
        invoke.reject(e.message ?: "?")
      }
    }.start()
  }

  /** Gives a text or a file to another app. */
  @Command
  fun share(invoke: Invoke) {
    val a = invoke.getArgs()
    val i = Intent(Intent.ACTION_SEND)
    val name = a.optString("name")
    if (name.isEmpty()) {
      i.setType("text/plain").putExtra(Intent.EXTRA_TEXT, a.optString("text"))
    } else {
      val dir = File(activity.cacheDir, "share").apply { deleteRecursively(); mkdirs() }
      val f = File(dir, name.replace(Regex("[\\\\/:*?\"<>|]"), " ").take(120))
      f.writeBytes(Base64.decode(a.optString("b64"), Base64.DEFAULT))
      val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.fileprovider", f)
      i.setType(mime(name)).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      i.clipData = ClipData.newRawUri(name, uri)
    }
    if (a.optString("title").isNotEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, a.optString("title"))
    activity.runOnUiThread {
      activity.startActivity(Intent.createChooser(i, null))
      invoke.resolve()
    }
  }

  // ---------- what comes from outside ----------

  private fun fileOf(u: Uri): JSONObject? = try {
    // only what other apps hand over: never a file of our own that somebody else points to
    require(u.scheme == "content" && u.authority?.startsWith(activity.packageName) != true)
    var name = "archivo"
    activity.contentResolver.query(u, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) name = it.getString(0) ?: name }
    val out = ByteArrayOutputStream()
    activity.contentResolver.openInputStream(u)!!.use { s ->
      val buf = ByteArray(1 shl 16)
      while (true) {
        val n = s.read(buf)
        if (n < 0) break
        out.write(buf, 0, n)
        require(out.size() <= 25 shl 20)
      }
    }
    JSONObject().put("name", name).put("mime", activity.contentResolver.getType(u) ?: "").put("b64", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP))
  } catch (e: Exception) { null }

  /** What the page has not seen yet: something shared, the notification that was touched, or tasks marked as done on one. */
  @Command
  fun taken(invoke: Invoke) {
    val i = news
    news = null
    Thread {
      val r = JSObject()
      r.put("acts", Reminders.takeActs(activity))
      if (i?.action == Reminders.OPEN) r.put("open", i.getStringExtra("id"))
      if (i?.action == Intent.ACTION_SEND || i?.action == Intent.ACTION_SEND_MULTIPLE) {
        val s = JSONObject()
        s.put("text", i.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString() ?: "")
        s.put("title", i.getStringExtra(Intent.EXTRA_SUBJECT) ?: "")
        @Suppress("DEPRECATION")
        val uris: List<Uri> =
          if (i.action == Intent.ACTION_SEND) listOfNotNull(i.getParcelableExtra<Uri>(Intent.EXTRA_STREAM))
          else i.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM) ?: listOf()
        val files = JSONArray()
        var lost = maxOf(0, uris.size - 10)
        for (u in uris.take(10)) { val f = fileOf(u); if (f != null) files.put(f) else lost++ }
        s.put("files", files)
        s.put("lost", lost)
        r.put("shared", s)
      }
      invoke.resolve(r)
    }.start()
  }

  // ---------- fingerprint ----------

  @Command
  fun bioReady(invoke: Invoke) {
    invoke.resolve(JSObject().apply { put("can", finger.can()); put("has", finger.has()) })
  }

  @Command
  fun bioSave(invoke: Invoke) {
    val a = invoke.getArgs()
    activity.runOnUiThread {
      try {
        finger.save(a.getString("secret"), a.optString("title"), a.optString("cancel")) { invoke.resolve(ok(it)) }
      } catch (e: Exception) {
        finger.clear()
        invoke.resolve(ok(false))
      }
    }
  }

  @Command
  fun bioOpen(invoke: Invoke) {
    val a = invoke.getArgs()
    activity.runOnUiThread {
      finger.open(a.optString("title"), a.optString("cancel")) { s ->
        invoke.resolve(JSObject().apply { if (s != null) put("secret", s) })
      }
    }
  }

  @Command
  fun bioClear(invoke: Invoke) {
    finger.clear()
    invoke.resolve()
  }

  // ---------- new versions ----------

  @Command
  fun install(invoke: Invoke) {
    val apk = File(invoke.getArgs().optString("path"))
    Thread {
      try {
        if (Updates.install(activity, apk)) invoke.resolve() else invoke.reject("allow")
      } catch (e: Exception) {
        invoke.reject(e.message ?: "?")
      }
    }.start()
  }
}
