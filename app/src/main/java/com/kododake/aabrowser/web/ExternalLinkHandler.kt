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

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.webkit.WebView
import android.widget.Toast
import com.kododake.aabrowser.R
import com.kododake.aabrowser.data.BrowserPreferences

/** Opens links that belong to another app, such as tel:, mailto: and intent:. */
object ExternalLinkHandler {

    enum class Target { WEB_VIEW, OTHER_APP, BLOCKED }

    private val webViewSchemes = setOf("http", "https", "about", "file", "data", "javascript", "blob")
    private val blockedSchemes = setOf("content", "android-app", "filesystem", "chrome")

    fun targetFor(scheme: String?): Target = when (scheme?.lowercase()) {
        null, in webViewSchemes -> Target.WEB_VIEW
        in blockedSchemes -> Target.BLOCKED
        else -> Target.OTHER_APP
    }

    fun open(webView: WebView, uri: Uri) {
        val context = webView.context
        if (uri.scheme?.lowercase() != "intent") {
            if (!start(context, Intent(Intent.ACTION_VIEW, uri))) showFailure(context)
            return
        }

        val intent = runCatching { Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME) }.getOrNull()
        val fallbackUrl = runCatching { intent?.getStringExtra("browser_fallback_url") }.getOrNull()
        val isSafe = intent != null && targetFor(intent.data?.scheme) != Target.BLOCKED &&
            intent.data?.scheme?.lowercase() != "file"
        if (isSafe && start(context, intent)) return

        if (fallbackUrl != null && BrowserPreferences.isHttpOrHttps(fallbackUrl)) {
            webView.loadUrl(fallbackUrl)
        } else {
            showFailure(context)
        }
    }

    /** Lets a page reach only activities that accept links, never a component or permission of its choice. */
    private fun start(context: Context, intent: Intent): Boolean {
        intent.addCategory(Intent.CATEGORY_BROWSABLE)
        intent.component = null
        intent.selector = null
        intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
        return runCatching { context.startActivity(intent) }.isSuccess
    }

    private fun showFailure(context: Context) {
        Toast.makeText(context, R.string.error_open_external, Toast.LENGTH_SHORT).show()
    }
}
