package com.kododake.aabrowser

import android.annotation.SuppressLint
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.os.Message
import android.text.InputType
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.GridLayout
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.content.ContextCompat
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.kododake.aabrowser.data.AppConstants
import com.kododake.aabrowser.data.AppThemeMode
import com.kododake.aabrowser.data.BookmarkEntry
import com.kododake.aabrowser.data.BrowserStore
import com.kododake.aabrowser.data.TabSessionEntry
import com.kododake.aabrowser.data.UrlHelper
import java.util.UUID

class MainActivity : AppCompatActivity() {

    private class BrowserTab(
        val id: String,
        var requestedUrl: String?,
        var title: String,
        var isError: Boolean = false,
        var webView: WebView? = null,
        var appliedDesktopMode: Boolean? = null
    ) {
        fun isStartPage(): Boolean = requestedUrl.isNullOrBlank()
    }

    private lateinit var store: BrowserStore
    private lateinit var rootContainer: LinearLayout
    private lateinit var addressInput: EditText
    private lateinit var tabsButton: Button
    private lateinit var progressBar: ProgressBar
    private lateinit var contentFrame: FrameLayout
    private lateinit var startPageScroll: ScrollView
    private lateinit var quickLinksGrid: GridLayout
    private lateinit var webViewContainer: FrameLayout

    private val tabs = mutableListOf<BrowserTab>()
    private var activeTabId: String? = null
    private var bookmarks = mutableListOf<BookmarkEntry>()
    private var desktopMode = false
    private var scalePercent = AppConstants.DEFAULT_SCALE_PERCENT
    private var themeMode = AppThemeMode.AUTO
    private var defaultUserAgent: String = ""

