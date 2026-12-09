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

# CHECKPOINT B02 — Architecture de l'information / passe 1 sur 2 — 08/12/2026

Mandat : suivre le canevas séquentiellement. B02 exclusivement ; B03/B04/B08 non lancés. Alpha, Ultra exclusivement, périmètre Android intégral, sans extension métier.

- Matrice contractuelle versionnée : [JOBLY-ALPHA-B02-NAVIGATION.json](JOBLY-ALPHA-B02-NAVIGATION.json), commit 523857f7b02c3c3de9e16d8670fa69174306f97c. Baseline 10ae143624b7e497b200c7d339d9bd6449b28d91. Comparaison exhaustive avec arbre Git non tronqué : 117/117 routes classées, 0 omission, 0 doublon, 0 route fictive. Relecture JSON après commit : 117 entrées distinctes.
- Répartition : 24 racines d'onglet entre profils, 17 entrées tiroir, 8 compte/profil, 43 sous-destinations, 25 parcours directs/auth/partage. Audiences UX : Talent 31, Recruiter 13, Partner 6, Mobility Partner 8, Institution 2, Admin 17, partagé conditionnel 18, parcours public/token/auth 22. Ces catégories n'octroient aucun droit ; préserver les gardes et entitlements serveur, notamment les tokens et rôles ADMIN/Institution.
- Candidat : Accueil, Emplois, J’IA, Candidatures, Carrière. Recruteur : Accueil, Offres, Talents, Candidatures, ATS. Partenaire : Accueil, Parrainage, Paiements. Mobilité partenaire : Accueil, Demandes, Dossiers, Financements. Institution : Accueil, Mobilité. Admin : Accueil, Comptes, Opérations, Finances, Pilotage. Aucun onglet artificiel pour atteindre cinq dans tous les espaces.
- Le profil professionnel Talent est une sous-destination Carrière (/talent/profile, composant TalentShowcaseStudio) ; icône profil = compte, sécurité, préférences, identité, changement d'espace autorisé. Ne pas supprimer les fonctions de profil existantes. J’IA : /ai/companion existe (Career Companion), mais n'est pas la conversation complète ; réutiliser JiaConversationSurface/présence et contrat existants, destination logique à concrétiser. Carrière : /career-os comme hub proposé, Career Brain et Journey conservés.
- Audit direct BottomNav : quatre premiers + Plus, router.replace ; PageHeader duplique destinations et menu global ; laboratoire Android 4 tabs, pile unique, menu paramètres/à propos, données non connectées. B02-P2 doit corriger l'organisation cible, sans anticiper B03 (migration native). Tiroir uniquement secondaire, actions ⋮ strictement contextuelles, masquées si non disponibles, confirmations destructives, pas d'action factice. Raccourcis accueil = liens canoniques, pas d'écrans concurrents. Historique et deep links à conserver.
- Notifications : page existante explicitement sans moteur backend dans le code lu. Mon Afrique, Messagerie, Entreprises : pas de page autonome dans l'arbre ; recenser capacités internes/API avant tout lien, ne pas inventer une fonctionnalité. Anomalie à examiner : /bons-plans renvoie vers /login?next=... sans page /login dans l'arbre ; possible réécriture non vérifiée, ne pas conclure à une panne avant contrôle. Les actions CV/offre/candidature/J’IA sont candidates et à vérifier contre les handlers réels en P2.
- Statut : P1 exécutée (contrat de navigation et couverture des routes), P2 non lancée (raccordement et tests des destinations, garde des rôles/actions et contrôle des parcours). Pas de validation runtime, de conformité 1–3 gestes ni de preuve de non-régression métier à ce stade. Aucune modification applicative/PROD, aucun déploiement. Prochaine passe unique B02-P2. Réserves Identity V2 et Ultra maintenues.

---

# JOBLY Android Alpha — B01 passe 1/1 — 08/12/2026

## Décisions exécutoires (priment sur les notes historiques)
- Mandat utilisateur : Android Alpha, application entière, **J’IA Ultra exclusivement**. Supprimer de la cible produit les niveaux High, Adaptive, avatar 2D, sprites et clips substitutifs ; préserver les actifs et moteurs historiques pour référence et non-régression hors chantier. Aucun rendu inférieur ne doit être présenté comme Ultra. Appareil incapable : expliquer l'indisponibilité graphique, conserver l'assistance textuelle/vocale accessible, sans basculer vers un avatar inférieur. Pas de promesse de compatibilité GPU universelle. Le choix de moteur natif et les budgets restent à qualifier en B08/B11.
- J’IA : identité officielle inchangée, véritable mesh 3D, textures PBR haute définition, cheveux/peau/yeux naturels, rig corps/mains/visage, blendshapes/visèmes, regard, micro-expressions, éclairage cinématique, voix synchronisée, gestes sémantiques et présence contextuelle. Réutiliser modèle, contrôleur et contrat Brain existants ; aucun nouvel état métier. Interdiction de transmettre les contenus sensibles ou contourner le consentement.
- Candidat : cinq onglets Accueil, Emplois, J’IA, Candidatures, Carrière. Tiroir = univers secondaires, profil = compte/sécurité/préférences, ⋮ = actions de l'écran exclusivement. Autres rôles : destinations adaptées à leur métier ; B02 fige matrice route/rôle/action. 1–2 gestes courant, 3 max secondaire, zéro doublon injustifié, zéro écran orphelin.
- Compose + Material3 + Navigation3, backstack par onglet/restauration, Predictive Back, adaptatif rail/tablette, gestes natifs, accessibilité, FR/EN ; migration incrémentale, conserver Auth, liens profonds, WebView externe protégée et SMS. Préserver Career Journey Architecture B, recrutement 360, J’IA Brain/Policy, offline et sécurité.
- Plan 12 bulks / 25 passes estimées : B01 inventaire 1 ; B02 IA/navigation 2 ; B03 migration native 3 ; B04 design system 2 ; B05 candidat 2 ; B06 recruteur 2 ; B07 autres rôles 2 ; B08 Ultra 3 ; B09 motion 2 ; B10 intégration 2 ; B11 performance/accessibilité 2 ; B12 qualification 2. Groupement cible 8–10 cycles, pas une garantie.

