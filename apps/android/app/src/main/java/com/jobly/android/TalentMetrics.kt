package com.jobly.android

import android.content.Context
import android.view.accessibility.AccessibilityManager
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.roundToInt

@Composable private fun metricMotion():Boolean {
    if(!LocalAlphaMotion.current) return false
    val manager=LocalContext.current.getSystemService(Context.ACCESSIBILITY_SERVICE) as? AccessibilityManager
    var exploring by remember(manager){mutableStateOf(manager?.isTouchExplorationEnabled==true)}
    DisposableEffect(manager){
        val listener=AccessibilityManager.TouchExplorationStateChangeListener{ exploring=it }
        manager?.addTouchExplorationStateChangeListener(listener)
        onDispose{ manager?.removeTouchExplorationStateChangeListener(listener) }
    }
    return !exploring && (android.os.Build.VERSION.SDK_INT<26 || android.animation.ValueAnimator.areAnimatorsEnabled())
}

/** Only animate a change between two known integers of the same unit.
 * The original formatted string remains the accessibility value throughout. */
@Composable internal fun metricNumber(value:String,motion:Boolean=true):String {
    val unit=if(value.endsWith("%")) "%" else ""
    val number=value.removeSuffix(unit).toIntOrNull()?.takeIf{it in 0..16_777_215 && "$it$unit"==value}
    val animate=motion && metricMotion()
    val visible=if(number!=null && animate) key(unit) {
        val current by animateFloatAsState(number.toFloat(),tween(320),label="talent-count")
        current.roundToInt().toString()+unit
    } else value
    return visible
}

@Composable internal fun TalentCount(value:String,modifier:Modifier=Modifier,motion:Boolean=true) {
    Text(metricNumber(value,motion),modifier.clearAndSetSemantics { text=AnnotatedString(value) },
        style=MaterialTheme.typography.headlineMedium.copy(fontFeatureSettings="tnum",fontWeight=FontWeight.Bold))
}

@Composable private fun measureColor()=
    if(MaterialTheme.colorScheme.surface.luminance()<.45f) AlphaDesign.Canary else AlphaDesign.Sapphire

@Composable private fun MeasureStrip(fraction:Float,ink:Color,modifier:Modifier=Modifier){
    val animated by animateFloatAsState(fraction,if(metricMotion())tween(320) else snap(),label="talent-scale")
    val base=MaterialTheme.colorScheme.onSurface.copy(alpha=.12f)
    Canvas(modifier.fillMaxWidth().height(7.dp)){
        drawRect(base)
        val width=size.width*animated.coerceIn(0f,1f)
        drawRect(ink,Offset(if(layoutDirection==LayoutDirection.Rtl)size.width-width else 0f,0f),Size(width,size.height))
    }
}

/** A dimension is a score out of 100. The evidence button already names the score. */
@Composable internal fun TalentMetricBar(score:Float,modifier:Modifier=Modifier){
    if(score in 0f..100f) MeasureStrip(score/100f,measureColor(),modifier)
}

@Composable internal fun TalentMetric(label:String,value:String,modifier:Modifier=Modifier) {
    if(value.isBlank())return
    Column(modifier.fillMaxWidth().semantics(mergeDescendants=true){},verticalArrangement=Arrangement.spacedBy(4.dp)){
        Text(label,style=MaterialTheme.typography.labelLarge)
        TalentCount(value)
        if(value.endsWith("%"))value.dropLast(1).trim().toFloatOrNull()?.let{TalentMetricBar(it)}
    }
}

internal enum class MarketGroup { NAMED, OTHER, MISSING }
internal data class MarketSlice(val label:String,val count:Int,val group:MarketGroup=MarketGroup.NAMED)

/** Location uses the same first component as the original city list.
 * Contract titles are never split on commas. Denominator includes every sampled row. */
internal fun talentDistribution(jobs:JSONArray,key:String):List<MarketSlice> {
    require(key=="contractType" || key=="location")
    val counts=mutableMapOf<String,Int>()
    var missing=0
    for(index in 0 until jobs.length()){
        val raw=(jobs.optJSONObject(index)?.opt(key) as? String).orEmpty()
        val name=(if(key=="location")raw.substringBefore(",") else raw).trim()
        if(name.isBlank())missing++ else counts[name]=(counts[name]?:0)+1
    }
    val sorted=counts.map{MarketSlice(it.key,it.value)}
        .sortedWith(compareByDescending<MarketSlice>{it.count}.thenBy{it.label})
    return buildList{
        addAll(sorted.take(10))
        if(sorted.size>10)add(MarketSlice("",sorted.drop(10).sumOf{it.count},MarketGroup.OTHER))
        if(missing>0)add(MarketSlice("",missing,MarketGroup.MISSING))
    }
}

