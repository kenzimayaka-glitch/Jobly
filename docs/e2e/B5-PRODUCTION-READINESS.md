# JOBLY B5 — MANDAT CTO UNIQUE — 02/12/2026
Baseline 5ddffc66662fe7225c524deee36fa214454d2920 : B1 19/19, B2 4/4, B3 5/5, B4 4/4, transversal 5/5 ; matrices 383+36+43+35=497/497, cleanup confirmé, multisession réelle PASS. [B1](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213451) ; [B234](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46828213445).
## Audit de complexité effectué en premier
C1 lecture/proof et configuration non mutante ; C2 code/contrats/rejeu ; C3 parcours intégrés, dépendances et migrations/release. Les tâches indépendantes sont engagées en parallèle, les opérations irréversibles restent séquencées et bloquées tant que leurs prérequis ne sont pas vérifiés.
- Métier 1–24 : C3 — Recettes positives résiduelles ; 11/21 protections corrigées dans le code ; 19 bloqué pass. Ne pas confondre contrats et E2E.
- Base de données 25–36 : C3 — Audit PROD/E2E partiel réel : 7 migrations non rapprochées, 7 tables Admin/JIA absentes, refund RPC absent, pass colonnes absentes des deux, Event mediaStoragePath seulement E2E, bucket PROD public/E2E privé. Patch Gmail préparé et test isolé ; aucune migration PROD.
- Sécurité 37–46 : C2 — Advisors 0 ERROR, 2 WARN, 1 INFO ; correction accès Gmail et média, pass fail-closed ; contrôle dépendances CI.
- Services 47–58 : C2/C3 — Supabase/Vercel/Edge et présence variables vérifiées antérieurement, valeurs non déchiffrées ; profil, OAuth, fournisseurs, comptes marchands, cron et domaines à prouver.
- Android/PWA 59–68 : C2/C3 — Relance Android existante par changement du document B5 ; appareil physique, signature et diffusion à qualifier séparément.
- Exploitation 69–78 : C2/C3 — Contrats résilience CI ; métriques réelles, charge, alertes et procédure de reprise à établir.
- Commercial 79–88 : C1/C3 — Vérifier catalogue, données/consentements, support et contrôles réels, aucun changement tarifaire.
- Release 89–100 : C1/C3 — SHA B1–B4 37/37, 497/497 ; freeze candidat B5 et CI parallèle ; GO LIVE interdit avant preuve et autorisation finale. Pas de promotion.
## Registre fermé (100 points du mandat, pas de nouvelles fonctionnalités)
Statuts : V preuve complète dans le périmètre libellé ; P preuve partielle (détails au checkpoint final) ; Q preuve à qualifier ; C correction en cours ; X dépendance bloquante. Ce registre de 100 exigences n'est pas un inventaire de 100 pannes. Les statuts ci-dessous sont actualisés au checkpoint final; les récits historiques restent datés.
- 01 [Q] Admin positif
- 02 [Q] SMS rapprochement
- 03 [Q] Abonnements cycle
- 04 [Q] CV import
- 05 [Q] CV export partage
- 06 [Q] Candidature simple externe
- 07 [Q] Batch quota concurrence
- 08 [Q] Offre recruteur publication
- 09 [Q] ATS cross-role
- 10 [Q] Gmail OAuth import
- 11 [P] Gmail propriété — SQL/E2E OK, OAuth et parcours complet restant
- 12 [Q] Top Talent WhatsApp
- 13 [Q] Career Journey
- 14 [Q] JIA actions
- 15 [Q] Community modération
- 16 [Q] Bons Plans Campus
- 17 [Q] Partenaire KYC commissions
- 18 [P] Mobility instruction allocation — SQL et B4 OK, parcours positif multi-acteurs restant
- 19 [P] Mobility pass garanties remboursement — SQL OK, concurrence/parcours/dates restant
- 20 [Q] Events création paiement
- 21 [P] Events médias — code et contrat OK, inventaire média PROD restant
- 22 [Q] Notifications
- 23 [Q] Listings PDF Excel QR
- 24 [Q] Automatisations reprise
- 25 [P] Diff schémas — écarts E2E/PROD confirmés, rapprochement exhaustif restant
- 26 [Q] Historique migrations
- 27 [P] Admin migrations — E2E présent, PROD absent
- 28 [P] JIA migrations — E2E présent, PROD absent
- 29 [X] Refund RPC
- 30 [Q] Finalizer SMS
- 31 [Q] Intégrité
- 32 [P] RLS RPC — protections Mobility E2E vérifiées, audit exhaustif restant
- 33 [P] Buckets — E2E privé, Events PROD public
- 34 [X] Backup
- 35 [X] Restauration
- 36 [X] Rollback
- 37 [Q] Accès anonymes
- 38 [Q] Isolation rôles
- 39 [Q] Root
- 40 [Q] Secrets
- 41 [Q] Rate limits
- 42 [P] Dépendances — seuil high vert, 4 moderate actives
- 43 [Q] Logs
- 44 [Q] Uploads
- 45 [P] Confidentialité médias — contrat vert, PROD non réconcilié
- 46 [P] Concurrence finance — verrous SQL et scénarios séquentiels verts, multisession finance restante
- 47 [Q] Raccordement PROD
- 48 [Q] Profil production
- 49 [Q] Gemini
- 50 [Q] OAuth
- 51 [Q] Gmail
- 52 [Q] Resend
- 53 [Q] Redis
- 54 [Q] Marchands
- 55 [Q] Edge
- 56 [Q] Cron
- 57 [Q] Domaine TLS
- 58 [Q] Forfaits
- 59 [V] Build Android debug — 3/3 Android, APK SUCCESS
- 60 [V] Émulateur Android — SUCCESS
- 61 [X] Matériel
- 62 [Q] Installation mise à jour
- 63 [Q] SMS permissions
- 64 [P] WebView — émulateur et bridge verts, appareil réel restant
- 65 [P] Offline — contrats CI verts, terrain restant
- 66 [Q] Révocation
- 67 [X] Signature AAB
- 68 [Q] Extension Chrome si retenue
- 69 [Q] Latence
- 70 [Q] Faible réseau
- 71 [Q] Coûts IA
- 72 [Q] Stockage volumes
- 73 [Q] Charge
- 74 [Q] Monitoring
- 75 [Q] Alertes
- 76 [Q] Automatisations
- 77 [Q] Reprise
- 78 [Q] Support
- 79 [Q] Tarifs
- 80 [Q] Entitlements
- 81 [Q] Admin identité
- 82 [Q] CGU
- 83 [Q] Confidentialité
- 84 [Q] Contact support
- 85 [Q] Offres fraîcheur
- 86 [Q] Données démo
- 87 [Q] Contestations
- 88 [Q] FR/EN
- 89 [V] Freeze SHA — référence qualifiée bb045fb9 enregistrée (pas de verrou de branche)
- 90 [X] Intégration main
- 91 [P] Requalification — 48/48 et 497/497 sur candidat, post-intégration restant
- 92 [Q] Autorisations release
- 93 [X] Déploiement sans bascule
- 94 [X] Smoke hébergé
- 95 [X] Raccordements PROD
- 96 [X] Smoke production autorisé
- 97 [X] GO LIVE
- 98 [X] Promotion
- 99 [X] Contrôle après bascule
- 100 [P] Continuité — preuves consolidées, clôture post-bascule restante
## Corrections engagées dans la même passe
Gmail : propriétaire importateur explicite, refus de tout accès non affecté sans propriétaire, propriétaire offre ET importateur pour nouvel import, legacy affecté par offre ; déduplication scoped, patch SQL additif testé séparément avant migration, aucun rattachement inventé. PDF 12MB/signature, destruction parseur. Le patch est sous scripts/b5-gmail-owner-patch.sql ; pas encore appliqué. L'interface liste/affectation des non affectées, preuve OAuth positive et droits RLS restent à qualifier. Events : upload interdit si bucket non privé, référence interne stable, propriété contrôlée à la création, accès anonyme signé 60s maximum et seulement publié actif, détail exclut expirés. Liens historiques publics à inventorier/migrer avant bascule du bucket ; URL externes déjà prévues restent distinctes. Aucun changement PROD. Mobility : garde fail-closed temporaire, interdiction d'écrire PAID depuis le pass tant que contrat financement et stockage absents ; fonctionnalité NON fermée, rétablir parcours positif conformément au CDC. Aucun paiement réel. Android debug/instrumentation relancé, matériel/signature séparés. Préflight E2E signale explicitement champs absents (rouge attendu tant que non corrigés). Aucun PASS anticipé. 
## Gate de release
Aucune ouverture publique avant preuve de migrations, sauvegarde/restauration, qualification des flux financiers et privés, tests hébergés sur le candidat, autorisation GO LIVE. L'exécution complète des 100 points n'est pas revendiquée ; aucune extension métier. Les preuves historiques demeurent.

