# Jobly Android · Lecture des statistiques Talent

Base étudiée [26f2e925](https://github.com/kenzimayaka-glitch/Jobly/tree/26f2e92591826a2c3d8407c45135319cb12ba2a1). Les dix-huit formes du [prompt maître](../../docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md) sont des options guidées par les données du parcours. Cette fiche décrit les contrats et les changements à vérifier après intégration. Elle ne certifie aucun appareil.

## Règles de lecture

- Le marché J-077 est un instantané des offres visibles pour le compte. [Desk.MARKET](app/src/main/java/com/jobly/android/Desk.kt) lit la première page de 50 au maximum. [La route](../../app/api/jobs/route.ts) classe ces offres par correspondance et publication. Une part de l’échantillon ne décrit donc pas le marché entier. Aucune date globale de mise à jour ne figure dans cette réponse. Cette absence est affichée et le calcul ne réutilise pas la date d’une offre pour le groupe.
- Chaque ligne contribue une fois par répartition. Les dix premières catégories, les autres et les lignes sans renseignement couvrent ensemble chaque dénominateur. Le contrat conserve son libellé complet. Le lieu conserve le premier élément avant la virgule comme dans la vue initiale. Les libellés du fournisseur, y compris les lieux qui ne sont pas des communes, ne sont ni géocodés ni corrigés arbitrairement.
- Tableau absent, tableau vide, libellé manquant et refus serveur sont différents. Le premier affiche l’indisponibilité, le deuxième zéro sans graphe, le troisième un effectif non renseigné, le dernier reste traité en amont par DeskReadStatus. Aucun effectif local ne remplace les droits du serveur.
- Sur l’accueil J-057, [DirectTalent](app/src/main/java/com/jobly/android/DirectTalent.kt) distingue total des offres disponibles, nombre envoyé confirmé par le serveur et complétude du profil. Le score de préparation J-095 et le pourcentage de compatibilité J-083 ont des sens différents. La préférence du profil de connexion ne modifie aucune de ces données.

## Décisions par forme

| N° | Forme | Application et limite |
| --- | --- | --- |
| 01 | Compteur | TalentCount pour valeurs entières et pourcentages entiers. Chiffres tabulaires et transition 320 ms depuis la valeur précédente connue. Valeur finale immédiate pour l’accessibilité. Pas de décompte à partir d’un zéro arbitraire. |
| 02 | Jauge linéaire | Dimensions de préparation sur 100 en J-095 et compatibilité en J-083 lorsque le pourcentage est explicite. Le bouton de dimension conserve le score et l’accès aux preuves. Une valeur hors plage ne crée aucune barre. |
| 03 | Arc circulaire | J-095 conserve le cadran de préparation existant. Cet indicateur mesure un seul score. |
| 04 | Demi-cercle | Aucune plage de seuils de préparation exposée dans les dimensions. Ne pas appliquer le seuil de matching aux scores de carrière. |
| 05 | Jauge verticale | Aucun volume à remplir n’est identifié dans ces vues. La taille d’un échantillon ne mesure pas l’atteinte d’un objectif. |
| 06 | Segments | J-048 fournit une feuille de route ordonnée. Conserver les étapes nommées. Aucune fraction terminée n’est attestée par ces seules actions suggérées. |
| 07 | Courbe | Le marché ne fournit aucune série historique à périodes comparables. |
| 08 | Sparkline | Le contrat de la première page n’expose pas de variation mesurée entre deux instantanés. |
| 09 | Barres | J-077, lieux classés par effectif. Même échelle allant de zéro au nombre de lignes reçues. Effectif exact en texte, sens de lecture adapté au RTL. |
| 10 | Barres empilées | Aucune suite de distributions à groupes stables sur plusieurs périodes. Ne pas cumuler contrats et villes qui décrivent les mêmes lignes. |
| 11 | Secteurs | La part des contrats est disponible. La vue interactive 12 la restitue une seule fois pour éviter un doublon. |
| 12 | Anneau | J-077, ampleur exacte de chaque catégorie. Sélection par commandes radio ≥ 48 dp, nom et fraction à côté. La variation d’accent sur 200 ms ne modifie jamais les parts. Au-delà de 180 % de texte, liste et fraction restent lisibles sans le dessin. |
| 13 | Calendrier | Les dates individuelles de publication ne prouvent pas une activité journalière exhaustive. |
| 14 | Progression confirmée | J-048 n’établit pas l’accomplissement de chaque action par la personne. Les états métier des dossiers demeurent indépendants. |
| 15 | Frise | Les décisions de candidature et de mobilité conservent leurs sources et dates. Aucun acteur ou événement supplémentaire n’est déduit de l’état courant. |
| 16 | Synchronisation | Conserver les états réels de lecture et reprise avant le rendu des indicateurs. Le composant statistique ne lance aucune nouvelle requête. |
| 17 | Carte | Les libellés de lieux de J-077 ne constituent ni coordonnées attestées ni autorisation d’accès à la position personnelle. |
| 18 | Marqueurs | Aucun relevé de déplacement n’est livré par ces contrats. Aucun itinéraire, marqueur interpolé ou remise n’est déduit. |

## Recette ciblée

[TalentMetricsTest](app/src/androidTest/java/com/jobly/android/TalentMetricsTest.kt) vérifie les totaux, le regroupement des catégories, les valeurs inconnues, le zéro réel, la sémantique du compteur pendant la transition et la sélection RTL à 200 % avec mouvement réduit. Fixtures locales uniquement. Les contrôles de rendu sur API 26 et récente, la validation des vues assemblées, la lecture TalkBack sur appareil et les mesures de fluidité doivent être référencés séparément dans la continuité.
