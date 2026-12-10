# POINT DE REPRISE IA — 10 décembre 2026

**Lire en premier : [JOBLY-HANDOFF-20261210.md](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/JOBLY-HANDOFF-20261210.md)**, créé par commit `3a73e2ca811ae7b81658346229c28555b430570e`. Il contient la référence applicative exacte, les sept campagnes, les corrections par fichier/commit, les preuves, les limites et le protocole de reprise. Il complète le checkpoint détaillé immédiatement ci-dessous, sans supprimer ni réécrire l'historique.

- Référence applicative : `da669d217976212008d7de7aaa6b9f449b2cd0f2` ; CI `24b4bceca7f73f3db335e238eedd42a3eb0fdc45` ; reconstruction privée `50ea3b305f2f03b13f0b1a619097f21b90ebb0a8`.
- 31/31 jobs réussis sur sept campagnes, 174/174 assertions hébergées (B2 79, B3 53, B4 42), cleanup vérifié trois fois. Preview READY `dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR`. Aucun échec en attente dans ces campagnes.
- Acquis à conserver : OTP fournisseur 6–10 chiffres et interne 6, OIDC Preview, runner Chromium, voix six langues réelle, correctifs CMake/TypeScript, Gmail 401/403/403 et parseur 3/3, FFmpeg 20/20, APK debug exact, Ultra technique 65/65 avec gate release bloqué. Ne pas refaire ces corrections ni réexécuter les recettes sans changement pertinent ou preuve de régression.
- Reprise exclusive : P01 livraison et activation positives sur boîte de test autorisée ; P02 import Gmail positif avec CV synthétique et OAuth autorisé ; P03 téléphone physique et écoute ; P04 revue privée du candidat Ultra disponible et hashé. Migration native intégrale et F04 production non engagées. Pas de vert fictif, de publication privée, de secret embarqué, ni promotion PROD implicite.
- Ce changement est uniquement documentaire, `[skip ci]`. Aucun changement de code, configuration, DB ou production.

---

# 10/12/2026 — 15h48 Douala — BULK P01–P04 : 31/31 jobs, 174/174 assertions hébergées, réserves externes explicites

Ce checkpoint remplace les états « en cours » du BULK précédent, historique intégral conservé. Candidat applicatif da669d217976212008d7de7aaa6b9f449b2cd0f2, Vercel dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR, https://jobly-c0651-b653hvn5s-portfolio-5555.vercel.app, target preview/null, READY confirmé. CI de qualification 24b4bceca7f73f3db335e238eedd42a3eb0fdc45 : 30/30 jobs SUCCESS (B1 19, hosted/APK 4, build 4, Identity/Security/Afrique 3). Reconstruction privée indépendante 50ea3b30 1/1 SUCCESS, soit 31/31 sur les sept campagnes de ce BULK, zéro échec, zéro attente. Ne pas assimiler à 100% GO LIVE ni additionner aux campagnes historiques.

## 1. Preuves de recettes hébergées

Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48570324741 : 4/4 SUCCESS, 174/174 assertions applicatives B2/B3/B4, trois cleanupVerified=true.
- B2 149236277433 : 79/79 PASS, 0 FAIL, cleanup=true à 14:43:36 UTC. OTP natif owner-bound et usage unique sans livraison externe PASS. Gmail POST anonyme 401, Talent 403, Partenaire 403, trois refus conformes. Six nouvelles assertions identité : activation cross-origin 403 et identifiant invalide 400; recovery cross-origin 403, verify sans challenge 400, reset sans grant 401; adresse synthétique absente confirmée, demande générique 200 avec cookie scellé HttpOnly/Secure/SameSite Strict/no-store et verify 400. Flags activation/récupération effectivement actifs sur preview isolée; aucun e-mail réel envoyé ou reçu. F02 activation garde API VERT, activation positive complète et livraison externe encore JAUNES. Artefact rapport 16417007187.
- B3 149236277241 : 53/53 PASS, 0 FAIL, cleanup=true à 14:42:28 UTC. POST timed-voice anonyme 401, langue/taille invalides 400, FR EN AR PT ES SW six HTTP 200 authentifiés, WAV/phonèmes/profils réels. Rapport 16416942084. Ecoute humaine et appareil réel non attestés.
- B4 149236276810 : 42/42 PASS, 0 FAIL, cleanup=true à 14:42:14 UTC. UI institution propre, isolation, révocation qualifiées. Rapport 16415873937.
- APK 149236276407 : BUILD SUCCESSFUL en 2m57, apksigner vérifié, archive [16416658151](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48570324741/artifacts/16416658151), 23 846 401 octets, digest archive sha256:9abe82d9aae605e5c319ad14a2cda6a7a7e2346e6e11ca069669648719371451, expiration 17/12/2026 14:42:18 UTC. APK debug exact da669d21 et host preview, SHA256SUMS et qualification.txt inclus, aucun secret OIDC embarqué. physical=NOT_EXECUTED, release=NOT_EXECUTED. Ne pas confondre archive digest et hash APK individuel. Accès effectif preview depuis téléphone protégé non testé.

## 2. CI et PDF

B1 48570324860 19/19 SUCCESS. Build 48570325111 4/4 SUCCESS (typecheck/build 149236485030, migrations JIA 149236484539, Admin 149236485268, vidéo Ultra 149236485183). Le test réel CanvasFactory/PDFParse sur CV synthétique passe 3/3 en CI (14:39:42 UTC), et précédemment 3/3 dans build Vercel de da669d21. Extraction texte, rejet signature/taille, PDF corrompu; import Gmail autorisé réel et exécution du parseur au runtime serverless non attestés. Contrôle d'accès Gmail VERT, parseur build VERT, import positif end-to-end JAUNE. Identity 48570324814, Security 48570324785, Afrique 48570325099 chacun 1/1 SUCCESS. Ultra vidéo 20/20, 2500 frames décodées, 220 temporaires, technicalPass=true, errors=[], FFmpeg 6.1.1-3ubuntu5. Anciennes preuves 168/168 et 157/157 conservées distinctement.

## 3. Ultra reconstruction privée

Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48569997015, job 149235093109 SUCCESS sur 50ea3b305f2f03b13f0b1a619097f21b90ebb0a8. 46 tests Python et 19 runtime PASS. 14 maillages, 38 os, 13 morphes visage et 13 cou; structure=[], visibleMotionQualified=true. Empreinte du GLB éphémère 1fd3bd5fa7c3f4ab879a5e2f9083bbc89496fddfd56bc6a84d3ae3106b4bb97c. Log final 14:41:20 UTC : structuralAndVisibleMotion=PASS, inventory=PASS, releaseReady=false, releaseStatus=blocked, humanReview=NOT_RECORDED, physicalDevice=NOT_RECORDED, privateMediaPublished=false. L'empreinte n'est pas une preuve de disponibilité d'un fichier, celui-ci est supprimé à la fin du workflow. Aucune approbation esthétique, aucun asset final activé. La prochaine revue privée doit disposer du candidat exact et lier les preuves humaines au hash effectivement revu; ne pas prétendre pouvoir revoir le fichier éphémère supprimé.

## 4. Registre de reprise

F01 photos/institution VERT hébergé. F02 notifications in-app et vérification native OTP VERT; activation flags et gardes hébergés VERT; activation positive et réception externe réelle JAUNES. Gmail contrôle accès et parseur synthétique VERT; connexion autorisée et import réel positif JAUNES. F03 Android APK exact VERT; appareil physique et release JAUNES. F03 voix six langues VERT hébergé; écoute humaine JAUNE. F03 Ultra structure/décodage VERT, revue esthétique, asset final et release bloqués JAUNES. F03-NATIVE migration métier intégrale distincte NON ENGAGÉE. F04 production NON ENGAGÉE.
Prochain chantier : exécuter les preuves positives sur une boîte de test explicitement autorisée (OTP + Gmail, sans lire messages personnels), tester l'APK sur appareil réel via accès légitime, préparer une revue privée de modèle disponible et hashé, puis F04 sur mandat et critères remplis. Aucun nouveau défaut rouge identifié dans les sept campagnes terminées. Aucune modification code/config/DB, relance, promotion PROD, nouveau service payant ou publication de média dans ce contrôle documentaire. [skip ci]

---

# 10/12/2026 — BULK final P01–P04 engagé : preuves 168/168 consolidées et nouvelles qualifications

## Référence acquise
Candidat 5846a89c38eb79c5b3c94b64a4855ea74db83f0f READY, dpl_7Af1xcBLkHALcjQbHgJCAYrXbMr5. CI ceafdc5f : B1 48567260904 désormais 19/19 SUCCESS, B2/B3/B4 hébergés 48567260843 168/168 (73+53+42) et trois cleanupVerified=true, 3 jobs exécutés SUCCESS; build 48567260716 4/4; Identity/Security/Afrique 1/1 chacun. Total 29/29 jobs exécutés sur ceafdc5f (19+3+4+3), Android skipped volontaire. Les 157/157 laboratoire, 7/7 voix dédiée, 65/65 reconstruction historique restent preuves distinctes. Ultra 20/20 vidéos, 2500 images décodées, 220 extraites temporairement, zéro erreur; Gmail refus 401/403/403; six voix 200. Aucun défaut rouge restant dans ces campagnes terminées. Pas un score global GO LIVE.

## P01 — Principal Identity & Security Architect
Activation et récupération par OTP : la tentative de création des deux variables Vercel limitées à gitBranch=e2e/recette a échoué HTTP 400, projet sans dépôt connecté dans les réglages. Ne pas élargir les variables à toutes les previews ni connecter le dépôt sans mandat distinct. Correction da669d217976212008d7de7aaa6b9f449b2cd0f2 : next.config.mjs force les deux flags publics uniquement si VERCEL_ENV==="preview" ET NEXT_PUBLIC_SUPABASE_URL==="https://ofqqrryamslxoqkklraw.supabase.co"; hors cible isolée, configuration existante inchangée. Pas de modification des env projet/PROD attestée. Retarget 7079e5b9, 1ebb9ec6, 24b4bcec : six nouveaux contrôles B2 réels sur preview, cross-origin 403 activation et recovery, identifiant invalide 400, verify sans challenge 400, reset sans grant 401, adresse synthétique absente confirmée en DB, réponse générique 200 avec cookie scellé HttpOnly Secure SameSite Strict no-store puis rejet du code sans propriétaire 400. Aucun e-mail envoyé à un destinataire réel, code OTP non journalisé. Activation et récupération positives complètes sur compte réel, vérification du template et réception effective restent à qualifier avec boîte de test autorisée; preuve native 8 chiffres et anti-rejeu antérieure conservée.

## P02 — Principal OAuth & Document Processing Engineer
ef719883 : lib/recruiter-pdf.ts, import CanvasFactory depuis pdf-parse/worker AVANT PDFParse, validation signature et limite 12 Mo, copie Uint8Array, destruction parser en finally. Recommandation officielle https://mehmet-kozan.github.io/pdf-parse/typedoc/documents/troubleshooting.html. c2fae93a : route Gmail import utilise helper après autorisation et validation du PDF; restrictions de rôle et abonnement inchangées. 5eef6007 : trois tests avec vrai CV PDF synthétique généré via pdfkit (aucune donnée personnelle), extraction positive, rejet signature/taille, PDF corrompu rejeté. 347834a4 intègre test dans build Vercel; c9755b6f dans CI générale. Preuve build Vercel dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR : « pass 3 », « fail 0 », extraction réelle réussie sur image cible à 292.95 ms, bundle voix 18 922 763 octets/7 tests également construit. Ce résultat ne démontre PAS l'exécution de l'import depuis une vraie boîte Gmail ni le packaging serverless de la route; validation positive avec boîte recruteur Premium/Pro autorisée, message synthétique PDF, vérification création/idempotence/propriété et cleanup restent requises. Ne pas utiliser boîte personnelle, lire des messages réels ou envoyer un mail sans périmètre de test explicite.

## P03 — Principal Android Qualification Engineer
24b4bcec : job APK preview déclenché sur push, checkout exact da669d21, -PjoblyBaseUrl de nouvelle preview, vérification signature debug et SHA256, aucun secret OIDC embarqué. Run 48570324741 job 149236276407 en cours au relevé. APK précédent 16405547157 cible 27b2fc0f et ne représente pas le nouveau candidat. Recette physique à exécuter sur téléphone réel : installation et lancement, accès à preview protégée via méthode légitime (pas de bypass dans APK), login/refresh, caméra et permissions refus/accord, photo, SMS marchand sur données synthétiques, offline/reconnexion, navigation retour et tablette, voix FR/EN écoute, fluidité Ultra uniquement sur candidat approuvé, vérification absence de fuites. Relever modèle/OS, SHA APK, résultats par assertion et preuves non sensibles. Signature release/Play Store non attestées. Aucun accès appareil physique disponible dans cette passe, migration native métier distincte non engagée.

## P04 — Principal 3D Character & Animation Engineer
50ea3b30 : reconstruction privée indépendante relancée; SHA256 du GLB runtime éphémère ajoutée aux logs structuraux pour lier une éventuelle revue au candidat exact, sans publier géométrie/photos/vidéos. Run 48569997015 job 149235093109 en cours (Analyze authorized corpus and export ephemeral draft). Aucun asset final approuvé/persisté; release-candidate blocked, runtime null, rendererQualified=false. Critères d'approbation : cadrage frontal buste ±15°, contours, visage/peau/yeux, neutre/sourire, continuité des expressions, invariance vêtements, bras/doigts/gestes, visèmes avec vraie voix FR/EN, fluidité sur appareil; revue privée humaine indépendante associée au hash exact et manifeste source, droit d'usage attesté antérieurement sans approbation publique. Ne jamais activer avant toutes preuves requises; pas de faux reviewer, ni publication médias privés.

## Campagnes simultanées
Candidat applicatif da669d217976212008d7de7aaa6b9f449b2cd0f2, deployment dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR, https://jobly-c0651-b653hvn5s-portfolio-5555.vercel.app, preview/null, BUILDING au relevé. Ancienne preview 5846a89c préservée. CI 24b4bceca7f73f3db335e238eedd42a3eb0fdc45 : hosted https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48570324741 (B2 149236277433 objectif 79/79; B3 149236277241 53/53; B4 149236276810 42/42; APK 149236276407), quatre jobs in_progress. B2/3/4 total attendu 174 assertions; non encore validé. CI 48570325111 4 jobs en cours, B1 48570324860 pending, Identity 48570324814, Security 48570324785, Afrique 48570325099 en cours; reconstruction privée 48569997015 indépendante en cours. Campagnes intermédiaires annulées par concurrence ne valent pas échec métier ou réussite. OIDC inchangé, gates avant fixtures, cleanup requis. Aucun nouveau fournisseur payant, aucune promotion PROD ni changement de données PROD. La prochaine vérification doit lire logs des trois recettes, du build, de l'APK et de reconstruction; critères externes/humains distincts, pas de vert anticipé. [skip ci]

---

# 10/12/2026 — B2/B3/B4 hébergés 168/168 : défauts Gmail et Ultra clos sur le périmètre testé

Candidat applicatif 5846a89c38eb79c5b3c94b64a4855ea74db83f0f, Vercel dpl_7Af1xcBLkHALcjQbHgJCAYrXbMr5, URL https://jobly-c0651-elqt2pnpp-portfolio-5555.vercel.app, target preview/null, READY confirmé. Configuration e2e/recette, révision de qualification CI ceafdc5fc218eb4665fd9797172e26f9043b3fbe. Ce relevé remplace les états en cours du précédent checkpoint, sans supprimer l'historique.

## Preuves hébergées définitives du lot
Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48567260843 SUCCESS : 3 jobs exécutés sur 3 SUCCESS, Android skipped intentionnel et exclu du dénominateur. Total 168/168 assertions, 0 échec, trois cleanupVerified=true.
- B2 job 149225333657 : 73/73 PASS à 14:27:32 UTC. Photo UI consentement et reload PASS, notification propriétaire visible et isolée PASS. Gmail POST /api/recruiter/gmail/import : anonyme HTTP 401 à 14:27:18 UTC, Talent HTTP 403, Partenaire HTTP 403 à 14:27:19 UTC, trois messages métier exacts vérifiés. Défaut DOMMatrix lors du chargement statique pdf-parse fermé pour les refus d'accès; le parseur est chargé dynamiquement après autorisation et validation PDF. Ne pas assimiler ceci à un import PDF réel positif par recruteur Premium/Pro : aucun compte Gmail réel ni token Google utilisé, import autorisé et compatibilité du parseur au moment de son exécution restent à qualifier avec fixture/connexion autorisée. Aucun mail émis.
- B3 job 149225334567 : 53/53 PASS à 14:26:58 UTC. POST /api/jia/timed-voice anonyme 401, langue non supportée 400, texte trop long 400; six synthèses authentifiées FR EN AR PT ES SW HTTP 200 chacune, profils, WAV, signal et phonèmes validés sur Vercel. Pas de simulation. Ecoute humaine et appareil physique non qualifiés.
- B4 job 149225334534 : 42/42 PASS à 14:26:39 UTC. UI institution authentifiée limitée au programme propre, isolation et révocation, nettoyage.
- OIDC préflights exacts 401 JSON avant fixtures aux tentatives 8 (B2), 10 (B3), 10 (B4). Aucune désactivation protection. Régressions photo, institution, notification in-app et voix requalifiées sur ce nouveau candidat.

## CI et Ultra
Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48567260716 4/4 SUCCESS : Typecheck & production build 149225520762; migrations Admin360 149225519995 et JIA conversation 149225520837; Ultra full decode 149225521039. Seconde preuve Ultra : FFmpeg/FFprobe 6.1.1-3ubuntu5, technicalPass=true, errors=[], 20/20 vidéos, 2500 images intégralement décodées, 220 images de revue temporaires, manifest SHA256 f76f7b32249e583df10718858691cc015a21083334b2160465401e92b9031b61. Pas de publication média, visualReview=pending. Première preuve 48567090113 job 149224735998 identique et SUCCESS, build de cette première campagne annulé puis remplacé par 4/4 ci-dessus. Reconstruction historique 65/65 distincte, asset final/releaseReady non qualifié.
Identity V2 48567260768, Security Core 48567260818, Afrique 48567260920 : chacun 1/1 SUCCESS. B1 de cette révision CI 48567260904 encore pending, aucun job retourné au dernier relevé : ne pas lui attribuer un 19/19 anticipé. Dernière B1 terminée 48563439617 19/19 sur révision précédente. B234 laboratoire précédent f2acf7c5 48563329692 13/13, runtime 157/157 et cleanups; voix dédiée 7/7. Sur nouvelle CI ceafdc5f hors B1, 10/10 jobs exécutés verts (3 hosted +4 build +3 singletons), Android skipped. Ne pas additionner des révisions distinctes pour fabriquer un score global de complétude.

