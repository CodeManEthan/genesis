package genesis

import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.nio.channels.FileChannel
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.nio.file.StandardOpenOption
import java.security.MessageDigest

fun sha256(bytes: ByteArray): String =
    MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it.toInt() and 0xff) }

/** Write and push all the way to the disk. The file is not whole until this returns. */
internal fun File.writeThrough(bytes: ByteArray) {
    FileOutputStream(this).use {
        it.write(bytes)
        it.fd.sync()
    }
}

internal fun File.moveOver(to: File) {
    Files.move(toPath(), to.toPath(), StandardCopyOption.ATOMIC_MOVE)
    to.parentFile?.syncFolder()
}

/** Make a rename last through a sudden loss of power, where the system allows it. */
internal fun File.syncFolder() {
    try {
        FileChannel.open(toPath(), StandardOpenOption.READ).use { it.force(true) }
    } catch (_: IOException) {
    }
}

/** Replace the file whole, or leave the old one as it was. */
internal fun File.writeWhole(bytes: ByteArray) {
    val new = File(parentFile, "$name.new")
    try {
        new.writeThrough(bytes)
        new.moveOver(this)
    } catch (e: IOException) {
        new.delete()
        throw e
    }
}

internal fun File.needFolder(): File {
    if (!isDirectory && !mkdirs() && !isDirectory) throw IOException("cannot make $name")
    return this
}
