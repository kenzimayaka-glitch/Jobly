package com.jobly.android

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import org.json.JSONObject

// Desk routes and server authorizations are the only source of navigation targets.
internal fun talentGroup(d:Desk)=when(d){
    Desk.JOBS,Desk.MATCH,Desk.RADAR,Desk.MARKET,Desk.DEALS->0
    Desk.FILES,Desk.WRITER,Desk.SHARE_JOB,Desk.INTERVIEW,Desk.GMAIL->1
    Desk.CV,Desk.CVS,Desk.ORIGINAL,Desk.PROFILE,Desk.VISIBILITY,Desk.ID->2
    Desk.CAREER,Desk.BRAIN,Desk.JOURNEY,Desk.READY,Desk.GPS,Desk.GAP,Desk.LEARN->3
    Desk.MOBILITY,Desk.REQUEST,Desk.STATUS,Desk.PROGRAMS,Desk.PASS,Desk.INSTITUTE,Desk.INST_MOB->4
    Desk.EVENTS,Desk.GROUPS,Desk.PUBLISH,Desk.CAMPUS->5
    Desk.JIA,Desk.HELPER,Desk.EXTENSION->6
    else->7
}

internal fun DeskLanguage.talentText(fr:String,en:String,ar:String)=if(arabic)ar else invoke(fr,en)
internal fun DeskLanguage.talentName(dest:Desk):String {
    if(!arabic)return name(dest)
    return when(dest){
        Desk.HOME->"الرئيسية"
        Desk.JOBS->"الوظائف"
        Desk.FILES->"طلباتي"
        Desk.CAREER->"مسيرتي"
        Desk.MATCH->"فرص تناسبني"
        Desk.GPS->"مراحل المسار المهني"
        Desk.GAP->"مجالات التطوير"
        Desk.READY->"الجاهزية"
        Desk.MARKET->"سوق العمل"
        Desk.CVS->"سيري الذاتية"
        Desk.ORIGINAL->"السيرة الذاتية الأصلية"
        Desk.CV->"الخبرات والمهارات"
        Desk.MOBILITY->"التنقل"
        Desk.STATUS->"متابعة التنقل"
        Desk.INTERVIEW->"تدريب على المقابلة"
        Desk.LEARN->"التعلم"
        Desk.WRITER->"إعداد طلب التوظيف"
        Desk.SHARE_JOB->"تحليل إعلان"
        Desk.VISIBILITY->"إعدادات الظهور"
        Desk.PROFILE->"الملف المهني"
        Desk.BRAIN->"الأهداف والمهام"
        Desk.ID->"معرّف Jobly"
        Desk.PLAN->"اشتراكي"
        Desk.EVENTS->"الفعاليات"
        Desk.GROUPS->"المجتمعات"
        Desk.DEALS->"العروض"
        Desk.CAMPUS->"الحرم الجامعي"
        Desk.PROGRAMS->"برامج التنقل"
        Desk.RADAR->"رصد الفرص"
        Desk.JOURNEY->"المسار المهني"
        Desk.GMAIL->"ربط Gmail"
        Desk.ALERTS->"الإشعارات"
        Desk.SUPPORT->"الدعم"
        Desk.SECURITY->"الأجهزة المتصلة"
        Desk.HELPER->"مساعدة في النماذج"
        Desk.EXTENSION->"إضافة المتصفح"
        Desk.REQUEST->"طلب مساعدة"
        Desk.PASS->"تصريحي"
        Desk.PUBLISH->"إنشاء فعالية"
        Desk.INSTITUTE->"المؤسسات"
        Desk.INST_MOB->"التنقل المؤسسي"
        Desk.SETUP->"تفعيل المسؤول"
        Desk.OFFLINE->"دون اتصال"
        else->name(dest)
    }
}

