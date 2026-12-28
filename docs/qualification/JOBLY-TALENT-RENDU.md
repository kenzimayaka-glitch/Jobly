# Jobly • lecture des rendus Talent du 28 décembre 2026

## Périmètre contrôlé

Le [registre Talent](../../apps/android/TALENT-PARITE-20261228.md) décrit le point de départ par parcours. La matrice historique de 117 identifiants et 133 combinaisons reste intacte. 51 identifiants Talent, 44 entrées Desk et sept sous-vues. Un contrôle de contrat ou une capture antérieure n’homologue pas une nouvelle présentation. L’authentification du code 15 n’a pas été retouchée.

[Comparaison 52363103075](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52363103075) sur émulateurs sans réseau, versions de test à la base 26f2e925 et à 4a74f58f. [API 26](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52363103075/artifacts/18079561136) et [API 35](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52363103075/artifacts/18080011264), archives de dix jours. Chaque archive inclut les états stables et onze captures cadencées par version assemblées sans son. Les paires de vues ont été relues sur les deux API. Les images sont celles d’un banc isolé, avec une silhouette d’exemple déjà livrée dans le dépôt. Aucune capture du téléphone ou d’un compte.

* **Accueil français**. Le nom devient le premier niveau. Le bloc portrait conserve sa place à droite. J’IA dispose d’une entrée textuelle et d’un repère central jaune. Recherche et commande tiennent sur une ligne à taille normale. Les deux premiers indicateurs sont simultanément lisibles et gardent des actions distinctes.
* **Défilement**. Le menu des outils associe un objet métier à chaque libellé. Le mouvement mesuré sur chaque API à 288 puis 144 puis 0 px de défilement vaut 13, 7 et 0 px sur la couche testée, contre les attentes 13,248, 6,624 et 0. En mode réduit, les trois déplacements mesurés sont nuls. Ces chiffres concernent la parallaxe, sans conclusion sur les temps de trame physiques.
* **Nuit, RTL et grand texte**. Les premières images anglaises et arabes montraient une surface extérieure trop claire dans le banc autonome et des libellés de barre abrégés avec ellipse. Le banc initial omettait les marges système déjà demandées par DirectTalent. Sur API 35 la zone système recouvrait alors les légendes. Le correctif lie fond et contenu au thème, isole la direction du prénom, raccourcit les libellés visibles arabes et garde les noms complets pour le lecteur d’écran. Le banc suivant reprend les mêmes insets que l’entrée réelle.
* **Photo absente**. Sur le premier rendu API 26 la capture précédait le décodage de l’illustration. L’assertion suivante attend l’image chargée. La photo générique est une scène métier distincte de l’identité personnelle. Un échec de chargement conserve l’action de réessai. La source originale privée reste le repli si le détourage local échoue.
* **Offre**. Sur les deux API, le cas synthétique Responsable achats à Douala montre l’employeur avant le titre, puis la fourchette en XAF, le poste et les missions. La liste propose les trois marchés avant les filtres. Cette offre d’essai ne figure dans aucun décompte de production.

## Rapprochement avec les intentions vidéo

Douze séquences du dépôt ont été réexaminées par échantillonnage visuel muet, huit images par séquence. Les autres lignes reposent sur les repères du [prompt maître](../design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md). Aucune piste audio exploitée. Le statut indique le niveau de lecture de la référence et ne vaut pas certification d’équivalence.

