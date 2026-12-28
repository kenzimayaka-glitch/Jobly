import {test} from "node:test";
import assert from "node:assert/strict";
import {assess,localRegion,pages,uniqueKey} from "./jobly-cm-reconciliation.mjs";
const now=Date.parse("2026-12-28T22:00:00Z");
const f={source:"fne",country:"CM",lang:"fr",title:"Commercial",sector:"VENTE",kind:"EMPLOI",remote:false,
 contract:"CDD",url:"https://fnecm.org/offre/NET-OE-2026-009458",facts:"Lieu de travail Bonanjo, Douala Salaire Date de dépôt 23 décembre 2026 Date de validité 04 janvier 2027"};
const m={...f,source:"minajobs",title:"Développement",contract:"FULL_TIME",sector:"IT",location:"Douala, Littoral",
 url:"https://cm.minajobs.net/emplois/02-integrateurs-developpeurs-full-stack-the-best-group-tbg-douala-51796",
 published:"17 décembre 2026",deadline:"3 janvier 2027"};
test("observed fields do not imply a grant or eligible monthly issuance",()=>{
 for(const offer of [f,m]){const v=assess(offer,now);assert.equal(v.region,"LT");assert.equal(v.state,"RIGHTS_REVIEW")}
 assert.equal(assess({...m,url:"https://cm.minajobs.net/emplois/operations-assistant-g-5-ft-unicef-buea-51914",location:"Buéa",published:"20 décembre 2026",deadline:"27 décembre 2026"},now).state,"STALE");
});
test("ten CM regions and ambiguous geography",()=>{
 for(const [place,expected] of Object.entries({"Adamaoua":"AD","Yaoundé":"CE",East:"ES","Far North":"EN",Douala:"LT",Garoua:"NO",Bamenda:"NW",Bafoussam:"OU",South:"SU","South-West":"SW","Extrême-Nord":"EN","Buéa et Région du Sud-Ouest":"SW"}))assert.equal(localRegion(place),expected,place);
 assert.equal(localRegion("Yaoundé et Douala"),null);
 assert.equal(localRegion("National"),null);
 assert.equal(assess({...m,lang:"en",location:"Buea"},now).region,"SW")
});
test("no refresh by retitling or moving a deadline, no internships",()=>{
 assert.equal(assess({...m,title:"Intern"},now).state,"TYPE");
 assert.equal(assess({...m,deadline:"31 février 2027"},now).state,"DATE");
 assert.equal(assess({...m,published:"20 octobre 2026"},now).state,"STALE");
 assert.equal(assess({...m,remote:true},now).state,"LOCATION");
 assert.equal(assess({...m,location:"Douala",country:"GN"},now).state,"LOCATION");
 assert.equal(assess({...m,url:"https://cm.minajobs.net/emplois/other-51796"},now).ref,assess(m,now).ref);
 assert.equal(uniqueKey("ORG","REQ-1"),uniqueKey("org","req-1"));assert.equal(uniqueKey("org",null),null);
 assert.equal(pages("fne",1).length,2);assert.equal(pages("minajobs",1)[1],"https://cm.minajobs.net/emplois?page=2");
 assert.deepEqual(pages("minajobs",1,10),[]);assert.deepEqual(pages("other",1),[]);
});