## B5 — Mobility : passe corrective du 02/12/2026
Contradiction confirmée par blueprint et SQL réel E2E/PROD : Pass facultatif distinct du financement, trois usages historiques; champs historiques inexistants dans MobilityRequest. Nouvelle persistance privée MobilityPass (1/dossier), code crypto 128 bits, RPC invoker service_role, verrou dossier, audit atomique, idempotence; aucun PAID créé. Émission seulement dossier SUBSIDY_VALIDATED, seuil 50%, convention et garantie acceptées, total XAF couvert exactement par allocations DISBURSED non-DEMO et transactions EXECUTED vérifiées avec preuves. Refus explicite du financement partiel ou en nature non justifié; aucune règle métier de cofinancement inventée. Lecture Talent authentifiée côté serveur, QR non lu du stockage local, validation publique minimale sans PII ni cache, revalidation du gate; action Admin sur écran existant. Patch additif scripts/b5-mobility-pass-patch.sql non appliqué PROD, qualification PostgreSQL isolée et préflight E2E relancés. Consommation des trois usages par prestataire, échéancier réel et parcours complet multi-acteurs restent à qualifier; aucun financement réel, aucun compte réel modifié, aucune extension métier ni vert anticipé. La garde temporaire 503 est remplacée par un parcours positif conditionnel.

