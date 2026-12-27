# Jobly • Émetteur FCM sans clé privée

Cette voie est facultative et inactive par défaut. Le projet Firebase de destination reste `jobly-276db`. La recette Node intercepte les échanges et ne configure aucun service externe.

## Conditions financières

La [fédération OIDC de Vercel](https://vercel.com/docs/oidc/gcp) est disponible sur tous les forfaits. [IAM](https://cloud.google.com/iam/pricing) ne facture pas ses appels. [Google demande un projet avec facturation activée](https://docs.cloud.google.com/iam/docs/workload-identity-federation-with-other-providers) pour préparer la fédération. [Associer la facturation à Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) ferait passer Jobly de Spark à Blaze.

Pour conserver Spark, choisir un [projet d’émission distinct](https://firebase.google.com/docs/cloud-messaging/send/v1-api#authorize_a_service_account_from_a_different_project) déjà autorisé et disposant de la facturation. En son absence, laisser ce mode inactif. Aucun compte de facturation ni changement de forfait n'est créé par le code. L’usage commercial de l’hébergement doit aussi respecter les [conditions du forfait Vercel](https://vercel.com/legal/terms).

## Périmètre de confiance

Le projet émetteur héberge le pool, son unique fournisseur et le compte de service. Ses API IAM, Resource Manager, Service Account Credentials, Security Token Service et Firebase Cloud Messaging doivent être disponibles. Les identifiants ci-dessous sont des paramètres publics du déploiement. Ne jamais déposer de jeton ou de clé privée dans le dépôt ou dans l’application Android.

| Paramètre | Valeur |
| --- | --- |
| Pool dédié | `jobly-fcm-prod` |
| Fournisseur OIDC du pool | `vercel-jobly` |
| Émetteur Vercel en mode équipe | `https://oidc.vercel.com/portfolio-5555` |
| Audience autorisée unique | `https://vercel.com/portfolio-5555` |
| Correspondance | `google.subject=assertion.sub` |
| Compte de service dédié sans clé | `jobly-fcm-sender@PROJECT_ID.iam.gserviceaccount.com` |

Appliquer la condition suivante **dans Google IAM**. La vérification locale écarte les incohérences de déploiement. Google STS contrôle la signature, l’émetteur et la condition avant toute délégation.

```cel
assertion.owner_id == 'team_YsSebKS6jy4beGaOdVMaKzPO' &&
assertion.owner == 'portfolio-5555' &&
assertion.project_id == 'prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ' &&
assertion.project == 'jobly-c0.6.5.1' &&
assertion.environment == 'production' &&
assertion.sub == 'owner:portfolio-5555:project:jobly-c0.6.5.1:environment:production'
```

Sur le seul compte d’émission, attribuer [Workload Identity User](https://docs.cloud.google.com/iam/docs/workload-identity-federation-with-other-providers) à ce principal précis. Remplacer `PROJECT_NUMBER` par le numéro du projet émetteur.

```text
principal://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/jobly-fcm-prod/subject/owner:portfolio-5555:project:jobly-c0.6.5.1:environment:production
```

Sur la cible Firebase Jobly, donner à ce compte un [rôle personnalisé](https://docs.cloud.google.com/iam/docs/custom-roles-permissions-support) restreint à [cloudmessaging.messages.create](https://firebase.google.com/docs/reference/fcm/rest/v1/projects.messages/send). Conserver le pool exclusif à ce fournisseur. Un autre fournisseur du même pool pourrait produire le même sujet. Le sujet identifie le projet et son environnement, sans distinction entre les routes du projet. Protéger en conséquence les droits de mise en production.

## Variables de production Vercel

Activer le mode OIDC équipe et les [variables système](https://vercel.com/docs/environment-variables/system-environment-variables). Le gestionnaire utilise le [jeton de la requête Vercel](https://vercel.com/docs/oidc/reference) après vérification du secret cron. Il compare son déploiement au déploiement courant. Il ne lit aucun jeton de développement.

| Variable | Valeur attendue |
| --- | --- |
| `JOBLY_FCM_AUTH_MODE` | `vercel-wif` |
| `JOBLY_FCM_WIF_PROJECT_ID` | Identifiant du projet émetteur |
| `JOBLY_FCM_WIF_PROJECT_NUMBER` | Numéro de ce même projet émetteur |
| `JOBLY_FCM_SERVICE_ACCOUNT_JSON` | Absente |
| `JOBLY_NOTIFICATIONS_ENABLED` | Laisser à `false` pendant la préparation |
| `JOBLY_NOTIFICATIONS_CRON_SECRET` ou `CRON_SECRET` | Secret existant du planificateur conservé côté serveur |

Le mode historique par compte JSON reste disponible sans les trois paramètres de fédération. Toute configuration ambiguë bloque la prise de messages. La délégation [IAM](https://docs.cloud.google.com/iam/docs/reference/credentials/rest/v1/projects.serviceAccounts/generateAccessToken) demande un jeton de dix minutes avec la seule portée `firebase.messaging`. Les réponses d’erreur des fournisseurs restent privées.

## Qualification et arrêt

Sur GitHub Actions, exécuter `scripts/jobly-push-wif.test.mjs` avec le chargeur TypeScript des autres tests Jobly. Les essais contrôlent la séparation des rôles, le rejet des projets ou équipes étrangers, les erreurs Google, l’absence de prise de message avant autorisation et le contenu neutre envoyé à FCM. Ils ne valident ni la liaison IAM réelle ni la réception.

Le passage de `JOBLY_NOTIFICATIONS_ENABLED` à `true` démarre aussi les rappels et l’analyse de correspondance. Avant toute activation générale, vérifier la délégation avec un contrôle FCM `validate_only` et une cible d’essai autorisée, puis qualifier un envoi isolé vers un téléphone consentant. La route cron habituelle traite la file de production, elle ne fournit pas de filtre de test individuel.

Pour revenir en arrière, redéployer avec `JOBLY_NOTIFICATIONS_ENABLED=false`. Pour couper uniquement l’émission, redéployer avec `JOBLY_FCM_AUTH_MODE=disabled`. Révoquer la délégation du compte de service et le droit FCM si nécessaire. Les messages en attente restent en base.

## R03 • Contrôle GitHub Actions de l’émetteur dédié à Jobly

Le workflow `jobly-commercial-fcm-sender.yml` qualifie uniquement l’identité déjà autorisée dans le projet Firebase Jobly lui-même. Il n’accorde aucun droit et ne configure aucun projet de facturation. Un fournisseur hébergé dans un autre projet reste hors périmètre pour cette recette.

1. Côté serveur, la recette exige le projet émetteur `jobly-276db`, son numéro `158734275847`, le mode `vercel-wif`, la fédération dédiée décrite ci-dessus, `JOBLY_NOTIFICATIONS_ENABLED=false` explicite et l’absence de compte JSON.
2. Seule la route POST `/api/cron/jobly-notifications/validate` accepte le secret dédié `JOBLY_FCM_VALIDATION_SECRET`. Cette valeur aléatoire de 32 à 128 caractères URL-safe doit être distincte de tout secret cron, injectée dans Vercel Production et GitHub Actions, puis retirée après la qualification. Sans elle, la route renvoie 404. Ne jamais copier un secret cron ou une clé Google dans GitHub pour cette recette.
3. Une fois la route déployée et la configuration en place, la variable GitHub `JOBLY_FCM_VALIDATION_READY=true` autorise l’appel lors d’un changement du fichier de déclenchement `scripts/release/r03/validate-only.request` sur la branche de recette. Un job ignoré et les tests simulés de `scripts/jobly-push-wif.test.mjs` ne constituent aucune preuve d’autorisation Google.
4. Seul un code 204 atteste que Google a accepté la validation à cet instant. Le contrôle crée un sujet aléatoire sans abonné connu, impose [validate_only](https://firebase.google.com/docs/reference/fcm/rest/v1/projects.messages/send), n’accepte aucun destinataire et n’ouvre aucune connexion à la base Jobly. La réception physique et l’activation de la file restent distinctes.

## Fermeture automatique de la validation · 0.1.7

Même si le secret existe encore, la route renvoie 404 sans `JOBLY_FCM_VALIDATION_STARTED_AT` défini sur le déploiement de validation. Une ouverture autorisée exige une date UTC au format exact de `new Date().toISOString()`, millisecondes et Z inclus. Elle expire une heure après cette date. Un redéploiement avec le même horodatage ne prolonge jamais la fenêtre. Les contrôles de l’identité, du secret et du mode sans livraison restent obligatoires. Laisser ce paramètre absent hors recette.
