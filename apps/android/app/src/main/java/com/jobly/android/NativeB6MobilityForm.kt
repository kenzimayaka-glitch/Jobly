package com.jobly.android

import android.net.Uri
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection

internal object NativeB6MobilityFormContract {
    val housing=setOf("CHAMBRE","STUDIO","APPART")
    fun point(row:NativeB6Row):Pair<Double,Double>?=runCatching{val o=JSONObject(row.detail);require(o.keys().asSequence().toSet()==setOf("lat","lng"));val lat=o.get("lat");val lng=o.get("lng");require(lat is Number&&lng is Number&&lat.toDouble().isFinite()&&lng.toDouble().isFinite()&&lat.toDouble() in -90.0..90.0&&lng.toDouble() in -180.0..180.0);lat.toDouble() to lng.toDouble()}.getOrNull()
    fun valid(data:NativeB6Catalog,value:String):Boolean=runCatching{
        require(data.route=="/bons-plans/mobility/talent/request"&&data.allowed&&data.rows.count{it.category=="OFFER"}==1&&value.length<=500)
        val o=JSONObject(value);require(o.keys().asSequence().toSet()==setOf("depart","arrivee","housing"))
        val cities=data.rows.filter{it.category=="CITY"}.map{it.id}
        o.getString("depart") in cities&&o.getString("arrivee") in cities&&o.getString("housing") in housing
    }.getOrDefault(false)
    val metricKeys=listOf("distanceKm","transportCost","housingCost","movingCost","total","monthly","mobilityFit")
    fun parseEstimate(body:String):Map<String,Long>?=runCatching{
        val o=JSONObject(body)
        metricKeys.associateWith{k->val n=o.get(k);require(n is Number&&n.toDouble().isFinite()&&n.toDouble()==n.toLong().toDouble()&&n.toLong()>=0);n.toLong()}
    }.getOrNull()
    suspend fun estimate(depart:String,arrivee:String,housing:String,salary:Long):Map<String,Long>?=withContext(Dispatchers.IO){
        val base=Uri.parse(BuildConfig.JOBLY_BASE_URL.trimEnd('/'))
        if(base.scheme!="https"||base.host.isNullOrBlank()||base.userInfo!=null||base.encodedQuery!=null||base.encodedFragment!=null||salary !in 0L..9007199254740991L)return@withContext null
        val endpoint=base.buildUpon().appendPath("api").appendPath("mobility").appendPath("estimate").appendQueryParameter("depart",depart).appendQueryParameter("arrivee",arrivee).appendQueryParameter("type",housing).appendQueryParameter("salary",salary.toString()).build()
        val conn=runCatching{URL(endpoint.toString()).openConnection() as HttpsURLConnection}.getOrNull()?:return@withContext null
        try{
            conn.instanceFollowRedirects=false;conn.useCaches=false;conn.connectTimeout=8000;conn.readTimeout=8000;conn.requestMethod="GET"
            conn.setRequestProperty("Cache-Control","no-store");conn.setRequestProperty("Accept","application/json")
            if(conn.responseCode!=200)return@withContext null
            val body=conn.inputStream.use{stream->val out=java.io.ByteArrayOutputStream();val buffer=ByteArray(1024);while(true){val count=stream.read(buffer);if(count<0)break;if(out.size()+count>8192)return@withContext null;out.write(buffer,0,count)};out.toString("UTF-8")}
            parseEstimate(body)
        }catch(_:Exception){null}finally{conn.disconnect()}
    }
}
@Composable internal fun NativeB6MobilityForm(data:NativeB6Catalog,lang:String,onAction:(String,String)->Unit){
    val en=lang=="en";fun l(fr:String,english:String)=if(en)english else fr
    val isRequest=data.route.endsWith("/talent/request")
    val cities=data.rows.filter{it.category=="CITY"}
    var depart by remember(data){mutableStateOf(cities.firstOrNull{it.id=="YAOUNDE"}?.id.orEmpty())}
    var arrivee by remember(data){mutableStateOf(cities.firstOrNull{it.title.equals(data.rows.firstOrNull{r->r.category=="OFFER"}?.detail,true)}?.id?:cities.firstOrNull{it.id=="DOUALA"}?.id.orEmpty())}
    var housing by remember(data){mutableStateOf("CHAMBRE")}
    var salary by remember(data){mutableStateOf("500000")}
    var calculate by remember(data){mutableIntStateOf(0)}
    var result by remember(data){mutableStateOf<Map<String,Long>?>(null)}
    var busy by remember(data){mutableStateOf(false)}
    var failed by remember(data){mutableStateOf(false)}
    var confirm by remember(data,depart,arrivee,housing){mutableStateOf(false)}
    val salaryValue=salary.toLongOrNull()
    LaunchedEffect(depart,arrivee,housing,salary,calculate){
        result=null;failed=false;busy=false
        if(!isRequest&&calculate>0&&salaryValue!=null&&salaryValue in 0L..9007199254740991L&&cities.any{it.id==depart}&&cities.any{it.id==arrivee}){
            busy=true
            val loaded=NativeB6MobilityFormContract.estimate(depart,arrivee,housing,salaryValue)
            result=loaded;failed=loaded==null;busy=false
        }
    }
    if(isRequest&&!data.allowed){Text(l("Aucune offre admissible pour le moment.","No eligible offer at present."));return}
    Text(l("Départ","Departure"));cities.forEach{city->FilterChip(selected=depart==city.id,onClick={depart=city.id},label={Text(city.title)})}
    Text(l("Destination","Destination"));cities.forEach{city->FilterChip(selected=arrivee==city.id,onClick={arrivee=city.id},label={Text(city.title)})}
    Text(l("Logement","Housing"));NativeB6MobilityFormContract.housing.sorted().forEach{kind->FilterChip(selected=housing==kind,onClick={housing=kind},label={Text(when(kind){"CHAMBRE"->l("Chambre","Room");"STUDIO"->"Studio";else->l("Appartement","Apartment")})})}
    val from=cities.firstOrNull{it.id==depart};val to=cities.firstOrNull{it.id==arrivee}
    if(from!=null&&to!=null)NativeMobilityRouteDiagram(from,to,lang)
    if(isRequest){
        val value=JSONObject().put("depart",depart).put("arrivee",arrivee).put("housing",housing).toString()
        Text(l("Le salaire provient uniquement de l’offre acceptée. La convention employeur et les conditions d’éligibilité sont vérifiées par JOBLY.","Salary comes only from the accepted offer. JOBLY verifies the employer agreement and eligibility."))
        if(confirm){
            Text(l("Confirmez l’ouverture du dossier pour ces villes et ce logement. Aucun financement n’est approuvé à cette étape.","Confirm opening the request for these cities and housing. No funding is approved at this stage."))
            Button(onClick={confirm=false;onAction("mobilitySubmit",value)},enabled=NativeB6MobilityFormContract.valid(data,value),modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Confirmer ma demande","Confirm request"))}
            TextButton(onClick={confirm=false}){Text(l("Annuler","Cancel"))}
        }else{
            Button(onClick={confirm=true},enabled=NativeB6MobilityFormContract.valid(data,value),modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(l("Ouvrir mon dossier","Open request"))}
        }
        OutlinedButton(onClick={onAction("mobilityDraft",value)},enabled=NativeB6MobilityFormContract.valid(data,value)){Text(l("Vérifier la carte détaillée","Review detailed map"))}
    }else{
        OutlinedTextField(value=salary,onValueChange={salary=it.filter(Char::isDigit).take(16)},label={Text(l("Salaire mensuel indicatif (FCFA)","Indicative monthly salary (XAF)"))},keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Number),modifier=Modifier.fillMaxWidth())
        Button(onClick={calculate++},enabled=!busy&&salaryValue!=null&&salaryValue in 0L..9007199254740991L){Text(l("Calculer","Calculate"))}
        if(busy)CircularProgressIndicator()
        if(failed)Text(l("Estimation indisponible. Vérifiez votre connexion.","Estimate unavailable. Check your connection."))
        result?.let{r->listOf("distanceKm" to l("Distance (km)","Distance (km)"),"transportCost" to l("Transport (FCFA)","Transport (XAF)"),"housingCost" to l("Logement mensuel (FCFA)","Monthly housing (XAF)"),"movingCost" to l("Installation (FCFA)","Moving (XAF)"),"total" to l("Budget initial (FCFA)","Initial budget (XAF)"),"monthly" to l("Mensualité indicative (FCFA)","Indicative installment (XAF)"),"mobilityFit" to "Mobility Fit (%)").forEach{(key,label)->Text(label+" : "+r.getValue(key))}}
        Text(l("Simulation uniquement. Aucun droit au financement n'est accordé.","Simulation only. No funding eligibility is granted."))
    }
}