## Baseline reproductible
Branche active `fix/jobly-b1-freshness-20261201`, SHA `04c4a028a697ecdddb80b89a2ba4a6339d9ee063`, antérieure à cette mise à jour documentaire. Comparaison avec main c1ea3d92 : divergence 73 commits en avance, 1 en retard ; ne pas écraser main ni perdre le commit documentaire Identity V2. Base d'intégration à réconcilier avec main avant livraison. Arbre Git récursif non tronqué : 1171 fichiers, 117 pages, 216 points d'entrée API, 15 fichiers Android, 145 assets J’IA. Ce sont des fichiers/routes, non un nombre de fonctionnalités ni une preuve de disponibilité.
- Laboratoire debug ExperiencePreviewActivity déjà Compose/Material3/NavDisplay 1.0.1 ; quatre destinations, données non connectées, historique unique, menu paramètres/à propos ; MainActivity de production reste WebView sécurisée. Ne pas prétendre migration native achevée. Le précédent 4+Plus est remplacé comme cible Android candidat par cinq onglets.
- JIA3D.tsx utilise useGLTF/Three.js, détection bones/morphs et animation ; JIAProcedural3D/JIAFallback existent, rig 2D et clips également. Aucun modèle inspecté visuellement ni rig certifié. GLB présents (blob / octets) :
  - `public/jia/jia-officielle.glb` : `3dcbd58314cec0ba1e7590bab56e1338bf1d1b71` / 1863836.
  - `public/jia/source/JIA_01_Image3D.glb` : `74e387a36bae7e5e06fc24ed3e23566961ea4e4c` / 1814384.
  - `public/jia/source/JIA_02_Character3D_Base.glb` : `3cc0c76e00faa9526ce751ba26e134b41bdfe2ca` / 759820.

- CI exacte SHA : 7/8 campagnes SUCCESS : Afrique 48093123501, B5 48093123003, Android 48093123230, Security 48093123002, B1 48093123064, B234 48093122983, Build 48093122856 ; Identity V2 48093122908 CANCELLED, non verte. Ne pas agréger les anciennes révisions. Pas de nouveau test runtime dans B01 documentaire.
- Identity V2 NO-GO commercial, backup/restauration intégrale, OTP/Institution natifs, preview E2E isolée, APK final matériel, réconciliation durable : réserves conservées. Aucun changement PROD, déploiement, migration, compte, paiement, ni dépense.

## Référentiel de non-régression
L'annexe exhaustive des chemins sur la SHA ci-dessus constitue la base de couverture technique. B02 doit associer chaque route à son rôle, destination canonique, actions et tests ; B03–B10 préserver contrats API, permissions et parcours, et signaler les routes historiques/alias. B08 doit analyser réellement les GLB (mesh/skins/morphs/textures/clips), valider fidélité visuelle avant intégration, supprimer les fallbacks graphiques inférieurs de la cible Ultra et tester sur appareils compatibles. B12 exige preuve CI exacte, E2E, captures et APK réel. Les fonctions internes aux pages, habilitations effectives, état des branches historiques et capacités GPU ne sont pas certifiés par l'arbre seul ; inventaire sémantique à compléter dans B02, sans nouveau bulk.
B01 : passe d'inventaire technique exécutée ; inventaire fonctionnel exhaustif/non-régression runtime non certifiés. Prochaine passe B02-1 (matrice par rôle), en parallèle B03-1, B04-1, B08-1 après contrôle des dépendances. 

## Annexe — inventaire exact de la baseline
### Pages Next.js (117)

