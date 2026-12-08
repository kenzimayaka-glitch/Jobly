"use client";
import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {useI18n} from "@/lib/i18n";
export type WorkspaceMetric={label:string;value:string|number|null;href?:string};
export type WorkspaceAction={label:string;description?:string;href:string};
export function AlphaWorkspaceOverview({eyebrow,title,description,metrics=[],actions=[]}:{eyebrow:string;title:string;description:string;metrics?:WorkspaceMetric[];actions?:WorkspaceAction[]}){
 const {lang}=useI18n();const en=lang==="en";
 return <section className="alpha-workspace-overview space-y-4">
  <div className="alpha-candidate-hero rounded-[26px] p-5 sm:p-7"><p className="text-xs font-bold uppercase tracking-widest">{eyebrow}</p><h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">{title}</h1><p className="mt-2 max-w-xl text-sm leading-relaxed">{description}</p></div>
  {metrics.length>0&&<div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-3">{metrics.map(m=>{const content=<><p className="text-sm font-semibold">{m.label}</p><p className="mt-2 text-2xl font-extrabold tabular-nums break-words">{m.value??"—"}</p>{m.value===null&&<p className="text-xs">{en?"Unavailable":"Indisponible"}</p>}</>;return m.href?<Link href={m.href} key={m.label} className="jobly-card-unified alpha-candidate-card rounded-2xl p-4">{content}</Link>:<article key={m.label} className="jobly-card-unified alpha-candidate-card rounded-2xl p-4">{content}</article>})}</div>}
  {actions.length>0&&<div className="grid gap-2 sm:grid-cols-2">{actions.map(a=><Link key={a.href} href={a.href} className="jobly-card-unified alpha-candidate-card flex min-h-[64px] items-center gap-3 rounded-2xl p-4"><div className="min-w-0 flex-1"><p className="font-bold">{a.label}</p>{a.description&&<p className="mt-1 text-xs">{a.description}</p>}</div><ArrowUpRight size={18} aria-hidden="true"/></Link>)}</div>}
 </section>
}
