"use client";
import {useCallback,useEffect,useState} from "react";
import {getSupabaseClient} from "@/lib/supabase";
const EMPTY=new Set<string>();
const EVENT="jobly:alpha-favorites-changed";
export function useAlphaFavorites(enabled:boolean){
 const [owner,setOwner]=useState<string|null>(null);
 const [state,setState]=useState<{owner:string;values:Set<string>}|null>(null);
 useEffect(()=>{
  if(!enabled){setOwner(null);setState(null);return;}
  let live=true,observed=false;const client=getSupabaseClient();
  const sync=(id:string|null)=>{if(live){setOwner(id);if(!id)setState(null);}};
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,s)=>{observed=true;sync(s?.user.id??null);});
  void client.auth.getSession().then(({data})=>{if(!observed)sync(data.session?.user.id??null);}).catch(()=>sync(null));
  return()=>{live=false;subscription.unsubscribe();};
 },[enabled]);
 useEffect(()=>{
  if(!owner||!enabled)return;
  const key="jobly:alpha:saved-offers:"+owner;
  const read=()=>{try{const raw:unknown=JSON.parse(localStorage.getItem(key)||"[]");setState({owner,values:new Set(Array.isArray(raw)?raw.filter((v):v is string=>typeof v==="string"&&/^(discovery|recruiter):[^:]{1,200}$/.test(v)):[])});}catch{setState({owner,values:new Set()});}};
  read();window.addEventListener(EVENT,read);window.addEventListener("storage",read);
  return()=>{window.removeEventListener(EVENT,read);window.removeEventListener("storage",read);};
 },[owner,enabled]);
 const toggle=useCallback((key:string,desired?:boolean)=>{
  if(!enabled||!owner||state?.owner!==owner||!/^(discovery|recruiter):[^:]{1,200}$/.test(key))return false;
  try{const storageKey="jobly:alpha:saved-offers:"+owner;const raw=JSON.parse(localStorage.getItem(storageKey)||"[]");const next=new Set<string>(Array.isArray(raw)?raw.filter((v:unknown)=>typeof v==="string"):[]);if(desired??!next.has(key))next.add(key);else next.delete(key);localStorage.setItem(storageKey,JSON.stringify([...next]));window.dispatchEvent(new Event(EVENT));return true;}catch{return false;}
 },[enabled,owner,state?.owner]);
 return {owner:enabled&&owner&&state?.owner===owner?owner:null,saved:enabled&&owner&&state?.owner===owner?state.values:EMPTY,ready:!!(enabled&&owner&&state?.owner===owner),toggle};
}
