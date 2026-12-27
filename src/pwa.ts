export type WebInstall = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome:"accepted"|"dismissed"}>;
};
let install: WebInstall | null = null;
export const pendingInstall = () => install;
export function setPendingInstall(event:WebInstall | null) {
  install=event;
  window.dispatchEvent(new Event("jobly:install-change"));
}

export function registerJoblyServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  const register = () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // PWA support is progressive; the app remains usable without a service worker.
    });
  };

  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}