// 24-unit grid, 1.8-unit rounded strokes. Decorative, always paired with the route name.
@Composable internal fun TalentDeskMark(dest:Desk, small:Boolean=false){
    val group=talentGroup(dest)
    val warm=group==0 || group==3
    val fill=when(group){
        0,3->AlphaDesign.Vanilla
        4->Color(0xFFD9F6FB)
        5->Color(0xFFF0E8FF)
        else->AlphaDesign.Glacier
    }
    val ink=when(group){
        0,3->Color(0xFF794A00)
        4->Color(0xFF045D71)
        5->Color(0xFF6031A5)
        else->AlphaDesign.Sapphire
    }
    Box(Modifier.size(if(small)32.dp else 42.dp).background(fill,RoundedCornerShape(if(small)10.dp else 14.dp)),contentAlignment=Alignment.Center){
        if(dest==Desk.JIA){CompositionLocalProvider(LocalContentColor provides ink){AlphaTabIcon(dest.route)}}
        else Canvas(Modifier.fillMaxSize(.67f)){
            val u=size.width/24f
            fun pt(x:Int,y:Int)=Offset(x*u,y*u)
            fun line(a:Int,b:Int,c:Int,d:Int)=drawLine(ink,pt(a,b),pt(c,d),u*1.8f,StrokeCap.Round)
            val pen=Stroke(1.8f*u)
            val spot=if(warm)AlphaDesign.Canary else Color(0xFF0066FF)
            when(group){
                0->{ // travelling case with clasp
                    drawRoundRect(ink,pt(2,7),Size(u*20,u*14),androidx.compose.ui.geometry.CornerRadius(3*u),style=pen)
                    line(8,7,8,4);line(8,4,16,4);line(16,4,16,7)
                    line(2,11,12,14);line(12,14,22,11)
                    drawCircle(spot,2.5f*u,pt(12,14));drawCircle(ink,2.5f*u,pt(12,14),style=Stroke(u))
                }
                1->{ // submitted file
                    drawRoundRect(ink,pt(4,3),Size(u*16,u*18),androidx.compose.ui.geometry.CornerRadius(2*u),style=pen)
                    line(8,7,15,7);line(8,13,11,16);line(11,16,17,10)
                }
                2->{
                    drawCircle(ink,3.5f*u,pt(8,8),style=pen)
                    drawArc(ink,180f,180f,false,pt(2,14),Size(12*u,12*u),style=pen)
                    line(16,8,22,8);line(16,12,22,12);line(17,16,22,16)
                }
                3->{
                    line(2,20,8,20);line(8,20,8,14);line(8,14,14,14);line(14,14,14,8);line(14,8,21,8)
                    drawCircle(spot,3*u,pt(18,4));drawCircle(ink,3*u,pt(18,4),style=Stroke(u))
                }
                4->{
                    drawCircle(ink,7*u,pt(12,9),style=pen);drawCircle(ink,2*u,pt(12,9),style=pen)
                    line(6,13,12,22);line(18,13,12,22)
                }
                5->{
                    drawRoundRect(ink,pt(3,5),Size(18*u,16*u),androidx.compose.ui.geometry.CornerRadius(2*u),style=pen)
                    line(7,2,7,7);line(17,2,17,7);line(3,10,21,10);drawCircle(ink,u*2,pt(9,15))
                }
                6->{line(3,8,3,16);line(9,4,9,20);line(15,7,15,17);line(21,10,21,14)}
                else->when(dest){
                    Desk.SECURITY,Desk.SETUP->{
                        drawRoundRect(ink,pt(5,10),Size(14*u,11*u),androidx.compose.ui.geometry.CornerRadius(2*u),style=pen)
                        drawArc(ink,180f,180f,false,pt(8,3),Size(8*u,14*u),style=pen)
                        line(12,14,12,17)
                    }
                    Desk.SUPPORT->{
                        drawRoundRect(ink,pt(2,4),Size(20*u,13*u),androidx.compose.ui.geometry.CornerRadius(4*u),style=pen)
                        line(6,17,6,21);line(6,21,12,17)
                        for(i in 0..2)drawCircle(ink,u,pt(7+i*5,11))
                    }
                    Desk.ALERTS->{
                        drawArc(ink,180f,180f,false,pt(5,4),Size(14*u,14*u),style=pen)
                        line(5,11,4,17);line(19,11,20,17);line(4,17,20,17)
                        drawArc(ink,0f,180f,false,pt(9,15),Size(6*u,6*u),style=pen)
                    }
                    Desk.PLAN->{
                        drawRoundRect(ink,pt(2,5),Size(20*u,14*u),androidx.compose.ui.geometry.CornerRadius(3*u),style=pen)
                        line(3,10,21,10);line(6,15,10,15)
                    }
                    else->{
                        drawCircle(ink,9*u,pt(12,12),style=pen)
                        line(12,6,12,12);line(12,12,17,15)
                    }
                }
            }
        }
    }
}

