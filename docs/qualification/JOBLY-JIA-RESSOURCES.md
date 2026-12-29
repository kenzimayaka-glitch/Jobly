# J’IA Ultra • fiche de fabrication et de contrôle

## Décision de fabrication

Partir de la veste bleue, boucles latérales, lunettes et créoles dorées, foulard or et broche, avec le même visage dans toutes les tenues. La première tête et le premier buste doivent réussir la comparaison avant adaptation des vêtements. **Aucune nouvelle série de photos ou de vidéos générales à commander.** Il manque un modèle homologué visuellement et utilisable en distribution. Le rendu sur le banc, l’homologation humaine, le vestiaire complet et la diffusion commerciale sont quatre jalons distincts.

## Matériel déjà détenu

Le [catalogue](../../assets/jia/ultra/appearance-catalog.json) relie chaque identifiant JU à son empreinte Git et aux chemins. 97 chemins photo donnent 96 photos distinctes. Les 20 vidéos sont distinctes. Classement visuel des photos et de cinq images échantillonnées par vidéo sans son, en complément de l’audit technique antérieur. Les 116 supports décrivent 42 tenues, 23 coiffures, 25 accessoires ou objets et 79 associations. Une référence d’intention ne fournit pas directement une texture, une géométrie masquée ni un droit d’édition.

* Identité, proportions et garde-robe initiale disponibles sur JU-89b43d215644, JU-8c300fbc67a5 et JU-1f3460290d63. Pour l’amplitude du sourire et de l’écoute, exploiter JU-f28da421cb76 et JU-d03c02dc9521. L’accueil JU-b94c4d9056c3, la joie JU-4bdecffd108a et les applaudissements JU-82258afcc3da complètent les poses.
* Geste indicateur sur JU-5afb67a573fb et séquences JU-2d5d0e8beaf8, JU-5587605ff59b. Paume ouverte sur JU-11a1afeefe96. Ne pas recopier la tenue jaune lors du transfert des gestes. Objets tablette JU-01126728801a et téléphone JU-a703969cb9b0 pour les seules variantes correspondantes. Couper les rotations de référence au-delà de ±15°.
* [Décision de diffusion existante](../../assets/jia/ultra/release-candidate.json) bloquée. Déclaration d’usage du 8 décembre, sans autorisation générale de publication ni preuve d’autorisation de clonage. Conserver les originaux et le modèle d’étude dans le périmètre approuvé.

## Lot minimal P0

Spécifications de remise proposées pour les corrections. Format de travail GLB 2.0 autonome avec échelle, UV et repères du rig conservés, aucun chargement distant, matériaux PBR sans fond intégré, textures 2048² sRGB pour l’albédo et linéaires pour les cartes techniques. Contrôles par rendu buste en PNG RGBA 1080 × 1440 sans fond, mains entières, lumière neutre identique, puis sur fonds clair et sombre. Les planches de contrôle proviennent du moteur. Elles ne nécessitent aucune nouvelle prise de vue de la personne.

