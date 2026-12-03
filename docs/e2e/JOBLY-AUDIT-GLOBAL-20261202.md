# CHECKPOINT CTO — Migration JOBLY-E2E → JOBLY-PROD appliquée (03/12/2026)

**Migration SQL PROD exécutée et vérifiée.** Mandat utilisateur explicite « execute la migration », sans dépense, après avertissement préalable sur l'absence de sauvegarde complète. Décision CTO : lot transactionnel limité, sans réécriture de données historiques et point de récupération privé ciblé. Ce choix ne constitue pas une sauvegarde externe complète et ne lève pas cette réserve générale de livraison.

- Cible JOBLY-PROD mpoyaegtwtmhookdzqdy ; source JOBLY-E2E ofqqrryamslxoqkklraw, utilisée en lecture seule. Référence code ea096675 et plan b6782ce9. Aucun import de données E2E.
- Préconditions stables, zéro paiement, abonnement, dossier Mobility, allocation, transaction, média Event ou candidature Gmail à réattribuer. Hashes des 3 RPC remplacés conformes à l'état préalable. Lock timeout 1.5 s, statement timeout 30 s.
- Rehearsal transactionnel renforcé JOBLY_PROD_GUARDED_REHEARSAL_OK puis rollback indépendant confirmé (schéma récupération, AdminIdentity, RPC refund absents). Application permanente réussie : migration Supabase **20261203003614_jobly_prod_e2e_reconciliation_guarded**.
- SQL exact enregistré par Supabase dans supabase_migrations.schema_migrations (1 entrée statements, 74395 caractères). Les fichiers source demeurent ceux du plan ordonné ; le lot inclut les gardes et contrôles atomiques. Extraction de l'archive SQL vers GitHub non aboutie ; historique Supabase reste la référence du lot exact. Ne pas rejouer la migration ni les historiques en masse.
- Postcheck indépendant : 16/16 nouvelles tables avec RLS active et accès SELECT service_role uniquement, 2/2 colonnes et 2/2 index, 5/5 buckets privés, 14/14 RPC comparés identiques à E2E (dont 13 créés/remplacés/contrôlés dans lot, et 1 préexistant inchangé). Aucun EXECUTE anon/authenticated, service_role autorisé. Finalizer SMS, remboursement, Analytics et Mobility conformes aux empreintes E2E.
- PROD : 9 User, 10 auth.users, 5 Application, 7 Storage objects, 0 Payment, 0 Subscription, 0 MobilityRequest ; cardinalités préservées ; empreinte des cinq candidatures hors nouvelle colonne identique. Aucun paiement réel, aucune suppression de données, aucun compte test importé. JOBLY_PROD_RPC_NEGATIVE_SMOKE_OK sous service_role, rollback, aucune écriture métier.
- Schéma privé jobly_release_recovery_20261203 : 4 définitions RPC originales, propriétaire, ACL, empreintes, inventaire et état initial bucket. RLS active sur les 2 tables, schéma inaccessible à anon, authenticated et service_role. Ne pas exposer ni supprimer automatiquement. Point de récupération ciblé interne ; pas de copie complète Auth, fichiers Storage ou données de production, ni preuve de restauration complète externe. Après utilisation réelle des nouvelles structures, ne pas supprimer les tables ni rouvrir le bucket en rollback automatique.
- Advisor sécurité PROD : 0 ERROR, 2 WARN préexistants (extension pg_net public, leaked password protection désactivée), 1 INFO.
- Aucun coût supplémentaire, aucun changement de forfait. Pas de merge main, pas de déploiement Vercel, pas de modification autre application. La qualification applicative hébergée et la sauvegarde externe complète restent ouvertes ; le verrou de livraison du code demeure distinct. Le périmètre de réconciliation SQL ci-dessus est VERT, pas la certification intégrale de production.


---

# JOBLY — RÉAUDIT GLOBAL CONTRADICTOIRE — 02/12/2026

**Verdict :** 7/7 workflows, 48/48 jobs, 497/497 assertions E2E, zéro échec, cleanup confirmé sur bb045fb9357f21d97a866bf3853914a8abd2d9c1. Le diff du commit documentaire 5da876be ne contient que Statut.md et B5. B1–B5, Mobility, Events et Android restent VERT dans le périmètre exécuté. Aucun acquis rouvert sans preuve contraire.

