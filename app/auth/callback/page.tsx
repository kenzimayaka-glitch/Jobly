"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { finishGmailConnection } from "@/lib/gmailService";

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/ecosystem";
  return value;
}

function AuthCallbackInner() {
  const router = useRouter();
  const initialParams = useSearchParams();
  const searchParams = useRef(initialParams).current;
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const next = safeNext(searchParams.get("next"));
    const code = searchParams.get("code");
    const tokenHash = searchParams.get("token_hash");
    const type = searchParams.get("type");
    const gmailRequested = searchParams.get("gmail") === "1";

    async function finishCallback() {
      let unsubscribe: (() => void) | undefined;
      try {
        if (gmailRequested) {
          // Hide the one-time code before initializing the regular auth client.
          window.history.replaceState(window.history.state, "", "/auth/callback");
          if (!mounted) return;
          await finishGmailConnection(code);
          if (mounted) router.replace("/recruiter/settings?gmail=1");
          return;
        }
        const supabase = getSupabaseClient();
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        } else if (tokenHash) {
          const otpType = type === "recovery" ? "recovery" : "email";
          const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
          if (verifyError) throw verifyError;
        }

        const sessionNow = await supabase.auth.getSession();
        if (sessionNow.data.session) {
          const session = sessionNow.data.session as typeof sessionNow.data.session & {
            provider_token?: string | null;
            provider_refresh_token?: string | null;
          };
          if(session.user.app_metadata?.jobly_managed_v2===true||session.user.app_metadata?.jobly_activation_pending===true){
            const gate=await fetch("/api/auth/identity-status",{headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"});
            if(!gate.ok){
              await supabase.auth.signOut({scope:"local"});
              throw new Error("Votre compte doit être activé avant de poursuivre.");
            }
          }
          let destination = next;
          if (session.user.app_metadata?.provider === "google") {
            const identityResponse = await fetch("/api/auth/identity-status", {
              method: "GET",
              headers: { Authorization: `Bearer ${session.access_token}` },
              cache: "no-store",
            });
            const identity = await identityResponse.json().catch(() => ({}));
            if (!identityResponse.ok) {
              throw new Error(identity.message || "Impossible de vérifier ton identité JOBLY.");
            }
            if (identity.needsSetup) destination = "/onboarding?source=google";
          }
          if (mounted) router.replace(destination);
          return;
        }

        await new Promise<void>((resolve, reject) => {
          let settled = false;
          const finish = (fn: () => void) => {
            if (settled) return;
            settled = true;
            unsubscribe?.();
            fn();
          };
          const timeout = window.setTimeout(() => {
            finish(() => reject(new Error("La session de récupération n'a pas pu être créée. Ouvre le lien depuis le même navigateur puis réessaie.")));
          }, 5000);
          const listener = supabase.auth.onAuthStateChange((_event, session) => {
            if (session) {
              window.clearTimeout(timeout);
              finish(resolve);
            }
          });
          unsubscribe = () => listener.data.subscription.unsubscribe();
        });
        const late=await supabase.auth.getSession();
        if(late.data.session&&(late.data.session.user.app_metadata?.jobly_managed_v2===true||late.data.session.user.app_metadata?.jobly_activation_pending===true)){
          const gate=await fetch("/api/auth/identity-status",{headers:{Authorization:"Bearer "+late.data.session.access_token},cache:"no-store"});
          if(!gate.ok){await supabase.auth.signOut({scope:"local"});throw new Error("Votre compte doit être activé avant de poursuivre.");}
        }
        if (mounted) router.replace(next);
      } catch (err) {
        if (mounted) setError(gmailRequested ? "Vérifiez votre compte Google et les autorisations Gmail." : err instanceof Error ? err.message : "La vérification n'a pas pu être finalisée.");
      } finally {
        unsubscribe?.();
      }
    }

    void Promise.resolve().then(() => { if (mounted) return finishCallback(); });
    return () => { mounted = false; };
  }, [router, searchParams]);

  if (error) {
    return <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24, background: "#F7FAFF", color: "#16254A", fontFamily: "Arial, sans-serif" }}><section style={{ width: "min(100%, 520px)", background: "white", borderRadius: 24, padding: 24, boxShadow: "0 16px 50px rgba(22,37,74,.10)", textAlign: "center" }}><strong>Vérification JOBLY</strong><p>{error}</p><button onClick={() => router.replace("/")} style={{ border: 0, borderRadius: 14, padding: "13px 18px", background: "#2563EB", color: "white", fontWeight: 800 }}>Retour à Jobly</button></section></main>;
  }

  return <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "#F7FAFF", color: "#16254A", fontFamily: "Arial, sans-serif", fontWeight: 700 }}>Vérification sécurisée…</main>;
}

export default function AuthCallbackPage() {
  return <Suspense fallback={<main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "#F7FAFF", color: "#16254A", fontFamily: "Arial, sans-serif", fontWeight: 700 }}>Vérification sécurisée…</main>}><AuthCallbackInner /></Suspense>;
}
