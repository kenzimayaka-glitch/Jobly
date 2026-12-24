# Jobly Android • Continuité du 24 décembre 2026

**La migration des 117 destinations reste ouverte.** Reprendre sur [la branche QA](https://github.com/kenzimayaka-glitch/Jobly/tree/qa/jobly-bulk3-native-application-20261221) avec le [code 9adf1ddc](https://github.com/kenzimayaka-glitch/Jobly/commit/9adf1ddcb9aed69417e77b10b69e50451a742c73). Les ajouts sont réservés à la recette. Aucune fusion applicative dans main, aucune modification de JOBLY-PROD, aucun paiement ni APK commercial.

Le [registre des 117 destinations](JOBLY-117-QA-20261224.md) indique l’accès et la prochaine preuve attendue pour chaque ligne. Il complète le [registre initial](native-route-register-20261210.json) sans reclasser les parcours hybrides. Le [bilan précédent](https://github.com/kenzimayaka-glitch/Jobly/blob/dcecfdcc2b1b273f4b633694262e3f0c3a124952/docs/design/JOBLY-BULKS-20261224.md) est conservé pour l’historique.

## Résultats Android

| Campagne | Résultat vérifié | Portée |
|---|---|---|
| [Globale, API 35](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51506412927) | 191/191, aucun ignoré | [190 tests](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51506412927/artifacts/17736356735) et [1 test de retour prédictif](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51506412927/artifacts/17734324707). Deux émulateurs Pixel 6, rapports XML contrôlés. |
| [Career Journey](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51504580346) | 190/190 | Candidat applicatif 9adf1ddc. |
| [Candidature et suivi](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51504580342) | 10/10 | Suite ciblée sur le même candidat. |
| [Contrats serveur et contrôles statiques](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51506412927/job/159177070448) | 16/16 et 2/2 | Services simulés et vérification du code. |

Le [workflow de contrôle](https://github.com/kenzimayaka-glitch/Jobly/commit/1735916b1a38382b841281318aca40144794b3be) est le seul fichier modifié après le candidat applicatif `9adf1ddc`. Sa [première campagne globale](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51504580347) avait rendu 190/191, avec expiration de l’attente du focus sur l’activité vide. Les deux sélections complémentaires `class` et `notClass` tournent en parallèle sur deux émulateurs distincts. Le contrôle XML exige le test de geste seul dans le premier rapport et au moins 190 autres dans le second, sans échec, erreur ou test ignoré.

Le [test de rendu](../../apps/android/app/src/androidTest/java/com/jobly/android/DeskRenderTest.kt) instancie chaque écran de menu avec un transport simulé, en français clair et en anglais sombre. Les 36 entrées Talent, 15 recruteur, 11 partenaire et 15 admin représentent 77 couples rôle et écran, soit 154 rendus pour 69 chemins distincts. Il vérifie l’affichage et le chargement initial avec des listes vides. Les actions, la fidélité graphique et les données réelles requièrent des preuves distinctes. L’alias d’offre et les liens partagés sont saisis manuellement. L’entrée J’IA accepte du texte copié. L’intégration des intents Android reste ouverte.

Pour contrôler la cohérence du registre, exécuter `node --test scripts/jobly-direct-coverage.test.mjs` à la racine. Les quatre contrôles locaux vérifient le rapprochement avec le maître, les rôles, l’absence de plusieurs appels WebView ou de persistance dans les quatre nouveaux fichiers et les empreintes de référence.

Les campagnes se recoupent. Ne pas additionner les tests. L’origine `https://jobly.test` ne dessert pas les services réels. L’APK de la CI sert aux tests. Le serveur par défaut est exclu de l’accès direct. Le bouton « Connexion Android directe » du formulaire natif de débogage, hors accès restreint, ouvre le nouvel espace. La session utilise les API HTTPS, conserve son jeton en mémoire et le supprime à la sortie. L’entrée historique et les parcours qui utilisent WebView demeurent dans l’application.

L’échec initial de confirmation du code e-mail est corrigé dans la recette simulée. Les assertions finales ont été conservées. Une autre instabilité est apparue pendant l’essai du geste système, d’abord à l’acquisition du focus puis pendant la mesure du geste témoin. L’attente du focus a été synchronisée. Après un [échec du témoin sur 3405ad3f](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51502515584), le témoin sur activité vide dispose de trois essais maximum. Les gestes réels d’annulation et de validation dans Jobly restent chacun exécutés une seule fois. [Le candidat 9ccaaa5a](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51501955347) a réussi 186/186, [Career](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51501955307) 185/185 et [candidatures](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51501955388) 10/10. Il reste un point de comparaison, antérieur aux liens partagés et à la nouvelle matrice de rendu.

## Travaux à poursuivre sans reprendre les acquis

| Bulk | Ajouts et vérifications | Limites et prochaine action |
|---|---|---|
| 02 | Session directe, droits par rôle, notifications, appareils, profil, CV, offres et suivi ATS. Consultation hors ligne limitée aux derniers titres en mémoire. | Raccorder les huit écrans partiels hors nouvel espace. Préserver les piles, filtres, brouillons et reprises après arrêt du processus. Remplacer le démarrage hybride après contrôle de parité. |
| 03 | Le nouvel espace compte 69 destinations de menu et 14 autres accès. Sur 64 anciens replis Web, 45 ont une entrée et 10 ont une prise en charge complémentaire. | Les 9 replis restants sont en tête du registre. Compléter les actions des vues en lecture seule et qualifier les 20 écrans Compose historiques, dont trois recoupent le nouveau menu. |
| 04 | Extension des contrôles SQL et des tests de reçu. | Fermer les quatorze scénarios ci-dessous sur une API isolée du même candidat. |
| 05 | 117 couples route et source vérifiés. Les 24 contenus de référence ont été retrouvés. | Comparer les écrans filmés aux références. Reprendre le portrait et le menu Talent dans l’espace direct. Vérifier thèmes croisés, grandes polices, TalkBack, cibles tactiles, animation réduite, transitions et performances. |
| 06 | GitHub Actions exécute les trois suites. Les contrats serveur et l’activation simulée ont été contrôlés. | Terminer l’intégration métier puis le contre-audit, les essais sur téléphone et la vérification de signature de l’APK. |

## Dépendance d’intégration

JOBLY-E2E répond en SQL. La [migration](../../supabase/JOBLY-E2E-ANDROID-OFFERS.sql) y était déjà présente. La branche QA ne dispose pas d’un déploiement isolé attesté avec les variables serveur E2E. La preview historique `e2e/recette` correspond à un autre commit. Ne pas utiliser de secrets génériques de production. Vérifier l’identité de la base, les comptes de test, le stockage privé et l’origine avant d’activer `JOBLY_ANDROID_OFFER_QA` et `NEXT_PUBLIC_JOBLY_ANDROID_OFFER_QA` sur cet hôte. Compiler ensuite le même code avec l’URL QA attestée. Aucune action de cette passe sur le projet NAXA+ Pilote Invitations, signalé en pause dans le bilan précédent.

## BULK 04 • Quatorze recettes du cahier

Le [test SQL](../../supabase/JOBLY-E2E-ANDROID-OFFERS-TEST.sql) a renvoyé `OK` dans JOBLY-E2E sous le rôle serveur. Les données synthétiques ont été annulées par `ROLLBACK`. Le document synthétique contient seulement un en-tête PDF. Les [tests serveur](../../scripts/jobly-offer-qa.test.mjs) utilisent des doublures. Aucun des quatorze parcours n’est qualifié de bout en bout sur cette base.

| Scénario | Ce qui est contrôlé | Preuve encore attendue sur l’hôte QA |
|---|---|---|
| VUE 01 | Rendu simulé accepté | Une fiche réellement visible émet une vue après affichage. |
| VUE 02 | Refus du signal sans rendu | Le défilement de la liste et le préchargement ne comptent aucune vue. |
| VUE 03 | Deux appels pour un Talent donnent une vue, un second Talent porte le total à deux. | Reconnexion, seconde fenêtre de 30 min et concurrence. |
| VUE 04 | Lecture limitée au propriétaire et absence de cumul entre deux offres. | Écrans de deux recruteurs indépendants, y compris après changement de compte. |
| VUE 05 | Compteur initial nul et libellé distinct si la métrique est absente. | Capturer zéro et service indisponible sur liste puis détail. |
| VUE 06 | Modifier la date de lecture de la candidature ne change pas les vues. | Comparer offres, candidatures reçues et dossiers ouverts sur les deux appareils. |
| APPLY 01 | Référence, horodatage, lien entre recruteur, offre, reçu et candidat contrôlés en base. | PDF privé réel, un seul appui, relecture Talent et ATS. |
| APPLY 02 | Rejeu séquentiel avec un nouvel identifiant, même reçu, une seule candidature. | Double appui simultané et reprise après perte de réponse. |
| APPLY 03 | Offre de plus de 60 jours et révision périmée refusées. | Fermer l’offre entre affichage et validation, puis changer de compte. |
| APPLY 04 | Mauvais rôle et CV tiers refusés, deuxième offre bloquée après épuisement du quota. | Vérifier les autorisations du stockage privé et la révocation en cours de session. |
| APPLY 05 | Profil incomplet, lettre requise, en-tête PDF invalide et quota nul refusés. | Parcours de complément des pièces et retour au bon dossier. |
| APPLY 06 | Canal externe exclu du dépôt direct dans le test serveur. | Tester Gmail, lien externe et WhatsApp sans faux accusé. |
| APPLY 07 | Réponse sans référence rejetée et échec réseau simulé. | Interrompre avant et après écriture, rouvrir puis réconcilier. |
| APPLY 08 | Contrats de base contrôlés sans appel IA payant. | Vérifier J’IA, personnalisation, crédits, notifications autorisées et historique ATS. |

## Références visuelles

Les préfixes SHA-256 des 24 contenus concordent avec le [prompt Jobly](JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md) et l’[index FAMILLE-NAXA](https://github.com/audreymendomo23-netizen/FAMILLE-NAXA/blob/b781a20b/docs/apps/campus237/PROMPT_MAITRE_UI_UX_ANDROID_CAMPUS237.md). Les deux premiers clips proviennent du [dossier VIDEOS](https://github.com/audreymendomo23-netizen/FAMILLE-NAXA/tree/2c617565019b9c737be7c36f7d68931b2d3dcb52/VIDEOS), les 22 autres du stockage du compte. Quatre images réparties sur chaque clip ont été examinées. Ce contrôle vérifie les références, sans établir la fluidité ni la fidélité des écrans livrés.

| Référence | Préfixe SHA-256 | Comparaison à filmer sur le candidat |
|---|---|---|
| 01 Build the Pizza | `2eda44aa93de` | Composition du dossier et aperçu du CV |
| 02 Clic Droit (10 animations) | `caf1325dd357` | Filtres, progression et gestes de confirmation |
| 03 Code & Chill OTP | `002723cfc6c5` | Confirmation OTP après réponse serveur |
| 04 Liquid Login | `35ea669fda52` | Changement de mode sans perdre la saisie |
| 05 Delete | `c48e7be84cca` | Révocation avec confirmation et annulation |
| 06 Dark Mode | `3466a38679cc` | Contrastes des thèmes et continuité du fond |
| 07 Live Tracking | `bc4a220f3790` | Suivi candidature et mobilité |
| 08 Design with Azhar Navigation | `387e29dd9964` | Navigation, retour et contexte |
| 09 Divan Raj | `aa9fd14895a3` | Ajustement du tableau aux petits écrans |
| 10 FideleFlow | `7328d1df825c` | Parrainage et activation |
| 11 Fidélia | `3911056cf37e` | Identifiant Jobly et accès au pass |
| 12 Flutter Billing POS | `a25cdc77c9fb` | Montants, validation et reçu simulé |
| 13 Ilias Miah | `41b30457bc4a` | Hiérarchie des indicateurs et des sources |
| 14 Kree8 Beauty Cream | `36ca79d273a4` | Portrait et profondeur au défilement |
| 15 Maxence | `8e9dcd638e92` | Scan et suivi de demande |
| 16 MINT Digital Studio | `1d4c2298cc0f` | Composition des écrans de synthèse |
| 17 Panthera | `4ff01ef2c802` | Preuve et confirmation d’une action |
| 18 Revoila | `ca0198ef5211` | Carte de parrainage et retour |
| 19 Sabir Doctor App | `524ee596c366` | Profil puis détail |
| 20 Flutter Lover SkillU | `cf8e024fea48` | Objectifs et formation Career |
| 21 Web Designer | `d2fc3569c1c2` | Typographie et priorité des actions |
| 22 Wueprey | `1b8afcb94ddd` | Appel à l’action de parrainage |
| 23 Zee Palm Booking App | `9c4bea52281b` | Passage de la liste à l’offre |
| 24 Zee Uber Eats | `00f9d5af46d5` | Recherche et suivi de dossier |
