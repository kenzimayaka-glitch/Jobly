# Validation isolée de J’IA

**Candidat de test, sans autorisation de diffusion.** La base Git est `a5dc69d0`. La lecture de JOBLY-PROD du 26 décembre 2026 a trouvé `ai-core` active en version 10, avec vérification JWT activée. Le fichier `jia-reasoning.ts` est identique. Deux fonctions de `index.ts` différaient déjà sur la branche, `prompt` et `deterministicCv`. Le candidat conserve les changements du dépôt concernant les rubriques du CV et l’absence d’expérience renseignée. Il ne faut donc pas le présenter comme un simple redéploiement de la version 10.

## Périmètre des contrôles

- Exécuter dans les GitHub Actions Jobly les workflows `jobly-commercial-jia-model.yml` et `jobly-commercial-jia-credits.yml`. Les scripts utilisent une base PostgreSQL jetable, PostgREST et la réservation SQL. Le réseau Docker est interne. Les réponses Gemini et l’authentification des comptes sont simulées. Le test ne nécessite aucune variable ni clé d’un environnement hébergé.
- Vérifier le rejet des sessions inconnues, en attente d’activation ou non confirmées. Contrôler le retrait du consentement, l’absence de configuration et le droit administrateur par identité active. Le rôle utilisateur n’a pas le droit de lire directement ces tables. Seul le client serveur consulte les colonnes requises pour le compte authentifié.
- Pour les neuf opérations soumises à crédit, exiger une ligne de réservation de la même personne et de la même opération, associée à l’empreinte de la demande selon la convention existante de la passerelle. Vérifier la répétition autorisée, le refus si le contenu ou le compte change, le remboursement d’une réponse locale et la conservation d’un crédit déjà utilisé. La vérification ne fournit pas une signature de l’ensemble du contexte.
- Vérifier sur le transport simulé que la requête Gemini utilise un en-tête et une URL sans paramètres. Contrôler le scénario du CV de test en l’absence de réponse du modèle. Les crédits de ces scénarios n’existent que dans la base supprimée en fin de campagne.
- Aucune de ces réussites ne prouve un appel fournisseur réel, la délivrance d’un jeton en production, la validité des clés de l’hébergeur ni la compilation Deno dans son environnement de production.

## Ordre pour un changement autorisé séparément

1. Vérifier à nouveau la version active et ses deux fichiers, conserver la source de retour et la configuration de vérification JWT hors des journaux. Toute divergence avec la version contrôlée impose une comparaison avant intégration.
2. Déployer en premier la passerelle compatible, qui transmet la référence de réservation dans un en-tête interne. Vérifier les appelants des neuf opérations avant d’activer l’exigence côté Edge. Les fonctions de discussion CEO et de recherche Web ont un contrôle d’accès distinct et ne créent pas de réservation dans ce lot.
3. Qualifier la fonction sur un environnement hors production disposant de son propre Auth et de ses comptes de test. Vérifier notamment l’activation des comptes gérés et une session refusée sans trafic de modèle. Conserver la vérification JWT côté plateforme et le client serveur uniquement dans la fonction. Ne pas ouvrir les tables au rôle utilisateur.
4. En cas de régression, rétablir d’abord la fonction précédente, puis, si nécessaire, la passerelle précédente. Écarter tout appel de génération de ces contrôles tant que les essais avec fournisseur et crédits ne sont pas autorisés.
