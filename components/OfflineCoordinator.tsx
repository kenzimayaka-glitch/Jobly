"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {offlineBatch} from "@/lib/offline-batch";
import { useRouter, usePathname } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import {
  countPendingOfflineOperations,
  getOfflineUserId,
  getPendingOfflineOperations,
  removePendingOfflineOperations,
} from "@/lib/offline-store";

type Connectivity = "online" | "offline" | "syncing" | "attention";

export default function OfflineCoordinator() {
  const router = useRouter();
  const inWorkspace = usePathname() === "/offline";
  const [connectivity, setConnectivity] = useState<Connectivity>("online");
  const [pendingCount, setPendingCount] = useState(0);
  const [message, setMessage] = useState("");
  const generation=useRef(0),owner=useRef<string|null>(null),inFlight=useRef(false);

  const refreshCount = useCallback(async () => {
    const g=generation.current;
    try {
      const { data } = await getSupabaseClient().auth.getSession();
      const authUserId = data.session?.user?.id;
      const userId = authUserId ? getOfflineUserId(authUserId) : null;
      const count=userId?await countPendingOfflineOperations(userId):0;
      if(g===generation.current)setPendingCount(count);
    } catch {
      if(g===generation.current)setPendingCount(0);
    }
  }, []);

  const signOutRevokedSession = useCallback(async (accessToken:string) => {
    const session=(await getSupabaseClient().auth.getSession()).data.session;
    if(session?.access_token!==accessToken)return;
    try {
      await getSupabaseClient().auth.signOut({ scope: "local" });
    } catch {}
    window.dispatchEvent(new CustomEvent("jobly:device-session-revoked"));
    router.replace("/");
    setConnectivity("attention");
    setMessage("Cette connexion a été remplacée par une connexion plus récente. Reconnectez-vous pour continuer.");
  }, [router]);

  const synchronize = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.onLine) {
      setConnectivity("offline");
      await refreshCount();
      return;
    }
    if(inFlight.current)return;
    inFlight.current=true;
    const g=generation.current;
    try {
      const { data } = await getSupabaseClient().auth.getSession();
      if(g!==generation.current)return;
      const authUserId = data.session?.user?.id;
      if (!data.session?.access_token || !authUserId) {
        // A public visitor is not offline just because they have not signed in.
        // Only the browser's actual network state determines offline availability.
        setConnectivity(navigator.onLine ? "online" : "offline");
        setMessage("");
        await refreshCount();
        return;
      }
      const userId = getOfflineUserId(authUserId);
      if (!userId) {
        setConnectivity("online");
        setPendingCount(0);
        return;
      }
      const snapshotOperations=await getPendingOfflineOperations(userId);
      if(g!==generation.current)return;
      const operations=offlineBatch(snapshotOperations);
      if(snapshotOperations.length&&!operations.length){setConnectivity("attention");setMessage("Une modification dépasse la taille de synchronisation autorisée. Elle reste sur cet appareil.");setPendingCount(snapshotOperations.length);return;}
      if (!operations.length) {
        setConnectivity("online");
        setPendingCount(0);
        return;
      }

      setConnectivity("syncing");
      setMessage("");
      const response = await fetch("/api/offline/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`,
        },
        body: JSON.stringify({ userId, operations }),
        cache: "no-store",
      });
      if (response.status === 401) {
        if(g===generation.current)await signOutRevokedSession(data.session.access_token);
        return;
      }
      const payload = await response.json().catch(() => ({})) as { applied?: string[]; failed?: { id: string; message: string }[] };
      if (!response.ok) throw new Error((payload as { message?: string }).message || "Synchronisation impossible.");
      const sentIds=new Set(operations.map(op=>op.id));
      const applied = Array.isArray(payload.applied) ? payload.applied.filter(id=>sentIds.has(id)) : [];
      await removePendingOfflineOperations(userId, applied);
      const remaining = await countPendingOfflineOperations(userId);
      if(g!==generation.current)return;
      setPendingCount(remaining);
      if (remaining > 0) {
        setConnectivity("attention");
        setMessage(payload.failed?.length?"Certaines modifications nécessitent une vérification. Elles restent enregistrées sur cet appareil.":"D’autres modifications restent à synchroniser.");
      } else {
        setConnectivity("online");
        setMessage("");
      }
    } catch {
      if(g===generation.current){setConnectivity(navigator.onLine ? "attention" : "offline");await refreshCount();}
    } finally {inFlight.current=false;}
  }, [refreshCount, signOutRevokedSession]);

  const validateDeviceSession = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.onLine) return;
    try {
      const { data } = await getSupabaseClient().auth.getSession();
      if (!data.session?.access_token) return;
      const response = await fetch("/api/device-sessions", {
        headers: { Authorization: `Bearer ${data.session.access_token}` },
        cache: "no-store",
      });
      if (response.status === 401) await signOutRevokedSession(data.session.access_token);
    } catch {
      // Network interruptions do not invalidate a locally cached offline workspace.
    }
  }, [signOutRevokedSession]);

  useEffect(() => {
    const onOnline = () => { setConnectivity("syncing"); void validateDeviceSession().finally(() => void synchronize()); };
    const onOffline = () => { setConnectivity("offline"); void refreshCount(); };
    const onFocus = () => {
      if (navigator.onLine) void validateDeviceSession().finally(() => void synchronize());
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void validateDeviceSession().finally(() => void synchronize());
      }
    };

    const auth = getSupabaseClient().auth.onAuthStateChange((event,session) => {
      const next=session?.user.id??null;
      if(next!==owner.current||event==="SIGNED_OUT"){owner.current=next;generation.current++;setPendingCount(0);setMessage("");setConnectivity(navigator.onLine?"online":"offline");}
      if (event === "SIGNED_OUT") {
        setConnectivity(navigator.onLine ? "online" : "offline");
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        // Defer auth calls until the Supabase callback has released its lock.
        if (navigator.onLine) window.setTimeout(()=>void validateDeviceSession().finally(() => void synchronize()),0);
      }
    });

    const queued=()=>{void refreshCount();if(navigator.onLine)void synchronize();};
    window.addEventListener("jobly:offline-queued",queued);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    void refreshCount();
    if (navigator.onLine) void validateDeviceSession().finally(() => void synchronize());
    const interval = window.setInterval(() => {
      if (navigator.onLine) void validateDeviceSession().finally(() => void synchronize());
    }, 60_000);

    return () => {
      window.clearInterval(interval);
      generation.current++;
      window.removeEventListener("jobly:offline-queued",queued);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      auth.data.subscription.unsubscribe();
    };
  }, [refreshCount, synchronize, validateDeviceSession]);

  if ((connectivity === "online" || (inWorkspace && connectivity === "offline")) && pendingCount === 0 && !message) return null;

  const label = connectivity === "offline"
    ? "Mode hors connexion"
    : connectivity === "syncing"
      ? "Synchronisation Jobly…"
      : connectivity === "attention"
        ? "Synchronisation à vérifier"
        : "Jobly est en ligne";

  return (
    <div role="status" aria-live="polite" className="fixed inset-x-0 top-0 z-[100] px-2 pt-[env(safe-area-inset-top)] pointer-events-none">
      <div className={`mx-auto mt-2 flex flex-wrap max-w-3xl items-center justify-between gap-3 rounded-2xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-xl pointer-events-auto ${connectivity === "offline" ? "border-amber-300 bg-amber-50/95 text-amber-950" : connectivity === "attention" ? "border-orange-300 bg-orange-50/95 text-orange-950" : "border-blue-200 bg-white/95 text-[#0A1931]"}`}>
        <span className="min-w-0">
          <span className="block">{label}</span>
          {message ? <span className="block mt-0.5 font-medium opacity-80">{message}</span> : null}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {!inWorkspace && (connectivity === "offline" || pendingCount > 0) ? <a href="/offline" className="inline-flex min-h-12 items-center rounded-lg bg-black/5 px-2.5 py-1 text-[11px] font-extrabold">Ouvrir</a> : null}
          {pendingCount > 0 ? <span className="rounded-full bg-black/5 px-2.5 py-1">{pendingCount} en attente</span> : null}
        </div>
      </div>
    </div>
  );
}
