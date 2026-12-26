package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.util.UUID

// JSONObject.getInt silently truncates fractions and accepts numeric strings.
// Jobly quotes whole, positive XAF amounts.
private fun JSONObject.positiveXaf(key:String):Int?=when(val raw=opt(key)){
    is Int->raw.takeIf{it>0}
    is Long->raw.takeIf{it in 1L..Int.MAX_VALUE.toLong()}?.toInt()
    else->null
}

internal fun checkedCheckout(result:JSONObject,amount:Int?=null):JSONObject{
    val payment=result.getJSONObject("payment")
    val order=result.getJSONObject("checkout")
    val plan=result.getJSONObject("subscription")
    check(plan.field("productType")=="TALENT" && plan.field("status")=="PENDING")
    check(payment.field("status") in setOf("PENDING","CREATED"))
    check(localId(payment.getString("id"))==order.field("paymentReference"))
    check(payment.field("currency")=="XAF" && order.field("currency")=="XAF")
    val price=checkNotNull(order.positiveXaf("amount"))
    check(payment.positiveXaf("amount")==price && (amount==null || amount==price))
    if(payment.has("subscriptionId"))check(payment.field("subscriptionId").isNotBlank() &&
        payment.field("subscriptionId")==plan.field("id"))
    if(payment.has("smsMerchantAccount"))check(payment.field("smsMerchantAccount")==order.field("merchantAccount"))
    if(payment.has("payerPhone"))check(payment.field("payerPhone")==order.field("payerPhone"))
    check(order.field("provider") in setOf("SMS_MTN","SMS_ORANGE") && payment.field("provider")==order.field("provider"))
    check(order.field("paymentCode").isNotBlank() && order.field("merchantAccount").isNotBlank())
    return order
}

// An active entitlement may still be the old plan. Match the operator
// receipt and the independently reloaded subscription to the same order.
internal fun talentPaymentConfirmed(pending:JSONObject,reply:JSONObject,fresh:JSONObject?):Boolean{
    val order=runCatching{checkedCheckout(pending)}.getOrNull()?:return false
    val request=pending.getJSONObject("subscription")
    val expected=request.field("requestedPlan")
    val id=request.field("id")
    if(id.isBlank() || expected !in setOf("START","PREMIUM","PRO"))return false
    val payment=reply.optJSONObject("payment")?:return false
    val active=fresh?.optJSONObject("subscription")?:return false
    return reply.opt("accepted")==true && reply.opt("matched")==true &&
        payment.field("id")==order.field("paymentReference") && payment.field("status")=="SUCCESSFUL" &&
        payment.field("subscriptionId")==id && payment.field("currency")=="XAF" &&
        payment.positiveXaf("amount")==order.positiveXaf("amount") &&
        payment.field("provider")==order.field("provider") &&
        payment.field("smsMerchantAccount")==order.field("merchantAccount") &&
        (order.field("payerPhone").isBlank() || payment.field("payerPhone")==order.field("payerPhone")) &&
        active.field("id")==id && active.field("productType")=="TALENT" &&
        active.field("status")=="ACTIVE" && active.field("plan")==expected &&
        (!active.has("planCode") || active.field("planCode")==expected)
}

