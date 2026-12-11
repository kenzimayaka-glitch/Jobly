"use client";
import {useScopedNativeLogin} from "@/components/useScopedNativeLogin";
import { useState,useRef } from "react";
import { useRouter } from "next/navigation";
import { loginWithUsernamePassword } from "../../../lib/auth";
import { getSupabaseClient } from "../../../lib/supabase";

export default function PartnerLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const inFlight=useRef(false);
  async function authenticate(id:string,secret:string) {
    if(inFlight.current)throw Error("Connexion indisponible. Réessayez.");
    if(!id||!secret)throw Error("Connexion impossible. Réessayez.");
    inFlight.current=true;
    setBusy(true);
    setMessage("");
    try {
      await loginWithUsernamePassword(id, secret);
      const s = await getSupabaseClient().auth.getSession();
      const token = s.data.session?.access_token;
      if (!token) throw new Error("Session non créée.");
      const r = await fetch("/api/mobility/partner/me", { headers: { Authorization: `Bearer ${token}` } });
      const body = await r.json().catch(() => ({}));
      const provider=body.provider;
      if (!r.ok || provider?.status!=="ACTIVE" || provider?.kycStatus!=="VERIFIED" || !["FINANCE","HOUSING","TRANSPORT"].includes(provider?.providerType)) {
        await getSupabaseClient().auth.signOut();
        throw new Error("Ce compte n’est pas un prestataire Mobility actif et vérifié.");
      }
      localStorage.setItem("jobly-mobility-partner-type", provider.providerType);
      router.push("/bons-plans/mobility/partner/dashboard");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Connexion impossible.");
      throw e;
    } finally {
      inFlight.current=false;setBusy(false);
    }
  }
  const native=useScopedNativeLogin("/partner/login",authenticate);
  function enter(){void authenticate(username,password).catch(()=>{});}

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-white px-5">
      <div className="w-full max-w-sm rounded-[24px] border p-6 shadow-sm">
        <span className="text-xs font-black text-[#0A3D9C]">JOBLY MOBILITY</span>
        <h1 className="mt-3 text-2xl font-black">Connexion partenaire</h1>
        <p className="mt-1 text-sm text-slate-500">Utilise ton compte JOBLY (identifiant + mot de passe).</p>
        <input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Identifiant" autoComplete="username" className="mt-5 w-full rounded-2xl border p-3"/>
        <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mot de passe" autoComplete="current-password" className="mt-3 w-full rounded-2xl border p-3"/>
        {message && <p className="mt-3 text-sm font-bold text-red-600">{message}</p>}
        <button disabled={busy} onClick={enter} className="mt-5 w-full rounded-full bg-[#FFE135] px-5 py-3 font-black disabled:opacity-50">{busy ? "Connexion…" : "Entrer"}</button>
        {native.available&&<button type="button" disabled={busy} onClick={native.open} className="mt-3 w-full min-h-12 rounded-xl border">Connexion Android native</button>}
        {process.env.NEXT_PUBLIC_JOBLY_MANAGED_ACTIVATION_ENABLED==="true"&&<a href="/auth/activation" className="mt-4 block text-center text-sm text-blue-700 underline">Première connexion</a>}
        <a href="/?screen=forgot" className="mt-3 block text-center text-sm text-blue-700 underline">Mot de passe oublié</a>
      </div>
    </main>
  );
}