- `app/abonnement/page.tsx`
- `app/admin-setup/page.tsx`
- `app/admin/accounts/[id]/page.tsx`
- `app/admin/accounts/page.tsx`
- `app/admin/analytics/page.tsx`
- `app/admin/community/page.tsx`
- `app/admin/events/payments/page.tsx`
- `app/admin/finance/page.tsx`
- `app/admin/jia/chat/page.tsx`
- `app/admin/jia/page.tsx`
- `app/admin/jobs/reprocess/page.tsx`
- `app/admin/mobility/page.tsx`
- `app/admin/page.tsx`
- `app/admin/partners/create/page.tsx`
- `app/admin/payments/sms/page.tsx`
- `app/admin/promo-codes/page.tsx`
- `app/admin/support/page.tsx`
- `app/admin/workspaces/[code]/page.tsx`
- `app/admin/workspaces/page.tsx`
- `app/ai/application/page.tsx`
- `app/ai/companion/page.tsx`
- `app/ai/interview/page.tsx`
- `app/ai/learning/page.tsx`
- `app/applications/review/[id]/page.tsx`
- `app/auth/activation/page.tsx`
- `app/auth/callback/page.tsx`
- `app/auth/recovery/page.tsx`
- `app/auth/reset-password/page.tsx`
- `app/bons-plans/mobility/page.tsx`
- `app/bons-plans/mobility/partner/dashboard/page.tsx`
- `app/bons-plans/mobility/partner/demandes/page.tsx`
- `app/bons-plans/mobility/partner/dossiers/page.tsx`
- `app/bons-plans/mobility/partner/financements/page.tsx`
- `app/bons-plans/mobility/partner/logements/page.tsx`
- `app/bons-plans/mobility/partner/rapports/page.tsx`
- `app/bons-plans/mobility/partner/trajets/page.tsx`
- `app/bons-plans/mobility/partner/validations/page.tsx`
- `app/bons-plans/mobility/talent/pass/page.tsx`
- `app/bons-plans/mobility/talent/programs/page.tsx`
- `app/bons-plans/mobility/talent/request/page.tsx`
- `app/bons-plans/mobility/talent/status/page.tsx`
- `app/bons-plans/page.tsx`
- `app/campus/page.tsx`
- `app/candidatures/gmail/page.tsx`
- `app/candidatures/page.tsx`
- `app/career-brain/page.tsx`
- `app/career-gap/page.tsx`
- `app/career-gps/page.tsx`
- `app/career-journey/page.tsx`
- `app/career-os/page.tsx`
- `app/career/recruitment360/[applicationId]/page.tsx`
- `app/career/recruitment360/[applicationId]/review/page.tsx`
- `app/communities/[id]/page.tsx`
- `app/communities/page.tsx`
- `app/cv/page.tsx`
- `app/cv/share/[token]/page.tsx`
- `app/dashboard/page.tsx`
- `app/decouvrir-jobly/page.tsx`
- `app/download/page.tsx`
- `app/ecosystem/page.tsx`
- `app/events/[id]/page.tsx`
- `app/events/create/page.tsx`
- `app/events/page.tsx`
- `app/events/payment/[paymentId]/page.tsx`
- `app/institution/login/page.tsx`
- `app/institution/mobility/page.tsx`
- `app/institution/page.tsx`
- `app/jia/android-assist/page.tsx`
- `app/jia/extension/page.tsx`
- `app/jia/share/page.tsx`
- `app/jobly-id/page.tsx`
- `app/jobs/[id]/page.tsx`
- `app/jobs/page.tsx`
- `app/join/page.tsx`
- `app/legal/privacy/page.tsx`
- `app/legal/terms/page.tsx`
- `app/market-intelligence/page.tsx`
- `app/notifications/page.tsx`
- `app/offline/page.tsx`
- `app/offre/[id]/page.tsx`
- `app/onboarding/page.tsx`
- `app/opportunities/page.tsx`
- `app/opportunity-radar/page.tsx`
- `app/page.tsx`
- `app/partner/kyc/page.tsx`
- `app/partner/login/page.tsx`
- `app/partner/onboarding/page.tsx`
- `app/partner/page.tsx`
- `app/partner/payment/page.tsx`
- `app/partner/profile/page.tsx`
- `app/partner/referral/page.tsx`
- `app/partner/settings/page.tsx`
- `app/pass/[code]/page.tsx`
- `app/public/recruitment-listing/[token]/page.tsx`
- `app/readiness/page.tsx`
- `app/recruiter/applications360/page.tsx`
- `app/recruiter/ats/page.tsx`
- `app/recruiter/candidatures/page.tsx`
- `app/recruiter/discover/[token]/page.tsx`
- `app/recruiter/jobs/[id]/page.tsx`
- `app/recruiter/jobs/new/page.tsx`
- `app/recruiter/jobs/page.tsx`
- `app/recruiter/listings/page.tsx`
- `app/recruiter/mobility/page.tsx`
- `app/recruiter/onboarding/page.tsx`
- `app/recruiter/page.tsx`
- `app/recruiter/profile/page.tsx`
- `app/recruiter/settings/page.tsx`
- `app/recruiter/talents/page.tsx`
- `app/recruiter/talents/profile/page.tsx`
- `app/settings/page.tsx`
- `app/shared/analytics/[token]/page.tsx`
- `app/support/page.tsx`
- `app/talent/cvs/original/page.tsx`
- `app/talent/cvs/page.tsx`
- `app/talent/profile/page.tsx`
- `app/talent/settings/page.tsx`

### Entrées API (216)

