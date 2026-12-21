/* pages-core.js — مولّد صفحات الموقع المستقبلي (نقي: بيشتغل في المتصفح داخل الأدمن وفي Node)
   HakimPages.generate(works, { base, per, epPer, data }) → { files:[{path,content}], stats }
   works = ملفات clean-course (ناتج HakimConvert.convertBundle)؛ w.__text = نص ملفها (لنسخ data/<slug>.js)؛ w.archived = عمل مؤرشف */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./convert-core.js')); else root.HakimPages = factory(root.HakimConvert); })(typeof self !== 'undefined' ? self : this, function (C) {
function generate(works, opt) {
  opt = Object.assign({ base: 'https://example.com/', per: 48, epPer: 60, data: true }, opt || {}); if (!opt.base.endsWith('/')) opt.base += '/';
  works = works.slice().sort((a, b) => a.title.localeCompare(b.title, 'ar'));
  const brand = (works[0] && works[0].brand) || { name: 'موقع جديد', slogan: '' };
  /* ---------- أدوات ---------- */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };
const seg = (p) => String(p || '').split('/').filter(Boolean);
function rel(fromDir, to) { const a = seg(fromDir), b = seg(to); let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; const r = '../'.repeat(a.length - i) + b.slice(i).join('/'); return (r ? r + (to.endsWith('/') || !b.length ? '/' : '') : './').replace(/\/\/+/g, '/'); }
const root = (dir) => seg(dir).length ? '../'.repeat(seg(dir).length) : './';
const pages = [], files = [];   /* pages = كل الصفحات (للـsitemap)، files = كل الملفات الناتجة */
  function write(rp, html, opts) { files.push({ path: rp, content: html }); if (!opts || opts.sitemap !== false) pages.push({ loc: opt.base + rp.replace(/index\.html$/, ''), pri: (opts && opts.pri) || 0.5 }); }
const slugOf = (s) => C.slugify(String(s || ''), '') || 'x';
const letterOf = (t) => { const c = String(t || '').trim().replace(/^[^\p{L}\p{N}]+/u, '')[0] || '#'; return /[a-z]/i.test(c) ? c.toUpperCase() : c; };
const JL = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

/* ---------- القالب العام ---------- */
function layout(o) {
  const R = root(o.dir), canon = opt.base + (o.dir ? o.dir + '/' : '');
  const nav = [['index.html', 'الرئيسية'], ['all/', 'كل الأعمال'], ['plans.html', 'الاشتراكات']].map(([h, t]) => `<a href="${R}${h}">${t}</a>`).join('');
  const crumbs = o.crumbs ? `<nav class="crumbs" aria-label="مسار التنقل">${o.crumbs.map(([t, h], i) => h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`).join('<i>›</i>')}</nav>` : '';
  const ld = []; if (o.ld) ld.push(...o.ld);
  if (o.crumbs) ld.push({ '@type': 'BreadcrumbList', itemListElement: o.crumbs.map(([t, h], i) => ({ '@type': 'ListItem', position: i + 1, name: t, item: h ? new URL(h, canon).href : canon })) });
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(o.title)}</title><meta name="description" content="${esc(clip(o.desc, 160))}"><link rel="canonical" href="${esc(canon + (o.file || ''))}">
<meta name="robots" content="${o.noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1'}">
<meta property="og:type" content="${o.ogType || 'website'}"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(clip(o.desc, 200))}"><meta property="og:site_name" content="${esc(brand.name)}">${o.img ? `<meta property="og:image" content="${esc(o.img)}">` : ''}<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="${R}assets/site.css">${ld.length ? JL({ '@context': 'https://schema.org', '@graph': ld }) : ''}
<script src="${R}site-version.js"></script><script src="${R}works-index.js"></script><script defer src="${R}assets/hk.js" data-root="${R}"></script></head>
<body><header class="top"><div class="wrap bar"><a class="logo" href="${R}index.html">${esc(brand.name)}</a><nav class="mainnav">${nav}</nav>
<form class="sbox" action="${R}index.html" role="search"><input type="search" name="q" id="hkQ" placeholder="ابحث عن عمل..." autocomplete="off"><div class="sres" id="hkRes" hidden></div></form><a class="acc" id="hkAcc" href="${R}auth.html">دخول</a></div></header>
<main class="wrap">${crumbs}${o.body}</main>
<footer class="foot"><div class="wrap"><b>${esc(brand.name)}</b><span>${esc(brand.slogan || '')}</span><nav>${nav}<a href="${R}category/">التصنيفات</a></nav></div></footer></body></html>`;
}
const cover = (w, c, cls) => c ? `<img loading="lazy" src="${esc(c)}" alt="${esc(w.title)}">` : `<div class="ph ${cls || ''}" aria-hidden="true">${esc(letterOf(w.title))}</div>`;
const workCard = (w, from) => `<a class="card" href="${rel(from, w.path)}"><div class="poster">${cover(w, w.cover)}${w.category ? `<span class="tag">${esc(w.category)}</span>` : ''}</div><h3>${esc(w.title)}</h3><p>${w.stats.seasons} موسم · ${w.stats.episodes} حلقة</p></a>`;
const allEps = (w) => { const out = []; w.seasons.forEach(s => s.episodes.forEach(e => out.push({ s, e }))); return out; };
const epHref = (w, s, e, from) => rel(from, `${w.path}${s.slug}/${e.slug}/`);
const epCard = (w, s, e, from, multi) => `<a class="ecard" href="${epHref(w, s, e, from)}"><span class="en">${e.n}</span><div><h4>${esc(e.title)}</h4><p>${multi ? 'الموسم ' + s.number + ' · ' : ''}${e.notice === 'translated' ? 'مترجمة' : 'مشاهدة وتحميل'}</p></div></a>`;

