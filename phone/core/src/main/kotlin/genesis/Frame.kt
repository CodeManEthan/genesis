package genesis

import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.sqrt

data class Edges(val left: Int, val top: Int, val right: Int, val bottom: Int)
data class Box(val left: Int, val top: Int, val right: Int, val bottom: Int)

/** Where the game goes on the screen, and where the one button goes beside it. */
data class Frame(val game: Box, val button: Box) {
    companion object {
        /**
         * The game gets one rectangle clear of the camera hole, the rounded
         * corners and the gesture bar. The camera's edge is made at least a
         * finger wide, and the button lives in that strip, off the game.
         *
         * [camera] and [bars] are how far the hole and the system's bars reach
         * in from each edge, [corner] is the largest corner radius, and
         * [finger] is 48dp, all in pixels.
         */
        fun of(width: Int, height: Int, camera: Edges, bars: Edges, corner: Int, finger: Int): Frame {
            val left: Int
            var right = max(camera.right, bars.right)
            val top: Int
            val bottom = max(camera.bottom, bars.bottom)
            val gap = finger / 6
            if (height >= width) {
                top = max(finger, max(camera.top, bars.top))
                val side = clear(corner, bottom)
                left = max(max(camera.left, bars.left), side)
                right = max(right, side)
                val x = width - right - max(gap, clear(corner, (top - finger) / 2 + gap)) - finger
                val y = (top - finger) / 2
                return Frame(Box(left, top, width - right, height - bottom), Box(x, y, x + finger, y + finger))
            }
            top = max(camera.top, 0)
            val onRight = camera.right > camera.left
            val strip = max(finger, if (onRight) right else max(camera.left, bars.left))
            val far = max(if (onRight) max(camera.left, bars.left) else right, max(clear(corner, bottom), clear(corner, top)))
            val x = (strip - finger) / 2
            val y = top + max(gap, clear(corner, x + gap))
            return if (onRight) Frame(
                Box(far, top, width - strip, height - bottom),
                Box(width - x - finger, y, width - x, y + finger),
            ) else Frame(
                Box(strip, top, width - far, height - bottom),
                Box(x, y, x + finger, y + finger),
            )
        }

        /** How far in from one edge a point must be to miss a corner of radius [r], when it is [other] from the other edge. */
        internal fun clear(r: Int, other: Int): Int {
            if (other >= r) return 0
            val d = (r - other).toDouble()
            return ceil(r - sqrt(r.toDouble() * r - d * d)).toInt()
        }
    }
}
