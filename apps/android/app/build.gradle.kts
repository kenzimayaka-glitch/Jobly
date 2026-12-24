import java.net.URI

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

val joblyBaseUrl = providers.gradleProperty("joblyBaseUrl")
    .orElse("https://jobly-c0651.vercel.app")
    .get()
    .trimEnd('/')
val joblyHost = URI(joblyBaseUrl).let { uri ->
    require(uri.scheme == "https" && uri.host != null && uri.userInfo == null) { "Jobly URL must be HTTPS with a valid host" }
    uri.host
}

// Package the existing official portrait layers, not the video clips.
val welcomePortraitAssets = layout.buildDirectory.dir("generated/joblyWelcomeAssets")
val syncWelcomePortraitAssets by tasks.registering(Sync::class) {
    from(layout.projectDirectory.dir("../../../public/jia/outfits")) {
        include("blue/torso.webp", "blue/scarf.webp", "blue/arm_L.webp", "blue/arm_R.webp", "blue/hand_L.webp", "blue/hand_R.webp", "blue/head.webp", "blue/hair.webp", "blue/glasses.webp", "blue/eyebrows.webp", "blue/eye_L.webp", "blue/eye_R.webp", "blue/mouth.webp", "white/torso.webp", "white/arm_L.webp", "white/arm_R.webp", "white/hand_L.webp", "white/hand_R.webp", "white/head.webp", "white/hair.webp", "white/glasses.webp", "white/eyebrows.webp", "white/eye_L.webp", "white/eye_R.webp", "white/mouth.webp", "yellow/torso.webp", "yellow/head.webp", "yellow/hair.webp", "yellow/glasses.webp", "yellow/eyebrows.webp", "yellow/eye_L.webp", "yellow/eye_R.webp", "yellow/mouth.webp")
        into("jia/outfits")
    }
    from(layout.projectDirectory.dir("../../../assets/ecosystem")) {
        include("talent-20.jpg","recruiter-40.jpg","partner-22.jpg")
        into("ecosystem")
    }
    into(welcomePortraitAssets)
}

android {
    sourceSets.getByName("main").assets.srcDir(welcomePortraitAssets)
    namespace = "com.jobly.android"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.jobly.android"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"
        manifestPlaceholders["joblyHost"] = joblyHost
        manifestPlaceholders["nativeQaEnabled"] = (joblyHost=="jobly.test" || (providers.gradleProperty("joblyNativeQa").orNull=="true" && !joblyHost.equals("jobly-c0651.vercel.app",true))).toString()
        buildConfigField("String", "JOBLY_BASE_URL", "\"$joblyBaseUrl\"")
    }

    buildFeatures {
        buildConfig = true
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildTypes {
        create("designDemo") {
            initWith(getByName("debug"))
            applicationIdSuffix = ".designdemo"
            versionNameSuffix = "-design-demo"
            signingConfig = signingConfigs.getByName("debug")
            matchingFallbacks += listOf("debug")
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        create("nativeRc") {
            initWith(getByName("release"))
            matchingFallbacks += listOf("release")
            // Kept unsigned until the publisher supplies the existing signing identity.
            signingConfig = null
        }
    }
}

tasks.named("preBuild").configure { dependsOn(syncWelcomePortraitAssets) }

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2025.12.00"))
    implementation("androidx.activity:activity-compose:1.12.2")
    implementation("androidx.compose.material3:material3:1.4.0")
    implementation("androidx.navigation3:navigation3-runtime:1.0.1")
    implementation("androidx.navigation3:navigation3-ui:1.0.1")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.webkit:webkit:1.18.0")
    implementation("androidx.work:work-runtime:2.10.1")

    // A04-P2 isolated Alpha GPU laboratory; no production dependency yet.
    debugImplementation("com.google.android.filament:filament-utils-android:1.68.5")
    androidTestImplementation(platform("androidx.compose:compose-bom:2025.12.00"))
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
    androidTestImplementation("androidx.test:runner:1.6.2")
    androidTestImplementation("androidx.test:core:1.6.1")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
}
