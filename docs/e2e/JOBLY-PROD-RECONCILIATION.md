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
