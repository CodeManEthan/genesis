package genesis

import java.io.File
import java.io.IOException
import java.io.OutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

/** A folder somewhere else on the phone that reports are copied into. */
interface Folder {
    /** Find or make a folder in it. */
    fun open(name: String): Place

    interface Place {
        /** Write a file, taking the place of one with the same name. */
        fun put(name: String, type: String, bytes: ByteArray)
        /** Read it back, or null when it isn't there. */
        fun read(name: String): ByteArray?
    }
}

/**
 * Reports, one folder each. A report is made whole and then given its name. It
 * waits until it has been copied out and read back; copied ones are kept for a
 * while in case the copy is lost.
 */
class Reports(private val dir: File) {
    class Parts(
        val picture: ByteArray?,
        val words: String,
        /** Time, versions, phone. */
        val about: Map<String, Any?>,
        /** What the game handed over, if it answered. */
        val log: String?,
        val state: String?,
        /** The last lines the page wrote to its console. */
        val console: String?,
    )

    data class Copied(val done: Int, val left: Int, val trouble: String?)

    /** [stamp] is the time as 2026-01-31-235959. Returns the report's name. */
    @Synchronized
    fun make(stamp: String, parts: Parts): String {
        require(STAMP.matches(stamp))
        dir.needFolder()
        var name = stamp
        var n = 1
        while (File(dir, name).exists()) name = "$stamp-${++n}"
        val new = File(dir, "$name.new")
        new.deleteRecursively()
        try {
            new.needFolder()
            parts.picture?.let { File(new, "picture.png").writeThrough(it) }
            File(new, "words.txt").writeThrough(parts.words.toByteArray())
            parts.log?.let { File(new, "game-log.txt").writeThrough(it.toByteArray()) }
            parts.state?.let { File(new, "game-state.txt").writeThrough(it.toByteArray()) }
            parts.console?.takeIf { it.isNotEmpty() }?.let { File(new, "console.txt").writeThrough(it.toByteArray()) }
            File(new, LAST).writeThrough(Json.write(parts.about).toByteArray())
            new.syncFolder()
            new.moveOver(File(dir, name))
        } catch (e: IOException) {
            new.deleteRecursively()
            throw e
        }
        return name
    }

    /** Oldest first. */
    @Synchronized fun waiting(): List<String> = all().filter { !File(it, COPIED).exists() }.map { it.name }

    private fun all() = dir.listFiles().orEmpty().filter { it.isDirectory && NAME.matches(it.name) }.sortedBy { it.name }

    private fun files(report: File) =
        report.listFiles().orEmpty().filter { it.isFile && it.name in TYPES }.sortedBy { if (it.name == LAST) "~" else it.name }

    @Synchronized
    fun remove(name: String) {
        if (NAME.matches(name)) File(dir, name).deleteRecursively()
    }

    /** Copy out everything that waits. One that fails goes on waiting, and the rest are still tried. */
    fun copyAll(to: Folder): Copied {
        var done = 0
        var trouble: String? = null
        for (name in waiting()) {
            try {
                val report = File(dir, name)
                val place = to.open("genesis-$name")
                for (f in files(report)) {
                    val bytes = f.readBytes()
                    place.put(f.name, TYPES.getValue(f.name), bytes)
                    if (place.read(f.name)?.contentEquals(bytes) != true) throw IOException("${f.name} did not arrive whole")
                }
                File(report, COPIED).writeThrough(ByteArray(0))
                done++
            } catch (e: Exception) {
                // A folder belongs to another program, which may fail in any way it likes.
                trouble = e.message ?: e.javaClass.simpleName
            }
        }
        prune()
        return Copied(done, waiting().size, trouble)
    }

    @Synchronized
    private fun prune() {
        all().filter { File(it, COPIED).exists() }.dropLast(KEEP).forEach { it.deleteRecursively() }
    }

    fun zip(name: String, out: OutputStream) {
        if (!NAME.matches(name)) throw IOException("no such report")
        ZipOutputStream(out).use { z ->
            for (f in files(File(dir, name))) {
                z.putNextEntry(ZipEntry("genesis-$name/${f.name}"))
                f.inputStream().use { it.copyTo(z) }
                z.closeEntry()
            }
        }
    }

    private companion object {
        const val COPIED = "copied"
        /** Written last, so a folder that has it is whole. */
        const val LAST = "about.json"
        const val KEEP = 10
        val STAMP = Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{6}")
        val NAME = Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{6}(-[0-9]+)?")
        val TYPES = mapOf(
            "picture.png" to "image/png", "words.txt" to "text/plain", "game-log.txt" to "text/plain",
            "game-state.txt" to "text/plain", "console.txt" to "text/plain", LAST to "application/json",
        )
    }
}