### Contrôle de non-régression Mobility
Sur 8d77a016 : SQL Pass CI SUCCESS (job 143295858455), mais contrat historique comptait 26 routes raccordées ; 27 avec GET Pass propriétaire. Inventaire exhaustif des 30 routes (27 raccordées obligatoirement et trois exceptions historiques : estimate, intelligence, housing) ; maintien du refus du helper obsolète partout. Le préflight schéma a précédé l'application E2E (MobilityPass absente à ce moment) ; migration E2E 20261202073357 appliquée et contrôlée après SQL_OK, table RLS et droits vérifiés, 0 pass réel. Réserve hors Mobility : colonne Gmail non appliquée et audit dépendances 25 vulnérabilités. Aucun vert global anticipé.

## B5 — audit prédictif global et correction du graphe de dépendances
Baseline 30e8c7de : 45/48 jobs verts au dernier relevé (Android et Auth terminés verts; matrice B1 encore active), B5 schéma et audit rouge. Deux causes transversales : décalage migrations/code, graphe vulnérable et couplé Next/SWC/PostCSS/Sharp/React/AI/Zod. Migration Gmail E2E : zéro ligne Gmail et zéro doublon avant, dry-run rollback positif, migration appliquée, colonne/index/RLS vérifiés. Aucune écriture PROD. Registre npm inaccessible localement : ne pas inventer hashes/lockfile. Candidat préparé sur runner lecture seule, pnpm 10.28.0, Next 15.5.28 (même major), Sharp 0.35.5 (direct + Next), PostCSS 8.5.28 (déjà installé côté dev), source-map-js 1.2.2, cross-spawn 7.1.0 ciblé, undici 6.29.1 ciblé, Zod 4.6.6 (risque de changement v3→v4 @imgly). Audit JSON initial et final, install frozen, typecheck, tests transversaux, build, smoke sharp. Les 10 alertes modérées sont inventoriées via JSON, aucune suppression de contrôle. Le manifeste/lockfile actifs ne sont pas encore remplacés; export candidat via artefact/logs et validation avant publication atomique. NAXA FAMILY : réutilisation du modèle qualification SQL isolée NAXA SECURITY et COTIZ B2, versions outillage verrouillées et preuves d'environnement dédié. Pas de transfert de comptes ni de secrets. Aucun vert anticipé.