/* قوائم مرقّمة عامة (تصنيف/سنة/نوع/حرف/كل الأعمال) */
function listPages(dir, name, h1, desc, list, crumbs) {
  const per = opt.per, n = Math.max(1, Math.ceil(list.length / per));
  for (let p = 1; p <= n; p++) {
    const file = p === 1 ? 'index.html' : `page-${p}.html`, part = list.slice((p - 1) * per, p * per);
    const pager = n > 1 ? `<nav class="pager">${Array.from({ length: n }, (_, k) => `<a ${k + 1 === p ? 'class="on" ' : ''}href="${k === 0 ? './' : 'page-' + (k + 1) + '.html'}">${k + 1}</a>`).join('')}</nav>` : '';
    write(`${dir}/${file}`, layout({ dir, file: p === 1 ? '' : file, title: `${name}${p > 1 ? ' — صفحة ' + p : ''} | ${brand.name}`, desc: desc || `تصفّح ${list.length} عمل في ${name} على ${brand.name}.`, noindex: list.length < 3 && dir !== 'all',
      crumbs: crumbs.concat([[name, null]]), body: `<h1>${esc(h1 || name)}</h1><p class="lead">${esc(desc || '')}</p><div class="grid">${part.map(w => workCard(w, dir)).join('')}</div>${pager}` }), { pri: p === 1 ? 0.6 : 0.4 });
  }
}

