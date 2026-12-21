# Jobly Android — preuve Career de la branche QA, 21 décembre 2026

Source : HEAD Android `25a3278254e44e6da6dfdfd5ca87a8dff3863cee`, branche de travail inchangée. Périmètre : Android natif, sans modification Web/PWA/backend/main ni publication.

## État de récupération : preuve sur le candidat 8a47ab10

Le correctif `c14a833e` refuse de clôturer/renvoyer en état en attente et expose la distinction FR/EN attente, rejet, incertitude. Le premier run [50765722566](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50765722566) n'a produit ni XML ni APK. La séparation préparation APK / exécution émulateur et l'archivage des diagnostics ont été introduits sans réduire les assertions.

[Run réussi 50768769157](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50768769157), SHA `8a47ab104022fd800fc3d3eeb6c606b3b3187c70` : XML vérifié, 167 tests, 0 échec/erreur/ignoré. Classe Career six cas réussis : GPS, Gap, Readiness, Radar, lecture de preuve et objectif explicite, refus de clôture ou renvoi prématurés. Émulateur API 35 sur fixtures. Douze PNG contrôlés structurellement, pas de revue visuelle exhaustive. [APK debug testé, archivé sans recompilation](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50768769157/artifacts/17424283269). Aucun APK commercial ni matériel physique.

## Brouillon après annulation : candidat distinct f613e1a7

`f613e1a7d57ab014ee337e81da4e69ffb585fe21` : confirmation annulée d'un objectif, d'une mission ou d'une déclaration revient au formulaire déjà rempli sans mutation ; l'intention doit toujours être confirmée explicitement. Rejouer la recette sur ce candidat : [50770412489](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50770412489), terminé en succès. XML relu : **167 tests, 0 échec, 0 erreur, 0 ignoré**. Les six scénarios Career ont réussi, dont le cas de création d’objectif avec retour au texte du brouillon après annulation, absence de mutation avant confirmation explicite, puis résultat émis. 12/12 PNG structurellement valides ; [APK debug instrumenté archivé sans rebuild](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50770412489/artifacts/17423964517). Le test couvre le brouillon d’objectif en fixture ; mission et déclaration utilisent la même logique mais ne sont pas déclarées qualifiées individuellement par cette assertion. Aucune preuve hébergée, visuelle exhaustive ou matérielle déduite.

Reste : parité des actions et de leur transport authentifié natif, reprise réseau/session, preuves visuelles et accessibilité sur cinq pages, contre-recette appareil si nécessaire. La vague Career ne passe pas au vert global sur les seuls tests de fixtures. Aucun changement de statut des autres vagues ou des 65 routes à migrer.

## Readiness : conservation des justificatifs dépliés

Candidat `32fab43b58d1e593b479953653dd5f877279f3b5`. La liste Compose conserve l’ouverture d’une dimension lorsque la ligne quitte la fenêtre puis revient. L’état est éphémère et rattaché aux données de la projection ; aucune mise en cache durable ni envoi. Le repli explicite retire l’état de cette dimension.

[Campagne 50774850693](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50774850693) terminée en succès sur API 35. [Rapport XML 17426761833](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50774850693/artifacts/17426761833) relu : 168 tests, zéro erreur, échec ou ignoré. `readinessEvidenceSurvivesLazyScrollAndCanBeClosed` vérifie l’ouverture, le passage à la 22e dimension, le retour et le repli, sur des données fictives. Cette recette ne démontre ni la restauration après mort du processus, ni une lecture hébergée réelle, ni la couverture des variantes restantes de Career. L’APK debug de preuve est archivé sur la CI et non livré. Aucun changement Web/PWA, main ou production.


## Bulk 2 — retour système depuis les destinations Career Android

Le retour système des cinq écrans Career appelait explicitement l'action « web ». Il passe maintenant par l'antécédent de son onglet confirmé dans le modèle Android (Carrière pour GPS/Gap/Readiness/Journey, Offres pour Radar). Un second retour sans acquittement ne renvoie pas la même demande ; la temporisation d'une ancienne demande ne libère pas la suivante. Aucun changement Web, compte, droit ni mutation métier.

NativeCareerBackStackTest vérifie les cinq destinations, l'aperçu logique sans mutation, la pile, les retours répétés, l'indépendance des onglets et le changement d'identité. Les 12 PNG Compose et recettes existantes du même candidat restent exigés. Le vrai geste prédictif Android, l'enchaînement via un compte hébergé et la sortie complète du bridge WebView ne sont pas qualifiés par cette campagne. Le déclenchement du retour n'utilise plus l'action de bascule Web, sans modifier les autres chemins explicites.


## Bulk 2 — fenêtre Career et véritable geste retour

La pile NavDisplay visible hors de Career et le dispatcher MainActivity n'étaient pas la fenêtre de réception des écrans Career : ce sont des Dialog sécurisés. La fenêtre commune conserve SecureOn et reçoit la progression système API 34+ ; l'annulation restaure le facteur visuel sans changer de route ni de tâche ; la validation emploie le même retour natif approuvé que l'Activity. Journey conserve le retour local du récapitulatif vers le brouillon. Sur les anciennes versions, le retour du Dialog appelle ce même point d'entrée, sans animation simulée.

Le banc API35 est repris de la recette native Loyable / NAXA Services. Il qualifie l'écran Readiness dans un vrai Dialog avec données fictives et navigation locale : témoin du geste distribué par Android, progression mesurée dans la fenêtre, annulation conservant le justificatif ouvert, validation de retour une seule fois, aucun appel de mutation. Les 12 PNG de composition synthétique restent séparés des fenêtres SecureOn et sont exigés sur le même candidat. Le système gestuel est configuré uniquement dans l'émulateur CI. Ce n'est ni une preuve de compte réel ni une preuve gestuelle sur les quatre autres destinations Career, encore ouvertes.