## Registre de reprise
| Chantier | Statut et critère restant |
|---|---|
| F01 photos/institution | VERT hébergé 5846a89c |
| F02 notifications in-app | VERT hébergé 5846a89c |
| F02 OTP | VERT génération/vérification native 8 chiffres et refus rejeu laboratoire/recette; JAUNE activation flag et réception externe autorisée |
| F03 voix | VERT API réelle six langues hébergée; écoute humaine et appareil physique non attestés |
| F03 Android | VERT build debug précédent; JAUNE appareil physique, release et accès preview sur téléphone; APK précédent ne cible pas ce nouveau candidat |
| F03 Ultra | VERT décodage/qualification technique; JAUNE asset final, revue humaine esthétique/physique, releaseReady=false |
| Gmail | VERT contrôle d'accès 401/403/403; import positif PDF recruteur autorisé distinct NON QUALIFIÉ |
| B1 dernière CI | EN ATTENTE; dernière preuve antérieure 19/19 |
| F03-NATIVE | NON ENGAGÉ migration métier intégrale |
| F04 production | NON ENGAGÉ promotion et smoke/rollback |
Priorité de reprise : vérifier B1 puis qualifier les réserves externes/positives et validations humaines/physiques restantes sans refaire les corrections fermées. Aucune régression nouvelle observée dans les jobs terminés de cette passe. Pas de modification de code, relance, configuration, DB, production ou fournisseur payant durant ce contrôle. Checkpoint [skip ci].

---

# 10/12/2026 — Double priorité Ultra/Gmail : Ultra technique VERT, Gmail corrigé et requalification hébergée lancée

Acquis consolidés : B1 48563439617 désormais 19/19 SUCCESS; B234 48563329692 13/13, runtime 157/157 (68+49+40, trois cleanups), Identity/Security/Afrique verts sur révisions documentées. Voix hébergée sur f2acf7c5 READY : 48563438935 B3 53/53 PASS, six POST authentifiés FR EN AR PT ES SW 200, anonyme 401, langue/taille invalides 400, cleanupVerified=true. Aucun fournisseur payant supplémentaire. Ces preuves restent attachées à leur SHA; nouvelle preview en requalification.

## 1. Ultra — point rouge FFmpeg fermé

Cause antérieure confirmée Ubuntu 26.04 : apt « Unable to locate package ffmpeg ». Correction 5846a89c38eb79c5b3c94b64a4855ea74db83f0f dans .github/workflows/ci.yml : runner ubuntu-24.04 explicitement, présence des deux outils, installation conditionnelle via dépôts signés et versions affichées. Aucune assertion de décodage changée. Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48567090113 job 149224735998 SUCCESS. FFmpeg/FFprobe 6.1.1-3ubuntu5; technicalPass=true, errors=[], 20/20 vidéos référencées, 2 500 images entièrement décodées, 220 images de revue temporaires extraites puis supprimées par script finally, aucun média en artefact. Manifest SHA256 f76f7b32249e583df10718858691cc015a21083334b2160465401e92b9031b61. visualReview=pending : ce résultat ferme le défaut CI de décodage, pas l'approbation esthétique ni la publication finale Ultra. Anciennes preuves reconstruction 65/65 conservées; releaseReady=false tant que critères asset, consentements et revue humaine non satisfaits.

## 2. Gmail — cause racine établie et correction ciblée

Vercel runtime logs sur ancienne preview dpl_GLDENozdhaqHHdSy5hHjCaS57xTs, 13:30:44 UTC : POST /api/recruiter/gmail/import, ReferenceError: DOMMatrix is not defined avant traitement du handler. Cause du défaut B2 70/71 : chargement statique de pdf-parse, pas preuve d'accès Gmail indu. e8761ec99b5c781f35eb7fe92b3072a663dbc51a : retrait de l'import statique PDFParse, import dynamique seulement après getGmailAccessToken (auth, rôle, entitlement), lecture autorisée et validation de signature/taille PDF; message générique 500 sans détails internes, erreurs typées 401/403 inchangées. Ne pas confondre correction du refus d'accès avec preuve d'import PDF par recruteur autorisé : ce dernier reste à tester séparément avec fixture synthétique et connexion Gmail explicitement autorisée; aucun accès à une boîte réelle ni émission de mail dans cette passe.

## 3. Nouvelle recette et preuves attendues

Candidat applicatif 5846a89c38eb79c5b3c94b64a4855ea74db83f0f, deployment dpl_7Af1xcBLkHALcjQbHgJCAYrXbMr5, URL https://jobly-c0651-elqt2pnpp-portfolio-5555.vercel.app, configuration e2e/recette, target preview, état BUILDING au relevé. c7fb4134/9280b026/ceafdc5f : retargetage exact, OIDC court préflight, trois contrôles Gmail import (anonyme 401 exact, Talent 403 exact, Partenaire 403 exact), aucune utilisation de jeton Google ou connexion boîte réelle; B2 attendu 73 assertions (71+2), B3 53, B4 42, cleanup vérifié chacun. Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48567260843 ; états [{"name":"B2 — hosted API and authenticated browser","id":149225333657,"status":"in_progress","conclusion":null,"gate":null},{"name":"B4 — hosted API and authenticated browser","id":149225334534,"status":"in_progress","conclusion":null,"gate":null},{"name":"B3 — hosted API and authenticated browser","id":149225334567,"status":"in_progress","conclusion":null,"gate":null},{"name":"Android — signed debug APK targeted at exact E2E preview","id":149225336621,"status":"completed","conclusion":"skipped","gate":null}]. Android skipped volontaire. CI de remplacement 48567260716, B1 48567260904, Identity 48567260768, Security 48567260818, Afrique 48567260920; pas de réussite anticipée. Première CI 48567090113 Ultra déjà SUCCESS, autres résultats à vérifier. Les révisions de retargetage sont CI seulement. Aucun déploiement production, aucun nouvel abonnement ni service payant engagé.

## 4. Registre

F01 Photos/Institution et notifications in-app VERTES hébergées sur ancien candidat, requalification sur nouveau. F02 OTP natif 8 chiffres VERT, activation et livraison externe JAUNES. F03 Android APK compilé VERT, physique/release JAUNES. F03 voix API hébergée VERT six langues sur f2acf7c5, requalification B3 sur nouveau candidat; écoute humaine/physique distinctes. F03 Ultra FFmpeg/décodage VERT, esthétique/asset final JAUNES. Gmail défaut identifié, correction commitée, statut JAUNE en recette; ne pas déclarer fermé avant 401/403 réellement observés. F03-NATIVE et F04 non engagés. Prochaine reprise : vérifier les trois recettes et build, puis isoler réserves réelles restantes. Historique intégral conservé. [skip ci]

---

# 10/12/2026 — F03 voix hébergée VERTE : qualification réelle six langues et nouveau résiduel CI Ultra

Révision applicative f2acf7c5edff71d30a59386396ea2affc018ac3f, deployment dpl_R7BcEMSdiZnjBR9tvF85eBZbYLcf, https://jobly-c0651-29jbimx0q-portfolio-5555.vercel.app, target preview/null, READY vérifié. Correction TS2769 par NODE_ENV explicite validée; build/typecheck job 149211838327 SUCCESS (run 48563439205 sur retarget CI 21eb53ed). Moteur vocal dédié 48563329601 SUCCESS 7/7. B234 48563329692 13/13 SUCCESS sur f2acf7c5; runtime B2 149211262295 68/68 (OTP natif numérique huit chiffres), B3 149211262039 49/49, B4 149211262198 40/40, soit 157/157 et trois cleanupVerified=true.

## Clôture technique voix hébergée

Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48563438935, job 149211652612 SUCCESS, 53/53 PASS, zéro FAIL, cleanupVerified=true (14:07:52 UTC). Préflight OIDC : dix réponses transitoires 302 sans suivi, tentative 11 à 14:07:04 UTC 401 JSON exact, authentification plateforme réussie avant fixtures. POST /api/jia/timed-voice : anonyme 401 PASS, langue non prise en charge 400 PASS, texte trop long 400 PASS, six requêtes authentifiées FR EN AR PT ES SW HTTP 200 chacune, WAV réel, profil, signal et phonèmes validés. Les cinq échecs vocaux hébergés précédents sont levés; quatre langues supplémentaires qualifiées. Aucun fournisseur externe payant, pas de simulation de réponse vocale. F03 Voix : VERT pour moteur et API hébergée sur candidat exact; écoute humaine et téléphone physique restent des critères distincts non exécutés. Android job skipped intentionnel.

## Campagnes transversales et résiduel

Build 48563439205 3/4 SUCCESS, seul job JIA Ultra — full video decode (no media artifacts) 149211838442 FAILURE. Cause directe attestée : runner Ubuntu 26.04 (resolute), étape command -v ffmpeg && command -v ffprobe || (sudo apt-get update && sudo apt-get install -y ffmpeg), apt ne trouve pas ffmpeg (E: Unable to locate package ffmpeg, exit 100 à 14:05:17 UTC). Aucun décodage exécuté par ce job; aucune régression vidéo/3D démontrée. Prochaine correction proposée : cibler un runner Ubuntu LTS explicite avec ffmpeg/ffprobe vérifiables (p.ex. ubuntu-24.04) et réexécuter les assertions de décodage sans les réduire ni publier les médias privés. Vérifier disponibilité et provenance des dépendances. Résultat antérieur 65/65 de reconstruction reste distinct; approbation humaine et asset Ultra final non attestés.
B1 48563439617 18/19 SUCCESS, 0 FAIL, autres états [{"id":149217570950,"name":"B1 — matrice intégrée rôles, états, frontières et écrans","status":"in_progress","conclusion":null}]. Identity 48563438871, Security 48563438851, Afrique 48563439022 : 1/1 SUCCESS chacun. Les preuves sont sur révisions identifiées, pas un score global métier.

## Registre de reprise

F01 photos/institution et notifications internes : VERT hébergé sur 27b2fc0f, à requalifier sur nouveau candidat si nécessaire; B2 hébergé précédent 70/71, réserve Gmail « talent denied Gmail token use » non résolue (B2 laboratoire actuel 68/68 ne suffit pas à prouver Gmail hébergé). F02 OTP génération/vérification vert laboratoire, réception externe et activation preview jaunes. F03 Android APK preview précédent vert build, physique et release jaunes. F03 Voix API hébergée VERT 53/53 B3, écoute/physique distincts. F03 Ultra nouvelle réserve CI installation ffmpeg ROUGE, ancienne structure verte, revue/asset final jaunes. F03-NATIVE non engagé, F04 non engagé. Priorité suivante : correction du runner Ultra puis diagnostic Gmail hébergé; pas de refonte des périmètres déjà prouvés. Aucun changement code, relance ou promotion PROD durant ce contrôle. [skip ci]

---

# 10/12/2026 — F03 voix : correction TS2769, relance globale et preview dédiée

Mandat : correction unique du typage ProcessEnv après construction eSpeak NG réussie sur Vercel. Commit applicatif f2acf7c5edff71d30a59386396ea2affc018ac3f : lib/jia/serverTimedVoice.ts, ajout explicite NODE_ENV:process.env.NODE_ENV??"production" dans l'environnement enfant minimal de spawn. PATH, LANG et chemin de données linguistiques conservés; aucune propagation ...process.env, aucun cast contournant le contrôle des types, aucun secret serveur transmis. Auth, validation du corps, quotas, limites de synthèse inchangés. Cause antérieure prouvée TS2769 et erreur secondaire never; ne pas déclarer le build intégral vert avant preuve.

Candidat Vercel exact f2acf7c5, dpl_R7BcEMSdiZnjBR9tvF85eBZbYLcf, target Preview/null sur configuration e2e/recette sans réécrire la branche, URL https://jobly-c0651-29jbimx0q-portfolio-5555.vercel.app. État au relevé : BUILDING. Ancienne preview fonctionnelle 27b2fc0f préservée. Preuve antérieure de bundle cible 18 922 763 octets et 7/7 tests sur Vercel reste historique e332d341; ne pas la confondre avec disponibilité endpoint du nouveau candidat.

Recette hébergée retargetée : 71d311ad (hosted-access), 083ce59d (runner), 21eb53ed (workflow). Préflight 36 essais bornés espacés de 10 s, tolère redirections/404 transitoires de construction sans les suivre, refuse 401/403 non applicatif, exige 401 JSON exact « Session requise. » avant fixture. OIDC court et cloisonnement origines conservés. B3 seul sur push, APK volontairement ignoré. Nouveau run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48563438935 job 149211652612 en cours au relevé; objectif 53/53 dont six voix réelles, nettoyage attesté. Aucun PASS hébergé anticipé.

## Requalification
- Voix dédiée 48563329601 / 149211260288 SUCCESS sur f2acf7c5.
- B234 48563329692 : 10/13 SUCCESS, 0 FAIL; états restants [{"name":"B3 — applicative E2E API et Chromium","id":149211262039,"status":"in_progress","conclusion":null},{"name":"B4 — applicative E2E API et Chromium","id":149211262198,"status":"in_progress","conclusion":null},{"name":"B2 — applicative E2E API et Chromium","id":149211262295,"status":"in_progress","conclusion":null}]. Les trois jobs techniques auparavant rouges ont réussi au relevé initial (10/13), signe de levée du verrou typecheck dans leur périmètre.
- Build initial 48563329880 annulé par nouvelle campagne, pas un échec métier ni un succès. Build de remplacement 48563439205 (4 jobs), B1 48563439617, Identity 48563438871, Security 48563438851 en attente/en cours au relevé; Afrique 48563439022 SUCCESS. Les commits de retargetage sont CI uniquement, le code applicatif candidat reste f2acf7c5.
- Registre : F03 voix moteur local VERT, build complet et endpoint hébergé en requalification. F01 photos/institution et notification in-app verts sur ancien candidat 27b2fc0f; Gmail 1 défaut distinct B2 à traiter; OTP livraison/activation, Android physique, Ultra esthétique, migration native et F04 restent ouverts. Aucun déploiement PROD, aucun nouveau fournisseur payant ni modification DB. Checkpoint [skip ci].

---

# 10/12/2026 — Contrôle des résultats F03 voix : bundle Vercel construit, compilation TypeScript bloquée

Candidat exact e332d3413caeab7f969a30015fe51a2d7d7d64d7, deployment dpl_AYdjDWbJvkwpJFdmAQuDLQLgxdz4, target preview, état ERROR. Preuve Vercel : HOSTED_VOICE_BUNDLE_OK revision=4870adfa25b1a32b4361592f1be8a40337c58d6c bytes=18922763; les 7 tests du moteur réel (FR/EN/AR/PT/ES/SW, WAV, phonèmes et expressions) PASS sur image Amazon Linux cible; compilation Next.js optimisée réussie, puis échec du contrôle des types. Ceci prouve construction et tests du bundle sur l'infrastructure Vercel, pas disponibilité d'une fonction déployée. Laboratoire dédié 48561084033 7/7 toujours vert. Le premier défaut CMake et le masquage resolvePath sont corrigés.

Cause racine du nouveau blocage démontrée dans logs Vercel et GitHub : lib/jia/serverTimedVoice.ts:15:84, TS2769, « Property 'NODE_ENV' is missing ... but required in type 'ProcessEnv' ». L'objet env minimal du processus enfant introduit pour éviter la transmission des secrets ne satisfait pas le type ProcessEnv étendu par Next. Erreurs secondaires child.kill/on/stdin/stdout/stderr type never et code implicit any résultent de la surcharge spawn non résolue. Correctif recommandé : ajouter explicitement NODE_ENV: process.env.NODE_ENV ?? "production" à l'environnement enfant minimal, conserver PATH/LANG/chemin data et ne jamais réintroduire ...process.env ni cast masquant le défaut. Exécuter typecheck, build, tests vocaux, puis redéployer un SHA exact et requalifier B3 hébergé.

Résultats terminés : B234 48561084643 7/13 (6 échecs technique/runtime B2/B3/B4, journaux des six jobs confirmant même erreur TS); B1 48561182081 17/19 (LOT-01 et matrice intégrée même compilation); Typecheck/build 48561182265 3/4; Identity V2 48561181884 0/1 même compilation; Afrique 48561182000 et Security 48561182039 1/1 chacune. B3 hébergé 48561181855 job 149203645531 : préflight 302, kind other, exactApplicationGate=false, redirect=true, recette SKIPPED, aucun fixture créé par ce job. Preview ERROR au relevé. Le 302 seul ne prouve pas une régression OIDC; ancienne preview avait 3/3 gate OIDC verts. Android skipped volontaire. Les résultats de ces campagnes concernent des SHA distincts (code e332d341 et CI 3d60721e), ne pas les additionner aux anciens résultats verts ni les assimiler à une régression métier exécutée.

Registre : bundle voix sur build Vercel VERT 7/7; build application ROUGE sur nouveau candidat; voix endpoint hébergé NON QUALIFIÉE; ancien candidat 27b2fc0f conserve preuves photos et institution authentifiées, notifications internes, B4 42/42 et B2 70/71 (Gmail distinct à traiter), OIDC 3/3, 39/39 ancienne CI. Livraison externe OTP/activation, Android physique, approbation Ultra et migration native intégrale non closes. Aucun nouveau changement applicatif, aucune relance ni promotion PROD pendant ce contrôle documentaire. Priorité unique de reprise : corriger typage env sans affaiblir isolation, vérifier CI, redéployer preview et lancer recette réelle six langues. [skip ci]

---

# 10/12/2026 — F03 voix hébergée : intégration du moteur au build Vercel et requalification

Mandat exclusif priorité vocale J'IA hébergée. État des preuves antérieures sur preview 27b2fc0f : B4 42/42 PASS (institution UI authentifiée et isolation), B2 job 149187734314 70/71 PASS, cleanupVerified=true, photo UI consent/reload PASS, notification UI visible et isolée PASS; unique échec « talent denied Gmail token use », HTTP réel non journalisé, à diagnostiquer séparément (ne pas supposer accès indu). F01 Photos et Institution désormais VERTES sur périmètre hébergé testé. F02 notification in-app hébergée verte, livraison externe et activation jaune. B3 44/49, cinq échecs vocaux, cleanup=true. OIDC 3/3 vert, nettoyage précédent 5 identités + 2 institutions vérifié. Android APK preview vert compilation, physique jaune. Ultra structure verte, revue finale jaune.