| Référence et empreinte du registre | Relecture | Application ou écart |
|---|---|---|
| 01 Build the Pizza, G, 2eda44aa93de | Images échantillonnées | CV et composition progressive conservés. Les nouvelles sections de détail d’emploi s’ouvrent séparément. Animation complète des étapes CV à comparer. |
| 02 Clic Droit (10 animations), G, caf1325dd357 | Images échantillonnées | Sélection, champs et menus ont des états réels. Lever les écarts de geste et de rythme dans la grille ci-dessous. |
| 03 Code & Chill OTP, G+L, 002723cfc6c5 | Images échantillonnées | OTP déjà qualifié au code 15. Authentification hors modification. |
| 04 Liquid Login, G+L, 35ea669fda52 | Images échantillonnées | Transition des formulaires préservée. Aucun changement des photos, du profil initial ou du thème. |
| 05 Delete, G+L, c48e7be84cca | Images échantillonnées | Retrait local d’une sélection réversible. Aucune suppression distante déclenchée par l’animation. |
| 06 Dark Mode, G+L, 3466a38679cc | Images échantillonnées | Fond et barre d’outils de l’accueil sous le même thème. Vérifier la continuité de chaque brouillon et du défilement après bascule. |
| 07 Live Tracking, G+L, bc4a220f3790 | Images échantillonnées | Compteur des candidatures séparé des brouillons. Vérifier entretien, décision et historique de mobilité. |
| 08 Design with Azhar Navigation, L, 387e29dd9964 | Audit du prompt | Cinq onglets, maison pleine, J’IA troisième. Repli en rail large et accès direct depuis le portrait. Reste à mesurer la cinétique du tiroir et le Retour prédictif. |
| 09 Divan Raj, L, aa9fd14895a3 | Audit du prompt | ATS et administration préservés. Ne pas activer de commandes recruteur chez le Talent. |
| 10 FideleFlow, L, 7328d1df825c | Audit du prompt | Lecture des états disponibles. Aucun envoi de rappel. Pas de preuve de livraison extérieure. |
| 11 Fidélia, L, 3911056cf37e | Audit du prompt | Pas de conversion de points en crédit. J-038 et J-071 restent à comparer pour les QR autorisés. |
| 12 Flutter Billing POS, G+L, a25cdc77c9fb | Images échantillonnées | Aucune simulation d’encaissement. Contrôler séparément reçus et droits. |
| 13 Ilias Miah, L, 41b30457bc4a | Audit du prompt | Compteurs, progression, barres et anneau sur leurs dénominateurs. Voir la matrice des 18 formes. |
| 14 Kree8 Beauty Cream, G+L, 36ca79d273a4 | Images échantillonnées | Portrait fourni à droite, trois couches et révélation. Les annonces n’héritent jamais d’une photo d’employeur inventée. |
| 15 Maxence, L, 8e9dcd638e92 | Audit du prompt | Ne pas générer de reçu. Partage et preuve physique restent distincts. |
| 16 MINT Digital Studio, L, 1d4c2298cc0f | Audit du prompt | Fiche avec employeur, titre, contrat, lieu, rémunération renseignée, sections, origine et conditions. Galerie et présentation vidéo J-116 restent ouvertes. |
| 17 Panthera, L, 4ff01ef2c802 | Audit du prompt | Aucun message commercial réel. Recruteur et partenaire hors remaniement Talent. |
| 18 Revoila, L, ca0198ef5211 | Audit du prompt | Pas d’ajout de rôle ou de notification. Invitation et permission à valider sur leur contrat. |
| 19 Sabir Doctor App, G+L, 524ee596c366 | Images échantillonnées | Accueil sur données synthétiques, portrait présent et absent. Planning réel et agenda hors preuve de ce lot. |
| 20 Flutter Lover SkillU, L, cf8e024fea48 | Audit du prompt | Cartes de parcours, catalogue et progression liés à leurs routes. Suivi pédagogique complet à valider. |
| 21 Web Designer, L, d2fc3569c1c2 | Audit du prompt | Iconographie par tâche et hiérarchie de lecture. Vérifier la vitrine et la galerie. |
| 22 Wueprey, G+L, 1b8afcb94ddd | Images échantillonnées | Accès Jobly ID conservé. Aucune promesse de NFC ou de support physique. |
| 23 Zee Palm Booking App, G+L, 9c4bea52281b | Images échantillonnées | Recherche, portée locale ou Afrique, sélection de pays et retour de fiche. La continuité complète du mouvement carte → fiche reste à mesurer. |
| 24 Zee Uber Eats, L, 00f9d5af46d5 | Audit du prompt | Panier temporaire et quota sur banc isolé. Aucun envoi automatique de candidature. |

## Gestes et mouvement

| Intention | État vérifiable ou reste à faire |
|---|---|
| LiquidHeart | Un vrai favori doit rester identifiable hors animation. Le filtre de sélection ne prouve pas le mouvement liquide. |
| SquashToggle | Garder l’état choisi et la cible tactile. Amplitude non mesurée. |
| SegmentedControl | Trois marchés, changement de portée et retour contrôlés. Ne pas effacer les autorités d’accès. |
| ExpandingSearchBar | Recherche du catalogue et filtre local séparés. Expansion, clavier et restauration à comparer. |
| OriginMenu | Menus ancrés et regroupement des outils. Vérifier l’origine du mouvement sur chaque taille. |
| SkeletonReveal | Le portrait dispose d’une phase de chargement. Stabilisation de toutes les autres surfaces à éprouver. |
| MorphingButton | Distinguer le refus, l’attente et le résultat effectivement relu. Pas d’accusé basé sur un simple délai. |
| HoldToConfirm | Garder une confirmation explicite utilisable au lecteur d’écran. Maintien et annulation à vérifier par action sensible. |
| MagneticButton | Survol réservé au pointeur compatible. Pas de déplacement sous le doigt. |
| VelocityTiltSlider | Aucun curseur artificiel ajouté. Contrôler lissage, angle, relâchement et repli sur les seuls curseurs métier applicables. |

Voir les [18 formes statistiques et leurs sources](../../apps/android/TALENT-METRICS-20261228.md). Couverture complète du geste, doigt interrompu, clavier, retour prédictif, TalkBack réel, changement de rôle, interruption, fluidité et reprise à conserver ouverte jusqu’aux essais ciblés.

## Relecture des corrections

[Run 52365613423](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52365613423) à `5474f90f6c134d456c2a46355d757cdc6461d7cb`. [Rendus API 26](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52365613423/artifacts/18078609060) et [API 35](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52365613423/artifacts/18078709793) à rétention limitée. Cinq cas passés sur chaque version, dont la lecture des trois images après correction. Le fond extérieur de nuit est sombre, la barre ne traverse plus les légendes, les intitulés courts arabes tiennent en grand texte et la scène d’absence de photo est chargée sur les deux API.

Le détourage hors ligne utilise une silhouette de test autorisée placée sur fond uni. La comparaison des pixels opaques conserve le RGB d’origine. Échantillons de premier plan respectivement 22 173 et 22 172, transparents 15 823 et 15 825. Durées mesurées 615 et 1 189 ms. La qualité du contour sur une photo personnelle avec cheveux fins, des arrière-plans complexes et l’ensemble des cadrages permis reste à qualifier dans un environnement autorisé. Aucun accès à un portrait utilisateur.

[Run 52366499336](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52366499336) pour la liste et la fiche, les choix en session et la confirmation de veille. [Run 52367768604](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52367768604) pour le journal et les crédits. Ces essais utilisent des réponses isolées. Ils n’étendent pas la comparaison visuelle aux autres destinations.
