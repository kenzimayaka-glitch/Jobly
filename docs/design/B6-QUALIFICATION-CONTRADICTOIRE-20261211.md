# JOBLY — B6 qualification contradictoire et continuité, 11 décembre 2026

## Périmètre et preuve

Prompt maître v1.6 sections I/J/B6/B8/B9. Base code 9ef7410c (5/5 CI vertes). Corrections 41b48a23. 33 routes inventoriées, 33 construites (32 partielles, 1 Compose codée), aucune parité intégrale attestée. Aucun test hébergé Vercel authentifié au SHA courant. Aucun test appareil physique. L'audit est interne, non indépendant. Ne pas déduire une réussite métier de la seule réponse HTTP, du test statique, de la compilation ou de l'ouverture d'un écran.

## Blocage de l'environnement hébergé

- Projet Vercel jobly-c0.6.5.1, équipe portfolio-5555. Aucun déploiement pour la branche immersive ni SHA 9ef7410c au relevé. Preview historique READY da669d21 (e2e/recette), non admissible.
- Auto-déploiement désactivé par vercel.json. Protection SSO active. Seules deux variables spécifiques à la branche sont constatées dans les métadonnées : URL et clé publique Supabase. Attestation JOBLY_IMMERSIVE_E2E, clé serveur et URLs DB E2E isolées non attestées. Ne pas lever le verrou ni copier les secrets de PROD.
- Workflow historique final-hosted limité à branche fix/jobly-b1-freshness-20261201 et à l'ancien SHA, OIDC limité à ce workflow. Ne pas modifier son périmètre, ni faire passer un test ancien pour nouveau. Le serveur compilé sur runner GitHub avec backend fictif n'est pas une preview Vercel.
- Pour ouvrir la recette hébergée : configuration E2E dédiée branch-scoped attestée, déploiement preview exact SHA, contrôle du gate applicatif (JSON 401 et non HTML SSO), confirmation identité backend isolée, comptes de test jetables et droits séparés, preuves d'exécution/cleanup. Aucun transfert financier, aucun document réel, aucun compte production.

## Matrice exhaustive des 33 routes

Toutes les lignes restent JAUNE pour parité complète ; qualification Vercel = NON EXECUTEE (blocage précédent). Tests CI précédents communs ne prouvent pas ces scénarios individuels. Les colonnes de réserve donnent le scénario à fermer, pas une affirmation de succès.