## Correction de méthode
L'audit précédent mélangeait état des recettes, couverture, risque statique, environnement cible et livraison. Le [catalogue maître historique](https://github.com/kenzimayaka-glitch/Jobly/blob/371d547a36e5e4954e386cb59222043c8c2a0b0b/docs/e2e/MASTER-RECETTES-FONCTIONNELLES.md) est retrouvé à la révision référencée (absent du HEAD). LOT10 exige parcours Talent/Recruteur/Institution/Partner/Admin, financement simulé, retry, double allocation; LOT11 création, publication, médias, paiement simulé. Aucune opération financière réelle E2E. Ces scénarios préexistent; une absence de preuve dans les rapports consultés n'est pas une preuve de panne, ni nécessairement une recette jamais exécutée. Les 100 entrées ne sont pas un dénominateur de recettes.

| Périmètre | Preuve | État acquis |
|---|---|---|
| B1 | [19/19](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533), 383/383, multisession B401/A200 et cleanup PASS | VERT |
| B2 | [4/4](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723), 36/36 | VERT |
| B3 | [5/5](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723), 43/43, persistance/rejeu/isolation JIA réels | VERT |
| B4 | [4/4](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723), 35/35, Mobility et Events | VERT |
| B5 | [8/8](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496), SQL Pass/Settlement/Repayment OK et préflight E2E | VERT |
| Android | [3/3](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973622), [tentative 2](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46854889784) 3/3 | VERT |
| Transversal | [Build](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973821), [Security](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973651), [Afrique](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973625) | VERT |

## Constats actionnables distincts
- D1 : [audit actif](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496/job/143372492114) quatre modérées (Next 15.5.28 trois, uuid transitive une), zéro high/critical. [Candidat déjà qualifié](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46835763298/job/143303689958) AUDIT_BASELINE 4 / AUDIT_CANDIDATE 0, build, tests, roundtrip XLSX. Empreintes package.json 9d89eb9e083225a3ffe7ee7e88ac8d1c35a63fc6009e61d7722a3c5ce657115a et pnpm-lock.yaml ae709cd5e8e640354ece0bf8e1dbdbb264bff3f6c6b2f8c3590d5d50c3ac91. Next actif reste 15.5.28. Réutiliser artefact exact, vérifier empreintes, intégrer atomiquement, requalifier; ne pas refaire résolution.
- D2 : risque statique non reproduit dans PATCH app/api/mobility/partner/assignments/route.ts : lecture statut, UPDATE sans prédicat statut courant, INSERT audit séparé. Concurrence/panne audit pourrait laisser incohérence. Traiter dans complément LOT10 si nécessaire, sans déclasser Mobility. Anciennes subscriptions orphelines E2E documentées dans B1-FINAL-CLOSURE, pas de preuve de résidu de la campagne actuelle; aucune suppression indistincte.
- L1 : écarts PROD observés directement au précédent relevé du 02/12 : neuf tables, deux colonnes, sept RPC Mobility, bucket Events; main et déploiement distincts. Réconciliation/livraison, non échec développement. Préparer sauvegarde/migrations/rollback et livraison autorisée. Aucune mutation PROD.

## Compléments de preuve préexistants
C1 : LOT10/LOT11 parcours positifs simulés, concurrence financière, audit; B4 et SQL B5 restent verts. C2 : LOT02/04/05/06/07/12/13/14/16, rapprochement des preuves positives CV, ATS, candidature, Gmail, Career, JIA, écosystème, Admin et notifications. C3 : LOT00/01/03/08/09/15/17/18, B1 vert; rapprochement des preuves isolées et reprise. Ne lancer que les écarts au catalogue après recherche des preuves déjà disponibles. Matériel et fournisseurs selon périmètre applicable. Aucune certification exhaustive des 19 lots déduite de la matrice 497.

## Registre des 100 points reclassé par nature
V = acquis dans périmètre prouvé; Q+ = preuves existantes et/ou complément catalogue à rapprocher, jamais jaune CI; D = vérification/configuration/documentation; D! = anomalie dépendances démontrée; L = livraison; E = matériel/conditionnel. Points 18/19 V, complément LOT10 séparé. Les anciens codes Q/P/X restent historiques. Ne pas calculer de pourcentage de progression sur ce registre.

