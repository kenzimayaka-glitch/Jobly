"use client";

import {useScopedNativeLogin} from "@/components/useScopedNativeLogin";
import { FormEvent, useState,useRef } from "react";
import { useRouter } from "next/navigation";
import {loginWithUsernamePassword} from "@/lib/auth";
import {getSupabaseClient} from "@/lib/supabase";
import {JOBLY_IDENTITY_V2} from "@/lib/identity-v2";
import {MANAGED_ACTIVATION_ENABLED} from "@/lib/managed-activation-policy";

export default function InstitutionLoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const inFlight=useRef(false);
  async function authenticate(id:string,secret:string) {
    if(inFlight.current)throw Error("Connexion indisponible. Réessayez.");
    if(!id||!secret)throw Error("Connexion impossible. Réessayez.");
    inFlight.current=true;
    setLoading(true); setError("");
    try {
      if(JOBLY_IDENTITY_V2||MANAGED_ACTIVATION_ENABLED){
        const {session}=await loginWithUsernamePassword(id,secret);
        const membership=await fetch("/api/institution/overview",{headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"});
        if(!membership.ok){await getSupabaseClient().auth.signOut({scope:"local"});throw Error("Une habilitation institutionnelle active est requise.");}
        router.replace("/institution");return;
      }
      const response = await fetch("/api/institution/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login:id, password:secret }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Connexion impossible.");
      router.replace("/institution");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Connexion impossible.");throw e;
    } finally { inFlight.current=false;setLoading(false); }
  }
  const native=useScopedNativeLogin("/institution/login",authenticate);
  function submit(event:FormEvent){event.preventDefault();void authenticate(login,password).catch(()=>{});}

  return (
    <main className="min-h-[100dvh] grid place-items-center bg-slate-50 px-6">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm border border-slate-200">
        <p className="text-sm font-medium text-[#22448B]">JOBLY · Partenaires institutionnels</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">Accéder à votre dashboard</h1>
        <p className="mt-2 text-sm text-slate-600">Utilisez les identifiants remis par votre référent Jobly.</p>
        <label className="mt-6 block text-sm font-medium text-slate-700">Identifiant institutionnel<input value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#22448B]" /></label>
        <label className="mt-4 block text-sm font-medium text-slate-700">Mot de passe<input value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="current-password" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#22448B]" /></label>
        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button disabled={loading} className="mt-6 w-full rounded-xl bg-[#22448B] px-5 py-3 font-medium text-white disabled:opacity-60">{loading ? "Connexion…" : "Ouvrir mon dashboard"}</button>
        {native.available&&<button type="button" disabled={loading} onClick={native.open} className="mt-3 w-full min-h-12 rounded-xl border">Connexion Android native</button>}
        {MANAGED_ACTIVATION_ENABLED&&<a href="/auth/activation" className="mt-4 block text-center text-sm text-blue-700 underline">Première connexion</a>}
        {(JOBLY_IDENTITY_V2||MANAGED_ACTIVATION_ENABLED)&&<a href="/?screen=forgot" className="mt-3 block text-center text-sm text-blue-700 underline">Mot de passe oublié</a>}
        <p className="mt-4 text-center text-xs text-slate-500">Pour un nouvel accès, contactez votre référent Jobly.</p>
      </form>
    </main>
  );
}
