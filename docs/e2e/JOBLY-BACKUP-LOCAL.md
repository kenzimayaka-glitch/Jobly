# CHECKPOINT — parcours opérateur de clôture (07/12/2026)

Inventaire de référence (lecture seule, à rafraîchir au moment de la copie) : PostgreSQL 227175571 octets physiques ; 181 tables publiques ; Auth 10 ; User 9 ; Application 5 ; Storage 7 buckets, 7 objets, 1598869 octets déclarés (profile-photos 4/1067439, talent-cvs 3/531430, cinq buckets vides). Aucune archive PROD actuellement attestée. Plan Free. Ne pas utiliser les chiffres comme preuve d'intégrité des fichiers.

## Séquence unique sur machine de confiance

1. Ouvrir https://supabase.com/dashboard/project/mpoyaegtwtmhookdzqdy/database/backups et confirmer le projet JOBLY-PROD ; utiliser un dossier HORS dépôt sur volume chiffré, avec accès restreint. Préparer un second environnement Supabase local, isolé, compatible PostgreSQL 17 et versions Auth/Storage, sans connexions aux intégrations PROD. Ne pas utiliser JOBLY-E2E comme cible. Vérifier l'espace disque et l'accès aux outils Supabase CLI, Docker, psql. Ne pas réinitialiser un secret de production sans plan de rotation.
2. Dans une fenêtre stable autorisée (écritures applicatives, tâches planifiées et transferts Storage contrôlés), utiliser le guide officiel https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore : trois exports CLI roles.sql (--role-only), schema.sql, data.sql (--use-copy --data-only). Voir aussi https://supabase.com/docs/guides/self-hosting/restore-from-platform. Connexion session pooler ou directe vérifiée sur le ref PROD, secret saisi uniquement sur machine de confiance ; ne pas partager URI, logs ou fichiers. Les trois exports séparés ne garantissent pas un instant commun sans coordination. Archiver séparément l'historique supabase_migrations et les personnalisations auth/storage (guide), relever extensions, webhooks, fonctions et configurations indispensables ; relever exclusions éventuelles et les traiter, sans exporter secrets en clair.
3. Télécharger les objets via Storage API authentifiée ou dashboard, dans le volume chiffré, en conservant tous les noms, chemins et métadonnées. Relever inventaire par bucket avant/après, tailles réelles et SHA256 de chaque fichier. Ne pas changer ACL ou rendre les buckets publics. Vérifier l'absence de changement de source pendant l'opération. Les sept objets au précédent relevé ne sont qu'un inventaire, jamais un plafond.
4. Restaurer sur l'instance isolée compatible en suivant le guide officiel, avec arrêt sur erreur et contrôle des extensions, roles, RLS, fonctions, triggers et personnalisations Auth/Storage ; tester les fichiers restaurés via le service Storage (pas seulement les lignes storage.objects), préserver chemins, ACL, métadonnées et SHA256. Gérer la restauration de métadonnées Storage selon la procédure compatible avec l'upload des octets afin d'éviter doublons et références orphelines. Désactiver les emails, SMS, webhooks, cron et services externes réels sur le clone. Réauthentification requise si nouvelles clés JWT ; ne pas diffuser clés PROD au clone.
5. Contrôle contradictoire : comparer source et copie à la même fenêtre de sauvegarde, inventaires et volumes, comptages des tables applicatives et Auth, schémas, contraintes, index, RLS, ACL et fonctions. Vérifier les parcours non mutateurs et une fixture contrôlée sur clone uniquement. Noter tout écart explicite (incluant exclusions et configurations externes). Ne pas effacer l'archive après succès ; stocker aussi une seconde copie chiffrée indépendante sous contrôle propriétaire selon politique validée.

## Reçu non sensible à conserver (à remplir après exécution, jamais prévalider)

- Identifiant du reçu / opérateur :
- Source JOBLY-PROD / ref mpoyaegtwtmhookdzqdy, heure début-fin UTC et fenêtre cohérente :
- Version CLI / PostgreSQL / Auth-Storage :
- Confirmation support externe chiffré et accès restreint (sans clé ni chemin sensible) :
- Empreintes SHA256 des archives et du manifeste privé ; volumes réels :
- Inventaire au moment de l'export : tables, Auth, User, Application, buckets, objets et octets :
- Cible de restauration distincte et isolée (jamais PROD/E2E partagée) :
- Résultat restauration DB, Auth et Storage ; erreurs/exclusions résolues :
- Comparaison des données, métadonnées, permissions et hashes des octets restaurés :
- Recettes clone, durée restauration, RPO/RTO observés :
- Verdict indépendant PASS/FAIL et date de validation :

Seul un reçu complet étayé par les fichiers et résultats effectivement vérifiés lève la garde. Le reçu ne contient aucun contenu personnel, mot de passe, token, URI avec secret ou noms d'objets. Ne pas envoyer les dumps à ChatGPT, GitHub ou CI.

---

# JOBLY-PROD — sauvegarde externe gratuite avant livraison

**Ne jamais sauvegarder dans le dépôt GitHub, une conversation, un artefact CI ou une base E2E partagée.** Le point de récupération interne 20261203003614 n'est pas une sauvegarde complète.

## PostgreSQL

Sur une machine de confiance avec espace disque chiffré, installer PostgreSQL client 17 et Supabase CLI conformément à leurs instructions. Depuis le tableau de bord JOBLY-PROD (mpoyaegtwtmhookdzqdy), ouvrir Connect → Session pooler, relever host, port, utilisateur et dbname. Ne jamais coller le mot de passe dans GitHub ou ChatGPT. Saisir le mot de passe localement à l'invite du client. Vérifier le ref projet dans le nom utilisateur et utiliser SSL.

Suivre la procédure officielle de sauvegarde/restauration Supabase : https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore et https://supabase.com/docs/guides/platform/backups. Exporter rôles, schéma et données avec Supabase CLI en utilisant le paramètre --db-url fourni localement; préférer un fichier de connexion protégé, ne pas journaliser l'URL ni le secret. Vérifier les limitations Auth/Storage/extension et les personnalisations de schémas. Aucun dump vers GitHub.

## Storage
Copier séparément tous les objets des buckets, avec arborescence et métadonnées, via le client Storage autorisé; les sept objets recensés sont un inventaire préalable, réinventorier au moment du backup. Ne rendre aucun bucket public. Vérifier les tailles, nombre d'objets et hashes sur la copie. Conserver le tout sur un support chiffré hors source.

## Restauration
Restaurer une copie sur un environnement local isolé Supabase/PostgreSQL (Docker local gratuit), jamais sur PROD ou l'E2E partagée. Préserver Auth, données, rôles et politiques, vérifier fonctions/ACL, compter les lignes et comparer manifestes Storage. Vérifier aussi les dépendances externes, Edge, Cron et configuration sans exposer secrets. Noter heure, empreinte SHA256 des archives, résultat du test de restauration, RPO/RTO. Seule une preuve effectivement obtenue et contrôlée lève la garde. Ne transmettre que le rapport non sensible.
