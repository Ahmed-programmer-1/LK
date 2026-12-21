/* وحدة أدمن (الموقع الحالي): 🚀 الموقع الجديد — بضغطة واحدة تبني الموقع المستقبلي كله من بيانات الموقع دلوقتي (مرتبط أوتوماتيكيًا):
   بيانات كل الكورسات ← حزم التصدير (buildBundle) ← المحوّل (HakimConvert) ← مولّد الصفحات (HakimPages) ← ملف ZIP جاهز للرفع.
   المؤرشف بيدخل الموقع الجديد في «📦 المؤرشف». بيحتاج convert-core.js و pages-core.js (جنب الأدمن). */
(function () {
  var tabs = document.querySelector('.admin-tabs'), first = document.querySelector('.admin-panel'); if (!tabs || !first) return;
  var E = function (s) { return escapeHtml(String(s == null ? '' : s)); }, $q = function (id) { return document.getElementById(id); };
  var tab = document.createElement('div'); tab.className = 'admin-tab'; tab.setAttribute('data-tab', 'future'); tab.textContent = '🚀 الموقع الجديد'; tabs.appendChild(tab);
  var panel = document.createElement('div'); panel.className = 'admin-panel'; panel.setAttribute('data-tab', 'future');
  var saved = {}; try { saved = JSON.parse(localStorage.getItem('hakim_future_cfg') || '{}'); } catch (e) {}
  panel.innerHTML = '<div class="admin-card"><h2>🚀 الموقع الجديد</h2><p class="hint">بيبني الموقع المستقبلي كله من بيانات الموقع الحالي (كورسات، مواسم، حلقات، سيرفرات مشاهدة وتحميل) بتصميم وسيو مختلفين وصفحات مترابطة (كروت المواسم، كرت لكل حلقة، صفحة مشاهدة وتحميل لكل حلقة، تصنيفات...) + sitemap مقسّم، ويحمّله ZIP جاهز للرفع على موقعك الجديد. مفيش حاجة بتتغيّر في الموقع الحالي.</p>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap"><div class="field" style="flex:2;min-width:240px"><label>رابط الموقع الجديد</label><input id="fu_base" dir="ltr" placeholder="https://newsite.com/" value="' + E(saved.base || '') + '"></div><div class="field" style="flex:1;min-width:160px"><label>اسم الموقع الجديد</label><input id="fu_brand" value="' + E(saved.brand || '') + '"></div><div class="field" style="flex:1;min-width:160px"><label>الشعار</label><input id="fu_slogan" value="' + E(saved.slogan || '') + '"></div></div>' +
    '<label style="display:block;margin:8px 0"><input type="checkbox" id="fu_arch"' + (saved.arch === false ? '' : ' checked') + '> ضمّ الكورسات المؤرشفة (بتظهر في «📦 المؤرشف»)</label><label style="display:block;margin:8px 0"><input type="checkbox" id="fu_draft"' + (saved.draft ? ' checked' : '') + '> ضمّ المسودات (غير المنشورة)</label>' +
    '<button type="button" class="btn-primary" id="fu_go">🚀 ابنِ الموقع الجديد (ZIP)</button><div id="fu_out" class="hint" style="margin-top:12px"></div></div>';
  first.parentNode.appendChild(panel);
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src + '?v=' + (window.HAKIM_V || 1); s.onload = res; s.onerror = function () { rej(new Error('تعذّر تحميل ' + src)); }; document.head.appendChild(s); }); }
  async function build() {
    var base = $q('fu_base').value.trim(), brand = $q('fu_brand').value.trim() || 'موقع جديد', slogan = $q('fu_slogan').value.trim(), inclArch = $q('fu_arch').checked, inclDraft = $q('fu_draft').checked, out = $q('fu_out');
    if (!/^https?:\/\//.test(base)) { toast('اكتب رابط الموقع الجديد (https://...)', 'error'); return; }
    try { localStorage.setItem('hakim_future_cfg', JSON.stringify({ base: base, brand: brand, slogan: slogan, arch: inclArch, draft: inclDraft })); } catch (e) {}
    setOverlay(true, 'جارٍ تجهيز أدوات التحويل...');
    try {
      if (typeof HakimConvert === 'undefined') await loadScript('convert-core.js'); if (typeof HakimPages === 'undefined') await loadScript('pages-core.js');
      if (typeof JSZip === 'undefined') throw new Error('مكتبة الضغط (JSZip) مش متحمّلة — تأكد من النت');
      var roots = {}, bad = [];
      state.courseIds.forEach(function (id) { var c = state.courseCache[id], d = c && c.dataObj; if (!d) return; var r = (typeof seriesParts === 'function' ? seriesParts(id).root : id); (roots[r] = roots[r] || []).push(id); });
      var works = [], skipped = 0, rootIds = Object.keys(roots);
      rootIds.forEach(function (root, i) {
        setOverlay(true, 'تحويل ' + (i + 1) + '/' + rootIds.length + ': ' + root);
        try {
          var bundle = buildBundle(root, null); if (!bundle || !bundle.seasons || !bundle.seasons.length) { skipped++; return; }
          var allArch = bundle.seasons.every(function (s) { return s.archived; });
          if (allArch) { if (!inclArch) { skipped++; return; } bundle.seasons.forEach(function (s) { s.archived = false; s.published = true; }); }
          var r = HakimConvert.convertBundle(bundle, { preset: 'A', urlWord: 'work', brand: { name: brand, slogan: slogan }, includeUnpublished: inclDraft || allArch, salt: '' });
          r.course.archived = allArch; r.course.__text = r.file.text; works.push(r.course);
        } catch (e) { bad.push(root + ': ' + e.message); }
      });
      if (!works.length) throw new Error('مفيش أعمال تتحوّل' + (bad.length ? ' — ' + bad[0] : ''));
      setOverlay(true, 'توليد الصفحات...');
      var res = HakimPages.generate(works, { base: base }), zip = new JSZip();
      res.files.forEach(function (f) { zip.file(f.path, f.content); });
      var blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'new-site-' + new Date().toISOString().slice(0, 10) + '.zip'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      out.innerHTML = '✅ ' + res.stats.works + ' عمل → <b>' + res.stats.pages + '</b> صفحة + ' + res.stats.sitemaps + ' ملف sitemap' + (skipped ? ' — اتخطّى ' + skipped : '') + (bad.length ? '<br>⚠️ أخطاء: ' + bad.map(E).join(' | ') : '') + '<br>ارفع محتوى الـZIP على موقعك الجديد (فوق ملفات القشرة: index/auth/profile/plans/admin).';
      toast('تم بناء الموقع الجديد ✅', 'success');
    } catch (e) { toast(e.message, 'error'); out.textContent = e.message; } finally { setOverlay(false); }
  }
  $q('fu_go').addEventListener('click', build);
  tab.addEventListener('click', function () { if (typeof window.switchAdminTab === 'function') window.switchAdminTab('future'); });
})();