| ID | À corriger ou produire | Séquence minimale et validation |
|---|---|---|
| JU-P0-FACE | Un visage et un cou raccordés, pose neutre, lèvres jointes, yeux ouverts, lunettes distinctes. Conserver la correction du brouillon. Le maximum de l’écart des lèvres après import vaut 3,33 × 10⁻⁸ au banc 52361952067. Il reste à vérifier la fermeture perçue pendant la parole. | 3 angles 0°, −15°, +15° × neutre et sourire, 6 vues. Continuité mâchoire, bouche, monture et contours sans fond collé, validation indépendante de la ressemblance. |
| JU-P0-RIG | Un seul squelette de buste, épaules, coudes, poignets et doigts articulés. Vérifier les pondérations des manches et des index, conserver les matériaux visibles de JL-89b43d215644. | Une séquence muette à 30 images/s, repos → écoute → accueil → indication gauche et droite → retour, 12 s. Inspecter raccords, axes des doigts, occlusions et retour à la pose de repos. |
| JU-P0-LIPS | Sur le même GLB, conserver et vérifier en lecture les cibles eyeBlinkLeft, eyeBlinkRight, jawOpen, mouthSmileLeft, mouthSmileRight, mouthFunnel, mouthPucker, browInnerUp, browDownLeft, browDownRight, eyeWideLeft, eyeWideRight, mouthClose. Conserver les deux côtés indépendants. | 13 balayages 0 → 1 → 0 de face. Vérifier paupières, commissures et lèvres, sans déplacement du nez ou du cou. Puis trois essais français, anglais et arabe, phonèmes horodatés sur les échantillons effectivement lus, silence, pause et interruption. Relever le décalage réel. |
| JU-P0-SURFACE | Un ensemble initial de maillages et textures conformes à JU-89b43d215644. Verres transparents, broche, foulard, boucles et mèches propres. | Reprendre les six vues FACE sur deux fonds. Aucune découpe rectangulaire, halo, pénétration ou variation de carnation. Si une zone manque vraiment, préciser sa zone UV et le JU concerné avant toute demande complémentaire. |
| JU-P0-VOICE | Conserver le moteur de synthèse licite de Jobly avec validation du choix utilisateur. Aucun échantillon vocal personnel demandé. | Une réponse synthétique par langue, arrêt immédiat à la sortie, à la perte de session et au refus. Vérifier licence de distribution et consentement avant toute autre voix. Distinguer la synthèse de la saisie vocale. |
| JU-P0-REVIEW | Un manifeste privé avec SHA-256 du modèle, références, titulaire et portée de diffusion, validation indépendante, mesures et date. | Rendu réel sur API 26 et récente, mouvement réduit, lecteur d’écran, réseau indisponible, mémoire, débit, temps de trame, reprise et changement de session. Aucune inclusion d’un brouillon dans la distribution. |

## Vestiaire P1 puis P2

P1 établit la seconde configuration avec la veste blanche et le bandeau jaune de JU-5afb67a573fb. Prouver le passage de la fenêtre de cinq heures sans changer le visage, le dialogue ou le compte. P2 couvre chaque autre ligne ci-dessous. Réutiliser les modules de tissu, coiffure et bijoux identiques. Chaque JL désigne un assemblage à produire et contrôler, sans demander autant de nouvelles photos. Un assemblage GLB ou manifeste de modules par ligne avec 3 rendus neutres centrés à 0° et ±15°, 1 rendu sourire et 1 geste frontal de présentation sur le même banc que P0. Pour les lignes tablette et téléphone, reprendre la prise d’objet de la vidéo associée et vérifier les cinq doigts. Écarter toute association non observée. **Aucune ligne homologuée à cette date.**

