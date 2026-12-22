package com.codemanethan.genesis

import android.app.ActivityManager
import android.app.Application
import android.app.ApplicationExitInfo
import android.os.Build
import genesis.Entry
import genesis.Json
import genesis.Reports
import genesis.Saves
import genesis.Shelf
import genesis.Updater
import java.io.File
import java.time.Instant
import java.util.concurrent.Executors

/** What the app keeps for as long as it runs, however often its screen comes and goes. */
class Phone : Application() {
    val shelf by lazy {
        val first = when (val e = Entry.read(asset("first/latest.json").decodeToString(), BuildConfig.VERSION_CODE)) {
            is Entry.Good -> e.entry
            else -> error("the version inside the app is described wrongly: $e")
        }
        Shelf(File(filesDir, "games"), BuildConfig.VERSION_CODE, first) { asset("first/${first.file}") }
            .also { if (!endedBadly()) it.endedInnocently() }
    }
    val saves by lazy { Saves(File(filesDir, "saves")) }
    val reports by lazy { Reports(File(filesDir, "reports")) }
    val updater by lazy { Updater(BuildConfig.ADDRESS, shelf, BuildConfig.VERSION_CODE) }

    /**
     * Four lines of work that never wait for each other: a slow download must not hold up a save, and a
     * picked folder whose program never answers must not hold up the writing of a report.
     */
    val network = Executors.newSingleThreadExecutor()
    val saving = Executors.newSingleThreadExecutor()
    val reporting = Executors.newSingleThreadExecutor()
    val copying = Executors.newSingleThreadExecutor()

    /** Whether the app's last run ended in a way the game may have caused. Android keeps the reason. */
    private fun endedBadly(): Boolean {
        val last = getSystemService(ActivityManager::class.java).getHistoricalProcessExitReasons(null, 0, 0)
            .firstOrNull { it.processName == packageName } ?: return false
        return last.reason in setOf(
            ApplicationExitInfo.REASON_CRASH, ApplicationExitInfo.REASON_CRASH_NATIVE, ApplicationExitInfo.REASON_ANR,
            ApplicationExitInfo.REASON_LOW_MEMORY, ApplicationExitInfo.REASON_SIGNALED, ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE,
        )
    }

    private fun asset(name: String) = assets.open(name).use { it.readBytes() }

    fun about(entry: Entry): Map<String, Any?> = linkedMapOf(
        "time" to Instant.now().toString(),
        "game" to entry.version,
        "gameDate" to entry.date,
        "app" to BuildConfig.VERSION_NAME,
        "appNumber" to BuildConfig.VERSION_CODE,
        "phone" to "${Build.MANUFACTURER} ${Build.MODEL}",
        "android" to Build.VERSION.RELEASE,
    )
}
