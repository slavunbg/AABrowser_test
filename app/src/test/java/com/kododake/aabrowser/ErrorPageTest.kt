package com.kododake.aabrowser

import com.kododake.aabrowser.web.ErrorPage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ErrorPageTest {

    @Test
    fun failedUrl_returnsTheExactAddressThatFailed() {
        val address = "https://example.com/a%20b?q=1+2&next=https%3A%2F%2Fx.bg%2F#част"
        val page = ErrorPage.build(address, -2, "net::ERR_INTERNET_DISCONNECTED", "a & b")
        assertEquals(address, ErrorPage.failedUrl(page))
    }

    @Test
    fun failedUrl_isNullForOrdinaryPages() {
        assertNull(ErrorPage.failedUrl("https://example.com/?failedUrl=https://other.com"))
        assertNull(ErrorPage.failedUrl(ErrorPage.ASSET_URL))
        assertNull(ErrorPage.failedUrl(null))
    }
}