/* ---------- صفحات كل عمل ---------- */
works.forEach(w => {
  const dir = w.path.replace(/\/$/, ''), eps = allEps(w), multi = w.seasons.length > 1, homeOf = (d) => ['الرئيسية', root(d) + 'index.html'];
  const sc = (s) => `<a class="scard" href="${rel(dir, w.path + s.slug + '/')}"><div class="poster">${cover(w, s.cover || w.cover)}</div><h3>${esc(s.title || 'الموسم ' + s.number)}</h3><p>الموسم ${s.number} · ${s.episodes.length} حلقة</p></a>`;
  const info = [['التصنيف', w.category], ['النوع', w.genre], ['السنة', w.year], ['العمر', w.age]].filter(x => x[1]).map(x => `<li><b>${x[0]}:</b> ${esc(x[1])}</li>`).join('');
  /* 1) صفحة العمل */
  write(`${dir}/index.html`, layout({ dir, title: w.seo.title, desc: w.seo.description, img: w.cover, ogType: 'video.tv_show', crumbs: [homeOf(dir), [w.title, null]],
    ld: [{ '@type': 'TVSeries', name: w.title, description: w.seo.description, genre: w.genre || w.category || undefined, image: w.cover || undefined, numberOfSeasons: w.stats.seasons, numberOfEpisodes: w.stats.episodes, inLanguage: 'ar' }],
    body: `<section class="hero"><div class="poster big">${cover(w, w.cover)}</div><div><h1>${esc(w.seo.h1)}</h1><ul class="info">${info}<li><b>المواسم:</b> ${w.stats.seasons}</li><li><b>الحلقات:</b> ${w.stats.episodes}</li></ul><p>${esc(w.seo.description)}</p>
      <div class="actions">${eps.length ? `<a class="btn" href="${epHref(w, eps[0].s, eps[0].e, dir)}">▶ ابدأ المشاهدة</a>` : ''}<a class="btn ghost" href="episodes/">كل الحلقات (${eps.length})</a></div></div></section>
      <h2>المواسم</h2><div class="grid sm">${w.seasons.map(sc).join('')}</div>
      <h2>أحدث الحلقات</h2><div class="elist">${eps.slice(-8).reverse().map(x => epCard(w, x.s, x.e, dir, multi)).join('')}</div>` }), { pri: 0.9 });
  /* 2) كل الحلقات (كرت لكل حلقة في كل المواسم) مقسّمة */
  const np = Math.max(1, Math.ceil(eps.length / opt.epPer));
  for (let p = 1; p <= np; p++) {
    const file = p === 1 ? 'index.html' : `page-${p}.html`, d2 = dir + '/episodes', part = eps.slice((p - 1) * opt.epPer, p * opt.epPer), bySeason = {};
    part.forEach(x => (bySeason[x.s.number] = bySeason[x.s.number] || { s: x.s, list: [] }).list.push(x));
    const pager = np > 1 ? `<nav class="pager">${Array.from({ length: np }, (_, k) => `<a ${k + 1 === p ? 'class="on" ' : ''}href="${k === 0 ? './' : 'page-' + (k + 1) + '.html'}">${k + 1}</a>`).join('')}</nav>` : '';
    write(`${d2}/${file}`, layout({ dir: d2, file: p === 1 ? '' : file, title: `كل حلقات ${w.title}${p > 1 ? ' — صفحة ' + p : ''} | ${brand.name}`, desc: `قائمة كل حلقات ${w.title} (${eps.length} حلقة في ${w.stats.seasons} موسم) مرتبة مع روابط المشاهدة والتحميل.`,
      crumbs: [['الرئيسية', rel(d2, 'index.html')], [w.title, rel(d2, w.path)], ['كل الحلقات', null]],
      body: `<h1>كل حلقات ${esc(w.title)}</h1>${Object.values(bySeason).map(g => `<h2><a href="${rel(d2, w.path + g.s.slug + '/')}">الموسم ${g.s.number}</a></h2><div class="elist">${g.list.map(x => epCard(w, x.s, x.e, d2, false)).join('')}</div>`).join('')}${pager}` }), { pri: 0.6 });
  }
  /* 3) صفحة كل موسم + 4) المشاهدة + 5) التحميل */
  w.seasons.forEach((s, si) => {
    const sd = `${dir}/${s.slug}`, prevS = w.seasons[si - 1], nextS = w.seasons[si + 1];
    write(`${sd}/index.html`, layout({ dir: sd, title: s.seo.title, desc: s.seo.description, img: s.cover || w.cover, crumbs: [homeOf(sd), [w.title, rel(sd, w.path)], ['الموسم ' + s.number, null]],
      ld: [{ '@type': 'TVSeason', name: s.title, seasonNumber: s.number, numberOfEpisodes: s.episodes.length, partOfSeries: { '@type': 'TVSeries', name: w.title } }],
      body: `<h1>${esc(s.seo.h1)}</h1><p class="lead">${esc(s.seo.description)}</p><div class="elist">${s.episodes.map(e => epCard(w, s, e, sd, false)).join('')}</div>
        <div class="actions">${prevS ? `<a class="btn ghost" href="${rel(sd, w.path + prevS.slug + '/')}">← الموسم ${prevS.number}</a>` : ''}${nextS ? `<a class="btn ghost" href="${rel(sd, w.path + nextS.slug + '/')}">الموسم ${nextS.number} →</a>` : ''}<a class="btn ghost" href="${rel(sd, w.path)}">صفحة العمل</a></div>` }), { pri: 0.8 });
    s.episodes.forEach((e, ei) => {
      const flat = eps.findIndex(x => x.s === s && x.e === e), prev = eps[flat - 1], next = eps[flat + 1], ed = `${sd}/${e.slug}`, near = eps.slice(Math.max(0, flat - 5), flat + 6);
      const servers = (e.watch || []).map(x => ({ n: x.name, u: x.url, p: !!x.primary })), dls = e.download || [];
      write(`${ed}/index.html`, layout({ dir: ed, title: e.seo.title, desc: e.seo.description, img: s.cover || w.cover, ogType: 'video.episode', crumbs: [homeOf(ed), [w.title, rel(ed, w.path)], ['الموسم ' + s.number, rel(ed, w.path + s.slug + '/')], ['الحلقة ' + e.n, null]],
        ld: [{ '@type': 'TVEpisode', name: e.title, episodeNumber: e.n, description: e.seo.description, partOfSeason: { '@type': 'TVSeason', seasonNumber: s.number }, partOfSeries: { '@type': 'TVSeries', name: w.title }, inLanguage: 'ar' }],
        body: `<h1>${esc(e.seo.h1)}</h1>${e.notice === 'translated' ? '<p class="note">هذه الحلقة مترجمة.</p>' : ''}
          <div class="player" id="player" data-slug="${esc(w.slug)}" data-ep="${s.number}-${e.n}" data-servers="${esc(JSON.stringify(servers))}">${servers.length ? '<div class="pload">جارٍ تحميل المشغّل…</div>' : '<div class="pload">لا يوجد رابط مشاهدة لهذه الحلقة بعد.</div>'}</div>
          <div class="srv" id="srvTabs"></div>
          <div class="actions">${prev ? `<a class="btn ghost" href="${epHref(w, prev.s, prev.e, ed)}">← السابقة</a>` : ''}${next ? `<a class="btn" href="${epHref(w, next.s, next.e, ed)}">التالية →</a>` : ''}<a class="btn ghost" href="download/">⬇ تحميل الحلقة${dls.length ? ' (' + dls.length + ')' : ''}</a><a class="btn ghost" href="${rel(ed, w.path + s.slug + '/')}">كل حلقات الموسم</a><a class="btn ghost" href="${rel(ed, w.path + 'episodes/')}">كل الحلقات</a></div>
          <p class="lead">${esc(e.seo.description)}</p>
          <h2>حلقات قريبة</h2><div class="elist">${near.map(x => epCard(w, x.s, x.e, ed, multi)).join('')}</div>
          ${w.seasons.length > 1 ? `<h2>مواسم أخرى</h2><div class="grid sm">${w.seasons.filter(x => x !== s).map(x => `<a class="scard" href="${rel(ed, w.path + x.slug + '/')}"><div class="poster">${cover(w, x.cover || w.cover)}</div><h3>الموسم ${x.number}</h3><p>${x.episodes.length} حلقة</p></a>`).join('')}</div>` : ''}` }), { pri: 0.7 });
      const dd = `${ed}/download`;
      write(`${dd}/index.html`, layout({ dir: dd, title: `تحميل ${e.seo.title}`, desc: `روابط تحميل ${e.title} من ${w.title} الموسم ${s.number} من أكثر من سيرفر.`, noindex: !dls.length, crumbs: [homeOf(dd), [w.title, rel(dd, w.path)], ['الموسم ' + s.number, rel(dd, w.path + s.slug + '/')], ['الحلقة ' + e.n, rel(dd, `${w.path}${s.slug}/${e.slug}/`)], ['تحميل', null]],
        body: `<h1>تحميل ${esc(e.title)} — ${esc(w.title)}</h1>${dls.length ? `<ul class="dls" data-premium="batch">${dls.map(x => `<li><a rel="nofollow noopener" target="_blank" href="${esc(x.url)}">⬇ ${esc(x.name)}</a></li>`).join('')}</ul>` : '<p class="note">لا توجد روابط تحميل لهذه الحلقة بعد.</p>'}
          <div class="actions"><a class="btn" href="../">▶ شاهد الحلقة</a><a class="btn ghost" href="${rel(dd, w.path + s.slug + '/')}">كل حلقات الموسم</a></div>` }), { pri: 0.4 });
    });
  });
  if (opt.data && w.__text) files.push({ path: 'data/' + w.slug + '.js', content: w.__text });
});