- `app/api/account/backup/files/cv/route.ts`
- `app/api/account/backup/route.ts`
- `app/api/admin/accounts/[id]/activation/route.ts`
- `app/api/admin/accounts/[id]/route.ts`
- `app/api/admin/accounts/route.ts`
- `app/api/admin/analytics/decisions/[id]/route.ts`
- `app/api/admin/analytics/export/route.ts`
- `app/api/admin/analytics/refresh/route.ts`
- `app/api/admin/analytics/reports/route.ts`
- `app/api/admin/analytics/reports/share/route.ts`
- `app/api/admin/analytics/route.ts`
- `app/api/admin/bootstrap/route.ts`
- `app/api/admin/context/route.ts`
- `app/api/admin/events/manual-payments/[submissionId]/review/route.ts`
- `app/api/admin/events/manual-payments/route.ts`
- `app/api/admin/finance/overview/route.ts`
- `app/api/admin/jia/ceo/route.ts`
- `app/api/admin/jia/chat/route.ts`
- `app/api/admin/jia/intelligence/route.ts`
- `app/api/admin/moderation/community/[id]/route.ts`
- `app/api/admin/moderation/community/route.ts`
- `app/api/admin/partners/create/route.ts`
- `app/api/admin/promo-codes/route.ts`
- `app/api/admin/support/tickets/[id]/messages/route.ts`
- `app/api/admin/support/tickets/[id]/route.ts`
- `app/api/admin/support/tickets/route.ts`
- `app/api/admin/workspaces/route.ts`
- `app/api/ai/[operation]/route.ts`
- `app/api/applications/[id]/cv/route.ts`
- `app/api/applications/[id]/route.ts`
- `app/api/applications/[id]/submit/route.ts`
- `app/api/applications/batch/route.ts`
- `app/api/applications/bulk-check/route.ts`
- `app/api/applications/letter-import/route.ts`
- `app/api/applications/official-listing-consent/route.ts`
- `app/api/applications/route.ts`
- `app/api/auth/activation/contact/route.ts`
- `app/api/auth/activation/route.ts`
- `app/api/auth/complete-signup/route.ts`
- `app/api/auth/identity-status/route.ts`
- `app/api/auth/profile-photo/route.ts`
- `app/api/auth/recovery/route.ts`
- `app/api/auth/talent-ad/route.ts`
- `app/api/auth/talent-showcase/image/route.ts`
- `app/api/auth/talent-showcase/route.ts`
- `app/api/auth/username/check/route.ts`
- `app/api/auth/username/login/route.ts`
- `app/api/auth/username/suggest/route.ts`
- `app/api/auth/video-pitch/route.ts`
- `app/api/auth/whatsapp/request/route.ts`
- `app/api/auth/whatsapp/verify/route.ts`
- `app/api/bon-plans/[id]/comments/route.ts`
- `app/api/bon-plans/[id]/interactions/route.ts`
- `app/api/bon-plans/[id]/moderation/route.ts`
- `app/api/bon-plans/moderation/route.ts`
- `app/api/bon-plans/route.ts`
- `app/api/campus/institutions/route.ts`
- `app/api/campus/opportunities/route.ts`
- `app/api/career-brain/route.ts`
- `app/api/career-journey/assessments/route.ts`
- `app/api/career-journey/missions/route.ts`
- `app/api/career-journey/portfolio/route.ts`
- `app/api/career-journey/radar/route.ts`
- `app/api/career-journey/reassess/route.ts`
- `app/api/career-journey/route.ts`
- `app/api/career-os/route.ts`
- `app/api/community/[id]/membership/route.ts`
- `app/api/community/[id]/posts/[postId]/comments/route.ts`
- `app/api/community/[id]/posts/[postId]/reactions/route.ts`
- `app/api/community/[id]/posts/[postId]/report/route.ts`
- `app/api/community/[id]/posts/route.ts`
- `app/api/community/posts/route.ts`
- `app/api/community/route.ts`
- `app/api/company-logo/image/route.ts`
- `app/api/company-logo/route.ts`
- `app/api/company-profile/route.ts`
- `app/api/cron/jia-watch/route.ts`
- `app/api/cron/jobly-analytics/route.ts`
- `app/api/cv-share/[token]/pdf/route.ts`
- `app/api/cv-share/[token]/route.ts`
- `app/api/cv-share/route.ts`
- `app/api/device-sessions/[deviceId]/route.ts`
- `app/api/device-sessions/route.ts`
- `app/api/entitlements/route.ts`
- `app/api/events/[id]/ecosystem/route.ts`
- `app/api/events/[id]/feature/route.ts`
- `app/api/events/[id]/route.ts`
- `app/api/events/media/route.ts`
- `app/api/events/payments/[paymentId]/manual/route.ts`
- `app/api/events/payments/proof/route.ts`
- `app/api/events/route.ts`
- `app/api/institution/auth/login/route.ts`
- `app/api/institution/auth/logout/route.ts`
- `app/api/institution/dashboard/route.ts`
- `app/api/institution/intelligence/route.ts`
- `app/api/institution/mobility/applications/route.ts`
- `app/api/institution/mobility/dashboard/route.ts`
- `app/api/institution/mobility/funding/allocate/route.ts`
- `app/api/institution/mobility/funding/disburse/route.ts`
- `app/api/institution/mobility/programs/route.ts`
- `app/api/institution/mobility/providers/assign/route.ts`
- `app/api/institution/mobility/providers/route.ts`
- `app/api/institution/overview/route.ts`
- `app/api/jia/action/route.ts`
- `app/api/jia/brain/route.ts`
- `app/api/jia/cognitive/route.ts`
- `app/api/jia/context/route.ts`
- `app/api/jia/conversations/route.ts`
- `app/api/jia/cycle/route.ts`
- `app/api/jia/events/route.ts`
- `app/api/jia/extension/download/route.ts`
- `app/api/jia/health/route.ts`
- `app/api/jia/intelligence/outcome/route.ts`
- `app/api/jia/intelligence/route.ts`
- `app/api/jia/internet/route.ts`
- `app/api/jia/memory/route.ts`
- `app/api/jia/predict/route.ts`
- `app/api/jia/preferences/route.ts`
- `app/api/jia/proactive/route.ts`
- `app/api/jia/subscription-nudge/route.ts`
- `app/api/jia/tools/route.ts`
- `app/api/jia/watch-subscriptions/route.ts`
- `app/api/jia/watcher/route.ts`
- `app/api/jobs/[id]/route.ts`
- `app/api/jobs/harvest/route.ts`
- `app/api/jobs/harvest/shadow/route.ts`
- `app/api/jobs/ingest/sources/route.ts`
- `app/api/jobs/reindex/route.ts`
- `app/api/jobs/route.ts`
- `app/api/matches/last-accepted/route.ts`
- `app/api/me/route.ts`
- `app/api/mobility/admin/funding/pending/route.ts`
- `app/api/mobility/admin/funding/verify/route.ts`
- `app/api/mobility/admin/generate-pass/route.ts`
- `app/api/mobility/admin/programs/route.ts`
- `app/api/mobility/admin/programs/verify/route.ts`
- `app/api/mobility/admin/providers/document/route.ts`
- `app/api/mobility/admin/providers/route.ts`
- `app/api/mobility/admin/providers/verify/route.ts`
- `app/api/mobility/estimate/route.ts`
- `app/api/mobility/jia/intelligence/route.ts`
- `app/api/mobility/partner/assignments/route.ts`
- `app/api/mobility/partner/housing/route.ts`
- `app/api/mobility/partner/kyc-document/route.ts`
- `app/api/mobility/partner/me/route.ts`
- `app/api/mobility/partner/reports/route.ts`
- `app/api/mobility/partner/services/route.ts`
- `app/api/mobility/partner/validate/route.ts`
- `app/api/mobility/pass/route.ts`
- `app/api/mobility/program-applications/route.ts`
- `app/api/mobility/programs/route.ts`
- `app/api/mobility/recruiter/agreement/route.ts`
- `app/api/mobility/recruiter/guarantee/route.ts`
- `app/api/mobility/request/route.ts`
- `app/api/notifications/route.ts`
- `app/api/offline/bootstrap/route.ts`
- `app/api/offline/sync/route.ts`
- `app/api/opportunities/route.ts`
- `app/api/opportunity-cascade/route.ts`
- `app/api/partner/ba-onboarding/route.ts`
- `app/api/partner/commissions/route.ts`
- `app/api/partner/distributor/commission-preview/route.ts`
- `app/api/partner/distributor/route.ts`
- `app/api/partner/jia/intelligence/route.ts`
- `app/api/partner/profile/route.ts`
- `app/api/pass/[code]/route.ts`
- `app/api/payments/[id]/reconcile/route.ts`
- `app/api/payments/[id]/refund/route.ts`
- `app/api/payments/[id]/route.ts`
- `app/api/payments/[id]/verify/route.ts`
- `app/api/payments/route.ts`
- `app/api/payments/sms/config/route.ts`
- `app/api/payments/sms/customer-share/route.ts`
- `app/api/payments/sms/devices/[id]/route.ts`
- `app/api/payments/sms/devices/route.ts`
- `app/api/payments/sms/ingest/route.ts`
- `app/api/profile/route.ts`
- `app/api/promo/redeem/route.ts`
- `app/api/public/home-stats/route.ts`
- `app/api/public/recruitment-listing/[token]/pdf/route.ts`
- `app/api/recruiter/ai-bonus/route.ts`
- `app/api/recruiter/applications/[id]/route.ts`
- `app/api/recruiter/applications/route.ts`
- `app/api/recruiter/discover/[token]/route.ts`
- `app/api/recruiter/gmail/attachment/route.ts`
- `app/api/recruiter/gmail/connect/route.ts`
- `app/api/recruiter/gmail/import/route.ts`
- `app/api/recruiter/gmail/send/route.ts`
- `app/api/recruiter/gmail/status/route.ts`
- `app/api/recruiter/jia/intelligence/route.ts`
- `app/api/recruiter/jobs/[id]/route.ts`
- `app/api/recruiter/jobs/route.ts`
- `app/api/recruiter/profile/route.ts`
- `app/api/recruiter/talents/profile/route.ts`
- `app/api/recruiter/talents/route.ts`
- `app/api/recruitment360/applications/[id]/state/route.ts`
- `app/api/recruitment360/applications/route.ts`
- `app/api/recruitment360/decisions/route.ts`
- `app/api/recruitment360/listings/route.ts`
- `app/api/recruitment360/offers/[id]/respond/route.ts`
- `app/api/recruitment360/reports/route.ts`
- `app/api/shared/analytics/[token]/route.ts`
- `app/api/subscription/route.ts`
- `app/api/support/tickets/[id]/messages/route.ts`
- `app/api/support/tickets/route.ts`
- `app/api/talent/ai-bonus/route.ts`
- `app/api/talent/cv/career-evidence/route.ts`
- `app/api/talent/cv/export/route.ts`
- `app/api/talent/cv/import/route.ts`
- `app/api/talent/cv/original/route.ts`
- `app/api/talent/cv/payment/route.ts`
- `app/api/talent/discoverability/route.ts`
- `app/api/talent/gmail/callback/route.ts`
- `app/api/talent/gmail/connect/route.ts`
- `app/api/talent/gmail/status/route.ts`
- `app/api/webhooks/iclan/route.ts`

