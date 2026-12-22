package genesis

import java.io.File
import kotlin.test.*

class SessionTest {
    private val p = TestPhone()
    private fun begin(): Session.Show = p.session.open(p.t).also { p.session.shown(p.t) }
    @AfterTest fun clean() { p.dir.deleteRecursively() }

    private fun Session.Step.shows(version: Int, line: String? = null): Session.Show {
        val s = assertIs<Session.Show>(this)
        assertEquals(version, s.opened.entry.version)
        if (line == null) assertNull(s.line) else assertContains(assertNotNull(s.line), line)
        return s
    }

    @Test fun `first opening runs the version inside the app`() { begin().shows(1); assertEquals(1, p.run()) }

    @Test fun `in the first seconds a new version takes over`() {
        begin()
        p.t += 3_000
        p.session.arrived(p.put(2), p.t).shows(2)
    }

    @Test fun `once touched it waits to be asked for`() {
        begin(); p.run()
        p.session.touched()
        assertIs<Session.Offer>(p.session.arrived(p.put(2), p.t + 1_000))
        assertEquals(1, p.session.version)
        p.session.useNewest(p.t + 2_000).shows(2)
    }

    @Test fun `later than the first seconds it waits, and opens next time`() {
        begin(); p.run()
        assertIs<Session.Offer>(p.session.arrived(p.put(2), p.t + Session.FIRST_SECONDS + 1))
        p.reopen().shows(2)
    }

    @Test fun `a version that never starts is dropped for the last good one`() {
        begin(); p.run(); p.put(2)
        p.reopen().shows(2)
        assertEquals(Session.Stay, p.wait(Session.START_LIMIT - 1))
        p.wait(1).shows(1, "Version 2 did not start, so version 1 is back.")
        p.run()
        p.reopen().shows(1)
    }

