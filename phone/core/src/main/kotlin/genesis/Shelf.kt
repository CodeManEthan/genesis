package genesis

import java.io.File
import java.io.IOException

/**
 * The versions of the game on the phone, and what is known about each.
 *
 * `first` came inside the app and is always there. The rest are folders under
 * [dir], each one renamed into place only when it is complete. What the shelf
 * remembers (which versions have started, which were dropped, which one to stay
 * on) is one small file; if that file is lost, the worst that happens is that a
 * bad version is tried once more.
 */
class Shelf(
    private val dir: File,
    private val app: Int,
    private val first: Entry,
    private val firstBytes: () -> ByteArray,
) {
    class Opened(val entry: Entry, val bytes: ByteArray, val given: List<Int>)

    private var held: Int? = null
    private val good = sortedSetOf<Int>()
    private val dropped = sortedSetOf<Int>()
    private val tries = sortedMapOf<Int, Int>()
    private var running: Int? = null
    /** The version on screen with its try counted. Still set at the next opening if the app ended under it. */
    private var live: Int? = null
    private val kept = sortedMapOf<Int, Entry>()
    private val memory = File(dir, "shelf.json")

    init {
        remember()
        scan()
    }

    val holding: Int? @Synchronized get() = held

    @Synchronized fun has(version: Int) = version == first.version || version in kept
    @Synchronized fun isDropped(version: Int) = version in dropped
    @Synchronized fun tried(version: Int) = tries[version] ?: 0
    /** Everything that was put aside and is still here, newest first. */
    @Synchronized fun dropped(): List<Int> = versions().filter { it in dropped }
    @Synchronized fun isGood(version: Int) = version in good
    @Synchronized fun entry(version: Int): Entry? = if (version == first.version) first else kept[version]
    @Synchronized fun versions(): List<Int> = (kept.keys + first.version).sortedDescending()

    /** The newest version on the phone that has not been dropped. */
    @Synchronized fun newest(): Entry = versions().firstOrNull { it !in dropped }?.let { entry(it) } ?: first

    /** The one to go back to from [version]: the nearest older one that has not been dropped. */
    @Synchronized fun before(version: Int): Entry? =
        versions().firstOrNull { it < version && it !in dropped }?.let { entry(it) }

    /**
     * Choose what to run and count the try. [prefer] is asked for first; after
     * that the one being stayed on, then the newest. With [fallBack], versions
     * that are known to have started come before newer ones nobody has seen yet.
     */
    @Synchronized fun open(prefer: Int? = null, fallBack: Boolean = false): Opened {
        val given = ArrayList<Int>()
        val rest = versions().filter { it !in dropped }
        val order = LinkedHashSet<Int>()
        prefer?.let { order.add(it) }
        held?.let { order.add(it) }
        if (fallBack) order.addAll(rest.filter { it in good })
        order.addAll(rest)
        for (v in order) {
            if (!has(v) || v in dropped) continue
            if ((tries[v] ?: 0) >= 2) {
                drop(v)
                given.add(v)
                continue
            }
            val bytes = bytes(v)
            if (bytes == null) {
                forget(v)
                continue
            }
            return run(entry(v)!!, bytes, given)
        }
        // Everything has been dropped. The one inside the app is the floor.
        return run(first, firstBytes(), given)
    }

    private fun run(entry: Entry, bytes: ByteArray, given: List<Int>): Opened {
        running = entry.version
        if (held != null && held != entry.version) held = null
        tries.merge(entry.version, 1, Int::plus)
        live = entry.version
        save()
        return Opened(entry, bytes, given)
    }

    @Synchronized fun started(version: Int) {
        good.add(version)
        dropped.remove(version)
        save()
    }

    /** This run ended in an ordinary way, so it does not count against the version. */
    @Synchronized fun uncount(version: Int) {
        val n = (tries[version] ?: 0) - 1
        if (n > 0) tries[version] = n else tries.remove(version)
        live = null
        save()
    }

    /** The app is closed with the version still blank: the try goes on counting, however the app ends after this. */
    @Synchronized fun leftBlank() {
        live = null
        save()
    }

    /** The app ended last time for a reason that had nothing to do with the game, such as being replaced by a newer one. */
    @Synchronized fun endedInnocently() {
        live?.let { uncount(it) }
    }

    @Synchronized fun count(version: Int) {
        tries.merge(version, 1, Int::plus)
        live = version
        save()
    }

    /** It has run long enough to be trusted. */
    @Synchronized fun settled(version: Int) {
        live = null
        if (tries.remove(version) != null) save()
    }

    @Synchronized fun failed(version: Int) {
        drop(version)
        save()
    }

    private fun drop(version: Int) {
        dropped.add(version)
        good.remove(version)
        tries.remove(version)
        if (live == version) live = null
        if (held == version) held = null
    }

    /** Give a dropped version another chance. */
    @Synchronized fun forgive(version: Int) {
        dropped.remove(version)
        tries.remove(version)
        save()
    }

    @Synchronized fun hold(version: Int) {
        held = version
        save()
    }

    @Synchronized fun release() {
        held = null
        save()
    }

    /** Where a download is written before it is known to be good. */
    fun part(): File {
        dir.needFolder()
        return File(dir, "download.part")
    }

    /**
     * Take in a finished download. The bytes are read back from the disk and
     * checked, so what is on the shelf is what was promised.
     */
    fun add(entry: Entry, part: File): Boolean {
        if (part.length() != entry.size || sha256(part.readBytes()) != entry.sha256) {
            part.delete()
            return false
        }
        val new = File(dir, "v${entry.version}.new")
        new.deleteRecursively()
        new.needFolder()
        part.moveOver(File(new, GAME))
        File(new, ABOUT).writeThrough(entry.write().toByteArray())
        new.syncFolder()
        synchronized(this) {
            val home = home(entry.version)
            home.deleteRecursively()
            new.moveOver(home)
            kept[entry.version] = entry
            prune(entry.version)
        }
        return true
    }

    private fun home(version: Int) = File(dir, "v$version")

    private fun bytes(version: Int): ByteArray? {
        if (version == first.version) return firstBytes()
        val e = kept[version] ?: return null
        val f = File(home(version), GAME)
        return try {
            if (f.length() != e.size) null else f.readBytes().takeIf { sha256(it) == e.sha256 }
        } catch (_: IOException) {
            null
        }
    }

    private fun forget(version: Int) {
        kept.remove(version)
        home(version).deleteRecursively()
        if (held == version) held = null
    }

    /** Keep three, and never throw out the one running, the one stayed on or the last that started. */
    private fun prune(new: Int) {
        val keep = LinkedHashSet<Int>()
        listOfNotNull(new, running, held, good.lastOrNull { it in kept || it == first.version }).forEach { keep.add(it) }
        val rest = kept.keys.sortedDescending()
        for (v in rest.filter { it !in dropped } + rest.filter { it in dropped }) if (keep.size < 3) keep.add(v)
        for (v in rest) if (v !in keep) forget(v)
    }

    private fun scan() {
        for (f in dir.listFiles().orEmpty()) {
            val v = FOLDER.matchEntire(f.name)?.groupValues?.get(1)?.toIntOrNull()
            if (v == null) {
                if (f.name != memory.name) f.deleteRecursively()
                continue
            }
            val e = try {
                Entry.read(File(f, ABOUT).readText(), app) as? Entry.Good
            } catch (_: IOException) {
                null
            }
            if (e == null || e.entry.version != v || v == first.version || File(f, GAME).length() != e.entry.size) f.deleteRecursively()
            else kept[v] = e.entry
        }
    }

    private fun remember() {
        val m = try {
            Json.readObject(memory.readText())
        } catch (_: IOException) {
            null
        } ?: return
        fun numbers(key: String) = (m[key] as? List<*>).orEmpty().mapNotNull { (it as? Double)?.toInt() }
        live = m.whole("live", 1L..999_999L)?.toInt()
        held = m.whole("held", 1L..999_999L)?.toInt()
        good.addAll(numbers("good"))
        // What failed may have been the app's fault, so a new app gives every version a new chance.
        if (m.whole("app", 1L..999_999L)?.toInt() != app) return
        dropped.addAll(numbers("dropped"))
        (m["tries"] as? Map<*, *>)?.forEach { (k, v) ->
            val version = k.toString().toIntOrNull()
            val n = (v as? Double)?.toInt()
            if (version != null && n != null) tries[version] = n
        }
    }

    /** A full disk must not stop the game: then this is remembered until the app closes, and no longer. */
    private fun save() {
        try {
            dir.needFolder()
            memory.writeWhole(
                Json.write(
                    linkedMapOf(
                        "app" to app,
                        "held" to held,
                        "live" to live,
                        "good" to good.toList(),
                        "dropped" to dropped.toList(),
                        "tries" to tries.mapKeys { it.key.toString() },
                    ),
                ).toByteArray(),
            )
        } catch (_: IOException) {
        }
    }

    private companion object {
        const val GAME = "game.html"
        const val ABOUT = "about.json"
        val FOLDER = Regex("v([1-9][0-9]{0,5})")
    }
}
