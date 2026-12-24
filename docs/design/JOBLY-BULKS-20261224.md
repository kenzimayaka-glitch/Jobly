# Jobly Android • Continuité du 24 décembre 2026

**La validation fonctionnelle des 117 destinations reste ouverte.** Reprendre sur [la branche QA](https://github.com/kenzimayaka-glitch/Jobly/tree/qa/jobly-bulk3-native-application-20261221) avec le [candidat Android cebc088c](https://github.com/kenzimayaka-glitch/Jobly/commit/cebc088c93f3d1602be04cd9151fa18020b62d67). Le [bilan précédent](https://github.com/kenzimayaka-glitch/Jobly/blob/68755e404da6783458c5191185646a74f7c9c84f/docs/design/JOBLY-BULKS-20261224.md) conserve les résultats du candidat 9adf1ddc. La production, la branche principale et les paiements réels restent hors périmètre.

Le [registre de reprise](JOBLY-117-QA-20261224.md) recense **86 destinations de menu et 31 autres accès ou étapes**. Les 34 lignes précédemment hors espace direct sont maintenant rattachées à du code Android. Cela comprend des lectures seules, des liens saisis manuellement et des écrans limités à un cas précis. Le décompte des points d’entrée reste distinct de la parité fonctionnelle.

## Résultats de la campagne

| Campagne | Résultat | Portée |
|---|---|---|
| [Android QA](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51539236704) | 199/199 | 198 essais sur le premier émulateur et un essai du retour système sur le second. Aucun test ignoré. |
| [Career Journey](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51539236708) | 198/198 | Contrôle redondant des parcours Android sans le geste isolé. |
| [Candidature et suivi](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51539236896) | 10/10 | Série spécialisée à ne pas ajouter au total. |
| [Contrats serveur](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51539236704) | 31 + 2 | Accès, offres, prévisualisation, inventaire des routes, navigation et détail d’offre. |
| [Captures](#captures-et-périmètre-de-la-revue) | 536 images | Les 117 identifiants ont quatre variantes chacun. Plusieurs rôles utilisent les mêmes routes. |

Sur le candidat précédent, Maven Central a répondu 429 pendant la préparation du geste système. Un autre essai a dépassé 15 secondes après le clic de retour depuis le téléchargement. Le lanceur interrompt maintenant le chargement de la page publique à sa fermeture. Le test attend que la fenêtre soit active avant de déclencher un vrai clic. La précédente suite générale avait aussi dépassé son délai sur l’activation simulée. L’activation et la sortie du téléchargement passent sur les deux émulateurs des suites de 198 essais. Leurs rapports XML contiennent les mêmes 198 couples classe et méthode. Le troisième émulateur valide le geste isolé. Les résultats ne se cumulent pas entre campagnes.

## BULKS 02 à 06

| Lot | Changements de cette passe | Travail restant |
|---|---|---|
| 02 | Entrée Android de test indépendante du conteneur hybride, inscription par e-mail, activation, récupération, filtre de rôle et espace établissement limité. Recherche, filtre et page reviennent en mémoire dans la session. | Éprouver les courriels réels, l’inscription interrompue, les redirections OAuth/PKCE et le changement d’espace. Restaurer les brouillons après arrêt du processus sans conserver d’identifiants. |
| 03 | 17 nouvelles entrées de menu, relecture de candidature, accès aux listes officielles, création d’événement, lecture du paiement associé ou retrouvé par référence, démarches de mobilité et contrôle du pass. | Compléter les fonctions indiquées dans le registre. Vérifier notamment l’attribution effective du parrainage, les validations de paiement simulées, les exports, les pièces, les droits institutionnels et le contrôle assisté des formulaires. |
| 04 | CV PDF synthétique d’une page lisible, contrôle de propriété, test d’offre fermée, intervalle UTC précédent et absence d’accès direct aux reçus. | Qualifier les 14 scénarios sur Android connecté au serveur de recette selon le tableau ci-dessous. |
| 05 | Réemploi de l’accueil Talent, du menu et des recommandations dans la session directe. Portrait privé du seul compte, repli sans portrait, contrôle de taille, navigation et recherche. | Filmer la comparaison avec les 24 références, vérifier les textes résiduels, les thèmes et langues en combinaison inverse, TalkBack, les gestes, les cibles tactiles et les performances sur les appareils visés. |
| 06 | Contrôle du focus par fenêtre système, preuve de retour annulé et confirmé sur émulateur, contrôle des liens, reprise de lecture après panne simulée et purge de session. | Réception et reprise après interruption réelle, coupures pendant une écriture et qualification finale sur appareil. |

## Intégration et limites de sécurité

La compilation Android de test utilise `https://jobly.test` et des doublures. Pour la recette connectée, l’entrée dédiée du paquet debug accepte `-PjoblyNativeQa=true` avec `-PjoblyBaseUrl` sur une origine HTTPS de recette autorisée, différente de l’origine historique de production. La version distribuée garde son démarrage hybride. Ne pas distribuer l’APK de simulation.

La [prévisualisation protégée](https://jobly-c0651-isl8q3v4s-portfolio-5555.vercel.app) du [serveur ccdf1027](https://github.com/kenzimayaka-glitch/Jobly/commit/ccdf1027c562e785daf0de2e9303258574a33265) est prête. Les modifications ultérieures portent sur Android et ses tests. Le contrôle de compilation a vérifié la branche, l’environnement de prévisualisation, la référence JOBLY-E2E, les rôles des clés et les deux URL SQL. Les réglages de cette branche sont réservés aux prévisualisations. Les intégrations externes de production sont neutralisées dans cette configuration. Aucun secret ne figure dans cette documentation.

Le contrôle HTTP via la connexion Vercel a confirmé le refus sans session Jobly pour `/api/me`, `/api/recruiter/jobs`, `/api/applications`, `/api/institution/mobility/dashboard` et `/api/mobility/partner/assignments` (401). Le lien public invalide renvoie 404. Les six réponses JSON interdisent le cache. La cible de l’essai avec comptes temporaires a été désactivée après le contrôle. Pour une autre recette connectée, prévoir un accès Android authentifié à la prévisualisation protégée. Ne jamais placer de secret Vercel dans l’APK ou les sorties publiques de CI.

Les [contrôles de prévisualisation](../../scripts/jobly-immersive-preview-gate.mjs) refusent une branche ou une base inattendue et des services externes actifs. L’[essai intégré](../../scripts/jobly-android-integration.cjs) requiert un commit de recette explicitement désigné. Il appelle les gestionnaires de route côté serveur directement, avec des comptes temporaires. Il ne constitue pas une preuve de traversée du réseau depuis un téléphone.


## Captures et périmètre de la revue

Les essais utilisent `fr` clair à 100 %, `fr` sombre à 150 %, `en` sombre à 100 % et `en` clair à 150 %. Les rôles partagés et les variantes d’une même destination ne créent pas de nouveaux identifiants. Les images JPEG résultent d’une capture Compose réduite à 540 pixels de large avec des données synthétiques. Le registre conserve les états historiques. Les images de contenu ne montrent pas toute la navigation ni le défilement.

| Série | Échantillon et limites |
|---|---|
| [Menus bb36091f](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51537632521) | 408 images pour 102 couples rôle et route. Talent 44, recruteur 20, partenaire 20, administration 18. Les 86 routes distinctes sont rendues sur des données souvent vides. |
| [Entrées et détails cebc088c](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51539236728) | 68 images pour 17 routes dont l’accueil Talent déjà présent par menu. Les tests contrôlent la langue du bandeau au format standard. |
| [Étapes intégrées cebc088c](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51539245612) | 60 images pour les quinze autres étapes, dont la récupération du compte, les liens et le paiement simulé. |

La revue ciblée a révélé des libellés de domaines d’événements restés en français. Les 19 domaines et les quatre documents publics sont maintenant disponibles en anglais. Les textes juridiques initiaux demandent encore l’identité et les coordonnées de l’exploitant ainsi que les durées de conservation avant commercialisation. Après détection d’un texte français sur la bannière anglaise, les 14 accroches d’activation et de récupération ont été traduites. Les captures à 100 % contrôlent la première accroche, les accroches décoratives sont masquées à 150 %. Le tableau de bord Talent affiche une zone de portrait vide si le profil de recette n’a pas de photo. Les données du profil, les textes sur images et les états d’erreur restent à contrôler sur la version connectée.

Les captures attestent d’une étape visible. Pour J-026, elles portent sur la saisie du code ou du lien d’inscription. Pour J-065 et J-086, elles montrent le choix du profil avant connexion. Pour J-093, elles s’arrêtent à la saisie du pass, la fenêtre protégée de résultat restant exclue. Pour J-064, elles montrent une consultation simulée, sans mouvement d’argent. Aucun crédit de parité intégrale ne doit être déduit de ces cas.


## BULK 04 • Quatorze scénarios du cahier

Le [test SQL](../../supabase/JOBLY-E2E-ANDROID-OFFERS-TEST.sql) a retourné `OK` avant annulation. Un CV synthétique d’une page, lu indépendamment, a remplacé le simple en-tête PDF. La seconde campagne a utilisé Auth, Storage, Postgres et les gestionnaires Next.js sur JOBLY-E2E. Le contrôle SQL après nettoyage retrouve les sept utilisateurs initiaux en nombre, zéro identité de test de cette campagne, zéro offre de cette campagne et zéro CV récent. Les quatre lignes du journal Vercel sont reproduites ci-dessous.

```text
JOBLY_QA views=zero,no-prefetch,concurrent-dedup,owner
JOBLY_QA apply=private-pdf,consent,changed-session,stale-cv,concurrent-dedup,reconcile,talent,ats,owner,bytes
JOBLY_QA cleanup=ok
JOBLY_QA integration=ok
```

| Scénario | Preuve acquise | Vérification Android ouverte |
|---|---|---|
| VUE 01 | Signal de rendu accepté par l’API. | Observer le déclenchement après un rendu visible sur le téléphone. |
| VUE 02 | Signal sans affichage refusé, compteur maintenu à zéro. | Observer le défilement et le préchargement en situation réelle. |
| VUE 03 | Deux appels concurrents donnent une vue. Deux acteurs et une fenêtre antérieure injectée sont distingués en SQL. | Reconnexion et franchissement effectif des 30 minutes sur appareil. |
| VUE 04 | Le second recruteur ne voit pas l’offre. Le compteur d’une autre offre reste à zéro. | Changement de compte sur les deux interfaces. |
| VUE 05 | L’API retourne zéro avant affichage. Le test local couvre aussi la métrique absente. | Captures de la liste et du détail en cas d’indisponibilité. |
| VUE 06 | La lecture ATS laisse le compteur de vues à un. | Comparer vues, candidatures reçues et dossiers ouverts sur appareils. |
| APPLY 01 | PDF déposé dans le stockage privé, identifiant et date reçus, relecture Talent et ATS, fichier restitué octet par octet. | Effectuer le dépôt d’un seul geste depuis Android. |
| APPLY 02 | Dépôts concurrents réconciliés avec un reçu unique, y compris après nouvelle préparation. | Double appui et perte de réponse réseau sur appareil. |
| APPLY 03 | Offre fermée ou périmée refusée en SQL. Identité modifiée et version obsolète refusées par le serveur. | Fermer l’offre pendant la saisie et changer de compte depuis l’application. |
| APPLY 04 | Refus du document au second recruteur, contrôle du dossier privé et du quota en SQL. | Révocation en cours de session et nouvel essai. |
| APPLY 05 | Absence de CV détectée avant téléversement. Consentement obligatoire. Cas de lettre requise, quota nul et PDF invalide testés en SQL. | Parcours de complément et retour au bon dossier. |
| APPLY 06 | Les tests locaux excluent les canaux externes du dépôt direct. | Vérifier Gmail, lien externe et WhatsApp sans envoi réel ni faux accusé. |
| APPLY 07 | Préparation après écriture retournant le reçu existant. Reprise après erreur de lecture simulée. | Couper le réseau avant et après écriture et relancer le processus. |
| APPLY 08 | Lecture ATS contrôlée. Pas d’appel payant. | Qualification de J’IA, crédits, personnalisation, historique et notifications autorisées. |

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
