# JOBLY-B1-SCOPED-LOGIN — Android QA, 21 décembre 2026

Base de branche contrôlée : `fe57345ac3eb2be7542737ffa27e508c0999abef`.

Le formulaire abandonne les valeurs transitoires lorsque le parcours Mobilité ou Institution change, indépendamment du nonce. La recette Compose saisit des valeurs synthétiques, change de route, puis vérifie qu’aucun envoi ne peut être lancé sans nouvelle saisie.

Résultat de la recette : à confirmer sur le candidat publié. Aucun vrai compte, envoi de courriel, prestataire d'identité, paiement, Web/PWA ou déploiement. Les essais locaux ne qualifient ni le rôle ni le changement de site réel sur le serveur hébergé.
