const version = "locker-preview-1";
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((c) =>
        c.addAll([
          "/",
          "/mark.svg",
          ...Array.from({ length: 6 }, (_, i) => "/" + i + ".webp"),
        ]),
      ),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("locker-preview-") && k !== version)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (event) => {
  const r = event.request,
    u = new URL(r.url);
  if (
    r.method !== "GET" ||
    u.origin !== location.origin ||
    !(
      r.mode === "navigate" ||
      u.pathname.startsWith("/_next/static/") ||
      /^\/[0-5]\.webp$/.test(u.pathname)
    )
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version),
        key = r.mode === "navigate" ? "/" : r;
      if (r.mode !== "navigate") {
        const hit = await cache.match(key);
        if (hit) return hit;
      }
      try {
        const res = await fetch(r);
        if (res.ok && (!r.mode || r.mode !== "navigate" || u.pathname === "/"))
          await cache.put(key, res.clone());
        return res;
      } catch {
        return (await cache.match(key)) || Response.error();
      }
    })(),
  );
});
