# Jobly · Passe corrective du 26 décembre 2026

**Sept correctifs validés sur leur périmètre technique. Diffusion commerciale suspendue.**

Branche `qa/jobly-commercial-20261225` · Reprise de [8ff52779](https://github.com/kenzimayaka-glitch/Jobly/commit/8ff52779d9818d85187f2add0dbd67596b3e6bbb) · Android [c5b5e0b9](https://github.com/kenzimayaka-glitch/Jobly/commit/c5b5e0b9bec4f74a6b557811bce06c483d6d77a9) · Serveur [a4dcb6c3](https://github.com/kenzimayaka-glitch/Jobly/commit/a4dcb6c35751eb1b8388fbc8b8154108b05bc267).

Le [domaine Jobly](https://jobly-c0651.vercel.app) a été contrôlé après le déploiement Vercel `dpl_8U8ccodkjxHcxyY7HQ7dj4pGmUHN`. La fonction ai-core v11 et les deux migrations existantes sont conservées. Aucun changement de schéma de production, envoi à un utilisateur, paiement réel ou appel payant pendant la passe.

Sur les actions de candidature contrôlées, une session anonyme reçoit le code HTTP 401. La fonction ai-core refuse également une requête anonyme et la route de test Firebase renvoie HTTP 405. Les contrôles retenus couvrent 17 exécutions et 28 tâches GitHub Actions Jobly. Les groupes se recoupent. 278 tests instrumentés de développement, 38 scénarios complémentaires, 11 scénarios visuels avec 24 captures, 319 contrôles des contrats serveur, 60 contrôles API, 44 contrôles métier et 28 lectures du domaine sont vérifiés séparément. Le démarrage et les interactions de la version optimisée font l’objet de tests distincts.

## Sept écarts du contre-audit

### R02 · Envoi du CV

Une offre ancienne avec une échéance future est refusée dès la préparation. Une clôture, un retrait ou une expiration bloque la remise au transport et préserve le brouillon. Le cas valide conserve un seul envoi simulé. La candidature directe est refusée au second candidat après clôture.

[Contre-audit métier](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936464593) · [Identité, Gmail et PDF](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312907)

### R06 · Mobile Money

La répétition conserve la commande tant qu’elle reste en attente. Après règlement ou annulation, le serveur répond 409 sans instructions ni second paiement. Sur Android la référence et la vérification restent disponibles pour une commande valide lorsque les coordonnées marchandes sont retirées.

[Rapprochement de paiement](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51935961010) · [Parcours complémentaires](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312959)

### R07 · Crédits J’IA

Le calcul de la clé de réservation conserve le score de confiance enregistré et sa date. Avec la procédure simulée, trois appels identiques avec mémoire partagent une clé malgré une avance de deux secondes de l’horloge de test. Sur PostgreSQL isolé, deux appels identiques conservent une seule réservation. Un changement de contenu reste distinct. Gemini est simulé. La fonction ai-core v11 reste inchangée.

[Réservation de crédits](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51935960965) · [Chaîne IA simulée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51935960950)

### R01 · Inscription interrompue

Sur un compte de test dont la création a été antidatée de onze minutes, une preuve d’adresse récente permet d’achever l’inscription sans créer de doublon. Une identité, un profil, un seul bonus de 30 crédits et deux sessions sont vérifiés dans la base temporaire. La reprise avec mot de passe existant ne l’écrase pas.

[Inscription différée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312972) · [Parrainage et reconnexion](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51937747197)

### R04 · Accueil Talent

Le compteur du serveur distingue les brouillons des dossiers envoyés. Dans le test Android, le compteur passe de zéro à un quand la réponse simulée passe de brouillon à envoyé. La progression reprend les neuf critères du tableau de bord Web. Trois tests Android ont été ajoutés.

[Android et navigation](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312871) · [Contre-audit métier](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936464593)

### R03 · Notifications

Le rapprochement des offres précède le traitement de la file. Jusqu’à 25 lots de quatre livraisons sont traités par passage, selon le temps restant. Le test de charge répartit 101 tâches en 100 puis une. Avant chaque envoi, le service vérifie le consentement, la réservation de la tâche et la session. La cadence quotidienne ne garantit pas une relance avant expiration.

[Contre-audit métier](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936464593) · [Contrats et intégration](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936623734)

### R08 · Accessibilité et reprise du candidat

Sur émulateur, trois appuis sur les actions désactivées d’une proposition échue ne génèrent aucune autre requête. L’accueil relit les compteurs sur deux sessions simulées avec une police à 140 %, en clair et en sombre. En complément pour R09, l’émulateur vérifie le démarrage, le changement de langue, le retour après Home avec le même processus, les rotations, deux liens, les pages légales puis un redémarrage sans reprise des anciens liens. Cet essai est hors connexion et sans compte authentifié.

[Interface et accessibilité](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51938111178) · [Candidat optimisé](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312864) · [Nouvelle compilation optimisée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51937045517)

## Critères encore ouverts

- **Distribution Android** · Le kit contient un APK non signé. Seule la clé officielle correspondant au certificat attendu permet de produire la version distribuable. Le test de mise à jour avec cette signature reste ouvert.
- **Offres et communications** · Le relevé de production indique une offre publiée hors fenêtre, aucun recruteur, aucun compte Gmail relié et aucun appareil inscrit. Il reste à vérifier la livraison du PDF entre les deux rôles, la révocation Gmail côté Google et la réception des notifications avant et après retrait du consentement. La route de test temporaire refuse l’accès. Le retrait de son ancien secret GitHub reste à confirmer.
- **Règlement et crédits** · Aucun fournisseur SMS marchand ni terminal de rapprochement actif. Confirmer le cycle opérateur et le reçu sur un circuit autorisé. Le contrôle des préférences J’IA par espace, la génération autorisée auprès du fournisseur et son décompte restent à vérifier.
- **Hébergement et mentions** · L’équipe utilise Vercel Hobby. Une formule compatible avec l’exploitation commerciale est nécessaire. Les pages J-075 et J-076 demandent les mentions approuvées de l’exploitant, les contacts, les durées de conservation et le droit applicable.
- **Portée de la qualification** · Les sept points traités couvrent R01 à R04 et R06 à R08. Le parcours direct R05 et les vérifications hors connexion R09 gardent une portée limitée. Les 117 destinations restent au registre. La parité exhaustive entre rôles et sur appareils, les essais d’accessibilité élargis et la résolution automatique des liens restent à documenter. La vérification physique R11 reste distincte.

[Conditions Vercel](https://vercel.com/legal/terms) · [Registre des 117 destinations](JOBLY-117-AUDIT-20261225.md) · [Compléments antérieurs](JOBLY-117-COMPLEMENT-20261226.md)

## Livraison et continuité

Android 0.1.3 (4) · com.jobly.android · SHA-256 de l’APK sans signature éditeur `4811eb0f334fcaee8858589b06c96e7f2506e119dca0ee661e8b07986bda5f8f`. La signature d’émulateur reste réservée à la recette. Le programme hors ligne refuse toute autre identité que le certificat attendu `718d7af334ea5989be999afbd40f9e354059d83b823171a29c213d058e721197`.

Une inscription interrompue après validation du code et avant la première écriture du mot de passe peut nécessiter la récupération par lien depuis « Mot de passe oublié ? » sur le Web. Le parcours par lien reste à confirmer avec la messagerie hébergée.

Le contrôle TypeScript a été corrigé en explicitant le résultat nullable de lecture de notification. Les simulations de première confirmation et de reconnexion ont été séparées. La recette de parrainage tient compte du profil temporaire créé par Auth. Après inscription par lien ou code et refus d’une substitution, les deux registres de commissions restent à zéro. Les validations retenues ci-dessous remplacent les tentatives initiales en échec.

En cas de régression, conserver les envois désactivés. Le déploiement précédent correspond à [54465632](https://github.com/kenzimayaka-glitch/Jobly/commit/544656324539d2704cf551545c3c89735922f152). Ce retour réintroduirait les anciennes règles d’envoi, de paiement et de crédit. Isoler les parcours touchés avant un éventuel retour.

## Exécutions de référence

| Contrôle | Révision | Tâches réussies |
|---|---|---:|
| [Inscription différée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312972) | [c5b5e0b9](https://github.com/kenzimayaka-glitch/Jobly/commit/c5b5e0b9bec4f74a6b557811bce06c483d6d77a9) | 1 |
| [Parrainage et reconnexion](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51937747197) | [a2f27735](https://github.com/kenzimayaka-glitch/Jobly/commit/a2f27735a06551ac8c3717c1894a2780ddb10c98) | 1 |
| [Identité, Gmail et PDF](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312907) | [c5b5e0b9](https://github.com/kenzimayaka-glitch/Jobly/commit/c5b5e0b9bec4f74a6b557811bce06c483d6d77a9) | 2 |
| [Rapprochement de paiement](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51935961010) | [6f436151](https://github.com/kenzimayaka-glitch/Jobly/commit/6f436151b93af0369c9848c9b98be2c302b9b421) | 1 |
| [Réservation de crédits](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51935960965) | [6f436151](https://github.com/kenzimayaka-glitch/Jobly/commit/6f436151b93af0369c9848c9b98be2c302b9b421) | 1 |
| [Chaîne IA simulée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51935960950) | [6f436151](https://github.com/kenzimayaka-glitch/Jobly/commit/6f436151b93af0369c9848c9b98be2c302b9b421) | 1 |
| [API et SQL](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312895) | [c5b5e0b9](https://github.com/kenzimayaka-glitch/Jobly/commit/c5b5e0b9bec4f74a6b557811bce06c483d6d77a9) | 2 |
| [Contre-audit métier](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936464593) | [dc64ed56](https://github.com/kenzimayaka-glitch/Jobly/commit/dc64ed56db45d2a8ee85c26aa4015f4557117aa3) | 1 |
| [Contrats et intégration](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936623734) | [a9c4f31b](https://github.com/kenzimayaka-glitch/Jobly/commit/a9c4f31bbe91b39faf18431f3dbb228443151b58) | 6 |
| [Compilation du serveur](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936464710) | [dc64ed56](https://github.com/kenzimayaka-glitch/Jobly/commit/dc64ed56db45d2a8ee85c26aa4015f4557117aa3) | 1 |
| [Android et navigation](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312871) | [c5b5e0b9](https://github.com/kenzimayaka-glitch/Jobly/commit/c5b5e0b9bec4f74a6b557811bce06c483d6d77a9) | 5 |
| [Parcours complémentaires](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312959) | [c5b5e0b9](https://github.com/kenzimayaka-glitch/Jobly/commit/c5b5e0b9bec4f74a6b557811bce06c483d6d77a9) | 1 |
| [Candidat optimisé](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51936312864) | [c5b5e0b9](https://github.com/kenzimayaka-glitch/Jobly/commit/c5b5e0b9bec4f74a6b557811bce06c483d6d77a9) | 1 |
| [Outil de signature](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51937045597) | [2b480289](https://github.com/kenzimayaka-glitch/Jobly/commit/2b480289908adec3fd41bcbd2cfd07ec911e0745) | 1 |
| [Nouvelle compilation optimisée](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51937045517) | [2b480289](https://github.com/kenzimayaka-glitch/Jobly/commit/2b480289908adec3fd41bcbd2cfd07ec911e0745) | 1 |
| [Domaine déployé](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51938588571) | [2e7675f0](https://github.com/kenzimayaka-glitch/Jobly/commit/2e7675f0081fcfc38df68b50d65ecaaac791bc66) | 1 |
| [Interface et accessibilité](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51938111178) | [a4dcb6c3](https://github.com/kenzimayaka-glitch/Jobly/commit/a4dcb6c35751eb1b8388fbc8b8154108b05bc267) | 1 |
