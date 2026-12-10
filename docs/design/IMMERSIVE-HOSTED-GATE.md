# 11/12/2026 — B4.2 : reprise sans changement de visibilité
- Décision utilisateur : poursuivre malgré dépôt public ; aucun secret ajouté au dépôt, aucun workflow à credentials sensibles, aucune mutation IAM/production.
- Reconnexion Vercel : création et relecture de deux variables publiques E2E limitées à Preview/branche immersive réussies. Mapping serveur privé et connexions DB non attestés : déploiement hébergé et fixtures réelles restent bloqués.
- Campagnes 48669138424 et 48669989823 : privacy/APK SUCCESS, émulateur 31/32 (même timeout 15s au chargement du document synthétique). Correction candidate : interception HTTP uniquement dans androidTest, vraie navigation HTTPS vers fixture sans réseau, callbacks de lifecycle originaux délégués, contrôle explicite URL/progress/title et ponts présents, aucun contournement de garde en application. Recette maintient vérifications owner/nonce/navigation/reset. Verdict de correction attendu de la nouvelle CI, pas de clôture fictive.
- Nouvelle CI Web isolée sur branche immersive : typecheck et build avec placeholders locaux, aucun secret ni déploiement. Qualification hébergée exacte/visuelle physique distinctes. Parallaxe v1.5 maintenu.
---

# 11/12/2026 — Relevé final du verrou d'infrastructure Vercel
- Tentative réelle de création de NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY limitées à Preview et branche immersive, sans upsert : HTTP 400 BAD_REQUEST « Project jobly-c0.6.5.1 does not have a connected Git repository ». Relecture des métadonnées : aucune variable scoped immersive créée. Aucune valeur privée récupérée, aucune modification globale, aucune promotion.
- Action opérateur : [Git Settings](https://vercel.com/portfolio-5555/jobly-c0.6.5.1/settings/git) reconnecter exclusivement kenzimayaka-glitch/Jobly si autorisé, conserver le dépôt privé et désactivation auto-déploiement, puis [Environment Variables](https://vercel.com/portfolio-5555/jobly-c0.6.5.1/settings/environment-variables) mapping E2E. Ne pas activer accès générique ou réutiliser secrets PROD. Les outils accessibles ne proposent pas de reconnexion Git.
- 48669138424 : privacy/APK SUCCESS, émulateur en cours. 48669989823 (782dde22) privacy SUCCESS, APK et émulateur en cours au relevé. Préflight ajouté, contrôle de format et références ne vaut pas preuve d'isolation des clés opaques. Preview exacte non créée ; B4.2 demeure ouvert. Aucun déploiement production.
---

# B4.2 — Isolation préalable du candidat hébergé

Branche de construction : `work/jobly-native-immersive-360-20261210`. Projet Vercel existant : `prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ`. L'environnement Preview générique n'est pas déclaré isolé.

## Constats vérifiés
- La recette précédente est hébergée sur le déploiement `dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR` (SHA da669d217976212008d7de7aaa6b9f449b2cd0f2).
- Les variables Supabase/DB propres à E2E sont limitées à `e2e/recette`. Les variables génériques couvrent aussi Production ; aucun environnement personnalisé disponible.
- HEAD de `e2e/recette` : 371d547a36e5e4954e386cb59222043c2a0b0b ; comparaison avec 532bd41b : divergent, 532 commits devant / 964 derrière. Aucun force-push, merge destructif ou remplacement de cette branche.
- `vercel.json` désactive le déploiement Git automatique ; lancement manuel nécessaire.

## Préparation avant déploiement
Dans [Environment Variables du projet](https://vercel.com/portfolio-5555/jobly-c0.6.5.1/settings/environment-variables), limiter les nouvelles entrées à Preview et à la branche immersive ; conserver toutes les anciennes entrées. Reprendre les valeurs E2E par un opérateur autorisé, sans les divulguer ni les copier dans le dépôt.

| Variables | Condition |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | https://ofqqrryamslxoqkklraw.supabase.co |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_ANON_KEY | clés publiques E2E |
| SUPABASE_SERVICE_ROLE_KEY, SUPABASE_SECRET_KEY si configurée | clé serveur E2E ; vérifier la priorité de SUPABASE_SECRET_KEY |
| DATABASE_URL, DIRECT_URL | connexions PostgreSQL E2E |
| JOBLY_IMMERSIVE_E2E | 1 seulement après vérification des mappings ci-dessus et des intégrations annexes |

Vérifier aussi les fournisseurs externes, limites, admin racine, mail et ingestion : pas de livraison réelle ni d'effets hors laboratoire. Aucune clé de production ne doit être utilisée pour les fixtures. Le préflight refuse le mauvais environnement, SHA, URL, DB et JWT non E2E. Une clé opaque nécessite une preuve de provenance indépendante : le format ne constitue pas une attestation. Le script n'imprime aucun secret. Une réussite du préflight n'est pas une preuve de qualification réelle.

## Après configuration
Créer un déploiement Preview sur le SHA exact (pas de promotion ni de changement de domaine), vérifier le mapping et les métadonnées Vercel, puis compiler l'APK vers le nouveau hostname. Réutiliser les recettes authentifiées seulement dans le projet E2E et après contrôle de concordance du SHA. Qualification physique et TalkBack restent distinctes.
