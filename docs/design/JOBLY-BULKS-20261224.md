# Jobly Android • Continuité QA du 24 décembre 2026

**Reprendre sur `qa/jobly-bulk3-native-application-20261221` à partir du [candidat 63f635d9](https://github.com/kenzimayaka-glitch/Jobly/commit/63f635d90f1379708dba254ee9949ee8b5a36554).** Les recettes s’exécutent à nouveau. La qualification commerciale et la migration Android native restent ouvertes. Ce bilan remplace les constats d’infrastructure du [point précédent](https://github.com/kenzimayaka-glitch/Jobly/blob/499fc7d6c07b96a70af7e5f7cddeea427bcf7f2e/docs/design/JOBLY-BULKS-20261224.md).

## Première correction à effectuer

Après la saisie du code de confirmation e-mail et l’appui sur « Confirmer », [NativeActivationFlowTest.kt, ligne 67](https://github.com/kenzimayaka-glitch/Jobly/blob/63f635d90f1379708dba254ee9949ee8b5a36554/apps/android/app/src/androidTest/java/com/jobly/android/NativeActivationFlowTest.kt#L67) attend pendant 15 secondes exactement un élément `activation-stage-done`. Le rapport XML de la campagne globale confirme l’expiration de ce délai. La cause reste à déterminer. Le test utilise une passerelle simulée. Il ne prouve aucune panne d’envoi d’e-mail réel.

Reproduire le test isolé, vérifier la prise en compte du code et du clic, la réponse de la passerelle, la transition d’état et le rendu final. Conserver les assertions « Compte activé », ordre des actions et nettoyage. Relancer ensuite les suites globale et Career sur le même candidat, contrôler les tests ignorés et archiver les rapports.

## Résultats non cumulables

| Campagne | Candidat | Résultat |
|---|---|---|
| [Android globale, Pixel 6, API 35](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51495466545) | 63f635d9 | Compilation réussie. 178 réussites, 1 échec d’activation, 0 ignoré. Retour prédictif réussi. Rapport android-qa-reports, artefact 17732680446. |
| [Career Journey](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51494149021) | bf57ba45 | 177/178, échec du même test d’activation. |
| [Candidature et suivi](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51494149029) | bf57ba45 | 10/10. Ce résultat ne couvre pas la nouvelle soumission directe de bout en bout. |
| Contrôles locaux précédents | Passe du 24 décembre | 16 tests serveur simulés et 2 contrôles statiques. |

GitHub Actions a exécuté les workflows. [Seul le workflow QA a été ajouté à main](https://github.com/kenzimayaka-glitch/Jobly/commit/b58583cfcabbeda6957080e2870a35aea313c5a3). Les corrections suivantes et les sources applicatives sont sur QA. Pour reproduire la dernière suite, choisir la branche QA avec le profil Pixel 6 et l’origine locale `https://jobly.test`. Les résultats Android ne prouvent pas une connexion à la base E2E.

## Supabase et recettes métier

JOBLY-E2E est active et répond en SQL. JOBLY-PROD reste active et inchangée. NAXA+ Pilote Invitations reste en pause pour libérer une place gratuite. Avant de le réactiver, vérifier la capacité disponible et la fin des essais Jobly.

La [migration QA](https://github.com/kenzimayaka-glitch/Jobly/blob/63f635d90f1379708dba254ee9949ee8b5a36554/supabase/JOBLY-E2E-ANDROID-OFFERS.sql) est installée sur JOBLY-E2E uniquement. Le [test transactionnel](https://github.com/kenzimayaka-glitch/Jobly/blob/63f635d90f1379708dba254ee9949ee8b5a36554/supabase/JOBLY-E2E-ANDROID-OFFERS-TEST.sql) a réussi sous le rôle serveur. Deux consultations consécutives ont donné une vue, un tiers n’a pas obtenu ce compteur et deux soumissions ont donné une candidature et une référence unique. Les rôles anon et authenticated n’ont pas de droit d’exécution direct sur les deux fonctions. Aucune vue ni aucun reçu de test conservé après annulation.

## Reste à faire par bulk

| Bulk | Acquis | Reste à faire |
|---|---|---|
| 01 | 117 chemins distincts rapprochés du prompt et du registre. | Maintenir les preuves par rôle, route et état au fil des corrections. |
| 02 | 33 routes partiellement natives, dont Mes offres recruteur. | Compléter les actions, écritures, accès et reprises. Supprimer les dépendances WebView restantes, y compris la session et les échanges de données. |
| 03 | 64 routes encore classées en repli Web. | Implémenter leurs parcours Kotlin et Compose. Conserver les droits et les données réelles. Qualifier aussi les 20 routes Compose déjà codées. |
| 04 | Vues d’offre et candidature en un clic codées sous options QA, contrôles SQL ciblés réussis. | Qualifier les 14 scénarios du cahier sur hôte isolé avec comptes Talent et recruteur. Vérifier affichage réel, déduplication, droits, CV privé, quotas, concurrence, coupure réseau, reçu et relecture dans Mes candidatures et l’ATS. Vérifier les canaux externes et J’IA. |
| 05 | Navigation à cinq onglets pour Talent, recruteur, partenaire et admin. Troisième onglet valorisé, portrait conservé. | Qualifier les rôles restreints, les 117 destinations, les états dégradés, les transitions, l’accessibilité, les langues et les thèmes selon le [prompt maître](https://github.com/kenzimayaka-glitch/Jobly/blob/63f635d90f1379708dba254ee9949ee8b5a36554/docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md) et ses 24 références vidéo. Revue intégrale non démontrée. |
| 06 | CI opérationnelle et base QA restaurée. | Résoudre l’activation, obtenir les suites vertes sur un candidat unique, terminer les recettes métier, le contre-audit et les essais physiques. Produire et vérifier l’APK signé après qualification. |

Vérifier les options `JOBLY_ANDROID_OFFER_QA` et `NEXT_PUBLIC_JOBLY_ANDROID_OFFER_QA` sur l’hôte isolé avant les essais. Le profil direct exige le canal JOBLY et l’adaptateur JOBLY_ATS_CV_ONLY. Aucune activation en production ni distribution commerciale dans cette passe.

## Liste de reprise par destination

Le [registre source](https://github.com/kenzimayaka-glitch/Jobly/blob/63f635d90f1379708dba254ee9949ee8b5a36554/docs/design/native-route-register-20261210.json) distingue 97 destinations à compléter ou migrer et 20 à qualifier. Les 97 ne sont pas toutes à reconstruire. Ces catégories décrivent le code et ne constituent pas un taux de validation commerciale.

### Partiellement natives (33)

- B2 (1) — `/`
- B4 (12) — `/applications/review/[id]`, `/candidatures`, `/career-gap`, `/career-gps`, `/career-journey`, `/dashboard`, `/ecosystem`, `/jobs/[id]`, `/jobs`, `/opportunity-radar`, `/readiness`, `/talent/cvs`
- B5 (1) — `/recruiter/jobs`
- B6 (19) — `/bons-plans/mobility`, `/bons-plans/mobility/partner/dashboard`, `/bons-plans/mobility/talent/request`, `/bons-plans/mobility/talent/status`, `/bons-plans`, `/campus`, `/communities/[id]`, `/communities`, `/events/[id]`, `/events/create`, `/events`, `/events/payment/[paymentId]`, `/institution/mobility`, `/institution`, `/partner/kyc`, `/partner/onboarding`, `/partner`, `/partner/payment`, `/partner/settings`

### Encore en repli Web (64)

- B2 (4) — `/auth/callback`, `/auth/reset-password`, `/join`, `/onboarding`
- B4 (25) — `/abonnement`, `/ai/application`, `/ai/companion`, `/ai/interview`, `/ai/learning`, `/candidatures/gmail`, `/career-brain`, `/career-os`, `/career/recruitment360/[applicationId]`, `/career/recruitment360/[applicationId]/review`, `/cv`, `/cv/share/[token]`, `/jia/android-assist`, `/jia/extension`, `/jia/share`, `/jobly-id`, `/market-intelligence`, `/notifications`, `/offline`, `/offre/[id]`, `/opportunities`, `/settings`, `/talent/cvs/original`, `/talent/profile`, `/talent/settings`
- B5 (14) — `/recruiter/applications360`, `/recruiter/ats`, `/recruiter/candidatures`, `/recruiter/discover/[token]`, `/recruiter/jobs/[id]`, `/recruiter/jobs/new`, `/recruiter/listings`, `/recruiter/mobility`, `/recruiter/onboarding`, `/recruiter`, `/recruiter/profile`, `/recruiter/settings`, `/recruiter/talents`, `/recruiter/talents/profile`
- B7 (21) — `/admin-setup`, `/admin/accounts/[id]`, `/admin/accounts`, `/admin/analytics`, `/admin/community`, `/admin/events/payments`, `/admin/finance`, `/admin/jia/chat`, `/admin/jia`, `/admin/jobs/reprocess`, `/admin/mobility`, `/admin`, `/admin/partners/create`, `/admin/payments/sms`, `/admin/promo-codes`, `/admin/support`, `/admin/workspaces/[code]`, `/admin/workspaces`, `/public/recruitment-listing/[token]`, `/shared/analytics/[token]`, `/support`

### Compose codées en attente de qualification (20)

- B2 (2) — `/auth/activation`, `/auth/recovery`
- B6 (14) — `/bons-plans/mobility/partner/demandes`, `/bons-plans/mobility/partner/dossiers`, `/bons-plans/mobility/partner/financements`, `/bons-plans/mobility/partner/logements`, `/bons-plans/mobility/partner/rapports`, `/bons-plans/mobility/partner/trajets`, `/bons-plans/mobility/partner/validations`, `/bons-plans/mobility/talent/pass`, `/bons-plans/mobility/talent/programs`, `/institution/login`, `/partner/login`, `/partner/profile`, `/partner/referral`, `/pass/[code]`
- B7 (4) — `/decouvrir-jobly`, `/download`, `/legal/privacy`, `/legal/terms`
