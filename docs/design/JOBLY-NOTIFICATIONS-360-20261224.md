# Jobly — Notifications 360° (24 décembre 2026)

## Mandat et périmètre

Conserver le centre de notifications et la qualification déjà acquise. Ajouter les alertes utiles, ciblées, bilatérales et dédupliquées. Firebase est créé sur Spark dans le compte principal : projet `jobly-276db`, expéditeur `158734275847`, Android `com.jobly.android`, FCM HTTP v1 actif, SHA-1 et SHA-256 commerciaux enregistrés. La configuration client fournie est injectée au build sans enregistrer sa clé dans GitHub. Aucun changement des sept projets Firebase voisins.

## Offre fonctionnelle

| Famille | Événement utile | Comportement |
|---|---|---|
| Talent / matching | Offre active, compatibilité réelle ≥ 90 % | Notification personnelle avec titre, score, accès à l'offre, pas de postulation automatique. |
| Recruteur / matching | Talent public ≥ 90 % avec une offre publiée dont il est propriétaire | Notification personnelle, accès au profil avec vérification de sa visibilité ; jamais de décision de recrutement automatisée. |
| Talent / candidatures | Offre enregistrée proche de clôture (48 h), candidature vue, changement d'étape, entretien, offre/rejet | Événements historiques conservés ; rappels d’entretien à 24 h et 1 h et d’échéance d’offre ajoutés. |
| Recruteur / dossiers | Nouvelle candidature, recrutement 360° | Les producteurs existants alimentent le centre et le transport selon la préférence. |
| Abonnements | Activation, expiration, annulation et rappel 72 h | Source de vérité Subscription ; aucun paiement déclenché. |
| Assistance | Réponse visible de l'équipe support | Aucune note interne révélée. |
| Sécurité | Nouvelle session et révocation d'appareil | Alerte de session, retrait du FID à la révocation ou au changement d'identité de session. |
| Événements et communauté | Événement pertinent, proposition de partenariat, création de groupe, modération | Producteurs Jobly existants, alertes téléphone facultatives, historique en application préservé. |
| J’IA | Signaux et recommandations | Centre existant préservé ; ne pas transformer une veille explicitement in-app en push. |
| Messages, mises à jour et autres | Réception d'événements Notification existants/futurs déclarés push | Préférences et transport disponibles ; nouvelle annonce de version uniquement à la publication d'un APK signé, testé, hébergé, avec version, poids et nouveautés. Aucun faux événement de publication et aucune diffusion automatique générée par une simple compilation. |

Les catégories sont réglables côté Web/PWA (centre en ligne) et Android natif. Les alertes téléphone nécessitent consentement et autorisation Android ; le centre en application reste accessible quand l'autorisation est refusée. Les messages de verrouillage sont volontairement neutres et ne contiennent ni identité d'un candidat, ni CV, ni score. Les préférences événementielles, communautaires et J’IA sont facultatives pour le push. Une notification de matching par heure et par appareil au maximum ; toutes les correspondances distinctes restent dans le centre. L’horloge de livraison est le serveur, pas le téléphone.

## Matching vérifié

Le moteur adaptatif de la liste d'offres est extrait sans changement de sa valeur affichée ; le seuil d'alerte est appliqué à la valeur non arrondie (89,9 % ne déclenche pas une alerte). Confiance de 100 % sur critères requis et au moins deux critères renseignés ; aucun critère obligatoire inconnu ou incompatible. Le score reste une aide à la décision. Aucun attribut protégé ou adresse de contact n'est utilisé comme critère. Les versions de poste, d'expérience, d'études et compétences alimentent une file persistante. Le scan est local par défaut (pays du compte / offre) pour respecter les droits des marchés internationaux ; une future préférence explicite de marché doit appliquer les habilitations existantes, sans élargissement silencieux. Offre expirée, non publiée, candidature déjà envoyée, profil invisible et recruteur non propriétaire : refus. Revalidation du match à l'envoi et à l'ouverture ; le score conservé n'autorise jamais un accès. Identifiant stable par paire / source / destinataire, anti-doublon transactionnel. Aucune diffusion à un utilisateur réel dans cette validation.

## Transport et exploitation

