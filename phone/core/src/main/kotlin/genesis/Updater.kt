package genesis

import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Looks for a newer version at one address and brings it onto the shelf.
 * Whatever goes wrong, the shelf is left as it was. This is the only code in
 * the app that asks the network for anything.
 */
class Updater(
    private val address: String,
    private val shelf: Shelf,
    private val app: Int,
    private val wait: Int = 15_000,
    private val longestLook: Long = 30_000,
    private val longestFetch: Long = 10 * 60_000,
) {
    sealed interface Look
    data class Arrived(val entry: Entry) : Look
    data object Newest : Look
    data class NewerApp(val version: Int) : Look
    /** The newest version was tried here before and did not start. */
    data class Dropped(val version: Int) : Look
    data object NoAnswer : Look
    data class Bad(val why: String) : Look
    data object NoRoom : Look
    data object Busy : Look

    private val busy = AtomicBoolean()

    init {
        require(address.endsWith("/"))
    }

    /** [asked] is true when a person pressed the button: then a dropped version gets another chance. */
    fun look(asked: Boolean = false): Look {
        if (!busy.compareAndSet(false, true)) return Busy
        try {
            return find(asked)
        } finally {
            busy.set(false)
        }
    }

    private fun find(asked: Boolean): Look {
        val text = try {
            String(small(address + "latest.json"))
        } catch (_: TooMuch) {
            return Bad("latest.json is too large")
        } catch (_: IOException) {
            return NoAnswer
        }
        val entry = when (val r = Entry.read(text, app)) {
            is Entry.Nonsense -> return Bad("latest.json makes no sense (${r.why})")
            is Entry.NewerApp -> return if (r.version > shelf.versions().first()) NewerApp(r.version) else Newest
            is Entry.Good -> r.entry
        }
        if (shelf.isDropped(entry.version)) {
            if (!asked) return Dropped(entry.version)
            if (shelf.has(entry.version)) {
                shelf.forgive(entry.version)
                return Arrived(entry)
            }
        } else if (shelf.has(entry.version) || entry.version < shelf.newest().version) return Newest

        val part: File
        try {
            part = shelf.part()
            if (part.parentFile!!.usableSpace < entry.size + SPARE) return NoRoom
        } catch (_: IOException) {
            return NoRoom
        }
        try {
            when (fetch(address + entry.file, entry.size, part)) {
                Got.ALL -> {}
                Got.WRONG_SIZE -> return Bad("the file is not the size it should be")
                Got.CUT -> return NoAnswer
                Got.NO_ROOM -> return NoRoom
            }
            if (!shelf.add(entry, part)) return Bad("the file is not the one that was promised")
        } catch (_: IOException) {
            return NoRoom
        } finally {
            part.delete()
        }
        if (asked) shelf.forgive(entry.version)
        return Arrived(entry)
    }

    private class TooMuch : IOException()
    private enum class Got { ALL, WRONG_SIZE, CUT, NO_ROOM }

    private fun ask(url: String): HttpURLConnection {
        val c = URI(url).toURL().openConnection() as HttpURLConnection
        c.connectTimeout = wait
        c.readTimeout = wait
        c.instanceFollowRedirects = false
        c.useCaches = false
        // The system's own words here would give away the phone's model.
        c.setRequestProperty("User-Agent", "Genesis")
        c.setRequestProperty("Accept-Encoding", "identity")
        try {
            if (c.responseCode != 200) throw IOException("answered ${c.responseCode}")
        } catch (e: Exception) {
            c.disconnect()
            throw if (e is IOException) e else IOException(e)
        }
        return c
    }

    private fun small(url: String): ByteArray {
        val end = System.nanoTime() + longestLook * 1_000_000
        val c = ask(url)
        try {
            val out = java.io.ByteArrayOutputStream()
            val buffer = ByteArray(4096)
            c.inputStream.use { from ->
                while (true) {
                    val n = from.read(buffer)
                    if (n < 0) return out.toByteArray()
                    out.write(buffer, 0, n)
                    if (out.size() > 16 * 1024) throw TooMuch()
                    if (System.nanoTime() > end) throw IOException("too slow")
                }
            }
        } finally {
            c.disconnect()
        }
    }

    private fun fetch(url: String, size: Long, to: File): Got {
        val end = System.nanoTime() + longestFetch * 1_000_000
        val c = try {
            ask(url)
        } catch (_: IOException) {
            return Got.CUT
        }
        try {
            val stated = c.contentLengthLong
            if (stated >= 0 && stated != size) return Got.WRONG_SIZE
            val out = try {
                FileOutputStream(to)
            } catch (_: IOException) {
                return Got.NO_ROOM
            }
            out.use {
                val buffer = ByteArray(64 * 1024)
                var had = 0L
                while (true) {
                    val n = try {
                        c.inputStream.read(buffer)
                    } catch (_: IOException) {
                        return Got.CUT
                    }
                    if (n < 0) break
                    had += n
                    if (had > size) return Got.WRONG_SIZE
                    if (System.nanoTime() > end) return Got.CUT
                    try {
                        out.write(buffer, 0, n)
                    } catch (_: IOException) {
                        return Got.NO_ROOM
                    }
                }
                if (had != size) return Got.CUT
                try {
                    out.fd.sync()
                } catch (_: IOException) {
                    return Got.NO_ROOM
                }
            }
            return Got.ALL
        } finally {
            c.disconnect()
        }
    }

    private companion object {
        /** Room to leave for saves and reports, on top of the file itself. */
        const val SPARE = 8L * 1024 * 1024
    }
}