@Composable internal fun RowScope.TalentDeskHeader(page:Desk,t:DeskLanguage){
    Row(Modifier.weight(1f).padding(vertical=10.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(12.dp)){
        TalentDeskMark(page)
        Text(t.talentName(page),Modifier.weight(1f).semantics{heading()},style=MaterialTheme.typography.titleLarge)
    }
}

@Composable internal fun TalentDeskMenuLabel(t:DeskLanguage){
    Text(t.talentText("Menu","Menu","القائمة"))
    val ink=LocalContentColor.current
    Canvas(Modifier.padding(start=6.dp).size(5.dp,20.dp)){
        for(i in 0..2)drawCircle(ink,size.width*.40f,Offset(size.width/2,size.height*(.18f+i*.32f)))
    }
}

@Composable internal fun TalentDock(routes:List<Desk>,page:Desk,t:DeskLanguage,open:(Desk)->Unit,rail:Boolean){
    val surface=MaterialTheme.colorScheme.surface
    val text=MaterialTheme.colorScheme.onSurface
    if(rail)NavigationRail(Modifier.width(124.dp).verticalScroll(rememberScrollState()),containerColor=surface,windowInsets=WindowInsets(0,0,0,0)){
        routes.take(5).forEach{tab->
            NavigationRailItem(selected=page==tab,onClick={open(tab)},label={Text(t.talentName(tab))},
                colors=NavigationRailItemDefaults.colors(indicatorColor=AlphaDesign.Glacier,selectedIconColor=AlphaDesign.Sapphire,selectedTextColor=text),
                icon={TalentDockIcon(tab.route,tab==page)})
        }
    } else Surface(color=surface){
        // Size the five targets by their actual translated labels. Large type
        // gets a scrollable strip rather than a split word or a smaller font.
        val tabs=routes.take(5)
        val labelStyle=MaterialTheme.typography.labelMedium.copy(fontSize=12.sp,letterSpacing=0.sp)
        val measure=rememberTextMeasurer()
        val density=LocalDensity.current
        val widths=tabs.map{tab->
            val w=measure.measure(t.talentName(tab),style=labelStyle,softWrap=false).size.width
            maxOf(52.dp,with(density){w.toDp()}+12.dp)
        }
        val offset=rememberScrollState()
        BoxWithConstraints(Modifier.fillMaxWidth().testTag("talent-dock")){
            val total=widths.fold(0.dp){sum,w->sum+w}
            val extra=maxOf(0.dp,maxWidth-total)/maxOf(1,tabs.size)
            val space=with(density){maxWidth.toPx()}
            val active=tabs.indexOf(page)
            LaunchedEffect(active,space,widths){
                if(active>=0 && total>maxWidth){
                    val x=with(density){(widths.take(active).fold(0.dp){v,w->v+w}+widths[active]/2).toPx()}
                    offset.scrollTo(maxOf(0,(x-space/2).toInt()))
                }
            }
            Row(Modifier.fillMaxWidth().horizontalScroll(offset).selectableGroup()){
                tabs.forEachIndexed{index,tab->
                    val picked=page==tab
                    Column(Modifier.width(widths[index]+extra).heightIn(min=68.dp)
                        .selectable(selected=picked,role=Role.Tab,onClick={open(tab)})
                        .padding(vertical=5.dp),horizontalAlignment=Alignment.CenterHorizontally,
                        verticalArrangement=Arrangement.Center){
                        Surface(shape=RoundedCornerShape(20.dp),color=if(picked)AlphaDesign.Glacier else Color.Transparent,
                            contentColor=if(picked)AlphaDesign.Sapphire else text){
                            Box(Modifier.size(50.dp,38.dp),contentAlignment=Alignment.Center){TalentDockIcon(tab.route,picked)}
                        }
                        Text(t.talentName(tab),style=labelStyle,color=text,maxLines=1,
                            textAlign=androidx.compose.ui.text.style.TextAlign.Center,
                            modifier=Modifier.fillMaxWidth().testTag("dock-label-"+tab.route))
                    }
                }
            }
        }
    }
}

@Composable internal fun TalentResultRow(dest:Desk,row:JSONObject,title:String,secondary:String,t:DeskLanguage,select:()->Unit){
    val source=remember{MutableInteractionSource()}
    val pressed by source.collectIsPressedAsState()
    val movable=LocalAlphaMotion.current && authMotion()
    val factor by animateFloatAsState(if(pressed && movable).975f else 1f,if(movable)tween(100) else snap(),label="talent press")
    val scheme=MaterialTheme.colorScheme
    val offer=dest==Desk.JOBS || dest==Desk.MATCH || dest==Desk.RADAR
    val mark=when(dest){
        Desk.JOBS,Desk.MATCH->row.field("companyName")
        Desk.FILES->row.optJSONObject("job")?.field("companyName").orEmpty()
        else->""
    }.trim().firstOrNull()?.takeIf{it.isLetterOrDigit()}?.uppercase()
    val unread=dest==Desk.ALERTS && row.isNull("readAt")
    val isDark=scheme.surface.luminance()<.5f
    val shape=RoundedCornerShape(20.dp)
    val base=Modifier.fillMaxWidth().graphicsLayer{scaleX=factor;scaleY=factor}
    val content=if(offer)base.clip(shape).background(scheme.surface) else base
    Row(content.heightIn(min=56.dp).clickable(interactionSource=source,indication=LocalIndication.current,role=Role.Button,onClick=select)
        .padding(vertical=16.dp,horizontal=if(offer)16.dp else 0.dp),horizontalArrangement=Arrangement.spacedBy(12.dp)){
        if(mark!=null && LocalConfiguration.current.fontScale<1.6f){
            Box(Modifier.size(44.dp).background(if(offer)AlphaDesign.Vanilla else AlphaDesign.Glacier,RoundedCornerShape(14.dp)),
                contentAlignment=Alignment.Center){
                Text(mark,Modifier.clearAndSetSemantics{},color=AlphaDesign.Ink,style=MaterialTheme.typography.titleLarge)
            }
        }else if(dest==Desk.FILES || unread){
            Box(Modifier.padding(top=6.dp).size(10.dp).background(if(isDark)AlphaDesign.Canary else scheme.primary,CircleShape))
        }
        Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(5.dp)){
            if(unread)Text(t.talentText("Non lue","Unread","غير مقروء"),color=scheme.primary,style=MaterialTheme.typography.labelLarge)
            Text(title,style=MaterialTheme.typography.titleMedium,fontWeight=FontWeight.Bold)
            if(secondary.isNotBlank())Text(secondary,style=MaterialTheme.typography.bodyMedium,color=scheme.onSurfaceVariant)
            if(dest==Desk.MATCH)DeskMatchGauge(row,t)
            if(dest==Desk.JOBS)listOf(offerText(row.field("contractType").ifBlank{row.field("contract")}),
                offerMode(row.field("remoteMode"),t)).filter{it.isNotBlank()}.distinct().joinToString(" · ").takeIf{it.isNotBlank()}?.let{
                Text(it,style=MaterialTheme.typography.labelLarge,color=if(isDark)AlphaDesign.Canary else AlphaDesign.Sapphire)
            }
            if(row.field("status").isNotBlank())Text(statusLabel(row.field("status"),t),style=MaterialTheme.typography.labelLarge,color=scheme.primary)
        }
    }
    if(!offer)HorizontalDivider(color=scheme.onSurface.copy(alpha=.12f))
}