private fun DeskLanguage.metric(fr:String,en:String,ar:String)=if(arabic) ar else if(english) en else fr

@Composable internal fun TalentMarketMetrics(data:JSONObject,t:DeskLanguage,missing:String) {
    val jobs=data.optJSONArray("jobs")
    if(jobs==null){ Text(missing);return }
    val total=jobs.length()
    Text(t.metric("Offres de l’échantillon","Jobs sampled","عروض العينة")+" · "+total,
        Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)
    Text(t.metric("Offres Jobly · Première page au chargement · Date de mise à jour non fournie",
        "Jobly listings · First page at load time · Update date unavailable",
        "عروض Jobly · الصفحة الأولى عند التحميل · تاريخ التحديث غير متاح"),
        style=MaterialTheme.typography.bodySmall)
    if(total==0)return
    for(field in listOf("contractType","location"))key(field){
        val rows=remember(jobs,field){talentDistribution(jobs,field)}
        val title=if(field=="contractType")t.metric("Contrats","Contracts","العقود")
            else t.metric("Villes","Cities","المدن")
        Text(title,Modifier.padding(top=12.dp).semantics{heading()},style=MaterialTheme.typography.titleMedium)
        if(field=="contractType")ContractBreakdown(t,rows,total)
        else Column(verticalArrangement=Arrangement.spacedBy(12.dp)){
            for(row in rows)key(row.label,row.group){
                Column(Modifier.fillMaxWidth(),verticalArrangement=Arrangement.spacedBy(5.dp)){
                    Text(row.caption(t)+" · "+row.count,style=MaterialTheme.typography.bodyMedium)
                    MeasureStrip(row.count.toFloat()/total,measureColor())
                }
            }
        }
    }
}

private fun MarketSlice.caption(t:DeskLanguage)=when(group){
    MarketGroup.NAMED->label
    MarketGroup.MISSING->t.metric("Non renseigné","Unspecified","غير محدد")
    MarketGroup.OTHER->t.metric("Autres","Other","أخرى")
}

@Composable private fun ContractBreakdown(t:DeskLanguage,rows:List<MarketSlice>,total:Int){
    if(rows.isEmpty())return
    var selection by remember(rows){mutableIntStateOf(0)}
    val selected=rows[selection]
    val dark=MaterialTheme.colorScheme.surface.luminance()<.45f
    val active=if(dark) AlphaDesign.Canary else AlphaDesign.Sapphire
    val idle=if(dark) AlphaDesign.Glacier else AlphaDesign.BrandBlue
    val animate=metricMotion()
    // Animate emphasis only. No sector ever changes its share during selection.
    val emphasis=rows.indices.map{ i->
        animateFloatAsState(if(selection==i)1f else 0f,if(animate)tween(200)else snap(),label="contract-share")
    }
    Row(Modifier.fillMaxWidth().padding(vertical=8.dp),verticalAlignment=Alignment.CenterVertically,
        horizontalArrangement=Arrangement.spacedBy(16.dp)){
        if(LocalDensity.current.fontScale<1.8f)Canvas(Modifier.size(84.dp)){
            val inset=9.dp.toPx()
            val diameter=size.minDimension-2*inset
            if(diameter>0f){
                var previous=0
                rows.forEachIndexed{ i,row->
                    val amount=emphasis[i].value
                    val start=360f*previous/total
                    previous+=row.count
                    val end=360f*previous/total
                    val ink=androidx.compose.ui.graphics.lerp(idle.copy(alpha=if(i%2==0).46f else .22f),active,amount)
                    drawArc(ink,start-90f,end-start,false,Offset(inset,inset),Size(diameter,diameter),
                        style=Stroke(width=(8f+7f*amount).dp.toPx()))
                }
            }
        }
        Column(Modifier.weight(1f).semantics(mergeDescendants=true){}){
            Text(selected.caption(t),style=MaterialTheme.typography.titleMedium)
            Text(selected.count.toString()+" / "+total+" "+t.metric("offres","jobs","عروض"),
                style=MaterialTheme.typography.titleLarge.copy(fontFeatureSettings="tnum"))
        }
    }
    Column(Modifier.fillMaxWidth().selectableGroup()){
        rows.forEachIndexed{i,row->
            val chosen=i==selection
            Row(Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("contract-share-"+i)
                .selectable(chosen,role=Role.RadioButton,onClick={selection=i}),
                verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(8.dp)){
                RadioButton(selected=chosen,onClick=null,colors=RadioButtonDefaults.colors(selectedColor=active))
                Text(row.caption(t)+" · "+row.count,Modifier.weight(1f).padding(vertical=6.dp),
                    style=MaterialTheme.typography.bodyLarge,fontWeight=if(chosen)FontWeight.Bold else FontWeight.Normal)
            }
        }
    }
}
