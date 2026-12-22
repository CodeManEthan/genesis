package com.codemanethan.genesis

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.text.InputType
import android.util.Log
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.PixelCopy
import android.view.RoundedCorner
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.window.OnBackInvokedDispatcher
import genesis.Edges
import genesis.Entry
import genesis.Frame
import genesis.Reports
import genesis.Session
import genesis.Shelf
import genesis.Updater
import genesis.writeWhole
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

/** The one screen: the game, a button beside it, and the menu behind the button. */
class MainActivity : Activity() {
    private val phone get() = application as Phone
    private val look by lazy { Look(this) }
    private val main = Handler(Looper.getMainLooper())
    private lateinit var session: Session

    private lateinit var root: FrameLayout
    private lateinit var stage: FrameLayout
    private lateinit var button: ImageButton
    private lateinit var line: TextView
    private lateinit var ready: TextView
    private var panel: View? = null

    private var game: Game? = null
    private var switching = false
    private var visible = false
    private var hiddenAt = 0L
    /** The page was taken away while the app was out of sight; it is brought back on return. */
    private var lost = false

    private var looking = false
    private var lookSaid = "Not looked for a newer version yet."
    private var waitingSaid = ""
    private var folderSaid: String? = null
    private var folderPicked = false
    private var shot: Shot? = null

    /** What a report is made of, taken before the menu covered the game. */
    private class Shot(val picture: Bitmap?, val opened: Entry, val console: String) {
        var log: String? = null
        var state: String? = null
    }