/* ---------- صفحات التصنيف المترابطة ---------- */
const group = (keyFn) => { const m = new Map(); works.forEach(w => { const k = keyFn(w); if (k) (m.get(k) || m.set(k, []).get(k)).push(w); }); return m; };
const hub = (dir, name, m, label) => {
  const entries = Array.from(m.entries()).sort((a, b) => b[1].length - a[1].length);
  entries.forEach(([k, list]) => listPages(`${dir}/${slugOf(k)}`, `${label}: ${k}`, `${label}: ${k}`, `${list.length} عمل في ${label} ${k} على ${brand.name}، مرتبة مع كل المواسم والحلقات.`, list, [['الرئيسية', root(`${dir}/${slugOf(k)}`) + 'index.html'], [name, root(`${dir}/${slugOf(k)}`) + dir + '/']]));
  write(`${dir}/index.html`, layout({ dir, title: `${name} | ${brand.name}`, desc: `تصفّح ${brand.name} حسب ${label}.`, crumbs: [['الرئيسية', '../index.html'], [name, null]], body: `<h1>${esc(name)}</h1><div class="chips">${entries.map(([k, l]) => `<a href="${slugOf(k)}/">${esc(k)} <small>${l.length}</small></a>`).join('')}</div>` }), { pri: 0.5 });
};
hub('category', 'التصنيفات', group(w => w.category), 'التصنيف'); hub('genre', 'الأنواع', group(w => w.genre), 'النوع'); hub('year', 'السنوات', group(w => w.year), 'سنة'); hub('letter', 'الأعمال حسب الحرف', group(w => letterOf(w.title)), 'حرف');
listPages('all', 'كل الأعمال', 'كل الأعمال', `كل أعمال ${brand.name} مرتبة أبجديًا مع مواسمها وحلقاتها.`, works, [['الرئيسية', '../index.html']]);

