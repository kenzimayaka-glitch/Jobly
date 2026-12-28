package com.jobly.android

import android.graphics.BitmapFactory
import kotlin.math.roundToInt
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** The centre destination keeps its identity even when another tab is selected. */
@Composable internal fun TalentDockIcon(route:String,selected:Boolean) {
    when(route) {
        "/dashboard" -> if(selected) {
            Canvas(Modifier.size(24.dp)) {
                val u=size.width/24f
                val roof=Path().apply {
                    moveTo(1*u,11*u); lineTo(12*u,1.8f*u); lineTo(23*u,11*u)
                    lineTo(21*u,11*u); lineTo(21*u,21*u)
                    lineTo(14.5f*u,21*u); lineTo(14.5f*u,14*u)
                    lineTo(9.5f*u,14*u); lineTo(9.5f*u,21*u)
                    lineTo(3*u,21*u); lineTo(3*u,11*u); close()
                }
                drawPath(roof,AlphaDesign.BrandBlue)
            }
        } else AlphaTabIcon(route,false,false)
        "/ai/companion" -> Box(
            Modifier.size(36.dp).background(AlphaDesign.Canary,RoundedCornerShape(12.dp)),
            contentAlignment=Alignment.Center
        ) { Icon(painterResource(R.drawable.alpha_ic_jia),null,Modifier.size(26.dp),tint=AlphaDesign.DarkSurface) }
        else -> AlphaTabIcon(route,false,selected)
    }
}

/** Decorative career scene only for the empty portrait state. Never treated as a user photo. */
@Composable internal fun TalentSearchScene(modifier:Modifier) {
    val resources=LocalContext.current.resources
    val image by produceState<ImageBitmap?>(null,resources) {
        value=withContext(Dispatchers.IO) {
            BitmapFactory.decodeResource(resources,R.drawable.career_scene_search,
                BitmapFactory.Options().apply { inSampleSize=2; inScaled=false })?.asImageBitmap()
        }
    }
    Box(modifier) {
        image?.let { Image(it,null,Modifier.matchParentSize().testTag("talent-scene-ready"),contentScale=ContentScale.Crop,alignment=Alignment.TopStart) }
        Box(Modifier.matchParentSize().background(Brush.verticalGradient(
            0f to Color.Transparent,.35f to Color.Transparent,1f to AlphaDesign.DarkSurface)))
    }
}

@Composable internal fun TalentBell() {
    val ink=MaterialTheme.colorScheme.onSurface
    Canvas(Modifier.size(24.dp)) {
        val k=size.width/24f
        withTransform({scale(k,k,Offset.Zero)}) {
            drawPath(Path().apply {
                moveTo(4f,17f);quadraticBezierTo(6f,15f,6f,10f)
                cubicTo(6f,1f,18f,1f,18f,10f)
                quadraticBezierTo(18f,15f,20f,17f);close()
            },ink,style=Stroke(1.8f,join=StrokeJoin.Round))
            drawLine(ink,Offset(12f,2f),Offset(12f,3.2f),1.8f,StrokeCap.Round)
            drawArc(ink,15f,150f,false,Offset(9.7f,17.2f),Size(4.6f,4.6f),style=Stroke(1.8f,cap=StrokeCap.Round))
        }
    }
}

