package tj.loiq.sherali

import android.annotation.SuppressLint
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat

/**
 * Thin native shell for the offline book.
 * UI lives in assets/loiq/index.html; assets are served via WebViewAssetLoader only.
 * No permissions, no network, no analytics.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var web: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        web = WebView(this).apply {
            setBackgroundColor(0xFFFAF8F2.toInt())
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.mediaPlaybackRequiresUserGesture = false
        }

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web.webViewClient = object : WebViewClientCompat() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                loader.shouldInterceptRequest(request.url)

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (url.host != "appassets.androidplatform.net") {
                    openExternally(url.toString())
                    return true
                }
                return false
            }
        }

        web.addJavascriptInterface(Bridge(), "AndroidApp")
        setContentView(web)
        web.loadUrl("https://appassets.androidplatform.net/assets/loiq/index.html")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("window.loiqBack ? window.loiqBack() : false") { handled ->
                    if (handled != "true") finish()
                }
            }
        })
        lightStatusBar()
    }

    /** Opens Play listing / privacy / terms / mail in the user's browser or mail app. */
    private fun openExternally(url: String) {
        try {
            val intent = if (url.startsWith("mailto:")) {
                Intent(Intent.ACTION_SENDTO, android.net.Uri.parse(url))
            } else {
                Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url))
            }
            startActivity(intent)
        } catch (e: Exception) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_SHORT).show()
        }
    }

    private fun lightStatusBar() {
        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
    }

    override fun onDestroy() {
        web.destroy()
        super.onDestroy()
    }

    inner class Bridge {
        @JavascriptInterface
        fun shareText(text: String) = runOnUiThread {
            val send = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, text)
            }
            startActivity(Intent.createChooser(send, getString(R.string.share_poem)))
        }

        @JavascriptInterface
        fun toast(message: String) = runOnUiThread {
            Toast.makeText(this@MainActivity, message, Toast.LENGTH_SHORT).show()
        }

        /** About screen links: Google Play, privacy policy, terms of use. */
        @JavascriptInterface
        fun openUrl(url: String) = runOnUiThread { openExternally(url) }
    }
}