### Graphe validé et publication atomique
Runner 46835189844 job 143301779485 SUCCESS, artifact 15581559514. Audit avant 25 (2 critical/13 high/10 moderate), après 4 moderate, 0 critical/high. 123/123 tests ciblés, typecheck, build, sharp runtime PASS. Manifest et lockfile reconstruits depuis les logs complets, SHA256 comparés au runner : package.json c321cb779364dc4b6178d638365f97fb0b516b710bcf69fc515755d60dd26d39, pnpm-lock.yaml b19989997316751c866d1eb033f49cc5c8c385d397dd5a4daa59ef8911950702. Publication atomique du candidat validé, sans édition manuelle des intégrités. Deux racines restantes : Next 15.5.28→15.5.29 (3 modérées) et exceljs>uuid 8.3.2→11.1.1 (1 modérée, major transitive ciblée) ; candidat final relancé avec audit moderate et roundtrip XLSX réel, pas de résultat anticipé. B234/B5/Android incluent explicitement package.json et pnpm-lock.yaml. Migrations E2E 20261202073357 et 20261202074225 inscrites dans supabase/migrations à leur version réelle, scripts smoke conservés, aucun déploiement PROD. Prisma historique distinct non migré aveuglément.

## B5 Mobility — correctif du 02/12/2026 (qualification requise)
Périmètre 18–19 : double allocation inter-programmes corrigée sous verrou du dossier ; autorisation explicite coFundingAllowed pour chaque programme, UI indexée programme+dossier. Pass : usage volontaire avec code présenté, uniquement prestataire physique actif/KYC et affectation en cours, débit atomique, unique par affectation, rejeu idempotent, aucun paiement. Échéancier de l'avance remboursable créé uniquement à la vérification du montant intégral de l'allocation, plan unique, 1–3 mois selon convention/garantie, dernière mensualité ajustée au principal, dates non inventées. Aucune assimilation automatique des subventions/fonds rotatifs à une dette. Patch préparé sous scripts/b5-mobility-settlement-patch.sql. Aucun déploiement PROD ; qualification SQL et migration E2E nécessaires ; remboursement réel, démarrage contractuel, parcours multi-acteurs positif et preuve de concurrence restent non clôturés. Aucun vert anticipé.

### Qualification SQL et suite du parcours
MOBILITY_SETTLEMENT_SQL_OK sur PostgreSQL JOBLY-E2E, schéma temporaire intégralement rollback ; cofinancement 40/60, dépassement et refus non autorisé, 3 usages/rejeu/4e refus, preuve de subvention sans dette. Dry-run du schéma réel OK ; migration JOBLY-E2E **20261202084918** appliquée et versionnée, RPC service_role uniquement, RLS active, 0 plan/usage réel. Suite : preuve de remboursement externe et validation subvention atomiques, interface recruteur déverrouillée avant garantie (le serveur recalcule), lecture échéancier Talent et institution. Second patch préparé, non encore qualifié ni appliqué au relevé. Aucun transfert réel ni PROD.

