package genesis

import kotlin.test.*

class JsonTest {
    @Test fun `what is written reads back`() {
        val v = mapOf("a" to listOf(1.0, true, null, "line\nend \"q\" \\ \u0001 \u2028 é 😀 \uD800"), "b" to mapOf("c" to "d"))
        assertEquals(v, Json.read(Json.write(v)))
    }

    @Test fun `nonsense is refused`() {
        for (s in listOf("", " ", "{", "{\"a\"}", "{\"a\":1,}", "[1,]", "{\"a\":1}x", "nul", "01", "\"\\x\"", "\"\\u12", "\"\\u-123\"",
            "<html>404</html>", "'a'", "[".repeat(100_000), "\"a\nb\"", "\u0000", "NaN")) {
            assertFailsWith<Json.Nonsense>(s.take(20)) { Json.read(s) }
        }
        assertNull(Json.readObject("[1]"))
        assertNull(Json.readObject("\"a\""))
    }

    @Test fun `an entry must be right in every part`() {
        val good = Entry(3, "2026-01-02", "News", "genesis-3.html", 10, "a".repeat(64), 1)
        assertEquals(Entry.Good(good), Entry.read(good.write(), 1))
        val m = Json.readObject(good.write())!!
        fun with(k: String, v: Any?) = Entry.read(Json.write(m + (k to v)), 1)
        for ((k, vs) in mapOf(
            "version" to listOf(0, -1, 1.5, "3", null, 1e30, true),
            "date" to listOf("soon", 5, null, "2026-01-02T00:00"),
            "news" to listOf(null, 5),
            "file" to listOf("../x.html", "/x.html", "https://example.com/x.html", "a/b.html", "x", ".html", "a.html?x", "", null, "a\n.html"),
            "size" to listOf(0, -1, LARGEST_GAME + 1, "10", null),
            "sha256" to listOf("A".repeat(64), "a".repeat(63), null, 5),
            "needsApp" to listOf(0, null, "1"),
        )) for (v in vs) assertIs<Entry.Nonsense>(with(k, v), "$k = $v")
        assertEquals("a b", (with("news", "a\nb\u202e") as Entry.Good).entry.news)
        assertEquals(Entry.NewerApp(9, 2), Entry.read("""{"version":9,"needsApp":2,"file":["a","b"]}""", 1))
    }
}
