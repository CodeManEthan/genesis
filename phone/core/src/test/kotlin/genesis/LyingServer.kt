package genesis

import java.net.ServerSocket
import java.net.Socket
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.concurrent.thread

/** A server on this machine that answers with exactly the bytes a test tells it to, however wrong they are. */
class LyingServer : AutoCloseable {
    private val door = ServerSocket(0, 50, java.net.InetAddress.getLoopbackAddress())
    val address = "http://127.0.0.1:${door.localPort}/"
    /** The first line and headers of every request, as they came. */
    val asked = CopyOnWriteArrayList<String>()
    val answers = HashMap<String, (Socket) -> Unit>()

    init {
        thread(isDaemon = true) {
            while (!door.isClosed) {
                val s = try { door.accept() } catch (_: java.io.IOException) { break }
                thread(isDaemon = true) {
                    try {
                        s.use {
                            val head = StringBuilder()
                            val r = it.getInputStream().bufferedReader()
                            while (true) { val l = r.readLine() ?: break; if (l.isEmpty()) break; head.append(l).append('\n') }
                            asked.add(head.toString())
                            val path = head.lineSequence().first().split(' ').getOrElse(1) { "/" }.removePrefix("/")
                            (answers[path] ?: { x -> x.answer("404 Not Found", "no".toByteArray()) })(it)
                        }
                    } catch (_: java.io.IOException) {
                    }
                }
            }
        }
    }

    fun says(path: String, body: ByteArray) { answers[path] = { it.answer("200 OK", body) } }

    /** Put a version up the way it should be, except for what a test changes. */
    fun publish(
        version: Int, body: ByteArray = page(version), size: Long = body.size.toLong(),
        hash: String = sha256(body), needs: Int = 1, file: String = "genesis-$version.html",
    ): Entry {
        val e = Entry(version, "2026-01-0$needs", "what is new in $version", file, size, hash, needs)
        says("latest.json", e.write().toByteArray())
        says(file, body)
        return e
    }

    override fun close() = door.close()
}

fun page(version: Int) = "<!doctype html><title>$version</title>".padEnd(5000 + version, '.').toByteArray()

fun Socket.answer(status: String, body: ByteArray, length: Long? = body.size.toLong(), more: String = "") {
    val out = getOutputStream()
    out.write("HTTP/1.1 $status\r\n${if (length != null) "Content-Length: $length\r\n" else ""}Connection: close\r\n$more\r\n".toByteArray())
    out.write(body)
    out.flush()
}
