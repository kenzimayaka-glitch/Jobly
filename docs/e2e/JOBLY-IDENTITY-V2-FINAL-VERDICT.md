## Mise à jour du verdict — 10/12/2026

Ce checkpoint prévaut sur les états historiques ci-dessous. Dérogation propriétaire explicite : tous les utilisateurs actuels sont des comptes de test; sauvegarde réelle non bloquante pour cette migration (pas de preuve de sauvegarde). Migrations P0 et Identity V2 réellement appliquées PROD 20261210090529, puis ACL 20261210090554 et 20261210090557, schéma résiduel 20261210090753, CVShare 20261210091118 et bucket photos privées 20261210091219. E2E trois migrations de précision 20261210090705, 20261210090815, 20261210090958. Registre 3 alias, 185 politiques restrictives PROD après table rate-limit, refus RPC anon/authenticated, accès service-role, zéro table publique sans RLS. Données historiques conservées. Script de parité 62aa12ff exécuté sur les deux bases, 5676 éléments identiques, quatre configurations Storage et trois sources PROD distinctes. Les sources ne doivent pas être copiées.

Preview exacte f6456623 READY dpl_Et79tuuBgMKftwbawpFELE8Y16Dj : accueil/stats/espace CV 200, CV sans session 401, média absent 404; compteurs 5/2 cohérents E2E contre 996/3 PROD. Aucun OTP, création/activation native réelle ou recette institution authentifiée exécuté durant ce contrôle; pas de promotion. Le GO LIVE commercial demeure non certifié, même si la garde sauvegarde initiale est levée par arbitrage et la parité SQL validée. Les quatre paramètres Storage, parcours photo/consentement, qualification hébergée authentifiée et validation physique restent ouverts. Voir README.md et Statut.md actualisés.

---

# JOBLY — dossier de clôture Identity V2
08/12/2026 — BULK 4 passe 3/3, 8/8 passes exécutées. SHA technique gelé pour qualification : 385512088baabfd05632995d9b819679e3904680. Verdict : NO-GO commercial, candidat de développement publié, non certifié intégralement. Ne pas confondre 100 % des passes et 100 % conformité.

## Preuves exactes
- Baseline e714a86a : 49/50 jobs SUCCESS, dernier B4 147553213089 en cours au relevé. Android 3/3, émulateur 147546760065 et APK debug 16177868609 (ancien endpoint PROD). Ne pas transférer au SHA final.
- SHA final 38551208 : 4/6 workflows push SUCCESS, 6 jobs réussis sur 6 matérialisés ; B1 48089035620 et B234 48089035721 pending ; Android/B5 non déclenchés sur ce SHA par filtres de chemins, ne pas déclarer 50/50. Pas de dispatch disponible dans le connecteur GitHub actuel. CI typecheck/build 48089035419 SUCCESS ; Afrique 48089035671 SUCCESS ; UI 48089035572 job 147557300421 SUCCESS, 29/29 tests d'authentification dont route Institution transpillée avec fixtures, refus hors périmètre et invalidation réponse tardive ; artefact simulation 16181490141 SHA256 c4cd5520129adf28b9836eda091cf8de210aa9b7d912386e45a7035a7eb180c2. Security Core 48089035962 job 147557309711 : 5 marqueurs de réussite activation schema, live status, native Storage guard, API session/pre-registry, concurrent alias. Simulation et fixtures, pas preuve de vrai OTP.
- E2E : migration permanente 20261208143925_jobly_identity_v2_registry_native_session confirmée dans historique ; 184 tables RLS, 185 policies, registre/activation/RPC présents. 8 User au relevé pendant CI, ne pas assimiler à permanents. 
- PROD : 181 tables publiques RLS, 9 User/10 Auth/5 Application/7 objets Storage, 7 buckets/1598869 octets déclarés, 0 doublon ou alias vide. V2 absente, 2 colonnes RecruiterJob manquantes, RPC appareil hash 27dab49dc7782d293537dcb74a78ede1 vs E2E 59f5fb0a1c154914fd30a7be5117df76.
- Répétition combinée réelle PROD : SQL P0 existant + V2 exacte, une transaction, retrait seulement de rollback/commit et begin intermédiaires, rollback obligatoire. Marker JOBLY_PROD_COMBINED_REHEARSAL_OK ; 3 alias historiques repris, 184 policies, RPC client=false/service=true, session inexistante refusée. Postcheck indépendant : rollback_verified=true, policies=0, colonnes=0, RPC hash original, 9/10/5/7 préservés. Aucune mutation persistante. Ce n'est pas une sauvegarde/restauration.
- Vercel : projet canonique prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ, recherche SHA final zéro déploiement, dernier PROD READY c5fd570a dpl_6Y76jPe7goU8s8bUDJRp8euJAkKM. Pas de preview isolée attestée, aucune promotion.

## Matrice des 12 chantiers
01 UI : code + simulation PASS, natif non attesté.
02 Rôles : garde et tests de contrats PASS, recette réelle complète non attestée.
03 Banc : simulation isolée PASS, canal OTP réel indisponible.
04 Migration : E2E installée, PROD rehearsal PASS/rollback.
05 Atomicité : concurrence et retrait alias testés en CI.
06 Isolation : SQL et ACL PASS, recette native complète non attestée.
07 Fournisseur : SMTP/templates/notification réelle NON PROUVÉS.
08 Activation : code et simulation PASS, native réelle NON PROUVÉE.
09 Recovery : code et simulation PASS, native réelle NON PROUVÉE.
10 Institution : route testée avec fixtures, données des modules historiques absentes ; recette réelle NON PROUVÉE.
11 Web/PWA/Android : tests Web PASS, APK/émulateur sur baseline, pas de qualification APK final sur preview exacte ni appareil physique.
12 Livraison : NO-GO, CI exact incomplète, backup/restore, preview, réconciliation durable et flags restent à lever.

## Séquence de levée des gates (pas de neuvième bulk)
1. Geler le code, achever B1/B234 sur SHA final, exécuter B5/Android sur le même arbre de code avec preuve d'équivalence si commit documentaire. Aucune relance aveugle ni annulation de recettes actives.
2. Boîte de test autorisée et templates natifs, vérifier code/rejeu/expiry, reset et notifications réelles, cleanup. Recette institution native et appareils. Ne jamais envoyer aux utilisateurs historiques.
3. Preview isolée exacte, E2E exclusivement, variables distinctes et contrôlées, flags on hors PROD, zéro réutilisation des secrets PROD, tests hébergés ; APK debug lié à preview uniquement puis signature commerciale/appareil physique. Pas de mise en production.
4. Backup intégral hors dépôt sur support chiffré, copie Storage, restauration sur cible isolée distincte : aucun reçu complet disponible, connecteur SQL ne fournit pas export/restauration binaire fiable. Voir JOBLY-BACKUP-LOCAL.md. Ne pas considérer inventaire, rehearsal ou point de récupération interne comme backup. Aucune création payante ni extraction de PII.
5. Après preuves 1–4 et autorisation release, comparer à nouveau empreintes/ACL, appliquer P0+V2 sur PROD selon script revu et garde transactionnelle, vérifier les données existantes, flags OFF initialement ; smoke hébergé, activer progressivement uniquement si GO, plan rollback app et désactivation flags (ne pas supprimer registre utilisé). En cas de divergence, STOP. 
8/8 passes exécutées, clôture commerciale non acquise. Pas de nouveau chantier, aucune mise en production permanente, aucun compte réel modifié.
