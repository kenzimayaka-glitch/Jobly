import test from "node:test";
import assert from "node:assert/strict";
import {adaptiveMatch} from "../lib/job-compatibility.ts";
import {qualifiesForMatchAlert,initialPreferences,preferences,validPreferencePatch,matchKey,eligibleMarket,isActiveOffer,pushAllowed,alertCategory,safePush} from "../lib/jobly-notifications.ts";
import {readFileSync} from "node:fs";
const profile={targetRoles:["Ingénieur logiciel"],targetCities:["Yaoundé"],contractPreferences:["CDI"],remotePreference:"INDIFFERENT",preferredSectors:["Technologie"],location:"Yaoundé"};
const offer={title:"Ingénieur logiciel",description:"Compétences requises : SQL, Python. Minimum 3 ans d’expérience.",location:"Yaoundé",contractType:"CDI",remoteMode:"NO",minExperienceYears:3,sector:"Technologie",tags:["SQL","Python"],languageRequirements:["fr"]};
const score=()=>adaptiveMatch(profile,4,[],[{name:"SQL"},{name:"Python"}],[{degree:"Master"}],offer,["fr"]);
test("canonical 100% match triggers bilateral notification",()=>{assert.equal(score().matchPercent,100);assert.equal(qualifiesForMatchAlert(score()),true)});
test("exact threshold 90 accepted, 89 refused",()=>{const m=score();assert.equal(qualifiesForMatchAlert({...m,matchPercent:90,rawMatchPercent:90}),true);assert.equal(qualifiesForMatchAlert({...m,matchPercent:89,rawMatchPercent:89}),false);assert.equal(qualifiesForMatchAlert({...m,matchPercent:90,rawMatchPercent:89.9}),false)});
test("unknown language and inflated single criterion blocked",()=>{
 const incomplete=adaptiveMatch(profile,4,[],[{name:"SQL"},{name:"Python"}],[],offer,[]);
 assert.equal(qualifiesForMatchAlert(incomplete),false);
 const titleOnly=adaptiveMatch(profile,null,[],[],[],{...offer,description:"",tags:[],languageRequirements:[],minExperienceYears:null},[]);
 assert.equal(qualifiesForMatchAlert(titleOnly),false)
});
test("incompatible mandatory skill and stale offers blocked",()=>{
 assert.equal(qualifiesForMatchAlert(adaptiveMatch(profile,0,[],[],[],offer,["fr"])),false);
 const now=new Date("2026-12-24T00:00:00Z");
 assert.equal(isActiveOffer({status:"draft",applicationReady:true,createdAt:"2026-12-23"},"recruiter",now),false);
 assert.equal(isActiveOffer({isActive:true,createdAt:"2026-10-01",deadline:"2026-10-02"},"discovery",now),false);
 assert.equal(isActiveOffer({status:"published",applicationReady:true,createdAt:"2026-12-23"},"recruiter",now),true)
});
test("market boundaries and stable dedup keys",()=>{
 assert.equal(eligibleMarket({country:"Cameroun"},{countryCode:"CM"}),true);
 assert.equal(eligibleMarket({country:"CM"},{countryCode:"SN"}),false);
 const j="00000000-0000-0000-0000-000000000001",t="00000000-0000-0000-0000-000000000002";
 assert.equal(matchKey("recruiter",j,t),matchKey("recruiter",j,t));assert.notEqual(matchKey("recruiter",j,t),matchKey("discovery",j,t));
});
test("push is opt-in and respects category preferences, while explicit in-app-only remains",()=>{
 const p=initialPreferences();assert.equal(pushAllowed(p,{type:"MATCH90_TALENT",channels:{push:true}}),false);
 assert.equal(pushAllowed(preferences({push:true,matching:false}),{type:"MATCH90_TALENT",channels:{push:true}}),false);
 assert.equal(pushAllowed(preferences({push:true}),{type:"NEW_APPLICATION",channels:{push:false}}),true);
 assert.equal(pushAllowed(preferences({push:true}),{type:"JIA_WATCH",channels:{push:false}}),false);
 assert.equal(validPreferencePatch({push:true,matching:false}),true);assert.equal(validPreferencePatch({push:"yes"}),false);assert.equal(validPreferencePatch({userId:"x"}),false);
});
test("lock screen never contains candidate or offer contents, and category taxonomy covers existing events",()=>{
 assert.deepEqual(safePush("fr"),{title:"Jobly",body:"Une nouvelle notification vous attend."});
 assert.equal(alertCategory("JOBLY360_SUPPORT_REPLY"),"support");assert.equal(alertCategory("NEW_APPLICATION"),"recruitment");assert.equal(alertCategory("INTERVIEW"),"recruitment");
});
test("SQL and Android contracts preserve ownership, reject remote actions, and do not override legacy triggers",()=>{
 const sql=readFileSync(new URL("../supabase/migrations/20261224162659_jobly_notifications_360.sql",import.meta.url),"utf8");
 assert.match(sql,/enable row level security/);assert.match(sql,/for update skip locked/);assert.match(sql,/on conflict do nothing/);assert.doesNotMatch(sql,/create or replace function public\.jobly_application_notification\(/);
 const kotlin=readFileSync(new URL("../apps/android/app/src/main/java/com/jobly/android/JoblyPush.kt",import.meta.url),"utf8");
 assert.match(kotlin,/FLAG_IMMUTABLE/);assert.match(kotlin,/onRegistered/);assert.match(kotlin,/VISIBILITY_PRIVATE/);assert.doesNotMatch(kotlin,/Log\./);
});