    @Test fun `the last good one is chosen over a newer one nobody has seen`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run(); p.put(3); p.put(4)
        p.reopen().shows(4)
        p.wait(Session.START_LIMIT).shows(2, "Version 4")
    }

    @Test fun `time off the screen does not count against it`() {
        begin(); p.run(); p.put(2); p.reopen()
        p.session.hidden(p.t)
        p.t += 1_000_000
        p.session.shown(p.t)
        assertEquals(Session.Stay, p.wait(Session.START_LIMIT - 1))
        assertIs<Session.Show>(p.wait(1))
    }

    @Test fun `leaving early any number of times drops nothing`() {
        begin(); p.run(); p.put(2)
        repeat(6) { p.reopen().shows(2); p.wait(Session.PATIENCE - 1) }
    }

    @Test fun `a version that takes the whole app down twice is dropped`() {
        begin(); p.run(); p.put(2)
        p.reopen().shows(2)
        p.reopen(died = true).shows(2)
        p.reopen(died = true).shows(1, "Version 2")
    }

    @Test fun `being ended from outside any number of times drops nothing`() {
        begin(); p.run(); p.put(2)
        repeat(5) { p.reopen(innocent = true).shows(2); p.run(); p.wait(5_000) }
        repeat(5) { p.reopen(innocent = true).shows(2) }
    }

    @Test fun `the same when it says started first`() {
        begin(); p.run(); p.put(2)
        p.reopen(); p.run()
        p.reopen(died = true).shows(2); p.run()
        p.reopen(died = true).shows(1, "Version 2")
    }

    @Test fun `a page that stops is opened again once, then dropped`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run()
        p.session.gone(p.t).shows(2, "opened again")
        p.run()
        p.session.gone(p.t).shows(1, "keeps stopping")
    }

    @Test fun `a page that stops after running well is only opened again`() {
        begin(); p.run()
        repeat(5) {
            p.wait(Session.SETTLED)
            p.session.gone(p.t).shows(1, "opened again")
            p.run()
        }
    }

    @Test fun `the phone taking its memory back is nobody's fault`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run()
        repeat(5) { p.session.hidden(p.t); p.session.gone(p.t).shows(2); p.session.shown(p.t); p.run() }
    }

    @Test fun `when nothing will start it stops trying and a new version is taken at once`() {
        begin()
        assertIs<Session.Say>(p.wait(Session.START_LIMIT))
        assertTrue(p.session.gaveUp)
        assertEquals(Session.Stay, p.wait(100_000))
        assertEquals(Session.Stay, p.session.gone(p.t))
        p.session.touched()
        p.session.arrived(p.put(2), p.t).shows(2)
    }

    @Test fun `when nothing will start it can be opened again by hand, and is tried at the next opening`() {
        begin(); p.wait(Session.START_LIMIT)
        p.session.useNewest(p.t).shows(1)
        p.wait(Session.START_LIMIT)
        p.reopen().shows(1)
        p.run()
        assertFalse(p.shelf.isDropped(1))
    }

    @Test fun `the only version crashing for ever does not go round for ever`() {
        begin(); p.run()
        p.session.gone(p.t).shows(1, "opened again"); p.run()
        assertIs<Session.Say>(p.session.gone(p.t))
        p.reopen().shows(1)
    }

    @Test fun `going back stays there through openings and updates until told otherwise`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run()
        p.session.goBack(1, p.t).shows(1); p.run()
        p.reopen().shows(1); p.run()
        assertEquals(Session.Stay, p.session.arrived(p.put(3), p.t))
        p.reopen().shows(1)
        p.session.useNewest(p.t).shows(3); p.run()
        p.reopen().shows(3)
    }

    @Test fun `a dropped version can be asked for again, and a good one is still in reach`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run(); p.put(3); p.reopen()
        p.wait(Session.START_LIMIT).shows(2, "Version 3"); p.run()
        p.session.goBack(1, p.t).shows(1); p.run()
        p.session.useNewest(p.t).shows(2); p.run()
        p.session.tryAgain(3, p.t).shows(3); p.run()
        p.reopen().shows(3)
        assertIs<Session.Say>(p.session.tryAgain(9, p.t))
    }

    @Test fun `going back again goes one further, and stops at the oldest`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run(); p.put(3); p.reopen(); p.run()
        p.session.goBack(p.shelf.before(3)!!.version, p.t).shows(2)
        p.session.goBack(p.shelf.before(2)!!.version, p.t).shows(1)
        assertNull(p.shelf.before(1))
        assertIs<Session.Say>(p.session.goBack(9, p.t))
    }

    @Test fun `going back to one that no longer starts still ends on one that does`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run()
        p.session.goBack(1, p.t).shows(1)
        p.wait(Session.START_LIMIT).shows(1, "opened again")
        p.wait(Session.START_LIMIT).shows(2, "Version 1")
        p.run(); p.reopen().shows(2)
    }

    @Test fun `one slow start does not cost a version that has worked, nor the choice to stay on it`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run(); p.put(3); p.reopen(); p.run()
        p.session.goBack(2, p.t).shows(2); p.run()
        p.reopen().shows(2)
        p.wait(Session.START_LIMIT).shows(2, "opened again"); p.run()
        assertEquals(2, p.shelf.holding)
        p.wait(Session.SETTLED)
        p.reopen().shows(2)
        p.session.gone(p.t).shows(2, "opened again"); p.run()
        p.wait(Session.SETTLED)
        p.reopen().shows(2)
    }

    @Test fun `a good version that has stopped starting is still dropped`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run()
        p.reopen().shows(2)
        p.wait(Session.START_LIMIT).shows(2, "opened again")
        p.wait(Session.START_LIMIT).shows(1, "Version 2")
    }

    @Test fun `the button that says 2 goes to 2, even when the app got there first`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run(); p.put(3); p.reopen()
        val said = p.shelf.before(3)!!.version
        p.wait(Session.START_LIMIT).shows(2, "Version 3")
        assertEquals(Session.Stay, p.session.goBack(said, p.t))
        assertEquals(2, p.shelf.holding)
        p.run(); p.reopen().shows(2)
    }

    @Test fun `closing the app on a blank page twice is enough`() {
        begin(); p.run(); p.put(2)
        p.reopen().shows(2); p.wait(15_000)
        p.reopen().shows(2); p.wait(15_000)
        p.reopen().shows(1, "Version 2")
    }

    @Test fun `a late start is a start, and is not played over`() {
        begin(); assertIs<Session.Say>(p.wait(Session.START_LIMIT))
        p.t += 2_000; p.run()
        assertFalse(p.session.gaveUp)
        p.session.touched()
        assertIs<Session.Offer>(p.session.arrived(p.put(2), p.t + 600_000))
    }

    @Test fun `a newer app gives a dropped version a new chance`() {
        begin(); p.run(); p.put(5); p.reopen(); p.wait(Session.START_LIMIT).shows(1, "Version 5"); p.run()
        TestPhone(p.dir, first = 5, app = 2).reopen().shows(5)
    }

    @Test fun `three are kept, with the one stayed on and the last good one among them`() {
        begin(); p.run()
        for (v in 2..6) { p.put(v); p.reopen().shows(v); p.run() }
        assertEquals(listOf(6, 5, 4, 1), p.shelf.versions())
        p.session.goBack(4, p.t).shows(4); p.run()
        for (v in 7..9) p.put(v)
        assertContains(p.shelf.versions(), 4)
        assertContains(p.shelf.versions(), 6)
        assertContains(p.shelf.versions(), 9)
        p.reopen().shows(4)
        p.session.useNewest(p.t).shows(9)
        p.wait(Session.START_LIMIT).shows(6, "Version 9")
    }

    @Test fun `a file that went bad on the phone is passed over`() {
        begin(); p.run(); p.put(2)
        val f = File(p.games, "v2/game.html")
        f.writeBytes(f.readBytes().also { it[50] = 1 })
        p.reopen().shows(1)
    }

    @Test fun `half an update left by a dead app is swept away`() {
        begin(); p.run()
        File(p.games, "download.part").writeText("half")
        File(p.games, "v2.new").mkdirs(); File(p.games, "v2.new/game.html").writeText("half")
        File(p.games, "v3").mkdirs(); File(p.games, "v3/game.html").writeText("no about")
        p.reopen(died = true).shows(1)
        assertEquals(listOf("shelf.json"), p.games.list()!!.toList())
    }

    @Test fun `a ruined memory costs nothing`() {
        begin(); p.run(); p.put(2)
        for (junk in listOf("", "{", "[]", "{\"held\":-4,\"good\":7,\"dropped\":[\"x\"],\"tries\":{\"a\":null}}")) {
            File(p.games, "shelf.json").writeText(junk)
            p.reopen().shows(2)
        }
    }

    @Test fun `a phone that cannot write still plays and still falls back`() {
        begin(); p.run(); p.put(2)
        p.session.hidden(p.t)
        File(p.games, "shelf.json").delete()
        File(p.games, "shelf.json/x").mkdirs()
        p.reopen().shows(2)
        p.wait(Session.START_LIMIT).shows(1, "Version 2")
    }

    @Test fun `a newer app brings a newer game inside it`() {
        begin(); p.run(); p.put(2); p.reopen(); p.run()
        val q = TestPhone(p.dir, first = 5)
        q.reopen().shows(5)
        q.wait(Session.START_LIMIT).shows(2, "Version 5")
    }
}
