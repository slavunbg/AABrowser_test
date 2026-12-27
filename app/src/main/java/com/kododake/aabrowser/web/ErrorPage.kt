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

package com.kododake.aabrowser.web

import java.net.URLDecoder
import java.net.URLEncoder

/** The built-in "can't reach this site" page, and the way back from it to the real address. */
object ErrorPage {
    const val ASSET_URL = "file:///android_asset/error.html"
    private const val FAILED_URL_PARAM = "failedUrl"

    fun build(failedUrl: String, code: Int?, message: String, notice: String? = null): String = buildString {
        append(ASSET_URL).append('?').append(FAILED_URL_PARAM).append('=').append(encode(failedUrl))
        if (code != null) append("&code=").append(code)
        append("&message=").append(encode(message))
        if (notice != null) append("&notice=").append(encode(notice))
    }

    fun isErrorPage(url: String?): Boolean = url != null && url.startsWith(ASSET_URL)

    /** The address the user wanted when [url] is the error page, otherwise null. */
    fun failedUrl(url: String?): String? {
        if (url == null || !isErrorPage(url)) return null
        val encoded = url.substringAfter('?', "")
            .split('&')
            .firstOrNull { it.startsWith("$FAILED_URL_PARAM=") }
            ?.substringAfter('=')
            ?: return null
        return runCatching { URLDecoder.decode(encoded, "UTF-8") }.getOrNull()?.takeIf { it.isNotBlank() }
    }

    private fun encode(value: String): String = URLEncoder.encode(value, "UTF-8")
}