@Composable internal fun TalentRenewal(session:JoblySession,t:DeskLanguage,expired:()->Unit){
    if(session.role!="talent" || session.institutionOnly)return
    var data by remember(session){mutableStateOf<JSONObject?>(null)}
    var busy by remember{mutableStateOf(false)}
    var notice by remember{mutableStateOf("")}
    val scope=rememberCoroutineScope()
    val focus=androidx.compose.ui.platform.LocalFocusManager.current
    fun act(block:suspend ()->Unit){
        if(busy)return
        focus.clearFocus(force=true)
        busy=true
        notice=""
        scope.launch{
            try{block()}
            catch(e:CancellationException){throw e}
            catch(e:Exception){
                if(e is JoblyFailure && e.status==401)expired()
                else{
                    data=null
                    notice=t("Statut non confirmé. Rechargez avant toute nouvelle opération.","Unconfirmed. Reload before another action.")+" "+t.error(e)
                }
            }finally{busy=false}
        }
    }
    suspend fun refresh(){
        val reply=session.call("/subscription?productType=TALENT")
        check(reply.getJSONObject("subscription").field("productType")=="TALENT")
        data=reply
    }
    Button(onClick={act{refresh()}},enabled=!busy){
        Text(if(data==null)t("Renouveler ou suivre mon paiement","Renew or track my payment") else t("Recharger mon abonnement","Reload subscription"))
    }
    if(busy)LinearProgressIndicator()
    if(notice.isNotEmpty())Text(notice)
    val current=data?:return
    val sub=current.getJSONObject("subscription")
    Text(listOf(sub.field("plan"),statusLabel(sub.field("status"),t),deskLocalDate(sub.field("currentPeriodEnd"),t,showTime=false)).filter{it.isNotEmpty()}.joinToString(" · "))
    if(sub.field("status")=="PENDING"){
        val order=runCatching{checkedCheckout(current)}.getOrNull()
        if(order==null){
            Text(t("Commande en attente. Ne payez pas sans coordonnées vérifiées.","Order pending. Do not pay without verified details."))
            return
        }
        val id=order.field("paymentReference")
        val requested=sub.field("requestedPlan")
        if(requested.isNotBlank())Text(t("Formule demandée","Requested plan")+" · "+requested)
        Text(t("Montant exact","Exact amount")+" · "+order.field("amount")+" XAF")
        Text(order.field("providerLabel")+" · "+order.field("merchantAccount"))
        SelectionContainer{Text(t("Code de paiement","Payment code")+" · "+order.field("paymentCode"))}
        SelectionContainer{Text(t("Référence Jobly","Jobly reference")+" · "+id)}
        Text(t("Validez sur le téléphone de paiement. Ne saisissez jamais votre PIN ici.","Approve on the payment phone. Never enter your PIN here."))
        var reference by remember(id){mutableStateOf("")}
        OutlinedTextField(reference,{reference=it.take(80)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!busy,singleLine=true,
            label={Text(t("Référence opérateur facultative","Optional operator reference"))})
        Button(enabled=!busy,onClick={act{
            val payload=JSONObject()
            if(reference.isNotBlank())payload.put("transactionId",reference.trim())
            val reply=session.call("/payments/"+localId(id)+"/verify","POST",payload)
            refresh()
            notice=if(talentPaymentConfirmed(current,reply,data))
                t("Paiement confirmé. Actualisez les droits.","Payment confirmed. Refresh entitlements.")
            else t("Vérification demandée. Ne payez pas à nouveau. Si vous avez été débité, contactez l’assistance avec la référence Jobly.",
                "Verification requested. Do not pay again. If you were charged, contact support with the Jobly reference.")+" "+id
        }}){Text(t("Vérifier le paiement","Check payment"))}
        return
    }
    var promo by remember(current){mutableStateOf("")}
    OutlinedTextField(promo,{promo=it.take(48)},Modifier.fillMaxWidth().keepFieldVisible(),enabled=!busy,singleLine=true,
        label={Text(t("Code promotionnel","Promotion code"))})
    ConfirmAction(t,t("Utiliser le code","Redeem code"),promo.trim(),busy||promo.isBlank()){
        act{
            val response=session.call("/promo/redeem","POST",JSONObject().put("productType","TALENT").put("code",promo.trim()))
            check(response.getBoolean("activated") && response.field("productType")=="TALENT")
            refresh()
            notice=t("Code accepté. Actualisez les droits.","Code accepted. Refresh entitlements.")
        }
    }
    val available=current.optJSONArray("paymentProviders")
    val providers=mapOf("SMS_MTN" to "MTN MoMo","SMS_ORANGE" to "Orange Money").filterKeys { key ->
        // Older servers enforce availability on POST. An explicit empty or
        // invalid list must never show a payment form.
        !current.has("paymentProviders") || (available!=null && (0 until available.length()).any{available.opt(it)==key})
    }
    if(providers.isEmpty()){
        Text(t("Mobile Money indisponible pour le moment. Aucune commande ne sera créée. Vous pouvez toujours utiliser un code promotionnel.",
            "Mobile Money is currently unavailable. No order will be created. You can still redeem a promo code."))
        return
    }
    val options=current.optJSONArray("options")?:return
    var selected by remember(current){mutableStateOf("")}
    var annual by remember(current){mutableStateOf(false)}
    var provider by remember(current){mutableStateOf("")}
    var phone by remember(current){mutableStateOf("")}
    FilterChip(annual,{annual=!annual},{Text(t("Facturation annuelle","Annual billing"))},enabled=!busy)
    val period=if(annual)"annual" else "monthly"
    val interval=if(annual)"ANNUAL" else "MONTHLY"
    val plans=(0 until options.length()).mapNotNull{options.optJSONObject(it)}.filter{
        it.field("currency")=="XAF" && it.field("code") in setOf("START","PREMIUM","PRO") && it.positiveXaf(period)!=null
    }
    for(option in plans){
        val name=option.field("code")
        FilterChip(selected==name,{selected=name},{Text(name+" · "+option.field(period)+" XAF")},enabled=!busy)
    }
    val amount=plans.firstOrNull{it.field("code")==selected}?.getInt(period)?:return
    providers.forEach{(code,label)->FilterChip(provider==code,{provider=code},{Text(label)},enabled=!busy)}
    OutlinedTextField(phone,{phone=it.take(22)},Modifier.fillMaxWidth().keepFieldVisible(),singleLine=true,enabled=!busy,
        keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Phone),label={Text(t("Numéro du payeur","Payer phone number"))})
    val normalized=phone.replace(" ","").replace("-","")
    val enabled=provider in providers && normalized.matches(Regex("([+]?237)?[0-9]{9}"))
    val token=remember(current,selected,interval,normalized,provider,amount){UUID.randomUUID().toString()}
    val summary=selected+" · "+(if(annual)t("Un an","One year") else t("Un mois","One month"))+
        " · "+amount+" XAF · "+providers[provider].orEmpty()+" · "+normalized
    ConfirmAction(t,t("Préparer le paiement","Prepare payment"),summary,!enabled||busy){
        val body=JSONObject().put("requestId",token).put("plan",selected).put("interval",interval)
            .put("phone",normalized).put("provider",provider).put("productType","TALENT").put("quotedXaf",amount)
        act{
            val result=session.call("/subscription","POST",body)
            check(checkedCheckout(result,amount).field("provider")==body.field("provider"))
            check(result.getJSONObject("subscription").field("requestedPlan")==body.field("plan"))
            data=result
        }
    }
}
