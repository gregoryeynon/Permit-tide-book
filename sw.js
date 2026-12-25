// Permit Tide Book offline support. With every upload, bump CACHE here, "v" in version.json and PTB_BUILD in index.html.
const CACHE = "ptb-90";
const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./directory.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./images/w800/angler-wading-under-clouds.webp",
  "./images/mark.webp",
  "./images/w800/an-angler-on-a-boat.webp",
  "./images/w800/an-angler-in-a-skiff.webp",
  "./images/w800/two-anglers-on-the-bow.webp",
  "./images/w800/an-angler-grinning-at-a.webp",
  "./images/w800/a-permit-being-released-in.webp",
  "./images/w800/a-flats-skiff-tied-to.webp",
  "./images/w800/angler-and-guide-holding-up.webp",
  "./images/w800/an-open-box-of-crab.webp",
  "./images/w800/a-permit-with-a-crab.webp",
  "./images/w800/fly-reels-lined-up-on.webp"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(CORE.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // live tide/weather data always goes to the network
  if (/\.(mp4|webm|mov)$/i.test(url.pathname)) return; // video streams with range requests; let the browser handle it

  if (/\.json$/i.test(url.pathname) && !/manifest/i.test(url.pathname)) {
    // Data files (fishing reports): newest when online, saved copy when offline.
    e.respondWith(
      fetch(req, { cache: "no-store" })
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req))
    );
    return;
  }

  if (req.mode === "navigate") {
    // Newest page when online, saved copy when offline.
    e.respondWith(
      fetch(req.url, { cache: "no-store", credentials: "same-origin" })
        .then((res) => {
          if (!res.ok) return caches.match("./index.html").then((r) => r || res);
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
