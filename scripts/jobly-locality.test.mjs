import assert from "node:assert/strict";
import {vacancyLocality as get} from "../supabase/functions/job-harvest-process/processor-logic.ts";
for(const [body,code,want] of [
 ["Lieu de travail : Lomé","TG","Lomé"],["Présentation\nLieu d’affectation : Douala, CM\nDossier","CM","Douala"],
 ["Duty station: Cape Town","ZA","Cape Town"],["Localisation : Nouakchott","MR","Nouakchott"],
 ["Ville du poste : Dakar","SN","Dakar"],["Siège social : Douala","CM",""],
 ["Lieu de travail : Douala, Dakar","CM",""],["Job location: Abuja","CM",""],
 ["Location: Dakar ou Thiès","SN",""],["Lieu : Dakar\nLieu : Thiès","SN",""],
 ["Lieu: Dakar, Sénégal","TG",""],["Location: hr@example.test","SN",""],
 ["Lieu du poste : Dakar 221","SN",""],["Location: Dakar","XX",""],["Location: unknown","CM",""],
 ["Entreprise basée à Douala","CM",""],["","CM",""]])assert.equal(get(body,code),want)
console.log("Locations · 17 cases passed")