# Jobly · Collecte des offres du 28 décembre 2026

Audit des définitions à `26f2e92591826a2c3d8407c45135319cb12ba2a1`, comparaison avec le tronc `177878a2c83ba30cb69a0fc07260a0f2e6ba6ebb` et des correctifs de branche jusqu’à `8f6c1d3f3b887e654425e7926a7f10688bc1b458`. Lecture du code et d’agrégats GitHub. Aucun déclenchement, déploiement, appel à une source, insertion, changement de droit ou prolongation de validité par cet audit.

## Constat opératoire

Le Cameroun est nommé dans 49 fiches. 27 sont actives, 19 découvertes dont 15 pour observation seule, 3 retirées. **Zéro clé camerounaise dans les 20 de la collecte GitHub par défaut**. Huit clés incluant CM ne font que passer dans les partitions indépendantes du processeur. Une file vide peut donc réussir sans avoir collecté. Le registre TypeScript, la table JobSource, les DiscoveryRun et les captures appartiennent à des circuits distincts. Rapprocher par clé canonique et URL normalisée avant tout rapprochement d’identités ou de droits.

Le registre africain couvre 54 pays par déclaration. Les 248 fiches comptent 113 actives et activées, 107 découvertes dont 101 en observation seule, 26 retirées, une bloquée et une inactive. 17 fiches sans URL, 11 exigeant rendu, 5 avec adaptateur structuré déclaré. Les statuts ne démontrent ni licence de redistribution ni succès technique. Les 20 clés par défaut recouvrent seulement 18 pays. Les 36 autres sont indiqués avec zéro dans la colonne collecte. Cela ne renseigne pas le volume issu d’autres canaux.

Objectif de 300 offres distinctes par pays et mois, soit 16 200 au total si chaque pays atteint sa cible. Compter une offre métier dédupliquée une fois dans le pays résolu, sur le mois de sa première publication valable. Écarter réimportations, doublons intersources, remises en ligne artificielles, brouillons et rejets. Publier en parallèle le stock visible après échéances et contrôles de diffusion. Une quantité inconnue reste nulle au sens SQL, jamais imputée à zéro. N’accepter aucune allocation de pays sur la seule boucle du collecteur.

## Planification et exécutions observées

| Définition GitHub | Cadence UTC déclarée | Exécutions programmées trouvées du 21 au 28/12, fenêtre de 7 jours | Portée |
|---|---|---|---|
| africa-shadow-crawl.yml | minute 17 toutes les 6 h | 19 succès | 54 codes demandés, intersection avec les 20 clés. Collecte, ingestion puis traitement intégré par 40, au plus 25 passes. |
| africa-harvest-processor.yml | minutes 7, 22, 37, 52 | 29 succès | 37 autres clés, cinq partitions, réclamation et traitement de la file existante. |
| job-offer-ai-normalizer.yml | minute 23 toutes les 2 h | 23 succès | Normalisation indépendante. Le résultat du workflow ne garantit aucun enrichissement individuel. |
| verify-source-registry.yml | 03 h 17 le premier jour du trimestre | hors fenêtre | Vérification du registre, sans production d’offres. |

