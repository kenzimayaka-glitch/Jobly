# 11/12/2026 — Vague B4.7 suivi natif des candidatures
- Point de départ 12031e00. CI 48678559684 privacy et émulateur SUCCESS (fixture réelle pont détail), APK encore en cours au relevé ; 48679419808 Web SUCCESS ; 48679495487 privacy/APK SUCCESS, émulateur en cours ; 48679302459 privacy/APK SUCCESS, émulateur en cours. Aucune qualification hébergée/visuelle déduite.
- c8e98b59, 2783a72c, b4259909, bf384e5e : NativeApplicationTimelineData/Contract/Screen Compose, route exacte /candidatures et propriétaire Talent, montage shell existant, réutilisation pont origin-scoped, nonce, fermeture reset/navigation/lifecycle et exclusivité des overlays ; lecture seule, aucun endpoint supplémentaire ni mutation métier.
- 96b40d79 : aperçu depuis une candidature sélectionnée dans vraie liste Web authentifiée, contrôle id présent, owner/session, génération, route exacte et timeout. Snapshot borné : id, titre, entreprise, statut, dates créées/envoyées/vues/entretien. Aucun CV, lettre, preuve URL, jeton ou cache persistant. Chronologie triée sur dates enregistrées uniquement ; entretien planifié séparé ; fallback Web complet. FR/EN seulement pour nouvel aperçu.
- 3bb0881e, d700c9d7 : analyse stricte dates UTC ISO millisecondes via SimpleDateFormat pour minSdk24, correction séparateur Kotlin et libellé OFFER aligné. 132b4b18, c735778e, 9e010a53 : tests Compose et contrats statiques (absence jalon, date invalide, proofUrl interdite, propriétaire, reset et fallback).
- CI [48679845554](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48679845554) Android IN_PROGRESS sur SHA intermédiaire et [48679893681](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48679893681) Web IN_PROGRESS ; campagne du dernier SHA 9e010a53 non apparue au relevé. Aucun vert anticipé.
- Reprise stricte : vérifier CI dernière révision ; B4.7 aperçu construit, qualification et parité des actions de suivi natives encore ouvertes. B4.5 shared elements authentiques et B4.6 édition/relecture/confirmation natives complètes non traités dans cette vague ; CV/documents et Career Journey 360 restent à migrer. B4.2 hosted/visuel/TalkBack ouvert. Prompt maître et parallaxe v1.5 inchangés ; pas de déploiement PROD, envoi réel, validation physique ou contre-auditeur indépendant.
---

# 11/12/2026 — Vague B4.6 revue native et B4.7 chronologie réelle
- CI 48678613151 Web SUCCESS (navigation et revue précédente compilées) ; 48678707494 privacy/APK SUCCESS, émulateur en cours. 48678559684 privacy SUCCESS, APK/émulateur en cours.
- cc8ce4c8 corrige expression régulière email de la revue. f6d560dc, 3c23dc58, c14625b0, 4db24372, 0b3989ff : aperçu Compose raccordé à la préparation Web authentifiée ; route /applications/review/[id] exacte, owner, rôle Talent, nonce, limite, fermeture sur lifecycle/reset/session. Snapshot uniquement titre/entreprise/statut/canal et trois indicateurs de disponibilité. Pas de texte CV/lettre, adresse destinataire, jeton, nouveau droit ni envoi natif. Revue complète et édition/confirmation restent Web ; aperçu FR/EN, langues restantes à compléter.
- e901cbb5 : GET candidatures expose submittedAt existant et compteur envoyées exclut brouillons/préparations/en cours non confirmés. Modification de contrat additive et correction de compteur sur branche uniquement, aucune migration ni déploiement. 72c5dfb7 : chronologie Web basée sur createdAt/submittedAt/viewedAt, entretien planifié distinct, statut réel et dates absentes non inventées, accès à la revue PREPARED/USER_REVIEW, nettoyage session et réponses obsolètes. Timeline Compose complète non construite.
- 0afe3af1 et e56b9534 : tests de refus payload document privé, id/owner/route et fallback revue ; assertions timeline et confidentialité. CI 48679302459 privacy SUCCESS, APK/émulateur en cours ; Web [48679419808](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48679419808) IN_PROGRESS ; Android [48679495487](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48679495487) QUEUED. Aucun vert anticipé.
- Reprise : qualifier SHA exact, corriger si nécessaire ; B4.5 shared elements authentiques toujours ouverts (navigation directe existante), B4.6 parité native édition/relecture et confirmation non close, B4.7 timeline native et parité actions à construire. B4.2 hébergé/visuel/TalkBack ouvert. Prompt maître et parallaxe v1.5 inchangés ; aucune PROD ni envoi réel, aucune preuve physique ni contre-auditeur indépendant.
---

# 11/12/2026 — Vague B4.4–B4.6 : correction, navigation et revue
- CI 48677119557 Android privacy/APK/émulateur SUCCESS 3/3, activation précédente qualifiée. 48677707048 APK et émulateur SUCCESS, privacy FAILURE 95/96 (assertion historique route catalogue exacte devenue incomplète). 48677699618 Web FAILURE TS1517, plage de caractères mal échappée.
- eefa8caf corrige le sanitizer TypeScript ; 7b960e4d renforce assertion route catalogue et route détail, identité offre et owner. 48678380203 et 48678559684 privacy SUCCESS, APK/émulateur en cours au relevé. 57113559 ajoute recette réelle WebMessageListener en fixture HTTPS détail : mauvais owner, mauvais id, nonce, retour Web et reset. Ne pas confondre cette recette avec hosted.
- 240fce39, 059c9520, 91ed0843 : intention de navigation explicite depuis catalogue natif, mémoire 15 s, usage unique, owner+route exacte, déclenchement après détail chargé et session, fallback Web conservé ; aucun partage de données privées supplémentaire. Animation shared elements réelle non construite ; pas de faux rendu qualifié.
- 9569134b : revue Web préexistante consolidée, lecture avec auth explicite et no-store, invalidation de session, contrôle état PREPARED/USER_REVIEW, destinataire/lettre/CV, verrou d'envoi concurrent, distinction succès confirmé vs HTTP 202 pendingProof. Aucune mutation API/PROD ni envoi réel. Revue Compose et timeline métier encore à construire.
- f50409d3 : assertions supplémentaires navigation one-shot et revue explicite. CI Web [48678613151](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48678613151) IN_PROGRESS ; précédente 48678463249 CANCELLED. CI nouvelle assertion pas encore apparue au relevé. Reprise : contrôler SHA exact, corriger, puis shared elements authentiques, revue native et timeline basée sur données serveur. B4.2 hosted/visuel/TalkBack non clos. Prompt maître et parallaxe v1.5 inchangés. Pas de preuve physique ni contre-auditeur indépendant.
---

# 11/12/2026 — B4.4 aperçu détail réellement raccordé
- Prompt maître relu (shared elements carte→détail, réduction motion, timeline réelle, parité et consentement). Pas de modification du prompt ni du parallaxe v1.5.
- 48677068763 et 48677119557 : privacy et APK SUCCESS, émulateurs encore en cours au relevé. 48676564089 ancien SHA : APK/émulateur FAILURE. Correction import Kotlin qualifiée sur compilation, activation encore à qualifier.
- Construction : 3289c85c parseur borné avec allowlist et réutilisation NativeJobsSnapshot ; 08d1ce05 route détail exacte + propriétaire ; f6aad960 montage Compose dans shell ; 48edcdbe pont existant joblyNativeJobs étendu au détail, contrôle URL/source/id/nonce, nettoyage lifecycle, expiration absolue du score, retour Web/catalogue ; f9d7222d aperçu explicite depuis vrai détail Web normalisé, sans jeton ni donnée candidate brute ; ebe18e79 invalidation de handshake en cours sur changement session/revocation et timeout ; d941832f tests snapshot, clé interdite, route/propriétaire/reset. Aucun nouvel endpoint ni envoi candidature. Aucune PROD modifiée.
- CI du pont Android [48677569147](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48677569147) IN_PROGRESS ; Web exact ebe18e79 [48677699618](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48677699618) PENDING ; Android tests d941832f [48677707048](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48677707048) QUEUED. Aucun vert anticipé.
- B4.4 aperçu raccordé mais non qualifié sur vrai pont E2E ; shared elements réels (carte→détail) non construits, revue candidature native et parité actions non closes. Maintenir le fallback complet. B4.2 hébergé/visuel/TalkBack encore ouvert ; reprendre CI exacte, corriger, puis transition partagée avec même identité d'offre et respect motion, revue explicite sans envoi avant validation. Pas de preuve physique/visuelle ni contre-auditeur indépendant sur cette passe.
---

# 11/12/2026 — Reprise CI B4.4 et activation
- CI 48676564020 compile SUCCESS (correction TS2345) ; 48676564089 privacy SUCCESS, APK/émulateur en cours au relevé. 48676422521 APK FAILURE : import CompositionLocalProvider absent dans NativeJobDetailScreen.kt ; correction poussée 9d8d4cdc.
- CI 48675552865 : APK/privacy SUCCESS, émulateur 37/38 ; NativeActivationFlowTest ne trouve pas le titre de confirmation e-mail après configuration. Attente bornée de 5 secondes ajoutée sans supprimer les assertions ni modifier la sécurité (e4c7c5b9). Hypothèse de synchronisation à vérifier, cause métier non exclue.
- Reprise suivante : vérifier CI des nouveaux SHA, diagnostiquer si activation encore rouge ; raccorder détail natif via adapter owner-bound et garde route/source/id/nonce, puis transition et revue candidature. B4.4 non clos ; B4.2 laboratoire vert, hébergé/visuel ouverts. Parallaxe v1.5 conservé, aucune production modifiée.
---

# 11/12/2026 — Relevé qualification fiche d’offre
- [CI 48675552865](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48675552865) : android-debug-build SUCCESS ; android-emulator-smoke IN_PROGRESS ; privacy-tests SUCCESS.
- [CI 48676422521](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48676422521) : privacy-tests SUCCESS ; android-debug-build IN_PROGRESS ; android-emulator-smoke IN_PROGRESS.
- [CI 48676422520](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48676422520) : compile FAILURE.
- [CI 48676564089](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48676564089) : android-emulator-smoke IN_PROGRESS ; privacy-tests IN_PROGRESS ; android-debug-build IN_PROGRESS.
- [CI 48676564020](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48676564020) : compile IN_PROGRESS.
- 48676422520 échec TypeScript TS2345 ligne 326 (education absent de JobDetailSections). Correction déjà poussée dans 8b5f9176 (formation historique + education API). Résultat de cette correction à vérifier sur nouvelle CI, pas de vert anticipé. B4.4 socle natif non raccordé, handoff score et fallback Web construits ; prochaines priorités pont détail, transition partagée et revue candidature. B4.2 laboratoire vert, hosted/visuel non clos, aucune production modifiée.
---

# 11/12/2026 — Contre-audit B4.4 avant qualification
- Correction préventive du contrat section : formation est la clé historique de JobDetailSections ; éducation canonique reprend education/formation sans régression. Échéance du score affiché alignée sur l'expiration absolue du handoff mémoire, test Compose ciblé par tag unique. SHA précédent 594b809d, nouvelles campagnes nécessaires. Aucun changement API/PROD.
---

# 11/12/2026 — B4.4 : fiche offre, score et entreprise
- 48674774336 3/3 SUCCESS ; 48675552619 Web SUCCESS ; 48675552865 privacy SUCCESS, APK/émulateur en cours au relevé. Ne pas confondre preuves des SHA.
- Audit : détail public ne renvoie pas le score personnalisé ; ancien zéro par défaut trompeur. Handoff mémoire 120s depuis catalogue authentifié, propriétaire + source/id, aucun stockage ni valeur personnelle de critère, score absent si aucun critère évalué ou lien direct sans contexte. Pas de second moteur. Révocation et changement de session nettoient l’affichage. Récupération détail abortable lors de navigation. Sections historiques/récruteur rétablies via detailSections ; contrat/modality fallback ; description entreprise uniquement si fournie. Expiration archive plateforme incluse dans garde candidature. Aucun nouveau backend ou envoi.
- NativeJobDetailScreen : socle Compose en lecture, titres, faits, score et confiance, critères, entreprise, sections paragraphes/puces/étapes, délai, avertissement gratuité, retour complet. Six langues pour libellés UI, contenu métier source intact. Non raccordé au vrai détail, shared transition et qualification réelle ouvertes. Reprise : CI, adapter owner-bound détail, actions explicites et parité, préparation/revue candidature. B4.2 hébergé/visuel/TalkBack toujours ouvert. Parallaxe v1.5 inchangé ; aucune modification production.
---