## Construction et corrections
- Analyse : route timed-voice répondait 503 si JIA_TIMED_VOICE_BINARY absent avant même contrôle auth/validation. Inventaire cible absent; statut HTTP précis précédent non journalisé. Réutilisation eSpeak NG, pas de nouveau prestataire ni envoi de texte à une API tierce. Docs Vercel build-image Amazon Linux 2023 et Next outputFileTracingIncludes. Source upstream 1.52.0 figée SHA 4870adfa25b1a32b4361592f1be8a40337c58d6c (tag vérifié). Pas d'exécutable téléchargé arbitrairement au runtime.
- f7600707 : build-hosted.sh compile bibliothèque statique et helper existant dans image cible, désactive audio matériel/MBROLA/sonic optionnel, données linguistiques compilées, licence et référence source conservées, ldd, sept tests réels sur les six profils avant installation du bundle privé runtime/jia-voice. Pas de données utilisateur en build.
- 396463c8 : chemin data parent explicite. b717621a : résolution binaire absolu et exécutable, fallback bundle local. bae0cac7 : auth, origine, JSON, corps borné et langue contrôlés AVANT vérification disponibilité moteur, 503 fail closed si absent. d4e8f4e2 : traçage de fichiers limité à route /api/jia/timed-voice; c616a8ff : buildCommand Vercel; eb3f33d8 : bundle généré ignoré Git. 81916d74 : environnement enfant limité à PATH, LANG et chemin des données; aucun secret serveur transmis au processus vocal.
- Première preview dpl_2z2mo83weovgQPy9BeLjMY8RAH87 SHA 81916d74 : ERROR. Logs Vercel : CMake installé, source exacte récupérée, erreur ligne 36 « Expected a newline, got identifier ... add_executable ». Campagne locale 48560760338 3/7, quatre échecs dus au masquage de resolve (node:path) par callback Promise, valeur retournée non conforme. 4f2a9243 ajoute newline avant cible CMake; e332d341 alias resolvePath corrige conflit. Ne pas masquer les échecs initiaux.
- Nouvelle preuve locale : 48561084033, job 149203290031 SUCCESS sur e332d341. Candidat exact hébergé dpl_AYdjDWbJvkwpJFdmAQuDLQLgxdz4, URL https://jobly-c0651-h0mv2t9y3-portfolio-5555.vercel.app, target preview, configuration e2e/recette, BUILDING au relevé. Ancienne preview 27b2fc0f conservée; aucune promotion ni modification PROD.
- 08eddcd8/4406bf80/5120489e puis ff56a408/dbe1fcd5/3d60721e : recette ciblée B3 sur nouveau candidat e332d341, OIDC existant, renouvellement, préflight exact avant fixtures, journal HTTP sûr (route/méthode/auth booléenne/status) pour voix et futur Gmail; tests WAV/phonèmes/amplitude/profil pour FR EN AR PT ES SW (quatre nouveaux contrôles), limites et cache. Push déclenche B3 seul, manual dispatch B2/B3/B4 et APK. Nouvelle campagne 48561181855, job 149203645531 en cours, Android skipped volontaire. Précédente campagne 48560933582 visait preview ERROR, résultat non retenu comme qualification du nouveau candidat. Autres workflows automatiques en cours; cancellations de build/B1 ne valent pas succès.

## Registre de reprise
F03 voix : moteur local réqualifié VERT; bundle cible et endpoint six langues encore en qualification. Attendre preuve build HOSTED_VOICE_BUNDLE_OK, READY exact et B3 53/53 attendus, cleanup=true. Si nouveau build échoue, lire logs précis, corriger sans réduire assertions. Écoute humaine/téléphone non couverts. F01 photos/institution et notifications internes hébergées vertes sur candidat antérieur; B2 Gmail 1 échec distinct à traiter avec diagnostic HTTP/auth et non contournement. F02 livraison externe/activation, F03 Android physique et Ultra review, migration native intégrale et F04 restent ouverts. Aucun fournisseur payant activé, aucune promotion PROD, aucune modification DB intentionnelle dans cette passe. Checkpoint [skip ci].

---

# 10/12/2026 — Verrou GitHub→Vercel levé, institution hébergée verte, correction runner et reprise

Preuve définitive : run 48556122702 (d3dacc9d), trois préflights OIDC SUCCESS dès tentative 1, 401 JSON exact de l'application, aucun redirect, credentialAvailable=true, legacySecretPresent=false. L'autorisation Trusted Sources est donc effective pour ces workloads Preview, même si le champ n'était pas renvoyé par get_project. Le secret historique absent est confirmé; accès sécurisé sans secret permanent ni ouverture PROD. Trois jobs ont réellement dépassé le gate puis échoué à cause de la même exception Chromium TargetClosedError2 « route.fetch: Request context disposed » lors de requêtes d'assets encore actives. Aucun rapport final ni cleanup certifié pour cette tentative; ne pas compter ces jobs comme verts.

## Correction et qualification supplémentaire

Commit ed05b0ecc018a5e777d0115e70e253638ef09a93 : gestion de fin de vie des contextes Playwright, unrouteAll({behavior:"wait"}) avant fermeture, drainage et interception des erreurs tardives, rejet des requêtes pendant fermeture, signalement des erreurs actives, journal progressif HOSTED_CHECK et identifiant de fixture non sensible. Aucun code métier modifié. Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48556690031 :
- B4 149187734852 SUCCESS, 42/42 PASS, cleanupVerified=true, contrôle positif institution UI authentifiée scoped to own program PASS sur deux viewports; appartenance, isolation et révocation réelles via preview. Réserve F01 Institution désormais VERTE pour ce périmètre hébergé.
- B3 149187734801 FAILURE, 44/49 PASS, cleanupVerified=true. Cinq échecs : timed voice requires authentication, rejects unsupported language, rejects oversized text, authenticated native timed voice fr et en. Les logs redacted ne donnent pas le statut HTTP réel. Hypothèse forte : binaire absent du dernier inventaire Vercel et route retourne 503 avant auth/validation si env absent; à confirmer via diagnostic de statut sans données sensibles. Autres assertions B3 vertes; défaut vocal cible distinct du verrou OIDC.
- États au relevé : [{"name":"B2 — hosted API and authenticated browser","id":149187734314,"status":"in_progress","conclusion":null},{"name":"B3 — hosted API and authenticated browser","id":149187734801,"status":"completed","conclusion":"failure"},{"name":"B4 — hosted API and authenticated browser","id":149187734852,"status":"completed","conclusion":"success"},{"name":"Android — signed debug APK targeted at exact E2E preview","id":149187737506,"status":"completed","conclusion":"skipped"}].
Recovery logs : 2026-12-10T13:30:32.1472665Z ABORTED_HOSTED_FIXTURES_CLEANUP_OK {"identities":5,"institutions":2,"verified":true}

## Récupération des fixtures interrompues

Lecture seule JOBLY-E2E a confirmé exactement cinq comptes synthétiques créés dans la fenêtre du run interrompu (B2 2, B3 2, B4 1), trois marqueurs UUID e2e_ci_run et deux institutions DRAFT B4. Aucun accès PROD. 066221e0 : script e2e/hosted-aborted-cleanup.mjs, liste figée des identités exactes vérifiées par app_metadata, email synthétique et correspondance User, programmes DRAFT et appartenance exactes; nettoyage scoped notifications, profils, stockage privé par UUID, conversations, institutions et identités Auth, postcontrôle. 9581d828 : workflow dédié jobly-hosted-recovery.yml, run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48556897942, job 149188478337, état [{"id":149188478337,"status":"completed","conclusion":"success"}]. Ne pas déclarer les anciennes fixtures nettoyées avant preuve; ne pas supprimer des comptes hors liste. Les nouvelles recettes utilisent des marqueurs distincts. Les comptes concernés sont exclusivement synthétiques, aucun changement de configuration/production.

## Nouveau registre

GitHub→Vercel : VERT 3/3. Runner Chromium : correction intégrée, B4 et B3 rapportés avec cleanup=true, B2 selon état ci-dessus. F01 Institution VERT hébergé sur candidat exact; F01 Photos selon résultat B2; F02 OTP natif/notifications internes verts en laboratoire, réception externe et activation restent non prouvées; F03 voix ROUGE hébergé 5 contrôles spécifiques, moteur E2E reste vert; F03 Android APK preview vert, physique jaune; F03 Ultra structure verte, asset/revue jaune. F04 non engagé. Aucun nouveau fournisseur payant, aucune modification code métier, aucune promotion. Prochaine reprise : vérifier B2 et récupération, puis isoler le diagnostic/provisionnement moteur vocal hébergé; ne pas rouvrir la liaison OIDC déjà prouvée. Checkpoint [skip ci].

---

# 10/12/2026 — Relance ciblée du verrou GitHub → Vercel par identité OIDC

Mandat : lever le préflight rouge commun B2/B3/B4 hébergés, préserver la protection Vercel et les preuves déjà vertes, puis relancer seulement les recettes concernées dans la campagne dédiée. Candidat applicatif inchangé SHA 27b2fc0f168bdf33dabdad14d0b73958552bb54b, preview dpl_GLDENozdhaqHHdSy5hHjCaS57xTs, https://jobly-c0651-nthus33kw-portfolio-5555.vercel.app. Nouveau contrôle via accès Vercel authentifié plateforme : /api/auth/profile-photo renvoie 401 JSON {"message":"Session requise."}, private/no-store. Le précédent échec CI « exact hosted application gate not reached » est établi; la cause HTTP exacte n'était pas journalisée.

## Correction de liaison et cloisonnement

Lecture du projet Vercel JOBLY prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ : SSO actif (all_except_custom_domains), passwordProtection présente, aucun Trusted Sources renvoyé par get_project, aucun bypass projet renvoyé. Documentation officielle https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/trusted-sources : règle OIDC d'identité de workload recommandée, disponible sur tous plans. Sous mandat explicite de rétablir la liaison, requête update_project envoyée avec règle Trusted Sources, issuer https://token.actions.githubusercontent.com, aud https://vercel.com/portfolio-5555/jobly-hosted-e2e, repository kenzimayaka-glitch/Jobly, repository_id 1362240027, ref refs/heads/fix/jobly-b1-freshness-20261201, workflow_ref exact .github/workflows/jobly-final-hosted.yml sur cette branche, event_name push/workflow_dispatch, destination preview exclusivement. Aucun accès production supplémentaire, aucun accès public, pas de secret statique généré. Réponse d'update sans erreur apparente, mais ni réponse d'update ni relecture get_project ne contiennent trustedSources : persistance NON attestée; vérifier résultat effectif du préflight et, si nécessaire, dashboard Trusted Sources, ne pas déclarer la règle active sur le seul retour. SSO et présence passwordProtection inchangés en lecture.

- 9e206d51 : e2e/hosted-access.mjs, demande d'identité GitHub à durée courte via endpoint d'émission officiel, audience dédiée, vérification locale des claims attendus/expiration (signature vérifiée par Vercel), masque CI, renouvellement avant expiration, requête sans redirection, préflight exigeant le 401 JSON de l'application, diagnostic limité au booléen de disponibilité, statut HTTP, catégorie MIME, classe d'erreur et nombre d'essais. Aucun contenu sensible dans rapports.
- e8f0035f : final-hosted-runtime.mjs utilise OIDC dynamique pour API et navigateur, seulement sur origine exacte de preview; interception Chromium transmet réponse upstream réelle sans suivre redirection avec credential, autres origines interdites sauf Supabase E2E pour session de test. Session navigateur semée une seule fois (pas de réinjection au reload), vérification exacte du gate et propriétaire E2E avant mutation.
- d3dacc9da86a1c2530fc25bdd10b2548278a4b4b : workflow jobly-final-hosted.yml, permission id-token: write limitée aux trois jobs hosted, lecture dépôt seulement, contrôle syntaxe des deux scripts, préflight avant création de fixture, secret Supabase seulement dans étape recette. Rebuild APK ignoré sur push car preuve existante 16405547157, toujours disponible sur run 48544684043. Pas de désactivation protection, pas de promotion, aucun nouveau service payant.

## Relance et preuve

Run [48556122702](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48556122702) sur d3dacc9d, trois jobs ciblés B2 149185705871, B3 149185705497, B4 149185705925. États au relevé : [{"id":149185705497,"name":"B3 — hosted API and authenticated browser","status":"in_progress","conclusion":null,"preflight":"success"},{"id":149185705871,"name":"B2 — hosted API and authenticated browser","status":"in_progress","conclusion":null,"preflight":"success"},{"id":149185705925,"name":"B4 — hosted API and authenticated browser","status":"in_progress","conclusion":null,"preflight":null},{"id":149185708049,"name":"Android — signed debug APK targeted at exact E2E preview","status":"completed","conclusion":"skipped","preflight":null}]. Android skipped intentionnel sur push, pas un échec ni nouveau succès. Campagnes transversales déclenchées automatiquement : build 48556122540, Identity 48556122568, Afrique 48556122615, Security 48556122721, B1 48556122733. Aucun PASS hébergé anticipé.

## Registre de reprise

F01 photos/institution : laboratoire VERT, smoke hébergé antérieur VERT, préflight précédent ROUGE, OIDC en requalification. F02 : défaut OTP 8 chiffres et notifications in-app VERT, préflight en requalification, livraison réelle et activation preview encore JAUNES. F03 Android : APK exact preview VERT, accès physique et release JAUNES. F03 voix : laboratoire VERT, POST hébergé non exécuté à ce stade, moteur cible absent au dernier inventaire. F03 Ultra : structure VERT, revue/asset final JAUNES. F04 non engagé. Priorité : lire HOSTED_ACCESS et HOSTED_PREFLIGHT sur les trois jobs; si 401 JSON exact, vérifier assertions positives et cleanup. Si règle non reconnue, vérifier configuration Trusted Sources dans dashboard (règle limitée ci-dessus), sans élargir le périmètre. Aucun changement applicatif/DB, aucune promotion PROD; seul changement de configuration demandé est la règle OIDC Preview de recette. Checkpoint documentaire [skip ci].

---

# 10/12/2026 — 13h45 Douala — Résultats finaux de la campagne hébergée F01–F03

Ce relevé remplace les états « en cours » du checkpoint hébergé précédent. Qualification CI de la révision applicative 27b2fc0f toujours 39/39 SUCCESS (157/157 assertions runtime B234). Nouvelle révision de recette/CI 8029eff3372d21627708f4ce0436d37a2c302cf4 : cinq campagnes transversales toutes terminées, 26/26 jobs SUCCESS (B1 48544683903 19/19; build 48544684170 4/4; Identity V2 48544683924 1/1; Afrique 48544683964 1/1; Security 48544684031 1/1). Ces résultats ne sont pas additionnés au précédent 39/39 pour un score métier.

## Résultats hébergés exacts

Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48544684043 : 1/4 SUCCESS, 3/4 FAILURE, terminé. B2 job 149145568702, B3 job 149145569263, B4 job 149145569099 : syntaxe/dépendances et préparation réussies, échec commun à l'étape « Check actual application gate (no fixtures before protection access) ». Logs 12:23:02–12:23:15 UTC : « BLOCKED: exact hosted application gate not reached », exit 1. L'étape « Execute hosted qualification (E2E only) » a été SKIPPED dans les trois jobs; aucun fixture créé par ces runners, aucune assertion métier positive exécutée, aucun défaut fonctionnel nouveau établi. Le log ne donne ni statut HTTP ni type de réponse effectivement reçus à chaque tentative, ni présence du secret CI. Ne pas présenter l'hypothèse protection Vercel/secret absent ou invalide comme cause racine démontrée. Le candidat était READY et 12/12 contrôles HTTP antérieurs via accès Vercel authentifié plateforme conformes; ce chemin est distinct de celui du runner GitHub.

## Android Preview — nouvel acquis

Job 149145569240 SUCCESS, BUILD SUCCESSFUL en 2m09, vérification apksigner réussie. APK compilé depuis 27b2fc0f avec -PjoblyBaseUrl=https://jobly-c0651-nthus33kw-portfolio-5555.vercel.app, archive contenant app-debug.apk, SHA256SUMS et qualification.txt. Artefact [16405547157](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48544684043/artifacts/16405547157), 23 846 413 octets, digest archive sha256:7d6b637bffad47d49af50431dffffeada269acea35da3f9b620b3691383b2dd4, expire le 17/12/2026 à 12:24:09 UTC. Signature debug seulement, aucun secret de contournement embarqué. Le build cible la preview, mais ne démontre pas l'accès effectif depuis téléphone, l'installation physique, ni la migration native intégrale; physical=NOT_EXECUTED, release=NOT_EXECUTED. La protection Vercel peut encore nécessiter une authentification plateforme dans l'APK.

## Registre de reprise actualisé

| Lot | Acquis | Réserve |
|---|---|---|
| F01 Photos/Institution | VERT laboratoire et 12/12 smoke HTTP antérieurs | ROUGE infrastructure de recette hébergée (B2/B4), parcours positif non exécuté; statut métier JAUNE |
| F02 OTP/notifications | VERT défaut OTP 8 chiffres, in-app, 68/68 B2 laboratoire | ROUGE même préflight, activation désactivée sur preview et livraison externe non prouvée; statut métier JAUNE |
| F03 Android | VERT APK debug exact preview, signature vérifiée, artefact disponible | JAUNE téléphone réel, accès preview, permissions et release |
| F03 voix | VERT moteur laboratoire FR/EN 49/49 B3 et 7/7 dédiés | ROUGE même préflight B3, binaire cible absent du dernier inventaire; POST hébergé non exécuté |
| F03 Ultra | VERT reconstruction 65/65, page assistant 200 antérieure | JAUNE asset final et approbation esthétique/physique, releaseReady=false |
| F03-NATIVE | Socle hybride existant | NON ENGAGÉ migration native des pages métier |
| F04 | Non engagé | Qualification cible et mandat de promotion requis |

Priorité unique de reprise recommandée : diagnostiquer la liaison GitHub runner -> preview avant toute relance métier. Ajouter diagnostic strictement non sensible (présence booléenne du credential d'automatisation, statut HTTP, type MIME, classe d'erreur/timeout, nombre de tentatives; jamais jeton, URL de partage, corps ou cookies). Vérifier le mécanisme d'accès autorisé existant, utiliser credential CI protégé et limité à la recette si disponible, sans désactiver les protections ni exposer un secret; obtenir l'autorisation nécessaire si changement de contrôle d'accès requis. Ensuite relancer uniquement les 3 jobs échoués ou campagne corrigée, vérifier identité du fixture E2E avant mutation et cleanup. Activer les flags uniquement sur preview après vérification des dépendances et autorisation, qualifier livraison sur destinataire de test autorisé, provisionner moteur vocal compatible et revoir Ultra en privé. Aucun changement applicatif, de configuration, de visibilité, de production ni nouveau fournisseur payant engagé lors de ce contrôle. Pas de relance demandée dans cette passe; checkpoint documentaire [skip ci].

---

# 10/12/2026 — BULK FINAL F01–F03 : recette hébergée, candidat exact et nouveau registre

Mandat : qualifier la version hébergée, sans promotion PROD ni faux vert. B1 48541348996 désormais 19/19 SUCCESS sur 27b2fc0f. Six workflows de cette révision = 39/39 jobs SUCCESS; B234 157/157 assertions runtime (68+49+40). Candidat exact déployé par API Vercel sur configuration e2e/recette, sans réécrire la branche (divergente 376/964 commits au compare), target preview/null, ID dpl_GLDENozdhaqHHdSy5hHjCaS57xTs, SHA 27b2fc0f168bdf33dabdad14d0b73958552bb54b, READY, URL https://jobly-c0651-nthus33kw-portfolio-5555.vercel.app. Les paramètres E2E spécifiques existants sont associés à e2e/recette; la recette positive vérifie l'identité exacte du fixture E2E avant toute mutation hébergée. Aucun secret affiché, aucun changement de protection ni de paramètres PROD.

