/* حاجز مانع الإعلانات — وحدة مستقلة (مجلد adwall/). بتتحمّل تلقائيًا في كل صفحات الموقع الحالية والجديدة من urls.js،
   ومفيش أي صفحة محتاجة تعديل. بتتفعّل/تتقفل من الأدمن ← الإعدادات العامة (SITE_SETTINGS.adwall). */
(function () {
  'use strict';
  if (window.__hkAdwall) return; window.__hkAdwall = true;
  var FLAG = 'hk_adwall_t';
  var path = location.pathname;
  if (window.__HAKIM_PREVIEW || /(^|\/)(admin|maintenance|offline)(\.html)?$/.test(path)) return;
  if (/bot|crawl|spider|slurp|bing|facebookexternalhit|whatsapp|telegram|preview|lighthouse|headless|pagespeed/i.test(navigator.userAgent || '')) return;   /* محركات البحث والمعاينات ما تشوفش الحاجز */
  function sj(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ss(k, v) { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }
  try { var ctl = JSON.parse(localStorage.getItem('hakim_ctl') || 'null'); if (ctl && (ctl.ads_off || (ctl.noads && !(ctl.exp && Date.now() > ctl.exp)))) return; } catch (e) {}   /* حساب بدون إعلانات (VIP/تكريم): مفيش داعي يقفل المانع */
  function loadOnce(file, cb) { var s = document.createElement('script'); s.src = new URL(file + '?v=' + Math.floor(Date.now() / 30000), document.baseURI).href; s.onload = s.onerror = function () { cb(); }; document.head.appendChild(s); }
  function T(k, d) { var t = window.SITE_TEXT || {}; return t[k] || d; }
  function whenSettings(cb) { var n = 0, iv = setInterval(function () { if (window.SITE_SETTINGS || ++n > 25) { clearInterval(iv); if (window.SITE_SETTINGS) cb(); else loadOnce('site-settings.js', function () { if (window.SITE_SETTINGS) cb(); }); } }, 100); }

  /* ---------- كشف المانع: عنصر طُعم (مخفي = مانع) + طلب شبكة لسكربت إعلانات (فشل = مانع) مع طلب تحكّم للتأكد إن النت شغّال ---------- */
  function detect() {
    return new Promise(function (resolve) {
      var done = false, cosmetic = false, cosmeticDone = false, net = null, bait = document.createElement('div');
      bait.className = 'adsbox ad-banner ad-placement adsbygoogle pub_300x250 textads banner-ads';
      bait.setAttribute('style', 'position:absolute;left:-9999px;top:-9999px;width:300px;height:250px;pointer-events:none');
      bait.setAttribute('data-hk-bait', ''); bait.innerHTML = '&nbsp;'; document.body.appendChild(bait);
      function finish() { if (done || net === null || !cosmeticDone) return; done = true; if (bait.parentNode) bait.parentNode.removeChild(bait); resolve(cosmetic || net); }
      setTimeout(function () { var cs = getComputedStyle(bait); cosmetic = !bait.offsetHeight || cs.display === 'none' || cs.visibility === 'hidden'; cosmeticDone = true; finish(); if (net === null) setTimeout(function () { if (net === null) { net = false; finish(); } }, 2500); }, 150);
      var control = fetch(new URL('manifest.json?c=' + Date.now(), document.baseURI).href, { cache: 'no-store' }).then(function (r) { return r.ok; }).catch(function () { return false; });
      /* رابطين إعلانيين: لو أي واحد اتحجب والنت شغّال = فيه مانع */
      var probe = function (url, method) { return fetch(url, { method: method, mode: 'no-cors', cache: 'no-store' }).then(function () { return false; }, function () { return true; }); };
      var ads = [probe('https://static.doubleclick.net/instream/ad_status.js', 'GET'), probe('https://securepubads.g.doubleclick.net/tag/js/gpt.js', 'HEAD')];
      Promise.all([control].concat(ads)).then(function (r) { net = r[0] ? (r[1] || r[2]) : false; finish(); });
    });
  }

  /* ---------- النافذة ---------- */
  function show(retry) {
    if (document.getElementById('hkWall')) return;
    var st = document.createElement('style');
    st.textContent = '#hkWall{position:fixed;inset:0;z-index:2147483000;display:flex;overflow:auto;padding:16px 32px;background:rgba(5,5,8,.82);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);font-family:inherit;direction:rtl}#hkWall .hkw{width:min(690px,100%);margin:auto;margin-inline-end:auto;margin-inline-start:0;box-sizing:border-box;background:#141418;border:1px solid rgba(229,57,70,.45);border-radius:28px;padding:40px 34px;text-align:center;color:#c4c4cc;box-shadow:0 24px 70px rgba(0,0,0,.65)}#hkWall .hkw-ico{display:grid;place-items:center;width:92px;height:92px;margin:0 auto 26px;border-radius:50%;background:rgba(229,57,70,.16);border:1px solid rgba(229,57,70,.45);color:#e63946}#hkWall h2{margin:0 0 18px;font-size:clamp(1.35rem,5.5vw,2rem);color:#fff;line-height:1.4}#hkWall p{margin:0;line-height:2;font-size:clamp(.95rem,3.6vw,1.12rem)}#hkWall p b{color:#fff}#hkWall p mark{background:none;color:#f5b301;font-weight:800}#hkWall ol{text-align:start;margin:24px 0 0;padding:20px 22px;padding-inline-start:44px;border:1px solid #2a2a31;border-radius:18px;background:#1a1a1f;line-height:2}#hkWall .hkw-btn{display:block;width:100%;margin-top:28px;padding:22px 16px;border:0;border-radius:14px;background:#e63946;color:#fff;font:inherit;font-weight:800;font-size:clamp(1.05rem,4.2vw,1.3rem);cursor:pointer}#hkWall .hkw-btn:focus-visible{outline:3px solid #fff;outline-offset:3px}#hkWall .hkw-retry{margin-top:16px;padding:10px 12px;border-radius:12px;background:rgba(255,201,77,.14);border:1px solid #ffc94d;color:#ffe3a0;font-weight:700}@media (max-width:760px){#hkWall{padding:12px}#hkWall .hkw{margin:auto;padding:26px 18px}#hkWall .hkw-ico{width:72px;height:72px;margin-bottom:18px}#hkWall .hkw-btn{margin-top:20px;padding:16px 12px}}';
    document.head.appendChild(st);
    var steps = T('adwallSteps', 'أوقف إضافة منع الإعلانات (AdBlock أو uBlock أو Brave Shields) لهذا الموقع • إذا كنت تستخدم DNS مانعًا للإعلانات في الهاتف أو المتصفح، أوقفه مؤقتًا').split('•').map(function (x) { return x.trim(); }).filter(Boolean);
    var w = document.createElement('div'); w.id = 'hkWall'; w.setAttribute('data-platform-overlay', ''); w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'hkWallT');
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    w.innerHTML = '<div class="hkw"><div class="hkw-ico" aria-hidden="true"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.500-8-9V6z"/><path d="M12 8v5M12 16.500v.01"/></svg></div><h2 id="hkWallT">' + esc(T('adwallTitle', 'أوقف مانع الإعلانات أو DNS الحظر')) + '</h2><p>' + esc(T('adwallBody', 'تم اكتشاف مانع إعلانات أو DNS حظر الإعلانات (مثل AdGuard DNS أو NextDNS أو Private DNS أو إضافات المتصفح). المشاهدة على الموقع مجانية وتستمر بفضل الإعلانات لتغطية تكاليف السيرفرات وتحديث الحلقات.')).replace('DNS حظر الإعلانات', '<mark>$&</mark>').replace('المشاهدة على الموقع مجانية وتستمر بفضل الإعلانات', '<b>$&</b>') + '</p>' + '<ol>' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' + (retry ? '<div class="hkw-retry">' + esc(T('adwallRetry', 'المانع لسه شغّال 😕 — تأكد إنك أوقفته على الموقع ده بالذات، وبعدها اضغط «اختبر الآن» تاني.')) + '</div>' : '') + '<button type="button" class="hkw-btn" id="hkWallBtn">' + esc(T('adwallBtn', 'لقد أوقفت المانع — تحقق الآن')) + '</button></div>';
    document.body.appendChild(w); document.documentElement.style.overflow = 'hidden';
    document.getElementById('hkWallBtn').onclick = function () { ss(FLAG, '1'); location.reload(); };   /* الاختبار = ريفريش + إعادة الكشف: لو اتقفل يدخل عادي، لو لسه النافذة بترجع */
    try { new MutationObserver(function () { if (!document.getElementById('hkWall') && w.__alive) { w.__alive = false; document.body.appendChild(w); setTimeout(function () { w.__alive = true; }, 50); } }).observe(document.body, { childList: true }); w.__alive = true; } catch (e) {}
  }

  function run() {
    var retry = sj(FLAG) === '1';
    detect()   /* الفحص في كل صفحة: لو المانع اتشغّل بعد الدخول بيتكشف */
     .then(function (blocked) {
      if (blocked) { var go = function () { show(retry); }; if (window.SITE_TEXT) go(); else loadOnce('site-text.js', go); }
      else ss(FLAG, null);
    });
  }
  function start() { whenSettings(function () { if (!window.SITE_SETTINGS || window.SITE_SETTINGS.adwall === false) return;   /* مفعّلة افتراضيًا، وتتقفل من الأدمن */
    run(); document.addEventListener('visibilitychange', function () { if (!document.hidden) run(); }); }); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