# 11/12/2026 — Relevé CI actions catalogue et panier
- [CI 48674774336](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48674774336) : privacy-tests SUCCESS ; android-debug-build SUCCESS ; android-emulator-smoke IN_PROGRESS.
- [CI 48674774407](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48674774407) : compile SUCCESS.
- [CI 48675552865](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48675552865) : android-debug-build IN_PROGRESS ; android-emulator-smoke IN_PROGRESS ; privacy-tests SUCCESS.
- [CI 48675552619](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48675552619) : compile IN_PROGRESS.
- SHA fc8c8849 : actions natives favoris/panier codées, pas encore qualifiées intégralement. Ancien panier/historique sans propriétaire conservé en stockage, non réattribué ; vérifier politique de reprise explicite avant éventuelle migration. Les actions préparation/validation restent dans le parcours Web, aucun envoi natif direct. B4.2 laboratoire vert, preuve hébergée et physique non acquises. Reprise : vérifier CI exacte, tester les actions sur pont réel et ouvrir détail offre. Aucun changement production.
---

# 11/12/2026 — B4.3 : actions catalogue et panier partagé
- 48673823700 privacy/APK/émulateur SUCCESS ; 48674774407 compilation Web SUCCESS, 48674774336 privacy SUCCESS, APK/émulateur en cours au relevé. B4.2 laboratoire 32/32 préservé.
- Favoris : action explicite ajouter/retirer idempotente via hook existant ; état et propriétaire contrôlés. Panier : même moteur Web, stockage limité au compte, historique également, anciennes clés sans propriétaire laissées intactes mais non importées automatiquement. Contrôle statut candidature et disponibilité avant ajout, retrait possible ; aucun envoi. Snapshot natif étendu : état panier, compteur, filtre, statuts préparé/envoyé, boutons, retour au panier Web pour préparation et revue. Vérifications nonce/session/source+id et allowlist maintenues. Pas de nouveau droit ou API. Pas de transfert lettre/CV/token. Nouvelle CI requise.
- Restent test exact du pont et actions, fiche détail native, revue/préparation/validation groupée complète, filtres marché et recherche deep link, visuel/TalkBack, environnement hébergé privé non attesté. Aucun changement PROD ni parallaxe v1.5.
---

# 11/12/2026 — Relevé de reprise catalogue natif
- [CI 48673823700](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48673823700) : android-emulator-smoke IN_PROGRESS ; privacy-tests SUCCESS ; android-debug-build SUCCESS.
- [CI 48674585236](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48674585236) : compile CANCELLED.
- [CI 48674774336](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48674774336) : privacy-tests SUCCESS ; android-debug-build IN_PROGRESS ; android-emulator-smoke IN_PROGRESS.
- [CI 48674774407](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48674774407) : compile IN_PROGRESS.
- SHA 663b0358 : correction de l'unique échec statique du SHA dd6a67a6 (92/93 réussis), ajout recette réelle locale /jobs. Ne pas attribuer les preuves du SHA précédent au dernier. B4.2 laboratoire 32/32, hébergé/visuel/TalkBack non clos. B4.3 aperçu raccordé, pas encore parité complète ni bascule automatique. Reprise par CI exacte et intégration contrôlée des actions métier (favoris, filtres, pagination, panier et review), préserver l'autorisation et confirmation existantes. Aucun déploiement PROD.
---

# 11/12/2026 — Contrôle contradictoire B4.3
- SHA dd6a67a6 : CI 48674585111 privacy FAILURE ; ancien contrat statique attendait nettoyage Talent seul alors que Jobs est maintenant aussi nettoyé. Assertion renforcée sur les deux effacements, aucune relaxation. APK/émulateur et Web encore en cours au relevé.
- Réutilisation de la fixture HTTPS instrumentée B4.2 pour /jobs, scénario propriétaire incorrect, handshake, pagination, mise à jour et reset ; aucune donnée réelle ni réseau. Correction du retour d’état en cas de demande de pagination devenue obsolète. Qualification exacte de cette nouvelle passe obligatoire. B4.2 laboratoire vert, hébergé et physique restent ouverts.
---

# 11/12/2026 — B4.2 laboratoire vert ; B4.3 catalogue raccordé en aperçu
- 48673083466 : privacy/APK/émulateur SUCCESS 3/3, 32/32 ; correction fixture Talent validée. 48673823541 compilation Web B4.3 SUCCESS ; 48673823700 privacy SUCCESS, APK/émulateur en cours au relevé. B4.2 hébergé/visuel/TalkBack encore ouvert, aucun changement PROD ni secrets.
- B4.3 : bridge joblyNativeJobs dédié, origine/main frame/route exacte /jobs, owner handshake et nonce, snapshot strict jusqu’à 400 offres dédupliquées par source+id, données issues du feed authentifié existant, pas de jeton, URL externe ni persistance. Web vérifie session avant chaque émission/action, invalide changement de compte et requêtes obsolètes, favoris limités au propriétaire. Pagination réelle via loadMore existant, navigation fiche allowlist, retour complet visible, état partiel explicite à la limite. Nettoyage lifecycle/reset. Pas de nouvelle mutation métier. Mode aperçu uniquement, liens query et marché, panier/candidatures/partage et favoris hors liste restent Web.
- Tests parser et contrats ajoutés, filtres en ligne scrollable et test lazy list ajusté. Nouvelle CI exacte requise. Parallaxe v1.5 conservé. Reprise : vérifier CI, qualifier pont Emplois en laboratoire, compléter parité fonctionnelle via contrats Web existants, traiter environnement privé E2E sans exposer credentials.
---

# 11/12/2026 — Point de reprise après lancement B4.3
- [CI 48673083466](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48673083466) : android-debug-build SUCCESS ; android-emulator-smoke IN_PROGRESS ; privacy-tests SUCCESS.
- [CI 48673083665](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48673083665) : compile SUCCESS.
- [CI 48673823700](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48673823700) : android-emulator-smoke IN_PROGRESS ; privacy-tests SUCCESS ; android-debug-build IN_PROGRESS.
- [CI 48673823541](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48673823541) : compile IN_PROGRESS.
- SHA e254ce12 : construction catalogue Emplois et corrections Web ; ne pas assimiler succès du SHA 8bb485ea à qualification de ce nouveau SHA. B4.2 reste ouvert tant que preuve Android exacte et qualification hébergée/visuelle manquent ; prochain lot B4.3 effectivement entamé, adapter de données réel et parité des actions à construire. Aucun secret ou mutation PROD ; parallaxe v1.5 maintenu.
---

# 11/12/2026 — B4.2 preuve Web isolée et ouverture B4.3 Emplois
- 48673083665 SUCCESS au SHA 8bb485ea : typecheck, build Next et garde E2E sans credentials ; preuve laboratoire uniquement. 48673083466 privacy SUCCESS, APK/émulateur en cours au relevé. Ne pas fermer B4.2 sans résultat exact du pont, preview E2E et preuve visuelle. Variables publiques E2E configurées ; serveur/DB non attestés. Dépôt public maintenu sur décision utilisateur ; aucun nouveau secret ni changement PROD.
- Prompt maître B4 : poursuivre lot indépendant malgré verrou externe ; ordre choisi /jobs avant /jobs/[id] et candidatures. Audit JoblyOfferFeed : réutiliser GET /api/jobs et /api/applications, pagination scope/countries, favoris, compatibilité, panier, ingestion manuelle, préparation/validation en lot, partage CV, liens externes et J’IA. Aucune mutation nouvelle ni automatisation candidature.
- B4.3 : NativeJobsScreen/Contract/Copy et instrumentation créés (liste virtualisée, recherche, sept filtres, 6 langues, RTL, clé source+id, offre expirée explicite, score/total nullable, pagination et retour à expérience complète). Scaffold non raccordé au feed réel ; ne pas prétendre migration. Web existant : zéro distinct d'indisponible, recherche 200 caractères alignée dashboard, taille tactile et largeur compacte, garde erreur requête obsolète. Nouvelle CI Android/Web obligatoire. Reprise : résultats B4.2, adapter owner-bound du catalogue et états réels, parité des actions et qualification.
---

# 11/12/2026 — B4.2 : reprise sans changement de visibilité
- Décision utilisateur : poursuivre malgré dépôt public ; aucun secret ajouté au dépôt, aucun workflow à credentials sensibles, aucune mutation IAM/production.
- Reconnexion Vercel : création et relecture de deux variables publiques E2E limitées à Preview/branche immersive réussies. Mapping serveur privé et connexions DB non attestés : déploiement hébergé et fixtures réelles restent bloqués.
- Campagnes 48669138424 et 48669989823 : privacy/APK SUCCESS, émulateur 31/32 (même timeout 15s au chargement du document synthétique). Correction candidate : interception HTTP uniquement dans androidTest, vraie navigation HTTPS vers fixture sans réseau, callbacks de lifecycle originaux délégués, contrôle explicite URL/progress/title et ponts présents, aucun contournement de garde en application. Recette maintient vérifications owner/nonce/navigation/reset. Verdict de correction attendu de la nouvelle CI, pas de clôture fictive.
- Nouvelle CI Web isolée sur branche immersive : typecheck et build avec placeholders locaux, aucun secret ni déploiement. Qualification hébergée exacte/visuelle physique distinctes. Parallaxe v1.5 maintenu.
---