### Sources Android (15)

- `apps/android/README.md`
- `apps/android/app/build.gradle.kts`
- `apps/android/app/proguard-rules.pro`
- `apps/android/app/src/androidTest/java/com/jobly/android/MainActivitySmokeTest.kt`
- `apps/android/app/src/debug/AndroidManifest.xml`
- `apps/android/app/src/debug/java/com/jobly/android/ExperiencePreviewActivity.kt`
- `apps/android/app/src/main/AndroidManifest.xml`
- `apps/android/app/src/main/java/com/jobly/android/MainActivity.kt`
- `apps/android/app/src/main/java/com/jobly/android/PaymentSmsDeviceCredentials.kt`
- `apps/android/app/src/main/java/com/jobly/android/PaymentSmsReceiver.kt`
- `apps/android/app/src/main/java/com/jobly/android/PaymentSmsUploadWorker.kt`
- `apps/android/app/src/main/res/values/styles.xml`
- `apps/android/build.gradle.kts`
- `apps/android/gradle.properties`
- `apps/android/settings.gradle.kts`

### Assets J’IA (145)

- `public/jia/jia-officielle.glb`
- `public/jia/outfits/blue/arm_L.webp`
- `public/jia/outfits/blue/arm_R.webp`
- `public/jia/outfits/blue/clips/analyze.mp4`
- `public/jia/outfits/blue/clips/analyze.webm`
- `public/jia/outfits/blue/clips/call-hr.mp4`
- `public/jia/outfits/blue/clips/call-hr.webm`
- `public/jia/outfits/blue/clips/celebrate_jump--2.mp4`
- `public/jia/outfits/blue/clips/celebrate_jump--2.webm`
- `public/jia/outfits/blue/clips/celebrate_jump.mp4`
- `public/jia/outfits/blue/clips/celebrate_jump.webm`
- `public/jia/outfits/blue/clips/chart_up.mp4`
- `public/jia/outfits/blue/clips/chart_up.webm`
- `public/jia/outfits/blue/clips/clap.mp4`
- `public/jia/outfits/blue/clips/clap.webm`
- `public/jia/outfits/blue/clips/ear_touch.mp4`
- `public/jia/outfits/blue/clips/ear_touch.webm`
- `public/jia/outfits/blue/clips/explain_open--2.mp4`
- `public/jia/outfits/blue/clips/explain_open--2.webm`
- `public/jia/outfits/blue/clips/explain_open--3.mp4`
- `public/jia/outfits/blue/clips/explain_open--3.webm`
- `public/jia/outfits/blue/clips/explain_open.mp4`
- `public/jia/outfits/blue/clips/explain_open.webm`
- `public/jia/outfits/blue/clips/explain_small.mp4`
- `public/jia/outfits/blue/clips/explain_small.webm`
- `public/jia/outfits/blue/clips/explain_wide--2.mp4`
- `public/jia/outfits/blue/clips/explain_wide--2.webm`
- `public/jia/outfits/blue/clips/explain_wide.mp4`
- `public/jia/outfits/blue/clips/explain_wide.webm`
- `public/jia/outfits/blue/clips/hand_chest.mp4`
- `public/jia/outfits/blue/clips/hand_chest.webm`
- `public/jia/outfits/blue/clips/hand_fold--2.mp4`
- `public/jia/outfits/blue/clips/hand_fold--2.webm`
- `public/jia/outfits/blue/clips/hand_fold.mp4`
- `public/jia/outfits/blue/clips/hand_fold.webm`
- `public/jia/outfits/blue/clips/money.mp4`
- `public/jia/outfits/blue/clips/money.webm`
- `public/jia/outfits/blue/clips/ok.mp4`
- `public/jia/outfits/blue/clips/ok.webm`
- `public/jia/outfits/blue/clips/point_you.mp4`
- `public/jia/outfits/blue/clips/point_you.webm`
- `public/jia/outfits/blue/clips/reading.mp4`
- `public/jia/outfits/blue/clips/reading.webm`
- `public/jia/outfits/blue/clips/scarf_adjust--2.mp4`
- `public/jia/outfits/blue/clips/scarf_adjust--2.webm`
- `public/jia/outfits/blue/clips/scarf_adjust.mp4`
- `public/jia/outfits/blue/clips/scarf_adjust.webm`
- `public/jia/outfits/blue/clips/scarf_touch--2.mp4`
- `public/jia/outfits/blue/clips/scarf_touch--2.webm`
- `public/jia/outfits/blue/clips/scarf_touch--3.mp4`
- `public/jia/outfits/blue/clips/scarf_touch--3.webm`
- `public/jia/outfits/blue/clips/scarf_touch--4.mp4`
- `public/jia/outfits/blue/clips/scarf_touch--4.webm`
- `public/jia/outfits/blue/clips/scarf_touch.mp4`
- `public/jia/outfits/blue/clips/scarf_touch.webm`
- `public/jia/outfits/blue/clips/searching.mp4`
- `public/jia/outfits/blue/clips/searching.webm`
- `public/jia/outfits/blue/clips/shrug--2.mp4`
- `public/jia/outfits/blue/clips/shrug--2.webm`
- `public/jia/outfits/blue/clips/shrug.mp4`
- `public/jia/outfits/blue/clips/shrug.webm`
- `public/jia/outfits/blue/clips/smile_shy.mp4`
- `public/jia/outfits/blue/clips/smile_shy.webm`
- `public/jia/outfits/blue/clips/smile_soft.mp4`
- `public/jia/outfits/blue/clips/smile_soft.webm`
- `public/jia/outfits/blue/clips/smile_wide--2.mp4`
- `public/jia/outfits/blue/clips/smile_wide--2.webm`
- `public/jia/outfits/blue/clips/smile_wide.mp4`
- `public/jia/outfits/blue/clips/smile_wide.webm`
- `public/jia/outfits/blue/clips/surprised.mp4`
- `public/jia/outfits/blue/clips/surprised.webm`
- `public/jia/outfits/blue/clips/think_chin.mp4`
- `public/jia/outfits/blue/clips/think_chin.webm`
- `public/jia/outfits/blue/clips/think_doubt--2.mp4`
- `public/jia/outfits/blue/clips/think_doubt--2.webm`
- `public/jia/outfits/blue/clips/think_doubt.mp4`
- `public/jia/outfits/blue/clips/think_doubt.webm`
- `public/jia/outfits/blue/clips/think_frown.mp4`
- `public/jia/outfits/blue/clips/think_frown.webm`
- `public/jia/outfits/blue/clips/think_idea.mp4`
- `public/jia/outfits/blue/clips/think_idea.webm`
- `public/jia/outfits/blue/clips/wave_bye.mp4`
- `public/jia/outfits/blue/clips/wave_bye.webm`
- `public/jia/outfits/blue/clips/wave_hi.mp4`
- `public/jia/outfits/blue/clips/wave_hi.webm`
- `public/jia/outfits/blue/clips/writing.mp4`
- `public/jia/outfits/blue/clips/writing.webm`
- `public/jia/outfits/blue/eye_L.webp`
- `public/jia/outfits/blue/eye_R.webp`
- `public/jia/outfits/blue/eyebrows.webp`
- `public/jia/outfits/blue/glasses.webp`
- `public/jia/outfits/blue/hair.webp`
- `public/jia/outfits/blue/hand_L.webp`
- `public/jia/outfits/blue/hand_R.webp`
- `public/jia/outfits/blue/head.webp`
- `public/jia/outfits/blue/mouth.webp`
- `public/jia/outfits/blue/scarf.webp`
- `public/jia/outfits/blue/torso.webp`
- `public/jia/outfits/white/arm_L.webp`
- `public/jia/outfits/white/arm_R.webp`
- `public/jia/outfits/white/clips/arms_crossed.mp4`
- `public/jia/outfits/white/clips/arms_crossed.webm`
- `public/jia/outfits/white/clips/head_tilt_phone.mp4`
- `public/jia/outfits/white/clips/head_tilt_phone.webm`
- `public/jia/outfits/white/clips/point_up.mp4`
- `public/jia/outfits/white/clips/point_up.webm`
- `public/jia/outfits/white/clips/present_laptop--2.mp4`
- `public/jia/outfits/white/clips/present_laptop--2.webm`
- `public/jia/outfits/white/clips/present_laptop.mp4`
- `public/jia/outfits/white/clips/present_laptop.webm`
- `public/jia/outfits/white/clips/show_document.mp4`
- `public/jia/outfits/white/clips/show_document.webm`
- `public/jia/outfits/white/clips/show_phone.mp4`
- `public/jia/outfits/white/clips/show_phone.webm`
- `public/jia/outfits/white/clips/thumbs_up.mp4`
- `public/jia/outfits/white/clips/thumbs_up.webm`
- `public/jia/outfits/white/eye_L.webp`
- `public/jia/outfits/white/eye_R.webp`
- `public/jia/outfits/white/eyebrows.webp`
- `public/jia/outfits/white/glasses.webp`
- `public/jia/outfits/white/hair.webp`
- `public/jia/outfits/white/hand_L.webp`
- `public/jia/outfits/white/hand_R.webp`
- `public/jia/outfits/white/head.webp`
- `public/jia/outfits/white/mouth.webp`
- `public/jia/outfits/white/torso.webp`
- `public/jia/outfits/yellow/README.md`
- `public/jia/outfits/yellow/clips/counting.mp4`
- `public/jia/outfits/yellow/clips/counting.webm`
- `public/jia/outfits/yellow/clips/think_chin--2.mp4`
- `public/jia/outfits/yellow/clips/think_chin--2.webm`
- `public/jia/outfits/yellow/clips/think_chin.mp4`
- `public/jia/outfits/yellow/clips/think_chin.webm`
- `public/jia/outfits/yellow/clips/work_laptop.mp4`
- `public/jia/outfits/yellow/clips/work_laptop.webm`
- `public/jia/outfits/yellow/eye_L.webp`
- `public/jia/outfits/yellow/eye_R.webp`
- `public/jia/outfits/yellow/eyebrows.webp`
- `public/jia/outfits/yellow/glasses.webp`
- `public/jia/outfits/yellow/hair.webp`
- `public/jia/outfits/yellow/head.webp`
- `public/jia/outfits/yellow/mouth.webp`
- `public/jia/outfits/yellow/torso.webp`
- `public/jia/source/JIA_01_Image3D.glb`
- `public/jia/source/JIA_02_Character3D_Base.glb`

