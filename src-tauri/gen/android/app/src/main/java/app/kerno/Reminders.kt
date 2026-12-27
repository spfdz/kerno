package app.kerno

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject

/**
 * Reminders with Kerno closed. The page works out what to say and when, and leaves the next ones here; Android keeps the
 * clock. They are kept in a file of the app because a restart of the phone forgets the alarms.
 */
object Reminders {
  private const val CHANNEL = "tasks"
  private const val PLAN = "plan"
  private const val ACTS = "acts"
  const val OPEN = "app.kerno.OPEN"
  const val DONE = "app.kerno.DONE"

  private fun prefs(c: Context): SharedPreferences = c.getSharedPreferences("reminders", Context.MODE_PRIVATE)

  private fun list(c: Context, key: String): JSONArray =
    try { JSONArray(prefs(c).getString(key, "[]")) } catch (e: Exception) { JSONArray() }

  private fun flags(extra: Int = 0) = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT or extra

  private fun alarm(c: Context, id: String): PendingIntent {
    val i = Intent(c, AlarmReceiver::class.java).putExtra("id", id)
    return PendingIntent.getBroadcast(c, id.hashCode(), i, flags())
  }

  fun plan(c: Context, next: JSONArray) {
    val clock = c.getSystemService(AlarmManager::class.java)
    val before = list(c, PLAN)
    for (k in 0 until before.length()) clock.cancel(alarm(c, before.getJSONObject(k).getString("id")))
    prefs(c).edit().putString(PLAN, next.toString()).apply()
    set(c)
  }

  /** Puts the alarms again: after a new plan and after the phone restarts. */
  fun set(c: Context) {
    val clock = c.getSystemService(AlarmManager::class.java)
    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || clock.canScheduleExactAlarms()
    val l = list(c, PLAN)
    for (k in 0 until l.length()) {
      val o = l.getJSONObject(k)
      val at = o.getLong("at")
      val p = alarm(c, o.getString("id"))
      if (exact) clock.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p)
      else clock.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p)
    }
  }

  /** The time of one of them has come. */
  fun ring(c: Context, id: String) {
    val l = list(c, PLAN)
    val left = JSONArray()
    for (k in 0 until l.length()) {
      val o = l.getJSONObject(k)
      if (o.getString("id") == id) show(c, id, o.optString("title"), o.optString("body"), o.optString("done"))
      else left.put(o)
    }
    prefs(c).edit().putString(PLAN, left.toString()).apply()
  }

  fun allowed(c: Context): Boolean {
    val ok = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
      c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
    return ok && c.getSystemService(NotificationManager::class.java).areNotificationsEnabled()
  }

  fun show(c: Context, id: String, title: String, body: String, done: String = "") {
    if (!allowed(c)) return
    val m = c.getSystemService(NotificationManager::class.java)
    m.createNotificationChannel(
      NotificationChannel(CHANNEL, c.getString(R.string.reminders), NotificationManager.IMPORTANCE_HIGH)
    )
    val open = Intent(c, MainActivity::class.java).setAction(OPEN).putExtra("id", id)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    val n = Notification.Builder(c, CHANNEL)
      .setSmallIcon(R.drawable.ic_stat_kerno)
      .setColor(c.getColor(R.color.kerno_blue))
      .setContentTitle(title)
      .setContentText(body)
      .setStyle(Notification.BigTextStyle().bigText(body))
      .setCategory(Notification.CATEGORY_REMINDER)
      .setAutoCancel(true)
      .setContentIntent(PendingIntent.getActivity(c, id.hashCode(), open, flags()))
    if (done.isNotEmpty()) {
      val d = Intent(c, AlarmReceiver::class.java).setAction(DONE).putExtra("id", id)
      n.addAction(Notification.Action.Builder(null, done, PendingIntent.getBroadcast(c, id.hashCode() + 1, d, flags())).build())
    }
    m.notify(id.hashCode(), n.build())
  }

  /** "Done", pressed on the notification: Kerno ticks the task the next time it opens, or now if it is open. */
  fun done(c: Context, id: String) {
    c.getSystemService(NotificationManager::class.java).cancel(id.hashCode())
    prefs(c).edit().putString(ACTS, list(c, ACTS).put(JSONObject().put("id", id).put("act", "done")).toString()).apply()
    Page.tell("news")
  }

  fun takeActs(c: Context): JSONArray {
    val l = list(c, ACTS)
    if (l.length() > 0) prefs(c).edit().remove(ACTS).apply()
    return l
  }
}

class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(c: Context, i: Intent) {
    val id = i.getStringExtra("id") ?: return
    if (i.action == Reminders.DONE) Reminders.done(c, id) else Reminders.ring(c, id)
  }
}

/** The phone has restarted, or Kerno has been updated: both forget the alarms. */
class StartReceiver : BroadcastReceiver() {
  override fun onReceive(c: Context, i: Intent) {
    when (i.action) {
      Intent.ACTION_BOOT_COMPLETED -> Reminders.set(c)
      Intent.ACTION_MY_PACKAGE_REPLACED -> {
        Reminders.set(c)
        Reminders.show(c, "updated", c.getString(R.string.updated), c.getString(R.string.updated_open))
      }
    }
  }
}