### Relevé de clôture technique Mobility — 02/12/2026
- **MOBILITY_SETTLEMENT_SQL_OK**, **MOBILITY_REPAYMENT_SQL_OK**, **MOBILITY_REPAYMENT_SCHEMA_OK** : qualification PostgreSQL réelle sur schéma temporaire, rollback confirmé, aucun usage/plan/transfert résiduel. Le premier assemblage du test a échoué (substitution JS de délimiteurs SQL), corrigé avant la recette réussie.
- Migration additive **20261202084918_b5_mobility_settlement_verified** et **20261202085235_b5_mobility_repayment_verified** appliquées exclusivement à JOBLY-E2E ; fichiers identiques aux patches qualifiés. RLS de MobilityPassUse, RPC service_role, refus anon/authenticated, zéro transaction métier créée. Aucune intervention PROD.
- Recruteur : le dossier DRAFT en attente de garantie peut désormais accéder à l'action, sans contourner le recalcul serveur. Subvention validée via action Admin et RPC atomique, sans rétrogradation ni réinitialisation du Pass émis. Prestataire : débit explicite et idempotent d'un usage par affectation physique en cours, maximum trois. Institution : cofinancement explicite des programmes et total plafonné sous verrou dossier ; échéancier d'avance fondé sur financement exécuté, principal et mensualités exactes ; preuves externes de remboursement et vérification Admin indépendante ; le statut du plan passe à COMPLETED uniquement au principal vérifié intégral. Talent : lecture de son plan et de son solde. Les dates de retenue ne sont pas inventées.
- Code sur 51ce03bf puis tests sur ddf075ef. Typecheck/build précédent f02abf0b SUCCESS, **non transposable** à la deuxième passe. Dernière qualification B5/B234/B1/build déclenchée, résultat global à contrôler sur la SHA finale. Les tests de concurrence multi-session, parcours multi-acteurs navigateur et dates contractuelles réelles ne sont pas certifiés ; aucune opération financière réelle, promotion ni mise en production. Le registre 18/19 reste à qualifier applicativement, aucun vert intégral anticipé.


## Contrôle global et relance coordonnée — 02/12/2026
Révision de référence 68db1cb7b511246b944845a9e573531484fe245e : 7/7 workflows, 48/48 jobs SUCCESS (B1 19, B2 4, B3 5, B4 4, B5 8, Android 3, build/migrations 3, Security Core 1, Afrique 1). Preuves : [B1](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46845506154), [B234](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46845506141), [B5](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46845506202), [Android](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46845506145), [build](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46845506219).
Audit par contradiction : le vert de la matrice n'est pas le vert de la release. B4 runtime déclare explicitement un périmètre borné (API et navigateur anonyme); ses assertions Mobility portent notamment sur refus/absence/lecture. B5 SQL vérifie les invariants financiers sur fixtures séquentielles, non un parcours multi-acteurs concurrent. Le préflight vérifie tables/colonnes/buckets E2E, non les droits exhaustifs ou le schéma PROD. Le seuil high de l'audit actif ne prouve pas zéro vulnérabilité modérée. La route PATCH d'affectation prestataire lit puis écrit le statut et insère l'audit séparément; risque de transition concurrente et d'état modifié sans audit, à corriger atomiquement avant clôture de la réserve, pas déclaré en échec CI. Priorité : atomicité/rejeu/identité des rôles, rapprochement des migrations et preuve environnementale, puis dépendances et intégration; aucun ajout métier. Hypothèses de risque, pas de taux statistiques inventés.
Relance demandée des campagnes existantes sur un même SHA; ajout du document B5 aux déclencheurs B234 pour aligner le contrôle de continuité avec B5 et Android. Pas de modification de code métier, de test ni de seuil, aucune opération PROD ni autre application. Les nouvelles exécutions ne sont pas encore certifiées; 18/19 et autres réserves du registre restent ouverts tant que preuves spécifiques manquantes.