/** 24-unit business pictograms. Each silhouette remains recognisable without its colour. */
@Composable internal fun TalentToolIcon(route:String) {
    val warm=route in setOf("/talent/cvs","/career-gps","/jobly-id","/opportunity-radar","/events")
    val ink=if(warm)Color(0xFF835200) else AlphaDesign.Sapphire
    Box(Modifier.size(40.dp).background(if(warm)AlphaDesign.Vanilla else AlphaDesign.Glacier,
        RoundedCornerShape(12.dp)),contentAlignment=Alignment.Center){
        Canvas(Modifier.size(24.dp)){
            val k=size.width/24f
            withTransform({scale(k,k,Offset.Zero)}){
                val pen=Stroke(1.7f,cap=StrokeCap.Round,join=StrokeJoin.Round)
                fun line(x:Int,y:Int,a:Int,b:Int)=drawLine(ink,Offset(x.toFloat(),y.toFloat()),
                    Offset(a.toFloat(),b.toFloat()),pen.width,StrokeCap.Round)
                fun frame(x:Float,y:Float,w:Float,h:Float)=drawRoundRect(ink,Offset(x,y),
                    Size(w,h),CornerRadius(2f),style=pen)
                when(route){
                    "/talent/cvs" -> {
                        frame(5f,2f,14f,20f);drawCircle(ink,2f,Offset(10f,7f))
                        line(8,12,16,12);line(8,16,14,16)
                    }
                    "/ai/learning" -> {
                        drawPath(Path().apply{moveTo(2f,9f);lineTo(12f,4f);lineTo(22f,9f);lineTo(12f,14f);close()},ink,style=pen)
                        line(21,10,21,16);line(6,12,6,17);line(6,17,12,20);line(12,20,18,17);line(18,17,18,12)
                    }
                    "/career-os" -> {
                        frame(3f,7f,18f,14f);frame(9f,3f,6f,4f);line(3,12,21,12);line(12,12,12,15)
                    }
                    "/career-gps" -> {
                        drawCircle(ink,2f,Offset(5f,19f),style=pen)
                        drawPath(Path().apply{moveTo(7f,19f);lineTo(16f,19f)
                            cubicTo(23f,19f,23f,12f,16f,12f);lineTo(8f,12f)
                            cubicTo(1f,12f,1f,5f,8f,5f);lineTo(15f,5f)},ink,style=pen)
                        drawCircle(ink,2.5f,Offset(18f,5f))
                    }
                    "/career-gap" -> {
                        line(3,20,9,20);line(9,20,9,14);line(9,14,15,14)
                        line(15,14,15,8);line(15,8,21,8);line(21,8,21,3)
                    }
                    "/jobly-id" -> {
                        frame(2f,5f,20f,14f);drawCircle(ink,2f,Offset(8f,10f))
                        drawArc(ink,180f,180f,false,Offset(5f,13f),Size(6f,5f),style=pen)
                        line(14,10,19,10);line(14,14,17,14)
                    }
                    "/opportunity-radar" -> {
                        for(r in listOf(5f,9f))drawArc(ink,-15f,285f,false,
                            Offset(12f-r,12f-r),Size(2*r,2*r),style=pen)
                        line(12,12,19,4);drawCircle(ink,1.8f,Offset(6f,18f))
                    }
                    "/market-intelligence" -> {
                        line(3,20,21,20);line(5,15,5,10);line(12,15,12,6);line(19,15,19,3)
                    }
                    "/communities" -> {
                        drawCircle(ink,3f,Offset(9f,8f),style=pen);drawCircle(ink,2f,Offset(17f,9f),style=pen)
                        drawArc(ink,180f,180f,false,Offset(2f,14f),Size(14f,12f),style=pen)
                        drawArc(ink,270f,90f,false,Offset(12f,14f),Size(10f,10f),style=pen)
                    }
                    "/campus" -> {
                        line(2,8,12,3);line(12,3,22,8);line(2,8,22,8)
                        for(x in listOf(5,12,19))line(x,11,x,17)
                        line(2,20,22,20)
                    }
                    "/events" -> {
                        frame(3f,5f,18f,16f);line(3,10,21,10);line(8,3,8,7);line(16,3,16,7)
                        drawCircle(ink,2f,Offset(9f,15f))
                    }
                }
            }
        }
    }
}

@Composable internal fun TalentMatchArc(value:Int,motion:Boolean){
    val sweep by animateFloatAsState(value/100f,animationSpec=if(motion)tween(320) else snap(),label="match")
    val track=MaterialTheme.colorScheme.outline.copy(alpha=.25f)
    val accent=MaterialTheme.colorScheme.primary
    Canvas(Modifier.size(28.dp)){
        val w=3.dp.toPx()
        drawCircle(track,(size.width-w)/2,style=Stroke(w))
        if(sweep>0f)drawArc(accent,-90f,360f*sweep,false,Offset(w/2,w/2),Size(size.width-w,size.height-w),
            style=Stroke(w,cap=StrokeCap.Round))
    }
}

/** Fit and bottom-end alignment match the existing 210 dp portrait exactly. Only
 * offsets of its own alpha are drawn underneath, never pixels of another image.
 */
@Composable internal fun TalentSilhouetteDepth(
    bitmap:ImageBitmap,travel:()->Float,reveal:()->Float,motion:Boolean
) {
    val layer=Modifier.fillMaxWidth().height(210.dp)
    val cyan=remember{ColorFilter.tint(AlphaDesign.Cyan)}
    val yellow=remember{ColorFilter.tint(AlphaDesign.Canary)}
    val shadow=remember{ColorFilter.tint(Color.Black)}
    Canvas(layer.graphicsLayer{
        alpha=if(motion)talentRevealPhase(reveal(),200,450) else 1f
        translationY=-travel()*.46f
    }){
        val scale=minOf(size.width/bitmap.width,size.height/bitmap.height)
        val dst=androidx.compose.ui.unit.IntSize(
            (bitmap.width*scale).roundToInt().coerceAtLeast(1),
            (bitmap.height*scale).roundToInt().coerceAtLeast(1))
        val x=size.width.roundToInt()-dst.width
        val y=size.height.roundToInt()-dst.height
        val edge=1.dp.toPx().roundToInt().coerceAtLeast(1)
        fun under(dx:Int,dy:Int,filter:ColorFilter,opacity:Float) {
            drawImage(bitmap,dstOffset=androidx.compose.ui.unit.IntOffset(x+dx,y+dy),
                dstSize=dst,colorFilter=filter,alpha=opacity)
        }
        under(0,edge*3,shadow,.22f)
        under(-edge,0,cyan,.68f)
        under(edge,0,yellow,.72f)
    }
}

/** Keep phase boundaries on the millisecond timeline of tween(950). */
internal fun talentRevealPhase(progress:Float,from:Int,to:Int):Float{
    val easing=androidx.compose.animation.core.FastOutSlowInEasing
    val start=easing.transform(from/950f)
    val end=easing.transform(to/950f)
    return ((progress-start)/(end-start)).coerceIn(0f,1f)
}