| N° | Point | Classe | Preuve / action |
|---|---|---|---|
| 01 | Admin positif | Q+ | B1/B5 : preuves existantes à conserver; rapprocher scénario positif du catalogue. |
| 02 | SMS rapprochement | Q+ | B1/B5 : preuves existantes à conserver; rapprocher scénario positif du catalogue. |
| 03 | Abonnements cycle | Q+ | B1/B5 : preuves existantes à conserver; rapprocher scénario positif du catalogue. |
| 04 | CV import | Q+ | B2 : métier/contrats/runtime borné acquis; rapprocher preuve positive du catalogue. |
| 05 | CV export partage | Q+ | B2 : métier/contrats/runtime borné acquis; rapprocher preuve positive du catalogue. |
| 06 | Candidature simple externe | Q+ | B2 : métier/contrats/runtime borné acquis; rapprocher preuve positive du catalogue. |
| 07 | Batch quota concurrence | Q+ | B2 : métier/contrats/runtime borné acquis; rapprocher preuve positive du catalogue. |
| 08 | Offre recruteur publication | Q+ | B2 : métier/contrats/runtime borné acquis; rapprocher preuve positive du catalogue. |
| 09 | ATS cross-role | Q+ | B2 : métier/contrats/runtime borné acquis; rapprocher preuve positive du catalogue. |
| 10 | Gmail OAuth import | Q+ | B2 : métier/contrats/runtime borné acquis; rapprocher preuve positive du catalogue. |
| 11 | Gmail propriété | Q+ | Gmail SQL et colonne E2E verts; OAuth positif distinct. |
| 12 | Top Talent WhatsApp | Q+ | B2 : métier/contrats/runtime borné acquis; rapprocher preuve positive du catalogue. |
| 13 | Career Journey | Q+ | B3/B4/B5 : preuves du périmètre existant acquises; rapprocher complément du catalogue. |
| 14 | JIA actions | Q+ | JIA B3 persistance/retry/isolation verts; autres actions distinctes. |
| 15 | Community modération | Q+ | B3/B4/B5 : preuves du périmètre existant acquises; rapprocher complément du catalogue. |
| 16 | Bons Plans Campus | Q+ | B3/B4/B5 : preuves du périmètre existant acquises; rapprocher complément du catalogue. |
| 17 | Partenaire KYC commissions | Q+ | B3/B4/B5 : preuves du périmètre existant acquises; rapprocher complément du catalogue. |
| 18 | Mobility instruction allocation | V | B4 métier/technique/API-Chromium + allocation B5 SQL. Complément LOT10 séparé. |
| 19 | Mobility pass garanties remboursement | V | Pass/Settlement/Repayment SQL et migrations E2E, B4 verts. Complément LOT10 séparé. |
| 20 | Events création paiement | Q+ | Events B4 vert; LOT11 positif simulé distinct. |
| 21 | Events médias | Q+ | Contrats B5 médias verts; PROD L33. |
| 22 | Notifications | Q+ | B2 : métier/contrats/runtime borné acquis; rapprocher preuve positive du catalogue. |
| 23 | Listings PDF Excel QR | Q+ | B2 : métier/contrats/runtime borné acquis; rapprocher preuve positive du catalogue. |
| 24 | Automatisations reprise | Q+ | Pipeline/reprise avec doubles verts; reprise persistante distincte. |
| 25 | Diff schémas | L | Écarts E2E/PROD mesurés; inventaire exhaustif avant migration. |
| 26 | Historique migrations | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 27 | Admin migrations | L | 5 tables Admin E2E, absentes PROD. |
| 28 | JIA migrations | L | 2 tables JIA E2E, absentes PROD. |
| 29 | Refund RPC | L | Refund SQL/handler verts; nom RPC exact et raccordement à confirmer. |
| 30 | Finalizer SMS | Q+ | B1/B5 : preuves existantes à conserver; rapprocher scénario positif du catalogue. |
| 31 | Intégrité | Q+ | Cleanup courant vert; anciens orphelins B1 à ne pas supprimer indistinctement. |
| 32 | RLS RPC | Q+ | Security Core/RPC Mobility verts; audit droits cible distinct. |
| 33 | Buckets | L | Events public PROD/privé E2E; inventaire média avant migration. |
| 34 | Backup | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 35 | Restauration | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 36 | Rollback | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 37 | Accès anonymes | V | Refus anonymes des matrices existantes. |
| 38 | Isolation rôles | V | Isolation B1 et JIA B3. |
| 39 | Root | Q+ | B1/B5 : preuves existantes à conserver; rapprocher scénario positif du catalogue. |
| 40 | Secrets | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 41 | Rate limits | Q+ | B1/B5 : preuves existantes à conserver; rapprocher scénario positif du catalogue. |
| 42 | Dépendances | D! | 4 modérées actives; candidat zéro déjà qualifié, non publié. |
| 43 | Logs | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 44 | Uploads | Q+ | B3/B4/B5 : preuves du périmètre existant acquises; rapprocher complément du catalogue. |
| 45 | Confidentialité médias | Q+ | B3/B4/B5 : preuves du périmètre existant acquises; rapprocher complément du catalogue. |
| 46 | Concurrence finance | Q+ | Verrous et SQL finance verts; concurrence multi-session financière distincte. |
| 47 | Raccordement PROD | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 48 | Profil production | L | Configuration pnpm 9 production vs 10.28.0 CI à rapprocher. |
| 49 | Gemini | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 50 | OAuth | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 51 | Gmail | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 52 | Resend | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 53 | Redis | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 54 | Marchands | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 55 | Edge | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 56 | Cron | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 57 | Domaine TLS | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 58 | Forfaits | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 59 | Build Android debug | V | APK debug deux révisions. |
| 60 | Émulateur Android | V | Émulateur deux révisions. |
| 61 | Matériel | E | Contrôle matériel/diffusion ou conditionnel, séparé du vert CI. |
| 62 | Installation mise à jour | E | Contrôle matériel/diffusion ou conditionnel, séparé du vert CI. |
| 63 | SMS permissions | Q+ | Confidentialité et bridge verts, matériel distinct. |
| 64 | WebView | V | Bridge et instrumentation CI. |
| 65 | Offline | Q+ | Offline Chromium et contrats verts; parcours PWA complet distinct. |
| 66 | Révocation | V | Révocation multisession B1 B401/A200, serveur et nettoyage. |
| 67 | Signature AAB | E | Contrôle matériel/diffusion ou conditionnel, séparé du vert CI. |
| 68 | Extension Chrome si retenue | E | Contrôle matériel/diffusion ou conditionnel, séparé du vert CI. |
| 69 | Latence | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 70 | Faible réseau | Q+ | Réseau coupé/rétabli B1 vert; terrain distinct. |
| 71 | Coûts IA | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 72 | Stockage volumes | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 73 | Charge | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 74 | Monitoring | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 75 | Alertes | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 76 | Automatisations | Q+ | B1/B5 : preuves existantes à conserver; rapprocher scénario positif du catalogue. |
| 77 | Reprise | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 78 | Support | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 79 | Tarifs | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 80 | Entitlements | V | Entitlements B1–B5 testés. |
| 81 | Admin identité | Q+ | B1/B5 : preuves existantes à conserver; rapprocher scénario positif du catalogue. |
| 82 | CGU | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 83 | Confidentialité | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 84 | Contact support | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 85 | Offres fraîcheur | V | Fraîcheur et registre Afrique. |
| 86 | Données démo | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 87 | Contestations | D | Vérifier configuration, document ou preuve de cible; aucune panne déduite. |
| 88 | FR/EN | V | FR/EN matrice B1. |
| 89 | Freeze SHA | V | SHA fonctionnel référencé, pas verrou Git. |
| 90 | Intégration main | L | main différent du candidat. |
| 91 | Requalification | V | 48/48 et 497/497 sur candidat. |
| 92 | Autorisations release | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 93 | Déploiement sans bascule | L | Aucun déploiement retourné pour le SHA qualifié. |
| 94 | Smoke hébergé | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 95 | Raccordements PROD | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 96 | Smoke production autorisé | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 97 | GO LIVE | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 98 | Promotion | L | Opération/précondition de livraison; preuve cible à obtenir, pas un échec CI. |
| 99 | Contrôle après bascule | L | Non applicable avant bascule. |
| 100 | Continuité | V | Continuité qualification consolidée; post-bascule L99. |

