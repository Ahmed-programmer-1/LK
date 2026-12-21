/* وحدة أدمن: 🩺 تطوير مركز صحة الموقع (إضافة فوق البوتات الموجودة — ما بتعدّل منطقها)
   1) سجل حالة عبر الزمن: «المشكلة دي من 3 أيام» + عدد مرات الفشل المتتالية (بيتحفظ على جهازك)
   2) تفادي الإنذارات الكاذبة: رابط/سيرفر ما يتعلّمش «ميت» إلا بعد فشل متكرر (الافتراضي مرتين، يتغيّر من شريط المركز)
   3) ترتيب بالأولوية: الخطورة ثم عدد مشاهدات الكورس (من page_views)
   4) 🧩 بوت الهيكل: فجوات ترقيم الحلقات، سيرفر ناقص في حلقات، رقم النسخة على الموقع، حجم الـSitemap، مجلدات يتيمة
   5) أزرار «اقتراح + تطبيق بموافقتك»: إعادة توليد صفحة كورس / Sitemap، ونسخ رابط السيرفر البديل وفتح الحلقة
   قواعد: مفيش تعديل تلقائي — كل تطبيق بيسأل «تأكيد» ويمرّ على نفس دوال الأدمن (ghPutFile). */
(function () {
  if (typeof HC === 'undefined' || typeof hcVisibleIssues !== 'function' || typeof renderHealthCenter !== 'function') return;
  var E = function (s) { return escapeHtml(String(s == null ? '' : s)); };
  var HKEY = 'hakim_hc_hist_v1', MKEY = 'hakim_hc_min', DEBOUNCE = /^(link|srv)\|/;
  var hist = {}; try { hist = JSON.parse(localStorage.getItem(HKEY) || '{}') || {}; } catch (e) { hist = {}; }
  var minStreak = parseInt(localStorage.getItem(MKEY), 10); if (!(minStreak >= 1 && minStreak <= 10)) minStreak = 2;
  var VIEWS = {}, viewsAt = 0, hiddenWatching = 0;
  function saveHist() { try { var k = Object.keys(hist); if (k.length > 800) k.sort(function (a, b) { return (hist[a].l || 0) - (hist[b].l || 0); }).slice(0, k.length - 800).forEach(function (x) { delete hist[x]; }); localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) {} }

  /* ---------- 1) تتبّع الحالة عبر الزمن ---------- */
  function probeStamp(key) { var m = /^(link|srv)\|(.+)$/.exec(key); if (!m) return null; var r = (m[1] === 'link' ? HC.link : HC.srv)[m[2]]; return r && r.at || null; }
  function hasFreshProbe(key) { var m = /^(link|srv)\|(.+)$/.exec(key); return !!(m && (m[1] === 'link' ? HC.link : HC.srv)[m[2]]); }
  var lastCycle = -1;
  function track() {
    if (HC.cycles === lastCycle) return; lastCycle = HC.cycles;
    var now = Date.now(), seen = {};
    Object.keys(HC.by).forEach(function (b) { (HC.by[b] || []).forEach(function (i) {
      seen[i.key] = 1; var h = hist[i.key]; if (!h) h = hist[i.key] = { f: now, l: now, s: 0, st: 0 };
      var st = probeStamp(i.key);
      if (st == null) h.s++; else if (st > h.st) { h.s++; h.st = st; }
      h.l = now;
    }); });
    Object.keys(hist).forEach(function (k) {
      if (seen[k]) return;
      if (DEBOUNCE.test(k)) { if (hasFreshProbe(k) || now - (hist[k].l || 0) > 7 * 86400e3) delete hist[k]; }   /* رابط: يتشال بس لو اتفحص تاني وطلع سليم (بعد إعادة تحميل اللوحة نكمل العدّ) */
      else delete hist[k];
    });
    saveHist();
  }
  function ago(ts) {
    if (!ts) return ''; var s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 3600) return 'من ' + Math.max(1, Math.round(s / 60)) + ' دقيقة'; if (s < 86400) return 'من ' + Math.round(s / 3600) + ' ساعة'; return 'من ' + Math.round(s / 86400) + ' يوم';
  }

  /* ---------- 3) المشاهدات للأولوية ---------- */
  async function loadViews() {
    if (Date.now() - viewsAt < 600000) return; viewsAt = Date.now();
    try {
      var rows = await sbAdminGet('page_views?select=course_id&page=eq.episode&order=created_at.desc&limit=5000'), v = {};
      rows.forEach(function (r) { if (r.course_id) v[r.course_id] = (v[r.course_id] || 0) + 1; });
      VIEWS = v; renderHealthCenter();
    } catch (e) { viewsAt = Date.now() - 540000; }   /* مفيش Supabase/صلاحية: نحاول تاني بعد دقيقة، والترتيب يفضل بالخطورة */
  }

  /* ---------- 2+3) فلترة وترتيب المشاكل ---------- */
  var origVisible = window.hcVisibleIssues;
  window.hcVisibleIssues = function () {
    var list = origVisible.apply(this, arguments), out = [], hid = 0;
    list.forEach(function (i) {
      var h = hist[i.key]; i.first = h ? h.f : null; i.streak = h ? h.s : null; i.views = (i.course && VIEWS[i.course]) || 0;
      if (DEBOUNCE.test(i.key) && !i.acked && (i.streak == null ? 1 : i.streak) < minStreak) { hid++; return; }
      out.push(i);
    });
    hiddenWatching = hid;
    var ord = { error: 0, warn: 1, info: 2 };
    return out.sort(function (a, b) { return ord[a.sev] - ord[b.sev] || (b.views || 0) - (a.views || 0) || (b.last || 0) - (a.last || 0); });
  };

  /* ---------- 4) بوت الهيكل ---------- */
  HC_BOTS.push({ id: 'struct', name: '🧩 بوت الهيكل', desc: 'فجوات ترقيم الحلقات، سيرفر ناقص في حلقات، رقم نسخة الموقع على السيرفر، حجم الـSitemap، ومجلدات يتيمة في مجلد الأعمال.' });
  async function botStruct() {
    var out = [], pubs = state.publishedIds || [];
    pubs.forEach(function (id) {
      var d = state.courseCache[id] && state.courseCache[id].dataObj; if (!d) return;
      var vids = (d.videos || []).map(function (v, i) { return { v: v, i: i }; }).filter(function (x) { return !x.v.disabled; });
      var nums = vids.map(function (x) { return parseInt(x.v.num != null && x.v.num !== '' ? x.v.num : x.i + 1, 10); }).filter(function (n) { return !isNaN(n); }).sort(function (a, b) { return a - b; });
      var gaps = []; for (var k = 1; k < nums.length && gaps.length < 40; k++) for (var x = nums[k - 1] + 1; x < nums[k] && gaps.length < 40; x++) gaps.push(x);
      if (gaps.length) out.push({ key: 'gap|' + id + '|' + gaps.join(','), sev: 'warn', title: 'فجوة في ترقيم الحلقات — ' + courseNameOf(id), detail: 'ناقص: ' + gaps.slice(0, 12).join('، ') + (gaps.length > 12 ? ' وغيرها' : ''), course: id });
      var cnt = {}, total = vids.length; vids.forEach(function (x) { Object.keys(x.v.sources || {}).forEach(function (s) { if (x.v.sources[s]) cnt[s] = (cnt[s] || 0) + 1; }); });
      var main = Object.keys(cnt).filter(function (s) { return cnt[s] >= Math.max(2, Math.ceil(total * 0.6)); });
      if (main.length >= 1 && Object.keys(cnt).length >= 2) main.forEach(function (s) {
        var miss = vids.filter(function (x) { return !(x.v.sources || {})[s]; }).map(function (x) { return x.v.num != null && x.v.num !== '' ? x.v.num : x.i + 1; });
        if (miss.length && miss.length <= total * 0.4) out.push({ key: 'srvmiss|' + id + '|' + s + '|' + miss.join(','), sev: 'warn', title: 'سيرفر «' + s + '» ناقص في حلقات — ' + courseNameOf(id), detail: 'باقي حلقات الكورس عليها السيرفر ده، وناقص في: ' + miss.slice(0, 12).join('، ') + (miss.length > 12 ? ' وغيرها' : ''), course: id });
      });
    });
    try {   /* رقم النسخة على السيرفر مقابل آخر نسخة اتحفظت */
      var f = await ghGetFile('site-version.js'), rv = f && /HAKIM_V\s*=\s*"([^"]*)"/.exec(f.text), r = await fetch(getSiteBaseUrl() + 'site-version.js?hc=' + Date.now(), { cache: 'no-store' }), lv = r.ok && /HAKIM_V\s*=\s*"([^"]*)"/.exec(await r.text());
      if (rv && lv && rv[1] !== lv[1]) { var h = hist['ver|mismatch'], old = h && Date.now() - h.f > 15 * 60e3; out.push({ key: 'ver|mismatch', sev: old ? 'warn' : 'info', title: 'رقم نسخة الموقع على السيرفر مختلف عن آخر نسخة محفوظة', detail: 'المحفوظ ' + rv[1] + ' والظاهر للزوار ' + lv[1] + (old ? ' — بقاله أكتر من 15 دقيقة: النشر غالبًا واقف، راجع GitHub Pages/السيرفر.' : ' — غالبًا النشر لسه شغّال.') }); }
    } catch (e) {}
    var su = state._sitemapUrls; if (su && su.length > 40000) out.push({ key: 'sitemapsize', sev: 'warn', title: 'الـSitemap قرّب على الحد (' + su.length + ' من 45000)', detail: 'قلّل «حلقات الـSitemap» من إعدادات السيو أو قسّمه قبل ما يتجاوز الحد.' });
    try {   /* مجلدات يتيمة في مجلد الأعمال (GitHub فقط) */
      if (!isVps()) {
        var rc = getRepoConfig(), res = await fetch(GH_API + '/repos/' + rc.owner + '/' + rc.repo + '/contents/' + encodeURIComponent(urlWord()) + '?ref=' + encodeURIComponent(rc.branch), { headers: ghHeaders() });
        if (res.ok) {
          var list = await res.json(), roots = {}; (state.courseIds || []).forEach(function (id) { try { roots[seriesParts(id).root] = 1; } catch (e) { roots[id] = 1; } roots[id] = 1; });
          var orph = (Array.isArray(list) ? list : []).filter(function (x) { return x.type === 'dir' && !roots[x.name]; }).map(function (x) { return x.name; });
          if (orph.length) out.push({ key: 'orph|' + orph.join(','), sev: 'info', title: 'مجلدات في «' + urlWord() + '/» ملهاش كورس (' + orph.length + ')', detail: orph.slice(0, 10).join('، ') + ' — راجعها وامسحها من GitHub لو مش محتاجها (مفيش مسح تلقائي).' });
        }
      }
    } catch (e) {}
    return out;
  }
  HC_FN.struct = botStruct;

  /* ---------- 5) أزرار الإصلاح + شريط الإعدادات ---------- */
  async function fixPage(id) {
    var d = state.courseCache[id] && state.courseCache[id].dataObj; if (!d) return toast('بيانات الكورس مش متحمّلة.', 'error');
    if (!confirm('هعيد توليد صفحة الكورس «' + courseNameOf(id) + '» من بياناته الحالية (commit واحد). تكمّل؟')) return;
    setOverlay(true, 'جارٍ توليد الصفحة...');
    try { var html = await buildCourseHtmlPage(id, d, true), ex = await ghGetFile(coursePagePath(id)); await ghPutFile(coursePagePath(id), html, ex ? ex.sha : null, 'إصلاح صحة الموقع: إعادة توليد صفحة ' + id); setOverlay(false); toast('✅ اتولّدت الصفحة. هتظهر بعد النشر.', 'success'); setTimeout(hcRunAll, 600); }
    catch (e) { setOverlay(false); toast('فشل: ' + e.message, 'error'); }
  }
  async function fixSitemap() {
    if (!confirm('هعيد توليد sitemap.xml وrobots.txt من الكورسات المنشورة حاليًا. تكمّل؟')) return;
    setOverlay(true, 'جارٍ توليد الـSitemap...');
    try { await regenerateSitemap(); setOverlay(false); toast('✅ اتحدّث الـSitemap.', 'success'); setTimeout(hcRunAll, 600); } catch (e) { setOverlay(false); toast('فشل: ' + e.message, 'error'); }
  }
  function altOf(i) {
    var m = /^(?:link|srv)\|([^|]+)\|(\d+)$/.exec(i.key); if (!m) return null;
    var d = state.courseCache[m[1]] && state.courseCache[m[1]].dataObj, v = d && d.videos && d.videos[+m[2]]; if (!v) return null;
    var alts = Object.keys(v.sources || {}).filter(function (s) { var u = v.sources[s]; return u && /^https?:\/\//i.test(u) && u !== v.link; });
    return alts.length ? { id: m[1], ep: +m[2], server: alts[0], url: v.sources[alts[0]] } : null;
  }
  function decorate() {
    var host = document.getElementById('healthCenterHost'); if (!host) return;
    var bar = document.createElement('div'); bar.className = 'stats-row'; bar.style.cssText = 'margin:0 0 12px;flex-wrap:wrap;gap:10px;align-items:center;font-size:.8rem';
    bar.innerHTML = '<b>🧠 ذكاء المركز:</b><span>الرابط يتعلّم «ميت» بعد فشل متتالي:</span><select id="hcMinStreak" style="width:auto">' + [1, 2, 3, 5].map(function (n) { return '<option value="' + n + '"' + (n === minStreak ? ' selected' : '') + '>' + n + (n === 1 ? ' (فورًا)' : ' مرات') + '</option>'; }).join('') + '</select>' +
      '<span class="hint" style="margin:0">' + (hiddenWatching ? '👀 ' + hiddenWatching + ' رابط تحت المراقبة (لسه ما اتكرّرش فشله).' : 'الترتيب: الخطورة ← مشاهدات الكورس' + (Object.keys(VIEWS).length ? '' : ' (المشاهدات لسه ما اتحمّلتش/Supabase مش مربوط)')) + '</span>';
    var first = host.firstElementChild; host.insertBefore(bar, first);
    var sel = bar.querySelector('#hcMinStreak'); sel.addEventListener('change', function () { minStreak = +sel.value; try { localStorage.setItem(MKEY, String(minStreak)); } catch (e) {} updateHealthBadge(); renderHealthCenter(); });
    var issues = {}; hcVisibleIssues().forEach(function (i) { issues[i.key] = i; });
    Array.prototype.forEach.call(host.querySelectorAll('#hcIssues .small-list-item'), function (row) {
      var ack = row.querySelector('[data-hcack]'), i = ack && issues[ack.dataset.hcack]; if (!i) return;
      var meta = row.querySelector('.grow'), act = row.querySelector('.row-actions'); if (!meta || !act) return;
      var bits = []; if (i.first) bits.push('⏱ ' + ago(i.first)); if (i.streak > 1) bits.push('🔁 ' + i.streak + ' مرات متتالية'); if (i.views) bits.push('👁 ' + i.views + ' مشاهدة للكورس');
      if (bits.length) { var p = document.createElement('p'); p.style.cssText = 'font-size:.72rem;color:var(--text-muted);margin:2px 0 0'; p.textContent = bits.join(' • '); meta.appendChild(p); }
      var mk = function (label, fn, title) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn-secondary'; b.textContent = label; if (title) b.title = title; b.addEventListener('click', fn); act.insertBefore(b, act.firstChild); };
      if (/^page\|/.test(i.key) && i.course) mk('🧱 أعد توليد الصفحة', function () { fixPage(i.course); }, 'بيولّد صفحة الكورس من بياناته (بتأكيدك)');
      else if (/^sitemap\|/.test(i.key)) mk('🗺️ أعد توليد الـSitemap', fixSitemap, 'بيحدّث sitemap.xml وrobots.txt (بتأكيدك)');
      else { var a = altOf(i); if (a) mk('🔁 بديل: ' + a.server, function () { (navigator.clipboard ? navigator.clipboard.writeText(a.url) : Promise.reject()).then(function () { toast('اتنسخ رابط «' + a.server + '» — الصقه في خانة الرابط الأساسي للحلقة واحفظ.', 'success'); }, function () { toast('رابط البديل: ' + a.url, 'success'); }); openEpisodeInEditor(a.id, a.ep); }, 'بينسخ رابط السيرفر البديل المتاح لنفس الحلقة ويفتح الحلقة في المحرر (إنت اللي تحفظ)'); }
    });
  }
  var origRender = window.renderHealthCenter;
  window.renderHealthCenter = function () { try { track(); } catch (e) { console.warn('hc track', e); } origRender.apply(this, arguments); try { decorate(); } catch (e) { console.warn('hc decorate', e); } };
  var origBadge = window.updateHealthBadge;
  if (typeof origBadge === 'function') window.updateHealthBadge = function () { try { track(); } catch (e) {} return origBadge.apply(this, arguments); };
  loadViews(); setInterval(function () { if (!document.hidden) loadViews(); }, 300000);
})();
