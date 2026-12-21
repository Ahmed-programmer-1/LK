/* memory-core.js — نواة «نقل الذاكرة» (بدون أي مكتبات). بتتحمّل في Node (CLI) وفي الأدمن (المتصفح) بنفس الكود.
   الفكرة: نصنّف كل ملف في الموقع الحي: بيانات / مولّد / وسائط / كود فيه تعديلات داخلية / كود نقي — ونحفظ كل ما هو ليس كودًا نقيًا (100%)،
   وبعدين نطبّقه على نسخة الكود الجديدة (أو نعيد تطبيق تعديلات الكود: اسم المنصة والكلمات بدقة، وباقي التعديلات بدمج ثلاثي لو متاح الأصل القديم). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.HakimMemory = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TOOL_VERSION = 1;
  const SITE_NAME_DEFAULT = 'منصة حكيم التعليمية';
  const SW_DEFAULT_WORDS = { courseS: 'كورس', courseP: 'كورسات', lessonS: 'درس', lessonP: 'دروس' };

  /* ملفات البيانات الصريحة (الأدمن بيكتبها) — بتتنقل كما هي، وبيتضاف لها أي مفاتيح جديدة من النسخة الجديدة لو هي كائن إعدادات */
  const DATA_KNOWN = ['ads-config.js', 'categories.js', 'courses-index.js', 'courses-list.js', 'home-config.js', 'menu-config.js', 'news.js', 'notifications.js', 'polls.js', 'privacy-text.js', 'push-config.js', 'schedule.js', 'site-settings.js', 'site-text.js', 'ui-text.js', 'ui-text-extra.js'];
  /* ملفات بيتولّدها الأدمن من البيانات (بتتنقل كما هي، ويُنصح بـ«تحديث شامل» بعدها) */
  const GENERATED_FILES = ['sitemap.xml', 'robots.txt', 'maintenance.html'];
  /* كود فيه تعديلات بيكتبها الأدمن داخله (اسم المنصة/الكلمات/العبارات/كتلة السيو/الشعار). SITE_NAME_FILES الفعلية بتتقرأ من admin.html الجديد لو موجود */
  const CODE_CUSTOM_DEFAULT = ['index.html', 'notifications.html', 'polls.html', 'schedule.html', 'mylists.html', 'suggestions.html', 'contact.html', 'privacy.html', 'news.html', 'section.html', 'profile.html', 'course.html', 'offline.html', 'maintenance-template.html', 'course.js', 'account.js', 'm-search.js', 'plans.html'];
  /* ملفات الجذر اللي هي كود نقي في النسخة المسلَّمة (بتتوسّع تلقائيًا من admin.html الحي ومن الأصل القديم) */
  const PURE_CODE_DEFAULT = ["404.html", "about.html", "admin-future.js", "admin-health.js", "admin-modules.js", "admin.html", "ads.js", "anti-popup.js", "card-extras.js", "convert-core.js", "core.js", "course.css", "engage.js", "hero.js", "icon-180.png", "icon-192.png", "icon-32.png", "icon-512.png", "icon-maskable-512.png", "info-import-core.js", "install-prompt.js", "logo.svg", "media-utils.js", "memory-core.js", "nav.js", "pages-core.js", "plans-features.js", "push-client.js", "reco-engine.js", "search-engine.js", "sw.js", "ui.css", "urls.js", "vitals.js"];
  const STATIC_SEO_PAGES = ['about.html', 'contact.html', 'privacy.html', 'news.html', 'schedule.html', 'polls.html', 'notifications.html', 'suggestions.html'];
  const CODE_FOLDERS = ['vendor', 'push', 'adwall'];
  const SKIP_RE = /(^|\/)(\.git|node_modules|dist|\.DS_Store)(\/|$)|\.(sql|md|zip)$|(^|\/)README[^/]*$/i;
  const BINARY_EXT = /\.(png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|mp4|webm|mp3|pdf)$/i;

  /* ---------------- نص: تطبيق «اسم المنصة/الكلمات» (نسخة حرفية من swApplyToText في admin.html) ---------------- */
  const swEsc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function swWordRegex(s, p) {
    const alt = [p, s].filter(Boolean).sort((a, b) => b.length - a.length).map(swEsc).join('|');
    return new RegExp('(?<![\\u0621-\\u064A])((?:[وف]?[بك]?ال|[وف]?لل|[وف]?[بكل]|[وف])?)(' + alt + ')(ين|ان)?(?![\\u0621-\\u064A])', 'g');
  }
  function applyOps(text, ops) {
    let t = text, n = 0;
    if (ops.name && ops.name.from && ops.name.from !== ops.name.to) { const c = t.split(ops.name.from).length - 1; if (c) { t = t.split(ops.name.from).join(ops.name.to); n += c; } }
    (ops.phrases || []).forEach(([a, b]) => { if (!a || a === b) return; const c = t.split(a).length - 1; if (c) { t = t.split(a).join(b); n += c; } });
    [['course', 'courseS', 'courseP'], ['lesson', 'lessonS', 'lessonP']].forEach(([k]) => {
      const o = ops.words && ops.words[k];
      if (!o || (o.from.s === o.to.s && o.from.p === o.to.p)) return;
      t = t.replace(swWordRegex(o.from.s, o.from.p), (m, pre, w, suf) => { if (suf) return m; n++; return pre + (w === o.from.p ? o.to.p : o.to.s); });
    });
    return { text: t, n };
  }
  /* العمليات المستنتجة من إعدادات الموقع المحفوظة (siteNameApplied + words) — هي اللي طبّقها الأدمن على الكود */
  function opsFromSettings(s) {
    s = s || {}; const w = Object.assign({}, SW_DEFAULT_WORDS, s.words || {});
    const name = s.siteNameApplied || s.siteName || SITE_NAME_DEFAULT;
    return { name: { from: SITE_NAME_DEFAULT, to: name }, words: { course: { from: { s: SW_DEFAULT_WORDS.courseS, p: SW_DEFAULT_WORDS.courseP }, to: { s: w.courseS, p: w.courseP } }, lesson: { from: { s: SW_DEFAULT_WORDS.lessonS, p: SW_DEFAULT_WORDS.lessonP }, to: { s: w.lessonS, p: w.lessonP } } }, phrases: [] };
  }

  /* ---------------- ملفات window.X = {...}: قراءة/دمج/كتابة ---------------- */
  const ASSIGN_RE = /window\.([A-Z_][A-Z0-9_]*)\s*=\s*/;
  function parseAssign(text, evalFn) {
    const m = ASSIGN_RE.exec(text); if (!m) return null;
    try { const sandbox = {}; evalFn(text, sandbox); const v = sandbox[m[1]]; if (v === undefined) return null; return { name: m[1], value: v, head: text.slice(0, m.index) }; } catch (e) { return null; }
  }
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  function mergeDefaults(mine, theirs, path, added) {
    path = path || ''; added = added || [];
    Object.keys(theirs).forEach((k) => {
      if (!(k in mine)) { mine[k] = theirs[k]; added.push((path ? path + '.' : '') + k); }
      else if (isObj(mine[k]) && isObj(theirs[k])) mergeDefaults(mine[k], theirs[k], (path ? path + '.' : '') + k, added);
    });
    return added;
  }
  function serializeAssign(name, value, head) { return (head || '') + 'window.' + name + ' = ' + JSON.stringify(value, null, 2) + ';\n'; }

  /* ---------------- دمج ثلاثي بالأسطر (base = الأصل القديم، ours = موقعك الحي، theirs = النسخة الجديدة) ---------------- */
  function lcsMap(a, b) {
    const n = a.length, m = b.length, map = new Array(n).fill(-1);
    let s = 0; while (s < n && s < m && a[s] === b[s]) { map[s] = s; s++; }
    let e = 0; while (e < n - s && e < m - s && a[n - 1 - e] === b[m - 1 - e]) { map[n - 1 - e] = m - 1 - e; e++; }
    const an = n - s - e, bn = m - s - e; if (an <= 0 || bn <= 0) return map;
    const W = bn + 1, dp = new Uint16Array((an + 1) * W);
    for (let i = an - 1; i >= 0; i--) for (let j = bn - 1; j >= 0; j--) dp[i * W + j] = a[s + i] === b[s + j] ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
    let i = 0, j = 0; while (i < an && j < bn) { if (a[s + i] === b[s + j]) { map[s + i] = s + j; i++; j++; } else if (dp[(i + 1) * W + j] >= dp[i * W + j + 1]) i++; else j++; }
    return map;
  }
  const same = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);
  function diff3(baseT, oursT, theirsT) {
    const base = baseT.split('\n'), ours = oursT.split('\n'), theirs = theirsT.split('\n');
    if (base.length * Math.max(ours.length, theirs.length) > 60e6) return { text: theirsT, conflicts: [{ reason: 'ملف كبير جدًا للدمج الثلاثي' }], merged: false };
    const ma = lcsMap(base, ours), mb = lcsMap(base, theirs);
    const out = [], conflicts = []; let ib = -1, ia = -1, it = -1;
    const flush = (b1, a1, t1, label) => {
      const B = base.slice(ib + 1, b1), A = ours.slice(ia + 1, a1), T = theirs.slice(it + 1, t1);
      if (same(A, B)) out.push(...T); else if (same(T, B)) out.push(...A); else if (same(A, T)) out.push(...A);
      else { conflicts.push({ at: label, ours: A.join('\n').slice(0, 400), theirs: T.join('\n').slice(0, 400) }); out.push(...T); }
    };
    for (let i = 0; i < base.length; i++) {
      if (ma[i] >= 0 && mb[i] >= 0 && ma[i] > ia && mb[i] > it) { flush(i, ma[i], mb[i], 'قرب السطر ' + (i + 1)); out.push(base[i]); ib = i; ia = ma[i]; it = mb[i]; }
    }
    flush(base.length, ours.length, theirs.length, 'نهاية الملف');
    return { text: out.join('\n'), conflicts, merged: true };
  }

  /* ---------------- شعار الوصف (نسخة من sloganizeMeta/withSlogan في admin.html) ---------------- */
  const hEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), hUnesc = (s) => String(s).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
  function withSlogan(desc, slogan, max) {
    max = max || 160; desc = String(desc || '').trim(); const sl = slogan;
    if (!sl || desc.indexOf(sl) > -1) return desc; if (!desc) return sl.slice(0, max);
    const room = max - 3 - sl.length;
    if (room >= desc.length) return desc.replace(/[.،]+$/, '') + ' — ' + sl;
    if (room >= 40) return desc.slice(0, room - 1).replace(/[\s،,.]+\S*$/, '').trim() + '… — ' + sl;
    return desc;
  }
  function sloganizeMeta(html, slogan) {
    slogan = String(slogan || '').replace(/\s+/g, ' ').trim(); if (!slogan) return html;
    return html.replace(/<meta\s+(?:name|property)="(?:description|og:description|twitter:description)"[^>]*>/g, (tag) => {
      const bm = tag.match(/\sdata-hk-base="([^"]*)"/), cm = tag.match(/\scontent="([^"]*)"/); if (!cm) return tag;
      const base = hUnesc(bm ? bm[1] : cm[1]), next = withSlogan(base, slogan);
      return tag.replace(/\sdata-hk-base="[^"]*"/, '').replace(/\scontent="[^"]*"/, ` data-hk-base="${hEsc(base)}" content="${hEsc(next)}"`);
    });
  }
  const SEO_BLOCK_RE = /<!-- HAKIM-SEO-START[\s\S]*?<!-- HAKIM-SEO-END -->/;

  /* ---------------- تصنيف الملفات ---------------- */
  /* ctx: { codeCustom:Set, codePure:Set|null (أسماء الجذر اللي هي كود نقي معروف), isCourse(text) } */
  function classify(path, ctx) {
    ctx = ctx || {}; if (!ctx.codePure) ctx = Object.assign({}, ctx, { codePure: new Set(PURE_CODE_DEFAULT) });
    if (SKIP_RE.test(path)) return { cls: 'skip', why: 'مش جزء من الموقع (ملف تطوير/توثيق)' };
    const parts = path.split('/'), top = parts[0], file = parts[parts.length - 1];
    if (parts.length > 1) {
      if (CODE_FOLDERS.includes(top)) return { cls: 'code', why: 'مجلد كود/مكتبة' };
      if (top === 'images' || top === 'img' || top === 'uploads' || BINARY_EXT.test(file)) return { cls: 'media', why: 'وسائط مرفوعة' };
      return { cls: 'generated', why: 'صفحات مولّدة من الأدمن (' + top + '/)' };
    }
    if (DATA_KNOWN.includes(path)) return { cls: 'data', why: 'ملف بيانات من الأدمن' };
    if (path === 'site-version.js') return { cls: 'derived', why: 'رقم النسخة — يُعاد توليده' };
    if (path === 'sw.js') return { cls: 'code', why: 'كود' };
    if (GENERATED_FILES.includes(path)) return { cls: 'generated', why: 'مولّد من الأدمن' };
    if (path === 'manifest.json') return { cls: 'code-custom', why: 'الاسم يُكتب من الأدمن' };
    if ((ctx.codeCustom || new Set(CODE_CUSTOM_DEFAULT)).has(path)) return { cls: 'code-custom', why: 'كود فيه تعديلات الأدمن (الاسم/الكلمات/العبارات/السيو)' };
    if (/^index\d+\.html$/.test(path)) return { cls: 'generated', why: 'صفحة قسم مولّدة' };
    if (/^ad-net-[a-z0-9_-]+\.js$/i.test(path)) return { cls: 'data', why: 'ملف إعلاني مرفوع من الأدمن' };
    if (/^[0-9a-f]{16,64}\.txt$/i.test(path)) return { cls: 'data', why: 'مفتاح IndexNow' };
    if (ctx.codePure && ctx.codePure.has(path)) return { cls: 'code', why: 'كود نقي' };
    if (/\.js$/.test(path)) return { cls: ctx.isCourse && ctx.isCourse(path) ? 'data' : 'unclassified', why: ctx.isCourse && ctx.isCourse(path) ? 'بيانات كورس' : 'ملف .js غير معروف' };
    if (/\.html$/.test(path)) return ctx.codePure ? { cls: 'generated', why: 'صفحة غير معروفة (غالبًا صفحة كورس قديمة/مضافة)' } : { cls: 'unclassified', why: 'صفحة غير معروفة' };
    if (BINARY_EXT.test(file)) return { cls: 'media', why: 'وسائط' };
    return { cls: 'data', why: 'ملف غير معروف — بيتحفظ احتياطًا' };
  }

  /* ---------------- ZIP بسيط (STORE) للقراءة والكتابة — بدون مكتبات ---------------- */
  const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcTable[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  const enc = (s) => new TextEncoder().encode(s);
  function makeZip(files) { /* files: [{path, data:Uint8Array}] */
    const chunks = [], central = []; let off = 0;
    const w16 = (v) => new Uint8Array([v & 255, (v >>> 8) & 255]), w32 = (v) => new Uint8Array([v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]);
    const cat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let p = 0; a.forEach((x) => { o.set(x, p); p += x.length; }); return o; };
    files.forEach((f) => {
      const name = enc(f.path), crc = crc32(f.data), local = cat(w32(0x04034b50), w16(20), w16(0x0800), w16(0), w16(0), w16(0x21), w32(crc), w32(f.data.length), w32(f.data.length), w16(name.length), w16(0), name);
      chunks.push(local, f.data);
      central.push(cat(w32(0x02014b50), w16(20), w16(20), w16(0x0800), w16(0), w16(0), w16(0x21), w32(crc), w32(f.data.length), w32(f.data.length), w16(name.length), w16(0), w16(0), w16(0), w16(0), w32(0), w32(off), name));
      off += local.length + f.data.length;
    });
    const cd = cat(...central), end = cat(w32(0x06054b50), w16(0), w16(0), w16(files.length), w16(files.length), w32(cd.length), w32(off), w16(0));
    return cat(...chunks, cd, end);
  }
  function readZip(u8, inflateRaw) { /* inflateRaw اختياري (Node: zlib.inflateRawSync) */
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('مش ملف ZIP صالح'); const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = [];
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('ZIP تالف'); const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      const lnl = dv.getUint16(lo + 26, true), lxl = dv.getUint16(lo + 28, true), ds = lo + 30 + lnl + lxl; let data = u8.subarray(ds, ds + csize);
      if (name.endsWith('/')) continue;
      if (method === 8) { if (!inflateRaw) throw new Error('الملف مضغوط (deflate) — استخدم أداة سطر الأوامر'); data = new Uint8Array(inflateRaw(data)); } else if (method !== 0) throw new Error('طريقة ضغط غير مدعومة');
      out.push({ path: name, data });
    }
    return out;
  }

  /* ---------------- خطة التطبيق (مشتركة بين أداة سطر الأوامر وزر الاستيراد في الأدمن) ----------------
     io = { man, getBundle(store, rel) → Uint8Array|null, listNew() → [rel], getNew(rel) → Uint8Array|null, sha(u8) → Promise<hex>, evalFn(code, sandbox), base?: { has(rel), get(rel) → Uint8Array } }
     بترجّع { R (تقرير)، check (التحقق)، writes: Map(rel → Uint8Array) = كل الملفات اللي لازم تتكتب فوق «النسخة الجديدة» }  */
  function parseList(text, name) { const m = new RegExp('const ' + name + ' = \\[([^\\]]*)\\]').exec(text || ''); return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null; }
  async function planApply(io, opt) {
    opt = opt || {}; const man = io.man, dec = new TextDecoder(), enc = new TextEncoder(), txt = (b) => dec.decode(b), buf = (s) => enc.encode(s);
    const R = { carried: [], merged: [], ops: [], conflicts: [], unclassified: [], notes: [], assets: [], blocks: [], missing: [], rewrites: [], skipped: [] };
    const newFiles = await io.listNew(), newSet = new Set(newFiles), base = io.base || null;
    const newAdmin = newSet.has('admin.html') ? txt(await io.getNew('admin.html')) : '';
    const customList = parseList(newAdmin, 'SITE_NAME_FILES'), codeCustom = new Set([...(customList || CODE_CUSTOM_DEFAULT), 'manifest.json']);
    const writes = new Map(), transformed = new Map();
    const exists = (rel) => writes.has(rel) || newSet.has(rel), cur = async (rel) => (writes.has(rel) ? writes.get(rel) : io.getNew(rel));
    const bget = (store, rel) => io.getBundle(store, rel);
    const ssBuf = await bget('data', 'site-settings.js'), settings = ssBuf ? ((parseAssign(txt(ssBuf), io.evalFn) || {}).value || {}) : {};
    const stBuf = await bget('data', 'site-text.js'), siteText = stBuf ? ((parseAssign(txt(stBuf), io.evalFn) || {}).value || {}) : {};
    const ops = opsFromSettings(settings), rewrite = (s) => (opt.from && opt.to ? s.split(opt.from).join(opt.to) : s);
    for (const e of man.files) {
      const rel = e.path;
      if (e.cls === 'skip') { R.skipped.push(rel); continue; }
      if (e.cls === 'derived' || e.cls === 'code-custom') continue;
      if (e.cls === 'code') {
        if (e.edited && e.store === 'code-edits') {
          const live = await bget('code-edits', rel);
          if (base && base.has(rel) && exists(rel)) { const r = diff3(txt(await base.get(rel)), txt(live), txt(await cur(rel))); writes.set(rel, buf(r.text)); R.merged.push({ file: rel, note: 'تعديلك اليدوي اتدمج في الكود الجديد' + (r.conflicts.length ? ' (' + r.conflicts.length + ' تعارض — اتاخد الكود الجديد)' : '') }); r.conflicts.forEach((c) => R.conflicts.push(Object.assign({ file: rel }, c))); }
          else R.notes.push('⚠ ' + rel + ': كان معدّل يدويًا لكن مفيش أصل قديم للدمج — راجعه من code-edits في الحزمة');
        }
        continue;
      }
      if (e.cls === 'unclassified') { if (opt.keepUnknown) { writes.set(rel, await bget('unclassified', rel)); R.carried.push(rel); } else R.unclassified.push(rel); continue; }
      if (e.cls === 'asset') {
        const live = await bget('data', rel); if (!live) { R.missing.push(rel); continue; }
        const ref = base && base.has(rel) ? await io.sha(await base.get(rel)) : (exists(rel) ? await io.sha(await cur(rel)) : null);
        if (ref && (await io.sha(live)) === ref) continue;
        writes.set(rel, live); R.assets.push(rel + (base ? ' (معدّل عن الأصل)' : ' (مختلف عن النسخة الجديدة — اتحفظت نسختك)')); continue;
      }
      let b = await bget('data', rel); if (!b) { R.missing.push(rel); continue; }
      if (e.cls === 'generated' && /\.(html|xml|txt)$/.test(rel) && opt.from && opt.to) { const nb = buf(rewrite(txt(b))); if (txt(nb) !== txt(b)) { b = nb; transformed.set(rel, 'استبدال الرابط'); R.rewrites.push(rel); } }
      if (e.cls === 'data' && DATA_KNOWN.includes(rel) && exists(rel)) {
        const mine = parseAssign(txt(b), io.evalFn), theirs = parseAssign(txt(await cur(rel)), io.evalFn);
        if (mine && theirs && mine.name === theirs.name) {
          if (isObj(mine.value) && isObj(theirs.value)) { const added = mergeDefaults(mine.value, theirs.value); if (added.length) { b = buf(serializeAssign(mine.name, mine.value, mine.head)); transformed.set(rel, 'أُضيفت مفاتيح جديدة'); R.merged.push({ file: rel, note: 'أُضيفت مفاتيح جديدة من النسخة الجديدة: ' + added.slice(0, 12).join(', ') + (added.length > 12 ? ' …' : '') }); } }
          else if (Array.isArray(mine.value) && Array.isArray(theirs.value) && mine.value.length && mine.value[0] && mine.value[0].key) {
            const have = new Set(mine.value.map((x) => x.key)), extra = theirs.value.filter((x) => x && x.key && !have.has(x.key)).map((x) => x.key);
            if (extra.length) R.notes.push('ℹ ' + rel + ': النسخة الجديدة فيها عناصر مش في قائمتك: [' + extra.join(', ') + '] — ما اتضافتش عشان ما نرجّعش حاجة كنت حذفتها (أضفها من الأدمن لو عايزها).');
          }
        }
      }
      writes.set(rel, b); R.carried.push(rel);
    }
    const customTargets = new Set([...codeCustom].filter((f) => exists(f)));
    for (const rel of customTargets) {
      if (DATA_KNOWN.includes(rel) || GENERATED_FILES.includes(rel)) continue;
      const liveBuf = await bget('live-code', rel), theirs0 = txt(await cur(rel));
      if (rel === 'manifest.json') {
        try { const nj = JSON.parse(theirs0), lj = liveBuf ? JSON.parse(txt(liveBuf)) : null; if (lj) ['name', 'short_name'].forEach((k) => { if (lj[k]) nj[k] = lj[k]; }); writes.set(rel, buf(JSON.stringify(nj, null, 2) + '\n')); R.ops.push({ file: rel, note: 'name / short_name من موقعك' }); } catch (er) { R.notes.push('⚠ manifest.json: ' + er.message); }
        continue;
      }
      const o = applyOps(theirs0, ops); let res = o.text, how = o.n ? 'اسم/كلمات الموقع (' + o.n + ' استبدال)' : '';
      if (liveBuf && base && base.has(rel)) {
        const bo = applyOps(txt(await base.get(rel)), ops).text, r = diff3(bo, txt(liveBuf), res);
        res = r.text; how += (how ? ' + ' : '') + 'دمج ثلاثي مع تعديلاتك'; r.conflicts.forEach((c) => R.conflicts.push(Object.assign({ file: rel }, c)));
      }
      if (liveBuf && SEO_BLOCK_RE.test(txt(liveBuf)) && SEO_BLOCK_RE.test(res)) { const blk = txt(liveBuf).match(SEO_BLOCK_RE)[0]; res = res.replace(SEO_BLOCK_RE, () => blk); how += (how ? ' + ' : '') + 'كتلة السيو بتاعتك'; R.blocks.push(rel); }
      if (STATIC_SEO_PAGES.includes(rel)) { const before = res; res = sloganizeMeta(res, siteText.siteSlogan || ''); if (res !== before) how += (how ? ' + ' : '') + 'شعار الموقع في الوصف'; }
      if (opt.from && opt.to && /\.html$/.test(rel)) { const r2 = rewrite(res); if (r2 !== res) { res = r2; R.rewrites.push(rel); } }
      if (res !== theirs0) { writes.set(rel, buf(res)); transformed.set(rel, how); R.ops.push({ file: rel, note: how }); }
      if (!liveBuf && o.n) R.ops.push({ file: rel, note: 'ملف جديد في النسخة الجديدة — اتطبّق عليه نفس اسم/كلمات موقعك' });
    }
    for (const rel of STATIC_SEO_PAGES) { if (!exists(rel) || customTargets.has(rel) || !siteText.siteSlogan) continue; const c0 = txt(await cur(rel)), n0 = sloganizeMeta(c0, siteText.siteSlogan); if (n0 !== c0) { writes.set(rel, buf(n0)); R.ops.push({ file: rel, note: 'شعار الموقع في الوصف' }); } }
    if (!base && man.files.some((f) => f.cls === 'code-custom')) R.notes.push('⚠ ما فيش أصل قديم (--base): اسم/كلمات الموقع وكتلة السيو والشعار اتطبّقوا، لكن أي عبارات مخصصة أو تعديلات يدوية كتبتها جوه ملفات الكود (' + man.files.filter((f) => f.cls === 'code-custom').length + ' ملف) مش بتتنقل تلقائيًا — نسخها الكاملة في live-code/ داخل الحزمة، وللنقل التلقائي استخدم أداة سطر الأوامر مع --base <مجلد النسخة القديمة الأصلية>.');
    let tag = null; if (opt.version !== false) { tag = Date.now().toString(36); const sv = exists('site-version.js') ? txt(await cur('site-version.js')) : ''; writes.set('site-version.js', buf(/HAKIM_V\s*=\s*"[^"]*"/.test(sv) ? sv.replace(/(HAKIM_V\s*=\s*)"[^"]*"/, '$1"' + tag + '"') : '/* يتولّد تلقائيًا من الأدمن مع كل حفظ */\nwindow.HAKIM_V = "' + tag + '";\n')); }
    const check = { total: 0, same: 0, transformed: 0, lost: [] };
    for (const e of man.files) {
      if (!['data', 'generated', 'media'].includes(e.cls)) continue; check.total++;
      const o = writes.get(e.path); if (!o) { check.lost.push(e.path); continue; }
      if ((await io.sha(o)) === e.sha256) check.same++; else if (transformed.has(e.path)) check.transformed++; else check.lost.push(e.path + ' (بصمة مختلفة بدون سبب!)');
    }
    return { R, check, writes, transformed, tag, man, ops };
  }
  function renderReport(r) {
    const man = r.man, L = [], add = (...a) => L.push(...a);
    add('# تقرير نقل الذاكرة', '', '- التاريخ: ' + new Date().toISOString(), '- حزمة من: ' + man.createdAt + ' — موقع: ' + (man.site.name || '?') + ' ' + (man.site.url || ''), '- الأصل القديم (--base) وقت التصدير: ' + (man.hadBase ? 'اتسجّل' : 'غير متاح'), '');
    const done = r.check.same + r.check.transformed;
    add(`## ${r.check.lost.length ? '❌' : '✅'} الحفظ: ${done} من ${r.check.total} ملف بيانات (${r.check.total ? Math.round((done / r.check.total) * 100) : 100}%)`, `- ${r.check.same} ملف بنفس البصمة تمامًا`, `- ${r.check.transformed} ملف اتحدّث بسبب مذكور (مفاتيح جديدة / استبدال رابط)`);
    if (r.check.lost.length) add('', '### ❌ مفقود', ...r.check.lost.map((x) => '- ' + x));
    if (r.R.merged.length) add('', '## 🔀 دمج', ...r.R.merged.map((m) => `- ${m.file}: ${m.note}`));
    if (r.R.ops.length) add('', '## 🛠 إعادة تطبيق تعديلات الأدمن على الكود الجديد', ...r.R.ops.map((m) => `- ${m.file}: ${m.note}`));
    if (r.R.conflicts.length) add('', '## ⚠ تعارضات (اتاخد الكود الجديد وما اتكتبش علامات في الملف)', ...r.R.conflicts.map((c) => `- ${c.file} ${c.at || ''}\n    - عندك: ${String(c.ours || '').replace(/\n/g, ' ⏎ ').slice(0, 160)}\n    - الجديد: ${String(c.theirs || '').replace(/\n/g, ' ⏎ ').slice(0, 160)}`));
    if (r.R.assets.length) add('', '## 🖼 أيقونات/شعار معدّلة (اتحفظت نسختك)', ...r.R.assets.map((x) => '- ' + x));
    if (r.R.unclassified.length) add('', '## ❓ ملفات .js غير معروفة (محفوظة في الحزمة ولم تُنقل — غالبًا كود قديم؛ لو هي بتاعتك فعّل «نقل غير المعروف»)', ...r.R.unclassified.map((x) => '- ' + x));
    if (r.R.missing.length) add('', '## ❌ ناقصة في الحزمة', ...r.R.missing.map((x) => '- ' + x));
    if (r.R.notes.length) add('', '## ملاحظات', ...r.R.notes.map((x) => '- ' + x));
    add('', '## بعد النقل', '1. في الأدمن: **🔄 تحديث شامل** (بيعيد توليد صفحات الكورسات والأقسام والسيو بقالب النسخة الجديدة ويكسر كاش الزوار).', '2. **📥 استرجاع بيانات المتصفح** (تنظيم الكورسات والمسودات + باقات الاشتراك).');
    return L.join('\n') + '\n';
  }
  async function readZipAsync(u8, inflateRawAsync) { /* زي readZip لكن يدعم الضغط (deflate) عن طريق دالة async */
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('مش ملف ZIP صالح'); const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = [];
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('ZIP تالف'); const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl; if (name.endsWith('/')) continue;
      const lnl = dv.getUint16(lo + 26, true), lxl = dv.getUint16(lo + 28, true), ds = lo + 30 + lnl + lxl; let data = u8.subarray(ds, ds + csize);
      if (method === 8) { if (!inflateRawAsync) throw new Error('الملف مضغوط — متصفحك لا يدعم فك الضغط'); data = new Uint8Array(await inflateRawAsync(data)); } else if (method !== 0) throw new Error('طريقة ضغط غير مدعومة');
      out.push({ path: name, data });
    }
    return out;
  }
  return { planApply, renderReport, parseList, readZipAsync, PURE_CODE_DEFAULT, TOOL_VERSION, SITE_NAME_DEFAULT, SW_DEFAULT_WORDS, DATA_KNOWN, GENERATED_FILES, CODE_CUSTOM_DEFAULT, STATIC_SEO_PAGES, CODE_FOLDERS, SEO_BLOCK_RE, BINARY_EXT, applyOps, opsFromSettings, parseAssign, mergeDefaults, serializeAssign, diff3, sloganizeMeta, withSlogan, classify, makeZip, readZip, crc32 };
});
