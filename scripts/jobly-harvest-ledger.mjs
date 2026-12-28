// Dedicated, pre-provisioned private POSIX directory on persistent storage.
// Never use an ephemeral checkout as the production quota authority.
// All writers must use this module. A stale lock or in-flight operation
// requires explicit reconciliation, never automatic timeout and replay.
import {mkdir,open,readFile,rename,rmdir} from "node:fs/promises";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
import {planHarvest,finishHarvest} from "./jobly-harvest-plan.mjs";

const file=dir=>join(dir,"harvest-ledger.json");
async function syncDirectory(dir){
  const handle=await open(dir,"r");
  try{await handle.sync()}finally{await handle.close()}
}
async function writeNew(path,value){
  const handle=await open(path,"wx",0o600);
  try{await handle.writeFile(JSON.stringify(value)+"\n");await handle.sync()}
  finally{await handle.close()}
}

// One-time explicit initialization. An absent/corrupt ledger is not a new day.
export async function initializeHarvestLedger(dir){
  await writeNew(file(dir),{schema:1,lastTime:0,state:{}});
  await syncDirectory(dir);
}

async function transaction(dir,now,change){
  const lock=join(dir,".harvest-lock");
  await mkdir(lock,{mode:0o700});
  try{
    const db=JSON.parse(await readFile(file(dir),"utf8"));
    if(db?.schema!==1||!db.state||typeof db.state!=="object"||Array.isArray(db.state)||
      !Number.isSafeInteger(db.lastTime)||!Number.isSafeInteger(now)||now<db.lastTime){
      throw Error("HARVEST_LEDGER_OR_CLOCK_INVALID");
    }
    const result=change(db.state);
    db.lastTime=now;
    const tmp=join(dir,".harvest-"+randomUUID()+".tmp");
    await writeNew(tmp,db);
    await rename(tmp,file(dir));
    await syncDirectory(dir);
    return result;
  }finally{await rmdir(lock)}
}

// Reserve ONE pair immediately before the caller dispatches that pair.
// No callback, URL, credential or collected content enters the ledger.
export function reserveHarvest(dir,input){
  return transaction(dir,input.now,state=>{
    const {alerts,dispatch}=planHarvest({...input,state,limit:1});
    const next=dispatch[0];
    if(!next)return {alerts,lease:null};
    const {key,country,reservation}=next;
    if(!/^[a-z0-9][a-z0-9_-]*$/.test(key)||key==="constructor")throw Error("SOURCE_KEY_INVALID");
    const id=randomUUID();
    state[key]={...reservation,leaseId:id,leasedCountry:country};
    return {alerts,lease:{id,key,country}};
  });
}

export function settleHarvest(dir,{key,id,country},result){
  return transaction(dir,result.now,state=>{
    const current=Object.hasOwn(state,key)?state[key]:null;
    if(!current?.inFlight||!id||current.leaseId!==id||current.leasedCountry!==country){
      throw Error("HARVEST_LEASE_CONFLICT");
    }
    const {leaseId,leasedCountry,...reservation}=current;
    state[key]=finishHarvest(reservation,result);
  });
}