// Native geographic overview: real coordinates and a straight segment, not a road route.
@Composable internal fun NativeMobilityRouteDiagram(from:NativeB6Row,to:NativeB6Row,lang:String){
    val a=NativeB6MobilityFormContract.point(from)?:return
    val b=NativeB6MobilityFormContract.point(to)?:return
    val en=lang=="en";val primary=MaterialTheme.colorScheme.primary;val secondary=MaterialTheme.colorScheme.tertiary
    var zoom by remember(a,b){mutableFloatStateOf(1f)}
    var pan by remember(a,b){mutableStateOf(Offset.Zero)}
    AlphaImmersiveCard(Modifier.fillMaxWidth()){Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
        Text(if(en)"Geographic overview" else "Aperçu géographique",style=MaterialTheme.typography.titleMedium)
        Text(from.title+" → "+to.title)
        Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
            OutlinedButton(onClick={zoom=(zoom-.5f).coerceAtLeast(1f);if(zoom==1f)pan=Offset.Zero},enabled=zoom>1f,modifier=Modifier.weight(1f)){Text("−")}
            OutlinedButton(onClick={zoom=1f;pan=Offset.Zero},modifier=Modifier.weight(2f)){Text(if(en)"Reset" else "Recentrer")}
            OutlinedButton(onClick={zoom=(zoom+.5f).coerceAtMost(4f)},enabled=zoom<4f,modifier=Modifier.weight(1f)){Text("+")}
        }
        Canvas(Modifier.fillMaxWidth().height(180.dp).clipToBounds().pointerInput(a,b){
            detectTransformGestures{_,delta,factor,_->zoom=(zoom*factor).coerceIn(1f,4f);pan=if(zoom==1f)Offset.Zero else Offset((pan.x+delta.x).coerceIn(-size.width.toFloat(),size.width.toFloat()),(pan.y+delta.y).coerceIn(-size.height.toFloat(),size.height.toFloat()))}
        }.semantics{contentDescription=from.title+" — "+to.title}){
            val latMin=minOf(a.first,b.first);val lngMin=minOf(a.second,b.second)
            val dy=maxOf(kotlin.math.abs(a.first-b.first),0.1);val dx=maxOf(kotlin.math.abs(a.second-b.second),0.1)
            val pad=20.dp.toPx();val scale=minOf((size.width-2*pad).coerceAtLeast(1f)/dx.toFloat(),(size.height-2*pad).coerceAtLeast(1f)/dy.toFloat())
            fun pos(p:Pair<Double,Double>)=Offset((size.width-dx.toFloat()*scale)/2+(p.second-lngMin).toFloat()*scale,(size.height+dy.toFloat()*scale)/2-(p.first-latMin).toFloat()*scale)
            fun transformed(p:Pair<Double,Double>):Offset{val origin=Offset(size.width/2,size.height/2);return origin+(pos(p)-origin)*zoom+pan}
            val start=transformed(a);val end=transformed(b);drawLine(primary,start,end,strokeWidth=3.dp.toPx());drawCircle(secondary,6.dp.toPx(),start);drawCircle(primary,5.dp.toPx(),end)
        }
        Text(if(en)"Straight-line illustration; no road routing or live location." else "Tracé à vol d’oiseau, sans itinéraire routier ni localisation en direct.",style=MaterialTheme.typography.bodySmall)
    }}
}
