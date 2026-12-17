// Lets the app open without internet. Tries the network first so new versions
// show up right away; uses the saved copy when offline or when the network is
// too slow to answer.
const CACHE = "todo-v1";
const SLOW_NETWORK_MS = 4000;

// GitHub Pages tells the browser it may reuse files for 10 minutes without
// asking. "no-cache" asks GitHub every time whether a file changed (a tiny
// "not modified" answer when it didn't), so a new version isn't held back.
// The request is made from the address alone: when the app opens from fully
// closed, Chrome may already be loading the page the old way, and a request
// copied from the page's own would get that old answer.
const FRESH = { cache: "no-cache" };

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  const network = fetch(req.url, FRESH).then(res => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(cache => cache.put(req, copy));
    }
    return res;
  });
  network.catch(() => {});

  const slow = new Promise(resolve => setTimeout(resolve, SLOW_NETWORK_MS)).then(() => caches.match(req));

  e.respondWith((async () => {
    try {
      return (await Promise.race([network, slow])) || (await network);
    } catch (err) {
      return (await caches.match(req)) || Response.error();
    }
  })());
});