- SDK Firebase Messaging 26.0.3, FID (API actuelle), consentement, canal Android, permission API 33+, verrouillage privé. Enregistrement d'un appareil authentifié uniquement ; aucun jeton de session stocké dans les préférences ; aucune clé privée dans l'APK. Le tap ouvre le centre natif puis vérifie l'identité et l'offre côté serveur.
- Tables service-role uniquement, RLS fermée ; file d'envoi par notification et appareil, révision/lease, SKIP LOCKED, identifiant stable et réessais bornés, TTL ≤ une heure et pas au-delà de l’échéance d'offre ou de rappel. Un résultat HTTP FCM accepté est une acceptation fournisseur, **pas une preuve de réception**.
- Cron protégé par secret, désactivé par défaut. Le fallback Vercel quotidien est compatible avec la cadence gratuite. Une planification Supabase optionnelle toutes les cinq minutes est préparée dans `supabase/operations/jobly-notifications-scheduler.sql` ; production a pg_cron, pg_net, Vault. Ne l'activer qu'après déploiement contrôlé, avec secret dédié stocké dans Vault et environnement serveur ; les quotas des offres gratuites restent applicables.
- Référence : [Firebase Android](https://firebase.google.com/docs/cloud-messaging/android/get-started), [migration FID](https://firebase.google.com/docs/cloud-messaging/migrate/tokens-to-fids), [contrôle d'accès FCM](https://firebase.google.com/docs/cloud-messaging/control-access).

### Configuration exacte, sans secrets dans GitHub

`JOBLY_FCM_SERVICE_ACCOUNT_JSON` : credential serveur dédié au projet jobly-276db et rôle *Firebase Cloud Messaging API Admin*, à installer uniquement comme secret serveur Vercel (ou identité fédérée équivalente adaptée au transport). Aucun compte Owner/Editor et aucune clé Firebase Admin par défaut. Ne jamais transmettre le JSON de compte de service dans le chat. `JOBLY_NOTIFICATIONS_ENABLED=true` uniquement après validation du serveur, tests isolés et autorisation d'activation. `JOBLY_NOTIFICATIONS_CRON_SECRET` facultatif pour le scheduler rapproché ; `CRON_SECRET` existant reste accepté. La configuration Android `google-services.json` est ignorée par Git, disponible localement ou injectée sous `JOBLY_GOOGLE_SERVICES_JSON_B64` (contenu client fourni par Mayak ; secret Jenkins recommandé pour éviter l'export inutile). Le projet et l'App ID sont contrôlés avant compilation. Le candidat sans configuration n'est PAS habilité aux push.

Jenkins : conserver `jobly-release-keystore` et l'alias `jobly-release`; utiliser la même clé commerciale, jamais une nouvelle. SHA-256 du certificat : `718D7AF334EA5989BE999AFBD40F9E354059D83B823171A29C213D058E721197`. Signer uniquement le binaire APK extrait/reconstruit, pas l’archive ZIP ni l’ancien APK dépourvu de Firebase. Empreinte du binaire à approuver après qualification. Le fichier PKCS12 et son mot de passe restent locaux.

## Qualification et portes de sortie

- 8 tests unitaires/règles dédiés : seuil exact 89/89,9/90, confiance, expiration, marché, identifiants, préférence, confidentialité et contrat Android/SQL.
- 42 tests de non-régression ciblés des parcours déjà acquis.
- TypeScript : aucun échec au contrôle local du candidat.
- Migration SQL testée dans JOBLY-E2E avec transaction et rollback. Recette `docs/e2e/JOBLY-NOTIFICATIONS-360-REHEARSAL.sql` : 90 accepté, 89 refusé, profil privé et recruteur non propriétaire refusés, déduplication, enregistrement/révocation, changement de session, trois rappels ; retour `JOBLY_NOTIFICATION_360_BILATERAL_REMINDERS_E2E_OK`. Le trigger de candidatures existant est préservé. Aucun test sur les comptes réels, aucune migration PROD appliquée.
- Obligatoire avant vert commercial : publier le serveur autorisé, activer de manière contrôlée le scheduler et le compte d'envoi, installer le candidat signé sur un appareil réel de test, valider receipt FCM en avant-plan/arrière-plan/application fermée, refus de permission avec centre fonctionnel, reconnexion hors ligne après fermeture d’offre ou changement de compte, FID rotation/révocation, coupure et réessai, doublons, action ouverte et verrouillage neutre. Actualiser séparément les réserves antérieures de Jobly (PROD, parité, UI/UX, téléphone). Web push navigateur/PWA n'est pas déclaré opérationnel : nécessite inscription Web/VAPID, service worker et recette distincte ; historique et préférences Web/PWA sont implémentés.

### Preuve de compilation Android du candidat de cette passe

`assembleNativeRc` (Gradle 8.13, JDK 17, Android 36) : **BUILD SUCCESSFUL**, optimisation R8 et lint vital terminés. Client Firebase fourni effectivement injecté (`JOBLY_FCM_ENABLED=true`), service `JoblyMessagingService`, permission `POST_NOTIFICATIONS`, mode FID et initialisation automatique désactivée vérifiés dans le manifeste. `zipalign -c -P 16 4` réussi. Paquet `com.jobly.android`, lanceur `JoblyDeskActivity`, versionCode 1 / versionName 0.1.0 ; aucune signature commerciale. Taille exacte 16 474 169 octets ; SHA-256 APK (pas ZIP) :

`897c426c5f3eab7b7e4b0e3172e54bf93eb642a96adb8f4815d2e2fb819c752a`

Le serveur Vercel authentifié cible le projet `jobly-c0.6.5.1` de l'espace Portfolio (Hobby), lié au dépôt Jobly. Envoi FCM serveur et réception sur téléphone restent des portes distinctes ; ne pas activer la production avant preuve sur compte de test. L'APK est une version technique à signer/qualifier, pas une livraison commerciale approuvée.
