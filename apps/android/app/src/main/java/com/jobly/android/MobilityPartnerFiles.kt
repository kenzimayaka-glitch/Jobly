package com.jobly.android

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.*
import org.json.JSONObject
import java.io.ByteArrayOutputStream

internal fun evidencePath(id:String,slot:Int?=null):String{
    require(slot==null || slot in 1..3)
    return "/mobility/partner/evidence?assignment="+localId(id)+(if(slot==null)"" else "&slot="+slot)
}

private fun reducedImage(bytes:ByteArray):Bitmap{
    val options=BitmapFactory.Options().apply{inJustDecodeBounds=true}
    BitmapFactory.decodeByteArray(bytes,0,bytes.size,options)
    require(options.outWidth in 1..16000 && options.outHeight in 1..16000)
    options.inJustDecodeBounds=false
    options.inSampleSize=1
    while(maxOf(options.outWidth,options.outHeight)/options.inSampleSize>1800)options.inSampleSize*=2
    return requireNotNull(BitmapFactory.decodeByteArray(bytes,0,bytes.size,options))
}

@Composable internal fun AssignmentFiles(session:JoblySession,t:DeskLanguage,id:String,state:String,expired:()->Unit){
    if(state !in setOf("ACCEPTED","IN_PROGRESS","COMPLETED"))return
    val context=LocalContext.current
    val scope=rememberCoroutineScope()
    var busy by remember{mutableStateOf(false)}
    var status by remember{mutableStateOf("")}
    var slots by remember{mutableStateOf<Set<Int>?>(null)}
    var preview by remember{mutableStateOf<Bitmap?>(null)}
    var upload by remember{mutableStateOf<String?>(null)}
    var selected by remember{mutableIntStateOf(0)}
    fun run(action:suspend ()->Unit){
        if(busy)return
        busy=true
        status=""
        scope.launch{
            try{
                check(session.role=="partner")
                action()
            }catch(e:CancellationException){throw e}
            catch(e:Exception){
                if(e is JoblyFailure && e.status==401)expired()
                else status=t("Pièce indisponible. Rechargez le dossier.","File unavailable. Reload the folder.")
            }finally{busy=false}
        }
    }
    val picker=rememberLauncherForActivityResult(ActivityResultContracts.GetContent()){uri->
        if(uri!=null && uri.scheme=="content")run{
            val pair=withContext(Dispatchers.IO){
                val bytes=ByteArrayOutputStream()
                requireNotNull(context.contentResolver.openInputStream(uri)).use{input->
                    val buffer=ByteArray(8192)
                    while(true){
                        val n=input.read(buffer)
                        if(n<0)break
                        require(n>0 && bytes.size()+n<=10485760)
                        bytes.write(buffer,0,n)
                    }
                }
                val bitmap=reducedImage(bytes.toByteArray())
                bytes.reset()
                check(bitmap.compress(Bitmap.CompressFormat.JPEG,80,bytes))
                require(bytes.size()<=1048576)
                bitmap to Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP)
            }
            preview=pair.first
            upload=pair.second
        }
    }
    OutlinedButton(enabled=!busy,onClick={
        preview=null;upload=null;slots=null
        run{
            val data=session.call(evidencePath(id))
            check(data.field("assignment")==id)
            val list=data.getJSONArray("slots")
            slots=(0 until list.length()).map{list.getInt(it)}.toSet()
        }
    }){Text(t("Mes justificatifs privés","My private evidence"))}
    if(busy)LinearProgressIndicator()
    if(status.isNotBlank())Text(status)
    val existing=slots?:return
    if(existing.isEmpty())Text(t("Aucune pièce déposée.","No files uploaded."))
    for(slot in existing.sorted()){
        OutlinedButton(enabled=!busy,onClick={
            preview=null;upload=null
            run{
                val data=session.call(evidencePath(id,slot))
                check(data.field("assignment")==id && data.getInt("slot")==slot)
                preview=withContext(Dispatchers.Default){reducedImage(Base64.decode(data.getString("jpeg"),Base64.NO_WRAP))}
                selected=slot
            }
        }){Text(t("Voir la pièce ","View file ")+slot)}
    }
    val free=(1..3).firstOrNull{it !in existing}
    if(free!=null && state!="COMPLETED")OutlinedButton(enabled=!busy,onClick={
        preview=null;upload=null;selected=free
        try{picker.launch("image/*")}catch(e:Exception){status=t("Sélection indisponible.","Picker unavailable.")}
    }){Text(t("Ajouter une image","Add image"))}
    val image=preview?:return
    Image(image.asImageBitmap(),t("Justificatif privé","Private evidence"),Modifier.fillMaxWidth())
    if(state!="COMPLETED"){
        val encoded=upload
        val slot=selected
        val label=if(encoded==null)t("Retirer cette pièce","Remove file") else t("Déposer cette image","Upload image")
        ConfirmAction(t,label,t("Dossier privé du prestataire. Ne déposez aucune pièce d’identité.","Private provider folder. Do not upload identification documents."),busy){
            run{
                val data=if(encoded==null)session.call(evidencePath(id,slot),"DELETE")
                    else session.call(evidencePath(id,slot),"POST",JSONObject().put("jpeg",encoded))
                check(data.field("assignment")==id && data.getInt("slot")==slot && data.getBoolean(if(encoded==null)"removed" else "stored"))
                slots=if(encoded==null)existing-slot else existing+slot
                preview=null;upload=null
            }
        }
    }
    TextButton(enabled=!busy,onClick={preview=null;upload=null}){Text(t("Fermer","Close"))}
}