| ID stable | Tenue | Coiffure | Accessoires et objets | Références existantes |
|---|---|---|---|---|
| JL-89b43d215644 | blue-blazer | side-curly | gold-rim-glasses, gold-hoop-earrings, neck-patterned-gold-scarf, jia-gold-pin | JU-89b43d215644 JU-d7bbbffe1ea8 JU-4bdecffd108a JU-97a710a4311a JU-82258afcc3da JU-ecf36a1d7971 JU-42f09229a936 JU-f5dd9c8deb5b JU-e0a72efd4f78 JU-4ea6ec2a8420 JU-1f3460290d63 JU-8c300fbc67a5 JU-f835e86299d4 JU-cf495557baec JU-0fa428367b6d JU-b94c4d9056c3 JU-f28da421cb76 JU-9467830e5b3a JU-81b0b00fa753 JU-08cffed0b0d5 JU-7e6146646daf JU-d03c02dc9521 JU-0184dbec9a21 JU-a374b201ec12 JU-11a1afeefe96 JU-b41ce6d69c07 JU-d9a1ee7339ab JU-580227d7f054 |
| JL-dd17b20befc4 | white-blazer-yellow-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-dd17b20befc4 JU-4121dd1e8645 JU-5afb67a573fb JU-acf0c8a8ccdc |
| JL-55ad4840adb0 | denim-jacket-white-top | long-cornrow-braids | gold-rim-glasses, gold-hoop-earrings, gold-braid-cuffs, jia-gold-pin | JU-55ad4840adb0 |
| JL-f6605597e714 | black-leather-look-blazer-yellow-top | side-wavy-bob | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-f6605597e714 |
| JL-038cbb08866d | gray-blazer | loose-voluminous-curly | gold-rim-glasses, gold-hoop-earrings, yellow-crossed-headband, jia-gold-pin | JU-038cbb08866d |
| JL-e4a88da016d5 | white-blazer-yellow-top | side-wavy-bob | gold-rim-glasses, gold-hoop-earrings, geometric-yellow-green-black-headband | JU-e4a88da016d5 |
| JL-c34c02da5e50 | white-coat-yellow-collar | side-curly | gold-rim-glasses, gold-hoop-earrings, jia-gold-pin | JU-c34c02da5e50 |
| JL-af7a95e5c1c7 | white-blazer-white-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, white-tied-headband | JU-af7a95e5c1c7 |
| JL-6ca919190e9b | yellow-blazer-white-top | long-blond-braids | gold-rim-glasses, gold-hoop-earrings, red-tied-headband | JU-6ca919190e9b |
| JL-f526da573f25 | black-matte-blazer-yellow-top | copper-curly-bob | gold-rim-glasses, gold-hoop-earrings, white-crossed-headband | JU-f526da573f25 |
| JL-ca4208679162 | white-jobly-tshirt | side-curly | gold-rim-glasses, gold-hoop-earrings | JU-ca4208679162 |
| JL-888f02428e81 | yellow-black-bomber | side-curly | gold-rim-glasses, gold-hoop-earrings, neck-patterned-gold-scarf, jia-gold-pin | JU-888f02428e81 |
| JL-dfa14a14fb8a | yellow-blazer-white-top | copper-low-bun | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-dfa14a14fb8a |
| JL-42a63dd66536 | black-leather-look-blazer-white-top | copper-low-bun | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-42a63dd66536 |
| JL-ad66627a45a2 | navy-blazer-white-top | copper-long-waves | gold-rim-glasses, gold-hoop-earrings | JU-ad66627a45a2 |
| JL-0dc4fd70bfd6 | white-blazer-white-top | copper-long-waves | gold-rim-glasses, gold-hoop-earrings, black-headband | JU-0dc4fd70bfd6 |
| JL-9a65403b9359 | white-blazer-yellow-top | long-black-waves | gold-rim-glasses, gold-hoop-earrings, geometric-yellow-green-black-headband | JU-9a65403b9359 |
| JL-a84322903f2d | white-blazer-yellow-top | copper-low-bun | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-a84322903f2d |
| JL-6319a1038060 | blue-blazer-white-top | side-wavy-bob | gold-rim-glasses, gold-hoop-earrings, yellow-bucket-hat, jia-gold-pin | JU-6319a1038060 |
| JL-7715e9bd706e | black-blazer-white-shirt | side-curly | gold-rim-glasses, gold-hoop-earrings, jia-gold-pin | JU-7715e9bd706e JU-48f695e85f18 |
| JL-e6b7fe4516d1 | white-textured-collar | short-tipped-curls | gold-rim-glasses, gold-hoop-earrings, jia-gold-pin | JU-e6b7fe4516d1 |
| JL-ad9535bd0ecd | gray-blazer-white-top | side-wavy-bob | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-ad9535bd0ecd |
| JL-171c8f494e6b | gray-blazer-vest-yellow-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-171c8f494e6b |
| JL-888ecddb88f3 | white-blazer-yellow-top | blond-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-888ecddb88f3 |
| JL-ce5fdefdb7f0 | gray-blazer | low-sleek-bun | gold-rim-glasses, gold-hoop-earrings, neck-patterned-gold-scarf, jia-gold-pin | JU-ce5fdefdb7f0 |
| JL-085b426666f9 | blue-blazer-white-top | copper-braids | gold-rim-glasses, gold-hoop-earrings, red-jia-cap, gold-braid-cuffs | JU-085b426666f9 |
| JL-8caabf0d7dc7 | black-blazer-white-top | copper-low-bun | gold-rim-glasses, gold-hoop-earrings, black-headband | JU-8caabf0d7dc7 |
| JL-051508ca1dd6 | yellow-tank | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-051508ca1dd6 JU-2d5d0e8beaf8 JU-7b76a8336306 JU-2662436bd418 JU-5587605ff59b JU-8020d5e20bc0 |
| JL-def1a0738e16 | blue-blazer-white-top | long-straight | gold-rim-glasses, gold-hoop-earrings, blue-headband | JU-def1a0738e16 |
| JL-e8ba46e3c3f1 | navy-blazer-yellow-top | low-sleek-bun | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-e8ba46e3c3f1 |
| JL-ebb188547a8c | navy-blazer-white-top | long-straight | gold-rim-glasses, gold-hoop-earrings, blue-headband | JU-ebb188547a8c |
| JL-497fb47864ac | navy-blazer-yellow-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-497fb47864ac |
| JL-7a88f06e815b | yellow-jobly-hoodie | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-7a88f06e815b |
| JL-999b6a578cac | blue-blazer-white-top | copper-curly-bob | gold-rim-glasses, gold-hoop-earrings, yellow-headband | JU-999b6a578cac |
| JL-e70a44a5ad26 | black-blazer-white-top | side-wavy-bob | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-e70a44a5ad26 |
| JL-880f75e1c261 | white-blazer-yellow-top | copper-curly-bun | gold-rim-glasses, gold-hoop-earrings, red-crossed-headband | JU-880f75e1c261 |
| JL-8b2aeaba165a | yellow-bomber-white-top | copper-long-waves | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-8b2aeaba165a |
| JL-a3dfbb499fee | gray-hoodie | twin-copper-braids | gold-rim-glasses, gold-hoop-earrings, black-headband, wood-tone-beads | JU-a3dfbb499fee |
| JL-4ca2f75f369a | denim-jacket-yellow-top | loose-voluminous-curly | gold-rim-glasses, gold-hoop-earrings, yellow-black-print-headband, jia-gold-pin | JU-4ca2f75f369a |
| JL-a9c2cf3e8c39 | denim-jacket-white-top | long-blond-braids | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-a9c2cf3e8c39 |
| JL-fea9edc88759 | black-blazer-white-top | short-curly | gold-rim-glasses, gold-hoop-earrings, white-crossed-headband | JU-fea9edc88759 |
| JL-67cfb4f64f01 | black-jobly-bomber-yellow-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-67cfb4f64f01 |
| JL-9929bc09a4d1 | black-blazer | side-curly | gold-rim-glasses, gold-hoop-earrings, neck-patterned-gold-scarf, jia-gold-pin | JU-9929bc09a4d1 JU-d4b76130b2c7 |
| JL-a69bb1faf863 | gray-blazer-yellow-top | blond-ponytail | gold-rim-glasses, gold-hoop-earrings, yellow-jia-cap, jia-gold-pin | JU-a69bb1faf863 |
| JL-83ce4d4075af | blue-double-breasted-white-top | black-blond-braids | gold-rim-glasses, gold-hoop-earrings | JU-83ce4d4075af |
| JL-0b175ff16b26 | yellow-bomber-white-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-0b175ff16b26 |
| JL-19ef2ad159d1 | white-blazer-yellow-top | long-black-braids | gold-rim-glasses, gold-hoop-earrings, black-headband | JU-19ef2ad159d1 |
| JL-6785ffd4c9a0 | yellow-black-bomber | side-curly | gold-rim-glasses, gold-hoop-earrings, jia-gold-pin | JU-6785ffd4c9a0 |
| JL-185a66624219 | white-jia-tshirt | twin-puffs | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-185a66624219 |
| JL-2d2d12dc244e | blue-yellow-print-blazer-a | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-2d2d12dc244e |
| JL-a8538c026fb1 | yellow-bomber-white-top | long-straight | gold-rim-glasses, gold-hoop-earrings, jia-gold-pin | JU-a8538c026fb1 |
| JL-ce7cae2e80e2 | denim-jacket-white-top | copper-braids | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, gold-braid-cuffs | JU-ce7cae2e80e2 |
| JL-e6fbbc537e6a | yellow-blazer-black-top | long-blond-braids | gold-rim-glasses, gold-hoop-earrings, red-crossed-headband | JU-e6fbbc537e6a |
| JL-2dab564cd03f | blue-jia-tshirt | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-2dab564cd03f |
| JL-6c711a18ac4e | black-blazer-white-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-6c711a18ac4e |
| JL-a1b07357a571 | black-blazer-white-top | copper-curly-bun | gold-rim-glasses, gold-hoop-earrings, black-headband | JU-a1b07357a571 |
| JL-5cea82f2016a | blue-blazer-white-top | long-black-braids | gold-rim-glasses, gold-hoop-earrings, red-tied-headband | JU-5cea82f2016a |
| JL-471637f0eb15 | gray-hoodie | blue-black-braids | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-471637f0eb15 |
| JL-b2f1529f764a | denim-jacket-yellow-top | long-blond-braids | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-b2f1529f764a |
| JL-68f9d5433c59 | white-blazer-yellow-top | black-blond-braids | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-68f9d5433c59 |
| JL-003ebd407945 | white-blazer-yellow-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-003ebd407945 |
| JL-c8c6cda609f5 | white-blazer-yellow-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, black-gold-print-headband | JU-c8c6cda609f5 |
| JL-18e86843d86d | black-leather-look-blazer-yellow-top | long-straight | gold-rim-glasses, gold-hoop-earrings, jia-gold-pin | JU-18e86843d86d |
| JL-fc938cee1399 | white-blazer-black-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, white-tied-headband | JU-fc938cee1399 |
| JL-b486486cb6e4 | blue-yellow-print-dress | side-curly | gold-rim-glasses, gold-hoop-earrings, neck-patterned-gold-scarf | JU-b486486cb6e4 |
| JL-348e723f5605 | black-blazer-white-top | copper-braids | gold-rim-glasses, gold-hoop-earrings, gray-crossed-headband, gold-braid-cuffs | JU-348e723f5605 |
| JL-a4fe434c6f1a | black-matte-blazer-yellow-top | copper-low-bun | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-a4fe434c6f1a |
| JL-acd2e4fe95b6 | blue-yellow-print-blazer-b | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-acd2e4fe95b6 |
| JL-a0a4df91bb86 | black-blazer-black-shirt | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-a0a4df91bb86 |
| JL-1faa7f64eec0 | blue-jia-tshirt | loose-voluminous-curly | gold-rim-glasses, gold-hoop-earrings, yellow-headband, jia-gold-pin | JU-1faa7f64eec0 |
| JL-f6f0d570c573 | blue-yellow-print-blazer-c | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-f6f0d570c573 |
| JL-496e6b19f518 | blue-hoodie | copper-long-waves | gold-rim-glasses, gold-hoop-earrings, gold-pattern-bucket-hat, jia-gold-pin | JU-496e6b19f518 |
| JL-769a0f98c6ad | white-jobly-large-tshirt | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-769a0f98c6ad |
| JL-11dfcb479694 | gray-blazer-white-shirt | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin | JU-11dfcb479694 |
| JL-a502ebd39b22 | yellow-blazer-white-top | long-black-waves | gold-rim-glasses, gold-hoop-earrings, white-crossed-headband | JU-a502ebd39b22 |
| JL-da65270e94eb | white-tshirt | twin-puffs | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband | JU-da65270e94eb |
| JL-01126728801a | blue-blazer | side-curly | gold-rim-glasses, gold-hoop-earrings, neck-patterned-gold-scarf, jia-gold-pin, tablet | JU-01126728801a |
| JL-a703969cb9b0 | blue-blazer | side-curly | gold-rim-glasses, gold-hoop-earrings, neck-patterned-gold-scarf, jia-gold-pin, phone | JU-a703969cb9b0 |
| JL-b5fcc331b735 | white-blazer-yellow-top | high-curly-puff | gold-rim-glasses, gold-hoop-earrings, yellow-tied-headband, jia-gold-pin, phone | JU-b5fcc331b735 |

