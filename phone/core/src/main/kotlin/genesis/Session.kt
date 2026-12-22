package genesis

/**
 * What happens while the app is open: which version is showing, whether it has
 * reported itself started, and when a newer one may take its place. Times are
 * milliseconds from any clock that only goes forward.
 */
class Session(private val shelf: Shelf) {
    sealed interface Step
    /** Put this version on the screen, with one line to say if there is one. */
    class Show(val opened: Shelf.Opened, val line: String?) : Step
    /** A newer version is ready, and waits to be asked for. */
    class Offer(val entry: Entry) : Step
    class Say(val line: String) : Step
    data object Stay : Step

    lateinit var now: Shelf.Opened private set
    val version get() = now.entry.version
    var started = false; private set

    private var openedAt = 0L
    private var touched = false
    private var visible = false
    private var counted = false
    private var settled = false
    /** Nothing on the phone will start. The page is left alone until something new arrives or is asked for. */
    var gaveUp = false; private set
    /** Time on screen, summed over the stretches it was visible. */
    private var shownFor = 0L
    private var shownSince = 0L
    private var startedAfter = 0L

    fun open(t: Long): Show {
        openedAt = t
        touched = false
        return show(shelf.open(), t, null)
    }

    private fun show(o: Shelf.Opened, t: Long, line: String?): Show {
        now = o
        started = false
        settled = false
        gaveUp = false
        counted = true
        shownFor = 0
        shownSince = t
        val lost = o.given.filter { it != version }.joinToString(" and ") { "version $it" }
        val said = line ?: if (lost.isEmpty()) null else "${lost.replaceFirstChar { it.uppercase() }} did not start, so version $version is back."
        if (!visible) { shelf.uncount(version); counted = false }
        return Show(o, said)
    }

    private fun onScreen(t: Long) = shownFor + if (visible) t - shownSince else 0

    fun shown(t: Long) {
        if (visible) return
        visible = true
        shownSince = t
        if (!settled && !counted) { shelf.count(version); counted = true }
    }

    fun hidden(t: Long) {
        if (!visible) return
        shownFor = onScreen(t)
        visible = false
        // Someone who gives up on a blank page and closes the app has seen it fail as surely as the clock would have.
        if (started || shownFor < PATIENCE) uncount() else if (counted) shelf.leftBlank()
    }

    private fun uncount() {
        if (counted) { shelf.uncount(version); counted = false }
    }

    /** A finger on the game or on the app's own buttons. */
    fun touched() { touched = true }

    fun started(t: Long) {
        if (started) return
        started = true
        gaveUp = false
        startedAfter = onScreen(t)
        shelf.started(version)
    }

    /** Ask now and then, a few times a second at most. */
    fun tick(t: Long): Step {
        if (!visible) return Stay
        val on = onScreen(t)
        if (started) {
            if (!settled && on - startedAfter >= SETTLED) { settled = true; counted = false; shelf.settled(version) }
            return Stay
        }
        return if (on >= START_LIMIT && !gaveUp) didNotStart(t) else Stay
    }

    private fun didNotStart(t: Long): Step {
        val bad = version
        if (shelf.isGood(bad) && shelf.tried(bad) < 2) {
            // It has worked before, so once may be the phone's doing. The second time in a row it is dropped.
            return show(shelf.open(prefer = bad), t, "Version $bad did not start this time, so it was opened again.")
        }
        shelf.failed(bad)
        counted = false
        val next = shelf.open(fallBack = true)
        if (next.entry.version == bad) {
            shelf.uncount(bad)
            gaveUp = true
            return Say("Version $bad has not started, and there is no other version to go back to.")
        }
        return show(next, t, "Version $bad did not start, so version ${next.entry.version} is back.")
    }

    /** The part of the phone that draws the page has stopped, or was taken away for its memory. */
    fun gone(t: Long): Step {
        val v = version
        if (!visible || settled) {
            // Out of sight it is most often the phone wanting its memory back, which is nobody's fault.
            val line = if (visible) AGAIN else null
            uncount()
            return show(shelf.open(prefer = v), t, line)
        }
        if (!started) return if (gaveUp) Stay else didNotStart(t)
        // This run has been counted already, so the second time in a row it is dropped.
        val next = shelf.open(prefer = v)
        if (next.entry.version != v) return show(next, t, "Version $v keeps stopping, so version ${next.entry.version} is back.")
        if (v !in next.given) return show(next, t, AGAIN)
        shelf.uncount(v)
        counted = false
        gaveUp = true
        return Say("Version $v keeps stopping, and there is no other version to go back to.")
    }

    /** A newer version is on the shelf. */
    fun arrived(entry: Entry, t: Long): Step {
        if (gaveUp && entry.version != version) return go(entry.version, t)
        if (shelf.holding != null || entry.version <= version) return Stay
        if (!touched && t - openedAt <= FIRST_SECONDS) return go(entry.version, t)
        return Offer(entry)
    }

    /** Switch because it was asked for: the newest version that has not been dropped. */
    fun useNewest(t: Long): Step {
        shelf.release()
        val to = shelf.newest().version
        return if (to == version && !gaveUp) Stay else go(to, t)
    }

    /** Give a dropped version another chance, because it was asked for. */
    fun tryAgain(dropped: Int, t: Long): Step {
        if (!shelf.has(dropped)) return Say("Version $dropped is no longer on this phone.")
        shelf.release()
        shelf.forgive(dropped)
        return go(dropped, t)
    }

    /** Go to [to], an older version, and stay there. It may be the one running by the time the button is pressed. */
    fun goBack(to: Int, t: Long): Step {
        if (!shelf.has(to)) return Say("Version $to is no longer on this phone.")
        shelf.hold(to)
        return if (to == version && !gaveUp) Stay else go(to, t)
    }

    private fun go(to: Int, t: Long): Step {
        uncount()
        return show(shelf.open(prefer = to), t, null)
    }

    companion object {
        private const val AGAIN = "The game stopped, so it was opened again."
        /** Time on screen a version has to report itself started. */
        const val START_LIMIT = 20_000L
        /** Time on screen after that before it is trusted. */
        const val SETTLED = 60_000L
        /** Time on screen without a start after which closing the app counts against the version. */
        const val PATIENCE = 8_000L
        /** How soon after opening a new version may take over by itself. */
        const val FIRST_SECONDS = 8_000L
    }
}
