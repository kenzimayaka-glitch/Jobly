import {createHmac,randomBytes,randomInt,timingSafeEqual} from "node:crypto";
import {adminClient} from "./server-auth";
import {initialJoblyIdentifier} from "./identity-v2";
import {ACTIVATION_CODE_TTL,ACTIVATION_INVITE_TTL} from "./managed-activation-policy";
type Db=ReturnType<typeof adminClient>;
function secret(){
 const key=process.env.JOBLY_ACTIVATION_SECRET||"";
 if(key.length<32) throw new Error("ACTIVATION_SECRET_UNAVAILABLE");
 return key;
}
export function activationDigest(purpose:"code"|"grant",nonce:string,value:string){
 return createHmac("sha256",secret()).update("jobly:managed-activation:v2:"+purpose+":"+nonce+":"+value).digest("hex");
}
export function matchesDigest(expected:string,actual:string){
 return /^[0-9a-f]{64}$/.test(expected)&&/^[0-9a-f]{64}$/.test(actual)&&timingSafeEqual(Buffer.from(expected,"hex"),Buffer.from(actual,"hex"));
}
export function newActivationCode(){return String(randomInt(0,1000000)).padStart(6,"0");}
export function activationNonce(){return randomBytes(24).toString("hex");}
export function activationGrant(){return randomBytes(32).toString("hex");}
export async function reserveManagedIdentifier(db:Db,userId:string,lastName:string){
 for(let i=1;i<=100;i++){
  const identifier=initialJoblyIdentifier(lastName,i);
  if(!identifier) throw new Error("Renseignez un nom de famille latin compatible.");
  // The schema trigger and normalized unique index are the atomic arbiter.
  const {data,error}=await db.from("User").update({username:identifier}).eq("id",userId).is("username",null).select("id").maybeSingle();
  if(error?.code==="23505") continue;
  if(error||!data) throw new Error("Réservation de l’identifiant impossible.");
  return identifier;
 }
 throw new Error("Attribution automatique indisponible.");
}
export async function issueInitialActivation(db:Db,userId:string,authUserId:string,identifier:string){
 const code=newActivationCode(),nonce=activationNonce(),now=Date.now();
 const codeExpiresAt=new Date(now+ACTIVATION_CODE_TTL*1000).toISOString();
 const {error}=await db.from("JoblyManagedActivation").insert({userId,authUserId,initialIdentifier:identifier,nonce,codeDigest:activationDigest("code",nonce,code),codeExpiresAt,inviteExpiresAt:new Date(now+ACTIVATION_INVITE_TTL*1000).toISOString()});
 if(error) throw new Error("Création de l’activation impossible.");
 return {identifier,code,codeExpiresAt};
}
