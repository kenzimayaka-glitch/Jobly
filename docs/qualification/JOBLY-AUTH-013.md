# Jobly Android 0.1.12 · code 13 signé · 28 décembre 2026

**Version retenue pour la distribution sous réserve de clôture des conditions externes.** Cette version corrige l’ouverture involontaire du clavier qui masquait la photographie et les commandes au lancement du code 12. Aucune diffusion anonyme. Ne pas distribuer le code 12.

[APK privé sur GitHub](https://github.com/kenzimayaka-glitch/Jobly/releases/download/untagged-3172ea3f4136f62a249f/Jobly-0.1.12-13-Public.apk) · [Fiche GitHub](https://github.com/kenzimayaka-glitch/Jobly/releases/tag/untagged-3172ea3f4136f62a249f) · [Contrôle éditeur et mise à niveau](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52313534658/job/161789851316)

| Élément | Résultat |
|---|---|
| Fichier | `Jobly-0.1.12-13-Public.apk` |
| Identité | com.jobly.android · 0.1.12 (13) · minSdk 24 · targetSdk 36 |
| Actif | 958929810 · 18998546 octets · brouillon privé 500978508 |
| SHA-256 APK | `043141b789e5de1c0618105fba20487557d6d9a5fa6545c85af0f6d97e137725` |
| Certificat historique SHA-256 | `0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a` |
| Source compilée | [552e6fb02daf4089add0bc3260edd0c87880129b](https://github.com/kenzimayaka-glitch/Jobly/commit/552e6fb02daf4089add0bc3260edd0c87880129b) |
| Réservation du brouillon | [5e589b250908987c5625bab2478b33bb46625ce7](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52313428773) |
| Workflow éditeur | [96fcf3c00651acae85ad0b9a16b8e55749c7d6fc](https://github.com/kenzimayaka-glitch/Jobly/blob/96fcf3c00651acae85ad0b9a16b8e55749c7d6fc/.github/workflows/jobly-publisher-013.yml) |

## Vérifications de la remise

Le canal éditeur Jobly a reconstruit la source épinglée et exigé le SHA-256 préqualifié avant la signature. Un seul signataire, certificat historique, v2 et v3 valides et v2 contrôlée sur API 26. Les 219 entrées du contenu correspondent au fichier non signé. Manifeste, version, permissions de l’édition Public, alignement et quatre ABI contrôlés. L’édition Marchand dédiée aux terminaux SMS reste distincte.

La CI a téléchargé l’actif privé après dépôt et l’a comparé octet par octet. Le registre GitHub indique la même taille et la même empreinte. La copie installée sur émulateur Android 15 est également identique. L’accès anonyme a été refusé lors de l’archivage.

Le prédécesseur authentifié est le code 12 de SHA-256 `97a7329700499338f9508231ca5c8be19f3e6b279a1b8a0bc22ac444d5128fe9`. Sur l’émulateur isolé, le banc a sélectionné le mode sombre et l’anglais, puis appliqué la mise à niveau avec `adb install -r`, sans effacement ni désinstallation. Même UID et mêmes préférences après relance. L’adresse mail et le bouton Google sont présents et le clavier est fermé. Aucun dossier de candidat réel n’a servi de témoin.

## Périmètre de la reprise

La décision de Mayak autorise la signature du correctif déjà qualifié. Le code 12 reste hors distribution. Cette remise le remplace pour la recette physique. Le [journal précédent](JOBLY-AUTH-012.md) conserve la chronologie et les réserves du 12 au moment de sa clôture. Sa demande d’autorisation de signature du code 13 est satisfaite.

La [source compilée](https://github.com/kenzimayaka-glitch/Jobly/tree/552e6fb02daf4089add0bc3260edd0c87880129b) est strictement celle du lancement corrigé. Le manifeste applique `stateHidden|adjustResize` à JoblyDeskActivity. La version optimisée de la [préqualification](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52309621086) et les deux jobs du [banc Android 8 et 15](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52311073045) partagent l’empreinte avant signature `3bbebba7bd8d668a307871d000e7fef977fa18a0200615736e49a9c7ce854b81`. Les 117 contrôles de navigation, les 24 saisies et collages et les 12 contrôles du second Retour restent acquis. Sur chaque AVD, le lancement tactile a laissé visibles dix commandes et deux champs avec le clavier fermé. Les deux runs ont été relus sans être relancés. Le changement ne modifie ni l’identité des comptes, ni les rôles, ni les fournisseurs.

## Kit de remise privé

[Kit autonome vérifié](https://github.com/kenzimayaka-glitch/NAXA-Android-Recette/tree/b3c476c04990f9ed34285e95a3321c8e9d86c291/recettes/jobly/0.1.12-13) · [Reconstitution CI Jobly](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52317541573)

- Révision à épingler par le pilote `b3c476c04990f9ed34285e95a3321c8e9d86c291`. L’action d’installation est inactive. Elle exige le verrou du pilote et contrôle l’appareil, les versions et le certificat avant toute mise à niveau. Aucune installation lancée par cette campagne.
- Charge utile `fb85891ee418bd5bd20599e54d783819851597da`. Les deux APK ont été authentifiés par la CI. Le manifeste et les 37 empreintes de fragments, dont le dernier de 124178 octets, ont été comparés au calcul de la CI. Seuls les fragments 006 et 036 ont changé. Les 35 autres réutilisent les objets Git privés. Le brouillon temporaire de transfert des différences a été supprimé. Une relecture des 37 fichiers du dépôt privé et leur concaténation ont reproduit les 18998546 octets et le SHA-256 de l’actif signé. La révision finale ajoute le guide sans modifier les fragments, le manifeste ni les scripts.
- SHA-256 du manifeste `75433178362ddc5ccc09732620b4424e3583a60a970d5f0ac7210e62224087ea`
- SHA-256 de honor.cjs `8938d675b87824910913d8bda5c28d49043727f4b8f8ce9209fb7b2131447387`
- Le [premier job d’archivage Windows](https://github.com/kenzimayaka-glitch/NAXA-Android-Recette/actions/runs/52314597056) était encore en file à la clôture. Il n’exécute aucune commande ADB. Son workflow et ses fichiers de transfert ont été retirés de la branche, aucune enveloppe ne lui a été fournie. L’annulation sur GitHub n’était pas disponible dans le connecteur et l’accès au site par navigateur a été bloqué. Ce job ne fait pas partie des preuves, il peut être annulé sans affecter la remise. Aucun résultat de recette physique n’est revendiqué.

## Périmètre externe

- Google. Le service Auth Jobly répond et le projet Supabase est actif. Le [contrôle complémentaire](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52313942011) a obtenu HTTP 302 vers Google avec le callback serveur attendu et sans périmètre Gmail. La destination du retour après consentement est opaque. Le connecteur ne donne pas accès à la liste des retours autorisés. Aucun appel à Google ni compte testé. Dans [URL Configuration](https://supabase.com/dashboard/project/mpoyaegtwtmhookdzqdy/auth/url-configuration), vérifier que le retour `com.jobly.android://oauth/callback?state=*` est couvert pour la valeur dynamique de 43 caractères. Dans [Google sur Supabase](https://supabase.com/dashboard/project/mpoyaegtwtmhookdzqdy/auth/providers) et [le client OAuth](https://console.cloud.google.com/auth/clients), confirmer la concordance du client et de `https://mpoyaegtwtmhookdzqdy.supabase.co/auth/v1/callback`. La dernière vérification requiert un compte de recette autorisé et la constatation du retour jusqu’à une session Jobly, y compris l’annulation. Les tests précédents sur doublure restent distincts.
- J-075. Les articles 6 et 9 de la [politique actuelle](https://jobly-c0651.vercel.app/legal/privacy) et la recherche dans cinq documents Jobly disponibles ne fournissent pas l’ensemble des mentions validées. L’exploitant doit confirmer sa dénomination légale, son adresse professionnelle, le courriel de confidentialité publiable et les durées ou critères de conservation serveur par finalité (comptes, CV et candidatures, communications, pièces comptables et journaux). L’adresse d’exemple d’une annonce ne constitue pas un contact légal. Les sept jours du cache local ne valent pas durée de conservation serveur. Intégrer ensuite les mentions dans les textes Web et embarqués, contrôler les consentements et signer la révision correspondante. Les CGU J-076 restent validées.
- Vercel est conservé. Avant exploitation commerciale, le titulaire doit confirmer une formule autorisant cet usage, [Hobby](https://vercel.com/docs/plans/hobby) étant réservé à un usage personnel non commercial. Les validations externes antérieures, notamment la réception réelle des preuves des fournisseurs, restent distinctes. Aucun frais ni envoi de SMS, paiement ou notification. Aucun accès au Honor. Le pilote conserve la décision de lancement physique.
