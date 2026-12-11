package com.jobly.android

import android.net.Uri
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

internal data class NativePublicSection(val heading: String, val body: String)
internal data class NativePublicDocument(val title: String, val date: String?, val sections: List<NativePublicSection>, val note: String?)

internal object NativePublicRoutes {
    val documents = mapOf(
    "/legal/privacy" to NativePublicDocument("Politique de confidentialité", "Dernière mise à jour : 11 septembre 2026", listOf(
        NativePublicSection("1. Données traitées", "Selon les fonctionnalités utilisées, JOBLY peut traiter des informations de compte telles qu'un numéro de téléphone, une adresse e-mail, un nom ou des informations nécessaires au profil professionnel. Les données techniques indispensables au fonctionnement et à la sécurité du service peuvent également être traitées."),
        NativePublicSection("2. Finalités", "Les données sont utilisées pour créer et sécuriser le compte, authentifier l'utilisateur, fournir les fonctionnalités de recherche d'emploi et d'accompagnement, personnaliser l'expérience, prévenir les abus et assurer le fonctionnement technique de JOBLY."),
        NativePublicSection("3. Authentification", "JOBLY peut utiliser une authentification par téléphone, e-mail ou un fournisseur externe tel que Google lorsque cette option est activée. Le mot de passe n'est pas enregistré dans le stockage local du navigateur."),
        NativePublicSection("4. Stockage local", "Pour améliorer le retour sur l'application, JOBLY peut mémoriser localement certaines informations non sensibles, notamment le numéro de téléphone nécessaire au Smart Return. Le mot de passe n'est pas mémorisé localement par cette fonctionnalité."),
        NativePublicSection("5. Prestataires", "Certaines données peuvent être traitées par des prestataires techniques utilisés pour l'hébergement, l'authentification, la base de données ou les fonctionnalités du service. JOBLY cherche à limiter les données transmises à ce qui est nécessaire à chaque fonction."),
        NativePublicSection("6. Conservation", "Les données sont conservées pendant la durée nécessaire aux finalités pour lesquelles elles sont traitées, sous réserve des obligations légales applicables. Les périodes précises de conservation seront documentées à mesure que les fonctionnalités de production seront finalisées."),
        NativePublicSection("7. Droits", "Selon le droit applicable, l'utilisateur peut disposer de droits d'accès, de rectification, d'effacement, de limitation, d'opposition ou de portabilité. Une demande peut être adressée au canal de contact officiellement communiqué par JOBLY."),
        NativePublicSection("8. Sécurité", "JOBLY applique des mesures techniques et organisationnelles raisonnables pour protéger les données. Aucune transmission ou infrastructure sur Internet ne peut toutefois être garantie comme absolument invulnérable."),
        NativePublicSection("9. Contact et identité du responsable", "L'identité juridique complète du responsable du traitement, son adresse et son adresse e-mail de confidentialité doivent être ajoutées avant la mise en production commerciale définitive.")
    ), "Document produit pour la version actuelle de JOBLY. Il doit être relu et complété avec les informations juridiques de l'exploitant et les périodes de conservation définitives avant une exploitation commerciale."),
    "/legal/terms" to NativePublicDocument("Conditions d'utilisation", "Dernière mise à jour : 11 septembre 2026", listOf(
        NativePublicSection("1. Objet", "JOBLY est une plateforme d'accompagnement de carrière qui permet notamment de consulter des opportunités professionnelles et d'utiliser des fonctionnalités d'aide à la recherche d'emploi. Les présentes conditions encadrent l'accès et l'utilisation du service."),
        NativePublicSection("2. Création et sécurité du compte", "L'utilisateur fournit des informations exactes et à jour. Il est responsable de la confidentialité de son mot de passe et des actions réalisées depuis son compte. Un compte ne doit pas être partagé avec une autre personne."),
        NativePublicSection("3. Utilisation acceptable", "Il est interdit d'utiliser JOBLY pour usurper une identité, publier du contenu frauduleux, contourner les mesures de sécurité, perturber le service, collecter massivement des données ou porter atteinte aux droits d'autrui."),
        NativePublicSection("4. Offres et accompagnement", "JOBLY peut présenter des offres, recommandations ou contenus générés ou assistés par intelligence artificielle. Ces informations sont fournies comme aide à la décision et ne constituent pas une garantie d'embauche, de rémunération ou de résultat."),
        NativePublicSection("5. Disponibilité", "JOBLY peut évoluer, être temporairement indisponible ou faire l'objet de maintenance. Certaines fonctionnalités peuvent être ajoutées, modifiées ou retirées."),
        NativePublicSection("6. Contenu utilisateur", "L'utilisateur conserve ses droits sur les contenus qu'il fournit et autorise JOBLY à les traiter dans la mesure nécessaire au fonctionnement du service. L'utilisateur garantit qu'il dispose des droits nécessaires sur les contenus transmis."),
        NativePublicSection("7. Suspension ou suppression", "JOBLY peut limiter ou suspendre l'accès à un compte en cas d'utilisation abusive, frauduleuse ou contraire aux présentes conditions. L'utilisateur peut demander la suppression de son compte selon les modalités proposées dans le service."),
        NativePublicSection("8. Évolution des conditions", "Les présentes conditions peuvent être mises à jour lorsque le service évolue. La date de dernière mise à jour est affichée en haut de cette page."),
        NativePublicSection("9. Contact", "Pour toute question relative à ces conditions, utilisez le canal de contact officiellement communiqué par JOBLY. Les coordonnées juridiques de l'exploitant seront précisées avant la mise en production commerciale.")
    ), "Document produit pour la version actuelle de JOBLY. Il doit être relu et complété avec l'identité juridique de l'exploitant, ses coordonnées et le droit applicable avant une exploitation commerciale définitive."),
    "/download" to NativePublicDocument("Jobly, partout avec vous.", null,
        listOf(NativePublicSection("", "JOBLY est installé sur cet appareil. Retrouvez vos opportunités, votre carrière et vos candidatures directement dans l’application.")), null),
    "/decouvrir-jobly" to NativePublicDocument("Cette candidature a été préparée avec Jobly.", null,
        listOf(NativePublicSection("", "Jobly est le Career OS qui aide les talents à préparer, personnaliser et suivre leurs candidatures tout en gardant la décision finale entre leurs mains.")), null)
    )
    // Exact, same-origin, query-free public pages only; never intercept protected or external destinations.
    fun resolve(url: String, origin: String): String? {
        val uri = Uri.parse(url)
        if (uri.scheme != "https" || uri.userInfo != null ||
            uri.scheme + "://" + uri.encodedAuthority != origin ||
            uri.encodedQuery != null || uri.encodedFragment != null) return null
        return uri.encodedPath?.takeIf { it in documents || NativePublicPassContract.code(it)!=null }
    }
}

