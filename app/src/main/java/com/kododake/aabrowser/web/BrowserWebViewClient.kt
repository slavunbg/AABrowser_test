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

import android.app.Activity
import android.graphics.Bitmap
import android.net.Uri
import android.net.http.SslError
import android.view.ViewGroup
import android.webkit.ClientCertRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.SslErrorHandler
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewFeature
import com.kododake.aabrowser.R
import com.kododake.aabrowser.data.BrowserPreferences

class BrowserWebViewClient(
    private val callbacks: BrowserCallbacks
) : WebViewClient() {

    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val uri = request.url
        if (CleartextNavigationHandler.handleCleartextIfNeeded(view, uri, callbacks, onPageStart = false)) {
            return true
        }
        return when (ExternalLinkHandler.targetFor(uri?.scheme)) {
            ExternalLinkHandler.Target.WEB_VIEW -> false
            ExternalLinkHandler.Target.BLOCKED -> true
            ExternalLinkHandler.Target.OTHER_APP -> {
                // A page may not start other apps by itself, only after a tap.
                if (request.hasGesture() || (request.isForMainFrame && request.isRedirect)) {
                    ExternalLinkHandler.open(view, uri)
                }
                true
            }
        }
    }

    override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
        super.onPageStarted(view, url, favicon)
        val stringUrl = url ?: return
        val uri = Uri.parse(stringUrl)
        val scheme = uri.scheme?.lowercase()

        if (scheme == "http") {
            val allowedOnce = view.getTag(R.id.webview_allow_once_uri_tag) as? String
            if (allowedOnce == stringUrl) {
                view.setTag(R.id.webview_allow_once_uri_tag, null)
            } else if (CleartextNavigationHandler.handleCleartextIfNeeded(view, uri, callbacks, onPageStart = true)) {
                return
            }
        }
    }

    override fun onPageFinished(view: WebView, url: String?) {
        super.onPageFinished(view, url)
        view.evaluateJavascript(SpeechRecognitionBridge.POLYFILL_JS, null)
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            if (BrowserPreferences.isDrmL3EnforcerEnabled(view.context)) {
                view.evaluateJavascript(WebScripts.DRM_L3_ENFORCER_JS, null)
            }
        }
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.NAVIGATION_LISTENER)) {
            url?.let { callbacks.onUrlChange(ErrorPage.failedUrl(it) ?: it) }
        }
    }

    private var lastRetriedLocalNetworkUrl: String? = null
    private var lastRetriedLocalNetworkAtMs: Long = 0L

    override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
        val message = error.description?.toString().orEmpty()
        if (com.kododake.aabrowser.util.LocalNetworkHelper.isLocalNetworkPermissionMissingError(message)) {
            val code = error.errorCode
            val failed = request.url?.toString().orEmpty()
            val reloadUrl = if (request.isForMainFrame) failed else view.url.orEmpty()
            val now = System.currentTimeMillis()
            val onDenied: (Boolean) -> Unit = { permanentlyDenied ->
                if (request.isForMainFrame) {
                    val notice = if (permanentlyDenied) {
                        view.context.getString(com.kododake.aabrowser.R.string.local_network_permission_permanently_denied_hint)
                    } else {
                        null
                    }
                    val assetUrl = ErrorPage.build(failed, code, message, notice)
                    try {
                        view.loadUrl(assetUrl)
                    } catch (_: Exception) {
                        callbacks.onError(code, error.description?.toString())
                    }
                }
            }
            val isRecentRetry = reloadUrl == lastRetriedLocalNetworkUrl && (now - lastRetriedLocalNetworkAtMs) < 1_500L
            if (reloadUrl.isNotEmpty() && !isRecentRetry) {
                lastRetriedLocalNetworkUrl = reloadUrl
                lastRetriedLocalNetworkAtMs = now
                callbacks.onLocalNetworkPermissionMissing(reloadUrl, onDenied)
                return
            }
            if (request.isForMainFrame) {
                onDenied(callbacks.isLocalNetworkPermanentlyDenied())
                return
            }
        }

        if (request.isForMainFrame) {
            val code = error.errorCode
            val failed = request.url?.toString().orEmpty()
            val shouldShowErrorPage = when (code) {
                ERROR_HOST_LOOKUP,
                ERROR_CONNECT,
                ERROR_TIMEOUT,
                ERROR_UNKNOWN,
                ERROR_PROXY_AUTHENTICATION -> true
                else -> false
            }

            if (shouldShowErrorPage) {
                val assetUrl = ErrorPage.build(failed, code, message)
                try {
                    view.loadUrl(assetUrl)
                } catch (_: Exception) {
                    callbacks.onError(code, error.description?.toString())
                }
                return
            }
        }
        callbacks.onError(error.errorCode, error.description?.toString())
    }

    // onReceivedHttpError is not overridden on purpose: with 403, 404 and the like the site's own
    // page must stay, because it can hold a sign-in form or a "checking your browser" step.

    override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
        val activity = view.context as? Activity
        if (activity != null && !activity.isFinishing && !activity.isDestroyed) {
            SslErrorHandlerHelper.handleSslError(activity, handler, error)
        } else {
            handler.cancel()
        }
    }

    override fun onReceivedClientCertRequest(view: WebView, request: ClientCertRequest) {
        val activity = view.context as? Activity
        if (activity != null) {
            ClientCertHandler.handleClientCertRequest(activity, request)
        } else {
            request.cancel()
        }
    }

    override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
        callbacks.onRenderProcessGone(view)
        (view.parent as? ViewGroup)?.removeView(view)
        view.destroy()
        return true
    }
}