### Composants et services J’IA (68)

- `components/JIA/JIA.tsx`
- `components/JIA/JIA3D.tsx`
- `components/JIA/JIAFallback.tsx`
- `components/JIA/JIAProcedural3D.tsx`
- `components/JIA/JIA_Rig.json`
- `components/JIA/clips.ts`
- `components/JIA/clipsManifest.blue.json`
- `components/JIA/clipsManifest.white.json`
- `components/JIA/clipsManifest.yellow.json`
- `components/JIA/gestureMap.ts`
- `components/JIA/movements.ts`
- `components/JIA/rigLayout.ts`
- `components/jia/JiaAvatarExperience.tsx`
- `components/jia/JiaConversationSurface.tsx`
- `components/jia/JiaConversationalQcm.tsx`
- `components/jia/JiaWorkspaceBlocks.tsx`
- `lib/jia/access.ts`
- `lib/jia/agent.ts`
- `lib/jia/android-bridge.ts`
- `lib/jia/autonomy.ts`
- `lib/jia/brain.ts`
- `lib/jia/characterContract.ts`
- `lib/jia/cognitive.ts`
- `lib/jia/conversation-write-guard.ts`
- `lib/jia/eventBus.ts`
- `lib/jia/experience-engine.ts`
- `lib/jia/external-application.ts`
- `lib/jia/gestures.ts`
- `lib/jia/guard.ts`
- `lib/jia/intelligence.ts`
- `lib/jia/internet/cache.ts`
- `lib/jia/internet/changeDetection.ts`
- `lib/jia/internet/confidence.ts`
- `lib/jia/internet/contextualize.ts`
- `lib/jia/internet/crossCheck.ts`
- `lib/jia/internet/extract.ts`
- `lib/jia/internet/fetch.ts`
- `lib/jia/internet/freshness.ts`
- `lib/jia/internet/index.ts`
- `lib/jia/internet/normalize.ts`
- `lib/jia/internet/policy.ts`
- `lib/jia/internet/search.ts`
- `lib/jia/internet/sourceRegistry.ts`
- `lib/jia/internet/types.ts`
- `lib/jia/internet/verify.ts`
- `lib/jia/lexicon.ts`
- `lib/jia/marketWatch.ts`
- `lib/jia/mobilityIntelligence.ts`
- `lib/jia/monAfrique.ts`
- `lib/jia/outfit.ts`
- `lib/jia/partnerIntelligence.ts`
- `lib/jia/policy.ts`
- `lib/jia/qcm.ts`
- `lib/jia/recruiterIntelligence.ts`
- `lib/jia/runtime.ts`
- `lib/jia/selfModel.ts`
- `lib/jia/selfTest.ts`
- `lib/jia/subscriptionNudge.ts`
- `lib/jia/toolRegistry.ts`
- `lib/jia/transversal.ts`
- `lib/jia/visual-variations.ts`
- `lib/jia/watchIntelligence.ts`
- `lib/jia/watchIntelligenceScoring.ts`
- `lib/jia/watchPersistence.ts`
- `lib/jia/watcher.ts`
- `lib/jia/workspace.ts`
- `lib/jiaContext.ts`
- `lib/jiaMemory.ts`

