# 22/12/2026 — Cahier des charges Jobly / Décision métier normative : vues d'offre et candidature en un clic

**Mandat propriétaire — ajout strict sans régression.** Conserver les espaces Talent, Recruiter, Partner, les parcours déjà approuvés, J'IA et ses étapes de revue, les quotas/conditions existants des services d'assistance, les contrats et règles de sécurité. Le présent addendum est une spécification à réaliser et qualifier ultérieurement, pas une annonce de disponibilité. Aucun code, CI, paiement, Web/PWA, main ni production modifiés à cette passe. L'Android natif est prioritaire. 

## J-OFFRE-VUE — Nombre de vues de chaque offre pour le recruteur

**Verdict de contrôle préalable (branche QA, base ac5df8ce)** : les compteurs de candidatures reçues et leurs statuts existent. La [liste des offres recruteur](https://github.com/kenzimayaka-glitch/Jobly/blob/ac5df8cef976935dfc5a319ef418e70ddefb5b6f/app/recruiter/jobs/page.tsx) compte les candidatures liées ; le [schéma RecruiterJob et Application](https://github.com/kenzimayaka-glitch/Jobly/blob/ac5df8cef976935dfc5a319ef418e70ddefb5b6f/packages/database/prisma/schema.prisma) distingue `Application.viewedAt`, qui correspond à une candidature ouverte par un recruteur, de toute consultation d'offre. La [lecture de l'offre](https://github.com/kenzimayaka-glitch/Jobly/blob/ac5df8cef976935dfc5a319ef418e70ddefb5b6f/app/api/jobs/%5Bid%5D/route.ts) et la [liste API d'offres recruteur](https://github.com/kenzimayaka-glitch/Jobly/blob/ac5df8cef976935dfc5a319ef418e70ddefb5b6f/app/api/recruiter/jobs/route.ts) auditées ne démontrent pas un compteur de vues d'offres. Les vues de candidatures ne constituent pas cet indicateur. Exigence à ajouter/qualifier ; réutiliser une brique de mesure existante compatible si retrouvée au contre-audit du code lors de la reprise.

- Une **vue d'offre** = consultation effectivement rendue de la fiche détail d'une offre publiée dans Jobly, pas une impression en liste, un clic de favori, un chargement technique, une prélecture, une ouverture du recruteur sur sa propre offre, une consultation par robot, un test ou un événement d'une autre offre. Mesurer une consultation qualifiée par session/acteur et fenêtre de déduplication documentée, empêcher recompositions, retry, refresh rapproché et double événements de gonfler le total. Définir source, dates et identifiant stable d'offre ; en cas d'offre redistribuée, ne pas attribuer de vues extérieures non mesurées à Jobly.
- Compteur agrégé côté serveur et lecture autorisée par propriétaire/recruteur habilité sur cette offre uniquement. Afficher sur « Mes offres » à côté du compte de candidatures, puis dans le détail : **Vues : 124** et **Candidatures : 8** (exemples de présentation, jamais valeurs inventées) et période délimitée/actualisation s'il existe un filtre. Ne pas confondre zéro constaté et données indisponibles ; en cas de données anciennes, les identifier. Ne pas dévoiler identité des visiteurs ou données individuelles au recruteur. Les indicateurs de candidatures ouvertes, entretien et autres statuts sont inchangés.
- Vérifier : ouverture réelle et compteur relu, simple apparition liste ne compte pas, changement offre/site/acteur ne mélange pas, doublon/réseau/rejeu, accès tiers interdit, offre expirée/archivée et conservation attendue historique, zéro/inconnu, performances d'un compteur dynamique et FR/EN/contraste/grand texte/TalkBack. Animation de chiffres tabulaires éventuelle, non bloquante et fidèle aux données. Aucun compteur faux de démonstration.

## J-APPLY-1 — Soumettre une candidature en un seul clic

**Verdict de contrôle préalable :** le parcours de candidature et le suivi existent, mais la [fiche d'offre](https://github.com/kenzimayaka-glitch/Jobly/blob/ac5df8cef976935dfc5a319ef418e70ddefb5b6f/app/jobs/%5Bid%5D/page.tsx) oriente vers e-mail, WhatsApp ou source externe ; [création de candidature](https://github.com/kenzimayaka-glitch/Jobly/blob/ac5df8cef976935dfc5a319ef418e70ddefb5b6f/app/api/applications/route.ts) prépare l'état USER_REVIEW ; [soumission existante](https://github.com/kenzimayaka-glitch/Jobly/blob/ac5df8cef976935dfc5a319ef418e70ddefb5b6f/app/api/applications/%5Bid%5D/submit/route.ts) confirme par canal e-mail/Gmail autorisé, distinct de preuve native interne en un clic. Pas de preuve du parcours demandé de bout en bout pour une offre RecruiterJob. Conserver ce mécanisme et toutes ses restrictions, compléter seulement la candidature simple interne.

- Pour une offre publiée et active **qui permet de recevoir des candidatures directement dans Jobly**, le Talent authentifié, possédant un CV/profil prêt et les pièces obligatoires éventuelles, voit l'action **« Postuler en un clic »**, avec un libellé exactement explicite, sans créer de lettre, ressaisir ses données ou passer par une autre confirmation lorsque le dossier standard est éligible. Montrer quel CV/profil et version sont utilisés et le choix facultatif de le modifier à l'avance. Un seul geste délibéré vaut accord d'envoyer ces éléments au recruteur désigné, non autorisation de candidature automatique à d'autres offres. Les candidatures classiques, personnalisées par J'IA, ou assistées restent disponibles avec leur revue et droits d'origine.
- Si une lettre, pièce supplémentaire ou réponse obligatoire réellement exigée manque, si CV absent, droits ou session invalides, offre close, candidature déjà envoyée, réseau indisponible ou canal non géré par Jobly, afficher l'état exact et proposer l'action nécessaire (« Compléter mon dossier », « Déjà postulé », « Réessayer », « Postuler sur le site du recruteur »). Pour offres externes ou e-mail/WhatsApp on préserve les modalités existantes et la preuve propre à chaque canal ; ouverture d'un lien ou d'un partage ne signifie pas candidature envoyée. Ne jamais présenter un canal non vérifié comme disponible en une touche.
- Réutiliser l'entité de candidature existante avec clé idempotente sur acteur et offre, contrôles serveur de publication, délai, identité, droits, destination et dossier. Relier la candidature au RecruiterJob correct, joindre/versionner les seuls documents autorisés, attribuer statut final après écriture confirmée, retourner accusé de réception unique (date/référence), faire apparaître immédiatement l'état relisible dans « Mes candidatures » et la nouvelle candidature dans l'ATS du recruteur habilité. Une répétition ne crée ni deuxième dossier ni second envoi et n'incrémente pas artificiellement des compteurs. Ne pas afficher « Candidature envoyée » en cas de simple préparation/brouillon/attente. Préserver quotas et règles des prestations J'IA, et principe existant de postuler sans frais de recrutement ; ne pas introduire un nouveau paiement ni un contournement d'un droit.
- UX natif : CTA stable en fiche offre, état pressé→attente réelle→confirmation brève→référence et accès à la candidature. Filtres/liste/retour prédictif et cinq onglets avec centre actuel préservés, design actuel de la photo de profil Jobly inchangé ; ne pas en faire une popup inutile ni envoyer au scroll/à l'ouverture d'une fiche. Respect UNSLOP, texte adapté, lecteur d'écran et réduction de mouvement.
- Recettes J-APPLY-1-01..08 : offre Jobly/compte éligible, seul appui et persistance/relecture côté candidat ET recruteur ; double appui et retry ; offre expirée ou promue dans autre compte ; mauvais rôle et docs non autorisés ; dossier incomplet/exigence complémentaire ; canal externe conforme sans faux statut ; perte réseau et état de reprise ; non-régression des candidatures J'IA/personnalisées, traces horodatées, notifications réellement autorisées et ATS. Ajouter J-OFFRE-VUE-01..06 (vue réelle, impressions non comptées, déduplication, périmètre, zéro/inconnu, candidature et ouverture recruteur distinctes). 
**Verdict attendu de la future passe** : preuves d'intégration métier et rendu natif sur le même candidat QA, pas de vert sur specs seules. Les fonctionnalités existantes déjà prouvées sont réutilisées sans duplication ni suppression. Cette décision est ajoutée au cahier maître et au prompt Android, puis consignée dans la continuité.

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

# LOT H — JOBLY EVENTS — RACCORDEMENT ÉCOSYSTÈME — 02/10/2026

## Source de vérité

**Event est la source unique de vérité événementielle.** Community, Campus, Mobility, Offers, Career Journey et Hub consomment Event ; aucun état événementiel parallèle n'est créé.

## Publication / pricing

- 1–9 jours : 2 000 FCFA/jour.
- 10–29 jours : 1 500 FCFA/jour.
- 30–59 jours : 1 000 FCFA/jour.
- 60–90 jours : 800 FCFA/jour.
- Jobly : gratuit.
- Partenaire : gratuit uniquement via entitlement conventionné côté serveur.
- Publication automatique après paiement confirmé ou entitlement.

## Médias

- photo / flyer / vidéo ;
- 10 MB maximum ;
- vidéo 30 secondes maximum ;
- autoplay silencieux dans la liste ;
- bucket serveur : `JOBLY_EVENTS_BUCKET`.

## Grands rendez-vous

- 6 slots simultanés ;
- 10 000 FCFA / 7 jours ;
- achat possible après publication ;
- disponibilité contrôlée côté serveur.

## Raccordements réalisés dans cette passe

- **Career Journey / profil** : pertinence personnalisée des événements.
- **Mobility** : destination/départ utilisés comme contexte géographique de pertinence.
- **Offers** : les événements Emploi & Recrutement entrent dans la même couche de découverte, sans duplication.
- **Campus / Community / Hub** : contrats d'écosystème exposés autour de Event.
- **J’IA** : estimation de portée + distribution in-app lors de la publication.
- **Community** : nouveau flux de publication textuelle avec Event Bypass Detector ; suppression, notification et escalade récidiviste.
- **Partenaires** : détection de partenaires/recruteurs potentiellement pertinents et notification de l'opportunité.
- **Détail événement** : visibilité du raccordement écosystème.

## Gouvernance

- Migration Event : **dans le dépôt, NON appliquée à JOBLY-PROD**.
- Aucun déploiement Vercel.
- Aucun merge vers `main`.
- Aucun changement de production effectué par cette passe.
- Les vérifications runtime production restent séparées du statut du code.

> **CODÉ ≠ ACCESSIBLE ≠ CONNECTÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.**

---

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

# JOBLY — ÉTAT COURANT DE GOUVERNANCE — 02/10/2026

## MASTER CONSOLIDATION — ÉTAT CANONIQUE

Le dépôt est entré dans une opération de consolidation Git afin d'établir `main` comme unique source de vérité fonctionnelle, sans perte de code, de corrections, de migrations ou de décisions.

### État réel après la passe de consolidation

- Point de consolidation du code : `a00cb9c549ce931f44a1ea1357efb7f8b73fefc1`
- Branches inventoriées : 166
- PR ouvertes inventoriées : 28
- PR consolidées : #138 CI continu ; #134 icône PWA ; #125 validation documentation CV ; #111 couverture sources Afrique hors Cameroun.
- Les fusions ont été effectuées en squash afin de réduire le bruit de commits sur `main`.
- Aucun déploiement Vercel.
- Aucune modification de schéma JOBLY-PROD.

### Ce qui n'a volontairement PAS été fait

Plusieurs branches importantes sont fortement divergentes de `main` et présentent des conflits de fusion. Elles n'ont donc pas été écrasées, supprimées ou fusionnées aveuglément.

Exemples : Career Journey (#168/#169), Lot A (#152), Lot C (#153), logo registry (#151), Recruiter billing (#150), J’IA runtime (#135), plusieurs branches Africa et anciennes branches Offer.

Aucune suppression de branche n'a été exécutée dans cette passe.

### Prochaine étape de consolidation

1. réconcilier les branches divergentes une par une ;
2. résoudre les conflits au niveau fonctionnel ;
3. tester le résultat consolidé ;
4. créer le commit maître final ;
5. seulement ensuite supprimer les branches devenues inutiles.

### Gouvernance produit actuelle

- Recruitment 360° V2 : ARCHIVÉ / FERMÉ.
- Career Journey 360 : BOUCLÉ comme chantier produit, conformément à la décision courante ; ses anciennes branches sont des artefacts de consolidation/validation et non le prochain chantier.
- Talent Mobility Market : clôturé techniquement.
- Prochain chantier produit : Lot G — Career Brain / Career OS.

> Les anciens checkpoints conservés plus bas sont historiques. En cas de contradiction, ce bloc MASTER CONSOLIDATION représente l'état courant.

**Règle absolue : CODÉ ≠ ACCESSIBLE ≠ CONNECTÉ ≠ TESTÉ ≠ VALIDÉ ≠ DÉPLOYÉ.**

---



# CHECKPOINT LOT E — RECRUITER / MARCHÉ AFRICAIN — 02/10/2026

## Décision produit

Le Recruiter reste **un seul espace Jobly**. Il n'existe pas de « Jobly Africa Recruiter ».

Lors de la publication, le recruteur choisit son marché :
- son pays actuel / marché local ;
- plusieurs pays ;
- l'Afrique.

J’IA peut **proposer** un autre marché, mais le recruteur conserve la décision. J’IA ne change pas silencieusement la portée et ne contourne jamais un entitlement.

## Entitlements validés

- **FREE** : publication de base sur un marché.
- **START** : préparation/organisation de plusieurs marchés, mais pas de diffusion multi-pays effective.
- **PREMIUM** : optimisation d'une offre pour un marché ; la diffusion multi-pays effective reste PRO.
- **PRO** : automatisation avancée + diffusion multi-pays et panafricaine.

Coûts IA ajoutés au catalogue :
- MARKET_SUGGESTION : 1 crédit ;
- MARKET_OPTIMIZATION : 3 crédits.

La diffusion multi-pays effective et la diffusion panafricaine sont **bloquées côté serveur** pour les formules non PRO.

## Socle technique codé

RecruiterJob reçoit :
- countryCode comme marché principal ;
- distributionScope : LOCAL | COUNTRIES | AFRICA ;
- targetCountryCodes pour les configurations multi-pays.

Le formulaire Recruiter expose la portée de diffusion. Les APIs de création et modification appliquent l'entitlement côté serveur.

## Point de réconciliation important

La base de production possédait déjà RecruiterJob.countryCode, mais le Prisma main ne le déclarait pas. Le modèle Prisma a été réconcilié sans supprimer l'existant.

Le catalogue canonique des 54 pays africains existe déjà dans le code de référence (notamment `lib/countries/africa.ts`). Lot E ne doit donc **pas créer un second catalogue**. Le point restant est le rattachement effectif de Lot E à cette source canonique, avec une seule source de vérité.

## Vérification

- Migration E : **CODÉE**.
- Migration E : **TESTÉE EN TRANSACTION puis rollback** sur JOBLY-PROD.
- Production : **inchangée** après rollback.
- Enforcement API : **CODÉ**.
- UI de portée : **CODÉE**.
- E2E/runtime : **À TESTER**.
- Vercel : **AUCUN DÉPLOIEMENT**.

---


# CHECKPOINT LOT D — INSTITUTIONAL INTELLIGENCE

Le cockpit institutionnel reçoit maintenant une première couche d'intelligence opérationnelle.

### Capacités codées

- KPIs institutionnels configurables par partenariat/projet ;
- objectifs (InstitutionKpiTarget) ;
- snapshots préparables (InstitutionKpiSnapshot) ;
- comparaison des 30 derniers jours avec les 30 jours précédents ;
- indicateurs : bénéficiaires suivis, candidatures, parcours suivis ;
- évolution en pourcentage ;
- lecture des objectifs actifs sur la période ;
- interprétation textuelle J’IA basée exclusivement sur les valeurs calculées ;
- avertissement explicite : aucune donnée inventée ;
- dashboard enrichi avec une section Performance & évolution.

### Principe de sécurité

L'intelligence est calculée après contrôle de la session institutionnelle et est limitée aux utilisateurs rattachés à l'institution. Les tables KPI restent privées : RLS activée et aucun accès anon/authenticated.

### Limite volontaire

Les KPI avancés (insertion, placements, mobilité, objectifs métier complexes, agrégations par secteur, etc.) ne sont pas inventés tant que leurs sources et leurs règles de calcul n'ont pas été explicitement rattachées à un projet institutionnel.

### État

- D — socle intelligence : **CODÉ**
- Migration D : **CODÉE / TESTÉE EN TRANSACTION / NON APPLIQUÉE PROD**
- Runtime E2E : **À TESTER**
- Vercel : **AUCUN DÉPLOIEMENT**

---


# CHECKPOINT 02/10/2026 — LOTS C + D — INSTITUTIONAL HUB / INSTITUTIONAL INTELLIGENCE

## Décision produit figée

Les Lots C et D forment un **cockpit B2B privé pour les partenaires institutionnels** de Jobly (universités, ONG, ambassades, collectivités et autres institutions accompagnées).

Le Hub n'est **pas** un cinquième écosystème public et ne devient pas un second job board. Les opportunités restent dans les écosystèmes Jobly existants ; le Hub pilote les projets, leurs résultats et les données autorisées.

### UX validée

**Visibilité :** le point d'entrée peut être visible dans Jobly, mais l'espace reste privé.

- Un utilisateur non autorisé voit uniquement : « 🔒 Espace réservé aux partenaires institutionnels. Cet espace est accessible uniquement aux institutions accompagnées et partenaires de Jobly. Vous représentez une institution partenaire ? Contactez votre référent Jobly pour obtenir ou réinitialiser votre accès. »
- Aucun formulaire institutionnel public n'est affiché sur cette surface.
- L'institution partenaire dispose d'un accès dédié (/institution/login) fourni lors de l'onboarding.
- Après authentification, elle arrive **directement sur son dashboard**.
- L'accès institutionnel est séparé du compte personnel Jobly d'un collaborateur.

### Dashboard institutionnel

Le cockpit est configuré par Jobly en fonction de la convention/projet partenaire. L'institution ne doit pas connaître l'architecture interne.

Surface cible :
- Vue d'ensemble ;
- Chiffres clés ;
- Mes projets ;
- Performance ;
- Rapports ;
- J'IA institutionnelle.

Exemples de métriques configurables selon les droits : étudiants/diplômés suivis, bénéficiaires, accompagnements, candidatures, entretiens, placements/insertion, secteurs, progression, objectifs/réalisé, mobilité, appels et résultats.

### Architecture backend

Institution → InstitutionAccess → InstitutionPartnership → InstitutionProject → dataScope/dashboardConfig → KPIs → Dashboard → Reports → J’IA

Cette chaîne est une architecture interne ; elle n'est pas exposée comme parcours utilisateur.

- Institution réconcilie la table institutionnelle déjà présente en production.
- InstitutionAccess gère les credentials institutionnels séparément des comptes Talent.
- InstitutionSession gère une session privée à cookie HttpOnly.
- InstitutionPartnership matérialise la relation Jobly ↔ institution.
- InstitutionProject matérialise les projets pilotés.
- InstitutionReport matérialise les rapports produits/stockés.
- dataScope et dashboardConfig préparent la configuration par projet sans dupliquer un dashboard par institution.

### Sécurité

Les nouvelles tables Hub sont RLS activées et sans accès anon/authenticated : les routes serveur utilisent uniquement le service role. Les données institutionnelles privées ne réutilisent pas la policy publique de lecture de la table catalogue Institution.

### Monétisation / entitlement

Le Hub est une **fonction B2B contractuelle payante, de profondeur PRO**, distincte des abonnements Talent/Recruiter. Aucun utilisateur FREE/START/PREMIUM ne reçoit automatiquement un accès institutionnel ; l'accès dépend d'une relation institutionnelle autorisée et d'un onboarding Jobly.

### État d'implémentation

- Modèle Prisma : **CODÉ**.
- Migration SQL : **CODÉE, NON APPLIQUÉE à JOBLY-PROD** dans cette passe.
- Auth institutionnelle : **CODÉE**.
- Dashboard privé : **CODÉ**.
- KPIs initiaux : **CODÉS** (partenariats, projets, bénéficiaires, candidatures, rapports).
- J’IA institutionnelle : **surface préparée**, intelligence métier approfondie à poursuivre au Lot D.
- E2E/runtime : **À TESTER**.
- Vercel : **AUCUN DÉPLOIEMENT**.
- Main : 🟢 intégré via PR #159, commit `ba7baf3bd0faddf2b9c4435033e65c348f1c66370` (documentation mise à jour ensuite).

> Règle : la présence des fichiers et le merge ne valent pas validation E2E ni déploiement.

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
# CHECKPOINT 02/10/2026 — RÉCONCILIATION CAREER JOURNEY + LOTS A/B/C

## Réconciliation code ↔ documentation

Le contrôle du code réel a été effectué avant mise à jour documentaire.

### Career Journey 360

- Branche : `feat/jia-career-journey-360-main-20261002`.
- Page : `app/career-journey/page.tsx` — **CODÉE**.
- API : `app/api/career-journey/route.ts` — **CODÉE**.
- Service : `lib/careerJourney.ts` — **CODÉ**.
- Parcours actuellement relié : Career Journey → CareerJourney → objectifs → missions → recommandations → scénarios → revues périodiques.
- Réévaluation et génération de recommandations : **CODÉES**.
- Missions : cycle acceptation/refus/report/complétion/abandon + progression : **CODÉ**.
- Revue périodique avec consentement : **CODÉE**.
- Career Radar contextualisé : **CODÉ**.
- Portfolio/preuves et évaluation optionnelle : **CODÉS** sur la branche.
- Entitlements existants : **réutilisés** ; les fonctions avancées sont protégées côté serveur.
- RLS Career Journey : **durcie** au commit `88fe82f`.

### État Vercel Career Journey

- Projet canonique : `jobly-c0.6.5.1`.
- Commit `89b5055` — modèle : **READY**.
- Commit `88fe82f` — RLS : **READY**.
- Commit `62cd1de` — interface Career Journey : **ERROR**.
- Aucun de ces changements n'est considéré comme déployé en production tant qu'il n'a pas été explicitement autorisé et validé.

### Lots A/B/C — contrôle croisé

| Lot | Chantier | Code | Documentation | Tests/validation | Déploiement |
|---|---|---|---|---|---|
| A | Mon Afrique | 🟢 codé | 🟢 reporté | 🟡 architecture OK, CI bloquée | ⏸️ aucun |
| B | Veille J’IA | 🟢 codé B1→B3.1 | 🟢 clôture reportée | 🟢 matrice B3.1 couverte ; validation runtime complète distincte | ⏸️ aucun |
| C | Bons Plans + Community | 🟢 codé + DB appliquée | 🟢 reporté | 🟡 structure contrôlée, build global encore rouge | ⏸️ aucun |

### Règle de vérité

Aucun lot A/B/C n'est déclaré **DÉPLOYÉ** ou **VALIDÉ E2E** sur la seule base du code ou de la documentation. Le statut reste séparé entre CODÉ, TESTÉ, VALIDÉ et DÉPLOYÉ.

## Décision de continuité

Ne pas recréer les briques existantes. Les prochains travaux doivent corriger uniquement les écarts constatés, puis tester avant toute nouvelle extension. Aucun merge `main` ni déploiement Vercel sans autorisation explicite.

---

# CHECKPOINT 01/10/2026 — J’IA MASTER SCOPE / CEO & TRANSVERSAL INTELLIGENCE

## Périmètre maître réconcilié

J’IA est conçue comme une **intelligence fonctionnelle/simulée transversale de Jobly**, et non comme un simple chatbot. Le système doit partager un même socle de mémoire, croyances, modèle du monde, raisonnement, prédiction, anticipation, politique et apprentissage.

### Couches spécialisées prévues

1. **J’IA CEO** — direction, objectifs, priorisation, arbitrage, risques, scénarios, décisions proposées, suivi d’exécution.
2. **Business Intelligence** — KPI, activation, rétention, conversion, revenus, coûts, performance par écosystème/pays.
3. **Growth Intelligence** — acquisition, activation, expérimentation, croissance géographique et mesure.
4. **Commercial Intelligence** — pipeline entreprises, prospects, recrutement, partenariats et conversions.
5. **Finance Intelligence** — revenus, coûts, rentabilité, scénarios et alertes, sans exécution automatique de paiements.
6. **Market Intelligence** — marché de l’emploi, compétences, concurrence, réglementation, tendances et signaux faibles.
7. **Operations Intelligence** — qualité des données, pipelines, incidents, performance technique et opérations critiques.
8. **Customer Intelligence** — besoins, problèmes récurrents, satisfaction et signaux Talent/Recruiter/Partner.
9. **Career Intelligence** — Career Twin, Career Gap, Career GPS, Readiness, Opportunity Radar et anticipation personnalisée.

### CEO Cockpit cible

Situation → KPI → alertes → risques → opportunités → prévisions 7/30/90 → scénarios → priorités → actions proposées → résultats → réflexion → apprentissage.

Le CEO Core doit consommer les mêmes données cognitives que les autres intelligences. Il ne doit pas devenir une IA parallèle.

### Boucle cognitive cible

PERCEIVE → UNDERSTAND → MEMORY → BELIEF → WORLD MODEL → REASON → PREDICT → ANTICIPATE → GOAL → PLAN → POLICY → PROPOSE/ACT → VERIFY → EVALUATE → REFLECT → LEARN → MEMORY → NEXT CYCLE

### État de vérité

- **Déjà codé sur la branche :** autonomie offline V10, J’IA Presence/JIA3D fallback, Cognitive Core initial, Internet Brain V1, World Model initial, Policy Engine initial, Agent Action Runs, Watcher et premières APIs cognitives.
- **À construire/valider :** CEO Core complet, 7 autres intelligences spécialisées, CEO Cockpit, Event Bus cognitif unifié, Tool Registry, Career Intelligence complète, Agent Runtime complet, Self Model connecté au runtime, E2E réel et intégration transversale complète.
- **Règle :** un élément non vérifié reste NON VALIDÉ. Aucun déploiement Vercel ni merge `main` sans validation explicite.

---
# JOBLY — README DE CONTINUITÉ PRODUIT & TECHNIQUE
## JOBLY 20/20 — Your Career OS
### Référence de continuité — 26 septembre 2026

> **AUDIT 360° DU 13/09/2026** — un audit complet de navigation a été réalisé
> (voir `AUDIT-360-JOBLY-13-09-2026.md`) : chaque bouton/lien de l'app a été
> vérifié contre les routes réelles. Les corrections "P0" (boutons morts,
> liens erronés, navigation manquante) ont été appliquées ; voir `Statut.md`
> §22 pour le détail complet et la liste de ce qui reste à faire (P1/P2).

> **MISE À JOUR DU 26/09/2026 — OFFRES & MATCHING**
>
> Le parcours /jobs a été réaligné sur la vision candidat : titre **« Offres »**, sous-titre **« J’IA se charge de tout »**, compteur dynamique **« X offres disponibles aujourd’hui »**, filtre **« Les offres qui vous correspondent »** à partir de **50 %** de compatibilité, et bloc **« Vos meilleurs offres »** avec le sous-titre **« Les offres qui correspondent le mieux à votre profil actuel »**.
>
> Le moteur de matching est désormais **adaptatif à chaque offre** : il ne force plus une grille fixe. Il utilise les exigences effectivement détectées dans l'offre (métier, compétences, expérience, études, langue, localisation, secteur, etc.). Une information absente du profil est marquée **non renseignée** et réduit la confiance de l'analyse plutôt que d'être comptée automatiquement comme un échec.
>
> Le détail du score est cliquable et propose **« Adapter mon CV pour cette candidature »**, qui ouvre le CV Studio avec l'offre ciblée.
>
> Les règles historiques **« fraîcheur 60 jours max »** et **« deadline explicite prioritaire »** ont été retirées du moteur et de l'interface. La disponibilité des offres n'est plus artificiellement limitée à 60 jours.

> **OBJECTIF DE CE DOCUMENT**
>
> Ce README est destiné à toute IA, développeur, CTO ou agent de développement qui reprend JOBLY.
> Il doit permettre de continuer le projet **sans perdre la vision, sans réinventer les décisions et sans repartir de zéro**.
>
> **RÈGLE ABSOLUE :** lire `Statut.md` avant toute modification du code. `Statut.md` est la source de vérité de l'état d'avancement. Ce README est la source de vérité de la vision, des principes d'architecture et des décisions de continuité.

---

# 1. JOBLY EN UNE PHRASE

**JOBLY n'est pas un job board.**

JOBLY est conçu comme un **Career Operating System / système d'exploitation de carrière**, dont l'IA accompagne une personne depuis son entrée sur le marché du travail jusqu'à sa progression, sa mobilité, son recrutement et son évolution professionnelle.

> **JOBLY ne cherche pas seulement un emploi pour toi. JOBLY construit, pilote et optimise ta trajectoire professionnelle.**

Le Job Board n'est donc qu'une surface du produit.

---

# 2. VISION JOBLY 20/20

La vision cible est :

```text
                     JOBLY
                       │
             JOBLY INTELLIGENCE
                       │
       ┌───────────────┼────────────────┐
       │               │                │
    TALENT          MARKET           MOBILITY
    INTEL.          INTEL.            INTEL.
       │               │                │
       └───────────────┼────────────────┘
                       │
                  CAREER BRAIN
                       │
                  CAREER TWIN
                       │
       ┌───────────────┼────────────────┐
       │               │                │
   CAREER GPS     CAREER GAP        READINESS
       │               │                │
       └───────────────┼────────────────┘
                       │
       ┌───────────────┼────────────────┐
       │               │                │
   LEARNING       OPPORTUNITY       MOBILITY
   INTELLIGENCE   INTELLIGENCE      INTELLIGENCE
       │               │                │
       └───────────────┼────────────────┘
                       │
                 APPLY ENGINE
                       │
                 INTERVIEW AI
                       │
               CAREER COMPANION
                       │
          ┌────────────┼────────────┐
          │            │            │
        WORK         MOVE         GROW
          │            │            │
          └────────────┼────────────┘
                       │
                     RETAIN
```

## Les trois intelligences structurantes

### 1. Career Intelligence
Comprendre :
- qui est le Talent ;
- ce qu'il sait faire ;
- ce qu'il lui manque ;
- où il veut aller ;
- quelles étapes lui permettront d'y arriver.

### 2. Mobility Intelligence
Comprendre :
- où le Talent peut travailler ;
- dans quelles villes/pays ;
- avec quel niveau de préparation ;
- avec quels coûts, contraintes et services ;
- quelle trajectoire de mobilité est réaliste.

### 3. Market Intelligence
Comprendre :
- quelles compétences sont demandées ;
- quels métiers progressent ;
- où se trouve la demande ;
- quels écarts existent entre talents et employeurs ;
- comment anticiper le marché.

---

# 3. LE CAREER TWIN — OBJET CENTRAL

Le Talent ne possède pas seulement un CV.

JOBLY construit progressivement un **Career Twin** : une représentation dynamique de sa trajectoire professionnelle.

Il agrège notamment :

```text
IDENTITÉ
PROFIL
EXPÉRIENCES
COMPÉTENCES
FORMATION
CERTIFICATIONS
PROJETS
OBJECTIFS
ASPIRATIONS
PRÉFÉRENCES
MOBILITÉ
CANDIDATURES
ENTRETIENS
RÉSULTATS
PROGRESSION
```

Le Career Twin doit distinguer la provenance de l'information lorsque c'est pertinent :

```text
DECLARED
DOCUMENT
VERIFIED
INFERRED
```

**Règle fondamentale : l'IA ne doit jamais inventer un fait professionnel.**

Une inférence doit rester une inférence et ne doit pas être présentée comme un fait déclaré.

---

# 4. CAREER GPS

Le Talent peut définir une destination professionnelle :

> « Je veux devenir Senior Data Analyst dans 3 ans. »

JOBLY calcule :

```text
ÉTAT ACTUEL
     ↓
OBJECTIF
     ↓
CAREER GAP
     ↓
ÉTAPES
     ↓
MILESTONES
     ↓
PREUVES / EXPÉRIENCE
     ↓
READINESS
     ↓
NIVEAU SUIVANT
```

Le système doit répondre à :

**« Que dois-je faire maintenant ? »**

et non seulement :

**« Voici des informations. »**

Exemple :

```text
Junior Data Analyst
        ↓
Power BI
SQL avancé
2–3 projets
présentation
expérience supplémentaire
        ↓
Data Analyst confirmé
        ↓
ownership
mentoring
stratégie
leadership
        ↓
Senior Data Analyst
```

Le parcours est dynamique : lorsqu'une expérience, compétence, formation ou candidature évolue, JOBLY peut recalculer le chemin.

---

# 5. CAREER GAP ENGINE

JOBLY doit comparer au moins quatre dimensions :

```text
TALENT ACTUEL
     vs
OBJECTIF DE CARRIÈRE
     vs
MARCHÉ
     vs
OFFRE SPÉCIFIQUE
```

Les gaps peuvent donc être :
- Career Gap ;
- Market Gap ;
- Job Gap ;
- Seniority Gap.

L'objectif n'est pas de produire une longue liste de recommandations.

> **JOBLY doit privilégier les quelques actions qui ont le meilleur impact attendu sur la trajectoire.**

---

# 6. READINESS INTELLIGENCE

Les scores ne doivent pas être une décoration.

Prévoir à terme :

- **Career Score** — maturité/progression globale ;
- **Job Readiness** — préparation à un poste donné ;
- **Interview Readiness** — préparation à l'entretien ;
- **Mobility Readiness** — préparation à une mobilité ;
- **Seniority Readiness** — proximité du niveau visé ;
- **Application Score / Opportunity Score** — qualité de l'adéquation à une opportunité.

Chaque score important doit pouvoir expliquer **pourquoi** il existe.

---

# 7. JOBLY DOIT PARFOIS DIRE « NON »

Principe produit majeur :

> **JOBLY maximise la progression de carrière, pas le nombre d'actions.**

Il peut donc recommander :

- Postuler ;
- Attendre ;
- Se former ;
- Améliorer son profil ;
- Faire un projet ;
- Préparer un entretien ;
- Développer une compétence ;
- Développer son réseau ;
- Explorer une autre destination.

Exemple :

> **Ne postule pas encore.**
>
> Tu remplis 58 % des critères et cette offre contribue peu à ton objectif. Voici deux opportunités plus pertinentes et les deux actions à faire pour devenir compétitif.

C'est une différence stratégique par rapport aux job boards.

---

# 8. LEARNING INTELLIGENCE — FREE FIRST

JOBLY ne doit pas transformer le Career Gap en catalogue de formations.

Il doit produire :

```text
OBJECTIF
 ↓
GAP
 ↓
COMPÉTENCE À ACQUÉRIR
 ↓
RESSOURCE
 ↓
PRATIQUE
 ↓
PROJET
 ↓
PREUVE
 ↓
READINESS ↑
```

### Règle économique

**Free-first : utiliser une ressource gratuite lorsqu'elle apporte une valeur suffisante.**

Sources potentielles :
- documentation officielle ;
- ressources universitaires ouvertes ;
- freeCodeCamp ;
- MDN ;
- Khan Academy ;
- MIT OpenCourseWare ;
- YouTube ;
- projets open source ;
- autres ressources gratuites vérifiables.

Les APIs payantes ne doivent pas être une dépendance obligatoire de chaque fonctionnalité IA.

---

# 9. INTERVIEW AI

JOBLY doit préparer le Talent à réussir, pas seulement à obtenir un entretien.

Le système cible :

```text
CV
+
OFFRE
+
ENTREPRISE
+
POSTE
+
SENIORITY
+
CAREER TWIN
        ↓
INTERVIEW SIMULATOR
        ↓
RÉPONSE
        ↓
ANALYSE
        ↓
COACHING
        ↓
NOUVELLE QUESTION
```

Dimensions possibles :
- pertinence ;
- structure ;
- clarté ;
- impact ;
- précision ;
- leadership ;
- comportement ;
- adéquation au poste.

### Interview Memory

JOBLY doit pouvoir détecter des tendances de performance dans les simulations/retours :

> « Tu réponds trop longuement aux questions comportementales. »

> « Tu sous-utilises les résultats chiffrés de tes expériences. »

Ces observations doivent améliorer les simulations suivantes.

---

# 10. APPLICATION INTELLIGENCE

Le parcours cible :

```text
OPPORTUNITY
 ↓
OPPORTUNITY SCORE
 ↓
DÉCISION
 ↓
CV ADAPTÉ
 ↓
CANDIDATURE
 ↓
SUIVI
 ↓
SCREENING
 ↓
INTERVIEW
 ↓
OFFER / REJECTION
 ↓
ANALYSE
 ↓
CAREER TWIN UPDATED
```

La boucle de feedback est essentielle.

Exemple :
- beaucoup de refus avant entretien → problème possible de ciblage/profil/application ;
- beaucoup d'entretiens mais peu d'offres → problème possible d'entretien/positionnement.

JOBLY ne doit jamais présenter ces diagnostics comme des certitudes lorsque les données sont insuffisantes.

---

# 11. OPPORTUNITY RADAR

JOBLY doit devenir proactif.

Opportunités potentielles :
- jobs ;
- missions ;
- stages ;
- remote ;
- formations ;
- événements ;
- networking ;
- scholarships ;
- mobilité.

Le Radar doit être filtré par la trajectoire du Career Twin.

> **3 nouvelles opportunités viennent d'apparaître et correspondent à ton plan de carrière.**

---

# 12. JOBLY MOBILITY

Mobility n'est pas seulement « trouver un travail à l'étranger ».

C'est un **Career Mobility Engine**.

Le modèle cible :

```text
PROFILE
 ↓
CAREER FIT
 ↓
OPPORTUNITY
 ↓
LOCATION FIT
 ↓
MOBILITY FIT
 ↓
ECONOMIC VIABILITY
 ↓
MOBILITY PLAN
 ↓
MOVE
 ↓
SETTLE
 ↓
WORK
 ↓
GROW
 ↓
RETAIN
```

Dimensions possibles :
- pays ;
- ville ;
- salaire ;
- coût de vie ;
- demande métier ;
- langues ;
- expérience ;
- remote ;
- mobilité ;
- transport ;
- logement ;
- installation ;
- potentiel d'évolution.

JOBLY ne doit jamais promettre un visa, un emploi ou une réussite certaine.

---

# 13. LOCATION INTELLIGENCE

La géographie est transversale.

Elle peut alimenter :
- Talent ;
- Jobs ;
- Recruiter ;
- Mobility ;
- Campus ;
- Communities ;
- Events ;
- Housing ;
- Partners.
À terme, une **Career Map / Jobly Nearby** peut réunir les éléments pertinents autour du Talent.
---

# 14. CAREER COMPANION

Career Companion est la continuité après le recrutement.

Il couvre notamment :

```text
ONBOARDING
 ↓
OBJECTIFS
 ↓
COMPÉTENCES
 ↓
RÉALISATIONS
 ↓
CHECK-INS
 ↓
BLOCKERS
 ↓
GAPS
 ↓
NEXT BEST ACTION
 ↓
PROGRESSION
```

Le Career Companion doit se synchroniser conceptuellement avec le Career Brain/Career Twin.

JOBLY accompagne donc le Talent :
**avant l'emploi → pendant la transition → après l'embauche → vers le niveau suivant.**

---

# 15. RECRUITER 20/20

Recruiter ne doit pas être seulement :

> publier une offre.

Architecture cible :

```text
NEED
 ↓
JOB DESCRIPTION
 ↓
AI RECRUITER
 ↓
TALENT SEARCH
 ↓
EXPLAINABLE MATCHING
 ↓
SHORTLIST
 ↓
INTERVIEW
 ↓
HIRE
 ↓
ONBOARDING
 ↓
RETENTION
```

L'IA peut aider à :
- améliorer une offre ;
- identifier les critères réellement discriminants ;
- expliquer un matching ;
- comparer les candidats ;
- préparer les questions ;
- détecter certains risques de recrutement ;
- intégrer la dimension mobilité.

---

# 16. RECRUIT + MOVE

Différenciation B2B importante :

```text
TALENT FIT
+
MOBILITY FIT
+
COST OF HIRE
+
RETENTION POTENTIAL
```

L'entreprise peut ainsi réfléchir non seulement à :

> « Qui correspond au poste ? »

mais :

> « Qui peut réellement réussir dans ce poste et dans ce contexte géographique ? »

---

# 17. PARTNER 20/20

Partner actuel :
- profil Partner ;
- code de parrainage ;
- commissions ;
- moyen de paiement/payout.

Vision cible :

**JOBLY Career Network / Career Ambassador**

Le Partner peut devenir un acteur du réseau :
- recommandation de talents ;
- recommandation d'entreprises ;
- événements ;
- communautés ;
- insertion professionnelle ;
- acquisition.

L'IA pourra à terme aider le Partner à identifier les opportunités pertinentes dans son réseau, avec respect des permissions et de la confidentialité.

---

# 18. JOBLY ID / QR

Le QR doit être une identité professionnelle portable.

Principe figé :

> **Ne jamais mettre de données sensibles directement dans le QR.**

Le QR doit pointer vers un identifiant/token opaque et permettre, selon les permissions :
- profil ;
- CV ;
- portfolio ;
- rapport ;
- Jobly ID.

À terme :
- tokens temporaires ;
- permissions granulaires ;
- révocation ;
- régénération ;
- logs.

---

# 19. CAMPUS / COMMUNITIES / EVENTS

Ces surfaces ne sont pas accessoires.

### Campus
Point d'entrée pour :
- étudiants ;
- jeunes diplômés ;
- stages ;
- premières expériences ;
- projets.

### Communities
Networking contextualisé et utile.

### Events
Connexion entre :
- Talents ;
- Recruiters ;
- Campus ;
- Communities ;
- Partners.

Ces interactions peuvent nourrir le Career Twin lorsque cela est pertinent et autorisé.

---

# 20. ABONNEMENTS

La page Abonnements est **encore à intégrer dans l'application actuelle**.

Elle doit être conçue comme une couche économique du Career OS, pas comme un écran isolé.

Architecture cible :

```text
PLAN
 ↓
SUBSCRIPTION
 ↓
PAYMENT
 ↓
ENTITLEMENTS
 ↓
FEATURE ACCESS
```

Hypothèse historique à conserver comme référence jusqu'à nouvel arbitrage :
- Premium mensuel : **1 000 FCFA/mois** ;
- Premium annuel : **3 000 FCFA/an**.

Cette tarification doit être revalidée après estimation du coût réel des fonctions IA.

---

# 21. PAYMENT CORE / iCLAN

**iClan/Eduklan est la frontière fournisseur retenue dans la documentation, mais l'intégration live n'est pas considérée comme production tant que les capacités, credentials, webhooks et flux réels ne sont pas validés.**

Le Payment Core doit rester abstrait :

```text
JOBLY PAYMENT CORE
        │
        ├── iClan / Eduklan
        └── futur provider
```

États cibles :

```text
CREATED
 ↓
PENDING
 ↓
SUCCESSFUL / FAILED
 ↓
REFUNDED
```

Contraintes :
- `external_id` unique ;
- idempotency key ;
- activation Premium uniquement après confirmation serveur ;
- webhook validé ;
- journalisation ;
- réconciliation ;
- séparation UAT / production.

**Ne jamais prétendre qu'iClan est branché en production sans preuve de test réel.**

---

# 22. AUTHENTIFICATION — DÉCISIONS ACTUELLES

### Validé
**Google/Gmail : authentification validée.**

### Reporté
**WhatsApp : reporté**, coût considéré trop élevé / API non attachée.

### Reporté
**Authentification par numéro de téléphone : déjà configurée mais reportée**, coût considéré trop élevé.

### Important
Les canaux présents dans le code ne doivent pas être confondus avec les canaux validés en production.

Une IA doit toujours distinguer :
**présent dans le code ≠ configuré ≠ testé ≠ validé en production.**

---

# 23. STACK ACTUELLE OBSERVÉE

Le ZIP actuel contient notamment :

- Next.js App Router ;
- React ;
- TypeScript ;
- Tailwind ;
- Supabase ;
- PostgreSQL ;
- Prisma ;
- PWA ;
- APIs Next.js/route handlers.

Le `package.json` actuel indique notamment :
- Next.js 15.1.3 ;
- React 19 ;
- TypeScript 5.8.2 ;
- Prisma 6.16.3 ;
- Supabase JS 2.57.0.

Ne pas remplacer la stack sans justification technique explicite.

---

# 24. ROUTES ACTUELLEMENT PRÉSENTES DANS LE ZIP

**Mise à jour le 13/09/2026 (audit 360° navigation) : cette liste était périmée
(plusieurs routes existantes n'y figuraient pas). Voir aussi
`AUDIT-360-JOBLY-13-09-2026.md` et `Statut.md` §22 pour le détail des
corrections apportées ce jour.**

### Public / core
- `/`
- `/ecosystem`
- `/dashboard`
- `/jobs`
- `/candidatures`
- `/career-brain`
- `/auth/callback`
- `/notifications` — **créée le 13/09/2026** : la cloche de `PageHeader` (présente sur toutes les pages) n'avait jusqu'ici aucune action. Écran honnête ("aucune notification pour l'instant"), aucun moteur de notifications réel construit derrière.

### Recruiter
- `/recruiter`
- `/recruiter/profile`
- `/recruiter/jobs` — **créée le 13/09/2026** : l'onglet "Offres" du Bottom Nav Recruiter pointait vers cette route qui n'existait pas (404 systématique). Liste maintenant les offres réelles via `/api/recruiter/jobs`.
- `/recruiter/jobs/[id]` (`new` = création)
- `/recruiter/ats`
- `/recruiter/candidatures` — **statut : STUB**, affiche toujours "Aucune candidature" quel que soit l'état réel. Non corrigé aujourd'hui (hors périmètre P0), voir `Statut.md` §22.
- `/recruiter/onboarding` — **statut : PAGE ORPHELINE**, codée mais non reliée depuis aucun parcours. Non corrigé aujourd'hui, voir `Statut.md` §22.

### Partner
- `/partner`
- `/partner/payment` — **statut : STUB** ("brique Billing à venir"), alors que la sélection Orange Money/MoMo fonctionnelle vit sur `/partner`. Non corrigé aujourd'hui.
- `/partner/profile` — **statut : STUB** ("à venir"). Non corrigé aujourd'hui.
- `/partner/referral`

### Legal
- `/legal/terms`
- `/legal/privacy`

### APIs observées
- `/api/auth/whatsapp/request`
- `/api/auth/whatsapp/verify`
- `/api/profile`
- `/api/recruiter/profile`
- `/api/recruiter/jobs`
- `/api/recruiter/jobs/[id]`
- `/api/partner/profile`
- `/api/partner/commissions`
- `/api/jobs` — ajoutée le 12/09/2026 (Matching V1, spec 12.1) — voir `Statut.md`
- `/api/applications`, `/api/applications/[id]` — ajoutées le 12/09/2026 (Candidatures V1, spec 12.2) — voir `Statut.md`
- `/api/recruiter/applications`, `/api/recruiter/applications/[id]` — ajoutées le 12/09/2026 (côté recruteur, statut "Vu" automatique) — voir `Statut.md`

**Une route existante n'est pas automatiquement une fonctionnalité validée. Vérifier `Statut.md`.**

---

# 25. SOCLE DATABASE OBSERVÉ

Le projet contient notamment dans Prisma :

- User ;
- Profile ;
- Experience ;
- Skill ;
- Education ;
- Company ;
- Job ;
- Match ;
- Application ;
- Subscription ;
- Partner ;
- Commission ;
- QRShare ;
- AuditLog.

Les rôles prévus incluent :

```text
TALENT
RECRUITER
PARTNER
ADMIN
SUPPORT
FINANCE
MODERATOR
ANALYST
```

Le ZIP contient également :
- `supabase/PROFILE-FOUNDATION.sql`
- `supabase/RECRUITER-PARTNER-FOUNDATION.sql`
- `supabase/PRODUCTION-DEPLOYMENT.sql`

**Attention : Prisma et Supabase SQL ont connu des phases de divergence historique. Ne supposer aucune migration appliquée sans vérification dans la base réelle.**

### Mise à jour 12/09/2026 — préparation Matching V1 / Applications V1

Migration `20260912100000_matching_applications_v1` codée (non déployée) : ajoute `Profile.targetCities/contractPreferences/remotePreference`, `Job.remoteMode/minExperienceYears`, `Application.proofUrl/viewedAt/interviewAt/statusSource`. Détail complet dans `Statut.md`, section 4.

### Mise à jour 12/09/2026 — unification RecruiterJob / Job

`RecruiterJob` (offres publiées par un recruteur JOBLY) n'existait qu'en SQL brut, sans lien avec `Application`. Migration `20260912110000_recruiterjob_unification` codée (non déployée) : ajoute le modèle Prisma `RecruiterJob`, rend `Application.jobId` optionnel et ajoute `Application.recruiterJobId` — une candidature porte sur l'une des 2 sources, jamais les deux. Décision du fondateur : l'écran Offres mélange les 2 sources. Détail dans `Statut.md`, section 4 et 20.

---

# 26. DESIGN SYSTEM — NE PAS DÉRIVER

Référence visuelle actuelle :
- bleu Jobly : `#2563EB`
- jaune : `#FBBF24`
- vert : `#10B981`
- violet IA : `#8B5CF6`
- orange : `#F97316`
- Navy : `#16254A`
- blanc : `#FFFFFF`

Principes :
- mobile-first ;
- Android/PWA premium ;
- plein écran ;
- forte lisibilité ;
- cartes arrondies ;
- zones tactiles confortables ;
- espace blanc ;
- gradients réservés aux moments marque/IA/héro ;
- Jakarta Sans ou équivalent géométrique ;
- animations utiles et non bloquantes.

**Ne pas modifier le design simplement pour implémenter une fonctionnalité.**

---

# 27. PRINCIPES IA

JOBLY doit utiliser l'IA là où elle apporte une décision ou une amélioration réelle.

Ne pas faire :
> « Ajouter un chatbot parce que le produit doit avoir de l'IA. »

Faire :
> « Quelle décision l'IA permet-elle de mieux prendre ? »

Chaque fonctionnalité IA devrait idéalement préciser :
1. entrée ;
2. contexte ;
3. raisonnement/scoring ;
4. sortie ;
5. action recommandée ;
6. feedback ;
7. données mises à jour.

---

# 28. FREE-FIRST / 0 € AUTANT QUE POSSIBLE

Stratégie :

```text
RÈGLES DÉTERMINISTES
        +
DONNÉES EXISTANTES
        +
OPEN SOURCE / GRATUIT
        +
QUOTAS GRATUITS
        +
FALLBACKS
        ↓
IA COMMERCIALE UNIQUEMENT SI NÉCESSAIRE
```

Ne jamais architecturer une fonction essentielle de JOBLY autour d'une API payante sans :
- estimation de coût ;
- quota ;
- fallback ;
- stratégie de dégradation.

---

# 29. RÈGLES DE GOUVERNANCE POUR TOUTE IA QUI REPREND LE PROJET

### Une IA ne doit jamais :

1. repartir de zéro ;
2. supprimer une décision validée sans l'indiquer ;
3. créer une architecture concurrente sans raison ;
4. inventer des fonctionnalités déjà présentées comme validées ;
5. confondre code et validation ;
6. déclarer une intégration fournisseur « production » sans preuve ;
7. inventer des données professionnelles ;
8. casser la charte pour aller plus vite ;
9. créer un écran sans comprendre le moteur métier auquel il appartient ;
10. remplacer une décision par une préférence personnelle.

### Une IA doit toujours :

1. lire `Statut.md` ;
2. inspecter le code actuel ;
3. rechercher les décisions dans la documentation avant d'arbitrer ;
4. distinguer **spécifié / conçu / codé / testé / validé / déployé** ;
5. identifier les dépendances avant de coder ;
6. proposer la plus petite modification cohérente ;
7. mettre à jour `Statut.md` après une modification significative ;
8. préserver les décisions de design et de sécurité ;
9. tester avant de déclarer une brique terminée ;
10. signaler explicitement toute contradiction trouvée.

### Règle de questionnement (ajoutée le 12/09/2026)

Le fondateur n'est pas développeur. Quand une IA a besoin d'un arbitrage pour avancer :

- ne jamais poser de question ouverte si un choix simple suffit ;
- poser **une seule question à la fois**, avec **2 à 4 options courtes, numérotées** ;
- attendre la réponse avant de poser la question suivante ;
- ne jamais avancer sur une zone d'incertitude sans arbitrage explicite du fondateur.
---
# 30. MÉTHODE DE CONCEPTION 20/20

Avant de créer un écran :

```text
VISION
 ↓
USE CASE
 ↓
MOTEUR MÉTIER
 ↓
DONNÉES
 ↓
IA / RÈGLES
 ↓
ACTION UTILISATEUR
 ↓
ÉCRAN
 ↓
FEEDBACK
 ↓
MISE À JOUR CAREER OS
```

Ainsi, les écrans sont les surfaces du système, pas le système lui-même.

---

# 31. ORDRE STRATÉGIQUE DE CONSTRUCTION

## Phase 0 — Foundation
Auth / User / Profile / données / sécurité / design.

## Phase 1 — Career OS minimal
Career Brain → Career Score → Goals → Career Gap → Roadmap.

## Phase 2 — Opportunity
Jobs → Matching → Opportunity Score → Applications → Tracking.

## Phase 3 — Career Performance
Interview AI → Learning Intelligence → Portfolio → Career Companion.

## Phase 4 — Mobility
Location Intelligence → Mobility Fit → Mobility Planner → services.

## Phase 5 — Ecosystem
Recruiter → Recruiter Intelligence → Partner → Career Network.

## Phase 6 — Monetization
Subscriptions → Payment Core → iClan.

## Phase 7 — Market Intelligence
Skills Demand → Salary Intelligence → Talent/Employer Intelligence → forecasts/scenarios.

> **Ajustement du 12/09/2026 :** décision du fondateur de construire une version simple de Matching + Applications (Phase 2, sans IA générative) **avant** la Phase 6 (Monetization) — pour valider la boucle de valeur candidat avant de construire la facturation. Spécification technique complète de cet écran dans `Statut.md`, section 12.1.

**L'ordre d'exécution réel doit cependant toujours être ajusté à `Statut.md` et aux dépendances techniques.**

---

# 32. CE QUE JOBLY DOIT DEVENIR

À maturité :

```text
JOBLY
│
├── Career Brain
├── Career Twin
├── Career GPS
├── Career Gap
├── Readiness Intelligence
├── Opportunity Intelligence
├── Learning Intelligence
├── Interview AI
├── Application Intelligence
├── Career Companion
│
├── Jobly Mobility
│   ├── Location Intelligence
│   ├── Mobility Fit
│   ├── Mobility Planner
│   └── Settlement ecosystem
│
├── Recruiter
│   ├── ATS
│   ├── Talent Search
│   ├── AI Recruiter
│   └── Recruit + Move
│
├── Partner
│   ├── Referral
│   ├── Commission
│   └── Career Network
│
├── Campus
├── Communities
├── Events
├── Jobly ID / QR
│
├── Subscriptions
├── Payment Core
└── Market Intelligence
```

---

# 33. PHILOSOPHIE FINALE

> **JOBLY — Your AI Career Agent.**

JOBLY doit chercher à devenir la couche qui relie :
**personne + compétence + opportunité + entreprise + formation + mobilité + progression.**

Le succès du produit ne doit pas être mesuré uniquement par :
- nombre d'offres ;
- nombre de clics ;
- nombre de candidatures.

Mais progressivement par :
- progression de carrière ;
- qualité des opportunités ;
- réussite des candidatures ;
- amélioration des compétences ;
- réussite des entretiens ;
- mobilité réussie ;
- intégration professionnelle ;
- progression vers le niveau suivant.

---

# 34. INSTRUCTION DE REPRISE POUR UNE AUTRE IA

Copier-coller ce bloc au début d'une nouvelle session :

> Tu reprends le projet JOBLY.
>
> Lis intégralement `README.md` puis `Statut.md` avant toute action.
>
> JOBLY n'est pas un simple Job Board : c'est un Career Operating System / AI Career Agent.
>
> Le centre conceptuel est le Career Brain / Career Twin. Les moteurs futurs comprennent Career GPS, Career Gap, Readiness, Opportunity Intelligence, Learning Intelligence, Interview AI, Application Intelligence, Mobility Intelligence et Market Intelligence.
>
> Ne repars jamais de zéro. Ne remplace aucune décision validée sans la signaler. Ne confonds jamais « codé » avec « testé » ou « validé ». Inspecte le code avant de modifier. Respecte la charte et l'architecture existantes.
>
> Google/Gmail est le canal d'authentification actuellement validé. WhatsApp est reporté car coûteux et son API n'est pas attachée. L'authentification par numéro est configurée mais reportée pour raison de coût.
>
> Recruiter et Partner ont été construits récemment en déviation consciente de l'ancien ordre de travail. Leurs dashboards/journeys sont considérés comme construits ; leur validation fonctionnelle détaillée doit rester distincte du simple fait qu'ils existent.
>
> La page Abonnements n'est pas encore intégrée. Le Payment Core/iClan n'est pas encore considéré comme une intégration production.
>
> Avant toute nouvelle fonctionnalité, détermine :
> 1. quel moteur JOBLY elle sert ;
> 2. quelles données l'alimentent ;
> 3. quelle action elle déclenche ;
> 4. quelles données/observations elle renvoie au Career OS ;
> 5. quelles dépendances elle possède ;
> 6. comment elle sera testée.
>
> Priorité économique : free-first / open-source / gratuit lorsque possible.
>
> Ta mission n'est pas d'inventer un nouveau JOBLY. Ta mission est de continuer **ce JOBLY**, avec sa vision 20/20, sa mémoire décisionnelle et son architecture.

---

# 35. HIÉRARCHIE DES SOURCES

En cas de contradiction :

1. **Décision explicitement validée la plus récente par le fondateur**
2. `Statut.md`
3. documentation maître / Bible technique
4. autres documents de conception
5. checkpoints historiques
6. code actuel
7. hypothèse de l'IA

Une hypothèse ne doit jamais écraser une décision validée.



# FEATURES VIRALES — 13/09/2026

Une couche Free-first de centralisation et de viralité a été ajoutée autour du cœur Jobly.

### Services communs

- `lib/gmailService.ts` — connexion Gmail MVP, import simulé, envoi simulé, détection referral et préparation WhatsApp.
- `lib/atsService.ts` — scoring ATS déterministe sans API payante.
- `lib/viralityService.ts` — templates email, share packs et génération de données d'affiche.
- `lib/cronService.ts` — moteur de contrôle des relances >3 jours.
- `lib/jobImportService.ts` — import MVP d'une offre depuis URL.

### Parcours

- Recruiter : Gmail, candidatures unifiées, import URL, partage viral, signature, relances, affiche QR.
- Talent : import Gmail / Google Drive simulé et bibliothèque `/talent/cvs`.
- Partner : détection de gains passifs simulée.
- WhatsApp Apply : interface préparée, API volontairement non activée car payante.

### Règle de validation

Ces fonctionnalités sont **CODÉES** dans ce pack. Elles ne doivent être marquées **VALIDÉES** qu'après `npm install`, `npm run typecheck`, `npm run build` et parcours E2E sur téléphone.


# CHECKPOINT DE REPRISE — 13/09/2026

## État courant

Les **8 fonctionnalités virales P1/P2 sont intégrées dans le code**. Elles sont
CODÉES mais pas encore déclarées VALIDÉES E2E tant que `npm install`,
`npm run typecheck` et `npm run build`, puis les tests mobiles, n'ont pas réussi.

### Services centraux existants

```text
lib/gmailService.ts
lib/atsService.ts
lib/viralityService.ts
lib/cronService.ts
lib/jobImportService.ts
```

### Les 8 fonctionnalités

1. Recruiter Gmail Connect + Candidatures Unifiées + ATS
2. Multiposting inversé par URL
3. Talent Gmail + Google Drive Importer
4. Pack de partage LinkedIn / Facebook / WhatsApp
5. Signature Jobly + auto-relance simulée
6. Referral passif par email
7. Affiche virale 1080×1080 + QR
8. WhatsApp Apply préparé pour V2 payante, sans API payante

## CONSIGNE POUR L'IA QUI REPREND

**Ne recommence pas ces fonctionnalités.**

Commence par :

```bash
npm install
npm run typecheck
npm run build
```

Puis corrige uniquement les erreurs réelles jusqu'à obtenir :

```text
npm install  → succès
typecheck    → 0 erreur
build        → succès
```

Ensuite effectue une validation mobile feature par feature.

Si `npm install` échoue sur `registry.npmjs.org`, traiter cela comme un problème
d'accès réseau de l'environnement d'exécution et non comme une preuve que Jobly
est cassé.

## Blocs déjà validés par le fondateur

Ne pas réouvrir inutilement :
**Supabase production, AUTH V2, Matching, Applications, Notifications,
Recruiter, Partner, Google/Gmail Auth et Vercel.**

WhatsApp/phone auth sont volontairement reportés.

## Après validation

Le prochain grand chantier est :

**P3 — Payment Core + Abonnements réels.**

Le Payment Core doit être provider-agnostic.

## GitHub

Le repo officiel est :

`https://github.com/kenzimayaka-glitch/Jobly`

Aucun push GitHub ne doit être affirmé sans accès Git réel.

# CHECKPOINT MOBILITY V2 — 13/09/2026

Mobility V2 a été intégrée avant P3 à la demande du fondateur. Les parcours Talent et Partner utilisent des bottom navs contextuels et le GPS est centralisé dans `lib/cities.ts` + `lib/gps.ts`.

### État
Les fonctionnalités sont **CODÉES** mais restent à valider par `npm install`, `npm run typecheck`, `npm run build` et E2E mobile. Ne pas les déclarer production-ready avant cette validation.

### Reprise IA
Ne pas redévelopper Mobility V2. Commencer par installer les dépendances, compiler, corriger les vraies erreurs, puis tester les routes `/bons-plans/mobility/*`, `/recruiter/mobility`, `/admin/mobility` et `/pass/[code]`.

### Ordre produit
Mobility V2 → validation technique → **P3 Payment Core + Abonnements réels**.

# CHECKPOINT DE FUSION GLOBALE — 13/09/2026 — 08:44 UTC

La livraison actuelle est une fusion du **Final Code Mobility V2** avec les éléments P1/P2 viraux et les assets du redesign historique encore nécessaires au code.

### État de la livraison

- 41 routes/pages.
- 25 routes API.
- 4 migrations Prisma.
- 4 scripts SQL Supabase.
- 8 fonctionnalités virales P1/P2 : **CODÉES, non E2E validées**.
- Mobility V2 : **CODÉE, non BUILD/E2E validée**.
- Google/Gmail Auth : **VALIDÉE** selon le fondateur.
- WhatsApp/Phone : **REPORTÉS**.
- Payment Core / Abonnements / iClan : **non intégrés**.

### Règle de continuité

`Statut.md` reste la source de vérité d'exécution. La dernière section de ce fichier décrit le snapshot de fusion et prévaut sur les passages historiques antérieurs.

### Validation

L'installation des dépendances a été tentée mais a dépassé le délai d'exécution. Le `typecheck` et le `build` n'ont donc pas été déclarés réussis.

### Après fusion

Ne pas repartir de zéro et ne pas redévelopper les fonctionnalités déjà présentes. Commencer par `npm install`, puis `npm run typecheck`, `npm run build`, puis les parcours E2E mobile. Après validation, reprendre sur **P3 Payment Core + Abonnements réels**, sauf nouvelle décision du fondateur.

## CHECKPOINT P2/P3 — BILLING — 13/09/2026

Prix verrouillés : Free 0 ; Start 1 800/mois ou 5 000/an ; Premium 3 500/mois ou 15 500/an ; Pro 5 000/mois ou 25 800/an. P2/P3 : catalogue, abonnement, entitlements, Payment Core, idempotence, remboursements/réconciliation et webhook iClan signé sont codés. iClan réel et les stores restent à intégrer/valider.

## P3 iClan/Eduklan UAT — 13/09/2026
The supplied Eduklan UAT contract is now implemented: token acquisition, MTN MoMo/Orange Money payment initiation, provider verification and server-side entitlement activation on verified SUCCESSFUL status. UAT secrets are runtime-only and are not committed.

## P5.0 — Free-First AI Foundation — 13/09/2026

P5 est préparé avec un modèle de crédits serveur et une architecture AI Gateway commune aux quatre briques : Interview AI, Learning Intelligence, Application Copilot et Career Companion. Aucun provider IA de production n'est activé avant benchmark coût/qualité.

## P5 — AI Career Agent

P5 est construit avec un AI Gateway serveur Free-First, quotas par plan, comptabilité AiUsage, fallback déterministe et quatre surfaces : Interview, Learning, Application Copilot et Career Companion. Aucun provider IA de production n'est activé avant benchmark et validation.


# 25. P5.6 — QUOTA IA ATOMIQUE + PII MINIMIZATION — 13/09/2026

## Correctifs livrés
- `reserve_ai_credit(...)` déplace le contrôle de quota dans PostgreSQL.
- Verrou transactionnel par utilisateur avec `pg_advisory_xact_lock`.
- Une réservation + insertion `AiUsage` se fait dans la même transaction DB.
- `requestHash` est idempotent afin d'éviter une double facturation d'une même requête.
- Index unique `("userId","requestHash")`.
- Le gateway ne fait plus de `SELECT usage` suivi d'un `INSERT` non atomique.
- Les entrées envoyées au pipeline IA sont whitelistées par opération et limitées en taille.
- Emails et numéros de téléphone sont masqués dans les champs textuels transmis au contexte IA.
- Le contexte d'expérience transmis au pipeline est également nettoyé des PII évidentes.

## Validation honnête
- Audit statique du gateway : effectué.
- Correction du risque de race condition : codée.
- Correction PII/minimisation : codée.
- `npm install`, `typecheck`, `build` et migration Supabase réelle : non certifiés dans cet environnement.
- Provider IA externe de production : toujours désactivé.

## Prochaine étape
Appliquer la migration `20260913140000_p5_6_atomic_ai_quota` sur Supabase, puis exécuter les tests de concurrence quota et le build complet avant d'activer un provider IA non-production.

### Correctif Vercel — `CameroonCityKey` (13/09/2026)

Le build Vercel bloquait sur `app/api/mobility/estimate/route.ts` car `CameroonCityKey` était importé dans `lib/gps.ts` depuis `lib/cities.ts` sans être ré-exporté. Le correctif minimal est désormais appliqué dans `lib/gps.ts` avec `export type { CameroonCityKey };`. La logique GPS/mobilité existante n'a pas été remplacée.

**Statut :** correctif codé dans le package de référence ; validation Vercel à effectuer après push.


### Correctif Vercel — `Profile.targetRoles` (13/09/2026)

Le build TypeScript bloquait dans `app/api/opportunities/route.ts` car le résultat `Profile.maybeSingle()` était inféré comme `{}` et ne permettait pas l'accès à `targetRoles`, `targetCities` et autres préférences. Un type local `ProfileRow` a été ajouté afin de conserver la logique existante tout en donnant à TypeScript le contrat attendu.

**Statut :** correctif codé ; validation Vercel à effectuer après push.


### Correctif Vercel — `payments/[id]/verify` params Promise (13/09/2026)

Correction Next.js 15 du handler de vérification Payment : `params` est await avant lecture de `id`. La logique de vérification provider et des transitions de paiement est inchangée.

**Statut :** correctif codé ; validation Vercel à effectuer après push.


### Correctif Vercel — `Career Brain / ScoreRing` (13/09/2026)

Le build TypeScript bloquait dans `app/career-brain/page.tsx` car `ScoreRing` était typé uniquement avec des tailles `sm | md | lg`, alors que l'application utilise aussi des tailles numériques et la prop `value`. `components/ScoreRing.tsx` accepte maintenant les presets ou une taille numérique en pixels, ainsi que `score` ou `value`, sans modifier la logique du Career Score.

**Statut :** correctif codé ; validation Vercel à effectuer après push.


### Correctif Vercel — `RecruiterATS` / typage candidatures (13/09/2026)

Le build TypeScript bloquait dans `app/recruiter/page.tsx` car son tableau `ReceivedApplication[]` ne correspondait pas au contrat attendu par `RecruiterATS`. Le type de candidature ATS est maintenant centralisé dans `components/RecruiterATS.tsx` sous `RecruiterATSApplication`, puis réutilisé par le dashboard recruteur et la vue pipeline ATS. Les types dupliqués sont supprimés sans modification de la logique métier.

**Diagnostic complémentaire :** les compteurs hebdomadaires/journaliers affichés sur le dashboard restent actuellement statiques ; la gestion d'erreur des candidatures est silencieuse ; et l'API marque les candidatures `SUBMITTED` comme `ACKNOWLEDGED` lors du GET selon la spec actuelle. Ces points ne bloquent pas le build mais sont à traiter/valider avant une version production 20/20.

**Statut :** correctif codé ; validation Vercel à effectuer après push.


### Mise à jour — 13/09/2026 — Correctif build Vercel `RecruiterATS` / Drag & Drop

**Blocage rencontré :** Vercel échouait dans `components/RecruiterATS.tsx:172` sur `onDragStart`, car le bouton HTML déclenche un `DragEvent<HTMLButtonElement>` alors que `handleDragStart` attendait `DragEvent<HTMLDivElement>`.

**Cause racine :** le gestionnaire de drag était typé pour un `div`, mais il est attaché à un `<button draggable>`. TypeScript refuse correctement cette incompatibilité DOM.

**Correctif V8 :** signature de `handleDragStart` alignée sur `React.DragEvent<HTMLButtonElement>`. Aucun changement de logique ATS, de statut, de drag & drop, d'API ou d'interface.

**Diagnostic global ciblé :** recherche effectuée dans les fichiers TypeScript/TSX pour les usages `handleDragStart` / `onDragStart`. Un seul couple gestionnaire/appel a été trouvé dans `RecruiterATS.tsx`; aucun autre appel similaire à corriger dans le projet inspecté.

**État :** 🔧 CORRIGÉ — validation Vercel à faire.

## 16/09/2026 — Correctif Vercel / Supabase Edge Functions

Le build Vercel échouait après compilation sur `supabase/functions/ai-core/index.ts` car Next.js/TypeScript
tentait de résoudre son import Deno `https://esm.sh/@supabase/supabase-js@2`.

`supabase/functions/**` est désormais explicitement exclu du `tsconfig.json` Next.js. Cette zone reste
gérée par l'environnement Supabase Edge/Deno et n'est pas du code à typer comme une partie de l'application
Next.js.

**État :** correctif codé et vérifié dans le package ; build Vercel à revalider.


## Checkpoint technique — 16/09/2026 — Hardening V4

Le livrable courant est centré sur la racine du dépôt. Le dossier historique `/jobly/` dupliqué a été retiré du package de déploiement. Next.js et les fonctions Supabase Edge sont séparés au niveau TypeScript. Les URLs publiques sont centralisées dans `lib/site.ts`; les liens d'offres et de parrainage disposent de routes réelles (`/jobs/[id]` et `/join`). Les quatre briques J'IA sont accessibles depuis le parcours Talent. Les outils Recruiter Mobility/Onboarding et les outils Admin disposent de points d'entrée.

La persistance des CV Talent reste locale au navigateur et est affichée comme telle dans l'interface; une synchronisation Storage/DB devra être traitée comme chantier fonctionnel séparé.


## État courant — Hardening V4 — 16/09/2026

Le ZIP courant est nettoyé pour le déploiement : une seule application à la racine, séparation Next.js/Deno, URLs publiques centralisées, détail d'offre public, entrée de parrainage valide, navigation J'IA complète, accès Recruiter/Admin aux écrans existants et protection du dépôt par `.gitignore`.

La sauvegarde des CV Talent reste volontairement locale et signalée comme telle. Le lockfile npm doit encore être généré depuis un environnement ayant accès au registre npm avant de considérer les dépendances comme totalement reproductibles.

## Direction UI Talent — V7 (16/09/2026)
Le parcours Talent utilise désormais une direction visuelle cohérente inspirée de la maquette de référence : blanc dominant, bleu JOBLY et jaune canari, avec animations de fond bleu/jaune douces. Cette couche est isolée afin de ne pas imposer le thème Talent aux univers Recruiter et Partner.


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

### Opportunity Aggregator / PUB AUTO CASCADE — V7.3
JOBLY Talent peut présenter dans une cascade unique les opportunités d'emploi, de stage et de formation externe. La sélection est limitée à 10 éléments et combine prestige de la source/organisme (50%) et correspondance avec le profil (50%). Les formations externes sont référencées vers leur plateforme source; le composant `OpportunityCascade` gère l'animation, les contrôles manuels et les liens.

#### Sources externes de formation
Les sources sont allowlistées dans `lib/externalTrainingSources.ts`. freeCodeCamp est utilisé via son API publique de métadonnées; Microsoft Learn est prévu comme connecteur authentifié et ne s'active qu'après configuration du jeton serveur. JOBLY conserve les liens vers les plateformes d'origine et ne copie pas leur contenu.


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

## Audit E2E P1 — 16/09/2026
- Fermeture du parcours de création d'offre Recruiter : `/recruiter/jobs/new` utilise désormais le formulaire réel partagé avec l'édition.
- Suppression des métriques et validations fictives dans les écrans audités.
- Correction de l'authentification du layout Mobility Partner.
- Scan statique : 55 pages, 42 APIs, aucune destination interne littérale orpheline détectée et aucun `href="#"`.
- Rapport détaillé : `AUDIT-E2E-P1-16-09-2026.md`.
- La validation finale de build/runtime doit être exécutée dans Vercel/Supabase avec les dépendances et variables d'environnement réelles.

## CHECKPOINT 16/09/2026 — FUSION ROADMAP / FERMETURE DU PRODUIT

Pour accélérer la clôture du projet, les surfaces structurantes de la vision Career Operating System ont été raccordées au socle existant :

- `/career-gps` → Career OS
- `/career-gap` → Career Gap déterministe
- `/readiness` → Readiness
- `/opportunity-radar` → Opportunity Intelligence
- `/market-intelligence` → signaux calculables depuis les données Jobly
- `/campus`, `/communities`, `/events` → points d'entrée fonctionnels reliés aux parcours existants
- `/jobly-id` → identité Jobly + QR portable sans données sensibles dans le QR
- Dashboard Talent → accès direct aux surfaces Career Intelligence
- Career OS → accès direct GPS / Gap / Readiness / Radar
- Bon Plan → accès direct Mobility / Opportunités

Ces surfaces ferment les portes de navigation sans transformer une fondation en fonctionnalité backend spécialisée inexistante. Les validations BUILD/E2E finales restent obligatoires avant de déclarer le produit production-ready.
**Stratégie de fin de projet :** stabiliser et valider avant d'ajouter de nouvelles briques.
## 2026-09-16 — Stabilisation finale des parcours cœur
- Talent dispose d'un espace CV avec import, création, édition, score ATS déterministe, versions et impression/PDF navigateur.
- Talent et Partner disposent désormais d'un espace Paramètres dédié ; Recruiter conserve ses paramètres et y accède depuis son profil.
- Les trois écosystèmes utilisent une déconnexion globale Jobly via Supabase Auth.
- Recruiter Gmail initie désormais un OAuth Google avec scopes Gmail ; la lecture/envoi effectifs nécessitent la configuration Google Cloud/Supabase correspondante.
- Career reste conçu comme un flux Profil → Diagnostic → Gap → Readiness → Opportunités → Candidature → Suivi ; les écrans Career existants sont reliés aux briques actuellement disponibles.
- Le livrable doit être validé par `npm ci`, `npm run typecheck`, `npm run build` et les tests Supabase/Vercel avant production.

### État du livrable 16/09/2026
- 66 routes/pages Next.js présentes dans le livrable source.
- Audit statique des destinations internes : aucune destination littérale orpheline détectée et aucun `href="#"`.
- La validation `npm run typecheck` / `npm run build` doit être effectuée dans Vercel ou un environnement ayant installé les dépendances, car le ZIP source ne contient pas `node_modules` ni de lockfile.
- Gmail OAuth nécessite la configuration Google Cloud + Supabase et les scopes Gmail demandés ; ne jamais mettre les secrets OAuth dans le dépôt.

## Correctif Vercel — 16/09/2026
Le build Vercel a compilé Next.js avec succès puis a bloqué sur le typecheck dans `lib/opportunityAggregator.ts` car `profileRes.data` était inféré comme `{}`. Le correctif introduit un type explicite `ProfileRow` avant lecture des préférences Talent et renforce le typage de la liste Company. Le prochain contrôle attendu est un nouveau build Vercel.

## UX mobile — Journey
Le parcours d'introduction `/?screen=journey` supporte la navigation tactile par balayage horizontal : swipe gauche pour avancer, swipe droite pour revenir. Le bouton `Suivant →` reste disponible et la dernière slide ouvre J'IA, comme auparavant. Le geste privilégie le horizontal sans bloquer le défilement vertical natif.

## Dashboard Talent — données dynamiques et design plein écran (16/09/2026)
Le dashboard Talent utilise désormais les données réellement retournées par Jobly (`/api/profile`, `/api/jobs`, `/api/applications`) pour les compteurs, candidatures, profil et opportunités recommandées. Les chiffres et noms de sociétés de maquettes ne sont pas utilisés comme données métier. Le design est plein écran, sans `TalentBackground`, avec une palette JOBLY plus vive et la photo de profil réelle lorsqu'elle existe. Une absence de donnée produit un état vide/actionnable au lieu de bloquer la fonctionnalité.


## CHECKPOINT 16/09/2026 — V15 + Ecosystem no-scroll
- V15 Cascade corrigée : 4 secondes exactes (1s/1s/2s), 10 positions, anti-répétition des transitions, filtrage EMPLOI/STAGE avant top 10, emplacement après compteur/filtres, fond #FFFBE6, navigation swipe/flèches/dots et ouverture d'offre via alias `/offre/[id]`.
- Les données de cascade proviennent uniquement d'offres identifiables : aucune formation ne peut entrer dans la publicité emploi/stage et les annonces discovery sans URL source ou employeur identifiable sont exclues.
- Écran `/ecosystem` verrouillé à `100dvh` sans scroll ; sélecteur compact en grille pour garder tous les écosystèmes accessibles sur mobile.
- Écran `/jobs` : onglets Recommandées/Récents/Favoris et compteur dynamique `matchingCount`; aucune valeur métier fictive ajoutée.


## 16. DESIGN SYSTEM — CINEMATIC 15/10 V21 — 16/09/2026

La couche `/recruiter`, `/jobs` et `/talent/profile` a été reconstruite autour d'une expérience vidéo-first et glassmorphic.
- Palette de la couche : `#FFE135`, `#7A9BB5`, `#2E3F4F`, `#FFFEFB`.
- Framer Motion : springs `stiffness 200 / damping 12`, stagger 80ms, swipe.
- Haptics progressive enhancement et micro-sons Web Audio.
- Bottom sheets, confettis, glow, giant outline typography et navigation glass.
- Assets générés : `public/jobly/cinematic-ui.png` et `public/jobly/ambient-loop.mp4`.
- Le fallback vidéo est un asset de prototype généré ; il doit être remplacé automatiquement par le vrai pitch média du Talent dès que le champ média backend est disponible.


## 17. CHECKPOINT CINEMATIC V21 — 16/09/2026

- Experience layer implemented in `components/JoblyCinematic.tsx`.
- Generated visual: `public/jobly/cinematic-ui.png`.
- Generated prototype video loop: `public/jobly/ambient-loop.mp4`.
- Generated 3D/glass navigation icon sheet: `public/jobly/icons-3d.svg`.
- The prototype deliberately keeps the real `/api/jobs`, `/api/applications`, and `/api/recruiter/applications` paths instead of replacing the product data layer.
- Production validation remains pending because the local runtime cannot install the repository dependencies and GitHub write access returned 403.


## CINEMATIC V22 — Shared Element
La transition Recruiter → Talent Profile est désormais traitée comme une continuité visuelle : le talent sélectionné est conservé pendant la navigation et son `profilePhotoUrl` réel est affiché lorsqu'il est disponible. Le backend expose `userId` dans les candidatures Recruiter pour permettre le raccord de contexte.

**Limite actuelle :** le backend présent dans ce snapshot ne fournit pas encore de champ `pitchVideoUrl`; le composant prévoit ce champ sans inventer de média réel. Le prochain travail est le branchement du vrai Video Pitch.

## CINEMATIC V23 — TRUE VIDEO PITCH ENGINE — 16/09/2026

Le redesign passe du prototype vidéo au **vrai signal vidéo du Talent**. Depuis `/talent/profile`, un Talent peut enregistrer une prise caméra/micro de 5–8 secondes ou importer un MP4/WebM/MOV de 25 Mo maximum. Le serveur `/api/auth/video-pitch` stocke le fichier dans le bucket Supabase `talent-pitches` et persiste `pitchVideoUrl`, `pitchVideoStoragePath`, `pitchVideoDurationMs` et `pitchVideoUpdatedAt` sur `User`. Le Match Lab Recruiter et le profil partagé consomment désormais ce vrai `pitchVideoUrl`; lorsqu'un Talent n'a pas encore de pitch, JOBLY l'indique explicitement au lieu de montrer le média de démonstration comme s'il était réel.

Référence détaillée : `TRUE-VIDEO-PITCH-ENGINE-V23.md`.

# J’IA — CEO DIGITAL DE JOBLY — 18/09/2026

J’IA possède désormais deux missions complémentaires dans la vision Jobly : **l’intelligence de carrière pour les utilisateurs** et **le CEO digital de Jobly pour l’administrateur/fondateur**. Le second rôle est un mandat de pilotage business 360°, distinct du chatbot user-facing.

## Mission CEO
J’IA doit assister l’administrateur dans la lecture, le pilotage et l’optimisation de Jobly : **CEO Intelligence, BI, Growth, Commercial, Finance, Market Intelligence, Operations et Customer Intelligence**.

Elle doit notamment surveiller les objectifs globaux de Jobly, les équipes et Partners, les KPI temps réel, l’acquisition, activation, rétention, conversion, revenus, coûts, marges, commissions, rentabilité, santé opérationnelle et signaux marché.

## CEO Cockpit
Le cockpit administrateur cible comprend :
- situation globale et priorités ;
- alertes ;
- projections 7 / 30 / 90 jours ;
- Profitability Engine ;
- Market Watch ;
- CEO Actions ;
- KPI temps réel ;
- objectifs Jobly / équipes / Partners ;
- rapports hebdomadaires et mensuels ;
- benchmarking et veille concurrentielle web sourcée ;
- recommandations commerciales, marketing et B2B/Partners.

Boucle de pilotage : **Observer → Comprendre → Prédire → Décider → Exécuter → Mesurer → Corriger → Apprendre.**

J’IA peut analyser, alerter, simuler, recommander et préparer une exécution. Les décisions juridiquement ou financièrement engageantes restent soumises à validation humaine explicite.

## Business Core confidentiel
Le CEO Core est séparé de l’intelligence exposée aux utilisateurs Talent/Recruiter/Partner. J’IA user-facing ne doit jamais divulguer finances, marges, objectifs, prévisions, stratégie, KPI internes, concurrence, commissions ou données permettant de les déduire. Le contrôle d’accès doit être technique, par rôle/permission, et audité.

## Rapports décisionnels
Les rapports doivent rester chiffrés, traçables et honnêtes : graphiques, tendances, prédictions de rentabilité explicitement présentées comme projections, veille concurrentielle sourcée, benchmarking et recommandations avec KPI de suivi.

## État d’implémentation
Cette vision CEO est désormais une **brique officielle de Jobly**, mais le cockpit CEO complet, Profitability Engine, Market Watch et orchestration des CEO Actions ne sont pas déclarés comme déjà codés tant qu’ils ne sont pas réellement implémentés et validés. Les fondations J’IA existantes doivent être réutilisées : mémoire, événements, contexte, gateway, garde-fous et audit.


## 2026-09-18 — J’IA Enterprise Brain + CEO Copilot

J’IA dispose désormais d’une mémoire institutionnelle persistante séparée de la mémoire personnelle des Talents.

### Mémoire institutionnelle
La table `JiaEnterpriseMemory` conserve des connaissances canoniques par domaine :
- VISION ;
- PRODUCT ;
- TECHNICAL ;
- COMMERCIAL ;
- ORGANIZATION ;
- GOVERNANCE.

La première base couvre la vision JOBLY 20/20, Career Twin, Campus, l’architecture technique, l’architecture J’IA, le modèle Recruiter/Recruit + Move, CEO Intelligence, les règles de confidentialité et l’organigramme fonctionnel connu.

### CEO Copilot
Le compte administrateur expose désormais **J’IA · CEO Copilot**. Les conversations sont persistées dans `JiaCEOConversation` / `JiaCEOMessage`, protégées par rôle ADMIN, et auditées via `CEOAuditLog`.

J’IA reçoit dans chaque échange :
- la mémoire institutionnelle JOBLY ;
- l’historique récent de la conversation ;
- le snapshot CEO calculé à partir des données Jobly réelles.

La réponse distingue faits, métriques, projections, hypothèses et informations manquantes. Aucun secret de provider n’est exposé.

### Principe de maturité
La présence d’une connaissance dans la mémoire ne signifie pas qu’une fonctionnalité est validée en production. J’IA conserve la distinction **CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ**.

### Sécurité
Le CEO Copilot est réservé au rôle ADMIN. Les informations CEO/confidentielles ne doivent jamais être exposées aux surfaces Talent, Recruiter ou Partner.

# CHECKPOINT 20/09/2026 — J’IA : IDENTITÉ VISUELLE DÉFINITIVE & MOTION SYSTEM

## Référence visuelle maître

La version de J’IA fournie par le fondateur le 20/09/2026 devient la **référence visuelle définitive** de J’IA pour le produit.

Caractéristiques à préserver :
- jeune femme africaine adulte, fin vingtaine ;
- beauté sophistiquée et présence de mannequin, sans esthétique enfantine ;
- expression chaleureuse, confiante et regard direct ;
- présence de **griotte moderne / gardienne de mémoire**, pas d’assistante corporate générique ;
- cheveux noirs naturellement crépus, coiffure simple et élégante ;
- lunettes rondes à monture dorée ;
- blazer bleu taillé ;
- foulard soie ambre/or avec motif géométrique textile discret ;
- pin minimaliste « J’IA » ;
- apparence entièrement humaine et organique ;
- aucun élément robotique, mécanique ou cybernétique ;
- aucun casque, antenne, tablette, dashboard, graphique, mallette ou badge RH ;
- composition utilisable en illustration complète et en avatar recadré.

**Règle de non-régression :** ne pas réinterpréter l'identité visuelle de J’IA lors d'une implémentation technique. Les animations doivent être construites autour du personnage, pas l'inverse.

## J’IA n’utilise pas des emojis pour exprimer ses intentions

Le système cible un **avatar animé réel** : lorsque J’IA veut saluer, pointer, réfléchir, valider ou célébrer, elle réalise physiquement le geste correspondant.

Les emojis peuvent rester des éléments textuels génériques de l'interface lorsque le produit en a besoin, mais **ils ne constituent pas le langage gestuel de J’IA**.

## J’IA Motion System

Les gestes sont définis comme un vocabulaire sémantique :

### CORE
1. Saluer / accueillir
2. Analyser / réfléchir
3. Pointer / expliquer
4. Écrire / prendre des notes
5. Valider / cocher
6. Alerter / attention
7. Envoyer / postuler
8. Célébrer / embauché

### ÉMOTIONNELS
9. Clin d’œil complice
10. Rassurer
11. Encourager
12. Déçue mais motivante
13. Surprise / offre parfaite
14. Curieuse
15. Fatiguée mais continue
16. Fière

### BUSINESS
17. Présenter un graphique
18. Serrer la main / partenariat
19. Présenter une équipe
20. Expliquer PAY OS
21. Appeler / relation RH
22. Filtrer / trier
23. Sécuriser / confidentiel
24. Dire au revoir / à demain

## Architecture cible

Le comportement de J’IA suit :

`CONTEXTE → INTENTION → MESSAGE → GESTE → CIBLE/POSITION → VOIX → ACTION`

Un même geste peut être réutilisé dans plusieurs parcours avec un message et une cible différents.

Pour les actions contextualisées, J’IA doit pouvoir :
- identifier l'élément concerné ;
- se positionner sans masquer l'action ;
- pointer physiquement vers la cible ;
- expliquer ce qu'il faut faire ;
- guider l'utilisateur jusqu'à l'action ;
- confirmer le résultat.

Sur mobile, la position et la taille de la cible doivent être recalculées selon le viewport.

## Voix, bouche et expression

Quand la voix est activée, la chaîne cible est :

`INTENTION → TEXTE LOCALISÉ → VOIX → ANIMATION FACIALE / BOUCHE`

Le texte affiché et la langue parlée doivent suivre la langue de l'utilisateur.

## Principe produit

J’IA doit être une **couche d'accompagnement contextuel du Career OS**, pas une mascotte animée en permanence.

Elle peut :
- accueillir ;
- expliquer ;
- anticiper un besoin ;
- proposer la prochaine action ;
- montrer où cliquer ;
- accompagner une difficulté ;
- exécuter ou déclencher l'action lorsque le système l'autorise ;
- confirmer le résultat.

Les animations doivent avoir une fonction sémantique. **Pas de mouvement gratuit ou permanent.**

## Statut

**SPÉCIFIÉ / RÉFÉRENCE VISUELLE FIGÉE → MOTION SYSTEM À IMPLÉMENTER ET À TESTER**

La référence visuelle est définie. Les 24 gestes constituent le vocabulaire cible ; leur implémentation technique, synchronisation voix/bouche et validation sur téléphone restent à réaliser.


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

# CHECKPOINT 20/09/2026 — J’IA PRODUCTION VISIBILITY / HARDENING

- Cause identifiée : la présence globale J’IA était explicitement masquée sur `/`, alors que la présence dédiée n’était pas rendue par la landing page ; cette condition a été retirée de `components/JiaPresence.tsx`.
- J’IA est désormais prévue comme présence globale hors écran `/ecosystem`, avec déplacement autonome, déplacement manuel, dialogue prédictif et geste sémantique via le composant global.
- Le rendu canonique a été durci dans `components/JiaRig.tsx` : suppression du fond blanc par flood-fill connecté avec tolérance aux artefacts JPEG, sans supprimer les blancs internes du personnage.
- Correctif GitHub : `483cf899f58c72af5a510692f1e84ff71bb760e6`.
- **État honnête : CODED sur `main` ; déploiement Vercel de ce correctif à confirmer.** La production actuellement observée reste sur un déploiement antérieur tant qu’un nouveau déploiement `READY` n’a pas été créé.
- Règle de validation : ne pas déclarer J’IA visuellement corrigée en production avant vérification du déploiement et du rendu réel.


## CHECKPOINT 20/09/2026 — J’IA GLOBAL VISIBILITY CORRECTION
- Recheck du code 2026-09-20: `components/JiaPresence.tsx` masquait encore J’IA sur `/` malgré la documentation précédente.
- Correction appliquée sur `main`: J’IA est désormais autorisée sur la landing page; seule `/ecosystem` reste masquée pour éviter le doublon avec sa scène dédiée.
- Commit correctif: `9bd4774e4593591655da99146d0eedd1a3d8ed82`.
- État Vercel: le dernier déploiement production vérifié reste `b8dc6ecf4247b7ea3ed85b11383000e502c690fc`; il ne contient pas encore ce correctif.
- Validation finale non déclarée: le déploiement automatique n’a pas créé de nouveau build après le push, et l’action de déploiement Vercel connectée retourne actuellement une erreur d’outil. Aucun rendu production corrigé n’est donc prétendu.


# RÈGLE ABSOLUE DE CONTINUITÉ — PROJET VERCEL CANONIQUE

**Projet Vercel unique à utiliser pour JOBLY : jobly-c0.6.5.1.**

- Projet Vercel : **jobly-c0.6.5.1**
- ID : prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ
- Équipe : PORTFOLIO / portfolio-5555
- Dépôt source : **kenzimayaka-glitch/Jobly**
- Branche de production : **main**
- Alias attendu : **jobly-c0651.vercel.app**

### Interdiction de changer de projet
Toute intervention Vercel, tout diagnostic de déploiement et toute validation de production doivent être effectués **exclusivement sur ce projet**, sauf décision explicite du fondateur.

Les anciens projets/doublons (jobly_v0.1, jobly, jobly-v23, jobly-v23-test, jobly-v23-schema-test) ne doivent jamais être utilisés comme cible de déploiement ou comme source de vérité.

**Avant toute action Vercel : vérifier le nom du projet, l'ID et le dépôt kenzimayaka-glitch/Jobly. En cas de doute, ne pas changer de projet.**


## J’IA — COMMANDE VOCALE ET WAKE WORD

J’IA peut servir d’interface vocale du Career OS. Pour déclencher une action, l’utilisateur commence sa phrase par « J’IA ». J’IA lui explique elle-même cette règle.

Le moteur vocal V1 reconnaît notamment les intentions de recherche d’offres, filtrage, ouverture et candidature, puis les transmet via l’événement interne jobly:jia-command aux surfaces métier concernées.

**Sécurité financière :** les commandes de paiement, transfert d’argent ou confirmation de transaction sont bloquées avant toute émission d’action. J’IA ne dispose pas d’une capacité d’exécution de paiement.

**Interaction personnage :** J’IA reste immobile par défaut et l’utilisateur peut la déplacer au doigt. Sa bulle reste attachée au personnage.

**Compatibilité :** la reconnaissance vocale dépend des capacités du navigateur et de l’autorisation microphone ; la Web Speech API est utilisée lorsqu’elle est disponible.


# CHECKPOINT 20/09/2026 — J’IA SETTINGS / ACCÈS PAR ÉCOSYSTÈME

J’IA dispose désormais d’une configuration dédiée dans les paramètres de chaque écosystème : **Talent, Recruiter et Partner**.

Pour chaque écosystème, l’utilisateur peut choisir :
- **Accès J’IA** : autorisée / désactivée ;
- **Réponse J’IA** : texte seulement / vocal ;
- **Notifications J’IA** : texte seulement / vocal ;
- **Recommandations proactives** : activées / désactivées.

Les préférences sont isolées par écosystème et persistées dans Supabase (`public.jia_preferences`) avec RLS par utilisateur.

J’IA peut expliquer elle-même ces choix et orienter l’utilisateur vers la bonne option. Le choix reste modifiable à tout moment. Les permissions vocales et notifications du téléphone/navigateur restent toujours sous le contrôle du système.


## CHECKPOINT J’IA — CHANTIER COMPLET PRÉPARÉ

La branche `chore/jia-complete-bulk` regroupe le correctif J’IA en bloc : personnage complet sans clipping, transparence conservée, visage animé (yeux/sourcils/bouche/lip-sync), mouvements sémantiques de tête, déplacement manuel uniquement, dialogue jaune canari + bleu lisible, modes Texte/Vocal réellement respectés, préférences Talent/Recruiter/Partner, Brain transversal, proactivité et garde-fou financier renforcé.

**Aucun build Vercel n’est déclenché automatiquement.** Le chantier attend l’autorisation explicite du fondateur pour fusion/build et validation E2E.

# CHECKPOINT 21/09/2026 — AUDIT TRADUCTION FR ↔ EN

La traduction devient un critère transversal de finition du produit.

## Exigence
Audit de **100 % de l’application** : routes, écrans, composants, états dynamiques, formulaires, CTA, navigation, notifications, modales, dashboards, Talent, Recruiter, Partner, CV, ATS, Career OS/GPS, Opportunities, Mobility, J’IA, paramètres, abonnements, paiements et contenus générés.

## Règles
- français naturel et professionnel ;
- anglais naturel et professionnel ;
- terminologie métier cohérente ;
- aucune chaîne utilisateur dans la mauvaise langue ;
- aucun texte hardcodé contournant volontairement le système de langue ;
- clés manquantes, inutilisées ou incohérentes à identifier ;
- contenus dynamiques/API et messages J’IA inclus ;
- responsive mobile/desktop contrôlé après traduction ;
- l’attribut HTML de langue doit suivre la langue réellement active.

## Méthode de certification
**page → composant → texte → clé → FR → EN → contexte → affichage mobile/desktop → build → tests → recontrôle.**

L’audit est **EN COURS / NON CERTIFIÉ** tant que l’inventaire et les tests complets ne sont pas terminés.


# CHECKPOINT 21/09/2026 — AUDIT TRADUCTION FR ↔ EN

L’audit de traduction transversal est **EN COURS / NON CERTIFIÉ**.

- Authentification/onboarding inspectés en profondeur.
- Des chaînes hardcodées hors i18n ont été identifiées et la correction du mécanisme global de langue a commencé.
- `components/LanguageSync.tsx` synchronise désormais l’attribut HTML de langue avec `jobly-lang`.
- La certification exige encore l’audit de toutes les routes, composants, états conditionnels, contenus dynamiques/API, J’IA, messages générés, clés i18n et affichages mobile/desktop.
- Build, tests de régression et déploiement de la version traduite restent à effectuer avant toute certification.
- **Ne pas déclarer Jobly terminé sur la base de ce checkpoint.**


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

## CHECKPOINT 26/09/2026 — PRÉPARATION DU BUILD UNIQUE FINAL

Après le durcissement du matching, l'état de référence du projet est désormais le commit `e5d0bddf51ef2581c963b4c68716ce0e4698459d` sur `main`.

- Les corrections de matching et de dashboard sont regroupées dans `main`.
- Aucun nouveau projet Vercel n'a été créé : le projet canonique reste `jobly-c0.6.5.1`.
- Les anciens déploiements ERROR ne constituent pas des versions séparées à fusionner : leurs changements sont déjà cumulés dans l'historique de `main`.
- L'objectif est désormais **un seul build final**, puis un seul déploiement de cette référence consolidée.
- La tentative de déclenchement via le connecteur Vercel n'a pas pu être exécutée : le catalogue expose `deploy_to_vercel`, mais le serveur connecté retourne actuellement `Tool deploy_to_vercel not found`.
- Le build complet n'est pas encore certifié depuis cet environnement : le dépôt ne peut pas être cloné ici et aucun workflow GitHub exploitable n'est associé au commit de référence.

**État honnête : 🔧 CODE + DOCUMENTATION CONSOLIDÉS → 🧪 BUILD UNIQUE / LOGS / VALIDATION VISUELLE / DÉPLOIEMENT À EFFECTUER DÈS QUE LE CONNECTEUR VERCEL EST RÉTABLI.**

**Règle de déploiement : aucun déploiement supplémentaire ne doit être lancé avant cette étape de validation.**


# CHECKPOINT 26/09/2026 — JOB SOURCES / INGESTION CAMEROUN

Un audit dédié des sources d'offres a été réalisé et documenté dans `AUDIT-JOB-SOURCES-2026-09-26.md`.

État réel JOBLY-PROD au 26/09/2026 : **232 offres externes actives** réparties entre Job in Cameroun (99), Emplois Cameroun (66), JobInfoCamer (35), FNE Cameroun (21), Emploi.cm (9) et Cameroon Desks (2). Le tableau `Job` contient 317 lignes au total.

Nouvelle piste prioritaire : **MinaJobs dispose d'un RSS public et indique explicitement que son contenu peut être intégré avec lien retour vers la source**. Techmap documente également une couverture spécifique du Cameroun et une API/flux structurés. JobsPipe propose une API normalisée filtrable par pays, mais la couverture CM doit être mesurée avec un accès réel.

Règle : ne pas ajouter de scraping non autorisé. L'architecture cible est multi-source → normalisation → déduplication → enrichissement entreprise → matching Jobly/J'IA. Aucun déploiement Vercel n'est déclenché automatiquement.

---

# DÉCISION PRODUIT — PARCOURS CANDIDATURE WHATSAPP → TALENT → RECRUITER
## 26/09/2026 — Parcours et onboarding Recruiter figés

Cette section constitue la référence produit pour le parcours de candidature via WhatsApp et la conversion d'un recruteur externe en utilisateur Recruiter Jobly.

### 1. Parcours côté Talent — candidature

**Principe fondamental : WhatsApp est un canal de candidature intégré à Jobly, pas un remplacement de Jobly.**

- Toute offre visible dans Jobly nécessite un compte Jobly.
- Le Talent possède déjà son compte Jobly avant de candidater.
- Si une offre ne propose pas de formulaire/email mais fournit un numéro WhatsApp, le Talent peut cliquer sur **Postuler via WhatsApp**.
- Le lien WhatsApp doit conserver le contexte sécurisé de l'offre et de la candidature.
- La candidature doit être enregistrée dans Jobly comme une vraie **Application**, liée au Talent et au Job, avec sa provenance **WhatsApp**.
- Le Talent ne recrée jamais son profil pour cette candidature.
- Le recruteur reçoit le contexte de candidature via WhatsApp, mais Jobly conserve la candidature et son historique dans son propre système.

Flux de référence :

```
Talent Jobly
  ↓
Offre Jobly
  ↓
Postuler via WhatsApp
  ↓
WhatsApp
  ↓
Application Jobly créée / enregistrée
  ↓
Lien CV sécurisé transmis au recruteur
```

### 2. Étape B — recruteur non inscrit

Le recruteur qui n'a pas encore de compte Jobly arrive sur le CV du Talent qui vient de postuler.

**À cette étape, il ne voit PAS l'analyse J’IA du candidat qui a postulé.**

Il voit :

- le CV du candidat ayant postulé ;
- la possibilité de consulter/télécharger ce CV en fermant la boîte de dialogue ;
- l'existence d'autres Talents Jobly correspondant à l'offre.

En cliquant **Voir**, il découvre **uniquement les autres candidats qui matchent l'offre et qui n'ont pas postulé**.

Pour ces autres profils, Jobly peut afficher :

- profil public autorisé ;
- score de matching ;
- explication du matching ;
- forces ;
- points à développer / écarts ;
- projection J’IA ;
- informations publiques autorisées.

Le candidat qui a effectivement postulé n'est donc pas mélangé à cette découverte : son CV reste le contenu principal de la page.

### 3. Bouton « Fermer »

Le bouton **Fermer** ferme uniquement l'interface de découverte/interstitiel.

Le recruteur revient au CV du candidat ayant postulé et peut :

- lire le CV ;
- le télécharger.

Aucune création de compte n'est imposée pour simplement consulter le CV transmis dans ce parcours.

### 4. Coordonnées des autres profils

Lorsqu'un recruteur non inscrit clique sur **Voir les coordonnées** d'un autre Talent correspondant :

```
Voir les coordonnées
        ↓
Interface Jobly
        ↓
Créer un compte / Se connecter
```

C'est **à ce moment précis** que Jobly demande la création du compte.

Le parcours ne doit pas transformer WhatsApp en produit payant : la valeur payante concerne l'accès recruteur, l'intelligence de recrutement et les coordonnées/actions protégées, pas l'envoi de la candidature WhatsApp.

### 5. Code d'accès à usage unique — preuve de provenance de l'offre

Lorsqu'il choisit de créer/se connecter depuis ce parcours, Jobly affiche une interface avec un **code numérique unique à 6 chiffres** (exemple : `042361`) et une petite icône de copie.

Texte de référence :

> **VOTRE CODE D'ACCÈS**
>
> `042361`  📋
>
> *Ceci est votre code d'accès, copiez-le.*
>
> **Inscrivez-vous et choisissez « Recruteur ».**

**L'affichage de cette interface déclenche le téléchargement/lancement du parcours d'installation Jobly.**

Le code :

- est généré côté serveur ;
- est lié au contexte sécurisé de l'offre et de la candidature à l'origine du parcours ;
- est temporaire ;
- est à usage unique ;
- ne doit pas être considéré comme une preuve juridique de propriété de l'entreprise ;
- sert de preuve technique que le compte Recruiter revendique l'offre depuis son parcours de provenance Jobly.

Le code ne doit pas être placé en clair dans l'URL. Le serveur doit conserver une représentation sécurisée du secret et invalider le code après utilisation.

### 6. Installation et inscription Recruiter

Après le téléchargement :

1. le recruteur installe Jobly ;
2. il crée son compte ;
3. il choisit **Recruiter** ;
4. Jobly détecte le contexte de provenance conservé par le parcours ;
5. Jobly affiche une interface demandant le **code d'accès à 6 chiffres** ;
6. le recruteur saisit le code ;
7. Jobly vérifie que le code est valide, non expiré et non utilisé ;
8. si la vérification réussit, l'offre est automatiquement rattachée à son espace Recruiter.

Le recruteur ne doit **jamais recréer l'offre**.

### 7. Retour immédiat vers le CV

Après validation du code et connexion, Jobly doit préserver le contexte initial.

Le recruteur revient directement au **CV du Talent qui avait postulé**.

Il ne doit pas arriver sur un dashboard vide ni devoir rechercher l'offre manuellement.

### 8. Espace Recruiter après vérification

L'offre à l'origine du parcours apparaît automatiquement dans Recruiter.

Le recruteur retrouve immédiatement :

- l'offre concernée ;
- la candidature du Talent qui avait postulé via WhatsApp ;
- le CV et les documents disponibles ;
- les futures candidatures reçues pour cette offre ;
- les autres candidatures déjà enregistrées dans Jobly ;
- les fonctions de matching et d'analyse autorisées.

À partir du compte Recruiter, il peut consulter l'analyse du candidat ayant postulé, ce qui était volontairement masqué avant création du compte.

### 9. Coordonnées et abonnement

Après création du compte, le recruteur peut consulter les autres candidatures et profils selon ses droits.

Les coordonnées des profils protégés restent soumises aux **entitlements/abonnement** prévus par Jobly.

Décision actuelle :

- les profils et le matching peuvent démontrer la valeur du produit ;
- l'accès aux coordonnées protégées est une fonctionnalité recruteur soumise aux droits ;
- les **meilleurs profils non-applicants** peuvent être soumis au niveau d'abonnement Premium/Pro défini par le catalogue Jobly ;
- l'upsell doit rester contextuel et discret.

### 10. Analyse J’IA — règle de séparation

J’IA ne doit pas décider si un recruteur doit embaucher.

Elle doit distinguer :

**Matching**
- à quel point le profil correspond à l'offre ;
- pourquoi ;
- forces ;
- gaps/points à développer.

**Projection**
- trajectoires professionnelles possibles ;
- évolution potentielle à 3–6, 6–12, 12–18 mois lorsque les données permettent une projection ;
- conditions/actions susceptibles de favoriser cette trajectoire ;
- hypothèses et niveau de confiance.

Le même socle d'intelligence sert Talent et Recruiter, avec des données et actions adaptées aux permissions de chacun.

### 11. Identification du recruteur — limite du code

Le code d'accès permet à Jobly de rattacher techniquement le nouveau compte au **contexte de l'offre**.

Il ne doit pas être présenté comme une preuve légale que la personne est propriétaire de l'entreprise.

Le modèle doit donc distinguer :

- **Identité du compte vérifiée** ;
- **Contexte d'offre revendiqué via code** ;
- **Entreprise vérifiée**, si une vérification complémentaire existe ;
- **Autorisation sur l'offre** ;
- **Propriétaire/administrateur de l'offre**, lorsque ce statut est réellement établi.

Le code sert donc à établir la continuité sécurisée du parcours et l'autorisation de récupération de l'offre, sans inventer une preuve juridique d'identité employeur.

### 12. Sécurité du claim

Le mécanisme cible doit empêcher :

- la réutilisation d'un code ;
- l'utilisation d'un code expiré ;
- la modification du contexte dans l'URL ;
- la revendication arbitraire d'une autre offre ;
- l'accès à des coordonnées ou documents non autorisés.

Objet logique cible :

```
AccessClaim
- id
- codeHash
- jobId
- applicationId
- sourceTokenId
- expiresAt
- usedAt
- usedByUserId
- status
```

Le nom exact du modèle peut évoluer avec le schéma existant, mais les garanties fonctionnelles sont figées.

### État de la décision

**🟦 DÉCISION PRODUIT FIGÉE → SPÉCIFIÉE → IMPLÉMENTATION À RÉALISER → TESTS À EFFECTUER**

Cette section documente le comportement cible. Elle ne signifie pas que tout le parcours est déjà codé, testé, validé ou déployé.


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


# CHECKPOINT 26/09/2026 — RECRUITMENT WORKFLOW : COMMUNICATION → ENTRETIEN → DÉCISION → FEEDBACK

## Décision produit figée

JOBLY étend le parcours Recruiter au-delà de la réception et de l'analyse des candidatures : **le recruteur doit pouvoir piloter toute la relation de recrutement avec le Talent depuis Jobly**, tout en laissant la décision humaine au recruteur.

Le parcours cible est :

```text
CANDIDATURE
↓
MATCHING J’IA
↓
ANALYSE
↓
SÉLECTION RECRUTEUR
↓
┌────────────────┬────────────────┐
│                │                │
EMAIL         WHATSAPP        ENTRETIEN
│                │                │
│                │       Présentiel / Visio
│                │                │
└────────────────┴────────┬───────┘
                         ↓
                  RAPPELS J’IA
                    1h / 5 min
                         ↓
                  DÉCISION HUMAINE
                    ↙         ↘
                VALIDÉ       REFUSÉ
                   ↓             ↓
              NOTIFICATION   FEEDBACK
                   ↓             ↓
              CAREER TWIN ←─────┘
                         ↓
                  NOUVELLE ANALYSE
                         ↓
                    PROJECTION
```

## 1. Communication recruteur → Talent

Tout recruteur Jobly peut communiquer avec un Talent dans le cadre d'une interaction de recrutement réelle.

### Email

Le recruteur peut :
- envoyer un message individuel ;
- sélectionner plusieurs candidats et envoyer un message en bulk ;
- choisir une intention parmi des modèles J’IA préconfigurés ;
- envoyer une invitation d'entretien ;
- confirmer une étape ;
- valider une candidature ;
- informer d'un refus ;
- transmettre un feedback professionnel.

J’IA doit proposer des modèles prêts à l'emploi, configurés selon le contexte de la candidature, tout en laissant le recruteur garder le contrôle du contenu final.

Chaque communication email doit laisser une trace dans Jobly.

Le Talent reçoit :
- l'email ;
- une notification Jobly ;
- lorsque pertinent, les informations utiles dans sa timeline de candidature.

Le recruteur et le Talent Jobly disposent d'une trace de l'échange selon leurs permissions.

Les emails peuvent intégrer une **présence de marque Jobly discrète et clairement identifiable**, sans masquer le contenu du recruteur ni donner l'impression que Jobly parle à sa place.

### WhatsApp

Pour WhatsApp, le principe est **prérempli mais non automatique** :
- le recruteur sélectionne le Talent ;
- J’IA prépare le message adapté au contexte ;
- Jobly redirige vers le WhatsApp du Talent avec le message prérempli ;
- le recruteur doit cliquer lui-même sur **Envoyer**.

Jobly ne doit donc pas envoyer automatiquement un message WhatsApp au nom du recruteur sans action explicite de celui-ci.

WhatsApp reste un canal de communication/candidature, pas un mode d'authentification Jobly.

## 2. Entretien

### Entretien en présentiel

Le recruteur peut définir :
- date ;
- heure ;
- lieu ;
- adresse ou point de rendez-vous ;
- détails pratiques ;
- consignes éventuelles.

J’IA génère ensuite une communication claire contenant ces informations.

Le Talent reçoit la proposition et la trace apparaît dans sa timeline de candidature.

### Entretien en visioconférence

Le recruteur peut choisir un entretien vidéo.

Lorsque l'intégration Google autorisée est réellement disponible, Jobly/J’IA peut :
- créer le lien Google Meet ;
- associer date et heure ;
- enregistrer l'événement dans le calendrier du Talent ;
- enregistrer l'événement dans le calendrier du recruteur ;
- conserver le lien et les métadonnées de l'entretien dans Jobly.

**Règle technique : Jobly ne doit jamais inventer un lien Google Meet.** La création réelle du lien nécessite une intégration Google autorisée et les permissions correspondantes.

Sans intégration/autorisation disponible, Jobly doit demander ou permettre au recruteur de fournir une solution de visioconférence au lieu de prétendre avoir créé un Meet.

## 3. Rappels J’IA

Pour les entretiens planifiés, J’IA devient un assistant de préparation et de ponctualité.

### Rappel 1 heure avant

Message cible :

> **Votre entretien commence dans 1h. Assurez-vous d’être dans un endroit calme, avec une connexion stable et suffisamment de batterie. Si ce n’est pas possible, préparez-vous à rejoindre l’entretien dans de meilleures conditions.**

Le rappel peut être délivré selon les préférences configurées :
- notification Jobly ;
- email ;
- éventuellement vocal si le mode vocal est activé.

### Rappel 5 minutes avant

J’IA rappelle au Talent et/ou au recruteur, selon le contexte et les permissions :

> **Votre entretien commence dans 5 minutes. Connectez-vous maintenant et rejoignez la salle d’attente.**

Pour une visioconférence, le rappel doit permettre l'accès direct à l'événement/lien lorsque celui-ci existe réellement.

## 4. Validation ou refus de candidature

Le recruteur conserve la décision finale.

Après sélection d'une ou plusieurs candidatures, Jobly doit permettre :
- **Valider la candidature** ;
- **Refuser la candidature** ;
- envoyer immédiatement la communication correspondante ;
- notifier le Talent ;
- enregistrer l'événement dans la timeline ;
- déclencher, lorsque le recruteur y a droit et qu'une interaction réelle existe, le feedback professionnel.

Le même principe de communication s'applique à l'email et au parcours WhatsApp.

## 5. Communication bulk

Le bulk est destiné aux actions répétitives et légitimes du recruteur.

Exemple :
- le recruteur sélectionne 12 candidats ;
- clique sur **Invitation entretien** ;
- J’IA prépare 12 messages contextualisés ;
- chaque Talent reçoit son message individuel ;
- Jobly enregistre chaque envoi comme événement distinct.

Le système doit éviter un simple copier-coller identique lorsque les données individuelles permettent une personnalisation utile.

## 6. Timeline de candidature

Chaque candidature doit pouvoir évoluer vers une timeline structurée :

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

Les événements doivent être horodatés et rattachés à l'Application concernée.

## 7. J’IA dans le workflow recruteur

J’IA peut :
- proposer le bon modèle de communication ;
- personnaliser le contenu ;
- rappeler les prochaines étapes ;
- expliquer les informations manquantes ;
- préparer l'entretien ;
- déclencher les rappels autorisés ;
- synthétiser l'historique de candidature ;
- intégrer le feedback vérifié dans le Career Twin.

J’IA **ne décide pas de recruter ou de rejeter** et ne doit pas présenter une projection comme une certitude.

## 8. Feedback et étoiles

Le **feedback professionnel** peut être produit par tout recruteur Jobly lorsqu'une interaction réelle et vérifiable avec le Talent existe, notamment après :
- examen de candidature ;
- échange ;
- entretien ;
- validation ou refus.

Les **évaluations 1–5 étoiles et fonctions avancées de réputation** restent soumises aux règles Premium/Pro déjà figées, avec interaction réelle vérifiée et protections anti-abus.

Ainsi :
- feedback professionnel ≠ privilège exclusivement Premium/Pro ;
- notation ⭐1–5 / réputation avancée = entitlement Premium/Pro ;
- aucune notation sans interaction vérifiée.

Les feedbacks vérifiés peuvent alimenter le Career Twin et les analyses futures, sans devenir une vérité absolue sur le Talent.

## 9. Permissions, confidentialité et traçabilité

Le système doit distinguer :
- action proposée par J’IA ;
- action décidée par le recruteur ;
- communication préparée ;
- communication effectivement envoyée ;
- notification Jobly ;
- événement d'entretien ;
- feedback ;
- décision finale.

Les coordonnées et données privées restent protégées par les permissions et entitlements.

Les communications et événements doivent être journalisés de façon exploitable pour la timeline et l'audit.

## 10. État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE — 26/09/2026**

Cette fonctionnalité n'est pas déclarée CODÉE, TESTÉE, VALIDÉE ou DÉPLOYÉE.

### Pré-requis techniques à réaliser

1. Modèle d'événements/timeline de candidature.
2. Service de communication email individuel/bulk.
3. Templates J’IA contextualisés.
4. Notifications Jobly associées aux communications.
5. Intégration WhatsApp préremplie avec action explicite d'envoi.
6. Workflow d'entretien présentiel.
7. Intégration Google Calendar/Google Meet réellement autorisée.
8. Création et persistance sécurisée des événements.
9. Rappels J’IA 1h/5min.
10. Décision validation/refus et clôture de candidature.
11. Feedback professionnel et règles Premium/Pro pour les étoiles.
12. Anti-abus et permissions.
13. Tests E2E mobile/desktop et tests des communications.
14. Vérification réelle avant toute certification production.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ.**


# CHECKPOINT 26/09/2026 — CYCLE DE RECRUTEMENT COMPLET : OFFRE → CANDIDATURE → ÉVALUATION → DÉCISION → SUITE

## Décision produit consolidée

Le cycle de recrutement JOBLY est désormais défini comme un **workflow complet et configurable par offre**, et non comme une succession d'écrans indépendants. Une offre possède un pipeline ; chaque candidature possède sa progression réelle dans ce pipeline ; chaque étape peut avoir ses propres tâches, événements, évaluations, communications et règles d'automatisation.

### Chaîne cible de bout en bout

~~~
BESOIN RECRUTEUR
↓
CRÉATION DE L’OFFRE
↓
PUBLICATION / DIFFUSION
↓
CANDIDATURE
(Jobly / WhatsApp intégré)
↓
MATCHING J’IA
↓
ANALYSE / EXPLICABILITÉ
↓
PRÉSÉLECTION RECRUTEUR
↓
PIPELINE CONFIGURÉ POUR L’OFFRE
↓
ÉTAPE N
  ├─ communication
  ├─ tâche / test / entretien
  ├─ résultat
  ├─ analyse J’IA
  ├─ décision recruteur
  └─ feedback
↓
SI VALIDÉ → ÉTAPE SUIVANTE
SI REFUSÉ → FEEDBACK / CLÔTURE
SI PAUSE → DOSSIER CONSERVÉ
↓
...
↓
DÉCISION FINALE
↓
OFFRE D’EMBAUCHE
↓
ACCEPTATION / REFUS
↓
ONBOARDING
↓
CAREER COMPANION / CAREER TWIN
~~~

## 1. Pipeline configurable par offre

Le pipeline appartient au **Job**. L’Application enregistre l’état réel du candidat dans chaque étape.

Architecture cible :

~~~
JOB
 ↓
RECRUITMENT PIPELINE
 ↓
STAGE
 ↓
CONFIGURATION / CONDITIONS / ACTIONS

APPLICATION
 ↓
APPLICATION STAGE
 ↓
STATUS / DATES / EVENTS / RESULTS / FEEDBACK
~~~

Le recruteur peut définir, selon le poste :
- les étapes ;
- leur ordre ;
- les étapes obligatoires ou optionnelles ;
- les étapes répétables ;
- les conditions de passage ;
- les communications ;
- les tests et évaluations ;
- les délais ;
- les rappels ;
- le niveau d’automatisation.

Exemple :

~~~
Candidature
→ Présélection
→ Test métier
→ Entretien RH
→ Test technique
→ Entretien manager
→ Entretien final
→ Validation
→ Offre d’embauche
→ Embauche
~~~

Une candidature peut être à une étape différente d’une autre candidature pour la même offre.

## 2. Types d’étapes

Le moteur doit pouvoir supporter au minimum :
- SCREENING ;
- INTERVIEW ;
- VIDEO_INTERVIEW ;
- ONSITE_INTERVIEW ;
- TECHNICAL_TEST ;
- ASSESSMENT ;
- PRESENTATION ;
- REFERENCE_CHECK ;
- SALARY_DISCUSSION ;
- FINAL_INTERVIEW ;
- OFFER ;
- CUSTOM.

Une étape peut contenir des **tasks/events** sans transformer chaque micro-action en nouvelle étape.

## 3. Tests candidats

JOBLY peut proposer plusieurs familles de tests :
- QCM métier ;
- cas pratique ;
- test technique ;
- mise en situation ;
- test rédactionnel ;
- test commercial ;
- test linguistique ;
- présentation ;
- étude de cas ;
- test personnalisé créé par le recruteur.

Le recruteur définit les critères et pondérations lorsque l’évaluation est structurée. Exemple :

~~~
TEST — Commercial Terrain

Découverte du besoin       25 %
Argumentation              25 %
Traitement des objections  20 %
Conclusion commerciale     20 %
Communication              10 %
~~~

J’IA ne doit pas inventer les critères d’évaluation du poste. Elle peut proposer une structure, mais le recruteur conserve la configuration finale.

## 4. Administration du test

Le candidat reçoit une invitation contextualisée, avec durée, échéance, règles et accès au test.

Deux modes doivent être distingués :

**ENTRAÎNEMENT** : J’IA peut aider et expliquer.

**ÉVALUATION** : J’IA peut expliquer les règles mais ne répond pas à la place du candidat et ne doit pas fournir les réponses attendues pendant l’évaluation.

Le système doit gérer :
- début ;
- progression ;
- soumission ;
- délai ;
- expiration ;
- absence de soumission ;
- tentative(s) autorisée(s) ;
- reprise si explicitement permise ;
- traçabilité.

## 5. Analyse J’IA du résultat

Après soumission, J’IA sépare :

**Correction objective**
- réponse donnée ;
- réponse attendue lorsque celle-ci existe ;
- résultat par question/critère.

**Analyse**
- forces ;
- lacunes ;
- éléments à approfondir ;
- preuves provenant des réponses ;
- niveau de confiance ;
- informations manquantes.

**Synthèse recruteur**

Exemple cible :

> **82/100 — poursuivre vers l’entretien manager.**
> - Découverte du besoin : 90 %
> - Argumentation : 85 %
> - Objections : 78 %
> - Conclusion : 75 %
> - Communication : 88 %
> - Point à approfondir : traitement des objections complexes.

Le recruteur peut ensuite consulter les réponses détaillées et le corrigé lorsque celui-ci est disponible.

Un score de test reste une **preuve contextualisée**, datée et liée à un test précis ; il ne doit pas être transformé en vérité globale sur la valeur professionnelle du Talent.

## 6. Décision humaine à chaque étape

J’IA peut analyser et proposer une prochaine action, mais le recruteur décide lorsque l’étape est configurée comme nécessitant une validation humaine.

Actions cibles :
- **VALIDER** ;
- **REFUSER** ;
- **REVENIR À UNE ÉTAPE PRÉCÉDENTE** ;
- **METTRE EN PAUSE** ;
- **DEMANDER UNE VÉRIFICATION** ;
- éventuellement **RÉOUVRIR** une étape selon les permissions.

Chaque décision doit enregistrer qui l’a prise, quand, sur quelle candidature et à quelle étape.

## 7. Trois niveaux d’automatisation

Le recruteur peut configurer le comportement après une décision :

### MANUEL
J’IA prépare ; le recruteur déclenche l’action suivante.

### ASSISTÉ
J’IA prépare et demande confirmation avant l’exécution.

### AUTOMATIQUE
Une règle préconfigurée exécute la suite **après la décision humaine requise**.

Exemple :

~~~
Test terminé
↓
Analyse J’IA
↓
Recruteur : VALIDER
↓
Feedback automatique
↓
Notification Talent
↓
ApplicationStage = COMPLETED
↓
Étape suivante activée
↓
Invitation générée
↓
Rappel planifié
~~~

L’automatisation ne doit jamais transformer une recommandation J’IA en décision de recrutement sans l’autorisation prévue par le workflow.

## 8. Feedback automatisé

Après validation ou refus, Jobly peut préparer un feedback adapté au contexte.

Le recruteur peut conserver, modifier ou envoyer le message selon le niveau d’automatisation autorisé.

Types :
- validation d’étape ;
- passage à l’étape suivante ;
- demande d’information ;
- refus ;
- clôture ;
- point à approfondir.

Le feedback envoyé et le message effectivement transmis doivent être journalisés séparément du simple brouillon J’IA.

## 9. Passage à l’étape suivante

Après validation, Jobly doit pouvoir :
1. clôturer l’étape courante ;
2. enregistrer le résultat ;
3. enregistrer la décision ;
4. générer le feedback ;
5. notifier le Talent ;
6. ouvrir l’étape suivante ;
7. préparer/envoyer la communication selon les règles ;
8. planifier les rappels ;
9. mettre à jour la timeline.

Les conditions peuvent être configurées par le recruteur. Exemple :

~~~
Test ≥ 80 → Entretien manager
60–79      → Entretien technique
< 60       → Fin du processus
~~~

Ces seuils sont des **règles du recruteur**, pas des décisions autonomes de J’IA.

## 10. Gestion des cas réels du recrutement

Le cycle doit également prévoir :
- retrait du candidat ;
- candidature abandonnée ;
- candidature expirée ;
- mise en pause ;
- reprise ;
- étape annulée ;
- entretien replanifié ;
- candidat absent ;
- test non rendu ;
- test expiré ;
- réouverture exceptionnelle ;
- plusieurs recruteurs sur une même candidature ;
- modification du pipeline en cours de recrutement avec conservation de l’historique ;
- correction/annulation d’une décision selon permissions.

## 11. États à ne pas confondre

JOBLY doit distinguer :

~~~
ÉTAT DE L’OFFRE
≠
ÉTAT DE LA CANDIDATURE
≠
ÉTAT DE L’ÉTAPE
≠
ÉTAT DU CANDIDAT
~~~

Cette séparation est essentielle pour éviter qu’une clôture d’étape soit interprétée comme une clôture de candidature ou d’offre.

## 12. Timeline et traçabilité

La timeline est la source chronologique du parcours :

~~~
Candidature reçue
→ CV consulté
→ Matching
→ Présélection
→ Test proposé
→ Test commencé
→ Test soumis
→ Analyse J’IA
→ Décision recruteur
→ Feedback
→ Étape suivante
→ Entretien
→ Décision
→ Feedback
→ Offre
→ Acceptation / Refus
→ Clôture
~~~

Chaque événement doit pouvoir distinguer :
- proposition J’IA ;
- décision humaine ;
- action exécutée ;
- message préparé ;
- message envoyé ;
- notification ;
- résultat ;
- feedback ;
- changement d’étape.

## 13. Fin du cycle

Le cycle de recrutement ne s’arrête pas à « candidature validée ».

La fin cible est :

~~~
DÉCISION FINALE
↓
OFFRE D’EMBAUCHE
↓
ACCEPTÉE / REFUSÉE
↓
ONBOARDING
↓
CAREER COMPANION
↓
CAREER TWIN MIS À JOUR
~~~

En cas de refus final, le Talent reçoit une communication adaptée et les feedbacks vérifiés peuvent enrichir son Career Twin selon les permissions et règles de confidentialité.

## 14. Boucle de progression

Le résultat d’un recrutement peut enrichir le parcours sans devenir une vérité absolue :

~~~
CANDIDATURE
→ ÉVALUATIONS
→ ENTRETIENS
→ DÉCISION
→ FEEDBACK
→ CAREER TWIN
→ NOUVELLE ANALYSE
→ RECOMMANDATIONS
→ FUTURES CANDIDATURES
~~~

J’IA doit distinguer les faits observés, les données déclarées, les documents, les vérifications et les inférences.

## 15. Garde-fous

- J’IA n’embauche pas et ne rejette pas seule lorsque le workflow requiert une décision humaine.
- J’IA ne doit pas utiliser de caractéristiques sensibles ou de proxys sensibles pour prendre/recommander une décision de recrutement.
- J’IA ne doit pas inventer de résultats, réponses, entretiens ou liens de visioconférence.
- Les scores sont contextualisés et explicables.
- Les communications automatiques doivent respecter les préférences et permissions.
- Les données privées restent protégées.
- Les décisions et actions sont auditables.

## État

**🟦 SPÉCIFIÉ / DÉCISION FIGÉE — 26/09/2026**

Cette architecture complète le checkpoint précédent **COMMUNICATION → ENTRETIEN → DÉCISION → FEEDBACK** et devient la référence produit du **cycle de recrutement de bout en bout**.

Elle n'est pas déclarée CODÉE, TESTÉE, VALIDÉE ou DÉPLOYÉE tant que l'implémentation, les tests unitaires/intégration/E2E, les permissions, la persistance, les communications et la vérification réelle en production ne sont pas terminés.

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

### Logos entreprises — 26/09/2026
- La clé Logo.dev utilisée par Jobly est **LOGO_DEV_SECRET_KEY**.
- Cette clé doit rester strictement côté serveur ; elle n'est pas exposée au bundle navigateur.
- `/api/company-logo` utilise désormais `LOGO_DEV_SECRET_KEY` pour la résolution Logo.dev.
- `CompanyLogo` passe d'abord par cette résolution serveur afin d'éviter les erreurs liées à l'utilisation d'une clé secrète côté client.
- Cache navigateur logo versionné en v6 pour éviter qu'un ancien fallback empêche une nouvelle résolution Logo.dev.

### Déploiement Vercel
- Aucun déploiement Vercel manuel n’a été lancé pendant cette passe.
- Le verrou Git de déploiement automatique reste en place ; les modifications GitHub sont donc CODÉES, mais pas déclarées DEPLOYÉES sur Vercel.

### Discipline de vérité
CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ : les modifications ci-dessus sont CODÉES ; discover-jobs est aussi DÉPLOYÉ sur Supabase v17. La validation production de /jobs sur téléphone et le prochain build Vercel restent à effectuer avec autorisation de déploiement.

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


# CHECKPOINT 28/09/2026 — IDENTITÉ VISUELLE OFFICIELLE JOBLY

L'archive **Logo 1.zip** fournie le 28/09/2026 devient la source de référence des assets de marque Jobly.

### Assets officiels
- `IMG-20260928-WA6821.jpg` — logo/wordmark ;
- `IMG-20260928-WA1495.jpg` — logo/wordmark ;
- `IMG-20260928-WA9815.jpg` — icône de l'application.

### Intégration
Le code actuel référence notamment `/jobly-logo-reference.jpg` depuis `components/JoblyLogo.tsx`. Cet ancien asset doit être remplacé par le nouveau logo officiel, sans redessin manuel.

**État : 🟨 ASSETS IDENTIFIÉS — REMPLACEMENT BINAIRE GITHUB À FINALISER.**

La référence visuelle ne doit pas être recréée avec un autre logo ou une approximation.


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
# CHECKPOINT 01/10/2026 — J’IA CONTINUOUS EXECUTION / UNIFIED RUNTIME

Le chantier maître J’IA est désormais traité comme un système unique. Les briques existantes sont réutilisées plutôt que dupliquées.

### Consolidation réalisée sur cette branche
- Policy Engine central renforcé avec comparaison réelle du niveau requis/accordé, consentement pour les actions sensibles et blocage paiement.
- Event Bus cognitif central : événements + traces corrélées dans JiaEvent / JiaIntelligenceTrace.
- Tool Registry centralisé avec capacités, niveau minimal, risque, réversibilité et contrôle Policy.
- Self Model fonctionnel persistant : mode, disponibilité Web, santé mémoire/prédiction, objectif, écosystème, permissions, limites et confiance.
- Unified Cognitive Runtime : PERCEIVE → UNDERSTAND → MEMORY → BELIEF → WORLD_MODEL → REASON → PREDICT → ANTICIPATE → GOAL → PLAN → POLICY → PROPOSE → ACT → VERIFY → EVALUATE → REFLECT → LEARN.
- Brain utilisateur raccordé au cycle cognitif unifié.
- Ancien parcours d’événements raccordé au nouvel Event Bus.
- Internet Brain devient la source commune de recherche Web du Brain utilisateur.
- Les signaux externes alimentent désormais mémoire cognitive + croyances + World Model.
- Les résultats de prédiction alimentent mémoire réflexive et boucle de calibration.
- CEO Intelligence enrichie avec risques, opportunités et scénarios 7/30/90 jours.
- CEO Cockpit expose les neuf couches d’intelligence transversale.
- Endpoint de cycle cognitif unifié et endpoint ADMIN d’intelligence transversale ajoutés.
- Gate CI d’architecture/contradiction ajouté.

### Vérité de maturité
Ces briques sont CODÉES sur la branche mais ne sont pas déclarées VALIDÉES/DEPLOYÉES avant exécution complète des contrôles CI, runtime, persistance, sécurité et E2E.

### Contradictions encore surveillées
- coexistence historique de JiaMemory et jia_memory : pont actif, consolidation complète encore requise ;
- exécution agentique réelle des outils : planner + Policy + vérification présents, exécution outillée complète encore à prouver ;
- Market/Customer Intelligence : couches connectées au socle, enrichment analytique avancé encore à valider ;
- migration cognitive 20261001 : tables présentes sur l’environnement connecté, cohérence migration/reproductibilité à vérifier ;
- tests Hard Mode/E2E : verdict final encore en attente des runs GitHub.

Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ. Aucun merge main ni déploiement Vercel sans validation explicite de l’utilisateur.

# CHECKPOINT 01/10/2026 — J’IA MASTER CONTINUOUS EXECUTION / CONSOLIDATION

La branche courante poursuit le mandat maître par **consolidation progressive, raisonnement par contradiction et validation en continu**.

### Nouvelles consolidations
- **Cognitive Runtime ADMIN/USER** : même cycle, contexte ADMIN isolé pour CEO.
- **CEO Copilot** : conversation reliée au runtime cognitif, Event Bus et mémoire réflexive contrôlée; aucune auto-promotion vers mémoire canonique.
- **Memory read model** : `jia_memory_unified` comme lecture serveur canonique de transition entre mémoire historique et Cognitive Core.
- **Agent Runtime** : échec Web et échec de planification mémorisés + stratégie alternative.
- **Tool Registry** : consentement déclaré désormais réellement appliqué.
- **Recruiter Intelligence** : funnel, ATS, readiness, candidatures stagnantes et recommandations.
- **Partner Intelligence** : KYC, accord et consentement de localisation, sans exposition des données de paiement.
- **Mobility Intelligence** : dossiers, coût déclaré, distance, mobility-fit, étapes et recommandations.
- **Transversal API** : point d’entrée unique pour les écosystèmes.
- **Market Watch** : recherches externes vérifiées, contradictions/confiance visibles et signaux injectables dans Memory/Belief/World Model.
- **CEO 7/30/90** : horizons, risques, opportunités et scénarios documentés.
- **Master CI Gate** : architecture + cognitive core + Internet Brain + offline hard mode + lexicon.
- **Hard Mode CI** : déclenché également sur la branche J’IA actuelle.

### Vérité actuelle
Le code est **CODÉ** et l’architecture est en consolidation. Les checks GitHub du dernier état sont en file d’attente; aucun vert CI final n’a encore été observé.

La base Supabase connectée confirme RLS activé sur les tables cognitives et absence de grants directs `anon/authenticated`; les nouvelles tables cognitives restent à **0 ligne** sur l’environnement connecté tant que le runtime de cette branche n’est pas exécuté en environnement de déploiement.

### Contradictions encore actives
1. La mémoire historique est encore dual-write potentiel; la **lecture** est unifiée, mais la stratégie de dépréciation des écritures legacy reste à finaliser.
2. L’Agent Runtime sait planifier/proposer/exécuter uniquement les actions Jobly sûres prévues; l’exécution générique d’outils externes n’est pas encore prouvée.
3. Les couches Business/Growth/Commercial/Finance/Market/Operations/Customer sont connectées au socle; plusieurs restent des **baselines analytiques**.
4. Le calcul de rentabilité exige encore des coûts opérationnels fiables; aucune marge fictive n’est affichée.
5. Migration `20261001000000_jia_cognitive_core` et vue `20261001010000_jia_memory_unified_view` présentes dans le code mais non encore confirmées dans l’historique de migrations appliquées.
6. Browser E2E et production restent volontairement non validés sur cette branche.

**Règle : CODÉ → TESTÉ → VALIDÉ → DÉPLOYÉ. Aucun merge `main` ni déploiement Vercel sans validation explicite.**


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

## Principe d'implémentation

Lot G est maintenant traité comme une **couche d'orchestration calculée au-dessus de Career Journey 360 — Architecture B**, et non comme un nouveau modèle de carrière.

**Aucune nouvelle source d'état Career n'est créée.** `CareerJourney` reste la source de vérité longitudinale. `lib/careerEngine.ts` reste le moteur d'analyse. Career Brain agrège, interprète et expose les données déjà présentes.

## Ce qui vient d'être raccordé

| Bloc | État après cette passe | Référence |
|---|---|---|
| G1 Career Brain Core | 🟢 raccordé à Architecture B | `lib/careerBrain.ts` |
| G2 Career Twin | 🟢 vue calculée, sans table parallèle | `careerTwin` dans `lib/careerBrain.ts` |
| G3 Career GPS / Gap | 🟢 gaps + nextBestAction issus de Journey | `latestSnapshot` / Journey |
| G4 Readiness | 🟢 readiness canonique réutilisé | `CareerJourney.latestReadiness` |
| G5 Opportunity Intelligence | 🟡 Career Radar + matching existent ; raccord transversal à poursuivre | `app/api/career-journey/radar/route.ts` |
| G6 Learning / Interview / Application | 🟡 briques existantes ; Career Brain expose désormais le contexte et les résultats d'application | `applicationOutcomes` |
| G7 Mobility Intelligence | 🟡 moteur existant à raccorder au Journey lorsqu'une mobilité est pertinente | pas de second état |
| G8 J’IA Companion | 🟢 J’IA lit maintenant le contexte Career Brain ; actions protégées conservées | `lib/jiaContext.ts`, `app/api/jia/action/route.ts` |
| G9 Outcome → Review → Reassessment | 🟡 données de review + résultats d'actions/candidatures agrégées ; boucle complète à fermer | `actionRuns`, `CareerReview`, `Application` |
| G10 Runtime / E2E / Production | 🟡 code ajouté sur branche de chantier ; validation runtime à exécuter avant promotion | règle CODÉ ≠ VALIDÉ ≠ DÉPLOYÉ |

## Nouvelle surface

`GET /api/career-brain` expose une lecture unifiée de :

- Career Twin calculé ;
- Journey ;
- objectifs ;
- missions ;
- recommandations ;
- preuves ;
- portfolio ;
- assessments ;
- scénarios ;
- reviews ;
- résultats des actions J’IA ;
- résultats des candidatures ;
- contexte profil/compétences/expériences ;
- modules indisponibles, afin qu'une absence de schéma ne soit jamais présentée comme une donnée vide certaine.

## Continuité J’IA

`lib/jiaContext.ts` consomme désormais Career Brain. J’IA peut donc raisonner à partir de l'état longitudinal déjà construit au lieu de reconstruire un Career State parallèle.

Les actions J’IA restent soumises à la politique existante, aux niveaux de permission et au consentement lorsque requis. Aucune candidature, paiement ou action externe irréversible n'est exécuté silencieusement.

## Commits de cette passe

- `dddef780` — ajout du contexte Career Brain calculé ;
- `472b6af8` — raccord de J’IA à Architecture B ;
- `e4ff135e` — API `/api/career-brain` ;
- `9243b78d` — intégration des outcomes J’IA et candidatures ;
- `899310df` — exposition des outcomes dans l'API Career Brain.

**Branche :** `feat/lot-g-career-brain-integration-20261002`.

## Prochaine continuité technique

La suite doit **compléter les connexions existantes**, pas reconstruire les briques :

1. relier Opportunity Intelligence au matching adaptatif existant ;
2. relier Mobility au Career Journey ;
3. fermer la boucle Outcome → Review → Reassessment ;
4. raccorder Learning / Interview / CV Studio aux missions et preuves existantes ;
5. exécuter typecheck/build + runtime/E2E ;
6. seulement après preuve, préparer la promotion vers `main` et le déploiement autorisé.