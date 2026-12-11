package com.jobly.android

import android.graphics.BitmapFactory
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp

// This Activity exists only in the separate designDemo build type. All callbacks
// stay local; no bridge, account, network, SMS, files, payments or production data.
class DesignDemoActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { DesignDemoGallery() }
    }
}

private val demoOffers = listOf(
    NativeJobsOffer("demo-1","recruiter","Responsable marketing digital","Entreprise fictive A","Douala","CDI","Hybride",92,false,false,false,true),
    NativeJobsOffer("demo-2","discovery","Analyste de données","Entreprise fictive B","Yaoundé","CDD","Sur site",84,false,true,false,true),
    NativeJobsOffer("demo-3","recruiter","Designer produit junior","Entreprise fictive C","Douala","Stage","Hybride",76,false,false,false,true)
)
private val demoScreens = listOf(
    "home" to "Accueil Talent · Bento",
    "login" to "Connexion native",
    "jia" to "Bienvenue J’IA",
    "ecosystem" to "Choix de l’espace",
    "jobs" to "Offres et filtres",
    "detail" to "Détail d’une offre",
    "applications" to "Suivi des candidatures",
    "review" to "Revue de candidature",
    "cv" to "Espace CV",
    "gps" to "Career GPS",
    "gap" to "Career Gap",
    "readiness" to "Career Readiness",
    "radar" to "Opportunity Radar",
    "journey" to "Career Journey",
    "campus" to "Campus",
    "communities" to "Communautés",
    "events" to "Événements",
    "deals" to "Bons plans",
    "mobility" to "Suivi Mobility",
    "settings" to "Paramètres partenaire",
    "loading" to "Chargement",
    "error" to "Erreur de chargement"
)
private fun demoRow(id:String,category:String,title:String,detail:String,href:String?=null) =
    NativeB6Row(id,category,title,detail,href,null,null)
private fun demoCatalog(screen:String):NativeB6Catalog = when(screen) {
    "campus" -> NativeB6Catalog("/campus",listOf(
        demoRow("demo-campus-1","INTERNSHIP","Stage en communication","Douala · 3 mois","/jobs/demo-3?source=recruiter"),
        demoRow("demo-campus-2","ALTERNANCE","Assistant projet","Yaoundé · Entreprise fictive")
    ),false,true,false,"Campus · Démonstration","Opportunités fictives")
    "communities" -> NativeB6Catalog("/communities",listOf(
        demoRow("demo-community-1","COMMUNITY","Talents du numérique","Échanges et entraide · fictif"),
        demoRow("demo-community-2","COMMUNITY","Entrepreneuriat","Réseau professionnel · fictif")
    ),false,true,false,"Communautés · Démonstration","Données fictives")
    "events" -> NativeB6Catalog("/events",listOf(
        demoRow("demo-event-1","EVENT","Forum des métiers","Douala · événement fictif"),
        demoRow("demo-event-2","EVENT","Atelier CV","Yaoundé · événement fictif")
    ),false,true,false,"Événements · Démonstration","Aucun événement réel")
    "deals" -> NativeB6Catalog("/bons-plans",listOf(
        demoRow("demo-deal-1","FORMATION","Atelier de préparation","Exemple de bon plan"),
        demoRow("demo-deal-2","SERVICE","Accompagnement professionnel","Exemple fictif")
    ),false,true,false,"Bons plans · Démonstration","Données fictives")
    "mobility" -> NativeB6Catalog("/bons-plans/mobility/talent/status",listOf(
        demoRow("route-depart","ROUTE_POINT","Yaoundé","{\"lat\":3.8480,\"lng\":11.5021}"),
        demoRow("route-arrivee","ROUTE_POINT","Douala","{\"lat\":4.0511,\"lng\":9.7679}"),
        demoRow("step-0","DONE","Demande reçue","Exemple"),
        demoRow("step-1","STEP","Vérification","Exemple"),
        demoRow("step-2","STEP","Financement","Aucun financement réel")
    ),false,true,false,"Mobility · Démonstration","Trajet fictif · Yaoundé → Douala")
    "settings" -> NativeB6Catalog("/partner/settings",listOf(
        demoRow("native-theme","THEME","Apparence","system"),
        demoRow("native-language","LANGUAGE","Langue","fr"),
        demoRow("native-password","SECURITY","Changer mon mot de passe","Aucun compte connecté"),
        demoRow("native-signout","SIGNOUT","Se déconnecter","Aucun compte connecté")
    ),false,true,false,"Paramètres · Démonstration","Aucune action sur un compte réel")
    "loading" -> NativeB6Catalog("/campus",emptyList(),false,false,false,"Chargement · Démonstration","",loading=true)
    else -> NativeB6Catalog("/campus",emptyList(),false,false,false,"Erreur · Démonstration","Exemple d’un état de chargement en échec.",loadFailure=true)
}

