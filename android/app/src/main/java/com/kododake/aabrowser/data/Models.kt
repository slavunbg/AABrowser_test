package com.kododake.aabrowser.data

enum class AppThemeMode(val prefValue: String, val label: String) {
    AUTO("auto", "Auto (System)"),
    LIGHT("light", "Light"),
    DARK("dark", "Dark");

    companion object {
        fun fromValue(value: String?): AppThemeMode =
            entries.firstOrNull { it.prefValue == value } ?: AUTO
    }
}

data class BookmarkEntry(
    val title: String,
    val url: String,
    val startPageSlot: Int? = null
)

data class TabSessionEntry(
    val id: String,
    val requestedUrl: String,
    val title: String,
    val isError: Boolean = false
)

object AppConstants {
    const val MAX_START_PAGE_SITES = 6
    const val MAX_OPEN_TABS = 8
    const val MIN_SCALE_PERCENT = 40
    const val MAX_SCALE_PERCENT = 200
    const val DEFAULT_SCALE_PERCENT = 100
    val SCALE_PRESETS = listOf(85, 100, 115, 130, 150)

    const val DEFAULT_URL = "https://www.google.com"
    const val SEARCH_TEMPLATE = "https://www.google.com/search?q="
    const val GITHUB_REPO_URL = "https://github.com/kododake/AABrowser"
    const val GPLV3_URL = "https://www.gnu.org/licenses/gpl-3.0.html"

    val DEFAULT_BOOKMARKS = listOf(
        BookmarkEntry(title = "Google", url = "https://www.google.com", startPageSlot = 0),
        BookmarkEntry(title = "YouTube", url = "https://www.youtube.com", startPageSlot = 1)
    )
}
