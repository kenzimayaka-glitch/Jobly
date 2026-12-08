"use client";
import Link from "next/link";
import {ArrowUpRight,Briefcase,ClipboardCheck,Sparkles,GraduationCap} from "lucide-react";
import {useI18n} from "@/lib/i18n";
type Job={source:"discovery"|"recruiter";id:string;title:string;location:string|null;company:{name:string}|null;matchPercent:number};
export default function AlphaCandidateOverview({name,offers,applications,completion,jobs}:{name:string;offers:number|null;applications:number|null;completion:number|null;jobs:Job[]}){
 const {lang}=useI18n(),en=lang==="en";
 const cards=[{label:en?"Available jobs":"Offres disponibles",value:offers,href:"/jobs",icon:Briefcase},{label:en?"Applications sent":"Candidatures envoyées",value:applications,href:"/candidatures",icon:ClipboardCheck},{label:en?"Professional profile":"Profil professionnel",value:completion===null?null:completion+"%",href:"/career-os",icon:GraduationCap}];
 return <div className="alpha-candidate-content mx-auto max-w-5xl space-y-5 px-4 py-4 sm:px-6">
  <section className="alpha-candidate-hero relative overflow-hidden rounded-[28px] p-5 sm:p-8">
   <div className="relative z-10 max-w-xl"><p className="text-xs font-bold uppercase tracking-widest">{en?"Your overview":"Votre synthèse"}</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{en?"Welcome":"Bienvenue"}{name?", "+name:""}</h1><p className="mt-2 text-sm leading-relaxed">{en?"Your opportunities, applications and career at a glance.":"Vos opportunités, vos candidatures et votre progression en un coup d’œil."}</p>
   <Link href="/ai/companion" className="alpha-candidate-action mt-5 inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-bold"><Sparkles size={18}/>{en?"Talk to J’IA":"Parler à J’IA"}</Link></div>
  </section>
  <section aria-label={en?"Overview indicators":"Indicateurs de synthèse"} className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-3">
   {cards.map(({label,value,href,icon:Icon})=><Link key={href} href={href} className="jobly-card-unified alpha-candidate-card min-w-0 rounded-2xl p-4"><Icon size={22} aria-hidden="true"/><p className="mt-3 text-2xl font-extrabold tabular-nums">{value??"—"}</p><p className="mt-1 text-sm font-semibold">{label}</p>{value===null&&<p className="mt-1 text-xs">{en?"Unavailable":"Indisponible"}</p>}</Link>)}
  </section>
  <section className="jobly-card-unified alpha-candidate-card rounded-[24px] p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold">{en?"Recommended jobs":"Offres recommandées"}</h2><Link className="alpha-candidate-link inline-flex min-h-11 items-center gap-1 text-sm font-bold" href="/jobs?focus=match">{en?"See jobs":"Voir les emplois"}<ArrowUpRight size={16}/></Link></div>
   {jobs.length?<div className="mt-3 divide-y divide-line">{jobs.map(job=><Link key={job.source+":"+job.id} href={"/jobs/"+encodeURIComponent(job.id)+"?source="+job.source} className="flex min-h-[76px] items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="font-bold">{job.title}</p><p className="mt-1 text-sm">{[job.company?.name,job.location].filter(Boolean).join(" · ")|| (en?"Details in listing":"Détails dans l’offre")}</p></div><span className="shrink-0 text-sm font-bold tabular-nums">{job.matchPercent}%</span><ArrowUpRight size={16}/></Link>)}</div>:<p className="mt-3 text-sm">{en?"No recommendations loaded yet. Explore available jobs.":"Aucune recommandation chargée. Explorez les offres disponibles."}</p>}
  </section>
 </div>;
}