## Complément P0 et mesures du 28 décembre

Le premier lot conserve la référence JU-89b43d215644 et les angles de face et ±15°. Les six lignes de fabrication ci-dessus restent ouvertes. Pour la remise technique, les durées suivantes sont des cibles proposées.

* FACE et SURFACE. Six contrôles PNG RGBA 1080 × 1440, puis douze rendus sur les deux fonds. GLB autonome, avec verres et boucles distincts, sans altération de l’identité.
* RIG et LIPS. Prévoir 12 s à 30 images/s pour le buste. Balayer chacune des 13 cibles pendant 2 s, soit 26 s, en plus de la séquence de gestes. Livrer les repères temporels et contrôler le retour au repos.
* VOICE. Trois réponses de synthèse licite, de 6 à 10 s chacune, une par langue. Pour le banc uniquement, PCM horodaté ou WAV local selon le moteur disponible. Aucune collecte de voix personnelle. Vérifier arrêt et retrait du consentement.
* REVIEW. Manifeste JSON privé, pièces et portée des droits, empreintes, mesures, versions et approbation indépendante. La revue ne nécessite pas une nouvelle série de prises de vue.

[CI Jobly 52373749397](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52373749397) à `9fb217db380784283fc34f226854114ec73ad8d4`. Modèle temporaire du banc SHA-256 `98190853d294c194a6a8d31ab1ba4250bd161e50e46346d1d39fe77a5e3836e8`. Interpolation bornée à 45 ms, silences conservés, vérification des bilabiales et du retour au repos. Contrôle sur 1 001 échantillons synthétiques et huit silences. Écoute des changements d’exploration tactile, libellé de démarrage, regroupement des transformations et adaptation de résolution jusqu’à 432 × 303.