internal fun housingNumber(value:String,limit:Int):Any{
    if(value.isBlank())return JSONObject.NULL
    val n=value.toBigDecimal().intValueExact()
    require(n in 0..limit)
    return n
}

@Composable internal fun HousingEditor(t:DeskLanguage,row:JSONObject,busy:Boolean,save:(JSONObject)->Unit){
    if(row.field("currency")!="XAF" || row.field("status") !in setOf("ACTIVE","PAUSED"))return
    var editing by remember(row){mutableStateOf(false)}
    OutlinedButton(enabled=!busy,onClick={editing=!editing}){Text(if(editing)t("Annuler","Cancel") else t("Modifier le logement","Edit housing"))}
    if(!editing)return
    var title by remember(row){mutableStateOf(row.field("title"))}
    var city by remember(row){mutableStateOf(row.field("city"))}
    var description by remember(row){mutableStateOf(row.field("description"))}
    var price by remember(row){mutableStateOf(row.field("priceAmount"))}
    var places by remember(row){mutableStateOf(row.field("serviceCapacity"))}
    var active by remember(row){mutableStateOf(row.field("status")=="ACTIVE")}
    OutlinedTextField(title,{title=it.take(100)},enabled=!busy,label={Text(t("Titre","Title"))})
    OutlinedTextField(city,{city=it.take(80)},enabled=!busy,label={Text(t("Ville","City"))})
    OutlinedTextField(description,{description=it.take(2000)},enabled=!busy,label={Text("Description")})
    OutlinedTextField(price,{price=it.filter(Char::isDigit).take(9)},enabled=!busy,label={Text(t("Prix XAF","Price XAF"))})
    OutlinedTextField(places,{places=it.filter(Char::isDigit).take(6)},enabled=!busy,label={Text(t("Places","Capacity"))})
    FilterChip(active,{active=!active},{Text(if(active)t("Disponible","Available")else t("Indisponible","Unavailable"))},enabled=!busy)
    val payload=runCatching{
        require(title.isNotBlank() && city.isNotBlank() && row.field("updatedAt").isNotBlank())
        JSONObject().put("id",localId(row.field("id"))).put("updatedAt",row.field("updatedAt"))
            .put("title",title.trim()).put("city",city.trim()).put("description",description.trim())
            .put("priceAmount",housingNumber(price,999999999)).put("serviceCapacity",housingNumber(places,999999))
            .put("status",if(active)"ACTIVE" else "PAUSED")
    }.getOrNull()
    Button(enabled=!busy && payload!=null,onClick={payload?.let(save)}){Text(t("Enregistrer le logement","Save housing"))}
}
