"use client";
const pattern=/^[A-Za-z0-9_-]{1,140}$/;
type Attempt={id:string;applicationId:string};
let scope:string|null=null,selected:string|null=null,pending:Attempt|null=null;
function bind(owner:string){if(scope!==owner){scope=owner;selected=null;pending=null;}}
export function clearMobilitySession(){scope=null;selected=null;pending=null;}
export function pendingMobilityAttempt(owner:string){bind(owner);return pending?{...pending}:null;}
export function beginMobilityAttempt(owner:string,attempt:Attempt){bind(owner);if(pending||!pattern.test(attempt.id)||!pattern.test(attempt.applicationId))return false;pending={...attempt};return true;}
export function finishMobilityAttempt(owner:string,id:string,confirmed:boolean){if(scope!==owner||pending?.id!==id)return;pending=null;if(confirmed)selected=id;}
export async function resolveMobilityRequestId(owner:string,opts:RequestInit):Promise<string|null>{
 bind(owner);if(selected)return selected;
 const response=await fetch("/api/mobility/request?current=1",{...opts,cache:"no-store",redirect:"error"});
 if(response.status===404)return null;
 if(!response.ok)throw Error("Dossier Mobility indisponible.");
 const body=await response.json(),id=body?.request?.id;
 if(scope!==owner||typeof id!=="string"||!pattern.test(id))throw Error("Dossier invalide ou session modifiée.");
 return id;
}
