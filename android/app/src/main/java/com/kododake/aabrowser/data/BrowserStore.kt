package com.kododake.aabrowser.data

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject

class BrowserStore(context: Context) {

    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun loadThemeMode(): AppThemeMode =
        AppThemeMode.fromValue(prefs.getString(KEY_THEME, AppThemeMode.AUTO.prefValue))

    fun saveThemeMode(mode: AppThemeMode) {
        prefs.edit().putString(KEY_THEME, mode.prefValue).apply()
    }

    fun loadScalePercent(): Int =
        prefs.getInt(KEY_SCALE, AppConstants.DEFAULT_SCALE_PERCENT)
            .coerceIn(AppConstants.MIN_SCALE_PERCENT, AppConstants.MAX_SCALE_PERCENT)

    fun saveScalePercent(percent: Int) {
        val clamped = percent.coerceIn(AppConstants.MIN_SCALE_PERCENT, AppConstants.MAX_SCALE_PERCENT)
        prefs.edit().putInt(KEY_SCALE, clamped).apply()
    }

    fun loadDesktopMode(): Boolean = prefs.getBoolean(KEY_DESKTOP_MODE, false)

    fun saveDesktopMode(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_DESKTOP_MODE, enabled).apply()
    }

    fun loadBookmarks(): List<BookmarkEntry> {
        val raw = prefs.getString(KEY_BOOKMARKS, null) ?: return AppConstants.DEFAULT_BOOKMARKS
        return try {
            val array = JSONArray(raw)
            val result = mutableListOf<BookmarkEntry>()
            for (i in 0 until array.length()) {
                val obj = array.optJSONObject(i) ?: continue
                val title = obj.optString("title").trim()
                val url = obj.optString("url").trim()
                if (title.isEmpty() || !UrlHelper.isHttpOrHttps(url)) continue
                val slot = if (obj.has("slot") && !obj.isNull("slot")) {
                    obj.optInt("slot").takeIf { it in 0 until AppConstants.MAX_START_PAGE_SITES }
                } else {
                    null
                }
                result.add(BookmarkEntry(title = title, url = url, startPageSlot = slot))
            }
            if (result.isEmpty()) AppConstants.DEFAULT_BOOKMARKS else result
        } catch (_: Exception) {
            AppConstants.DEFAULT_BOOKMARKS
        }
    }

    fun saveBookmarks(bookmarks: List<BookmarkEntry>) {
        val array = JSONArray()
        for (entry in bookmarks) {
            val obj = JSONObject()
                .put("title", entry.title)
                .put("url", entry.url)
            if (entry.startPageSlot != null) {
                obj.put("slot", entry.startPageSlot)
            } else {
                obj.put("slot", JSONObject.NULL)
            }
            array.put(obj)
        }
        prefs.edit().putString(KEY_BOOKMARKS, array.toString()).apply()
    }

    fun loadTabs(): List<TabSessionEntry> {
        val raw = prefs.getString(KEY_TABS, null) ?: return emptyList()
        return try {
            val array = JSONArray(raw)
            val result = mutableListOf<TabSessionEntry>()
            for (i in 0 until array.length().coerceAtMost(AppConstants.MAX_OPEN_TABS)) {
                val obj = array.optJSONObject(i) ?: continue
                val id = obj.optString("id").trim()
                if (id.isBlank()) continue
                val url = obj.optString("url").trim()
                if (!UrlHelper.isHttpOrHttps(url)) continue
                val title = obj.optString("title").ifBlank { UrlHelper.displayTitleForUrl(url) }
                val isError = obj.optBoolean("isError", false)
                result.add(TabSessionEntry(id = id, requestedUrl = url, title = title, isError = isError))
            }
            result
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveTabs(tabs: List<TabSessionEntry>, activeTabId: String?) {
        val array = JSONArray()
        for (tab in tabs.take(AppConstants.MAX_OPEN_TABS)) {
            if (!UrlHelper.isHttpOrHttps(tab.requestedUrl)) continue
            array.put(
                JSONObject()
                    .put("id", tab.id)
                    .put("url", tab.requestedUrl)
                    .put("title", tab.title)
                    .put("isError", tab.isError)
            )
        }
        prefs.edit()
            .putString(KEY_TABS, array.toString())
            .putString(KEY_ACTIVE_TAB_ID, activeTabId)
            .apply()
    }

    fun loadActiveTabId(): String? = prefs.getString(KEY_ACTIVE_TAB_ID, null)

    fun clearTabs() {
        prefs.edit()
            .remove(KEY_TABS)
            .remove(KEY_ACTIVE_TAB_ID)
            .apply()
    }

    companion object {
        private const val PREFS_NAME = "aabrowser_prefs"
        private const val KEY_THEME = "theme_mode"
        private const val KEY_SCALE = "display_scale"
        private const val KEY_DESKTOP_MODE = "desktop_mode"
        private const val KEY_BOOKMARKS = "bookmarks_json"
        private const val KEY_TABS = "tabs_session_json"
        private const val KEY_ACTIVE_TAB_ID = "active_tab_id"
    }
}
