import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

/** The one place the app looks for a newer game. Written here and nowhere else. */
val address = "https://raw.githubusercontent.com/CodeManEthan/genesis/phone-builds/"

android {
    namespace = "com.codemanethan.genesis"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.codemanethan.genesis"
        minSdk = 34
        targetSdk = 36
        // Raise both for every app that is handed out. A game's `needsApp` is compared with versionCode.
        versionCode = 1
        versionName = "1.0"
        buildConfigField("String", "ADDRESS", "\"$address\"")
    }
    buildFeatures { buildConfig = true }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
        // The release app as it is, except that it asks a server on the testing machine, and is signed
        // with a key made on the spot. For the emulator only.
        create("trial") {
            initWith(getByName("release"))
            signingConfig = signingConfigs.getByName("debug")
            matchingFallbacks += "release"
            buildConfigField("String", "ADDRESS", "\"http://127.0.0.1:8099/\"")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    // Nothing about who built it or with what goes into the app.
    dependenciesInfo { includeInApk = false; includeInBundle = false }
    packaging { resources.excludes += listOf("META-INF/**", "kotlin/**", "DebugProbesKt.bin") }
}
kotlin { compilerOptions { jvmTarget.set(JvmTarget.JVM_17) } }

dependencies {
    implementation(project(":core"))
    implementation("androidx.webkit:webkit:1.14.0")
}

/** The version of the game that comes inside the app, made by the same script that makes every other. */
abstract class FirstVersion : DefaultTask() {
    @get:InputFile abstract val page: RegularFileProperty
    @get:InputFiles abstract val makers: ConfigurableFileCollection
    @get:Input abstract val words: ListProperty<String>
    @get:OutputDirectory abstract val into: DirectoryProperty
    @get:Inject abstract val exec: ExecOperations
    @get:Inject abstract val files: FileSystemOperations

    @TaskAction fun make() {
        files.delete { delete(into) }
        exec.exec {
            commandLine(listOf("node", "--no-warnings", makers.files.first().path, page.get().asFile.path, "--out", into.get().dir("first").asFile.path) + words.get())
        }
    }
}

val firstVersion = tasks.register<FirstVersion>("firstVersion") {
    val top = rootProject.layout.projectDirectory.dir("..")
    page.set(rootProject.layout.projectDirectory.file("first/walk.html"))
    makers.from(top.file("scripts/phone-build.mjs"), top.file("src/phone-bridge.ts"))
    words.set(
        listOf(
            "--stand-in", "--version", "1", "--date", "2026-12-22",
            "--news", "The first version: walk the valley and fell a tree.",
        ),
    )
}
androidComponents.onVariants { it.sources.assets?.addGeneratedSourceDirectory(firstVersion, FirstVersion::into) }
