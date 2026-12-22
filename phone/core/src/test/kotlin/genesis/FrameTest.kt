package genesis

import kotlin.test.*

class FrameTest {
    private val none = Edges(0, 0, 0, 0)

    private fun Box.over(o: Box) = left < o.right && o.left < right && top < o.bottom && o.top < bottom

    private fun check(w: Int, h: Int, camera: Edges, bars: Edges, corner: Int, finger: Int, hole: Box?) {
        val f = Frame.of(w, h, camera, bars, corner, finger)
        for (b in listOf(f.game, f.button)) {
            assertTrue(b.left >= 0 && b.top >= 0 && b.right <= w && b.bottom <= h, "$f")
            if (hole != null) assertFalse(b.over(hole), "$f under the camera")
            // Every corner of the box is inside the rounded screen.
            for ((x, y) in listOf(b.left to b.top, b.right to b.top, b.left to b.bottom, b.right to b.bottom)) {
                val dx = maxOf(corner - x, x - (w - corner), 0).toDouble()
                val dy = maxOf(corner - y, y - (h - corner), 0).toDouble()
                val slack = if (b == f.button) corner * 0.3 else 1.5
                assertTrue(dx == 0.0 || dy == 0.0 || Math.hypot(dx, dy) <= corner + slack, "$f outside a corner")
            }
        }
        assertFalse(f.game.over(f.button), "$f button on the game")
        assertEquals(finger, f.button.right - f.button.left)
        assertTrue(f.game.bottom <= h - bars.bottom)
        assertTrue((f.game.right - f.game.left).toLong() * (f.game.bottom - f.game.top) > w.toLong() * h * 8 / 10, "$f wastes the screen")
    }

    @Test fun `a phone with a hole in the middle, all ways up`() {
        val bar = 63
        check(1080, 2424, Edges(0, 142, 0, 0), Edges(0, 142, 0, bar), 116, 126, Box(500, 30, 580, 110))
        check(2424, 1080, Edges(142, 0, 0, 0), Edges(0, 63, 0, bar), 116, 126, Box(30, 500, 110, 580))
        check(2424, 1080, Edges(0, 0, 142, 0), Edges(0, 63, 0, bar), 116, 126, Box(2314, 500, 2394, 580))
        check(1080, 2424, Edges(0, 0, 0, 142), Edges(0, 63, 0, bar), 116, 126, Box(500, 2314, 580, 2394))
    }

    @Test fun `a plain screen`() {
        check(1080, 2400, none, Edges(0, 63, 0, 63), 0, 126, null)
        check(2400, 1080, none, Edges(0, 63, 0, 63), 0, 126, null)
        check(1000, 1000, none, none, 0, 100, null)
    }
}
