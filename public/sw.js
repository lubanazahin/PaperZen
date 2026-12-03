const VERSION = "paperzen-auth-v6";
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;
const SHELL_URLS = [
  "/",
  "/index.html",
  "/offline.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/favicon.svg",
];

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  await Promise.allSettled(
    SHELL_URLS.map((url) => cache.add(new Request(url, { cache: "reload" }))),
  );
}

async function cacheIfPossible(cache, request, response) {
  if (!response.ok || response.type !== "basic") return;
  try {
    await cache.put(request, response.clone());
  } catch {
    return;
  }
}

async function htmlFallback() {
  const cachedShell =
    (await caches.match("/index.html")) ?? (await caches.match("/"));
  if (cachedShell) return cachedShell;
  const offline = await caches.match("/offline.html");
  if (offline) return offline;
  return new Response("<!doctype html><title>Offline</title><p>You are offline.</p>", {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    await cacheIfPossible(cache, request, response);
    return response;
  } catch {
    return (
      (await cache.match(request)) ??
      (await htmlFallback())
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    await cacheIfPossible(cache, request, response);
    return response;
  } catch {
    return new Response("", {
      status: 504,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("paperzen-") &&
                key !== SHELL_CACHE &&
                key !== ASSET_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/@") ||
    url.pathname.startsWith("/src/") ||
    url.pathname.startsWith("/node_modules/") ||
    url.pathname === "/login" ||
    url.pathname === "/register"
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (
    url.pathname.startsWith("/assets/") ||
    /\.(?:png|svg|ico|webp|jpe?g|woff2?|css|js)$/.test(url.pathname) ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(
    fetch(request).catch(async () => {
      const cached = await caches.match(request);
      return (
        cached ??
        new Response(JSON.stringify({ message: "You are offline." }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        })
      );
    }),
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || "PaperZen", {
      body: payload.body || "You have a new study reminder.",
      icon: payload.icon || "/icon-192.png",
      badge: "/icon-192.png",
      tag: payload.tag || "paperzen-reminder",
      renotify: true,
      vibrate: [150, 75, 150],
      data: { url: payload.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(
    event.notification.data?.url || "/",
    self.location.origin,
  ).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          if ("focus" in client) {
            await client.focus();
            if ("navigate" in client && client.url !== target) {
              await client.navigate(target).catch(() => {});
            }
            return;
          }
        }
        return self.clients.openWindow(target);
      }),
  );
});
