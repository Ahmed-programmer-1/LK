/* حاجز مانع الإعلانات (الإصدار 2). بيتحمّل من urls.js في كل الصفحات. بيتشغّل/يتقفل من الأدمن ← الإعدادات العامة (SITE_SETTINGS.adwall).
   بيظهر لما المانع يتأكد مرتين، وبيختفي لوحده أول ما المانع يتقفل. */
(function () {
  'use strict';
  if (window.__hkAdwall) return; window.__hkAdwall = true;
  if (window.__HAKIM_PREVIEW || /(^|\/)(admin|maintenance|offline)(\.html)?$/.test(location.pathname)) return;
  if (/bot|crawl|spider|slurp|bing|facebookexternalhit|whatsapp|telegram|preview|lighthouse|headless|pagespeed/i.test(navigator.userAgent || '')) return;

  var FLAG = 'hk_adwall_reload', wall = null, timer = null, busy = false, prevOverflow = '';
  /* التخطي: بعد SKIP_WAIT ثانية يقدر يتخطى، وبياخد ضغطة واحدة وترجع النافذة (أو بعد IDLE ثانية لو ما ضغطش) */
  var SKIP_WAIT = 5, IDLE = 60, skipped = false, count = null, idle = null, off = null, paused = [];
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; }
  /* مشترك «بلا إعلانات» أو حساب تكريم: مفيش حاجز */
  function exempt() { try { var c = JSON.parse(localStorage.getItem('hakim_ctl') || 'null'); return !!(c && (c.ads_off || (c.noads && !(c.exp && Date.now() > c.exp)))); } catch (e) { return false; } }
  function loadOnce(file, cb) { var s = document.createElement('script'); s.src = new URL(file + '?v=' + Math.floor(Date.now() / 30000), document.baseURI).href; s.onload = s.onerror = function () { cb(); }; document.head.appendChild(s); }
  function T(k, d) { var t = window.SITE_TEXT || {}; return t[k] || d; }

  /* ---------- الكشف ---------- */
  function req(url, method) {   /* 'ok' | 'blocked' | 'slow' (النت البطيء مش مانع) */
    var ac = window.AbortController ? new AbortController() : null, t = ac && setTimeout(function () { ac.abort(); }, 6000);
    return fetch(url, { method: method || 'GET', mode: /^https:/.test(url) && url.indexOf(location.origin) !== 0 ? 'no-cors' : 'same-origin', cache: 'no-store', signal: ac ? ac.signal : undefined })
      .then(function () { clearTimeout(t); return 'ok'; }, function (e) { clearTimeout(t); return e && e.name === 'AbortError' ? 'slow' : 'blocked'; });
  }
  function hiddenBait() {
    return new Promise(function (done) {
      var b = document.createElement('div'); b.className = 'adsbox ad-banner ad-placement adsbygoogle pub_300x250 textads banner-ads';
      b.setAttribute('data-hk-bait', ''); b.setAttribute('style', 'position:absolute;left:-9999px;top:-9999px;width:300px;height:250px;pointer-events:none'); b.innerHTML = '&nbsp;';
      document.body.appendChild(b);
      setTimeout(function () { var cs = getComputedStyle(b), h = !b.offsetHeight || cs.display === 'none' || cs.visibility === 'hidden'; b.remove(); done(h); }, 120);
    });
  }
  /* روابط من 5 شركات إعلانات. بعض الإضافات (uBlock Lite) بتستبدل روابط جوجل بملف فاضي «ناجح»، فبنضيف شركات بتتحجب فعلًا */
  var PROBES = ['https://static.doubleclick.net/instream/ad_status.js', 'https://securepubads.g.doubleclick.net/tag/js/gpt.js',
    'https://ib.adnxs.com/ut/v3', 'https://ads.pubmatic.com/AdServer/js/pwt.js', 'https://cdn.taboola.com/libtrc/loader.js'];
  /* بيرجّع {net, css}: net = شركتين على الأقل اتحجبوا (والنت شغّال) · css = الإضافة خبّت عنصر الإعلان */
  function detect() {
    return Promise.all([req(new URL('manifest.json?c=' + Date.now(), document.baseURI).href), hiddenBait()]
      .concat(PROBES.map(function (u) { return req(u, 'HEAD'); }))).then(function (r) {
      var online = r[0] === 'ok' && navigator.onLine !== false;
      return { net: online && r.slice(2).filter(function (x) { return x === 'blocked'; }).length >= 2, css: online && r[1] };
    });
  }

  /* ---------- النافذة ---------- */
  var CSS = '#hkWall{position:fixed;inset:0;z-index:2147483000;display:flex;overflow:auto;padding:16px;box-sizing:border-box;background:rgba(0,0,0,.82);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-family:Tajawal,sans-serif;direction:rtl}'
    + '#hkWall *{box-sizing:border-box}'
    + '#hkWall .hkw{margin:auto;width:100%;max-width:440px;background:var(--surface,#161616);color:var(--text,#f2f2f2);border:1px solid var(--line,#2a2a2c);border-top:3px solid var(--red,#e5202c);border-radius:var(--r-lg,20px);padding:24px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.6)}'
    + '#hkWall .hkw-brand{display:flex;align-items:center;justify-content:center;gap:10px;font-weight:800;font-size:.95rem;margin-bottom:18px}#hkWall .hkw-brand img{width:32px;height:32px;border-radius:50%}'
    + '#hkWall h2{margin:0 0 10px;font-size:1.3rem;line-height:1.5;color:var(--text,#f2f2f2)}#hkWall p{margin:0;font-size:.92rem;line-height:1.9;color:var(--text-muted,#a8a8ad)}'
    + '#hkWall ol{margin:18px 0 0;padding:14px 16px;padding-inline-start:36px;text-align:start;font-size:.85rem;line-height:1.9;background:var(--surface-2,#1c1c1e);border:1px solid var(--line,#2a2a2c);border-radius:var(--r-md,14px)}#hkWall li+li{margin-top:6px}'
    + '#hkWall button{display:block;width:100%;min-height:48px;margin-top:16px;border-radius:999px;font:inherit;font-weight:800;cursor:pointer}'
    + '#hkWall .hkw-btn{border:0;background:var(--red,#e5202c);color:#fff}#hkWall .hkw-btn[disabled]{opacity:.65}#hkWall .hkw-alt{margin-top:10px;background:none;border:1px solid var(--line,#2a2a2c);color:var(--text,#f2f2f2)}'
    + '#hkWall button[hidden]{display:none}#hkWall #hkWallSkip[disabled]{opacity:.55;cursor:default}#hkWall .hkw:focus{outline:0}'
    + '#hkWall button:focus-visible{outline:2px solid #fff;outline-offset:3px}'
    + '#hkWall .hkw-msg{margin-top:12px;font-size:.8rem;min-height:1.6em}#hkWall .hkw-msg.bad{color:#ffd166}'
    + '@media (max-width:560px){#hkWall{padding:12px 0 0}#hkWall .hkw{margin:auto 0 0;max-width:none;border-radius:20px 20px 0 0;border-bottom:0;padding:20px 18px calc(20px + env(safe-area-inset-bottom,0px))}}';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function build() {
    var s = window.SITE_SETTINGS || {}, ico = document.querySelector('link[rel="apple-touch-icon"]') || document.querySelector('link[rel~="icon"]');
    var steps = T('adwallSteps', 'أوقف مانع الإعلانات (uBlock أو AdBlock أو Brave Shields) لهذا الموقع، ولو عندك أكثر من إضافة أوقفها كلها • لو بتستخدم DNS يحجب الإعلانات (AdGuard أو NextDNS أو Private DNS) أوقفه مؤقتًا').split('•').map(function (x) { return x.trim(); }).filter(Boolean);
    var w = document.createElement('div'); w.id = 'hkWall'; w.setAttribute('data-platform-overlay', ''); w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'hkWallT');
    w.innerHTML = '<style>' + CSS + '</style><div class="hkw" tabindex="-1"><div class="hkw-brand">' + (ico ? '<img src="' + esc(ico.href) + '" alt="">' : '') + '<span>' + esc(s.siteName || 'منصة حكيم التعليمية') + '</span></div>'
      + '<h2 id="hkWallT">' + esc(T('adwallTitle', 'أوقف مانع الإعلانات للمتابعة')) + '</h2>'
      + '<p>' + esc(T('adwallBody', 'المشاهدة على الموقع مجانية، والإعلانات هي اللي بتغطي تكاليفه.')) + '</p>'
      + '<ol>' + steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>'
      + '<button type="button" class="hkw-btn" id="hkWallBtn">' + esc(T('adwallBtn', 'أوقفته، تحقق الآن')) + '</button>'
      + '<button type="button" class="hkw-alt" id="hkWallSkip" disabled></button>'
      + '<button type="button" class="hkw-alt" id="hkWallReload" hidden>إعادة تحميل الصفحة</button>'
      + '<div class="hkw-msg" id="hkWallMsg" aria-live="polite">أول ما توقفه النافذة هتختفي لوحدها.</div></div>';
    var img = w.querySelector('.hkw-brand img'); if (img) img.onerror = function () { img.remove(); };
    w.querySelector('#hkWallBtn').onclick = function () { check(true); };
    w.querySelector('#hkWallSkip').onclick = skip;
    w.querySelector('#hkWallReload').onclick = function () { location.reload(); };
    return w;
  }
  function show() {
    if (!wall) { wall = build(); prevOverflow = document.documentElement.style.overflow; }
    if (!wall.isConnected) { document.body.appendChild(wall); wall.querySelector('.hkw').focus({ preventScroll: true }); }
    document.documentElement.style.overflow = 'hidden';
    document.querySelectorAll('video').forEach(function (v) { try { if (!v.paused) { v.pause(); paused.push(v); } } catch (e) {} });
    if (!count) countdown();
    if (!timer) timer = setInterval(function () { if (!document.hidden) check(false); }, 3000);
  }
  function countdown() {
    var left = SKIP_WAIT, label = T('adwallSkip', 'تخطّي');
    var tick = function () {
      var b = wall && wall.querySelector('#hkWallSkip'); if (!b) return;
      b.disabled = left > 0; b.textContent = left > 0 ? label + ' بعد ' + left : label;
      if (left <= 0) { clearInterval(count); return; }
      if (!document.hidden) left--;
    };
    count = setInterval(tick, 1000); tick();
  }
  function close() {
    clearInterval(timer); clearInterval(count); timer = count = null;
    if (wall) { wall.remove(); wall = null; document.documentElement.style.overflow = prevOverflow; }
    var p = paused; paused = [];
    p.forEach(function (v) { try { var r = v.play(); if (r && r.catch) r.catch(function () {}); } catch (e) {} });
  }
  function stopWatching() { clearTimeout(idle); if (off) { off(); off = null; } }
  function hide() { stopWatching(); skipped = false; ss(FLAG, null); close(); }
  function skip() {
    if (!wall || wall.querySelector('#hkWallSkip').disabled) return;
    skipped = true; close();
    var done = false;
    var again = function (delay) {   /* بيتأكد تاني إن المانع لسه شغّال قبل ما يرجّع النافذة */
      if (done) return; done = true; stopWatching();
      setTimeout(function () { skipped = false; run(); }, delay);
    };
    var onClick = function (e) { if (e.isTrusted) again(800); };
    var onBlur = function () { setTimeout(function () { var a = document.activeElement; if (a && a.tagName === 'IFRAME') again(1500); }, 0); };   /* ضغطة جوه مشغّل الفيديو */
    setTimeout(function () {
      if (done) return;
      document.addEventListener('click', onClick, true); window.addEventListener('blur', onBlur);
      off = function () { document.removeEventListener('click', onClick, true); window.removeEventListener('blur', onBlur); };
      try { window.focus(); } catch (e) {}
    }, 0);
    idle = setTimeout(function () { again(0); }, IDLE * 1000);
  }
  /* فحص أثناء ما النافذة ظاهرة */
  function check(manual) {
    if (busy || !wall) return; busy = true;
    var btn = wall.querySelector('#hkWallBtn'), msg = wall.querySelector('#hkWallMsg');
    if (manual) { btn.disabled = true; msg.className = 'hkw-msg'; msg.textContent = 'جاري التحقق…'; }
    if (!wall.isConnected) show();
    (exempt() ? Promise.resolve({ net: false, css: false }) : detect()).then(function (r) {
      busy = false; if (!wall) return; btn.disabled = false;
      if (!r.net && !r.css) return hide();
      /* الشبكة اتفتحت بس الإضافة لسه مخبية العناصر لحد إعادة التحميل: نعيد التحميل مرة واحدة */
      if (!r.net && r.css && !ss(FLAG)) { ss(FLAG, '1'); location.reload(); return; }
      if (manual) { msg.className = 'hkw-msg bad'; msg.textContent = T('adwallRetry', 'المانع لسه شغّال. اتأكد إنك وقفت كل الإضافات والـDNS، وبعدين أعد تحميل الصفحة.'); wall.querySelector('#hkWallReload').hidden = false; }
    }, function () { busy = false; if (btn) btn.disabled = false; });
  }
  /* أول ظهور: لازم الكشف يتأكد مرتين (عطل لحظي في الشبكة مش مانع) */
  function run() {
    if (wall || busy || skipped || exempt()) return; busy = true;
    detect().then(function (a) {
      if (!a.net && !a.css) { busy = false; ss(FLAG, null); return; }
      setTimeout(function () {
        detect().then(function (b) {
          busy = false;
          if (skipped || !((a.net && b.net) || (a.css && b.css))) return;
          if (window.SITE_TEXT) show(); else loadOnce('site-text.js', show);
        }, function () { busy = false; });
      }, 700);
    }, function () { busy = false; });
  }
  function whenSettings(cb) { var n = 0, iv = setInterval(function () { if (window.SITE_SETTINGS || ++n > 25) { clearInterval(iv); if (window.SITE_SETTINGS) cb(); else loadOnce('site-settings.js', cb); } }, 100); }
  function start() {
    whenSettings(function () {
      if (window.SITE_SETTINGS && window.SITE_SETTINGS.adwall === false) return;
      (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 2000 }) : setTimeout(run, 300));
      document.addEventListener('visibilitychange', function () { if (document.hidden) return; if (wall) check(false); else run(); });
      window.addEventListener('focus', function () { if (wall) check(false); });
    });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
