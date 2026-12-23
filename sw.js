/* ⚡ خدمة الكاش: «من الكاش فورًا» لكل الصفحات والأكواد. النسخة المحفوظة تُعتبر طازجة 30 دقيقة (من غير أي طلب شبكة)،
   وبعدها تظهر فورًا وتتجدّد في الخلفية. أي «تحديث شامل»/حفظ من الأدمن بيوصل أسرع: urls.js بيقارن site-version.js ويمسح الكاش. */
const CACHE = 'hakim-pages-my0ob1kt';
const IMG_CACHE = 'hakim-img-my0ob1kt', IMG_MAX = 220;      /* صور من نفس الدومين: كاش أولًا + تحديث في الخلفية + تنظيف تلقائي */
const ASSET_CACHE = 'hakim-assets-my0ob1kt', ASSET_MAX = 220; /* ملفات الأكواد/التنسيق/الخطوط: الشبكة أولًا بمهلة قصيرة، ولو الشبكة بطيئة ينقذك الكاش */
const FRESH = 30 * 60 * 1000;
const OFFLINE_URL = 'offline.html';
const XIMG_CACHE = 'hakim-ximg-v1', XIMG_MAX = 24;      /* صور من دومينات تانية (بانرات / Supabase / CDN): العدد صغير لأن الصور الـopaque بتاخد مساحة كبيرة */
const KEEP = [CACHE, IMG_CACHE, ASSET_CACHE, XIMG_CACHE];
const WARM = ['index.html', 'news.html', 'polls.html', 'suggestions.html', 'schedule.html', 'notifications.html', 'contact.html', 'about.html', 'mylists.html', 'section.html'];
const ADMIN_FILES = /\/(admin[^\/]*|memory-core\.js|pages-core\.js|info-import-core\.js|convert-core\.js)$|\/admin\.html/;
function trim(ca, max) { return ca.keys().then(ks => { if (ks.length > max) return Promise.all(ks.slice(0, ks.length - max).map(k => ca.delete(k))); }); }
/* خطوط جوجل: الخط نفسه ما بيتغيّرش → كاش أولًا؛ ملف الـCSS بتاعها → كاش + تحديث في الخلفية */
function swr(e, r, name, max) {
  return caches.open(name).then(async ca => {
    const hit = await ca.match(r);
    const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') { ca.put(r, res.clone()).then(() => trim(ca, max)).catch(() => {}); } return res; }).catch(() => hit);
    e.waitUntil(net.catch(() => {}));
    return hit || net;
  });
}
/* مفتاح الكاش: الصفحات من غير أي بارامترات (contact.html?tab=… نفس الملف)، والملفات بتحتفظ بـ?v= (رقم نسخة جديد = ملف جديد) */
function pageKey(url) { const u = new URL(url); return u.origin + u.pathname; }
function fileKey(url) { const u = new URL(url); ['t', '_'].forEach(k => u.searchParams.delete(k)); return u.toString(); }
async function save(name, key, res, max) {
  if (!res || res.status !== 200 || res.type !== 'basic' || res.redirected) return;
  const h = new Headers(res.headers); h.set('x-hk-at', String(Date.now()));
  const ca = await caches.open(name);
  await ca.put(key, new Response(await res.blob(), { status: 200, headers: h }));
  if (max) await trim(ca, max);
}
function stale(hit) { return Date.now() - (+hit.headers.get('x-hk-at') || 0) > FRESH; }
/* 'no-cache' = تأكيد من السيرفر (رد 304 خفيف) بدل كاش المتصفح القديم بتاع GitHub Pages */
function pull(url) { return fetch(url, { cache: 'no-cache', credentials: 'same-origin' }); }
async function fast(e, name, key, url, max, forced) {
  const hit = await (await caches.open(name)).match(key);
  const net = () => pull(url).then(res => { e.waitUntil(save(name, key, res.clone(), max).catch(() => {})); return res; });
  if (hit && !forced) {
    if (stale(hit)) e.waitUntil(pull(url).then(res => save(name, key, res, max)).catch(() => {}));
    return hit;
  }
  try { return await net(); } catch (er) { if (hit) return hit; throw er; }
}
/* تسخين: بنحفظ الصفحات الأساسية وملفاتها في الخلفية عشان أول فتح ليها يبقى فوري */
async function warmOne(name, key, url) {
  const hit = await (await caches.open(name)).match(key);
  if (hit && !stale(hit)) return null;
  const res = await pull(url); const copy = res.clone();
  await save(name, key, res, name === ASSET_CACHE ? ASSET_MAX : 0);
  return copy;
}
async function warm(list) {
  for (const p of list) {
    try {
      const url = new URL(p, self.registration.scope).href, res = await warmOne(CACHE, pageKey(url), url);
      if (!res || !res.ok) continue;
      const html = await res.text(), re = /<(?:script[^>]+src|link[^>]+rel="stylesheet"[^>]+href)="([^"]+)"/g; let m;
      while ((m = re.exec(html))) { const a = new URL(m[1], url); if (a.origin === location.origin) await warmOne(ASSET_CACHE, fileKey(a.href), a.href).catch(() => {}); }
    } catch (er) {}
  }
}
self.addEventListener('message', (e) => { const d = e.data || {};
  if (d.t === 'hk-warm') e.waitUntil(warm(WARM));
  if (d.t === 'hk-pre' && Array.isArray(d.urls)) e.waitUntil(warm(d.urls.slice(0, 4).filter(x => new URL(x, self.registration.scope).origin === location.origin && !ADMIN_FILES.test(x))));
});
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(OFFLINE_URL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try { if (self.registration.navigationPreload) await self.registration.navigationPreload.disable(); } catch (er) {}
    const ks = await caches.keys(); await Promise.all(ks.filter(k => KEEP.indexOf(k) < 0).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com') { e.respondWith(swr(e, r, ASSET_CACHE, ASSET_MAX)); return; }
  if (r.destination === 'image' && u.origin !== location.origin && /^https?:$/.test(u.protocol)) { e.respondWith(swr(e, r, XIMG_CACHE, XIMG_MAX)); return; }
  if (u.origin !== location.origin || ADMIN_FILES.test(u.pathname) || /\/admin(\.html)?([?#]|$)/.test(r.referrer || '')) return;   /* الأدمن دايمًا من الشبكة */
  if (r.destination === 'image') { e.respondWith(swr(e, r, IMG_CACHE, IMG_MAX)); return; }
  if (r.destination === 'script' || r.destination === 'style' || r.destination === 'font') { e.respondWith(fast(e, ASSET_CACHE, fileKey(r.url), r.url, ASSET_MAX, false)); return; }
  if (r.mode === 'navigate') {
    const forced = r.cache === 'reload' || r.cache === 'no-cache';   /* المستخدم عمل تحديث للصفحة */
    e.respondWith(fast(e, CACHE, pageKey(r.url), r.url, 0, forced)
      .then(res => res.redirected ? Response.redirect(res.url, 302) : res)
      .catch(async () => (await caches.match(OFFLINE_URL)) || new Response('', { status: 504, statusText: 'offline' })));
  }
});
