package genesis

import java.io.File
import java.io.IOException

/**
 * Named saves in the app's own files. A save is written beside the old one,
 * pushed to the disk, and only then given its name, so there is always a whole
 * one. The copy before it is kept too.
 */
class Saves(private val dir: File) {
    /** [older] is true when the last copy was damaged and the one before it is given instead. */
    data class Saved(val text: String, val gameVersion: Int, val time: String, val older: Boolean)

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
        try {
            new.writeThrough("$MARK ${sha256(body)} $gameVersion $time\n".toByteArray() + body)
            if (read(new) == null) throw IOException("the save did not read back")
            if (read(current) != null) current.moveOver(before)
            new.moveOver(current)
        } catch (e: IOException) {
            if (current.exists()) new.delete()
            throw e
        }
    }

    @Synchronized
    fun load(name: String): Saved? {
        checkName(name)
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
        return Saved(String(body), head[2].toIntOrNull() ?: return null, head[3], older = false)
    }

    private companion object {
        const val MARK = "genesis-save-1"
        const val LARGEST = 32 * 1024 * 1024
        val NAME = Regex("[a-z0-9][a-z0-9-]{0,39}")
    }
}
