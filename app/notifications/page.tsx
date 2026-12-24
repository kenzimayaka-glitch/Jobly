"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {Bell,RefreshCw,ArrowUpRight} from "lucide-react";
import {getSupabaseClient} from "@/lib/supabase";
import {getJoblySessionManager} from "@/lib/session-manager";
import {notificationDestination} from "@/lib/notification-navigation";
import {useI18n} from "@/lib/i18n";
import JoblyNotificationPreferences from "@/components/JoblyNotificationPreferences";
type Notice={id:string;title:string;body:string|null;link:string|null;readAt:string|null;createdAt:string};
export default function NotificationsPage(){
 const router=useRouter();const {lang}=useI18n();const en=lang==="en";
 const [items,setItems]=useState<Notice[]>([]),[state,setState]=useState<"loading"|"ready"|"error"|"anonymous"|"offline">("loading"),[message,setMessage]=useState(""),[unreadOnly,setUnreadOnly]=useState(false),[busy,setBusy]=useState<string|null>(null);
 const generation=useRef(0),owner=useRef<string|null>(null);
 const load=useCallback(async()=>{
  const g=++generation.current;setItems([]);setBusy(null);setMessage("");setState("loading");
  try{
   const session=await getJoblySessionManager().getSession();if(g!==generation.current)return;
   if(!session){owner.current=null;setState("anonymous");return;}
   owner.current=session.user.id;
   if(!navigator.onLine){setState("offline");return;}
   const res=await getJoblySessionManager().authenticatedFetch("/api/notifications?limit=50",{cache:"no-store"});
   if(g!==generation.current||owner.current!==session.user.id)return;
   if(res.status===401){setState("anonymous");return;}if(!res.ok)throw Error("load");
   const data=await res.json();if(g!==generation.current)return;
   setItems(Array.isArray(data.notifications)?data.notifications:[]);setState("ready");
  }catch{if(g===generation.current)setState(navigator.onLine?"error":"offline");}
 },[]);
 useEffect(()=>{
  const clear=()=>{generation.current++;owner.current=null;setItems([]);setBusy(null);setState("anonymous");};
  const {data:{subscription}}=getSupabaseClient().auth.onAuthStateChange((event,s)=>{if(event==="SIGNED_OUT")clear();else if(event==="SIGNED_IN"&&s?.user.id!==owner.current){clear();window.setTimeout(()=>void load(),0);}});
  const offline=()=>{generation.current++;setItems([]);setBusy(null);setState("offline");};
  const visible=()=>{if(document.visibilityState==="visible")void load();};
  window.addEventListener("jobly:device-session-revoked",clear);window.addEventListener("online",load);window.addEventListener("offline",offline);document.addEventListener("visibilitychange",visible);void load();
  return()=>{generation.current++;subscription.unsubscribe();window.removeEventListener("jobly:device-session-revoked",clear);window.removeEventListener("online",load);window.removeEventListener("offline",offline);document.removeEventListener("visibilitychange",visible);};
 },[load]);
 async function read(n:Notice,open=false){
  if(busy||state!=="ready")return;
  const g=generation.current;const id=owner.current;setBusy(n.id);setMessage("");
  try{
   if(!id||(await getJoblySessionManager().getSession())?.user.id!==id||g!==generation.current)return;
   let destination:string|null=null;
   if(!n.readAt||open){const res=await getJoblySessionManager().authenticatedFetch("/api/notifications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:n.id,open})});if(!res.ok)throw Error("read");const data=await res.json();if(g!==generation.current)return;setItems(prev=>prev.map(x=>x.id===n.id?{...x,readAt:data.notification.readAt}:x));
     if(open&&data.stale){setMessage(en?"This match is no longer available.":"Cette correspondance n’est plus disponible.");return;}
     if(open)destination=notificationDestination(data.destination);
   }
   if(open&&destination&&g===generation.current)router.push(destination);
  }catch{if(g===generation.current)setMessage(en?"Action unavailable. Try again.":"Action indisponible. Réessayez.");}
  finally{if(g===generation.current)setBusy(null);}
 }
 const shown=unreadOnly?items.filter(n=>!n.readAt):items;
 return <main className="alpha-candidate-surface min-h-[100dvh] px-4 py-5"><div className="mx-auto max-w-3xl space-y-4">
 <header className="flex items-center justify-between gap-3"><button type="button" onClick={()=>router.back()} className="alpha-filter min-h-11 rounded-full border px-4">← {en?"Back":"Retour"}</button><button type="button" aria-label={en?"Refresh":"Actualiser"} onClick={()=>void load()} className="alpha-filter grid h-11 w-11 place-items-center rounded-full border"><RefreshCw size={20}/></button></header>
 <section className="alpha-candidate-hero rounded-[26px] p-5"><Bell aria-hidden="true"/><h1 className="mt-3 text-3xl font-extrabold">Notifications</h1><p className="mt-2 text-sm">{state==="ready"?(en?"Unread in the latest notifications: ":"Non lues parmi les dernières notifications : ")+items.filter(n=>!n.readAt).length:(en?"Your account updates":"Les actualités de votre compte")}</p></section>
 {state!=="ready"?<section role="status" className="alpha-candidate-card rounded-2xl border p-5">{state==="loading"?(en?"Loading…":"Chargement…"):state==="offline"?(en?"Connect to view notifications.":"Connectez-vous au réseau pour consulter vos notifications."):state==="anonymous"?(en?"Sign in to view notifications.":"Connectez-vous à JOBLY pour consulter vos notifications."):(en?"Notifications unavailable.":"Notifications indisponibles.")}{state==="anonymous"&&<button className="mt-3 block font-bold underline" onClick={()=>router.push("/")}>{en?"Sign in":"Se connecter"}</button>}{state==="error"&&<button className="mt-3 block font-bold underline" onClick={()=>void load()}>{en?"Retry":"Réessayer"}</button>}</section>:<>
 <JoblyNotificationPreferences/><div className="flex gap-2">{[false,true].map(v=><button key={String(v)} type="button" aria-pressed={unreadOnly===v} onClick={()=>setUnreadOnly(v)} className={"alpha-filter min-h-11 rounded-full border px-4 "+(unreadOnly===v?"alpha-selected":"")}>{v?(en?"Unread":"Non lues"):(en?"All":"Toutes")}</button>)}</div>
 {!shown.length&&<p role="status" className="alpha-candidate-card rounded-2xl border p-5">{en?"No notifications in this view.":"Aucune notification dans cette vue."}</p>}
 {shown.map(n=><article key={n.id} className="jobly-card-unified alpha-candidate-card rounded-2xl border p-4"><div className="flex items-start justify-between gap-2"><h2 className="font-bold break-words">{n.title}</h2>{!n.readAt&&<span className="text-xs font-semibold">{en?"New":"Nouvelle"}</span>}</div><p className="mt-2 whitespace-pre-wrap break-words text-sm">{n.body}</p><time dateTime={n.createdAt} className="mt-2 block text-xs">{new Date(n.createdAt).toLocaleString(en?"en-GB":"fr-FR")}</time><div className="mt-3 flex flex-wrap gap-2">{!n.readAt&&<button disabled={!!busy} onClick={()=>void read(n)} className="alpha-filter min-h-11 rounded-full border px-4">{en?"Mark as read":"Marquer comme lue"}</button>}{notificationDestination(n.link)&&<button disabled={!!busy} onClick={()=>void read(n,true)} className="alpha-filter inline-flex min-h-11 items-center gap-1 rounded-full border px-4">{en?"Open":"Ouvrir"}<ArrowUpRight size={16}/></button>}</div></article>)}</>}
 {message&&<p role="alert">{message}</p>}</div></main>;
}
