import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import path from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
const base=process.env.E2E_BASE_URL;
assert.equal(base,"http://127.0.0.1:3238");
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,"http://127.0.0.1:54399");
for(const flag of ["NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED","NEXT_PUBLIC_JOBLY_MANAGED_ACTIVATION_ENABLED","NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED"])assert.equal(process.env[flag],"true");
for(const key of ["SUPABASE_SECRET_KEY","SUPABASE_SERVICE_ROLE_KEY","JOBLY_E2E_SERVER_KEY"])assert.ok(!process.env[key],"Native credentials forbidden");
const {chromium}=await import(pathToFileURL(path.resolve(".e2e-tools/node_modules/playwright/index.mjs")).href);
const browser=await chromium.launch({headless:true});
const results=[];
const syntheticPassword="synthetic-example-123";
const expected=(object,keys)=>assert.deepEqual(Object.keys(object).sort(),keys.sort());
async function exercise(locale,width){
 const context=await browser.newContext({viewport:{width,height:900},locale,serviceWorkers:"block",reducedMotion:"reduce"});
 const page=await context.newPage();let setupSeen=false,resetSeen=false,verified=false;const errors=[];
 page.on("pageerror",e=>errors.push(e.name));
 await context.addInitScript(lang=>localStorage.setItem("jobly-lang",lang),locale==="en-US"?"en":"fr");
 await context.route("**/*",async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin!==base)return route.abort();
  if(!url.pathname.startsWith("/api/"))return route.continue();
  const json=(data,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
  if(url.pathname==="/api/auth/activation"){
   const body=req.postDataJSON();
   if(req.method()==="POST"){expected(body,["identifier","code"]);assert.equal(body.code,"012345");return json({verified:true,identifier:"JB-TEST"});}
   expected(body,["identifier","password","confirmation"]);assert.equal(body.identifier,"JB-CHANGED");assert.equal(body.password,body.confirmation);setupSeen=true;return json({configured:true,identifier:body.identifier});
  }
  if(url.pathname==="/api/auth/activation/contact"){const body=req.postDataJSON();if(body.action==="request")return json({message:"Code demandé."});assert.equal(body.code,locale==="en-US"?"0123456789":"06543210");verified=true;return json({activated:true});}
  if(url.pathname==="/api/auth/recovery"){
   const body=req.postDataJSON();if(body.action==="request")return json({message:"Demande enregistrée."});
   if(body.action==="verify"){expected(body,["action","code"]);assert.equal(body.code,locale==="en-US"?"0123456789":"012345");return json({verified:true});}
   expected(body,["action","password","confirmation"]);assert.equal(body.password,body.confirmation);resetSeen=true;return json({changed:true,revocationConfirmed:true});
  }
  return json({},401);
 });
 try{
  await page.goto(base+"/institution/login");
  await page.locator('input[autocomplete="username"]').waitFor();
  assert.equal(await page.locator('input[autocomplete="current-password"]').count(),1);
  assert.equal(await page.locator('a[href="/auth/activation"]').count(),1);
  await page.goto(base+"/institution");
  await page.waitForURL("**/institution/login");
  await page.goto(base+"/auth/activation");
  await page.locator('input[autocomplete="username"]').fill("JB-TEST");
  await page.locator('input[autocomplete="one-time-code"]').fill("012345");
  await page.locator('form button:not([type])').first().click();
  await page.locator('input[maxlength="37"]').waitFor();
  assert.equal(await page.locator("form input").count(),3);
  assert.equal(await page.locator('input[autocomplete="one-time-code"]').count(),0);
  await page.locator('input[maxlength="37"]').fill("changed");
  for(const field of await page.locator('input[autocomplete="new-password"]').all())await field.fill(syntheticPassword);
  await page.locator('form button:not([type])').first().click();
  await page.locator('form input[autocomplete="username"]').waitFor();
  await page.locator('form button:not([type])').first().click();
  await page.locator('input[autocomplete="one-time-code"]').fill(locale==="en-US"?"0123456789":"06543210");
  await page.locator('form button:not([type])').first().click();
  await page.getByRole("heading",{name:locale==="en-US"?"Account activated":"Compte activé",exact:true}).waitFor();
  assert.ok(setupSeen&&verified);
  await page.goto(base+"/auth/recovery");
  await page.locator('input[type="email"]').fill("synthetic@example.invalid");
  await page.locator('form button:not([type])').first().click();
  await page.locator('input[autocomplete="one-time-code"]').fill(locale==="en-US"?"0123456789":"012345");
  await page.locator('form button:not([type])').first().click();
  await page.locator('input[autocomplete="new-password"]').first().waitFor();
  assert.equal(await page.locator("form input").count(),2);
  for(const field of await page.locator('input[autocomplete="new-password"]').all())await field.fill(syntheticPassword);
  await page.locator('form button:not([type])').first().click();
  await page.getByRole("heading",{name:locale==="en-US"?"Recovery completed":"Récupération terminée",exact:true}).waitFor();
  assert.ok(resetSeen);assert.deepEqual(errors,[]);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),"horizontal overflow");
  results.push({locale,width,status:"PASS",setupFields:3,resetFields:2,institutionAnonymousRedirect:true,network:"INTERCEPTED",nativeAuth:"NOT_RUN"});
 }finally{await context.close();}
}
try{await exercise("fr-FR",390);await exercise("en-US",1365);}finally{await browser.close();await mkdir("artifacts/e2e",{recursive:true});await writeFile("artifacts/e2e/identity-v2-ui.json",JSON.stringify({results,mode:"UI_SIMULATION_ONLY",realAccountsModified:false},null,2));}
