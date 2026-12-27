package com.kododake.aabrowser

import com.kododake.aabrowser.data.prefs.TabSessionPreferences.TabSessionEntry
import com.kododake.aabrowser.tabs.StartupPlan
import org.junit.Assert.assertEquals
import org.junit.Test

class StartupPlanTest {

    private fun saved(count: Int) = List(count) { TabSessionEntry("https://site$it.com", "Site $it") }

    private fun plan(
        intentUrl: String? = null,
        homePageUrl: String? = null,
        savedTabs: List<TabSessionEntry> = saved(3),
        savedActiveIndex: Int = 1,
        restoreTabsOnLaunch: Boolean = true,
        isRecreation: Boolean = false
    ) = StartupPlan.create(
        intentUrl = intentUrl,
        homePageUrl = homePageUrl,
        lastVisitedUrl = "https://last.com",
        savedTabs = savedTabs,
        savedActiveIndex = savedActiveIndex,
        restoreTabsOnLaunch = restoreTabsOnLaunch,
        resumeLastPageOnLaunch = true,
        isRecreation = isRecreation,
        maxTabs = 8
    )

    @Test
    fun recreation_keepsAllTabs_evenWithHomePageOrLink() {
        val plan = plan(intentUrl = "https://link.com", homePageUrl = "https://home.com", isRecreation = true)
        assertEquals(StartupPlan(saved(3), 1), plan)
    }

    @Test
    fun link_opensNextToSavedTabs() {
        val plan = plan(intentUrl = "https://link.com")
        assertEquals(saved(3).map { it.url } + "https://link.com", plan.tabs.map { it.url })
        assertEquals(3, plan.activeIndex)
    }

    @Test
    fun link_thatIsAlreadyOpen_isOnlySelected() {
        assertEquals(StartupPlan(saved(3), 2), plan(intentUrl = "https://site2.com"))
    }

    @Test
    fun link_neverExceedsTheTabLimit() {
        val plan = plan(intentUrl = "https://link.com", savedTabs = saved(8))
        assertEquals(8, plan.tabs.size)
        assertEquals("https://link.com", plan.tabs[plan.activeIndex].url)
    }

    @Test
    fun homePage_winsOnNormalLaunch() {
        assertEquals(listOf("https://home.com"), plan(homePageUrl = "https://home.com").tabs.map { it.url })
    }

    @Test
    fun withoutSavedTabs_fallsBackToLastPage() {
        assertEquals(listOf("https://last.com"), plan(savedTabs = emptyList()).tabs.map { it.url })
        assertEquals(listOf("https://last.com"), plan(restoreTabsOnLaunch = false).tabs.map { it.url })
    }
}
