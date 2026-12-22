package genesis

/** A small, strict JSON reader and writer. Reading gives Map, List, String, Double, Boolean or null. */
object Json {
    class Nonsense(why: String) : Exception(why)

    fun read(text: String): Any? {
        val r = Reader(text)
        val v = r.value(0)
        r.space()
        if (r.at != text.length) throw Nonsense("something after the end")
        return v
    }

    /** The object in [text], or null when it is anything else. */
    fun readObject(text: String): Map<*, *>? = try {
        read(text) as? Map<*, *>
    } catch (_: Nonsense) {
        null
    }

    fun write(v: Any?): String = StringBuilder().also { put(it, v) }.toString()

    private fun put(out: StringBuilder, v: Any?) {
        when (v) {
            null -> out.append("null")
            is Boolean -> out.append(v)
            is Int, is Long -> out.append(v)
            is Double -> if (v.isInfinite() || v.isNaN()) out.append("null") else out.append(v)
            is Map<*, *> -> {
                out.append('{')
                var first = true
                for ((k, x) in v) {
                    if (!first) out.append(',')
                    first = false
                    quote(out, k.toString()); out.append(':'); put(out, x)
                }
                out.append('}')
            }
            is Iterable<*> -> {
                out.append('[')
                var first = true
                for (x in v) {
                    if (!first) out.append(',')
                    first = false
                    put(out, x)
                }
                out.append(']')
            }
            else -> quote(out, v.toString())
        }
    }

    private fun quote(out: StringBuilder, s: String) {
        out.append('"')
        for (c in s) when {
            c == '"' -> out.append("\\\"")
            c == '\\' -> out.append("\\\\")
            c == '\n' -> out.append("\\n")
            c < ' ' || c == '\u2028' || c == '\u2029' || c.isSurrogate() -> out.append("\\u").append(c.code.toString(16).padStart(4, '0'))
            else -> out.append(c)
        }
        out.append('"')
    }

    private class Reader(val s: String) {
        var at = 0

        fun space() {
            while (at < s.length && (s[at] == ' ' || s[at] == '\n' || s[at] == '\r' || s[at] == '\t')) at++
        }

        fun fail(why: String): Nothing = throw Nonsense("$why at $at")

        fun value(depth: Int): Any? {
            if (depth > 32) fail("too deep")
            space()
            if (at >= s.length) fail("cut short")
            return when (s[at]) {
                '{' -> obj(depth)
                '[' -> list(depth)
                '"' -> string()
                't' -> word("true", true)
                'f' -> word("false", false)
                'n' -> word("null", null)
                else -> number()
            }
        }

        fun word(w: String, v: Any?): Any? {
            if (!s.startsWith(w, at)) fail("unknown word")
            at += w.length
            return v
        }

        fun obj(depth: Int): Map<String, Any?> {
            val m = LinkedHashMap<String, Any?>()
            at++
            space()
            if (at < s.length && s[at] == '}') { at++; return m }
            while (true) {
                space()
                if (at >= s.length || s[at] != '"') fail("no name")
                val k = string()
                space()
                if (at >= s.length || s[at] != ':') fail("no colon")
                at++
                m[k] = value(depth + 1)
                space()
                if (at >= s.length) fail("cut short")
                when (s[at++]) {
                    ',' -> {}
                    '}' -> return m
                    else -> fail("no comma")
                }
            }
        }

        fun list(depth: Int): List<Any?> {
            val l = ArrayList<Any?>()
            at++
            space()
            if (at < s.length && s[at] == ']') { at++; return l }
            while (true) {
                l.add(value(depth + 1))
                space()
                if (at >= s.length) fail("cut short")
                when (s[at++]) {
                    ',' -> {}
                    ']' -> return l
                    else -> fail("no comma")
                }
            }
        }

        fun string(): String {
            at++
            val out = StringBuilder()
            while (true) {
                if (at >= s.length) fail("cut short")
                val c = s[at++]
                when {
                    c == '"' -> return out.toString()
                    c < ' ' -> fail("bare control character")
                    c != '\\' -> out.append(c)
                    at >= s.length -> fail("cut short")
                    else -> when (val e = s[at++]) {
                        '"', '\\', '/' -> out.append(e)
                        'b' -> out.append('\b')
                        'f' -> out.append('\u000c')
                        'n' -> out.append('\n')
                        'r' -> out.append('\r')
                        't' -> out.append('\t')
                        'u' -> {
                            if (at + 4 > s.length) fail("cut short")
                            val hex = s.substring(at, at + 4)
                            if (!hex.all { it in '0'..'9' || it in 'a'..'f' || it in 'A'..'F' }) fail("bad escape")
                            out.append(hex.toInt(16).toChar())
                            at += 4
                        }
                        else -> fail("bad escape")
                    }
                }
            }
        }

        fun number(): Double {
            val m = NUMBER.matchAt(s, at) ?: fail("not a value")
            at = m.range.last + 1
            return m.value.toDouble()
        }
    }

    private val NUMBER = Regex("-?(0|[1-9][0-9]{0,30})(\\.[0-9]{1,30})?([eE][+-]?[0-9]{1,3})?")
}

/** A whole number out of a JSON object, or null when it is missing, a fraction, or out of range. */
internal fun Map<*, *>.whole(key: String, range: LongRange): Long? {
    val d = this[key] as? Double ?: return null
    if (d != Math.floor(d) || d < range.first || d > range.last) return null
    return d.toLong()
}