## Incident Android — audit et décision avant correction (02/12/2026)
SHA 597d6242990abe05e5ef768a330ffc7925dc91dd : B234 13/13, B5 8/8, build 3/3, Security Core et Afrique verts; B1 17/19 au premier relevé, deux jobs en cours. Android debug APK job 143368782566 rouge : 48 causes Gradle de résolution de modules/POM (Guava, Kotlin, ASM, Protobuf et parents Maven), avant compilation. [Preuve](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46854889784/job/143368782566). Révision précédente 68db1cb7 : Android 3/3 vert; aucun code Android ni version Gradle/AGP modifié entre ces SHA. Hypothèse prioritaire : incident dépôt/cache/runner; pas de preuve de régression métier. Décision : examiner configuration et logs émulateur, puis relancer uniquement les jobs Android échoués sur le SHA de référence, sans downgrade, sans désactiver les tests ni contourner les dépôts officiels. Si récurrence, durcir la résolution/cache et qualifier les deux jobs natifs sur le même SHA. Ce relevé est antérieur à la correction, aucun résultat anticipé. Aucun PROD ni autre application.


## CHECKPOINT DE VÉRITÉ — 02/12/2026 — clôture CI à 11:07 WAT
Ce checkpoint prévaut sur les états chronologiques antérieurs, conservés comme historique. Candidat fonctionnel `bb045fb9357f21d97a866bf3853914a8abd2d9c1` : **48/48 jobs SUCCESS, 7/7 workflows, 497/497 assertions E2E, 0 rouge/jaune dans la CI terminée**. Aucun skip des tests dans ces runs. Ce commit documentaire seul ne requiert pas de nouvelle qualification du code; [skip ci] évite une boucle de relances et ne vaut pas validation d'un futur changement fonctionnel. La SHA qualifiée reste celle ci-dessus.