    private fun now() = SystemClock.elapsedRealtime()

    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        build()
        window.setDecorFitsSystemWindows(false)
        onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) {
            if (panel != null) closePanel() else say("The game stays open. Swipe up from the bottom to leave it.")
        }
        session = Session(phone.shelf)
        act(session.open(now()))
        lookForNewer(asked = false)
    }

    override fun onStart() {
        super.onStart()
        visible = true
        if (lost) { lost = false; act(session.gone(now())) }
        session.shown(now())
        game?.resume()
        main.post(ticking)
        copyReports()
        if (hiddenAt != 0L && now() - hiddenAt > 10 * 60_000) lookForNewer(asked = false)
    }

    override fun onStop() {
        super.onStop()
        visible = false
        hiddenAt = now()
        main.removeCallbacks(ticking)
        session.hidden(now())
        game?.pause()
        keepDraft()
    }

    override fun onDestroy() {
        super.onDestroy()
        main.removeCallbacksAndMessages(null)
        game?.destroy()
        game = null
    }

    private val ticking = object : Runnable {
        override fun run() {
            if (!switching) act(session.tick(now()))
            main.postDelayed(this, 500)
        }
    }

    override fun dispatchTouchEvent(e: MotionEvent): Boolean { session.touched(); return super.dispatchTouchEvent(e) }
    override fun dispatchKeyEvent(e: KeyEvent): Boolean { session.touched(); return super.dispatchKeyEvent(e) }

    override fun onWindowFocusChanged(has: Boolean) {
        super.onWindowFocusChanged(has)
        if (has) hideBars()
    }

    /* ---------------------------------- the game --------------------------------- */

    private fun act(step: Session.Step) {
        when (step) {
            is Session.Show -> show(step)
            is Session.Offer -> offer(step.entry)
            is Session.Say -> say(step.line, long = true)
            Session.Stay -> {}
        }
    }

    private fun show(step: Session.Show) {
        step.line?.let { say(it, long = true) }
        ready.visibility = View.GONE
        val old = game
        if (old == null) return put(step.opened)
        if (switching) return
        switching = true
        old.close {
            switching = false
            if (!isDestroyed) put(session.now)
        }
    }

    private fun put(opened: Shelf.Opened) {
        stage.removeAllViews()
        Log.i(TAG, "opened version ${opened.entry.version}")
        lateinit var g: Game
        g = Game(
            this, phone, opened,
            started = {
                if (game === g) {
                    Log.i(TAG, "started version ${g.version}")
                    session.started(now())
                }
            },
            gone = {
                if (game === g) {
                    Log.i(TAG, "the page of version ${g.version} is gone")
                    if (visible) act(session.gone(now())) else lost = true
                }
            },
        )
        game = g
        stage.addView(g.web, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        if (!visible && hiddenAt != 0L) g.pause()
        // An open menu speaks of the version that was here before.
        if (panel == null) g.web.requestFocus() else if (panel?.tag == MENU) openMenu()
    }

    /* ---------------------------------- updates ---------------------------------- */

    private fun lookForNewer(asked: Boolean) {
        if (looking) return
        looking = true
        lookSaid = "Looking for a newer version…"
        val phone = phone
        phone.network.execute {
            val found = phone.updater.look(asked)
            main.post { if (!isDestroyed) { looking = false; found(found, asked) } }
        }
    }

    private fun found(found: Updater.Look, asked: Boolean) {
        Log.i(TAG, "looked: $found")
        lookSaid = when (found) {
            is Updater.Arrived -> "Version ${found.entry.version} is ready."
            Updater.Newest -> "There is nothing newer."
            is Updater.NewerApp -> "Version ${found.version} is out, but it needs a newer Genesis app than this one (${BuildConfig.VERSION_NAME}). Install the newer app to play it."
            is Updater.Dropped -> "Version ${found.version} did not start on this phone, so it was put aside. Check now to try it again."
            Updater.NoAnswer -> "The newest version could not be reached. The game goes on without it."
            is Updater.Bad -> "What was found is not right (${found.why}), so it was left alone."
            Updater.NoRoom -> "There is no room on the phone for the newer version."
            Updater.Busy -> "Still looking."
        }
        if (found is Updater.Arrived && !switching) act(session.arrived(found.entry, now()))
        else if (found is Updater.NewerApp && !asked) say(lookSaid, long = true)
        if (panel?.tag == MENU) openMenu()
    }

    private fun offer(entry: Entry) {
        Log.i(TAG, "offered version ${entry.version}")
        ready.visibility = View.VISIBLE
        ready.text = "New version ready"
        // After a while it folds into the menu, which goes on offering it.
        main.removeCallbacks(fold)
        main.postDelayed(fold, 30_000)
    }

    private val fold = Runnable { ready.visibility = View.GONE }

    private fun switchTo(step: Session.Step) {
        closePanel()
        act(step)
    }

    /* ------------------------------------ menu ----------------------------------- */

    private fun pressed() {
        val g = game
        if (panel != null) return
        button.isEnabled = false
        takePicture { picture ->
            button.isEnabled = true
            val s = Shot(picture, session.now.entry, g?.consoleLines.orEmpty())
            shot = s
            g?.handover { log, state -> s.log = log; s.state = state }
            openMenu()
            countReports()
        }
    }

    private fun takePicture(then: (Bitmap?) -> Unit) {
        var once = false
        fun give(b: Bitmap?) { if (!once) { once = true; if (!isDestroyed) then(b) } }
        try {
            val b = Bitmap.createBitmap(root.width, root.height, Bitmap.Config.ARGB_8888)
            PixelCopy.request(window, b, { give(if (it == PixelCopy.SUCCESS) b else null) }, main)
            main.postDelayed({ give(null) }, 800)
        } catch (_: IllegalArgumentException) {
            give(null)
        }
    }

    private fun openMenu(): Unit = with(look) {
        val e = session.now.entry
        val list = column()
        list.add(text("Genesis", 22f, bold = true), 0)
        list.add(text("Version ${e.version}, made ${e.date}"), 0)
        if (e.news.isNotEmpty()) list.add(text("What's new: ${e.news}"), 0)
        phone.shelf.holding?.let { list.add(text("Staying on version $it until a newer one is chosen here.", 14f, R.color.soft), 0) }
        if (session.gaveUp) list.add(button("Open the game again", strong = true) { switchTo(session.useNewest(now())) })
        val newest = phone.shelf.newest().version
        if (newest > e.version) list.add(button("Use version $newest", strong = true) { switchTo(session.useNewest(now())) }, 12)
        for (v in phone.shelf.dropped()) if (v != e.version) list.add(button("Try version $v again") { switchTo(session.tryAgain(v, now())) })
        list.add(text(lookSaid, 14f, R.color.soft))
        list.add(button("Check now") { lookForNewer(asked = true); openMenu() })
        phone.shelf.before(e.version)?.let { b ->
            list.add(button("Go back to version ${b.version}") { switchTo(session.goBack(b.version, now())) })
        }
        list.add(button("Say what's wrong", strong = true) { openForm() }, 16)
        if (waitingSaid.isNotEmpty()) list.add(text(waitingSaid, 14f, R.color.soft))
        val names = waitingNames
        if (names.isNotEmpty()) list.add(button("Waiting reports") { openWaiting() })
        list.add(button(if (!folderPicked) "Pick a folder for reports" else "Pick another folder for reports") { pickFolder() })
        list.add(button("Back to the game") { closePanel() }, 16)
        list.add(text("App ${BuildConfig.VERSION_NAME}", 13f, R.color.soft))
        openPanel(list, MENU)
    }

    private fun openForm(): Unit = with(look) {
        val s = shot ?: return@with
        val words = EditText(this@MainActivity).apply {
            id = R.id.words
            hint = "What is wrong?"
            textSize = 16f
            minLines = 3
            maxLines = 8
            gravity = Gravity.TOP
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            setTextColor(color(R.color.ink))
            setHintTextColor(color(R.color.soft))
            background = round(0x14413a55)
            setPadding(dp(12), dp(12), dp(12), dp(12))
            setText(draft())
            setSelection(text.length)
        }
        val list = column()
        list.add(text("Say what's wrong", 22f, bold = true), 0)
        if (s.picture != null) list.addView(
            ImageView(this@MainActivity).apply {
                setImageBitmap(s.picture)
                contentDescription = "The game as it was"
                scaleType = ImageView.ScaleType.FIT_START
                adjustViewBounds = true
            },
            LinearLayout.LayoutParams(WRAP_CONTENT, dp(140)).apply { topMargin = dp(8) },
        ) else list.add(text("There is no picture this time.", 14f, R.color.soft))
        list.add(words)
        list.add(row(button("Not now") { if (keepDraft()) openMenu() }, button("Keep it", strong = true) { it.isEnabled = false; keep(s, words.text.toString(), it) }))
        list.add(text("Kept with it: the picture, the time, the versions, the phone's model, and what the game says of itself.", 13f, R.color.soft))
        openPanel(list, FORM)
        words.requestFocus()
        window.insetsController?.show(WindowInsets.Type.ime())
    }

    private fun keep(s: Shot, words: String, pressed: TextView) {
        val phone = phone
        val about = phone.about(s.opened)
        val form = panel
        keepDraft()
        phone.reporting.execute {
            val kept = try {
                val png = s.picture?.let { b -> ByteArrayOutputStream().also { b.compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray() }
                phone.reports.make(LocalDateTime.now().format(STAMP), Reports.Parts(png, words, about, s.log, s.state, s.console))
                if (draft() == words) draftFile.delete()
                true
            } catch (_: IOException) {
                false
            }
            main.post {
                if (isDestroyed) return@post
                if (!kept) {
                    pressed.isEnabled = true
                    return@post say("The report could not be written. Is the phone full? The words are still here.", long = true)
                }
                Log.i(TAG, "kept a report")
                if (panel === form) drop()
                copyReports(tell = true)
            }
        }
    }

    private fun openWaiting(): Unit = with(look) {
        val list = column()
        list.add(text("Waiting reports", 22f, bold = true), 0)
        for (name in waitingNames.asReversed()) {
            list.add(text(name.take(10) + " at " + name.substring(11, 13) + ":" + name.substring(13, 15)), 12)
            list.add(row(
                button("Share") { share(name) },
                button("Delete") { b ->
                    if (b.tag == null) { b.tag = "sure"; b.text = "Really delete" }
                    else phone.reporting.execute { phone.reports.remove(name); main.post { countReports { if (waitingNames.isEmpty()) openMenu() else openWaiting() } } }
                },
            ), 0)
        }
        list.add(button("Back to the menu") { openMenu() }, 16)
        openPanel(list, WAITING)
    }

    private fun openPanel(list: View, tag: String) {
        val old = panel
        val again = old?.tag == tag
        val at = (old?.findViewById<ScrollView>(R.id.scroll))?.scrollY ?: 0
        val scroll = ScrollView(this).apply {
            id = R.id.scroll
            background = look.round(getColor(R.color.card), 20)
            isClickable = true
            addView(list.apply { setPadding(look.dp(20), look.dp(16), look.dp(20), look.dp(16)) })
        }
        val back = FrameLayout(this).apply {
            this.tag = tag
            setBackgroundColor(0x66000000)
            isClickable = true
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
            setOnClickListener { closePanel() }
            addView(scroll, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL))
        }
        old?.let { root.removeView(it) }
        panel = back
        game?.web?.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        root.addView(back, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
        line.bringToFront()
        place()
        if (again) scroll.post { scroll.scrollTo(0, at) }
    }

    private fun closePanel() {
        if (keepDraft()) drop()
    }

    private fun drop() {
        panel?.let { root.removeView(it) }
        panel = null
        shot = null
        window.insetsController?.hide(WindowInsets.Type.ime())
        game?.web?.let { it.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_AUTO; it.requestFocus() }
    }

    /* ----------------------------------- reports --------------------------------- */

    private var waitingNames = emptyList<String>()
    private val draftFile by lazy { File(filesDir, "draft.txt") }

    private fun draft() = try { draftFile.readText() } catch (_: IOException) { "" }

    /** Words typed and not yet kept are there the next time, even if the phone closes the app. */
    private fun keepDraft(): Boolean {
        val words = panel?.takeIf { it.tag == FORM }?.findViewById<EditText>(R.id.words)?.text?.toString() ?: return true
        return try {
            if (words.isBlank()) draftFile.delete() else draftFile.writeWhole(words.toByteArray())
            true
        } catch (_: IOException) {
            say("The phone is full, so the words can't be put aside. They stay here until there is room.", long = true)
            false
        }
    }

    private fun copyReports(tell: Boolean = false) {
        val phone = phone
        phone.copying.execute {
            val folder = PickedFolder.picked(phone)
            val done = if (folder != null && phone.reports.waiting().isNotEmpty()) phone.reports.copyAll(folder) else null
            if (done != null) Log.i(TAG, "copied ${done.done} reports, ${done.left} left")
            val called = folder?.name()
            main.post {
                if (isDestroyed) return@post
                folderIs(folder != null, called)
                countReports()
                if (tell && done?.left == 0) say("Copied to the folder.")
            }
        }
        if (tell) countReports { say("Kept on this phone. $waitingSaid", log = false) }
    }

    private fun folderIs(picked: Boolean, called: String?) {
        folderPicked = picked
        folderSaid = called
    }

    private fun countReports(then: () -> Unit = {}) {
        val phone = phone
        phone.reporting.execute {
            val names = phone.reports.waiting()
            val picked = PickedFolder.picked(phone) != null
            main.post {
                if (isDestroyed) return@post
                waitingNames = names
                folderPicked = picked
                val n = when (names.size) { 0 -> "No reports are waiting."; 1 -> "1 report is waiting."; else -> "${names.size} reports are waiting." }
                waitingSaid = when {
                    !picked && names.isEmpty() -> ""
                    !picked -> "$n No folder is picked yet."
                    folderSaid == null -> "$n The folder has not answered. If that goes on, pick it again."
                    names.isEmpty() -> "Reports are copied to $folderSaid. None are waiting."
                    else -> "$n They go to $folderSaid, now or at the next opening."
                }
                if (panel?.tag == MENU) openMenu()
                then()
            }
        }
    }

    private fun pickFolder() = try {
        @Suppress("DEPRECATION")
        startActivityForResult(PickedFolder.ask(), PICK)
    } catch (_: ActivityNotFoundException) {
        say("This phone has no folder picker.")
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(request: Int, result: Int, data: Intent?) {
        val tree = data?.data
        if (request != PICK || result != RESULT_OK || tree == null) return
        try {
            PickedFolder.pick(this, tree)
            Log.i(TAG, "a folder was picked")
        } catch (_: SecurityException) {
            say("That folder can't be kept. Pick another.")
        }
        copyReports()
    }

    private fun share(name: String) {
        val phone = phone
        phone.reporting.execute {
            val ask = try { SharedReport.pack(phone, phone.reports, name) } catch (_: IOException) { null }
            main.post { if (!isDestroyed) if (ask != null) startActivity(ask) else say("The report could not be packed.") }
        }
    }

    /* ----------------------------------- the screen ------------------------------ */

    private fun build() {
        stage = FrameLayout(this)
        button = ImageButton(this).apply {
            setImageResource(R.drawable.menu)
            background = null
            contentDescription = "Menu"
            setOnClickListener { pressed() }
        }
        line = look.text("", color = R.color.card).apply {
            background = look.round(getColor(R.color.line_back))
            setPadding(look.dp(16), look.dp(10), look.dp(16), look.dp(10))
            visibility = View.GONE
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        }
        ready = look.button("New version ready", strong = true) { switchTo(session.useNewest(now())) }.apply { visibility = View.GONE }
        root = object : FrameLayout(this) {
            override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) {
                super.onSizeChanged(w, h, ow, oh)
                post { place() }
            }
        }
        root.setBackgroundColor(getColor(R.color.edge))
        root.addView(stage)
        root.addView(button)
        root.addView(ready, FrameLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT))
        root.addView(line, FrameLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT))
        root.setOnApplyWindowInsetsListener { _, i -> root.post { place() }; i }
        setContentView(root)
    }

    private fun hideBars() {
        window.insetsController?.apply {
            systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsets.Type.systemBars())
        }
    }

    private fun place() {
        val i = root.rootWindowInsets ?: return
        if (root.width == 0) return
        val camera = i.getInsets(WindowInsets.Type.displayCutout())
        val bars = i.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars())
        val corner = listOf(
            RoundedCorner.POSITION_TOP_LEFT, RoundedCorner.POSITION_TOP_RIGHT, RoundedCorner.POSITION_BOTTOM_LEFT, RoundedCorner.POSITION_BOTTOM_RIGHT,
        ).maxOf { i.getRoundedCorner(it)?.radius ?: 0 }
        val f = Frame.of(
            root.width, root.height, Edges(camera.left, camera.top, camera.right, camera.bottom),
            Edges(bars.left, bars.top, bars.right, bars.bottom), corner, look.dp(48),
        )
        val g = f.game
        fun put(v: View, l: Int, t: Int, w: Int, h: Int) {
            val p = v.layoutParams as FrameLayout.LayoutParams
            if (p.leftMargin == l && p.topMargin == t && p.width == w && p.height == h) return
            p.gravity = Gravity.TOP or Gravity.LEFT
            p.leftMargin = l; p.topMargin = t; p.width = w; p.height = h
            v.layoutParams = p
        }
        put(stage, g.left, g.top, g.right - g.left, g.bottom - g.top)
        put(button, f.button.left, f.button.top, f.button.right - f.button.left, f.button.bottom - f.button.top)
        fun words(v: View, gravity: Int) = v.setLayoutParams(FrameLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT, gravity).apply {
            setMargins(g.left + look.dp(12), g.top + look.dp(12), root.width - g.right + look.dp(12), root.height - g.bottom + look.dp(72))
        })
        words(line, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL)
        words(ready, Gravity.TOP or Gravity.CENTER_HORIZONTAL)
        panel?.let { p ->
            val keys = i.getInsets(WindowInsets.Type.ime()).bottom
            p.setPadding(g.left, g.top, root.width - g.right, maxOf(root.height - g.bottom, keys + look.dp(8)))
            val scroll = p.findViewById<View>(R.id.scroll)
            val w = minOf(g.right - g.left, look.dp(440))
            if (scroll.layoutParams.width != w) scroll.layoutParams = scroll.layoutParams.apply { width = w }
        }
    }

    /** [log] is off for words that hold a name of the owner's own, such as the folder's. */
    private fun say(words: String, long: Boolean = false, log: Boolean = true) {
        if (log) Log.i(TAG, "said: $words")
        line.text = words
        line.visibility = View.VISIBLE
        line.bringToFront()
        main.removeCallbacks(quiet)
        main.postDelayed(quiet, if (long) 9_000 else 4_000)
    }

    private val quiet = Runnable { line.visibility = View.GONE }

    private companion object {
        const val TAG = "genesis"
        const val MENU = "menu"
        const val FORM = "form"
        const val WAITING = "waiting"
        const val PICK = 1
        val STAMP: DateTimeFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd-HHmmss", java.util.Locale.ROOT)
    }
}