| API | Fenêtre | Soumissions | Horodatages de surface distincts | Pixels modifiés | Trames de mâchoire |
|---|---:|---:|---:|---:|---:|
| 26 | 3 758 ms | 52 | 12 | 2 915 | 6 |
| 35 | 3 659 ms | 32 | 11 | 3 009 | 6 |

Il s’agit de relevés de surface échantillonnés en émulation logicielle. La cadence reste faible. Ces observations ne mesurent pas le débit d’un téléphone ou le décalage audiovisuel perçu. Mouvement visible démontré, revue visuelle et aptitude à la diffusion toujours négatives. Aucune des 79 associations homologuée. La fluidité, le contrôle vocal réel, TalkBack de bout en bout, la rotation multi-tenues et les pièces d’usage restent à qualifier.


## Fabrication du 28 décembre au soir

[Études P0 et P1, six lots et mesures comparatives](JOBLY-JIA-P0-P1-20261228.md). Les références actuelles suffisent pour le travail du modèle. Le banc isolé obtient deux assemblages, gestes et 13 cibles par visage, rotation contrôlée sur passage de fenêtre, retour à la tenue initiale et interruption de la voix à révocation. Les trois fichiers de parole sont synthétiques. Les mesures de cadence, de mémoire et d’articulation ne permettent pas d’étendre la qualification aux autres associations. Conserver l’interdiction de diffusion. La correction du détail à l’échelle du buste, l’homologation du modèle 3D haute fidélité à ±15° et l’autorisation écrite de l’usage commercial des dérivés restent nécessaires.