@Composable internal fun NativePublicPage(route: String, onHome: () -> Unit, modifier: Modifier = Modifier) {
    val document = NativePublicRoutes.documents.getValue(route)
    Surface(modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
            LazyColumn(Modifier.widthIn(max = 780.dp).fillMaxWidth(),
                contentPadding = PaddingValues(horizontal = 24.dp, vertical = 24.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)) {
                item {
                    Image(painterResource(R.drawable.jobly_official_wordmark), "JOBLY",
                        Modifier.width(128.dp).height(44.dp))
                    Spacer(Modifier.height(8.dp))
                    TextButton(onClick = onHome, modifier = Modifier.heightIn(min = 48.dp)) {
                        Text("← Retour à JOBLY")
                    }
                    Text(document.title, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineLarge)
                    document.date?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                }
                items(document.sections.size) { index ->
                    val section = document.sections[index]
                    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        shape = MaterialTheme.shapes.large, modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (section.heading.isNotBlank()) Text(section.heading, Modifier.semantics { heading() },
                                style = MaterialTheme.typography.titleMedium)
                            Text(section.body, style = MaterialTheme.typography.bodyLarge)
                        }
                    }
                }
                document.note?.let { note -> item { Text(note, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) } }
                if (route == "/download") item {
                    Button(onClick = onHome, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Ouvrir JOBLY") }
                }
                if (route == "/decouvrir-jobly") item {
                    Button(onClick = onHome, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Découvrir Jobly →") }
                }
                item { Spacer(Modifier.height(8.dp)) }
            }
        }
    }
}