Contrôles HTTP effectués via accès Vercel authentifié plateforme, anonyme applicatif : 7 pages HTTP 200 (/, /talent/profile, /institution/mobility, /notifications, /auth/recovery, /auth/activation, /ai/companion); 5 API JSON avec statut attendu et no-store (/api/auth/profile-photo 401, photo inexistante 404, notifications 401, institution/mobility/dashboard 401, profile 401). GET /api/jia/timed-voice 405 attendu pour méthode non prise en charge, pas une preuve vocale. Activation HTML affiche « Ce parcours n’est pas encore disponible » : gate désactivé sur cette preview, pas de validation du parcours réel. Inventaire Vercel : JIA_TIMED_VOICE_BINARY et flags publics d'activation/récupération non listés; ne pas déclarer moteur ou livraison actifs. Pas d'envoi de test externe effectué, pas de boîte autorisée de réception fournie. Pages 200 ne prouvent pas le rendu authentifié ni la couverture métier. Protection Vercel conservée, accès MCP par lien temporaire non publié.

Nouvelle recette `e2e/final-hosted-runtime.mjs` commit 7f74c2e2 : réutilisation runner réel B234, cible HTTPS immuable, contrôle préflight auth JSON, jetons fixtures synthétiques et identité interne exacte avant mutations, contexte Chromium avec routage limité preview et Supabase E2E, navigateur mobile 390 et desktop 1280, consentement photo via interface et reload/révocation, notification visible au propriétaire et non au tiers, institution DRAFT propre visible et étrangère absente, tests voix FR/EN par endpoint réel sans moteur local simulé, nettoyage exact. Tests locaux antérieurs conservés. Workflow `.github/workflows/jobly-final-hosted.yml` 8029eff3372d21627708f4ce0436d37a2c302cf4 : run 48544684043 (https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48544684043), trois jobs hosted B2/B3/B4 et APK debug configuré pour preview, accès de recette via éventuel secret d'automatisation CI existant (non confirmé; gate échoue si plateforme inaccessible, sans désactiver protection), APK sans secret embarqué, signature et SHA. État au relevé : [{"name":"B2 — hosted API and authenticated browser","id":149145568702,"status":"in_progress","conclusion":null},{"name":"B4 — hosted API and authenticated browser","id":149145569099,"status":"in_progress","conclusion":null},{"name":"Android — signed debug APK targeted at exact E2E preview","id":149145569240,"status":"in_progress","conclusion":null},{"name":"B3 — hosted API and authenticated browser","id":149145569263,"status":"in_progress","conclusion":null}]. Syntaxe des trois runners validée au relevé précédent. Nouveaux workflows transversaux automatiques : 48544684170 build, 48544683903 B1, 48544683924 Identity, 48544683964 Afrique, 48544684031 Security; pas de réussite anticipée. Candidat hébergé reste SHA 27b2fc0f, commits suivants ajoutent seulement recette/CI/documentation.

Registre : F01 smoke hébergé négatif VERT, positif authentifié JAUNE campagne lancée; F02 OTP natif/in-app VERT, activation flag désactivé et livraison externe JAUNE, ne pas confondre generateLink avec livraison; F03 Android build preview en cours, test physique et signature release non exécutés; F03 voix route GET 405 attendue, POST authentifié à vérifier, binaire cible absent de l'inventaire; F03 Ultra page assistant 200, modèle privé reste releaseReady=false et revue visuelle/physique non exécutée; F03-NATIVE distinct non engagé; F04 production non engagée. Seuls les critères objectivement prouvés deviennent verts. Aucun nouveau fournisseur payant activé. Checkpoint [skip ci].

---

# JOBLY — ÉTAT DE RÉFÉRENCE CONSOLIDÉ | 10 décembre 2026

**Point de reprise prioritaire.** Ce bilan prévaut sur les statuts historiques ci-dessous lorsqu'ils portent sur la même preuve. Historique intégral conservé. Périmètre exclusif JOBLY. Branche de travail `fix/jobly-b1-freshness-20261201`. Révision applicative corrective de référence `27b2fc0f168bdf33dabdad14d0b73958552bb54b`; les commits suivants sont des checkpoints documentaires [skip ci]. Ne pas interpréter une preuve de laboratoire comme une certification de production.

## 1. Tableau de bord des campagnes

| Campagne | Résultat constaté | Preuve / périmètre |
|---|---|---|
| B1 | 18/19 jobs SUCCESS, 0 FAIL | [48541348996](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348996), SHA 27b2fc0f |
| B2/B3/B4 | 13/13 jobs SUCCESS | [48541348842](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348842), SHA 27b2fc0f |
| B2 runtime | 68/68 PASS, nettoyage vérifié | [149133995038](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348842/job/149133995038) |
| B3 runtime | 49/49 PASS, nettoyage vérifié | [149133995110](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348842/job/149133995110) |
| B4 runtime | 40/40 PASS, nettoyage vérifié | [149133994564](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348842/job/149133994564) |
| Typecheck et build | 4/4 SUCCESS | [48541348802](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348802), SHA 27b2fc0f |
| Identity V2 | 1/1 SUCCESS | [48541348672](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348672), simulation UI isolée |
| Security Core | 1/1 SUCCESS | [48541348834](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348834) |
| Registre Afrique | 1/1 SUCCESS | [48541348768](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348768) |
| B5 | 9/9 SUCCESS | [48517710631](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48517710631), SHA bca3e204, preuve historique distincte |
| Android | 3/3 SUCCESS | [48539643438](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539643438), SHA 74e90c61 |
| Voix réelle | 7/7 PASS | [48539695733](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539695733), SHA b34538b2 |
| Ultra reconstruction | 46 tests Python + 19 runtime, SUCCESS | [48539841014](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539841014), SHA 6f1a4e39 |

Dernière révision corrective : 38/39 jobs SUCCESS, 0 FAIL, 1 autre(s) état(s). B1 restant : B1 — matrice intégrée rôles, états, frontières et écrans (149136784177, in_progress/non conclu). B234 : 157/157 assertions runtime, zéro échec, nettoyage vérifié pour chacun des trois lots. Les preuves Android, B5, voix dédiée et Ultra ne sont pas additionnées aux 39 jobs car révisions/mesures distinctes. Baseline précédente bca3e204 : B1 19/19, B234 13/13, B5 9/9, sept workflows SUCCESS. Toute nouvelle évolution fonctionnelle requiert requalification pertinente sur le candidat exact.

## 2. Backend, données et confidentialité — acquis antérieurs conservés

- Supabase E2E `ofqqrryamslxoqkklraw`, PROD `mpoyaegtwtmhookdzqdy`. Dernier rapprochement prouvé : 5685 éléments identiques, 184 tables, 2164 colonnes, 760 contraintes, 596 index, 404 politiques, 84 RPC, 1416 droits, 54 pays, 15 langues, 8 buckets. JobSource 0 E2E/3 PROD volontaire; données métier non clonées. Huit buckets privés réconciliés, sept objets PROD préservés. Dérogation propriétaire sauvegarde (utilisateurs de test) distincte d'une preuve de backup.
- Photos V3 : consentement explicite, stockage privé, normalisation JPEG/PNG/WebP et Hero PNG, lecture propriétaire signée 60 s, proxy public conditionné au consentement courant, retrait immédiat, remplacement réinitialisant la visibilité, héritage non normalisé privé; contrôle des accès et nettoyage de fixtures prouvés. Aucun effacement de copie déjà téléchargée promis. B5 média/propriété Gmail 11/11 sur job 149053065719.
- F01 `8c53ae12` : B2 64/64, B4 40/40 (run 48538198667); notification propriétaire, isolation de comptes, lecture idempotente, photo privée refusée à tiers, institution VIEWER refusée, administrateur limité à sa propre institution/programme DRAFT et révocation immédiate. Réaffirmé par B234 actuel sur périmètre testé. UI authentifiée hébergée positive non prouvée.

## 3. F02 — défaut OTP définitivement corrigé en laboratoire

Historique : 67/68 sur deux runs (48538961207 et 48539550521), erreur « Native six-digit proof unavailable ». Cause racine confirmée par log 12:04:46 UTC du job 149133995038 : présence=true, longueur=8, numérique=true. Ancien contrat six chiffres incompatible avec OTP fournisseur huit chiffres. Correction sans réduction de sécurité :
- `45d5f021` : politique commune email OTP 6–10 chiffres ASCII, chaîne uniquement, zéros initiaux conservés. Code temporaire de première activation interne strictement six chiffres inchangé.
- `45a908d7`, `b257ca1b`, `5dbce4c9` : récupération mot de passe/identifiant et confirmation contact, UI et serveur alignés; `a0ea52f0`, `72f96409` : inscription sans troncature et libellés FR/EN/AR/PT/ES/SW.
- `c153ba61` : notifications, identifiant UUID strict, réponses private/no-store et nosniff; isolation, inexistence, erreurs malformées et idempotence testées.
- `9346a09f`, `242d28d8` : simulations navigateur FR/EN et limites de format, régression code interne; `27b2fc0f` : preuve native generateLink/verifyOtp, propriétaire, révocation locale, rejeu avec client vierge rejeté, journal non sensible.
- B2 68/68 et Identity V2 SUCCESS : défaut rouge fermé. Expiration/limites de tentative applicatives conservées. Livraison réelle SMTP/SMS/push, réception par boîte autorisée et parcours complet sur hébergement restent jaunes, aucun envoi externe attesté. Ne pas confondre simulation UI et preuve fournisseur native.

## 4. F03 — APK Android, voix et Ultra

### Android
APK debug réellement compilé et vérifié (package com.jobly.android, v0.1.0 code 1, minSDK 24, cible/compile 36, JDK17, Gradle 8.13). `74e90c61` ajoute apksigner, aapt et preuve SHA. Run 48539643438 : confidentialité, cinq tests émulateur Android 15, build, 3/3 SUCCESS.
- [APK debug, artefact 16403034161](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539643438/artifacts/16403034161), 23 845 849 octets archive ZIP, échéance 24/12/2026; [provenance 16403378770](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539643438/artifacts/16403378770).
- Architecture actuelle hybride, pas native métier intégrale. Kotlin, Compose Material3, Navigation3, splash NAXA/JOBLY, navigation adaptative, thème, retour prédictif, haptique, WebView protégée unique, SMS marchand/Keystore/WorkManager. Les écrans métier restent principalement WebView; la compilation ne prouve pas les parcours physiques ni la couverture de toutes les pages.
- Inventaire du build Web 48539840925 : 335 routes dont 217 API et 118 autres dont /_not-found; 117 pages hors 404. 60 routes explicitement raccordées au registre natif (51,28%), 57 non raccordées. 32 onglets déclarés sur huit variantes de profil, 28 racines et 32 enfants distincts. Ce chiffre n'est PAS le pourcentage de rendu natif; aucune couverture Compose métier intégrale attestée. Auth/callback/share externes légitimes à traiter à part. APK par défaut sur hôte historique jobly-c0651.vercel.app, pas d'installation physique, signature release/Play Store, offline métier exhaustif et App Links non attestés.
- F03-NATIVE proposé, non engagé : P01 socle API/session/cache; P02 Talent/offres/candidatures/CV/Career OS; P03 Recruteur/ATS/Partenaire/Institution; P04 Admin/Mobility/Campus/Communautés/Events/notifications/abonnement; P05 J’IA voix et avatar; P06 qualification 117 routes par disposition, rôles, téléphone/tablette, accessibilité, offline, release. Réutiliser 217 API selon besoin, WebView limitée aux sites externes et exceptions techniques motivées. Ne pas supprimer une fonctionnalité pour obtenir 100%.

### Voix J’IA
`11d82bf7` provisionne eSpeak NG en CI B3; `ea68c15b` six contrôles runtime authentifiés FR/EN, PCM non silencieux, phonèmes/durée/profils conformes, cache privé et refus anonyme/langue/taille. Confirmés B3 49/49 sur 27b2fc0f. Six profils techniques FR/EN/AR/PT/ES/SW, 7/7 tests dédiés (ne pas compter la répétition provisionnement+recette deux fois). [Échantillons synthétiques FR/EN](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539695733/artifacts/16403118609), ZIP 309066 octets, digest sha256:174ac99213d2834b4489be006e1e42b72329f94371feec49d61b4b194edddab5. Écoute humaine, intégration sur hôte cible Vercel et téléphone non attestées. Dernier inventaire hôte : JIA_TIMED_VOICE_BINARY absent, à revérifier; pas de nouvelle infrastructure payante engagée.

### Ultra
`6f1a4e39` renforce garde de release. Reconstruction privée 14 maillages, 38 os, 13 morphes visage et 13 cou; 46+19 tests, structure sans erreur et mouvement visible qualifié. Inventaire des références vérifié. Log final : structuralAndVisibleMotion=PASS, inventory=PASS, releaseReady=false, releaseStatus=blocked, humanReview=NOT_RECORDED, physicalDevice=NOT_RECORDED, privateMediaPublished=false. Runtime asset/hash null, pas de GLB final approuvé/persisté, ne pas activer avant revue esthétique/renderer/physique et provenance/consentements confirmés. Droits attestés par propriétaire dans historique, distincts de l'approbation finale. Vérifier confidentialité du dépôt et références avant toute publication.

## 5. État hébergement et GO LIVE

Dernières preuves historiques Vercel : preview `dpl_EnNuPsvvoe41cZvciy5a3JpKk8iz`, SHA bca3e204 READY, URL https://jobly-c0651-r1vkjtikt-portfolio-5555.vercel.app; quatre contrôles hébergés négatifs (photo 401/404, notifications 401, institution 401, no-store). Pas de preuve positive authentifiée hébergée. Dernière production observée `dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM`, SHA c5fd570a89260111b8b912c5efce3bc435f6df76, non réinspectée pendant cette passe documentaire; ancien client potentiellement incompatible avec contrat photo V3. Aucune promotion effectuée. Requalification preview exacte 27b2fc0f et configuration/flags requises avant F04. Ne pas déclarer GO LIVE intégral sur preuve CI seule.

## 6. Registre décisionnel de reprise

| Lot | Clôture technique | Réserve / critère de sortie |
|---|---|---|
| F01 | VERT laboratoire | JAUNE : navigation hébergée authentifiée positive photo/institution, isolation et persistance sur candidat exact |
| F02 | VERT défaut OTP et notifications in-app | JAUNE : livraison réelle sur destinataires de test autorisés et parcours complet récupération/activation |
| F03 Android | VERT build/émulateur/confidentialité | JAUNE : APK preview isolé, téléphone physique, App Links, fluidité et permissions, signature release |
| F03 voix | VERT moteur et API E2E FR/EN | JAUNE : fournisseur effectivement disponible sur hôte cible, écoute humaine FR/EN et Android |
| F03 Ultra | VERT reconstruction technique | JAUNE : revue privée, asset final hashé, renderer, validation esthétique et physique; release bloquée |
| F03-NATIVE | Socle natif existant | NON ENGAGÉ : conversion et recette de toutes les pages métier admissibles; plan P01–P06 proposé |
| F04 | NON ENGAGÉ | Candidat exact qualifié, gates et autorisation de promotion, smoke post-déploiement et rollback |

Ordre de reprise recommandé : (1) vérifier dernier job B1 si encore actif; (2) F01/F02 hébergé positif et livraison de test autorisée; (3) F03 preuves physiques/hôte/revue privée; (4) arbitrer le périmètre natif intégral et son calendrier par rapport à F04, sans abaisser le niveau d'exigence; (5) promotion sur mandat explicite seulement après critères applicables. Les lots peuvent avancer parallèlement sans partager fixtures ou modifier PROD. Aucune dépense, aucun changement de code/configuration/DB ni publication pendant cette consolidation documentaire. Pas de score global de complétude métier inventé : les ratios sont des mesures de campagnes identifiées.

---

# 10/12/2026 — F03 qualification Android, voix et Ultra simultanée

Mandat : mise au vert F03 sans attendre F02, réutilisation stricte du socle, aucun coût ajouté ni déploiement PROD. Rôles Principal Android Native Architect, Senior Speech/Audio Integration Engineer, Principal 3D Character & Animation Engineer.

F03-Android : référence précédente 48348423457 3/3 SUCCESS (APK debug, émulateur, confidentialité). Commit 74e90c616f41d3292719b1d1587a5fe4151e07e3 ajoute au pipeline existant apksigner verify, aapt package com.jobly.android/min24/target36, SHA256SUMS et qualification.txt liés au SHA, artefact séparé de provenance. APK debug, hôte par défaut historique jobly-c0651.vercel.app, pas de signature release ni essai physique déclaré; ne pas utiliser de données commerciales en recette. Nouvelle campagne 48539643438 : privacy-tests SUCCESS, émulateur et debug en cours au relevé. Aucun APK installé à distance.

F03-voix : commit 11d82bf7 provisionne le helper eSpeak NG dans le runner B3 uniquement avant démarrage Next; ea68c15b6d86a1f6f5bed9d17c0af518081d0901 ajoute six assertions API réelle sur JOBLY-E2E : présence du fournisseur, anonyme 401, langue refusée 400, texte trop long 400, FR/EN authentifiés HTTP 200, no-store, profils exacts, PCM non silencieux, durée et phonèmes bornés. Aucun appel à un fournisseur payant, audio de fixture non publié par B3. Campagne B234 48539550521 pending au relevé, pas de PASS anticipé. b34538b2455d7dd69a14daa4fec10fe25d35c077 : workflow vocal 48539695733 SUCCESS (job 149128264356), échantillons FR/EN de phrases fixes synthétiques uniquement, artefact jobly-jia-voice-fr-en-review ID 16403118609, 309066 octets, digest sha256:174ac99213d2834b4489be006e1e42b72329f94371feec49d61b4b194edddab5, non expiré au relevé. Six profils techniques qualifiés; écoute humaine, disponibilité du binaire sur hôte Vercel/production et parcours réel Android non certifiés. Ne pas déclarer l'audio de laboratoire comme voix hébergée.

F03-Ultra : référence 8cad8dcf, 48321469847 SUCCESS, 46 tests Python, 19 runtime, 14 maillages, 38 os, 13 morphes visage et 13 cou, mouvement visible 8,0284% des pixels; pas de validation esthétique. 6f1a4e3994ce0025e6e423061bb21de28d80a875 renforce le workflow de reconstruction existant en séparant résultat structurel et releaseReady, vérifie absence d'activation si blocked, journal agrégé seulement sans publication d'image/GLB. Campagne 48539841014 queued au relevé. Les deux manifests restent intacts : runtime asset/hash null; release status blocked, rendererQualified false, preuve/relecteur absents, droits affirmés par propriétaire seulement. Les sources et dérivés ne sont pas republiés pendant cette passe. Le dépôt précédemment observé public nécessite toujours la vérification de la confidentialité des références et accès; aucune modification de visibilité effectuée ici. Aucun asset final ni approbation inventés.

F02 : sur fc183247, build, Identity V2, Security et Afrique SUCCESS; B234 48538961207 10/13 SUCCESS au dernier relevé, 3 jobs runtime en cours. F01 preuves précédentes conservées. F03 reste jaune global : téléphone physique, écoute/revue indépendante, hôte de production compatible, GLB Ultra final et autorisation de publication. Les campagnes globales annulées par concurrence ne sont pas des succès; ne pas additionner des preuves de SHA distincts comme une CI unique. F04 non engagé. Checkpoint documentaire [skip ci] sans relance inutile.

---

# 09/12/2026 — preuve B5 verte et suivi de la passe de clôture

