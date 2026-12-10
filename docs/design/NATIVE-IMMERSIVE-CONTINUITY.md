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

# 10/12/2026 — B2.4 complément UI et qualification

- 48592601594 vérifié SUCCESS 3/3. Six campagnes antérieures 18/18 contrôles techniques réussis, aucune qualification hébergée complète implicite.
- 18c88ed2 run 48594349041 déclenché. Complément : test Compose OTP 10 chiffres, bouton initial désactivé, état erreur sans succès, continuation explicite seulement sur état confirmé simulé. Garde nonce après réponse tardive. Login adopte formulaire défilable séparé, header compact et footer permanent comme activation/recovery/OTP ; recette petits écrans et clavier encore nécessaire.
- Pas de nouvelles routes intégralement natives ; 4/117 + 3 partielles. Inscription initiale, identité finale, Google/onboarding, choix d'univers et shell persistant entre routes restent ouverts. Pas de production, pas de changement de politiques ni secrets.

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

# 10/12/2026 — B2.3 QA et footer juridique partagé

- Après cd560075 : footer NativeKycFooter réutilise textes intégraux des deux pages légales déjà natives, conditions et confidentialité dans dialogue sans quitter formulaire, année réelle, boutons accessibles. Raccordement login/recovery/activation ; sur login encore dans scroll, donc exigence footer permanent tous écrans non close. Aucun nouveau contenu juridique ni suppression de réserves.
- Test Compose NativeActivationFlowTest : simulation gateway, code 6 puis setup exactement 3 clés, configuration ne vaut pas activation, e-mail 8 chiffres dans plage 6–10, confirmation seulement activated=true. Pas un test fournisseur réel. Nouveau SHA CI à relever.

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

# 10/12/2026 — B3.1 / B7.2 et durcissement B2.2

- B3.1 : vrai tiroir latéral Material 3 (ModalNavigationDrawer) remplace le menu débordant sur mobile. Expose uniquement les racines secondaires déjà autorisées, fermeture quand rôle/visibilité change; quatre destinations principales et rail large intacts. Talent « Offres » conforme prompt. Pas d'ajout de droits. Tiroir global complet (CV, Campus, Event, Community, Mobility, profil, notifications) reste à auditer et raccorder selon guards, non déclaré fini.
- B7.2 : /download réellement codée en Compose dans launcher, cas APK déjà installé et action Ouvrir JOBLY vers racine; comportement installation navigateur/PWA inchangé. Test route exacte, query refusée et ouverture launcher. Compteur code 4/117 (3,42%), deux routes partielles; qualification en attente.
- B2.2 durcissement : lecture JSON bornée mais intégrale, refus redirections maintenu; zone de formulaire récupération indépendante et header décoratif omis si hauteur insuffisante (clavier/paysage). Contrats et tests CI ajoutés. Ne pas déclarer résolution de tous critères d'accessibilité ni enveloppe persistante multi-routes.
- Aucun changement API, base, production ou fournisseur. CI nouvelle révision requise, puis preview isolée avec configuration de laboratoire et APK correspondant. 

---

# 10/12/2026 — B2.2, récupération native + corrections UI prompt maître

- B2.1 run 48587828567 (ed6a78c5) SUCCESS 3/3 (privacy, émulateur, APK); intégration hébergée non prouvée.
- Lecture exacte prompt maître sections E/G/I/J, lib/recovery-policy.ts, app/auth/recovery/page.tsx, app/api/auth/recovery/route.ts et lib/server-recovery.ts. Récupération native Compose FR en option sur client compatible et flag serveur/client activé : demande e-mail, mode identifiant/mot de passe, code fournisseur 6–10, nouveau mot de passe + confirmation sans ancien secret, renvoi, état serveur et réserve de révocation. Transport HTTPS direct vers API existante, sans redirection, cookie de preuve chiffrée limité à la requête récupération et mémoire, pas de stockage natif, aucun nouveau droit ni modification IAM. Tests contrat ajoutés. Retour Web conservé. Aucun test réel d'envoi/réinitialisation ni validation sur appareil physique exécuté.
- Header KYC : date/heure locale réelle, actualisée au premier plan; textes décoratifs omis si police >1,3, logo conservé; blocage retour connexion pendant soumission. Enveloppe récupération conserve la même instance du header entre étapes. Ne pas déclarer enveloppe persistante entre toutes routes KYC : encore ouverte. Invitation mail, cloche, zones visages, polices, autres langues, activation native, onboarding et OAuth ouverts.
- Compteur strict inchangé 3/117, deux routes partielles. B2 reste jaune. Aucune production, configuration secret, API ni DB modifiée; isolation preview toujours nécessaire. Prochain lot : qualification B2.2 et activation native + B3 drawer, puis couverture par page.

---

# 10/12/2026 — Reprise B2.1 : code ed6a78c53af019f005b0af68cccdf5aed4981cbd

