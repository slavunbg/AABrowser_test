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

import android.webkit.WebView
import com.kododake.aabrowser.web.SpeechRecognitionBridge

/**
 * Owns the WebView of a tab and creates it only when the tab is really used.
 * Every copy of a [BrowserTab] shares the same host.
 */
class TabWebHost(private val factory: () -> Content) {

    class Content(val webView: WebView, val speechBridge: SpeechRecognitionBridge)

    var content: Content? = null
        private set

    fun getOrCreate(): Content = content ?: factory().also { content = it }

    /** Forgets the current WebView without touching it, so the next use creates a new one. */
    fun detach(): Content? = content.also { content = null }
}
