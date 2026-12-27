package app.kerno

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.provider.Settings
import java.io.File

/**
 * Installs a new version that Kerno has already downloaded and checked (src/update.rs). Android asks the person the first
 * time, and from then on it lets Kerno update itself.
 */
object Updates {
  /** False when Android still has to be told that Kerno may install: its settings are open now. */
  fun install(a: Activity, apk: File): Boolean {
    if (!a.packageManager.canRequestPackageInstalls()) {
      a.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${a.packageName}")))
      return false
    }
    val pi = a.packageManager.packageInstaller
    val p = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
    p.setAppPackageName(a.packageName)
    p.setSize(apk.length())
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
    }
    val id = pi.createSession(p)
    pi.openSession(id).use { s ->
      s.openWrite("kerno.apk", 0, apk.length()).use { out ->
        apk.inputStream().use { it.copyTo(out) }
        s.fsync(out)
      }
      // the system adds its answer to this intent, so it cannot be immutable; it only goes to our own receiver
      val mutable = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
      val back = Intent(a, InstallReceiver::class.java).setPackage(a.packageName)
      s.commit(PendingIntent.getBroadcast(a, id, back, PendingIntent.FLAG_UPDATE_CURRENT or mutable).intentSender)
    }
    return true
  }
}

class InstallReceiver : BroadcastReceiver() {
  override fun onReceive(c: Context, i: Intent) {
    when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
      PackageInstaller.STATUS_PENDING_USER_ACTION -> {
        @Suppress("DEPRECATION")
        val ask = i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT) ?: return
        c.startActivity(ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
      PackageInstaller.STATUS_SUCCESS -> {}
      PackageInstaller.STATUS_FAILURE_ABORTED -> Page.tell("install", org.json.JSONObject().put("ok", false).put("why", "cancelled"))
      else -> Page.tell("install", org.json.JSONObject().put("ok", false).put("why", i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: ""))
    }
  }
}
