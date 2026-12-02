# JOBLY — MANDAT CTO DE VERROUILLAGE B1
Périmètre immuable : LOT00/01/03/08/09/15/17/18, cahier métier existant seulement. Branche fix/jobly-b1-freshness-20261201 exclusivement. Pas de nouvelle fonction, B2, déploiement, écriture PROD, modification d'un compte maître ou marchand existant, paiement/message réel.
1. Inventorier les preuves par exigence et figer le registre ci-dessous. Ne pas créer de nouveaux critères après clôture.
2. Pour tout rouge, auditer journal, préconditions, données, droits, contrat, code et runner par contradiction. Correction minimale, contrôle syntaxe avant build. Ne pas retirer une assertion en échec.
3. Exécuter en parallèle les vérifications indépendantes, fail-fast false, mêmes SHA, preuves et nettoyage. Ne pas annuler une campagne pendant son nettoyage.
4. Clôture seulement si jobs verts et exigences métier couvertes ou explicitement classées hors B1/dépendance externe avec justification. Distinguer DB réelle, navigateur réel, tests avec doubles, matériel réel. B2 verrouillé.
5. Consolider en une seule mise à jour Statut.md.
## Registre fini
- Admin positif/appairage et révocation : handlers réels avec doubles ; DB/Auth positive sur environnement jetable distincte.
- SMS ingestion/règlement/renouvellement : parser/matching/AI/Android existants, rollback SQL historique 46/46 ; ingestion intégrée positive à isoler.
- Droits, essai/promo/annulation : matrice E2E enrichie, correction syntaxe et préflight.
- Refund : SQL atomique réel + handler avec double RPC ; migration non appliquée à JOBLY-E2E.
- Offline : Chromium + API bootstrap/sync existants, Android build/instrumentation relancé ; parcours PWA complet réseau/reconnexion distinct.
- PDF : migration token réelle sur PostgreSQL jetable + handler avec double renderer ; assemblage et rendu réel avec token distinct.
- Automatisation : pipeline E2E 7/7, cron batch partial failure avec doubles + scoring ; reprise persistante distincte.
- LOT00/03/01/17 : préserver les acquis sécurité, pipeline, identité, FR/EN.
Dernier rouge SHA 744d495f : 18/19 jobs, SyntaxError identifier talent already declared, matrice non exécutée. Bloc lexical, préflight syntaxe avant build, aucune assertion supprimée. Aucun résultat anticipé.

## Amendement utilisateur du 01/12/2026
Le verrou séquentiel est levé pour les recettes B2/B3/B4. B1 reste non fermé ; aucune certification ou release implicite. Voir B234-PARALLEL-QUALIFICATION.md. Les contraintes de périmètre, preuves et PROD restent applicables.


## Checkpoint rectificatif du 02/12/2026
Le [réaudit global](JOBLY-AUDIT-GLOBAL-20261202.md) prévaut sur les statuts historiques. B1–B5 et Mobility VERT sur périmètre exécuté : 48/48, 497/497. Les 100 points y sont reclassés par nature; 18/19 V et compléments LOT10 distincts. Aucun acquis rouvert. B1 19/19 et 383/383, B234 13/13 et 36/43/35. Multisession réelle B1 PASS, cleanup PASS. Aucun verrou B2 actif. Aucun PROD.