| Route | Construction existante | Réserve concrète de parité | Recette contradictoire de sortie |
|---|---|---|---|
| /bons-plans/mobility | Estimation et choix villes | Carte, tarifs, recalcul et erreurs de réseau | Tarif différent, ville inconnue, estimation périmée |
| /bons-plans/mobility/partner/dashboard | Synthèse prestataire actif | Onboarding, convention, pièces KYC et déconnexion native | Compte en attente, mauvais type, révocation |
| /bons-plans/mobility/partner/demandes | Liste et transition affectations logement | Détails complets, actualisation et états réels | Affectation étrangère, rôle finance, rejeu |
| /bons-plans/mobility/partner/dossiers | Liste et transition affectations finance | Instruction complète, pièces et actualisation | Dossier autre prestataire, absence accord |
| /bons-plans/mobility/partner/financements | Catalogue et création de service | Édition/suppression éventuelles et retour confirmé | Montant négatif, mauvais type, doublon |
| /bons-plans/mobility/partner/logements | Catalogue et création de service | Édition/suppression éventuelles, détails et actualisation | Autre prestataire, prix invalide |
| /bons-plans/mobility/partner/rapports | Rapports bornés au rôle | Export, historique complet et cohérence agrégats | Dossier hors type, rapport incomplet |
| /bons-plans/mobility/partner/trajets | Trajets et transitions | Détails, suivi réel, GPS et actualisation | Trajet étranger, statut interdit |
| /bons-plans/mobility/partner/validations | Consommation Pass explicite | Lecteur QR, confirmation et preuve serveur réelle | QR expiré, déjà consommé, autre prestataire |
| /bons-plans/mobility/talent/pass | QR temporaire et propriétaire | Vérifier lecture réelle, expiration et révocation | Autre titulaire, replay, hors ligne |
| /bons-plans/mobility/talent/programs | Programmes et candidature | Détails éligibilité, réconciliation et confirmation | Inéligible, doublon, changement de programme |
| /bons-plans/mobility/talent/request | Brouillon natif, parcours canonique | Soumission native complète et suivi confirmé | Candidature non acceptée, incohérence trajet |
| /bons-plans/mobility/talent/status | Synthèse statut et étapes | Carte, suivi et échéanciers complets | Demande autre titulaire, statut indisponible |
| /bons-plans | Catalogue et interactions | Publication, commentaires, signalements et médias selon contrat | Moderation, propriétaire, contenu rejeté |
| /campus | Catalogue, navigation vers offres/CV | Filtres complets, institutions, états et pagination | Accès non autorisé, institution indisponible |
| /communities/[id] | Détail, adhésion et publication | Commentaires, réactions, signalement, médias et pagination | Membre banni, accès verrouillé, groupe étranger |
| /communities | Catalogue et accès abonnement | Recherche et pagination complètes, actualisation | Abonnement expiré, session révoquée |
| /events/[id] | Détail et informations événement | Inscription, médias, liens et écosystème complet | Événement expiré ou non publié |
| /events/create | Brouillon et consentement | Sélection native médias, publication et paiement | Droits refusés, fichier invalide, double envoi |
| /events | Catalogue et navigation | Recommandations, filtres, campagnes et pagination | Événement non publié, fenêtre expirée |
| /events/payment/[paymentId] | Statut, montant, brouillon; garde session et rejeu Web | Pièce native, envoi, contrôle finance et atomicité serveur | Autre payeur, reçu invalide, preuve déjà soumise |
| /institution/login | Connexion native via IAM canonique | Recette réelle identité v2/legacy et adhésion | Compte Talent, membership inactive, mauvais secret |
| /institution/mobility | Synthèse autorisée | Sélection institution, instruction dossiers, affectations, financement, justificatifs | Accès autre institution, auto-approbation interdite |
| /institution | Synthèse institution sélectionnée | Sélection native et déconnexion construites ensuite ; preuve réelle, statistiques restantes | ID étranger, données indisponibles |
| /partner/kyc | Alias formulaire, statut et consentements | Capture native recto/verso et GPS, validation humaine réelle | Fichier vide, consentement absent, déjà soumis |
| /partner/login | Connexion native et contrôle ACTIVE/VERIFIED/type | Recette réelle multi-rôle, refus et session | BA non Mobility, prestataire suspendu, mauvais secret |
| /partner/onboarding | Consentements, statut et garde session/rejeu | GPS, sélecteur fichiers, transmission native et convention | Révocation, consentement incomplet, doublon concurrent |
| /partner | Synthèse commissions et navigation | Historique exhaustif, actions, scan Gmail et organisation | Profil absent, agrégats tronqués, rôle cumulé |
| /partner/payment | Synthèse et édition native des coordonnées | Historique complet et vérification sauvegarde réelle | Opérateur invalide, propriétaire étranger, résultat incertain |
| /partner/profile | Consultation et édition native des coordonnées | Autres fonctions profil et KYC, preuve de sauvegarde réelle | Numéro invalide, session révoquée, pas de provisionnement |
| /partner/referral | Copie explicite du lien | Partage natif construit ensuite ; parcours attribution réelle et preuve appareil | URL non canonique, session expirée, attribution erronée |
| /partner/settings | Synthèse et accès paramètres | Préférences J’IA, abonnement, sécurité et déconnexion natives | Autre compte, session révoquée, état périmé |
| /pass/[code] | Compose public, contrat code et état | Recette réelle code valide/expiré, non-divulgation et offline | Code inconnu, replay, données privées |

## Contrôle transverse à chaque route

Vérifier action positive, refus anonyme, rôle non habilité, autre propriétaire, compte révoqué, nonce expiré, changement de route, retour, erreurs 4xx/5xx, chargement/vide/succès, mode offline sans mutation automatique, FR/EN et autres langues demandées par le prompt, accessibilité, responsive Web/PWA/Android, conservation des fonctions historiques. Pour les écritures, vérifier état serveur puis relecture, rejet des doubles soumissions et absence de données sensibles dans logs et snapshots. Preuve par SHA, environnement, recette et résultat. Aucune approbation administrative implicite.

## Delta publié

41b48a23 : édition native des coordonnées de paiement sur profil et paiement Partner, confirmation explicite, PUT canonique propriétaire sans provisionnement, réponse minimale et vérification résultat ; rejet de document vide et soumission KYC déjà transmise/vérifiée ; purge BA/paiement au changement de session, contrôle de génération, blocage du rejeu incertain. Recettes synthétiques et instrumentées ajoutées. Idempotence concurrente atomique serveur non démontrée. Pas d'autorisation de paiement ni validation KYC automatique.

## Campagne HTTP isolée

