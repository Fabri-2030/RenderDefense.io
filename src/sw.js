// Site cache. Code, fonts and covers have a hash in their name, so a stored copy is always right and is used at once.
// Pages come from the network, to show a new version straight away; the stored one steps in if the network is slow or down.
const KEEP = __KEEP__, FIRST = __FIRST__, NAME = 'renderdefense', WAIT = 1200;
const own = p => p.startsWith('/assets/');
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME), have = new Set((await c.keys()).map(r => new URL(r.url).pathname));
  await Promise.all(FIRST.filter(f => !have.has(f)).map(f => c.add(f))); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(NAME), keep = new Set(KEEP); // drop what earlier versions left behind
  await Promise.all((await c.keys()).filter(r => { const p = new URL(r.url).pathname; return own(p) && !keep.has(p); }).map(r => c.delete(r))); await self.clients.claim();
})()));
async function asset(e) {
  const c = await caches.open(NAME), hit = await c.match(e.request.url); if (hit) return hit;
  const r = await fetch(e.request); if (r.status === 200) e.waitUntil(c.put(e.request.url, r.clone())); return r;
}
async function page(e) {
  const key = new URL(e.request.url).pathname, c = await caches.open(NAME), net = fetch(e.request).then(r => { if (r.status === 200 && !r.redirected) e.waitUntil(c.put(key, r.clone())); return r; });
  e.waitUntil(net.catch(() => {})); const old = await c.match(key); if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(ok, WAIT, old))]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (own(u.pathname)) e.respondWith(asset(e)); else if (e.request.mode === 'navigate') e.respondWith(page(e));
});
