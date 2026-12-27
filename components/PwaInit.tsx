"use client";

import { useEffect } from "react";
import { registerJoblyServiceWorker, setPendingInstall, type WebInstall } from "../src/pwa";
import { getJoblyDeviceHeaders } from "../lib/device-identity";
// Réutilise le point d'entrée existant "app/pwa-init.ts" (attendu par
// scripts/check-pwa.mjs) plutôt que de dupliquer l'appel d'enregistrement.

// Monté une seule fois au niveau racine (app/layout.tsx).
// Corrige le bug d'audit du 13/09/2026 : pwa-init.ts existait mais
// n'était jamais importé nulle part, donc le service worker n'était
// jamais enregistré (mode hors-ligne / installabilité dégradés).
export default function PwaInit() {
  useEffect(() => {
    const ready = (event:Event) => {
      event.preventDefault();
      setPendingInstall(event as WebInstall);
    };
    const clear = () => setPendingInstall(null);
    window.addEventListener("beforeinstallprompt",ready);
    window.addEventListener("appinstalled",clear);
    return () => {
      window.removeEventListener("beforeinstallprompt",ready);
      window.removeEventListener("appinstalled",clear);
    };
  }, []);
  useEffect(() => {
    registerJoblyServiceWorker();

    const nativeFetch = window.fetch.bind(window);
    window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      try {
        const rawUrl = input instanceof Request ? input.url : String(input);
        const url = new URL(rawUrl, window.location.href);
        if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) {
          const headers = new Headers(input instanceof Request ? input.headers : undefined);
          new Headers(init?.headers).forEach((value, key) => headers.set(key, value));
          for (const [key, value] of Object.entries(getJoblyDeviceHeaders())) headers.set(key, value);
          return nativeFetch(input, { ...init, headers });
        }
      } catch {
        // Preserve native fetch behavior for requests that cannot be inspected.
      }
      return nativeFetch(input, init);
    }) as typeof window.fetch;

    return () => { window.fetch = nativeFetch; };
  }, []);

  return null;
}
