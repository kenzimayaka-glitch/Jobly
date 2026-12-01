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

## 01/12/2026 — retour campagne et correction de l'oracle LOT-01
SHA 37f690574d8e173dd1f0e3e62654e04bb602949b : 18/19 jobs verts, matrice 361/362 PASS, 1 FAIL, 0 BLOCKED, cleanupVerified=true. [Journal](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46723766533/job/142915960844), [artefact](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46723766533/artifacts/15529737543). Remboursement atomique SQL, pipeline, build, navigateur offline et FR/EN acquis dans leurs périmètres.
Cause déterministe : le marqueur du profil dépendait seulement du run et du rôle ; les deux acteurs TALENT avaient le même marqueur. Le handler filtre sur l'identité Auth vérifiée et le User.id associé. Ce rouge ne démontre pas une fuite. Correction exclusivement runner : quatre marqueurs et labels uniques, écriture des quatre avant contrôle, 12 paires orientées, assertion ID et contenu exact du compte appelant, refus de la valeur cible, trois vrais IDs de paiement uniquement. Aucun changement métier, suppression de contrôle ou intervention PROD. Résultat de la relance à vérifier ; les réserves de clôture CDC ci-dessus restent ouvertes. B2 non engagé.

## Qualification confirmée et poursuite LOT-08
SHA ead2df562b438704d441e232a5a32f8602965394 : **19/19 SUCCESS, 361/361 PASS, 0 FAIL, 0 BLOCKED, cleanupVerified=true**. [Matrice](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640950/job/142926353914), [artefact](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/46726640950/artifacts/15530442989), pipeline 7/7 et refund SQL PASS. Aucun rouge CI restant.
Audit résiduel : incohérence colonnes PromoCode historiques PostgreSQL non citées (lowercase) vs administration camelCase. Correction projection alias et écritures lowercase, contrat UI et contrôles root préservés. Matrice complétée par essais/dates, maintien droits lors d'une commande en attente, annulation, expiration, promotion réelle synthétique, scope/quota/ révocation et nettoyage. Transitions injectées pour préparation des états, non preuve de règlement ou renouvellement réel. Pas de modification du root ou de configuration marchande. Reste à vérifier résultat de la nouvelle CI et réserves non traitées (Admin positif, SMS bout en bout, intégration RPC refund, renouvellement, PWA, PDF valide/expiré, reprise automatisations). B2 non engagé.

## Bulk verrouillé unique
SHA 744d495f : 18/19, double déclaration talent avant exécution de la matrice. Correction de portée lexicale et préflight syntaxe avant build. Mandat fermé B1-CLOSURE-GATE.md ; jobs parallèles de frontière Admin/appairage, refund API, cron, PDF, PostgreSQL token, Android natif. Doubles distincts des recettes intégrées. B2 et PROD exclus.
