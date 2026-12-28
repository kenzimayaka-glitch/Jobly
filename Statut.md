# Jobly Android · Horloge des échéances · 28 décembre 2026

**Correctif source à intégrer à la prochaine version Android.** L’[APK Public 0.1.8 (9)](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.8-9/Jobly-0.1.8-9-Public.apk) signé à partir de `e2f5db1a0f791ecd61bf8715e4f1cf0a74cfebd5` reste inchangé et ne contient pas le correctif. Reprise à `e579d87f826bc406e3b212c72559b25429e1d45b`, sans différence Android avec les sources du code 9 à cet instant. Aucune modification de la production, des migrations, des clés ou des comptes. Aucun essai physique, aucune commande ADB, aucune attestation, aucun SMS ni paiement dans cette campagne.

## Diagnostic

Les diagnostics privés 52248127766 et 52248564773 concernent Kiosko. Le décalage signalé du Honor est l’entrée de la reproduction. Il ne constitue pas une preuve d’échec physique Jobly.

Le manifeste `apps/android/app/src/publicRc/AndroidManifest.xml` écarte `MainActivity` et lance `JoblyDeskActivity`. Les contrôles de 120 s aux lignes 1200–1220 de l’ancienne activité ne s’exécutent donc pas dans cette édition. Dans le pont historique exclu de Public, les échéances du parcours, de la carte et du catalogue sont créées côté client par `Date.now()`, de même que l’instant initial du radar. Un décalage constant commun aux deux côtés du pont s’annule. Une valeur émise par un serveur à +90 s apparaîtrait en revanche à +174 s sur un appareil en retard de 84 s. Ce calcul ne couvre pas un changement brutal d’heure entre deux messages du pont ni les dates absolues des offres individuelles du radar historique. Le seuil n’a pas été élargi. Ne pas transposer les conclusions de Public à une éventuelle réactivation du pont historique.

Le [diagnostic 52251110927](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52251110927) a compilé les prédicats Kotlin de la version 9 avec injection du temps. Sur J-042 (bon plan), J-051 (réponse à une offre) et J-061 (inscription externe), une avance de 84 s bloquait une échéance encore valide 30 s. Un retard de 84 s laissait le contrôle local ouvert 30 s après échéance. Aucune écriture réelle acceptée par le serveur n’est déduite de ce constat.

Le libellé « OTP » du dernier diagnostic de 61 s était erroné. Le prédicat `expiresIn in 1..60` est celui de l’URL du CV original. Le script porte le libellé corrigé. L’inscription native transmet le code au serveur, qui vérifie l’OTP auprès du fournisseur. Le retour Gmail utilise déjà le temps écoulé. Ces contrôles et les durées de conservation locale restent indépendants.

## Correctif et preuves

[Sources Android 9bae96b9](https://github.com/kenzimayaka-glitch/Jobly/commit/9bae96b9baa16dda978dd49718f7427505df3adf) · L’application prend la date des réponses GET HTTPS 200 authentifiées de même origine et sans stockage, d’abord sur `/api/me`. Le repère reste en mémoire dans la session et avance avec `SystemClock.elapsedRealtime()`, veille comprise. La borne de fermeture inclut la précision à la seconde du champ Date et le temps réseau. Une action peut fermer légèrement plus tôt. Les réponses lentes de plus de 10 s, mises en cache, redirigées ou périmées ne servent pas à recaler l’horloge. Sans repère, les actions avec échéance restent indisponibles. Une échéance facultative absente est distincte d’une date invalide.

J-042, J-051 et J-061 vérifient l’échéance à l’affichage, à la reprise et avant action. J-051 vérifie encore après relecture du dossier. J-062 contrôle le début futur de l’événement, y compris à la confirmation. J-096 calcule le report de sept jours à partir de la borne basse du temps serveur. Les contrôles de rôle, la validation serveur, le statut, l’identité et les durées de validité restent en place.

- [52251617865](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52251617865) · Compilation Kotlin de la variante native Public réussie sur origine de test. 12 scénarios Kotlin sur 12, dont ±84 s, échéances 30/90/120 s, dérive de la date civile, veille, recul, réponse tardive, erreur de date, latence et changement de session.
- [52251952446](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52251952446) · 1 test JVM réussi sur la variante native, avec le transport réel `JoblyApi` et une connexion HTTPS simulée. Une réponse GET 200 autorisée établit le repère. Les réponses 401 et 302, un corps illisible, une date manquante, une réponse publique ou déjà âgée, une requête sans jeton et un POST ne le font pas. Une réponse ancienne ne rouvre pas une échéance fermée. Aucun réseau métier ni fournisseur réel sollicité. Les tests restent dans `scripts/release/clock019`. Le diagnostic initial s’applique aux sources Android du code 9 uniquement. Le lanceur temporaire est retiré.

**Prochaine livraison.** Conserver le code 9 publié. Pour distribuer ce changement, incrémenter la version et qualifier la mise à jour avec le circuit officiel. Ne pas attribuer de résultat physique à ce correctif tant qu’un binaire l’intégrant n’a pas été éprouvé dans un créneau réservé par le pilote central. Les réserves externes de l’entrée précédente demeurent.

# Jobly · Android Public 0.1.8 (9) · 28 décembre 2026

**[Télécharger le fichier signé pour la distribution Android](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.8-9/Jobly-0.1.8-9-Public.apk)** · [Page d’installation](https://jobly-c0651.vercel.app/download)

Cette édition Public remplace le code 8 pour la distribution et la recette physique. Conserver l’édition Marchand sur les terminaux dédiés. Le code 8 et ses preuves restent disponibles. La mise en vente du service sur l’hébergement actuel reste soumise aux conditions ci-dessous.

## Identité et vérification de l’APK

- Reprise exacte au commit `9a57d21c9662682f9b70e7c87e8e2af7a32836db`. Sources Android [e2f5db1a](https://github.com/kenzimayaka-glitch/Jobly/commit/e2f5db1a0f791ecd61bf8715e4f1cf0a74cfebd5). Paquet `com.jobly.android`, fichier `Jobly-0.1.8-9-Public.apk`, 18940474 octets.
- Empreinte SHA-256 du binaire signé `24e21db3a5d958f0031d95b59c0cdda8639444e56c0ffd80e20b4742d5eceda5`. Certificat officiel `0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a`.
- [Préqualification 52240008604](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52240008604) · Candidat avant signature `3fc7903f7dfdcb9e2bfea705674577c3d7daa36c315e557b0a3edebea59f3ab2`. Contrat de 117 destinations, 86 entrées de menu et 31 hors menu, rôle inconnu refusé. Vérification de 206 entrées communes entre le candidat et le binaire d’essai, alignement, manifeste, configuration de réception FCM, absence des permissions SMS, refus de la clé d’essai sur le code 8 et lancement sur Android 15.
- [Signature 52240943076](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52240943076) · Révision du circuit `3fcec1bc1272c2c970cb476e6dd4d8033d57bef6`. Candidat reproduit à empreinte identique, signatures v2 et v3, mise à jour 8 vers 9, lancement, installation neuve et comparaison du fichier installé avec le binaire remis.
- [Téléchargement public 52242250082](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52242250082) · Seul le fichier signé vérifié a été publié. Comparaison octet par octet du téléchargement anonyme et du fichier approuvé.

## Protection des données et accessibilité

Les titres de listes et les confirmations de lecture expirés pouvaient subsister dans le fichier chiffré ou être réécrits. Le magasin Android les exclut à l’enregistrement, compacte les données périmées à la lecture après vérification du fichier et supprime la copie vide. Le seuil est de sept jours pour les listes, les lectures en attente et les brouillons locaux d’offres et d’événements. Ce nettoyage intervient lors de l’accès au stockage et ne promet pas d’effacement à distance sur un appareil éteint. L’article 6 indique ce périmètre dans J-075 en français et en anglais. Le texte de J-076 et le choix individuel de consentement restent inchangés.

- [Recette sur émulateur 52240008595](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52240008595) · 8/8, horloge de test et données synthétiques. Expiration à la limite exacte, écriture future refusée, recul de l’horloge, conservation des éléments récents, contrôle des propriétaires et des rôles, brouillons concurrents, consultation et retour de J-075 à 200 % en français clair et anglais sombre.
- [Concordance 52240317138](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52240317138) · 3/3, neuf rubriques, limite locale distincte du serveur et maintien des CGU. [Recette Web 52242352538](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52242352538) et [domaine actif 52243378197](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52243378197) · 12 rendus chacun à 200 % sur six formats pour J-075 et le téléchargement. Les quatre vérifications sur le domaine public ont confirmé la version et la concordance des textes publiés avec les sources. Les avertissements juridiques ne valent pas approbation. Les lanceurs temporaires de cette campagne ont été retirés.
- Les premiers rendus 52241017273 et 52241555826 ont montré des coupures au milieu des mots à 320 pixels. Le contrôle final mesure également les lignes occupées par chaque mot des titres et du lien de téléchargement. [Empreintes des rendus](docs/design/JOBLY-018.tsv).
- Vercel `dpl_EcgHaoQvuYg1oBKpb4Th8pM3DQNi` · source `f415a6a32c6cdeff4e0a9a813d3f775bc4cc61b2`. Le domaine, les secrets, la formule et les habilitations restent inchangés.

## Conditions externes et reprise

- **J-075** · L’exploitant doit fournir son identité légale, son adresse professionnelle, un courriel de confidentialité publiable et les durées ou critères approuvés par finalité pour le serveur. Le délai local ne détermine pas la durée du compte, des candidatures, CV, communications, pièces comptables ni journaux serveur. Les trois documents Jobly consultés ne donnent pas ces précisions. Intégrer ces données dans les deux langues et sur le Web lors de la prochaine révision signée, puis contrôler les consentements. Les CGU J-076 sont déjà validées.
- **Hébergement** · Projet Jobly sur Hobby constaté le 28 décembre. L’[article 4](https://vercel.com/legal/terms) limite l’usage à un cadre personnel ou non commercial. Les [plafonds publiés](https://vercel.com/docs/plans/hobby) incluent notamment 100 Go de transfert rapide, 10 Go de transfert depuis l’origine, un million de requêtes CDN, un million d’appels de fonctions et quatre heures de CPU actif. Ces quotas ne confèrent aucun droit commercial. Conserver Vercel. Obtenir un accord applicable ou une formule compatible avant exploitation payante. Aucun abonnement souscrit.
- **Migration et accès** · Lecture du registre de production, 157 migrations enregistrées, dont notifications 360, offres et reçus privés, réservations et audit. Aucun changement de schéma requis. Les contrôles de connexion, de matching à partir de 90 % et de refus d’accès précédents sont conservés. Les tests du jour ne rejouent pas le parcours complet des 117 destinations.
- **Titulaire, comptes et terminaux** · Le relevé agrégé du 28 décembre ne trouve aucun administrateur actif, terminal marchand appairé, compte Gmail connecté ou appareil enregistré pour les notifications. J-002 et J-015 attendent le titulaire et les opérateurs, J-074 la réception du code, J-044 l’accord Google, J-078 la réception sur les deux appareils consentants au seuil de 90 %. Le contrôle Firebase sans livraison demeure acquis. Aucun SMS, paiement ni envoi réel de notification, aucune intervention sur le téléphone partagé.

# Jobly · Distribution Android et mise en service Web et PWA · 27 décembre 2026

**[Jobly Android 0.1.7, code 8 · Télécharger l’APK officiel](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.7-8/Jobly-0.1.7-8-Public.apk)** · [Installer Jobly sur le Web](https://jobly-c0651.vercel.app/download)

L’édition Public est la version signée à distribuer. L’actif GitHub publié est identique au binaire signé et qualifié sur Android 15. Le certificat, la révision Android et le contrôle du téléchargement sont consignés ci-dessous. Les changements Web et PWA ne modifient pas le paquet Android.

## Web et PWA

Le déploiement Vercel `dpl_284qFiWKyQ3sMz7mu6TYGbxSA2LX` sert la révision `3a924f062825780365021d0b0dadb26b6b903114` sur le domaine Jobly. La première mise en service Web a utilisé `b7aa686ea56a402c9a27b2c5d0611b31d94738ed` avant la correction de contraste hors connexion. La référence avant ces changements était `7a2bd35401e7614857d527a2d16fcd30048103e3`. Aucun changement d’hébergeur, de schéma partagé ou de clé.

- L’accueil utilise le visuel et la marque Jobly. Le formulaire, les statistiques publiques, les liens juridiques, le choix de langue et le thème s’adaptent aux petits écrans, au paysage et au bureau. Les compteurs ne comportent plus de majorations artificielles.
- La navigation principale à cinq accès, le menu secondaire, les tableaux de bord et les filtres d’administration s’adaptent à la largeur disponible. Les composants partagés prennent en charge le clavier et la réduction des animations.
- La page d’installation distingue l’APK et l’application Web. Le manifeste expose quatre icônes. Le service worker v8 limite son cache aux ressources publiques. Les réponses d’API, les données de session et le contenu des tableaux de bord en sont exclus.

## Vérifications GitHub Actions Jobly

Les premières exécutions ont révélé des problèmes de synchronisation des statistiques, de thème, de reprise hors connexion et de retour depuis l’inscription. Après examen des rendus, le contraste sombre de l’administration a été renforcé. Le [contrôle 52150084927](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52150084927) a isolé trois échecs de navigation au clavier. Le premier changement de focus n’a pas suffi. Les contrôles 52150540991 et 52150922069 ont confirmé que le retour ne restaurait pas le titre. La conservation de l’état du routeur et le contrôle du focus avant frappe ont rétabli le parcours sur les six formats dans [52151380721](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52151380721). L’examen des 72 captures a ensuite conduit à corriger le texte blanc sur fond jaune des actions hors connexion et à vérifier leurs couleurs calculées.

- [Contrôles complémentaires](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52149626311) · 26 réussites sur les sources de navigation, le manifeste et le cache. Ce contrôle précède les corrections du focus et du contraste ainsi que le changement de numéro du cache.
- [Recette isolée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52151899363) · 40 tests de contrat et 75 scénarios Chromium sur la révision déployée. Largeurs de 320, 390, 768, 844, 1024 et 1440 pixels. Changement entre six langues aux deux largeurs extrêmes, sens de lecture arabe, agrandissement à 200 % sur deux formats, thèmes, réduction des animations, inscription et récupération sans envoi, menus des trois profils, filtres d’administration, coupure réseau et retour en ligne.
- [Contrôle du domaine actif](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52152701189) · 48 contrôles sans session et 51 scénarios Chromium réussis sur la même révision. Le lien GitHub de l’APK, le manifeste, le fichier du service worker identique au dépôt et l’absence de la page de recette ont été vérifiés. Le navigateur a mis en cache 15 ressources statiques Next, présenté la page hors connexion après une coupure simulée et retrouvé le téléchargement après rétablissement du réseau. Les trois lanceurs temporaires de recette Web sont retirés. Les scripts restent dans `scripts/release/web017`.

[Inventaire des rendus et empreintes SHA-256](docs/design/JOBLY-WEB-017.tsv). Les 72 rendus isolés et 48 rendus du domaine sont référencés séparément. Les dimensions indiquées sont celles des captures pleine page. Les artefacts GitHub ont une rétention limitée. Les profils de recette et les compteurs injectés dans Chromium sont synthétiques. Les mesures ne démontrent pas chaque combinaison des 117 destinations avec un compte de production, ni l’installation physique sur tous les appareils.

## Périmètre de mise en vente

La livraison technique Android est validée. J-076 reste approuvé par le propriétaire. Pour l’exploitation commerciale générale, il reste à renseigner les mentions de confidentialité J-075 détaillées plus bas et à disposer de droits commerciaux pour l’hébergement, actuellement sur [Vercel Hobby](https://vercel.com/legal/terms). La modification des mentions intégrées nécessitera une nouvelle édition signée. Les opérations de titulaire J-002, les encaissements J-015, la réception OTP J-074, la liaison Gmail J-044 et la livraison bilatérale des notifications J-078 restent séparées des preuves isolées. Aucun paiement, SMS ni envoi réel de notification n’a servi à ces contrôles.

# Jobly Android · Distribution publique 0.1.7 (8) · 27 décembre 2026

**[Télécharger l’édition Public signée pour Android](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.7-8/Jobly-0.1.7-8-Public.apk)** · [Page de la version](https://github.com/kenzimayaka-glitch/Jobly/releases/tag/jobly-android-v0.1.7-8)

Cette édition est celle destinée à la distribution aux clients. La remise privée des entrées précédentes est remplacée par le téléchargement public demandé par le propriétaire. Le [contrôle 52148058638](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52148058638) a vérifié le paquet, la version, le signataire officiel et les permissions, puis comparé octet par octet le fichier téléchargé sans authentification à l’actif validé. SHA-256 `10936a3c2a7add7bf88349ff2d465239d15a8c70e5acd088c7487689f363bb46`. La révision Android `cc318680dac68fb8fce1da22eb5e41dbaac79988` reste intacte. Aucune recompilation ni nouvelle signature. Les terminaux SMS gardent l’édition Marchand.

Le périmètre technique de livraison Android est vert. Le téléchargement public ne vaut ni qualification de la réception sur appareils physiques ni validation des comptes fournisseurs. J-075 et l’autorisation commerciale de l’hébergement restent à compléter avant exploitation commerciale générale.

# Jobly · Confirmation du binaire de distribution Android · 27 décembre 2026 à 16 h 34 UTC

**L’application remise au propriétaire est l’édition de distribution Android Public 0.1.7 (8)**, signée avec le certificat officiel. La remise reste privée. L’ouverture commerciale au public attend les conditions ci-dessous.

Le contrôle de reprise à `e95582a30279fb9967b107eddc4a1c7c5f60cb8c` a retrouvé le fichier `Jobly-0.1.7-8-Public.apk` de 18940474 octets. L’empreinte SHA-256 enregistrée par GitHub, `10936a3c2a7add7bf88349ff2d465239d15a8c70e5acd088c7487689f363bb46`, correspond à celle de la [signature et de l’installation sur Android 15](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52135580014). La révision Android reste `cc318680dac68fb8fce1da22eb5e41dbaac79988`. Le déploiement Vercel actif reste `7a2bd35401e7614857d527a2d16fcd30048103e3`. Aucune nouvelle compilation, diffusion, relance de recette ou modification de production à cette reprise.

### Conditions encore nécessaires

| Périmètre | Constat et validation attendue |
|---|---|
| Hébergement | L’équipe qui héberge le domaine Jobly est toujours sur Hobby. Un accord commercial applicable ou une offre compatible avec budget autorisé est nécessaire. |
| J-075 · Confidentialité | Les articles 6 et 9 attendent les durées par finalité, l’identité, l’adresse et le courriel de confidentialité publiables. Ces mentions sont intégrées au binaire. Leur mise à jour exigera une nouvelle version signée et la vérification des consentements sur le nouveau texte. J-076 reste validé. |
| J-002 et J-015 · Administration et encaissement | Le serveur est configuré pour un titulaire désigné. Aucune identité administrateur active ni terminal marchand appairé. L’[activation](https://jobly-c0651.vercel.app/admin-setup) exige la session du titulaire avec adresse vérifiée. Les [opérations marchandes](docs/design/JOBLY-R06-20261226.md) exigent l’édition Marchand, le terminal habilité et des opérations autorisées. |
| J-074 et J-044 · Inscription et Gmail | L’inscription et la liaison Google nécessitent la confirmation par le titulaire. La configuration OAuth existe. Aucune liaison candidat ou recruteur enregistrée. Un accord Google et la réception effective du code restent à constater. |
| J-078 · Notifications | Aucun appareil enregistré. Le contrôle Firebase HTTP 204 est acquis. Une réception bilatérale sur des appareils consentants à partir de 90 % reste nécessaire avant activation générale. |

Les constats concernant les comptes proviennent de vérifications agrégées en lecture seule. Aucun courriel, reçu, numéro, code, secret ou identifiant personnel n’est collecté dans ce registre. Les preuves complètes de livraison figurent dans l’entrée suivante.

# Jobly Android Public 0.1.7 (8) · Distribution privée · 27 décembre 2026

**Binaire de distribution Android livré en privé.** Paquet `com.jobly.android`, fichier `Jobly-0.1.7-8-Public.apk`, 18940474 octets. L’édition Public exclut les permissions de réception SMS. Conserver l’édition Marchand sur le terminal de rapprochement. Aucune publication publique du binaire. L’ouverture commerciale du service reste suspendue aux conditions ci-dessous.

## Identité et installation

- Les sources Android de la [révision cc31868](https://github.com/kenzimayaka-glitch/Jobly/commit/cc318680dac68fb8fce1da22eb5e41dbaac79988) sont communes au contrôle préalable et à la signature. La révision serveur ultérieure ne modifie pas l’application. Continuité reprise à `3346746ca4a4704736511c236b725b774eb6107a`. Les 117 destinations, les matrices, les 133 contextes et les validations antérieures restent acquis.
- [Qualification Public 52134553679](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52134553679) sur Android 15. Version 8, identifiant, permissions, réception FCM déclarée, alignement, sept images, installation, changement de langue, rotations, reprise, liens, retour, démarrage à froid. Refus attendu de la clé d’essai sur la version 7. Vérification de 206 entrées communes au paquet non signé et au paquet d’essai.
- SHA-256 avant signature `283627c63a9bda947214c336f0f42b2b9a009928b9184578443d5433b6b92e9c`.
- [Signature et installation 52135580014](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52135580014) par le circuit GitHub Actions Jobly à la révision `68c907cd4f73cb22068977179cb72a1c9097648f`, édition Public seulement. Clé Jobly existante, un seul signataire, signatures v2 et v3. SHA-256 du certificat `0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a`. SHA-256 du fichier livré `10936a3c2a7add7bf88349ff2d465239d15a8c70e5acd088c7487689f363bb46`.
- Mise à jour de la version Public 7 vers 8, démarrage, réinstallation neuve et comparaison octet par octet de l’APK installé. Copie privée dans les versions non publiées de Jobly. Le lien de remise est réservé au propriétaire et aux collaborateurs habilités. Téléchargement authentifié identique et accès anonyme refusé. Aucun APK signé de cette version dans les artefacts Actions. Les cinq lanceurs temporaires de cette campagne ont été retirés après les vérifications.

## Changements depuis la dernière recette

La deuxième scène d’authentification montre le même candidat lisant une invitation sur son ordinateur. Variante créée par ImageGen à partir de la référence du personnage de la scène téléphonique. Ressource `career_scene_invitation.png`, empreinte Git `3499e21906e57a0601145f09d31fa2d87c66baf7`. Le portrait provisoire est retiré du cycle. Les six autres photos, les durées, la réduction de mouvement, le portrait de profil et le logo sont conservés. J-076 demeure validé selon la décision du propriétaire. Aucun accord utilisateur ajouté.

Le déploiement Vercel `dpl_9kiFUhvpqgaaqaJAqxbiNRQmMMD2` a mis en service la correction de la normalisation des langues dans le matching. Le [premier contrôle 52135190360](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52135190360) a donné 47/48. La route temporaire de validation Firebase répondait 401 au lieu de 404. [Google a accepté la validation sans livraison](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52135312349) avec HTTP 204 après refus de la requête anonyme. Aucun destinataire réel.

La [correction du serveur](https://github.com/kenzimayaka-glitch/Jobly/commit/7a2bd35401e7614857d527a2d16fcd30048103e3) impose une fenêtre d’une heure sur ouverture explicite. Fermeture par défaut, y compris en présence du secret antérieur. [17 tests sur 17](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52135424651) sur doubles locaux dans Actions. Déploiement `dpl_3PRzMrnWy4Di4eLaBkzzYDHdoEjj` actif sur le domaine existant `jobly-c0651.vercel.app`. [Contrôle après déploiement](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52135972252) · 48/48, dont le refus HTTP 404 de la route temporaire, le domaine et l’association Android.

## Conditions d’exploitation commerciale

- La formule Vercel de l’équipe Jobly est Hobby. [L’article 4](https://vercel.com/legal/terms) exige un cadre compatible avec l’usage commercial. Aucun abonnement souscrit.
- J-075, articles 6 et 9. L’identité légale, l’adresse professionnelle, le courriel de confidentialité et les durées de conservation n’ont pas été fournis. Les mentions existantes sont conservées. La validation des CGU reste distincte de la politique de confidentialité.
- Les relevés agrégés de JOBLY-PROD du 27 décembre confirment les protections d’accès aux statistiques, à l’audit et aux réservations. Aucun appareil enregistré, aucun compte Gmail relié dans les deux rôles, aucun administrateur actif selon le contrôle R06, aucune configuration marchande active ni aucun terminal appairé pour les deux opérateurs. L’activation des comptes et les essais de bout en bout OTP, Gmail, réception de notifications des deux rôles dès 90 %, règlement et remboursement opérateur restent distincts des simulations. La file de livraison reste désactivée. Aucun changement de secrets ou d’habilitations, aucun envoi réel ni paiement.

# Jobly Android · Navigation, paysage et accessibilité · 27 décembre 2026

**CGU J-076 · VERT.** Le propriétaire confirme avoir déjà relu et validé le texte en place. Cette décision clôt la réserve de relecture des CGU des précédentes entrées. Aucune modification du document, du contenu FR/EN ni du consentement des utilisateurs. Le fichier NativePublicPages.kt conserve son empreinte Git `1b1ecc9c0ef38e01ecdd126d2738a7b16abdefc4`. Les mentions de complément qui figurent dans les textes d’origine restent visibles. L’approbation du produit et le choix individuel de l’utilisateur sont distincts.

Reprise exacte de `86fa0ab949efc52932138dac46ec5a9e7b8fe70a` sur `qa/jobly-native-final-e575860`. [Registre actuel des réserves et vérifications](docs/design/JOBLY-NAVIGATION-86FA.tsv) · [146 empreintes d’images](docs/design/JOBLY-PAYSAGE-86FA.tsv). Les matrices précédentes conservent leur valeur historique. Aucune relance des 244 champs déjà examinés.

## Navigation et commandes

Le lanceur Android utilisait key(page) pour remplacer immédiatement l’écran. WorkspaceNavigation utilise Navigation 3 dans les espaces connectés avec la pile de destinations du rôle, y compris le périmètre institutionnel. Seules des destinations Desk sont transmises au navigateur. Les animations de translation et de fondu suivent le sens du déplacement et sont désactivées pendant l’exploration tactile et en mode réduit. L’espace de saisie en paysage est agrandi. Le sélecteur d’espace défile si les cinq choix dépassent la fenêtre.

- [Navigation 3](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52112212020) · 4/4. Pour 98 couples rôle et destination, déplacement mesuré à 80 ms de +124 px à l’aller et de −124 px au retour. Retour pendant une entrée, stabilisation, retrait de l’ancien écran et absence de déplacement en mode réduit. Les quatre accueils sont les points de retour. Le banc monte les contenus et la navigation du produit avec des lectures synthétiques.
- [Pile réelle de JoblyDesk](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52113704502) · 5/5. Cinq onglets, deux changements successifs, retour Android vers la sélection précédente puis l’accueil, annulation et fermeture de session, effacement du reçu. La recherche candidat repart de la première page sans dupliquer la requête.
- [Fournisseur d’accessibilité Android](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52114674496) · 4/4. Les 98 entrées ont reçu le focus d’accessibilité, accepté le clic Android et ouvert la destination attendue avant le retour. Une capacité d’initialisation synthétique inclut J-002. La lecture vocale n’est pas déduite de ces actions.
- [Google TalkBack 16.2](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52113636577) · J-084 vers J-076 en français clair et anglais sombre. Le lecteur a demandé la synthèse du lien puis du premier intertitre. Double appui, ouverture unique et retour système sans accord dans chacune des deux langues. Le moteur de test est silencieux et vérifie l’UID appelant. Le premier passage 52112027350 avait identifié le lien sans confirmer son ouverture. La reprise vérifie le résultat avant toute nouvelle tentative. La sonde reste réservée à la compilation debug du banc.

## Paysage et texte agrandi

Les 117 identifiants et 133 contextes ont une observation en paysage. Le registre associe chaque image à son essai et à son SHA-256. Les artefacts GitHub sont temporaires. La qualification couvre les vues observées, sans extrapolation à la lecture vocale intégrale de chaque écran ni aux opérations distantes.

- Les 102 vues de menu proviennent de la recette Navigation 3 en français sombre. Les 16 vues de détail et de partage à 200 % ont donné [20 images horizontales](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52113188217). Les prises de 52112335629 restées en portrait sont exclues.
- [Identité](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52112335539) · 6/7. Seules les 16 images horizontales des parcours terminés sont retenues. [Sélecteur](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52113761843) · 2/3. Les deux fenêtres de dialogue sont plus hautes que larges dans l’activité dont l’orientation paysage a été contrôlée. La troisième méthode a dépassé son délai. [Reprise publique](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52114867029) · 1/1 après défilement jusqu’au pied de page et contrôle de la visibilité avant activation. Les captures redondantes sont exclues.

## Version Public et distribution

[Préqualification 52114261583](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52114261583) réussie sur `572e56b432cc59d2984965e39afc0e1ab9ef79aa`. Les commits de tests suivants n’ont pas modifié les sources Android. Paquet com.jobly.android, 0.1.6 (7). SHA-256 de l’APK **non signé** `c8b99423c616e8e6c53ade25a71920ae7e45ad6854de6e647fbf8656266a0335`. Les 117 contrôles de route, les permissions Public, l’alignement, le démarrage, les rotations, la reprise, les liens et les 205 entrées du paquet ont été vérifiés sur Android 15 émulé ou par les contrôles de construction du même job. Anciennes versions 6 et 7 signées par `0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a`. Mise à jour historique 6 vers 7 réussie. Refus attendu du remplacement par une clé de test. La signature éphémère sert uniquement à l’émulateur.

**Diffusion commerciale en attente.** J-075 est le document distinct de confidentialité. Son article 9 attend les coordonnées de l’exploitant, son article 6 les durées définitives. Le bandeau des parcours d’identité conserve le portrait d’attente de la deuxième scène. Le prompt demande une invitation par courriel et une autorisation avant toute génération. Aucun changement des six photos approuvées. Les preuves synthétiques ne qualifient pas les comptes fournisseurs, le transport réel OTP, Gmail, les notifications FCM des deux rôles ni les règlements partenaires. Aucun envoi ou paiement réel.

La version 7 déjà diffusée ne constitue pas une progression de version. Un code supérieur exige une décision de version. Le [lanceur éditeur historique](https://github.com/kenzimayaka-glitch/Jobly/blob/5cc121d6/.github/workflows/jobly-publisher-016.yml) a été retiré, cible une autre révision et publiait les APK publiquement. Le workflow jobly-commercial-publisher.yml contrôle le contrat uniquement. La diffusion privée requiert un lanceur Jobly habilité à signer le candidat épinglé, une vérification du certificat, le contrôle de l’installation sur la version 7 et une remise privée. Aucune indisponibilité de clé n’est déduite de l’absence du lanceur. Aucun accès à la clé éditeur, changement de protection ou publication d’APK.




# Jobly Android · Consentement, accessibilité et intégrité · 27 décembre 2026

Départ `5ced676c6c62bd1e7fae1a395329318e61af1f80`. [Registre des variantes par ID](docs/design/JOBLY-VARIANTES-5CED.tsv) · [Empreintes des observations](docs/design/JOBLY-RENDUS-5CED.tsv) · [États antérieurs préservés](docs/design/JOBLY-MATRICE-C50.tsv). La base reste à 133 combinaisons pour 117 destinations, 203 observations et 41 cas sans objet. Les 459 captures et la préqualification 52098104823 restent attachées à leurs révisions.

## Consentement

Dans J-084 et J-074, « En continuant vous acceptez les conditions générales d'utilisation » ouvre J-076. Le retour, le refus, la saisie et la simple lecture ne valent pas acceptation. Le choix est indépendant de la confidentialité J-075. Les écrans reprennent les neuf sections Jobly du 11 septembre 2026, en français et en anglais. L’inscription exige les deux accords pour demander le code puis vérifie leur présence à la confirmation. Un changement d’adresse réinitialise les accords. La connexion exige un choix explicite, efface le mot de passe après refus et invalide le choix après échec ou changement d’espace. Un reçu en mémoire associe UUID, langue, horodatage local et empreinte SHA-256 du texte à la session de connexion réussie. Il disparaît à la fermeture. Pour l’inscription, le reçu reste limité au parcours. Aucune attestation serveur, aucun historique opposable ni consentement rétroactif.

Les mentions d’éditeur et de confidentialité du texte source restent incomplètes. Le nom légal, l’adresse, le contact de confidentialité, les durées et le droit applicable nécessitent le libellé approuvé. Aucune identité déduite de la marque. J-075 et J-076 restent ouverts sur ce point.

## Comparaison à la direction artistique

- [Première lecture des variantes et des droits](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52099651558) sur `8203498516b7c1f81fbb93bbbdc4a2117e7b09bf`, 18 tests et 99 images. À 200 %, le bandeau occupait 224 dp au-dessus de la saisie, certains libellés de J-057 laissaient une lettre isolée et J-089 exposait PAYABLE. Le bandeau passe à 84 dp dès 150 %, les cinq destinations gardent leur intitulé complet pour les lecteurs d’écran et le statut devient « À verser » ou « Payable ». Les 28 mesures du premier passage allaient de 98 à 463 ms entre geste et présence de la cible sur émulateur. Elles incluent l’attente du banc et ne mesurent pas la fluidité.
- [Choix, OTP et portrait](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52099897941) sur `942c78bafcd4f1427da1694a856f6cc9557c778e`, 17 tests et 61 images. Référence 03, saisie vers 0,45–2,25 s, orbite vers 2,71–4,06 s puis convergence vers 4,51–4,96 s. La confirmation native condense le mouvement en 650 ms après réponse. Les prises à 64, 240 et 480 ms montrent anneau puis coche, la réduction donne immédiatement la coche. Le refus précède le succès simulé. Les prises isolées du composant ne prouvent pas tout le parcours de retour par courriel.
- Références 08, 13 et 14, portrait fourni réservé au banc. Déplacement mesuré de 12, 6 et 0 px pour 252, 126 et 0 px de défilement, nul avec réduction. À 200 %, le portrait reste à droite et les actions précèdent l’image verticalement. [Galerie et apparition](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52100322724) sur `2a9710645dd2e14f447e79a339f1ee42cd004922`, trois tests. Les images de l’apparition confirment l’entrée progressive. Sélection synthétique via le registre d’activité, lecture d’un JPEG par Android, recadrage, zoom, annulation, suppression. Le cadrage du produit a été conservé. Les quatorze prises identiques du premier cycle du bandeau sont exclues.
- Accès isolés via le transport de test, avec les règles de session natives. Lecture autorisée puis 403 et refus de rôle sur J-004, J-090, J-107, J-116. J-066 et J-067 vérifient l’appartenance et excluent les accès entreprise, comptes et boîte de réception avant requête. J-093 passe de valide à indisponible puis expiré. Ces contrôles ne qualifient ni la sécurité du serveur ni les comptes de production.

- [Cycle corrigé du banc](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52101027752). Les quatorze prises distinctes montrent deux phrases par scène, alternance candidat jaune et recruteur bleu, choix de carrière, invitation, entretien, réponse, signature, félicitations et progression. Les changements de phrase sont espacés de 2,5 s et ceux de scène de 5 s. Le portrait générique de la deuxième scène ne représente pas une invitation par courriel. Il reste à intégrer la photographie validée. La photographie d’appel téléphonique ne convient pas.
- [Lecture des dossiers](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52101313092) et [liens partagés](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52101202366). J-024, J-051 à J-053, J-061 et J-064 donnent des valeurs de lecture seules. J-056, J-094, J-099 et J-112 montrent le document autorisé puis son retrait après révocation. Les premières images sombres sans la surface de l’application sont exclues. Après correction de l’import manquant de 52102273054, les [20 cas sombres](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52102718729) ont réussi avec le fond Material.
- [24 vues de détail](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52101426119). J-018 avait un séparateur orphelin. Seules les quatre nouvelles images avec la date explicitement indisponible figurent dans le registre. Les autres détails distinguent le statut du compte, le dossier à actualiser, la source du lien, le canal PDF et le titre du profil visible.
- [168 vues candidat](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52104185203) et [208 vues des autres rôles](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52104185108) après correction de l’ordre de préparation 52103813558 et 52103813536. Les titres et contrôles changent de langue et de contraste, les cartes à 70/100 conservent leur unité et les formulaires longs dépassent le premier écran. Le banc présente le contenu dans une surface native avec titre et données synthétiques. Il ne vérifie pas toute la navigation.
- Les émulateurs de 52100760014, 52100902228 et 52101083925 ont disparu avant export. Après limitation de l’attente ADB et passage à ANGLE logiciel, [52106291221](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52106291221) a réussi six méthodes sur douze, dont les quatre parcours des tableaux de bord et les deux activations FR. Les six autres exigeaient un déplacement alors que la plage de défilement était nulle. [Reprise ciblée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52107297943) réussie, six sur six. Le test vérifie soit un déplacement positif soit une plage nulle, un titre et une action visibles avec 48 dp minimum.
- [Inscription et connexion](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52106389568), huit sur huit. [Pages publiques et changement d’espace](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52106882064), quatre sur quatre. Pour J-060, la capture de l’activité omettait la boîte de dialogue. Les [quatre images de la fenêtre](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52107669169) montrent les cinq choix et Fermer.

## Limites par destination

Le registre contient 681 références d’images avec SHA-256, dont des prises successives des mêmes écrans. Chaque ligne des 133 combinaisons a au moins une vue par couple langue et thème à 200 %. Les colonnes chiffrées comptent les prises, sans multiplier les cas fonctionnels. Les artefacts d’images sur GitHub sont temporaires. Le registre conserve leurs empreintes après expiration. J-026 est représenté par la réponse du formulaire associé, J-060 par le choix des espaces, J-081 par le formulaire après vérification et J-093 par la saisie du pass. Ne pas assimiler ces images à des ouvertures externes.

La dernière colonne donne les réserves internes par ID et l’intention à vérifier est celle de la colonne de référence. Une image fixe ne démontre ni la transition inverse interrompue, ni le parcours TalkBack complet, ni le paysage. Les contrôles ponctuels du bandeau, du portrait et de la confirmation ne clôturent pas ces exigences pour les 117 destinations. Les textes et la scène d’invitation restent séparés des comptes fournisseurs. La qualification commerciale reste ouverte.

## Intégrité et prérequis de signature

[Préqualification 52101528542](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52101528542) sur `ef2162dc50de4d310768077ab10597860f52efed`. Arbre `apps/android/app/src/main` avant correction de J-018, `d6523279ec06f05c928e8ea02fb98a164a96213b`. Le premier passage 52100760108 s’était arrêté sur le format de sortie du certificat après la construction. Les deux constructions Public 0.1.6 (7) non signées donnent le même SHA-256 `e76302a7a533193a16ca54bbe9bb6dea829ecd32462219396ba3020e680448db`.

Après le correctif J-018, la [vérification du candidat](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52102877210) et [les quatre contrôles de date](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52102877244) ont réussi sur la même révision `bd5a514bc5d175ba16fbec79c844362888b8808a`. Arbre applicatif `c2a3a7861b2d90f3d407df49c5429d7a6d2eaaaf`, inchangé dans les commits de recette suivants. SHA-256 non signé `b2a84d636f8112e951b65330171afb8452cdcd8617097ad743e5f9e5fe36e7b3`. Aucun APK de recette diffusé.

117 routes dont 86 menus et 31 hors menu, rôle inconnu refusé. Sur émulateur Android 15, contrôle des signatures et empreintes des anciennes versions, installation 0.1.5 (6) puis mise à jour 0.1.6 (7), rejet INSTALL_FAILED_UPDATE_INCOMPATIBLE pour le remplacement par la clé temporaire. Après désinstallation, démarrage isolé, rotations, reprise, liens juridiques, retour système, conservation de la recommandation puis redémarrage à froid. Concordance des 205 entrées APK. Certificat des deux anciennes versions uniquement, SHA-256 `0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a`.

Le lanceur historique [jobly-publisher-016.yml](https://github.com/kenzimayaka-glitch/Jobly/blob/5cc121d6/.github/workflows/jobly-publisher-016.yml) exigeait la branche `qa/jobly-commercial-20261225`, le marqueur `[publisher-016]` et les empreintes de la révision `0b679faaf8a5251ceae0d11393fe6966cb73a136`, puis publiait les deux APK en préversion publique. Il a été retiré. Le contrat `jobly-commercial-publisher.yml` ne signe pas ce candidat. Aucun déclenchement, changement de secret ou de protection. Il faut un canal éditeur Jobly autorisé à conserver le résultat privé, lié à la révision finale et à ses empreintes approuvées. La version 7 est déjà diffusée. Conserver cette version pour les contrôles et obtenir la version autorisée pour une mise à jour supérieure, puis vérifier le certificat, l’installation sur la 7 et l’intégrité de l’APK effectivement signé. La variante Marchand n’est pas qualifiée par cette recette Public.

## Validations externes distinctes

Comptes de recette habilités et droits serveur par rôle, OTP et reprise depuis le fournisseur de messagerie, autorisations Gmail, notifications FCM de bout en bout pour les deux rôles à partir de 90 %, droits des liens signés et règlement partenaire si activé. Les données injectées, refus simulés et contrôles de configuration ne prouvent aucune livraison fournisseur. Aucun paiement ou envoi réel. La photo d’invitation par courriel et les mentions juridiques relèvent de l’approbation du contenu Jobly.


# Jobly Android · Reprise des états incomplets · 27 décembre 2026

Départ `307cfc121aa3ef39ded306aa22d801a08fdbcacb` sur `qa/jobly-native-final-e575860`. [Matrice écran, état et rôle](docs/design/JOBLY-MATRICE-C50.tsv). La révision conserve les 133 lignes, les 117 destinations, les références aux 442 rendus initiaux et les 267 captures de C50. Les campagnes historiques et la [préqualification 52089261919](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52089261919) restent rattachées à leurs révisions.

## Lecture des preuves

Les 244 champs initialement marqués « Non établi » ont été examinés individuellement. Sur les 47 chargements, 34 erreurs ou refus, 84 états vides, 47 situations hors connexion et 32 reprises, 41 champs sont sans objet avec motif dans la cellule. Les 203 autres décrivent l’observation ou la limite exacte. 37 reprennent un état sans données visible dans les anciens rendus. Un champ indisponible, un total nul et une liste vide restent distincts. Les écrans d’un document unitaire renvoient à l’erreur pour un objet absent. La vérification hors connexion de J-093 porte sur l’état injecté dans le composant. Elle ne qualifie pas le service de pass.

Les recettes complémentaires concernent 57 lignes. La matrice retient 192 nouvelles captures sur 55 lignes. J-058 et J-059 ajoutent des assertions de navigation aux images existantes. La colonne de comparaison antérieure reste attachée aux maquettes et rendus précédents. Les tests figurent sous `scripts/release/{alternate307,files307,forms307,proof307,motion307}`. Leurs lanceurs temporaires sont consultables sur les commits cités.

Les noms des fichiers et leurs SHA-256 sont dans le même ordre. Les ZIP temporaires GitHub ont été vérifiés par rapport à leur empreinte avant lecture. Les liens vers les recettes identifient les travaux même après expiration des fichiers. Les captures de fenêtre ne reproduisent pas les boîtes de dialogue séparées. Les actions de confirmation reposent sur les assertions Compose et les requêtes vérifiées dans le transport en mémoire. Les essais ne valent ni transaction, ni envoi Gmail, push ou SMS, ni habilitation de compte.

## Correctifs et qualification

- [Profil, CV, candidatures et administration](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52091052870) · 17/17 sur `1ca34cce78a0327afb271d1e091dbdcc2e824dd8`. CV renseigné, accès au profil, modification du titre, intérêt à 91 % et décision d’entretien. Les tableaux de bord distinguent le zéro de l’absence de données.
- [Mouvement et données absentes](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52091973597) · 7/7 sur `fdb874eeb4017803940971aed5dbd5124064af72`. Transition de 20 à 91 % à identifiant constant. À 96 ms de l’horloge Compose, la jauge animée est intermédiaire et la jauge à mouvement réduit a déjà les pixels observés à 416 ms. Balayages tactiles simulés dans les deux sens sur les textes légaux et retour local vérifié sur quatre documents. Les anciennes preuves de retour AndroidX restent distinctes d’un geste physique.
- [Identité et progression](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52093942650) · 6/7 sur `afc3b7f4f3c81189970193d2319f32f2c2b8e758` après arrêt graphique [52091588008](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52091588008) et délai dépassé [52092252242](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52092252242). J-014 n’indiquait pas l’attente. J-081 disait à la fois que le profil était enregistré et que l’inscription était incertaine.
- [Reprise des états corrigés](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52095314862) · 3/3 sur `0c3cf55f0eb6a73ec293e90c570841f8e36faa68`. J-014 affiche la progression pendant la création, J-018 pendant la désactivation. Pour J-081, la réponse distingue la sauvegarde du contrôle d’identité. La relance simule une écriture unique et deux lectures. Les anciennes captures contradictoires sont exclues du verdict.
- [Dossiers et messages](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52096687434) · 6/6 sur `fb0c891bfe4e528a72f7cdc1e51c5b7842ae9336` après interruption [52091147726](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52091147726). J-024, J-053 et J-061 affichent l’attente et proposent une nouvelle lecture après coupure. J-024 distingue un échec de lecture d’un envoi incertain. L’annulation ne déclenche aucun envoi et la perte du reçu simulé ne propose aucun renvoi. Relecture du dossier J-051 et de l’avis J-052.
- [Formulaires et espaces](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52096973734) · 24/24 sur `ab097d9a6cd6770d604e35b93ea0b34931db787e`. La première [exécution](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52091416712) s’est arrêtée après quinze méthodes terminées sans export. Le banc vérifie directement les indicateurs déjà visibles. Les vues sans export ont été contrôlées dans le thème complémentaire. Les scénarios couvrent cinq formulaires J’IA, les changements d’espace et la purge du secret, les offres et le profil public, le suivi de paiement en lecture seule et la conservation du brouillon.
- [Publication et vues sans données](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52098104816) · 6/6 sur `f0b06bf14cbae60fc2bccdd05419d7ff605c897a`. J-062 annonçait un envoi non confirmé pendant la requête. Les deux rôles ont maintenant une indication d’attente, puis un avertissement en cas de coupure. Le déverrouillage demande une vérification explicite et ne renvoie rien. Quatre états sans données ont été repris sur la surface sombre du thème.

## Candidat Public

[Préqualification après reprise de lecture](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52091587916), puis [après correction de J-014 et J-081](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52095314933) et [après correction de J-062](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52098104823) sur `f0b06bf14cbae60fc2bccdd05419d7ff605c897a`. Arbre Git de `apps/android/app/src/main` à `e7c72176cff40a7e3b36d63a0af9117cb526ff27`. Paquet `com.jobly.android` 0.1.6 (7). Les 117 contrôles du registre passent, dont 86 entrées de menus et 31 hors menus. Les 205 entrées applicatives du candidat et du paquet installé sur Android 15 concordent. SHA-256 du candidat **non signé** `b701992ef8ec03a54b6a7c8ed500f0fce47dfdd78c42735ac633948cfb15b6ca`. Empreinte du certificat éditeur attendu `0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a`. Le test emploie un certificat éphémère distinct. Aucune clé éditeur lue, aucun APK publié. Toute recompilation requiert son propre contrôle d’empreinte.

La matrice ne certifie pas toutes les combinaisons de langue, taille, thème, lecteur d’écran ou cadence vidéo. La version Marchand et les comptes fournisseurs ne sont pas qualifiés par cette passe. Les textes J-075/J-076 exigent encore les mentions juridiques approuvées, le contact de confidentialité, les durées de conservation et le droit applicable. Voir les [réserves de commercialisation](docs/design/JOBLY-CORRECTIFS-20261226.md). Aucun changement d’hébergement, de migration, de secret ni de workflow partagé. Les lanceurs isolés sont retirés après les recettes.

# Jobly Android · États et reprise · 27 décembre 2026

[Couverture des 117 destinations par état et rôle](docs/design/JOBLY-MATRICE-C50.tsv) · [Planche des incidents réseau](docs/design/JOBLY-C50-RESEAU.jpg) · [Code Android préqualifié](https://github.com/kenzimayaka-glitch/Jobly/tree/04a909b57fafa855b678140423cffaeafa975926/apps/android)

Reprise depuis `c50e18befdc14a00ec5b0de00f0de1d29d6dcaa5` sur `qa/jobly-native-final-e575860`. Les [49 parcours, 51 scénarios de rendu et 19 contrôles de correspondance](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52086137781) restent attachés à leur révision. Les trois vues de sélection du profil et les deux registres antérieurs sont conservés.

## Lecture de la matrice

Les 133 lignes couvrent 102 combinaisons de rôles et de destinations de menu et 31 scénarios particuliers. La colonne de comparaison décrit la vue ou le comportement confronté au repère du prompt maître. Les images ne mesurent pas le rythme du mouvement. « Non établi » signifie qu’aucune preuve spécifique n’est attribuée à cette case. Certains formulaires locaux n’ont pas de chargement réseau initial.

- [États, cycle des candidatures et retour AndroidX](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52088203688) · 10/10 sur `e5a1f246a8a26c9b92944f24b714b6368492deee`. Sur 78 couples de destination et de rôle, lecture suspendue, perte de connexion simulée, HTTP 503 puis nouvelle lecture réussie. Français clair pour Talent et administration, anglais sombre pour recruteur et partenaire, animations réduites. Les 267 JPEG ont été décodés et rapprochés des écrans. Les 33 vues vides complètent les 234 vues de chargement et d’erreur. Les 103 contenus distincts ont été examinés sur planches après dédoublonnage. Archive temporaire `17967542153`, SHA-256 `bbc17c2d23087ddb312b143110289adb21cdd314b89cf0090dff659c1284a465`.
- Deux sessions Android avec transport partagé en mémoire ont exercé brouillon, publication, préparation et affichage, candidature, relecture du reçu unique, comptage et lecture de la décision, entretien ou refus. Les accès croisés sont bloqués. Le retour annulé puis validé utilise le répartiteur AndroidX. Le filtre et la recherche sont restaurés dans la même session, puis effacés à la déconnexion. Aucun paiement, contact utilisateur, push ou courriel.
- [Indicateurs et liens](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52088550615) · Six tests réussis sur sept, dont les trois tableaux de bord. Un objet reçu sans liste de postes provoquait une exception J-094. Les listes sont désormais contrôlées avant affichage ou accès au PDF. [Reprise des liens](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52089261923) · 5/5. Une coupure conserve la saisie. Une réponse incomplète, une liste vide et un lien révoqué restent distincts.
- [États locaux](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52089385103) · Les profils partenaire et administrateur ont réussi. Le test des deux autres profils recherchait une action avant d’ouvrir son formulaire. [Reprise ciblée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52090067558) · 2/2 pour Talent et recruteur, 20 combinaisons de page et rôle contrôlées au total sur les quatre profils. Le transport refuse tout appel après la connexion de test.

Les tests de matrice utilisent le banc temporaire de [cette recette Jobly](https://github.com/kenzimayaka-glitch/Jobly/blob/e5a1f246a8a26c9b92944f24b714b6368492deee/.github/workflows/jobly-states-c50.yml). Il génère le collecteur des captures et rend la fixture de lecture accessible dans le seul jeu de tests. Les lanceurs temporaires ont été retirés. Les résultats ne s’additionnent pas en un pourcentage de conformité.

## Préparation à la signature

[Qualification Public Android 15](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52089261919) réussie sur `04a909b57fafa855b678140423cffaeafa975926`, après le correctif de J-094. Arbre Git applicatif `apps/android/app/src/main` à `6bc1cbe87c245a192bc17a9cfd80d0daf7bea00b`. Le paquet `com.jobly.android` reste en 0.1.6 (7). Build optimisé, contrôle d’alignement, installation, reprise au premier plan, rotation et liens sur émulateur isolé. Les 205 entrées applicatives concordent entre le candidat et le paquet de test. SHA-256 du candidat **non signé** `ac4bb060520943483844b5db2a35ef94bb96c8c82f864eeb39e7d43b55377538`. Certificat éditeur attendu `0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a`.

Le contrôle préalable a vérifié le refus sans magasin de clés. La clé officielle n’a pas été lue. Seule une identité éphémère a servi à l’émulateur. Aucun APK exporté. L’empreinte documente cette compilation. Toute nouvelle compilation exige de vérifier son empreinte propre et de tester la mise à jour après signature. Les versions Web, Vercel, les migrations, les secrets et les workflows communs sont inchangés.

La diffusion commerciale reste suspendue. Les cellules sans preuve, la chronométrie des animations et des gestes physiques, les variantes de taille, les parcours de comptes habilités et les réserves externes indiquées ci-dessous restent distincts de la préqualification. La version Marchand n’a pas été requalifiée dans cette passe.

---



# Jobly Android · Parcours et correspondances du 27 décembre 2026

[Sources contrôlées 12c43781](https://github.com/kenzimayaka-glitch/Jobly/commit/12c4378120b50f06638ff7aee548c494bc8ee0f6) · [Campagne GitHub Actions Jobly](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52086137781) · [Registre et empreintes](docs/design/JOBLY-117-12c43781.tsv) · [Registre précédent conservé](docs/design/JOBLY-117-e575.tsv)

Branche `qa/jobly-native-final-e575860`. Reprise depuis `1ec6f2d858998f992b9154539cca62ba3a0f6502`. Les trois tâches ont réussi sur la même révision. Les deux workflows temporaires sont retirés après recette. La clé, le paquet et les versions n’ont pas changé. Aucune signature, mise en production ou distribution de cette révision.

## Preuves disponibles

| Périmètre | Vérification |
|---|---|
| [Parcours Android 15](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52086137781/job/161053912896) | 49 tests instrumentés réussis sur émulateur hors réseau, dont inscription, clavier, code de récupération masqué, accueil Talent, mouvements réduits, accessibilité de la jauge, rôles, candidature et reçu, boîte recruteur, retour de pertinence et révocation des alertes. Les transports de test sont simulés. |
| [Rendus Android 15](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52086137781/job/161053912497) | 51 scénarios de rendu et validations du registre de 117 destinations. 442 JPEG décodés dont 408 sur 102 couples de rôle et de destination de menu en français et anglais, clair et sombre. Au moins une image diffère sur 30 destinations, y compris des horodatages variables. Inspection des planches ciblées. Les trois captures J-060, J-065 et J-086 confirment le profil sélectionné et le mot de passe effacé. Archive temporaire `17967036424`, SHA-256 `a80172a9201fccac39260b57a7d20b0f42f0501f5dfcd76f192d9627b94ac4b9`. |
| [Calcul et alertes simulées](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52086137781/job/161053913025) | 19 tests Node réussis. Fonctions de score et de décision du produit, offre et profils synthétiques, base simulée, aucun envoi. À 89 et 89,5 %, aucun destinataire même si 89,5 s’affiche 90. À 90 et 91 %, les deux destinataires sont sélectionnés si les droits sont réunis. Révocation, profil masqué, transfert de l’offre et candidature existante contrôlés. Le contenu de l’écran verrouillé est testé séparément. |

## Corrections et limites

L’[échec initial](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52085620088) a révélé que le traitement des accents supprimait des lettres du code de langue. Le critère français manquait aux calculs et un profil prévu à 90 obtenait 88,89. La correction du module de langue consommé par les API est validée hors production pour fr, en, es, pt, ar et sw. Une langue requise non renseignée bloque la recommandation même si le score affiché atteint 100 %. Les trois erreurs de compilation du test de saisie ont été corrigées en séparant les actions de clavier et les assertions.

Le détail des offres reprend le score, traduit les motifs connus et distingue une note absente de zéro. Une source indisponible masque ses suggestions obsolètes. Les listes sans résultat présentent des indications adaptées au parcours. L’accueil Talent conserve cinq onglets et applique les préférences de mouvement et de lecture aux animations. Le clavier ne soumet pas les formulaires de sa propre initiative.

Ces preuves ne couvrent pas chaque état de chaque destination en situation connectée. Les 31 destinations hors menu ne disposent pas toutes de quatre variantes. La fidélité de chaque transition aux 24 références, les 116 apparences de J’IA, la voix et les parcours complets avec comptes habilités restent à établir. Les réserves externes et la signature officielle sont suivies séparément ci-dessous. Aucune écriture en production, notification, transaction ou modification de l’hébergement.

---



# Jobly Android · Qualification ciblée du 27 décembre 2026

**Diffusion suspendue.** Aucun APK issu de cette révision. La branche `qa/jobly-native-final-e575860` part de [la continuité commerciale e5758609](https://github.com/kenzimayaka-glitch/Jobly/commit/e5758609716f42175e562bd2019c4984e94e4f0e). Le chantier antérieur de récupération reste intact. La révision Android [d90ebbb5](https://github.com/kenzimayaka-glitch/Jobly/commit/d90ebbb5bdb2732580bf55bd9a3b39382b8e76c1) modifie les cinq onglets, les commandes des alertes et la collecte des rendus. Le commit [a6e3d889](https://github.com/kenzimayaka-glitch/Jobly/commit/a6e3d8892487baef509e2cd3df1f51e234abccdc) ajoute uniquement la recette voisine.

## Ce que prouvent les Actions Jobly

Les sept campagnes déclenchées sur [0b679faa](https://github.com/kenzimayaka-glitch/Jobly/commit/0b679faaf8a5251ceae0d11393fe6966cb73a136) ont réussi. Contrôle des statuts GitHub et des jobs de [non-régression](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51970955923) et de [rendu](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51970955980). Les trois jobs de [signature et publication](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51972040703) sur `5cc121d6a9ec57521281699dd7d983217fa39e1a` ont réussi. Ces preuves concernent uniquement la 0.1.6 (7). Le lanceur ponctuel a été retiré au commit suivant. Certificat SHA-256 attendu dans ce lanceur et le [registre R06](docs/design/JOBLY-R06-20261226.md) `0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a`. Aucun accès à la clé. Versions et éditions inchangées.

D’après la continuité précédente, Vercel `a4dcb6c3`, ai-core v11 et les migrations `20261226075605` et `20261226075609` sont acquis. Aucun redéploiement, aucune migration rejouée et aucune vérification en production durant cette reprise.

## Qualification Android ciblée

Le [registre du 27 décembre](docs/design/JOBLY-117-e575.tsv) lie chaque destination à ses tests et aux empreintes des rendus dans le même ordre que les fichiers. Les archives de cette passe sont temporaires. Les données sont fictives et l’émulateur est hors ligne.

| Contrôle | Preuve et portée |
|---|---|
| [Rendus et commandes](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52083216932) | 51 scénarios de rendu et quatre tests supplémentaires. Les cinq onglets ont été exercés à 320 dp et 200 % de texte en français clair et anglais sombre, avec contrôles de sélection et de dimensions minimales. Les deux tests d’état des alertes couvrent le consentement, la liaison et la permission. Le comportement des infobulles sous TalkBack reste à observer. |
| [Régression ciblée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52083620860) | 9 tests réussis sur la navigation principale, l’accueil Talent et le retrait des alertes, dont le retour tardif après révocation. La modification du banc de capture a aussi déclenché [une répétition automatique](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52084436186), exclue du total. Aucun envoi à un utilisateur. |
| [Captures des profils](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52084436179) | 3/3 sur Android 15. Les nouvelles captures montrent respectivement Recruiter, Institution et Partner, mot de passe effacé. Archive `17965648900`, SHA-256 `963fd09abd8fccbbad63ea2873454e2e607b0db97551a3ebe1a1277b8cb545ef`. |

L’archive initiale `17965647837`, SHA-256 `c9c7a04333a6280f4dbf7cc528bd46056f16942cfa93c06ed64940ac82407e14`, contient 442 JPEG décodés. Les planches ont été examinées par langue et par thème. Les 86 destinations de menu représentent 102 combinaisons de rôle et de destination, chacune rendue en français et en anglais, en clair et en sombre, soit 408 images. Les 34 autres images portent sur des parcours particuliers ou des vues supplémentaires. Plusieurs états restreints, listes vides et réponses hors réseau n’établissent pas le résultat attendu avec des comptes actifs.

Les captures initiales J-060, J-065 et J-086 ont été écartées parce qu’un dialogue du lanceur Android Quickstep masquait le sélecteur. [Révision du banc](https://github.com/kenzimayaka-glitch/Jobly/commit/79be006c22e66d36f51283d32e8ae25d399279da) pour saisir uniquement la fenêtre de l’application après le choix et le contrôle de l’effacement du mot de passe. Aucun changement de code applicatif entre ces campagnes.

## Relecture des références de mouvement

Revue par échantillonnage de 254 images extraites des 24 vidéos du [registre](docs/design/JOBLY-BULKS-20261224.md), rapprochées de leurs préfixes SHA-256. Dix images supplémentaires de la boucle de sept secondes montrent trois compositions sombres avec touches jaunes. Ces observations guident les contrôles. Elles ne prouvent ni les durées ni la fluidité de Jobly.

| Références | Comportements à vérifier sur Android |
|---|---|
| 01, 02 | Offres. Grille stable pendant le chargement, calques d’aperçu, favori rempli après confirmation, recherche déployée, menu ancré et bouton de progression. |
| 03, 04, 05 | Accès et édition. Aligner les cases OTP, réserver la convergence au succès, rendre le balayage réversible, associer la disparition d’une ligne à sa suppression confirmée. |
| 06, 07, 08 | Profil stable au retour, thème conservé, carte avec fiche basse et jalons. Distinguer les cinq onglets, les segments locaux et la pile de détail. |
| 09, 10 | Sur petit écran, adapter les colonnes ATS et conserver le lien entre les rappels et leur calendrier. |
| 11, 12, 15 | Pass et justificatifs. Conserver le contexte de lecture lors du scan. Afficher le récapitulatif avant QR et garder le reçu accessible au retour. |
| 13, 14, 16 | Carrière. Donner un libellé à chaque compteur, anneau et courbe. Maintenir le sujet pendant les transitions avec un titre court. |
| 17, 18 | Relances et missions. Distinguer l’intention d’envoyer du consentement, puis du résultat. Préserver les saisies entre scan, formulaire, carte et rédaction. |
| 19, 20, 21 | Profil et portfolio. Vérifier contraste, rapport entre portrait et texte, stabilité de l’action et accès à l’agenda. |
| 22, 23, 24 | Justificatif de parcours, agrandissement de la photo puis retour à la liste filtrée, quantités et suivi liés aux événements reçus. Aucun ajout de NFC sans prise en charge métier. |

## Réserves de lancement

Le [registre des réserves](docs/design/JOBLY-REPRISE-20261226.md) doit être lu avec les mises à jour R06 et R10 ci-dessous. Restent à documenter l’activation hébergée R01, le cycle d’offre R02, la réception et le retrait sur compte pilote R03, les droits intersessions et les mentions approuvées R04, les circuits marchands autorisés R06, les consentements et fournisseurs Gmail et J’IA R07 et la couverture visuelle et fonctionnelle R08. Confirmer la compatibilité commerciale de l’hébergement existant avant ouverture. R11 reste indépendant des travaux internes. Aucun paiement, envoi ni changement d’accès.

---
# Jobly Android 0.1.6 (7) · 26 décembre 2026

[Audit des 117 destinations et planches Android](docs/design/JOBLY-117-016.md) · [Contrôles et publication](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51972040703) · Sources `0b679faa`.

Installer **une seule édition par téléphone**. Les deux sont des préversions de Jobly Android 0.1.6 (7), signées par le même éditeur pour le paquet com.jobly.android.

- [Jobly-0.1.6-7-Public.apk](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.6-7/Jobly-0.1.6-7-Public.apk) pour les utilisateurs. Les paiements restent disponibles. La réception automatique des SMS marchands est absente de cette édition.
- [Jobly-0.1.6-7-Marchand.apk](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.6-7/Jobly-0.1.6-7-Marchand.apk) pour le terminal autorisé avec SIM marchande. Cette édition comporte la réception SMS. La remplacer par Public interrompt cette fonction.

Les deux mises à jour depuis la 0.1.5 puis le lancement ont réussi sur Android 15 émulé. Téléchargements publics contrôlés avec [SHA256SUMS.txt](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.6-7/SHA256SUMS.txt).

| Fichier | SHA-256 |
|---|---|
| Jobly-0.1.6-7-Public.apk | `3264a8a73e27d204355c68b74e2315d10f3afe92ab82b618c79b464453be4962` |
| Jobly-0.1.6-7-Marchand.apk | `580684331043815bda40ff6a8bf396dc14e02b20019d143664116541f9c8eef8` |

**Play Protect.** Le manifeste Public ne demande ni réception ni lecture des SMS, ni écoute des notifications ou service d’accessibilité. L’édition Marchand conserve RECEIVE_SMS. Selon le marché, cette autorisation peut entraîner un blocage pour une installation depuis Internet. Voir les [consignes Google](https://developers.google.com/android/play-protect/warning-dev-guidance?hl=fr). Aucune décision de Play Protect sur téléphone certifié n’a été observée. Laisser la protection active.

**Diffusion commerciale en attente.** Les sept réserves antérieures ne sont pas toutes levées. Les captures en environnement isolé ne valent pas validation sur comptes actifs. Aucun paiement réel ni modification de la production serveur pendant cette passe.

---

## Historique antérieur à la 0.1.6

# Jobly Android 0.1.5 (6) · 26 décembre 2026

[Jobly-0.1.5-6-signe.apk](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.5-6/Jobly-0.1.5-6-signe.apk) · [SHA256SUMS.txt](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.5-6/SHA256SUMS.txt) · [Préversion GitHub](https://github.com/kenzimayaka-glitch/Jobly/releases/tag/jobly-android-v0.1.5-6)

La 0.1.5 remplace la 0.1.4 pour la recette Android. Sur Android 15 émulé, la mise à jour depuis la 0.1.4 signée et le démarrage ont réussi. Le téléchargement public a été contrôlé. Empreinte SHA-256 de l’APK signé `76558950edbc99a2b13a0b7f2f80a957c714fe68ed32d36abf79d29d558e9a93`.

La qualification commerciale reste ouverte. Les sept réserves antérieures restent à suivre, dont la recette sur SIM marchandes MTN et Orange.

[Rendus, changements et preuves de la 0.1.5](docs/design/JOBLY-AUTH-015-20261226.md)

---

## Historique de la 0.1.4

# JOBLY · 26 décembre 2026 · Android 0.1.4 (5) et Mobile Money

[Télécharger Jobly-0.1.4-5-signe.apk](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.4-5/Jobly-0.1.4-5-signe.apk) · [Préversion GitHub](https://github.com/kenzimayaka-glitch/Jobly/releases/tag/jobly-android-v0.1.4-5) · [SHA256SUMS.txt](https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.4-5/SHA256SUMS.txt)

Sur Android, ouvrir le fichier APK téléchargé et confirmer l’installation. Si Android le demande, autoriser temporairement cette source, puis retirer l’autorisation après installation. En cas de conflit avec une ancienne signature, préserver les données avant toute désinstallation.

Le [contrôle de publication](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51961802972) a téléchargé le fichier sans authentification et confirmé son empreinte SHA-256 `5d40bff7f93216bae784ed2e08c9159689ed96ae3680e775f96c48ad9e818207`. La préversion publique conserve le binaire signé du commit Android `10f19097`. La qualification commerciale reste ouverte.

**Diffusion commerciale en attente.** [Preuves et reprise de R06](docs/design/JOBLY-R06-20261226.md). Le candidat utilise les sources `10f19097`. Les deux vérifications complémentaires sont vertes au dernier passage. La nouvelle clé est adoptée. L’APK signé v2 et v3 est vérifié et l’association du domaine a été mise à jour. Les anciens kits de signature sont obsolètes.

- [Android](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51956973750) · 278/278. Les 13 tests dédiés à l’appairage et les deux simulations SMS ont réussi sur émulateur.
- Production · 31 contrôles sur le domaine. La configuration sur les SIM marchandes et la recette réelle MTN et Orange restent à confirmer. Les sections suivantes sont historiques.

---

# JOBLY · 26 décembre 2026 · Correctifs Android 0.1.3 (4) et serveur

**Les sept points techniques du contre-audit ont été traités. La diffusion commerciale reste suspendue.** [Correctifs, justificatifs GitHub et conditions de levée](docs/design/JOBLY-CORRECTIFS-20261226.md).

- Serveur Vercel `a4dcb6c3` en production. Contrats 319/319, API 60/60, contrôles métier 44/44 et domaine 28/28. Migrations et ai-core v11 inchangés. Aucun débit réel ni envoi utilisateur.
- Android `c5b5e0b9` · 278/278 tests instrumentés de développement, 38/38 scénarios complémentaires, 11 parcours visuels et deux compilations optimisées éprouvées hors connexion. Les campagnes se recoupent. La vérification de R09 ne couvre pas une session authentifiée.
- R10 attend la signature locale avec la clé officielle. Les parcours hébergés, les services commerciaux, les mentions publiques et la formule Vercel restent à qualifier. R11 reste distinct. Les entrées suivantes sont historiques.

---

# JOBLY · 26 décembre 2026 · qualification finale Android 0.1.2 (3)

**Diffusion commerciale suspendue.** [Bilan et conditions de levée](docs/design/JOBLY-REPRISE-20261226.md) · [Compléments sur 68 des 117 destinations](docs/design/JOBLY-117-COMPLEMENT-20261226.md).

- Candidat Android `a5dc69d0` · 275 tests instrumentés distincts et 38 scénarios de la suite ciblée. Les campagnes ont des contrôles communs. Le kit hors ligne vérifie le certificat officiel. Le candidat demeure non signé par l’éditeur.
- Serveur Vercel `54465632` · 318 contrôles des contrats, 60 contrôles d’API, 26 lectures sur le domaine. Les deux migrations et la fonction `ai-core` v11 sont actives. Les quatre essais sur la base hébergée sont annulés sans résidu.
- Firebase utilise la fédération Vercel sans clé privée. La file utilisateurs reste désactivée. La réception a été constatée sur émulateur isolé. Aucune transaction opérateur ni envoi aux utilisateurs.
- R05 et R09 validés dans leur périmètre. R01 à R04 et R06 à R08 restent partiels. R10 dépend de la clé de signature existante. R11 reste au propriétaire. Les textes légaux et le plan d’hébergement sont à régler avant ouverture.

Les entrées suivantes sont historiques. Le bilan ci-dessus prévaut sur les statuts antérieurs.

---

# 26/12/2026 — JOBLY Android · Candidat 0.1.1 (2)

[Décision et preuves par réserve](docs/design/JOBLY-REPRISE-20261226.md) · [Contrôles complémentaires](docs/design/JOBLY-117-COMPLEMENT-20261226.md) · [Registre de référence des 117 destinations](docs/design/JOBLY-117-AUDIT-20261225.md)

**Diffusion commerciale suspendue.** Branche `qa/jobly-commercial-20261225`. Sources Android `369ce06d`, serveur candidat `86de7800`, production `8a54e627`. Les 273 tests Android, 35 scénarios ciblés, 318 contrôles serveur et 44 essais d’API ont réussi dans leurs périmètres. Leurs résultats ne s’additionnent pas. Firebase a validé la liaison et la révocation sur comptes isolés. Le kit privé contient l’APK non signé et le programme local attaché au certificat éditeur.

R05 et R09 sont validées pour la qualification technique. R01, R02, R04, R06, R07 et R08 restent partielles. R03 requiert l’émetteur dédié et R10 la signature officielle. R11 reste le contrôle sur téléphone. Les deux changements de schéma et le serveur candidat doivent encore être autorisés et appliqués. Aucun paiement, envoi distant ou lancement commercial.

## Historique

# 25/12/2026 — JOBLY Android • Diffusion commerciale suspendue

[Décision et preuves par réserve](docs/design/JOBLY-CLOTURE-20261225.md) · [Registre des 117 destinations](docs/design/JOBLY-117-QA-20261224.md)

Le serveur `8a54e627` fournit les réponses de secours de J’IA sans débiter de crédit et préserve les débits antérieurs. Les adresses de parrainage et de consultation des listes de recrutement utilisent le domaine Android. Les 318 tests serveur, 18 contrôles complémentaires, 13 cas ciblés J’IA et 48 contrôles de production ont réussi. Les validations Android acquises sur `879a9861` sont conservées. Les nouvelles preuves portent sur le parrainage, les formulaires recruteur, l’affichage local des notifications, les partages, les partenaires, la reprise de SMS synthétiques après interruption, la transmission privée d’un PDF les 14 vidéos de recette et l’exploration au clavier et au toucher avec TalkBack sur trois onglets de l’accueil Talent. Le contrôle mesure les demandes de synthèse sans écouter de voix.

R05 et R09 sont validées dans le périmètre du registre. R01, R02, R04, R06, R07 et R08 restent partielles. R03 et R10 sont bloquées par les identités d’émission et de signature. L’accès à la préversion a échoué et JOBLY-E2E reste inactif. Il manque aussi les informations de l’exploitant et une formule d’hébergement compatible avec l’activité commerciale. R11 reste le test physique du propriétaire.

## Historique de la campagne

# 25/12/2026 — JOBLY Android • État de diffusion

[Réserves et preuves GitHub Actions](docs/design/JOBLY-CLOTURE-20261225.md) · [117 destinations](docs/design/JOBLY-117-QA-20261224.md)

**Diffusion commerciale suspendue.** Serveur Vercel `14e55003` et candidat Android `879a9861`. Les 318 contrôles serveur et les 33 contrôles de production sont réussis. Les 246 tests Android et les 14 scénarios VUE et APPLY via le client HTTPS Android ont réussi. R05 est validée en recette isolée et R09 pour le candidat optimisé, sans signature éditeur. Les conditions restantes comprennent l’identité d’émission Firebase, la signature éditeur existante, les vérifications métier hébergées, les parcours et interfaces en attente, les mentions de l’exploitant et un hébergement commercial compatible. R11 reste réservé au propriétaire.

## Historique de la campagne

# 25/12/2026 — JOBLY • Pilotage de la diffusion Android

[Suivi commercial R01 à R11 et preuves GitHub Actions](docs/design/JOBLY-COMMERCIAL-20261225.md) · [Registre des 117 destinations](docs/design/JOBLY-117-QA-20261224.md)

**Diffusion suspendue.** Le serveur Vercel est passé à `fc3bda20`. Les offres natives sont activées après l’installation des objets SQL avec neuf prérequis satisfaits. L’Android optimisé `b454c5ea` est suivi séparément. Les essais de production à date portent sur l’admission et le refus d’accès sans session. L’émetteur Firebase, la signature éditeur existante, les preuves en conditions réelles et l’hébergement autorisant un usage commercial restent à traiter avant R11. Les détails et les limites sont dans le suivi ci-dessus.

Les bilans précédents sont conservés comme historique.

# 24/12/2026 — Jobly Android • Candidat natif optimisé, diffusion en attente

[Continuité et preuves](docs/design/JOBLY-BULKS-20261224.md) et [registre des 117 destinations](docs/design/JOBLY-117-QA-20261224.md).

Android c46e1f65, APK non signé f9472ff9, serveur de recette 16257c58 et contrôle de reprise 2b5b879e. 202 tests Android distincts ont réussi sur émulateur, dont le retour système sur relance. Les deux suites de 201 se recouvrent. Le lanceur natif de la variante nativeRc, les liens, les avis Talent et la reprise des écrans publics progressent. Les captures de cebc088c et bb36091f restent des preuves antérieures.

**Ne pas distribuer cet APK.** Les contrôles des prérequis donnent 9/9 sur JOBLY-E2E et 3/9 sur JOBLY-PROD. La migration des vues et candidatures est préparée et répétée en recette avec annulation. Aucun changement de production. Restent la parité des parcours signalés, les 14 cas connectés depuis Android, la qualification visuelle et physique, la signature éditeur et le déploiement contrôlé. L’ancienne entrée hybride reste celle de la version historique.

# 22/12/2026 — Ajout documentaire ciblé : vues d'offres et candidature en un clic

Le [cahier maître](https://github.com/kenzimayaka-glitch/Jobly/blob/1eeddb22fc32e6f1dc97cb141d8bc28c045fc936/README.md) et le [prompt Android](https://github.com/kenzimayaka-glitch/Jobly/blob/9e375cac32137779d7a732432d5bf2ab79db2de0/docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md) intègrent J-OFFRE-VUE et J-APPLY-1, 14 recettes futures. Audit sur ac5df8ce : RecruiterJob et la liste offres comptent candidatures ; Application.viewedAt = ouverture d'une candidature par recruteur, pas vues d'une offre ; aucun compteur réel de vues par offre démontré par les sources contrôlées. Candidature déjà existante avec préparation USER_REVIEW et envoi Gmail/externe/WhatsApp, mais soumission native directe en un clic non démontrée. Préserver tout existant, ajouter la métrique distincte serveur (consultations qualifiées/permissions/déduplication) et le parcours natif interne éligible en un appui (CV prêt, droits, idempotence, réception relue des deux côtés), sans fausse confirmation ni changement des canaux externes ou quotas J'IA. Cinq onglets/centre valorisé et photo de profil conservés. Aucun code, CI, développement, message à un recruteur, Web/PWA, main, production ou coût engagé; réserves à implémenter et qualifier seulement lors de la reprise autorisée.

# 22/12/2026 17h48 — correction de direction UI/UX (aucun code)
La décision propriétaire exige **exactement cinq onglets inférieurs et le 3e central visuellement mis en avant** : vrai onglet métier, ni FAB ni sixième, cibles stables, sélection distincte, contraste, TalkBack/réduction de motion. Elle remplace uniquement la contrainte historique de quatre max. Jobly conserve aussi exactement le design actuel de photo de profil : source [NativeProfilePhoto.kt](https://github.com/kenzimayaka-glitch/Jobly/blob/488a958f71df60e5a78ed798c54dfd1331d8c56a/apps/android/app/src/main/java/com/jobly/android/NativeProfilePhoto.kt), [NativeTalentHomeScreen.kt](https://github.com/kenzimayaka-glitch/Jobly/blob/488a958f71df60e5a78ed798c54dfd1331d8c56a/apps/android/app/src/main/java/com/jobly/android/NativeTalentHomeScreen.kt), dimensions/cadrage et rendu conservés; source seulement, aucune nouvelle recette. [Prompt actualisé](https://github.com/kenzimayaka-glitch/Jobly/blob/1d088ad1525380a7c53ab7bbf10565dcca719212/docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md). Toutes autres obligations, preuves et exclusions inchangées. QA seul, aucune CI ni Web/PWA/main/production.

# 22/12/2026 — Direction UI/UX Android native 360° figée (documentation seule)
Le [prompt maître intact et complété](https://github.com/kenzimayaka-glitch/Jobly/blob/901f5b3a76b5fd2105232042798a4778b661e037/docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md) a été figé sur qa/jobly-bulk3-native-application-20261221, base 488a958f, et relu au SHA 901f5b3a : original intégral conservé octet pour octet en préfixe, addendum 117 routes distinctes et 24 vidéos, charte validée 3 principales/5 accents, 4 onglets maximum, portrait et J’IA Ultra préservés, UNSLOP, 360° états et motion, FR/EN/langues CDC, preuves. Candidat fonctionnel historique et recettes ciblées inchangés ; 20 routes codées à qualifier, 32 partielles et 65 fallback au dernier inventaire déclaré, ne pas présenter comme nouveau relevé de complétude; le code reste partiellement natif. Proof des 169 tests [50784275297](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50784275297) du candidat 5fbe9c34 demeure ciblée, aucun nouveau build ni recette. Un seul mandat de reprise lorsque Mayak l'ordonne, en privilégiant réutilisation, vagues internes de 5 max selon maître et une passe autonome. Revoir source/matrice, états et preuve de chaque écran, sans modifier Web/PWA, main, backend production, ni coûts. Pas de qualification de UI exécutable dans cette passe. Contre-audit document relu : 117/117 lignes, 24/24 références, préservation intégrale du prompt, aucun écart documentaire résiduel relevé.

# MANDAT PRIORITAIRE DU PROPRIÉTAIRE — JOBLY ANDROID NATIF EXCLUSIVEMENT (11 décembre 2026)

**Décision impérative, applicable immédiatement à toutes les reprises, passes, BULKS, prompts, audits et livraisons de JOBLY : poursuivre uniquement la version Android native Kotlin / Jetpack Compose. Les versions Web et PWA sont désormais hors périmètre de travail.** Cette instruction récente prévaut sur toute disposition antérieure contradictoire du prompt maître, de ses addenda, des cahiers des charges, plans ou documents de continuité. Elle ne diminue aucune exigence esthétique, fonctionnelle ou de sécurité applicable à Android.

## Mandat impératif du propriétaire — interdiction de livraison incomplète (11 décembre 2026)

**Aucune vague de construction ne peut être déclarée livrée, close ou au vert si une seule de ses pages ou exigences applicables reste incomplète, non raccordée, non qualifiée ou sans preuve.** Cette règle s'applique dès maintenant à toutes les reprises JOBLY Android et ne modifie ni les exigences du prompt maître ni la discipline de non-dérapage.

- Unité de construction et de livraison : une vague de cinq pages maximum (dernière vague : deux pages). Achever les 32 pages partielles avant toute migration des 65 autres. Les recettes peuvent être mutualisées, mais jamais une clôture fictive en BULK.
- Chaque mandat de construction impose une chaîne d'exécution complète : identifier le delta à partir des preuves existantes, coder et raccorder réellement les fonctionnalités, vérifier la parité métier et l'expérience Android, lancer les recettes ciblées, lire leurs résultats, corriger les échecs, contre-auditer les preuves, puis actualiser le registre et la continuité. Un audit, une proposition, un prompt, un plan, un commit isolé ou une CI déclenchée ne constitue pas un livrable de vague.
- Ne pas interrompre volontairement le travail au stade de l'audit lorsqu'une correction exécutable reste accessible. Capitaliser sur l'existant, éviter les répétitions et les compilations intermédiaires inutiles ; compiler uniquement lorsque nécessaire pour obtenir une preuve du code modifié, sans réduire la couverture requise.
- Critères de sortie cumulatifs, page par page : parité fonctionnelle exhaustive avec le référentiel métier, interface Compose complète sans WebView de secours pour les fonctions internes de la page, navigation et accès aux actions cohérents, états métier réels (chargement, vide, erreur, reprise, hors connexion selon le cahier des charges), accessibilité et esthétique conformes, autorisations et confidentialité, recettes fonctionnelles et non-régression au SHA exact, preuves visuelles et appareil requises par le prompt maître. Une réussite de tests de famille ou d'admission ne démontre pas à elle seule la complétude.
- Interdiction des raccourcis : pas de fonctionnalité neutralisée ou reportée sans mandat, pas de faux succès, pas de baisse de seuil ni de modification de statut pour contourner une réserve, pas de passage à la vague suivante avant clôture de la vague courante. Les changements utiles mais non achevés restent des points de reprise internes, non des livraisons.
- Si un obstacle réel (accès, environnement, quota, preuve en cours, capacité d'exécution ou validation externe indispensable) empêche la clôture, conserver la vague OUVERTE / BLOQUÉE, documenter précisément le travail effectivement réalisé, le blocage, la preuve manquante et le point de reprise. Poursuivre les corrections réalisables dans cette même vague sans attendre une autorisation déjà donnée. Ne jamais prétendre travailler en arrière-plan ou garantir une clôture non vérifiée.
- À la clôture, inscrire les cinq verdicts individuels (deux pour la dernière vague), les références de commits et recettes, les preuves requises et l'absence de réserve bloquante ; faire évoluer le compteur uniquement à partir des pages réellement achevées et qualifiées. Les comptes rendus intermédiaires restent explicitement distincts du livrable complet.

### Ordre des vagues (périmètre figé)

| Vague | Routes | Cible cumulative de construction |
|---|---|---:|
| 1 | /career-gps, /career-gap, /readiness, /opportunity-radar, /career-journey | 25/52 |
| 2 | /jobs, /jobs/[id], /applications/review/[id], /candidatures, /talent/cvs | 30/52 |
| 3 | /dashboard, /, /ecosystem, /bons-plans, /campus | 35/52 |
| 4 | /bons-plans/mobility, /bons-plans/mobility/partner/dashboard, /bons-plans/mobility/talent/request, /bons-plans/mobility/talent/status, /institution/mobility | 40/52 |
| 5 | /communities, /communities/[id], /events, /events/[id], /events/create | 45/52 |
| 6 | /events/payment/[paymentId], /institution, /partner, /partner/payment, /partner/settings | 50/52 |
| 7 | /partner/kyc, /partner/onboarding | 52/52 |

**Point de reprise immédiat : vague 1 OUVERTE.** Le précédent contre-audit a identifié les écarts Career (notamment reprise réseau, organisation des analyses, preuves et scénarios Journey, ouverture automatique et reprise des opérations), mais n'a produit aucune nouvelle construction. Ne pas recommencer cet audit : traiter les écarts et procéder aux recettes. Le dernier candidat applicatif 1646353b28e7e13329982a9bca87bb66b4b457c8 a obtenu Android 3/3 SUCCESS, 160/160 tests instrumentés, B8 SUCCESS ; les deux BULKS de qualification 48864961488 sont SUCCESS (20/20 et 32/32 admissions, 26/26 et 87/87 tests de contrats), avec qualification finale encore ouverte. Aucun statut promu : 20 routes intégralement codées à qualifier, 32 partielles et 65 hors périmètre. HEAD documentaire de référence avant cette règle : ebe10f9d9a9c46ad710ad1192b5a1df3ba627cce.

---

## Périmètre autorisé
- Construire et finaliser les écrans Android natifs, leurs composants, transitions, animations, navigation, accessibilité, identité visuelle, J’IA Ultra, portrait immersif, parité métier et parcours complets.
- Réutiliser en lecture les fonctionnalités, règles, contrats API, modèles et inventaires Web existants comme référentiel métier ; ne pas recopier l'ancienne interface. Les services backend partagés restent utilisables pour Android. Intervenir sur un service partagé uniquement si indispensable au fonctionnement Android, en préservant les contrats et en documentant la nécessité ; aucune refonte Web/PWA autonome.
- Privilégier la construction complète par familles, mutualiser le socle Compose, supprimer progressivement les WebView internes en tant que substituts d'écran natif. Maintenir les 117 routes de référence et leurs cas d'usage sans les assimiler à 117 écrans déjà livrés.
- Concentrer les recettes sur Android : compilation, signature de test, APK installable, instrumentation, parcours métier natifs, permissions, sécurité, hors connexion, rendu réel, fluidité, accessibilité et tests sur appareils. Utiliser les contrôles backend/contrats strictement nécessaires à Android, sans affaiblir les tests existants.

## Hors périmètre et interdictions
- Aucune nouvelle construction de pages, refonte visuelle, correction autonome, optimisation, synchronisation graphique, campagne de qualification ou publication des versions Web/PWA. Aucune parité visuelle Web/PWA à poursuivre comme objectif.
- Ne pas engager de déploiement Vercel/Cloudflare de ces clients ni de campagne CI Web/PWA volontaire au titre de ce mandat. Les pipelines automatiques existants peuvent encore se déclencher : ne pas assimiler leur exécution à une nouvelle mission Web/PWA. Toute adaptation future de CI doit conserver les garde-fous nécessaires aux contrats et à la sécurité Android.
- Ne pas supprimer, désactiver ou dégrader les versions existantes ni leurs données, ne pas changer IAM, secrets, production ou paiements sans mandat distinct.

## Point de reprise Android
- Branche : `work/jobly-native-immersive-360-20261210` ; dernier candidat de code qualifié techniquement `1646353b28e7e13329982a9bca87bb66b4b457c8`.
- APK autonome JOBLY Design Démo : campagne 48805304953 réussie (compilation, vérification de signature, isolation et lancement hors connexion sur émulateur), artefact 16534012198. Galerie de 22 entrées de test du rendu réel, données fictives isolées ; ne constitue ni une recette métier intégrale, ni la validation physique, ni la clôture des 117 routes. L'illustration non détourée limite l'évaluation de la parallaxe du portrait. L'APK métier normal demeure distinct.
- Dernier inventaire : 20 routes Compose intégralement codées à qualifier, 32 partielles, 65 fallback ; à réconcilier avec le registre et les preuves réelles lors de la prochaine construction. Aucun statut de route promu par la présente décision.
- Ordre de reprise : poursuivre exclusivement l'industrialisation immersive et la construction Android intégrale, qualification Android en parallèle, corrections causales des blocages pertinents pour Android ; livrer des APK testables à chaque jalon utile. Maintenir la charte et les effets approuvés, sans faux vert.
- Preuves de démo : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48805304953 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48805304953/artifacts/16534012198.

**Règle de reprise permanente : ANDROID UNIQUEMENT. Le Web et la PWA sont conservés en l'état, non concernés par les travaux futurs, sauf nouveau mandat explicite du propriétaire.**

---

# 12/12/2026 — Vague 1 : réserve de sécurité B8 et correction de dépendance partagée

- Sur bdc65914, B8 48919351638 : 7/8 SUCCESS, échec de pnpm audit --prod --audit-level moderate (job 150454340505), alerte HIGH GHSA-2756-j7rr-9464 sur exceljs > unzipper 0.12.4, seuil corrigé >=0.12.5 selon le registre d'audit. L'avis public GitHub affiche encore 0.12.4 comme corrigé ; par prudence, retenir la version 0.12.5 publiée sur npm, sans exception ni baisse du seuil.
- Correction minimale de l'override existant et des quatre références du lockfile, intégrité SHA-512 vérifiée dans les métadonnées officielles npm https://registry.npmjs.org/unzipper/0.12.5 ; cinq dépendances inchangées et compatibles avec les versions déjà résolues. Pas de mise à niveau générale, pas de changement d'écran Web/PWA, pas de déploiement. Ce correctif partagé est nécessaire au contrôle B8 Android. Installation frozen-lockfile et audit à confirmer par CI, aucune validation locale npm (DNS indisponible).
- Android 48919351514 : confidentialité SUCCESS, compilation et instrumentation encore en cours au relevé ; ne pas annuler cette campagne utile aux captures. La CI automatique peut également se déclencher sur package.json/lockfile. Vague 1 OUVERTE ; compteur 20/32/65 inchangé, aucune promotion.

---

# 12/12/2026 — Vague 1 : correction de l'export des preuves visuelles Career

- Campagne e8ef51ec / 48891891013 terminée : compilation APK et confidentialité SUCCESS ; instrumentation 161/166 réussis, 5 échecs dans NativeCareerWaveQualificationTest.capture ligne 48, tous IOException EPIPE lors de l'écriture des PNG (rapport XML et logs 150360288449). Aucun des 12 PNG n'a été publié. B8 48891890894 SUCCESS 8/8. Les cinq scénarios métier n'ont donc pas été intégralement qualifiés.
- Correction ciblée : transfert des captures synthétiques via stdin de dd avec chemin explicite, contrôle SHA-256 sur appareil, assertion supplémentaire des libellés anglais ; suppression préalable des anciennes captures sur l'émulateur de recette, validation des 12 noms et de la structure/CRC/dimensions des PNG côté CI, conservation de la provenance même en échec. Aucun changement applicatif métier, aucune réduction des assertions ni désactivation de SecureOn ; pas de capture authentifiée ni de données personnelles.
- La nouvelle campagne Android est requise sur le commit de correction ; ne pas attribuer de vert avant résultats, inspection humaine des images et recette métier autoritative. Le décalage du SHA hébergé et les réserves de parité, fallback et appareil physique restent ouverts. Vague 1 OUVERTE ; registre inchangé (20 intégrales à qualifier, 32 partielles, 65 fallback). Pas de vague 2, pas de déploiement Web/PWA.

---

# Vague 1 — contre-audit de provenance métier hébergée

- Candidat de qualification e8ef51eccb72cc7e324ea4e942ea29e1f10a4414 : B8 48891890894 SUCCESS 8/8, confidentialité Android SUCCESS, compilation et instrumentation 48891891013 en cours au relevé. Campagne visuelle avec fixtures : 12 captures attendues, non encore examinées.
- Vérification Vercel en lecture seule de l'hôte configuré dans le build Android : jobly-c0651-b653hvn5s-portfolio-5555.vercel.app, déploiement dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR READY, branche e2e/recette, SHA da669d217976212008d7de7aaa6b9f449b2cd0f2. Ce SHA n'est pas le candidat de la vague 1 et ne démontre pas la présence des adaptateurs Career récents. Recette métier hébergée exacte NON ATTESTÉE. Aucun déploiement Web/PWA déclenché, aucune donnée réelle modifiée.
- La revue physique, la parité exhaustive, les éventuelles limites des projections et l'élimination des secours internes restent des réserves. Vague 1 OUVERTE ; ne pas promouvoir les cinq routes ni démarrer vague 2.

---

# 11/12/2026 — Vague 1 : qualification métier et visuelle par écran

- Candidat applicatif c826e2e73e765e2141d92a68782a4bad4be8559e : Android 48890167568 SUCCESS 3/3, 161/161 tests instrumentés (aucun ignoré/échec), B7 48890167615 SUCCESS, B8 48890167733 SUCCESS 8/8, compilation du pont 48890167626 SUCCESS. APK 16576955720 ; rapports 16577840560.
- Nouvelle recette NativeCareerWaveQualificationTest : cinq scénarios nominatifs, GPS étapes/actualisation, Gap priorités/navigation, Readiness ouverture des preuves, Radar sélection exacte/expiration, Journey preuves/scénarios et confirmation explicite de création d'objectif fictif. Douze captures PNG attendues : cinq pages FR clair et EN sombre texte 150%, deux détails. Les captures sont réalisées exclusivement dans une activité de test isolée avec les mêmes composables de contenu et des fixtures synthétiques ; fenêtres réelles et dialogues privés restent SecureOn. Aucun compte ni donnée réelle utilisé. Les captures sont collectées avant arrêt de l'émulateur, artefact et provenance SHA. Aucun contournement de sécurité en production.
- Qualification exacte de ce nouveau code de test requise (une compilation nécessaire), pas de relance manuelle redondante. Les captures doivent être effectivement inspectées ; elles ne constituent ni une recette physique, ni une preuve hébergée de mutation réelle, ni une validation des parcours de secours. Vague 1 OUVERTE ; 20 intégrales à qualifier, 32 partielles. Ne pas déclarer le vert intégral ni entamer vague 2.

---

# 11/12/2026 — Vague 1 : correction du verrou de type Journey

- Recettes du premier candidat 66967c6a : B7 48889854269 SUCCESS ; compilation isolée 48889854210 et B8 48889854213 FAIL sur TS2349 dans le pont Android de Journey (appel redondant après garde preview.current). Suppression de cet appel impossible ; conservation du garde single-flight et des contrôles owner/nonce/epoch.
- Le correctif de relecture 7f1fcbdc reste intégré. Nouvelle qualification sur le candidat corrigé requise ; aucune déclaration de clôture avant preuves. 

---

# 11/12/2026 — Vague 1 : contre-audit de confirmation des mutations Career

- Base 66967c6a1ef1ee081a1dacc75cbc658003c9a745. Correction causale : une réponse POST positive ne suffit plus à déclarer une action Journey confirmée. Lecture GET fraîche, rapprochement par ID et attributs métier pour objectifs, missions, déclarations, revues et préférences ; recommandations rapprochées par ID. Un résultat incomplet ou discordant conserve le verrou d'incertitude. Invalidation des tentatives asynchrones obsolètes. Priorités Gap numérotées sans altérer les libellés accessibles existants.
- Tests de contrat complémentaires ; nouvelle qualification nécessaire sur le SHA corrigé. Campagnes du candidat précédent 48889854268 Android et 48889854213 B8 lancées. Vague 1 non close avant résultats exacts et preuves complètes ; aucune promotion ni passage à la vague 2.

---

# 11/12/2026 — Vague 1 Career : constructions Android et première contre-recette

- Base 5f9a87255e34acae049e13c7b9c82846275dcdc8. Cinq routes exclusivement : /career-gps, /career-gap, /readiness, /opportunity-radar, /career-journey. Dernier candidat 1646353b : 160/160 instrumentation, BULKS 20 et 32 SUCCESS.
- Construction effective : quatre analyses partagent accès rapides Journey/actualisation, ordre explicite des écarts, reprise de lecture réseau après reconnexion. Journey : handshake propriétaire automatique, états chargement/erreur/expiration et rapprochement de mutation en Compose, consultation des preuves déclarées/vérifiées et scénarios alternatifs, informations manquantes, relecture, reprise explicite de déclaration idempotente uniquement ; aucun nouveau droit, aucune preuve inventée, aucune mutation réelle.
- Tests contrat et instrumentés ajoutés ; aucune compilation intermédiaire. Recettes du nouveau SHA déclenchées par push. Réserves : vérification du cycle de vie/reprise, limites de projection, parcours physiques/hébergés et parité exhaustive. Vague 1 OUVERTE tant que ces preuves ne sont pas obtenues ; pas de vague 2 ni promotion. Les cinq pages restent partielles au registre, 20 intégrales à qualifier.
- Android exclusivement, deux adaptateurs TypeScript nécessaires au pont existant ; aucune refonte Web/PWA, aucun déploiement.

---

# 11/12/2026 — BULK qualification 20 + recettes 32 sans compilation

- Candidat applicatif 1646353b28e7e13329982a9bca87bb66b4b457c8, APK 16564169157, Android run 48863721723, B8 48863721736 SUCCESS. Deux jobs de qualification indépendants réutilisent les rapports de ce run, rejouent les contrats ciblés et produisent un rapport par route. Pas de Gradle ni recompilation. Résultats à vérifier ; qualification physique/hébergée non acquise. 20 intégrales à qualifier, 32 partielles, 65 hors périmètre.

---

# 11/12/2026 — PASS 01 : qualification 52 routes et catalogue candidatures

- Dernier point de reprise : b11a6120ae754a99f72833c027ac0f147ba4135c et correctif de confidentialité/catalogue suivant. 20 routes intégrales à qualifier, 32 partielles, 65 hors périmètre. Matrice individuelle des 52 admissions native maintenue, pas de promotion automatique.
- Candidatures : catalogue Compose, compteurs, recherche, filtres, navigation par ID exact, retour chronologie, lecture serveur, verrou d'incertitude. Limite de 500 lignes reçues et signalement de troncature ; pagination et état d'erreur natif restent ouverts. Fenêtre privée SecureOn, refus de catalogue imbriqué.
- Preuves : Android 48861803829 SUCCESS, B8 48862584858 SUCCESS, Android 48862589746 compilation/confidentialité SUCCESS, instrumentation en cours au relevé. Nouvelles recettes déclenchées par commit. Continuité détaillée dans docs/design/NATIVE-IMMERSIVE-CONTINUITY.md. Pas de déploiement, pas de données réelles modifiées.

---

# 11/12/2026 — PASS 01, reprise ciblée : priorité stricte aux 32 routes partielles

- Décision propriétaire : finir les 32 routes partielles avant toute migration des 65 autres. Android natif exclusivement ; ne pas créer une nouvelle démo comme substitut métier. Point de départ 2687105a : B7 SUCCESS, B8 8/8 SUCCESS, Android 3/3 SUCCESS (48818901112), démo précédente 48818090748 SUCCESS.
- Construction effective sur /events/payment/[paymentId] : 88aef289425880b303c1b2013382f2712086790e et lot complémentaire. Formulaire Compose complet de référence/méthode/note, sélection réelle Android OpenDocument, contrôle de type et limite 10 Mo, confirmation explicite, transfert en mémoire par fragments 24 Kio sur le pont de session existant (sans cache ni token Android), bornes/ordre/ID/nonce/propriétaire/route/expiration, POST vers les deux API existantes et GET de rapprochement exact (paiement, référence, chemin du reçu, méthode, statut). Aucune confirmation anticipée ; état incertain verrouillé, actualisation autoritative. Écran natif dédié scrollable, montant, instructions, référence, statut Finance et note, retour catalogue et accès événement approuvé. Aucun paiement réel exécuté. Les deux fichiers d'adaptation du pont Android en TypeScript ont été modifiés exclusivement pour Android ; aucun écran Web/PWA ni API métier modifié. Le pont IAM WebView reste utilisé pour le transport, pas d'IAM Android indépendant ni de preuve réseau hébergée sur ce SHA.
- Recettes : assertions de garde, tests exécutables d'assemblage des fragments (hors ordre/ID invalide/sur-taille/incomplet), instrumentation Compose (droit de soumission et navigation approuvée). Les contrôles statiques de 88aef289 étaient réussis au relevé, compilation et instrumentation à attester pour la révision finale. Une campagne Web peut se déclencher automatiquement par le chemin des adaptateurs ; aucune mission Web volontaire. Aucun déploiement, changement IAM, donnée réelle ou publication.
- Limites : le flux de pièces doit être qualifié en émulateur/appareil et sur environnement de recette autorisé, y compris révocation/expiration pendant upload et coupure, charge maximale, rapprochement après perte réseau. L'upload peut laisser un objet orphelin si la soumission suivante échoue (contrat serveur existant), aucune garantie transactionnelle ajoutée. Ne pas déclarer route intégrale ni promotion tant que la validation n'est pas établie. Les 32 routes partielles, dont ce parcours désormais davantage construit, restent au registre (20 intégrales à qualifier, 32 partielles, 65 fallback).
- Prochaines familles exclusivement dans les 32 : réutiliser la transmission bornée pour KYC recto-verso et GPS, inscription prestataire, création événement (dates/droits/médias), CV officiel/import, puis actions Career, offres/candidatures, institution, paramètres et accueil. Préserver la matrice précédente des 32 routes et les exigences du prompt maître. Pas de reprise des 65 avant fermeture.

---

# 11/12/2026 — BULK PASS 01 Android : construction et correction groupées

- Mandat : poursuivre exclusivement Android Kotlin/Compose, sans chantier Web/PWA. Base 60236b41, lot de code 2e90f96c73382550b0f6b44cd612a80d401cc040 (12 fichiers atomiques). Aucune page Web/PWA, aucun handler API, aucune production ou IAM modifiés.
- Fonctionnalités natives ajoutées : CV brouillon édité → aperçu natif sécurisé → export PDF local paginé via CreateDocument choisi explicitement ; contrat des huit champs bornés conservé, distinct de la génération officielle et ATS. Panier d'offres : accès natif direct, filtre, signalement des lignes manquantes ; pas de remplacement de la revue métier complète. Accueil Talent : nav flottante rétractable au scroll, désactivation de la rétractation sous exploration tactile ou motion réduit. Catalogues Campus/Community/Events/Bons Plans : filtre horizontal et état conservé tant que la composition reste montée ; ne pas prétendre une conservation au-delà de la fermeture d'un pont. Mobility : zoom/pan/recentrage d'un tracé en coordonnées réelles à vol d'oiseau, pas de cartographie routière. Écosystème : désactivation des cartes après sélection. Démo Android : CV fictif éditable, aucune donnée réelle. Nouveaux tests Android sur champs CV et panier.
- Corrections CI : assertion Mobility historique exigeant localStorage remplacée par preuve du rapprochement serveur et absence de stockage, deux tests exécutables utilisent le strip TypeScript natif Node 22 plutôt que dépendance absente, reprise Gradle uniquement si HTTP 429. Preuves sur 2e90f96c : privacy 159/159 SUCCESS (48818090541, job 150099160803), B8 8/8 SUCCESS (48818091319). Compilation APK normale étape signature réussie et téléversement provenance en cours au relevé. Instrumentation 150099161265 FAILURE : action émulateur interprète chaque ligne séparément, boucle inline cassée (expecting done), pas d'échec applicatif démontré ; correction par extraction du script Bash apps/android/scripts/connected-instrumentation.sh, validation bash -n, appel unique. Nouvelle campagne à relever. Démo 48818090748 en compilation au relevé. Ne pas promouvoir sur seule compilation.
- Registre : 20/117 intégralement codées en attente de qualification ; 32 partielles ; 65 fallback ; 218 handlers. 9 routes bénéficient d'avancées explicites, aucune promotion. L'objectif de PASS 01 (52/117) n'est pas atteint.

## Reste à construire pour la fermeture des 32 routes de la PASS 01

| Famille | Routes encore partielles | Verrous concrets |
|---|---|---|
| B2 identité (1) | / | parcours connexion/inscription/OTP/identité/consentements complet, transport natif authentifié, photo d'invitation, E2E |
| B4 Talent (2) | /dashboard ; /ecosystem | droits/session, choix et transitions de rôle, actions secondaires, transport et preuves sur appareil |
| B4 offres (2) | /jobs ; /jobs/[id] | catalogue exhaustif, pagination et actions favorites/panier/candidature/détail sur backend autoritatif, médias, abandon des vues de secours |
| B4 candidatures/CV (3) | /applications/review/[id] ; /candidatures ; /talent/cvs | cycle complet de préparation/envoi/confirmation, erreurs/concurrence, pièces jointes/import CV, CV officiel/ATS et droits, listes intégrales |
| B4 Career (5) | /career-gap ; /career-gps ; /career-journey ; /opportunity-radar ; /readiness | complétude des projections/CTA/recommandations, pièces jointes, cycle chargement/erreur/expiration, mutations et données autoritatives, transport et preuves |
| B6 Mobility (4) | /bons-plans/mobility ; /bons-plans/mobility/partner/dashboard ; /bons-plans/mobility/talent/request ; /bons-plans/mobility/talent/status | carte routière, dossier exact et lecture confirmée, qualification des estimations/éligibilité, onboarding prestataire + KYC fichiers, parcours et preuves |
| B6 bons plans/campus (2) | /bons-plans ; /campus | parcours de proposition/partage/commentaires, pagination/annuaire, parcours complets et états |
| B6 communautés (2) | /communities ; /communities/[id] | pagination, médias, membres, publications/commentaires/actions autoritatives, accès et états |
| B6 événements (4) | /events ; /events/[id] ; /events/create ; /events/payment/[paymentId] | médias natifs, inscription, formulaire complet (dates/sous-domaines/droits/consentements), import et upload explicites, paiement justificatif/confirmation Finance, rapprochement serveur et états |
| B6 Institution (2) | /institution ; /institution/mobility | sélection de rôle et actions métier, programmes/financements/affectations, parcours et preuves |
| B6 Partner (5) | /partner ; /partner/payment ; /partner/settings ; /partner/kyc ; /partner/onboarding | notifications/J’IA/abonnement, ledger/payout, consentements, permissions GPS et documents recto-verso, soumission/accord et états, pas d'approbation fictive |

Vérifier la totalité des cas d'usage par rapport aux référentiels existants avant toute promotion. Les écrans partiels dépendent encore pour beaucoup du pont authentifié WebView ; l'IAM web reste aujourd'hui l'autorité de session. Ne pas exporter de secret ni contourner l'autorisation pour accélérer : prochain lot de construction prioritaire = transport et navigation Android autoritatifs, sélecteur/transport sécurisé de pièces, puis raccordement des actions métiers restantes, sans refonte Web/PWA. Ne pas supprimer les secours avant la complétude native démontrée. Les exigences H (transitions partagées, véritable flou, animations au scroll, morphing confirmé), J’IA Ultra et tests physiques restent ouvertes.

Preuves : https://github.com/kenzimayaka-glitch/Jobly/commit/2e90f96c73382550b0f6b44cd612a80d401cc040 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48818090541 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48818091319 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48818090748.

---

# 11/12/2026 — APK autonome de test du design Compose (mandat explicite)

Variante `designDemo` isolée, applicationId `com.jobly.android.designdemo` (installation à côté de JOBLY), signature debug, Android 24+. Galerie dédiée de 22 entrées réutilisant les vrais composants Compose Talent/Bento, connexion, accueil J’IA, choix d’espace, offres, détails, revue, timeline, CV, Career et catalogues B6, thèmes FR/EN, états chargement/erreur. Données fictives exclusivement dans src/designDemo, mutations simulées en mémoire ; pas de compte, de serveur, de WebView, de SMS, GPS ou paiement. Portrait d'illustration existant non détouré, donc parallaxe du portrait détouré non attestée dans cette démo. Retrait des permissions sensibles et du launcher/receiver métier par manifest overlay ; CI dédiée vérifie signature/identité/permissions et lance la galerie hors connexion sur émulateur. Ne pas confondre démo et recette métier ou promotion de route ; code normal et prompt maître inchangés. APK et installation à attester sur le SHA réel, aucun déploiement ou changement IAM.

---

# 11/12/2026 — Correction groupée des deux régressions B6 après PROMPT 01

- Départ 79b154a4. Précédent candidat visuel 7f3743d6 : APK SUCCESS, instrumentation SUCCESS, privacy 154/156 (48799607676) ; B8 7/8 (48799607268) ; Web SUCCESS sur cf604dce (48799390570). Deux échecs résiduels : stockage persistant B6 et second POST mélangé au contrat social. Aucune régression visuelle supplémentaire revendiquée.
- a85714f4 : un commit atomique de 11 fichiers. Retrait de la persistance des dossiers et tentatives Mobility des écrans Web/Compose concernés ; état mémoire cloisonné par propriétaire, purge déconnexion/révocation native, récupération du dossier le plus récent côté serveur par userId et ordre créé/id si aucune sélection en mémoire. API GET historique par ID conservée. Le contrat d'une demande exacte (propriétaire, candidature, départ, arrivée, logement) est maintenant identique entre Web et Compose avec UUID dérivé, relecture préalable, rapprochement 201/409 après vérification identité, salaire source, trois coûts, décision et paramètres. Aucun POST automatique de reprise, aucune nouvelle API ni migration. Une demande identique volontaire retrouve désormais le dossier existant ; une demande différente reste distincte. Nouvelle soumission incertaine bloquée dans la session active. Pas de preuve de transaction atomique multi-écriture, ni garantie contre demandes différentes concurrentes. Récupération récente remplace le pointeur historique sur appareil ; le cas de plusieurs dossiers historiques et choix explicite reste à qualifier. Ancien cache de dossier/Gmail nettoyé à la déconnexion via fonction commune.
- Le module social ne contient plus le POST Mobility ; assertions historiques de confidentialité et périmètre social conservées, assertion obsolète imposant localStorage remplacée par vérification de mémoire et relecture. Ajout de deux tests exécutables synthétiques (rejeu, collision, dossier incomplet, paramètres différents, session changée, séparation propriétaire, récupération no-store). Registre 4 empreintes réconciliées. Aucun vert attribué par seule écriture du code.
- CI a85714f4 déclenchée : B8 48801367594, Android 48801367534, Web 48801367644, B6 48801368046. Recettes du nouveau candidat intégrant les tests et registre à relever sur SHA correspondant. Pas de mutation métier réelle, pas de production, pas de changement du cahier des charges ou du rendu approuvé. Les 117 routes restent 20 codées en attente de qualification, 32 partielles, 65 fallback. Reprise : qualifier le correctif puis construction du socle immersif restant par famille ; aucune livraison partielle déclarée définitive.

---

# 11/12/2026 — PROMPT 01 : industrialisation du rendu immersif (B1/H/I/G/J)

- Mandat : portage industriel massif, préserver strictement toutes exigences v1.1–v1.6, Web référentiel fonctionnel, prompt maître référentiel de rendu, Compose moteur de réalisation ; pas de changement métier autonome. Départ 1e600d54, arbre 755e8673. Inventaire ciblé des sources AlphaDesignSystem, AlphaNativeShell, NativeTalentHome, NativeJobs, NativeJobDetail (revue, timeline, CV, Journey), NativeCareerProjection, NativeB6Catalog, NativeB6MobilityForm, tests motion et documentation. Pas d'audit exhaustif de tous les composants ou de revue indépendante réelle à ce stade.
- cf604dce : 13 fichiers dans un commit atomique ; création AlphaImmersiveComponents.kt (carte M3 opaque, en-tête accent canari/bleu, bouton 48dp avec pression .97/haptique conditionnelle, progression réelle et sémantique finale TalkBack, squelette borné sans boucle, marges adaptatives). LocalAlphaMotion reprend le flag OS du shell, défaut statique hors shell. Intégration dans 5 fichiers consommateurs existants, pas d'API ni de données fictives. Aucun blur réel ou morphing de succès revendiqué. Contrôle d'actions inchangées, y compris séparation déconnexion Partner/Institution. Correction TS2349 CareerSurface : garde concurrente sans appel ref impossible. Tests statiques et instrumentation (valeur finale, action désactivée, responsive).
- 7f3743d6 : 5 fichiers dans un commit atomique ; extension cliquable de la carte commune, Bento Talent à partir des 3 indicateurs réels, 2 colonnes + 1 carte large, repli une colonne si compact/grand texte, offres recommandées sur même primitive, pilule flottante opaque 4 destinations / rail préservé. Écrans chargement/erreur B6 scrollables, accès annulation/actualisation conservé. Portrait et séquence v1.5 inchangés. Rétractation native, morphing, glassmorphism avec vrai blur, shared elements, scroll motion, rétablissement de tous états, photos/J'IA Ultra et qualification complète restent ouverts.
- Cahier des charges : addendum d'exécution v1.7 inséré dans docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md (aucune suppression des exigences antérieures) ; DESIGN-SYSTEM-v2.0.md enrichi d'un addendum de préséance des couleurs validées et catalogue réel des primitives. Registre : notes ciblées, toujours 117 routes, 218 handlers, 20 intégralement codées à qualifier, 32 partielles, 65 fallback, aucune nouvelle promotion.
- Preuves cf604dce : B8 48799390579 7/8 (typecheck SUCCESS, inventaire SUCCESS, contrats natifs FAILURE), Web 48799390570 en cours, Android 48799390678 en cours avec privacy FAILURE. Nouveau candidat 7f3743d6 : Android 48799607676 en cours, privacy 154/156 réussis, 2 échecs confirmés (contrat interdiction stockage local B6, ancien contrat 1 POST contre 2 depuis soumission Mobility) ; précédent test Institution désormais non signalé en échec. B8 48799607268 en cours au relevé. Ne pas masquer les deux échecs, traiter confidentialité et contrat métier causalement, pas de suppression d'assertions. Activation intermittente reste à confirmer. Pas de capture réelle, benchmark ou preuve physique sur ce candidat. Aucun APK qualifié annoncé.
- Reprise : poursuivre B1/H et les consommateurs réels : transitions partagées sur données/photos autorisées, scroll motion et navigation rétractable avec garde TalkBack/formulaires, glassmorphism réel avec fallback opaque, boutons morphing après succès confirmé, catalogue media/portrait et Ultra (rig et références authentiques), qualification visuelle/appareil et correction des verrous CI. Poursuite du portage par familles compatible J si indépendante. Aucun merge main, production, IAM, données réelles, secrets ou paiement. Contre-audit indépendant non attesté, ne pas déclarer socle au vert.
- Liens : https://github.com/kenzimayaka-glitch/Jobly/commit/cf604dce7529421bf53380da24c5a0f5cfdce988 ; https://github.com/kenzimayaka-glitch/Jobly/commit/7f3743d6cd4e89133f1f1add2eeba545e413d52d ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48799607676 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48799607268.

---

# 11/12/2026 — BULK UNIQUE 117 pages, PASS 01 engagée (32 partielles)
- Stratégie propriétaire : 1 BULK de 4 passes, construction massive en priorité, qualification en parallèle sans bloquer les chantiers indépendants. PASS 01 : achever les 32 partielles, cible 52/117 ; PASS 02 : +25 (77/117) ; PASS 03 : +25 (102/117) ; PASS 04 : +15 (117/117). Prompt maître v1.6 inchangé, aucune dérogation à la parité et à la preuve. Base 4fa94df5. Affectation des 65 fallback à figer par dépendances avant PASS 02.
- Départ prouvé : 20 COMPOSE_CODED_PENDING_QUALIFICATION, 32 PARTIAL, 65 WEB_FALLBACK. Candidat précédent : Android 48791599915 3/3 SUCCESS (activation corrigée au rerun, instrumentation SUCCESS), B8 48791600228 8/8 SUCCESS ; compilation Web 48791283245 SUCCESS sur a4e0e135. Les preuves restent propres à leurs révisions.
- Construction Mobility : aa03d640/c76ea420/eb97f834/8939a39a/bbc7f713/3bbf5dc9 : formulaire Compose confirmation explicite, soumission canonique avec UUID v4 validé, relecture dossier propriétaire/3 coûts/décision et salaire de l'offre, refus doublon UUID, trace locale propriétaire de tentative incertaine et aucune relance POST automatique. e67fdb4c/686f0029/fd03a195 : revalidation session immédiatement avant POST, garde de soumission Web si tentative native non rapprochée. Backend existant reste multi-écritures avec compensations, pas de transaction atomique ni exclusion inter-appareils démontrée. Aucun dossier réel créé pendant cette passe.
- Construction géographique : e67fdb4c/7ca62708/1b36fa0d/ae056e0e : coordonnées canoniques villes et dossier, validation des bornes, aperçu Compose de départ/destination à vol d'oiseau pour accueil, demande et statut ; pas de carte routière interactive ni suivi live. Tests contractuels Kotlin étendus (coordonnées invalides, soumission interdite verrouillée). Conserver accès carte détaillée Web jusqu'au remplacement natif intégral.
- Construction paramètres Partner : 42ddd4d1/b6f254a7 : thème jour/nuit/système, langue FR/EN, changement mot de passe via destination canonique, déconnexion confirmée, validation route/owner/nonce/payload. Réutilisation ThemeProvider et I18n. Notifications, J’IA, abonnement et parité restante non déclarés livrés.
- Construction Career : 11fc0ad9 : entrée automatique Compose de Career GPS, Career Gap, Readiness, Opportunity Radar après handshake de navigation, autorisations existantes préservées, ouverture manuelle disponible. Ne pas assimiler entrée automatique à parité complète ; états natifs de chargement/erreur, rendu et tests interactifs ouverts. 9148036f ajoute tests statiques des actions et handshake.
- Registre 8127bca0 : rapprochement des deux blobs sources API Mobility et page demande, preuves de 8 routes mises à jour. 8/32 routes enrichies dans cette intervention, aucune nouvelle promotion COMPOSE_CODED ; 20/117 intégralement codées (en attente qualification), 32 partielles, 65 fallback. Cible PASS 01 52/117 non atteinte. Travaux sur 24 autres routes de la passe non exécutés ici ; pas de délégation parallèle fictive.
- Campagnes déclenchées par push : B6 48792890434 SUCCESS sur aa03d640 seulement ; dernier candidat 9148036f Android 48793697343 en cours et B8 48793697338 pending ; Web 48793691847 en cours sur 11fc0ad9 (dernier changement Web). Annulations intermédiaires non assimilées à des succès. Pas de preuve hébergée ou appareil physique sur le nouveau candidat.
- Reprise PASS 01 : poursuivre construction intégrale des 32 routes, priorité aux parcours métier encore Web (KYC fichiers/GPS, inscription prestataire, événements création/paiement/média, Institution Mobility, CV import/export, candidatures et offres, accueil/auth), puis finition des huit routes engagées. Ne pas ouvrir PASS 02 comme si PASS 01 close. Correction des régressions réelles en parallèle, preuve exacte. Aucun merge main, production, paiement, changement IAM/secrets ou mutation réelle.
- Preuves : https://github.com/kenzimayaka-glitch/Jobly/commit/9148036f734fd3fd9b81fe4bdb51aee0aab45168 ; https://github.com/kenzimayaka-glitch/Jobly/commit/8127bca02839b53fccd00982dd1af45101ed5c79 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48793697343 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48793697338 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48793691847.

---

# 11/12/2026 — Vagues simultanées B6/B4 et correctif B2 activation
- Mandat JOBLY v1.6 strict, base cbeeb78a. Relevé définitif 4fb8daf9 : B8 48789906444 8/8 SUCCESS ; Android 48789906470 2/3 (privacy et APK SUCCESS, émulateur FAILURE, job 149999903427 : 87/88, NativeActivationFlowTest.configurationNeverEqualsFinalActivationAndSetupContainsExactlyThreeFields ne retrouve pas « Compte activé »). Web 48789830887 SUCCESS sur 5cff035b. Ne pas agréger comme qualification d'un même SHA. Cause intermittente exacte non prouvée.
- Correctif Finance Partner : 2cf54255 + 0e48435d. Lecture des commissions propriétaire par lots de 500, tri créé/id stable, comptage exact à chaque lot, refus doublon, comptage incohérent, données invalides et dépassement borne 20 000. Pagination 50 lignes jusqu'à 400 pages, agrégats sur toutes les écritures lues et non seulement la page. Limite de protection explicite ; au-delà refus, pas de total incomplet présenté. Cette lecture n'est pas un snapshot transactionnel sous modifications concurrentes, agrégation PostgreSQL atomique et charge hébergée restent à qualifier. Aucun mouvement financier.
- Correctif Community : 5e6eff3a + 0464a87a + 11be333a. GET /api/community?id=... filtre strict ID actif avant limite et conserve contrôle d'accès/adhésion, no-store; page Web et détail natif réutilisent le contrat. Ne dépend plus des 50 premiers résultats. Pas de nouvel endpoint. Qualification réelle multi-rôle restante.
- Vague B6 : 11be333a + dde20b0c. États natifs loading/indisponibilité/expiry/refresh étendus à /campus, /communities, /events, /institution ; réutilisation du bridge propriétaire, aucune donnée dans état d'erreur et aucune promotion de statut. Test Kotlin étendu à 24 routes et pagination commission >1000 dans eaea9e90. Catalogues complets, médias, parcours d'action métier et qualification restent ouverts.
- Vague B4 : a4e0e135 + 3532e77c + 9d6d4fad. /career-gps, /career-gap, /readiness, /opportunity-radar : deux CTA natifs reliés aux destinations existantes selon kind, action sans payload arbitraire, session/route/nonce revalidés, fermeture de projection privée hors ligne, message Readiness avec seuils Web. Le gabarit et les scores serveur restent canoniques. Pas d'extension du moteur de matching; logo/médias, auto-ouverture et parité complète restent à traiter. Tests e2d360f5 et 121a6ea4 (1251 commissions, refus incomplet/doublons, ID Community, CTA et offline).
- Registre cd958793 : rapprochement des 3 blobs modifiés (deux handlers et page détail Community), annotations 11 routes, statuts conservés : 20/52 codées en attente qualification, 32 partielles, 65 fallback hors vague. Aucun nouvel écran promu sans preuve de complétude.
- Correctif B2 réactif 30e698b9 + 4f362c22 : libération focus/clavier avant requête après validation locale, tags stables d'étape/champ OTP et attente explicite de la réponse dans le test (latence simulée 150 ms). Préserve vérification code temporaire, exactement trois champs SETUP, configuration distincte de l'activation finale, réponse activated et assertions ordre/effacement. Hypothèse de synchronisation UI, non cause définitive ni vert avant rerun.
- Campagnes : 4f362c22 Android 48791599915 queued, B8 48791600228 pending. cd958793 B7 48791434198 SUCCESS, Android 48791434075 privacy SUCCESS, APK/émulateur actifs. Web 48791283245 sur a4e0e135 (dernier changement Web) en cours. B8 intermédiaire 48791381838 sans jobs au relevé. Campagnes annulées par concurrence non admissibles. B6 spécifique au dernier SHA pas retrouvé; à qualifier.
- Prochaine reprise : vérifier exact 4f362c22 et Web a4e0e135, fermer toute régression, poursuivre cartes/submit Mobility, agrégation SQL et charge, GPS/pièces KYC, préférences Partner, Institution Mobility puis pages résiduelles B4/B6. Aucun changement PROD, IAM, base réelle, paiements ou secrets, aucun merge main. Preview isolée et appareil physique toujours non attestés.
- Preuves : https://github.com/kenzimayaka-glitch/Jobly/commit/4f362c22a4bbb0b7ec41aa8ee47000acadcbfb2f ; https://github.com/kenzimayaka-glitch/Jobly/commit/cd958793819bdb866a8c2df9550bd94249207e8d ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48789906470/job/149999903427 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48791599915 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48791600228 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48791283245.

---

# 11/12/2026 — BULK B6 +10 : états natifs et échéanciers, construction partielle
- Mandat strict v1.6 (sections I/J/B6/B8/B9), base d4f0d75a, aucun élargissement métier. Relevé final du candidat précédent fd29d6c4 : Android 48788106155 3/3 SUCCESS, B8 48788106095 8/8 SUCCESS ; Web 48788097818 SUCCESS sur 8b2b52a1 (avant ajout test). B6 spécifique absent au relevé. Aucun transfert de preuve vers le nouveau candidat.
- Périmètre : /bons-plans/mobility, /bons-plans/mobility/partner/dashboard, /bons-plans/mobility/talent/request, /bons-plans/mobility/talent/status, /partner, /partner/payment, /partner/settings, /partner/kyc, /partner/onboarding, /institution/mobility. 197a4446 et aa137144 : extension de la machine d'états existante à ces dix routes (loading, indisponibilité, expiration sans données, refresh, validation propriétaire/route/nonce), aucune promotion de registre. La fonction historique completeB6Route sert ici à l'admission des états, pas à la qualification. Accès dashboard non vérifié reste refusé; aucune inscription prestataire ajoutée. Paiement : conservation du verrou d'incertitude entre pages et retour natif après lecture de rapprochement; aucun transfert.
- 627261c0 : suivi Talent Mobility enrichi par la raison d'éligibilité, solde, échéances contractuelles réelles, dates, mensualités et dernière échéance calculée depuis les montants serveur; bornes et rejet des données invalides; échéances groupées par douze. Carte GPS et parité visuelle/langues restent ouvertes, limite du nombre de lignes explicite.
- 26411f8f : tests statiques de couverture des dix routes et des échéanciers. 5cff035b et 8717c5e8 : refus des handoffs de brouillon BA/paiement/demande Mobility quand état verrouillé ou résultat incertain, masquage des formulaires verrouillés; aucune nouvelle écriture métier. 4fb8daf9 : extension du test instrumenté existant de dix à vingt routes, refus des actions sur chargement/indisponibilité; aucune assertion précédente retirée. Toutes modifications sont sur la branche de travail.
- Recettes automatiques dernier candidat 4fb8daf9 : Android 48789906470 queued, B8 48789906444 pending au relevé; Web 48789830887 pending sur 5cff035b (dernier changement Web). Android intermédiaire 48789838087 en cours; campagnes précédentes annulées par concurrence non admissibles. Aucun résultat du nouveau candidat déclaré réussi sans preuve.
- Registre inchangé : 20/52 entièrement codées en attente qualification, 32 partielles, 65 fallback hors vague. Les dix pages ont reçu un durcissement commun, aucune parité complète nouvelle démontrée. Restes individuels : Mobility accueil = carte et fidélité estimation; dashboard = inscription/convention/KYC natifs; demande = carte et soumission native atomique; statut = carte et preuve des échéanciers; Partner = parité dashboard/scan; paiement = plafond historique 1000 et total exhaustif; paramètres = préférences/sécurité/déconnexion; KYC/onboarding = pièces GPS et transmission sécurisée; Institution Mobility = instruction et mutations autorisées. Aucun passage à 30/52. Priorité suivante : résultats exacts, corrections causales, construction métier des réserves individuelles, B6 exact, preview E2E isolée et appareil physique. Aucun changement de production, données réelles, IAM, paiement ou secrets. Aucune fusion main.
- Preuves : https://github.com/kenzimayaka-glitch/Jobly/commit/4fb8daf949e9cd6d937871522f2d8d8be061ce23 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48789906470 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48789906444 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48789830887.

---

# 11/12/2026 — Reprise BULK 52 : contre-épreuve des droits de navigation Mobility
- Mandat JOBLY exclusif v1.6. Base documentaire 44419a43. Contrôle des campagnes push exactes du candidat 284af294 : Android 48781614299 3/3 SUCCESS (privacy, build debug, émulateur), B8 48781614368 8/8 SUCCESS, Web 48781614292 1/1 SUCCESS, B7 48781614608 1/1 SUCCESS. Total 13/13 jobs de ces quatre campagnes, aucune campagne B6 retrouvée pour ce SHA. Ne pas agréger les anciens résultats B6 ni déduire la qualification hébergée ou physique.
- 9d7aa3fe : contrat de navigation prestataire réutilise les routes et rôles existants, refuse cible hors périmètre, rôle différent, compte suspendu ou KYC non vérifié; relecture GET /api/mobility/partner/me no-store sans nouvelle API ni mutation. 8b2b52a1 : application du contrat aux liens NAV du tableau de bord et navigation inter-espaces native; single-flight, session propriétaire et route/nonce/expiration réévalués après lecture, refus explicite FR/EN, aucune navigation vers espace métier sur résultat incertain. Retour de sécurité vers tableau de bord conservé. fd29d6c4 : ajout test de contrat avec cas positifs et négatifs (autre catégorie, route admin, auto-navigation, suspension, KYC en attente, absence de profil) et vérification des deux points d'appel. Pas d'exécution locale complète : accès Git direct indisponible dans l'environnement, écritures effectuées via GitHub.
- Campagnes : 9d7aa3fe B8 48788092993 et Web 48788092919 CANCELLED; 8b2b52a1 Web 48788097818 et B8 48788097930 en cours au relevé; fd29d6c4 B8 48788106095 pending, Android 48788106155 in_progress. Aucun résultat du dernier candidat n'est encore établi, aucune promotion de route.
- Registre conservé 20/52 COMPOSE_CODED_PENDING_QUALIFICATION, 32 partielles (B4 12, B6 19, B2 1), 65 fallback. Le tableau de bord prestataire reste partiel : construction native inscription, convention, sélection KYC, états non vérifiés, qualification multi-rôles et appareils à terminer. Preview Vercel exacte et recette DB hébergée isolée non démontrées. Aucune mutation réelle de compte, base, paiement, secret ou production. Aucun merge main.
- Prochaine reprise : contrôler 48788106095 et 48788106155, vérifier Web 48788097818 (SHA applicatif antérieur au seul ajout test), obtenir B6 exact candidat et fermer les réserves du tableau de bord avant promotion. Maintenir les 20 acquis et les 32 routes résiduelles.
- Preuves : https://github.com/kenzimayaka-glitch/Jobly/commit/9d7aa3fe4d7b7369172715e4143b603fadeaddfa ; https://github.com/kenzimayaka-glitch/Jobly/commit/8b2b52a17c47c53e4c5ee6129aa632a0a97fa498 ; https://github.com/kenzimayaka-glitch/Jobly/commit/fd29d6c43f1a2f926db1ccae0a7c143ba4f98ee9.

---

# 11/12/2026 — BULK 52, vague +10 pages Compose, clôture du code B6
- Mandat v1.6 strict, base b7220e59. Correction récupération 3db16644 : Android 48778713786 3/3 SUCCESS, instrumentation 86/86 (job 149961199439), B8 48778714010 8/8 SUCCESS. Verrou précédent levé en laboratoire.
- Six commits de construction : 833cf03f pagination serveur 50 lignes et rapports restreints aux affectations du prestataire actif/vérifié (requête inverse FK, à qualifier sur DB hébergée), hash des trois APIs réconcilié ; c0022292 raccordement Compose pagination, confirmation, refus, verrou des opérations incertaines, solde Pass ; 49417dc2 états d'erreur natifs et programmes financés paginés, filtre réel engagement/date/budget, code/capacité ; c75727ca expiration sans données, verrou de mutation profil/programmes et refresh parrainage ; 94ebe09a chargement Compose sans données ni autorisation et update nonce/owner/route exact ; 284af294 navigation par rôle, état offline sans données, libellés métier et reclassement CODED.
- 10 pages de plus classées COMPOSE_CODED_PENDING_QUALIFICATION sur parité du code des fonctions exposées par les pages Web actuelles, pas de qualification finale : /bons-plans/mobility/partner/{demandes,dossiers,trajets,validations,logements,financements,rapports}, /bons-plans/mobility/talent/programs, /partner/profile, /partner/referral. Actions exposées en Compose, chargement, vide, erreur, offline, expiration et actualisation ; API et RPC existantes réutilisées. Fallback Web de compatibilité conservé. Rapports : consultation comme écran Web existant (export non exposé par cette page, aucune extension de l'autorité). Scanner recommandations e-mail reste explicitement indisponible, comme Web actuel. Aucun transfert ou financement déduit d'une candidature. Qualification des rôles, DB distante, appareil physique, visuel/accessibilité/locales et E2E exact SHA toujours requise.
- Preuves intermédiaires : 833cf03f B6 48779841015 SUCCESS, B8 48779841025 SUCCESS, B7 48779841156 SUCCESS ; 49417dc2 B6 48780476351 3/3 SUCCESS, B8 48780476348 8/8 SUCCESS, B7 48780476311 SUCCESS ; c75727ca B8 48780824306 SUCCESS, Web 48780824242 SUCCESS, APK et confidentialité 48780824223 SUCCESS, émulateur en cours au relevé. 94ebe09a B8 48781199441 8/8 SUCCESS, Web 48781199473 SUCCESS, confidentialité Android 48781199779 SUCCESS, APK/instrumentation en cours. Dernier SHA 284af294 : Android 48781614299, B8 48781614368, Web 48781614292, B7 48781614608 déclenchés, non terminés au relevé. Ne pas agréger les SHA ni déduire 20 pages vertes.
- Bilan registre : 20/52 codées en attente de qualification (38,46 %), 32 partielles, 65 fallback hors vague. Aucun déploiement production, mutation réelle des données, compte, paiement ou secret. Pas de déclaration de livraison intégrale du prompt maître.
- Prochaine reprise : contrôle CI exacte 284af294, qualification spécifique multi-rôle/SQL/visuel, puis 32 restantes. Périmètre résiduel :
  - B4 (12) : /applications/review/[id] ; /candidatures ; /career-gap ; /career-gps ; /career-journey ; /dashboard ; /ecosystem ; /jobs/[id] ; /jobs ; /opportunity-radar ; /readiness ; /talent/cvs
  - B6 (19) : /bons-plans/mobility ; /bons-plans/mobility/partner/dashboard ; /bons-plans/mobility/talent/request ; /bons-plans/mobility/talent/status ; /bons-plans ; /campus ; /communities/[id] ; /communities ; /events/[id] ; /events/create ; /events ; /events/payment/[paymentId] ; /institution/mobility ; /institution ; /partner/kyc ; /partner/onboarding ; /partner ; /partner/payment ; /partner/settings
  - B2 (1) : /
- Preuves commits : https://github.com/kenzimayaka-glitch/Jobly/commit/833cf03fdac647b29a3ff9f1263d462c490414f0 ; https://github.com/kenzimayaka-glitch/Jobly/commit/c00222929dfca6ea032d8635c007431b9e6c5831 ; https://github.com/kenzimayaka-glitch/Jobly/commit/49417dc2e5c8a4033a40d05078d685dbca7f6e1e ; https://github.com/kenzimayaka-glitch/Jobly/commit/c75727ca9edc0a031e8892bbfccadda4ef61b7ed ; https://github.com/kenzimayaka-glitch/Jobly/commit/94ebe09a5cf023fa687868a3bd8e6453b6b509c4 ; https://github.com/kenzimayaka-glitch/Jobly/commit/284af294acba86e0a94f79a7f9fd58a5d8e8dda3.

---

# 11/12/2026 — Correction du test résiduel de récupération Android
- Base 747dd00b. Diagnostic : 84/85 tests à bb14c357, NativeRecoveryFlowTest.passwordRecoveryRequiresVerifiedAndChangedResponses, champ code non retrouvé après demande. 85/85 au précédent cb96c913. Cause précise intermittente non prouvée ; correction préventive interface et synchronisation.
- 3db16644 : NativeRecoveryScreen libère le focus et masque le clavier après validation locale avant requête ; réinitialise le scroll à chaque étape ; tags de test stables sur champs, étapes et boutons, messages. Contrat serveur inchangé (preuve isolée, aucune vérification/changement fictif, revocationConfirmed conservé). NativeRecoveryFlowTest attend explicitement les étapes et les réponses, vérifie la saisie, simule réponse asynchrone à 150 ms, conserve les assertions d'ordre des cinq actions et d'effacement. Nouveau scénario de refus d'une demande HTTP 200 sans confirmation, puis reprise après réponse confirmée. Test statique de non-régression ajouté.
- Campagnes déclenchées : Android 48778713786 et B8 48778714010, en file au relevé. 86 tests instrumentés attendus (85 précédents + 1), non confirmés. Ne pas classer le verrou vert avant résultats effectifs du SHA.
- Registre inchangé : 10 Compose entièrement codées en attente de qualification, 42 partielles, 65 fallback. Aucun changement API, base distante, production ou compte réel. Reprise : contrôle des recettes exactes, puis construction des pages partielles.
- Preuves : https://github.com/kenzimayaka-glitch/Jobly/commit/3db1664453ed49b13998c5b04868572c2efb9903 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48778713786 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48778714010.

---

# 11/12/2026 — Relevé définitif des recettes du BULK 52 (bb14c357)
- Cinq campagnes terminées, 15/16 jobs SUCCESS (93,75 %). B8 48762815417 8/8 ; B6 48762815451 3/3 ; B7 48762815518 1/1 ; Web 48762815651 1/1 ; Android 48762815583 2/3 (APK et confidentialité SUCCESS).
- Instrumentation job 149906819236 : 85 tests exécutés, 84 réussis, 1 échec. NativeRecoveryFlowTest.passwordRecoveryRequiresVerifiedAndChangedResponses : performScrollTo() ne trouve pas le champ « Code reçu par e-mail (6 à 10 chiffres) » après demande de récupération. Le texte est bien présent dans NativeRecoveryScreen.kt ; la cause définitive n'est pas démontrée. La campagne précédente cb96c913, job 149905795166, avait réussi 85/85 ; ceci suggère une possible instabilité de transition/interaction, non une preuve de panne backend. Ne pas affaiblir les assertions vérification/changement/révocation. Prochain correctif : observer étape de demande et réponse, attente explicite du passage en verify, vérifier saisie/focus/clavier ; relancer instrumentation complète.
- L'ancien défaut de compilation du test écosystème est levé : les tests instrumentés ont pu compiler et s'exécuter. Aucun échec Mobility Pass signalé dans cette campagne. Pas de qualification hosted/physique ni de déclaration vert intégral.
- Registre inchangé 10 Compose codées en attente de qualification, 42 partielles (B2 1, B4 12, B6 29), 65 fallback hors vague. Relevé documentaire uniquement, aucun changement de code ni nouvelle campagne dans cette vérification.
- Preuves : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48762815583/job/149906819236 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48762815417 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48762815451 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48762815651 ; https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48762815518.

---

# 11/12/2026 — BULK 52 : clôture du code Mobility Pass et industrialisation B6
- Mandat strict v1.6. Base 7b24702c. Relevé précédent : 48743744815 B8 8/8 SUCCESS, Web 48743744726 SUCCESS, APK/confidentialité 48743744844 SUCCESS; instrumentation non exécutée à cause de l'appel NativeEcosystemScreen(false){...} après ajout du paramètre langue (compileDebugAndroidTestKotlin). Recette 48742706705 émulateur SUCCESS : ancien défaut bridge catalogue résolu sur cette révision; ne pas extrapoler au dernier SHA.
- 693a41a1 : correction de signature du test écosystème sans modification d'assertions; Mobility Pass écran Compose dédié FR/EN : verrouillé, disponible, épuisé et indisponible, QR/code uniquement sur réponse authentifiée valide avec usages positifs, actualisation explicite; test négatif d'état/code. Parrainage : retour natif vers espace partenaire, route et propriétaire vérifiés. Profil/paiement : refus certain réaffiché en natif avec nouvelle lecture, résultat incertain interdit de répétition automatique. B8 48762311897 8/8 SUCCESS, B7 48762311660 SUCCESS, confidentialité Android 48762311745 SUCCESS; build et instrumentation/Web pas encore terminés au relevé.
- cb96c913 : actualisation de lecture commune B6 (hors écran parrainage et Pass spécifique), post-confirmation de publication service, changement affectation, consommation Pass, action sociale, candidature programme, adhésion/publication communauté ; nouveau GET canonique après confirmation seulement, message natif accessible, propriétaire attendu revalidé. Jamais de répétition automatique d'une mutation incertaine. B8 48762515726 8/8 SUCCESS, B7 48762515745 SUCCESS, confidentialité Android 48762515906 SUCCESS; compilation/instrumentation en cours.
- bb14c357 : /bons-plans/mobility/talent/pass, retrait QR/code à expiration 30 s, état STALE natif conservé et réactualisation manuelle autorisée en lecture après revalidation de session; effacement au onStop et changement d'identité; Web fallback également borné à 30 s, cache no-store, usages 0 sans code. Toutes fonctions de la page métier sont construites en Compose; classement COMPOSE_CODED_PENDING_QUALIFICATION, non vert. Vérification visuelle, interaction, CI du SHA et hébergée requises. Blob page et liste de contrôle réconciliés. Campagnes dernier SHA : Android 48762815583, Web 48762815651, B7 48762815518, B8 48762815417, B6 48762815451 lancées/en file, aucune conclusion au relevé.
- Bilan exact : 10 pages codées en attente qualification ; 42 partielles ; 65 non migrées hors vague. 52 = cible totale. Les actions communes B6 ne suffisent pas à promouvoir les autres routes. Aucun changement PROD, aucune transaction réelle, aucun secret. Aucune affirmation de fermeture intégrale.
- Prochaine reprise : corriger résultats exacts bb14c357, compléter Profil et Paiement (cap 1000, erreurs/retours), CV (import/export/preview), sélecteur (header), B2 racine, parcours métiers B4/B6. Préserver les 10 codées.
- Registre restant :
  - B4 (12) : /applications/review/[id] ; /candidatures ; /career-gap ; /career-gps ; /career-journey ; /dashboard ; /ecosystem ; /jobs/[id] ; /jobs ; /opportunity-radar ; /readiness ; /talent/cvs
  - B6 (29) : /bons-plans/mobility ; /bons-plans/mobility/partner/dashboard ; /bons-plans/mobility/partner/demandes ; /bons-plans/mobility/partner/dossiers ; /bons-plans/mobility/partner/financements ; /bons-plans/mobility/partner/logements ; /bons-plans/mobility/partner/rapports ; /bons-plans/mobility/partner/trajets ; /bons-plans/mobility/partner/validations ; /bons-plans/mobility/talent/programs ; /bons-plans/mobility/talent/request ; /bons-plans/mobility/talent/status ; /bons-plans ; /campus ; /communities/[id] ; /communities ; /events/[id] ; /events/create ; /events ; /events/payment/[paymentId] ; /institution/mobility ; /institution ; /partner/kyc ; /partner/onboarding ; /partner ; /partner/payment ; /partner/profile ; /partner/referral ; /partner/settings
  - B2 (1) : /
- Preuves : https://github.com/kenzimayaka-glitch/Jobly/commit/693a41a15ac7ad4bce20f564eb7ef9a8cf5b6c7b ; https://github.com/kenzimayaka-glitch/Jobly/commit/cb96c9130898b404c74fe2232dd24b4da4566c52 ; https://github.com/kenzimayaka-glitch/Jobly/commit/bb14c357ac0a29bdf92a40a11626a4629f7eb740.

---

# 11/12/2026 — BULK 52 pages Compose : CV, sélecteur, présentation B6 commune
- Mandat : 52 pages déjà engagées, dont 9 codées en attente de qualification et 43 partielles (B2 1, B4 12, B6 30). Conserver 65 fallback hors de cette vague. Prompt maître v1.6 inchangé, aucune promotion sans parité complète. Base f6cd7239.
- 2ca90685 : B4 /talent/cvs, éditeur Compose de huit champs (nom, titre, email, téléphone, résumé, compétences, expérience, formation), contrôle exact des clés et bornes, confirmation explicite, reprise du brouillon et appel aux mêmes traitements propriétaire de sauvegarde/prévisualisation. Aucun upload automatique, token, chemin de stockage ni paiement transmis au bridge; version éditée en session, profil/compétences synchronisés par les API existantes. Import PDF, rendu preview, export, paiement et retour intégral de mutation restent Web; pas de parité intégrale. B4 /ecosystem : six langues, arabe RTL, photos officielles existantes, handshake différé annulable au démontage, destinations canoniques et préférence existante. Header et qualification visuelle/hosted restent ouverts. Blob CV reconcilié.
- Régression parrainage b7937875 : B8 48742706678 8/8 SUCCESS, Web 48742706660 SUCCESS, APK 48742706705 SUCCESS ; B6 2/3 et confidentialité échouaient uniquement sur assertions de l'ancienne projection et ancien message de scan simulé. Correction test causale sans affaiblir l'auth propriétaire/no-store/absence de mutation; vérifie désormais scan indisponible. Sur 2ca90685 : B6 48743561114 3/3 SUCCESS, B8 48743560976 8/8 SUCCESS, B7 48743561025 SUCCESS, Android 48743561047 confidentialité SUCCESS ; APK/émulateur et Web 48743560996 en cours au relevé.
- 7fca53c7 : généralisation du mécanisme commun d'ouverture automatique des vues B6 existantes, après readiness si shell requis, en ligne, une fois par route, exact pathname sans query/hash, contrôles owner/nonce et permissions inchangés. Pas de création/mutation automatique et fallback explicite conservé. CV Dialog SecureOn + padding clavier; tests de rejet de champs inattendus, téléphone trop long et tentative de mutation sans brouillon. Nouvelle campagne Android 48743744844, B8 48743744815, Web 48743744726 lancées, non terminées au relevé. L'ancienne instrumentation 48742706705 restait en cours : ne pas conclure à la résolution du bridge jobs avant preuve.
- Registre conservé : 9 COMPOSE_CODED_PENDING_QUALIFICATION, 43 partielles, 65 fallback. Construction des 52 non terminée; nouveau mécanisme commun ne constitue pas une preuve de parité par route. Pas de déploiement réel, mutation DB, secrets ou paiement. Priorités restantes : finaliser B2 root, B4 CV import/export/preview/persistance et autres actions, B6 parité métier et médias/dates/GPS/KYC, paiement pagination >1000, rôles et parcours multi-acteurs. Contrôle exact SHA et appareil physique/hosted encore requis.
- Périmètre 52 figé et vérifié contre registre :
  - 9 codées à préserver : /auth/activation ; /auth/recovery ; /decouvrir-jobly ; /download ; /institution/login ; /legal/privacy ; /legal/terms ; /partner/login ; /pass/[code]
  - B4 12 partielles : /applications/review/[id] ; /candidatures ; /career-gap ; /career-gps ; /career-journey ; /dashboard ; /ecosystem ; /jobs/[id] ; /jobs ; /opportunity-radar ; /readiness ; /talent/cvs
  - B6 30 partielles : /bons-plans/mobility ; /bons-plans/mobility/partner/dashboard ; /bons-plans/mobility/partner/demandes ; /bons-plans/mobility/partner/dossiers ; /bons-plans/mobility/partner/financements ; /bons-plans/mobility/partner/logements ; /bons-plans/mobility/partner/rapports ; /bons-plans/mobility/partner/trajets ; /bons-plans/mobility/partner/validations ; /bons-plans/mobility/talent/pass ; /bons-plans/mobility/talent/programs ; /bons-plans/mobility/talent/request ; /bons-plans/mobility/talent/status ; /bons-plans ; /campus ; /communities/[id] ; /communities ; /events/[id] ; /events/create ; /events ; /events/payment/[paymentId] ; /institution/mobility ; /institution ; /partner/kyc ; /partner/onboarding ; /partner ; /partner/payment ; /partner/profile ; /partner/referral ; /partner/settings
  - B2 1 partielles : /
- Références : https://github.com/kenzimayaka-glitch/Jobly/commit/2ca9068520064820100710f8455ed2eecf257766 ; https://github.com/kenzimayaka-glitch/Jobly/commit/7fca53c7b92400278a119a2aafd3d678fb15c965 ; campagnes https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48743744844 et https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48743744815.

---

# 11/12/2026 — Prompt maître : B4 détail offre et B6 parrainage, reprise native
- Base 1d1b6f6c. Contrôles définitifs passe précédente : B6 48738657165 3/3 SUCCESS ; B8 48738657099 8/8 SUCCESS ; Web 48738571265 SUCCESS ; Android 48738571258 confidentialité et APK SUCCESS, émulateur 80/81 (échec NativeTalentBridgeTest.trustedJobsCatalogPaginationDetailAndReset, assertion Unexpected synthetic bridge response). L'ancienne attente progress==100 ne prouvait pas la disponibilité des scripts de fixture. Pas de cause définitive sans nouvelle exécution.
- 06f36521 : B4 /jobs/[id] : boutons Compose explicites Postuler, Favoris, Partager dans six langues; contrat Android refuse action inconnue ou offre expirée, favori sans disponibilité, partage non autorisé. Bridge strict route/owner/nonce, session revalidée au clic, une seule action, réutilisation des handlers Web canonique apply/toggleFavorite/shareOffer; aucun envoi automatique, aucun nouvel endpoint, aucune URL externe/credential dans le snapshot. Actions nécessitent encore retour natif, confirmation de fonctionnement des ouvertures externes et parité complète des états. Test de contrat négatif et test fixture attend désormais document + bridge + script prêt avant assertions inchangées. Blob source page reconcilié. B8 48742528787 8/8 SUCCESS ; B7 48742528827 SUCCESS ; Android 48742528756 privacy SUCCESS, build/émulateur en cours ; Web 48742528801 en cours.
- b7937875 : B6 /partner/referral : projection propriétaire du statut KYC réel via Partner et PartnerKyc, code et lien, copie/partage Android existants, écran scrollable, FR/EN ; détection de recommandations e-mail explicitement indisponible, l'ancien détecteur retournait une liste vide sans lecture. Pas de fausse détection ni commission simulée ; état désactivé sur Web et Android. Auto-ouverture tentée avec handshake existant, nouveau test de refus scanAvailable:true et fixture KYC. Blob API reconcilié. Pas de déclaration de fonctionnalité Gmail effective.
- Campagnes de b7937875 lancées : B6 48742706581, B8 48742706678, B7 48742706773, Android 48742706705, Web 48742706660, en attente/actives au relevé. Preuves accessibles via https://github.com/kenzimayaka-glitch/Jobly/actions/runs/ID. Ne pas agréger en vert sur un SHA différent.
- Registre inchangé : 9 Compose codées en attente de qualification, 43 partielles, 65 fallback. Les deux routes complétées fonctionnellement restent partielles : intégration interactive du détail, auto-ouverture déterministe, scanner réellement raccordé si autorisé par le périmètre métier, parité langues/visuelle et hosted non démontrées. Prochaine priorité B4 CV et sélecteur d'univers puis B6 Mobility/événements ; terminer profil/paiement (erreurs et cap 1000). Aucun déploiement production, secret, compte ni mutation DB réelle. Prompt maître v1.6 inchangé.

---

# 11/12/2026 — B6 : reprise prioritaire profil et paiement partenaire, historique natif
- Mandat strict JOBLY prompt maître v1.6 : reprise des 43 pages partielles, aucun élargissement fonctionnel. Base 3d51967d. B2 précédent désormais confirmé : B8 48737533479 8/8 SUCCESS, Android 48737533407 3/3 SUCCESS, B7 48737533487 SUCCESS, Web 48737419352 SUCCESS sur c00a7ac0 (diff cdf1f72a sans changement Web applicatif). Pas de qualification hosted/physique.
- eb10339c : projection GET existante /api/partner/native-referral, sélection des coordonnées exclusivement pour /partner/profile et /partner/payment, double contrôle id et userId propriétaire; pas de provisionnement, réponse privée no-store, aucune donnée KYC brute. Code de parrainage sur profil. Historique de commissions réel propriétaire, tri déterministe, montant/date/statut/devise, 50 éléments/page et maximum 1000 lignes source vérifiées; refus explicite si volume supérieur, aucune donnée fictive ni transfert. Compose : préremplissage opérateur/numéro, choix opérateur, confirmation, rafraîchissement après PUT canonique, pagination précédente/suivante. Contrats Android refusent données de paiement sur autre route et saut de page.
- 8bb1a258 : ouverture native automatique tentée après handshake, synchronisation des champs Web au retour de mutation uniquement après revalidation de la session; labels techniques masqués pour profil/paiement. Inventaire API et page réconcilié aux blobs réels, test statique adapté, B9 SUCCESS. Pas de promotion : preuve interactive de l'ouverture et des retours d'erreur reste à établir; paiement plafonné à 1000 lignes, états et parité visuelle/linguistique encore ouverts. 9 Compose codées, 43 partielles, 65 fallback.
- Première campagne eb10339c : échecs B8 inventaire/contrat et Android confidentialité (assertion ancienne signature), B6 mobility-p1 (fixture ancienne sans payoutDetails). Corrections 8bb1a258 et 4c7a4d20 : fixture réelle simulée conforme au nouveau contrat, tests supplémentaires de refus fournisseur invalide et mauvais numéro de page, preuve de conservation des champs hors périmètre. B8 48738571309 : 6 SUCCESS et 2 annulés par nouvelle campagne, dont inventaire et contrats SUCCESS; Android 48738571258 confidentialité SUCCESS, APK et instrumentation en cours; B7 48738571316 SUCCESS; Web 48738571265 en cours. [B6 48738657165](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48738657165) et [B8 48738657099](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48738657099) relancés au SHA 4c7a4d20 (diff tests uniquement), non terminés au relevé.
- Reprise suivante : vérifier résultats, finir état d'erreur et ouverture native déterministe, pagination de charge réelle au-delà du plafond sans faux total, parrainage (scan email existant non migré), détail offre/CV et sélecteur; ne pas faire passer ces routes en Compose intégral avant construction complète. Aucun secret, compte réel, paiement, DB ni PROD modifié; aucune preuve nouvelle de Vercel ou matériel physique.

---

# 11/12/2026 — Reprise construction native, activation et récupération B2
- Mandat strict prompt maître v1.6 I/J, priorité aux 45 constructions partielles et non aux 65 fallback. Base 2eebf096. Réutilisation des passerelles et règles serveur existantes, aucune modification IAM, DB, secrets, PROD ni activation d'un feature flag.
- c00a7ac0 : /auth/activation et /auth/recovery par défaut en Compose sur route HTTPS exacte et main frame. Présentation FR/EN, préférence de langue locale via canal limité, état de fonctionnalité désactivée sans requête, retour connexion et lien de récupération historique, visibilité du mot de passe et texte minimum en récupération. Toutes les étapes code temporaire, setup, OTP email, récupération d'identifiant, reset, état final et erreurs préservées. Grant/proof éphémères en mémoire, aucun token durable, API canonique inchangée. Langue des documents juridiques reste celle du référentiel officiel.
- cdf1f72a : rapprochement des deux blobs source modifiés, registre 9 Compose codées en attente de qualification, 43 partielles (B2 1, B4 12, B6 30), 65 fallback. Ajout test statique et instrumentation du contrat strict open FR/EN et état de disponibilité, footer libellés bilingues; allowlist exacte 9. Qualification réelle et visuelle, langues supplémentaires du prompt et parcours legacy / restent à traiter. Pas de statut QUALIFIED.
- Première recette B8 48737419131 7/8 SUCCESS, inventaire B9 FAILURE causé par les deux hashes source non encore rapprochés. Correction cdf1f72a : [B8 48737533479](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48737533479) en cours (inventaire B9, offline et dépendances SUCCESS au relevé), [Android 48737533407](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48737533407) confidentialité SUCCESS, APK et émulateur en cours, [B7 48737533487](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48737533487) SUCCESS. [Web 48737419352](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48737419352) en cours sur c00a7ac0 (diff cdf1f72a sans changement Web applicatif). Ne pas transférer résultats au SHA différent sans justification.
- Contre-audit complémentaire B6 profil/paiements : formulaire natif actuel sans préremplissage du numéro/opérateur exact, retour de mutation dans Web; historique commissions et autres fonctions restent à compléter. Prochain point : préremplissage privé via projection propriétaire minimale, retour/rafraîchissement natif, puis détail offre, CV, mobilité et formulaires résiduels. 43 pages non complétées par cette passe. Pas de preuve hosted positive ni appareil physique.

---

# 11/12/2026 — Rééquilibrage construction Compose : reprise des 47 pages partielles
- Mandat utilisateur : compléter les 47 pages partielles existantes avant les 65 fallback, sans promotion artificielle. Prompt v1.6 I/J/B2/B4/B6/B8/B9. Point de départ 342fa5ff : B2 3, B4 12, B6 32 partielles (47 total), 5 Compose codées non qualifiées. Cible 52 codées, 0 partielles. Inventaire exhaustif conservé dans le registre natif.
- 1af535a2 : /partner/login et /institution/login, formulaire Compose ouvert par défaut via canal exact main-frame/HTTPS/nonce, aucun déclenchement automatique de l'authentification. Ajout des liens Première connexion et Mot de passe oublié, règles historiques MANAGED_ACTIVATION_ENABLED / identité v2, destination native strictement limitée, blocage pendant authentification, purge du mot de passe avant navigation, aide spécifique Institution et bornes identifiant/secret. Authentification Web IAM canonique, vérification prestataire actif/vérifié ou habilitation institutionnelle inchangées. Tests de contrat statiques et instrumentation ajoutés. Web accessible comme repli, non requis pour saisir le formulaire de ces deux routes.
- cc03994d : ouverture native différée et annulable au démontage React, registre des deux écrans passé à COMPOSE_CODED_PENDING_QUALIFICATION (construction des contrôles fonctionnels de la page historique, pas preuve de parité visuelle, de langues, d'authentification réelle ou de qualification). 7/117 codées, 45 partielles, 65 fallback, 0/117 QUALIFIED. Les 45 autres restent explicitement ouvertes : B2 3, B4 12, B6 30.
- Candidat précédent e17d12a2 : Android 3/3 SUCCESS, B6 3/3, B7 1/1, B8 8/8 SUCCESS; Web seul FAILURE (127/128 contrôles HTTP, /public/recruitment-listing/[token] inconnu : source notFound()). Correction cc03994d de la recette : statut 404 exigé exclusivement pour cette route avec le token synthétique absent, type HTML vérifié; autres assertions conservées. Ne pas assimiler 404 de sécurité à disponibilité métier, ni transférer ancien résultat au nouveau SHA.
- Recettes 1af535a2 : B8 48735262524 SUCCESS au relevé; Android/Web en cours. Nouveau candidat cc03994d : [Android 48735434799](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48735434799), [B7 48735434763](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48735434763), [B8 48735434886](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48735434886), [Web 48735434833](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48735434833), non terminées au premier relevé. Aucun compte réel ni secret ni PROD modifiés. Pas de nouvelle preuve Vercel. 
- Contre-épreuve cc03994d : B7 SUCCESS, B8 7/8 SUCCESS; contrat natif 149814614163 FAILURE exclusivement sur l'allowlist historique des cinq routes Compose (diff : /institution/login et /partner/login). Correctif test 3a4c001f ajoute ces deux routes exactes à la liste attendue, sans suppression de contrôle. [B8 48735611126](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48735611126) et [Android 48735611204](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48735611204) relancés, non terminés au relevé. Web 48735434833 en cours au relevé. Ne pas déclarer qualifié.
- Check final 11/12/2026 : cc03994d Web 48735434833 SUCCESS (14/14 tests préalables, 128/128 HTTP dont token public inconnu 404 attendu), B7 48735434763 SUCCESS 1/1. 3a4c001f Android 48735611204 SUCCESS 3/3 (129/129 contrats/confidentialité, 79 tests instrumentés terminés et build successful), B8 48735611126 SUCCESS 8/8. 13/13 derniers jobs par périmètre sur ces deux SHA distincts, pas une campagne unique au SHA exact. Aucun échec résiduel sur ces relances. Registre inchangé : 7 Compose codées en attente de qualification, 45 partielles, 65 fallback. Aucun E2E hébergé positif ni validation physique supplémentaire.
- Reprise construction : terminer la parité UI et métier des 45 routes restantes du registre, en privilégiant contrats de récupération/activation, détail offre et CV, formulaires et mutations B6, puis catalogues et historique. Les autres actions natives, médias, GPS, pièces, atomicité, accès et traductions doivent être effectivement codés avant promotion de leur route; ne pas substituer un aperçu à la construction. Une page codée reste à qualifier au SHA exact.

---

# 11/12/2026 — P1 globales : reprise simultanée et qualification consolidée

- Mandat strict prompt maître v1.6, sections I/J, B0/B2/B4/B5/B6/B7/B8/B9. Reprise b1d0ae46, aucun élargissement produit. Rôles : architecture native, backend/finances, SDET, sécurité et release. Aucun changement PROD, IAM, données, secret, fournisseur ou preview; aucun force-push.
- Relevé historique vérifié : f7dd8f2c B6 3/3, B7 1/1, B8 5/5, Web 1/1, Android 3/3 SUCCESS. f8b157be Android [48732367012](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732367012) 1/3 SUCCESS, 2/3 FAILURE; logs jobs 149804529453 et 149804529462, même erreur Kotlin NativeB6DeviceInputs.kt:13 (List<String>=). Correctif minimal de séparation type générique/affectation, sans retrait d'assertion, commit d5935828. [B8 48733367281](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48733367281) SUCCESS; [Android 48733367227](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48733367227) privacy SUCCESS, APK/émulateur en cours au relevé.
- Rapprochement arbre Git non tronqué 2079 entrées, 117 pages et 218 handlers, aucun absent/extra. 48 hashes sources obsolètes corrigés dans registre (baselineBlob conservé, sourceSnapshot d5935828). Statuts inchangés : 5 Compose codées non qualifiées, 47 partielles, 65 fallback; 0/117 QUALIFIED. B2 3/7 avec construction, B4 12/37, B5 0/15, B6 33/33, B7 4/25. B6 parité intégrale 0/33 attestée.
- Commit candidat e17d12a2 : réutilisation du workflow Web isolé et extension des 33 pages B6 + 11 contrôles API aux 84 pages restantes (128 contrôles prévus, distinction rapports B6 et global). Vérifie disponibilité HTTP anonyme, redirection même origine, type de réponse; aucune preuve E2E métier réelle. B8 matrix étendue de 5 à 8 jobs : Talent/Career OS/J’IA, Recruteur/Finance (contrats et billing), inventaire/B9. Scripts pnpm test:p1-* reproductibles; B9 vérifie HEAD exact, inventaire des sources et hashes Git blobs, seuil 218 API, refus de preuve absente. Aucun affaiblissement des suites existantes. Aucun secret utilisé.
- Campagnes parallèles exactes e17d12a2 : [B6 48733838038](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48733838038) 3 jobs en cours; [B7 48733838180](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48733838180) 1/1 SUCCESS; [B8 48733838103](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48733838103) 8 jobs en cours; [Web 48733838023](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48733838023) en cours; [Android 48733838202](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48733838202) privacy SUCCESS, APK et émulateur en cours. 2/16 jobs réussis au relevé, 14 non terminés. Ne pas considérer les recettes en cours comme réussies.
- Relevé actualisé du même candidat e17d12a2 : B6 3/3 SUCCESS, B7 1/1 SUCCESS, B8 8/8 SUCCESS (y compris Talent/Career OS/J’IA, Recruteur/Finance et inventaire/B9), Android privacy SUCCESS. Total 13/16 SUCCESS, 3 en cours (Web compilation + HTTP global, APK et instrumentation émulateur), 0 échec au relevé. Le succès de la recette B9 confirme le refus de livraison en absence d'attestations, non la livraison elle-même. Parité et preview réelle restent ouvertes.
- Réserves restant ouvertes : migration native fonctionnelle des 65 fallback et complétude des 47 partielles, GPS/picker physique et transmission Compose BA/Events, atomicité BA/Finance (SQL laboratoire avant E2E), Institution Mobility et écritures B6, B2 authentification réelle, B4 Talent/J’IA et B5 ATS, B7 admin/support/finance, langues/AA/offline/endurance/performance, preuve visuelle et appareil. Vercel preview exacte toujours bloquée par configuration E2E serveur/DB/attestation non vérifiée; ne pas copier les secrets de PROD ou désactiver SSO. Le workflow historique hébergé n'est pas admis pour cette branche. Aucune recette réelle avec comptes/paiement/stockage externe ni parité intégrale déclarée. Reprise immédiate : lire 16 jobs et artefacts du SHA e17d12a2; corriger causes rouges; poursuivre migrations et tests transactionnels isolés. Les résultats de ce candidat ne doivent pas être transférés à une révision de code différente. Ce relevé documentaire n'est pas un nouveau candidat applicatif.

---

# 11/12/2026 — B6 passe 11 complément Android : GPS et sélecteur documents
- Contre-audit MainActivity : absence de gestion GeolocationPermissions et acceptTypes réduit au premier MIME. Ajout permission Android coarse/fine uniquement à la demande WebView depuis /partner/onboarding ou /partner/kyc exactes, origine HTTPS de base, mode externe refusé, callback sans mémorisation, révalidation URL au retour permission, annulation navigation/destruction ; pas de localisation en arrière-plan. Sélecteur Android supporte les MIME multiples ; périmètre BA JPEG/PNG/PDF, Events preuve JPEG/PNG/WebP/GIF/PDF, choix unique content URI pour ces routes et résultat lié à l'URL. Serveur conserve vérification signature/ownership. Tests Kotlin et statiques ajoutés.
- Ceci raccorde les capacités système natives au formulaire Web existant ; pas encore écran Compose intégral GPS/fichiers/transmission ni preuve sur appareil physique. Autres parcours Web conservent sélection multi-documents. Pas de changement de production.
- f7dd8f2c B6 trois jobs SUCCESS, B8 4/5 terminés SUCCESS, typecheck en cours ; privacy Android SUCCESS, Web/Android en cours. 56e840e0 Web SUCCESS, APK SUCCESS, émulateur en cours. Requalifier le nouveau SHA exact.

- Relevé final passe 11 : 56e840e0 B6/B7/B8/Web SUCCESS, APK et privacy SUCCESS, émulateur en cours au relevé ; f7dd8f2c [B6 48732022848](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732022848), [B7 48732022795](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732022795), [B8 48732022765](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732022765), [Web 48732023019](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732023019) SUCCESS ; Android 48732022852 privacy SUCCESS, APK/émulateur en cours au relevé. f8b157be (Android uniquement, manifest/source/tests) : [Android J'IA WebView 48732367012](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732367012) IN_PROGRESS; [JOBLY B8 — transversal quality 48732366899](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732366899) SUCCESS. Sous-recettes native-contracts 149804529836 et privacy 149804529240 SUCCESS. Aucun passage au vert de parité globale, Vercel preview exacte non créée : 5 variables publiques spécifiques vérifiées, mapping sûr des secrets E2E serveur/DB et attestation requis ; les outils actuels ne proposent pas de copie serveur à serveur sans lecture de secrets. Ne jamais copier des variables PROD ni désactiver la protection SSO. Reprise : recettes exactes Android, mapping E2E autorisé et déploiement exact SHA, GPS/picker sur appareil, parité des mutations et atomicité SQL BA/Finance en laboratoire avant application E2E. 33/33 construction, parité intégrale non attestée. Aucune production modifiée.

---

# 11/12/2026 — B6 passe 11 complément : commentaires et pièces privées
- Lecture native des commentaires Community/Bons Plans via GET canoniques, ouverture volontaire, parent de snapshot, adhésion serveur, contrôle ID de chaque commentaire, projection minimale sans photos/identité technique/email, retour natif. Limite 100 signalée, écritures existantes conservées. Tests synthétiques et Kotlin ajoutés.
- BA : réutilisation inspectEventMedia pour vérifier signature et MIME JPEG/PNG/PDF, extension issue du contenu, noms UUID, nettoyage recto si échec verso confirmé. Les uploads et enregistrement BA complet ne sont pas encore une transaction atomique ; ne pas déclarer P0 clos.
- Events : vérification propriétaire/état avant téléchargement du justificatif, nouvelle vérification avant insertion, conflit unique SQL existant 23505 -> 409. Index existant 20261105172126 bloque deux SUBMITTED concurrentes ; course revue/submit et transaction complète restent à traiter. Pas de migration ni changement de PROD.
- 56e840e0 B6 48731549215, B7 48731549159, B8 48731549160 SUCCESS ; Android/Web en cours au relevé. 88cc5f26 Android 48730421015 SUCCESS. Requalifier nouveau SHA ; preview complète encore bloquée sur mapping secret et attestation.

---

# 11/12/2026 — B6 passe 11 : preview et pagination Campus
- 88cc5f26 : B6 48730421054 SUCCESS, B8 48730421004 SUCCESS, Web 48730421006 SUCCESS (44 contrôles HTTP isolés, non Vercel), Android 48730421015 en cours au relevé initial.
- Vercel jobly-c0.6.5.1 : URL publique branche immersive confirmée E2E ofqqrryamslxoqkklraw. Ajout vérifié des 3 variables publiques branch-scoped preview : NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED=true, NEXT_PUBLIC_JOBLY_MANAGED_ACTIVATION_ENABLED=true. Aucune valeur secrète extraite ni PROD modifiée. e2e/recette diverge (844 commits immersifs, 964 derrière) : pas de fusion ni déplacement. Les variables serveur E2E, DATABASE_URL, DIRECT_URL et attestation restent à configurer via canal autorisé ; garde durcie contre coexistence de clés serveur contradictoires. Ne pas lancer une preview connectée à des secrets génériques/PROD. Aucun nouveau déploiement déclaré.
- Campus : API pagination catégorie avant découpage (50/page, tri stable, anciennes réponses 100 conservées), contrôle de paramètres et relecture authentifiée ; native choix catégories et navigation adjacente autorisée (scope/nonce/TTL). Recettes synthétiques et Android ajoutées. Recherche locale sur page, plafond source recruiter 500 et annuaire encore à qualifier, pas de parité intégrale.
- Registre/rapport mis à jour ; aucune recette réelle hébergée attestée. Priorité : résultats exacts, isolation des secrets preview, GPS/fichiers natifs et atomicité/mutations restantes.

---

# 11/12/2026 — B6 passe 10 complément : Institution et partage natif
- Reprise eba7d2c4, correction marker PAYOUT_EDIT. Fermeture supplémentaire de construction : sélection institution native parmi la liste autorisée, contrôle ID exact et nouvelle lecture serveur avant changement, déconnexion explicite via session-manager existant, évolution des candidatures et indisponibilités visibles ; partage volontaire du lien de parrainage via chooser Android, sans envoi automatique. Tests de scope et actions ajoutés. Pas de preuve hébergée réelle.
- Recette HTTP isolée active identité v2 pour le gate Institution (sinon 404 par feature flag). La preview Vercel reste bloquée par mapping E2E manquant et protection, aucun contournement. Android CI utilise l'ancienne URL E2E pour le build ; instrumentation synthétique n'est pas qualification APK connecté à la nouvelle preview.
- B6 33/33 construction, 0/33 parité intégrale attestée. Matrice contradictoire actualisée ; autres écarts (GPS/fichiers natifs, opérations Institution Mobility, écritures restantes, atomicité et revue KYC) maintenus. Relancer campagnes exactes.

- Dernier relevé : eba7d2c4 B6 [48730142226](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730142226) SUCCESS, B8 [48730142225](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730142225) SUCCESS, Android 48730142305 IN_PROGRESS, Web 48730142255 IN_PROGRESS au relevé précédent ; recette 0bc597cc 48730018101 CANCELLED par concurrence. Sur 88cc5f26 : [JOBLY B8 — transversal quality 48730421004](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730421004) IN_PROGRESS; [Android J'IA WebView 48730421015](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730421015) IN_PROGRESS; [JOBLY immersive — isolated Web compilation 48730421006](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730421006) IN_PROGRESS; [JOBLY B6 — ecosystem contracts 48730421054](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730421054) SUCCESS. Aucune campagne annulée n'est une preuve ; requalifier au SHA exact. Vercel : 0 recette exacte authentifiée, blocage de configuration inchangé. Pas de vert global.

---

# 11/12/2026 — B6 contre-épreuve : correction marqueur PAYOUT_EDIT
- 41b48a23 : B7 48729776394 SUCCESS, B8 48729776448 SUCCESS, Web 48729776445 SUCCESS, B6 48729776430 FAILURE (2/3 jobs). mobility-p1 149795993470 32/33, test de projection Partner : argument category placé dans href, marker non navigable attendu. Correction explicite href=null, category=PAYOUT_EDIT ; test de projection renforcé et parseur/action Android vérifiés par nouvelle recette. Aucune assertion supprimée. Android 48729776438 en cours au relevé. Nouvelle qualification demandée.
- Recette HTTP isolée 48730018101 en cours sur 0bc597cc ; le nouveau code modifie aussi la projection donc nouvelle campagne Web attendue. Vercel exact SHA toujours non attesté, aucune recette hébergée authentifiée déclarée.

---

# 11/12/2026 — B6 matrice contradictoire et recette HTTP isolée
- Matrice détaillée des 33 routes : [B6-QUALIFICATION-CONTRADICTOIRE-20261211.md](docs/design/B6-QUALIFICATION-CONTRADICTOIRE-20261211.md), construction, écart de parité, scénario négatif, preuve requise. 33/33 construction ; 0/33 parité intégrale attestée ; Vercel exact SHA bloqué. Aucun ancien résultat transféré.
- Nouvelle recette e2e/b6-isolated-http.mjs : démarrage de l'application réellement compilée sur runner, 33 routes, 11 contrôles API anonymes, aucun backend externe ni secret, artefact JSON. Ajout au workflow Web isolé existant pour éviter un build supplémentaire. Ce n'est PAS une recette Vercel ni une preuve de parité native.
- Campagnes 41b48a23 lancées : Android 48729776438, Web 48729776445, B6 48729776430, B7 48729776394, B8 48729776448 ; toutes en cours au relevé initial. Nouveau SHA documentaire/recette à vérifier. Prochaine reprise : résultats CI, corrections de toute assertion rouge, ouverture preview E2E isolée seulement sur attestation, puis recettes acteurs réels et écarts de parité listés.

---

# 11/12/2026 — B6 passe 10 : contre-audit et correction parité native
- Base bdb2d780, code 9ef7410c : 5/5 campagnes SUCCESS (B6 48727508647, B7 48727508679, B8 48727508673, Web 48727508624, Android 48727508658). a3da298b également 5/5 SUCCESS. Aucun transfert de résultats au nouveau SHA.
- Contre-audit Vercel : projet jobly-c0.6.5.1, équipe portfolio-5555 ; aucune preview de la branche immersive ni du SHA 9ef7410c. Preview E2E READY historique da669d21 (e2e/recette), non pertinente pour ce code. Auto-déploiement désactivé dans vercel.json ; protection SSO active. Métadonnées de variables spécifiques à branche : seulement URL et clé publique Supabase ; attestation JOBLY_IMMERSIVE_E2E, clé serveur et DATABASE_URL/DIRECT_URL non attestées. Ne pas désactiver gate ni utiliser production. Recettes hébergées exactes bloquées avant exécution.
- Écart /partner/profile et /partner/payment : modification native des coordonnées opérateur/téléphone avec confirmation explicite et contrat strict, aucune donnée privée dans snapshot, réutilisation PUT /api/partner/profile, branche native propriétaire existant (aucun provisionnement), réponse minimale, refus d'extras, aucune transaction, pas de rejeu automatique si résultat incertain. Web legacy conservé. Recettes Kotlin et synthétiques ajoutées ; qualification hébergée et parité historique encore ouvertes.
- BA : refus document vide et dossier déjà soumis/vérifié (contrôle séquentiel, atomicité concurrente serveur encore à traiter), purge de l'état sensible au changement de compte/hors ligne/revocation, contrôle session fraîche, génération GPS, single-flight et relecture obligatoire après incertitude. Paiement Events : purge propriétaire/route, contrôle identité du paiement et session avant upload puis POST, blocage du rejeu en cas d'incertitude, statut SUBMITTED confirmé. Aucune modification de données réelles, pas de production, pas de changement IAM/SQL. Restent sélection native des fichiers/GPS, validation humaine BA, idempotence atomique serveur, historique complet, autres mutations Institution et routes B6, preuves de parité et hébergées.
- Registre 33/33 construction B6, 52/117 global ; 0/33 parité intégrale attestée. Contre-audit interne, non indépendant. B6 JAUNE.

---

# 11/12/2026 — B6 passe 9 complément : KYC/BA et paiements Events
- Construction des trois routes restantes : /partner/onboarding, /partner/kyc (même composant, ancien redirect remplacé par alias rendu), /events/payment/[paymentId]. Vue native sécurisée, scope propriétaire, statut et instructions, consentements BA explicites et brouillon paiement (moyen/référence/note). Handoff owner/nonce/route/session/TTL vers formulaire existant, GPS/pièces privées et transmission finale restent Web ; aucune transaction réelle, aucune auto-publication. Route paiement doit correspondre à ID serveur, pas de proofPath transmis au natif. Alias BA utilise rôle Partner, paiement Event rôle Talent shell sans accorder de droit serveur.
- Correction contradiction POST BA : statut Partner PENDING et kycCompletedAt null à la soumission, PartnerKyc SUBMITTED inchangé ; validation humaine indépendante requise, contrôle du coffre privé et bornes GPS. Aucun changement rétroactif sur les comptes existants, aucun nouveau workflow admin ; validation humaine complète reste à qualifier. Paiement Web : garde single-flight et correction alerte faux rejet initial.
- Recettes synthétiques exécutables B6 (consentements incomplets, draft invalide, paiement approuvé/refus scope, KYC soumis, données privées), tests Android instrumentés. Registre 33/33 B6 avec construction (partielle), global 52/117. Aucun vert de parité ; fichiers/GPS, validation humaine, E2E réel, paiement et mutations complètes à porter/qualifier. Qualification demandée via push ; aucun changement PROD, IAM, SQL ou prompt maître.
 
- Relevé de qualification vérifié : sur a3da298b, [B8 48727167580](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48727167580) SUCCESS, B6 48727167671 SUCCESS, B7 48727167655 SUCCESS, Web 48727167692 SUCCESS ; Android 48727167687 APK et privacy SUCCESS, instrumentation IN_PROGRESS. Sur 9ef7410c : [JOBLY immersive — isolated Web compilation 48727508624](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48727508624) IN_PROGRESS; [JOBLY B8 — transversal quality 48727508673](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48727508673) SUCCESS; [Android J'IA WebView 48727508658](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48727508658) IN_PROGRESS; [JOBLY B7 - privacy and route contracts 48727508679](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48727508679) SUCCESS; [JOBLY B6 — ecosystem contracts 48727508647](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48727508647) SUCCESS. Sous-recettes : B6 mobility-p1 149788524531 SUCCESS (BA/paiement synthétiques inclus), Android privacy 149788523804 SUCCESS, B8 offline 149788524779 et sécurité 149788524827 SUCCESS ; autres résultats à confirmer. Aucune recette hébergée réelle ni test GPS/pièce/finance réel, et aucune parité intégrale déclarée. Prochaine reprise : vérifier les CI exactes, corriger les éventuels rouges, achever parité native des mutations, sélecteur de pièces/GPS et preuve de revue KYC humaine avant B6 vert.

---

# 11/12/2026 — B6 passe 9 : connexions natives et correction contrat B8
- Reprise 6f8e5fbf, v1.6. 770b5b20 B6/B7/Web SUCCESS ; APK et instrumentation 48725545284 SUCCESS, privacy FAILURE. B8 48725705481 4/5, job 149782569026 : assertion choisissait val detail de ligne au lieu du booléen détail de route. Sélecteur corrigé, cinq conditions conservées, aucun test supprimé.
- Connexions /partner/login et /institution/login raccordées au pont natif existant exact HTTPS/sans query/fragment, nonce, single-flight, pas de secret persistant. Même fonction authenticate Web/native. Partner corrige incohérence body.partner.code vs réponse canonique body.provider : exige ACTIVE + VERIFIED + type connu, conformément au layout. Institution conserve IAM v2/legacy et contrôle habilitation serveur. Tests statiques et instrumentés ajoutés. Aucune production ni authentification réelle. Registre 30/33 B6 et 49/117 global construits partiellement. Recettes CI à vérifier au SHA exact.
- Reste onboarding/KYC BA et paiement Events, et parité des routes partielles.

---

# 11/12/2026 — B8 correction assertion de non-régression B6
- B8 48725348203 4/5, job 149781394844 : test provider workspace exige préfixe exact val detail=communityDetail(route), alors que la condition workspaceRoutes a été ajoutée en tête. Remplacement par contrôle de présence dans la même expression des clauses Community, Event, prestataires et nouveaux workspaces ; exigences conservées et renforcées, aucune modification fonctionnelle du parseur.
- B6 48725348083 SUCCESS et B7 48725348268 SUCCESS sur 0b0500c1 ; Web 48725348282 CANCELLED, Android encore en cours au dernier relevé. Relancer les contrats B8 et Android via push du test ; ne pas déclarer vert sans nouvelle preuve. Pas de changement PROD.

- Dernier relevé : sur 770b5b20, B6 [48725544567](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48725544567) SUCCESS (suite synthétique incluse), B7 [48725544625](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48725544625) SUCCESS, B8 48725544590 FAILURE, Web [48725544685](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48725544685) IN_PROGRESS, Android 48725545284 IN_PROGRESS. Après correction du test d70c64ff, B8 [48725705481](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48725705481) et Android [48725705461](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48725705461) IN_PROGRESS. Aucun vert anticipé. Pas de recette hébergée réelle.

---

# 11/12/2026 — B6 passe 8 complément : recettes applicatives synthétiques
- Après 0b0500c1, contrôles de non-régression : agrégats commissions refusés si nombre exact serveur différent du nombre retourné (prévention troncature silencieuse), clipboard natif refuse service indisponible. Aucun changement des règles métier.
- Suite test:mobility-p1 enrichie de recettes exécutant réellement le module de projection avec réponses HTTP synthétiques : parrainage correct/incorrect, commissions et zéro réel, montant négatif, statut KYC soumis, absence de données privées, profil, scope institution autorisé/refusé, réponse 403, Mobility. Complément aux tests instrumentés Compose. Ne vaut pas E2E hébergée avec comptes réels.
- Campagnes du commit 0b0500c1 constatées : B6 48725348083 queued, B8 48725348203 queued, Android 48725348233 in_progress, Web 48725348282 in_progress, B7 48725348268 in_progress. Nouvelle vague par push du complément ; vérifier SHA exact. Couverture de construction inchangée, 28/33 B6 et 47/117 global, parité non qualifiée.

- Campagnes du complément 770b5b20 confirmées : [B6 48725544567](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48725544567), [B8 48725544590](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48725544590), [Android 48725545284](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48725545284), [B7 48725544625](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48725544625) toutes QUEUED au relevé. Campagne Web isolée sur 0b0500c1, pas de compilation isolée attestée sur le complément ; B8 inclut typecheck. Pas de recette hébergée réelle déclenchée, pas de compte réel ni paiement testé. Relevé intermédiaire 0b0500c1 : 48725348233 Android J'IA WebView in_progress; 48725348268 JOBLY B7 - privacy and route contracts success; 48725348203 JOBLY B8 — transversal quality failure; 48725348282 JOBLY immersive — isolated Web compilation cancelled; 48725348083 JOBLY B6 — ecosystem contracts success.

---

# 11/12/2026 — B6 passe 8 : raccordements Partner/Institution
- Reprise exclusive 127d2edb, prompt v1.6, I/J B6/B8. Projections natives raccordées aux routes /partner, /partner/referral, /partner/payment, /partner/profile, /partner/settings, /institution, /institution/mobility. Bridge owner/nonce/route/session/TTL, rôle Partner/Institution distinct de Mobility, dialog SecureOn, copie explicite seulement. Institution overview exige scope serveur et institution sélectionnée ; Mobility synthèse de l'institution par défaut autorisée, opérations et sélection restent Web. Partner lit profil existant, agrégats commissions XAF bornés, statut KYC soumis distingué, opérateur sans numéro. Habilitation Partner historique et parité écritures restent réserves.
- Contradiction KYC historique : POST ba-onboarding écrit VERIFIED alors que PartnerKyc SUBMITTED et UI exige validation humaine. Ne pas propager VERIFIED pour SUBMITTED dans projection. Corriger machine d'état après contrat admin et tests ; onboarding et login restent Web ; /partner/kyc redirige vers onboarding. Aucun appel métier réel. Aucun changement PROD, IAM, SQL ni dépendance.
- Tests négatifs routes/rôles, copie exacte, données minimales, registre, scope. Registre 28/33 B6 et 47/117 global avec construction partielle, 5 B6 fallback : event payment, institution login, partner login, onboarding et KYC alias. Aucun vert de parité. Mutations profil/paiement, paramètres, pièces et consentements BA, sélection Institution et financement restent Web. Nouvelle qualification demandée par push ; contrôler campagnes exactes et poursuivre E2E hébergés multi-rôles. Contre-audit interne, pas indépendant.

---

# 11/12/2026 — B6/B8 correction causale, préparation passe 8
- Reprise 278864f2 : B6 48724038105 et Web 48724038022 SUCCESS ; B8 48724037859 4/5, contrats natifs FAILURE ; Android 48724037871 privacy FAILURE. Cause confirmée par logs 149777099330 et 149777098459 : route native-referral omise du registre. Ajout exact du handler et passage 217 à 218, aucun contrôle supprimé.
- Android 48723068705 : 63/64 instrumentation, retour confidentialité absent au clic (log 149773929285). Retour placé hors liste défilante, attente explicite du contrôle visible, test de retour conservé. Une course WebView reste possible, preuve à renouveler.
- Audit B6 : 21/33 routes construites, 40/117 global. Contradiction historique BA : POST ba-onboarding marque Partner VERIFIED alors que PartnerKyc SUBMITTED et UI exige validation humaine. Ne pas étendre cette validation automatique. Prochain chantier raccordement referral, Partner et Institution, sans modifier les droits. Aucune qualification hébergée ni mutation PROD. Qualification demandée par push ; résultats à relever au SHA exact.

---

# 11/12/2026 — B6 passe 7 : admission Partner/Institution, amorce parrainage natif
- Reprise exclusive v1.6, sections I/J B6 et B8, depuis 51f6ff9f. B6 [48723076184](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48723076184) et B8 [48723076153](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48723076153) SUCCESS sur a5a4342a ; Android [48723068705](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48723068705), [48723061935](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48723061935), [48722984437](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48722984437) encore in_progress au relevé. Les campagnes B8 intermédiaires annulées ne sont pas des preuves. Ne pas transférer ces résultats au nouveau SHA.
- Contre-audit ciblé : GET historique /api/partner/profile appelle ensureUser/ensurePartner (créations possibles) ; ne pas le réutiliser pour une simple projection native. /partner/login est en fait l'accès Mobility, distinct du parcours BA ; l'overview Institution dispose déjà de contrôles de scope. Ne pas fusionner ces autorisations.
- Construction initiale /partner/referral : projection GET interne minimale via User.authUserId puis Partner.userId existant, aucun provisionnement métier, réponse privée no-store, URL canonique referralUrl, refus des formats non bornés ; le garde de session existant reste appliqué (enregistrement d'appareil éventuel). Contrat Kotlin strict route/champs/lien, composant Compose FR/EN avec copie explicite et retour Web, tests instrumentés synthétiques et test statique B6. Pas de changement du GET historique, de droits, de paiement, de KYC ou de règles de commission.
- Le nouveau composant n'est pas encore branché au pont owner/nonce/route/session : raccorder le flux existant, expiration/purge, clipboard explicite et vérification des habilitations Partner historiques (un profil préalablement auto-créé ne suffit pas à prouver une habilitation administrative). Le GET historique et ses risques restent à auditer ; aucun rôle client n'accorde de droit. Aucun appel réel à l'API ni mutation métier effectué.
- Registre conservé à 21/33 B6 et 40/117 global (route parrainage toujours fallback jusqu'au raccordement). Les tests et workflows sont demandés par le push des chemins Android/API/test sur la branche active ; confirmer leur création et résultat au SHA exact. Prochaine reprise : pont parrainage, Partner dashboard/commissions/profil/paramètres/KYC, puis Institution, dans le périmètre déjà inventorié. B6 JAUNE ; aucune qualification hébergée ni indépendance du contre-audit revendiquée. Aucun changement PROD, SQL, IAM, dépendance ou prompt maître.

- Qualification déclenchée et confirmée sur 8916638d540565dc01c381843737ee5038e51131 : [Android 48724037871](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48724037871) IN_PROGRESS ; [Web 48724038022](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48724038022) IN_PROGRESS ; [B6 48724038105](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48724038105) IN_PROGRESS ; [B8 48724037859](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48724037859) QUEUED. Compilation Web précédente [48722977170](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48722977170) SUCCESS sur 6d578483. Aucun résultat anticipé ; le SHA documentaire suivant ne modifie pas le code.

---

# 11/12/2026 — B6 passe 6 : espace prestataire Mobility, verrou v1.6

- Admission : sections I/J, B6 (Mobility Partner), B3 navigation et B8 protection ; reprise du point 1998ff0b, quatre routes existantes dashboard/logements/financements/rapports encore WEB_FALLBACK_NOT_MIGRATED. Exigence : porter les comportements actuels en Compose sans réécrire les moteurs métier. APIs et composants existants réutilisés ; sortie exige parité, rôle/propriétaire, actions explicites, états, tests Android et métier, preuve hébergée et contre-audit. Prompt maître inchangé.
- Passe 5 : 48722228639 Android 3/3 SUCCESS sur 8acfa71c ; 48722228647 B8 5/5 SUCCESS ; 48722169180 Web SUCCESS sur 597f1776 ; B6 48722223157 3/3 SUCCESS. Contre-audit du code : malgré ces campagnes, le parseur NativeB6CatalogContract omettait les routes prestataires du booléen detail et rejetait leurs heading/summary réels. Correction a37956ac, test de parsing d'une vraie structure JSON (synthétique) 75f05b98. Ne pas interpréter les campagnes précédentes comme preuve de fonctionnement de l'écran réel.
- a8559716, dbcaa80e, a37956ac, 2a3e12f7, 09d9b447, 82a776da, 473a8775, a7b23287, b102dd00, 6d578483, 62606dd4 : dashboard natif pour profil ACTIVE/VERIFIED, raison sociale/ville, nombre services et liens strictement limités au rôle ; logements/financements catalogue et formulaire natif titre, ville, prix facultatif XAF, description, confirmation explicite, POST /api/mobility/partner/services, identité/type/titre/ville/statut de retour vérifiés, single-flight et refus de rejeu automatique incertain. FINANCE -> FINANCING fixé côté serveur existant. Aucun financement accordé, aucun nouveau droit. Rapports natifs GET canonique, intersection avec les affectations du prestataire non DECLINED/CANCELLED et du bon type afin de ne pas afficher les dossiers des autres rôles cumulés (API rapporte union des droits). Pas de changement de l'API de rapports ou de l'export existant. Pas de token, document KYC ni contact privé dans snapshot. Rôle explicite du snapshot contrôlé contre la navigation native au chargement, au changement de route/rôle et à l'action. Navigation Web du prestataire exige aussi VERIFIED+ACTIVE.
- 75f05b98, f1788193, a5a4342a : tests JSON Android de parsing affectation, refus lien financier pour transport, publication par bon rôle et prix négatif, assertions statiques, VM synthétique de rapports mixtes et brouillon sans autorité choisie. [48722977052](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48722977052) B6 3/3 SUCCESS sur 6d578483 avant nouveaux tests ; [48723076184](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48723076184) B6 sur a5a4342a queued, [48723076153](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48723076153) B8 pending, [48723068705](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48723068705) Android sur f1788193 APK/émulateur IN_PROGRESS et privacy queued, [48722977170](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48722977170) Web sur 6d578483 IN_PROGRESS au relevé. Aucune anticipation.
- Registre 160a632d : B6 21/33 routes avec construction native (1 Compose codée, 20 partielles), 12 fallback ; global 40/117 avec construction, 77 fallback. Réserves : inscription initiale/KYC/convention restent Web, confirmation et actualisation après mutation reviennent au Web, rapports natifs bornés et exports non portés, preuve multi-rôles réelle, langues, accessibilité, hébergement et instrumentation exacte non attestés. B6 JAUNE. Prochaine reprise selon J : routes Partner BA et Institution encore fallback (auth, onboarding/KYC, profil, commissions, parrainage, settings, dashboard et Mobility), paiement Events et parité résiduelle. 
- Contrôle v1.6 : changements justifiés exclusivement par les routes inventoriées et la correction causale de parsing ; aucune nouvelle fonctionnalité, dépendance, migration SQL, modification IAM, transaction réelle, déploiement PROD ni changement de prompt. Contre-audit interne, non certification indépendante. Verrou maintenu jusqu'à 100% prouvé.

---

# 11/12/2026 — Reprise sous verrou v1.6 : B6 prestataires Mobility, passe 5

- Admission v1.6 : prompt maître sections I/J, B6 (Mobility Partner), B3 (navigation par rôle), B8 (session et protection). Quatre routes déjà inventoriées WEB_FALLBACK_NOT_MIGRATED : /bons-plans/mobility/partner/demandes, /dossiers, /trajets, /validations ; réutilisation obligatoire de PartnerAssignments et du contrat canonique GET/PATCH/POST /api/mobility/partner/assignments, et du shell/bridge existant. Critères de sortie : parité native, contrôle propriétaire et rôle, états/actions, échecs/rejeu, tests Android et métier, qualification hébergée et contre-audit. Aucune extension produit ou changement du prompt.
- Preuves de la passe 4 : Android 48721046333 sur a8d00321 3/3 SUCCESS (privacy, APK, émulateur), B8 48721046440 5/5 SUCCESS (typecheck, sécurité/auth, offline, contrats natifs, dépendances), B6 48720998186 3/3 SUCCESS. Réserve d'assertion auth levée sur cette campagne, pas certification générale B8 ou parité hébergée.
- Construction 63e8293b, 0d1795b5, 04ab3b59, 3485e1b2, c738d5ff, 7d180b5d, 597f1776 : quatre routes prestataires raccordées au même écran Compose avec données réelles d'affectation, titre, trajet, distance, montant convenu, référence dossier, statut, actions explicites. Contrôle du propriétaire et route/nonce/session du bridge, profil actif et KYC vérifié, rôle FINANCE/HOUSING/TRANSPORT distinct, mapping FINANCE -> FINANCING (contradiction vérifiée dans API services), refus de données hors rôle. Validation transport = uniquement IN_PROGRESS, aucune transition sur cette route. Consommation Pass uniquement TRANSPORT/HOUSING en cours avec code valide, confirmation, aucun stockage du code, même RPC serveur via API canonique, jamais /partner/validate (subvention). Transitions autorisées sur les autres routes selon état existant, relecture GET de l'identité/statut pour confirmation, aucune relance automatique incertaine. Aucun changement des règles de financement, des API, du backend, du KYC ou de l'IAM. Retour au Web existant après opération pour réconciliation ; autonomie native complète et concurrence multi-acteurs encore à qualifier.
- Tests c88109f8, 5b484dea, 8acfa71c : contrat Android rôle/route/id, refus hors rôle, validation sans transition, tests VM avec données synthétiques sur le dispatch et profil non vérifié, assertions de réutilisation des API et absence de persistance. [48722223157](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48722223157) sur 5b484dea : B6 3/3 SUCCESS, incluant nouveau test Mobility. [48722228639](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48722228639) sur 8acfa71c : privacy SUCCESS, APK/émulateur en cours ; [48722228647](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48722228647) B8 contrats natifs/offline SUCCESS, autres jobs en cours au relevé ; [48722169180](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48722169180) compilation Web sur 597f1776 en cours. Ne pas transférer résultats entre SHA sans preuve.
- Registre 9026ab7b : B6 17/33 routes avec construction native (1 Compose codée et 16 partielles), 16 fallback ; global 36/117 avec construction, 81 fallback. Pas de déclaration de parité intégrale. Réserves : test réel multi-acteurs, réponse RPC/consommation et scan sur appareil, accessibilité/langues, parcours hébergé, autonomie native sans retour Web, tests exacts des nouvelles campagnes. Prochaine reprise dans B6 uniquement : dashboard prestataire, services logement/financement, rapports ; puis autres routes résiduelles et lots autorisés J. 
- Contrôle anti-dérapage : conforme au périmètre I/J/B6/B3/B8 et contrats existants ; pas de nouveau projet, exigence, dépendance, transaction réelle, déploiement PROD, migration SQL, changement IAM ou secret. Contre-audit raisonné interne, non certification indépendante. B6 JAUNE ; verrou v1.6 maintenu jusqu'à livraison prouvée 100 %.

---

# 11/12/2026 — Mandat impératif : verrou de non-dérapage JOBLY 360° (v1.6)

- Décision explicite du propriétaire : limiter intégralement l'exécution au prompt maître jusqu'à livraison à 100 %. Addendum v1.6 inscrit au référentiel officiel, commit 61a47649 : docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md.
- Exécution exclusivement B0–B9 et addenda validés ; aucun chantier, fonctionnalité, refonte ou optimisation non rattaché à une exigence résiduelle du prompt. Les travaux parallèles internes et corrections causales de sécurité/parité nécessaires demeurent autorisés. Aucun élargissement, aucune modification d'une décision validée sans mandat explicite du propriétaire.
- Gate de chaque passe : section/addendum et lot, exigence, route/contrat, réserve attestée, delta minimal, test et preuve au SHA, contrôle contradictoire de conformité, mise à jour de continuité. Reprendre les acquis, ne pas refaire les travaux qualifiés. Ne pas assimiler aperçu/compilation/couverture à parité native intégrale. Aucun passage au vert sans preuve, aucune déviation silencieuse.
- Point de reprise technique inchangé : entrée précédente B6 passe 4 et B8 ; contrôler les campagnes déjà engagées, puis poursuivre exclusivement les exigences résiduelles du référentiel, dans ses dépendances. Le verrou reste actif jusqu'à 100 % de livraison prouvée selon J, zéro P0/P1 et bilan contradictoire. Les blocages externes restent déclarés ; aucun travail hors mandat pour les contourner. Aucune modification produit, production, paiement, IAM, données ou migration SQL dans cette passe de gouvernance. Contrôle de périmètre : conforme ; qualification produit : inchangée.

---

# 11/12/2026 — Reprise stricte du prompt maître JOBLY 360°, B6 passe 4 et contrôle B8

- Référentiel relu : docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md, v1.4 + addenda impératifs v1.1/v1.2/v1.5 ; aucune modification du prompt. Conserver portrait détouré à droite, silhouette inchangée, parallaxe modérée, rotation J’IA, design system et navigation native, 117 pages / 217 API et 174 recettes historiques. Reprise ciblée B6 depuis 912a4d8, avec contrôle B8. Pas de certification indépendante ni de preuve physique/hébergée nouvelle.
- Vague 3 : Android 48695094426 (0ff5e558) 3/3 SUCCESS, Web 48695012250 (f32d5455) SUCCESS, B8 48695094361 4/5 (auth rouge). B8 log 149681771261 : ancienne assertion if (!password) return setMessage ne correspond plus au gestionnaire commun login(input?) qui contrôle secret et report. d6d88144 renforce le test sur la fonction exacte, même garde non vide, transmission du secret, absence de règles nouveau mot de passe et ordre de contrôle. Aucun changement IAM, aucun relâchement des exigences. Nouvelle preuve B8 attendue.
- 2a4b406d, 50c45160, 7b4d8838 : correction causale Mobility : préflight /api/matches/last-accepted utilise le même helper readAcceptedMobilityOffer que le POST /api/mobility/request, identité propriétaire et candidature recruteur uniquement, ordre déterministe paginé, recherche dans les 10 offres récentes par candidature comme contrat historique, statut accepté et salaire positif, réponse privée no-store. Ne plus assimiler le stade INTERVIEW à une offre acceptée. Les conventions, droits et seuil financier restent ceux du POST canonique. Pas de mutation DB effectuée. Coût de la pagination et cas de concurrence à qualifier.
- 0bedbec3 : estimateur valide les clés de villes propres, logement et salaire fini/non négatif, no-store. 8a238e56, f93b7154, 7c7e2ef8, 8700c972, 2c030a37, 32a1640f, 861864dc : formulaire Android Compose avec catalogue des villes existantes, logement, salaire hypothétique, GET HTTPS /api/mobility/estimate sans token/cache/redirection, réponse bornée et métriques réelles. Web annule les réponses obsolètes. Simulation distincte de l'éligibilité et de tout accord. Carte reste Web. Accès direct preview protégée et UX à qualifier.
- 0fd3646e, f623e3c3, 614d1d36, cd89272b, 2bd43746 : préparation native de demande Mobility : session fraîche, offre acceptée, villes et logement, aucun salaire saisi, passage en mémoire au formulaire existant à l'étape carte, contrôle exact de l'offre affichée. Confirmation et soumission restent dans le parcours Web canonique ; pas de création native automatique, car idempotence du POST et écritures multi-tables restent non prouvées. Les trois écritures de l'indice legacy jobly-mobility-request réduites à {id}; l'ancien contenu peut subsister jusqu'à réécriture, autres consommateurs et purge à vérifier.
- b5505020, be9d0f5d, 7f2836ee, a8d00321 : tests négatifs offre entretien/salaire nul/invalide, rattachement propriétaire, sources de salaire, formulaires natifs et validation métriques. Ancien test statique sur table RecruitmentOffer déplacée dans helper a échoué (48720817339, job 149766517556), assertion corrigée pour contrôler route + helper + propriétaire + salaire. [48720998186](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48720998186) B6 3/3 SUCCESS sur 7f2836ee. [48721046333](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48721046333) sur a8d00321 privacy SUCCESS, APK/émulateur IN_PROGRESS au relevé. [48721046440](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48721046440) B8 pending au relevé. Compilation Web intermédiaire 48720817332 annulée par commits successifs ; attendre preuve exacte du code courant, aucun vert anticipé.
- Registre 2dc06522 : B6 13/33 routes touchées (39,39%) = 1 Compose codée + 12 migrations partielles + 20 Web fallback. Global registre 117 pages : 85 Web fallback et 32 avec construction native partielle/codée ; 0/33 B6 parité intégrale attestée. La couverture de construction n'est pas la qualification. B6 JAUNE ; reprise impérative des réserves de parité et des lots indépendants B2/B4/B5/B7/B8, notamment prestataires Mobility, Partner/Institution, complétude native des actions déjà raccordées, droits, locales, accessibilité, design et preuves hébergées. Aucun changement PROD, paiement, migration SQL ou déploiement. Pas de force-push.

---

# 11/12/2026 — B6 migration Android, passe 3 : interactions Community/Bons Plans, préparation Events, Mobility Talent

- Reprise au commit 3f3991a1 sans reconstruire les deux premiers lots. Android 48692844413 (56f9b00f) 3/3 SUCCESS : privacy, APK et émulateur ; Web 48692744297 (964a3b5d) SUCCESS. B8 48692844134 4/5 SUCCESS, auth SECURITY FAILURE préexistant. Le timeout NativePublicPagesTest de la passe 1 n'a pas été reproduit sur cette campagne, cause initiale non prouvée. Ne pas confondre laboratoire avec parité hébergée.
- 18f7ff64, e0bd4615, 5405cfc5, a61c1e13, f0f96859, e67ce86d, df362143 : extension de la projection et du pont owner/nonce/route/session existant. Community réaction, commentaire textuel 1000 caractères, signalement motif autorisé, actions explicites confirmées en Compose, post connu et membership actif, endpoint canonique. Bons Plans réaction LIKE, SAVE et commentaire, états viewerLiked/viewerSaved projetés, même composant, identité et retour serveur contrôlés, single-flight, 5xx/réseau ambigu bloque le renvoi jusqu'à vérification volontaire. Lectures de commentaires, partage, proposition et modération encore Web. Pas de nouveau système métier ni changement des API de mutation.
- Events création : 7e076cec. Brouillon natif (domaine issu d'EVENT_DOMAINS, titre, description, mode, ville, organisateur, lien), validation des tailles et domaine, handoff en mémoire au formulaire Web existant, reset explicite rightsAccepted/safetyAccepted, aucune publication automatique. Dates, sous-domaines, médias, tarif et soumission restent au formulaire complet ; ne pas déclarer création native intégrale ni paiement.
- Mobility Talent status/programs/pass : b2cc2744, 70d1b9db, 7b1f8801. GET /api/mobility/request propriétaire avec identifiant local legacy utilisé seulement comme indice non fiable, exact request.id, progression, garantie et éligibilité, synthèse avances (pas échéancier complet ni carte). GET /api/mobility/programs, statut candidatures, candidature explicite vers POST /api/mobility/program-applications seulement si éligible seuil 50% et garantie recruteur ; retour programme/dossier et PENDING contrôlé, ne vaut jamais accord de financement. GET /api/mobility/pass, code et nombre d'usages validés, QR dérivé de passUrl avec bibliothèque qrcode existante, Canvas Compose, dialogue SecureOn, 30s, purge hors connexion/session/foreground via pont. Aucun token dans snapshot, aucune nouvelle persistance. Relecture GET du Web après mutation ; risque de concurrence externe du toggle, idempotence et scan réel QR à contre-recetter.
- 9c9a0d24, f32d5455, 5f910815 : durcissement route, durée QR, domaines connus, catégorie et contrôles bornés. 39ba5c3b et 0ff5e558 : nouvelles assertions Android et tests statiques, correction de l'assertion qui confondait /events/create (nouveau contrat brouillon) et route dynamique de détail. [48695094426](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48695094426) sur 0ff5e558 : privacy SUCCESS, APK/émulateur IN_PROGRESS au relevé ; [48695012250](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48695012250) sur f32d5455 compilation Web IN_PROGRESS ; [48695094361](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48695094361) B8 pas encore de jobs au relevé. Ancienne compilation annulée par les commits successifs. Aucune qualification finale anticipée.
- Registre 99c47c33 : 33 B6 = 1 Compose codée (Pass public, réserve hébergée), 10 migrations partielles, 22 Web fallback ; 11/33 routes touchées (33,33%), 0/33 parité native intégrale attestée. Les routes /events/create, Mobility Talent status/programs/pass sont nouvellement touchées. Reprise prioritaire : demande/estimateur Mobility (contradiction constatée : /api/matches/last-accepted peut retourner OFFER ou INTERVIEW, seul POST /api/mobility/request vérifie réellement l'offre acceptée, salaire, convention ; ne jamais qualifier une simple correspondance comme acceptée, prévoir idempotence avant multiplication des dossiers), lecture commentaires, carte et échéancier, événements dates/médias/paiement, propositions/modération, prestataires, Partner et Institution. Vérifier CI exacte avant poursuivre corrections. Tests DB isolée multi-rôles, accessibilité/6 locales/offline/preview exacte restent ouverts. Aucune mutation réelle, aucun déploiement PROD, aucune migration SQL ni paiement. **B6 global JAUNE.**

---

# 11/12/2026 — B6 migration Android, passe 2 : détail Events et discussion Community

- Reprise au commit 63dcad16 sans refaire les quatre catalogues ni le Pass public. Contrôle des anciennes recettes : Android 48690806031 et 48690927575, 3/3 SUCCESS chacun. Android 48691359188 (f95afcf2) privacy/APK SUCCESS, émulateur FAILURE : 57/58 tests réussis, timeout 15s sur NativePublicPagesTest.actualLauncherRendersNativePrivacyAndReturnsHome (job 149667290229). Ne pas qualifier le Pass ni la révision globale sur ce run ; cause du timeout non établie. B8 48691359104 4/5 SUCCESS, assertion auth préexistante rouge.
- 3810f01d, bac4fc6f, ca0702fb, 936be1e7 : extension du même shell Compose et du pont joblyNativeJobs aux routes exactes /events/[id] et /communities/[id], identifiants bornés, aucune permission accordée par navigation, /events/create explicitement exclu du contrat détail. Écran Event avec titre, description, date, lieu, organisateur, domaine, audience, raccordement écosystème, état de disponibilité des médias et inscription renvoyés à la vue complète. Pas de transmission de lien média privé ni d'inscription automatique.
- 6fbedaec, 5f68cb4a, 79cae8e3, 964a3b5d : projection fraîche des API /api/events/[id], /ecosystem et /api/community, /api/community/[id]/posts. Community : contrôle abonnement, rôle BANNED, adhésion réelle, posts appartenant à la communauté et publiés, compteurs, création textuelle jusqu'à 4000 caractères. Actions JOIN/PUBLISH explicites, voie POST canonique, session fraîche, single-flight, confirmation native de publication, vérification d'identité du retour serveur, aucun succès optimiste ni renvoi automatique, erreur 5xx/réseau ambigu -> verrou de la vue native jusqu'à relecture volontaire. Réconciliation Web par rechargement des données GET, protection contre l'ancien id. La confirmation du retour ne remplace pas les tests DB/idempotence ; incertitude non persistée après navigation/reload. Médias, inscription Event, réactions/commentaires/signalement/partage Community restent Web.
- 37858b86, 17de53fc : tests Android synthétiques de membre/non-membre/banni, publication bornée, routes exactes, et assertions statiques sur limites de mutation, identité et réutilisation API. Campagne 48692727195 privacy FAILURE sur l'ancien compteur figé 4 au lieu de 5 routes Compose codées. Correction 56f9b00f : assertion plus précise sur la liste exacte des cinq routes (quatre anciennes + Pass), sans suppression des contrôles. Nouvelle campagne Android [48692844413](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48692844413) et B8 [48692844134](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48692844134) IN_PROGRESS au relevé. Compilation Web [48692744297](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48692744297) sur 964a3b5d IN_PROGRESS. Aucune qualification finale anticipée.
- Registre 4f733f3d : 33 B6 = 1 Compose codée (Pass, non qualifiée), 4 catalogues partiels, 2 détails partiels, 26 Web fallback ; 7/33 routes touchées, 0/33 parité native intégrale attestée. Reprise : résultats exacts des CI, investiguer timeout privacy, puis commentaires/réactions/report Community (rejeu et toggle), création/paiements Events, propositions/interactions Bons Plans, Mobility Talent et prestataires, Partner/Institution, tests réels DB multi-rôles, parcours hébergé et langues/UX. Aucune modification PROD, paiement, mutation métier réelle ou migration SQL. B6 global JAUNE.

---

# 11/12/2026 — B6 migration Android native : première passe de construction raccordée

- Mandat utilisateur de migration complète des 33 routes B6, à reprendre sur la branche immersive sans modifier la production. Réutilisation du shell Compose et du pont joblyNativeJobs, séparation des données et autorisations métier. Rôles : Principal Android Native Architect, Principal Multi-Ecosystem Architect, IAM/Security Architect, SDET.
- Campus et Community : 8c2fc777, feb98a2a, 736b2b51, 87adf955, 893f6f5c, 9305bf1b, daef215a. NativeB6CatalogScreen et projection Web fraîche à partir de GET /api/campus/opportunities, /api/campus/institutions, /api/community. Recherche, catégories, résultats réels, annuaire, compteurs bornés, droit Community, navigation exacte vers offres et autres destinations. Pas de jeton dans le snapshot, pas de stockage local, owner/nonce/origine/route, fermeture révocation/offline/pagehide et échéance 120s. Les actions membership/posts/commentaires/report restent dans les parcours Web.
- Events et Bons Plans : 8917d059, 2c62c0a7, 872b2508, e3c2b51f. Catalogues natifs authentifiés via GET canonique, aperçu des événements publiés, catégories featured/recommended, lien détail/création, liste Bons Plans et liens Campus/Community/Mobility/Events. Médias détaillés, modération, interactions, création et paiement restent Web. Le handshake Talent sur ces deux pages est un choix de présentation, jamais un grant serveur. FR/EN, autres langues et accessibilité réelle à qualifier.
- Pass public : 825d0637, 1eeb63a6, b8e16658. Écran Compose dédié pour /pass/JOBLY-MOB-[32 hex], GET public canonique HTTPS via client Android sans token, sans cache et sans redirection, réponse limitée 8192 octets, code/statut/usages entiers vérifiés, SecureOn, état indisponible en absence réseau, expiration après 30s et purge/relecture sur retour au premier plan. Pas de consommation ni décision financière native. Choix : requête native directe limitée au GET public, aucune duplication de logique de droits. Les codes malformés restent traités par le Web; accès réel sur preview protégée, lifecycle et réseau à qualifier.
- Recettes : 0fa72d2c, c5651e4c, a791e317, f95afcf2 : instrumentation synthétique et assertions statiques ajoutées (routes, droits, owner, rejet URL externe, identité du Pass, refus valeurs invalides, lifecycle). [48690990047](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48690990047) compilation Web SUCCESS sur e3c2b51f ; [48690990013](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48690990013) B6 3/3 SUCCESS sur même SHA ; Android 48690806031 et 48690927575 privacy/APK SUCCESS, émulateurs en cours au dernier relevé. [48691359188](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48691359188) sur f95afcf2 privacy SUCCESS, APK et émulateur IN_PROGRESS ; [48691359104](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48691359104) B8 en cours. Ancienne campagne B8 48690990355 4/5, auth rouge préexistant (ne pas relâcher assertions). Ne pas attribuer preuve Android intermédiaire à la révision finale.
- Registre mis à jour 89ff3ecd : B6 1/33 route Compose codée (Pass, portée format valide seulement, qualification attendue), 4/33 migrations partielles (catalogues), 28/33 encore Web fallback. Ne pas confondre 5 routes avec du code natif et 5 routes clôturées.
- Reprise : qualifier SHA exact et corriger échecs si présents, puis migrer détail Community + actions d'adhésion/publication/commentaires/modération, Events détail/création/paiement/médias, Bons Plans interactions, Mobility Talent estimate/request/programmes/status/QR, Mobility prestataires KYC/affectations/validations/services/rapports, Partner login/onboarding/profil/commissions/parrainage/settings, Institution login/dashboard/mobility. Préserver les moteurs API, rôles distincts, confirmations volontaires, idempotence et droits serveurs. Tests DB multi-acteurs, preview immersive exacte, locales, offline, accessibilité, émulateur et physique/contre-audit restent ouverts. Aucun déploiement PROD, paiement, mutation métier ou migration SQL. **B6 global JAUNE, non clôturé.**

---

# 11/12/2026 — Relevé final CI B6 / B8

- B6 SHA e9d93262d0898633b75b210f9d5b0c58edacfa4c, [run 48689116442](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48689116442) : 3/3 jobs SUCCESS, Mobility 149659607011, Events 149659607342, Community/Bons Plans/Campus 149659607474. Contrats existants et nouvelles assertions statiques exécutés ; ni parité native, ni E2E hébergé exhaustif.
- B8 run 48688961465 : 4/5 SUCCESS (typecheck désormais vert, offline, native-contracts et dependency-audit verts), security/auth FAILURE précédemment détaillé. Réserve transverse maintenue.
- B6 : VERT sur la campagne de contrats ci-dessus, JAUNE global. Le mandat de fermeture intégrale n'est pas satisfait : migration native et qualification individuelle des 33 routes restent ouvertes. Aucun changement production.

---

# 11/12/2026 — BULK B6 transversal : audit des 33 routes, corrections Web/API et qualification dédiée

- Mandat de fermeture B6 intégrale. Rôles : Principal Multi-Ecosystem Architect, Android Native Architect, Mobility/Financial Security Architect, SDET contradictoire. Base a7abdfc005d349bcb52d0957175992ca4fa998d5. Inventaire des 33 pages B6 et de leurs composants/actions existants réalisé (source ciblée, pas revue exhaustive des 217 handlers API ni test positif de chaque action). 33/33 routes restent classées WEB_FALLBACK_NOT_MIGRATED dans le registre, y compris les préexistants hybrides. Ne pas présenter cet inventaire comme parité Compose. Registre enrichi commit 0b2f026af4f06caa8dea320c2c6b2542fb3ec7c5.
- Events : 678e444c aligne API ecosystem sur la fenêtre active publiée de la fiche ; ffe38cee isole la réponse au changement de route, annule la requête et traite 404/réseau, n'injecte pas l'ancien événement. 4dc38c74 aligne la fin exclusive catalogue/détail et impose droits/sécurité booléens vrais côté serveur (cases déjà présentes côté UI). 9820f45c ne transforme pas une publication réussie en erreur si estimation d'audience absente. Contrat de consentement resserré : consommateurs historiques POST à contre-recetter avant promotion, pas de consentement historique inventé.
- Mobility : 4db5e6dd lie l'état du Pass public au code courant, abort et contrôle format/identité/statut/usages, refus par défaut. 01742ec2 et 8a6d13ff reconnectent Validations transport (ancien placeholder) au composant PartnerAssignments, filtre TRANSPORT IN_PROGRESS, confirmation explicite, POST assignments et RPC mobility_consume_pass existants. Ne donne aucun droit de validation de subvention institutionnelle ; rôle institution ADMIN et prestataire distincts, pas de mutation financière ni preuve de consommation réelle. Effacement des lignes/codes lors d'un refus de chargement ; changement de session en cours, concurrence et révocation à contre-recetter.
- 203925f4 et 08482bea ajoutent 5 tests statiques de non-régression Events/Mobility aux suites existantes, sans supprimer de tests. e9d93262 ajoute workflow B6 dédié aux trois suites test:event-core, test:mobility-p1, test:p2-ecosystem, sans secret ni base réelle ; aucun run retourné au premier contrôle. CI Web intermédiaires annulées par changements suivants (48688885348, 48688841583), pas de vert anticipé.
- Contrôle transversal B8 run 48688961465 : dependency-audit, native-contracts, offline SUCCESS, typecheck IN_PROGRESS au relevé, security FAILURE (job 149659104433, test auth "existing username/password authentication is not blocked by new-password strength rules" ; security-core sans échec, assertion auth en échec). Aucune cause attribuée à B6 sans preuve ; ne pas relâcher assertion, coordonner B2/B8. Comparaison a7abdfc0 -> branche à 0b2f026a : 35 commits d'avance, autres modifications B4/B5/B7/B8 concurrentes observées ; conflit Git 409 à l'écriture groupée, relecture puis reprises unitaires sans force-push. Ne pas écraser ces chantiers.
- Priorité contradictoire : risque élevé (qualitatif, non probabilités inventées) sur isolation des rôles et états financiers, consentement, courses de requêtes, droits d'abonnement et révocation. Conserver moteurs API canonique Events/Mobility/Career/Recruitment et autorisations serveur ; contrôler consommateurs et données legacy. Aucun nouvel état métier, aucune migration SQL, dépense volontaire, paiement, envoi externe ou déploiement PROD.
- **B6 NON CLOS** : corrections source enregistrées ; matrice 33/33 cartographiée mais aucune migration Compose intégrale démontrée. Restent 33 routes à requalifier/migrer selon preuve, parité actions et états, composants natifs (Campus, Community, Events, Bons Plans, Mobility Talent/Prestataires, Partner/Institution), contrats positifs/négatifs multi-rôles sur DB isolée, tests réels de concurrence/consentement/Pass et intégration B2/B3/B4/B5/B7/B8, locales, accessibilité, offline, preview exacte et contre-audit. Vérifier CI B6 exacte avant tout classement vert. Ne pas relancer les acquis sans changement ni déclarer 100 %.

---

# 11/12/2026 — B7 audit contradictoire transversal et correction des frontières privées
- Mandat de clôture intégrale B7. Rôles : Principal Android Native Architect, Principal IAM & Security Architect, Principal Admin/Finance/Support Product Architect, Principal SDET et Release Architect. Reprise de la branche immersive existante, sans réécriture des API, sans promotion ni DB PROD.
- Inventaire vérifié : 25/25 pages B7 lues, 18 administration (17 sous AdminShell + bootstrap), 4 publiques Compose déjà codées, 3 support/partages. Contrats source cartographiés dans le registre a1854c80; les 21 routes Web de repli restent explicitement non migrées. Aucun changement de compteur de parité native. Preuve historique B3.1/B7.2 [48591250421](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48591250421) 3/3 SUCCESS, non preuve de parité individuelle.
- 29c944ff : AdminShell partagé révoque les projections et onglets natifs sur changement propriétaire, sortie, refresh ou modification session; époque de vérification, annulation des requêtes, remontage des enfants, droits ADMIN/canSwitchAdmin inchangés, contexte utilisateur contrôlé contre session fraîche. Contre-recette : transitions rapides, refresh pouvant effacer des brouillons, restauration sûre et révocation serveur sans événement local à qualifier.
- 605ecf06 : en-têtes privés no-store/noindex/no-referrer des documents analytics, listings recrutement et CV partagé. 9482ce97 : analytics partagé rejette expiration et réponses obsolètes, efface vue en arrière-plan/hors ligne, revalide au retour. Révocation pendant affichage continu, service worker, historiques, délivrance de headers réellement hébergée et expiration listings encore à tester. Un premier conflit 409 Git a été résolu par relecture et reprise sans écrasement.
- 4e12e9a1 : Support remonte l'espace selon propriétaire/époque, contrôle session et jeton frais avant création/réponse, bloque action si occupé. Contrats serveur requesterUserId/isInternal conservés. Contre-audit : concurrence fermeture/réponse et insert/update/audit multi-opérations existantes, idempotence serveur et restauration brouillon restent à traiter en laboratoire. Aucune mutation réelle.
- 57c489d0 + 5b90fa87 : cinq tests de contrats (inventaire, AdminShell, Support, headers réellement générés par next.config, cycle de vie analytics) et workflow isolé. [48688957905](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48688957905) SUCCESS constaté. 9/9 contrôles statiques additionnels de source constatés. Web compilation 48688686788, 48688792736 et 48688828743 CANCELLED par nouvelles révisions, pas de PASS attribué; Android 48689006214 IN_PROGRESS au relevé. Ne pas confondre garde source et recette runtime.
- Raisonnement contradictoire : accès au shell ne prouve pas chaque droit serveur; liste de pages et tests statiques ne prouvent pas migration Compose; lien expiré à la requête ne garantit pas purge de la vue; rôle/finance/bootstrap requièrent tests négatifs et concurrence isolée. Risques prioritaires : isolement administrateur et notes privées, actions financières et bootstrap atomiques, token/caches/revocation, parité des routes et brouillons.
- Restent B7 : migration native 21 routes, parité exacte des 4 publiques, actions réelles admin/finance/support/gestion comptes/modération/J’IA/partages, tests RLS et multi-acteurs isolés, FR/EN et autres langues existantes, accessibilité, performances, preview exacte et contre-audit indépendant. Préserver B2/B3/B4/B5/B6/B8, source de vérité et parallaxe v1.5. B7 JAUNE, clôture intégrale non attestée. Aucun secret, paiement, envoi réel, migration SQL, déploiement ou autre application modifié.

---

# 11/12/2026 — B9 : contre-audit transversal et verrou de livraison

Mandat de clôture B9 couplé à B0–B8. Rôles : Release Architect, Android/Web QA, Security/Data Integrity, SDET ; contre-audit raisonné par le même assistant, pas d'auditeur externe.

- 538173ebae3ab38d23c310df3ce37d183baa29a5 : registre natif rapproché de B4.6–14 pour huit routes (/applications/review/[id], /candidatures, /career-gap, /career-gps, /career-journey, /opportunity-radar, /readiness, /talent/cvs). 117 pages/217 API ; 4 Compose codées en attente de qualification, 15 partielles, 98 fallback au relevé ; aucun statut QUALIFIED attribué. Autres travaux simultanés à rapprocher.
- 6fa7e95e4539639159b436c49874175cebe93d18 : ADD_EVIDENCE legacy acceptait auto-vérification, provenance privilégiée et chemin arbitraire. Correction ciblée : refus de ces revendications et écriture DECLARED/verified=false/storageUrl=null ; flux déclaratif et variante native requestId conservés. Contre-recette serveur et compatibilité des consommateurs historiques encore requises. CI 48688790925 CANCELLED.
- 3721046254d173d83c032b6a6cdce15a85f62f20 : scripts/jobly-b9-release-gate.mjs, contrôle fail-closed inventaire, attestations par route/API/lot/dimension, SHA et absence de réserves. Fonction de décision exécutée dans environnement de pilotage sur registre réel sans attestations : refus attendu (117 pages, 217 API, 10 lots, 10 dimensions sans dossier d'attestation exacte). Pas d'exécution du fichier Node sur runner ni d'intégration au workflow de promotion ; le script vérifie la structure, pas l'authenticité. B8 48688881740 CANCELLED.
- B4.14 : 48685822830 Web SUCCESS, 48685885099 Android 3/3 SUCCESS ; B4.13 48685305631 3/3 ; B4.12 48684617833 2/3, Maven 429 documenté ; B4.11 48683984817 et B4.10 48683422489 3/3 chacun. Preuves antérieures distinctes du HEAD. Travaux simultanés : 4d17a945 puis 1cdda152d7483a5bab92181e71ed8ed4ae883e0f (B8) ; 48688589643 CANCELLED ; 48688890787 pending et 48688890722 in progress au relevé. Ne pas écraser les autres contributions.
- Vercel : aucune preview immersive retournée ; métadonnées Preview scoped sans déchiffrement : uniquement NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Mapping serveur/DB E2E non attesté. Ne pas emprunter de secrets PROD ni lancer des fixtures. 174/174 recettes historiques de da669d21 distinctes.

Contradictions : CI verte ne vaut pas parité route/rôle/plateforme ; fallback ne vaut pas Compose ; READY historique ne vaut pas hébergement exact ; propriété ne vaut pas autorité de vérification ; émulateur ne vaut pas performance, accessibilité, offline ou appareil réel ; revue par le même assistant ne vaut pas certification indépendante. Risque qualitatif élevé de faux vert si publication immédiate, aucun pourcentage probabiliste inventé.

B9 NON CERTIFIÉ : trois corrections versionnées, aucun changement de production, de coût, de visibilité ou de secrets. Reprise : figer candidat après convergence B0–B8, relancer CI exacte et contre-recettes ADD_EVIDENCE, compléter parité et stockage privé/contrôles concurrence, sécuriser mapping E2E, preview et APK concordants, attester sauvegarde/restauration, rollback, accessibilité/perf/offline et contre-audit des preuves, intégrer le gate au mécanisme de promotion. Aucun vert anticipé.

---

# 11/12/2026 — B8 transversal : audit contradictoire, corrections et qualification
- Mandat de fermeture intégrale B8, rôles Principal Offline & PWA Architect, Android Performance/SDET, Accessibility & Localization Architect, Application Security Architect et Release Engineer. Périmètre B2–B7 partagé, pas de chantier autonome ni de réécriture du moteur métier. Prompt maître et parallaxe v1.5 préservés. Baseline a7abdfc0 (B4.14) : 48685822830 Web SUCCESS et 48685885099 Android 3/3 SUCCESS confirmés ; 48685305631 Android 3/3 SUCCESS. Ces preuves ne sont pas transférées aux nouveaux SHA.
- Contre-audit source : public/sw.js, workspace /offline, lib/offline-store.ts, OfflineCoordinator, layout/CSS, provider i18n, manifeste Android, tests offline et workflow Android/B5. Risques priorisés sans probabilité numérique inventée : cache partagé de redirection/réponse personnalisée (impact critique), CV asynchrone après révocation et expiration (critique), métadonnées locales incohérentes (élevé), focus et langue document (élevé), dérive de qualification des univers (élevé). AES-GCM non exportable, 7 jours, opérations limitées et contrôle serveur préservés ; aucune extension offline inventée des paiements ou envois.
- 7e0b60ee : SW v6, rejet des réponses redirigées, URL finale différente et Vary wildcard, maintien des refus private/no-store/Cookie/Authorization ; réponse 503 neutre si shell indisponible. 45089348 : contrôle du propriétaire, échéance et session après lecture asynchrone du CV et avant divulgation, effacement des champs en mémoire à échéance, garde sur les actions locales, cibles sélectionnées 48px. 07413685 : focus clavier deux tons et forced-colors sans déplacement de layout. 38e62d4a : effet unique langue HTML/data-lang, évite divergence displayLanguage lors d'un événement de langue.
- 1cdda152 : contrôle du type/propriétaire des enregistrements IDB et de l'identité snapshot avant suppression, refus date non finie, propriété document vérifiée. Aucun changement de schéma ni suppression de données réelles.
- b1696a77, 3cfb455f : ancienne assertion SW obsolète remplacée par preuve du contrat actuel (sans assouplir confidentialité), tests exécutables VM admission cache, événements fetch et refus des navigations privées/credentials, redirection offline et fallback sans cache ; contrôles source CV et ordre de vérification owner/expiry. Tests synthétiques, pas navigateur réel. 
- c3a97984 : .github/workflows/jobly-b8-cross-platform.yml, 5 jobs (offline, security/auth, native-contracts, audit dépendances strict moderate, typecheck), Node22/pnpm10.28, frozen lockfile, aucun secret PROD, contrôle transversal automatique des modifications app/components/lib/Android/scripts. [48688809108](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48688809108) et [48688924729](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48688924729) CANCELLED, HEAD évolutif en parallèle (9820f45c Event puis 203925f4 observé). Aucun PASS nouveau attesté ; ne pas confondre annulation avec échec métier. Reprendre sur HEAD stabilisé et vérifier tous jobs sans exclusions.
- B8 reste JAUNE : offline endurance/retour réseau sur navigateur et APK, session/rejeu/concurrence/rotation et expiration en contexte réel ; audit accessibilité 48dp/AA/200%/TalkBack/clavier sur toutes routes, RTL et langues restantes, benchmarks LCP/INP/CLS/jank/mémoire/batterie, appareil physique si disponible, parité Web/PWA/Compose par rôle, audit exact sécurité/dépendances, preview isolée exacte et régression intégrale des lots B2–B7. Le registre de parité 117 routes est en retard sur le code ; aucune clôture B8 globale tant que ces preuves manquent. Maintenir CI stricte et préserver les autres travaux simultanés ; aucun coût, déploiement PROD, paiement, migration DB, modification de secret, ou contre-auditeur externe revendiqué.
---
 
# 11/12/2026 — B5 Recruteur / Recruitment 360° — contre-audit transversal et remédiations P0
- Mandat : clôture intégrale B5 du prompt maître, sur branche immersive existante, sans confondre B5 de l'ancien registre de production avec B5 natif. Rôles : Principal Recruitment & ATS Architect, IAM/Data Isolation Architect, Android Compose Architect, Principal SDET/Release. Aucune production, migration, ressource payante, envoi réel, paiement ni donnée réelle modifiée. Conserver tous acquis B4 et parallaxe v1.5.
- Audit des 15/15 fichiers de pages B5 et des composants partagés RecruiterDashboard/RecruiterJobForm, lecture ciblée des handlers applications, état, décisions, listings, authentification, Gmail. Registre actualisé commit 59cacf3f : 15 routes identifiées, contrats/actions renseignés, toutes encore WEB_FALLBACK_NOT_MIGRATED ; aucun portage intégral Compose revendiqué. Ne pas assimiler lecture de source à qualification.
- Contradiction P0 : GET /api/recruitment360/applications acceptait recruitmentId explicite sans intersection avec les RecruitmentRole du demandeur (service role). POST document insérait directement pour un applicationId sans contrôle d'appartenance. GET/POST de la page /recruiter/applications360 n'envoyaient aucun Bearer alors que getAuthUser exige un token. Risque statique constaté, pas d'exploitation sur PROD.
- 62df812a : autorisation lecture OWNER/HR/MANAGER/DELEGATE/JURY (alignée workspace décisions), filtre explicite refusé 403 hors scope, requêtes bornées au recrutement autorisé, vide sans job, erreur de lookup fail closed, cache GET privé no-store ; document exige rôle OWNER/HR/MANAGER/DELEGATE sur recrutement associé à l'offre. Cette décision conservatrice de rôle est à contre-valider avec les consommateurs legacy et le contrat SQL exact ; pas de nouvelle API ni changement schéma. Les RPC score/shortlist restent canoniques, leurs gardes et révocation concurrente doivent être qualifiées en DB. Le contrat URL/stockage document legacy n'a pas été certifié.
- 4d17a945 : Bearer de session pour GET et POST workspace, no-store, purge des applications lors de révocation/changement compte, génération anti-réponse tardive, relecture session et verrou d'action, erreurs visibles et actualisation ; garde des mutations sur IDs de la liste. Aucun nouveau moteur ATS, aucune décision automatique. Qualification navigateur multi-session encore nécessaire.
- 3fd53002 : 8 tests du handler réellement transpilé avec mocks service-role locaux : anonyme, scope autorisé, scope étranger, absence de rôle, erreur lookup, document étranger, jury lecture seule, document autorisé. d49964c1 : ajout dans workflow Web isolé existant, mêmes typecheck/build, zéro identifiant fournisseur. [48688766154](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48688766154) CANCELLED pendant checkout (concurrence), aucun résultat de test revendiqué. Autre intervention Mobility a avancé HEAD (8a6d13ff au relevé) ; vérifier que le prochain run inclut les quatre commits et rejouer le gate, sans écraser les travaux parallèles.
- Risques transverses prioritaires : B4/B5, PATCH recruteur et candidat/état Recruitment360 : contrôler droits par application, statutSource et concurrence, préserver prééminence recruteur et compatibilité des anciens consommateurs ; vérifier RPC transition_application appelée via service role sans actor explicite et contrat de délégation, ne pas extrapoler avant SQL isolé. B2/B5 Gmail : envoi suivi du PATCH crée un risque de double message après échec partiel ; prévoir idempotence/rapprochement et consentement, jamais envoyer pour test non autorisé. B5/B6 Mobility : accords/garanties et rapports, contraintes financières, transitions canoniques. B5/B8 talents/listings : consentement, droits d'abonnement, token public expiré/révoqué, isolation documents et exports. Dashboard : vérifier bonus première visite, génération et purge session, ne pas créer un nouveau compteur.
- Reste à construire : Compose natif 15 routes (dashboard, offres liste/création/édition, ATS/candidatures/360, talents/profil/lien public, listings, onboarding/profil/paramètres, Mobility), via pont exact owner/rôle/origine/nonce/session et allowlists, conservation du Web de repli et des contrats/actions existants ; aucune réécriture des moteurs. Qualification individuelle FR/EN/autres locales, accessibilité, offline/rotation, état d'erreur, E2E multi-rôle, tests DB concurrence/rejeu, navigateur et émulateur, preview immersive SHA exact (absente au dernier audit), qualification visuelle et appareil si possible, contre-audit indépendant.
- État : JAUNE, corrections P0 poussées, registre B5 rapproché ; 0/15 routes intégralement migrées attestées, CI finale non acquise. Pas de vert anticipé. Reprise : vérifier le run exact sur HEAD consolidé, traiter les risques d'accès/transition et Gmail, puis portage natif par familles de routes indépendantes avec tests de parité ; ne pas refaire les corrections déjà commitées.
---
 
# 11/12/2026 — B4.14 recommandations et revues périodiques natives
- Départ 1af0b0ef. 48685234564 Web SUCCESS ; 48685305631 privacy/APK SUCCESS, émulateur en cours (déclarations terrain). 48684617833 privacy/APK SUCCESS, émulateur FAILURE infrastructure Maven Central HTTP 429 (log 149644007937 : kotlin-stdlib, gson, slf4j, asm, protobuf notamment), non qualifié métier. 48683984817 Android 3/3 SUCCESS.
- be738809 : extension Career Journey Compose sécurisé, recommandations enregistrées (10 max, 3 alternatives chacune), revues historiques (5 max, dates et compteurs réels), fréquence enregistrée OFF/WEEKLY/MONTHLY, droits canPeriodicReview et consentement réel, création de revue et changement de fréquence après confirmation explicite. Aucun score recalculé ni contenu fictif. Listes bornées, champs allowlist, validation dates et IDs, SecureOn.
- 8e3b96d3, 4a564625 : raccordement aux données et actions existantes GET/POST /api/career-journey via pont owner/nonce/route/session ; action RECOMMEND, CREATE_REVIEW avec expectedFrequency, REVIEW_FREQUENCY avec expectedFrequency. Récupération mémoire et absence de renvoi automatique conservées. FR/EN uniquement.
- a31b7325 : serveur vérifie droit d'abonnement, consentement et fréquence attendue ; UPDATE conditionnel sur userId, journeyId, consentement et fréquence ; 409 si conflit. CREATE_REVIEW vérifie fréquence valide et attendue à la lecture, garde quota existant ; concurrence entre lecture et création de revue à qualifier en DB, pas de scheduler ajouté. Voie native nouvelle isolée des autres patches, legacy non réécrit.
- 2acad392, a54b7067 : tests statiques et instrumentation synthétique, refus droit/consentement/frequence absents, dates invalides et champs privés, données réelles. [48685822830](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48685822830) Web IN_PROGRESS ; [48685885099](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48685885099) Android IN_PROGRESS. Qualification non close.
- Audit stockage : /api/talent/cv/original utilise bucket talent-cvs privé, préfixe auth.id et URL signée 60s. Ne pas détourner ce bucket pour justificatifs Career Journey. Aucun bucket dédié/contrat d'upload attesté dans cette passe ; prévoir stockage privé dédié, validation contenu MIME/taille, contrôle propriétaire + mission, métadonnées serveur, URLs courtes uniquement à la demande, compensation orphelins, idempotence et tests RLS en laboratoire. Les pièces jointes restent non construites ; aucun accès stockage ni changement de configuration production. La voie legacy ADD_EVIDENCE sans requestId autorise encore champs verified/provenance/storageUrl : contre-audit nécessaire avant promotion.
- Reprise : qualification exacte, pièces jointes sécurisées, restitution native complète et restauration de saisie après échec ; tests serveur DB concurrence/rejeu, plan/quota et révocation. B4.5 shared elements, B4.8 persistance CV, B4.6/7 contre-recette, Radar→détail E2E, autres langues/accessibilité/hosted/visuel/physique et contre-audit indépendant restent ouverts. Prompt maître et parallaxe v1.5 inchangés. Aucun déploiement, mutation réelle, envoi ni paiement.
---

# 11/12/2026 — B4.13 déclarations de terrain et reprise des actions natives
- Départ b296f01a. 48683422489 et 48683984817 Android 3/3 SUCCESS (GPS/Gap/Readiness et Radar) ; 48684550628 Web SUCCESS ; 48684617833 privacy/APK SUCCESS, émulateur en cours au relevé (gestion missions/objectifs).
- 9b604ecc : variante ADD_EVIDENCE avec requestId UUID v4 stable, contrôle propriétaire et mission, acceptation explicite, champs strictement bornés, métrique/valeur/unité facultatives cohérentes, type DECLARATION/provenance DECLARED/verified false imposés, pas de fichier ni URL arbitraire, refuse combinaison avec patch parcours. Réutilise CareerEvidence.id, lecture owner-scoped et comparaison contenu, traitement conflit 23505 et renvoi identique sans seconde insertion ; aucune migration ni nouvelle API. Unicité ID et concurrence à confirmer en base laboratoire (schema.prisma absent au chemin essayé ; aucune preuve DB nouvelle). Branche legacy ADD_EVIDENCE sans requestId inchangée ; capacité historique de transmettre verified/provenance/storageUrl à contre-auditer avant publication.
- e5c5854a, e8a37406 : formulaire Compose sur mission réelle, titre, description, métrique, valeur décimale finie, unité, confirmation, SecureOn. Présente explicitement une déclaration personnelle non vérifiée, sans pièce jointe. Aucun accès caméra/PDF ni upload ajouté.
- eb20b130 : validation Web indépendante et attribution requestId avant POST existant, récupération mémoire de session des actions natives (pending/rejected/uncertain) affichée en Web, purge à changement de compte/révocation, blocage nouvelle action pendant rapprochement. Aucun renvoi automatique ; renvoi volontaire uniquement même déclaration avec même requestId ; autres actions incertaines à rapprocher manuellement. Pas de persistance après fermeture de page ni restauration intégrale dans Compose. Confirmation API distincte de rafraîchissement ; aucun succès optimiste.
- 74bc93b8, 5f785789 : tests statiques et instrumentés synthétiques (mission étrangère, preuve non vérifiée, URL interdite, métrique incohérente, bornes, anti-doublon contractuel, récupération session). [48685234564](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48685234564) Web IN_PROGRESS ; [48685305631](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48685305631) Android QUEUED. Pas de vert anticipé ni test réel DB.
- Reprise : vérifier CI exacte, recette serveur isolée de concurrence/rejeu avec identifiants identiques et contenu différent, audit de la voie legacy, restitution native du résultat et réédition des brouillons, pièces justificatives privées avec stockage/autorisation existants, recommandations et revues périodiques. B4.5 shared elements authentiques, B4.8 persistance/édition/import/PDF CV, B4.6/7 contre-recette et Radar→détail E2E restent ouverts ; parité linguistique et accessibilité/hosted/visuel/physique et contre-audit indépendant non clos. Prompt maître et parallaxe v1.5 inchangés. Aucune PROD, mutation métier réelle, envoi ou paiement.
---

# 11/12/2026 — B4.12 gestion native des objectifs et missions Career Journey
- Départ 5a21476a. 48683932998 Web SUCCESS (Radar), 48683984817 privacy/APK SUCCESS, émulateur en cours. 48683422489 Android 3/3 SUCCESS (GPS/Gap/Readiness). 48682152563 privacy/émulateur SUCCESS, APK FAILURE infrastructure Maven Central HTTP 429 (log 149635519106). Aucun échec métier attribué à cette limitation externe.
- 974e0520, 8126736a, de62c2fe : extension du résumé natif Career Journey aux objectifs/missions réels (20 de chaque max, signalement partiel), état et progression, formulaires CREATE_GOAL et CREATE_MISSION, transitions ACCEPT/REFUSE/DEFER/COMPLETE/ABANDON strictement selon état, consentement FOLLOW_UP et réévaluation REASSESS. Dialogues SecureOn, confirmation explicite, bornes/allowlists, identifiants présents dans le snapshot, aucune persistance privée native.
- f6c38307 : raccordement du pont authentifié aux actions /api/career-journey existantes, validation indépendante Web, contrôle session/nonce/génération/route et verrou client, fermeture du natif avant POST, résultat et rafraîchissement Web. Pas de nouveau moteur ni de succès optimiste. Limite : si POST échoue après fermeture du natif, les formulaires natifs ne sont pas restaurés ; reprise/état incertain et feedback natif à traiter avant parité complète. Aucune mutation réelle exécutée.
- 369fdb91, dec7eb8d : expectedStatus optionnel transmis au moteur canonique updateMission, rejet 409 si statut devenu obsolète, rejet 400 des actions inconnues. Garde CAS statut et journal/rollback existants préservés. Contrat additif ; tests d'intégration serveur/consommateurs historiques et concurrence réelle restent à faire. Consentement booléen explicite côté natif/Web, pas de CAS du consentement serveur dans cette passe.
- 0532bb0c, 431ebd90 : assertions statiques et instrumentation synthétique des états, id étranger, doublons, champs invalides, consentement ; campagne [48684617833](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48684617833) privacy SUCCESS, APK/émulateur IN_PROGRESS ; [48684550628](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48684550628) Web IN_PROGRESS. Pas de vert anticipé sur la dernière révision.
- Reprise : qualification exacte, retour résultat/draft natif en cas d'erreur, preuves terrain et pièces jointes, objectifs édition avancée, fréquence/revues périodiques et recommandations à compléter. B4.5 shared elements authentiques, B4.8 persistance/édition/import/PDF, B4.6/7 contre-recette, Radar→détail E2E, langues et accessibilité/hosted/visuel/physique restent ouverts. Prompt maître et parallaxe v1.5 intacts ; aucune PROD, paiement, envoi ou mutation métier réelle, ni contre-audit indépendant.
---

# 11/12/2026 — B4.11 Opportunity Radar natif
- Départ 09519a33. 48683391579 Web SUCCESS (GPS/Gap/Readiness), 48683422489 privacy/APK SUCCESS, émulateur en cours. 48682728630 privacy/APK SUCCESS, émulateur FAILURE infrastructure Maven Central HTTP 429 (kotlin-stdlib/reflect, annotations, log 149637510191) ; pas de preuve d'échec métier Journey dans ce log. 48682152563 privacy/émulateur SUCCESS, APK en cours au relevé.
- da4fc155 : useJobsSample commun Radar/Marché : propriétaire, revalidation session, séquence/génération, cache no-store, purge à révocation, timestamp départ requête, totalAvailable réel. Contre-recette des autres consommateurs nécessaire.
- 2453fc2b, 12ce02dc, 209d3ae5 : extension de la projection native existante (pas de nouvel état métier), route exacte /opportunity-radar, cartes maximum 4, échantillon maximum 40, provenance discovery/recruiter, id borné et déduplication, score nullable, objectifs/ville cible, expiry offre et snapshot <=120s, fermeture à expiration et lifecycle. Dialog SecureOn, actions limitées à l'offre effectivement affichée, propriétaire et URL courante. Aucun CV, jeton, preuve détaillée, URL externe ou candidature automatique.
- b54672a9 : raccordement CareerSurface aux deux réponses API existantes (/api/career-os et /api/jobs), même propriétaire obligatoire, échantillon daté, offres expirées exclues, tri par scores effectivement évalués (critères MATCH/PARTIAL/MISMATCH avec score valide), score inconnu non transformé en zéro, déduplication, ouverture de vraie route /jobs/[id]?source=... via intent natif existant. Pas de recalcul matching ni transfert des breakdowns dans Radar, pas de publication handoff de scores obsolètes. Aperçu opt-in, parcours Web existant conservé, pas de shared element authentique. FR/EN uniquement.
- f849e28d, 8fd2c389 : tests synthétiques source/id/route/score inconnu, refus doublon/jeton, clic offre, assertions fraîcheur et propriétaire. [48683932998](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48683932998) Web IN_PROGRESS ; [48683984817](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48683984817) Android IN_PROGRESS. Pas de vert anticipé.
- Reprise : contrôler CI exacte, qualifier bridge Radar→détail sur émulateur et comparatif Web, traiter limites Maven sans modifier dépendances de sécurité. Prochaine construction missions/objectifs Career Journey et consentement/réévaluation natifs. B4.5 shared elements authentiques, B4.8 persistance/édition/import/PDF natifs, B4.6/7 contre-recette et consommateurs PATCH ouverts. Parité linguistique/accessibilité/hosted/visuel/physique et contre-audit indépendant non clos. Prompt maître et parallaxe v1.5 préservés ; aucune PROD, envoi, paiement ou mutation réelle.
---

# 11/12/2026 — B4.10 Career GPS, Gap et Readiness natifs
- Départ 1d15cf59. 48682152563 privacy/émulateur SUCCESS (activation corrigée sur ce SHA), APK en cours au relevé ; 48682681345 Web SUCCESS ; 48682728630 privacy/APK SUCCESS, émulateur en cours (Career Journey). 48681258506 émulateur FAILURE confirmé NativeActivationFlowTest timeout 5s (log 149632405610) ; 48682008359 émulateur FAILURE infrastructure Maven Central HTTP 429 jsr305 (log 149635045158), distinct de défaut métier.
- 81595776, a162bb46, 79dd9e27, a72e3ba0 : nouveau fichier NativeCareerProjectionScreen.kt partagé par GPS/Gap/Readiness, contrat allowlist route exacte et kind, scores réels 0..100 avec décimales, niveaux et compteurs bornés/null, 60 lignes max, état partiel signalé, étapes GPS état réel, écarts et dimensions. Dialog SecureOn, propriétaire/rôle/nonce, URL exacte pendant navigation, fermeture lifecycle, exclusivité et retour Web. Navigation vers Career OS/Journey/GPS/Gap/Readiness/Radar existante ; aucune API ou scoring parallèle.
- cc7dd035, ac889495 : hook partagé useCareerOs durci (no-store, owner, séquence, revalidation session, purge et blocage reload après révocation). 63dce39c : projection opt-in dans CareerSurface, /api/career-os existante, contrôles session avant ouverture et navigation, annulation à révocation/pagehide/changement données/langue/route, données manquantes inconnues, pas de jetons ni preuves détaillées dans snapshot. Libellés structure FR/EN ; autres langues et TalkBack à qualifier. Les écrans ne remplacent pas encore intégralement tous les parcours Web ; CTA métier complémentaires restent sur vue complète. Hook commun impacte autres surfaces, contre-recette nécessaire.
- 1c082f4d et 1dc36462 : tests synthétiques route/owner/reset, décimales, valeurs absentes, bornes, rejet token, rendu Gap et fallback, assertions statiques anti-régression. [48683391579](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48683391579) Web IN_PROGRESS ; [48683422489](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48683422489) Android QUEUED ; 48683296325 Web CANCELLED remplacé. Aucune qualification anticipée.
- Reprise : vérifier SHA et CI, traiter Radar natif (échantillon offres réel, scores et provenance, ouverture détail) puis missions/objectifs Career Journey. B4.5 shared elements authentiques, B4.8 édition/import/PDF et persistance sécurisée CV, B4.6/7 derniers parcours et contre-audit PATCH restent ouverts. Aucun test physique, hosted/visuel/TalkBack ni contre-auditeur indépendant ; pas de mutation métier, paiement, envoi ou déploiement production. Prompt maître et parallaxe v1.5 inchangés.
---

# 11/12/2026 — B4.9 Career Journey 360° : projection native et isolation de session
- Départ e65c59d6. Web 48681982398 SUCCESS ; Android 48682152563 privacy SUCCESS, APK/émulateur en cours ; 48682008359 APK SUCCESS, privacy FAILURE historique avant b163b876 ; 48680716315 APK/privacy SUCCESS, émulateur FAILURE : log 149630514821 NativeActivationFlowTest timeout 5000ms, pas d'échec éditeur identifié dans cette campagne. 48681258506 APK SUCCESS, privacy/émulateur FAILURE ; log émulateur à examiner. Aucun vert anticipé.
- 2c0b7132, 65bb72e0, 514cc27e, ab9a90ac : résumé Compose Career Journey 360° sécurisé (Dialog SecureOn), allowlist de six champs uniquement, readiness 0..100 entier ou inconnu, compteurs réels ou inconnus, consentement suivi et prochaine priorité. Pas de calcul de scoring parallèle, pas de preuve privée, jeton, URL ou moteur supplémentaire. Exact /career-journey + propriétaire/rôle/nonce, exclusivité overlays et purge lifecycle ; cinq actions navigation canonique Career OS/GPS/Gap/Readiness/Radar et retour complet.
- d39ad8b7 : raccordement explicite à /api/career-journey existante, vérification session fraîche, génération, contrôle de réponse serveur, verrou mutations, purge contenu/preuves et fermeture à révocation/changement de compte. Données absentes non remplacées par zéro, formulaire preuve conservé après échec POST, navigation uniquement allowlist. Les mutations et détails restent Web, aucun changement API ni action métier réelle. FR/EN nouveaux libellés, autres langues à traiter.
- 50b1114d, 9778da7e : tests synthétiques de readiness, bornes, absence, rejet preuve/jeton, propriétaire/reset, fallback et assertions statiques. [48682681345](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48682681345) Web IN_PROGRESS ; campagne Android du SHA 9778da7e pas encore apparue au relevé. Qualification non close.
- Reprise : contrôler CI exacte et logs 48681258506, poursuivre correction intermittence activation si nécessaire. B4.9 résumé natif construit, détails et missions/objectifs/preuves/consentement/réévaluation natifs non réalisés ; GPS/Gap/Readiness/Radar navigation uniquement. B4.8 persistance chiffrée/versionnement CV, éditeur/import/PDF natifs encore ouverts (aucune nouvelle persistance introduite pendant cette vague). B4.5 shared elements authentiques non traités, B4.6/7 qualification et contre-audit consommateurs PATCH restent ouverts. Prompt maître et parallaxe v1.5 préservés. Aucun déploiement production, paiement, envoi ou mutation métier réelle, validation physique ou contre-audit indépendant.
---

# 11/12/2026 — B4.8 espace CV, isolation des documents et qualification résiduelle
- Départ 5d7a8019. 48680336400 Android 3/3 SUCCESS (correction timeline), 48681312504 Web SUCCESS (contrat PATCH), 48681258506 APK SUCCESS, privacy FAILURE (ancienne assertion statusSource !== RECRUITER), émulateur en cours ; 48680716315 privacy/APK SUCCESS, émulateur en cours. 48680484681 APK/privacy SUCCESS, émulateur FAILURE : NativeActivationFlowTest timeout 5s (log 149629725120), intermittent malgré précédente campagne verte.
- Recherche des anciens consommateurs PATCH via recherche GitHub (branche par défaut, aucun résultat) non concluante ; page candidatures et route serveur effectivement relues sur branche active. Compatibilité exhaustive legacy et concurrence réelle toujours à vérifier. b163b876 actualise l'ancienne assertion en exigeant statut CANDIDATE + garde serveur CAS updatedAt. 399321c4/2a1f1c80 ajoutent tags distincts, focus explicite et assertions valeurs synthétiques de mots de passe au test activation ; hypothèse interaction test, pas de clôture anticipée ni changement du contrat activation.
- 0941849d, 78227aab : espace /talent/cvs monté par propriétaire authentifié, revalidation des tokens et des opérations successives, retry import limité au même compte ; aucune nouvelle lecture/écriture de l'ancien localStorage non isolé. Données legacy non supprimées, non attribuables et non restaurées automatiquement. Version éditée désormais mémoire session uniquement, profil/compétences et original synchronisés via API existantes ; persistance chiffrée/versionnement et récupération legacy autorisée restent ouverts. Corrige boucle export FREE après paymentId vérifié, contrôle serveur inchangé. Aucun paiement réel. 2569f681 : lecteur original purge URL/nom, abort et contrôles owner avant affichage, HTTPS, referrerPolicy.
- 3e17d3cd, 61965a47, fefcf44b, d058351e, 28d10fe3 : menu natif CV/documents opt-in, payload vide, exact /talent/cvs, Talent + owner + nonce + génération, fallback et destinations /cv et /talent/cvs/original existantes. Import/édition/ATS/optimisation/export/paiement et lecture PDF restent dans les parcours Web ; pas de transfert CV, jeton, chemin ou ID de paiement au hub. FR/EN uniquement. a211dfd9 assertions statiques isolation et routes ; 48682008359 privacy 105/106 (ancienne assertion avant b163b876), APK/émulateur en cours ; [48681982398](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48681982398) Web IN_PROGRESS ; [48682152563](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48682152563) Android QUEUED sur correctifs finaux.
- Reprise : qualifier les SHA exacts, corriger activation si encore intermittente (ne pas relâcher assertions) ; tester restauration/isolement CV et droits d'export, migration complète native et persistance sécurisée avant go-live ; /cv studio et lecteur PDF parité native encore ouverts. B4.5 shared elements authentiques non traités, B4.6/7 derniers parcours en qualification, Career Journey/GPS/Gap/Readiness/Radar à migrer. Prompt maître et parallaxe v1.5 inchangés. Aucun déploiement PROD, envoi réel, paiement, validation physique ou contre-auditeur indépendant.
---

# 11/12/2026 — B4.7 actions natives de suivi et protection des conflits
- Départ a6026a22. 48680336400 et 48680484681 privacy/APK SUCCESS, émulateurs en cours ; 48680716315 privacy SUCCESS, APK/émulateur en cours au relevé. 48680663863 Web CANCELLED ; aucun résultat Web vert attribué au dernier éditeur.
- bdda87fe et 5c1eb6d1 : PATCH existant /api/applications/[id] renforcé : action unique autorisée, lien HTTP(S) sans credentials <=2048, date canonique ISO, statut candidat explicite, transitions cohérentes avec UI, conflit 409 ; mise à jour conditionnelle id/userId/status/statusSource/updatedAt, aucune écriture si statut concurrent modifié. Choix de restriction : ancien PATCH plus permissif (multi-actions, modifications de preuves hors brouillon, source non explicite) désormais refusé, compatibilité des autres consommateurs historiques à contre-auditer avant promotion. Aucun changement de schéma ni production.
- 903e895f, f741ab28, 3c3ee8c6, dd0d0c24 : formulaires Compose preuve/entretien/résultat, confirmation volontaire, fenêtre SecureOn, snapshot inclut statusSource, action candidate uniquement. Contrôles natifs et Web sur valeur, id de candidature sélectionnée, nonce, session fraîche, génération, route ; réutilisation PATCH existant avec jeton frais, verrou concurrent client, rafraîchissement serveur après réponse, conflit 409 traité. Aucun enregistrement local ni appel API direct Android ; URL privée saisie n'est pas ajoutée au snapshot. Liens de preuve existants filtrés HTTP(S).
- 75aefea8, cb670f20 : tests statiques invariants CAS et sélection de candidature, instrumentation synthétique des transitions, dates invalides, liens interdits, source recruteur/inconnue. [48681258506](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48681258506) Android QUEUED ; 48681198245 Web CANCELLED par mise à jour suivante ; campagne Web 5c1eb6d1 non encore apparue au relevé. Pas de vert anticipé.
- Reprise : contrôler CI exacte Android/Web, tests fonctionnels serveur simulés et concurrence réelle en laboratoire isolé ; vérifier autres consommateurs PATCH et compatibilité données legacy, corriger si besoin sans relâcher la protection recruteur. B4.5 shared elements authentiques non traités ; B4.6 éditeur natif complet encore à qualifier, B4.7 actions codées non qualifiées. CV/documents et Career Journey 360 restent ouverts ; FR/EN nouveaux écrans, autres langues et TalkBack/visuel/hosted/physique à qualifier. Aucun envoi ni mutation métier réelle, aucune production modifiée, pas de contre-auditeur indépendant. Prompt maître et parallaxe v1.5 inchangés.
---

# 11/12/2026 — B4.6 éditeur natif privé et B4.7 raccourci de revue
- Point de départ ccd60efe. 48679302459 Android 3/3 SUCCESS (aperçu revue précédent) ; 48679893681 Web SUCCESS ; 48679845554 privacy/APK SUCCESS, émulateur encore en cours au relevé. 48680051177 APK FAILURE, log 149628194614 : NativeJobDetailScreen.kt:113:77 Unsupported escape sequence. 526c8361 retire le dernier antislash Kotlin invalide du séparateur de date [.] ; 48680336400 privacy SUCCESS, APK/émulateur en cours.
- 68ff801b, 570df490, c3f1d30b, c770db35 : éditeur Compose distinct, volontaire, snapshot privé borné par allowlist (lettre 30000, CV 120000, destinataire 254, sujet 1000), pas de troncature silencieuse ; aperçu standard toujours sans documents. Dialog SecureFlagPolicy.SecureOn, état remember non persistant, fermeture onStop/reset/navigation/révocation/pagehide, exact route/id/owner/rôle/nonce/génération. Relecture CV, édition lettre, destinataire/objet affichés, case explicite à cocher, contrôle éligibilité, action reviewDraft locale sans POST, reviewConfirm appelle seulement le confirm Web existant après revalidation session, utilise la lettre choisie, conserve garde serveur/quota/claim/preuve Gmail et statut 202 distinct. Aucun envoi réel ni nouvelle API. FR/EN seulement, documents au-delà bornes fallback Web. Protection des captures codée, non qualifiée physiquement.
- 59bf8d44, 29eb6c06, 2e118bd6, a6742e4f : raccourci timeline→revue seulement PREPARED/USER_REVIEW, id sélectionné et session fraîche, navigation vers vraie route existante ; retour suivi complet conservé. Autres actions de suivi (preuve, entretien, décision) restent Web. 4442e90b, ec31347d : tests synthétiques consentement, bornes privées, refus jeton, contrat callback, identité candidature ; aucun destinataire réel.
- CI 48680484681 privacy SUCCESS, APK/émulateur en cours ; 48680547796 Web CANCELLED par nouvelle compilation ; [48680663863](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48680663863) Web QUEUED ; [48680716315](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48680716315) Android QUEUED. Aucun vert anticipé sur éditeur ni timeline dernière révision.
- Reprise : qualification exacte, corriger CI si nécessaire, recette end-to-end du pont éditeur avec serveur simulé sans envoi, qualification sécurité/captures et accessibilité/langues. B4.5 shared elements authentiques non traités dans cette vague, B4.7 parité actions non close, CV/documents et Career Journey 360 à construire. B4.2 hosted/visuel/TalkBack toujours ouvert. Prompt maître et parallaxe v1.5 inchangés ; aucune production modifiée, aucune validation physique ni contre-auditeur indépendant.
---

# 11/12/2026 — Vague B4.7 suivi natif des candidatures
- Point de départ 12031e00. CI 48678559684 privacy et émulateur SUCCESS (fixture réelle pont détail), APK encore en cours au relevé ; 48679419808 Web SUCCESS ; 48679495487 privacy/APK SUCCESS, émulateur en cours ; 48679302459 privacy/APK SUCCESS, émulateur en cours. Aucune qualification hébergée/visuelle déduite.
- c8e98b59, 2783a72c, b4259909, bf384e5e : NativeApplicationTimelineData/Contract/Screen Compose, route exacte /candidatures et propriétaire Talent, montage shell existant, réutilisation pont origin-scoped, nonce, fermeture reset/navigation/lifecycle et exclusivité des overlays ; lecture seule, aucun endpoint supplémentaire ni mutation métier.
- 96b40d79 : aperçu depuis une candidature sélectionnée dans vraie liste Web authentifiée, contrôle id présent, owner/session, génération, route exacte et timeout. Snapshot borné : id, titre, entreprise, statut, dates créées/envoyées/vues/entretien. Aucun CV, lettre, preuve URL, jeton ou cache persistant. Chronologie triée sur dates enregistrées uniquement ; entretien planifié séparé ; fallback Web complet. FR/EN seulement pour nouvel aperçu.
- 3bb0881e, d700c9d7 : analyse stricte dates UTC ISO millisecondes via SimpleDateFormat pour minSdk24, correction séparateur Kotlin et libellé OFFER aligné. 132b4b18, c735778e, 9e010a53 : tests Compose et contrats statiques (absence jalon, date invalide, proofUrl interdite, propriétaire, reset et fallback).
- CI [48679845554](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48679845554) Android IN_PROGRESS sur SHA intermédiaire et [48679893681](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48679893681) Web IN_PROGRESS ; campagne du dernier SHA 9e010a53 non apparue au relevé. Aucun vert anticipé.
- Reprise stricte : vérifier CI dernière révision ; B4.7 aperçu construit, qualification et parité des actions de suivi natives encore ouvertes. B4.5 shared elements authentiques et B4.6 édition/relecture/confirmation natives complètes non traités dans cette vague ; CV/documents et Career Journey 360 restent à migrer. B4.2 hosted/visuel/TalkBack ouvert. Prompt maître et parallaxe v1.5 inchangés ; pas de déploiement PROD, envoi réel, validation physique ou contre-auditeur indépendant.
---

# 11/12/2026 — Vague B4.6 revue native et B4.7 chronologie réelle
- CI 48678613151 Web SUCCESS (navigation et revue précédente compilées) ; 48678707494 privacy/APK SUCCESS, émulateur en cours. 48678559684 privacy SUCCESS, APK/émulateur en cours.
- cc8ce4c8 corrige expression régulière email de la revue. f6d560dc, 3c23dc58, c14625b0, 4db24372, 0b3989ff : aperçu Compose raccordé à la préparation Web authentifiée ; route /applications/review/[id] exacte, owner, rôle Talent, nonce, limite, fermeture sur lifecycle/reset/session. Snapshot uniquement titre/entreprise/statut/canal et trois indicateurs de disponibilité. Pas de texte CV/lettre, adresse destinataire, jeton, nouveau droit ni envoi natif. Revue complète et édition/confirmation restent Web ; aperçu FR/EN, langues restantes à compléter.
- e901cbb5 : GET candidatures expose submittedAt existant et compteur envoyées exclut brouillons/préparations/en cours non confirmés. Modification de contrat additive et correction de compteur sur branche uniquement, aucune migration ni déploiement. 72c5dfb7 : chronologie Web basée sur createdAt/submittedAt/viewedAt, entretien planifié distinct, statut réel et dates absentes non inventées, accès à la revue PREPARED/USER_REVIEW, nettoyage session et réponses obsolètes. Timeline Compose complète non construite.
- 0afe3af1 et e56b9534 : tests de refus payload document privé, id/owner/route et fallback revue ; assertions timeline et confidentialité. CI 48679302459 privacy SUCCESS, APK/émulateur en cours ; Web [48679419808](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48679419808) IN_PROGRESS ; Android [48679495487](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48679495487) QUEUED. Aucun vert anticipé.
- Reprise : qualifier SHA exact, corriger si nécessaire ; B4.5 shared elements authentiques toujours ouverts (navigation directe existante), B4.6 parité native édition/relecture et confirmation non close, B4.7 timeline native et parité actions à construire. B4.2 hébergé/visuel/TalkBack ouvert. Prompt maître et parallaxe v1.5 inchangés ; aucune PROD ni envoi réel, aucune preuve physique ni contre-auditeur indépendant.
---

# 11/12/2026 — Vague B4.4–B4.6 : correction, navigation et revue
- CI 48677119557 Android privacy/APK/émulateur SUCCESS 3/3, activation précédente qualifiée. 48677707048 APK et émulateur SUCCESS, privacy FAILURE 95/96 (assertion historique route catalogue exacte devenue incomplète). 48677699618 Web FAILURE TS1517, plage de caractères mal échappée.
- eefa8caf corrige le sanitizer TypeScript ; 7b960e4d renforce assertion route catalogue et route détail, identité offre et owner. 48678380203 et 48678559684 privacy SUCCESS, APK/émulateur en cours au relevé. 57113559 ajoute recette réelle WebMessageListener en fixture HTTPS détail : mauvais owner, mauvais id, nonce, retour Web et reset. Ne pas confondre cette recette avec hosted.
- 240fce39, 059c9520, 91ed0843 : intention de navigation explicite depuis catalogue natif, mémoire 15 s, usage unique, owner+route exacte, déclenchement après détail chargé et session, fallback Web conservé ; aucun partage de données privées supplémentaire. Animation shared elements réelle non construite ; pas de faux rendu qualifié.
- 9569134b : revue Web préexistante consolidée, lecture avec auth explicite et no-store, invalidation de session, contrôle état PREPARED/USER_REVIEW, destinataire/lettre/CV, verrou d'envoi concurrent, distinction succès confirmé vs HTTP 202 pendingProof. Aucune mutation API/PROD ni envoi réel. Revue Compose et timeline métier encore à construire.
- f50409d3 : assertions supplémentaires navigation one-shot et revue explicite. CI Web [48678613151](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48678613151) IN_PROGRESS ; précédente 48678463249 CANCELLED. CI nouvelle assertion pas encore apparue au relevé. Reprise : contrôler SHA exact, corriger, puis shared elements authentiques, revue native et timeline basée sur données serveur. B4.2 hosted/visuel/TalkBack non clos. Prompt maître et parallaxe v1.5 inchangés. Pas de preuve physique ni contre-auditeur indépendant.
---

# 11/12/2026 — B4.4 aperçu détail réellement raccordé
- Prompt maître relu (shared elements carte→détail, réduction motion, timeline réelle, parité et consentement). Pas de modification du prompt ni du parallaxe v1.5.
- 48677068763 et 48677119557 : privacy et APK SUCCESS, émulateurs encore en cours au relevé. 48676564089 ancien SHA : APK/émulateur FAILURE. Correction import Kotlin qualifiée sur compilation, activation encore à qualifier.
- Construction : 3289c85c parseur borné avec allowlist et réutilisation NativeJobsSnapshot ; 08d1ce05 route détail exacte + propriétaire ; f6aad960 montage Compose dans shell ; 48edcdbe pont existant joblyNativeJobs étendu au détail, contrôle URL/source/id/nonce, nettoyage lifecycle, expiration absolue du score, retour Web/catalogue ; f9d7222d aperçu explicite depuis vrai détail Web normalisé, sans jeton ni donnée candidate brute ; ebe18e79 invalidation de handshake en cours sur changement session/revocation et timeout ; d941832f tests snapshot, clé interdite, route/propriétaire/reset. Aucun nouvel endpoint ni envoi candidature. Aucune PROD modifiée.
- CI du pont Android [48677569147](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48677569147) IN_PROGRESS ; Web exact ebe18e79 [48677699618](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48677699618) PENDING ; Android tests d941832f [48677707048](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48677707048) QUEUED. Aucun vert anticipé.
- B4.4 aperçu raccordé mais non qualifié sur vrai pont E2E ; shared elements réels (carte→détail) non construits, revue candidature native et parité actions non closes. Maintenir le fallback complet. B4.2 hébergé/visuel/TalkBack encore ouvert ; reprendre CI exacte, corriger, puis transition partagée avec même identité d'offre et respect motion, revue explicite sans envoi avant validation. Pas de preuve physique/visuelle ni contre-auditeur indépendant sur cette passe.
---

# 11/12/2026 — Relevé qualification fiche d’offre
- [CI 48675552865](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48675552865) : android-debug-build SUCCESS ; android-emulator-smoke IN_PROGRESS ; privacy-tests SUCCESS.
- [CI 48676422521](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48676422521) : privacy-tests SUCCESS ; android-debug-build IN_PROGRESS ; android-emulator-smoke IN_PROGRESS.
- [CI 48676422520](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48676422520) : compile FAILURE.
- [CI 48676564089](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48676564089) : android-emulator-smoke IN_PROGRESS ; privacy-tests IN_PROGRESS ; android-debug-build IN_PROGRESS.
- [CI 48676564020](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48676564020) : compile IN_PROGRESS.
- 48676422520 échec TypeScript TS2345 ligne 326 (education absent de JobDetailSections). Correction déjà poussée dans 8b5f9176 (formation historique + education API). Résultat de cette correction à vérifier sur nouvelle CI, pas de vert anticipé. B4.4 socle natif non raccordé, handoff score et fallback Web construits ; prochaines priorités pont détail, transition partagée et revue candidature. B4.2 laboratoire vert, hosted/visuel non clos, aucune production modifiée.
---

# 11/12/2026 — Contre-audit B4.4 avant qualification
- Correction préventive du contrat section : formation est la clé historique de JobDetailSections ; éducation canonique reprend education/formation sans régression. Échéance du score affiché alignée sur l'expiration absolue du handoff mémoire, test Compose ciblé par tag unique. SHA précédent 594b809d, nouvelles campagnes nécessaires. Aucun changement API/PROD.
---

# 11/12/2026 — B4.4 : fiche offre, score et entreprise
- 48674774336 3/3 SUCCESS ; 48675552619 Web SUCCESS ; 48675552865 privacy SUCCESS, APK/émulateur en cours au relevé. Ne pas confondre preuves des SHA.
- Audit : détail public ne renvoie pas le score personnalisé ; ancien zéro par défaut trompeur. Handoff mémoire 120s depuis catalogue authentifié, propriétaire + source/id, aucun stockage ni valeur personnelle de critère, score absent si aucun critère évalué ou lien direct sans contexte. Pas de second moteur. Révocation et changement de session nettoient l’affichage. Récupération détail abortable lors de navigation. Sections historiques/récruteur rétablies via detailSections ; contrat/modality fallback ; description entreprise uniquement si fournie. Expiration archive plateforme incluse dans garde candidature. Aucun nouveau backend ou envoi.
- NativeJobDetailScreen : socle Compose en lecture, titres, faits, score et confiance, critères, entreprise, sections paragraphes/puces/étapes, délai, avertissement gratuité, retour complet. Six langues pour libellés UI, contenu métier source intact. Non raccordé au vrai détail, shared transition et qualification réelle ouvertes. Reprise : CI, adapter owner-bound détail, actions explicites et parité, préparation/revue candidature. B4.2 hébergé/visuel/TalkBack toujours ouvert. Parallaxe v1.5 inchangé ; aucune modification production.
---

# 11/12/2026 — Relevé CI actions catalogue et panier
- [CI 48674774336](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48674774336) : privacy-tests SUCCESS ; android-debug-build SUCCESS ; android-emulator-smoke IN_PROGRESS.
- [CI 48674774407](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48674774407) : compile SUCCESS.
- [CI 48675552865](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48675552865) : android-debug-build IN_PROGRESS ; android-emulator-smoke IN_PROGRESS ; privacy-tests SUCCESS.
- [CI 48675552619](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48675552619) : compile IN_PROGRESS.
- SHA fc8c8849 : actions natives favoris/panier codées, pas encore qualifiées intégralement. Ancien panier/historique sans propriétaire conservé en stockage, non réattribué ; vérifier politique de reprise explicite avant éventuelle migration. Les actions préparation/validation restent dans le parcours Web, aucun envoi natif direct. B4.2 laboratoire vert, preuve hébergée et physique non acquises. Reprise : vérifier CI exacte, tester les actions sur pont réel et ouvrir détail offre. Aucun changement production.
---

# 11/12/2026 — B4.3 : actions catalogue et panier partagé
- 48673823700 privacy/APK/émulateur SUCCESS ; 48674774407 compilation Web SUCCESS, 48674774336 privacy SUCCESS, APK/émulateur en cours au relevé. B4.2 laboratoire 32/32 préservé.
- Favoris : action explicite ajouter/retirer idempotente via hook existant ; état et propriétaire contrôlés. Panier : même moteur Web, stockage limité au compte, historique également, anciennes clés sans propriétaire laissées intactes mais non importées automatiquement. Contrôle statut candidature et disponibilité avant ajout, retrait possible ; aucun envoi. Snapshot natif étendu : état panier, compteur, filtre, statuts préparé/envoyé, boutons, retour au panier Web pour préparation et revue. Vérifications nonce/session/source+id et allowlist maintenues. Pas de nouveau droit ou API. Pas de transfert lettre/CV/token. Nouvelle CI requise.
- Restent test exact du pont et actions, fiche détail native, revue/préparation/validation groupée complète, filtres marché et recherche deep link, visuel/TalkBack, environnement hébergé privé non attesté. Aucun changement PROD ni parallaxe v1.5.
---

# 11/12/2026 — Relevé de reprise catalogue natif
- [CI 48673823700](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48673823700) : android-emulator-smoke IN_PROGRESS ; privacy-tests SUCCESS ; android-debug-build SUCCESS.
- [CI 48674585236](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48674585236) : compile CANCELLED.
- [CI 48674774336](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48674774336) : privacy-tests SUCCESS ; android-debug-build IN_PROGRESS ; android-emulator-smoke IN_PROGRESS.
- [CI 48674774407](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48674774407) : compile IN_PROGRESS.
- SHA 663b0358 : correction de l'unique échec statique du SHA dd6a67a6 (92/93 réussis), ajout recette réelle locale /jobs. Ne pas attribuer les preuves du SHA précédent au dernier. B4.2 laboratoire 32/32, hébergé/visuel/TalkBack non clos. B4.3 aperçu raccordé, pas encore parité complète ni bascule automatique. Reprise par CI exacte et intégration contrôlée des actions métier (favoris, filtres, pagination, panier et review), préserver l'autorisation et confirmation existantes. Aucun déploiement PROD.
---

# 11/12/2026 — Contrôle contradictoire B4.3
- SHA dd6a67a6 : CI 48674585111 privacy FAILURE ; ancien contrat statique attendait nettoyage Talent seul alors que Jobs est maintenant aussi nettoyé. Assertion renforcée sur les deux effacements, aucune relaxation. APK/émulateur et Web encore en cours au relevé.
- Réutilisation de la fixture HTTPS instrumentée B4.2 pour /jobs, scénario propriétaire incorrect, handshake, pagination, mise à jour et reset ; aucune donnée réelle ni réseau. Correction du retour d’état en cas de demande de pagination devenue obsolète. Qualification exacte de cette nouvelle passe obligatoire. B4.2 laboratoire vert, hébergé et physique restent ouverts.
---

# 11/12/2026 — B4.2 laboratoire vert ; B4.3 catalogue raccordé en aperçu
- 48673083466 : privacy/APK/émulateur SUCCESS 3/3, 32/32 ; correction fixture Talent validée. 48673823541 compilation Web B4.3 SUCCESS ; 48673823700 privacy SUCCESS, APK/émulateur en cours au relevé. B4.2 hébergé/visuel/TalkBack encore ouvert, aucun changement PROD ni secrets.
- B4.3 : bridge joblyNativeJobs dédié, origine/main frame/route exacte /jobs, owner handshake et nonce, snapshot strict jusqu’à 400 offres dédupliquées par source+id, données issues du feed authentifié existant, pas de jeton, URL externe ni persistance. Web vérifie session avant chaque émission/action, invalide changement de compte et requêtes obsolètes, favoris limités au propriétaire. Pagination réelle via loadMore existant, navigation fiche allowlist, retour complet visible, état partiel explicite à la limite. Nettoyage lifecycle/reset. Pas de nouvelle mutation métier. Mode aperçu uniquement, liens query et marché, panier/candidatures/partage et favoris hors liste restent Web.
- Tests parser et contrats ajoutés, filtres en ligne scrollable et test lazy list ajusté. Nouvelle CI exacte requise. Parallaxe v1.5 conservé. Reprise : vérifier CI, qualifier pont Emplois en laboratoire, compléter parité fonctionnelle via contrats Web existants, traiter environnement privé E2E sans exposer credentials.
---

# 11/12/2026 — Point de reprise après lancement B4.3
- [CI 48673083466](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48673083466) : android-debug-build SUCCESS ; android-emulator-smoke IN_PROGRESS ; privacy-tests SUCCESS.
- [CI 48673083665](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48673083665) : compile SUCCESS.
- [CI 48673823700](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48673823700) : android-emulator-smoke IN_PROGRESS ; privacy-tests SUCCESS ; android-debug-build IN_PROGRESS.
- [CI 48673823541](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48673823541) : compile IN_PROGRESS.
- SHA e254ce12 : construction catalogue Emplois et corrections Web ; ne pas assimiler succès du SHA 8bb485ea à qualification de ce nouveau SHA. B4.2 reste ouvert tant que preuve Android exacte et qualification hébergée/visuelle manquent ; prochain lot B4.3 effectivement entamé, adapter de données réel et parité des actions à construire. Aucun secret ou mutation PROD ; parallaxe v1.5 maintenu.
---

# 11/12/2026 — B4.2 preuve Web isolée et ouverture B4.3 Emplois
- 48673083665 SUCCESS au SHA 8bb485ea : typecheck, build Next et garde E2E sans credentials ; preuve laboratoire uniquement. 48673083466 privacy SUCCESS, APK/émulateur en cours au relevé. Ne pas fermer B4.2 sans résultat exact du pont, preview E2E et preuve visuelle. Variables publiques E2E configurées ; serveur/DB non attestés. Dépôt public maintenu sur décision utilisateur ; aucun nouveau secret ni changement PROD.
- Prompt maître B4 : poursuivre lot indépendant malgré verrou externe ; ordre choisi /jobs avant /jobs/[id] et candidatures. Audit JoblyOfferFeed : réutiliser GET /api/jobs et /api/applications, pagination scope/countries, favoris, compatibilité, panier, ingestion manuelle, préparation/validation en lot, partage CV, liens externes et J’IA. Aucune mutation nouvelle ni automatisation candidature.
- B4.3 : NativeJobsScreen/Contract/Copy et instrumentation créés (liste virtualisée, recherche, sept filtres, 6 langues, RTL, clé source+id, offre expirée explicite, score/total nullable, pagination et retour à expérience complète). Scaffold non raccordé au feed réel ; ne pas prétendre migration. Web existant : zéro distinct d'indisponible, recherche 200 caractères alignée dashboard, taille tactile et largeur compacte, garde erreur requête obsolète. Nouvelle CI Android/Web obligatoire. Reprise : résultats B4.2, adapter owner-bound du catalogue et états réels, parité des actions et qualification.
---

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

# 11/12/2026 — B4.2 : résolution préparatoire du verrou Vercel
- 48668337542 entièrement SUCCESS (privacy/APK/émulateur 3/3), 48669138424 privacy SUCCESS et APK/émulateur en cours au relevé.
- Audit Vercel : variables E2E Supabase et DB réservées à e2e/recette ; variables génériques partagées Production/Preview ; aucun environnement personnalisé. Branche e2e/recette 371d547a divergente de 532bd41b (532 ahead/964 behind). Git auto-déploiement désactivé par vercel.json. Pas de force-push ni de changement production.
- Préflight bloquant spécifique à la branche immersive ajouté avant build Vercel : environnement Preview, SHA, attestation isolation, URL E2E, format/ref JWT, connexions DB/DIRECT E2E ; test régression sans vrais secrets. Clés opaques requièrent revue mapping. Manuel docs/design/IMMERSIVE-HOSTED-GATE.md. Pas de déploiement déclenché tant que le mapping privé n'est pas confirmé. Aucun accès aux valeurs secrètes, aucune fixture. B4.2 reste ouvert pour preview exacte et qualification hébergée/visuelle.
---

# 11/12/2026 — Relevé CI de qualification B4.2
- [Campagne 48667648682](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48667648682) : privacy-tests SUCCESS ; android-debug-build SUCCESS ; android-emulator-smoke SUCCESS.
- [Campagne 48668337542](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48668337542) : privacy-tests SUCCESS ; android-debug-build SUCCESS ; android-emulator-smoke IN_PROGRESS.
- [Campagne 48669138424](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48669138424) : privacy-tests SUCCESS ; android-emulator-smoke IN_PROGRESS ; android-debug-build IN_PROGRESS.
- SHA e26cd44 : recette synthétique Android ajoutée, verdict à distinguer de la qualification hébergée. Verrou Vercel exact SHA et environnement E2E isolé inchangé. B4.2 non clôturé, reprise au contrôle CI puis préparation preview exacte. Parallaxe v1.5 maintenu, aucune promotion production.
---

# 11/12/2026 — B4.2 : qualification du pont réel en laboratoire et verrou hébergé
- 48667648682 privacy/APK SUCCESS, émulateur en cours ; 48668337542 privacy SUCCESS, APK/émulateur en cours au relevé.
- Vercel vérifié via compte du projet : la preview APK configurée jobly-c0651-b653hvn5s-portfolio-5555.vercel.app est READY mais dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR déployée au SHA da669d217976212008d7de7aaa6b9f449b2cd0f2 (e2e/recette), pas la branche immersive. Liste filtrée branche work/jobly-native-immersive-360-20261210 vide dans prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ. Ne pas assimiler anciennes 174 recettes ou APK signé à preuve hébergée exacte. Provenance APK ajoute hosted_exact_sha=NOT_VERIFIED.
- Recette Android instrumentée sur origine synthétique jobly.test : vrai WebMessageListener, concordance propriétaire, nonce, ack, UI Compose, navigation callback J’IA et reset. Test PNG alpha/opaque RGB, refus dimensions hors borne et format invalide. Correction du nettoyage overlay sur échec sync Alpha. Pas de test utilisateur serveur réel ni de validation physique revendiqués. CI de cette passe obligatoire.
- Point de reprise : obtenir preview E2E isolée au SHA exact, vérifier mapping environnement E2E avant fixtures authentifiées, puis recette hébergée/visuelle/TalkBack. Ne pas toucher à PROD ou aux secrets. Parallaxe v1.5 et aperçu réversible préservés.
---

# 10/12/2026 — Relevé CI B4.2 après passe multilingue
- [Campagne 48667648682](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48667648682) : privacy-tests SUCCESS ; android-debug-build SUCCESS ; android-emulator-smoke IN_PROGRESS.
- [Campagne 48668337542](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48668337542) : privacy-tests SUCCESS ; android-debug-build IN_PROGRESS ; android-emulator-smoke IN_PROGRESS.
- SHA de construction 929a5dca ; ne pas confondre résultats des SHA précédents et celui-ci. Reprendre par qualification exacte de la nouvelle UI, essai hébergé du pont authentifié et portrait différé, contrôle TalkBack et visuel réel, puis décider bascule. Le prompt v1.5 avec parallaxe prévaut. Aucune promotion production.
---

# 10/12/2026 — B4.2 : passe de parité multilingue, responsive et accessibilité
- Reprise SHA 610b64d6 ; 48667648682 privacy SUCCESS, APK/émulateur en cours au relevé. v1.5 parallaxe maintenu.
- NativeTalentCopy : six langues FR/EN/AR/PT/ES/SW, traductions des chaînes d’accueil, navigation, compte et descriptions ; langue bridge conservée, RTL arabe sauf composition physique droite. Noms de marque inchangés. Contenu métier serveur non traduit artificiellement. Revue linguistique humaine et TalkBack restent ouverts.
- Layout compact sous 380dp ou fontScale>=1,5 : texte et portrait superposés verticalement, portrait aligné physiquement à droite, recherche empilée, KPI sans colonnes comprimées ; navigation persistante 4 onglets/rail >=720dp. Description du hero restaurée. Contrôle du src réel et double acquittement du portrait. Recettes statiques et instrumentation 320dp/200% arabe ajoutées ; preuve appareil et hébergée non exécutées ici. Le mode aperçu reste explicite, pas de bascule définitive sans preuves. Aucun déploiement PROD/API/DB/IAM.
---

# 10/12/2026 — Relevé de qualification v1.5 et reprise B4.2
- Campagne [48666652481](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48666652481), SHA 88d92bcc : privacy-tests SUCCESS, android-debug-build SUCCESS, android-emulator-smoke SUCCESS. 3/3 jobs. Cette preuve clôt la réserve instrumentation du SHA précédent, pas la validation visuelle physique ni celle du nouveau SHA.
- [b5e2588](https://github.com/kenzimayaka-glitch/Jobly/commit/b5e2588f8eafbae87a77cf6a8cc45e0214d06f7e) : [48667648682](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48667648682), privacy et APK en cours, instrumentation en file au relevé. Corrections de robustesse portrait différé, navigation et ADMIN, formulaire/IME ajoutées. Aucun nouveau verdict prématuré.
- Reprise : vérifier CI exacte, qualifier le parcours natif hébergé et l'i18n/accessibilité/visuel, parité intégrale avant bascule automatique, puis ouvrir prochaine page. L'aperçu explicite reste actif, aucune promotion production.
---

# 10/12/2026 — B4.2 : portrait différé, parité navigation et correction inscription
- CI 48666652481 : APK et privacy SUCCESS ; émulateur en cours au relevé. v1.5 parallaxe conservé, aucune modification photo source.
- Portrait : acquittement natif ready, observation DOM/load pendant 60s max, original puis upgrade unique vers masque alpha sans réouverture ; jamais de downgrade, arrêt après cutout, fermeture, révocation, navigation ou lifecycle, contrôle session/nonce et génération pour les ouvertures retardées. Aucun URL privée ni token dans le canal, aucun cache persistant.
- Parité : destinations Bons plans/Abonnement/Hors connexion ajoutées au drawer natif ; accès ADMIN uniquement sur capacité réelle /api/me puis POST /api/admin/context par le helper partagé Web/native, contrôle propriétaire. Aucun accès direct par route ni changement IAM. Aperçu réversible maintenu.
- Inscription : échec callback null de la campagne 48665178770 (27/28). Hypothèse de visibilité/IME : hero et formulaire dans le même scroll pour petits écrans, action Done de l’email libère focus, recette vérifie bouton visible et activé puis vrai clic et callback exact. Correction candidate, preuve émulateur requise ; aucune relaxation KYC/OTP ou validation des données.
- Restent qualification exacte hébergée, émulateur, visuel appareil, i18n/accessibilité et parité complète avant remplacement automatique. Aucun déploiement PROD/API/DB.
---

# 10/12/2026 — B4.2 : validation utilisateur parallaxe et portrait natif (v1.5)
- Décision utilisateur : rétablir le parallaxe tel que démontré, annule v1.4 sans parallaxe. Prompt maître v1.5 : plans 0,12/0,27/0,46/0,50, base plafonnée 32dp/px, réversible au défilement, texte/actions stables, aucune déformation ni retouche, arrêt repos/hors écran, réduction motion/data. Photo à droite et révélation 950 ms conservées.
- Web/PWA : RAF uniquement sur événement, IntersectionObserver, nettoyage, CSS translate indépendant de la révélation. Android Compose : offsets bornés, contours par duplication alpha teintée derrière le portrait intact, révélation 950ms, respect motion système et préférence Web data/motion. PNG d'affichage issu du portrait local déjà rendu (512px max, 840000 caractères base64), même session et nonce, format/dimensions vérifiés, pas de fichier, URL signée ou jeton ; si non disponible à l'ouverture, retour Web puis réouverture après chargement. Pas de second modèle ni téléchargement externe de photo. Aperçu reste explicite, parité visuelle/retard de chargement et administration à qualifier.
- Retour CI avant passe : 48665178770 privacy/APK SUCCESS, instrumentation 27/28, échec réel NativeSignupDetailsFlowTest.detailsPreservePrefillAndSubmitOnlyValidInput (callback null). 48664497867 privacy/APK SUCCESS, émulateur échec résolution dépendances. Ne pas déclarer global vert. Nouvelle CI requise. Aucun déploiement PROD/API/DB/IAM.
---

# 10/12/2026 — Relevé CI du raccordement Talent
- [efdaf217](https://github.com/kenzimayaka-glitch/Jobly/commit/efdaf217ae4f12d0b5d8d8046f4a3d1ab1915e71) : [48665178770](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48665178770), privacy SUCCESS, APK et émulateur en cours. Les deux campagnes antérieures 48664279137 et 48664497867 ont privacy et APK SUCCESS, émulateurs en cours. Ne pas extrapoler ces résultats au nouveau SHA.
- Point de reprise : portrait mémoire uniquement, masque alpha et contours, révélation unique 950 ms sans parallaxe, parité des actions ADMIN/compte et tests E2E avant bascule automatique. L'aperçu natif explicite reste réversible ; pas de qualification visuelle ni de production déclarée.
---

# 10/12/2026 — B4.2 : raccordement authentifié de l’aperçu Talent Compose
- Relevé avant reprise : 48664279137 privacy/APK SUCCESS, émulateur en cours ; 48664497867 privacy SUCCESS, APK/émulateur en cours. Pas de qualification intégrale.
- NativeTalentPreview déclenché explicitement depuis dashboard Android : profil authentifié déjà chargé, relecture session, concordance avec propriétaire de la navigation Alpha, route exacte /dashboard et origine principale, nonce dédié, message 8192 caractères max et parseur strict. Snapshot minimal (prénom, trois KPI, trois offres max, bonus), aucune transmission token/photo/URL signée, pas de stockage. Zéro distinct d’indisponible. Compose affiche les données via AlphaNativeShell ; actions/recherche q et bonus renvoyés au routeur Web existant avec allowlist et relecture session ; navigation, déconnexion, révocation et arrêt effacent l’overlay. Retour Web explicite ; pas de remplacement automatique. Logo officiel utilisé.
- Recettes statique et instrumentation ajoutées. Statut : raccordement partiel codé, CI exacte/hosted non qualifiées. Restent portrait alpha-only/contours/950ms sans parallaxe, parité ADMIN et navigation complète, i18n, contraintes appareil. Aucun déploiement PROD, DB/API/IAM inchangés.
---

# 10/12/2026 — Relevé CI après construction du socle Compose
- [8e2b010c](https://github.com/kenzimayaka-glitch/Jobly/commit/8e2b010c751d29fb8f8085dbc96524b43789321b) : [48664279137](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48664279137), privacy SUCCESS ; APK et émulateur en cours au relevé. Correction de la recette de parité confirmée sur ce SHA seulement.
- [2c0f3528](https://github.com/kenzimayaka-glitch/Jobly/commit/2c0f352879450fa3519ec0775037da9967f9bee2) : [48664497867](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48664497867), privacy, APK et émulateur en cours. Socle Compose créé, non raccordé, non qualifié ; reprendre à l'adaptateur authentifié, conserver les contrôles d'origine, nonce, session, route et repli Web. Prompt v1.4 sans parallaxe inchangé.
---

# 10/12/2026 — B4.2 : socle de présentation Compose Talent
- Nouvelle NativeTalentHomeScreen, NativeTalentHomeData et NativeTalentHomeContract : composition droit fixe même RTL, plans de profondeur statiques, bitmap mémoire fourni par futur adaptateur, menu trois points, recherche, J’IA, KPI nullable, recommandations et liens métier. Pas de parallaxe, pas d'accès réseau, stockage, autorisation ou données simulées dans le composant. Recettes Android sur actions explicites, zéro/indisponible et destinations bornées, recette statique ajoutée. 
- Statut strict : socle codé non raccordé. Reste : adaptateur session propriétaire + pont exact /dashboard, actions natives et requête q, parité menu conditionnel, détourage alpha seul + contours et séquence 950ms, i18n exhaustive, contrôles 200%/RTL/TalkBack, CI APK/instrumentation et E2E hébergé. Le registre reste WEB_FALLBACK_NOT_MIGRATED tant que le raccordement réel n'est pas démontré. Aucun déploiement PROD ni modification API/DB/IAM.
---

# 10/12/2026 — B4.2 : retour CI et correction de la recette de parité
- Reprise exacte 11a626c8 ; campagnes Android [48663550119](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48663550119) et [48663736977](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48663736977). Au relevé : première APK SUCCESS, privacy FAILURE, émulateur en cours ; seconde privacy FAILURE 79/80, APK et émulateur en cours. Aucun verdict global vert.
- Cause observée dans [job 149571216417](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48663736977/job/149571216417) : recette Alpha candidate cherche /ai/companion dans AlphaCandidateOverview alors que le lien réel est dans TalentHero partagé, activé par prop alpha. Recette corrigée pour vérifier le raccordement et le lien effectif ; les autres destinations, restrictions et métriques restent contrôlées. Nouvelle CI obligatoire.
- Prompt v1.4 impératif, pas de parallaxe du portrait. Portage Compose /dashboard toujours à construire/raccorder ; aucun changement production, API/DB/IAM.
---

# 10/12/2026 — B4.2 : préparation de la parité fonctionnelle du dashboard Talent
- Relecture app/dashboard/page.tsx, AlphaCandidateOverview, PageHeader, AlphaNativeNavigation et ScoreRing : constat d'un Promise.all de requêtes réseau interdépendantes et de valeurs de repli métier trompeuses (0 quand indisponible, localisation Yaoundé et télétravail partiel supposés, compatibilité remplacée par complétude de profil). Corrigé à la source avant portage Compose : lectures authentifiées isolées, no-store, états indisponibles distincts des zéros, lieu et modalité non précisés, pas de score de compatibilité substitué. Bonus de bienvenue et destinations existantes conservés.
- Registre /dashboard enrichi et recette statique ajoutée. Pas de modification API/DB/IAM. Le composant natif /dashboard n'est pas encore raccordé : conserver Web de repli, prochaine étape représentation Compose des données authentifiées et des actions existantes, sans cache privé partagé ni nouveau backend. CI exacte et E2E visuel/appareil restent requis.
---

# 10/12/2026 — B4.1 : arbitrage propriétaire v1.4, profondeur fixe sans parallaxe
- Décision impérative : retirer le parallaxe du portrait Talent et de ses plans associés au scroll, en descente comme en remontée. Cette décision remplace la passe bdab9834 ; l'historique ci-dessous est conservé à titre de traçabilité, non comme instruction active. Garder portrait à droite, alpha uniquement, silhouette originale, contours bleu/jaune, halo, ombres, plans translucides, révélation unique 950 ms, menu trois points et actions existantes.
- Suppression du listener scroll/resize, observer, RAF et variables dynamiques du composant TalentHero partagé ; retrait des translations et rotations scroll-driven CSS. Profondeur optique fixe ; garde réduction mouvement et données conservée. Test contractuel inversé pour interdire toute réintroduction. Pas de modification d'API, DB, IAM, permissions ni production.
- Statut : correction codée ; CI exacte, comparaison visuelle et test appareil à obtenir. /dashboard reste hybride ; prochain chantier B4.2 : portage Compose après cartographie/parité des actions existantes, sans effacer le Web de repli. Autres lots B2.8, B3, B5–B9 et A04 restent au dernier état documenté, sans reprise inutile.
---

# 10/12/2026 — B4.1 complément : relief permanent et parallaxe du portrait Talent
- Reprise 227a1223 : halo, plans verre, contour et entrée 950 ms déjà codés ; parallaxe dynamique absent, corrigé par cette révision. Scroll bidirectionnel via événement passif et requestAnimationFrame ponctuel, valeur normalisée [-1,1], plans halo -5px, verre -8/-12px, portrait +5px, orbite +9px, perspective 850px et rotation verre ±1,2° ; aucune déformation du portrait ni animation continue au repos. CSS séparé des keyframes d'entrée. Désactivation hors viewport, page masquée, reduced-motion/data saver et fallback statique. Nettoyage observateur, listeners, frame et variables.
- Prompt v1.3 complété explicitement : relief permanent, parallaxe en descente/remontée, conservation du visage et du placement à droite. Test statique ajouté ; pas encore de preuve du rendu réel, de fluidité low-end ni CI sur cette révision. Web/PWA et Android hybride via composant partagé, portage Compose /dashboard restant. Aucun déploiement PROD ni changement API/DB/IAM. 
---

# 10/12/2026 — B4.1 complément confidentialité et accessibilité
- [6c3756e8](https://github.com/kenzimayaka-glitch/Jobly/commit/6c3756e8cbbbcbbd731266fb4952bac5487fd7a5) publié, [Android 48656112053](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48656112053) queued au relevé, Web non retourné. API /profile relue : id interne et URL signées propriétaire confirmés par source, pas par essai réel.
- Complément : purge des données affichées au changement de session/déconnexion et refus de résultats asynchrones tardifs, portrait physiquement à droite même RTL, animation non déclenchée si réduction motion, focus visible. Test statique ajouté. Le mode clair conserve le hero signature nuit sur le reste de l'interface claire ; adaptation et contraste à qualifier sur appareil. Nouvelle CI requise.
- Maquette approuvée archivée textuellement dans prompt v1.3 ; pas de binaire ajouté ni preuve de rendu hébergé. Détourage local et fidélité des bords non certifiés visuellement ; pas de changement PROD/API/DB.
---

# 10/12/2026 — B4.1 : JOBLY Immersive Identity 360° approuvé, prompt v1.3
- Mandat propriétaire : validation explicite de la maquette grand portrait droit, fond supprimé, visage/corps intacts, contours fins bleu/jaune, verre/profondeur, séquence unique 950ms, trois points à la place du petit avatar. Maquette illustrative (non capture réelle) ; image binaire non ajoutée au dépôt, spécification écrite figée dans prompt v1.3. Ne pas reprendre logo/chiffres/tabs fictifs de maquette.
- 104e5946 Android [48652977413](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48652977413) SUCCESS ; Web [48652977430](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48652977430) FAILURE TS2339 BottomNav labelKey sur union. Correction annotation NavItem[] sans modifier droits/destinations.
- TalentHero partagé Alpha/legacy : portrait droit, halo, verre, contour alpha et ombre, séquence CSS 950ms, repli original, aucune retouche par IA : modèle fournit masque alpha, RGB opaque issus du source. Réutilise dérivé signé existant uniquement si taille compatible ; sinon modèle local dynamique. Pas de POST photo automatique, pas de persistance nouveau dérivé, URL objet mémoire et cleanup signout. Aucun changement backend. Vérifier chargement modèle, qualité du masque cheveux, fidélité pixels, performance, accès propriétaire et signout réel avant certification. 
- PageHeader : uniquement /dashboard Talent, petit avatar et cloche remplacés par trois points avec compte, profil, paramètres, notifications/support et actions existantes ; ADMIN conditionnel préservé, autres pages intactes. Recherche et J’IA existantes conservées, KPIs/routes réels. Alpha/legacy partagent le composant ; Android encore WebView sur /dashboard. Visuel exact, contraste, 200%, mode clair/sombre, parité Compose, E2E hébergé et appareil restent ouverts. Registre 32/117 cartographies initiales ; 4 intégrales codées, 4 partielles, 109 non migrées. 
- B2.8 caméra HD/Google et E2E photo restent ouverts ; A04 13/96 photos, 0 look Ultra qualifié. Aucun déploiement PROD/API/DB/IAM/secrets modifié. 
---

# 10/12/2026 — Checkpoint B3.2 vert CI et durcissement B2.8
- Code 36261228 : [48651617777](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48651617777) 3/3 SUCCESS (privacy, APK, instrumentation). Sélecteur natif partiel qualifié techniquement ; E2E hébergé, header et i18n encore ouverts.
- [e30c5bc5](https://github.com/kenzimayaka-glitch/Jobly/commit/e30c5bc5580140a0709bbebf118ee3f2ce127e3a) : sélection et recadrage natifs photo facultative, CI non visible au dernier relevé. Complément : validation base64 linéaire et taille divisible par 4, dialogue recadrage défilable ; registre / enrichi. Nouvelle CI exacte nécessaire.
- Propositions apparition du grand portrait Talent soumises à choix utilisateur ; aucun style imposé ni animation nouvelle déployée. Priorités indépendantes restantes : caméra HD, Google, E2E reprise photo/OTP, migration B4–B7, A04 Ultra, B8/B9. Aucun changement PROD ni API/DB/IAM.
---

# 10/12/2026 — B2.8 photo native + propositions accueil Talent
- Reprise 89952a8c (docs), code 36261228 : [Android 48651617777](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48651617777) APK/privacy SUCCESS, instrumentation en cours au relevé. B3.2 non déclaré fermé.
- B2.8 : sélection système Android GetContent (URI content, sans permission stockage large), décodage borné 48MP/1536px, orientation EXIF (ImageDecoder >=28, fallback API24), recadrage carré avec zoom et positions, confirmation/annulation/retrait, JPEG <=512 KiB, mémoire uniquement, métadonnées retirées par réencodage. Photo facultative attachée à la finalisation V2 après OTP, bridge même nonce/origine/étape, base64 borné, vérification JPEG côté Web puis endpoint privé existant. Serveur normalise et impose consentement publication distinct. Aucun changement API/DB/IAM. Tests crop/JPEG et statique ajoutés. Caméra haute définition, Google, sélection réelle sur appareil, reprise après échec partiel et qualification CI/E2E restent ouverts. 
- Accueil Talent : composant existant TalentHero, grand portrait distinct PageHeader, photo privée et hero signé. Quatre concepts proposés (révélation, orbite, prisme, émergence) ; recommandation révélation+orbite 850ms une fois, respect reduced-motion, sans altération du portrait ni écriture serveur déclenchée par animation. Aucun effet choisi imposé au code ; décision utilisateur attendue. Revue source relève régénération hero existante au onError et animation bounce continue : à auditer avant intégration de la signature. 
- Registre 31/117 contrats initiaux, 4 routes intégrales codées, 4 partielles, 109 restantes. A04 13/96 photos classifiées, 0 look Ultra qualifié. Prompt v1.2 intact, aucun déploiement PROD.
---

# 10/12/2026 — Audit transversal B4/B5/B6 et checkpoint B3.2
- [36261228](https://github.com/kenzimayaka-glitch/Jobly/commit/362612286a5abc8a53238064793d7a48781e67ef) publié : sélecteur Compose partiel. [48651617777](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48651617777) en cours au relevé. Correction de la catégorie documentaire /ecosystem (PARTIAL_NATIVE_ECOSYSTEM_SELECTOR_PENDING_INTEGRATION, pas login).
- 8 nouvelles cartographies initiales à partir de sources : Offres/JoblyOfferFeed, Candidatures Talent, Career OS/useCareerOs, offres recruteur, candidatures recruteur, ATS, parrainage et paiement PartnerWorkspace. Total 31/117 ; 86 à cartographier. Décompte Compose 4 intégrales codées, 4 partielles, 109 non migrées.
- Contre-audit : parcours recruteur envoi Gmail puis PATCH statut ; risque de double envoi lors de reprise après échec du PATCH (non reproduit, pas déclaré incident). Vérifier idempotence/consentement avant migration. Offres : ingestion/reprocess et préparation batch/CV-share à traiter comme actions avec effet, pas simples lectures. Partenaire : conserver distinction commissions affichées / paiement effectif. Aucun appel réel aux APIs ni envoi de mail effectué. 
- Continuer les lots B2 (photo native, Google), B3 (header/i18n/E2E), B4/B5/B6 (contrats serveur et migrations), A04 (classification exhaustive, modules 3D), B8 offline/sécurité et B9 qualification contradictoire. Prompt v1.2 intact. Pas de PROD/API/DB/secrets modifiés.
---

# 10/12/2026 — B3.2 : sélection native des univers
- 8861171f [Android 48645382306](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48645382306) 3/3 SUCCESS (APK, privacy, instrumentation) ; Web non retourné. Gate exhaustivité J’IA qualifié techniquement, aucun GLB Ultra approuvé.
- Nouveau NativeEcosystemScreen Compose : Talent/Recruiter/Partner, trois photos officielles exactes embarquées, Institution partenaire, version switcher, mise en page 1 colonne ou 3 à partir de 720dp, texte FR, défilement, choix unique, autres options Web. Bridge UI seul : origine, frame principale, route exacte, nonce, message borné, actions allowlist ; aucune donnée personnelle ni permission. Web réutilise select(eco), mémorisation jobly:last-ecosystem et destinations inchangées. Navigation ferme overlay. Header et i18n restent à migrer ; Bon Plans flag existant non raccordé.
- Recettes statiques et Compose ajoutées. Registre 23/117 cartographies initiales ; 4 routes intégrales codées, 4 partielles, 109 restantes. /ecosystem partielle ; CI exacte et E2E hébergé requis.
- A04 : 13/96 photos, 11 tenues, 7 coiffures, 11 accessoires, 12 combinaisons observées, 103 références non classifiées ; 0 look Ultra qualifié. B2 photo native, Google, KYC ouverts. Prompt v1.2 intact ; pas de PROD/API/DB/IAM/secrets modifiés.
---

# 10/12/2026 — A04 couverture vestiaire raccordée à la recette de livraison
- 9664206f : [48630676150](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48630676150) 3/3 SUCCESS (privacy, APK, instrumentation) ; pas de campagne Web associée retournée. Contrat navigation élargie validé par cette campagne.
- Revue directe WA9933, WA9730, WA9823 : blouson jaune/noir, veste jaune/haut blanc, veste noire mate/haut jaune, longues tresses blondes, carré bouclé cuivré, bandeaux rouge noué et blanc croisé. Catalogue 13/96 photos, 11 tenues, 7 coiffures, 11 accessoires, 12 combinaisons observées, 103 références uniques en attente (83 photos et 20 vidéos). Pas de génération ni intégration 3D.
- scripts/jia-appearance-release-gate.mjs raccordé à scripts/jia-ultra-qualify.mjs : inventaire exact par empreinte et chemins, classification exhaustive, couverture de chaque variante et combinaison observée, liaison hash du catalogue et identité, vérification binaire de chaque GLB approuvé (chemin dédié, hash, structure), preuves déclarées rig/visuel/droits/relecteur. Tests négatifs et positifs synthétiques. Le release-candidate reste blocked, asset=null, 0 apparence Ultra qualifiée ; les hashes d'identité déclarés ne constituent pas une preuve indépendante de fidélité anatomique. Renderer modulaire encore non raccordé. Pas de changement moteur, API, données, IAM, secrets, PROD. Prompt v1.2 intact. Nouvelle CI exacte à contrôler.
---

# 10/12/2026 — A04 exhaustivité vestiaire / B3 recette contradictoire
- 2af366e9 : [48629100242](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48629100242) privacy SUCCESS (import corrigé), APK SUCCESS, instrumentation FAILURE (21/22). Cause [149447809405](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48629100242/job/149447809405) : ancien test exigeait exactement l'ancien ensemble de tabs, alors que drawer enrichi intentionnellement. Correction : conservation de toutes les racines historiques, unicité, résolution de chaque destination, égalité exacte des listes secondaires attendues, navigation et refus inter-rôles/query. Nouvelle CI requise ; pas de suppression de test.
- Mandat utilisateur : toutes les tenues, accessoires et coiffures doivent être effectivement utilisées. Prompt v1.2 amendé, règle 5 h inchangée. Catalogue enrichi par revue directe WA0027, WA6029, WA8056, WA9423 ; ajout veste jean, blouse blanche, veste blanche/haut blanc, longues tresses, bijoux de tresses, bandeau géométrique et blanc ; broche J’IA visible répertoriée. Total 10/96 photos, 8 ensembles vestimentaires, 5 familles de coiffures, 9 accessoires, 9 combinaisons observées. 106 références uniques non classifiées (86 photos et 20 vidéos).
- Gate ultraCoverage : vérifie chaque variante et combinaison observée via un look qualifié, refuse catalogue incomplet, mauvais hash d'identité, droits/visuel/rig non qualifiés. Tests synthétiques de couverture complète et négative ajoutés. Aucun look réel qualifié, aucun asset généré, gate non raccordé au renderer Ultra ; zéro nouvelle apparence utilisable. Rendu et pipeline 3D restent à traiter. Pas de publication PROD ni modification API/DB/IAM/secrets. 
---

# 10/12/2026 — Contre-audit élargi B0/B3/A04, correction CI et parité navigation

- SHA 06a2e01a : [Android 48627559099](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48627559099), APK et émulateur SUCCESS, privacy FAILURE (70/71). [Log 149442328068](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48627559099/job/149442328068) : ERR_MODULE_NOT_FOUND, lib/jia/ultra-appearance-policy.ts importe appearance-rotation sans extension en Node ESM. Correction extension explicite .ts et allowImportingTsExtensions (noEmit déjà vrai), aucun test supprimé ni assoupli. Nouvelle CI requise.
- B3 : réutilisation ALPHA_DRAWER + ALPHA_ACCOUNT existants (hors query) dans registre natif. 28 entrées rôle/destination supplémentaires, mêmes chemins et libellés FR/EN, aucune autorisation créée ; cible native et handshake Web alignés sur destinations supplémentaires, tiroir défilable téléphone/tablette, rail limité à quatre principales, fallback Alpha Web quatre principales et overflow. Les flux avec query (abonnement RECRUITER, changement univers) restent via les menus Web existants. Les pages sans handshake continuent sur interface Web, pas de nouvelle route Compose déclarée. Rôles mobilité spécialisés inchangés. 
- B0 : 11 lectures de pages supplémentaires (Campus, communautés, événements, Bons Plans, notifications, profils partenaire/recruteur, réglages par rôle, sécurité/sauvegarde), registre 23/117 cartographies initiales renseignées ; 4 intégrales codées, 3 partielles, 110 non migrées. Test de parité des menus et refus croisés ajouté ; E2E droits/entitlements, reprise process, deep links, langues et vrais contrôles d'accès non certifiés par la navigation.
- A04 : catalogue visuel 6/96 photos, 5 tenues, 4 coiffures, 5 types d'accessoires observés, 0 look Ultra qualifié ; release-candidate toujours blocked asset=null. Le test corrigé est une preuve d'algorithme synthétique seulement. Les références restantes, assets 3D, rig, revue indépendante et rendu réel demeurent ouverts. 
- B2 : photo native, Google, image mail, E2E hébergé et enveloppe globale non clôturés. Prompt v1.1 intact. Aucun changement PROD, API, DB, IAM ou secrets. 
---

# 10/12/2026 — A04 catalogue modulaire / B3 choix d'univers

- Rotation 5 h 9a41ae94 : [Android 48623926212](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48623926212) SUCCESS (workflow exact) ; Web non retourné au relevé, ne pas déclarer 4/4. 
- Revue visuelle directe de 6 photos pleine résolution : WA0132, WA0268, WA0347 (21/09), WA0315, WA4842, WA9874 (22/09). 5 ensembles vestimentaires visibles, 4 familles de coiffures, 5 types d'accessoires, 5 combinaisons observées. Empreintes sources liées au catalogue. Vestes bleue, blanche/haut jaune, noire aspect cuir/haut jaune, grise, tee-shirt JOBLY blanc. 90 photos et 20 vidéos restent à classifier, 110 références uniques. Pas de mesure biométrique, aucune nouvelle apparence livrée. Échec de transfert groupé de six images, reprise unitaire réussie. 
- Nouveau module lib/jia/ultra-appearance-policy.ts : sélection de combinaisons explicitement qualifiées uniquement, même identité SHA-256, preuve rig/visuel/droits, rejet référence seule, n=0 retourne null, n=2 alternance, n>=3 permutation pseudo-aléatoire par fenêtre 5 h sans répétition. Tests synthétiques de 2 à 8 looks ; aucune activation dans le renderer Ultra, 0 look Ultra qualifié. Le moteur legacy conserve les trois ensembles. Aucun original copié ni transmis à un prestataire.
- B3 en parallèle : cartographie source de /ecosystem, 12/117 routes documentées au total ; layout Web/PWA défilable sur petit écran, 1 colonne étroite, vrais boutons et cible institution 48px, destinations et mémoire locale inchangées. Flag Bon Plan inutilisé relevé, pas de route inventée ni grant modifié. Compose /ecosystem et parité rôles/E2E restent ouverts ; 4 routes complètement codées, 3 partielles.
- Réserves : classification exhaustive, construction assets riggés, revue visuelle et qualification réelle, raccord moteur Ultra, APK/CI exacte, photo native, Google, navigation et autres espaces. Pas de déploiement PROD, aucune modification API/DB/IAM/secrets. Prompt v1.1 intact. 
---

# 10/12/2026 — B2.7 / A04 : rotation J’IA 5 h, mandat propriétaire

- 9385a0d1 Android [48620144098](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48620144098) SUCCESS ; aucune campagne Web associée retournée au contrôle (ne pas extrapoler).
- Prompt maître v1.1 amendé uniquement pour la rotation d'apparence : cinq heures absolues, pseudo-aléatoire, sans répétition immédiate, stabilité reload, même créneau Web/PWA/Android. Ancien horaire fixe retiré du runtime ; helper historique conservé pour compatibilité. Algorithmes TS/Kotlin avec 24 vecteurs de parité et assertions de stabilité. Aucun identifiant utilisateur. Les ensembles historiques 2D bleu/blanc/jaune sont les seuls actuellement raccordés ; l'accueil Compose et le hook Web utilisent la même politique.
- Catalogue de reprise assets/jia/ultra/appearance-catalog.json : 116 références uniques indexées par empreinte (96 photos, 20 vidéos), 97 JPG source, aucune catégorie/tenue/coiffure inventée, 0 combinaison Ultra qualifiée. Chaque référence reste à classifier visuellement ; assets non republiés. Les trois GLB historiques restent non qualifiés. Invariant visage/morphologie/carnation, aucun remplacement du moteur Ultra par 2D. Les 33 calques de présentation restent distincts de la cible Ultra.
- Réserves : test de la transition graphique sur appareil, qualification du nouveau SHA, classification complète des références, génération/validation des modules et rig, cohérence visage. B2/B3 et A04 restent jaunes. Pas de déploiement, modification API/DB/IAM/secrets, ni intervention sur le moteur Ultra.
---

# 10/12/2026 — B2.7 : accueil J’IA Compose, conservation du personnage officiel

- B2.6 : 6e441f2f qualifié techniquement 4/4 sur SHA exact : [Android 48614586482](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48614586482) SUCCESS, [Web 48614586564](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48614586564) SUCCESS. dedc2090 également 4/4 SUCCESS (48614389734, 48614389768). Aucun OTP réel ni preuve positive hébergée de création complète revendiqués.
- [7b38a6e6](https://github.com/kenzimayaka-glitch/Jobly/commit/7b38a6e625a5901385406b95cb173746084265c1) : nouvelle présentation J’IA native Compose après Journey, portrait officiel réassemblé à partir des calques Web existants (3 tenues), texte exact FR/EN/AR/PT/ES/SW, RTL arabe, animation finie 340 ms et respect motion, retour/CTA explicites vers parcours existants. Aucune voix automatique, prédiction, vidéo ou appel API. Web fallback préservé ; bridge de navigation nonce, origine/route/frame principale, pas de données personnelles ni jeton, fermeture au changement document. Tenue résolue à l'entrée selon heure locale, pas de changement temps réel durant l'accueil.
- Complément de cette révision : liste explicite des 33 assets autorisés à embarquer (pas de clips), tests statiques de parité exacte des six textes et présence des fichiers, instrumentation Compose des deux CTA et test de présence dans APK. Registre / enrichi ; 4/117 routes intégrales codées, 3 partielles, 110 non migrées ; pas de nouvelle route complète revendiquée. CI 7b38a6e6 [Android 48619947031](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48619947031) et [Web 48619946941](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48619946941) en cours au relevé ; révision complémentaire à qualifier séparément.
- Réserves : rendu portrait et assets réels dans APK, performance low-end, RTL/écrans larges, navigation hébergée et retour, fallback références URL non admises, caméra/photo/recadrage, Google, choix univers, KYC 7e image manquante, navigation métier, i18n global et environnement isolé. Pas de changement PROD, API, DB, secrets ni du moteur J’IA. Prompt maître inchangé.
---

# 10/12/2026 — B2.6 : identité finale Compose après OTP

- Référence de reprise 7fe04776 : Web 48613439922 SUCCESS ; Android 48613439971 privacy et APK SUCCESS, instrumentation en cours au relevé. d44ba81a Web 48613059204 SUCCESS, Android 48613059280 privacy/APK SUCCESS, instrumentation en cours au relevé. Ne pas agréger des campagnes de SHA différents en preuve finale.
- [dedc2090](https://github.com/kenzimayaka-glitch/Jobly/commit/dedc2090b92b87a20a5ff6f7f0ea1c023dc75026) : B2.6 identité finale FR opt-in V2 dans la même composition que l'inscription et l'OTP ; identifiant suggéré par API existante, champs secrets masqués en mémoire, confirmation et consentement obligatoires. Bridge nonce, origine, frame principale, URL et étape vérifiée ; réutilise finishSignup commun Web/natif avec arguments explicites, e-mail confirmé correspondant à la session, HIBP, disponibilité, completeSignupProfile puis updateUser et confirmation réelle. Aucun jeton transmis au natif. Photo facultative via retour explicite au formulaire Web (secrets non repris), ou profil plus tard. Legacy V2 désactivé conserve le parcours Web. Aucun nouveau backend ni IAM.
- Complément : préfixe JB- fixé côté formulaire natif, validation Unicode/UTF-8 selon règle existante, réponse bridge tardive sans exception propagée ; test Compose des champs et consentement/confirmation, garde statique ajoutée au commit précédent. Aucun résultat de test simulé présenté comme recette serveur. Android dedc2090 [48614389734](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48614389734) queued au relevé, Web pas encore retourné. Nouvelle révision à qualifier.
- Registre racine enrichi ; 11/117 cartographies initiales renseignées, 106 à auditer, 4/117 routes entièrement codées, 3 partielles, 110 non migrées. B2 demeure jaune : capture/crop/photo native, OAuth/Google, welcome J’IA Compose, choix univers, langues, enveloppe globale, reprise idempotente partielle, isolation preview et E2E réels restent ouverts. Pas de contre-audit indépendant, pas de changements PROD/DB/API/secrets. Prompt maître intact.
---

# 10/12/2026 — Reprise du contre-audit C01/C04/C05/C06

- Preuve [30ac9ade](https://github.com/kenzimayaka-glitch/Jobly/commit/30ac9adec5cd7a2b6e15979938dce418367fe312) : Web [48611322538](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48611322538) SUCCESS ; Android [48611322554](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48611322554) 3/3 SUCCESS (privacy, APK, émulateur). Qualification technique 4/4, PAS E2E hébergé.
- [d44ba81a](https://github.com/kenzimayaka-glitch/Jobly/commit/d44ba81ac8588ecd57411977d9eaa1bc4e806a78) : annulation native restitue uniquement champs bornés en mémoire via même nonce et URL, test Compose ajouté ; garde synchrone de finalisation dans les deux écrans Web, disponibilité identifiant recontrôlée et photo sans session refusée. Brouillon email lié au compte ou à l'onglet d'origine, TTL 24h, nettoyage au succès, pas de mot de passe/OTP/jeton/photo stocké. Cache PWA v5 restreint aux ressources publiques, fetch sans credentials, refuse private/no-store et Vary Cookie/Authorization, purge anciens caches à activation. Au dernier relevé d44ba81a : [Web 48613059204](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48613059204) en cours ; [Android 48613059280](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48613059280) privacy SUCCESS, APK/émulateur en cours. 
- Complément de cette révision : purge paresseuse des brouillons expirés/non versionnés au prochain accès, fallback onboarding vérifié et saisie des informations manquantes sans réutiliser le brouillon d'un autre compte. Registre C01 : 7 entrées supplémentaires renseignées par lecture source (callback, reset, join, onboarding, découverte et 2 légales), racine enrichie ; 106/117 restent à auditer pour rôles/API/actions. Toujours 4 routes Compose intégrales codées, 3 partielles, 110 non migrées. Aucune nouvelle route déclarée qualifiée. Nouvelle CI exacte nécessaire.
- Réserves : pas de preuve purge à échéance quand navigateur fermé (TTL d'usage, purge à lecture), ni garantie contre accès physique au stockage ; E2E lien OTP inter-onglets, reprise après création partielle et legacy flags, session/rotation/process death, offline cache et mise à jour réelle restent à tester. C03 identité finale Compose, C07 drawer typé, C08 photo mail et zones sûres, J’IA native, langues, design system, environnement preview isolé et autres univers toujours ouverts. Pas d'auditeur indépendant, pas de PROD/API/DB/IAM/secrets modifiés. Prompt maître inchangé.
---

# 10/12/2026 — Reprise stratégique et correction de convergence B2.5

- Réconciliation des conversations récentes, prompt maître v1.0, Statut et continuité native, dernier commit 350e26ac, historique candidat da669d21 (174/174 assertions hébergées, 31/31 jobs historiques, distincts de la migration native). Registre documentaire 117 routes/217 API ; 4 entièrement codées Compose, 3 partielles, 110 non migrées. Aucune route supplémentaire revendiquée.
- Preuve exacte 350e26ac : Web [48607419746](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48607419746) SUCCESS ; Android [48607419829](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48607419829) FAILURE : privacy SUCCESS, APK et émulateur FAILURE sur NativeSignupDetailsScreen.kt:300, maxHeight inaccessible par récepteur implicite imbriqué. Le rapprochement avait aussi régressé le préremplissage et LazyColumn présents dans 759ddd92 ; le test Compose existant utilisait encore initial.
- Correction publiée [30ac9ade](https://github.com/kenzimayaka-glitch/Jobly/commit/30ac9adec5cd7a2b6e15979938dce418367fe312) : capture compact au scope BoxWithConstraints, restauration des quatre champs non secrets préremplis et catalogue LazyColumn, limites de payload bornées à 4096 sur canal inscription, maintien nonce/main-frame/origine et OTP existant, scroll réinitialisé à chaque étape sans recréer hero/footer. Assertions de non-régression ajoutées, aucune assertion retirée ; aucune modification API/IAM/DB/secrets/prod. Publication atomique avec garde expected SHA et sans force-push. Campagnes du SHA exact à vérifier : aucun résultat retourné au premier contrôle après push ; aucune qualification verte revendiquée.
- Priorité stricte : 1) vérifier CI exacte 30ac9ade, corriger uniquement échecs réels ; 2) compléter identité finale (identifiant/mot de passe), photo/crop/consentements, Google/onboarding/choix univers en réutilisant contrats existants et shell persistant ; 3) transposer l'accueil J’IA validé en Compose, sans son/prédiction/navigation automatique ; 4) langues, vraie photo invitation email, accessibilité/visuel, preview isolée et E2E réel ; 5) avancer B3–B7 par domaines après socle, puis B8 et B9. Contre-audit raisonné effectué, pas d'auditeur indépendant. Ne pas promouvoir PROD ni déclarer 100 %.
---

# 10/12/2026 — Reprise concurrente B2.5 et continuité graphique inscription → OTP

- Arbitrage propriétaire J’IA confirmé ; Web 48596000091 SUCCESS, Android 48595999591 SUCCESS. La branche a avancé en parallèle sur acd6d17e (inscription initiale native + parité pays + tests activation renforcés). Le commit concurrent 81df7002 préparé depuis 64145b60 n’a pas été publié : garde expected SHA a refusé ; aucune réécriture/force-push. Reprise stricte sur acd6d17e, réutilisation du formulaire et contrats existants. Runs 48606717973 et 48606717900 en cours au relevé.
- Complément : NativeSignupOtpContent partagé avec écran OTP autonome ; inscription native conserve NativeAuthHero et NativeKycFooter dans même composition pendant demande code → OTP → confirmation. Bridge détails conserve nonce/origine et réutilise startSignup puis verifyEmailOtp/requestEmailOtp existants ; passage uniquement sur session e-mail concordante, aucune transmission de jeton, sortie contrôlée, fallback Web après demande ou vérification. État transitoire en mémoire. Corrigé restauration brouillon pays/numéro national depuis E.164 et textes Journey sans chiffres/délais/garantie de succès non prouvés. Tests statiques ajoutés. 
- Qualification Web/Android de cette nouvelle révision nécessaire ; pas de preview même SHA, pas de validation visuelle réelle, pas de Compose J’IA, langues natives hors FR ni identité finale / photo / consentement / Google / choix d'univers encore closes. 4/117 entièrement codées, 3 partielles, 110 restantes. Aucune modification API, production, DB, IAM ou secrets ; prompt maître intact.
---

# 10/12/2026 — Reconciliation des travaux simultanés

- Arbitrage J’IA de première connexion accepté ; 64145b60 qualifié Web 48596000091 (1/1) et Android 48595999591 (3/3), sans déploiement ni preuve visuelle hébergée. Prompt maître inchangé.
- Ref a avancé pendant la construction vers acd6d17e puis 759ddd92 et bc35eba3. Alternative locale 38bdf057 non publiée pour éviter duplication : les travaux inscription initiale, catalogue 249 et préremplissage déjà intégrés sont conservés. Aucun force-push. L'enveloppe continue entre les étapes et la restitution des modifications sur annulation volontaire demeurent à vérifier/compléter.
- Complément activation : réinitialisation du scroll et libération du focus à chaque changement d'étape, sans toucher au serveur ni aux assertions. Nouvelle CI requise. Réserve intermittence et Maven 429 maintenues jusqu'à nouvelle preuve. 4/117 routes entièrement codées, 3 partielles. Pas de production, DB, IAM ou secrets modifiés.

---

# 10/12/2026 — Checkpoint B2.5 (arbitrage J’IA validé)

- Dernière qualification J’IA 64145b60 : Web 48596000091 SUCCESS + Android 48595999591 3/3 SUCCESS. Arbitrage propriétaire consigné, prompt maître inchangé. Pas de déploiement ni validation visuelle réelle.
- acd6d17e : formulaire identification natif, catalogue pays et API OTP préservés, test parité ; Web 48606717973 SUCCESS ; Android 48606717900 au relevé [{"name":"privacy-tests","status":"completed","conclusion":"success"},{"name":"android-debug-build","status":"in_progress","conclusion":null},{"name":"android-emulator-smoke","status":"in_progress","conclusion":null}]. 759ddd92 : préremplissage, correctif brouillon, LazyColumn pays et test Compose ; campagnes propres au SHA [{"id":48606952372,"name":"JOBLY first welcome web qualification","status":"in_progress","conclusion":null},{"id":48606952385,"name":"Android J'IA WebView","status":"in_progress","conclusion":null}]. Aucun résultat non observé déclaré vert.
- Réserves : instabilité test activation (ancien runs 48594507700 / 48595793562) et Maven 429 ; test renforcé sans suppression d'assertions, nouvelle vérification nécessaire. Inscription initiale FR opt-in, 4/117 intégralement codées, 3 partielles, 110 restantes. Identité finale/consentement/photo/Google onboarding, choix univers, enveloppe unique, autres langues, 7e photo, preview isolée, E2E réel et audit indépendant ouverts. Production, IAM, DB, secrets intacts.

---

# 10/12/2026 — B2.5 complément : reprise des saisies et recette Compose

- Après acd6d17e : préremplissage natif à partir des champs Web non secrets, sélection pays avec LazyColumn, restauration brouillon E.164 sans double indicatif et avec pays mémorisé. Test Compose vérifie refus initial, préremplissage, téléphone CM avec zéro initial, payload exact, validation pays et e-mail. Ne déclenche aucun OTP réel.
- Qualification du nouveau SHA attendue. Opt-in inscription initiale puis retour vers OTP existant, pas encore de shell unique entre toutes étapes. Aucune nouvelle route entièrement migrée ni modification des secrets/prod.

---

# 10/12/2026 — B2.5 reprise stricte et inscription initiale

- Arbitrage J’IA accepté par propriétaire, prompt maître inchangé. Révision 64145b60 : 48596000091 Web typecheck SUCCESS ; 48595999591 Android 3/3 SUCCESS. Run 48594349041 3/3 SUCCESS. Runs intermédiaires 48594507700 et 48595793562 : instrumentation NativeActivationFlowTest intermittente (titre confirmation e-mail absent après clic setup) ; 48594507700 APK Maven 429. Dernier SHA vert ne prouve pas disparition durable. Test activation : ciblage des champs éditables, remplacement explicite des valeurs, assertions et séquence inchangées. Nouvelle recette requise.
- B2.5 : NativeSignupDetailsScreen Compose FR opt-in, 249 pays/territoires et indicatifs repris du catalogue Web, recherche, validation téléphone CM/autres et e-mail, footer, header compact, champs mémoire. Bridge nonce/origine/main frame/route exacte, aucune nouvelle API, réutilisation unique startSignup + requestEmailOtp, garde double soumission, retour Web/OTP existant. Pas de jeton natif, pas de log données. Test parité intégrale catalogue. Initiale et OTP encore overlays opt-in séparés, enveloppe persistante entre étapes à terminer. Identité finale, photo/crop, consentements, Google/onboarding et choix rôle restent ouverts. 4/117 intégrales, 3 partielles, 110 restantes. Aucun déploiement production, DB ou secret modifié. Nouvelle qualification nécessaire.
- Prochain travail : CI, finalisation identité et continuité réelle KYC, qualification preview isolée et contre-audit indépendant. 

---

# 10/12/2026 — J’IA première connexion : action permanente et qualification Web

- 0ff3b45f : nouvelle séquence première connexion sur branche immersive, campagne Android 48595793562 déclenchée. Ajustement : CTA « Choisir mon espace JOBLY » dans footer collant en bas du viewport, sans attendre le rendu portrait ni la fin de l'entrée ; navigation et scroll préservés. Workflow ciblé Web typecheck + tests statiques, sans secrets, sans déploiement, en complément de la CI Android ; qualification visuelle et E2E hébergée toujours ouvertes.
- Run 48594349041 OTP : vérifié SUCCESS 3/3. Run 48594507700 encore en cours au relevé. Aucune régression métier supposée résolue sans preuve.

---

# 10/12/2026 — Arbitrage propriétaire : remplacer l'animation J’IA de première connexion

- Demande expresse : ancienne animation ne correspond plus aux enjeux actuels. Remplacement limité à screen jia-welcome de app/page.tsx ; WaterScene et JIA globales intactes. Audit ancien code : timer de 6s, 3 phrases, widget WaterScene avec prédiction /api/jia/predict et voix conditionnelle. Suppression de ce montage et timer pour l'accueil uniquement.
- Nouvelle JiaFirstWelcome : portrait officiel par calques existants et tenue horaire, sans reconstruction du personnage, palette prompt maître, entrée courte non répétitive (340ms + max 200ms), quatre axes (opportunités, CV/candidatures, évolution, recrutement), contrôle utilisateur explicite, bouton Choisir mon espace JOBLY (/ecosystem) immédiatement disponible, retour Journey, sans son, vidéo, prédiction, données personnelles ou fausse statistique. Réduction motion et layout responsive/RTL, six langues principales FR/EN/AR/PT/ES/SW (traductions à qualifier). Choix éditorial et visuel proposé par l'agent faute de scénario prescrit. Pas d'animation automatique permanente ni de navigation programmée.
- Web/PWA et Android hybride utilisant ce client : code livré, rendu non encore qualifié. Pas de nouvelle version Compose de cet accueil, aucune promotion production. Prompt maître intact ; ce changement utilisateur constitue un arbitrage de la séquence J’IA, pas une suppression de J’IA. Tests statiques ajoutés ; vérifier CI et rendu hébergé. Anciennes fonctionnalités J’IA conservées.
- Base 39d5c284. OTP run 48594349041 privacy/APK SUCCESS, émulateur en cours au relevé. Run 48594507700 privacy SUCCESS, APK/émulateur en cours. Compteur 4/117 intégralement codées + 3 partielles, inchangé. Environnement isolé toujours nécessaire.

---

# 10/12/2026 — Checkpoint B2.4 inscription OTP, prompt maître

- 6 campagnes précédentes 18/18 SUCCESS (48587828567, 48591008982, 48591250421, 48591555903, 48592416137, 48592601594), technique et instrumentation ; PAS E2E hébergé.
- 18c88ed2 : OTP inscription Compose opt-in FR, contrat 6–10, réutilisation provider/session existants, animation après confirmation, renvoi, accueil J’IA silencieux et passage direct. Run 48594349041 privacy SUCCESS, APK/émulateur en cours.
- f345b584 : test Compose d'état OTP et footer login hors scroll, garde nonce tardif. Campagnes de cette révision relevées : [{"id":48594507700,"status":"in_progress","conclusion":null}]. Aucun résultat présumé. 
- 4/117 routes intégralement codées, 3 partielles, 110 non migrées. Inscription identité initiale/finale, photo/crop, consentement, onboarding Google, choix d'univers, langues, 7e photo, shell complet et isolation preview restent ouverts. Aucun déploiement, pas de changements API/DB/secrets. Contre-audit indépendant non réalisé. Prochaine priorité : qualifier et corriger CI exacte, puis inscription de bout en bout sans dupliquer IAM.

---

# 10/12/2026 — B2.4 inscription : vérification OTP native et accueil J’IA silencieux

- Reprise f29756ef. 48591555903 et 48592416137 SUCCESS 3/3 ; 48592601594 privacy/APK SUCCESS, instrumentation encore en cours au relevé.
- Lecture app/page.tsx, lib/auth.ts, app/onboarding/page.tsx et app/join/page.tsx : préserver OTP fournisseur 6–10, état session, inscription pays/téléphone, profil créé avant updateUser, consentement, photo facultative, parcours Google et lien e-mail. Ne pas reconstruire ces services.
- NativeSignupOtpScreen Compose : option FR après demande de code sur racine exacte, canal isolé main-frame/origine/nonce, secret OTP mémoire uniquement et replyProxy, validation via verifyEmailOtp existant, vérification session/e-mail, gate concurrent partagé, renvoi, état succès seulement après preuve serveur, animation orbite indicative 650ms désactivable, poursuite vers identifiant/mot de passe, footer partagé. Web fallback intact. Aucun token transmis au natif, aucun changement IAM. Écran initial et final inscription et onboarding encore WebView : route / reste partielle. Aucun test hébergé ni appareil physique.
- Accueil J’IA : suppression son autoplay, bouton Passer direct vers /ecosystem, animation visuelle existante préservée. Pas de modification de droits.
- Compteur 4/117 entièrement codées, 3 partielles, 110 non migrées. Prompt maître inchangé. Nouvelle campagne CI à vérifier, ensuite inscription complète, onboarding, shell graphique et isolation preview. Aucun changement production, secrets ou DB. 

---

# 10/12/2026 — Mandat accordé : checkpoint B2.3 activation et footer

- B2.2 run 48591008982 et B3.1/B7.2 run 48591250421 : vérifiés SUCCESS 3/3 chacun (privacy, APK debug, instrumentation). Run 48591555903 : privacy et APK SUCCESS, émulateur encore en cours au relevé. Qualification technique seule, pas de parcours IAM réel hébergé.
- Code cd560075 (activation native, trois champs, 6 vs 6–10 chiffres, grant en mémoire, confirmation serveur), campagne 48592416137 en cours. Code 4af17323 (footer partagé et test Compose activation sur gateway simulée), dernière campagne [48592601594](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48592601594) : [{"name":"android-emulator-smoke","id":149316351758,"status":"in_progress","conclusion":null},{"name":"privacy-tests","id":149316352516,"status":"completed","conclusion":"success"},{"name":"android-debug-build","id":149316352608,"status":"in_progress","conclusion":null}].
- Aucun changement prompt maître, API, règles IAM, secrets ni production ; aucun contre-auditeur indépendant mobilisé. Compteur strict 4/117 codées, 3 partielles, 110 non migrées. Footer légal sur login dans scroll, exigence permanence à finir. Français seulement pour les trois flux natifs opt-in, autres langues et parcours Web préservés. Environnement isolé, test réel d'activation/OTP, invitation mail et inscription/onboarding restent ouverts. Priorité suivante : vérifier CI exacte, corriger si besoin, continuer inscription/OTP/onboarding et isolation sans modifier les secrets de production.

---

# 10/12/2026 — B2.3 activation native selon prompt maître

- Reprise 05dd0e9a. Au relevé : 48591008982 et 48591250421 privacy + APK SUCCESS, émulateurs en cours ; 48591555903 privacy SUCCESS, APK/émulateur en cours. Pas de confusion avec 48587828567 (3/3).
- Lecture contrats activation POST/PUT et contact POST, policies V2 et récupération. Construction NativeActivationScreen.kt + gateway HTTPS natif, origine exacte/route sans query ni fragment, aucun redirect, grant jobly_activation_v2 uniquement en mémoire et envoyé seulement au PUT, code temporaire 6 chiffres distinct OTP fournisseur 6–10. Setup trois champs avec préfixe JB- fixe, aucune ressaisie ancien secret ; confirmation contact obligatoire, état final uniquement sur activated=true, mode reprise contact, renvoi, erreurs, chargement, header persistant intra-parcours compact, retour contrôlé. Opt-in depuis Web FR compatible, flag original conservé, aucune modification IAM, base, secrets ou production. Tests de contrat ajoutés, nouvelle CI à vérifier.
- 4/117 routes entièrement codées, 3 partielles (racine, recovery, activation), 110 autres non migrées. B2 demeure jaune, pas de preuve E2E réelle. Prochain lot inscription/OTP, onboarding, footer et langues, environnement preview isolé, contre-audit. La 7e photo invitation mail n'est pas remplacée par une photo trompeuse. 

---

# 10/12/2026 — Checkpoint qualification prompt maître

Révision code 00d1fb947b18f8eea457979a2d186aea4b4d893f (sélection du champ éditable dans le test Compose, pas de modification de règles métier). Run [48591555903](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48591555903) : [{"name":"privacy-tests","id":149312547679,"status":"in_progress","conclusion":null},{"name":"android-debug-build","id":149312548258,"status":"in_progress","conclusion":null},{"name":"android-emulator-smoke","id":149312548304,"status":"in_progress","conclusion":null}]. Run intermédiaire 48591493275 (e7a6cb39) en cours au contrôle ; 48591008982 et 48591250421 privacy SUCCESS, APK et émulateur en cours. Ne pas confondre campagnes et SHA. L'ancien 48587828567 reste SUCCESS 3/3. 4/117 routes codées intégralement, deux partielles, 111 restantes hors de ces deux partielles ; pas de qualification complète ni de déploiement. Contre-audit indépendant, photo invitation email et environnement de recette isolé restent ouverts. 

---

# 10/12/2026 — Exécution stricte prompt maître : B2.2, B3.1, B7.2, QA

- Prompt maître v1.0 intact ; source unique docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md. Base précédente 560b3b1b. Run 48587828567 = 3/3 SUCCESS, preuve technique B2.1 seulement.
- 35b3b837 : récupération Android native avec API existante, challenge/grant chiffré en mémoire, OTP 6–10, distinction identifiant/mot de passe, confirmation serveur, réserve de révocation visible. Header date/heure et adaptation grand texte. Run 48591008982 relevé : privacy SUCCESS, APK et émulateur en cours.
- c970ac98 : tiroir latéral des destinations secondaires déjà autorisées, page publique /download réellement native, cas APK installé, Web/PWA inchangé. Run 48591250421 déclenché, résultats non présumés.
- Dernier lot QA : header compact sans recréer l'horloge lors du clavier/paysage ; refus de réponse JSON invalide et de demande sans preuve serveur ; test Compose sur gateway simulée (refus code, absence de confirmation reset, succès avec réserve révocation). Test laboratoire, PAS preuve envoi e-mail réel. Nouveau SHA et campagne à vérifier.
- Compteur strict 4/117 routes codées Compose (3,42%), 2 partielles (racine et récupération), 111 non migrées. B1/B2/B3/B7 jaunes. Pas de déploiement production ni changement API/DB/secrets. Preview isolée bloquée par variables e2e spécifiques à e2e/recette ; ne pas tester IAM en production.
- Reprise : qualifier révision exacte et test récupération simulée puis hébergée isolée, activation 6 chiffres + contact 6–10, consentement/inscription, onboarding, photo invitation mail (manquante), polices, footer juridique persistant, cloche vraie, zones visages, drawer complet selon guards, migrer les univers B4–B7. Exécuter le prompt jusqu'à preuve de parité ; ne pas déclarer vert sur code seul. Pas de contre-auditeur indépendant mobilisé dans cette passe.

---

# 10/12/2026 — Reprise B2.1 : code ed6a78c53af019f005b0af68cccdf5aed4981cbd

- Campagne précédente 48585060548 : 3/3 SUCCESS, tests privacy, instrumentation émulateur, APK debug signé. 
- Nouvelle campagne [48587828567](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48587828567), déclenchée par le commit de construction B2.1. Relevé exact : [{"name":"android-emulator-smoke","id":149299136278,"status":"in_progress","conclusion":null},{"name":"android-debug-build","id":149299136976,"status":"in_progress","conclusion":null},{"name":"privacy-tests","id":149299139182,"status":"completed","conclusion":"success"}]. Aucun résultat ultérieur présumé. 
- B2.1 : écran de connexion Compose en option explicite FR, hero existant, identifiant/mot de passe et préférence de session, même loginWithUsernamePassword et session-manager. Canal WebMessageListener dédié, frame principale, origine HTTPS exacte, URL racine autorisée, nonce, replyProxy lié au document; secret en mémoire vers le client JOBLY de confiance uniquement, pas de cache de session natif ni changement API/DB. Réserves de qualification et détails dans [NATIVE-IMMERSIVE-CONTINUITY.md](docs/design/NATIVE-IMMERSIVE-CONTINUITY.md).
- Vercel : projet jobly-c0.6.5.1, preview historique da669d21 READY, aucun déploiement listé pour work/jobly-native-immersive-360-20261210 au contrôle. Métadonnées seules (sans déchiffrement) : les 4 variables Supabase de laboratoire sont spécifiques à e2e/recette; les variables communes couvrent aussi production. Ne PAS déployer ni tester IAM sur la nouvelle branche tant que l'isolation explicite des variables de laboratoire et l'origine du nouvel APK ne sont pas établies. Ne pas déplacer aveuglément e2e/recette, ne pas exposer secrets. Aucune production modifiée. 
- Compteur de migration stricte inchangé 3/117 (2,56%), / partiellement migrée. B2 jaune; 7e photo, autres formulaires KYC, OAuth/deep links et qualification E2E restent ouverts. Prochain mandat : isoler preview de cette branche, obtenir APK concordant, tester connexion réelle/erreurs/expiration/rôles/replay puis poursuivre les formulaires. 

---

# 10/12/2026 — Refonte native immersive 360° : première passe de construction, B0/B1/B2/B3/B7

Mandat utilisateur : exécuter le prompt maître validé. Rôle directeur Distinguished Principal Android Native & Immersive Product Experience Architect. Branche de construction `work/jobly-native-immersive-360-20261210` créée sur 8a77bd8dee139c26b0d83a317a180e7ed655cd68 (qualification et handoff conservés), main 7d6b0411c2dc814f1b3ec88db9e660d8a912dfc2, divergence 358 commits vs 5, ancêtre 008e5a78. Comparaison inverse : main apporte Statut.md, prompt et sept PNG; prompt et sept PNG récupérés par blobs Git exacts, historique Statut qualifié préservé, aucun merge destructif. Dernier candidat backend  da669d21 READY, 174/174 recettes et 31/31 jobs historiques conservés, PAS une preuve de cette nouvelle UI. Aucun changement API/DB ni production.

## Réalisé
- 3254594a0535dcdaeccf4ff07af54cb26867e928 : registre `docs/design/native-route-register-20261210.json` généré à partir de l'arbre Git non tronqué 1972 entrées, 117 fichiers page et 217 handlers API, SHA source chacun, lot initial et statut. Répartition B2 7, B4 37, B5 15, B6 33, B7 25. Attribution initiale à affiner avec audit de contrats, pas encore matrice de parité complète. Trois routes codées Compose et 114 non migrées. 3/117 = 2,56% des routes codées en Compose dans cette passe (PAS qualification, ni couverture métier complète). Prompt original 115/210 sur ancien snapshot. Aucun écran protégé migré/aucun rôle perdu.
- B1 AlphaDesignSystem.kt : #FFFFFF/#FFD600/#0066FF/#081B33/#111827 et couleurs secondaires/sémantiques, thèmes fixes conformes au mandat, shapes, typo système existante (Plus Jakarta Sans et Inter non encore embarquées). `joblyColorScheme` partagé avec MainActivity pour barres et pont de palette sur origine de confiance. Ancien choix dynamic-first remplacé par charte validée, assertions dédiées renforcées sans supprimer les garde-fous d'origine. Catalogue, contrastes instrumentés, polices, parité Web/PWA restent à qualifier.
- B7 NativePublicPages.kt : privacy, terms, découvrir (vrai rendu Compose dans le launcher, pas un simple prototype); textes juridiques exacts 9 sections chacun et notes de réserve, logo officiel, liste adaptative, retour, routeur exact HTTPS same-origin sans query/fragment, fallback WebView pour autres routes. `MainActivity.kt` suit onPageStarted/doUpdateVisitedHistory et restaure état public, `AlphaNativeShell.kt` remplace le rendu de la WebView pour ces trois routes. Tests de texte, routes sûres et instrumentation launcher. Préserver les réserves juridiques existantes, ne pas déclarer conformité commerciale.
- ce81991e corrige assertion legacy dynamic palette dans jobly-alpha-candidate.test.mjs, conserve contrôle trusted origin. f31e136a configure CI sur branche dédiée, APK de cette branche pointe preview E2E https://jobly-c0651-b653hvn5s-portfolio-5555.vercel.app, autres branches gardent leur défaut. Tests d'inventaire et parité contenu.
- 7cf64fb5f73c24cb73cc62ad0513ca94b55b8875 : B3 limite 4 destinations principales mobile via primaryTabs; J’IA Talent, ATS Recruteur, Pilotage Admin restent accessibles via menu secondaire natif; rail large conserve toutes racines, 8 variantes de rôles, garde de navigation existante. Barre pilule. Pas de nouveau droit, pas de suppression de destinations. Drawer global et gestes avancés restent à faire.
- B2 socle visuel KYC `NativeAuthHero.kt` dans laboratoire debug JOBLY UI Alpha, pas encore connecté aux formulaires réels : six PNG approuvés embarqués exacts, scène 2 neutre car image appel téléphonique != mail; sept créneaux 5 s, 14 phrases FR, horloge monotone cycle 35 s, fondus 800 ms images, décalage 300 ms/350 ms textes, arrêt lifecycle. 41f8dfb2 fondu alpha sur chaque span, 1d3ad516 respect réduction mouvement OS. L'opacité .95 est une première valeur, pas mesure de diminution validée. FR seul dans ce composant, zones visages, date/heure/cloche, enveloppe KYC réelle, persistance, autres langues, photos optimisées, accessibilité et invitation mail restent à réaliser. Aucun faux formulaire, aucun secret collecté.
- Tests NativePublicPagesTest et NativeImmersiveContractsTest (routes exactes, launcher, quatre tabs et conservation de tous les roots, horloge).

## Preuves de qualification et corrections CI
Run 48584134320 : debug build SUCCESS; privacy FAIL sur assertion legacy dynamique (corrigée); émulateur FAIL avant exécution, Gradle ne trouve pas androidx.compose.ui:ui-test-junit4 sans version. 6fc8d3bea99fcdc14c5aed66c2a8535619a5384a ajoute BOM Compose au androidTestImplementation, pas de réduction d'assertion; nouvelle campagne déclenchée par push. Run 48584449864 après correction legacy : [{"name":"android-emulator-smoke","id":149286809773,"status":"in_progress","conclusion":null},{"name":"privacy-tests","id":149286810447,"status":"completed","conclusion":"success"},{"name":"android-debug-build","id":149286810567,"status":"completed","conclusion":"success"}]. Run 48584822177 après B2/B3 : privacy SUCCESS, build/émulateur en cours au relevé; 48584860238 après correction fondu/réduction motion en cours; SHA 6fc8d3be nouvelle campagne [{"id":48585060548,"status":"in_progress","conclusion":null}]. Ne pas déclarer dernière révision verte avant résultat exact. Aucun nouveau APK physique validé. Aucun déploiement Vercel ni promotion PROD effectué.

## Reprise prioritaire
1. Vérifier campagne SHA 6fc8d3be, logs build/instrumentation, corriger uniquement causes réelles. Contrôler 3 pages effectives, retours/historique/route externe, sécurité et charte; rendre captures anonymes si environnement permet. Ne pas réutiliser artefact de révision antérieure comme preuve finale.
2. B2 PRIORITAIRE : finir architecture d'identité native sans détourner IAM, transport API/owner/session sécurisé, relecture loginWithUsernamePassword /api/auth/username/login et session-manager. Préserver flags et OTP 6–10 fournisseur / 6 interne; OAuth navigateur/deep links, KYC, onboarding et reprise. Préparer vraie photo mail cohérente; aucune scène téléphone présentée comme réception email. Raccorder le hero persistant aux vrais écrans, puis migration page par page. Ne pas transférer secrets vers pont JS non contrôlé.
3. B3 finir drawer global, navigation typée et accessibilité, tests par rôle. B4 Talent, B5 Recruteur, B6 Partner/Institution/Mobility/Campus/Event/Community, B7 admin/public/legals restants en parallèle après socle identité, parité stricte par page. B8 offline/performances/i18n/sécurité; B9 contre-audit indépendant et release. 114 routes restantes; aucun vert anticipé.
4. Continuité originale qualifiée et handoff conservés. Ce chantier reste distinct des réserves externes OTP/Gmail/physique/Ultra précédentes. Aucun nouveau service payant ni production. [skip ci]

---

# POINT DE REPRISE IA — 10 décembre 2026

**Lire en premier : [JOBLY-HANDOFF-20261210.md](https://github.com/kenzimayaka-glitch/Jobly/blob/fix/jobly-b1-freshness-20261201/docs/e2e/JOBLY-HANDOFF-20261210.md)**, créé par commit `3a73e2ca811ae7b81658346229c28555b430570e`. Il contient la référence applicative exacte, les sept campagnes, les corrections par fichier/commit, les preuves, les limites et le protocole de reprise. Il complète le checkpoint détaillé immédiatement ci-dessous, sans supprimer ni réécrire l'historique.

- Référence applicative : `da669d217976212008d7de7aaa6b9f449b2cd0f2` ; CI `24b4bceca7f73f3db335e238eedd42a3eb0fdc45` ; reconstruction privée `50ea3b305f2f03b13f0b1a619097f21b90ebb0a8`.
- 31/31 jobs réussis sur sept campagnes, 174/174 assertions hébergées (B2 79, B3 53, B4 42), cleanup vérifié trois fois. Preview READY `dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR`. Aucun échec en attente dans ces campagnes.
- Acquis à conserver : OTP fournisseur 6–10 chiffres et interne 6, OIDC Preview, runner Chromium, voix six langues réelle, correctifs CMake/TypeScript, Gmail 401/403/403 et parseur 3/3, FFmpeg 20/20, APK debug exact, Ultra technique 65/65 avec gate release bloqué. Ne pas refaire ces corrections ni réexécuter les recettes sans changement pertinent ou preuve de régression.
- Reprise exclusive : P01 livraison et activation positives sur boîte de test autorisée ; P02 import Gmail positif avec CV synthétique et OAuth autorisé ; P03 téléphone physique et écoute ; P04 revue privée du candidat Ultra disponible et hashé. Migration native intégrale et F04 production non engagées. Pas de vert fictif, de publication privée, de secret embarqué, ni promotion PROD implicite.
- Ce changement est uniquement documentaire, `[skip ci]`. Aucun changement de code, configuration, DB ou production.

---

# 10/12/2026 — 15h48 Douala — BULK P01–P04 : 31/31 jobs, 174/174 assertions hébergées, réserves externes explicites

Ce checkpoint remplace les états « en cours » du BULK précédent, historique intégral conservé. Candidat applicatif da669d217976212008d7de7aaa6b9f449b2cd0f2, Vercel dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR, https://jobly-c0651-b653hvn5s-portfolio-5555.vercel.app, target preview/null, READY confirmé. CI de qualification 24b4bceca7f73f3db335e238eedd42a3eb0fdc45 : 30/30 jobs SUCCESS (B1 19, hosted/APK 4, build 4, Identity/Security/Afrique 3). Reconstruction privée indépendante 50ea3b30 1/1 SUCCESS, soit 31/31 sur les sept campagnes de ce BULK, zéro échec, zéro attente. Ne pas assimiler à 100% GO LIVE ni additionner aux campagnes historiques.

## 1. Preuves de recettes hébergées

Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48570324741 : 4/4 SUCCESS, 174/174 assertions applicatives B2/B3/B4, trois cleanupVerified=true.
- B2 149236277433 : 79/79 PASS, 0 FAIL, cleanup=true à 14:43:36 UTC. OTP natif owner-bound et usage unique sans livraison externe PASS. Gmail POST anonyme 401, Talent 403, Partenaire 403, trois refus conformes. Six nouvelles assertions identité : activation cross-origin 403 et identifiant invalide 400; recovery cross-origin 403, verify sans challenge 400, reset sans grant 401; adresse synthétique absente confirmée, demande générique 200 avec cookie scellé HttpOnly/Secure/SameSite Strict/no-store et verify 400. Flags activation/récupération effectivement actifs sur preview isolée; aucun e-mail réel envoyé ou reçu. F02 activation garde API VERT, activation positive complète et livraison externe encore JAUNES. Artefact rapport 16417007187.
- B3 149236277241 : 53/53 PASS, 0 FAIL, cleanup=true à 14:42:28 UTC. POST timed-voice anonyme 401, langue/taille invalides 400, FR EN AR PT ES SW six HTTP 200 authentifiés, WAV/phonèmes/profils réels. Rapport 16416942084. Ecoute humaine et appareil réel non attestés.
- B4 149236276810 : 42/42 PASS, 0 FAIL, cleanup=true à 14:42:14 UTC. UI institution propre, isolation, révocation qualifiées. Rapport 16415873937.
- APK 149236276407 : BUILD SUCCESSFUL en 2m57, apksigner vérifié, archive [16416658151](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48570324741/artifacts/16416658151), 23 846 401 octets, digest archive sha256:9abe82d9aae605e5c319ad14a2cda6a7a7e2346e6e11ca069669648719371451, expiration 17/12/2026 14:42:18 UTC. APK debug exact da669d21 et host preview, SHA256SUMS et qualification.txt inclus, aucun secret OIDC embarqué. physical=NOT_EXECUTED, release=NOT_EXECUTED. Ne pas confondre archive digest et hash APK individuel. Accès effectif preview depuis téléphone protégé non testé.

## 2. CI et PDF

B1 48570324860 19/19 SUCCESS. Build 48570325111 4/4 SUCCESS (typecheck/build 149236485030, migrations JIA 149236484539, Admin 149236485268, vidéo Ultra 149236485183). Le test réel CanvasFactory/PDFParse sur CV synthétique passe 3/3 en CI (14:39:42 UTC), et précédemment 3/3 dans build Vercel de da669d21. Extraction texte, rejet signature/taille, PDF corrompu; import Gmail autorisé réel et exécution du parseur au runtime serverless non attestés. Contrôle d'accès Gmail VERT, parseur build VERT, import positif end-to-end JAUNE. Identity 48570324814, Security 48570324785, Afrique 48570325099 chacun 1/1 SUCCESS. Ultra vidéo 20/20, 2500 frames décodées, 220 temporaires, technicalPass=true, errors=[], FFmpeg 6.1.1-3ubuntu5. Anciennes preuves 168/168 et 157/157 conservées distinctement.

## 3. Ultra reconstruction privée

Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48569997015, job 149235093109 SUCCESS sur 50ea3b305f2f03b13f0b1a619097f21b90ebb0a8. 46 tests Python et 19 runtime PASS. 14 maillages, 38 os, 13 morphes visage et 13 cou; structure=[], visibleMotionQualified=true. Empreinte du GLB éphémère 1fd3bd5fa7c3f4ab879a5e2f9083bbc89496fddfd56bc6a84d3ae3106b4bb97c. Log final 14:41:20 UTC : structuralAndVisibleMotion=PASS, inventory=PASS, releaseReady=false, releaseStatus=blocked, humanReview=NOT_RECORDED, physicalDevice=NOT_RECORDED, privateMediaPublished=false. L'empreinte n'est pas une preuve de disponibilité d'un fichier, celui-ci est supprimé à la fin du workflow. Aucune approbation esthétique, aucun asset final activé. La prochaine revue privée doit disposer du candidat exact et lier les preuves humaines au hash effectivement revu; ne pas prétendre pouvoir revoir le fichier éphémère supprimé.

## 4. Registre de reprise

F01 photos/institution VERT hébergé. F02 notifications in-app et vérification native OTP VERT; activation flags et gardes hébergés VERT; activation positive et réception externe réelle JAUNES. Gmail contrôle accès et parseur synthétique VERT; connexion autorisée et import réel positif JAUNES. F03 Android APK exact VERT; appareil physique et release JAUNES. F03 voix six langues VERT hébergé; écoute humaine JAUNE. F03 Ultra structure/décodage VERT, revue esthétique, asset final et release bloqués JAUNES. F03-NATIVE migration métier intégrale distincte NON ENGAGÉE. F04 production NON ENGAGÉE.
Prochain chantier : exécuter les preuves positives sur une boîte de test explicitement autorisée (OTP + Gmail, sans lire messages personnels), tester l'APK sur appareil réel via accès légitime, préparer une revue privée de modèle disponible et hashé, puis F04 sur mandat et critères remplis. Aucun nouveau défaut rouge identifié dans les sept campagnes terminées. Aucune modification code/config/DB, relance, promotion PROD, nouveau service payant ou publication de média dans ce contrôle documentaire. [skip ci]

---

# 10/12/2026 — BULK final P01–P04 engagé : preuves 168/168 consolidées et nouvelles qualifications

## Référence acquise
Candidat 5846a89c38eb79c5b3c94b64a4855ea74db83f0f READY, dpl_7Af1xcBLkHALcjQbHgJCAYrXbMr5. CI ceafdc5f : B1 48567260904 désormais 19/19 SUCCESS, B2/B3/B4 hébergés 48567260843 168/168 (73+53+42) et trois cleanupVerified=true, 3 jobs exécutés SUCCESS; build 48567260716 4/4; Identity/Security/Afrique 1/1 chacun. Total 29/29 jobs exécutés sur ceafdc5f (19+3+4+3), Android skipped volontaire. Les 157/157 laboratoire, 7/7 voix dédiée, 65/65 reconstruction historique restent preuves distinctes. Ultra 20/20 vidéos, 2500 images décodées, 220 extraites temporairement, zéro erreur; Gmail refus 401/403/403; six voix 200. Aucun défaut rouge restant dans ces campagnes terminées. Pas un score global GO LIVE.

## P01 — Principal Identity & Security Architect
Activation et récupération par OTP : la tentative de création des deux variables Vercel limitées à gitBranch=e2e/recette a échoué HTTP 400, projet sans dépôt connecté dans les réglages. Ne pas élargir les variables à toutes les previews ni connecter le dépôt sans mandat distinct. Correction da669d217976212008d7de7aaa6b9f449b2cd0f2 : next.config.mjs force les deux flags publics uniquement si VERCEL_ENV==="preview" ET NEXT_PUBLIC_SUPABASE_URL==="https://ofqqrryamslxoqkklraw.supabase.co"; hors cible isolée, configuration existante inchangée. Pas de modification des env projet/PROD attestée. Retarget 7079e5b9, 1ebb9ec6, 24b4bcec : six nouveaux contrôles B2 réels sur preview, cross-origin 403 activation et recovery, identifiant invalide 400, verify sans challenge 400, reset sans grant 401, adresse synthétique absente confirmée en DB, réponse générique 200 avec cookie scellé HttpOnly Secure SameSite Strict no-store puis rejet du code sans propriétaire 400. Aucun e-mail envoyé à un destinataire réel, code OTP non journalisé. Activation et récupération positives complètes sur compte réel, vérification du template et réception effective restent à qualifier avec boîte de test autorisée; preuve native 8 chiffres et anti-rejeu antérieure conservée.

## P02 — Principal OAuth & Document Processing Engineer
ef719883 : lib/recruiter-pdf.ts, import CanvasFactory depuis pdf-parse/worker AVANT PDFParse, validation signature et limite 12 Mo, copie Uint8Array, destruction parser en finally. Recommandation officielle https://mehmet-kozan.github.io/pdf-parse/typedoc/documents/troubleshooting.html. c2fae93a : route Gmail import utilise helper après autorisation et validation du PDF; restrictions de rôle et abonnement inchangées. 5eef6007 : trois tests avec vrai CV PDF synthétique généré via pdfkit (aucune donnée personnelle), extraction positive, rejet signature/taille, PDF corrompu rejeté. 347834a4 intègre test dans build Vercel; c9755b6f dans CI générale. Preuve build Vercel dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR : « pass 3 », « fail 0 », extraction réelle réussie sur image cible à 292.95 ms, bundle voix 18 922 763 octets/7 tests également construit. Ce résultat ne démontre PAS l'exécution de l'import depuis une vraie boîte Gmail ni le packaging serverless de la route; validation positive avec boîte recruteur Premium/Pro autorisée, message synthétique PDF, vérification création/idempotence/propriété et cleanup restent requises. Ne pas utiliser boîte personnelle, lire des messages réels ou envoyer un mail sans périmètre de test explicite.

## P03 — Principal Android Qualification Engineer
24b4bcec : job APK preview déclenché sur push, checkout exact da669d21, -PjoblyBaseUrl de nouvelle preview, vérification signature debug et SHA256, aucun secret OIDC embarqué. Run 48570324741 job 149236276407 en cours au relevé. APK précédent 16405547157 cible 27b2fc0f et ne représente pas le nouveau candidat. Recette physique à exécuter sur téléphone réel : installation et lancement, accès à preview protégée via méthode légitime (pas de bypass dans APK), login/refresh, caméra et permissions refus/accord, photo, SMS marchand sur données synthétiques, offline/reconnexion, navigation retour et tablette, voix FR/EN écoute, fluidité Ultra uniquement sur candidat approuvé, vérification absence de fuites. Relever modèle/OS, SHA APK, résultats par assertion et preuves non sensibles. Signature release/Play Store non attestées. Aucun accès appareil physique disponible dans cette passe, migration native métier distincte non engagée.

## P04 — Principal 3D Character & Animation Engineer
50ea3b30 : reconstruction privée indépendante relancée; SHA256 du GLB runtime éphémère ajoutée aux logs structuraux pour lier une éventuelle revue au candidat exact, sans publier géométrie/photos/vidéos. Run 48569997015 job 149235093109 en cours (Analyze authorized corpus and export ephemeral draft). Aucun asset final approuvé/persisté; release-candidate blocked, runtime null, rendererQualified=false. Critères d'approbation : cadrage frontal buste ±15°, contours, visage/peau/yeux, neutre/sourire, continuité des expressions, invariance vêtements, bras/doigts/gestes, visèmes avec vraie voix FR/EN, fluidité sur appareil; revue privée humaine indépendante associée au hash exact et manifeste source, droit d'usage attesté antérieurement sans approbation publique. Ne jamais activer avant toutes preuves requises; pas de faux reviewer, ni publication médias privés.

## Campagnes simultanées
Candidat applicatif da669d217976212008d7de7aaa6b9f449b2cd0f2, deployment dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR, https://jobly-c0651-b653hvn5s-portfolio-5555.vercel.app, preview/null, BUILDING au relevé. Ancienne preview 5846a89c préservée. CI 24b4bceca7f73f3db335e238eedd42a3eb0fdc45 : hosted https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48570324741 (B2 149236277433 objectif 79/79; B3 149236277241 53/53; B4 149236276810 42/42; APK 149236276407), quatre jobs in_progress. B2/3/4 total attendu 174 assertions; non encore validé. CI 48570325111 4 jobs en cours, B1 48570324860 pending, Identity 48570324814, Security 48570324785, Afrique 48570325099 en cours; reconstruction privée 48569997015 indépendante en cours. Campagnes intermédiaires annulées par concurrence ne valent pas échec métier ou réussite. OIDC inchangé, gates avant fixtures, cleanup requis. Aucun nouveau fournisseur payant, aucune promotion PROD ni changement de données PROD. La prochaine vérification doit lire logs des trois recettes, du build, de l'APK et de reconstruction; critères externes/humains distincts, pas de vert anticipé. [skip ci]

---

# 10/12/2026 — B2/B3/B4 hébergés 168/168 : défauts Gmail et Ultra clos sur le périmètre testé

Candidat applicatif 5846a89c38eb79c5b3c94b64a4855ea74db83f0f, Vercel dpl_7Af1xcBLkHALcjQbHgJCAYrXbMr5, URL https://jobly-c0651-elqt2pnpp-portfolio-5555.vercel.app, target preview/null, READY confirmé. Configuration e2e/recette, révision de qualification CI ceafdc5fc218eb4665fd9797172e26f9043b3fbe. Ce relevé remplace les états en cours du précédent checkpoint, sans supprimer l'historique.

## Preuves hébergées définitives du lot
Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48567260843 SUCCESS : 3 jobs exécutés sur 3 SUCCESS, Android skipped intentionnel et exclu du dénominateur. Total 168/168 assertions, 0 échec, trois cleanupVerified=true.
- B2 job 149225333657 : 73/73 PASS à 14:27:32 UTC. Photo UI consentement et reload PASS, notification propriétaire visible et isolée PASS. Gmail POST /api/recruiter/gmail/import : anonyme HTTP 401 à 14:27:18 UTC, Talent HTTP 403, Partenaire HTTP 403 à 14:27:19 UTC, trois messages métier exacts vérifiés. Défaut DOMMatrix lors du chargement statique pdf-parse fermé pour les refus d'accès; le parseur est chargé dynamiquement après autorisation et validation PDF. Ne pas assimiler ceci à un import PDF réel positif par recruteur Premium/Pro : aucun compte Gmail réel ni token Google utilisé, import autorisé et compatibilité du parseur au moment de son exécution restent à qualifier avec fixture/connexion autorisée. Aucun mail émis.
- B3 job 149225334567 : 53/53 PASS à 14:26:58 UTC. POST /api/jia/timed-voice anonyme 401, langue non supportée 400, texte trop long 400; six synthèses authentifiées FR EN AR PT ES SW HTTP 200 chacune, profils, WAV, signal et phonèmes validés sur Vercel. Pas de simulation. Ecoute humaine et appareil physique non qualifiés.
- B4 job 149225334534 : 42/42 PASS à 14:26:39 UTC. UI institution authentifiée limitée au programme propre, isolation et révocation, nettoyage.
- OIDC préflights exacts 401 JSON avant fixtures aux tentatives 8 (B2), 10 (B3), 10 (B4). Aucune désactivation protection. Régressions photo, institution, notification in-app et voix requalifiées sur ce nouveau candidat.

## CI et Ultra
Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48567260716 4/4 SUCCESS : Typecheck & production build 149225520762; migrations Admin360 149225519995 et JIA conversation 149225520837; Ultra full decode 149225521039. Seconde preuve Ultra : FFmpeg/FFprobe 6.1.1-3ubuntu5, technicalPass=true, errors=[], 20/20 vidéos, 2500 images intégralement décodées, 220 images de revue temporaires, manifest SHA256 f76f7b32249e583df10718858691cc015a21083334b2160465401e92b9031b61. Pas de publication média, visualReview=pending. Première preuve 48567090113 job 149224735998 identique et SUCCESS, build de cette première campagne annulé puis remplacé par 4/4 ci-dessus. Reconstruction historique 65/65 distincte, asset final/releaseReady non qualifié.
Identity V2 48567260768, Security Core 48567260818, Afrique 48567260920 : chacun 1/1 SUCCESS. B1 de cette révision CI 48567260904 encore pending, aucun job retourné au dernier relevé : ne pas lui attribuer un 19/19 anticipé. Dernière B1 terminée 48563439617 19/19 sur révision précédente. B234 laboratoire précédent f2acf7c5 48563329692 13/13, runtime 157/157 et cleanups; voix dédiée 7/7. Sur nouvelle CI ceafdc5f hors B1, 10/10 jobs exécutés verts (3 hosted +4 build +3 singletons), Android skipped. Ne pas additionner des révisions distinctes pour fabriquer un score global de complétude.

## Registre de reprise
| Chantier | Statut et critère restant |
|---|---|
| F01 photos/institution | VERT hébergé 5846a89c |
| F02 notifications in-app | VERT hébergé 5846a89c |
| F02 OTP | VERT génération/vérification native 8 chiffres et refus rejeu laboratoire/recette; JAUNE activation flag et réception externe autorisée |
| F03 voix | VERT API réelle six langues hébergée; écoute humaine et appareil physique non attestés |
| F03 Android | VERT build debug précédent; JAUNE appareil physique, release et accès preview sur téléphone; APK précédent ne cible pas ce nouveau candidat |
| F03 Ultra | VERT décodage/qualification technique; JAUNE asset final, revue humaine esthétique/physique, releaseReady=false |
| Gmail | VERT contrôle d'accès 401/403/403; import positif PDF recruteur autorisé distinct NON QUALIFIÉ |
| B1 dernière CI | EN ATTENTE; dernière preuve antérieure 19/19 |
| F03-NATIVE | NON ENGAGÉ migration métier intégrale |
| F04 production | NON ENGAGÉ promotion et smoke/rollback |
Priorité de reprise : vérifier B1 puis qualifier les réserves externes/positives et validations humaines/physiques restantes sans refaire les corrections fermées. Aucune régression nouvelle observée dans les jobs terminés de cette passe. Pas de modification de code, relance, configuration, DB, production ou fournisseur payant durant ce contrôle. Checkpoint [skip ci].

---

# 10/12/2026 — Double priorité Ultra/Gmail : Ultra technique VERT, Gmail corrigé et requalification hébergée lancée

Acquis consolidés : B1 48563439617 désormais 19/19 SUCCESS; B234 48563329692 13/13, runtime 157/157 (68+49+40, trois cleanups), Identity/Security/Afrique verts sur révisions documentées. Voix hébergée sur f2acf7c5 READY : 48563438935 B3 53/53 PASS, six POST authentifiés FR EN AR PT ES SW 200, anonyme 401, langue/taille invalides 400, cleanupVerified=true. Aucun fournisseur payant supplémentaire. Ces preuves restent attachées à leur SHA; nouvelle preview en requalification.

## 1. Ultra — point rouge FFmpeg fermé

Cause antérieure confirmée Ubuntu 26.04 : apt « Unable to locate package ffmpeg ». Correction 5846a89c38eb79c5b3c94b64a4855ea74db83f0f dans .github/workflows/ci.yml : runner ubuntu-24.04 explicitement, présence des deux outils, installation conditionnelle via dépôts signés et versions affichées. Aucune assertion de décodage changée. Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48567090113 job 149224735998 SUCCESS. FFmpeg/FFprobe 6.1.1-3ubuntu5; technicalPass=true, errors=[], 20/20 vidéos référencées, 2 500 images entièrement décodées, 220 images de revue temporaires extraites puis supprimées par script finally, aucun média en artefact. Manifest SHA256 f76f7b32249e583df10718858691cc015a21083334b2160465401e92b9031b61. visualReview=pending : ce résultat ferme le défaut CI de décodage, pas l'approbation esthétique ni la publication finale Ultra. Anciennes preuves reconstruction 65/65 conservées; releaseReady=false tant que critères asset, consentements et revue humaine non satisfaits.

## 2. Gmail — cause racine établie et correction ciblée

Vercel runtime logs sur ancienne preview dpl_GLDENozdhaqHHdSy5hHjCaS57xTs, 13:30:44 UTC : POST /api/recruiter/gmail/import, ReferenceError: DOMMatrix is not defined avant traitement du handler. Cause du défaut B2 70/71 : chargement statique de pdf-parse, pas preuve d'accès Gmail indu. e8761ec99b5c781f35eb7fe92b3072a663dbc51a : retrait de l'import statique PDFParse, import dynamique seulement après getGmailAccessToken (auth, rôle, entitlement), lecture autorisée et validation de signature/taille PDF; message générique 500 sans détails internes, erreurs typées 401/403 inchangées. Ne pas confondre correction du refus d'accès avec preuve d'import PDF par recruteur autorisé : ce dernier reste à tester séparément avec fixture synthétique et connexion Gmail explicitement autorisée; aucun accès à une boîte réelle ni émission de mail dans cette passe.

## 3. Nouvelle recette et preuves attendues

Candidat applicatif 5846a89c38eb79c5b3c94b64a4855ea74db83f0f, deployment dpl_7Af1xcBLkHALcjQbHgJCAYrXbMr5, URL https://jobly-c0651-elqt2pnpp-portfolio-5555.vercel.app, configuration e2e/recette, target preview, état BUILDING au relevé. c7fb4134/9280b026/ceafdc5f : retargetage exact, OIDC court préflight, trois contrôles Gmail import (anonyme 401 exact, Talent 403 exact, Partenaire 403 exact), aucune utilisation de jeton Google ou connexion boîte réelle; B2 attendu 73 assertions (71+2), B3 53, B4 42, cleanup vérifié chacun. Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48567260843 ; états [{"name":"B2 — hosted API and authenticated browser","id":149225333657,"status":"in_progress","conclusion":null,"gate":null},{"name":"B4 — hosted API and authenticated browser","id":149225334534,"status":"in_progress","conclusion":null,"gate":null},{"name":"B3 — hosted API and authenticated browser","id":149225334567,"status":"in_progress","conclusion":null,"gate":null},{"name":"Android — signed debug APK targeted at exact E2E preview","id":149225336621,"status":"completed","conclusion":"skipped","gate":null}]. Android skipped volontaire. CI de remplacement 48567260716, B1 48567260904, Identity 48567260768, Security 48567260818, Afrique 48567260920; pas de réussite anticipée. Première CI 48567090113 Ultra déjà SUCCESS, autres résultats à vérifier. Les révisions de retargetage sont CI seulement. Aucun déploiement production, aucun nouvel abonnement ni service payant engagé.

## 4. Registre

F01 Photos/Institution et notifications in-app VERTES hébergées sur ancien candidat, requalification sur nouveau. F02 OTP natif 8 chiffres VERT, activation et livraison externe JAUNES. F03 Android APK compilé VERT, physique/release JAUNES. F03 voix API hébergée VERT six langues sur f2acf7c5, requalification B3 sur nouveau candidat; écoute humaine/physique distinctes. F03 Ultra FFmpeg/décodage VERT, esthétique/asset final JAUNES. Gmail défaut identifié, correction commitée, statut JAUNE en recette; ne pas déclarer fermé avant 401/403 réellement observés. F03-NATIVE et F04 non engagés. Prochaine reprise : vérifier les trois recettes et build, puis isoler réserves réelles restantes. Historique intégral conservé. [skip ci]

---

# 10/12/2026 — F03 voix hébergée VERTE : qualification réelle six langues et nouveau résiduel CI Ultra

Révision applicative f2acf7c5edff71d30a59386396ea2affc018ac3f, deployment dpl_R7BcEMSdiZnjBR9tvF85eBZbYLcf, https://jobly-c0651-29jbimx0q-portfolio-5555.vercel.app, target preview/null, READY vérifié. Correction TS2769 par NODE_ENV explicite validée; build/typecheck job 149211838327 SUCCESS (run 48563439205 sur retarget CI 21eb53ed). Moteur vocal dédié 48563329601 SUCCESS 7/7. B234 48563329692 13/13 SUCCESS sur f2acf7c5; runtime B2 149211262295 68/68 (OTP natif numérique huit chiffres), B3 149211262039 49/49, B4 149211262198 40/40, soit 157/157 et trois cleanupVerified=true.

## Clôture technique voix hébergée

Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48563438935, job 149211652612 SUCCESS, 53/53 PASS, zéro FAIL, cleanupVerified=true (14:07:52 UTC). Préflight OIDC : dix réponses transitoires 302 sans suivi, tentative 11 à 14:07:04 UTC 401 JSON exact, authentification plateforme réussie avant fixtures. POST /api/jia/timed-voice : anonyme 401 PASS, langue non prise en charge 400 PASS, texte trop long 400 PASS, six requêtes authentifiées FR EN AR PT ES SW HTTP 200 chacune, WAV réel, profil, signal et phonèmes validés. Les cinq échecs vocaux hébergés précédents sont levés; quatre langues supplémentaires qualifiées. Aucun fournisseur externe payant, pas de simulation de réponse vocale. F03 Voix : VERT pour moteur et API hébergée sur candidat exact; écoute humaine et téléphone physique restent des critères distincts non exécutés. Android job skipped intentionnel.

## Campagnes transversales et résiduel

Build 48563439205 3/4 SUCCESS, seul job JIA Ultra — full video decode (no media artifacts) 149211838442 FAILURE. Cause directe attestée : runner Ubuntu 26.04 (resolute), étape command -v ffmpeg && command -v ffprobe || (sudo apt-get update && sudo apt-get install -y ffmpeg), apt ne trouve pas ffmpeg (E: Unable to locate package ffmpeg, exit 100 à 14:05:17 UTC). Aucun décodage exécuté par ce job; aucune régression vidéo/3D démontrée. Prochaine correction proposée : cibler un runner Ubuntu LTS explicite avec ffmpeg/ffprobe vérifiables (p.ex. ubuntu-24.04) et réexécuter les assertions de décodage sans les réduire ni publier les médias privés. Vérifier disponibilité et provenance des dépendances. Résultat antérieur 65/65 de reconstruction reste distinct; approbation humaine et asset Ultra final non attestés.
B1 48563439617 18/19 SUCCESS, 0 FAIL, autres états [{"id":149217570950,"name":"B1 — matrice intégrée rôles, états, frontières et écrans","status":"in_progress","conclusion":null}]. Identity 48563438871, Security 48563438851, Afrique 48563439022 : 1/1 SUCCESS chacun. Les preuves sont sur révisions identifiées, pas un score global métier.

## Registre de reprise

F01 photos/institution et notifications internes : VERT hébergé sur 27b2fc0f, à requalifier sur nouveau candidat si nécessaire; B2 hébergé précédent 70/71, réserve Gmail « talent denied Gmail token use » non résolue (B2 laboratoire actuel 68/68 ne suffit pas à prouver Gmail hébergé). F02 OTP génération/vérification vert laboratoire, réception externe et activation preview jaunes. F03 Android APK preview précédent vert build, physique et release jaunes. F03 Voix API hébergée VERT 53/53 B3, écoute/physique distincts. F03 Ultra nouvelle réserve CI installation ffmpeg ROUGE, ancienne structure verte, revue/asset final jaunes. F03-NATIVE non engagé, F04 non engagé. Priorité suivante : correction du runner Ultra puis diagnostic Gmail hébergé; pas de refonte des périmètres déjà prouvés. Aucun changement code, relance ou promotion PROD durant ce contrôle. [skip ci]

---

# 10/12/2026 — F03 voix : correction TS2769, relance globale et preview dédiée

Mandat : correction unique du typage ProcessEnv après construction eSpeak NG réussie sur Vercel. Commit applicatif f2acf7c5edff71d30a59386396ea2affc018ac3f : lib/jia/serverTimedVoice.ts, ajout explicite NODE_ENV:process.env.NODE_ENV??"production" dans l'environnement enfant minimal de spawn. PATH, LANG et chemin de données linguistiques conservés; aucune propagation ...process.env, aucun cast contournant le contrôle des types, aucun secret serveur transmis. Auth, validation du corps, quotas, limites de synthèse inchangés. Cause antérieure prouvée TS2769 et erreur secondaire never; ne pas déclarer le build intégral vert avant preuve.

Candidat Vercel exact f2acf7c5, dpl_R7BcEMSdiZnjBR9tvF85eBZbYLcf, target Preview/null sur configuration e2e/recette sans réécrire la branche, URL https://jobly-c0651-29jbimx0q-portfolio-5555.vercel.app. État au relevé : BUILDING. Ancienne preview fonctionnelle 27b2fc0f préservée. Preuve antérieure de bundle cible 18 922 763 octets et 7/7 tests sur Vercel reste historique e332d341; ne pas la confondre avec disponibilité endpoint du nouveau candidat.

Recette hébergée retargetée : 71d311ad (hosted-access), 083ce59d (runner), 21eb53ed (workflow). Préflight 36 essais bornés espacés de 10 s, tolère redirections/404 transitoires de construction sans les suivre, refuse 401/403 non applicatif, exige 401 JSON exact « Session requise. » avant fixture. OIDC court et cloisonnement origines conservés. B3 seul sur push, APK volontairement ignoré. Nouveau run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48563438935 job 149211652612 en cours au relevé; objectif 53/53 dont six voix réelles, nettoyage attesté. Aucun PASS hébergé anticipé.

## Requalification
- Voix dédiée 48563329601 / 149211260288 SUCCESS sur f2acf7c5.
- B234 48563329692 : 10/13 SUCCESS, 0 FAIL; états restants [{"name":"B3 — applicative E2E API et Chromium","id":149211262039,"status":"in_progress","conclusion":null},{"name":"B4 — applicative E2E API et Chromium","id":149211262198,"status":"in_progress","conclusion":null},{"name":"B2 — applicative E2E API et Chromium","id":149211262295,"status":"in_progress","conclusion":null}]. Les trois jobs techniques auparavant rouges ont réussi au relevé initial (10/13), signe de levée du verrou typecheck dans leur périmètre.
- Build initial 48563329880 annulé par nouvelle campagne, pas un échec métier ni un succès. Build de remplacement 48563439205 (4 jobs), B1 48563439617, Identity 48563438871, Security 48563438851 en attente/en cours au relevé; Afrique 48563439022 SUCCESS. Les commits de retargetage sont CI uniquement, le code applicatif candidat reste f2acf7c5.
- Registre : F03 voix moteur local VERT, build complet et endpoint hébergé en requalification. F01 photos/institution et notification in-app verts sur ancien candidat 27b2fc0f; Gmail 1 défaut distinct B2 à traiter; OTP livraison/activation, Android physique, Ultra esthétique, migration native et F04 restent ouverts. Aucun déploiement PROD, aucun nouveau fournisseur payant ni modification DB. Checkpoint [skip ci].

---

# 10/12/2026 — Contrôle des résultats F03 voix : bundle Vercel construit, compilation TypeScript bloquée

Candidat exact e332d3413caeab7f969a30015fe51a2d7d7d64d7, deployment dpl_AYdjDWbJvkwpJFdmAQuDLQLgxdz4, target preview, état ERROR. Preuve Vercel : HOSTED_VOICE_BUNDLE_OK revision=4870adfa25b1a32b4361592f1be8a40337c58d6c bytes=18922763; les 7 tests du moteur réel (FR/EN/AR/PT/ES/SW, WAV, phonèmes et expressions) PASS sur image Amazon Linux cible; compilation Next.js optimisée réussie, puis échec du contrôle des types. Ceci prouve construction et tests du bundle sur l'infrastructure Vercel, pas disponibilité d'une fonction déployée. Laboratoire dédié 48561084033 7/7 toujours vert. Le premier défaut CMake et le masquage resolvePath sont corrigés.

Cause racine du nouveau blocage démontrée dans logs Vercel et GitHub : lib/jia/serverTimedVoice.ts:15:84, TS2769, « Property 'NODE_ENV' is missing ... but required in type 'ProcessEnv' ». L'objet env minimal du processus enfant introduit pour éviter la transmission des secrets ne satisfait pas le type ProcessEnv étendu par Next. Erreurs secondaires child.kill/on/stdin/stdout/stderr type never et code implicit any résultent de la surcharge spawn non résolue. Correctif recommandé : ajouter explicitement NODE_ENV: process.env.NODE_ENV ?? "production" à l'environnement enfant minimal, conserver PATH/LANG/chemin data et ne jamais réintroduire ...process.env ni cast masquant le défaut. Exécuter typecheck, build, tests vocaux, puis redéployer un SHA exact et requalifier B3 hébergé.

Résultats terminés : B234 48561084643 7/13 (6 échecs technique/runtime B2/B3/B4, journaux des six jobs confirmant même erreur TS); B1 48561182081 17/19 (LOT-01 et matrice intégrée même compilation); Typecheck/build 48561182265 3/4; Identity V2 48561181884 0/1 même compilation; Afrique 48561182000 et Security 48561182039 1/1 chacune. B3 hébergé 48561181855 job 149203645531 : préflight 302, kind other, exactApplicationGate=false, redirect=true, recette SKIPPED, aucun fixture créé par ce job. Preview ERROR au relevé. Le 302 seul ne prouve pas une régression OIDC; ancienne preview avait 3/3 gate OIDC verts. Android skipped volontaire. Les résultats de ces campagnes concernent des SHA distincts (code e332d341 et CI 3d60721e), ne pas les additionner aux anciens résultats verts ni les assimiler à une régression métier exécutée.

Registre : bundle voix sur build Vercel VERT 7/7; build application ROUGE sur nouveau candidat; voix endpoint hébergé NON QUALIFIÉE; ancien candidat 27b2fc0f conserve preuves photos et institution authentifiées, notifications internes, B4 42/42 et B2 70/71 (Gmail distinct à traiter), OIDC 3/3, 39/39 ancienne CI. Livraison externe OTP/activation, Android physique, approbation Ultra et migration native intégrale non closes. Aucun nouveau changement applicatif, aucune relance ni promotion PROD pendant ce contrôle documentaire. Priorité unique de reprise : corriger typage env sans affaiblir isolation, vérifier CI, redéployer preview et lancer recette réelle six langues. [skip ci]

---

# 10/12/2026 — F03 voix hébergée : intégration du moteur au build Vercel et requalification

Mandat exclusif priorité vocale J'IA hébergée. État des preuves antérieures sur preview 27b2fc0f : B4 42/42 PASS (institution UI authentifiée et isolation), B2 job 149187734314 70/71 PASS, cleanupVerified=true, photo UI consent/reload PASS, notification UI visible et isolée PASS; unique échec « talent denied Gmail token use », HTTP réel non journalisé, à diagnostiquer séparément (ne pas supposer accès indu). F01 Photos et Institution désormais VERTES sur périmètre hébergé testé. F02 notification in-app hébergée verte, livraison externe et activation jaune. B3 44/49, cinq échecs vocaux, cleanup=true. OIDC 3/3 vert, nettoyage précédent 5 identités + 2 institutions vérifié. Android APK preview vert compilation, physique jaune. Ultra structure verte, revue finale jaune.

## Construction et corrections
- Analyse : route timed-voice répondait 503 si JIA_TIMED_VOICE_BINARY absent avant même contrôle auth/validation. Inventaire cible absent; statut HTTP précis précédent non journalisé. Réutilisation eSpeak NG, pas de nouveau prestataire ni envoi de texte à une API tierce. Docs Vercel build-image Amazon Linux 2023 et Next outputFileTracingIncludes. Source upstream 1.52.0 figée SHA 4870adfa25b1a32b4361592f1be8a40337c58d6c (tag vérifié). Pas d'exécutable téléchargé arbitrairement au runtime.
- f7600707 : build-hosted.sh compile bibliothèque statique et helper existant dans image cible, désactive audio matériel/MBROLA/sonic optionnel, données linguistiques compilées, licence et référence source conservées, ldd, sept tests réels sur les six profils avant installation du bundle privé runtime/jia-voice. Pas de données utilisateur en build.
- 396463c8 : chemin data parent explicite. b717621a : résolution binaire absolu et exécutable, fallback bundle local. bae0cac7 : auth, origine, JSON, corps borné et langue contrôlés AVANT vérification disponibilité moteur, 503 fail closed si absent. d4e8f4e2 : traçage de fichiers limité à route /api/jia/timed-voice; c616a8ff : buildCommand Vercel; eb3f33d8 : bundle généré ignoré Git. 81916d74 : environnement enfant limité à PATH, LANG et chemin des données; aucun secret serveur transmis au processus vocal.
- Première preview dpl_2z2mo83weovgQPy9BeLjMY8RAH87 SHA 81916d74 : ERROR. Logs Vercel : CMake installé, source exacte récupérée, erreur ligne 36 « Expected a newline, got identifier ... add_executable ». Campagne locale 48560760338 3/7, quatre échecs dus au masquage de resolve (node:path) par callback Promise, valeur retournée non conforme. 4f2a9243 ajoute newline avant cible CMake; e332d341 alias resolvePath corrige conflit. Ne pas masquer les échecs initiaux.
- Nouvelle preuve locale : 48561084033, job 149203290031 SUCCESS sur e332d341. Candidat exact hébergé dpl_AYdjDWbJvkwpJFdmAQuDLQLgxdz4, URL https://jobly-c0651-h0mv2t9y3-portfolio-5555.vercel.app, target preview, configuration e2e/recette, BUILDING au relevé. Ancienne preview 27b2fc0f conservée; aucune promotion ni modification PROD.
- 08eddcd8/4406bf80/5120489e puis ff56a408/dbe1fcd5/3d60721e : recette ciblée B3 sur nouveau candidat e332d341, OIDC existant, renouvellement, préflight exact avant fixtures, journal HTTP sûr (route/méthode/auth booléenne/status) pour voix et futur Gmail; tests WAV/phonèmes/amplitude/profil pour FR EN AR PT ES SW (quatre nouveaux contrôles), limites et cache. Push déclenche B3 seul, manual dispatch B2/B3/B4 et APK. Nouvelle campagne 48561181855, job 149203645531 en cours, Android skipped volontaire. Précédente campagne 48560933582 visait preview ERROR, résultat non retenu comme qualification du nouveau candidat. Autres workflows automatiques en cours; cancellations de build/B1 ne valent pas succès.

## Registre de reprise
F03 voix : moteur local réqualifié VERT; bundle cible et endpoint six langues encore en qualification. Attendre preuve build HOSTED_VOICE_BUNDLE_OK, READY exact et B3 53/53 attendus, cleanup=true. Si nouveau build échoue, lire logs précis, corriger sans réduire assertions. Écoute humaine/téléphone non couverts. F01 photos/institution et notifications internes hébergées vertes sur candidat antérieur; B2 Gmail 1 échec distinct à traiter avec diagnostic HTTP/auth et non contournement. F02 livraison externe/activation, F03 Android physique et Ultra review, migration native intégrale et F04 restent ouverts. Aucun fournisseur payant activé, aucune promotion PROD, aucune modification DB intentionnelle dans cette passe. Checkpoint [skip ci].

---

# 10/12/2026 — Verrou GitHub→Vercel levé, institution hébergée verte, correction runner et reprise

Preuve définitive : run 48556122702 (d3dacc9d), trois préflights OIDC SUCCESS dès tentative 1, 401 JSON exact de l'application, aucun redirect, credentialAvailable=true, legacySecretPresent=false. L'autorisation Trusted Sources est donc effective pour ces workloads Preview, même si le champ n'était pas renvoyé par get_project. Le secret historique absent est confirmé; accès sécurisé sans secret permanent ni ouverture PROD. Trois jobs ont réellement dépassé le gate puis échoué à cause de la même exception Chromium TargetClosedError2 « route.fetch: Request context disposed » lors de requêtes d'assets encore actives. Aucun rapport final ni cleanup certifié pour cette tentative; ne pas compter ces jobs comme verts.

## Correction et qualification supplémentaire

Commit ed05b0ecc018a5e777d0115e70e253638ef09a93 : gestion de fin de vie des contextes Playwright, unrouteAll({behavior:"wait"}) avant fermeture, drainage et interception des erreurs tardives, rejet des requêtes pendant fermeture, signalement des erreurs actives, journal progressif HOSTED_CHECK et identifiant de fixture non sensible. Aucun code métier modifié. Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48556690031 :
- B4 149187734852 SUCCESS, 42/42 PASS, cleanupVerified=true, contrôle positif institution UI authentifiée scoped to own program PASS sur deux viewports; appartenance, isolation et révocation réelles via preview. Réserve F01 Institution désormais VERTE pour ce périmètre hébergé.
- B3 149187734801 FAILURE, 44/49 PASS, cleanupVerified=true. Cinq échecs : timed voice requires authentication, rejects unsupported language, rejects oversized text, authenticated native timed voice fr et en. Les logs redacted ne donnent pas le statut HTTP réel. Hypothèse forte : binaire absent du dernier inventaire Vercel et route retourne 503 avant auth/validation si env absent; à confirmer via diagnostic de statut sans données sensibles. Autres assertions B3 vertes; défaut vocal cible distinct du verrou OIDC.
- États au relevé : [{"name":"B2 — hosted API and authenticated browser","id":149187734314,"status":"in_progress","conclusion":null},{"name":"B3 — hosted API and authenticated browser","id":149187734801,"status":"completed","conclusion":"failure"},{"name":"B4 — hosted API and authenticated browser","id":149187734852,"status":"completed","conclusion":"success"},{"name":"Android — signed debug APK targeted at exact E2E preview","id":149187737506,"status":"completed","conclusion":"skipped"}].
Recovery logs : 2026-12-10T13:30:32.1472665Z ABORTED_HOSTED_FIXTURES_CLEANUP_OK {"identities":5,"institutions":2,"verified":true}

## Récupération des fixtures interrompues

Lecture seule JOBLY-E2E a confirmé exactement cinq comptes synthétiques créés dans la fenêtre du run interrompu (B2 2, B3 2, B4 1), trois marqueurs UUID e2e_ci_run et deux institutions DRAFT B4. Aucun accès PROD. 066221e0 : script e2e/hosted-aborted-cleanup.mjs, liste figée des identités exactes vérifiées par app_metadata, email synthétique et correspondance User, programmes DRAFT et appartenance exactes; nettoyage scoped notifications, profils, stockage privé par UUID, conversations, institutions et identités Auth, postcontrôle. 9581d828 : workflow dédié jobly-hosted-recovery.yml, run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48556897942, job 149188478337, état [{"id":149188478337,"status":"completed","conclusion":"success"}]. Ne pas déclarer les anciennes fixtures nettoyées avant preuve; ne pas supprimer des comptes hors liste. Les nouvelles recettes utilisent des marqueurs distincts. Les comptes concernés sont exclusivement synthétiques, aucun changement de configuration/production.

## Nouveau registre

GitHub→Vercel : VERT 3/3. Runner Chromium : correction intégrée, B4 et B3 rapportés avec cleanup=true, B2 selon état ci-dessus. F01 Institution VERT hébergé sur candidat exact; F01 Photos selon résultat B2; F02 OTP natif/notifications internes verts en laboratoire, réception externe et activation restent non prouvées; F03 voix ROUGE hébergé 5 contrôles spécifiques, moteur E2E reste vert; F03 Android APK preview vert, physique jaune; F03 Ultra structure verte, asset/revue jaune. F04 non engagé. Aucun nouveau fournisseur payant, aucune modification code métier, aucune promotion. Prochaine reprise : vérifier B2 et récupération, puis isoler le diagnostic/provisionnement moteur vocal hébergé; ne pas rouvrir la liaison OIDC déjà prouvée. Checkpoint [skip ci].

---

# 10/12/2026 — Relance ciblée du verrou GitHub → Vercel par identité OIDC

Mandat : lever le préflight rouge commun B2/B3/B4 hébergés, préserver la protection Vercel et les preuves déjà vertes, puis relancer seulement les recettes concernées dans la campagne dédiée. Candidat applicatif inchangé SHA 27b2fc0f168bdf33dabdad14d0b73958552bb54b, preview dpl_GLDENozdhaqHHdSy5hHjCaS57xTs, https://jobly-c0651-nthus33kw-portfolio-5555.vercel.app. Nouveau contrôle via accès Vercel authentifié plateforme : /api/auth/profile-photo renvoie 401 JSON {"message":"Session requise."}, private/no-store. Le précédent échec CI « exact hosted application gate not reached » est établi; la cause HTTP exacte n'était pas journalisée.

## Correction de liaison et cloisonnement

Lecture du projet Vercel JOBLY prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ : SSO actif (all_except_custom_domains), passwordProtection présente, aucun Trusted Sources renvoyé par get_project, aucun bypass projet renvoyé. Documentation officielle https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/trusted-sources : règle OIDC d'identité de workload recommandée, disponible sur tous plans. Sous mandat explicite de rétablir la liaison, requête update_project envoyée avec règle Trusted Sources, issuer https://token.actions.githubusercontent.com, aud https://vercel.com/portfolio-5555/jobly-hosted-e2e, repository kenzimayaka-glitch/Jobly, repository_id 1362240027, ref refs/heads/fix/jobly-b1-freshness-20261201, workflow_ref exact .github/workflows/jobly-final-hosted.yml sur cette branche, event_name push/workflow_dispatch, destination preview exclusivement. Aucun accès production supplémentaire, aucun accès public, pas de secret statique généré. Réponse d'update sans erreur apparente, mais ni réponse d'update ni relecture get_project ne contiennent trustedSources : persistance NON attestée; vérifier résultat effectif du préflight et, si nécessaire, dashboard Trusted Sources, ne pas déclarer la règle active sur le seul retour. SSO et présence passwordProtection inchangés en lecture.

- 9e206d51 : e2e/hosted-access.mjs, demande d'identité GitHub à durée courte via endpoint d'émission officiel, audience dédiée, vérification locale des claims attendus/expiration (signature vérifiée par Vercel), masque CI, renouvellement avant expiration, requête sans redirection, préflight exigeant le 401 JSON de l'application, diagnostic limité au booléen de disponibilité, statut HTTP, catégorie MIME, classe d'erreur et nombre d'essais. Aucun contenu sensible dans rapports.
- e8f0035f : final-hosted-runtime.mjs utilise OIDC dynamique pour API et navigateur, seulement sur origine exacte de preview; interception Chromium transmet réponse upstream réelle sans suivre redirection avec credential, autres origines interdites sauf Supabase E2E pour session de test. Session navigateur semée une seule fois (pas de réinjection au reload), vérification exacte du gate et propriétaire E2E avant mutation.
- d3dacc9da86a1c2530fc25bdd10b2548278a4b4b : workflow jobly-final-hosted.yml, permission id-token: write limitée aux trois jobs hosted, lecture dépôt seulement, contrôle syntaxe des deux scripts, préflight avant création de fixture, secret Supabase seulement dans étape recette. Rebuild APK ignoré sur push car preuve existante 16405547157, toujours disponible sur run 48544684043. Pas de désactivation protection, pas de promotion, aucun nouveau service payant.

## Relance et preuve

Run [48556122702](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48556122702) sur d3dacc9d, trois jobs ciblés B2 149185705871, B3 149185705497, B4 149185705925. États au relevé : [{"id":149185705497,"name":"B3 — hosted API and authenticated browser","status":"in_progress","conclusion":null,"preflight":"success"},{"id":149185705871,"name":"B2 — hosted API and authenticated browser","status":"in_progress","conclusion":null,"preflight":"success"},{"id":149185705925,"name":"B4 — hosted API and authenticated browser","status":"in_progress","conclusion":null,"preflight":null},{"id":149185708049,"name":"Android — signed debug APK targeted at exact E2E preview","status":"completed","conclusion":"skipped","preflight":null}]. Android skipped intentionnel sur push, pas un échec ni nouveau succès. Campagnes transversales déclenchées automatiquement : build 48556122540, Identity 48556122568, Afrique 48556122615, Security 48556122721, B1 48556122733. Aucun PASS hébergé anticipé.

## Registre de reprise

F01 photos/institution : laboratoire VERT, smoke hébergé antérieur VERT, préflight précédent ROUGE, OIDC en requalification. F02 : défaut OTP 8 chiffres et notifications in-app VERT, préflight en requalification, livraison réelle et activation preview encore JAUNES. F03 Android : APK exact preview VERT, accès physique et release JAUNES. F03 voix : laboratoire VERT, POST hébergé non exécuté à ce stade, moteur cible absent au dernier inventaire. F03 Ultra : structure VERT, revue/asset final JAUNES. F04 non engagé. Priorité : lire HOSTED_ACCESS et HOSTED_PREFLIGHT sur les trois jobs; si 401 JSON exact, vérifier assertions positives et cleanup. Si règle non reconnue, vérifier configuration Trusted Sources dans dashboard (règle limitée ci-dessus), sans élargir le périmètre. Aucun changement applicatif/DB, aucune promotion PROD; seul changement de configuration demandé est la règle OIDC Preview de recette. Checkpoint documentaire [skip ci].

---

# 10/12/2026 — 13h45 Douala — Résultats finaux de la campagne hébergée F01–F03

Ce relevé remplace les états « en cours » du checkpoint hébergé précédent. Qualification CI de la révision applicative 27b2fc0f toujours 39/39 SUCCESS (157/157 assertions runtime B234). Nouvelle révision de recette/CI 8029eff3372d21627708f4ce0436d37a2c302cf4 : cinq campagnes transversales toutes terminées, 26/26 jobs SUCCESS (B1 48544683903 19/19; build 48544684170 4/4; Identity V2 48544683924 1/1; Afrique 48544683964 1/1; Security 48544684031 1/1). Ces résultats ne sont pas additionnés au précédent 39/39 pour un score métier.

## Résultats hébergés exacts

Run https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48544684043 : 1/4 SUCCESS, 3/4 FAILURE, terminé. B2 job 149145568702, B3 job 149145569263, B4 job 149145569099 : syntaxe/dépendances et préparation réussies, échec commun à l'étape « Check actual application gate (no fixtures before protection access) ». Logs 12:23:02–12:23:15 UTC : « BLOCKED: exact hosted application gate not reached », exit 1. L'étape « Execute hosted qualification (E2E only) » a été SKIPPED dans les trois jobs; aucun fixture créé par ces runners, aucune assertion métier positive exécutée, aucun défaut fonctionnel nouveau établi. Le log ne donne ni statut HTTP ni type de réponse effectivement reçus à chaque tentative, ni présence du secret CI. Ne pas présenter l'hypothèse protection Vercel/secret absent ou invalide comme cause racine démontrée. Le candidat était READY et 12/12 contrôles HTTP antérieurs via accès Vercel authentifié plateforme conformes; ce chemin est distinct de celui du runner GitHub.

## Android Preview — nouvel acquis

Job 149145569240 SUCCESS, BUILD SUCCESSFUL en 2m09, vérification apksigner réussie. APK compilé depuis 27b2fc0f avec -PjoblyBaseUrl=https://jobly-c0651-nthus33kw-portfolio-5555.vercel.app, archive contenant app-debug.apk, SHA256SUMS et qualification.txt. Artefact [16405547157](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48544684043/artifacts/16405547157), 23 846 413 octets, digest archive sha256:7d6b637bffad47d49af50431dffffeada269acea35da3f9b620b3691383b2dd4, expire le 17/12/2026 à 12:24:09 UTC. Signature debug seulement, aucun secret de contournement embarqué. Le build cible la preview, mais ne démontre pas l'accès effectif depuis téléphone, l'installation physique, ni la migration native intégrale; physical=NOT_EXECUTED, release=NOT_EXECUTED. La protection Vercel peut encore nécessiter une authentification plateforme dans l'APK.

## Registre de reprise actualisé

| Lot | Acquis | Réserve |
|---|---|---|
| F01 Photos/Institution | VERT laboratoire et 12/12 smoke HTTP antérieurs | ROUGE infrastructure de recette hébergée (B2/B4), parcours positif non exécuté; statut métier JAUNE |
| F02 OTP/notifications | VERT défaut OTP 8 chiffres, in-app, 68/68 B2 laboratoire | ROUGE même préflight, activation désactivée sur preview et livraison externe non prouvée; statut métier JAUNE |
| F03 Android | VERT APK debug exact preview, signature vérifiée, artefact disponible | JAUNE téléphone réel, accès preview, permissions et release |
| F03 voix | VERT moteur laboratoire FR/EN 49/49 B3 et 7/7 dédiés | ROUGE même préflight B3, binaire cible absent du dernier inventaire; POST hébergé non exécuté |
| F03 Ultra | VERT reconstruction 65/65, page assistant 200 antérieure | JAUNE asset final et approbation esthétique/physique, releaseReady=false |
| F03-NATIVE | Socle hybride existant | NON ENGAGÉ migration native des pages métier |
| F04 | Non engagé | Qualification cible et mandat de promotion requis |

Priorité unique de reprise recommandée : diagnostiquer la liaison GitHub runner -> preview avant toute relance métier. Ajouter diagnostic strictement non sensible (présence booléenne du credential d'automatisation, statut HTTP, type MIME, classe d'erreur/timeout, nombre de tentatives; jamais jeton, URL de partage, corps ou cookies). Vérifier le mécanisme d'accès autorisé existant, utiliser credential CI protégé et limité à la recette si disponible, sans désactiver les protections ni exposer un secret; obtenir l'autorisation nécessaire si changement de contrôle d'accès requis. Ensuite relancer uniquement les 3 jobs échoués ou campagne corrigée, vérifier identité du fixture E2E avant mutation et cleanup. Activer les flags uniquement sur preview après vérification des dépendances et autorisation, qualifier livraison sur destinataire de test autorisé, provisionner moteur vocal compatible et revoir Ultra en privé. Aucun changement applicatif, de configuration, de visibilité, de production ni nouveau fournisseur payant engagé lors de ce contrôle. Pas de relance demandée dans cette passe; checkpoint documentaire [skip ci].

---

# 10/12/2026 — BULK FINAL F01–F03 : recette hébergée, candidat exact et nouveau registre

Mandat : qualifier la version hébergée, sans promotion PROD ni faux vert. B1 48541348996 désormais 19/19 SUCCESS sur 27b2fc0f. Six workflows de cette révision = 39/39 jobs SUCCESS; B234 157/157 assertions runtime (68+49+40). Candidat exact déployé par API Vercel sur configuration e2e/recette, sans réécrire la branche (divergente 376/964 commits au compare), target preview/null, ID dpl_GLDENozdhaqHHdSy5hHjCaS57xTs, SHA 27b2fc0f168bdf33dabdad14d0b73958552bb54b, READY, URL https://jobly-c0651-nthus33kw-portfolio-5555.vercel.app. Les paramètres E2E spécifiques existants sont associés à e2e/recette; la recette positive vérifie l'identité exacte du fixture E2E avant toute mutation hébergée. Aucun secret affiché, aucun changement de protection ni de paramètres PROD.

Contrôles HTTP effectués via accès Vercel authentifié plateforme, anonyme applicatif : 7 pages HTTP 200 (/, /talent/profile, /institution/mobility, /notifications, /auth/recovery, /auth/activation, /ai/companion); 5 API JSON avec statut attendu et no-store (/api/auth/profile-photo 401, photo inexistante 404, notifications 401, institution/mobility/dashboard 401, profile 401). GET /api/jia/timed-voice 405 attendu pour méthode non prise en charge, pas une preuve vocale. Activation HTML affiche « Ce parcours n’est pas encore disponible » : gate désactivé sur cette preview, pas de validation du parcours réel. Inventaire Vercel : JIA_TIMED_VOICE_BINARY et flags publics d'activation/récupération non listés; ne pas déclarer moteur ou livraison actifs. Pas d'envoi de test externe effectué, pas de boîte autorisée de réception fournie. Pages 200 ne prouvent pas le rendu authentifié ni la couverture métier. Protection Vercel conservée, accès MCP par lien temporaire non publié.

Nouvelle recette `e2e/final-hosted-runtime.mjs` commit 7f74c2e2 : réutilisation runner réel B234, cible HTTPS immuable, contrôle préflight auth JSON, jetons fixtures synthétiques et identité interne exacte avant mutations, contexte Chromium avec routage limité preview et Supabase E2E, navigateur mobile 390 et desktop 1280, consentement photo via interface et reload/révocation, notification visible au propriétaire et non au tiers, institution DRAFT propre visible et étrangère absente, tests voix FR/EN par endpoint réel sans moteur local simulé, nettoyage exact. Tests locaux antérieurs conservés. Workflow `.github/workflows/jobly-final-hosted.yml` 8029eff3372d21627708f4ce0436d37a2c302cf4 : run 48544684043 (https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48544684043), trois jobs hosted B2/B3/B4 et APK debug configuré pour preview, accès de recette via éventuel secret d'automatisation CI existant (non confirmé; gate échoue si plateforme inaccessible, sans désactiver protection), APK sans secret embarqué, signature et SHA. État au relevé : [{"name":"B2 — hosted API and authenticated browser","id":149145568702,"status":"in_progress","conclusion":null},{"name":"B4 — hosted API and authenticated browser","id":149145569099,"status":"in_progress","conclusion":null},{"name":"Android — signed debug APK targeted at exact E2E preview","id":149145569240,"status":"in_progress","conclusion":null},{"name":"B3 — hosted API and authenticated browser","id":149145569263,"status":"in_progress","conclusion":null}]. Syntaxe des trois runners validée au relevé précédent. Nouveaux workflows transversaux automatiques : 48544684170 build, 48544683903 B1, 48544683924 Identity, 48544683964 Afrique, 48544684031 Security; pas de réussite anticipée. Candidat hébergé reste SHA 27b2fc0f, commits suivants ajoutent seulement recette/CI/documentation.

Registre : F01 smoke hébergé négatif VERT, positif authentifié JAUNE campagne lancée; F02 OTP natif/in-app VERT, activation flag désactivé et livraison externe JAUNE, ne pas confondre generateLink avec livraison; F03 Android build preview en cours, test physique et signature release non exécutés; F03 voix route GET 405 attendue, POST authentifié à vérifier, binaire cible absent de l'inventaire; F03 Ultra page assistant 200, modèle privé reste releaseReady=false et revue visuelle/physique non exécutée; F03-NATIVE distinct non engagé; F04 production non engagée. Seuls les critères objectivement prouvés deviennent verts. Aucun nouveau fournisseur payant activé. Checkpoint [skip ci].

---

# JOBLY — ÉTAT DE RÉFÉRENCE CONSOLIDÉ | 10 décembre 2026

**Point de reprise prioritaire.** Ce bilan prévaut sur les statuts historiques ci-dessous lorsqu'ils portent sur la même preuve. Historique intégral conservé. Périmètre exclusif JOBLY. Branche de travail `fix/jobly-b1-freshness-20261201`. Révision applicative corrective de référence `27b2fc0f168bdf33dabdad14d0b73958552bb54b`; les commits suivants sont des checkpoints documentaires [skip ci]. Ne pas interpréter une preuve de laboratoire comme une certification de production.

## 1. Tableau de bord des campagnes

| Campagne | Résultat constaté | Preuve / périmètre |
|---|---|---|
| B1 | 18/19 jobs SUCCESS, 0 FAIL | [48541348996](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348996), SHA 27b2fc0f |
| B2/B3/B4 | 13/13 jobs SUCCESS | [48541348842](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348842), SHA 27b2fc0f |
| B2 runtime | 68/68 PASS, nettoyage vérifié | [149133995038](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348842/job/149133995038) |
| B3 runtime | 49/49 PASS, nettoyage vérifié | [149133995110](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348842/job/149133995110) |
| B4 runtime | 40/40 PASS, nettoyage vérifié | [149133994564](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348842/job/149133994564) |
| Typecheck et build | 4/4 SUCCESS | [48541348802](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348802), SHA 27b2fc0f |
| Identity V2 | 1/1 SUCCESS | [48541348672](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348672), simulation UI isolée |
| Security Core | 1/1 SUCCESS | [48541348834](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348834) |
| Registre Afrique | 1/1 SUCCESS | [48541348768](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48541348768) |
| B5 | 9/9 SUCCESS | [48517710631](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48517710631), SHA bca3e204, preuve historique distincte |
| Android | 3/3 SUCCESS | [48539643438](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539643438), SHA 74e90c61 |
| Voix réelle | 7/7 PASS | [48539695733](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539695733), SHA b34538b2 |
| Ultra reconstruction | 46 tests Python + 19 runtime, SUCCESS | [48539841014](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539841014), SHA 6f1a4e39 |

Dernière révision corrective : 38/39 jobs SUCCESS, 0 FAIL, 1 autre(s) état(s). B1 restant : B1 — matrice intégrée rôles, états, frontières et écrans (149136784177, in_progress/non conclu). B234 : 157/157 assertions runtime, zéro échec, nettoyage vérifié pour chacun des trois lots. Les preuves Android, B5, voix dédiée et Ultra ne sont pas additionnées aux 39 jobs car révisions/mesures distinctes. Baseline précédente bca3e204 : B1 19/19, B234 13/13, B5 9/9, sept workflows SUCCESS. Toute nouvelle évolution fonctionnelle requiert requalification pertinente sur le candidat exact.

## 2. Backend, données et confidentialité — acquis antérieurs conservés

- Supabase E2E `ofqqrryamslxoqkklraw`, PROD `mpoyaegtwtmhookdzqdy`. Dernier rapprochement prouvé : 5685 éléments identiques, 184 tables, 2164 colonnes, 760 contraintes, 596 index, 404 politiques, 84 RPC, 1416 droits, 54 pays, 15 langues, 8 buckets. JobSource 0 E2E/3 PROD volontaire; données métier non clonées. Huit buckets privés réconciliés, sept objets PROD préservés. Dérogation propriétaire sauvegarde (utilisateurs de test) distincte d'une preuve de backup.
- Photos V3 : consentement explicite, stockage privé, normalisation JPEG/PNG/WebP et Hero PNG, lecture propriétaire signée 60 s, proxy public conditionné au consentement courant, retrait immédiat, remplacement réinitialisant la visibilité, héritage non normalisé privé; contrôle des accès et nettoyage de fixtures prouvés. Aucun effacement de copie déjà téléchargée promis. B5 média/propriété Gmail 11/11 sur job 149053065719.
- F01 `8c53ae12` : B2 64/64, B4 40/40 (run 48538198667); notification propriétaire, isolation de comptes, lecture idempotente, photo privée refusée à tiers, institution VIEWER refusée, administrateur limité à sa propre institution/programme DRAFT et révocation immédiate. Réaffirmé par B234 actuel sur périmètre testé. UI authentifiée hébergée positive non prouvée.

## 3. F02 — défaut OTP définitivement corrigé en laboratoire

Historique : 67/68 sur deux runs (48538961207 et 48539550521), erreur « Native six-digit proof unavailable ». Cause racine confirmée par log 12:04:46 UTC du job 149133995038 : présence=true, longueur=8, numérique=true. Ancien contrat six chiffres incompatible avec OTP fournisseur huit chiffres. Correction sans réduction de sécurité :
- `45d5f021` : politique commune email OTP 6–10 chiffres ASCII, chaîne uniquement, zéros initiaux conservés. Code temporaire de première activation interne strictement six chiffres inchangé.
- `45a908d7`, `b257ca1b`, `5dbce4c9` : récupération mot de passe/identifiant et confirmation contact, UI et serveur alignés; `a0ea52f0`, `72f96409` : inscription sans troncature et libellés FR/EN/AR/PT/ES/SW.
- `c153ba61` : notifications, identifiant UUID strict, réponses private/no-store et nosniff; isolation, inexistence, erreurs malformées et idempotence testées.
- `9346a09f`, `242d28d8` : simulations navigateur FR/EN et limites de format, régression code interne; `27b2fc0f` : preuve native generateLink/verifyOtp, propriétaire, révocation locale, rejeu avec client vierge rejeté, journal non sensible.
- B2 68/68 et Identity V2 SUCCESS : défaut rouge fermé. Expiration/limites de tentative applicatives conservées. Livraison réelle SMTP/SMS/push, réception par boîte autorisée et parcours complet sur hébergement restent jaunes, aucun envoi externe attesté. Ne pas confondre simulation UI et preuve fournisseur native.

## 4. F03 — APK Android, voix et Ultra

### Android
APK debug réellement compilé et vérifié (package com.jobly.android, v0.1.0 code 1, minSDK 24, cible/compile 36, JDK17, Gradle 8.13). `74e90c61` ajoute apksigner, aapt et preuve SHA. Run 48539643438 : confidentialité, cinq tests émulateur Android 15, build, 3/3 SUCCESS.
- [APK debug, artefact 16403034161](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539643438/artifacts/16403034161), 23 845 849 octets archive ZIP, échéance 24/12/2026; [provenance 16403378770](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539643438/artifacts/16403378770).
- Architecture actuelle hybride, pas native métier intégrale. Kotlin, Compose Material3, Navigation3, splash NAXA/JOBLY, navigation adaptative, thème, retour prédictif, haptique, WebView protégée unique, SMS marchand/Keystore/WorkManager. Les écrans métier restent principalement WebView; la compilation ne prouve pas les parcours physiques ni la couverture de toutes les pages.
- Inventaire du build Web 48539840925 : 335 routes dont 217 API et 118 autres dont /_not-found; 117 pages hors 404. 60 routes explicitement raccordées au registre natif (51,28%), 57 non raccordées. 32 onglets déclarés sur huit variantes de profil, 28 racines et 32 enfants distincts. Ce chiffre n'est PAS le pourcentage de rendu natif; aucune couverture Compose métier intégrale attestée. Auth/callback/share externes légitimes à traiter à part. APK par défaut sur hôte historique jobly-c0651.vercel.app, pas d'installation physique, signature release/Play Store, offline métier exhaustif et App Links non attestés.
- F03-NATIVE proposé, non engagé : P01 socle API/session/cache; P02 Talent/offres/candidatures/CV/Career OS; P03 Recruteur/ATS/Partenaire/Institution; P04 Admin/Mobility/Campus/Communautés/Events/notifications/abonnement; P05 J’IA voix et avatar; P06 qualification 117 routes par disposition, rôles, téléphone/tablette, accessibilité, offline, release. Réutiliser 217 API selon besoin, WebView limitée aux sites externes et exceptions techniques motivées. Ne pas supprimer une fonctionnalité pour obtenir 100%.

### Voix J’IA
`11d82bf7` provisionne eSpeak NG en CI B3; `ea68c15b` six contrôles runtime authentifiés FR/EN, PCM non silencieux, phonèmes/durée/profils conformes, cache privé et refus anonyme/langue/taille. Confirmés B3 49/49 sur 27b2fc0f. Six profils techniques FR/EN/AR/PT/ES/SW, 7/7 tests dédiés (ne pas compter la répétition provisionnement+recette deux fois). [Échantillons synthétiques FR/EN](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48539695733/artifacts/16403118609), ZIP 309066 octets, digest sha256:174ac99213d2834b4489be006e1e42b72329f94371feec49d61b4b194edddab5. Écoute humaine, intégration sur hôte cible Vercel et téléphone non attestées. Dernier inventaire hôte : JIA_TIMED_VOICE_BINARY absent, à revérifier; pas de nouvelle infrastructure payante engagée.

### Ultra
`6f1a4e39` renforce garde de release. Reconstruction privée 14 maillages, 38 os, 13 morphes visage et 13 cou; 46+19 tests, structure sans erreur et mouvement visible qualifié. Inventaire des références vérifié. Log final : structuralAndVisibleMotion=PASS, inventory=PASS, releaseReady=false, releaseStatus=blocked, humanReview=NOT_RECORDED, physicalDevice=NOT_RECORDED, privateMediaPublished=false. Runtime asset/hash null, pas de GLB final approuvé/persisté, ne pas activer avant revue esthétique/renderer/physique et provenance/consentements confirmés. Droits attestés par propriétaire dans historique, distincts de l'approbation finale. Vérifier confidentialité du dépôt et références avant toute publication.

## 5. État hébergement et GO LIVE

Dernières preuves historiques Vercel : preview `dpl_EnNuPsvvoe41cZvciy5a3JpKk8iz`, SHA bca3e204 READY, URL https://jobly-c0651-r1vkjtikt-portfolio-5555.vercel.app; quatre contrôles hébergés négatifs (photo 401/404, notifications 401, institution 401, no-store). Pas de preuve positive authentifiée hébergée. Dernière production observée `dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM`, SHA c5fd570a89260111b8b912c5efce3bc435f6df76, non réinspectée pendant cette passe documentaire; ancien client potentiellement incompatible avec contrat photo V3. Aucune promotion effectuée. Requalification preview exacte 27b2fc0f et configuration/flags requises avant F04. Ne pas déclarer GO LIVE intégral sur preuve CI seule.

## 6. Registre décisionnel de reprise

| Lot | Clôture technique | Réserve / critère de sortie |
|---|---|---|
| F01 | VERT laboratoire | JAUNE : navigation hébergée authentifiée positive photo/institution, isolation et persistance sur candidat exact |
| F02 | VERT défaut OTP et notifications in-app | JAUNE : livraison réelle sur destinataires de test autorisés et parcours complet récupération/activation |
| F03 Android | VERT build/émulateur/confidentialité | JAUNE : APK preview isolé, téléphone physique, App Links, fluidité et permissions, signature release |
| F03 voix | VERT moteur et API E2E FR/EN | JAUNE : fournisseur effectivement disponible sur hôte cible, écoute humaine FR/EN et Android |
| F03 Ultra | VERT reconstruction technique | JAUNE : revue privée, asset final hashé, renderer, validation esthétique et physique; release bloquée |
| F03-NATIVE | Socle natif existant | NON ENGAGÉ : conversion et recette de toutes les pages métier admissibles; plan P01–P06 proposé |
| F04 | NON ENGAGÉ | Candidat exact qualifié, gates et autorisation de promotion, smoke post-déploiement et rollback |

Ordre de reprise recommandé : (1) vérifier dernier job B1 si encore actif; (2) F01/F02 hébergé positif et livraison de test autorisée; (3) F03 preuves physiques/hôte/revue privée; (4) arbitrer le périmètre natif intégral et son calendrier par rapport à F04, sans abaisser le niveau d'exigence; (5) promotion sur mandat explicite seulement après critères applicables. Les lots peuvent avancer parallèlement sans partager fixtures ou modifier PROD. Aucune dépense, aucun changement de code/configuration/DB ni publication pendant cette consolidation documentaire. Pas de score global de complétude métier inventé : les ratios sont des mesures de campagnes identifiées.

---

# 10/12/2026 — F02 point rouge levé : preuve native et qualification complète B234

Sur le SHA correctif 27b2fc0f168bdf33dabdad14d0b73958552bb54b, run 48541348842 : 13/13 SUCCESS. B2 runtime 149133995038 : 68/68 PASS, 0 FAIL, cleanupVerified=true. Log horodaté 12:04:46 UTC : JOBLY_NATIVE_RECOVERY_FORMAT {"present":true,"length":8,"numeric":true}. Cause racine définitivement confirmée : OTP natif Supabase JOBLY-E2E à huit chiffres versus ancienne exigence six chiffres. Preuve native liée au propriétaire, vérification réelle, révocation et rejeu rejeté PASS; aucun code divulgué. Code temporaire interne six chiffres préservé. B3 runtime 149133995110 : 49/49 PASS, dont FR/EN authentifiés, cleanupVerified=true. B4 runtime 149133994564 : 40/40 PASS, cleanupVerified=true. Total 157/157 assertions des trois jobs runtime sur même SHA, aucune erreur, trois nettoyages vérifiés. Identity V2 48541348672 1/1 SUCCESS, typecheck/build 48541348802 4/4 SUCCESS, test de séparation OTP fournisseur/code temporaire PASS (test 27), Security 48541348834 1/1 et Afrique 48541348768 1/1 SUCCESS. B1 48541348996 17/19 SUCCESS, 0 échec(s), autres états [{"name":"B1 — matrice intégrée rôles, états, frontières et écrans","status":"in_progress","conclusion":null},{"name":"LOT-01/17 Auth réel et navigateur public","status":"in_progress","conclusion":null}] au relevé. F02 défaut rouge clôturé en laboratoire; livraison e-mail/SMS/push externe et parcours hébergé authentifié restent distincts, non attestés. F03 preuves laboratoire précédentes conservées; téléphone physique, hôte vocal cible, approbation Ultra, migration native intégrale encore ouverts. F01 hébergé positif résiduel; F04 non engagé. Aucun changement code/production, aucun coût ajouté dans ce contrôle. Checkpoint documentaire [skip ci].

---

# 10/12/2026 — Relevé des résultats F03 et suivi F02

Preuves GitHub finales sur révisions dédiées : Android 48539643438 3/3 SUCCESS, job émulateur 149128088570 cinq tests terminés sur Android 15, BUILD SUCCESSFUL; APK debug/signature/provenance déjà attestés sur 74e90c61. Voix 48539695733 1/1 SUCCESS, 7/7 tests réels (répétés par le provisionnement et la recette, ne pas compter deux fois), artefact FR/EN 16403118609. B234 48539550521 sur ea68c15b : 12/13 SUCCESS, B3 job 149129442717 49/49 PASS, six assertions voix dont FR/EN authentifiés et garde anonyme/langue/taille toutes PASS, cleanupVerified=true; B4 149129443140 40/40 PASS, cleanupVerified=true; seul B2 OTP 149129442967 67/68, défaut déjà traité dans 27b2fc0f. Voix authentifiée prouvée sur Next local + Supabase E2E + moteur Linux, pas sur hébergement Vercel cible.

Ultra 48539841014 / 149128768170 SUCCESS, SHA 6f1a4e39, 46 tests Python et 19 runtime, zéro erreur de structure, visibleMotionQualified=true, 14 meshes/38 os/13 morphes visage + 13 cou, inventaire PASS. Résultat de clôture explicite : releaseReady=false, releaseStatus=blocked, humanReview=NOT_RECORDED, physicalDevice=NOT_RECORDED, privateMediaPublished=false. Ne pas confondre reconstruction verte et modèle final approuvé ou activé. Build général 48539840925 4/4 SUCCESS sur 6f1a4e39.

Révision corrective F02 27b2fc0f : 48541348842 10/13 jobs SUCCESS au relevé, B2/B3/B4 runtime 149133995038 / 149133995110 / 149133994564 en cours, aucun échec nouveau constaté à ce stade. Identity V2 48541348672 1/1 SUCCESS; build 48541348802 3/4, dernier job typecheck/build en cours; Security 48541348834 1/1, Afrique 48541348768 1/1 SUCCESS; B1 48541348996 pas encore de jobs retournés. Ne pas déclarer OTP vert avant preuve native et format constaté. F03 technique laboratoire vert, restent hôte cible, téléphone physique, revue privée Ultra et migration intégralement native des écrans métier distincte. F01 UI authentifiée hébergée résiduelle, F04 non engagé. Aucun changement de code, aucun déploiement, aucune dépense ajoutée dans ce relevé. Révisions distinctes, pas une CI unique. Checkpoint [skip ci].

---

# 10/12/2026 — F02 correction exclusive du défaut OTP natif

Mandat limité au point rouge F02. Contre-audit : deux jobs B2 runtime, 149127616393 (run 48538961207) et 149129442967 (run 48539550521), 67 PASS / 1 FAIL chacun, cleanupVerified=true; même assertion "Native six-digit proof unavailable". Les précédents logs ne distinguent pas absence de champ et longueur non conforme. La documentation Supabase (https://supabase.com/docs/guides/local-development/cli/config#auth.email.otp_length) autorise un OTP e-mail de 6 à 10 chiffres, tandis que JOBLY imposait 6 dans la validation serveur, interface et runner. Incompatibilité de contrat démontrée; cause précise de la valeur retournée en E2E à confirmer via nouvelle mesure non sensible.

Correctifs : 45d5f021 politique partagée isProviderEmailOtp / isRecoveryCode, 6–10 chiffres ASCII, type string uniquement, zéro initial conservé; code temporaire interne géré par isActivationCode strictement 6, inchangé. 45a908d7 écran récupération (mot de passe/identifiant), b257ca1b endpoint confirmation e-mail, 5dbce4c9 écran activation/contact avec séparation saisie temporaire 6 et OTP fournisseur 6–10. a0ea52f0 inscription, affichage adaptatif et suppression troncature à six; 72f96409 libellés AR/PT/ES/SW, FR/EN dans page. 9346a09f simulation navigateur FR/EN : contact 8 et 10 chiffres, recovery 6 et 10, code temporaire toujours 6; 242d28d8 tests limites et rejets. 27b2fc0f runner réel B2 : utilise même politique, journal uniquement présence/longueur/classe numérique sans valeur, vérification native du propriétaire, révocation de session, rejeu avec client vierge; aucun contournement par token_hash, aucun code/secret exposé. Contrôle local de la regex 6–10 et rejets (type, whitespace, newline, caractères non numériques) réussi, tests complets encore en CI.

Relance 27b2fc0f168bdf33dabdad14d0b73958552bb54b : B234 run 48541348842, B2 runtime job 149133995038 en cours au relevé; Identity V2 48541348672 et build 48541348802 en cours, Security 48541348834 SUCCESS, registre 48541348768 SUCCESS. Les 7 jobs métier B234 déjà réussis au relevé, 6 autres en cours. Aucun PASS anticipé pour OTP, aucune mutation Auth/DB PROD, aucun envoi réel, pas de changement de configuration Supabase ni de temporisation/limites, pas de dépense ou déploiement. La vérification de livraison SMTP et le parcours réel complet restent distincts de generateLink/verifyOtp en E2E. F02 reste en requalification (dernier rouge historique conservé); F01/F03/F04 non modifiés pendant cette passe. Les workflows transversaux automatiques ont été déclenchés par GitHub, pas de nouveau chantier. Continuité [skip ci].

---

# 10/12/2026 — Contre-audit Android natif et actualisation F02/F03

Audit en lecture du code Android puis mise à jour documentaire, sans modification applicative. Build Web 48539840925 4/4 SUCCESS, job 149128886759 : 335 routes distinctes recensées dans la sortie Next (217 /api/*, 118 autres routes dont /_not-found), soit 117 routes de pages hors écran technique 404. Comparaison exacte avec AlphaNativeNavigation.kt : 32 déclarations d'onglets sur huit variantes de profil, 28 racines distinctes, 32 routes enfants, soit 60 routes distinctes sur les 117 (51,28%) rattachées explicitement au registre de navigation natif; 57 non rattachées. Ce chiffre mesure le mapping de navigation et NON le rendu natif, ni la couverture fonctionnelle effective. Des routes publiques/auth/share sont légitimement hors onglets. Aucun pourcentage de pages pleinement Compose certifié : AlphaNativeShell.kt place le contenu fourni dans AndroidView, MainActivity.kt instancie une seule WebView, charge baseUrl, et transmet la navigation via JS au site. NavDisplay ne rend que les barres/rails, pas les écrans métier. README Android confirme architecture hybride. Les parcours métier inspectés restent WebView (Talent, recrutement/ATS, CV, Career OS, JIA, partenaires, administration, institution, Mobility); absence de preuve d'une migration complète des 117 pages. Ne pas confondre APK natif, navigation native, rendu de pages Web et couverture native métier.

Natif réel : activité Kotlin, shell Compose Material3, Navigation3, splash NAXA/JOBLY, rails/tablette, onglets, retour, thème/haptique, pont d'origine contrôlée, réception SMS marchand et stockage Keystore/WorkManager. Les pages Web potentiellement accessibles via WebView ne sont pas toutes qualifiées en APK; test physique, App Links, offline métier et release signing non attestés. Recommandation chantier dédié : inventaire 117 routes avec disposition explicite (Compose natif / externe légitime / callback technique), couche données API et session native sécurisée réutilisant backend, migration écran par écran par rôle et tests E2E, matrice téléphone/tablette et offline; conserver WebView strictement pour contenus externes et exceptions justifiées, sans dupliquer le backend. Aucun arbitrage de retrait de fonctionnalités effectué.

APK F03 : 48539643438, job build 149128088578 SUCCESS; apksigner verify, package com.jobly.android, version 0.1.0 code 1, minSDK 24, target/compile 36 confirmés. Artefact debug 16403034161 (23 845 849 octets ZIP), provenance 16403378770 (499 octets ZIP), SHA de code 74e90c616f41d3292719b1d1587a5fe4151e07e3, expiration 24/12/2026; signature debug seulement. Privacy SUCCESS, émulateur encore en cours au relevé. Voix 48539695733 SUCCESS, échantillons 16403118609; B3 API FR/EN 48539550521 en cours (10/13 jobs réussis, 3 runtime en cours); Ultra 48539841014 reconstruction en cours, gate release bloqué, aucun GLB approuvé. Aucun déploiement, aucune installation physique, aucun changement de données.

F02 : 48538961207 12/13 jobs SUCCESS, B2 runtime 149127616393 67 PASS / 1 FAIL, cleanupVerified=true. Échec exact : "Native six-digit proof unavailable" dans le test generateLink recovery. La forme/longueur effectivement retournée ou l'absence de champ n'est pas établie par ce log (aucun OTP divulgué). Ne pas modifier arbitrairement le contrat 6 chiffres ni déclarer le fournisseur/livraison qualifiés; contrôler configuration Auth et format du fournisseur en lecture seule puis aligner et requalifier sous mandat. Notifications déjà vertes sur 8c53ae12, nouvelles assertions hors OTP franchies dans ce run. F01 préservé, F04 non engagé. Nouvelle campagne B234 ea68c15b inclut le même test OTP et le test vocal; résultats à vérifier. Ce checkpoint [skip ci] évite de relancer les campagnes actives.

---

# 10/12/2026 — F03 qualification Android, voix et Ultra simultanée

Mandat : mise au vert F03 sans attendre F02, réutilisation stricte du socle, aucun coût ajouté ni déploiement PROD. Rôles Principal Android Native Architect, Senior Speech/Audio Integration Engineer, Principal 3D Character & Animation Engineer.

F03-Android : référence précédente 48348423457 3/3 SUCCESS (APK debug, émulateur, confidentialité). Commit 74e90c616f41d3292719b1d1587a5fe4151e07e3 ajoute au pipeline existant apksigner verify, aapt package com.jobly.android/min24/target36, SHA256SUMS et qualification.txt liés au SHA, artefact séparé de provenance. APK debug, hôte par défaut historique jobly-c0651.vercel.app, pas de signature release ni essai physique déclaré; ne pas utiliser de données commerciales en recette. Nouvelle campagne 48539643438 : privacy-tests SUCCESS, émulateur et debug en cours au relevé. Aucun APK installé à distance.

F03-voix : commit 11d82bf7 provisionne le helper eSpeak NG dans le runner B3 uniquement avant démarrage Next; ea68c15b6d86a1f6f5bed9d17c0af518081d0901 ajoute six assertions API réelle sur JOBLY-E2E : présence du fournisseur, anonyme 401, langue refusée 400, texte trop long 400, FR/EN authentifiés HTTP 200, no-store, profils exacts, PCM non silencieux, durée et phonèmes bornés. Aucun appel à un fournisseur payant, audio de fixture non publié par B3. Campagne B234 48539550521 pending au relevé, pas de PASS anticipé. b34538b2455d7dd69a14daa4fec10fe25d35c077 : workflow vocal 48539695733 SUCCESS (job 149128264356), échantillons FR/EN de phrases fixes synthétiques uniquement, artefact jobly-jia-voice-fr-en-review ID 16403118609, 309066 octets, digest sha256:174ac99213d2834b4489be006e1e42b72329f94371feec49d61b4b194edddab5, non expiré au relevé. Six profils techniques qualifiés; écoute humaine, disponibilité du binaire sur hôte Vercel/production et parcours réel Android non certifiés. Ne pas déclarer l'audio de laboratoire comme voix hébergée.

F03-Ultra : référence 8cad8dcf, 48321469847 SUCCESS, 46 tests Python, 19 runtime, 14 maillages, 38 os, 13 morphes visage et 13 cou, mouvement visible 8,0284% des pixels; pas de validation esthétique. 6f1a4e3994ce0025e6e423061bb21de28d80a875 renforce le workflow de reconstruction existant en séparant résultat structurel et releaseReady, vérifie absence d'activation si blocked, journal agrégé seulement sans publication d'image/GLB. Campagne 48539841014 queued au relevé. Les deux manifests restent intacts : runtime asset/hash null; release status blocked, rendererQualified false, preuve/relecteur absents, droits affirmés par propriétaire seulement. Les sources et dérivés ne sont pas republiés pendant cette passe. Le dépôt précédemment observé public nécessite toujours la vérification de la confidentialité des références et accès; aucune modification de visibilité effectuée ici. Aucun asset final ni approbation inventés.

F02 : sur fc183247, build, Identity V2, Security et Afrique SUCCESS; B234 48538961207 10/13 SUCCESS au dernier relevé, 3 jobs runtime en cours. F01 preuves précédentes conservées. F03 reste jaune global : téléphone physique, écoute/revue indépendante, hôte de production compatible, GLB Ultra final et autorisation de publication. Les campagnes globales annulées par concurrence ne sont pas des succès; ne pas additionner des preuves de SHA distincts comme une CI unique. F04 non engagé. Checkpoint documentaire [skip ci] sans relance inutile.

---

# 10/12/2026 — F02 OTP/notifications et clôture des preuves F01

Mandat : mise au vert F02, continuité synchronisée. Rôle Principal Identity, Authentication & Notification Reliability Architect. Révision 8c53ae12 : campagne B234 48538198667 13/13 SUCCESS, job B2 149123047727 64/64 PASS, B4 149123047906 40/40 PASS, cleanupVerified=true pour les deux. Preuves positives : notification in-app synthétique reçue par propriétaire, autre compte ne peut ni lister ni marquer lue, persistance/rejeu idempotent, lecture photo privée refusée à l'autre compte; institution membre VIEWER refusé, administrateur actif accède à sa seule institution et son programme DRAFT, révocation immédiate avec même session. Identity V2 flag-on UI isolée 48538198657 SUCCESS (simulations, pas de livraison). F01 API/laboratoire vert sur ce périmètre, UI hébergée authentifiée positive encore à prouver.

F02 : c153ba617c2b98110a2bd6e6dad0c1d56f40e272 corrige l'API notifications (UUID conforme au type DB, 400 avant requête invalide, cache privé no-store et nosniff sur toutes les réponses). fc18324764e15f477681ebc7100bd6d663ac68cc étend le runner B2 : mauvais UUID 400, absent 404, cache des réponses positives/négatives, OTP récupération natif via generateLink recovery sur l'identité jetable déjà vérifiée (pas d'envoi), verifyOtp type recovery, identité attendue, refus du rejeu, révocation session locale; aucun token/code imprimé ni exporté. Réutilisation des garde-fous E2E existants, pas de dépendance ni changement de schéma, pas de mutation PROD. Campagne 48538961207 en file au premier relevé, build 48538961401, Identity 48538961188, Security 48538961211, Afrique 48538961189; aucun PASS anticipé sur cette révision.

F02 in-app vert sur 8c53ae12 pour réception de fixture/lecture/isolation, nouvelles protections et OTP natif à qualifier sur fc183247. Génération native de code sans envoi ne prouve pas réception d'e-mail, SMS ou push, ni le parcours applicatif complet de contact/activation/récupération sur hôte cible. Ces points restent jaunes; pas de destination réelle autorisée/configurée dans cette passe. F03 Android physique, voix et Ultra inchangés; F04 promotion non engagée. Aucune dépense, aucun autre projet. Documentation [skip ci] pour ne pas déclencher une campagne redondante; ne pas confondre commit documentaire et candidat de tests.

---

# 10/12/2026 — Clôture Storage E2E/PROD et confidentialité photo V3

Mandat propriétaire : traiter ensemble Storage et consentement photo, comptes actuels de test, sans abonnement ajouté. Rôles de travail : Principal Storage & Database Security Architect, Privacy-by-Design Engineer, Senior Full-Stack/E2E Release Engineer.

**Storage : VERT vérifié en réel.** API officielle updateBucket via Edge Function éphémère, mandat borné aux cinq buckets, capability aléatoire de courte durée (digest uniquement dans le code), vérification des objets et des paramètres avant/après; E2E request 1 HTTP 200, PROD request 342 HTTP 200. Fonction jobly-storage-reconcile-once remplacée dans les deux projets par version 2 inerte (HTTP 410, verify_jwt=true); aucun secret serveur sorti du runtime. Quatre configurations résiduelles alignées : events 10 Mio six MIME; mobility-documents 10 Mio PDF/JPEG/PNG/WebP; recruitment-listings 50 Mio PDF/XLSX/HTML/JPEG; talent-cvs 3 Mio PDF. Ancien profile-photos rendu privé des deux côtés; profile-photos-private 5 Mio, quatre MIME. Les huit buckets sont privés et les signatures exactes identiques E2E/PROD. Sept objets PROD conservés (4 photos, 3 PDF), 0 objet E2E au relevé; pas de copie/suppression ni modification directe de metadata Storage. Ancienne URL brute référencée PROD : demande anonyme request 343 HTTP 400, refusée. Une réponse téléchargée antérieurement ne peut pas être révoquée.

**Confidentialité DB : VERT vérifié.** Migrations jobly_profile_photo_private_consent_v3 E2E 20261210094023, PROD 20261210094025; contrainte User_profilePhotoPrivacy_v3_check validée. Deux anciennes références sans consentement : E2E lien cassé (objet absent) effacé; PROD photo existante conservée en stockage historique désormais privé, référence owner-bound legacy: au lieu d'une URL publique. Aucun consentement fabriqué. Zéro publication sans consentement, zéro photo publique, un pointeur legacy PROD. Tests SQL négatifs réels des deux côtés PHOTO_PRIVACY_NEGATIVE_CHECKS_OK (URL publique en mode PRIVATE et PUBLIC sans consentement refusées). Ancien code publié ne sait pas utiliser le nouveau contrat : il ne peut plus publier une URL brute; ses uploads photo peuvent échouer tant que le candidat V3 n'est pas promu.

**Parcours applicatif V3 : code livré, qualification finale jaune.** 487785c9 helper + 24f97119 route privée/consentement/PATCH et retrait + 4477592c lecture du profil propriétaire avec lien signé 60s sans cache + 92047846 compatibilité pointeur legacy privé nonstandard + 11f476a0 composant de consentement + df1eaa0b écran Talent + dadc1211 E2E B2 + bca3e204 tests unitaires B5. Toute nouvelle photo normalisée JPEG/PNG/WebP et Hero PNG reste privée; le propriétaire peut explicitement publier la photo courante via proxy vérifiant le consentement en direct (pas de redirection vers Storage signé), retirer le consentement, et tout remplacement réinitialise la visibilité. Les photos historiques non normalisées restent privées et nécessitent un nouvel import avant publication. Les liens signés propriétaire expirent à 60 s; pas de promesse d'effacement des copies déjà téléchargées. Le Hero reste propriétaire. Tests E2E synthétiques : validation MIME/EXIF/chemin, upload/reload, consentement absent refusé, publication/retrait, URL brute refusée, nettoyage seulement du préfixe de fixture. Tests B5 : garde propriétaire, publication explicite, bucket privé, liens courts. Pas de succès CI revendiqué avant résultats. Nouvelle preview protégée dpl_EnNuPsvvoe41cZvciy5a3JpKk8iz, https://jobly-c0651-r1vkjtikt-portfolio-5555.vercel.app, SHA bca3e204, configuration e2e/recette, BUILDING au relevé. GitHub B234 48517710532, B5 48517710631, build 48517710656, B1 48517710505, Identity 48517710458, Security 48517710612. Registre Afrique 48517710597 vert. Pas de promotion PROD.

Postcontrôle indépendant script 62aa12ff : 5685 éléments identiques entre E2E/PROD : 184 tables, 2164 colonnes, 760 contraintes, 596 index, 404 politiques, 84 RPC, 1416 droits effectifs, 54 pays, 15 langues, 8 buckets. 0 différence dans ces 10 catégories; JobSource 0 E2E/3 PROD volontaire, données métier non synchronisées. Sauvegarde initiale verte par dérogation propriétaire (pas une sauvegarde réelle). Configuration Storage et confidentialité DB vertes; parcours photo V3 à qualifier sur nouvelle preview puis publier. Restent : recettes authentifiées OTP/notifications/institution, validation Android physique, voix sur hôte cible, asset Ultra final et revue privée, promotion et smoke PROD. Aucun autre chantier rouvert. GO LIVE non certifié.

---

## Actualisation fonctionnelle — 10/12/2026

Périmètre du candidat Web déployé : f64566231864f7436447bcf0c3f6877585289ba7, preview Vercel READY dpl_Et79tuuBgMKftwbawpFELE8Y16Dj. Ce checkpoint distingue les exigences métier, les corrections effectivement livrées et les preuves de qualification; il ne remplace pas les spécifications historiques.

| Fonctionnalité / exigence | Dernière correction ou règle | Qualification |
|---|---|---|
| Identity V2 / activation / récupération | Registre alias unique, codes/états d'activation, contrôle de session et 185 politiques restrictives après ajout table rate-limit; RPC service-only; migration réelle PROD | SQL et CI verts, OTP et activation natifs réels restent à tester |
| Recrutement Afrique | Distribution LOCAL/COUNTRIES/AFRICA et codes pays, 54 pays référencés, colonnes et index installés PROD | Parité SQL verte; données offres indépendantes |
| Préférences utilisateur | Notifications in-app configurables, conservation historique | Colonnes alignées; livraison réelle non attestée |
| CV Studio | Sections expérience/formation, PDF original 3 Mio, bucket privé, chemin propriétaire UUID.pdf, URL signée 60 s, refus de suppression non confirmée | B5 9/9; références historiques valides; GET anonyme preview 401 |
| Partage CV | Échéance par défaut 30 jours; un ancien lien de test PROD expiré selon cette règle; aucun lien sans échéance | SQL vert |
| Événements | Six MIME et 10 Mio, vérification contenu, bucket privé, URL signée | Contrat B5 vert; configuration bucket PROD encore différente |
| Photos | Visibilité PRIVATE par défaut dans le schéma, consentement exigé pour PUBLIC, bucket privé 5 Mio créé PROD | Schéma vert; route historique upload public et migration/consentement réels encore ouverts |
| Mobility / recrutement exports | Buckets privés présents, limites cibles 10/50 Mio, formats E2E référencés | Métadonnées précontrôlées; contrats upload et réglages PROD encore à qualifier |
| J’IA 360 | Focus modal clavier, Escape/restauration du focus, saisie vide/occupée bloquée, six packs d'affichage statiques (FR EN AR PT ES SW), scène mobile adaptée, statut réel de parole | Rendu Chromium 48348423272 vert, artefact 16306577143; contenu dynamique non traduit exhaustivement |
| J’IA voix / Ultra | Intégration voix et contrôles techniques verts, 3D candidate protégée, pas d'activation sans asset/hash et revue | Voix hôte cible, modèle Ultra final et revue audiovisuelle réelle encore jaunes |
| Web / PWA / Android | Build, émulateur, confidentialité Android 3/3; parcours Web B1/B234/B5 verts sur révisions qualifiées | Téléphone physique / APK exact hébergé non attesté |
| Exploitation | Sauvegarde réelle levée pour comptes de test par arbitrage propriétaire; restauration synthétique 1/1 | Dérogation et non preuve de sauvegarde; à rétablir avant données commerciales |

Postcontrôle 10/12 : script 62aa12ff exécuté sur E2E/PROD, 184 tables, 2164 colonnes, 759 contraintes, 596 index, 404 politiques, 84 RPC, 1416 permissions effectives, 54 pays et 15 langues identiques (5676 éléments comparés, zéro écart dans ces catégories). Huit buckets présents de chaque côté, quatre configurations divergentes; JobSource E2E 0, PROD 3, différence volontaire de données. 9 migrations permanentes déjà appliquées (6 PROD, 3 E2E). Ne pas copier les comptes, offres et objets de recettes. La preview répond HTTP 200 accueil, stats, espace CV; GET CV sans session 401; média absent 404; GET route upload photo 405. Stats preview 5 offres/2 talents, E2E 5/2, PROD 996/3 au relevé : cohérence de la route, pas preuve complète de l'isolation des intégrations. Advisor sécurité : aucun ERROR retourné, warnings pg_net dans public et protection mots de passe compromis désactivée; INFO PROD deux tables de recovery avec RLS sans politique, à conserver fermées. Pas de changement des secrets ni promotion.

**Verdict : parité SQL verte, qualification HTTP lecture seule verte, GO LIVE commercial non certifié.** Restent les quatre réglages Storage via API officielle (script ea45f9ae non exécuté faute d'accès serveur), consentement et confidentialité des photos sur les parcours réels, qualification native OTP/notifications, institution, appareil physique, voix hôte cible et Ultra. Un GO LIVE Web minimal peut différer Ultra/voix et Android commercial sous réserve d'arbitrage explicite, sans prétendre ces fonctionnalités disponibles. Ne pas confondre ce checkpoint avec une recette intégrale.

---

# 10/12/2026 — Réconciliation SQL E2E/PROD appliquée définitivement

Arbitrage explicite propriétaire : tous les utilisateurs actuels sont des utilisateurs de test ; dérogation à la garde backup/restauration réelle avant migration. VERT par acceptation du risque, pas par preuve de sauvegarde. Ne pas généraliser cette dérogation aux futures données commerciales. Aucun compte ou fichier supprimé, aucune donnée de test transférée entre projets.

Migrations permanentes confirmées dans supabase_migrations : PROD 20261210090529 jobly_p0_identity_v2_reconciliation, 20261210090554 jobly_prod_technical_acl_reconciliation, 20261210090557 jobly_prod_anon_acl_reconciliation, 20261210090753 jobly_prod_residual_schema_reconciliation, 20261210091118 jobly_prod_legacy_test_cvshare_expiry, 20261210091219 jobly_prod_private_profile_bucket_creation. E2E 20261210090705 jobly_e2e_numeric_precision_without_view, 20261210090815 jobly_e2e_jia_confidence_view_reconciliation, 20261210090958 jobly_e2e_timestamp_precision_reconciliation. Reprise des scripts de répétition et des migrations E2E existantes, garde transactionnelle et postconditions. P0/V2 : deux champs RecruiterJob, RPC identique E2E, 184 politiques avant création de la table rate-limit (185 après), 3 alias repris, RPC session client refusé/service seul. 227 ACL PROD excédentaires retirées, trois lectures publiques préservées. Six colonnes Profile/User et les deux RPC résiduelles restaurées, rate-limit historique recréé sans données. CVShare défaut 30 jours, un ancien lien de test expiré conformément à la règle existante, zéro lien sans échéance. Bucket privé profile-photos-private créé vide 5 MiB et quatre MIME, via SQL de création documenté Supabase, contrôle catalogue OK. Aucune mutation des objets.

Numeric : première tentative annulée par PostgreSQL en raison de la vue jia_memory_unified ; 19 champs migrés séparément, puis confidence et reconstruction transactionnelle de la vue, garde définition/hash/owner/options, security_invoker=true, ACL client refusé et service autorisé, comptage conservé. 57 timestamps E2E alignés milliseconde : deux valeurs de création test (Partner.createdAt, RecruiterProfile.createdAt) arrondies à 3 décimales, autres valeurs sans perte, gardes anti-dérive. Aucun relâchement des types PROD.

Postcontrôle indépendant : E2E/PROD 184/184 tables RLS, 2164/2164 signatures de colonnes identiques (types, précision numérique/horodatage, défauts, nullabilité), 759/759 contraintes par définition, 596/596 index par définition (noms normalisés), 404/404 politiques public/storage, 84/84 fonctions publiques hors extensions avec hash identique, 1416/1416 droits effectifs positifs des tables pour anon/authenticated/service_role. Zéro table publique sans RLS. 8/8 buckets présents, quatre configurations existantes encore différentes (jobly-events, mobility-documents, recruitment-listings, talent-cvs). PROD comptes 9 User, 10 Auth, 5 Application, 7 objets avant/après ; E2E 7 User, 19 Auth, 0 Application, 0 objet. Aucun compte ou objet supprimé ; les comptes restent distincts. Parité SQL vérifiée sur inventaires ciblés, pas certification fonctionnelle globale.

Storage : le connecteur Supabase ne fournit pas updateBucket; ne pas modifier directement les métadonnées des buckets existants (guide Storage Schema). Script opérateur scripts/jobly-storage-reconciliation.mjs ea45f9ae, dry-run par défaut, ref fixe PROD, credential serveur local sans affichage, recontrôle des objets et updateBucket officiel sur quatre buckets, postcontrôle par bucket. Non exécuté sur PROD (aucun accès à la clé serveur locale), pas de PASS anticipé. Appliquer après contrôle des contrats Mobility/recrutement et fenêtre stable ; bucket public historique et consentement non modifiés. Aucun secret exporté ni abonnement ajouté.

Vercel preview dpl_Et79tuuBgMKftwbawpFELE8Y16Dj SHA f6456623 READY confirmé au dernier contrôle, non promu. Sauvegarde réelle levée par arbitrage propriétaire ; réconciliation SQL verte, configuration Storage et recette hébergée restent jaunes, OTP/notifications réels, Android physique, voix hôte et Ultra non attestés. GO LIVE non certifié.

---

# 09/12/2026 — Déploiement preview de la dernière révision

Mandat utilisateur de déploiement. Vercel a accepté la création du deployment dpl_Et79tuuBgMKftwbawpFELE8Y16Dj, URL https://jobly-c0651-3r75q1ot6-portfolio-5555.vercel.app, SHA exact f64566231864f7436447bcf0c3f6877585289ba7 confirmé par les métadonnées Vercel, ref de configuration e2e/recette, target preview, BUILDING au relevé. Aucune modification des branches (e2e/recette divergente), ni de variables ni de domaine. SSO protection projet all_except_custom_domains ; overrides de DB/Auth spécifiques à e2e/recette présents, isolation effective du runtime et services externes à confirmer avant recette mutatrice. Ne pas considérer comme READY ou PROD. PROD reste dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM SHA c5fd570a89260111b8b912c5efce3bc435f6df76.

Preuves nouvelles : restauration synthétique 48351245563 1/1 SUCCESS, B1 48348546572 19/19, B234 48349438473 13/13, build 48351245603 4/4. La restauration réelle PROD, schéma durable, validation physique/voix/Ultra ne sont pas attestés. Pas de promotion ni de mutation PROD. Relever READY/ERROR et vérifier raccordement exact avant toute recette réelle.

---

# 09/12/2026 — correction du déclenchement de la recette restauration

Premier run 48351006731 FAILURE avant création de job (workflow non accepté). Cause probable : contexte job.services utilisé dans env au niveau job, déplacé au niveau step autorisé. Correctif 9f16cefa, assertions et isolation inchangées. Relevé des runs du correctif : [{"id":48351245712,"n":"JOBLY Identity V2 — flag-on UI isolation","s":"in_progress","c":null},{"id":48351245563,"n":"JOBLY — isolated backup restore rehearsal","s":"in_progress","c":null},{"id":48351245755,"n":"JOBLY B1 — qualification parallèle","s":"pending","c":null},{"id":48351245554,"n":"Verify Africa source registry","s":"in_progress","c":null},{"id":48351245856,"n":"Jobly Security Core — isolated migration tests","s":"in_progress","c":null},{"id":48351245603,"n":"Jobly CI — Typecheck & Build","s":"pending","c":null}]. Aucun PASS de restauration déclaré sans preuve. Garde backup PROD maintenue.

---

# 09/12/2026 — Bouclage résiduel : restauration isolée et garde Vercel

Relevé CI : B5 48349438927 9/9 SUCCESS, build 48349438620 4/4 et Identity 48349438431 1/1 SUCCESS, Android 48348423457 3/3 et rendu 48348423272 SUCCESS, B234 antérieur 48348546808 13/13. B1 48348546572 18/19, dernière matrice 148464242698 en cours; B1 48349438670 aucun job retourné; B234 48349438473 12/13, B4 148467538209 en cours. Aucun échec dans ces campagnes contrôlées. Ne pas attribuer toutes les preuves au dernier SHA.

Vercel lecture seule : dernier enregistrement PROD READY dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM SHA c5fd570a89260111b8b912c5efce3bc435f6df76, dernier preview READY dpl_a5Zudu3KYNzLk1tQ1WH91zdN1nQ6 même SHA; aucun déploiement du candidat dans les cinq derniers records retournés. Métadonnées des variables (sans déchiffrement ni affichage de valeurs) : overrides Supabase/DB preview réservés à e2e/recette, pas à fix/jobly-b1-freshness-20261201; variables globales communes production/preview, donc isolation de cette branche non établie. JOBLY_EVENTS_BUCKET cible production seulement; JIA_TIMED_VOICE_BINARY absent de l'inventaire. Ne pas déployer sur preview générique avant isolation explicite, ne pas réutiliser secrets PROD, ne pas supposer runtime natif Vercel compatible. Réutiliser garde e2e/lot0-preflight.mjs et vérifier clé serveur et désactivation intégrations externes avant recette hébergée.

Sauvegarde/restauration : reprise JOBLY-BACKUP-LOCAL.md. Workflow f7d611f7 .github/workflows/jobly-backup-restore-rehearsal.yml ajouté : deux conteneurs PostgreSQL 17 distincts, données exclusivement synthétiques, pg_dump/pg_restore, comparaison empreintes données/roles/RLS/ACL/index/FK/RPC, lecture filtrée par rôle et comparaison octets synthétiques. Aucun secret ou donnée réelle, aucun artefact dump publié. Aucun run encore retourné au relevé; qualification non acquise. Même un PASS ne certifie ni backup PROD, ni restauration Auth/Storage Supabase réelle; le reçu opérateur reste obligatoire. Aucun coût engagé, aucun clone cloud créé, aucune modification permanente PROD/E2E ni promotion. Revue privée Ultra, écoute hôte cible, appareil physique et réconciliation durable restent non attestés.

---

# 09/12/2026 — clôture Android, B234 et B5 CV; contrôle des références historiques

Android 48348423457 3/3 SUCCESS; B234 48348546808 13/13 SUCCESS; B5 48348546708 et 48349438927 9/9 SUCCESS; build 48349438620 4/4 SUCCESS; Identity V2 48349438431 1/1 SUCCESS. Log B5 job 148465672389 : ok 9 private event storage reconciliation, ok 10 original CV upload and read require private storage and owner-bound canonical paths, 10 pass, 0 fail. B1 48348546572 18/19, dernière matrice 148464242698 en cours; B1 48349438670 aucun job retourné; B234 48349438473 10/13 en cours, aucun échec observé. Ne pas déclarer toutes les campagnes du dernier SHA terminées.

Contrôle SQL agrégé réel des références historiques CV : E2E 0 référencée, 0 chemin invalide, 0 objet manquant; PROD 1 référencée, 0 chemin invalide, 0 objet manquant. Requête exacte du préflight versionné 4a50cfd3 exécutée des deux côtés, sans export de chemins ni de données individuelles. Compatibilité actuelle du correctif CV vérifiée pour les références présentes; aucune suppression ni migration de fichiers. Le test de contrat ne constitue pas un test hébergé exhaustif de concurrence ou d'atomicité DB/Storage.

Gates physiques et production maintenues : manifeste Ultra non activé et revue privée non attestée; voix sur hôte cible, Android physique, sauvegarde/restauration sur clone distinct et application durable des migrations/configurations non attestées. Contrats stockage Mobility/recrutement, consentement photos et CVShare historique restent ouverts. Pas de mutation permanente PROD/E2E, pas de déploiement ni transfert des données test. Ne pas relancer les campagnes déjà vertes ni multiplier les modifications sans défaut démontré.

---

# 09/12/2026 — Clôture graphique et renforcement du stockage CV

Rendu JIA 48348423272 SUCCESS sur 10a13c9f, artefact 16306577143 (545060 octets, non expiré au relevé); assertion viewport et statut idle franchies. Voix technique 48348423215, socle multilingue 48348423274, Identity V2 48348423435 et B5 48348423256 SUCCESS. Build 48348546666 4/4; B1 48346848093 19/19. Relevé plus récent avant qualification des nouveaux commits : Android 48348423457 2/3, B5 48348546708 8/9, B234 48348546808 11/13, B1 48348546572 17/19, Identity 48348546631 1/1, aucun échec sur ces campagnes; ne pas sommer comme conformité d'un SHA unique.

CV original : route app/api/talent/cv/original/route.ts confirme PDF 3 MiB, upload contentType PDF, signature PDF, URL signée 60s. Anomalie de défense en profondeur : bucket non vérifié avant upload/lecture, chemin enregistré non borné au propriétaire avant URL signée/suppression. 7dc3a17d ajoute contrôle bucket privé (POST/GET), chemin canonique auth.id/UUID.pdf (GET/DELETE et nettoyage précédent), suppression non confirmée retourne 503 sans effacer la référence. Les références historiques hors format sont refusées et doivent être qualifiées avant promotion, aucune migration automatique. 9ffa91d4 ajoute test du contrat stockage, garde de propriété et cas synthétiques négatifs. Nouveau B5 48349438927 et build 48349438620 pending, B1/B234/Identity/Security/registre déclenchés; aucun succès revendiqué à ce stade. Le correctif ne prétend pas résoudre toute atomicité DB/Storage ni remplacer la recette hébergée.

Gates restantes : backup/restore attesté, migrations PROD/E2E durables, contrats Mobility/recrutement et photos privées, CVShare historique, preview isolée et raccordement exact; écoute sur hôte réel, appareil physique, revue privée et manifeste Ultra. Aucun changement permanent PROD/E2E, aucune copie de données, aucun déploiement. Le portrait conceptuel généré n'est pas le modèle réel.

---

# 09/12/2026 — Remédiation du débordement scène et contrôle contrat Storage

B1 48343975134 19/19 SUCCESS; build 48346848089 4/4 SUCCESS. Rendu 48346848185 FAIL job 148456188527 : assertion Stage header must fit the viewport, statut idle déjà franchi. Analyse : décor positionné hors bord et présence lg plus large que son conteneur. Correctif 10a13c9f : décor contenu, slot 82/104 px conforme au composant, texte flexible et largeur action bornée. Assertion navigateur conservée. Nouvelle CI 48348423272 en cours; voix 48348423215 et multilingue 48348423274 SUCCESS, registre SUCCESS; Android 48348423457 en cours. Nouvelle B1 antérieure 48346848093 17/19 au relevé, ne pas confondre avec B1 verte. 

Stockage : inspection réelle lib/eventMedia.ts, lib/events.ts, app/api/events/media/route.ts : six MIME exacts de la cible E2E, limite 10*1024*1024, validation contenu/MIME, bucket privé exigé, URL signée courte durée. Test de non-dérive ajouté à scripts/b5-release-boundaries.test.mjs, commit 7391051c; B5 48348546708 en attente. Les trois autres buckets et photos privées restent à qualifier avant configuration durable. Le portrait conceptuel JIA généré dans la conversation n'est pas le GLB Ultra ni une preuve de son apparence actuelle; ne pas le considérer comme validation ou remplacer les sources privées. Garde manifeste Ultra et backup/restore conservées. Pas de mutation PROD/E2E ni de déploiement. Les validations voix hôte cible et appareil physique restent ouvertes.

---

# 09/12/2026 — Restitution visuelle J’IA et correction de la scène mobile

Artefact réel récupéré depuis run 48343975003, ID 16305206756, ZIP 545118 octets : desktop-conversation.png, desktop-stage.png, mobile-conversation.png, mobile-stage.png, affichés au propriétaire dans la conversation. Ce sont des captures du vrai composant en fixture synthétique, pas des photos du personnage Ultra. Inspection du rendu : bandeau mobile trop serré, indication "J’IA prend la parole" même quand le statut est idle. Correctif 5eafd091 : grille compacte deux colonnes, commande 3D sur sa propre ligne mobile, flex desktop préservé, statut réel hors parole. Test navigateur ab5252a2 : assertion sur statut idle et largeur du bandeau. Run 48346848185 en cours, pas de PASS anticipé. Manifeste Ultra assets/jia/ultra/runtime-candidate.json confirmé asset:null, sha256:null; ne pas contourner garde ni publier sources privées. Le modèle Web legacy n'est pas le candidat Ultra.

Relevé CI : révision 51229989, ACL/numeric, build, Identity V2, Security et registre SUCCESS; B1 48345775365 sans jobs au relevé. B1 antérieur 48343975134 18/19, dernier job matrice intégré en cours. Nouvelle recette visuelle et CI déclenchées sur ab5252a2. Les preuves 227/227 ACL et 20/20 numeric restent qualifiées en laboratoire, pas appliquées durablement. Stockage : revue route profile-photo confirme dépendance au bucket public historique et URL publique, non migrable sans consentement, gestion des références et qualification privée. Ne pas fermer ce bucket ni publier de médias. Sauvegarde/restauration isolée, configuration durable PROD, CVShare historique, écoute sur hôte cible, validation esthétique et Android physique restent non attestés. Aucune mutation de base, aucune copie de données réelles ou déploiement.

---

# 09/12/2026 — Bouclage laboratoire des réserves ACL, précision et préflight stockage

Rendu J’IA : run 48343975003 SUCCESS sur f6c7f6e2, artefact 16305206756 (545118 octets, non expiré au relevé), captures du composant synthétique et assertions navigateur; aucune revue privée Ultra ni preuve de déploiement PROD. Build/Identity V2/Security/registre de ce SHA SUCCESS, B1 17/19 au relevé antérieur. Android 3/3 précédemment confirmé.

ACL résiduelles : audit réel confirme 89 droits anon supplémentaires (23 INSERT, 23 UPDATE, 23 DELETE, 20 SELECT). Trois politiques publiques SELECT permissives conservées BonPlan, BonPlanComment, Institution; aucune politique permissive directement applicable à anon/public sur les 89 cibles dans inventaire. 794d516f script borné avec comparaison des droits effectifs, garde des 3 lectures et rejet des nouvelles politiques. 51229989 workflow isolé PostgreSQL 17 : run 48345775945 job 148452317622 SUCCESS. Logs JOBLY_ANON_ACL_REHEARSAL_OK 89/23, rollback vérifié, politique publique inattendue rejetée (échec attendu). Avec preuve antérieure 138/23, 227/227 écarts ACL ciblés et qualifiés en laboratoire, non appliqués PROD.

Précision : même run 48345775945, JOBLY_NUMERIC_REHEARSAL_OK 20 colonnes, rollback et valeur témoin vérifiés, rejet perte de précision et dépassement numérique (échecs attendus). Précontrôle réel E2E antérieur 8 valeurs compatibles; répétition sur schéma réel et migration durable E2E non exécutées, ne pas verrouiller base partagée pendant CI. CVShare.expiresAt reste distinct (1 lien PROD sans date, pas d'expiration forcée).

Stockage : contrôle réel PROD/E2E : 4 buckets communs privés, trois vides, talent-cvs 3 PDF maximum 322530 octets, aucun objet incompatible avec limites/MIME E2E. Bucket profile-photos-private absent en PROD; bucket historique public profile-photos contient 4 objets, exclu de l'alignement automatique; pas de déplacement ni changement de visibilité sans consentement. Script préflight versionné c4dc9093; vérifier contrats upload/exports réels avant restrictions futures, utiliser API Storage officielle et vérifier après application. Préflight métadonnées vert, configuration durable et qualification d'accès non faites. Aucun contenu/identifiant exporté.

Garde backup/restore toujours ouverte. Pas de mutation permanente PROD/E2E, pas de transfert de données test ni promotion. Prochain lot : vérifier contrats de stockage, qualifier les migrations P0/Identity V2 et ACL sur clone isolé restauré, décider du traitement CVShare, effectuer application progressive uniquement après gates. 

---

# 09/12/2026 — qualification ACL verte et réconciliation de précision

ACL : fc671ed2, workflow isolé PostgreSQL 17, run 48343922302 SUCCESS, job 148445649854. Logs JOBLY_ACL_REHEARSAL_OK 138 droits/23 tables, ROLLBACK confirmé, préconditions de dérive et privilège hérité provoquent les échecs attendus, reprise positive finale. Données synthétiques et droits hors périmètre vérifiés par assertions; aucun changement permanent PROD/E2E. Ce résultat ne remplace pas la recette réelle ni backup/restore. Reste validation des 89 autres droits anon et application durable autorisée.

Précision : sur les 21 signatures divergentes, 20 sont numeric sans typmod E2E contre numeric(p,s) PROD; ne pas relâcher PROD. Contrôle SQL E2E sur 20 champs : 8 valeurs non nulles (JiaMemory.confidence), aucune perte/overflow au relevé. Script de répétition E2E borné et rollback versionné 5b9ca78c (non exécuté, éviter verrouillage pendant B1); vérifier sur clone isolé et rejouer préconditions avant application. 21e écart CVShare.expiresAt : nullable des deux côtés, E2E défaut 30 jours et 0 ligne, PROD sans défaut et 1 ligne sans échéance. Ne pas modifier ou expirer un lien existant automatiquement; vérifier sémantique métier et consentement, défaut des futurs liens et accès avant correctif.

JIA rendu : 48342780986 échec après démarrage Chromium, attente du dialogue 30s. f6c7f6e2 : fixture ouvre uniquement après hydratation React, vérification explicite disponibilité serveur, erreurs navigateur contrôlées. Hypothèse hydratation à confirmer; run 48343975003 en cours au relevé. Android 48339519119 3/3 confirmé; B1 48335030580 19/19 précédemment confirmé. Pas de promotion, mutation permanente PROD, copie données ni qualification appareil physique ou voix hôte cible. Backup/restore reste une garde ouverte.

---

# 09/12/2026 — Réconciliation ciblée ACL et clôture Android laboratoire

Android 48339519119 3/3 SUCCESS (APK debug 148429748275, émulateur 148429748321, privacy 148429748568) : ancien blocage Maven 429 levé sur la révision qualifiée, pas de certification appareil physique. B1 48335030580 19/19 confirmé. Capture JIA 48339783316 FAIL job 148430707164 : Playwright 1.57 ne supporte pas Ubuntu 26.04-x64 du runner ubuntu-latest. Fix 87058530 : runner Ubuntu 24.04 explicite, même version Playwright, mêmes assertions et isolation, nouvelle recette non acquise.

ACL : requête réelle has_table_privilege sur 3864/3801 combinaisons E2E/PROD (184/181 tables x 3 rôles x 7 droits). Sur tables communes, 227 privilèges effectifs supplémentaires PROD, aucun manquant. Direct ACL via aclexplode confirme 23 TRUNCATE, 23 REFERENCES, 23 TRIGGER pour chacun des rôles anon/authenticated (138 droits hors DML métier) sur les mêmes 23 tables; RLS activée partout. Priorité : moindre privilège sans révoquer lecture/écriture métier ni service_role. RLS ne suffit pas pour TRUNCATE; ce constat n'établit pas une exploitabilité via API. Script de répétition bornée versionné e6f1522e, docs/e2e/JOBLY-PROD-ACL-RECONCILIATION-REHEARSAL.sql : préconditions exactes, lock/statement timeout, contrôle de l'intégralité des privilèges effectifs avant/après, rollback obligatoire. Script non exécuté sur PROD; garde backup/restore toujours ouverte conformément au verdict Identity V2. Restent 89 droits DML/SELECT supplémentaires anon à qualifier séparément, 21 signatures colonnes, stockage et raccordements; aucune copie de données personnelles, aucune mutation permanente, aucun déploiement.

---

# 09/12/2026 — réconciliation approfondie et remédiation Android/J’IA

Reprise des preuves existantes : docs/e2e/JOBLY-IDENTITY-V2-FINAL-VERDICT.md, JOBLY-P0-RECONCILIATION-REHEARSAL.sql, migrations/JOBLY-IDENTITY-V2-V1.sql et dossier BULK2 (V2 staged), JOBLY-BACKUP-LOCAL.md. Rehearsal combiné P0/V2 déjà PASS avec rollback indépendant 08/12; ne pas prétendre l'avoir rejoué aujourd'hui. Préflight actuel réel lecture seule E2E/PROD : 184/181 tables, 0 doublon alias normalisé, 0 alias blanc non null, 0 doublon session, 0 table publique sans RLS, 0/7 objets Storage; RPC device E2E 59f5fb0a1c154914fd30a7be5117df76, PROD 27dab49dc7782d293537dcb74a78ede1, identiques aux empreintes attendues du rehearsal. Canonique JoblyRateLimitBucket présent des deux côtés; api_rate_limit_buckets historique uniquement E2E, besoin de réplication non établi. Ne pas le reproduire automatiquement.

Contraintes : comparaison par définition sémantique (table/type/MD5), 744 communes identiques et validées selon inventaire, 15 supplémentaires E2E, 0 PROD-only; précédents 48/33 écarts nominaux incluaient 33 renommages/équivalences. Script corrigé 822a0cc5. Privilèges PROD-only 227 : 158 anon (23 DELETE/INSERT/REFERENCES/TRIGGER/TRUNCATE/UPDATE chacun et 20 SELECT), 69 authenticated (23 REFERENCES/TRIGGER/TRUNCATE chacun). Ne pas révoquer sans contrôle effectif des ACL et recettes, notamment TRUNCATE hors RLS. Buckets communs différents : jobly-events mêmes limites 10 MiB mais MIME PROD plus large; mobility-documents PROD sans limite/MIME, E2E 10 MiB PDF/images; recruitment-listings PROD sans limite/MIME, E2E 50 MiB PDF/XLSX/HTML/JPEG; talent-cvs PROD sans limite/MIME, E2E 3 MiB PDF. Revoir chemins applicatifs/objets existants avant durcissement. Tous ces quatre buckets restent privés. Pas de mutation PROD/E2E, aucun transfert de données personnelles. Gate sauvegarde/restauration documentée mais non attestée; pas de promotion ni de migration permanente Identity V2/P0 sans gates historiques.

Android : 2beb1d70, workflow existant android-jia.yml modifié : 3 tentatives max uniquement si log HTTP 429, pauses 45/90 s, max-workers=2, 25 min, codes d'échec conservés, aucune désactivation de tests/dépendances ou changement de dépôt Maven. Run 48339519119 : privacy SUCCESS, build et émulateur en cours au relevé. Rendu J’IA : run 48339514355 failure sans jobs (définition workflow), anomalie YAML du scalaire run débutant par guillemet corrigée 560b6051 via bloc littéral; props et libellés comparés au composant. Nouvelle capture non certifiée. B1 19/19 et B5 9/9 des dernières campagnes déjà confirmés; nouvelles campagnes déclenchées par code CI à qualifier. Continuer sans annuler volontairement les recettes.

---

# 09/12/2026 — BULK transverse : réconciliation JOBLY-E2E / JOBLY-PROD

Audit SQL lecture seule des deux projets, en parallèle de la qualification. Tables 184/181 (E2E/PROD), 3 absentes en PROD : JoblyIdentityAlias, JoblyManagedActivation, api_rate_limit_buckets. Colonnes 2164/2135 : 29 absentes, 21 signatures communes différentes (types/précision/défauts à examiner). Politiques public/storage 404/219 : 185 supplémentaires E2E, principalement garde Identity V2 pending activation; signatures communes identiques dans l'inventaire. Buckets 8/7 : profile-photos-private absent en PROD et 4 configurations communes différentes. RPC public hors extensions 84/81 : 3 manquantes consume_api_rate_limit, get_public_home_stats, jobly_managed_session_allowed ; register_jobly_device_session diffère. Contraintes 759/744 : 48 clés nominales E2E-only, 33 PROD-only (renommages et équivalences sémantiques à analyser). Privilèges table anon/authenticated/service_role/PUBLIC 1423/1629 : 21 E2E-only, 227 PROD-only, à qualifier sans conclure à une vulnérabilité. Historiques migrations 59/142, baselines différentes; ne pas rejouer aveuglément. Dernière migration PROD observée jobly_prod_e2e_reconciliation_guarded 20261203003614; E2E identity_v2 20261208143925.

Référentiels : 54/54 pays et 15/15 langues, signatures de contenu identiques, pas d'import nécessaire. JobSource E2E 0, PROD 3 actifs : ne pas copier les sources actives ni déclencher de collecte dans le laboratoire. Comptages E2E/PROD au relevé : User 7/9, auth.users 19/10, Application 0/5, Job 31/7212, Payment 0/0, JiaConversation et messages 0/0. Ces écarts transactionnels sont attendus entre environnements, ne constituent pas une instruction de synchronisation. Aucun export de données personnelles, aucune copie, aucune mutation SQL en PROD ou E2E. PROD reste autorité des données réelles; E2E fixtures isolées. Aucun écrasement des offres, comptes, candidatures, paiements, médias, secrets ni historiques.

Inventaire reproductible versionné scripts/jobly-prod-e2e-reconciliation-readonly.sql : commits 295a44aa et 28624961. Relevés réels obtenus par requêtes SQL séparées; script consolidé non exécuté intégralement. Prochain lot : cartographier migrations source existantes et écarts sémantiques, préparer diff minimal, validation sur clone isolé et contrôle de sauvegarde/restauration avant application PROD; pas de promotion ni copie automatique. Vérifier séparément variables, services et secrets sans les exposer.

Chantier en cours : B1 nouvelle révision 48335030580 19/19 SUCCESS, B5 48334899038 9/9, build Ultra 48335030372 4/4. Android 48334899033 relance 2/3, debug-build 148421150223 de nouveau FAILURE Maven Central HTTP 429 (limitation externe). Ne pas multiplier les relances identiques; stratégie cache/accès Maven à qualifier sans affaiblissement sécurité. Capture Chromium, voix hôte cible, validation esthétique privée et Android physique non certifiés. Pas de déploiement.

---

# 09/12/2026 — CHECK CI : 55/57 jobs, relance Android ciblée

B1 48332221070 19/19 SUCCESS ; nouveau B1 48335030580 18/19, matrice intégrée en cours (148417725734). B5 48334899038 9/9 SUCCESS ; build/migrations/audit vidéo Ultra 48335030372 4/4 SUCCESS ; Identity V2 48335030535, sécurité 48335030744, registre Afrique 48335030432 chacun 1/1 SUCCESS. Android 48334899033 2/3 : privacy et émulateur SUCCESS ; android-debug-build 148413112986 FAILURE. Total 55/57 sur campagnes sélectionnées de plusieurs révisions avant relance, 1 échec et 1 en cours. Logs du build Android : Maven Central HTTP 429 Too Many Requests pendant résolution de dépendances Gradle (protobuf-java, javawriter, jsr305 notamment). Cause immédiate externe confirmée, aucun défaut de compilation source établi. Relance des seuls jobs en échec du run 48334899033 acceptée par GitHub ; ne pas modifier les dépendances ou affaiblir les gates sur cette seule preuve. Résultat de relance non acquis. Les runs annulés par concurrence ne sont pas comptés comme succès.

Workflow de rendu synthétique b896a62d : aucun run dédié retourné par recherche du commit, aucune image attestée. L'audit vidéo Ultra vert ne constitue pas une revue esthétique privée ; voix sur hôte cible et Android physique restent ouverts. Aucun merge, déploiement ni mutation PROD.

---

# 09/12/2026 — CHECK après extension i18n et capture

Au relevé : B1 48332221070 18/19 (matrice intégrée en cours), B5 48334899038 8/9 (XLSX/serveur en cours), build 48335030372 3/4 (audit vidéo Ultra en cours), Android 48334899033 1/3, Identity V2 48335030535 0/1, Security Core et registre 1/1 chacun. 32/38 jobs réussis sur ces campagnes de révisions distinctes, aucun échec constaté. Le job build 148413809790 est SUCCESS et ses logs prouvent le nouveau test i18n des 58 clés et du consentement réel (ok 36). B1 de la nouvelle révision 48335030580 en attente sans jobs retournés. Le workflow de capture b896a62d est versionné mais aucun run de ce workflow n'a été retourné par la recherche des runs du commit ; aucune capture certifiée ni disponible. Ne pas assimiler Android émulateur à appareil physique, ni audit vidéo à validation esthétique. Aucun déploiement ni modification PROD.

---

# 09/12/2026 — clôture i18n statique J’IA et recette visuelle Chromium

71bdf31b : 58 nouveaux libellés des blocs profil/CV, questionnaire, candidature préparée, consentement explicite et résumés métier dans FR/EN/AR/PT/ES/SW (348 entrées ; 480 cumulées avec les listes). Données métier et résultat canonique d'évaluation conservés. 6cccbb19 : test de parité et de conservation du consentement réel. a4ac4d37 : trois libellés avatar dans six langues, sans lever le verrou de l'avatar Ultra. La révision la plus récente inclut b896a62d : workflow de capture Chromium du véritable composant JIA, desktop et mobile, dialogue et scène, fixture synthétique uniquement, test clavier/fermeture. Route temporaire créée uniquement dans le runner, pas de route de production, aucune source privée publiée. Ne pas confondre rendu de cette fixture avec avatar Ultra validé, déploiement réel ou appareil physique. La capture n'a pas encore été retournée. Les runs de 6cccbb19 ont été partiellement superseded/cancelled par la révision suivante, pas de PASS anticipé. B1 48332221070 en cours (17/19 jobs terminés SUCCESS au relevé précédent, 2 en cours). Le dernier Vercel READY observé est c5fd570a, distinct du candidat; aucun déploiement effectué ici.

Restent preuves des nouvelles recettes, traductions du contenu dynamique côté service et revue linguistique native, installation/écoute voix sur hôte réel, revue esthétique privée du candidat Ultra (manifest bloqué), Android physique. Aucune migration, fusion main, transaction, publication de média privé ni promotion.

---

# 09/12/2026 — CHECK post-remédiation : 6/7 campagnes SUCCESS

Révision active 5acd51c1 : build 48332220778 (4/4), B234 48332220802 (13/13), Identity V2 48332220854 (1/1), Security Core 48332220972 (1/1), registre Afrique 48332220834 (1/1) SUCCESS. B1 48332221070 toujours pending, aucun job retourné au relevé. Log du job 148403549340 : les deux nouveaux tests statiques J’IA (focus/soumission et parité six langues des offres/candidatures) sont effectivement exécutés et PASS (ok 34, ok 35). Pas de preuve de recette clavier physique.

Révision release 356541ae : B5 48332584156 SUCCESS 9/9, dont XLSX/serveur 148404815845 et audit 148404816178. Log audit strict moderate : No known vulnerabilities found. Les deux échecs précédents sont levés. Total 29/29 jobs terminés, 6/7 campagnes sur deux révisions distinctes. Aucun échec actuel. Ne pas extrapoler à la production ni à la totalité des traductions et de la voix. Restent B1, autres textes métier, revue esthétique privée, hôte vocal et appareil Android physique. Aucun merge, déploiement ou mutation PROD.

---

# 09/12/2026 — complément de clôture B5 release

Les deux échecs du run 48331704751 ont une cause commune confirmée par les logs : exceljs > unzipper 0.12.3, avis GHSA-2756-j7rr-9464, sévérité haute, corrigé à partir de 0.12.4. La branche active possède déjà 0.12.4 et la preuve B5 9/9. Comparaison des manifestes : dépendances directes identiques; différence de lockfile limitée à neuf lignes (unzipper et fs-extra transitive). Réemploi exact du lockfile actif, sans exclusion d'audit ni changement des scripts de release : a19f8e1e (override) puis 356541ae (lockfile). Aucun merge ni déploiement. Nouvelle qualification B5 attendue, aucun résultat revendiqué avant consultation de la CI. Sur 5acd51c1, registre et Security Core success, build/identité/B234 en cours, B1 en attente au dernier relevé.

---

# 09/12/2026 — WAR ROOM JOBLY : correction réelle et qualification élargie

Branche active vérifiée : fix/jobly-b1-freshness-20261201 (ff2f9c15 ancêtre, 701e51db checkpoint avant cette passe). Ne pas confondre avec release/jobly-20261207-reconciled, plus ancienne sur J’IA/langues. Correction CI sur cette dernière 9f9b0219 : B5 48331704751, 7/9 success, 2 failures (audit dépendances et régression XLSX/serveur). Pas de promotion de ce candidat; conserver la branche active comme base.

Corrections livrées sur branche active :
- 042a4abf : focus initial du dialogue J’IA, confinement Tab/Maj+Tab, restauration du focus à la fermeture; blocage des soumissions vides/en cours par formulaire et clavier; conservation IME et libellé accessible localisé.
- a53e31a2 : 22 libellés statiques des offres et candidatures en FR/EN/AR/PT/ES/SW, soit 132 entrées; dates et nombres selon locale; aucune modification des permissions, données serveur ou actions métier.
- 5acd51c1 : deux nouveaux tests de régression statiques (focus/submit et parité/traduction des listes). Pas de prétention à une recette navigateur physique ou de validation linguistique native.

Preuves GitHub consultées directement : B5 48328555042 9/9 success sur 75400b02; voix 48329030033 1/1; build 48329029833 4/4; B1 48329030336 19/19; B234 48329030136 13/13 sur a0472084. Nouvelle révision 5acd51c1 : B1 48332221070, B234 48332220802, build 48332220778, identité 48332220854, registre 48332220834, sécurité 48332220972 en file/en attente lors du relevé; résultats non acquis. Les nouveaux tests sont statiques, la recette clavier navigateur reste requise.

Restent : localisation des autres blocs (profil/CV, questionnaire, candidature préparée, résumés métier, données dynamiques); contrôle visuel et écoute FR/EN sur hôte cible, revue privée esthétique, Android physique. B5 technique acquis sur ancienne révision active uniquement, preuve de release et intégration main distinctes. Aucune migration PROD, fusion main, déploiement ni publication de médias privés.

---

# 09/12/2026 — preuve B5 verte et suivi de la passe de clôture

75400b02 : B5 48328555042 SUCCESS, 9/9 jobs (médias/propriété Gmail, sécurité métier, exploitation, paiements/SMS, audit dépendances, deux qualifications SQL isolées, préflight schéma réel lecture seule, compatibilité XLSX/serveur compilé). Multilingue 48328554997 SUCCESS, voix 48328554898 SUCCESS, Identity V2, registre et sécurité SUCCESS. Build 48328555348 FAIL sur assertion responsive statique de l'ancien libellé français, corrigée dans a0472084 : assertion copy.nav et contrôle des six libellés, exigences de taille/scroll inchangées. B5 non relancé sur a0472084 (modifications du provisionnement de voix et test responsive, pas de code métier B5).

Campagnes techniques a0472084 au relevé :
- JIA timed voice — runtime integration 48329030033 : success
- JOBLY B1 — qualification parallèle 48329030336 : pending
- JOBLY B2 B3 B4 — qualification simultanée 48329030136 : pending
- Jobly CI — Typecheck & Build 48329029833 : in_progress
- JOBLY Identity V2 — flag-on UI isolation 48329029850 : in_progress
- Verify Africa source registry 48329029901 : success
- Jobly Security Core — isolated migration tests 48329029763 : success

Pas de déclaration de clôture intégrale : B5 technique vert et acquis de la reconstruction/visibilité conservés ; restent textes métier hors dictionnaire, revue esthétique privée, installation et vérification sur hôte cible, test audiovisuel sur appareil réel. Aucun déploiement, aucun changement de gate, aucun asset sensible publié.

---

# 09/12/2026 — préparation d'exploitation vocale et qualification finale

Révision 75400b02 : campagne multilingue 48328554997 SUCCESS, registre SUCCESS, B5 48328555042 effectivement déclenchée; campagnes générales et voix en cours au relevé. Assertion responsive adaptée au libellé copy.nav (parité des six traductions, français exact, contrôles tactiles inchangés). Provisionnement reproductible du helper eSpeak NG sur Linux : script de compilation et tests réels avant installation atomique, réutilisé par CI. Nouveau test sur six WAV non silencieux, piste bornée et retour neutre avec contrôleur ; ce test ne mesure pas la qualité d'écoute ni la latence physique. Protocole de revue privée et activation documenté dans docs/JIA-360/FINAL-REVIEW-RUNBOOK.md. Aucune modification des manifests, aucun média sensible publié, aucun hébergement configuré, aucune validation esthétique ou sur appareil déclarée. Nouvelle CI à relever ; B5 en cours sur 75400b02, la modification suivante n'altère pas le métier B5. Les textes métier hors dictionnaire restent un périmètre résiduel.

---

# 09/12/2026 — mise au vert : conversation six langues et relance B5

Base ff2f9c15 : 6/6 SUCCESS ; B1 19/19, B2/B3/B4 13/13 et E2E 50/50, 43/43, 35/35, nettoyage 3/3. Graphique 8cad8dcf reconstruction 48321469847 SUCCESS, 46 Python/19 runtime, mouvement visible 8,0284 % pixels, structure sans erreur. Voix et langues sur 97c6cf1f : SUCCESS. Nouvelle passe : 52 libellés conversationnels par langue, 3 suggestions par langue pour modes étendus, statut, menus, composeur, historique, aide, autorisation, accessibilité et format horaire localisé. Les suggestions remplissent le champ, sans exécuter d'action. Direction RTL limitée au dialogue, corps de messages dir=auto. Les contenus métier historiques des blocs workspace et erreurs backend restent à auditer. B5 : déclenchement étendu aux modifications du test d'authentification et de l'i18n/J’IA ; aucun contrôle retiré. Nouvelle CI à relever. Réserves visuelles humaines, activation hébergée du binaire et appareil physique non validées ; aucune publication des médias dérivés, aucun déploiement ni changement des gates.

---

# 09/12/2026 — correction de la recette transversale après localisation

Sur 97c6cf1f, multilingue, voix, sécurité et registre verts. Identity V2 48322558039, build 48322558072 et B5 48322558076 ont échoué sur la même assertion statique de scripts/authentication-flow-regression.test.mjs ligne 29 : bouton de retour de récupération compté 0 au lieu de 1, car le test cherche translations[lang].backLogin alors que l'interface utilise translations[displayLanguage].backLogin. Inspection : bouton unique, type=button, disabled busy, effacement du message et retour login conservés; alerte assertive unique intacte. Correction de l'assertion exacte (aucun affaiblissement), ajout preuve du fournisseur et des quatre traductions backLogin non vides. Nouvelle CI à relever, ne pas déclarer ces campagnes vertes avant résultat. La recette J’IA 48321469847 est verte et non modifiée. Aucun changement de politique de connexion.

---

# 09/12/2026 — preuves de clôture technique conjointe, bilan de passe

J’IA : 8cad8dcf, reconstruction 48321469847 / job 148364846456 SUCCESS. 46 tests Python et 19/19 tests runtime. 14 maillages, 38 os, 13 morphes visage et 13 cou. Contrat GLB : zéro erreur. Placement corrigé en amont, minimum de points mobiles dégagés des pièces du corps 0/80 -> 80/80 sur les six configurations, translation 1,05714 largeur d'épaules (proportion non certifiée), distance médiane au torse 0,47910 -> 0,13352 largeur d'épaules. Scène complète : neutre -15° 68/80, 0° 77/80, +15° 80/80 ; ouvert -15° 73/80, 0° 80/80, +15° 80/80. Occultation résiduelle par visage lui-même seulement, aucune par vêtement. Différence pixel de 8,0284%, déplacement mandibule 0,0622775 largeur visage, visibleMotionQualified=true. Gate structurel et mouvement visible verts. Pas de preuve de ressemblance, proportions, qualité esthétique, continuité de toutes surfaces, fluidité physique ni synchronisation audio sur appareil réel. Le candidat reste privé/éphémère et releaseReady=false. Aucun changement des manifests d'activation ni déploiement.

Langues : 97c6cf1f, 48322558135 / job 148368775163 SUCCESS, 6/6 tests dédiés (54 pays, six langues actives, parité 436 clés / interpolation, garde read-only, entrée six langues). Quatre packs d'entrée complets sur les 46 clés préexistantes, 25 messages et quatre cartes chacun, 30 libellés additionnels dans les six langues, cadre auth localisé. 80 autres entrées différées. Le dernier 9/9 global est celui de 486c9424, pas de la présente révision. Les textes backend/hors dictionnaire, onboarding, écrans dédiés et RTL intégral ne sont pas certifiés. Pas de prétention à une couverture totale de l'interface ni validation linguistique native. Voix six profils synthétiques qualifiés sur précédente révision; fournisseur non provisionné en production.

Campagnes de la révision 97c6cf1f au relevé :
- Verify Africa source registry 48322558081 : success
- JOBLY B1 — qualification parallèle 48322558011 : pending
- JIA Africa — multilingual foundation 48322558135 : success
- JOBLY Identity V2 — flag-on UI isolation 48322558039 : failure
- Jobly Security Core — isolated migration tests 48322558050 : success
- Jobly CI — Typecheck & Build 48322558072 : in_progress
- JOBLY B2 B3 B4 — qualification simultanée 48322558308 : in_progress
- JIA timed voice — runtime integration 48322558244 : success
- JOBLY B5 — préparation production 48322558076 : failure

Décision de clôture : acquis techniques ci-dessus verts, chantier linguistique en qualification globale et A04 non clôturée tant que les preuves de validation visuelle humaine, voix réelle hébergée et appareil physique manquent. A05 non déclarée terminée. Aucune autre solution modifiée.

---

# 09/12/2026 — six langues actives : extension à l'accueil et à l'authentification

Base 486c9424 : 9/9 SUCCESS, six dictionnaires centraux de 436 clés. Correction graphique 8cad8dcf publiée indépendamment. Ajout de quatre packs de 46 libellés d'entrée (184), 30 libellés complémentaires dans six langues (180), 25 phrases tournantes par nouveau pack (100), quatre cartes éditoriales par pack (32 titres/descriptions), cadre d'authentification (40 chaînes). Sélecteur de six langues avant connexion, réutilisation du fournisseur i18n, langue historique FR/EN conservée pour les mécanismes existants. RTL limité au cadre d'entrée. Test parité et inventaire ajouté. Aucune règle d'authentification ni donnée métier changée. Restent messages backend, onboarding historique, écrans dédiés d'activation/récupération, textes hors dictionnaire ailleurs, RTL global et revue par locuteurs. Ne pas déclarer traduction exhaustive ni disponibilité de l'avatar en production. Recettes à relever.

---

# 09/12/2026 — clôture conjointe J’IA / langues : correction de l'occultation

Révision 486c9424 : 9/9 campagnes SUCCESS (build 48317375583, Android 48317375169, voix 48317375290, multilingue 48317375226, registre, identité, sécurité et qualifications B1/B2-B4). Parité des 436 clés de chacun des six dictionnaires acquise. Révision 571d53ed : build/Android/identité/registre/sécurité/B2-B4 SUCCESS, B1 en cours au relevé; reconstruction 48318439820 / 148354121127 FAIL, structure GLB sans erreur, 14 meshes/38 os/13 morphes visage et cou, déplacement mandibule 0,062277 largeur visage mais 0/80 échantillons visibles au neutre et ouvert, vêtement masque 80/80, différence pixels 0. Cause précise : placement tête piloté par proximité torse, non dégagement col. Correction en amont de l'assemblage : hauteur minimale fondée sur enveloppe torse/chemise, marge 0,07 largeur épaules, recherche de translation bornée, contrôle de visibilité des triangles mobiles par rayons contre les huit pièces du corps sur neutre/ouvert et +/-15°. Préservation rigide du visage, aucune surface masquée, cou/cheveux/accessoires régénérés par pipeline existant. Recette finale scène entière étendue aux trois angles. Nouveau résultat non disponible au commit. Pas d'approbation visuelle ou de publication du candidat, pas de modification des gates humains/appareil. La passe linguistique d'accueil est indépendante et doit être qualifiée sur son propre commit.

---

# 09/12/2026 — A04 : raccord du candidat graphique au contrat runtime

Base graphique eda8b61d : 7/7 SUCCESS, reconstruction 48314784690 job 148341179046, 46 tests, 14 meshes/38 os, 13 morphes, deux mains fermées 1 composante chacune (13922/15520 sommets après recollement audit UV, zéro arête non-manifold et frontière), 30 mobilités et 16 cas mandibulaires / 13 contacts / écart max 0. 7 rendus 768 valides, gros plans acceptés à facteur 1,8 (couverture 0,7993); métriques jaw_neutral et jaw_open identiques donc visibilité du mouvement non démontrée. Base linguistique 486c9424 : voix et multilingue SUCCESS, 6 dictionnaires 436 clés chacun. Nouveau mandat exclusif J’IA : rôles architecture runtime 3D, rigging/morphs, qualification audiovisuelle. Export GLB privé 14 meshes/38 os avec noms contractuels visage/yeux/coiffure/vêtement/accessoires/cou; contrôle structurel strict (13 morphes du visage et du cou, skin, textures PBR), sans modifier release/runtime manifest ni publier le candidat. Renderer applique la même pose aux deux surfaces (visèmes bornés, retour neutre, expression isolée hors parole, reduced motion). Recette du GLB réellement exporté, raycasts des triangles faciaux mobiles en scène complète et comparaison des pixels de deux images à caméra identique; échec explicite si mouvement non visible. Pas de conclusion esthétique automatique, pas d'activation du rendu non approuvé. Recettes à relever ; visual review, géométrie globale, vraie lecture audiovisuelle sur appareil, provisionnement vocal et droit de publication restent à vérifier. A04 ouverte, A05 non engagée, aucun déploiement.

---

# 09/12/2026 — clôture de la parité du dictionnaire central des six langues

Mandat : finaliser AR/PT/ES/SW (six langues actives, 80 autres entrées différées). Dictionnaire de référence FR : 436 clés, 78 déjà traduites par pack. Ajout de 358 traductions par pack, 1 432 nouvelles chaînes; quatre packs statiques complets de 436 clés (1 744 traductions), raccord direct sans repli silencieux vers FR/EN pour les clés centralisées. Contrôles de construction : inventaire 436 clés uniques, valeurs non vides, préservation des variables d'interpolation. Recette CI étendue à la parité des six dictionnaires et des variables. Les 14 libellés du sélecteur et de la dictée sont également disponibles dans les six langues, direction RTL limitée à ces contrôles. Traductions rédigées, pas validées par des locuteurs natifs. Ne pas assimiler la parité du dictionnaire central à la traduction de tous les textes hors dictionnaire (notamment accueil/authentification et surfaces conversationnelles historiques) ; audit et migration de ceux-ci, RTL global et tests réels restent à faire. Aucune modification du moteur vocal, aucun déploiement, chantier graphique indépendant.

---

# 09/12/2026 — reprise graphique après arbitrage linguistique

Recette 48308287735 / job 148318363136 : échec précis sur le rendu jaw_neutral après génération effective de 5 images précédentes et franchissement des assertions de fusion des mains, des 30 articulations et des 16 cas de contact mandibulaire. Les valeurs de couverture/contraste n'étaient pas enregistrées, donc la cause exacte du rejet visuel n'est pas démontrée. Correction ciblée : lecture pixels par foreach_get, mesures agrégées de taille/finis/couverture/contraste, recadrage élargi borné uniquement pour les deux gros plans de la mâchoire, mêmes angles, aucune surface masquée, mêmes seuils, même définition 768. Échec conservé si aucune tentative ne satisfait les seuils. Aucune prétention de réalisme ni de soudure globale ; aucun média privé publié. Nouvelle CI graphique à relever. Périmètre linguistique six langues actives enregistré par 5eeae0c0 ; 80 entrées différées. Pas de déploiement.

---

# 09/12/2026 — arbitrage utilisateur : six langues actives, extension différée

Base 53745f0c : 7/8 campagnes SUCCESS (Typecheck & Build 48313341958, Identity V2, B2/B3/B4, Security, Afrique, multilingue 48313341913, voix 48313341957), B1 48313342039 en attente au relevé. Décision : FR/EN/AR/PT/ES/SW uniquement pour l'activation actuelle ; 80 entrées supplémentaires restent dans le registre des 54 pays mais hors périmètre de clôture immédiat. Sélecteur filtré sur six, API Brain rejette les langues différées, dictée configurée sur locale vocale (micro volontaire, service navigateur éventuellement distant, texte à vérifier), synchronisation des choix FR/EN avec l'ancien socle, nettoyage des actions en attente à la bascule, confirmation désactivée en contexte étendu, traductions identiques répétées autorisées. Test de non-régression dédié ajouté. 312 traductions AR/PT/ES/SW et six profils de synthèse déjà qualifiés en CI ; pas de garantie de traduction intégrale, fidélité d'écoute, dictée réelle, disponibilité hébergée ou synchronisation labiale physique. Ces preuves restent distinctes de l'arbitrage produit. Aucun déploiement. Reprendre ensuite le chantier graphique : 48308287735 échec rendu jaw_neutral, après 5 rendus; cause exacte du rejet image à isoler. Aucun autre projet modifié.

---

# 09/12/2026 — enrichissement des packs d'interface AR/PT/ES/SW

46 clés supplémentaires par pack, couverture ciblée navigation, statuts candidatures, erreurs, réglages, présence J’IA. 78 clés par langue, 312 traductions nouvelles au total (contre 128 initiales). Les quatre packs restent partiels ; textes hors dictionnaire et relecture humaine non qualifiés. Ne pas présenter la traduction intégrale des 86 langues comme terminée. Les commits 51502c1c et 599e2865 portent le raccord vocal et la dictée. Recettes à relever.

---

# 09/12/2026 — JOBLY : six profils vocaux et conversation multilingue

Base 01dd600b : registre 48311837731 SUCCESS 3/3 ; voix 48311837741 SUCCESS 5/5. Commit 51502c1c : profils féminins synthétiques AR/PT/ES/SW en plus de FR/EN, même flux WAV/phonèmes, contrôle du profil au serveur/client et repli local. Source moteur : https://github.com/espeak-ng/espeak-ng/blob/master/docs/languages.md ; qualité et version installée à vérifier. Raccord des six profils à J’IA et dictée volontaire dans les échanges étendus (reconnaissance navigateur selon langue, transcription révisable, pas d'envoi automatique), commandes vocales historiques désactivées en contexte étendu. Prompt système fournisseurs : cible validée par registre et priorité à la traduction, lecture seule. Préférence interface/assistant raccordée et synchronisée entre onglets. Recettes à relever ; 86 entrées conversation/traduction expérimentales, qualité non certifiée. 80 entrées sans TTS synchronisé ; interface encore partielle, RTL intégral non qualifié, ASR réel/écoute native/provisionnement restent ouverts. Aucune production ni autre application modifiée. Graphique hors périmètre ; recette 48308287735 en échec, non modifiée.

---

# 09/12/2026 — JOBLY : fondation linguistique panafricaine

Mandat : étendre traduction et J’IA aux langues des 54 pays, architecture réutilisable NAXA. Registre de découverte 54 codes pays et 86 entrées linguistiques (sélection non exhaustive, pas un inventaire légal ; CLDR https://www.unicode.org/cldr/charts/50/supplemental/territory_language_information.html ; UA https://au.int/fr/apropos/langues). 6 langues prioritaires FR/EN/AR/PT/ES/SW. 32 clés UI par nouvelle langue (128 traductions ajoutées, revue locuteurs non faite), affichage partiel avec repli FR/EN, format Intl. Sélecteur dans panneau J’IA (pays indicatif, langue indépendante, mode traduction/conversation), arabe en direction automatique du texte, choix non FR/EN en texte. Route existante authentifiée/consentement/écosystème vérifiés, nouvelle branche multilingue lecture seule avant cognitive cycle ; pas de contexte compte ou action proposée, réutilisation orchestrateur déjà existant, maximum deux tentatives, pas de faux résultat déterministe. Pas de garantie de qualité fournisseur par langue, pas d'appel tiers additionnel automatique : traitement seulement quand utilisateur envoie son texte. FR/EN vocal déjà implémenté, nouvelles voix/ASR non qualifiées et pas de commande métier multilingue pour l'instant (garde financier FR/EN à étendre avant activation). Sélection locale de l'interface partielle, langue conversation réinitialisée changement compte. Pas de déploiement, pas de modification d'autre application. Recettes contrat à relever et validation locuteurs / packs complets / voix par langue restantes. Le chantier graphique est indépendant.

---

# 09/12/2026 — J’IA : deux profils vocaux féminins FR/EN

Base 73c88a48 : campagne vocale 48309023854 / job 148320920509 SUCCESS, 3/3 tests (vraie synthèse FR/EN, horloge, annulation). Décision utilisateur : deux voix féminines distinctes, sélection selon langue JOBLY. Profil FR jia-fr-female-v1 (fr+f3), EN jia-en-female-v1 (en-us+f3), cadence 155 mots/min, pitch 53, range 55; choix eSpeak NG explicitement paramétré, échec plutôt que retour implicite au profil masculin. Identifiant de profil attesté par helper et vérifié au serveur/client avant lecture, même horloge phonétique. Repli navigateur : voix locale de même langue, préférence pour profils féminins connus, voix locale non classifiée possible si aucune connue; si aucune voix locale correspondante, texte seul. Aucun envoi à fournisseur TTS tiers. Annulation à la bascule de langue. Tests additionnels de profil/langue et rejet de piste incompatible. Le timbre eSpeak reste synthétique, caractère naturel/chaleureux non certifié, pas de clonage ni nouvelle offre payante; validation d'écoute et provisionnement binaire en hébergement encore nécessaires. CI indépendante à relever, chantier graphique non modifié. Pas de production activée.

---

# 09/12/2026 — intégration vocale JOBLY, chantier indépendant de la finition graphique

Révision graphique 4704cd5c et sa recette 48308287735 laissées intactes. Voix : raccord du fournisseur eSpeak NG réel au runtime JOBLY : helper PCM WAV + événements phonétiques même synthèse (stdin, pas de shell), route POST authentifiée et no-store, limites taille/durée/concurrence, délai 8s, activation explicite JIA_TIMED_VOICE_BINARY (chemin absolu d'un binaire provisionné). Pas de texte/audio persisté ni envoyé à un tiers. Adaptateur client basé sur currentTime du lecteur HTMLAudio, annulation des requêtes/lectures périmées, retour neutre hors piste, secours Web Speech sans faux visèmes; propagation aux présences flottantes, guidage et panneau conversation. Arrêt au changement de compte/mode, arrêt explicite et démontage. Nouvelle campagne indépendante FR/EN avec vraie synthèse et test de contrôleur. Aucun changement de gate graphique, aucune production activée. Provisionnement binaire/librairie/voix, conditions de licence eSpeak NG, test navigateur réel et appareil physique restent requis; Vercel ne possède pas automatiquement ce binaire. Hors ligne : secours Web Speech selon disponibilité locale, pas de promesse de TTS offline sur tous appareils. A04 ouverte; nouvelle CI à relever.

---

# A04 — continuité de surface et finition visuelle, deux réserves prioritaires — 09/12/2026

Base 7b38ff7d : 7/7 SUCCESS, reconstruction 48301749005 job 148295574918. 46 tests, 24 meshes/38 os, 13 morphes, 8 rendus 512, PBR authored 3 canaux, 2 yeux indépendants. Pire médiane racine doigt/paume (largeur visage) 2,04851 -> 0,07512 (-96,33%); contact neutre mâchoire validé, cou médiane 0,09733 contre 0,12036. Aucune preuve de surface soudée ou de réalisme humain.

Intervention ciblée : candidat privé de finition issu du GLB graphique vérifié, fusion volumétrique des 5 doigts et paume par main, ponts localisés aux racines, lissage limité, transfert des poids sources normalisés (4 influences), UV et matériaux conservés/réutilisés, topologie fermée à une composante exigée avant/après réimport, 30 mobilités et suivi coude, 38 os. 14 meshes attendus (24 moins dix par fusion des deux groupes de six). Cou : transfert des 13 morphes à la jonction des 13 repères mandibulaires, décroissance vers le col, 16 cas (neutre, 13 morphes, deux combinaisons) contrôlés sur surfaces évaluées après réimport, seuil 1e-5; préservation stricte du visage. Sept rendus 768 ciblés, frontal +/-15, mains et cou neutre/ouvert. Il s'agit d'une vraie tentative de continuité de maillage des mains et de contact dynamique mandibulaire; pas de soudure visage/cou/torse, pas de garantie d'absence d'intersection ni de réalisme humain. Ne pas publier les images/GLB dérivés des références. Le workflow efface les sorties; validation esthétique humaine non disponible depuis les journaux. A04 reste ouverte, A05 non engagée. Voix runtime et appareil physique hors mandat de cette passe, gate inchangé. Nouvelle CI à relever.

---

# A04 — intervention corrective de livraison : placement des doigts et raccord mandibulaire — 09/12/2026

Base fa723941 : reconstruction 48300202275 job 148290148547 SUCCESS (46 tests, 24 maillages, 38 os, 13 morphes, 8 rendus, deux yeux indépendants, 3 canaux PBR authored); 6/7 campagnes SUCCESS, B1 en cours au relevé. Le diagnostic des raccords révèle un défaut majeur : racines des doigts médianes 0,53 à 2,05 largeurs de visage, cou/visage médiane 0,12036. La CI verte ne valide pas cette géométrie. Ne pas déclarer une clôture graphique sur ces seuls contrôles.

Correction structurelle : supprimer la mise à l'échelle fondée sur les extrémités décoratives des os importés par Blender, utiliser les distances réelles entre têtes articulaires et les ratios mesurés, ajustement individuel des dix doigts sur les surfaces des paumes, racines légèrement insérées, contrôle numérique de contact après réimport et conservation des mouvements/rig. Raccord du cou : arc frontal fondé sur les 13 repères mandibulaires réels et recollé aux sommets du visage exporté; arrière et transition vers torse authored, contrôle de contact neutre après GLB. Pas de prétention de soudure topologique, collision/expressions de raccord non certifiées. Pas de nouvelles hypothèses de fidélité ou de publication privée sur dépôt public. Maintien de toute la recette graphique (24 meshes/38 os, 13 morphes, PBR authored, 8 rendus), voix runtime hors passe. La qualification humaine et physique ne peut pas être remplacée par des tests de rendu. A04 ouverte jusqu'aux résultats et revue autorisée, aucune autre application ni production modifiée.

---

# A04 — suivi finition et yeux indépendants — 09/12/2026

Base 7509a963 : 7/7 SUCCESS, graphique 48298460437 job 148284024901. 46 tests, 13 morphes, 17+3+6 rendus, 22 meshes/38 os, 109 composants cheveux et 4 lunettes restaurés, 11 UV ajoutées, atlas 1024 préservé, 3 canaux PBR sérialisés (normal/rugosité authored, non mesurés), invariance visage/tenue et mouvement tête/accessoires. Gap labial max 3,332e-8; aucune régression constatée. Visuel humain non qualifié.

Nouvelle passe : 2 yeux indépendants expérimentaux ajustés aux coins et paupières observés, volumes sphériques avec matériaux sclère/iris/pupille authored, pas de réutilisation d'ancien visage, teinte non validée. 24 meshes/38 os attendus, contrôle du suivi tête après export, maintien des 13 morphes et de l'atlas. Huit rendus 512 prévus dont clignement bilatéral et sourire; pas de validation de fermeture paupières, occlusion ou qualité par simple rendu. Mesure agrégée des distances racines des 10 doigts / paumes et bas visage / cou (normalisée à largeur visage) pour cibler le futur raccord; aucune soudure ni certification anatomique. PBR mesuré, latéralité anatomique, raccord vocal runtime et qualification humaine/appareil restent ouverts. Aucun média publié, aucun déploiement, aucun changement de gate releaseReady=false. A04 ouverte, A05 non engagée. Nouvelle CI à relever.

---

# A04 — passe de finition graphique : look-dev, coiffure, accessoires — 09/12/2026

Base ec03cdce : 7/7 SUCCESS, reconstruction 48249887185 job 148117373892, 43 tests, 20 maillages/38 os, 13 morphes, 17+3 rendus, fermeture géométrique labiale max 3,332e-8, index et cou proxy mobiles, adaptateur phonétique FR 32 cues / EN 24 cues sur synthèse réelle. Conserver ces acquis.

Mandat finition : réutilisation du GLB intégré et de l'atlas photo existant, conservation du base color et de la géométrie/morphes après réimport; normal faible amplitude dérivée du microcontraste photo (hypothèse de look-dev, pas normal mesurée) et roughness non métallique authored, contrôles des 3 canaux PBR effectivement sérialisés; palette peau échantillonnée sur joues, harmonisation buste/mains/cou, lissage et UV manquantes. Trois tests synthétiques des maps. Coiffure historique (109 composants cap+tresses) et lunettes (4 composants) récupérées depuis blob historique épinglé, sans ancien visage; ajustement cap aux proportions du visage et lunettes à la ligne des yeux observée, regroupements indépendants attachés à JIA_HEAD. Pas de validation esthétique du placement, yeux indépendants et surfaces anatomiques non certifiés. Six rendus privés 512px : frontal +/-15, gros plan, lunettes retirées, variante couleur vêtement. Vérifie invariance visage, morphes, texture source et mouvement accessoires après réimport. Aucun asset/media publié, aucune approbation artistique automatique, aucun changement du release gate. Les cartes PBR sont authored, pas mesurées; pas de prétention de photoréalisme ni de raccord de peau soudé.

Recettes nouvelles à relever. A04 reste ouverte jusqu'à validation des raccords, des yeux et des apparences par revue visuelle et preuve physique; branche de travail uniquement, A05 non engagée. Fournisseur vocal runtime hors périmètre de cette passe graphique.

---

# A04 — intégration sur squelette commun et contrat phonétique réel — 09/12/2026

Base 175128a1 : 7/7 SUCCESS, reconstruction 48246138220 job 148104975253. 43/43 tests, 10 doigts/32 os et ancres, 30/30 mobilités isolées, index isolé, 9/9 entrées matériaux/UV, 13 morphes/17 rendus, contact labial max 3,332e-8. Voix eSpeak FR 32 événements/2603 ms, EN 25/2301 ms, horloge de la synthèse vérifiée. Placement du cou sans amélioration (médiane 0,47910 largeur épaules), donc abandon de la simple translation comme stratégie de jonction.

Passe d'intégration : laboratoire privé sur les GLB déjà qualifiés, transfert des 30 os de doigts vers les poignets du corps, préservation des 8 os existants, transformation par axe et échelle de paume, réutilisation des matériaux; index nommés JIA_INDEX_L/R, test de suivi du coude, isolation index et conservation des 13 morphes après réimport. Anciennes mains conservées comme paumes provisoires, labels et raccord des surfaces non qualifiés. Cou : proxy de jonction pondéré tête/racine, construit entre bas visage et zone du torse la plus proche; contrôle de mouvement sans fuite aux autres parties, pas de fermeture anatomique prétendue. Recette de 20 meshes / 38 os et trois rendus privés du personnage intégré (-15/0/+15), aucune image publiée ni validation artistique automatique. PBR complet reste ouvert, matériaux source réutilisés sans carte inventée.

Voix : transfert d'événements réels de la synthèse eSpeak vers le nouvel adaptateur TypeScript phonemeTrack puis visemeAt existant, tests FR/EN avec ordre temporel, fermeture bornée et retour au neutre, aucun service payant, aucune modification de la voix utilisateur. Mapping grossier, raccord au lecteur audio de production et fidélité visuelle non qualifiés. Nouvelle recette à relever, gate releaseReady=false, A04 ouverte, A05 non engagée, 9/15 passes exécutées. Aucun autre projet ou déploiement modifié.

---

# A04 — correction résiduelle : rig doigts, placement, apparence et horloge phonétique — 09/12/2026

Base documentaire e95dfabc / code 974f18c4 : 7/7 campagnes vertes, 43 tests, 13 morphes, 17 rendus, contact labial géométrique après réimport max 3,332e-8 (seuil 0,005), marge 0,14404265. 20 segments mesurés par label, assemblage 9 meshes / 8 joints. Aucun de ces acquis révoqué.

Nouvelle passe : (1) export privé des ratios médians de train déjà ajustés, jamais logués; laboratoire Blender de doigts à géométrie tubulaire stylisée, 5 chaînes de 3 os par main, deux ancres paume, poids aux anneaux partagés, réimport GLB, 30 tests individuels et isolation index en pose de pointage. Pas de surface anatomique validée, pas de latéralité confirmée, pas de raccord mains-corps. (2) recherche bornée de translation rigide du visage (<=0,35 largeur épaules), comparaison de distance médiane bas visage/torse et limite verticale; aucune déformation des morphes, maintien recette d'isolation, pas de jonction anatomique revendiquée. (3) contrôle des entrées matériaux/UV sur les 9 meshes assemblés après export; ne constitue pas du PBR complet. (4) preuve expérimentale de fournisseur temporel réel via eSpeak NG local FR/EN, API espeakEVENT_PHONEME sur même synthèse PCM, validation de durée/ordre/bilabiales, classification grossière; aucune modification de la voix produit, pas d'intégration runtime ou de validation audiovisuelle. Dépendance Ubuntu libespeak-ng-dev/espeak-ng ajoutée pour laboratoire uniquement; API officielle speak_lib.h, licence et qualité de voix à examiner avant distribution. (5) relance des recettes existantes, sorties GLB/ratios privées et supprimées; aucune qualification physique ou humaine automatisée.

Résultats de cette révision à relever; les cinq chantiers restent ouverts tant que preuve finale manquante : surface/latéralité/connexion doigts, raccord cou, PBR, voix runtime, revue physique et visuelle. A04 ouverte, A05 non engagée, 9/15 passes exécutées. Candidat release bloqué, aucune autre application modifiée, aucun déploiement.

---

# 09/12/2026 — Check final CI 974f18c4 et continuité A04

Révision de code qualifiée : 974f18c43068657a85dbd114af373b6daa8ebfa6. 7/7 campagnes push SUCCESS : reconstruction 48242581663 (job 148093035452), B1 48242581615 (19/19 jobs SUCCESS, Auth réelle LOT-01/17 compris), B234 48242581576 (13/13), Web 48242581571, Security 48242581578, Identity 48242581549, Africa 48242581651. Aucun runner de cette révision en cours, aucun échec. Le checkpoint documentaire b564128a (Statut.md seul) indiquait B1 encore en cours; ce relevé le supersède. Pas de relance CI nécessaire pour ce checkpoint documentaire.

JIA : 43/43 tests, 96 photos/20 vidéos, 2596 frames/2543 utilisables, 13 morphes et 17 rendus vérifiés. Retopologie expérimentale retenue : suppression des 18 triangles reliant les lèvres, tous les sommets source utilisés, connectivité conservée, zéro arête non-manifold, frontières régulières (36 -> 56 arêtes de bord). Surface subdivisée 1816 sommets. Gap maximal avant 0,02480770165, après 0 en calcul, 3,33200094e-8 au réimport GLB (RMS 2,93070804e-8), seuil 0,005 satisfait. Marge enveloppe visèmes après réimport 0,14404265 (>0,10), ouverture conservée 0,02778579; 13 morphes sans retournement ni quasi-effondrement. Fermeture géométrique sur 9 paires labiales VERT dans le laboratoire, PAS certification artistique, étanchéité anatomique ni absence de collisions. Pas de publication de modèle.

Mains : 202/316 images avec détection, 11 avec deux mains. Ajustement 20 segments par label détecteur, Left 81 train/17 holdout erreur médiane 5,60 %, p90 16,88 %, Right 20 train/3 holdout médiane 4,69 %, p90 13,92 %. Labels non confirmés anatomiquement, faibles sources holdout Right, rig/pointage non qualifiés. Assemblage : 9 meshes, 8 joints, 13 morphes conservés, isolation bras-visage et tête-corps, tête mobile. Proximité bas visage/torse médiane 0,47910, max 0,52337 en largeur d'épaules; raccord anatomique non validé.

Reste A04 : rig anatomique des mains et pointage, raccord du cou et proportions, PBR et apparences, véritable fournisseur de visèmes temporels, revue visuelle (dont lèvres et contours) et appareil physique. Fermer uniquement le sous-contrôle numérique des lèvres. A04 non clôturée; 9/15 passes exécutées, A05 non engagée; gate releaseReady=false. Aucun déploiement, aucune autre application modifiée. Prochaine priorité : rig mains, raccord anatomique, apparences, fournisseur vocal et qualification réelle en bulk sur les acquis; éviter toute régression de la fermeture géométrique.

---

# 09/12/2026 — Reprise JOBLY : preuves CI 974f18c4

Campagnes push : 6/7 SUCCESS, B1 48242581615 en cours (18/19 jobs SUCCESS, seul LOT-01/17 Auth réel et navigateur public en cours). B2/B3/B4 48242581576 : 13/13 SUCCESS. JIA 48242581663 job 148093035452 : 43 tests, 13 morphes, 17 rendus ; ouverture expérimentale sélectionnée, gap max après réimport 3,332e-8 contre 0,02480770 avant correction, sous seuil 0,005. Fermeture géométrique validée uniquement ; revue visuelle et collision non certifiées. Mains : 20 segments, erreur médiane holdout labels Left 5,60 %, Right 4,69 %, 17/3 sources holdout ; rig et latéralité non qualifiés. Assemblage : isolation tête-corps validée ; distance médiane/max bas visage-torse normalisée 0,4791/0,5234, jonction anatomique non qualifiée. PBR, synchronisation vocale réelle et revue visuelle/physique restent ouverts. A04 ouverte ; aucune certification globale, aucun déploiement ni modification autre application. Prochaine priorité : qualification Auth réelle, puis jonction anatomique et rig des mains sans relancer les campagnes déjà vertes sans motif.

---

# A04 — reprise corrections jaunes : ouverture labiale et références anatomiques — 09/12/2026

Base 604d0ade : 7/7 SUCCESS, reconstruction 48236087277 job 148071416070, 40 tests, 13 morphes, 17 rendus, 8/8 UV et matériaux, 9 meshes et 8 joints sur squelette commun, transformation et morphes conservés, isolation bras-visage et mobilité tête validées. Un mesh non lié au squelette à chaque import expliquait le rouge précédent. 202/316 images avec main détectée dont 11 avec deux mains. Gap RMS 0,01835750, max 0,02480770, seuil 0,005 non atteint. 9 arêtes appariées, 17 transversales, 18 triangles mixtes sur ouverture.

Intervention : variante de retopologie expérimentale ciblant les triangles mixtes, conserve sommets neutres et UV des faces restantes; garde connectivité, usage de tous sommets, non-manifold et frontières, puis recherche de contact et sélection uniquement si RMS non aggravé et max amélioré d'au moins 5%, même marge 0,10 et même ouverture. Sinon retour au maillage déjà qualifié; trois tests synthétiques. Pas de garantie de collision ou revue visuelle. Contrôle du gap max après réimport en complément du RMS. Mains : réutilisation des landmarks monde MediaPipe, 20 segments normalisés à la paume, agrégation médiane par source et séparation train/holdout, mesure d'erreur relative, sans géométrie ni points privés publiés. Pas de rig doigt prétendu. Assemblage : diagnostic de proximité bas visage/torse normalisé à largeur épaules, isolation inverse tête-corps après réimport. Ne constitue pas une jonction anatomique. PBR, fournisseur temporel vocal réel, revue visuelle/physique encore non résolus; aucune texture artificielle, ni source vocale simulée. A04 ouverte, A05 non engagée, 9/15 passes exécutées. Résultats nouveau SHA à relever. Aucun déploiement, aucun média publié, aucune autre application modifiée.

---

# A04 — correction du rouge assemblage et vérification des alternatives — 09/12/2026

Base f1058c5a : 7/8 campagnes SUCCESS, B1 finalement SUCCESS, seule reconstruction 48234856102 job 148067290803 FAILURE. 39/39 tests, 13 morphes, 17 rendus, 8/8 UV/matériaux, 7 joints, 6/6 mobilités acquis avant échec. Erreur assembly_lab.py ligne 17 : Expected eight body meshes. Le précédent body_lab vérifie déjà les huit noms et leurs skins après réimport; l'assemblage comptait indistinctement tous les objets MESH. Cause exacte des extras non encore attestée. Correction : inventaire des huit noms contractuels et des meshes réellement liés au squelette, rejet des absents et des skinnés inattendus; ignore uniquement les meshes non liés, ne les sélectionne pas à l'export, rapporte leur nombre; même contrôle des neuf meshes après réimport. Ne pas diminuer les contrôles de transformation/morphes/mobilité. Recette à confirmer.

Lèvres : RMS 0,01835750 max 0,02480770, supportRelief 0 pas accepté; ne pas répéter l'optimisation aveugle. Diagnostic de topologie de l'ouverture (arêtes appariées et transversales, triangles mélangeant les deux lèvres), test synthétique; résultat déterminera si une retopologie locale est justifiée. Mains : branches distales non séparées aux quatre seuils, de façon symétrique; ne pas inventer de doigts sur cette base. Nouveau contrôle privé des références réelles via MediaPipe Hands déjà fourni avec la dépendance épinglée, photos et échantillons vidéo 2 Hz, intégrité SHA, couverture source distincte et holdout, uniquement agrégats. Labels du détecteur non assimilés à une latéralité anatomique vérifiée. Aucune reconstruction des doigts annoncée.

PBR réel, raccord cou et proportions, fournisseur de visèmes effectif, revue visuelle et appareil physique restent ouverts. A04 ouverte / A05 non engagée; 9/15 passes exécutées. Pas de modification du gate ni de production, aucune autre application, aucun média publié. Nouvelle CI à relever.

---

# A04 — war room follow-up : assemblage commun et contraintes locales — 09/12/2026

Base cad55e88 : 7/7 campagnes SUCCESS; reconstruction 48231390684 job 148055839238, 38 tests, 13 morphes, 17 rendus, 8/8 UV et matériaux, 7 joints et 6 mobilités. Mains 1202 sommets/2400 faces chacune, une composante fermée, zéro arête non-manifold. Gap RMS 0,01835923 max 0,02480770 seuil 0,005, 6 triangles et 13 poignées près de marge chemin fermeture, 2 triangles et 4 poignées près de marge enveloppe visèmes. Aucun échec CI, pas de validation artistique.

Revue contradictoire : réutilisation forte des deux GLB temporaires pour assemblage, faisabilité élevée du prototype mais calibration anatomique inconnue; fermeture locale plausible mais limitée par le maillage; doigts incertains (topologie fermée ne prouve pas les doigts); PBR réel dépend des données, aucune carte fictive; transport audio facile, fournisseur réel encore absent; validation physique dépend d'un asset approuvé et d'un appareil. Appréciations qualitatives, pas de pourcentages inventés.

Corrections groupées : (1) relâchement local du support autour des triangles proches de marge, hors poignées et zones fixes, aucun changement du neutre, uniquement si déficit diminue et garde 0,10 conservée, puis nouvelle recherche contact Pareto; test synthétique. (2) analyse géodésique distale des mains à quatre niveaux depuis les deux extrémités PCA, sans attribution anatomique inventée. (3) nouveau laboratoire d'assemblage privé : réutilise les deux GLB de cette CI, repère Y-up visage vers Z-up corps, échelle uniforme et placement provisoire sur épaules, rattachement tête au même squelette, vérifie 9 meshes/8 joints, 13 morphes préservés, isolation bras-visage et mouvement tête après réimport. Ne prouve pas raccord de cou, proportions sujet, coiffure, doigts, texture PBR ni fidélité. (4) transport optionnel des vrais cues jusqu'aux deux montages Ultra, seulement en parole active; test de contrat, aucun fournisseur ajouté ni fausse synchronisation. (5) recette privée dans workflow existant, aucun asset/média publié. Résultats nouveaux à relever, maintien gate candidat null/blocked et A04 ouverte; A05 non engagée, 9/15 passes exécutées. Aucune autre application ou production modifiée.

---

# A04 — brainstorming structurel : UV, topologie mains et contraintes labiales — 09/12/2026

Base f53b1ab8 : 7/7 campagnes SUCCESS (B1 48230105520, B234 48230105413, Web 48230105481, Identity 48230105453, Security 48230105462, Africa 48230105414, reconstruction 48230105487 job 148051512599). 37/37 tests, 13 morphes, 17 rendus, 8/8 matériaux source conservés, 7 joints, 6/6 mobilités après réimport. Gap RMS 0,01835923, max 0,02480770, marge 0,10007916 (export 0,10007179). Contact non atteint. Les 8 pièces source sont sans UV. Le rendement marginal de la recherche justifie une mesure structurelle avant de multiplier les tentatives.

Intervention : unwrap Smart UV des pièces réellement dépourvues de coordonnées, sans remplacer leurs matériaux; contrôle des UV finies, bornées, aires des triangles non nulles et nombre de triangles après réimport GLB. Pas de carte PBR fabriquée, pas de certification de chevauchement/qualité des coutures. Inventaire agrégé des deux mains (sommets, faces, composantes connexes, frontières, non-manifold), ne prouve ni doigts distincts ni pointage. Diagnostic séparé des triangles proches de la marge 0,11 sur trajet mouthClose seul et enveloppe visèmes, intersection avec poignées labiales; aucun seuil de sécurité modifié, aucune donnée géométrique individuelle publiée. Test synthétique supplémentaire. Recettes nouveau SHA à confirmer.

Les acquis restent valides. Aucun asset final, aucun matériau PBR réel supplémentaire, aucune jonction visage-buste ou articulation des doigts qualifiée. Visèmes réels, revue visuelle et appareil physique restent ouverts; A04 non clôturée, A05 non engagée, 9/15 passes exécutées. Aucun changement de production ni d'autre projet.

---

# A04 — revue contradictoire pluridisciplinaire et corrections groupées — 09/12/2026

Base 51f76453, run 48229300402 job 148048767279 SUCCESS : 35/35 tests, 13/13 morphes, 17/17 rendus, zéro retournement/quasi-effondrement pour les cibles isolées, 8 pièces/7 joints, 6/6 mouvements isolés après réimport GLB. Gap RMS 0,01840860 ; max 0,02482122 (seuil 0,005 non atteint), marge visèmes 0,10115288. Six campagnes SUCCESS et B1 en cours au relevé. Ces acquis ne sont pas révoqués.

Revue contradictoire par spécialité : géométrie — le déplacement symétrique des lèvres peut buter sur un seul côté, la grille de recherche devient asymétrique avec rayons et pas plus fins, pas de baisse du seuil ni marge et Pareto strict sans dérive cumulative ; deux tests ajoutés. Rig/PBR — la reconstruction from_pydata perdait réellement les slots de matériaux et UV source : copie des datablocks des 8 pièces, positions réassemblées, contrôle du nombre de matériaux et présence UV après export/réimport ; ce n'est pas un nouveau PBR ni une qualification artistique. Audio — l'adaptateur acceptait les pistes sans clé finale neutre et pouvait lever une exception sur des cues malformés : refus, test runtime. Aucun fournisseur de vrais visèmes connecté, Web Speech ne suffit pas. Revue UI/qualification — le gate schema 2 porte déjà sur face/±15° et contours visibles, absence de profil 90° n'est pas à elle seule un critère bloquant de release ; profilEvidenceGate reste diagnostic scientifique. Pas de modification du gate, de l'identité, des droits, du runtime candidat null, de la production ni des autres applications.

Résultats nouveau SHA à relever. Restent maillage/contours réellement visibles, contact labial, jonction visage-buste, doigts anatomiques, apparences et matériaux PBR réels, source de visèmes, revue humaine et appareil physique. A04 non clôturée, 9/15 passes exécutées, A05 non engagée. Ne pas annoncer toutes les passes vertes sans preuves; ne pas assimiler B1/B234 (qualification métier) à A01–A05 (Alpha).

---

# A04 — contre-audit des critères résiduels et qualification aller-retour — 09/12/2026

Base 5568c006 : reconstruction run 48228096668, job 148044749717 SUCCESS, 34/34 tests, 13 morphes, 17 rendus, 96 photos/20 vidéos, 2543/2596 images exploitables. Gap RMS joint 0,02067603 -> 0,01885972 ; maximum 0,02788796 -> 0,02543276, contact toujours hors seuil 0,005. Marge visèmes 0,1003381. Laboratoire buste : 8 pièces, 7 joints, mouvement isolé des deux mains avant export. Aucun doigt articulé, aucune apparence qualifiée. 5/7 campagnes SUCCESS, 2 en cours au relevé.

Correction : l'objectif labial protège désormais simultanément RMS et pire écart, grille de mandibule plus fine sans réduire la limite d'ouverture 85 % ni marge géométrique 0,10. Test de non-régression multi-critère. Buste : réimport du GLB réellement exporté dans scène vierge, contrôle des 8 meshes, 7 joints, poids rigides et 6 mouvements isolés (épaules, coudes, poignets), échec explicite si perte de skin ou dérive. Aucun changement au visage neutre, morphes observés, références, gate ni production. Résultats du nouveau SHA à vérifier; aucune clôture anticipée.

Jauge : 9/15 passes officiellement clôturées = 60 % global; A04 a des sous-chantiers techniquement avancés, pas 0 % d'implémentation. Restent contact labial, profils authentiques, maillage complet et jonction buste, véritables doigts, PBR et apparences, visèmes réels, revue visuelle et appareil physique. Ne pas présenter la recette technique comme validation artistique. A05 non engagé, aucune autre application touchée.

---

# A04 — bulk de fermeture technique : articulation labiale et récupération du buste existant — 09/12/2026

Base 47492ba4, run 48225886825 job 148037349417 SUCCESS, 33/33 tests, 13 morphes, 17/17 rendus, zéro retournement/quasi-effondrement, marge visèmes export 0,10266634. 7/7 campagnes même SHA SUCCESS. Gap RMS normalisé avant 0,02776854, après 0,02067603 (-25,54%), max 0,02788796 > seuil 0,005, contact non atteint. Relecture export cohérente. Réserve humaine et physique inchangée.

Périmètre exécuté en parallèle : (1) recherche conjointe jawOpen/mouthClose sur l'asset réel stabilisé, essais d'amplitude mandibulaire et recherche de contact existante, conserve >=85% du gain d'ouverture au-delà du neutre, même marge 0,10 et aucun changement des autres morphes ; sélection uniquement si gap RMS diminue, rapport joint séparé, test. (2) audit binaire exact du GLB JIA_02_Character3D_Base (SHA git 3cc0c76...), pièces Torso/Shirt/bras/avant-bras/mains présentes, cheveux tressés, lunettes/yeux présents mais transformations incohérentes, composants non skinnés, matières plates, pas de doigts articulés. Le vieux visage n'est pas réutilisé. Nouveau laboratoire Blender privé : 8 pièces originales principales, réassemblage des segments par extrémités PCA, 7 joints root/épaules/coudes/mains, poids rigides, contrôle expérimental du mouvement d'une main et absence de dérive opposée, export GLB distinct hors repo et suppression. Les positions sont approximatives non calibrées, il ne s'agit ni du personnage complet ni d'une preuve de pointage index. Inventaire des modules d'apparence existants, pas de qualification PBR ni de cheveux/tenues visuellement raccordés. Aucun rendu final ou publication. Le pipeline facial existant reste séparé ; pas de tête générique. 

Réserves irréductibles à ce stade : maillage arrière/contours visibles et buste raccordé, véritables doigts, textures normales et roughness réalistes (pas de cartes factices), apparences indépendantes, véritable fournisseur de visèmes horodatés (aucun fichier provider identifié par nom, raccordement effectif non démontré), revue visuelle autorisée et appareil physique. CI doit confirmer nouvelles recettes, aucun GO anticipé. A04 reste ouverte tant que ces preuves manquent ; 9/15 passes = 60%. A05 non engagé. Aucune autre application, aucun déploiement.

---

# A04 — audit fonctionnel de la fermeture labiale et récupération contrainte — 09/12/2026

Base d0a6a174 : run 48224971063 job 148034307963 SUCCESS, 30/30 tests, 13/13 morphes exportés et réimportés, 17/17 rendus, zéro indicateur de retournement pour chaque cible et zéro quasi-effondrement. Combinaison visèmes : 31 triangles signalés avant guard / 0 après sur maillage 468, minimum export 0,11333168. Rétention RMS mouthClose 18,23% (perte 81,77% de norme, PAS mesure directe de fermeture), jawOpen 82,80%, funnel 80,99%, pucker 87,60%. 3 morphes inchangés. Web/Identity/Security/Africa SUCCESS, B1/B234 en cours au relevé.

Contre-audit : mouthClose était construit sur jawOpen AVANT atténuation, puis les deux étaient corrigés séparément et conjointement. Aucune mesure de distance entre lèvres ne vérifiait le résultat réel. Nouvelle passe : partir du jawOpen déjà stabilisé et du mouthClose sûr, reconstruire les 9 paires de lèvres internes sur le maillage réel, rechercher une amélioration globale puis locale de la distance RMS entre paires, conserver mâchoire et tous les autres morphes strictement inchangés ; protections du menton/nez/yeux/sourcils et coins. Chaque essai doit conserver marge continue 0,10 et enveloppe convexe des visèmes existants, déplacement <=0,20 ; retour à la solution sûre si aucune amélioration. Logs avant/après, gap neutre/ouvert/fermé, nombre d'étapes, rétention post-récupération, seuil diagnostique contact max 0,005 distance interoculaire (non certification artistique). Vérification après réimport GLB via correspondance des points neutres (UV seams), comparaison de la mesure exportée. Trois tests ajoutés ; nouveau résultat attendu, aucun contact ni amélioration réelle anticipé. MouthClose demeure une approximation anatomique, pas un visème observé, pas de moteur vocal connecté. La revue de fidélité, collisions et mobilité reste ouverte. Aucun changement au visage neutre, au gate de publication, à la production ni aux autres projets. A04 non clôturée, 9/15 = 60%.

---

# A04 — contre-audit géométrique continu et stabilisation des 13 morphes — 09/12/2026

Base 6725fef2 : run 48224057998 job 148031215707 SUCCESS. 26/26 tests, préflight CPU OK, 13/13 morphes exportés et réimportés, 17/17 rendus PNG, 0 triangle baseline dégénéré et 0 quasi-effondré à l'amplitude finale. Indicateurs de retournement relatif : mouthPucker 68, jawOpen 56, mouthClose 56, eyeWideLeft 48, mouthSmileRight 48, eyeBlinkRight 16, browInnerUp 12, mouthFunnel 12, eyeBlinkLeft 8, mouthSmileLeft 8 ; 3 morphes sans signal (browDown L/R, eyeWideRight). Web/B234/Identity/Security/Africa SUCCESS, B1 en cours au relevé. Les indicateurs ne constituent pas une preuve de collision ; aucun rendu visionné.

Contre-audit : l'ancien contrôle ne couvrait que l'extrémité à poids 1, ignorait les minima intermédiaires et les superpositions du runtime. Nouveau guard sur le maillage 468 points avant subdivision : minimum exact du polynôme quadratique d'aire orientée projetée pendant toute interpolation de chaque cible ; enveloppe convexe des visèmes réellement autorisés (0<=mouthClose<=jawOpen<=1, funnel/pucker indépendants), borne suffisante via coefficients quadratiques de Bernstein des 12 sommets et 66 paires. Marge de travail 0,10, correction locale progressive des sommets des triangles signalés, repli par atténuation uniforme, refus cible <0,002 ou invalide. Base et topologie inchangées ; aucun delta non nul ajouté aux régions initialement fixes. Les amplitudes peuvent être réduites : rapports par cible avant/après, rétention RMS et minima, résidu d'ajustement précédent explicitement preGuard (non représentatif du nouveau rendu). La fermeture complète des lèvres et le naturel des expressions doivent être requalifiés après atténuation ; aucun score de fidélité affirmé. Contrôle indépendant après export/réimport float32 (marge 0,08 pour tolérance numérique), 4 tests synthétiques, 17 rendus conservés dans espace temporaire uniquement. Pas de certification des mélanges arbitraires hors visèmes, des collisions 3D ou du GPU. Aucun changement au visage neutre, au runtime, aux gates, à la production. A04 ouverte : buste, PBR, mains, apparences, visèmes réels et revue humaine/appareil manquants. 9/15 passes = 60%. Nouvelle CI à vérifier.

---

# A04 — contre-audit du périmètre de revue Blender et correction CPU — 09/12/2026

Base 9a2434d7 : run 48222653026 job 148026463610 FAILURE, 24/24 tests SUCCESS, export GLB confirmé 1833 sommets/3592 triangles/1 texture/1 skin/13 morphes ; réimport et analyse des shape keys atteints avant premier render. Traceback review_draft.py ligne 65, Blender 4.0.2 Ubuntu, No device available to denoise on / Build without OpenImageDenoiser. Aucun des 17 rendus finalisés dans cette recette. Web 48222652643, Android 48222652930, B234 48222652451, Identity/Security/Africa SUCCESS ; B1 48222652530 en cours au relevé.

Contre-audit : Cycles CPU est adapté à la recette privée sans GPU, mais denoise par défaut dépend du build. Désactivation explicite scène + preview + layers + compositor, 32 samples CPU (choix de travail pour compenser le bruit), préflight synthétique réel avant accès au corpus, deux tests de configuration. Second écart : to_track_quat utilisait roll par rapport à +Z monde alors que maillage source est +Y haut ; base caméra explicite +Y, angles +/-15 inchangés. Troisième écart : simple variance globale peut accepter un fond ou un rendu vide ; PNG transparent, contrôle couverture premier plan 2–90%, variance premier plan, dimensions, valeurs finies et fichier non vide. Log de chaque aperçu réussi sans média. Seuils techniques de diagnostic, pas de note artistique ni de certification. Aucun changement aux références, morphes, moteur de production, critères Ultra, ni publication. Préflight/recette nouvelle à confirmer.

Périmètre A04 : P1 export des 13 morphes acquis (8 observés, 5 anatomiques), PBR et revue humaine encore ouverts ; P2 vrai buste et accessoires/cheveux/yeux, skin bras/mains et calibration encore ouverts ; P3 source réelle de visèmes, gestuelle et mesure appareil encore ouvertes. Le gate du candidat reste blocked/null. 9/15 passes = 60% du plan, pas de clôture A04 fictive, A05 non engagé. Aucune autre application touchée.

---

# A04 — export 13/13 confirmé et recette de revue privée — 09/12/2026

Base 04ea3f10, run 48221988940 job 148024212950 SUCCESS, 24/24 tests, GLB privé 1833 sommets / 3592 triangles / 1 texture / 1 skin / 13 morphes nommés. 8 morphes issus du corpus, 5 anatomiques authored_anatomical_draft (jawOpen, mouthClose, browDownLeft/Right, eyeWideRight) sans observation indépendante ni revue artistique. releaseReady=false. Web 48221988923, B234 48221989176, Identity/Security/Africa SUCCESS ; B1 48221989049 en cours au relevé. 

Nouvelle recette Blender privée : réimport du GLB réellement exporté, vérification 13 shape keys non nulles et finies, indicateurs de triangles quasi effondrés et retournements de normales (pas une certification de collision), 17 rendus CPU 256² (face neutre et +/-15°, 13 morphes isolés, fermeture lèvres avec mâchoire ouverte), contrôle de dimensions/non-uniformité, rapport agrégé uniquement, suppression de tous rendus en CI. Localement la commande review_draft.py accepte uniquement répertoire privé hors repo ; revue visuelle par personne autorisée nécessaire. Aucune image visionnée ou approuvée dans cette intervention. Raccordement runtime : mouthClose correctif borné à jawOpen, neutralisation sous reduced motion, test de non-régression. Aucun fournisseur de visèmes réellement raccordé.

Clôture du sous-chantier structure des morphes : 13/13 exportés. Clôture A04 complète impossible sans personnage complet (maillage buste, cheveux/tenues/accessoires/yeux, PBR complet, skin bras/mains), calibration et revue humaine de la fidélité et gestuelle, vraie synchronisation audio, test physique. Le renderer reste conditionnel et candidat null, aucune promotion. 9/15 passes = 60% du plan ; A05 non engagé. Le dernier gate n'est pas abaissé, aucun autre projet ni déploiement. Les nouvelles recettes doivent être relues.

---

# A04-P1 — cinq contrôles anatomiques complémentaires — 09/12/2026

Base 1e1c98fb, run 48219910733 job 148017136900 SUCCESS, 20/20 tests ; 1833 sommets / 3592 triangles / 1 texture / 1 skin / 8 morphes exportés. EyeWideLeft ajouté par photos (53 train, 9 holdout ; résidu conjoint 0,01872746), 69 photos train alignées et 13 holdout. Sept morphes vidéo conservés ; cinq absents (jawOpen, mouthClose, browDownLeft/Right, eyeWideRight). Web/B234/Identity/Security/Africa SUCCESS, B1 en cours au relevé.

Correction : cinq déformations anatomiques de travail sur le maillage réel normalisé (pas de tête générique, pas de modification du visage au repos). Supports géodésiques locaux, handles MediaPipe, zones fixes, amplitude bornée, fermeture des lèvres corrective avec jawOpen, indépendance des côtés. Préserver les morphes observés. Séparation stricte dans rapport et draft : fittedMorphs/observedMorphs issus des références ; anatomicalMorphEvidence/anatomicalMorphs = authored_anatomical_draft, observed=false, independentEvidence=false, visualReview=false. Tests synthétiques de non-mutation, préservation, fermeture et isolation. CI vérifie les 13 noms exportés mais exige toujours que le GLB expérimental échoue au gate de publication ; aucun asset ni média archivé. Les déformations sont des hypothèses artistiques, pas des expressions récupérées ni un rig mandibulaire anatomique complet. Nombre 13 attendu, non acquis avant CI. Le mouthClose est un correctif combiné à jawOpen ; calibration visuelle/visèmes à faire.

A04 reste ouverte : revue artistique des 13 morphes et contours, PBR, buste/bras/mains, modules d'apparence, source de vrais visèmes et preuve sur appareil. 9/15 passes = 60%, pas de déploiement ni de publication de modèle, aucune autre application touchée.

---

# A04-P1 — récupération des six morphes manquants par vues originales — 09/12/2026

Preuve eeb340ed : run 48218257084 job 148011518322 SUCCESS, 16/16 tests, 2596 images / 2543 admissibles, 20 clips / 1540 frames frontales pour expressions, GLB privé 1833 sommets / 3592 triangles, 1 texture / 1 skin / 7 morphes (clignements G/D, sourires G/D, funnel, pucker, browInnerUp), six disposent de couverture réserve distincte ; funnel 6 sources train/0 holdout. Résidu agrégé holdout 0,01783625 normalisé par distance interoculaire, pas une note de ressemblance. Six absents jawOpen, browDownLeft/Right, eyeWideLeft/Right, mouthClose. Web 48218257178, B234 48218257030, Identity/Security/Africa SUCCESS ; Android 48217425326 3/3 SUCCESS ; B1 48218257157 en cours au dernier relevé. 

Nouvelle passe : conserver sans modification les 7 morphes vidéo existants ; ajouter pour les absents une régression multicanal combinant photos originales frontales admissibles et clips, référence fixe training déjà sélectionnée, alignement strict 0,12, amplitude 0,25, minimum deux sources train dont une photo, réserve par SHA inchangée, référence exclue du comptage des photos. Rapport agrégé par canal et résidu conjoint sur vues réserve photo. Aucun coefficient inventé, pas de substitution. Les images fixes ne démontrent pas une motion réelle et les variations de pose, éclairage, appareil ou expression corrélée peuvent biaiser l'estimation ; validation artistique requise. Quatre tests synthétiques (récupération, séparation réserve, exclusion référence, absence de scores) ajoutés ; nouvelle CI à constater. Aucun asset facial conservé, aucun déploiement. A04 ouverte, 9/15 = 60%.

---

# CORRECTION CI A04-P1 — sérialisation des preuves d'expression — 09/12/2026

Base de26347f : run 48217568058 job 148009221186 FAILURE après 15/15 tests SUCCESS. Logs : prepare.py ligne 175, TypeError: Object of type int64 is not JSON serializable. Le calcul et l'écriture draft.json ont précédé l'erreur d'impression des agrégats ; Blender et contrôle GLB non exécutés. Cause code : sum de scalaires booléens NumPy produit np.int64 quand groupe non vide ; independentEvidence peut aussi être np.bool_. Correction à la source : comptage par générateur d'entiers Python, bool explicite, sérialisation stricte allow_nan=False du draft et du rapport. Nouveau test réel de sérialisation sur groupes train/holdout non vides, contrôle des types natifs et résidu. Aucun changement aux seuils, partition, sources ou gate de fidélité. Le rapport réel et export GLB doivent être confirmés par la nouvelle CI. Aucun résultat de morphes anticipé.

Au relevé : Web 48217568128 SUCCESS ; Identity/Security/Africa SUCCESS ; B1/B234 non terminés ; Android 48217425326 build + privacy SUCCESS, émulateur en cours. A04 reste ouverte, 9/15 passes = 60%. Pas de publication de modèle, aucune modification production.

---

# PREUVE CI ET CORRECTION A04-P1 — 09/12/2026

Recette 48217104720 job 148007625329 SUCCESS (commit 0dfca3cf) : 14 tests, 2596 images analysées / 2543 admissibles, maillage partiel densifié 1833 sommets / 3592 triangles, 1 texture, 1 skin tête, 0/13 morphes ajustés, aucun quasi-profil 70–85°, releaseReady=false. Le veto global de neutralité >0,4 peut rejeter un clip entier même si un canal constant (ex. bouche fermée) est élevé ; hypothèse à tester, pas une cause prouvée. Correctif : référence relative intra-clip, amplitude par canal, maintien seuil 2 sources train, preuve de couverture holdout distincte, agrégats clips/frames et test régression. Pas de validation de fidélité ni de neutralité absolue par cette méthode ; aucun morph inventé. Nouvelle CI nécessaire. Commit ee8caf97 Web/B1 annulés à la suite de 231e4dfa ; ne pas les compter en succès. Les versions concurrentes réellement sur branche sont préservées ; tentatives CAS rejetées sans écrasement. Gate frontal opérationnel et revue renforcée de 231e4dfa conservés, 9/15 passes (60%), aucune clôture A04 tant que véritable asset et preuve visuelle/appareil manquent. Aucun déploiement.

---

# CHECKPOINT ACTIF — A04 clôture technique engagée sur P1/P2/P3 — 09/12/2026

Base c597129a : 8/8 familles CI qualifiées au cumul 309ada04/c597129a ; B1 final 48158491216 SUCCESS, Web 48158491539 SUCCESS, Android 48158399501 SUCCESS, B234 48158399494 SUCCESS, B5 préflight 48158399539 SUCCESS (9/9 jobs). Aucun nouveau déploiement.

A04-P1 commit 0dfca3cf : subdivision partagée des arêtes du maillage source (898 triangles -> 3592 attendus), positions originales et UV par coin conservés ; pas une retopologie anatomique manuelle. Régression ridge sur 13 scores d'expression MediaPipe, clips frontaux <=15°, neutralité intra-clip, alignement, pondération égale par clip, partition source inchangée, 2 sources train minimales par morph ; rapport de couverture et résidu holdout agrégé, absence de morph si preuve insuffisante. Export Blender tête partielle skinnée et shape keys réellement ajustées, aucune géométrie/texture publiée, pas de squelette complet ni PBR final. Recette 48217104720 job 148007625329 : tests synthétiques SUCCESS, traitement corpus/export en cours au relevé ; nombre de morphes réels non anticipé.

A04-P2/P3 commit ee8caf97 : raccordement conditionnel du renderer Ultra à la présence flottante et au guidage directionnel, Android seulement si manifeste candidat approuvé ; marque non faciale inchangée tant que null. Contrat os nommés tête/épaules/coudes/index, rotation par rapport au bind pose, interpolation, quatre poses de pointage expérimentales, aucun déplacement racine. Gate structure impose os présents dans skin et 13 morphes, pas de legacy. Rendu WebGL WebView, pas encore Filament production ; montage à chaque changement d'emplacement, continuité visuelle et calibration anatomique à vérifier. Le doigt n'est pas qualifié ; pas de revendication de fluidité réelle. Recettes Web 48217267288 et Android 48217267256 non terminées au relevé.

Complément de cette passe : adaptateur de visèmes sur vrais timestamps audio, interpolation de 4 morphes buccaux, neutre sans cues ; aucun fournisseur actuel de timestamps phonétiques raccordé (Web Speech fournit seulement des événements de mots selon appareil), pas de fausse synchro. Raccordement structurel à renderer, correction DOM du bouton. Nouvelle portée formelle de revue (mandat utilisateur frontal ±15°, pas de retournement) : les anciens contrôles de profils complets restent archivés, remplacés opérationnellement par vues face/±15° et contours visibles ; exigences renforcées par pointage anatomique, visèmes vocaux réels, fluidité sur appareil physique. Aucun champ de validation mis à true, aucune levée du gate. Seuls droits d'usage déjà confirmés. 

Verdict strict : A04-P1/P2/P3 restent ouvertes jusqu'à candidat 3D intégral (visage fidèle, matériaux PBR, coiffure/tenues modulaires, buste/mains), revue humaine indépendante et preuve réelle sur appareil. Pas de fermeture fictive, ni nouveau bulk ; 9/15 passes = 60%. Prochain contrôle : résultats morphes/GLB puis CI Web/Android, véritable asset et revue en espace privé. 

---

# CHECKPOINT ACTIF — A04 intégration guidage multi-parcours — 08/12/2026

Base 896034ce028bb57a18c704f93935731d189d8d91 : 7/7 campagnes SUCCESS, Web 48137932927, Android 48137932989, B1 48137933076, B234 48137932963 (13/13 jobs), Identity 48137932931, Security 48137933110, Africa 48137932907. Preuves CI de non-régression et tests de contrat ; pas de démonstration visuelle du doigt 3D. 

Livraison 309ada0424b5b54bd09bfa6d82acc1fc1dd208bc : registre strict étendu de 3 à 11 contrôles sur 5 routes : /jobs (match/recherche/actualiser), /candidatures (filtre En cours, accès suivi email), /career-os (profil, GPS, écarts), /recruiter/jobs (nouvelle offre, listings), /partner/referral (copie lien). Trois nouveaux raccordements directs au cerveau local : application_followup, career_next_step, profile_gap ; les contrôles recruteur/partenaire sont disponibles sur invocation sémantique explicite, sans nouvelle règle de décision autonome. Certains contrôles sont conditionnels Alpha, données prêtes ou autorisations ; pas de pointage si absent, non visible, ambigu, désactivé ou hors écran. Aucun clic déclenché par J’IA ; aucune mutation métier, candidature, publication d'offre ou paiement. Fondu 180ms réutilisé, phase synchronisée immédiatement, jeton d'annulation des timers, cible revalidée après fondu et pendant guidage, respect effectif de prefers-reduced-motion, annulation à toute interaction clavier/pointeur/scroll/focus et changements de route. Deux tests de contrat ajoutés, recette spécifique interaction réelle navigateur/appareil restant nécessaire.

CI commit code au relevé : JOBLY B2 B3 B4 — qualification simultanée 48158399494 queued; Jobly Security Core — isolated migration tests 48158399594 in_progress; Verify Africa source registry 48158399469 completed / success; JOBLY Identity V2 — flag-on UI isolation 48158399654 in_progress; JOBLY B1 — qualification parallèle 48158399460 queued; Android J'IA WebView 48158399501 queued; Jobly CI — Typecheck & Build 48158399463 queued; JOBLY B5 — préparation production 48158399539 queued. Aucun résultat anticipé. La marque abstraite et flèche restent temporaires, ne constituent pas le visage réel ni le geste de doigt. Rig du buste, 13 morphes faciaux, gestes directionnels, visèmes, raccordement avatar flottant et revue humaine restent ouverts. Le moteur Filament laboratoire est qualifié mais pas le rendu du visage. 9/15 passes = 60% ; aucun nouveau bulk, aucun déploiement. Prochaine action : contrôler les recettes nouvelles, tester le guidage sur plusieurs dimensions et poursuivre le raccordement du rig réel. 

---

# CHECKPOINT ACTIF — A04 guidage transversal / relocalisation contextuelle — 08/12/2026

Mandat utilisateur : J’IA peut quitter son ancre ou emplacement manuel pour indiquer un contrôle utile, disparaître en fondu puis réapparaître à proximité, sans marche, rotation du corps ni déplacement aléatoire. Visage prioritaire, tête bornée ±15°, bras et doigt expressifs. Audit des 15 documents JIA identifiés (doctrine, master plan 20/20, Critical 9, deploy Supabase, JIA360 master/log, Cognitive Core, Internet Brain, Career Journey spec/status, Watch Lot B, extension, Ultra README, Living Experience, outfits) et contrats character/autonomy/transversal/brain/guard : master JIA360 exige déjà fondu, guidance et non obstruction ; characterContract exige déplacement sémantique. Corrigé contradiction manualDragOnly et ancienne marche. La doctrine historique avatar minimal ne doit pas remplacer l'Ultra approuvé.

Implémentation : réutilisation JiaPresence et moteur autonomie local, mapping explicite jobs_idle_match -> jobs-match, search_assist -> jobs-search. Trois contrôles métiers annotés (match, recherche, actualiser) sur /jobs, registre strict route/ID, vérification visibilité/disabled/occlusion, placement adjacent 96px au-dessus navigation, fondu séquentiel 180ms, marque transitoire + flèche passive, retour au launcher précédent après 4s ou interruption scroll/pointeur/focus/resize/route/session/visibilité. Aucune activation du contrôle, aucun scroll automatique, aucune action financière, pas de guidage sur routes sensibles ni modal/saisie, respect préférence proactive. Le personnage final et le doigt articulé ne sont PAS encore raccordés ; marque temporaire non faciale, pas de substitution. Trois tests de contrat/géométrie ajoutés ; CI à relever, qualification navigateur/appareil et extension à autres routes encore nécessaires. Le contrat window.jia.play cible désormais un ID enregistré (plus de sélecteur arbitraire).

Base 121cd0b4 Web 48136690394 SUCCESS, sécurité/Identity/Africa SUCCESS, B234 en cours, B1 pending. 9/15 (60%) conservé, A04-P1 visage et revue humaine ouvertes, P2 guidage UI socle livré, P3 rig/morphes/pointage réel/visèmes à réaliser. Périmètre JOBLY, aucun déploiement. Prochain axe : rig facial/bras, raccordement du vrai visage, gestes directionnels et recette visuelle ; ne pas certifier fermeture avant preuves. 

---

# CHECKPOINT ACTIF — A04 direction utilisateur : visage + gestuelle fluide, cadrage buste — 08/12/2026

Utilisateur confirme priorité absolue visage fidèle et fluidité gestuelle ; pas de retournement, seulement légers mouvements de tête et bras. Présence flottante bas droite, drag doigt/souris, aucune rotation du personnage par drag. Périmètre opérationnel buste/haut du corps, tête ±15° yaw, pitch ±8°, roll ±6° (bornes de travail), racine fixe, marche/saut/retournement exclus. Visage, lèvres, regard, clignements, sourcils, épaules/bras/mains et transitions naturelles prioritaires. Réutilisation vocabulaire métier sans réactiver les animations legacy incompatibles.

Nouveau module pur lib/jia/ultraMotion.ts : 8 intentions de pose, angles bornés, interpolation quintique, retour neutre et réduction motion, gestes inconnus neutralisés. C'est un contrat mathématique de mouvement, pas une animation rendue sur le vrai personnage ; rig, doigts/visèmes et Filament à raccorder, aucune affirmation de fluidité mesurée. 3 tests ajoutés au fichier runtime CI existant. Gate de publication inchangé : profil complet non destiné à être affiché mais critère historique non supprimé automatiquement ; revue humaine des contours réellement visibles et adaptation formelle de la recette à documenter. Aucun visage générique ou modèle approximatif. Base fee00c95 : Security/Africa SUCCESS, Web/Android/B234/B1/Identity en cours au relevé. P1 ouverte, P2 socle, P3 contrat préparatoire anticipé, B05 inchangé ; 9/15 passes (60%). Prochaine action : retopologie et rig facial 13 morphes, articulations haut du corps, raccordement natif puis qualification visuelle et mesures FPS sur appareils. Aucun déploiement.

---

# CHECKPOINT ACTIF — A04-P1/P2 règle de présence flottante — 08/12/2026

Mandat utilisateur : J’IA en bas à droite de l'écran, déplaçable par doigt/curseur, regarde devant ou légèrement à gauche/droite. Réutilisation JiaPresence (Framer Motion) : ancre au-dessus navigation, zone de drag bornée hors navigation basse, aucune inertie/élasticité, geste seulement sur bouton personnage/launcher et pointeur primaire, pas sur bouton réduire ni liens. Conversation inchangée. Policy Ultra : présence flottante, pas d'orbite ou suivi curseur, seuil de conception ±15° (choix de travail ajustable ; animation tête non implémentée). Stage WebGL déjà frontal, ne pas confondre ce stage conversationnel avec le futur personnage flottant natif. Le launcher actuel reste marque transitoire non faciale, GLB réel toujours bloqué. Test de contrat ajouté, recette tactile réelle encore requise.

Résultats base 99752dc6 : reconstruction 48134576437 job 147719488190 SUCCESS, 10 tests verts, 2596 images / 2543 admissibles / 53 rejetées ; 23 latérales 45–<70° (15 négatives, 8 positives) contre 3 précédemment, aucune 70–85°, gate profils false ; deux obliques et une latérale négative acceptées, 228 triangles texture de cette vue. 468 sommets, 1 texture, releaseReady false. Web, Security, Identity, Africa, B234 verts ; B1 en cours au relevé. La nouvelle contrainte réduit la priorité des profils complets pour la vue opérationnelle, mais n'autorise pas d'inventer la géométrie ni de lever le gate de publication existant. Revue humaine des vues effectivement affichées, contours latéraux visibles et animation bornée à documenter avant toute adaptation formelle des critères de fermeture. 9/15 passes = 60%, P1 ouverte, P2 socle, P3 rig/animation restant à engager, B05 inchangé. Aucun déploiement, aucun autre projet.

---

# CHECKPOINT ACTIF — A04-P1 couverture intégrale des profils — 08/12/2026

Base e2a71779904e4cb79aa71897b091ebefa4a90cc4 : 7/7 campagnes SUCCESS (reconstruction 48131814402 job 147709691467, Web 48131814602, B234 48131814151, B1 48131814327, Identity 48131814312, Security 48131814526, Africa 48131814449). 7 tests synthétiques OK. Atlas 1024², 681398 pixels couverts (64,98% de la surface totale, non une mesure de peau reconstruite), 274 triangles front, 353 oblique négative, 269 positive. GLB 468 sommets, 1 texture, releaseReady false. 3 vues latérales 45–85° au filtre, aucun profil accepté ; aucune revue visuelle effectuée.

Mandat correction profils : analyse exhaustive des 2500 frames originales des 20 vidéos + 96 photos distinctes = 2596 images, contrôle nombre attendu issu de la recette vidéo. Comparaison avec l'ancien échantillon 2 fps conservée en statistiques. Angles latéraux 45–<70° distincts des quasi-profils 70–85°, pas de promesse anatomique gauche/droite. Comptage des frames ET sources distinctes, réserve par hash source entier inchangée, aucun transfert de réserve vers entraînement, priorité aux quasi-profils dans les candidats. Recherche combinatoire des affectations de sources distinctes compatibles (résidu <=12%), priorisant les deux obliques puis quasi-profils. Seuil interne de suffisance des références quasi-profil : au moins 2 sources train admissibles et 1 réserve distincte par direction ; gate agrégé non assimilé à une validation visuelle, ni à l'acceptation géométrique. Trois tests synthétiques nouveaux. Pas d'invention, miroir, extrapolation ni baisse des filtres. Aucun média ni repère publié ; sortie éphémère. CI à vérifier. Si profils réels toujours insuffisants, nouvelles captures authentiques nécessaires (face, ±45°, ±75–90°, neutre, éclairage stable) ; ne pas déclarer fermeture par répétition de frames.

Canevas 9/15 = 60% ; P1 ouverte, P2 laboratoire Filament qualifié, intégration vraie asset restante ; P3/B05 non engagées. Maintien verrou de publication. Aucun autre projet ni production modifiés.

---

# CHECKPOINT ACTIF — A04-P1 atlas partiel multivue — 08/12/2026

Base 9d3683202ca377bd44b6c538a413b56a9ef750f2 : CI reconstruction 48130671925 job 147705686535 SUCCESS, 4 tests mathématiques verts. 96 photos distinctes + 20 MP4, 316 frames, 311 filtrées admissibles, 293 classées : front 215, oblique négative 21, positive 54, profil négatif 2, positif 1. Réserve front 34, obliques 6/13, profils 0/1. Sources candidates train plafonnées 6/4/4/1/0. Fusion réelle true, deux obliques acceptées, aucun profil accepté, GLB 468 sommets/898 triangles, 1 texture, releaseReady false. Web 48130671786 SUCCESS, sécurité 48130671648 SUCCESS, Identity 48130671670 SUCCESS, Africa 48130671765 SUCCESS ; B234 en cours, B1 pending. Filament laboratoire déjà qualifié sur 7dcff365 (48128979508), non modifié.

Nouvelle étape : atlas couleur expérimental 1024 px de surface faciale partielle, UV canoniques par coin de triangle (préservation des coutures), projection affine depuis pixels réels des vues de train acceptées, sélection par aire projetée normalisée avec préférence front et rejet orientation inversée, bourrage de bord limité à 4 pixels, trous non inventés, statistiques agrégées de contribution par orientation et couverture ; 3 nouveaux tests synthétiques. Blender exporte ce nouvel atlas. Pas de vraie visibilité/occlusion calibrée, pas de suppression éclairage ni PBR complet ; risque coutures et différences de teinte, contrôles visuels indispensables. Aucun résultat de cette nouvelle recette anticipé. Sorties temporaires privées effacées, aucun modèle publié. Profils insuffisants : ne pas compléter arbitrairement.

9/15 passes = 60%, A04-P1 reste ouverte : retopologie adaptée, atlas vérifié, revue humaine des vues/rendus, rig et morphes. A04-P2 laboratoire natif vert, intégration du GLB qualifié/variantes restante. A04-P3 expressions, gestes, visèmes et voix non engagée, B05 inchangé. Aucun changement production ni autre projet.

---

# CHECKPOINT ACTIF — A04-P1 fusion expérimentale multivue / A04-P2 préqualification native — 08/12/2026

Base 7dcff365496bafc8b1e4a0cdda4a24a051217ab8 : reconstruction 48128979425 job 147699654962 SUCCESS ; logs attestent 96 photos distinctes, 20 vidéos, 316 images, 311 admissibles heuristiquement, 5 rejetées, surface 468 sommets / 898 triangles, Blender NumPy disponible et GLB exporté 468 sommets, 1 texture, releaseReady false. GLB éphémère détruit ; aucun visuel examiné ni publié. Android 48128979508 : 3/3 SUCCESS (privacy, assembleDebug, connectedDebugAndroidTest). Filament 1.68.5 SDK36 validé pour laboratoire triangle, pas pour visage. Web 48128979463 SUCCESS, B234 48128979323 SUCCESS, Security 48128979280 SUCCESS, Identity 48128979326 SUCCESS, Africa 48128979471 SUCCESS ; B1 48128979322 pending au relevé.

Nouvelle intervention P1 : estimation orientation depuis matrice MediaPipe (5 classes : front, obliques ±, profils ±), sélection neutre/nette de sources distinctes, réserve déterministe ~20% par hash source entier (aucun frame adjacent du même MP4 ne passe entre train et réserve), alignement de similarité 3D sur repères stables, refus des alignements à résidu >12% de la distance interoculaire de référence, fusion médiane limitée à 4% de cette distance, uniquement si deux obliques acceptées. Sinon repli sur surface frontale d'origine (brouillon hors application, pas un avatar alternatif). Tests mathématiques sur données synthétiques et journalisation agrégée de couverture / fusion réelle ; pas de coordonnées/images publiées. La réserve est identifiée pour future revue, non utilisée pour qualifier la ressemblance. Texture toujours mono-vue, pas d'atlas multivue, pas de reconstruction calibrée des zones occultées, pas de rig ni de morphes. Cette approche ne garantit pas une fidélité exacte. CI relancée, résultat à relever.

Canevas 9/15 = 60% : A04-P1 ouverte (revue visuelle humaine, maillage complet, atlas, rig et validation indépendantes), A04-P2 laboratoire natif vert, intégration du vrai GLB et variantes à faire ; P3 visèmes/gestes/voix puis B05, inchangés. Ne pas publier la géométrie privée sur le dépôt public ; aucun déploiement, aucune autre application touchée. 

---

# CHECKPOINT ACTIF — A04-P1/P2 correction simultanée et prototype texturé — 08/12/2026

Base 3bbc64ff01e192e54937335a650a72bf417844c0. CI Web 48127344327 SUCCESS (4/4 jobs), B234 48127344240 SUCCESS, Security 48127344328 SUCCESS, Identity 48127344853 SUCCESS, Africa 48127344370 SUCCESS ; B1 48127344320 en cours au relevé. Reconstruction 48127344830 job 147693829852 FAILURE : MediaPipe CPU exécuté sur 96 photos uniques + 20 vidéos ; 316 images échantillonnées, 311 admissibles au filtre heuristique, 5 rejetées, surface 468 sommets/898 triangles. Échec ultérieur Blender 4.0.2 à l'import numpy dans son Python système ; aucun GLB conservé. Android 48127344147 : privacy SUCCESS, build et émulateur FAILURE à checkDebugAarMetadata, Filament 1.81.1 exige compileSdk 37, incompatible SDK36/AGP8.13.2. Pas de régression Web attestée sur ce SHA.

Correction : python3-numpy système et préflight import dans Blender sans PYTHONHOME/PYTHONPATH de setup-python, export via /usr/bin/blender. Ajout projection UV et texture couleur depuis la seule vue candidate sélectionnée ; GLB éphémère non qualifié, sans rig/morphes, sans atlas multivue ni normal/roughness PBR complets. Gate exige texture et refuse qualification Ultra ; aucun média ou géométrie publié. Filament debug épinglé 1.68.5 (source officielle tag v1.68.5 android/build.gradle compileSdk 34 et API ModelViewer vérifiées), SDK36/AGP inchangés ; garde initialisation avant boucle et triangle synthétique unlit pour laboratoire. Compatibilité effective à confirmer par build/émulateur, ne pas annoncer succès anticipé.

Canevas strict 9/15 = 60 %, A04-P1 ouverte, P2 socle anticipé, P3 non engagée. Prochaine priorité : vérifier nouveaux jobs, revue visuelle réelle, reconstruction multivue avec vues validées et rig facial puis qualifier P2 Filament ; P3 expressions/gestes/visèmes et B05 suivent. Aucun avatar de substitution, aucun asset publié, aucune nouvelle dépendance payante, aucun déploiement. Droits d'usage déjà confirmés. Dépôt public : sorties privées hors dépôt, supprimées en CI. 

---

# CHECKPOINT ACTIF — A04-P1 chaîne indépendante / A04-P2 laboratoire Filament — 08/12/2026

Mandat JOBLY uniquement : conserver 5 bulks / 15 passes et visage permanent. Droits d'usage confirmés précédemment. Abandon de Magnific comme dépendance. Base b0a935a4, CI Web 48126036893 SUCCESS au relevé ; Android 48126036927 et B234 48126036918 en cours. Aucun changement de production.

A04-P1 : pipeline local MediaPipe Face Landmarker 0.10.21 + OpenCV + Blender. Vérification SHA des 117 références, déduplication, 96 photos distinctes et 20 vidéos à échantillonnage 2 fps, rejet multi-visages/flou/cadrage insuffisant, sélection heuristique de vue neutre et nette, surface faciale partielle 468 sommets (sur 478 repères) sur connectivité canonique, conversion Blender GLB non qualifié. Aucune identification ni comparaison biométrique, pas de synthèse multivue calibrée, pas de texture/rig/morphes ; pas une preuve de fidélité. Sortie privée hors dépôt, CI GitHub lance traitement et efface la sortie, aucun artifact facial ni repères dans logs. Les dépendances/version de modèle sont fixées ; empreintes model/topologie dans le draft privé. Aucun modèle réel conservé ou publié à ce stade. La CI doit être relue avant de certifier exécution. Les données restent dans GitHub runner, pas de service de reconstruction externe. Revue humaine des vidéos et sélection multi-angle restent requises.

A04-P2 : Filament 1.81.1 ajouté en debug uniquement, laboratoire natif interne non exporté, accessible depuis écran J’IA du preview Alpha, GLB triangle synthétique embarqué, test instrumentation de démarrage/chargement, cadence ~30 fps et pause lifecycle. Ce test ne prouve pas la qualité de rendu facial, la performance, ni la disponibilité sur téléphone physique. Aucun branchement à la WebView protégée ni à la production, aucun changement des onglets/bridge métier. Le verrou Ultra du runtime WebView reste null, aucune substitution. Filament natif production, modèle texturé et modules coiffures/tenues dépendent de la qualification P1.

9/15 passes exécutées (60 % du plan). P1 ouverte, P2 socle WebView + laboratoire natif anticipé, P3 non commencée. Prochaine action du canevas : terminer P1 avec revue visuelle des références, reconstruction multivue/retopologie, UV/PBR, rig et morphes, vérification sur vues indépendantes ; conserver le candidat en espace privé jusqu'à approbation. Puis P2 intégration Filament du GLB réellement qualifié et modules d'apparence ; P3 gestes/visèmes/voix, puis B05. Aucun bulk ajouté. CI nouvelle révision à suivre ; dépôt public, aucune nouvelle diffusion d'image.

---

# CHECKPOINT ACTIF — A04-P1 reconstruction bloquée / A04-P2 socle préparé — 08/12/2026

Mandat utilisateur : confirmation explicite des droits d'usage des références le 08/12/2026 ; attestation consignée dans release-candidate.json (usage, non validation visuelle ni avis juridique indépendant). Aucune approbation fictive. Une photo originale WA0132 importée avec succès depuis GitHub dans l'espace personnel privé Magnific. Simulation de reconstruction par Hi3D Portrait 2.1, Hi3D 2.1/3.0, Tripo P1/P2/H3.1, Meshy 7.1/6/T2, Trellis 2 et Hunyuan : accès refusé par le plan Magnific (aucune génération ni dépense de crédits ; 11 moteurs testés). Aucun candidat GLB obtenu. Les 20 vidéos décodées précédemment ne sont pas encore visionnées. Pas de nouvelle publication des sources ni de modèle approximatif.

A04-P2 : à la demande de poursuivre, socle indépendant préparé sans prétendre clôturer P1 : JiaUltraStage dédié WebGL/Three.js dans WebView Android Alpha, asset même origine GLB hash SHA-256 vérifié, ressources externes refusées, contrôle des nœuds et rig, éclairage et caméra adaptatifs, rendu à la demande sans animation continue, limite DPR 1.5, nettoyage GPU et arrêt si hors vue/reduced-motion par composant parent, conversation disponible en échec. Module runtime candidat public ne contient que asset/sha256, actuellement null/null ; tests CI imposent correspondance exacte avec release-candidate et qualification --release avant activation. Ancien avatar Web conservé, jamais monté dans Android Alpha. Les nœuds séparés sont un prérequis ; changement effectif de tenues/coiffures, tests appareil, gestes et visèmes non livrés. Renderer WebView et non moteur natif Filament. Aucune qualification du nouveau rendu sans maillage, aucune modification métier ni production. Tests nouveau SHA à relever ; aucun résultat CI anticipé.

Avancement plan strict : 9/15 passes exécutées = 60 %, P1 ouverte, P2 socle technique anticipé seulement, P3/A05 non démarrées. Débloquer moteur spécialisé ou chaîne DCC privée, sélectionner vues réelles et réaliser reconstruction/retopologie/rig facial, revue multi-angle, puis qualification P2. Ne pas fusionner main ni ouvrir production. Le dépôt reste public au dernier contrôle ; droits d'usage confirmés ne valent pas autorisation de diffusion additionnelle.

---

# PREUVE CI A04-P1 — qualification technique vidéo réussie — 08/12/2026

SHA f24cd095f4c0ec12842e7d0ab528de6f75e53e4f ; run 48123187877, job 147679051672 SUCCESS. Logs JSON relus : technicalPass=true, errors=[], 20/20 vidéos H264 624x624, 24 fps, 5,208333 s chacune, 2500 images décodées et 220 JPEG temporaires extraits (11/vidéo), durée cumulée 104,16666 s. Rapport technique exact conservé dans assets/jia/ultra/video-audit-evidence.json, sans images. La résolution et les durées identiques ne prouvent ni l'origine ni la fidélité des contenus : revue visuelle obligatoire. Aucun JPEG conservé, 0/20 vidéos visionnées dans cette intervention ; aucun modèle facial nouveau. Le blocage humain/3D et droits demeure, A04-P1 ouverte ; 9/15 passes, aucun déploiement ni modification du renderer Alpha. Ne pas attribuer le succès de ce job au commit de documentation suivant. Preuve : https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48123187877/job/147679051672

---

# CHECKPOINT ACTIF — A04-P1, reprise vidéo Android Alpha — 08/12/2026

9/15 passes exécutées (60 % du plan) ; A04-P1 ouverte. Branche fix/jobly-b1-freshness-20261201, base c4e7811c92d244d78ddd38b33baa550b78beeed1. CI de aab5d12c : Web 48121104968, Android 48121104857, B234 48121104898, Security 48121104933, Identity 48121104767, Africa 48121104784 SUCCESS ; B1 48121104810 encore en cours au relevé. La branche main c1ea3d92 ne contient pas le corpus sous assets/jia/reference-photos ; ne pas y publier ni fusionner sans qualification.

Reprise : scripts/jia-ultra-video-audit.mjs et job CI jia-ultra-video-audit ajoutés. Contrôle des 20 références par taille/SHA, ffprobe, décodage complet FFmpeg fatal sur erreur, extraction éphémère 2 fps, nombre de frames, dimensions/durée/codec/fps/rotation, bilan technique JSON lié au hash du manifeste. Les JPEG temporaires sont supprimés et jamais archivés ; pas d'identification, pas de transfert à un prestataire, pas d'approbation automatique. La campagne du nouveau SHA doit être lue avant d'affirmer un décodage effectif. Le runtime de cette intervention ne peut pas télécharger ni décoder directement les vidéos GitHub (réseau indisponible) ; aucun visionnage complet ni reconstruction faciale réalisé.

Android Alpha : conserver Compose/Material 3, Navigation3, transitions/predictive back existants et le verrou de JiaAvatarExperience. Aucun ancien avatar, aucun changement métier, aucun déploiement. Ne pas confondre Alpha (canal expérimental de JOBLY) avec qualification faciale, ni remplacer des dépendances stables sans besoin prouvé.

Suite dans la même passe : lire le résultat du job vidéo ; préparer et visionner localement les 20 vidéos et sélectionner les images nettes front/3-4/profils, neutre/sourire/parole/clignement, rejeter occlusions/flou ; revue humaine des droits et de la fidélité ; produire un GLB riggé/texturé et comparer les rendus. Le dépôt est toujours public : ne pas envoyer de média à un service externe sans cadre de droits adapté. release-candidate reste blocked. A04-P2/P3 et A05 non démarrées. NO-GO commercial inchangé.

---

# CHECKPOINT ACTIF — A04 (BULK 04 consolidé), passe 1/3 — 08/12/2026

Plan directeur 5 BULKS / 15 passes (bc1d6882), séquence stricte. A01 3/3, A02 3/3, A03 3/3 exécutées en code ; A04-P1 audit et pipeline implémentés, reconstruction et qualification visuelle non réalisées. A04-P2/P3 et A05 non démarrés. **9/15 passes exécutées (60 % du plan), dixième engagée mais incomplète.** Ne pas annoncer 10/15 terminées ni 100 % de fidélité.

## Mandat utilisateur — visage impérativement conforme aux photos et vidéos
Le visage de J’IA doit rester invariant, strictement issu des références fournies. Coiffures, vêtements et accessoires modulaires programmables, sans remplacement du visage, de ses proportions ou de ses textures. Niveau Ultra exclusivement dans Android Alpha ; aucune substitution générique, 2D, vidéo ou procédurale en guise de personnage. Assistance textuelle/vocale indépendante. La fidélité visuelle est une exigence de validation, pas une garantie mathématique sans reconstruction et revue humaine. Ne pas identifier une personne réelle à partir des images. Ne pas transférer les sources à un tiers sans cadre adapté.

## Audit contradictoire et livraison
- SHA technique aab5d12c4625a4717eb038670931951ca0ec4aa0, 12 fichiers livrés. Inventaire exhaustif de l'arbre Git : 97 JPG (96 distincts), 20 MP4 distincts, total 129968407 octets ; une paire dupliquée par SHA (WA3461/WA7466), originaux intacts. Manifeste assets/jia/ultra/reference-manifest.json avec 117 chemins/tailles/SHA-1 blob Git, les trois GLB et constats. Relu sur arbre du commit : 117/117 empreintes sources et 3/3 empreintes GLB identiques. Aucun média recopié dans public. Deux photos ouvertes en pleine résolution (WA0132 et WA0315) : exemples d'expressions, coiffures/tenues différentes, lunettes dorées ; première JPEG 1408×1472 vérifiée. Aucune vérification biométrique, aucun ajustement de caméra ni reconstruction géométrique. Un en-tête MP4 lu, pas de décodage des vidéos/images de toutes les vues ; les angles, la neutralité et les occlusions doivent être triés. Le dépôt est PUBLIC au contrôle, droits/consentement de diffusion non attestés, aucune modification de visibilité effectuée. Sources déjà publiques dans Git, même hors dossier public/ de Next.
- Analyse effective du JSON binaire des trois GLB, glTF v2 : public/jia/jia-officielle.glb SHA 3dcbd58314cec0ba1e7590bab56e1338bf1d1b71, 46634 sommets, POSITION/COLOR_0, un mesh, zéro skin, morph, animation, texture. public/jia/source/JIA_01_Image3D.glb SHA 74e387a36bae7e5e06fc24ed3e23566961ea4e4c : quatre sommets, une texture PNG, plane. public/jia/source/JIA_02_Character3D_Base.glb SHA 3cc0c76e00faa9526ce751ba26e134b41bdfe2ca : maillages par éléments, Head 1202 sommets, zéro skin/morph/animation/texture. Tous non conformes Ultra ; aucun ne prouve la fidélité au visage. Ancien moteur JIA3D conserve des overlays clips et fallback procédural ; uniquement historique Web, pas un nouveau rendu Ultra.
- scripts/jia-ultra-asset-core.mjs / jia-ultra-qualify.mjs : audit local byte-for-byte via SHA blob Git, JPEG dimensions et signature MP4, GLB v2 et structure, contrôle candidat dédié SHA256 + manifeste, maillage JIA_FACE_LOCKED avec poids/normales/UV, matériaux PBR, morphes requis (13), nœuds indépendants cheveux/tenues/accessoires/yeux. Revue humaine obligatoire des vues front/3-4/profils, expressions, invariance tenues et mouvement vidéo, droits et preuves. Ces contrôles de structure sont nécessaires et non suffisants pour prouver ressemblance. release-candidate.json status blocked, asset null, toutes cases de revue false, rendererQualified false. `node scripts/jia-ultra-qualify.mjs --release` est destiné à échouer jusqu'à qualification. Pas de modèle reconstruit. scripts/jia-ultra-prepare.mjs : préparation locale hors dépôt, déduplication, ffprobe et extraction ffmpeg 1 fps sans métadonnées, index de revue ; script livré non exécuté sur l'ensemble des vidéos. Quatre nouveaux tests CI Web. Ne pas inventer la sortie d'exécution ni qualifier les vidéos à partir d'en-têtes seuls.
- lib/jia/ultraPolicy.ts et characterContract : politique Ultra + face verrouillée. JiaAvatarExperience Android attend le modèle conforme et maintient conversation/voix, sans monter le preview legacy ; Web conserve son preview existant. Le marqueur de présence n'est pas un visage. A04-P2/P3 doivent introduire le renderer dédié ; l'approbation du manifeste seule n'active pas un avatar. Réserve UX : absence temporaire du preview 3D Android volontaire tant que l'asset n'existe pas, ne pas appeler cela livraison du personnage. Pas de changement API, données métier, migration, production ni démarrage NAXA.
- CI A03-P3 : SHA final 761ccb91629ffd107a731de979c36db9dec60c9e Web 48119652456, Africa 48119652454, Security 48119652366, Identity V2 48119652602, B234 48119652584, B5 48119652556 SUCCESS ; B1 48119652621 in_progress. Android intermédiaire f25066be 48119460426 3/3 SUCCESS (147665765545,147665766067,147665766306) ; ne pas attribuer cette preuve au SHA final 761ccb91. A04-P1 aab5d12c : Web 48121104968 queued, Android 48121104857 in_progress, Security 48121104933, Africa 48121104784, Identity 48121104767 in_progress, B1 48121104810 pending, B234 48121104898 queued ; B5 non listée au relevé. Aucun résultat CI A04 ni exécution intégrale du nouvel audit local attestés. 117 pages conservées, logos NAXA et JOBLY empreintes inchangées, ouverture 800/850/350ms conservée. NO-GO commercial Identity V2 inchangé.

## Reprise stricte
Terminer A04-P1 : exécuter préparation locale des 20 vidéos, tri humain des vues et droits, reconstruction d'une tête texturée à partir des références approuvées (outil de reconstruction/retopologie/rig 3D requis, non disponible dans cette intervention), comparer rendus multi-vues et expressions, constituer preuve et asset réel. Ensuite A04-P2 rendu Ultra, tenues/coiffures séparées et invariant face, puis A04-P3 gestes/visèmes/voix et intégration. Si absence d'asset, déclarer blocage, ne pas inventer ni substituer l'ancien maillage. Ne pas créer de bulk/passe supplémentaire ; garder l'ordre séquentiel et les réserves A03. 

---

# CHECKPOINT ACTIF — A03 (BULK 03 consolidé), passe 3/3 — 08/12/2026

Plan directeur 5 BULKS / 15 passes (bc1d6882), séquence stricte. A01 3/3, A02 3/3, A03 3/3 exécutées en code, A04/A05 0/3. **9/15 passes exécutées = 60 % du plan, pas un taux de conformité.** A03 qualification ouverte ; prochaine étape unique A04-P1 (audit et pipeline du visage réel J’IA Ultra), après contrôle des CI et correction des régressions A03. Ne pas créer de sixième bulk ou quatrième passe.

## Preuves A03-P2
- SHA 64f030cd945ec8123528f2778d78b06028ef3d07 : Android 48117990674 SUCCESS (debug-build 147660516244, privacy 147660516447, emulator 147660515715 tous SUCCESS). Web 48117991089, Africa 48117990482, Security 48117990842, Identity V2 48117990476, B234 48117990616 et B5 48117990712 SUCCESS ; B1 48117990818 in_progress au relevé. 7/8 campagnes réussies. Qualification physique non acquise.

## Livraison transverse A03-P3
- 18a44ad3153c2b0a596381a07f1e544956282cad : le centre de notifications anciennement statique consomme GET /api/notifications existant (50 dernières, non lues/toutes, état réseau/session/erreur, ouverture de lien interne filtré). PATCH marque uniquement la ligne appartenant à l'utilisateur serveur authentifié, conserve readAt si déjà lue, no-store/private ; aucune migration, réutilise Notification existante. Le client n'exécute pas actionPayload et exclut URL externes et routes admin dans les liens. Les droits restent vérifiés sur chaque destination. Pas de push Android/FCM ajouté, ni garantie de couverture des producteurs d'événements ou de réception en temps réel. Session-manager : epoch d'identité, réponse initiale et refresh tardifs ignorés, initialisation récupérable après erreur, aucun retry d'un 401 sous un autre compte. Pont natif : ACK/navigation seulement avec owner et nonce, reset à révocation. Identity V2 flags et policy inchangés ; ne pas interpréter comme activation commerciale.
- 052dc88bb0c75ea7635305aa777173030d347ddc : synchronisation hors connexion single-flight dans le coordinateur, file triée et lots max 100 opérations / 900000 caractères JSON (serveur max 1M), ne supprime que les IDs envoyés et confirmés, conserve erreurs et lots restants pour les déclencheurs existants ; 401 tardif ne révoque pas la nouvelle session (comparaison token exact), génération d'identité, rafraîchissement lors ajout file. Workspace offline nettoyé à déconnexion/changement de compte/révocation et lectures tardives écartées. Réutilisation chiffrement AES-GCM, snapshot compte lié et expiration 7 jours, reçus idempotents serveur. Ne pas annoncer fonctionnement intégral offline : seules profile.update, application.prepare (non envoyée) et recruiter.job-draft (non publié), lecture cache existante et CV original préparé sont couverts par mécanisme existant. Pas de paiement, décision ATS, données institutionnelles/admin sensibles ou publication offline. Le fractionnement reste local à la WebView, les reçus serveur existants gèrent concurrence inter-appareils. Expiration et reprise de file, réseau réel et bascule physique restent à tester.
- f25066bebeb6e50d1f78f772576f61b4753c66ca : parcours abonnement réutilise catalogues TALENT/RECRUITER et APIs existantes. Accès recruteur explicite via /abonnement?productType=RECRUITER et /offline dans tiroir. Chargement droits avant paiement, distinction inconnu/gratuit, verrou partagé paiement/vérification/code/SMS, blocage actions sans réseau/session vérifiée, clé idempotence conservée en mémoire pour même charge lors retry, génération d'identité et effacement état sensible au changement de compte, rapprochement marchand indépendant obligatoire, statut issu du serveur. Aucun encaissement lancé, aucun nouveau fournisseur, secret, tarif, changement de règles de billing ni nouvelle activation. Six tests intégration ajoutés aux pipelines (dont fonctions pures liens/lot, autres contrôles statiques).
- 761ccb91629ffd107a731de979c36db9dec60c9e : durcissement final de guards paiement et offline (réponse tardive de mutation locale ne restaure pas l'ancien compte, USSD seulement si réseau et code disponible, non-null session explicite, reset handshake). Aucun test physique/transaction réelle exécuté. Les changements de session sont une protection UI additionnelle, pas une nouvelle politique d'autorisation.
- Arbre f25066be relu : 117/117 pages, aucune route manquante, logos natifs NAXA 35bcabde901a60c7e92f44e9003fb22a1e722007 et JOBLY 2ca54198170df08e38b9a6305b03c60edc2a6b0a inchangés ; dernier delta 761ccb91 quatre fichiers TS, pas de suppression de route ni asset. Contrat NAXA 800ms puis JOBLY 850ms sortie 350ms inchangé. Pas de modification références J’IA, production, migration ou droits métier.
- CI intermédiaire f25066be : 8 campagnes déclenchées (Android 48119460426, Web 48119460415). SHA final 761ccb91 au relevé : Web 48119652456 pending, Identity V2 48119652602 in_progress, Security 48119652366 in_progress, Africa 48119652454 in_progress, B1 48119652621 pending, B234 48119652584 pending, B5 48119652556 pending ; Android final non encore listé au relevé. Aucun succès du nouveau SHA affirmé. Vérifier tests/Typecheck/build, Android run du SHA final ou relancer si filtre paths, corriger éventuelles erreurs, qualification E2E multi-profils (dont compte changé pendant opérations), données notifications réelles, 401, file >100, expiration, SMS et rapprochement réel. Ne pas étendre le nombre de passes. A03 livré en code, non déclaré vert global. NO-GO commercial Identity V2 maintenu, App Links et restauration process non certifiés, sauvegarde intégrale et paiements réels non certifiés.
- A04-P1 : inventorier et inspecter références effectives de J’IA (97 JPG, 20 MP4, 3 GLB selon dernier inventaire), analyser visage et rig/mesh/texture/bones/morphs, provenance et identité, reprendre assets de référence et moteur existant ; visage réel permanent, coiffures et tenues programmables, Ultra exclusivement. A04-P2/P3 suivent le canevas consolidé ; aucune fabrication de ressemblance sans preuves, aucun remplacement générique, aucune dégradation graphique. Ne pas modifier démarrage NAXA Famille. A05 conserve qualification finale.

---

# CHECKPOINT ACTIF — A03 (BULK 03 consolidé), passe 2/3 — 08/12/2026

Plan directeur 5 BULKS / 15 passes (bc1d6882), séquence stricte. A01 3/3, A02 3/3, A03 2/3 exécutées en code, A04/A05 0/3. **8/15 passes exécutées = 53,33 % du plan, non du taux de conformité.** Prochaine étape unique A03-P3, intégrations transversales et recette métier, après contrôle et correction des CI de ce SHA. Ne pas ouvrir A04 anticipativement.

## Preuves de qualification précédente
- A03-P1 SHA 1d4976ed69bb8eb03e389ed5b97aabb28e952072 : Android 48116271620 SUCCESS (debug-build 147654410239, privacy 147654410127, emulator-smoke 147654409705 tous SUCCESS) ; Web 48116272895, Security 48116271674, Africa 48116271671, Identity V2 48116271732, B5 48116271700, B234 48116271764 SUCCESS ; B1 48116271799 in_progress au relevé. 7/8 campagnes réussies sur P1, pas qualification physique ni GO commercial.

## Livraison A03-P2 — cinq autres espaces
- cf0234250e4457ff7e20d1d03179a032d19ba049 : composant AlphaWorkspaceOverview partagé, cartes accessibles, valeurs réelles ou tiret indisponible, tokens visuels Alpha. Recruteur : synthèse priorités, six compteurs existants, création d'offre, accès direct recrutement360 ; recherche locale offres/talents/candidatures et actions contextuelles actualiser/créer/360. PitchReel conservé en panneau repliable sur accueil Android, liste publique et publicités de Talents conservées. Suppression du répertoire de raccourcis redondants de l'accueil Android (accès via onglets/tiroir/compte). Aucun changement d'API ou d'entitlements. Partenaire : extraction de la logique et des composants historiques vers components/PartnerWorkspace.tsx ; variantes Accueil, Parrainage, Paiements Android, endpoints existants profile GET/PUT et commissions GET ; historiques et coordonnées Orange/MTN dans Paiements, lien/copier et détecteur historique dans Parrainage. Simulations MVP explicitement signalées, aucun versement simulé ou nouveau. Les pages Web dédiées historiques restent en place.
- a51d18f5fab92f45cff0c9816ac58d6086a657c8 : Administration, synthèse avec raccourcis réels et filtres des modules (pas de compteurs inventés), contrôle /api/me et canSwitchAdmin conservé, effacement état et revalidation du chemin, fermeture à SIGNED_OUT, suppression du raccourci Espaces redondant après handshake. Institution legacy et Identity V2 : synthèses issues des KPI autorisés, accès Mobility, liens internes projets/rapports/performance ; Mobility institutionnel liens internes programmes/dossiers/affectations/échéanciers/justificatifs, formulaires existants préservés. Le mode V2 conserve ses contrôles session-manager, révocation et offline. Mobility prestataires : synthèse conditionnée status ACTIVE, nombre de services renvoyés par l'API /me, actions par FINANCE/HOUSING/TRANSPORT issues du registre natif, KYC/convention et création prestataire inchangés ; navigation prestataire masquée avant activation et revalidée lors du changement de chemin, y compris Web (restriction de présentation, API reste autorité). Scroll motion étendu aux surfaces admin/institution/Mobility raccordées, respect reduced-motion. Partenaire conserve statut de mouvement et contrôle de disponibilité, retour vers accueil partenaire.
- 64f030cd945ec8123528f2778d78b06028ef3d07 : ATS Android toutes six colonnes de statuts existants, alternative tactile (choix explicite + confirmation) au drag-and-drop, seules décisions INTERVIEW/OFFER/REJECTED telles qu'acceptées par /api/recruiter/applications/[id], même onStatusChange et backend. Le compteur favorable inclut OFFER et ACCEPTED historiques. Partenaire : lecture profil et commissions indépendantes par Promise.allSettled, statut indisponible distinct de zéro, pas d'import de données de compte. Les anciennes actions de paiement et scan simulé sont réutilisées ; pas de versement effectif. Six tests de contrat ajoutés aux CI Web/Android. Tests statiques ne remplacent pas recette E2E.
- Arbre Git relu sur SHA 64f030cd : 117/117 pages, zéro source manquante, arbre complet. 46 routes classées dans les profils de la passe (13 recruteur, 6 partenaire, 17 admin, 2 institution, 8 prestataire Mobility). Conservation des routes, pas 46 refontes individuelles certifiées. Logos natifs NAXA 35bcabde901a60c7e92f44e9003fb22a1e722007 et JOBLY 2ca54198170df08e38b9a6305b03c60edc2a6b0a identiques, mandat ouverture NAXA 800ms puis JOBLY 850ms sortie 350ms inchangé. Aucun changement des endpoints, migrations, permissions, prod ou références J’IA.
- CI P2 SHA 64f030cd au relevé : Android 48117990674, Web 48117991089, Security 48117990842, Africa 48117990482, Identity 48117990476 in_progress ; B1 48117990818, B5 48117990712, B234 48117990616 pending. Aucun nouveau test/build/recette physique confirmé. Code hybride WebView, composants et parcours principaux modernisés, FR/EN partiel, finitions des pages secondaires et traduction intégrale non certifiées. Vérifier particulièrement accès par profil, navigation/retour après revalidation, état de compte et changement utilisateur, indépendance paiements/parrainage, statuts ATS sur émulateur, scroll, responsive et thèmes sur appareil. Pas de nouvelle passe automatique.
- A03-P3 : traiter intégrations Identity V2, API, sessions, abonnements/paiements, notifications réelles, offline et synchronisation, contrôle des droits et recettes transversales ; résorber écarts P1/P2 sur SHA exact. A04 visage réel invariant, coiffures et tenues programmables, Ultra exclusivement, 97 JPG /20 MP4 /3 GLB à analyser. NO-GO commercial Identity V2 maintenu, App Links et restauration process non certifiés. Pas de déploiement PROD.

---

# CHECKPOINT ACTIF — A03 (BULK 03 consolidé), passe 1/3 — 08/12/2026

Plan directeur 5 BULKS / 15 passes (bc1d6882), séquence stricte. A01 3/3, A02 3/3, A03 1/3 exécutée en code, A04/A05 0/3. **7/15 passes exécutées = 46,67 % du plan, pas de conformité certifiée.** Prochaine étape unique A03-P2 (recruteur, partenaires, institution, mobilité, admin et profils spécifiques), après contrôle CI/correction éventuelle A03-P1. A04 J’IA Ultra non démarré.

## Qualification précédente vérifiée
- SHA A02-P3 487d7e519c529b5da2122d9bdc146d25e4d32a0a : Android 48114850215 SUCCESS, trois jobs SUCCESS (147649369734 APK debug, 147649370121 privacy, 147649370335 instrumentation émulateur). Web 48114850560, Africa 48114850476, Security 48114850081, Identity V2 48114849930, B234 48114850714, B5 48114849814 SUCCESS. B1 48114850409 CANCELLED, non certifié. Ne pas confondre cette qualification technique avec recette physique, App Links vérifiés, ou GO commercial. Dernier SHA A03 nécessite nouvelles preuves.

## Livraison candidat A03-P1
- bb2ce8cedea872995395d8c456a47faf4728219c : AlphaCandidateOverview sur Android, accueil synthèse avec indicateurs API réels, indisponible affiché tiret, recommandations réelles, accès emplois/candidatures/carrière/J’IA. Pas de doublon de menu/fiche profil sur accueil ni carousel automatique des offres en double dans cette variante. L'ancien TalentHero et ses fonctions de portrait/search restent dans Web ; Android recherche dans Emplois, édition du profil dans Carrière, avatar compte dans PageHeader. Génération automatique du portrait hero non exercée dans le nouvel accueil Android, à vérifier comme préférence de présentation. Aucun moteur métier ajouté. Career OS donne accès au profil professionnel, CV existant, CV Studio, préparation lettre, Career Brain et Journey ; J’IA conserve conversation et outils réels (candidature, entretien, compétences). Candidatures filtre toutes/en cours/entretiens/résultats, suivi Gmail, états et PATCH existants, statut recruteur protégé.
- c4bf084e245ce87ae563f45d89f12424f25a8246 : catalogue et fiche détail utilisent useAlphaFavorites, stockage local par identifiant utilisateur, lecture et événements synchronisés, désactivation sans session, aucune importation du stockage historique global non attribuable pour éviter fuite inter-comptes ; favoris Web existants conservés. CV Studio et profil professionnel reçoivent PageHeader/BottomNav en mode Android ; original PDF conserve son viewer dédié et son accès signé. Pas de modification des entitlements ou des exports payants, du CV Master, des lettres, ni des endpoints.
- 1d4976ed69bb8eb03e389ed5b97aabb28e952072 : favoris sur les cartes catalogue et détails, liens vers favoris non chargés dans feed (identifiant si titre inconnu ; disponibilité contrôlée par fiche existante), retour CV vers Carrière Android seulement, règles Web préservées. Palette dynamique Material3 Android 12+ transmise au document de confiance par propriétés CSS visuelles exclusivement, jamais jeton/permission ; surfaces Alpha nouvelles consomment tokens, repli marque pour API24–30. Ne pas prétendre recoloriage intégral des anciens composants. Six tests statiques de contrat A03 ajoutés aux pipelines Web et Android. Anciennes fonctionnalités de recherche, marché, panier/candidatures groupées, préparation lettre, partage, modales et paiement conservées.
- Arbre final relu : 117/117 pages présentes, 31 routes TALENT, aucun fichier de route manquant, arbre non tronqué ; logos exacts NAXA 35bcabde901a60c7e92f44e9003fb22a1e722007 et JOBLY 2ca54198170df08e38b9a6305b03c60edc2a6b0a inchangés. Contrat démarrage fade NAXA 800ms puis JOBLY 850ms sortie 350ms impératif, sans photo/slogan. Aucun changement PROD, API, migration ou permissions.
- CI SHA A03 1d4976ed6 : Android 48116271620, Security 48116271674, Identity 48116271732, Africa 48116271671 in_progress au relevé ; Web 48116272895, B234 48116271764, B1 48116271799 pending ; B5 48116271700 queued. Aucun résultat d'exécution des six nouveaux tests ni compilation du SHA A03 confirmé. Pas de capture réelle ni mesure gestes. Les écrans métier restent WebView, refonte des parcours principaux avec composants historiques ; 31 routes inventoriées et conservées, pas 31 refontes individuelles certifiées. Les écrans secondaires (dont CV original, revue candidature, mobilité) restent à valider E2E/finition A03-P3/A05, sans ajouter de passe. FR/EN nouveaux libellés partiels, pas traduction intégrale. Favoris locaux non synchronisés entre appareils ; migration des anciens favoris non attribués à arbitrer explicitement.
- A03-P2 uniquement prochaine étape. A03-P3 intégration transversale et recette de toutes fonctionnalités. A04 visage réel invariant, tenues/coiffures programmables, Ultra exclusivement, 97 JPG /20 MP4 /3 GLB à analyser. NO-GO commercial Identity V2 maintenu. Préserver les commits concurrents et ne pas anticiper A04.

---

# CHECKPOINT ACTIF — A02 (BULK 02 consolidé), passe 3/3 — 08/12/2026

Plan directeur 5 BULKS / 15 passes (bc1d6882), ordre séquentiel. **A02-P3 exécutée en code, qualification ouverte. A01 3/3, A02 3/3, A03–A05 0/3. 6/15 passes exécutées = 40 % du plan, jamais un taux de conformité.** Prochaine étape unique A03-P1 après contrôle des CI et correction des régressions A02. Ne pas ouvrir A04 anticipativement.

## Mandat transversal impératif — ouverture NAXA Famille
- L'utilisateur a rectifié A02-P2 : le démarrage JOBLY doit être identique au contrat commun NAXA Famille, logo NAXA puis logo JOBLY. Source vérifiée FAMILLE-NAXA main d8eb86213cf8f8eddd3b6874648f48bfd8a77f83, packages/design-system/src/naxa-startup.ts et naxa-startup.css. Même emplacement centré, fondu seulement, 800 ms NAXA, 850 ms JOBLY, sortie 350 ms (total cible 2 s), fond #F8FAFC / #101827 sombre, largeur min(52 %, 260dp), hauteur max 23 %. Aucun slogan, photo, barre de progression ou déplacement. Pas de splash répété aux changements de route ou restauration d'Activity. Annuler au toucher, touche, arrière-plan, erreur de page ou animation système désactivée ; watchdog 2400 ms. Ne pas transformer en introduction bloquante : chargement WebView indépendant. Fidélité temporelle/visuelle appareil à mesurer.
- PNG NAXA repris à l'identique : 35bcabde901a60c7e92f44e9003fb22a1e722007 (public/naxa-sticker-logo.png = portail FAMILLE-NAXA media/naxa-logo.png). JOBLY 2ca54198170df08e38b9a6305b03c60edc2a6b0a (public/jobly-logo-official-transparent.png). Empreintes relues sur arbre final identiques ; image photo P2 retirée des ressources natives, source publique métier conservée. Aucun redessin. Vérification de transparence pixel/contraste et capture réelle encore à faire ; pas de promesse de fidélité visuelle certifiée. Mandat durable, ne pas restaurer ancien splash.

## Exécution A02-P3 et correction P2
- e37a5b84b45f75160144c67dbd920abd2c377fb9 : ouverture commune dans launcher réel, correction callback ComponentActivity. Échec P2 Android run 48111975816, jobs 147639163889 et 147639165318 : MainActivity.kt onRequestPermissionsResult overrides nothing, Array<out String> vs Array<String>. Signature Array<String> corrigée ; privacy-tests P2 SUCCESS. P2 Web build, Security, Africa, B234, B5 et Identity V2 SUCCESS ; B1 était en cours. L'erreur Gradle URI précédente ne réapparaît plus dans ces logs, compilation Kotlin atteinte. Ne pas certifier nouveau build avant résultats.
- dd0a3200ee4ec4764e3657c99644944056f6f29a : NavigationRail à >=600dp, NavigationBar compacte, taille police, chrome masqué clavier, haptique sélection, transitions fondues Navigation3 et predictivePopTransitionSpec, opt-in enableOnBackInvokedCallback. Retour natif vers historique enfant via replace plutôt que push pour éviter réempilement. Système Android conserve ses gestes, pas de reproduction artificielle home/multitâche. NavDisplay concerne le chrome natif ; contenu WebView unique, transition prédictive visuelle intégrale des vrais écrans non démontrée.
- 9b8edb14dd16617c79bffe1ec8e889cfdf46d5b7 : coques admin/institution/mobility. Admin navigation native après réponse /api/me et vérification de chemin, menus secondaires conservés, racines dédupliquées après handshake. Institution seulement après données autorisées ; mode legacy cookie conserve repli Web, pas de nouveau droit. Mobility respecte 3 types FINANCE/HOUSING/TRANSPORT et leurs menus actuels (pas d'onglet non autorisé ajouté) ; registre natif 8 variantes pour 6 profils. Swipe fermeture dialog tiroir Android, sans intercepter gestes système. Web autonome conserve nav historique.
- 487d7e519c529b5da2122d9bdc146d25e4d32a0a : scroll motion sur cartes existantes, IntersectionObserver, 220 ms, entrée douce à la descente/remontée, sans masquer contenu ou altérer scroll, ignore focus/formulaire/modale, reduced motion et arrière-plan, Android uniquement. Pas de traitement global de tous écrans métiers (A03). 4 tests Node de contrat intégrés au pipeline Android ; README mis à jour et photo locale P2 supprimée.
- Vérification arbre Git final : 117 pages, arbre complet, 2 logos exacts, ancienne photo native absente. Aucun changement API, migration, production, droits ou références J’IA. CI sur correction intermédiaire e37a5b84 : privacy-tests SUCCESS, build et smoke in_progress (run 48114400430). CI finale exacte 487d7e51 : Android 48114850215 queued ; Africa 48114850476 queued ; Identity 48114849930 queued ; Security 48114850081 queued ; B1 48114850409 pending ; B5 48114849814 pending ; B234 48114850714 pending ; Web Build 48114850560 pending. Aucun build APK final confirmé ni test runtime/physique. Les annulations CI intermédiaires dues aux poussées successives ne sont pas des succès.
- Reste à vérifier avant qualification : logs et correction compilation si besoin, handshake sur preview associée, back/IME/rotation, authentification des 6 profils et variantes, haptique/animations/scroll sur appareil, App Links et restauration process. A03-P1 refonte espace candidat intégral, réutilisation de l'existant, 5 onglets, aucun doublon injustifié ; intégrer les finitions nécessaires sans étendre le nombre de passes. A04 J’IA Ultra exclusivement, 97 JPG, 20 MP4, 3 GLB à qualifier ; visage réel invariant et tenues/coiffures modulaires. NO-GO commercial Identity V2 inchangé. Ne pas annoncer clôture verte sans preuves.

---

# CHECKPOINT ACTIF — A02 (BULK 02 consolidé), passe 2/3 — 08/12/2026

Plan directeur 5 BULKS / 15 passes (bc1d6882), ordre séquentiel. A01 3/3 exécuté, qualification physique non acquise. A02-P1/P2 implémentées, qualification en cours. 5/15 passes exécutées (33,33 % du plan, pas un taux de conformité). A02-P3 seule prochaine passe après contrôle CI et correction des régressions. A03–A05 non démarrés.

## Exécution A02-P2
- SHA technique 9d6ec219a6a14dfcda89a1b7e1106f7bb70b6fd1, 25 fichiers, branche fix/jobly-b1-freshness-20261201. Correction du défaut A02-P1 confirmé dans run 48110902370 job 147635326325 : Gradle Kotlin DSL ligne 11 `Unresolved reference: net` et type non inféré, causés par java.net.URI masqué par l'extension Gradle java. Import explicite java.net.URI, appel URI(joblyBaseUrl) ; compilation corrective non encore attestée.
- AlphaDesignSystem.kt : Material3 partagé dans le launcher réel, 11 styles typographiques natifs, échelle d'espacements, 5 rayons. Couleurs dynamiques Android 12+ prioritaires, palette de repli JOBLY Android 24–30 (bleu #1264EB, canari #FFD21A, encre #0A1931). Contraste par rôles de couleur M3 ; identité logo fixe. Police native SansSerif système, métrique Alpha, pas de Plus Jakarta Sans embarquée ; Web conserve sa famille existante. Pas de certification visuelle ni contrastes mesurés.
- Mode clair/sombre/système synchronisé avec préférence ThemeProvider via ALPHA_THEME sur pont d'origine exacte et document principal ; validation de valeurs, aucun jeton ni droit modifié. Barres système et res/values-night. Couleurs dynamiques pour chrome natif ; aucun recoloriage complet des écrans métier Web ni changement pour Web/PWA autonome.
- AlphaOpening.kt : ouverture froide locale, logo exact, photo existante de communauté JOBLY et indicateur de chargement FR/EN selon langue appareil ; compact sans photo sur faible hauteur. Pas de nouveau chargement média réseau ni temporisation minimale. Disparition au premier rendu WebView, fin de page, erreur principale ou garde-fou 4,5 s ; restauration / intents de partage non masqués. Fondu de sortie 180 ms. Ne pas confondre avec qualification de l'animation finale A02-P3.
- Réutilisation sans transformation : wordmark 2ca54198170df08e38b9a6305b03c60edc2a6b0a ; icône 92d8b742986661fbb303255e65595f76302f061b ; photo ccce24a3fc5565d3e162bcb4c00faf42ce1254e3. Trois SHA identiques à public/. Icône manifeste, huit pictogrammes vectoriels natifs, onglets FR/EN, adaptation hauteur 84/104dp selon fontScale, libellés 2 lignes. Padding Web ciblé au handshake du chrome natif. Pas d'illustration J’IA ni utilisation de ses références à cette passe.
- 12/12 contrôles statiques exacts sur SHA technique (3 assets, dynamique, typo/formes, bridge thèmes, bornage ouverture, import URI, WebView unique, nav, scope, CI). Quatre tests Node design ajoutés au pipeline Android, résultats d'exécution en attente au relevé. CI A02-P1 privacy-tests SUCCESS, assembleDebug FAILURE, instrumentation in_progress au relevé ; aucun faux statut vert. Nouveau SHA : Android 48111975816, Web 48111975647, Security 48111975686, Africa 48111975890, Identity V2 48111975661, B5 48111975668 en cours ; B234 48111976528 queued ; B1 48111975814 pending. Aucun APK nouveau validé.
- Reste : qualification debug/release, tests émulateur et appareil physique, vraie preview associée, contraste/dynamique/splash, UX IME/back et reprise après mort de processus, vérification App Links. A02-P3 : gestes, predictive back, rail/tablette, animations/transitions/scroll/haptique et coques restantes ; d'abord corriger les erreurs du SHA P2. Refonte métier A03, J’IA Ultra exclusivement A04 (97 JPG, 20 MP4, 3 GLB à analyser). Visage réel permanent, coiffures et tenues programmables. Aucune publication PROD, migration ou modification de permissions ; NO-GO commercial Identity V2 conservé.

---

# CHECKPOINT ACTIF — A02 (BULK 02 consolidé), passe 1/3 — 08/12/2026

Plan directeur 5 BULKS / 15 passes (commit bc1d6882), ordre séquentiel. A01 3/3 exécuté, qualification physique non acquise. A02-P1 implémentation du socle natif intégrée ; 4/15 passes exécutées (26,67 % du plan, non du taux de conformité). A02-P2 seule prochaine passe après lecture CI et traitement des régressions. A03–A05 non démarrés. Le plan directeur ci-dessous reste applicable ; son ancien état de reprise est historique.

## Travaux exécutés et preuves
- Commit initial 2e492d961221e2ae70c6af0f6e789a617c93b965 ; consolidation f4e815699d265444009c0a051e25be843c3758db. Branche fix/jobly-b1-freshness-20261201. MainActivity réelle du même APK, et non ExperiencePreviewActivity debug, convertie ComponentActivity + Compose Material3 + Navigation3 1.0.1. Dépendances promues de debugImplementation à implementation. AlphaNativeShell héberge la seule WebView protégée via AndroidView persistant, NavDisplay pour le chrome des onglets et piles, contenu métier conservé dans WebView. Le modèle d'écran métier entièrement natif n'est pas acquis ; intégration incrémentale selon A02/A03. Pas de changement backend, PROD, comptes, paiements, permissions ou receiver SMS.
- AlphaNativeNavigation : piles indépendantes jusqu'à 32 entrées par onglet pour Talent/Recruteur/Partenaire, sélection des destinations canoniques et enfants, retour via dispatcher, isolation par identité/rôle, réinitialisation à changement utilisateur/rôle/déconnexion. Retenue ViewModel sur recréation d'Activity et handshake renouvelé ; aucune persistance des piles natives sensibles après mort de processus ; WebView saveState/restoreState historique maintenu. Coques Mobilité/Institution/Admin restent A02-P3/A03. Piles natives UI uniquement, pas de droits.
- BottomNav/useNativeAlphaTabs : handshake sur pont AndroidX WebKit d'origine exacte + document principal, nonce, session existante, route relative allowlistée concordant avec URL courante. Pas de jeton Auth dans les messages. ACK masque le doublon Web ; ancien APK/site sans handshake ou route non admise garde le menu Web. Le site de la même révision et l'APK doivent être associés en recette isolée ; site PROD non modifié. Les actions externes/assistant, SMS, file picker, mécanismes d'origine et HTTPS restent prioritaires.
- Manifest autoVerify paramétré par l'hôte HTTPS de build ; ACTION_VIEW validé à l'origine exacte, allowlist offres/liens partage existants, rejet auth/callback et chemins non admis. Tests de garde ajoutés. Ne pas déclarer App Links vérifiés : Digital Asset Links, fingerprint signé et ouverture OS réelle restent à qualifier ; aucune modification d'auth/OAuth.
- 9/9 contrôles statiques de relecture exacte f4e81569 (WebView unique, launcher Compose/NavDisplay, restriction origine/frame, isolation/reset, négociation/repli Web, dépendances release, deep links restreints, SMS/file picker, restauration). 3 tests Node ajoutés dans workflow android-jia et test instrumentation de piles indépendantes + sécurité. Ces contrôles statiques ne sont pas les résultats d'exécution Node/Kotlin.
- A01 SHA 4642eb9f : 7/8 SUCCESS (Afrique, Security, B234, Build, B5, Android, Identity V2) ; B1 48108292094 encore in_progress au dernier relevé. Typecheck/build A01 réussis. A02 SHA f4e81569 : Android 48110902370, Security 48110902537, Africa 48110902254, Identity 48110902366 in_progress ; Build 48110902547 queued ; B1 48110902322 pending. Aucun build/APK/runtime nouveau certifié. Ne pas utiliser les résultats de l'ancien SHA comme preuve du nouveau.
- Reste : vérifier compilation debug/release, instrumentation, handshake sur vrai site de preview et APK associé, comportement back/rotation/IME/permissions/role isolation. Restauration après mort processus par WebView uniquement ; qualification des piles après mort de processus reste une réserve explicite. A02-P2 : design system Alpha, couleurs dynamiques, thèmes, typo, visuels, startup ; corriger régressions P1 avant intégration. A02-P3 gestes/predictive back/rail/tablette/coques, puis A03 métier. A04 uniquement J’IA Ultra, visage réel constant, coiffures/tenues programmables ; références 97 JPG et 20 MP4, 3 GLB à qualifier. NO-GO commercial Identity V2 conservé.

---

# PLAN DIRECTEUR EN VIGUEUR — JOBLY Android Alpha — 5 BULKS / 15 passes maximum — 08/12/2026

**Mandat utilisateur prioritaire : remplacer les 12 anciens BULKS/25 passes par 5 BULKS de 3 passes maximum.** Ce plan est le seul canevas d'exécution actif ; les anciennes numérotations et mentions « prochaine passe B03 » ci-dessous restent uniquement des archives. Travail séquentiel par passe et BULK ; traiter les actions indépendantes simultanément à l'intérieur de la passe ; réutilisation maximale, pas de nouveau chantier ni passe supplémentaire automatique. Les trois passes déjà exécutées sont créditées au nouveau BULK 01 ; qualification non acquise reportée dans la prochaine passe, sans recommencer. Les 15 passes sont une enveloppe de travail, jamais une garantie de certification.

## Nouveau canevas (identifiants A01–A05 pour éviter toute confusion historique)

| BULK | Passe 1 | Passe 2 | Passe 3 | Critère de clôture |
|---|---|---|---|---|
| A01 — Inventaire et architecture de navigation | Inventaire sources, routes, contrats, médias (ancien B01-P1) — exécutée | Matrice des 117 routes et six profils (ancien B02-P1) — exécutée | Raccordement initial Android WebView, actions réelles, tests (ancien B02-P2) — exécutée, qualification ouverte | 117/117 routes présentes, zéro doublon de classement, aucune destination fictive ; preuve runtime et coques spécifiques à compléter A02/A03 |
| A02 — Socle Android natif, design system et expérience de navigation | Contrôler CI A01, corriger les écarts ; intégrer Compose Material3/Navigation3 dans l'application réelle de façon incrémentale, shell sécurisé, backstacks indépendants, deep links, restauration et pont WebView | Design system Alpha réutilisable : logo, palette, couleurs dynamiques, typographie, FR/EN, thèmes, illustrations, écran d'ouverture, transitions, accessibilité de base, composants adaptatifs | Navigation tactile/gestes natifs, Predictive Back, haptique, animations d'ouverture et scroll, rail/tablette, coques des profils ; recette de socle et non-régression | Shell natif compilé et testé, contrats Auth/bridge préservés, navigation réelle par rôle et tests ; pas de confusion avec laboratoire debug |
| A03 — Refonte intégrale des espaces métier et services | Candidat : accueil synthèse, emplois, candidatures, carrière/CV/lettres, accès J’IA, parcours et permissions | Recruteur : accueil, offres, talents, ATS, recrutement360, entretiens, décisions, statistiques ; autres espaces partenaires, institution, mobilité, admin et rôles effectivement existants, sans créer de rôle fictif | Intégration transversale Identity V2, API, sessions, paiements, notifications réellement existantes, offline-first, synchronisation, autorisations ; recette métier tous profils et correction des routes orphelines | Fonctionnalités historiques préservées, 117 routes et variantes utiles couvertes, 1–2 gestes courant / 3 max secondaire, zéro doublon injustifié, pas de nouvelle capacité métier inventée |
| A04 — J’IA Digital Human Ultra exclusivement | Analyse des références autorisées et des GLB, fidélité visage, géométrie, textures haute définition PBR, rig visage/corps/mains, choix moteur et faisabilité réelle ; sélection et dédoublonnage | Production/intégration du personnage : visage invariant, coiffures/tenues/accessoires modulaires programmables, peau/yeux/cheveux, matériaux, éclairage cinématique, contrôle anatomique | Expressions, regard, clignements, visèmes et synchronisation vocale, gestes issus des vidéos et catalogue existant, intégration contextualisée au Brain/Policy, validation artistique et GPU | Véritable 3D temps réel fidèle, Ultra uniquement, aucun avatar inférieur/clip de substitution ; preuve visuelle et interaction sur appareil compatible ; texte/voix accessibles si rendu indisponible |
| A05 — Performance, contre-audit et qualification Alpha | Optimisations GPU/CPU/RAM/batterie/démarrage/latence, animations et scroll finaux, accessibilité FR/EN, responsive, offline et tests appareils représentatifs | Recette contradictoire E2E des six profils et autres habilitations existantes, sécurité/permissions, non-régression des 117 routes et contrats, correction de tous défauts bloquants/critiques ; CI même SHA | Validation finale, APK Alpha signé selon processus autorisé, installation et test sur appareil physique, preuves captures/CI et dossier de livraison, continuité mise à jour ; verdict GO/NO-GO distinct du commercial | Zéro bloquant/critique, CI verte exacte, APK réel et preuves de couverture ; ne pas déclarer vert si une preuve manque |

## Correspondance exhaustive ancien → nouveau

B01 + B02 → A01 ; B03 + B04 + socle B09 → A02 ; B05 + B06 + B07 + B10 → A03 ; B08 + motion spécifique avatar → A04 ; B11 + B12 + finition/qualification globale B09 → A05. Aucune exigence abandonnée. Préserver Career Journey Architecture B, Career Brain, Recruitment360, J’IA Brain/Policy, Identity V2, sessions et ponts sécurisés, données et offline ; pas de refonte Web/PWA non demandée. Les 117 pages/216 entrées API du référentiel restent baseline, pas preuve d'une recette fonctionnelle.

## État de reprise et règles impératives

- 3/15 passes exécutées = 20 % du nouveau plan par comptage des passes (pas un taux de conformité). A01 exécuté, qualification ouverte. A02–A05 : 0/3. 12 passes restantes maximum planifiées. Si un verrou dépasse l'enveloppe, le documenter et arbitrer explicitement au lieu d'étendre silencieusement le canevas.
- Dernier code A01-P3 : 4642eb9fbfba21e320599aa87ca605b04918a319 ; précédent checkpoint ba673a4b70990e838361128bc6e835e64f7429ce ; branche fix/jobly-b1-freshness-20261201. Relevé CI du SHA technique : Afrique 48108292049, Security 48108291999, B234 48108291976, Build 48108292064, B5 48108292076 SUCCESS ; Android 48108292019 et Identity V2 48108292229 en cours ; B1 48108292094 pending. Job Typecheck and production build SUCCESS (Typecheck et Production build SUCCESS) ; étape Alpha navigation contract sans conclusion explicite dans retour jobs, ne pas certifier séparément ses cinq tests sans logs. Contrôle statique précédemment confirmé : 117/117 routes présentes, 0 route de menu absente et 0 doublon par rôle. Coques admin/institution/mobilité à intégrer. Aucune preuve physique ni de nouveaux tests lors de cette replanification.
- J’IA : 97 JPG dont 96 distincts, 20 MP4 distincts, 3 GLB existants. Références à analyser uniquement en A04 ; visage réel constant, tenues/coiffures programmables. Dossier public ; vérifier droits avant traitement. Ultra exclusivement, pas de High/Adaptive, pas de repli avatar 2D. A04 remplace l'ancien B08.
- À chaque passe : relire le HEAD et ce document ; réutiliser l'existant ; traiter le périmètre intégral de la passe ; conserver les travaux concurrents (fast-forward seulement) ; relever CI même SHA, corriger les régressions ; écrire preuves, limites, statuts et prochain identifiant dans Statut.md et JOBLY-LIVING-EXPERIENCE.md. Aucune validation fictive, aucun déploiement/migration PROD sans gates. NO-GO commercial Identity V2 et réserves backup/restore, OTP/Institution natifs, preview isolée et réconciliation durable inchangés.
- **Prochaine étape unique : A02-P1 (nouveau BULK 02, passe 1/3), après relecture des preuves CI A01.** Aucun travail technique A02 démarré par cette replanification. Les sections historiques suivantes ne doivent plus servir à déterminer la prochaine passe.

---

# CHECKPOINT B02 — passe 2/2 — 08/12/2026

Canevas séquentiel : B02-P2 uniquement. SHA technique `4642eb9fbfba21e320599aa87ca605b04918a319`, 13 fichiers modifiés et ajoutés, commit atomique sur la branche active sans écraser les uploads. Configuration UX six profils dans lib/alpha-navigation.ts, raccordement des composants partagés BottomNav/PageHeader/ExperienceMenu limité au shell Android reconnu par le bridge existant. Web/PWA hors shell : navigation historique conservée. Talent/Recruteur/Partenaire raccordés aux presets existants ; Mobility/Institution/Admin configurés, leurs coques dédiées à raccorder dans B03/B07 selon canevas. Pas de migration native anticipée.
- Talent : 5 onglets dans l'ordre validé, sélection par vraie route et enfants (CV/profil professionnel => Carrière), tiroir secondaire, compte distinct, menu contextuel uniquement si actions réelles. Recruteur 5, partenaire 3. Carrière OS donne accès au profil professionnel, aux CV, Career Brain et Journey. Préserver les liens profonds et l'ancien comportement hors shell.
- J’IA : bouton de conversation dans Career Companion ; événement explicite ouvre JiaConversationSurface existante via JiaPresence, seulement si visible et non suspendue ; aucun deuxième moteur, aucune préférence forcée. Ultra graphique reste B08. En cas d'indisponibilité message explicite. Pas de nouveau stockage/permission.
- Actions contextuelles réelles : détail offre favoris (état local historique) et partage ; CV aperçu/export ATS/optimisé (gardes paiement et busy existants) ; candidatures actualiser (session requise). Ne pas promettre les actions non implémentées ; boutons inline historiques conservés pour éviter régression. Notifications placeholder conservé ; pas de lien fictif pour Messagerie/Mon Afrique/Entreprises.
- Contrôle de l'arbre Git exact et des configurations relues : 117/117 pages présentes, six profils configurés, 0 destination de menu absente, 0 doublon entre onglets/tiroir/compte par rôle. 5 tests Node ajoutés et branchés dans CI. Au relevé : Afrique SUCCESS 48108292049 ; Build 48108292064, Android 48108292019, B5 48108292076, B234 48108291976 queued ; B1 48108292094 pending ; Identity V2 48108292229 et Security 48108291999 in_progress. Aucun résultat Node/build/APK réel confirmé sur SHA exact. Ne pas déclarer B02 vert intégral avant CI et recette réelle. Vérifier menus des coques spécifiques, parcours rôle/session, FR/EN et historique indépendant en B03/B07/B12. Aucune modification PROD ou migration.
- Références J’IA reçues : 97 JPG (96 blobs distincts) et 20 MP4 (20 distincts), 129968407 octets, 3 GLB historiques. Photos/vidéos non analysées visuellement ; dossier public, droits à vérifier ; exploitation B08, visage officiel permanent, coiffures/outfits programmables, Ultra exclusivement. Aucun B08 lancé.
- Prochaine étape séquentielle B03-P1, sous réserve de contrôler CI B02 et corriger les régressions constatées. 3/25 passes engagées/exécutées, qualification B02 ouverte. Identity V2 NO-GO commercial inchangé.

---

# CHECKPOINT — JOBLY Android Alpha / B02 passe 1/2 (08/12/2026)

Mandat : suivre strictement le canevas séquentiel. B02-P1 uniquement ; aucun lancement B03/B04/B08. Ultra exclusif maintenu.

- Matrice 117/117 routes sans doublon, omission ou route ajoutée, contrôlée contre l'arbre Git baseline 10ae1436 puis relue après commit. Registre [docs/e2e/JOBLY-ALPHA-B02-NAVIGATION.json](docs/e2e/JOBLY-ALPHA-B02-NAVIGATION.json), commit 523857f7 ; rapport détaillé [docs/e2e/JOBLY-LIVING-EXPERIENCE.md](docs/e2e/JOBLY-LIVING-EXPERIENCE.md), commit b9c9bfdc. 24 racines onglets, 17 tiroir, 8 profil, 43 enfants, 25 flux directs. Rôles UX ≠ autorisations, garder contrôles existants.
- Candidat 5 onglets Accueil/Emplois/J’IA/Candidatures/Carrière ; recruteur Accueil/Offres/Talents/Candidatures/ATS ; partenaire Accueil/Parrainage/Paiements ; Mobility partenaire Accueil/Demandes/Dossiers/Financements ; institution Accueil/Mobilité ; admin Accueil/Comptes/Opérations/Finances/Pilotage. Profil professionnel dans Carrière ; compte/sécurité/préférences via profil. Tiroir secondaire ; ⋮ uniquement actions réelles contextuelles. J’IA /ai/companion n'est pas la conversation intégrale : raccorder surface existante sans inventer un second moteur. Notifications placeholder ; pas de page autonome Mon Afrique/Messagerie/Entreprises, ne pas créer de liens morts.
- B02-P1 exécutée : contrat et inventaire de routes, pas d'intégration runtime. B02-P2 seule prochaine passe : raccordement/validation de la navigation existante et actions réelles, contrôles des permissions, tests statiques puis runtime si disponible ; ne pas anticiper B03. Deux passes exécutées sur 25 estimées (8 % plan, pas conformité). Aucun code applicatif, production, migration ou déploiement modifié ; historique conservé. NO-GO commercial Identity V2 inchangé.

---

# CHECKPOINT — JOBLY Android Alpha / B01 passe 1/1 (08/12/2026)

**Mandat prioritaire : J’IA Ultra exclusivement, Android Alpha, application entière.** Aucun niveau High/Adaptive ni avatar 2D/clip substitutif comme rendu cible. Préserver identité officielle, modèles et contrats Brain/Policy, atteindre vrai rendu 3D photoréaliste, rig anatomique et visèmes, éclairage cinématique. Si appareil incapable, assistance accessible sans avatar inférieur présenté comme Ultra. Aucun rendu Ultra nouvellement implémenté durant B01.

- Référentiel détaillé et annexe exhaustive de chemins : [docs/e2e/JOBLY-LIVING-EXPERIENCE.md](docs/e2e/JOBLY-LIVING-EXPERIENCE.md), commit b805fce79731b8b45da1e6e953157f378c589d11. Branche active fix/jobly-b1-freshness-20261201, baseline 04c4a028a697ecdddb80b89a2ba4a6339d9ee063 ; 1171 fichiers, 117 pages, 216 entrées API, 15 fichiers Android, 145 assets J’IA, 3 modèles GLB. Arbre récursif non tronqué. Main c1ea3d92 diverge (73 avance / 1 retard), réconciliation non destructive nécessaire. Ne pas repartir de main ni écraser les travaux Identity V2.
- CI baseline : 7 campagnes SUCCESS, Identity V2 48093122908 CANCELLED. Android 48093123230 SUCCESS ; ne pas assimiler laboratoire debug Compose/Navigation3 à app native complète. MainActivity reste WebView sécurisée. Aucun nouveau build/runtime durant cette passe documentaire.
- Navigation candidat : 5 onglets Accueil, Emplois, J’IA, Candidatures, Carrière ; tiroir secondaire, profil compte, ⋮ exclusivement contextuel. Autres profils adaptés ; B02 fixe matrice de routes/rôles/actions. Aucun enrichissement métier non demandé.
- Plan : 12 BULKS, 25 passes estimées (1/2/3/2/2/2/2/3/2/2/2/2), cycles groupés 8–10. B01 passe d'inventaire technique exécutée ; couverture fonctionnelle sémantique et runtime non certifiées. B02-1 + B03-1 + B04-1 + B08-1 selon dépendances ; analyser les 3 GLB et vérifier identité/rig avant intégration. Ne pas considérer les tâches B02/B08 comme déjà terminées.
- NO-GO commercial Identity V2 maintenu, flags PROD inchangés, backup/restore, preview E2E isolée, OTP/Institution natifs, APK physique et réconciliation durable à prouver. Aucun changement métier, production, déploiement, paiement, migration ou dépense. Tous les checkpoints antérieurs préservés.

---

# CHECKPOINT UI/UX — JOBLY Living Experience Alpha (08/12/2026)

Refonte engagée, voir docs/e2e/JOBLY-LIVING-EXPERIENCE.md. Web : navigation principale 4+Plus, tiroir, menu ⋮, transitions, J’IA 3D officielle à la demande. Android : laboratoire debug séparé Compose Material3/Navigation3, MainActivity sécurisée conservée. CI à qualifier ; pas de migration métier, pas de déploiement. Identity V2 verdict NO-GO conservé.

---

# CHECKPOINT FINAL — BULK 4 passe 3/3 (08/12/2026)

Passe 3/3 exécutée. SHA technique 38551208 : 29/29 tests auth et simulation UI, cinq marqueurs Security Core, Build/Afrique verts ; B1/B234 pending, Android/B5 non déclenchés sur SHA final. Répétition PROD P0+V2 combinée PASS, marker JOBLY_PROD_COMBINED_REHEARSAL_OK, 3 alias, 184 policies, RPC service-only, rollback vérifié indépendamment (0 policies, 0 colonnes, ancien hash RPC, 9 User/10 Auth/5 Application/7 objets). E2E migration 20261208143925 confirmée. Vercel aucun déploiement SHA final, PROD ancien c5fd570a. 8/8 passes exécutées ; NO-GO commercial, backup/restauration intégrale, CI exacte, OTP et Institution natifs, preview isolée, APK final et réconciliation durable non prouvés. Dossier unique docs/e2e/JOBLY-IDENTITY-V2-FINAL-VERDICT.md. Ne pas créer de nouveaux chantiers ni modifier PROD sans gates.

---

# CHECKPOINT — complément passe 2/3

Complément passe 2 : HEAD ee1589ae constaté après erreur transitoire GitHub ; conserver son travail existant (tests route réelle avec fixtures, cycle vie). Correctif complémentaire génération de requête pour invalider réponses tardives après déconnexion, révocation, changement de périmètre et passage hors ligne ; test statique correspondant. APK debug baseline e714a86a pointe production historique, pas preview Identity V2 ; émulateur jobly.test. Aucun déploiement. Les preuves CI du nouveau code restent à lire.

---

# CHECKPOINT IAM — BULK 4 passe 2/3 (08/12/2026)

BULK 4 passe 2/3, 08/12/2026. Base e714a86a : 47/50 jobs SUCCESS, 3 E2E B234 en cours, 0 échec au relevé. Android 3/3 (run 48086063597, debug APK artifact 16177868609, digest sha256:cce0e2a07f54c7313bb265bb2805c18ca068d24d2e923c8d01b40820691aa5a9, non expiré ; émulateur API35 job 147546760065). APK debug ≠ commercial ni recette Identity V2 physique. UI flag-on simulation SUCCESS 48086063526, artifact 16180255612 ; ne pas assimiler à Auth native. Correction cockpit : effacement données au changement institution, déconnexion/révocation, revalidation retour au premier plan et réseau ; tests exécutables route réelle transpillée avec DB/Auth simulées : refus anonyme/non-membre/inactif/hors périmètre/flag-off, agrégats isolés, zéro réel, erreur 503. Test statique cycle de vie. CI nouveau SHA à lire. Vercel projet canonique jobly-c0.6.5.1 : requête SHA e714a86a retourne 0 déploiement ; dernier PROD READY c5fd570a, ancienne preview même SHA. Pas de preview isolée confirmée ni liaison Git visible dans réponse projet ; ne pas déployer sans preuve environnement E2E isolé et flags non-PROD. Aucun secret ni compte réel utilisé, aucun changement PROD. OTP SMTP et notification réelle non prouvés ; sauvegarde/restauration et réconciliation restent gates. Passe 3 : relever résultats finaux, dossier GO/NO-GO, backup/restore et preview exact, ne pas déclarer GO commercial si preuves absentes.

---

# PREUVES — BULK 4 passe 1 (08/12/2026)

Relevé CI 08/12/2026 : SHA technique e714a86a5c8e7b69bb870de3394bad8447be82d3. Jobly Security Core — isolated migration tests: in_progress (48086063486) ; JOBLY Identity V2 — flag-on UI isolation: in_progress (48086063526) ; Jobly CI — Typecheck & Build: in_progress (48086063570) ; JOBLY B2 B3 B4 — qualification simultanée: pending (48086063467) ; Verify Africa source registry: success (48086063537) ; JOBLY B5 — préparation production: in_progress (48086063713) ; Android J'IA WebView: in_progress (48086063597) ; JOBLY B1 — qualification parallèle: queued (48086063593). SHA précédent e4aec3b1 : JOBLY B2 B3 B4 — qualification simultanée: in_progress (48085084425) ; JOBLY Identity V2 — flag-on UI isolation: in_progress (48085084281) ; Verify Africa source registry: success (48085084190) ; JOBLY B1 — qualification parallèle: cancelled (48085084401) ; Jobly Security Core — isolated migration tests: success (48085084111) ; Jobly CI — Typecheck & Build: success (48085084105) ; JOBLY B5 — préparation production: success (48085084004). Une annulation n'est pas une réussite ni un échec de code. La recette native OTP et Institution reste non démontrée. Passe 2 : résultats exacts CI, recette isolée des accès Institution, test appareil/émulateur et PWA, préparer preview isolée et dossier de livraison ; ne pas inventer une preuve SMTP. Maintenir les gates backup/restore, réconciliation et flags PROD OFF.

---

# CHECKPOINT IAM — BULK 4 passe 1/3 (08/12/2026)

BULK 4 passe 1/3, 08/12/2026. Base e4aec3b1 ; Security Core et Afrique SUCCESS, autres campagnes en cours/attente au relevé. Inventaire E2E : Institution, InstitutionMember, Profile.institutionId, Application, CareerJourney, MobilityProgram, InstitutionCommunication présents ; InstitutionPartnership/Project/Report/KpiTarget et anciennes tables Access/Session absentes. Nouveau cockpit sous flags : login commun, contrôle getAuthUser + membership INSTITUTION_ADMIN et institution active, sélection stricte, données agrégées par institution (aucun profil individuel exposé), erreurs non transformées en zéro, performance sur cohortes actuelles, modules historiques indisponibles explicitement signalés. Legacy cookie/login bloqués sous flags ; ancien écran conservé flag-off. Mobility préservé et lien retour. Pas de données inventées, aucun nouveau droit ou création de compte. PWA cache v4 : requêtes Authorization/RSC/callback hors cache, réponses private/no-store exclues ; tests unitaires service worker et portée institutionnelle, simulation navigation anonyme et mobile/desktop enrichie. Android APK/physique, recette institution réelle et OTP SMTP toujours à qualifier en passe 2. Préflight GO/NO-GO : migration E2E présente, flags PROD OFF, aucune mutation PROD ; backup/restauration/réconciliation, preview isolée, signature et tests natifs restent gates. Aucun nouveau chantier. CI du nouveau SHA à lire.

---

# CHECKPOINT IAM — BULK 3 passe 2/2 (08/12/2026)

Passe 2/2 : revue récupération, contrat reset strict action+password+confirmation, fermeture session native en cas de grant rejoué, identité inattendue ou modification non confirmée ; contact no-sniff. Baseline 29dcc8bf : 5/7 campagnes success, B1 et UI en cours au relevé. Pas de preuve de réception SMTP ni notification réelle ; aucun envoi aux comptes historiques. Aucun changement PROD. Les deux passes sont exécutées mais clôture native non certifiée ; CI du nouveau SHA et boîte de test contrôlée restent nécessaires. Ne pas activer les flags PROD.

---

# CHECKPOINT IAM — BULK 3 passe 1 (08/12/2026)

- Migration E2E jobly_identity_v2_registry_native_session appliquée avec succès le 08/12/2026, projet ofqqrryamslxoqkklraw exclusivement. Préflight : aucune campagne in_progress, 5 utilisateurs/alias, zéro doublon/vide, tables V2 absentes. Postcheck : 5 alias, 185 politiques, RPC client false/service true, fingerprint historique inchangé 4a20abc5c5c11e4d4824f98cb12b5b95. Code a7cbc132 : 7/7 campagnes SUCCESS. Aucun changement PROD.
- Corrections contact/recovery : signal générique envoi non confirmé, fermeture sessions inattendues/rejeu/échec cookie. Qualification CI à relever. Boîte de test et configuration SMTP/templates non accessibles par outils actuels, recette native et notification réelle non exécutées. Voir docs/e2e/JOBLY-IDENTITY-V2-BULK3.md. Flags PROD OFF. Passe 2 conditionnée à la recette réelle ; aucun nouveau chantier.

---

# PREUVES — BULK 2 passe 2/2 (08/12/2026)

- Code a7cbc132 ; Security Core SUCCESS 48080472255/job 147526824934, cinq marqueurs SQL vérifiés. Répétition V2 réelle E2E : JOBLY_V2_REAL_SCHEMA_REHEARSAL_OK, 185 politiques, RPC serveur seul, session manquante refusée, rollback confirmé et zéro politique résiduelle. Aucun changement DB durable.
- Les deux passes prévues du BULK 2 sont exécutées. Clôture opérationnelle NON certifiée : B1 intégrée 48079425021/job 147523081525 encore active et prochaine B1 pending. Migration permanente E2E non installée, recette native et CI complète restantes. Ne pas modifier PROD. Procédure d'installation et preuves dans docs/e2e/JOBLY-IDENTITY-V2-BULK2.md. Prochain mandat : vérifier fin recettes et cleanup, installer V2 E2E sous préconditions, puis BULK 3. Aucun nouveau chantier.

---

# CHECKPOINT IAM — BULK 2 passe 2/2 (08/12/2026)

- Base d54d8d4e, code 7edda814 : Security/build/B234/UI/Afrique SUCCESS, B1 encore en cours au relevé. Contre-audit : garde SQL V2 couvre état natif avant registre, RPC service-only vérifie session active, API getAuthUser/login et Mobility raccordées, callback OAuth contrôle identité gérée. Tests SQL/TS étendus ; CI du nouveau SHA à lire.
- Migration versionnée staged V2, E2E permanent soumis à rehearsal et absence d'activité concurrente de fixtures. Aucun compte réel ni PROD modifié. Advisor préexistant pg_net public et protection native mot de passe compromis désactivée, pas de changement de plan. Rapport BULK2 et plan 12 actualisés ; ne pas extrapoler à recette OTP native.

---

# PREUVE CI — BULK 2 passe 1 (08/12/2026)

- Security Core du SHA 7edda814 : job 147523079173 SUCCESS (run 48079425547), quatre marqueurs confirmés dans les logs : JOBLY_MANAGED_ACTIVATION_SCHEMA_SMOKE_OK, JOBLY_MANAGED_LIVE_STATUS_SMOKE_OK, JOBLY_IDENTITY_NATIVE_STORAGE_GUARD_SMOKE_OK, JOBLY_IDENTITY_CONCURRENT_ALIAS_SMOKE_OK. Preuve de concurrence et garde Auth/Storage sur fixture CI jetable ; pas de recette native réelle ni de migration permanente. 

---

# CHECKPOINT IAM — preuves BULK 2 passe 1 (08/12/2026)

- Baseline BULK 1 4acff6bb : 50/50 jobs, 8/8 campagnes SUCCESS. Candidat BULK 2 7edda814 : répétition exacte sur JOBLY-E2E réussie, marker JOBLY_IDENTITY_V2_REAL_SCHEMA_REHEARSAL_OK ; 5 alias, index normalisé, 184 policies public, 1 storage.objects, aucun SELECT client sur tables sensibles. Relecture rollback_verified=true, 0 policy résiduelle, 5 comptes/5 alias conservés. Pas de migration permanente ni déploiement.
- CI 7edda814 : JOBLY Identity V2 — flag-on UI isolation in_progress (48079425270) ; JOBLY B2 B3 B4 — qualification simultanée in_progress (48079425468) ; Jobly CI — Typecheck & Build in_progress (48079425201) ; JOBLY B1 — qualification parallèle in_progress (48079425021) ; Jobly Security Core — isolated migration tests success (48079425547) ; Verify Africa source registry success (48079425118). Ne pas déclarer tests concurrence/native/Storage verts sans preuves. Voir docs/e2e/JOBLY-IDENTITY-V2-BULK2.md. Passe 2 = contre-audit et clôture du registre/isolation, sans extension. Flags PROD OFF.

---

# CHECKPOINT IAM — BULK 2 passe 1/2 (08/12/2026)

- Base 4acff6bb. BULK 1 UI flag-on 48077079138 SUCCESS ; Build/B5/B234/Android/Security/Afrique SUCCESS, B1 en cours au relevé. 
- Préflight E2E : 182 public et 10 Storage RLS, zéro doublon/vide, 5 aliases, droits client UPDATE username/role et INSERT User absents, tables V2 absentes. Premier rehearsal échec 42501 storage.migrations (propriétaire fournisseur), rollback vérifié ; storage.objects rehearsal isolé OK puis rollback. Migration staged V1 dans docs/e2e/migrations, cible public + storage.objects, garde live Auth sessions/email/ban/pending, retrait alias sur suppression, test concurrence à deux connexions et Storage/RLS. Aucun changement PROD, aucun compte réel modifié.
- Voir docs/e2e/JOBLY-IDENTITY-V2-BULK2.md, plan 12 actualisé. Qualification nouvelle SHA et répétition exacte encore à relever. Pas de CLI disponible, migration hors dossier auto-déployé. Flags OFF, pas de migration permanente. Passe 2 : contre-audit, concurrence, preuves natives, validation et clôture sans extension.

---

# CHECKPOINT IAM — BULK 1 passe 1 (08/12/2026)

- Mandat : traiter simultanément 01 UI, 02 habilitations, 03 banc de recette. Base 78938f6a ; référence code 45c49d4a, CI 49/49. Nouveau candidat : préfixe JB fixe à l'activation, UI activation/récupération FR/EN, libellés inscription, conservation saisie historique, erreurs de connexion sans détails techniques, no-store. Tests garde managed et contrats rôles; aucun changement de privilège. 
- Banc flag-on loopback, aucun secret réel, simulation navigateur FR mobile et EN desktop, contrat trois champs / deux champs et contact. Workflow jobly-identity-v2-ui.yml. Préflight natif BLOQUÉ jusqu'à migration isolée BULK 2 et canal OTP de test BULK 3. Aucun compte ni donnée réelle modifié, flags PROD OFF. 
- Référentiel docs/e2e/JOBLY-IDENTITY-V2-BULK1.md et plan 12 actualisé. Résultats CI nouveau SHA à lire ; traduction historique partielle et recette réelle restantes. Pas de clôture anticipée ni de bascule. Aucun élargissement des 12 chantiers.

---

# CHECKPOINT IAM — plan de clôture 12 chantiers / 4 BULKS (08/12/2026)

- Baseline code 45c49d4a : 49/49 jobs et 7/7 campagnes SUCCESS vérifiés directement ; B1 19/19, B234 13/13, B5 9/9, Build 3/3, Android 3/3, Security Core 1/1, Afrique 1/1. Job 147492175788 confirme les deux marqueurs SQL JOBLY_MANAGED_ACTIVATION_SCHEMA_SMOKE_OK et JOBLY_MANAGED_LIVE_STATUS_SMOKE_OK ; jobs 147492176617/147492176391 : No known vulnerabilities found. Verrou unzipper levé sur ce SHA. Auth fixture job 147492220670 : 12 checks PASS, cleanupVerified true, existingAccountsModified false. Ne pas extrapoler au parcours natif flag-on.
- Plan borné demandé : 12 chantiers répartis par facilité en quatre BULKS (3 chacun) ; BULK 1 consolidation rapide = 1 passe ; BULK 2 registre/isolation = 2 passes ; BULK 3 activation/récupération/contacts = 2 passes ; BULK 4 intégration Institution/Web/PWA/Android/GO-NO-GO = 3 passes. Total estimé 8 passes de bulk, travaux indépendants parallélisables. Chaque chantier a critères de clôture et preuves. Voir docs/e2e/JOBLY-IDENTITY-V2-CLOSURE-12.md, référentiel prioritaire pour reprise.
- Prochain mandat : BULK 1 passe unique, sans extension ; dépendances banc -> migration isolée -> recette native -> qualification finale. Flags PROD OFF, aucun compte réel touché, verrous sauvegarde/restauration/réconciliation et preview isolée maintenus. Les 100 % CI ne constituent pas le GO commercial. Ce commit est documentaire uniquement et ne modifie pas la baseline code.

---

# CHECKPOINT IAM — correction contre-audit et dépendances (08/12/2026)

- Révision 527afe54 publiée (16 fichiers, cinq lots), campagne SQL échec identifié 147490580903 : dollar-quoting tronqué, corrigé sans désactiver le contrôle. Contrôle disponibilité V2 authentifié et compte propre historique préservé, CAS sur update alias, ILIKE littéral. 
- B5 : correction unzipper 0.12.4 et fs-extra 11.3.1, versions et intégrités vérifiées via métadonnées officielles registre npm obtenues par Firecrawl. package.json et pnpm-lock.yaml alignés. Aucune exclusion; installation frozen et audits stricts à confirmer. 
- Voir docs/e2e/JOBLY-IDENTITY-V2-FIVE-BULKS.md. Flags OFF, pas de migration, pas de compte réel ni de déploiement. Tous les lots restent soumis à recette native et CI.

---

# CHECKPOINT IAM — traitement groupé 5 BULKS (08/12/2026)

- Base c5ffac50 : build et Security Core SUCCESS, job 147483650990 JOBLY_MANAGED_ACTIVATION_SCHEMA_SMOKE_OK ; B5 7/9 (147483656011/147483656083 audit dépendances). Nouveau lot : preuve e-mail native après configuration, pending jusqu'à OTP, garde état/statut live, RLS suspendu/actif, registre alias retirés et ILIKE littéral, raccord Institution Mobility via membership réel, liens Partenaire, tests et reprise UI.
- Inventaire SQL réel E2E/PROD : InstitutionAccess/InstitutionSession absentes, InstitutionMember présente, tables candidat absentes, 0 vue publique non-invoker et 0 SECURITY DEFINER publiques accessibles clients. Staff inchangés. Pas de migration, compte réel ou envoi OTP. Flags OFF. Nouveau SHA à qualifier.
- Voir docs/e2e/JOBLY-IDENTITY-V2-FIVE-BULKS.md pour preuves et limites : recette native, états incertains, cockpit historique, notifications et appareil physique ; CVE unzipper reste ouverte. Backup et PROD verrouillés. Aucun lot déclaré clôturé sans preuve.

---

# CHECKPOINT IAM — renouvellement et qualification isolée (08/12/2026)

- Premier commit activation 3ad97b7a publié. Renouvellement code par ADMIN maître propriétaire intégré, limites cumulatives 5 essais par invitation, CAS, code précédent invalidé, audit sans code. Ouverture métier refusée si jobly_managed_v2 sans email confirmé ; pas d'auto-confirmation, voie de vérification native à qualifier. Cas incertain COMMITTING et intervention support restent ouverts.
- Tests statiques ajoutés ; workflow Security Core enrichi avec fixture PostgreSQL jetable et contrôles alias retiré, collision casse, RLS pending, accès historique et permissions. Aucune migration sur E2E/PROD ; aucun résultat anticipé. Référence docs/e2e/JOBLY-MANAGED-ACTIVATION.md.
- Flag managed OFF, aucun compte réel, aucun déploiement. CI du commit initial en cours au relevé, nouvelle SHA à qualifier. Priorité suivante : résultats CI, recette native en environnement isolé, réconciliation état/Auth, preuve e-mail, alignement Institution/Staff, B5 vulnérabilité et verrous backup.

---

# CHECKPOINT IAM — première activation administrée (08/12/2026)

- Base 892a0573, référentiel JB confirmé. Nouveau candidat première activation administrée intégré à l'existant ADMIN maître, UI remise privée du code, écran /auth/activation, API POST code / PUT trois champs, HMAC dédié, 10 min/72h/5 essais, cookie autorisation 5 min, CAS anti-rejeu, mot de passe permanent séparé, HIBP, garde app_metadata pending dans getAuthUser et login. Flag NEXT_PUBLIC_JOBLY_MANAGED_ACTIVATION_ENABLED désactivé par défaut. Aucun compte créé ni modification PROD.
- Candidat SQL hors migrations docs/e2e/JOBLY-MANAGED-ACTIVATION-CANDIDATE.sql : index normalisé, registre alias et trigger, état activation service-only, politiques restrictives pending. Non exécuté, pas de certification atomicité Auth/DB ni couverture RLS complète. Voir docs/e2e/JOBLY-MANAGED-ACTIVATION.md : gates renouvellement, preuve e-mail, reprise états incertains, notification, API/RLS/Storage, institution/staff, CI et E2E. Ne pas activer les flags avant qualification.
- CI 892a0573 : Build, B234, Android, Security Core, registre Afrique SUCCESS ; B1 pending, B5 FAIL. Maintien des seuils stricts. Aucun déploiement ni migration, verrous backup et réconciliation préservés.

---

# CHECKPOINT IAM — attribution JB et inscription autonome (08/12/2026)

- Référence de travail 1b8cce98. Référentiel FAMILLE-NAXA 3632bdbafc7279c5248c7ca1c999ac96030fbc64 : préfixe JB confirmé. Socle lib/identity-v2.ts, suggestion API authentifiée après e-mail vérifié avec Security Core, suffixes numériques, contrôle de format serveur et conservation de l'identifiant existant ; confirmation et politique mot de passe V2 sur accueil/onboarding Google sous flag NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED désactivé par défaut. Tests unitaires intégrés à test:auth.
- Inventaire SQL E2E/PROD lecture seule : index username unique sensible à la casse, 0 doublon normalisé et 0 identifiant vide dans chacun. Script de répétition index normalisé prêt hors migrations, non exécuté. Suggestion non réservée : registre historique, atomicité, première activation administrée, fermeture métier/RLS, messages distincts et recettes réelles encore ouverts. Voir docs/e2e/JOBLY-IDENTITY-V2-ALIAS.md.
- CI 1b8cce98 : Afrique et Security Core SUCCESS, B5 7/9 avec deux échecs audit strict (147471661228 et 147471661414), nouvelle alerte HIGH unzipper <=0.12.3 via exceljs (GHSA-2756-j7rr-9464). Pas de seuil diminué ni de modification dépendance dans ce lot IAM. B1/B234/build non terminés au relevé.
- Aucun déploiement ni migration, aucun compte modifié. Verrous backup et PROD préservés ; qualification nouvelle SHA obligatoire. Ne pas activer le flag.

---

# CHECKPOINT IAM — contre-audit de la récupération (08/12/2026)

- Premier commit 7b9e156d publié, six campagnes observées : registre Afrique SUCCESS, B1/B234/B5/build/Security en file au relevé. Aucun résultat anticipé. Audit du test navigateur historique : ancien intitulé « E-mail envoyé » devenu « Demande enregistrée », adaptateur E2E aligné avec vérification explicite de la réponse générique, sans retrait du contrôle de requête ni du rejet token invalide.
- Correctif de défense en profondeur sur le lien historique : mémorisation en RAM de l'identité vérifiée et contrôle getUser avant changement, refus si identité courante différente ; erreur de déconnexion distinguée du changement réussi. Minimum 8 points de code Unicode. Nouvelle qualification requise. Aucun changement PROD ou flag.

---

# CHECKPOINT IAM — récupération autonome JOBLY Identity V2 (08/12/2026)

- Mandat utilisateur : implémenter le parcours de récupération de compte et actualiser la continuité. Reprise du candidat de travail b55b67fb ; préservation de la référence qualifiée 1e22e718 et des verrous backup/PROD. Aucun changement main, PROD ni compte réel.
- Parcours par lien : garde recovery explicite au lieu d'une session ordinaire, deux champs, politique 8 caractères sans composition avec limites techniques et HIBP, retour connexion et tentative de logout global. Requalification lien/PKCE/Android requise.
- Parcours code e-mail candidat : /auth/recovery et /api/auth/recovery, flag NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED désactivé par défaut. Challenge 10 min, code natif 6 chiffres, cinq essais par preuve et limites cumulatives, grant chiffré HttpOnly 5 min, consommation unique sur registre existant, récupération identifiant après preuve, réinitialisation native et révocation contrôlée. Aucune création de compte ni transfert de token métier au navigateur par la voie code. Modèle de compte historique préservé. Pas de nouvelle dépendance ni migration.
- Voir docs/e2e/JOBLY-IDENTITY-V2-RECOVERY.md pour gates : configuration Recovery template/code et expiration du fournisseur, envoi réel isolé, anti-rejeu/concurrence, invalidation native/JWT, notification, Web/Android, institution/Staff distincts et WhatsApp non configuré. Aucun GO production ni couverture Identity V2 globale anticipée. Tests statiques ajoutés ; résultats CI de ce nouveau SHA à vérifier. Rôle Principal Enterprise IAM & Security Architect.

---

# CHECKPOINT Principal Disaster Recovery Engineer / CRO — verrou backup prioritaire (07/12/2026)

- Candidat 1e22e718 et qualification 49/49, 511/511 préservés. Mandat utilisateur : boucler prioritairement backup/restauration. HEAD 1f6acb68 confirmé identique. Organisation Jobly kdpzxekcxvgodzgcwwve plan Free reconfirmé, PROD mpoyaegtwtmhookdzqdy ACTIVE_HEALTHY eu-west-1. Documentation officielle Database Backups et Backup and Restore using CLI relue : Free export logique externe ; backup DB exclut les octets Storage. Restauration sur source ou E2E partagée interdite.
- Inventaire réel lecture seule : pg_database_size=227175571 octets (taille physique approximative, non taille dump), 181 tables publiques, 10 auth.users, 9 User, 5 Application. Sept buckets, sept objets, taille déclarée totale 1598869 octets : profile-photos public 4 objets 1067439 octets ; talent-cvs privé 3 objets 531430 octets ; 5 autres buckets privés vides. Aucun chemin d'objet, contenu, donnée individuelle ou secret exporté. Réinventorier à l'instant du backup.
- Preuve existante réutilisée : job 146474879067 LOT-08 atomic refund on isolated PostgreSQL, 07/12/2026 07:39:47 UTC B1_REFUND_PG_DUMP_RESTORE_OK, sur candidat 1e22e718. Fixture locale, ni archive PROD, ni Auth/Storage complet. Aucun nouvel export PROD ni restauration réelle effectués.
- Recherche des capacités connectées : Supabase installé, pas de tool d'export backup complet ni transfert Storage/restore d'archive ; restore_project = réactivation projet, pas restauration d'un dump. Recherche plugin backup PostgreSQL/stockage chiffré n'a pas révélé de capacité de sauvegarde/restauration Supabase intégrale. Pas de machine locale de confiance contrôlable avec accès DB et volume chiffré dans cette session. Ne pas contourner en récupérant clés Vercel, fichiers personnels ou identifiants. Aucun changement de plan, aucun coût.
- Runbook existant docs/e2e/JOBLY-BACKUP-LOCAL.md enrichi d'un protocole opérateur condensé et critères de reçu vérifiables : export rôles/schema/data + historique et modifications Auth/Storage si requis, copie séparée tous objets, configurations distinctes, restauration isolée, comparaisons avant/après et vérification SHA256. Aucun dump dans GitHub/CI/chat ; les fichiers source et le reçu détaillé restent sur support chiffré. Fenêtre stable ou snapshot cohérent nécessaire pour éviter des exports séparés incohérents. L'exécution opérateur locale est le verrou concret ; pas de nouveau développement ni relance CI.
- GO CI maintenu. Backup PROD complet et restauration isolée JAUNE/BLOQUÉ tant qu'absence de preuve. Ne pas committer le lot SQL permanent 1f6acb68 (rehearsal seul) avant levée du verrou. Aucun changement PROD, autre application ou déploiement.

---

# CHECKPOINT CRO / CTO / DBA — mandat six priorités, rehearsal P0 réussi (07/12/2026)

- Référence gelée release/jobly-20261207-reconciled : 1e22e718441ed739613a593cfdf505d6da4637a0, compare identical, 7 workflows SUCCESS, 49/49 jobs et 511/511 assertions du checkpoint précédent. HEAD initial b040f489 identique. Aucun changement du candidat applicatif ni main.
- P0-1 : préflight PROD/E2E par métadonnées : index UNIQUE authSessionId et (userId,deviceId) présents des deux côtés ; 0 groupe doublon, PROD 3 sessions/1 offre, E2E 61 sessions/0 offre au relevé. RPC EXECUTE anon/authenticated refusé, service_role autorisé des deux côtés. PROD hash 27dab49dc7782d293537dcb74a78ede1, E2E 59f5fb0a1c154914fd30a7be5117df76. Réemploi exact migration 20261002100000_lot_e_recruiter_africa_market.sql (blob b79a64de8f4239d0ed164eced9a43c4444f387d3), et définition RPC E2E. Une première requête de lecture métadonnées avait une parenthèse excédentaire, corrigée sans mutation.
- Rehearsal réel PROD transaction BEGIN, lock_timeout 1500ms, statement_timeout 20s, garde empreinte/absence colonnes/doublons/index, ajout des deux colonnes avec défauts, contraintes et deux index, remplacement RPC, contrôles hash/ACL/colonnes/contraintes/index/défauts. Résultat JOBLY_P0_RECONCILIATION_REHEARSAL_OK, 1 offre, 3 sessions. ROLLBACK explicite et requête indépendante : ancien hash 27dab49dc7782d293537dcb74a78ede1, 0 nouvelles colonnes, 1 offre, 3 sessions, 10 Auth, 9 User, 7 objets Storage. Aucune mutation permanente, aucune simulation de comportement de session sur comptes réels. SQL reproductible archivé docs/e2e/JOBLY-P0-RECONCILIATION-REHEARSAL.sql, hors migrations et ROLLBACK obligatoire. Le lot ne couvre que les deux écarts prioritaires, pas les 6 autres colonnes ni tous les numeric/CVShare. Les routes profile, photo, sauvegarde compte inspectées n'utilisent pas directement les 6 autres colonnes ; inventaire exhaustif des appels encore ouvert. Ne pas supprimer ou ajouter les champs sans analyse d'usage.
- P0-2 : runbook JOBLY-BACKUP-LOCAL.md et preuve locale b1-refund-backup-restore.sh préservés. Connecteur sans export complet DB/Auth/Storage, aucune destination chiffrée ou instance de restauration indépendante accessible. Le script local fixture ne prouve pas une restauration de PROD. Pas de données exportées vers GitHub/CI/chat ; garde obligatoire non levée. Action opérateur via dashboard PROD et machine de confiance chiffrée, rapport non sensible seulement.
- P0-3 : Vercel canonique toujours PROD READY c5fd570a89260111b8b912c5efce3bc435f6df76 ; zéro déploiement candidat 1e22e718, zéro variable spécifique à la branche release/jobly-20261207-reconciled. Aucune preuve isolation, pas de déploiement. Ne pas recopier secrets PROD, vérifier liaison Git canonique et variables preview E2E/externes avant build.
- P0-4 : branche réconciliée qualifiée, workflow actuel vercel-production.yml (blob ac95b81ad290fb844f54bf32d1b04db49e069bd3) manuel main + reçus, CLI @latest, token scope job et argument, --prod immédiat. Garder désactivé jusqu'à preuve backup, migration permanente et preview, durcir version CLI/étapes credentials et stage/promotion. Aucune modification workflow/main ni déploiement.
- P1-5 : sources app/legal/privacy/page.tsx et terms/page.tsx relues : identité juridique/contact/droit applicable/conservation non finalisés, pages du 11/09/2026. Visibilité profil API existe et confirmée dans recettes E2E, mais stockage historique public demeure ; les champs de consentement/visibilité photo E2E ne sont pas utilisés dans la route actuelle. Pas de conformité juridique prétendue, pas de coordonnées/durées inventées. Validation exploitant/juriste et traitement historique requis.
- P1-6 : Android APK debug du candidat réconcilié, artefact 16038549423 non expiré, build et émulateur verts. README et build.gradle.kts audités : base URL par défaut PROD, paramètre joblyBaseUrl pour preview, release minification mais aucune configuration signature commerciale dans fichier ; RECEIVE_SMS requiert test permission/réception sur téléphone marchand réel. Ne pas tester paiement réel sur PROD ni installer APK de debug comme release. Appareil physique, signature et intégrations externes non accessibles à ce tour.
- Verdict six cellules : préparation réconciliation ciblée VERT, application permanente JAUNE ; sauvegarde/restauration, preview, déploiement, conformité, Android physique/intégrations JAUNES. Aucun vert artificiel. Aucun coût supplémentaire, aucune autre solution, aucune donnée PROD modifiée. Prérequis critiques opérateur : destination chiffrée et restauration vérifiable, accès/config preview canonique isolée, identité juridique validée, appareil/signature. Reprendre précisément à ces gates, pas relancer les CI vertes sans changement.

---

# CHECKPOINT CTO / DBA / Release — fusion 49/49, 511/511, écarts PROD/E2E objectivés (07/12/2026)

- HEAD initial 0a395731 identique. Fusion 1e22e718441ed739613a593cfdf505d6da4637a0 : sept campagnes terminées 49/49 SUCCESS, B1 19/19 (47773400558), B234 13/13 (47773400448), B5 9/9 (47773400657), Build 3/3 (47773400504), Android 3/3 (47773400468), Security 1/1 (47773400505), Afrique 1/1 (47773400419). Journaux B1 383/383 (146474878525), B2 50/50 (146474878152), B3 43/43 (146474878260), B4 35/35 (146474878369) = 511/511, cleanupVerified=true sur quatre matrices. Android émulateur 146474878613 BUILD SUCCESSFUL. Branche release/jobly-20261207-reconciled créée sur SHA exact et compare identical. Ancienne référence qualifiée 05b72ac préservée. Aucun changement de main ou Vercel.
- Reprise runbooks docs/e2e/JOBLY-BACKUP-LOCAL.md, JOBLY-PROD-RECONCILIATION.md et scripts/b1-refund-backup-restore.sh : dernier script est exclusivement fixture locale, ne pas l'utiliser sur PROD. Connecteur Supabase initialement en erreur interne puis accès rétabli par lecture bornée. PROD ACTIVE_HEALTHY eu-west-1 ; inventaire réel stable : 181 tables publiques, 0 sans RLS, 10 Auth, 9 User, 5 Application, 7 buckets/7 objets, 0 Payment/Subscription. E2E : 182 tables, 0 sans RLS, 17 Auth, 5 User, 0 Application, 8 buckets/0 objet, 0 Payment, 24 Subscription. Aucun export de données personnelles. Aucun outil backup intégral/restore archive ; E2E list_branches vide, PROD liste indisponible. Sauvegarde locale chiffrée et restauration distincte restent non réalisées.
- Audit contradictoire des métadonnées SQL PROD/E2E, lecture seule : politiques publiques agrégées par table, 154/154 empreintes identiques (pas 154 politiques individuelles). Colonnes (incluant une vue) 182 objets PROD/183 E2E, 164 identiques, 18 divergents, E2E seul api_rate_limit_buckets. Après neutralisation ordre ordinal : 29 écarts de spécification/présence (21 spécifications dont 20 numeric précision/échelle et CVShare.expiresAt sans défaut PROD vs now()+30 jours E2E ; 8 colonnes E2E seules : Profile.educationSummary, experienceSummary ; RecruiterJob.distributionScope, targetCountryCodes ; User.notificationsEnabled, profilePhotoConsentAt, profilePhotoStoragePath, profilePhotoVisibility). Ne pas assimiler les 20 numeric plus contraints en PROD à un défaut sans preuve. Les quatre colonnes photo/notifications doivent être rapprochées des usages et règles métier, pas migrées en bloc.
- Fonctions/procédures public hors extensions : 81 PROD/83 E2E, 80 empreintes identiques, E2E seules consume_api_rate_limit et get_public_home_stats ; route app/api/public/home-stats/route.ts ne dépend pas de cette dernière RPC. Une divergence réelle de fonction register_jobly_device_session : version PROD correspond à ancien modèle migration 20261106083307, E2E ajoute sérialisation par authSessionId et idempotence par session immuable, protection SESSION_OWNER_MISMATCH et préservation DEVICE_REVOKED. Écart Auth prioritaire à qualifier avec index/ACL, données agrégées et rehearsal rollback ; ne pas appliquer sans sauvegarde/règle release. Écart métier avéré candidat : app/api/recruiter/jobs/route.ts écrit distributionScope et targetCountryCodes absents PROD ; risque erreur création offre. Prioriser reprise des migrations existantes et garde transactionnelle ciblée, pas de réexécution historique. CVShare défaut à comparer aux appels explicites. Le vert CI E2E ne démontre donc pas la parité totale PROD.
- Prochaine passe décisive : cartographier usages des huit colonnes, vérifier contraintes/index/ACL de sessions et source des migrations, construire lot ciblé reproductible et rehearsal sans persistance si autorisé. Sauvegarde intégrale/restauration avant application permanente ; preview canonique isolée et conformité toujours ouvertes. Aucun coût, aucune mutation PROD, aucun changement applicatif ni autre solution touchée. Ne pas relancer les 49 jobs verts sans motif.

**Verdict : fusion et 511 assertions validées ; contrôle contradictoire découvre deux réserves prioritaires de parité PROD (création offre, sessions). GO CI, NO-GO production définitive.**

---

# CHECKPOINT CTO / Release / Git — divergence main résorbée sans régression de code (07/12/2026, 08h36 WAT)

- Contrôle initial : branche de travail fdba5a1f inchangée, branche gelée release/jobly-20261207-qualified identique à 05b72ac37a0ec85e60ac57d29b0537cefe819604, sept workflows SUCCESS (49/49 jobs et 511/511 matrices attestés au checkpoint précédent). Aucun acquis rouvert.
- Réconciliation Git réalisée sur branche de travail avec les deux parents fdba5a1fc974719bd501643e378e86e1a33eb447 et main 008e5a783f128bc056db7421debd553646254f8f. Commit de fusion 1e22e718441ed739613a593cfdf505d6da4637a0. Les trois images originales de main sont reprises sans réencodage, blobs vérifiés : vecteezy_a-business-handshake-overlooking-a-bustling-cityscape_57334501.jpg b442566cd85caf48b68cac1ae67da3858e311ffa ; vecteezy_a-group-of-business-people-are-standing-in-a-line_70259235.jpeg d9ca2713ce7ed4ce1ef263f885867ce71cb954e3 ; Équipe africaine au cœur de l’innovation.png 585c0b08098607cd4dae69d970ce5ebef31ed8f4. Vérification récursive des arbres Git : par rapport à fdba5a1f seuls ces trois fichiers et docs/e2e/B5-PRODUCTION-READINESS.md diffèrent. Par rapport à 05b72ac, Statut.md est également documentaire ; code, configuration, dépendances et recettes identiques. Aucun changement d'usage visuel, trois assets racine conservés. Mise à jour non forcée, main non modifiée. Compare main -> branche de travail : ahead 47, behind 0 (avant ce checkpoint), divergence résorbée côté intégration ; gel de référence toujours identique.
- Requalification de la fusion exact SHA par réemploi des sept campagnes existantes : B1 47773400558, B234 47773400448, B5 47773400657, Build 47773400504, Android 47773400468, Security 47773400505, Afrique 47773400419. Tous déclenchés, file/en cours au relevé. Cibles 49/49 et 511/511, ne pas attribuer les anciens résultats à cette SHA.
- Suite : vérifier la fusion qualifiée puis décider avance normale de main uniquement après vérification des gates de livraison. Le candidat initial demeure disponible pour comparaison. Aucun déploiement Vercel ni modification de données PROD, aucune autre solution touchée. Les gates backup complet/restauration isolée, configuration preview canonique E2E, smoke hébergé, conformité, intégrations, cycle de vie des photos et Android physique restent ouverts ; aucune preuve nouvelle de ces gates dans cette passe. Pas de raccourci de sécurité ni multiplication de refontes.

**Verdict : réconciliation Git de préparation réalisée, zéro commit main en retard, code qualifié inchangé ; résultats de requalification de la fusion et livraison opérationnelle encore attendus.**

---

# CHECKPOINT CTO / Release / SDET — candidat gelé, CI 49/49 et matrices 511/511 (07/12/2026)

- HEAD c86bc981 confirmé identique avant action. Qualification définitive de 05b72ac37a0ec85e60ac57d29b0537cefe819604 : sept workflows terminés 49/49 SUCCESS, zéro FAIL/attente. B1 19/19 (47718051776), B234 13/13 (47718051768), B5 9/9 (47718051752), Build 3/3 (47718051769), Android 3/3 (47718051735), Security 1/1 (47718051775), Afrique 1/1 (47718051892). Journaux B1 383/383 job 146298920809, B2 50/50 job 146298920674, B3 43/43 job 146298920694, B4 35/35 job 146298920641 ; total 511/511 et cleanupVerified=true pour les quatre, zéro échec. Android emulator job 146298920564 BUILD SUCCESSFUL. B5 audit sans vulnérabilité connue et XLSX/serveur compilé réussis au précédent relevé de cette même SHA.
- Artefacts vérifiés non expirés sur SHA exacte : B1 matrice 16017070171, UI 16015648340, harvest 16015214184 ; B2 16016337565, B3 16015882677, B4 16016408192 ; APK debug 16016615402. Ces preuves ne couvrent pas appareil physique/signature commerciale ni qualification hébergée.
- Gel du candidat réalisé : nouvelle branche release/jobly-20261207-qualified créée à SHA exacte 05b72ac37a0ec85e60ac57d29b0537cefe819604 ; contrôle compare = identical, 0 ahead/0 behind. Ne pas avancer cette référence sans nouvelle qualification ; ce n'est pas un verrou de protection GitHub configuré. La branche de travail continue de porter le document. Pas de relance CI inutile.
- Réconciliation Git : main à 008e5a783f128bc056db7421debd553646254f8f, divergence 43 commits propres candidat / 3 propres main. Diff inverse : trois images racine (deux vecteezy et Équipe africaine au cœur de l’innovation.png). Pas de force push ni fusion automatique ; préserver ces apports, qualifier le résultat exact de fusion avant promotion. Le workflow existant de production ne fonctionne que par workflow_dispatch explicite sur main avec deux reçus ; vérifier réellement les reçus, droits et cible. Il utilise CLI vercel@latest, token en argument et déploiement immédiat --prod : avant activation, préférer CLI version épinglée, token via env, staging --skip-domain puis promotion du même build après smoke. Aucun changement de workflow exécuté à cette passe.
- Vercel recontrôlé après création branche : production canonique dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM READY, SHA c5fd570a89260111b8b912c5efce3bc435f6df76, zéro déploiement candidat 05b72ac ; zéro variable spécifique à la branche release retournée (ne prouve pas absence de variables globales). Ne pas déclencher preview tant que liaison canonique et isolation E2E de toutes les variables concernées ne sont pas démontrées. Aucun secret lu ni copié, aucun changement Vercel/PROD, aucune autre application.
- Actions de livraison restantes : administrateur Vercel vérifie liaison du dépôt au projet canonique prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ et configure explicitement l'environnement preview de release avec clés E2E, sans secrets PROD ; propriétaire fournit destination de sauvegarde chiffrée contrôlée et environnement de restauration distinct. Les connecteurs actuels ne permettent pas de réaliser/attester le backup intégral ni la liaison requise. Smoke hébergé candidat, conformité juridique, cycle de vie/confidentialité historique des photos, intégrations et Android physique restent ouverts. Ne pas traiter les acquis CI comme un GO LIVE.

**Verdict : GO CI définitif, candidat gelé sur branche dédiée ; NO-GO opérationnel tant que sauvegarde/restauration et isolation preview ne sont pas établies.**

---

# CHECKPOINT CTO / SDET / Release — B2 remplacement 50/50, smoke hébergé historique (07/12/2026)

- HEAD beb74c36 confirmé identique en début de passe. SHA applicative 05b72ac37a0ec85e60ac57d29b0537cefe819604 : premier relevé 44/49, second 47/49 SUCCESS, zéro FAIL. B1 18/19 (47718051776, matrice 146298920809 active), B234 13/13 (47718051768), B5 9/9 (47718051752), Build 3/3 (47718051769), Android 2/3 (47718051735, émulateur 146298920564 actif), Security 1/1 (47718051775), Afrique 1/1 (47718051892). B2 50/50 job 146298920674, remplacement photo et relecture confirmés, ancien objet conservé comme prévu, cleanupVerified=true. B3 43/43 job 146298920694, B4 35/35 job 146298920641, cleanupVerified=true ; total B234 128 assertions. B5 job 146298920891 SUCCESS, audit sans vulnérabilité connue, XLSX et serveur compilé/report anonyme OK. Ne pas anticiper B1/Android ni confondre avec les 510 assertions précédentes.
- Priorité Go-Live plutôt que nouveau cycle de corrections sans motif : contrôle Vercel actuel. Canonique jobly-c0651.vercel.app READY production dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM SHA c5fd570a89260111b8b912c5efce3bc435f6df76. Aucun déploiement du SHA 05b72ac. Projet Git lié retourné par Vercel = v0-project prj_JL91GhMaMMwCR5acwJyYxnVqHMFw, différent de canonique prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ. Pas de déploiement aveugle. Le connecteur de création ne propose pas d'override de variables par déploiement ; la preview de branche active sans isolation confirmée reste interdite. Tentative lecture métadonnées GitHub environments/secrets non supportée par connecteur (aucune valeur de secret recherchée ni exposée).
- Smoke HTTP non mutateur sur production actuelle via TinyFish : page / lue, texte portail JOBLY ; /legal/privacy lue (document 11 septembre 2026, mentions exploitant et conservation encore explicitement à compléter) ; GET /api/profile = 401, GET /api/mobility/partner/reports?format=xlsx = 401 attendus ; GET /api/talent/discoverability inaccessible via outil, aucun statut HTTP probant, ne pas inventer de résultat. Ces preuves concernent c5fd570a uniquement, pas le candidat 05b72ac, pas de recette authentifiée. Aucun envoi, aucune écriture.
- Reprise décisive : vérifier deux derniers jobs puis figer candidat ; établir preview isolée dans le projet canonique (liaison Git et configuration contrôlée, sans recopier secrets/écraser e2e/recette), sauvegarde chiffrée DB/Auth/Storage vers destination contrôlée et restauration isolée, recette hébergée. Les capacités connecteur ne permettent pas encore de démontrer ces deux prérequis. Conformité juridique, visibilité/conservation médias historiques, recette navigateur authentifiée, concurrence déterministe, intégrations et Android physique restent distincts. Ne pas multiplier les campagnes CI vertes en l'absence de modification. Aucune mutation PROD, aucun autre projet modifié.

**Verdict : remplacement photo qualifié E2E, B234 et B5 verts, 47/49 sur candidat ; production accessible mais ancienne SHA, GO LIVE bloqué par sauvegarde/restauration et isolation de release.**

---

# CHECKPOINT CTO / SDET / Release — 49/49 et 510/510 confirmés, réemploi cycle CV (07/12/2026)

- Baseline applicative 888174c10df5f995051a2d4d28ce723bfc5c4ff1 : 7/7 workflows terminés, 49/49 SUCCESS (B1 47714912773, B234 47714912824, B5 47714912827, Build 47714912857, Android 47714912814, Security 47714912783, Afrique 47714912844). B1 383/383 job 146289706614, B2 43/43, B3 43/43, B4 35/35, total 504/504, cleanupVerified=true. B5 média 8/8 dont 4 Sharp.
- Révision de recette 2195eceb0cf800fec1f3178f3c5e5ab2c9f1f405 : 5/5 campagnes, 37/37 SUCCESS (B1 47715484987, B234 47715485062, Build 47715485018, Security 47715485019, Afrique 47715485049). Journaux : B1 383/383 job 146291937504, B2 49/49 job 146290654417 (six assertions upload/Storage réussies), B3 43/43 job 146290654392, B4 35/35 job 146290654254. Total 510/510, cleanupVerified=true quatre matrices. Le diff entre 888174c1 et 2195eceb est limité au Statut et au script de recette. Ne pas additionner les runs ni présenter B5/Android comme réexécutés sur 2195eceb.
- Réemploi prioritaire de l'existant : route CV original utilise upload puis persistance puis compensation ; Event Media utilise URL canonique/ownership et stockage privé signé. Le second modèle n'est pas transposable à l'aveugle aux anciens liens publics photo et Hero, aux images chargées sans bearer, ni à la découverte par token. Ne pas inventer de politique de conservation.
- Correctif atomique 05b72ac37a0ec85e60ac57d29b0537cefe819604 : route photo contrôle erreur lookup, vérifie URL Hero canonique du propriétaire et extension source, update filtrée propriétaire et ancienne référence (compare-and-set), confirmation de ligne, relecture si résultat ambigu, compensation du seul objet nouvellement uploadé si état confirmé non référencé. Si relecture impossible, retour 503 et préservation objet potentiellement référencé. Hero revalide source courante après upload, nettoie seulement un objet créé par cette requête si source changée, pas le doublon préexistant. Anciennes photos conservées volontairement faute de politique de conservation validée ; aucune suppression générale. Recette B2 supplémentaire : remplacement par PNG synthétique, nouvelle référence relue, ancien objet préservé, cleanup fixture existant. Cible 511 assertions, pas acquise. Pas encore injection de panne réseau ou recette de concurrence déterministe.
- 7 workflows déclenchés sur 05b72ac : B1 47718051776, B234 47718051768, B5 47718051752, Build 47718051769, Android 47718051735, Security 47718051775, Afrique 47718051892 ; statut initial file/en cours, aucune réussite anticipée. Cible 49/49. Documentation API Supabase update/select/maybeSingle/remove vérifiée ; changelog .md inaccessible à la consultation.
- Suite prioritaire : contrôle des nouveaux résultats puis test navigateur authentifié du réglage visibilité, recette déterministe conflits/compensation, décision visibilité/conservation des anciens médias ; ne pas rouvrir les bulks validés sans motif. Préserver gates sauvegarde externe DB/Auth/Storage chiffrée + restauration, preview isolée/canonique, conformité juridique, intégrations et Android physique. Aucun changement des données PROD, aucun déploiement, aucune autre application touchée.

**Verdict : 49/49 et 510/510 attestés sur les baselines respectives, nouveau durcissement du cycle de vie intégré, qualification nouvelle SHA en cours. Go-live opérationnel non certifié.**

---

# CHECKPOINT CTO / SDET — traitement image validé, recette API/Storage ajoutée (06/12/2026)

- Candidat bcfda953 : 45/45 jobs SUCCESS sur cinq campagnes déclenchées, B1 383/383 (146287082852), B2 43/43, B3 43/43, B4 35/35, donc 504/504 assertions et cleanupVerified=true. Android/Security non déclenchés sur ce SHA ; ne pas mélanger avec baseline b0dc2e12.
- Candidat applicatif 888174c10df5f995051a2d4d28ce723bfc5c4ff1 : sept campagnes contrôlées, premier relevé 47/49, dernier 48/49, zéro FAIL, seule matrice B1 146289706614 encore active. B1 18/19 (47714912773), B234 13/13 (47714912824), B5 9/9 (47714912827), Build 3/3 (47714912857), Android 3/3 (47714912814), Security 1/1 (47714912783), Afrique 1/1 (47714912844). Job média 146288814249 : 8/8 tests, 4 nouveaux Sharp réellement verts (JPEG EXIF retiré, PNG alpha et WebP, SVG/MIME/corruption refusés, taille/pixels). B2 43/43 job 146288813893, B3 43/43 job 146288813824, B4 35/35 job 146288813577, cleanupVerified=true. Ne pas anticiper B1 final.
- Renforcement de preuve sans modifier le code applicatif : commit 2195eceb0cf800fec1f3178f3c5e5ab2c9f1f405, seul e2e/b234-parallel-runtime.mjs modifié depuis HEAD documentaire 5eb2347d. Six nouvelles assertions sur vrai serveur compilé + Storage dédié : refus anonyme, MIME forgé/SVG refusés sans objet, Hero sans source refusé, JPEG synthétique normalisé avec extension serveur et EXIF retiré + référence propriétaire persistée, Hero PNG alpha avec chemin dérivé, relecture GET profile. Garde bucket E2E existant public, aucun fichier personnel, aucun test PROD. Nettoyage ciblé sur UUID du compte fixture dont identité Auth et User vérifiée, liste bornée et noms conformes, résiduel zéro exigé. Pas de publication d'un profil fixture dans annuaire. Aucun résultat anticipé sur ces nouvelles assertions.
- Relance automatique de cinq workflows sur SHA de test 2195eceb : B1 47715484987, B234 47715485062, Build 47715485018, Security 47715485019, Afrique 47715485049 ; en cours/file/pending au relevé. B2 cible 49 assertions, total matrices cible 510. Diff depuis 888174c1 limité à Statut.md et script de recette ; aucun code/config/dépendance applicatif modifié. B5 et Android de 888174c1 restent preuve de code équivalent, pas résultats exécutés sur 2195eceb.
- Restent : contrôle dernière matrice B1 et nouvelle recette API/Storage, navigateur authentifié de visibilité, cycle de vie photos (remplacement, suppression, compensation DB) et confidentialité des anciennes URLs, sauvegarde/restauration complètes, preview canonique isolée, conformité, intégrations et Android physique. Aucune mutation PROD, aucun déploiement, aucune autre solution touchée. Ne pas transformer les anciens fichiers par défaut.

**Verdict : durcissement image validé B5 et compilation, 48/49 dernière campagne intégrale, preuve de bout en bout supplémentaire engagée ; clôture opérationnelle non certifiée.**

---

# CHECKPOINT CTO / Security / QA — visibilité B2 confirmée, durcissement image intégré (06/12/2026)

- SHA bcfda95312c309d14a0292d1a0304cd8af6b348f : B1 18/19 (matrice 146287082852 encore active), B234 13/13, B5 9/9, Build 3/3, Afrique 1/1 = 44/45, 0 FAIL. Journaux B2 146287083001 43/43 (7 nouvelles assertions de visibilité), B3 146287082921 43/43, B4 146287082736 35/35, cleanupVerified=true pour les trois. Les preuves B2 couvrent refus anonyme GET/POST, création profil fixture, false persisté/relu, chaîne false rejetée, état préservé. Pas encore test UI authentifié ni publication true. Ne pas mélanger SHA avec baseline historique 49/49, 497/497.
- Audit photo : POST faisait confiance au type MIME et extension client et stockait bytes bruts cache 31536000. Correctif atomique 888174c10df5f995051a2d4d28ce723bfc5c4ff1 sur branche active ; cinq fichiers app/api/auth/profile-photo/route.ts, lib/b5-profile-image.ts, scripts/b5-profile-image.test.mjs, workflow B5, doc B5. Sharp déjà présent, pas de nouvelle dépendance ni modification lock. Décode et réencode JPEG/PNG/WebP statiques, Hero PNG, refus MIME/format incohérents et images invalides, entrée 5 MiB photo / 10 MiB Hero, plafond décodé 16M pixels, dimensions max 1600, sortie max 5 MiB, métadonnées non conservées, extension et MIME déterminés serveur, cache 60 s pour nouveaux objets uniquement. Erreurs validation 400/413, formulaire invalide 400, erreurs serveur génériques. Préserve les chemins existants et alpha PNG ; pas de mutation anciens fichiers, ni bascule bucket, ni suppression automatique. Les limites sont choix techniques à qualifier, pas validation finale du métier.
- 4 nouveaux tests réels Sharp (normalisation JPEG/EXIF, PNG alpha/WebP, refus SVG/fausse MIME/corruption/vide/Hero non PNG, taille/pixels) intégrés au contrat média B5. Qualification non encore confirmée ; le changement documentaire B5 réactive sept workflows sur même SHA : B1 47714912773, B234 47714912824, B5 47714912827, Build 47714912857, Android 47714912814, Security 47714912783, Afrique 47714912844. Tous déclenchés, en cours/file/pending. Cibles 49 jobs et 504 assertions des matrices (tests Sharp distincts), à vérifier sans cumul.
- Reprise : contrôler fin de l'ancienne matrice B1 puis sept nouveaux runs, logs tests Sharp et compteurs/cleanup E2E. Ajouter recette positive/négative de route upload isolée avec fixtures Storage vérifiées et nettoyage, test navigateur authentifié visibilité. Confidentialité des URL publiques anciennes non résolue, cycle de vie (remplacement/suppression et compensation DB) à traiter sans perte de données et selon règles métier. Backup complet/restauration, preview isolée, Go-Live, conformité et Android physique toujours ouverts. Aucune modification PROD, aucune promotion ni autre solution touchée.

**Verdict : visibilité API qualifiée B2, durcissement upload intégré et qualification intégrale relancée. Aucun vert anticipé sur nouvelle SHA.**

---

# CHECKPOINT CTO / Privacy / Full-stack QA — visibilité Talent persistée (06/12/2026)

- Baseline b0dc2e12 : 49/49 CI, 497/497 matrices vérifiés, HEAD 929a0ddf avant intervention. Nouveau défaut avéré : components/AccountSettings.tsx affiche Profil privé mais ne fait que setState local ; aucune écriture. API existante app/api/talent/discoverability/route.ts convertissait Boolean(body.publicDiscoverable), donc chaîne "false" devient true ; update sans confirmation de ligne et retour succès même profil absent. Trois consommateurs de découverte contrôlés (recruiter/talents, talents/profile, discover/[token]) filtrent publicDiscoverable=true ; dernier lien partage token avec expiration/révocation, photo URL publique. Le propriétaire et TalentHero utilisent également URL publique et dérivé hero.
- Correctif atomique bcfda95312c309d14a0292d1a0304cd8af6b348f : API GET état confirmé et POST booléen strict, filtre propriétaire issu de session, réponse basée sur ligne modifiée, 404 profil absent, 409 état non confirmé ; interface Talent charge état serveur, désactive contrôle pendant inconnu/enregistrement, confirme seulement réponse réelle, demande rechargement si échec. Libellé précis « Masquer mon profil dans la découverte », avertissement explicite URL photos publiques non révoquées. Suppression du faux interrupteur pour espace partenaire (pas de mécanisme métier correspondant démontré). Pas de bascule automatique de visibilité ni de bucket.
- E2E B2 renforcé de 7 assertions : GET/POST anonymes refusés, création profil fixture via API existante, persistance false, relecture, chaîne false rejetée et état inchangé ; cleanup ciblé Profile avec compte résiduel 0, jamais de publication de fixture dans annuaire partagé. Pas encore de recette navigateur authentifiée de ce contrôle ni de test public=true.
- Cinq workflows créés sur bcfda953 : B1 47714365456, B234 47714365428, B5 47714365490, Build 47714365453, Afrique 47714365427. Au relevé en cours/file, aucun PASS anticipé. La baseline historique 49/49 et 497/497 reste distincte, B2 cible 43 assertions (total matrices attendu 504), pas de cumul entre SHA. Android/Security non déclenchés par ce diff ; qualification globale sur nouvelle SHA à compléter.
- Réserves photo : route accepte MIME fourni par client et extension du nom, sans validation du contenu ; cache 31536000, pas de suppression ancienne photo/hero ni compensation upload si DB update échoue. Prévoir normalisation image et suppression contrôlée/visibilité privée compatible, sans toucher aux 4 fichiers PROD. Aucun changement de politique juridique ni décision de publication inventée. Sauvegarde complète, preview isolée, recette hébergée, appareil physique, intégrations et conformité restent ouvertes. Aucun déploiement ou changement de données PROD, aucune autre application touchée.

**Verdict : défaut de réglage de confidentialité corrigé dans code, qualification réelle lancée ; ne pas confondre visibilité annuaire et confidentialité des fichiers.**

---

# CHECKPOINT CTO / DBA / Security — limiteur canonique confirmé et recette rollback (06/12/2026)

- HEAD 17a87b57 inchangé au départ, sept workflows de b0dc2e12a3b7b42599fb03f11bd773f1f4ed3beb SUCCESS, 49/49 jobs et 497/497 assertions acquis. Aucune régression observée, pas de relance sans motif.
- Code exact qualifié lib/server-security.ts : enforceApiRateLimit appelle consume_jobly_rate_limit, HMAC des identités, 503 si RPC/config indisponible, 429 et Retry-After en cas de dépassement. Migration 20261106091500_jobly_security_core.sql crée JoblyRateLimitBucket et RPC canonique. Vérification catalogue réelle READ ONLY des deux projets : JoblyRateLimitBucket existe, RLS active, SELECT refusé anon/authenticated, service_role SELECT/INSERT/UPDATE autorisé. RPC canonique même MD5 de définition 3e40d394e903dff723344c67f3fdf915, utilise JoblyRateLimitBucket et non api_rate_limit_buckets, EXECUTE refusé anon/authenticated, autorisé service_role. E2E seule possède consume_api_rate_limit et table historique api_rate_limit_buckets (379 lignes, aucun autre appelant SQL public trouvé), distinctes du mécanisme canonique. Recherche exhaustive des appelants applicatifs historiques non acquise ; ne pas supprimer ni répliquer ces objets à l'aveugle.
- Recette SQL réelle E2E exclusivement, rôle service_role, identifiant aléatoire haché, plafond 2 sur fenêtre 86400, deux autorisées, troisième refusée, remaining=0, retry_after_seconds>0 ; transaction ROLLBACK. Résultat JOBLY_E2E_RATE_LIMIT_ROLLBACK_OK, residual=0. CI migration security 146276065860 SUCCESS. PROD identique sur définition et ACL, pas d'appel mutateur PROD. **Écart du limiteur classé non bloquant pour le chemin canonique**, pas une certification exhaustive de tous les appelants ni un test de charge hébergé.
- Photos : profile-photos public dans les deux environnements, 4 objets PROD, aucun objet E2E ; bucket profile-photos-private uniquement E2E, vide. Pas de policy storage.objects spécifiquement référencée par nom de bucket dans le contrôle (ne prouve pas absence de policy générique). Route POST app/api/auth/profile-photo/route.ts sur SHA qualifiée utilise bucket public, chemins par authUser.id, URL publiques pour photo et hero. Pas de bascule privée sans traitement des références et de la visibilité métier. Audit juridique du fichier app/legal/privacy/page.tsx : l'identité juridique complète, adresse, email confidentialité et durées définitives restent explicitement à compléter ; aucune mention précise de visibilité photo. Réserve confidentialité réelle, non résolue par ajout d'un bucket vide. Ne pas rendre photos publiques/privées par supposition, ne pas inventer données juridiques.
- Prochain chantier : auditer les consommateurs de profilePhotoUrl et heroUrl, conditions d'affichage public, gestion suppression/conservation et consentement ; définir migration compatible si nécessaire, qualifier en E2E. Préserver les gates backup complet chiffré DB/Auth/Storage + restauration isolée et preview canonique, intégrations, Android physique et GO LIVE. Aucun changement PROD, aucun code métier modifié ni autre application. 

**Verdict : GO CI maintenu ; limiteur canonique confirmé par preuves SQL et recette réelle E2E ; confidentialité photo, sauvegarde et release hébergée ouvertes.**

---

# CHECKPOINT CTO / DBA / Release — réconciliation PROD/E2E (06/12/2026)

- Sept workflows de b0dc2e12a3b7b42599fb03f11bd773f1f4ed3beb recontrôlés SUCCESS, HEAD ff9e00d1 inchangé avant passe. 49/49 CI et 497/497 matrices acquis. Pas de relance inutile.
- vercel-production.yml : workflow_dispatch main, deploy=true, backup_receipt et reconciliation_receipt obligatoires, GitHub Environment production ; VERCEL_TOKEN de cet environnement. Aucun workflow preview isolé trouvé. B234 local runner E2E, non hébergé. Ne pas contourner le gate, copier secrets ni déployer sur v0-project.
- Audit DBA réel BEGIN READ ONLY / ROLLBACK : PROD mpoyaegtwtmhookdzqdy et E2E ofqqrryamslxoqkklraw ACTIVE_HEALTHY, eu-west-1, PostgreSQL 17.6 et 17.11 respectivement. PROD : 181 tables public, 0 sans RLS, 10 auth.users, 9 User, 5 Application, 7 buckets, 7 objets Storage, 0 Payment, 0 Subscription. E2E : 182 tables public, 0 sans RLS, 17 auth.users, 5 User, 0 Application, 8 buckets, 0 objet Storage, 0 Payment, 24 Subscription. Aucun export de données personnelles. Ne pas supprimer fixtures sans attribution.
- Comparaison noms : api_rate_limit_buckets uniquement E2E ; aucune table uniquement PROD. Six buckets privés PROD également privés E2E ; profile-photos public dans les deux ; profile-photos-private uniquement E2E. Migration 20261203003614 présente une fois PROD, absente E2E (spécifique PROD). Route app/api/auth/profile-photo/route.ts utilise explicitement bucket public et getPublicUrl ; ne pas le rendre privé sans migration des références et recette de visibilité. Recherche code api_rate_limit_buckets incomplète, besoin non établi ; ne pas créer à l'aveugle. RLS activée ne prouve pas équivalence policies/RPC.
- Inventaire n'est pas un dump : aucun backup complet chiffré externe/restauration isolée effectué. Action Supabase restore_project ne constitue pas restauration de backup. Ne pas stocker dumps clients ni secrets dans GitHub. Preview et liaison canonique restent à établir. Aucun changement base, Vercel, code métier ni autre application.
- Reprise : rapprocher les deux écarts de structure et vérifier dépendances/policies ; préparer preuve de backup DB/Auth/Storage vers destination contrôlée par propriétaire et restauration isolée ; qualifier isolation preview et liaison projet canonique, puis smoke hébergé. Revoir pipeline prod (CLI épinglé et staging/promotion) avant autorisation, conserver garde existante.

**Verdict : GO CI conservé ; inventaire DBA vérifié, deux écarts de structure à qualifier ; NO-GO opérationnel tant que backup et isolation hébergée non prouvés.**

---

# CHECKPOINT CTO / QA / Release — CLÔTURE CI 49/49, 497/497 ; garde hébergée (06/12/2026)

- **49/49 SUCCESS définitif, 7/7 campagnes terminées, 0 échec, 0 attente, même SHA b0dc2e12a3b7b42599fb03f11bd773f1f4ed3beb.** B1 19/19 (47710898034), B234 13/13 (47710898081), B5 9/9 (47710898096), Build 3/3 (47710898109), Android 3/3 (47710898038), Security 1/1 (47710898076), Afrique 1/1 (47710898122). Aucun mélange de SHA. Dernier audit 146276066963 « No known vulnerabilities found ». Régression XLSX/serveur 146276066993 SUCCESS et instrumentation Android 146276066172 BUILD SUCCESSFUL.
- Preuves des journaux des quatre matrices de cette même révision : B1 383/383 job 146276066532 ; B2 36/36 job 146276066794 ; B3 43/43 job 146276066592 ; B4 35/35 job 146276066863. **497/497, zéro échec, cleanupVerified=true pour les quatre.** Artefacts non expirés, tous head_sha b0dc2e12 : B1 16013720927 (matrice), 16013890037 (harvest), 16013686072 (UI) ; B2 16013800827, B3 16013566591, B4 16013631459 ; APK debug 16013965235. Ces preuves certifient CI/E2E isolé, pas appareil physique ni production hébergée. Aucun correctif supplémentaire nécessaire sur CI.
- Audit Release contradictoire Vercel : canonique jobly-c0651.vercel.app READY production dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM SHA c5fd570a89260111b8b912c5efce3bc435f6df76, recherche SHA b0dc2e12 = 0 déploiement. Projet cible prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ ; contexte Git Vercel ne retourne que le projet distinct v0-project prj_JL91GhMaMMwCR5acwJyYxnVqHMFw lié à Jobly, pas le projet canonique. vercel.json de SHA qualifiée contient git.deploymentEnabled=false ; explique absence d'auto-déploiement possible. Protection SSO active, pas d'environnement custom (limite 0).
- Isolation preview : inventaire sans déchiffrement de 49 entrées de configuration ; les variables de connexion spécifiques à e2e/recette existent (URL publique confirmée E2E ofqqrryamslxoqkklraw), aucune entrée spécifique retournée pour fix/jobly-b1-freshness-20261201. Plusieurs variables globales preview/production partagées et chiffrées, cible réelle non confirmée ; aucun secret lu/déchiffré ou consigné. Comparaison e2e/recette -> b0dc2e12 : diverged, 139 ahead / 964 behind, donc pas de fast-forward sûr. Ne pas écraser branche E2E ni déployer sur v0-project, ne pas supposer preview isolé ; ne pas réactiver auto-deploy sans analyse. Aucune mutation Vercel, prod ou autre application.
- Prochaine reprise Release : établir liaison sûre au projet canonique et isolation explicite preview de SHA qualifiée, sans déplacement destructif de branche ni exposition de secrets ; vérifier environnement et lancer smoke hébergé. Maintenir garde de publication main avec reçus réels de sauvegarde complète DB/Auth/Storage chiffrée externe et restauration isolée, réconciliation PROD, tests physiques Android/signature, intégrations et conformité. La clôture CI est acquise ; ne pas relancer par habitude, ne pas promettre la clôture globale sans ces preuves.

**Verdict : CI et matrices métier isolées 100 % VERT. GO CI, NO-GO promotion PROD en l'état (révision hébergée ancienne et isolation preview non prouvée).**

---

# CHECKPOINT CTO / SDET / Release — B5 9/9, contrôle du déploiement (06/12/2026)

- Candidat intégré b0dc2e12a3b7b42599fb03f11bd773f1f4ed3beb, HEAD documentaire eb75c2db inchangé avant cette passe. Sept runs contrôlés, premier relevé 41/49, second 42/49 SUCCESS (85,71 %), 7 IN_PROGRESS, 0 FAIL, 0 queued. B1 17/19 (47710898034), B234 10/13 (47710898081), B5 **9/9 final** (47710898096), Build 2/3 (47710898109), Android 2/3 (47710898038, APK debug vert), Security 1/1 (47710898076), Afrique 1/1 (47710898122).
- Les deux contrôles du graphe ACTIF sont verts : audit 146276066963 et régression 146276066993. Journal du second confirme No known vulnerabilities found, JOBLY_XLSX_AND_GLOB_COMPATIBILITY_OK, auth 9/9, offline 11/11, billing 10/10, génération 208/208 pages, JOBLY_BUILT_SERVER_REPORT_AUTH_OK. Aucune exclusion d'audit. B5 clôturé au niveau CI de ce commit ; preuve locale runner, pas production hébergée.
- Sept jobs résiduels : Auth navigateur public 146276066387, matrice B1 146276066532, B3 E2E 146276066592, B2 E2E 146276066794, B4 E2E 146276066863, build 146276067233, Android instrumentation 146276066172. Tous actifs, pas de relance doublon ni correctif sans échec démontré.
- Contrôle Vercel indépendant du domaine canonique jobly-c0651.vercel.app : READY, target production, dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM, SHA c5fd570a89260111b8b912c5efce3bc435f6df76 (ancien graphe). Recherche Vercel par SHA exacte b0dc2e12 : 0 déploiement ; liste branche confirme que le plus récent reste c5fd570a, également preview dpl_a5Zudu3KYNzLk1tQ1WH91zdN1nQ6. Aucune preuve d'un preview corrigé ni d'une production corrigée à ce contrôle. Ne pas interpréter READY de l'ancienne révision comme remédiation déployée.
- Prochaine reprise : recontrôler 7 jobs restants, artefacts et compteurs B1-B4, qualifier preview exact avec environnement E2E isolé avant toute promotion et maintenir garde de release (preuve sauvegarde DB/Auth/Storage externe chiffrée, restauration isolée, réconciliation PROD, smoke hébergé, appareil physique, intégrations et conformité). Production workflow explicite sur main avec reçus exigés ; ne pas inventer ces reçus ni contourner les gardes. Aucun code métier ou donnée modifiés, aucun déploiement/promote volontaire, aucune autre solution touchée durant cette passe.

**Verdict : B5 100 % CI, 42/49 global sur le correctif, 0 échec ; production encore ancienne. Clôture finale non certifiée.**

---

# CHECKPOINT CTO / DevSecOps / Release — intégration atomique du candidat V3 validé (06/12/2026)

- V3 job 146273452267, run 47710074178, SHA b900cedd : SUCCESS intégral. Journal confirme audit strict « No known vulnerabilities found », JOBLY_XLSX_AND_GLOB_COMPATIBILITY_OK, typecheck, 30 tests auth/offline/billing, compilation 208/208 pages et JOBLY_BUILT_SERVER_REPORT_AUTH_OK (accueil 200, rapport XLSX non authentifié 401). Artefact 16012183691, digest archive SHA256 078bd8276a47824e2ec4945ad798b0c4142c41977ebe17fa6a1656871a58a801. L'audit du graphe antérieur échouait encore sur cette campagne 8/9 ; B1 précédent 47709174592 terminé 19/19.
- Intégration effectuée sur branche fix/jobly-b1-freshness-20261201, commit b0dc2e12a3b7b42599fb03f11bd773f1f4ed3beb. Trois fichiers reconstruits depuis blocs base64 du journal du job SUCCESS, SHA256 recalculés (algorithme auto-testé) et Git blob vérifiés par création GitHub : package.json SHA256 e324505a1f95096b1bea6d6ddcbfce8b62258040ba42827cc9f2fddac8267515 / blob 652b7b8a80314eafb6dfe86a110980d8973ab3f3 ; pnpm-lock.yaml SHA256 515e9843bdd5b8c39719b099e336305964cb5fe2dc80bb07fa64beb42699c586 / blob e948c07ef44f560dcd7b91f999560b0d3d8d8ef6 ; next.config.mjs SHA256 5327805098f0190ae86d329bd4fd10337ac4294cae9ba024f166c8af81132fb8 / blob 614f0f2a2b2229ded44bcd1ba8941680e976f300. Manifest et config comparés exactement aux transformations prévues ; section importers du lockfile inchangée. Commit unique, ref mise à jour sans force avec expected_sha, HEAD confirmé.
- Diff limité à quatre fichiers : manifest (3 overrides ciblés), lockfile régénéré réel, config Next (ExcelJS serverExternalPackages), workflow B5 (job temporaire transformé en contrôle permanent du graphe commité, installation frozen, audit strict, XLSX, 30 tests, build et smoke conservés ; suppression uniquement de la mutation locale et de l'export de candidat devenu inutile). Aucun code métier ni test existant supprimé, aucun assouplissement audit. Le job supplémentaire porte la cible à 49 jobs, contre 48 auparavant.
- Sept campagnes réellement déclenchées sur b0dc2e12 : B1 47710898034 (19), B234 47710898081 (13), B5 47710898096 (9), Build 47710898109 (3), Android 47710898038 (3), Security 47710898076 (1), Afrique 47710898122 (1). Au premier relevé : 2/49 SUCCESS, 18 en cours, 29 en file, aucun échec. Audit actif job 146276066963 et régression XLSX/serveur 146276066993 IN_PROGRESS. Ne pas compter comme PASS avant résultat.
- Reprise : contrôler ces sept runs sur SHA b0dc2e12, contrôler audit actif et régression, relever compteurs de matrices et artefacts. Si anomalie, corriger cause et relancer ; si 49/49, établir clôture CI et traiter séparément preuves release, sauvegarde/restauration complète DB/Auth/Storage, smoke hébergé/isolation, Android physique, intégrations. Aucune promotion PROD initiée, aucun changement de données, aucun autre projet. Vérifier éventuel preview automatique séparément.

**Verdict : correctif qualifié puis intégré de manière atomique ; 49 jobs relancés, clôture CI finale en attente, production non encore requalifiée.**

---

# CHECKPOINT CTO / DevSecOps / Next.js — zéro alerte candidat V2, compilation V3 (06/12/2026)

- Résultats B5 V2 (run 47709174545, job 146270592964) : installation frozen PASS, pnpm audit --prod --audit-level moderate « No known vulnerabilities found », XLSX buffer, glob ignore, streaming écriture et lecture PASS (JOBLY_XLSX_AND_GLOB_COMPATIBILITY_OK), TypeScript PASS, auth 9/9, offline 11/11, billing 10/10. Build FAIL : webpack ne résout pas @aws-sdk/client-s3 dans unzipper 0.12.3/lib/Open/index.js, import indirect ExcelJS depuis app/api/mobility/partner/reports/route.ts. Aucun artefact final ni publication de ce candidat. B5 7/9 (audit actif et candidat FAIL), B1 47708622024 19/19 final, B1 47709174592 18/19 encore actif au relevé, Build 3/3, Security 1/1, Afrique 1/1. Campagne historique 1ae77be8 47/48 et 497/497 reste distincte.
- V3 : commit b900ceddec52f90db4a787ff9ac03e50aa691080 modifiant seulement le workflow de qualification B5. Les trois overrides V2 sont conservés. Dans le runner isolé, ajout ciblé d'ExcelJS à serverExternalPackages de next.config.mjs (Node runtime, modèle existant pdf-parse), sans installer SDK AWS inutile, ni relâcher l'audit ou supprimer les tests. Vérification du fichier source et route Mobility avant modification. Nouveau smoke serveur compilé (accueil 200, rapport XLSX sans session 401), en complément des tests réels de lecture/écriture XLSX. Ce smoke n'est pas une recette hébergée authentifiée.
- V3 : [run B5 47710074178](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47710074178), [job candidat 146273452267](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47710074178/job/146273452267) IN_PROGRESS. Quatre autres runs créés : B1 47710074211, Build 47710074188, Security 47710074241, Afrique 47710074226. Ne pas compter les campagnes actives comme réussies.
- Reprise : si candidat V3 PASS, vérifier les trois fichiers exacts (package.json, pnpm-lock.yaml, next.config.mjs), empreintes Git/SHA256 et diff, publier atomiquement sur branche active puis requalifier les sept campagnes. Export base64 des trois fichiers de code/config non secrets et artefact seulement après PASS. Si FAIL, analyser cause, corriger sans affaiblir les gates. Le graphe actif et la production n'ont pas changé dans cette passe, donc les deux alertes initiales ne sont pas encore levées sur le déploiement. Réserves de clôture globale inchangées : sauvegarde/restauration complète, smoke hébergé, intégrations, Android physique. Aucun autre projet modifié.

**Verdict : sécurité V2 démontrée à zéro alerte, compatibilité XLSX et 30 tests PASS ; build V3 en qualification, intégration finale non acquise.**

---

# CHECKPOINT DevSecOps / CTO — deuxième candidat de remédiation (06/12/2026)

- Qualification historique 1ae77be8 : 47/48, 497/497 assertions et cleanup confirmés, inchangée. Candidat isolé d64a3d5a : job 146268826409 FAILED au strict audit après installation frozen réussie. cross-spawn 7.1.1 supprime l'alerte high ; override archiver-utils>glob 14.0.6 supprime ce chemin, mais un second chemin ExcelJS>unzipper>fstream>rimraf>glob reste moderate. B5 run 47708622035 : 7/9 PASS, audit du graphe actif et candidat FAIL, aucun artefact. Les tests XLSX/build du premier candidat n'ont pas été exécutés après le gate audit. B1 run 47708622024 : 18/19 au contrôle, matrice encore active ; Build 3/3, Security 1/1, Afrique 1/1. Ne pas fusionner les scores.
- Correctif candidat v2 dans workflow B5 uniquement : commit b5714256970c61a28f225a57b828b6738affbb80, conservation des deux overrides et ajout ciblé exceljs>unzipper 0.12.3 afin de supprimer la branche historique fstream/rimraf plutôt que forcer une API glob incompatible avec rimraf 2. Vérification de la version publiée et de l'historique amont : https://github.com/exceljs/exceljs/issues/2866 ; compatibilité JOBLY non acquise. Ajout du test de lecture streaming ExcelJS, conservation export buffer, écriture/lecture streaming, test glob, typecheck, auth/offline/billing, build et audit strict. Empreintes SHA256 et Git blob des deux fichiers, artefact et export base64 des deux seuls fichiers publics du dépôt dans logs si tous les tests passent ; pas de secrets, pas d'export environnement.
- Cinq campagnes déclenchées sur b5714256 : B5 47709174545, B1 47709174592, Build 47709174618, Security 47709174532, Afrique 47709174525. [Candidat v2](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47709174545/job/146270592964) effectivement IN_PROGRESS au contrôle. Ne pas confondre le graphe candidat du runner avec les dépendances actives (inchangées et encore vulnérables).
- Reprise prioritaire : analyser résultat du job 146270592964 ; si PASS, récupérer les deux fichiers exacts, vérifier empreintes, publier atomiquement sur branche active et relancer tous les bulks ; si FAIL corriger la cause réelle sans abaisser audit ni supprimer test. Contrôler le graph de production publié avant vert. Aucun changement du code métier, données ou configuration PROD, aucune autre application, aucune promotion. Les réserves de clôture globale restent distinctes.

**Verdict : progrès démontré de 2 à 1 alerte dans le candidat v1, v2 en qualification ; pas de 48/48 anticipé.**

---

# CHECKPOINT CTO / DevSecOps / SDET — 47/48 et 497/497 (06/12/2026)

- Campagne commune 1ae77be836bded3d05f851784e75be7a861f12d8 terminée : B1 19/19, B234 13/13, B5 7/8, Build 3/3, Android 3/3, Security 1/1, Afrique 1/1. 47/48 jobs, 97,92 %, un seul échec, aucune attente. Voir les sept runs du checkpoint précédent.
- Journaux directs des matrices de cette même SHA : B1 383/383 (job 146263031199), B2 36/36 (146263031274), B3 43/43 (146263031265), B4 35/35 (146263031348). Total 497/497, zéro échec, cleanupVerified=true sur les quatre, diagnostic multisession PASS. Artefacts B1 16011527030, B2 16011597596, B3 16011436487, B4 16011348552, tous non expirés au contrôle. Aucun acquis métier rouvert.
- Cause unique CI : [audit B5](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47706783711/job/146263031612). Installation frozen OK, audit production niveau moderate retourne 1 high cross-spawn >=7.0.0 <7.1.1 via drei/cross-env, GHSA-w3gc-668g-rf8f ; 1 moderate glob <=14.0.5 via ExcelJS/archiver/archiver-utils, GHSA-c6wh-w8c3-cv3g. Graphe actif cross-spawn 7.1.0 et glob 7.2.3. Pas de fausse exception ni changement de seuil.
- Correction préparée dans un job CI distinct, commit d64a3d5a51a1fdef82df86c9fb6f88d9a5a963a1, [run B5 47708622035](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47708622035), [job candidat 146268826409](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47708622035/job/146268826409) créé en file. Candidat local au runner : overrides ciblés cross-env>cross-spawn 7.1.1 et archiver-utils>glob 14.0.6, régénération réelle du lockfile pnpm 10.28.0, frozen install, audit strict, roundtrip XLSX buffer + streaming et glob ignore, typecheck, auth/offline/billing, build. Aucune fabrication d'intégrités. Publication des deux fichiers candidats et SHA256 uniquement si toutes les étapes réussissent. Le job d'audit actif reste inchangé et peut encore échouer tant que le candidat n'est pas publié.
- Cinq workflows déclenchés sur d64a3d5a : B1 47708622024, Security 47708622132, Build 47708622032, B5 47708622035 (9 jobs dont candidat supplémentaire), Afrique 47708622043. Ne pas additionner à 1ae77be8. Aucun changement du manifeste/lockfile actif ni de la production durant cette passe.
- Reprise : vérifier le job candidat, si PASS récupérer package.json et pnpm-lock.yaml exacts et comparer SHA256 avant commit atomique des deux fichiers sur branche active ; si FAIL analyser le log et corriger compatibilité sans supprimer de test. Ensuite relancer les sept campagnes du candidat final, relever tous les résultats ; ne pas déclarer 48/48 avant preuves. Réserves de release, backup/restauration complète, smoke hébergé, intégrations, Android physique restent séparées. Aucune autre application modifiée.

**Verdict : 497/497 assertions métier et 47/48 jobs validés ; le dernier rouge CI est identifié et le candidat correctif est en qualification, non publié.**

---

# CHECKPOINT CTO / SDET — relance bulk effective JOBLY (06/12/2026)

- Blocage de dispatch levé via le filtre push existant commun au registre docs/e2e/B5-PRODUCTION-READINESS.md. Commit de qualification 1ae77be836bded3d05f851784e75be7a861f12d8. Compare avec c5fd570a : seuls Statut.md et le registre B5 ont changé, aucun code, test, workflow ou configuration. Aucun changement autre solution, aucun paiement réel, aucune promotion volontaire.
- Sept workflows effectivement créés par GitHub Actions sur la même révision, 48 jobs constatés (5 SUCCESS, 19 en cours, 24 en file, zéro échec au relevé). Détail : Android 1/3 [47706783647](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47706783647), B1 1/19 [47706783652](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47706783652), B234 2/13 [47706783674](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47706783674), Build 0/3 [47706783651](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47706783651), B5 0/8 [47706783711](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47706783711), Security 0/1 [47706783730](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47706783730), Afrique 1/1 [47706783645](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47706783645). Ne pas confondre en cours et PASS.
- B234 : environnement E2E dédié et Chromium ; B5 : contrats, audit dépendances, SQL isolé et préflight E2E lecture seule ; Android : confidentialité, APK debug, instrumentation émulateur. Déclencheurs et cibles vérifiés avant push. Le workflow production ne se déclenche que sur dispatch explicite main ; aucune publication initiée. Un éventuel preview Git doit être contrôlé séparément.
- Prochaine reprise : contrôler ces sept runs par identifiants, analyser tous les logs rouges éventuels, corriger uniquement causes démontrées et relancer en bulk. Relever les artefacts et compteurs d'assertions exacts ; maintenir les 24/24 historiques distincts. Les réserves sauvegarde/restauration complète PROD, smoke hébergé/isolation, appareil physique, intégrations, conformité et raccordement My NAXA ne sont pas levées par cette relance.

**Verdict : relance technique effective, 48 jobs identifiés, qualification finale en cours ; aucune clôture globale anticipée.**

---

# CHECKPOINT CTO / QA / RELEASE — JOBLY exclusivement (06/12/2026, 22h35 WAT)

**Mandat inchangé : clôture contradictoire de tous les lots, aucun faux vert, aucune autre solution.**

## Faits vérifiés dans cette passe
- HEAD applicatif de la branche `fix/jobly-b1-freshness-20261201` avant ce checkpoint : `c5fd570a89260111b8b912c5efce3bc435f6df76` ; comparaison HEAD/SHA identique. Le déploiement canonique https://jobly-c0651.vercel.app résout effectivement vers dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM, READY, target production, même SHA et branche. [Vercel](https://vercel.com/portfolio-5555/jobly-c0.6.5.1/6Y76jPe7goU8s8bUDJRp8euJAkKM). Ceci remplace l'ancien constat de production 979f2ccf ; ne constitue pas une recette hébergée exhaustive.
- Quatre workflows push terminés SUCCESS, 24/24 jobs au total sur cette SHA : [B1 19/19](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47087177294), [Typecheck/build 3/3](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47087177245), [Security Core 1/1](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47087177550), [Afrique 1/1](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/47087177327). B1 inclut auth réel, matrice rôles/écrans, pipeline, SMS, abonnement, remboursement, PDF, PWA/offline et automatisation. Aucun échec ni job en attente dans les quatre runs.
- Baseline historique ea096675 : 6 workflows SUCCESS, 45 jobs selon continuité précédente ; Android 3/3 sur 5df38d52 distinct. Historique 497/497 assertions sur bb045fb9. Ne pas additionner les SHA ou certifier B234/B5/Android sur c5fd570a sans exécution correspondante. Comparaison ea096675...c5fd570a : modifications principalement portail, CSS, tests de navigateur/auth et photos. Le dernier commit remonté par la recherche de main 008e5a78 correspond à un upload d'image, distinct du candidat déployé. Ne pas mélanger les branches.
- Migration SQL PROD du 03/12 documentée et contrôlée antérieurement (16 tables RLS, 14 RPC comparées). Non rejouée dans cette passe. Aucun changement de données, configuration, tarifs, design, code métier ni autre application.

## Restes à prouver et décisions de reprise
1. QA/CI : rejouer B2/B3/B4, B5, Android sur un candidat strictement équivalent à c5fd570a avec preuve SHA, sans réduire la couverture ; distinguer appareil physique/signature de l'émulateur. Aucun workflow dispatch disponible dans le connecteur de cette passe ; pas de relance revendiquée.
2. SRE : smoke hébergé public et authentifié, isolation réelle preview/E2E, monitoring, cron et fournisseurs ; READY n'est pas un résultat E2E. Ne pas utiliser de fixtures financières en production.
3. DBA/Security : sauvegarde externe chiffrée DB/Auth + Storage et restauration isolée réelle de PROD restent non prouvées ; point de récupération ciblé et test de restauration de fixture ne les remplacent pas. Garder les réserves et les contrôles de sécurité.
4. Full-stack/QA : raccordement JOBLY à My NAXA et réinitialisation des accès (JB-NOM, mot de passe min. 8 caractères avec minuscule, majuscule et chiffre), à vérifier sur le code et en E2E avant tout vert ; ne pas dupliquer un module existant. Aucun changement de My NAXA dans ce mandat.
5. Product/Compliance : preuves des prestataires et comptes marchands, identité juridique, conditions et autres réserves historiques à confronter au réel ; aucune déclaration de conformité ni de GO LIVE intégral anticipée.
6. Le fichier nommé AUDIT_CLOTURE_B0_B9.md n'a pas été retrouvé aux trois chemins contrôlés du dépôt main ; ne pas inventer son emplacement. Statut.md de la branche active est le registre effectivement retrouvé et mis à jour ; conserver tout son historique.

**Verdict : production READY confirmée et CI observée 24/24 verte ; clôture globale NON certifiée, couverture résiduelle et gardes ouvertes.** Checkpoint documentaire uniquement, sans promotion ni déclenchement volontaire d'un déploiement. 

---

# CHECKPOINT DESIGN — fond JOBLY original PNG (03/12/2026)

- Image fournie par le fondateur sur main au commit 008e5a783f128bc056db7421debd553646254f8f : Équipe africaine au cœur de l’innovation.png. Copie du blob Git original 585c0b08098607cd4dae69d970ce5ebef31ed8f4 sous public/design-images/jobly-equipe-africaine.png, sans recompression, rééchantillonnage ni réencodage.
- Seule la constante ENTRY_PHOTO est modifiée dans l'interface ; Next Image reste unoptimized, fond unique sans voile, flou ou alternance, opacité 100 %. Panneau 80 % transparent, textes animés, logos, footer, scroll, FR/EN et authentification inchangés. Recette navigateur AUTH-005 existante alignée sur le chemin PNG. Aucune nouvelle recette.
- Les résultats CI, le déploiement Preview et le contraste/cadrage hébergés de cette révision restent à constater. La production canonique n'est pas promue avant qualification et levée des réserves de livraison. Aucun autre chantier ni dépense.

---

# CHECKPOINT CTO — qualification et séparation Preview/Production (03/12/2026)

- Révision applicative contrôlée : abfaf54f0c2584bf6508e93bbf6de8f240236806, tête de la branche de travail au contrôle. 4/4 workflows push terminés SUCCESS, 24/24 jobs : B1 19/19 (47065787138), build/typecheck 3/3 (47065787195), sécurité 1/1 (47065787201), registre Afrique 1/1 (47065787168). LOT-01/17 Auth réel et navigateur public et matrice B1 sont SUCCESS. Ne pas additionner les résultats B234/B5/Android historiques à cette SHA.
- Vercel Preview READY pour abfaf54f : https://jobly-c0651-ow0ovbyi3-portfolio-5555.vercel.app (dpl_G7wj1gniHecD4DsjdT2YczmLouKy). READY ne prouve pas le contraste réel, le smoke hébergé ni l'isolation de la configuration. Production canonique https://jobly-c0651.vercel.app toujours READY sur 979f2ccfec9258bc30989af18433cf6adb1b4698 ; aucun basculement réalisé.
- Dernier upload retrouvé 2dd2ce6442f1966045c86f4a492224486f7d25af : nouvelle photo de poignée de main à la racine ; 5/5 workflows push SUCCESS sur cette révision distincte. Ne pas confondre cet upload avec la photo d'équipe effectivement intégrée au candidat abfaf54f. Pas de remplacement de photo sans validation explicite.
- Priorité : qualification visuelle et hébergée du candidat exact, vérification de l'isolation, puis garde de livraison (sauvegarde externe complète et restauration isolée non prouvées). Aucune promotion ni mutation SQL, aucune dépense, aucun changement métier ou autre application. Ce checkpoint met à jour les preuves documentaires, sans déclarer la production intégralement verte.

---

# CHECKPOINT DESIGN — remplacement photo de fond JOBLY (03/12/2026)

- Mandat : remplacer uniquement la photographie du portail accueil/connexion par le nouveau JPEG ajouté sur main au commit e6bc3422. Copie Git du blob original d9ca2713ce7ed4ce1ef263f885867ce71cb954e3 (3 031 150 octets) sous public/design-images/vecteezy_a-group-of-business-people-are-standing-in-a-line_70259235.jpeg ; aucun réencodage, ancienne photo conservée dans le dépôt pour retour arrière.
- Seule la référence ENTRY_PHOTO change dans le code UI. Fond unique plein cadre, opacité 100 %, aucun flou, voile ni alternance ; panneau, textes, palette, animations, logo, scroll et parcours d’accès inchangés. Recette AUTH-005 existante alignée sur le nouveau chemin, mêmes contrôles de netteté et stabilité. Pas de nouvelle recette.
- Les quatre workflows déclenchés sur 0cfef478 sont SUCCESS (B1, build/typecheck, Afrique, sécurité). Nouveau résultat CI et Preview à constater ; contraste et cadrage sur la nouvelle photo à contrôler visuellement. Production non promue tant que gardes de livraison non levées. Aucune autre application modifiée.

---

# CHECKPOINT CTO — reprise des textes flottants JOBLY (03/12/2026)

- Audit du commit a48fe338 : Preview Vercel READY dpl_CankRwGabdWExe7kUxJarqe1yGYQ (https://jobly-c0651-kuyld1kss-portfolio-5555.vercel.app). 25 messages FR/EN et palette déjà intégrés ; ne pas dupliquer. Production distincte 979f2ccf, non promue.
- CI de cette SHA : 43/45 jobs verts, 5/6 workflows verts. B1 run 47059221511 : matrice 367/383 (16 viewports en échec sur les anciens sélecteurs de la page d'accueil), LOT-01/17 AUTH-005 timeout de rotation et authentification E2E invalid_credentials. Nettoyage de la matrice vérifié.
- Correctif ciblé : alignement de la matrice existante sur le portail unifié (16 viewports, sélection FR/EN, géométrie, 25 messages, clavier, photo unique) ; rotation sensible à la préférence de mouvement effective à chaque intervalle ; AUTH-005 place la page au premier plan, vérifie visibilité et préférence de mouvement, attend un vrai changement de texte. Aucun changement de police, couleur, photo, cadence, formulaire ou logique métier ; aucune nouvelle recette.
- Les secrets/comptes E2E ne sont pas modifiés dans ce chantier. Les résultats des nouvelles exécutions, contraste visuel réel et smoke hébergé restent à constater. La garde production (sauvegarde/restauration externe complète et qualification) reste en vigueur. Aucune autre solution touchée, aucune dépense engagée.

---

# CHECKPOINT DESIGN — 25 textes flottants JOBLY (03/12/2026)

- Mandat : reprendre le modèle LOYABLE (source 1b620f25) : cadence 6 s, fondu CSS 1200 ms avec la même courbe, police et graisse identiques aux plages responsive LOYABLE. Sur desktop >1000 px, colonne gauche indépendante, trois positions haut/milieu/bas en boucle sans répétition de position consécutive, y compris au passage 25→1. Sur mobile/tablette, zone sous le panneau et avant les cartes ; aucun recouvrement. Pas de cadre, pas de contrôles de lecture. Rotation suspendue en onglet masqué ou mouvement réduit.
- 25 phrases FR/EN intercalées : 12 JOBLY, 8 usage, 5 sécurité (les 8 conseils initiaux incluaient 3 sécurité ; +3 usage et +2 sécurité). Nouvelles consignes : disponibilités/préférences, préparation des entretiens, vérification des coordonnées, confidentialité des codes, signalement des offres suspectes.
- Photo originale vérifiée visuellement : terracotta à gauche, chemise bleu-vert. Palette textuelle choisie : encre #142a35 (JOBLY), vert pétrole #103d39 (usage), brun profond #421c18 (sécurité). Aucune retouche, opacité ou voile sur la photo. Panneau à 80 % de transparence, 390 px, titre, quatre cartes, footer, scroll et auth conservés. Rendu réel et contraste à confirmer sur les appareils.
- Recette existante AUTH-005 adaptée : 25 phrases, répartition par catégorie, géométrie desktop/mobile, transition 1,2 s, position successive différente, fond original stable. Aucun nouveau lot ; CI et preview à constater.

---

# CONTINUITÉ DESIGN JOBLY — référence courante (03/12/2026)

**Périmètre :** portail Web JOBLY unifié (accueil/connexion), exclusivement. Branche `fix/jobly-b1-freshness-20261201`. Révision applicative de référence : `db5c1560f39b17e73b72ce75ed2a37829c3a0cd6`. Ce checkpoint prévaut sur les décisions historiques ci-dessous, qui restent conservées pour traçabilité.

## Design à conserver

- Titre FR/EN « Votre avenir commence ici » au-dessus du panneau, centré. Panneau carré centré, largeur maximale 390 px, espacements compacts.
- Fond unique : `public/design-images/vecteezy_confused-young-black-woman-reflecting-deeply-on-business_27184047.jpg` (photo originale de la femme), plein cadre centré, sans recompression, opacité 100 %, aucun filtre, voile, flou, fondu ni alternance. Les deux autres JPEG demeurent dans le dépôt, mais ne sont plus affichés.
- Panneau central : transparence 80 % (opacité du fond 20 %, clair et sombre), sans backdrop-filter. Les champs, boutons et textes conservent leurs styles propres. Quatre petites cartes originales restaurées (gratuit, offres Afrique, pipeline talents, J’IA) avec leurs icônes et compteurs existants ; quatre colonnes desktop, deux sur mobile.
- Défilement vertical du document naturel, sans blocage ni défilement horizontal. Footer à trois zones repris de LOYABLE : PNG officiel JOBLY à gauche, « Copyright © 2026 NAXA, All rights reserved » centré, PNG NAXA officiel à droite (blob identique à LOYABLE `35bcabde901a60c7e92f44e9003fb22a1e722007`). Pas de nouvelle signature. Aucune régression d'authentification ou modification des handlers métier demandée.
- Décisions remplacées : diaporama 3 photos/5 secondes, voile 40 %, panneau 460 px, opacités 80/65/70 % et flou 36 px, suppression des petites cartes. Ne pas les réintroduire.

## Preuves et état au dernier contrôle

| Campagne | Vert / total | État | Run GitHub |
|---|---:|---|---|
| B1 | 17/19 | 2 en cours | 47057104512 |
| B2/B3/B4 | 10/13 | 3 en cours | 47057104410 |
| B5 | 8/8 | Vert | 47057104447 |
| Typecheck & Build | 2/3 | 1 en cours | 47057104520 |
| Afrique | 1/1 | Vert | 47057104445 |
| Security Core | 1/1 | Vert | 47057104612 |
| Total | 39/45 (86,67 %) | 6 en cours, 0 rouge observé | |

Les six exécutions restantes : matrice intégrée B1, LOT-01/17 Auth réel/navigateur public, B2/B3/B4 applicative E2E API et Chromium, Typecheck and production build. Les recettes sont celles existantes, adaptées au mandat. Aucun nouveau lot de recettes. AUTH-005 vérifie cinq viewports, scroll, centrage, quatre cartes, logos/copyright, image unique opaque sans filtre ni voile et stabilité après 6 secondes. Le résultat effectif de cette recette est encore attendu ; lisibilité visuelle non certifiée.

**Vercel Preview :** déploiement `dpl_H9g5WdBQkkHrhXSRNpHa35212C9S`, SHA applicative exacte ci-dessus, statut BUILDING constaté. URL : https://jobly-c0651-mevxniyyb-portfolio-5555.vercel.app . Pas de promotion production. Maintenir les gardes de livraison existantes (qualification complète, smoke hébergé, sauvegarde/restauration non certifiées) ; ne pas lancer de migration ou modifier une autre application. Ne pas confondre le commit documentaire de capitalisation avec la révision applicative testée.

## Reprise

Contrôler les six jobs restants et le statut du déploiement exact ; en cas d'échec, analyser la cause et corriger sans affaiblir les assertions. Vérifier le rendu réel desktop/mobile, le scroll et la lisibilité de la carte sur le fond non voilé. Conserver les décisions ci-dessus. Cette mise à jour est documentaire uniquement, sans nouvelle campagne CI ni nouvelle publication applicative.

---

# CHECKPOINT DESIGN — photographie unique JOBLY (03/12/2026)

- Mandat utilisateur : utiliser exclusivement la photo de la femme (JPEG original vecteezy_confused-young-black-woman-reflecting-deeply-on-business_27184047.jpg), sans alternance, sans transparence ni flou. Suppression du minuteur et des deux autres images du rendu, des transitions de fond et du voile sombre 40 %. Image non optimisée, opacité 1, aucun filtre, centrage plein cadre responsive conservé ; aucun fichier photo modifié ou supprimé.
- Panneau de connexion transparent à 80 %, titre, cartes, footer, défilement, textes et authentification inchangés. Recette existante adaptée : une seule source originale, chargée, opaque, sans filtre ni voile, toujours identique après 6 s en mode mouvement normal ; les cinq viewports et contrôles métier restent couverts. CI et rendu hébergé à confirmer.

---

# CHECKPOINT DESIGN — transparence centrale JOBLY 80 % (03/12/2026)

- Clarification utilisateur : panneau central transparent à 80 %, soit alpha de fond 0,20 en mode clair et sombre. Seul le fond du panneau change ; champs, textes, logos, cartes, dimensions, footer, scroll et photos inchangés. Aucun flou réintroduit. Recettes existantes ajustées à la valeur exacte ; lisibilité visuelle sur les trois photos et CI à confirmer. Aucun changement métier, aucune promotion production.

---

# CHECKPOINT DESIGN — scroll, transparence et footer JOBLY (03/12/2026)

- Mandat utilisateur : scroll naturel, photographie de fond nette, interface centrale plus transparente, footer identique dans sa structure à LOYABLE. Défilement documentaire unique sur portail (html scroll, body non captif, flux sans hauteur fixe) ; autres écrans inchangés. Aucun flou CSS sur la photo ni derrière le panneau ; opacité panneau clair 65 % (avant 80 %), sombre 70 % (avant 83 %), champs lisibles inchangés. Les trois photos originales, rotation 5 s, fondu, voile 40 %, titre et quatre cartes restent inchangés.
- Footer inspiré du code source LOYABLE 1b620f25 en lecture seule : JOBLY officiel à gauche, Copyright © 2026 NAXA, All rights reserved au centre, NAXA officiel à droite. PNG NAXA copié byte-for-byte (blob 35bcabde901a60c7e92f44e9003fb22a1e722007), pas de modification LOYABLE. Remplacement de la signature Team M du portail uniquement.
- Recettes existantes renforcées : scroll à 280 px, accès au footer, absence de flou, opacité panneau, logos chargés et alignement des trois zones. Aucun changement métier/auth, aucune nouvelle campagne. CI et rendu hébergé à confirmer ; aucune promotion production.

---

# CHECKPOINT DESIGN — titre et cartes d'accès JOBLY (03/12/2026)

- Mandat utilisateur : placer « Votre avenir commence ici » au-dessus de la carte, centraliser et resserrer la carte, restaurer les petites cartes. Titre FR/EN déplacé hors panneau ; groupe titre/panneau centré ; largeur maximale 390 px au lieu de 460 px, espacements internes réduits, angles droits et flou 36 px conservés.
- Quatre cartes historiques restaurées sous le panneau (gratuit, offres Afrique, pipeline talents, J’IA), icônes, libellés, compteurs et textes existants inchangés. Grille 4 colonnes desktop, 2 mobile. Photos, alternance 5 s, fondu, voile, formulaire et handlers métier conservés.
- Recettes existantes de géométrie et responsive adaptées au mandat : titre centré au-dessus, panneau <=390 px, quatre cartes avec icônes, absence de recouvrement ; contrôles auth, photos et accès réels maintenus. Qualification de la nouvelle SHA à constater. Aucun déploiement production ni changement autre application.

---

# CHECKPOINT DESIGN — accès JOBLY inspiré LOYABLE (03/12/2026)

- Mandat : supprimer les cartes de l'écran, centrer les 3 fonds, reprendre la structure des accès locataire/bailleur LOYABLE. Audit source LOYABLE à 1b620f25 : tenant-workspace.css et owner-login.css, grille verticale, fond plein cadre centré, seul panneau carré translucide, blur 36px. Aucune modification de LOYABLE.
- JOBLY : suppression du split diagonal, fond pleine page sur toute la hauteur, centrage 50%/50%, trois JPEG d'origine inchangés, alternance 5000 ms/fondu 900 ms inchangés. Voile uniforme 40% choisi pour la lisibilité. Panneau central unique 460 px max, angles droits, opacité 80% et blur 36px ; logo transparent centré, commandes FR/EN et thème en haut. Accroches, compteurs et signature existants déplacés en pied de page sous forme de texte libre, sans carte. Contraste clair/sombre et document scrollable. Aucune réécriture des handlers, aucun changement d'API, de données ou de parcours secondaire.
- Correctif de cascade : priorité explicite des champs clairs face à l'ancienne règle globale de thème clair ; aucun changement des autres écrans.
- Tests existants adaptés à la nouvelle géométrie : cinq viewports, image plein cadre, centrage exact, panneau unique, carré/flouté, aucun bloc promotionnel encadré, texte hors formulaire, accès réel aux contrôles et boucle de 3 photos conservés. CI à confirmer sur la révision exacte ; aucune certification visuelle prématurée. Preview demandé ; production inchangée.

---

# CHECKPOINT UI — fonds photographiques JOBLY (03/12/2026)

- Trois fichiers JPEG déposés par le propriétaire dans public/design-images (commit 274dbe4a), réutilisés directement sans recompression : vecteezy_confused-young-black-woman-reflecting-deeply-on-business_27184047.jpg ; vecteezy_hiring-event-sign-welcoming-job-seekers-to-a-recruitment_79133097.jpg ; vecteezy_man-s-signature-close-view_59470229 (1).jpg. Le dépôt contient les trois blobs originaux (1 525 323, 877 022 et 966 134 octets).
- Portail fusionné uniquement : diaporama 5 000 ms, fondu 900 ms, boucle 1 → 2 → 3 → 1, chargement anticipé, pas de changement tant que la prochaine image n'est pas prête. Rotation suspendue en onglet masqué et préférence mouvement réduit. Même recadrage CSS et même voile, aucun changement de formulaire, de textes, de logo, de navigation, d'API ou de backend.
- Recette navigateur existante AUTH-005 renforcée : vérifie les 3 URL, le chargement, le cycle complet, et le mode mouvement réduit ; contrôles existants préservés. Qualification de cette SHA et rendu hébergé non encore certifiés. Pas de nouvelle campagne ni bascule de production.

---

# CHECKPOINT — livraison portail unifié (03/12/2026)

- Révision 3dfae561 : navigateur public LOT-01/17 143938202385 désormais SUCCESS ; les deux rouges Typecheck & Build / LOT-01 Identité proviennent de la même erreur de syntaxe introduite dans l'assertion regexp du script authentication-flow-regression.test.mjs. B2/B3/B4 13/13, B5 8/8, Afrique et Security Core verts. Matrice intégrée encore en cours au contrôle.
- Correction minimale : remplacement de la regexp invalide par un contrôle littéral du bouton exact, unicité, type button, garde busy, nettoyage et traduction backLogin. Vérification de la chaîne attendue sur le JSX réel avant publication. Aucune modification de l'application, aucun assouplissement des contrôles Chromium.
- Mandat utilisateur : appliquer la fusion et déployer. Preview Vercel protégé du candidat demandé après publication ; bascule publique soumise à qualification intégrale et garde de livraison production existante (sauvegarde externe complète non certifiée, smoke hébergé non certifié). Pas de dépense ni de migration supplémentaire.

---

# CHECKPOINT CTO — clôture du résiduel du portail unifié (03/12/2026)

- Révision 85a183d1 : 43/45 jobs SUCCESS, 1 rouge, 1 en cours au contrôle. B2/B3/B4 13/13, Typecheck & Build 3/3, B5 8/8, Security 1/1, Afrique 1/1. B1 17/19, matrice intégrée 143931040703 encore en cours ; LOT-01/17 143931041090 rouge. Le rapport de cycle Auth réel est PASS après récupération des fixtures isolées ; UI 5 PASS, 1 FAIL, AUTH-006/007 bloqués faute de réconciliation après interruption. Ne pas déclarer le lot vert.
- Cause exacte du dernier rouge : e2e/browser-smoke.mjs ligne 195 attend « Retour à la connexion » alors que l'écran forgot rendait « ← Se connecter » via translations[lang].login. Les cinq contrôles de viewport, le login direct, l'inscription, la visibilité mot de passe et l'entrée dans forgot ont été franchis avant le timeout. Aucun incident de connexion utilisateur démontré par ce dernier échec.
- Correctif ciblé : réutilisation de la traduction existante backLogin FR/EN dans le bouton réel de retour, type button (pas de soumission de récupération), désactivation pendant busy, effacement du message transitoire avant goTo("login"). Aucun changement de handler de login, OTP, reset, API, route, base, design du portail ou données. Navigation historique inchangée.
- Recettes existantes renforcées : vérification du retour dans les deux langues, unicité du formulaire et du bouton, type non-submit, disparition du formulaire de récupération, conservation de l'identifiant, absence de message résiduel ; pas d'envoi d'e-mail. Assertion statique synchronisée avec le contrat existant. Aucun test neutralisé, aucune nouvelle campagne. Les contrôles d'API et la réconciliation Auth restent obligatoires.
- Publication sur branche de travail uniquement ; qualification CI à confirmer sur la SHA exacte. Main 5d5d59e6 et Preview antérieur non modifiés. Pas de déploiement, aucune dépense.

---

# CHECKPOINT CTO — correction groupée portail unifié (03/12/2026)

- Révision dd526ccc : 41/45 jobs initialement SUCCESS, trois rouges, un en cours ; B3 et Typecheck & Build échouent sur la même assertion statique ancienne dans jia-responsive-layout.test.mjs (52/53), B1 LOT-01 Chromium sur le bouton welcome supprimé. Rapport de vérification LOT-01 indique auth PASS après récupération, mais UI 2 PASS / 1 FAIL et contrôles suivants BLOQUÉS, pas de vert fictif.
- Correction applicative : défilement vertical documentaire explicite sans hauteur fixe, clip horizontal uniquement, limites de largeur/focus, photo et texte séparés sur mobile/tablette pour préserver l'invariant historique de non-recouvrement, desktop garde la composition diagonale et superposition éditoriale volontaire avec voile de contraste. Aucun changement de handler auth, d'API, de schéma ou de production.
- Recettes existantes corrigées sans suppression de garde : test statique vérifie désormais les règles exactes de la nouvelle architecture. Smoke navigateur conserve les mêmes identifiants et assertions Auth/API, vérifie formulaire unique et accès direct, images chargées, absence de chevauchement du formulaire, absence de débordement et accès réel au bouton après défilement sur 280, 390, 768, 1024, 1440 px. Vérifie aussi route historique ?screen=login, FR/EN et récupération sans soumission mail. Test avancé OTP/session aligné sur le formulaire direct, sans changement des règles réseau ni fixtures. Aucun test désactivé.
- Nouvelle CI à contrôler. Pas de promotion main/production, ni dépense. Preview précédent READY sur 5d5d59e6, ne contient pas ce correctif.

---

# CHECKPOINT DESIGN — portail unifié accueil + connexion (03/12/2026)

- Mandat : troisième maquette (photographie immersive, panneau bleu nuit à découpe diagonale, accent jaune, formulaire accessible immédiatement), pas d'autre écran ni changement backend. Audit : welcome et login étaient dans app/page.tsx, mêmes états et handlers. Compatibilité des valeurs screen et liens /?screen=login, history, OAuth, récupération, inscription, OTP, retour support conservée. Un seul formulaire pour les deux écrans, une seule alerte, handlers métier comparés byte-for-byte. Les anciens effets décoratifs de transition CTA, bulles et cœur animé sont retirés du portail ; footer signature statique conservé.
- Logo officiel du dépôt, photo existante hero-jobly-community.webp inspectée (1536×1515, non réencodée) plutôt que photo JFIF de faible résolution ou filigranée. Différence avec photo exacte maquette assumée ; aucune utilisation d'une capture de maquette comme fond. Texte de l'accueil, phrases alternantes, indicateurs existants et libellés de connexion conservés, avec FR/EN sur le portail et lien inscription traduit. Les offsets historiques des compteurs publics sont conservés (non vérifiés, pas de nouvelle statistique inventée). Aucun changement de police globale.
- Responsive CSS : desktop 60/40 découpe diagonale, mobile en flux vertical sans recouvrement du formulaire, clavier/focus, reduced motion, erreurs et état busy. Test de régression existant adapté uniquement au nouvel emplacement du formulaire partagé et renforcé par unicité.
- Contrôle structurel effectué avant commit. CI et contrôle visuel Chromium/mobile à vérifier après publication sur branche de travail. Aucun merge main ni déploiement Vercel dans ce lot.

---

# CHECKPOINT CTO — intégration de livraison JOBLY (03/12/2026)

- Dernier candidat fonctionnel ea096675 : six workflows SUCCESS 45/45 jobs (B1 19, B234 13, B5 8, build 3, Security 1, Africa 1); Android 3/3 dernier run sur 5df38d52, non relancé sur refonte, ne pas additionner à la même SHA. Révisions b6782ce9 et 363a4631 uniquement documentation.
- Comparaison arbre Git complète des deux branches depuis merge base 9d1c6d11 : main 37 commits propres, une seule différence cumulée Statut.md ; branche qualifiée 69 commits propres, 164 fichiers. Aucun conflit fonctionnel. Historique main conservé comme deuxième parent d'un commit d'intégration sur branche de travail, copie exacte de Statut.md main préservée sous docs/continuity/MAIN-54c5e156-Statut.md. Main non déplacé ; aucun force-push. Code et assets qualifiés inchangés.
- E2E branche e2e/recette diverge de 964 commits : ne pas remplacer ni forcer. Preview de la branche de travail non isolé, précédente configuration bloquée. PROD SQL déjà migrée, mais dernière production Vercel READY 979f2ccf. Aucune publication automatique ou promotion de domaine avant garde de livraison.
- Sauvegarde complète externe : guide gratuit et vérification de restauration locale dans docs/e2e/JOBLY-BACKUP-LOCAL.md ; pas de dump réel effectué, absence d'accès client authentifié et de cible chiffrée. Ne pas considérer le point de récupération ciblé comme backup complet. Qualification hébergée et promotion encore ouvertes.
- Aucune dépense, aucune mutation des autres applications.

---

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

# CHECKPOINT CTO — migration E2E → PROD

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

---

# CHECKPOINT DESIGN — connexion JOBLY (03/12/2026)

- Périmètre exclusif écran login : nouvelle variante de AuthExperienceShell, styles isolés .jobly-login-editorial, champs, libellés, FR/EN, handlers et logique conservés. Comparaison automatique du bloc login hors className et prop appearance : identique. Autres écrans continuent à utiliser l'ancienne variante.
- Photos 15 JFIF récupérées de jobly-design-images (f4081cae); original (3) alias login-portrait.jpg, même blob, non réencodé. Choix provisoire selon taille fichier, impossible d'inspecter le contenu binaire via connecteur; validation cadrage/netteté requise. Object-fit contain sans flou ni texte sur la photo. Logo officiel maintenu. Typographie existante, poids 800, pas de police nouvelle.
- Pas d'intégration main, pas de déploiement, aucune modification métier. Recettes de non-régression existantes à contrôler après push. Maquette responsive à vérifier en Chromium et sur mobile.

---

# CHECKPOINT CTO — A–D / 02-12-2026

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

---

# CHECKPOINT RPC / SAUVEGARDE / RESTAURATION — JOBLY

## RPC / sauvegarde / restauration — 02/12/2026
- JOBLY-E2E et PROD ACTIVE_HEALTHY; organisation Jobly plan free, PostgreSQL 17. Pas de preuve de sauvegarde gérée ou PITR disponible. Documentation Supabase : https://supabase.com/docs/guides/platform/backups ; Free nécessite exports logiques réguliers hors site; fichiers Storage non inclus dans backup DB. Aucun changement de plan ni coût.
- RPC jobly_record_refund(text) : absent initialement dans les deux bases; schémas Payment/Subscription compatibles, service_role SELECT/UPDATE. Script de recette existant réexécuté dans schéma isolé E2E (REFUND_FIXTURE_ATOMIC_OK), dry-run DDL et appel négatif sur schéma réel sous service_role (REFUND_REAL_SCHEMA_DRY_RUN_OK), rollback. Migration additive appliquée uniquement E2E 20261202105245_b1_atomic_refund_verified (copie exacte de la migration repo 20261201184500, version distante conservée; ne pas rejouer aveuglément les deux lors de rapprochement), RPC présent SECURITY INVOKER, anon/authenticated false, service_role true. Advisors 0 ERROR, 2 WARN et 1 INFO existants. Aucun transfert réel, aucune mutation PROD. La route avec rôle ADMIN/FINANCE déjà qualifiée via doubles; positif sur données réelles non revendiqué.
- Sauvegarde logique ciblée et restauration de données synthétiques dans deux schémas temporaires JOBLY-E2E : snapshot JSONB, suppression source synthétique, restauration dans schéma séparé, égalité intégrale des lignes, FK recréée, droits RPC, remboursement sur copie, contrôle cleanup des deux schémas : REFUND_LOGICAL_RESTORE_FIXTURE_OK. Ce n'est ni pg_dump complet ni sauvegarde durable du projet.
- Complément reproductible dans job B1 refund existant : pg_dump format custom, SHA256, restauration pg_restore dans seconde base jetable, comparaison des deux tables, ACL/RPC/rejeu, indépendance source, destruction copie et archive. Aucun accès réseau à une DB distante dans ce script, aucune donnée réelle, aucun export d'archive dans les artefacts. Résultat CI à contrôler, aucun PASS anticipé.
- Sauvegarde complète et restauration de JOBLY-PROD toujours non certifiées : connecteur ne fournit pas de liste/ téléchargement de backups DB ni connexion pg_dump authentifiée; ne pas confondre restore_project (projet) avec restauration d'une sauvegarde. Procédure de livraison : export logique chiffré hors Git/CI, rôle/schéma/données et manifeste des migrations; copie Storage séparée et vérification hashes; secrets/config Auth/Edge/Cron à inventorier hors archive publique; restauration sur environnement isolé autorisé, contrôle droits, données, RPC et parcours, mesurer RPO/RTO; ne pas restaurer la production ni migrer PROD sans preuve et autorisation. Pas de données personnelles dans GitHub.

---

# CHECKPOINT — VÉRIFICATION BULK JOBLY — 02/12/2026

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

---

# CHECKPOINT RECTIFICATIF JOBLY — 02/12/2026

[Réaudit global contradictoire](docs/e2e/JOBLY-AUDIT-GLOBAL-20261202.md) : source de décision courante. bb045fb9 VERT 48/48 jobs, 497/497 assertions, 7/7 workflows. B1–B5, Mobility/Events et Android maintenus verts. Points Mobility 18/19 V dans périmètre qualifié; compléments LOT10 distincts et préexistants. Quatre modérées démontrées, candidat 0 déjà testé non publié; risque transition prestataire/audit statique non reproduit; écarts PROD de livraison. Catalogue historique retrouvé au SHA 371d547a (absent HEAD). Les 100 entrées ne sont pas 100 défauts. Aucun changement métier, aucun PROD ni nouvelle recette. Ne pas rouvrir les acquis sans preuve contraire.

---

# CHECKPOINT DE CONTINUITÉ JOBLY — 02/12/2026 — 11:07 WAT (fin CI)

**Source de vérité courante :** candidat fonctionnel `bb045fb9357f21d97a866bf3853914a8abd2d9c1`, branche `fix/jobly-b1-freshness-20261201`. 7/7 workflows, 48/48 jobs SUCCESS, 0 rouge, 0 jaune dans la campagne terminée ; B1–B4 497/497 assertions E2E réelles (383+36+43+35), cleanup confirmé. Les checkpoints précédents ci-dessous sont historiques, non des ordres de reprise. Le registre [B5](docs/e2e/B5-PRODUCTION-READINESS.md) contient les 48 liens individuels et les réserves reclassées. Ce commit documentaire ne modifie aucun code ni test ; la preuve CI appartient au SHA fonctionnel ci-dessus, pas au nouveau SHA documentaire. Pas de relance redondante pour ce seul archivage.

| Campagne | Jobs | Preuve |
|---|---:|---|
| B1 | 19/19 | [46855973533](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973533) |
| B2–B4 | 13/13 | [46855973723](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973723) |
| B5 | 8/8 | [46855973496](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973496) |
| Android | 3/3 | [46855973622](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973622) |
| Build et migrations | 3/3 | [46855973821](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973821) |
| Security Core | 1/1 | [46855973651](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973651) |
| Afrique | 1/1 | [46855973625](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46855973625) |

**Android :** incident de résolution Maven/Gradle sur 597d6242, job 143368782566, avant compilation; tentative 2 du run 46854889784 réussie 3/3 et nouvelle révision 3/3. Aucun downgrade ni changement métier. **B5 :** SQL Pass/Settlement/Repayment OK, schéma E2E OK, audit dépendances au seuil high OK mais 4 modérées observées. Ne pas confondre vert CI et zéro vulnérabilité.

**Release :** main observé `54c5e15622620066dc3a2a7fed39a66c56e6bde8` différent du candidat. Vercel projet jobly-c0.6.5.1 : dernier enregistrement target production READY sur `979f2ccfec9258bc30989af18433cf6adb1b4698`, [inspecteur](https://vercel.com/portfolio-5555/jobly-c0.6.5.1/AU2cjcZ2TvLwZzDAheTChqwTWfis), aucun déploiement retourné pour le SHA candidat. Ne pas assimiler ce record à un contrôle live du domaine. Audit SQL métadonnées lecture seule : neuf tables du périmètre présentes E2E et absentes PROD (cinq Admin, deux Jia, MobilityPass/MobilityPassUse); colonnes Application.sourceRecruiterUserId et Event.mediaStoragePath présentes E2E et absentes PROD, bucket jobly-events public PROD/privé E2E; sept nouveaux RPC Mobility absents PROD parmi ceux comparés, MobilityRepaymentPlan présent dans les deux. Aucun changement PROD pendant ce contrôle. Le GO LIVE du candidat n'est pas autorisé par le seul vert CI.

**Prochaine étape :** clôturer en bulk les preuves résiduelles du registre B5 (parcours positifs/concurrence/atomicité, dépendances modérées, réconciliation schéma et rollback, raccordements et validation hébergée). Séparer preuve non réalisée de panne effective. Aucun élargissement métier, aucune opération financière réelle, aucun merge ni promotion dans cette passe documentaire.

---

# CHECKPOINT DE CONTINUITÉ JOBLY — 01/12/2026

## Reprise infrastructure — preuves directes
- GitHub : dépôt canonique `kenzimayaka-glitch/Jobly`, branche `main`, droits pull/push/admin déclarés par GitHub.
- Supabase : JOBLY-PROD ACTIVE_HEALTHY lors du contrôle initial ; aucune modification de production.
- JOBLY-E2E : initialement INACTIVE ; commande de restauration acceptée (success=true) le 01/12/2026 ; dernier statut observé avant enregistrement : **COMING_UP**. Motif exact de la pause non fourni ; organisation Free.
- Vercel : projet `jobly-c0.6.5.1`, Next.js, Node 24.x ; dernier déploiement retourné READY, target null, indicateur live false. Ne pas assimiler READY à une preuve de production active. Domaine déclaré : https://jobly-c0651.vercel.app/.
- Netlify exclu du périmètre. Aucun déploiement demandé ni lancé manuellement.

## Sources de continuité
Ce fichier `Statut.md` reste le registre maître existant. Historique conservé intégralement. Consulter aussi `STATUS.md` (checkpoint Event Core du 05/11/2026), `README.md` (vision), `docs/HISTORIQUE-CHECKPOINTS.md` (archives) et `AUDIT-E2E-CONTINUITE-16-09-2026.md` (audit historique). Ne pas considérer les anciens statuts comme des preuves actuelles sans requalification.

## Ordre de reprise proposé
1. Confirmer JOBLY-E2E ACTIVE_HEALTHY, puis contrôler schéma, migrations, Auth, Storage et isolation de la production sans mutation non autorisée.
2. Auditer les derniers commits, branches, PR et workflows ; rapprocher le code, les spécifications et les preuves CI sur la révision exacte.
3. Inventorier les exigences ouvertes par module, puis lancer les recettes applicatives, techniques et métier dans l'environnement E2E isolé, après contrôle des effets externes.
4. Consigner chaque preuve, commit, run et résultat ; traiter les échecs par cause racine et non-régression. Aucun pourcentage global sans dénominateur vérifié.
5. Aucun déploiement production, migration JOBLY-PROD, dépense ou suppression destructive sans autorisation explicite. CODÉ ≠ ACCESSIBLE ≠ CONNECTÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.

---



# ÉTAPE 2 BIS — PREUVES — 03/10/2026

## 1. Events — test local Postgres
- Migration vérifiée comme artefact exact : `packages/database/prisma/migrations/20261002180000_jobly_events/migration.sql`.
- Elle crée 4 tables, leurs index, active RLS et révoque les accès `anon/authenticated`.
- **Test d'exécution local : NON EXÉCUTÉ** : l'environnement de travail ne fournit ni Docker, ni `postgres`, ni `psql`, ni un cluster PostgreSQL local. Aucune exécution distante ou production n'a été substituée.
- **Rollback : NON EXÉCUTÉ**, pour la même raison. Aucun objet Event n'a été créé sur JOBLY-PROD.

## 2. J’IA — navigateur réel
- **NON CERTIFIÉ** : le dépôt n'est pas monté dans le runner local et l'environnement ne permet pas de lancer `next dev` sur cette branche.
- Aucun test Playwright local mobile/desktop n'a été simulé.
- Donc aucune capture d'écran ni aucun log navigateur n'est présenté comme preuve.
- Les corrections Lot 1 restent présentes : health authentifié, historique court, anti-répétition.
- **Aucune réécriture de J’IA.**

## 3. Navigation
- Bon Plan est retiré du composant `EcosystemSelector` : le sélecteur ne contient plus l'élément `bonsplans`, ni le prop `showBonPlan`, ni son asset.
- Bon Plan reste accessible par la navigation Talent/Recruiter via `/bons-plans`.
- Route confirmée présente : `app/bons-plans/page.tsx`.
- Aucun autre sous-chemin `/bons-plans/[id]` ni API `/api/bons-plans` n'a été trouvé dans les chemins testés.
- Runtime navigateur : **NON CERTIFIÉ**.

## 4. Recruitment 360 — validation outillée
- `package.json` confirme les scripts `typecheck`, `lint`, `build`.
- **Typecheck/lint/build après les dernières récupérations : NON CERTIFIÉS** dans cet environnement, car aucun runner local avec les dépendances du dépôt n'est disponible.
- La dernière CI connue certifiait typecheck/build avant les modifications ultérieures ; elle ne constitue donc pas une preuve finale de cet état.

## 5. Déploiement / merge
- Aucun merge sur `main`.
- Aucune PR rouverte.
- Aucun déploiement déclenché par cette étape.
- La branche de travail reste `reconcile/step2-20261003`.

## Preuves manquantes à fermer dans un environnement d'exécution
1. PostgreSQL local + rollback Event.
2. `next dev` + Playwright mobile/desktop + captures/logs J’IA.
3. Typecheck + lint + build sur l'état exact final de la branche.


# ÉTAPE 2 — RÉCONCILIATION SUR BRANCHE PROPRE — 03/10/2026

**Base imposée :** `20bd144bd93e786225d608a2438ada27c7544acf`  
**Branche :** `reconcile/step2-20261003`  
**Main :** inchangé ; comparaison base ↔ main = identique.  
**Règles :** aucun merge main, aucune migration JOBLY-PROD, aucun index FK/policy RLS/suppression en masse.

## Matrice de réconciliation

| Lot | Travail | État | Preuve |
|---|---|---|---|
| 1 — J’IA | Health authentifié côté UI ; historique court envoyé au Brain ; garde anti-répétition consécutive | 🟢 CODE + TYPECHECK + BUILD | CI #1245 : typecheck PASS, build PASS sur le commit de validation PR ; gates J’IA associés PASS |
| 1 — J’IA | Navigateur mobile + desktop, champ cliquable, avatar visible, 401 en boucle | 🟨 NON CERTIFIÉ | Aucun navigateur d’exécution connecté dans cette passe |
| 2 — Navigation | Bon Plan ajouté dans Talent + Recruiter ; Institution partenaire exposée depuis le sélecteur sans créer un 5e écosystème public | 🟢 CODÉ | `components/BottomNav.tsx`, `components/EcosystemSelector.tsx`, dictionnaire FR/EN |
| 2 — Navigation | Runtime mobile/desktop | 🟨 À TESTER | Pas de navigateur d’exécution disponible |
| 3 — Events | Migration Event restaurée dans le dépôt comme artefact en attente | 🟨 PRÉPARÉE | `packages/database/prisma/migrations/20261002180000_jobly_events/migration.sql` |
| 3 — Events | Test sur copie/branche Supabase + rollback | ⏸️ BLOQUÉ CEO | JOBLY-PROD ne contient pas les tables Event ; création d’une branche Supabase peut être facturée et requiert validation préalable |
| 3 — Events | `/api/events` | 🔴 NON VALIDABLE EN PROD | L’API est présente mais les tables Event/EventPayment/EventFeaturedCampaign/EventEntitlement ne sont pas présentes dans JOBLY-PROD |
| 4 — Recruitment 360 | Routes/pages manquantes récupérées sans migration DB | 🟢 CODÉ | state, applications, applications360, decisions, offers/respond, career/recruitment360, reports |
| 4 — Recruitment 360 | DB production | 🟢 INCHANGÉE | Tables Recruitment360 et sous-tables déjà présentes dans JOBLY-PROD ; aucune DDL exécutée |
| 4 — Recruitment 360 | Typecheck/build après récupération | 🟨 À CERTIFIER | Aucun nouveau runner autorisé sans déclencher de preview/déploiement |
| 5 — Africa | Compteur / couche API | 🟢 CORRECTION CIBLÉE | JOBLY-PROD : JobHarvestCapture=1096, Job=1400, Job actif=1256, JobOfferPipeline=84 ; l’API limitait explicitement Job actif à 600 pour `scope=africa`, correction par pagination 500 |
| 5 — Africa | Harvest→Pipeline→Job→API→UI complet | 🟨 À TESTER | La trace DB + code prouve le cap API, pas encore la preuve navigateur de restitution UI |
| 6 — RLS | Classification des tables sans policies | 🟢 AUDIT | Supabase security advisor signale 59 tables RLS sans policy ; aucune policy ajoutée en masse |
| 6 — RLS | Policies manquantes réellement cassées côté client | 🟨 À ISOLER | Beaucoup de tables signalées sont server-only ; aucune modification sans preuve d’accès client cassé |

## Journal des lots

- **Lot 1** : commits `2149c7b`, `d4673ac`, `321c298` — J’IA health/conversation/anti-répétition. Validation CI : typecheck + build PASS.
- **Lot 2** : commits `f5c23d0`, `4c962ac`, `0f4b27a`, `fc4cf3d` — navigation Bon Plan + Institution + i18n.
- **Lot 3** : migration Event présente, non appliquée et non testée sur JOBLY-PROD.
- **Lot 4** : récupération ciblée de 7 routes/pages Recruitment 360, sans migration.
- **Lot 5** : commit `9c7732b` — suppression du cap API artificiel pour le scope Afrique via pagination.
- **Lot 6** : audit read-only des advisors Supabase ; aucune DDL/policy/index modifié.

## Migrations en attente d’accord CEO

1. **Event Core** — `20261002180000_jobly_events` : test sur copie/branche Supabase + rollback à effectuer avant toute application ; **jamais appliquée à JOBLY-PROD**.
2. **Aucune migration Recruitment 360 supplémentaire** dans cette étape : les routes récupérées réutilisent les tables/RPC déjà présents en production.
3. **Aucune migration RLS** proposée à ce stade : le signal advisor seul ne constitue pas une preuve d’accès client cassé.

> **Règle de vérité : CODÉ ≠ ACCESSIBLE ≠ CONNECTÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.**


# CHECKPOINT LOT G — CAREER OS G2→G10 — 02/10/2026

## Completion pass

Les couches restantes de Lot G ont été consolidées au-dessus de Career Journey 360 — Architecture B, sans création d'un second état Career.

- **G2 Career Twin** : projection calculée du Journey.
- **G3 Career GPS / Gap Intelligence** : gaps et prochaine action provenant du snapshot canonique.
- **G4 Readiness Intelligence** : readiness et force des preuves réutilisées depuis Journey.
- **G5 Opportunity Intelligence** : projection des opportunités actives ; le matching/Career Radar existant reste la mécanique de décision de référence.
- **G6 Learning / Interview / Application** : priorités de mission dérivées des gaps + outcomes de candidatures existants.
- **G7 Mobility Intelligence** : projection des dossiers Mobility existants.
- **G8 Career Companion** : J’IA expose une proposition de prochaine action ; les actions externes restent soumises à Policy/consentement.
- **G9 Outcome → Review → Reassessment** : outcomes, revue récente et endpoint de réévaluation reliés dans une même surface.
- **G10 Runtime / Production** : gate d'architecture ajouté à la CI ; typecheck/build et déploiement restent des preuves distinctes.

### Correction structurante

L'ancien endpoint GET /api/career-os écrivait un CareerAssessment pendant une lecture. Cette écriture a été supprimée : Career OS est désormais strictement calculé à partir de CareerJourney/CareerBrain et ne crée plus d'état parallèle.

### Nouvelle surface

GET /api/career-os expose désormais un snapshot unifié :
Career Twin → GPS → Readiness → Opportunity → Learning → Mobility → Companion → Outcome loop.

### État de vérité

- Code : **INTÉGRÉ MAIN**
- Architecture : **COHÉRENTE avec Career Journey comme source unique**
- Migration DB : **aucune nouvelle migration requise pour cette passe**
- Gate Career OS : **ajouté à CI**
- Validation typecheck/build GitHub : **à observer sur le pipeline déclenché après merge**
- Vercel production : **à observer ; aucune déclaration de production READY sans preuve de déploiement**

## CAREER — SOURCE UNIQUE DE VÉRITÉ — 02/10/2026

### Décision architecturale figée
**Career Journey 360 — Architecture B est désormais la seule source de vérité pour cette étape.**

- Architecture A : **abandonnée / hors cible** ; elle ne doit plus être réintroduite ni utilisée pour une réconciliation.
- Aucun nouveau « Career State Model » parallèle.
- Aucun second moteur de trajectoire Career.
- `CareerJourney` porte l'état longitudinal ; objectifs → compétences/écarts → recommandations → missions → progression → preuves → portfolio → assessment → radar/scénarios → review → réévaluation.
- `lib/careerEngine.ts` reste un moteur d'analyse réutilisé par Journey ; il ne devient pas une seconde source d'état.
- J’IA orchestre et interprète Career Journey ; elle ne crée pas une carrière parallèle.
- Mobility se branche sur Journey lorsqu'une opportunité implique une mobilité physique.

### Consolidation dans main
La surface Architecture B a été intégrée directement dans `main` afin que le socle Career ne dépende plus de la branche de chantier : APIs Career Journey, UI `/career-journey`, services Journey, entitlements, migration et schéma Prisma.

### État de validation
- Code : **INTÉGRÉ DANS MAIN**
- Documentation : **MISE À JOUR**
- Architecture B : **SOURCE UNIQUE DE VÉRITÉ**
- Migration : **PRÉSENTE DANS LE DÉPÔT**
- JOBLY-PROD : **NON MODIFIÉE PAR CETTE PASSE**
- Vercel : **AUCUN DÉPLOIEMENT**
- E2E complet et validation runtime production : **À POURSUIVRE**
- Fusion/suppression des anciennes branches : **À faire après contrôle final, sans perte de contenu**

> Règle : CODÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ. La présence dans `main` établit la source de code, pas une preuve de déploiement production.

---

# MASTER CONSOLIDATION GIT — 02/10/2026

## État canonique

Point de consolidation du code : `a00cb9c549ce931f44a1ea1357efb7f8b73fefc1`

Cette passe a appliqué le protocole de consolidation sans suppression destructive.

### Inventaire

- 166 branches détectées.
- 28 PR ouvertes détectées.
- Les branches et commits divergents ont été comparés à `main`.
- Les branches fortement divergentes n'ont pas été écrasées.

### Consolidations effectivement intégrées

| PR | Objet | Méthode | Résultat |
|---|---|---|---|
| #138 | CI continu | squash | 🟢 intégré |
| #134 | Icône PWA | squash | 🟢 intégré |
| #125 | Validation documentation CV | squash | 🟢 intégré |
| #111 | Couverture sources Afrique hors Cameroun | squash | 🟢 intégré |

### Branches/PR nécessitant encore une réconciliation

Les travaux suivants ne doivent pas être déclarés intégrés tant qu'ils n'ont pas été réconciliés et testés :

- #168 / #169 — Career Journey 360 ;
- #152 — Lot A / Mon Afrique ;
- #153 — Lot C / Community ;
- #151 — registry/cache logos ;
- #150 — billing Recruiter ;
- #135 — J’IA transversal ;
- #114 / #113 / #112 / #110 / #107 / #106 — Africa/harvest ;
- #104 / #103 / #98 / #97 / #93 — Offer pipeline historique ;
- #67 / #62 / #48 — anciennes corrections Jobs ;
- #14 — transfert J’IA V5.20 ;
- #3 — ancien alignment produit.

Ces éléments restent conservés sur leurs branches tant que leur contenu n'a pas été réconcilié.

### Pourquoi aucune suppression

Plusieurs branches sont divergentes de `main` avec des écarts significatifs. Une fusion directe provoquerait des conflits ou pourrait écraser des décisions plus récentes.

**Règle appliquée :** aucune branche divergente n'est supprimée ou force-pushée avant récupération et vérification de son contenu utile.

### État Git

**🟨 CONSOLIDATION PHASE 1 — AUDIT + INTÉGRATIONS SÛRES TERMINÉS.**

La cible finale « une seule branche active » n'est pas encore atteinte.

### État production

- Vercel : **NON DÉPLOYÉ**
- JOBLY-PROD : **NON MODIFIÉ**
- Aucun déploiement ou migration de production déclenché par cette passe.

### Gouvernance produit courante

- Recruitment 360° V2 : **ARCHIVÉ / FERMÉ**
- Career Journey 360 : **BOUCLÉ comme chantier produit** ; ses branches restantes sont historiques/validation.
- Talent Mobility Market : **clôturé techniquement**
- Prochain chantier roadmap : **Lot G — Career Brain / Career OS**

**Règle de vérité : la présence d'un commit ou d'une branche ne vaut pas validation fonctionnelle.**

---

# CHECKPOINT LOT E — 02/10/2026

| Élément | État |
|---|---|
| Recruiter unique / pas de « Africa Recruiter » | 🟢 VALIDÉ |
| Marché local | 🟢 CODÉ |
| Préparation multi-pays | 🟢 CODÉ START+ |
| Diffusion multi-pays effective | 🟢 CODÉ / PRO |
| Diffusion panafricaine | 🟢 CODÉ / PRO |
| Enforcement serveur entitlement | 🟢 CODÉ |
| Coût J’IA suggestion marché | 🟢 1 crédit |
| Coût J’IA optimisation marché | 🟢 3 crédits |
| Réconciliation RecruiterJob.countryCode | 🟢 CODÉ |
| Migration | 🟢 CODÉE + test transactionnel |
| Migration JOBLY-PROD | ⏸️ NON APPLIQUÉE |
| Catalogue canonique pays | ⏳ À rattacher au Lot A, sans duplication |
| E2E/runtime | ⏳ À TESTER |
| Main | ⏳ PR À FUSIONNER |
| Vercel | ⏸️ AUCUN DÉPLOIEMENT |

Règle : CODÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.

---


# CHECKPOINT LOT D — 02/10/2026

| Élément | État |
|---|---|
| KPIs institutionnels | 🟢 CODÉ |
| Objectifs KPI | 🟢 CODÉ |
| Comparaison temporelle | 🟢 CODÉ |
| Interprétation J’IA factuelle | 🟢 CODÉ |
| Dashboard Performance & évolution | 🟢 CODÉ |
| Migration D | 🟢 CODÉ + test transactionnel |
| Migration JOBLY-PROD | ⏸️ NON APPLIQUÉE |
| E2E navigateur/runtime | ⏳ À TESTER |
| Main | ⏳ PR À FUSIONNER |
| Vercel | ⏸️ AUCUN DÉPLOIEMENT |

Règle conservée : CODÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.

---


# CHECKPOINT 02/10/2026 — LOTS C + D — INSTITUTIONAL HUB

| Élément | État |
|---|---|
| Architecture C+D validée | 🟢 SPÉCIFIÉ |
| Accès privé institutionnel | 🔧 CODÉ |
| Dashboard direct après credentials | 🔧 CODÉ |
| Partenariats / projets / rapports | 🔧 CODÉ |
| KPIs initiaux | 🔧 CODÉ |
| RLS + absence de grants anon/authenticated | 🔧 CODÉ |
| Migration | 🔧 CODÉ / ⏸️ NON APPLIQUÉE PROD |
| J’IA institutionnelle approfondie | ⏳ LOT D À POURSUIVRE |
| E2E/runtime | ⏳ À TESTER |
| Merge main | ⏳ EN ATTENTE CI/PR |
| Vercel | ⏸️ AUCUN DÉPLOIEMENT |

### Entitlement

Le Hub institutionnel est une capacité **B2B contractuelle payante, profondeur PRO**, indépendante des abonnements Talent/Recruiter. Aucun accès public ou inscription institutionnelle libre.

### Règle d'accès

Un visiteur non autorisé ne reçoit pas de formulaire de credentials sur la surface publique. Il reçoit un message de confidentialité et un chemin de contact. Les credentials sont saisis uniquement sur la surface partenaire dédiée.

### Vérité d'exécution

CODÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ. Cette passe ne déploie pas Vercel et n'applique pas la migration à JOBLY-PROD.

---



# CHECKPOINT 02/10/2026 — AUDIT DE RÉCONCILIATION CODE ↔ DOCUMENTATION (PASSE DE CONTRÔLE)

Cette passe a recontrôlé les artefacts réellement présents dans les branches de chantier avant de considérer la documentation comme une preuve d'implémentation.

## Career Journey 360
- Page `app/career-journey/page.tsx` : CODÉE.
- API principale `app/api/career-journey/route.ts` : CODÉE.
- APIs spécialisées assessments / missions / portfolio / radar : CODÉES.
- Service `lib/careerJourney.ts` : CODÉ.
- Entitlements `lib/careerJourneyEntitlements.ts` : CODÉS.
- Migration `20261002050000_career_journey_360` + schéma Prisma : PRÉSENTS.
- RLS : durcie dans `88fe82f`.
- Vercel : modèle `89b5055` READY, RLS `88fe82f` READY, UI `62cd1de` ERROR. Aucun de ces états ne vaut validation production.

## Lot A — Mon Afrique
- Catalogue `lib/countries/africa.ts` : PRÉSENT, 54 pays.
- Contexte `lib/jia/monAfrique.ts` : PRÉSENT.
- QCM conversationnel `components/jia/JiaConversationalQcm.tsx` : PRÉSENT, 4 choix visibles maximum + Autre.
- Intégration jobs / watcher / brain / cron : présente sur la branche.
- Verdict : CODÉ. La CI/validation E2E reste distincte ; aucun déploiement n'est déclaré.

## Lot B — Veille J’IA
- Persistance `lib/jia/watchPersistence.ts` : PRÉSENTE.
- Intelligence `lib/jia/watchIntelligence.ts` : PRÉSENTE.
- Scoring `lib/jia/watchIntelligenceScoring.ts` : PRÉSENT avec SUPPRESS / DIGEST / NOTIFY / REVIEW.
- Smoke test `scripts/jia-watch-intelligence-smoke.mjs` : PRÉSENT et couvre les quatre décisions.
- Migration et schéma de persistance : PRÉSENTS.
- Verdict : CODÉ B1→B3.1. Le smoke test et la validation runtime complète doivent rester distingués ; aucun déploiement n'est déclaré.

## Lot C — Bons Plans + Community
- APIs Bons Plans / Community : PRÉSENTES.
- Accès Community `lib/community/access.ts` : PRÉSENT, entitlements serveur.
- Automatisation `lib/community/automation.ts` : PRÉSENTE, seuil 1 000 et 8 communautés globales.
- UI `/communities` et `/communities/[id]` : PRÉSENTES.
- Migration Lot C + extensions Prisma : PRÉSENTES.
- Verdict : CODÉ. La présence de la migration dans le dépôt ne constitue pas à elle seule une preuve d'application sur JOBLY-PROD ; la validation E2E reste distincte.

## Règle documentaire renforcée
La documentation ne doit jamais transformer « fichier présent », « commit existant » ou « build READY » en « VALIDÉ » ou « DÉPLOYÉ ». Toute fonctionnalité reste séparée selon : SPÉCIFIÉ → CODÉ → ACCESSIBLE → CONNECTÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.

Aucun merge `main` et aucun déploiement Vercel ne sont autorisés par cette passe.
# CHECKPOINT 02/10/2026 — RÉCONCILIATION CODE / DOCUMENTATION

## Career Journey 360 — état réel

| Élément | État |
|---|---|
| Spécification fonctionnelle | ✅ |
| Page `/career-journey` | 🔧 CODÉ |
| `/api/career-journey` | 🔧 CODÉ |
| Service `lib/careerJourney.ts` | 🔧 CODÉ |
| Modèle/migration Career Journey | 🔧 CODÉ |
| Missions + cycle de vie | 🔧 CODÉ |
| Recommandations / réévaluation | 🔧 CODÉ |
| Career Radar contextualisé | 🔧 CODÉ |
| Revue périodique consentie | 🔧 CODÉ |
| Entitlements serveur | 🔧 CODÉ |
| RLS | 🔧 DURCIE |
| Vercel commit modèle `89b5055` | 🟢 READY |
| Vercel commit RLS `88fe82f` | 🟢 READY |
| Vercel commit UI `62cd1de` | 🔴 ERROR |
| Validation E2E complète | ⏸️ non acquise |
| Déploiement production autorisé | ⏸️ non |

## Lots A/B/C — audit de réconciliation

### Lot A — Mon Afrique
- Branche : `feature/lot-a-mon-afrique-20261002`.
- 54 pays via `lib/countries/africa.ts`.
- Multi-pays au-dessus des scopes existants.
- Filtres : Toutes / Pays / En cours / CDD / CDI / Remote.
- Aucun nouveau champ User/Profile de pays d'intérêt.
- Brain J’IA et Watcher existants réutilisés.
- Architecture statique : **OK**.
- CI : **BLOQUÉE** par `lib/jobSourceCollector.ts:61` (TS1128 hors périmètre).
- Merge/deploiement : **aucun**.
- Verdict : **CODÉ, NON VALIDÉ E2E**.

### Lot B — Veille J’IA
- Branche de clôture : `feat/jia-watch-intelligence-b3-20261002`.
- B1 watcher existant réutilisé.
- B2 persistance/idempotence : `JiaWatchSubscription`, `JiaWatchRun`, `JiaWatchSnapshot`.
- Scheduler `/api/cron/jia-watch` protégé.
- B3 pipeline : signal → nouveauté → pertinence → impact → confiance → contradictions → mémoire → décision.
- Décisions : SUPPRESS / DIGEST / NOTIFY / REVIEW.
- B3.1 scoring isolé + smoke test des quatre décisions.
- Notifications limitées à l'in-app ; pas de push/email automatique.
- Commit documentaire de clôture : `175cfc7`.
- Verdict : **TECHNIQUEMENT FERMÉ SUR BRANCHE**, sans merge/deploiement. La validation runtime complète reste distincte.

### Lot C — Bons Plans + Community
- Branche : `feat/lot-c-bons-plans-community`.
- Community appartient à Bons Plans et n'est pas un quatrième écosystème ni un réseau social.
- 8 communautés globales.
- Spécialisation automatique à 1 000 talents abonnés d'une même discipline.
- Matrice : FREE ❌ / START ✅ / PREMIUM ✅ + badge / PRO ✅ + badge.
- Badge dérivé côté serveur pour l'auteur du post.
- Pas de profils cliquables, pas de DM, pas d'accès Recruiter depuis Community.
- Invitations par lien/WhatsApp.
- Modèle Prisma + migration SQL appliqués à JOBLY-PROD ; notifications existantes réutilisées.
- CI : fichiers Community franchis ; gate globale encore rouge sur des erreurs TypeScript hors Lot C.
- Verdict : **CODÉ + STRUCTURELLEMENT CONTRÔLÉ, NON VALIDÉ E2E / NON DÉPLOYÉ**.

## Conclusion de réconciliation

La documentation ne doit plus confondre **présence du code** avec **validation** ou **déploiement**. Les lots A, B et C sont bien matérialisés dans le code selon leur périmètre, mais leurs niveaux de validation diffèrent. Career Journey est également codé sur sa branche dédiée ; sa dernière couche UI a un déploiement Vercel en ERROR et reste donc non validée.

---

# JOBLY — STATUT DU PROJET
## SOURCE DE VÉRITÉ D'EXÉCUTION — JOBLY 20/20
### Mise à jour : 30/09/2026 — Validation fonctionnelle CV

## Import / upload de CV — ✅ VALIDÉ

Validation utilisateur effectuée : **le CV est désormais correctement uploadé dans le parcours réel**.

- Sélection du fichier PDF : ✅
- Extraction du CV : ✅
- Upload/conservation du document : ✅
- Parcours CV utilisable après correction du problème de quota IA : ✅
- Le quota de crédits IA ne bloque plus l'extraction déterministe du CV : ✅

**Statut de vérité : TESTÉ → VALIDÉ par vérification réelle utilisateur.**

> Règle de continuité : toute fonctionnalité vérifiée réellement doit être marquée **VALIDÉE** dans cette documentation. Une fonctionnalité simplement codée ou compilée reste **CODÉE / TESTÉE** tant qu'une vérification réelle n'a pas été effectuée.

### Mise à jour : 26/09/2026 — Offres / Matching adaptatif / UX

> Règle : une fonctionnalité n'est terminée que si elle traverse **SPÉCIFIÉ → CODÉ → ACCESSIBLE → CONNECTÉ → TESTÉ → VALIDÉ → DÉPLOYÉ**.
> Les anciens checkpoints restent conservés comme historique et ne remplacent jamais l'état courant.

---

# 0.1 — MISE À JOUR DU 26/09/2026 — OFFRES & MATCHING

## Matching adaptatif — 🔧 CODÉ / 🟡 À VALIDER E2E

Le moteur /api/jobs a été refondu pour comparer le profil du candidat aux **exigences réellement présentes dans chaque offre**. Les critères ne sont plus imposés de façon uniforme.

Critères activés uniquement lorsqu'ils sont pertinents pour l'offre :
- métier / fonction ;
- compétences ;
- expérience ;
- niveau d'études ;
- langues lorsqu'une exigence linguistique est détectée ;
- localisation ;
- secteur ;
- contrat lorsque pertinent.

Les données candidat utilisées incluent désormais Profile, Experience, Skill et Education. Les informations inconnues sont traitées comme **UNKNOWN / Non renseigné** et contribuent à la confiance de l'analyse plutôt qu'à un zéro automatique.

Le score expose maintenant matchBreakdown[] avec le critère, le poids, l'état, la valeur du candidat et l'attendu de l'offre, ainsi qu'un matchConfidence.

## UX Offres — 🔧 CODÉ / 🟡 À VALIDER E2E

- Header : suppression de JOBLY / OPPORTUNITÉS.
- Hero : Offres + J’IA se charge de tout.
- Les offres qui vous correspondent : filtre activable, seuil **≥ 50 %**.
- Vos meilleurs offres + Les offres qui correspondent le mieux à votre profil actuel.
- Compteur dynamique : X offres disponibles aujourd’hui selon le volume réellement chargé.
- Suppression de Fraîcheur · 60 jours max et Deadline explicite prioritaire.
- Suppression des libellés Opportunités de cette surface.
- Logo entreprise : résolution renforcée avec fallback API + favicon.
- CTA du détail de score : Adapter mon CV pour cette candidature → /cv?mode=adapt&jobId=...&source=....
- Retour rapide : à partir de la **20ᵉ offre parcourue**, une flèche flottante discrète permet de remonter en haut des offres.
- Entreprise : le libellé générique est remplacé par le **nom réel de l’entreprise** lorsqu’il est connu ; clic → fiche entreprise.
- Fiche entreprise : recherche prioritaire via **Google Places / Google Maps** lorsque la clé est configurée, puis site officiel et Google Actualités ; adresse, géolocalisation, téléphone, site, activité, statut, avis et actualités sont affichés uniquement lorsqu’ils sont réellement disponibles ; sinon **« Aucune donnée disponible »**.
- Liste des offres : CTA **« Voir l’offre »** présent sur chaque offre hors Top Match ; le Top Match conserve son parcours dédié.
- Actualisation : bouton **« Actualiser les offres »** renforcé, avec état de chargement visible.

## Déploiement

Ces changements sont poussés sur main par commits successifs et doivent être considérés **CODÉS**, pas encore **VALIDÉS**, jusqu'à vérification du build Vercel et du parcours /jobs en production.

# 0. ÉTAT EXÉCUTIF — 20/09/2026

**JOBLY est déployé en production sur le projet Vercel canonique `jobly-c0.6.5.1`.**

- Branche : `main`
- Commit audité/déployé : `8857d15e235ed683e33ea96a792f668e5435ada6`
- Déploiement : `dpl_2FE94p9idHpVUzDbVpTkoPjmTu49`
- Statut Vercel : **READY**
- Checks Vercel : **SUCCESS**
- Supabase production : **ACTIVE_HEALTHY**
- Repo : `kenzimayaka-glitch/Jobly`

## Verdict

**PRODUCTION DEPLOYED ≠ GO LIVE COMPLET.**

Build et déploiement sont verts, mais l'ensemble du produit n'est pas encore certifié sur toute la chaîne de vérité.

### Écarts de certification

1. E2E complet des parcours authentifiés.
2. Validation mobile réelle des surfaces critiques.
3. Gmail OAuth runtime Talent/Recruiter.
4. Billing / abonnements / iClan de bout en bout.
5. Mobility E2E.
6. Push/proactivité en conditions réelles.
7. J’IA : rig anatomique professionnel non finalisé.
8. Quelques chemins de navigation et éléments documentaires à fermer.

| Niveau | État global |
|---|---|
| SPÉCIFIÉ | 🟢 |
| CODÉ | 🟢 |
| ACCESSIBLE | 🟢 majoritaire |
| CONNECTÉ | 🟢 majoritaire |
| TESTÉ | 🟡 partiel |
| VALIDÉ | 🟡 partiel |
| DÉPLOYÉ | 🟢 |

---

# 1. AUDIT CROISÉ

L'audit appliqué suit pour chaque fonctionnalité : **implémentation → page → accès → CTA → fonctionnement → fin de parcours → persistance/exécution → rôle → mobile → loading/error/empty/success**.

Audit inverse : **fonctionnalité → page → navigation → CTA → API → données**.

Une réponse essentielle manquante signifie **NON TERMINÉE**.

---

# 2. TALENT

| Fonction | État |
|---|---|
| Auth Gmail/Google | 🟢 codée/accessibilité ; 🟡 runtime E2E |
| Jobs / Discovery | 🟢 codé/connecté ; 🟡 E2E |
| Détail offre | 🟢 présent ; 🟡 E2E |
| Applications | 🟢 présent/connecté ; 🟡 E2E |
| CV / CV Share / QR | 🟢 largement connecté ; 🟡 E2E/export |
| CV→ATS | 🟢 présent ; 🟡 validation complète |
| Career OS / Brain | 🟢 accessible |
| Career GPS / Gap / Readiness | 🟡 V1 |
| Opportunity Radar | 🟢 présent |
| Opportunity Cascade | 🟢 présent ; sources externes limitées |
| Market Intelligence | 🟡 V1 |
| Gmail/import | 🟢 code ; 🟡 OAuth runtime |
| Mobility Talent | 🟢 code ; 🟡 E2E |
| AI Companion/Learning/Application | 🟢 surfaces/backend ; 🟡 validation fournisseur/coût |
| Interview AI | 🟢 surface/backend ; 🟡 runtime/fournisseur |

---

# 3. RECRUITER

| Fonction | État |
|---|---|
| Onboarding | 🟢 présent ; 🟡 fermeture E2E |
| Dashboard | 🟢 présent |
| Profil | 🟢 API/UI connectées |
| Offres | 🟢 présent |
| Création d'offre | 🟢 présent |
| Candidatures | 🟢 implémenté ; 🟡 E2E |
| ATS | 🟢 implémenté ; 🟡 E2E |
| Talents | 🟢 présent |
| Gmail | 🟢 code ; 🟡 OAuth runtime |
| Mobility | 🟢 présent ; 🟡 E2E |

---

# 4. PARTNER

| Fonction | État |
|---|---|
| Dashboard | 🟢 connecté |
| Profil | 🟢 API/UI présentes |
| Parrainage | 🟢 connecté |
| Commissions | 🟢 données/API présentes |
| KYC | 🟢 états présents |
| Paiement | 🟡 versement réel non certifié |
| Mobility | 🟢 surfaces ; 🟡 E2E |
| Détection email | 🟡 MVP explicitement simulé |

---

# 5. PAGES / NAVIGATION

### `/cv`

Ancienne surface CV distincte du parcours canonique `/talent/cvs`.

**Décision :** conserver la compatibilité mais rediriger `/cv → /talent/cvs`.

Correction identifiée mais non poussée lors de l'audit en raison du contrôle de sécurité de l'écriture GitHub.

### Recruiter onboarding

Chemin cible : **Recruiter → profil incomplet → `/recruiter/onboarding` → sauvegarde → Recruiter**.

Une correction de fermeture automatique a été préparée mais non poussée pour la même raison.

---

# 6. CTA / BOUTONS

Les principaux problèmes P0 historiques ont été corrigés : navigation Candidatures/Profil Écosystème ; faux « Voir tout » ; CTA « Générer avec IA » non opérationnel ; BottomNav Recruiter sur ATS et détail offre ; route `/recruiter/jobs` ; notifications ; service worker PWA.

Un CTA n'est considéré comme **TESTÉ** qu'après exécution réelle du parcours.

---

# 7. DESIGN SYSTEM

Les composants communs sont présents : `PageHeader`, `BottomNav`, backgrounds, cartes, boutons, typographies et composants d'écosystème.

Il subsiste deux familles visuelles : **JOBLY classique** et **Cinematic**.

**État : 🟡 harmonisation complète à terminer.**

---

# 8. J’IA

## Architecture

**PERSONNAGE VISUEL ≠ MOTEUR D'ANIMATION ≠ CERVEAU ≠ VOIX ≠ ACTIONS**

- **Personnage visuel :** 🟢 identité validée conservée.
- **Animation :** 🟢 moteur et vocabulaire `JIA_100` présents.
- **Cerveau :** 🟢 `lib/jia/brain.ts`, `/api/jia/brain`, préférences, mémoire, proactivité et traces.
- **Voix :** 🟢 codée : wake word, Web Speech API, commandes, réponse vocale ; 🟡 validation navigateur/mobile réelle.
- **Actions :** 🟢 commandes métier partiellement connectées ; garde financière présente.
- **Rig anatomique :** 🟡 **NON VALIDÉ 20/20**. Les couches sont animées indépendamment mais utilisent encore le master/crops ; ce n'est pas encore un ensemble professionnel d'assets anatomiques réellement séparés.

---

# 9. DONNÉES / SUPABASE

Les principaux domaines disposent de leurs tables/migrations : Jobs, Companies, Applications, User/Profile, Recruiter, Partner, Payments, Gmail, CV Share, Mobility, J’IA Preferences/Memory/Events/Intelligence.

Alertes restantes avant certification sécurité finale : tables server-only sans policies, `pg_net` dans `public`, protection contre les mots de passe compromis désactivée.

Des index sont signalés inutilisés ; aucun retrait massif sans données de trafic représentatives.

---

# 10. DÉPLOIEMENT

Production canonique : Vercel `jobly-c0.6.5.1`, projet `prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ`, team `PORTFOLIO / portfolio-5555`, branch `main`, commit `8857d15e235ed683e33ea96a792f668e5435ada6`, deployment `dpl_2FE94p9idHpVUzDbVpTkoPjmTu49`, status **READY**.

Les anciens états ERROR sont historiques et obsolètes.

---

# 11. BLOQUANTS DE CERTIFICATION

1. E2E complet.
2. Mobile réel.
3. Gmail OAuth runtime.
4. Billing/iClan de bout en bout.
5. Mobility E2E.
6. J’IA rig anatomique.
7. Deux corrections GitHub identifiées mais non poussées : `/cv → /talent/cvs` et fermeture automatique Recruiter onboarding.

---

# 12. CRITÈRE DE FIN

Une fonctionnalité est **TERMINÉE** uniquement si : **SPÉCIFIÉ → CODÉ → ACCESSIBLE → CONNECTÉ → TESTÉ → VALIDÉ → DÉPLOYÉ**.

---

# 13. PROCHAINE PASSE OBLIGATOIRE

1. Fermer les corrections GitHub bloquées.
2. Exécuter les E2E prioritaires.
3. Valider mobile.
4. Valider Gmail OAuth runtime.
5. Fermer Billing/iClan.
6. Fermer Mobility E2E.
7. Finaliser le rig anatomique J’IA.
8. Harmoniser Cinematic/classique.
9. Nettoyer les anciennes contradictions documentaires.
10. Rebuild → test → déploiement → vérification production.

**Ne pas revenir à un état antérieur : `main` actuel est la base de continuation.**

---

# HISTORIQUE

# 0. ÉTAT EXÉCUTIF

## Situation actuelle

JOBLY est un produit PWA/Next.js déployé sur Vercel, avec Supabase/PostgreSQL et une fondation Career Brain ainsi que les écosystèmes Recruiter et Partner construits dans le code actuel.

Le projet a volontairement dévié de l'ordre historique pour construire Recruiter/Partner. Cette déviation est **assumée et validée** : il ne faut pas supprimer ces travaux ni revenir artificiellement à l'ancien état.

### Mise à jour — 13/09/2026 — Audit 360° navigation + corrections P0

**Un audit complet de navigation a été réalisé** (lecture exhaustive de `app/**` : chaque bouton, lien et route a été vérifié). Rapport complet : `AUDIT-360-JOBLY-13-09-2026.md`. 27 problèmes identifiés (boutons morts, liens erronés, pages orphelines, écrans stub, fonctionnalités du cahier des charges non codées).

**Corrections P0 appliquées le jour même** (boutons morts / navigation cassée — voir détail section 22) :
- Lien "Candidatures" et "Profil" de l'écran Écosystème corrigés (pointaient au mauvais endroit).
- Bouton "Voir tout" (candidats recommandés, Dashboard Recruiter) : retiré avec les données fictives qui l'accompagnaient (3 candidats codés en dur, jamais réels) — remplacé par un état honnête "Bientôt disponible".
- Bouton "Générer avec IA" (création d'offre) : retiré, remplacé par un badge désactivé explicite (reste soumis au chiffrage Free-First IA, section 17).
- `BottomNav` ajoutée sur `/recruiter/ats` et `/recruiter/jobs/[id]` (absente auparavant — navigation cassée sur ces deux écrans).
- Nouvelle page `/recruiter/jobs` créée : l'onglet "Offres" du Bottom Nav Recruiter pointait vers cette route qui n'existait pas (404 systématique). Nécessaire pour que l'ajout du `BottomNav` ci-dessus n'expose pas ce lien mort partout.
- Nouvelle page `/notifications` créée et cloche de `PageHeader` reliée (présente sur toutes les pages, n'avait jusqu'ici aucune action nulle part).
- Service worker PWA effectivement enregistré : `app/pwa-init.ts` existait mais n'était importé nulle part (`registerJoblyServiceWorker()` n'était donc jamais appelé). Remplacé par `components/PwaInit.tsx`, monté dans `app/layout.tsx`. `scripts/check-pwa.mjs` corrigé au passage (préfixe `apps/web/` incorrect qui ne correspondait à aucune structure réelle du repo).

**Ce qui N'A PAS été traité aujourd'hui (P1/P2 — cf. audit)** — ne pas déclarer résolu :
- `/recruiter/candidatures` reste un stub figé (n'affiche jamais les vraies candidatures).
- `/recruiter/onboarding` reste orphelin (codé mais non relié à aucun parcours).
- `/partner/payment` et `/partner/profile` restent des stubs ("à venir").
- Détail d'une offre côté Talent (`/jobs/[id]`), fiche "Voir profil talent" côté Recruiter, "Mes filleuls" et "Retrait" côté Partner : toujours absents du code (fonctionnalités du cahier des charges, développement réel nécessaire).
- Match global, Opportunités recommandées, Mon CV IA (Dashboard Talent) : toujours absents malgré la spec détaillée en section 12.4.

**Aucun de ces correctifs n'a été testé sur téléphone réel ni déployé.** Conformément au principe §18, "codé" n'est pas "validé".

### Décision de priorité — 12/09/2026 (soir)

**Le fondateur a tranché : avant les abonnements/paiement, on construit d'abord une version simple du moteur qui propose des emplois aux candidats (Matching + Applications basique).**

Raison : sans ce moteur, il n'y a pas encore de "plat principal" à faire payer — Recruiter et Partner sont des briques annexes qui n'ont de sens qu'autour d'un service central qui fonctionne pour le candidat.

Voir section 12 pour le nouvel ordre de construction.

### Mise à jour technique — 12/09/2026 (15:30 UTC)

**RECRUITER — Pages redessinées et enrichies ✅**
- 5 pages entièrement redessinées calquées sur les visuels fournis
- Onboarding recruiter avec scoring progressif (CRÉÉE)
- Dashboard principal avec ATS et candidats recommandés (AMÉLIORÉE)
- Page création d'offre avec prévisualisation (AMÉLIORÉE)
- Page candidatures avec gestion détaillée (AMÉLIORÉE)
- Composant ScoreRing amélioré avec 3 tailles et gradients adaptatifs
- Voir `RECRUITER-UPDATES-12-09-2026.md` pour détails complets

**État:** 🔧 CODÉ → 🟡 EN VALIDATION E2E

### Mise à jour technique — 12/09/2026 (16:00 UTC)

**ATS — Intégration Kanban avec Drag-Drop ✅**
- Composant `RecruiterATS` avec drag-drop HTML5 natif (CRÉÉE)
- 4 colonnes : À faire | En cours | Interview | Recruté
- Sauvegarde automatique des statuts en Supabase
- Statistiques temps réel par colonne
- Page ATS dédiée `/recruiter/ats` avec filtrage par offre (CRÉÉE)
- Avatars candidates + détails candidat en cartes
- Affichage dates d'entretien et preuves jointes
- Intégration dans dashboard recruiter principal
- Voir `ATS-DOCUMENTATION.md` pour détails complets

**État:** 🔧 CODÉ + DÉPLOYÉ → 🟡 EN VALIDATION E2E

### Validation actuelle déclarée par le fondateur

- **Google/Gmail Auth : ✅ VALIDÉ**
- **Vercel : ✅ OK**
- **Dashboards des différents écosystèmes : ✅ présents et journeys correspondants validés côté produit**
- **WhatsApp Auth : ⏸️ REPORTÉ** — coût trop élevé / API non attachée
- **Phone Auth : ⏸️ REPORTÉ** — déjà configuré mais coût trop élevé
- **Abonnements : 🔴 À INTÉGRER**
- **iClan Payment API : 🔴 NON ATTACHÉE**
- **Career Brain : 🟡 construit ; validation E2E téléphone à poursuivre**
- **Recruiter : 🟡 construit ; parcours fonctionnel détaillé à valider**
- **Partner : 🟡 construit ; parcours fonctionnel détaillé à valider**

---

# 1. RÈGLE DE VÉRITÉ

### Statuts

- 🔴 **NON COMMENCÉ** — aucune implémentation significative.
- 🟡 **SPÉCIFIÉ / CONÇU** — défini dans la documentation, pas nécessairement codé.
- 🔧 **CODÉ** — présent dans le code mais pas encore validé.
- 🧪 **EN VALIDATION** — test réel en cours.
- ✅ **VALIDÉ** — parcours testé et accepté.
- 🚀 **DÉPLOYÉ** — présent sur l'environnement de production.
- ⏸️ **REPORTÉ** — volontairement gelé.
- ⚠️ **BLOQUÉ** — dépendance empêchant la progression.

**Une fonctionnalité peut avoir plusieurs dimensions.**
Exemple : `CODÉ + DÉPLOYÉ + NON VALIDÉ`.

---

# 2. ÉTAT DU PRODUIT ACTUEL

| Domaine | Code | Déploiement | Validation | État |
|---|---|---|---|---|
| Foundation / Next.js / PWA | 🔧 | 🚀 | 🧪 | 🟡 |
| Vercel | 🔧 | 🚀 | ✅ selon validation utilisateur | 🟢 |
| Supabase | 🔧 | 🚀 | 🧪 | 🟡 |
| Google/Gmail Auth | 🔧 | 🚀 | ✅ | 🟢 |
| WhatsApp Auth | 🔧 | — | — | ⏸️ |
| Phone Auth | 🔧 | — | — | ⏸️ |
| Profile Foundation | 🔧 | 🚀 | 🧪 | 🟡 |
| Career Brain | 🔧 | 🚀 | 🧪 | 🟡 |
| Career Score | 🔧 | 🚀 | 🧪 | 🟡 |
| Jobs / Discovery | 🔧 | 🚀 | 🧪 | 🟡 |
| Matching | 🔧 | — | — | 🟡 |
| Applications | 🔧 | — | — | 🟡 |
| Recruiter | 🔧 | 🚀 | 🧪 → ✅ | 🟢 |
| Partner | 🔧 | 🚀 | 🧪 | 🟡 |
| Abonnements | 🟡 | — | — | 🔴 |
| Payment Core | 🟡 | — | — | 🔴 |
| iClan | 🟡 | — | — | 🔴 |
| Interview AI | 🟡 | — | — | 🔴 |
| Learning Intelligence | 🟡 | — | — | 🔴 |
| Career GPS | 🟡 | — | — | 🔴 |
| Career Gap Engine | 🟡 | — | — | 🔴 |
| Opportunity Radar | 🟡 | — | — | 🔴 |
| Career Companion | 🟡 | — | — | 🔴 |
| Jobly Mobility | 🟡 | — | — | 🔴 |
| Location Intelligence | 🟡 | — | — | 🔴 |
| Campus | 🟡 | — | — | 🔴 |
| Communities | 🟡 | — | — | 🔴 |
| Events | 🟡 | — | — | 🔴 |
| Jobly ID / QR | 🟡 | — | — | 🔴 |
| Market Intelligence | 🟡 | — | — | 🔴 |
| Admin / Finance / Moderation | 🟡 | — | — | 🔴 |

---

# 3. CE QUI EST ACTUELLEMENT DANS LE CODE

**Note du 13/09/2026 : cette liste est un journal historique du 12/09/2026, elle était déjà incomplète à l'époque (`/recruiter/ats`, `/recruiter/candidatures`, `/recruiter/onboarding`, `/partner/payment`, `/partner/profile`, `/partner/referral` existaient déjà mais n'y figuraient pas). Elle n'est pas réécrite ici pour préserver l'historique — voir section 22 et `README.md` §24 pour l'inventaire exact et à jour des routes.**

Routes observées dans le ZIP C0.9.8 Recruiter/Partner :

### Core
- `/`
- `/ecosystem`
- `/dashboard`
- `/jobs` — 🔧 RECONSTRUITE le 12/09/2026 : consomme `/api/jobs` (liste réelle, filtres CDI/CDD/ville/télétravail, recherche, % de correspondance) et `/api/applications` (bouton "J'ai postulé", détection des offres déjà postulées). Non déployée/testée sur téléphone réel.
- `/candidatures` — 🔧 CRÉÉE le 12/09/2026 (spec 12.2) : consomme `/api/applications` (liste + compteurs) et `/api/applications/[id]` (ajout de preuve, date d'entretien, déclaration Acceptée/Refusée, respecte la règle de conflit recruteur). Non déployée/testée sur téléphone réel. Ajoutée à la navigation principale (`BottomNav`).
- `/career-brain`
- `/auth/callback`

### Recruiter
- `/recruiter`
- `/recruiter/profile`
- `/recruiter/jobs/[id]`

### Partner
- `/partner`

### Legal
- `/legal/terms`
- `/legal/privacy`

### APIs
- `/api/auth/whatsapp/request`
- `/api/auth/whatsapp/verify`
- `/api/profile`
- `/api/recruiter/profile`
- `/api/recruiter/jobs`
- `/api/recruiter/jobs/[id]`
- `/api/partner/profile`
- `/api/partner/commissions`
- `/api/jobs` — 🔧 CODÉE le 12/09/2026, non déployée/testée (calcul du % de correspondance, spec 12.1)
- `/api/applications` (GET liste + POST "j'ai postulé") — 🔧 CODÉE le 12/09/2026, non déployée/testée
- `/api/applications/[id]` (PATCH côté candidat : preuve, statut final, entretien) — 🔧 CODÉE le 12/09/2026, non déployée/testée
- `/api/recruiter/applications` (GET, marque "Vu" automatiquement à l'ouverture) — 🔧 CODÉE le 12/09/2026, non déployée/testée
- `/api/recruiter/applications/[id]` (PATCH côté recruteur : statut prévaut en cas de conflit) — 🔧 CODÉE le 12/09/2026, non déployée/testée

**Attention : les routes WhatsApp présentes ne signifient pas que le fournisseur WhatsApp est opérationnel.**

---

# 4. DATABASE / SUPABASE

Le ZIP actuel contient notamment :

```text
supabase/
├── PROFILE-FOUNDATION.sql
├── RECRUITER-PARTNER-FOUNDATION.sql
└── PRODUCTION-DEPLOYMENT.sql
```

Tables actuellement observées côté Supabase lors des dernières vérifications :

```text
Commission
Education
Experience
Partner
Profile
RecruiterJob
RecruiterProfile
Skill
User
```

Le Prisma schema contient également des modèles plus larges, notamment :

```text
User
Profile
Experience
Skill
Education
Company
Job
Match
Application
Subscription
Partner
Commission
QRShare
AuditLog
```

### Point de vigilance

Historique de divergence entre :
- Prisma schema ;
- SQL Supabase réellement exécuté ;
- modèle d'authentification Supabase.

**Ne jamais déclarer le schéma parfaitement synchronisé sans vérifier la base réelle.**

### Migration 20260912100000_matching_applications_v1 — 🔧 CODÉE, NON DÉPLOYÉE

Ajoutée le 12/09/2026 pour préparer le Matching V1 (spec 12.1) et le suivi de candidature (spec 12.2) :

- `Profile.targetCities[]`, `Profile.contractPreferences[]`, `Profile.remotePreference` ;
- `Job.remoteMode`, `Job.minExperienceYears` ;
- `Application.proofUrl`, `Application.viewedAt`, `Application.interviewAt`, `Application.statusSource`.

Le mapping des statuts de la spec 12.2 réutilise l'enum `ApplicationStatus` existant sans le modifier : `DISCOVERED`→Brouillon, `SUBMITTED`→En attente, `ACKNOWLEDGED`→Vu, `INTERVIEW`→Entretien, `OFFER`/`REJECTED`→Acceptée/Refusée.

**Non exécutée sur la base réelle.** À valider avec `npm run db:validate` puis `db:migrate:deploy` avant tout usage en API.

### Migration 20260912110000_recruiterjob_unification — 🔧 CODÉE, NON DÉPLOYÉE

**Point de vigilance découvert et résolu le 12/09/2026 :** `RecruiterJob` (offres publiées par un recruteur JOBLY) existait uniquement en SQL brut, sans modèle Prisma, sans aucun lien avec `Application`. Le code Recruiter le disait lui-même honnêtement (`app/recruiter/page.tsx`) : *"les vues et candidatures par offre ne sont pas encore affichées ici"*.

**Décision du fondateur (12/09/2026) :** les candidatures portent sur les 2 sources (`Job` Discovery ET `RecruiterJob`), l'écran Offres mélange les deux.

Ajouté par cette migration :
- Modèle Prisma `RecruiterJob` (mappe la table SQL existante) + `remoteMode`/`minExperienceYears` pour un calcul de matching cohérent avec `Job` ;
- `Application.jobId` devient optionnel, ajout de `Application.recruiterJobId` ;
- Contrainte : exactement une des deux sources par candidature (jamais les deux, jamais aucune).

**Non exécutée sur la base réelle.**

---

# 5. AUTHENTIFICATION — DÉCISIONS FIGÉES

## Google/Gmail

**Statut : ✅ VALIDÉ**

Le parcours Google OAuth fonctionne sur l'environnement de production selon la validation utilisateur.

## WhatsApp

**Statut : ⏸️ REPORTÉ**

Décision :
- coût jugé trop élevé ;
- API/fournisseur non attaché.

Ne pas réactiver ou remplacer le provider sans nouvelle décision.

## Numéro de téléphone

**Statut : ⏸️ REPORTÉ**

Décision :
- configuration déjà réalisée ;
- coût jugé trop élevé.

Le code/configuration existants doivent être conservés tant qu'aucune décision contraire n'est prise.

## E-mail / mot de passe

Le code historique contient un parcours téléphone/e-mail + mot de passe. La présence du code ne vaut pas validation actuelle. Toute réactivation doit être testée séparément.

---

# 6. CAREER BRAIN

## État

🔧 **CODÉ**
🧪 **VALIDATION E2E À POURSUIVRE**

Fonctions actuellement présentes/construites :
- profil ;
- objectif ;
- expériences ;
- compétences ;
- formations ;
- sauvegarde ;
- Career Score.

### Validation attendue

```text
Google Login
 ↓
Dashboard
 ↓
Career Brain
 ↓
Saisie
 ↓
Sauvegarde
 ↓
Reconnexion
 ↓
Données retrouvées
```

Ne pas déclarer le Career Brain totalement validé tant que le parcours réel n'a pas été testé.

## 6.1 Spécification technique — Onboarding Career Brain (4 étapes, V1)

*Rédigée le 12/09/2026, sur la base d'une maquette de référence issue du pack Journey. Cette maquette montre un onboarding en 3 étapes ; il en faut 4 pour couvrir les besoins du Matching (spec 12.1).*

### Étapes de l'onboarding
1. **Profil** — Nom, Ville (résidence actuelle), Quartier. *(déjà conforme à la maquette de référence)*
2. **Objectifs** *(nouvel onglet, n'existait pas comme étape distincte dans la maquette)* :
   - Métier(s) ciblé(s)
   - Ville(s) souhaitée(s) pour un emploi — **champ distinct de la ville de résidence**, plusieurs villes possibles (pensé pour s'articuler avec Jobly Mobility plus tard)
   - Type de contrat souhaité — **plusieurs choix possibles** (CDI et/ou CDD)
   - Préférence télétravail (oui / non / peu importe)
3. **Compétences** — tags ajoutables/supprimables (ex : Python, Marketing digital, SQL...). *(conforme à la maquette de référence)*
4. **Score** — Career Score, calcul déjà existant, **non modifié par cette spec**.

### Expériences (années d'expérience pour le Matching)
Le champ "années d'expérience" requis par le Matching (spec 12.1) n'est **pas** ressaisi à la main : il est calculé automatiquement à partir des expériences déjà saisies dans le Career Brain (poste, entreprise, dates — fonction déjà existante d'après le code actuel).

**Règle de calcul simple pour la V1 :** années d'expérience = (date d'aujourd'hui − date de début de la première expérience professionnelle renseignée), arrondi à l'année inférieure. Pas de gestion fine des périodes de chevauchement ou d'interruption en V1 — à affiner plus tard si nécessaire.

### Point HORS PÉRIMÈTRE — CV avec extraction automatique (Gemini IA)
La maquette de référence montre un bloc "Déposez votre CV ici — Extraction automatique via Gemini IA". **Cette fonctionnalité n'est pas incluse dans cette spec.** Décision du 12/09/2026 : le coût réel de l'extraction Gemini par utilisateur doit être chiffré avant toute décision de la construire (voir section 17, action ajoutée). Tant que ce chiffrage n'est pas fait, l'écran Career Brain V1 ne doit pas inclure ce bloc.

### Critère de validation (Definition of Done)
Un candidat de test doit pouvoir : compléter les 4 étapes → se déconnecter → se reconnecter → retrouver toutes ses données, y compris ses années d'expérience recalculées automatiquement. Testé sur téléphone réel.

---

# 7. RECRUITER

## État

🔧 **CODÉ**
🚀 **PRÉSENT SUR VERCEL**
🧪 **VALIDATION E2E À POURSUIVRE**

Construit :
- profil Recruiter ;
- fiche entreprise ;
- création d'offre ;
- publication d'offre ;
- liste/détail des offres ;
- API Recruiter ;
- fondation Supabase Recruiter.

### Parcours de validation

```text
/ecosystem
 ↓
bulle Recruiter
 ↓
dashboard Recruiter
 ↓
fiche entreprise
 ↓
publier une offre
 ↓
retrouver l'offre dans la liste
 ↓
ouvrir la fiche
```

La construction Recruiter est une **déviation consciente et validée** de l'ancien ordre de travail.

Ne pas supprimer cette fonctionnalité sous prétexte que l'ancien `Statut.md` demandait de ne pas encore y toucher.

---

# 8. PARTNER

## État

🔧 **CODÉ**
🚀 **PRÉSENT SUR VERCEL**
🧪 **VALIDATION E2E À POURSUIVRE**

Construit :
- dashboard Partner ;
- code de parrainage ;
- commissions/fondation ;
- moyen de paiement/payout ;
- API Partner ;
- tables Supabase Partner/Commission.

### Parcours de validation

```text
/ecosystem
 ↓
bulle Partner
 ↓
dashboard Partner
 ↓
vérifier code de parrainage
 ↓
copier le lien
 ↓
enregistrer un moyen de paiement
```

---

# 9. ABONNEMENTS

## État

🔴 **À INTÉGRER**

La page / le parcours d'abonnement n'est pas encore intégré au produit actuel.

### Conception cible

```text
Plans
 ↓
Choix du plan
 ↓
Subscription
 ↓
Payment
 ↓
Confirmation
 ↓
Entitlements
 ↓
Activation Premium
```

Hypothèse tarifaire historique :
- 1 000 FCFA/mois ;
- 3 000 FCFA/an.

À conserver comme hypothèse jusqu'à revalidation économique.

---

# 10. PAYMENT CORE / iCLAN

## État

🔴 **NON INTÉGRÉ**

La documentation prévoit un Payment Core abstrait.

iClan/Eduklan est la frontière fournisseur retenue, mais **l'intégration live n'est pas encore considérée comme production**.

### Règles

```text
CREATED
 ↓
PENDING
 ↓SUCCESSFUL / FAILED ↓
REFUNDED
```

Obligatoire :
- external_id ;
- idempotence ;
- confirmation serveur ;
- webhook sécurisé ;
- journalisation ;
- réconciliation ;
- séparation UAT / production.

Ne jamais simuler une réussite de paiement en production comme si elle provenait d'iClan.

---

# 11. VISION 20/20 — BACKLOG STRATÉGIQUE

Les fonctionnalités suivantes sont désormais **validées comme direction produit**, mais ne doivent pas être présentées comme déjà construites.

## Career Intelligence

🔴/🟡 :
- Career Twin ;
- Career GPS ;
- Career Gap Engine ;
- Career Readiness ;
- Seniority Readiness ;
- Decision Engine ;
- Next Best Action.

## Opportunity Intelligence

- Opportunity Score ;
- Opportunity Radar ;
- Application Intelligence ;
- Career Feedback Loop.

## Career Performance

- Interview AI ;
- Interview Memory ;
- Learning Intelligence ;
- Portfolio AI ;
- Career Companion.

## Mobility

- Mobility Intelligence ;
- Location Intelligence ;
- Mobility Fit ;
- Destination Match ;
- Mobility Planner ;
- logement ;
- transport ;
- installation ;
- settlement.

## Ecosystem

- Recruiter Intelligence ;
- Recruit + Move ;
- Partner / Career Ambassador ;
- Campus ;
- Communities ;
- Events ;
- Jobly ID / QR.

## Market Intelligence

- Skills Demand Radar ;
- Salary Intelligence ;
- Talent Intelligence ;
- Employer Intelligence ;
- scénarios de carrière/marché.

---

# 12. PROCHAINE LOGIQUE DE CONSTRUCTION

**Mise à jour du 12/09/2026 (soir) : réordonnancement décidé par le fondateur.**
Avant toute brique économique (abonnements/paiement), on construit et on valide une **boucle de valeur minimale pour le candidat** : proposer des emplois pertinents et permettre d'y postuler. Tant que cette boucle n'existe pas, il n'y a rien de concret à faire payer, et Recruiter/Partner restent des briques annexes sans centre.

### Priorité immédiate

## P0 — Stabiliser et fermer les fondations déjà construites

1. Vérifier build local :
```bash
npm install
npm run typecheck
npm run build
```

2. Tester sur téléphone réel :
- Google Auth ;
- Career Brain ;
- Recruiter ;
- Partner.

3. Corriger uniquement les erreurs observées.

## P1 — Boucle de valeur minimale : Matching + Applications (simple, pas d'IA générative)

*Nouvelle priorité — anciennement P3, remontée par décision du 12/09/2026.*

4. **Matching simple, par règles** : associer une offre au profil selon des critères explicites (métier ciblé, localisation, niveau d'expérience) — pas de score IA sophistiqué à ce stade, juste "cette offre correspond à ce que tu cherches".
5. **Liste des offres proposées** : un écran qui affiche ces offres au candidat, triées par pertinence simple.
6. **Applications** : un candidat peut marquer "j'ai postulé" / suivre le statut d'une candidature (même sans automatisation).
7. **Test réel** : un candidat de test doit pouvoir se connecter, voir des offres pertinentes, et suivre au moins une candidature de bout en bout.

**Ne pas** ajouter d'IA générative, de scoring sophistiqué, ou d'Opportunity Score à ce stade — la version simple doit d'abord prouver que la boucle a de la valeur.

## PISTE PARALLÈLE — 3 fonctionnalités IA gratuites (décision du 12/09/2026, soir)

**Décision du fondateur :** construire Career AI (assistant conversationnel), Mon CV optimisé par IA, et Formations gratuites recommandées **en parallèle du P1**, pas après. **Gratuites pour tous les utilisateurs pour l'instant** (Abonnements/Premium pas encore prêt — voir P2).

**Point de vigilance assumé :** sans verrouillage Premium, ces fonctions sont accessibles à 100% des utilisateurs, pas seulement des payants — c'est le scénario de coût le plus élevé possible, pas le plus prudent. Décision prise en connaissance de cause.

**Règle non négociable, aucune exception :** pour chacune des 3 fonctions, le chiffrage du coût réel par utilisateur (règle Free-First IA, section 17) doit être fait **avant** d'écrire la moindre ligne de code IA. Le chiffrage Gemini CV est déjà en attente (section 17) ; il en faut un pour Career AI et un pour Formations.

- **Career AI** : assistant conversationnel, spec technique à rédiger.
- **Mon CV optimisé par IA** : dépend du chiffrage Gemini déjà en attente (section 17).
- **Formations gratuites recommandées** : nécessite en plus un catalogue réel de formations à sourcer (pas seulement du code) — voir section 12.4.

Tant qu'une des 3 fonctions n'est pas chiffrée + codée + testée, elle reste **non cliquable** sur le dashboard réel (voir section 12.4) — jamais un bouton qui mène nulle part.

## 12.1 Spécification technique — Écran "Offres" (Matching V1 simple)

*Rédigée le 12/09/2026, sur la base d'une maquette de référence issue du pack Journey. Cette maquette est une inspiration visuelle — les chiffres qu'elle affiche (ex : "12 543 offres", "95% match") sont illustratifs, pas des valeurs réelles à reproduire.*

### Objectif
Montrer au candidat une liste d'offres réelles (issues de la brique Discovery déjà ingérée), triées par pertinence, avec un score de correspondance simple, explicable et honnête — pas une prédiction IA.

### Données nécessaires côté candidat (Career Brain)
- Métier(s) ciblé(s)
- Ville souhaitée
- Type de contrat souhaité (CDI / CDD)
- Préférence télétravail (oui / non / peu importe)
- Années d'expérience du candidat

### Données nécessaires côté offre (Jobs / Discovery)
- Intitulé du poste
- Ville
- Type de contrat
- Modalité télétravail (oui / non / partiel)
- Expérience minimale requise (en années)
- Entreprise (nom, logo ou initiale)

### Règle de calcul du % de correspondance (5 critères, pondération égale)
1. **Métier** : correspond si l'intitulé du poste contient ou correspond au métier ciblé → 1 point ou 0.
2. **Ville** : correspond si la ville de l'offre = ville souhaitée → 1 point ou 0.
3. **Contrat** : correspond si le type de contrat de l'offre = celui souhaité → 1 point ou 0.
4. **Télétravail** : 1 point si l'offre correspond exactement à la préférence ; 0,5 point si l'offre propose "partiel" et que le candidat veut du télétravail ; 0 sinon.
5. **Expérience** : correspond si les années d'expérience du candidat ≥ minimum requis par l'offre → 1 point ou 0 (avoir plus d'expérience que le minimum ne pénalise jamais).

**% de correspondance = (somme des points / 5) × 100**, arrondi à l'entier le plus proche.

*Exemple : métier ✅ (1) + ville ✅ (1) + contrat ✅ (1) + télétravail partiel (0,5) + expérience ✅ (1) = 4,5/5 = 90%.*

### Filtres affichés (en-tête de l'écran)
- Type de contrat (CDI / CDD)
- Ville
- Télétravail

*(Les mêmes trois filtres que la maquette de référence ; pas de filtre supplémentaire en V1.)*

### Contenu de chaque carte d'offre
- Initiale ou logo de l'entreprise
- Nom de l'entreprise
- Intitulé du poste
- Ville
- Type de contrat + modalité télétravail
- Badge de % de correspondance (calculé comme ci-dessus)
- Flèche vers le détail de l'offre

### Compteur en haut de liste
Afficher le **nombre réel** d'offres actuellement disponibles dans la base (issu de Discovery) — jamais un nombre inventé ou approximatif.

### Tri de la liste
Par % de correspondance décroissant.

### Explicitement HORS PÉRIMÈTRE de cette version
- Pas de scoring IA générative ou de pondération variable selon l'importance des critères.
- Pas d'Opportunity Score avancé (réservé à la Phase 4 / P4 d'Opportunity Intelligence).
- Pas de pagination infinie ni de recommandations personnalisées au-delà des 5 critères ci-dessus.
- Pas de bouton "Postuler automatiquement" — seulement l'accès au détail de l'offre (le suivi de candidature "j'ai postulé" est une brique séparée, voir P1, point 6).

### Critère de validation (Definition of Done)
Un candidat de test, avec un profil Career Brain rempli, doit pouvoir : ouvrir l'écran Offres → voir des offres réelles avec un % cohérent avec son profil → filtrer par contrat/ville/télétravail → ouvrir le détail d'une offre. Testé sur téléphone réel, pas seulement en local.

---

## 12.2 Spécification technique — Écran "Candidatures" (Suivi V1 simple)

*Rédigée le 12/09/2026, sur la base d'une maquette de référence issue du pack Journey.*

### Objectif
Permettre au candidat de suivre l'état de ses candidatures, avec des statuts fiables — mis à jour manuellement par le candidat ET par le recruteur (déjà présent dans l'espace Recruiter existant), sans automatisation IA.

### Statuts, dans l'ordre du parcours
1. 🟠 **En attente** — dès que le candidat a joint une preuve de candidature (voir ci-dessous). Le recruteur peut aussi confirmer la réception depuis son espace Recruiter.
2. 🔵 **Vu** — automatique, dès qu'un recruteur ouvre la candidature dans son espace Recruiter existant (aucune nouvelle brique à construire, juste enregistrer l'horodatage de première ouverture).
3. 🟣 **Entretien** — une date est renseignée manuellement, par le candidat ou par le recruteur.
4. ✅ **Acceptée** / ❌ **Refusée** — statut final. Le candidat peut le déclarer lui-même, **mais si le recruteur renseigne un résultat depuis son espace, c'est cette valeur qui prévaut** en cas de différence.

### Preuve de candidature (point 1)
- Quand le candidat clique "j'ai postulé" (depuis l'écran Offres), l'app demande une preuve : capture d'écran ou photo de la confirmation (e-mail, message).
- Tant qu'aucune preuve n'est jointe : statut **Brouillon**, non compté dans les statistiques.
- Dès qu'une preuve est jointe : statut **En attente**, avec tag "Preuve vérifiée" + date/heure.
- "Vérifiée" signifie ici : un fichier a bien été joint par le candidat — **pas** une vérification automatique du contenu par IA. Pas d'analyse d'image en V1.

### Compteurs en haut de l'écran
- **Envoyées** : nombre de candidatures au statut En attente ou au-delà (pas les Brouillons).
- **Vues** : nombre de candidatures au statut Vu ou au-delà.
- **Entretien** : nombre de candidatures au statut Entretien.
- Tous calculés automatiquement à partir des statuts réels — jamais un chiffre saisi à la main.

### Contenu de chaque carte de candidature
- Logo/initiale entreprise, nom entreprise
- Intitulé du poste
- Ville, type de contrat, modalité télétravail
- Badge de statut (couleur selon la liste ci-dessus)
- Ligne de détail contextuelle : "Preuve vérifiée · [date]" / "Consultée le [date]" / "Entretien prévu · [date]"
- Flèche vers le détail de la candidature

### Tri
Par défaut : les candidatures les plus récemment mises à jour en premier. Un bouton "Trier" permet de changer l'ordre (par date de candidature, par statut).

### Explicitement HORS PÉRIMÈTRE de cette version
- Pas de vérification automatique du contenu de la preuve (OCR, IA de lecture d'image).
- Pas de notification automatique au recruteur ni de relance automatisée.
- Pas d'estimation de délai de réponse ni de prédiction IA sur les chances de succès.

### Règle de conflit candidat/recruteur
Si le candidat déclare un statut final (Acceptée/Refusée) et que le recruteur déclare un statut différent depuis son espace, **le statut du recruteur remplace celui du candidat**, avec une mention visible de la source ("Confirmé par l'entreprise").

### Critère de validation (Definition of Done)
Un candidat de test doit pouvoir : postuler depuis l'écran Offres → joindre une preuve → voir le statut passer à "En attente" → qu'un compte recruteur de test ouvre cette candidature dans son espace existant → voir le statut du candidat passer automatiquement à "Vu". Testé sur téléphone réel pour le candidat, testé sur l'espace Recruiter existant pour la partie recruteur.

---

## 12.4 Spécification technique — Dashboard / Accueil (V1)

*Rédigée le 12/09/2026, sur la base d'une maquette de référence issue du pack Journey.*

### Éléments réutilisant des specs déjà écrites (pas de nouvelle logique)
- **En-tête** : "Bonjour [Prénom]" (donnée du profil Career Brain), tagline produit fixe.
- **Barre de recherche** : tape un poste → renvoie vers l'écran Offres (12.1) avec la recherche pré-remplie.
- **Raccourci "Offres"** : affiche le nombre réel d'offres disponibles (jamais un chiffre inventé comme "+12 500").
- **Raccourci "Mes candidatures"** : affiche le nombre réel de candidatures du candidat (calculé comme en 12.2).
- **"Match global" (ex : 92%)** : moyenne du % de correspondance (formule 12.1) des 3 meilleures offres du candidat. Pas un nouveau calcul — juste une moyenne de ce qu'on calcule déjà.
- **"Opportunités recommandées"** : les 3 offres au % de correspondance le plus élevé (même logique que l'écran Offres, 12.1), affichées ici en aperçu avec un lien "Voir tout" vers l'écran Offres complet.

### Éléments nouveaux — les 3 fonctions IA (piste parallèle, voir section 12 ci-dessus)
- **Raccourci "Career AI"** : assistant conversationnel. Spec technique détaillée à rédiger séparément. Reste non cliquable tant que non codé/testé.
- **Raccourci "Mon CV"** : optimisation de CV par IA. Dépend du chiffrage Gemini (section 17). Reste non cliquable tant que non chiffré/codé/testé.
- **Bandeau "Boostez vos compétences" (formations gratuites)** : nécessite un chiffrage IA ET un catalogue réel de formations (contenu à sourcer, pas seulement du code — à clarifier séparément : formations internes ou liens vers des plateformes externes gratuites). Reste masqué tant que le contenu et le chiffrage ne sont pas prêts.

### État transitoire (tant que les 3 fonctions IA ne sont pas prêtes)
Les 3 blocs restent visibles sur le dashboard (décision du fondateur, section 12) mais affichent un badge "Bientôt disponible" et ne sont pas cliquables, pour ne jamais exposer un lien mort à un candidat réel.

### Critère de validation (Definition of Done)
Un candidat de test doit voir, après connexion : son prénom réel, un nombre réel d'offres et de candidatures, un % de match global cohérent avec ses 3 meilleures offres, et les 3 blocs IA soit fonctionnels soit clairement marqués "Bientôt disponible" — jamais un lien cassé. Testé sur téléphone réel.

---

### P2 — Finaliser les fondations économiques

*Anciennement P1 — repoussée après P1 par décision du 12/09/2026.*

8. Concevoir/intégrer page Abonnements.
9. Définir Payment Core.
10. Préparer le contrat iClan sans prétendre à une intégration live avant disponibilité des éléments fournisseur.
11. Définir les Entitlements Premium.

### P3 — Transformer Career Brain en Career OS minimal

*Anciennement P2.*

12. Career Goals.
13. Career Gap.
14. Career Roadmap / GPS.
15. Readiness.
16. Next Best Action.

### P4 — Opportunity Intelligence avancée

*Anciennement P3, partie avancée — le socle simple de Matching/Applications est maintenant en P1.*

17. Matching explicable (score détaillé).
18. Opportunity Score.
19. Feedback Loop.

### P5 — AI Career Agent

20. Interview AI.
21. Learning Intelligence.
22. Application Copilot.
23. Career Companion.

### P6 — Mobility

24. Location Intelligence.
25. Mobility Fit.
26. Mobility Planner.
27. Jobly Mobility.

---

# 13. CE QUI NE DOIT PAS ÊTRE FAIT MAINTENANT SANS NOUVEL ARBITRAGE

- développer Abonnements ou Payment Core avant que Matching + Applications (version simple) soit testé de bout en bout par un candidat réel (décision du 12/09/2026) ;
- coder la moindre ligne d'IA pour Career AI, Mon CV, ou Formations gratuites avant d'avoir chiffré le coût réel par utilisateur de chacune (décision du 12/09/2026, soir — voir section 12 et section 17) ;
- rendre cliquable un des 3 blocs IA du dashboard tant qu'il n'est pas codé et testé (voir 12.4) ;
- remplacer Google Auth ;
- réactiver WhatsApp ;
- imposer le SMS payant ;
- brancher un fournisseur de paiement fictif ;
- déclarer iClan production sans test ;
- créer un second modèle de données concurrent ;
- refaire Recruiter ou Partner ;
- supprimer le Career Brain actuel ;
- modifier la charte simplement pour ajouter une fonctionnalité ;
- créer des écrans « IA » sans moteur métier ;
- acheter une API IA payante sans analyse de coût.

---

# 14. DESIGN — DÉCISIONS ACTUELLES

Palette :

```text
Blue       #2563EB
Yellow     #FBBF24
Green      #10B981
Purple     #8B5CF6
Orange     #F97316
Navy       #16254A
White      #FFFFFF
```

Principes :
- mobile-first ;
- PWA ;
- plein écran ;
- haute lisibilité ;
- cartes arrondies ;
- beaucoup d'espace ;
- gradients sobres ;
- gradients surtout marque/IA/héro ;
- animations non bloquantes ;
- Jakarta Sans ou équivalent géométrique.

**Le design actuel ne doit pas être sacrifié à la logique backend.**

---

# 15. PRINCIPES PRODUIT FIGÉS

1. JOBLY n'est pas un job board.
2. Le Career Brain/Career Twin est le centre du Career OS.
3. JOBLY doit parfois dire « ne postule pas ».
4. Les recommandations doivent conduire à des actions.
5. L'IA ne doit jamais inventer les faits professionnels.
6. Les scores importants doivent être explicables.
7. Free-first.
8. Mobile-first.
9. La mobilité est une composante de carrière, pas un simple service de déménagement.
10. Recruiter, Partner et Talent appartiennent au même écosystème.
11. Les interactions doivent alimenter le Career OS lorsque cela est pertinent et autorisé.
12. Une fonctionnalité codée n'est pas une fonctionnalité validée.

---

# 16. RÈGLE DE CONCEPTION DES NOUVEAUX ÉCRANS

Avant de coder un nouvel écran, répondre dans cet ordre :

```text
1. Quel problème résout-il ?
2. Quel acteur l'utilise ?
3. Quel moteur JOBLY l'alimente ?
4. Quelles données utilise-t-il ?
5. Quelle décision/action permet-il ?
6. Quelle donnée/observation renvoie-t-il au Career OS ?
7. Quelles dépendances possède-t-il ?
8. Comment sera-t-il testé ?
```

Si ces réponses ne sont pas claires, **ne pas coder l'écran.**

---

# 17. RÈGLE FREE-FIRST IA

Toute nouvelle fonction IA doit commencer par :

```text
RÈGLES / SCORING DÉTERMINISTE
        ↓
OPEN SOURCE / GRATUIT
        ↓
QUOTAS GRATUITS
        ↓
FALLBACK
        ↓
API PAYANTE SI NÉCESSAIRE
```

Avant une API payante :
- estimer le coût/user ;
- comparer au prix Premium ;
- prévoir un fallback ;
- documenter la limite.

### Action en attente — 12/09/2026

**Chiffrer le coût réel de l'extraction de CV via Gemini IA (coût par upload, coût par utilisateur actif) avant de décider si ce bloc rejoint l'onboarding Career Brain (voir section 6.1).** Tant que ce chiffrage n'est pas fait, ne pas coder cette fonctionnalité.

---

# 18. CRITÈRE DE « TERMINÉ »

Une brique n'est pas terminée parce que :
- le fichier existe ;
- la route répond ;
- le build passe ;
- l'écran paraît correct.

Elle est terminée lorsqu'on dispose de :

```text
CODE
+
BUILD
+
ENVIRONMENT
+
PARCOURS RÉEL
+
TEST
+
VALIDATION
```

---

# 19. INSTRUCTION DE REPRISE

Toute IA qui reprend JOBLY doit :

1. lire `README.md` ;
2. lire ce `Statut.md` ;
3. inspecter le code actuel ;
4. rechercher les décisions historiques pertinentes ;
5. identifier les dépendances ;
6. ne pas repartir de zéro ;
7. ne pas créer une stratégie concurrente ;
8. modifier uniquement ce qui est nécessaire ;
9. tester ;
10. mettre à jour ce fichier avec le résultat réel.

### Prompt court de reprise

> **Tu reprends JOBLY 20/20. Lis README.md et Statut.md intégralement avant toute action. JOBLY est un Career Operating System, pas un simple Job Board. Le Career Brain/Career Twin est le centre. Respecte toutes les décisions validées. Ne confonds jamais codé, déployé et validé. Inspecte le code avant de modifier. Ne recommence rien qui existe déjà. Google/Gmail est validé ; WhatsApp et téléphone sont reportés. Recruiter et Partner sont construits. Abonnements et Payment/iClan restent à intégrer. Travaille selon les dépendances du Career OS et mets à jour Statut.md après chaque évolution significative.**

---

# 20. JOURNAL DE CONTINUITÉ — 12/09/2026

### Décisions majeures consolidées

- Vision JOBLY élevée au niveau **Career Operating System**.
- Career Brain renforcé conceptuellement en **Career Twin**.
- Career GPS / Career Gap / Readiness adoptés comme moteurs structurants.
- Interview AI et Learning Intelligence intégrés à la trajectoire.
- Opportunity Radar et Application Feedback Loop adoptés.
- Jobly Mobility considéré comme un moteur de carrière complet.
- Location Intelligence considérée comme couche transversale.
- Recruiter évolue vers Recruiter Intelligence / Recruit + Move.
- Partner évolue vers Career Network / Career Ambassador.
- Abonnements reconnus comme écran/brique encore manquant.
- Payment Core doit rester abstrait vis-à-vis d'iClan.
- Stratégie **free-first** confirmée.
- Méthode de conception : **moteur → données → action → écran**, et non écran isolé.

### Décision complémentaire — 12/09/2026 (soir)

**Réordonnancement de la construction : Matching + Applications (version simple) passe avant Abonnements/Payment Core.**
Raison donnée par le fondateur : construire la boucle de valeur pour le candidat avant de construire la capacité à le faire payer. Recruiter et Partner restent en l'état (déjà codés), mais aucune nouvelle brique économique ne démarre avant que cette boucle simple soit testée par un candidat réel. Voir section 12.

### Décision complémentaire — 12/09/2026 (reprise Dashboard, écran 10)

**Career AI, Mon CV et Formations gratuites recommandées deviennent des fonctionnalités Premium** (et non gratuites pour tous comme décidé plus tôt le 12/09 — voir section 12, contredit et remplace ce point précis). Elles sont codées maintenant, verrouillées (badge Premium 🔒, clic → écran Abonnements même en placeholder), sans logique IA réelle branchée tant que le chiffrage (section 17) n'est pas fait. Implication : un écran Abonnements minimal doit exister pour que le clic sur le cadenas ne mène pas à un lien mort.

**Moteur de Matching (P1) construit en même temps que l'écran Dashboard**, plutôt qu'avant. Migration DB `20260912100000_matching_applications_v1` codée (voir section 4) pour supporter le calcul du % de correspondance (12.1) et le suivi de candidature (12.2) — non encore déployée sur la base réelle.
**Règle de gouvernance ajoutée :** à chaque codage ou information pertinente, mettre à jour ce `Statut.md` et le `README.md` dans la foulée — pas seulement en fin de session.
**`/api/jobs` codée** (12/09/2026) : GET qui calcule le % de correspondance (5 critères pondération égale, spec 12.1) à partir du profil réel et retourne le nombre réel d'offres actives (`totalActive`, jamais filtré). Non déployée, non testée sur téléphone réel.

**Divergence RecruiterJob/Job découverte et arbitrée** (12/09/2026) : les candidatures couvrent les 2 sources d'offres (décision du fondateur). Migration `20260912110000_recruiterjob_unification` codée. `/api/jobs` fusionne désormais Discovery + RecruiterJob dans une seule liste triée par % de correspondance.

**`/api/applications` + `/api/applications/[id]` + `/api/recruiter/applications` + `/api/recruiter/applications/[id]` codées** (12/09/2026) selon la spec 12.2 : création "j'ai postulé" (Brouillon sans preuve, En attente avec preuve), statut "Vu" automatique dès qu'un recruteur ouvre la liste de ses candidatures reçues, règle de conflit candidat/recruteur (le recruteur prévaut). Non déployées, non testées sur téléphone réel ni avec un compte recruteur réel.

### Suite — 12/09/2026 (soir, écrans Offres/Candidatures)

**Écrans `/app/jobs` et `/app/candidatures` codés et branchés sur les API réelles** (`/api/jobs`, `/api/applications`, `/api/applications/[id]`), qui étaient codées mais non consommées par aucune interface. `/jobs` affiche désormais la vraie liste (Discovery + RecruiterJob fusionnés), le % de correspondance, des filtres fonctionnels, et un bouton "J'ai postulé". `/candidatures` (nouvel écran, ajouté à `BottomNav`) affiche les compteurs réels (envoyées/vues/entretien) et permet au candidat de joindre une preuve, déclarer une date d'entretien, ou un statut final — en respectant la règle de conflit (le recruteur prévaut).

**Non testé sur téléphone réel, ni avec les migrations `matching_applications_v1` et `recruiterjob_unification` déployées sur la base réelle** — ces migrations restent un préalable bloquant avant tout test de bout en bout (voir section 4). Sans elles, les colonnes utilisées par ces écrans (`targetCities`, `contractPreferences`, `remoteMode`, `proofUrl`, etc.) n'existent pas encore en base.

**Suite immédiate (même session) :** le pendant recruteur a aussi été branché — `/app/recruiter` affiche désormais un compteur de candidatures reçues par offre (avec badge "nouvelle(s)" pour les non vues), et `/app/recruiter/jobs/[id]` affiche la liste des candidatures reçues pour cette offre précise avec les actions recruteur (`/api/recruiter/applications`, `/api/recruiter/applications/[id]`) : fixer une date d'entretien, déclarer Acceptée/Refusée. Le bandeau "honnête par défaut" qui disait ces données absentes a été retiré/mis à jour en conséquence. La boucle candidat ↔ recruteur est donc entièrement câblée côté code.

**Construction des écrans terminée pour cette itération.** Prochaine étape obligatoire avant tout test : déployer les migrations `matching_applications_v1` et `recruiterjob_unification` sur la base Supabase réelle (`npm run db:validate` puis `db:migrate:deploy`). Aucun test en production ne doit avoir lieu avant ce déploiement — décision du fondateur, voir plus haut.

### Décision de gouvernance

**Ne plus développer JOBLY comme une succession d'écrans indépendants.**

Chaque nouvel écran doit appartenir à un moteur du Career OS et participer à la boucle :

```text
COMPRENDRE
 ↓
DIAGNOSTIQUER
 ↓
RECOMMANDER
 ↓
AGIR
 ↓
MESURER
 ↓
APPRENDRE
 ↓
AMÉLIORER LE CAREER TWIN
```

---

# 21. ÉTAT FINAL DE RÉFÉRENCE

```text
JOBLY 20/20

FOUNDATION             🟡
AUTH GOOGLE            ✅
AUTH PHONE             ⏸️
AUTH WHATSAPP          ⏸️
CAREER BRAIN           🧪
RECRUITER              🧪
PARTNER                🧪
SUBSCRIPTIONS          🔴
PAYMENT CORE           🔴
ICLAN                  🔴
MATCHING               🔴
APPLICATIONS           🔴
CAREER GPS             🔴
CAREER GAP             🔴
READINESS              🔴
INTERVIEW AI           🔴
LEARNING INTELLIGENCE  🔴
CAREER COMPANION       🔴
JOBLY MOBILITY         🔴
LOCATION INTELLIGENCE  🔴
CAMPUS                 🔴
COMMUNITIES            🔴
EVENTS                 🔴
JOBLY ID / QR          🔴
MARKET INTELLIGENCE    🔴
```

**Ceci est l'état de continuité de référence au 12/09/2026.** (Voir section 22 pour les corrections de navigation du 13/09/2026, qui s'y superposent sans le remplacer.)

---

# 22. JOURNAL DE CONTINUITÉ — 13/09/2026 — AUDIT 360° NAVIGATION

## Contexte

Demande du fondateur : "Audit 360° de toute l'application JOBLY. Objectif : 0 bouton mort." Audit réalisé par lecture exhaustive du code source (`app/**/page.tsx`, tous les composants partagés), sans exécution du build ni test sur téléphone réel (environnement d'audit sans accès réseau). Rapport complet livré séparément : **`AUDIT-360-JOBLY-13-09-2026.md`** — à conserver, il contient le détail des 27 constats, le tableau croisé fonctionnalité existante/non-existante par écosystème (Talent/Recruiter/Partner), et la priorisation P0/P1/P2.

## Corrections P0 appliquées le 13/09/2026

| # | Correction | Fichier(s) touché(s) |
|---|---|---|
| 1 | Lien "Candidatures" de l'écran Écosystème corrigé (`/jobs` → `/candidatures`, doublonnait avec "Offres") | `app/ecosystem/page.tsx` |
| 2 | Lien "Profil" de l'écran Écosystème corrigé (`/dashboard` → `/career-brain`, `/dashboard` est l'Accueil, pas un profil) | `app/ecosystem/page.tsx` |
| 3 | Bouton "Voir tout →" (candidats recommandés, Dashboard Recruiter) retiré, avec la section de données fictives qui l'accompagnait (3 candidats codés en dur : Amina Diallo, Paul Nkomo, Claire Mbarga — jamais réels, aucune API derrière) | `app/recruiter/page.tsx` |
| 4 | Bouton "✨ Générer avec IA" (création d'offre) retiré, remplacé par un badge désactivé explicite avec info-bulle | `app/recruiter/jobs/[id]/page.tsx` |
| 5 | `BottomNav` ajoutée (absente auparavant — navigation cassée, obligeait à utiliser le bouton retour) | `app/recruiter/ats/page.tsx`, `app/recruiter/jobs/[id]/page.tsx` |
| 6 | Nouvelle page créée : liste des offres recruteur | `app/recruiter/jobs/page.tsx` (nouveau) |
| 7 | Nouvelle page créée + cloche de `PageHeader` reliée | `app/notifications/page.tsx` (nouveau), `components/PageHeader.tsx` |
| 8 | Service worker PWA effectivement enregistré (`app/pwa-init.ts` n'était importé nulle part) | `components/PwaInit.tsx` (nouveau, remplace `app/pwa-init.ts` supprimé), `app/layout.tsx`, `scripts/check-pwa.mjs` (chemins `apps/web/` corrigés) |

### Détail — pourquoi la correction #6 était nécessaire (pas juste "en plus")

L'onglet "Offres" du `BottomNav` Recruiter (`RECRUITER_NAV`, dans `components/BottomNav.tsx`) pointait déjà vers `/recruiter/jobs` avant cet audit — mais cette route n'existait pas (seul `/recruiter/jobs/[id]` existait), donc l'onglet menait à un 404 partout où le `BottomNav` Recruiter était affiché. Ajouter le `BottomNav` sur `/recruiter/ats` et `/recruiter/jobs/[id]` (correction #5) aurait donc **propagé ce lien mort sur deux écrans de plus** sans la création de `app/recruiter/jobs/page.tsx`. La nouvelle page reprend la logique déjà utilisée sur `/recruiter` (chargement de `/api/recruiter/jobs` + `/api/recruiter/applications`) avec un filtre par statut (Toutes/Publiées/Brouillons/Clôturées) et redirige vers `/recruiter/jobs/[id]` au clic sur une offre, et vers `/recruiter/jobs/new` pour en publier une nouvelle.

### Détail — décision produit sur les données fictives (#3)

Le Dashboard Recruiter affichait 3 candidats inventés avec des scores de correspondance inventés (94%, 91%, 87%). Ceci contredit directement le principe déjà écrit dans ce document (section 15, principe 6 : "Les scores importants doivent être explicables") et la pratique déjà appliquée ailleurs dans le code (`totalActive` sur `/jobs`, compteurs sur `/candidatures` — toujours calculés, jamais inventés). Plutôt que de continuer à afficher ces faux candidats en attendant un futur moteur de recommandation (non spécifié à ce jour), la section affiche désormais un état honnête "Bientôt disponible", cohérent avec le traitement déjà réservé aux 3 fonctions IA du Dashboard Talent (section 12.4).

## Ce qui reste ouvert (P1 / P2 — non traité aujourd'hui, ne pas déclarer résolu)

Le rapport d'audit détaille la priorisation complète. Rappel des points **non corrigés** pour éviter toute confusion lors d'une reprise :

- **`/recruiter/candidatures`** : reste un stub figé, affiche toujours "Aucune candidature pour l'instant" quelle que soit la réalité. L'API `/api/recruiter/applications` existe et est déjà utilisée ailleurs (Dashboard, ATS, détail d'offre) — il suffit de brancher cette page dessus.
- **`/recruiter/onboarding`** : reste orphelin, codé (scoring de complétion, upload logo) mais non relié à aucun parcours (aucun lien nulle part dans le code ne pointe vers cette route). Décision à prendre : le relier après l'inscription recruteur, ou le supprimer si `/recruiter/profile` suffit.
- **`/partner/payment`** : reste un stub ("brique Billing à venir"), alors que la sélection Orange Money/MoMo fonctionnelle (logos cliquables, sauvegarde réelle) vit sur `/partner` (Dashboard), pas sur cet onglet dédié.
- **`/partner/profile`** : reste un stub ("à venir"), aucun champ.
- **Fiche "Voir profil talent"** (Recruiter) : toujours absente. Les cartes de candidature dans l'ATS et sur `/recruiter/jobs/[id]` n'affichent même pas le nom du candidat.
- **Détail d'une offre** (`/jobs/[id]`, Talent) : toujours absent. La spec 12.1 prévoyait une flèche vers le détail sur chaque carte d'offre — non implémentée.
- **"Mes filleuls"** et **"Retrait"** (Partner) : toujours absents du code (0 occurrence).
- **Match global, Opportunités recommandées, "Mon CV" IA** (Dashboard Talent) : toujours absents malgré la spec détaillée en section 12.4 — le journal du 12/09 (section 20) affirmait ces éléments "codés maintenant, verrouillés" ; ce n'est **pas exact**, ils sont absents du code actuel. Corriger cette affirmation dans toute synthèse future.
- **Onglet "Career AI"** (Talent) : mène en réalité à Career Brain (formulaire d'édition de profil), pas à un assistant conversationnel. Pas corrigé aujourd'hui (décision de renommage/produit à trancher par le fondateur, pas une simple correction technique).

## Critère de validation

Aucun des correctifs ci-dessus n'a été testé sur téléphone réel ni déployé — conformément au principe §18 de ce document, **codé n'est pas validé**. Avant de déclarer ces corrections "terminées", il faut : `npm install && npm run typecheck && npm run build`, puis un passage manuel sur chaque écran Recruiter (le `BottomNav` a été ajouté sur 2 écrans supplémentaires, à vérifier visuellement) et sur la nouvelle page `/recruiter/jobs`.

# 23. FEATURES VIRALES P1/P2 — 13/09/2026

## 8 fonctionnalités intégrées — MVP Free-first

| Feature | État | Implémentation |
|---|---|---|
| 1. Recruiter Gmail Connect + ATS unifié | 🔧 CODÉ | `lib/gmailService.ts`, `lib/atsService.ts`, `/recruiter/settings`, `/recruiter/candidatures` |
| 2. Multiposting inversé | 🔧 CODÉ | `lib/jobImportService.ts`, import URL dans création d'offre |
| 3. Talent Gmail & Drive Importer | 🔧 CODÉ | `/talent/profile`, `/talent/cvs` |
| 4. Pack multiposting manuel intelligent | 🔧 CODÉ | partage LinkedIn/Facebook/WhatsApp après publication |
| 5. Signature virale + auto-relance | 🔧 CODÉ | signature locale + `lib/cronService.ts` |
| 6. Referral passif par email | 🔧 CODÉ | `detectReferralByEmail()` + bloc Partner |
| 7. Générateur d'offre virale | 🔧 CODÉ | `components/ViralPoster.tsx`, Canvas + QR |
| 8. WhatsApp Apply | ⏸️ V2 / PAYANT | champ Business + toggle désactivé + `fetchFromWhatsApp()` |

### Principes d'implémentation

- MVP simulé mais interfaces de services structurées pour remplacement par APIs réelles.
- Aucune API WhatsApp payante appelée.
- Gmail OAuth est simulé côté navigateur pour le MVP.
- Les emails sortants sont journalisés localement pour le MVP.
- Le scoring ATS est déterministe et sans API payante.
- Les données existantes Supabase ne sont pas remplacées.
- Le design respecte le système blanc / radius 24 / pill / jaune `#FFC72C` / bleu `#2E5C9E` / navy `#0A1931`.
- Les fonctionnalités sont **CODÉES**, pas encore déclarées **VALIDÉES E2E** tant qu'un build et un parcours téléphone réel n'ont pas été exécutés.


# 24. CHECKPOINT DE CONTINUITÉ — 13/09/2026 — P1/P2 VIRAL CORE

## 24.1 ÉTAT FAISANT FOI

Cette section est **plus récente** que les anciennes listes P1/P2 de ce fichier. 
Une IA qui reprend JOBLY doit utiliser cette section comme état courant et ne doit pas
re-développer les éléments déjà indiqués comme CODÉS ci-dessous.

### Fonctionnalités déjà intégrées dans le pack

| # | Fonctionnalité | État courant |
|---|---|---|
| 1 | Recruiter Gmail Connect + Candidatures Unifiées + ATS | 🔧 CODÉ — validation E2E à faire |
| 2 | Multiposting inversé / import d'offre par URL | 🔧 CODÉ — validation E2E à faire |
| 3 | Talent Gmail + Google Drive Importer | 🔧 CODÉ — validation E2E à faire |
| 4 | Pack de partage LinkedIn / Facebook / WhatsApp | 🔧 CODÉ — validation E2E à faire |
| 5 | Signature Jobly + auto-relance simulée | 🔧 CODÉ — validation E2E à faire |
| 6 | Referral passif par email | 🔧 CODÉ — validation E2E à faire |
| 7 | Générateur d'affiche virale + QR | 🔧 CODÉ — validation E2E à faire |
| 8 | WhatsApp Apply | ⏸️ V2 PAYANT — préparation uniquement, aucune API payante |

## 24.2 SERVICES CENTRAUX

Les services suivants existent dans `lib/` et doivent être réutilisés avant de créer
un nouveau service équivalent :

- `lib/gmailService.ts`
- `lib/atsService.ts`
- `lib/viralityService.ts`
- `lib/cronService.ts`
- `lib/jobImportService.ts`

Les interfaces sont conçues en MVP simulé pour pouvoir remplacer progressivement les
mocks par de vraies API sans changer les appels métier principaux.

## 24.3 RÈGLE DE NON-RÉGRESSION

Les blocs précédemment validés par le fondateur restent considérés comme validés et
ne doivent pas être re-audités comme s'ils étaient nouveaux :

- Supabase production
- AUTH V2
- Matching
- Applications
- Notifications
- Recruiter
- Partner
- Google/Gmail Auth
- Vercel

WhatsApp/phone auth restent volontairement reportés.

## 24.4 VALIDATION TECHNIQUE — À FAIRE PAR LA PROCHAINE IA

Le code a été préparé mais **n'est pas déclaré BUILD VALIDÉ**.

Ordre obligatoire :

```bash
npm install
npm run typecheck
npm run build
```

Si `npm install` échoue avec une erreur réseau/DNS vers `registry.npmjs.org`,
ce n'est pas une erreur de code : il faut refaire l'installation dans un
environnement disposant d'un accès npm.

Ensuite seulement :
1. corriger les vraies erreurs TypeScript ;
2. relancer `npm run typecheck` jusqu'à 0 erreur ;
3. lancer `npm run build` jusqu'à succès ;
4. tester chaque feature sur mobile ;
5. passer les lignes correspondantes de 🔧 CODÉ à ✅ VALIDÉ E2E.

## 24.5 CE QUI EST RÉEL VS SIMULÉ

### MVP simulé
- OAuth Gmail côté navigateur
- import Gmail/Drive
- envoi d'email sortant
- détection de referral par email
- cron de relance

### Préparé pour V2 réelle
- Gmail API/OAuth réel
- Google Drive API réelle
- provider d'envoi email réel
- vraie détection referral
- vrai scheduler/cron
- WhatsApp Business API

**Ne jamais présenter un mock comme une intégration API production.**

## 24.6 PROCHAIN CHANTIER

Après validation technique des 8 features :

**P3 = Payment Core + Abonnements réels.**

Le Payment Core doit rester indépendant du prestataire de paiement afin que le
provider puisse être changé sans réécrire la logique métier.

## 24.7 GITHUB

Aucune écriture GitHub n'a été effectuée depuis cette session car aucun accès GitHub
en écriture n'est disponible ici. Une IA disposant de Git doit pousser les fichiers
mis à jour après vérification locale, sans inventer un push déjà effectué.

# 25. CHECKPOINT — JOBLY MOBILITY V2 — 13/09/2026

## Décision produit
Le fondateur a demandé d'intégrer Mobility V2 **avant P3 Payment Core**. Cette décision est prioritaire sur l'ancien ordre de chantier.

## Mobility V2 intégrée
- BottomNavTalent contextuel : Estimateur / Ma Demande / Suivi / Mon Pass.
- BottomNavPartner contextuel selon FINANCE / HOUSING / TRANSPORT.
- Le bottom nav global Jobly n'est pas utilisé dans les layouts Mobility contextuels.
- GPS et calcul Haversine pour les villes camerounaises de référence.
- Estimateur public temps réel via `/api/mobility/estimate`.
- Demande Talent en 4 étapes avec budget, logement, trajet GPS et préparation watermark CNI.
- Contrôle Premium côté serveur pour la création de demande.
- Suivi Mobility avec timeline 6 étapes et distance GPS.
- Pass Mobility avec QR et 3 usages.
- API garantie recruteur, validation partenaire, génération admin du Pass.
- Partner dashboard + espaces dossiers / financements / rapports.
- CRUD logements HOUSING avec coordonnées GPS.
- Export de rapport Mobility CSV/XLSX.
- Kanban Admin Mobility avec drag & drop.
- Création de PartnerExtended avec code unique `PART-TYPE-CITY-XXXX`.
- Pass public `/pass/[code]`.

## Dépendances ajoutées pour la V2
- `lucide-react`
- `leaflet`
- `react-leaflet`
- `sharp`
- `nanoid`
- `@dnd-kit/core`
- `@dnd-kit/sortable`
- `exceljs`
- `@types/leaflet`

## État de validation
🔧 **CODÉ — NON VALIDÉ BUILD/E2E**.
La validation doit être faite avec :
`npm install` → `npm run typecheck` → `npm run build`, puis parcours mobile et tests API.

## Point de vigilance
Le calcul GPS actuel est une estimation géographique Haversine entre centres de villes, pas une distance routière. Une future version peut brancher un routeur libre si nécessaire.

## Prochain chantier après validation Mobility
**P3 Payment Core + Abonnements réels**, avec architecture indépendante du provider.

# 26. SNAPSHOT DE FUSION GLOBALE — 13/09/2026 — 08:44 UTC

## Source de vérité appliquée

Cette livraison fusionne les sources fournies en respectant la hiérarchie de `Statut.md` :
1. décisions du fondateur les plus récentes ;
2. `Statut.md` ;
3. documentation ;
4. checkpoints ;
5. code.

Le ZIP `JOBLY-MOBILITY-V2-FINAL-CODE-13-09-2026.zip` constitue la **base technique principale** de la fusion car il contient les évolutions Mobility V2 et les 8 features virales. Les checkpoints P1/P2 identiques ont été dédupliqués. Les éléments visuels manquants du redesign historique ont été récupérés depuis `jobly-ecosystem-redesign-v2.0.zip` lorsqu'ils étaient encore référencés par le code.

### Résolution des divergences

- `output_redesign/` est conservé comme racine applicative.
- Les versions concurrentes de `Statut.md`, `README.md`, `package.json` et du Prisma schema sont résolues en faveur de la version la plus récente de la base Mobility/Features.
- `app/pwa-init.ts` historique n'est **pas** réintroduit : le code actuel utilise `components/PwaInit.tsx`, conformément à l'audit P0.
- Les assets suivants ont été réintégrés car nécessaires aux références de l'écran d'accueil/authentification :
  - `public/auth-hero-person-cutout.png`
  - `public/auth-hero-person.svg`
  - `public/femme-jobly.png`
  - `public/jobly-home-source-of-truth-reference.png`
  - `assets/ecosystem/bonsplans.jpg`
  - `assets/ecosystem/partner-22.jpg`
  - `assets/ecosystem/recruiter-40.jpg`
  - `assets/ecosystem/talent-20.jpg`

## Inventaire technique de la fusion

- **41 pages/routes** présentes dans `app/**/page.tsx`.
- **25 routes API** présentes dans `app/api/**/route.ts`.
- **4 migrations Prisma** présentes, dont `matching_applications_v1` et `recruiterjob_unification`.
- **4 scripts SQL Supabase** présents, dont `20260913080000_mobility_v2.sql`.
- Les 8 features virales P1/P2 sont présentes et restent **🔧 CODÉES — non validées E2E**.
- Mobility V2 est présente et reste **🔧 CODÉE — non validée BUILD/E2E**.
- Google/Gmail Auth reste **✅ VALIDÉ** selon la validation du fondateur.
- WhatsApp et Phone Auth restent **⏸️ REPORTÉS**.
- Payment Core / Abonnements / iClan restent **🔴 NON INTÉGRÉS**.

## Corrections de lecture par rapport aux sections historiques

La section 22 décrit certains écrans avant les features virales. Dans **cette fusion**, `/recruiter/candidatures` existe bien comme page intégrée et les services viraux sont présents. Cette présence ne vaut toutefois pas validation E2E.

Les mentions historiques « à faire » restent historiques lorsqu'elles précèdent une livraison plus récente. La dernière section du fichier fait foi pour le snapshot de cette fusion.

## Validation technique effectuée dans cet environnement

Tentative de :

```bash
npm install --no-audit --no-fund
```

Résultat : **timeout de l'installation des dépendances**. Aucun résultat de `typecheck` ou `build` ne peut donc être déclaré.

Par conséquent :

```text
npm install  → ⚠️ NON TERMINÉ / TIMEOUT
typecheck    → ⏸️ NON EXÉCUTÉ (dépendances non installées)
build        → ⏸️ NON EXÉCUTÉ
E2E mobile   → ⏸️ NON EXÉCUTÉ
```

**Règle appliquée : ne pas transformer un timeout d'installation en affirmation de bug code, et ne pas déclarer le build validé.**

## État global après fusion

```text
FOUNDATION / PWA       🟡 codé / validation technique à faire
GOOGLE AUTH            ✅ validé fondateur
PHONE AUTH             ⏸️ reporté
WHATSAPP AUTH          ⏸️ reporté
CAREER BRAIN           🧪 à poursuivre E2E
MATCHING               🔧 code présent / état de continuité fondateur
APPLICATIONS           🔧 code présent / état de continuité fondateur
RECRUITER              🔧 code présent / validation E2E à poursuivre
PARTNER                🔧 code présent / validation E2E à poursuivre
VIRAL P1/P2 (8)        🔧 codé / validation E2E à faire
MOBILITY V2            🔧 codé / validation BUILD + E2E à faire
SUBSCRIPTIONS          🔴 à intégrer
PAYMENT CORE           🔴 à intégrer
ICLAN                   🔴 non attaché
```

## Prochaine action obligatoire

**Validation technique de la fusion**, dans cet ordre :

```bash
npm install
npm run typecheck
npm run build
```

Puis E2E mobile ciblé :
1. Talent : Jobs → Candidatures → Career Brain → Mobility ;
2. Recruiter : Dashboard → Offres → Candidatures → ATS → Mobility ;
3. Partner : Dashboard → Profil → Paiement → Parrainage → Mobility ;
4. Admin Mobility ;
5. Pass public.

Une fois cette validation passée, le chantier suivant reste **P3 — Payment Core + Abonnements réels**, sauf nouvelle décision explicite du fondateur.

# 27. P2 — RECONFIGURATION DES OFFRES ET DU PRICING — 13/09/2026 (HISTORIQUE)

Cette section historique est remplacée par la décision verrouillée et l'implémentation P2/P3 de la section 28. Toute référence à l'ancien catalogue Free/Premium/Pro/Elite ne constitue plus la source de vérité.

# 28. P2/P3 — PRICING VALIDÉ + CONSTRUCTION BILLING — 13/09/2026

## Décision du fondateur — prix verrouillés

| Offre | Mensuel | Annuel |
|---|---:|---:|
| Free | 0 FCFA | 0 FCFA |
| Start | 1 800 FCFA | 5 000 FCFA |
| Premium | 3 500 FCFA | 15 500 FCFA |
| Pro | 5 000 FCFA | 25 800 FCFA |

## P2 livré

- Catalogue centralisé `lib/billingCatalog.ts`.
- Page `/abonnement`.
- `GET/POST/DELETE /api/subscription`.
- `GET /api/entitlements`.
- Inventaire après construction : 42 pages, 32 routes API, 5 migrations Prisma.
- Prix recalculés côté serveur ; le montant client n'est jamais source de vérité.
- Quotas IA : Free 5 / Start 30 / Premium 120 / Pro 300 crédits mensuels.
- Stockage : 25 / 100 / 250 / 500 MB.
- Architecture Lean & Scalable : cache, déterminisme avant IA, Push/Email avant SMS.
- Objectif coût variable ≤ 25 % du revenu net.

## P3 livré — Payment Core v1

- `GET/POST /api/payments`.
- `GET /api/payments/:id`.
- `POST /api/payments/:id/reconcile` (ADMIN/FINANCE).
- `POST /api/payments/:id/refund` (ADMIN/FINANCE).
- `POST /api/webhooks/iclan`.
- Machine d'état `CREATED → PENDING → SUCCESSFUL / FAILED → REFUNDED`.
- Idempotence persistée dans `IdempotencyKey`.
- Anti-rejeu persisté dans `PaymentWebhookEvent`.
- HMAC SHA-256 + timestamp pour le webhook iClan.
- Activation Premium uniquement après confirmation serveur vérifiée.
- Interface provider neutre + `MockPaymentProvider` + frontière `IClanProvider`.

## Restent volontairement non validés

- iClan production : non connecté/non testé.
- Google Play / Apple billing : non intégré.
- UAT réel Mobile Money : à faire.
- `npm install`, `typecheck`, `build`, E2E : à exécuter avec dépendances disponibles.


## P3 — Durcissement reconciliation — 13/09/2026
- Reconciliation admin/finance: transitions contrôlées, idempotence de statut, raison obligatoire pour FAILED, externalId conflict guard.
- Synchronisation Subscription selon SUCCESSFUL / FAILED / REFUNDED.
- AuditLog pour chaque rapprochement.
- UAT iClan et validation DB/build toujours à faire avant production.

# 29. P3 — ICLAN/EDUKLAN UAT BRANCHÉ — 13/09/2026

- Contrat UAT Eduklan intégré : token, make_payment, verify_payment.
- Méthodes : MTN MoMo / Orange Money.
- external_id Jobly unique et vérifié.
- Vérification serveur obligatoire avant activation.
- Credentials UAT : runtime-only, non committées.
- Validation réseau live impossible dans cet environnement : DNS sortant vers `test.api.eduklan.com` indisponible.
- Production iClan : non déclarée validée.


# 30. P3 — ICLAN UAT ADAPTER DURCI — 13/09/2026

- Après création iClan, le paiement Jobly passe explicitement `CREATED → PENDING` et conserve `externalId`.
- En cas d'échec provider avant confirmation, le paiement est marqué `FAILED` et la souscription `EXPIRED`; aucune activation fictive.
- La vérification iClan contrôle le montant XAF puis active la période mensuelle/annuelle correspondante.
- Token UAT : cache local serveur et renouvellement anticipé; reprise sur 401/403.
- Les secrets restent runtime-only.
- Test réseau réel non déclarable depuis cet environnement : résolution DNS externe indisponible.
- Interface `/abonnement` désormais prête pour le choix du numéro Mobile Money et MTN MoMo / Orange Money.
- Prochaine validation externe : exécuter un paiement UAT réel avec un numéro Mobile Money de test, puis vérifier `PENDING → SUCCESSFUL` et les entitlements.

# 31. P3 — UAT SMOKE + PRODUCTION CUTOVER PREP — 13/09/2026

- Ajout du smoke test CLI `npm run uat:iclan` (authentification uniquement) et `npm run uat:iclan:pay` (paiement explicite avec `ICLAN_UAT_PHONE` et `ICLAN_UAT_AMOUNT`).
- Le smoke test ne journalise ni le mot de passe ni le bearer token.
- Ajout de `P3-PRODUCTION-CUTOVER-CHECKLIST-13-09-2026.md`.
- Les critères de go-live couvrent UAT Mobile Money, sécurité provider, migrations, typecheck, build, E2E et absence de secrets dans les artefacts.
- L'UAT réseau n'est pas déclaré réussi dans cet environnement : résolution DNS externe indisponible.

# 32. P3.2 → P4 — CAREER OS + OPPORTUNITY INTELLIGENCE — 13/09/2026

## P3.2 — Career OS minimal livré dans le code
- `GET /api/career-os`.- Écran `/career-os`.
- Career Goals dérivés du Career Brain.
- Career Gap déterministe.- Career Roadmap / GPS minimal.
- Readiness calculé à partir des gaps réels.
- Next Best Action déterminée à partir du prochain blocage utile.

## P4 — Opportunity Intelligence V1 livré dans le code
- `GET/POST /api/opportunities`.
- Écran `/opportunities`.
- Opportunity Score explicable.
- Réutilisation du Matching V1 à 5 critères.
- Ajout d'un facteur de qualité/completude de l'offre, sans IA générative.
- Raisons lisibles du score.
- Feedback Loop `INTERESTED / NOT_RELEVANT / APPLIED` journalisée dans `AuditLog`.

## Applications
- Le parcours Candidatures V1 existant reste relié aux offres et aux nouvelles surfaces Opportunity Intelligence.
- Preuve, statuts candidat/recruteur et compteurs restent déterministes.
- Aucun bouton de candidature automatique ni résultat IA inventé.

## Validation honnête
- Contrôle structurel des nouveaux TS/TSX : OK.
- `typecheck`/`build` complets : NON CERTIFIÉS faute de dépendances npm disponibles dans cet environnement.
- Déploiement migration DB réel : NON CERTIFIÉ faute d'accès à la base réelle.
- UAT iClan réseau : toujours NON CERTIFIÉ depuis cet environnement.

## Prochaine étape selon l'ordre du statut
Après P4, la prochaine phase planifiée est **P5 — AI Career Agent** : Interview AI, Learning Intelligence, Application Copilot, Career Companion. Toute implémentation IA doit d'abord respecter la règle Free-First et son chiffrage de coût avant le code IA.

# 33. P5.0 — AI CAREER AGENT / FREE-FIRST FOUNDATION — 13/09/2026

## P5.0 préparé avant implémentation IA
- Modèle économique Free-First ajouté dans `P5-FREE-FIRST-AI-COST-MODEL-13-09-2026.md`.
- Budget interne maximal de référence : 1 XAF par crédit IA consommé; ce plafond est un garde-fou Jobly et non un tarif fournisseur.
- Quotas conservés : Free 5 / Start 30 / Premium 120 / Pro 300 crédits mensuels.
- Coûts opérationnels de référence : Interview 3 / Learning 2 / Application Copilot 2 / Career Companion 1 crédit.
- Guardrails codés dans `lib/aiEconomics.ts` : déterministe d'abord, cache avant recalcul, quota serveur, fallback déterministe, aucune candidature automatique.
- Architecture et séquence de livraison documentées dans `P5-ARCHITECTURE-DELIVERY-PLAN-13-09-2026.md`.

## P5.0 n'est pas encore P5 production
- Aucun provider IA de production n'est activé par ce checkpoint.
- Les tarifs réels fournisseur, modèles et limites de contexte restent à benchmarker.
- La migration de comptabilité d'usage sera créée après validation du contrat AI Gateway.
- Prochaine étape : **P5.1 — AI Gateway + usage accounting + provider adapter non-production**, puis Interview AI.

# 34. P5 — AI CAREER AGENT CONSTRUIT — 13/09/2026

## P5.1 → P5.5 livré dans une première version Free-First
- AI Gateway serveur unique : `lib/aiGateway.ts`.
- Quota serveur selon plan et comptabilité `AiUsage`.
- Request hash SHA-256 et audit `AuditLog`.
- Fallback déterministe activé par défaut; aucun provider IA externe de production n'est appelé par ce checkpoint.
- `POST /api/ai/[operation]` expose les quatre opérations contrôlées.
- Interview AI : `/ai/interview`.
- Learning Intelligence : `/ai/learning`.
- Application Copilot : `/ai/application`.
- Career Companion : `/ai/companion`.
- Règle ferme : l'IA prépare, l'utilisateur soumet.
- Migration `20260913120000_p5_ai_usage` ajoutée pour la comptabilité d'usage.

## P5.6 — validation restante
- benchmark fournisseur réel et coût réel par opération;
- provider externe non-production;
- tests quota/abus/concurrence;
- minimisation PII et tests contexte/prompt;
- `npm install`, `typecheck`, `build`, migrations réelles et E2E.

## Prochaine étape
Selon la séquence du statut : **P5.6 — Evaluation + benchmark coût + E2E**, puis phase suivante du produit après validation.


# 35. P5.6 — QUOTA ATOMIQUE + PII MINIMIZATION — 13/09/2026

## Correctif quota atomique — CODÉ
Le premier contrôle P5 faisait `SELECT SUM(AiUsage)` puis `INSERT`. Ce pattern était vulnérable à une race condition : deux requêtes concurrentes pouvaient lire le même quota disponible puis toutes deux consommer des crédits.

Correction livrée :
- nouvelle fonction PostgreSQL `public.reserve_ai_credit(...)` ;
- verrou transactionnel `pg_advisory_xact_lock(hashtextextended(userId, 0))` par utilisateur ;
- calcul du quota + insertion `AiUsage` dans la même transaction ;
- idempotence par `userId + requestHash` ;
- index unique `AiUsage_userId_requestHash_key` ;
- le gateway récupère désormais `remaining_credits` depuis la réservation atomique.

## PII / contexte IA — CODÉ
- whitelist des champs d'entrée par opération ;
- limitation de taille des textes ;
- masquage des emails et numéros de téléphone ;
- nettoyage des champs profil/expérience utilisés par le contexte IA ;
- aucun provider IA externe de production n'est encore activé.

## Audit restant
- migration réelle Supabase : ⏳
- test concurrence quota réel : ⏳
- `npm install` + `typecheck` + `build` : ⏳
- benchmark provider/coût réel : ⏳
- E2E mobile des 4 parcours IA : ⏳

## Checkpoint
**P5.6 — sécurité économique et minimisation PII : CORRECTION CODÉE, VALIDATION RÉELLE EN ATTENTE.**

## Prochaine action
Appliquer la migration `20260913140000_p5_6_atomic_ai_quota`, puis lancer le test de concurrence quota et le build complet.

### Mise à jour — 13/09/2026 — Correctif build Vercel `CameroonCityKey`

**Blocage rencontré :** le build Vercel échouait pendant le contrôle TypeScript sur `app/api/mobility/estimate/route.ts` avec :
`Module "../../../../lib/gps" declares 'CameroonCityKey' locally, but it is not exported.`

**Cause racine :** `lib/gps.ts` importait `CameroonCityKey` depuis `lib/cities.ts`, mais ne le ré-exportait pas. La route d'estimation mobilité l'importait pourtant depuis `lib/gps.ts`.

**Correctif appliqué :**
- Ajout de `export type { CameroonCityKey };` dans `lib/gps.ts`.
- Aucune suppression ou réécriture de la logique GPS/mobilité existante.
- `CAMEROON_CITIES`, `haversineKm` et `calculateMobilityCosts` sont conservés.
- `lib/cities.ts` reste la source du type `CameroonCityKey`.
- La route `app/api/mobility/estimate/route.ts` reste inchangée.

**État :**
- CODED : ✅
- Correctif TypeScript : ✅ appliqué dans le ZIP de référence
- Build Vercel : ⏳ à revalider après push du fichier corrigé
- DÉPLOYÉ : ⏳ non confirmé

**Checkpoint Vercel :** l'avertissement `npm warn allow-scripts` n'est pas la cause du build failure actuel. Le blocage est exclusivement l'export TypeScript de `CameroonCityKey`.


### Mise à jour — 13/09/2026 — Correctif build Vercel `Profile.targetRoles`

**Blocage rencontré :** après correction de `CameroonCityKey`, Vercel échoue dans `app/api/opportunities/route.ts` avec `Property 'targetRoles' does not exist on type '{}'`.

**Cause racine :** le résultat Supabase de `Profile.maybeSingle()` n'est pas suffisamment typé dans ce contexte TypeScript ; `p.data || {}` est donc inféré comme `{}`, empêchant l'accès aux propriétés du profil.

**Correctif appliqué :** typage local explicite `ProfileRow` pour `targetRoles`, `targetCities`, `contractPreferences`, `remotePreference` et `preferredSectors`, puis lecture via `p.data ?? {}`.

**Principe :** correction minimale, sans changement de logique de matching ni suppression de fonctionnalité.

**État :** CODED ✅ — build Vercel à revalider ⏳


### Mise à jour — 13/09/2026 — Correctif build Vercel `payments/[id]/verify` params Promise

**Blocage rencontré :** `app/api/payments/[id]/verify/route.ts` utilisait `params.id` alors que Next.js 15 fournit `params` comme `Promise<{ id: string }>`.

**Erreur Vercel :** `Property 'id' does not exist on type 'Promise<{ id: string; }>'`.

**Correctif appliqué :** résolution explicite de `params` avec `const { id } = await params`, puis utilisation de `id` dans la requête Payment. Aucun changement métier du flux de vérification ou des transitions de paiement.

**État :** CODED ✅ — build Vercel à revalider ⏳


### Mise à jour — 13/09/2026 — Correctif build Vercel `Career Brain / ScoreRing`

**Blocage rencontré :** Vercel échoue dans `app/career-brain/page.tsx` avec `Type 'number' is not assignable to type '"sm" | "md" | "lg" | undefined'` sur `<ScoreRing value={score} size={60} />`.

**Cause racine :** le composant `components/ScoreRing.tsx` avait été typé avec `size` limité aux chaînes `sm | md | lg` et uniquement une prop `score`, alors que des écrans existants utilisent aussi `value` et des tailles numériques (`60`, `76`).

**Correctif appliqué :**
- `ScoreRing` accepte désormais `size` sous forme de preset (`sm | md | lg`) **ou** de taille numérique en pixels.
- `ScoreRing` accepte `score` ou `value`, avec conservation du comportement existant.
- Les tailles numériques calculent automatiquement les dimensions et tailles de texte proportionnelles.
- Aucune logique métier du Career Score n'est modifiée.

**État :** CODED ✅ — build Vercel à revalider ⏳


### Mise à jour — 13/09/2026 — Correctif build Vercel `RecruiterATS` / typage candidatures

**Blocage rencontré :** Vercel échoue dans `app/recruiter/page.tsx` sur `<RecruiterATS applications={applications}>` avec `ReceivedApplication[]` incompatible avec `Application[]`.

**Cause racine :** `app/recruiter/page.tsx` maintenait un type local `ReceivedApplication` trop pauvre (`id`, `recruiterJobId`, `status`, `viewedAt`), tandis que `components/RecruiterATS.tsx` exigeait un contrat plus complet (`jobTitle`, `statusSource`, `proofUrl`, `interviewAt`, `createdAt`, `updatedAt`). Le même contrat était également dupliqué dans `app/recruiter/ats/page.tsx`, créant un risque de dérive.

**Correctif appliqué :**
- `components/RecruiterATS.tsx` expose désormais `RecruiterATSApplication` comme type partagé.
- `app/recruiter/page.tsx` utilise directement ce contrat pour son state `applications`.
- `app/recruiter/ats/page.tsx` utilise le même contrat partagé.
- Les types dupliqués sur ces deux écrans sont supprimés.
- Aucun changement de logique ATS, de statut, de drag-and-drop ou d'API.

**Diagnostic global de `app/recruiter/page.tsx` :**
- **Bloquant build :** contrat TypeScript incompatible avec `RecruiterATS` → corrigé.
- **Architecture :** le type candidature était dupliqué et incohérent entre les écrans → centralisé au niveau du composant ATS.
- **API :** `/api/recruiter/applications` renvoie bien les champs requis par l'ATS (`jobTitle`, `statusSource`, `proofUrl`, `viewedAt`, `interviewAt`, etc.) → cohérent avec le nouveau contrat.
- **UX / donnée :** les compteurs `+3 cette semaine` et `+12 depuis hier` sont actuellement des textes statiques et ne doivent pas être présentés comme des métriques réelles. À corriger dans un prochain checkpoint si ces chiffres doivent devenir dynamiques.
- **Gestion d'erreur :** une erreur sur `/api/recruiter/applications` est actuellement ignorée pour préserver le chargement du dashboard. Cela mérite une amélioration UX dédiée, mais ne bloque pas le build.
- **Comportement métier à surveiller :** le GET `/api/recruiter/applications` marque automatiquement `SUBMITTED → ACKNOWLEDGED` lorsqu'il est consulté. C'est documenté dans l'API et cohérent avec la spec actuelle, mais cela signifie qu'un simple chargement du dashboard peut faire évoluer le pipeline. À valider fonctionnellement avant production.

**État :** CODED ✅ — build Vercel à revalider ⏳


### Mise à jour — 13/09/2026 — Correctif build Vercel `RecruiterATS` / Drag & Drop

**Blocage rencontré :** Vercel échouait dans `components/RecruiterATS.tsx:172` sur `onDragStart`, car le bouton HTML déclenche un `DragEvent<HTMLButtonElement>` alors que `handleDragStart` attendait `DragEvent<HTMLDivElement>`.

**Cause racine :** le gestionnaire de drag était typé pour un `div`, mais il est attaché à un `<button draggable>`. TypeScript refuse correctement cette incompatibilité DOM.

**Correctif V8 :** signature de `handleDragStart` alignée sur `React.DragEvent<HTMLButtonElement>`. Aucun changement de logique ATS, de statut, de drag & drop, d'API ou d'interface.

**Diagnostic global ciblé :** recherche effectuée dans les fichiers TypeScript/TSX pour les usages `handleDragStart` / `onDragStart`. Un seul couple gestionnaire/appel a été trouvé dans `RecruiterATS.tsx`; aucun autre appel similaire à corriger dans le projet inspecté.

**État :** 🔧 CORRIGÉ — validation Vercel à faire.


### Mise à jour — 14/09/2026 — Session Claude (chat) : bug session signup + onboarding "Duolingo/TikTok"

**Bug corrigé (bloquant) :** `completeSignupProfile()` dans `lib/auth.ts` n'envoyait jamais le token
de la session Supabase créée par `verifyEmailOtp()` — le serveur (`getAuthUser`) ne voyait donc
jamais d'utilisateur connecté et répondait "Session requise après vérification de l'e-mail." même
juste après un OTP validé avec succès. Corrigé en récupérant `auth.getSession()` côté client et en
l'attachant en `Authorization: Bearer <token>` sur l'appel à `/api/auth/complete-signup`.

**Nouveautés (page "Créer ton Identité Jobly", ex-"Finalise ton compte") :**
- Nouvel endpoint `GET /api/auth/username/check` : disponibilité en direct, normalisée
  `trim()+toLowerCase()` (donc "Kenzi"/"KENZI"/" kenzi " = même username), comparaison `ilike`
  côté base. Format resserré à 3-15 caractères (lettres, chiffres, `_`, `.` — plus de tiret), aligné
  partout (page d'accueil + route + message d'erreur login).
- Champ username : vérification débouncée (420ms) pendant la saisie, coche bleue canari `#214BFF`
  dans l'input si disponible, message rouge canari `#FF2D2D` "Username indisponible" si pris, texte
  d'aide sur le format toujours visible sous le champ.
- Jauge de force du mot de passe (`PasswordStrengthGauge`) avec la palette Canari demandée :
  Rouge `#FF2D2D` (Faible, rejeté) → Orange `#FF7900` (Moyen, rejeté) → Jaune `#FFDE00` (Bon,
  accepté) → Bleu `#214BFF` (Fort) → dégradé Vert lime `#10B981`/Violet `#8B5CF6` (Excellent, avec
  petite animation ✨). Le bouton reste désactivé tant que le mot de passe n'atteint pas "Bon" ou que
  le username n'est pas confirmé disponible.
- Bouton renommé "Commencer →" et enchaîne maintenant sur un nouveau parcours au lieu d'aller
  directement sur `/ecosystem` :
  1. **Journey 5 pages** (nouvel écran `journey`) : Offres → Career AI → Mon CV → Matching →
     Écosystème, avec bouton "Passer" (gris, en haut) et "Suivant"/"C'est parti →" (bleu canari, en
     bas) + 5 points de progression.
  2. **Écran J'IA** (nouvel écran `jia-welcome`, plein écran, fond navy `#101D42`) : la goutte holographique de J'IA
     respire au centre, le texte apparaît phrase par phrase ("Bienvenue sur Jobly, {username}…" →
     "Je suis J'IA," → "Je serai à ton service tout au long de ta carrière."), puis redirection
     automatique vers `/ecosystem` après ~4,3s.
- Vérifié : `/ecosystem` route déjà directement vers les dashboards de chaque profil sans forcer de
  choix de forfait au préalable — le flow "Freemium d'abord, paywall seulement à l'usage" demandé
  était donc déjà en place côté routing ; rien à changer sur ce point précis dans cette session
  (le déclenchement du paywall *pendant* l'usage du dashboard, lui, n'a pas été vérifié/ajouté ici).

**Non vérifié / à surveiller :** aucun accès réseau dans cet environnement, donc ni `npm run build`
ni test manuel sur device. Le pattern de gestion du bouton retour déjà en place sur cette page
(`goTo`/`goBack` + pile d'historique + listener `popstate`) n'a pas été touché ; les deux nouveaux
écrans (`journey`, `jia-welcome`) héritent de ce même mécanisme puisqu'ils utilisent `goTo()`.

**État :** CODÉ ✅ — build Vercel à revalider ⏳

## 15/09/2026 (suite) — Cause racine "Crée ton accès Jobly" trouvée : colonnes DB manquantes

**Bug corrigé (bloquant, racine réelle) :** le code de `/api/auth/username/check` et
`/api/auth/complete-signup` lit/écrit `User.username`, `User.firstName`, `User.lastName`,
`User.country`, `User.privacyAcceptedAt` et `Profile.firstName`, `Profile.lastName`, `Profile.phone`,
`Profile.country` depuis leur création, mais ni le schéma Prisma ni aucune migration ne créaient ces
colonnes en base. Conséquence en production : `column User.username does not exist` (ou équivalent
Profile) à chaque appel → le check de disponibilité du username échouait systématiquement en silence
(`checkUsernameAvailable` catchée par le `try/catch` du composant → statut retombe sur "idle" → jamais
de coche bleue, jamais de message "déjà pris") et la finalisation d'inscription renvoyait "Impossible
de finaliser le compte." / erreur de connexion.

**Corrigé :**
- `packages/database/prisma/schema.prisma` : ajout des champs manquants sur `User` (`username`,
  `firstName`, `lastName`, `country`, `privacyAcceptedAt`) et `Profile` (`firstName`, `lastName`,
  `phone`, `country`), alignés avec ce que l'API attend déjà.
- Nouvelle migration `packages/database/prisma/migrations/20260915150000_user_profile_signup_columns/migration.sql`
  (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, contrainte unique sur `username`, `NOTIFY pgrst, 'reload schema'`).

**Page de connexion :** marges latérales réduites (`container w-[92%] max-w-[440px] mx-auto px-4`,
tous les champs/boutons en `w-full`) dans `app/page.tsx`, écran `login`.

**Non vérifié / à surveiller :** aucun accès réseau dans cet environnement, donc la migration n'a PAS
été appliquée sur Supabase depuis ici — elle doit être exécutée manuellement (SQL Editor Supabase, ou
`npx prisma migrate deploy` depuis un poste avec accès à la base) avant que la création de compte ne
fonctionne en production. Tant que ces colonnes n'existent pas réellement en base, le bug persistera
même avec ce code à jour.

**État :** CODÉ ✅ — migration SQL à exécuter sur Supabase ⏳ (bloquant tant que non fait) — build Vercel
à revalider ⏳

## 16/09/2026 — Correctif Vercel : exclusion des Supabase Edge Functions du typecheck Next.js

**Blocage Vercel :** le build compilait correctement puis échouait pendant le contrôle TypeScript sur
`supabase/functions/ai-core/index.ts` avec `Cannot find module 'https://esm.sh/@supabase/supabase-js@2'`.

**Cause racine :** `ai-core/index.ts` est une **Supabase Edge Function exécutée avec Deno**. Son import
HTTP `https://esm.sh/...` est valide dans l'environnement Deno/Supabase, mais le `tsconfig.json` utilisé
par le projet Next.js incluait `**/*.ts` et demandait donc à TypeScript/Next de vérifier cette fonction
comme du code Node/Next. TypeScript ne résout pas cet import HTTP.

**Correctif appliqué :**
- `tsconfig.json` du projet `jobly/` : ajout de `supabase/functions/**` dans `exclude`.
- Le `tsconfig.json` racine est également maintenu aligné avec cette exclusion.
- **Aucun changement** dans la logique de `ai-core`, les APIs IA, Supabase ou le frontend.
- Le warning Vercel `npm warn allow-scripts` concernant Prisma/sharp n'est **pas** la cause de cet échec.

**Validation :** correctif statique vérifié dans le package livré. Le build Vercel doit maintenant être
relancé pour confirmer la compilation complète dans l'environnement réel.

**État :** 🔧 CORRIGÉ — 🟡 BUILD VERCEL À REVALIDER — ⏳ PUSH GITHUB À EFFECTUER DEPUIS UN ENVIRONNEMENT AUTHENTIFIÉ.


## CHECKPOINT 16/09/2026 — HARDENING V4 / AUDIT COMPLET

### Correctifs livrés dans le ZIP V4
- Suppression du doublon de projet `/jobly/` : la racine est désormais l'unique source de build Vercel.
- `tsconfig.json` racine : exclusion explicite de `jobly/**` et `supabase/functions/**` pour séparer Next.js du runtime Deno/Supabase Edge.
- Ajout de `.gitignore` de production pour secrets, builds et dépendances locales.
- Centralisation des URLs publiques dans `lib/site.ts` avec `NEXT_PUBLIC_JOBLY_PUBLIC_URL` configurable.
- Ajout de la route publique `/jobs/[id]?source=discovery|recruiter` et de `/api/jobs/[id]` : les liens viraux ne pointent plus vers une route inexistante.
- Les cartes d'offres ouvrent maintenant le détail avant candidature.
- Ajout de `/join?ref=...` comme point d'entrée valide du programme Partner.
- Les 4 briques J'IA (`interview`, `learning`, `companion`, `application`) sont désormais accessibles depuis le dashboard Talent et disposent d'un header/retour/navigation.
- `/recruiter/onboarding` et `/recruiter/mobility` sont accessibles depuis le dashboard Recruiter.
- Création d'un hub `/admin` pour les outils Mobility et Partner.
- `/talent/cvs` indique explicitement que la persistance est actuellement locale au navigateur.
- Les liens de partage et QR publics utilisent désormais la même constante de domaine.

### Contrôle post-correctif
- Le dossier dupliqué `/jobly/` est absent du livrable.
- Les références applicatives directes à `jobly.cm` / `jobly.app` hors `lib/site.ts` ont été supprimées.
- Les 2 anciennes cibles mortes `/jobs/{id}` et `/join` possèdent maintenant une route réelle.
- Le build Next ne doit plus inclure les Edge Functions Deno.
- Limitation : aucun `npm install`/`next build` local complet n'a pu être exécuté dans l'environnement d'audit faute de cache/réseau npm. Le ZIP est prêt pour la validation Vercel, qui reste le contrôle de compilation final.


## ÉTAT COURANT — CHECKPOINT HARDENING V4 (16/09/2026)

Ce bloc prévaut pour l'état courant; les sections historiques antérieures restent inchangées.

- **Build Vercel / TypeScript :** correctif structurel appliqué. La racine Next.js exclut `jobly/**` et les Edge Functions `supabase/functions/**`.
- **Architecture dépôt :** `/jobly/` dupliqué retiré du livrable courant; `packages/database/prisma/schema.prisma` est l'unique schéma Prisma livré.
- **Navigation J'IA :** les quatre écrans `INTERVIEW`, `LEARNING`, `CAREER_COMPANION`, `APPLICATION_COPILOT` sont accessibles depuis le dashboard Talent et disposent d'un retour/navigation.
- **Offres :** détail public `/jobs/[id]?source=...` + API read-only active ajoutés; les cartes Talent ouvrent désormais le détail avant candidature.
- **Partage :** URLs d'offre, QR Mobility et parrainage utilisent `lib/site.ts`; `/join` existe réellement.
- **Recruiter :** onboarding et Mobility disposent d'un point d'entrée depuis le dashboard.
- **Admin :** hub `/admin` ajouté avec contrôle de rôle côté client; les opérations restent protégées côté API.
- **CV Talent :** la persistance locale est explicitement présentée comme temporaire/non synchronisée.
- **Sécurité dépôt :** `.gitignore` ajouté pour secrets/builds/dépendances locales.
- **Lockfile :** non ajouté dans cet environnement car le registre npm n'est pas accessible; ne pas considérer la reproductibilité des dépendances comme totalement verrouillée tant qu'un `package-lock.json` n'est pas généré et commité depuis un environnement réseau.

### Vérification post-correctif
- 0 route interne morte détectée par scan des destinations littérales.
- 0 import `https://esm.sh/...` détecté dans `app/`, `components/`, `lib/` ou `packages/`.
- 0 dossier `/jobly/` dupliqué dans le livrable.
- 1 seul `schema.prisma` livré.
- Aucun secret évident en clair détecté lors du contrôle statique.
- `next build` complet non exécuté localement faute de `node_modules` et d'accès npm; validation Vercel obligatoire pour la compilation finale.

---

## CHECKPOINT 16/09/2026 — TALENT CANARY UI V7

Direction visuelle Talent appliquée à l'ensemble du parcours Talent : blanc + bleu JOBLY + jaune canari, avec fond animé bleu/jaune type fumée conservé. Dashboard refondu selon la maquette de référence, et harmonisation étendue aux offres, candidatures, Career Brain, Career OS, Opportunity Intelligence, profil, CV, J'IA et Mobility Talent. Aucun changement de logique métier/API volontaire.

Audit associé : `AUDIT-TALENT-CANARY-V7-16-09-2026.md`.


## Checkpoint 16/09/2026 — TALENT CANARY V7.1
- Direction visuelle Talent harmonisée sur blanc + bleu JOBLY + jaune canari + navy/neutres.
- Les fonds photo du parcours Talent ont été retirés : le dashboard utilise désormais une composition graphique abstraite canari/bleu.
- Les animations de fond « fumée » Talent sont conservées.
- Authentification et page de choix de l’écosystème volontairement inchangées.
- Recruiter et Partner volontairement inchangés.


## Checkpoint 16/09/2026 — TALENT CANARY V7.2
- Design de référence Talent étendu aux surfaces offres, candidatures, Career Brain, Career OS, opportunités, CV/profil et Mobility Talent.
- Suppression du visuel photo du hero du dashboard Talent : écran désormais construit avec formes abstraites bleu + jaune canari.
- Les animations « fumée » bleu/jaune du fond Talent sont conservées.
- Authentification, page de choix de l’écosystème, Recruiter et Partner non modifiés.

## 2026-09-16 — V7.3 Opportunity Aggregator + PUB AUTO CASCADE
- Ajout d'une couche d'agrégation d'opportunités Talent : emplois, stages et formations externes.
- Ajout de `/api/opportunity-cascade` avec scoring `Prestige 50% + Match profil 50%`.
- Sources formation : recommandations externes existantes (`CourseRecommendation`) + intégration publique freeCodeCamp; les connecteurs nécessitant une authentification restent configurables côté serveur.
- Ajout du composant `OpportunityCascade` exactement entre le compteur d'offres et la liste des offres.
- Auto-cascade 10 opportunités max, 5 secondes par tour, 3 phases visuelles, 8 transitions aléatoires sans répétition consécutive, pause souris/tactile, swipe et flèches, reprise 5 secondes après navigation manuelle.
- Les liens externes restent des liens vers la source originale; aucun contenu de formation externe n'est copié dans JOBLY.
- Sources externes explicitement allowlistées dans `lib/externalTrainingSources.ts`; aucun scraping arbitraire n'est activé. Microsoft Learn est préparé mais reste désactivé tant que son authentification serveur n'est pas configurée. La documentation Microsoft confirme que son API de plateforme est gratuite mais authentifiée; freeCodeCamp expose actuellement une API GraphQL publique de métadonnées de curriculum. 


## CHECKPOINT 16/09/2026 — AUDIT E2E CONTINUITÉ + ONG
- Audit statique V7.3 effectué sur les routes/pages TypeScript/TSX.
- 55 pages/routes détectées et 149 fichiers TS/TSX inspectables.
- 0 destination interne littérale orpheline détectée sur les href/router analysés ; 0 `href="#"`.
- Les écrans Partner Profil et Paiement qui indiquaient « à venir » ont été rendus fonctionnels avec les APIs Partner existantes.
- Ajout de `lib/ngoOpportunitySources.ts` et affichage de 10 portails ONG/international dans Opportunity Intelligence : ReliefWeb, UNjobs, Impactpool, Idealist, Devex, DevNetJobs, UNjobs Cameroun, UN Careers, UNDP Careers, UNICEF Careers.
- Les liens ONG ouvrent les sources originales ; JOBLY ne copie pas leur contenu.
- Rapport complet : `AUDIT-E2E-CONTINUITE-16-09-2026.md`.
- P1 restant : validation runtime Supabase/Vercel, détail exact des cartes Opportunity Intelligence, tests de rôles et E2E mobile.
- **État :** P0 corrigés dans le livrable audit-patched ; build/runtime final à valider dans Vercel/Supabase.

## CHECKPOINT 16/09/2026 — AUDIT E2E P1 + FERMETURE DES PARCOURS
- Passe P1 réalisée sur la base du livrable V7.3 audit-patched.
- Le faux écran `/recruiter/jobs/new` a été supprimé au profit du vrai formulaire de création partagé avec l'édition `/recruiter/jobs/[id]`.
- Les métriques Recruiter `+3 cette semaine` / `+12 depuis hier` sont désormais calculées à partir des données chargées.
- La mention fictive « Profil entreprise vérifié – Orange Cameroun » a été remplacée par des contrôles génériques réellement vérifiables côté UI.
- Le claim « GPS Actif » du dashboard Mobility Partner a été remplacé par un état « Rapports à jour ».
- Le layout Mobility Partner transmet désormais le bearer token Supabase à `/api/mobility/partner/me`.
- Corrections TypeScript ciblées : `typeof JIA_NAME`, typage des entreprises Opportunity Aggregator et compatibilité fetch standard.
- Scan de navigation : 55 pages, 42 APIs, 0 `href="#"`, 0 destination interne littérale orpheline détectée.
- Rapport : `AUDIT-E2E-P1-16-09-2026.md`.
- Limite : le runtime Vercel/Supabase n'est pas exécuté dans cet environnement ; `npm ci/typecheck/build` restent à valider sur environnement avec dépendances et secrets configurés.

## CHECKPOINT 16/09/2026 — FUSION ROADMAP / FERMETURE DES SURFACES RESTANTES

À la demande du fondateur, la feuille de route, la vision Career Operating System et les surfaces existantes ont été recroisées afin de privilégier la fermeture du produit plutôt que l'ouverture de nouveaux chantiers isolés.

### Livré dans ce checkpoint
- Création et connexion de `/career-gps` vers Career OS.
- Création et connexion de `/career-gap` vers les écarts déterministes de Career OS.
- Création et connexion de `/readiness` vers le score de préparation existant.
- Création et connexion de `/opportunity-radar` vers Opportunity Intelligence.
- Création et connexion de `/market-intelligence` avec une V1 honnête basée uniquement sur les données disponibles dans Jobly (aucun chiffre externe inventé).
- Création de `/campus`, `/communities` et `/events` comme surfaces de parcours reliées aux fonctions existantes, sans prétendre disposer encore de backends spécialisés complets.
- Création de `/jobly-id` avec QR portable ; le QR ne contient pas de données sensibles et pointe vers le parcours de parrainage/public existant.
- Ajout d'un bloc Career Intelligence au dashboard Talent donnant accès direct à GPS, Gap, Radar et Jobly ID.
- Ajout de raccourcis correspondants dans Career OS.
- Ajout de raccourcis Mobility et Opportunités dans Bon Plan.

### Arbitrage de fin de projet
Les fonctionnalités documentées mais nécessitant encore une plateforme métier complète (communautés persistantes, catalogue d'événements, intelligence marché externe, Campus spécialisé) disposent maintenant d'une porte d'entrée fonctionnelle et explicite. Elles ne sont pas déclarées « production-complete » tant qu'un backend dédié n'est pas branché.

### État
🔧 CODÉ — navigation fermée et surfaces connectées.
🧪 VALIDATION BUILD/E2E Vercel-Supabase encore requise.

### Prochaine priorité
Ne plus multiplier les pages. Passer en mode **stabilisation finale** : build Vercel, typecheck, validation Supabase, tests des parcours critiques et correction des seuls blocages réellement observés.

## CHECKPOINT 16/09/2026 — FINALISATION TALENT / CAREER / SETTINGS / GMAIL / E2E
- Module Talent CV renforcé : import PDF/DOCX/TXT, création/édition d'un CV Jobly, score ATS déterministe, sauvegarde de versions et impression navigateur / Enregistrer en PDF.
- Nouveau parcours `/talent/settings` avec préférences, sécurité/confidentialité et déconnexion globale Jobly.
- Nouveau parcours `/partner/settings` avec paramètres communs et déconnexion globale Jobly.
- Paramètres Recruiter existants conservés et complétés par un accès depuis le profil.
- Connexion Gmail Recruiter : passage du faux branchement local à une initiation Google OAuth avec scopes Gmail readonly/send. L'accès réel aux messages reste conditionné à la configuration Google Cloud/Supabase et à la validation des scopes.
- Career OS, GPS, Gap, Readiness, Radar et Market Intelligence restent reliés au `/api/career-os` / Opportunity Intelligence existants ; aucun backend spécialisé fictif n'est déclaré comme production-complete.
- Audit statique final relancé après modifications : routes et destinations internes à contrôler avant livraison Vercel.
- Limite : `node_modules` absent dans le livrable source ; le build Next.js/Vercel ne peut pas être certifié localement sans installation des dépendances et secrets/runtime Supabase.

## CHECKPOINT 16/09/2026 — LIVRABLE VERCEL PRÉPARÉ
- Route inventory après finalisation : 66 pages Next.js détectées.
- Scan statique des références internes exécuté : 0 `href="#"`; les références internes littérales analysées ne présentent pas de destination orpheline.
- Le typecheck local n'est pas certifiable car `node_modules` et `package-lock.json` ne sont pas présents dans ce ZIP ; `tsc` global remonte donc uniquement des modules React/Next manquants liés à l'environnement, pas une validation de build.
- Un ZIP Vercel est généré à partir de cette version source ; validation finale Vercel/Supabase obligatoire après configuration des variables d'environnement et de Google OAuth/Gmail.

## CHECKPOINT 16/09/2026 — CORRECTIF BUILD VERCEL opportunityAggregator

- **Blocage Vercel observé à 05:24:** `lib/opportunityAggregator.ts:111` — `profileRes.data` était inféré comme `{}`, ce qui provoquait `Property 'targetRoles' does not exist on type '{}'`.
- **Correctif appliqué:** typage explicite de la ligne Profile via `ProfileRow = Partial<Record<keyof Profile, unknown>>` avant lecture de `targetRoles`, `targetCities`, `contractPreferences`, `remotePreference` et `preferredSectors`.
- **Renforcement associé:** typage explicite de la ligne Company dans le `map` pour éviter une inférence `any` dépendante du client Supabase non généré localement.
- **Cause confirmée:** erreur TypeScript de typage Supabase, pas une erreur de logique de matching.
- **Contexte Vercel:** compilation Next.js réussie (`Compiled successfully`), échec uniquement pendant le typecheck sur cette erreur.
- **Validation locale:** impossible de reproduire un `next build` complet dans l'environnement d'audit faute de dépendances installées et de registre npm accessible ; Vercel reste la validation finale.
- **Action suivante:** relancer le déploiement Vercel. Si un nouveau type error apparaît, corriger le prochain blocage jusqu'au `Build Completed`.

## CHECKPOINT 16/09/2026 — JOURNEY : NAVIGATION PAR GESTE TACTILE
- Le parcours `/?screen=journey` accepte désormais le balayage horizontal sur mobile.
- Swipe gauche : passe à la slide suivante ; depuis la dernière slide, ouvre J'IA.
- Swipe droite : revient à la slide précédente ; aucun dépassement avant la première slide.
- Seuil anti-faux-positifs : mouvement horizontal >= 55 px et nettement supérieur au mouvement vertical ; la vitesse ou une distance plus longue confirme le geste.
- `touchAction: pan-y` conserve le défilement vertical natif.
- Le bouton `Suivant →` reste disponible pour l'accessibilité et les utilisateurs qui préfèrent le clic.
- Indication visuelle discrète ajoutée : « Glisse vers la gauche pour continuer · vers la droite pour revenir ».
- Validation statique du fichier `app/page.tsx` effectuée après modification.

## 2026-09-16 — Dashboard Talent : données réelles + design plein écran
- Le dashboard Talent a été réaligné sur la maquette comme **référence UX uniquement** : aucun chiffre, employeur ou offre de démonstration n'est utilisé comme donnée métier.
- Les offres recommandées proviennent désormais de `/api/jobs` et affichent le `title`, `company`, `location`, `contract`, `remoteMode` et `matchPercent` réellement retournés par le backend.
- Le compteur d'offres provient de `totalActive` de `/api/jobs` ; le nombre de candidatures provient de `/api/applications`.
- Le score affiché sur le dashboard est explicitement **Profil complété** et calculé depuis les données du Talent, et non présenté comme un faux « match global ».
- Le dashboard ne charge plus `TalentBackground` : fond blanc plein écran, sans décor flottant derrière le contenu.
- Palette rendue plus vive : bleu JOBLY renforcé et jaune canari plus franc, avec contrastes et bordures plus visibles.
- La photo de profil réelle (`profilePhotoUrl`) est utilisée dans le header et dans le bloc profil du dashboard ; sinon l'initiale du Talent est affichée.
- La recherche du dashboard est maintenant un vrai champ et ouvre `/jobs?q=...`.
- Les cartes recommandées ouvrent le détail `/jobs/[id]?source=...` au lieu d'une liste générique.
- Les états vides restent accessibles : une absence de données n'empêche pas l'accès aux fonctionnalités.
- Checkpoint : **CODÉ → à valider par build Vercel + test mobile réel**.


## CHECKPOINT 16/09/2026 — V15 + Ecosystem no-scroll
- V15 Cascade corrigée : 4 secondes exactes (1s/1s/2s), 10 positions, anti-répétition des transitions, filtrage EMPLOI/STAGE avant top 10, emplacement après compteur/filtres, fond #FFFBE6, navigation swipe/flèches/dots et ouverture d'offre via alias `/offre/[id]`.
- Les données de cascade proviennent uniquement d'offres identifiables : aucune formation ne peut entrer dans la publicité emploi/stage et les annonces discovery sans URL source ou employeur identifiable sont exclues.
- Écran `/ecosystem` verrouillé à `100dvh` sans scroll ; sélecteur compact en grille pour garder tous les écosystèmes accessibles sur mobile.
- Écran `/jobs` : onglets Recommandées/Récents/Favoris et compteur dynamique `matchingCount`; aucune valeur métier fictive ajoutée.


## 25. CINEMATIC 15/10 V21 — 16/09/2026

### CODÉ
- Nouvelle couche `components/JoblyCinematic.tsx`.
- `/jobs` : feed d'opportunités réel via `/api/jobs` + `/api/applications`, Apply, recherche, bottom sheet.
- `/recruiter` : Match Lab basé sur `/api/recruiter/applications`, swipe et célébration match.
- `/talent/profile` : profil vidéo immersif avec parallax et bottom sheet.
- Navigation 3D/glass, haptics, micro-son, confettis et motion system.
- `public/jobly/cinematic-ui.png` généré pour la direction visuelle.
- `public/jobly/ambient-loop.mp4` généré comme boucle de démonstration.
### À VALIDER
- `npm run typecheck`, `npm run build`.
- E2E connecté Talent + Recruiter.
- Autoplay vidéo sur iOS/Android.
- Remplacement du fallback par les vrais pitchs vidéo backend.- Performance, accessibilité et reduced-motion.


## 26. CINEMATIC V21 — 16/09/2026 — CHECKPOINT
**Décision active :** reconstruction visuelle radicale des trois surfaces cœur (`/recruiter`, `/jobs`, `/talent/profile`) sans casser les APIs existantes.

**Codé localement :** motion/glass/haptic/audio/confetti, navigation glass, bottom sheets, recherche jobs, Apply réel, Match Lab réel, parallax profil.

**Assets générés :** `public/jobly/cinematic-ui.png`, `public/jobly/ambient-loop.mp4`, `public/jobly/icons-3d.svg`.

**Validation :** la syntaxe TSX du nouveau composant a été corrigée et `tsc` atteint ensuite uniquement des erreurs d'environnement parce que les dépendances npm (`react`, `next`, etc.) ne sont pas installées dans le runtime d'exécution. `npm ci` est impossible sans lockfile et `npm install` n'a pas pu terminer dans l'environnement réseau disponible. Build Vercel non déclaré comme validé.

**Limite assumée :** `ambient-loop.mp4` est un asset de démonstration généré à partir du visuel cinématique ; il n'est pas présenté comme un vrai pitch d'un candidat. Le prochain branchement backend devra fournir le média réel du Talent.

**GitHub :** tentative de push via l'intégration GitHub effectuée, mais l'API d'écriture a retourné HTTP 403 (`Resource not accessible by integration`). Aucun push n'est donc prétendu effectué.


---

# 25. CINEMATIC V22 — SHARED ELEMENT + REAL TALENT PHOTO — 16/09/2026

## Décision
Le redesign passe de la simple navigation vers une transition de produit : le talent sélectionné devient le profil.

## Implémentation
- Recruiter : clic sur le nom / talent → overlay de morphologie cinématique avant navigation.
- Données du talent stockées temporairement dans `sessionStorage` pour préserver le contexte pendant la transition.
- `/api/recruiter/applications` expose désormais `userId`.
- Profil : lecture du talent sélectionné et utilisation de `profilePhotoUrl` réel quand il existe.
- Le profil conserve un fallback vidéo de prototype uniquement lorsque le talent n'a pas encore de média réel.
- CTA play, haptics, micro-son, parallax et bottom sheet conservés.
- Aucun champ de pitch vidéo réel n'a été inventé : le backend actuel ne renvoie pas de `pitchVideoUrl`. Le composant est prêt à l'utiliser lorsqu'un vrai champ/API sera disponible.

## Validation technique
- Parse JSX/TypeScript du composant vérifié : plus d'erreur de syntaxe.
- Le check TypeScript complet reste impossible dans l'archive sans `node_modules` ; les erreurs restantes sont des modules/dépendances absents de l'environnement de validation, pas une erreur de syntaxe du composant.
- GitHub push non effectué : l'intégration GitHub disponible a renvoyé HTTP 403 sur l'écriture.

## Statut
**🔧 CODÉ → 🧪 TEST TÉLÉPHONE / VERCEL À FAIRE**

## Prochaine tâche
Brancher le **vrai Video Pitch Talent** dans le modèle/API existant, puis tester la chaîne :
`Recruiter → swipe → 94% match → morph → profil → play pitch → contact`.

---

# CHECKPOINT #26 — TRUE VIDEO PITCH ENGINE V23 — 16/09/2026

## Objectif
Faire passer le redesign Cinematic du prototype avec média de démonstration au **vrai pitch vidéo du Talent**, exploitable par le Recruiter.

## Implémenté
- Nouveau endpoint `POST/GET/DELETE /api/auth/video-pitch`.
- Bucket Supabase `talent-pitches` créé automatiquement s'il n'existe pas.
- Formats acceptés : MP4, WebM, MOV.
- Taille maximale : 25 Mo.
- Validation obligatoire : 5 à 8 secondes.
- Enregistrement caméra + micro directement depuis `/talent/profile` avec arrêt automatique à 8 secondes.
- Import vidéo depuis le téléphone/ordinateur.
- Remplacement et suppression du pitch.
- Nouvelles colonnes `User.pitchVideoUrl`, `pitchVideoStoragePath`, `pitchVideoDurationMs`, `pitchVideoUpdatedAt`.
- `/api/profile` expose le pitch du Talent connecté.
- `/api/recruiter/applications` expose le pitch vidéo réel du candidat.
- Match Lab Recruiter : autoplay muted du vrai pitch, play/pause, haptics et fallback honnête si aucun pitch.
- Profil partagé : lecture du vrai pitch si présent; aucune vidéo de démonstration n'est présentée comme un pitch candidat.
- Migration idempotente : `supabase/20260916090000_talent_pitch.sql`.
- Prisma mis à jour.
- Documentation : `TRUE-VIDEO-PITCH-ENGINE-V23.md`.

## Contrôle qualité
- Le code reste dans la palette sacrée JOBLY.
- Le flux ne fabrique aucune identité vidéo.
- La durée est contrôlée côté client puis imposée côté serveur.
- La suppression retire aussi le fichier Storage précédent.

## Statut
**CODÉ → À TESTER SUPABASE + MOBILE + VERCEL**

## Blocage externe
Le push GitHub automatique reste à effectuer dès que l'intégration GitHub accepte l'écriture; les tentatives précédentes ont renvoyé HTTP 403.

## Prochaine action
Appliquer `supabase/20260916090000_talent_pitch.sql`, puis tester sur téléphone : enregistrer 6 s → publier → ouvrir le compte Recruiter → vérifier que le même pitch réel apparaît dans le Match Lab et dans le profil partagé.

# CHECKPOINT 18/09/2026 — J’IA CEO DIGITAL

## Décision produit figée
J’IA possède deux dimensions :
1. **Career Intelligence** pour les utilisateurs ;
2. **CEO Intelligence** pour l’administrateur/fondateur.

Le rôle CEO est un pilotage digital business 360° et ne doit pas être réduit à un chatbot d’administration.

## Périmètre conçu
- CEO Intelligence
- BI
- Growth
- Commercial
- Finance
- Market Intelligence
- Operations
- Customer Intelligence

## Cockpit administrateur cible
- situation globale ;
- alertes ;
- projections 7/30/90 jours ;
- Profitability Engine ;
- Market Watch ;
- CEO Actions ;
- KPI temps réel ;
- objectifs Jobly, équipes et Partners ;
- rapports hebdomadaires/mensuels ;
- prédictions de rentabilité ;
- veille concurrentielle web sourcée ;
- benchmarking ;
- recommandations commerciales, marketing et B2B/Partners avec KPI de suivi.

## Boucle CEO
**Observer → Comprendre → Prédire → Décider → Exécuter → Mesurer → Corriger → Apprendre.**

## Confidentialité
Business Core strictement séparé de J’IA user-facing. Finances, marges, objectifs, prévisions, stratégie, KPI internes, concurrence, commissions et données permettant de les déduire doivent être protégés par permissions techniques et audit.

## Gouvernance
J’IA assiste l’administrateur. Elle peut analyser, alerter, simuler, recommander et préparer. Les décisions juridiquement ou financièrement engageantes restent sous validation humaine explicite.

## Statut honnête
🟡 **CONÇU / À IMPLÉMENTER** — le mandat CEO est maintenant formellement intégré à la documentation de référence. Le cockpit, Profitability Engine, Market Watch, CEO Actions et reporting automatisé doivent encore être construits puis validés avec des données réelles.

## Prochaine brique de construction
**CEO Intelligence Core → Admin Cockpit → Profitability Engine → Market Watch → CEO Actions → Reporting → contrôle d’accès/audit → validation E2E.**


# CHECKPOINT 19/09/2026 — STABILISATION PRODUCTION + RLS

## Production Vercel
- Déploiement production actuel : `dpl_HxyQM398puLXHEENjA5HEA6DnpQj`.
- Commit : `1b94ecc08b40952393f62dd1109c6c8c95fe3b3e`.
- État Vercel : **READY**, cible **production**, alias `jobly-c0651.vercel.app`, aucune erreur d'alias.
- La page d'accueil et `/jobs` répondent HTTP 200 en production.
- Les API protégées testées sans session refusent correctement l'accès (ex. `/api/me` → 401).
- Aucun cluster d'erreur runtime Vercel détecté sur les dernières 24 h.

## Supabase / sécurité-performance
- Index FK `PromoCode_createdby_idx` ajouté.
- Optimisation des politiques RLS utilisant `auth.uid()` / `auth.role()` avec formes d'initialisation mises en cache.
- Une seconde passe a corrigé les 7 avertissements RLS initplan restants sur AiUsage, Subscription, RecruiterGmailConnection et JiaUpgradeNudge.
- Les seuls avertissements performance restants sont les index actuellement inutilisés et une double policy SELECT intentionnelle sur RecruiterJob ; aucun index n'est supprimé sans données de trafic suffisantes.
- Les 16 tables RLS sans policy restent volontairement protégées pour les flux serveur/service-only ; aucune policy publique n'a été ajoutée aveuglément.
- Deux points de configuration Supabase restent hors migration SQL : déplacement de pg_net hors du schéma public et activation de la protection contre les mots de passe compromis.

## État réel
**Production déployée et techniquement stable sur les parcours anonymes testés.** La validation E2E authentifiée Talent/Recruiter/Partner et le branchement paiement/iClan restent des validations métier distinctes et ne doivent pas être déclarés terminés sans parcours réel.


### Audit navigation — 19/09/2026
- **Correction appliquée :** `components/PageHeader.tsx`
- **Avant :** l'avatar du header envoyait tout profil non-Talent vers `/dashboard`, y compris depuis les espaces Recruteur et Partner.
- **Après :** le header route vers `/talent/profile`, `/recruiter/profile` ou `/partner/profile` selon l'écosystème ; le comportement par défaut reste `/dashboard`.
- **État :** 🔧 CODÉ — NON VALIDÉ
- **Build :** `npm run build` réussi sur le commit de correction via CI GitHub (PR #5).
- **Validation humaine :** non effectuée ; test téléphone réel encore requis.

### Corrections interface demandées — 19/09/2026

#### PAGE D’ACCUEIL
- **Fichier :** `app/page.tsx`
- **Avant :** libellé `Career OS`, trait droit de 90 px, 3 cartes de valeur, footer légal visible.
- **Après :** libellé `Your Career OS`, trait canari `#FFD60A` de 54×5 px légèrement courbé, mention `Powered by J'IA` avec l’esthétique J’IA existante, 4 cartes de valeur, footer légal retiré de l’accueil et espacement resserré.
- **État :** 🔧 CODÉ — NON VALIDÉ
- **Build Vercel :** READY sur le déploiement de la correction.
- **Validation humaine :** test téléphone réel encore requis.

#### PAGE CRÉER MON COMPTE
- **Fichier :** `app/page.tsx`
- **Avant :** sous-titre précédent, contenu centré.
- **Après :** sous-titre `Veuillez remplir vos informations d’identification.`, Nom/Prénom/Téléphone/Adresse e-mail alignés à gauche, phrase `Ton numéro est enregistré...` supprimée.
- **État :** 🔧 CODÉ — NON VALIDÉ
- **Build Vercel :** READY sur le déploiement de la correction.
- **Validation humaine :** test téléphone réel encore requis.

#### RÉCUPÉRATION MOT DE PASSE
- **Fichiers :** `lib/auth.ts`, `app/auth/reset-password/page.tsx`
- **Avant :** le lien Gmail passait par `/auth/callback` avant la page de configuration et la redirection finale pouvait laisser l’expérience bloquée.
- **Après :** le lien de récupération ouvre directement `/auth/reset-password`, la page traite les liens Supabase PKCE (`code`) et `token_hash` de récupération, puis force une navigation complète vers `/ecosystem` après changement du mot de passe.
- **État :** 🔧 CODÉ — NON VALIDÉ
- **Build Vercel :** READY sur le déploiement de la correction.
- **Validation humaine :** test réel Gmail → nouveau mot de passe → retour dans Jobly encore requis.

# CHECKPOINT 20/09/2026 — J’IA DÉFINITIVE / MOTION SYSTEM

## Décision du fondateur

La référence visuelle de J’IA fournie le 20/09/2026 est désormais la **référence visuelle maître** du personnage.

Elle doit conserver :
- une jeune femme africaine adulte, sophistiquée et élégante ;
- une présence de griotte moderne / gardienne de mémoire ;
- cheveux noirs naturellement crépus, coiffure simple ;
- lunettes rondes dorées ;
- blazer bleu et foulard soie ambre/or à motif géométrique discret ;
- pin minimaliste « J’IA » ;
- apparence humaine et organique ;
- aucune esthétique robotique/cyborg ;
- aucun élément corporate inutile (tablette, dashboard, mallette, badge RH, casque, antenne, etc.).

**Règle : les animations ne doivent pas modifier ou dénaturer cette identité.**

## Décision d'interaction

J’IA doit exprimer ses intentions par **des gestes réellement animés du personnage**, et non par des emojis utilisés comme substitut à l'animation.

### Vocabulaire gestuel cible — 24 gestes

**CORE**
1. Saluer / accueillir
2. Analyser / réfléchir
3. Pointer / expliquer
4. Écrire / prendre des notes
5. Valider / cocher
6. Alerter / attention
7. Envoyer / postuler
8. Célébrer / embauché

**ÉMOTIONNELS**
9. Clin d’œil complice
10. Rassurer
11. Encourager
12. Déçue mais motivante
13. Surprise / offre parfaite
14. Curieuse
15. Fatiguée mais continue
16. Fière

**BUSINESS**
17. Présenter un graphique
18. Serrer la main / partenariat
19. Présenter une équipe
20. Expliquer PAY OS
21. Appeler / relation RH
22. Filtrer / trier
23. Sécuriser / confidentiel
24. Dire au revoir / à demain

## Architecture cible

Le moteur J’IA devra suivre :

`CONTEXTE → INTENTION → MESSAGE → GESTE → CIBLE/POSITION → VOIX → ACTION`

Le geste doit être contextualisé. Exemple : lorsque J’IA demande de cliquer sur un bouton, elle doit pouvoir **pointer réellement vers ce bouton**, avec une position recalculée selon l'écran et le viewport mobile.

La voix et l'animation faciale suivent :

`INTENTION → TEXTE LOCALISÉ → VOIX → BOUCHE / EXPRESSION`

Le texte et la voix doivent suivre la langue active de l'utilisateur.

## Principe de comportement

J’IA devient une couche d'assistance transversale du Career OS :
- présence discrète ;
- assistance contextualisée ;
- anticipation ;
- proposition de prochaine action ;
- guidage visuel ;
- accompagnement d'une difficulté ;
- action lorsque le système l'autorise ;
- confirmation du résultat.

Elle ne doit pas bouger en permanence. Chaque animation doit porter une information ou une intention.

## État honnête

**🟡 SPÉCIFIÉ / RÉFÉRENCE VISUELLE FIGÉE — NON IMPLÉMENTÉ**

La référence visuelle et le vocabulaire des 24 gestes sont documentés. Le moteur d'animations, les assets/rigs nécessaires, la synchronisation bouche/voix et les tests téléphone restent à implémenter.

**Important :** cette section ne constitue pas une validation de l'animation. Aucune animation J’IA ne doit être déclarée « validée » avant un test réel sur téléphone.


# CHECKPOINT 20/09/2026 — J’IA MOTION SYSTEM IMPLÉMENTÉ

La première couche exécutable du Motion System J’IA est désormais codée dans components/WaterScene.tsx et components/JiaMaster.ts.

- La référence visuelle fournie par le fondateur est embarquée comme master asset, sans dépendance CDN.
- Les 24 intentions gestuelles définies dans le vocabulaire J’IA disposent désormais d’un preset d’animation sémantique.
- Le parcours d’accueil J’IA active automatiquement les intentions welcome → analyze → reassure ; aucune animation continue non contextualisée n’est introduite après cette séquence.
- Le moteur accepte désormais une intention explicite : gesture, message, target, voice.
- La cible contextuelle peut être affichée comme repère lorsque J’IA guide une action.
- La voix navigateur est préparée via Web Speech API lorsque voice: true est demandé ; la langue suit le document actif FR/EN.
- prefers-reduced-motion est respecté.

**État honnête :** le moteur 2D et le vocabulaire sémantique sont implémentés. Ce n’est pas encore un rig anatomique avec animation indépendante des bras, mains, yeux et bouche. Cette étape reste nécessaire pour atteindre le niveau final de « geste réellement physique » défini dans la spécification.


# CHECKPOINT 20/09/2026 — PROJET VERCEL CANONIQUE VERROUILLÉ

## Règle de continuité — NON NÉGOCIABLE
Le projet Vercel officiel de JOBLY est désormais explicitement verrouillé :

- **Vercel : jobly-c0.6.5.1**
- **Project ID : prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ**
- **Team : PORTFOLIO / portfolio-5555**
- **GitHub : kenzimayaka-glitch/Jobly**
- **Branche : main**
- **Alias attendu : jobly-c0651.vercel.app**

### Règle absolue
**Ne jamais changer de projet Vercel par erreur.** Toute opération de déploiement, configuration, diagnostic, rollback ou validation doit cibler ce projet et aucun autre, sauf instruction explicite du fondateur.

Les projets historiques/doublons suivants sont hors périmètre : jobly_v0.1, jobly, jobly-v23, jobly-v23-test, jobly-v23-schema-test.

### État au moment du checkpoint
- Le dernier déploiement de jobly-c0.6.5.1 est en **ERROR**.
- Commit concerné : d56c7b3f11b63a47b2f246fd0b28e71b00339fdd — fix(jia): normalize generated source newlines.
- Le déploiement précédent **READY** reste disponible comme rollback candidate : dpl_6gHKxWqD1KshbeoFYKZUvknC9w6L, commit b8dc6ecf4247b7ea3ed85b11383000e502c690fc.
- Les déploiements du projet canonique sont bien reliés à kenzimayaka-glitch/Jobly sur main.

**Consigne pour toute IA / développeur : lire ce checkpoint et Statut.md avant toute modification ou action Vercel.**


# CHECKPOINT 20/09/2026 — J’IA VOICE COMMAND / WAKE WORD

## Décision produit figée
Pour qu’une phrase soit interprétée comme une commande d’action J’IA, l’utilisateur doit commencer par prononcer « J’IA ». Toute parole sans ce préfixe est ignorée par le moteur de commande.

J’IA explique elle-même cette règle à l’utilisateur : elle annonce que ses actions commencent par « J’IA », afin que le fonctionnement soit découvert naturellement.

## Voix
- Web Speech API activée côté navigateur lorsque le moteur vocal est disponible.
- J’IA peut parler en français ou en anglais selon la langue active du document.
- Écoute continue après autorisation du navigateur ; une première interaction peut être nécessaire pour déclencher/autoriser le microphone selon les politiques du navigateur.
- Indicateur vocal visible : écoute / vocal / indisponible.

## Commandes vocales V1 reliées
- recherche d’offres compatibles ;
- filtrage CDI / CDD / Stage / Remote ;
- ouverture d’une offre ;
- demande de candidature ;
- transmission de la commande à la couche d’action J’IA.

Le flux utilise un événement interne jobly:jia-command afin de séparer compréhension vocale et exécution métier. Les surfaces métier peuvent ainsi recevoir les mêmes intentions sans dupliquer le moteur vocal.

## Barrière financière — NON NÉGOCIABLE
Le moteur vocal bloque explicitement toute commande de paiement, transfert d’argent ou transaction. J’IA peut expliquer ou guider un parcours financier, mais ne peut jamais exécuter ni confirmer un paiement.

Cette interdiction est appliquée avant l’émission de l’événement d’action : une commande financière n’atteint donc pas la couche métier J’IA.

## Mobilité du personnage
J’IA reste immobile par défaut. Elle se déplace uniquement par glisser-déposer manuel de l’utilisateur. La bulle de dialogue reste attachée au même conteneur et se déplace avec elle.

## Visage / rig
Le rig ne suit plus le curseur et ne fait plus pivoter automatiquement le corps. Les micro-expressions de clignement et de synchronisation vocale restent indépendantes de la position du personnage.

## État honnête
**🔧 CODÉ → 🧪 À VALIDER SUR TÉLÉPHONE + VERCEL**

La commande vocale et son garde-fou financier sont codés. La compatibilité exacte de Speech Recognition dépend du navigateur et doit être validée sur les appareils cibles. Les actions métier supplémentaires devront écouter jobly:jia-command sans contourner la barrière financière.


# CHECKPOINT 20/09/2026 — J’IA SETTINGS / ACCÈS PAR ÉCOSYSTÈME

## Implémenté
- Nouveau composant : `components/JiaPreferences.tsx`.
- Configuration ajoutée aux paramètres **Talent**, **Recruiter** et **Partner**.
- Accès J’IA : activé/désactivé.
- Réponse J’IA : **texte seulement** ou **vocal**.
- Notification J’IA : **texte seulement** ou **vocal**.
- Recommandations proactives : activées/désactivées.
- Préférences séparées par écosystème.
- Persistance Supabase dans `public.jia_preferences`.
- RLS activée : un utilisateur ne peut lire/modifier que ses propres préférences.
- Migration appliquée sur **JOBLY-PROD**.

## Commits
- `86edc371e08dea424fc80e5a611a486d607129dc` — composant J’IA Settings.
- `8520cb1f16a44c5022a1a941a2c5f77e6fb0d868` — intégration Talent/Partner.
- `5900926d67e0e0d38e2ceda20c1413e9d282fd98` — intégration Recruiter.

## État honnête
**🔧 CODÉ + PERSISTANCE DB → 🧪 BUILD / VERCEL / TEST MOBILE À VALIDER**.


---

## CHECKPOINT CTO — 20/09/2026 — J’IA BRAIN V1 TRANSVERSAL

### Réalisé dans ce passage
- Création du noyau serveur `lib/jia/brain.ts` : contexte mémoire + événements récents + CareerAssessment → orchestration IA → intention → confiance → action proposée → trace `JiaIntelligenceTrace`.
- Nouvelle API authentifiée `POST /api/jia/brain` avec consentement obligatoire.
- Nouvelle API authentifiée `GET/PUT /api/jia/preferences` pour centraliser les préférences J’IA par écosystème.
- J’IA Presence reliée au Brain après chaque commande vocale, tout en conservant la règle stricte du wake word « J’IA ».
- Le mode vocal configuré est désormais respecté par la présence J’IA.
- La proactivité Talent respecte désormais `access_enabled` et `proactive_recommendations`, et expose le mode de notification configuré.
- Correction P0 du build : `filteredJobs` était référencé avant sa déclaration dans `JoblyOfferFeed.tsx`.

### Validation technique
- GitHub Actions exécute automatiquement `npm install` puis `npm run build` sur chaque push `main`.
- Les premiers runs de ce passage ont correctement détecté l’erreur TypeScript puis le correctif a été poussé.
- **À ce checkpoint, le dernier build GitHub est encore en cours : ne pas le déclarer VALIDÉ avant conclusion SUCCESS.**
- Vercel reste le projet canonique verrouillé ; aucun changement de projet n’a été effectué.

### Limite de ce checkpoint
La fondation du cerveau transversal est maintenant branchée, mais les fonctions externes qui nécessitent des fournisseurs/permissions non présents (notamment push système hors navigateur et certaines actions métier) ne doivent pas être décrites comme opérationnelles tant qu’elles n’ont pas passé CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.


---

### 20/09/2026 — J’IA — CHANTIER COMPLET PRÉPARÉ POUR VALIDATION

Le chantier J’IA a été repris en bloc sur la branche `chore/jia-complete-bulk`, sans déclencher de nouveau build Vercel.

**Corrections intégrées :**
- représentation J’IA agrandie et contenue sans clipping ; suppression du fond blanc par traitement transparent conservée ;
- visage animé : clignement des yeux, regard, sourcils, bouche et lip-sync visibles ;
- mouvements de tête et micro-mouvements pilotés par les gestes sémantiques ; aucun déplacement autonome par défaut ;
- dialogue lisible : fond jaune canari `#FFE135`, texte bleu `#0057B8`, bordure bleue, sans flou ;
- déplacement manuel de J’IA conservé par glisser-déposer ; le dialogue suit le personnage ;
- mode Texte/Vocal réellement respecté ; le micro et la synthèse vocale ne démarrent plus en mode texte ;
- accès J’IA désactivé respecté ;
- prédictions proactives bloquées lorsque J’IA est désactivée ;
- frontière financière renforcée dans le Brain : aucune proposition d’action de paiement/transfert/transaction ne peut être retournée comme action J’IA ;
- Brain transversal, préférences Talent/Recruiter/Partner et API proactives conservés ;
- règle de commande vocale `J’IA` conservée.

**État :** 🔧 CODÉ EN BLOC → 🧪 BUILD/E2E À VALIDER.

**Important :** conformément à la nouvelle règle du fondateur, aucun build Vercel n’est lancé automatiquement. La branche doit être validée puis fusionnée/soumise au build uniquement après autorisation explicite.


## 20/09/2026 — J’IA — DERNIÈRE PASSE BULK EFFECTUÉE

- Guard financier du Brain corrigé : une demande financière ne peut produire aucune action proposée.
- Commande vocale `J’IA, sauvegarde/enregistre...` rendue fonctionnelle sur les offres via favoris persistés côté navigateur.
- Mouvement autonome désactivé dans `WaterScene` : J’IA reste immobile jusqu’au déplacement manuel par l’utilisateur.
- Chantier J’IA regroupé et prêt pour validation technique globale.
- **Aucun build Vercel soumis** conformément à la règle du fondateur.
- État : **CODE BULK FINALISÉ → BUILD + E2E + CHECKING VISUEL À AUTORISER**.


# CHECKPOINT 21/09/2026 — AUDIT TRADUCTION FR ↔ EN — NON CERTIFIÉ

## État
- Audit intégral FR ↔ EN : **EN COURS / NON CERTIFIÉ**.
- L’audit a confirmé que l’existence de dictionnaires/locales ne suffit pas à certifier toute l’application.
- La surface authentification/onboarding a été inspectée et plusieurs chaînes utilisateur précédemment hardcodées ont été identifiées comme devant passer par le système de langue.
- `components/LanguageSync.tsx` a été ajouté pour synchroniser `document.documentElement.lang` avec la langue active stockée dans `jobly-lang`.
- `app/layout.tsx` a été ajusté pour monter ce synchroniseur global.
- Production Vercel reste actuellement **READY**, mais le dernier déploiement READY confirmé pointe encore vers l’ancien commit de design `78ffb8b...`; les corrections de traduction ne sont donc pas certifiées en production.

## Certification bloquée jusqu’à
1. Inventaire exhaustif de toutes les routes, composants et états utilisateur.
2. Audit des chaînes visibles, conditionnelles, dynamiques/API/backend et J’IA.
3. Détection et correction des chaînes hardcodées hors i18n.
4. Vérification des clés manquantes, inutilisées, dupliquées et incohérentes.
5. Vérification du changement FR ↔ EN et conservation du contexte sur toutes les routes.
6. Vérification responsive mobile/desktop des textes traduits.
7. Build complet, tests, régression et nouveau contrôle des chaînes.
8. Déploiement puis vérification de la production sur le commit certifié.

**Règle : aucune certification “terminé/go live” avant validation de l’ensemble de ces points.**


## CHECKPOINT 26/09/2026 — TALENT OFFERS / MATCH ADAPTATIF / UI

### Offres & matching
- Le score de compatibilité est calculé **offre par offre** : seuls les critères réellement détectés dans l’offre participent au score.
- Critères détectés selon le contenu de l’offre : métier/fonction, compétences, expérience, niveau d’études, langues, localisation, secteur, contrat et télétravail.
- Une information candidate inconnue est affichée comme **Non renseignée** et réduit la confiance plutôt que d’être assimilée automatiquement à un échec.
- **Les offres qui vous correspondent** utilise un seuil de 50 % de compatibilité.
- Le détail du score reste cliquable et affiche critères, attendu, données connues du profil et confiance.
- **Adapter mon CV pour cette candidature** ouvre le CV Studio avec l’offre déjà ciblée.

### Interface Talent
- Surface principale : **Offres** ; sous-titre : **J’IA se charge de tout**.
- Sélection principale : **Vos meilleurs offres** ; sous-titre : **Les offres qui correspondent le mieux à votre profil actuel**.
- Compteur dynamique : **X offres disponibles aujourd’hui**, basé sur le nombre réel d’offres retournées.
- Recherche : bouton explicite intégré dans le champ.
- Les deadlines/expirations ne sont plus présentées comme élément prioritaire dans les cartes.
- La logique de fraîcheur à 60 jours n’est plus utilisée pour le classement du flux.
- Dashboard Talent réaligné sur la palette Jobly bleu royal / canari / surfaces claires.
- Le vocabulaire « Opportunités » a été retiré des libellés concernés au profit de « Offres ».

### Logos entreprise
- CompanyLogo utilise un proxy same-origin /api/company-logo/image avant les favicons externes.
- Google Favicon et DuckDuckGo restent des fallbacks.
- Le cache navigateur a été versionné pour invalider les anciennes résolutions défaillantes.

### État
**🔧 CODÉ → 🧪 BUILD / VERCEL / VALIDATION VISUELLE À CONFIRMER.**

## CHECKPOINT 26/09/2026 — HARDENING FINAL DU MATCHING

Avant le prochain build unique, le moteur d'offres a reçu une passe de durcissement :
- absence totale de données d'expérience ≠ 0 année : le critère devient **Non renseigné / UNKNOWN** et réduit la confiance au lieu de pénaliser artificiellement le candidat ;
- extraction des compétences attendues renforcée à partir des tags, du vocabulaire de compétences métier/technique et des sections d'exigences ;
- les compétences détectées sont comparées aux compétences réellement présentes dans le profil candidat ;
- la langue explicitement portée par l'offre est désormais incluse dans le matching ;
- les types de données non textuels dans `aiSkills` sont ignorés plutôt que transformés en valeurs parasites ;
- le dashboard Talent consomme désormais `totalAvailable` et ne met en avant que les offres à **50 % ou plus** dans son carrousel de correspondances.

Le flux marché conserve le total de toutes les offres disponibles ; le filtre **Les offres qui vous correspondent** applique le seuil de 50 % sans masquer artificiellement le marché global.

**État : 🔧 CORRIGÉ → 🧪 TYPECHECK / BUILD / VALIDATION VISUELLE À CONFIRMER.**

# CHECKPOINT 26/09/2026 — PRÉPARATION DU BUILD UNIQUE FINAL

## Référence consolidée
- Branche : `main`
- Commit de référence après les corrections de matching : `e5d0bddf51ef2581c963b4c68716ce0e4698459d`.
- Projet Vercel canonique : `jobly-c0.6.5.1` — aucun nouveau projet créé.

## Principe de consolidation
Les anciens déploiements Vercel en erreur ne sont pas des builds à fusionner individuellement : leurs modifications sont déjà cumulées dans l'historique de `main`. La cible est donc un **seul build final de l'état consolidé**.

## État de validation
- Corrections de matching : **CODÉES**.
- Documentation README + Statut : **MISE À JOUR**.
- Build complet depuis cet environnement : **NON CERTIFIÉ**, car le dépôt ne peut pas être cloné/exécuté localement ici et aucun workflow GitHub exploitable n'est associé au commit de référence.
- Logs des anciens déploiements : **NON RÉUTILISABLES POUR CERTIFIER LE NOUVEAU CODE**.
- Déploiement unique : **EN ATTENTE DU RÉTABLISSEMENT DU CONNECTEUR VERCEL**. La tentative retourne actuellement `Tool deploy_to_vercel not found`.

## Règle opérationnelle
Ne pas lancer plusieurs builds de dépannage. Une fois le connecteur Vercel rétabli, exécuter dans l'ordre :
1. build unique de `main` ;
2. lecture des logs ;
3. correction uniquement si nécessaire ;
4. nouveau build uniquement si une correction est indispensable ;
5. déploiement final et vérification de l'état `READY`.

**État honnête : 🔧 CONSOLIDÉ → 🧪 BUILD UNIQUE / VALIDATION VERCEL À EFFECTUER.**


## CHECKPOINT 26/09/2026 — AUDIT JOB SOURCES CAMEROUN

**AUDIT SOURCES : TESTÉ / DOCUMENTÉ** — voir `AUDIT-JOB-SOURCES-2026-09-26.md`.

La production JOBLY-PROD contient actuellement **232 offres externes actives** : Job in Cameroun 99, Emplois Cameroun 66, JobInfoCamer 35, FNE Cameroun 21, Emploi.cm 9, Cameroon Desks 2.

Sources supplémentaires auditées :
- **MinaJobs : RSS public identifié et réutilisation autorisée avec lien retour selon la page RSS — POC prioritaire.**
- **Techmap : couverture Cameroun documentée, API/feed disponible — test à effectuer.**
- **JobsPipe : API normalisée avec filtre pays — couverture Cameroun à mesurer avec clé réelle.**
- FNE / Emploi.cm / JobInfoCamer / AfricaWork : offres publiques identifiées, mais aucun API/feed public suffisamment confirmé pour une activation automatique à ce stade.

### Plan d'ingestion
1. MinaJobs RSS → POC normalisation/upsert/déduplication.
2. Techmap CM → mesure volume/fraîcheur/doublons.
3. JobsPipe CM → mesure couverture/coût/doublons.
4. FNE / Emploi.cm / JobInfoCamer / AfricaWork → API/feed officiel ou partenariat avant ingestion.

Le schéma `Job` possède déjà `sourceKey`, `externalId`, `contentHash`, `sourcePublishedAt` et `lastSeenAt`, permettant une ingestion multi-source sans changement de modèle immédiat.

**Aucun déploiement Vercel n'a été déclenché pendant cet audit.**

---

# CHECKPOINT 26/09/2026 — CANDIDATURE WHATSAPP / ONBOARDING RECRUITER

## Décision produit figée

Le parcours complet **Talent → candidature WhatsApp → CV recruteur → découverte des autres talents → création compte Recruiter → code d'accès à usage unique → récupération automatique de l'offre** est désormais documenté comme référence produit.

### Décisions principales

- WhatsApp est un **canal de candidature**, pas un remplacement du compte Jobly.
- Une candidature WhatsApp crée/conserve une vraie **Application Jobly** liée au Talent et au Job.
- Le recruteur non inscrit voit le **CV du candidat ayant postulé**, mais pas son analyse J’IA avant création de compte.
- L'interstitiel **Voir / Fermer** permet de découvrir uniquement les **autres talents qui matchent l'offre et n'ont pas postulé**.
- **Fermer** ramène au CV du candidat postulant, consultable/téléchargeable sans création de compte.
- **Voir les coordonnées** d'un autre profil déclenche le parcours de création de compte.
- Jobly génère alors un **code d'accès numérique à 6 chiffres**, temporaire et à usage unique, lié au contexte sécurisé de l'offre/candidature.
- L'affichage du code déclenche le parcours de téléchargement/installation Jobly.
- Le recruteur installe Jobly, crée son compte, choisit **Recruiter**, puis saisit le code.
- Le code valide la continuité du parcours et permet à Jobly de rattacher automatiquement l'offre au nouveau compte.
- Le recruteur ne recrée pas l'offre.
- Après connexion, il retrouve l'offre, la candidature du Talent ayant postulé, puis les futures candidatures.
- À partir du compte Recruiter, l'analyse J’IA du candidat ayant postulé devient accessible selon les permissions.
- Les coordonnées des autres profils restent soumises aux entitlements/abonnement.
- Le code ne constitue pas une preuve juridique de propriété de l'entreprise : le système distingue contexte d'offre revendiqué, identité, entreprise vérifiée et autorisation.
- Le modèle cible prévoit un mécanisme d'**AccessClaim** à usage unique/expiration/anti-réutilisation.

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE**

### Non encore certifié

- implémentation complète du claim/code ;
- persistance sécurisée ;
- expiration et invalidation ;
- détection du contexte de provenance après installation ;
- liaison automatique Job → Recruiter ;
- retour direct au CV initial ;
- contrôle des permissions ;
- intégration abonnement/entitlements ;
- tests E2E mobile ;
- validation production.

**Règle CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ : cette décision ne doit pas être déclarée implémentée tant que les étapes techniques et les tests réels ne sont pas effectués.**


# CHECKPOINT 26/09/2026 — J’IA RECRUTEMENT : MATCHING → PROJECTION → FEEDBACK

## Modèle d'intelligence figé

J’IA ne doit pas être réduite à un simple indicateur « ce candidat correspond / ne correspond pas ». Le modèle cible sépare explicitement :

1. **Matching Engine — Est-ce que le profil correspond à l'offre ?**
   - métier/fonction ;
   - compétences ;
   - expérience ;
   - formation ;
   - langues ;
   - localisation ;
   - secteur ;
   - critères réellement présents dans l'offre.
   - Une donnée inconnue est **Non renseignée** et ne doit pas être transformée automatiquement en échec.

2. **Explainability — Pourquoi ?**
   - forces ;
   - gaps / points à développer ;
   - éléments de preuve ;
   - distinction entre données connues, déclarées, documentées, vérifiées et inférées.

3. **Projection Engine — Comment le profil pourrait-il évoluer ?**
   - projection conditionnelle à **3–6 mois, 6–12 mois et 12–18 mois** lorsque les données le permettent ;
   - trajectoire possible ;
   - conditions et actions pouvant favoriser cette trajectoire ;
   - hypothèses ;
   - éléments observés ;
   - niveau de confiance ;
   - date de la projection.
   
   Cette projection n'est **pas** une prédiction d'embauche et J’IA ne doit jamais décider à la place du recruteur.

4. **Recommendation Engine — Que peut-on faire ensuite ?**
   - Talent : développer une compétence, adapter le CV, préparer un entretien, combler un gap, acquérir une expérience, explorer une autre offre, etc. ;
   - Recruiter : approfondir un point en entretien, demander une information manquante, examiner une compétence, poursuivre ou non le processus selon sa propre décision.

5. **Reputation / Feedback Engine — Que montrent les interactions professionnelles vérifiées ?**
   - retours de recruteurs ;
   - évaluations vérifiées ;
   - tendances de points forts ;
   - axes d'amélioration ;
   - évolution du Career Twin.

## Chaîne cible

```text
CANDIDATURE
↓
MATCHING J’IA
↓
FORCES / GAPS
↓
ANALYSE J’IA
↓
PROJECTION
3–6 / 6–12 / 12–18 mois
↓
RECOMMANDATIONS
↓
DÉCISION HUMAINE
↓
RECRUTÉ / NON RETENU
↓
FEEDBACK PROFESSIONNEL
↓
⭐ 1–5
↓
CAREER TWIN MIS À JOUR
↓
NOUVELLE PROJECTION J’IA
```

### Règle centrale

**J’IA explique, projette, recommande et apprend du parcours. Le recruteur décide.**

Les projections doivent rester conditionnelles et explicables :

`projection → preuves observées → hypothèses → conditions → confiance`

J’IA ne doit pas utiliser de caractéristiques sensibles ou de proxys sensibles pour prendre ou recommander une décision de recrutement.

## Feedback recruteur après non-recrutement

Lorsqu'un Talent n'est pas retenu, Jobly peut demander au recruteur un **feedback professionnel** et une **évaluation de 1 à 5 étoiles** afin qu'une interaction professionnelle réelle puisse produire une valeur de carrière même sans embauche.

### Conditions d'accès

Le feedback + étoiles sont réservés aux recruteurs **Premium et Pro**, et uniquement lorsqu'une **interaction réelle et vérifiée** avec le candidat est enregistrée.

Exemples d'interactions vérifiables :
- candidature reçue et examinée ;
- CV ouvert ;
- entretien réalisé dans Jobly ;
- candidature clôturée ;
- autre interaction de recrutement effectivement journalisée.

Un abonnement Premium/Pro ne suffit donc pas à lui seul.

### Anti-abus

Le système doit limiter :
- comptes créés uniquement pour noter ;
- notation sans interaction réelle ;
- volumes anormaux ;
- répétitions ou schémas coordonnés ;
- comportements susceptibles de fausser artificiellement la réputation.

Les évaluations suspectes peuvent être placées en vérification avant publication.

### Présentation au Talent

La réputation ne doit pas devenir une valeur humaine globale ni un classement arbitraire. La présentation cible est contextualisée, par exemple :
- **Crédibilité professionnelle : 4,6/5** ;
- nombre d'évaluations vérifiées ;
- nombre de recruteurs ayant évalué ;
- forces récurrentes ;
- axes d'amélioration récurrents.

Le Talent doit pouvoir consulter les retours, en tirer des enseignements et contester un feedback manifestement faux ou abusif.

Les feedbacks vérifiés peuvent enrichir le **Career Twin**. J’IA peut ensuite identifier des tendances sans transformer une évaluation individuelle en vérité absolue.

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE**

Cette architecture n'est pas déclarée CODÉE, TESTÉE, VALIDÉE ou DÉPLOYÉE tant que l'implémentation, les permissions, l'anti-abus, les tests E2E et la production n'ont pas été vérifiés selon la règle **CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ**.


# CHECKPOINT 26/09/2026 — WORKFLOW RECRUTEUR : COMMUNICATION → ENTRETIEN → DÉCISION → FEEDBACK

## Décision produit figée

Le workflow Recruiter doit couvrir toute la relation de recrutement après la candidature : communication, entretien, rappels, décision et feedback. Le recruteur garde toujours la décision humaine finale.

### Communication

Tout recruteur Jobly peut donner un feedback professionnel au Talent lorsqu'une interaction réelle et vérifiable existe.

Canaux :
- **Email individuel** ;
- **Email bulk** pour plusieurs candidats sélectionnés ;
- **WhatsApp individuel**, avec message préparé par J’IA puis envoyé explicitement par le recruteur.

J’IA propose des modèles contextualisés pour :
- invitation à un entretien ;
- confirmation ;
- demande d'information ;
- validation ;
- refus ;
- feedback.

Pour l'email, le Talent reçoit le message et une notification Jobly, tandis que l'événement est conservé dans la timeline de candidature. Une copie/trace est également conservée côté Jobly pour le recruteur et le Talent selon les permissions. La marque Jobly peut être présente de façon discrète et clairement identifiable.

Pour WhatsApp, Jobly ne doit pas envoyer automatiquement : le recruteur est redirigé vers le WhatsApp du Talent avec un message prérempli et clique lui-même sur **Envoyer**.

### Entretien présentiel

Le recruteur définit :
- date ;
- heure ;
- lieu ;
- adresse/point de rendez-vous ;
- détails pratiques ;
- consignes éventuelles.

Ces informations sont reprises dans la communication envoyée au Talent.

### Entretien visio

Lorsque l'intégration Google autorisée est réellement disponible, J’IA/Jobly peut :
- créer un lien Google Meet ;
- enregistrer date, heure et lien ;
- inscrire l'événement au calendrier du Talent ;
- inscrire l'événement au calendrier du recruteur.

**Jobly ne doit jamais fabriquer un lien Google Meet.** Sans autorisation/intégration Google réelle, le système doit demander une solution de visioconférence valide au lieu de prétendre avoir créé le lien.

### Rappels J’IA

Pour les entretiens :
- **1 heure avant :** rappel de préparation (endroit calme, connexion stable, batterie suffisante, préparation pratique) ;
- **5 minutes avant :** invitation à se connecter et à rejoindre la salle d'attente.

Canaux selon les préférences :
- notification Jobly ;
- email ;
- vocal si le mode vocal est activé.

### Validation / refus

Le recruteur peut :
- valider une candidature ;
- refuser une candidature ;
- communiquer la décision par email ou WhatsApp ;
- notifier le Talent ;
- enregistrer la décision dans la timeline ;
- demander/produire un feedback lorsque les conditions sont remplies.

### Bulk

Exemple cible : sélectionner 12 candidats → **Invitation entretien** → J’IA prépare 12 messages contextualisés → chaque Talent reçoit son message individuel → chaque envoi est journalisé séparément.

### Timeline

Chaque candidature doit pouvoir suivre une chronologie :

```text
Candidature reçue
↓
CV consulté
↓
Entretien proposé
↓
Invitation envoyée
↓
Entretien confirmé
↓
Rappel 1h
↓
Entretien
↓
Décision
↓
Feedback
↓
Candidature clôturée
```

Les événements sont horodatés et liés à l'Application concernée.

### J’IA et décision humaine

J’IA peut préparer, personnaliser, rappeler, synthétiser et recommander des prochaines étapes. Elle ne décide pas du recrutement ou du rejet.

**Règle : J’IA assiste le workflow ; le recruteur décide.**

### Feedback et étoiles

Le **feedback professionnel** est ouvert à tout recruteur Jobly ayant eu une interaction réelle et vérifiable avec le Talent.

Les **étoiles 1–5 et fonctions avancées de réputation** restent Premium/Pro, avec interaction vérifiée et protections anti-abus.

Ainsi :
- feedback professionnel ≠ Premium/Pro uniquement ;
- notation ⭐1–5 / réputation avancée = Premium/Pro ;
- aucune notation sans interaction réelle vérifiée.

Les feedbacks vérifiés peuvent enrichir le Career Twin sans devenir une vérité absolue sur le Talent.

### Traçabilité / confidentialité

Le système doit distinguer et journaliser :
- proposition J’IA ;
- décision du recruteur ;
- message préparé ;
- message effectivement envoyé ;
- notification ;
- événement d'entretien ;
- feedback ;
- décision finale.

Les coordonnées et données privées restent protégées par permissions et entitlements.

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE — 26/09/2026**

Non déclaré CODÉ, TESTÉ, VALIDÉ ou DÉPLOYÉ.

### Pré-requis techniques

1. Timeline/événements de candidature.
2. Email individuel et bulk.
3. Templates J’IA contextualisés.
4. Notifications liées aux communications.
5. WhatsApp prérempli + envoi explicite.
6. Entretien présentiel.
7. Google Calendar/Meet avec autorisation réelle.
8. Persistance sécurisée des événements.
9. Rappels 1h/5min.
10. Validation/refus/clôture.
11. Feedback et entitlements Premium/Pro pour étoiles.
12. Anti-abus et permissions.
13. Tests E2E mobile/desktop.
14. Vérification réelle avant certification production.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


## CHECKPOINT 26/09/2026 — CYCLE DE RECRUTEMENT COMPLET / PIPELINE CONFIGURABLE

### Décision produit
Le cycle de recrutement est désormais défini de bout en bout :

~~~
OFFRE → CANDIDATURE → MATCHING → PRÉSÉLECTION → PIPELINE
→ TEST / ENTRETIEN / ÉVALUATION → ANALYSE J’IA
→ DÉCISION RECRUTEUR → FEEDBACK → ÉTAPE SUIVANTE
→ DÉCISION FINALE → OFFRE D’EMBAUCHE → ONBOARDING
~~~

Le **Job possède le pipeline** ; l’**Application possède la progression réelle** du candidat. Plusieurs candidats peuvent donc être simultanément à des étapes différentes du même recrutement.

### Pipeline configurable

Le recruteur peut définir, par offre :
- étapes, ordre et étapes obligatoires/optionnelles ;
- étapes répétables ou retour à une étape précédente ;
- tâches et événements associés ;
- critères d’évaluation ;
- communications et rappels ;
- conditions de passage ;
- niveau d’automatisation.

Types d’étapes cibles : SCREENING, INTERVIEW, VIDEO_INTERVIEW, ONSITE_INTERVIEW, TECHNICAL_TEST, ASSESSMENT, PRESENTATION, REFERENCE_CHECK, SALARY_DISCUSSION, FINAL_INTERVIEW, OFFER, CUSTOM.

### Tests candidats

Types cibles : QCM métier, cas pratique, test technique, mise en situation, rédaction, commercial, linguistique, présentation, étude de cas et test personnalisé.

Le recruteur définit les critères/pondérations. J’IA peut proposer une structure mais ne doit pas inventer le barème final.

Mode **évaluation** : J’IA explique les règles mais ne répond pas à la place du candidat. Mode **entraînement** : J’IA peut aider.

### Analyse J’IA

Après soumission :
- correction objective ;
- score par critère ;
- forces ;
- lacunes ;
- éléments à approfondir ;
- preuves issues des réponses ;
- niveau de confiance ;
- synthèse courte pour le recruteur ;
- accès aux réponses détaillées/corrigé lorsque disponible.

Un score de test reste une preuve contextualisée et datée, pas une valeur globale du Talent.

### Décision et automatisation

Le recruteur peut **VALIDER**, **REFUSER**, **METTRE EN PAUSE**, **REVENIR À UNE ÉTAPE**, **DEMANDER UNE VÉRIFICATION** ou, selon permissions, **RÉOUVRIR**.

Trois modes sont définis :
1. **MANUEL** — J’IA prépare, le recruteur déclenche.
2. **ASSISTÉ** — J’IA prépare, le recruteur confirme.
3. **AUTOMATIQUE** — une règle préconfigurée exécute la suite après la décision humaine requise.

Après validation, Jobly peut automatiquement : clôturer l’étape, enregistrer le résultat, générer le feedback, notifier le Talent, ouvrir l’étape suivante, préparer/envoyer l’invitation selon les permissions, planifier les rappels et mettre à jour la timeline.

### Cas de cycle à couvrir

Retrait/abandon, expiration, pause/reprise, étape annulée, entretien replanifié, absence, test non rendu/expiré, réouverture, plusieurs recruteurs, modification du pipeline en cours avec historique, correction d’une décision selon permissions.

### Séparation des états

État de l’offre ≠ État de la candidature ≠ État de l’étape ≠ État du candidat.

### Timeline cible

Candidature → Matching → Présélection → Test/Entretien → Résultat → Analyse J’IA → Décision → Feedback → Étape suivante → … → Décision finale → Offre → Acceptation/Refus → Clôture.

Chaque événement doit permettre de distinguer proposition J’IA, décision humaine, action exécutée, communication préparée/envoyée, notification, résultat, feedback et changement d’étape.

### Garde-fous

J’IA assiste, explique et automatise les actions autorisées ; elle ne décide pas seule du recrutement lorsque le workflow exige une décision humaine. Les scores doivent rester contextualisés et explicables. Les caractéristiques sensibles/proxys sensibles ne doivent pas servir à recommander une décision de recrutement. Les données privées, communications et décisions doivent être traçables et protégées.

### État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE — NON CODÉ / NON TESTÉ / NON VALIDÉ / NON DÉPLOYÉ**

Cette section devient la référence de conception du cycle de recrutement complet. La prochaine phase technique devra auditer puis implémenter **DB → API → UI → J’IA → notifications → timeline → permissions → tests E2E**.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 26/09/2026 — JOBLY DISTRIBUTION / JOBLY REACH — DIFFUSION MULTICANALE

## Décision produit figée

Jobly doit pouvoir transformer une offre en **campagne de distribution multicanale** : l'offre entre une seule fois dans Jobly, puis Jobly prépare et distribue une version adaptée aux canaux autorisés, avec un lien de retour vers Jobly pour consulter l'offre et candidater.

Principe directeur :

```
OFFRE JOBLY
   ↓
NORMALISATION / CONTENU
   ↓
J’IA CONTENT & DISTRIBUTION ENGINE
   ↓
PUBLICATION / PARTAGE MULTICANAL
   ↓
SOCIAL / COMMUNAUTÉS / PARTENAIRES
   ↓
JOBLY
   ↓
CONSULTATION / INSTALLATION / COMPTE
   ↓
CANDIDATURE
```

## 1. Deux sources d'offres

### A. Offre créée directement dans Jobly

Le recruteur crée et publie son offre dans Jobly, puis peut choisir **« Diffuser votre offre partout »**.

Jobly doit proposer, selon les connexions et autorisations disponibles :
- aperçu de la publication ;
- sélection des canaux ;
- adaptation du texte par canal ;
- publication immédiate ou planifiée lorsque le canal le permet ;
- arrêt, mise à jour ou retrait de la campagne ;
- suivi des publications et performances.

### B. Offre provenant d'une source externe

Jobly peut aussi distribuer une offre récupérée depuis une source externe **uniquement lorsque la republication est autorisée ou qu'un mécanisme de redirection/attribution est permis**.

Flux cible :

```
SOURCE EXTERNE
↓
INGESTION JOBLY
↓
NORMALISATION
↓
DÉDUPLICATION
↓
CONTRÔLE SOURCE / DROITS / FRAÎCHEUR
↓
PUBLICATION JOBLY OU REDIRECTION ATTRIBUÉE
↓
DISTRIBUTION AUTORISÉE
↓
CANDIDAT
↓
JOBLY
```

Jobly ne doit jamais republier aveuglément une offre externe.

Pour une source ne permettant pas la republication complète :
- conserver l'attribution ;
- afficher uniquement les informations autorisées ;
- renvoyer vers la source/application originale ;
- ne pas présenter un bouton « Postuler sur Jobly » si la candidature n'est pas réellement gérée par Jobly.

## 2. Canaux cibles

Canaux à prévoir dans l'architecture :
- Jobly ;
- Telegram / canaux et communautés Telegram ;
- WhatsApp Channel / communautés lorsque les capacités officielles le permettent ;
- LinkedIn ;
- Facebook / pages / groupes lorsque l'accès et les permissions le permettent ;
- Instagram ;
- TikTok ;
- Google Search / résultats emploi via pages Jobly et données structurées adaptées ;
- sites partenaires ;
- médias et job boards partenaires ;
- communautés étudiantes ;
- associations professionnelles ;
- communautés locales ;
- autres canaux autorisés à terme.

### États de capacité par canal

Chaque canal doit avoir un état explicite :

- 🟢 **AUTOMATIQUE** — API officielle disponible + compte connecté + autorisation suffisante ;
- 🟡 **ASSISTÉ** — Jobly prépare le contenu et ouvre le canal / partage pour validation humaine ;
- ⚪ **NON DISPONIBLE** — connexion, permission, API ou approbation absente.

**Ne jamais présenter comme « publication automatique » un canal qui nécessite une validation humaine ou une autorisation de plateforme.**

## 3. Lien universel Jobly

Chaque publication doit utiliser un lien de campagne traçable vers Jobly.

Exemple conceptuel :

```
jobly.app/jobs/[jobId]?source=linkedin
```

Le lien doit permettre :
- ouverture directe de l'offre ;
- ouverture dans l'app si Jobly est installé ;
- sinon page Jobly d'installation / téléchargement ;
- reprise du contexte après installation ;
- authentification/création de compte ;
- retour sur l'offre ;
- candidature.

Le lien ne doit pas exposer de données sensibles.

## 4. J’IA Content & Distribution Engine

J’IA adapte le contenu au canal au lieu de republier le même texte partout.

Exemples :
- **LinkedIn** : formulation professionnelle et contexte métier ;
- **Facebook** : format lisible pour communautés ;
- **Instagram** : texte court + visuel ;
- **TikTok** : format court vidéo/photo si le canal et les permissions le permettent ;
- **Telegram** : annonce structurée avec lien Jobly ;
- **WhatsApp Channel** : message court avec appel à l'action.

J’IA peut préparer :
- titre ;
- accroche ;
- résumé ;
- hashtags lorsque pertinents ;
- visuel ;
- script court ;
- texte de publication ;
- lien traçable ;
- variantes FR/EN.

La publication reste soumise aux permissions du compte et aux règles de chaque plateforme.

## 5. Tracking / attribution

Chaque publication doit pouvoir recevoir un identifiant de campagne/publication, par exemple :

```
JOB-2026-00421-LI
JOB-2026-00421-FB
JOB-2026-00421-IG
JOB-2026-00421-TT
JOB-2026-00421-TG
```

Le funnel cible :

```
VUES
↓
CLICS
↓
OUVERTURE JOBLY
↓
INSTALLATION
↓
COMPTE
↓
PROFIL COMPLÉTÉ
↓
CANDIDATURE
↓
PRÉSÉLECTION
↓
ENTRETIEN
↓
EMBAUCHE
```

Le recruteur doit pouvoir distinguer les performances par canal sans confondre une vue sociale avec une candidature réelle.

## 6. Architecture cible

Modèle conceptuel :

```
JOB
 ↓
DISTRIBUTION CAMPAIGN
 ↓
CHANNEL PUBLICATION
 ↓
TRACKING LINK / ATTRIBUTION
 ↓
ANALYTICS
```

Objets cibles :

### DistributionConnection
- id
- organizationId / recruiterId
- channel
- providerAccountId
- status
- permissions
- connectedAt
- expiresAt
- metadata

### DistributionCampaign
- id
- jobId
- source
- status
- createdBy
- scheduledAt
- publishedAt
- stoppedAt
- metadata

### ChannelPublication
- id
- campaignId
- channel
- externalPublicationId
- status
- contentVersion
- publishedAt
- updatedAt
- removedAt
- errorCode
- metadata

### TrackingLink
- id
- campaignId
- channelPublicationId
- token
- source
- createdAt
- metadata

États de publication cibles :

```
DRAFT
READY
AUTH_REQUIRED
PENDING
PUBLISHED
FAILED
EXPIRED
REMOVED
```

## 7. Synchronisation

Pour les canaux réellement intégrés, Jobly doit prévoir :
- publication ;
- mise à jour ;
- renouvellement si le canal le permet ;
- retrait/fermeture ;
- expiration ;
- gestion d'erreur ;
- reprise ;
- journalisation.

Une offre supprimée ou fermée dans Jobly ne doit pas continuer à être présentée comme active dans les canaux que Jobly contrôle.

## 8. Acquisition

La distribution multicanale devient une boucle d'acquisition :

**réseaux sociaux / communautés / partenaires → Jobly → installation ou ouverture → compte → candidature.**

Le principe est de faire de chaque publication une porte d'entrée vers Jobly, sans prétendre que chaque plateforme permet techniquement la même automatisation.

## 9. Gouvernance / anti-spam / droits

Le moteur doit respecter :
- conditions d'utilisation de chaque plateforme ;
- APIs officielles et scopes autorisés ;
- autorisations des comptes ;
- fréquence et limites de publication ;
- règles anti-spam ;
- droits de reproduction des offres externes ;
- attribution des sources ;
- retrait/expiration des offres ;
- protection des données ;
- consentement et permissions du recruteur.

**Aucune republication automatique d'une offre externe sans base d'autorisation suffisante.**

## 10. Priorité d'implémentation

Ordre recommandé :
1. modèle de données DistributionConnection / Campaign / Publication / TrackingLink ;
2. lien universel Jobly + reprise après installation ;
3. génération de contenu J’IA par canal ;
4. publication Jobly + tracking ;
5. Telegram / canaux compatibles ;
6. canaux Meta/LinkedIn/TikTok selon accès et autorisations réelles ;
7. Google Search / données structurées emploi ;
8. partenaires / communautés / médias ;
9. analytics complet du funnel ;
10. synchronisation update/close/expire ;
11. tests E2E ;
12. validation réelle avant production.

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE — NON CODÉ / NON TESTÉ / NON VALIDÉ / NON DÉPLOYÉ**

Cette capacité devient une brique stratégique du Career OS sous le nom **Jobly Distribution / Jobly Reach**.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**

Aucun déploiement Vercel n'est déclenché par ce checkpoint.


## MISE À JOUR — 26/09/2026 — TALENT / DISCOVERY CORRECTIVE PASS

### Bloc A — Talent / offres
- Retour rapide : après le franchissement réel de la 20e offre, une flèche flottante transparente/floue et discrète apparaît ; clic → retour au début de la surface des offres.
- Suppression de la duplication du flux : le bloc « Vos meilleurs offres » et la liste générale ne se chevauchent plus.
- « Offres » / « J’IA se charge de tout » conservés comme intitulés de référence.
- « Les offres qui vous correspondent » conserve le seuil ≥ 50 %.
- Compteur : « X offres disponibles aujourd’hui », calculé sur le volume réellement chargé.
- Recherche : bouton/icône de recherche intégré dans la grille.
- « Voir l’offre » reste présent sur chaque offre de la liste générale, pas comme CTA textuel dans les meilleurs offres.
- « Actualiser les offres » reste le CTA principal de rafraîchissement et son état de chargement est visible.
- Détail offre : ajout du CTA « Adapter votre CV pour cette candidature » vers /cv?mode=adapt&jobId=...&source=....
- Description : nettoyage HTML, retours à la ligne, puces, espaces et correction des encodages UTF-8 mal décodés.
- Matching : les critères sont activés selon les attentes détectées dans l’offre ; une langue ne pèse sur le score que lorsqu’elle constitue une exigence explicite. Les données absentes restent UNKNOWN / Non renseigné et ne sont pas interprétées comme une absence.

### Entreprises / identité
- Le flux consomme le nom réel de l’entreprise quand il est disponible.
- La fiche entreprise recherche en priorité Google Places / Google Maps lorsque la clé Google Places est configurée, puis le site officiel et Google Actualités.
- La fiche peut afficher : adresse, géolocalisation, téléphone, site, domaine d’activité, statut/avis et actualités ; lorsqu’aucune donnée exploitable n’est trouvée : « Aucune donnée disponible ».
- Résolution logo renforcée : domaine/site officiel → proxy favicon same-origin ; fallback Logo.dev si le token est configuré ; fallback initiales si aucun logo fiable n’est disponible.

### Bloc B — Discovery / JobsPipe
- discover-jobs Edge Function : version 17 ACTIVE.
- Correction de déploiement : suppression de la dépendance RSS deno.land/std@0.224.0/xml/mod.ts qui empêchait le bundling de la fonction ; parsing RSS natif conservé.
- Enrichissement entreprise : conservation du site web lorsque fourni par une source et alimentation de Company.website / Company.logoUrl lorsque possible.
- Normalisation des descriptions appliquée avant stockage.
- Sources/API étudiées le 26/09 : MinaJobs RSS, Techmap Job Postings API/RSS, JobsPipe API, Jooble REST API, ainsi que Joblinca Developer API public. Les clés/conditions d'accès restent à configurer avant de déclarer une ingestion réelle.

### Déploiement Vercel
- Aucun déploiement Vercel manuel n’a été lancé pendant cette passe.
- Le verrou Git de déploiement automatique reste en place ; les modifications GitHub sont donc CODÉES, mais pas déclarées DEPLOYÉES sur Vercel.

### Discipline de vérité
CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ : les modifications ci-dessus sont CODÉES ; discover-jobs est aussi DÉPLOYÉ sur Supabase v17. La validation production de /jobs sur téléphone et le prochain build Vercel restent à effectuer avec autorisation de déploiement.

## CHECKPOINT 26/09/2026 — LOGOS LOGO.DEV / BUILD VERCEL

### Correction Logo.dev
- Nom de variable serveur retenu : **LOGO_DEV_SECRET_KEY**.
- La clé secrète n'est pas exposée côté navigateur.
- `app/api/company-logo/route.ts` utilise désormais `LOGO_DEV_SECRET_KEY`.
- `components/CompanyLogo.tsx` demande d'abord la résolution serveur Logo.dev.
- Cache logo client versionné en **v6** afin d'éviter qu'un ancien fallback bloque une nouvelle résolution.
- Les fallbacks favicon/proxy restent disponibles si Logo.dev ne retourne pas de résultat.

### État
**🟦 CODÉ — en attente de validation Vercel/runtime.**

### Déploiement
Le prochain déploiement Vercel doit couvrir l'état complet de `main` au moment du build, notamment :
- correction Logo.dev ;
- Bloc A Talent / Offres / matching ;
- Bloc B Discovery / JobsPipe / `discover-jobs v17` ;
- corrections TypeScript/build déjà intégrées ;
- documentation mise à jour.

**Aucun élément n'est déclaré VALIDÉ ou DÉPLOYÉ avant vérification réelle du build et du runtime.**

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 27/09/2026 — UX DÉTAIL D'OFFRE — « L'OFFRE DOIT RESPIRER »

## Décision produit figée

Lorsqu'un Talent clique sur **« Voir l'offre »**, Jobly doit afficher une page de détail d'offre **aérée, lisible et structurée**, et non un bloc de texte compact.

La référence d'intention UX fournie le 27/09/2026 montre une annonce classique organisée en sections avec des espacements suffisants. Jobly doit reprendre ce principe de **respiration et de hiérarchie**, sans copier le design du site de référence.

## Structure cible

### 1. En-tête de l'offre
- intitulé du poste clairement dominant ;
- nom et logo de l'entreprise lorsque disponibles ;
- localisation ;
- type de contrat ;
- modalités pertinentes (présentiel, hybride, remote) lorsqu'elles sont connues ;
- date/statut lorsque pertinent ;
- CTA **Postuler** clairement identifiable.

### 2. Résumé rapide

Les informations essentielles doivent être présentées sous forme de blocs/pills espacés, par exemple :

`📍 Localisation` · `💼 Contrat` · `🏢 Modalité` · `💰 Rémunération`

Ne pas compresser ces informations dans un paragraphe.

### 3. Description du poste

La description doit être nettoyée et structurée :
- paragraphes courts ;
- retours à la ligne conservés ;
- listes à puces réellement affichées comme listes ;
- espaces verticaux entre les idées ;
- encodage UTF-8 correctement rendu ;
- aucun long bloc HTML brut ou texte fusionné.

### 4. Missions principales

Section dédiée avec une mission par ligne/bloc :

- Mission 1
- Mission 2
- Mission 3
- Mission 4

Chaque élément doit rester visuellement identifiable.

### 5. Profil recherché

Section séparée avec, lorsque disponibles :
- formation ;
- expérience ;
- compétences ;
- langues ;
- qualités/aptitudes ;
- autres exigences explicites.

Les informations absentes de l'offre ne doivent pas être inventées.

### 6. Ce que l'entreprise propose

Section distincte pour :
- avantages ;
- environnement ;
- évolution ;
- rémunération ;
- conditions particulières,
uniquement lorsque l'information est réellement disponible.

### 7. Candidature

Bloc final clairement séparé :
- mode de candidature ;
- pièces demandées ;
- date limite si elle existe ;
- source/canal lorsque pertinent ;
- CTA **Postuler maintenant**.

## Règle de densité

> **1 idée = 1 bloc visuel.**
>
> **1 bloc = suffisamment d'espace autour.**

Éviter les séquences compactes du type :
« Mission 1 - Mission 2 - Mission 3 - Profil - expérience - formation - compétences... »

Le détail d'offre doit privilégier :
- respiration ;
- hiérarchie ;
- lisibilité mobile ;
- scannabilité ;
- séparation nette des sections ;
- CTA visibles sans rendre la page agressive.

## Direction visuelle Jobly

Le détail doit rester cohérent avec le Design System Jobly :
- Poppins ;
- identité Jobly ;
- cartes et surfaces propres ;
- espaces généreux ;
- hiérarchie typographique claire ;
- responsive mobile/desktop ;
- J’IA peut accompagner discrètement le parcours sans masquer le contenu de l'offre.

**La capture MinaJobs fournie le 27/09/2026 sert uniquement de référence de densité/respiration et de structure éditoriale, pas de référence graphique à reproduire.**

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE — 27/09/2026**

Cette décision concerne d'abord la **présentation du détail d'offre**. Elle n'est pas déclarée CODÉE, TESTÉE, VALIDÉE ou DÉPLOYÉE tant que l'UI réelle, les contenus provenant des différentes sources, le responsive mobile et le parcours « Voir l'offre → Postuler » n'ont pas été vérifiés.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 28/09/2026 — IDENTITÉ VISUELLE JOBLY — ASSETS OFFICIELS FOURNIS

## Décision figée
Les trois fichiers fournis dans **Logo 1.zip** constituent la référence officielle :
- `IMG-20260928-WA6821.jpg` — variante logo/wordmark ;
- `IMG-20260928-WA1495.jpg` — variante logo/wordmark ;
- `IMG-20260928-WA9815.jpg` — icône de l'application.

## Règle d'intégration
- Remplacer les anciens assets/logo Jobly par ces assets officiels.
- `public/jobly-logo-reference.jpg` est l'ancien asset actuellement référencé par `components/JoblyLogo.tsx` et doit être remplacé lors de l'intégration effective.
- L'icône officielle doit devenir la référence de l'icône applicative/PWA lorsque les métadonnées concernées sont présentes.
- Ne pas recréer, redessiner ou substituer le logo avec un autre visuel.

## État de vérité
**🟨 REÇU / IDENTIFIÉ — INTÉGRATION GITHUB EN ATTENTE DU BINAIRE ACCESSIBLE.**

Le dépôt GitHub est accessible en écriture et l'ancien asset a été identifié. Au moment de cette passe, le ZIP original n'est plus monté dans l'espace d'exécution permettant de transmettre ses octets à GitHub ; aucune fausse substitution n'est donc effectuée.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 28/09/2026 — DEMANDES PERSISTANTES / BLOQUANTS DE CONTINUITÉ

> Objectif : empêcher la perte des demandes récurrentes qui font stagner le développement. Une demande n'est pas considérée comme terminée parce qu'un commit existe. Elle suit la chaîne CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.

## 1. Import de CV — session requise malgré une session active

### Demande persistante
Le Talent doit pouvoir importer son CV lorsqu'il est réellement connecté. Le message historique « connecte-toi avant d'importer ton CV » ne doit plus apparaître à tort.

### Exigence UX
Toute erreur utilisateur doit respecter la convention de notification Jobly : toast visible, court, non bloquant et accessible, et non un message incohérent ou différent du reste de l'application.

### Architecture attendue
- session Jobly/Supabase partagée ;
- vérification de l'expiration du token avant l'upload ;
- refresh si nécessaire ;
- retry unique après 401 ;
- PDF original conservé séparément des données structurées ;
- stockage privé du CV original ;
- extraction J’IA vers le profil structuré sans altérer le document source.

### État de vérité au 28/09/2026
**🟨 CODÉ — NON VALIDÉ EN PRODUCTION.**

Correctif actuel : commit ac395220f54632c86e28e912fd5a2d8ed4cc8bca.

À ne pas déclarer terminé avant :
1. déploiement Vercel autorisé par l'utilisateur ;
2. test réel avec une session active ;
3. import d'un PDF réel ;
4. vérification du toast ;
5. vérification du stockage privé et de l'extraction.

---

## 2. Récupération des offres — architecture à stabiliser

### Demande persistante
Le flux de récupération des offres ne doit plus produire une liste mélangeant emplois crédibles, concours, formations, annonces de recrutement insuffisamment documentées et snippets incomplets.

### Décision produit figée
**Jobly Offres = emplois réellement exploitables.**

Les contenus suivants restent conservés pour alimenter ultérieurement **Jobly Campus**, mais ne doivent pas apparaître dans la liste Offres :
- concours ;
- admissions/examens ;
- formations/certifications ;
- bourses/programmes assimilés ;
- recrutement générique sans poste identifiable ou description crédible ;
- annonces trop pauvres pour constituer une offre d'emploi exploitable.

### Architecture attendue
SOURCE → INGESTION → ENRICHISSEMENT → NETTOYAGE/NORMALISATION → CLASSIFICATION → CONTRÔLE D'ÉLIGIBILITÉ → STOCKAGE.
EMPLOI → JOBLY OFFRES.
CAMPUS / INSUFFISANT → conservé mais hors OFFRES.

L'enrichissement ne doit pas être contourné uniquement parce qu'une source fournit un objet structuré.

### Règle actuelle
Une découverte avec une description de moins de 180 caractères n'est pas éligible à Jobly Offres. Elle reste stockée avec RECRUTEMENT_INSUFFISANT lorsqu'elle ne peut pas être qualifiée de véritable emploi.

### État de vérité au 28/09/2026
**🟨 CODÉ + SUPABASE DÉPLOYÉ — VALIDATION PRODUCTION VERCEL/UI EN ATTENTE.**

Correctifs récents :
- 6544cb4abf22871ec83fd32410a939db2e44a5ac — enrichissement des listings structurés avant classification ;
- a86dea7afca18a22f38a2d0cedeb6174559e611e — exigence de description substantielle ;
- cdaa1ccfb8534157ab0a352762dbf48bc998c0f2 — renforcement de la gate d'éligibilité ;
- discover-jobs Supabase v24 ACTIVE.

À ne pas déclarer terminé avant :
1. vérifier le flux complet source → DB → API → /jobs ;
2. vérifier qu'aucun concours/formation/recrutement insuffisant ne remonte dans Offres ;
3. vérifier que les vrais emplois restent présents ;
4. vérifier le comportement mobile réel ;
5. conserver les contenus exclus pour Campus.

---

## 3. Détail d'une offre — lisibilité et structuration

### Demande persistante
Une offre ne doit plus être affichée sous forme de bloc de texte touffu, fusionné ou rempli de symboles.

### Exigence
Le détail doit respirer et séparer clairement :
- en-tête ;
- résumé ;
- description ;
- missions ;
- profil ;
- formation ;
- expérience ;
- compétences ;
- avantages ;
- candidature ;
- délai lorsque disponible.

Les informations absentes ne doivent jamais être inventées.

### État de vérité
Le correctif TypeScript de JobDetailSections a été intégré dans le code, mais la validation de production dépend du prochain build Vercel autorisé.

**🟨 CODÉ — NON VALIDÉ / NON DÉPLOYÉ EN PRODUCTION.**

---

## 4. Discipline de déploiement — règle persistante

**Ne jamais lancer un déploiement Vercel sans validation explicite de l'utilisateur.**

Un commit GitHub ne signifie pas que Vercel a construit, que le build TypeScript est passé, que le runtime est correct, que l'UI mobile est correcte ou que la fonctionnalité est validée.

La documentation doit toujours distinguer :
**CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**

---

## 5. Règle anti-stagnation

Lorsqu'une demande persistante réapparaît, ne pas repartir de zéro et ne pas refaire une micro-correction isolée sans vérifier l'architecture complète.

Pour toute correction importante :
1. identifier la cause structurelle ;
2. vérifier les fichiers et flux concernés ;
3. corriger le point d'architecture ;
4. tester ;
5. faire un commit clair ;
6. vérifier le build/runtime concerné ;
7. attendre la validation de déploiement ;
8. mettre à jour cette documentation.

Une fonctionnalité n'est pas « finie » parce qu'elle compile. Elle est finie lorsqu'elle est vérifiée dans le parcours réel.

---

## 6. Tableau de suivi des demandes qui ne doivent plus être perdues

| Demande persistante | État actuel | Blocage restant |
|---|---|---|
| Import CV sans faux « session requise » | 🟨 CODÉ | Déploiement + test réel |
| Toast CV conforme à la convention Jobly | 🟨 CODÉ | Validation production |
| Séparation CV original / profil structuré | 🟨 CODÉ | Test end-to-end |
| Offres = emplois crédibles uniquement | 🟨 CODÉ + Supabase v24 | Validation source → API → UI |
| Concours/formations hors Offres mais conservés pour Campus | 🟨 CODÉ | Vérification complète Campus/Offres |
| Recrutements insuffisants hors Offres | 🟨 CODÉ + backfill | Vérification des sources et faux positifs |
| Enrichissement des sources structurées | 🟨 CODÉ + Supabase v24 | Validation sur nouvelles découvertes |
| Détail d'offre aéré et structuré | 🟨 CODÉ | Build + validation UI réelle |
| Déploiement Vercel sans contournement du contrôle utilisateur | 🟢 RÈGLE FIGÉE | Respect permanent |

**Cette liste doit être mise à jour à chaque nouvelle résolution ou nouvelle demande persistante.**


# CHECKPOINT 01/10/2026 — BONUS J’IA FREE + ACCÈS CV PONCTUELS

## Décisions produit figées
- Talent **Free** : 30 crédits J’IA offerts une seule fois à l’inscription, non renouvelables.
- Le bonus est visible dans **Paramètres → Crédits J’IA**, avec crédit accordé et crédit restant.
- À la première ouverture du dashboard Talent, une notification Jobly accessible annonce le bonus et le crédit restant.
- CV ATS et CV Jobly optimisé : **500 FCFA / service / accès 2 h** pour Free. Pendant les 2 h, plusieurs optimisations/conversions et téléchargements du service payé sont permis ; à l’expiration, un nouveau paiement est requis.
- Start/Premium/Pro : opérations CV téléchargables incluses selon leurs droits.
- Les paiements CV sont des **paiements ponctuels**, jamais des abonnements.
- Le backend associe chaque paiement à son service CV et vérifie la fenêtre `paidAt + 2 h` côté serveur ; aucun contrôle d’accès critique n’est laissé au frontend.
- Aucun watermark n’est utilisé.

## État de vérité
**🟨 CODÉ + CONTRÔLÉ — NON DÉPLOYÉ / NON VALIDÉ PRODUCTION.**

Contrôles réalisés :
1. séparation des services `CV_ATS_DOWNLOAD` / `CV_OPTIMIZED_DOWNLOAD` pour empêcher la réutilisation croisée d’un paiement ;
2. fenêtre de 2 h vérifiée côté serveur à partir de `Payment.paidAt` ;
3. bonus Free accordé uniquement lors de la création du compte, avec état persistant `aiWelcomeCredits`, `aiWelcomeGrantedAt`, `aiWelcomeSeenAt` ;
4. quota Free consommé depuis la date d’octroi du bonus, sans renouvellement mensuel ;
5. notification première visite et affichage du solde dans les paramètres ;
6. migration Supabase appliquée au projet connecté, mais validation UI/runtime réelle reste dépendante du déploiement Vercel autorisé par l’utilisateur.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 01/10/2026 — CONTRÔLE PAR CONTRADICTION APRÈS INTÉGRATION CV

La passe de contrôle post-intégration a relevé et corrigé deux contradictions avant validation :
- le parseur des compétences CV utilisait une séquence échappée qui ne séparait pas correctement les retours à la ligne ; corrigé dans `app/api/talent/cv/export/route.ts` ;
- le PDF exporté ajoutait un pied de page « CV généré par JOBLY », incompatible avec la décision produit « aucun watermark » ; ce pied de page a été supprimé.

Contrôles croisés effectués :
- catalogue Talent : Free = 500 FCFA pour ATS et CV optimisé, Start/Premium/Pro = inclus ;
- paiements : `CV_ATS_DOWNLOAD` et `CV_OPTIMIZED_DOWNLOAD` sont isolés par service ;
- export serveur : montant, devise, utilisateur, absence d'abonnement, statut SUCCESSFUL, `paidAt + 2 h` et service exact sont contrôlés côté serveur ;
- schéma Supabase : les colonnes `feature` et `paidAt` existent et les colonnes du bonus J’IA sont présentes ;
- rôle utilisateur : le défaut DB reste TALENT pour les nouveaux comptes ;
- les alertes Supabase de sécurité observées sont des alertes préexistantes, principalement des tables volontairement service-only sous RLS et une extension `pg_net` en public, sans nouvelle alerte attribuable à cette fonctionnalité.

## État de vérité
**🟨 CODÉ + CONTRÔLÉ — PRÊT POUR BUILD/VALIDATION, NON DÉPLOYÉ.**

La validation runtime réelle et la validation UI restent à effectuer après un déploiement Vercel explicitement autorisé par l'utilisateur. Aucun déploiement n'a été lancé.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 01/10/2026 — CV IMPORT / NOTIFICATIONS / MODÈLES / BONUS RECRUTEUR

## Correctifs
- Erreur d'import CV « Operator doesn't exist » : la fonction SQL de réservation des crédits utilisait des types incompatibles entre `User.id` (text) et `AiUsage.userId` (uuid). La fonction garde désormais un paramètre UUID et caste explicitement `User.id`; l'ancienne surcharge ambiguë a été supprimée.
- Le contrôle Supabase de la fonction renvoie désormais correctement un refus avec le solde au lieu de l'erreur PostgreSQL.
- Les comptes Talent Free existants sans bonus ont reçu une seule fois 30 crédits de bienvenue.
- Recruteur Free : bonus de bienvenue de 30 crédits J’IA, solde accessible dans Paramètres et notification au premier dashboard.
- Notification Jobly : bulle locale, apparition douce, texte progressif caractère par caractère, explosion en particules visibles puis disparition à 5 secondes.
- CV importé : nom normalisé `CV_NomUtilisateur_Prenom_Mois_Année.pdf`, indépendant du nom du fichier source.
- Suppression du CV importé : poubelle rouge, suppression serveur du document original et nettoyage de l'état local.
- « Voir le CV » placé directement sous « Enregistrer », avec modèles gratuits et modèles Premium verrouillés jusqu'à l'abonnement ; la sélection modifie réellement le rendu de prévisualisation.
- Boutons : « Télécharger version ATS » et « Télécharger CV optimisé » sans afficher prix/durée ; ces informations restent dans l'interface de paiement après clic. « accès 2 h » est volontairement réduit visuellement dans cette interface.

## État de vérité
**🟨 CODÉ + CONTRÔLÉ — NON DÉPLOYÉ / NON VALIDÉ PRODUCTION.**

Contrôles : fonction SQL vérifiée directement sur Supabase sans écriture de crédit lors du test ; séparation paiement/CV conservée ; routes d'import et de stockage relues après correction ; aucun déploiement Vercel lancé.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 01/10/2026 — BONUS J’IA : 1 COMPTE = 1 BONUS

- Règle renforcée : un compte Jobly reçoit **30 crédits de bienvenue une seule fois**, soit comme **Talent**, soit comme **Recruteur**, jamais les deux.
- Le bonus est attaché au compte `User` via `aiWelcomeGrantedAt` ; il ne dépend pas d'un simple affichage côté interface.
- Une fonction PostgreSQL atomique verrouille la ligne du compte avant attribution et vérifie le rôle demandé. Un appel recruteur sur un compte Talent déjà doté de crédits est refusé sans nouvelle attribution, et inversement.
- Les routes Talent et Recruteur utilisent désormais cette garde serveur commune afin de fermer le contournement par appel direct d'API ou concurrence de requêtes.
- Vérification Supabase effectuée sur un compte Talent existant : appel avec le rôle `RECRUITER` → `granted=false`, solde inchangé à 30.

**État : 🟨 CODÉ + CONTRÔLÉ — NON DÉPLOYÉ / NON VALIDÉ PRODUCTION.**

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**
# CHECKPOINT 01/10/2026 — J’IA MASTER AUDIT / CEO & TRANSVERSAL SCOPE

## Correction du périmètre de référence

L’audit de continuité confirme que le chantier J’IA dépasse le Cognitive Core et l’Internet Brain. Le périmètre maître comprend également **J’IA CEO**, Business Intelligence, Growth Intelligence, Commercial Intelligence, Finance Intelligence, Market Intelligence, Operations Intelligence, Customer Intelligence et l’ensemble Career Intelligence.

| Chantier | État de vérité | Reste |
|---|---|---|
| Autonomie offline V10 | 🟢 Référence testée | Intégration runtime complète |
| Cognitive Core | 🟨 Codé / à valider runtime | Persistance réelle + E2E |
| Internet Brain V1 | 🟨 Codé / à valider | CI, sources, persistance, E2E |
| World Model | 🟨 Initial | Modèle riche + évolution |
| Policy Engine | 🟨 Initial | Intégration à tous les points d’action |
| Agent Runtime | 🟨 Initial | Tool Registry, exécution, vérification, rollback |
| Career Twin / Career Intelligence | 🟨 Initial | Gap, GPS, readiness, opportunity loop |
| Self Model | 🟨 Initial | Connexion aux états réels du runtime |
| **J’IA CEO** | 🔴 À construire/valider | CEO Core + décisions + mémoire institutionnelle |
| **Business Intelligence** | 🔴 À construire/valider | KPI + métriques + analyse |
| **Growth Intelligence** | 🔴 À construire/valider | Acquisition + expérimentation |
| **Commercial Intelligence** | 🔴 À construire/valider | Pipeline + prospects + conversion |
| **Finance Intelligence** | 🔴 À construire/valider | Rentabilité + scénarios + garde paiements |
| **Market Intelligence** | 🔴 À construire/valider | Veille + tendances + concurrence |
| **Operations Intelligence** | 🔴 À construire/valider | Santé opérationnelle + incidents |
| **Customer Intelligence** | 🔴 À construire/valider | Signaux utilisateurs + satisfaction |
| **CEO Cockpit** | 🔴 À construire/valider | KPI, alertes, prévisions, scénarios, actions |
| Event Bus cognitif | 🔴 À construire | Événements unifiés et traçables |
| Tool Registry | 🔴 À construire | Capacités/outils déclarés et contrôlés |
| Transversal Talent/Recruiter/Partner/Mobility/Community/Business/Admin | 🟨 Partiel | Contextualisation complète |
| UI/Voice/3D J’IA | 🟨 Partiel | E2E navigateur + mobile |
| E2E ultime | 🔴 | Internet → mémoire → décision → action → résultat → learning |

## Règle de continuité

Le chantier ne peut être déclaré terminé que lorsque le même cycle cognitif alimente les couches Career, CEO, Business, Growth, Commercial, Finance, Market, Operations et Customer, avec permissions, preuves, persistance, vérification et apprentissage.

**Aucun merge vers `main` et aucun déploiement Vercel sans validation explicite de l’utilisateur.**

---
# CHECKPOINT 01/10/2026 — J’IA CONTINUOUS EXECUTION / TRUTH UPDATE

| Composant | État après consolidation | Verdict |
|---|---|---|
| Policy Engine | niveau requis réellement comparé + guard paiement | 🟨 CODÉ / CI à valider |
| Event Bus | connecté à JiaEvent + IntelligenceTrace | 🟨 CODÉ / runtime à valider |
| Tool Registry | registre centralisé + Policy | 🟨 CODÉ / exécution à valider |
| Self Model | persistant dans jia_self_state | 🟨 CODÉ / runtime à valider |
| Unified Cognitive Runtime | boucle complète exposée | 🟨 CODÉ / E2E à valider |
| Brain utilisateur | branché sur le cycle unifié | 🟨 CODÉ / E2E à valider |
| Internet Brain | source Web commune pour le Brain | 🟨 CODÉ / hard mode à valider |
| Memory + Belief + World Model | signaux externes reliés aux trois | 🟨 CODÉ / persistance à valider |
| Prediction + Reflection | calibration + mémoire réflexive | 🟨 CODÉ / outcomes à valider |
| J’IA CEO | KPI + alertes + actions + risques + opportunités | 🟨 CODÉ / validation à poursuivre |
| CEO Cockpit | 7/30/90 + 9 couches transversales | 🟨 CODÉ / browser E2E à valider |
| Business / Growth / Commercial / Finance | métriques réelles reliées au socle CEO | 🟨 BASELINE / approfondissement analytique |
| Market Intelligence | interne + point d’entrée Internet Brain | 🟨 BASELINE / veille croisée à valider |
| Operations Intelligence | AiUsage + traces + approvals | 🟨 CODÉ / runtime à valider |
| Customer Intelligence | User + Application + JiaEvent | 🟨 BASELINE / signaux satisfaction à enrichir |
| Career Intelligence | Career Twin + Gap + Readiness + Next Best Action | 🟨 CODÉ / E2E à valider |
| Séparation CEO / Talent | route ADMIN dédiée + non-exposition utilisateur | 🟨 CODÉ / tests de fuite à valider |
| Architecture Gate | test de contradictions/invariants | 🟨 CODÉ / run CI en attente |
| Production | aucun merge/deploy effectué | ⚪ NON DÉPLOYÉ |

## Contradictions actives avant le vert final
1. Deux couches mémoire historiques existent encore ; le pont est en place mais le canonical read path doit être unifié.
2. Le runtime agent sait planifier/proposer/vérifier, mais l’exécution réelle de chaque outil doit encore être démontrée.
3. Les couches Market/Customer restent des baselines analytiques à enrichir.
4. Les migrations cognitives doivent être reproductibles sur un environnement neuf.
5. Les runs CI/Hard Mode/E2E doivent tous conclure sans échec critique.

Règle de vérité : présence de code ≠ validation. Échec = 🔴. Partiel/non vérifié = 🟨.

# CHECKPOINT 01/10/2026 — J’IA MASTER GATE / ÉTAT RÉEL

| Domaine | État | Preuve / reste |
|---|---|---|
| Cognitive Runtime USER | 🟨 | cycle unifié codé; runtime CI à valider |
| Cognitive Runtime ADMIN / CEO | 🟨 | même runtime, contexte isolé; E2E à valider |
| Memory read model | 🟨 | vue unifiée codée; migration non confirmée appliquée |
| Belief | 🟨 | persistance codée; données runtime encore à prouver |
| World Model | 🟨 | signaux externes reliés; couverture des entités/relations à enrichir |
| Prediction / Calibration | 🟨 | outcome → reflection → mémoire; série runtime non prouvée |
| Agent Runtime | 🟨 | plan + policy + actions sûres + verification |
| Tool Registry | 🟨 | registre + consentement + Policy |
| Event Bus | 🟨 | événements/traces corrélés; consommation événementielle avancée à poursuivre |
| Watcher | 🟨 | veille + ingestion + traces |
| Self Model | 🟨 | persistant; dépendance runtime à valider |
| Career Intelligence | 🟨 | Career Twin + gaps/readiness/next action |
| Recruiter Intelligence | 🟨 | funnel + ATS/readiness + stagnation |
| Partner Intelligence | 🟨 | KYC/agreement/location consent |
| Mobility Intelligence | 🟨 | coûts/distances/fit/status |
| CEO Intelligence | 🟨 | KPI + alertes + actions + risques/opportunités + 7/30/90 |
| Business Intelligence | 🟨 | données réelles reliées au snapshot CEO |
| Growth Intelligence | 🟨 | acquisition/candidatures; activation avancée à enrichir |
| Commercial Intelligence | 🟨 | subscriptions/recruiter jobs/commissions |
| Finance Intelligence | 🟨 | revenus/recurring/commissions; rentabilité bloquée sans coûts |
| Market Intelligence | 🟨 | Market Watch vérifié optionnel |
| Operations Intelligence | 🟨 | AiUsage + traces + approbations |
| Customer Intelligence | 🟨 | activité/candidatures/events; feedback satisfaction avancé à enrichir |
| Community / Campus | 🟨 | contexte événementiel partagé; modèle dédié non confirmé |
| UI / Voice / 3D | 🟨 | présence J’IA + fallback procédural; E2E visuel restant |
| Hard Mode | 🟨 | workflows présents; résultat final en attente |
| Master Gate | 🟨 | architecture/cognitive/internet/offline/lexicon; résultat final en attente |
| Database persistence | 🟨 | tables cognitives présentes + RLS; 0 ligne runtime sur environnement connecté |
| Security | 🟨 | server-only cognitive tables; payment guard; E2E sécurité restant |
| Production | ⚪ | aucun merge main / aucun déploiement |

### Condition de fin
Passage au vert uniquement après : CI complet, typecheck/build, intégration DB/migrations, E2E navigateur, scénarios d’échec, vérification des permissions, persistance réelle, ultimate loop et absence de contradiction critique.


# CHECKPOINT 01/10/2026 — J’IA CANONICAL MEMORY LOOP / CONTINUOUS EXECUTION

## Cause structurelle corrigée
Le contrôle post-audit a confirmé une contradiction réelle : `JiaContext` lisait déjà `jia_memory_unified`, mais la vue n’existait pas encore dans la base JOBLY-PROD, et le chemin comportemental continuait à écrire principalement dans l’ancien `JiaMemory`.

## Correction livrée sur la branche `feat/jia-internet-brain-20261001`
- `lib/jiaContext.ts` : suppression d’une référence inexistante `cognitiveMemoryResult` qui pouvait casser le build TypeScript.
- `lib/jia/cognitive.ts` : le snapshot cognitif lit désormais le modèle canonique `jia_memory_unified`, incluant mémoire historique + mémoire cognitive.
- `lib/jiaMemory.ts` : les événements comportementaux pertinents alimentent désormais aussi `jia_memory` via `remember()` ; le double système de lecture est donc fermé côté runtime.
- `test_jia_cognitive.py` : garde ajoutée pour empêcher la régression du chemin d’écriture canonique.

## Base JOBLY-PROD
La vue `public.jia_memory_unified` a été créée et vérifiée :
- vue présente ;
- 5 lignes actuellement visibles dans le modèle unifié ;
- SELECT refusé à `anon` ;
- SELECT refusé à `authenticated` ;
- SELECT autorisé à `service_role`.

## Preuve / état
- Commit de construction : `f5e926c52f3c4bcbcacec92eb8ad8a566fc3e5ff`.
- 1 commit d’avance par rapport au checkpoint précédent.
- Aucun merge vers `main`.
- Aucun déploiement Vercel lancé.
- Aucun build Vercel lancé.

## Verdict
**🟢 CORRIGÉ / INTÉGRÉ — VALIDATION CI/E2E encore requise.**

Ce checkpoint ferme un gap structurel de mémoire, mais ne permet pas encore de déclarer J’IA à 100 % : les preuves runtime/E2E, l’exécution réelle des outils, l’autonomie contrôlée, la présence 3D/voix et les gates de production restent obligatoires.


# CHECKPOINT 01/10/2026 — J’IA SECURITY CONTRADICTION / AI CREDIT RPC

## Contradiction détectée
L’audit Supabase a trouvé une fonction public.reserve_ai_credit(...) en SECURITY DEFINER avec le droit EXECUTE hérité de PUBLIC. La vérification interne auth.uid() ne protégeait donc pas correctement l’appel anonyme lorsque auth.uid() était NULL.

## Correction
- Révocation de EXECUTE à PUBLIC, anon et authenticated.
- EXECUTE conservé uniquement pour service_role, cohérent avec l’utilisation serveur du RPC.
- Migration versionnée ajoutée sur la branche : supabase/migrations/20261001020000_jia_harden_ai_credit_rpc_execute.sql.
- Vérification directe : anon_execute=false, authenticated_execute=false, service_execute=true.

## État
**🟢 CORRIGÉ + VÉRIFIÉ EN BASE.**

Les alertes Supabase restantes sont indépendantes de cette correction : tables service-only volontairement sans policies, pg_net dans public, protection des mots de passe compromis désactivée.

# RECRUTEMENT 360° V2 — ARCHIVÉ / FERMÉ — 02/10/2026

Le Recrutement 360° V2 est désormais **fermé comme chantier actif**.

- Les PR de travail Recrutement 360° encore ouvertes ont été clôturées : **#142, #143, #144, #145, #146, #147 et #148**.
- Aucun nouveau développement Recrutement 360° ne doit être lancé à partir de cet ancien checkpoint.
- Les spécifications, lots et décisions restent conservés dans `Statut.md` comme **historique de conception**.
- Cet historique ne constitue plus le registre du chantier courant et ne doit pas être interprété comme « prochaine étape ».

## Nouvelle gouvernance courante

- **Tâche active unique :** Career Journey 360 — validation runtime / intégration production.
- **Branche de travail de référence :** `feat/jia-career-journey-360-main-20261002`.
- **Point de départ :** code déjà présent, corrigé et réconcilié ; aucune reconstruction.
- **Objectif :** vérifier DB/migrations JOBLY-PROD, APIs, services, UI, runtime/E2E, puis corriger uniquement les écarts constatés.
- **État :** 🟨 CODÉ + CORRIGÉ + RÉCONCILIÉ — NON VALIDÉ RUNTIME / NON DÉPLOYÉ.
- **Déploiement :** aucun déploiement Vercel sans autorisation explicite.

## Périmètre de validation Career Journey 360

1. code existant ;
2. Prisma / migrations / schéma réel JOBLY-PROD ;
3. APIs et services ;
4. intégration UI ;
5. parcours runtime / E2E ;
6. permissions et RLS ;
7. persistance réelle ;
8. corrections ciblées ;
9. retests ;
10. mise à jour de `README.md` + `Statut.md`.

**Règle : CODÉ ≠ ACCESSIBLE ≠ CONNECTÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.**

# CHECKPOINT 02/10/2026 — CAREER JOURNEY 360 — CONTRÔLE DE CONFORMITÉ FINALISÉ

La passe de conformité code ↔ décisions validées a corrigé les écarts suivants :
- candidature recommandée directement lorsque l'analyse indique une préparation suffisante ;
- mission toujours proposée d'abord, puis explicitement acceptée avant progression ;
- transitions de mission serveur contrôlées ;
- rattachement des preuves limité aux ressources du compte courant ;
- politiques RLS de la migration séparées par opération, sans FOR ALL ;
- migration Prisma localisée et réconciliée avec le schéma de la branche.

**État de vérité : 🟨 CODÉ + CORRIGÉ + RÉCONCILIÉ — NON VALIDÉ RUNTIME / NON DÉPLOYÉ.**

JOBLY-PROD ne contient pas encore les tables Career* de Career Journey ; aucune migration de production n'a été exécutée pendant cette passe. Aucun merge vers main et aucun déploiement Vercel n'ont été effectués.


# CHECKPOINT 02/10/2026 — LOT TALENT MOBILITÉ MARCHÉ — CONSOLIDATION FINALE

## Décision produit
- Tous les Talents conservent l'accès aux offres locales et africaines.
- FREE : découverte/recherche de base.
- START : préparation multi-pays uniquement ; aucune activation de veille multi-pays.
- PREMIUM : activation de veille multi-pays + optimisation avancée.
- PRO : veille panafricaine + automatisation avancée.
- Aucun nouveau champ User/Profile de préférence pays n'est introduit.

## Implémentation consolidée
- Entitlements serveur centralisés dans `lib/talentMarketEntitlements.ts`.
- `/api/jobs?scope=countries&targetCountryCodes=CM,SN` contrôle le plan côté serveur.
- UI Talent : saisie de plusieurs codes pays, préparation multi-pays et demande d'activation de veille.
- `/api/jia/watch-subscriptions` refuse START/FREE pour l'activation et ne persiste pas la préparation START.
- Watcher existant réutilisé : aucune seconde mécanique de veille créée.
- Persistance `JiaWatchSubscription / JiaWatchRun / JiaWatchSnapshot`, idempotence par abonnement+créneau, snapshots hashés et historique FAILED.
- Intelligence B3 : SUPPRESS / DIGEST / NOTIFY / REVIEW, atténuation par contradiction, mémoire et notification in-app.
- Scheduler Vercel existant enrichi avec `/api/cron/jia-watch`.

## Correction de cohérence B3
Les champs d'intelligence écrits par `watchIntelligence.ts` sont maintenant présents dans Prisma et la migration de persistance :
`intelligenceDecision, relevanceScore, impactScore, noveltyScore, contradictionScore, notificationEligible, decisionReason, memoryId, evaluatedAt, notificationId`.

## Validation de livraison
- Aucun déploiement Vercel effectué.
- Migration Supabase versionnée dans le dépôt mais non appliquée à JOBLY-PROD pendant cette passe.
- Tests GitHub à exécuter après consolidation : typecheck, smoke B3.1, build et scénarios entitlement.
- Merge vers `main` effectué uniquement après passage des contrôles disponibles.


# CHECKPOINT 02/10/2026 — LOT TALENT MOBILITÉ — ÉTAT POST-MERGE

- PR #163 est fusionnée dans `main` par le commit `05fe542e1909c49df2060e16ff22749a8e4091af`.
- Les anciennes branches/PR de travail #156 et #162 ont été fermées comme superseded : leur contenu fonctionnel a été consolidé dans #163.
- Entitlements Talent, préparation multi-pays, activation Premium, veille panafricaine PRO, persistance Watcher et intelligence B3 sont présents sur `main`.
- Aucun déploiement Vercel n'a été lancé.
- La migration de veille est versionnée dans le dépôt mais n'a pas été appliquée à JOBLY-PROD pendant cette exécution.

## Validation CI réelle
- J'IA Master Continuous Gate : 🟢 SUCCESS
- J'IA Hard Mode : 🟢 SUCCESS
- J'IA Architecture 10-10 Gate : 🟢 SUCCESS
- J'IA Cognitive Core : 🟢 SUCCESS
- J'IA Internet Brain Hard Mode : 🟢 SUCCESS
- Jobly CI — Typecheck & Build : 🔴 FAILURE sur des erreurs préexistantes hors fichiers de ce chantier (Career Journey / Institution).
- Verify offer pipeline : 🔴 FAILURE sur le même socle de typecheck global ; le build a été sauté par le workflow.
- Le smoke B3 n'a pas été exécuté par ce workflow après l'échec typecheck.

**Vérité : 🟨 MERGÉ MAIN / INTÉGRÉ — VALIDATION GLOBALE NON VERTE.**
Le chantier est intégré dans `main`, mais ne doit pas être déclaré « totalement validé » tant que les erreurs CI globales et le smoke B3 n'ont pas été résolus/exécutés. Aucun déploiement n'a été effectué.


# CHECKPOINT 02/10/2026 — LOT TALENT MOBILITÉ MARCHÉ — CLÔTURE TECHNIQUE

- PR #163 : consolidation Talent Mobility + J’IA Watch déjà intégrée à `main`.
- PR #164 : correction des gates de validation intégrée à `main` par `11c3fd25fff41fb29ea8098884ffe8b5edb50560`.
- FREE : accès aux offres locales et africaines ; découverte/recherche de base.
- START : préparation multi-pays uniquement ; aucune veille multi-pays active.
- PREMIUM : veille multi-pays active + optimisation avancée.
- PRO : veille panafricaine + automatisation avancée.
- Entitlements : contrôlés côté serveur ; aucun contournement par payload/query attendu.
- Watcher : réutilisation de `JiaWatchSubscription/JiaWatchRun/JiaWatchSnapshot` et scheduler existant ; aucun second scheduler.
- Intelligence B3 : `SUPPRESS / DIGEST / NOTIFY / REVIEW` désormais exécutée après chaque run Watcher réussi et persistée sur `JiaWatchRun`.
- Schéma de veille JOBLY-PROD : `JiaWatchSubscription`, `JiaWatchRun`, `JiaWatchSnapshot` sont déjà présents et leurs colonnes B3 sont vérifiées ; aucune opération DDL n’a été exécutée pendant cette passe. La migration Prisma `20261002060000_jia_watch_persistence` reste versionnée dans le dépôt ; elle n’apparaît pas dans l’historique des migrations Supabase, ce qui est documenté comme un point de réconciliation et non comme une nouvelle migration à appliquer aveuglément.
- Typecheck : 🟢 SUCCESS.
- Build production : 🟢 SUCCESS.
- Smoke B3.1 : 🟢 SUCCESS (4/4 décisions + atténuation par contradiction).
- Gates J’IA Master / Architecture / Cognitive / Internet Brain / Hard Mode : 🟢 SUCCESS sur la validation finale.
- Offer pipeline verification : 🟢 SUCCESS sur la validation finale.
- Vercel : aucun déploiement manuel/production lancé ; le workflow de production est `workflow_dispatch` uniquement.
- État : **CODÉ → CONNECTÉ → TESTÉ → VALIDÉ techniquement → NON DÉPLOYÉ**.

# CHECKPOINT LOT G — CAREER BRAIN / CAREER OS — 02/10/2026

## État après passe d'implémentation

Lot G est désormais matérialisé comme une couche de lecture/orchestration au-dessus de Career Journey 360 — Architecture B. Aucun modèle Career parallèle n'a été introduit.

| Lot G | État | Preuve |
|---|---|---|
| G1 Brain Core | 🟢 CODÉ / RACCORDÉ | `lib/careerBrain.ts` + `lib/jiaContext.ts` |
| G2 Career Twin | 🟢 CODÉ comme vue calculée | `careerTwin` |
| G3 GPS / Gap | 🟢 RÉUTILISÉ | snapshot Journey |
| G4 Readiness | 🟢 RÉUTILISÉ | `latestReadiness` |
| G5 Opportunity | 🟡 PARTIEL | Career Radar + matching existants |
| G6 Learning / Interview / Application | 🟡 PARTIEL | contexte + outcomes applications |
| G7 Mobility | 🟡 À RACCORDER | moteur Mobility existant |
| G8 Companion J’IA | 🟢 RACCORDÉ | `lib/jiaContext.ts` + actions protégées |
| G9 Outcome / Review / Reassessment | 🟡 PARTIEL | reviews + action runs + applications agrégés |
| G10 Runtime / Production | ⏳ À VALIDER | aucune certification E2E/production sur cette branche |

## Nouvelle API

`GET /api/career-brain` fournit une vue unifiée et calculée de Career Journey, Career Twin, objectifs, missions, recommandations, preuves, portfolio, assessments, scénarios, reviews, outcomes J’IA et outcomes de candidatures.

Cette API est en lecture : elle ne crée pas de nouvelle source d'état et n'exécute pas d'action externe.

## Intégration J’IA

Le contexte J’IA consomme maintenant Career Brain. Les mécanismes existants de policy, consentement, Agent Action Runs et vérification sont conservés.

## Commits

- `dddef780` Career Brain context ;
- `472b6af8` J’IA → Architecture B ;
- `e4ff135e` API Career Brain ;
- `9243b78d` outcomes J’IA + applications ;
- `899310df` exposition API des outcomes.

**Branche de travail :** `feat/lot-g-career-brain-integration-20261002`.

## Règle de continuité

Le prochain travail doit connecter les briques existantes entre elles : Opportunity/Matching, Mobility, Learning, Interview, CV/Evidence et boucle Outcome → Review → Reassessment. Aucun nouveau Career State ne doit être créé.

**Vérité d'exécution :** CODÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.

# CHECKPOINT 02/10/2026 — RECRUTEMENT 360° — LOT 11 — LISTINGS OFFICIELS

## Périmètre consolidé
Le Lot 11 intègre désormais les listings officiels, leurs exports et leur surface publique versionnée.

### Backend / Supabase
- Consentement candidat pour la publication officielle.
- Bucket privé `recruitment-listings` et exports protégés.
- Liens publics versionnés avec étape/thème, expiration et révocation.
- Génération serveur protégée par rôle.
- Exports journalisés avec checksum, statut, dimensions et métadonnées.
- Bloc Jobly réinjecté côté serveur à chaque génération.
- Migrations Lot 11 et durcissement des grants présents dans le dépôt.

### Formats et surfaces
- PDF, XLSX, Web non indexé et JPEG vertical 1:2.
- Cascade JPEG et QR généré côté serveur.
- `/recruiter/listings` raccordé aux données réelles.
- Accès « Générer un listing officiel » depuis `/recruiter/jobs`.
- Consentement candidat et téléchargement PDF public versionné.

### Validation
- Le code et les migrations sont consolidés dans cette branche de travail.
- Les validations E2E/CI/runtime et la migration effective de JOBLY-PROD restent à exécuter avant toute certification de production.

**Règle : CODÉ ≠ ACCESSIBLE ≠ CONNECTÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.**