75400b02 : B5 48328555042 SUCCESS, 9/9 jobs (médias/propriété Gmail, sécurité métier, exploitation, paiements/SMS, audit dépendances, deux qualifications SQL isolées, préflight schéma réel lecture seule, compatibilité XLSX/serveur compilé). Multilingue 48328554997 SUCCESS, voix 48328554898 SUCCESS, Identity V2, registre et sécurité SUCCESS. Build 48328555348 FAIL sur assertion responsive statique de l'ancien libellé français, corrigée dans a0472084 : assertion copy.nav et contrôle des six libellés, exigences de taille/scroll inchangées. B5 non relancé sur a0472084 (modifications du provisionnement de voix et test responsive, pas de code métier B5).

Campagnes techniques a0472084 au relevé :
- JIA timed voice — runtime integration 48329030033 : success
- JOBLY B1 — qualification parallèle 48329030336 : pending
- JOBLY B2 B3 B4 — qualification simultanée 48329030136 : pending
- Jobly CI — Typecheck & Build 48329029833 : in_progress
- JOBLY Identity V2 — flag-on UI isolation 48329029850 : in_progress
- Verify Africa source registry 48329029901 : success
- Jobly Security Core — isolated migration tests 48329029763 : success

Pas de déclaration de clôture intégrale : B5 technique vert et acquis de la reconstruction/visibilité conservés ; restent textes métier hors dictionnaire, revue esthétique privée, installation et vérification sur hôte cible, test audiovisuel sur appareil réel. Aucun déploiement, aucun changement de gate, aucun asset sensible publié.

---

# 09/12/2026 — préparation d'exploitation vocale et qualification finale

Révision 75400b02 : campagne multilingue 48328554997 SUCCESS, registre SUCCESS, B5 48328555042 effectivement déclenchée; campagnes générales et voix en cours au relevé. Assertion responsive adaptée au libellé copy.nav (parité des six traductions, français exact, contrôles tactiles inchangés). Provisionnement reproductible du helper eSpeak NG sur Linux : script de compilation et tests réels avant installation atomique, réutilisé par CI. Nouveau test sur six WAV non silencieux, piste bornée et retour neutre avec contrôleur ; ce test ne mesure pas la qualité d'écoute ni la latence physique. Protocole de revue privée et activation documenté dans docs/JIA-360/FINAL-REVIEW-RUNBOOK.md. Aucune modification des manifests, aucun média sensible publié, aucun hébergement configuré, aucune validation esthétique ou sur appareil déclarée. Nouvelle CI à relever ; B5 en cours sur 75400b02, la modification suivante n'altère pas le métier B5. Les textes métier hors dictionnaire restent un périmètre résiduel.

---

# 09/12/2026 — mise au vert : conversation six langues et relance B5

Base ff2f9c15 : 6/6 SUCCESS ; B1 19/19, B2/B3/B4 13/13 et E2E 50/50, 43/43, 35/35, nettoyage 3/3. Graphique 8cad8dcf reconstruction 48321469847 SUCCESS, 46 Python/19 runtime, mouvement visible 8,0284 % pixels, structure sans erreur. Voix et langues sur 97c6cf1f : SUCCESS. Nouvelle passe : 52 libellés conversationnels par langue, 3 suggestions par langue pour modes étendus, statut, menus, composeur, historique, aide, autorisation, accessibilité et format horaire localisé. Les suggestions remplissent le champ, sans exécuter d'action. Direction RTL limitée au dialogue, corps de messages dir=auto. Les contenus métier historiques des blocs workspace et erreurs backend restent à auditer. B5 : déclenchement étendu aux modifications du test d'authentification et de l'i18n/J’IA ; aucun contrôle retiré. Nouvelle CI à relever. Réserves visuelles humaines, activation hébergée du binaire et appareil physique non validées ; aucune publication des médias dérivés, aucun déploiement ni changement des gates.

---

# 09/12/2026 — correction de la recette transversale après localisation

Sur 97c6cf1f, multilingue, voix, sécurité et registre verts. Identity V2 48322558039, build 48322558072 et B5 48322558076 ont échoué sur la même assertion statique de scripts/authentication-flow-regression.test.mjs ligne 29 : bouton de retour de récupération compté 0 au lieu de 1, car le test cherche translations[lang].backLogin alors que l'interface utilise translations[displayLanguage].backLogin. Inspection : bouton unique, type=button, disabled busy, effacement du message et retour login conservés; alerte assertive unique intacte. Correction de l'assertion exacte (aucun affaiblissement), ajout preuve du fournisseur et des quatre traductions backLogin non vides. Nouvelle CI à relever, ne pas déclarer ces campagnes vertes avant résultat. La recette J’IA 48321469847 est verte et non modifiée. Aucun changement de politique de connexion.

---

# 09/12/2026 — preuves de clôture technique conjointe, bilan de passe

J’IA : 8cad8dcf, reconstruction 48321469847 / job 148364846456 SUCCESS. 46 tests Python et 19/19 tests runtime. 14 maillages, 38 os, 13 morphes visage et 13 cou. Contrat GLB : zéro erreur. Placement corrigé en amont, minimum de points mobiles dégagés des pièces du corps 0/80 -> 80/80 sur les six configurations, translation 1,05714 largeur d'épaules (proportion non certifiée), distance médiane au torse 0,47910 -> 0,13352 largeur d'épaules. Scène complète : neutre -15° 68/80, 0° 77/80, +15° 80/80 ; ouvert -15° 73/80, 0° 80/80, +15° 80/80. Occultation résiduelle par visage lui-même seulement, aucune par vêtement. Différence pixel de 8,0284%, déplacement mandibule 0,0622775 largeur visage, visibleMotionQualified=true. Gate structurel et mouvement visible verts. Pas de preuve de ressemblance, proportions, qualité esthétique, continuité de toutes surfaces, fluidité physique ni synchronisation audio sur appareil réel. Le candidat reste privé/éphémère et releaseReady=false. Aucun changement des manifests d'activation ni déploiement.

Langues : 97c6cf1f, 48322558135 / job 148368775163 SUCCESS, 6/6 tests dédiés (54 pays, six langues actives, parité 436 clés / interpolation, garde read-only, entrée six langues). Quatre packs d'entrée complets sur les 46 clés préexistantes, 25 messages et quatre cartes chacun, 30 libellés additionnels dans les six langues, cadre auth localisé. 80 autres entrées différées. Le dernier 9/9 global est celui de 486c9424, pas de la présente révision. Les textes backend/hors dictionnaire, onboarding, écrans dédiés et RTL intégral ne sont pas certifiés. Pas de prétention à une couverture totale de l'interface ni validation linguistique native. Voix six profils synthétiques qualifiés sur précédente révision; fournisseur non provisionné en production.

Campagnes de la révision 97c6cf1f au relevé :
- Verify Africa source registry 48322558081 : success
- JOBLY B1 — qualification parallèle 48322558011 : pending
- JIA Africa — multilingual foundation 48322558135 : success
- JOBLY Identity V2 — flag-on UI isolation 48322558039 : failure
- Jobly Security Core — isolated migration tests 48322558050 : success
- Jobly CI — Typecheck & Build 48322558072 : in_progress
- JOBLY B2 B3 B4 — qualification simultanée 48322558308 : in_progress
- JIA timed voice — runtime integration 48322558244 : success
- JOBLY B5 — préparation production 48322558076 : failure

Décision de clôture : acquis techniques ci-dessus verts, chantier linguistique en qualification globale et A04 non clôturée tant que les preuves de validation visuelle humaine, voix réelle hébergée et appareil physique manquent. A05 non déclarée terminée. Aucune autre solution modifiée.

---

# 09/12/2026 — six langues actives : extension à l'accueil et à l'authentification

Base 486c9424 : 9/9 SUCCESS, six dictionnaires centraux de 436 clés. Correction graphique 8cad8dcf publiée indépendamment. Ajout de quatre packs de 46 libellés d'entrée (184), 30 libellés complémentaires dans six langues (180), 25 phrases tournantes par nouveau pack (100), quatre cartes éditoriales par pack (32 titres/descriptions), cadre d'authentification (40 chaînes). Sélecteur de six langues avant connexion, réutilisation du fournisseur i18n, langue historique FR/EN conservée pour les mécanismes existants. RTL limité au cadre d'entrée. Test parité et inventaire ajouté. Aucune règle d'authentification ni donnée métier changée. Restent messages backend, onboarding historique, écrans dédiés d'activation/récupération, textes hors dictionnaire ailleurs, RTL global et revue par locuteurs. Ne pas déclarer traduction exhaustive ni disponibilité de l'avatar en production. Recettes à relever.

---

# 09/12/2026 — clôture conjointe J’IA / langues : correction de l'occultation

Révision 486c9424 : 9/9 campagnes SUCCESS (build 48317375583, Android 48317375169, voix 48317375290, multilingue 48317375226, registre, identité, sécurité et qualifications B1/B2-B4). Parité des 436 clés de chacun des six dictionnaires acquise. Révision 571d53ed : build/Android/identité/registre/sécurité/B2-B4 SUCCESS, B1 en cours au relevé; reconstruction 48318439820 / 148354121127 FAIL, structure GLB sans erreur, 14 meshes/38 os/13 morphes visage et cou, déplacement mandibule 0,062277 largeur visage mais 0/80 échantillons visibles au neutre et ouvert, vêtement masque 80/80, différence pixels 0. Cause précise : placement tête piloté par proximité torse, non dégagement col. Correction en amont de l'assemblage : hauteur minimale fondée sur enveloppe torse/chemise, marge 0,07 largeur épaules, recherche de translation bornée, contrôle de visibilité des triangles mobiles par rayons contre les huit pièces du corps sur neutre/ouvert et +/-15°. Préservation rigide du visage, aucune surface masquée, cou/cheveux/accessoires régénérés par pipeline existant. Recette finale scène entière étendue aux trois angles. Nouveau résultat non disponible au commit. Pas d'approbation visuelle ou de publication du candidat, pas de modification des gates humains/appareil. La passe linguistique d'accueil est indépendante et doit être qualifiée sur son propre commit.

---

# 09/12/2026 — A04 : raccord du candidat graphique au contrat runtime

Base graphique eda8b61d : 7/7 SUCCESS, reconstruction 48314784690 job 148341179046, 46 tests, 14 meshes/38 os, 13 morphes, deux mains fermées 1 composante chacune (13922/15520 sommets après recollement audit UV, zéro arête non-manifold et frontière), 30 mobilités et 16 cas mandibulaires / 13 contacts / écart max 0. 7 rendus 768 valides, gros plans acceptés à facteur 1,8 (couverture 0,7993); métriques jaw_neutral et jaw_open identiques donc visibilité du mouvement non démontrée. Base linguistique 486c9424 : voix et multilingue SUCCESS, 6 dictionnaires 436 clés chacun. Nouveau mandat exclusif J’IA : rôles architecture runtime 3D, rigging/morphs, qualification audiovisuelle. Export GLB privé 14 meshes/38 os avec noms contractuels visage/yeux/coiffure/vêtement/accessoires/cou; contrôle structurel strict (13 morphes du visage et du cou, skin, textures PBR), sans modifier release/runtime manifest ni publier le candidat. Renderer applique la même pose aux deux surfaces (visèmes bornés, retour neutre, expression isolée hors parole, reduced motion). Recette du GLB réellement exporté, raycasts des triangles faciaux mobiles en scène complète et comparaison des pixels de deux images à caméra identique; échec explicite si mouvement non visible. Pas de conclusion esthétique automatique, pas d'activation du rendu non approuvé. Recettes à relever ; visual review, géométrie globale, vraie lecture audiovisuelle sur appareil, provisionnement vocal et droit de publication restent à vérifier. A04 ouverte, A05 non engagée, aucun déploiement.

---

# 09/12/2026 — clôture de la parité du dictionnaire central des six langues

Mandat : finaliser AR/PT/ES/SW (six langues actives, 80 autres entrées différées). Dictionnaire de référence FR : 436 clés, 78 déjà traduites par pack. Ajout de 358 traductions par pack, 1 432 nouvelles chaînes; quatre packs statiques complets de 436 clés (1 744 traductions), raccord direct sans repli silencieux vers FR/EN pour les clés centralisées. Contrôles de construction : inventaire 436 clés uniques, valeurs non vides, préservation des variables d'interpolation. Recette CI étendue à la parité des six dictionnaires et des variables. Les 14 libellés du sélecteur et de la dictée sont également disponibles dans les six langues, direction RTL limitée à ces contrôles. Traductions rédigées, pas validées par des locuteurs natifs. Ne pas assimiler la parité du dictionnaire central à la traduction de tous les textes hors dictionnaire (notamment accueil/authentification et surfaces conversationnelles historiques) ; audit et migration de ceux-ci, RTL global et tests réels restent à faire. Aucune modification du moteur vocal, aucun déploiement, chantier graphique indépendant.

---

# 09/12/2026 — reprise graphique après arbitrage linguistique

Recette 48308287735 / job 148318363136 : échec précis sur le rendu jaw_neutral après génération effective de 5 images précédentes et franchissement des assertions de fusion des mains, des 30 articulations et des 16 cas de contact mandibulaire. Les valeurs de couverture/contraste n'étaient pas enregistrées, donc la cause exacte du rejet visuel n'est pas démontrée. Correction ciblée : lecture pixels par foreach_get, mesures agrégées de taille/finis/couverture/contraste, recadrage élargi borné uniquement pour les deux gros plans de la mâchoire, mêmes angles, aucune surface masquée, mêmes seuils, même définition 768. Échec conservé si aucune tentative ne satisfait les seuils. Aucune prétention de réalisme ni de soudure globale ; aucun média privé publié. Nouvelle CI graphique à relever. Périmètre linguistique six langues actives enregistré par 5eeae0c0 ; 80 entrées différées. Pas de déploiement.

---

# 09/12/2026 — arbitrage utilisateur : six langues actives, extension différée

Base 53745f0c : 7/8 campagnes SUCCESS (Typecheck & Build 48313341958, Identity V2, B2/B3/B4, Security, Afrique, multilingue 48313341913, voix 48313341957), B1 48313342039 en attente au relevé. Décision : FR/EN/AR/PT/ES/SW uniquement pour l'activation actuelle ; 80 entrées supplémentaires restent dans le registre des 54 pays mais hors périmètre de clôture immédiat. Sélecteur filtré sur six, API Brain rejette les langues différées, dictée configurée sur locale vocale (micro volontaire, service navigateur éventuellement distant, texte à vérifier), synchronisation des choix FR/EN avec l'ancien socle, nettoyage des actions en attente à la bascule, confirmation désactivée en contexte étendu, traductions identiques répétées autorisées. Test de non-régression dédié ajouté. 312 traductions AR/PT/ES/SW et six profils de synthèse déjà qualifiés en CI ; pas de garantie de traduction intégrale, fidélité d'écoute, dictée réelle, disponibilité hébergée ou synchronisation labiale physique. Ces preuves restent distinctes de l'arbitrage produit. Aucun déploiement. Reprendre ensuite le chantier graphique : 48308287735 échec rendu jaw_neutral, après 5 rendus; cause exacte du rejet image à isoler. Aucun autre projet modifié.

---

# 09/12/2026 — enrichissement des packs d'interface AR/PT/ES/SW

46 clés supplémentaires par pack, couverture ciblée navigation, statuts candidatures, erreurs, réglages, présence J’IA. 78 clés par langue, 312 traductions nouvelles au total (contre 128 initiales). Les quatre packs restent partiels ; textes hors dictionnaire et relecture humaine non qualifiés. Ne pas présenter la traduction intégrale des 86 langues comme terminée. Les commits 51502c1c et 599e2865 portent le raccord vocal et la dictée. Recettes à relever.

---

# 09/12/2026 — JOBLY : six profils vocaux et conversation multilingue

Base 01dd600b : registre 48311837731 SUCCESS 3/3 ; voix 48311837741 SUCCESS 5/5. Commit 51502c1c : profils féminins synthétiques AR/PT/ES/SW en plus de FR/EN, même flux WAV/phonèmes, contrôle du profil au serveur/client et repli local. Source moteur : https://github.com/espeak-ng/espeak-ng/blob/master/docs/languages.md ; qualité et version installée à vérifier. Raccord des six profils à J’IA et dictée volontaire dans les échanges étendus (reconnaissance navigateur selon langue, transcription révisable, pas d'envoi automatique), commandes vocales historiques désactivées en contexte étendu. Prompt système fournisseurs : cible validée par registre et priorité à la traduction, lecture seule. Préférence interface/assistant raccordée et synchronisée entre onglets. Recettes à relever ; 86 entrées conversation/traduction expérimentales, qualité non certifiée. 80 entrées sans TTS synchronisé ; interface encore partielle, RTL intégral non qualifié, ASR réel/écoute native/provisionnement restent ouverts. Aucune production ni autre application modifiée. Graphique hors périmètre ; recette 48308287735 en échec, non modifiée.

---

# 09/12/2026 — JOBLY : fondation linguistique panafricaine

