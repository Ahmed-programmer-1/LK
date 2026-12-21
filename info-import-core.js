/* info-import-core.js — منطق «رفع ملف معلومات» (ملف JSON الناتج من multiup.py: format = multiup-export).
   دوال نقية (بدون DOM) علشان تتختبر بدقة: قراءة وفحص الملف، اقتراح ربط السيرفرات، وحساب «خطة الاستيراد» قبل أي تعديل فعلي.
   مبدأ الدقة: ما بنكتب حاجة إلا بعد معاينة، الرابط لازم http(s)، الرقم لازم عدد صحيح، والموجود ما بيتبدّلش إلا بموافقة صريحة. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.HakimInfoImport = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const FORMAT = 'multiup-export', MAX_BYTES = 12e6;
  const KNOWN_TYPES = ['embed', 'download', 'm3u8', 'mp4', 'thumb'];
  const norm = (s) => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '');
  const isHttp = (u) => typeof u === 'string' && /^https?:\/\/[^\s<>"'`]+$/i.test(u.trim());
  const clean = (u) => (typeof u === 'string' ? u.trim() : '');

  /* ---------- 1) قراءة وفحص الملف ---------- */
  function parseFile(text) {
    const out = { ok: false, error: '', warnings: [], data: null };
    if (typeof text !== 'string' || !text.trim()) { out.error = 'الملف فاضي.'; return out; }
    if (text.length > MAX_BYTES) { out.error = 'الملف كبير جدًا (أكتر من 12 ميجا).'; return out; }
    let j; try { j = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { out.error = 'الملف مش JSON صالح: ' + String(e.message).slice(0, 90); return out; }
    if (!j || typeof j !== 'object' || Array.isArray(j)) { out.error = 'شكل الملف غير مفهوم (لازم كائن JSON).'; return out; }
    if (j.format !== FORMAT) { out.error = 'ده مش ملف تصدير multiup (الحقل format لازم يكون "' + FORMAT + '"' + (j.format ? '، لكنه "' + String(j.format).slice(0, 30) + '"' : '') + ').'; return out; }
    if (typeof j.version === 'number' && j.version > 1) out.warnings.push('إصدار الملف (' + j.version + ') أحدث من اللي بنفهمه (1) — راجع المعاينة بدقة.');
    if (!Array.isArray(j.folders)) { out.error = 'الملف ما فيهوش folders.'; return out; }
    const servers = [], byId = {};
    const checks = [];
    (Array.isArray(j.servers) ? j.servers : []).forEach((s) => { if (!s || typeof s.id !== 'string' || !s.id.trim() || byId[s.id]) return; byId[s.id] = { id: s.id, name: String(s.name || s.id).slice(0, 60), order: Number.isFinite(+s.server) ? +s.server : servers.length + 1 }; servers.push(byId[s.id]);
      /* نتيجة فحص الأداة لأول رابط في المنصة (اختياري — من الإصدار الجديد للأداة) */
      if (s.check && typeof s.check === 'object') ['embed', 'download'].forEach((t) => { const c = s.check[t]; if (c && typeof c === 'object') checks.push({ id: s.id, name: byId[s.id].name, type: t, ok: c.ok === true, note: String(c.note || '').slice(0, 160) }); }); });
    const folders = [], typeCount = {}, skipped = [];
    j.folders.forEach((f, fi) => {
      if (!f || !Array.isArray(f.episodes)) return;
      const path = (Array.isArray(f.path) ? f.path : []).map((x) => String(x == null ? '' : x)), eps = new Map(), fskipped = [];
      f.episodes.forEach((e) => {
        if (!e || typeof e !== 'object') return;
        const raw = e.episode, n = typeof raw === 'number' ? raw : (typeof raw === 'string' && /^\s*\d+(\.\d+)?\s*$/.test(raw) ? parseFloat(raw) : NaN);
        if (!Number.isFinite(n) || n < 0) { fskipped.push({ reason: 'bad_number', episode: raw }); return; }
        if (!Number.isInteger(n)) { fskipped.push({ reason: 'fractional', episode: n }); return; }
        const rec = eps.get(n) || { n, byServer: {} }; if (!eps.has(n)) eps.set(n, rec); else fskipped.push({ reason: 'duplicate_merged', episode: n });
        (Array.isArray(e.servers) ? e.servers : []).forEach((s) => {
          if (!s || typeof s.id !== 'string' || !s.id.trim()) return;
          if (!byId[s.id]) { byId[s.id] = { id: s.id, name: s.id, order: 100 + servers.length }; servers.push(byId[s.id]); }
          if (rec.byServer[s.id]) return;   /* أول واحد يكسب */
          const links = {}, L = s.links && typeof s.links === 'object' ? s.links : {};
          Object.keys(L).forEach((t) => { const v = L[t]; if (v == null || v === '') return; typeCount[t] = (typeCount[t] || 0) + 1; if (t === 'embed' || t === 'download') { if (isHttp(v)) links[t] = clean(v); else if (t === 'embed' && typeof v === 'string' && /^<iframe/i.test(v.trim())) links[t] = clean(v); else fskipped.push({ reason: 'bad_link', episode: n, server: s.id, type: t }); } });
          rec.byServer[s.id] = links;
        });
      });
      folders.push({ index: fi, path, label: path.join(' / ') || '(الجذر)', episodes: [...eps.values()].sort((a, b) => a.n - b.n), skipped: fskipped });
      fskipped.forEach((x) => skipped.push(Object.assign({ folder: fi }, x)));
    });
    if (!folders.length) { out.error = 'الملف ما فيهوش أي مجلد فيه حلقات.'; return out; }
    servers.sort((a, b) => a.order - b.order);
    const ignored = Object.keys(typeCount).filter((t) => t !== 'embed' && t !== 'download').map((t) => ({ type: t, count: typeCount[t] }));
    const w = Array.isArray(j.warnings) ? j.warnings : [], wc = (t) => w.filter((x) => x && x.type === t).length;
    /* عدد الروابط الصالحة فعلًا (تضمين + تحميل) — صفر = الملف مفيهوش حاجة تتستورد */
    let linkTotal = 0; folders.forEach((f) => f.episodes.forEach((e) => Object.keys(e.byServer).forEach((sid) => { const l = e.byServer[sid]; if (l.embed) linkTotal++; if (l.download) linkTotal++; })));
    out.ok = true; out.data = { created: j.created || '', servers, folders, ignored, skipped, linkTotal, checks, fileWarnings: { total: w.length, incomplete: wc('incomplete_scan'), missingLink: wc('missing_link'), missingServer: wc('missing_server'), missingFolder: wc('missing_folder'), unnumbered: wc('unnumbered'), duplicate: wc('duplicate'), linkCheckFailed: wc('link_check_failed') } };
    return out;
  }

  /* ---------- 2) أنواع الروابط المتوفرة لكل سيرفر في مجلد ---------- */
  function counts(folder) { const c = {}; folder.episodes.forEach((e) => Object.keys(e.byServer).forEach((sid) => { const l = e.byServer[sid]; ['embed', 'download'].forEach((t) => { if (l[t]) { c[sid] = c[sid] || { embed: 0, download: 0 }; c[sid][t]++; } }); })); return c; }

  /* ---------- 3) اقتراح ربط السيرفرات ---------- */
  /* vsrv/dsrv: سيرفرات الكورس الحالية [{id,name}] (فيها 'main' للمشاهدة غالبًا). بيرجّع { embed:{jsonId→target}, download:{jsonId→target} }
     target = id موجود | '__new__' | '__skip__'. القاعدة: تطابق بالاسم أولًا، والسيرفر الأساسي (main) ياخد أول سيرفر ليه روابط تضمين لو مفيش تطابق بالاسم. */
  function suggestMapping(data, folder, vsrv, dsrv) {
    const c = counts(folder), map = { embed: {}, download: {} };
    const sv = (vsrv || []).filter((s) => !s.archived), sd = (dsrv || []).filter((s) => !s.archived);
    const take = (list, used, s) => { const nn = norm(s.name), ni = norm(s.id); const hit = list.find((x) => !used.has(x.id) && (norm(x.name) === nn || norm(x.name) === ni || norm(x.id) === ni)); if (hit) used.add(hit.id); return hit ? hit.id : null; };
    const embedServers = data.servers.filter((s) => c[s.id] && c[s.id].embed), usedV = new Set(), usedD = new Set();
    embedServers.forEach((s) => { const h = take(sv, usedV, s); if (h) map.embed[s.id] = h; });
    const hasMain = (vsrv || []).some((s) => s.id === 'main' && !s.archived) || !(vsrv || []).length;
    if (hasMain && !usedV.has('main')) { const first = embedServers.find((s) => !map.embed[s.id]); if (first) { map.embed[first.id] = 'main'; usedV.add('main'); } }
    data.servers.forEach((s) => { if (map.embed[s.id]) return; map.embed[s.id] = c[s.id] && c[s.id].embed ? '__new__' : '__skip__'; });
    data.servers.filter((s) => c[s.id] && c[s.id].download).forEach((s) => { const h = take(sd, usedD, s); if (h) map.download[s.id] = h; });
    data.servers.forEach((s) => { if (!map.download[s.id]) map.download[s.id] = c[s.id] && c[s.id].download ? '__new__' : '__skip__'; });
    return map;
  }

  /* ---------- 4) خطة الاستيراد (ما بتلمسش حاجة) ----------
     rows: [{ num, link (main), sources:{sid→url}, downloads:{sid→url} }] بنفس ترتيب الحلقات الحالية. */
  function planImport(data, folderIdx, rows, mapping, opts) {
    opts = opts || {}; const folder = data.folders.find((f) => f.index === folderIdx); const P = { errors: [], warnings: [], ops: [], newServers: { video: [], dl: [] }, stats: { matched: 0, created: 0, notFound: 0, duplicateRows: 0, missingInFile: 0 }, targets: {}, skipped: folder ? folder.skipped.slice() : [], folder };
    if (!folder) { P.errors.push('اختر مجلد من الملف.'); return P; }
    const map = mapping || { embed: {}, download: {} };
    /* لا يجوز سيرفرين من الملف يتربطوا بنفس السيرفر الموجود */
    ['embed', 'download'].forEach((t) => { const seen = {}; Object.keys(map[t] || {}).forEach((sid) => { const tg = map[t][sid]; if (!tg || tg === '__new__' || tg === '__skip__') return; if (seen[tg]) P.errors.push('سيرفرين من الملف (' + seen[tg] + ' و ' + sid + ') مربوطين بنفس السيرفر (' + tg + ') في ' + (t === 'embed' ? 'المشاهدة' : 'التحميل') + '.'); else seen[tg] = sid; }); });
    const nameOf = {}; data.servers.forEach((s) => { nameOf[s.id] = s.name; });
    const tkey = (t, tg) => t + ':' + tg, T = (k, label) => (P.targets[k] = P.targets[k] || { label, filled: 0, replaced: 0, same: 0, kept: 0, missing: 0 });
    /* قائمة الأهداف الفعالة */
    const active = []; ['embed', 'download'].forEach((t) => Object.keys(map[t] || {}).forEach((sid) => { const tg = map[t][sid]; if (!tg || tg === '__skip__') return; const key = tg === '__new__' ? 'new:' + t + ':' + sid : tg; active.push({ t, sid, tg, key }); if (tg === '__new__') P.newServers[t === 'embed' ? 'video' : 'dl'].push({ ref: 'new:' + t + ':' + sid, name: nameOf[sid] || sid, jsonId: sid }); }));
    const byNum = new Map(); rows.forEach((r, i) => { if (!byNum.has(r.num)) byNum.set(r.num, i); else P.stats.duplicateRows++; });
    const inFile = new Set(folder.episodes.map((e) => e.n)); rows.forEach((r) => { if (!inFile.has(r.num)) P.stats.missingInFile++; });
    folder.episodes.forEach((ep) => {
      const ri = byNum.get(ep.n), exists = ri !== undefined, row = exists ? rows[ri] : null;
      if (!exists && !opts.createEpisodes) { P.stats.notFound++; return; }
      const op = { type: exists ? 'update' : 'create', n: ep.n, rowIndex: exists ? ri : -1, main: null, sources: {}, downloads: {}, insertBefore: -1 };
      if (!exists) { const after = rows.findIndex((r) => r.num > ep.n); op.insertBefore = after; }
      let any = false;
      active.forEach((a) => {
        const l = (ep.byServer[a.sid] || {})[a.t], tgt = tkey(a.t, a.tg === '__new__' ? 'new:' + a.t + ':' + a.sid : a.tg), st = T(tgt, a.t === 'embed' ? ('مشاهدة ← ' + (a.tg === '__new__' ? 'جديد: ' + (nameOf[a.sid] || a.sid) : (a.tg === 'main' ? 'الأساسي' : a.tg))) : ('تحميل ← ' + (a.tg === '__new__' ? 'جديد: ' + (nameOf[a.sid] || a.sid) : a.tg)));
        if (!l) { st.missing++; return; }
        let cur = '';
        if (row) cur = a.t === 'embed' ? (a.tg === 'main' ? (row.link || '') : ((row.sources || {})[a.tg] || '')) : ((row.downloads || {})[a.tg] || '');
        if (a.tg === '__new__') cur = '';
        let val = l, write = true;
        if (cur && cur === val) { st.same++; write = false; }
        else if (cur && !opts.overwrite) { st.kept++; write = false; }
        else if (cur) st.replaced++; else st.filled++;
        if (!write) return;
        any = true;
        if (a.t === 'embed') { if (a.tg === 'main') op.main = val; else op.sources[a.tg === '__new__' ? 'new:' + a.t + ':' + a.sid : a.tg] = val; }
        else op.downloads[a.tg === '__new__' ? 'new:' + a.t + ':' + a.sid : a.tg] = val;
      });
      if (exists) { P.stats.matched++; if (any) P.ops.push(op); }
      else { P.stats.created++; P.ops.push(op); }   /* حلقة جديدة بتتعمل حتى لو بدون روابط؟ لأ: لو مفيش أي رابط ما نعملهاش */
      if (!exists && !any) { P.ops.pop(); P.stats.created--; P.stats.notFound++; }
    });
    /* السيرفرات الجديدة اللي ما اتكتبش فيها ولا رابط: ما نعملهاش */
    ['video', 'dl'].forEach((k) => { P.newServers[k] = P.newServers[k].filter((s) => P.ops.some((o) => (k === 'video' ? o.sources : o.downloads)[s.ref])); });
    return P;
  }

  return { FORMAT, KNOWN_TYPES, norm, isHttp, parseFile, counts, suggestMapping, planImport };
});
