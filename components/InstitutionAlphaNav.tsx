"use client";
import {usePathname,useRouter} from "next/navigation";
import {useAndroidAlphaNavigation} from "./useAndroidAlphaNavigation";
import {useNativeAlphaTabs} from "./useNativeAlphaTabs";
import {useI18n} from "@/lib/i18n";
import {ALPHA_TABS,alphaLabel} from "@/lib/alpha-navigation";
export default function InstitutionAlphaNav({authorized}:{authorized:boolean}){
 const path=usePathname()??"";const router=useRouter();const android=useAndroidAlphaNavigation();const {lang}=useI18n();
 const native=useNativeAlphaTabs(android&&authorized,"institution",path,lang);
 if(!android||!authorized||native)return null;
 return <nav aria-label={lang==="en"?"Institution navigation":"Navigation institution"} className="fixed inset-x-0 bottom-0 z-40 flex justify-center gap-3 border-t bg-white p-3">{ALPHA_TABS.institution.map(t=><button key={t.href} aria-current={path===t.href?"page":undefined} className="rounded-xl px-4 py-2 text-sm font-bold" onClick={()=>router.push(t.href)}>{alphaLabel(t,lang)}</button>)}</nav>;
}
