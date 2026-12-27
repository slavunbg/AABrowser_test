package com.kododake.aabrowser

import com.kododake.aabrowser.web.ExternalLinkHandler
import com.kododake.aabrowser.web.ExternalLinkHandler.Target
import org.junit.Assert.assertEquals
import org.junit.Test

class ExternalLinkHandlerTest {

    @Test
    fun targetFor_sortsSchemes() {
        listOf(null, "http", "HTTPS", "about", "data").forEach {
            assertEquals(Target.WEB_VIEW, ExternalLinkHandler.targetFor(it))
        }
        listOf("tel", "mailto", "intent", "geo", "market").forEach {
            assertEquals(Target.OTHER_APP, ExternalLinkHandler.targetFor(it))
        }
        assertEquals(Target.BLOCKED, ExternalLinkHandler.targetFor("content"))
    }
}
