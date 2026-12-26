package com.kododake.aabrowser.data

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import com.kododake.aabrowser.R
import java.net.URLEncoder
import java.util.Locale

object UrlHelper {

    private val SPECIAL_SCHEMES = setOf("tel", "mailto", "intent", "sms", "geo")

    fun isHttpOrHttps(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        val lower = url.trim().lowercase(Locale.US)
        return lower.startsWith("http://") || lower.startsWith("https://")
    }

    fun isSpecialScheme(url: String?): Boolean {
        if (url.isNullOrBlank()) return false
        val scheme = Uri.parse(url.trim()).scheme?.lowercase(Locale.US) ?: return false
        return scheme in SPECIAL_SCHEMES
    }

    fun formatNavigableUrl(rawInput: String): String {
        val trimmed = rawInput.trim()
        if (trimmed.isEmpty()) return AppConstants.DEFAULT_URL
        if (isHttpOrHttps(trimmed)) return trimmed

        val looksLikeDomain =
            !trimmed.contains(' ') &&
                (trimmed.contains('.') || trimmed.startsWith("localhost", ignoreCase = true))

        return if (looksLikeDomain) {
            "https://$trimmed"
        } else {
            val encoded = URLEncoder.encode(trimmed, "UTF-8")
            "${AppConstants.SEARCH_TEMPLATE}$encoded"
        }
    }

    fun extractHost(url: String): String {
        return try {
            val host = Uri.parse(url).host.orEmpty()
            host.removePrefix("www.")
        } catch (_: Exception) {
            url
        }
    }

    fun displayTitleForUrl(url: String): String {
        val host = extractHost(url)
        return if (host.isNotBlank()) host else url
    }

    /**
     * Handles tel:, mailto:, intent:, sms:, and geo: links safely with user feedback
     * instead of failing silently.
     */
    fun handleSpecialScheme(context: Context, url: String): Boolean {
        val parsed = try {
            Uri.parse(url)
        } catch (_: Exception) {
            return false
        }
        val scheme = parsed.scheme?.lowercase(Locale.US) ?: return false
        if (scheme !in SPECIAL_SCHEMES) return false

        val intent = if (scheme == "intent") {
            try {
                Intent.parseUri(url, Intent.URI_INTENT_SCHEME).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    addCategory(Intent.CATEGORY_BROWSABLE)
                    component = null
                    selector = null
                }
            } catch (_: Exception) {
                Toast.makeText(context, R.string.no_handler_toast, Toast.LENGTH_SHORT).show()
                return true
            }
        } else {
            Intent(Intent.ACTION_VIEW, parsed).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
        }

        return try {
            context.startActivity(intent)
            true
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(context, R.string.no_handler_toast, Toast.LENGTH_SHORT).show()
            true
        } catch (_: Exception) {
            Toast.makeText(context, R.string.no_handler_toast, Toast.LENGTH_SHORT).show()
            true
        }
    }
}
