const DEVICE_ID_KEY = "jobly-device-id-v1";
let memoryDeviceId: string | null = null;
export function getJoblyDeviceId() {
  if (typeof window === "undefined") return "server";
  if (memoryDeviceId) return memoryDeviceId;
  for (const storageName of ["localStorage", "sessionStorage"] as const) {
    try {
      const existing = window[storageName].getItem(DEVICE_ID_KEY);
      if (existing && /^[A-Za-z0-9:_-]{1,160}$/.test(existing)) {
        memoryDeviceId = existing;
        try { window.localStorage.setItem(DEVICE_ID_KEY, existing); } catch {}
        return existing;
      }
    } catch {}
  }
  memoryDeviceId = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `device-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,12)}`;
  for (const storageName of ["localStorage", "sessionStorage"] as const) {
    try { window[storageName].setItem(DEVICE_ID_KEY, memoryDeviceId); } catch {}
  }
  return memoryDeviceId;
}
export function getJoblyDeviceLabel() {
  if (typeof navigator === "undefined") return "Navigateur Web";
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "Android";
  if (/iphone|ipad|ipod/i.test(ua)) return "iPhone / iPad";
  if (/windows/i.test(ua)) return "Windows";
  if (/macintosh|mac os/i.test(ua)) return "Mac";
  if (/linux/i.test(ua)) return "Linux";
  return "Navigateur Web";
}

export function getJoblyDeviceHeaders() {
  return { "x-jobly-device-id": getJoblyDeviceId(), "x-jobly-device-name": getJoblyDeviceLabel() };
}