## Correction du rendu à partir des deux études refusées

Le refus des images P0 et P1 de la révision `132c8a4df98d3d9e68476ae08a3360f6e67823cc` concerne leur qualité visuelle. Les anciens contrôles techniques restent acquis. Comparaison avec la direction Jobly du 28 décembre, le [cahier J’IA 360](../JIA-360/MASTER-SPEC.md) et son amendement Android du 8 décembre. Conserver le buste frontal et le champ de −15° à +15°. Aucune nouvelle série de photos demandée.

### Ressources disponibles

* Le [rapprochement par empreinte](JOBLY-JIA-INVENTAIRE-116.tsv) couvre les 117 entrées du manifeste. Le doublon JU-4ca2f75f369a compte une fois. Les 96 photos et 20 vidéos correspondent aux objets Git attendus. Dimensions relevées dans les en-têtes des 96 JPEG. Les 20 empreintes vidéo concordent avec l’audit antérieur de 2 500 images décodées et 220 échantillons techniques. La classification visuelle antérieure est conservée. Cette passe compare visuellement les photos P0 et P1. Les 2 500 images vidéo n’ont pas été revues une à une.
* Les groupes C01 à C79 désignent les associations observées dans l’ordre du catalogue. La comparaison utilise la tenue, la coiffure et l’ensemble trié des accessoires. Chacune des 116 références se rattache à un groupe. Les 42 tenues, 23 coiffures et 25 types d’accessoires ne donnent pas lieu à un produit cartésien. **Aucune association homologuée.**
* Les trois GLB historiques correspondent au manifeste. `jia-officielle.glb` est un maillage statique coloré. `JIA_01_Image3D.glb` est un plan de quatre sommets. `JIA_02_Character3D_Base.glb` contient des composants sans pondération. Aucun des trois n’embarque une peau articulée, des expressions ou des animations. Le fichier `components/JIA/JIA_Rig.json` décrit des sprites. Les manifestes des tenues bleue, blanche et jaune répertorient respectivement 42, 8 et 4 clips présents en MP4 et WebM. Les calques jaunes n’ont ni bras ni mains séparés. Ces actifs ne peuvent piloter une réponse libre synchronisée.
* P0, JU-89b43d215644, veste bleue et foulard or, bras croisés. P1, JU-5afb67a573fb, veste blanche, haut et bandeau jaunes, index levé. Les deux portraits sources font 1 408 × 1 472. Contrôler les montures, les sourcils, la carnation, la forme des boucles, la jonction du cou, les coutures et les doigts. Références de geste à retenir, JU-d03c02dc9521 pour l’écoute, JU-f28da421cb76 pour le sourire progressif, JU-81b0b00fa753 pour l’accueil et JU-5587605ff59b pour l’invitation. Les rotations au-delà de 15° restent exclues.

