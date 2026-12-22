package genesis

/** The largest game file the app will take. */
const val LARGEST_GAME = 40L * 1024 * 1024

/** One version of the game, as latest.json describes it and as it is kept beside the file. */
data class Entry(
    val version: Int,
    val date: String,
    val news: String,
    val file: String,
    val size: Long,
    val sha256: String,
    val needsApp: Int,
) {
    fun write(): String = Json.write(
        linkedMapOf(
            "version" to version, "date" to date, "news" to news, "file" to file,
            "size" to size, "sha256" to sha256, "needsApp" to needsApp,
        ),
    )

    sealed interface Read
    data class Good(val entry: Entry) : Read
    /** Meant for a newer app. Nothing else in the file is looked at, since its shape may have changed. */
    data class NewerApp(val version: Int, val needsApp: Int) : Read
    data class Nonsense(val why: String) : Read

    companion object {
        private val DATE = Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}")
        private val FILE = Regex("[A-Za-z0-9][A-Za-z0-9_-]{0,80}\\.html")
        private val HASH = Regex("[0-9a-f]{64}")

        fun read(text: String, app: Int): Read {
            val m = Json.readObject(text) ?: return Nonsense("not a list of facts")
            val version = m.whole("version", 1L..999_999L)?.toInt() ?: return Nonsense("version")
            val needs = m.whole("needsApp", 1L..999_999L)?.toInt() ?: return Nonsense("needsApp")
            if (needs > app) return NewerApp(version, needs)
            val date = (m["date"] as? String)?.takeIf { DATE.matches(it) } ?: return Nonsense("date")
            val news = (m["news"] as? String) ?: return Nonsense("news")
            val file = (m["file"] as? String)?.takeIf { FILE.matches(it) } ?: return Nonsense("file")
            val size = m.whole("size", 1L..LARGEST_GAME) ?: return Nonsense("size")
            val hash = (m["sha256"] as? String)?.takeIf { HASH.matches(it) } ?: return Nonsense("sha256")
            return Good(Entry(version, date, plain(news, 200), file, size, hash, needs))
        }

        /** One line, no control characters, not too long. */
        fun plain(s: String, most: Int): String =
            s.map { if (it.isISOControl() || it.category == CharCategory.FORMAT) ' ' else it }
                .joinToString("").trim().take(most)
    }
}
