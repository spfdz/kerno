package app.kerno

import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

/**
 * The window. Kerno draws under the bars of the system, so the page is told how much room they take; the keyboard, on
 * the other hand, makes the page smaller, as it does in a browser.
 */
class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      window.isNavigationBarContrastEnforced = false
    }
    val root = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(root) { v, all ->
      val bars = all.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
      val keys = all.getInsets(WindowInsetsCompat.Type.ime()).bottom
      v.setPadding(bars.left, 0, bars.right, keys)
      val dp = resources.displayMetrics.density
      Page.room(bars.top / dp, if (keys > 0) 0f else bars.bottom / dp)
      WindowInsetsCompat.CONSUMED
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webView.overScrollMode = View.OVER_SCROLL_NEVER
    webView.isVerticalScrollBarEnabled = false
    webView.settings.mediaPlaybackRequiresUserGesture = false
    // until the page paints, the same colour as the window behind it
    webView.setBackgroundColor(android.graphics.Color.TRANSPARENT)
  }
}