## Décision
Intégrer le candidat dépendances déjà prouvé; rapprocher preuves et catalogue; traiter en bulk les écarts démontrés uniquement; réconcilier production et préparer release autorisée. Aucun run, modification métier ou déploiement dans ce réaudit. Risque statique non reproduit, absence de preuve non assimilée à panne. Audit documentaire et technique ciblé, pas certification exhaustive de tous les chemins du code.


## Vérification groupée des 27 points — 02/12/2026
Contrôle direct lecture seule : GitHub, JOBLY-E2E, JOBLY-PROD, Vercel. Candidat fonctionnel bb045fb9 inchangé; 48/48 jobs et 497/497 historiques maintenus, aucune nouvelle recette lancée. Les catégories ci-dessous ne sont pas un nouveau dénominateur CI.

| Point | Conclusion vérifiée |
|---|---|
| 01 Dépendances | Candidat zéro vulnérabilité qualifié, artefact 15582211583 non expiré, non intégré au lockfile actif. |
| 02 Affectation prestataire | PATCH lecture puis UPDATE sans statut courant, INSERT audit distinct, réponse 500 explicite si audit échoue après changement; défaut structurel de transaction démontré, incident runtime non reproduit. Mobility reste vert dans périmètre validé. |
| 03 Admin | 5 tables présentes E2E / absentes PROD. |
| 04 JIA | 2 tables présentes E2E / absentes PROD. |
| 05 Mobility | 2 tables et 7 RPC nouveaux présents E2E / absents PROD. |
| 06 Gmail | Application.sourceRecruiterUserId présente E2E / absente PROD. |
| 07 Events | Event.mediaStoragePath absente PROD; bucket jobly-events public PROD, privé E2E; 0 objet dans chacun. Ne pas modifier sans plan migration. |
| 08 Historique migrations | 63 fichiers Supabase dépôt. E2E 56 entrées historiques, 4 versions exactes + 1 concordance de nom; PROD 141 entrées, 24 versions exactes + 19 concordances de nom. Les 58/20 non rapprochées par ces critères ne prouvent pas autant de migrations manquantes (snapshot, renommages, versions différentes). Comparer objets et contenu, pas rejouer en masse. RPC exact jobly_record_refund utilisé par route remboursement, absent de la liste RPC des deux bases; SQL isolé vert, raccordement absent. |
| 09 Sauvegarde/restauration | Aucune preuve de backup complet/restauration de cible obtenue; backups historiques de données partielles ne valent pas sauvegarde complète. |
| 10 Rollback | Tests SQL isolés existants; rollback release cible non certifié. |
| 11 Preuves historiques | 7 workflows actuels SUCCESS sur bb045fb9, candidat dépendances historique retrouvé; rapprochement exhaustif scénario par scénario du catalogue reste ouvert. |
| 12 Gemini | GEMINI_API_KEY déclarée production/preview/dev; appel fournisseur non testé. |
| 13 Gmail/OAuth | GOOGLE_CLIENT_ID/SECRET et SUPABASE_SERVICE_ROLE_KEY déclarées; code Gmail les consomme. Validité OAuth non testée. |
| 14 Resend | RESEND_API_KEY déclarée; aucun envoi. |
| 15 Redis | UPSTASH_REDIS_REST_URL/TOKEN déclarées; aucune preuve opérationnelle nouvelle. |
| 16 Marchands | PaymentSmsProviderConfig vide dans les deux environnements; aucun compte marchand actif configuré par ce mécanisme. Pas de paiement réel. |
| 17 Edge/cron | PROD 8 Edge ACTIVE, E2E uniquement e2e-fixture-provision ACTIVE. pg_cron PROD job actif, 299 succès, dernier 02/12 06:15 UTC; vercel.json 6 crons; CRON_SECRET absent inventaire Vercel, routes JIA/analytics le requièrent. Ne pas assimiler cron Supabase à preuve Vercel. |
| 18 Monitoring/charge | Advisors sécurité chaque environnement 0 ERROR, 2 WARN (extension pg_net dans public, leaked-password protection désactivée) + 1 INFO. Charge et alertes cible non certifiées. |
| 19 Juridique/support | CGU et confidentialité présentes, textes indiquent explicitement identité juridique, coordonnées, droit applicable et conservation à compléter avant exploitation commerciale. Support UI/API existants; redirect /login?next=/support sans page /login générique dans arbre, risque navigation anonyme non reproduit. |
| 20 Android matériel | APK debug artefact 15591930855 non expiré, émulateur vert; téléphone réel non certifié. |
| 21 AAB | Aucune configuration signing/keystore trouvée dans app/build.gradle.kts; signature/distribution release non certifiée. |
| 22 main | 54c5e156 distinct du candidat. |
| 23 Vercel | Aucun déploiement du candidat bb045fb9 retourné; dernier record PROD READY 979f2ccf. |
| 24 Hébergé | Domaine jobly-c0651.vercel.app vérifié, smoke candidat non prouvé. |
| 25 Bascule | Non réalisée pour candidat. |
| 26 Post-déploiement | Non applicable avant bascule. |
| 27 Continuité | Qualification et ce relevé documentés; clôture post-bascule distincte. |

