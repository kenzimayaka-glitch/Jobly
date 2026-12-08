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

# JOBLY — plan de réconciliation de production
**Exécuter uniquement après sauvegarde complète chiffrée, restauration isolée réussie et autorisation release.** Ne pas appliquer aveuglément le répertoire complet.

| Ordre | Fichier de référence |
|---|---|
| 1 | supabase/migrations/20261106101400_admin_360_workspaces.sql |
| 2 | supabase/migrations/20261106115000_admin_managed_accounts.sql |
| 3 | supabase/migrations/20261106123000_admin_support_community_operations.sql |
| 4 | packages/database/prisma/migrations/20261106080000_jia_canonical_conversations/migration.sql |
| 5 | supabase/migrations/20261106140000_jobly_intelligence_360.sql |
| 6 | supabase/migrations/20261202074225_b5_gmail_owner_verified.sql |
| 7 | Event.mediaStoragePath text NULL, index unique partiel Event_mediaStoragePath_key, bucket jobly-events privé; vérifier les références média existantes, valider plan SQL sur clone avant mutation |
| 8 | supabase/migrations/20261202073357_b5_mobility_pass_verified_funding.sql |
| 9 | supabase/migrations/20261202084918_b5_mobility_settlement_verified.sql |
| 10 | supabase/migrations/20261202085235_b5_mobility_repayment_verified.sql |
| 11 | supabase/migrations/20261202111300_b5_mobility_assignment_atomic_verified.sql |
| 12 | supabase/migrations/20261202105245_b1_atomic_refund_verified.sql (équivalent de 20261201184500, appliquer une seule fois) |
| 13 | Comparer définition finalize_payment avec supabase/migrations/20261201130000_b1_subscription_sms_finalizer.sql avant décider |

Ne pas effectuer de paiement réel, ni restaurer sur la source. Conserver preuve SHA/heure/volume et restauration dans espace privé. Préflight E2E existant vérifie tables, buckets, RPC; la validation PROD doit employer un contrôle en lecture seule distinct, sans fixture. Vérifier les politiques RLS et les versions exactes, les dépendances de chaque fichier et les données historiques avant application. Aucun statut PASS anticipé.


## Checkpoint CTO — intégration JOBLY-E2E → JOBLY-PROD (03/12/2026)

Mandat explicite de migration reçu. Source E2E ofqqrryamslxoqkklraw ; cible PROD mpoyaegtwtmhookdzqdy ACTIVE_HEALTHY. Code de référence ea09667549afd95b94ee5858dc04d033978a3110. Scope schéma/RPC uniquement, pas de transfert Auth, lignes de test, Storage, secrets, ou changement de design/déploiement.

### Preuves effectives
- Inventaire exact avant : PROD 9 User, 10 auth.users, 5 Application, 0 Payment, 0 Subscription, 0 Event, 0 MobilityRequest, 7 objets Storage (0 jobly-events) ; E2E 8 User, 20 auth.users, 3 Payment, 24 Subscription, 0 Application, 0 objet. Aucun transfert.
- Dry-run sur vrai schéma PROD : 12 fichiers SQL du plan (incluant finalizer) + correctif Event dérivé du schéma E2E; retrait uniquement des BEGIN/COMMIT externes des fichiers pour une transaction unique, SET LOCAL lock_timeout=1500ms, statement_timeout=20s, garde Event : zéro objet et zéro référence mediaUrl ; ajouter mediaStoragePath text nullable, index partiel unique Event_mediaStoragePath_key, bucket jobly-events privé. Les migrations source restent inchangées. Aucune DDL destructive. Backfill Gmail autoritaire uniquement, 0 ligne concernée.
- Contrôles transactionnels : 16 tables nouvelles RLS actives, SELECT anon/authenticated refusé, service_role autorisé ; 13 signatures RPC exécutables seulement serveur ; bucket privé ; cardinalités 9 User, 10 auth, 5 Application, 7 objets constantes. Preuve JOBLY_PROD_MIGRATION_DRY_RUN_OK.
- finalize_payment hash PROD initial 5d092361834b4eb8700e5a91c1cf0390 ; après migration temporaire 6d343d8daad4e476cd35063f4e5bb371 = hash E2E. Les anciens RPC mobility_approve_funding_allocation et mobility_verify_funding_disbursement diffèrent E2E/PROD et sont inclus dans settlement ; mobility_record_funding_disbursement identique. Aucun paiement réel, aucun appel métier financier en PROD.
- ROLLBACK explicite vérifié dans une requête indépendante : AdminIdentity absent, MobilityPass absent, jobly_record_refund absent, jobly-events revenu public, Application=5, auth.users=10, Storage=7. Pas de migration permanente ni d'entrée historique ajoutée à PROD.
- Cette preuve valide la compatibilité transactionnelle, la sécurité statique et la réversibilité avant commit, pas un backup complet ou un smoke applicatif post-déploiement.
### Garde non levée
Organisation Jobly forfait Free reconfirmée. Aucun outil connecté de liste/export backup PostgreSQL authentifié ni stockage chiffré externe validé ; aucun export de données personnelles vers Git/CI. Sauvegarde complète de la base et copie séparée des 7 fichiers Storage avec test de restauration isolée non certifiées. La garde du plan initial reste obligatoire. https://supabase.com/dashboard/project/mpoyaegtwtmhookdzqdy/database/backups ; https://supabase.com/docs/guides/platform/backups. Ne pas invoquer restore_project comme restauration d'une archive. Aucun changement de forfait ni dépense. Migration permanente bloquée par preuve de sauvegarde/restauration. Après preuve : réexécuter le lot atomique, réinventorier les données au moment du cutover (ne pas figer les nombres ci-dessus), comparer empreintes E2E/PROD, ACL/RLS et bucket, relever version effective et advisors. Aucun merge main ni déploiement final.

## Répétition combinée Identity V2 — 08/12/2026
Passe 3/3 exécutée. SHA technique 38551208 : 29/29 tests auth et simulation UI, cinq marqueurs Security Core, Build/Afrique verts ; B1/B234 pending, Android/B5 non déclenchés sur SHA final. Répétition PROD P0+V2 combinée PASS, marker JOBLY_PROD_COMBINED_REHEARSAL_OK, 3 alias, 184 policies, RPC service-only, rollback vérifié indépendamment (0 policies, 0 colonnes, ancien hash RPC, 9 User/10 Auth/5 Application/7 objets). E2E migration 20261208143925 confirmée. Vercel aucun déploiement SHA final, PROD ancien c5fd570a. 8/8 passes exécutées ; NO-GO commercial, backup/restauration intégrale, CI exacte, OTP et Institution natifs, preview isolée, APK final et réconciliation durable non prouvés. Dossier unique docs/e2e/JOBLY-IDENTITY-V2-FINAL-VERDICT.md. Ne pas créer de nouveaux chantiers ni modifier PROD sans gates.