### Fichiers de travail manquants pour une ressemblance homologable

Noms de remise proposés en espace privé. Un seul fichier de création contenant ces éléments et les deux variantes peut remplacer les exports séparés. Aucun fond, selfie additionnel, enregistrement vocal personnel ni plan large requis.

| Fichier attendu | Contenu à conserver ou corriger | Contrôle de sortie |
|---|---|---|
| `JU-P0-master.blend` ou `JU-P0-blue.glb` | Haut du corps J’IA original avec tête et cou raccordés, lèvres jointes au repos, paupières, cavité buccale et dents distinctes, épaules et coudes continus, poignets et cinq doigts par main. Tenue bleue complète, coiffure latérale, lunettes, créoles, foulard et broche. UV et poids d’origine. | GLB 2.0 autonome, unités et pose de repos documentées. Correspondance des 38 articulations du banc et 13 cibles visage et cou nommées selon [le contrat](../../scripts/jia-ultra-asset-core.mjs). Aucun trait du visage redessiné. |
| `JU-P0-materials` si les textures ne sont pas incorporées | Albédo sRGB 2 048², normale tangentielle et rugosité/métallique linéaires, transparence pour les boucles et les lunettes si nécessaire. | Aucun éclairage noir cuit dans l’albédo. Contours stables, pupilles et lèvres visibles sur fond clair et sombre. |
| `JU-P1-white.glb` ou collection P1 du même fichier source | Tenue blanche, haut jaune, chignon bouclé et bandeau noué. Identité et squelette de P0 conservés. | Contrôle des deux poignets, sourire et index levé sans fusion des doigts ni changement de visage. |
| `JU-review.json` et pièce de diffusion | Référence du modèle et empreinte, décision humaine sur les 6 vues de chaque étude, geste et parole, périmètre des droits d’exploitation des dérivés. | Usage de recette déclaré le 8 décembre. Autorisation de diffusion commerciale et décision de fidélité distinctes à établir. Aucune ouverture automatique du manifeste de production. |

Le banc produit les vues au repos et au sourire à −15°, 0° et +15°, les gestes sur 12 s à 30 Hz et les balayages des 13 cibles. La voix existante reste une synthèse sous contrôle de l’utilisateur. La décision sur la fidélité du modèle précède l’extension aux autres associations.
