"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import JoblyLogo from "./JoblyLogo";
import {Menu,MoreVertical,MoreHorizontal} from "lucide-react";
import ExperienceMenu, {type ExperienceMenuItem} from "./ExperienceMenu";
import {ALPHA_DRAWER,ALPHA_ACCOUNT,alphaLabel} from "@/lib/alpha-navigation";
import {useAndroidAlphaNavigation} from "./useAndroidAlphaNavigation";
import {TALENT_NAV,RECRUITER_NAV,PARTNER_NAV} from "./BottomNav";
import { useI18n } from "@/lib/i18n";
import { getSupabaseClient } from "@/lib/supabase";

type Role = "talent" | "recruiter" | "partner";

const HOME: Record<Role, string> = { talent: "/dashboard", recruiter: "/recruiter", partner: "/partner" };
const PROFILE: Record<Role, string> = { talent: "/talent/profile", recruiter: "/recruiter/profile", partner: "/partner/profile" };

/** Déduit l’écosystème : prop explicite > thème > libellé d’eyebrow (FR/EN) > URL courante. */
function resolveRole(role: Role | undefined, theme: string, eyebrow: string | undefined, pathname: string): Role {
  if (role) return role;
  if (theme === "talent") return "talent";
  if (/^(recruiter|recruteur)$/i.test((eyebrow ?? "").trim())) return "recruiter";
  if (/^(partner|partenaire)$/i.test((eyebrow ?? "").trim())) return "partner";
  if (pathname.startsWith("/recruiter")) return "recruiter";
  if (pathname.startsWith("/partner")) return "partner";
  return "talent";
}

export default function PageHeader({
  label,
  eyebrow,
  initial = "•",
  avatarUrl,
  onBack,
  theme = "default",
  role,
  transparent = false,
  portraitHome = false,
  contextActions = [],
}: {
  label: string;
  eyebrow?: string;
  initial?: string;
  avatarUrl?: string;
  onBack?: () => void;
  theme?: "default" | "talent";
  role?: Role;
  transparent?: boolean;
  portraitHome?: boolean;
  contextActions?: ExperienceMenuItem[];
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const { t, lang } = useI18n();
  const alpha=useAndroidAlphaNavigation();
  const [account,setAccount]=useState(false);
  const [canSwitchAdmin, setCanSwitchAdmin] = useState(false);
  const [drawer,setDrawer]=useState(false);const [overflow,setOverflow]=useState(false);
  const eco = resolveRole(role, theme, eyebrow, pathname);
  const destinations=alpha?ALPHA_DRAWER[eco].map(i=>({href:i.href,label:alphaLabel(i,lang)})):(eco==="talent"?TALENT_NAV:eco==="recruiter"?RECRUITER_NAV:PARTNER_NAV).map(i=>({href:i.href,label:i.labelKey?t(i.labelKey):i.label}));
  const accountItems=ALPHA_ACCOUNT[eco].map(i=>({href:i.href,label:alphaLabel(i,lang)}));
  const immersiveHome=portraitHome&&eco==="talent"&&pathname==="/dashboard";
  const globalOptions=[{label:t("header.openProfile"),href:PROFILE[eco]},{label:"Paramètres et sauvegarde",href:"/settings"},{label:"Aide et support",href:"/support"},{label:t("header.notifications"),href:"/notifications"}];

  const homeOptions=Array.from(new Map([...contextActions,...accountItems,...globalOptions].map(item=>[item.href??item.label,item])).values());
  useEffect(() => {
    let alive = true;
    setCanSwitchAdmin(false);
    if (pathname.startsWith("/admin")) return () => { alive = false; };
    (async () => {
      const session = await getSupabaseClient().auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) return;
      const response = await fetch("/api/me", { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
      const body = await response.json().catch(() => ({}));
      if (alive && response.ok) setCanSwitchAdmin(Boolean(body.capabilities?.canSwitchAdmin));
    })().catch(() => {});
    return () => { alive = false; };
  }, [pathname]);

  async function switchToAdmin() {
    const session = await getSupabaseClient().auth.getSession();
    const token = session.data.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/admin/context", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "ADMIN" }),
    });
    if (response.ok) router.push("/admin");
  }

  return (
    <><header className={`sticky top-0 z-30 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 ${transparent ? "border-b-0 bg-transparent shadow-none backdrop-blur-0" : "border-b border-line bg-white/95 shadow-[0_6px_24px_rgba(10,25,49,.04)] backdrop-blur-xl"}`}>
      <div className="mx-auto flex max-w-5xl items-center justify-between">
        <div className="flex min-w-0 items-center gap-1"><button type="button" aria-label="Ouvrir la navigation" aria-haspopup="dialog" aria-expanded={drawer} className="jobly-menu-button" onClick={()=>setDrawer(true)}><Menu size={22}/></button><button
          type="button"
          onClick={() => (onBack ? onBack() : router.push(HOME[eco]))}
          aria-label={t("header.backHome")}
          className="jobly-focus flex min-h-[44px] items-center gap-2 rounded-xl"
        >
          <JoblyLogo size="header" showTagline />
        </button></div>

        <div className="flex items-center gap-2.5">
          {canSwitchAdmin && (
            <button type="button" onClick={switchToAdmin} aria-label="Ouvrir l'espace administrateur" title="Espace ADMIN" className="jobly-focus rounded-full border border-[#DCE4F0] bg-[#10264A] px-3 py-2 text-[10px] font-black text-white transition hover:bg-[#1A3B70]">
              ADMIN ↗
            </button>
          )}
          {!alpha && !immersiveHome && <button
            type="button"
            onClick={() => router.push("/notifications")}
            aria-label={t("header.notifications")}
            className="jobly-focus relative flex h-11 w-11 items-center justify-center rounded-full bg-canari-blue-soft text-canari-blue transition active:scale-95"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </button>}

          {!immersiveHome&&<button type="button" onClick={() => alpha?setAccount(true):router.push(PROFILE[eco])} aria-label={t("header.openProfile")} className="jobly-focus rounded-full">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt={t("header.profilePhoto")} className="h-11 w-11 rounded-full border-2 border-white object-cover shadow-[0_4px_12px_rgba(11,31,75,0.12)]" />
            ) : (
              <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-canari text-sm font-black text-ink shadow-[0_4px_12px_rgba(11,31,75,0.12)]">
                {initial}
              </span>
            )}
          </button>}
          {(immersiveHome||!alpha||contextActions.length>0)&&<button type="button" aria-label="Autres options" aria-haspopup="dialog" aria-expanded={overflow} className={immersiveHome?"jobly-menu-button jobly-portrait-menu":"jobly-menu-button"} onClick={()=>setOverflow(true)}>{immersiveHome?<MoreHorizontal size={26}/>:<MoreVertical size={22}/>}</button>}
        </div>
      </div>

      {(eyebrow || label) && (
        <div className="mx-auto mt-2 max-w-5xl">
          {eyebrow && <div className="text-[11px] font-black uppercase tracking-wider text-canari-blue">{eyebrow}</div>}
          {label && <div className="text-[13px] font-semibold text-muted">{label}</div>}
        </div>
      )}
    </header><ExperienceMenu open={drawer} onClose={()=>setDrawer(false)} title="Navigation JOBLY" items={destinations}/><ExperienceMenu open={overflow} onClose={()=>setOverflow(false)} title="Autres options" side="right" items={immersiveHome?homeOptions:alpha?contextActions:globalOptions}/>{alpha&&<ExperienceMenu open={account} onClose={()=>setAccount(false)} title={lang==="en"?"My account":"Mon compte"} side="right" items={accountItems}/>}</>
  );
}
