package com.codemanethan.genesis

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.DocumentsContract.Document
import genesis.Folder
import java.io.IOException

/** The folder reports are copied to, picked once in Android's own picker. The app can reach that folder and no other. */
class PickedFolder private constructor(private val context: Context, private val tree: Uri) : Folder {
    private val resolver = context.contentResolver

    /** Its name, for the menu, or null when it can't be reached. May be slow: not for the main thread. */
    fun name(): String? = try {
        val self = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
        resolver.query(self, arrayOf(Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null }
    } catch (_: Exception) {
        null
    }

    private fun children(parent: String): Map<String, String> {
        val found = HashMap<String, String>()
        val uri = DocumentsContract.buildChildDocumentsUriUsingTree(tree, parent)
        val c = resolver.query(uri, arrayOf(Document.COLUMN_DISPLAY_NAME, Document.COLUMN_DOCUMENT_ID), null, null, null)
            ?: throw IOException("the folder did not answer")
        c.use { while (it.moveToNext()) found[it.getString(0)] = it.getString(1) }
        return found
    }

    private fun make(parent: String, type: String, name: String): String {
        val uri = DocumentsContract.createDocument(resolver, DocumentsContract.buildDocumentUriUsingTree(tree, parent), type, name)
            ?: throw IOException("the folder did not take $name")
        return DocumentsContract.getDocumentId(uri)
    }

    override fun open(name: String): Folder.Place {
        val top = DocumentsContract.getTreeDocumentId(tree)
        val id = children(top)[name] ?: make(top, Document.MIME_TYPE_DIR, name)
        val there = HashMap(children(id))
        return object : Folder.Place {
            override fun put(name: String, type: String, bytes: ByteArray) {
                val file = there[name] ?: make(id, type, name).also { there[name] = it }
                val out = resolver.openOutputStream(uri(file), "wt") ?: throw IOException("$name could not be opened")
                out.use { it.write(bytes) }
            }

            override fun read(name: String): ByteArray? =
                there[name]?.let { f -> resolver.openInputStream(uri(f))?.use { it.readBytes() } }

            private fun uri(file: String) = DocumentsContract.buildDocumentUriUsingTree(tree, file)
        }
    }

    companion object {
        private const val BOTH = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION

        fun ask(): Intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)

        /** The one that was picked, or null before that and after the phone has taken the permission back. */
        fun picked(context: Context): PickedFolder? =
            context.contentResolver.persistedUriPermissions.firstOrNull { it.isReadPermission && it.isWritePermission }
                ?.let { PickedFolder(context, it.uri) }

        fun pick(context: Context, tree: Uri) {
            val resolver = context.contentResolver
            resolver.takePersistableUriPermission(tree, BOTH)
            for (p in resolver.persistedUriPermissions) if (p.uri != tree) resolver.releasePersistableUriPermission(p.uri, BOTH)
        }
    }
}
