# Jobly Android • Continuité QA du 24 décembre 2026

Le candidat applicatif [1953e8e2](https://github.com/kenzimayaka-glitch/Jobly/commit/1953e8e2b5739534865366780e6ff74a1c83d307) prolonge 08040fb1 sur qa/jobly-bulk3-native-application-20261221. Aucun déploiement. Pas de signature ni de distribution. Ne pas assimiler ce candidat au dernier binaire testé.

| Bulk | Résultat contrôlé | Reste ouvert |
| --- | --- | --- |
| 01 | 117 chemins distincts communs au prompt, au registre et à la matrice B02. Empreintes des quatre sources TS et TSX réconciliées. | Rattacher des preuves fonctionnelles à chaque état et rôle. |
| 02 | Fiche offre Talent enrichie. | 33 routes partielles selon le registre actualisé, y compris la liste recruteur. |
| 03 | Liste recruteur avec recherche, filtres, compteurs séparés et détail Compose sous option QA. | 64 routes restent classées en repli. Création, modification et listes officielles conservent leurs destinations existantes. Le canal Android dépend toujours de la session WebView. |
| 04 | Adaptateur explicite JOBLY_ATS_CV_ONLY, CV PDF versionné, accord explicite, traitement transactionnel proposé, consultation dédupliquée par acteur et offre par tranche UTC de 30 minutes. | SQL non exécuté. Vérifier schéma, autorisations, quota, rétention des PDF, droits de téléchargement, inscription ATS, concurrence et relecture des deux côtés. Confirmer la vue réellement visible et exclure robots et tests. Les 14 recettes du cahier restent à réaliser sur environnement isolé. |
| 05 | Cinq onglets et troisième valorisé dans le shell des profils Talent, recruteur, admin et partenaire et dans l’accueil Talent. Photo conservée. | Profils restreints inchangés. Vérifier les destinations par rôle et les autres écrans, mouvement, TalkBack, langues, grands textes et thèmes. |
| 06 | 16 tests locaux avec dépendances simulées, 2 tests de contrat locaux. 4 tests Android ajoutés, workflow QA isolé. | Aucun run confirmé au SHA, aucune compilation ni preuve appareil. Contre-audit et APK ouverts. |

## Reproduction

- Node 24.24.0, `node --test scripts/jobly-offer-qa.test.mjs` donne 16/16. Les doubles remplacent Supabase, la session, le stockage et les fonctions métier. Ils ne testent ni SQL ni RLS.
- `node --test --test-name-pattern='five primary|Native job detail offers' scripts/jobly-native-immersive.test.mjs` donne 2/2. Contrôles source uniquement. Les 169 tests antérieurs ne sont pas transférés.
- Comparaison des 16 fichiers de la passe au SHA sur GitHub, aucune divergence relevée. Analyse syntaxique TypeScript ciblée, sans vérification complète des types.
- Prompt Jobly du dépôt, index vidéo Campus237 b781a20b et référentiel transversal 32f0c2da consultés. Référence navigation Library 387e29dd9964 échantillonnée. Revue visuelle complète des 24 contenus non acquise.

## Conditions de reprise

JOBLY-E2E inactif. Réactivation refusée au plafond de deux projets gratuits actifs. Ne pas basculer sur PROD. Relire les tables, la signature réelle de create_application_with_quota et les règles de stockage avant de qualifier supabase/JOBLY-E2E-ANDROID-OFFERS.sql. Exiger un environnement isolé. Les options JOBLY_ANDROID_OFFER_QA et NEXT_PUBLIC_JOBLY_ANDROID_OFFER_QA restent désactivées. La préparation directe exige exactement le profil de canal JOBLY avec adapterKey JOBLY_ATS_CV_ONLY. Le workflow assemble avec qa.invalid pour protéger les services réels, il ne démontre aucune connexion E2E. Vérifier ensuite le candidat sur hôte QA et contrôler le scénario réseau interrompu avant toute promotion.
