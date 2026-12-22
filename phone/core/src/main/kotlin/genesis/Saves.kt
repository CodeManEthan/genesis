package genesis

import java.io.File
import java.io.IOException

/**
 * Named saves in the app's own files. A save is written beside the old one,
 * pushed to the disk, and only then given its name, so there is always a whole
 * one. The copy before it is kept too, and so is the last one each other version
 * of the game wrote: a new version that writes nonsense before it is dropped,
 * or an old one that is gone back to, must not cost what the other had.
 */
class Saves(private val dir: File) {
    /** [older] is true when the last copy was damaged and the one before it is given instead. */
    data class Saved(
        val text: String, val gameVersion: Int, val time: String, val older: Boolean = false,
        /** The last save by each other version of the game, newest version first. */
        val others: List<Saved> = emptyList(),
    )

    @Synchronized
    fun save(name: String, text: String, gameVersion: Int, time: String) {
        checkName(name)
        // Half a character pair would come back as something else, so it is refused rather than changed.
        if (!Charsets.UTF_8.newEncoder().canEncode(text)) throw IOException("the save is not proper text")
        val body = text.toByteArray()
        if (body.size > LARGEST) throw IOException("the save is too large")
        dir.needFolder()
        val new = File(dir, "$name.new")
        val current = File(dir, "$name.save")
        val before = File(dir, "$name.before")
        // The app stopped between the two renames last time: finish that first, or the newest save would be written over.
        if (read(current) == null && read(new) != null) new.moveOver(current)
        val now = read(current)
        if (now != null && now.gameVersion != gameVersion) {
            File(dir, "$name.v${now.gameVersion}").writeWhole(current.readBytes())
            versions(name).drop(OTHERS).forEach { it.delete() }
        }
        try {
            new.writeThrough("$MARK ${sha256(body)} $gameVersion $time\n".toByteArray() + body)
            if (read(new) == null) throw IOException("the save did not read back")
            if (now != null) current.moveOver(before)
            new.moveOver(current)
        } catch (e: IOException) {
            if (current.exists()) new.delete()
            throw e
        }
    }

    @Synchronized
    fun load(name: String): Saved? {
        checkName(name)
        val now = newest(name) ?: return null
        return now.copy(others = versions(name).mapNotNull { read(it) }.filter { it.gameVersion != now.gameVersion })
    }

    private fun versions(name: String): List<File> {
        val shape = Regex(Regex.escape(name) + "\\.v([0-9]{1,6})")
        return dir.listFiles().orEmpty().mapNotNull { f -> shape.matchEntire(f.name)?.let { it.groupValues[1].toInt() to f } }
            .sortedByDescending { it.first }.map { it.second }
    }

    private fun newest(name: String): Saved? {
        read(File(dir, "$name.save"))?.let { return it }
        // The app stopped between the two renames: the new copy is whole and only lacks its name.
        read(File(dir, "$name.new"))?.let { return it }
        return read(File(dir, "$name.before"))?.copy(older = true)
    }

    private fun checkName(name: String) {
        if (!NAME.matches(name)) throw IOException("a save's name is 1 to 40 small letters, digits and dashes")
    }

    private fun read(f: File): Saved? {
        val all = try {
            if (!f.isFile) return null
            f.readBytes()
        } catch (_: IOException) {
            return null
        }
        val line = all.indexOf('\n'.code.toByte())
        if (line < 0) return null
        val head = String(all, 0, line).split(' ')
        if (head.size != 4 || head[0] != MARK) return null
        val body = all.copyOfRange(line + 1, all.size)
        if (sha256(body) != head[1]) return null
        return Saved(String(body), head[2].toIntOrNull() ?: return null, head[3])
    }

    private companion object {
        const val MARK = "genesis-save-1"
        const val OTHERS = 3
        const val LARGEST = 32 * 1024 * 1024
        val NAME = Regex("[a-z0-9][a-z0-9-]{0,39}")
    }
}
