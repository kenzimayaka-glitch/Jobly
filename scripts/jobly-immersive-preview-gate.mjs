import {pathToFileURL} from "node:url";

export const IMMERSIVE_BRANCH="work/jobly-native-immersive-360-20261210";
export const E2E_REF="ofqqrryamslxoqkklraw";
export const E2E_URL="https://"+E2E_REF+".supabase.co";

function dbBound(raw){
  try{
    const u=new URL(raw);
    return ["postgres:","postgresql:"].includes(u.protocol)&&(
      u.hostname==="db."+E2E_REF+".supabase.co"||
      (u.hostname.endsWith(".pooler.supabase.com")&&decodeURIComponent(u.username)==="postgres."+E2E_REF)
    );
  }catch{return false;}
}
function jwtBound(key,role){
  try{
    const payload=JSON.parse(Buffer.from(key.split(".")[1],"base64url").toString("utf8"));
    return payload.ref===E2E_REF&&payload.role===role;
  }catch{return false;}
}
// No secrets, decoded claims, database URLs or provider responses are printed.
export function verifyImmersivePreview(env){
  const isBranch=env.VERCEL_GIT_COMMIT_REF===IMMERSIVE_BRANCH;
  const explicit=env.JOBLY_IMMERSIVE_E2E==="1";
  if(!isBranch&&!explicit)return {required:false,issues:[]};
  const issues=[];
  if(env.VERCEL_ENV!=="preview")issues.push("preview-only");
  if(!isBranch)issues.push("exact-branch");
  if(!explicit)issues.push("branch-isolation-attestation");
  if(!/^[a-f0-9]{40}$/.test(env.VERCEL_GIT_COMMIT_SHA||""))issues.push("git-sha");
  if(env.NEXT_PUBLIC_SUPABASE_URL!==E2E_URL)issues.push("e2e-supabase-url");
  const publishable=env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
  if(!publishable.startsWith("sb_publishable_")&&!jwtBound(publishable,"anon"))issues.push("publishable-key-format-or-ref");
  if(env.NEXT_PUBLIC_SUPABASE_ANON_KEY&&!env.NEXT_PUBLIC_SUPABASE_ANON_KEY.startsWith("sb_publishable_")&&!jwtBound(env.NEXT_PUBLIC_SUPABASE_ANON_KEY,"anon"))issues.push("anon-key-format-or-ref");
  const serverKeys=[env.SUPABASE_SECRET_KEY,env.SUPABASE_SERVICE_ROLE_KEY].filter(Boolean);
  const server=serverKeys[0]||"";
  // Opaque keys cannot be proven by offline decoding: the scoped Vercel mapping
  // must be independently reviewed before the attestation is set.
  if(!server||serverKeys.some(k=>!k.startsWith("sb_secret_")&&!jwtBound(k,"service_role")))issues.push("server-key-format-or-ref");
  if(new Set(serverKeys).size>1)issues.push("conflicting-server-keys");
  if(!dbBound(env.DATABASE_URL))issues.push("e2e-database-url");
  if(!dbBound(env.DIRECT_URL))issues.push("e2e-direct-url");
  return {required:true,issues};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=verifyImmersivePreview(process.env);
  if(result.issues.length){console.error("JOBLY immersive preview blocked: "+result.issues.join(", "));process.exitCode=1;}
  else if(result.required)console.log("JOBLY immersive preview preflight passed (configuration checks only; runtime isolation not attested).");
}
