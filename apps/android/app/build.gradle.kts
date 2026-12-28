import java.net.URI
import groovy.json.JsonSlurper
import java.util.Base64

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

// The client configuration is injected at build time; never include a server key.
val fcmConfig = providers.environmentVariable("JOBLY_GOOGLE_SERVICES_JSON_B64").orNull?.let {
    String(Base64.getDecoder().decode(it), Charsets.UTF_8)
} ?: layout.projectDirectory.file("google-services.json").asFile.takeIf { it.isFile }?.readText()
val fcm = fcmConfig?.let { raw ->
    val json = JsonSlurper().parseText(raw) as Map<*, *>
    require(json["type"] != "service_account") { "Client configuration expected" }
    val project = json["project_info"] as Map<*, *>
    val clients = json["client"] as List<*>
    val client = clients.filterIsInstance<Map<*, *>>().single { c ->
        val info = c["client_info"] as Map<*, *>
        (info["android_client_info"] as Map<*, *>)["package_name"] == "com.jobly.android"
    }
    val info = client["client_info"] as Map<*, *>
    require(project["project_id"] == "jobly-276db" && project["project_number"] == "158734275847" &&
        info["mobilesdk_app_id"] == "1:158734275847:android:7995c18ef404cc293961a2") { "Wrong Jobly Firebase identity" }
    val api = (client["api_key"] as List<*>).first() as Map<*, *>
    val key = api["current_key"] as String
    require(key.matches(Regex("[A-Za-z0-9_-]{20,150}")))
    key
}
val productionHosts = setOf("jobly-c0651.vercel.app", "jobly.naxa-home.workers.dev")
val productionOrigin = joblyHost.lowercase() in productionHosts
if (productionOrigin) {
    require(joblyBaseUrl == "https://$joblyHost" && joblyHost in productionHosts) { "Invalid Jobly production origin" }
}
val joblyPushEnabled = fcm != null && productionOrigin
fun quoted(value: String) = "\"$value\""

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

val publicDistribution = providers.gradleProperty("joblyPublicDistribution").orNull == "true"
// Empty until an approved runtime and all its immutable looks have passed the release gates.
// Laboratory geometry is injected by the instrumented test only and never packaged.
val jiaRoot = layout.projectDirectory.dir("../../..").asFile.canonicalFile
val jiaReview = jiaRoot.resolve("assets/jia/ultra/release-candidate.json")
val jiaApproved = jiaReview.isFile && (JsonSlurper().parse(jiaReview) as Map<*, *>)["status"] == "approved"
val jiaLooks: List<Triple<String,String,String>> = if (!jiaApproved) emptyList() else {
    val catalog = JsonSlurper().parse(jiaRoot.resolve("assets/jia/ultra/appearance-catalog.json")) as Map<*, *>
    val ultra = catalog["ultraCatalog"] as Map<*, *>
    (ultra["approvedCombinations"] as List<*>).map {
        val row = it as Map<*, *>
        val id = row["id"] as String
        val digest = row["assetSha256"] as String
        val path = row["asset"] as String
        require(id.matches(Regex("[a-zA-Z0-9_-]{1,96}")) && digest.matches(Regex("[a-f0-9]{64}")))
        require(path.matches(Regex("public/jia/ultra/[a-zA-Z0-9_.-]+[.]glb")))
        Triple(id, digest, path)
    }.also { rows -> require(rows.isNotEmpty() && rows.distinctBy { it.first }.size == rows.size) }
}
val approvedJiaLooks = jiaLooks.map { (id, digest, _) -> "$id:$digest" }
val jiaAssets = layout.buildDirectory.dir("generated/joblyUltra")
val qualifyJia by tasks.registering(Exec::class) {
    onlyIf { jiaApproved }
    workingDir(jiaRoot)
    commandLine("node", "scripts/jia-ultra-qualify.mjs", "--release")
}
val jiaMarker = layout.buildDirectory.file("intermediates/joblyGate/status.txt")
val writeJiaMarker by tasks.registering {
    inputs.property("approved", jiaApproved)
    outputs.file(jiaMarker)
    doLast {
        val marker = jiaMarker.get().asFile
        marker.parentFile.mkdirs()
        marker.writeText(if (jiaApproved) "approved" else "blocked")
    }
}
val syncJia by tasks.registering(Sync::class) {
    dependsOn(qualifyJia,writeJiaMarker)
    into(jiaAssets)
    // Always include the gate decision as input so revoking approval clears stale assets.
    from(jiaMarker) { into("jia") }
    jiaLooks.forEach { (id, _, path) ->
        from(jiaRoot.resolve(path)) { into("jia/approved"); rename { "$id.glb" } }
    }
}
android {
    sourceSets.getByName("main").assets.srcDir(welcomePortraitAssets)
    sourceSets.getByName("main").assets.srcDir(jiaAssets)
    namespace = "com.jobly.android"
    compileSdk = 36

    defaultConfig {
        buildConfigField("String","JIA_APPROVED",quoted(approvedJiaLooks.joinToString(",")))
        buildConfigField("boolean", "MERCHANT_RECEIVER", (!publicDistribution).toString())
        applicationId = "com.jobly.android"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        minSdk = 24
        targetSdk = 36
        versionCode = 15
        versionName = "0.1.14"
        manifestPlaceholders["joblyHost"] = joblyHost
        manifestPlaceholders["nativeQaEnabled"] = (joblyHost=="jobly.test" || (providers.gradleProperty("joblyNativeQa").orNull=="true" && !productionOrigin)).toString()
        buildConfigField("boolean", "JOBLY_FCM_ENABLED", joblyPushEnabled.toString())
        buildConfigField("String", "JOBLY_FCM_API_KEY", quoted(fcm.orEmpty()))
        buildConfigField("boolean", "JOBLY_PRODUCTION_ORIGIN", productionOrigin.toString())
        buildConfigField("String", "JOBLY_BASE_URL", "\"$joblyBaseUrl\"")
    }

    if (publicDistribution) {
        sourceSets.maybeCreate("nativeRc").manifest.srcFile("src/publicRc/AndroidManifest.xml")
    }
    buildFeatures {
        buildConfig = true
        compose = true
    }

    compileOptions {
        isCoreLibraryDesugaringEnabled = true
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildTypes {
        create("designDemo") {
            initWith(getByName("debug"))
            applicationIdSuffix = ".designdemo"
            buildConfigField("boolean", "JOBLY_FCM_ENABLED", "false")
            buildConfigField("String", "JOBLY_FCM_API_KEY", quoted(""))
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

tasks.named("preBuild").configure { dependsOn(syncWelcomePortraitAssets, syncJia) }

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.5")
    implementation(platform("androidx.compose:compose-bom:2025.12.00"))
    implementation("androidx.activity:activity-compose:1.12.2")
    implementation("androidx.compose.material3:material3:1.4.0")
    implementation("androidx.navigation3:navigation3-runtime:1.0.1")
    implementation("androidx.navigation3:navigation3-ui:1.0.1")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.webkit:webkit:1.18.0")
    implementation("androidx.work:work-runtime:2.10.1")
    implementation("com.google.firebase:firebase-messaging:26.0.3")

    implementation("com.google.mlkit:segmentation-selfie:16.0.0-beta6")
    implementation("com.google.android.filament:filament-utils-android:1.68.5")
    androidTestImplementation(platform("androidx.compose:compose-bom:2025.12.00"))
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
    androidTestImplementation("androidx.test:runner:1.6.2")
    androidTestImplementation("androidx.test:core:1.6.1")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
}
