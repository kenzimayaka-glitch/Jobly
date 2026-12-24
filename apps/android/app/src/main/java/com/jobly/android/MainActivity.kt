package com.jobly.android

import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.lifecycle.ViewModelProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.mutableStateOf
import androidx.core.view.WindowCompat
import androidx.compose.ui.graphics.toArgb
import android.provider.Settings
import android.view.MotionEvent
import android.view.KeyEvent
import android.Manifest
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.GeolocationPermissions
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener

/**
 * Jobly Android shell.
 *
 * A single WebView is reused for Jobly, the promoter's application form and the J'IA
 * assistant page. The external website never receives a native JavaScript bridge.
 */
class MainActivity : ComponentActivity() {
    private val alphaNavigation by lazy { ViewModelProvider(this)[AlphaNavigationViewModel::class.java].navigation }
    private var alphaNonce: String? = null
    private var alphaThemeMode by mutableStateOf("system")
    private var alphaOpening by mutableStateOf(false)
    private var nativePublicRoute by mutableStateOf<String?>(null)
    private var nativeLoginState by mutableStateOf<NativeLoginState?>(null)
    private var nativeRecovery by mutableStateOf<NativeRecoveryGateway?>(null)
    private var nativeActivation by mutableStateOf<NativeActivationGateway?>(null)
    private var nativeIdentityPresentation by mutableStateOf(NativeIdentityPresentation())
    private var nativeIdentityReply:JavaScriptReplyProxy?=null
    private var nativeIdentityUrl:String?=null
    private var nativeSignupOtp by mutableStateOf<NativeSignupOtpState?>(null)
    private var nativeSignupOtpChannel: NativeLoginChannel? = null
    private var nativeSignupDetails by mutableStateOf<NativeSignupDetailsState?>(null)
    private var nativeSignupDetailsChannel: NativeLoginChannel? = null
    private var nativeJiaWelcome by mutableStateOf<String?>(null)
    private var nativeJiaWelcomeChannel: NativeLoginChannel? = null
    private var nativeEcosystem by mutableStateOf<Boolean?>(null)
    private var nativeEcosystemChannel: NativeLoginChannel? = null
    private var nativeTalentHome by mutableStateOf<NativeTalentHomeData?>(null)
    private var nativeTalentLang by mutableStateOf("fr")
    private var nativeTalentOwner: String? = null
    private var nativeTalentChannel: NativeLoginChannel? = null
    private var nativeJobs by mutableStateOf<NativeJobsData?>(null)
    private var nativeB6Catalog by mutableStateOf<NativeB6Catalog?>(null)
    private var nativeCareerProjection by mutableStateOf<NativeCareerProjection?>(null)
    private var nativeCareerJourney by mutableStateOf<NativeCareerJourneyData?>(null)
    private var nativeCvHub by mutableStateOf(false)
    private var nativeCvDraft by mutableStateOf<Map<String,String>?>(null)
    private var nativeEcosystemLang by mutableStateOf("fr")
    private var nativeTimeline by mutableStateOf<NativeApplicationTimelineData?>(null)
    private var nativeEditor by mutableStateOf<NativeApplicationEditorData?>(null)
    private var nativeReview by mutableStateOf<NativeApplicationReviewData?>(null)
    private var nativeJobDetail by mutableStateOf<NativeJobDetailData?>(null)
    private var nativeJobsLang by mutableStateOf("fr")
    private var nativeJobsOwner:String?=null
    private var recruiterOffers by mutableStateOf<List<RecruiterOffer>?>(null)
    private fun recruiterAction(action:String) {
        val channel=nativeJobsChannel?:return
        val offers=recruiterOffers?:return
        if(channel.url!=webView.url || !alphaNavigation.matchesRecruiter(nativeJobsOwner.orEmpty())){clearNativeJobs();return}
        if(action !in setOf("new","listings","refresh","home") && offers.none{"edit/"+it.id==action})return
        clearNativeJobs(false)
        runCatching{channel.reply.postMessage(JSONObject().put("nonce",channel.nonce).put("action",action).toString())}
    }
    private var nativeJobsChannel:NativeLoginChannel?=null
    private var nativeLoginChannel: NativeLoginChannel? = null
    private data class NativeLoginChannel(val nonce: String, val url: String, val reply: JavaScriptReplyProxy)
    private val baseUrl: String by lazy { BuildConfig.JOBLY_BASE_URL.trimEnd('/') }
    private val baseUri: Uri by lazy { Uri.parse(baseUrl) }
    private val allowedJoblyOrigins: Set<String> by lazy { setOf(baseUri.scheme + "://" + baseUri.authority) }

    private lateinit var root: LinearLayout
    private lateinit var toolbar: LinearLayout
    private lateinit var pageTitle: TextView
    private lateinit var webView: WebView
    private lateinit var fallbackBanner: LinearLayout
    private lateinit var fallbackMessage: TextView
    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
    private var fileChooserUrl: String? = null
    private var fileChooserRestricted = false
    private data class PendingBaLocation(val url:String,val origin:String,val callback:GeolocationPermissions.Callback)
    private var pendingBaLocation:PendingBaLocation?=null

