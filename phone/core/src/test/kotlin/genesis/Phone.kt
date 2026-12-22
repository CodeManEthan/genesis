package genesis

import java.io.File

/** A phone with version [first] inside its app and an empty folder for the rest. */
class TestPhone(val dir: File = kotlin.io.path.createTempDirectory("phone").toFile(), val first: Int = 1, val app: Int = 1) {
    val games = File(dir, "games")
    val inside = Entry(first, "2026-01-01", "The first one.", "genesis-$first.html", page(first).size.toLong(), sha256(page(first)), 1)
    var shelf = shelf()
    var session = Session(shelf)
    var t = 1_000L

    private fun shelf() = Shelf(games, app, inside) { page(first) }

    /** Close the app, or have it die, and open it again. */
    fun reopen(died: Boolean = false, innocent: Boolean = false): Session.Show {
        if (!died && !innocent) session.hidden(t)
        shelf = shelf()
        if (!died) shelf.endedInnocently()
        session = Session(shelf)
        t += 1_000
        return session.open(t).also { session.shown(t) }
    }

    fun put(version: Int, body: ByteArray = page(version)): Entry {
        val e = Entry(version, "2026-01-02", "News $version", "genesis-$version.html", body.size.toLong(), sha256(body), 1)
        val part = shelf.part()
        part.writeBytes(body)
        check(shelf.add(e, part))
        return e
    }

    fun wait(ms: Long): Session.Step { t += ms; return session.tick(t) }
    fun run(): Int { session.started(t); return session.version }
}