internal fun talentSection(group:Int,t:DeskLanguage)=when(group){
    0->t.talentText("Opportunités","Opportunities","الفرص")
    1->t.talentText("Candidatures","Applications","طلباتي")
    2->t.talentText("Profil et CV","Profile and résumés","الملف والسير الذاتية")
    3->t.talentText("Parcours","Career","المسار")
    4->t.talentText("Mobilité","Mobility","التنقل")
    5->t.talentText("Communauté","Community","المجتمع")
    6->"J’IA"
    else->t.talentText("Compte et assistance","Account and support","الحساب والدعم")
}

@Composable internal fun TalentSectionLabel(label:String){
    Row(Modifier.fillMaxWidth().padding(vertical=8.dp),horizontalArrangement=Arrangement.spacedBy(10.dp),verticalAlignment=Alignment.CenterVertically){
        Box(Modifier.width(5.dp).height(22.dp).background(AlphaDesign.Canary,CircleShape))
        Text(label,Modifier.weight(1f).semantics{heading()},style=MaterialTheme.typography.titleMedium)
    }
}

@Composable internal fun TalentApplicationTrail(row:JSONObject,t:DeskLanguage){
    val milestones=listOf(
        "createdAt" to t.talentText("Création","Created","تاريخ الإنشاء"),
        "submittedAt" to t.talentText("Envoi","Submitted","الإرسال"),
        "viewedAt" to t.talentText("Consultation","Viewed","المشاهدة"),
        "interviewAt" to t.talentText("Entretien","Interview","المقابلة")
    ).mapNotNull{(field,label)->row.field(field).takeIf{it.isNotBlank()}?.let{label to deskLocalDate(it,t)}}
    if(milestones.isEmpty())return
    Column(Modifier.fillMaxWidth().padding(vertical=6.dp)){
        milestones.forEachIndexed{index,(event,date)->
            Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min).semantics(mergeDescendants=true){},
                horizontalArrangement=Arrangement.spacedBy(14.dp)){
                Column(Modifier.fillMaxHeight().padding(top=4.dp),horizontalAlignment=Alignment.CenterHorizontally){
                    Box(Modifier.size(15.dp).border(2.dp,MaterialTheme.colorScheme.primary,CircleShape)
                        .padding(4.dp).background(AlphaDesign.Canary,CircleShape))
                    if(index!=milestones.lastIndex)Box(Modifier.weight(1f).width(2.dp).background(MaterialTheme.colorScheme.primary.copy(alpha=.36f)))
                }
                Column(Modifier.weight(1f).padding(bottom=12.dp)){
                    Text(event,style=MaterialTheme.typography.titleMedium)
                    Text(date,style=MaterialTheme.typography.bodyMedium,color=MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}

@Composable internal fun TalentRouteAction(dest:Desk,t:DeskLanguage,open:(Desk)->Unit){
    Row(Modifier.fillMaxWidth().heightIn(min=56.dp).clickable(role=Role.Button){open(dest)}.padding(vertical=6.dp),
        horizontalArrangement=Arrangement.spacedBy(14.dp),verticalAlignment=Alignment.CenterVertically){
        TalentDeskMark(dest,true)
        Text(t.talentName(dest),Modifier.weight(1f),style=MaterialTheme.typography.titleMedium)
    }
}

// Small decorative crop of approved photography, decoded off the UI thread.
// Never represents a specific opening, employer or the signed-in user's portrait.
@Composable internal fun TalentEmptyPhoto(dest:Desk){
    val id=when(dest){
        Desk.JOBS,Desk.MATCH,Desk.RADAR->R.drawable.career_scene_search
        Desk.FILES->R.drawable.career_scene_contract
        Desk.JOURNEY->R.drawable.career_scene_growth
        else->return
    }
    val resources=LocalContext.current.resources
    val image by produceState<androidx.compose.ui.graphics.ImageBitmap?>(null,id,resources){
        value=kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO){
            android.graphics.BitmapFactory.decodeResource(resources,id,android.graphics.BitmapFactory.Options().apply{
                inScaled=false
                inSampleSize=2
            })?.asImageBitmap()
        }
    }
    Box(Modifier.fillMaxWidth().heightIn(max=172.dp).aspectRatio(2.35f).clip(MaterialTheme.shapes.large)){
        image?.let{Image(it,null,Modifier.fillMaxSize(),alignment=Alignment.TopCenter,contentScale=androidx.compose.ui.layout.ContentScale.Crop)}
    }
}

@Composable internal fun TalentFeature(title:String,subtitle:String=""){
    Surface(shape=MaterialTheme.shapes.large,color=AlphaDesign.DarkSurface,contentColor=Color.White,modifier=Modifier.fillMaxWidth()){
        Column(Modifier.padding(20.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Box(Modifier.width(32.dp).height(5.dp).background(AlphaDesign.Canary,CircleShape))
            Text(title,style=MaterialTheme.typography.headlineSmall,fontWeight=FontWeight.Bold,modifier=Modifier.semantics{heading()})
            if(subtitle.isNotBlank())Text(subtitle,color=AlphaDesign.Glacier,style=MaterialTheme.typography.bodyLarge)
        }
    }
}

@Composable internal fun TalentReader(enabled:Boolean,arabic:Boolean,content:@Composable ()->Unit){
    if(!enabled){content();return}
    val scheme=MaterialTheme.colorScheme
    val dark=scheme.surface.luminance()<.5f
    CompositionLocalProvider(LocalLayoutDirection provides if(arabic)LayoutDirection.Rtl else LayoutDirection.Ltr){
        MaterialTheme(colorScheme=scheme.copy(primary=if(dark)Color(0xFFB7D8FF) else Color(0xFF0054D3),
            outline=if(dark)Color(0xFF95AFD2) else Color(0xFF66778F),
            onSurfaceVariant=if(dark)Color(0xFFD5DFEF) else Color(0xFF475569)),
            typography=MaterialTheme.typography,shapes=MaterialTheme.shapes,content=content)
    }
}

@Composable internal fun TalentReadState(page:Desk,t:DeskLanguage,status:Int?,cached:Boolean,offline:()->Unit,retry:()->Unit){
    val timeout=status==DESK_READ_TIMEOUT
    val network=status==DESK_NETWORK_UNREACHABLE
    val tag=when{status==null->"loading";network->"offline";else->"error"}
    val title=when(status){
        null->t.talentText("Chargement…","Loading…","جارٍ التحميل…")
        DESK_NETWORK_UNREACHABLE->t.talentText("Connexion inaccessible","Can’t connect","لا يوجد اتصال")
        DESK_READ_TIMEOUT->t.talentText("Délai dépassé","Request timed out","انتهت مهلة الاتصال")
        403->t.talentText("Accès restreint","Restricted access","الدخول مقيّد")
        503->t.talentText("Service indisponible","Service unavailable","الخدمة غير متوفرة")
        else->t.talentText("Chargement interrompu","Couldn’t load this page","تعذر تحميل الصفحة")
    }
    val description=when(status){
        null->t.talentName(page)
        DESK_NETWORK_UNREACHABLE->t.talentText("Vérifiez votre connexion avant de réessayer.","Check your connection and try again.","تحقق من الاتصال ثم أعد المحاولة.")
        DESK_READ_TIMEOUT->t.talentText("Le serveur n’a pas répondu à temps.","The server took too long to respond.","تأخر رد الخادم.")
        503->t.talentText("Réessayez dans quelques instants.","Try again in a moment.","أعد المحاولة بعد قليل.")
        403->if(t.arabic)"تحقق من صلاحيات الحساب وتفعيله." else t.error(JoblyFailure(status))
        else->t.error(JoblyFailure(status))
    }
    Column(Modifier.fillMaxWidth().safeDrawingPadding().imePadding().verticalScroll(rememberScrollState()).testTag(tag+page.route)
        .padding(horizontal=alphaContentGutter(),vertical=24.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
        Column(Modifier.semantics(mergeDescendants=true){liveRegion=LiveRegionMode.Polite},verticalArrangement=Arrangement.spacedBy(8.dp)){
            Text(title,modifier=Modifier.semantics{heading()},style=MaterialTheme.typography.titleLarge)
            Text(description,color=MaterialTheme.colorScheme.onSurfaceVariant)
        }
        if(status==null){
            if(LocalAlphaMotion.current && authMotion())LinearProgressIndicator(Modifier.fillMaxWidth().clearAndSetSemantics{})
            else Box(Modifier.fillMaxWidth().height(4.dp).background(AlphaDesign.Canary,CircleShape))
        }else{
            Button(onClick=retry,modifier=Modifier.heightIn(min=48.dp).testTag("retry"+page.route),
                colors=ButtonDefaults.buttonColors(containerColor=AlphaDesign.Canary,contentColor=AlphaDesign.Ink)){
                Text(t.talentText("Réessayer","Retry","إعادة المحاولة"))
            }
            if(cached && (network || timeout))TextButton(onClick=offline,modifier=Modifier.heightIn(min=48.dp).testTag("cached-lists")){
                Text(t.talentText("Voir les listes hors connexion","View offline lists","عرض القوائم دون اتصال"))
            }
        }
    }
}
