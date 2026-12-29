# Jobly • Découverte bornée et parcours des offres du 29 décembre 2026

**Version de travail, hors production.** La [révision consolidée](https://github.com/kenzimayaka-glitch/Jobly/tree/8dcae2b9191b30a4a8c7e2b53c394fbe777b4e5e) `8dcae2b9191b30a4a8c7e2b53c394fbe777b4e5e` réunit les changements du serveur, d’Android et les tests. Branche `qa/jobly-jia-ultra-26f2`, reprise de `576936cd68fd4d35d8ca87cb54f12117bc35ab93`. L’entrée approuvée et la signature du code 15 restent intactes. Aucun changement de l’hébergement Vercel, du plan, des fournisseurs ou des tâches planifiées. Aucun appel de collecte. Les données de test sont créées dans les processus de recette, sans compte personnel.

## Incident et portée du constat

Le relevé de 00 h 15 UTC consigne une programmation réussie, une réponse 546 WORKER_RESOURCE_LIMIT et aucune nouvelle offre observée à l’heure du relevé. Le rapprochement temporel ne fournit pas l’identité de la requête ni le compteur CPU ou mémoire à l’arrêt. Il ne permet pas de désigner une source responsable. Le rapport détaillé reste chez le pilote. Aucun nouveau sondage de production.

Reconstitution hors ligne sur la base du pays CM, des valeurs par défaut, du registre de branche et du créneau UTC initial. Le plan précédent contenait 27 sources et commençait à l’indice 24. La fenêtre de quatre entrées, avec retour au début, aurait couvert jooble_cm, techmap_cm, idealists et emploi_cm. Ce calcul ne prouve ni le corps de la requête réelle, ni les autorisations, ni l’activation des fournisseurs. L’ancien collecteur générique pouvait conserver toutes les pages HTML, parcourir sans plafond de pages pendant 180 secondes **par source**, ouvrir 12 fiches en parallèle puis relire des liens avant le premier enregistrement. Les appels JSON non bornés et le repli vers les articles de 30 publications constituaient d’autres chemins coûteux.

## Correctif dans la branche

| Limite | Traitement proposé |
|---|---|
| Invocation | Au plus deux sources autorisées, en série. Horizon logique de 36 s. Une source dispose de 15 s dont 4 s réservées à la persistance. Les requêtes au stockage ont un délai maximal de 4 s, réduit en fin de phase. Les délais réseau ne constituent pas une preuve du temps CPU. |
| Source | Le plus petit des plafonds applicables. Six fiches CM, quatre ailleurs, ou limite de l’autorisation si inférieure. Une liste, une seule fiche en vol, aucun enrichissement supplémentaire. Maximum 512 liens et 16 pages successives réparties sur plusieurs fenêtres. Entrées CM nationales prioritaires en cas d’égalité. La date de dernière tentative évite de bloquer les autres sources. |
| Lecture | Liste HTML de 640 000 octets, détail de 384 000, entrée JSON ou RSS de 768 000 au plus. Directives de lecture contrôlées sur les pages HTML et Mina. Refus des redirections HTML et des sorties d’origine. Aucun recours aux anciennes fiches manuelles du parcours d’audit. |
| Suivi | [Réservation SQL](../../supabase/migrations/20261229021500_jobly_discovery_windows.sql) par marché, valide 60 s pour confirmer le travail. Nouvelle réservation au plus tôt six heures après la précédente, délai supérieur du fournisseur respecté. Recul après défaillance. Pas de remplacement automatique des sources suspendues. |
| Reprise | [Fenêtre](../../supabase/functions/discover-jobs/discovery-window.ts) avec page, profondeur, huit dernières identités et dernier lien traité. Reprise à la première fiche inachevée. Si le repère disparaît, reprise bornée au début de la page. Un échec de confirmation conserve le point antérieur. Le filtre d’historique réduit les relectures et le contrôle en base reste nécessaire. |
| Publication | [Gestionnaire](../../supabase/functions/discover-jobs/index.ts) avec contrôle de la clé et de l’URL. Une identité conflictuelle reste en revue. Le retour d’une même fiche déjà normalisée actualise seulement la dernière observation quand les dates, le contenu et le pays sont identiques. Les dates de modification Jooble et de création fournisseur Techmap ne prouvent plus une date de publication. Le retrait des offres échues est limité à 50 identifiants avec seconde vérification de l’échéance. La fraîcheur à la lecture reste obligatoire. |

### Préparation du déploiement ultérieur

La migration fournie n’a été appliquée que sur une base éphémère. Les tables de reprise démarrent vides. Avant toute bascule, rapprocher les accords existants avec les couples pays et source. Pour chaque couple réellement autorisé, renseigner en privé la référence d’autorisation, sa date limite, l’intervalle minimal et le plafond de fiches conformément à l’accord. Les plafonds logiciels ne remplacent pas les limites contractuelles de requêtes ou de volume. Maintenir sans autorisation les sources payantes ou sans droit établi. Les deux fonctions de reprise restent réservées au rôle de service. **Ne pas mettre en service un registre vide.** Il ne lancerait aucune lecture. La décision de diffusion ne repose ni sur robots.txt ni sur la seule présence d’une clé API. Aucun droit ajouté lors de cette passe.

Après autorisation de mise en service, conserver la cadence et relever les deux passages naturels suivants, avec corrélation de la requête, temps CPU et mémoire du worker, état de reprise, volume distinct réellement inséré et lecture Talent. Aucun déclenchement de rattrapage. L’échéance de 07 h 40 reste indépendante. Le plafond théorique maximal pour un marché CM autorisant deux sources par période de six heures est de 48 fiches examinées en quatre fenêtres. Aucun débit de publication ne s’en déduit. La déduplication entre diffuseurs exige l’identité de la réquisition dans l’observatoire. Une URL relue ne vaut jamais nouvelle offre. Le seuil de 300 nouvelles réquisitions valides par pays sur 30 jours reste à démontrer pour chacun des 54 pays, en séparant le stock, la publication locale, le télétravail explicitement éligible et les réquisitions continentales uniques.

### Preuves de recette du worker

* [52432205034](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52432205034). Douze réussites sur quinze, dont les six contrôles des deux adaptateurs CM. Trois assertions signalent que les suspensions précèdent les résultats des sources traitées. Ordre corrigé dans le gestionnaire.
* [52432302620](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52432302620). Trois contrôles du gestionnaire réussis. Sur PostgreSQL éphémère par socket local, refus des rôles non autorisés, autorisation absente ou expirée, prévisualisation sans réservation, exclusion d’une seconde réservation, jeton incorrect ou rejoué, rotation et conservation du curseur après échec. Aucun branchement à une base distante.
* [52432956676](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52432956676). Douze réussites sur treize. Le déplacement d’un lien en tête de liste faisait réexaminer un élément déjà traité. Ajout des huit identités précédentes.
* [52433102305](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52433102305). Quatorze réussites sur quatorze, contrôle Deno compris séparément. Une fiche FNE intégralement synthétique passe par le parseur, la normalisation, la décision CM, l’écriture en mémoire et la confirmation du curseur. Sont aussi éprouvés le retour 429, la reprise après perte de confirmation, le conflit d’URL et la réorganisation de liste.
* [52433317619](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52433317619). Vérification Deno du dernier code serveur, dates de fournisseurs, continuation après page filtrée et flux Mina réussis. La fiche HTML de test de moins de 120 caractères est correctement écartée mais le scénario la déclarait publiable.
* [52433391075](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52433391075). Correction de la seule donnée de test. Deux fiches substantielles admises par le parseur, un extrait insuffisant écarté, curseur avancé. Aucun assouplissement de la classification. Les exécutions sont cumulatives et ne s’additionnent pas pour mesurer le volume.

## Lecture des écrans connectés

Le [rapprochement des destinations](JOBLY-117-DELTA-20261229.tsv) retrouve les 117 triplets de l’avenant maître Jobly du 28 décembre, révision `e603abbc70664e8eee10fbc5269a07f448220336`, dans le [registre Android](../design/JOBLY-117-016.tsv). Les 31 routes Talent, 13 Recruteur et 73 autres routes ou espaces communs concordent pour leur ID, leur chemin et leur rôle. La colonne de vérification antérieure est reprise pour traçabilité. Ce rapprochement documentaire ne qualifie pas chaque variante visuelle. Les preuves des autres écrans sont conservées.

* **J-057 et J-116.** La présence d’un canal alpha pouvait suffire à faire apparaître un contour sur une image opaque. Le contrôle en mémoire examine les pixels du masque sans les réécrire. Il exige au moins 1/16 de premier plan opaque et 1/40 de transparence, comme la segmentation locale. Repli sur l’image personnelle et traitement local quand le dérivé échoue. Aucun changement aux droits ou à la photo stockée. Le portrait à droite, la séquence 0–200–450–750–950 ms, les vitesses différentielles et le mode réduit sont conservés. Le test de cette passe porte sur le masque synthétique. Les [observations d’affichage](JOBLY-TALENT-RENDU.md) restent distinctes.
* **J-072 et J-073.** Même nettoyage du titre sur la liste et le détail, mode de travail localisé, priorité des rubriques métier sur les répétitions du descriptif, lecture des sections imbriquées et maintien des intitulés de formation. Conservation du détail dépliable, du retour et des restrictions de candidature. Aucun nouvel envoi.
* **J-100 et J-102.** Carte lisible et action d’ouverture existante. Panneau saphir, repère bleu dominant et accent jaune pour les candidatures. Les vues, les candidatures reçues et les ouvertures restent trois valeurs distinctes. Une absence ou une valeur négative reste indisponible. Le compteur utilise la transition numérique existante et conserve la valeur finale pour l’accessibilité. Aucun changement du formulaire de publication ni des permissions.

### Périmètre du mouvement

Les [18 motifs](../../apps/android/TALENT-METRICS-20261228.md) conservent leurs critères de données. Le motif 1 est partagé avec les compteurs Recruteur, sur changement de valeur connue seulement. Les ouvertures ne constituent pas nécessairement des candidatures distinctes. Absence de série temporelle, de dénominateur ou de coordonnées fiables dans ces trois compteurs. Ne pas tracer d’anneau, de taux, de tendance ou de carte à partir de ces seuls chiffres. Aucune homologation générale des 18 motifs.

| Interaction demandée | Contrat applicable aux surfaces examinées | Limite de la preuve |
|---|---|---|
| LiquidHeart | Sélection réversible dans les favoris Talent de session | Animation de cœur non certifiée |
| SquashToggle | Option CV seule à la création J-101, désactivée initialement | Aucun envoi ni changement de valeur par cette passe |
| SegmentedControl | Périmètre local, Afrique ou pays, sélection conservée | Aucun nouveau contrôle de transition |
| ExpandingSearchBar | Recherche globale distincte des filtres de page | Clavier réel non rééprouvé |
| OriginMenu | Menu du parcours connecté, actions conditionnées au rôle | Aucun nouvel essai de trajectoire |
| SkeletonReveal | Attente réelle du chargement et repli de la photo | Vérification du masque, animation de chargement non homologuée ici |
| MorphingButton | Progression et résultat seulement après réponse autorisée | Aucun effet d’envoi déduit d’une ouverture de fiche |
| HoldToConfirmButton | La consultation et l’ouverture n’engagent pas une candidature | Préserver les autres confirmations accessibles |
| MagneticButton | Appui borné de la carte Talent, activation des deux cartes | Action contrôlée, courbe tactile non mesurée ici |
| VelocityTiltSlider | Les compteurs et listes ne contiennent pas de curseur quantitatif | Ne pas ajouter de fausse interaction à un indicateur en lecture seule |

### Recette des composants Android modifiés

[52432686757](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52432686757) sur `7b5fca5b55d0a08e043bc4edab7bf9d96c6d7a45`. Le code Android est identique dans la révision consolidée. Android 8 API 26 et Android 15 API 35, quatre succès par émulateur. L’APK de débogage éphémère ne possède pas la permission Internet. Aucun contact avec le Honor ou son runner.

| Cas | Vérification | API 26 | API 35 |
|---|---|---|---|
| mask | Canal alpha vide, image opaque, pixel isolé, transparence proportionnée, identité des pixels originaux | Réussi | Réussi |
| catalogue | Ouverture depuis la carte, texte nettoyé et mode de travail, rubrique structurée sans doublon, dépliage | Réussi | Réussi |
| employer | Trois compteurs, dont zéro et inconnu, activation unique, langue française claire et arabe RTL sombre à 200 % | Réussi | Réussi |
| offerSectionsAndSource | Huit rubriques, salaire, vérification de l’URL, ouverture du dialogue sans sortie, dépliage puis repli | Réussi | Réussi |

Les tests mesurent la sémantique, les actions Compose et les données locales. Ils ne prouvent ni le rendu sur téléphone, ni la lecture effective par TalkBack, ni le traitement de la photo d’un compte, ni une transaction de recrutement. Les journaux de l’émulateur comportent des diagnostics graphiques de tampon. Aucune conclusion de fluidité n’est tirée de ces assertions. Aucun rendu de J’IA n’a été produit ni intégré.
