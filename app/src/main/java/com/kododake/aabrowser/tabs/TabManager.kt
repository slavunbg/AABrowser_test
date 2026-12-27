/*
 * Copyright (C) 2025 AABrowser Contributors (https://github.com/kododake/AABrowser)
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://gnu.org>.
 */

package com.kododake.aabrowser.tabs

import android.os.SystemClock
import android.view.View
import android.webkit.WebView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.Lifecycle
import com.kododake.aabrowser.R
import com.kododake.aabrowser.bookmarks.BookmarkIconUtils
import com.kododake.aabrowser.bookmarks.BookmarkManager
import com.kododake.aabrowser.data.BrowserPreferences
import com.kododake.aabrowser.databinding.ActivityMainBinding
import com.kododake.aabrowser.model.UserAgentProfile
import com.kododake.aabrowser.ui.compose.screens.tabs.TabItemUi
import com.kododake.aabrowser.web.ErrorPage
import com.kododake.aabrowser.web.UserAgentManager
import com.kododake.aabrowser.web.WebViewNavigationHelper
import com.kododake.aabrowser.web.releaseCompletely
import com.kododake.aabrowser.web.updateUserAgentProfile

class TabManager(
    private val activity: AppCompatActivity,
    private val binding: ActivityMainBinding,
    private val bookmarkManager: BookmarkManager,
    private val callbacks: TabCallbacks
) {

    val browserTabs = mutableListOf<BrowserTab>()
    var activeTabId: Long? = null
    private var nextTabId: Long = 1L
    private var lastCrashedTabId: Long? = null
    private var lastCrashAtMs: Long = 0L
    private var isActivePageCrashLooping: Boolean = false

    internal val isOpenedFromMenuState = mutableStateOf(false)
    val isOpenedFromMenu: Boolean
        get() = isOpenedFromMenuState.value

    internal val isVisibleState = mutableStateOf(false)
    internal val keepScrimState = mutableStateOf(false)
    internal val tabsState = mutableStateOf<List<TabItemUi>>(emptyList())

    val activeTab: BrowserTab?
        get() = browserTabs.firstOrNull { it.id == activeTabId }

    init {
        setupComposeTabs()
    }

    private fun setupComposeTabs() {
        TabComposeHelper.setupComposeTabs(this, activity, binding, callbacks)
    }

    fun initializeTabs(
        intentUrl: String?,
        homePageUrl: String?,
        lastVisitedUrl: String?,
        restoreTabsOnLaunch: Boolean,
        resumeLastPageOnLaunch: Boolean,
        shouldForceSessionRestore: Boolean
    ) {
        TabInitializer.initialize(
            context = activity,
            intentUrl = intentUrl,
            homePageUrl = homePageUrl,
            lastVisitedUrl = lastVisitedUrl,
            restoreTabsOnLaunch = restoreTabsOnLaunch,
            resumeLastPageOnLaunch = resumeLastPageOnLaunch,
            shouldForceSessionRestore = shouldForceSessionRestore,
            createTab = { url, title, activate ->
                createBrowserTab(url, title, activate)
            },
            switchToTab = ::switchToTab,
            getTabIdAtIndex = { idx -> browserTabs.getOrNull(idx)?.id }
        )
    }

    fun createBrowserTab(initialUrl: String?, initialTitle: String = "", activate: Boolean): BrowserTab? {
        if (browserTabs.size >= BrowserPreferences.MAX_OPEN_TABS) {
            val message = activity.getString(R.string.tab_manager_max_tabs, BrowserPreferences.MAX_OPEN_TABS)
            Toast.makeText(activity, message, Toast.LENGTH_SHORT).show()
            refreshTabs()
            return null
        }

        lateinit var tab: BrowserTab
        val host = TabWebHost { createTabContent(tab) }
        tab = BrowserTab(
            id = nextTabId++,
            host = host,
            currentUrl = initialUrl.orEmpty(),
            currentTitle = initialTitle,
            isActive = activate
        )

        browserTabs.add(tab)

        if (activate) {
            switchToTab(tab.id)
        } else {
            persistTabSession()
            refreshTabs()
        }
        return tab
    }

    /** Builds the WebView of [tab]. Called by [TabWebHost] the first time the tab is used. */
    private fun createTabContent(tab: BrowserTab): TabWebHost.Content {
        val content = BrowserTabFactory.createContent(
            context = activity,
            tab = tab,
            callbacks = callbacks.buildBrowserCallbacks(tab),
            onRequestSpeechMicrophone = callbacks::requestSpeechRecognitionMicrophoneAccess,
            onSanitizeJsExternalUrl = callbacks::sanitizeJsExternalUrl,
            onOpenUriExternally = callbacks::openUriExternally,
            onShowMenuButtonTemporarily = callbacks::showMenuButtonTemporarily
        )
        binding.webViewContainer.addView(content.webView)
        if (tab.id == activeTabId) {
            content.webView.visibility = View.VISIBLE
            content.webView.settings.offscreenPreRaster = true
            content.webView.onResume()
        }
        return content
    }

    private fun releaseTabContent(tab: BrowserTab) {
        val content = tab.host.detach() ?: return
        content.speechBridge.destroy()
        binding.webViewContainer.removeView(content.webView)
        content.webView.releaseCompletely()
    }

    fun createNewTab(activate: Boolean): BrowserTab? {
        val initialUrl = BrowserPreferences.getHomePageUrl(activity)
        return createBrowserTab(initialUrl, if (initialUrl.isNullOrBlank()) activity.getString(R.string.tab_manager_blank_title) else "", activate)
    }

    fun switchToTab(tabId: Long) {
        TabSwitcher.switchToTab(
            tabId = tabId,
            browserTabs = browserTabs,
            activeTabId = activeTabId,
            binding = binding,
            callbacks = callbacks,
            displayTitleForTab = ::displayTitleForTab,
            onActiveTabChanged = { activeTabId = it }
        )
        persistTabSession()
        refreshTabs()
    }

    fun closeTab(tabId: Long, onSpeechTabClosed: () -> Unit) {
        val index = browserTabs.indexOfFirst { it.id == tabId }
        if (index < 0) return

        val removedTab = browserTabs.removeAt(index)
        onSpeechTabClosed()

        releaseTabContent(removedTab)

        if (browserTabs.isEmpty()) {
            createNewTab(activate = true)
            return
        }

        if (activeTabId == removedTab.id) {
            val nextIndex = index.coerceAtMost(browserTabs.lastIndex)
            switchToTab(browserTabs[nextIndex].id)
        } else {
            persistTabSession()
            refreshTabs()
        }
    }

    fun persistTabSession() {
        TabStateStore.persistTabSession(activity, browserTabs, activeTabId)
    }

    fun refreshTabs() {
        tabsState.value = browserTabs.map { tab ->
            TabItemUi(
                id = tab.id,
                title = displayTitleForTab(tab),
                url = tab.currentUrl,
                isActive = (tab.id == activeTabId)
            )
        }
    }

    fun displayTitleForTab(tab: BrowserTab): String {
        return when {
            tab.currentTitle.isNotBlank() -> tab.currentTitle
            tab.currentUrl.isNotBlank() -> bookmarkManager.displayTitleForUrl(tab.currentUrl)
            else -> activity.getString(R.string.tab_manager_blank_title)
        }
    }

    fun showTabManager(fromMenu: Boolean = false) {
        isOpenedFromMenuState.value = fromMenu
        binding.menuComposeView.visibility = View.GONE
        binding.bookmarkComposeView.visibility = View.GONE
        binding.qrCodeComposeView.visibility = View.GONE
        binding.versionComposeView.visibility = View.GONE
        binding.settingsComposeView.visibility = View.GONE
        binding.menuOverlay.visibility = View.VISIBLE
        binding.tabComposeView.visibility = View.VISIBLE
        isVisibleState.value = true
        refreshTabs()
    }

    fun returnToMenu() {
        keepScrimState.value = true
        isVisibleState.value = false
        binding.tabComposeView.visibility = View.GONE
        callbacks.onReturnToMenuRequested()
    }

    fun reorderTabs(fromIndex: Int, toIndex: Int) {
        if (fromIndex in browserTabs.indices && toIndex in browserTabs.indices && fromIndex != toIndex) {
            val moved = browserTabs.removeAt(fromIndex)
            browserTabs.add(toIndex, moved)
            refreshTabs()
        }
    }

    fun commitTabReorder() {
        persistTabSession()
    }

    fun hideTabManager() {
        isOpenedFromMenuState.value = false
        isVisibleState.value = false
    }

    internal fun onTabDismissFinished() {
        val returningToMenu = keepScrimState.value
        keepScrimState.value = false
        if (!isVisibleState.value) {
            binding.tabComposeView.visibility = View.GONE
            if (!returningToMenu) {
                callbacks.onDismissOverlaysRequested()
            }
        }
    }

    internal inline fun dismissTabManagerToPage(action: () -> Unit) {
        isOpenedFromMenuState.value = false
        hideTabManager()
        action()
        callbacks.onHideMenuOverlay()
        binding.tabComposeView.visibility = View.GONE
        binding.menuComposeView.visibility = View.GONE
        binding.menuOverlay.visibility = View.GONE
        callbacks.showMenuButtonTemporarily()
    }

    fun updateTabUrl(tabId: Long, url: String) {
        val index = browserTabs.indexOfFirst { it.id == tabId }
        if (index >= 0) {
            browserTabs[index] = browserTabs[index].copy(currentUrl = url)
            persistTabSession()
        }
    }

    fun updateTabTitle(tabId: Long, title: String) {
        val index = browserTabs.indexOfFirst { it.id == tabId }
        if (index >= 0) {
            browserTabs[index] = browserTabs[index].copy(currentTitle = title)
            persistTabSession()
        }
    }

    fun updateTabUrlAndTitle(tabId: Long, url: String, title: String) {
        val index = browserTabs.indexOfFirst { it.id == tabId }
        if (index >= 0) {
            browserTabs[index] = browserTabs[index].copy(currentUrl = url, currentTitle = title)
            persistTabSession()
        }
    }

    /**
     * Gives the active tab a new, isolated WebView, so nothing from the previous page
     * (scripts, history, background work) leaks into [newUrl].
     */
    fun resetActiveTabSession(newUrl: String): BrowserTab? {
        val index = browserTabs.indexOfFirst { it.id == activeTabId }
        if (index < 0) return null

        releaseTabContent(browserTabs[index])
        val freshTab = browserTabs[index].copy(currentUrl = newUrl, currentTitle = "", isActive = true)
        browserTabs[index] = freshTab
        freshTab.webView.bringToFront()
        freshTab.webView.requestFocus()
        callbacks.onTabChanged(freshTab)
        return freshTab
    }

    /**
     * The renderer behind [goneWebView] died. All tabs normally share one renderer, so this is
     * called once per WebView. The tab and its address stay; only its WebView is replaced.
     */
    fun onRenderProcessGone(tabId: Long, goneWebView: WebView) {
        val tab = browserTabs.firstOrNull { it.id == tabId } ?: return
        if (tab.webViewOrNull !== goneWebView) return
        tab.host.detach()?.speechBridge?.destroy()
        callbacks.onSpeechTabClosed(tabId)
        if (tabId != activeTabId) return

        val now = SystemClock.elapsedRealtime()
        isActivePageCrashLooping = lastCrashedTabId == tabId && now - lastCrashAtMs < CRASH_LOOP_WINDOW_MS
        lastCrashedTabId = tabId
        lastCrashAtMs = now
        binding.webViewContainer.post {
            // In the background the page is reloaded by onResume instead.
            if (activity.lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED)) ensureActiveTabLoaded()
        }
    }

    /** Recreates the WebView of the active tab if the system has taken it away. */
    fun ensureActiveTabLoaded() {
        val tab = activeTab ?: return
        if (tab.currentUrl.isBlank() || tab.webViewOrNull != null) return
        if (isActivePageCrashLooping) {
            isActivePageCrashLooping = false
            // Do not reload a page that keeps crashing. "Retry" on the error page still works.
            tab.webView.loadUrl(ErrorPage.build(tab.currentUrl, null, activity.getString(R.string.error_generic_message)))
        } else {
            WebViewNavigationHelper.navigate(tab.webView, tab.currentUrl, replaceCurrentEntry = true)
        }
        callbacks.updateNavigationButtons()
    }

    fun destroy() {
        browserTabs.forEach(::releaseTabContent)
        binding.webViewContainer.removeAllViews()
        browserTabs.clear()
    }

    /**
     * Applies the user agent and desktop mode to the active tab only.
     * Background tabs pick up the change when the user switches to them.
     */
    fun updateUserAgentProfile(profile: UserAgentProfile, desktop: Boolean) {
        val webView = activeTab?.webViewOrNull ?: return
        if (!UserAgentManager.isBrowserIdentityApplied(webView, profile, desktop)) {
            webView.updateUserAgentProfile(profile, desktop)
        }
    }

    private companion object {
        const val CRASH_LOOP_WINDOW_MS = 30_000L
    }
}
