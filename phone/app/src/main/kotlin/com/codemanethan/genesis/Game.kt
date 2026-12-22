package com.codemanethan.genesis

import android.annotation.SuppressLint
import android.content.Context
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.ProxyConfig
import androidx.webkit.ProxyController
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import genesis.Json
import genesis.Saves
import genesis.Shelf
import java.io.ByteArrayInputStream
import java.io.IOException
import java.time.Instant

/**
 * One version of the game on the screen. The page is given from memory at one
 * address that no network has; everything else it asks for is refused. It
 * speaks with the app only through the messages in src/phone-bridge.ts.
 */
@SuppressLint("SetJavaScriptEnabled", "ViewConstructor")
class Game(
    context: Context,
    private val phone: Phone,
    private val opened: Shelf.Opened,
    private val started: () -> Unit,
    private val gone: () -> Unit,
) {
    val version = opened.entry.version
    val web = WebView(context)

    private val main = Handler(Looper.getMainLooper())
    private var page: JavaScriptReplyProxy? = null
    private var closing = false
    private var closed = false
    private var dead = false
    private var whenDead: (() -> Unit)? = null
    private var wants = 0
    private val wanted = HashMap<Int, (Map<*, *>) -> Unit>()
    private val console = ArrayDeque<String>()

    private val loader = WebViewAssetLoader.Builder().setDomain(HOST).addPathHandler("/") { path ->
        if (path == "" || path == "index.html") WebResourceResponse(
            "text/html", "utf-8", 200, "OK", HEADERS, ByteArrayInputStream(opened.bytes),
        ) else null
    }.build()

    init {
        shutTheNetwork()
        web.setBackgroundColor(context.getColor(R.color.edge))
        web.overScrollMode = WebView.OVER_SCROLL_NEVER
        web.isVerticalScrollBarEnabled = false
        web.isHorizontalScrollBarEnabled = false
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true)
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            blockNetworkLoads = true
            allowFileAccess = false
            allowContentAccess = false
            setGeolocationEnabled(false)
            setSupportZoom(false)
            setSupportMultipleWindows(false)
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            cacheMode = WebSettings.LOAD_NO_CACHE
        }
        web.webViewClient = Client()
        web.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                if (console.size >= 200) console.removeFirst()
                console.add("${m.messageLevel()} ${m.message().take(500)} (line ${m.lineNumber()})")
                return true
            }
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(web, NO_CALLS, setOf("*"))
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "genesisPhone", setOf(ORIGIN)) { _, message, _, isMain, reply ->
                val text = message.data
                if (isMain && text != null) hear(text, reply)
            }
        }
        web.loadUrl("$ORIGIN/")
    }

    val consoleLines: String get() = console.joinToString("\n")

    /* ---------------------------- what the page says --------------------------- */

    private fun hear(text: String, reply: JavaScriptReplyProxy) {
        if (closed) return
        page = reply
        // Reading and writing go in order on one thread of their own, so saves land in the order they were sent.
        phone.saving.execute {
            val m = Json.readObject(text) ?: return@execute
            val id = (m["id"] as? Double)?.toLong() ?: return@execute
            val answer: Map<String, Any?> = try {
                when (m["ask"]) {
                    "save" -> {
                        phone.saves.save(m["name"] as? String ?: "", m["text"] as? String ?: throw IOException("no text"), version, Instant.now().toString())
                        OK
                    }
                    "load" -> OK + ("save" to phone.saves.load(m["name"] as? String ?: "")?.let {
                        plain(it) + ("others" to it.others.map(::plain))
                    })
                    "hello" -> OK
                    "started" -> { main.post { if (!closing) started() }; OK }
                    "handover", "left" -> {
                        val to = (m["to"] as? Double)?.toInt()
                        main.post { wanted.remove(to)?.invoke(m) }
                        OK
                    }
                    else -> mapOf("ok" to false, "why" to "this app does not know that question")
                }
            } catch (e: IOException) {
                mapOf("ok" to false, "why" to (e.message ?: "it could not be written"))
            }
            val out = Json.write(mapOf("v" to 1, "id" to id) + answer)
            main.post { say(reply, out) }
        }
    }

    private fun plain(s: Saves.Saved) = mapOf("text" to s.text, "gameVersion" to s.gameVersion, "time" to s.time, "older" to s.older)

    private fun say(to: JavaScriptReplyProxy, text: String) {
        if (closed || dead) return
        try {
            to.postMessage(text)
        } catch (_: RuntimeException) {
            // The page went away in between.
        }
    }

    /** Ask the page for something, and take null for an answer after [ms]. */
    private fun want(what: String, ms: Long, answer: (Map<*, *>?) -> Unit) {
        val to = page
        if (to == null || dead || closed) return answer(null)
        val number = ++wants
        wanted[number] = { answer(it) }
        main.postDelayed({ if (wanted.remove(number) != null) answer(null) }, ms)
        say(to, Json.write(mapOf("v" to 1, "want" to what, "number" to number)))
    }

    /** The game's log and state, for a report. */
    fun handover(answer: (log: String?, state: String?) -> Unit) =
        want("handover", 2_000) { answer(it?.get("log") as? String, it?.get("state") as? String) }

    /* --------------------------------- leaving -------------------------------- */

    /**
     * Take the page away, giving it a moment to save first. A page that has
     * hung is stopped by force, since the next one would share its process.
     */
    fun close(then: () -> Unit) {
        if (closing) return
        closing = true
        if (dead) { destroy(); return then() }
        var alive = false
        var done = false
        fun end() {
            if (done) return
            done = true
            if (alive) { destroy(); return then() }
            var once = false
            val stopped = { if (!once) { once = true; destroy(); then() } }
            whenDead = stopped
            main.postDelayed(stopped, 1_500)
            web.webViewRenderProcess?.terminate()
        }
        val spoke = page != null
        web.evaluateJavascript("1") { alive = true; if (!spoke) end() }
        if (spoke) want("leaving", 2_000) { if (it != null) alive = true; end() }
        else main.postDelayed({ end() }, 1_000)
    }

    fun destroy() {
        if (closed) return
        closed = true
        web.destroy()
    }

    fun pause() { if (!closed && !dead) { web.onPause(); web.pauseTimers() } }
    fun resume() { if (!closed && !dead) { web.resumeTimers(); web.onResume() } }

    private inner class Client : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
            if (request.url.scheme == "data" || request.url.scheme == "blob") return null
            return (if (request.method == "GET") loader.shouldInterceptRequest(request.url) else null) ?: refused()
        }

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = !home(request.url)

        private fun home(url: Uri) = url.scheme == "https" && url.authority == HOST && (url.path == "/" || url.path == "/index.html")

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            dead = true
            val end = whenDead
            if (end != null) end() else if (!closing) gone()
            return true
        }
    }

    companion object {
        /** Never change this: whatever a game keeps in the page's own storage belongs to this address. No network can ever have it (RFC 2606). */
        private const val HOST = "genesis.invalid"
        private const val ORIGIN = "https://$HOST"

        private val OK = mapOf("ok" to true)

        /** The page is one file. It may use what is in it, and nothing else, not even its own address. */
        private val HEADERS = mapOf(
            "Content-Security-Policy" to "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; " +
                "style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data: blob:; connect-src data: blob:; " +
                "form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'",
            "Referrer-Policy" to "no-referrer",
            "X-DNS-Prefetch-Control" to "off",
            "Cache-Control" to "no-store",
        )

        private fun refused() = WebResourceResponse("text/plain", "utf-8", 403, "Not here", mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(ByteArray(0)))

        /** Calls between two phones don't go through the requests that are refused above, so the page is not given them. */
        private const val NO_CALLS =
            "for (const k of ['RTCPeerConnection','webkitRTCPeerConnection','RTCDataChannel','WebTransport','WebSocket','EventSource']) " +
                "{ try { Object.defineProperty(window, k, { value: undefined, writable: false, configurable: false }); } catch (e) {} }" +
                // An empty frame made by the page would have them all again, so the page is not handed the frame's window either.
                "for (const f of ['HTMLIFrameElement','HTMLObjectElement','HTMLFrameElement']) for (const k of ['contentWindow','contentDocument']) " +
                "{ try { Object.defineProperty(window[f].prototype, k, { get: () => null, configurable: false }); } catch (e) {} }"

        private var shut = false

        /** A second lock on the same door: anything the page still managed to send would go to a port on this phone where nobody listens. */
        private fun shutTheNetwork() {
            if (shut || !WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)) return
            shut = true
            ProxyController.getInstance().setProxyOverride(
                ProxyConfig.Builder().addProxyRule("127.0.0.1:1").removeImplicitRules().build(), { it.run() }, {},
            )
        }
    }
}
