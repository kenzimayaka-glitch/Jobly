const CACHE = "jobly-pwa-v7";
const APP_SHELL = [
  "/",
  "/offline",
  "/manifest.webmanifest",
  "/icons/jobly-wa9815-192.png",
  "/icons/jobly-wa9815-512.png",
  "/icons/jobly-wa9815-192-maskable.png",
  "/icons/jobly-wa9815-512-maskable.png",
  "/jobly-logo-official-transparent.png",
  "/hero-jobly-community.webp"
];

// Only deployment assets and explicitly public shell resources may enter the
// shared CacheStorage. Never cache arbitrary image URLs or authenticated HTML.
function publicAsset(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith("/_next/static/")) {
    return !url.search || /^\?dpl=dpl_[A-Za-z0-9]+$/.test(url.search);
  }
  return !url.search && APP_SHELL.includes(url.pathname);
}
function cacheable(response, expectedUrl) {
  return response.ok && response.type === "basic" && !response.redirected &&
    (!expectedUrl || response.url === expectedUrl) &&
    !/private|no-store/i.test(response.headers.get("Cache-Control") || "") &&
    !response.headers.has("Set-Cookie") && !/cookie|authorization|\*/i.test(response.headers.get("Vary") || "");
}
async function precachePublic(cache, path) {
  const url = new URL(path, self.location.origin);
  if (!publicAsset(url)) return;
  const response = await fetch(url.href, {cache:"reload",credentials:"omit"});
  if (cacheable(response, url.href)) await cache.put(url.href, response);
}
async function precacheOfflineWorkspace(cache) {
  try {
    const response = await fetch("/offline", { cache: "reload", credentials: "omit" });
    if (!cacheable(response, new URL("/offline", self.location.origin).href)) return;
    const copy = response.clone();
    await cache.put("/offline", copy);
    const html = await response.text();
    const assets = new Set();
    for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (!match[1].includes("/_next/static/")) continue;
      try {
        const url = new URL(match[1], self.location.origin);
        if (url.origin === self.location.origin) assets.add(url.href);
      } catch {}
    }
    await Promise.all([...assets].map((asset) => precachePublic(cache,asset).catch(() => undefined)));
  } catch {}
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(APP_SHELL.map((path) => precachePublic(cache,path).catch(() => undefined)));
    await precacheOfflineWorkspace(cache);
  })());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("jobly-pwa-") && key !== CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Session-specific requests and callback query strings must never enter CacheStorage.
  if(request.headers.has("Authorization")||request.headers.has("RSC")||url.searchParams.has("_rsc")||url.searchParams.has("code")||url.searchParams.has("token_hash")||url.searchParams.has("access_token")||url.searchParams.has("refresh_token")) return;

  // API, auth and Next data can contain user-specific content: never cache them.
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/_next/data/")
  ) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      if (url.pathname === "/offline" && !url.search) {
        const cached = await (await caches.open(CACHE)).match("/offline");
        if (cached && self.navigator?.onLine === false) return cached;
        try {
          // Request the public shell without credentials; private data is loaded
          // separately by the owner-bound offline workspace.
          const response = await fetch("/offline", {credentials:"omit",cache:"no-store"});
          if (cacheable(response, new URL("/offline", self.location.origin).href)) {
            const copy = response.clone();
            await (await caches.open(CACHE)).put("/offline", copy);
          }
          return response;
        } catch {
          if (cached) return cached;
          return new Response("Hors connexion / Offline", {status:503, headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
        }
      }

      if (self.navigator?.onLine === false) return Response.redirect(new URL("/offline", self.location.origin).href, 302);
      try {
        const response = await fetch(request);
        // Only the public homepage is stored as a navigable HTML document.
        // Never cache a private dashboard/profile route under the root key.
        // Do not cache a credential-bearing navigation. The root shell is
        // populated only by anonymous precachePublic().
        return response;
      } catch {
        return Response.redirect(new URL("/offline", self.location.origin).href, 302);
      }
    })());
    return;
  }

  if (!publicAsset(url) || url.pathname === "/" || url.pathname === "/offline") return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request, {credentials:"omit"});
        if (cacheable(response, url.href)) await cache.put(request, response.clone());
        return response;
      } catch { return Response.error(); }
    })()
  );
});
