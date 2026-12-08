# J’IA Ultra — A04-P1 : pipeline de fidélité et qualification

Les fichiers d'origine restent dans ../reference-photos. Le manifeste fixe chaque blob Git et sa taille, sans dupliquer les images. 97 JPG/96 distincts, 20 MP4 distincts, 129968407 octets. Vérification binaire des 3 GLB historiques : aucun skin ni morph facial. Ne pas promouvoir un de ces assets.

## Reproduire l'audit
Depuis la racine : `node scripts/jia-ultra-qualify.mjs` contrôle l'intégrité des 117 fichiers, dimensions JPEG, signature MP4 et structure des GLB. `node scripts/jia-ultra-qualify.mjs --release` échoue tant que le nouveau GLB, son SHA256, le manifeste exact, les preuves de revue et le renderer Ultra ne sont pas qualifiés. Le contrôle technique n'est pas une preuve de ressemblance.

## Reconstruction à réaliser (A04-P1 non clôturée visuellement)
1. Préparer localement les vues originales (face neutre, 3/4 et profils des deux côtés), exclure occlusions et images floues, dédupliquer sans supprimer les originaux. Extraire des images des vidéos avec ffmpeg local (voir script de préparation). Trier par vue/expression et tenir un jeu de validation indépendant. Les photos examinées montrent différentes coiffures et vêtements ; ne pas supposer une caméra calibrée ou des mesures physiques exactes.
2. Reconstruire une tête 3D à partir des vues validées et retopologie manuelle/artistique ; texture de peau PBR non lissée arbitrairement. Pas de face générique, pas de projection plate, pas d'identification biométrique. Préserver proportions, détails visibles, asymétries et teinte en éclairage neutre. Validation humaine visuelle comparée des rendus face/3/4/profils et des expressions ; pas de garantie mathématique de perfection à partir de vues non calibrées.
3. Nommer le maillage permanent JIA_FACE_LOCKED, rig et morphes requis, UV et textures PBR. Séparer JIA_HAIR, JIA_WARDROBE, JIA_ACCESSORIES, JIA_EYE_LEFT/RIGHT. Les variations ne modifient ni mesh neutre ni texture de peau. Lier le candidat à l'empreinte SHA256 et au manifeste.
4. Conserver les sources privées et valider les droits du personnage/du modèle avant publication. Le dépôt actuel est public : les fichiers déjà commis y sont accessibles ; aucune modification de visibilité effectuée dans cette passe.
5. Android Alpha : pas de vidéo/2D/procédural ni ancien GLB en substitution. L'assistance textuelle/vocale reste utilisable et le marqueur d'activité n'est pas un avatar. Web historique conservé. A04-P2 implémente rendu Ultra dédié après création de l'asset, A04-P3 motion/visèmes et validation.

Aucun modèle final n'a été généré ou approuvé à ce stade. Ne pas renseigner des validations fictives dans release-candidate.json.
