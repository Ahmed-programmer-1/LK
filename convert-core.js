/* =====================================================================
   HakimConvert — نواة المحوّل: بياخد ملف التجميع (_export/<العمل>.js) من الموقع الحالي
   ويطلّع ملف كورس بصيغة «clean-course v1» للموقع المستقبلي، بسيو مختلف بطريقة تانية.
   بتشتغل في المتصفح (converter.html) وفي Node (convert-cli.js) بنفس الكود.
   ===================================================================== */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.HakimConvert = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const SCHEMA = 'clean-course', SCHEMA_V = 1;

  /* ---------- قراءة ملف التجميع ---------- */
  function parseBundle(text) {
    const s = String(text || ''), a = s.indexOf('HAKIM_BUNDLE('), b = s.lastIndexOf(');');
    if (a < 0 || b < a) throw new Error('الملف مش ملف تجميع صالح (مفيش HAKIM_BUNDLE)');
    const o = JSON.parse(s.slice(a + 'HAKIM_BUNDLE('.length, b));
    if (!o || o.v !== 1 || !Array.isArray(o.seasons)) throw new Error('إصدار ملف التجميع غير مدعوم');
    return o;
  }

  /* ---------- أدوات ---------- */
  function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const AR = { 'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'a', 'ٱ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y', 'ى': 'a', 'ة': 'a', 'ؤ': 'o', 'ئ': 'e', 'ء': '', 'گ': 'g', 'پ': 'p', 'چ': 'ch', 'ڤ': 'v' };
  function slugify(str, salt) {
    let s = String(str || '').normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    s = s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
    s = Array.from(s).map((ch) => (AR[ch] !== undefined ? AR[ch] : ch)).join('').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
    return s || ('work-' + (hash(str + (salt || '')) % 100000).toString(36));
  }
  const clip = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; return t.slice(0, n - 1).replace(/[\s،,.:؛-]+\S*$/, '').trim() + '…'; };
  const uniq = (a) => Array.from(new Set(a.filter(Boolean)));

  /* ---------- مرادفات (للتنويع المنضبط: نفس الدخل = نفس الخرج دايمًا) ---------- */
  const SYN = {
    'شاهد': ['شاهد', 'تابع', 'استمتع بمشاهدة', 'ابدأ مشاهدة'], 'كامل': ['كاملة', 'بالترتيب', 'بجودة عالية', 'من الأولى للأخيرة'],
    'حلقات': ['الحلقات', 'الأجزاء', 'الدروس'], 'حمّل': ['حمّل', 'نزّل'], 'شاهد_الآن': ['شاهد الآن', 'تابع الآن', 'ابدأ المشاهدة الآن', 'شاهد اليوم'], 'مجانا': ['مجانًا', 'بدون اشتراك', 'بلا مقابل'],
    'الآن': ['الآن', 'اليوم', 'بضغطة واحدة']
  };
  /* ---------- قوالب السيو (3 طرق جاهزة + تقدر تعدّل/تضيف) ---------- */
  /* عدد + معدود بالنحو الصحيح: 1 حلقة واحدة · 2 حلقتان · 3-10 حلقات · 11+ حلقة */
  const NOUNS = { 'حلقة': ['حلقة', 'حلقات', 'حلقتان'], 'جزء': ['جزء', 'أجزاء', 'جزءان'], 'درس': ['درس', 'دروس', 'درسان'] };
  function countPhrase(n, noun) {
    const f = NOUNS[noun] || NOUNS['حلقة']; n = +n || 0;
    if (n === 1) return f[0] + ' واحدة'.replace('واحدة', noun === 'حلقة' ? 'واحدة' : 'واحد'); if (n === 2) return f[2]; if (n >= 3 && n <= 10) return n + ' ' + f[1]; return n + ' ' + f[0];
  }
  const PRESETS = {
    A: { label: 'وصفي (افتراضي)',
      title: '{اسم} — {~شاهد} جميع {~حلقات} {~كامل} | {موقع}', description: '{~شاهد} {اسم}: {~عدد} {في_نوع} مع روابط المشاهدة والتحميل. {نبذة}', h1: '{اسم}', keywords: '{اسم}, {نوع}, {~شاهد} {اسم}, {اسم} {~مجانا}, {موقع}',
      seasonTitle: '{اسم} الموسم {موسم} — {~شاهد} {~حلقات} | {موقع}', seasonDescription: '{اسم} الموسم {موسم}: {~عدد}. {~شاهد_الآن} أو {~حمّل} من أكثر من سيرفر.', seasonH1: '{اسم} — الموسم {موسم}',
      epTitle: '{اسم} الموسم {موسم} الحلقة {رقم}', epDescription: '{~شاهد} الحلقة {رقم} من {اسم} الموسم {موسم} {~الآن}، مع رابط تحميل وسيرفرات بديلة.', epH1: '{اسم} — الحلقة {رقم}' },
    B: { label: 'سؤال/دعوة',
      title: 'هل تبحث عن {اسم}؟ {~شاهد_الآن} | {موقع}', description: '{اسم}: {~شاهد} كل حلقات العمل ({~عدد}) واختار السيرفر الأنسب. {شعار}', h1: '{~شاهد} {اسم}', keywords: '{اسم}, {نوع}, {~شاهد} {اسم} {~الآن}, {موقع}',
      seasonTitle: '{~شاهد} {اسم} الموسم {موسم} {~الآن} | {موقع}', seasonDescription: 'كل حلقات الموسم {موسم} من {اسم} ({~عدد}) — {~شاهد} و{~حمّل} بسهولة.', seasonH1: 'الموسم {موسم} من {اسم}',
      epTitle: '{~شاهد} {اسم} م{موسم} ح{رقم} {~الآن}', epDescription: 'الحلقة {رقم} من الموسم {موسم} من {اسم}: {~شاهد} أو {~حمّل} الآن.', epH1: 'الحلقة {رقم} — {اسم}' },
    C: { label: 'قصير ومباشر',
      title: '{اسم} | {موقع}', description: '{اسم} — {~عدد}. {نبذة}', h1: '{اسم}', keywords: '{اسم}, {نوع}',
      seasonTitle: '{اسم} م{موسم} | {موقع}', seasonDescription: '{اسم} الموسم {موسم} — {~عدد}.', seasonH1: '{اسم} م{موسم}',
      epTitle: '{اسم} م{موسم} ح{رقم}', epDescription: '{اسم} الموسم {موسم} الحلقة {رقم}.', epH1: '{اسم} م{موسم} ح{رقم}' }
  };

  /* القيم المُدخلة (زي اسم العمل) بتتحمي من التنضيف عشان ما يتعدّلش اسم فيه شرطة أو مسافات */
  function fill(tpl, vars, seed) {
    const keep = []; const hold = (v) => { keep.push(String(v)); return '\uE000' + (keep.length - 1) + '\uE001'; };
    let s = String(tpl || '').replace(/\{~([^}]+)\}/g, (m, k) => {
      k = k.trim();
      if (k === 'عدد') { const noun = ['حلقة', 'جزء', 'درس'][hash(seed + ':noun') % 3]; return hold(countPhrase(vars['عدد'], vars['_noun'] || 'حلقة')); }
      const a = SYN[k]; return a ? a[hash(seed + ':' + k) % a.length] : k;
    });
    s = s.replace(/\{([^}~]+)\}/g, (m, k) => { const v = vars[k.trim()]; return v !== undefined && v !== null && v !== '' ? hold(v) : ''; });
    s = s.replace(/\(\s*\)/g, '').replace(/\s+([.،,:؛])/g, '$1').replace(/(\s*[—-]\s*){2,}/g, ' — ').replace(/\s*[|—-]\s*$/, '').replace(/^\s*[|—-]\s*/, '').replace(/\s+/g, ' ').trim();
    return s.replace(/\uE000(\d+)\uE001/g, (m, i) => keep[+i]).replace(/\s+/g, ' ').trim();
  }

  /* ---------- التحويل ---------- */
  function convertBundle(bundle, opt) {
    opt = Object.assign({ noun: 'حلقة', fallbackDescription: false, preset: 'A', urlWord: 'work', brand: {}, slugSource: 'name', salt: '', templates: {}, includeUnpublished: false, includeDisabled: false, reuseCustomSeo: false }, opt || {});
    const T = Object.assign({}, PRESETS[opt.preset] || PRESETS.A, opt.templates || {});
    const brand = Object.assign({ name: 'موقع جديد', slogan: '' }, opt.brand || {});
    const NOUN_CHOICE = opt.noun || 'حلقة';
    const first = bundle.seasons[0], baseName = bundle.course.name || first.name;
    const slug = slugify(opt.slugSource === 'id' ? bundle.course.id : baseName, opt.salt);
    const seasonsIn = bundle.seasons.filter((s) => (opt.includeUnpublished || s.published) && !s.archived);
    const gv = (s) => { const cat = s.category || (s.info && s.info.genre) || '', ov = (s.info && s.info.overview) || (opt.fallbackDescription ? s.description : '') || ''; return { 'اسم': String(s.name || baseName).replace(/\s+/g, ' ').trim(), 'نوع': cat, 'في_نوع': cat ? 'في ' + cat : '', 'نبذة': clip(ov, 90), 'موقع': brand.name, 'شعار': brand.slogan || '', '_noun': NOUN_CHOICE }; };
    const fitTitle = (s, n) => { s = String(s); if (s.length > n && s.indexOf(' | ') > -1) s = s.slice(0, s.lastIndexOf(' | ')); return clip(s, n); };
    const mkSeo = (tp, vars, seed) => ({
      title: fitTitle(fill(tp.title, vars, seed + 't'), 62), description: clip(fill(tp.description, vars, seed + 'd'), 160), h1: fill(tp.h1, vars, seed + 'h'), keywords: uniq(fill(tp.keywords, vars, seed + 'k').split(',').map((x) => x.trim())).join(', ')
    });
    const seasons = seasonsIn.map((s) => {
      const base = gv(s), sslug = 's' + s.number;
      const eps = s.episodes.filter((e) => opt.includeDisabled || !e.disabled);
      const sv = Object.assign({}, base, { 'موسم': s.number, 'عدد': eps.length });
      const sSeo = { title: fitTitle(fill(T.seasonTitle, sv, slug + sslug + 't'), 62), description: clip(fill(T.seasonDescription, sv, slug + sslug + 'd'), 160), h1: fill(T.seasonH1, sv, slug + sslug + 'h') };
      return {
        number: s.number, slug: sslug, title: s.name, cover: s.cover || '', coverOwn: !!s.coverOwn, seo: sSeo,
        source: { id: s.id, url: s.url, seoCustom: !!s.seo.custom },
        episodes: eps.map((e) => {
          const ev = Object.assign({}, sv, { 'رقم': e.n }), seed = slug + sslug + 'e' + e.n;
          const seo = { title: clip(fill(T.epTitle, ev, seed + 't'), 70), description: clip(fill(T.epDescription, ev, seed + 'd'), 160), h1: fill(T.epH1, ev, seed + 'h') };
          if (opt.reuseCustomSeo && e.seo && e.seo.custom) { seo.title = e.seo.title || seo.title; seo.description = e.seo.description || seo.description; }
          return {
            n: e.n, slug: 'ep' + e.n, title: e.title, seo, notice: e.subOnly ? 'translated' : null,
            watch: e.watch.map((w, i) => ({ name: w.name, url: w.url, primary: i === 0 })), download: e.download.map((d) => ({ name: d.name, url: d.url })),
            source: { url: e.url }
          };
        })
      };
    });
    const totalEps = seasons.reduce((a, s) => a + s.episodes.length, 0), cv = Object.assign({}, gv(first), { 'عدد': totalEps });
    const info = first.info || {};
    const course = {
      schema: SCHEMA, v: SCHEMA_V, generatedAt: new Date().toISOString(), slug,
      urlWord: opt.urlWord, path: `${opt.urlWord}/${slug}/`, brand,
      title: baseName, category: first.category || '', genre: info.genre || '', year: info.startDate || info.year || '', age: info.ageRange || '', cover: first.cover || '',
      seo: mkSeo(T, cv, slug + ':c'), seasons,
      stats: { seasons: seasons.length, episodes: totalEps, watchLinks: seasons.reduce((a, s) => a + s.episodes.reduce((b, e) => b + e.watch.length, 0), 0), downloadLinks: seasons.reduce((a, s) => a + s.episodes.reduce((b, e) => b + e.download.length, 0), 0) },
      source: { id: bundle.course.id, site: bundle.site && bundle.site.name, baseUrl: bundle.site && bundle.site.baseUrl, bundleGeneratedAt: bundle.generatedAt }
    };
    const text = `/* clean-course v${SCHEMA_V} — «${String(baseName).replace(/\*\//g, '')}» — ناتج المحوّل من ملف التجميع. للموقع المستقبلي. */\nregisterCleanCourse(${JSON.stringify(course, null, 1)});\n`;
    return { course, file: { name: `${slug}.js`, text } };
  }

  /* ---------- مقارنة: بتكشف إن السيو الجديد متطابق مع القديم (تحذير تكرار المحتوى) ---------- */
  function similarity(a, b) {
    const A = new Set(String(a).split(/\s+/)), B = new Set(String(b).split(/\s+/)); if (!A.size || !B.size) return 0;
    let i = 0; A.forEach((w) => { if (B.has(w)) i++; }); return i / Math.max(A.size, B.size);
  }
  function auditConversion(bundle, course) {
    const warns = [], sIn = bundle.seasons[0];
    const t = similarity(sIn.seo.title, course.seo.title), d = similarity(sIn.seo.description, course.seo.description);
    if (t > 0.8) warns.push(`عنوان العمل شبه متطابق مع الأصل (${Math.round(t * 100)}%) — غيّر القالب أو الاسم`);
    if (d > 0.7) warns.push(`وصف العمل شبه متطابق مع الأصل (${Math.round(d * 100)}%) — غيّر القالب`);
    if (course.slug === bundle.course.id.toLowerCase()) warns.push('الـslug نفس معرّف الأصل — ممكن يبان كنسخة');
    course.seasons.forEach((s) => s.episodes.forEach((e) => { if (!e.watch.length) warns.push(`م${s.number} ح${e.n}: مفيش رابط مشاهدة`); }));
    return warns.slice(0, 30);
  }

  /* ---------- ZIP (بدون ضغط) بدون أي مكتبة ---------- */
  function crc32(buf) { let c, t = crc32.t; if (!t) { t = crc32.t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } } let r = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) r = t[(r ^ buf[i]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    const u16 = (n) => [n & 255, (n >> 8) & 255], u32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
    files.forEach((f) => {
      const name = enc.encode(f.name), data = enc.encode(f.text), crc = crc32(data);
      const lh = [0x50, 0x4b, 3, 4, 20, 0, 0, 8, 0, 0, 0, 0, 0, 0, ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), 0, 0];
      parts.push(Uint8Array.from(lh), name, data);
      central.push([Uint8Array.from([0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 0, 0, ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(off)]), name]);
      off += lh.length + name.length + data.length;
    });
    let cs = 0; central.forEach(([h, n]) => { parts.push(h, n); cs += h.length + n.length; });
    parts.push(Uint8Array.from([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), 0, 0]));
    let total = 0; parts.forEach((p) => { total += p.length; }); const out = new Uint8Array(total); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; });
    return out;
  }

  return { SCHEMA, SCHEMA_V, PRESETS, SYN, NOUNS, countPhrase, parseBundle, convertBundle, auditConversion, slugify, fill, zip, hash };
});
