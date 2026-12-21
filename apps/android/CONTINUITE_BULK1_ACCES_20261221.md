# JOBLY-B1-SCOPED-LOGIN — Android QA, 21 décembre 2026

Base de branche contrôlée : `fe57345ac3eb2be7542737ffa27e508c0999abef`.

Le formulaire abandonne les valeurs transitoires lorsque le parcours Mobilité ou Institution change, indépendamment du nonce. La recette Compose saisit des valeurs synthétiques, change de route, puis vérifie qu’aucun envoi ne peut être lancé sans nouvelle saisie.

## Verdict du candidat `5fbe9c3492934846a6ffaa6b228dc9c9ae0f2f56`

[Recette 50784275297](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50784275297/job/156718252576) réussie. 169 tests sur API 35, dont la nouvelle remise à zéro à nonce identique. Rapports : [jobly-career-tested-debug-apk](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50784275297/artifacts/17431446532), [jobly-career-diagnostics](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50784275297/artifacts/17430998105), [jobly-android-instrumentation-results](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50784275297/artifacts/17430833886), [jobly-career-wave-visual-evidence](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/50784275297/artifacts/17430814046).

## Cas suivant en QA

Contrat distinct : activation et récupération sont soumises aux capacités explicites dans les deux entrées professionnelles, jamais en attente ou pour l’entrée publique. Verdict à confirmer sur le nouveau candidat. Aucun vrai compte, envoi de courriel, prestataire d'identité, paiement, Web/PWA ou déploiement. Les essais locaux ne qualifient ni le rôle ni le changement de site réel sur le serveur hébergé.