Priorités : publication exacte candidat dépendances; réconciliation schéma/Refund et sécurité média; configurations marchands/cron et juridique; preuve sauvegarde/rollback; contrôle ciblé transaction prestataire et rapprochement des preuves catalogue, puis livraison autorisée. Aucun secret lu en clair, aucune mutation PROD, aucun transfert réel, aucune autre application. Aucun nouveau run ni modification métier.


## RPC / sauvegarde / restauration — 02/12/2026
- JOBLY-E2E et PROD ACTIVE_HEALTHY; organisation Jobly plan free, PostgreSQL 17. Pas de preuve de sauvegarde gérée ou PITR disponible. Documentation Supabase : https://supabase.com/docs/guides/platform/backups ; Free nécessite exports logiques réguliers hors site; fichiers Storage non inclus dans backup DB. Aucun changement de plan ni coût.
- RPC jobly_record_refund(text) : absent initialement dans les deux bases; schémas Payment/Subscription compatibles, service_role SELECT/UPDATE. Script de recette existant réexécuté dans schéma isolé E2E (REFUND_FIXTURE_ATOMIC_OK), dry-run DDL et appel négatif sur schéma réel sous service_role (REFUND_REAL_SCHEMA_DRY_RUN_OK), rollback. Migration additive appliquée uniquement E2E 20261202105245_b1_atomic_refund_verified (copie exacte de la migration repo 20261201184500, version distante conservée; ne pas rejouer aveuglément les deux lors de rapprochement), RPC présent SECURITY INVOKER, anon/authenticated false, service_role true. Advisors 0 ERROR, 2 WARN et 1 INFO existants. Aucun transfert réel, aucune mutation PROD. La route avec rôle ADMIN/FINANCE déjà qualifiée via doubles; positif sur données réelles non revendiqué.
- Sauvegarde logique ciblée et restauration de données synthétiques dans deux schémas temporaires JOBLY-E2E : snapshot JSONB, suppression source synthétique, restauration dans schéma séparé, égalité intégrale des lignes, FK recréée, droits RPC, remboursement sur copie, contrôle cleanup des deux schémas : REFUND_LOGICAL_RESTORE_FIXTURE_OK. Ce n'est ni pg_dump complet ni sauvegarde durable du projet.
- Complément reproductible dans job B1 refund existant : pg_dump format custom, SHA256, restauration pg_restore dans seconde base jetable, comparaison des deux tables, ACL/RPC/rejeu, indépendance source, destruction copie et archive. Aucun accès réseau à une DB distante dans ce script, aucune donnée réelle, aucun export d'archive dans les artefacts. Résultat CI à contrôler, aucun PASS anticipé.
- Sauvegarde complète et restauration de JOBLY-PROD toujours non certifiées : connecteur ne fournit pas de liste/ téléchargement de backups DB ni connexion pg_dump authentifiée; ne pas confondre restore_project (projet) avec restauration d'une sauvegarde. Procédure de livraison : export logique chiffré hors Git/CI, rôle/schéma/données et manifeste des migrations; copie Storage séparée et vérification hashes; secrets/config Auth/Edge/Cron à inventorier hors archive publique; restauration sur environnement isolé autorisé, contrôle droits, données, RPC et parcours, mesurer RPO/RTO; ne pas restaurer la production ni migrer PROD sans preuve et autorisation. Pas de données personnelles dans GitHub.


