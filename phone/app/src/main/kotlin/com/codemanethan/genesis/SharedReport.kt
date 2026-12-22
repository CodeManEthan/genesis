package com.codemanethan.genesis

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import genesis.Reports
import java.io.File
import java.io.FileNotFoundException

/** Hands one report, as one file, to the app that was picked for it. Nobody else is given the way in. */
class SharedReport : ContentProvider() {
    override fun onCreate() = true

    private fun file(uri: Uri): File {
        val name = uri.lastPathSegment ?: throw FileNotFoundException()
        // The name must be one that is there, not a path that leads somewhere.
        return folder(context!!).listFiles().orEmpty().firstOrNull { it.name == name } ?: throw FileNotFoundException()
    }

    override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor {
        if (mode != "r") throw FileNotFoundException("read only")
        return ParcelFileDescriptor.open(file(uri), ParcelFileDescriptor.MODE_READ_ONLY)
    }

    override fun query(uri: Uri, columns: Array<String>?, where: String?, args: Array<String>?, sort: String?): Cursor {
        val f = file(uri)
        val wanted = columns ?: arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)
        return MatrixCursor(wanted).apply {
            addRow(wanted.map { when (it) { OpenableColumns.DISPLAY_NAME -> f.name; OpenableColumns.SIZE -> f.length(); else -> null } })
        }
    }

    override fun getType(uri: Uri) = "application/zip"
    override fun insert(uri: Uri, values: ContentValues?): Uri? = null
    override fun update(uri: Uri, values: ContentValues?, where: String?, args: Array<String>?) = 0
    override fun delete(uri: Uri, where: String?, args: Array<String>?) = 0

    companion object {
        private fun folder(context: Context) = File(context.cacheDir, "shared")

        /** Pack the report. Called off the main thread. */
        fun pack(context: Context, reports: Reports, name: String): Intent {
            val dir = folder(context)
            dir.mkdirs()
            dir.listFiles().orEmpty().forEach { it.delete() }
            val file = File(dir, "genesis-$name.zip")
            file.outputStream().use { reports.zip(name, it) }
            val uri = Uri.Builder().scheme("content").authority("${context.packageName}.shared").appendPath(file.name).build()
            val send = Intent(Intent.ACTION_SEND).setType("application/zip").putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            send.clipData = android.content.ClipData.newRawUri(null, uri)
            return Intent.createChooser(send, null)
        }
    }
}
