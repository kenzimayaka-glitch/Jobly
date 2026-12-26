package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.nio.ByteBuffer
import java.security.MessageDigest
import java.util.UUID

internal data class MobilityDraft(val from:String,val to:String,val housing:String){
    init{
        require(from in towns && to in towns && from!=to)
        require(housing in listOf("CHAMBRE","STUDIO","APPART"))
    }
    // Identical bytes and RFC variant to components/native-mobility-submission.ts.
    fun requestId(owner:String,applicationId:String):String{
        val parts=listOf("jobly-mobility-submission-v1",localId(owner),localId(applicationId),from,to,housing)
        val bytes=MessageDigest.getInstance("SHA-256").digest(JSONArray(parts).toString().toByteArray(Charsets.UTF_8))
        bytes[6]=((bytes[6].toInt() and 15) or 64).toByte()
        bytes[8]=((bytes[8].toInt() and 63) or 128).toByte()
        val buffer=ByteBuffer.wrap(bytes)
        return UUID(buffer.long,buffer.long).toString()
    }
    fun confirms(data:JSONObject,requestId:String,applicationId:String):Boolean{
        val request=data.optJSONObject("request")?:return false
        val costs=data.optJSONArray("costs")?:return false
        val categories=(0 until costs.length()).map{costs.optJSONObject(it)?.field("category")}
        return request.field("id")==requestId && request.field("applicationId")==applicationId &&
            request.field("departCity")==towns[from] && request.field("arriveeCity")==towns[to] &&
            request.field("housingType")==housing && request.field("salarySource")=="RECRUITER_OFFER" &&
            categories.containsAll(listOf("TRANSPORT","HOUSING","INSTALLATION")) &&
            !data.optJSONObject("decision")?.field("id").isNullOrBlank()
    }
}

internal suspend fun JoblySession.submitMobility(applicationId:String,draft:MobilityDraft):String{
    require(role=="talent" && !institutionOnly)
    val id=draft.requestId(owner,applicationId)
    suspend fun existing():Boolean{
        val reply=try{call("/mobility/request?requestId="+id)}
            catch(e:JoblyFailure){if(e.status==404)return false else throw e}
        check(draft.confirms(reply,id,applicationId))
        return true
    }
    if(existing())return id
    val accepted=call(Desk.REQUEST.api).getJSONObject("application")
    check(accepted.field("id")==applicationId && accepted.field("recruiterJobId").isNotEmpty())
    val body=JSONObject().put("requestId",id).put("applicationId",applicationId)
        .put("departKey",draft.from).put("arriveeKey",draft.to).put("typeLocal",draft.housing)
    try{
        val result=call("/mobility/request","POST",body)
        check(result.getJSONObject("request").field("id")==id)
    }catch(e:JoblyFailure){if(e.status!=409 && e.status<500)throw e}
    catch(_:java.io.IOException){ /* A lost acknowledgment only permits a read. */ }
    check(existing())
    return id
}

internal fun eligibleMobilityRequest(data:JSONObject):Boolean{
    val r=data.optJSONObject("request")?:return false
    return r.field("id").isNotEmpty() && r.field("eligibilityStatus")=="ELIGIBLE" &&
        r.optDouble("eligibilityThresholdPercent")==50.0 && r.opt("recruiterGuaranteed")==true &&
        r.field("recruiterGuaranteeId").isNotEmpty()
}

private fun JSONObject.alreadyApplied(programId:String):Boolean =
    rows("programApplications").any{it.field("programId")==programId}

internal suspend fun JoblySession.applyMobility(programId:String,requestId:String):String{
    require(role=="talent" && !institutionOnly)
    val current=readDesk(Desk.STATUS)
    check(eligibleMobilityRequest(current) && current.getJSONObject("request").field("id")==localId(requestId))
    check(!current.alreadyApplied(localId(programId)))
    val response=call("/mobility/program-applications","POST",JSONObject()
        .put("programId",programId).put("requestId",requestId)).getJSONObject("application")
    check(response.field("programId")==programId && response.field("mobilityRequestId")==requestId)
    check(response.field("status")=="PENDING")
    return localId(response.getString("id"))
}

