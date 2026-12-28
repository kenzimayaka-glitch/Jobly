import assert from 'node:assert/strict';
import {chromium} from "playwright-core";
import {mkdirSync} from "node:fs";
const origin=process.env.JOBLY_WEB_ORIGIN;
assert.ok(["http://127.0.0.1:3000","https://jobly-c0651.vercel.app"].includes(origin));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
mkdirSync("evidence",{recursive:true});
let count=0;
try{
 for(const [width,height] of [[320,660],[390,844],[844,390],[768,1024],[1024,768],[1440,900]]){
   const ctx=await browser.newContext({viewport:{width,height},colorScheme:[320,844,1440].includes(width)?"dark":"light",serviceWorkers:"block"});
   const page=await ctx.newPage();
   await page.route("**/*",route=>{
     const u=new URL(route.request().url());
     return u.origin===origin&&route.request().method()==="GET"&&!u.pathname.startsWith("/api/")?route.continue():route.abort();
   });
   for(const path of ["download","legal/privacy"]){
     const r=await page.goto(origin+"/"+path,{waitUntil:"load"});
     assert.equal(r.status(),200);
     await page.locator("main h1").first().waitFor();
     await page.addStyleTag({content:"html{font-size:200%!important}"});
     if(path==="download"){
       const link=page.locator(".jobly-apk");
       assert.equal(await link.getAttribute("href"),"https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.8-9/Jobly-0.1.8-9-Public.apk");
       assert.ok((await page.locator("main").innerText()).includes("0.1.8 (9)"));
       const split=await page.evaluate(()=>{
         const words=[];
         for(const el of document.querySelectorAll("main h1,main h2,.jobly-apk")){
           for(const t of el.childNodes){
             if(t.nodeType!==Node.TEXT_NODE)continue;
             for(const m of t.textContent.matchAll(/\S+/gu)){
               const rect=document.createRange();
               rect.setStart(t,m.index);rect.setEnd(t,m.index+m[0].length);
               if(new Set([...rect.getClientRects()].map(r=>Math.round(r.top))).size>1)words.push(m[0]);
             }
           }
         }
         return words;
       });
       assert.deepEqual(split,[]);
       await link.focus();
       assert.ok(await link.evaluate(n=>document.activeElement===n));
     }else{
       assert.equal(await page.locator("article section").count(),9);
       const section=page.locator("article section").nth(5);
       await section.scrollIntoViewIfNeeded();
       assert.match(await section.innerText(),/sept jours/);
       assert.match(await section.innerText(),/ne s’applique pas aux données conservées sur les serveurs/);
       assert.match(await page.locator("article section").nth(8).innerText(),/responsable/);
     }
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     await page.screenshot({path:"evidence/"+path.replace("/","-")+"-"+width+".jpg",fullPage:true,animations:"disabled"});
     console.log("OK",path,width);count++;
   }
   await ctx.close();
 }
}finally{await browser.close()}
assert.equal(count,12);console.log("CHECKS",count);