    private var applicationMode = false
    private var assistantMode = false
    private var currentApplicationUrl = ""
    private var applicationPayload = JSONObject()
    private var pendingFormAnswers: JSONArray? = null
    private var pendingFormOrigin: String? = null
    private var bridgeAvailable = false
    // One user-selected SMS is held in memory only until the trusted Jobly page consumes it.
    private var pendingSharedPaymentSms: JSONObject? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        alphaNavigation.hide() // wait for a fresh trusted, authenticated bridge handshake
        alphaOpening = savedInstanceState == null && intent?.action !in setOf(Intent.ACTION_SEND, Intent.ACTION_VIEW) && motionEnabled()
        alphaThemeMode = savedInstanceState?.getString("jobly.alpha.theme") ?: "system"
        applyAlphaSystemBars()

        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.WHITE)
        }
        toolbar = createToolbar()
        fallbackBanner = createFallbackBanner()
        webView = createWebView()

        root.addView(toolbar)
        root.addView(fallbackBanner)
        root.addView(
            webView,
            LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        )
        setContent { AlphaNativeShell(root, alphaNavigation, alphaThemeMode, alphaOpening, motionEnabled(), { alphaOpening = false }, { navigateAlphaRoute(it) }, { alphaNavigation.backTarget()?.let { navigateAlphaRoute(it, true) } }, nativePublicRoute, { leaveNativePublicPage() }, nativeLoginState, { id, secret, keep -> submitNativeLogin(id, secret, keep) }, { if (nativeLoginState?.busy != true) closeNativeLogin() }, nativeRecovery, { closeNativeRecovery() }, { closeNativeRecovery(); webView.loadUrl(baseUrl + "/?screen=login") }, nativeActivation, { closeNativeActivation() }, { closeNativeActivation(); webView.loadUrl(baseUrl + "/?screen=login") }, nativeSignupOtp, { submitNativeSignupOtp("verify", it) }, { submitNativeSignupOtp("resend") }, { closeNativeSignupOtp(true) }, { closeNativeSignupOtp(false) }, nativeSignupDetails, { submitNativeSignupDetails(it) }, { closeNativeSignupDetails() }, { submitDetailsOtp("verify", it) }, { submitDetailsOtp("resend") }, { advanceNativeSignupDetails() }, { closeNativeSignupDetails(draft = it) }, { submitNativeSignupIdentity(it) }, nativeJiaWelcome, { finishNativeJiaWelcome("continue") }, { finishNativeJiaWelcome("back") }, nativeEcosystem, { finishNativeEcosystem(it) }, nativeTalentHome, nativeTalentLang, { finishNativeTalent("navigate",it) }, { finishNativeTalent("search",it) }, { finishNativeTalent("dismissBonus") }, { finishNativeTalent("web") }, { finishNativeTalent("admin") }, nativeJobs, nativeJobsLang, { finishNativeJobs("navigate",it) }, { finishNativeJobs("more") }, { finishNativeJobs("web") }, { action,value -> finishNativeJobs(action,value) }, nativeJobDetail, { finishNativeJobs("web") }, { finishNativeJobs("back") },nativeReview,{finishNativeJobs("web")},nativeTimeline,{finishNativeJobs("web")},nativeEditor,{action,value->finishNativeJobs(action,value)},{finishNativeJobs("timelineReview")},{action,value->finishNativeJobs(action,value)},nativeCvHub,{finishNativeJobs(it)},nativeCareerJourney,{finishNativeJobs(it)},nativeCareerProjection,{finishNativeJobs(it)},{finishNativeJobs("radarOffer",it)},{finishNativeJobs("journeyMutation",it)},nativeB6Catalog,{action,value->finishNativeJobs(action,value)},{action->navigateScopedLogin(action)},nativeIdentityPresentation,{lang->sendNativeIdentityLanguage(lang)},{closeNativeRecovery();webView.loadUrl(baseUrl+"/?screen=forgot")},{action->finishNativeJobs(action)},nativeCvDraft,{action,value->finishNativeJobs(action,value)},nativeEcosystemLang,onCareerSystemBack=::returnFromNativeCareer,recruiterOffers=recruiterOffers,onRecruiterAction=::recruiterAction) }
        // Avoid blocking any interaction if the first document stalls or is offline.
        if (alphaOpening) root.postDelayed({ alphaOpening = false }, 2400L)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                when {
                    nativeB6Catalog != null -> finishNativeJobs("web")
                    nativeCareerProjection != null || nativeCareerJourney != null -> returnFromNativeCareer()
                    nativeCvHub -> finishNativeJobs("web")
                    nativeTimeline != null -> finishNativeJobs("web")
                    nativeReview != null -> finishNativeJobs("web")
                    nativeJobDetail != null -> finishNativeJobs("back")
                    nativeJobs != null -> finishNativeJobs("web")
                    nativeTalentHome != null -> finishNativeTalent("web")
                    nativeEcosystem != null -> finishNativeEcosystem("web")
                    nativeJiaWelcome != null -> finishNativeJiaWelcome("back")
                    nativeSignupDetails != null -> Unit // Compose owns details back handling.
                    nativeSignupOtp != null -> Unit // Compose handles verified/active OTP back.
                    nativeActivation != null -> Unit // Compose owns activation back handling.
                    nativeRecovery != null -> Unit // Compose BackHandler owns recovery and blocks navigation while a request is active.
                    nativeLoginState != null -> if (nativeLoginState?.busy != true) closeNativeLogin() else Unit
                    nativePublicRoute != null -> leaveNativePublicPage(back = true)
                    assistantMode -> returnToApplicationForm()
                    applicationMode -> returnToJobly()
                    alphaNavigation.backTarget() != null -> navigateAlphaRoute(alphaNavigation.backTarget()!!, true)
                    webView.canGoBack() -> webView.goBack()
                    else -> { isEnabled = false; onBackPressedDispatcher.onBackPressed(); isEnabled = true }
                }
            }
        })

        val restored = savedInstanceState?.let { webView.restoreState(it) }
        applicationMode = savedInstanceState?.getBoolean(STATE_APPLICATION_MODE) ?: false
        assistantMode = savedInstanceState?.getBoolean(STATE_ASSISTANT_MODE) ?: false
        currentApplicationUrl = savedInstanceState?.getString(STATE_APPLICATION_URL).orEmpty()
        applicationPayload = runCatching {
            JSONObject(savedInstanceState?.getString(STATE_APPLICATION_CONTEXT).orEmpty())
        }.getOrDefault(JSONObject())

        updateToolbar()
        if (restored != null) syncNativePublicRoute(webView.url.orEmpty())
        pendingSharedPaymentSms = captureSharedPaymentSms(intent)
        if (pendingSharedPaymentSms != null) {
            webView.loadUrl(sharedPaymentSubscriptionUrl())
        } else if (restored == null) {
            webView.loadUrl(acceptedJoblyLink(intent) ?: baseUrl)
        }
    }

    private fun motionEnabled(): Boolean = runCatching {
        Settings.Global.getFloat(contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0f
    }.getOrDefault(true)
    override fun dispatchTouchEvent(event: MotionEvent): Boolean {
        if (event.actionMasked == MotionEvent.ACTION_DOWN) alphaOpening = false
        return super.dispatchTouchEvent(event)
    }
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN) alphaOpening = false
        return super.dispatchKeyEvent(event)
    }
    override fun onStop() {
        clearNativeTalent()
        clearNativeJobs()
        alphaOpening = false
        super.onStop()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        alphaOpening = false
        clearNativeTalent()
        clearNativeJobs()
        clearNativeEcosystem()
        nativePublicRoute = null
        val deepLink = acceptedJoblyLink(intent)
        if (deepLink != null) {
            pendingSharedPaymentSms = null
            alphaNavigation.hide()
            alphaNonce = null
            applicationMode = false
            assistantMode = false
            currentApplicationUrl = ""
            applicationPayload = JSONObject()
            pendingFormAnswers = null
            pendingFormOrigin = null
            fallbackBanner.visibility = View.GONE
            toolbar.findViewWithTag<Button>(CHROME_BUTTON_TAG)?.visibility = View.GONE
            updateToolbar()
            webView.loadUrl(deepLink)
            return
        }
        val sharedSms = captureSharedPaymentSms(intent) ?: return
        pendingSharedPaymentSms = sharedSms
        alphaNavigation.reset()
        alphaNonce = null
        applicationMode = false
        assistantMode = false
        currentApplicationUrl = ""
        applicationPayload = JSONObject()
        pendingFormAnswers = null
        pendingFormOrigin = null
        toolbar.visibility = View.GONE
        fallbackBanner.visibility = View.GONE
        webView.clearHistory()
        updateToolbar()
        webView.loadUrl(sharedPaymentSubscriptionUrl())
    }

    private fun acceptedJoblyLink(incoming: Intent?): String? {
        if (incoming?.action != Intent.ACTION_VIEW) return null
        val uri = incoming.data ?: return null
        if (uri.scheme != "https" || uri.userInfo != null || !isTrustedJoblyOrigin(uri)) return null
        if (!AlphaRoutes.isDeepLinkPath(uri.encodedPath) || uri.toString().length > 4000) return null
        return uri.toString()
    }

    private fun captureSharedPaymentSms(incoming: Intent?): JSONObject? {
        if (incoming?.action != Intent.ACTION_SEND || incoming.type != "text/plain") return null
        val smsBody = incoming.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.trim().orEmpty()
        if (smsBody.isBlank() || smsBody.length > MAX_SHARED_PAYMENT_SMS_LENGTH) return null
        val senderId = bounded(incoming.getStringExtra(Intent.EXTRA_SUBJECT), 120)
        return JSONObject().put("body", smsBody).put("senderId", senderId)
    }

    private fun sharedPaymentSubscriptionUrl(): String =
        Uri.parse(baseUrl).buildUpon()
            .appendPath("abonnement")
            .appendQueryParameter("sharedSms", "1")
            .build()
            .toString()


    private fun createToolbar(): LinearLayout {
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(10), dp(8), dp(10), dp(8))
            setBackgroundColor(Color.rgb(247, 250, 255))
            visibility = View.GONE
        }
        pageTitle = TextView(this).apply {
            text = "Candidature externe"
            textSize = 14f
            setTextColor(Color.rgb(23, 33, 43))
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            maxLines = 1
        }
        bar.addView(pageTitle, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        bar.addView(actionButton("J’IA", Color.rgb(255, 214, 10), Color.rgb(23, 33, 43)) {
            openJiaAssistant()
        })
        bar.addView(actionButton("Chrome", Color.rgb(238, 242, 248), Color.rgb(34, 68, 139)) {
            openCurrentPageInChrome()
        }.apply { tag = CHROME_BUTTON_TAG; visibility = View.GONE })
        bar.addView(actionButton("Jobly", Color.rgb(34, 68, 139), Color.WHITE) {
            if (assistantMode) returnToApplicationForm() else returnToJobly()
        })
        return bar
    }

    private fun createFallbackBanner(): LinearLayout {
        val banner = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(8), dp(12), dp(8))
            setBackgroundColor(Color.rgb(255, 248, 225))
            visibility = View.GONE
        }
        fallbackMessage = TextView(this).apply {
            text = "Ce site peut limiter les navigateurs intégrés."
            textSize = 12f
            setTextColor(Color.rgb(94, 72, 0))
        }
        banner.addView(fallbackMessage, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        banner.addView(actionButton("Ouvrir", Color.rgb(255, 214, 10), Color.rgb(23, 33, 43)) {
            openCurrentPageInChrome()
        })
        return banner
    }

    private fun createWebView(): WebView {
        return WebView(this).apply {
            setBackgroundColor(Color.WHITE)
            settings.apply {
                javaScriptEnabled = true
                setGeolocationEnabled(true)
                domStorageEnabled = true
                cacheMode = WebSettings.LOAD_DEFAULT
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                allowFileAccess = false
                allowContentAccess = false
                javaScriptCanOpenWindowsAutomatically = false
                setSupportMultipleWindows(false)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) safeBrowsingEnabled = true
            }
            WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

            if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                WebViewCompat.addWebMessageListener(
                    this,
                    "joblyAndroid",
                    allowedJoblyOrigins,
                    object : WebViewCompat.WebMessageListener {
                        override fun onPostMessage(
                            view: WebView,
                            message: WebMessageCompat,
                            sourceOrigin: Uri,
                            isMainFrame: Boolean,
                            replyProxy: JavaScriptReplyProxy
                        ) {
                            if (!isMainFrame || !isTrustedJoblyOrigin(sourceOrigin)) return
                            val raw = message.data ?: return
                            if (raw.length > MAX_BRIDGE_MESSAGE_LENGTH) return
                            val command = runCatching { JSONObject(raw) }.getOrNull() ?: return
                            val payload = command.optJSONObject("payload") ?: return
                            when (command.optString("type")) {
                                "ALPHA_THEME" -> runOnUiThread {
                                    val mode = payload.optString("mode")
                                    if (mode in setOf("system", "light", "dark") && !applicationMode && isTrustedJoblyOrigin(Uri.parse(webView.url.orEmpty()))) {
                                        alphaThemeMode = mode
                                        applyAlphaSystemBars()
                                        publishAlphaPalette()
                                    }
                                }
                                "ALPHA_NAV_SYNC" -> runOnUiThread { syncAlphaNavigation(payload) }
                                "ALPHA_NAV_HIDE" -> runOnUiThread {
                                    if (payload.optString("nonce") == alphaNonce) { clearNativeTalent(); clearNativeJobs(); alphaNavigation.hide(); alphaNonce = null }
                                }
                                "ALPHA_NAV_RESET" -> runOnUiThread { clearNativeTalent(); clearNativeJobs(); alphaNavigation.reset(); alphaNonce = null }
                                "OPEN_EXTERNAL_APPLICATION" -> {
                                    val target = safeHttpsUrl(payload.optString("targetUrl"))
                                        ?: safeHttpsUrl(payload.optString("sourceUrl"))
                                    if (target == null) {
                                        runOnUiThread { Toast.makeText(this@MainActivity, "Lien de candidature HTTPS requis.", Toast.LENGTH_LONG).show() }
                                        return
                                    }
                                    val context = JSONObject().apply {
                                        put("jobId", bounded(payload.optString("jobId"), 120))
                                        put("source", bounded(payload.optString("source"), 40))
                                        put("title", bounded(payload.optString("title"), 240))
                                        put("company", bounded(payload.optString("company"), 180))
                                        put("targetUrl", target)
                                        put("sourceUrl", safeHttpsUrl(payload.optString("sourceUrl")) ?: target)
                                        put("description", bounded(payload.optString("description"), 3000))
                                    }
                                    runOnUiThread {
                                        beginExternalApplication(target, context)
                                        replyProxy.postMessage("{\"type\":\"EXTERNAL_APPLICATION_OPENED\"}")
                                    }
                                }
                                "APPLY_EXTERNAL_FORM_ANSWERS" -> {
                                    if (!applicationMode || !assistantMode || !isJiaAssistantUrl(webView.url.orEmpty())) return
                                    val answers = sanitizeFormAnswers(payload.optJSONArray("fields")) ?: return
                                    val scannedOrigin = originOf(currentApplicationUrl) ?: return
                                    runOnUiThread {
                                        pendingFormAnswers = answers
                                        pendingFormOrigin = scannedOrigin
                                        returnToApplicationForm()
                                        replyProxy.postMessage("{\"type\":\"FORM_ANSWERS_ACCEPTED\"}")
                                    }
                                }
                                "PAIR_PAYMENT_SMS_DEVICE" -> {
                                    val deviceId = bounded(payload.optString("deviceId"), 64)
                                    val deviceToken = bounded(payload.optString("deviceToken"), 128)
                                    val senderArray = payload.optJSONArray("senderIds") ?: JSONArray()
                                    val senderIds = (0 until senderArray.length())
                                        .map { bounded(senderArray.optString(it), 120) }
                                        .filter { it.isNotBlank() }
                                    val saved = runCatching {
                                        PaymentSmsDeviceCredentials.save(this@MainActivity, deviceId, deviceToken, senderIds)
                                    }.isSuccess
                                    runOnUiThread {
                                        if (saved) {
                                            replyProxy.postMessage(JSONObject().put("type", "PAYMENT_SMS_DEVICE_PAIRED").toString())
                                            requestPaymentSmsPermission()
                                        } else {
                                            replyProxy.postMessage(JSONObject().put("type", "PAYMENT_SMS_DEVICE_PAIR_FAILED").toString())
                                            Toast.makeText(this@MainActivity, "Appairage du téléphone marchand impossible.", Toast.LENGTH_LONG).show()
                                        }
                                    }
                                }
                                "REQUEST_PAYMENT_SMS_PERMISSION" -> runOnUiThread {
                                    requestPaymentSmsPermission()
                                    replyProxy.postMessage(JSONObject().put("type", "PAYMENT_SMS_PERMISSION_REQUESTED").toString())
                                }
                                "REVOKE_PAYMENT_SMS_DEVICE" -> {
                                    val deviceId = bounded(payload.optString("deviceId"), 64)
                                    if (deviceId.isNotBlank()) {
                                        PaymentSmsDeviceCredentials.clear(this@MainActivity, deviceId)
                                        androidx.work.WorkManager.getInstance(this@MainActivity)
                                            .cancelAllWorkByTag(PaymentSmsReceiver.deviceTag(deviceId))
                                        PaymentSmsReceiver.deleteQueuedFiles(this@MainActivity, deviceId)
                                    }
                                    runOnUiThread {
                                        replyProxy.postMessage(JSONObject().put("type", "PAYMENT_SMS_DEVICE_REVOKED").toString())
                                        Toast.makeText(this@MainActivity, "Compte marchand supprimé de cet APK.", Toast.LENGTH_LONG).show()
                                    }
                                }
                                else -> return
                            }
                        }
                    }
                )
                installNativeLoginBridge(this)
                installNativeRecoveryBridge(this)
                installNativeActivationBridge(this)
                installNativeSignupOtpBridge(this)
                installNativeSignupDetailsBridge(this)
                installNativeJiaWelcomeBridge(this)
                installNativeEcosystemBridge(this)
                installNativeTalentBridge(this)
                installNativeJobsBridge(this)
                bridgeAvailable = true
            } else {
                bridgeAvailable = false
            }

            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    // Let embedded promoter widgets and CAPTCHA frames load inside their own page.
                    if (!request.isForMainFrame) return false
                    val uri = request.url
                    val scheme = uri.scheme?.lowercase().orEmpty()
                    if (scheme == "https") {
                        if (applicationMode) return false
                        if (isTrustedJoblyOrigin(uri)) return false
                        openExternalIntent(uri)
                        return true
                    }
                    if (scheme in setOf("mailto", "tel", "sms", "whatsapp")) {
                        openExternalIntent(uri)
                        return true
                    }
                    if (scheme == "http") {
                        if (applicationMode) {
                            showFallback("Ce site utilise HTTP non sécurisé. Ouvre-le dans Chrome si nécessaire.")
                            return true
                        }
                        openExternalIntent(uri)
                        return true
                    }
                    return true
                }

                override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
                    super.onPageStarted(view, url, favicon)
                    cancelDeviceInputs()
                    clearNativeTalent()
                    clearNativeJobs()
                    closeNativeLogin()
                    closeNativeRecovery()
                    closeNativeActivation()
                    clearNativeSignupOtp()
                    clearNativeSignupDetails()
                    clearNativeJiaWelcome()
                    clearNativeEcosystem()
                    syncNativePublicRoute(url)
                    alphaNavigation.hide()
                    alphaNonce = null
                    assistantMode = applicationMode && isJiaAssistantUrl(url)
                    updateToolbar()
                    fallbackBanner.visibility = View.GONE
                }

                override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
                    super.doUpdateVisitedHistory(view, url, isReload)
                    if(isReload||fileChooserUrl?.let{it!=url}==true||pendingBaLocation?.let{it.url!=url}==true)cancelDeviceInputs()
                    if (nativeTalentChannel?.url != url || isReload) clearNativeTalent()
                    if (nativeJobsChannel?.url != url || isReload) clearNativeJobs()
                    if (nativeLoginChannel?.url != url) closeNativeLogin()
                    if (!NativeRecoveryContract.accepts(url, baseUri.scheme + "://" + baseUri.authority)) closeNativeRecovery()
                    if (!NativeActivationContract.accepts(url, baseUri.scheme + "://" + baseUri.authority)) closeNativeActivation()
                    if (nativeSignupOtpChannel?.url != url) clearNativeSignupOtp()
                    if (nativeSignupDetailsChannel?.url != url) clearNativeSignupDetails()
                    if (nativeJiaWelcomeChannel?.url != url) clearNativeJiaWelcome()
                    if (nativeEcosystemChannel?.url != url) clearNativeEcosystem()
                    syncNativePublicRoute(url)
                }

                override fun onPageCommitVisible(view: WebView, url: String) {
                    super.onPageCommitVisible(view, url)
                }

                override fun onPageFinished(view: WebView, url: String) {
                    super.onPageFinished(view, url)
                    val uri = runCatching { Uri.parse(url) }.getOrNull() ?: return
                    val sharedSms = pendingSharedPaymentSms
                    if (sharedSms != null && isTrustedJoblyOrigin(uri) && uri.path == "/abonnement") {
                        val bodyJson = JSONObject.quote(sharedSms.optString("body"))
                        val senderJson = JSONObject.quote(sharedSms.optString("senderId"))
                        val script = "(() => { const detail = { body: $bodyJson, senderId: $senderJson }; window.__joblyPendingPaymentSmsShare = detail; window.dispatchEvent(new CustomEvent('jobly:payment-sms-shared', { detail })); })();"
                        webView.evaluateJavascript(script, null)
                        pendingSharedPaymentSms = null
                    }
                    if (pendingFormAnswers != null && applicationMode && !isJiaAssistantUrl(url)) {
                        val currentOrigin = originOf(url)
                        if (currentOrigin == null || currentOrigin != pendingFormOrigin ||
                            isTrustedJoblyOrigin(uri) || safeHttpsUrl(url) == null
                        ) {
                            pendingFormAnswers = null
                            pendingFormOrigin = null
                            Toast.makeText(this@MainActivity, "Le domaine du formulaire a changé. Aucune réponse n’a été insérée.", Toast.LENGTH_LONG).show()
                            return
                        }
                        applyPendingFormAnswers()
                    }
                }

                override fun onReceivedHttpError(
                    view: WebView,
                    request: WebResourceRequest,
                    errorResponse: WebResourceResponse
                ) {
                    super.onReceivedHttpError(view, request, errorResponse)
                    if (applicationMode && request.isForMainFrame && errorResponse.statusCode in setOf(401, 403, 405, 406, 429, 500, 502, 503)) {
                        showFallback("Le promoteur semble bloquer l’affichage intégré (${errorResponse.statusCode}).")
                    }
                }

                override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                    super.onReceivedError(view, request, error)
                    if (request.isForMainFrame) alphaOpening = false
                    if (applicationMode && request.isForMainFrame) {
                        showFallback("La page externe ne peut pas être chargée dans Jobly.")
                    }
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onGeolocationPermissionsShowPrompt(origin:String?,callback:GeolocationPermissions.Callback?){
                    if(origin==null||callback==null)return
                    val url=this@MainActivity.webView.url.orEmpty();val expected=baseUri.scheme+"://"+baseUri.authority
                    if(applicationMode||assistantMode||!NativeB6DeviceInputs.gps(url,origin,expected)){callback.invoke(origin,false,false);return}
                    pendingBaLocation?.let{it.callback.invoke(it.origin,false,false)};pendingBaLocation=null
                    if(hasBaLocationPermission()){callback.invoke(origin,true,false);return}
                    pendingBaLocation=PendingBaLocation(url,origin,callback)
                    runCatching{requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION),REQUEST_BA_LOCATION_PERMISSION)}.onFailure{cancelBaLocation()}
                }
                override fun onGeolocationPermissionsHidePrompt(){cancelBaLocation()}
                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    if (filePathCallback == null) return false
                    this@MainActivity.fileChooserCallback?.onReceiveValue(null)
                    val url=webView?.url.orEmpty()
                    val allowed=if(!applicationMode&&!assistantMode)NativeB6DeviceInputs.documents(url,baseUri.scheme+"://"+baseUri.authority) else null
                    val requested=NativeB6DeviceInputs.mimeTypes(fileChooserParams?.acceptTypes)
                    val accept=if(allowed!=null)allowed.filter{requested.isEmpty()||"*/*" in requested||it in requested||it.substringBefore("/")+"/*" in requested}.sorted() else requested
                    if(allowed!=null&&accept.isEmpty()){filePathCallback.onReceiveValue(null);return true}
                    this@MainActivity.fileChooserCallback = filePathCallback
                    fileChooserUrl=url;fileChooserRestricted=allowed!=null
                    val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = if(accept.size==1)accept.single() else "*/*"
                        if(accept.size>1)putExtra(Intent.EXTRA_MIME_TYPES,accept.toTypedArray())
                        putExtra(Intent.EXTRA_ALLOW_MULTIPLE, allowed==null&&fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                    }
                    return try {
                        startActivityForResult(Intent.createChooser(intent, "Choisir un document"), FILE_CHOOSER_REQUEST)
                        true
                    } catch (_: ActivityNotFoundException) {
                        this@MainActivity.fileChooserCallback = null
                        fileChooserUrl=null;fileChooserRestricted=false
                        filePathCallback.onReceiveValue(null)
                        false
                    }
                }
            }

            isVerticalScrollBarEnabled = true
            overScrollMode = View.OVER_SCROLL_NEVER
        }
    }

    private fun hasBaLocationPermission()=checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==android.content.pm.PackageManager.PERMISSION_GRANTED||checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==android.content.pm.PackageManager.PERMISSION_GRANTED
    private fun cancelBaLocation(){val p=pendingBaLocation;pendingBaLocation=null;p?.callback?.invoke(p.origin,false,false)}
    private fun cancelDeviceInputs(){cancelBaLocation();val cb=fileChooserCallback;fileChooserCallback=null;fileChooserUrl=null;fileChooserRestricted=false;cb?.onReceiveValue(null)}

    private fun requestPaymentSmsPermission() {
        if (checkSelfPermission(Manifest.permission.RECEIVE_SMS) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            Toast.makeText(this, "Réception SMS activée sur ce téléphone marchand.", Toast.LENGTH_LONG).show()
            return
        }
        runCatching {
            requestPermissions(arrayOf(Manifest.permission.RECEIVE_SMS), REQUEST_PAYMENT_SMS_PERMISSION)
        }.onFailure {
            Toast.makeText(this, "Android n’a pas autorisé la réception SMS. Vérifie les restrictions de permission de l’installation de Jobly.", Toast.LENGTH_LONG).show()
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if(requestCode==REQUEST_BA_LOCATION_PERMISSION){val p=pendingBaLocation;pendingBaLocation=null;if(p!=null){val expected=baseUri.scheme+"://"+baseUri.authority;val allowed=!applicationMode&&!assistantMode&&p.url==webView.url&&NativeB6DeviceInputs.gps(p.url,p.origin,expected)&&hasBaLocationPermission();p.callback.invoke(p.origin,allowed,false)};return}
        if (requestCode != REQUEST_PAYMENT_SMS_PERMISSION) return
        val granted = grantResults.firstOrNull() == android.content.pm.PackageManager.PERMISSION_GRANTED
        Toast.makeText(
            this,
            if (granted) "Réception SMS Mobile Money activée." else "Permission SMS non accordée. Android peut exiger une autorisation spéciale de l’installateur.",
            Toast.LENGTH_LONG
        ).show()
    }

    private fun beginExternalApplication(url: String, context: JSONObject) {
        if (!bridgeAvailable) {
            Toast.makeText(this, "L’assistance intégrée n’est pas disponible sur cette version de WebView. Ouverture dans Chrome.", Toast.LENGTH_LONG).show()
            openInChrome(url)
            return
        }
        val safeUrl = safeHttpsUrl(url) ?: return
        applicationPayload = context
        currentApplicationUrl = safeUrl
        applicationMode = true
        assistantMode = false
        toolbar.visibility = View.VISIBLE
        updateToolbar()
        webView.loadUrl(safeUrl)
    }

    private fun openJiaAssistant() {
        if (!applicationMode) return
        webView.evaluateJavascript(FORM_METADATA_SCRIPT) { encodedResult ->
            val rawJson = runCatching {
                JSONTokener(encodedResult).nextValue() as? String
            }.getOrNull().orEmpty()
            val snapshot = runCatching { JSONObject(rawJson) }.getOrNull() ?: JSONObject()
            val fields = snapshot.optJSONArray("fields") ?: JSONArray()
            val currentUrl = safeHttpsUrl(webView.url) ?: currentApplicationUrl
            currentApplicationUrl = currentUrl

            val assistantUrl = Uri.parse(baseUrl + "/jia/android-assist").buildUpon()
                .appendQueryParameter("jobId", bounded(applicationPayload.optString("jobId"), 120))
                .appendQueryParameter("source", bounded(applicationPayload.optString("source"), 40))
                .appendQueryParameter("title", bounded(applicationPayload.optString("title"), 240).ifBlank { "Candidature externe" })
                .appendQueryParameter("company", bounded(applicationPayload.optString("company"), 180))
                .appendQueryParameter("targetUrl", currentUrl)
                .appendQueryParameter("sourceUrl", safeHttpsUrl(applicationPayload.optString("sourceUrl")) ?: currentUrl)
                .appendQueryParameter("description", bounded(applicationPayload.optString("description"), 3000))
                .appendQueryParameter("fields", fields.toString())
                .build()
            assistantMode = true
            updateToolbar()
            webView.loadUrl(assistantUrl.toString())
        }
    }

    private fun returnToApplicationForm() {
        if (!assistantMode || !applicationMode) return
        if (webView.canGoBack()) {
            webView.goBack()
        } else if (currentApplicationUrl.isNotBlank()) {
            webView.loadUrl(currentApplicationUrl)
        }
        assistantMode = false
        updateToolbar()
    }

    private fun sanitizeFormAnswers(input: JSONArray?): JSONArray? {
        if (input == null || input.length() == 0) return null
        val safeTypes = setOf("text", "email", "tel", "url", "search", "textarea", "select")
        val sanitized = JSONArray()
        for (index in 0 until minOf(input.length(), MAX_ANSWER_FIELDS)) {
            val item = input.optJSONObject(index) ?: continue
            val fieldIndex = item.optInt("index", -1)
            val label = bounded(item.optString("label"), 80)
            val type = bounded(item.optString("type"), 20).lowercase()
            val answer = bounded(item.optString("answer"), MAX_ANSWER_LENGTH)
            if (fieldIndex !in 0 until MAX_ANSWER_FIELDS || label.isBlank() ||
                type !in safeTypes || answer.isBlank()
            ) continue
            sanitized.put(JSONObject().apply {
                put("index", fieldIndex)
                put("label", label)
                put("type", type)
                put("answer", answer)
            })
        }
        return sanitized.takeIf { it.length() > 0 }
    }

    private fun applyPendingFormAnswers() {
        val answers = pendingFormAnswers ?: return
        pendingFormAnswers = null
        pendingFormOrigin = null
        webView.evaluateJavascript(buildFormFillScript(answers)) { encodedResult ->
            val raw = runCatching {
                JSONTokener(encodedResult).nextValue() as? String
            }.getOrNull().orEmpty()
            val result = runCatching { JSONObject(raw) }.getOrNull() ?: JSONObject()
            val filled = result.optInt("filled", 0)
            val skipped = result.optInt("skipped", 0)
            Toast.makeText(
                this,
                "$filled champ(s) prérempli(s), $skipped laissé(s) inchangé(s). Vérifie le formulaire avant l’envoi.",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    private fun buildFormFillScript(answers: JSONArray): String = """
        (() => {
          const entries = ${answers.toString()};
          const visible = (element) => {
            const rect = element.getBoundingClientRect();
            const style = window.getComputedStyle(element);
            return rect.width > 0 && rect.height > 0 &&
              style.display !== 'none' && style.visibility !== 'hidden' &&
              element.getAttribute('aria-hidden') !== 'true';
          };
          const labelFor = (element) => {
            const associated = element.labels
              ? Array.from(element.labels).map((label) => label.innerText || label.textContent || '').join(' ').trim()
              : '';
            return associated ||
              element.getAttribute('aria-label') ||
              element.getAttribute('placeholder') ||
              element.getAttribute('name') || '';
          };
          const isEligible = (element) => {
            if (!visible(element) || element.disabled || element.readOnly) return false;
            const tag = element.tagName.toLowerCase();
            const type = tag === 'textarea' ? 'textarea' : tag === 'select'
              ? 'select' : (element.getAttribute('type') || 'text').toLowerCase();
            const autocomplete = (element.getAttribute('autocomplete') || '').toLowerCase();
            const identity = [
              element.getAttribute('name') || '',
              element.getAttribute('id') || '',
              element.getAttribute('aria-label') || '',
              element.getAttribute('placeholder') || '',
              autocomplete
            ].join(' ');
            const sensitive = autocomplete === 'one-time-code' ||
              /(otp|one[-_ ]?time|verification[-_ ]?code|security[-_ ]?code|passcode|password|credit[-_ ]?card|card[-_ ]?number|cvv|cvc|iban|bank|account[-_ ]?number|routing[-_ ]?number|captcha|recaptcha|hcaptcha|consent|terms|agree|accept|legal|privacy)/i.test(identity);
            const supported = tag === 'textarea' || tag === 'select' ||
              ['text', 'email', 'tel', 'url', 'search'].includes(type);
            return supported && !sensitive;
          };
          const controls = Array.from(document.querySelectorAll('input, textarea, select'))
            .filter(isEligible).slice(0, 10);
          let filled = 0;
          let skipped = 0;
          for (const entry of entries) {
            const element = controls[Number(entry.index)];
            if (!element || labelFor(element).slice(0, 80) !== entry.label) {
              skipped++;
              continue;
            }
            const tag = element.tagName.toLowerCase();
            const type = tag === 'textarea' ? 'textarea' : tag === 'select'
              ? 'select' : (element.getAttribute('type') || 'text').toLowerCase();
            if (type !== entry.type || String(element.value || '').trim() !== '') {
              skipped++;
              continue;
            }
            const answer = String(entry.answer || '').trim().slice(0, 500);
            if (!answer) {
              skipped++;
              continue;
            }
            if (tag === 'select') {
              const normalized = answer.toLocaleLowerCase().trim();
              const option = Array.from(element.options).find((candidate) =>
                !candidate.disabled &&
                (String(candidate.textContent || '').toLocaleLowerCase().trim() === normalized ||
                 String(candidate.value || '').toLocaleLowerCase().trim() === normalized)
              );
              if (!option) {
                skipped++;
                continue;
              }
              const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
              if (!setter) {
                skipped++;
                continue;
              }
              setter.call(element, option.value);
            } else {
              if (typeof element.maxLength === 'number' && element.maxLength >= 0 && answer.length > element.maxLength) {
                skipped++;
                continue;
              }
              const prototype = tag === 'textarea' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
              const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
              if (!setter) {
                skipped++;
                continue;
              }
              setter.call(element, answer);
            }
            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
            if (String(element.value || '').trim() === answer ||
                (tag === 'select' && String(element.selectedOptions?.[0]?.textContent || '').trim() === answer)) {
              filled++;
            } else {
              skipped++;
            }
          }
          return JSON.stringify({ filled, skipped });
        })()
    """.trimIndent()

    private fun returnToJobly() {
        applicationMode = false
        assistantMode = false
        currentApplicationUrl = ""
        applicationPayload = JSONObject()
        pendingFormAnswers = null
        pendingFormOrigin = null
        fallbackBanner.visibility = View.GONE
        toolbar.findViewWithTag<Button>(CHROME_BUTTON_TAG)?.visibility = View.GONE
        webView.clearHistory()
        updateToolbar()
        webView.loadUrl(baseUrl)
    }

    private fun openCurrentPageInChrome() {
        val url = safeHttpsUrl(webView.url) ?: currentApplicationUrl
        if (url.isBlank()) return
        openInChrome(url)
    }

    private fun openInChrome(url: String) {
        val uri = Uri.parse(url)
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).setPackage("com.android.chrome"))
        } catch (_: ActivityNotFoundException) {
            try {
                startActivity(Intent(Intent.ACTION_VIEW, uri))
            } catch (_: ActivityNotFoundException) {
                Toast.makeText(this, "Aucun navigateur disponible pour ouvrir ce lien.", Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun openExternalIntent(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, "Aucune application disponible pour ouvrir ce lien.", Toast.LENGTH_LONG).show()
        }
    }

    private fun showFallback(message: String) {
        runOnUiThread {
            fallbackMessage.text = message
            fallbackBanner.visibility = View.VISIBLE
            toolbar.findViewWithTag<Button>(CHROME_BUTTON_TAG)?.visibility = View.VISIBLE
        }
    }

    private fun applyAlphaSystemBars() {
        val dark = when (alphaThemeMode) {
            "dark" -> true
            "light" -> false
            else -> (resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) ==
                android.content.res.Configuration.UI_MODE_NIGHT_YES
        }
        window.statusBarColor = joblyColorScheme(dark).background.toArgb()
        window.navigationBarColor = window.statusBarColor
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = !dark
            isAppearanceLightNavigationBars = !dark
        }
    }

    private fun updateToolbar() {
        toolbar.visibility = if (applicationMode) View.VISIBLE else View.GONE
        pageTitle.text = if (assistantMode) "Assistance J’IA" else "Candidature externe"
        val assistantButton = toolbar.getChildAt(1) as? Button
        val returnButton = toolbar.getChildAt(3) as? Button
        assistantButton?.visibility = if (assistantMode) View.GONE else View.VISIBLE
        returnButton?.text = if (assistantMode) "Formulaire" else "Jobly"
    }

    // The bridge is already scoped to the trusted main frame. Navigation is UI only;
    // all page/API permission checks and authentication remain in Jobly.
    // Only visual design tokens, only in the trusted Jobly document; never expose identity or authorization data.
    private fun publishAlphaPalette() {
        if (!this::webView.isInitialized || applicationMode || assistantMode || !isTrustedJoblyOrigin(Uri.parse(webView.url.orEmpty()))) return
        val dark = when (alphaThemeMode) {
            "dark" -> true
            "light" -> false
            else -> (resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) == android.content.res.Configuration.UI_MODE_NIGHT_YES
        }
        val s = joblyColorScheme(dark)
        val colors = mapOf("primary" to s.primary.toArgb(), "on-primary" to s.onPrimary.toArgb(),
            "secondary-container" to s.secondaryContainer.toArgb(), "on-secondary-container" to s.onSecondaryContainer.toArgb(),
            "surface" to s.surface.toArgb(), "on-surface" to s.onSurface.toArgb(), "background" to s.background.toArgb(), "outline" to s.outline.toArgb())
        val tokens = JSONObject()
        colors.forEach { (name, value) -> tokens.put("--alpha-$name", String.format(java.util.Locale.ROOT, "#%06X", value and 0xFFFFFF)) }
        webView.evaluateJavascript("(function(){var t=" + tokens.toString() + ";Object.keys(t).forEach(function(k){document.documentElement.style.setProperty(k,t[k])})})()", null)
    }

    private fun syncAlphaNavigation(payload: JSONObject) {
        if (applicationMode || assistantMode) return
        val uri = Uri.parse(webView.url.orEmpty())
        if (!isTrustedJoblyOrigin(uri)) return
        val nonce = payload.optString("nonce")
        val route = payload.optString("route")
        if (!nonce.matches(Regex("[A-Za-z0-9_-]{1,100}"))) return
        val actual = (uri.encodedPath ?: "/") + (uri.encodedQuery?.let { "?$it" } ?: "")
        if (actual != route) return
        if (!alphaNavigation.sync(payload.optString("owner"), payload.optString("role"), route, payload.optString("lang"))) { clearNativeTalent(); clearNativeJobs(); alphaNonce = null; return }
        if (nativeTalentOwner != null && !alphaNavigation.matchesOwner(nativeTalentOwner.orEmpty())) clearNativeTalent()
        if (nativeJobsOwner!=null && !(if(recruiterOffers!=null) alphaNavigation.matchesRecruiter(nativeJobsOwner.orEmpty())&&nativeJobsChannel?.url==baseUrl+route else if(nativeB6Catalog!=null) alphaNavigation.matchesB6Owner(nativeJobsOwner.orEmpty(),route)&&nativeB6Catalog?.let{alphaNavigation.matchesB6ProviderSnapshot(it)}==true&&nativeJobsChannel?.url==baseUrl+route else if(nativeCareerProjection!=null) alphaNavigation.matchesCareerProjectionOwner(nativeJobsOwner.orEmpty(),route)&&nativeJobsChannel?.url==baseUrl+route else if(nativeCareerJourney!=null) alphaNavigation.matchesCareerJourneyOwner(nativeJobsOwner.orEmpty()) else if(nativeCvHub) alphaNavigation.matchesCvOwner(nativeJobsOwner.orEmpty()) else if(nativeTimeline!=null) alphaNavigation.matchesTimelineOwner(nativeJobsOwner.orEmpty()) else if(nativeReview!=null) alphaNavigation.matchesReviewOwner(nativeJobsOwner.orEmpty(),route) else if(nativeJobDetail!=null) alphaNavigation.matchesDetailOwner(nativeJobsOwner.orEmpty(),route) else alphaNavigation.matchesJobsOwner(nativeJobsOwner.orEmpty())))clearNativeJobs()
        alphaNonce = nonce
        publishAlphaPalette()
        webView.evaluateJavascript("window.dispatchEvent(new CustomEvent('jobly:alpha-native-ready',{detail:{nonce:" + JSONObject.quote(nonce) + "}}))", null)
    }

    // Dedicated origin-scoped channel, not the generic JS bridge or evaluateJavascript.
    // No native session/token cache; the existing web IAM remains the session authority.
    private fun installNativeLoginBridge(view: WebView) {
        WebViewCompat.addWebMessageListener(view, "joblyNativeLogin", allowedJoblyOrigins,
            object : WebViewCompat.WebMessageListener {
                override fun onPostMessage(view: WebView, message: WebMessageCompat, sourceOrigin: Uri,
                    isMainFrame: Boolean, replyProxy: JavaScriptReplyProxy) {
                    if (!isMainFrame || !isTrustedJoblyOrigin(sourceOrigin)) return
                    val raw = message.data ?: return
                    if (raw.length > 1024) return
                    val body = runCatching { JSONObject(raw) }.getOrNull() ?: return
                    val nonce = body.optString("nonce")
                    if (!NativeLoginContract.validNonce(nonce)) return
                    val url = view.url.orEmpty()
                    val origin = baseUri.scheme + "://" + baseUri.authority
                    if (applicationMode || assistantMode || !NativeLoginContract.accepts(url, origin)) return
                    when (body.optString("type")) {
                        "open" -> {
                            if (nativeLoginChannel != null || nativeRecovery != null || nativeActivation != null || nativeSignupOtp != null || nativeSignupDetails != null || nativeJiaWelcome != null) return
                            nativeLoginChannel = NativeLoginChannel(nonce, url, replyProxy)
                            val loginRoute=Uri.parse(url).encodedPath.orEmpty()
                            val scoped=loginRoute in setOf("/partner/login","/institution/login")
                            nativeLoginState = NativeLoginState(nonce,route=loginRoute,activation=scoped&&body.opt("activation")==true,recovery=scoped&&body.opt("recovery")==true)
                            root.visibility = View.INVISIBLE
                            alphaOpening = false
                        }
                        "error" -> if (nativeLoginChannel?.nonce == nonce && nativeLoginState?.busy == true) {
                            nativeLoginState = nativeLoginState?.copy(busy=false,error=NativeLoginContract.error(body.optString("message")))
                        }
                        "close" -> if (nativeLoginChannel?.nonce == nonce) closeNativeLogin()
                    }
                }
            })
    }

    private fun navigateScopedLogin(action:String) {
        val channel=nativeLoginChannel?:return
        val state=nativeLoginState?:return
        val origin=baseUri.scheme+"://"+baseUri.authority
        if(state.nonce!=channel.nonce||channel.url!=webView.url||applicationMode||assistantMode||!NativeLoginContract.accepts(channel.url,origin))return
        val destination=NativeLoginContract.scopedDestination(state,action)?:return
        closeNativeLogin()
        webView.loadUrl(baseUrl+destination)
    }

    private fun submitNativeLogin(identifier: String, secret: String, keep: Boolean) {
        val channel = nativeLoginChannel ?: return
        val state = nativeLoginState ?: return
        val origin = baseUri.scheme + "://" + baseUri.authority
        if (state.busy || state.nonce != channel.nonce || webView.url != channel.url ||
            applicationMode || assistantMode || !NativeLoginContract.accepts(channel.url, origin) ||
            !NativeLoginContract.validIdentifier(identifier) || secret.isEmpty()) return
        nativeLoginState = state.copy(busy = true, error = null)
        // replyProxy is bound to the trusted main-frame document that opened this channel.
        // Never interpolate credentials into JS, put them in a URL, or persist them.
        runCatching {
            channel.reply.postMessage(JSONObject().put("type", "submit").put("nonce", channel.nonce)
                .put("identifier", identifier).put("secret", secret).put("keep", keep).toString())
        }.onFailure { nativeLoginState = state.copy(error = "Connexion impossible. Réessayez.") }
    }

    private fun sendNativeIdentityLanguage(lang:String){
        if(lang !in setOf("fr","en")||nativeIdentityUrl!=webView.url||(nativeRecovery==null&&nativeActivation==null))return
        runCatching{nativeIdentityReply?.postMessage("lang:"+lang)}
    }

    private fun installNativeRecoveryBridge(view: WebView) {
        WebViewCompat.addWebMessageListener(view, "joblyNativeRecovery", allowedJoblyOrigins,
            object : WebViewCompat.WebMessageListener {
                override fun onPostMessage(view: WebView, message: WebMessageCompat, sourceOrigin: Uri,
                    isMainFrame: Boolean, replyProxy: JavaScriptReplyProxy) {
                    val origin = baseUri.scheme + "://" + baseUri.authority
                    val presentation=NativeIdentityPresentation.parse(message.data)?:return
                    if (!isMainFrame || !isTrustedJoblyOrigin(sourceOrigin) ||
                        applicationMode || assistantMode || nativeRecovery != null || nativeActivation != null || nativeSignupOtp != null || nativeSignupDetails != null || nativeJiaWelcome != null || nativeLoginState != null ||
                        !NativeRecoveryContract.accepts(view.url.orEmpty(), origin)) return
                    nativeIdentityPresentation=presentation;nativeIdentityReply=replyProxy;nativeIdentityUrl=view.url
                    nativeRecovery = NativeRecoveryApi(origin)
                    root.visibility = View.INVISIBLE
                    alphaOpening = false
                }
            })
    }
    private fun installNativeActivationBridge(view: WebView) {
        WebViewCompat.addWebMessageListener(view, "joblyNativeActivation", allowedJoblyOrigins,
            object : WebViewCompat.WebMessageListener {
                override fun onPostMessage(view: WebView, message: WebMessageCompat, sourceOrigin: Uri,
                    isMainFrame: Boolean, replyProxy: JavaScriptReplyProxy) {
                    val origin = baseUri.scheme + "://" + baseUri.authority
                    val presentation=NativeIdentityPresentation.parse(message.data)?:return
                    if (!isMainFrame || !isTrustedJoblyOrigin(sourceOrigin) ||
                        applicationMode || assistantMode || nativeRecovery != null || nativeActivation != null || nativeSignupOtp != null || nativeSignupDetails != null || nativeJiaWelcome != null ||
                        nativeLoginState != null || !NativeActivationContract.accepts(view.url.orEmpty(), origin)) return
                    nativeIdentityPresentation=presentation;nativeIdentityReply=replyProxy;nativeIdentityUrl=view.url
                    nativeActivation = NativeActivationApi(origin)
                    root.visibility = View.INVISIBLE
                    alphaOpening = false
                }
            })
    }
    // Presentation-only preview: existing Web IAM remains authoritative.
    private fun installNativeTalentBridge(view: WebView) {
        WebViewCompat.addWebMessageListener(view,"joblyNativeTalent",allowedJoblyOrigins,
            object : WebViewCompat.WebMessageListener {
                override fun onPostMessage(view:WebView,message:WebMessageCompat,sourceOrigin:Uri,
                    isMainFrame:Boolean,replyProxy:JavaScriptReplyProxy){
                    val url=view.url.orEmpty()
                    if(!isMainFrame || !isTrustedJoblyOrigin(sourceOrigin) || applicationMode || assistantMode ||
                        url != baseUrl+"/dashboard") return
                    val raw=message.data ?: return
                    if(raw.length>850_000)return
                    val body=runCatching{JSONObject(raw)}.getOrNull() ?: return
                    if(body.optString("type")!="portrait" && raw.length>8192)return
                    val nonce=body.optString("nonce")
                    if(!NativeLoginContract.validNonce(nonce))return
                    val owner=body.optString("owner")
                    if(!alphaNavigation.matchesOwner(owner))return
                    when(body.optString("type")){
                        "open" -> {
                            if(recruiterOffers!=null || nativeJobs!=null || nativeJobDetail!=null || nativeReview!=null || nativeTimeline!=null || nativeCvHub || nativeCareerJourney!=null || nativeCareerProjection!=null || nativeB6Catalog!=null || nativeTalentHome!=null || nativePublicRoute!=null || nativeLoginState!=null ||
                                nativeRecovery!=null || nativeActivation!=null || nativeSignupOtp!=null ||
                                nativeSignupDetails!=null || nativeJiaWelcome!=null || nativeEcosystem!=null)return
                            val snapshot=NativeTalentSnapshot.parse(body.optJSONObject("snapshot") ?: return) ?: return
                            nativeTalentOwner=owner
                            nativeTalentLang=body.optString("lang").takeIf{it in NativeTalentCopy.languages} ?: "fr"
                            nativeTalentChannel=NativeLoginChannel(nonce,url,replyProxy)
                            nativeTalentHome=snapshot.copy(allowMotion=body.optBoolean("allowMotion",false),canSwitchAdmin=body.optBoolean("canSwitchAdmin",false))
                            root.visibility=View.INVISIBLE
                            alphaOpening=false
                            runCatching{replyProxy.postMessage(JSONObject().put("nonce",nonce).put("action","ready").put("value","").toString())}
                        }
                        "portrait" -> {
                            if(nativeTalentChannel?.nonce!=nonce || nativeTalentOwner!=owner)return
                            val previous=nativeTalentHome ?: return
                            val cutout=body.optBoolean("cutout",false)
                            if(previous.cutout || (previous.portrait!=null && !cutout))return
                            val encoded=body.optString("png")
                            val image=NativeTalentPortrait.decode(encoded) ?: return
                            nativeTalentHome=previous.copy(portrait=image,cutout=cutout)
                        }
                        "close" -> if(nativeTalentChannel?.nonce==nonce && nativeTalentOwner==owner)clearNativeTalent()
                    }
                }
            })
    }
    private fun finishNativeTalent(action:String,value:String=""){
        val channel=nativeTalentChannel ?: return
        val data=nativeTalentHome ?: return
        if(channel.url!=webView.url || !alphaNavigation.matchesOwner(nativeTalentOwner.orEmpty())){clearNativeTalent();return}
        val valid=when(action){
            "navigate" -> NativeTalentHomeContract.accepts(value) ||
                data.recommendations.orEmpty().any{NativeTalentHomeContract.offerRoute(it)==value}
            "search" -> value.length<=200 && value.none{it.isISOControl()}
            "admin" -> data.canSwitchAdmin && value.isEmpty()
            "dismissBonus","web" -> value.isEmpty()
            else -> false
        }
        if(!valid)return
        if(action=="dismissBonus")nativeTalentHome=data.copy(welcomeBonus=null)
        else clearNativeTalent(notify=false)
        runCatching{channel.reply.postMessage(JSONObject().put("nonce",channel.nonce).put("action",action).put("value",value).toString())}
    }
    private fun clearNativeTalent(notify:Boolean=true){
        if(nativeTalentHome==null)return
        val channel=nativeTalentChannel
        if(notify && channel!=null)runCatching{channel.reply.postMessage(JSONObject().put("nonce",channel.nonce).put("action","closed").put("value","").toString())}
        nativeTalentHome=null;nativeTalentOwner=null;nativeTalentChannel=null
        if(::root.isInitialized)root.visibility=View.VISIBLE
    }

    private fun installNativeJobsBridge(view:WebView){
        WebViewCompat.addWebMessageListener(view,"joblyNativeJobs",allowedJoblyOrigins,
            object:WebViewCompat.WebMessageListener{
                override fun onPostMessage(view:WebView,message:WebMessageCompat,sourceOrigin:Uri,isMainFrame:Boolean,replyProxy:JavaScriptReplyProxy){
                    val url=view.url.orEmpty()
                    if(!isMainFrame||!isTrustedJoblyOrigin(sourceOrigin)||applicationMode||assistantMode||!(url==baseUrl+"/recruiter/jobs"||url.startsWith(baseUrl+"/jobs")||url.startsWith(baseUrl+"/applications/review/")||url==baseUrl+"/candidatures"||url==baseUrl+"/talent/cvs"||url==baseUrl+"/career-journey"||NativeCareerProjectionContract.routes.keys.any{url==baseUrl+it}||(url.startsWith(baseUrl+"/")&&NativeB6CatalogContract.acceptsRoute(url.removePrefix(baseUrl)))))return
                    val route=url.removePrefix(baseUrl)
                    val detail=route!="/jobs"
                    val review=route.startsWith("/applications/review/")
                    val timeline=route=="/candidatures"
                    val cvHub=route=="/talent/cvs"
                    val journey=route=="/career-journey"
                    val projection=route in NativeCareerProjectionContract.routes
                    val b6=NativeB6CatalogContract.acceptsRoute(route)
                    val raw=message.data ?: return
                    if(raw.length>600_000)return
                    val body=runCatching{JSONObject(raw)}.getOrNull()?:return
                    val nonce=body.optString("nonce")
                    val owner=body.optString("owner")
                    if(!NativeLoginContract.validNonce(nonce)||!(if(route=="/recruiter/jobs") alphaNavigation.matchesRecruiter(owner) else if(b6) alphaNavigation.matchesB6Owner(owner,route) else if(projection) alphaNavigation.matchesCareerProjectionOwner(owner,route) else if(journey) alphaNavigation.matchesCareerJourneyOwner(owner) else if(cvHub) alphaNavigation.matchesCvOwner(owner) else if(timeline) alphaNavigation.matchesTimelineOwner(owner) else if(review) alphaNavigation.matchesReviewOwner(owner,route) else if(detail) alphaNavigation.matchesDetailOwner(owner,route) else alphaNavigation.matchesJobsOwner(owner)))return
                    if(route=="/recruiter/jobs"){
                        if(body.optString("type")=="close" && nativeJobsChannel?.nonce==nonce){clearNativeJobs(false);return}
                        if(body.optString("type")!="open" || nativeJobsChannel!=null || nativeTalentHome!=null)return
                        val offers=RecruiterOffer.parse(body)?:return
                        nativeJobsOwner=owner
                        nativeJobsChannel=NativeLoginChannel(nonce,url,replyProxy)
                        recruiterOffers=offers
                        root.visibility=View.INVISIBLE
                        return
                    }
                    when(body.optString("type")){
                        "directResult"->{
                            if(!detail || nativeJobsChannel?.nonce!=nonce || nativeJobsOwner!=owner || nativeJobsChannel?.url!=url)return
                            val current=nativeJobDetail?:return
                            if(current.offer.source!="recruiter" || current.offer.id!=body.optString("offerId"))return
                            val state=body.optString("state")
                            if(current.directState !in setOf("","SENDING"))return
                            fun clean(key:String)=body.optString(key).take(160).filterNot{it.isISOControl()}
                            val file=clean("file")
                            val version=clean("version")
                            val ref=clean("reference")
                            val date=clean("submittedAt")
                            if(state=="READY" && (current.directState!="" || file.isBlank() || version.isBlank()))return
                            if(state=="RECEIVED" && (ref.isBlank() || date.isBlank()))return
                            if(state !in setOf("READY","RECEIVED","EXISTING","QUOTA","CV_REQUIRED","STALE","CLOSED","UNCONFIRMED"))return
                            nativeJobDetail=current.copy(directState=state,directFile=file,directVersion=version,receipt=ref+" · "+date)
                        }
                        "open"->{
                            if(recruiterOffers!=null||nativeJobs!=null||nativeJobDetail!=null||nativeReview!=null||nativeTimeline!=null||nativeCvHub||nativeCareerJourney!=null||nativeCareerProjection!=null||nativeB6Catalog!=null||nativeTalentHome!=null||nativePublicRoute!=null||nativeLoginState!=null||
                                nativeRecovery!=null||nativeActivation!=null||nativeSignupOtp!=null||nativeSignupDetails!=null||
                                nativeJiaWelcome!=null||nativeEcosystem!=null)return
                            val rawSnapshot=body.optJSONObject("snapshot")?:return
                            if(cvHub&&!NativeCvHubContract.valid(rawSnapshot))return
                            val b6Snapshot=if(b6) NativeB6CatalogContract.parse(rawSnapshot,route)?:return else null
                            if(b6Snapshot!=null&&!alphaNavigation.matchesB6ProviderSnapshot(b6Snapshot))return
                            val projectionSnapshot=if(projection) NativeCareerProjectionContract.parse(rawSnapshot,route)?:return else null
                            val journeySnapshot=if(journey) NativeCareerJourneyContract.parse(rawSnapshot)?:return else null
                            val timelineSnapshot=if(timeline) NativeApplicationTimelineContract.parse(rawSnapshot)?:return else null
                            val editorSnapshot=if(review&&body.optString("mode")=="editor") NativeApplicationEditorContract.parse(rawSnapshot)?:return else null
                            val reviewSnapshot=if(review) (editorSnapshot?.review?:NativeApplicationReviewContract.parse(rawSnapshot)?:return) else null
                            if(reviewSnapshot!=null&&NativeApplicationReviewContract.route(reviewSnapshot.id)!=route)return
                            val detailSnapshot=if(detail&&!review&&!timeline&&!cvHub&&!journey&&!projection&&!b6) NativeJobDetailSnapshot.parse(rawSnapshot)?:return else null
                            if(detailSnapshot!=null&&NativeJobsContract.route(detailSnapshot.offer)!=route)return
                            val snapshot=if(!detail) NativeJobsSnapshot.parse(rawSnapshot)?:return else null
                            val expires=body.optLong("expiresAt",0L)
                            if(detailSnapshot!=null&&(detailSnapshot.offer.match!=null||detailSnapshot.criteria.isNotEmpty()||detailSnapshot.confidence!=null)&&expires-System.currentTimeMillis() !in 1L..120000L)return
                            if(b6&&(expires-System.currentTimeMillis() !in 1L..120000L))return
                            nativeJobsOwner=owner;nativeJobsChannel=NativeLoginChannel(nonce,url,replyProxy)
                            nativeJobsLang=body.optString("lang").takeIf{it in NativeTalentCopy.languages}?:"fr"
                            nativeJobs=snapshot;nativeJobDetail=detailSnapshot;nativeReview=reviewSnapshot;nativeEditor=editorSnapshot;nativeTimeline=timelineSnapshot;nativeCvHub=cvHub;nativeCvDraft=if(cvHub)rawSnapshot.optJSONObject("draft")?.let{NativeCvHubContract.draft(it)}else null;nativeCareerJourney=journeySnapshot;nativeCareerProjection=projectionSnapshot;nativeB6Catalog=b6Snapshot;root.visibility=View.INVISIBLE;alphaOpening=false
                            if(b6)root.postDelayed({if(nativeJobsChannel?.nonce==nonce&&nativeB6Catalog!=null){val current=nativeB6Catalog;if(current?.route=="/bons-plans/mobility/talent/pass"){nativeB6Catalog=current.copy(allowed=false,qr=null,passCode=null,passUsages=null,passState="STALE")}else if(current!=null&&NativeB6CatalogContract.completeB6Route(current.route)){nativeB6Catalog=NativeB6Catalog(current.route,emptyList(),false,false,false,if(nativeJobsLang=="en")"Verification expired" else "Vérification expirée",if(nativeJobsLang=="en")"Refresh to verify current information." else "Actualisez pour vérifier les données actuelles.",providerWriteLocked=current.providerWriteLocked,loadFailure=true)}else clearNativeJobs()}},(expires-System.currentTimeMillis()).coerceIn(0L,120000L))
                            if(projectionSnapshot!=null&&expires-System.currentTimeMillis() !in 1L..120000L){clearNativeJobs();return}
                            if(journeySnapshot!=null&&expires-System.currentTimeMillis() !in 1L..120000L){clearNativeJobs();return}
                            if(journeySnapshot!=null)root.postDelayed({if(nativeJobsChannel?.nonce==nonce&&nativeCareerJourney!=null){nativeCareerJourney=if(nativeCareerJourney?.screenState=="recovery")nativeCareerJourney else NativeCareerJourneyContract.empty("expired")}},(expires-System.currentTimeMillis()).coerceIn(0L,120000L))
                            if(projectionSnapshot!=null)root.postDelayed({if(nativeJobsChannel?.nonce==nonce&&nativeCareerProjection!=null){nativeCareerProjection=NativeCareerProjectionContract.empty(projectionSnapshot.kind,"expired")}},(expires-System.currentTimeMillis()).coerceIn(0L,120000L))
                            if(detailSnapshot!=null&&expires>0)root.postDelayed({if(nativeJobsChannel?.nonce==nonce&&nativeJobDetail!=null)clearNativeJobs()},(expires-System.currentTimeMillis()).coerceIn(0L,120000L))
                            runCatching{replyProxy.postMessage(JSONObject().put("nonce",nonce).put("action","ready").put("value","").toString())}
                        }
                        "update"->{
                            if(nativeJobsChannel?.nonce!=nonce||nativeJobsOwner!=owner||nativeJobsChannel?.url!=url)return
                            if(b6){
                                val previous=nativeB6Catalog?:return
                                if(!previous.loading||!NativeB6CatalogContract.completeB6Route(route))return
                                val expires=body.optLong("expiresAt",0L);if(expires-System.currentTimeMillis() !in 1L..120000L)return
                                val next=NativeB6CatalogContract.parse(body.optJSONObject("snapshot")?:return,route)?:return
                                if(next.loading||!alphaNavigation.matchesB6ProviderSnapshot(next))return
                                nativeB6Catalog=next
                                runCatching{replyProxy.postMessage(JSONObject().put("nonce",nonce).put("action","ready").put("value","").toString())}
                                return
                            }
                            if(detail)return
                            val next=NativeJobsSnapshot.parse(body.optJSONObject("snapshot")?:return)?:return
                            nativeJobsLang=body.optString("lang").takeIf{it in NativeTalentCopy.languages}?:"fr"
                            nativeJobs=next
                        }
                        "close"->if(nativeJobsChannel?.nonce==nonce&&nativeJobsOwner==owner)clearNativeJobs()
                    }
                }
            })
    }
    private fun finishNativeJobs(action:String,value:String=""){
        val ch=nativeJobsChannel?:return
        if(nativeB6Catalog!=null){
            val catalog=nativeB6Catalog?:return
            if(ch.url!=webView.url||!alphaNavigation.matchesB6Owner(nativeJobsOwner.orEmpty(),catalog.route)||!alphaNavigation.matchesB6ProviderSnapshot(catalog)){clearNativeJobs();return}
            if(!NativeB6CatalogContract.permits(catalog,action,value))return
            if(action in setOf("paymentProofBegin","paymentProofChunk","paymentProofSubmit","baProofBegin","baProofChunk","baProofSubmit","providerKycBegin","providerKycChunk","providerKycSubmit")){
                runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value",value).toString())}.onFailure{clearNativeJobs()};return
            }
            if(action=="eventRegistrationOpen"){
                if(NativeEventRegistrationContract.host(value)!=null)openInChrome(value)
                return
            }
            if(action=="shareReferral"){
                runCatching{startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,value),if(nativeJobsLang=="en")"Share my link" else "Partager mon lien"))}.onFailure{Toast.makeText(this,if(nativeJobsLang=="en")"Share unavailable" else "Partage indisponible",Toast.LENGTH_SHORT).show()};return
            }
            if(action=="copyReferral"){
                val clipboard=getSystemService(android.content.ClipboardManager::class.java)
                runCatching{requireNotNull(clipboard).setPrimaryClip(android.content.ClipData.newPlainText("JOBLY",value))}.onSuccess{Toast.makeText(this,if(nativeJobsLang=="en")"Link copied" else "Lien copié",Toast.LENGTH_SHORT).show()}.onFailure{Toast.makeText(this,if(nativeJobsLang=="en")"Copy unavailable" else "Copie indisponible",Toast.LENGTH_SHORT).show()}
                return
            }
            clearNativeJobs(false);runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value",value).toString())};return
        }
        if(nativeCareerProjection!=null){
            if(ch.url!=webView.url||!alphaNavigation.matchesCareerProjectionOwner(nativeJobsOwner.orEmpty(),ch.url.removePrefix(baseUrl))){clearNativeJobs();return}
            val projection=nativeCareerProjection?:return
            if(projection.screenState!="ready"&&(action !in setOf("web","refresh")||value.isNotEmpty()))return
            if(action=="radarOffer"){
                if(projection.kind!="radar"||projection.radarOffers.none{it.route==value&&(it.expiresAt==null||it.expiresAt>System.currentTimeMillis())})return
            }else if((action!="web"&&action !in NativeCareerProjectionContract.destinations&&action !in NativeCareerProjectionContract.ctaActions)||value.isNotEmpty())return
            clearNativeJobs(false);runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value",value).toString())};return
        }
        if(nativeCareerJourney!=null){
            if(ch.url!=webView.url||!alphaNavigation.matchesCareerJourneyOwner(nativeJobsOwner.orEmpty())){clearNativeJobs();return}
            val journey=nativeCareerJourney?:return
            if(action=="journeyMutation"){if(!NativeCareerJourneyContract.permits(journey,value))return}
            else if(!NativeCareerJourneyContract.permitsAction(journey,action)||value.isNotEmpty())return
            clearNativeJobs(false);runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value",value).toString())};return
        }
        if(nativeCvHub){
            if(ch.url!=webView.url||!alphaNavigation.matchesCvOwner(nativeJobsOwner.orEmpty())){clearNativeJobs();return}
            if(!NativeCvHubContract.permits(action,value,nativeCvDraft))return
            if(action in setOf("cvImportBegin","cvImportChunk","cvImportSubmit")){runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value",value).toString())}.onFailure{clearNativeJobs()};return}
            clearNativeJobs(false);runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value",value).toString())};return
        }
        if(nativeTimeline!=null){
            if(ch.url!=webView.url||!alphaNavigation.matchesTimelineOwner(nativeJobsOwner.orEmpty())){clearNativeJobs();return}
            val row=nativeTimeline?:return
            if(row.catalog!=null){
                if(!NativeApplicationCatalogContract.permits(row.catalog,action,value))return
                clearNativeJobs(false);runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value",value).toString())};return
            }
            val valid=when(action){
                "web"->value.isEmpty()
                "timelineReview"->value.isEmpty()&&row.status in setOf("PREPARED","USER_REVIEW")
                else->NativeApplicationTimelineContract.permits(row,action,value)
            }
            if(!valid)return
            clearNativeJobs(false);runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value",if(action=="timelineReview")row.id else value).put("id",row.id).toString())};return
        }
        if(nativeReview!=null){
            if(ch.url!=webView.url||!alphaNavigation.matchesReviewOwner(nativeJobsOwner.orEmpty(),ch.url.removePrefix(baseUrl))){clearNativeJobs();return}
            val editor=nativeEditor
            val valid=when(action){
                "web"->value.isEmpty()
                "reviewDraft"->editor!=null&&editor.review.status in setOf("PREPARED","USER_REVIEW")&&value.length<=30000&&(value.isEmpty()||NativeApplicationEditorContract.validLetter(value))
                "reviewConfirm"->editor!=null&&NativeApplicationEditorContract.canConfirm(editor,value)
                else->false
            }
            if(!valid)return
            clearNativeJobs(false);runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value",value).toString())};return
        }
        if(nativeJobDetail!=null){
            if(ch.url!=webView.url||!alphaNavigation.matchesDetailOwner(nativeJobsOwner.orEmpty(),ch.url.removePrefix(baseUrl))){clearNativeJobs();return}
            if(value.isNotEmpty()||!NativeJobDetailContract.permits(nativeJobDetail?:return,action))return
            if(action=="detailRendered" || action=="detailDirect"){
                if(action=="detailDirect")nativeJobDetail=nativeJobDetail?.copy(directState="SENDING")
                runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value","").toString())}.onFailure{clearNativeJobs()}
                return
            }
            clearNativeJobs(false)
            runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value","").toString())}
            return
        }
        val data=nativeJobs?:return
        if(ch.url!=webView.url||!alphaNavigation.matchesJobsOwner(nativeJobsOwner.orEmpty())){clearNativeJobs();return}
        val valid=when(action){
            "navigate"->data.offers.orEmpty().any{NativeJobsContract.route(it)==value}
            "save","unsave"->data.offers.orEmpty().any{NativeJobsContract.route(it)==value&&it.saved!=null}
            "basketAdd"->data.offers.orEmpty().any{NativeJobsContract.route(it)==value&&it.inBasket!=null&&it.canBasket}
            "basketRemove"->data.offers.orEmpty().any{NativeJobsContract.route(it)==value&&it.inBasket==true}
            "more"->value.isEmpty()&&data.hasMore&&!data.loading
            "web"->value.isEmpty()
            else->false
        }
        if(!valid)return
        if(action=="more")nativeJobs=data.copy(loading=true) else if(action in setOf("navigate","web"))clearNativeJobs(false)
        runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action",action).put("value",value).toString())}
            .onFailure{clearNativeJobs()}
    }
    private fun clearNativeJobs(notify:Boolean=true){
        if(recruiterOffers==null&&nativeJobs==null&&nativeJobDetail==null&&nativeReview==null&&nativeTimeline==null&&!nativeCvHub&&nativeCareerJourney==null&&nativeCareerProjection==null&&nativeB6Catalog==null)return
        val ch=nativeJobsChannel
        if(notify&&ch!=null)runCatching{ch.reply.postMessage(JSONObject().put("nonce",ch.nonce).put("action","closed").put("value","").toString())}
        recruiterOffers=null;nativeJobs=null;nativeJobDetail=null;nativeReview=null;nativeEditor=null;nativeTimeline=null;nativeCvHub=false;nativeCvDraft=null;nativeCareerJourney=null;nativeCareerProjection=null;nativeB6Catalog=null;nativeJobsOwner=null;nativeJobsChannel=null
        if(::root.isInitialized)root.visibility=View.VISIBLE
    }

    private fun installNativeEcosystemBridge(view: WebView) {
        WebViewCompat.addWebMessageListener(view, "joblyNativeEcosystem", allowedJoblyOrigins,
            object : WebViewCompat.WebMessageListener {
                override fun onPostMessage(view: WebView, message: WebMessageCompat, sourceOrigin: Uri,
                    isMainFrame: Boolean, replyProxy: JavaScriptReplyProxy) {
                    val origin=baseUri.scheme+"://"+baseUri.authority
                    val url=view.url.orEmpty()
                    if (!isMainFrame || !isTrustedJoblyOrigin(sourceOrigin) || applicationMode || assistantMode ||
                        !NativeEcosystemContract.accepts(url,origin)) return
                    val raw=message.data ?: return
                    if(raw.length>256)return
                    val body=runCatching { JSONObject(raw) }.getOrNull() ?: return
                    val nonce=body.optString("nonce")
                    if(!NativeLoginContract.validNonce(nonce))return
                    when(body.optString("type")){
                        "open" -> {
                            if(nativeEcosystem!=null || nativePublicRoute!=null || nativeJiaWelcome!=null ||
                                nativeLoginState!=null || nativeRecovery!=null || nativeActivation!=null ||
                                nativeSignupOtp!=null || nativeSignupDetails!=null)return
                            nativeEcosystemLang=body.optString("lang").takeIf{it in NativeTalentCopy.languages}?:"fr"
                            nativeEcosystemChannel=NativeLoginChannel(nonce,url,replyProxy)
                            nativeEcosystem=url.endsWith("?mode=switcher")
                            root.visibility=View.INVISIBLE
                            alphaOpening=false
                        }
                        "close" -> if(nativeEcosystemChannel?.nonce==nonce && nativeEcosystemChannel?.url==url)clearNativeEcosystem()
                    }
                }
            })
    }
    private fun finishNativeEcosystem(action:String){
        val channel=nativeEcosystemChannel ?: return
        if(nativeEcosystem==null || channel.url!=webView.url || !NativeEcosystemContract.validAction(action)){
            clearNativeEcosystem();return
        }
        runCatching { channel.reply.postMessage(JSONObject().put("nonce",channel.nonce).put("action",action).toString()) }
        clearNativeEcosystem()
    }
    private fun clearNativeEcosystem(){
        if(nativeEcosystem==null)return
        nativeEcosystem=null;nativeEcosystemChannel=null
        if(::root.isInitialized)root.visibility=View.VISIBLE
    }

    private fun installNativeJiaWelcomeBridge(view: WebView) {
        WebViewCompat.addWebMessageListener(view, "joblyNativeJiaWelcome", allowedJoblyOrigins,
            object : WebViewCompat.WebMessageListener {
                override fun onPostMessage(view: WebView, message: WebMessageCompat, sourceOrigin: Uri,
                    isMainFrame: Boolean, replyProxy: JavaScriptReplyProxy) {
                    val origin = baseUri.scheme + "://" + baseUri.authority
                    if (!isMainFrame || !isTrustedJoblyOrigin(sourceOrigin) || applicationMode || assistantMode ||
                        !NativeSignupOtpContract.accepts(view.url.orEmpty(), origin)) return
                    val raw = message.data ?: return
                    if (raw.length > 512) return
                    val body = runCatching { JSONObject(raw) }.getOrNull() ?: return
                    val nonce = body.optString("nonce")
                    if (!NativeLoginContract.validNonce(nonce)) return
                    when(body.optString("type")) {
                        "open" -> {
                            if (nativeLoginState != null || nativeRecovery != null || nativeActivation != null ||
                                nativeSignupOtp != null || nativeSignupDetails != null || nativeJiaWelcome != null ||
                                nativePublicRoute != null) return
                            val lang = body.optString("language").takeIf { it in NativeJiaWelcomeCopy.languages } ?: return
                            nativeJiaWelcomeChannel = NativeLoginChannel(nonce,view.url.orEmpty(),replyProxy)
                            nativeJiaWelcome = lang
                            root.visibility = View.INVISIBLE; alphaOpening = false
                        }
                        "close" -> if (nativeJiaWelcomeChannel?.nonce == nonce && nativeJiaWelcomeChannel?.url == view.url) clearNativeJiaWelcome()
                    }
                }
            })
    }
    private fun finishNativeJiaWelcome(action:String) {
        val channel = nativeJiaWelcomeChannel ?: return
        if (nativeJiaWelcome == null || channel.url != webView.url || action !in setOf("continue","back")) {
            clearNativeJiaWelcome(); return
        }
        runCatching { channel.reply.postMessage(JSONObject().put("type",action).put("nonce",channel.nonce).toString()) }
        clearNativeJiaWelcome()
    }
    private fun clearNativeJiaWelcome() {
        if (nativeJiaWelcome == null) return
        nativeJiaWelcome = null; nativeJiaWelcomeChannel = null
        if (::root.isInitialized) root.visibility = View.VISIBLE
    }
    private fun installNativeSignupDetailsBridge(view: WebView) {
        WebViewCompat.addWebMessageListener(view, "joblyNativeSignupDetails", allowedJoblyOrigins,
            object : WebViewCompat.WebMessageListener {
                override fun onPostMessage(view: WebView, message: WebMessageCompat, sourceOrigin: Uri,
                    isMainFrame: Boolean, replyProxy: JavaScriptReplyProxy) {
                    val origin = baseUri.scheme + "://" + baseUri.authority
                    if (!isMainFrame || !isTrustedJoblyOrigin(sourceOrigin) || applicationMode || assistantMode ||
                        !NativeSignupOtpContract.accepts(view.url.orEmpty(), origin)) return
                    val raw = message.data ?: return
                    if (raw.length > 4096) return
                    val body = runCatching { JSONObject(raw) }.getOrNull() ?: return
                    val nonce = body.optString("nonce")
                    if (!NativeLoginContract.validNonce(nonce)) return
                    if (body.optString("type") == "open") {
                        if (nativeLoginState != null || nativeRecovery != null || nativeActivation != null || nativeSignupOtp != null || nativeSignupDetails != null || nativeJiaWelcome != null) return
                        val country = body.optString("country").takeIf { it in NativeSignupDetailsContract.countries } ?: return
                        nativeSignupDetailsChannel = NativeLoginChannel(nonce, view.url.orEmpty(), replyProxy)
                        val prefill = body.optJSONObject("details")?.let { value ->
                            NativeSignupDetailsInput(value.optString("firstName").take(120), value.optString("lastName").take(120),
                                value.optString("phone").filter { it in '0'..'9' }.take(15), country, value.optString("email").take(254))
                        }
                        nativeSignupDetails = NativeSignupDetailsState(nonce, country, initial = prefill)
                        root.visibility = View.INVISIBLE; alphaOpening = false
                        return
                    }
                    val state = nativeSignupDetails ?: return
                    if (nativeSignupDetailsChannel?.nonce != nonce || state.nonce != nonce) return
                    when(body.optString("type")) {
                        "accepted" -> if (state.busy && state.otp == null) nativeSignupDetails = state.copy(busy = false, error = "", otp = NativeSignupOtpState(nonce))
                        "verified" -> state.otp?.takeIf { it.busy }?.let { nativeSignupDetails = state.copy(otp = it.copy(busy = false, verified = true, message = ""), identityEnabled = body.optBoolean("identityEnabled")) }
                        "suggestion" -> if (state.identityEnabled && state.otp?.verified == true) {
                            NativeActivationContract.canonical(body.optString("message"))?.let { nativeSignupDetails = state.copy(identitySuggestion = it) }
                        }
                        "identity-error" -> if (state.identity && state.busy) nativeSignupDetails = state.copy(busy = false, error = "La création du compte n’a pas pu être finalisée. Vérifiez vos informations et réessayez, ou utilisez les autres options.")
                        "finished" -> if (state.identity && state.busy && state.otp?.verified == true) clearNativeSignupDetails()
                        "resent" -> state.otp?.takeIf { it.busy }?.let { nativeSignupDetails = state.copy(otp = it.copy(busy = false, message = "Un nouveau code a été demandé.", resetVersion = it.resetVersion + 1)) }
                        "error" -> if (state.otp?.busy == true) nativeSignupDetails = state.copy(otp = state.otp.copy(busy = false, message = NativeSignupOtpContract.error(body.optString("message"))))
                            else if (state.busy) nativeSignupDetails = state.copy(busy = false, error = "Impossible d’envoyer le code. Vérifiez vos informations ou réessayez.")
                        "close" -> clearNativeSignupDetails()
                    }
                }
            })
    }
    private fun submitNativeSignupDetails(input: NativeSignupDetailsInput) {
        val state = nativeSignupDetails ?: return
        val channel = nativeSignupDetailsChannel ?: return
        if (state.busy || state.otp != null || state.nonce != channel.nonce || channel.url != webView.url || applicationMode || assistantMode ||
            input.firstName.isBlank() || input.lastName.isBlank() || !NativeSignupDetailsContract.validPhone(input.country,input.phone) ||
            !NativeSignupDetailsContract.validEmail(input.email)) return
        nativeSignupDetails = state.copy(busy = true,error = "")
        runCatching {
            val details = JSONObject().put("firstName",input.firstName).put("lastName",input.lastName).put("phone",input.phone).put("country",input.country).put("email",input.email)
            channel.reply.postMessage(JSONObject().put("type","submit").put("nonce",channel.nonce).put("details",details).toString())
        }.onFailure { nativeSignupDetails = state.copy(error = "Connexion indisponible. Réessayez.") }
    }
    private fun submitDetailsOtp(action: String, code: String = "") {
        val state = nativeSignupDetails ?: return
        val otp = state.otp ?: return
        val channel = nativeSignupDetailsChannel ?: return
        if (state.busy || otp.busy || otp.verified || state.nonce != channel.nonce || channel.url != webView.url ||
            applicationMode || assistantMode || action !in setOf("verify","resend") ||
            (action == "verify" && !NativeSignupOtpContract.code(code))) return
        nativeSignupDetails = state.copy(otp = otp.copy(busy = true, message = ""))
        runCatching {
            val payload = JSONObject().put("type",action).put("nonce",channel.nonce)
            if (action == "verify") payload.put("code",code)
            channel.reply.postMessage(payload.toString())
        }.onFailure { nativeSignupDetails = state.copy(otp = otp.copy(message = "Connexion indisponible. Réessayez.")) }
    }
    private fun advanceNativeSignupDetails() {
        val state = nativeSignupDetails ?: return
        if (state.busy || state.otp?.verified != true) return
        if (state.identityEnabled) nativeSignupDetails = state.copy(identity = true,error = "")
        else closeNativeSignupDetails(true)
    }
    private fun submitNativeSignupIdentity(input: NativeSignupIdentityInput) {
        val state = nativeSignupDetails ?: return
        val channel = nativeSignupDetailsChannel ?: return
        if (!state.identity || !state.identityEnabled || state.otp?.verified != true || state.busy ||
            state.nonce != channel.nonce || channel.url != webView.url || applicationMode || assistantMode ||
            !NativeSignupIdentityContract.valid(input)) return
        nativeSignupDetails = state.copy(busy = true,error = "")
        runCatching {
            val payload = JSONObject().put("type","finish").put("nonce",channel.nonce)
                .put("identifier",input.identifier).put("password",input.password).put("confirmation",input.confirmation)
                .put("privacyAccepted",input.privacyAccepted)
            input.photoJpeg?.let { payload.put("photoJpeg", android.util.Base64.encodeToString(it,android.util.Base64.NO_WRAP)) }
            channel.reply.postMessage(payload.toString())
        }.onFailure { nativeSignupDetails = state.copy(error = "Connexion indisponible. Réessayez.") }
    }
    private fun closeNativeSignupDetails(advance: Boolean = false, draft: NativeSignupDetailsInput? = null) {
        val state = nativeSignupDetails ?: return
        if (state.busy || state.otp?.busy == true || (advance && state.otp?.verified != true)) return
        val channel = nativeSignupDetailsChannel
        if (channel == null || channel.nonce != state.nonce || channel.url != webView.url) { clearNativeSignupDetails(); return }
        val payload = JSONObject().put("type",if (advance) "continue" else "cancel").put("nonce",channel.nonce)
        if (!advance && state.otp == null && draft != null && draft.country in NativeSignupDetailsContract.countries) {
            payload.put("details", JSONObject().put("firstName",draft.firstName.take(120)).put("lastName",draft.lastName.take(120))
                .put("phone",draft.phone.filter { it in '0'..'9' }.take(15)).put("country",draft.country).put("email",draft.email.take(254)))
        }
        if (runCatching { channel.reply.postMessage(payload.toString()) }.isFailure) {
            nativeSignupDetails = if (state.otp == null) state.copy(error = "Connexion indisponible. Réessayez.")
                else state.copy(otp = state.otp.copy(message = "Connexion indisponible. Réessayez."))
            return
        }
        clearNativeSignupDetails()
    }
    private fun clearNativeSignupDetails() {
        if (nativeSignupDetails == null) return
        nativeSignupDetails = null; nativeSignupDetailsChannel = null
        if (::root.isInitialized) root.visibility = View.VISIBLE
    }
    private fun installNativeSignupOtpBridge(view: WebView) {
        WebViewCompat.addWebMessageListener(view, "joblyNativeSignupOtp", allowedJoblyOrigins,
            object : WebViewCompat.WebMessageListener {
                override fun onPostMessage(view: WebView, message: WebMessageCompat, sourceOrigin: Uri,
                    isMainFrame: Boolean, replyProxy: JavaScriptReplyProxy) {
                    val origin = baseUri.scheme + "://" + baseUri.authority
                    if (!isMainFrame || !isTrustedJoblyOrigin(sourceOrigin) || applicationMode || assistantMode ||
                        !NativeSignupOtpContract.accepts(view.url.orEmpty(), origin)) return
                    val raw = message.data ?: return
                    if (raw.length > 1024) return
                    val body = runCatching { JSONObject(raw) }.getOrNull() ?: return
                    val nonce = body.optString("nonce")
                    if (!NativeLoginContract.validNonce(nonce)) return
                    if (body.optString("type") == "open") {
                        if (nativeLoginState != null || nativeRecovery != null || nativeActivation != null || nativeSignupOtp != null || nativeSignupDetails != null || nativeJiaWelcome != null) return
                        nativeSignupOtpChannel = NativeLoginChannel(nonce, view.url.orEmpty(), replyProxy)
                        nativeSignupOtp = NativeSignupOtpState(nonce)
                        root.visibility = View.INVISIBLE; alphaOpening = false
                        return
                    }
                    val state = nativeSignupOtp ?: return
                    if (nativeSignupOtpChannel?.nonce != nonce || state.nonce != nonce) return
                    when (body.optString("type")) {
                        "verified" -> if (state.busy) nativeSignupOtp = state.copy(busy = false, verified = true, message = "")
                        "resent" -> if (state.busy) nativeSignupOtp = state.copy(busy = false, message = "Un nouveau code a été demandé.", resetVersion = state.resetVersion + 1)
                        "error" -> if (state.busy) nativeSignupOtp = state.copy(busy = false, message = NativeSignupOtpContract.error(body.optString("message")))
                        "close" -> clearNativeSignupOtp()
                    }
                }
            })
    }
    private fun submitNativeSignupOtp(action: String, code: String = "") {
        val channel = nativeSignupOtpChannel ?: return
        val state = nativeSignupOtp ?: return
        if (state.busy || state.verified || state.nonce != channel.nonce || channel.url != webView.url ||
            applicationMode || assistantMode || action !in setOf("verify", "resend") ||
            (action == "verify" && !NativeSignupOtpContract.code(code))) return
        nativeSignupOtp = state.copy(busy = true, message = "")
        runCatching {
            val payload = JSONObject().put("type", action).put("nonce", channel.nonce)
            if (action == "verify") payload.put("code", code)
            channel.reply.postMessage(payload.toString())
        }.onFailure { nativeSignupOtp = state.copy(message = "Connexion indisponible. Réessayez.") }
    }
    private fun closeNativeSignupOtp(advance: Boolean) {
        val state = nativeSignupOtp ?: return
        val channel = nativeSignupOtpChannel ?: return
        if (state.busy || (advance && !state.verified)) return
        runCatching { channel.reply.postMessage(JSONObject().put("type", if (advance) "continue" else "cancel").put("nonce", channel.nonce).toString()) }
        clearNativeSignupOtp()
    }
    private fun clearNativeSignupOtp() {
        if (nativeSignupOtp == null) return
        nativeSignupOtp = null; nativeSignupOtpChannel = null
        if (::root.isInitialized) root.visibility = View.VISIBLE
    }
    private fun closeNativeActivation() {
        val activation = nativeActivation ?: return
        activation.clear()
        nativeActivation = null
        nativeIdentityReply=null;nativeIdentityUrl=null
        if (::root.isInitialized) root.visibility = View.VISIBLE
    }
    private fun closeNativeRecovery() {
        val recovery = nativeRecovery ?: return
        recovery.clear()
        nativeRecovery = null
        nativeIdentityReply=null;nativeIdentityUrl=null
        if (::root.isInitialized) root.visibility = View.VISIBLE
    }

    private fun closeNativeLogin() {
        if (nativeLoginChannel == null && nativeLoginState == null) return
        nativeLoginChannel = null
        nativeLoginState = null
        if (::root.isInitialized) root.visibility = View.VISIBLE
    }

    private fun syncNativePublicRoute(url: String) {
        nativePublicRoute = if (applicationMode || assistantMode) null
            else NativePublicRoutes.resolve(url, baseUri.scheme + "://" + baseUri.authority)
        if (nativePublicRoute != null) {
            alphaOpening = false
            alphaNavigation.hide()
            alphaNonce = null
        }
    }

    private fun leaveNativePublicPage(back: Boolean = false) {
        // A slow history update for the public page must not reopen it on exit.
        webView.stopLoading()
        nativePublicRoute = null
        if (back && webView.canGoBack()) webView.goBack() else webView.loadUrl(baseUrl)
    }

    /** Only committed system back reaches this callback. Do not switch to web-mode here. */
    private fun returnFromNativeCareer() {
        val channel = nativeJobsChannel ?: return
        val owner = nativeJobsOwner ?: return
        if (channel.url != webView.url) return
        val path = channel.url.removePrefix(baseUrl)
        val matches = if (nativeCareerJourney != null) {
            alphaNavigation.matchesCareerJourneyOwner(owner)
        } else {
            alphaNavigation.matchesCareerProjectionOwner(owner, path)
        }
        if (!matches || alphaNonce == null) return
        val dispatch = alphaNavigation.claimCareerBack() ?: return
        navigateAlphaRoute(dispatch.route, back = true)
        // Re-arm only this request if the bridge does not acknowledge it.
        root.postDelayed({ alphaNavigation.releaseCareerBack(dispatch) }, 1500L)
    }

    private fun navigateAlphaRoute(route: String, back: Boolean = false) {
        if (applicationMode || assistantMode || alphaNonce == null) return
        val state = alphaNavigation.state ?: return
        val uri = Uri.parse(webView.url.orEmpty())
        if (!isTrustedJoblyOrigin(uri) || AlphaRoutes.tab(state.role, route) == null) return
        webView.evaluateJavascript("window.dispatchEvent(new CustomEvent('jobly:alpha-native-navigate',{detail:{route:" + JSONObject.quote(route) + ",nonce:" + JSONObject.quote(alphaNonce) + ",back:" + back + "}}))", null)
    }

    private fun isTrustedJoblyOrigin(uri: Uri): Boolean {
        val origin = uri.scheme + "://" + uri.authority
        return origin in allowedJoblyOrigins
    }

    private fun isJiaAssistantUrl(url: String): Boolean {
        val uri = Uri.parse(url)
        return isTrustedJoblyOrigin(uri) && uri.path?.startsWith("/jia/android-assist") == true
    }

    private fun originOf(value: String?): String? {
        val uri = runCatching { Uri.parse(value?.trim().orEmpty()) }.getOrNull() ?: return null
        if (uri.scheme != "https" || uri.host.isNullOrBlank() || uri.userInfo != null) return null
        return uri.scheme + "://" + uri.authority
    }

    private fun safeHttpsUrl(value: String?): String? {
        val uri = runCatching { Uri.parse(value?.trim().orEmpty()) }.getOrNull() ?: return null
        val host = uri.host?.lowercase().orEmpty()
        if (uri.scheme != "https" || host.isBlank() || uri.userInfo != null) return null
        if (host == "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return null
        if (host.matches(Regex("^\\d{1,3}(?:\\.\\d{1,3}){3}$")) || host.contains(":")) return null
        if (host.startsWith("127.") || host.startsWith("10.") || host.startsWith("192.168.") || host.startsWith("169.254.") || host.startsWith("172.16.") || host.startsWith("172.17.") || host.startsWith("172.18.") || host.startsWith("172.19.") || host.startsWith("172.2") || host.startsWith("172.30.") || host.startsWith("172.31.") || host.startsWith("0.")) return null
        return uri.toString().takeIf { it.length <= 2048 }
    }

    private fun bounded(value: String?, max: Int): String =
        value.orEmpty().replace(Regex("[\\u0000-\\u001F]"), " ").trim().take(max)

    private fun actionButton(label: String, background: Int, foreground: Int, onClick: () -> Unit): Button {
        return Button(this).apply {
            text = label
            isAllCaps = false
            textSize = 11f
            setTextColor(foreground)
            backgroundTintList = ColorStateList.valueOf(background)
            minHeight = dp(40)
            minimumHeight = dp(40)
            minWidth = dp(0)
            minimumWidth = dp(0)
            setPadding(dp(8), 0, dp(8), 0)
            setOnClickListener { onClick() }
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
        outState.putString("jobly.alpha.theme", alphaThemeMode)
        outState.putBoolean(STATE_APPLICATION_MODE, applicationMode)
        outState.putBoolean(STATE_ASSISTANT_MODE, assistantMode)
        outState.putString(STATE_APPLICATION_URL, currentApplicationUrl)
        outState.putString(STATE_APPLICATION_CONTEXT, applicationPayload.toString())
    }

    @Deprecated("Deprecated in Android 13; file picker callback remains supported.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != FILE_CHOOSER_REQUEST) return
        val callback = fileChooserCallback
        val expectedUrl=fileChooserUrl;val restricted=fileChooserRestricted
        fileChooserCallback = null;fileChooserUrl=null;fileChooserRestricted=false
        if (callback == null) return
        if(expectedUrl!=webView.url){callback.onReceiveValue(null);return}
        val results = when {
            resultCode != RESULT_OK -> null
            data?.clipData != null -> Array(data.clipData!!.itemCount) { index -> data.clipData!!.getItemAt(index).uri }
            data?.data != null -> arrayOf(data.data!!)
            else -> null
        }
        callback.onReceiveValue(if(restricted&&results?.let{it.size!=1||it.any{u->u.scheme!="content"}}==true)null else results)
    }

    override fun onDestroy() {
        clearNativeTalent()
        clearNativeJobs()
        if (isChangingConfigurations) alphaNavigation.hide() else alphaNavigation.reset()
        alphaNonce = null
        if (this::webView.isInitialized) {
            cancelDeviceInputs()
            webView.stopLoading()
            webView.webChromeClient = null
            webView.webViewClient = WebViewClient()
            webView.removeAllViews()
            webView.destroy()
        }
        pendingSharedPaymentSms = null
        super.onDestroy()
    }

    companion object {
        private const val FILE_CHOOSER_REQUEST = 4201
        private const val REQUEST_PAYMENT_SMS_PERMISSION = 4202
        private const val REQUEST_BA_LOCATION_PERMISSION = 4203
        private const val MAX_BRIDGE_MESSAGE_LENGTH = 12_000
        private const val MAX_SHARED_PAYMENT_SMS_LENGTH = 5_000
        private const val MAX_ANSWER_FIELDS = 10
        private const val MAX_ANSWER_LENGTH = 500
        private const val STATE_APPLICATION_MODE = "jobly.application.mode"
        private const val STATE_ASSISTANT_MODE = "jobly.assistant.mode"
        private const val STATE_APPLICATION_URL = "jobly.application.url"
        private const val STATE_APPLICATION_CONTEXT = "jobly.application.context"
        private const val CHROME_BUTTON_TAG = "jobly.chrome.button"

        /**
         * Reads only visible labels, field types, required flags and select options.
         * No field value, password, uploaded file, hidden input or OTP value is read.
         */
        private val FORM_METADATA_SCRIPT = """
            (() => {
              const visible = (element) => {
                const rect = element.getBoundingClientRect();
                const style = window.getComputedStyle(element);
                return rect.width > 0 && rect.height > 0 &&
                  style.display !== 'none' && style.visibility !== 'hidden' &&
                  element.getAttribute('aria-hidden') !== 'true';
              };
              const labelFor = (element) => {
                const associated = element.labels
                  ? Array.from(element.labels).map((label) => label.innerText || label.textContent || '').join(' ').trim()
                  : '';
                return associated ||
                  element.getAttribute('aria-label') ||
                  element.getAttribute('placeholder') ||
                  element.getAttribute('name') || '';
              };
              const fields = Array.from(document.querySelectorAll('input, textarea, select'))
                .filter((element) => {
                  if (!visible(element)) return false;
                  const tag = element.tagName.toLowerCase();
                  const type = tag === 'textarea' ? 'textarea' : tag === 'select'
                    ? 'select' : (element.getAttribute('type') || 'text').toLowerCase();
                  const autocomplete = (element.getAttribute('autocomplete') || '').toLowerCase();
                  const identity = [
                    element.getAttribute('name') || '',
                    element.getAttribute('id') || '',
                    element.getAttribute('aria-label') || '',
                    element.getAttribute('placeholder') || '',
                    autocomplete
                  ].join(' ');
                  const sensitiveField = autocomplete === 'one-time-code' ||
                    /(otp|one[-_ ]?time|verification[-_ ]?code|security[-_ ]?code|passcode|password|credit[-_ ]?card|card[-_ ]?number|cvv|cvc|iban|bank|account[-_ ]?number|routing[-_ ]?number|captcha|recaptcha|hcaptcha|consent|terms|agree|accept|legal|privacy)/i.test(identity);
                  const supported = tag === 'textarea' || tag === 'select' ||
                    ['text', 'email', 'tel', 'url', 'search'].includes(type);
                  return supported && !sensitiveField;
                })
                .slice(0, 10)
                .map((element, index) => {
                  const tag = element.tagName.toLowerCase();
                  const type = tag === 'textarea' ? 'textarea' : tag === 'select'
                    ? 'select' : (element.getAttribute('type') || 'text').toLowerCase();
                  const options = tag === 'select'
                    ? Array.from(element.options).map((option) => (option.textContent || '').trim()).filter(Boolean).slice(0, 4)
                    : [];
                  return {
                    index,
                    label: String(labelFor(element)).slice(0, 80),
                    type: String(type).slice(0, 40),
                    required: element.required === true,
                    options
                  };
                })
                .filter((field) => field.label);
              return JSON.stringify({
                url: location.href,
                title: document.title,
                fields
              });
            })()
        """.trimIndent()
    }
}