# JOBLY — Clôture coordonnée des chantiers A–D (02/12/2026)

## A — preuves de correction
- b51034eb : 7/7 workflows SUCCESS, RPC remboursement + pg_dump/pg_restore isolés acquis. RPC E2E installé 20261202105245.
- 47d09823 : manifeste/lockfile candidat exact récupéré et SHA256 vérifié; audit moderate renforcé. Sur ba492c1c : [audit production des dépendances](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46869013129/job/143418074113) : No known vulnerabilities found; [Mobility SQL](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46869013129/job/143418074136) : PASS_SQL_OK, SETTLEMENT_SQL_OK, REPAYMENT_SQL_OK, ASSIGNMENT_ATOMIC_OK. B5 8/8. RPC transition installé E2E 20261202111300. Aucun transfert.
- Cette passe ajoute le préflight E2E sur SupportTicketMessage, 6 tables Analytics, colonne Event et les deux RPC; appels négatifs sans mutation. Correction support anonyme : retour écran login canonique et retour /support après connexion. CI à confirmer.

## B — configuration et juridique
CRON_SECRET sensible PROD créé et vérifié lors de passe précédente. Gemini/Google/Resend/Redis déclarés, pas de faux test fournisseur. Comptes marchands 0 ligne dans PaymentSmsProviderConfig; aucune donnée réelle validée retrouvée, ne pas fabriquer. CGU/confidentialité existantes; identité légale, contact, droit applicable et rétention validés manquants. Pas de déclaration de conformité anticipée. Support route corrigée. Log Vercel 1h refusé par rétention Hobby; réponse 30min non structurée, pas de preuve charge/monitoring. Cron et fournisseurs à tester sur cible après configuration.

