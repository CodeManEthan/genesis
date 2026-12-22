package genesis

import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.util.zip.ZipInputStream
import kotlin.test.*

class ReportsTest {
    private val dir = kotlin.io.path.createTempDirectory("reports").toFile()
    private val reports = Reports(dir)
    @AfterTest fun clean() { dir.deleteRecursively() }
    private fun make(words: String = "The bridge is gone.") =
        reports.make("2026-01-02-030405", Reports.Parts(byteArrayOf(1, 2, 3), words, mapOf("game" to 2), "log", "state", ""))

    /** A folder run by a program that does whatever a test likes. */
    private class Other(var before: (String) -> Unit = {}, var change: (ByteArray) -> ByteArray = { it }) : Folder {
        val files = sortedMapOf<String, ByteArray>()
        val order = ArrayList<String>()
        override fun open(name: String): Folder.Place = Inner(name)
        inner class Inner(val folder: String) : Folder.Place {
            override fun put(name: String, type: String, bytes: ByteArray) {
                before(name)
                files["$folder/$name"] = change(bytes)
                order.add(name)
            }
            override fun read(name: String) = files["$folder/$name"]
        }
    }

    @Test fun `one folder a report, whole or not there`() {
        val a = make(); val b = make()
        assertEquals(listOf("2026-01-02-030405", "2026-01-02-030405-2"), listOf(a, b))
        assertEquals(listOf(a, b), reports.waiting())
        assertEquals(setOf("picture.png", "words.txt", "about.json", "game-log.txt", "game-state.txt"), File(dir, a).list()!!.toSet())
        File(dir, "2026-01-02-030406.new").mkdirs()
        assertEquals(2, reports.waiting().size)
    }

    @Test fun `copied out, with the last file last, and then not waiting`() {
        val a = make()
        val o = Other()
        assertEquals(Reports.Copied(1, 0, null), reports.copyAll(o))
        assertEquals("about.json", o.order.last())
        assertEquals("The bridge is gone.", String(o.files["genesis-$a/words.txt"]!!))
        assertEquals(Reports.Copied(0, 0, null), reports.copyAll(o))
    }

    @Test fun `a copy that fails waits and is made whole the next time`() {
        make(); make()
        var n = 0
        val o = Other(before = { if (++n == 3) throw IOException("no signal") })
        assertEquals(Reports.Copied(1, 1, "no signal"), reports.copyAll(o))
        o.before = {}
        assertEquals(Reports.Copied(1, 0, null), Reports(dir).copyAll(o))
        assertEquals(10, o.files.size)
    }

    @Test fun `a folder that is gone, or lies about what it wrote`() {
        make()
        assertEquals(1, reports.copyAll(Other(before = { throw SecurityException("taken away") })).left)
        assertEquals(1, reports.copyAll(Other(change = { it.copyOf(it.size / 2) })).left)
        assertEquals(0, reports.copyAll(Other()).left)
    }

    @Test fun `copied ones are kept for a while, waiting ones for good`() {
        repeat(13) { make() }
        reports.copyAll(Other())
        assertEquals(10, dir.list()!!.size)
        repeat(13) { make() }
        assertEquals(13, reports.waiting().size)
    }

    @Test fun `one can be handed over as a single file`() {
        val a = make()
        val out = ByteArrayOutputStream()
        reports.zip(a, out)
        val names = ZipInputStream(ByteArrayInputStream(out.toByteArray())).use { z -> generateSequence { z.nextEntry }.map { it.name }.toList() }
        assertEquals(5, names.size)
        assertTrue(names.all { it.startsWith("genesis-$a/") })
        assertFailsWith<IOException> { reports.zip("../games", ByteArrayOutputStream()) }
        reports.remove("../"); reports.remove(a)
        assertEquals(emptyList(), reports.waiting())
        assertTrue(dir.exists())
    }
}
