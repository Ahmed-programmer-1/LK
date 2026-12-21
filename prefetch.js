/* ⚡ تجهيز بالخلفية: الصفحة اللي الزائر على وشك يفتحها، والحلقة السابقة/التالية وسيرفر الفيديو بتاعها */
(function () {
  'use strict';
  if (window.__hkPre || !('serviceWorker' in navigator) || window.__HAKIM_PREVIEW || /\/admin(\.html)?$/.test(location.pathname)) return;
  window.__hkPre = true;
  var c = navigator.connection || {}; if (c.saveData || /2g/.test(c.effectiveType || '')) return;   /* باقة محدودة: ولا حاجة */
  var done = {}, hosts = {}, count = 0, timer = null;
  function page(href) {
    var u; try { u = new URL(href, document.baseURI); } catch (e) { return; }
    u.hash = ''; u.search = '';
    if (u.origin !== location.origin || !/(\.html|\/)$/.test(u.pathname) || /admin/.test(u.pathname) || done[u.href] || count >= 40) return;
    var sw = navigator.serviceWorker.controller; if (!sw) return;
    done[u.href] = 1; count++; sw.postMessage({ t: 'hk-pre', urls: [u.href] });
  }
  function link(e) { var a = e.target.closest && e.target.closest('a[href]'); return a && a.target !== '_blank' && !a.hasAttribute('download') ? a.href : null; }
  document.addEventListener('pointerover', function (e) { var h = link(e); clearTimeout(timer); if (h) timer = setTimeout(function () { page(h); }, 60); }, { passive: true, capture: true });
  document.addEventListener('pointerdown', function (e) { var h = link(e); if (h) page(h); }, { passive: true, capture: true });
  function connect(origin) {
    if (hosts[origin] || origin === location.origin || Object.keys(hosts).length >= 8) return; hosts[origin] = 1;
    var l = document.createElement('link'); l.rel = 'preconnect'; l.href = origin; document.head.appendChild(l);
  }
  /* سيرفرات الفيديو للحلقة: بنفتح الاتصال بس (من غير تحميل المشغّل عشان ما تتحسبش مشاهدة ولا يشتغل إعلان) */
  function video(v) {
    var n = 0;
    (function walk(x, depth) {
      if (n >= 3 || depth > 3 || !x) return;
      if (typeof x === 'string') { var m = /^(?:<iframe[^>]+src=["'])?(https?:\/\/[^\/"'\s]+)([^"'\s]*)/i.exec(x.trim()); if (m && !/\.(jpe?g|png|webp|gif|svg|vtt|srt)([?#]|$)/i.test(m[2])) { connect(m[1]); n++; } return; }
      if (typeof x === 'object') for (var k in x) if (!/img|thumb|poster|cover|down|dl/i.test(k)) walk(x[k], depth + 1);
    })(v, 0);
  }
  /* course.js بينادينا بالحلقة المختارة/الشغّالة */
  window.hkPrepare = function (videos, i, pathOf) {
    var run = function () {
      [i, i + 1, i - 1].forEach(function (k) { var v = videos && videos[k]; if (!v) return; video(v); if (k !== i && pathOf) page(pathOf(k)); });
    };
    (window.requestIdleCallback || function (f) { setTimeout(f, 300); })(run);
  };
  if (window.__hkPrePending) window.hkPrepare.apply(null, window.__hkPrePending);
})();