Mandat : étendre traduction et J’IA aux langues des 54 pays, architecture réutilisable NAXA. Registre de découverte 54 codes pays et 86 entrées linguistiques (sélection non exhaustive, pas un inventaire légal ; CLDR https://www.unicode.org/cldr/charts/50/supplemental/territory_language_information.html ; UA https://au.int/fr/apropos/langues). 6 langues prioritaires FR/EN/AR/PT/ES/SW. 32 clés UI par nouvelle langue (128 traductions ajoutées, revue locuteurs non faite), affichage partiel avec repli FR/EN, format Intl. Sélecteur dans panneau J’IA (pays indicatif, langue indépendante, mode traduction/conversation), arabe en direction automatique du texte, choix non FR/EN en texte. Route existante authentifiée/consentement/écosystème vérifiés, nouvelle branche multilingue lecture seule avant cognitive cycle ; pas de contexte compte ou action proposée, réutilisation orchestrateur déjà existant, maximum deux tentatives, pas de faux résultat déterministe. Pas de garantie de qualité fournisseur par langue, pas d'appel tiers additionnel automatique : traitement seulement quand utilisateur envoie son texte. FR/EN vocal déjà implémenté, nouvelles voix/ASR non qualifiées et pas de commande métier multilingue pour l'instant (garde financier FR/EN à étendre avant activation). Sélection locale de l'interface partielle, langue conversation réinitialisée changement compte. Pas de déploiement, pas de modification d'autre application. Recettes contrat à relever et validation locuteurs / packs complets / voix par langue restantes. Le chantier graphique est indépendant.

---

# 09/12/2026 — J’IA : deux profils vocaux féminins FR/EN

Base 73c88a48 : campagne vocale 48309023854 / job 148320920509 SUCCESS, 3/3 tests (vraie synthèse FR/EN, horloge, annulation). Décision utilisateur : deux voix féminines distinctes, sélection selon langue JOBLY. Profil FR jia-fr-female-v1 (fr+f3), EN jia-en-female-v1 (en-us+f3), cadence 155 mots/min, pitch 53, range 55; choix eSpeak NG explicitement paramétré, échec plutôt que retour implicite au profil masculin. Identifiant de profil attesté par helper et vérifié au serveur/client avant lecture, même horloge phonétique. Repli navigateur : voix locale de même langue, préférence pour profils féminins connus, voix locale non classifiée possible si aucune connue; si aucune voix locale correspondante, texte seul. Aucun envoi à fournisseur TTS tiers. Annulation à la bascule de langue. Tests additionnels de profil/langue et rejet de piste incompatible. Le timbre eSpeak reste synthétique, caractère naturel/chaleureux non certifié, pas de clonage ni nouvelle offre payante; validation d'écoute et provisionnement binaire en hébergement encore nécessaires. CI indépendante à relever, chantier graphique non modifié. Pas de production activée.

---

# 09/12/2026 — intégration vocale JOBLY, chantier indépendant de la finition graphique

Révision graphique 4704cd5c et sa recette 48308287735 laissées intactes. Voix : raccord du fournisseur eSpeak NG réel au runtime JOBLY : helper PCM WAV + événements phonétiques même synthèse (stdin, pas de shell), route POST authentifiée et no-store, limites taille/durée/concurrence, délai 8s, activation explicite JIA_TIMED_VOICE_BINARY (chemin absolu d'un binaire provisionné). Pas de texte/audio persisté ni envoyé à un tiers. Adaptateur client basé sur currentTime du lecteur HTMLAudio, annulation des requêtes/lectures périmées, retour neutre hors piste, secours Web Speech sans faux visèmes; propagation aux présences flottantes, guidage et panneau conversation. Arrêt au changement de compte/mode, arrêt explicite et démontage. Nouvelle campagne indépendante FR/EN avec vraie synthèse et test de contrôleur. Aucun changement de gate graphique, aucune production activée. Provisionnement binaire/librairie/voix, conditions de licence eSpeak NG, test navigateur réel et appareil physique restent requis; Vercel ne possède pas automatiquement ce binaire. Hors ligne : secours Web Speech selon disponibilité locale, pas de promesse de TTS offline sur tous appareils. A04 ouverte; nouvelle CI à relever.

---

# A04 — continuité de surface et finition visuelle, deux réserves prioritaires — 09/12/2026

Base 7b38ff7d : 7/7 SUCCESS, reconstruction 48301749005 job 148295574918. 46 tests, 24 meshes/38 os, 13 morphes, 8 rendus 512, PBR authored 3 canaux, 2 yeux indépendants. Pire médiane racine doigt/paume (largeur visage) 2,04851 -> 0,07512 (-96,33%); contact neutre mâchoire validé, cou médiane 0,09733 contre 0,12036. Aucune preuve de surface soudée ou de réalisme humain.

Intervention ciblée : candidat privé de finition issu du GLB graphique vérifié, fusion volumétrique des 5 doigts et paume par main, ponts localisés aux racines, lissage limité, transfert des poids sources normalisés (4 influences), UV et matériaux conservés/réutilisés, topologie fermée à une composante exigée avant/après réimport, 30 mobilités et suivi coude, 38 os. 14 meshes attendus (24 moins dix par fusion des deux groupes de six). Cou : transfert des 13 morphes à la jonction des 13 repères mandibulaires, décroissance vers le col, 16 cas (neutre, 13 morphes, deux combinaisons) contrôlés sur surfaces évaluées après réimport, seuil 1e-5; préservation stricte du visage. Sept rendus 768 ciblés, frontal +/-15, mains et cou neutre/ouvert. Il s'agit d'une vraie tentative de continuité de maillage des mains et de contact dynamique mandibulaire; pas de soudure visage/cou/torse, pas de garantie d'absence d'intersection ni de réalisme humain. Ne pas publier les images/GLB dérivés des références. Le workflow efface les sorties; validation esthétique humaine non disponible depuis les journaux. A04 reste ouverte, A05 non engagée. Voix runtime et appareil physique hors mandat de cette passe, gate inchangé. Nouvelle CI à relever.

---

# A04 — intervention corrective de livraison : placement des doigts et raccord mandibulaire — 09/12/2026

Base fa723941 : reconstruction 48300202275 job 148290148547 SUCCESS (46 tests, 24 maillages, 38 os, 13 morphes, 8 rendus, deux yeux indépendants, 3 canaux PBR authored); 6/7 campagnes SUCCESS, B1 en cours au relevé. Le diagnostic des raccords révèle un défaut majeur : racines des doigts médianes 0,53 à 2,05 largeurs de visage, cou/visage médiane 0,12036. La CI verte ne valide pas cette géométrie. Ne pas déclarer une clôture graphique sur ces seuls contrôles.

Correction structurelle : supprimer la mise à l'échelle fondée sur les extrémités décoratives des os importés par Blender, utiliser les distances réelles entre têtes articulaires et les ratios mesurés, ajustement individuel des dix doigts sur les surfaces des paumes, racines légèrement insérées, contrôle numérique de contact après réimport et conservation des mouvements/rig. Raccord du cou : arc frontal fondé sur les 13 repères mandibulaires réels et recollé aux sommets du visage exporté; arrière et transition vers torse authored, contrôle de contact neutre après GLB. Pas de prétention de soudure topologique, collision/expressions de raccord non certifiées. Pas de nouvelles hypothèses de fidélité ou de publication privée sur dépôt public. Maintien de toute la recette graphique (24 meshes/38 os, 13 morphes, PBR authored, 8 rendus), voix runtime hors passe. La qualification humaine et physique ne peut pas être remplacée par des tests de rendu. A04 ouverte jusqu'aux résultats et revue autorisée, aucune autre application ni production modifiée.

---

# A04 — suivi finition et yeux indépendants — 09/12/2026

Base 7509a963 : 7/7 SUCCESS, graphique 48298460437 job 148284024901. 46 tests, 13 morphes, 17+3+6 rendus, 22 meshes/38 os, 109 composants cheveux et 4 lunettes restaurés, 11 UV ajoutées, atlas 1024 préservé, 3 canaux PBR sérialisés (normal/rugosité authored, non mesurés), invariance visage/tenue et mouvement tête/accessoires. Gap labial max 3,332e-8; aucune régression constatée. Visuel humain non qualifié.

Nouvelle passe : 2 yeux indépendants expérimentaux ajustés aux coins et paupières observés, volumes sphériques avec matériaux sclère/iris/pupille authored, pas de réutilisation d'ancien visage, teinte non validée. 24 meshes/38 os attendus, contrôle du suivi tête après export, maintien des 13 morphes et de l'atlas. Huit rendus 512 prévus dont clignement bilatéral et sourire; pas de validation de fermeture paupières, occlusion ou qualité par simple rendu. Mesure agrégée des distances racines des 10 doigts / paumes et bas visage / cou (normalisée à largeur visage) pour cibler le futur raccord; aucune soudure ni certification anatomique. PBR mesuré, latéralité anatomique, raccord vocal runtime et qualification humaine/appareil restent ouverts. Aucun média publié, aucun déploiement, aucun changement de gate releaseReady=false. A04 ouverte, A05 non engagée. Nouvelle CI à relever.

---

# A04 — passe de finition graphique : look-dev, coiffure, accessoires — 09/12/2026

Base ec03cdce : 7/7 SUCCESS, reconstruction 48249887185 job 148117373892, 43 tests, 20 maillages/38 os, 13 morphes, 17+3 rendus, fermeture géométrique labiale max 3,332e-8, index et cou proxy mobiles, adaptateur phonétique FR 32 cues / EN 24 cues sur synthèse réelle. Conserver ces acquis.

Mandat finition : réutilisation du GLB intégré et de l'atlas photo existant, conservation du base color et de la géométrie/morphes après réimport; normal faible amplitude dérivée du microcontraste photo (hypothèse de look-dev, pas normal mesurée) et roughness non métallique authored, contrôles des 3 canaux PBR effectivement sérialisés; palette peau échantillonnée sur joues, harmonisation buste/mains/cou, lissage et UV manquantes. Trois tests synthétiques des maps. Coiffure historique (109 composants cap+tresses) et lunettes (4 composants) récupérées depuis blob historique épinglé, sans ancien visage; ajustement cap aux proportions du visage et lunettes à la ligne des yeux observée, regroupements indépendants attachés à JIA_HEAD. Pas de validation esthétique du placement, yeux indépendants et surfaces anatomiques non certifiés. Six rendus privés 512px : frontal +/-15, gros plan, lunettes retirées, variante couleur vêtement. Vérifie invariance visage, morphes, texture source et mouvement accessoires après réimport. Aucun asset/media publié, aucune approbation artistique automatique, aucun changement du release gate. Les cartes PBR sont authored, pas mesurées; pas de prétention de photoréalisme ni de raccord de peau soudé.

Recettes nouvelles à relever. A04 reste ouverte jusqu'à validation des raccords, des yeux et des apparences par revue visuelle et preuve physique; branche de travail uniquement, A05 non engagée. Fournisseur vocal runtime hors périmètre de cette passe graphique.

---

# A04 — intégration sur squelette commun et contrat phonétique réel — 09/12/2026

Base 175128a1 : 7/7 SUCCESS, reconstruction 48246138220 job 148104975253. 43/43 tests, 10 doigts/32 os et ancres, 30/30 mobilités isolées, index isolé, 9/9 entrées matériaux/UV, 13 morphes/17 rendus, contact labial max 3,332e-8. Voix eSpeak FR 32 événements/2603 ms, EN 25/2301 ms, horloge de la synthèse vérifiée. Placement du cou sans amélioration (médiane 0,47910 largeur épaules), donc abandon de la simple translation comme stratégie de jonction.

Passe d'intégration : laboratoire privé sur les GLB déjà qualifiés, transfert des 30 os de doigts vers les poignets du corps, préservation des 8 os existants, transformation par axe et échelle de paume, réutilisation des matériaux; index nommés JIA_INDEX_L/R, test de suivi du coude, isolation index et conservation des 13 morphes après réimport. Anciennes mains conservées comme paumes provisoires, labels et raccord des surfaces non qualifiés. Cou : proxy de jonction pondéré tête/racine, construit entre bas visage et zone du torse la plus proche; contrôle de mouvement sans fuite aux autres parties, pas de fermeture anatomique prétendue. Recette de 20 meshes / 38 os et trois rendus privés du personnage intégré (-15/0/+15), aucune image publiée ni validation artistique automatique. PBR complet reste ouvert, matériaux source réutilisés sans carte inventée.

Voix : transfert d'événements réels de la synthèse eSpeak vers le nouvel adaptateur TypeScript phonemeTrack puis visemeAt existant, tests FR/EN avec ordre temporel, fermeture bornée et retour au neutre, aucun service payant, aucune modification de la voix utilisateur. Mapping grossier, raccord au lecteur audio de production et fidélité visuelle non qualifiés. Nouvelle recette à relever, gate releaseReady=false, A04 ouverte, A05 non engagée, 9/15 passes exécutées. Aucun autre projet ou déploiement modifié.

---

# A04 — correction résiduelle : rig doigts, placement, apparence et horloge phonétique — 09/12/2026

Base documentaire e95dfabc / code 974f18c4 : 7/7 campagnes vertes, 43 tests, 13 morphes, 17 rendus, contact labial géométrique après réimport max 3,332e-8 (seuil 0,005), marge 0,14404265. 20 segments mesurés par label, assemblage 9 meshes / 8 joints. Aucun de ces acquis révoqué.

Nouvelle passe : (1) export privé des ratios médians de train déjà ajustés, jamais logués; laboratoire Blender de doigts à géométrie tubulaire stylisée, 5 chaînes de 3 os par main, deux ancres paume, poids aux anneaux partagés, réimport GLB, 30 tests individuels et isolation index en pose de pointage. Pas de surface anatomique validée, pas de latéralité confirmée, pas de raccord mains-corps. (2) recherche bornée de translation rigide du visage (<=0,35 largeur épaules), comparaison de distance médiane bas visage/torse et limite verticale; aucune déformation des morphes, maintien recette d'isolation, pas de jonction anatomique revendiquée. (3) contrôle des entrées matériaux/UV sur les 9 meshes assemblés après export; ne constitue pas du PBR complet. (4) preuve expérimentale de fournisseur temporel réel via eSpeak NG local FR/EN, API espeakEVENT_PHONEME sur même synthèse PCM, validation de durée/ordre/bilabiales, classification grossière; aucune modification de la voix produit, pas d'intégration runtime ou de validation audiovisuelle. Dépendance Ubuntu libespeak-ng-dev/espeak-ng ajoutée pour laboratoire uniquement; API officielle speak_lib.h, licence et qualité de voix à examiner avant distribution. (5) relance des recettes existantes, sorties GLB/ratios privées et supprimées; aucune qualification physique ou humaine automatisée.

Résultats de cette révision à relever; les cinq chantiers restent ouverts tant que preuve finale manquante : surface/latéralité/connexion doigts, raccord cou, PBR, voix runtime, revue physique et visuelle. A04 ouverte, A05 non engagée, 9/15 passes exécutées. Candidat release bloqué, aucune autre application modifiée, aucun déploiement.

---

# 09/12/2026 — Check final CI 974f18c4 et continuité A04

Révision de code qualifiée : 974f18c43068657a85dbd114af373b6daa8ebfa6. 7/7 campagnes push SUCCESS : reconstruction 48242581663 (job 148093035452), B1 48242581615 (19/19 jobs SUCCESS, Auth réelle LOT-01/17 compris), B234 48242581576 (13/13), Web 48242581571, Security 48242581578, Identity 48242581549, Africa 48242581651. Aucun runner de cette révision en cours, aucun échec. Le checkpoint documentaire b564128a (Statut.md seul) indiquait B1 encore en cours; ce relevé le supersède. Pas de relance CI nécessaire pour ce checkpoint documentaire.

JIA : 43/43 tests, 96 photos/20 vidéos, 2596 frames/2543 utilisables, 13 morphes et 17 rendus vérifiés. Retopologie expérimentale retenue : suppression des 18 triangles reliant les lèvres, tous les sommets source utilisés, connectivité conservée, zéro arête non-manifold, frontières régulières (36 -> 56 arêtes de bord). Surface subdivisée 1816 sommets. Gap maximal avant 0,02480770165, après 0 en calcul, 3,33200094e-8 au réimport GLB (RMS 2,93070804e-8), seuil 0,005 satisfait. Marge enveloppe visèmes après réimport 0,14404265 (>0,10), ouverture conservée 0,02778579; 13 morphes sans retournement ni quasi-effondrement. Fermeture géométrique sur 9 paires labiales VERT dans le laboratoire, PAS certification artistique, étanchéité anatomique ni absence de collisions. Pas de publication de modèle.

Mains : 202/316 images avec détection, 11 avec deux mains. Ajustement 20 segments par label détecteur, Left 81 train/17 holdout erreur médiane 5,60 %, p90 16,88 %, Right 20 train/3 holdout médiane 4,69 %, p90 13,92 %. Labels non confirmés anatomiquement, faibles sources holdout Right, rig/pointage non qualifiés. Assemblage : 9 meshes, 8 joints, 13 morphes conservés, isolation bras-visage et tête-corps, tête mobile. Proximité bas visage/torse médiane 0,47910, max 0,52337 en largeur d'épaules; raccord anatomique non validé.

Reste A04 : rig anatomique des mains et pointage, raccord du cou et proportions, PBR et apparences, véritable fournisseur de visèmes temporels, revue visuelle (dont lèvres et contours) et appareil physique. Fermer uniquement le sous-contrôle numérique des lèvres. A04 non clôturée; 9/15 passes exécutées, A05 non engagée; gate releaseReady=false. Aucun déploiement, aucune autre application modifiée. Prochaine priorité : rig mains, raccord anatomique, apparences, fournisseur vocal et qualification réelle en bulk sur les acquis; éviter toute régression de la fermeture géométrique.

---

# A04 — reprise corrections jaunes : ouverture labiale et références anatomiques — 09/12/2026

Base 604d0ade : 7/7 SUCCESS, reconstruction 48236087277 job 148071416070, 40 tests, 13 morphes, 17 rendus, 8/8 UV et matériaux, 9 meshes et 8 joints sur squelette commun, transformation et morphes conservés, isolation bras-visage et mobilité tête validées. Un mesh non lié au squelette à chaque import expliquait le rouge précédent. 202/316 images avec main détectée dont 11 avec deux mains. Gap RMS 0,01835750, max 0,02480770, seuil 0,005 non atteint. 9 arêtes appariées, 17 transversales, 18 triangles mixtes sur ouverture.

Intervention : variante de retopologie expérimentale ciblant les triangles mixtes, conserve sommets neutres et UV des faces restantes; garde connectivité, usage de tous sommets, non-manifold et frontières, puis recherche de contact et sélection uniquement si RMS non aggravé et max amélioré d'au moins 5%, même marge 0,10 et même ouverture. Sinon retour au maillage déjà qualifié; trois tests synthétiques. Pas de garantie de collision ou revue visuelle. Contrôle du gap max après réimport en complément du RMS. Mains : réutilisation des landmarks monde MediaPipe, 20 segments normalisés à la paume, agrégation médiane par source et séparation train/holdout, mesure d'erreur relative, sans géométrie ni points privés publiés. Pas de rig doigt prétendu. Assemblage : diagnostic de proximité bas visage/torse normalisé à largeur épaules, isolation inverse tête-corps après réimport. Ne constitue pas une jonction anatomique. PBR, fournisseur temporel vocal réel, revue visuelle/physique encore non résolus; aucune texture artificielle, ni source vocale simulée. A04 ouverte, A05 non engagée, 9/15 passes exécutées. Résultats nouveau SHA à relever. Aucun déploiement, aucun média publié, aucune autre application modifiée.

---

# A04 — correction du rouge assemblage et vérification des alternatives — 09/12/2026

Base f1058c5a : 7/8 campagnes SUCCESS, B1 finalement SUCCESS, seule reconstruction 48234856102 job 148067290803 FAILURE. 39/39 tests, 13 morphes, 17 rendus, 8/8 UV/matériaux, 7 joints, 6/6 mobilités acquis avant échec. Erreur assembly_lab.py ligne 17 : Expected eight body meshes. Le précédent body_lab vérifie déjà les huit noms et leurs skins après réimport; l'assemblage comptait indistinctement tous les objets MESH. Cause exacte des extras non encore attestée. Correction : inventaire des huit noms contractuels et des meshes réellement liés au squelette, rejet des absents et des skinnés inattendus; ignore uniquement les meshes non liés, ne les sélectionne pas à l'export, rapporte leur nombre; même contrôle des neuf meshes après réimport. Ne pas diminuer les contrôles de transformation/morphes/mobilité. Recette à confirmer.

Lèvres : RMS 0,01835750 max 0,02480770, supportRelief 0 pas accepté; ne pas répéter l'optimisation aveugle. Diagnostic de topologie de l'ouverture (arêtes appariées et transversales, triangles mélangeant les deux lèvres), test synthétique; résultat déterminera si une retopologie locale est justifiée. Mains : branches distales non séparées aux quatre seuils, de façon symétrique; ne pas inventer de doigts sur cette base. Nouveau contrôle privé des références réelles via MediaPipe Hands déjà fourni avec la dépendance épinglée, photos et échantillons vidéo 2 Hz, intégrité SHA, couverture source distincte et holdout, uniquement agrégats. Labels du détecteur non assimilés à une latéralité anatomique vérifiée. Aucune reconstruction des doigts annoncée.

PBR réel, raccord cou et proportions, fournisseur de visèmes effectif, revue visuelle et appareil physique restent ouverts. A04 ouverte / A05 non engagée; 9/15 passes exécutées. Pas de modification du gate ni de production, aucune autre application, aucun média publié. Nouvelle CI à relever.

---

# A04 — war room follow-up : assemblage commun et contraintes locales — 09/12/2026

Base cad55e88 : 7/7 campagnes SUCCESS; reconstruction 48231390684 job 148055839238, 38 tests, 13 morphes, 17 rendus, 8/8 UV et matériaux, 7 joints et 6 mobilités. Mains 1202 sommets/2400 faces chacune, une composante fermée, zéro arête non-manifold. Gap RMS 0,01835923 max 0,02480770 seuil 0,005, 6 triangles et 13 poignées près de marge chemin fermeture, 2 triangles et 4 poignées près de marge enveloppe visèmes. Aucun échec CI, pas de validation artistique.

Revue contradictoire : réutilisation forte des deux GLB temporaires pour assemblage, faisabilité élevée du prototype mais calibration anatomique inconnue; fermeture locale plausible mais limitée par le maillage; doigts incertains (topologie fermée ne prouve pas les doigts); PBR réel dépend des données, aucune carte fictive; transport audio facile, fournisseur réel encore absent; validation physique dépend d'un asset approuvé et d'un appareil. Appréciations qualitatives, pas de pourcentages inventés.

Corrections groupées : (1) relâchement local du support autour des triangles proches de marge, hors poignées et zones fixes, aucun changement du neutre, uniquement si déficit diminue et garde 0,10 conservée, puis nouvelle recherche contact Pareto; test synthétique. (2) analyse géodésique distale des mains à quatre niveaux depuis les deux extrémités PCA, sans attribution anatomique inventée. (3) nouveau laboratoire d'assemblage privé : réutilise les deux GLB de cette CI, repère Y-up visage vers Z-up corps, échelle uniforme et placement provisoire sur épaules, rattachement tête au même squelette, vérifie 9 meshes/8 joints, 13 morphes préservés, isolation bras-visage et mouvement tête après réimport. Ne prouve pas raccord de cou, proportions sujet, coiffure, doigts, texture PBR ni fidélité. (4) transport optionnel des vrais cues jusqu'aux deux montages Ultra, seulement en parole active; test de contrat, aucun fournisseur ajouté ni fausse synchronisation. (5) recette privée dans workflow existant, aucun asset/média publié. Résultats nouveaux à relever, maintien gate candidat null/blocked et A04 ouverte; A05 non engagée, 9/15 passes exécutées. Aucune autre application ou production modifiée.

---

# A04 — brainstorming structurel : UV, topologie mains et contraintes labiales — 09/12/2026

Base f53b1ab8 : 7/7 campagnes SUCCESS (B1 48230105520, B234 48230105413, Web 48230105481, Identity 48230105453, Security 48230105462, Africa 48230105414, reconstruction 48230105487 job 148051512599). 37/37 tests, 13 morphes, 17 rendus, 8/8 matériaux source conservés, 7 joints, 6/6 mobilités après réimport. Gap RMS 0,01835923, max 0,02480770, marge 0,10007916 (export 0,10007179). Contact non atteint. Les 8 pièces source sont sans UV. Le rendement marginal de la recherche justifie une mesure structurelle avant de multiplier les tentatives.

Intervention : unwrap Smart UV des pièces réellement dépourvues de coordonnées, sans remplacer leurs matériaux; contrôle des UV finies, bornées, aires des triangles non nulles et nombre de triangles après réimport GLB. Pas de carte PBR fabriquée, pas de certification de chevauchement/qualité des coutures. Inventaire agrégé des deux mains (sommets, faces, composantes connexes, frontières, non-manifold), ne prouve ni doigts distincts ni pointage. Diagnostic séparé des triangles proches de la marge 0,11 sur trajet mouthClose seul et enveloppe visèmes, intersection avec poignées labiales; aucun seuil de sécurité modifié, aucune donnée géométrique individuelle publiée. Test synthétique supplémentaire. Recettes nouveau SHA à confirmer.

Les acquis restent valides. Aucun asset final, aucun matériau PBR réel supplémentaire, aucune jonction visage-buste ou articulation des doigts qualifiée. Visèmes réels, revue visuelle et appareil physique restent ouverts; A04 non clôturée, A05 non engagée, 9/15 passes exécutées. Aucun changement de production ni d'autre projet.

---

# A04 — revue contradictoire pluridisciplinaire et corrections groupées — 09/12/2026

Base 51f76453, run 48229300402 job 148048767279 SUCCESS : 35/35 tests, 13/13 morphes, 17/17 rendus, zéro retournement/quasi-effondrement pour les cibles isolées, 8 pièces/7 joints, 6/6 mouvements isolés après réimport GLB. Gap RMS 0,01840860 ; max 0,02482122 (seuil 0,005 non atteint), marge visèmes 0,10115288. Six campagnes SUCCESS et B1 en cours au relevé. Ces acquis ne sont pas révoqués.

Revue contradictoire par spécialité : géométrie — le déplacement symétrique des lèvres peut buter sur un seul côté, la grille de recherche devient asymétrique avec rayons et pas plus fins, pas de baisse du seuil ni marge et Pareto strict sans dérive cumulative ; deux tests ajoutés. Rig/PBR — la reconstruction from_pydata perdait réellement les slots de matériaux et UV source : copie des datablocks des 8 pièces, positions réassemblées, contrôle du nombre de matériaux et présence UV après export/réimport ; ce n'est pas un nouveau PBR ni une qualification artistique. Audio — l'adaptateur acceptait les pistes sans clé finale neutre et pouvait lever une exception sur des cues malformés : refus, test runtime. Aucun fournisseur de vrais visèmes connecté, Web Speech ne suffit pas. Revue UI/qualification — le gate schema 2 porte déjà sur face/±15° et contours visibles, absence de profil 90° n'est pas à elle seule un critère bloquant de release ; profilEvidenceGate reste diagnostic scientifique. Pas de modification du gate, de l'identité, des droits, du runtime candidat null, de la production ni des autres applications.

Résultats nouveau SHA à relever. Restent maillage/contours réellement visibles, contact labial, jonction visage-buste, doigts anatomiques, apparences et matériaux PBR réels, source de visèmes, revue humaine et appareil physique. A04 non clôturée, 9/15 passes exécutées, A05 non engagée. Ne pas annoncer toutes les passes vertes sans preuves; ne pas assimiler B1/B234 (qualification métier) à A01–A05 (Alpha).

---

# A04 — contre-audit des critères résiduels et qualification aller-retour — 09/12/2026

Base 5568c006 : reconstruction run 48228096668, job 148044749717 SUCCESS, 34/34 tests, 13 morphes, 17 rendus, 96 photos/20 vidéos, 2543/2596 images exploitables. Gap RMS joint 0,02067603 -> 0,01885972 ; maximum 0,02788796 -> 0,02543276, contact toujours hors seuil 0,005. Marge visèmes 0,1003381. Laboratoire buste : 8 pièces, 7 joints, mouvement isolé des deux mains avant export. Aucun doigt articulé, aucune apparence qualifiée. 5/7 campagnes SUCCESS, 2 en cours au relevé.

Correction : l'objectif labial protège désormais simultanément RMS et pire écart, grille de mandibule plus fine sans réduire la limite d'ouverture 85 % ni marge géométrique 0,10. Test de non-régression multi-critère. Buste : réimport du GLB réellement exporté dans scène vierge, contrôle des 8 meshes, 7 joints, poids rigides et 6 mouvements isolés (épaules, coudes, poignets), échec explicite si perte de skin ou dérive. Aucun changement au visage neutre, morphes observés, références, gate ni production. Résultats du nouveau SHA à vérifier; aucune clôture anticipée.

Jauge : 9/15 passes officiellement clôturées = 60 % global; A04 a des sous-chantiers techniquement avancés, pas 0 % d'implémentation. Restent contact labial, profils authentiques, maillage complet et jonction buste, véritables doigts, PBR et apparences, visèmes réels, revue visuelle et appareil physique. Ne pas présenter la recette technique comme validation artistique. A05 non engagé, aucune autre application touchée.

---

# A04 — bulk de fermeture technique : articulation labiale et récupération du buste existant — 09/12/2026

Base 47492ba4, run 48225886825 job 148037349417 SUCCESS, 33/33 tests, 13 morphes, 17/17 rendus, zéro retournement/quasi-effondrement, marge visèmes export 0,10266634. 7/7 campagnes même SHA SUCCESS. Gap RMS normalisé avant 0,02776854, après 0,02067603 (-25,54%), max 0,02788796 > seuil 0,005, contact non atteint. Relecture export cohérente. Réserve humaine et physique inchangée.

Périmètre exécuté en parallèle : (1) recherche conjointe jawOpen/mouthClose sur l'asset réel stabilisé, essais d'amplitude mandibulaire et recherche de contact existante, conserve >=85% du gain d'ouverture au-delà du neutre, même marge 0,10 et aucun changement des autres morphes ; sélection uniquement si gap RMS diminue, rapport joint séparé, test. (2) audit binaire exact du GLB JIA_02_Character3D_Base (SHA git 3cc0c76...), pièces Torso/Shirt/bras/avant-bras/mains présentes, cheveux tressés, lunettes/yeux présents mais transformations incohérentes, composants non skinnés, matières plates, pas de doigts articulés. Le vieux visage n'est pas réutilisé. Nouveau laboratoire Blender privé : 8 pièces originales principales, réassemblage des segments par extrémités PCA, 7 joints root/épaules/coudes/mains, poids rigides, contrôle expérimental du mouvement d'une main et absence de dérive opposée, export GLB distinct hors repo et suppression. Les positions sont approximatives non calibrées, il ne s'agit ni du personnage complet ni d'une preuve de pointage index. Inventaire des modules d'apparence existants, pas de qualification PBR ni de cheveux/tenues visuellement raccordés. Aucun rendu final ou publication. Le pipeline facial existant reste séparé ; pas de tête générique. 

Réserves irréductibles à ce stade : maillage arrière/contours visibles et buste raccordé, véritables doigts, textures normales et roughness réalistes (pas de cartes factices), apparences indépendantes, véritable fournisseur de visèmes horodatés (aucun fichier provider identifié par nom, raccordement effectif non démontré), revue visuelle autorisée et appareil physique. CI doit confirmer nouvelles recettes, aucun GO anticipé. A04 reste ouverte tant que ces preuves manquent ; 9/15 passes = 60%. A05 non engagé. Aucune autre application, aucun déploiement.

---

# A04 — audit fonctionnel de la fermeture labiale et récupération contrainte — 09/12/2026

Base d0a6a174 : run 48224971063 job 148034307963 SUCCESS, 30/30 tests, 13/13 morphes exportés et réimportés, 17/17 rendus, zéro indicateur de retournement pour chaque cible et zéro quasi-effondrement. Combinaison visèmes : 31 triangles signalés avant guard / 0 après sur maillage 468, minimum export 0,11333168. Rétention RMS mouthClose 18,23% (perte 81,77% de norme, PAS mesure directe de fermeture), jawOpen 82,80%, funnel 80,99%, pucker 87,60%. 3 morphes inchangés. Web/Identity/Security/Africa SUCCESS, B1/B234 en cours au relevé.

Contre-audit : mouthClose était construit sur jawOpen AVANT atténuation, puis les deux étaient corrigés séparément et conjointement. Aucune mesure de distance entre lèvres ne vérifiait le résultat réel. Nouvelle passe : partir du jawOpen déjà stabilisé et du mouthClose sûr, reconstruire les 9 paires de lèvres internes sur le maillage réel, rechercher une amélioration globale puis locale de la distance RMS entre paires, conserver mâchoire et tous les autres morphes strictement inchangés ; protections du menton/nez/yeux/sourcils et coins. Chaque essai doit conserver marge continue 0,10 et enveloppe convexe des visèmes existants, déplacement <=0,20 ; retour à la solution sûre si aucune amélioration. Logs avant/après, gap neutre/ouvert/fermé, nombre d'étapes, rétention post-récupération, seuil diagnostique contact max 0,005 distance interoculaire (non certification artistique). Vérification après réimport GLB via correspondance des points neutres (UV seams), comparaison de la mesure exportée. Trois tests ajoutés ; nouveau résultat attendu, aucun contact ni amélioration réelle anticipé. MouthClose demeure une approximation anatomique, pas un visème observé, pas de moteur vocal connecté. La revue de fidélité, collisions et mobilité reste ouverte. Aucun changement au visage neutre, au gate de publication, à la production ni aux autres projets. A04 non clôturée, 9/15 = 60%.

---

# A04 — contre-audit géométrique continu et stabilisation des 13 morphes — 09/12/2026

Base 6725fef2 : run 48224057998 job 148031215707 SUCCESS. 26/26 tests, préflight CPU OK, 13/13 morphes exportés et réimportés, 17/17 rendus PNG, 0 triangle baseline dégénéré et 0 quasi-effondré à l'amplitude finale. Indicateurs de retournement relatif : mouthPucker 68, jawOpen 56, mouthClose 56, eyeWideLeft 48, mouthSmileRight 48, eyeBlinkRight 16, browInnerUp 12, mouthFunnel 12, eyeBlinkLeft 8, mouthSmileLeft 8 ; 3 morphes sans signal (browDown L/R, eyeWideRight). Web/B234/Identity/Security/Africa SUCCESS, B1 en cours au relevé. Les indicateurs ne constituent pas une preuve de collision ; aucun rendu visionné.

Contre-audit : l'ancien contrôle ne couvrait que l'extrémité à poids 1, ignorait les minima intermédiaires et les superpositions du runtime. Nouveau guard sur le maillage 468 points avant subdivision : minimum exact du polynôme quadratique d'aire orientée projetée pendant toute interpolation de chaque cible ; enveloppe convexe des visèmes réellement autorisés (0<=mouthClose<=jawOpen<=1, funnel/pucker indépendants), borne suffisante via coefficients quadratiques de Bernstein des 12 sommets et 66 paires. Marge de travail 0,10, correction locale progressive des sommets des triangles signalés, repli par atténuation uniforme, refus cible <0,002 ou invalide. Base et topologie inchangées ; aucun delta non nul ajouté aux régions initialement fixes. Les amplitudes peuvent être réduites : rapports par cible avant/après, rétention RMS et minima, résidu d'ajustement précédent explicitement preGuard (non représentatif du nouveau rendu). La fermeture complète des lèvres et le naturel des expressions doivent être requalifiés après atténuation ; aucun score de fidélité affirmé. Contrôle indépendant après export/réimport float32 (marge 0,08 pour tolérance numérique), 4 tests synthétiques, 17 rendus conservés dans espace temporaire uniquement. Pas de certification des mélanges arbitraires hors visèmes, des collisions 3D ou du GPU. Aucun changement au visage neutre, au runtime, aux gates, à la production. A04 ouverte : buste, PBR, mains, apparences, visèmes réels et revue humaine/appareil manquants. 9/15 passes = 60%. Nouvelle CI à vérifier.

---

# A04 — contre-audit du périmètre de revue Blender et correction CPU — 09/12/2026

Base 9a2434d7 : run 48222653026 job 148026463610 FAILURE, 24/24 tests SUCCESS, export GLB confirmé 1833 sommets/3592 triangles/1 texture/1 skin/13 morphes ; réimport et analyse des shape keys atteints avant premier render. Traceback review_draft.py ligne 65, Blender 4.0.2 Ubuntu, No device available to denoise on / Build without OpenImageDenoiser. Aucun des 17 rendus finalisés dans cette recette. Web 48222652643, Android 48222652930, B234 48222652451, Identity/Security/Africa SUCCESS ; B1 48222652530 en cours au relevé.

Contre-audit : Cycles CPU est adapté à la recette privée sans GPU, mais denoise par défaut dépend du build. Désactivation explicite scène + preview + layers + compositor, 32 samples CPU (choix de travail pour compenser le bruit), préflight synthétique réel avant accès au corpus, deux tests de configuration. Second écart : to_track_quat utilisait roll par rapport à +Z monde alors que maillage source est +Y haut ; base caméra explicite +Y, angles +/-15 inchangés. Troisième écart : simple variance globale peut accepter un fond ou un rendu vide ; PNG transparent, contrôle couverture premier plan 2–90%, variance premier plan, dimensions, valeurs finies et fichier non vide. Log de chaque aperçu réussi sans média. Seuils techniques de diagnostic, pas de note artistique ni de certification. Aucun changement aux références, morphes, moteur de production, critères Ultra, ni publication. Préflight/recette nouvelle à confirmer.

Périmètre A04 : P1 export des 13 morphes acquis (8 observés, 5 anatomiques), PBR et revue humaine encore ouverts ; P2 vrai buste et accessoires/cheveux/yeux, skin bras/mains et calibration encore ouverts ; P3 source réelle de visèmes, gestuelle et mesure appareil encore ouvertes. Le gate du candidat reste blocked/null. 9/15 passes = 60% du plan, pas de clôture A04 fictive, A05 non engagé. Aucune autre application touchée.

---

# A04 — export 13/13 confirmé et recette de revue privée — 09/12/2026

Base 04ea3f10, run 48221988940 job 148024212950 SUCCESS, 24/24 tests, GLB privé 1833 sommets / 3592 triangles / 1 texture / 1 skin / 13 morphes nommés. 8 morphes issus du corpus, 5 anatomiques authored_anatomical_draft (jawOpen, mouthClose, browDownLeft/Right, eyeWideRight) sans observation indépendante ni revue artistique. releaseReady=false. Web 48221988923, B234 48221989176, Identity/Security/Africa SUCCESS ; B1 48221989049 en cours au relevé. 

Nouvelle recette Blender privée : réimport du GLB réellement exporté, vérification 13 shape keys non nulles et finies, indicateurs de triangles quasi effondrés et retournements de normales (pas une certification de collision), 17 rendus CPU 256² (face neutre et +/-15°, 13 morphes isolés, fermeture lèvres avec mâchoire ouverte), contrôle de dimensions/non-uniformité, rapport agrégé uniquement, suppression de tous rendus en CI. Localement la commande review_draft.py accepte uniquement répertoire privé hors repo ; revue visuelle par personne autorisée nécessaire. Aucune image visionnée ou approuvée dans cette intervention. Raccordement runtime : mouthClose correctif borné à jawOpen, neutralisation sous reduced motion, test de non-régression. Aucun fournisseur de visèmes réellement raccordé.

Clôture du sous-chantier structure des morphes : 13/13 exportés. Clôture A04 complète impossible sans personnage complet (maillage buste, cheveux/tenues/accessoires/yeux, PBR complet, skin bras/mains), calibration et revue humaine de la fidélité et gestuelle, vraie synchronisation audio, test physique. Le renderer reste conditionnel et candidat null, aucune promotion. 9/15 passes = 60% du plan ; A05 non engagé. Le dernier gate n'est pas abaissé, aucun autre projet ni déploiement. Les nouvelles recettes doivent être relues.

---

# A04-P1 — cinq contrôles anatomiques complémentaires — 09/12/2026

Base 1e1c98fb, run 48219910733 job 148017136900 SUCCESS, 20/20 tests ; 1833 sommets / 3592 triangles / 1 texture / 1 skin / 8 morphes exportés. EyeWideLeft ajouté par photos (53 train, 9 holdout ; résidu conjoint 0,01872746), 69 photos train alignées et 13 holdout. Sept morphes vidéo conservés ; cinq absents (jawOpen, mouthClose, browDownLeft/Right, eyeWideRight). Web/B234/Identity/Security/Africa SUCCESS, B1 en cours au relevé.

Correction : cinq déformations anatomiques de travail sur le maillage réel normalisé (pas de tête générique, pas de modification du visage au repos). Supports géodésiques locaux, handles MediaPipe, zones fixes, amplitude bornée, fermeture des lèvres corrective avec jawOpen, indépendance des côtés. Préserver les morphes observés. Séparation stricte dans rapport et draft : fittedMorphs/observedMorphs issus des références ; anatomicalMorphEvidence/anatomicalMorphs = authored_anatomical_draft, observed=false, independentEvidence=false, visualReview=false. Tests synthétiques de non-mutation, préservation, fermeture et isolation. CI vérifie les 13 noms exportés mais exige toujours que le GLB expérimental échoue au gate de publication ; aucun asset ni média archivé. Les déformations sont des hypothèses artistiques, pas des expressions récupérées ni un rig mandibulaire anatomique complet. Nombre 13 attendu, non acquis avant CI. Le mouthClose est un correctif combiné à jawOpen ; calibration visuelle/visèmes à faire.

A04 reste ouverte : revue artistique des 13 morphes et contours, PBR, buste/bras/mains, modules d'apparence, source de vrais visèmes et preuve sur appareil. 9/15 passes = 60%, pas de déploiement ni de publication de modèle, aucune autre application touchée.

---

# CHECKPOINT ACTIF — A04 intégration guidage multi-parcours — 08/12/2026

Base 896034ce028bb57a18c704f93935731d189d8d91 : 7/7 campagnes SUCCESS, Web 48137932927, Android 48137932989, B1 48137933076, B234 48137932963 (13/13 jobs), Identity 48137932931, Security 48137933110, Africa 48137932907. Preuves CI de non-régression et tests de contrat ; pas de démonstration visuelle du doigt 3D. 

Livraison 309ada0424b5b54bd09bfa6d82acc1fc1dd208bc : registre strict étendu de 3 à 11 contrôles sur 5 routes : /jobs (match/recherche/actualiser), /candidatures (filtre En cours, accès suivi email), /career-os (profil, GPS, écarts), /recruiter/jobs (nouvelle offre, listings), /partner/referral (copie lien). Trois nouveaux raccordements directs au cerveau local : application_followup, career_next_step, profile_gap ; les contrôles recruteur/partenaire sont disponibles sur invocation sémantique explicite, sans nouvelle règle de décision autonome. Certains contrôles sont conditionnels Alpha, données prêtes ou autorisations ; pas de pointage si absent, non visible, ambigu, désactivé ou hors écran. Aucun clic déclenché par J’IA ; aucune mutation métier, candidature, publication d'offre ou paiement. Fondu 180ms réutilisé, phase synchronisée immédiatement, jeton d'annulation des timers, cible revalidée après fondu et pendant guidage, respect effectif de prefers-reduced-motion, annulation à toute interaction clavier/pointeur/scroll/focus et changements de route. Deux tests de contrat ajoutés, recette spécifique interaction réelle navigateur/appareil restant nécessaire.

CI commit code au relevé : JOBLY B2 B3 B4 — qualification simultanée 48158399494 queued; Jobly Security Core — isolated migration tests 48158399594 in_progress; Verify Africa source registry 48158399469 completed / success; JOBLY Identity V2 — flag-on UI isolation 48158399654 in_progress; JOBLY B1 — qualification parallèle 48158399460 queued; Android J'IA WebView 48158399501 queued; Jobly CI — Typecheck & Build 48158399463 queued; JOBLY B5 — préparation production 48158399539 queued. Aucun résultat anticipé. La marque abstraite et flèche restent temporaires, ne constituent pas le visage réel ni le geste de doigt. Rig du buste, 13 morphes faciaux, gestes directionnels, visèmes, raccordement avatar flottant et revue humaine restent ouverts. Le moteur Filament laboratoire est qualifié mais pas le rendu du visage. 9/15 passes = 60% ; aucun nouveau bulk, aucun déploiement. Prochaine action : contrôler les recettes nouvelles, tester le guidage sur plusieurs dimensions et poursuivre le raccordement du rig réel. 

---

# J’IA 360 — Journal d’implémentation

Date : 6 novembre 2026  
Référence : `docs/JIA-360/MASTER-SPEC.md`  
Issue : https://github.com/kenzimayaka-glitch/Jobly/issues/233  
PR de travail : https://github.com/kenzimayaka-glitch/Jobly/pull/234  
Branche : `feat/jia-360-living-conversation-20261106`

## 1. Documentation publiée dans main

Le cahier directeur a été ajouté directement à `main` :

- Fichier : `docs/JIA-360/MASTER-SPEC.md`
- Commit : `78637f174b402a5f74dd8bb701bc4428f8615eb6`
- URL : https://github.com/kenzimayaka-glitch/Jobly/blob/main/docs/JIA-360/MASTER-SPEC.md

Il conserve la palette, les six modes, les apparitions Stage/Spotlight, les quatre rôles, les connecteurs, la sécurité, les 12 familles à 50 variantes minimum et les critères de recette.

## 2. Incrément technique développé sur la branche

### 2.1 Moteur de présentation

Fichier : `lib/jia/experience-engine.ts`

- Six modes canoniques : Messenger, Gallery, Stage, Workspace, Explorer et Interactive.
- Résolution par intention, rôle disponible, appareil et préférence de présentation verrouillée.
- Prise en charge du mode réduit et désactivation du mouvement décoratif.
- Catalogue de douze familles de variations avec cible de 50 IDs distincts minimum chacune.
- Sélecteur anti-répétition avec aléatoire injectable et sans mutation des tableaux d'entrée.
- Rapport de couverture qui compte les identifiants réellement distincts. Une combinaison théorique ne compte jamais comme variante livrée.

### 2.2 Nouvelle surface conversationnelle

Fichier : `components/jia/JiaConversationSurface.tsx`

- Fenêtre de conversation plein écran sur Android/mobile avec respect des zones de sécurité système.
- Panneau immersif responsive sur desktop et tablette.
- Sélecteur manuel des six modes et retour Auto.
- En mode Auto, sélection semi-aléatoire d’une présentation compatible avec le sujet, avec historique anti-répétition ; bouton « Nouvelle composition » pour relancer une sélection. Le choix manuel verrouille la présentation jusqu’au retour à Auto.
- Compositions différenciées sans transformer le contenu des messages.
- Fil lisible, horodatage, sources séparées du texte et indication de réponse en cours.
- Espace d'accueil avec suggestions contextuelles Talent/Recruteur/Partenaire.
- Actions de confirmation réutilisant l'action existante ; elles ne sont pas simulées.
- Zone de saisie adaptée au clavier mobile, Enter pour envoyer et Maj+Entrée pour retour à la ligne.
- Raccourcis vers les rubriques existantes et vers l'installation bêta de l'extension J’IA sur ordinateur.
- Respect de `prefers-reduced-motion`, animations de transition limitées et fermeture par Échap.
- Défilement automatique vers le dernier message sans modifier l'historique.

### 2.3 Raccordement à l'existant

Fichier : `components/JiaPresence.tsx`

- La nouvelle surface utilise le même `/api/jia/brain`, les mêmes sources, le même flux de voix et les propositions d'action existantes.
- Les messages écrits et les transcriptions vocales alimentent le même fil en mémoire.
- Les réponses de J’IA sont affichées sans réécriture ; les sources sont des métadonnées séparées.
- Les propositions d'action existantes conservent leur confirmation et leur endpoint serveur.
- Le contexte de candidature externe déjà fusionné (#220/#221) peut ouvrir la nouvelle conversation avec son prompt prérempli.
- Lorsqu'une scène Stage est active, le widget flottant est démonté et le modèle GLTF J’IA est rendu dans la scène ; cela évite de faire tourner deux instances 3D simultanément.
- Le mode classique flottant demeure disponible lorsque la conversation immersive est fermée.
- Les changements de composants J’IA 360 sont inclus dans les déclencheurs du workflow Android WebView afin de valider également le build APK et le smoke test du shell.

## 3. Tests ajoutés

- `scripts/jia-experience-engine.test.mjs` et `scripts/jia-workspace.test.mjs`.
- Commande : `pnpm test:jia-experience`.
- CI : étape dédiée de `.github/workflows/ci.yml`, étendue au contrat des actions workspace.

Les tests couvrent les six modes, la palette, les douze familles, l'anti-répétition, la résolution par intention/appareil, ainsi que l'orientation des commandes Talent, l'isolation des autres rôles et la structure des questionnaires pratiques.

## 4. Statut et limites actuels

Cette livraison est une première expérience UI raccordée au Brain existant ; elle n'est pas encore le chantier J’IA 360 complet.

- **Historique :** le modèle canonique `JiaConversation` / `JiaConversationMessage`, l'API d'historique paginé et les écritures idempotentes sont ajoutés dans la branche. Les messages et blocs (réponses, lettre, résultat) sont sauvegardés via les endpoints authentifiés et restaurés par rôle. La migration `20261106080000_jia_canonical_conversations` est présente dans la PR mais n'a pas été appliquée à JOBLY-PROD ; l'exécution réelle, la reprise après panne et la synchronisation multi-appareils restent à valider sur une base de préproduction.
- **Layouts et variations :** six modes réellement utilisables existent. L'audit d'assets compte les ressources présentes : 6 layouts, 1 scène, 3 tenues, 4 placements, 54 fichiers vidéo correspondant à 39 noms de séquences distincts, 16 expressions faciales distinctes, 0 transition effectivement raccordée, 1 entrée de message, 0 sticker, 1 présentation d'offres, 2 parcours de questionnaire et 2 présentations document/CV. Aucune famille n'atteint actuellement 50 variantes distinctes et raccordées ; les autres familles restent à produire/valider. Les clips ne sont pas encore tous passés en contrôle visuel manuel.
- **Offres Talent :** les requêtes explicites d'offres appellent `GET /api/jobs` avec la session Supabase du membre. J’IA affiche les offres réellement renvoyées par Jobly, le score de correspondance, la localisation, le contrat, l'échéance, la source et l'état de préparation de la candidature. Le flux par défaut reste classé par le moteur d'adéquation Jobly ; la vue Afrique utilise le scope serveur existant.
- **Préparation de candidature :** le bouton d'une offre éligible appelle `POST /api/applications`. Jobly contrôle l'offre, le canal de contact, la fraîcheur, le profil, le quota et les doublons ; il crée une candidature au statut de revue utilisateur et renvoie une lettre préparée. Le bloc affiche explicitement « préparée — pas encore envoyée » : aucun envoi automatique n'est déclenché.
- **Candidatures :** les demandes de suivi appellent `GET /api/applications` et affichent les compteurs et statuts provenant du compte connecté.
- **Profil/CV :** les demandes correspondantes appellent `GET /api/profile`. J’IA expose les données réelles du profil, les compétences, les dernières expériences/formations et le lien du CV original lorsqu'une URL signée est disponible. La carte conversationnelle permet d'éditer le nom affiché, le téléphone, l'intitulé, le résumé, la localisation et les compétences avec les endpoints Jobly existants ; les expériences et formations détaillées restent gérées dans leurs écrans dédiés. Le remplacement du CV original PDF se fait aussi depuis la carte, après sélection du fichier et confirmation explicite.
- **Questionnaires :** les exercices MCQ facultatifs utilisent maintenant une banque de six questions par famille (Excel, vente, communication, transversal) et trois niveaux. Le parcours adaptatif Premium pose jusqu'à cinq questions et augmente ou réduit la difficulté selon la réponse ; si l'entitlement Premium refuse l'option, J’IA revient au parcours standard de trois questions. Les tentatives et réponses sont sauvegardées via `ATTEMPT`. Le score est formatif, calculé localement et n'est pas transmis comme preuve `AI_EVALUATED`, certification ou décision de recrutement.
- **Connecteurs Recruteur/Partenaire/Admin :** la branche ajoute des lectures conversationnelles des offres recruteur, candidatures reçues (sans marquer « Vu »), profils Talent publics, dossier et affectations Mobility, commissions, rapports Mobility et intelligence transversale Admin. Chaque lecteur appelle une API Jobly existante ; l'API des affectations continue de refuser les prestataires non vérifiés/inactifs. Le tableau Admin reste séparé du Copilot CEO privé. Les mutations métier détaillées du recruteur et du partenaire ne sont pas encore intégrées comme actions conversationnelles.
- **Limites :** l'édition inline du profil couvre les champs essentiels et compétences ; les expériences/formations détaillées restent dans les écrans Talent. Le remplacement du CV garde les contrôles Jobly. Aucun email n'est envoyé sans confirmation explicite. La migration conversationnelle n'est pas encore déployée sur une base distante de préproduction.
- **Rôles :** Talent, Recruteur, Partenaire et Admin ont désormais des intentions dédiées et une autorisation serveur à partir du rôle/profil Jobly. Admin n'hérite pas des données Recruteur/Partenaire, et l'espace J’IA général n'ouvre jamais le Copilot CEO privé.
- **Avatar :** Stage réutilise le modèle GLTF actuel. Le nouveau design final, la revue anatomique du rig, les 50 variantes de gestes et les apparitions multi-scènes restent à réaliser.
- **Android :** l'interface fonctionne dans le WebView de l'APK par son adaptation mobile et ses safe areas. Aucun composant natif Android/Jetpack Compose n'a été modifié dans ce lot.

## 5. Gouvernance de livraison

- La documentation de référence est dans `main`.
- L'interface et le moteur sont sur la branche et la PR #234, non fusionnée.
- Aucun schéma Supabase ni donnée de production n'a été modifié.
- Aucun déploiement Vercel de production n'a été déclenché.
- Les tests spécialisés J’IA et le workflow global doivent être vérifiés sur le SHA final de la branche avant de sortir la PR du statut draft.
- Aucune déclaration de fonctionnalité complète n'est faite tant que les tests, la persistance serveur, les connecteurs métiers et les E2E Web/APK requis ne sont pas prouvés.

## 6. Prochaine tranche UX/technique

1. Étendre les blocs métier aux questionnaires adaptatifs autorisés par les droits, au document/CV structuré et aux parcours de modification avec confirmation explicite.
2. Ajouter les connecteurs de lecture et d'action du rôle Recruteur, puis Partenaire, en vérifiant à chaque fois l'autorisation serveur.
3. Définir la persistance serveur sécurisée des conversations, des pièces jointes et de l'état des opérations.
4. Vérifier le parcours complet de préparation et de revue des candidatures par tests E2E (aucun envoi sans acte utilisateur explicite).
5. Ajouter la sélection de layout adaptative à partir des résultats réels du Brain, sans demander au LLM de réécrire les messages.
6. Construire les bibliothèques de variations réellement produites et valider les 50 assets distincts par famille.
7. Réaliser les tests Playwright desktop/mobile et Android WebView sur appareils/émulateur, puis revoir les conflits de fusion avant sortie du statut draft.

---
Ce journal décrit l'état réel du code et les limites prouvées au moment de sa rédaction ; il ne constitue pas une certification de production.


## 8. Envoi de candidature depuis la conversation — confirmation explicite

- Le bloc de candidature préparée transporte maintenant l’identifiant réel de l’enregistrement `Application`.
- La lettre est modifiable dans le bloc avant transmission.
- Le bouton de transmission n’apparaît que pour le canal `EMAIL` et affiche une confirmation native rappelant que l’email sera réellement envoyé via le Gmail connecté avec le CV en pièce jointe.
- Après confirmation, J’IA appelle uniquement `POST /api/applications/{id}/submit`, qui conserve les vérifications serveur existantes : propriétaire de la candidature, statut, quota, canal EMAIL, CV, adresse destinataire et connexion Gmail.
- Le bloc n’affiche « envoyée » qu’après une réponse du service Jobly avec `submitted: true`. Une preuve en attente est explicitement distinguée.
- Les autres canaux ne sont jamais présentés comme envoyés : ils restent à poursuivre via la source ou le module approprié.


## 7. Incrément — actions Talent depuis la conversation

- Édition dans la carte Profil : nom affiché, téléphone, intitulé professionnel, résumé, localisation et compétences. Les écritures réutilisent `PUT /api/profile` avec la session de l'utilisateur ; les champs visibles sont actualisés dans le message après réponse positive des API.
- Remplacement du CV original PDF directement depuis cette carte, avec confirmation utilisateur, limite de 3 Mo côté client/serveur et vérification de la signature du fichier côté serveur.
- Le serveur n'efface l'ancien fichier CV qu'après avoir enregistré le chemin du nouveau document dans `User`, afin d'éviter la perte du CV précédent si l'update échoue.
- Les réponses sélectionnées au questionnaire et le brouillon de lettre de candidature sont remontés dans le bloc du message. Ils restent ainsi associés à leur contenu pendant les changements de présentation ; ils ne sont pas encore sauvegardés comme historique conversationnel serveur.
- Aucune migration, écriture de données de production, fusion ou mise en production n'est incluse dans cet incrément.


## 9. Incrément — persistance, écosystèmes et audit adaptatif (branche PR #234)

- Le schéma Prisma et la migration de branche ajoutent les conversations et messages canoniques, avec RLS activé, accès direct `anon/authenticated` révoqué et privilèges de données réservés au service-role côté serveur.
- `GET/POST /api/jia/conversations` vérifie la session, le consentement, l'appartenance au compte et l'écosystème autorisé ; l'historique est paginé, les messages idempotents, les sources normalisées et les états des cartes mis à jour sur le message propriétaire.
- L'interface restaure le fil par écosystème et enregistre les messages et états de cartes. Les changements de rôle isolent les files d'attente ; les résultats de sauvegarde du profil/CV, d'envoi de candidature et de tentative de questionnaire sont réécrits dans le bloc correspondant.
- Les lecteurs conversationnels Recruteur, Partenaire et Admin utilisent les API existantes. Les candidatures reçues passent par `markViewed=0` ; les profils montrés au recruteur sont ceux qui ont activé la visibilité publique ; les affectations Mobility restent réservées au prestataire vérifié et actif ; l'intelligence Admin reste distincte du Copilot CEO.
- L'exercice adaptatif Premium utilise une banque de questions bornée et un parcours qui ajuste la difficulté ; il ne fabrique pas de certification ni de preuve IA.
- Un audit automatisé lit réellement le rig, les manifests et les clips présents. Il signale les familles incomplètes au lieu de déduire des variantes du produit cartésien. La spécification demande toujours 50 variantes distinctes pour chacune des 12 familles ; ce critère n'est donc pas vert.
- Aucun changement de schéma ou de donnée JOBLY-PROD n'a été appliqué ; la migration reste dans la branche. Aucun déploiement de production n'a été déclenché.
