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

import com.kododake.aabrowser.data.prefs.TabSessionPreferences.TabSessionEntry

/** Which tabs to open at launch, and which of them is active. */
data class StartupPlan(val tabs: List<TabSessionEntry>, val activeIndex: Int) {

    companion object {
        /**
         * @param isRecreation the activity is being rebuilt (theme, display scale, system restart).
         * The open tabs then always come back, whatever link or home page started the app.
         */
        fun create(
            intentUrl: String?,
            homePageUrl: String?,
            lastVisitedUrl: String?,
            savedTabs: List<TabSessionEntry>,
            savedActiveIndex: Int,
            restoreTabsOnLaunch: Boolean,
            resumeLastPageOnLaunch: Boolean,
            isRecreation: Boolean,
            maxTabs: Int
        ): StartupPlan {
            val hasHomePage = !homePageUrl.isNullOrBlank()
            val restorable = if (restoreTabsOnLaunch && !hasHomePage) savedTabs else emptyList()

            return when {
                isRecreation && savedTabs.isNotEmpty() -> restored(savedTabs, savedActiveIndex)
                intentUrl != null -> withLink(intentUrl, restorable, maxTabs)
                hasHomePage -> single(homePageUrl)
                restorable.isNotEmpty() -> restored(restorable, savedActiveIndex)
                resumeLastPageOnLaunch && !lastVisitedUrl.isNullOrBlank() -> single(lastVisitedUrl)
                else -> single(null)
            }
        }

        private fun single(url: String?) = StartupPlan(listOf(TabSessionEntry(url, null)), 0)

        private fun restored(tabs: List<TabSessionEntry>, activeIndex: Int) =
            StartupPlan(tabs, activeIndex.coerceIn(0, tabs.lastIndex))

        /** Opens the link next to the saved tabs. If they are at the limit, the oldest one gives way. */
        private fun withLink(url: String, savedTabs: List<TabSessionEntry>, maxTabs: Int): StartupPlan {
            val pages = savedTabs.filter { !it.url.isNullOrBlank() }
            val existing = pages.indexOfFirst { it.url == url }
            if (existing >= 0) return StartupPlan(pages, existing)
            val tabs = pages.takeLast(maxTabs - 1) + TabSessionEntry(url, null)
            return StartupPlan(tabs, tabs.lastIndex)
        }
    }
}
