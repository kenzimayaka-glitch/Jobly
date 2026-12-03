# JOBLY-PROD — sauvegarde externe gratuite avant livraison

**Ne jamais sauvegarder dans le dépôt GitHub, une conversation, un artefact CI ou une base E2E partagée.** Le point de récupération interne 20261203003614 n'est pas une sauvegarde complète.

## PostgreSQL

Sur une machine de confiance avec espace disque chiffré, installer PostgreSQL client 17 et Supabase CLI conformément à leurs instructions. Depuis le tableau de bord JOBLY-PROD (mpoyaegtwtmhookdzqdy), ouvrir Connect → Session pooler, relever host, port, utilisateur et dbname. Ne jamais coller le mot de passe dans GitHub ou ChatGPT. Saisir le mot de passe localement à l'invite du client. Vérifier le ref projet dans le nom utilisateur et utiliser SSL.

Suivre la procédure officielle de sauvegarde/restauration Supabase : https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore et https://supabase.com/docs/guides/platform/backups. Exporter rôles, schéma et données avec Supabase CLI en utilisant le paramètre --db-url fourni localement; préférer un fichier de connexion protégé, ne pas journaliser l'URL ni le secret. Vérifier les limitations Auth/Storage/extension et les personnalisations de schémas. Aucun dump vers GitHub.

## Storage
Copier séparément tous les objets des buckets, avec arborescence et métadonnées, via le client Storage autorisé; les sept objets recensés sont un inventaire préalable, réinventorier au moment du backup. Ne rendre aucun bucket public. Vérifier les tailles, nombre d'objets et hashes sur la copie. Conserver le tout sur un support chiffré hors source.

## Restauration
Restaurer une copie sur un environnement local isolé Supabase/PostgreSQL (Docker local gratuit), jamais sur PROD ou l'E2E partagée. Préserver Auth, données, rôles et politiques, vérifier fonctions/ACL, compter les lignes et comparer manifestes Storage. Vérifier aussi les dépendances externes, Edge, Cron et configuration sans exposer secrets. Noter heure, empreinte SHA256 des archives, résultat du test de restauration, RPO/RTO. Seule une preuve effectivement obtenue et contrôlée lève la garde. Ne transmettre que le rapport non sensible.
