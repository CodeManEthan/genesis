package genesis

import java.io.File
import java.io.IOException
import kotlin.test.*

class SavesTest {
    private val dir = kotlin.io.path.createTempDirectory("saves").toFile()
    private val saves = Saves(dir)
    @AfterTest fun clean() { dir.deleteRecursively() }
    private fun save(text: String, v: Int = 1) = saves.save("valley", text, v, "2026-01-01T00:00:00Z")

    @Test fun `comes back as it went in`() {
        assertNull(saves.load("valley"))
        for (t in listOf("", "one", "two\nlines\r\n é 😀 \u0000", "x".repeat(3_000_000))) {
            save(t, 4)
            assertEquals(Saves.Saved(t, 4, "2026-01-01T00:00:00Z"), Saves(dir).load("valley"))
        }
    }

    @Test fun `stopped at any byte, there is always a whole save`() {
        save("first"); save("second")
        val whole = File(dir, "valley.save").readBytes()
        for (n in 0 until whole.size) {
            File(dir, "valley.new").writeBytes(whole.copyOf(n))
            assertEquals("second", saves.load("valley")!!.text)
        }
        // Stopped between the two renames.
        File(dir, "valley.save").renameTo(File(dir, "valley.new"))
        assertEquals("second", saves.load("valley")!!.text)
        save("third")
        assertEquals("third", saves.load("valley")!!.text)
    }

    @Test fun `a damaged save gives the one before, and says so`() {
        save("first"); save("second")
        File(dir, "valley.save").writeText("rubbish")
        assertEquals("first", saves.load("valley")!!.text)
        assertTrue(saves.load("valley")!!.older)
        save("third")
        File(dir, "valley.save").delete()
        assertEquals("first", saves.load("valley")!!.text)
    }

    @Test fun `a save that cannot be written says so and leaves the old one`() {
        save("first")
        File(dir, "valley.new/x").mkdirs()
        assertFailsWith<IOException> { save("second") }
        assertEquals("first", saves.load("valley")!!.text)
        assertFailsWith<IOException> { save("half \uD800 a pair") }
        assertEquals("first", saves.load("valley")!!.text)
    }

    @Test fun `a new version that writes nonsense and is dropped costs the old one nothing`() {
        save("months of work", 1)
        repeat(5) { save("nonsense $it", 2) }
        val s = saves.load("valley")!!
        assertEquals("nonsense 4", s.text)
        assertEquals(listOf("months of work"), s.others.map { it.text })
        // And the other way: the old one writing over the new one's.
        save("more work", 1)
        assertEquals(listOf("nonsense 4"), saves.load("valley")!!.others.map { it.text })
        for (v in 3..9) save("by $v", v)
        assertEquals(listOf(8, 7, 6), saves.load("valley")!!.others.map { it.gameVersion })
    }

    @Test fun `a save left without its name is not written over by one that fails`() {
        save("first"); save("second")
        File(dir, "valley.save").renameTo(File(dir, "valley.new"))
        assertFailsWith<IOException> { save("half \uD800 a pair") }
        assertEquals("second", saves.load("valley")!!.text)
        save("third")
        assertEquals("third", saves.load("valley")!!.text)
        assertTrue(String(File(dir, "valley.before").readBytes()).endsWith("second"))
    }

    @Test fun `names cannot leave the folder`() {
        for (n in listOf("", "../x", "a/b", "A", ".x", "a".repeat(41), "x\n")) {
            assertFailsWith<IOException> { saves.save(n, "t", 1, "now") }
            assertFailsWith<IOException> { saves.load(n) }
        }
    }
}
