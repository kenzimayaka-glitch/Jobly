# Jobly Android · Comparaison visuelle R08 du 26 décembre 2026

**Décision R08 ouverte.** Les 24 références sont indexées. Sur les planches examinées, 13 montrent une partie du résultat demandé et 11 n’apportent pas de preuve visuelle du motif attribué. Aucune ne suffit à certifier la conformité de la version à diffuser.

## Écarts reproductibles

- Dans la revue de recrutement en français à 7,50 s, les états affichés sont `CLOSED`, `HIRED` et `PENDING`. Le paiement de l’événement affiche aussi `PENDING` à 6,75 s. Dans le candidat [c8572460](https://github.com/kenzimayaka-glitch/Jobly/tree/c8572460/apps/android/app/src/main/java/com/jobly/android), `JoblyDeskActivity.kt` affiche directement les champs currentState, recruitment360Status et status de l’avis. `DirectTools.kt` affiche le statut brut du paiement. Recontrôler les libellés FR/EN après correction en conservant les codes des échanges serveur.
- Le titre texte de la connexion et le bandeau illustré de la première activation n’offrent pas la continuité graphique demandée. L’image OTP à 8,25 s montre un bandeau bleu sans photo et un logo bleu sombre peu lisible sur ce fond. Éprouver l’enchaînement sur le même candidat avec clavier, thème sombre et mouvement réduit.
- La barre de l’accueil Talent comporte cinq destinations. J’IA occupe le centre. L’[image de contrôle en français](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51760083959/artifacts/17838841225) `talent_HOME_fr_0.jpg` montre des cadres vides à droite en l’absence de portrait. Une autre scène anime un pictogramme de test. La fidélité photographique et la restitution des contours restent à vérifier avec un portrait autorisé.

## Correspondance des scènes

La [section consacrée aux 24 vidéos](https://github.com/kenzimayaka-glitch/Jobly/blob/9d1e818445b39c3f0fedcf938093bf5e50056771/docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md#audit-des-24-vid%C3%A9os) définit le résultat attendu. Les deux index de campagne reprennent chacun les 24 mêmes préfixes SHA-256. La comparaison porte sur les repères consignés dans ce document et les captures Android disponibles. Elle ne constitue pas un nouvel examen des 24 clips originaux.

Les noms de fichiers sans extension et les temps en secondes se rapportent aux archives suivantes. **P** indique un motif observé en partie. **N** indique que la scène associée ne permet pas de juger le motif. Ce dernier résultat ne préjuge pas de la présence de la fonction ailleurs dans l’application.

- [Six vidéos Android, 5229d5d6](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51772974852/artifacts/17843592183) couvrent welcome, talent, application, recruiter, review et payment.
- [Huit vidéos Android, d297e351](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/51774685861/artifacts/17845036075) couvrent profiles, otp, workspace, referral, activation, portrait, mobility et career.

| Référence et préfixe SHA-256 | État | Scène Android et temps | Constat |
|---|---|---|---|
| 01 Build the Pizza · `2eda44aa93de` | P | application 4 et 6,5 | J-072. Fichier et consentement présentés. Les images s’arrêtent avant le reçu et ne montrent pas de composition progressive du CV. |
| 02 Clic Droit (10 animations) · `caf1325dd357` | P | profiles 0 à 5 | J-109. La recherche filtre le vivier. Aucun chargement progressif ni geste de favori visible. |
| 03 Code & Chill OTP · `002723cfc6c5` | P | otp 4, 8,25 et 12,25 | Erreur puis coche après validation simulée. Le bandeau passe au bleu uni pendant l’erreur. La convergence n’est pas établie. |
| 04 Liquid Login · `35ea669fda52` | P | welcome 0 à 4,25 | Choix du rôle sur la connexion. Le bandeau photo et le pied légal de l’activation ne sont pas visibles ici. Aucun aller-retour inscription. |
| 05 Delete · `c48e7be84cca` | N | workspace 4,5 à 9,25 | Désactivation d’un espace de test. La suppression confirmée d’un brouillon CV reste hors champ. |
| 06 Dark Mode · `3466a38679cc` | P | review 6,25 et 7,5 | J-052. Notes 4/3/5 et commentaire conservés entre les thèmes. Transition et reprise du CV non mesurées. |
| 07 Live Tracking · `bc4a220f3790` | N | review 2,75 | Un dossier est déjà clôturé. Aucune frise évolutive entre candidature, entretien et décision. |
| 08 Design with Azhar Navigation · `387e29dd9964` | P | talent 0, welcome 3,5 | Cinq onglets Talent avec J’IA au centre. Le choix d’espace public ne prouve ni le rail tablette ni la pile du recruteur. |
| 09 Divan Raj · `aa9fd14895a3` | N | talent 0 à 7,75 | Accueil Talent vertical. Aucun ATS recruteur adaptatif, ni vue simultanée liste et détail sur tablette. |
| 10 FideleFlow · `7328d1df825c` | N | referral 2,75, activation 6,25 | Le lien de parrainage et la première connexion ne montrent aucun rappel d’échéance. |
| 11 Fidélia · `3911056cf37e` | P | welcome 7,25 | J-093. Champ de pass vide et action désactivée. Aucun pass actif ou invalidé n’est présenté dans cet extrait. |
| 12 Flutter Billing POS · `a25cdc77c9fb` | N | payment 6,75 | J-064. Paiement d’événement en attente, sans vérification de reçu d’abonnement ni lecture de QR. |
| 13 Ilias Miah · `41b30457bc4a` | P | recruiter 4, career 0 | Zéro vue distinct d’un compteur indisponible. Le score de carrière apparaît dans une autre séquence. Justification et évolution absentes. |
| 14 Kree8 Beauty Cream · `36ca79d273a4` | P | portrait 0,25 à 5 | Révélation à droite puis défilement. La silhouette est géométrique. Aucun contrôle de cadrage d’une photo réelle. |
| 15 Maxence · `8e9dcd638e92` | N | mobility 3,25, referral 4,5 | Le trajet et le lien de parrainage ne montrent ni un CV partagé ni un justificatif vérifié. |
| 16 MINT Digital Studio · `1d4c2298cc0f` | N | recruiter 4 à 6,75 | Édition d’une offre puis retour. La galerie et le portfolio ne sont pas exercés. |
| 17 Panthera · `4ff01ef2c802` | N | application 4, payment 8,5 | Consentement au PDF et lecture d’un paiement. Pas de message ciblé ni de consentement à sa réception. |
| 18 Revoila · `ca0198ef5211` | N | referral 0 à 6,25 | J-091. Le lien est consultable. Aucun dépôt KYC, aperçu avant publication ou verrouillage après confirmation. |
| 19 Sabir Doctor App · `524ee596c366` | P | profiles 2,75 à 7,75 | J-110. Détail du profil visible. Aucun créneau, agenda ou rendez-vous confirmé. |
| 20 Flutter Lover SkillU · `cf8e024fea48` | P | career 0 à 5,75 | Projet de formation suivi des objectifs et missions. Le passage par le Campus et la progression d’un cours restent à voir. |
| 21 Web Designer · `d2fc3569c1c2` | N | talent 4,25 à 7,75 | Recherche et résultats sommaires. Le portfolio éditorial avec photos n’est pas montré. |
| 22 Wueprey · `1b8afcb94ddd` | N | referral 0 et 6,25 | Un code de parrainage est visible. Aucun contrôle d’identité, de pass ou de sécurité après invitation. |
| 23 Zee Palm Booking App · `9c4bea52281b` | P | application 0 à 6,5 | J-073 et J-072. Passage d’une liste au détail textuel. La photo et le retour exact au filtre restent à contrôler. |
| 24 Zee Uber Eats · `00f9d5af46d5` | P | talent 4,25 à 7,75 | Recherche Douala et résultats visibles. Le suivi de la candidature n’apparaît pas. Le GPS suppose un trajet réel autorisé. |

## Portée de la preuve

Les trois archives correspondent aux empreintes fournies par GitHub. Les 14 fichiers MP4 concordent avec leurs manifestes. L’examen couvre les 56 images des deux planches et plusieurs extraits en pleine résolution. Les parcours utilisent des données de test sur émulateur. Il reste à rapprocher la version de diffusion des gestes filmés, à mesurer les transitions et à vérifier le grand texte, le mouvement réduit, la tablette et la restitution vocale sur les écrans concernés. Ces résultats ne s’ajoutent pas aux décomptes de tests Android.
