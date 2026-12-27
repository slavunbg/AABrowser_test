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

import android.content.Context
import com.kododake.aabrowser.R
import com.kododake.aabrowser.data.BrowserPreferences

object TabInitializer {

    fun initialize(
        context: Context,
        intentUrl: String?,
        homePageUrl: String?,
        lastVisitedUrl: String?,
        restoreTabsOnLaunch: Boolean,
        resumeLastPageOnLaunch: Boolean,
        shouldForceSessionRestore: Boolean,
        createTab: (url: String?, title: String, activate: Boolean) -> BrowserTab?,
        switchToTab: (tabId: Long) -> Unit,
        getTabIdAtIndex: (Int) -> Long?
    ) {
        val plan = StartupPlan.create(
            intentUrl = intentUrl?.let(BrowserPreferences::formatNavigableUrl),
            homePageUrl = homePageUrl,
            lastVisitedUrl = lastVisitedUrl,
            savedTabs = BrowserPreferences.getSavedTabSession(context),
            savedActiveIndex = BrowserPreferences.getSavedActiveTabIndex(context),
            restoreTabsOnLaunch = restoreTabsOnLaunch,
            resumeLastPageOnLaunch = resumeLastPageOnLaunch,
            isRecreation = shouldForceSessionRestore,
            maxTabs = BrowserPreferences.MAX_OPEN_TABS
        )

        plan.tabs.forEach { entry ->
            val fallbackTitle = if (entry.url == null) context.getString(R.string.tab_manager_blank_title) else ""
            createTab(entry.url, entry.title ?: fallbackTitle, false)
        }
        getTabIdAtIndex(plan.activeIndex)?.let(switchToTab)
    }
}
