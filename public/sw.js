/* Tech Opportunity service worker: installability + static resilience.
 *
 * Cache policy (privacy-first, freshness-first):
 * - PRECACHED: anonymous /offline shell, its static dependencies and app icons.
 * - CACHE-FIRST: same-origin static assets (/_next/static/*, /icons/*, font
 *   files). These are content-hashed or brand assets; never user data.
 * - NAVIGATIONS: network-first with a bounded wait; on failure OR timeout
 *   serve the /offline fallback. A hung navigation fetch must never stall
 *   client navigation forever while direct page loads still succeed.
 *   Cached opportunity pages are NEVER served as current data.
 * - EVERYTHING ELSE (APIs, auth, staff routes, account pages, POSTs):
 *   network-only passthrough, never cached, never served stale.
 *
 * In particular this worker never stores or serves: Profile, Saved,
 * Activity, For You output, moderation, published-management, campaigns,
 * staff APIs, AI responses, auth/session data, deadlines, or eligibility.
 */

const STATIC_CACHE = "techopportunity-static-v2";
const STATIC_PREFIXES = ["/_next/static/", "/icons/", "/covers/"];
const STATIC_SUFFIXES = [".woff", ".woff2", ".ttf", ".otf"];

async function installOfflineShell() {
  const cache = await caches.open(STATIC_CACHE);
  const shell = await fetch("/offline", { credentials: "omit", cache: "reload" });
  if (!shell.ok || shell.redirected) throw new Error("Offline shell unavailable");
  const html = await shell.clone().text();
  // Workers have no DOMParser. Only accept root-relative Next static build
  // assets referenced in this shell, including its route-specific scripts.
  const assets = new Set(html.match(/\/_next\/static\/[\w./~-]+\.(?:js|css|woff2)\b/g) || []);
  await cache.addAll([...assets, "/icons/icon-192.png", "/icons/icon-512.png"]);
  await cache.put("/offline", shell);
}

self.addEventListener("install", (event) => {
  event.waitUntil(installOfflineShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key.startsWith("techopportunity-"))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isStaticAsset(pathname) {
  if (STATIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return true;
  return STATIC_SUFFIXES.some((suffix) => pathname.endsWith(suffix));
}

// Bound the network-first wait so a hung navigation falls back instead of
// stalling client-side routing forever. The fallback is unchanged.
const NAVIGATION_TIMEOUT_MS = 10000;

function fetchNavigationWithTimeout(request) {
  return Promise.race([
    fetch(request),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("navigation-timeout")), NAVIGATION_TIMEOUT_MS)
    ),
  ]);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetchNavigationWithTimeout(request).catch(() =>
        caches.match("/offline").then(
          (fallback) =>
            fallback ||
            new Response("You are offline.", {
              status: 503,
              headers: { "Content-Type": "text/plain" },
            })
        )
      )
    );
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
  }
  // All other same-origin requests (APIs, auth, account and staff pages):
  // network-only passthrough. Never cached, never served stale.
});