- Campagne précédente 48585060548 : 3/3 SUCCESS, tests privacy, instrumentation émulateur, APK debug signé. 
- Nouvelle campagne [48587828567](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48587828567), déclenchée par le commit de construction B2.1. Relevé exact : [{"name":"android-emulator-smoke","id":149299136278,"status":"in_progress","conclusion":null},{"name":"android-debug-build","id":149299136976,"status":"in_progress","conclusion":null},{"name":"privacy-tests","id":149299139182,"status":"completed","conclusion":"success"}]. Aucun résultat ultérieur présumé. 
- B2.1 : écran de connexion Compose en option explicite FR, hero existant, identifiant/mot de passe et préférence de session, même loginWithUsernamePassword et session-manager. Canal WebMessageListener dédié, frame principale, origine HTTPS exacte, URL racine autorisée, nonce, replyProxy lié au document; secret en mémoire vers le client JOBLY de confiance uniquement, pas de cache de session natif ni changement API/DB. Réserves de qualification et détails dans [NATIVE-IMMERSIVE-CONTINUITY.md](NATIVE-IMMERSIVE-CONTINUITY.md).
- Vercel : projet jobly-c0.6.5.1, preview historique da669d21 READY, aucun déploiement listé pour work/jobly-native-immersive-360-20261210 au contrôle. Métadonnées seules (sans déchiffrement) : les 4 variables Supabase de laboratoire sont spécifiques à e2e/recette; les variables communes couvrent aussi production. Ne PAS déployer ni tester IAM sur la nouvelle branche tant que l'isolation explicite des variables de laboratoire et l'origine du nouvel APK ne sont pas établies. Ne pas déplacer aveuglément e2e/recette, ne pas exposer secrets. Aucune production modifiée. 
- Compteur de migration stricte inchangé 3/117 (2,56%), / partiellement migrée. B2 jaune; 7e photo, autres formulaires KYC, OAuth/deep links et qualification E2E restent ouverts. Prochain mandat : isoler preview de cette branche, obtenir APK concordant, tester connexion réelle/erreurs/expiration/rôles/replay puis poursuivre les formulaires. 

---

# 10/12/2026 — Passe B2.1, connexion native optionnelle (qualification en attente)

- Base exacte b48db1c140ebf1fce8df55d2b8835291c28afec2. La campagne 48585060548 sur 6fc8d3be est vérifiée SUCCESS 3/3 : privacy-tests 149289129840, android-emulator-smoke 149289130803 et android-debug-build 149289131332, signature et artefacts APK debug. Aucun appareil physique.
- B2.1 : NativeLoginScreen.kt (Compose, identifiant 1–40, mot de passe masqué, choix de session, chargement et erreurs, hero réel). Accès explicite depuis écran login FR sur client hébergé compatible ; les autres langues, Google, activation, récupération et inscription gardent le parcours Web existant. Le launcher conserve une WebView unique ; MainActivity ajoute un canal dédié restreint à origine HTTPS exacte, frame principale, URL d'entrée et nonce, replyProxy lié au document ; aucun secret dans URL, logs, stockage natif ou evaluateJavascript. L'identifiant/mot de passe passent en mémoire vers le client de confiance, qui réutilise exactement loginWithUsernamePassword et session-manager, avec les mêmes politiques serveur et redirection. Ne pas déclarer ce canal équivalent à une session Android autonome. Pas de modification API/DB.
- Tests ajoutés (contrat d'origine/path/nonce, garde session, mot de passe masqué), pas encore exécutés. Le client preview historique ne contient pas encore la nouvelle négociation : qualification intégrée requiert un déploiement preview isolé de cette branche et APK concordant. Aucun déploiement production demandé. Ne pas augmenter le compteur de routes entièrement migrées : 3/117; racine partiellement migrée B2.1. La 7e photo mail et polices restent ouvertes. 
- Prochaines étapes : vérifier build/typecheck/instrumentation et test de bout en bout sur preview compatible (succès réel, identifiant/mot de passe incorrects, activation, annulation, absence de replay, redirection/rétablissement session, changement de document, navigation arrière et absence d'interception hors origine) ; finir enveloppe KYC persistante et autres formulaires, OAuth/deep links. Les 174/174 recettes historiques sont préservées mais ne qualifient pas cette nouvelle passe.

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

# JOBLY — Refonte native immersive 360° : reprise B0 / B1 / B7
Base qualifiée 8a77bd8dee139c26b0d83a317a180e7ed655cd68; main 7d6b0411c2dc814f1b3ec88db9e660d8a912dfc2, divergent 358/5, aucun merge aveugle. Reprise de 31/31 jobs et 174/174 assertions hébergées sur ancien candidat da669d21; aucune nouvelle qualification métier présumée. Branche work/jobly-native-immersive-360-20261210. Prompt maître et sept PNG copiés par SHA Git exact; photo téléphone 542c024e ne vaut pas invitation email. B0 inventaire source 117 pages et 217 API, 1972 entrées tree non tronqué; matrice JSON native-route-register-20261210.json. Attribution initiale lots {"B4":37,"B7":25,"B2":7,"B6":33,"B5":15}, contrats métier/roles/actions à auditer avant migration. B1 palette native fixe conforme mandat, mode dark, composants Compose existants et bridge palette alignés, système typographique existant conservé (polices demandées non embarquées), ancien test dynamic-first remplacé par assertion contractuelle explicite. B7 trois pages publiques Compose réellement codées et raccordées au vrai launcher (privacy, terms, découvrir), contenu juridique exact conservé y compris réserves, navigation retour, offline local, aucune modification API. 114 routes encore fallback à migrer. Test instrumenté launcher et contrôle routes, CI Android sur branche dédiée, APK cible preview E2E da669d21. Aucune production modifiée. Aucune page métier authentifiée déclarée native, ni aucune validation physique. B2 auth/KYC + photos : prochaine priorité, préserver tous flux V2 et ne jamais utiliser le téléphone comme email; B3 navigation quatre destinations et tiroir à migrer avec parité; B4–B6 et autres B7 restent à construire. B8/B9 à qualifier. Pas de vert avant logs CI et captures/recette.
