> **Mise à jour du 25 décembre 2026** — Le [suivi commercial](JOBLY-COMMERCIAL-20261225.md) consigne le serveur déployé, les contrôles Android et les conditions de diffusion encore ouvertes. Les preuves datées ci-dessous restent des points de comparaison.

# Jobly Android • Préparation commerciale du 24 décembre 2026

**Version commerciale non validée.** [Registre des 117 destinations](JOBLY-117-QA-20261224.md) et [bilan précédent](https://github.com/kenzimayaka-glitch/Jobly/blob/e77f788ceff66edb3d454364aea6d1954560cbf5/docs/design/JOBLY-BULKS-20261224.md). Conserver la branche QA. Voir le bilan R04 en fin de document pour la production Vercel.

## Candidat et preuves

| Périmètre | Preuve obtenue | Limite |
|---|---|---|
| Android [c46e1f65](https://github.com/kenzimayaka-glitch/Jobly/commit/c46e1f65be0fac764b686d80e6ea9a4a58bcf2e5) | [Suite générale](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51609505046) et [Career](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51609505242) avec les 201 mêmes tests, sans échec ni omission. [Candidature](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51609505263) 10/10. | Les rapports XML 17777599290 et 17778189521 contiennent les mêmes couples classe et méthode. Ne pas additionner ces campagnes. |
| Retour système | [Relance réussie](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51609505046/job/159526859466) avec annulation conservant le contexte et retour validé une seule fois. Rapport 17778444271, soit 202 tests Android distincts avec les 201 précédents. | Le premier essai a dépassé 2,5 s en attente de la progression à la ligne 135. Une relance a rencontré une erreur 429 de Maven Central avant exécution. Conserver la surveillance de cet essai intermittent. |
| [APK optimisé f9472ff9](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51609919384) | Compilation R8, contrôle du manifeste, installation avec signature éphémère et trois ouvertures sur Android 15 hors réseau. | Le code Android est celui de c46e1f65. Le test du lanceur a été corrigé après deux échecs de résolution avec le démarrage implicite forcé. |
| Reprise et lisibilité | [Reprise hors connexion](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51611603421) sur le même binaire. Quatre redémarrages forcés sans réapparition des liens de test. Domaine étranger refusé. Préremplissage du partage en sombre et du parrainage en clair sur 360 × 640 dp à 150 %. | Les contrôles de présence dans la hiérarchie d’accessibilité ne valident pas la qualité visuelle ni TalkBack. |
| Serveur | 35 + 2 contrôles CI sur c46e1f65. 36 contrôles locaux, dont le nouveau verrou d’activation des offres, sur les sources de [16257c58](https://github.com/kenzimayaka-glitch/Jobly/commit/16257c58c8943aa290af502414e194c1b8d0eba7). | [Prévisualisation protégée](https://jobly-c0651-ps0p4kea8-portfolio-5555.vercel.app) prête sur 16257c58. Aucun accès anonyme ajouté. |

L’[artefact 17778261503](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51609919384/artifacts/17778261503) est non signé. Paquet `com.jobly.android`, code de version 1 et version 0.1.0. Empreinte SHA-256 du fichier APK vérifiée après transfert.

```text
998aa2b17c2c7bd16b7e0a7fc9f5bb8bf8816d547858b692e7c20961df031766
```

## BULKS 02 et 03 • Accès et métier

La variante `nativeRc` utilise JoblyDeskActivity comme lanceur et retire MainActivity du manifeste fusionné. La variante historique reste inchangée dans son mode de démarrage. La réception de texte partagé par ACTION_SEND du conteneur historique ne figure pas dans le manifeste natif. Vérifier la reprise de la preuve SMS avant remplacement. Contrôler les permissions requises, la réception marchand et l’actualisation d’une installation existante.

Les liens HTTPS reçus contrôlent l’origine et le format. L’offre et sa source attendent la connexion Talent. Un partage préremplit le lien sans consultation automatique. Le pass conserve sa fenêtre protégée. Le parrainage préremplit le code. L’association Digital Asset Links du domaine avec le certificat définitif, l’attribution effective et le trajet après connexion restent ouverts. L’inscription native impose le projet correspondant à l’environnement, le drapeau d’identité V2 et, en production, une activation explicite par JOBLY_NATIVE_SIGNUP_ENABLED. Aucun changement des variables de production. Les portraits autorisent uniquement le stockage propre à la cible et au propriétaire.

J-052 dispose désormais d’un formulaire de notation, d’une confirmation, d’une relecture privée et de la modification de son propre avis. Le contrat natif cible la fonction SQL à huit paramètres et contrôle le propriétaire ainsi que la clôture. La voie historique des rapports utilise encore des champs incompatibles. Ne pas la confondre avec la nouvelle voie candidate. Les tests du gestionnaire de route utilisent des doublures. Le [test transactionnel](../../supabase/JOBLY-E2E-REVIEW-TEST.sql) a réussi sur JOBLY-E2E avec refus du dossier ouvert, du tiers et de la note invalide, puis création et modification sans doublon. Le test Compose avec transport simulé a vérifié la confirmation et la relecture.

## BULK 04 • Vues, candidatures et prérequis

La [migration préparée](../../supabase/release/jobly-native-offers.sql) et sa [répétition isolée](../../supabase/release/jobly-native-offers-probe.sql) concernent les vues et les reçus privés. La répétition a retourné OK sur JOBLY-E2E avec annulation et vérification de la disparition du schéma temporaire. Le [contrôle en lecture seule](../../supabase/release/jobly-native-preflight.sql) donne neuf conditions satisfaites en recette, trois en production. JOBLY-PROD possède la fonction de quota, la fonction d’avis et le stockage privé des CV. Il manque les tables jobly_detail_views et jobly_direct_receipts et les fonctions jobly_android_offer et jobly_view_counts. Les deux contrôles de droits associés ne peuvent donc pas réussir. Aucune migration de production appliquée.

Le serveur des offres requiert désormais le bon projet et un drapeau distinct JOBLY_NATIVE_OFFERS_ENABLED en production. Ne pas activer avant revue de la conservation des CV, migration contrôlée et recette connectée. La prévisualisation dpl_9wpdKi2bPWMkfyc74JdmGR2yVtn4 a exécuté les gestionnaires serveur sur JOBLY-E2E avec comptes temporaires, stockage et PDF privé. La variable d’exécution limitée au commit a été remise sur disabled pour la branche de recette.

```text
JOBLY_QA views=zero,no-prefetch,concurrent-dedup,owner
JOBLY_QA apply=private-pdf,consent,changed-session,stale-cv,concurrent-dedup,reconcile,talent,ats,owner,bytes
JOBLY_QA cleanup=ok
JOBLY_QA integration=ok
```

Contrôle après nettoyage effectué en SQL. Zéro compte temporaire correspondant, zéro offre de cette campagne et zéro nouveau CV dans la fenêtre de contrôle. Les requêtes sans session Jobly via Vercel ont reçu six 401 et un 404 pour le lien de liste invalide, sans cache. Reprendre les quatorze cas ci-dessous sur Android avec accès autorisé à la prévisualisation. Aucune clé de prévisualisation ne doit être embarquée dans le paquet.

## BULKS 05 et 06 • Qualification et signature

Les 536 images et les 24 références de la précédente campagne restent le point de comparaison. Elles ne certifient pas le nouveau formulaire ni les autres modifications. Restent les états métier détaillés au registre, les textes juridiques, le parcours OAuth/PKCE, les e-mails, les brouillons après interruption, le test de coupure pendant écriture, TalkBack, les animations et les appareils cibles.

Le [script de signature](../../scripts/release/sign-jobly.sh) attend une identité de publication existante, le certificat épinglé, le numéro de version approuvé et le condensat du binaire validé. Syntaxe et rejet d’un binaire différent testés. Aucune clé d’éditeur disponible dans cette passe. Aucun certificat de test à distribuer. Vérifier le numéro de version et la continuité avec le dernier APK distribué avant toute publication.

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

## Extension • Notifications 360° (24/12)

Le [registre Notifications 360°](JOBLY-NOTIFICATIONS-360-20261224.md) précise le projet Firebase Spark, les deux empreintes commerciales, le transport FID, les alertes bilatérales à 90 % sur score réel, les rappels ciblés, les préférences et leur qualification. Le binaire antérieur à Firebase ne doit pas être signé comme version commerciale. Production et réception physique ne sont pas assimilées à la syntaxe ou aux tests transactionnels.


## Correctif ciblé • Récupération Android (24/12)

CI du candidat `cabc2f7b` : 5/6 jobs verts ; 200/201 scénarios dans le lot Android restant. Le seul échec, `NativeRecoveryFlowTest.unconfirmedRequestCannotOpenVerification`, ne retrouvait pas « Demande non confirmée. ». L'artefact de recette montre un clavier Android en transition au moment du clic, avec animation IME expirée et aucune fermeture cliente avant la fin du test ; la cause exacte à l'intérieur de la recette reste à confirmer par la relance. L'action Terminé du champ e-mail ferme désormais le clavier sans envoyer la demande. La recette impose la langue française, attend la disparition réelle de l'IME, vérifie les deux retours du faux serveur, la visibilité du refus et l'absence de l'étape de vérification avant confirmation. Aucun assouplissement du contrôle serveur ni de l'authentification. Trois contrôles Node ciblés réussis ; validation émulateur de la correction en attente de CI.

## Qualification CI • Retour prédictif (24/12, 19h31 Yaoundé)

Candidat `519c6035` : [Android QA](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51641921111) vert (3 jobs), [RC](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51641921199) vert, [Bulk 3](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51641921147) vert. [Career Journey](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51641921145) : 201/201 scénarios passés, récupération comprise, 12/12 PNG valides ; échec de l'unique contrôle supplémentaire du Retour prédictif en attente du focus initial (ligne 69), avant le geste. Le même contrôle a réussi sur l'émulateur dédié Android QA (job 159626427802). Le log du job Career 159626427234 montre une activité de l'instrumentation encore au premier plan lors du nettoyage ; une contamination inter-recettes est plausible, sans preuve de régression du dialogue lui-même. Le script conserve les 201 scénarios, les 12 captures, les APK identiques et toutes les assertions de geste/annulation/validation ; il redémarre Android avant la voie dédiée et reprend la préparation du focus de la voie verte (arrêt des deux paquets de recette, accueil, stabilisation, fermeture du volet système). Nouvelle CI nécessaire ; aucun statut vert commercial ni notification réelle déduit de cette correction d'infrastructure.

## Reprise Codex du 24 décembre 2026

Sur la base b835a87c, les 166 contrôles Node passent après mise à jour du registre des API (223 entrées), du contrôle de protection de la fenêtre Career et de la couverture recruteur. Le nouveau test Android de séparation entre recruteurs et la reprise du retour prédictif restent à exécuter sur Android. Gradle ne résout pas le plugin Android 8.13.2 dans cet environnement. Aucun nouveau binaire compilé.

Le candidat Notifications 360 existant est aligné et non signé. La signature de test v2/v3 a réussi avec une clé temporaire supprimée. La signature commerciale nécessite la clé Jobly existante sur Windows. Restent à vérifier les objets Supabase de production, les envois et réceptions Firebase réels et la cible Cloudflare. Aucun projet Jobly trouvé dans Workers & Pages du compte NAXA consulté. Le dépôt référence Vercel. Aucun déploiement ni changement de production durant cette passe. Statut commercial en attente.

## Reprise Codex et Cloudflare du 24 décembre • candidat 09c522cf

- Codex a résolu le plugin Android 8.13.2 via le proxy et le magasin de certificats local. Après arrêt du démon sur deux variantes, assembleNativeRc a réussi en 12 min 59 s avec un seul worker, Kotlin en processus, tas de 1380 Mo et SerialGC. R8 et lintVital inclus. La tentative debug interrompue ne vaut pas recette. Aucune exécution GitHub Actions ou Jenkins demandée.
- 183 tests Node réussis, dont 166 de la suite Jobly, 3 PDF, 9 ordonnanceur avec simulation et 5 contrôles statiques des origines Android. Pas de nouvelle recette sur émulateur ou téléphone pour le retour prédictif, le scénario recruteur ou les 117 destinations.
- APK com.jobly.android 0.1.0 code 1, alignement 16 Kio vérifié. SHA-256 non signé c82b3bc27fcce9bd33e029e26641e393a11afbc94229ea25681a4a7ccbd5921c. Signature temporaire v2/v3 vérifiée puis supprimée. Paquet Jobly-09c522cf-Signature.zip à signer avec la clé Windows existante. Script Windows non exécuté dans Codex.
- JOBLY-E2E a validé la recette Notifications 360 en transaction annulée. Après accord, JOBLY-PROD a enregistré jobly_notifications_360 sous 20261224190934 (source 20261224162659, ne pas rejouer). Quatre tables sous RLS sans lecture directe anon/authenticated, onze déclencheurs, six analyses en file, zéro appareil et zéro livraison au contrôle. Aucun envoi activé. Test Firebase réel en attente.
- Worker jobly créé sur le compte NAXA avec Access pour tous les chemins, modèle initial uniquement. Vercel reste la cible Android. Les deux origines sont reconnues par les protections de production. Voir [configuration Cloudflare](../../cloudflare/README.md). Le forfait Workers Free et l’absence de Docker dans cet environnement empêchent la validation de la piste Containers. Pas de changement de forfait, de transfert des secrets, d’activation des sept horaires ni de bascule. La migration complète reste ouverte.

## Codex • adaptation Workers Free du 24 décembre

Le mode expérimental NEXT_PUBLIC_JOBLY_EDGE=1 se prépare avec pnpm build:workers. Cette commande construit Next.js et copie les fichiers eSpeak du paquet verrouillé. Elle ne produit pas encore un déploiement Workers. La cible Cloudflare privée conserve son modèle initial. Aucun changement de trafic, de tarification ou d’envoi Firebase.

- J’IA charge eSpeak NG dans un Web Worker et réutilise le lecteur, les phonèmes et les profils existants. Les six profils sont sélectionnables dans Chromium à 22 050 Hz. Vérifier la restitution, les mouvements de bouche, l’annulation, le téléchargement initial de 23 Mio et les obligations de redistribution avant diffusion.
- PDF sans Canvas natif pour les lettres, les CV avec portrait et Gmail. Quatre tests PDF locaux réussis. Un exemple local dépasse 10 ms CPU, sans mesure sur Workers. L’option de recette délègue le calcul à jobly-pdf v1 sur JOBLY-E2E. JWT obligatoire et contrôle serveur supplémentaire. Réponse anonyme 401 vérifiée. Il reste à valider un appel serveur réel et les documents complexes. Ne pas activer cette voie en production sans recette et déploiement dans le projet cible.
- 186 contrôles Node réussis. Les deux imports sharp de b5-profile-image et recruitment360/officialListing, les fichiers de l’extension et la taille du bundle exigent encore une qualification Workers. Pas de compilation Next complète ni de validation du domaine Cloudflare. Pas de déploiement de production.
- Aucun changement des sources Android. Le candidat 09c522cf cible toujours Vercel. La clé de publication Jobly est absente de cette session. Recette Android sur appareil et signature commerciale restent ouvertes.

## Recette Codex du 24 décembre 2026 • R01, R02, R03, R05 et R06

Base bc789810. 205 tests Node réussis, dont 7 pour la voix locale, 4 pour les profils et 8 pour la livraison simulée. Contrôle TypeScript strict ciblé réussi sur les modules de traitement des images, de listes, de PDF et de voix locale. Aucun changement des sources de l’APK 09c522cf. Pas de bascule de production.

- R01. Sur les six profils eSpeak, le test du moteur vérifie le flux WAV en mémoire, sa durée, les événements phonétiques, l’ouverture de bouche et le dernier repère. Pas de validation perceptive sur téléphone. Les entrées vides, avec caractère nul ou trop longues sont refusées.
- R02. Sur JOBLY-E2E, appels serveur authentifiés vers jobly-pdf. Réponses 200, texte attendu sur une page puis sur deux pages (lettre et CV), portrait extrait uniquement sur demande. La version 5 reprend le code initial après retrait des sondes. Aucune boîte Gmail réelle lue. Le parcours Gmail complet et les documents de production restent à valider.
- R03. Les deux imports applicatifs directs de sharp ont été remplacés. Conversion WebAssembly et QR vectoriel, contrôle des dimensions et des formats, suppression des métadonnées. Correction du test de lecture QR et de la pagination. Images locales vérifiées aux résolutions 640 × 1280, 2160 × 4320 et 4320 × 8640. Pour 5, 40, 120 et 400 noms, les sorties comptent respectivement 1, 2, 4 et 12 pages. QR décodé à 640 px, blocs fixes et repli 8K vérifiés. sharp reste un outil de vérification et une dépendance Next. Sur JOBLY-E2E, jobly-images v7 avec JWT obligatoire. Deux appels serveur authentifiés ont validé le SVG synthétique 640 × 1280 vers JPEG puis le JPEG vers photo normalisée. Les binaires WASM et les polices sont chargés à la demande depuis jsDelivr et leurs empreintes SHA-256 sont vérifiées. Aucun document client envoyé au CDN. Grandes résolutions et charge réelle à vérifier sur la cible avant mise en production.
- R05. 67 tests JUnit sur JVM et classes nativeRc avec android-all API 28, dont les 53 admissions, la pile Career, les contrats immersifs, la navigation et les offres recruteur. Les annotations AndroidJUnit4 ont été retirées uniquement des copies temporaires de test sur JVM. DeskContract compare le catalogue de 117 routes aux droits des menus compilés, dont 86 dans les menus et 31 hors menu. Il vérifie aussi le refus du rôle inconnu. ADB sans appareil, pas de KVM. Les 117 interfaces et le geste système prédictif restent à qualifier sur Android.
- R06. Livraison simulée avec transport intercepté pour huit cas, dont succès, absence de clé, révocation, refus des notifications, notification lue, appareil désinscrit, limitation temporaire et tentatives épuisées. JOBLY-PROD au contrôle, zéro appareil et zéro livraison. Aucun envoi réel déclenché. Attendre un appareil de test autorisé et la configuration de l’émetteur avant vérification de la réception en avant-plan et arrière-plan.

Relance ciblée avec pnpm test:jobly-reserves. Le contrôle JVM DeskContract prend le registre JOBLY-117-QA-20261224.md en argument et nécessite les classes nativeRc compilées. Les fonctions jobly-pdf et jobly-images restent limitées à la recette. R04, R07 et R08 hors de cette passe.

## R04 • Retour à Vercel le 24 décembre 2026

La cible retenue est jobly-c0651.vercel.app. Reprise de l’arbre 09c522cf pour Next.js, eSpeak NG Linux, PDF natifs et sharp. Conservation du QR vectoriel, de la pagination, de la correction de l’import de test QR, des tests de livraison et du contrôle JVM. Aucune activation des notifications. Les fonctions Supabase jobly-images et jobly-pdf v1 installées sur JOBLY-PROD pendant la préparation Workers refusent les requêtes anonymes et ne sont pas appelées par ce candidat. Les essais Workers restent disponibles dans l’historique 27782e6f. La branche QA conserve ses garde-fous. Publication explicite depuis une branche de livraison distincte, sans automatisation Git.

### Mise en service Vercel vérifiée

Le [déploiement de production](https://vercel.com/portfolio-5555/jobly-c0.6.5.1/9UjTshSV6j3WSdUgX5BDcBjsvYyT) du [commit 580ab029](https://github.com/kenzimayaka-glitch/Jobly/commit/580ab0294ba3e3431af9334c0ed73af4ba52f23e) est READY. Vercel associe [le domaine de l’APK](https://jobly-c0651.vercel.app) à dpl_9UjTshSV6j3WSdUgX5BDcBjsvYyT. Le déploiement précédent était dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM. R04 est close sur la cible Vercel décidée par le propriétaire. Aucun trafic basculé vers Workers.

- Codex a validé 50 tests ciblés, dont 3 PDF, 12 photos et notifications, 18 accès et extension et 17 sécurité et isolation. Les rendus JPEG ont passé les contrôles de dimensions, pagination et repli.
- Vercel a validé 7 tests du moteur vocal Linux et répété les 3 tests PDF. Next.js a généré 208 pages statiques. Ce décompte est distinct des destinations Android.
- En production, accueil et ZIP de l’extension 0.2.0 en HTTP 200. Intégrité ZIP vérifiée. HTTP 401 sans session pour la santé J’IA, la voix et l’import multipart de CV, et sans secret pour le cron Notifications. Aucun envoi déclenché.
- L’inscription Android est indisponible (HTTP 503). JOBLY_NATIVE_SIGNUP_ENABLED et NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED sont absentes de la configuration de production consultée. Qualifier le parcours avant activation. Cette publication ne valide ni les parcours authentifiés ni la signature Android.

## Activation de l’inscription Android • 24 décembre 2026

Cette mise en production remplace le constat HTTP 503 ci-dessus. Les deux variables JOBLY_NATIVE_SIGNUP_ENABLED et NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED sont définies à true uniquement sur la cible production de cette intervention. Le drapeau public active également les consommateurs web d’Identity V2. [Déploiement Vercel](https://vercel.com/portfolio-5555/jobly-c0.6.5.1/Ahm4wq9c2Yu1fcevsyeMu7QDJrQc) READY, commit 3ae7edef, alias jobly-c0651.vercel.app vérifié. Déploiement précédent dpl_9UjTshSV6j3WSdUgX5BDcBjsvYyT.

- 14 tests locaux d’identité réussis. Les 19 champs de User et Profile nécessaires à la finalisation existent sur JOBLY-PROD. Neuf contrôles négatifs en production réussis, reproductibles avec node --test scripts/jobly-production-admission.mjs. Les requêtes sont rejetées en 400, 415 ou 401 avec no-store. Aucune preuve positive de réception du code, confirmation, création de profil et reconnexion sans une boîte de test autorisée.
- Firebase jobly-276db, API FCM v1 active. Aucun compte émetteur dédié visible, aucun secret d’émission dans les variables de production, zéro appareil et zéro livraison sur JOBLY-PROD. Envois automatiques désactivés. Configurer une identité limitée à ce projet, puis vérifier une livraison ciblée et sa réception sur un appareil consentant avant toute activation générale.
- Aucun changement Android depuis 09c522cf. APK de l’archive Jobly-09c522cf-Signature.zip vérifié par empreinte et alignement 16 Kio. La clé privée liée à Firebase reste sur le poste de signature indiqué dans la procédure. Aucun APK commercial signé produit pendant cette passe. Ne pas remplacer la clé.
