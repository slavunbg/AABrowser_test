package com.kododake.aabrowser.car

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import androidx.car.app.CarAppService
import androidx.car.app.CarContext
import androidx.car.app.CarToast
import androidx.car.app.Screen
import androidx.car.app.Session
import androidx.car.app.constraints.ConstraintManager
import androidx.car.app.model.Action
import androidx.car.app.model.ActionStrip
import androidx.car.app.model.CarColor
import androidx.car.app.model.CarIcon
import androidx.car.app.model.GridItem
import androidx.car.app.model.GridTemplate
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.MessageTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template
import androidx.car.app.validation.HostValidator
import androidx.core.graphics.drawable.IconCompat
import com.kododake.aabrowser.R
import com.kododake.aabrowser.data.AppConstants
import com.kododake.aabrowser.data.BookmarkEntry
import com.kododake.aabrowser.data.BrowserStore
import com.kododake.aabrowser.data.UrlHelper

/**
 * Standard Android Auto CarAppService.
 * Uses official Android for Cars template APIs and respects host UX restrictions.
 */
class CarBrowserService : CarAppService() {

    override fun createHostValidator(): HostValidator {
        return HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
    }

    override fun onCreateSession(): Session {
        return CarBrowserSession()
    }
}

class CarBrowserSession : Session() {
    override fun onCreateScreen(intent: Intent): Screen {
        return BrowserHomeScreen(carContext)
    }
}

class BrowserHomeScreen(carContext: CarContext) : Screen(carContext) {

    private val store = BrowserStore(carContext)

    override fun onGetTemplate(): Template {
        val maxGridItems = try {
            carContext.getCarService(ConstraintManager::class.java)
                .getContentLimit(ConstraintManager.CONTENT_LIMIT_TYPE_GRID)
                .coerceIn(1, AppConstants.MAX_START_PAGE_SITES)
        } catch (_: Exception) {
            AppConstants.MAX_START_PAGE_SITES
        }

        val bookmarks = store.loadBookmarks()
        val slots = (0 until maxGridItems).map { slot ->
            bookmarks.firstOrNull { it.startPageSlot == slot }
        }

        val globeIcon = CarIcon.Builder(
            IconCompat.createWithResource(carContext, R.drawable.ic_globe)
        ).setTint(CarColor.DEFAULT).build()

        val emptyIcon = CarIcon.Builder(
            IconCompat.createWithResource(carContext, R.drawable.ic_add)
        ).setTint(CarColor.DEFAULT).build()

        val listBuilder = ItemList.Builder()
        slots.forEachIndexed { index, entry ->
            if (entry != null) {
                listBuilder.addItem(
                    GridItem.Builder()
                        .setTitle(entry.title)
                        .setText(UrlHelper.extractHost(entry.url))
                        .setImage(globeIcon, GridItem.IMAGE_TYPE_ICON)
                        .setOnClickListener { openBookmark(entry) }
                        .build()
                )
            } else {
                listBuilder.addItem(
                    GridItem.Builder()
                        .setTitle(carContext.getString(R.string.empty_slot))
                        .setText("Slot ${index + 1}")
                        .setImage(emptyIcon, GridItem.IMAGE_TYPE_ICON)
                        .setOnClickListener {
                            CarToast.makeText(
                                carContext,
                                "Configure slots in AABrowser on your phone.",
                                CarToast.LENGTH_SHORT
                            ).show()
                        }
                        .build()
                )
            }
        }

        val settingsIcon = CarIcon.Builder(
            IconCompat.createWithResource(carContext, R.drawable.ic_settings)
        ).setTint(CarColor.DEFAULT).build()

        val actionStrip = ActionStrip.Builder()
            .addAction(
                Action.Builder()
                    .setTitle(carContext.getString(R.string.bookmarks))
                    .setOnClickListener { screenManager.push(CarBookmarksScreen(carContext)) }
                    .build()
            )
            .addAction(
                Action.Builder()
                    .setIcon(settingsIcon)
                    .setOnClickListener { screenManager.push(CarSettingsScreen(carContext)) }
                    .build()
            )
            .build()

        return GridTemplate.Builder()
            .setTitle(carContext.getString(R.string.app_name))
            .setHeaderAction(Action.APP_ICON)
            .setActionStrip(actionStrip)
            .setSingleList(listBuilder.build())
            .build()
    }

    private fun openBookmark(entry: BookmarkEntry) {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(entry.url)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        try {
            carContext.startActivity(intent)
            CarToast.makeText(
                carContext,
                carContext.getString(R.string.open_on_phone_notice),
                CarToast.LENGTH_SHORT
            ).show()
        } catch (_: ActivityNotFoundException) {
            CarToast.makeText(
                carContext,
                carContext.getString(R.string.no_handler_toast),
                CarToast.LENGTH_SHORT
            ).show()
        }
    }
}

class CarBookmarksScreen(carContext: CarContext) : Screen(carContext) {

    private val store = BrowserStore(carContext)

    override fun onGetTemplate(): Template {
        val maxListItems = try {
            carContext.getCarService(ConstraintManager::class.java)
                .getContentLimit(ConstraintManager.CONTENT_LIMIT_TYPE_LIST)
                .coerceAtLeast(1)
        } catch (_: Exception) {
            6
        }

        val listBuilder = ItemList.Builder()
        store.loadBookmarks().take(maxListItems).forEach { entry ->
            listBuilder.addItem(
                Row.Builder()
                    .setTitle(entry.title)
                    .addText(UrlHelper.extractHost(entry.url))
                    .setOnClickListener {
                        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(entry.url)).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        try {
                            carContext.startActivity(intent)
                            CarToast.makeText(
                                carContext,
                                carContext.getString(R.string.open_on_phone_notice),
                                CarToast.LENGTH_SHORT
                            ).show()
                        } catch (_: ActivityNotFoundException) {
                            CarToast.makeText(
                                carContext,
                                carContext.getString(R.string.no_handler_toast),
                                CarToast.LENGTH_SHORT
                            ).show()
                        }
                    }
                    .build()
            )
        }

        return ListTemplate.Builder()
            .setTitle(carContext.getString(R.string.bookmarks))
            .setHeaderAction(Action.BACK)
            .setSingleList(listBuilder.build())
            .build()
    }
}

class CarSettingsScreen(carContext: CarContext) : Screen(carContext) {

    private val store = BrowserStore(carContext)

    override fun onGetTemplate(): Template {
        val theme = store.loadThemeMode().label
        val scale = store.loadScalePercent()
        val desktop = if (store.loadDesktopMode()) "On" else "Off"
        val message = "Theme: $theme\nDisplay scale: $scale%\nDesktop mode: $desktop\n\n" +
            "No analytics and no external icon lookups.\nLicense: GNU GPLv3"

        return MessageTemplate.Builder(message)
            .setTitle(carContext.getString(R.string.settings))
            .setHeaderAction(Action.BACK)
            .addAction(
                Action.Builder()
                    .setTitle("Done")
                    .setOnClickListener { screenManager.pop() }
                    .build()
            )
            .build()
    }
}