### Inventaire intégral des preuves CI
| Campagne | Job | Preuve | Résultat |
|---|---|---|---|
| B1 | LOT-03/18 — pipeline réel et idempotence E2E | [143374110756](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374110756) | SUCCESS |
| B1 | B1 LOT-03 Afrique | [143374111105](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111105) | SUCCESS |
| B1 | LOT-01/17 Auth réel et navigateur public | [143374111115](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111115) | SUCCESS |
| B1 | LOT-03/18 Edge — existing Deno contracts | [143374111160](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111160) | SUCCESS |
| B1 | B1 LOT-09 SMS | [143374111189](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111189) | SUCCESS |
| B1 | B1 LOT-08 Abonnements | [143374111215](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111215) | SUCCESS |
| B1 | B1 — matrice intégrée rôles, états, frontières et écrans | [143374111259](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111259) | SUCCESS |
| B1 | B1 fermeture — Remboursement API | [143374111283](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111283) | SUCCESS |
| B1 | LOT-08 — atomic refund on isolated PostgreSQL | [143374111363](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111363) | SUCCESS |
| B1 | B1 fermeture — Admin et appairage SMS | [143374111435](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111435) | SUCCESS |
| B1 | LOT-00 connexion publique JOBLY-E2E | [143374111438](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111438) | SUCCESS |
| B1 | B1 LOT-01 Identité | [143374111486](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111486) | SUCCESS |
| B1 | B1 LOT-18 Automatisations | [143374111503](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111503) | SUCCESS |
| B1 | B1 LOT-00 Socle | [143374111522](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111522) | SUCCESS |
| B1 | LOT-17 — token public positif, expiration, révocation (PostgreSQL) | [143374111523](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111523) | SUCCESS |
| B1 | B1 LOT-17 Vitrine UX | [143374111545](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111545) | SUCCESS |
| B1 | B1 fermeture — Automatisation et échecs | [143374111570](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111570) | SUCCESS |
| B1 | B1 fermeture — PDF public | [143374111755](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111755) | SUCCESS |
| B1 | B1 LOT-15 Offline PWA Android | [143374111887](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533/job/143374111887) | SUCCESS |
| B2–B4 | B4 — technique | [143372492630](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372492630) | SUCCESS |
| B2–B4 | B2 — applicative E2E API et Chromium | [143372493021](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493021) | SUCCESS |
| B2–B4 | B4 — applicative E2E API et Chromium | [143372493082](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493082) | SUCCESS |
| B2–B4 | B3 — métier Career OS | [143372493218](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493218) | SUCCESS |
| B2–B4 | B3 — métier JIA 360 | [143372493236](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493236) | SUCCESS |
| B2–B4 | B4 — métier Events | [143372493275](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493275) | SUCCESS |
| B2–B4 | B3 — applicative E2E API et Chromium | [143372493293](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493293) | SUCCESS |
| B2–B4 | B3 — technique | [143372493306](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493306) | SUCCESS |
| B2–B4 | B2 — technique | [143372493324](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493324) | SUCCESS |
| B2–B4 | B2 — métier CV et candidature | [143372493336](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493336) | SUCCESS |
| B2–B4 | B3 — métier écosystème, partenaires et admin | [143372493340](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493340) | SUCCESS |
| B2–B4 | B2 — métier recrutement, droits et Gmail | [143372493403](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493403) | SUCCESS |
| B2–B4 | B4 — métier Mobility | [143372493478](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723/job/143372493478) | SUCCESS |
| B5 | B5 — préflight schéma E2E réel en lecture seule | [143372491346](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496/job/143372491346) | SUCCESS |
| B5 | B5 — sécurité des médias et propriété Gmail | [143372491755](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496/job/143372491755) | SUCCESS |
| B5 | B5 — correctif propriété Gmail PostgreSQL isolé | [143372492019](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496/job/143372492019) | SUCCESS |
| B5 | B5 — Pass Mobility et preuve financière PostgreSQL isolé | [143372492075](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496/job/143372492075) | SUCCESS |
| B5 | B5 — dépendances de production | [143372492114](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496/job/143372492114) | SUCCESS |
| B5 | B5 — paiements et confidentialité SMS | [143372492184](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496/job/143372492184) | SUCCESS |
| B5 | B5 — exploitation et résilience | [143372492238](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496/job/143372492238) | SUCCESS |
| B5 | B5 — parcours métier et sécurité | [143372492247](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496/job/143372492247) | SUCCESS |
| Android | android-debug-build | [143372492104](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973622/job/143372492104) | SUCCESS |
| Android | privacy-tests | [143372492762](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973622/job/143372492762) | SUCCESS |
| Android | android-emulator-smoke | [143372492769](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973622/job/143372492769) | SUCCESS |
| Build et migrations | J’IA conversation migration — isolated PostgreSQL | [143372493187](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973821/job/143372493187) | SUCCESS |
| Build et migrations | Typecheck and production build | [143372493539](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973821/job/143372493539) | SUCCESS |
| Build et migrations | Admin 360 & Intelligence 360 — isolated PostgreSQL migrations | [143372493907](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973821/job/143372493907) | SUCCESS |
| Security Core | security-core-migration | [143372491603](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973651/job/143372491603) | SUCCESS |
| Afrique | registry | [143372490615](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973625/job/143372490615) | SUCCESS |

### Assertions et preuves complémentaires
- B1 383/383, B2 36/36, B3 43/43, B4 35/35 ; 0 échec et cleanupVerified=true dans chaque rapport. Total 497/497. B234 indique explicitement un périmètre borné API/navigateur anonyme, pas tous les workflows positifs.
- B5 Mobility : job 143372492075 contient MOBILITY_PASS_SQL_OK, MOBILITY_SETTLEMENT_SQL_OK, MOBILITY_REPAYMENT_SQL_OK. Quatre migrations E2E versionnées 20261202073357, 20261202074225, 20261202084918, 20261202085235 (aucune PROD). Préflight réel lecture seule 143372491346 SUCCESS. Gmail SQL 143372492019 SUCCESS. Dépendances job 143372492114 : 4 moderate, 0 high/critical signalées, seuil high réussi; pas de zéro vulnérabilité revendiqué. Le candidat zéro modérée n'est pas intégré au lockfile actif selon cette preuve.
- Android : ancien échec 143368782566 puis [tentative 2](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46854889784) 3/3 SUCCESS (APK 143372755131, confidentialité 143372757429, émulateur 143372758926); nouvelle révision 3/3. Incident de résolution de dépendances levé, cause infrastructure probable, pas de changement de version. Aucun appareil physique ni AAB signé certifié.

