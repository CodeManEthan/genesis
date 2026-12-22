// Two parts: `core`, plain Kotlin that needs no Android tools, and `app`.
// Without an Android SDK on the machine only `core` is loaded, so its tests run anywhere.
pluginManagement {
    repositories {
        google { content { includeGroupByRegex("com\\.android.*|androidx.*|com\\.google\\.(android|testing).*") } }
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google { content { includeGroupByRegex("com\\.android.*|androidx.*|com\\.google\\.(android|testing).*") } }
        mavenCentral()
    }
}
rootProject.name = "genesis-phone"
include(":core")
if (System.getenv("ANDROID_HOME") != null) include(":app")