Échantillon des exécutions GitHub de type schedule. Ces nombres ne prouvent pas le respect de chaque échéance. [Collecte 52240085205](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52240085205/job/161547312915), le 28/12 à 06 h 31 UTC, affiche 20 sources, 5 en échec, 671 expirations remontées, 214 insertions ou rafraîchissements. Les sept passes du processeur sélectionnent 254 lignes, en traitent 4 et mettent 250 en quarantaine. Les 4 créations font partie des 4 traitements. Une file antérieure peut participer aux 254, sans correspondance individuelle établie avec les 214. [Traitement 52282905111](https://github.com/kenzimayaka-glitch/Jobly/actions/runs/52282905111/job/161687283969) affiche zéro sélection sur la seule partition inspectée.

Le vercel.json du tronc déclare à 05 h l’ingestion directe, 05 h 30 la réindexation, 06 h la collecte et 06 h 30 le traitement de 40. git.deploymentEnabled vaut false. Ces déclarations ne prouvent aucune exécution ni le contenu déployé. Le collecteur public lib/jobSourceCollector.ts possède sa propre liste de 12 clés sans CM. Sept concordent exactement avec une clé active. La clé senjob correspond à un alias retiré du registre. Quatre ne concordent pas textuellement (jobivoire, jobs_ghana, jobberman_ghana, emploi_dakar). Vérifier les alias et les droits, sans activer de doublon. Le chemin ingest/sources écrit directement dans Job et le chemin harvest possède des écritures séparées. Ce dernier peut réinitialiser la découverte et les diagnostics, y compris lors d’une reprise. Ces chemins doivent être qualifiés indépendamment de la fonction Edge.

## Cycle d’une capture et correction

1. discover-jobs/shadow-crawl.ts résout les clés et les pays admissibles. La résolution de l’adresse, l’extraction, la fraîcheur et les contacts conditionnent la candidature à l’ingestion. Une autorisation d’observation n’autorise pas une publication.
2. job-harvest-ingest/harvest-core.ts valide clé, URL, titre, pays et fraîcheur. Le champ publication estimée emploie la première observation disponible. Les valeurs de date invalides ne doivent jamais se transformer en nouvelle durée de validité par réimport.
3. job-harvest-process/harvest-core.ts réclame les lignes et traite aussi les baux abandonnés. REQUIRED_CONTENT_MISSING couvre notamment description inférieure à 60 caractères ou identité absente. GENERIC_RECRUITMENT_LANDING exclut la page générique. COUNTRY_CODE_UNRESOLVED exclut les pays indéterminés, un lieu probant peut rectifier un pays de boucle. UNSUPPORTED_OPPORTUNITY_TYPE écarte les catégories inconnues. MISSING_PUBLICATION_AND_FALLBACK_DATE écarte une chronologie sans ancrage. Publication future en quarantaine, échéance ou fraîcheur dépassée en EXPIRED. MAX_PROCESS_ATTEMPTS après trois prises, dont les réussites si une capture est rouverte par erreur.
4. Une réussite écrit Job, puis JobOfferPipeline READY, puis PROCESSED. Ces écritures distinctes et les statuts de capture ne garantissent ni visibilité finale, ni éligibilité à la candidature, ni validation de la licence. Une capture en quarantaine peut déjà avoir un Job lié et actif. Préserver les contrôles de visibilité, d’échéance et de candidature.
5. L’ancien upsert sur sourceKey et sourceUrl remplaçait status par PENDING, discoveredAt et les deux objets de diagnostic, sans remettre à zéro attempts ou retirer jobId. Après trois réussites identiques, la réouverture expose la ligne à MAX_PROCESS_ATTEMPTS avant traitement. Le processeur réécrit alors lastError et processing. La reproduction synthétique établit cette possibilité, sans attribuer chaque ligne historique à cette cause.
6. Le correctif f1250971 compare les champs métier, ignore les horodatages techniques fluctuants, préserve les décisions terminales et baux, détecte les conflits d’insertion, borne à huit les lectures simultanées et conditionne l’écriture à id, statut, compteur et updatedAt. Les vraies révisions admises gardent la première découverte. Les anciens cas dégradés demandent une revue distincte sur les données autorisées. Aucun retraitement en masse.
7. L’URL existante de fne devient https://fnecm.org/offres après vérification déléguée. Aucun changement d’activation. MinaJobs ne gagne aucun droit par présence dans une partition.

## Planificateur proposé et limites

scripts/jobly-harvest-plan.mjs prépare uniquement des réservations. Une politique documentée par source, assortie de pays autorisés, référence et date limite d’approbation, intervalle et quota journalier UTC, est obligatoire. Seules les sources HTTPS actives HTTP sans rendu ni observation seule sont candidates. La rotation privilégie les clés et pays les moins récemment servis. Au plus 20 couples par passage, une réservation par source. Une erreur temporise une heure puis deux, sous réserve d’un délai fournisseur plus long. À trois échecs la source attend revue. Alertes pour absence de résultat depuis 24 heures, source non autorisée ou inactive, bail à examiner et reprises épuisées.

L’adaptateur scripts/jobly-harvest-ledger.mjs réserve un couple avant l’appel, puis enregistre son résultat même en échec. Il exige un dossier POSIX privé persistant et partagé par tous les rédacteurs autorisés, avec renommage atomique et verrou exclusif. Ne jamais initialiser automatiquement en CI éphémère. L’initialisation explicite refuse un fichier existant. En cas de verrou abandonné ou de bail en cours, rapprocher l’exécution précédente avant intervention. Le refus d’un résultat périmé et d’un recul d’horloge protège les compteurs. Transmettre **chaque couple séparément** pour éviter un produit cartésien de clés et de pays. Les quotas sont des passages, les limites de requêtes et de pagination du fournisseur restent à appliquer dans chaque adaptateur. La politique, le provisionnement du stockage durable, les validations des droits, les alertes opérationnelles et l’intégration du plan à une exécution autorisée restent à établir. Aucun workflow modifié.

Contrôles hors réseau préparés pour GitHub Actions Jobly, avec Node 22.13+ et Deno. Les corps de test exécutés dans V8 donnent 16 assertions de recapture et 15 de planification et 11 de registre de réservations sur un système de fichiers simulé. La qualification CI native appartient au pilote.

```sh
node scripts/jobly-recapture.test.mjs
node scripts/jobly-harvest-plan.test.mjs
node scripts/jobly-harvest-ledger.test.mjs
node --experimental-strip-types scripts/jobly-harvest-coverage.mjs
deno check supabase/functions/job-harvest-ingest/harvest-core.ts
```

## Couverture déclarative par pays

Une source multinationale peut figurer dans plusieurs lignes. Le traitement séparé ne collecte pas de nouvelles offres.

| Pays | Actives | Observation seule | Collecte GitHub | Traitement séparé |
|---|---:|---:|---:|---:|
| CM | 27 | 15 | 0 | 8 |
| DZ | 17 | 11 | 0 | 3 |
| EG | 16 | 13 | 0 | 3 |
| LY | 15 | 9 | 0 | 3 |
| MA | 17 | 24 | 0 | 3 |
| MR | 16 | 10 | 1 | 3 |
| TN | 17 | 11 | 0 | 3 |
| BJ | 20 | 17 | 2 | 3 |
| BF | 17 | 15 | 1 | 3 |
| CV | 16 | 8 | 1 | 3 |
| CI | 22 | 16 | 0 | 4 |
| GM | 15 | 9 | 0 | 3 |
| GH | 20 | 14 | 0 | 6 |
| GN | 17 | 13 | 0 | 3 |
| GW | 15 | 12 | 0 | 3 |
| LR | 17 | 11 | 1 | 3 |
| ML | 17 | 15 | 0 | 3 |
| NE | 17 | 12 | 1 | 3 |
| NG | 23 | 19 | 1 | 5 |
| SN | 21 | 16 | 1 | 4 |
| SL | 18 | 10 | 1 | 4 |
| TG | 18 | 16 | 1 | 3 |
| CF | 19 | 10 | 0 | 5 |
| TD | 19 | 10 | 0 | 5 |
| CG | 17 | 10 | 0 | 3 |
| CD | 25 | 11 | 1 | 8 |
| GQ | 15 | 8 | 0 | 3 |
| GA | 17 | 12 | 0 | 3 |
| ST | 17 | 0 | 0 | 3 |
| BI | 20 | 11 | 0 | 5 |
| AO | 14 | 11 | 0 | 3 |
| KE | 22 | 19 | 1 | 7 |
| UG | 20 | 18 | 0 | 6 |
| TZ | 19 | 16 | 1 | 4 |
| RW | 18 | 14 | 0 | 4 |
| ET | 18 | 16 | 0 | 3 |
| DJ | 16 | 10 | 0 | 3 |
| ER | 16 | 9 | 0 | 3 |
| SO | 16 | 10 | 0 | 3 |
| SS | 16 | 12 | 0 | 3 |
| SD | 15 | 10 | 0 | 3 |
| KM | 15 | 9 | 0 | 3 |
| MG | 15 | 11 | 0 | 4 |
| MU | 15 | 10 | 0 | 3 |
| SC | 15 | 9 | 0 | 3 |
| ZA | 22 | 18 | 2 | 6 |
| ZM | 17 | 14 | 1 | 4 |
| ZW | 17 | 10 | 1 | 4 |
| MW | 15 | 12 | 0 | 3 |
| MZ | 17 | 10 | 1 | 3 |
| NA | 17 | 9 | 0 | 4 |
| BW | 16 | 9 | 1 | 3 |
| SZ | 15 | 8 | 0 | 3 |
| LS | 15 | 8 | 0 | 4 |

## Réconciliation exhaustive des clés

Cameroun en premier, puis autres clés. La colonne Vercel indique une correspondance textuelle uniquement. R désigne un rendu requis, O une autorisation d’observation seule. AF54 regroupe les 54 pays de la table.

| Clé | Pays | Statut | Mode | Collecte | Traitement séparé | Vercel |
|---|---|---|---|---|---|---|
| affutjob | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | discovered O | http | — | — | — |
| africa_jobline | AF54 | active | http | — | — | — |
| africajobconnect | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | discovered O | http | — | — | — |
| african_union_jobs | AF54 | discovered | http R | — | — | — |
| africarrieres | AF54 | active | http | — | oui | — |
| africatalents | DZ BJ BW BF BI CM CF CG CD CI EG ET GA GH GN KE LR MW ML MA MR NA NE NG UG RW SN SL SD SS TZ TD TG TN ZM ZW ZA | discovered O | http | — | — | — |
| africawork | DZ BJ BW BF BI CM CF TD CG CD CI EG ET GA GH GN KE LR MW ML MR MA MZ NA NE NG RW SN SL ZA TZ TG TN UG ZM ZW | active | http | — | — | — |
| afriquejob | AF54 | active | http | — | — | — |
| alerte_emploi | BF CM CI ML SN TG | discovered O | http | — | — | — |
| chantierpro | BJ BF CM CI GA MG MA NG SN TG | discovered O | http | — | — | — |
| devex | AF54 | active | http | — | — | — |
| devnetjobs | AF54 | active | http | — | — | — |
| diaspojob | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | retired | http sans URL | — | — | — |
| emploi_cm | CM | active | http | — | — | — |
| emplois_cameroun | CM | active | http | — | oui | — |
| fne | CM | active | http | — | — | — |
| freshtalent | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | discovered O | http | — | — | — |
| glassdoor | AF54 | discovered | browser R | — | — | — |
| idealists | AF54 | active | http | — | — | — |
| impactpool | CM | active | http | — | — | — |
| indeed | AF54 | discovered | browser R | — | — | — |
| infosconcourseducation | CM | active | api | — | oui | — |
| jobaa | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | discovered O | http | — | — | — |
| jobafrik | CM SN CI TN | active | http | — | — | — |
| jobfolio_africa | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | retired | http sans URL | — | — | — |
| jobincamer | CM | active | http | — | oui | — |
| jobinfocamer | CM | active | http | — | oui | — |
| jobinfocamer_extra | CM | discovered O | http | — | — | — |
| jobiro | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | discovered O | http | — | — | — |
| jobra | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | discovered O | http | — | — | — |
| jobsonline_africa | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | discovered O | http | — | — | — |
| jobspipe_cm | CM | active | api | — | — | — |
| jooble_cm | CM | active | api | — | — | — |
| linkedin | AF54 | discovered | browser R | — | — | — |
| mapage_africa | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | retired | http | — | — | — |
| mapage_africa_jobs | AF54 | active | http | — | — | — |
| marcheemploi | BJ CM CI SN TG | discovered O | http | — | — | — |
| minajobs_rss | CM | active | rss | — | oui | — |
| njorku_jobs | CM NG | active | http | — | — | — |
| quicktojobs | NG ZA KE GH CM UG TZ EG MA | discovered O | http | — | — | — |
| reliefweb | CM | active | http | — | — | — |
| taf4all | CM MG CI SN ZM ZA KE NG GA BJ BF GN TZ MW ML UG TD CF CG GH NE MZ SL LR DJ | discovered O | http | — | — | — |
| techmap_cm | CM | active | api | — | — | — |
| un_careers | AF54 | active | http R | — | — | — |
| undp_jobs | AF54 | active | http R | — | — | — |
| unicef_jobs | AF54 | active | http R | — | — | — |
| unjobnet | AF54 | active | http | — | oui | — |
| unjobs | CM | active | http | — | oui | — |
| vueradar | DZ EG LY MA MR TN AO BJ BF BW BI CV CM CF TD KM CG CD CI DJ GQ ER ET GA GM GH GN GW KE LS LR MG MW ML MZ NA NE NG RW SN SC SL SO SS ZA SD SZ TZ TG UG ZM ZW MU | discovered O | http | — | — | — |
| acfpe_cf | CF | active | http | — | — | — |
| acpe_cg | CG | active | http | — | — | — |
| africatalents_cg | CG | inactive | http | — | — | — |
| ajar_cd | CD | active | http | — | oui | — |
| ajira_mwananchi | TZ | retired | http sans URL | — | — | — |
| ajira_portal | TZ | active | http | oui | — | — |
| ajirazone | TZ | retired | http sans URL | — | — | — |
| ajirika | KE TZ UG RW | retired | http | — | — | — |
| ajirika_east | KE TZ UG RW | active | http | — | oui | — |
| akilibrain | TZ KE UG RW ET SO BI SS CD | discovered O | http | — | — | — |
| allojob | MA | discovered O | http | — | — | — |
| alwadifa_maroc | MA | discovered O | http | — | — | — |
| anpe_bf | BF | active | http | oui | — | — |
| anpe_bj | BJ | active | http | oui | — | — |
| anpe_ne | NE | active | http | oui | — | — |
| anpetogo | TG | active | http | oui | — | — |
| banguiconnect | CF | active | http | — | oui | — |
| bayt_africa | DZ EG LY MA TN | active | http | — | — | — |
| beta_mauritania | MR | active | http | oui | — | — |
| bghit_nekhdem | MA | discovered O | http | — | — | — |
| binasmart | ET | discovered O | http | — | — | — |
| bizcommunity | ZA | discovered O | http | — | — | — |
| botswana_mof_recruitment | BW | active | http | oui | — | — |
| brightermonday_ke | KE | active | http | — | oui | — |
| brightermonday_ug | UG | active | http | — | oui | — |
| burundijobs | BI | active | http | — | oui | — |
| careerjunction | ZA | active | http | — | — | — |
| careers_in_africa | GH NG LR | discovered O | http | — | — | — |
| careers_portal | ZA | discovered O | http | — | — | — |
| careers_sl | SL | active | http | — | oui | oui |
| careers24 | ZA | discovered O | http | — | — | — |
| cawa_group_west | BF BJ CI GN GW ML MR SN TG | discovered O | http | — | — | — |
| center_board | UG | retired | http sans URL | — | — | — |
| clbk | UG | discovered O | http | — | — | — |
| coincarriere | MA | discovered O | http | — | — | — |
| comores_emploi | KM | discovered O | http | — | — | — |
| congojob_cd | CD | active | http | — | oui | — |
| corporate_staffing | KE | discovered O | http | — | — | — |
| cv_people_africa | ZA | retired | http sans URL | — | — | — |
| digijob_guinee | GN | discovered O | http | — | — | — |
| dreamjob_ma | MA | discovered O | http | — | — | — |
| eafrica_connect | BI CD KE RW SS TZ UG | discovered O | http | — | — | — |
| eastworka | KE UG TZ RW ET BI CD SO SC DJ SS MU KM ER | active | http | — | — | — |
| ecowas_careers | BJ CV CI GM GH GN GW LR NG SN SL TG | active | http | — | — | — |
| edmatch | TG | discovered O | http | — | — | — |
| educarriere_ci | CI | active | http | — | — | — |
| ejobs | MA | discovered O | http | — | — | — |
| emploi_benin | BJ | discovered O | http | — | — | — |
| emploi_burkina | BF | discovered O | http | — | — | — |
| emploi_cd | CD | active | http | — | — | — |
| emploi_cf | CF | active | http | — | — | — |
| emploi_cg | CG | active | http | — | — | — |
| emploi_ci | CI | active | http | — | — | — |
| emploi_ga | GA | active | http | — | — | — |
| emploi_gw | GW | discovered O | http | — | — | — |
| emploi_ma | MA | active | http | — | — | — |
| emploi_mali | ML | discovered O | http | — | — | — |
| emploi_ml | ML | discovered O | http | — | — | — |
| emploi_td | TD | active | http | — | — | — |
| emploidakar_sn | SN | active | http | — | oui | — |
| emploiscongo_cd | CD | active | http | — | oui | — |
| employdakar | SN | retired | http | — | — | — |
| emprego_ao | AO | discovered O | http | — | — | — |
| essa_sa | ZA | active | http | oui | — | — |
| ethiojobs | ET | active | http | — | — | — |
| ethiopian_reporter_jobs | ET | discovered O | http | — | — | — |
| ezega | ET | retired | http sans URL | — | — | — |
| fadicy | TZ | discovered O | http | — | — | — |
| fne_west | BJ BF CV CI GM GH GN GW LR ML NE NG SN SL TG | retired | unknown sans URL | — | — | — |
| forasna | EG | discovered O | http | — | — | — |
| freerecruit | ZA | discovered O | http | — | — | — |
| fuzu | KE NG UG | active | http | — | oui | — |
| get_hired_ghana | GH | retired | http sans URL | — | — | — |
| go_zambia_jobs | ZM | discovered O | http | — | — | — |
| goafricajobs | ZA ZM NA ZW | active | http | — | oui | — |
| gouv_bj_emploi | BJ | active | http | — | — | — |
| government_lesotho_jobs | LS | retired | http | — | — | — |
| gradjobber | NG | discovered O | http | — | — | — |
| graduates24 | ZA | retired | http sans URL | — | — | — |
| great_uganda_jobs | UG | discovered O | http | — | — | — |
| great_zambia_jobs | ZM | discovered O | http | — | — | — |
| hellojob_mu | MU | discovered O | http | — | — | — |
| hire_rung | GH | discovered O | http | — | — | — |
| hornjobs | ET SO SS SD KE UG DJ ER | discovered O | http | — | — | — |
| hotalents | MA | discovered O | http | — | — | — |
| hotnigerianjobs | NG | active | http | — | — | oui |
| hr_paddy | NG GH KE ZA | blocked | http | — | — | — |
| hrjobs_liberia | LR | active | http | oui | — | oui |
| iefp_cv | CV | active | http | oui | — | — |
| impactpool_africa | DZ EG LY MA MR TN BJ BF CV CI GM GH GN GW LR ML NE NG SN SL TG CF TD CG CD GQ GA ST BI AO KE UG TZ RW ET DJ ER SO SS SD KM MG MU SC ZA ZM ZW MW MZ NA BW SZ LS | active | http | — | — | — |
| inep_mozambique | MZ | active | http | oui | — | — |
| job_adverts_uganda | UG | discovered O | http | — | — | — |
| jobartis | AO | discovered O | http | — | — | — |
| jobartis_ao | AO | discovered O | http | — | — | — |
| jobberman | NG | retired | http | — | — | — |
| jobberman_gh | GH | active | http | — | oui | — |
| jobberman_ng | NG | active | http | — | oui | oui |
| jobbissau | GW | discovered O | http | — | — | — |
| jobcomgh | GH | active | http | — | oui | — |
| jobguinee | GN | discovered O | http | — | — | — |
| jobgurus | NG | discovered O | http | — | — | — |
| jobivoire_ci | CI | active | http | — | oui | — |
| jobmada | MG | discovered O | http | — | — | — |
| jobmail | ZA | discovered O | http | — | — | — |
| jobo_sc | SC | discovered O | http | — | — | — |
| jobs_eswatini | SZ | active | http R | — | — | — |
| jobs_gov_so | SO | discovered | http R | — | — | — |
| jobs_in_rwanda_ai | RW | discovered O | http | — | — | — |
| jobs_ma | MA | retired | http sans URL | — | — | — |
| jobs_zambia | ZM | retired | http sans URL | — | — | — |
| jobsearch_gm | GM | discovered O | http | — | — | — |
| jobsethiopia | ET | discovered O | http | — | — | — |
| jobsinnigeria | NG | discovered O | http | — | — | — |
| jobstark | NG | discovered O | http | — | — | — |
| jobweb_ethiopia | ET | discovered O | http | — | — | — |
| jobweb_ghana | GH | active | http | — | oui | oui |
| jobweb_kenya | KE | discovered O | http | — | — | — |
| jobweb_rwanda | RW | discovered O | http | — | — | — |
| jobweb_uganda | UG | discovered O | http | — | — | — |
| jobweb_zambia | ZM | discovered O | http | — | — | — |
| kazi_pamoja | BI DJ CD ER ET KE RW SO SS SD TZ UG | active | http | — | — | — |
| kaziqo_cd | CD | active | http | — | oui | — |
| kenya_psc_jobs | KE | active | http | oui | — | — |
| kezir_st | ST | active | http | — | — | — |
| kigali_today_jobs | RW | retired | http sans URL | — | — | — |
| kivuhub | CD | active | http | — | — | — |
| ktzemploi_cf | CF | active | http | — | oui | — |
| leep_jobs_ng | NG | discovered O | http | — | — | — |
| lesotho_gov_jobs | LS | active | http | — | oui | — |
| linkbase | KE | discovered O | http | — | — | — |
| lmis_sl | SL | active | http | oui | — | — |
| mae_bi | BI | active | http | — | oui | — |
| malawi_education_recruitment | MW | discovered O | http | — | — | — |
| malawi_health_opportunities | MW | discovered O | http | — | — | — |
| malijob | ML | active | http | — | — | oui |
| marocannonces | MA | discovered O | http | — | — | — |
| mintravail_gq | GQ | active | http | — | — | — |
| mmo_emprego | MZ | discovered O | http | — | — | — |
| moncallcenter | MA | discovered O | http | — | — | — |
| mozambique_incm_recruitment | MZ | discovered | http R | — | — | — |
| mshahara | TZ | discovered O | http | — | — | — |
| myjob_mu | MU | discovered O | http | — | — | — |
| myjobmag | NG | retired | http | — | — | — |
| myjobmag_ng | NG | active | http | — | — | oui |
| myjobsinkenya | KE | discovered O | http | — | — | — |
| mzansi_jobs | ZA | discovered O | http | — | — | — |
| namibia_moj_vacancies | NA | active | http | — | — | — |
| nelex_ng | NG | active | http | oui | — | — |
| ngcareers | NG | retired | http sans URL | — | — | — |
| novojob | DZ BJ CI MA SN TG | discovered O | http | — | — | — |
| ntchito | ZM | discovered O | http | — | — | — |
| offerzen | ZA | discovered O | http | — | — | — |
| onape_td | TD | active | http | — | oui | — |
| onem_app_cd | CD | active | http | oui | — | — |
| onem_cd | CD | active | http | — | oui | — |
| opportafrik_ne | NE | discovered O | http | — | — | — |
| oppz_zambia_jobs | ZM | active | http | oui | — | — |
| paeej_bi | BI | active | http | — | — | — |
| pe_stp | ST | active | http | — | — | — |
| plegma | GH | discovered O | http | — | — | — |
| pnet | ZA | active | http | — | oui | — |
| pnpe_ga_offers | GA | discovered O | http | — | — | — |
| portal_juventude_mz | MZ | active | http | — | — | — |
| quadife_st | ST | active | http | — | — | — |
| recruitfinds | KE | discovered O | http | — | — | — |
| recruteo_mg | MG | active | http | — | oui | — |
| rekrute | MA | discovered O | http | — | — | — |
| reliefweb_africa | DZ EG LY MA MR TN BJ BF CV CI GM GH GN GW LR ML NE NG SN SL TG CF TD CG CD GQ GA ST BI AO KE UG TZ RW ET DJ ER SO SS SD KM MG MU SC ZA ZM ZW MW MZ NA BW SZ LS | active | http | — | — | — |
| sa_career_hub | ZA | retired | http | — | — | — |
| senjob | SN CI BF ML NE GN TG BJ | retired | http | — | — | oui |
| senjob_sn | SN | active | http | oui | — | — |
| senjob_west | SN CI BF ML NE GN TG BJ | active | http | — | — | — |
| sercanto_za | ZA | active | http | — | — | — |
| sica_anpe_bj | BJ | active | browser R | oui | — | — |
| south_africa_gov_jobs | ZA | active | http | oui | — | — |
| synergieplus_bj | BJ | discovered O | http | — | — | — |
| tanitjobs | TN | discovered O | http | — | — | — |
| tanqeeb | DZ EG LY MA TN | discovered O | http | — | — | — |
| tchad_emploi | TD | active | http | — | oui | — |
| tchadjobs | TD | active | http | — | — | — |
| todasvagas | AO CV GW MZ ST | retired | http sans URL | — | — | — |
| travail_ga | GA | active | http | — | — | — |
| triemploi_dz | DZ | active | http | — | — | — |
| uemoa_careers | BJ BF CI GW ML NE SN TG | discovered O | http | — | — | — |
| umurimo | RW | discovered O | http | — | — | — |
| unjobs_africa | DZ EG LY MA MR TN BJ BF CV CI GM GH GN GW LR ML NE NG SN SL TG CF TD CG CD GQ GA ST BI AO KE UG TZ RW ET DJ ER SO SS SD KM MG MU SC ZA ZM ZW MW MZ NA BW SZ LS | active | http | — | oui | — |
| vacancymail | ZW | discovered O | http | — | — | — |
| vacancyupdate_za | ZA | active | http | — | oui | — |
| wetech | MA | discovered O | http | — | — | — |
| work_in_africa | CI SN GH NG | retired | http | — | — | — |
| work_in_edo | NG | retired | http sans URL | — | — | — |
| work_ke | KE | active | http | — | oui | — |
| work_tz | TZ | discovered O | http | — | — | — |
| workinafrica_ci | CI SN GH NG | active | http | — | — | — |
| worklink_ethiopia | ET | discovered O | http | — | — | — |
| wuzzuf | EG | discovered O | http | — | — | — |
| xoooth | NG | discovered O | http | — | — | — |
| zambia_jobs_today | ZM | retired | http sans URL | — | — | — |
| zimbabwe_psc_erecruitment | ZW | active | http | oui | — | — |


## Contrôles de diffusion du 28 décembre au soir

[Flux du Sud-Soudan, ciblage Kenya à distance et restrictions de diffusion](../sources/JOBLY-AFRIQUE-54.md). Sondes isolées sur les seuls flux explicitement offerts. JubaJobs SS a fourni 13 lignes à vérifier sur 20. Le RSS RemoWork KE a fourni 100 clés de route distinctes. Sur l’échantillon public de cinq lignes du flux AjiraPlex KE, une seule précise la ville. Les quatre autres donnent seulement le pays. Ni la provenance employeur, ni la première publication, ni l’admissibilité à la republication intégrale ne sont déduites de ces nombres. Pas de promotion automatique dans le registre actif. Le service déployé reste inchangé.

**Rectification de portée.** La lecture des règles de correspondance des robots a invalidé l’usage automatique des URL de flux comportant des paramètres chez RemoWork. Voir la [décision de collecte et la revue Cameroun](../sources/JOBLY-AFRIQUE-54.md). Les mesures antérieures ne valent pas droit de réutilisation. Aucune alimentation avec ces réponses.

L’[extension déployée ultérieurement](JOBLY-CATALOGUE-PRODUCTION-20261228.md) concerne exclusivement les rubriques et le flux général sans paramètres. Elle ne transforme pas les contrôles précédents en alimentation du stock local.
