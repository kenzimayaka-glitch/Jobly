import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
import {AFRICA_LANGUAGES,AFRICA_COUNTRY_LANGUAGES,CORE_LANGUAGES,isAfricanLanguage,countryLanguages,voiceSupport,languageDirection} from "../../lib/i18n/africaLanguages.ts";
import {AFRICA_CORE} from "../../lib/i18n/africaCore.ts";
test("54 country codes and valid curated language suggestions",()=>{
 assert.equal(Object.keys(AFRICA_COUNTRY_LANGUAGES).length,54);
 for(const [country,values] of Object.entries(AFRICA_COUNTRY_LANGUAGES)){assert.match(country,/^[A-Z]{2}$/);assert.ok(values.length);assert.ok(values.every(isAfricanLanguage));}
 assert.deepEqual(countryLanguages("CM"),["fr","en","ff","bas","dua","ewo"]);assert.deepEqual(countryLanguages("__proto__"),[]);assert.equal(isAfricanLanguage("__proto__"),false);
});
test("six AU core languages, 78 keys per added pack, honest voice coverage",()=>{
 assert.equal(CORE_LANGUAGES.length,6);for(const l of ["ar","pt","es","sw"])assert.equal(Object.keys(AFRICA_CORE[l]).length,78);
 for(const l of Object.keys(AFRICA_LANGUAGES))assert.equal(voiceSupport(l),CORE_LANGUAGES.includes(l)?"TIMED_PROFILE_IMPLEMENTED":"TEXT_ONLY_UNQUALIFIED_VOICE");
 assert.equal(languageDirection("ar"),"rtl");
});
test("multilingual requests branch before cognitive actions and suppress workspace actions",()=>{
 const s=readFileSync("app/api/jia/brain/route.ts","utf8");assert.ok(s.indexOf("await runMultilingualText")<s.indexOf("await runUnifiedCognitiveCycle"));
 const c=readFileSync("components/JiaPresence.tsx","utf8");assert.match(c,/readOnlyLanguage\?null:detectJiaWorkspaceIntent/);assert.match(c,/readOnlyLanguage\?undefined:out.proposedAction/);
 const m=readFileSync("lib/jia/multilingual.ts","utf8");assert.match(m,/allowDeterministic:false/);assert.doesNotMatch(m,/adminClient|proposedAction:/);
});


test("release scope exposes only six active languages; regional inventory stays available",()=>{
 const s=readFileSync("components/jia/JiaLanguageSelector.tsx","utf8");assert.match(s,/preferred\.filter\(isCoreLanguage\)/);assert.doesNotMatch(s,/Object\.keys\(AFRICA_LANGUAGES\)/);
 const r=readFileSync("app/api/jia/brain/route.ts","utf8");assert.match(r,/!isCoreLanguage\(body.lang\)/);
 const d=readFileSync("components/jia/JiaDictation.tsx","utf8");assert.match(d,/r.lang=JIA_VOICE_PROFILES\[language\].locale/);assert.doesNotMatch(d,/onSubmit|fetch\(/);
 const c=readFileSync("components/JiaPresence.tsx","utf8");assert.match(c,/if \(!pendingAction\|\|extendedReadOnlyRef.current\) return/);assert.match(c,/pendingAction=\{extendedReadOnly\?null:pendingAction\}/);
});
