
const CACHE_NAME = "rahoyaar-static-v2";
const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      await Promise.allSettled(
        SHELL_ASSETS.map(async (url) => {
          const response = await fetch(url);
          if (response.ok) {
            await cache.put(url, response);
          }
        })
      );

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter((key) => key.startsWith("rahoyaar-static-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache API, authenticated or Supabase requests.
  if (
    url.pathname.startsWith("/api/") ||
    url.hostname.includes("supabase") ||
    request.headers.has("authorization")
  ) {
    event.respondWith(fetch(request));
    return;
  }

  // SPA navigation with guaranteed fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);

          if (response.ok) return response;

          // Supports SPA routes when hosting returns a 404.
          const cache = await caches.open(CACHE_NAME);
          const fallback = await cache.match("/index.html");

          if (fallback) return fallback;

          const root = await fetch("/");
          if (root.ok) return root;

          return response;
        } catch {
          const cache = await caches.open(CACHE_NAME);
          const fallback =
            await cache.match("/index.html") ||
            await cache.match("/");

          if (fallback) return fallback;

          return new Response("You are offline. Please reconnect.", {
            status: 503,
            headers: { "Content-Type": "text/plain" }
          });
        }
      })()
    );
    return;
  }

  // Same-origin static assets.
  if (url.origin === self.location.origin) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        return fetch(request);
      })()
    );
  }
});
