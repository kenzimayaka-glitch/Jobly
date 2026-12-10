// Short-lived GitHub workload identity, preview only. No static credentials.
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
export const preview="https://jobly-c0651-elqt2pnpp-portfolio-5555.vercel.app";
const audience="https://vercel.com/portfolio-5555/jobly-hosted-e2e";
const branch="refs/heads/fix/jobly-b1-freshness-20261201";
const repo="kenzimayaka-glitch/Jobly";
let cached=null,pending=null;
function validate(token){
 const claims=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString("utf8"));
 assert.ok(claims.iss==="https://token.actions.githubusercontent.com"&&claims.aud===audience&&claims.repository===repo&&claims.repository_id==="1362240027"&&claims.ref===branch&&claims.workflow_ref===repo+"/.github/workflows/jobly-final-hosted.yml@"+branch&&["push","workflow_dispatch"].includes(claims.event_name),"OIDC scope mismatch");
 assert.ok(Number.isFinite(claims.exp)&&claims.exp*1000>Date.now()+30000,"OIDC token expired");
 return {token,expires:claims.exp*1000};
}
async function acquire(){
 const endpoint=process.env.ACTIONS_ID_TOKEN_REQUEST_URL,auth=process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
 assert.ok(endpoint&&auth,"GitHub OIDC unavailable");
 const url=new URL(endpoint);assert.ok(url.protocol==="https:"&&(url.hostname==="actions.githubusercontent.com"||url.hostname.endsWith(".actions.githubusercontent.com")),"Untrusted GitHub OIDC endpoint");
 url.searchParams.set("audience",audience);
 const res=await fetch(url,{headers:{Authorization:"Bearer "+auth},redirect:"error",signal:AbortSignal.timeout(15000)});
 assert.equal(res.status,200,"OIDC issuance failed");
 const payload=await res.json();assert.ok(typeof payload.value==="string","OIDC missing");
 // Mask only on GitHub Actions; never output the actual token in any report.
 if(process.env.GITHUB_ACTIONS==="true")process.stdout.write("::add-mask::"+payload.value+"\n");
 return validate(payload.value);
}
export async function hostedHeaders(){
 if(!cached||cached.expires-Date.now()<60000){
  if(!pending)pending=acquire().then(x=>{cached=x;return x;}).finally(()=>{pending=null;});
  await pending;
 }
 return {"x-vercel-trusted-oidc-idp-token":cached.token};
}
export async function preflight(){
 assert.equal(process.env.E2E_BASE_URL,preview);
 console.log("HOSTED_ACCESS "+JSON.stringify({mode:"OIDC",credentialAvailable:Boolean(process.env.ACTIONS_ID_TOKEN_REQUEST_URL&&process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN),legacySecretPresent:Boolean(process.env.VERCEL_AUTOMATION_BYPASS_SECRET)}));
 for(let i=1;i<=36;i++){
  try{
   const headers=await hostedHeaders();
   const r=await fetch(preview+"/api/auth/profile-photo",{headers,redirect:"manual",signal:AbortSignal.timeout(15000)});
   const content=r.headers.get("content-type")||"";
   const kind=content.includes("application/json")?"json":content.includes("text/html")?"html":"other";
   const body=kind==="json"?await r.json().catch(()=>null):null;
   const exact=r.status===401&&body?.message==="Session requise.";
   console.log("HOSTED_PREFLIGHT "+JSON.stringify({attempt:i,status:r.status,kind,exactApplicationGate:exact,redirect:r.status>=300&&r.status<400}));
   if(exact){console.log("APPLICATION_AUTH_GATE_OK");return;}
   // A new preview can return a transient redirect or 404 before READY. Never follow redirects.
   if([401,403].includes(r.status))break;
  }catch(e){console.log("HOSTED_PREFLIGHT "+JSON.stringify({attempt:i,errorClass:e?.name==="TimeoutError"?"timeout":e?.code==="ERR_ASSERTION"?"identity_or_response_contract":"network_or_issuance"}));}
  if(i<36)await new Promise(resolve=>setTimeout(resolve,10000));
 }
 throw Error("Exact hosted application gate not reached using scoped OIDC");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)preflight().catch(()=>{console.error("BLOCKED: scoped OIDC preflight failed");process.exitCode=1;});