### Workflows CI (27)

- `.github/workflows/africa-harvest-processor.yml`
- `.github/workflows/africa-shadow-crawl.yml`
- `.github/workflows/android-jia.yml`
- `.github/workflows/ci.yml`
- `.github/workflows/extract-v23.yml`
- `.github/workflows/jia-architecture.yml`
- `.github/workflows/jia-cognitive-core.yml`
- `.github/workflows/jia-hard-mode.yml`
- `.github/workflows/jia-internet-brain.yml`
- `.github/workflows/jia-master-gate.yml`
- `.github/workflows/job-offer-ai-normalizer.yml`
- `.github/workflows/jobly-b1-qualification.yml`
- `.github/workflows/jobly-b234-qualification.yml`
- `.github/workflows/jobly-b5-dependency-candidate.yml`
- `.github/workflows/jobly-b5-readiness.yml`
- `.github/workflows/jobly-identity-v2-ui.yml`
- `.github/workflows/jobly-security-core.yml`
- `.github/workflows/offer-360-audit.yml`
- `.github/workflows/offer-migration.yml`
- `.github/workflows/payment-sms.yml`
- `.github/workflows/pr-branch-cleanup.yml`
- `.github/workflows/recruitment360-lot11.yml`
- `.github/workflows/source-registry-integrity.yml`
- `.github/workflows/step2-proof.yml`
- `.github/workflows/vercel-production.yml`
- `.github/workflows/verify-offer-pipeline.yml`
- `.github/workflows/verify-source-registry.yml`

### Recettes et scripts (79)

