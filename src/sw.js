// Each installation owns just its path, even when several builds share a host.
const prefix = "room:" + self.registration.scope + ":";
const version = prefix + "VERSION";
const files = ["FILES"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(version)
    .then(cache => cache.addAll(files.map(path => new Request(path, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(names => Promise.all(
    names.filter(name => name.startsWith(prefix) && name !== version).map(name => caches.delete(name))
  )).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const url = new URL(request.url);
  const home = url.pathname === new URL("./", self.registration.scope).pathname || url.pathname === new URL("index.html", self.registration.scope).pathname;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    if (home) {
      try {
        const response = await fetch(request, { cache: "no-cache" });
        if (response.ok) return response;
      } catch { /* This visit is offline. */ }
      return cache.match("./", { ignoreVary: true });
    }
    return await cache.match(request, { ignoreVary: true }) || fetch(request);
  })());
});