    override fun onCreate(savedInstanceState: Bundle?) {
        store = BrowserStore(this)
        themeMode = store.loadThemeMode()
        applyNightMode(themeMode)

        super.onCreate(savedInstanceState)

        desktopMode = store.loadDesktopMode()
        scalePercent = store.loadScalePercent()
        bookmarks = store.loadBookmarks().toMutableList()
        defaultUserAgent = try {
            WebSettings.getDefaultUserAgent(this)
        } catch (_: Exception) {
            ""
        }

        buildUi()
        restoreTabsOrCreateDefault(intent)
        setupBackPress()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val url = intent.dataString
        if (UrlHelper.isHttpOrHttps(url)) {
            openUrlInTab(url!!, createNewTab = false)
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        renderQuickLinksGrid()
    }

    override fun onPause() {
        super.onPause()
        persistSession()
    }

    override fun onDestroy() {
        tabs.forEach { tab ->
            tab.webView?.let { wv ->
                (wv.parent as? ViewGroup)?.removeView(wv)
                wv.stopLoading()
                wv.destroy()
            }
            tab.webView = null
        }
        super.onDestroy()
    }

    private fun setupBackPress() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val active = getActiveTab()
                val wv = active?.webView
                if (active != null && !active.isStartPage() && wv != null && wv.canGoBack()) {
                    wv.goBack()
                } else if (active != null && !active.isStartPage()) {
                    showStartPageForTab(active)
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }

    private fun buildUi() {
        rootContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(color(R.color.m3_surface))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(8), dp(6), dp(8), dp(6))
            setBackgroundColor(color(R.color.m3_surface_container))
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(60)
            )
        }

        val homeBtn = makeNavButton("⌂", "Home") {
            getActiveTab()?.let { showStartPageForTab(it) }
        }
        val backBtn = makeNavButton("‹", "Back") {
            getActiveTab()?.webView?.takeIf { it.canGoBack() }?.goBack()
        }
        val fwdBtn = makeNavButton("›", "Forward") {
            getActiveTab()?.webView?.takeIf { it.canGoForward() }?.goForward()
        }
        val reloadBtn = makeNavButton("↻", "Reload") {
            val active = getActiveTab()
            if (active != null && !active.isStartPage()) {
                val target = active.requestedUrl
                val wv = ensureWebView(active)
                if (active.isError && target != null) {
                    active.isError = false
                    wv.loadUrl(target)
                } else {
                    wv.reload()
                }
            } else {
                renderQuickLinksGrid()
            }
        }

        addressInput = EditText(this).apply {
            hint = getString(R.string.search_hint)
            setTextColor(color(R.color.m3_on_surface))
            setHintTextColor(color(R.color.m3_on_surface_variant))
            textSize = 15f
            maxLines = 1
            isSingleLine = true
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            imeOptions = EditorInfo.IME_ACTION_GO
            background = ContextCompat.getDrawable(this@MainActivity, R.drawable.bg_search_bar)
            setPadding(dp(16), dp(8), dp(16), dp(8))
            ellipsize = TextUtils.TruncateAt.END
            layoutParams = LinearLayout.LayoutParams(0, dp(46), 1f).apply {
                marginStart = dp(6)
                marginEnd = dp(6)
            }
            setOnEditorActionListener { _, actionId, event ->
                if (actionId == EditorInfo.IME_ACTION_GO ||
                    (event != null && event.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN)
                ) {
                    submitAddress(text?.toString().orEmpty())
                    true
                } else {
                    false
                }
            }
        }

        tabsButton = Button(this).apply {
            text = "1"
            contentDescription = getString(R.string.tabs)
            isAllCaps = false
            setTextColor(color(R.color.m3_on_surface))
            background = ContextCompat.getDrawable(this@MainActivity, R.drawable.bg_tile_focus)
            minWidth = dp(48)
            minimumWidth = dp(48)
            setPadding(dp(12), 0, dp(12), 0)
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                dp(46)
            ).apply { marginEnd = dp(4) }
            setOnClickListener { showTabsDialog() }
        }

        val settingsBtn = ImageButton(this).apply {
            setImageResource(R.drawable.ic_settings)
            contentDescription = getString(R.string.settings)
            background = ContextCompat.getDrawable(this@MainActivity, R.drawable.bg_tile_focus)
            setColorFilter(color(R.color.m3_on_surface))
            layoutParams = LinearLayout.LayoutParams(dp(48), dp(48))
            setOnClickListener { showSettingsDialog() }
        }

        topBar.addView(homeBtn)
        topBar.addView(backBtn)
        topBar.addView(fwdBtn)
        topBar.addView(reloadBtn)
        topBar.addView(addressInput)
        topBar.addView(tabsButton)
        topBar.addView(settingsBtn)

        progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            progress = 0
            visibility = View.GONE
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(3)
            )
        }

        contentFrame = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }

        webViewContainer = FrameLayout(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }

        startPageScroll = ScrollView(this).apply {
            isFillViewport = true
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }

        val startContent = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(20), dp(16), dp(20), dp(20))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
        }

        val headerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(4), 0, dp(4), dp(12))
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
        }

        val sectionTitle = TextView(this).apply {
            text = getString(R.string.quick_links)
            textSize = 20f
            setTypeface(typeface, Typeface.BOLD)
            setTextColor(color(R.color.m3_on_surface))
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }

        val hintLabel = TextView(this).apply {
            text = "Tap to open · Hold to edit"
            textSize = 13f
            setTextColor(color(R.color.m3_on_surface_variant))
        }

        headerRow.addView(sectionTitle)
        headerRow.addView(hintLabel)

        quickLinksGrid = GridLayout(this).apply {
            useDefaultMargins = false
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
        }

        startContent.addView(headerRow)
        startContent.addView(quickLinksGrid)
        startPageScroll.addView(startContent)

        contentFrame.addView(webViewContainer)
        contentFrame.addView(startPageScroll)

        rootContainer.addView(topBar)
        rootContainer.addView(progressBar)
        rootContainer.addView(contentFrame)

        setContentView(rootContainer)
        renderQuickLinksGrid()
    }

    private fun makeNavButton(symbol: String, desc: String, onClick: () -> Unit): Button {
        return Button(this).apply {
            text = symbol
            textSize = 20f
            contentDescription = desc
            isAllCaps = false
            setTextColor(color(R.color.m3_on_surface))
            background = ContextCompat.getDrawable(this@MainActivity, R.drawable.bg_tile_focus)
            setPadding(0, 0, 0, 0)
            minWidth = dp(48)
            minimumWidth = dp(48)
            layoutParams = LinearLayout.LayoutParams(dp(48), dp(48)).apply {
                marginEnd = dp(3)
            }
            setOnClickListener { onClick() }
        }
    }

    private fun restoreTabsOrCreateDefault(launchIntent: Intent?) {
        val saved = store.loadTabs()
        tabs.clear()
        saved.forEach { entry ->
            tabs.add(
                BrowserTab(
                    id = entry.id,
                    requestedUrl = entry.requestedUrl,
                    title = entry.title,
                    isError = entry.isError
                )
            )
        }

        val launchUrl = launchIntent?.dataString?.takeIf { UrlHelper.isHttpOrHttps(it) }
        if (launchUrl != null) {
            val active = getActiveTab() ?: tabs.firstOrNull()
            if (active != null && active.requestedUrl == launchUrl) {
                activateTab(active.id)
            } else {
                openUrlInTab(launchUrl, createNewTab = false)
            }
            return
        }

        if (tabs.isEmpty()) {
            val startTab = BrowserTab(
                id = UUID.randomUUID().toString(),
                requestedUrl = null,
                title = "New Tab"
            )
            tabs.add(startTab)
            activateTab(startTab.id)
        } else {
            val savedActive = store.loadActiveTabId()
            val targetId = tabs.firstOrNull { it.id == savedActive }?.id ?: tabs.first().id
            activateTab(targetId)
        }
    }

    private fun getActiveTab(): BrowserTab? = tabs.firstOrNull { it.id == activeTabId }

    private fun submitAddress(raw: String) {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return
        hideKeyboard()
        if (UrlHelper.isSpecialScheme(trimmed)) {
            UrlHelper.handleSpecialScheme(this, trimmed)
            return
        }
        val url = UrlHelper.formatNavigableUrl(trimmed)
        openUrlInTab(url, createNewTab = false)
    }

    private fun openUrlInTab(url: String, createNewTab: Boolean) {
        val tab = if (createNewTab || tabs.isEmpty()) {
            if (tabs.size >= AppConstants.MAX_OPEN_TABS) {
                Toast.makeText(this, "Maximum of ${AppConstants.MAX_OPEN_TABS} tabs reached.", Toast.LENGTH_SHORT).show()
                getActiveTab() ?: return
            } else {
                BrowserTab(
                    id = UUID.randomUUID().toString(),
                    requestedUrl = url,
                    title = UrlHelper.displayTitleForUrl(url)
                ).also { tabs.add(it) }
            }
        } else {
            (getActiveTab() ?: tabs.first()).also {
                it.requestedUrl = url
                it.title = UrlHelper.displayTitleForUrl(url)
                it.isError = false
            }
        }

        activateTab(tab.id, forceLoadUrl = url)
    }

    private fun activateTab(tabId: String, forceLoadUrl: String? = null) {
        val target = tabs.firstOrNull { it.id == tabId } ?: return
        activeTabId = target.id

        // Disable offscreenPreRaster and pause media on all inactive tabs
        tabs.forEach { tab ->
            if (tab.id != target.id) {
                tab.webView?.let { wv ->
                    pauseWebViewMedia(wv)
                    wv.settings.offscreenPreRaster = false
                    wv.visibility = View.GONE
                }
            }
        }

        tabsButton.text = tabs.size.toString()

        if (target.isStartPage() && forceLoadUrl == null) {
            progressBar.visibility = View.GONE
            webViewContainer.visibility = View.GONE
            startPageScroll.visibility = View.VISIBLE
            addressInput.setText("")
            renderQuickLinksGrid()
            persistSession()
            return
        }

        val urlToLoad = forceLoadUrl ?: target.requestedUrl ?: return
        target.requestedUrl = urlToLoad

        startPageScroll.visibility = View.GONE
        webViewContainer.visibility = View.VISIBLE

        val wv = ensureWebView(target)
        wv.visibility = View.VISIBLE
        wv.onResume()
        wv.settings.offscreenPreRaster = true
        wv.settings.textZoom = scalePercent

        // Apply desktop UA lazily only when tab becomes active
        if (target.appliedDesktopMode != desktopMode) {
            applyUserAgent(wv, desktopMode)
            target.appliedDesktopMode = desktopMode
            if (forceLoadUrl == null && !wv.url.isNullOrBlank()) {
                wv.reload()
            }
        }

        if (forceLoadUrl != null || wv.url.isNullOrBlank()) {
            target.isError = false
            wv.loadUrl(urlToLoad)
        }

        addressInput.setText(target.requestedUrl.orEmpty())
        persistSession()
    }

    private fun showStartPageForTab(tab: BrowserTab) {
        tab.requestedUrl = null
        tab.title = "New Tab"
        tab.isError = false
        tab.webView?.let { wv ->
            pauseWebViewMedia(wv)
            wv.settings.offscreenPreRaster = false
            wv.stopLoading()
            wv.visibility = View.GONE
        }
        if (tab.id == activeTabId) {
            progressBar.visibility = View.GONE
            webViewContainer.visibility = View.GONE
            startPageScroll.visibility = View.VISIBLE
            addressInput.setText("")
            renderQuickLinksGrid()
        }
        persistSession()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun ensureWebView(tab: BrowserTab): WebView {
        tab.webView?.let { return it }

        val wv = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.loadWithOverviewMode = true
            settings.useWideViewPort = true
            settings.builtInZoomControls = true
            settings.displayZoomControls = false
            settings.textZoom = scalePercent
            settings.setSupportMultipleWindows(true)
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.mediaPlaybackRequiresUserGesture = true
            settings.offscreenPreRaster = (tab.id == activeTabId)
            applyUserAgent(this, desktopMode)
            tab.appliedDesktopMode = desktopMode

            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val uri = request?.url ?: return false
                    val url = uri.toString()
                    if (UrlHelper.isSpecialScheme(url)) {
                        return UrlHelper.handleSpecialScheme(this@MainActivity, url)
                    }
                    if (!UrlHelper.isHttpOrHttps(url)) {
                        return true
                    }
                    if (request.isForMainFrame) {
                        tab.requestedUrl = url
                        tab.isError = false
                        if (tab.id == activeTabId) {
                            addressInput.setText(url)
                        }
                    }
                    return false
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    if (url != null && UrlHelper.isHttpOrHttps(url) && !tab.isError) {
                        tab.requestedUrl = url
                        if (tab.id == activeTabId) {
                            addressInput.setText(url)
                            progressBar.visibility = View.GONE
                        }
                        persistSession()
                    }
                }

                // Only replace on real network errors for the main frame;
                // never replace HTTP 403/404/Cloudflare responses.
                override fun onReceivedError(
                    view: WebView?,
                    request: WebResourceRequest?,
                    error: WebResourceError?
                ) {
                    if (request?.isForMainFrame == true) {
                        val originalUrl = tab.requestedUrl ?: request.url?.toString().orEmpty()
                        tab.isError = true
                        if (UrlHelper.isHttpOrHttps(originalUrl)) {
                            tab.requestedUrl = originalUrl
                        }
                        persistSession()
                        val safeDesc = (error?.description?.toString() ?: "Network unavailable")
                            .replace("<", "&lt;")
                            .replace(">", "&gt;")
                        val html = """
                            <!doctype html>
                            <html><head><meta name="viewport" content="width=device-width,initial-scale=1">
                            <style>
                              body { font-family: sans-serif; padding: 32px; background: #141317; color: #e4e1e7; text-align: center; }
                              h2 { margin-bottom: 8px; }
                              p { color: #c9c4d1; }
                            </style></head>
                            <body>
                              <h2>Page unavailable</h2>
                              <p>$safeDesc</p>
                              <p>Tap Reload (↻) when connection returns. Your tab is saved.</p>
                            </body></html>
                        """.trimIndent()
                        view?.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
                    }
                }

                override fun onRenderProcessGone(
                    view: WebView?,
                    detail: RenderProcessGoneDetail?
                ): Boolean {
                    // Recover safely without overwriting the saved tab session.
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && view != null) {
                        (view.parent as? ViewGroup)?.removeView(view)
                        view.destroy()
                        tabs.firstOrNull { it.webView === view }?.let { crashedTab ->
                            crashedTab.webView = null
                            crashedTab.isError = true
                            if (crashedTab.id == activeTabId) {
                                Toast.makeText(
                                    this@MainActivity,
                                    "Web page crashed. Tap Reload to restore your tab.",
                                    Toast.LENGTH_LONG
                                ).show()
                            }
                        }
                        return true
                    }
                    return false
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView?, newProgress: Int) {
                    if (tab.id == activeTabId) {
                        progressBar.progress = newProgress
                        progressBar.visibility = if (newProgress in 1..99) View.VISIBLE else View.GONE
                    }
                }

                override fun onReceivedTitle(view: WebView?, title: String?) {
                    if (!title.isNullOrBlank() && !tab.isError) {
                        tab.title = title
                        persistSession()
                    }
                }

                override fun onCreateWindow(
                    view: WebView?,
                    isDialog: Boolean,
                    isUserGesture: Boolean,
                    resultMsg: Message?
                ): Boolean {
                    // Block popups that were not initiated by a direct user tap.
                    if (!isUserGesture || resultMsg == null) {
                        Toast.makeText(
                            this@MainActivity,
                            R.string.popup_blocked_toast,
                            Toast.LENGTH_SHORT
                        ).show()
                        return false
                    }

                    // Route user-clicked target="_blank" / window.open links into the active tab only.
                    val transport = resultMsg.obj as? WebView.WebViewTransport ?: return false
                    var handled = false
                    fun routeAndDispose(temp: WebView?, targetUrl: String?) {
                        if (handled || targetUrl.isNullOrBlank() || targetUrl == "about:blank") return
                        handled = true
                        if (UrlHelper.isSpecialScheme(targetUrl)) {
                            UrlHelper.handleSpecialScheme(this@MainActivity, targetUrl)
                        } else if (UrlHelper.isHttpOrHttps(targetUrl)) {
                            openUrlInTab(targetUrl, createNewTab = false)
                        }
                        temp?.post {
                            temp.stopLoading()
                            temp.destroy()
                        }
                    }

                    val tempWebView = WebView(this@MainActivity).apply {
                        webViewClient = object : WebViewClient() {
                            override fun shouldOverrideUrlLoading(
                                v: WebView?,
                                req: WebResourceRequest?
                            ): Boolean {
                                val nextUrl = req?.url?.toString()
                                if (nextUrl == "about:blank") return false
                                routeAndDispose(v, nextUrl)
                                return true
                            }

                            override fun onPageStarted(
                                v: WebView?,
                                url: String?,
                                favicon: Bitmap?
                            ) {
                                routeAndDispose(v, url)
                            }
                        }
                    }
                    tempWebView.postDelayed({
                        if (!handled) {
                            handled = true
                            tempWebView.stopLoading()
                            tempWebView.destroy()
                        }
                    }, 4000L)
                    transport.webView = tempWebView
                    resultMsg.sendToTarget()
                    return true
                }
            }
        }

        tab.webView = wv
        webViewContainer.addView(wv)
        return wv
    }

    private fun pauseWebViewMedia(wv: WebView) {
        try {
            wv.evaluateJavascript(
                "document.querySelectorAll('video,audio').forEach(function(m){try{m.pause();}catch(e){}});",
                null
            )
            wv.onPause()
        } catch (_: Exception) {
        }
    }

    private fun applyUserAgent(wv: WebView, desktop: Boolean) {
        if (desktop) {
            wv.settings.userAgentString =
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        } else if (defaultUserAgent.isNotBlank()) {
            wv.settings.userAgentString = defaultUserAgent
        }
    }

    private fun renderQuickLinksGrid() {
        quickLinksGrid.removeAllViews()
        val widthDp = resources.configuration.screenWidthDp
        val columns = when {
            widthDp >= 700 -> 3 // MBUX 12.3" widescreen 3x2 grid with no scroll
            widthDp >= 480 -> 2
            else -> 1
        }
        quickLinksGrid.columnCount = columns
        quickLinksGrid.rowCount = (AppConstants.MAX_START_PAGE_SITES + columns - 1) / columns

        val tileHeight = if (columns == 3) dp(92) else dp(76)
        val margin = dp(6)

        for (slot in 0 until AppConstants.MAX_START_PAGE_SITES) {
            val entry = bookmarks.firstOrNull { it.startPageSlot == slot }
            val tile = buildQuickLinkTile(slot, entry)
            val params = GridLayout.LayoutParams(
                GridLayout.spec(slot / columns, 1f),
                GridLayout.spec(slot % columns, 1f)
            ).apply {
                width = 0
                height = tileHeight
                setMargins(margin, margin, margin, margin)
            }
            quickLinksGrid.addView(tile, params)
        }
    }

    private fun buildQuickLinkTile(slot: Int, entry: BookmarkEntry?): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            isFocusable = true
            isClickable = true
            background = ContextCompat.getDrawable(this@MainActivity, R.drawable.bg_tile_focus)
            setPadding(dp(16), dp(12), dp(16), dp(12))

            val badge = TextView(this@MainActivity).apply {
                gravity = Gravity.CENTER
                textSize = 20f
                setTypeface(typeface, Typeface.BOLD)
                setTextColor(color(R.color.m3_on_primary_container))
                background = ContextCompat.getDrawable(this@MainActivity, R.drawable.bg_monogram)
                text = if (entry != null) {
                    entry.title.firstOrNull()?.uppercaseChar()?.toString() ?: "W"
                } else {
                    "+"
                }
                layoutParams = LinearLayout.LayoutParams(dp(48), dp(48)).apply {
                    marginEnd = dp(14)
                }
            }

            val textCol = LinearLayout(this@MainActivity).apply {
                orientation = LinearLayout.VERTICAL
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            }

            val titleView = TextView(this@MainActivity).apply {
                text = entry?.title ?: getString(R.string.empty_slot)
                textSize = 16f
                setTypeface(typeface, Typeface.BOLD)
                maxLines = 1
                ellipsize = TextUtils.TruncateAt.END
                setTextColor(
                    color(if (entry != null) R.color.m3_on_surface else R.color.m3_on_surface_variant)
                )
            }

            val subtitleView = TextView(this@MainActivity).apply {
                text = if (entry != null) {
                    UrlHelper.extractHost(entry.url)
                } else {
                    "Slot ${slot + 1} · Tap to assign"
                }
                textSize = 13f
                maxLines = 1
                ellipsize = TextUtils.TruncateAt.END
                setTextColor(color(R.color.m3_on_surface_variant))
            }

            textCol.addView(titleView)
            textCol.addView(subtitleView)
            addView(badge)
            addView(textCol)

            setOnClickListener {
                if (entry != null) {
                    openUrlInTab(entry.url, createNewTab = false)
                } else {
                    showAddOrAssignSlotDialog(slot)
                }
            }

            setOnLongClickListener {
                if (entry != null) {
                    showEditSlotDialog(slot, entry)
                    true
                } else {
                    false
                }
            }
        }
    }

    private fun showAddOrAssignSlotDialog(slot: Int) {
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(12), dp(20), dp(4))
        }
        val titleInput = EditText(this).apply {
            hint = "Site name (e.g. Maps)"
            isSingleLine = true
        }
        val urlInput = EditText(this).apply {
            hint = "https://example.com"
            isSingleLine = true
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
        }
        layout.addView(titleInput)
        layout.addView(urlInput)

        MaterialAlertDialogBuilder(this)
            .setTitle("Assign Slot ${slot + 1}")
            .setView(layout)
            .setPositiveButton("Save") { _, _ ->
                val rawUrl = urlInput.text?.toString()?.trim().orEmpty()
                if (rawUrl.isBlank()) return@setPositiveButton
                val formatted = UrlHelper.formatNavigableUrl(rawUrl)
                val title = titleInput.text?.toString()?.trim()
                    .takeUnless { it.isNullOrBlank() }
                    ?: UrlHelper.displayTitleForUrl(formatted)

                bookmarks = bookmarks.map {
                    if (it.startPageSlot == slot) it.copy(startPageSlot = null) else it
                }.toMutableList()
                bookmarks.add(BookmarkEntry(title = title, url = formatted, startPageSlot = slot))
                store.saveBookmarks(bookmarks)
                renderQuickLinksGrid()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showEditSlotDialog(slot: Int, entry: BookmarkEntry) {
        val options = arrayOf("Open", "Replace", "Clear slot")
        MaterialAlertDialogBuilder(this)
            .setTitle(entry.title)
            .setItems(options) { _, which ->
                when (which) {
                    0 -> openUrlInTab(entry.url, createNewTab = false)
                    1 -> showAddOrAssignSlotDialog(slot)
                    2 -> {
                        bookmarks = bookmarks.map {
                            if (it.startPageSlot == slot) it.copy(startPageSlot = null) else it
                        }.toMutableList()
                        store.saveBookmarks(bookmarks)
                        renderQuickLinksGrid()
                    }
                }
            }
            .show()
    }

    private fun showTabsDialog() {
        val labels = tabs.mapIndexed { idx, tab ->
            val activeMark = if (tab.id == activeTabId) " • Active" else ""
            val title = if (tab.isStartPage()) "Start Page" else tab.title
            "${idx + 1}. $title$activeMark"
        }.toTypedArray()

        MaterialAlertDialogBuilder(this)
            .setTitle("${getString(R.string.tabs)} (${tabs.size}/${AppConstants.MAX_OPEN_TABS})")
            .setItems(labels) { _, index ->
                activateTab(tabs[index].id)
            }
            .setPositiveButton("New Tab") { _, _ ->
                if (tabs.size >= AppConstants.MAX_OPEN_TABS) {
                    Toast.makeText(this, "Maximum of ${AppConstants.MAX_OPEN_TABS} tabs reached.", Toast.LENGTH_SHORT).show()
                } else {
                    val newTab = BrowserTab(
                        id = UUID.randomUUID().toString(),
                        requestedUrl = null,
                        title = "New Tab"
                    )
                    tabs.add(newTab)
                    activateTab(newTab.id)
                }
            }
            .setNeutralButton("Close Current") { _, _ ->
                val current = getActiveTab() ?: return@setNeutralButton
                current.webView?.let { wv ->
                    (wv.parent as? ViewGroup)?.removeView(wv)
                    wv.stopLoading()
                    wv.destroy()
                }
                tabs.remove(current)
                if (tabs.isEmpty()) {
                    val startTab = BrowserTab(
                        id = UUID.randomUUID().toString(),
                        requestedUrl = null,
                        title = "New Tab"
                    )
                    tabs.add(startTab)
                }
                activateTab(tabs.last().id)
            }
            .setNegativeButton("Close", null)
            .show()
    }

    private fun showSettingsDialog() {
        val items = arrayOf(
            "Theme: ${themeMode.label}",
            "Display scale: $scalePercent%",
            "Desktop mode: ${if (desktopMode) "On" else "Off"}",
            "Clear site data & cookies",
            "Licenses"
        )
        MaterialAlertDialogBuilder(this)
            .setTitle(getString(R.string.settings))
            .setItems(items) { _, which ->
                when (which) {
                    0 -> showThemeDialog()
                    1 -> showScaleDialog()
                    2 -> {
                        desktopMode = !desktopMode
                        store.saveDesktopMode(desktopMode)
                        // Reload only the active tab when toggling desktop mode.
                        getActiveTab()?.let { active ->
                            if (!active.isStartPage() && active.webView != null) {
                                applyUserAgent(active.webView!!, desktopMode)
                                active.appliedDesktopMode = desktopMode
                                active.webView?.reload()
                            }
                        }
                        Toast.makeText(
                            this,
                            "Desktop mode ${if (desktopMode) "enabled" else "disabled"}.",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                    3 -> {
                        CookieManager.getInstance().removeAllCookies(null)
                        WebStorage.getInstance().deleteAllData()
                        Toast.makeText(this, "Site data cleared.", Toast.LENGTH_SHORT).show()
                    }
                    4 -> showLicensesDialog()
                }
            }
            .show()
    }

    private fun showThemeDialog() {
        val modes = AppThemeMode.entries.toTypedArray()
        val labels = modes.map { it.label }.toTypedArray()
        val checked = modes.indexOf(themeMode).coerceAtLeast(0)
        MaterialAlertDialogBuilder(this)
            .setTitle("Theme")
            .setSingleChoiceItems(labels, checked) { dialog, index ->
                themeMode = modes[index]
                store.saveThemeMode(themeMode)
                applyNightMode(themeMode)
                dialog.dismiss()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showScaleDialog() {
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(12), dp(20), dp(8))
        }
        val label = TextView(this).apply {
            text = "Scale: $scalePercent%"
            textSize = 16f
            setPadding(0, 0, 0, dp(8))
        }
        val seekBar = SeekBar(this).apply {
            max = AppConstants.MAX_SCALE_PERCENT - AppConstants.MIN_SCALE_PERCENT
            progress = scalePercent - AppConstants.MIN_SCALE_PERCENT
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(sb: SeekBar?, value: Int, fromUser: Boolean) {
                    label.text = "Scale: ${value + AppConstants.MIN_SCALE_PERCENT}%"
                }
                override fun onStartTrackingTouch(sb: SeekBar?) {}
                override fun onStopTrackingTouch(sb: SeekBar?) {}
            })
        }
        layout.addView(label)
        layout.addView(seekBar)

        MaterialAlertDialogBuilder(this)
            .setTitle("Display scale")
            .setView(layout)
            .setPositiveButton("Apply") { _, _ ->
                scalePercent = seekBar.progress + AppConstants.MIN_SCALE_PERCENT
                store.saveScalePercent(scalePercent)
                tabs.forEach { it.webView?.settings?.textZoom = scalePercent }
            }
            .setNeutralButton("Reset (100%)") { _, _ ->
                scalePercent = AppConstants.DEFAULT_SCALE_PERCENT
                store.saveScalePercent(scalePercent)
                tabs.forEach { it.webView?.settings?.textZoom = scalePercent }
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun showLicensesDialog() {
        val message = """
            AABrowser
            Licensed under GNU General Public License v3.0 (GPLv3).
            Original project: ${AppConstants.GITHUB_REPO_URL}

            Open-source libraries:
            • AndroidX Core, AppCompat & WebKit (Apache 2.0)
            • Android for Cars App Library (Apache 2.0)
            • Material Components for Android (Apache 2.0)
            • Kotlin Standard Library (Apache 2.0)
        """.trimIndent()
        MaterialAlertDialogBuilder(this)
            .setTitle("Licenses")
            .setMessage(message)
            .setPositiveButton("OK", null)
            .show()
    }

    private fun applyNightMode(mode: AppThemeMode) {
        val target = when (mode) {
            AppThemeMode.AUTO -> AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM
            AppThemeMode.LIGHT -> AppCompatDelegate.MODE_NIGHT_NO
            AppThemeMode.DARK -> AppCompatDelegate.MODE_NIGHT_YES
        }
        AppCompatDelegate.setDefaultNightMode(target)
    }

    private fun persistSession() {
        val entries = tabs.mapNotNull { tab ->
            val url = tab.requestedUrl?.takeIf { UrlHelper.isHttpOrHttps(it) } ?: return@mapNotNull null
            TabSessionEntry(
                id = tab.id,
                requestedUrl = url,
                title = tab.title,
                isError = tab.isError
            )
        }
        if (entries.isEmpty()) {
            store.clearTabs()
        } else {
            store.saveTabs(entries, activeTabId)
        }
    }

    private fun hideKeyboard() {
        val imm = getSystemService(INPUT_METHOD_SERVICE) as? InputMethodManager ?: return
        currentFocus?.let { imm.hideSoftInputFromWindow(it.windowToken, 0) }
    }

    private fun color(resId: Int): Int = ContextCompat.getColor(this, resId)

    private fun dp(value: Int): Int =
        TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value.toFloat(),
            resources.displayMetrics
        ).toInt()
}
