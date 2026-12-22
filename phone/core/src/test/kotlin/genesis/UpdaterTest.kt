package genesis

import java.io.File
import java.net.Socket
import kotlin.test.*

class UpdaterTest {
    private val phone = TestPhone()
    private val server = LyingServer()
    private val updater = Updater(server.address, phone.shelf, app = 1, wait = 400, longestLook = 1_000, longestFetch = 1_500)

    @BeforeTest fun open() { phone.session.open(phone.t); phone.session.shown(phone.t); phone.run() }
    @AfterTest fun close() { server.close(); phone.dir.deleteRecursively() }

    /** Whatever happened, the version that was there is what opens next, and nothing is left lying about. */
    private fun unharmed() {
        assertEquals(1, phone.reopen().opened.entry.version)
        assertContentEquals(page(1), phone.session.now.bytes)
        assertEquals(listOf("shelf.json"), phone.games.list()!!.toList())
    }

    private inline fun <reified T : Updater.Look> spoiled(change: () -> Unit) {
        change()
        assertIs<T>(updater.look())
        unharmed()
    }

    @Test fun `a good version comes in and opens next time`() {
        val e = server.publish(2)
        assertEquals(Updater.Arrived(e), updater.look())
        assertEquals(Updater.Newest, updater.look())
        val o = phone.reopen()
        assertEquals(e, o.opened.entry)
        assertContentEquals(page(2), o.opened.bytes)
    }

    @Test fun `only two things are asked for, and nothing about the phone is said`() {
        server.publish(2)
        updater.look()
        assertEquals(listOf("GET /latest.json HTTP/1.1", "GET /genesis-2.html HTTP/1.1"), server.asked.map { it.lineSequence().first() })
        for (a in server.asked) assertContains(a, "User-Agent: Genesis\n")
    }

    @Test fun `a file cut off part way`() = spoiled<Updater.NoAnswer> {
        server.publish(2)
        server.answers["genesis-2.html"] = { it.answer("200 OK", page(2).copyOf(1000), page(2).size.toLong()) }
    }
    @Test fun `a file cut off part way that never said how long it was`() = spoiled<Updater.NoAnswer> {
        server.publish(2)
        server.answers["genesis-2.html"] = { it.answer("200 OK", page(2).copyOf(1000), null) }
    }
    @Test fun `the wrong hash`() = spoiled<Updater.Bad> { server.publish(2, hash = "0".repeat(64)) }
    @Test fun `the right size and the wrong bytes`() = spoiled<Updater.Bad> {
        server.publish(2)
        server.says("genesis-2.html", page(2).also { it[40] = 7 })
    }
    @Test fun `an old version`() = spoiled<Updater.Newest> { server.publish(2); server.says("latest.json", phone.inside.copy(version = 1).write().toByteArray()) }
    @Test fun `a file far longer than promised`() = spoiled<Updater.Bad> {
        server.publish(2)
        server.answers["genesis-2.html"] = { s: Socket ->
            s.answer("200 OK", ByteArray(0), null)
            val junk = ByteArray(1 shl 16)
            while (true) s.getOutputStream().write(junk)
        }
    }
    @Test fun `a file that promises to be huge`() = spoiled<Updater.Bad> { server.publish(2, size = LARGEST_GAME + 1) }
    @Test fun `an endless latest`() = spoiled<Updater.Bad> { server.says("latest.json", ByteArray(1 shl 20) { '['.code.toByte() }) }
    @Test fun `garbage for latest`() = spoiled<Updater.Bad> { server.says("latest.json", ByteArray(900) { (it * 37).toByte() }) }
    @Test fun `a sign-in page for latest`() = spoiled<Updater.Bad> { server.says("latest.json", "<html>Welcome to the train</html>".toByteArray()) }
    @Test fun `an empty latest`() = spoiled<Updater.Bad> { server.says("latest.json", ByteArray(0)) }
    @Test fun `nothing there`() = spoiled<Updater.NoAnswer> { }
    @Test fun `the file is missing`() = spoiled<Updater.NoAnswer> { server.publish(2); server.answers.remove("genesis-2.html") }
    @Test fun `no answer at all`() = spoiled<Updater.NoAnswer> { server.answers["latest.json"] = { Thread.sleep(3_000) } }
    @Test fun `nobody at the door`() = spoiled<Updater.NoAnswer> { server.close() }
    @Test fun `not even the right language`() = spoiled<Updater.NoAnswer> { server.answers["latest.json"] = { it.getOutputStream().write("hello\n".toByteArray()) } }

    @Test fun `an answer that drips for ever`() = spoiled<Updater.NoAnswer> {
        server.publish(2)
        server.answers["genesis-2.html"] = { s ->
            s.answer("200 OK", ByteArray(0), page(2).size.toLong())
            while (true) { s.getOutputStream().write(46); Thread.sleep(100) }
        }
    }

    @Test fun `a redirect is not followed`() {
        LyingServer().use { other ->
            server.answers["latest.json"] = { it.answer("302 Found", ByteArray(0), more = "Location: ${other.address}latest.json\r\n") }
            other.publish(2)
            assertEquals(Updater.NoAnswer, updater.look())
            assertTrue(other.asked.isEmpty())
        }
        unharmed()
    }

    @Test fun `a version for a newer app`() {
        server.publish(2, needs = 2)
        assertEquals(Updater.NewerApp(2), updater.look())
        assertEquals(1, server.asked.size)
        unharmed()
    }

    @Test fun `a full disk`() {
        server.publish(2)
        // A folder where the download should go stands in for a disk that refuses to write.
        File(phone.games, "download.part/x").mkdirs()
        assertEquals(Updater.NoRoom, updater.look())
        unharmed()
    }

    @Test fun `a slow answer that is right in the end`() {
        val e = server.publish(2)
        val whole = page(2)
        server.answers["genesis-2.html"] = { s ->
            s.answer("200 OK", ByteArray(0), whole.size.toLong())
            for (i in whole.indices step 1000) { Thread.sleep(100); s.getOutputStream().write(whole, i, minOf(1000, whole.size - i)) }
        }
        assertEquals(Updater.Arrived(e), updater.look())
    }

    @Test fun `a dropped version is not fetched again by itself, only when asked`() {
        val e = server.publish(2)
        updater.look()
        phone.reopen()
        phone.wait(Session.START_LIMIT)
        assertEquals(1, phone.session.version)
        val u = Updater(server.address, phone.shelf, 1, wait = 400)
        val before = server.asked.size
        assertEquals(Updater.Dropped(2), u.look())
        assertEquals(before + 1, server.asked.size)
        assertEquals(1, phone.reopen().opened.entry.version)
        assertEquals(Updater.Arrived(e), Updater(server.address, phone.shelf, 1, wait = 400).look(asked = true))
        assertEquals(2, phone.reopen().opened.entry.version)
    }

    @Test fun `a new version after a dropped one is taken`() {
        server.publish(2); updater.look(); phone.reopen(); phone.wait(Session.START_LIMIT)
        val e = server.publish(3)
        assertEquals(Updater.Arrived(e), Updater(server.address, phone.shelf, 1, wait = 400).look())
        assertEquals(3, phone.reopen().opened.entry.version)
    }
}