@Composable internal fun MobilityApplication(session:JoblySession,t:DeskLanguage,program:JSONObject,open:(Desk)->Unit,expired:()->Unit){
    if(session.role!="talent" || session.institutionOnly)return
    val programId=program.field("id")
    if(programId.isBlank())return
    var current by remember(program){mutableStateOf<JSONObject?>(null)}
    var loading by remember(program){mutableStateOf(true)}
    var failure by remember(program){mutableStateOf("")}
    var refresh by remember(program){mutableIntStateOf(0)}
    var confirm by remember(program){mutableStateOf(false)}
    var receipt by remember(program){mutableStateOf("")}
    val scope=rememberCoroutineScope()
    LaunchedEffect(program,refresh){
        loading=true
        current=null
        failure=""
        try{
            val data=session.readDesk(Desk.STATUS)
            if(!data.optBoolean("empty")){data.getJSONObject("request");data.rows("programApplications")}
            current=data
        }catch(e:CancellationException){throw e}
        catch(e:Exception){if(e is JoblyFailure && e.status==401)expired() else failure=t.error(e)}
        finally{loading=false}
    }
    val data=current
    if(loading)LinearProgressIndicator(Modifier.fillMaxWidth())
    else if(failure.isNotBlank()){
        Text(failure,color=MaterialTheme.colorScheme.error)
        OutlinedButton(onClick={refresh++}){Text(t("Relire le dossier","Check request"))}
    }else if(receipt.isNotBlank()){
        Text(t("Candidature déposée, en attente de décision.","Application submitted, awaiting a decision.")+" · "+receipt)
    }else if(data!=null){
        val request=data.optJSONObject("request")
        if(request==null){
            Text(t("Déposez d’abord votre demande de mobilité.","Submit your mobility request first."))
            Button(onClick={open(Desk.REQUEST)}){Text(t.name(Desk.REQUEST))}
        }else{
            Text(request.field("departCity")+" → "+request.field("arriveeCity"))
            when{
                data.alreadyApplied(programId)->Text(t("Vous avez déjà postulé à ce programme.","You already applied to this program."))
                !eligibleMobilityRequest(data)->Text(t("Ce programme exige une demande éligible au seuil de 50 % et une garantie du recruteur.","Eligibility at the 50% threshold and a recruiter guarantee are required."))
                else->Button(onClick={confirm=true},modifier=Modifier.testTag("mobility-program-apply")){Text(t("Postuler au programme","Apply to program"))}
            }
            if(confirm)AlertDialog(onDismissRequest={confirm=false},
                title={Text(program.field("name"))},text={Text(t("Transmettre votre dossier à ce programme ?","Submit your request to this program?"))},
                dismissButton={TextButton(onClick={confirm=false}){Text(t("Annuler","Cancel"))}},
                confirmButton={Button(onClick={
                    if(!loading && confirm){
                        confirm=false
                        loading=true
                        scope.launch{
                            try{receipt=session.applyMobility(programId,request.field("id"))}
                            catch(e:CancellationException){throw e}
                            catch(e:Exception){
                                if(e is JoblyFailure && e.status==401)expired()
                                else failure=t("Dépôt non confirmé. Relisez le dossier avant de réessayer.","Submission unconfirmed. Check the request before retrying.")
                            }finally{loading=false}
                        }
                    }
                }){Text(t("Confirmer","Confirm"))}})
        }
    }
    OutlinedButton(enabled=!loading,onClick={open(Desk.STATUS)}){Text(t.name(Desk.STATUS))}
}

@Composable internal fun MobilityFunding(data:JSONObject,t:DeskLanguage,open:(Desk)->Unit){
    val request=data.optJSONObject("request")?:return
    val route=listOf(request.field("departCity"),request.field("arriveeCity"))
    if(route.all{it.isNotBlank()})Text(route.joinToString(" → "),style=MaterialTheme.typography.titleMedium)
    val guarantee=when(request.opt("recruiterGuaranteed")){
        true->t("acceptée","accepted")
        false->t("en attente","pending")
        else->"—"
    }
    Text(t("Garantie du recruteur","Recruiter guarantee")+" · "+guarantee)
    fun amount(row:JSONObject,k:String):String{
        val value=row.field(k)
        val currency=row.field("currency")
        return if(value.toBigDecimalOrNull()==null || currency.isBlank())"—" else value+" "+currency
    }
    for(key in listOf("programApplications","allocations","repaymentPlans")){
        val rows=data.optJSONArray(key)?:continue
        for(i in 0 until rows.length()){
            val r=rows.optJSONObject(i)?:continue
            HorizontalDivider()
            when(key){
                "programApplications"->{
                    val p=r.optJSONObject("MobilityProgram")?:r.optJSONArray("MobilityProgram")?.optJSONObject(0)
                    Text(p?.field("name").orEmpty().ifBlank{r.field("programId")}+" · "+r.field("status"))
                    if(r.field("decisionReason").isNotBlank())Text(r.field("decisionReason"))
                }
                "allocations"->Text(t("Financement","Funding")+" · "+amount(r,"approvedAmount")+" · "+r.field("status"))
                else->{
                    Text(t("Remboursé","Repaid")+" · "+amount(r,"paidAmount")+" / "+amount(r,"totalAmount"))
                    Text(t("Échéances","Installments")+" · "+r.field("installmentCount")+" · "+deskLocalDate(r.field("startAt"),t,showTime=false))
                }
            }
        }
    }
    OutlinedButton(onClick={open(Desk.PROGRAMS)}){Text(t.name(Desk.PROGRAMS))}
    OutlinedButton(onClick={open(Desk.PASS)}){Text(t.name(Desk.PASS))}
}

internal val providerPages=setOf(Desk.DEMAND,Desk.FOLDERS,Desk.FUND,Desk.HOUSING,Desk.TRIPS,Desk.CHECKS,Desk.STATS)
internal fun providerTargets(profile:JSONObject):List<Desk>{
    val p=profile.optJSONObject("provider")?:return emptyList()
    if(p.field("status")!="ACTIVE" || p.field("kycStatus")!="VERIFIED")return emptyList()
    return when(p.field("providerType")){
        "HOUSING"->listOf(Desk.DEMAND,Desk.HOUSING,Desk.STATS)
        "FINANCE"->listOf(Desk.FOLDERS,Desk.FUND,Desk.STATS)
        "TRANSPORT"->listOf(Desk.TRIPS,Desk.CHECKS,Desk.STATS)
        else->emptyList()
    }
}

internal fun mobilityPass(data:JSONObject):Pair<String,Int>?{
    val pass=data.optJSONObject("pass")?:return null
    val uses=pass.opt("passUsages") as? Number?:return null
    val code=pass.field("passCode")
    if(!Regex("JOBLY-MOB-[a-f0-9]{32}").matches(code) || uses.toDouble()!=uses.toInt().toDouble() || uses.toInt()<1)return null
    return code to uses.toInt()
}