- `e2e/auth-advanced-browser-smoke.mjs`
- `e2e/auth-session-smoke.mjs`
- `e2e/b1-cleanup-owned.mjs`
- `e2e/b1-harvest-residual.ts`
- `e2e/b1-interaction-matrix.mjs`
- `e2e/b234-parallel-runtime.mjs`
- `e2e/browser-smoke.mjs`
- `e2e/identity-v2-ui-simulation.mjs`
- `e2e/lot0-preflight.mjs`
- `e2e/recover-auth-disposable.mjs`
- `scripts/admin-360-migration-smoke.sql`
- `scripts/africa-country-normalization.mjs`
- `scripts/africa-p0.test.mjs`
- `scripts/android-jia-bridge.test.mjs`
- `scripts/authentication-flow-regression.test.mjs`
- `scripts/b1-billing-sms-integrated-rollback.sql`
- `scripts/b1-cleanup-owned.test.mjs`
- `scripts/b1-closure-boundaries.test.mjs`
- `scripts/b1-device-identity.test.mjs`
- `scripts/b1-listing-token-smoke.sql`
- `scripts/b1-refund-atomic-smoke.sql`
- `scripts/b1-refund-backup-restore.sh`
- `scripts/b5-dependency-candidate.mjs`
- `scripts/b5-gmail-owner-patch.sql`
- `scripts/b5-gmail-owner-smoke.sql`
- `scripts/b5-mobility-assignment-smoke.sql`
- `scripts/b5-mobility-pass-patch.sql`
- `scripts/b5-mobility-pass-smoke.sql`
- `scripts/b5-mobility-repayment-patch.sql`
- `scripts/b5-mobility-settlement-patch.sql`
- `scripts/b5-profile-image.test.mjs`
- `scripts/b5-release-boundaries.test.mjs`
- `scripts/b5-schema-preflight.mjs`
- `scripts/billing-lifecycle.test.mjs`
- `scripts/career-os-gate.mjs`
- `scripts/check-pwa.mjs`
- `scripts/company-logo-fallback.test.mjs`
- `scripts/event-core-p1.test.mjs`
- `scripts/external-application-assistant.test.mjs`
- `scripts/iclan-uat-smoke.mjs`
- `scripts/jia-access.test.mjs`
- `scripts/jia-conversation-migration-smoke.sql`
- `scripts/jia-conversation-write-guard.test.mjs`
- `scripts/jia-experience-engine.test.mjs`
- `scripts/jia-extension-onboarding.test.mjs`
- `scripts/jia-responsive-layout.test.mjs`
- `scripts/jia-session-isolation-integration.test.mjs`
- `scripts/jia-variation-inventory.test.mjs`
- `scripts/jia-watch-intelligence-smoke.mjs`
- `scripts/jia-workspace.test.mjs`
- `scripts/job_freshness_calendar.py`
- `scripts/jobly-identity-bulk1.test.mjs`
- `scripts/jobly-identity-v2-concurrency.sh`
- `scripts/jobly-identity-v2-platform.test.mjs`
- `scripts/jobly-identity-v2.test.mjs`
- `scripts/jobly-institution-overview.test.mjs`
- `scripts/jobly-managed-activation-fixture.sql`
- `scripts/jobly-managed-activation-smoke.sql`
- `scripts/jobly-security-core-migration-smoke.sql`
- `scripts/jobly-security-core.test.mjs`
- `scripts/lib/supabase-batch-query.mjs`
- `scripts/lib/supabase-batch-query.test.mjs`
- `scripts/migrate-offers-to-v5.mjs`
- `scripts/mobility-p1.test.mjs`
- `scripts/offer-pipeline-audit.mjs`
- `scripts/official-listing-jpeg-smoke.ts`
- `scripts/offline-first.test.mjs`
- `scripts/p2-community-bons-plans-campus.test.mjs`
- `scripts/p2-jobly-offer-watermark.test.mjs`
- `scripts/p2-pwned-passwords.test.mjs`
- `scripts/payment-sms-ai.test.mjs`
- `scripts/payment-sms-android.test.mjs`
- `scripts/payment-sms-config.test.mjs`
- `scripts/payment-sms-customer-share.test.mjs`
- `scripts/payment-sms-devices.test.mjs`
- `scripts/payment-sms-matching.test.mjs`
- `scripts/payment-sms-parser.test.mjs`
- `scripts/security-entitlements.test.mjs`
- `scripts/test_job_freshness_calendar.py`

---

## Historique antérieur (conservé, décisions divergentes supplantées par le mandat ci-dessus)

# JOBLY Living Experience — refonte UI/UX (08/12/2026)
Base 27a77594, identité V2 réserves maintenues. Direction proposée Alpha évolutive : Bleu #1264EB / canari #FFD21A / encre #0A1931, Plus Jakarta Sans Web, typographie Material 3 native, couleurs dynamiques à intégrer avec conservation marque. Conserver logo/photo officiels, panneau accueil carré 80 % transparent et phrases 6s, FR/EN. Aucun changement métier.
Passe initiale : composants communs Web quatre destinations principales + Plus (aucune destination supprimée), tiroir gauche, menu trois points à droite, maintien profil/notifications/admin, zones tactiles et animation douce avec reduced-motion. Avatar J'IA 3D officiel réutilisé à la demande dans mode scène ; repli présence existante, pas de changement conversation/voix ; vérifier rendu GLB, consommation, cadrage. Android : vrai laboratoire debug Compose Material3, NavDisplay 1.0.1 stable, tiroir, rail adaptatif, barre, menu, transitions et predictive back ; accès aux vrais parcours via MainActivity historique, aucun privilège. Pas de déploiement. 
Suite par quatre chantiers coordonnés : 1) accueil et ouverture (splash logos officiels, restauration session sans délai, typographie locale, scroll hiérarchisé répétable) ; 2) migration native incrémentale des écrans et navigation par rôle (backstack persisté, geste système, edge-to-edge, tiroir/menu, rail/tablettes, préserver deep links et bridge) ; 3) J'IA 3D (qualification GLB réelle, lumière, rig, mouvements, économie GPU, repli, accessibilité) ; 4) recette Web/PWA/Android (captures, emu, appareil, non-régression fonctionnelle). 
La qualification Identity V2 demeure indépendante : NO-GO commercial et sauvegarde/restauration/preview/OTP. Ne pas attribuer résultats anciens au nouveau SHA. Préserver travail existant et aucun changement de PROD.
Sources architecture : https://developer.android.com/jetpack/androidx/releases/navigation3 ; https://developer.android.com/guide/navigation/navigation-3/recipes/animations ; https://developer.android.com/develop/ui/compose/components/drawer.
