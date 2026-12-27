package app.kerno

import android.webkit.WebView
import org.json.JSONObject

/** The page, for what the system has to tell it. */
object Page {
  var web: WebView? = null
  var top = 0f
    private set
  var bottom = 0f
    private set

  fun room(t: Float, b: Float) {
    if (t == top && b == bottom) return
    top = t
    bottom = b
    tell("room", JSONObject().put("top", t.toDouble()).put("bottom", b.toDouble()))
  }

  /** Calls window.__phone(what, data), if the page is already there to listen. */
  fun tell(what: String, data: JSONObject = JSONObject()) {
    val v = web ?: return
    val js = "window.__phone&&window.__phone(${JSONObject.quote(what)},$data)"
    v.post { v.evaluateJavascript(js, null) }
  }
}
