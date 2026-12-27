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

package com.kododake.aabrowser.data

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.LruCache
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.io.FileOutputStream
import java.util.Collections
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit


object SiteIconCache {
    private const val ICON_DIR = "site-icons-v2"
    private const val RETRY_AFTER_FAILURE_MS = 30 * 60 * 1000L

    private val client = OkHttpClient.Builder()
        .connectTimeout(6, TimeUnit.SECONDS)
        .readTimeout(6, TimeUnit.SECONDS)
        .callTimeout(10, TimeUnit.SECONDS)
        .followRedirects(true)
        .build()

    private val mainHandler = Handler(Looper.getMainLooper())
    private val inFlightCallbacks = Collections.synchronizedMap(mutableMapOf<String, MutableList<(Bitmap?) -> Unit>>())
    private val failedAtMs = ConcurrentHashMap<String, Long>()
    private val executor = Executors.newFixedThreadPool(2)

    private val memoryCache: LruCache<String, Bitmap> by lazy {
        val maxMemory = (Runtime.getRuntime().maxMemory() / 1024).toInt()
        val cacheSize = maxMemory / 16
        object : LruCache<String, Bitmap>(cacheSize) {
            override fun sizeOf(key: String, value: Bitmap): Int {
                return value.byteCount / 1024
            }
        }
    }

    /** Memory only, so it is safe on the main thread. [prefetchIconIfNeeded] looks on disk and online. */
    fun getCachedIcon(url: String?): Bitmap? = hostKey(url)?.let(memoryCache::get)

    fun cacheIcon(context: Context, pageUrl: String?, bitmap: Bitmap?) {
        if (bitmap == null) return
        val hostKey = hostKey(pageUrl) ?: return
        if (memoryCache.get(hostKey) != null) return
        val file = iconFile(context, pageUrl) ?: return
        memoryCache.put(hostKey, bitmap)
        failedAtMs.remove(hostKey)
        executor.execute { if (!file.exists()) writeIcon(file, bitmap) }
    }

    fun prefetchIconIfNeeded(
        context: Context,
        pageUrl: String?,
        onComplete: (Bitmap?) -> Unit = {}
    ) {
        val hostKey = hostKey(pageUrl)
        val file = iconFile(context, pageUrl)
        val cached = getCachedIcon(pageUrl)
        if (hostKey == null || file == null || cached != null || hasFailedRecently(hostKey)) {
            onComplete(cached)
            return
        }

        synchronized(inFlightCallbacks) {
            val waiting = inFlightCallbacks[hostKey]
            if (waiting != null) {
                waiting.add(onComplete)
                return
            }
            inFlightCallbacks[hostKey] = mutableListOf(onComplete)
        }

        executor.execute {
            val bitmap = readIcon(file) ?: fetchIcon(pageUrl)?.also { writeIcon(file, it) }
            if (bitmap != null) {
                memoryCache.put(hostKey, bitmap)
            } else {
                failedAtMs[hostKey] = SystemClock.elapsedRealtime()
            }
            val waiting = synchronized(inFlightCallbacks) { inFlightCallbacks.remove(hostKey) }.orEmpty()
            mainHandler.post { waiting.forEach { callback -> callback(bitmap) } }
        }
    }

    private fun hasFailedRecently(hostKey: String): Boolean {
        val failedAt = failedAtMs[hostKey] ?: return false
        return SystemClock.elapsedRealtime() - failedAt < RETRY_AFTER_FAILURE_MS
    }

    private fun readIcon(file: File): Bitmap? =
        if (file.exists()) runCatching { BitmapFactory.decodeFile(file.absolutePath) }.getOrNull() else null

    private fun writeIcon(file: File, bitmap: Bitmap) {
        runCatching {
            file.parentFile?.mkdirs()
            FileOutputStream(file).use { output -> bitmap.compress(Bitmap.CompressFormat.PNG, 100, output) }
        }
    }

    /** Asks only the site itself, so no third party learns which sites are used. */
    private fun fetchIcon(pageUrl: String?): Bitmap? = iconUrls(pageUrl).firstNotNullOfOrNull { iconUrl ->
        runCatching {
            val request = Request.Builder()
                .url(iconUrl)
                .header("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36")
                .build()
            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) return@use null
                response.body.byteStream().use { stream -> BitmapFactory.decodeStream(stream) }
            }
        }.getOrNull()?.takeIf { it.width > 1 && it.height > 1 }
    }

    private fun iconUrls(pageUrl: String?): List<String> {
        val host = extractHost(pageUrl) ?: return emptyList()
        return listOf("https://www.$host/favicon.ico", "https://$host/favicon.ico")
            .let { if (host.count { char -> char == '.' } == 1) it else it.reversed() }
    }

    private fun iconFile(context: Context, url: String?): File? {
        val hostKey = hostKey(url) ?: return null
        return File(File(context.cacheDir, ICON_DIR), "$hostKey.png")
    }

    fun hostKey(url: String?): String? {
        val host = extractHost(url) ?: return null
        return host.replace(Regex("[^a-z0-9._-]"), "_").takeIf { it.isNotBlank() }
    }

    fun extractHost(url: String?): String? {
        val raw = url?.trim() ?: return null
        if (raw.isBlank()) return null
        val normalized = if (raw.contains("://")) raw else "https://$raw"
        val host = runCatching { Uri.parse(normalized).host?.lowercase() }.getOrNull() ?: return null
        val cleaned = host.removePrefix("www.")
        return cleaned.takeIf { it.isNotBlank() }
    }
}
