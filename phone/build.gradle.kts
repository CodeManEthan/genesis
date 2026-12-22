plugins {
    id("org.jetbrains.kotlin.jvm") version "2.2.21" apply false
    if (System.getenv("ANDROID_HOME") != null) {
        id("com.android.application") version "8.13.0" apply false
        id("org.jetbrains.kotlin.android") version "2.2.21" apply false
    }
}
