# B1 — fermeture résiduelle, passe contradictoire

Base qualifiée : a1bbc006 (18/18 jobs, 329/329, pipeline 7/7, cleanup confirmé).

- LOT-00 : conserver les preuves, aucune écriture PROD.
- LOT-01 : profil réel, persistance et refus d'accès inter-comptes ; Admin maître actif singleton, pas de création ni remplacement dans JOBLY-E2E partagé. Contrôle positif à isoler.
- LOT-03/18 : pipeline et contrats Deno existants rejoués ; les cron globaux ne sont pas invoqués en positif sur base partagée ; preuves restantes collecte/normalisation et reprise contrôlée, parcours de candidature externe selon lot concerné.
- LOT-08 : contradiction confirmée : ancienne route remboursait avant d'annuler l'abonnement et ignorait l'erreur. Migration atomique et contrôle SQL isolé, droits liés uniquement, replay, absence de transfert. Migration non appliquée à JOBLY-E2E ou PROD dans cette passe ; intégration route/RPC et cycle essai/promo/renouvellement restent à qualifier.
- LOT-09 : contrats SMS existants rejoués. Configuration globale et identité root préexistante non modifiées ; appairage/ingestion positif à qualifier sur environnement jetable.
- LOT-15 : module offline réel testé en Chromium, IndexedDB/WebCrypto, file locale, CV et séparation comptes, réseau coupé/rétabli ; ne pas assimiler à parcours UI PWA complet ou synchronisation serveur navigateur.
- LOT-17 : persistance effective FR/EN, refus PDF token absent/inconnu, responsive existant ; lien public positif/expiration et exhaustivité contenu restant à qualifier.

Critères ci-dessus sont des prescriptions et tests lancés, pas des PASS. B2 fermé tant que les preuves restantes ne sont pas obtenues. Aucun déploiement, aucune opération sur les autres applications, pas de compte marchand réel.
