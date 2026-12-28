import {chromium} from "playwright-core";
import {mkdirSync} from "node:fs";
import assert from "node:assert/strict";
const origin=process.env.JOBLY_WEB_ORIGIN||"http://127.0.0.1:3000";
const local=origin.startsWith("http://127.0.0.1");
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
mkdirSync("evidence",{recursive:true});
let fails=0,count=0;
async function verify(label,fn){
  count++;
  try {await fn();console.log("OK",label)}
  catch(e){fails++;console.log("FAIL",label,e.message.slice(0,220))}
}
const widths=[[320,660],[390,844],[844,390],[768,1024],[1024,768],[1440,900]];
for(const [width,height] of widths){
 const ctx=await browser.newContext({viewport:{width,height},reducedMotion:width===320?"reduce":"no-preference",colorScheme:[390,768,1024].includes(width)?"dark":"light",serviceWorkers:"block"});
 const page=await ctx.newPage();
 page.setDefaultTimeout(5000);
 await page.route("**/*", r=>{
   let u=new URL(r.request().url());
   if(u.origin!==origin) return r.abort();
   if(u.pathname==="/api/public/home-stats") return r.fulfill({json:{offersCount:23,talentsCount:41}});
   if(u.pathname.startsWith("/api/")) return r.fulfill({status:401,json:{}});
   return r.continue();
 });
 page.on("console",msg=>{if(msg.text().startsWith("NAV "))console.log(width,msg.text().slice(0,55))});
 const shot=async(label)=>{await page.screenshot({path:"evidence/"+label+"-"+width+".jpg",quality:79,fullPage:true,animations:"disabled"})};
 const layout=async(label,sel)=>{
   await page.locator(sel).first().waitFor();
   await page.waitForTimeout(160);
   if(label) await shot(label);
   const errors=await page.evaluate(()=>{
     const nodes=Array.from(document.querySelectorAll("form,main h1,main h2,main button,main input:not([type=file]),.jobly-entry-controls button,.jobly-work-nav button,.jobly-work-header button,.jobly-apk"));
     const bad=nodes.filter(n=>{let r=n.getBoundingClientRect();return r.width>1&&r.height>1&&(r.x < -2 || r.right>innerWidth+2)}).map(n=>n.tagName+"."+n.className.slice(0,24));
     if(document.documentElement.scrollWidth>innerWidth+1)bad.push("document");
     return bad;
   });
   assert.deepEqual(errors,[]);
 };
 await verify("entry-"+width,async()=>{
   await page.goto(origin,{waitUntil:"domcontentloaded"});
   await page.waitForFunction(()=>[...document.querySelectorAll(".jobly-entry-metric")].map(n=>n.textContent).join(",")==="23,41");
   assert.equal(await page.locator(".jobly-entry-metric").last().textContent(),"41");
   await layout("home",".jobly-login-submit");
   assert.equal(await page.locator('link[rel="manifest"]').getAttribute("href"),"/manifest.webmanifest");
   assert.equal(await page.locator(".jobly-policy-links a").count(),2);
   await page.locator(".jobly-login-eye").click();
   assert.equal(await page.locator('[autocomplete=current-password]').getAttribute("type"),"text");
   await page.locator(".jobly-login-eye").click();
   const theme=await page.locator("html").getAttribute("data-theme");
   await page.locator(".jobly-login-theme-toggle").click();
   await page.waitForFunction(t=>document.documentElement.dataset.theme!==t,theme);
 });
 if(width===320||width===1440){
  for(const lang of ["en","pt","es","sw","ar","fr"])await verify("language-"+lang+"-"+width,async()=>{
    await page.locator(".jobly-entry-language-option").filter({hasText:lang.toUpperCase()}).click();
    await layout(lang==="ar"?"arabic":null,'.jobly-entry[lang="'+lang+'"]');
    assert.equal(await page.locator(".jobly-entry").getAttribute("dir"),lang==="ar"?"rtl":"ltr");
  });
 }
 await verify("signup-"+width,async()=>{
    const snapshot=async()=>console.log("HISTORY",width,await page.evaluate(()=>[performance.getEntriesByType("navigation")[0].type,Boolean(history.state?.__NA),history.state?.screen||"-",document.activeElement?.tagName,document.querySelector(".jobly-entry h1")?.tabIndex,document.activeElement?.className?.slice(0,30)]));
    await snapshot();
    await page.locator(".jobly-login-register").click();
    await layout("signup",".jobly-auth-step form");
    await page.goBack({waitUntil:"domcontentloaded"});
    await page.locator(".jobly-login-submit").waitFor();
    await snapshot();
    // Wait for the browser's history traversal and the focus of the restored screen.
    await page.waitForFunction(()=>document.activeElement?.matches(".jobly-entry h1")).catch(async e=>{await snapshot();throw e});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
    const forgot=page.locator("button.jobly-login-recover").first();
    await page.evaluate(()=>{
      for(const type of ["popstate","focusin","click","keydown","pageshow"]) window.addEventListener(type,e=>console.log("NAV",type,e.target.tagName||"window",history.state?.screen||"-"),true);
    });
    await forgot.focus();
    assert.ok(await forgot.evaluate(node=>document.activeElement===node));
    await page.keyboard.press("Enter");
    await layout("recover",".jobly-auth-step form");
    await page.waitForFunction(()=>document.activeElement.tagName==="H1");
    if(width===1024){
      await page.goBack({waitUntil:"domcontentloaded"});
      await page.locator(".jobly-login-submit").waitFor();
      await page.waitForFunction(()=>document.activeElement?.matches(".jobly-entry h1"));
      await forgot.click();
      await page.locator(".jobly-auth-step form").waitFor();
    }
 });
 for(const route of ["download","legal/privacy","legal/terms","offline"]){
   await verify(route+"-"+width,async()=>{
     await page.goto(origin+"/"+route,{waitUntil:"domcontentloaded"});
     await layout(route.replace("/","-"),"main h1");
     if(route==="offline"){
       const colour=await page.locator('.jobly-offline a[href="/settings"]').last().evaluate(n=>[getComputedStyle(n).color,getComputedStyle(n).backgroundColor]);
       assert.deepEqual(colour,["rgb(8, 27, 51)","rgb(255, 214, 10)"]);
     }
     if(route==="download")assert.equal(await page.locator(".jobly-apk").getAttribute("href"),"https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.8-9/Jobly-0.1.8-9-Public.apk");
   });
 }
 if(local){
  await page.goto(origin+"/qa-shell",{waitUntil:"domcontentloaded"});
  for(const role of ["talent","recruiter","partner"])await verify("shell-"+role+"-"+width,async()=>{
    await page.locator("[data-work="+role+"]").click();
    await layout("shell-"+role,".jobly-work-nav");
    assert.equal(await page.locator(".jobly-work-nav button").count(),5);
    assert.equal(await page.locator(".jobly-work-nav [aria-current=page]").count(),1);
    await page.locator(".jobly-work-header .jobly-menu-button").first().click();
    await page.locator("dialog[open]").waitFor();
    assert.ok(await page.locator("dialog[open] nav button").count()>=5);
    await page.keyboard.press("Escape");
    await page.locator("dialog[open]").waitFor({state:"hidden"});
    await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await page.waitForTimeout(300);
    assert.ok(await page.evaluate(()=>document.querySelector("#last").getBoundingClientRect().bottom<=document.querySelector(".jobly-work-nav").getBoundingClientRect().top+1));
  });
  await verify("admin-"+width,async()=>{
    await page.locator("[data-admin]").click();
    await layout("admin",".jobly-admin-index");
    const ratio=await page.evaluate(()=>{
      const luminance=s=>s.match(/[0-9]+/g).slice(0,3).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0);
      const title=document.querySelector(".jobly-card-unified h3");
      const fg=luminance(getComputedStyle(title).color),bg=luminance(getComputedStyle(title.closest("button")).backgroundColor);
      return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
    });
    assert.ok(ratio>=4.5,"Admin contrast "+ratio);
    const filters=page.locator('[aria-label="Filtrer les modules"] button');
    await filters.nth(1).click();
    assert.equal(await filters.nth(1).getAttribute("aria-pressed"),"true");
    const titles=page.locator(".jobly-admin-index section h2");
    assert.ok(await titles.count()>=1);
    await filters.first().click();
    assert.ok(await titles.count()>=3);
  });
 }
 if(width===390||width===1024)await verify("type200-"+width,async()=>{
   await page.goto(origin,{waitUntil:"domcontentloaded"});
   await page.addStyleTag({content:"html{font-size:200%!important}"});
   await layout("large",".jobly-login-submit");
 });
 await ctx.close();
}
await verify("pwa",async()=>{
  const ctx=await browser.newContext({viewport:{width:390,height:844}});
  const page=await ctx.newPage();
  page.setDefaultTimeout(15000);
  await page.goto(origin+"/download",{waitUntil:"load"});
  await page.waitForFunction(()=>navigator.serviceWorker.controller!=null);
  const m=await page.evaluate(async()=>await (await fetch("/manifest.webmanifest")).json());
  assert.equal(m.id,"/");assert.equal(m.display,"standalone");assert.equal(m.icons.length,4);
  const keys=await page.evaluate(async()=>{let c=await caches.open("jobly-pwa-v8");return (await c.keys()).map(k=>new URL(k.url).pathname)});
  assert.ok(keys.includes("/offline"),"missing offline HTML");
  assert.ok(!keys.some(k=>/^\/(api|auth)\//.test(k)));
  for(const i of m.icons) assert.ok(keys.includes(i.src),i.src);
  console.log("static assets",keys.filter(k=>k.startsWith("/_next/static/")).length);
  page.on("pageerror",e=>console.log("PWA error",e.name,e.message.slice(0,90)));
  page.on("requestfailed",r=>{if(r.url().startsWith(origin+"/_next/static/"))console.log("missing",new URL(r.url()).pathname)});
  await ctx.setOffline(true);
  await page.goto(origin+"/dashboard",{waitUntil:"domcontentloaded"});
  await page.waitForTimeout(1200);
  console.log("PWA landing",new URL(page.url()).pathname,await page.evaluate(()=>[navigator.onLine,document.querySelector("main")?.className,document.body.innerText.slice(0,65)]));
  await page.screenshot({path:"evidence/offline-start.jpg"});
  await page.locator(".jobly-offline h1").waitFor();
  await page.getByRole("button",{name:"Réessayer"}).click();
  assert.equal(new URL(page.url()).pathname,"/offline");
  await page.screenshot({path:"evidence/disconnected.jpg"});
  await ctx.setOffline(false);
  await page.goto(origin+"/download");
  await page.locator(".jobly-apk").waitFor();
  await ctx.close();
});
await browser.close();
console.log("CHECKS",count,"FAILURES",fails);
if(fails)process.exitCode=1;