@Composable private fun DesignDemoGallery() {
    val context=LocalContext.current
    val osMotion=remember { runCatching { Settings.Global.getFloat(context.contentResolver,Settings.Global.ANIMATOR_DURATION_SCALE,1f)>0f }.getOrDefault(false) }
    var screen by rememberSaveable { mutableStateOf("gallery") }
    var theme by rememberSaveable { mutableStateOf("system") }
    var lang by rememberSaveable { mutableStateOf("fr") }
    var motion by rememberSaveable { mutableStateOf(osMotion) }
    var bonus by remember { mutableStateOf(true) }
    var offerIndex by rememberSaveable { mutableIntStateOf(0) }
    var offers by remember { mutableStateOf(demoOffers) }
    var notice by remember { mutableStateOf("") }
    val portrait=remember { runCatching { context.assets.open("ecosystem/talent-20.jpg").use { BitmapFactory.decodeStream(it)?.asImageBitmap() } }.getOrNull() }
    val back:()->Unit={ screen="gallery";notice="" }
    val localAction:(String)->Unit={ notice="Action de démonstration uniquement : "+it }
    val openOffer:(String)->Unit={ route ->
        offerIndex=offers.indexOfFirst{NativeJobsContract.route(it)==route}.coerceAtLeast(0);screen="detail"
    }
    val go:(String)->Unit={ route ->
        screen=when(route.substringBefore("?")){
            "/dashboard"->"home";"/jobs"->"jobs";"/candidatures"->"applications";"/talent/cvs"->"cv";
            "/career-os","/career-gps"->"gps";"/career-gap"->"gap";"/readiness"->"readiness";
            "/opportunity-radar"->"radar";"/career-journey"->"journey";"/ai/companion"->"jia";
            "/ecosystem"->"ecosystem";"/campus"->"campus";"/communities"->"communities";"/events"->"events";
            "/bons-plans"->"deals";"/bons-plans/mobility"->"mobility";"/settings","/talent/settings"->"settings";else->"gallery"
        }
        if(route.startsWith("/jobs/"))openOffer(route)
    }
    val careerAction:(String)->Unit={ action -> when(action){
        "careerOs","careerGps"->screen="gps";"careerGap"->screen="gap";"careerReadiness"->screen="readiness";
        "careerRadar"->screen="radar";"careerJourney"->screen="journey";"primaryCta"->screen="journey";
        "secondaryCta"->screen="jobs";else->back()
    }}
    BackHandler(enabled=screen!="gallery",onBack=back)
    AlphaDesignTheme(theme,motion=motion&&osMotion) {
        Surface(Modifier.fillMaxSize(),color=MaterialTheme.colorScheme.background){
            Column(Modifier.fillMaxSize().safeDrawingPadding()){
                Row(Modifier.fillMaxWidth().padding(horizontal=12.dp,vertical=4.dp),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                    TextButton(onClick=back){Text("Galerie")}
                    Text("DÉMO HORS LIGNE",modifier=Modifier.weight(1f).padding(top=14.dp),style=MaterialTheme.typography.labelMedium,color=MaterialTheme.colorScheme.primary)
                    TextButton(onClick={theme=if(theme=="dark")"light" else "dark"}){Text(if(theme=="dark")"Clair" else "Sombre")}
                }
                if(notice.isNotEmpty())Text(notice,Modifier.padding(horizontal=16.dp,vertical=4.dp),style=MaterialTheme.typography.bodySmall)
                Box(Modifier.weight(1f).fillMaxWidth()){
                    when(screen){
                        "gallery" -> Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                            AlphaImmersiveHeading("JOBLY · Design natif","Véritables écrans Jetpack Compose, données fictives. Aucun compte ni réseau. Portrait d’illustration fourni dans le dépôt, non détouré.")
                            Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
                                FilterChip(selected=lang=="fr",onClick={lang="fr"},label={Text("FR")})
                                FilterChip(selected=lang=="en",onClick={lang="en"},label={Text("EN")})
                                FilterChip(selected=motion&&osMotion,onClick={motion=!motion},enabled=osMotion,label={Text("Animations")})
                            }
                            demoScreens.forEach{(id,label)->AlphaImmersiveCard(onClick={screen=id;notice=""},modifier=Modifier.fillMaxWidth()){
                                Text(label,Modifier.padding(16.dp),style=MaterialTheme.typography.titleMedium)
                            }}
                        }
                        "home" -> NativeTalentHomeScreen(NativeTalentHomeData(firstName="Talent Démo",offers=128,applications=12,completion=78,recommendations=offers.map{NativeTalentOffer(it.id,it.source,it.title,it.company,it.location,it.match)},portrait=portrait,cutout=false,welcomeBonus=if(bonus)"Exemple de message de bienvenue" else null),lang,go,{screen="jobs"},{bonus=false},onClose=back,motion=motion&&osMotion)
                        "login" -> NativeLoginScreen(NativeLoginState("demo",activation=true,recovery=true),motion&&osMotion,{_,_,_->localAction("Connexion désactivée")},back,{localAction("Authentification désactivée")})
                        "jia" -> NativeJiaWelcomeScreen(lang,motion&&osMotion,{screen="ecosystem"},back)
                        "ecosystem" -> NativeEcosystemScreen(false,{screen="home"},lang)
                        "jobs" -> NativeJobsScreen(NativeJobsData(offers,offers.size,basketCount=offers.count{it.inBasket==true}),lang,openOffer,{localAction("Fin de la liste")},back,onAction={action,route->
                            offers=offers.map{offer->if(NativeJobsContract.route(offer)!=route)offer else when(action){
                                "save"->offer.copy(saved=true);"unsave"->offer.copy(saved=false);"basketAdd"->offer.copy(inBasket=true);"basketRemove"->offer.copy(inBasket=false);else->offer
                            }}
                        })
                        "detail" -> NativeJobDetailScreen(NativeJobDetailData(offers[offerIndex.coerceIn(0,offers.lastIndex)],companyDescription="Entreprise fictive. Exemple pour juger le rendu.",facts=listOf("Temps plein","Douala"),sections=listOf(NativeJobDetailSection("mission","Missions","bullets",listOf("Coordonner les projets","Analyser les résultats","Collaborer avec l’équipe"))),criteria=listOf(NativeJobCriterion("demo-skill","Communication","MATCH",92,true)),confidence=86,canApply=false,saved=false,canShare=false),lang,back,{screen="jobs"},onAction={localAction(it)})
                        "applications" -> NativeApplicationTimelineScreen(NativeApplicationTimelineData("demo-app","Responsable marketing digital","Entreprise fictive A","SUBMITTED","2026-12-01T08:00:00.000Z","2026-12-02T08:00:00.000Z","2026-12-03T08:00:00.000Z",null),lang,back,onReview={screen="review"},onAction={action,_->localAction(action)})
                        "review" -> NativeApplicationReviewScreen(NativeApplicationReviewData("demo-app","Responsable marketing digital","Entreprise fictive A","PREPARED","INTERNAL",true,true,true),lang,back)
                        "cv" -> NativeCvHubScreen(lang,{localAction(it)},draft=mapOf("fullName" to "Talent Démo","headline" to "Chef de projet · exemple","email" to "demo@example.invalid","phone" to "","summary" to "Profil fictif pour tester le rendu.","skills" to "Gestion de projet\nCommunication","experience" to "Entreprise fictive — mission exemple","education" to "Formation de démonstration"),onEdit={action,_->localAction(action)})
                        "gps","gap","readiness","radar" -> {
                            val rows=when(screen){
                                "gps"->listOf(NativeCareerRow("Mettre à jour le CV","Exemple de mission",null,true),NativeCareerRow("Préparer un entretien","Exemple de mission",null,false))
                                "gap"->listOf(NativeCareerRow("Gestion de projet",null,null,null),NativeCareerRow("Analyse de données",null,null,null))
                                "readiness"->listOf(NativeCareerRow("Compétences",null,85.0,null),NativeCareerRow("Expérience",null,72.0,null))
                                else->emptyList()
                            }
                            NativeCareerProjectionScreen(NativeCareerProjection(screen,if(screen=="radar")null else 78.0,2,4,3,"Démonstration : préparer un entretien",rows,false,if(screen=="radar")offers.map{NativeRadarOffer(it.id,it.source,it.title,it.company,it.location,it.contract,it.remote,it.match?.toDouble(),null)} else emptyList(),listOf("Objectif fictif"),"Douala",3),lang,careerAction,openOffer)
                        }
                        "journey" -> NativeCareerJourneyScreen(NativeCareerJourneyData(78,3,2,1,false,"Préparer le prochain entretien",listOf(NativeJourneyMission("demo-m","Actualiser le CV","Exemple","IN_PROGRESS",65)),listOf(NativeJourneyGoal("demo-g","Trouver un emploi","Objectif fictif"))),lang,careerAction,{localAction(it)})
                        else -> NativeB6CatalogScreen(demoCatalog(screen),lang,{action,value->
                            when(action){
                                "web","closed","catalogRefresh"->back()
                                "jobs"->screen="jobs";"cv"->screen="cv";"campus"->screen="campus";"events"->screen="events";"community"->screen="communities";"mobility"->screen="mobility"
                                "partnerTheme"->if(value in setOf("light","dark","system"))theme=value
                                "partnerLanguage"->if(value in setOf("fr","en"))lang=value
                                "navigate"->go(value)
                                else->localAction(action)
                            }
                        })
                    }
                }
            }
        }
    }
}