## C — réconciliation vérifiée en lecture seule
E2E possède les 16 tables absentes PROD : AdminIdentity, AdminWorkspace, AdminManagedAccount, AdminSupportTicket, AdminSupportTicketMessage, AdminCommunityReport; JiaConversation, JiaConversationMessage; JoblyAnalyticsDailySnapshot, JoblyAnalyticsEvent, JoblyAnalyticsGoal, JoblyAnalyticsReport, JoblyAnalyticsDecision, JoblyAnalyticsAlert; MobilityPass, MobilityPassUse. PROD dispose de User, PaymentSmsProviderConfig, MobilityRepaymentPlan. Colonnes Event.mediaStoragePath / Application.sourceRecruiterUserId absentes PROD, présentes E2E. 0 objet dans jobly-events sur les deux. PROD manque aussi jobly_analytics_refresh_created_history, jobly_record_refund et 8 RPC Mobility (7 précédents + transition). La présence des 3 RPC Mobility historiques ne prouve pas que leur définition est actualisée. Aucun DDL PROD.
Ordre proposé après preuve backup/restore : Admin workspace puis managed accounts puis support, conversations JIA, Analytics, Gmail ownership, Event media (reproduire colonne text nullable + index unique partiel E2E, vérifier inventaire de liens existants avant rendre bucket privé), Mobility Pass puis settlement puis repayment puis assignment, refund (une seule des deux migrations identiques), rapprochement finalizer SMS par comparaison de définition. Ne pas rejouer les historiques en masse. Vérifier privilèges/RLS et définitions. Fichiers exacts listés dans le plan ci-dessous.
Sauvegarde complète PROD sur stockage privé/chiffré non réalisée; mécanisme isolé prouvé. Connecteur ne fournit pas export pg_dump authentifié / dépôt privé approuvé. Aucune archive réelle dans GitHub. Garde de livraison maintenue.

## D — release et blocage Preview
Preview générique hérite des variables PROD; seul e2e/recette possède des surcharges E2E validées, pas la branche fix. Tentative de créer des surcharges dédiées a été bloquée par les contrôles de sécurité; aucun déploiement lancé, pas de contournement. Configurer directement dans Vercel les variables Preview de la branche avec URL/clé publique/clé serveur/DB de JOBLY-E2E uniquement et vérifier avant build. Le workflow release aligne pnpm 10.28.0 et exige références backup/restauration et réconciliation/smoke; ces références sont un garde-fou documentaire, pas une validation automatique des preuves. Garder promotion manuelle sur main. Pas de merge, pas de PROD, pas de modification autre application.
