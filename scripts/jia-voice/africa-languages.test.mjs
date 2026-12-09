import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
import {AFRICA_LANGUAGES,AFRICA_COUNTRY_LANGUAGES,CORE_LANGUAGES,isAfricanLanguage,countryLanguages,voiceSupport,languageDirection} from "../../lib/i18n/africaLanguages.ts";
import {AFRICA_CORE} from "../../lib/i18n/africaCore.ts";
import {DICT} from "../../lib/i18n/dictionary.ts";
test("54 country codes and valid curated language suggestions",()=>{
 assert.equal(Object.keys(AFRICA_COUNTRY_LANGUAGES).length,54);
 for(const [country,values] of Object.entries(AFRICA_COUNTRY_LANGUAGES)){assert.match(country,/^[A-Z]{2}$/);assert.ok(values.length);assert.ok(values.every(isAfricanLanguage));}
 assert.deepEqual(countryLanguages("CM"),["fr","en","ff","bas","dua","ewo"]);assert.deepEqual(countryLanguages("__proto__"),[]);assert.equal(isAfricanLanguage("__proto__"),false);
});
test("six AU core languages, complete parity per added pack, honest voice coverage",()=>{
 assert.equal(CORE_LANGUAGES.length,6);for(const l of ["ar","pt","es","sw"])assert.equal(Object.keys(AFRICA_CORE[l]).length,Object.keys(DICT.fr).length);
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

test("all six dictionaries have exactly the same keys and interpolation variables",()=>{
 const canonical=Object.keys(DICT.fr).sort();
 assert.equal(canonical.length,436);
 const vars=s=>[...s.matchAll(/\{\w+\}/g)].map(m=>m[0]).sort();
 for(const [language,pack] of Object.entries({...DICT,...AFRICA_CORE})){
  assert.deepEqual(Object.keys(pack).sort(),canonical,language);
  for(const key of canonical){
   assert.equal(typeof pack[key],"string",language+":"+key);
   assert.ok(pack[key].trim(),language+":"+key);
   assert.deepEqual(vars(pack[key]),vars(DICT.fr[key]),language+":"+key);
  }
 }
});

import {ENTRY_PACKS,ENTRY_UI,ENTRY_HEADLINES,ENTRY_BENEFITS,ENTRY_SHELL} from "../../lib/i18n/entryLanguages.ts";
test("entry copy covers the six active languages before login",()=>{
 const page=readFileSync("app/page.tsx","utf8");const start=page.indexOf("const translations = {");
 const keys=[...page.slice(start,page.indexOf("  en: {",start)).matchAll(/^\s+(\w+): "/gm)].map(m=>m[1]).sort();
 assert.equal(keys.length,46);
 for(const [l,pack] of Object.entries(ENTRY_PACKS)){assert.deepEqual(Object.keys(pack).sort(),keys);assert.equal(ENTRY_HEADLINES[l].length,25);assert.equal(ENTRY_BENEFITS[l].length,4);assert.equal(ENTRY_SHELL[l].points.length,3);assert.deepEqual(Object.keys(ENTRY_UI[l]).sort(),Object.keys(ENTRY_UI.fr).sort());assert.ok(Object.values(pack).every(v=>v.trim()));}
 assert.match(page,/CORE_LANGUAGES\.map/);assert.match(page,/translations\[displayLanguage\]/);
});

import {JIA_CONVERSATION_COPY,JIA_READ_ONLY_SUGGESTIONS} from "../../lib/i18n/jiaConversationCopy.ts";
test("conversation controls have six-language parity and preserve explicit submission",()=>{
 const keys=Object.keys(JIA_CONVERSATION_COPY.fr).sort();
 for(const l of CORE_LANGUAGES){assert.deepEqual(Object.keys(JIA_CONVERSATION_COPY[l]).sort(),keys);assert.ok(Object.values(JIA_CONVERSATION_COPY[l]).every(v=>v.trim()));assert.equal(JIA_READ_ONLY_SUGGESTIONS[l].length,3);}
 const s=readFileSync("components/jia/JiaConversationSurface.tsx","utf8");
 assert.match(s,/aria-label=\{copy.send\}/);assert.match(s,/onClick=\{\(\) => onInputChange\(suggestion\)\}/);assert.match(s,/dir=\{displayLanguage==="ar"\?"rtl":"ltr"\}/);
});