# 11/12/2026 — Relevé final du verrou d'infrastructure Vercel
- Tentative réelle de création de NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY limitées à Preview et branche immersive, sans upsert : HTTP 400 BAD_REQUEST « Project jobly-c0.6.5.1 does not have a connected Git repository ». Relecture des métadonnées : aucune variable scoped immersive créée. Aucune valeur privée récupérée, aucune modification globale, aucune promotion.
- Action opérateur : [Git Settings](https://vercel.com/portfolio-5555/jobly-c0.6.5.1/settings/git) reconnecter exclusivement kenzimayaka-glitch/Jobly si autorisé, conserver le dépôt privé et désactivation auto-déploiement, puis [Environment Variables](https://vercel.com/portfolio-5555/jobly-c0.6.5.1/settings/environment-variables) mapping E2E. Ne pas activer accès générique ou réutiliser secrets PROD. Les outils accessibles ne proposent pas de reconnexion Git.
- 48669138424 : privacy/APK SUCCESS, émulateur en cours. 48669989823 (782dde22) privacy SUCCESS, APK et émulateur en cours au relevé. Préflight ajouté, contrôle de format et références ne vaut pas preuve d'isolation des clés opaques. Preview exacte non créée ; B4.2 demeure ouvert. Aucun déploiement production.
---

# 11/12/2026 — B4.2 : résolution préparatoire du verrou Vercel
- 48668337542 entièrement SUCCESS (privacy/APK/émulateur 3/3), 48669138424 privacy SUCCESS et APK/émulateur en cours au relevé.
- Audit Vercel : variables E2E Supabase et DB réservées à e2e/recette ; variables génériques partagées Production/Preview ; aucun environnement personnalisé. Branche e2e/recette 371d547a divergente de 532bd41b (532 ahead/964 behind). Git auto-déploiement désactivé par vercel.json. Pas de force-push ni de changement production.
- Préflight bloquant spécifique à la branche immersive ajouté avant build Vercel : environnement Preview, SHA, attestation isolation, URL E2E, format/ref JWT, connexions DB/DIRECT E2E ; test régression sans vrais secrets. Clés opaques requièrent revue mapping. Manuel docs/design/IMMERSIVE-HOSTED-GATE.md. Pas de déploiement déclenché tant que le mapping privé n'est pas confirmé. Aucun accès aux valeurs secrètes, aucune fixture. B4.2 reste ouvert pour preview exacte et qualification hébergée/visuelle.
---

# 11/12/2026 — Relevé CI de qualification B4.2
- [Campagne 48667648682](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48667648682) : privacy-tests SUCCESS ; android-debug-build SUCCESS ; android-emulator-smoke SUCCESS.
- [Campagne 48668337542](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48668337542) : privacy-tests SUCCESS ; android-debug-build SUCCESS ; android-emulator-smoke IN_PROGRESS.
- [Campagne 48669138424](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48669138424) : privacy-tests SUCCESS ; android-emulator-smoke IN_PROGRESS ; android-debug-build IN_PROGRESS.
- SHA e26cd44 : recette synthétique Android ajoutée, verdict à distinguer de la qualification hébergée. Verrou Vercel exact SHA et environnement E2E isolé inchangé. B4.2 non clôturé, reprise au contrôle CI puis préparation preview exacte. Parallaxe v1.5 maintenu, aucune promotion production.
---

# 11/12/2026 — B4.2 : qualification du pont réel en laboratoire et verrou hébergé
- 48667648682 privacy/APK SUCCESS, émulateur en cours ; 48668337542 privacy SUCCESS, APK/émulateur en cours au relevé.
- Vercel vérifié via compte du projet : la preview APK configurée jobly-c0651-b653hvn5s-portfolio-5555.vercel.app est READY mais dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR déployée au SHA da669d217976212008d7de7aaa6b9f449b2cd0f2 (e2e/recette), pas la branche immersive. Liste filtrée branche work/jobly-native-immersive-360-20261210 vide dans prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ. Ne pas assimiler anciennes 174 recettes ou APK signé à preuve hébergée exacte. Provenance APK ajoute hosted_exact_sha=NOT_VERIFIED.
- Recette Android instrumentée sur origine synthétique jobly.test : vrai WebMessageListener, concordance propriétaire, nonce, ack, UI Compose, navigation callback J’IA et reset. Test PNG alpha/opaque RGB, refus dimensions hors borne et format invalide. Correction du nettoyage overlay sur échec sync Alpha. Pas de test utilisateur serveur réel ni de validation physique revendiqués. CI de cette passe obligatoire.
- Point de reprise : obtenir preview E2E isolée au SHA exact, vérifier mapping environnement E2E avant fixtures authentifiées, puis recette hébergée/visuelle/TalkBack. Ne pas toucher à PROD ou aux secrets. Parallaxe v1.5 et aperçu réversible préservés.
---

# 10/12/2026 — Relevé CI B4.2 après passe multilingue
- [Campagne 48667648682](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48667648682) : privacy-tests SUCCESS ; android-debug-build SUCCESS ; android-emulator-smoke IN_PROGRESS.
- [Campagne 48668337542](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48668337542) : privacy-tests SUCCESS ; android-debug-build IN_PROGRESS ; android-emulator-smoke IN_PROGRESS.
- SHA de construction 929a5dca ; ne pas confondre résultats des SHA précédents et celui-ci. Reprendre par qualification exacte de la nouvelle UI, essai hébergé du pont authentifié et portrait différé, contrôle TalkBack et visuel réel, puis décider bascule. Le prompt v1.5 avec parallaxe prévaut. Aucune promotion production.
---

# 10/12/2026 — B4.2 : passe de parité multilingue, responsive et accessibilité
- Reprise SHA 610b64d6 ; 48667648682 privacy SUCCESS, APK/émulateur en cours au relevé. v1.5 parallaxe maintenu.
- NativeTalentCopy : six langues FR/EN/AR/PT/ES/SW, traductions des chaînes d’accueil, navigation, compte et descriptions ; langue bridge conservée, RTL arabe sauf composition physique droite. Noms de marque inchangés. Contenu métier serveur non traduit artificiellement. Revue linguistique humaine et TalkBack restent ouverts.
- Layout compact sous 380dp ou fontScale>=1,5 : texte et portrait superposés verticalement, portrait aligné physiquement à droite, recherche empilée, KPI sans colonnes comprimées ; navigation persistante 4 onglets/rail >=720dp. Description du hero restaurée. Contrôle du src réel et double acquittement du portrait. Recettes statiques et instrumentation 320dp/200% arabe ajoutées ; preuve appareil et hébergée non exécutées ici. Le mode aperçu reste explicite, pas de bascule définitive sans preuves. Aucun déploiement PROD/API/DB/IAM.
---

# 10/12/2026 — Relevé de qualification v1.5 et reprise B4.2
- Campagne [48666652481](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48666652481), SHA 88d92bcc : privacy-tests SUCCESS, android-debug-build SUCCESS, android-emulator-smoke SUCCESS. 3/3 jobs. Cette preuve clôt la réserve instrumentation du SHA précédent, pas la validation visuelle physique ni celle du nouveau SHA.
- [b5e2588](https://github.com/kenzimayaka-glitch/Jobly/commit/b5e2588f8eafbae87a77cf6a8cc45e0214d06f7e) : [48667648682](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48667648682), privacy et APK en cours, instrumentation en file au relevé. Corrections de robustesse portrait différé, navigation et ADMIN, formulaire/IME ajoutées. Aucun nouveau verdict prématuré.
- Reprise : vérifier CI exacte, qualifier le parcours natif hébergé et l'i18n/accessibilité/visuel, parité intégrale avant bascule automatique, puis ouvrir prochaine page. L'aperçu explicite reste actif, aucune promotion production.
---

# 10/12/2026 — B4.2 : portrait différé, parité navigation et correction inscription
- CI 48666652481 : APK et privacy SUCCESS ; émulateur en cours au relevé. v1.5 parallaxe conservé, aucune modification photo source.
- Portrait : acquittement natif ready, observation DOM/load pendant 60s max, original puis upgrade unique vers masque alpha sans réouverture ; jamais de downgrade, arrêt après cutout, fermeture, révocation, navigation ou lifecycle, contrôle session/nonce et génération pour les ouvertures retardées. Aucun URL privée ni token dans le canal, aucun cache persistant.
- Parité : destinations Bons plans/Abonnement/Hors connexion ajoutées au drawer natif ; accès ADMIN uniquement sur capacité réelle /api/me puis POST /api/admin/context par le helper partagé Web/native, contrôle propriétaire. Aucun accès direct par route ni changement IAM. Aperçu réversible maintenu.
- Inscription : échec callback null de la campagne 48665178770 (27/28). Hypothèse de visibilité/IME : hero et formulaire dans le même scroll pour petits écrans, action Done de l’email libère focus, recette vérifie bouton visible et activé puis vrai clic et callback exact. Correction candidate, preuve émulateur requise ; aucune relaxation KYC/OTP ou validation des données.
- Restent qualification exacte hébergée, émulateur, visuel appareil, i18n/accessibilité et parité complète avant remplacement automatique. Aucun déploiement PROD/API/DB.
---

# 10/12/2026 — B4.2 : validation utilisateur parallaxe et portrait natif (v1.5)
- Décision utilisateur : rétablir le parallaxe tel que démontré, annule v1.4 sans parallaxe. Prompt maître v1.5 : plans 0,12/0,27/0,46/0,50, base plafonnée 32dp/px, réversible au défilement, texte/actions stables, aucune déformation ni retouche, arrêt repos/hors écran, réduction motion/data. Photo à droite et révélation 950 ms conservées.
- Web/PWA : RAF uniquement sur événement, IntersectionObserver, nettoyage, CSS translate indépendant de la révélation. Android Compose : offsets bornés, contours par duplication alpha teintée derrière le portrait intact, révélation 950ms, respect motion système et préférence Web data/motion. PNG d'affichage issu du portrait local déjà rendu (512px max, 840000 caractères base64), même session et nonce, format/dimensions vérifiés, pas de fichier, URL signée ou jeton ; si non disponible à l'ouverture, retour Web puis réouverture après chargement. Pas de second modèle ni téléchargement externe de photo. Aperçu reste explicite, parité visuelle/retard de chargement et administration à qualifier.
- Retour CI avant passe : 48665178770 privacy/APK SUCCESS, instrumentation 27/28, échec réel NativeSignupDetailsFlowTest.detailsPreservePrefillAndSubmitOnlyValidInput (callback null). 48664497867 privacy/APK SUCCESS, émulateur échec résolution dépendances. Ne pas déclarer global vert. Nouvelle CI requise. Aucun déploiement PROD/API/DB/IAM.
---

# 10/12/2026 — Relevé CI du raccordement Talent
- [efdaf217](https://github.com/kenzimayaka-glitch/Jobly/commit/efdaf217ae4f12d0b5d8d8046f4a3d1ab1915e71) : [48665178770](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48665178770), privacy SUCCESS, APK et émulateur en cours. Les deux campagnes antérieures 48664279137 et 48664497867 ont privacy et APK SUCCESS, émulateurs en cours. Ne pas extrapoler ces résultats au nouveau SHA.
- Point de reprise : portrait mémoire uniquement, masque alpha et contours, révélation unique 950 ms sans parallaxe, parité des actions ADMIN/compte et tests E2E avant bascule automatique. L'aperçu natif explicite reste réversible ; pas de qualification visuelle ni de production déclarée.
---

# 10/12/2026 — B4.2 : raccordement authentifié de l’aperçu Talent Compose
- Relevé avant reprise : 48664279137 privacy/APK SUCCESS, émulateur en cours ; 48664497867 privacy SUCCESS, APK/émulateur en cours. Pas de qualification intégrale.
- NativeTalentPreview déclenché explicitement depuis dashboard Android : profil authentifié déjà chargé, relecture session, concordance avec propriétaire de la navigation Alpha, route exacte /dashboard et origine principale, nonce dédié, message 8192 caractères max et parseur strict. Snapshot minimal (prénom, trois KPI, trois offres max, bonus), aucune transmission token/photo/URL signée, pas de stockage. Zéro distinct d’indisponible. Compose affiche les données via AlphaNativeShell ; actions/recherche q et bonus renvoyés au routeur Web existant avec allowlist et relecture session ; navigation, déconnexion, révocation et arrêt effacent l’overlay. Retour Web explicite ; pas de remplacement automatique. Logo officiel utilisé.
- Recettes statique et instrumentation ajoutées. Statut : raccordement partiel codé, CI exacte/hosted non qualifiées. Restent portrait alpha-only/contours/950ms sans parallaxe, parité ADMIN et navigation complète, i18n, contraintes appareil. Aucun déploiement PROD, DB/API/IAM inchangés.
---

# 10/12/2026 — Relevé CI après construction du socle Compose
- [8e2b010c](https://github.com/kenzimayaka-glitch/Jobly/commit/8e2b010c751d29fb8f8085dbc96524b43789321b) : [48664279137](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48664279137), privacy SUCCESS ; APK et émulateur en cours au relevé. Correction de la recette de parité confirmée sur ce SHA seulement.
- [2c0f3528](https://github.com/kenzimayaka-glitch/Jobly/commit/2c0f352879450fa3519ec0775037da9967f9bee2) : [48664497867](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48664497867), privacy, APK et émulateur en cours. Socle Compose créé, non raccordé, non qualifié ; reprendre à l'adaptateur authentifié, conserver les contrôles d'origine, nonce, session, route et repli Web. Prompt v1.4 sans parallaxe inchangé.
---

# 10/12/2026 — B4.2 : socle de présentation Compose Talent
- Nouvelle NativeTalentHomeScreen, NativeTalentHomeData et NativeTalentHomeContract : composition droit fixe même RTL, plans de profondeur statiques, bitmap mémoire fourni par futur adaptateur, menu trois points, recherche, J’IA, KPI nullable, recommandations et liens métier. Pas de parallaxe, pas d'accès réseau, stockage, autorisation ou données simulées dans le composant. Recettes Android sur actions explicites, zéro/indisponible et destinations bornées, recette statique ajoutée. 
- Statut strict : socle codé non raccordé. Reste : adaptateur session propriétaire + pont exact /dashboard, actions natives et requête q, parité menu conditionnel, détourage alpha seul + contours et séquence 950ms, i18n exhaustive, contrôles 200%/RTL/TalkBack, CI APK/instrumentation et E2E hébergé. Le registre reste WEB_FALLBACK_NOT_MIGRATED tant que le raccordement réel n'est pas démontré. Aucun déploiement PROD ni modification API/DB/IAM.
---

# 10/12/2026 — B4.2 : retour CI et correction de la recette de parité
- Reprise exacte 11a626c8 ; campagnes Android [48663550119](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48663550119) et [48663736977](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48663736977). Au relevé : première APK SUCCESS, privacy FAILURE, émulateur en cours ; seconde privacy FAILURE 79/80, APK et émulateur en cours. Aucun verdict global vert.
- Cause observée dans [job 149571216417](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48663736977/job/149571216417) : recette Alpha candidate cherche /ai/companion dans AlphaCandidateOverview alors que le lien réel est dans TalentHero partagé, activé par prop alpha. Recette corrigée pour vérifier le raccordement et le lien effectif ; les autres destinations, restrictions et métriques restent contrôlées. Nouvelle CI obligatoire.
- Prompt v1.4 impératif, pas de parallaxe du portrait. Portage Compose /dashboard toujours à construire/raccorder ; aucun changement production, API/DB/IAM.
---

# 10/12/2026 — B4.2 : préparation de la parité fonctionnelle du dashboard Talent
- Relecture app/dashboard/page.tsx, AlphaCandidateOverview, PageHeader, AlphaNativeNavigation et ScoreRing : constat d'un Promise.all de requêtes réseau interdépendantes et de valeurs de repli métier trompeuses (0 quand indisponible, localisation Yaoundé et télétravail partiel supposés, compatibilité remplacée par complétude de profil). Corrigé à la source avant portage Compose : lectures authentifiées isolées, no-store, états indisponibles distincts des zéros, lieu et modalité non précisés, pas de score de compatibilité substitué. Bonus de bienvenue et destinations existantes conservés.
- Registre /dashboard enrichi et recette statique ajoutée. Pas de modification API/DB/IAM. Le composant natif /dashboard n'est pas encore raccordé : conserver Web de repli, prochaine étape représentation Compose des données authentifiées et des actions existantes, sans cache privé partagé ni nouveau backend. CI exacte et E2E visuel/appareil restent requis.
---

# 10/12/2026 — B4.1 : arbitrage propriétaire v1.4, profondeur fixe sans parallaxe
- Décision impérative : retirer le parallaxe du portrait Talent et de ses plans associés au scroll, en descente comme en remontée. Cette décision remplace la passe bdab9834 ; l'historique ci-dessous est conservé à titre de traçabilité, non comme instruction active. Garder portrait à droite, alpha uniquement, silhouette originale, contours bleu/jaune, halo, ombres, plans translucides, révélation unique 950 ms, menu trois points et actions existantes.
- Suppression du listener scroll/resize, observer, RAF et variables dynamiques du composant TalentHero partagé ; retrait des translations et rotations scroll-driven CSS. Profondeur optique fixe ; garde réduction mouvement et données conservée. Test contractuel inversé pour interdire toute réintroduction. Pas de modification d'API, DB, IAM, permissions ni production.
- Statut : correction codée ; CI exacte, comparaison visuelle et test appareil à obtenir. /dashboard reste hybride ; prochain chantier B4.2 : portage Compose après cartographie/parité des actions existantes, sans effacer le Web de repli. Autres lots B2.8, B3, B5–B9 et A04 restent au dernier état documenté, sans reprise inutile.
---

# 10/12/2026 — B4.1 complément : relief permanent et parallaxe du portrait Talent
- Reprise 227a1223 : halo, plans verre, contour et entrée 950 ms déjà codés ; parallaxe dynamique absent, corrigé par cette révision. Scroll bidirectionnel via événement passif et requestAnimationFrame ponctuel, valeur normalisée [-1,1], plans halo -5px, verre -8/-12px, portrait +5px, orbite +9px, perspective 850px et rotation verre ±1,2° ; aucune déformation du portrait ni animation continue au repos. CSS séparé des keyframes d'entrée. Désactivation hors viewport, page masquée, reduced-motion/data saver et fallback statique. Nettoyage observateur, listeners, frame et variables.
- Prompt v1.3 complété explicitement : relief permanent, parallaxe en descente/remontée, conservation du visage et du placement à droite. Test statique ajouté ; pas encore de preuve du rendu réel, de fluidité low-end ni CI sur cette révision. Web/PWA et Android hybride via composant partagé, portage Compose /dashboard restant. Aucun déploiement PROD ni changement API/DB/IAM. 
---

# 10/12/2026 — B4.1 complément confidentialité et accessibilité
- [6c3756e8](https://github.com/kenzimayaka-glitch/Jobly/commit/6c3756e8cbbbcbbd731266fb4952bac5487fd7a5) publié, [Android 48656112053](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48656112053) queued au relevé, Web non retourné. API /profile relue : id interne et URL signées propriétaire confirmés par source, pas par essai réel.
- Complément : purge des données affichées au changement de session/déconnexion et refus de résultats asynchrones tardifs, portrait physiquement à droite même RTL, animation non déclenchée si réduction motion, focus visible. Test statique ajouté. Le mode clair conserve le hero signature nuit sur le reste de l'interface claire ; adaptation et contraste à qualifier sur appareil. Nouvelle CI requise.
- Maquette approuvée archivée textuellement dans prompt v1.3 ; pas de binaire ajouté ni preuve de rendu hébergé. Détourage local et fidélité des bords non certifiés visuellement ; pas de changement PROD/API/DB.
---

# 10/12/2026 — B4.1 : JOBLY Immersive Identity 360° approuvé, prompt v1.3
- Mandat propriétaire : validation explicite de la maquette grand portrait droit, fond supprimé, visage/corps intacts, contours fins bleu/jaune, verre/profondeur, séquence unique 950ms, trois points à la place du petit avatar. Maquette illustrative (non capture réelle) ; image binaire non ajoutée au dépôt, spécification écrite figée dans prompt v1.3. Ne pas reprendre logo/chiffres/tabs fictifs de maquette.
- 104e5946 Android [48652977413](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48652977413) SUCCESS ; Web [48652977430](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48652977430) FAILURE TS2339 BottomNav labelKey sur union. Correction annotation NavItem[] sans modifier droits/destinations.
- TalentHero partagé Alpha/legacy : portrait droit, halo, verre, contour alpha et ombre, séquence CSS 950ms, repli original, aucune retouche par IA : modèle fournit masque alpha, RGB opaque issus du source. Réutilise dérivé signé existant uniquement si taille compatible ; sinon modèle local dynamique. Pas de POST photo automatique, pas de persistance nouveau dérivé, URL objet mémoire et cleanup signout. Aucun changement backend. Vérifier chargement modèle, qualité du masque cheveux, fidélité pixels, performance, accès propriétaire et signout réel avant certification. 
- PageHeader : uniquement /dashboard Talent, petit avatar et cloche remplacés par trois points avec compte, profil, paramètres, notifications/support et actions existantes ; ADMIN conditionnel préservé, autres pages intactes. Recherche et J’IA existantes conservées, KPIs/routes réels. Alpha/legacy partagent le composant ; Android encore WebView sur /dashboard. Visuel exact, contraste, 200%, mode clair/sombre, parité Compose, E2E hébergé et appareil restent ouverts. Registre 32/117 cartographies initiales ; 4 intégrales codées, 4 partielles, 109 non migrées. 
- B2.8 caméra HD/Google et E2E photo restent ouverts ; A04 13/96 photos, 0 look Ultra qualifié. Aucun déploiement PROD/API/DB/IAM/secrets modifié. 
---

# 10/12/2026 — Checkpoint B3.2 vert CI et durcissement B2.8
- Code 36261228 : [48651617777](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48651617777) 3/3 SUCCESS (privacy, APK, instrumentation). Sélecteur natif partiel qualifié techniquement ; E2E hébergé, header et i18n encore ouverts.
- [e30c5bc5](https://github.com/kenzimayaka-glitch/Jobly/commit/e30c5bc5580140a0709bbebf118ee3f2ce127e3a) : sélection et recadrage natifs photo facultative, CI non visible au dernier relevé. Complément : validation base64 linéaire et taille divisible par 4, dialogue recadrage défilable ; registre / enrichi. Nouvelle CI exacte nécessaire.
- Propositions apparition du grand portrait Talent soumises à choix utilisateur ; aucun style imposé ni animation nouvelle déployée. Priorités indépendantes restantes : caméra HD, Google, E2E reprise photo/OTP, migration B4–B7, A04 Ultra, B8/B9. Aucun changement PROD ni API/DB/IAM.
---

# 10/12/2026 — B2.8 photo native + propositions accueil Talent
- Reprise 89952a8c (docs), code 36261228 : [Android 48651617777](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48651617777) APK/privacy SUCCESS, instrumentation en cours au relevé. B3.2 non déclaré fermé.
- B2.8 : sélection système Android GetContent (URI content, sans permission stockage large), décodage borné 48MP/1536px, orientation EXIF (ImageDecoder >=28, fallback API24), recadrage carré avec zoom et positions, confirmation/annulation/retrait, JPEG <=512 KiB, mémoire uniquement, métadonnées retirées par réencodage. Photo facultative attachée à la finalisation V2 après OTP, bridge même nonce/origine/étape, base64 borné, vérification JPEG côté Web puis endpoint privé existant. Serveur normalise et impose consentement publication distinct. Aucun changement API/DB/IAM. Tests crop/JPEG et statique ajoutés. Caméra haute définition, Google, sélection réelle sur appareil, reprise après échec partiel et qualification CI/E2E restent ouverts. 
- Accueil Talent : composant existant TalentHero, grand portrait distinct PageHeader, photo privée et hero signé. Quatre concepts proposés (révélation, orbite, prisme, émergence) ; recommandation révélation+orbite 850ms une fois, respect reduced-motion, sans altération du portrait ni écriture serveur déclenchée par animation. Aucun effet choisi imposé au code ; décision utilisateur attendue. Revue source relève régénération hero existante au onError et animation bounce continue : à auditer avant intégration de la signature. 
- Registre 31/117 contrats initiaux, 4 routes intégrales codées, 4 partielles, 109 restantes. A04 13/96 photos classifiées, 0 look Ultra qualifié. Prompt v1.2 intact, aucun déploiement PROD.
---

# 10/12/2026 — Audit transversal B4/B5/B6 et checkpoint B3.2
- [36261228](https://github.com/kenzimayaka-glitch/Jobly/commit/362612286a5abc8a53238064793d7a48781e67ef) publié : sélecteur Compose partiel. [48651617777](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48651617777) en cours au relevé. Correction de la catégorie documentaire /ecosystem (PARTIAL_NATIVE_ECOSYSTEM_SELECTOR_PENDING_INTEGRATION, pas login).
- 8 nouvelles cartographies initiales à partir de sources : Offres/JoblyOfferFeed, Candidatures Talent, Career OS/useCareerOs, offres recruteur, candidatures recruteur, ATS, parrainage et paiement PartnerWorkspace. Total 31/117 ; 86 à cartographier. Décompte Compose 4 intégrales codées, 4 partielles, 109 non migrées.
- Contre-audit : parcours recruteur envoi Gmail puis PATCH statut ; risque de double envoi lors de reprise après échec du PATCH (non reproduit, pas déclaré incident). Vérifier idempotence/consentement avant migration. Offres : ingestion/reprocess et préparation batch/CV-share à traiter comme actions avec effet, pas simples lectures. Partenaire : conserver distinction commissions affichées / paiement effectif. Aucun appel réel aux APIs ni envoi de mail effectué. 
- Continuer les lots B2 (photo native, Google), B3 (header/i18n/E2E), B4/B5/B6 (contrats serveur et migrations), A04 (classification exhaustive, modules 3D), B8 offline/sécurité et B9 qualification contradictoire. Prompt v1.2 intact. Pas de PROD/API/DB/secrets modifiés.
---

# 10/12/2026 — B3.2 : sélection native des univers
- 8861171f [Android 48645382306](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48645382306) 3/3 SUCCESS (APK, privacy, instrumentation) ; Web non retourné. Gate exhaustivité J’IA qualifié techniquement, aucun GLB Ultra approuvé.
- Nouveau NativeEcosystemScreen Compose : Talent/Recruiter/Partner, trois photos officielles exactes embarquées, Institution partenaire, version switcher, mise en page 1 colonne ou 3 à partir de 720dp, texte FR, défilement, choix unique, autres options Web. Bridge UI seul : origine, frame principale, route exacte, nonce, message borné, actions allowlist ; aucune donnée personnelle ni permission. Web réutilise select(eco), mémorisation jobly:last-ecosystem et destinations inchangées. Navigation ferme overlay. Header et i18n restent à migrer ; Bon Plans flag existant non raccordé.
- Recettes statiques et Compose ajoutées. Registre 23/117 cartographies initiales ; 4 routes intégrales codées, 4 partielles, 109 restantes. /ecosystem partielle ; CI exacte et E2E hébergé requis.
- A04 : 13/96 photos, 11 tenues, 7 coiffures, 11 accessoires, 12 combinaisons observées, 103 références non classifiées ; 0 look Ultra qualifié. B2 photo native, Google, KYC ouverts. Prompt v1.2 intact ; pas de PROD/API/DB/IAM/secrets modifiés.
---

# 10/12/2026 — A04 couverture vestiaire raccordée à la recette de livraison
- 9664206f : [48630676150](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48630676150) 3/3 SUCCESS (privacy, APK, instrumentation) ; pas de campagne Web associée retournée. Contrat navigation élargie validé par cette campagne.
- Revue directe WA9933, WA9730, WA9823 : blouson jaune/noir, veste jaune/haut blanc, veste noire mate/haut jaune, longues tresses blondes, carré bouclé cuivré, bandeaux rouge noué et blanc croisé. Catalogue 13/96 photos, 11 tenues, 7 coiffures, 11 accessoires, 12 combinaisons observées, 103 références uniques en attente (83 photos et 20 vidéos). Pas de génération ni intégration 3D.
- scripts/jia-appearance-release-gate.mjs raccordé à scripts/jia-ultra-qualify.mjs : inventaire exact par empreinte et chemins, classification exhaustive, couverture de chaque variante et combinaison observée, liaison hash du catalogue et identité, vérification binaire de chaque GLB approuvé (chemin dédié, hash, structure), preuves déclarées rig/visuel/droits/relecteur. Tests négatifs et positifs synthétiques. Le release-candidate reste blocked, asset=null, 0 apparence Ultra qualifiée ; les hashes d'identité déclarés ne constituent pas une preuve indépendante de fidélité anatomique. Renderer modulaire encore non raccordé. Pas de changement moteur, API, données, IAM, secrets, PROD. Prompt v1.2 intact. Nouvelle CI exacte à contrôler.
---

# 10/12/2026 — A04 exhaustivité vestiaire / B3 recette contradictoire
- 2af366e9 : [48629100242](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48629100242) privacy SUCCESS (import corrigé), APK SUCCESS, instrumentation FAILURE (21/22). Cause [149447809405](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48629100242/job/149447809405) : ancien test exigeait exactement l'ancien ensemble de tabs, alors que drawer enrichi intentionnellement. Correction : conservation de toutes les racines historiques, unicité, résolution de chaque destination, égalité exacte des listes secondaires attendues, navigation et refus inter-rôles/query. Nouvelle CI requise ; pas de suppression de test.
- Mandat utilisateur : toutes les tenues, accessoires et coiffures doivent être effectivement utilisées. Prompt v1.2 amendé, règle 5 h inchangée. Catalogue enrichi par revue directe WA0027, WA6029, WA8056, WA9423 ; ajout veste jean, blouse blanche, veste blanche/haut blanc, longues tresses, bijoux de tresses, bandeau géométrique et blanc ; broche J’IA visible répertoriée. Total 10/96 photos, 8 ensembles vestimentaires, 5 familles de coiffures, 9 accessoires, 9 combinaisons observées. 106 références uniques non classifiées (86 photos et 20 vidéos).
- Gate ultraCoverage : vérifie chaque variante et combinaison observée via un look qualifié, refuse catalogue incomplet, mauvais hash d'identité, droits/visuel/rig non qualifiés. Tests synthétiques de couverture complète et négative ajoutés. Aucun look réel qualifié, aucun asset généré, gate non raccordé au renderer Ultra ; zéro nouvelle apparence utilisable. Rendu et pipeline 3D restent à traiter. Pas de publication PROD ni modification API/DB/IAM/secrets. 
---

# 10/12/2026 — Contre-audit élargi B0/B3/A04, correction CI et parité navigation

- SHA 06a2e01a : [Android 48627559099](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48627559099), APK et émulateur SUCCESS, privacy FAILURE (70/71). [Log 149442328068](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48627559099/job/149442328068) : ERR_MODULE_NOT_FOUND, lib/jia/ultra-appearance-policy.ts importe appearance-rotation sans extension en Node ESM. Correction extension explicite .ts et allowImportingTsExtensions (noEmit déjà vrai), aucun test supprimé ni assoupli. Nouvelle CI requise.
- B3 : réutilisation ALPHA_DRAWER + ALPHA_ACCOUNT existants (hors query) dans registre natif. 28 entrées rôle/destination supplémentaires, mêmes chemins et libellés FR/EN, aucune autorisation créée ; cible native et handshake Web alignés sur destinations supplémentaires, tiroir défilable téléphone/tablette, rail limité à quatre principales, fallback Alpha Web quatre principales et overflow. Les flux avec query (abonnement RECRUITER, changement univers) restent via les menus Web existants. Les pages sans handshake continuent sur interface Web, pas de nouvelle route Compose déclarée. Rôles mobilité spécialisés inchangés. 
- B0 : 11 lectures de pages supplémentaires (Campus, communautés, événements, Bons Plans, notifications, profils partenaire/recruteur, réglages par rôle, sécurité/sauvegarde), registre 23/117 cartographies initiales renseignées ; 4 intégrales codées, 3 partielles, 110 non migrées. Test de parité des menus et refus croisés ajouté ; E2E droits/entitlements, reprise process, deep links, langues et vrais contrôles d'accès non certifiés par la navigation.
- A04 : catalogue visuel 6/96 photos, 5 tenues, 4 coiffures, 5 types d'accessoires observés, 0 look Ultra qualifié ; release-candidate toujours blocked asset=null. Le test corrigé est une preuve d'algorithme synthétique seulement. Les références restantes, assets 3D, rig, revue indépendante et rendu réel demeurent ouverts. 
- B2 : photo native, Google, image mail, E2E hébergé et enveloppe globale non clôturés. Prompt v1.1 intact. Aucun changement PROD, API, DB, IAM ou secrets. 
---

# 10/12/2026 — A04 catalogue modulaire / B3 choix d'univers

- Rotation 5 h 9a41ae94 : [Android 48623926212](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48623926212) SUCCESS (workflow exact) ; Web non retourné au relevé, ne pas déclarer 4/4. 
- Revue visuelle directe de 6 photos pleine résolution : WA0132, WA0268, WA0347 (21/09), WA0315, WA4842, WA9874 (22/09). 5 ensembles vestimentaires visibles, 4 familles de coiffures, 5 types d'accessoires, 5 combinaisons observées. Empreintes sources liées au catalogue. Vestes bleue, blanche/haut jaune, noire aspect cuir/haut jaune, grise, tee-shirt JOBLY blanc. 90 photos et 20 vidéos restent à classifier, 110 références uniques. Pas de mesure biométrique, aucune nouvelle apparence livrée. Échec de transfert groupé de six images, reprise unitaire réussie. 
- Nouveau module lib/jia/ultra-appearance-policy.ts : sélection de combinaisons explicitement qualifiées uniquement, même identité SHA-256, preuve rig/visuel/droits, rejet référence seule, n=0 retourne null, n=2 alternance, n>=3 permutation pseudo-aléatoire par fenêtre 5 h sans répétition. Tests synthétiques de 2 à 8 looks ; aucune activation dans le renderer Ultra, 0 look Ultra qualifié. Le moteur legacy conserve les trois ensembles. Aucun original copié ni transmis à un prestataire.
- B3 en parallèle : cartographie source de /ecosystem, 12/117 routes documentées au total ; layout Web/PWA défilable sur petit écran, 1 colonne étroite, vrais boutons et cible institution 48px, destinations et mémoire locale inchangées. Flag Bon Plan inutilisé relevé, pas de route inventée ni grant modifié. Compose /ecosystem et parité rôles/E2E restent ouverts ; 4 routes complètement codées, 3 partielles.
- Réserves : classification exhaustive, construction assets riggés, revue visuelle et qualification réelle, raccord moteur Ultra, APK/CI exacte, photo native, Google, navigation et autres espaces. Pas de déploiement PROD, aucune modification API/DB/IAM/secrets. Prompt v1.1 intact. 
---

# 10/12/2026 — B2.7 / A04 : rotation J’IA 5 h, mandat propriétaire

- 9385a0d1 Android [48620144098](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48620144098) SUCCESS ; aucune campagne Web associée retournée au contrôle (ne pas extrapoler).
- Prompt maître v1.1 amendé uniquement pour la rotation d'apparence : cinq heures absolues, pseudo-aléatoire, sans répétition immédiate, stabilité reload, même créneau Web/PWA/Android. Ancien horaire fixe retiré du runtime ; helper historique conservé pour compatibilité. Algorithmes TS/Kotlin avec 24 vecteurs de parité et assertions de stabilité. Aucun identifiant utilisateur. Les ensembles historiques 2D bleu/blanc/jaune sont les seuls actuellement raccordés ; l'accueil Compose et le hook Web utilisent la même politique.
- Catalogue de reprise assets/jia/ultra/appearance-catalog.json : 116 références uniques indexées par empreinte (96 photos, 20 vidéos), 97 JPG source, aucune catégorie/tenue/coiffure inventée, 0 combinaison Ultra qualifiée. Chaque référence reste à classifier visuellement ; assets non republiés. Les trois GLB historiques restent non qualifiés. Invariant visage/morphologie/carnation, aucun remplacement du moteur Ultra par 2D. Les 33 calques de présentation restent distincts de la cible Ultra.
- Réserves : test de la transition graphique sur appareil, qualification du nouveau SHA, classification complète des références, génération/validation des modules et rig, cohérence visage. B2/B3 et A04 restent jaunes. Pas de déploiement, modification API/DB/IAM/secrets, ni intervention sur le moteur Ultra.
---

# 10/12/2026 — B2.7 : accueil J’IA Compose, conservation du personnage officiel

- B2.6 : 6e441f2f qualifié techniquement 4/4 sur SHA exact : [Android 48614586482](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48614586482) SUCCESS, [Web 48614586564](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48614586564) SUCCESS. dedc2090 également 4/4 SUCCESS (48614389734, 48614389768). Aucun OTP réel ni preuve positive hébergée de création complète revendiqués.
- [7b38a6e6](https://github.com/kenzimayaka-glitch/Jobly/commit/7b38a6e625a5901385406b95cb173746084265c1) : nouvelle présentation J’IA native Compose après Journey, portrait officiel réassemblé à partir des calques Web existants (3 tenues), texte exact FR/EN/AR/PT/ES/SW, RTL arabe, animation finie 340 ms et respect motion, retour/CTA explicites vers parcours existants. Aucune voix automatique, prédiction, vidéo ou appel API. Web fallback préservé ; bridge de navigation nonce, origine/route/frame principale, pas de données personnelles ni jeton, fermeture au changement document. Tenue résolue à l'entrée selon heure locale, pas de changement temps réel durant l'accueil.
- Complément de cette révision : liste explicite des 33 assets autorisés à embarquer (pas de clips), tests statiques de parité exacte des six textes et présence des fichiers, instrumentation Compose des deux CTA et test de présence dans APK. Registre / enrichi ; 4/117 routes intégrales codées, 3 partielles, 110 non migrées ; pas de nouvelle route complète revendiquée. CI 7b38a6e6 [Android 48619947031](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48619947031) et [Web 48619946941](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48619946941) en cours au relevé ; révision complémentaire à qualifier séparément.
- Réserves : rendu portrait et assets réels dans APK, performance low-end, RTL/écrans larges, navigation hébergée et retour, fallback références URL non admises, caméra/photo/recadrage, Google, choix univers, KYC 7e image manquante, navigation métier, i18n global et environnement isolé. Pas de changement PROD, API, DB, secrets ni du moteur J’IA. Prompt maître inchangé.
---

# 10/12/2026 — B2.6 : identité finale Compose après OTP

- Référence de reprise 7fe04776 : Web 48613439922 SUCCESS ; Android 48613439971 privacy et APK SUCCESS, instrumentation en cours au relevé. d44ba81a Web 48613059204 SUCCESS, Android 48613059280 privacy/APK SUCCESS, instrumentation en cours au relevé. Ne pas agréger des campagnes de SHA différents en preuve finale.
- [dedc2090](https://github.com/kenzimayaka-glitch/Jobly/commit/dedc2090b92b87a20a5ff6f7f0ea1c023dc75026) : B2.6 identité finale FR opt-in V2 dans la même composition que l'inscription et l'OTP ; identifiant suggéré par API existante, champs secrets masqués en mémoire, confirmation et consentement obligatoires. Bridge nonce, origine, frame principale, URL et étape vérifiée ; réutilise finishSignup commun Web/natif avec arguments explicites, e-mail confirmé correspondant à la session, HIBP, disponibilité, completeSignupProfile puis updateUser et confirmation réelle. Aucun jeton transmis au natif. Photo facultative via retour explicite au formulaire Web (secrets non repris), ou profil plus tard. Legacy V2 désactivé conserve le parcours Web. Aucun nouveau backend ni IAM.
- Complément : préfixe JB- fixé côté formulaire natif, validation Unicode/UTF-8 selon règle existante, réponse bridge tardive sans exception propagée ; test Compose des champs et consentement/confirmation, garde statique ajoutée au commit précédent. Aucun résultat de test simulé présenté comme recette serveur. Android dedc2090 [48614389734](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48614389734) queued au relevé, Web pas encore retourné. Nouvelle révision à qualifier.
- Registre racine enrichi ; 11/117 cartographies initiales renseignées, 106 à auditer, 4/117 routes entièrement codées, 3 partielles, 110 non migrées. B2 demeure jaune : capture/crop/photo native, OAuth/Google, welcome J’IA Compose, choix univers, langues, enveloppe globale, reprise idempotente partielle, isolation preview et E2E réels restent ouverts. Pas de contre-audit indépendant, pas de changements PROD/DB/API/secrets. Prompt maître intact.
---

# 10/12/2026 — Reprise du contre-audit C01/C04/C05/C06

- Preuve [30ac9ade](https://github.com/kenzimayaka-glitch/Jobly/commit/30ac9adec5cd7a2b6e15979938dce418367fe312) : Web [48611322538](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48611322538) SUCCESS ; Android [48611322554](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48611322554) 3/3 SUCCESS (privacy, APK, émulateur). Qualification technique 4/4, PAS E2E hébergé.
- [d44ba81a](https://github.com/kenzimayaka-glitch/Jobly/commit/d44ba81ac8588ecd57411977d9eaa1bc4e806a78) : annulation native restitue uniquement champs bornés en mémoire via même nonce et URL, test Compose ajouté ; garde synchrone de finalisation dans les deux écrans Web, disponibilité identifiant recontrôlée et photo sans session refusée. Brouillon email lié au compte ou à l'onglet d'origine, TTL 24h, nettoyage au succès, pas de mot de passe/OTP/jeton/photo stocké. Cache PWA v5 restreint aux ressources publiques, fetch sans credentials, refuse private/no-store et Vary Cookie/Authorization, purge anciens caches à activation. Au dernier relevé d44ba81a : [Web 48613059204](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48613059204) en cours ; [Android 48613059280](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48613059280) privacy SUCCESS, APK/émulateur en cours. 
- Complément de cette révision : purge paresseuse des brouillons expirés/non versionnés au prochain accès, fallback onboarding vérifié et saisie des informations manquantes sans réutiliser le brouillon d'un autre compte. Registre C01 : 7 entrées supplémentaires renseignées par lecture source (callback, reset, join, onboarding, découverte et 2 légales), racine enrichie ; 106/117 restent à auditer pour rôles/API/actions. Toujours 4 routes Compose intégrales codées, 3 partielles, 110 non migrées. Aucune nouvelle route déclarée qualifiée. Nouvelle CI exacte nécessaire.
- Réserves : pas de preuve purge à échéance quand navigateur fermé (TTL d'usage, purge à lecture), ni garantie contre accès physique au stockage ; E2E lien OTP inter-onglets, reprise après création partielle et legacy flags, session/rotation/process death, offline cache et mise à jour réelle restent à tester. C03 identité finale Compose, C07 drawer typé, C08 photo mail et zones sûres, J’IA native, langues, design system, environnement preview isolé et autres univers toujours ouverts. Pas d'auditeur indépendant, pas de PROD/API/DB/IAM/secrets modifiés. Prompt maître inchangé.
---

# 10/12/2026 — Reprise stratégique et correction de convergence B2.5

- Réconciliation des conversations récentes, prompt maître v1.0, Statut et continuité native, dernier commit 350e26ac, historique candidat da669d21 (174/174 assertions hébergées, 31/31 jobs historiques, distincts de la migration native). Registre documentaire 117 routes/217 API ; 4 entièrement codées Compose, 3 partielles, 110 non migrées. Aucune route supplémentaire revendiquée.
- Preuve exacte 350e26ac : Web [48607419746](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48607419746) SUCCESS ; Android [48607419829](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48607419829) FAILURE : privacy SUCCESS, APK et émulateur FAILURE sur NativeSignupDetailsScreen.kt:300, maxHeight inaccessible par récepteur implicite imbriqué. Le rapprochement avait aussi régressé le préremplissage et LazyColumn présents dans 759ddd92 ; le test Compose existant utilisait encore initial.
- Correction publiée [30ac9ade](https://github.com/kenzimayaka-glitch/Jobly/commit/30ac9adec5cd7a2b6e15979938dce418367fe312) : capture compact au scope BoxWithConstraints, restauration des quatre champs non secrets préremplis et catalogue LazyColumn, limites de payload bornées à 4096 sur canal inscription, maintien nonce/main-frame/origine et OTP existant, scroll réinitialisé à chaque étape sans recréer hero/footer. Assertions de non-régression ajoutées, aucune assertion retirée ; aucune modification API/IAM/DB/secrets/prod. Publication atomique avec garde expected SHA et sans force-push. Campagnes du SHA exact à vérifier : aucun résultat retourné au premier contrôle après push ; aucune qualification verte revendiquée.
- Priorité stricte : 1) vérifier CI exacte 30ac9ade, corriger uniquement échecs réels ; 2) compléter identité finale (identifiant/mot de passe), photo/crop/consentements, Google/onboarding/choix univers en réutilisant contrats existants et shell persistant ; 3) transposer l'accueil J’IA validé en Compose, sans son/prédiction/navigation automatique ; 4) langues, vraie photo invitation email, accessibilité/visuel, preview isolée et E2E réel ; 5) avancer B3–B7 par domaines après socle, puis B8 et B9. Contre-audit raisonné effectué, pas d'auditeur indépendant. Ne pas promouvoir PROD ni déclarer 100 %.
---

# 10/12/2026 — Reprise concurrente B2.5 et continuité graphique inscription → OTP

- Arbitrage propriétaire J’IA confirmé ; Web 48596000091 SUCCESS, Android 48595999591 SUCCESS. La branche a avancé en parallèle sur acd6d17e (inscription initiale native + parité pays + tests activation renforcés). Le commit concurrent 81df7002 préparé depuis 64145b60 n’a pas été publié : garde expected SHA a refusé ; aucune réécriture/force-push. Reprise stricte sur acd6d17e, réutilisation du formulaire et contrats existants. Runs 48606717973 et 48606717900 en cours au relevé.
- Complément : NativeSignupOtpContent partagé avec écran OTP autonome ; inscription native conserve NativeAuthHero et NativeKycFooter dans même composition pendant demande code → OTP → confirmation. Bridge détails conserve nonce/origine et réutilise startSignup puis verifyEmailOtp/requestEmailOtp existants ; passage uniquement sur session e-mail concordante, aucune transmission de jeton, sortie contrôlée, fallback Web après demande ou vérification. État transitoire en mémoire. Corrigé restauration brouillon pays/numéro national depuis E.164 et textes Journey sans chiffres/délais/garantie de succès non prouvés. Tests statiques ajoutés. 
- Qualification Web/Android de cette nouvelle révision nécessaire ; pas de preview même SHA, pas de validation visuelle réelle, pas de Compose J’IA, langues natives hors FR ni identité finale / photo / consentement / Google / choix d'univers encore closes. 4/117 entièrement codées, 3 partielles, 110 restantes. Aucune modification API, production, DB, IAM ou secrets ; prompt maître intact.
---

# 10/12/2026 — Reconciliation des travaux simultanés

- Arbitrage J’IA de première connexion accepté ; 64145b60 qualifié Web 48596000091 (1/1) et Android 48595999591 (3/3), sans déploiement ni preuve visuelle hébergée. Prompt maître inchangé.
- Ref a avancé pendant la construction vers acd6d17e puis 759ddd92 et bc35eba3. Alternative locale 38bdf057 non publiée pour éviter duplication : les travaux inscription initiale, catalogue 249 et préremplissage déjà intégrés sont conservés. Aucun force-push. L'enveloppe continue entre les étapes et la restitution des modifications sur annulation volontaire demeurent à vérifier/compléter.
- Complément activation : réinitialisation du scroll et libération du focus à chaque changement d'étape, sans toucher au serveur ni aux assertions. Nouvelle CI requise. Réserve intermittence et Maven 429 maintenues jusqu'à nouvelle preuve. 4/117 routes entièrement codées, 3 partielles. Pas de production, DB, IAM ou secrets modifiés.

---

# 10/12/2026 — Checkpoint B2.5 (arbitrage J’IA validé)

- Dernière qualification J’IA 64145b60 : Web 48596000091 SUCCESS + Android 48595999591 3/3 SUCCESS. Arbitrage propriétaire consigné, prompt maître inchangé. Pas de déploiement ni validation visuelle réelle.
- acd6d17e : formulaire identification natif, catalogue pays et API OTP préservés, test parité ; Web 48606717973 SUCCESS ; Android 48606717900 au relevé [{"name":"privacy-tests","status":"completed","conclusion":"success"},{"name":"android-debug-build","status":"in_progress","conclusion":null},{"name":"android-emulator-smoke","status":"in_progress","conclusion":null}]. 759ddd92 : préremplissage, correctif brouillon, LazyColumn pays et test Compose ; campagnes propres au SHA [{"id":48606952372,"name":"JOBLY first welcome web qualification","status":"in_progress","conclusion":null},{"id":48606952385,"name":"Android J'IA WebView","status":"in_progress","conclusion":null}]. Aucun résultat non observé déclaré vert.
- Réserves : instabilité test activation (ancien runs 48594507700 / 48595793562) et Maven 429 ; test renforcé sans suppression d'assertions, nouvelle vérification nécessaire. Inscription initiale FR opt-in, 4/117 intégralement codées, 3 partielles, 110 restantes. Identité finale/consentement/photo/Google onboarding, choix univers, enveloppe unique, autres langues, 7e photo, preview isolée, E2E réel et audit indépendant ouverts. Production, IAM, DB, secrets intacts.

---

# 10/12/2026 — B2.5 complément : reprise des saisies et recette Compose

- Après acd6d17e : préremplissage natif à partir des champs Web non secrets, sélection pays avec LazyColumn, restauration brouillon E.164 sans double indicatif et avec pays mémorisé. Test Compose vérifie refus initial, préremplissage, téléphone CM avec zéro initial, payload exact, validation pays et e-mail. Ne déclenche aucun OTP réel.
- Qualification du nouveau SHA attendue. Opt-in inscription initiale puis retour vers OTP existant, pas encore de shell unique entre toutes étapes. Aucune nouvelle route entièrement migrée ni modification des secrets/prod.

---

# 10/12/2026 — B2.5 reprise stricte et inscription initiale

- Arbitrage J’IA accepté par propriétaire, prompt maître inchangé. Révision 64145b60 : 48596000091 Web typecheck SUCCESS ; 48595999591 Android 3/3 SUCCESS. Run 48594349041 3/3 SUCCESS. Runs intermédiaires 48594507700 et 48595793562 : instrumentation NativeActivationFlowTest intermittente (titre confirmation e-mail absent après clic setup) ; 48594507700 APK Maven 429. Dernier SHA vert ne prouve pas disparition durable. Test activation : ciblage des champs éditables, remplacement explicite des valeurs, assertions et séquence inchangées. Nouvelle recette requise.
- B2.5 : NativeSignupDetailsScreen Compose FR opt-in, 249 pays/territoires et indicatifs repris du catalogue Web, recherche, validation téléphone CM/autres et e-mail, footer, header compact, champs mémoire. Bridge nonce/origine/main frame/route exacte, aucune nouvelle API, réutilisation unique startSignup + requestEmailOtp, garde double soumission, retour Web/OTP existant. Pas de jeton natif, pas de log données. Test parité intégrale catalogue. Initiale et OTP encore overlays opt-in séparés, enveloppe persistante entre étapes à terminer. Identité finale, photo/crop, consentements, Google/onboarding et choix rôle restent ouverts. 4/117 intégrales, 3 partielles, 110 restantes. Aucun déploiement production, DB ou secret modifié. Nouvelle qualification nécessaire.
- Prochain travail : CI, finalisation identité et continuité réelle KYC, qualification preview isolée et contre-audit indépendant. 

---

# 10/12/2026 — J’IA première connexion : action permanente et qualification Web

- 0ff3b45f : nouvelle séquence première connexion sur branche immersive, campagne Android 48595793562 déclenchée. Ajustement : CTA « Choisir mon espace JOBLY » dans footer collant en bas du viewport, sans attendre le rendu portrait ni la fin de l'entrée ; navigation et scroll préservés. Workflow ciblé Web typecheck + tests statiques, sans secrets, sans déploiement, en complément de la CI Android ; qualification visuelle et E2E hébergée toujours ouvertes.
- Run 48594349041 OTP : vérifié SUCCESS 3/3. Run 48594507700 encore en cours au relevé. Aucune régression métier supposée résolue sans preuve.

---

# 10/12/2026 — Arbitrage propriétaire : remplacer l'animation J’IA de première connexion

- Demande expresse : ancienne animation ne correspond plus aux enjeux actuels. Remplacement limité à screen jia-welcome de app/page.tsx ; WaterScene et JIA globales intactes. Audit ancien code : timer de 6s, 3 phrases, widget WaterScene avec prédiction /api/jia/predict et voix conditionnelle. Suppression de ce montage et timer pour l'accueil uniquement.
- Nouvelle JiaFirstWelcome : portrait officiel par calques existants et tenue horaire, sans reconstruction du personnage, palette prompt maître, entrée courte non répétitive (340ms + max 200ms), quatre axes (opportunités, CV/candidatures, évolution, recrutement), contrôle utilisateur explicite, bouton Choisir mon espace JOBLY (/ecosystem) immédiatement disponible, retour Journey, sans son, vidéo, prédiction, données personnelles ou fausse statistique. Réduction motion et layout responsive/RTL, six langues principales FR/EN/AR/PT/ES/SW (traductions à qualifier). Choix éditorial et visuel proposé par l'agent faute de scénario prescrit. Pas d'animation automatique permanente ni de navigation programmée.
- Web/PWA et Android hybride utilisant ce client : code livré, rendu non encore qualifié. Pas de nouvelle version Compose de cet accueil, aucune promotion production. Prompt maître intact ; ce changement utilisateur constitue un arbitrage de la séquence J’IA, pas une suppression de J’IA. Tests statiques ajoutés ; vérifier CI et rendu hébergé. Anciennes fonctionnalités J’IA conservées.
- Base 39d5c284. OTP run 48594349041 privacy/APK SUCCESS, émulateur en cours au relevé. Run 48594507700 privacy SUCCESS, APK/émulateur en cours. Compteur 4/117 intégralement codées + 3 partielles, inchangé. Environnement isolé toujours nécessaire.

---

# 10/12/2026 — Checkpoint B2.4 inscription OTP, prompt maître

- 6 campagnes précédentes 18/18 SUCCESS (48587828567, 48591008982, 48591250421, 48591555903, 48592416137, 48592601594), technique et instrumentation ; PAS E2E hébergé.
- 18c88ed2 : OTP inscription Compose opt-in FR, contrat 6–10, réutilisation provider/session existants, animation après confirmation, renvoi, accueil J’IA silencieux et passage direct. Run 48594349041 privacy SUCCESS, APK/émulateur en cours.
- f345b584 : test Compose d'état OTP et footer login hors scroll, garde nonce tardif. Campagnes de cette révision relevées : [{"id":48594507700,"status":"in_progress","conclusion":null}]. Aucun résultat présumé. 
- 4/117 routes intégralement codées, 3 partielles, 110 non migrées. Inscription identité initiale/finale, photo/crop, consentement, onboarding Google, choix d'univers, langues, 7e photo, shell complet et isolation preview restent ouverts. Aucun déploiement, pas de changements API/DB/secrets. Contre-audit indépendant non réalisé. Prochaine priorité : qualifier et corriger CI exacte, puis inscription de bout en bout sans dupliquer IAM.

---

# 10/12/2026 — B2.4 complément UI et qualification

- 48592601594 vérifié SUCCESS 3/3. Six campagnes antérieures 18/18 contrôles techniques réussis, aucune qualification hébergée complète implicite.
- 18c88ed2 run 48594349041 déclenché. Complément : test Compose OTP 10 chiffres, bouton initial désactivé, état erreur sans succès, continuation explicite seulement sur état confirmé simulé. Garde nonce après réponse tardive. Login adopte formulaire défilable séparé, header compact et footer permanent comme activation/recovery/OTP ; recette petits écrans et clavier encore nécessaire.
- Pas de nouvelles routes intégralement natives ; 4/117 + 3 partielles. Inscription initiale, identité finale, Google/onboarding, choix d'univers et shell persistant entre routes restent ouverts. Pas de production, pas de changement de politiques ni secrets.

---

# 10/12/2026 — B2.4 inscription : vérification OTP native et accueil J’IA silencieux

- Reprise f29756ef. 48591555903 et 48592416137 SUCCESS 3/3 ; 48592601594 privacy/APK SUCCESS, instrumentation encore en cours au relevé.
- Lecture app/page.tsx, lib/auth.ts, app/onboarding/page.tsx et app/join/page.tsx : préserver OTP fournisseur 6–10, état session, inscription pays/téléphone, profil créé avant updateUser, consentement, photo facultative, parcours Google et lien e-mail. Ne pas reconstruire ces services.
- NativeSignupOtpScreen Compose : option FR après demande de code sur racine exacte, canal isolé main-frame/origine/nonce, secret OTP mémoire uniquement et replyProxy, validation via verifyEmailOtp existant, vérification session/e-mail, gate concurrent partagé, renvoi, état succès seulement après preuve serveur, animation orbite indicative 650ms désactivable, poursuite vers identifiant/mot de passe, footer partagé. Web fallback intact. Aucun token transmis au natif, aucun changement IAM. Écran initial et final inscription et onboarding encore WebView : route / reste partielle. Aucun test hébergé ni appareil physique.
- Accueil J’IA : suppression son autoplay, bouton Passer direct vers /ecosystem, animation visuelle existante préservée. Pas de modification de droits.
- Compteur 4/117 entièrement codées, 3 partielles, 110 non migrées. Prompt maître inchangé. Nouvelle campagne CI à vérifier, ensuite inscription complète, onboarding, shell graphique et isolation preview. Aucun changement production, secrets ou DB. 

---

# 10/12/2026 — Mandat accordé : checkpoint B2.3 activation et footer

- B2.2 run 48591008982 et B3.1/B7.2 run 48591250421 : vérifiés SUCCESS 3/3 chacun (privacy, APK debug, instrumentation). Run 48591555903 : privacy et APK SUCCESS, émulateur encore en cours au relevé. Qualification technique seule, pas de parcours IAM réel hébergé.
- Code cd560075 (activation native, trois champs, 6 vs 6–10 chiffres, grant en mémoire, confirmation serveur), campagne 48592416137 en cours. Code 4af17323 (footer partagé et test Compose activation sur gateway simulée), dernière campagne [48592601594](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48592601594) : [{"name":"android-emulator-smoke","id":149316351758,"status":"in_progress","conclusion":null},{"name":"privacy-tests","id":149316352516,"status":"completed","conclusion":"success"},{"name":"android-debug-build","id":149316352608,"status":"in_progress","conclusion":null}].
- Aucun changement prompt maître, API, règles IAM, secrets ni production ; aucun contre-auditeur indépendant mobilisé. Compteur strict 4/117 codées, 3 partielles, 110 non migrées. Footer légal sur login dans scroll, exigence permanence à finir. Français seulement pour les trois flux natifs opt-in, autres langues et parcours Web préservés. Environnement isolé, test réel d'activation/OTP, invitation mail et inscription/onboarding restent ouverts. Priorité suivante : vérifier CI exacte, corriger si besoin, continuer inscription/OTP/onboarding et isolation sans modifier les secrets de production.

---

# 10/12/2026 — B2.3 QA et footer juridique partagé

- Après cd560075 : footer NativeKycFooter réutilise textes intégraux des deux pages légales déjà natives, conditions et confidentialité dans dialogue sans quitter formulaire, année réelle, boutons accessibles. Raccordement login/recovery/activation ; sur login encore dans scroll, donc exigence footer permanent tous écrans non close. Aucun nouveau contenu juridique ni suppression de réserves.
- Test Compose NativeActivationFlowTest : simulation gateway, code 6 puis setup exactement 3 clés, configuration ne vaut pas activation, e-mail 8 chiffres dans plage 6–10, confirmation seulement activated=true. Pas un test fournisseur réel. Nouveau SHA CI à relever.

---

# 10/12/2026 — B2.3 activation native selon prompt maître

- Reprise 05dd0e9a. Au relevé : 48591008982 et 48591250421 privacy + APK SUCCESS, émulateurs en cours ; 48591555903 privacy SUCCESS, APK/émulateur en cours. Pas de confusion avec 48587828567 (3/3).
- Lecture contrats activation POST/PUT et contact POST, policies V2 et récupération. Construction NativeActivationScreen.kt + gateway HTTPS natif, origine exacte/route sans query ni fragment, aucun redirect, grant jobly_activation_v2 uniquement en mémoire et envoyé seulement au PUT, code temporaire 6 chiffres distinct OTP fournisseur 6–10. Setup trois champs avec préfixe JB- fixe, aucune ressaisie ancien secret ; confirmation contact obligatoire, état final uniquement sur activated=true, mode reprise contact, renvoi, erreurs, chargement, header persistant intra-parcours compact, retour contrôlé. Opt-in depuis Web FR compatible, flag original conservé, aucune modification IAM, base, secrets ou production. Tests de contrat ajoutés, nouvelle CI à vérifier.
- 4/117 routes entièrement codées, 3 partielles (racine, recovery, activation), 110 autres non migrées. B2 demeure jaune, pas de preuve E2E réelle. Prochain lot inscription/OTP, onboarding, footer et langues, environnement preview isolé, contre-audit. La 7e photo invitation mail n'est pas remplacée par une photo trompeuse. 

---

# 10/12/2026 — Checkpoint qualification prompt maître

Révision code 00d1fb947b18f8eea457979a2d186aea4b4d893f (sélection du champ éditable dans le test Compose, pas de modification de règles métier). Run [48591555903](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48591555903) : [{"name":"privacy-tests","id":149312547679,"status":"in_progress","conclusion":null},{"name":"android-debug-build","id":149312548258,"status":"in_progress","conclusion":null},{"name":"android-emulator-smoke","id":149312548304,"status":"in_progress","conclusion":null}]. Run intermédiaire 48591493275 (e7a6cb39) en cours au contrôle ; 48591008982 et 48591250421 privacy SUCCESS, APK et émulateur en cours. Ne pas confondre campagnes et SHA. L'ancien 48587828567 reste SUCCESS 3/3. 4/117 routes codées intégralement, deux partielles, 111 restantes hors de ces deux partielles ; pas de qualification complète ni de déploiement. Contre-audit indépendant, photo invitation email et environnement de recette isolé restent ouverts. 

---

# 10/12/2026 — Exécution stricte prompt maître : B2.2, B3.1, B7.2, QA

- Prompt maître v1.0 intact ; source unique docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md. Base précédente 560b3b1b. Run 48587828567 = 3/3 SUCCESS, preuve technique B2.1 seulement.
- 35b3b837 : récupération Android native avec API existante, challenge/grant chiffré en mémoire, OTP 6–10, distinction identifiant/mot de passe, confirmation serveur, réserve de révocation visible. Header date/heure et adaptation grand texte. Run 48591008982 relevé : privacy SUCCESS, APK et émulateur en cours.
- c970ac98 : tiroir latéral des destinations secondaires déjà autorisées, page publique /download réellement native, cas APK installé, Web/PWA inchangé. Run 48591250421 déclenché, résultats non présumés.
- Dernier lot QA : header compact sans recréer l'horloge lors du clavier/paysage ; refus de réponse JSON invalide et de demande sans preuve serveur ; test Compose sur gateway simulée (refus code, absence de confirmation reset, succès avec réserve révocation). Test laboratoire, PAS preuve envoi e-mail réel. Nouveau SHA et campagne à vérifier.
- Compteur strict 4/117 routes codées Compose (3,42%), 2 partielles (racine et récupération), 111 non migrées. B1/B2/B3/B7 jaunes. Pas de déploiement production ni changement API/DB/secrets. Preview isolée bloquée par variables e2e spécifiques à e2e/recette ; ne pas tester IAM en production.
- Reprise : qualifier révision exacte et test récupération simulée puis hébergée isolée, activation 6 chiffres + contact 6–10, consentement/inscription, onboarding, photo invitation mail (manquante), polices, footer juridique persistant, cloche vraie, zones visages, drawer complet selon guards, migrer les univers B4–B7. Exécuter le prompt jusqu'à preuve de parité ; ne pas déclarer vert sur code seul. Pas de contre-auditeur indépendant mobilisé dans cette passe.

---

# 10/12/2026 — B3.1 / B7.2 et durcissement B2.2

- B3.1 : vrai tiroir latéral Material 3 (ModalNavigationDrawer) remplace le menu débordant sur mobile. Expose uniquement les racines secondaires déjà autorisées, fermeture quand rôle/visibilité change; quatre destinations principales et rail large intacts. Talent « Offres » conforme prompt. Pas d'ajout de droits. Tiroir global complet (CV, Campus, Event, Community, Mobility, profil, notifications) reste à auditer et raccorder selon guards, non déclaré fini.
- B7.2 : /download réellement codée en Compose dans launcher, cas APK déjà installé et action Ouvrir JOBLY vers racine; comportement installation navigateur/PWA inchangé. Test route exacte, query refusée et ouverture launcher. Compteur code 4/117 (3,42%), deux routes partielles; qualification en attente.
- B2.2 durcissement : lecture JSON bornée mais intégrale, refus redirections maintenu; zone de formulaire récupération indépendante et header décoratif omis si hauteur insuffisante (clavier/paysage). Contrats et tests CI ajoutés. Ne pas déclarer résolution de tous critères d'accessibilité ni enveloppe persistante multi-routes.
- Aucun changement API, base, production ou fournisseur. CI nouvelle révision requise, puis preview isolée avec configuration de laboratoire et APK correspondant. 

---

# 10/12/2026 — B2.2, récupération native + corrections UI prompt maître

- B2.1 run 48587828567 (ed6a78c5) SUCCESS 3/3 (privacy, émulateur, APK); intégration hébergée non prouvée.
- Lecture exacte prompt maître sections E/G/I/J, lib/recovery-policy.ts, app/auth/recovery/page.tsx, app/api/auth/recovery/route.ts et lib/server-recovery.ts. Récupération native Compose FR en option sur client compatible et flag serveur/client activé : demande e-mail, mode identifiant/mot de passe, code fournisseur 6–10, nouveau mot de passe + confirmation sans ancien secret, renvoi, état serveur et réserve de révocation. Transport HTTPS direct vers API existante, sans redirection, cookie de preuve chiffrée limité à la requête récupération et mémoire, pas de stockage natif, aucun nouveau droit ni modification IAM. Tests contrat ajoutés. Retour Web conservé. Aucun test réel d'envoi/réinitialisation ni validation sur appareil physique exécuté.
- Header KYC : date/heure locale réelle, actualisée au premier plan; textes décoratifs omis si police >1,3, logo conservé; blocage retour connexion pendant soumission. Enveloppe récupération conserve la même instance du header entre étapes. Ne pas déclarer enveloppe persistante entre toutes routes KYC : encore ouverte. Invitation mail, cloche, zones visages, polices, autres langues, activation native, onboarding et OAuth ouverts.
- Compteur strict inchangé 3/117, deux routes partielles. B2 reste jaune. Aucune production, configuration secret, API ni DB modifiée; isolation preview toujours nécessaire. Prochain lot : qualification B2.2 et activation native + B3 drawer, puis couverture par page.

---

# 10/12/2026 — Reprise B2.1 : code ed6a78c53af019f005b0af68cccdf5aed4981cbd

- Campagne précédente 48585060548 : 3/3 SUCCESS, tests privacy, instrumentation émulateur, APK debug signé. 
- Nouvelle campagne [48587828567](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/48587828567), déclenchée par le commit de construction B2.1. Relevé exact : [{"name":"android-emulator-smoke","id":149299136278,"status":"in_progress","conclusion":null},{"name":"android-debug-build","id":149299136976,"status":"in_progress","conclusion":null},{"name":"privacy-tests","id":149299139182,"status":"completed","conclusion":"success"}]. Aucun résultat ultérieur présumé. 
- B2.1 : écran de connexion Compose en option explicite FR, hero existant, identifiant/mot de passe et préférence de session, même loginWithUsernamePassword et session-manager. Canal WebMessageListener dédié, frame principale, origine HTTPS exacte, URL racine autorisée, nonce, replyProxy lié au document; secret en mémoire vers le client JOBLY de confiance uniquement, pas de cache de session natif ni changement API/DB. Réserves de qualification et détails dans [NATIVE-IMMERSIVE-CONTINUITY.md](NATIVE-IMMERSIVE-CONTINUITY.md).
- Vercel : projet jobly-c0.6.5.1, preview historique da669d21 READY, aucun déploiement listé pour work/jobly-native-immersive-360-20261210 au contrôle. Métadonnées seules (sans déchiffrement) : les 4 variables Supabase de laboratoire sont spécifiques à e2e/recette; les variables communes couvrent aussi production. Ne PAS déployer ni tester IAM sur la nouvelle branche tant que l'isolation explicite des variables de laboratoire et l'origine du nouvel APK ne sont pas établies. Ne pas déplacer aveuglément e2e/recette, ne pas exposer secrets. Aucune production modifiée. 
- Compteur de migration stricte inchangé 3/117 (2,56%), / partiellement migrée. B2 jaune; 7e photo, autres formulaires KYC, OAuth/deep links et qualification E2E restent ouverts. Prochain mandat : isoler preview de cette branche, obtenir APK concordant, tester connexion réelle/erreurs/expiration/rôles/replay puis poursuivre les formulaires. 

---

# 10/12/2026 — Passe B2.1, connexion native optionnelle (qualification en attente)

- Base exacte b48db1c140ebf1fce8df55d2b8835291c28afec2. La campagne 48585060548 sur 6fc8d3be est vérifiée SUCCESS 3/3 : privacy-tests 149289129840, android-emulator-smoke 149289130803 et android-debug-build 149289131332, signature et artefacts APK debug. Aucun appareil physique.
- B2.1 : NativeLoginScreen.kt (Compose, identifiant 1–40, mot de passe masqué, choix de session, chargement et erreurs, hero réel). Accès explicite depuis écran login FR sur client hébergé compatible ; les autres langues, Google, activation, récupération et inscription gardent le parcours Web existant. Le launcher conserve une WebView unique ; MainActivity ajoute un canal dédié restreint à origine HTTPS exacte, frame principale, URL d'entrée et nonce, replyProxy lié au document ; aucun secret dans URL, logs, stockage natif ou evaluateJavascript. L'identifiant/mot de passe passent en mémoire vers le client de confiance, qui réutilise exactement loginWithUsernamePassword et session-manager, avec les mêmes politiques serveur et redirection. Ne pas déclarer ce canal équivalent à une session Android autonome. Pas de modification API/DB.
- Tests ajoutés (contrat d'origine/path/nonce, garde session, mot de passe masqué), pas encore exécutés. Le client preview historique ne contient pas encore la nouvelle négociation : qualification intégrée requiert un déploiement preview isolé de cette branche et APK concordant. Aucun déploiement production demandé. Ne pas augmenter le compteur de routes entièrement migrées : 3/117; racine partiellement migrée B2.1. La 7e photo mail et polices restent ouvertes. 
- Prochaines étapes : vérifier build/typecheck/instrumentation et test de bout en bout sur preview compatible (succès réel, identifiant/mot de passe incorrects, activation, annulation, absence de replay, redirection/rétablissement session, changement de document, navigation arrière et absence d'interception hors origine) ; finir enveloppe KYC persistante et autres formulaires, OAuth/deep links. Les 174/174 recettes historiques sont préservées mais ne qualifient pas cette nouvelle passe.

---

# 10/12/2026 — Refonte native immersive 360° : première passe de construction, B0/B1/B2/B3/B7

Mandat utilisateur : exécuter le prompt maître validé. Rôle directeur Distinguished Principal Android Native & Immersive Product Experience Architect. Branche de construction `work/jobly-native-immersive-360-20261210` créée sur 8a77bd8dee139c26b0d83a317a180e7ed655cd68 (qualification et handoff conservés), main 7d6b0411c2dc814f1b3ec88db9e660d8a912dfc2, divergence 358 commits vs 5, ancêtre 008e5a78. Comparaison inverse : main apporte Statut.md, prompt et sept PNG; prompt et sept PNG récupérés par blobs Git exacts, historique Statut qualifié préservé, aucun merge destructif. Dernier candidat backend  da669d21 READY, 174/174 recettes et 31/31 jobs historiques conservés, PAS une preuve de cette nouvelle UI. Aucun changement API/DB ni production.

## Réalisé
- 3254594a0535dcdaeccf4ff07af54cb26867e928 : registre `docs/design/native-route-register-20261210.json` généré à partir de l'arbre Git non tronqué 1972 entrées, 117 fichiers page et 217 handlers API, SHA source chacun, lot initial et statut. Répartition B2 7, B4 37, B5 15, B6 33, B7 25. Attribution initiale à affiner avec audit de contrats, pas encore matrice de parité complète. Trois routes codées Compose et 114 non migrées. 3/117 = 2,56% des routes codées en Compose dans cette passe (PAS qualification, ni couverture métier complète). Prompt original 115/210 sur ancien snapshot. Aucun écran protégé migré/aucun rôle perdu.
- B1 AlphaDesignSystem.kt : #FFFFFF/#FFD600/#0066FF/#081B33/#111827 et couleurs secondaires/sémantiques, thèmes fixes conformes au mandat, shapes, typo système existante (Plus Jakarta Sans et Inter non encore embarquées). `joblyColorScheme` partagé avec MainActivity pour barres et pont de palette sur origine de confiance. Ancien choix dynamic-first remplacé par charte validée, assertions dédiées renforcées sans supprimer les garde-fous d'origine. Catalogue, contrastes instrumentés, polices, parité Web/PWA restent à qualifier.
- B7 NativePublicPages.kt : privacy, terms, découvrir (vrai rendu Compose dans le launcher, pas un simple prototype); textes juridiques exacts 9 sections chacun et notes de réserve, logo officiel, liste adaptative, retour, routeur exact HTTPS same-origin sans query/fragment, fallback WebView pour autres routes. `MainActivity.kt` suit onPageStarted/doUpdateVisitedHistory et restaure état public, `AlphaNativeShell.kt` remplace le rendu de la WebView pour ces trois routes. Tests de texte, routes sûres et instrumentation launcher. Préserver les réserves juridiques existantes, ne pas déclarer conformité commerciale.
- ce81991e corrige assertion legacy dynamic palette dans jobly-alpha-candidate.test.mjs, conserve contrôle trusted origin. f31e136a configure CI sur branche dédiée, APK de cette branche pointe preview E2E https://jobly-c0651-b653hvn5s-portfolio-5555.vercel.app, autres branches gardent leur défaut. Tests d'inventaire et parité contenu.
- 7cf64fb5f73c24cb73cc62ad0513ca94b55b8875 : B3 limite 4 destinations principales mobile via primaryTabs; J’IA Talent, ATS Recruteur, Pilotage Admin restent accessibles via menu secondaire natif; rail large conserve toutes racines, 8 variantes de rôles, garde de navigation existante. Barre pilule. Pas de nouveau droit, pas de suppression de destinations. Drawer global et gestes avancés restent à faire.
- B2 socle visuel KYC `NativeAuthHero.kt` dans laboratoire debug JOBLY UI Alpha, pas encore connecté aux formulaires réels : six PNG approuvés embarqués exacts, scène 2 neutre car image appel téléphonique != mail; sept créneaux 5 s, 14 phrases FR, horloge monotone cycle 35 s, fondus 800 ms images, décalage 300 ms/350 ms textes, arrêt lifecycle. 41f8dfb2 fondu alpha sur chaque span, 1d3ad516 respect réduction mouvement OS. L'opacité .95 est une première valeur, pas mesure de diminution validée. FR seul dans ce composant, zones visages, date/heure/cloche, enveloppe KYC réelle, persistance, autres langues, photos optimisées, accessibilité et invitation mail restent à réaliser. Aucun faux formulaire, aucun secret collecté.
- Tests NativePublicPagesTest et NativeImmersiveContractsTest (routes exactes, launcher, quatre tabs et conservation de tous les roots, horloge).

## Preuves de qualification et corrections CI
Run 48584134320 : debug build SUCCESS; privacy FAIL sur assertion legacy dynamique (corrigée); émulateur FAIL avant exécution, Gradle ne trouve pas androidx.compose.ui:ui-test-junit4 sans version. 6fc8d3bea99fcdc14c5aed66c2a8535619a5384a ajoute BOM Compose au androidTestImplementation, pas de réduction d'assertion; nouvelle campagne déclenchée par push. Run 48584449864 après correction legacy : [{"name":"android-emulator-smoke","id":149286809773,"status":"in_progress","conclusion":null},{"name":"privacy-tests","id":149286810447,"status":"completed","conclusion":"success"},{"name":"android-debug-build","id":149286810567,"status":"completed","conclusion":"success"}]. Run 48584822177 après B2/B3 : privacy SUCCESS, build/émulateur en cours au relevé; 48584860238 après correction fondu/réduction motion en cours; SHA 6fc8d3be nouvelle campagne [{"id":48585060548,"status":"in_progress","conclusion":null}]. Ne pas déclarer dernière révision verte avant résultat exact. Aucun nouveau APK physique validé. Aucun déploiement Vercel ni promotion PROD effectué.

## Reprise prioritaire
1. Vérifier campagne SHA 6fc8d3be, logs build/instrumentation, corriger uniquement causes réelles. Contrôler 3 pages effectives, retours/historique/route externe, sécurité et charte; rendre captures anonymes si environnement permet. Ne pas réutiliser artefact de révision antérieure comme preuve finale.
2. B2 PRIORITAIRE : finir architecture d'identité native sans détourner IAM, transport API/owner/session sécurisé, relecture loginWithUsernamePassword /api/auth/username/login et session-manager. Préserver flags et OTP 6–10 fournisseur / 6 interne; OAuth navigateur/deep links, KYC, onboarding et reprise. Préparer vraie photo mail cohérente; aucune scène téléphone présentée comme réception email. Raccorder le hero persistant aux vrais écrans, puis migration page par page. Ne pas transférer secrets vers pont JS non contrôlé.
3. B3 finir drawer global, navigation typée et accessibilité, tests par rôle. B4 Talent, B5 Recruteur, B6 Partner/Institution/Mobility/Campus/Event/Community, B7 admin/public/legals restants en parallèle après socle identité, parité stricte par page. B8 offline/performances/i18n/sécurité; B9 contre-audit indépendant et release. 114 routes restantes; aucun vert anticipé.
4. Continuité originale qualifiée et handoff conservés. Ce chantier reste distinct des réserves externes OTP/Gmail/physique/Ultra précédentes. Aucun nouveau service payant ni production. [skip ci]

---

# JOBLY — Refonte native immersive 360° : reprise B0 / B1 / B7
Base qualifiée 8a77bd8dee139c26b0d83a317a180e7ed655cd68; main 7d6b0411c2dc814f1b3ec88db9e660d8a912dfc2, divergent 358/5, aucun merge aveugle. Reprise de 31/31 jobs et 174/174 assertions hébergées sur ancien candidat da669d21; aucune nouvelle qualification métier présumée. Branche work/jobly-native-immersive-360-20261210. Prompt maître et sept PNG copiés par SHA Git exact; photo téléphone 542c024e ne vaut pas invitation email. B0 inventaire source 117 pages et 217 API, 1972 entrées tree non tronqué; matrice JSON native-route-register-20261210.json. Attribution initiale lots {"B4":37,"B7":25,"B2":7,"B6":33,"B5":15}, contrats métier/roles/actions à auditer avant migration. B1 palette native fixe conforme mandat, mode dark, composants Compose existants et bridge palette alignés, système typographique existant conservé (polices demandées non embarquées), ancien test dynamic-first remplacé par assertion contractuelle explicite. B7 trois pages publiques Compose réellement codées et raccordées au vrai launcher (privacy, terms, découvrir), contenu juridique exact conservé y compris réserves, navigation retour, offline local, aucune modification API. 114 routes encore fallback à migrer. Test instrumenté launcher et contrôle routes, CI Android sur branche dédiée, APK cible preview E2E da669d21. Aucune production modifiée. Aucune page métier authentifiée déclarée native, ni aucune validation physique. B2 auth/KYC + photos : prochaine priorité, préserver tous flux V2 et ne jamais utiliser le téléphone comme email; B3 navigation quatre destinations et tiroir à migrer avec parité; B4–B6 et autres B7 restent à construire. B8/B9 à qualifier. Pas de vert avant logs CI et captures/recette.
