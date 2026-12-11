package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.ui.platform.testTag
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/** B4.3: presentation-only. Reuse existing authenticated feed and detail routes.
 * No automatic ingestion, application, favorites write or external sharing. */
internal data class NativeJobsOffer(val id:String,val source:String,val title:String,val company:String?=null,
    val location:String?=null,val contract:String?=null,val remote:String?=null,val match:Int?=null,
    val expired:Boolean?=null,val saved:Boolean?=null,val inBasket:Boolean?=null,val canBasket:Boolean=false,val applicationStatus:String?=null)
internal data class NativeJobsData(val offers:List<NativeJobsOffer>?=null,val total:Int?=null,
    val loading:Boolean=false,val error:Boolean=false,val hasMore:Boolean=false,val truncated:Boolean=false,val favoritesReady:Boolean=true,val basketCount:Int?=null)
internal enum class NativeJobsFilter { ALL, ACTIVE, CDI, CDD, STAGE, MATCH, SAVED, BASKET }
internal object NativeJobsContract {
    fun route(item:NativeJobsOffer):String?=NativeTalentHomeContract.offerRoute(NativeTalentOffer(item.id,item.source,item.title,item.company,item.location,item.match))
    fun filter(items:List<NativeJobsOffer>,query:String,filter:NativeJobsFilter):List<NativeJobsOffer>{
        val q=query.trim().take(200)
        return items.filter { j->
            route(j)!=null && (q.isEmpty()||listOfNotNull(j.title,j.company,j.location,j.contract,j.remote).any{it.contains(q,ignoreCase=true)}) &&
            when(filter){
                NativeJobsFilter.ALL->true
                NativeJobsFilter.ACTIVE->j.expired==false
                NativeJobsFilter.CDI,NativeJobsFilter.CDD,NativeJobsFilter.STAGE->j.contract?.contains(filter.name,ignoreCase=true)==true
                NativeJobsFilter.MATCH->j.match?.let{it in 50..100}==true
                NativeJobsFilter.SAVED->j.saved==true
                NativeJobsFilter.BASKET->j.inBasket==true
            }
        }.distinctBy{it.source+":"+it.id}
    }
}
internal object NativeJobsCopy {
    private val langs=listOf("fr","en","ar","pt","es","sw")
    val keys=setOf("title","search","all","active","match","saved","expired","unknown","empty","error","loading","open","more","full","partial","save","unsave","basket","add","remove","prepared","submitted","review")
    private val strings=mapOf(
        "title" to listOf("Emplois","Jobs","الوظائف","Empregos","Empleos","Kazi"),
        "search" to listOf("Rechercher une offre","Search jobs","البحث عن وظيفة","Pesquisar vagas","Buscar ofertas","Tafuta kazi"),
        "all" to listOf("Toutes","All","الكل","Todas","Todas","Zote"),
        "active" to listOf("En cours","Active","نشطة","Ativas","Activas","Zinazoendelea"),
        "match" to listOf("Compatibles","Matching","متوافقة","Compatíveis","Compatibles","Zinazolingana"),
        "saved" to listOf("Favoris","Favorites","المفضلة","Favoritos","Favoritos","Zilizohifadhiwa"),
        "expired" to listOf("Offre expirée","Expired listing","عرض منتهي","Oferta expirada","Oferta caducada","Tangazo limeisha"),
        "unknown" to listOf("Indisponible","Unavailable","غير متاح","Indisponível","No disponible","Haipatikani"),
        "empty" to listOf("Aucune offre dans la liste","No listings in this list","لا توجد عروض في القائمة","Sem ofertas na lista","No hay ofertas en la lista","Hakuna nafasi katika orodha"),
        "error" to listOf("Impossible de charger les offres","Unable to load jobs","تعذر تحميل الوظائف","Não foi possível carregar vagas","No se pudieron cargar ofertas","Imeshindikana kupakia kazi"),
        "loading" to listOf("Chargement…","Loading…","جارٍ التحميل…","A carregar…","Cargando…","Inapakia…"),
        "open" to listOf("Voir l’offre","View listing","عرض الوظيفة","Ver oferta","Ver oferta","Angalia tangazo"),
        "more" to listOf("Charger la suite","Load more","تحميل المزيد","Carregar mais","Cargar más","Pakia zaidi"),
        "save" to listOf("Ajouter aux favoris","Save favorite","إضافة إلى المفضلة","Guardar favorito","Guardar favorito","Hifadhi kipendwa"),
        "unsave" to listOf("Retirer des favoris","Remove favorite","إزالة من المفضلة","Remover favorito","Quitar favorito","Ondoa kipendwa"),
        "basket" to listOf("Panier","Basket","السلة","Cesto","Cesta","Kikapu"),
        "add" to listOf("Ajouter au panier","Add to basket","إضافة إلى السلة","Adicionar ao cesto","Añadir a la cesta","Ongeza kwenye kikapu"),
        "remove" to listOf("Retirer du panier","Remove from basket","إزالة من السلة","Remover do cesto","Quitar de la cesta","Ondoa kwenye kikapu"),
        "prepared" to listOf("Candidature préparée","Application prepared","طلب جاهز","Candidatura preparada","Solicitud preparada","Ombi limeandaliwa"),
        "submitted" to listOf("Candidature envoyée ou en cours","Application sent or sending","طلب مرسل أو قيد الإرسال","Candidatura enviada ou em envio","Solicitud enviada o en envío","Ombi limetumwa au linatumwa"),
        "review" to listOf("Ouvrir le panier complet","Open full basket","فتح السلة الكاملة","Abrir cesto completo","Abrir cesta completa","Fungua kikapu kamili"),
        "partial" to listOf("Liste partielle : ouvrir le catalogue complet","Partial list: open full catalog","قائمة جزئية: افتح الكتالوج الكامل","Lista parcial: abrir catálogo completo","Lista parcial: abrir catálogo completo","Orodha sehemu: fungua katalogi kamili"),
        "full" to listOf("Ouvrir toutes les fonctionnalités","Open full experience","فتح جميع الميزات","Abrir todas as funcionalidades","Abrir todas las funciones","Fungua vipengele vyote"))
    fun text(key:String,lang:String):String=strings[key]?.get(langs.indexOf(lang).coerceAtLeast(0))?:key
}
@Composable internal fun NativeJobsScreen(data:NativeJobsData,lang:String,onOpen:(String)->Unit,onMore:()->Unit,onFull:()->Unit,modifier:Modifier=Modifier,onAction:(String,String)->Unit={_,_->}){
    var query by remember{mutableStateOf("")}
    var filter by remember{mutableStateOf(NativeJobsFilter.ALL)}
    val shown=remember(data.offers,query,filter){NativeJobsContract.filter(data.offers.orEmpty(),query,filter)}
    fun label(key:String)=NativeJobsCopy.text(key,lang)
    CompositionLocalProvider(LocalLayoutDirection provides if(lang=="ar")LayoutDirection.Rtl else LayoutDirection.Ltr){
        LazyColumn(modifier.fillMaxSize().testTag("native-jobs-list").padding(horizontal=alphaContentGutter()),verticalArrangement=Arrangement.spacedBy(12.dp),contentPadding=PaddingValues(vertical=16.dp)){
            item {
                AlphaImmersiveHeading(label("title"))
                OutlinedButton(onClick=onFull,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("full"))}
                if(data.basketCount!=null&&data.basketCount>0){
                    Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                        AlphaImmersiveButton(onClick={query="";filter=NativeJobsFilter.BASKET},modifier=Modifier.weight(1f).testTag("native-jobs-basket")){Text(label("basket")+" ("+data.basketCount+")")}
                        OutlinedButton(onClick=onFull,modifier=Modifier.weight(1f).heightIn(min=48.dp)){Text(label("review"))}
                    }
                    if(filter==NativeJobsFilter.BASKET&&data.basketCount>shown.size)Text(label("partial"),style=MaterialTheme.typography.bodySmall)
                }
                Text(NativeTalentHomeContract.count(data.total),style=MaterialTheme.typography.titleLarge)
                if(data.total==null)Text(label("unknown"))
                OutlinedTextField(query,{query=it.take(200)},Modifier.fillMaxWidth(),label={Text(label("search"))},singleLine=true)
            }
            item {
                LazyRow(horizontalArrangement=Arrangement.spacedBy(8.dp)){
                    items(NativeJobsFilter.entries.toList()){f->
                        val name=when(f){NativeJobsFilter.ALL->label("all");NativeJobsFilter.ACTIVE->label("active");NativeJobsFilter.MATCH->label("match");NativeJobsFilter.SAVED->label("saved");NativeJobsFilter.BASKET->label("basket");else->f.name}
                        FilterChip(selected=filter==f,onClick={filter=f},enabled=(f!=NativeJobsFilter.SAVED||data.favoritesReady)&&(f!=NativeJobsFilter.BASKET||data.basketCount!=null),label={Text(name)},modifier=Modifier.heightIn(min=48.dp))
                    }
                }
            }
            if(data.loading)item{Text(label("loading"));AlphaSkeletonCard()}
            if(data.error)item{Text(label("error"),color=MaterialTheme.colorScheme.error)}
            if(!data.loading&&!data.error&&data.offers==null)item{Text(label("unknown"))}
            if(!data.loading&&!data.error&&data.offers!=null&&shown.isEmpty())item{Text(label("empty"))}
            items(shown,key={it.source+":"+it.id}){offer->
                AlphaImmersiveCard(Modifier.fillMaxWidth()){
                    Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
                        Text(offer.title,style=MaterialTheme.typography.titleMedium)
                        Text(listOfNotNull(offer.company,offer.location,offer.contract,offer.remote).joinToString(" · ").ifBlank{label("unknown")})
                        Text(NativeTalentHomeContract.percent(offer.match))
                        if(offer.expired==true)Text(label("expired"),color=MaterialTheme.colorScheme.error)
                        offer.applicationStatus?.let{Text(label(it))}
                        AlphaImmersiveButton(onClick={NativeJobsContract.route(offer)?.let(onOpen)},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("open"))}
                        if(offer.saved!=null)OutlinedButton(onClick={NativeJobsContract.route(offer)?.let{onAction(if(offer.saved)"unsave" else "save",it)}},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label(if(offer.saved)"unsave" else "save"))}
                        if(offer.inBasket!=null&&(offer.inBasket||offer.canBasket))OutlinedButton(onClick={NativeJobsContract.route(offer)?.let{onAction(if(offer.inBasket)"basketRemove" else "basketAdd",it)}},modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label(if(offer.inBasket)"remove" else "add"))}
                    }
                }
            }
            if(data.truncated)item{Text(label("partial"))}
            if(data.hasMore)item{OutlinedButton(onClick=onMore,enabled=!data.loading,modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)){Text(label("more"))}}

        }
    }
}
