# Jobly sur Cloudflare

La cible jobly.naxa-home.workers.dev est privée. Le Worker créé le 24 décembre contient le modèle initial. Aucun trafic client ne doit y être envoyé pendant cette phase. Le projet Vercel jobly-c0.6.5.1 reste la référence de service.

## Préparation

- Le serveur Next.js utilise le moteur vocal Linux et les modules natifs du lecteur PDF. L’image Jobly.Dockerfile conserve ces dépendances. Construire sur Linux amd64 avec Docker depuis un checkout propre. Fournir uniquement la clé publique Supabase du projet mpoyaegtwtmhookdzqdy comme argument NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Vérifier également les options publiques d’identité et les URL de retour OAuth avant toute bascule.
- Installer @cloudflare/containers 0.3.7 et Wrangler dans un répertoire d’outillage distinct accessible au bundler. Vérifier la disponibilité et le coût de Containers sur le compte NAXA avant tout envoi. Utiliser wrangler.jobly.json en remplaçant image par la référence immuable de l’image construite et envoyée au registre Cloudflare. Le Dockerfile échoue volontairement sans clé publique.
- Définir JOBLY_RUNTIME_JSON comme secret du Worker, sous forme de dictionnaire JSON de chaînes, uniquement avec les variables serveur Jobly vérifiées. Ne jamais inclure les secrets dans Git, dans une image ou dans le client Android. Garder READY à false jusqu’à validation des liaisons et du contrôle Cloudflare Access. Limiter la première mise en service au compte NAXA.

## Recette et bascule

Valider l’identité, les liens de récupération, les fichiers Supabase, les PDF et la voix sur la cible privée. Pour un essai Android isolé, utiliser la propriété Gradle joblyBaseUrl uniquement après disponibilité du service et contrôle des accès. Le candidat par défaut utilise toujours Vercel. Vérifier les filtres Android App Links et le certificat, puis tester un envoi Firebase sur appareil autorisé.

Le Worker séparé cloudflare/wrangler.json est désactivé et sans planification. Vérifier la liaison JOBLY et définir CRON_SECRET par canal secret. Comparer les sept horaires UTC de plan.json avec les tâches réellement actives. Arrêter les déclencheurs historiques avant activation des mêmes horaires dans triggers.crons et passage de ENABLED à true. Ne jamais doubler les envois. Garder les notifications désactivées jusqu’à recette et autorisation de production.

En cas d’échec, arrêter l’ordonnanceur Cloudflare, rétablir les horaires précédents, conserver Vercel pour les clients existants et remettre READY à false. Ne pas supprimer Vercel tant que les clients distribués utilisent son domaine.