/* ---------- works-index.js (صغير: بيانات الرئيسية والبحث فقط) + sitemap + robots ---------- */
files.push({ path: 'works-index.js', content: `/* يتولّد من الموقع الحالي (الأدمن ← 🚀 الموقع الجديد) أو convert-pages.js — الأعمال (للرئيسية والبحث). الصيغة: [slug, العنوان, الغلاف, التصنيف, السنة, النوع, المواسم, الحلقات, مؤرشف] — تقدر تضيف أعمال يدويًا بنفس الدالة */\nwindow.HK = window.HK || {}; HK.works = HK.works || function (a) { (HK._q = HK._q || []).push(a); };\nHK.works(${JSON.stringify(works.map(w => [w.slug, w.title, w.cover || '', w.category || '', w.year || '', w.genre || '', w.stats.seasons, w.stats.episodes, w.archived ? 1 : 0]))});
` });
const CH = 40000, chunks = Math.max(1, Math.ceil(pages.length / CH)), now = new Date().toISOString().slice(0, 10);
for (let i = 0; i < chunks; i++) files.push({ path: `sitemap-${i + 1}.xml`, content: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.slice(i * CH, (i + 1) * CH).map(p => `<url><loc>${esc(p.loc)}</loc><lastmod>${now}</lastmod><priority>${p.pri}</priority></url>`).join('\n')}\n</urlset>
` });
files.push({ path: 'sitemap.xml', content: `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Array.from({ length: chunks }, (_, i) => `<sitemap><loc>${opt.base}sitemap-${i + 1}.xml</loc><lastmod>${now}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>
` });
files.push({ path: 'robots.txt', content: `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /auth.html\nDisallow: /profile.html\nSitemap: ${opt.base}sitemap.xml
` });
return { files, stats: { works: works.length, pages: pages.length, sitemaps: chunks, files: files.length } };
}
return { generate };
});
