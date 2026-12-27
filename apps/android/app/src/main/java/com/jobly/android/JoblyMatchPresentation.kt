package com.jobly.android

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp
import org.json.JSONObject

internal fun deskPercent(row:JSONObject):Int? {
    val value = row.opt("matchPercent")
    val number = when(value) {
        is Number -> value.toDouble()
        is String -> value.trim().toDoubleOrNull()
        else -> null
    } ?: return null
    return number.takeIf { it in 0.0..100.0 && it % 1.0 == 0.0 }?.toInt()
}

internal fun deskReason(value:String,t:DeskLanguage):String = when(val label=value.trim()){
    "Métier cible correspondant" -> t(label,"Target role")
    "Ville souhaitée" -> t(label,"Preferred city")
    "Contrat souhaité" -> t(label,"Preferred contract")
    "Télétravail compatible" -> t(label,"Remote work preference")
    "Expérience suffisante" -> t(label,"Experience requirement met")
    else -> label
}

@Composable internal fun DeskMatchGauge(row:JSONObject,t:DeskLanguage) {
    val percent=deskPercent(row)
    if(percent==null){
        Text(t("Compatibilité non renseignée","Match score unavailable"),
            style=MaterialTheme.typography.bodyMedium,color=MaterialTheme.colorScheme.onSurfaceVariant)
        return
    }
    val target=percent/100f
    key(row.optString("id")){
        val progress by animateFloatAsState(target,if(LocalAlphaMotion.current) tween(240) else androidx.compose.animation.core.snap(),label="match")
        Column(verticalArrangement=Arrangement.spacedBy(6.dp),modifier=Modifier.padding(vertical=4.dp)){
            Text(t("Compatibilité","Match")+" · "+percent+" %",style=MaterialTheme.typography.labelLarge)
            LinearProgressIndicator(progress={progress},modifier=Modifier.fillMaxWidth().height(6.dp).clearAndSetSemantics{})
        }
    }
}

internal fun emptyDeskHint(page:Desk,t:DeskLanguage):String = when(page) {
    Desk.JOBS -> t("Aucune offre à afficher sur cette page. Consultez aussi le radar des offres.","No jobs on this page. You can also check the job radar.")
    Desk.MATCH -> t("Vérifiez le métier, la ville et le contrat souhaités dans votre profil.","Check the role, city and contract preferences in your profile.")
    Desk.OFFERS -> t("Créez une offre pour suivre ses consultations et ses candidatures.","Create a job to track views and applications.")
    Desk.PEOPLE -> t("Seuls les profils visibles par votre organisation sont affichés.","Only profiles visible to your organization appear here.")
    Desk.EVENTS -> t("Les prochains événements seront indiqués ici avec leur date.","Upcoming events will appear here with their dates.")
    Desk.SUPPORT -> t("Ouvrez une demande pour contacter l’assistance et suivre sa réponse.","Start a request to contact support and track the reply.")
    Desk.CASES -> t("Les demandes à traiter apparaîtront ici.","Requests awaiting review will appear here.")
    Desk.JOURNEY -> t("Ajoutez un objectif pour suivre votre progression.","Add a goal to track your progress.")
    Desk.RADAR -> t("Aucune correspondance parmi les offres observées.","No matches among the jobs reviewed.")
    Desk.SECURITY, Desk.RSET -> t("Aucun appareil répertorié pour ce compte.","No devices listed for this account.")
    Desk.CODES -> t("Créez un code pour définir les conditions de la promotion.","Create a code to set the terms of a promotion.")
    Desk.GROUPS -> t("Les communautés accessibles avec ce compte apparaîtront ici.","Communities available to this account will appear here.")
    Desk.DEALS -> t("Aucun bon plan à afficher pour le moment.","No deals to show right now.")
    Desk.MODERATION -> t("Aucun signalement à examiner.","No reports to review.")
    else -> ""
}
