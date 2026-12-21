/* خدمة الكاش: الشبكة أولًا للصفحات (مع navigation preload لتسريع البدء)، ولو مفيش نت يرجّع آخر نسخة محفوظة من الصفحة، ولو الصفحة عمرها ما اتحمّلت يعرض offline.html */
const CACHE = 'hakim-pages-mxx65158';
const IMG_CACHE = 'hakim-img-mxx65158', IMG_MAX = 220;      /* صور من نفس الدومين: كاش أولًا + تحديث في الخلفية + تنظيف تلقائي */
const ASSET_CACHE = 'hakim-assets-mxx65158', ASSET_MAX = 220; /* ملفات الأكواد/التنسيق/الخطوط: الشبكة أولًا بمهلة قصيرة، ولو الشبكة بطيئة ينقذك الكاش */
const NET_WAIT = 1500;                                  /* ms: لو الشبكة أبطأ من كده والكاش موجود → الكاش فورًا والتحديث بيكمل في الخلفية */
const OFFLINE_URL = 'offline.html';
const XIMG_CACHE = 'hakim-ximg-v1', XIMG_MAX = 24;      /* صور من دومينات تانية (بانرات الإعلانات / Supabase / CDN): كاش أولًا + تحديث في الخلفية. العدد صغير عن قصد: الصور المقفولة (opaque) بتاخد مساحة أكبر من حجمها */
const KEEP = [CACHE, IMG_CACHE, ASSET_CACHE, XIMG_CACHE];
/* ⚡ مسار «التطبيق المثبّت» (بيتفعّل بس لما الصفحة تبلّغنا إنها شغّالة standalone): فتح فوري من الكاش + تحديث في الخلفية.
   الصفحات العادية في المتصفح ما بتتأثرش (نفس السلوك القديم). التحديثات لسه بتوصل: الملفات اللي ?v= بتاعها اتغيّر بتتحمّل جديدة، والأكواد/الصفحات بتتجدّد في الخلفية، ونبض urls.js بيكتشف أي نسخة جديدة (site-version.js) ويعمل تحديث شامل + إعادة تحميل مرة واحدة. */
let SA = null;
function isStandalone() {
  if (SA !== null) return Promise.resolve(SA);
  return caches.open(CACHE).then(c => c.match('/__hk_standalone')).then(m => (SA = !!m)).catch(() => (SA = false));
}
self.addEventListener('message', (e) => {
  if (e.data && e.data.t === 'hk-standalone' && SA !== true) { SA = true; e.waitUntil(caches.open(CACHE).then(c => c.put('/__hk_standalone', new Response('1'))).catch(() => {})); }
});
function appKey(url) { const u = new URL(url); ['t', '_'].forEach(k => u.searchParams.delete(k)); return u.toString(); }   /* بيحتفظ بـ?v= : الملف المتنسّخ ليه رقم نسخة = ثابت لا يتغيّر */
async function appAsset(e, r) {
  const ca = await caches.open(ASSET_CACHE), key = appKey(r.url), hit = await ca.match(key), versioned = new URL(r.url).searchParams.has('v');
  const fresh = () => fetch(r).then(res => { if (res.status === 200) { ca.put(key, res.clone()).then(() => trim(ca, ASSET_MAX)).catch(() => {}); } return res; });
  if (hit) { if (!versioned) e.waitUntil(fresh().catch(() => {})); return hit; }
  return fresh();
}
async function appNav(e, r) {
  const ca = await caches.open(CACHE), hit = await ca.match(r);
  const upd = async () => { try { const res = (await e.preloadResponse) || await fetch(r); if (res && res.ok && res.type === 'basic') await ca.put(r, res.clone()); return res; } catch (er) { return null; } };
  if (hit) { e.waitUntil(upd()); return hit; }
  const res = await upd();
  return res || (await caches.match(OFFLINE_URL)) || new Response('', { status: 504, statusText: 'offline' });
}
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(OFFLINE_URL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try { if (self.registration.navigationPreload) await self.registration.navigationPreload.enable(); } catch (er) {}
    const ks = await caches.keys(); await Promise.all(ks.filter(k => KEEP.indexOf(k) < 0).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
/* مفتاح الكاش من غير بارامترات التحديث الدوري (?v= و ?t=) عشان الكاش ما يتضخّمش */
function keyOf(url) { const u = new URL(url); ['v', 't', '_'].forEach(k => u.searchParams.delete(k)); return u.toString(); }
function trim(ca, max) { return ca.keys().then(ks => { if (ks.length > max) return Promise.all(ks.slice(0, ks.length - max).map(k => ca.delete(k))); }); }
/* الشبكة أولًا بمهلة: لو الشبكة سريعة = دايمًا أحدث نسخة (من غير أي تأخير في ظهور تعديلاتك)، لو بطيئة/واقعة والكاش موجود = الكاش */
function netThenCache(e, r) {
  const key = keyOf(r.url);
  return caches.open(ASSET_CACHE).then(async ca => {
    const hit = await ca.match(key);
    const net = fetch(r).then(res => { if (res.status === 200) { ca.put(key, res.clone()).then(() => trim(ca, ASSET_MAX)).catch(() => {}); } return res; });
    e.waitUntil(net.catch(() => {}));
    if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise(res => setTimeout(() => res(hit), NET_WAIT))]);
  });
}
/* خطوط جوجل: الخط نفسه ما بيتغيّرش → كاش أولًا؛ ملف الـCSS بتاعها → كاش + تحديث في الخلفية */
function swr(e, r, name, max) {
  return caches.open(name).then(async ca => {
    const hit = await ca.match(r);
    const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') { ca.put(r, res.clone()).then(() => trim(ca, max)).catch(() => {}); } return res; }).catch(() => hit);
    e.waitUntil(net.catch(() => {}));
    return hit || net;
  });
}
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com') { e.respondWith(swr(e, r, ASSET_CACHE, ASSET_MAX)); return; }
  if (r.destination === 'image' && u.origin !== location.origin && /^https?:$/.test(u.protocol)) { e.respondWith(swr(e, r, XIMG_CACHE, XIMG_MAX)); return; }
  if (u.origin !== location.origin) return;
  if (r.destination === 'image') { e.respondWith(swr(e, r, IMG_CACHE, IMG_MAX)); return; }   /* صور: من الكاش فورًا، وتتحدّث في الخلفية */
  if (r.destination === 'script' || r.destination === 'style' || r.destination === 'font') { e.respondWith(isStandalone().then(sa => sa ? appAsset(e, r) : netThenCache(e, r))); return; }
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      if (await isStandalone()) return appNav(e, r);
      try {
        const res = (await e.preloadResponse) || await fetch(r);
        if (res.ok) { const c = res.clone(); caches.open(CACHE).then(ca => ca.put(r, c)); }
        return res;
      } catch (er) {
        return (await caches.match(r)) || (await caches.match(OFFLINE_URL)) || new Response('', { status: 504, statusText: 'offline' });
      }
    })());
    return;
  }
  e.respondWith(fetch(r).catch(() => caches.match(r).then(m => m || new Response('', { status: 504, statusText: 'offline' }))));
});