Le workflow Web isolé est complété par un démarrage réel de l'application compilée sans accès backend ni secret. Vérifie les 33 routes avec paramètres synthétiques, refus d'accès aux API privées sans session, absence de redirection externe. Ne pas qualifier des mutations réelles ou un hébergement Vercel sur ce résultat. L'artefact JSON contient uniquement routes, statut et résultat, pas de corps ni token.

## Critère de fermeture

Aucun vert intégral sans couverture de la matrice, recettes réelles sur preview exacte, preuve Android/native/Web/PWA, revue contradictoire et zéro réserve P0/P1. Priorités suivantes : fichiers et GPS natifs sécurisés, atomicité des soumissions, workflow de revue BA existant à qualifier, opérations Institution, écrans historiques encore incomplets. Ne pas élargir le prompt maître.

Complément passe 10 : sélection institution native sur liste serveur autorisée, nouvelle lecture du scope demandé avant bascule, déconnexion explicite via session-manager existant ; partage du lien par chooser Android. Aucun envoi automatique. Contrats et recettes ajoutés ; pas de preuve réelle Vercel. Le workflow HTTP isolé active explicitement l'identité v2 pour tester le gate institutionnel.

## Dernier relevé de qualification

- Dernier relevé : eba7d2c4 B6 [48730142226](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730142226) SUCCESS, B8 [48730142225](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730142225) SUCCESS, Android 48730142305 IN_PROGRESS, Web 48730142255 IN_PROGRESS au relevé précédent ; recette 0bc597cc 48730018101 CANCELLED par concurrence. Sur 88cc5f26 : [JOBLY B8 — transversal quality 48730421004](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730421004) IN_PROGRESS; [Android J'IA WebView 48730421015](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730421015) IN_PROGRESS; [JOBLY immersive — isolated Web compilation 48730421006](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730421006) IN_PROGRESS; [JOBLY B6 — ecosystem contracts 48730421054](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48730421054) SUCCESS. Aucune campagne annulée n'est une preuve ; requalifier au SHA exact. Vercel : 0 recette exacte authentifiée, blocage de configuration inchangé. Pas de vert global.

## Passe 11 — pagination Campus et isolation preview

Campus : filtre catégorie côté serveur avant pagination, 50/page, tri stable, actions natives adjacentes, session revérifiée. Reste plafond de source recruiter, annuaire et recherche globale. Vercel : trois variables publiques branch-scoped ajoutées, URL E2E confirmée, gate refuse clés serveur contradictoires ; mapping des secrets serveur et attestation non réalisés. Ancienne branche divergente, aucune fusion. 44 contrôles HTTP isolés du SHA 88cc5f26 SUCCESS ; ne pas confondre avec recette Vercel.

Complément passe 11 : lecture native des commentaires Community/Bons Plans (parent autorisé, projection minimale, 100 maximum), tests de scope ; BA signature/MIME et nettoyage upload partiel, Events propriétaire avant I/O et 409 sur conflit index existant. Atomicité intégrale BA et course revue/submit non attestées. GPS et sélection des pièces natives restent ouverts.

Complément Android passe 11 : raccordement des permissions GPS système (BA exact seulement, non persistantes) et sélecteur système MIME multiples (BA/Events, URI content et URL revalidées). Les formulaires sensibles restent Web pour le dépôt final ; qualification physique/Compose intégral toujours ouverte.

## Relevé final passe 11

- Relevé final passe 11 : 56e840e0 B6/B7/B8/Web SUCCESS, APK et privacy SUCCESS, émulateur en cours au relevé ; f7dd8f2c [B6 48732022848](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732022848), [B7 48732022795](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732022795), [B8 48732022765](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732022765), [Web 48732023019](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732023019) SUCCESS ; Android 48732022852 privacy SUCCESS, APK/émulateur en cours au relevé. f8b157be (Android uniquement, manifest/source/tests) : [Android J'IA WebView 48732367012](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732367012) IN_PROGRESS; [JOBLY B8 — transversal quality 48732366899](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48732366899) SUCCESS. Sous-recettes native-contracts 149804529836 et privacy 149804529240 SUCCESS. Aucun passage au vert de parité globale, Vercel preview exacte non créée : 5 variables publiques spécifiques vérifiées, mapping sûr des secrets E2E serveur/DB et attestation requis ; les outils actuels ne proposent pas de copie serveur à serveur sans lecture de secrets. Ne jamais copier des variables PROD ni désactiver la protection SSO. Reprise : recettes exactes Android, mapping E2E autorisé et déploiement exact SHA, GPS/picker sur appareil, parité des mutations et atomicité SQL BA/Finance en laboratoire avant application E2E. 33/33 construction, parité intégrale non attestée. Aucune production modifiée.