### Confrontation directe E2E / PROD (lecture seule, 02/12/2026)
| Contrôle | JOBLY-E2E | JOBLY-PROD |
|---|---|---|
| AdminIdentity, AdminWorkspace, AdminManagedAccount, AdminSupportTicket, AdminCommunityReport | 5/5 présentes | 0/5 |
| JiaConversation, JiaConversationMessage | 2/2 présentes | 0/2 |
| MobilityPass, MobilityPassUse | 2/2 présentes | 0/2 |
| MobilityRepaymentPlan | présente | présente |
| Application.sourceRecruiterUserId, Event.mediaStoragePath | 2/2 présentes | 0/2 |
| mobility_consume_pass, mobility_issue_pass, mobility_pass_ready, mobility_prepare_repayment_plan, mobility_record_repayment, mobility_validate_subsidy, mobility_verify_repayment | 7/7 présentes | 0/7 |
| jobly-events | privé | public |
| talent-cvs, recruitment-listings, mobility-documents, jobly-payment-proofs | 4 privés | 4 privés |
Les trois RPC allocation/décaissement historiques existent dans les deux environnements; présence ne prouve pas définition identique. Aucune migration ni mutation de données en PROD lors de cet audit. Les points 27/28/33 et 18/19 sont donc partiellement prouvés, pas des travaux à recommencer à zéro. Le rapprochement exhaustif migrations/rollback et refund RPC reste distinct.

### État de mise en production vérifié
Main `54c5e15622620066dc3a2a7fed39a66c56e6bde8` ; candidat distinct, non intégré dans main lors de la vérification. Vercel projet jobly-c0.6.5.1, dernier record production retourné READY, commit `979f2ccfec9258bc30989af18433cf6adb1b4698`, [inspecteur](https://vercel.com/portfolio-5555/jobly-c0.6.5.1/AU2cjcZ2TvLwZzDAheTChqwTWfis). Recherche par SHA candidat : 0 déploiement retourné. Le site historique existe, mais ni la promotion du candidat ni la correspondance du domaine live avec ce candidat ne sont prouvées. Workflow production manuel sur main et deploy=true; aucun lancement ici. Le workflow production utilise pnpm 9 alors que CI utilise 10.28.0 : alignement à vérifier avant release, pas de panne démontrée. Pas de merge, promotion, migration PROD, ni transaction financière réelle.

### Réserves actives consolidées (le registre de 100 points est un inventaire, pas 100 anomalies)
1. Qualification fonctionnelle positive : B1/B234 prouvent les matrices existantes, SQL et garde-fous; restent la chaîne Mobility multi-acteurs positive, concurrence entre sessions, atomicité de la transition prestataire/audit, Gmail OAuth positif et autres parcours positifs explicitement listés mais non prouvés. Dates contractuelles/retention réelles non inventées. Aucune nouvelle fonctionnalité.
2. Sécurité et schéma : écarts PROD confirmés ci-dessus, quatre modérées actives, rapprochement des migrations et droits complets, stratégie média historique et preuve backup/restauration/rollback. Les garde-fous SQL/E2E déjà verts ne sont pas remis en rouge.
3. Raccordement et exploitation : vérifier services externes réels, configuration et secrets sans les exposer, cron et monitoring/alertes/charge, support et textes légaux; les contrôles de contrats CI ne sont pas des mesures de production. Appareil physique, signature AAB et distribution non prouvés. Extension seulement si retenue au CDC.
4. Release : figer le SHA, intégrer main après revue, préparer migrations avec sauvegarde/rollback et build hébergé, smoke du candidat, valider raccordements; GO LIVE/promotion et contrôle post-bascule sur autorisation explicite. Ne pas ouvrir la production sur la seule base du 48/48. Le registre Q/X reste ouvert pour les preuves manquantes, pas synonyme de rouge CI.
