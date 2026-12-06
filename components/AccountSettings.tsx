"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "../lib/supabase";
import SubscriptionCard from "./SubscriptionCard";
import JiaPreferences from "./JiaPreferences";
import { useTheme, type ThemeMode } from "./ThemeProvider";

export default function AccountSettings({ ecosystem, backHref, accent = "blue" }: { ecosystem: "TALENT" | "RECRUITER" | "PARTNER"; backHref: string; accent?: "blue" | "yellow" }) {
  const router = useRouter();
  const { mode: themeMode, setThemeMode } = useTheme();
  const [message, setMessage] = useState("");
  const [notifications, setNotifications] = useState(true);
  const [privateProfile, setPrivateProfile] = useState<boolean | null>(null);
  const [visibilityBusy, setVisibilityBusy] = useState(false);
  const [visibilityMessage, setVisibilityMessage] = useState("");
  useEffect(() => {
    if (ecosystem !== "TALENT") return;
    const controller = new AbortController();
    setPrivateProfile(null);
    setVisibilityMessage("");
    (async () => {
      try {
        const session = await getSupabaseClient().auth.getSession();
        const token = session.data.session?.access_token;
        if (!token) throw new Error("Connexion requise.");
        const res = await fetch("/api/talent/discoverability", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: controller.signal });
        const body = await res.json();
        if (!res.ok || typeof body.publicDiscoverable !== "boolean") throw new Error(body.message || "Visibilité indisponible.");
        if (!controller.signal.aborted) setPrivateProfile(!body.publicDiscoverable);
      } catch (error) {
        if (!controller.signal.aborted) setVisibilityMessage(error instanceof Error ? error.message : "Visibilité indisponible.");
      }
    })();
    return () => controller.abort();
  }, [ecosystem]);

  async function changeVisibility() {
    if (privateProfile === null || visibilityBusy) return;
    setVisibilityBusy(true);
    setVisibilityMessage("");
    try {
      const session = await getSupabaseClient().auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) throw new Error("Connexion requise.");
      const res = await fetch("/api/talent/discoverability", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ publicDiscoverable: privateProfile }), cache: "no-store" });
      const body = await res.json();
      if (!res.ok || body.ok !== true || body.publicDiscoverable !== privateProfile) throw new Error(body.message || "Visibilité non confirmée.");
      setPrivateProfile(!body.publicDiscoverable);
      setVisibilityMessage("Visibilité enregistrée.");
    } catch (error) {
      setPrivateProfile(null);
      setVisibilityMessage((error instanceof Error ? error.message : "Visibilité non confirmée.") + " Rechargez la page pour vérifier.");
    } finally { setVisibilityBusy(false); }
  }
  const [language, setLanguage] = useState("fr");
  const [aiBonus, setAiBonus] = useState<{granted:number; remaining:number} | null>(null);
  useEffect(() => { if (ecosystem !== "TALENT") return; let cancelled=false; (async()=>{ const session=await getSupabaseClient().auth.getSession(); const token=session.data.session?.access_token; if(!token)return; const res=await fetch("/api/talent/ai-bonus",{headers:{Authorization:`Bearer ${token}`},cache:"no-store"}); const body=await res.json().catch(()=>null); if(!cancelled&&res.ok)setAiBonus(body); })(); return()=>{cancelled=true}; },[ecosystem]);
  const bg = accent === "yellow" ? "bg-[#FFE135] text-navy" : "bg-jobly-blue text-white";

  async function logout() {
    setMessage("Déconnexion…");
    const { error } = await getSupabaseClient().auth.signOut();
    if (error) { setMessage(error.message || "Déconnexion impossible."); return; }
    localStorage.removeItem("jobly:gmail-connection");
    router.replace("/");
  }

  return <div className="space-y-4">
    <section className="jobly-appearance-panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-extrabold">Apparence</h2>
          <p className="mt-1 text-xs leading-5 opacity-75">Choisissez l’ambiance de Jobly sur tous vos appareils.</p>
        </div>
        <span className="jobly-appearance-mark" aria-hidden="true">✦</span>
      </div>
      <div className="jobly-theme-options mt-4" role="group" aria-label="Thème de l’application">
        {([
          { value: "light", label: "Jour", icon: "☀" },
          { value: "dark", label: "Nuit", icon: "☾" },
          { value: "system", label: "Système", icon: "◐" },
        ] as { value: ThemeMode; label: string; icon: string }[]).map((option) => (
          <button
            key={option.value}
            type="button"
            className="jobly-theme-option"
            data-active={themeMode === option.value}
            aria-pressed={themeMode === option.value}
            onClick={() => setThemeMode(option.value)}
          >
            <span className="text-lg leading-none" aria-hidden="true">{option.icon}</span>
            <span>{option.label}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-5 opacity-70">Le mode Système suit automatiquement les préférences d’affichage de votre téléphone ou ordinateur.</p>
    </section>
    <section className="rounded-[24px] bg-white p-5 shadow-sm">
      <h2 className="font-heading text-lg font-extrabold">Préférences</h2>
      <label className="mt-4 flex items-center justify-between gap-4 text-sm font-bold"><span>Notifications Jobly</span><button type="button" onClick={()=>setNotifications(v=>!v)} className={`h-7 w-12 rounded-full p-1 ${notifications ? "bg-jobly-blue" : "bg-slate-200"}`}><span className={`block h-5 w-5 rounded-full bg-white transition-transform ${notifications ? "translate-x-5" : ""}`}/></button></label>
      {ecosystem === "TALENT" && <div className="mt-4">
        <div className="flex items-center justify-between gap-4 text-sm font-bold"><span>Masquer mon profil dans la découverte</span><button type="button" role="switch" aria-label="Masquer mon profil dans la découverte" aria-checked={privateProfile === true} disabled={privateProfile === null || visibilityBusy} onClick={changeVisibility} className={`h-7 w-12 rounded-full p-1 disabled:opacity-50 ${privateProfile ? "bg-jobly-blue" : "bg-slate-200"}`}><span className={`block h-5 w-5 rounded-full bg-white transition-transform ${privateProfile ? "translate-x-5" : ""}`}/></button></div>
        <p className="mt-2 text-xs leading-5 text-jobly-gray">Masque le profil dans la recherche de talents. Les liens publics de photos déjà partagés ne sont pas révoqués par ce réglage.</p>
        {visibilityMessage && <p role="status" className="mt-2 text-xs font-bold">{visibilityMessage}</p>}
      </div>}
      <label className="mt-4 block text-sm font-bold">Langue<select value={language} onChange={e=>setLanguage(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"><option value="fr">Français</option><option value="en">English</option></select></label>
    </section>
    {ecosystem === "TALENT" && aiBonus && <section className="rounded-[24px] border border-[#DCE5F1] bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-4"><div><h2 className="font-heading text-lg font-extrabold">Crédits J’IA</h2><p className="mt-1 text-xs text-jobly-gray">Bonus de bienvenue à usage unique.</p></div><div className="rounded-full bg-[#FFF7C7] px-4 py-2 text-sm font-black text-navy">{aiBonus.remaining} / {aiBonus.granted}</div></div><p className="mt-3 text-xs leading-5 text-jobly-gray">Les crédits consommés correspondent aux actions J’IA. Le bonus de bienvenue n’est pas un abonnement et ne se renouvelle pas.</p></section>}
    <JiaPreferences ecosystem={ecosystem} />
    <SubscriptionCard ecosystem={ecosystem} />
    <section className="rounded-[24px] bg-white p-5 shadow-sm">
      <h2 className="font-heading text-lg font-extrabold">Sécurité & confidentialité</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2"><button onClick={()=>router.push("/auth/reset-password")} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-extrabold">Changer mon mot de passe</button><button onClick={()=>setMessage("Les données sensibles restent gérées par les contrôles d'accès du compte Jobly.")} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-extrabold">Voir mes contrôles</button></div>
    </section>
    <section className="rounded-[24px] border border-red-100 bg-white p-5 shadow-sm">
      <h2 className="font-heading text-lg font-extrabold">Session Jobly</h2><p className="mt-1 text-xs text-jobly-gray">Écosystème actuel : {ecosystem}. La déconnexion ferme la session Jobly.</p>
      <button onClick={logout} className="mt-4 w-full rounded-2xl bg-red-600 py-3 font-black text-white">Se déconnecter de Jobly</button>
      {message && <p className="mt-3 text-xs font-bold text-jobly-gray">{message}</p>}
    </section>
    <button onClick={()=>router.push(backHref)} className={`w-full rounded-2xl py-3.5 font-black ${bg}`}>Retour à mon profil</button>
  </div>;
}
