# J’IA Ultra — protocole de clôture réelle

## Provisionnement de la voix
Le moteur actuel est un helper eSpeak NG natif (FR/EN/AR/PT/ES/SW), non un service SaaS. Sur un hôte Linux Node 22+ compatible, installer les paquets système **espeak-ng**, **libespeak-ng-dev**, le compilateur C et les données de voix. Respecter les obligations de licence applicables à la distribution. Depuis une copie de la révision exacte, exécuter :

```sh
bash scripts/jia-voice/provision.sh /chemin/absolu/jia-timed-voice
```

Le script compile et exécute la recette avant installation atomique. Configurer JIA_TIMED_VOICE_BINARY côté serveur seulement, avec le chemin obtenu. Les paquets et données doivent être présents dans l'environnement **d'exécution**, pas seulement dans le build. Ne pas supposer qu'une fonction Vercel dispose de ces paquets. Un déploiement compatible et une requête authentifiée réussie sur l'environnement cible sont obligatoires. Aucun accès public de diagnostic et aucune journalisation du texte ou de l'audio.

## Revue privée du candidat 3D
La reconstruction CI efface les images et GLB privés. Effectuer la recette dans un environnement privé autorisé, avec les mêmes sources et la même révision. Ne pas publier les photos ou le candidat dérivé sur le dépôt ni sur une URL publique. Conserver les preuves localement dans l'espace contrôlé du propriétaire. Le contrat de release existant reste bloqué jusqu'à la revue indépendante.

| Contrôle humain | Critère attendu |
|---|---|
| Identité visuelle / angles | Frontal, -15°, +15° ; ressemblance et contours validés par le propriétaire/relecteur |
| Expression | Neutre, sourire, clignements et parole ; aucune rupture anatomique visible |
| Anatomie | Cou, poignets, doigts, yeux, raccords et proportions ; pas d'intersection visible |
| Apparence | Coiffure, lunettes et tenue ; visage invariant |
| Gestes | Bras et pointage des index sur une cible visible |
| Voix | Écoute native de chaque langue, parole audible et mouvement cohérent |
| Appareil réel | Web et Android physiques ; fluidité, interruption et reprise, audio bloqué/autorisé, mode réduit |
| Langues | Contrôles visuels FR/EN/AR/PT/ES/SW, traduction résiduelle et disposition RTL |

Consigner version exacte, modèle d'appareil, navigateur/WebView, langue, résultat et référence privée de preuve pour chaque contrôle. Les validations automatiques ne constituent pas une validation esthétique ou physique. Aucun champ de release n'est prévalidé par ce protocole.
