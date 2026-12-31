# JOBLY — B5 SOCLE SÉCURISÉ ET REPRISE GLOBALE — 02/12/2026

## Preuves de correction et publication
Migration Gmail E2E 20261202074225 et MobilityPass E2E 20261202073357 validées, fichiers SQL exacts inscrits dans supabase/migrations. Préflight live B5 SUCCESS (143301780757). Candidat dépendances [runner 46835189844](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835189844/job/143301779485) SUCCESS ; artefact 15581559514. Audit 25→4 (critique 2→0, élevée 13→0, modérée 10→4). 123/123 tests transversaux, typecheck, build production et B5_SHARP_RUNTIME_OK. Manifeste et lockfile reconstruits à partir des chunks complets et SHA256 vérifiés : package.json c321cb779364dc4b6178d638365f97fb0b516b710bcf69fc515755d60dd26d39 ; pnpm-lock.yaml b19989997316751c866d1eb033f49cc5c8c385d397dd5a4daa59ef8911950702.
Publication atomique sur **c45226d5eb9079c062a886436b9871699eb52d87**. B234/B5/Android déclenchés aussi par package.json et pnpm-lock.yaml ; migration SQL versionnée sur branche. Aucune modification d'une autre application.
## Résiduel de sécurité et qualification
Quatre modérées : trois Next nécessitant 15.5.29, une uuid (ExcelJS transitive 8.3.2→11.1.1). Second candidat ciblé, audit moderate obligatoire et test roundtrip XLSX. Risque de compatibilité UUID major traité par preuve de l'usage réel, pas de masquage des alertes. Les résultats du second candidat et la qualification globale sur la nouvelle SHA ne sont pas encore acquis. B1 matrice antérieure completed / success (143298961078) ; ne pas annuler son nettoyage. 
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835763395 — completed / success
- JOBLY B5 — résolution dépendances contrôlée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835763298 — in_progress
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835763348 — queued
- Android J'IA WebView : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835763290 — in_progress
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835763252 — queued
- JOBLY B5 — préparation production : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835763340 — queued
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835763589 — in_progress
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835763424 — in_progress
## Limites
Aucune migration PROD, promotion, financement ou message réel. Le registre B5 des 100 points et les parcours positifs non couverts restent ouverts ; 0 fail audit high sur le candidat ne constitue pas GO LIVE. 

---

# JOBLY — B5 AUDIT PRÉDICTIF GLOBAL ET MANDAT CTO — 02/12/2026

## Réconciliation des preuves
Baseline 30e8c7de : B2–B4 13/13, Android 3/3, CI transversale 5/5, B1 18/19 (matrice encore en cours), B5 6/8. Deux échecs transversaux : Gmail colonne 42703, audit dépendances 25 alertes (2 critiques, 13 élevées, 10 modérées). Mobility métier 25/25, B4 35/35 et SQL Pass verts. Android et authentification réelle sont passés verts ; aucune correction à l'aveugle.
## Migration exécutée
JOBLY-E2E seulement : b5_gmail_owner_verified version 20261202074225. Zéro ligne Gmail, zéro groupe dupliqué, dry-run rollback PASS ; colonne sourceRecruiterUserId, index unique, RLS vérifiés. Préflight B5 de la révision 08e2c933, job 143301780757, SUCCESS. Pas de données PROD touchées. La migration MobilityPass 20261202073357 reste valide.
## Audit par contradiction et réutilisation
- Contrat SQL/code : les migrations validées localement ne prouvent pas le schéma réel ; préflight live obligatoire, version réelle réconciliée, aucun backfill de propriétaire inconnu.
- Dépendances : 25 alertes ne sont pas 25 causes indépendantes. Sept familles critiques/élevées : Next, Sharp, PostCSS, source-map-js, cross-spawn, Zod, Undici. Éviter Next 16/upgrade global ; pin correctifs compatibles et overrides bornés, lockfile généré réellement. Risque plus élevé Sharp (ABI/native) et Zod v3→v4 pour @imgly, donc build/typecheck, test Sharp runtime, JIA/CV/offline et non-régression. Les 10 modérées à inventer jamais ; audit JSON complet.
- Auth/B1 : acteurs jetables identifiés par run UUID et session, nettoyage borné ; pas de transfert de fixtures NAXA ni de secrets. Une matrice en cours n'est pas une preuve de panne ; éviter de la tuer. Les workflows B1/B234 protègent les campagnes en cours. 
- Déclencheurs CI : B234/B5 filtres sans package.json et pnpm-lock.yaml ; élargir aux fichiers dépendances lors du commit final. Android qualifié séparément. Risque de preuve sur ancienne SHA si changement de lockfile non rejoué.
- Prisma historique décrit encore MobilityRequest.passCode/passUsages absents de PROD/E2E ; pas de migration Prisma globale sur base réelle. Réconciliation additive par scripts versionnés ; réserve de dérive du schéma Prisma non entièrement auditée.
- Références lues : NAXA naxa-lockfile.yml (lockfile réel et clean install), naxa-four-bulk-applicative.yml / naxa-b1-admin-auth.yml (Replay dédié et non-annulation) ; NAXA FAMILY COTIZ B2 (contrats et outillage isolés), NAXA SECURITY (Postgres jetable). Approche adaptée JOBLY, aucune écriture dans les autres projets.
## Exécution en cours
Commit 08e2c93360509d6865fdaf37adf518887fd62fd1 : runner dédié lecture seule de résolution du graphe. Registre npm local indisponible (DNS EAI_AGAIN) ; pas d'intégrité inventée. Candidat Next 15.5.28, Sharp 0.35.5, PostCSS 8.5.28, source-map-js 1.2.2, cross-spawn 7.1.0, Undici 6.29.1, Zod 4.6.6. Etape résolution + install frozen + audit high SUCCESS ; qualification transversale et build en cours. [Runner](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835189844/job/143301779485). Manifeste/lockfile actifs encore inchangés au relevé, ne pas déclarer dépendances vertes sur branche. [B5](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835189796) : 7/8 verts, seul audit ancien graphe rouge. Dernier B1 actif [matrice](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46834024563/job/143298961078). Relance globale sur SHA final requise. Aucun déploiement, fusion, extension métier ni accès PROD. Réserves B5 de parcours positifs et GO LIVE inchangées.

---

# JOBLY — B5 MOBILITY : NON-RÉGRESSION ET REPRISE CI — 02/12/2026

SHA 8d77a016 : recette Pass SQL GitHub SUCCESS (job 143295858455), six jobs B5 verts et deux rouges (préflight lancé avant migration MobilityPass, et dépendances production). Build rouge sur contrat historique des routes (27 au lieu de 26, nouvelle route Pass). Le nouveau SHA 30e8c7dea4d66a70574f3a4c281797d91ecd6f30 conserve le contrôle du helper historique interdit pour toutes les 30 routes, inventorie les 26 anciennes routes raccordées + la nouvelle route Pass, distingue explicitement trois exceptions historiques (estimate, intelligence, housing). Relance automatique des workflows.
- Migration MobilityPass E2E 20261202073357 confirmée, aucun pass réel, RLS active, droits vérifiés. Avis INFO RLS sans policy intentionnel : aucun accès client direct.
- Réserve hors Mobility : Application.sourceRecruiterUserId absente (patch Gmail non appliqué), audit des dépendances 25 vulnérabilités. Ne pas confondre avec la qualification Mobility. 
- Android J'IA WebView : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46834024531 — in_progress
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46834024563 — pending
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46834024620 — in_progress
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46834024595 — in_progress
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46834024530 — queued
- JOBLY B5 — préparation production : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46834024582 — queued
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46834024624 — completed / success
- Consommation réelle des usages, remboursement, financement partiel/cofinancement et parcours positif multi-acteurs API/UI restent ouverts. Aucune écriture PROD ni bascule. Pas de vert intégral anticipé.

---

# JOBLY — B5 MOBILITY : PASS ET FINANCEMENT RÉCONCILIÉS — 02/12/2026

## Mandat et audit
Correction exclusive Mobility dans B5. Base d0d1a241 ; SHA correctif 8d77a0165b9f6827e3ced4e6a89df9be047b794f. Le blueprint/cahier maître et schéma E2E/PROD confirment : pass facultatif distinct du financement, code/QR, trois usages ; champs passCode/passUsages absents de MobilityRequest. Le précédent garde 503 bloquait volontairement le parcours positif. Aucun changement du seuil canonique 50% ni règle métier inventée.
## Correctif livré
13 fichiers. Table privée MobilityPass séparée (unicité dossier/code), code 128 bits généré serveur, RPC SECURITY INVOKER réservé service_role, vérification Admin côté serveur et SQL, verrou dossier et transaction atomique (émission/étape/audit), répétition idempotente ; pas de PAID ni création de paiement. Gate vérifie convention, garantie, seuil, coût et salaire, devise XAF, subvention validée, allocations DISBURSED et transactions EXECUTED prouvées, programme non-DEMO ; total exact coût dossier. Aucun solde partiel non justifié ni financement en nature transformé en paiement. Lecture Talent authentifiée sur serveur sans QR local; page publique ne renvoie que code/statut/usages, revalide gate et ne met pas en cache; émission sur écran Admin existant. 
## Preuves SQL réelles
Dry-run du patch sur JOBLY-E2E dans transaction rollback : inconnu=false, anon_issue=false, client_read=false ; table/RPC absents après rollback. Recette positive/négative PostgreSQL exécutée dans schéma temporaire isolé sur JOBLY-E2E : **MOBILITY_PASS_SQL_OK**, rejet financement absent/pending/partiel, DEMO, non-admin, garantie retirée ; pass unique, audit unique, 3 usages, étape 5, statut financier et nombre de transactions inchangés. Schéma temporaire supprimé par rollback. Première tentative d'assemblage du script échouée (substitution JavaScript du texte SQL), corrigée sans effet persistant. Patch ensuite appliqué EXCLUSIVEMENT à JOBLY-E2E, migration b5_mobility_pass_verified_funding 20261202073357. Vérification live : table=true, RLS=true, anon/client SELECT=false, anon EXECUTE=false, service_role EXECUTE=true, dossier inconnu=false, 0 pass émis en environnement partagé. Aucun financement réel. Advisors MobilityPass : INFO rls_enabled_no_policy.
## CI et réserves
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46833418673 — in_progress
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46833418695 — in_progress
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46833418685 — completed / success
- Android J'IA WebView : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46833418678 — in_progress
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46833418718 — completed / success
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46833418815 — completed / failure
- JOBLY B5 — préparation production : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46833418684 — completed / failure
Le SQL positif est vert, la qualification API/UI complète, consommation effective des trois usages par prestataire selon contrat, échéancier de remboursement, financement partiel/cofinancement avec preuve du solde et parcours multi-acteurs restent à valider. Pas de migration PROD, fusion, déploiement ou opération financière. Réserves B5 non-Mobility inchangées. [Patch](https://github.com/kenzimayaka-glitch/Jobly/blob/8d77a0165b9f6827e3ced4e6a89df9be047b794f/scripts/b5-mobility-pass-patch.sql) ; [Registre B5](https://github.com/kenzimayaka-glitch/Jobly/blob/8d77a0165b9f6827e3ced4e6a89df9be047b794f/docs/e2e/B5-PRODUCTION-READINESS.md).

---

# JOBLY — B5 PRODUCTION READINESS — MANDAT CTO AUTONOME — 02/12/2026

## Fermeture CI B1–B4 confirmée
SHA 5ddffc66662fe7225c524deee36fa214454d2920 : 37/37 jobs et 497/497 assertions applicatives (B1 383, B2 36, B3 43, B4 35), zéro rouge/jaune/bloqué ; nettoyage de chaque matrice confirmé. B1 multisession 7 checks PASS, révocation UI HTTP200, B401/A200, DB confirmée, cleanupIssues=[] ; 6/6 tests préflight. [B1](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213451/job/143278484242), [artifact](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213451/artifacts/15579111443), [B234](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213445). Réserves CDC et résidus historiques E2E conservés. Fermeture des recettes exécutées uniquement, non certification de mise en production.
## Audit de complexité B5 et mandat
Registre figé de 100 points en huit chantiers (C1 contrôles simples, C2 code/contrats, C3 flux positifs/migrations/exploitation et release), [document B5](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B5-PRODUCTION-READINESS.md). Exécution parallèle des tâches indépendantes, aucune nouvelle fonction. Production actuelle Vercel dernière révision répertoriée 979f2ccf, différente du candidat. JOBLY-PROD et E2E actifs ; 7 tables Admin/JIA manquantes PROD, refund RPC absent, 7 migrations Supabase récentes sans rapprochement direct ; bucket jobly-events PROD public / E2E privé, mediaStoragePath seulement E2E. Application n'a pas de propriétaire Gmail explicite ; MobilityRequest ne contient pas passCode/passUsages dans les deux projets. Advisors PROD 0 ERROR / 2 WARN / 1 INFO. Aucun secret déchiffré.
## Correctifs et relance réelle
SHA d0d1a241c0661ae4a5750de073ac883551ce3a06 — 15 fichiers, publication confirmée. Events : stockage privé exigé, référence interne, ownership, URL courte seulement pour événements publiés actifs ; migration des anciens liens publics reste à établir. Gmail : colonne propriétaire explicite et unicité par recruteur/message préparées dans patch SQL, test PostgreSQL jetable, routes import/attachment corrigées ; patch NON appliqué, historique non attribué reste refusé. Mobility : garde temporaire fail-closed 503 pour pass éligible, pas de fabrication PAID ; stockage et parcours positif encore BLOQUANTS. Aucun faux vert ni prétention de fermeture de cette fonctionnalité. B5 : 5 jobs de contrats/sécurité/exploitation/audit dépendances, 1 SQL isolé, 1 schéma E2E réel lecture seule. Android workflow déclenché ; signature/matériel distincts. B1 cancel-in-progress=false pour protéger cleanup. Précontrôles syntaxe JS effectués ; typecheck et recettes réelles attendus.
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46831932113 — queued
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46831932176 — queued
- JOBLY B5 — préparation production : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46831932026 — in_progress
- Android J'IA WebView : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46831931967 — in_progress
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46831931987 — in_progress
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46831932110 — completed / success
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46831931939 — in_progress
## Gates non franchies
Pas de migration PROD, fusion main, promotion, déploiement public, paiement ni message réel. Prérequis : qualification patch et intégration E2E, schéma et droits complets, restauration backup, parcours positifs, services externes/quotas, signature Android si retenue, smoke hébergé, autorisation GO LIVE. Les 100 contrôles ne sont pas exécutés intégralement ; registre distingue Q/C/X. La décision d'interdire temporairement pass non prouvé est une mesure de sécurité du candidat, pas une suppression du périmètre. Réconciliation des anciens 24 abonnements et 12 Auth E2E séparée. Ne jamais appliquer en masse les migrations ni effacer des données d'origine inconnue.

---

# JOBLY — MANDAT CTO D'EXÉCUTION GLOBALE B1–B4 — 02/12/2026 07:55 WAT

## Autorisation et périmètre
Mandat utilisateur : exécution globale des recettes existantes B1–B4 et non-régression transversale, correction autonome des échecs constatés par audit contradictoire. Branche fix/jobly-b1-freshness-20261201, SHA 5ddffc66662fe7225c524deee36fa214454d2920. Les cinq campagnes sont déjà déclenchées par la publication de cette révision : reprise de ces exécutions, aucune duplication des jobs actifs. Pas de fusion main, production, activation d'automatisations réelles, appel OAuth/Gmail réel, paiement réel, modification de compte existant ou extension métier. Le mandat concerne les 37 jobs de qualification ci-dessous, pas tous les workflows planifiés/déploiements du dépôt.
## Relevé de qualification vérifié
- B1 : 18/19 verts ; 0 rouges ; 1 en cours.
- B2 : 4/4 verts ; 0 rouges ; 0 en cours.
- B3 : 5/5 verts ; 0 rouges ; 0 en cours.
- B4 : 4/4 verts ; 0 rouges ; 0 en cours.
- Transversal : 5/5 verts ; 0 rouges ; 0 en cours.
Total 36/37 verts, 0 rouges, 1 en cours.
- B1 — matrice intégrée rôles, états, frontières et écrans : in_progress — https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213451/job/143278484242
- Campagne 46828213451 : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213451
- Campagne 46828213445 : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213445
- Campagne 46828213442 : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213442
- Campagne 46828213596 : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213596
- Campagne 46828213506 : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213506
## Règles de fermeture
1. Contrôler la SHA de chaque job, lire les journaux et artefacts des matrices ; B1 cible 383/383, cleanupVerified=true et cleanupIssues vide, multisession réelle avec révocation UI et HTTP401 B/200 A, état serveur et nettoyage ; B2 cible 36/36, B3 43/43, B4 35/35, cleanup vrai pour chaque.
2. Si FAIL : isoler cause, périmètre, comparer modules existants, raisonner par contradiction, corriger exclusivement cause vérifiée, relancer les recettes concernées et vérifier non-régression sur la nouvelle SHA. Ne jamais convertir un BLOCKED en PASS ni assouplir l'assertion.
3. Fermer la qualification de cette campagne uniquement avec 37/37 jobs success sur une même SHA et preuves de matrices, sans échec ni blocage. Documenter résultats, révision, rapports et limites dans Statut.md. Une qualification CI ne certifie pas l'intégralité du CDC ni un déploiement.
4. Les réserves historiques demeurent : 24 abonnements orphelins non attribués individuellement, 12 Auth synthétiques anciens, parcours positifs exhaustifs et intégrations réelles non certifiés. Android natif n'est pas une nouvelle campagne incluse dans ces 37 jobs ; ne pas déclarer une nouvelle qualification Android sans preuve distincte. Aucun nettoyage historique massif ni changement PROD.
## Décision CTO
Ne pas redéclencher les jobs déjà verts ni concurrencer les jobs en cours dans JOBLY-E2E. Les corrections sont autorisées pour les échecs effectivement constatés ; aucune correction anticipée. Ce mandat est enregistré, ne constitue pas un agent d'exécution asynchrone autonome ni une déclaration de vert intégral.

---

# JOBLY — MANDAT CTO AUTONOME B1 : MULTISESSION — 02/12/2026

## Acquis vérifiés
SHA 5a272c10 : B1 18/19, matrice 381/383, **cleanupVerified=true**, cleanupIssues=[], tests nettoyage 3/3. [Journal](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46820984978/job/143254355784), artefact 15575588109. Le rouge nettoyage est levé sur cette campagne ; historique résiduel distinct non purgé. B2 4/4, B3 5/5, B4 4/4, transversal 5/5 ; total 36/37. Deux assertions rouges dépendantes : MULTI_DEVICE_REVOCATION et advanced-report-gate. Diagnostic WAIT_A_DEVICE_UI, API A/B PASS, trois HTTP200, nettoyage multisession PASS.
## Mandat et correction
SHA **5ddffc66662fe7225c524deee36fa214454d2920**, huit fichiers : convergence identité réelle navigateur/localStorage et en-têtes PWA, repli sessionStorage/mémoire stable, helper commun, GET de liste annulables et génération anti-réponse périmée, refresh au focus/reconnexion, révocation sérialisée. La recette seed la clé d'identité réelle, sans en-têtes Chromium concurrents ni réponses simulées. Sélecteurs stables deviceId, vérification des deux états, clic de révocation réel, état révoqué visible, HTTP401 B/200 A et état DB préservés ; nettoyage borné deviceId et session JWT concordante serveur, baseline inchangée. Diagnostics sous-étapes ; trois tests identité intégrés au job existant. Précontrôle syntaxique JS effectué, typecheck et tests CI attendus. Le mécanisme de réécriture des identités/libellés est confirmé par le code ; cause exacte de l'échec intermittent à confirmer par résultat CI. Aucun changement de limite 3, RPC, SQL, schéma, PROD, métier B2/B3/B4. Cible 383/383 et 37/37 ; pas de vert anticipé.
## Relance
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213451 — queued
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213596 — in_progress
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213506 — completed / success
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213442 — queued
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213445 — in_progress
Réserves CDC et anciennes données de test maintenues. [Détail B1](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B1-FINAL-CLOSURE.md).
 
---

# JOBLY — B1 DERNIER ROUGE : NETTOYAGE E2E — 02/12/2026

## Acquis confirmés sur c693b774
- 🟢 B2 4/4 : applicative 36/36, technique 12/12, CV/candidature 18/18, recrutement/droits/Gmail 5/5 ; nettoyage vrai. [Rapport](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46817327091/job/143242132090).
- 🟢 B3 5/5 : applicative 43/43 et nettoyage vrai, technique/Career OS/JIA/écosystème verts.
- 🟢 B4 4/4 : applicative 35/35 et nettoyage vrai, technique/Mobility/Events verts.
- 🟢 CI transversale 5/5 ; 🟢 B1 18/19, seuls cleanup-confirmed LOT00 et cleanupVerified=false dans [matrice 382/383](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46817326979/job/143242131779). Total 36/37 (97,30%). Réserves CDC historiques conservées ; les preuves ne constituent pas une certification exhaustive.

## Cause et correctif B1
Lecture seule du catalogue JOBLY-E2E : Subscription n'a pas de FK vers User ; Payment.subscriptionId ON DELETE SET NULL et Payment.userId ON DELETE CASCADE. Le runner supprimait User avant de vérifier Subscription, empêchant la suppression Auth lorsque le contrôle échouait. 24 abonnements orphelins globaux ; 12 comptes Auth de test B1 (6 Talent et 6 Recruteur, six marqueurs de campagne, métadonnées synthétiques concordantes) sans User lié ; aucun User matrix ni promo B1 résiduel, aucun objet talent-cvs associé aux 12 comptes. Correspondance quantitative avec les fixtures de six campagnes, pas de preuve individuelle de rattachement des 24 abonnements après perte du User.id. Aucune suppression historique effectuée ; pas de nettoyage global à l'aveugle.
SHA **5a272c10f5af46a1f73b4793579a4a6e883fd831** : cinq fichiers, mémorisation exacte des IDs des subscriptions avant insertion, validation ownership, suppression explicite avant User, confirmation d'absence, maintien des contrôles de cascade, diagnostic d'étape sans données privées. Trois tests unitaires du helper ajoutés : isolation/idempotence, refus des lignes inattendues, erreurs ou suppression inefficace. Syntaxe précontrôlée ; qualification réelle attendue. Aucun changement métier ni schéma, aucun paiement, aucune production. B2/B3/B4 préservés historiquement.

## Relance
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46820984997 — queued
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46820985121 — in_progress
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46820985108 — completed / success
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46820984978 — in_progress
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46820984983 — in_progress
Cible B1 19/19 et 383/383 ; réconciliation historique distincte, ne pas déclarer les données anciennes purgées. [Détail B1](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B1-FINAL-CLOSURE.md).

---

# JOBLY — REGISTRE DES VERTS ET REPRISE B2 — 02/12/2026

## VERTS CONFIRMÉS — SHA 389bc35e
- 🟢 B3 5/5 : applicative 43/43, technique 15/15, JIA 53/53, écosystème/partenaire/admin 24/24, Career OS gate G2–G10 PASS. JIA création/persistance/rejeu/historique/isolation ; droits admin ; Career Brain, Career Journey/OS/GPS, Community, Bons Plans, Campus et espace partenaire mobile/desktop (contrôles anonymes) ; commissions isolées ; nettoyage confirmé. [Campagne](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442265/job/143232436068).
- 🟢 B4 4/4 : applicative 35/35, technique, Mobility et Events métier ; identité, sessions, droits, 26 routes Mobility, éligibilité, règles Events et nettoyage dans les recettes exécutées. [Preuve](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442265/job/143232436409).
- 🟢 B1 18/19 : LOT00 socle, connexion publique, identité/Auth navigateur, Afrique, pipeline réel, Deno, abonnements, refund API/SQL, SMS/appairage, Offline PWA Android, UX/PDF/token public, automatisations/échecs. 🔴 Matrice intégrée 381/383, nettoyage non confirmé ; B1 non fermé. [CI](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442141).
- 🟢 Transversal 5/5 : Typecheck et Build, migration JIA, migration Admin/Intelligence, sécurité et registre Afrique.
- 🔴 B2 0/4, applicative 26/32 avec nettoyage confirmé ; 6 assertions rouges, 4 contrats distincts en échec. Les 26 assertions vertes préservées : refus anonymes, Auth Talent, candidatures vides et validation, notifications isolées, interdiction recruteur, autres écrans, nettoyage. [B2 baseline](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442265/job/143232436313).
**Les verts sont des preuves de recettes, non une certification exhaustive du CDC.** Réserves précédentes B1/B3/B4 conservées. Total historique de la campagne précédente : 32/37.

## B2 — bulk correctif engagé
SHA **c693b774c1d4ea7627462f6dd091cff3b5746c1e** : 14 fichiers. Raccordement CV original à la clé serveur canonique, validation des sélections et limites batch existantes, Gmail rôle et plan RECRUITER PREMIUM/PRO sur stockage/utilisation, erreurs 401/403 explicites, éligibilité média Talent par statut/période/promo et limites compte/IP, contrat source-only redirigé vers le fichier réel harvest-core, écrans Gmail/Offres/ATS avec état connexion explicite et contextes isolés, nouvelles assertions négatives API. Contrôle syntaxique runner réussi. Les quotas et tarifs métier existants sont conservés. Les limites anti-abus de recherche sont un choix technique à valider ; propriété des candidatures Gmail sans offre, OAuth/Storage positifs et atomicité de la réservation des lots restent distincts, chiffrement des anciens jetons conservé. Aucune opération réelle Gmail, aucun PROD. Aucun changement métier B1/B3/B4. Cible B2 4/4 et 36/36 assertions attendues, pas de vert anticipé.

## Campagnes
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46817326970 — in_progress
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46817326979 — queued
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46817327091 — queued
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46817326964 — in_progress
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46817326978 — completed / success
[Mandat](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B234-PARALLEL-QUALIFICATION.md). Déclencheurs communs de non-régression automatiques. B3/B4 verts historiquement, qualification de la nouvelle révision attendue.

---

# B3 — QUALIFICATION FINALE 5/5 VERTE — 02/12/2026

SHA 389bc35e0690d53ca1dd2d07eb95bad885ce1a67 : [campagne 46814442265](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442265), B3 5/5 SUCCESS, 0 rouge, 0 jaune. [Matrice applicative](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442265/job/143232436068) **43/43 PASS**, cleanupVerified=true, [artefact 15572911239](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442265/artifacts/15572911239). Les deux assertions UI Partner mobile/desktop sont désormais vertes, après correction du parcours Campus et isolation du contexte navigateur. Technique : 15/15 tests Node et typecheck/gate Career OS ; métier JIA 53/53 ; écosystème/partenaires/admin 24/24 ; Career OS G2–G10 architecture gate PASS. Total comptabilisé 135/135 assertions (chevauchements possibles, gate non chiffré séparément). Parcours authentifiés exhaustifs non certifiés par les contrôles anonymes.
Non-régression même SHA : B4 4/4 et 35/35 applicatives, cleanupVerified=true ; B1 18/19 (381/383, cleanup false) ; B2 0/4 ; CI transversale 5/5. Total 32/37 jobs verts, 5 rouges, 0 en cours sur ces cinq campagnes. Aucun nouveau code, aucune nouvelle recette, aucun PROD. B3 et B4 verts dans le périmètre des recettes exécutées, réserves CDC maintenues. B1/B2 non corrigés durant ce contrôle.

---

# B3 — CORRECTION DES DEUX DERNIERS ROUGES PARTENAIRE — 02/12/2026

## Qualification vérifiée avant correction
SHA d521e7c8 : B3 4/5 jobs verts ; [matrice](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46813393922/job/143228947228) 41/43 PASS (95,35%), 2 FAIL, cleanupVerified=true. [Artefact](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46813393922/artifacts/15572526184). JIA persistance/idempotence/isolation, administration, Career Brain, autres écrans et commissions verts ; technique et trois suites métier vertes. B4 4/4 et 35/35 applicatives sur ce SHA ; acquis historiques conservés. Deux derniers rouges B3 : UI 390 /partner (response navigation absente), UI 1280 /partner (execution failed).
## Audit et correction
Le runner réutilisait un document entre Campus et Partner ; Campus déclenchait router.replace('/login?next=/campus') après résolution asynchrone de session ; /login est absente de l'arbre du dépôt. Course de navigation plausible, à confirmer par CI, défaut de destination confirmé. SHA **389bc35e0690d53ca1dd2d07eb95bad885ce1a67** : Campus état connexion requise et lien / ; Partner chargement stable indépendamment du router, invalidation du contenu privé si API 401 ; chaque route B3 dans un contexte Chromium propre, vérification explicite état anonyme et URL sur Campus/Career Brain/Partner, rechargement Partner mobile/desktop. Aucune assertion supprimée. Contrôle syntaxe du runner réussi. Aucun changement des fonctionnalités métier ou des bulks B1/B2/B4, aucun PROD. Les parcours authentifiés complets restent distincts de la qualification anonyme.
## Relance
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442281 — in_progress
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442265 — queued
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442141 — queued
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442179 — in_progress
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46814442334 — completed / success
Cible B3 5/5 et 43/43. Déclencheurs communs de non-régression automatiques, aucune correction hors B3. Ne pas déclarer les deux assertions vertes avant preuve. [Document détaillé](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B234-PARALLEL-QUALIFICATION.md).

---

# B3 — BULK CORRECTIF EXCLUSIF J'IA, CAREER, ADMIN ET PARTENAIRE — 02/12/2026

## Baseline confirmée
SHA db83e6e2, B3 **4/5 jobs verts**, [applicative](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630241/job/143224991609) 22/29 PASS, 7 FAIL, nettoyage confirmé. B4 4/4 préservé historiquement. Deux contrats B3 (prédiction et revue périodique) également en échec dans la suite partagée security-entitlements.
## Cause et correction publiée
SHA **d521e7c80b25b1a008b116760070a414beaeee7e** : audit lecture seule schéma JOBLY-E2E confirme PartnerExtended absente alors que JiaConversation et JiaConversationMessage sont présentes et service_role SELECT. La résolution de membership JIA ne doit pas échouer pour une relation historique absente (seuls PGRST205/42P01 traités) ; permission/réseau/autres erreurs restent bloquants. ADMIN exige AdminIdentity active correspondante aux deux identités. Test admin corrigé par contradiction : {} attend 400, mode valide non autorisé attend 403. Career Brain et Partner : affichage connexion requise explicite et attente de cet état sur mobile/desktop. Protection proactive JIA : quota avant contexte/LLM, identité interne, consentement, erreur contexte fail-closed. Revue périodique Career Journey : START+, consentement, fréquence, limite journalière atomique partagée et plafond roulant 3 revues/7j sur les deux routes ; le socle existant n'autorise pas de fenêtre RPC de 604800 secondes. Valeurs de limites choisies pour ce correctif, à vérifier au regard du CDC. Recette réelle élargie : deux comptes synthétiques, création/append/retry/historique JIA, isolation cross-account, vérification nettoyage conversation/messages. Aucun LLM réel, compte root modifié, paiement ou déploiement. Syntaxe du runner précontrôlée ; pas de qualification anticipée.
## Campagnes déclenchées
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46813393959 — queued
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46813393922 — queued
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46813393886 — in_progress
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46813393846 — in_progress
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46813393919 — completed / success
Cible B3 5/5 sur le nouveau SHA. Pas de correction métier B1, B2 ou B4 ; déclencheurs partagés automatiques de non-régression. Les preuves des parcours positifs complets des autres lots B3 restent distinctes. [Mandat](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B234-PARALLEL-QUALIFICATION.md).

---

# B4 — CONTRE-QUALIFICATION TECHNIQUE FINALE VERTE — 02/12/2026

SHA db83e6e23a37c1628477b95008d615931047db40, [tentative 2](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630241/attempts/2) terminée : B4 **4/4 SUCCESS**, [job technique 143224927294](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630241/job/143224927294) effectivement rejoué, 29/29 tests, 0 FAIL, 0 SKIP. Les autres jobs B4 de la tentative 2 sont verts avec les preuves conservées de la tentative 1 (timestamps des journaux identiques) : applicative 35/35, cleanupVerified=true, Mobility métier 25/25, Events métier 4/4. Ne pas compter ces trois résultats comme de nouvelles exécutions indépendantes. 93/93 assertions dans les suites, avec chevauchements. Aucun changement code ni PROD. La conclusion globale du workflow partagé reste failure du fait de B2/B3, non de B4. Réserves de certification CDC inchangées : parcours transactionnels positifs, confidentialité média, Pass/PAID. Aucun nouveau chantier lancé.

---

# B4 — QUALIFICATION 4/4 VERTE ET CONTRE-RECETTE TECHNIQUE — 02/12/2026

SHA db83e6e23a37c1628477b95008d615931047db40 : [campagne 46811630241 tentative 1](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630241/attempts/1) B4 4/4 SUCCESS. Applicative API/Chromium 35/35, cleanupVerified=true ; [artefact](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630241/artifacts/15571637664). Technique typecheck + 29/29 tests, Mobility métier 25/25, Events métier 4/4 ; aucun échec ni test ignoré dans ces suites. Les deux refus erronés 401 sont résolus sur les recettes exécutées. Le total des suites technique et métier comprend des tests répétés.
Sur ordre utilisateur, relance ciblée du job technique 143223024097 confirmée, [tentative 2](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630241/attempts/2), nouveau [job technique 143224927294](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630241/job/143224927294) en cours au relevé. Job Events également visible en succès tentative 2. Aucun nouveau code ni nouvelle recette ajoutés ; périmètre technique existant rejoué sur le même SHA. Pas de modification B1–B3 ni PROD.
Réserves de certification exhaustive maintenues : parcours transactionnels positifs Mobility/Events, confidentialité média et cohérence Pass/PAID. Le 100% des jobs exécutés ne vaut pas 100% du CDC.

---

# B4 — CORRECTION EXCLUSIVE MOBILITY / EVENTS — 02/12/2026

## Preuves et cause racine
SHA 6ec124d2 : B4 **3/4 jobs verts**, métier Mobility et Events + technique verts ; applicative **22/24**, cleanupVerified=true. Deux rouges : GET dossier sans identifiant 401 au lieu de 400 et dossier inconnu 401 au lieu de 404, malgré Auth réelle. [Journal](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46757549844/job/143037139563).
Cause commune : helper Mobility legacy interprète mal le préfixe Bearer (double échappement regex), utilise seulement SERVICE_ROLE_KEY malgré le SECRET_KEY E2E et n'applique pas les sessions/appareils canoniques. Contradictions supplémentaires du gate : TRIALING au lieu de TRIAL, période nulle admise, absence de filtre produit et dernier abonnement pending susceptible de masquer un droit valide.

## Correctif publié
SHA **db83e6e23a37c1628477b95008d615931047db40** : 26 routes Mobility raccordées à l'adapter B4, réutilisation getAuthUser/adminClient/ensureUser, getActivePlanCode TALENT, plans START/PREMIUM/PRO inchangés. Aucun changement des consommateurs legacy hors B4 ni des helpers canoniques. Recette de gate runtime avec doubles, inventaire exhaustif des routes raccordées, +11 assertions API négatives/positives bornées B4 (droits, rôles, dossiers, prestataire, programmes et refus Events). Contrôle syntaxe avant publication. Aucun paiement ou décaissement réel. Aucun changement métier Events ni B1–B3. Réserves du CDC non encore qualifiées (parcours transactionnels complets, confidentialité médias, cohérence du pass et de l'état PAID) non certifiées. [Mandat](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B234-PARALLEL-QUALIFICATION.md).

## Relance et périmètre
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630162 — in_progress
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630239 — queued
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630266 — in_progress
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630241 — in_progress
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46811630191 — completed / success
Le workflow partagé déclenche automatiquement des campagnes transversales sur push ; celles-ci ne signifient pas des corrections B1–B3. Cible B4 4/4, preuves attendues ; pas de vert anticipé. B1–B3 restent dans leur état précédent, aucune intervention PROD.

---

# BULKS B1–B4 — QUALIFICATION SIMULTANÉE AUTORISÉE — 01/12/2026

Décision utilisateur : lever le verrou séquentiel et lancer simultanément B2, B3 et B4 dans leurs recettes applicatives, techniques et métier. B1 reste ouvert : SHA a69d3501, 25/27 jobs, 382/383 assertions, cleanup non confirmé [matrice](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46731252990/job/142942900512) ; Android instrumentation bloquée par Maven HTTP 429 [journal](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46731252907/job/142942897835).
Nouveau SHA **6ec124d2ad3486944d8ed46e9255549682f40c7c** : workflow B234 parallèle, 13 jobs indépendants (3 techniques, 7 métier, 3 applicatifs), fail-fast false. B2 LOT02/04/05/16, B3 LOT06/07/12/13/14, B4 LOT10/11 selon catalogue maître. Recettes de contrats existantes et calculs métier, typecheck, API réelle avec comptes synthétiques distincts, Chromium mobile/desktop anonyme. Périmètre positif complet non certifié : voir réserves par lot dans [mandat B234](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B234-PARALLEL-QUALIFICATION.md). Aucun paiement, envoi, fournisseur réel ou PROD ; aucun élargissement fonctionnel.
## Campagnes
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46757549692 — queued
- Android J'IA WebView : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46757549630 — in_progress
- JOBLY B2 B3 B4 — qualification simultanée : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46757549844 — in_progress
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46757549686 — in_progress
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46757549741 — in_progress
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46757549738 — in_progress
B1, B2, B3, B4 ouverts en qualification. Ne déclarer aucun PASS avant preuve du SHA.

---

# BULK B1 — MANDAT CTO DE VERROUILLAGE ET QUALIFICATION EN BULK — 01/12/2026

## État vérifié
- Révision ead2df56 : 19/19 jobs verts, 361/361 assertions, cleanup confirmé, pipeline 7/7.
- Révision 744d495f : 18/19 jobs verts ; [seul rouge](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46729684262/job/142937288539) = SyntaxError Identifier 'talent' has already been declared. La matrice n'a pas démarré. Aucun échec métier démontré par cette campagne ; aucun PASS matrice à lui attribuer.
## Correction et verrou
Révision **a69d3501880ba785da8dd81a9f45c5342ddc81e3** : bloc lexical du LOT08 sans suppression d'assertion, précontrôle syntaxe du corps du module réussi, node --check CI avant build. Vérifications parallèles de frontière des handlers Admin/appairage, refund API, cron et PDF avec doubles, gate SQL token réel sur base jetable ; Android build/instrumentation existant relancé. Droits et promotions intégrés dans matrice E2E. Aucun changement de fonctionnalités métier dans cette passe.
Mandat CTO figé : [B1-CLOSURE-GATE.md](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B1-CLOSURE-GATE.md). Pas de nouvelle exigence, pas de nouveau lot, pas de B2 ni PROD. Preuves de frontière distinctes des parcours intégrés et des réserves matérielles. Les réserves intégrées (Admin/SMS, renouvellement, RPC refund, PWA réseau, PDF complet, reprise persistante) demeurent explicitement ouvertes tant que non prouvées.
## Campagnes
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46731252880 — in_progress
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46731252990 — queued
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46731252815 — completed / success
- Android J'IA WebView : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46731252907 — in_progress
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46731252855 — in_progress
Objectif 27 jobs attendus si tous les déclencheurs démarrent. Ne pas attribuer de vert avant preuve effective sur ce SHA.

---

# BULK B1 — QUALIFICATION VERTE 19/19 ET POURSUITE DES DROITS LOT-08 — 01/12/2026

## Preuves définitivement vérifiées
SHA ead2df562b438704d441e232a5a32f8602965394 : **19/19 jobs SUCCESS, 361/361 PASS, 0 FAIL, 0 BLOCKED, cleanupVerified=true**. [Matrice](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640950/job/142926353914), [artefact](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640950/artifacts/15530442989). [Pipeline 7/7](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640950/job/142926353743), [refund SQL isolé](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640950/job/142926354108). Dernier rouge résolu. Aucun échec à corriger sur ce SHA.
## Poursuite strictement CDC
Audit de LOT-08 : schéma PostgreSQL PromoCode historique en lowercase confirmé par le RPC et la route de consommation ; administration utilisait des colonnes camelCase. SHA **744d495f8636ac0b2c3ee442cec36d812d32b11c** : écritures lowercase et aliases de projection camelCase, contrat UI et accès root inchangés, recette de contrat et matrice réelle élargie sur fixtures isolées : essais actif/expiré, droits actifs/pending, blocage annulation pending, annulation, expiration, promotion positive, scope, quota et révocation. Nettoyage renforcé Subscription et promotion propre au run. Transitions injectées pour préparer les états : aucune preuve de règlement réel ni renouvellement intégral revendiquée. Aucun changement PROD ni compte marchand réel.
## Relance
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46729684208 — completed / success
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46729684262 — in_progress
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46729684393 — in_progress
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46729684119 — in_progress
Réserves : qualification Admin positif isolé, appairage/ingestion SMS, intégration RPC refund, renouvellement, PWA/synchronisation, PDF positif/expiration et reprise automatisations. B2 non engagé ; les preuves du SHA précédent restent historiques jusqu'à qualification du candidat. [Document détaillé](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B1-FINAL-CLOSURE.md).

---

# BULK B1 — CONTRE-AUDIT CTO DU DERNIER ROUGE — 01/12/2026

- Branche corrective : fix/jobly-b1-freshness-20261201 ; SHA qualifié en cours de contrôle : ead2df562b438704d441e232a5a32f8602965394.
- Contre-audit du journal 142915960844, du diff et des fichiers app/api/profile/route.ts, lib/server-auth.ts, e2e/b1-interaction-matrix.mjs : le GET/PUT profil détermine User.id à partir du jeton vérifié, pas du paramètre userId ; la collision de marqueurs entre deux comptes TALENT explique le dernier rouge. Le correctif déjà poussé distingue 4 identités, initialise les marqueurs avant les 12 lectures croisées et contrôle le contenu exact du compte appelant. Trois paiements de test existants seulement ; aucune suppression d'un contrôle d'accès. Aucune seconde modification code ni relance concurrente injustifiée.
- Relevé GitHub Actions du 01/12 : **18/19 SUCCESS, 0 non-success terminés, 1 actifs** sur les quatre workflows de la même révision. Actif : B1 — matrice intégrée rôles, états, frontières et écrans (job 142926353914). Matrice finale non certifiée ; le rapport doit confirmer le nombre d'assertions, les échecs, les blocages et cleanupVerified.
- [Qualification B1](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640950), [Build](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640518), [Registre](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640417), [Sécurité](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640506).
- Les réserves CDC distinctes de la matrice (Admin positif isolé, appairage/ingestion SMS, cycle droits et intégration RPC remboursement, parcours PWA/synchronisation, PDF valide/expiré, reprise automatisations) demeurent à qualifier. B2 non engagé. Aucun changement PROD, aucune extension métier. Le document historique est conservé.

---

# BULK B1 — 361/362 ET CORRECTION DE COLLISION DES MARQUEURS PROFIL — 01/12/2026

## Preuves vérifiées
- SHA a1bbc00655bdf7252f21db355129de83714d2872 : 18/18 jobs verts, 329/329 matrice et pipeline 7/7, cleanup confirmé.
- SHA 37f690574d8e173dd1f0e3e62654e04bb602949b : **18/19 jobs SUCCESS, 1 FAIL, 0 actif ; 361/362 PASS, 0 BLOCKED, cleanupVerified=true**. [Matrice](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46723766533/job/142915960844), [artefact](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46723766533/artifacts/15529737543). Remboursement atomique SQL isolé, build, Auth, pipeline, module offline Chromium et FR/EN, refus token PDF invalide : preuves acquises dans leurs périmètres. Migration remboursement non appliquée à la base E2E partagée ni PROD.
## Cause et correction
Seul échec TALENT-profile-isolation-TALENT, HTTP 200. Deux comptes TALENT distincts (principal et onboarding) partageaient le marqueur run+rôle. Vérification du handler profil et server-auth : identité issue du jeton vérifié, lookup User par authUserId, requêtes profil par User.id. Collision certaine de l'oracle ; pas de fuite démontrée. Le runner testait aussi un remboursement avec un ID absent pour le compte onboarding. Nouveau SHA **ead2df562b438704d441e232a5a32f8602965394** : quatre identités et marqueurs distincts contrôlés, quatre écritures avant lectures, douze paires orientées, vérification exacte de l'identifiant et du marqueur du compte appelant, exclusion du marqueur cible ; trois vrais paiements seulement. Aucun code métier modifié ni contrôle de sécurité retiré.
## Relance
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640950 — in_progress
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640417 — completed / success
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640518 — in_progress
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640506 — completed / success
La campagne doit atteindre 19/19 ; le résultat de la matrice reste à vérifier. Les réserves CDC distinctes (Admin positif, appairage et ingestion SMS positive, cycle droits complet, intégration RPC remboursement, parcours PWA et synchronisation, lien PDF valide/expiré, reprise automatisations) restent ouvertes. B2 non engagé. Aucune écriture PROD. [Détail fermeture](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/B1-FINAL-CLOSURE.md).

---

# BULK B1 — MATRICE 329/329 VERTE ET CORRECTION TYPAGE DU RUNNER DENO — 01/12/2026

## Preuves acquises
SHA 4136a12b7362f06a2ec0bc3dce1876a40b3cd779 : **17/18 jobs SUCCESS, 1 FAIL, 0 actif**. [Matrice 142861864730](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46708689606/job/142861864730) : **329/329 PASS, 0 FAIL, 0 BLOCKED, cleanupVerified=true**, rapport UTC 18:05:11, [artefact 15522610713](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46708689606/artifacts/15522610713), SHA256 bcccb53ab0e6159fac5b1a048b667e4a86568c1e355eaad6a5567beed1649b3e. 19 scénarios supplémentaires validés (onboarding, restauration CV, fraîcheur offline). Build Next.js et navigateur public verts ; les 3 erreurs communes de compilation de la campagne précédente sont levées. Pipeline métier avait PASS 7/7 au SHA 9c141af0 ; preuve historique distincte.
## Cause et périmètre
Dernier job rouge 142861864125 : deno check du runner e2e/b1-harvest-residual.ts, **27 erreurs**, toutes dans le runner : TS2339 GenericStringError sur projections dynamiques Supabase, TS18048 sur résultats find possiblement undefined. Aucun échec runtime du moteur métier démontré. Cause transversale = contrat de typage à la frontière PostgREST et assertion qui ne restreint pas le type. 
Commit **a1bbc00655bdf7252f21db355129de83714d2872** : seul runner corrigé. Décodage des projections en types explicites avec validation réelle (objets, identifiants, URL, pays, date nullable, booléens, contenu normalisé, confidence), assertion TypeScript asserts, read générique typé par décodeur. Aucune conversion aveugle des résultats, aucun any ajouté, aucune désactivation du contrôle Deno, mêmes six sondes métier + contrôle cleanup. Renforcement cleanup : clé de run unique vérifiée et préflight des 3 tables vide avant toute écriture, contrôle URL de propriété dans les 3 tables avant suppression. Aucun code métier ni données PROD modifiés.
## Relance
- Jobly Security Core — isolated migration tests: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46711194348 — in_progress, à vérifier
- Jobly CI — Typecheck & Build: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46711194273 — in_progress, à vérifier
- JOBLY B1 — qualification parallèle: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46711194028 — in_progress, à vérifier
- Verify Africa source registry: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46711194282 — completed, success
Objectif 18/18 au nouveau SHA, à confirmer par les résultats effectifs. Les réserves CDC non couvertes (cycle complet des droits, appairage/ingestion SMS, navigateur offline, FR/EN et Admin positif) restent distinctes ; B2 non engagé. Ne pas additionner les résultats de SHAs différents.

---

# BULK B1 — PIPELINE AFRIQUE VERT ET CORRECTION FRONTIÈRE DENO/NEXT — 01/12/2026

## Résultat réellement vérifié
Révision 9c141af016cfc50b34430cc572860f609caa70b0 : **15/18 jobs verts, 3 FAIL, 0 actif**. Pipeline réel E2E 142859521873 : **7/7 PASS, cleanupVerified=true**. Ingestion positive/négative, déduplication capture, processeur limité à sourceKey, date réelle/estimée et source-only, absence de replay, conservation des identités Job au rejeu et nettoyage. [Preuve](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46707978716/job/142859521873), [artefact](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46707978716/artifacts/15520176367). Les huit lots ciblés, Deno contrats, socle préflight, migrations isolées et registre verts. Les 310/310 du SHA précédent restent acquis, sans addition entre campagnes.

## Cause transversale des trois rouges et correction
Logs jobs 142859521522, 142859521942, 142859302070 : les trois échecs interviennent avant recettes navigateur, à TypeScript/build. TS2307 npm:@supabase/supabase-js@2, TS2304 Deno, TS5097 imports .ts, erreurs dérivées du runner e2e/b1-harvest-residual.ts inclus par **/*.ts dans tsconfig Next. Le runner importe également les deux noyaux Edge et entraîne leur compilation sous Node malgré l'exclusion Supabase. Or Deno a exécuté le pipeline avec succès. Cause = frontière des environnements de compilation, non erreur de fonctionnalité Auth, navigateur, pipeline ou paiement. 
Commit **4136a12b7362f06a2ec0bc3dce1876a40b3cd779** : exclusion ciblée du seul runner Deno dans tsconfig Next, ajout explicite de ce runner au deno check existant des deux entrypoints. Les deux compilations restent obligatoires. Pas de désactivation de TypeScript, pas de suppression de recette, pas de changement PROD. 

## Relance
- Jobly Security Core — isolated migration tests: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46708689339 — in_progress, à vérifier
- Jobly CI — Typecheck & Build: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46708689436 — in_progress, à vérifier
- Verify Africa source registry: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46708689618 — in_progress, à vérifier
- JOBLY B1 — qualification parallèle: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46708689606 — in_progress, à vérifier
La preuve 7/7 pipeline est acquise pour le SHA testé ; attendre le résultat du nouveau SHA. Onboarding/CV/offline élargis n'ont pas encore été exécutés sur la campagne précédente. Autres réserves du B1 (cycle droits, appairage SMS intégré, offline navigateur, UX FR/EN, Admin positif, Edge réellement déployées) non certifiées. B2 reste fermé selon condition de passage. Aucun changement en production.

---

# BULK B1 — BLOC RÉSIDUEL CEO/CTO, CORRECTIONS ET PREUVES INTERNES — 01/12/2026

Instruction : traiter les critères internes manquants avant B2, conserver 310/310 et 17/17 acquis au SHA 363faaae, aucune mise en service externe ni écriture PROD.
## Audit et corrections
Commit 9266097c26c0e4b68881faab9ddd3aa764395ef0, 11 fichiers. 
- LOT-03/18 : le processeur conservait capture.publishedAt comme date source même quand publicationDateEstimated=true. Contradiction avec expiration 30j et vérité source. La date réelle est désormais null pour estimation dans Job, contenu normalisé et confidence. Extraction des noyaux métier ingest/process dans harvest-core.ts, wrappers OIDC et limites conservés ; pas de contournement HTTP. Recette réelle isolée sourceKey UUID (aucune collecte externe) : ingestion valide/ancienne/expirée/future, replay, traitement, cohérence base, source-only, date estimée, identité au rejeu et nettoyage ciblé. Ne pas assimiler à déploiement des Edge, ni à preuve du pipeline IA/crawl/GUI intégral.
- LOT-15 : le snapshot offrait les Job.isActive sans contrôle de fraîcheur. Alignement sur le résolveur partagé (source, première capture, date création, échéance), lookup des premières captures par batches paginés, maximum 100 résultats parmi 500 candidats récents. Vérification d'exclusion offres future/expirée/inactive sur les trois rôles. Restauration CV : signature PDF, namespace auth.uid correspondant aux politiques Storage, compensation si mise à jour User échoue ; tests aller-retour et isolation réelle, refus faux PDF. Les PDF synthétiques ne certifient pas la validité documentaire complète ni une sauvegarde navigateur chiffrée. Aucun fichier réel touché.
- LOT-09 : le fallback UNIQUE_ORDER pouvait finaliser une commande unique sans payeur ni référence client vérifiée. Refus explicite PAYER_OR_REFERENCE_REQUIRED, maintien du matching exact de référence et du matching payeur vérifié, test contradictoire. LOT-09 ciblé SUCCESS au SHA 9266097c ; moteur SQL historique 46/46 acquis, pas de vrai SMS/encaissement.
- LOT-01 : nouvel utilisateur Auth uniquement, route réelle complete-signup ; consentement, email incohérent, username déjà pris, absence de User après refus, création, répétition, unicité User/Profile et nettoyage par identité. Tests OTP/OAuth existants restent simulations. Ce n'est pas une inscription fournisseur réelle.
## Exécution
Campagne initiale 9266097c : [B1 46707733870](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46707733870), [CI 46707734844](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46707734844), [sécurité 46707734260](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46707734260), [registre 46707734255](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46707734255). Premier relevé 9 SUCCESS, 1 FAIL, 8 actifs sur 18 jobs. Le job pipeline 142858440011 a échoué **avant toute exécution métier**, Deno 2 détecte package.json mais node_modules non installé. Correction CI 9c141af016cfc50b34430cc572860f609caa70b0 : --node-modules-dir=none pour check et run, vérification TypeScript maintenue. Nouvelle campagne :
- Jobly Security Core — isolated migration tests: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46707978007 — in_progress, résultat à vérifier
- Jobly CI — Typecheck & Build: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46707978191 — in_progress, résultat à vérifier
- Verify Africa source registry: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46707978215 — completed, success
- JOBLY B1 — qualification parallèle: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46707978716 — queued, résultat à vérifier
**Pas de nouveau PASS intégré présumé.** Les 310/310 précédents restent preuves historiques. Restent qualification intégrée du pipeline, onboarding/CV/offline, tests d'appairage/ingestion SMS sans appel réel IA, droits promo/renewal/refund, navigateur offline et langues, contrôle Admin positif, automatisations et rollback des migrations concernées ; confirmer le CDC et isoler les dépendances de mise en service. B2 non engagé jusqu'à preuve des critères réalisables. Ne pas relancer aveuglément ou masquer les erreurs. Aucun changement en production.

---

# BULK B1 — QUALIFICATION CI INTÉGRALEMENT VERTE ET PORTE DE PASSAGE B2 — 01/12/2026

## Preuves finales vérifiées
SHA candidat **363faaae1fb1508346862f0ec48eb540ed2548b1**, branche fix/jobly-b1-freshness-20261201. **17/17 jobs SUCCESS, 0 FAIL, 0 en cours**, sur les quatre workflows suivants :
- [B1 qualification 46665337046](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46665337046) : 12/12 (huit lots ciblés, préflight E2E, Deno, Auth/Chromium, matrice intégrée).
- [CI 46665336922](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46665336922) : 3/3 (typecheck/build, migrations J'IA et Admin 360 isolées).
- [Sécurité 46665337010](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46665337010) : 1/1.
- [Registre Afrique 46665337000](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46665337000) : 1/1.
- [Matrice 142705609609](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46665337046/job/142705609609) : **310/310 PASS, 0 FAIL, 0 BLOCKED, cleanupVerified=true** ; rapport final du 01/12/2026 à 14:21:40 UTC. [Artefact 15499010279](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46665337046/artifacts/15499010279), SHA256 ZIP fde1de2707adc361c9e2d875fe3e1223eee542a71fd407d2165531a349493242.
- Dernier défaut levé : multiDeviceDiagnostic PASS, API 200, GET UI 200 ; 7/7 assertions réelles (préflight places libres, A/B API, A/B visibles, clic UI révocation B HTTP 200, B refusée 401, A maintenue 200, état serveur confirmé), cleanup PASS. Pas de contournement. Les trois marchés local/international des rôles sont vérifiés par 6 sondes exactes (CM local/SN international), cas expiré/futur/inactif/source-only validés. Les 310 assertions remplacent les précédents décomptes 308/310 et 291/294.
- Historique conservé : 46/46 SQL billing/SMS et commissions, 4/4 offline SQL, 6/6 session SQL, 7/7 anti-abus SQL (rollback). Android 3/3 sur f113ab61, ne pas additionner à la CI du SHA courant. Aucune fusion, publication, configuration ni écriture PROD.

## Porte de clôture CDC — décision conditionnelle du porteur
Le porteur demande de passer au B2 **si le vert intégral du B1 est atteint**. Vérification contre le catalogue maître [19 lots](https://github.com/kenzimayaka-glitch/Jobly/blob/371d547a36e5e4954e386cb59222043c8c2a0b0b/docs/e2e/MASTER-RECETTES-FONCTIONNELLES.md) (LOT-00/01/03/08/09/15/17/18), et la [continuité historique E2E](https://github.com/kenzimayaka-glitch/Jobly/blob/371d547a36e5e4954e386cb59222043c8c2a0b0b/docs/e2e/CONTINUITE-RECETTE-E2E.md).
- LOT-00 : historique §§93.15–93.19 PASS/CLOS pour le socle, nouvelle qualification RLS/Storage et CI vertes ; préserver ces acquis. Ne pas prétendre avoir rejoué tous les rollbacks de migrations sur le dernier SHA.
- LOT-01 : portes historiques Auth 12/12, API 40/40, UI authentifiée 29/29 (§128) et UI publique 14/14 ; nouvelle Auth avancée (OTP/OAuth/récupération simulés, multi-appareils réel) PASS. Le dernier défaut historique multi-appareils est résolu. Garder distinction SHA/historique et critères additionnels d'onboarding/inscription/consentements, accès Admin positif et fixtures historiques non vérifiés intégralement sur candidat.
- LOT-03 : recherche/flux/détail/fraîcheur/registre/Deno verts. Reste preuve intégrée capture → traitement → normalisation → dédoublonnage → offre/quarantaine sur données propres au run ; le donneur e2e/africa-bulk-recipe.ts importe ingestHarvestItems et runHarvestProcessorBatch, absents comme exports du candidat (handlers Deno.serve). Ne pas le copier aveuglément ni déclencher un traitement de file globale. Adapter le runner au périmètre sourceKey et cible E2E seulement, sans crawl réel.
- LOT-08/09 : moteur transactionnel, commissions, refus API externe, propriété, SMS et règles d'activation qualifiés dans leur périmètre. Reste cycle de droits complet (essai/promo/renouvellement/expiration/remboursement) et pairing/ingest synthétique bout en bout ; configuration marchand réelle, SMS physique et opérateur hors mise en service à cette étape. La prescription SMS exclusif remplace iClan pour abonnements ; ne pas réintroduire l'API.
- LOT-15 : snapshot API, opérations sûres/rejeu/isolement/backup structuré/restauration, Storage et sessions verts. Reste restauration CV fichier via /api/account/backup/files/cv, chiffrement/lecture offline navigateur réelle, reprise réseau et changement de compte, extension/natif selon CDC.
- LOT-17 : 16 configurations responsive, clavier, pages publiques, comptes réels, récupération verte ; reste exhaustivité FR/EN, accessibilité et token PDF public/expiration.
- LOT-18 : guards cron, Deno et sécurité verts ; reste reprise/idempotence pipeline, traitements positifs isolés et versions Edge E2E ; aucun scheduler réel ou webhook PROD.

**Décision : VERT intégral de la campagne B1 (17/17, 310/310), pas de vert intégral démontré du CDC B1. B2 NON ENGAGÉ à ce checkpoint, la condition explicite de passage n'est pas encore satisfaite.** Priorité : compléter les preuves internes manquantes en un seul bloc de qualification résiduelle, sans refaire les 310 scénarios hors non-régression pertinente, sans imposer une configuration externe ni élargir le CDC. Réserver les dépendances de mise en service au registre release et les distinguer des tests encore réalisables. Après preuve, B2 = LOT-02/04/05/16 (Talent, CV, candidatures, Recruteur, notifications), avec contrôle P0 propriété Gmail avant toute recette exposant cette route. Aucune construction B2, B3, B4 ni déploiement autorisé ici.

---

# BULK B1 — STABILISATION DE LA RECETTE NAVIGATEUR MULTI-APPAREILS — 01/12/2026

Révision e6f8350805d274f4942fe8cb38aecbabf0bd37da : 16/17 jobs verts, matrice **308/310 PASS (99,35 %), 2 FAIL, 0 BLOCKED, cleanupVerified true**. [Rapport intégral](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46659985786/artifacts/15495800484). Les 3 échecs Mission Afrique sont levés : 6 résultats exacts local/international pour les trois rôles, dates et source-only validés. Le nombre réel de scénarios est 310, et non l'estimation 307. Acquis préservés.
## Audit par contradiction
Artefact ZIP 15495800484 inspecté : lot1-auth-advanced-smoke.json, MULTI_DEVICE_REVOCATION FAIL à READ_A_DEVICE_LIST, message « Relecture des appareils depuis A impossible. ». DEVICE_PREFLIGHT_TWO_FREE_SLOTS PASS, baselineActiveDevices=1, cleanup PASS (2 lignes propres au run, 0 actives après nettoyage), preexistingDeviceRowsUnchanged=true, pageErrors=[] ; le contrôle de révocation API sur chacun des 3 rôles est PASS dans la matrice. Les comptes, la création de A/B, le moteur de session et les contrôles de nettoyage ne sont donc pas les premiers suspects. Le runner historique attendait une réponse GET navigateur en concurrence avec un rechargement et lisait son corps ; ce couplage peut capter une réponse d'une page en cours de destruction. Le rapport antérieur ne conserve ni statut HTTP ni cause d'échec de lecture du corps : hypothèse de course plausible, non démontrée définitivement. Pas de modification du code métier sur cette seule base.
## Correction
Commit 363faaae1fb1508346862f0ec48eb540ed2548b1 : e2e/auth-advanced-browser-smoke.mjs et e2e/b1-interaction-matrix.mjs uniquement. Relecture API réelle authentifiée par session A (A courant et B actif distinct), puis reload navigateur et attente explicite des deux lignes visibles et du bouton Déconnecter utilisable. Le clic UI réel, DELETE ciblé B, rejet 401 de B, maintien 200 de A, preuve DB et nettoyage sont conservés. Service workers bloqués pour cette recette navigateur isolée (pas une validation PWA). Diagnostics expurgés du statut API, statuts GET UI, étape, assertions et nettoyage désormais dans les logs ; pas de token/identifiant/password. Aucun faux PASS, aucun retry aveugle. Si échec persistant, distinguer API, hydratation/UI, clic/révocation et preuve serveur. 
## Relance réelle
- Jobly Security Core — isolated migration tests: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46665337010 ; in_progress, résultat à confirmer
- Verify Africa source registry: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46665337000 ; completed, success
- Jobly CI — Typecheck & Build: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46665336922 ; in_progress, résultat à confirmer
- JOBLY B1 — qualification parallèle: https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46665337046 ; in_progress, résultat à confirmer
Objectif 310/310 sur matrice et 17/17 jobs, preuves réelles obligatoires. B1 complet au sens CDC non certifié sur seul taux CI, réserves précédentes maintenues. Aucun changement PROD, déploiement, compte historique ou BULK B2–B4.

---

# BULK B1 — CONTRADICTION MARCHÉ LOCAL / AFRIQUE ET REJEU — 01/12/2026

Révision 809334175146c78f2d6695f62824b604ba5cc30a : 16/17 jobs SUCCESS, matrice 142679852171 terminée, **291 PASS / 294 exécutés (98,98 %), 3 FAIL, 0 BLOCKED, cleanupVerified true**. [Rapport GitHub](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46658078493/job/142679852171). Les 30 erreurs 503, le défaut récupération et les 3 détails précédemment bloqués sont verts ; stockage privé (own/cross/anonymous), sessions/révocation, Auth avancée, offline et droits sont verts dans le périmètre de la matrice. OTP/OAuth/récupération externe simulés, pas une certification fournisseur réelle. Acquis conservés.
## Audit contradictoire
Les trois derniers rouges sont les assertions jobs-synthetic-search (TALENT/RECRUITER/PARTNER), HTTP 200. Chaîne inspectée : provisioning User/Profile country CM, fixture Job countryCode CM, recherche scope africa, filtrage du marché avant normalisation/titre, contrôles de fraîcheur, droit FREE et réponse paginée. Le code app/api/jobs/route.ts stipule explicitement que le marché Afrique exclut le pays de résidence. Donc la recette demandait à tort la présence d'une offre locale CM dans le flux international d'un compte CM. Les détails source-only, autorisations et contrôles HTTP étaient déjà verts. Ce défaut est dans l'oracle de recette, pas dans le filtre métier. Ne pas ouvrir le marché Afrique aux offres locales pour obtenir un faux vert.
## Correction et périmètre
Commit e6f8350805d274f4942fe8cb38aecbabf0bd37da, uniquement e2e/b1-interaction-matrix.mjs. Cinq fixtures distinctes partageant un marqueur de recherche : locale CM valide, internationale SN valide, SN échéance dépassée, SN publication future, SN inactive. Contrôle persistance des 5 fixtures, recherche exacte avec un seul résultat attendu pour chacun des deux marchés, refus réciproque, exclusion des trois négatifs, absence de candidature directe, contrôle de tous les résultats paginés (CM exclusivement en local, CM interdit en Afrique), détail local/international, archive expirée non candidatable, futur/inactif 404. Nettoyage par identifiant et URL de run. 12 requêtes feed par acteur maximum, quotas préservés. Trois rôles, tests existants conservés. Aucun code métier changé ni assertion de sécurité affaiblie. Matrice prévue 307 scénarios si tous exécutés, à confirmer sur rapport réel. 
## Relance
- Jobly CI — Typecheck & Build : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46659985939 ; in_progress, résultat à confirmer
- Jobly Security Core — isolated migration tests : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46659985631 ; in_progress, résultat à confirmer
- JOBLY B1 — qualification parallèle : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46659985786 ; in_progress, résultat à confirmer
- Verify Africa source registry : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46659985570 ; completed, success
Aucun déploiement, aucune modification PROD, B2–B4 non engagés. Le vert intégral de cette campagne reste conditionné au résultat CI et au nettoyage. Les réserves E2E non couvertes des précédents checkpoints restent ouvertes ; ne pas assimiler 100 % des jobs à 100 % du CDC.

---

# BULK B1 — CORRECTION GROUPÉE DES CONTRADICTIONS ET QUALIFICATION ÉLARGIE — 01/12/2026

Mandat : accélérer la fermeture B1 sans intervention répétitive du porteur, lancer simultanément le réalisable à cette étape, conserver les verts, pas d'ouverture B2–B4, pas de production.
## Résultats de la matrice précédente
HEAD b62143ed15d8502f411c8f551f13f5413b8a46df : 16/17 jobs verts, seul job matrice 142670806226 rouge. **249 scénarios : 215 PASS, 31 FAIL, 3 BLOCKED**, nettoyage confirmé. 30 échecs HTTP 503 dans LOT-03 (10 par rôle Talent/Recruteur/Partenaire), 3 détails bloqués faute de flux, 1 échec interface récupération. Tous les autres scénarios de la matrice ont réussi (notamment paiements propres/tiers, 72 refus fournisseurs non-SMS, souscriptions et droits, synchronisation/rejeu/backup et restauration synthétique, 16 contextes responsive). Vérification SQL après run : 0 compte Auth temporaire matrice, 0 User temporaire matrice, 0 paiement, 0 configuration marchande. Acquis conservés.
## Causes et correction atomique
- Anti-abus : lib/server-security.ts utilisait JOBLY_RATE_LIMIT_SECRET ou SUPABASE_SERVICE_ROLE_KEY uniquement, alors que workflow E2E injecte SUPABASE_SECRET_KEY. Contradiction explique le 503 transversal avant tout traitement des offres. Compatibilité clé moderne ajoutée en dernier fallback, priorité secret dédié conservée ; refus fail-closed et quotas inchangés. Test de régression du mécanisme ajouté dans la suite sécurité existante. RPC réel consume_jobly_rate_limit présent dans JOBLY-E2E. Probe SQL rollback-only **7/7 PASS** : 2 demandes admises, 3e refusée, isolation clé, paramètres invalides, droits RPC service-only, absence de lignes résiduelles. Confirme moteur SQL, pas encore le rejeu HTTP.
- Récupération : ancien contrôle de texte générique pouvait mesurer Suspense avant hydratation ; cause de l'échec UI à confirmer au rejeu. Correction UX : message annoncé via role=status/aria-live, retour connexion quand lien invalide, ready=false en cas d'erreur. Nouvelle assertion explicite attend le rendu hydraté, vérifie refus de lien manquant/expiré, aucun formulaire de changement, retour connexion ; verification OTP interceptée, aucun envoi réel.
- Rejeu catalogue : offre synthétique source-only avec identifiant unique, recherche négative distincte, vérification recherche/détail et disponibilité. Suppression ciblée et preuve d'absence ; aucune collecte externe. Ne pas confondre avec qualification du pipeline de collecte complet.
- LOT-00 Storage : upload/download réel fichier synthétique privé talent-cvs par les trois comptes, lecture/écriture croisée refusée et accès anonyme refusé, nettoyage par chemins uniques. LOT-01 : seconde session réelle, révocation, refus session révoquée, session primaire active pour chacun des 3 rôles. Reprise de e2e/auth-advanced-browser-smoke.mjs du donneur e2e/recette : OTP email / OAuth Google / récupération simulés et révocation visible multi-device sur Talent synthétique, uniquement JOBLY-E2E. Rapport et exclusions conservés. Les scénarios négatifs ne sont pas assouplis. Le nouveau périmètre reste à vérifier intégralement.
## Campagnes
Commit unique 809334175146c78f2d6695f62824b604ba5cc30a sur fix/jobly-b1-freshness-20261201, six fichiers modifiés/ajoutés. [Campagne B1](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46658078493), [matrice](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46658078493/job/142679852171), [CI](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46658078480), [sécurité](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46658078484), [registre](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46658078712). Lancement confirmé ; lire rapports finaux avant déclaration du vert. Aucun compte historique modifié, aucune transaction réelle, aucune fusion/déploiement. Réserves maintenues : couverture de tous les états CDC non exhaustive, pairing marchand/réception SMS réelle, Edge métier déployées, flux d'ingestion positif, admin positif, restauration native/fichiers et rollback intégral de toutes migrations non prouvés. B1 partiel, pas de faux 100 %. Pas de dépendance production à activer à cette étape.

---

# BULK B1 — MATRICE DE PARCOURS ET INTERACTIONS CROISÉES — 01/12/2026

Instruction : étendre les recettes de tous les parcours possibles du B1, en raisonnement par probabilité (priorité aux usages usuels, frontières et combinaisons à fort impact) et contradiction (tester hypothèses positives ET refus ; aucun taux statistique inventé). Les preuves 16/16 vertes sur 2970fd08 sont conservées immédiatement ci-dessous et ne sont pas annulées par le lancement d'une nouvelle campagne.

## Périmètre exécuté / lancé
Commit b62143ed15d8502f411c8f551f13f5413b8a46df, branche fix/jobly-b1-freshness-20261201 : script `e2e/b1-interaction-matrix.mjs`, nouveau job interactions dans le workflow B1 existant. 3 comptes Auth + User/Profile synthétiques uniques avec rôle, profil Recruiter/Partner si nécessaire ; accès via vrais JWT, serveur Next.js local compilé et JOBLY-E2E exclusivement. Rôle ADMIN testé en refus depuis les trois rôles, aucun compte privilégié créé. Aucune donnée réelle copiée. Les seuls paiements sont des lignes synthétiques PENDING sans encaissement ni appel fournisseur. Suppression et vérification par identifiants et marqueurs du run ; rapport public sans secrets, données brutes, jetons ni mots de passe.
- LOT-00/01 : public préflight, session anonyme/jeton invalide/3 rôles, profil et limite de sessions, frontières de routes protégées, nettoyage vérifié ; cycle Auth historique 12/12 et Chromium 14/14 restent des acquis.
- LOT-03 : local/Afrique × pages 1/2 × limites 1/10 × 3 comptes, contrôle compte/visibilité/fraîcheur/pays, recherche sans résultat, entitlement multipays FREE, cohérence détail/flux si offre visible. Pas de crawl externe.
- LOT-08/09 : lecture des paiements propres vs autres (9 couples), historique isolé, refus POST legacy, 3 plans × 2 périodicités × 4 fournisseurs interdits × 3 rôles = 72 cas de rejet SMS-only ; refus plan/intervalle/téléphone invalide, lecture entitlements Talent/Recruteur/invalide, refus config et pairing ADMIN (GET/POST) ; invariant absence de nouvelle commande. Précédentes 46/46 assertions transactionnelles conservées.
- LOT-15 : bootstrap consentement et propriétaire, expiration/no-store, synchronisation compte croisé (6 couples), lot vide et >100, opération permise et interdite, rejeu idempotent, receipt unique APPLIED, sauvegarde réelle, checksum, corruption rejetée, restauration sur compte synthétique uniquement. Précédentes 4/4 SQL offline et 6/6 SQL appareils conservées.
- LOT-17 : Chromium 8 largeurs (320/360/390/414/639/768/1024/1440) × 2 locales navigateur (fr-FR/en-GB) = 16 contextes ; rendu, débordement, absence de chevauchement <=639, focus clavier, navigation login, pages privacy/terms/découverte/download/reset. Locale navigateur != preuve intégrale de traduction FR/EN. Requêtes externes navigateur bloquées ; aucun OTP ou OAuth réel.
- LOT-18 : refus cron JIA et analytics par jeton absent/invalide et 7 suites Deno existantes en parallèle. Pas d'activation du scheduler ou de trafic fournisseur.
- Non-régression : relance 8 suites existantes + Deno + préflight + Auth/Chromium + CI générale + sécurité SQL + registre. Nouveau périmètre 17 jobs (16 antérieurs + matrice). Ne pas compter la matrice comme verte avant preuve.

## Campagnes déclenchées et preuves
[B1 46655527302](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46655527302), [matrice 142670806226](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46655527302/job/142670806226), [CI 46655526561](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46655526561), [sécurité 46655526494](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46655526494), [registre 46655527238](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46655527238). Démarrage confirmé, préflight vert au premier relevé. Résultats et rapport b1-interaction-matrix.json à contrôler sur ce SHA. Aucun résultat numérique du nouveau runner présumé.
## Réserves maintenues
Cette matrice couvre des classes finies de scénarios à risque, pas une infinité d'entrées ni l'intégralité de tous les 19 lots. Restent notamment les parcours d'inscription/onboarding/OTP/OAuth et récupération complets (avec simulation explicitée), accès positif ADMIN, vrai appairage marchand et SMS natif, pipeline Afrique complet avec captures synthétiques et nettoyage, invocation Edge positive, PWA offline réelle et restauration CV/fichiers, accessibilité exhaustive, profils historiques, ainsi que les interactions non couvertes de chaque lot. Tests hors B1 non engagés. Aucun déploiement, changement PROD ni B2–B4. Ne pas marquer B1 clôturé sur la seule réussite CI ; vérifier chaque rapport et corriger par cause réelle sans affaiblir les assertions.

---

# BULK B1 — PREUVES VERTES CONFIRMÉES ET EXTENSION DES RECETTES — 01/12/2026

Révision 2970fd08a18a11dc225d1a280f1412c556fd26db : **16/16 jobs SUCCESS, 0 jaune, 0 rouge** sur les campagnes 46652536647 (11/11), 46652536940 (3/3), 46652536715 (1/1), 46652536815 (1/1). Preuves vérifiées à la source GitHub Actions.
- LOT-01/17, job 142660249628 : rapport Auth PASS 12/12, fixtureSource DISPOSABLE_CI_AUTH_ONLY, cleanupVerified true, existingAccountsModified false. Chromium 14/14 PASS, 0 FAIL, 0 BLOCKED ; compteurs publics réels, rendu mobile sans chevauchement, navigation login/inscription et refus anonymes. Le dernier job rouge est passé au vert. Identifiants des fixtures historiques encore refusés, non modifiés ; ce résultat ne certifie pas leur connexion ni les profils métier authentifiés.
- LOT-00 : préflight JOBLY-E2E et migration sécurité verts, 180/180 RLS déjà constatées. LOT-03 : registre, fraîcheur et 7 suites Deno vertes. LOT-08/09 : régressions abonnement/SMS vertes, 46/46 assertions transactionnelles réelles antérieures (MTN/Orange, Talent/Recruteur, mensualité/annualité, commission, refus et rejeu). LOT-15 : contrats offline, sauvegarde, session verts ; preuves antérieures 4/4 offline SQL et 6/6 session SQL. Android 3/3 (APK, confidentialité, émulateur) sur f113ab61, ne pas additionner à ce SHA. LOT-17 : correctif CSS et recette Chromium validés. LOT-18 : contrats de sécurité/cron/Deno verts, invocation des Edge métiers déployées non certifiée.
- Build production et typecheck PASS, migrations J’IA et Admin 360 PASS. Aucun déploiement ni fusion, aucun changement PROD.
- Inventaire du HEAD : 114 fichiers page.tsx sous app/* hors page racine (115 avec accueil), 209 routes API, arbre Git non tronqué. Catalogue maître e2e/recette : 19 lots, périmètre de cette passe strictement B1 (00/01/03/08/09/15/17/18). Qualification exhaustive = matrice finie des états/roles/entrées/permissions et interactions à risque, pas une prétention de tester une infinité d'entrées. Conserver chaque preuve et signaler tout scénario exclu, bloqué ou simulé. B1 reste partiel tant que les réserves métier de bout en bout du checkpoint précédent ne sont pas levées. B2–B4 non engagés.

---

# BULK B1 — REPRISE AUTH APRÈS CONFIGURATION DES SECRETS — 01/12/2026

Le porteur a indiqué avoir configuré JOBLY_E2E_SERVER_KEY et JOBLY_E2E_FIXTURES_JSON. Relance effective du job 142644635831, nouveau job 142657488578 sur run 46648100992 et HEAD 9a531ef9da69dd30e219596f24aa3bd4218d8a1a. Résultat vérifié : 10/11 jobs de la campagne B1 verts ; le seul rouge est la porte finale Auth/navigateur. Build et autres campagnes antérieures verts (15/16 au total). GitHub a réexécuté aussi les jobs de la matrice ; tous verts.

## Analyse par contradiction
- Le serveur JOBLY-E2E et la clé serveur sont désormais opérationnels : garde SUCCESS, compteurs publics réels HOME-001 PASS, Chromium **12 PASS, 0 FAIL, 2 BLOCKED** (AUTH-006/007 dépendent du rapport Auth).
- Le runner lit les fixtures fournies mais Supabase refuse les trois connexions Talent/Recruteur/Partenaire (Invalid login credentials). Ce n'est donc plus un problème de secret absent ni de rendu UI. Contrôle SQL lecture seule JOBLY-E2E : 3/3 adresses historiques présentes, 3/3 taguées e2e_fixture, 3/3 confirmées ; aucun trigger auth.users listé. Les mots de passe fournis ne permettent pas de se connecter ; ne pas prétendre que les comptes historiques ont été restaurés.
- Correction du mécanisme de qualification, pas du code métier : commit 2970fd08a18a11dc225d1a280f1412c556fd26db sur fix/jobly-b1-freshness-20261201. `e2e/recover-auth-disposable.mjs` + branchement dans jobly-b1-qualification.yml. Si et seulement si les trois connexions historiques sont rejetées pour identifiants invalides, vérifier clé serveur sur projet E2E exact, créer trois Auth identities temporaires uniques .test, marquées par rôle et UUID de run dans app_metadata, sans envoi d'e-mail ni SMS ni mise à jour des comptes existants. Réexécuter le runner d'origine avec les identifiants générés aléatoirement, sans transmettre la clé serveur au processus enfant. 12/12 véritables assertions exigées. Nettoyage des seules identités créées et vérification d'absence ; échec de nettoyage => FAIL. Rapport distinct auth-historical-fixture-status.json conserve le rouge des comptes historiques ; report.fixtureSource DISPOSABLE_CI_AUTH_ONLY. Aucun secret/passeport de test dans Git ou les artefacts. Ne pas confondre ces Auth identities temporaires avec les profils applicatifs historiques. Les rôles sont testés dans Auth, pas les parcours métier authentifiés de ces profils.
- Le code de recette a été relancé automatiquement par push sur la branche corrective, pas de fusion ni déploiement. [B1 46652536647](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46652536647), [CI 46652536940](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46652536940), [sécurité 46652536715](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46652536715), [registre 46652536815](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46652536815). Dernier relevé : préflight et Deno SUCCESS, autres jobs en cours ; résultat Auth temporaire et nettoyage à vérifier. B1 reste PARTIEL, anciennes réserves E2E métier, configurations marchandes et fonctions Edge intégrées inchangées. Aucun compte historique réinitialisé, aucune opération PROD. B2–B4 non engagés.

---

# BULK B1 — CONTRÔLE DES DEUX DERNIERS JOBS — 01/12/2026

HEAD candidat inchangé 9a531ef9da69dd30e219596f24aa3bd4218d8a1a. Contrôle exact : CI générale 46648100839 3/3 SUCCESS, sécurité 46648100920 SUCCESS, registre 46648100943 SUCCESS, B1 46648100992 10/11 SUCCESS. Bilan 15/16 jobs verts, 1 rouge, 0 en cours. Android 3/3 antérieur sur f113ab61, non additionné au HEAD exact.
Le dernier job rouge 142644635831 a été audité via les logs. Étape Execute actual public UI and anonymous authorization SUCCESS : 11 PASS, 0 FAIL, dont contrôle responsive 390px et six refus API anonymes. Le correctif CSS récupéré de e2e/recette est validé. Seule l'étape Verify actual coverage échoue : HOME-001 (agrégat simulé faute de clé serveur), AUTH-006 et AUTH-007 (rapport Auth bloqué faute de fixtures). Aucune correction de code supplémentaire démontrée. Ne pas retirer ces critères ni relancer à vide.
Cause racine vérifiée : JOBLY_E2E_SERVER_KEY et JOBLY_E2E_FIXTURES_JSON absents dans le runner. Les connecteurs disponibles ne permettent pas de configurer ces secrets GitHub ; la clé publique n'est pas un substitut à la clé serveur. Paramétrer uniquement les secrets dédiés JOBLY-E2E dans GitHub Actions (sans divulgation dans chat ou Git), utiliser les fixtures synthétiques existantes au format du runner et relancer le job 142644635831. Aucune réinitialisation de comptes, aucune modification de production. B1 reste partiel, les réserves intégrées du checkpoint précédent demeurent. B2–B4 non engagés.

---

# BULK B1 — CAMPAGNE PARALLÈLE APPLICATIVE / FONCTIONNELLE / TECHNIQUE — 01/12/2026

Périmètre strict : LOT-00/01/03/08/09/15/17/18. Branche fix/jobly-b1-freshness-20261201 ; dernier HEAD 9a531ef9da69dd30e219596f24aa3bd4218d8a1a. B2–B4 fermés. Aucun déploiement, fusion, nouveau module ou modification PROD.

## Preuves métier en base et conservation des acquis
- Rejeu réel JOBLY-E2E du contrat billing/SMS : **46/46 assertions**, 4 scénarios MTN/Orange × Talent/Recruteur (mois/an), désormais avec distributeur et referral synthétiques dans les deux scénarios Recruteur : commission acquisition correcte et unique de 5000 XAF après activation/rejeu. Script existant renforcé, commit a492b728a433063a62d0ed800b16d3e731e179df. Aucun SMS ou transfert réel. Les 44 assertions antérieures sont remplacées par les 46, pas additionnées.
- LOT-01/15 : 6/6 assertions SQL rollback-only sur register_jobly_device_session : inscription, même session malgré changement d'identifiant appareil, refus propriétaire différent, plafond 3 appareils, refus révoqué, aucune ligne chez autre compte. Auth JWT réel non exercé. Avec 4/4 Offline déjà prouvées, total distinct 56 assertions SQL (46+6+4). Après rollback : 5 users, 61 sessions, 0 commission, 0 paiement, 0 reçu SMS ; 1 partenaire historique intact. Aucun compte réinitialisé.
- Contrôles existants : 180/180 RLS, 5/5 liens Auth, 8 buckets/7 privés, 4 RPC sensibles server-only. Policies Storage talent-cvs vérifiées par lecture ; pas d'upload/download réel. Supabase Auth public joignable (préflight réel vert).

## Lancement parallèle des suites existantes
Commit f113ab610a17c6bfd37a57aa901555ec7494e3a8 : reprise des runners e2e/lot0-preflight, auth-session-smoke, browser-smoke depuis e2e/recette ; workflow jobly-b1-qualification : 8 jobs indépendants contrats métier/techniques + préflight + Chromium, pas de nouveau besoin CDC. Android existant déclenché sur branche corrective (path filter). Premier run 46647392400 : huit jobs de contrats SUCCESS, préflight SUCCESS, navigateur rouge sur syntaxe heredoc du garde de secret (pas un défaut métier). Correction du lanceur 2220698b9cdfb8ecfbf455e17212b6af961447e3.
- Run 46647546001 : **8/8 contrats métier SUCCESS**, préflight SUCCESS. Chromium effectivement exécuté sur application buildée locale ; 4 contrôles UI réussis, un échec : mobile 390px, chevauchement copy/image (copy x16 width210.59, image x117 width319.80). Secrets JOBLY_E2E_SERVER_KEY et JOBLY_E2E_FIXTURES_JSON absents ; compte agrégé simulé explicitement pour la seule recette UI, Auth réel BLOCKED, pas de faux PASS. Vérification des journaux job 142642694121.
- Correction par récupération stricte du delta mobile déjà présent dans app/globals.css de e2e/recette : media <=639px, copie 54%, illustration right -20%, top 12%, width 60%. Pas de modification desktop ni affaiblissement des assertions. Commit atomique 9a531ef9da69dd30e219596f24aa3bd4218d8a1a : correction CSS et extension de l'orchestrateur aux 7 suites Deno EXISTANTES (contact, readiness, fraîcheur, date, registre, processor, normalizer), sans permission réseau runtime.
- Android 46647392333 : 3/3 SUCCESS (privacy, APK, émulateur), sur SHA f113ab61 ; CSS seul changé depuis côté application, ne pas prétendre que ce run est sur HEAD exact. Aucun APK publié.
- Dernier HEAD : [B1 46648100992](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46648100992), [CI 46648100839](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46648100839), [sécurité 46648100920](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46648100920), [registre 46648100943](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46648100943) lancées en parallèle ; résultats définitifs à lire sur ce SHA. Les anciens runs CI peuvent être annulés par concurrence ; ne pas additionner des jobs de révisions différentes.

## Limites / clôture
B1 non certifié 8/8 intégral. Contrats verts et SQL intégré ne remplacent pas les parcours complets du CDC. Les deux secrets dédiés absents bloquent Auth réel, API authentifiées et compteurs non simulés ; ne pas importer de secrets PROD ni inventer de comptes. Configuration marchande réelle et pairing E2E absents ; tests SMS uniquement synthétiques. Edge Functions E2E : seule e2e-fixture-provision active ; cron SQL absent. Les tests Deno isolés ne remplacent pas le déploiement/invocation des Edge métiers. Recette Afrique bulk authentifiée, stockage par rôle, restauration PWA, interactions intégrales UX et exploitation restent à qualifier. Reprise prioritaire : vérifier correction responsive sur HEAD et résultats Deno/CI ; si nouvelle anomalie, traiter sa cause ; configuration E2E dédiée via secrets sécurisés (jamais dans chat ni Git), exécuter les runners intégrés existants. Maintenir blocage explicite des critères non exécutés. Aucun lancement B2/B3/B4.

---

# BULK B1 — QUALIFICATION TRANSVERSALE DES HUIT DOMAINES — 01/12/2026

Mandat : traitement en un bloc des LOT-00/01/03/08/09/15/17/18, sans extension CDC, sans lancement B2–B4. Document maître JOBLY exclusivement. Préserver V, Q à recetter, C uniquement sur défaut démontré. Abonnements exclusivement SMS marchand MTN/Orange ; pas d'API prestataire. Révision antérieure 11ff1df13940452a0b630fe5d15cf1e7f86c91a7 : 5/5 jobs verts vérifiés (46643313667, 46643313711, 46643313880).

## Déblocage réel intégré — SQL JOBLY-E2E uniquement
Le premier probe rollback-only sur les vrais RPC a échoué avec PostgreSQL 42703 (v_payment.subscriptionId non cité, repli en lowercase). Contradiction : tests statiques et migration compilée verts ne prouvent pas l'exécution PL/pgSQL. Audit des cinq occurrences dans le finalizer, correction des identifiants SQL cités. Ajout de la garde atomique pour succès d'abonnement : preuve marchande SMS MATCHED liée au paiement et cohérente provider/référence/montant/devise/compte ; un appel direct finalize_payment sans reçu est refusé. Migration versionnée `supabase/migrations/20261201130000_b1_subscription_sms_finalizer.sql`, commit dd9fa37538dc92dfe1fb299c1ab7a1c334658e73, appliquée exclusivement à JOBLY-E2E via SQL. Aucun changement PROD.
Le rejeu Talent/Recruteur a ensuite révélé 42883 (text = uuid) dans la recherche PartnerReferral. Audit global du schéma E2E : User.id, PartnerReferral.referredUserId, Commission.referredUserId text ; Subscription.userId UUID ; Partner/partnerId UUID. Alignement des deux comparaisons et de l'écriture referredUserId en text sans changer schéma ni règles de commissions. Migration actualisée commit 0a0f3401cab72be7dcacda30f8066b87a47f8cae et réappliquée uniquement E2E. Le chemin Recruteur sans referral est testé ; création effective de commission avec referral encore à qualifier.

## Preuves réelles
- SQL intégré : 44/44 assertions, 4 scénarios MTN/Orange × Talent/Recruteur, mois/an (chaque opérateur couvre les deux intervalles). Refus direct sans SMS, montant différent, payeur différent, appareil révoqué ; maintien pending, succès, activation à la date de confirmation, fin mensuelle/annuelle, ancien plan expiré, rejeu idempotent sans décalage de date, reçu réutilisé refusé. Fixtures synthétiques isolées dans sous-transaction PL/pgSQL annulée intentionnellement ; aucun appel externe. Rejeu archivé dans `scripts/b1-billing-sms-integrated-rollback.sql`, commit b3009c5addfd586ad2d054af598972bc6b3889e9. Ce script contrôle le moteur transactionnel, non la réception d'un SMS réel ou l'interface navigateur. Ne pas exécuter en PROD.
- Offline réel : 4/4 assertions SQL rollback-only, doublon même compte refusé, même identifiant distinct par compte autorisé, indépendance des états, état invalide rejeté. Pas de preuve de synchronisation navigateur réelle.
- Contrôle après rollback : User 5, Payment 0, Subscription 0, OfflineSyncReceipt 0, PaymentSmsDevice 0, PaymentSmsReceipt 0 ; aucune fixture laissée. Config marchande E2E toujours vide. Aucun nouveau compte Auth créé, aucune réinitialisation, aucun SMS ni paiement réel.
- Socle : RLS 180/180 tables publiques, 8 buckets dont 7 privés, 4/4 RPC sensibles testés interdits à anon/authenticated et permis à service_role (finalize_payment, finalize_payment_from_sms, register_jobly_device_session, get_public_home_stats).
- Identité : 5/5 User liés Auth dont 4 fixtures marquées ; 61 sessions, 0 orpheline. Pas de preuve du refresh Auth en navigateur sur SHA actuel.
- Afrique : 31 offres, 23 marquées actives avec deadline dépassée, aucun pays manquant parmi les actives ; filtrage canonique déjà corrigé et couvert par tests de handlers ; ne pas déclarer preuve UI réelle ni supprimer les offres anciennes.
- LOT-17 et LOT-18 : contrôles UI/cron précédemment verts sur tests ciblés ; Edge Functions métier et parcours navigateur authentifiés encore non certifiés. Les secrets et identifiants E2E ne sont pas disponibles dans l'environnement courant. Ne pas substituer des secrets PROD.

## Campagnes simultanées sur HEAD b3009c5addfd586ad2d054af598972bc6b3889e9
[CI générale](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46645993413), [sécurité SQL](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46645993284), [registre Afrique](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46645993482). Dernier relevé : 4/5 jobs verts, 1 build en cours, 0 rouge ; billing lifecycle, Mobile Money SMS, offline et typecheck SUCCESS. La preuve SQL 44+4 est indépendante des CI : la nouvelle migration n'est pas encore intégrée au harness PostgreSQL CI minimal ; ne pas présenter ces jobs comme preuve d'application de cette migration. Migration E2E appliquée et vérifiée par exécution effective, PROD inchangé.

## Verdict et reprise
Les huit domaines restent à traiter ensemble. LOT-08/09 moteur transactionnel intégré 44/44 vert (périmètre strict), mise en service téléphone/configuration et UI restent Q. LOT-00 contrôle RLS/grants/stockage partiel ; LOT-01 liaison/session base OK mais Auth réel à recetter ; LOT-03 fraîcheur tests ciblés OK, parcours intégré restant ; LOT-15 4/4 SQL + régressions offline OK, navigateur/restauration réelle restante ; LOT-17 UX/FR-EN/accessibilité intégrale non certifiée ; LOT-18 Edge/cron isolés non certifiés. **B1 PARTIEL**, aucun faux 8/8. Priorité : runner B1 E2E existant avec secrets dédiés et fixtures synthétiques, preuve UI/Android/auth intégrée et configuration marchande de test ; qualification de la commission réelle de test et intégration du rejeu SQL dans CI isolée. Aucun déploiement Vercel, aucune fusion branche corrective, aucun changement PROD, aucun transfert financier, aucun ajout métier hors CDC. B2–B4 fermés.

---

# BULK B1 — DÉCISION SMS EXCLUSIF ET AUDIT CTO — 01/12/2026

## Destination documentaire corrigée
Source unique : JOBLY/Statut.md. Les deux sections JOBLY (plan 4 bulks et passe contradictoire) ont été transférées intégralement depuis NAXA avant leur retrait de NAXA ; 16 453 caractères transférés. JOBLY commit 19376f3dfac5a465a5235af44299ffbe664891a5 ; NAXA nettoyage documentaire bbd50c4181d0b6bd1f4ba4fe8c2112a675f8ff38. Aucune autre section NAXA ni aucun code NAXA modifié. Ne plus consigner JOBLY dans NAXA.

## Décision métier impérative (remplace les prescriptions historiques iClan/Mock pour abonnements)
Abonnements TALENT et RECRUTEUR, mensuels et annuels : SMS_MTN ou SMS_ORANGE uniquement. Le client paie via son opérateur, sur le compte marchand configuré ; Jobly ne demande ni PIN ni OTP, ne crée aucun ordre de débit via API prestataire. Le SMS marchand authentifié et rapproché déclenche seul la finalisation atomique. Le SMS client ou la saisie de référence ne sont que des indices ; une déclaration manuelle seule ne peut activer les droits. Les services hors abonnement ne sont pas concernés par cette décision. Pas de changement de prix, formule, commission, durée, promo, historique ni droits acquis. Pas de transfert de secrets ou comptes marchands depuis NAXA.

## Capitalisation et contradiction
- NAXA main : `scripts/test-payment-sms-proof-gating.cjs` et `src/lib/promoteurPaymentSms.ts` : preuve complète, débit vs crédit, refus de compléter artificiellement montant/référence/date, déclaration manuelle non probante. Le modèle NAXA de double preuve est une référence de sécurité ; JOBLY conserve son contrat existant de confirmation marchande obligatoire avec référence/SMS client facultatif, cohérent avec le crédit marchand centralisé NAXA SERVICES. Ne pas introduire sans prescription une obligation supplémentaire de partage SMS client.
- NAXA SERVICES branche work/naxa-services-completion-20261120 : `supabase/functions/naxa-services-auth/subscription_credit_contract.ts` et son test : crédit MTN complet, bénéficiaire Orange correct, montant, payeur, référence, date ; débit/reçu incomplet rejeté. Vérification de code donneur, pas de certification CI nouvelle du donneur revendiquée.
- JOBLY possède déjà Android PaymentSmsReceiver/UploadWorker, configuration marchande admin, parser, contrôle IA, matching, preuve marchande indépendante, SMS client partagé et RPC `finalize_payment_from_sms`. La route `/abonnement` utilise déjà exclusivement les deux opérateurs. Ne pas remplacer ces composants ni transposer les règles métier d'autres applications.
- Contradiction : les routes serveur permettaient encore iClan/MOCK malgré le checkout SMS. `/api/subscription` retiré fallback MOCK et toute création d'intent externe ; refuse fournisseur non SMS avant accès DB ; montant catalogue, configuration marchande, pending, snapshot du code, idempotence, anciens droits préservés. `POST /api/payments` ancien endpoint de création d'intent redirigé fonctionnellement vers souscription (409), GET historique préservé. `/api/payments/[id]/verify` refuse ancienne transaction abonnement hors SMS avant appel prestataire. `/api/payments/[id]/reconcile` interdit SUCCESSFUL manuel pour abonnement non confirmé. Webhook iClan bloque abonnement avant enregistrement/traitement de l'événement ; reste en place pour le périmètre hors abonnement. Pas de modification des données ni migration ; remboursement réel reste à qualifier. Les anciennes recettes iClan ne sont maintenues que hors abonnement.
- Lecture SQL JOBLY-E2E : zéro PaymentSmsProviderConfig, zéro PaymentSmsDevice, zéro Payment rattaché à Subscription. Lecture agrégée JOBLY-PROD : zéro Payment rattaché à Subscription observé au moment du contrôle. Pas d'effacement ni conversion d'historique. RPC E2E `finalize_payment_from_sms` vérifié dans sa définition réelle : verrou reçu/paiement/appareil, appareil ACTIVE, expéditeur autorisé, fournisseur/référence/date/montant/devise/marchand/payeur, référence unique, puis finalize_payment dans la même transaction. Pas de preuve transactionnelle réelle revendiquée.

## Résultats, code et reprise
Campagne antérieure HEAD 7a96ada8b28149662ad4c5ec81bc4ceed9c9b67e : 5/5 jobs SUCCESS sur 46641822514, 46641822409, 46641822504. Aucun rouge CI. Nouvelle branche corrective existante fix/jobly-b1-freshness-20261201, HEAD **11ff1df13940452a0b630fe5d15cf1e7f86c91a7**. Commits fc5c89b3 (souscription), 0948057e (paiements), 6825518d (verify), 750d62c9 (reconcile), c9b7b6ea (webhook), 9fa3d63e (contrats recette), 11ff1df1 (vrai handler refus). Recettes billing existantes adaptées à la décision, refus iClan/MOCK/inconnu sans DB, refus webhook sur abonnement, non-régression hors abonnement, tests SMS existants à préserver. Campagnes sur SHA exact : [CI](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46643313667), [sécurité](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46643313711), [registre Afrique](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46643313880). Au relevé initial, lancées/en cours, résultat final à vérifier sur ce SHA.

B1 reste PARTIEL : aucun compte marchand réel inventé. LOT-08/09/18 : config opérateur et téléphone marchand E2E manquants ; qualifier le circuit avec fixtures synthétiques dédiées et le runner authentifié isolé (clé serveur E2E et identifiants de fixtures non disponibles dans l'environnement actuel). Préserver le contrôle IA existant et son comportement fail-closed, pas d'appel fournisseur réel. LOT-00/01/03/15/17 : autres preuves intégrées restent à compléter. Aucune nouvelle fonctionnalité, aucune réinitialisation de comptes, migration, fusion, déploiement ou écriture production. B2–B4 non engagés. Contrôle des résultats CI puis correction par contradiction des échecs éventuels seulement.

---

# RECTIFICATION DE CONTINUITÉ — 01/12/2026

Le porteur confirme que les deux inscriptions JOBLY placées dans NAXA étaient une erreur de destination. Les sections historiques ci-dessous sont transférées intégralement dans Statut.md, sans modifier les chantiers NAXA. Nouvelle décision métier B1 : abonnements exclusivement MTN/Orange via rapprochement SMS marchand, aucun appel API de paiement ni MOCK en exploitation ; préserver les historiques et les droits acquis. Les anciens passages iClan sont des traces historiques, non une prescription active.

## Registre transversal — JOBLY B1 : audit contradictoire global, passe du 01/12/2026

Mandat : exclusivement JOBLY B1 (LOT-00/01/03/08/09/15/17/18), inscription dans la continuité NAXA demandée par le porteur. Aucun chantier métier NAXA modifié. V conservés, Q à recetter, C corrigés seulement sur contradiction. B2/B3/B4 non engagés.

### Résultats audités de la révision antérieure
HEAD antérieur `9c3de386a288b5146589df3221fe32c6220d44e4` : 5/5 jobs verts, zéro rouge/jaune sur [CI](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46638509859), [sécurité SQL](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46638509891), [registre Afrique](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46638509748). Lecture des logs du job 142611264275 : Mission Afrique 13/13, Security Core 10/10, y compris les cinq scénarios ciblés (détail source/estimé, archive, rejet futur, cohérence compteur Recruteur, pagination et cron fail-closed). Build et typecheck verts. Ces preuves sont historiques pour ce SHA ; ne pas les additionner à la nouvelle campagne.

### Périmètre audité, causes et corrections sur JOBLY
- LOT-15/03 : le chemin offline `application.prepare` contrôlait seulement isActive/applicationReady ou published/applicationReady. Une offre expirée entre snapshot et reconnexion pouvait donner lieu à une préparation. Le GET catalogue, détail et compteur utilisaient déjà la fraîcheur canonique. Correction minimale de `app/api/offline/sync/route.ts` : source/collecte/création, deadline et date future via le moteur partagé, avant toute écriture Application, règle Recruteur deux mois. Commit `bd35fefb9c4b19c854babff45fe9223d63787cd8`. Suite existante offline-first renforcée : vrai handler avec doubles DB, offre expirée, deadline dépassée, offre valide, Recruteur futur et valide. Commit `b8491c80924fca29e96e98f215e5518737e2311f`.
- LOT-08/18 : vérification normale utilisait RPC transactionnel `finalize_payment` alors que webhook iClan écrivait directement Payment et Subscription, avec risque de plan ancien non expiré, droit/commission incohérents et replay d'événement modifié accepté après PROCESSED. Lecture du SQL réel E2E : verrou Payment, contrôle état/montant/propriété, verrou abonnement, retrait ancien plan, activation et commission prévus. Correction de `app/api/webhooks/iclan/route.ts` : validation fournisseur/référence/montant/devise, contrôle hash avant duplicate, délégation PENDING/SUCCESSFUL/FAILED au RPC existant, contrôle erreur de marquage. Commit `b5f863d4c4e38fd22823248351b60a12087c96ae`. Remboursement conserve un chemin distinct non atomique ; reste à qualifier, notamment concurrence, reprise partielle et compatibilité du payload réel iClan (référence obligatoire, callback avant persistance de référence à réessayer). Aucune nouvelle règle tarifaire ou paiement réel. Suite billing-lifecycle existante renforcée par vrai handler avec fournisseur/DB simulés : mauvaise signature, référence étrangère, provider différent, succès, replay identique, replay modifié. Commit `7a96ada8b28149662ad4c5ec81bc4ceed9c9b67e`.
- LOT-00/01 : `lib/server-auth.ts` n'acceptait que SUPABASE_SERVICE_ROLE_KEY alors que le runner E2E et le donneur e2e/recette acceptent SUPABASE_SECRET_KEY serveur moderne. Récupération de ce seul fallback en préservant la clé historique et les contrôles de session ; commit `1ab333edf4d63f57020197292ce712051e06dedb`. Aucun secret lu, publié, changé ou copié ; compatibilité réelle de la configuration E2E reste à prouver.
- Contrôle SQL lecture seule sur JOBLY-E2E ofqqrryamslxoqkklraw : projet ACTIVE_HEALTHY ; finalize_payment, finalize_payment_from_sms et register_jobly_device_session non exécutables par anon/authenticated, exécutables par service_role (3/3 contrôles de permissions). Ne pas en déduire des transactions réelles validées. Aucun transfert financier, aucune écriture/migration Supabase, aucun appel fournisseur. Pas de copie inter-applications : les sources JOBLY déjà présentes suffisent.

### Nouvelle campagne, SHA et reprise
Branche `fix/jobly-b1-freshness-20261201`, HEAD `7a96ada8b28149662ad4c5ec81bc4ceed9c9b67e`, non fusionné. Campagnes relancées automatiquement et simultanément sur le SHA exact : [CI générale 46641822514](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46641822514), [sécurité SQL 46641822409](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46641822409), [registre Afrique 46641822504](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46641822504).
Dernier relevé : 3/5 jobs verts, 2 en cours, 0 échec ; étapes billing lifecycle, offline-first et typecheck SUCCESS, build en cours, migration Admin en cours. Les scénarios ciblés sont des tests de handlers avec doubles, pas du FULL_E2E_PASS. Ne pas répéter les tests verts sans impact. À la prochaine reprise, lire résultats et logs exacts de ce SHA, traiter les échecs par cause racine s'il y en a.
B1 **PARTIEL** : les huit lots restent ouverts au niveau certification E2E ; socle/Auth/Storage, Afrique, billing/SMS, offline/PWA, UX et automatisations nécessitent leurs preuves intégrées. Blocage transversal documenté : accès aux fixtures synthétiques et à la clé serveur isolée dans le runner local, pas de dispatch GitHub disponible par le connecteur ; l'API de liste des secrets GitHub est refusée, donc présence des secrets dédiés CI non vérifiée. Ne pas réinitialiser les comptes ni utiliser les secrets PROD. Les fonctions Edge métier absentes de E2E au contrôle précédent et le cron non configuré restent une dépendance de recette ; pas d'activation externe. Le remboursement atomique n'est pas certifié. Ne pas confondre CI verte avec clôture des huit lots. Aucun déploiement, aucune fusion, aucune extension du CDC.

---

## Registre transversal — JOBLY : plan CTO de clôture en quatre BULKS — 01/12/2026

**Mandat :** planification JOBLY uniquement ; inscription dans la continuité NAXA à la demande explicite du porteur. Ne modifie ni le cahier des charges NAXA ni son chantier actif. Dépôt cible pour toute future exécution métier : `kenzimayaka-glitch/Jobly` ; aucun transfert de données ni de secrets entre applications. Aucune exécution de construction, de recette, de fusion ou de déploiement autorisée par cette seule inscription.

### Référentiel et état de départ
- JOBLY main `9d1c6d11c058bd12a74eabade32d5c30dc181571` : 115 pages, 209 routes API, 25 PR ouvertes au dernier inventaire ; JOBLY-E2E ACTIVE_HEALTHY, JOBLY-PROD lecture seule.
- Référentiel de recettes métier : [catalogue 19 lots](https://github.com/kenzimayaka-glitch/Jobly/blob/371d547a36e5e4954e386cb59222043c8c2a0b0b/docs/e2e/MASTER-RECETTES-FONCTIONNELLES.md), [continuité E2E](https://github.com/kenzimayaka-glitch/Jobly/blob/371d547a36e5e4954e386cb59222043c8c2a0b0b/docs/e2e/CONTINUITE-RECETTE-E2E.md), [Statut.md](https://github.com/kenzimayaka-glitch/Jobly/blob/main/Statut.md), README et décisions produit les plus récentes. Les 11 lots du runner initial ne remplacent pas les 19 lots du catalogue. Pas de nouveau besoin, pas de nouveau produit, pas de nouvelle recette hors exigences existantes ; compléter les preuves nécessaires aux exigences déjà prescrites.
- Contrôles JOBLY actualisés : [CI principale](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46632399878) 3/3 jobs success (dont typecheck/build) ; [audit offres](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46632399909) job success ; [pipeline offres](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46632399917) success ; [registre Afrique](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46632400037) success. Aucun rapport E2E exhaustif consulté ; 0/19 lots intégralement certifiés au dernier audit, pas un taux de construction. Ne pas extrapoler la réussite d'un job à toutes les assertions du cahier.

### Trois files strictement séparées dans chaque bulk
V = acquis verts ciblés : gel du code, conservation des preuves, non-régression uniquement si impact ou qualification finale. Q = construit et connecté en apparence, à recetter ; aucun remplacement, aucune récupération de code tant qu'une contradiction ne démontre pas une lacune ou un défaut. C = manque réel de construction ou correction démontrée : inspecter main et branches JOBLY d'abord, reprendre le delta compatible seulement, puis donneur famille si prouvé, puis développement minimal spécifique. Une exigence incertaine reste Q/à isoler, jamais C sur la seule absence de preuve. Les migrations présentes mais non appliquées, configurations et prestataires externes sont des dépendances distinctes, pas une autorisation de déploiement.

### Acquis V à préserver (périmètres des tests)
Collecte/captures Afrique, registre, dates/échéances, normalisation Gemini et présentation, redirection promoteur, régressions Google Auth et logos, architecture Career OS B, veille J'IA B3.1, expérience adaptative, migration conversationnelle isolée, régressions Event Core et paiement manuel ciblé, cycle abonnement, rapprochement SMS, règles Mobility P1, contrats Community/Bons Plans/Campus, offline/sauvegarde chiffrée/sessions, migrations isolées Admin 360 et BI. Préserver aussi typecheck/build et audit offres verts sur le SHA indiqué. Ces acquis ne ferment pas les parcours métiers de bout en bout.

### Ordre croissant de simplicité — quatre bulks exhaustifs sur les 19 lots
| Bulk | Lots canoniques (chaque lot un seul propriétaire) | Q : recette seule, sans reconstruction | C : delta non construit ou correction démontrée / conditionnelle |
|---|---|---|---|
| B1 — fermeture rapide du socle et des services transverses | 00,01,03,08,09,15,17,18 | Identité, sessions, récupération, stockage, permissions, offres Afrique et restitution, renouvellement/expiration/promo/droits, SMS Android et rapprochement, PWA/offline/backup, extension, FR/EN/accessibilité, cron/webhooks et exploitation | Aucun nouveau module prévu a priori. Corriger seulement un défaut prouvé lors des recettes existantes ; réconcilier deltas de sécurité #262/#256 et qualité offres #226/#267 seulement s'ils manquent effectivement et répondent à une exigence existante. |
| B2 — Talent, candidatures et Recruteur | 02,04,05,16 | Profil, CV import/ATS/partage, Jobly ID, vidéo, matching, candidature simple/externe/groupée, Gmail, publication locale/multipays, ATS/Kanban, tests/jurys/entretiens/décisions Recruitment360, notifications | Distinguer ATS/Optimized PDF ; assistance CV (suggestions, aperçu, accept/refus, original/version approuvée et export), conversation ATS (contrat avec B3), génération offre depuis intitulé, filtres ATS score + compétences/mots-clés et pagination, pont candidature WhatsApp avec idempotence et suivi sans faux envoi, réclamation manuelle, file Gmail à affecter + propriété pièces jointes, statut Vu et preuve durable/idempotence communications si défaut confirmé. Examiner PR #266, #214, #267, #268, #187 et deltas pertinents avant de coder. |
| B3 — intelligence et gestion écosystème | 06,07,12,13,14 | Career Brain/Journey/Twin/GPS/Gap/Readiness/missions/portfolio/radar, J'IA conversation/veille, Community/Bons Plans/Campus, partenaires KYC/referral/commissions, Hub institutionnel, support/admin/rapports | Récupérer uniquement les actions conversationnelles et variations exigées manquantes selon spec J'IA 360 ; compléter conversation ATS avec B2, vérifier migration J'IA/Admin/BI déjà présente en E2E, écart production classé dépendance de release, pas nouvelle migration de production ; compléter les contrôles admin/BI et KPI institutionnels uniquement si exigences et manque confirmés. Examiner #247/#186/#135/#14 et #266, sans fusion globale. |
| B4 — parcours complexes inter-acteurs et transactions | 10,11 | Mobility demande/dossier/éligibilité/pass/transport/logement/garantie/financement/remboursement ; Events création/médias/publication/slots/paiement manuel/raccordements | Récupérer delta de Mobility #170 seulement si toujours manquant ; preuve parcours financement/décaissement et sponsoring Events uniquement si transaction explicitement prévue et spécifiée ; raccordements et confirmations selon CDC. Aucun paiement, décaissement, message réel ni fournisseur activé pendant la recette ; doubles fournisseurs et fixtures isolées. |

**Risque prioritaire transversal :** le contrôle de propriété Gmail de B2 est P0 ; isoler/refuser les accès non justifiés avant toute qualification exposant cette route, même si B1 est en cours. L'écart de schéma production J'IA/Admin est P0 release, à documenter sans écriture PROD. Ordre de simplicité ne signifie pas ignorer un risque bloquant.

### Matrice donneurs — capitalisation minimale et preuves bornées
- NAXA : [STATUT.md](https://github.com/audreymendomo23-netizen/NAXA/blob/main/STATUT.md) documente 45 assertions de rôles Replay, POS transactionnel 284 et outbox/notifications SQL ; sources `scripts/test-auth-session-lifecycle.cjs`, `scripts/test-payment-sms-proof-gating.cjs`, `supabase/migration_056_offline_idempotence.sql`, `supabase/migrations/20261113152922_payment_sms_declarations_and_dual_proof_guard.sql`, `supabase/migrations/20261102105229_notification_email_outbox_delivery.sql`. Donneur potentiel B1 sessions/permissions/SMS/idempotence et B2 communications, B4 preuve transactionnelle. Pas de reprise de règles pharmaceutiques, pas de remplacement de l'auth JOBLY ni de ses tarifs.
- ZIPPLE : [run 45794746665](https://github.com/audreymendomo23-netizen/FAMILLE-NAXA/actions/runs/45794746665) success, SHA e9ffe74893cf55a2c56bfb14184c20085452c8ce ; continuité ZIPPLE décrit Android/Web et file hors ligne. Donneur potentiel B1 synchronisation/idempotence/contrôles de session ; aucun transfert de l'ERP ou d'une architecture Kotlin complète.
- COTIZ : [run 46276698181](https://github.com/audreymendomo23-netizen/FAMILLE-NAXA/actions/runs/46276698181) Web/GoTrue/Edge/Chromium et contrats success, Android failure ; [run 46278016760](https://github.com/audreymendomo23-netizen/FAMILLE-NAXA/actions/runs/46278016760) success sur 2b685f54e595ef6610ebf570bc1637c93e18414f, restauration SQL 20 tables + AES-GCM selon continuité. Donneur potentiel B1/B3 isolation, sauvegarde, rôles et B4 ledger/idempotence ; ne pas transposer les règles de tontine, ni assimiler restauration SQL à Auth/Storage.
- LOYABLE : [run B7 46484205323](https://github.com/audreymendomo23-netizen/FAMILLE-NAXA/actions/runs/46484205323) et continuité de branche `work/loyable-capitalisation-20261129` rapportent 15/15 rejeu et 6/6 parcours natifs (run 46484205378) sur baseline c899766b ; donneur potentiel contrats de documents, isolation et notifications si manque JOBLY prouvé. CAP35/36 hébergés non certifiés : pas de récupération automatique Drive/Gemini ni extension CDC. BOOTIK/NAXA SERVICES/SECURITY/WIDEMEET/GRILLAD restent candidats uniquement si preuve ciblée et contrat compatible identifiés, sans les déclarer donneurs verts globaux.

### Conditions de passage et de clôture
1. Geler SHA, référentiel et identifiants des critères existants ; cartographier exigence → fichier/branche → preuve → V/Q/C, dépendances externes à part. Aucune estimation de pourcentage sans dénominateur. La présente matrice est un plan de tri, pas une certification ligne par ligne ni une autorisation de lancement.
2. Pour chaque bulk, traiter ensemble tous les C indépendants, Q dans une campagne distincte simultanée quand possible ; préserver V. Les recettes déjà disponibles sont utilisées, pas de reconstruction ou multiplication de suites hors CDC. Les preuves manquantes du cahier sont complétées dans le runner existant.
3. Avant récupération, comparer blob/contrats/dépendances/licences et règles Jobly ; adapter le delta minimal, jamais copier un module entier qui est déjà construit ni fusionner toutes les PR. Vérifier absence de régression Web/PWA/Android, droits, persistance, idempotence, données, interactions, échecs et reprise.
4. Vert = critères applicables réussis sur SHA exact, preuves conservées ; échec → audit, cause, isolation, contradiction, correction minimale, rejeu ciblé. Rejeu global final en parallèle borné, JOBLY-E2E exclusivement ; pas de secrets ni données réelles, aucun envoi extérieur. Déploiement Vercel/PROD séparé et explicitement autorisé.
5. Enregistrer les résultats dans la continuité JOBLY au lancement futur ; aujourd'hui seul le registre documentaire NAXA est mis à jour sur ordre. Aucune construction, aucune recette nouvelle et aucune migration/dépense.

---

# BULK B1 — PASSE CORRECTIVE MÉTIER PAR CONTRADICTION — 01/12/2026

Périmètre strict : B1, lots 00/01/03/08/09/15/17/18. Branche corrective existante `fix/jobly-b1-freshness-20261201` ; départ 62bb0d79633f606f07df7e97ddaf4cb99e1ce16f, nouveau HEAD **9c3de386a288b5146589df3221fe32c6220d44e4**. Aucune fusion, aucune modification de JOBLY-PROD, aucun déploiement. B2–B4 non engagés.

## Contradictions démontrées et deltas minimaux
- LOT-03 : catalogue `app/api/jobs/route.ts` faisait une requête IN non bornée sur les captures et ne paginait pas leurs résultats ; risque de date fallback incorrecte au-delà de la limite PostgREST. Récupération du principe de pagination existant dans JOBLY : 75 IDs dédupliqués, pages de 500 triées par date et ID, arrêt quand toutes les premières captures sont trouvées. Même instant de référence pour visibilité/statut et préfiltre conservateur 62 jours, décision finale par moteur canonique. Commit 853d53b9a53f2e476e179f6a4d93ec724a4b0845.
- LOT-17/03 : compteur vitrine traitait createdAt Recruteur comme fallback de 30 jours alors que le catalogue le traite comme date de publication réelle (2 mois calendaires). Alignement de la route home-stats sur le contrat existant et préfiltre conservateur. Commit 8c6c1ead2bc4a1e840b23138b3dd8fe9619850ad.
- LOT-03 : détail Recruteur calculait sa durée indépendamment, sans rejet des dates futures. Réemploi du moteur canonique. Commit cc7697c1fdf693e3261a848df7dc4a92dbd6a8eb.
- LOT-18 : contrôle de secret absent déjà corrigé au checkpoint précédent ; preuve ciblée du refus avant toute lecture/exécution métier.
- Aucune récupération de module NAXA/Famille : l'existant JOBLY suffit. Aucun changement de cahier, d'offre commerciale ou de fonctionnalité nouvelle.

## Recettes fonctionnelles existantes renforcées et lancées
- `scripts/africa-p0.test.mjs` : 4 assertions/scénarios supplémentaires (détail estimé expiré sans mutation, source/fallback/archives et futur, cohérence Recruteur détail/compteur, pagination bornée et instant commun). Les trois premiers tests exécutent les vrais handlers TypeScript transpilés avec doubles DB ; le dernier vérifie le contrat statique. Commit a076475a8aed0065313c2375d1947c58d8b2ae37.
- `scripts/jobly-security-core.test.mjs` : vrai handler cron avec dépendances simulées, secret absent/incorrect refusé avant opérations, secret test valide déclenche un traitement synthétique. Commit 9c3de386a288b5146589df3221fe32c6220d44e4.
- [CI HEAD exacte](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46638509859) : étapes Mission Afrique P0 et Security Core SUCCESS ; typecheck SUCCESS, build en cours au dernier relevé ; deux jobs migrations isolées SUCCESS.
- [Sécurité SQL isolée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46638509891) SUCCESS ; [registre Afrique](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46638509748) SUCCESS. Bilan dernier relevé : 4/5 jobs verts, 1 en cours, 0 échec. Les logs individuels du job en cours ne sont pas encore téléchargeables (404 temporaire observé) ; preuves de steps GitHub disponibles.
- Les 13/13 jobs du checkpoint précédent sont confirmés historiques sur leurs SHA respectifs ; ne pas les additionner au nouveau SHA comme une seule campagne.

## Blocages runtime réels et classification
- Relecture directe E2E : 0 offre Recruteur publiée applicationReady ; aucun jeu de données existant ne démontre l'écart 30 jours/2 mois. La contradiction est prouvée par le code et les fixtures synthétiques CI, pas par un affichage observé chez un vrai utilisateur.
- RPC E2E `get_public_home_stats` existe, exécution anon/authenticated interdite volontairement ; sa formule Recruteur reste 30 jours. La branche candidate utilise la route serveur et le moteur canonique, la branche historique e2e/recette utilise le RPC. Réconcilier ces contrats avant intégration de branches, sans ouvrir les droits publics ni modifier le RPC par opportunisme.
- Le runner authentifié existant exige un secret serveur strictement E2E et les identifiants synthétiques locaux. Aucun fichier de fixtures dans le conteneur actif ; git ls-remote échoue DNS github.com ; pas de récupération/rotation de mots de passe, pas d'emprunt de secrets PROD. La seule Edge Function E2E précédemment constatée est fixture-provision ; les autres fonctions métier et le cron restent à isoler. Le runner Afrique local peut importer les fonctions sans déploiement distant, mais n'a pas été exécuté ici.
- LOT-03/17/18 : corrections candidates et tests ciblés verts, parcours navigateur/intégrations encore à certifier. LOT-00/01/08/09/15 : conserver preuves antérieures ; recettes E2E résiduelles sans défaut de construction nouveau démontré. Les fonctions Edge et dépendances externes ne sont pas déclarées qualifiées.
- B1 reste PARTIEL : aucun faux FULL_E2E_PASS, aucune écriture Supabase, aucun paiement/message réel. Suite : contrôler build et logs du HEAD, puis exécuter les recettes authentifiées existantes sur JOBLY-E2E avec configuration isolée, sans reconstruire les jaunes.

---

# BULK B1 — EXÉCUTION CTO — 01/12/2026

## Périmètre et baselines
B1 uniquement : LOT-00/01/03/08/09/15/17/18 du catalogue maître E2E. Plan quatre bulks enregistré dans NAXA (commit 6eb5ac1b1d60b1fd3c9baa401236f1627375e494). Préserver V, recetter Q sans reconstruire, ne corriger C que sur contradiction démontrée. Baseline code main 9d1c6d11c058bd12a74eabade32d5c30dc181571 ; branche de recettes existante e2e/recette 371d547a36e5e4954e386cb59222043c8c2a0b0b. Branche de correction isolée fix/jobly-b1-freshness-20261201 issue de main ; HEAD code 62bb0d79633f606f07df7e97ddaf4cb99e1ce16f ; aucun merge ni déploiement. Vercel git.deploymentEnabled=false ; workflow production sur dispatch explicite uniquement. Aucun lancement B2-B4.

## Contrôles SQL réels JOBLY-E2E, sans écriture
- E2E ACTIVE_HEALTHY. 180/180 tables publiques et 10/10 tables storage RLS activée ; 9 tables sensibles contrôlées sans SELECT anon/authenticated ni INSERT/UPDATE/DELETE authenticated (Payment, PaymentSmsReceipt, PaymentSmsDevice, OfflineSyncReceipt, UserDeviceSession, JobHarvestCapture, JobOfferPipeline, Subscription, JobSource). RLS activée ne certifie pas chaque policy.
- Identité : 5/5 User reliés à auth.users via User.authUserId, 61 sessions appareil, 0 orpheline ; aucun changement de compte ou session. Le premier rapprochement par User.id était inadapté et a été corrigé dans la requête, pas dans les données.
- 8 buckets recensés, CV Talent, preuves paiement, documents Mobility et photos privées non publics ; profile-photos public selon configuration ; vérification d'accès par persona encore à faire.
- 31 Job marqués actifs, 23 échéances dépassées, 0 pays manquant ; ne pas déduire qu'ils sont visibles dans les API. Job.sourcePublishedAt, JobHarvestCapture.jobId/discoveredAt existent. Captures et pipeline vides ; Payment/Subscription/PaymentSmsReceipt/OfflineSyncReceipt vides. Pas de suppression des fixtures existantes.
- E2E : seule Edge Function e2e-fixture-provision ACTIVE observée ; cron schema absent, pg_net présent. Ne pas activer de scheduler externe ou répliquer les secrets PROD. Déployer/invoquer les fonctions métier seulement dans un environnement isolé et avec doubles fournisseurs, après vérification des dépendances.

## Corrections C ciblées effectuées
1. LOT-03 : le GET détail offre main utilisait createdAt + deux mois indépendamment du moteur canonique et désactivait une offre au cours d'une lecture. Récupération minimale depuis e2e/recette et garde complémentaire de date future/invalide : sourcePublishedAt > premier harvest > createdAt, règles canoniques 2 mois/30 jours, indicateur estimé, offre expirée non candidatable, suppression de la mutation GET. Commit 99ad840e262c7055732829014846d2ded2cab856.
2. LOT-18 : cron J'IA acceptait littéralement Bearer undefined si CRON_SECRET absent. Garde fail-closed conforme au cron analytics existant. Commit 62bb0d79633f606f07df7e97ddaf4cb99e1ce16f.
Comparaison GitHub baseline → HEAD : seulement deux fichiers API modifiés, 23 ajouts / 8 suppressions ; aucune modification d'un module hors B1. Correction versionnée ≠ validée runtime. Pas de copie depuis NAXA/Famille : les deltas propres à JOBLY suffisent pour ces deux causes.

## Campagnes relancées simultanément et dernier relevé
- [CI principale baseline](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46632399878) : nouveau job Typecheck/build success, 3/3 jobs success.
- [Sécurité SQL isolée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/42931351161) : relance success, SHA e2e/recette.
- [SMS métier](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/42931351135) : relance success, SHA e2e/recette.
- [Android émulateur](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/42931351404) : privacy/build success, instrumentation in_progress au dernier relevé, SHA e2e/recette.
- HEAD corrigé 62bb0d79 : [registre Afrique](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46636130374) success ; [sécurité SQL](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46636130297) success ; [CI principale](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46636130427) in_progress (typecheck en cours au dernier contrôle). Les runs antérieurs sur le SHA intermédiaire ne remplacent pas la preuve du HEAD.
- Baseline audit offres 46632399909 et pipeline 46632399917 success déjà constatés ; non relancés pour éviter les workflows utilisant les variables PROD.

## Verdict par lot / suite
LOT-00 Q : RLS/grants contrôlés, Storage par rôle et runtime à prouver. LOT-01 Q : liaison Auth/session OK en base ; onboarding, récupération, refresh, révocation et refus par rôle en navigateur à exécuter. LOT-03 C corrigé candidat ; qualifier feed/détail/API/persistance via recette Afrique existante, sans faux PASS pour les 23 fixtures anciennes. LOT-08 Q : régressions billing vertes baseline ; sandbox et cycle de droits complet à prouver. LOT-09 Q : régressions SMS vertes sur e2e/recette ; réception Android et match transaction synthétique de bout en bout à prouver. LOT-15 Q : offline/backup/session régressions vertes baseline ; navigateur et restauration réelle, Android et extension à qualifier. LOT-17 Q : build vert baseline, pas de preuve exhaustive responsive/FR-EN/accessibilité. LOT-18 C cron corrigé candidat ; Edge Functions métier absentes de E2E, aucun cron SQL configuré ; recette isolée sans appels extérieurs requise, nettoyage médias Event (route existante e2e/recette absente main) à examiner avec son contrat de stockage et les risques de suppression avant récupération, jamais activer automatiquement.

**B1 PARTIEL, 0/8 lots intégralement certifiés avec les preuves de cette passe.** Le runtime local de la recette authentifiée existante exige les fixtures et l'environnement E2E ; le conteneur disponible ne résout pas github.com, pas de clone ni dépendances accessibles, et aucun outil GitHub de dispatch manuel n'est exposé. Relances CI réellement acceptées et contrôles SQL effectués ; aucune exécution navigateur authentifiée intégrale revendiquée. Aucune nouvelle recette hors catalogue, aucune migration/écriture Supabase, aucun paiement ni appel externe de test, aucune publication ou déploiement. Prochaine reprise : lire résultats du HEAD candidat et Android, puis exécuter les scénarios E2E existants en parallèle borné avec les fixtures isolées, diagnostiquer les FAIL avant correction. Ne pas lancer B2 tant que B1 n'est pas qualifié.

---

# CHECKPOINT DE CONTINUITÉ JOBLY — 01/12/2026

## Reprise infrastructure — preuves directes
- GitHub : dépôt canonique `kenzimayaka-glitch/Jobly`, branche `main`, droits pull/push/admin déclarés par GitHub.
- Supabase : JOBLY-PROD ACTIVE_HEALTHY lors du contrôle initial ; aucune modification de production.
- JOBLY-E2E : initialement INACTIVE ; commande de restauration acceptée (success=true) le 01/12/2026 ; dernier statut observé avant enregistrement : **COMING_UP**. Motif exact de la pause non fourni ; organisation Free.
- Vercel : projet `jobly-c0.6.5.1`, Next.js, Node 24.x ; dernier déploiement retourné READY, target null, indicateur live false. Ne pas assimiler READY à une preuve de production active. Domaine déclaré : https://jobly-c0651.vercel.app/.
- Netlify exclu du périmètre. Aucun déploiement demandé ni lancé manuellement.

## Sources de continuité
Ce fichier `Statut.md` reste le registre maître existant. Historique conservé intégralement. Consulter aussi `STATUS.md` (checkpoint Event Core du 05/11/2026), `README.md` (vision), `docs/HISTORIQUE-CHECKPOINTS.md` (archives) et `AUDIT-E2E-CONTINUITE-16-09-2026.md` (audit historique). Ne pas considérer les anciens statuts comme des preuves actuelles sans requalification.

## Ordre de reprise proposé
1. Confirmer JOBLY-E2E ACTIVE_HEALTHY, puis contrôler schéma, migrations, Auth, Storage et isolation de la production sans mutation non autorisée.
2. Auditer les derniers commits, branches, PR et workflows ; rapprocher le code, les spécifications et les preuves CI sur la révision exacte.
3. Inventorier les exigences ouvertes par module, puis lancer les recettes applicatives, techniques et métier dans l'environnement E2E isolé, après contrôle des effets externes.
4. Consigner chaque preuve, commit, run et résultat ; traiter les échecs par cause racine et non-régression. Aucun pourcentage global sans dénominateur vérifié.
5. Aucun déploiement production, migration JOBLY-PROD, dépense ou suppression destructive sans autorisation explicite. CODÉ ≠ ACCESSIBLE ≠ CONNECTÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.

---



# ÉTAPE 2 BIS — PREUVES — 03/10/2026

## 1. Events — test local Postgres
- Migration vérifiée comme artefact exact : `packages/database/prisma/migrations/20261002180000_jobly_events/migration.sql`.
- Elle crée 4 tables, leurs index, active RLS et révoque les accès `anon/authenticated`.
- **Test d'exécution local : NON EXÉCUTÉ** : l'environnement de travail ne fournit ni Docker, ni `postgres`, ni `psql`, ni un cluster PostgreSQL local. Aucune exécution distante ou production n'a été substituée.
- **Rollback : NON EXÉCUTÉ**, pour la même raison. Aucun objet Event n'a été créé sur JOBLY-PROD.

## 2. J’IA — navigateur réel
- **NON CERTIFIÉ** : le dépôt n'est pas monté dans le runner local et l'environnement ne permet pas de lancer `next dev` sur cette branche.
- Aucun test Playwright local mobile/desktop n'a été simulé.
- Donc aucune capture d'écran ni aucun log navigateur n'est présenté comme preuve.
- Les corrections Lot 1 restent présentes : health authentifié, historique court, anti-répétition.
- **Aucune réécriture de J’IA.**

## 3. Navigation
- Bon Plan est retiré du composant `EcosystemSelector` : le sélecteur ne contient plus l'élément `bonsplans`, ni le prop `showBonPlan`, ni son asset.
- Bon Plan reste accessible par la navigation Talent/Recruiter via `/bons-plans`.
- Route confirmée présente : `app/bons-plans/page.tsx`.
- Aucun autre sous-chemin `/bons-plans/[id]` ni API `/api/bons-plans` n'a été trouvé dans les chemins testés.
- Runtime navigateur : **NON CERTIFIÉ**.

## 4. Recruitment 360 — validation outillée
- `package.json` confirme les scripts `typecheck`, `lint`, `build`.
- **Typecheck/lint/build après les dernières récupérations : NON CERTIFIÉS** dans cet environnement, car aucun runner local avec les dépendances du dépôt n'est disponible.
- La dernière CI connue certifiait typecheck/build avant les modifications ultérieures ; elle ne constitue donc pas une preuve finale de cet état.

## 5. Déploiement / merge
- Aucun merge sur `main`.
- Aucune PR rouverte.
- Aucun déploiement déclenché par cette étape.
- La branche de travail reste `reconcile/step2-20261003`.

## Preuves manquantes à fermer dans un environnement d'exécution
1. PostgreSQL local + rollback Event.
2. `next dev` + Playwright mobile/desktop + captures/logs J’IA.
3. Typecheck + lint + build sur l'état exact final de la branche.


# ÉTAPE 2 — RÉCONCILIATION SUR BRANCHE PROPRE — 03/10/2026

**Base imposée :** `20bd144bd93e786225d608a2438ada27c7544acf`  
**Branche :** `reconcile/step2-20261003`  
**Main :** inchangé ; comparaison base ↔ main = identique.  
**Règles :** aucun merge main, aucune migration JOBLY-PROD, aucun index FK/policy RLS/suppression en masse.

## Matrice de réconciliation

| Lot | Travail | État | Preuve |
|---|---|---|---|
| 1 — J’IA | Health authentifié côté UI ; historique court envoyé au Brain ; garde anti-répétition consécutive | 🟢 CODE + TYPECHECK + BUILD | CI #1245 : typecheck PASS, build PASS sur le commit de validation PR ; gates J’IA associés PASS |
| 1 — J’IA | Navigateur mobile + desktop, champ cliquable, avatar visible, 401 en boucle | 🟨 NON CERTIFIÉ | Aucun navigateur d’exécution connecté dans cette passe |
| 2 — Navigation | Bon Plan ajouté dans Talent + Recruiter ; Institution partenaire exposée depuis le sélecteur sans créer un 5e écosystème public | 🟢 CODÉ | `components/BottomNav.tsx`, `components/EcosystemSelector.tsx`, dictionnaire FR/EN |
| 2 — Navigation | Runtime mobile/desktop | 🟨 À TESTER | Pas de navigateur d’exécution disponible |
| 3 — Events | Migration Event restaurée dans le dépôt comme artefact en attente | 🟨 PRÉPARÉE | `packages/database/prisma/migrations/20261002180000_jobly_events/migration.sql` |
| 3 — Events | Test sur copie/branche Supabase + rollback | ⏸️ BLOQUÉ CEO | JOBLY-PROD ne contient pas les tables Event ; création d’une branche Supabase peut être facturée et requiert validation préalable |
| 3 — Events | `/api/events` | 🔴 NON VALIDABLE EN PROD | L’API est présente mais les tables Event/EventPayment/EventFeaturedCampaign/EventEntitlement ne sont pas présentes dans JOBLY-PROD |
| 4 — Recruitment 360 | Routes/pages manquantes récupérées sans migration DB | 🟢 CODÉ | state, applications, applications360, decisions, offers/respond, career/recruitment360, reports |
| 4 — Recruitment 360 | DB production | 🟢 INCHANGÉE | Tables Recruitment360 et sous-tables déjà présentes dans JOBLY-PROD ; aucune DDL exécutée |
| 4 — Recruitment 360 | Typecheck/build après récupération | 🟨 À CERTIFIER | Aucun nouveau runner autorisé sans déclencher de preview/déploiement |
| 5 — Africa | Compteur / couche API | 🟢 CORRECTION CIBLÉE | JOBLY-PROD : JobHarvestCapture=1096, Job=1400, Job actif=1256, JobOfferPipeline=84 ; l’API limitait explicitement Job actif à 600 pour `scope=africa`, correction par pagination 500 |
| 5 — Africa | Harvest→Pipeline→Job→API→UI complet | 🟨 À TESTER | La trace DB + code prouve le cap API, pas encore la preuve navigateur de restitution UI |
| 6 — RLS | Classification des tables sans policies | 🟢 AUDIT | Supabase security advisor signale 59 tables RLS sans policy ; aucune policy ajoutée en masse |
| 6 — RLS | Policies manquantes réellement cassées côté client | 🟨 À ISOLER | Beaucoup de tables signalées sont server-only ; aucune modification sans preuve d’accès client cassé |

## Journal des lots

- **Lot 1** : commits `2149c7b`, `d4673ac`, `321c298` — J’IA health/conversation/anti-répétition. Validation CI : typecheck + build PASS.
- **Lot 2** : commits `f5c23d0`, `4c962ac`, `0f4b27a`, `fc4cf3d` — navigation Bon Plan + Institution + i18n.
- **Lot 3** : migration Event présente, non appliquée et non testée sur JOBLY-PROD.
- **Lot 4** : récupération ciblée de 7 routes/pages Recruitment 360, sans migration.
- **Lot 5** : commit `9c7732b` — suppression du cap API artificiel pour le scope Afrique via pagination.
- **Lot 6** : audit read-only des advisors Supabase ; aucune DDL/policy/index modifié.

## Migrations en attente d’accord CEO

1. **Event Core** — `20261002180000_jobly_events` : test sur copie/branche Supabase + rollback à effectuer avant toute application ; **jamais appliquée à JOBLY-PROD**.
2. **Aucune migration Recruitment 360 supplémentaire** dans cette étape : les routes récupérées réutilisent les tables/RPC déjà présents en production.
3. **Aucune migration RLS** proposée à ce stade : le signal advisor seul ne constitue pas une preuve d’accès client cassé.

> **Règle de vérité : CODÉ ≠ ACCESSIBLE ≠ CONNECTÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.**


# CHECKPOINT LOT G — CAREER OS G2→G10 — 02/10/2026

## Completion pass

Les couches restantes de Lot G ont été consolidées au-dessus de Career Journey 360 — Architecture B, sans création d'un second état Career.

- **G2 Career Twin** : projection calculée du Journey.
- **G3 Career GPS / Gap Intelligence** : gaps et prochaine action provenant du snapshot canonique.
- **G4 Readiness Intelligence** : readiness et force des preuves réutilisées depuis Journey.
- **G5 Opportunity Intelligence** : projection des opportunités actives ; le matching/Career Radar existant reste la mécanique de décision de référence.
- **G6 Learning / Interview / Application** : priorités de mission dérivées des gaps + outcomes de candidatures existants.
- **G7 Mobility Intelligence** : projection des dossiers Mobility existants.
- **G8 Career Companion** : J’IA expose une proposition de prochaine action ; les actions externes restent soumises à Policy/consentement.
- **G9 Outcome → Review → Reassessment** : outcomes, revue récente et endpoint de réévaluation reliés dans une même surface.
- **G10 Runtime / Production** : gate d'architecture ajouté à la CI ; typecheck/build et déploiement restent des preuves distinctes.

### Correction structurante

L'ancien endpoint GET /api/career-os écrivait un CareerAssessment pendant une lecture. Cette écriture a été supprimée : Career OS est désormais strictement calculé à partir de CareerJourney/CareerBrain et ne crée plus d'état parallèle.

### Nouvelle surface

GET /api/career-os expose désormais un snapshot unifié :
Career Twin → GPS → Readiness → Opportunity → Learning → Mobility → Companion → Outcome loop.

### État de vérité

- Code : **INTÉGRÉ MAIN**
- Architecture : **COHÉRENTE avec Career Journey comme source unique**
- Migration DB : **aucune nouvelle migration requise pour cette passe**
- Gate Career OS : **ajouté à CI**
- Validation typecheck/build GitHub : **à observer sur le pipeline déclenché après merge**
- Vercel production : **à observer ; aucune déclaration de production READY sans preuve de déploiement**

## CAREER — SOURCE UNIQUE DE VÉRITÉ — 02/10/2026

### Décision architecturale figée
**Career Journey 360 — Architecture B est désormais la seule source de vérité pour cette étape.**

- Architecture A : **abandonnée / hors cible** ; elle ne doit plus être réintroduite ni utilisée pour une réconciliation.
- Aucun nouveau « Career State Model » parallèle.
- Aucun second moteur de trajectoire Career.
- `CareerJourney` porte l'état longitudinal ; objectifs → compétences/écarts → recommandations → missions → progression → preuves → portfolio → assessment → radar/scénarios → review → réévaluation.
- `lib/careerEngine.ts` reste un moteur d'analyse réutilisé par Journey ; il ne devient pas une seconde source d'état.
- J’IA orchestre et interprète Career Journey ; elle ne crée pas une carrière parallèle.
- Mobility se branche sur Journey lorsqu'une opportunité implique une mobilité physique.

### Consolidation dans main
La surface Architecture B a été intégrée directement dans `main` afin que le socle Career ne dépende plus de la branche de chantier : APIs Career Journey, UI `/career-journey`, services Journey, entitlements, migration et schéma Prisma.

### État de validation
- Code : **INTÉGRÉ DANS MAIN**
- Documentation : **MISE À JOUR**
- Architecture B : **SOURCE UNIQUE DE VÉRITÉ**
- Migration : **PRÉSENTE DANS LE DÉPÔT**
- JOBLY-PROD : **NON MODIFIÉE PAR CETTE PASSE**
- Vercel : **AUCUN DÉPLOIEMENT**
- E2E complet et validation runtime production : **À POURSUIVRE**
- Fusion/suppression des anciennes branches : **À faire après contrôle final, sans perte de contenu**

> Règle : CODÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ. La présence dans `main` établit la source de code, pas une preuve de déploiement production.

---

# MASTER CONSOLIDATION GIT — 02/10/2026

## État canonique

Point de consolidation du code : `a00cb9c549ce931f44a1ea1357efb7f8b73fefc1`

Cette passe a appliqué le protocole de consolidation sans suppression destructive.

### Inventaire

- 166 branches détectées.
- 28 PR ouvertes détectées.
- Les branches et commits divergents ont été comparés à `main`.
- Les branches fortement divergentes n'ont pas été écrasées.

### Consolidations effectivement intégrées

| PR | Objet | Méthode | Résultat |
|---|---|---|---|
| #138 | CI continu | squash | 🟢 intégré |
| #134 | Icône PWA | squash | 🟢 intégré |
| #125 | Validation documentation CV | squash | 🟢 intégré |
| #111 | Couverture sources Afrique hors Cameroun | squash | 🟢 intégré |

### Branches/PR nécessitant encore une réconciliation

Les travaux suivants ne doivent pas être déclarés intégrés tant qu'ils n'ont pas été réconciliés et testés :

- #168 / #169 — Career Journey 360 ;
- #152 — Lot A / Mon Afrique ;
- #153 — Lot C / Community ;
- #151 — registry/cache logos ;
- #150 — billing Recruiter ;
- #135 — J’IA transversal ;
- #114 / #113 / #112 / #110 / #107 / #106 — Africa/harvest ;
- #104 / #103 / #98 / #97 / #93 — Offer pipeline historique ;
- #67 / #62 / #48 — anciennes corrections Jobs ;
- #14 — transfert J’IA V5.20 ;
- #3 — ancien alignment produit.

Ces éléments restent conservés sur leurs branches tant que leur contenu n'a pas été réconcilié.

### Pourquoi aucune suppression

Plusieurs branches sont divergentes de `main` avec des écarts significatifs. Une fusion directe provoquerait des conflits ou pourrait écraser des décisions plus récentes.

**Règle appliquée :** aucune branche divergente n'est supprimée ou force-pushée avant récupération et vérification de son contenu utile.

### État Git

**🟨 CONSOLIDATION PHASE 1 — AUDIT + INTÉGRATIONS SÛRES TERMINÉS.**

La cible finale « une seule branche active » n'est pas encore atteinte.

### État production

- Vercel : **NON DÉPLOYÉ**
- JOBLY-PROD : **NON MODIFIÉ**
- Aucun déploiement ou migration de production déclenché par cette passe.

### Gouvernance produit courante

- Recruitment 360° V2 : **ARCHIVÉ / FERMÉ**
- Career Journey 360 : **BOUCLÉ comme chantier produit** ; ses branches restantes sont historiques/validation.
- Talent Mobility Market : **clôturé techniquement**
- Prochain chantier roadmap : **Lot G — Career Brain / Career OS**

**Règle de vérité : la présence d'un commit ou d'une branche ne vaut pas validation fonctionnelle.**

---

# CHECKPOINT LOT E — 02/10/2026

| Élément | État |
|---|---|
| Recruiter unique / pas de « Africa Recruiter » | 🟢 VALIDÉ |
| Marché local | 🟢 CODÉ |
| Préparation multi-pays | 🟢 CODÉ START+ |
| Diffusion multi-pays effective | 🟢 CODÉ / PRO |
| Diffusion panafricaine | 🟢 CODÉ / PRO |
| Enforcement serveur entitlement | 🟢 CODÉ |
| Coût J’IA suggestion marché | 🟢 1 crédit |
| Coût J’IA optimisation marché | 🟢 3 crédits |
| Réconciliation RecruiterJob.countryCode | 🟢 CODÉ |
| Migration | 🟢 CODÉE + test transactionnel |
| Migration JOBLY-PROD | ⏸️ NON APPLIQUÉE |
| Catalogue canonique pays | ⏳ À rattacher au Lot A, sans duplication |
| E2E/runtime | ⏳ À TESTER |
| Main | ⏳ PR À FUSIONNER |
| Vercel | ⏸️ AUCUN DÉPLOIEMENT |

Règle : CODÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.

---


# CHECKPOINT LOT D — 02/10/2026

| Élément | État |
|---|---|
| KPIs institutionnels | 🟢 CODÉ |
| Objectifs KPI | 🟢 CODÉ |
| Comparaison temporelle | 🟢 CODÉ |
| Interprétation J’IA factuelle | 🟢 CODÉ |
| Dashboard Performance & évolution | 🟢 CODÉ |
| Migration D | 🟢 CODÉ + test transactionnel |
| Migration JOBLY-PROD | ⏸️ NON APPLIQUÉE |
| E2E navigateur/runtime | ⏳ À TESTER |
| Main | ⏳ PR À FUSIONNER |
| Vercel | ⏸️ AUCUN DÉPLOIEMENT |

Règle conservée : CODÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.

---


# CHECKPOINT 02/10/2026 — LOTS C + D — INSTITUTIONAL HUB

| Élément | État |
|---|---|
| Architecture C+D validée | 🟢 SPÉCIFIÉ |
| Accès privé institutionnel | 🔧 CODÉ |
| Dashboard direct après credentials | 🔧 CODÉ |
| Partenariats / projets / rapports | 🔧 CODÉ |
| KPIs initiaux | 🔧 CODÉ |
| RLS + absence de grants anon/authenticated | 🔧 CODÉ |
| Migration | 🔧 CODÉ / ⏸️ NON APPLIQUÉE PROD |
| J’IA institutionnelle approfondie | ⏳ LOT D À POURSUIVRE |
| E2E/runtime | ⏳ À TESTER |
| Merge main | ⏳ EN ATTENTE CI/PR |
| Vercel | ⏸️ AUCUN DÉPLOIEMENT |

### Entitlement

Le Hub institutionnel est une capacité **B2B contractuelle payante, profondeur PRO**, indépendante des abonnements Talent/Recruiter. Aucun accès public ou inscription institutionnelle libre.

### Règle d'accès

Un visiteur non autorisé ne reçoit pas de formulaire de credentials sur la surface publique. Il reçoit un message de confidentialité et un chemin de contact. Les credentials sont saisis uniquement sur la surface partenaire dédiée.

### Vérité d'exécution

CODÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ. Cette passe ne déploie pas Vercel et n'applique pas la migration à JOBLY-PROD.

---



# CHECKPOINT 02/10/2026 — AUDIT DE RÉCONCILIATION CODE ↔ DOCUMENTATION (PASSE DE CONTRÔLE)

Cette passe a recontrôlé les artefacts réellement présents dans les branches de chantier avant de considérer la documentation comme une preuve d'implémentation.

## Career Journey 360
- Page `app/career-journey/page.tsx` : CODÉE.
- API principale `app/api/career-journey/route.ts` : CODÉE.
- APIs spécialisées assessments / missions / portfolio / radar : CODÉES.
- Service `lib/careerJourney.ts` : CODÉ.
- Entitlements `lib/careerJourneyEntitlements.ts` : CODÉS.
- Migration `20261002050000_career_journey_360` + schéma Prisma : PRÉSENTS.
- RLS : durcie dans `88fe82f`.
- Vercel : modèle `89b5055` READY, RLS `88fe82f` READY, UI `62cd1de` ERROR. Aucun de ces états ne vaut validation production.

## Lot A — Mon Afrique
- Catalogue `lib/countries/africa.ts` : PRÉSENT, 54 pays.
- Contexte `lib/jia/monAfrique.ts` : PRÉSENT.
- QCM conversationnel `components/jia/JiaConversationalQcm.tsx` : PRÉSENT, 4 choix visibles maximum + Autre.
- Intégration jobs / watcher / brain / cron : présente sur la branche.
- Verdict : CODÉ. La CI/validation E2E reste distincte ; aucun déploiement n'est déclaré.

## Lot B — Veille J’IA
- Persistance `lib/jia/watchPersistence.ts` : PRÉSENTE.
- Intelligence `lib/jia/watchIntelligence.ts` : PRÉSENTE.
- Scoring `lib/jia/watchIntelligenceScoring.ts` : PRÉSENT avec SUPPRESS / DIGEST / NOTIFY / REVIEW.
- Smoke test `scripts/jia-watch-intelligence-smoke.mjs` : PRÉSENT et couvre les quatre décisions.
- Migration et schéma de persistance : PRÉSENTS.
- Verdict : CODÉ B1→B3.1. Le smoke test et la validation runtime complète doivent rester distingués ; aucun déploiement n'est déclaré.

## Lot C — Bons Plans + Community
- APIs Bons Plans / Community : PRÉSENTES.
- Accès Community `lib/community/access.ts` : PRÉSENT, entitlements serveur.
- Automatisation `lib/community/automation.ts` : PRÉSENTE, seuil 1 000 et 8 communautés globales.
- UI `/communities` et `/communities/[id]` : PRÉSENTES.
- Migration Lot C + extensions Prisma : PRÉSENTES.
- Verdict : CODÉ. La présence de la migration dans le dépôt ne constitue pas à elle seule une preuve d'application sur JOBLY-PROD ; la validation E2E reste distincte.

## Règle documentaire renforcée
La documentation ne doit jamais transformer « fichier présent », « commit existant » ou « build READY » en « VALIDÉ » ou « DÉPLOYÉ ». Toute fonctionnalité reste séparée selon : SPÉCIFIÉ → CODÉ → ACCESSIBLE → CONNECTÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.

Aucun merge `main` et aucun déploiement Vercel ne sont autorisés par cette passe.
# CHECKPOINT 02/10/2026 — RÉCONCILIATION CODE / DOCUMENTATION

## Career Journey 360 — état réel

| Élément | État |
|---|---|
| Spécification fonctionnelle | ✅ |
| Page `/career-journey` | 🔧 CODÉ |
| `/api/career-journey` | 🔧 CODÉ |
| Service `lib/careerJourney.ts` | 🔧 CODÉ |
| Modèle/migration Career Journey | 🔧 CODÉ |
| Missions + cycle de vie | 🔧 CODÉ |
| Recommandations / réévaluation | 🔧 CODÉ |
| Career Radar contextualisé | 🔧 CODÉ |
| Revue périodique consentie | 🔧 CODÉ |
| Entitlements serveur | 🔧 CODÉ |
| RLS | 🔧 DURCIE |
| Vercel commit modèle `89b5055` | 🟢 READY |
| Vercel commit RLS `88fe82f` | 🟢 READY |
| Vercel commit UI `62cd1de` | 🔴 ERROR |
| Validation E2E complète | ⏸️ non acquise |
| Déploiement production autorisé | ⏸️ non |

## Lots A/B/C — audit de réconciliation

### Lot A — Mon Afrique
- Branche : `feature/lot-a-mon-afrique-20261002`.
- 54 pays via `lib/countries/africa.ts`.
- Multi-pays au-dessus des scopes existants.
- Filtres : Toutes / Pays / En cours / CDD / CDI / Remote.
- Aucun nouveau champ User/Profile de pays d'intérêt.
- Brain J’IA et Watcher existants réutilisés.
- Architecture statique : **OK**.
- CI : **BLOQUÉE** par `lib/jobSourceCollector.ts:61` (TS1128 hors périmètre).
- Merge/deploiement : **aucun**.
- Verdict : **CODÉ, NON VALIDÉ E2E**.

### Lot B — Veille J’IA
- Branche de clôture : `feat/jia-watch-intelligence-b3-20261002`.
- B1 watcher existant réutilisé.
- B2 persistance/idempotence : `JiaWatchSubscription`, `JiaWatchRun`, `JiaWatchSnapshot`.
- Scheduler `/api/cron/jia-watch` protégé.
- B3 pipeline : signal → nouveauté → pertinence → impact → confiance → contradictions → mémoire → décision.
- Décisions : SUPPRESS / DIGEST / NOTIFY / REVIEW.
- B3.1 scoring isolé + smoke test des quatre décisions.
- Notifications limitées à l'in-app ; pas de push/email automatique.
- Commit documentaire de clôture : `175cfc7`.
- Verdict : **TECHNIQUEMENT FERMÉ SUR BRANCHE**, sans merge/deploiement. La validation runtime complète reste distincte.

### Lot C — Bons Plans + Community
- Branche : `feat/lot-c-bons-plans-community`.
- Community appartient à Bons Plans et n'est pas un quatrième écosystème ni un réseau social.
- 8 communautés globales.
- Spécialisation automatique à 1 000 talents abonnés d'une même discipline.
- Matrice : FREE ❌ / START ✅ / PREMIUM ✅ + badge / PRO ✅ + badge.
- Badge dérivé côté serveur pour l'auteur du post.
- Pas de profils cliquables, pas de DM, pas d'accès Recruiter depuis Community.
- Invitations par lien/WhatsApp.
- Modèle Prisma + migration SQL appliqués à JOBLY-PROD ; notifications existantes réutilisées.
- CI : fichiers Community franchis ; gate globale encore rouge sur des erreurs TypeScript hors Lot C.
- Verdict : **CODÉ + STRUCTURELLEMENT CONTRÔLÉ, NON VALIDÉ E2E / NON DÉPLOYÉ**.

## Conclusion de réconciliation

La documentation ne doit plus confondre **présence du code** avec **validation** ou **déploiement**. Les lots A, B et C sont bien matérialisés dans le code selon leur périmètre, mais leurs niveaux de validation diffèrent. Career Journey est également codé sur sa branche dédiée ; sa dernière couche UI a un déploiement Vercel en ERROR et reste donc non validée.

---

# JOBLY — STATUT DU PROJET
## SOURCE DE VÉRITÉ D'EXÉCUTION — JOBLY 20/20
### Mise à jour : 30/09/2026 — Validation fonctionnelle CV

## Import / upload de CV — ✅ VALIDÉ

Validation utilisateur effectuée : **le CV est désormais correctement uploadé dans le parcours réel**.

- Sélection du fichier PDF : ✅
- Extraction du CV : ✅
- Upload/conservation du document : ✅
- Parcours CV utilisable après correction du problème de quota IA : ✅
- Le quota de crédits IA ne bloque plus l'extraction déterministe du CV : ✅

**Statut de vérité : TESTÉ → VALIDÉ par vérification réelle utilisateur.**

> Règle de continuité : toute fonctionnalité vérifiée réellement doit être marquée **VALIDÉE** dans cette documentation. Une fonctionnalité simplement codée ou compilée reste **CODÉE / TESTÉE** tant qu'une vérification réelle n'a pas été effectuée.

### Mise à jour : 26/09/2026 — Offres / Matching adaptatif / UX

> Règle : une fonctionnalité n'est terminée que si elle traverse **SPÉCIFIÉ → CODÉ → ACCESSIBLE → CONNECTÉ → TESTÉ → VALIDÉ → DÉPLOYÉ**.
> Les anciens checkpoints restent conservés comme historique et ne remplacent jamais l'état courant.

---

# 0.1 — MISE À JOUR DU 26/09/2026 — OFFRES & MATCHING

## Matching adaptatif — 🔧 CODÉ / 🟡 À VALIDER E2E

Le moteur /api/jobs a été refondu pour comparer le profil du candidat aux **exigences réellement présentes dans chaque offre**. Les critères ne sont plus imposés de façon uniforme.

Critères activés uniquement lorsqu'ils sont pertinents pour l'offre :
- métier / fonction ;
- compétences ;
- expérience ;
- niveau d'études ;
- langues lorsqu'une exigence linguistique est détectée ;
- localisation ;
- secteur ;
- contrat lorsque pertinent.

Les données candidat utilisées incluent désormais Profile, Experience, Skill et Education. Les informations inconnues sont traitées comme **UNKNOWN / Non renseigné** et contribuent à la confiance de l'analyse plutôt qu'à un zéro automatique.

Le score expose maintenant matchBreakdown[] avec le critère, le poids, l'état, la valeur du candidat et l'attendu de l'offre, ainsi qu'un matchConfidence.

## UX Offres — 🔧 CODÉ / 🟡 À VALIDER E2E

- Header : suppression de JOBLY / OPPORTUNITÉS.
- Hero : Offres + J’IA se charge de tout.
- Les offres qui vous correspondent : filtre activable, seuil **≥ 50 %**.
- Vos meilleurs offres + Les offres qui correspondent le mieux à votre profil actuel.
- Compteur dynamique : X offres disponibles aujourd’hui selon le volume réellement chargé.
- Suppression de Fraîcheur · 60 jours max et Deadline explicite prioritaire.
- Suppression des libellés Opportunités de cette surface.
- Logo entreprise : résolution renforcée avec fallback API + favicon.
- CTA du détail de score : Adapter mon CV pour cette candidature → /cv?mode=adapt&jobId=...&source=....
- Retour rapide : à partir de la **20ᵉ offre parcourue**, une flèche flottante discrète permet de remonter en haut des offres.
- Entreprise : le libellé générique est remplacé par le **nom réel de l’entreprise** lorsqu’il est connu ; clic → fiche entreprise.
- Fiche entreprise : recherche prioritaire via **Google Places / Google Maps** lorsque la clé est configurée, puis site officiel et Google Actualités ; adresse, géolocalisation, téléphone, site, activité, statut, avis et actualités sont affichés uniquement lorsqu’ils sont réellement disponibles ; sinon **« Aucune donnée disponible »**.
- Liste des offres : CTA **« Voir l’offre »** présent sur chaque offre hors Top Match ; le Top Match conserve son parcours dédié.
- Actualisation : bouton **« Actualiser les offres »** renforcé, avec état de chargement visible.

## Déploiement

Ces changements sont poussés sur main par commits successifs et doivent être considérés **CODÉS**, pas encore **VALIDÉS**, jusqu'à vérification du build Vercel et du parcours /jobs en production.

# 0. ÉTAT EXÉCUTIF — 20/09/2026

**JOBLY est déployé en production sur le projet Vercel canonique `jobly-c0.6.5.1`.**

- Branche : `main`
- Commit audité/déployé : `8857d15e235ed683e33ea96a792f668e5435ada6`
- Déploiement : `dpl_2FE94p9idHpVUzDbVpTkoPjmTu49`
- Statut Vercel : **READY**
- Checks Vercel : **SUCCESS**
- Supabase production : **ACTIVE_HEALTHY**
- Repo : `kenzimayaka-glitch/Jobly`

## Verdict

**PRODUCTION DEPLOYED ≠ GO LIVE COMPLET.**

Build et déploiement sont verts, mais l'ensemble du produit n'est pas encore certifié sur toute la chaîne de vérité.

### Écarts de certification

1. E2E complet des parcours authentifiés.
2. Validation mobile réelle des surfaces critiques.
3. Gmail OAuth runtime Talent/Recruiter.
4. Billing / abonnements / iClan de bout en bout.
5. Mobility E2E.
6. Push/proactivité en conditions réelles.
7. J’IA : rig anatomique professionnel non finalisé.
8. Quelques chemins de navigation et éléments documentaires à fermer.

| Niveau | État global |
|---|---|
| SPÉCIFIÉ | 🟢 |
| CODÉ | 🟢 |
| ACCESSIBLE | 🟢 majoritaire |
| CONNECTÉ | 🟢 majoritaire |
| TESTÉ | 🟡 partiel |
| VALIDÉ | 🟡 partiel |
| DÉPLOYÉ | 🟢 |

---

# 1. AUDIT CROISÉ

L'audit appliqué suit pour chaque fonctionnalité : **implémentation → page → accès → CTA → fonctionnement → fin de parcours → persistance/exécution → rôle → mobile → loading/error/empty/success**.

Audit inverse : **fonctionnalité → page → navigation → CTA → API → données**.

Une réponse essentielle manquante signifie **NON TERMINÉE**.

---

# 2. TALENT

| Fonction | État |
|---|---|
| Auth Gmail/Google | 🟢 codée/accessibilité ; 🟡 runtime E2E |
| Jobs / Discovery | 🟢 codé/connecté ; 🟡 E2E |
| Détail offre | 🟢 présent ; 🟡 E2E |
| Applications | 🟢 présent/connecté ; 🟡 E2E |
| CV / CV Share / QR | 🟢 largement connecté ; 🟡 E2E/export |
| CV→ATS | 🟢 présent ; 🟡 validation complète |
| Career OS / Brain | 🟢 accessible |
| Career GPS / Gap / Readiness | 🟡 V1 |
| Opportunity Radar | 🟢 présent |
| Opportunity Cascade | 🟢 présent ; sources externes limitées |
| Market Intelligence | 🟡 V1 |
| Gmail/import | 🟢 code ; 🟡 OAuth runtime |
| Mobility Talent | 🟢 code ; 🟡 E2E |
| AI Companion/Learning/Application | 🟢 surfaces/backend ; 🟡 validation fournisseur/coût |
| Interview AI | 🟢 surface/backend ; 🟡 runtime/fournisseur |

---

# 3. RECRUITER

| Fonction | État |
|---|---|
| Onboarding | 🟢 présent ; 🟡 fermeture E2E |
| Dashboard | 🟢 présent |
| Profil | 🟢 API/UI connectées |
| Offres | 🟢 présent |
| Création d'offre | 🟢 présent |
| Candidatures | 🟢 implémenté ; 🟡 E2E |
| ATS | 🟢 implémenté ; 🟡 E2E |
| Talents | 🟢 présent |
| Gmail | 🟢 code ; 🟡 OAuth runtime |
| Mobility | 🟢 présent ; 🟡 E2E |

---

# 4. PARTNER

| Fonction | État |
|---|---|
| Dashboard | 🟢 connecté |
| Profil | 🟢 API/UI présentes |
| Parrainage | 🟢 connecté |
| Commissions | 🟢 données/API présentes |
| KYC | 🟢 états présents |
| Paiement | 🟡 versement réel non certifié |
| Mobility | 🟢 surfaces ; 🟡 E2E |
| Détection email | 🟡 MVP explicitement simulé |

---

# 5. PAGES / NAVIGATION

### `/cv`

Ancienne surface CV distincte du parcours canonique `/talent/cvs`.

**Décision :** conserver la compatibilité mais rediriger `/cv → /talent/cvs`.

Correction identifiée mais non poussée lors de l'audit en raison du contrôle de sécurité de l'écriture GitHub.

### Recruiter onboarding

Chemin cible : **Recruiter → profil incomplet → `/recruiter/onboarding` → sauvegarde → Recruiter**.

Une correction de fermeture automatique a été préparée mais non poussée pour la même raison.

---

# 6. CTA / BOUTONS

Les principaux problèmes P0 historiques ont été corrigés : navigation Candidatures/Profil Écosystème ; faux « Voir tout » ; CTA « Générer avec IA » non opérationnel ; BottomNav Recruiter sur ATS et détail offre ; route `/recruiter/jobs` ; notifications ; service worker PWA.

Un CTA n'est considéré comme **TESTÉ** qu'après exécution réelle du parcours.

---

# 7. DESIGN SYSTEM

Les composants communs sont présents : `PageHeader`, `BottomNav`, backgrounds, cartes, boutons, typographies et composants d'écosystème.

Il subsiste deux familles visuelles : **JOBLY classique** et **Cinematic**.

**État : 🟡 harmonisation complète à terminer.**

---

# 8. J’IA

## Architecture

**PERSONNAGE VISUEL ≠ MOTEUR D'ANIMATION ≠ CERVEAU ≠ VOIX ≠ ACTIONS**

- **Personnage visuel :** 🟢 identité validée conservée.
- **Animation :** 🟢 moteur et vocabulaire `JIA_100` présents.
- **Cerveau :** 🟢 `lib/jia/brain.ts`, `/api/jia/brain`, préférences, mémoire, proactivité et traces.
- **Voix :** 🟢 codée : wake word, Web Speech API, commandes, réponse vocale ; 🟡 validation navigateur/mobile réelle.
- **Actions :** 🟢 commandes métier partiellement connectées ; garde financière présente.
- **Rig anatomique :** 🟡 **NON VALIDÉ 20/20**. Les couches sont animées indépendamment mais utilisent encore le master/crops ; ce n'est pas encore un ensemble professionnel d'assets anatomiques réellement séparés.

---

# 9. DONNÉES / SUPABASE

Les principaux domaines disposent de leurs tables/migrations : Jobs, Companies, Applications, User/Profile, Recruiter, Partner, Payments, Gmail, CV Share, Mobility, J’IA Preferences/Memory/Events/Intelligence.

Alertes restantes avant certification sécurité finale : tables server-only sans policies, `pg_net` dans `public`, protection contre les mots de passe compromis désactivée.

Des index sont signalés inutilisés ; aucun retrait massif sans données de trafic représentatives.

---

# 10. DÉPLOIEMENT

Production canonique : Vercel `jobly-c0.6.5.1`, projet `prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ`, team `PORTFOLIO / portfolio-5555`, branch `main`, commit `8857d15e235ed683e33ea96a792f668e5435ada6`, deployment `dpl_2FE94p9idHpVUzDbVpTkoPjmTu49`, status **READY**.

Les anciens états ERROR sont historiques et obsolètes.

---

# 11. BLOQUANTS DE CERTIFICATION

1. E2E complet.
2. Mobile réel.
3. Gmail OAuth runtime.
4. Billing/iClan de bout en bout.
5. Mobility E2E.
6. J’IA rig anatomique.
7. Deux corrections GitHub identifiées mais non poussées : `/cv → /talent/cvs` et fermeture automatique Recruiter onboarding.

---

# 12. CRITÈRE DE FIN

Une fonctionnalité est **TERMINÉE** uniquement si : **SPÉCIFIÉ → CODÉ → ACCESSIBLE → CONNECTÉ → TESTÉ → VALIDÉ → DÉPLOYÉ**.

---

# 13. PROCHAINE PASSE OBLIGATOIRE

1. Fermer les corrections GitHub bloquées.
2. Exécuter les E2E prioritaires.
3. Valider mobile.
4. Valider Gmail OAuth runtime.
5. Fermer Billing/iClan.
6. Fermer Mobility E2E.
7. Finaliser le rig anatomique J’IA.
8. Harmoniser Cinematic/classique.
9. Nettoyer les anciennes contradictions documentaires.
10. Rebuild → test → déploiement → vérification production.

**Ne pas revenir à un état antérieur : `main` actuel est la base de continuation.**

---

# HISTORIQUE

# 0. ÉTAT EXÉCUTIF

## Situation actuelle

JOBLY est un produit PWA/Next.js déployé sur Vercel, avec Supabase/PostgreSQL et une fondation Career Brain ainsi que les écosystèmes Recruiter et Partner construits dans le code actuel.

Le projet a volontairement dévié de l'ordre historique pour construire Recruiter/Partner. Cette déviation est **assumée et validée** : il ne faut pas supprimer ces travaux ni revenir artificiellement à l'ancien état.

### Mise à jour — 13/09/2026 — Audit 360° navigation + corrections P0

**Un audit complet de navigation a été réalisé** (lecture exhaustive de `app/**` : chaque bouton, lien et route a été vérifié). Rapport complet : `AUDIT-360-JOBLY-13-09-2026.md`. 27 problèmes identifiés (boutons morts, liens erronés, pages orphelines, écrans stub, fonctionnalités du cahier des charges non codées).

**Corrections P0 appliquées le jour même** (boutons morts / navigation cassée — voir détail section 22) :
- Lien "Candidatures" et "Profil" de l'écran Écosystème corrigés (pointaient au mauvais endroit).
- Bouton "Voir tout" (candidats recommandés, Dashboard Recruiter) : retiré avec les données fictives qui l'accompagnaient (3 candidats codés en dur, jamais réels) — remplacé par un état honnête "Bientôt disponible".
- Bouton "Générer avec IA" (création d'offre) : retiré, remplacé par un badge désactivé explicite (reste soumis au chiffrage Free-First IA, section 17).
- `BottomNav` ajoutée sur `/recruiter/ats` et `/recruiter/jobs/[id]` (absente auparavant — navigation cassée sur ces deux écrans).
- Nouvelle page `/recruiter/jobs` créée : l'onglet "Offres" du Bottom Nav Recruiter pointait vers cette route qui n'existait pas (404 systématique). Nécessaire pour que l'ajout du `BottomNav` ci-dessus n'expose pas ce lien mort partout.
- Nouvelle page `/notifications` créée et cloche de `PageHeader` reliée (présente sur toutes les pages, n'avait jusqu'ici aucune action nulle part).
- Service worker PWA effectivement enregistré : `app/pwa-init.ts` existait mais n'était importé nulle part (`registerJoblyServiceWorker()` n'était donc jamais appelé). Remplacé par `components/PwaInit.tsx`, monté dans `app/layout.tsx`. `scripts/check-pwa.mjs` corrigé au passage (préfixe `apps/web/` incorrect qui ne correspondait à aucune structure réelle du repo).

**Ce qui N'A PAS été traité aujourd'hui (P1/P2 — cf. audit)** — ne pas déclarer résolu :
- `/recruiter/candidatures` reste un stub figé (n'affiche jamais les vraies candidatures).
- `/recruiter/onboarding` reste orphelin (codé mais non relié à aucun parcours).
- `/partner/payment` et `/partner/profile` restent des stubs ("à venir").
- Détail d'une offre côté Talent (`/jobs/[id]`), fiche "Voir profil talent" côté Recruiter, "Mes filleuls" et "Retrait" côté Partner : toujours absents du code (fonctionnalités du cahier des charges, développement réel nécessaire).
- Match global, Opportunités recommandées, Mon CV IA (Dashboard Talent) : toujours absents malgré la spec détaillée en section 12.4.

**Aucun de ces correctifs n'a été testé sur téléphone réel ni déployé.** Conformément au principe §18, "codé" n'est pas "validé".

### Décision de priorité — 12/09/2026 (soir)

**Le fondateur a tranché : avant les abonnements/paiement, on construit d'abord une version simple du moteur qui propose des emplois aux candidats (Matching + Applications basique).**

Raison : sans ce moteur, il n'y a pas encore de "plat principal" à faire payer — Recruiter et Partner sont des briques annexes qui n'ont de sens qu'autour d'un service central qui fonctionne pour le candidat.

Voir section 12 pour le nouvel ordre de construction.

### Mise à jour technique — 12/09/2026 (15:30 UTC)

**RECRUITER — Pages redessinées et enrichies ✅**
- 5 pages entièrement redessinées calquées sur les visuels fournis
- Onboarding recruiter avec scoring progressif (CRÉÉE)
- Dashboard principal avec ATS et candidats recommandés (AMÉLIORÉE)
- Page création d'offre avec prévisualisation (AMÉLIORÉE)
- Page candidatures avec gestion détaillée (AMÉLIORÉE)
- Composant ScoreRing amélioré avec 3 tailles et gradients adaptatifs
- Voir `RECRUITER-UPDATES-12-09-2026.md` pour détails complets

**État:** 🔧 CODÉ → 🟡 EN VALIDATION E2E

### Mise à jour technique — 12/09/2026 (16:00 UTC)

**ATS — Intégration Kanban avec Drag-Drop ✅**
- Composant `RecruiterATS` avec drag-drop HTML5 natif (CRÉÉE)
- 4 colonnes : À faire | En cours | Interview | Recruté
- Sauvegarde automatique des statuts en Supabase
- Statistiques temps réel par colonne
- Page ATS dédiée `/recruiter/ats` avec filtrage par offre (CRÉÉE)
- Avatars candidates + détails candidat en cartes
- Affichage dates d'entretien et preuves jointes
- Intégration dans dashboard recruiter principal
- Voir `ATS-DOCUMENTATION.md` pour détails complets

**État:** 🔧 CODÉ + DÉPLOYÉ → 🟡 EN VALIDATION E2E

### Validation actuelle déclarée par le fondateur

- **Google/Gmail Auth : ✅ VALIDÉ**
- **Vercel : ✅ OK**
- **Dashboards des différents écosystèmes : ✅ présents et journeys correspondants validés côté produit**
- **WhatsApp Auth : ⏸️ REPORTÉ** — coût trop élevé / API non attachée
- **Phone Auth : ⏸️ REPORTÉ** — déjà configuré mais coût trop élevé
- **Abonnements : 🔴 À INTÉGRER**
- **iClan Payment API : 🔴 NON ATTACHÉE**
- **Career Brain : 🟡 construit ; validation E2E téléphone à poursuivre**
- **Recruiter : 🟡 construit ; parcours fonctionnel détaillé à valider**
- **Partner : 🟡 construit ; parcours fonctionnel détaillé à valider**

---

# 1. RÈGLE DE VÉRITÉ

### Statuts

- 🔴 **NON COMMENCÉ** — aucune implémentation significative.
- 🟡 **SPÉCIFIÉ / CONÇU** — défini dans la documentation, pas nécessairement codé.
- 🔧 **CODÉ** — présent dans le code mais pas encore validé.
- 🧪 **EN VALIDATION** — test réel en cours.
- ✅ **VALIDÉ** — parcours testé et accepté.
- 🚀 **DÉPLOYÉ** — présent sur l'environnement de production.
- ⏸️ **REPORTÉ** — volontairement gelé.
- ⚠️ **BLOQUÉ** — dépendance empêchant la progression.

**Une fonctionnalité peut avoir plusieurs dimensions.**
Exemple : `CODÉ + DÉPLOYÉ + NON VALIDÉ`.

---

# 2. ÉTAT DU PRODUIT ACTUEL

| Domaine | Code | Déploiement | Validation | État |
|---|---|---|---|---|
| Foundation / Next.js / PWA | 🔧 | 🚀 | 🧪 | 🟡 |
| Vercel | 🔧 | 🚀 | ✅ selon validation utilisateur | 🟢 |
| Supabase | 🔧 | 🚀 | 🧪 | 🟡 |
| Google/Gmail Auth | 🔧 | 🚀 | ✅ | 🟢 |
| WhatsApp Auth | 🔧 | — | — | ⏸️ |
| Phone Auth | 🔧 | — | — | ⏸️ |
| Profile Foundation | 🔧 | 🚀 | 🧪 | 🟡 |
| Career Brain | 🔧 | 🚀 | 🧪 | 🟡 |
| Career Score | 🔧 | 🚀 | 🧪 | 🟡 |
| Jobs / Discovery | 🔧 | 🚀 | 🧪 | 🟡 |
| Matching | 🔧 | — | — | 🟡 |
| Applications | 🔧 | — | — | 🟡 |
| Recruiter | 🔧 | 🚀 | 🧪 → ✅ | 🟢 |
| Partner | 🔧 | 🚀 | 🧪 | 🟡 |
| Abonnements | 🟡 | — | — | 🔴 |
| Payment Core | 🟡 | — | — | 🔴 |
| iClan | 🟡 | — | — | 🔴 |
| Interview AI | 🟡 | — | — | 🔴 |
| Learning Intelligence | 🟡 | — | — | 🔴 |
| Career GPS | 🟡 | — | — | 🔴 |
| Career Gap Engine | 🟡 | — | — | 🔴 |
| Opportunity Radar | 🟡 | — | — | 🔴 |
| Career Companion | 🟡 | — | — | 🔴 |
| Jobly Mobility | 🟡 | — | — | 🔴 |
| Location Intelligence | 🟡 | — | — | 🔴 |
| Campus | 🟡 | — | — | 🔴 |
| Communities | 🟡 | — | — | 🔴 |
| Events | 🟡 | — | — | 🔴 |
| Jobly ID / QR | 🟡 | — | — | 🔴 |
| Market Intelligence | 🟡 | — | — | 🔴 |
| Admin / Finance / Moderation | 🟡 | — | — | 🔴 |

---

# 3. CE QUI EST ACTUELLEMENT DANS LE CODE

**Note du 13/09/2026 : cette liste est un journal historique du 12/09/2026, elle était déjà incomplète à l'époque (`/recruiter/ats`, `/recruiter/candidatures`, `/recruiter/onboarding`, `/partner/payment`, `/partner/profile`, `/partner/referral` existaient déjà mais n'y figuraient pas). Elle n'est pas réécrite ici pour préserver l'historique — voir section 22 et `README.md` §24 pour l'inventaire exact et à jour des routes.**

Routes observées dans le ZIP C0.9.8 Recruiter/Partner :

### Core
- `/`
- `/ecosystem`
- `/dashboard`
- `/jobs` — 🔧 RECONSTRUITE le 12/09/2026 : consomme `/api/jobs` (liste réelle, filtres CDI/CDD/ville/télétravail, recherche, % de correspondance) et `/api/applications` (bouton "J'ai postulé", détection des offres déjà postulées). Non déployée/testée sur téléphone réel.
- `/candidatures` — 🔧 CRÉÉE le 12/09/2026 (spec 12.2) : consomme `/api/applications` (liste + compteurs) et `/api/applications/[id]` (ajout de preuve, date d'entretien, déclaration Acceptée/Refusée, respecte la règle de conflit recruteur). Non déployée/testée sur téléphone réel. Ajoutée à la navigation principale (`BottomNav`).
- `/career-brain`
- `/auth/callback`

### Recruiter
- `/recruiter`
- `/recruiter/profile`
- `/recruiter/jobs/[id]`

### Partner
- `/partner`

### Legal
- `/legal/terms`
- `/legal/privacy`

### APIs
- `/api/auth/whatsapp/request`
- `/api/auth/whatsapp/verify`
- `/api/profile`
- `/api/recruiter/profile`
- `/api/recruiter/jobs`
- `/api/recruiter/jobs/[id]`
- `/api/partner/profile`
- `/api/partner/commissions`
- `/api/jobs` — 🔧 CODÉE le 12/09/2026, non déployée/testée (calcul du % de correspondance, spec 12.1)
- `/api/applications` (GET liste + POST "j'ai postulé") — 🔧 CODÉE le 12/09/2026, non déployée/testée
- `/api/applications/[id]` (PATCH côté candidat : preuve, statut final, entretien) — 🔧 CODÉE le 12/09/2026, non déployée/testée
- `/api/recruiter/applications` (GET, marque "Vu" automatiquement à l'ouverture) — 🔧 CODÉE le 12/09/2026, non déployée/testée
- `/api/recruiter/applications/[id]` (PATCH côté recruteur : statut prévaut en cas de conflit) — 🔧 CODÉE le 12/09/2026, non déployée/testée

**Attention : les routes WhatsApp présentes ne signifient pas que le fournisseur WhatsApp est opérationnel.**

---

# 4. DATABASE / SUPABASE

Le ZIP actuel contient notamment :

```text
supabase/
├── PROFILE-FOUNDATION.sql
├── RECRUITER-PARTNER-FOUNDATION.sql
└── PRODUCTION-DEPLOYMENT.sql
```

Tables actuellement observées côté Supabase lors des dernières vérifications :

```text
Commission
Education
Experience
Partner
Profile
RecruiterJob
RecruiterProfile
Skill
User
```

Le Prisma schema contient également des modèles plus larges, notamment :

```text
User
Profile
Experience
Skill
Education
Company
Job
Match
Application
Subscription
Partner
Commission
QRShare
AuditLog
```

### Point de vigilance

Historique de divergence entre :
- Prisma schema ;
- SQL Supabase réellement exécuté ;
- modèle d'authentification Supabase.

**Ne jamais déclarer le schéma parfaitement synchronisé sans vérifier la base réelle.**

### Migration 20260912100000_matching_applications_v1 — 🔧 CODÉE, NON DÉPLOYÉE

Ajoutée le 12/09/2026 pour préparer le Matching V1 (spec 12.1) et le suivi de candidature (spec 12.2) :

- `Profile.targetCities[]`, `Profile.contractPreferences[]`, `Profile.remotePreference` ;
- `Job.remoteMode`, `Job.minExperienceYears` ;
- `Application.proofUrl`, `Application.viewedAt`, `Application.interviewAt`, `Application.statusSource`.

Le mapping des statuts de la spec 12.2 réutilise l'enum `ApplicationStatus` existant sans le modifier : `DISCOVERED`→Brouillon, `SUBMITTED`→En attente, `ACKNOWLEDGED`→Vu, `INTERVIEW`→Entretien, `OFFER`/`REJECTED`→Acceptée/Refusée.

**Non exécutée sur la base réelle.** À valider avec `npm run db:validate` puis `db:migrate:deploy` avant tout usage en API.

### Migration 20260912110000_recruiterjob_unification — 🔧 CODÉE, NON DÉPLOYÉE

**Point de vigilance découvert et résolu le 12/09/2026 :** `RecruiterJob` (offres publiées par un recruteur JOBLY) existait uniquement en SQL brut, sans modèle Prisma, sans aucun lien avec `Application`. Le code Recruiter le disait lui-même honnêtement (`app/recruiter/page.tsx`) : *"les vues et candidatures par offre ne sont pas encore affichées ici"*.

**Décision du fondateur (12/09/2026) :** les candidatures portent sur les 2 sources (`Job` Discovery ET `RecruiterJob`), l'écran Offres mélange les deux.

Ajouté par cette migration :
- Modèle Prisma `RecruiterJob` (mappe la table SQL existante) + `remoteMode`/`minExperienceYears` pour un calcul de matching cohérent avec `Job` ;
- `Application.jobId` devient optionnel, ajout de `Application.recruiterJobId` ;
- Contrainte : exactement une des deux sources par candidature (jamais les deux, jamais aucune).

**Non exécutée sur la base réelle.**

---

# 5. AUTHENTIFICATION — DÉCISIONS FIGÉES

## Google/Gmail

**Statut : ✅ VALIDÉ**

Le parcours Google OAuth fonctionne sur l'environnement de production selon la validation utilisateur.

## WhatsApp

**Statut : ⏸️ REPORTÉ**

Décision :
- coût jugé trop élevé ;
- API/fournisseur non attaché.

Ne pas réactiver ou remplacer le provider sans nouvelle décision.

## Numéro de téléphone

**Statut : ⏸️ REPORTÉ**

Décision :
- configuration déjà réalisée ;
- coût jugé trop élevé.

Le code/configuration existants doivent être conservés tant qu'aucune décision contraire n'est prise.

## E-mail / mot de passe

Le code historique contient un parcours téléphone/e-mail + mot de passe. La présence du code ne vaut pas validation actuelle. Toute réactivation doit être testée séparément.

---

# 6. CAREER BRAIN

## État

🔧 **CODÉ**
🧪 **VALIDATION E2E À POURSUIVRE**

Fonctions actuellement présentes/construites :
- profil ;
- objectif ;
- expériences ;
- compétences ;
- formations ;
- sauvegarde ;
- Career Score.

### Validation attendue

```text
Google Login
 ↓
Dashboard
 ↓
Career Brain
 ↓
Saisie
 ↓
Sauvegarde
 ↓
Reconnexion
 ↓
Données retrouvées
```

Ne pas déclarer le Career Brain totalement validé tant que le parcours réel n'a pas été testé.

## 6.1 Spécification technique — Onboarding Career Brain (4 étapes, V1)

*Rédigée le 12/09/2026, sur la base d'une maquette de référence issue du pack Journey. Cette maquette montre un onboarding en 3 étapes ; il en faut 4 pour couvrir les besoins du Matching (spec 12.1).*

### Étapes de l'onboarding
1. **Profil** — Nom, Ville (résidence actuelle), Quartier. *(déjà conforme à la maquette de référence)*
2. **Objectifs** *(nouvel onglet, n'existait pas comme étape distincte dans la maquette)* :
   - Métier(s) ciblé(s)
   - Ville(s) souhaitée(s) pour un emploi — **champ distinct de la ville de résidence**, plusieurs villes possibles (pensé pour s'articuler avec Jobly Mobility plus tard)
   - Type de contrat souhaité — **plusieurs choix possibles** (CDI et/ou CDD)
   - Préférence télétravail (oui / non / peu importe)
3. **Compétences** — tags ajoutables/supprimables (ex : Python, Marketing digital, SQL...). *(conforme à la maquette de référence)*
4. **Score** — Career Score, calcul déjà existant, **non modifié par cette spec**.

### Expériences (années d'expérience pour le Matching)
Le champ "années d'expérience" requis par le Matching (spec 12.1) n'est **pas** ressaisi à la main : il est calculé automatiquement à partir des expériences déjà saisies dans le Career Brain (poste, entreprise, dates — fonction déjà existante d'après le code actuel).

**Règle de calcul simple pour la V1 :** années d'expérience = (date d'aujourd'hui − date de début de la première expérience professionnelle renseignée), arrondi à l'année inférieure. Pas de gestion fine des périodes de chevauchement ou d'interruption en V1 — à affiner plus tard si nécessaire.

### Point HORS PÉRIMÈTRE — CV avec extraction automatique (Gemini IA)
La maquette de référence montre un bloc "Déposez votre CV ici — Extraction automatique via Gemini IA". **Cette fonctionnalité n'est pas incluse dans cette spec.** Décision du 12/09/2026 : le coût réel de l'extraction Gemini par utilisateur doit être chiffré avant toute décision de la construire (voir section 17, action ajoutée). Tant que ce chiffrage n'est pas fait, l'écran Career Brain V1 ne doit pas inclure ce bloc.

### Critère de validation (Definition of Done)
Un candidat de test doit pouvoir : compléter les 4 étapes → se déconnecter → se reconnecter → retrouver toutes ses données, y compris ses années d'expérience recalculées automatiquement. Testé sur téléphone réel.

---

# 7. RECRUITER

## État

🔧 **CODÉ**
🚀 **PRÉSENT SUR VERCEL**
🧪 **VALIDATION E2E À POURSUIVRE**

Construit :
- profil Recruiter ;
- fiche entreprise ;
- création d'offre ;
- publication d'offre ;
- liste/détail des offres ;
- API Recruiter ;
- fondation Supabase Recruiter.

### Parcours de validation

```text
/ecosystem
 ↓
bulle Recruiter
 ↓
dashboard Recruiter
 ↓
fiche entreprise
 ↓
publier une offre
 ↓
retrouver l'offre dans la liste
 ↓
ouvrir la fiche
```

La construction Recruiter est une **déviation consciente et validée** de l'ancien ordre de travail.

Ne pas supprimer cette fonctionnalité sous prétexte que l'ancien `Statut.md` demandait de ne pas encore y toucher.

---

# 8. PARTNER

## État

🔧 **CODÉ**
🚀 **PRÉSENT SUR VERCEL**
🧪 **VALIDATION E2E À POURSUIVRE**

Construit :
- dashboard Partner ;
- code de parrainage ;
- commissions/fondation ;
- moyen de paiement/payout ;
- API Partner ;
- tables Supabase Partner/Commission.

### Parcours de validation

```text
/ecosystem
 ↓
bulle Partner
 ↓
dashboard Partner
 ↓
vérifier code de parrainage
 ↓
copier le lien
 ↓
enregistrer un moyen de paiement
```

---

# 9. ABONNEMENTS

## État

🔴 **À INTÉGRER**

La page / le parcours d'abonnement n'est pas encore intégré au produit actuel.

### Conception cible

```text
Plans
 ↓
Choix du plan
 ↓
Subscription
 ↓
Payment
 ↓
Confirmation
 ↓
Entitlements
 ↓
Activation Premium
```

Hypothèse tarifaire historique :
- 1 000 FCFA/mois ;
- 3 000 FCFA/an.

À conserver comme hypothèse jusqu'à revalidation économique.

---

# 10. PAYMENT CORE / iCLAN

## État

🔴 **NON INTÉGRÉ**

La documentation prévoit un Payment Core abstrait.

iClan/Eduklan est la frontière fournisseur retenue, mais **l'intégration live n'est pas encore considérée comme production**.

### Règles

```text
CREATED
 ↓
PENDING
 ↓SUCCESSFUL / FAILED ↓
REFUNDED
```

Obligatoire :
- external_id ;
- idempotence ;
- confirmation serveur ;
- webhook sécurisé ;
- journalisation ;
- réconciliation ;
- séparation UAT / production.

Ne jamais simuler une réussite de paiement en production comme si elle provenait d'iClan.

---

# 11. VISION 20/20 — BACKLOG STRATÉGIQUE

Les fonctionnalités suivantes sont désormais **validées comme direction produit**, mais ne doivent pas être présentées comme déjà construites.

## Career Intelligence

🔴/🟡 :
- Career Twin ;
- Career GPS ;
- Career Gap Engine ;
- Career Readiness ;
- Seniority Readiness ;
- Decision Engine ;
- Next Best Action.

## Opportunity Intelligence

- Opportunity Score ;
- Opportunity Radar ;
- Application Intelligence ;
- Career Feedback Loop.

## Career Performance

- Interview AI ;
- Interview Memory ;
- Learning Intelligence ;
- Portfolio AI ;
- Career Companion.

## Mobility

- Mobility Intelligence ;
- Location Intelligence ;
- Mobility Fit ;
- Destination Match ;
- Mobility Planner ;
- logement ;
- transport ;
- installation ;
- settlement.

## Ecosystem

- Recruiter Intelligence ;
- Recruit + Move ;
- Partner / Career Ambassador ;
- Campus ;
- Communities ;
- Events ;
- Jobly ID / QR.

## Market Intelligence

- Skills Demand Radar ;
- Salary Intelligence ;
- Talent Intelligence ;
- Employer Intelligence ;
- scénarios de carrière/marché.

---

# 12. PROCHAINE LOGIQUE DE CONSTRUCTION

**Mise à jour du 12/09/2026 (soir) : réordonnancement décidé par le fondateur.**
Avant toute brique économique (abonnements/paiement), on construit et on valide une **boucle de valeur minimale pour le candidat** : proposer des emplois pertinents et permettre d'y postuler. Tant que cette boucle n'existe pas, il n'y a rien de concret à faire payer, et Recruiter/Partner restent des briques annexes sans centre.

### Priorité immédiate

## P0 — Stabiliser et fermer les fondations déjà construites

1. Vérifier build local :
```bash
npm install
npm run typecheck
npm run build
```

2. Tester sur téléphone réel :
- Google Auth ;
- Career Brain ;
- Recruiter ;
- Partner.

3. Corriger uniquement les erreurs observées.

## P1 — Boucle de valeur minimale : Matching + Applications (simple, pas d'IA générative)

*Nouvelle priorité — anciennement P3, remontée par décision du 12/09/2026.*

4. **Matching simple, par règles** : associer une offre au profil selon des critères explicites (métier ciblé, localisation, niveau d'expérience) — pas de score IA sophistiqué à ce stade, juste "cette offre correspond à ce que tu cherches".
5. **Liste des offres proposées** : un écran qui affiche ces offres au candidat, triées par pertinence simple.
6. **Applications** : un candidat peut marquer "j'ai postulé" / suivre le statut d'une candidature (même sans automatisation).
7. **Test réel** : un candidat de test doit pouvoir se connecter, voir des offres pertinentes, et suivre au moins une candidature de bout en bout.

**Ne pas** ajouter d'IA générative, de scoring sophistiqué, ou d'Opportunity Score à ce stade — la version simple doit d'abord prouver que la boucle a de la valeur.

## PISTE PARALLÈLE — 3 fonctionnalités IA gratuites (décision du 12/09/2026, soir)

**Décision du fondateur :** construire Career AI (assistant conversationnel), Mon CV optimisé par IA, et Formations gratuites recommandées **en parallèle du P1**, pas après. **Gratuites pour tous les utilisateurs pour l'instant** (Abonnements/Premium pas encore prêt — voir P2).

**Point de vigilance assumé :** sans verrouillage Premium, ces fonctions sont accessibles à 100% des utilisateurs, pas seulement des payants — c'est le scénario de coût le plus élevé possible, pas le plus prudent. Décision prise en connaissance de cause.

**Règle non négociable, aucune exception :** pour chacune des 3 fonctions, le chiffrage du coût réel par utilisateur (règle Free-First IA, section 17) doit être fait **avant** d'écrire la moindre ligne de code IA. Le chiffrage Gemini CV est déjà en attente (section 17) ; il en faut un pour Career AI et un pour Formations.

- **Career AI** : assistant conversationnel, spec technique à rédiger.
- **Mon CV optimisé par IA** : dépend du chiffrage Gemini déjà en attente (section 17).
- **Formations gratuites recommandées** : nécessite en plus un catalogue réel de formations à sourcer (pas seulement du code) — voir section 12.4.

Tant qu'une des 3 fonctions n'est pas chiffrée + codée + testée, elle reste **non cliquable** sur le dashboard réel (voir section 12.4) — jamais un bouton qui mène nulle part.

## 12.1 Spécification technique — Écran "Offres" (Matching V1 simple)

*Rédigée le 12/09/2026, sur la base d'une maquette de référence issue du pack Journey. Cette maquette est une inspiration visuelle — les chiffres qu'elle affiche (ex : "12 543 offres", "95% match") sont illustratifs, pas des valeurs réelles à reproduire.*

### Objectif
Montrer au candidat une liste d'offres réelles (issues de la brique Discovery déjà ingérée), triées par pertinence, avec un score de correspondance simple, explicable et honnête — pas une prédiction IA.

### Données nécessaires côté candidat (Career Brain)
- Métier(s) ciblé(s)
- Ville souhaitée
- Type de contrat souhaité (CDI / CDD)
- Préférence télétravail (oui / non / peu importe)
- Années d'expérience du candidat

### Données nécessaires côté offre (Jobs / Discovery)
- Intitulé du poste
- Ville
- Type de contrat
- Modalité télétravail (oui / non / partiel)
- Expérience minimale requise (en années)
- Entreprise (nom, logo ou initiale)

### Règle de calcul du % de correspondance (5 critères, pondération égale)
1. **Métier** : correspond si l'intitulé du poste contient ou correspond au métier ciblé → 1 point ou 0.
2. **Ville** : correspond si la ville de l'offre = ville souhaitée → 1 point ou 0.
3. **Contrat** : correspond si le type de contrat de l'offre = celui souhaité → 1 point ou 0.
4. **Télétravail** : 1 point si l'offre correspond exactement à la préférence ; 0,5 point si l'offre propose "partiel" et que le candidat veut du télétravail ; 0 sinon.
5. **Expérience** : correspond si les années d'expérience du candidat ≥ minimum requis par l'offre → 1 point ou 0 (avoir plus d'expérience que le minimum ne pénalise jamais).

**% de correspondance = (somme des points / 5) × 100**, arrondi à l'entier le plus proche.

*Exemple : métier ✅ (1) + ville ✅ (1) + contrat ✅ (1) + télétravail partiel (0,5) + expérience ✅ (1) = 4,5/5 = 90%.*

### Filtres affichés (en-tête de l'écran)
- Type de contrat (CDI / CDD)
- Ville
- Télétravail

*(Les mêmes trois filtres que la maquette de référence ; pas de filtre supplémentaire en V1.)*

### Contenu de chaque carte d'offre
- Initiale ou logo de l'entreprise
- Nom de l'entreprise
- Intitulé du poste
- Ville
- Type de contrat + modalité télétravail
- Badge de % de correspondance (calculé comme ci-dessus)
- Flèche vers le détail de l'offre

### Compteur en haut de liste
Afficher le **nombre réel** d'offres actuellement disponibles dans la base (issu de Discovery) — jamais un nombre inventé ou approximatif.

### Tri de la liste
Par % de correspondance décroissant.

### Explicitement HORS PÉRIMÈTRE de cette version
- Pas de scoring IA générative ou de pondération variable selon l'importance des critères.
- Pas d'Opportunity Score avancé (réservé à la Phase 4 / P4 d'Opportunity Intelligence).
- Pas de pagination infinie ni de recommandations personnalisées au-delà des 5 critères ci-dessus.
- Pas de bouton "Postuler automatiquement" — seulement l'accès au détail de l'offre (le suivi de candidature "j'ai postulé" est une brique séparée, voir P1, point 6).

### Critère de validation (Definition of Done)
Un candidat de test, avec un profil Career Brain rempli, doit pouvoir : ouvrir l'écran Offres → voir des offres réelles avec un % cohérent avec son profil → filtrer par contrat/ville/télétravail → ouvrir le détail d'une offre. Testé sur téléphone réel, pas seulement en local.

---

## 12.2 Spécification technique — Écran "Candidatures" (Suivi V1 simple)

*Rédigée le 12/09/2026, sur la base d'une maquette de référence issue du pack Journey.*

### Objectif
Permettre au candidat de suivre l'état de ses candidatures, avec des statuts fiables — mis à jour manuellement par le candidat ET par le recruteur (déjà présent dans l'espace Recruiter existant), sans automatisation IA.

### Statuts, dans l'ordre du parcours
1. 🟠 **En attente** — dès que le candidat a joint une preuve de candidature (voir ci-dessous). Le recruteur peut aussi confirmer la réception depuis son espace Recruiter.
2. 🔵 **Vu** — automatique, dès qu'un recruteur ouvre la candidature dans son espace Recruiter existant (aucune nouvelle brique à construire, juste enregistrer l'horodatage de première ouverture).
3. 🟣 **Entretien** — une date est renseignée manuellement, par le candidat ou par le recruteur.
4. ✅ **Acceptée** / ❌ **Refusée** — statut final. Le candidat peut le déclarer lui-même, **mais si le recruteur renseigne un résultat depuis son espace, c'est cette valeur qui prévaut** en cas de différence.

### Preuve de candidature (point 1)
- Quand le candidat clique "j'ai postulé" (depuis l'écran Offres), l'app demande une preuve : capture d'écran ou photo de la confirmation (e-mail, message).
- Tant qu'aucune preuve n'est jointe : statut **Brouillon**, non compté dans les statistiques.
- Dès qu'une preuve est jointe : statut **En attente**, avec tag "Preuve vérifiée" + date/heure.
- "Vérifiée" signifie ici : un fichier a bien été joint par le candidat — **pas** une vérification automatique du contenu par IA. Pas d'analyse d'image en V1.

### Compteurs en haut de l'écran
- **Envoyées** : nombre de candidatures au statut En attente ou au-delà (pas les Brouillons).
- **Vues** : nombre de candidatures au statut Vu ou au-delà.
- **Entretien** : nombre de candidatures au statut Entretien.
- Tous calculés automatiquement à partir des statuts réels — jamais un chiffre saisi à la main.

### Contenu de chaque carte de candidature
- Logo/initiale entreprise, nom entreprise
- Intitulé du poste
- Ville, type de contrat, modalité télétravail
- Badge de statut (couleur selon la liste ci-dessus)
- Ligne de détail contextuelle : "Preuve vérifiée · [date]" / "Consultée le [date]" / "Entretien prévu · [date]"
- Flèche vers le détail de la candidature

### Tri
Par défaut : les candidatures les plus récemment mises à jour en premier. Un bouton "Trier" permet de changer l'ordre (par date de candidature, par statut).

### Explicitement HORS PÉRIMÈTRE de cette version
- Pas de vérification automatique du contenu de la preuve (OCR, IA de lecture d'image).
- Pas de notification automatique au recruteur ni de relance automatisée.
- Pas d'estimation de délai de réponse ni de prédiction IA sur les chances de succès.

### Règle de conflit candidat/recruteur
Si le candidat déclare un statut final (Acceptée/Refusée) et que le recruteur déclare un statut différent depuis son espace, **le statut du recruteur remplace celui du candidat**, avec une mention visible de la source ("Confirmé par l'entreprise").

### Critère de validation (Definition of Done)
Un candidat de test doit pouvoir : postuler depuis l'écran Offres → joindre une preuve → voir le statut passer à "En attente" → qu'un compte recruteur de test ouvre cette candidature dans son espace existant → voir le statut du candidat passer automatiquement à "Vu". Testé sur téléphone réel pour le candidat, testé sur l'espace Recruiter existant pour la partie recruteur.

---

## 12.4 Spécification technique — Dashboard / Accueil (V1)

*Rédigée le 12/09/2026, sur la base d'une maquette de référence issue du pack Journey.*

### Éléments réutilisant des specs déjà écrites (pas de nouvelle logique)
- **En-tête** : "Bonjour [Prénom]" (donnée du profil Career Brain), tagline produit fixe.
- **Barre de recherche** : tape un poste → renvoie vers l'écran Offres (12.1) avec la recherche pré-remplie.
- **Raccourci "Offres"** : affiche le nombre réel d'offres disponibles (jamais un chiffre inventé comme "+12 500").
- **Raccourci "Mes candidatures"** : affiche le nombre réel de candidatures du candidat (calculé comme en 12.2).
- **"Match global" (ex : 92%)** : moyenne du % de correspondance (formule 12.1) des 3 meilleures offres du candidat. Pas un nouveau calcul — juste une moyenne de ce qu'on calcule déjà.
- **"Opportunités recommandées"** : les 3 offres au % de correspondance le plus élevé (même logique que l'écran Offres, 12.1), affichées ici en aperçu avec un lien "Voir tout" vers l'écran Offres complet.

### Éléments nouveaux — les 3 fonctions IA (piste parallèle, voir section 12 ci-dessus)
- **Raccourci "Career AI"** : assistant conversationnel. Spec technique détaillée à rédiger séparément. Reste non cliquable tant que non codé/testé.
- **Raccourci "Mon CV"** : optimisation de CV par IA. Dépend du chiffrage Gemini (section 17). Reste non cliquable tant que non chiffré/codé/testé.
- **Bandeau "Boostez vos compétences" (formations gratuites)** : nécessite un chiffrage IA ET un catalogue réel de formations (contenu à sourcer, pas seulement du code — à clarifier séparément : formations internes ou liens vers des plateformes externes gratuites). Reste masqué tant que le contenu et le chiffrage ne sont pas prêts.

### État transitoire (tant que les 3 fonctions IA ne sont pas prêtes)
Les 3 blocs restent visibles sur le dashboard (décision du fondateur, section 12) mais affichent un badge "Bientôt disponible" et ne sont pas cliquables, pour ne jamais exposer un lien mort à un candidat réel.

### Critère de validation (Definition of Done)
Un candidat de test doit voir, après connexion : son prénom réel, un nombre réel d'offres et de candidatures, un % de match global cohérent avec ses 3 meilleures offres, et les 3 blocs IA soit fonctionnels soit clairement marqués "Bientôt disponible" — jamais un lien cassé. Testé sur téléphone réel.

---

### P2 — Finaliser les fondations économiques

*Anciennement P1 — repoussée après P1 par décision du 12/09/2026.*

8. Concevoir/intégrer page Abonnements.
9. Définir Payment Core.
10. Préparer le contrat iClan sans prétendre à une intégration live avant disponibilité des éléments fournisseur.
11. Définir les Entitlements Premium.

### P3 — Transformer Career Brain en Career OS minimal

*Anciennement P2.*

12. Career Goals.
13. Career Gap.
14. Career Roadmap / GPS.
15. Readiness.
16. Next Best Action.

### P4 — Opportunity Intelligence avancée

*Anciennement P3, partie avancée — le socle simple de Matching/Applications est maintenant en P1.*

17. Matching explicable (score détaillé).
18. Opportunity Score.
19. Feedback Loop.

### P5 — AI Career Agent

20. Interview AI.
21. Learning Intelligence.
22. Application Copilot.
23. Career Companion.

### P6 — Mobility

24. Location Intelligence.
25. Mobility Fit.
26. Mobility Planner.
27. Jobly Mobility.

---

# 13. CE QUI NE DOIT PAS ÊTRE FAIT MAINTENANT SANS NOUVEL ARBITRAGE

- développer Abonnements ou Payment Core avant que Matching + Applications (version simple) soit testé de bout en bout par un candidat réel (décision du 12/09/2026) ;
- coder la moindre ligne d'IA pour Career AI, Mon CV, ou Formations gratuites avant d'avoir chiffré le coût réel par utilisateur de chacune (décision du 12/09/2026, soir — voir section 12 et section 17) ;
- rendre cliquable un des 3 blocs IA du dashboard tant qu'il n'est pas codé et testé (voir 12.4) ;
- remplacer Google Auth ;
- réactiver WhatsApp ;
- imposer le SMS payant ;
- brancher un fournisseur de paiement fictif ;
- déclarer iClan production sans test ;
- créer un second modèle de données concurrent ;
- refaire Recruiter ou Partner ;
- supprimer le Career Brain actuel ;
- modifier la charte simplement pour ajouter une fonctionnalité ;
- créer des écrans « IA » sans moteur métier ;
- acheter une API IA payante sans analyse de coût.

---

# 14. DESIGN — DÉCISIONS ACTUELLES

Palette :

```text
Blue       #2563EB
Yellow     #FBBF24
Green      #10B981
Purple     #8B5CF6
Orange     #F97316
Navy       #16254A
White      #FFFFFF
```

Principes :
- mobile-first ;
- PWA ;
- plein écran ;
- haute lisibilité ;
- cartes arrondies ;
- beaucoup d'espace ;
- gradients sobres ;
- gradients surtout marque/IA/héro ;
- animations non bloquantes ;
- Jakarta Sans ou équivalent géométrique.

**Le design actuel ne doit pas être sacrifié à la logique backend.**

---

# 15. PRINCIPES PRODUIT FIGÉS

1. JOBLY n'est pas un job board.
2. Le Career Brain/Career Twin est le centre du Career OS.
3. JOBLY doit parfois dire « ne postule pas ».
4. Les recommandations doivent conduire à des actions.
5. L'IA ne doit jamais inventer les faits professionnels.
6. Les scores importants doivent être explicables.
7. Free-first.
8. Mobile-first.
9. La mobilité est une composante de carrière, pas un simple service de déménagement.
10. Recruiter, Partner et Talent appartiennent au même écosystème.
11. Les interactions doivent alimenter le Career OS lorsque cela est pertinent et autorisé.
12. Une fonctionnalité codée n'est pas une fonctionnalité validée.

---

# 16. RÈGLE DE CONCEPTION DES NOUVEAUX ÉCRANS

Avant de coder un nouvel écran, répondre dans cet ordre :

```text
1. Quel problème résout-il ?
2. Quel acteur l'utilise ?
3. Quel moteur JOBLY l'alimente ?
4. Quelles données utilise-t-il ?
5. Quelle décision/action permet-il ?
6. Quelle donnée/observation renvoie-t-il au Career OS ?
7. Quelles dépendances possède-t-il ?
8. Comment sera-t-il testé ?
```

Si ces réponses ne sont pas claires, **ne pas coder l'écran.**

---

# 17. RÈGLE FREE-FIRST IA

Toute nouvelle fonction IA doit commencer par :

```text
RÈGLES / SCORING DÉTERMINISTE
        ↓
OPEN SOURCE / GRATUIT
        ↓
QUOTAS GRATUITS
        ↓
FALLBACK
        ↓
API PAYANTE SI NÉCESSAIRE
```

Avant une API payante :
- estimer le coût/user ;
- comparer au prix Premium ;
- prévoir un fallback ;
- documenter la limite.

### Action en attente — 12/09/2026

**Chiffrer le coût réel de l'extraction de CV via Gemini IA (coût par upload, coût par utilisateur actif) avant de décider si ce bloc rejoint l'onboarding Career Brain (voir section 6.1).** Tant que ce chiffrage n'est pas fait, ne pas coder cette fonctionnalité.

---

# 18. CRITÈRE DE « TERMINÉ »

Une brique n'est pas terminée parce que :
- le fichier existe ;
- la route répond ;
- le build passe ;
- l'écran paraît correct.

Elle est terminée lorsqu'on dispose de :

```text
CODE
+
BUILD
+
ENVIRONMENT
+
PARCOURS RÉEL
+
TEST
+
VALIDATION
```

---

# 19. INSTRUCTION DE REPRISE

Toute IA qui reprend JOBLY doit :

1. lire `README.md` ;
2. lire ce `Statut.md` ;
3. inspecter le code actuel ;
4. rechercher les décisions historiques pertinentes ;
5. identifier les dépendances ;
6. ne pas repartir de zéro ;
7. ne pas créer une stratégie concurrente ;
8. modifier uniquement ce qui est nécessaire ;
9. tester ;
10. mettre à jour ce fichier avec le résultat réel.

### Prompt court de reprise

> **Tu reprends JOBLY 20/20. Lis README.md et Statut.md intégralement avant toute action. JOBLY est un Career Operating System, pas un simple Job Board. Le Career Brain/Career Twin est le centre. Respecte toutes les décisions validées. Ne confonds jamais codé, déployé et validé. Inspecte le code avant de modifier. Ne recommence rien qui existe déjà. Google/Gmail est validé ; WhatsApp et téléphone sont reportés. Recruiter et Partner sont construits. Abonnements et Payment/iClan restent à intégrer. Travaille selon les dépendances du Career OS et mets à jour Statut.md après chaque évolution significative.**

---

# 20. JOURNAL DE CONTINUITÉ — 12/09/2026

### Décisions majeures consolidées

- Vision JOBLY élevée au niveau **Career Operating System**.
- Career Brain renforcé conceptuellement en **Career Twin**.
- Career GPS / Career Gap / Readiness adoptés comme moteurs structurants.
- Interview AI et Learning Intelligence intégrés à la trajectoire.
- Opportunity Radar et Application Feedback Loop adoptés.
- Jobly Mobility considéré comme un moteur de carrière complet.
- Location Intelligence considérée comme couche transversale.
- Recruiter évolue vers Recruiter Intelligence / Recruit + Move.
- Partner évolue vers Career Network / Career Ambassador.
- Abonnements reconnus comme écran/brique encore manquant.
- Payment Core doit rester abstrait vis-à-vis d'iClan.
- Stratégie **free-first** confirmée.
- Méthode de conception : **moteur → données → action → écran**, et non écran isolé.

### Décision complémentaire — 12/09/2026 (soir)

**Réordonnancement de la construction : Matching + Applications (version simple) passe avant Abonnements/Payment Core.**
Raison donnée par le fondateur : construire la boucle de valeur pour le candidat avant de construire la capacité à le faire payer. Recruiter et Partner restent en l'état (déjà codés), mais aucune nouvelle brique économique ne démarre avant que cette boucle simple soit testée par un candidat réel. Voir section 12.

### Décision complémentaire — 12/09/2026 (reprise Dashboard, écran 10)

**Career AI, Mon CV et Formations gratuites recommandées deviennent des fonctionnalités Premium** (et non gratuites pour tous comme décidé plus tôt le 12/09 — voir section 12, contredit et remplace ce point précis). Elles sont codées maintenant, verrouillées (badge Premium 🔒, clic → écran Abonnements même en placeholder), sans logique IA réelle branchée tant que le chiffrage (section 17) n'est pas fait. Implication : un écran Abonnements minimal doit exister pour que le clic sur le cadenas ne mène pas à un lien mort.

**Moteur de Matching (P1) construit en même temps que l'écran Dashboard**, plutôt qu'avant. Migration DB `20260912100000_matching_applications_v1` codée (voir section 4) pour supporter le calcul du % de correspondance (12.1) et le suivi de candidature (12.2) — non encore déployée sur la base réelle.
**Règle de gouvernance ajoutée :** à chaque codage ou information pertinente, mettre à jour ce `Statut.md` et le `README.md` dans la foulée — pas seulement en fin de session.
**`/api/jobs` codée** (12/09/2026) : GET qui calcule le % de correspondance (5 critères pondération égale, spec 12.1) à partir du profil réel et retourne le nombre réel d'offres actives (`totalActive`, jamais filtré). Non déployée, non testée sur téléphone réel.

**Divergence RecruiterJob/Job découverte et arbitrée** (12/09/2026) : les candidatures couvrent les 2 sources d'offres (décision du fondateur). Migration `20260912110000_recruiterjob_unification` codée. `/api/jobs` fusionne désormais Discovery + RecruiterJob dans une seule liste triée par % de correspondance.

**`/api/applications` + `/api/applications/[id]` + `/api/recruiter/applications` + `/api/recruiter/applications/[id]` codées** (12/09/2026) selon la spec 12.2 : création "j'ai postulé" (Brouillon sans preuve, En attente avec preuve), statut "Vu" automatique dès qu'un recruteur ouvre la liste de ses candidatures reçues, règle de conflit candidat/recruteur (le recruteur prévaut). Non déployées, non testées sur téléphone réel ni avec un compte recruteur réel.

### Suite — 12/09/2026 (soir, écrans Offres/Candidatures)

**Écrans `/app/jobs` et `/app/candidatures` codés et branchés sur les API réelles** (`/api/jobs`, `/api/applications`, `/api/applications/[id]`), qui étaient codées mais non consommées par aucune interface. `/jobs` affiche désormais la vraie liste (Discovery + RecruiterJob fusionnés), le % de correspondance, des filtres fonctionnels, et un bouton "J'ai postulé". `/candidatures` (nouvel écran, ajouté à `BottomNav`) affiche les compteurs réels (envoyées/vues/entretien) et permet au candidat de joindre une preuve, déclarer une date d'entretien, ou un statut final — en respectant la règle de conflit (le recruteur prévaut).

**Non testé sur téléphone réel, ni avec les migrations `matching_applications_v1` et `recruiterjob_unification` déployées sur la base réelle** — ces migrations restent un préalable bloquant avant tout test de bout en bout (voir section 4). Sans elles, les colonnes utilisées par ces écrans (`targetCities`, `contractPreferences`, `remoteMode`, `proofUrl`, etc.) n'existent pas encore en base.

**Suite immédiate (même session) :** le pendant recruteur a aussi été branché — `/app/recruiter` affiche désormais un compteur de candidatures reçues par offre (avec badge "nouvelle(s)" pour les non vues), et `/app/recruiter/jobs/[id]` affiche la liste des candidatures reçues pour cette offre précise avec les actions recruteur (`/api/recruiter/applications`, `/api/recruiter/applications/[id]`) : fixer une date d'entretien, déclarer Acceptée/Refusée. Le bandeau "honnête par défaut" qui disait ces données absentes a été retiré/mis à jour en conséquence. La boucle candidat ↔ recruteur est donc entièrement câblée côté code.

**Construction des écrans terminée pour cette itération.** Prochaine étape obligatoire avant tout test : déployer les migrations `matching_applications_v1` et `recruiterjob_unification` sur la base Supabase réelle (`npm run db:validate` puis `db:migrate:deploy`). Aucun test en production ne doit avoir lieu avant ce déploiement — décision du fondateur, voir plus haut.

### Décision de gouvernance

**Ne plus développer JOBLY comme une succession d'écrans indépendants.**

Chaque nouvel écran doit appartenir à un moteur du Career OS et participer à la boucle :

```text
COMPRENDRE
 ↓
DIAGNOSTIQUER
 ↓
RECOMMANDER
 ↓
AGIR
 ↓
MESURER
 ↓
APPRENDRE
 ↓
AMÉLIORER LE CAREER TWIN
```

---

# 21. ÉTAT FINAL DE RÉFÉRENCE

```text
JOBLY 20/20

FOUNDATION             🟡
AUTH GOOGLE            ✅
AUTH PHONE             ⏸️
AUTH WHATSAPP          ⏸️
CAREER BRAIN           🧪
RECRUITER              🧪
PARTNER                🧪
SUBSCRIPTIONS          🔴
PAYMENT CORE           🔴
ICLAN                  🔴
MATCHING               🔴
APPLICATIONS           🔴
CAREER GPS             🔴
CAREER GAP             🔴
READINESS              🔴
INTERVIEW AI           🔴
LEARNING INTELLIGENCE  🔴
CAREER COMPANION       🔴
JOBLY MOBILITY         🔴
LOCATION INTELLIGENCE  🔴
CAMPUS                 🔴
COMMUNITIES            🔴
EVENTS                 🔴
JOBLY ID / QR          🔴
MARKET INTELLIGENCE    🔴
```

**Ceci est l'état de continuité de référence au 12/09/2026.** (Voir section 22 pour les corrections de navigation du 13/09/2026, qui s'y superposent sans le remplacer.)

---

# 22. JOURNAL DE CONTINUITÉ — 13/09/2026 — AUDIT 360° NAVIGATION

## Contexte

Demande du fondateur : "Audit 360° de toute l'application JOBLY. Objectif : 0 bouton mort." Audit réalisé par lecture exhaustive du code source (`app/**/page.tsx`, tous les composants partagés), sans exécution du build ni test sur téléphone réel (environnement d'audit sans accès réseau). Rapport complet livré séparément : **`AUDIT-360-JOBLY-13-09-2026.md`** — à conserver, il contient le détail des 27 constats, le tableau croisé fonctionnalité existante/non-existante par écosystème (Talent/Recruiter/Partner), et la priorisation P0/P1/P2.

## Corrections P0 appliquées le 13/09/2026

| # | Correction | Fichier(s) touché(s) |
|---|---|---|
| 1 | Lien "Candidatures" de l'écran Écosystème corrigé (`/jobs` → `/candidatures`, doublonnait avec "Offres") | `app/ecosystem/page.tsx` |
| 2 | Lien "Profil" de l'écran Écosystème corrigé (`/dashboard` → `/career-brain`, `/dashboard` est l'Accueil, pas un profil) | `app/ecosystem/page.tsx` |
| 3 | Bouton "Voir tout →" (candidats recommandés, Dashboard Recruiter) retiré, avec la section de données fictives qui l'accompagnait (3 candidats codés en dur : Amina Diallo, Paul Nkomo, Claire Mbarga — jamais réels, aucune API derrière) | `app/recruiter/page.tsx` |
| 4 | Bouton "✨ Générer avec IA" (création d'offre) retiré, remplacé par un badge désactivé explicite avec info-bulle | `app/recruiter/jobs/[id]/page.tsx` |
| 5 | `BottomNav` ajoutée (absente auparavant — navigation cassée, obligeait à utiliser le bouton retour) | `app/recruiter/ats/page.tsx`, `app/recruiter/jobs/[id]/page.tsx` |
| 6 | Nouvelle page créée : liste des offres recruteur | `app/recruiter/jobs/page.tsx` (nouveau) |
| 7 | Nouvelle page créée + cloche de `PageHeader` reliée | `app/notifications/page.tsx` (nouveau), `components/PageHeader.tsx` |
| 8 | Service worker PWA effectivement enregistré (`app/pwa-init.ts` n'était importé nulle part) | `components/PwaInit.tsx` (nouveau, remplace `app/pwa-init.ts` supprimé), `app/layout.tsx`, `scripts/check-pwa.mjs` (chemins `apps/web/` corrigés) |

### Détail — pourquoi la correction #6 était nécessaire (pas juste "en plus")

L'onglet "Offres" du `BottomNav` Recruiter (`RECRUITER_NAV`, dans `components/BottomNav.tsx`) pointait déjà vers `/recruiter/jobs` avant cet audit — mais cette route n'existait pas (seul `/recruiter/jobs/[id]` existait), donc l'onglet menait à un 404 partout où le `BottomNav` Recruiter était affiché. Ajouter le `BottomNav` sur `/recruiter/ats` et `/recruiter/jobs/[id]` (correction #5) aurait donc **propagé ce lien mort sur deux écrans de plus** sans la création de `app/recruiter/jobs/page.tsx`. La nouvelle page reprend la logique déjà utilisée sur `/recruiter` (chargement de `/api/recruiter/jobs` + `/api/recruiter/applications`) avec un filtre par statut (Toutes/Publiées/Brouillons/Clôturées) et redirige vers `/recruiter/jobs/[id]` au clic sur une offre, et vers `/recruiter/jobs/new` pour en publier une nouvelle.

### Détail — décision produit sur les données fictives (#3)

Le Dashboard Recruiter affichait 3 candidats inventés avec des scores de correspondance inventés (94%, 91%, 87%). Ceci contredit directement le principe déjà écrit dans ce document (section 15, principe 6 : "Les scores importants doivent être explicables") et la pratique déjà appliquée ailleurs dans le code (`totalActive` sur `/jobs`, compteurs sur `/candidatures` — toujours calculés, jamais inventés). Plutôt que de continuer à afficher ces faux candidats en attendant un futur moteur de recommandation (non spécifié à ce jour), la section affiche désormais un état honnête "Bientôt disponible", cohérent avec le traitement déjà réservé aux 3 fonctions IA du Dashboard Talent (section 12.4).

## Ce qui reste ouvert (P1 / P2 — non traité aujourd'hui, ne pas déclarer résolu)

Le rapport d'audit détaille la priorisation complète. Rappel des points **non corrigés** pour éviter toute confusion lors d'une reprise :

- **`/recruiter/candidatures`** : reste un stub figé, affiche toujours "Aucune candidature pour l'instant" quelle que soit la réalité. L'API `/api/recruiter/applications` existe et est déjà utilisée ailleurs (Dashboard, ATS, détail d'offre) — il suffit de brancher cette page dessus.
- **`/recruiter/onboarding`** : reste orphelin, codé (scoring de complétion, upload logo) mais non relié à aucun parcours (aucun lien nulle part dans le code ne pointe vers cette route). Décision à prendre : le relier après l'inscription recruteur, ou le supprimer si `/recruiter/profile` suffit.
- **`/partner/payment`** : reste un stub ("brique Billing à venir"), alors que la sélection Orange Money/MoMo fonctionnelle (logos cliquables, sauvegarde réelle) vit sur `/partner` (Dashboard), pas sur cet onglet dédié.
- **`/partner/profile`** : reste un stub ("à venir"), aucun champ.
- **Fiche "Voir profil talent"** (Recruiter) : toujours absente. Les cartes de candidature dans l'ATS et sur `/recruiter/jobs/[id]` n'affichent même pas le nom du candidat.
- **Détail d'une offre** (`/jobs/[id]`, Talent) : toujours absent. La spec 12.1 prévoyait une flèche vers le détail sur chaque carte d'offre — non implémentée.
- **"Mes filleuls"** et **"Retrait"** (Partner) : toujours absents du code (0 occurrence).
- **Match global, Opportunités recommandées, "Mon CV" IA** (Dashboard Talent) : toujours absents malgré la spec détaillée en section 12.4 — le journal du 12/09 (section 20) affirmait ces éléments "codés maintenant, verrouillés" ; ce n'est **pas exact**, ils sont absents du code actuel. Corriger cette affirmation dans toute synthèse future.
- **Onglet "Career AI"** (Talent) : mène en réalité à Career Brain (formulaire d'édition de profil), pas à un assistant conversationnel. Pas corrigé aujourd'hui (décision de renommage/produit à trancher par le fondateur, pas une simple correction technique).

## Critère de validation

Aucun des correctifs ci-dessus n'a été testé sur téléphone réel ni déployé — conformément au principe §18 de ce document, **codé n'est pas validé**. Avant de déclarer ces corrections "terminées", il faut : `npm install && npm run typecheck && npm run build`, puis un passage manuel sur chaque écran Recruiter (le `BottomNav` a été ajouté sur 2 écrans supplémentaires, à vérifier visuellement) et sur la nouvelle page `/recruiter/jobs`.

# 23. FEATURES VIRALES P1/P2 — 13/09/2026

## 8 fonctionnalités intégrées — MVP Free-first

| Feature | État | Implémentation |
|---|---|---|
| 1. Recruiter Gmail Connect + ATS unifié | 🔧 CODÉ | `lib/gmailService.ts`, `lib/atsService.ts`, `/recruiter/settings`, `/recruiter/candidatures` |
| 2. Multiposting inversé | 🔧 CODÉ | `lib/jobImportService.ts`, import URL dans création d'offre |
| 3. Talent Gmail & Drive Importer | 🔧 CODÉ | `/talent/profile`, `/talent/cvs` |
| 4. Pack multiposting manuel intelligent | 🔧 CODÉ | partage LinkedIn/Facebook/WhatsApp après publication |
| 5. Signature virale + auto-relance | 🔧 CODÉ | signature locale + `lib/cronService.ts` |
| 6. Referral passif par email | 🔧 CODÉ | `detectReferralByEmail()` + bloc Partner |
| 7. Générateur d'offre virale | 🔧 CODÉ | `components/ViralPoster.tsx`, Canvas + QR |
| 8. WhatsApp Apply | ⏸️ V2 / PAYANT | champ Business + toggle désactivé + `fetchFromWhatsApp()` |

### Principes d'implémentation

- MVP simulé mais interfaces de services structurées pour remplacement par APIs réelles.
- Aucune API WhatsApp payante appelée.
- Gmail OAuth est simulé côté navigateur pour le MVP.
- Les emails sortants sont journalisés localement pour le MVP.
- Le scoring ATS est déterministe et sans API payante.
- Les données existantes Supabase ne sont pas remplacées.
- Le design respecte le système blanc / radius 24 / pill / jaune `#FFC72C` / bleu `#2E5C9E` / navy `#0A1931`.
- Les fonctionnalités sont **CODÉES**, pas encore déclarées **VALIDÉES E2E** tant qu'un build et un parcours téléphone réel n'ont pas été exécutés.


# 24. CHECKPOINT DE CONTINUITÉ — 13/09/2026 — P1/P2 VIRAL CORE

## 24.1 ÉTAT FAISANT FOI

Cette section est **plus récente** que les anciennes listes P1/P2 de ce fichier. 
Une IA qui reprend JOBLY doit utiliser cette section comme état courant et ne doit pas
re-développer les éléments déjà indiqués comme CODÉS ci-dessous.

### Fonctionnalités déjà intégrées dans le pack

| # | Fonctionnalité | État courant |
|---|---|---|
| 1 | Recruiter Gmail Connect + Candidatures Unifiées + ATS | 🔧 CODÉ — validation E2E à faire |
| 2 | Multiposting inversé / import d'offre par URL | 🔧 CODÉ — validation E2E à faire |
| 3 | Talent Gmail + Google Drive Importer | 🔧 CODÉ — validation E2E à faire |
| 4 | Pack de partage LinkedIn / Facebook / WhatsApp | 🔧 CODÉ — validation E2E à faire |
| 5 | Signature Jobly + auto-relance simulée | 🔧 CODÉ — validation E2E à faire |
| 6 | Referral passif par email | 🔧 CODÉ — validation E2E à faire |
| 7 | Générateur d'affiche virale + QR | 🔧 CODÉ — validation E2E à faire |
| 8 | WhatsApp Apply | ⏸️ V2 PAYANT — préparation uniquement, aucune API payante |

## 24.2 SERVICES CENTRAUX

Les services suivants existent dans `lib/` et doivent être réutilisés avant de créer
un nouveau service équivalent :

- `lib/gmailService.ts`
- `lib/atsService.ts`
- `lib/viralityService.ts`
- `lib/cronService.ts`
- `lib/jobImportService.ts`

Les interfaces sont conçues en MVP simulé pour pouvoir remplacer progressivement les
mocks par de vraies API sans changer les appels métier principaux.

## 24.3 RÈGLE DE NON-RÉGRESSION

Les blocs précédemment validés par le fondateur restent considérés comme validés et
ne doivent pas être re-audités comme s'ils étaient nouveaux :

- Supabase production
- AUTH V2
- Matching
- Applications
- Notifications
- Recruiter
- Partner
- Google/Gmail Auth
- Vercel

WhatsApp/phone auth restent volontairement reportés.

## 24.4 VALIDATION TECHNIQUE — À FAIRE PAR LA PROCHAINE IA

Le code a été préparé mais **n'est pas déclaré BUILD VALIDÉ**.

Ordre obligatoire :

```bash
npm install
npm run typecheck
npm run build
```

Si `npm install` échoue avec une erreur réseau/DNS vers `registry.npmjs.org`,
ce n'est pas une erreur de code : il faut refaire l'installation dans un
environnement disposant d'un accès npm.

Ensuite seulement :
1. corriger les vraies erreurs TypeScript ;
2. relancer `npm run typecheck` jusqu'à 0 erreur ;
3. lancer `npm run build` jusqu'à succès ;
4. tester chaque feature sur mobile ;
5. passer les lignes correspondantes de 🔧 CODÉ à ✅ VALIDÉ E2E.

## 24.5 CE QUI EST RÉEL VS SIMULÉ

### MVP simulé
- OAuth Gmail côté navigateur
- import Gmail/Drive
- envoi d'email sortant
- détection de referral par email
- cron de relance

### Préparé pour V2 réelle
- Gmail API/OAuth réel
- Google Drive API réelle
- provider d'envoi email réel
- vraie détection referral
- vrai scheduler/cron
- WhatsApp Business API

**Ne jamais présenter un mock comme une intégration API production.**

## 24.6 PROCHAIN CHANTIER

Après validation technique des 8 features :

**P3 = Payment Core + Abonnements réels.**

Le Payment Core doit rester indépendant du prestataire de paiement afin que le
provider puisse être changé sans réécrire la logique métier.

## 24.7 GITHUB

Aucune écriture GitHub n'a été effectuée depuis cette session car aucun accès GitHub
en écriture n'est disponible ici. Une IA disposant de Git doit pousser les fichiers
mis à jour après vérification locale, sans inventer un push déjà effectué.

# 25. CHECKPOINT — JOBLY MOBILITY V2 — 13/09/2026

## Décision produit
Le fondateur a demandé d'intégrer Mobility V2 **avant P3 Payment Core**. Cette décision est prioritaire sur l'ancien ordre de chantier.

## Mobility V2 intégrée
- BottomNavTalent contextuel : Estimateur / Ma Demande / Suivi / Mon Pass.
- BottomNavPartner contextuel selon FINANCE / HOUSING / TRANSPORT.
- Le bottom nav global Jobly n'est pas utilisé dans les layouts Mobility contextuels.
- GPS et calcul Haversine pour les villes camerounaises de référence.
- Estimateur public temps réel via `/api/mobility/estimate`.
- Demande Talent en 4 étapes avec budget, logement, trajet GPS et préparation watermark CNI.
- Contrôle Premium côté serveur pour la création de demande.
- Suivi Mobility avec timeline 6 étapes et distance GPS.
- Pass Mobility avec QR et 3 usages.
- API garantie recruteur, validation partenaire, génération admin du Pass.
- Partner dashboard + espaces dossiers / financements / rapports.
- CRUD logements HOUSING avec coordonnées GPS.
- Export de rapport Mobility CSV/XLSX.
- Kanban Admin Mobility avec drag & drop.
- Création de PartnerExtended avec code unique `PART-TYPE-CITY-XXXX`.
- Pass public `/pass/[code]`.

## Dépendances ajoutées pour la V2
- `lucide-react`
- `leaflet`
- `react-leaflet`
- `sharp`
- `nanoid`
- `@dnd-kit/core`
- `@dnd-kit/sortable`
- `exceljs`
- `@types/leaflet`

## État de validation
🔧 **CODÉ — NON VALIDÉ BUILD/E2E**.
La validation doit être faite avec :
`npm install` → `npm run typecheck` → `npm run build`, puis parcours mobile et tests API.

## Point de vigilance
Le calcul GPS actuel est une estimation géographique Haversine entre centres de villes, pas une distance routière. Une future version peut brancher un routeur libre si nécessaire.

## Prochain chantier après validation Mobility
**P3 Payment Core + Abonnements réels**, avec architecture indépendante du provider.

# 26. SNAPSHOT DE FUSION GLOBALE — 13/09/2026 — 08:44 UTC

## Source de vérité appliquée

Cette livraison fusionne les sources fournies en respectant la hiérarchie de `Statut.md` :
1. décisions du fondateur les plus récentes ;
2. `Statut.md` ;
3. documentation ;
4. checkpoints ;
5. code.

Le ZIP `JOBLY-MOBILITY-V2-FINAL-CODE-13-09-2026.zip` constitue la **base technique principale** de la fusion car il contient les évolutions Mobility V2 et les 8 features virales. Les checkpoints P1/P2 identiques ont été dédupliqués. Les éléments visuels manquants du redesign historique ont été récupérés depuis `jobly-ecosystem-redesign-v2.0.zip` lorsqu'ils étaient encore référencés par le code.

### Résolution des divergences

- `output_redesign/` est conservé comme racine applicative.
- Les versions concurrentes de `Statut.md`, `README.md`, `package.json` et du Prisma schema sont résolues en faveur de la version la plus récente de la base Mobility/Features.
- `app/pwa-init.ts` historique n'est **pas** réintroduit : le code actuel utilise `components/PwaInit.tsx`, conformément à l'audit P0.
- Les assets suivants ont été réintégrés car nécessaires aux références de l'écran d'accueil/authentification :
  - `public/auth-hero-person-cutout.png`
  - `public/auth-hero-person.svg`
  - `public/femme-jobly.png`
  - `public/jobly-home-source-of-truth-reference.png`
  - `assets/ecosystem/bonsplans.jpg`
  - `assets/ecosystem/partner-22.jpg`
  - `assets/ecosystem/recruiter-40.jpg`
  - `assets/ecosystem/talent-20.jpg`

## Inventaire technique de la fusion

- **41 pages/routes** présentes dans `app/**/page.tsx`.
- **25 routes API** présentes dans `app/api/**/route.ts`.
- **4 migrations Prisma** présentes, dont `matching_applications_v1` et `recruiterjob_unification`.
- **4 scripts SQL Supabase** présents, dont `20260913080000_mobility_v2.sql`.
- Les 8 features virales P1/P2 sont présentes et restent **🔧 CODÉES — non validées E2E**.
- Mobility V2 est présente et reste **🔧 CODÉE — non validée BUILD/E2E**.
- Google/Gmail Auth reste **✅ VALIDÉ** selon la validation du fondateur.
- WhatsApp et Phone Auth restent **⏸️ REPORTÉS**.
- Payment Core / Abonnements / iClan restent **🔴 NON INTÉGRÉS**.

## Corrections de lecture par rapport aux sections historiques

La section 22 décrit certains écrans avant les features virales. Dans **cette fusion**, `/recruiter/candidatures` existe bien comme page intégrée et les services viraux sont présents. Cette présence ne vaut toutefois pas validation E2E.

Les mentions historiques « à faire » restent historiques lorsqu'elles précèdent une livraison plus récente. La dernière section du fichier fait foi pour le snapshot de cette fusion.

## Validation technique effectuée dans cet environnement

Tentative de :

```bash
npm install --no-audit --no-fund
```

Résultat : **timeout de l'installation des dépendances**. Aucun résultat de `typecheck` ou `build` ne peut donc être déclaré.

Par conséquent :

```text
npm install  → ⚠️ NON TERMINÉ / TIMEOUT
typecheck    → ⏸️ NON EXÉCUTÉ (dépendances non installées)
build        → ⏸️ NON EXÉCUTÉ
E2E mobile   → ⏸️ NON EXÉCUTÉ
```

**Règle appliquée : ne pas transformer un timeout d'installation en affirmation de bug code, et ne pas déclarer le build validé.**

## État global après fusion

```text
FOUNDATION / PWA       🟡 codé / validation technique à faire
GOOGLE AUTH            ✅ validé fondateur
PHONE AUTH             ⏸️ reporté
WHATSAPP AUTH          ⏸️ reporté
CAREER BRAIN           🧪 à poursuivre E2E
MATCHING               🔧 code présent / état de continuité fondateur
APPLICATIONS           🔧 code présent / état de continuité fondateur
RECRUITER              🔧 code présent / validation E2E à poursuivre
PARTNER                🔧 code présent / validation E2E à poursuivre
VIRAL P1/P2 (8)        🔧 codé / validation E2E à faire
MOBILITY V2            🔧 codé / validation BUILD + E2E à faire
SUBSCRIPTIONS          🔴 à intégrer
PAYMENT CORE           🔴 à intégrer
ICLAN                   🔴 non attaché
```

## Prochaine action obligatoire

**Validation technique de la fusion**, dans cet ordre :

```bash
npm install
npm run typecheck
npm run build
```

Puis E2E mobile ciblé :
1. Talent : Jobs → Candidatures → Career Brain → Mobility ;
2. Recruiter : Dashboard → Offres → Candidatures → ATS → Mobility ;
3. Partner : Dashboard → Profil → Paiement → Parrainage → Mobility ;
4. Admin Mobility ;
5. Pass public.

Une fois cette validation passée, le chantier suivant reste **P3 — Payment Core + Abonnements réels**, sauf nouvelle décision explicite du fondateur.

# 27. P2 — RECONFIGURATION DES OFFRES ET DU PRICING — 13/09/2026 (HISTORIQUE)

Cette section historique est remplacée par la décision verrouillée et l'implémentation P2/P3 de la section 28. Toute référence à l'ancien catalogue Free/Premium/Pro/Elite ne constitue plus la source de vérité.

# 28. P2/P3 — PRICING VALIDÉ + CONSTRUCTION BILLING — 13/09/2026

## Décision du fondateur — prix verrouillés

| Offre | Mensuel | Annuel |
|---|---:|---:|
| Free | 0 FCFA | 0 FCFA |
| Start | 1 800 FCFA | 5 000 FCFA |
| Premium | 3 500 FCFA | 15 500 FCFA |
| Pro | 5 000 FCFA | 25 800 FCFA |

## P2 livré

- Catalogue centralisé `lib/billingCatalog.ts`.
- Page `/abonnement`.
- `GET/POST/DELETE /api/subscription`.
- `GET /api/entitlements`.
- Inventaire après construction : 42 pages, 32 routes API, 5 migrations Prisma.
- Prix recalculés côté serveur ; le montant client n'est jamais source de vérité.
- Quotas IA : Free 5 / Start 30 / Premium 120 / Pro 300 crédits mensuels.
- Stockage : 25 / 100 / 250 / 500 MB.
- Architecture Lean & Scalable : cache, déterminisme avant IA, Push/Email avant SMS.
- Objectif coût variable ≤ 25 % du revenu net.

## P3 livré — Payment Core v1

- `GET/POST /api/payments`.
- `GET /api/payments/:id`.
- `POST /api/payments/:id/reconcile` (ADMIN/FINANCE).
- `POST /api/payments/:id/refund` (ADMIN/FINANCE).
- `POST /api/webhooks/iclan`.
- Machine d'état `CREATED → PENDING → SUCCESSFUL / FAILED → REFUNDED`.
- Idempotence persistée dans `IdempotencyKey`.
- Anti-rejeu persisté dans `PaymentWebhookEvent`.
- HMAC SHA-256 + timestamp pour le webhook iClan.
- Activation Premium uniquement après confirmation serveur vérifiée.
- Interface provider neutre + `MockPaymentProvider` + frontière `IClanProvider`.

## Restent volontairement non validés

- iClan production : non connecté/non testé.
- Google Play / Apple billing : non intégré.
- UAT réel Mobile Money : à faire.
- `npm install`, `typecheck`, `build`, E2E : à exécuter avec dépendances disponibles.


## P3 — Durcissement reconciliation — 13/09/2026
- Reconciliation admin/finance: transitions contrôlées, idempotence de statut, raison obligatoire pour FAILED, externalId conflict guard.
- Synchronisation Subscription selon SUCCESSFUL / FAILED / REFUNDED.
- AuditLog pour chaque rapprochement.
- UAT iClan et validation DB/build toujours à faire avant production.

# 29. P3 — ICLAN/EDUKLAN UAT BRANCHÉ — 13/09/2026

- Contrat UAT Eduklan intégré : token, make_payment, verify_payment.
- Méthodes : MTN MoMo / Orange Money.
- external_id Jobly unique et vérifié.
- Vérification serveur obligatoire avant activation.
- Credentials UAT : runtime-only, non committées.
- Validation réseau live impossible dans cet environnement : DNS sortant vers `test.api.eduklan.com` indisponible.
- Production iClan : non déclarée validée.


# 30. P3 — ICLAN UAT ADAPTER DURCI — 13/09/2026

- Après création iClan, le paiement Jobly passe explicitement `CREATED → PENDING` et conserve `externalId`.
- En cas d'échec provider avant confirmation, le paiement est marqué `FAILED` et la souscription `EXPIRED`; aucune activation fictive.
- La vérification iClan contrôle le montant XAF puis active la période mensuelle/annuelle correspondante.
- Token UAT : cache local serveur et renouvellement anticipé; reprise sur 401/403.
- Les secrets restent runtime-only.
- Test réseau réel non déclarable depuis cet environnement : résolution DNS externe indisponible.
- Interface `/abonnement` désormais prête pour le choix du numéro Mobile Money et MTN MoMo / Orange Money.
- Prochaine validation externe : exécuter un paiement UAT réel avec un numéro Mobile Money de test, puis vérifier `PENDING → SUCCESSFUL` et les entitlements.

# 31. P3 — UAT SMOKE + PRODUCTION CUTOVER PREP — 13/09/2026

- Ajout du smoke test CLI `npm run uat:iclan` (authentification uniquement) et `npm run uat:iclan:pay` (paiement explicite avec `ICLAN_UAT_PHONE` et `ICLAN_UAT_AMOUNT`).
- Le smoke test ne journalise ni le mot de passe ni le bearer token.
- Ajout de `P3-PRODUCTION-CUTOVER-CHECKLIST-13-09-2026.md`.
- Les critères de go-live couvrent UAT Mobile Money, sécurité provider, migrations, typecheck, build, E2E et absence de secrets dans les artefacts.
- L'UAT réseau n'est pas déclaré réussi dans cet environnement : résolution DNS externe indisponible.

# 32. P3.2 → P4 — CAREER OS + OPPORTUNITY INTELLIGENCE — 13/09/2026

## P3.2 — Career OS minimal livré dans le code
- `GET /api/career-os`.- Écran `/career-os`.
- Career Goals dérivés du Career Brain.
- Career Gap déterministe.- Career Roadmap / GPS minimal.
- Readiness calculé à partir des gaps réels.
- Next Best Action déterminée à partir du prochain blocage utile.

## P4 — Opportunity Intelligence V1 livré dans le code
- `GET/POST /api/opportunities`.
- Écran `/opportunities`.
- Opportunity Score explicable.
- Réutilisation du Matching V1 à 5 critères.
- Ajout d'un facteur de qualité/completude de l'offre, sans IA générative.
- Raisons lisibles du score.
- Feedback Loop `INTERESTED / NOT_RELEVANT / APPLIED` journalisée dans `AuditLog`.

## Applications
- Le parcours Candidatures V1 existant reste relié aux offres et aux nouvelles surfaces Opportunity Intelligence.
- Preuve, statuts candidat/recruteur et compteurs restent déterministes.
- Aucun bouton de candidature automatique ni résultat IA inventé.

## Validation honnête
- Contrôle structurel des nouveaux TS/TSX : OK.
- `typecheck`/`build` complets : NON CERTIFIÉS faute de dépendances npm disponibles dans cet environnement.
- Déploiement migration DB réel : NON CERTIFIÉ faute d'accès à la base réelle.
- UAT iClan réseau : toujours NON CERTIFIÉ depuis cet environnement.

## Prochaine étape selon l'ordre du statut
Après P4, la prochaine phase planifiée est **P5 — AI Career Agent** : Interview AI, Learning Intelligence, Application Copilot, Career Companion. Toute implémentation IA doit d'abord respecter la règle Free-First et son chiffrage de coût avant le code IA.

# 33. P5.0 — AI CAREER AGENT / FREE-FIRST FOUNDATION — 13/09/2026

## P5.0 préparé avant implémentation IA
- Modèle économique Free-First ajouté dans `P5-FREE-FIRST-AI-COST-MODEL-13-09-2026.md`.
- Budget interne maximal de référence : 1 XAF par crédit IA consommé; ce plafond est un garde-fou Jobly et non un tarif fournisseur.
- Quotas conservés : Free 5 / Start 30 / Premium 120 / Pro 300 crédits mensuels.
- Coûts opérationnels de référence : Interview 3 / Learning 2 / Application Copilot 2 / Career Companion 1 crédit.
- Guardrails codés dans `lib/aiEconomics.ts` : déterministe d'abord, cache avant recalcul, quota serveur, fallback déterministe, aucune candidature automatique.
- Architecture et séquence de livraison documentées dans `P5-ARCHITECTURE-DELIVERY-PLAN-13-09-2026.md`.

## P5.0 n'est pas encore P5 production
- Aucun provider IA de production n'est activé par ce checkpoint.
- Les tarifs réels fournisseur, modèles et limites de contexte restent à benchmarker.
- La migration de comptabilité d'usage sera créée après validation du contrat AI Gateway.
- Prochaine étape : **P5.1 — AI Gateway + usage accounting + provider adapter non-production**, puis Interview AI.

# 34. P5 — AI CAREER AGENT CONSTRUIT — 13/09/2026

## P5.1 → P5.5 livré dans une première version Free-First
- AI Gateway serveur unique : `lib/aiGateway.ts`.
- Quota serveur selon plan et comptabilité `AiUsage`.
- Request hash SHA-256 et audit `AuditLog`.
- Fallback déterministe activé par défaut; aucun provider IA externe de production n'est appelé par ce checkpoint.
- `POST /api/ai/[operation]` expose les quatre opérations contrôlées.
- Interview AI : `/ai/interview`.
- Learning Intelligence : `/ai/learning`.
- Application Copilot : `/ai/application`.
- Career Companion : `/ai/companion`.
- Règle ferme : l'IA prépare, l'utilisateur soumet.
- Migration `20260913120000_p5_ai_usage` ajoutée pour la comptabilité d'usage.

## P5.6 — validation restante
- benchmark fournisseur réel et coût réel par opération;
- provider externe non-production;
- tests quota/abus/concurrence;
- minimisation PII et tests contexte/prompt;
- `npm install`, `typecheck`, `build`, migrations réelles et E2E.

## Prochaine étape
Selon la séquence du statut : **P5.6 — Evaluation + benchmark coût + E2E**, puis phase suivante du produit après validation.


# 35. P5.6 — QUOTA ATOMIQUE + PII MINIMIZATION — 13/09/2026

## Correctif quota atomique — CODÉ
Le premier contrôle P5 faisait `SELECT SUM(AiUsage)` puis `INSERT`. Ce pattern était vulnérable à une race condition : deux requêtes concurrentes pouvaient lire le même quota disponible puis toutes deux consommer des crédits.

Correction livrée :
- nouvelle fonction PostgreSQL `public.reserve_ai_credit(...)` ;
- verrou transactionnel `pg_advisory_xact_lock(hashtextextended(userId, 0))` par utilisateur ;
- calcul du quota + insertion `AiUsage` dans la même transaction ;
- idempotence par `userId + requestHash` ;
- index unique `AiUsage_userId_requestHash_key` ;
- le gateway récupère désormais `remaining_credits` depuis la réservation atomique.

## PII / contexte IA — CODÉ
- whitelist des champs d'entrée par opération ;
- limitation de taille des textes ;
- masquage des emails et numéros de téléphone ;
- nettoyage des champs profil/expérience utilisés par le contexte IA ;
- aucun provider IA externe de production n'est encore activé.

## Audit restant
- migration réelle Supabase : ⏳
- test concurrence quota réel : ⏳
- `npm install` + `typecheck` + `build` : ⏳
- benchmark provider/coût réel : ⏳
- E2E mobile des 4 parcours IA : ⏳

## Checkpoint
**P5.6 — sécurité économique et minimisation PII : CORRECTION CODÉE, VALIDATION RÉELLE EN ATTENTE.**

## Prochaine action
Appliquer la migration `20260913140000_p5_6_atomic_ai_quota`, puis lancer le test de concurrence quota et le build complet.

### Mise à jour — 13/09/2026 — Correctif build Vercel `CameroonCityKey`

**Blocage rencontré :** le build Vercel échouait pendant le contrôle TypeScript sur `app/api/mobility/estimate/route.ts` avec :
`Module "../../../../lib/gps" declares 'CameroonCityKey' locally, but it is not exported.`

**Cause racine :** `lib/gps.ts` importait `CameroonCityKey` depuis `lib/cities.ts`, mais ne le ré-exportait pas. La route d'estimation mobilité l'importait pourtant depuis `lib/gps.ts`.

**Correctif appliqué :**
- Ajout de `export type { CameroonCityKey };` dans `lib/gps.ts`.
- Aucune suppression ou réécriture de la logique GPS/mobilité existante.
- `CAMEROON_CITIES`, `haversineKm` et `calculateMobilityCosts` sont conservés.
- `lib/cities.ts` reste la source du type `CameroonCityKey`.
- La route `app/api/mobility/estimate/route.ts` reste inchangée.

**État :**
- CODED : ✅
- Correctif TypeScript : ✅ appliqué dans le ZIP de référence
- Build Vercel : ⏳ à revalider après push du fichier corrigé
- DÉPLOYÉ : ⏳ non confirmé

**Checkpoint Vercel :** l'avertissement `npm warn allow-scripts` n'est pas la cause du build failure actuel. Le blocage est exclusivement l'export TypeScript de `CameroonCityKey`.


### Mise à jour — 13/09/2026 — Correctif build Vercel `Profile.targetRoles`

**Blocage rencontré :** après correction de `CameroonCityKey`, Vercel échoue dans `app/api/opportunities/route.ts` avec `Property 'targetRoles' does not exist on type '{}'`.

**Cause racine :** le résultat Supabase de `Profile.maybeSingle()` n'est pas suffisamment typé dans ce contexte TypeScript ; `p.data || {}` est donc inféré comme `{}`, empêchant l'accès aux propriétés du profil.

**Correctif appliqué :** typage local explicite `ProfileRow` pour `targetRoles`, `targetCities`, `contractPreferences`, `remotePreference` et `preferredSectors`, puis lecture via `p.data ?? {}`.

**Principe :** correction minimale, sans changement de logique de matching ni suppression de fonctionnalité.

**État :** CODED ✅ — build Vercel à revalider ⏳


### Mise à jour — 13/09/2026 — Correctif build Vercel `payments/[id]/verify` params Promise

**Blocage rencontré :** `app/api/payments/[id]/verify/route.ts` utilisait `params.id` alors que Next.js 15 fournit `params` comme `Promise<{ id: string }>`.

**Erreur Vercel :** `Property 'id' does not exist on type 'Promise<{ id: string; }>'`.

**Correctif appliqué :** résolution explicite de `params` avec `const { id } = await params`, puis utilisation de `id` dans la requête Payment. Aucun changement métier du flux de vérification ou des transitions de paiement.

**État :** CODED ✅ — build Vercel à revalider ⏳


### Mise à jour — 13/09/2026 — Correctif build Vercel `Career Brain / ScoreRing`

**Blocage rencontré :** Vercel échoue dans `app/career-brain/page.tsx` avec `Type 'number' is not assignable to type '"sm" | "md" | "lg" | undefined'` sur `<ScoreRing value={score} size={60} />`.

**Cause racine :** le composant `components/ScoreRing.tsx` avait été typé avec `size` limité aux chaînes `sm | md | lg` et uniquement une prop `score`, alors que des écrans existants utilisent aussi `value` et des tailles numériques (`60`, `76`).

**Correctif appliqué :**
- `ScoreRing` accepte désormais `size` sous forme de preset (`sm | md | lg`) **ou** de taille numérique en pixels.
- `ScoreRing` accepte `score` ou `value`, avec conservation du comportement existant.
- Les tailles numériques calculent automatiquement les dimensions et tailles de texte proportionnelles.
- Aucune logique métier du Career Score n'est modifiée.

**État :** CODED ✅ — build Vercel à revalider ⏳


### Mise à jour — 13/09/2026 — Correctif build Vercel `RecruiterATS` / typage candidatures

**Blocage rencontré :** Vercel échoue dans `app/recruiter/page.tsx` sur `<RecruiterATS applications={applications}>` avec `ReceivedApplication[]` incompatible avec `Application[]`.

**Cause racine :** `app/recruiter/page.tsx` maintenait un type local `ReceivedApplication` trop pauvre (`id`, `recruiterJobId`, `status`, `viewedAt`), tandis que `components/RecruiterATS.tsx` exigeait un contrat plus complet (`jobTitle`, `statusSource`, `proofUrl`, `interviewAt`, `createdAt`, `updatedAt`). Le même contrat était également dupliqué dans `app/recruiter/ats/page.tsx`, créant un risque de dérive.

**Correctif appliqué :**
- `components/RecruiterATS.tsx` expose désormais `RecruiterATSApplication` comme type partagé.
- `app/recruiter/page.tsx` utilise directement ce contrat pour son state `applications`.
- `app/recruiter/ats/page.tsx` utilise le même contrat partagé.
- Les types dupliqués sur ces deux écrans sont supprimés.
- Aucun changement de logique ATS, de statut, de drag-and-drop ou d'API.

**Diagnostic global de `app/recruiter/page.tsx` :**
- **Bloquant build :** contrat TypeScript incompatible avec `RecruiterATS` → corrigé.
- **Architecture :** le type candidature était dupliqué et incohérent entre les écrans → centralisé au niveau du composant ATS.
- **API :** `/api/recruiter/applications` renvoie bien les champs requis par l'ATS (`jobTitle`, `statusSource`, `proofUrl`, `viewedAt`, `interviewAt`, etc.) → cohérent avec le nouveau contrat.
- **UX / donnée :** les compteurs `+3 cette semaine` et `+12 depuis hier` sont actuellement des textes statiques et ne doivent pas être présentés comme des métriques réelles. À corriger dans un prochain checkpoint si ces chiffres doivent devenir dynamiques.
- **Gestion d'erreur :** une erreur sur `/api/recruiter/applications` est actuellement ignorée pour préserver le chargement du dashboard. Cela mérite une amélioration UX dédiée, mais ne bloque pas le build.
- **Comportement métier à surveiller :** le GET `/api/recruiter/applications` marque automatiquement `SUBMITTED → ACKNOWLEDGED` lorsqu'il est consulté. C'est documenté dans l'API et cohérent avec la spec actuelle, mais cela signifie qu'un simple chargement du dashboard peut faire évoluer le pipeline. À valider fonctionnellement avant production.

**État :** CODED ✅ — build Vercel à revalider ⏳


### Mise à jour — 13/09/2026 — Correctif build Vercel `RecruiterATS` / Drag & Drop

**Blocage rencontré :** Vercel échouait dans `components/RecruiterATS.tsx:172` sur `onDragStart`, car le bouton HTML déclenche un `DragEvent<HTMLButtonElement>` alors que `handleDragStart` attendait `DragEvent<HTMLDivElement>`.

**Cause racine :** le gestionnaire de drag était typé pour un `div`, mais il est attaché à un `<button draggable>`. TypeScript refuse correctement cette incompatibilité DOM.

**Correctif V8 :** signature de `handleDragStart` alignée sur `React.DragEvent<HTMLButtonElement>`. Aucun changement de logique ATS, de statut, de drag & drop, d'API ou d'interface.

**Diagnostic global ciblé :** recherche effectuée dans les fichiers TypeScript/TSX pour les usages `handleDragStart` / `onDragStart`. Un seul couple gestionnaire/appel a été trouvé dans `RecruiterATS.tsx`; aucun autre appel similaire à corriger dans le projet inspecté.

**État :** 🔧 CORRIGÉ — validation Vercel à faire.


### Mise à jour — 14/09/2026 — Session Claude (chat) : bug session signup + onboarding "Duolingo/TikTok"

**Bug corrigé (bloquant) :** `completeSignupProfile()` dans `lib/auth.ts` n'envoyait jamais le token
de la session Supabase créée par `verifyEmailOtp()` — le serveur (`getAuthUser`) ne voyait donc
jamais d'utilisateur connecté et répondait "Session requise après vérification de l'e-mail." même
juste après un OTP validé avec succès. Corrigé en récupérant `auth.getSession()` côté client et en
l'attachant en `Authorization: Bearer <token>` sur l'appel à `/api/auth/complete-signup`.

**Nouveautés (page "Créer ton Identité Jobly", ex-"Finalise ton compte") :**
- Nouvel endpoint `GET /api/auth/username/check` : disponibilité en direct, normalisée
  `trim()+toLowerCase()` (donc "Kenzi"/"KENZI"/" kenzi " = même username), comparaison `ilike`
  côté base. Format resserré à 3-15 caractères (lettres, chiffres, `_`, `.` — plus de tiret), aligné
  partout (page d'accueil + route + message d'erreur login).
- Champ username : vérification débouncée (420ms) pendant la saisie, coche bleue canari `#214BFF`
  dans l'input si disponible, message rouge canari `#FF2D2D` "Username indisponible" si pris, texte
  d'aide sur le format toujours visible sous le champ.
- Jauge de force du mot de passe (`PasswordStrengthGauge`) avec la palette Canari demandée :
  Rouge `#FF2D2D` (Faible, rejeté) → Orange `#FF7900` (Moyen, rejeté) → Jaune `#FFDE00` (Bon,
  accepté) → Bleu `#214BFF` (Fort) → dégradé Vert lime `#10B981`/Violet `#8B5CF6` (Excellent, avec
  petite animation ✨). Le bouton reste désactivé tant que le mot de passe n'atteint pas "Bon" ou que
  le username n'est pas confirmé disponible.
- Bouton renommé "Commencer →" et enchaîne maintenant sur un nouveau parcours au lieu d'aller
  directement sur `/ecosystem` :
  1. **Journey 5 pages** (nouvel écran `journey`) : Offres → Career AI → Mon CV → Matching →
     Écosystème, avec bouton "Passer" (gris, en haut) et "Suivant"/"C'est parti →" (bleu canari, en
     bas) + 5 points de progression.
  2. **Écran J'IA** (nouvel écran `jia-welcome`, plein écran, fond navy `#101D42`) : la goutte holographique de J'IA
     respire au centre, le texte apparaît phrase par phrase ("Bienvenue sur Jobly, {username}…" →
     "Je suis J'IA," → "Je serai à ton service tout au long de ta carrière."), puis redirection
     automatique vers `/ecosystem` après ~4,3s.
- Vérifié : `/ecosystem` route déjà directement vers les dashboards de chaque profil sans forcer de
  choix de forfait au préalable — le flow "Freemium d'abord, paywall seulement à l'usage" demandé
  était donc déjà en place côté routing ; rien à changer sur ce point précis dans cette session
  (le déclenchement du paywall *pendant* l'usage du dashboard, lui, n'a pas été vérifié/ajouté ici).

**Non vérifié / à surveiller :** aucun accès réseau dans cet environnement, donc ni `npm run build`
ni test manuel sur device. Le pattern de gestion du bouton retour déjà en place sur cette page
(`goTo`/`goBack` + pile d'historique + listener `popstate`) n'a pas été touché ; les deux nouveaux
écrans (`journey`, `jia-welcome`) héritent de ce même mécanisme puisqu'ils utilisent `goTo()`.

**État :** CODÉ ✅ — build Vercel à revalider ⏳

## 15/09/2026 (suite) — Cause racine "Crée ton accès Jobly" trouvée : colonnes DB manquantes

**Bug corrigé (bloquant, racine réelle) :** le code de `/api/auth/username/check` et
`/api/auth/complete-signup` lit/écrit `User.username`, `User.firstName`, `User.lastName`,
`User.country`, `User.privacyAcceptedAt` et `Profile.firstName`, `Profile.lastName`, `Profile.phone`,
`Profile.country` depuis leur création, mais ni le schéma Prisma ni aucune migration ne créaient ces
colonnes en base. Conséquence en production : `column User.username does not exist` (ou équivalent
Profile) à chaque appel → le check de disponibilité du username échouait systématiquement en silence
(`checkUsernameAvailable` catchée par le `try/catch` du composant → statut retombe sur "idle" → jamais
de coche bleue, jamais de message "déjà pris") et la finalisation d'inscription renvoyait "Impossible
de finaliser le compte." / erreur de connexion.

**Corrigé :**
- `packages/database/prisma/schema.prisma` : ajout des champs manquants sur `User` (`username`,
  `firstName`, `lastName`, `country`, `privacyAcceptedAt`) et `Profile` (`firstName`, `lastName`,
  `phone`, `country`), alignés avec ce que l'API attend déjà.
- Nouvelle migration `packages/database/prisma/migrations/20260915150000_user_profile_signup_columns/migration.sql`
  (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, contrainte unique sur `username`, `NOTIFY pgrst, 'reload schema'`).

**Page de connexion :** marges latérales réduites (`container w-[92%] max-w-[440px] mx-auto px-4`,
tous les champs/boutons en `w-full`) dans `app/page.tsx`, écran `login`.

**Non vérifié / à surveiller :** aucun accès réseau dans cet environnement, donc la migration n'a PAS
été appliquée sur Supabase depuis ici — elle doit être exécutée manuellement (SQL Editor Supabase, ou
`npx prisma migrate deploy` depuis un poste avec accès à la base) avant que la création de compte ne
fonctionne en production. Tant que ces colonnes n'existent pas réellement en base, le bug persistera
même avec ce code à jour.

**État :** CODÉ ✅ — migration SQL à exécuter sur Supabase ⏳ (bloquant tant que non fait) — build Vercel
à revalider ⏳

## 16/09/2026 — Correctif Vercel : exclusion des Supabase Edge Functions du typecheck Next.js

**Blocage Vercel :** le build compilait correctement puis échouait pendant le contrôle TypeScript sur
`supabase/functions/ai-core/index.ts` avec `Cannot find module 'https://esm.sh/@supabase/supabase-js@2'`.

**Cause racine :** `ai-core/index.ts` est une **Supabase Edge Function exécutée avec Deno**. Son import
HTTP `https://esm.sh/...` est valide dans l'environnement Deno/Supabase, mais le `tsconfig.json` utilisé
par le projet Next.js incluait `**/*.ts` et demandait donc à TypeScript/Next de vérifier cette fonction
comme du code Node/Next. TypeScript ne résout pas cet import HTTP.

**Correctif appliqué :**
- `tsconfig.json` du projet `jobly/` : ajout de `supabase/functions/**` dans `exclude`.
- Le `tsconfig.json` racine est également maintenu aligné avec cette exclusion.
- **Aucun changement** dans la logique de `ai-core`, les APIs IA, Supabase ou le frontend.
- Le warning Vercel `npm warn allow-scripts` concernant Prisma/sharp n'est **pas** la cause de cet échec.

**Validation :** correctif statique vérifié dans le package livré. Le build Vercel doit maintenant être
relancé pour confirmer la compilation complète dans l'environnement réel.

**État :** 🔧 CORRIGÉ — 🟡 BUILD VERCEL À REVALIDER — ⏳ PUSH GITHUB À EFFECTUER DEPUIS UN ENVIRONNEMENT AUTHENTIFIÉ.


## CHECKPOINT 16/09/2026 — HARDENING V4 / AUDIT COMPLET

### Correctifs livrés dans le ZIP V4
- Suppression du doublon de projet `/jobly/` : la racine est désormais l'unique source de build Vercel.
- `tsconfig.json` racine : exclusion explicite de `jobly/**` et `supabase/functions/**` pour séparer Next.js du runtime Deno/Supabase Edge.
- Ajout de `.gitignore` de production pour secrets, builds et dépendances locales.
- Centralisation des URLs publiques dans `lib/site.ts` avec `NEXT_PUBLIC_JOBLY_PUBLIC_URL` configurable.
- Ajout de la route publique `/jobs/[id]?source=discovery|recruiter` et de `/api/jobs/[id]` : les liens viraux ne pointent plus vers une route inexistante.
- Les cartes d'offres ouvrent maintenant le détail avant candidature.
- Ajout de `/join?ref=...` comme point d'entrée valide du programme Partner.
- Les 4 briques J'IA (`interview`, `learning`, `companion`, `application`) sont désormais accessibles depuis le dashboard Talent et disposent d'un header/retour/navigation.
- `/recruiter/onboarding` et `/recruiter/mobility` sont accessibles depuis le dashboard Recruiter.
- Création d'un hub `/admin` pour les outils Mobility et Partner.
- `/talent/cvs` indique explicitement que la persistance est actuellement locale au navigateur.
- Les liens de partage et QR publics utilisent désormais la même constante de domaine.

### Contrôle post-correctif
- Le dossier dupliqué `/jobly/` est absent du livrable.
- Les références applicatives directes à `jobly.cm` / `jobly.app` hors `lib/site.ts` ont été supprimées.
- Les 2 anciennes cibles mortes `/jobs/{id}` et `/join` possèdent maintenant une route réelle.
- Le build Next ne doit plus inclure les Edge Functions Deno.
- Limitation : aucun `npm install`/`next build` local complet n'a pu être exécuté dans l'environnement d'audit faute de cache/réseau npm. Le ZIP est prêt pour la validation Vercel, qui reste le contrôle de compilation final.


## ÉTAT COURANT — CHECKPOINT HARDENING V4 (16/09/2026)

Ce bloc prévaut pour l'état courant; les sections historiques antérieures restent inchangées.

- **Build Vercel / TypeScript :** correctif structurel appliqué. La racine Next.js exclut `jobly/**` et les Edge Functions `supabase/functions/**`.
- **Architecture dépôt :** `/jobly/` dupliqué retiré du livrable courant; `packages/database/prisma/schema.prisma` est l'unique schéma Prisma livré.
- **Navigation J'IA :** les quatre écrans `INTERVIEW`, `LEARNING`, `CAREER_COMPANION`, `APPLICATION_COPILOT` sont accessibles depuis le dashboard Talent et disposent d'un retour/navigation.
- **Offres :** détail public `/jobs/[id]?source=...` + API read-only active ajoutés; les cartes Talent ouvrent désormais le détail avant candidature.
- **Partage :** URLs d'offre, QR Mobility et parrainage utilisent `lib/site.ts`; `/join` existe réellement.
- **Recruiter :** onboarding et Mobility disposent d'un point d'entrée depuis le dashboard.
- **Admin :** hub `/admin` ajouté avec contrôle de rôle côté client; les opérations restent protégées côté API.
- **CV Talent :** la persistance locale est explicitement présentée comme temporaire/non synchronisée.
- **Sécurité dépôt :** `.gitignore` ajouté pour secrets/builds/dépendances locales.
- **Lockfile :** non ajouté dans cet environnement car le registre npm n'est pas accessible; ne pas considérer la reproductibilité des dépendances comme totalement verrouillée tant qu'un `package-lock.json` n'est pas généré et commité depuis un environnement réseau.

### Vérification post-correctif
- 0 route interne morte détectée par scan des destinations littérales.
- 0 import `https://esm.sh/...` détecté dans `app/`, `components/`, `lib/` ou `packages/`.
- 0 dossier `/jobly/` dupliqué dans le livrable.
- 1 seul `schema.prisma` livré.
- Aucun secret évident en clair détecté lors du contrôle statique.
- `next build` complet non exécuté localement faute de `node_modules` et d'accès npm; validation Vercel obligatoire pour la compilation finale.

---

## CHECKPOINT 16/09/2026 — TALENT CANARY UI V7

Direction visuelle Talent appliquée à l'ensemble du parcours Talent : blanc + bleu JOBLY + jaune canari, avec fond animé bleu/jaune type fumée conservé. Dashboard refondu selon la maquette de référence, et harmonisation étendue aux offres, candidatures, Career Brain, Career OS, Opportunity Intelligence, profil, CV, J'IA et Mobility Talent. Aucun changement de logique métier/API volontaire.

Audit associé : `AUDIT-TALENT-CANARY-V7-16-09-2026.md`.


## Checkpoint 16/09/2026 — TALENT CANARY V7.1
- Direction visuelle Talent harmonisée sur blanc + bleu JOBLY + jaune canari + navy/neutres.
- Les fonds photo du parcours Talent ont été retirés : le dashboard utilise désormais une composition graphique abstraite canari/bleu.
- Les animations de fond « fumée » Talent sont conservées.
- Authentification et page de choix de l’écosystème volontairement inchangées.
- Recruiter et Partner volontairement inchangés.


## Checkpoint 16/09/2026 — TALENT CANARY V7.2
- Design de référence Talent étendu aux surfaces offres, candidatures, Career Brain, Career OS, opportunités, CV/profil et Mobility Talent.
- Suppression du visuel photo du hero du dashboard Talent : écran désormais construit avec formes abstraites bleu + jaune canari.
- Les animations « fumée » bleu/jaune du fond Talent sont conservées.
- Authentification, page de choix de l’écosystème, Recruiter et Partner non modifiés.

## 2026-09-16 — V7.3 Opportunity Aggregator + PUB AUTO CASCADE
- Ajout d'une couche d'agrégation d'opportunités Talent : emplois, stages et formations externes.
- Ajout de `/api/opportunity-cascade` avec scoring `Prestige 50% + Match profil 50%`.
- Sources formation : recommandations externes existantes (`CourseRecommendation`) + intégration publique freeCodeCamp; les connecteurs nécessitant une authentification restent configurables côté serveur.
- Ajout du composant `OpportunityCascade` exactement entre le compteur d'offres et la liste des offres.
- Auto-cascade 10 opportunités max, 5 secondes par tour, 3 phases visuelles, 8 transitions aléatoires sans répétition consécutive, pause souris/tactile, swipe et flèches, reprise 5 secondes après navigation manuelle.
- Les liens externes restent des liens vers la source originale; aucun contenu de formation externe n'est copié dans JOBLY.
- Sources externes explicitement allowlistées dans `lib/externalTrainingSources.ts`; aucun scraping arbitraire n'est activé. Microsoft Learn est préparé mais reste désactivé tant que son authentification serveur n'est pas configurée. La documentation Microsoft confirme que son API de plateforme est gratuite mais authentifiée; freeCodeCamp expose actuellement une API GraphQL publique de métadonnées de curriculum. 


## CHECKPOINT 16/09/2026 — AUDIT E2E CONTINUITÉ + ONG
- Audit statique V7.3 effectué sur les routes/pages TypeScript/TSX.
- 55 pages/routes détectées et 149 fichiers TS/TSX inspectables.
- 0 destination interne littérale orpheline détectée sur les href/router analysés ; 0 `href="#"`.
- Les écrans Partner Profil et Paiement qui indiquaient « à venir » ont été rendus fonctionnels avec les APIs Partner existantes.
- Ajout de `lib/ngoOpportunitySources.ts` et affichage de 10 portails ONG/international dans Opportunity Intelligence : ReliefWeb, UNjobs, Impactpool, Idealist, Devex, DevNetJobs, UNjobs Cameroun, UN Careers, UNDP Careers, UNICEF Careers.
- Les liens ONG ouvrent les sources originales ; JOBLY ne copie pas leur contenu.
- Rapport complet : `AUDIT-E2E-CONTINUITE-16-09-2026.md`.
- P1 restant : validation runtime Supabase/Vercel, détail exact des cartes Opportunity Intelligence, tests de rôles et E2E mobile.
- **État :** P0 corrigés dans le livrable audit-patched ; build/runtime final à valider dans Vercel/Supabase.

## CHECKPOINT 16/09/2026 — AUDIT E2E P1 + FERMETURE DES PARCOURS
- Passe P1 réalisée sur la base du livrable V7.3 audit-patched.
- Le faux écran `/recruiter/jobs/new` a été supprimé au profit du vrai formulaire de création partagé avec l'édition `/recruiter/jobs/[id]`.
- Les métriques Recruiter `+3 cette semaine` / `+12 depuis hier` sont désormais calculées à partir des données chargées.
- La mention fictive « Profil entreprise vérifié – Orange Cameroun » a été remplacée par des contrôles génériques réellement vérifiables côté UI.
- Le claim « GPS Actif » du dashboard Mobility Partner a été remplacé par un état « Rapports à jour ».
- Le layout Mobility Partner transmet désormais le bearer token Supabase à `/api/mobility/partner/me`.
- Corrections TypeScript ciblées : `typeof JIA_NAME`, typage des entreprises Opportunity Aggregator et compatibilité fetch standard.
- Scan de navigation : 55 pages, 42 APIs, 0 `href="#"`, 0 destination interne littérale orpheline détectée.
- Rapport : `AUDIT-E2E-P1-16-09-2026.md`.
- Limite : le runtime Vercel/Supabase n'est pas exécuté dans cet environnement ; `npm ci/typecheck/build` restent à valider sur environnement avec dépendances et secrets configurés.

## CHECKPOINT 16/09/2026 — FUSION ROADMAP / FERMETURE DES SURFACES RESTANTES

À la demande du fondateur, la feuille de route, la vision Career Operating System et les surfaces existantes ont été recroisées afin de privilégier la fermeture du produit plutôt que l'ouverture de nouveaux chantiers isolés.

### Livré dans ce checkpoint
- Création et connexion de `/career-gps` vers Career OS.
- Création et connexion de `/career-gap` vers les écarts déterministes de Career OS.
- Création et connexion de `/readiness` vers le score de préparation existant.
- Création et connexion de `/opportunity-radar` vers Opportunity Intelligence.
- Création et connexion de `/market-intelligence` avec une V1 honnête basée uniquement sur les données disponibles dans Jobly (aucun chiffre externe inventé).
- Création de `/campus`, `/communities` et `/events` comme surfaces de parcours reliées aux fonctions existantes, sans prétendre disposer encore de backends spécialisés complets.
- Création de `/jobly-id` avec QR portable ; le QR ne contient pas de données sensibles et pointe vers le parcours de parrainage/public existant.
- Ajout d'un bloc Career Intelligence au dashboard Talent donnant accès direct à GPS, Gap, Radar et Jobly ID.
- Ajout de raccourcis correspondants dans Career OS.
- Ajout de raccourcis Mobility et Opportunités dans Bon Plan.

### Arbitrage de fin de projet
Les fonctionnalités documentées mais nécessitant encore une plateforme métier complète (communautés persistantes, catalogue d'événements, intelligence marché externe, Campus spécialisé) disposent maintenant d'une porte d'entrée fonctionnelle et explicite. Elles ne sont pas déclarées « production-complete » tant qu'un backend dédié n'est pas branché.

### État
🔧 CODÉ — navigation fermée et surfaces connectées.
🧪 VALIDATION BUILD/E2E Vercel-Supabase encore requise.

### Prochaine priorité
Ne plus multiplier les pages. Passer en mode **stabilisation finale** : build Vercel, typecheck, validation Supabase, tests des parcours critiques et correction des seuls blocages réellement observés.

## CHECKPOINT 16/09/2026 — FINALISATION TALENT / CAREER / SETTINGS / GMAIL / E2E
- Module Talent CV renforcé : import PDF/DOCX/TXT, création/édition d'un CV Jobly, score ATS déterministe, sauvegarde de versions et impression navigateur / Enregistrer en PDF.
- Nouveau parcours `/talent/settings` avec préférences, sécurité/confidentialité et déconnexion globale Jobly.
- Nouveau parcours `/partner/settings` avec paramètres communs et déconnexion globale Jobly.
- Paramètres Recruiter existants conservés et complétés par un accès depuis le profil.
- Connexion Gmail Recruiter : passage du faux branchement local à une initiation Google OAuth avec scopes Gmail readonly/send. L'accès réel aux messages reste conditionné à la configuration Google Cloud/Supabase et à la validation des scopes.
- Career OS, GPS, Gap, Readiness, Radar et Market Intelligence restent reliés au `/api/career-os` / Opportunity Intelligence existants ; aucun backend spécialisé fictif n'est déclaré comme production-complete.
- Audit statique final relancé après modifications : routes et destinations internes à contrôler avant livraison Vercel.
- Limite : `node_modules` absent dans le livrable source ; le build Next.js/Vercel ne peut pas être certifié localement sans installation des dépendances et secrets/runtime Supabase.

## CHECKPOINT 16/09/2026 — LIVRABLE VERCEL PRÉPARÉ
- Route inventory après finalisation : 66 pages Next.js détectées.
- Scan statique des références internes exécuté : 0 `href="#"`; les références internes littérales analysées ne présentent pas de destination orpheline.
- Le typecheck local n'est pas certifiable car `node_modules` et `package-lock.json` ne sont pas présents dans ce ZIP ; `tsc` global remonte donc uniquement des modules React/Next manquants liés à l'environnement, pas une validation de build.
- Un ZIP Vercel est généré à partir de cette version source ; validation finale Vercel/Supabase obligatoire après configuration des variables d'environnement et de Google OAuth/Gmail.

## CHECKPOINT 16/09/2026 — CORRECTIF BUILD VERCEL opportunityAggregator

- **Blocage Vercel observé à 05:24:** `lib/opportunityAggregator.ts:111` — `profileRes.data` était inféré comme `{}`, ce qui provoquait `Property 'targetRoles' does not exist on type '{}'`.
- **Correctif appliqué:** typage explicite de la ligne Profile via `ProfileRow = Partial<Record<keyof Profile, unknown>>` avant lecture de `targetRoles`, `targetCities`, `contractPreferences`, `remotePreference` et `preferredSectors`.
- **Renforcement associé:** typage explicite de la ligne Company dans le `map` pour éviter une inférence `any` dépendante du client Supabase non généré localement.
- **Cause confirmée:** erreur TypeScript de typage Supabase, pas une erreur de logique de matching.
- **Contexte Vercel:** compilation Next.js réussie (`Compiled successfully`), échec uniquement pendant le typecheck sur cette erreur.
- **Validation locale:** impossible de reproduire un `next build` complet dans l'environnement d'audit faute de dépendances installées et de registre npm accessible ; Vercel reste la validation finale.
- **Action suivante:** relancer le déploiement Vercel. Si un nouveau type error apparaît, corriger le prochain blocage jusqu'au `Build Completed`.

## CHECKPOINT 16/09/2026 — JOURNEY : NAVIGATION PAR GESTE TACTILE
- Le parcours `/?screen=journey` accepte désormais le balayage horizontal sur mobile.
- Swipe gauche : passe à la slide suivante ; depuis la dernière slide, ouvre J'IA.
- Swipe droite : revient à la slide précédente ; aucun dépassement avant la première slide.
- Seuil anti-faux-positifs : mouvement horizontal >= 55 px et nettement supérieur au mouvement vertical ; la vitesse ou une distance plus longue confirme le geste.
- `touchAction: pan-y` conserve le défilement vertical natif.
- Le bouton `Suivant →` reste disponible pour l'accessibilité et les utilisateurs qui préfèrent le clic.
- Indication visuelle discrète ajoutée : « Glisse vers la gauche pour continuer · vers la droite pour revenir ».
- Validation statique du fichier `app/page.tsx` effectuée après modification.

## 2026-09-16 — Dashboard Talent : données réelles + design plein écran
- Le dashboard Talent a été réaligné sur la maquette comme **référence UX uniquement** : aucun chiffre, employeur ou offre de démonstration n'est utilisé comme donnée métier.
- Les offres recommandées proviennent désormais de `/api/jobs` et affichent le `title`, `company`, `location`, `contract`, `remoteMode` et `matchPercent` réellement retournés par le backend.
- Le compteur d'offres provient de `totalActive` de `/api/jobs` ; le nombre de candidatures provient de `/api/applications`.
- Le score affiché sur le dashboard est explicitement **Profil complété** et calculé depuis les données du Talent, et non présenté comme un faux « match global ».
- Le dashboard ne charge plus `TalentBackground` : fond blanc plein écran, sans décor flottant derrière le contenu.
- Palette rendue plus vive : bleu JOBLY renforcé et jaune canari plus franc, avec contrastes et bordures plus visibles.
- La photo de profil réelle (`profilePhotoUrl`) est utilisée dans le header et dans le bloc profil du dashboard ; sinon l'initiale du Talent est affichée.
- La recherche du dashboard est maintenant un vrai champ et ouvre `/jobs?q=...`.
- Les cartes recommandées ouvrent le détail `/jobs/[id]?source=...` au lieu d'une liste générique.
- Les états vides restent accessibles : une absence de données n'empêche pas l'accès aux fonctionnalités.
- Checkpoint : **CODÉ → à valider par build Vercel + test mobile réel**.


## CHECKPOINT 16/09/2026 — V15 + Ecosystem no-scroll
- V15 Cascade corrigée : 4 secondes exactes (1s/1s/2s), 10 positions, anti-répétition des transitions, filtrage EMPLOI/STAGE avant top 10, emplacement après compteur/filtres, fond #FFFBE6, navigation swipe/flèches/dots et ouverture d'offre via alias `/offre/[id]`.
- Les données de cascade proviennent uniquement d'offres identifiables : aucune formation ne peut entrer dans la publicité emploi/stage et les annonces discovery sans URL source ou employeur identifiable sont exclues.
- Écran `/ecosystem` verrouillé à `100dvh` sans scroll ; sélecteur compact en grille pour garder tous les écosystèmes accessibles sur mobile.
- Écran `/jobs` : onglets Recommandées/Récents/Favoris et compteur dynamique `matchingCount`; aucune valeur métier fictive ajoutée.


## 25. CINEMATIC 15/10 V21 — 16/09/2026

### CODÉ
- Nouvelle couche `components/JoblyCinematic.tsx`.
- `/jobs` : feed d'opportunités réel via `/api/jobs` + `/api/applications`, Apply, recherche, bottom sheet.
- `/recruiter` : Match Lab basé sur `/api/recruiter/applications`, swipe et célébration match.
- `/talent/profile` : profil vidéo immersif avec parallax et bottom sheet.
- Navigation 3D/glass, haptics, micro-son, confettis et motion system.
- `public/jobly/cinematic-ui.png` généré pour la direction visuelle.
- `public/jobly/ambient-loop.mp4` généré comme boucle de démonstration.
### À VALIDER
- `npm run typecheck`, `npm run build`.
- E2E connecté Talent + Recruiter.
- Autoplay vidéo sur iOS/Android.
- Remplacement du fallback par les vrais pitchs vidéo backend.- Performance, accessibilité et reduced-motion.


## 26. CINEMATIC V21 — 16/09/2026 — CHECKPOINT
**Décision active :** reconstruction visuelle radicale des trois surfaces cœur (`/recruiter`, `/jobs`, `/talent/profile`) sans casser les APIs existantes.

**Codé localement :** motion/glass/haptic/audio/confetti, navigation glass, bottom sheets, recherche jobs, Apply réel, Match Lab réel, parallax profil.

**Assets générés :** `public/jobly/cinematic-ui.png`, `public/jobly/ambient-loop.mp4`, `public/jobly/icons-3d.svg`.

**Validation :** la syntaxe TSX du nouveau composant a été corrigée et `tsc` atteint ensuite uniquement des erreurs d'environnement parce que les dépendances npm (`react`, `next`, etc.) ne sont pas installées dans le runtime d'exécution. `npm ci` est impossible sans lockfile et `npm install` n'a pas pu terminer dans l'environnement réseau disponible. Build Vercel non déclaré comme validé.

**Limite assumée :** `ambient-loop.mp4` est un asset de démonstration généré à partir du visuel cinématique ; il n'est pas présenté comme un vrai pitch d'un candidat. Le prochain branchement backend devra fournir le média réel du Talent.

**GitHub :** tentative de push via l'intégration GitHub effectuée, mais l'API d'écriture a retourné HTTP 403 (`Resource not accessible by integration`). Aucun push n'est donc prétendu effectué.


---

# 25. CINEMATIC V22 — SHARED ELEMENT + REAL TALENT PHOTO — 16/09/2026

## Décision
Le redesign passe de la simple navigation vers une transition de produit : le talent sélectionné devient le profil.

## Implémentation
- Recruiter : clic sur le nom / talent → overlay de morphologie cinématique avant navigation.
- Données du talent stockées temporairement dans `sessionStorage` pour préserver le contexte pendant la transition.
- `/api/recruiter/applications` expose désormais `userId`.
- Profil : lecture du talent sélectionné et utilisation de `profilePhotoUrl` réel quand il existe.
- Le profil conserve un fallback vidéo de prototype uniquement lorsque le talent n'a pas encore de média réel.
- CTA play, haptics, micro-son, parallax et bottom sheet conservés.
- Aucun champ de pitch vidéo réel n'a été inventé : le backend actuel ne renvoie pas de `pitchVideoUrl`. Le composant est prêt à l'utiliser lorsqu'un vrai champ/API sera disponible.

## Validation technique
- Parse JSX/TypeScript du composant vérifié : plus d'erreur de syntaxe.
- Le check TypeScript complet reste impossible dans l'archive sans `node_modules` ; les erreurs restantes sont des modules/dépendances absents de l'environnement de validation, pas une erreur de syntaxe du composant.
- GitHub push non effectué : l'intégration GitHub disponible a renvoyé HTTP 403 sur l'écriture.

## Statut
**🔧 CODÉ → 🧪 TEST TÉLÉPHONE / VERCEL À FAIRE**

## Prochaine tâche
Brancher le **vrai Video Pitch Talent** dans le modèle/API existant, puis tester la chaîne :
`Recruiter → swipe → 94% match → morph → profil → play pitch → contact`.

---

# CHECKPOINT #26 — TRUE VIDEO PITCH ENGINE V23 — 16/09/2026

## Objectif
Faire passer le redesign Cinematic du prototype avec média de démonstration au **vrai pitch vidéo du Talent**, exploitable par le Recruiter.

## Implémenté
- Nouveau endpoint `POST/GET/DELETE /api/auth/video-pitch`.
- Bucket Supabase `talent-pitches` créé automatiquement s'il n'existe pas.
- Formats acceptés : MP4, WebM, MOV.
- Taille maximale : 25 Mo.
- Validation obligatoire : 5 à 8 secondes.
- Enregistrement caméra + micro directement depuis `/talent/profile` avec arrêt automatique à 8 secondes.
- Import vidéo depuis le téléphone/ordinateur.
- Remplacement et suppression du pitch.
- Nouvelles colonnes `User.pitchVideoUrl`, `pitchVideoStoragePath`, `pitchVideoDurationMs`, `pitchVideoUpdatedAt`.
- `/api/profile` expose le pitch du Talent connecté.
- `/api/recruiter/applications` expose le pitch vidéo réel du candidat.
- Match Lab Recruiter : autoplay muted du vrai pitch, play/pause, haptics et fallback honnête si aucun pitch.
- Profil partagé : lecture du vrai pitch si présent; aucune vidéo de démonstration n'est présentée comme un pitch candidat.
- Migration idempotente : `supabase/20260916090000_talent_pitch.sql`.
- Prisma mis à jour.
- Documentation : `TRUE-VIDEO-PITCH-ENGINE-V23.md`.

## Contrôle qualité
- Le code reste dans la palette sacrée JOBLY.
- Le flux ne fabrique aucune identité vidéo.
- La durée est contrôlée côté client puis imposée côté serveur.
- La suppression retire aussi le fichier Storage précédent.

## Statut
**CODÉ → À TESTER SUPABASE + MOBILE + VERCEL**

## Blocage externe
Le push GitHub automatique reste à effectuer dès que l'intégration GitHub accepte l'écriture; les tentatives précédentes ont renvoyé HTTP 403.

## Prochaine action
Appliquer `supabase/20260916090000_talent_pitch.sql`, puis tester sur téléphone : enregistrer 6 s → publier → ouvrir le compte Recruiter → vérifier que le même pitch réel apparaît dans le Match Lab et dans le profil partagé.

# CHECKPOINT 18/09/2026 — J’IA CEO DIGITAL

## Décision produit figée
J’IA possède deux dimensions :
1. **Career Intelligence** pour les utilisateurs ;
2. **CEO Intelligence** pour l’administrateur/fondateur.

Le rôle CEO est un pilotage digital business 360° et ne doit pas être réduit à un chatbot d’administration.

## Périmètre conçu
- CEO Intelligence
- BI
- Growth
- Commercial
- Finance
- Market Intelligence
- Operations
- Customer Intelligence

## Cockpit administrateur cible
- situation globale ;
- alertes ;
- projections 7/30/90 jours ;
- Profitability Engine ;
- Market Watch ;
- CEO Actions ;
- KPI temps réel ;
- objectifs Jobly, équipes et Partners ;
- rapports hebdomadaires/mensuels ;
- prédictions de rentabilité ;
- veille concurrentielle web sourcée ;
- benchmarking ;
- recommandations commerciales, marketing et B2B/Partners avec KPI de suivi.

## Boucle CEO
**Observer → Comprendre → Prédire → Décider → Exécuter → Mesurer → Corriger → Apprendre.**

## Confidentialité
Business Core strictement séparé de J’IA user-facing. Finances, marges, objectifs, prévisions, stratégie, KPI internes, concurrence, commissions et données permettant de les déduire doivent être protégés par permissions techniques et audit.

## Gouvernance
J’IA assiste l’administrateur. Elle peut analyser, alerter, simuler, recommander et préparer. Les décisions juridiquement ou financièrement engageantes restent sous validation humaine explicite.

## Statut honnête
🟡 **CONÇU / À IMPLÉMENTER** — le mandat CEO est maintenant formellement intégré à la documentation de référence. Le cockpit, Profitability Engine, Market Watch, CEO Actions et reporting automatisé doivent encore être construits puis validés avec des données réelles.

## Prochaine brique de construction
**CEO Intelligence Core → Admin Cockpit → Profitability Engine → Market Watch → CEO Actions → Reporting → contrôle d’accès/audit → validation E2E.**


# CHECKPOINT 19/09/2026 — STABILISATION PRODUCTION + RLS

## Production Vercel
- Déploiement production actuel : `dpl_HxyQM398puLXHEENjA5HEA6DnpQj`.
- Commit : `1b94ecc08b40952393f62dd1109c6c8c95fe3b3e`.
- État Vercel : **READY**, cible **production**, alias `jobly-c0651.vercel.app`, aucune erreur d'alias.
- La page d'accueil et `/jobs` répondent HTTP 200 en production.
- Les API protégées testées sans session refusent correctement l'accès (ex. `/api/me` → 401).
- Aucun cluster d'erreur runtime Vercel détecté sur les dernières 24 h.

## Supabase / sécurité-performance
- Index FK `PromoCode_createdby_idx` ajouté.
- Optimisation des politiques RLS utilisant `auth.uid()` / `auth.role()` avec formes d'initialisation mises en cache.
- Une seconde passe a corrigé les 7 avertissements RLS initplan restants sur AiUsage, Subscription, RecruiterGmailConnection et JiaUpgradeNudge.
- Les seuls avertissements performance restants sont les index actuellement inutilisés et une double policy SELECT intentionnelle sur RecruiterJob ; aucun index n'est supprimé sans données de trafic suffisantes.
- Les 16 tables RLS sans policy restent volontairement protégées pour les flux serveur/service-only ; aucune policy publique n'a été ajoutée aveuglément.
- Deux points de configuration Supabase restent hors migration SQL : déplacement de pg_net hors du schéma public et activation de la protection contre les mots de passe compromis.

## État réel
**Production déployée et techniquement stable sur les parcours anonymes testés.** La validation E2E authentifiée Talent/Recruiter/Partner et le branchement paiement/iClan restent des validations métier distinctes et ne doivent pas être déclarés terminés sans parcours réel.


### Audit navigation — 19/09/2026
- **Correction appliquée :** `components/PageHeader.tsx`
- **Avant :** l'avatar du header envoyait tout profil non-Talent vers `/dashboard`, y compris depuis les espaces Recruteur et Partner.
- **Après :** le header route vers `/talent/profile`, `/recruiter/profile` ou `/partner/profile` selon l'écosystème ; le comportement par défaut reste `/dashboard`.
- **État :** 🔧 CODÉ — NON VALIDÉ
- **Build :** `npm run build` réussi sur le commit de correction via CI GitHub (PR #5).
- **Validation humaine :** non effectuée ; test téléphone réel encore requis.

### Corrections interface demandées — 19/09/2026

#### PAGE D’ACCUEIL
- **Fichier :** `app/page.tsx`
- **Avant :** libellé `Career OS`, trait droit de 90 px, 3 cartes de valeur, footer légal visible.
- **Après :** libellé `Your Career OS`, trait canari `#FFD60A` de 54×5 px légèrement courbé, mention `Powered by J'IA` avec l’esthétique J’IA existante, 4 cartes de valeur, footer légal retiré de l’accueil et espacement resserré.
- **État :** 🔧 CODÉ — NON VALIDÉ
- **Build Vercel :** READY sur le déploiement de la correction.
- **Validation humaine :** test téléphone réel encore requis.

#### PAGE CRÉER MON COMPTE
- **Fichier :** `app/page.tsx`
- **Avant :** sous-titre précédent, contenu centré.
- **Après :** sous-titre `Veuillez remplir vos informations d’identification.`, Nom/Prénom/Téléphone/Adresse e-mail alignés à gauche, phrase `Ton numéro est enregistré...` supprimée.
- **État :** 🔧 CODÉ — NON VALIDÉ
- **Build Vercel :** READY sur le déploiement de la correction.
- **Validation humaine :** test téléphone réel encore requis.

#### RÉCUPÉRATION MOT DE PASSE
- **Fichiers :** `lib/auth.ts`, `app/auth/reset-password/page.tsx`
- **Avant :** le lien Gmail passait par `/auth/callback` avant la page de configuration et la redirection finale pouvait laisser l’expérience bloquée.
- **Après :** le lien de récupération ouvre directement `/auth/reset-password`, la page traite les liens Supabase PKCE (`code`) et `token_hash` de récupération, puis force une navigation complète vers `/ecosystem` après changement du mot de passe.
- **État :** 🔧 CODÉ — NON VALIDÉ
- **Build Vercel :** READY sur le déploiement de la correction.
- **Validation humaine :** test réel Gmail → nouveau mot de passe → retour dans Jobly encore requis.

# CHECKPOINT 20/09/2026 — J’IA DÉFINITIVE / MOTION SYSTEM

## Décision du fondateur

La référence visuelle de J’IA fournie le 20/09/2026 est désormais la **référence visuelle maître** du personnage.

Elle doit conserver :
- une jeune femme africaine adulte, sophistiquée et élégante ;
- une présence de griotte moderne / gardienne de mémoire ;
- cheveux noirs naturellement crépus, coiffure simple ;
- lunettes rondes dorées ;
- blazer bleu et foulard soie ambre/or à motif géométrique discret ;
- pin minimaliste « J’IA » ;
- apparence humaine et organique ;
- aucune esthétique robotique/cyborg ;
- aucun élément corporate inutile (tablette, dashboard, mallette, badge RH, casque, antenne, etc.).

**Règle : les animations ne doivent pas modifier ou dénaturer cette identité.**

## Décision d'interaction

J’IA doit exprimer ses intentions par **des gestes réellement animés du personnage**, et non par des emojis utilisés comme substitut à l'animation.

### Vocabulaire gestuel cible — 24 gestes

**CORE**
1. Saluer / accueillir
2. Analyser / réfléchir
3. Pointer / expliquer
4. Écrire / prendre des notes
5. Valider / cocher
6. Alerter / attention
7. Envoyer / postuler
8. Célébrer / embauché

**ÉMOTIONNELS**
9. Clin d’œil complice
10. Rassurer
11. Encourager
12. Déçue mais motivante
13. Surprise / offre parfaite
14. Curieuse
15. Fatiguée mais continue
16. Fière

**BUSINESS**
17. Présenter un graphique
18. Serrer la main / partenariat
19. Présenter une équipe
20. Expliquer PAY OS
21. Appeler / relation RH
22. Filtrer / trier
23. Sécuriser / confidentiel
24. Dire au revoir / à demain

## Architecture cible

Le moteur J’IA devra suivre :

`CONTEXTE → INTENTION → MESSAGE → GESTE → CIBLE/POSITION → VOIX → ACTION`

Le geste doit être contextualisé. Exemple : lorsque J’IA demande de cliquer sur un bouton, elle doit pouvoir **pointer réellement vers ce bouton**, avec une position recalculée selon l'écran et le viewport mobile.

La voix et l'animation faciale suivent :

`INTENTION → TEXTE LOCALISÉ → VOIX → BOUCHE / EXPRESSION`

Le texte et la voix doivent suivre la langue active de l'utilisateur.

## Principe de comportement

J’IA devient une couche d'assistance transversale du Career OS :
- présence discrète ;
- assistance contextualisée ;
- anticipation ;
- proposition de prochaine action ;
- guidage visuel ;
- accompagnement d'une difficulté ;
- action lorsque le système l'autorise ;
- confirmation du résultat.

Elle ne doit pas bouger en permanence. Chaque animation doit porter une information ou une intention.

## État honnête

**🟡 SPÉCIFIÉ / RÉFÉRENCE VISUELLE FIGÉE — NON IMPLÉMENTÉ**

La référence visuelle et le vocabulaire des 24 gestes sont documentés. Le moteur d'animations, les assets/rigs nécessaires, la synchronisation bouche/voix et les tests téléphone restent à implémenter.

**Important :** cette section ne constitue pas une validation de l'animation. Aucune animation J’IA ne doit être déclarée « validée » avant un test réel sur téléphone.


# CHECKPOINT 20/09/2026 — J’IA MOTION SYSTEM IMPLÉMENTÉ

La première couche exécutable du Motion System J’IA est désormais codée dans components/WaterScene.tsx et components/JiaMaster.ts.

- La référence visuelle fournie par le fondateur est embarquée comme master asset, sans dépendance CDN.
- Les 24 intentions gestuelles définies dans le vocabulaire J’IA disposent désormais d’un preset d’animation sémantique.
- Le parcours d’accueil J’IA active automatiquement les intentions welcome → analyze → reassure ; aucune animation continue non contextualisée n’est introduite après cette séquence.
- Le moteur accepte désormais une intention explicite : gesture, message, target, voice.
- La cible contextuelle peut être affichée comme repère lorsque J’IA guide une action.
- La voix navigateur est préparée via Web Speech API lorsque voice: true est demandé ; la langue suit le document actif FR/EN.
- prefers-reduced-motion est respecté.

**État honnête :** le moteur 2D et le vocabulaire sémantique sont implémentés. Ce n’est pas encore un rig anatomique avec animation indépendante des bras, mains, yeux et bouche. Cette étape reste nécessaire pour atteindre le niveau final de « geste réellement physique » défini dans la spécification.


# CHECKPOINT 20/09/2026 — PROJET VERCEL CANONIQUE VERROUILLÉ

## Règle de continuité — NON NÉGOCIABLE
Le projet Vercel officiel de JOBLY est désormais explicitement verrouillé :

- **Vercel : jobly-c0.6.5.1**
- **Project ID : prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ**
- **Team : PORTFOLIO / portfolio-5555**
- **GitHub : kenzimayaka-glitch/Jobly**
- **Branche : main**
- **Alias attendu : jobly-c0651.vercel.app**

### Règle absolue
**Ne jamais changer de projet Vercel par erreur.** Toute opération de déploiement, configuration, diagnostic, rollback ou validation doit cibler ce projet et aucun autre, sauf instruction explicite du fondateur.

Les projets historiques/doublons suivants sont hors périmètre : jobly_v0.1, jobly, jobly-v23, jobly-v23-test, jobly-v23-schema-test.

### État au moment du checkpoint
- Le dernier déploiement de jobly-c0.6.5.1 est en **ERROR**.
- Commit concerné : d56c7b3f11b63a47b2f246fd0b28e71b00339fdd — fix(jia): normalize generated source newlines.
- Le déploiement précédent **READY** reste disponible comme rollback candidate : dpl_6gHKxWqD1KshbeoFYKZUvknC9w6L, commit b8dc6ecf4247b7ea3ed85b11383000e502c690fc.
- Les déploiements du projet canonique sont bien reliés à kenzimayaka-glitch/Jobly sur main.

**Consigne pour toute IA / développeur : lire ce checkpoint et Statut.md avant toute modification ou action Vercel.**


# CHECKPOINT 20/09/2026 — J’IA VOICE COMMAND / WAKE WORD

## Décision produit figée
Pour qu’une phrase soit interprétée comme une commande d’action J’IA, l’utilisateur doit commencer par prononcer « J’IA ». Toute parole sans ce préfixe est ignorée par le moteur de commande.

J’IA explique elle-même cette règle à l’utilisateur : elle annonce que ses actions commencent par « J’IA », afin que le fonctionnement soit découvert naturellement.

## Voix
- Web Speech API activée côté navigateur lorsque le moteur vocal est disponible.
- J’IA peut parler en français ou en anglais selon la langue active du document.
- Écoute continue après autorisation du navigateur ; une première interaction peut être nécessaire pour déclencher/autoriser le microphone selon les politiques du navigateur.
- Indicateur vocal visible : écoute / vocal / indisponible.

## Commandes vocales V1 reliées
- recherche d’offres compatibles ;
- filtrage CDI / CDD / Stage / Remote ;
- ouverture d’une offre ;
- demande de candidature ;
- transmission de la commande à la couche d’action J’IA.

Le flux utilise un événement interne jobly:jia-command afin de séparer compréhension vocale et exécution métier. Les surfaces métier peuvent ainsi recevoir les mêmes intentions sans dupliquer le moteur vocal.

## Barrière financière — NON NÉGOCIABLE
Le moteur vocal bloque explicitement toute commande de paiement, transfert d’argent ou transaction. J’IA peut expliquer ou guider un parcours financier, mais ne peut jamais exécuter ni confirmer un paiement.

Cette interdiction est appliquée avant l’émission de l’événement d’action : une commande financière n’atteint donc pas la couche métier J’IA.

## Mobilité du personnage
J’IA reste immobile par défaut. Elle se déplace uniquement par glisser-déposer manuel de l’utilisateur. La bulle de dialogue reste attachée au même conteneur et se déplace avec elle.

## Visage / rig
Le rig ne suit plus le curseur et ne fait plus pivoter automatiquement le corps. Les micro-expressions de clignement et de synchronisation vocale restent indépendantes de la position du personnage.

## État honnête
**🔧 CODÉ → 🧪 À VALIDER SUR TÉLÉPHONE + VERCEL**

La commande vocale et son garde-fou financier sont codés. La compatibilité exacte de Speech Recognition dépend du navigateur et doit être validée sur les appareils cibles. Les actions métier supplémentaires devront écouter jobly:jia-command sans contourner la barrière financière.


# CHECKPOINT 20/09/2026 — J’IA SETTINGS / ACCÈS PAR ÉCOSYSTÈME

## Implémenté
- Nouveau composant : `components/JiaPreferences.tsx`.
- Configuration ajoutée aux paramètres **Talent**, **Recruiter** et **Partner**.
- Accès J’IA : activé/désactivé.
- Réponse J’IA : **texte seulement** ou **vocal**.
- Notification J’IA : **texte seulement** ou **vocal**.
- Recommandations proactives : activées/désactivées.
- Préférences séparées par écosystème.
- Persistance Supabase dans `public.jia_preferences`.
- RLS activée : un utilisateur ne peut lire/modifier que ses propres préférences.
- Migration appliquée sur **JOBLY-PROD**.

## Commits
- `86edc371e08dea424fc80e5a611a486d607129dc` — composant J’IA Settings.
- `8520cb1f16a44c5022a1a941a2c5f77e6fb0d868` — intégration Talent/Partner.
- `5900926d67e0e0d38e2ceda20c1413e9d282fd98` — intégration Recruiter.

## État honnête
**🔧 CODÉ + PERSISTANCE DB → 🧪 BUILD / VERCEL / TEST MOBILE À VALIDER**.


---

## CHECKPOINT CTO — 20/09/2026 — J’IA BRAIN V1 TRANSVERSAL

### Réalisé dans ce passage
- Création du noyau serveur `lib/jia/brain.ts` : contexte mémoire + événements récents + CareerAssessment → orchestration IA → intention → confiance → action proposée → trace `JiaIntelligenceTrace`.
- Nouvelle API authentifiée `POST /api/jia/brain` avec consentement obligatoire.
- Nouvelle API authentifiée `GET/PUT /api/jia/preferences` pour centraliser les préférences J’IA par écosystème.
- J’IA Presence reliée au Brain après chaque commande vocale, tout en conservant la règle stricte du wake word « J’IA ».
- Le mode vocal configuré est désormais respecté par la présence J’IA.
- La proactivité Talent respecte désormais `access_enabled` et `proactive_recommendations`, et expose le mode de notification configuré.
- Correction P0 du build : `filteredJobs` était référencé avant sa déclaration dans `JoblyOfferFeed.tsx`.

### Validation technique
- GitHub Actions exécute automatiquement `npm install` puis `npm run build` sur chaque push `main`.
- Les premiers runs de ce passage ont correctement détecté l’erreur TypeScript puis le correctif a été poussé.
- **À ce checkpoint, le dernier build GitHub est encore en cours : ne pas le déclarer VALIDÉ avant conclusion SUCCESS.**
- Vercel reste le projet canonique verrouillé ; aucun changement de projet n’a été effectué.

### Limite de ce checkpoint
La fondation du cerveau transversal est maintenant branchée, mais les fonctions externes qui nécessitent des fournisseurs/permissions non présents (notamment push système hors navigateur et certaines actions métier) ne doivent pas être décrites comme opérationnelles tant qu’elles n’ont pas passé CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.


---

### 20/09/2026 — J’IA — CHANTIER COMPLET PRÉPARÉ POUR VALIDATION

Le chantier J’IA a été repris en bloc sur la branche `chore/jia-complete-bulk`, sans déclencher de nouveau build Vercel.

**Corrections intégrées :**
- représentation J’IA agrandie et contenue sans clipping ; suppression du fond blanc par traitement transparent conservée ;
- visage animé : clignement des yeux, regard, sourcils, bouche et lip-sync visibles ;
- mouvements de tête et micro-mouvements pilotés par les gestes sémantiques ; aucun déplacement autonome par défaut ;
- dialogue lisible : fond jaune canari `#FFE135`, texte bleu `#0057B8`, bordure bleue, sans flou ;
- déplacement manuel de J’IA conservé par glisser-déposer ; le dialogue suit le personnage ;
- mode Texte/Vocal réellement respecté ; le micro et la synthèse vocale ne démarrent plus en mode texte ;
- accès J’IA désactivé respecté ;
- prédictions proactives bloquées lorsque J’IA est désactivée ;
- frontière financière renforcée dans le Brain : aucune proposition d’action de paiement/transfert/transaction ne peut être retournée comme action J’IA ;
- Brain transversal, préférences Talent/Recruiter/Partner et API proactives conservés ;
- règle de commande vocale `J’IA` conservée.

**État :** 🔧 CODÉ EN BLOC → 🧪 BUILD/E2E À VALIDER.

**Important :** conformément à la nouvelle règle du fondateur, aucun build Vercel n’est lancé automatiquement. La branche doit être validée puis fusionnée/soumise au build uniquement après autorisation explicite.


## 20/09/2026 — J’IA — DERNIÈRE PASSE BULK EFFECTUÉE

- Guard financier du Brain corrigé : une demande financière ne peut produire aucune action proposée.
- Commande vocale `J’IA, sauvegarde/enregistre...` rendue fonctionnelle sur les offres via favoris persistés côté navigateur.
- Mouvement autonome désactivé dans `WaterScene` : J’IA reste immobile jusqu’au déplacement manuel par l’utilisateur.
- Chantier J’IA regroupé et prêt pour validation technique globale.
- **Aucun build Vercel soumis** conformément à la règle du fondateur.
- État : **CODE BULK FINALISÉ → BUILD + E2E + CHECKING VISUEL À AUTORISER**.


# CHECKPOINT 21/09/2026 — AUDIT TRADUCTION FR ↔ EN — NON CERTIFIÉ

## État
- Audit intégral FR ↔ EN : **EN COURS / NON CERTIFIÉ**.
- L’audit a confirmé que l’existence de dictionnaires/locales ne suffit pas à certifier toute l’application.
- La surface authentification/onboarding a été inspectée et plusieurs chaînes utilisateur précédemment hardcodées ont été identifiées comme devant passer par le système de langue.
- `components/LanguageSync.tsx` a été ajouté pour synchroniser `document.documentElement.lang` avec la langue active stockée dans `jobly-lang`.
- `app/layout.tsx` a été ajusté pour monter ce synchroniseur global.
- Production Vercel reste actuellement **READY**, mais le dernier déploiement READY confirmé pointe encore vers l’ancien commit de design `78ffb8b...`; les corrections de traduction ne sont donc pas certifiées en production.

## Certification bloquée jusqu’à
1. Inventaire exhaustif de toutes les routes, composants et états utilisateur.
2. Audit des chaînes visibles, conditionnelles, dynamiques/API/backend et J’IA.
3. Détection et correction des chaînes hardcodées hors i18n.
4. Vérification des clés manquantes, inutilisées, dupliquées et incohérentes.
5. Vérification du changement FR ↔ EN et conservation du contexte sur toutes les routes.
6. Vérification responsive mobile/desktop des textes traduits.
7. Build complet, tests, régression et nouveau contrôle des chaînes.
8. Déploiement puis vérification de la production sur le commit certifié.

**Règle : aucune certification “terminé/go live” avant validation de l’ensemble de ces points.**


## CHECKPOINT 26/09/2026 — TALENT OFFERS / MATCH ADAPTATIF / UI

### Offres & matching
- Le score de compatibilité est calculé **offre par offre** : seuls les critères réellement détectés dans l’offre participent au score.
- Critères détectés selon le contenu de l’offre : métier/fonction, compétences, expérience, niveau d’études, langues, localisation, secteur, contrat et télétravail.
- Une information candidate inconnue est affichée comme **Non renseignée** et réduit la confiance plutôt que d’être assimilée automatiquement à un échec.
- **Les offres qui vous correspondent** utilise un seuil de 50 % de compatibilité.
- Le détail du score reste cliquable et affiche critères, attendu, données connues du profil et confiance.
- **Adapter mon CV pour cette candidature** ouvre le CV Studio avec l’offre déjà ciblée.

### Interface Talent
- Surface principale : **Offres** ; sous-titre : **J’IA se charge de tout**.
- Sélection principale : **Vos meilleurs offres** ; sous-titre : **Les offres qui correspondent le mieux à votre profil actuel**.
- Compteur dynamique : **X offres disponibles aujourd’hui**, basé sur le nombre réel d’offres retournées.
- Recherche : bouton explicite intégré dans le champ.
- Les deadlines/expirations ne sont plus présentées comme élément prioritaire dans les cartes.
- La logique de fraîcheur à 60 jours n’est plus utilisée pour le classement du flux.
- Dashboard Talent réaligné sur la palette Jobly bleu royal / canari / surfaces claires.
- Le vocabulaire « Opportunités » a été retiré des libellés concernés au profit de « Offres ».

### Logos entreprise
- CompanyLogo utilise un proxy same-origin /api/company-logo/image avant les favicons externes.
- Google Favicon et DuckDuckGo restent des fallbacks.
- Le cache navigateur a été versionné pour invalider les anciennes résolutions défaillantes.

### État
**🔧 CODÉ → 🧪 BUILD / VERCEL / VALIDATION VISUELLE À CONFIRMER.**

## CHECKPOINT 26/09/2026 — HARDENING FINAL DU MATCHING

Avant le prochain build unique, le moteur d'offres a reçu une passe de durcissement :
- absence totale de données d'expérience ≠ 0 année : le critère devient **Non renseigné / UNKNOWN** et réduit la confiance au lieu de pénaliser artificiellement le candidat ;
- extraction des compétences attendues renforcée à partir des tags, du vocabulaire de compétences métier/technique et des sections d'exigences ;
- les compétences détectées sont comparées aux compétences réellement présentes dans le profil candidat ;
- la langue explicitement portée par l'offre est désormais incluse dans le matching ;
- les types de données non textuels dans `aiSkills` sont ignorés plutôt que transformés en valeurs parasites ;
- le dashboard Talent consomme désormais `totalAvailable` et ne met en avant que les offres à **50 % ou plus** dans son carrousel de correspondances.

Le flux marché conserve le total de toutes les offres disponibles ; le filtre **Les offres qui vous correspondent** applique le seuil de 50 % sans masquer artificiellement le marché global.

**État : 🔧 CORRIGÉ → 🧪 TYPECHECK / BUILD / VALIDATION VISUELLE À CONFIRMER.**

# CHECKPOINT 26/09/2026 — PRÉPARATION DU BUILD UNIQUE FINAL

## Référence consolidée
- Branche : `main`
- Commit de référence après les corrections de matching : `e5d0bddf51ef2581c963b4c68716ce0e4698459d`.
- Projet Vercel canonique : `jobly-c0.6.5.1` — aucun nouveau projet créé.

## Principe de consolidation
Les anciens déploiements Vercel en erreur ne sont pas des builds à fusionner individuellement : leurs modifications sont déjà cumulées dans l'historique de `main`. La cible est donc un **seul build final de l'état consolidé**.

## État de validation
- Corrections de matching : **CODÉES**.
- Documentation README + Statut : **MISE À JOUR**.
- Build complet depuis cet environnement : **NON CERTIFIÉ**, car le dépôt ne peut pas être cloné/exécuté localement ici et aucun workflow GitHub exploitable n'est associé au commit de référence.
- Logs des anciens déploiements : **NON RÉUTILISABLES POUR CERTIFIER LE NOUVEAU CODE**.
- Déploiement unique : **EN ATTENTE DU RÉTABLISSEMENT DU CONNECTEUR VERCEL**. La tentative retourne actuellement `Tool deploy_to_vercel not found`.

## Règle opérationnelle
Ne pas lancer plusieurs builds de dépannage. Une fois le connecteur Vercel rétabli, exécuter dans l'ordre :
1. build unique de `main` ;
2. lecture des logs ;
3. correction uniquement si nécessaire ;
4. nouveau build uniquement si une correction est indispensable ;
5. déploiement final et vérification de l'état `READY`.

**État honnête : 🔧 CONSOLIDÉ → 🧪 BUILD UNIQUE / VALIDATION VERCEL À EFFECTUER.**


## CHECKPOINT 26/09/2026 — AUDIT JOB SOURCES CAMEROUN

**AUDIT SOURCES : TESTÉ / DOCUMENTÉ** — voir `AUDIT-JOB-SOURCES-2026-09-26.md`.

La production JOBLY-PROD contient actuellement **232 offres externes actives** : Job in Cameroun 99, Emplois Cameroun 66, JobInfoCamer 35, FNE Cameroun 21, Emploi.cm 9, Cameroon Desks 2.

Sources supplémentaires auditées :
- **MinaJobs : RSS public identifié et réutilisation autorisée avec lien retour selon la page RSS — POC prioritaire.**
- **Techmap : couverture Cameroun documentée, API/feed disponible — test à effectuer.**
- **JobsPipe : API normalisée avec filtre pays — couverture Cameroun à mesurer avec clé réelle.**
- FNE / Emploi.cm / JobInfoCamer / AfricaWork : offres publiques identifiées, mais aucun API/feed public suffisamment confirmé pour une activation automatique à ce stade.

### Plan d'ingestion
1. MinaJobs RSS → POC normalisation/upsert/déduplication.
2. Techmap CM → mesure volume/fraîcheur/doublons.
3. JobsPipe CM → mesure couverture/coût/doublons.
4. FNE / Emploi.cm / JobInfoCamer / AfricaWork → API/feed officiel ou partenariat avant ingestion.

Le schéma `Job` possède déjà `sourceKey`, `externalId`, `contentHash`, `sourcePublishedAt` et `lastSeenAt`, permettant une ingestion multi-source sans changement de modèle immédiat.

**Aucun déploiement Vercel n'a été déclenché pendant cet audit.**

---

# CHECKPOINT 26/09/2026 — CANDIDATURE WHATSAPP / ONBOARDING RECRUITER

## Décision produit figée

Le parcours complet **Talent → candidature WhatsApp → CV recruteur → découverte des autres talents → création compte Recruiter → code d'accès à usage unique → récupération automatique de l'offre** est désormais documenté comme référence produit.

### Décisions principales

- WhatsApp est un **canal de candidature**, pas un remplacement du compte Jobly.
- Une candidature WhatsApp crée/conserve une vraie **Application Jobly** liée au Talent et au Job.
- Le recruteur non inscrit voit le **CV du candidat ayant postulé**, mais pas son analyse J’IA avant création de compte.
- L'interstitiel **Voir / Fermer** permet de découvrir uniquement les **autres talents qui matchent l'offre et n'ont pas postulé**.
- **Fermer** ramène au CV du candidat postulant, consultable/téléchargeable sans création de compte.
- **Voir les coordonnées** d'un autre profil déclenche le parcours de création de compte.
- Jobly génère alors un **code d'accès numérique à 6 chiffres**, temporaire et à usage unique, lié au contexte sécurisé de l'offre/candidature.
- L'affichage du code déclenche le parcours de téléchargement/installation Jobly.
- Le recruteur installe Jobly, crée son compte, choisit **Recruiter**, puis saisit le code.
- Le code valide la continuité du parcours et permet à Jobly de rattacher automatiquement l'offre au nouveau compte.
- Le recruteur ne recrée pas l'offre.
- Après connexion, il retrouve l'offre, la candidature du Talent ayant postulé, puis les futures candidatures.
- À partir du compte Recruiter, l'analyse J’IA du candidat ayant postulé devient accessible selon les permissions.
- Les coordonnées des autres profils restent soumises aux entitlements/abonnement.
- Le code ne constitue pas une preuve juridique de propriété de l'entreprise : le système distingue contexte d'offre revendiqué, identité, entreprise vérifiée et autorisation.
- Le modèle cible prévoit un mécanisme d'**AccessClaim** à usage unique/expiration/anti-réutilisation.

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE**

### Non encore certifié

- implémentation complète du claim/code ;
- persistance sécurisée ;
- expiration et invalidation ;
- détection du contexte de provenance après installation ;
- liaison automatique Job → Recruiter ;
- retour direct au CV initial ;
- contrôle des permissions ;
- intégration abonnement/entitlements ;
- tests E2E mobile ;
- validation production.

**Règle CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ : cette décision ne doit pas être déclarée implémentée tant que les étapes techniques et les tests réels ne sont pas effectués.**


# CHECKPOINT 26/09/2026 — J’IA RECRUTEMENT : MATCHING → PROJECTION → FEEDBACK

## Modèle d'intelligence figé

J’IA ne doit pas être réduite à un simple indicateur « ce candidat correspond / ne correspond pas ». Le modèle cible sépare explicitement :

1. **Matching Engine — Est-ce que le profil correspond à l'offre ?**
   - métier/fonction ;
   - compétences ;
   - expérience ;
   - formation ;
   - langues ;
   - localisation ;
   - secteur ;
   - critères réellement présents dans l'offre.
   - Une donnée inconnue est **Non renseignée** et ne doit pas être transformée automatiquement en échec.

2. **Explainability — Pourquoi ?**
   - forces ;
   - gaps / points à développer ;
   - éléments de preuve ;
   - distinction entre données connues, déclarées, documentées, vérifiées et inférées.

3. **Projection Engine — Comment le profil pourrait-il évoluer ?**
   - projection conditionnelle à **3–6 mois, 6–12 mois et 12–18 mois** lorsque les données le permettent ;
   - trajectoire possible ;
   - conditions et actions pouvant favoriser cette trajectoire ;
   - hypothèses ;
   - éléments observés ;
   - niveau de confiance ;
   - date de la projection.
   
   Cette projection n'est **pas** une prédiction d'embauche et J’IA ne doit jamais décider à la place du recruteur.

4. **Recommendation Engine — Que peut-on faire ensuite ?**
   - Talent : développer une compétence, adapter le CV, préparer un entretien, combler un gap, acquérir une expérience, explorer une autre offre, etc. ;
   - Recruiter : approfondir un point en entretien, demander une information manquante, examiner une compétence, poursuivre ou non le processus selon sa propre décision.

5. **Reputation / Feedback Engine — Que montrent les interactions professionnelles vérifiées ?**
   - retours de recruteurs ;
   - évaluations vérifiées ;
   - tendances de points forts ;
   - axes d'amélioration ;
   - évolution du Career Twin.

## Chaîne cible

```text
CANDIDATURE
↓
MATCHING J’IA
↓
FORCES / GAPS
↓
ANALYSE J’IA
↓
PROJECTION
3–6 / 6–12 / 12–18 mois
↓
RECOMMANDATIONS
↓
DÉCISION HUMAINE
↓
RECRUTÉ / NON RETENU
↓
FEEDBACK PROFESSIONNEL
↓
⭐ 1–5
↓
CAREER TWIN MIS À JOUR
↓
NOUVELLE PROJECTION J’IA
```

### Règle centrale

**J’IA explique, projette, recommande et apprend du parcours. Le recruteur décide.**

Les projections doivent rester conditionnelles et explicables :

`projection → preuves observées → hypothèses → conditions → confiance`

J’IA ne doit pas utiliser de caractéristiques sensibles ou de proxys sensibles pour prendre ou recommander une décision de recrutement.

## Feedback recruteur après non-recrutement

Lorsqu'un Talent n'est pas retenu, Jobly peut demander au recruteur un **feedback professionnel** et une **évaluation de 1 à 5 étoiles** afin qu'une interaction professionnelle réelle puisse produire une valeur de carrière même sans embauche.

### Conditions d'accès

Le feedback + étoiles sont réservés aux recruteurs **Premium et Pro**, et uniquement lorsqu'une **interaction réelle et vérifiée** avec le candidat est enregistrée.

Exemples d'interactions vérifiables :
- candidature reçue et examinée ;
- CV ouvert ;
- entretien réalisé dans Jobly ;
- candidature clôturée ;
- autre interaction de recrutement effectivement journalisée.

Un abonnement Premium/Pro ne suffit donc pas à lui seul.

### Anti-abus

Le système doit limiter :
- comptes créés uniquement pour noter ;
- notation sans interaction réelle ;
- volumes anormaux ;
- répétitions ou schémas coordonnés ;
- comportements susceptibles de fausser artificiellement la réputation.

Les évaluations suspectes peuvent être placées en vérification avant publication.

### Présentation au Talent

La réputation ne doit pas devenir une valeur humaine globale ni un classement arbitraire. La présentation cible est contextualisée, par exemple :
- **Crédibilité professionnelle : 4,6/5** ;
- nombre d'évaluations vérifiées ;
- nombre de recruteurs ayant évalué ;
- forces récurrentes ;
- axes d'amélioration récurrents.

Le Talent doit pouvoir consulter les retours, en tirer des enseignements et contester un feedback manifestement faux ou abusif.

Les feedbacks vérifiés peuvent enrichir le **Career Twin**. J’IA peut ensuite identifier des tendances sans transformer une évaluation individuelle en vérité absolue.

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE**

Cette architecture n'est pas déclarée CODÉE, TESTÉE, VALIDÉE ou DÉPLOYÉE tant que l'implémentation, les permissions, l'anti-abus, les tests E2E et la production n'ont pas été vérifiés selon la règle **CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ**.


# CHECKPOINT 26/09/2026 — WORKFLOW RECRUTEUR : COMMUNICATION → ENTRETIEN → DÉCISION → FEEDBACK

## Décision produit figée

Le workflow Recruiter doit couvrir toute la relation de recrutement après la candidature : communication, entretien, rappels, décision et feedback. Le recruteur garde toujours la décision humaine finale.

### Communication

Tout recruteur Jobly peut donner un feedback professionnel au Talent lorsqu'une interaction réelle et vérifiable existe.

Canaux :
- **Email individuel** ;
- **Email bulk** pour plusieurs candidats sélectionnés ;
- **WhatsApp individuel**, avec message préparé par J’IA puis envoyé explicitement par le recruteur.

J’IA propose des modèles contextualisés pour :
- invitation à un entretien ;
- confirmation ;
- demande d'information ;
- validation ;
- refus ;
- feedback.

Pour l'email, le Talent reçoit le message et une notification Jobly, tandis que l'événement est conservé dans la timeline de candidature. Une copie/trace est également conservée côté Jobly pour le recruteur et le Talent selon les permissions. La marque Jobly peut être présente de façon discrète et clairement identifiable.

Pour WhatsApp, Jobly ne doit pas envoyer automatiquement : le recruteur est redirigé vers le WhatsApp du Talent avec un message prérempli et clique lui-même sur **Envoyer**.

### Entretien présentiel

Le recruteur définit :
- date ;
- heure ;
- lieu ;
- adresse/point de rendez-vous ;
- détails pratiques ;
- consignes éventuelles.

Ces informations sont reprises dans la communication envoyée au Talent.

### Entretien visio

Lorsque l'intégration Google autorisée est réellement disponible, J’IA/Jobly peut :
- créer un lien Google Meet ;
- enregistrer date, heure et lien ;
- inscrire l'événement au calendrier du Talent ;
- inscrire l'événement au calendrier du recruteur.

**Jobly ne doit jamais fabriquer un lien Google Meet.** Sans autorisation/intégration Google réelle, le système doit demander une solution de visioconférence valide au lieu de prétendre avoir créé le lien.

### Rappels J’IA

Pour les entretiens :
- **1 heure avant :** rappel de préparation (endroit calme, connexion stable, batterie suffisante, préparation pratique) ;
- **5 minutes avant :** invitation à se connecter et à rejoindre la salle d'attente.

Canaux selon les préférences :
- notification Jobly ;
- email ;
- vocal si le mode vocal est activé.

### Validation / refus

Le recruteur peut :
- valider une candidature ;
- refuser une candidature ;
- communiquer la décision par email ou WhatsApp ;
- notifier le Talent ;
- enregistrer la décision dans la timeline ;
- demander/produire un feedback lorsque les conditions sont remplies.

### Bulk

Exemple cible : sélectionner 12 candidats → **Invitation entretien** → J’IA prépare 12 messages contextualisés → chaque Talent reçoit son message individuel → chaque envoi est journalisé séparément.

### Timeline

Chaque candidature doit pouvoir suivre une chronologie :

```text
Candidature reçue
↓
CV consulté
↓
Entretien proposé
↓
Invitation envoyée
↓
Entretien confirmé
↓
Rappel 1h
↓
Entretien
↓
Décision
↓
Feedback
↓
Candidature clôturée
```

Les événements sont horodatés et liés à l'Application concernée.

### J’IA et décision humaine

J’IA peut préparer, personnaliser, rappeler, synthétiser et recommander des prochaines étapes. Elle ne décide pas du recrutement ou du rejet.

**Règle : J’IA assiste le workflow ; le recruteur décide.**

### Feedback et étoiles

Le **feedback professionnel** est ouvert à tout recruteur Jobly ayant eu une interaction réelle et vérifiable avec le Talent.

Les **étoiles 1–5 et fonctions avancées de réputation** restent Premium/Pro, avec interaction vérifiée et protections anti-abus.

Ainsi :
- feedback professionnel ≠ Premium/Pro uniquement ;
- notation ⭐1–5 / réputation avancée = Premium/Pro ;
- aucune notation sans interaction réelle vérifiée.

Les feedbacks vérifiés peuvent enrichir le Career Twin sans devenir une vérité absolue sur le Talent.

### Traçabilité / confidentialité

Le système doit distinguer et journaliser :
- proposition J’IA ;
- décision du recruteur ;
- message préparé ;
- message effectivement envoyé ;
- notification ;
- événement d'entretien ;
- feedback ;
- décision finale.

Les coordonnées et données privées restent protégées par permissions et entitlements.

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE — 26/09/2026**

Non déclaré CODÉ, TESTÉ, VALIDÉ ou DÉPLOYÉ.

### Pré-requis techniques

1. Timeline/événements de candidature.
2. Email individuel et bulk.
3. Templates J’IA contextualisés.
4. Notifications liées aux communications.
5. WhatsApp prérempli + envoi explicite.
6. Entretien présentiel.
7. Google Calendar/Meet avec autorisation réelle.
8. Persistance sécurisée des événements.
9. Rappels 1h/5min.
10. Validation/refus/clôture.
11. Feedback et entitlements Premium/Pro pour étoiles.
12. Anti-abus et permissions.
13. Tests E2E mobile/desktop.
14. Vérification réelle avant certification production.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


## CHECKPOINT 26/09/2026 — CYCLE DE RECRUTEMENT COMPLET / PIPELINE CONFIGURABLE

### Décision produit
Le cycle de recrutement est désormais défini de bout en bout :

~~~
OFFRE → CANDIDATURE → MATCHING → PRÉSÉLECTION → PIPELINE
→ TEST / ENTRETIEN / ÉVALUATION → ANALYSE J’IA
→ DÉCISION RECRUTEUR → FEEDBACK → ÉTAPE SUIVANTE
→ DÉCISION FINALE → OFFRE D’EMBAUCHE → ONBOARDING
~~~

Le **Job possède le pipeline** ; l’**Application possède la progression réelle** du candidat. Plusieurs candidats peuvent donc être simultanément à des étapes différentes du même recrutement.

### Pipeline configurable

Le recruteur peut définir, par offre :
- étapes, ordre et étapes obligatoires/optionnelles ;
- étapes répétables ou retour à une étape précédente ;
- tâches et événements associés ;
- critères d’évaluation ;
- communications et rappels ;
- conditions de passage ;
- niveau d’automatisation.

Types d’étapes cibles : SCREENING, INTERVIEW, VIDEO_INTERVIEW, ONSITE_INTERVIEW, TECHNICAL_TEST, ASSESSMENT, PRESENTATION, REFERENCE_CHECK, SALARY_DISCUSSION, FINAL_INTERVIEW, OFFER, CUSTOM.

### Tests candidats

Types cibles : QCM métier, cas pratique, test technique, mise en situation, rédaction, commercial, linguistique, présentation, étude de cas et test personnalisé.

Le recruteur définit les critères/pondérations. J’IA peut proposer une structure mais ne doit pas inventer le barème final.

Mode **évaluation** : J’IA explique les règles mais ne répond pas à la place du candidat. Mode **entraînement** : J’IA peut aider.

### Analyse J’IA

Après soumission :
- correction objective ;
- score par critère ;
- forces ;
- lacunes ;
- éléments à approfondir ;
- preuves issues des réponses ;
- niveau de confiance ;
- synthèse courte pour le recruteur ;
- accès aux réponses détaillées/corrigé lorsque disponible.

Un score de test reste une preuve contextualisée et datée, pas une valeur globale du Talent.

### Décision et automatisation

Le recruteur peut **VALIDER**, **REFUSER**, **METTRE EN PAUSE**, **REVENIR À UNE ÉTAPE**, **DEMANDER UNE VÉRIFICATION** ou, selon permissions, **RÉOUVRIR**.

Trois modes sont définis :
1. **MANUEL** — J’IA prépare, le recruteur déclenche.
2. **ASSISTÉ** — J’IA prépare, le recruteur confirme.
3. **AUTOMATIQUE** — une règle préconfigurée exécute la suite après la décision humaine requise.

Après validation, Jobly peut automatiquement : clôturer l’étape, enregistrer le résultat, générer le feedback, notifier le Talent, ouvrir l’étape suivante, préparer/envoyer l’invitation selon les permissions, planifier les rappels et mettre à jour la timeline.

### Cas de cycle à couvrir

Retrait/abandon, expiration, pause/reprise, étape annulée, entretien replanifié, absence, test non rendu/expiré, réouverture, plusieurs recruteurs, modification du pipeline en cours avec historique, correction d’une décision selon permissions.

### Séparation des états

État de l’offre ≠ État de la candidature ≠ État de l’étape ≠ État du candidat.

### Timeline cible

Candidature → Matching → Présélection → Test/Entretien → Résultat → Analyse J’IA → Décision → Feedback → Étape suivante → … → Décision finale → Offre → Acceptation/Refus → Clôture.

Chaque événement doit permettre de distinguer proposition J’IA, décision humaine, action exécutée, communication préparée/envoyée, notification, résultat, feedback et changement d’étape.

### Garde-fous

J’IA assiste, explique et automatise les actions autorisées ; elle ne décide pas seule du recrutement lorsque le workflow exige une décision humaine. Les scores doivent rester contextualisés et explicables. Les caractéristiques sensibles/proxys sensibles ne doivent pas servir à recommander une décision de recrutement. Les données privées, communications et décisions doivent être traçables et protégées.

### État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE — NON CODÉ / NON TESTÉ / NON VALIDÉ / NON DÉPLOYÉ**

Cette section devient la référence de conception du cycle de recrutement complet. La prochaine phase technique devra auditer puis implémenter **DB → API → UI → J’IA → notifications → timeline → permissions → tests E2E**.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 26/09/2026 — JOBLY DISTRIBUTION / JOBLY REACH — DIFFUSION MULTICANALE

## Décision produit figée

Jobly doit pouvoir transformer une offre en **campagne de distribution multicanale** : l'offre entre une seule fois dans Jobly, puis Jobly prépare et distribue une version adaptée aux canaux autorisés, avec un lien de retour vers Jobly pour consulter l'offre et candidater.

Principe directeur :

```
OFFRE JOBLY
   ↓
NORMALISATION / CONTENU
   ↓
J’IA CONTENT & DISTRIBUTION ENGINE
   ↓
PUBLICATION / PARTAGE MULTICANAL
   ↓
SOCIAL / COMMUNAUTÉS / PARTENAIRES
   ↓
JOBLY
   ↓
CONSULTATION / INSTALLATION / COMPTE
   ↓
CANDIDATURE
```

## 1. Deux sources d'offres

### A. Offre créée directement dans Jobly

Le recruteur crée et publie son offre dans Jobly, puis peut choisir **« Diffuser votre offre partout »**.

Jobly doit proposer, selon les connexions et autorisations disponibles :
- aperçu de la publication ;
- sélection des canaux ;
- adaptation du texte par canal ;
- publication immédiate ou planifiée lorsque le canal le permet ;
- arrêt, mise à jour ou retrait de la campagne ;
- suivi des publications et performances.

### B. Offre provenant d'une source externe

Jobly peut aussi distribuer une offre récupérée depuis une source externe **uniquement lorsque la republication est autorisée ou qu'un mécanisme de redirection/attribution est permis**.

Flux cible :

```
SOURCE EXTERNE
↓
INGESTION JOBLY
↓
NORMALISATION
↓
DÉDUPLICATION
↓
CONTRÔLE SOURCE / DROITS / FRAÎCHEUR
↓
PUBLICATION JOBLY OU REDIRECTION ATTRIBUÉE
↓
DISTRIBUTION AUTORISÉE
↓
CANDIDAT
↓
JOBLY
```

Jobly ne doit jamais republier aveuglément une offre externe.

Pour une source ne permettant pas la republication complète :
- conserver l'attribution ;
- afficher uniquement les informations autorisées ;
- renvoyer vers la source/application originale ;
- ne pas présenter un bouton « Postuler sur Jobly » si la candidature n'est pas réellement gérée par Jobly.

## 2. Canaux cibles

Canaux à prévoir dans l'architecture :
- Jobly ;
- Telegram / canaux et communautés Telegram ;
- WhatsApp Channel / communautés lorsque les capacités officielles le permettent ;
- LinkedIn ;
- Facebook / pages / groupes lorsque l'accès et les permissions le permettent ;
- Instagram ;
- TikTok ;
- Google Search / résultats emploi via pages Jobly et données structurées adaptées ;
- sites partenaires ;
- médias et job boards partenaires ;
- communautés étudiantes ;
- associations professionnelles ;
- communautés locales ;
- autres canaux autorisés à terme.

### États de capacité par canal

Chaque canal doit avoir un état explicite :

- 🟢 **AUTOMATIQUE** — API officielle disponible + compte connecté + autorisation suffisante ;
- 🟡 **ASSISTÉ** — Jobly prépare le contenu et ouvre le canal / partage pour validation humaine ;
- ⚪ **NON DISPONIBLE** — connexion, permission, API ou approbation absente.

**Ne jamais présenter comme « publication automatique » un canal qui nécessite une validation humaine ou une autorisation de plateforme.**

## 3. Lien universel Jobly

Chaque publication doit utiliser un lien de campagne traçable vers Jobly.

Exemple conceptuel :

```
jobly.app/jobs/[jobId]?source=linkedin
```

Le lien doit permettre :
- ouverture directe de l'offre ;
- ouverture dans l'app si Jobly est installé ;
- sinon page Jobly d'installation / téléchargement ;
- reprise du contexte après installation ;
- authentification/création de compte ;
- retour sur l'offre ;
- candidature.

Le lien ne doit pas exposer de données sensibles.

## 4. J’IA Content & Distribution Engine

J’IA adapte le contenu au canal au lieu de republier le même texte partout.

Exemples :
- **LinkedIn** : formulation professionnelle et contexte métier ;
- **Facebook** : format lisible pour communautés ;
- **Instagram** : texte court + visuel ;
- **TikTok** : format court vidéo/photo si le canal et les permissions le permettent ;
- **Telegram** : annonce structurée avec lien Jobly ;
- **WhatsApp Channel** : message court avec appel à l'action.

J’IA peut préparer :
- titre ;
- accroche ;
- résumé ;
- hashtags lorsque pertinents ;
- visuel ;
- script court ;
- texte de publication ;
- lien traçable ;
- variantes FR/EN.

La publication reste soumise aux permissions du compte et aux règles de chaque plateforme.

## 5. Tracking / attribution

Chaque publication doit pouvoir recevoir un identifiant de campagne/publication, par exemple :

```
JOB-2026-00421-LI
JOB-2026-00421-FB
JOB-2026-00421-IG
JOB-2026-00421-TT
JOB-2026-00421-TG
```

Le funnel cible :

```
VUES
↓
CLICS
↓
OUVERTURE JOBLY
↓
INSTALLATION
↓
COMPTE
↓
PROFIL COMPLÉTÉ
↓
CANDIDATURE
↓
PRÉSÉLECTION
↓
ENTRETIEN
↓
EMBAUCHE
```

Le recruteur doit pouvoir distinguer les performances par canal sans confondre une vue sociale avec une candidature réelle.

## 6. Architecture cible

Modèle conceptuel :

```
JOB
 ↓
DISTRIBUTION CAMPAIGN
 ↓
CHANNEL PUBLICATION
 ↓
TRACKING LINK / ATTRIBUTION
 ↓
ANALYTICS
```

Objets cibles :

### DistributionConnection
- id
- organizationId / recruiterId
- channel
- providerAccountId
- status
- permissions
- connectedAt
- expiresAt
- metadata

### DistributionCampaign
- id
- jobId
- source
- status
- createdBy
- scheduledAt
- publishedAt
- stoppedAt
- metadata

### ChannelPublication
- id
- campaignId
- channel
- externalPublicationId
- status
- contentVersion
- publishedAt
- updatedAt
- removedAt
- errorCode
- metadata

### TrackingLink
- id
- campaignId
- channelPublicationId
- token
- source
- createdAt
- metadata

États de publication cibles :

```
DRAFT
READY
AUTH_REQUIRED
PENDING
PUBLISHED
FAILED
EXPIRED
REMOVED
```

## 7. Synchronisation

Pour les canaux réellement intégrés, Jobly doit prévoir :
- publication ;
- mise à jour ;
- renouvellement si le canal le permet ;
- retrait/fermeture ;
- expiration ;
- gestion d'erreur ;
- reprise ;
- journalisation.

Une offre supprimée ou fermée dans Jobly ne doit pas continuer à être présentée comme active dans les canaux que Jobly contrôle.

## 8. Acquisition

La distribution multicanale devient une boucle d'acquisition :

**réseaux sociaux / communautés / partenaires → Jobly → installation ou ouverture → compte → candidature.**

Le principe est de faire de chaque publication une porte d'entrée vers Jobly, sans prétendre que chaque plateforme permet techniquement la même automatisation.

## 9. Gouvernance / anti-spam / droits

Le moteur doit respecter :
- conditions d'utilisation de chaque plateforme ;
- APIs officielles et scopes autorisés ;
- autorisations des comptes ;
- fréquence et limites de publication ;
- règles anti-spam ;
- droits de reproduction des offres externes ;
- attribution des sources ;
- retrait/expiration des offres ;
- protection des données ;
- consentement et permissions du recruteur.

**Aucune republication automatique d'une offre externe sans base d'autorisation suffisante.**

## 10. Priorité d'implémentation

Ordre recommandé :
1. modèle de données DistributionConnection / Campaign / Publication / TrackingLink ;
2. lien universel Jobly + reprise après installation ;
3. génération de contenu J’IA par canal ;
4. publication Jobly + tracking ;
5. Telegram / canaux compatibles ;
6. canaux Meta/LinkedIn/TikTok selon accès et autorisations réelles ;
7. Google Search / données structurées emploi ;
8. partenaires / communautés / médias ;
9. analytics complet du funnel ;
10. synchronisation update/close/expire ;
11. tests E2E ;
12. validation réelle avant production.

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE — NON CODÉ / NON TESTÉ / NON VALIDÉ / NON DÉPLOYÉ**

Cette capacité devient une brique stratégique du Career OS sous le nom **Jobly Distribution / Jobly Reach**.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**

Aucun déploiement Vercel n'est déclenché par ce checkpoint.


## MISE À JOUR — 26/09/2026 — TALENT / DISCOVERY CORRECTIVE PASS

### Bloc A — Talent / offres
- Retour rapide : après le franchissement réel de la 20e offre, une flèche flottante transparente/floue et discrète apparaît ; clic → retour au début de la surface des offres.
- Suppression de la duplication du flux : le bloc « Vos meilleurs offres » et la liste générale ne se chevauchent plus.
- « Offres » / « J’IA se charge de tout » conservés comme intitulés de référence.
- « Les offres qui vous correspondent » conserve le seuil ≥ 50 %.
- Compteur : « X offres disponibles aujourd’hui », calculé sur le volume réellement chargé.
- Recherche : bouton/icône de recherche intégré dans la grille.
- « Voir l’offre » reste présent sur chaque offre de la liste générale, pas comme CTA textuel dans les meilleurs offres.
- « Actualiser les offres » reste le CTA principal de rafraîchissement et son état de chargement est visible.
- Détail offre : ajout du CTA « Adapter votre CV pour cette candidature » vers /cv?mode=adapt&jobId=...&source=....
- Description : nettoyage HTML, retours à la ligne, puces, espaces et correction des encodages UTF-8 mal décodés.
- Matching : les critères sont activés selon les attentes détectées dans l’offre ; une langue ne pèse sur le score que lorsqu’elle constitue une exigence explicite. Les données absentes restent UNKNOWN / Non renseigné et ne sont pas interprétées comme une absence.

### Entreprises / identité
- Le flux consomme le nom réel de l’entreprise quand il est disponible.
- La fiche entreprise recherche en priorité Google Places / Google Maps lorsque la clé Google Places est configurée, puis le site officiel et Google Actualités.
- La fiche peut afficher : adresse, géolocalisation, téléphone, site, domaine d’activité, statut/avis et actualités ; lorsqu’aucune donnée exploitable n’est trouvée : « Aucune donnée disponible ».
- Résolution logo renforcée : domaine/site officiel → proxy favicon same-origin ; fallback Logo.dev si le token est configuré ; fallback initiales si aucun logo fiable n’est disponible.

### Bloc B — Discovery / JobsPipe
- discover-jobs Edge Function : version 17 ACTIVE.
- Correction de déploiement : suppression de la dépendance RSS deno.land/std@0.224.0/xml/mod.ts qui empêchait le bundling de la fonction ; parsing RSS natif conservé.
- Enrichissement entreprise : conservation du site web lorsque fourni par une source et alimentation de Company.website / Company.logoUrl lorsque possible.
- Normalisation des descriptions appliquée avant stockage.
- Sources/API étudiées le 26/09 : MinaJobs RSS, Techmap Job Postings API/RSS, JobsPipe API, Jooble REST API, ainsi que Joblinca Developer API public. Les clés/conditions d'accès restent à configurer avant de déclarer une ingestion réelle.

### Déploiement Vercel
- Aucun déploiement Vercel manuel n’a été lancé pendant cette passe.
- Le verrou Git de déploiement automatique reste en place ; les modifications GitHub sont donc CODÉES, mais pas déclarées DEPLOYÉES sur Vercel.

### Discipline de vérité
CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ : les modifications ci-dessus sont CODÉES ; discover-jobs est aussi DÉPLOYÉ sur Supabase v17. La validation production de /jobs sur téléphone et le prochain build Vercel restent à effectuer avec autorisation de déploiement.

## CHECKPOINT 26/09/2026 — LOGOS LOGO.DEV / BUILD VERCEL

### Correction Logo.dev
- Nom de variable serveur retenu : **LOGO_DEV_SECRET_KEY**.
- La clé secrète n'est pas exposée côté navigateur.
- `app/api/company-logo/route.ts` utilise désormais `LOGO_DEV_SECRET_KEY`.
- `components/CompanyLogo.tsx` demande d'abord la résolution serveur Logo.dev.
- Cache logo client versionné en **v6** afin d'éviter qu'un ancien fallback bloque une nouvelle résolution.
- Les fallbacks favicon/proxy restent disponibles si Logo.dev ne retourne pas de résultat.

### État
**🟦 CODÉ — en attente de validation Vercel/runtime.**

### Déploiement
Le prochain déploiement Vercel doit couvrir l'état complet de `main` au moment du build, notamment :
- correction Logo.dev ;
- Bloc A Talent / Offres / matching ;
- Bloc B Discovery / JobsPipe / `discover-jobs v17` ;
- corrections TypeScript/build déjà intégrées ;
- documentation mise à jour.

**Aucun élément n'est déclaré VALIDÉ ou DÉPLOYÉ avant vérification réelle du build et du runtime.**

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 27/09/2026 — UX DÉTAIL D'OFFRE — « L'OFFRE DOIT RESPIRER »

## Décision produit figée

Lorsqu'un Talent clique sur **« Voir l'offre »**, Jobly doit afficher une page de détail d'offre **aérée, lisible et structurée**, et non un bloc de texte compact.

La référence d'intention UX fournie le 27/09/2026 montre une annonce classique organisée en sections avec des espacements suffisants. Jobly doit reprendre ce principe de **respiration et de hiérarchie**, sans copier le design du site de référence.

## Structure cible

### 1. En-tête de l'offre
- intitulé du poste clairement dominant ;
- nom et logo de l'entreprise lorsque disponibles ;
- localisation ;
- type de contrat ;
- modalités pertinentes (présentiel, hybride, remote) lorsqu'elles sont connues ;
- date/statut lorsque pertinent ;
- CTA **Postuler** clairement identifiable.

### 2. Résumé rapide

Les informations essentielles doivent être présentées sous forme de blocs/pills espacés, par exemple :

`📍 Localisation` · `💼 Contrat` · `🏢 Modalité` · `💰 Rémunération`

Ne pas compresser ces informations dans un paragraphe.

### 3. Description du poste

La description doit être nettoyée et structurée :
- paragraphes courts ;
- retours à la ligne conservés ;
- listes à puces réellement affichées comme listes ;
- espaces verticaux entre les idées ;
- encodage UTF-8 correctement rendu ;
- aucun long bloc HTML brut ou texte fusionné.

### 4. Missions principales

Section dédiée avec une mission par ligne/bloc :

- Mission 1
- Mission 2
- Mission 3
- Mission 4

Chaque élément doit rester visuellement identifiable.

### 5. Profil recherché

Section séparée avec, lorsque disponibles :
- formation ;
- expérience ;
- compétences ;
- langues ;
- qualités/aptitudes ;
- autres exigences explicites.

Les informations absentes de l'offre ne doivent pas être inventées.

### 6. Ce que l'entreprise propose

Section distincte pour :
- avantages ;
- environnement ;
- évolution ;
- rémunération ;
- conditions particulières,
uniquement lorsque l'information est réellement disponible.

### 7. Candidature

Bloc final clairement séparé :
- mode de candidature ;
- pièces demandées ;
- date limite si elle existe ;
- source/canal lorsque pertinent ;
- CTA **Postuler maintenant**.

## Règle de densité

> **1 idée = 1 bloc visuel.**
>
> **1 bloc = suffisamment d'espace autour.**

Éviter les séquences compactes du type :
« Mission 1 - Mission 2 - Mission 3 - Profil - expérience - formation - compétences... »

Le détail d'offre doit privilégier :
- respiration ;
- hiérarchie ;
- lisibilité mobile ;
- scannabilité ;
- séparation nette des sections ;
- CTA visibles sans rendre la page agressive.

## Direction visuelle Jobly

Le détail doit rester cohérent avec le Design System Jobly :
- Poppins ;
- identité Jobly ;
- cartes et surfaces propres ;
- espaces généreux ;
- hiérarchie typographique claire ;
- responsive mobile/desktop ;
- J’IA peut accompagner discrètement le parcours sans masquer le contenu de l'offre.

**La capture MinaJobs fournie le 27/09/2026 sert uniquement de référence de densité/respiration et de structure éditoriale, pas de référence graphique à reproduire.**

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE — 27/09/2026**

Cette décision concerne d'abord la **présentation du détail d'offre**. Elle n'est pas déclarée CODÉE, TESTÉE, VALIDÉE ou DÉPLOYÉE tant que l'UI réelle, les contenus provenant des différentes sources, le responsive mobile et le parcours « Voir l'offre → Postuler » n'ont pas été vérifiés.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 28/09/2026 — IDENTITÉ VISUELLE JOBLY — ASSETS OFFICIELS FOURNIS

## Décision figée
Les trois fichiers fournis dans **Logo 1.zip** constituent la référence officielle :
- `IMG-20260928-WA6821.jpg` — variante logo/wordmark ;
- `IMG-20260928-WA1495.jpg` — variante logo/wordmark ;
- `IMG-20260928-WA9815.jpg` — icône de l'application.

## Règle d'intégration
- Remplacer les anciens assets/logo Jobly par ces assets officiels.
- `public/jobly-logo-reference.jpg` est l'ancien asset actuellement référencé par `components/JoblyLogo.tsx` et doit être remplacé lors de l'intégration effective.
- L'icône officielle doit devenir la référence de l'icône applicative/PWA lorsque les métadonnées concernées sont présentes.
- Ne pas recréer, redessiner ou substituer le logo avec un autre visuel.

## État de vérité
**🟨 REÇU / IDENTIFIÉ — INTÉGRATION GITHUB EN ATTENTE DU BINAIRE ACCESSIBLE.**

Le dépôt GitHub est accessible en écriture et l'ancien asset a été identifié. Au moment de cette passe, le ZIP original n'est plus monté dans l'espace d'exécution permettant de transmettre ses octets à GitHub ; aucune fausse substitution n'est donc effectuée.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 28/09/2026 — DEMANDES PERSISTANTES / BLOQUANTS DE CONTINUITÉ

> Objectif : empêcher la perte des demandes récurrentes qui font stagner le développement. Une demande n'est pas considérée comme terminée parce qu'un commit existe. Elle suit la chaîne CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.

## 1. Import de CV — session requise malgré une session active

### Demande persistante
Le Talent doit pouvoir importer son CV lorsqu'il est réellement connecté. Le message historique « connecte-toi avant d'importer ton CV » ne doit plus apparaître à tort.

### Exigence UX
Toute erreur utilisateur doit respecter la convention de notification Jobly : toast visible, court, non bloquant et accessible, et non un message incohérent ou différent du reste de l'application.

### Architecture attendue
- session Jobly/Supabase partagée ;
- vérification de l'expiration du token avant l'upload ;
- refresh si nécessaire ;
- retry unique après 401 ;
- PDF original conservé séparément des données structurées ;
- stockage privé du CV original ;
- extraction J’IA vers le profil structuré sans altérer le document source.

### État de vérité au 28/09/2026
**🟨 CODÉ — NON VALIDÉ EN PRODUCTION.**

Correctif actuel : commit ac395220f54632c86e28e912fd5a2d8ed4cc8bca.

À ne pas déclarer terminé avant :
1. déploiement Vercel autorisé par l'utilisateur ;
2. test réel avec une session active ;
3. import d'un PDF réel ;
4. vérification du toast ;
5. vérification du stockage privé et de l'extraction.

---

## 2. Récupération des offres — architecture à stabiliser

### Demande persistante
Le flux de récupération des offres ne doit plus produire une liste mélangeant emplois crédibles, concours, formations, annonces de recrutement insuffisamment documentées et snippets incomplets.

### Décision produit figée
**Jobly Offres = emplois réellement exploitables.**

Les contenus suivants restent conservés pour alimenter ultérieurement **Jobly Campus**, mais ne doivent pas apparaître dans la liste Offres :
- concours ;
- admissions/examens ;
- formations/certifications ;
- bourses/programmes assimilés ;
- recrutement générique sans poste identifiable ou description crédible ;
- annonces trop pauvres pour constituer une offre d'emploi exploitable.

### Architecture attendue
SOURCE → INGESTION → ENRICHISSEMENT → NETTOYAGE/NORMALISATION → CLASSIFICATION → CONTRÔLE D'ÉLIGIBILITÉ → STOCKAGE.
EMPLOI → JOBLY OFFRES.
CAMPUS / INSUFFISANT → conservé mais hors OFFRES.

L'enrichissement ne doit pas être contourné uniquement parce qu'une source fournit un objet structuré.

### Règle actuelle
Une découverte avec une description de moins de 180 caractères n'est pas éligible à Jobly Offres. Elle reste stockée avec RECRUTEMENT_INSUFFISANT lorsqu'elle ne peut pas être qualifiée de véritable emploi.

### État de vérité au 28/09/2026
**🟨 CODÉ + SUPABASE DÉPLOYÉ — VALIDATION PRODUCTION VERCEL/UI EN ATTENTE.**

Correctifs récents :
- 6544cb4abf22871ec83fd32410a939db2e44a5ac — enrichissement des listings structurés avant classification ;
- a86dea7afca18a22f38a2d0cedeb6174559e611e — exigence de description substantielle ;
- cdaa1ccfb8534157ab0a352762dbf48bc998c0f2 — renforcement de la gate d'éligibilité ;
- discover-jobs Supabase v24 ACTIVE.

À ne pas déclarer terminé avant :
1. vérifier le flux complet source → DB → API → /jobs ;
2. vérifier qu'aucun concours/formation/recrutement insuffisant ne remonte dans Offres ;
3. vérifier que les vrais emplois restent présents ;
4. vérifier le comportement mobile réel ;
5. conserver les contenus exclus pour Campus.

---

## 3. Détail d'une offre — lisibilité et structuration

### Demande persistante
Une offre ne doit plus être affichée sous forme de bloc de texte touffu, fusionné ou rempli de symboles.

### Exigence
Le détail doit respirer et séparer clairement :
- en-tête ;
- résumé ;
- description ;
- missions ;
- profil ;
- formation ;
- expérience ;
- compétences ;
- avantages ;
- candidature ;
- délai lorsque disponible.

Les informations absentes ne doivent jamais être inventées.

### État de vérité
Le correctif TypeScript de JobDetailSections a été intégré dans le code, mais la validation de production dépend du prochain build Vercel autorisé.

**🟨 CODÉ — NON VALIDÉ / NON DÉPLOYÉ EN PRODUCTION.**

---

## 4. Discipline de déploiement — règle persistante

**Ne jamais lancer un déploiement Vercel sans validation explicite de l'utilisateur.**

Un commit GitHub ne signifie pas que Vercel a construit, que le build TypeScript est passé, que le runtime est correct, que l'UI mobile est correcte ou que la fonctionnalité est validée.

La documentation doit toujours distinguer :
**CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**

---

## 5. Règle anti-stagnation

Lorsqu'une demande persistante réapparaît, ne pas repartir de zéro et ne pas refaire une micro-correction isolée sans vérifier l'architecture complète.

Pour toute correction importante :
1. identifier la cause structurelle ;
2. vérifier les fichiers et flux concernés ;
3. corriger le point d'architecture ;
4. tester ;
5. faire un commit clair ;
6. vérifier le build/runtime concerné ;
7. attendre la validation de déploiement ;
8. mettre à jour cette documentation.

Une fonctionnalité n'est pas « finie » parce qu'elle compile. Elle est finie lorsqu'elle est vérifiée dans le parcours réel.

---

## 6. Tableau de suivi des demandes qui ne doivent plus être perdues

| Demande persistante | État actuel | Blocage restant |
|---|---|---|
| Import CV sans faux « session requise » | 🟨 CODÉ | Déploiement + test réel |
| Toast CV conforme à la convention Jobly | 🟨 CODÉ | Validation production |
| Séparation CV original / profil structuré | 🟨 CODÉ | Test end-to-end |
| Offres = emplois crédibles uniquement | 🟨 CODÉ + Supabase v24 | Validation source → API → UI |
| Concours/formations hors Offres mais conservés pour Campus | 🟨 CODÉ | Vérification complète Campus/Offres |
| Recrutements insuffisants hors Offres | 🟨 CODÉ + backfill | Vérification des sources et faux positifs |
| Enrichissement des sources structurées | 🟨 CODÉ + Supabase v24 | Validation sur nouvelles découvertes |
| Détail d'offre aéré et structuré | 🟨 CODÉ | Build + validation UI réelle |
| Déploiement Vercel sans contournement du contrôle utilisateur | 🟢 RÈGLE FIGÉE | Respect permanent |

**Cette liste doit être mise à jour à chaque nouvelle résolution ou nouvelle demande persistante.**


# CHECKPOINT 01/10/2026 — BONUS J’IA FREE + ACCÈS CV PONCTUELS

## Décisions produit figées
- Talent **Free** : 30 crédits J’IA offerts une seule fois à l’inscription, non renouvelables.
- Le bonus est visible dans **Paramètres → Crédits J’IA**, avec crédit accordé et crédit restant.
- À la première ouverture du dashboard Talent, une notification Jobly accessible annonce le bonus et le crédit restant.
- CV ATS et CV Jobly optimisé : **500 FCFA / service / accès 2 h** pour Free. Pendant les 2 h, plusieurs optimisations/conversions et téléchargements du service payé sont permis ; à l’expiration, un nouveau paiement est requis.
- Start/Premium/Pro : opérations CV téléchargables incluses selon leurs droits.
- Les paiements CV sont des **paiements ponctuels**, jamais des abonnements.
- Le backend associe chaque paiement à son service CV et vérifie la fenêtre `paidAt + 2 h` côté serveur ; aucun contrôle d’accès critique n’est laissé au frontend.
- Aucun watermark n’est utilisé.

## État de vérité
**🟨 CODÉ + CONTRÔLÉ — NON DÉPLOYÉ / NON VALIDÉ PRODUCTION.**

Contrôles réalisés :
1. séparation des services `CV_ATS_DOWNLOAD` / `CV_OPTIMIZED_DOWNLOAD` pour empêcher la réutilisation croisée d’un paiement ;
2. fenêtre de 2 h vérifiée côté serveur à partir de `Payment.paidAt` ;
3. bonus Free accordé uniquement lors de la création du compte, avec état persistant `aiWelcomeCredits`, `aiWelcomeGrantedAt`, `aiWelcomeSeenAt` ;
4. quota Free consommé depuis la date d’octroi du bonus, sans renouvellement mensuel ;
5. notification première visite et affichage du solde dans les paramètres ;
6. migration Supabase appliquée au projet connecté, mais validation UI/runtime réelle reste dépendante du déploiement Vercel autorisé par l’utilisateur.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 01/10/2026 — CONTRÔLE PAR CONTRADICTION APRÈS INTÉGRATION CV

La passe de contrôle post-intégration a relevé et corrigé deux contradictions avant validation :
- le parseur des compétences CV utilisait une séquence échappée qui ne séparait pas correctement les retours à la ligne ; corrigé dans `app/api/talent/cv/export/route.ts` ;
- le PDF exporté ajoutait un pied de page « CV généré par JOBLY », incompatible avec la décision produit « aucun watermark » ; ce pied de page a été supprimé.

Contrôles croisés effectués :
- catalogue Talent : Free = 500 FCFA pour ATS et CV optimisé, Start/Premium/Pro = inclus ;
- paiements : `CV_ATS_DOWNLOAD` et `CV_OPTIMIZED_DOWNLOAD` sont isolés par service ;
- export serveur : montant, devise, utilisateur, absence d'abonnement, statut SUCCESSFUL, `paidAt + 2 h` et service exact sont contrôlés côté serveur ;
- schéma Supabase : les colonnes `feature` et `paidAt` existent et les colonnes du bonus J’IA sont présentes ;
- rôle utilisateur : le défaut DB reste TALENT pour les nouveaux comptes ;
- les alertes Supabase de sécurité observées sont des alertes préexistantes, principalement des tables volontairement service-only sous RLS et une extension `pg_net` en public, sans nouvelle alerte attribuable à cette fonctionnalité.

## État de vérité
**🟨 CODÉ + CONTRÔLÉ — PRÊT POUR BUILD/VALIDATION, NON DÉPLOYÉ.**

La validation runtime réelle et la validation UI restent à effectuer après un déploiement Vercel explicitement autorisé par l'utilisateur. Aucun déploiement n'a été lancé.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 01/10/2026 — CV IMPORT / NOTIFICATIONS / MODÈLES / BONUS RECRUTEUR

## Correctifs
- Erreur d'import CV « Operator doesn't exist » : la fonction SQL de réservation des crédits utilisait des types incompatibles entre `User.id` (text) et `AiUsage.userId` (uuid). La fonction garde désormais un paramètre UUID et caste explicitement `User.id`; l'ancienne surcharge ambiguë a été supprimée.
- Le contrôle Supabase de la fonction renvoie désormais correctement un refus avec le solde au lieu de l'erreur PostgreSQL.
- Les comptes Talent Free existants sans bonus ont reçu une seule fois 30 crédits de bienvenue.
- Recruteur Free : bonus de bienvenue de 30 crédits J’IA, solde accessible dans Paramètres et notification au premier dashboard.
- Notification Jobly : bulle locale, apparition douce, texte progressif caractère par caractère, explosion en particules visibles puis disparition à 5 secondes.
- CV importé : nom normalisé `CV_NomUtilisateur_Prenom_Mois_Année.pdf`, indépendant du nom du fichier source.
- Suppression du CV importé : poubelle rouge, suppression serveur du document original et nettoyage de l'état local.
- « Voir le CV » placé directement sous « Enregistrer », avec modèles gratuits et modèles Premium verrouillés jusqu'à l'abonnement ; la sélection modifie réellement le rendu de prévisualisation.
- Boutons : « Télécharger version ATS » et « Télécharger CV optimisé » sans afficher prix/durée ; ces informations restent dans l'interface de paiement après clic. « accès 2 h » est volontairement réduit visuellement dans cette interface.

## État de vérité
**🟨 CODÉ + CONTRÔLÉ — NON DÉPLOYÉ / NON VALIDÉ PRODUCTION.**

Contrôles : fonction SQL vérifiée directement sur Supabase sans écriture de crédit lors du test ; séparation paiement/CV conservée ; routes d'import et de stockage relues après correction ; aucun déploiement Vercel lancé.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 01/10/2026 — BONUS J’IA : 1 COMPTE = 1 BONUS

- Règle renforcée : un compte Jobly reçoit **30 crédits de bienvenue une seule fois**, soit comme **Talent**, soit comme **Recruteur**, jamais les deux.
- Le bonus est attaché au compte `User` via `aiWelcomeGrantedAt` ; il ne dépend pas d'un simple affichage côté interface.
- Une fonction PostgreSQL atomique verrouille la ligne du compte avant attribution et vérifie le rôle demandé. Un appel recruteur sur un compte Talent déjà doté de crédits est refusé sans nouvelle attribution, et inversement.
- Les routes Talent et Recruteur utilisent désormais cette garde serveur commune afin de fermer le contournement par appel direct d'API ou concurrence de requêtes.
- Vérification Supabase effectuée sur un compte Talent existant : appel avec le rôle `RECRUITER` → `granted=false`, solde inchangé à 30.

**État : 🟨 CODÉ + CONTRÔLÉ — NON DÉPLOYÉ / NON VALIDÉ PRODUCTION.**

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**
# CHECKPOINT 01/10/2026 — J’IA MASTER AUDIT / CEO & TRANSVERSAL SCOPE

## Correction du périmètre de référence

L’audit de continuité confirme que le chantier J’IA dépasse le Cognitive Core et l’Internet Brain. Le périmètre maître comprend également **J’IA CEO**, Business Intelligence, Growth Intelligence, Commercial Intelligence, Finance Intelligence, Market Intelligence, Operations Intelligence, Customer Intelligence et l’ensemble Career Intelligence.

| Chantier | État de vérité | Reste |
|---|---|---|
| Autonomie offline V10 | 🟢 Référence testée | Intégration runtime complète |
| Cognitive Core | 🟨 Codé / à valider runtime | Persistance réelle + E2E |
| Internet Brain V1 | 🟨 Codé / à valider | CI, sources, persistance, E2E |
| World Model | 🟨 Initial | Modèle riche + évolution |
| Policy Engine | 🟨 Initial | Intégration à tous les points d’action |
| Agent Runtime | 🟨 Initial | Tool Registry, exécution, vérification, rollback |
| Career Twin / Career Intelligence | 🟨 Initial | Gap, GPS, readiness, opportunity loop |
| Self Model | 🟨 Initial | Connexion aux états réels du runtime |
| **J’IA CEO** | 🔴 À construire/valider | CEO Core + décisions + mémoire institutionnelle |
| **Business Intelligence** | 🔴 À construire/valider | KPI + métriques + analyse |
| **Growth Intelligence** | 🔴 À construire/valider | Acquisition + expérimentation |
| **Commercial Intelligence** | 🔴 À construire/valider | Pipeline + prospects + conversion |
| **Finance Intelligence** | 🔴 À construire/valider | Rentabilité + scénarios + garde paiements |
| **Market Intelligence** | 🔴 À construire/valider | Veille + tendances + concurrence |
| **Operations Intelligence** | 🔴 À construire/valider | Santé opérationnelle + incidents |
| **Customer Intelligence** | 🔴 À construire/valider | Signaux utilisateurs + satisfaction |
| **CEO Cockpit** | 🔴 À construire/valider | KPI, alertes, prévisions, scénarios, actions |
| Event Bus cognitif | 🔴 À construire | Événements unifiés et traçables |
| Tool Registry | 🔴 À construire | Capacités/outils déclarés et contrôlés |
| Transversal Talent/Recruiter/Partner/Mobility/Community/Business/Admin | 🟨 Partiel | Contextualisation complète |
| UI/Voice/3D J’IA | 🟨 Partiel | E2E navigateur + mobile |
| E2E ultime | 🔴 | Internet → mémoire → décision → action → résultat → learning |

## Règle de continuité

Le chantier ne peut être déclaré terminé que lorsque le même cycle cognitif alimente les couches Career, CEO, Business, Growth, Commercial, Finance, Market, Operations et Customer, avec permissions, preuves, persistance, vérification et apprentissage.

**Aucun merge vers `main` et aucun déploiement Vercel sans validation explicite de l’utilisateur.**

---
# CHECKPOINT 01/10/2026 — J’IA CONTINUOUS EXECUTION / TRUTH UPDATE

| Composant | État après consolidation | Verdict |
|---|---|---|
| Policy Engine | niveau requis réellement comparé + guard paiement | 🟨 CODÉ / CI à valider |
| Event Bus | connecté à JiaEvent + IntelligenceTrace | 🟨 CODÉ / runtime à valider |
| Tool Registry | registre centralisé + Policy | 🟨 CODÉ / exécution à valider |
| Self Model | persistant dans jia_self_state | 🟨 CODÉ / runtime à valider |
| Unified Cognitive Runtime | boucle complète exposée | 🟨 CODÉ / E2E à valider |
| Brain utilisateur | branché sur le cycle unifié | 🟨 CODÉ / E2E à valider |
| Internet Brain | source Web commune pour le Brain | 🟨 CODÉ / hard mode à valider |
| Memory + Belief + World Model | signaux externes reliés aux trois | 🟨 CODÉ / persistance à valider |
| Prediction + Reflection | calibration + mémoire réflexive | 🟨 CODÉ / outcomes à valider |
| J’IA CEO | KPI + alertes + actions + risques + opportunités | 🟨 CODÉ / validation à poursuivre |
| CEO Cockpit | 7/30/90 + 9 couches transversales | 🟨 CODÉ / browser E2E à valider |
| Business / Growth / Commercial / Finance | métriques réelles reliées au socle CEO | 🟨 BASELINE / approfondissement analytique |
| Market Intelligence | interne + point d’entrée Internet Brain | 🟨 BASELINE / veille croisée à valider |
| Operations Intelligence | AiUsage + traces + approvals | 🟨 CODÉ / runtime à valider |
| Customer Intelligence | User + Application + JiaEvent | 🟨 BASELINE / signaux satisfaction à enrichir |
| Career Intelligence | Career Twin + Gap + Readiness + Next Best Action | 🟨 CODÉ / E2E à valider |
| Séparation CEO / Talent | route ADMIN dédiée + non-exposition utilisateur | 🟨 CODÉ / tests de fuite à valider |
| Architecture Gate | test de contradictions/invariants | 🟨 CODÉ / run CI en attente |
| Production | aucun merge/deploy effectué | ⚪ NON DÉPLOYÉ |

## Contradictions actives avant le vert final
1. Deux couches mémoire historiques existent encore ; le pont est en place mais le canonical read path doit être unifié.
2. Le runtime agent sait planifier/proposer/vérifier, mais l’exécution réelle de chaque outil doit encore être démontrée.
3. Les couches Market/Customer restent des baselines analytiques à enrichir.
4. Les migrations cognitives doivent être reproductibles sur un environnement neuf.
5. Les runs CI/Hard Mode/E2E doivent tous conclure sans échec critique.

Règle de vérité : présence de code ≠ validation. Échec = 🔴. Partiel/non vérifié = 🟨.

# CHECKPOINT 01/10/2026 — J’IA MASTER GATE / ÉTAT RÉEL

| Domaine | État | Preuve / reste |
|---|---|---|
| Cognitive Runtime USER | 🟨 | cycle unifié codé; runtime CI à valider |
| Cognitive Runtime ADMIN / CEO | 🟨 | même runtime, contexte isolé; E2E à valider |
| Memory read model | 🟨 | vue unifiée codée; migration non confirmée appliquée |
| Belief | 🟨 | persistance codée; données runtime encore à prouver |
| World Model | 🟨 | signaux externes reliés; couverture des entités/relations à enrichir |
| Prediction / Calibration | 🟨 | outcome → reflection → mémoire; série runtime non prouvée |
| Agent Runtime | 🟨 | plan + policy + actions sûres + verification |
| Tool Registry | 🟨 | registre + consentement + Policy |
| Event Bus | 🟨 | événements/traces corrélés; consommation événementielle avancée à poursuivre |
| Watcher | 🟨 | veille + ingestion + traces |
| Self Model | 🟨 | persistant; dépendance runtime à valider |
| Career Intelligence | 🟨 | Career Twin + gaps/readiness/next action |
| Recruiter Intelligence | 🟨 | funnel + ATS/readiness + stagnation |
| Partner Intelligence | 🟨 | KYC/agreement/location consent |
| Mobility Intelligence | 🟨 | coûts/distances/fit/status |
| CEO Intelligence | 🟨 | KPI + alertes + actions + risques/opportunités + 7/30/90 |
| Business Intelligence | 🟨 | données réelles reliées au snapshot CEO |
| Growth Intelligence | 🟨 | acquisition/candidatures; activation avancée à enrichir |
| Commercial Intelligence | 🟨 | subscriptions/recruiter jobs/commissions |
| Finance Intelligence | 🟨 | revenus/recurring/commissions; rentabilité bloquée sans coûts |
| Market Intelligence | 🟨 | Market Watch vérifié optionnel |
| Operations Intelligence | 🟨 | AiUsage + traces + approbations |
| Customer Intelligence | 🟨 | activité/candidatures/events; feedback satisfaction avancé à enrichir |
| Community / Campus | 🟨 | contexte événementiel partagé; modèle dédié non confirmé |
| UI / Voice / 3D | 🟨 | présence J’IA + fallback procédural; E2E visuel restant |
| Hard Mode | 🟨 | workflows présents; résultat final en attente |
| Master Gate | 🟨 | architecture/cognitive/internet/offline/lexicon; résultat final en attente |
| Database persistence | 🟨 | tables cognitives présentes + RLS; 0 ligne runtime sur environnement connecté |
| Security | 🟨 | server-only cognitive tables; payment guard; E2E sécurité restant |
| Production | ⚪ | aucun merge main / aucun déploiement |

### Condition de fin
Passage au vert uniquement après : CI complet, typecheck/build, intégration DB/migrations, E2E navigateur, scénarios d’échec, vérification des permissions, persistance réelle, ultimate loop et absence de contradiction critique.


# CHECKPOINT 01/10/2026 — J’IA CANONICAL MEMORY LOOP / CONTINUOUS EXECUTION

## Cause structurelle corrigée
Le contrôle post-audit a confirmé une contradiction réelle : `JiaContext` lisait déjà `jia_memory_unified`, mais la vue n’existait pas encore dans la base JOBLY-PROD, et le chemin comportemental continuait à écrire principalement dans l’ancien `JiaMemory`.

## Correction livrée sur la branche `feat/jia-internet-brain-20261001`
- `lib/jiaContext.ts` : suppression d’une référence inexistante `cognitiveMemoryResult` qui pouvait casser le build TypeScript.
- `lib/jia/cognitive.ts` : le snapshot cognitif lit désormais le modèle canonique `jia_memory_unified`, incluant mémoire historique + mémoire cognitive.
- `lib/jiaMemory.ts` : les événements comportementaux pertinents alimentent désormais aussi `jia_memory` via `remember()` ; le double système de lecture est donc fermé côté runtime.
- `test_jia_cognitive.py` : garde ajoutée pour empêcher la régression du chemin d’écriture canonique.

## Base JOBLY-PROD
La vue `public.jia_memory_unified` a été créée et vérifiée :
- vue présente ;
- 5 lignes actuellement visibles dans le modèle unifié ;
- SELECT refusé à `anon` ;
- SELECT refusé à `authenticated` ;
- SELECT autorisé à `service_role`.

## Preuve / état
- Commit de construction : `f5e926c52f3c4bcbcacec92eb8ad8a566fc3e5ff`.
- 1 commit d’avance par rapport au checkpoint précédent.
- Aucun merge vers `main`.
- Aucun déploiement Vercel lancé.
- Aucun build Vercel lancé.

## Verdict
**🟢 CORRIGÉ / INTÉGRÉ — VALIDATION CI/E2E encore requise.**

Ce checkpoint ferme un gap structurel de mémoire, mais ne permet pas encore de déclarer J’IA à 100 % : les preuves runtime/E2E, l’exécution réelle des outils, l’autonomie contrôlée, la présence 3D/voix et les gates de production restent obligatoires.


# CHECKPOINT 01/10/2026 — J’IA SECURITY CONTRADICTION / AI CREDIT RPC

## Contradiction détectée
L’audit Supabase a trouvé une fonction public.reserve_ai_credit(...) en SECURITY DEFINER avec le droit EXECUTE hérité de PUBLIC. La vérification interne auth.uid() ne protégeait donc pas correctement l’appel anonyme lorsque auth.uid() était NULL.

## Correction
- Révocation de EXECUTE à PUBLIC, anon et authenticated.
- EXECUTE conservé uniquement pour service_role, cohérent avec l’utilisation serveur du RPC.
- Migration versionnée ajoutée sur la branche : supabase/migrations/20261001020000_jia_harden_ai_credit_rpc_execute.sql.
- Vérification directe : anon_execute=false, authenticated_execute=false, service_execute=true.

## État
**🟢 CORRIGÉ + VÉRIFIÉ EN BASE.**

Les alertes Supabase restantes sont indépendantes de cette correction : tables service-only volontairement sans policies, pg_net dans public, protection des mots de passe compromis désactivée.

# RECRUTEMENT 360° V2 — ARCHIVÉ / FERMÉ — 02/10/2026

Le Recrutement 360° V2 est désormais **fermé comme chantier actif**.

- Les PR de travail Recrutement 360° encore ouvertes ont été clôturées : **#142, #143, #144, #145, #146, #147 et #148**.
- Aucun nouveau développement Recrutement 360° ne doit être lancé à partir de cet ancien checkpoint.
- Les spécifications, lots et décisions restent conservés dans `Statut.md` comme **historique de conception**.
- Cet historique ne constitue plus le registre du chantier courant et ne doit pas être interprété comme « prochaine étape ».

## Nouvelle gouvernance courante

- **Tâche active unique :** Career Journey 360 — validation runtime / intégration production.
- **Branche de travail de référence :** `feat/jia-career-journey-360-main-20261002`.
- **Point de départ :** code déjà présent, corrigé et réconcilié ; aucune reconstruction.
- **Objectif :** vérifier DB/migrations JOBLY-PROD, APIs, services, UI, runtime/E2E, puis corriger uniquement les écarts constatés.
- **État :** 🟨 CODÉ + CORRIGÉ + RÉCONCILIÉ — NON VALIDÉ RUNTIME / NON DÉPLOYÉ.
- **Déploiement :** aucun déploiement Vercel sans autorisation explicite.

## Périmètre de validation Career Journey 360

1. code existant ;
2. Prisma / migrations / schéma réel JOBLY-PROD ;
3. APIs et services ;
4. intégration UI ;
5. parcours runtime / E2E ;
6. permissions et RLS ;
7. persistance réelle ;
8. corrections ciblées ;
9. retests ;
10. mise à jour de `README.md` + `Statut.md`.

**Règle : CODÉ ≠ ACCESSIBLE ≠ CONNECTÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.**

# CHECKPOINT 02/10/2026 — CAREER JOURNEY 360 — CONTRÔLE DE CONFORMITÉ FINALISÉ

La passe de conformité code ↔ décisions validées a corrigé les écarts suivants :
- candidature recommandée directement lorsque l'analyse indique une préparation suffisante ;
- mission toujours proposée d'abord, puis explicitement acceptée avant progression ;
- transitions de mission serveur contrôlées ;
- rattachement des preuves limité aux ressources du compte courant ;
- politiques RLS de la migration séparées par opération, sans FOR ALL ;
- migration Prisma localisée et réconciliée avec le schéma de la branche.

**État de vérité : 🟨 CODÉ + CORRIGÉ + RÉCONCILIÉ — NON VALIDÉ RUNTIME / NON DÉPLOYÉ.**

JOBLY-PROD ne contient pas encore les tables Career* de Career Journey ; aucune migration de production n'a été exécutée pendant cette passe. Aucun merge vers main et aucun déploiement Vercel n'ont été effectués.


# CHECKPOINT 02/10/2026 — LOT TALENT MOBILITÉ MARCHÉ — CONSOLIDATION FINALE

## Décision produit
- Tous les Talents conservent l'accès aux offres locales et africaines.
- FREE : découverte/recherche de base.
- START : préparation multi-pays uniquement ; aucune activation de veille multi-pays.
- PREMIUM : activation de veille multi-pays + optimisation avancée.
- PRO : veille panafricaine + automatisation avancée.
- Aucun nouveau champ User/Profile de préférence pays n'est introduit.

## Implémentation consolidée
- Entitlements serveur centralisés dans `lib/talentMarketEntitlements.ts`.
- `/api/jobs?scope=countries&targetCountryCodes=CM,SN` contrôle le plan côté serveur.
- UI Talent : saisie de plusieurs codes pays, préparation multi-pays et demande d'activation de veille.
- `/api/jia/watch-subscriptions` refuse START/FREE pour l'activation et ne persiste pas la préparation START.
- Watcher existant réutilisé : aucune seconde mécanique de veille créée.
- Persistance `JiaWatchSubscription / JiaWatchRun / JiaWatchSnapshot`, idempotence par abonnement+créneau, snapshots hashés et historique FAILED.
- Intelligence B3 : SUPPRESS / DIGEST / NOTIFY / REVIEW, atténuation par contradiction, mémoire et notification in-app.
- Scheduler Vercel existant enrichi avec `/api/cron/jia-watch`.

## Correction de cohérence B3
Les champs d'intelligence écrits par `watchIntelligence.ts` sont maintenant présents dans Prisma et la migration de persistance :
`intelligenceDecision, relevanceScore, impactScore, noveltyScore, contradictionScore, notificationEligible, decisionReason, memoryId, evaluatedAt, notificationId`.

## Validation de livraison
- Aucun déploiement Vercel effectué.
- Migration Supabase versionnée dans le dépôt mais non appliquée à JOBLY-PROD pendant cette passe.
- Tests GitHub à exécuter après consolidation : typecheck, smoke B3.1, build et scénarios entitlement.
- Merge vers `main` effectué uniquement après passage des contrôles disponibles.


# CHECKPOINT 02/10/2026 — LOT TALENT MOBILITÉ — ÉTAT POST-MERGE

- PR #163 est fusionnée dans `main` par le commit `05fe542e1909c49df2060e16ff22749a8e4091af`.
- Les anciennes branches/PR de travail #156 et #162 ont été fermées comme superseded : leur contenu fonctionnel a été consolidé dans #163.
- Entitlements Talent, préparation multi-pays, activation Premium, veille panafricaine PRO, persistance Watcher et intelligence B3 sont présents sur `main`.
- Aucun déploiement Vercel n'a été lancé.
- La migration de veille est versionnée dans le dépôt mais n'a pas été appliquée à JOBLY-PROD pendant cette exécution.

## Validation CI réelle
- J'IA Master Continuous Gate : 🟢 SUCCESS
- J'IA Hard Mode : 🟢 SUCCESS
- J'IA Architecture 10-10 Gate : 🟢 SUCCESS
- J'IA Cognitive Core : 🟢 SUCCESS
- J'IA Internet Brain Hard Mode : 🟢 SUCCESS
- Jobly CI — Typecheck & Build : 🔴 FAILURE sur des erreurs préexistantes hors fichiers de ce chantier (Career Journey / Institution).
- Verify offer pipeline : 🔴 FAILURE sur le même socle de typecheck global ; le build a été sauté par le workflow.
- Le smoke B3 n'a pas été exécuté par ce workflow après l'échec typecheck.

**Vérité : 🟨 MERGÉ MAIN / INTÉGRÉ — VALIDATION GLOBALE NON VERTE.**
Le chantier est intégré dans `main`, mais ne doit pas être déclaré « totalement validé » tant que les erreurs CI globales et le smoke B3 n'ont pas été résolus/exécutés. Aucun déploiement n'a été effectué.


# CHECKPOINT 02/10/2026 — LOT TALENT MOBILITÉ MARCHÉ — CLÔTURE TECHNIQUE

- PR #163 : consolidation Talent Mobility + J’IA Watch déjà intégrée à `main`.
- PR #164 : correction des gates de validation intégrée à `main` par `11c3fd25fff41fb29ea8098884ffe8b5edb50560`.
- FREE : accès aux offres locales et africaines ; découverte/recherche de base.
- START : préparation multi-pays uniquement ; aucune veille multi-pays active.
- PREMIUM : veille multi-pays active + optimisation avancée.
- PRO : veille panafricaine + automatisation avancée.
- Entitlements : contrôlés côté serveur ; aucun contournement par payload/query attendu.
- Watcher : réutilisation de `JiaWatchSubscription/JiaWatchRun/JiaWatchSnapshot` et scheduler existant ; aucun second scheduler.
- Intelligence B3 : `SUPPRESS / DIGEST / NOTIFY / REVIEW` désormais exécutée après chaque run Watcher réussi et persistée sur `JiaWatchRun`.
- Schéma de veille JOBLY-PROD : `JiaWatchSubscription`, `JiaWatchRun`, `JiaWatchSnapshot` sont déjà présents et leurs colonnes B3 sont vérifiées ; aucune opération DDL n’a été exécutée pendant cette passe. La migration Prisma `20261002060000_jia_watch_persistence` reste versionnée dans le dépôt ; elle n’apparaît pas dans l’historique des migrations Supabase, ce qui est documenté comme un point de réconciliation et non comme une nouvelle migration à appliquer aveuglément.
- Typecheck : 🟢 SUCCESS.
- Build production : 🟢 SUCCESS.
- Smoke B3.1 : 🟢 SUCCESS (4/4 décisions + atténuation par contradiction).
- Gates J’IA Master / Architecture / Cognitive / Internet Brain / Hard Mode : 🟢 SUCCESS sur la validation finale.
- Offer pipeline verification : 🟢 SUCCESS sur la validation finale.
- Vercel : aucun déploiement manuel/production lancé ; le workflow de production est `workflow_dispatch` uniquement.
- État : **CODÉ → CONNECTÉ → TESTÉ → VALIDÉ techniquement → NON DÉPLOYÉ**.

# CHECKPOINT LOT G — CAREER BRAIN / CAREER OS — 02/10/2026

## État après passe d'implémentation

Lot G est désormais matérialisé comme une couche de lecture/orchestration au-dessus de Career Journey 360 — Architecture B. Aucun modèle Career parallèle n'a été introduit.

| Lot G | État | Preuve |
|---|---|---|
| G1 Brain Core | 🟢 CODÉ / RACCORDÉ | `lib/careerBrain.ts` + `lib/jiaContext.ts` |
| G2 Career Twin | 🟢 CODÉ comme vue calculée | `careerTwin` |
| G3 GPS / Gap | 🟢 RÉUTILISÉ | snapshot Journey |
| G4 Readiness | 🟢 RÉUTILISÉ | `latestReadiness` |
| G5 Opportunity | 🟡 PARTIEL | Career Radar + matching existants |
| G6 Learning / Interview / Application | 🟡 PARTIEL | contexte + outcomes applications |
| G7 Mobility | 🟡 À RACCORDER | moteur Mobility existant |
| G8 Companion J’IA | 🟢 RACCORDÉ | `lib/jiaContext.ts` + actions protégées |
| G9 Outcome / Review / Reassessment | 🟡 PARTIEL | reviews + action runs + applications agrégés |
| G10 Runtime / Production | ⏳ À VALIDER | aucune certification E2E/production sur cette branche |

## Nouvelle API

`GET /api/career-brain` fournit une vue unifiée et calculée de Career Journey, Career Twin, objectifs, missions, recommandations, preuves, portfolio, assessments, scénarios, reviews, outcomes J’IA et outcomes de candidatures.

Cette API est en lecture : elle ne crée pas de nouvelle source d'état et n'exécute pas d'action externe.

## Intégration J’IA

Le contexte J’IA consomme maintenant Career Brain. Les mécanismes existants de policy, consentement, Agent Action Runs et vérification sont conservés.

## Commits

- `dddef780` Career Brain context ;
- `472b6af8` J’IA → Architecture B ;
- `e4ff135e` API Career Brain ;
- `9243b78d` outcomes J’IA + applications ;
- `899310df` exposition API des outcomes.

**Branche de travail :** `feat/lot-g-career-brain-integration-20261002`.

## Règle de continuité

Le prochain travail doit connecter les briques existantes entre elles : Opportunity/Matching, Mobility, Learning, Interview, CV/Evidence et boucle Outcome → Review → Reassessment. Aucun nouveau Career State ne doit être créé.

**Vérité d'exécution :** CODÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.

# CHECKPOINT 02/10/2026 — RECRUTEMENT 360° — LOT 11 — LISTINGS OFFICIELS

## Périmètre consolidé
Le Lot 11 intègre désormais les listings officiels, leurs exports et leur surface publique versionnée.

### Backend / Supabase
- Consentement candidat pour la publication officielle.
- Bucket privé `recruitment-listings` et exports protégés.
- Liens publics versionnés avec étape/thème, expiration et révocation.
- Génération serveur protégée par rôle.
- Exports journalisés avec checksum, statut, dimensions et métadonnées.
- Bloc Jobly réinjecté côté serveur à chaque génération.
- Migrations Lot 11 et durcissement des grants présents dans le dépôt.

### Formats et surfaces
- PDF, XLSX, Web non indexé et JPEG vertical 1:2.
- Cascade JPEG et QR généré côté serveur.
- `/recruiter/listings` raccordé aux données réelles.
- Accès « Générer un listing officiel » depuis `/recruiter/jobs`.
- Consentement candidat et téléchargement PDF public versionné.

### Validation
- Le code et les migrations sont consolidés dans cette branche de travail.
- Les validations E2E/CI/runtime et la migration effective de JOBLY-PROD restent à exécuter avant toute certification de production.

**Règle : CODÉ ≠ ACCESSIBLE ≠ CONNECTÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.**


## Livraison Android — point de reprise du 31/12/2026 à 19h04 WAT

- 🟢 APK Release signé avec le certificat officiel et sauvegardé : Jobly 0.1.15 code16 : signature officielle réussie sur dépôt dédié et APK conservé en privé. ; Jobly-0.1.15-code16.apk | 121289465 octets
- SHA-256 APK : `0bae529bfe6559c8a6e46db65f5186d72db2015bf5de20e08b4bb2e2767537f3`
- Certificat SHA-256 : `0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a`
- Source : arrêt privé b121c55875abe76bcd78a9e27b75f7307c4f6be57f1cbfa67ff1fa0130ccb2da ; base projet 2fe020b17c219b71614be083064020414c8f6d7b non cumulée seule.
- Compilation : https://github.com/kenzimayaka-glitch/NAXA/actions/runs/52982210551
- Signature : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52999444681
- Stockage : dossier individuel **Jobly** sous NAXA – APK commerciaux, accès privé.

La livraison d’un APK signé n’est pas une preuve d’homologation fonctionnelle intégrale, de test physique ou de mise en production des réserves restantes. Préserver les acquis, les versions et les identités historiques ; ne pas répéter un contrôle vert sans régression constatée. Les statuts métier/UI/UX ci-dessus restent distincts de la livraison du binaire.
