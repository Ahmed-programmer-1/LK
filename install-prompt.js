/* ============================================================
   install-prompt.js — إشعار تثبيت التطبيق المتنوّع (يتحكّم فيه الأدمن ← 🎛️ التغييرات الجذرية ← 📲 إشعار التثبيت)
   الهدف: ما يتحوّلش لـ«بانر خفي» (banner blindness) — فبيتغيّر كل مرة في: التصميم (5 تصاميم) + الموضع + الحركة + النص (6 صيغ) + التوقيت.
   • عند كل دخول للموقع (بعد تأخير قصير)  • وبعد كل مدة نشاط فعلي للزائر في الموقع (دقائق من اختيارك)  • حد أقصى في الزيارة الواحدة
   • مش بيظهر لو التطبيق متثبّت، ولا لو المتصفح مش بيدعم التثبيت (مفيش حاجة يعملها)، ولا فوق مشغّل ملء الشاشة / نافذة الدخول.
   • مفيهوش أرقام مفبركة ولا ضغط كاذب — النصوص حقيقية وقابلة للتعديل من محرر النصوص (مفاتيح ip*).
   الإعداد: radical.install = { mode: 'off'|'weekly'|'visit'|'visit_timer', everyMin, max, delay, designs: [1..5] } في site-settings.js
   معاينة (للأدمن): أضف ?ip_preview=1..5 لأي رابط في الموقع.
   ============================================================ */
(function () {
  'use strict';
  if (window.HakimInstallPrompt) return;
  var W = window, D = document;
  var DEF = { mode: 'visit_timer', everyMin: 10, max: 3, delay: 5, designs: [1, 2, 3, 4, 5] };

  /* ---------- تخزين آمن ---------- */
  function lg(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ls(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function sg(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ss(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function TX(k, d) { return typeof W.hakimTx === 'function' ? W.hakimTx(k, d) : d; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- الإعداد ---------- */
  function cfg() {
    var r = {}; try { r = (typeof W.hakimRadical === 'function' ? W.hakimRadical().install : {}) || {}; } catch (e) {}
    var mode = ['off', 'weekly', 'visit', 'visit_timer'].indexOf(r.mode) >= 0 ? r.mode : DEF.mode;
    var n = function (v, d, lo, hi) { v = parseFloat(v); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
    var ds = (Array.isArray(r.designs) ? r.designs : DEF.designs).map(Number).filter(function (x) { return x >= 1 && x <= 5; });
    return { mode: mode, everyMin: n(r.everyMin, DEF.everyMin, 0, 600), max: Math.round(n(r.max, DEF.max, 1, 30)), delay: n(r.delay, DEF.delay, 0, 300), designs: ds.length ? ds : [] };
  }

  /* ---------- حالات ---------- */
  function standalone() { try { return typeof W.hakimIsStandalone === 'function' ? W.hakimIsStandalone() : (W.matchMedia('(display-mode: standalone)').matches || W.navigator.standalone === true); } catch (e) { return false; } }
  function installed() { return lg('hk_ip_installed') === '1' || standalone(); }
  function iOS() { return typeof W.hakimIsIOS === 'function' && W.hakimIsIOS(); }
  function canPrompt() { return !!W.__hakimBIP || iOS(); }          /* من غير حدث التثبيت (كروم/أندرويد) أو سفاري iOS مفيش حاجة يعملها الزر */
  function isCoursePage() { return !!(W.__COURSE_ID || /\/course\//.test(location.pathname) || D.getElementById('playerHost')); }
  function instBtn() { var b = D.getElementById('installAppBtn'); return (b && b.offsetParent !== null && getComputedStyle(b).display !== 'none') ? b : null; }

  var shown = 0, blockedUntil = 0, retries = 0, cur = null, lastInteract = Date.now(), timers = [];

  /* ---------- النصوص (6 صيغ — كلها حقيقية، وقابلة للتعديل من محرر النصوص) ---------- */
  var COPY = [
    ['ipT1', 'افتح المنصة من شاشتك الرئيسية', 'ipS1', 'بضغطة واحدة — من غير ما تدوّر عليها في المتصفح'],
    ['ipT2', 'شاشة مشاهدة أكبر', 'ipS2', 'التطبيق بيفتح بدون شريط المتصفح'],
    ['ipT3', 'كمّل من حيث وقفت أسرع', 'ipS3', 'أيقونة على جهازك وتكمّل حلقتك فورًا'],
    ['ipT4', 'خفيف وسريع', 'ipS4', 'بيشتغل زي التطبيقات — من غير متجر ومن غير مساحة كبيرة'],
    ['ipT5', 'ثبّت التطبيق في 5 ثواني', 'ipS5', 'اضغط «تثبيت» وخلاص — وتقدر تشيله وقت ما تحب'],
    ['ipT6', 'منصتك المفضلة دايمًا في إيدك', 'ipS6', 'ثبّت التطبيق وارجع لكورساتك بضغطة']
  ];
  function pickCopy() {
    var last = parseInt(lg('hk_ip_copy'), 10), i, tries = 0;
    do { i = Math.floor(Math.random() * COPY.length); } while (i === last && ++tries < 8);
    ls('hk_ip_copy', String(i)); var c = COPY[i];
    return { t: TX(c[0], c[1]), s: TX(c[2], c[3]), btn: TX('ipBtn', 'تثبيت'), later: TX('ipLater', 'لاحقًا'), head: TX('ipHead', 'ثبّت التطبيق'), b1: TX('ipB1', 'يفتح أسرع من شاشتك الرئيسية'), b2: TX('ipB2', 'مساحة مشاهدة أكبر بدون شريط المتصفح'), b3: TX('ipB3', 'تكمّل حلقتك بضغطة واحدة') };
  }

  /* ---------- اختيار التصميم: «كيس» بيلف على كل التصاميم المتاحة (مفيش تكرار قبل ما الكل يتعرض) ---------- */
  function allowed(d) {
    if (d === 4 && isCoursePage()) return false;     /* النافذة الوسطى مش فوق مشغّل الفيديو */
    if (d === 5 && !instBtn()) return false;          /* تسليط الضوء محتاج زر التثبيت ظاهر في الهيدر */
    return true;
  }
  function pickDesign(c) {
    var avail = c.designs.filter(allowed); if (!avail.length) return 0;
    var bag = []; try { bag = JSON.parse(lg('hk_ip_bag') || '[]'); } catch (e) {}
    bag = bag.filter(function (d) { return avail.indexOf(d) >= 0; });
    if (!bag.length) { bag = avail.slice(); for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = bag[i]; bag[i] = bag[j]; bag[j] = t; } if (bag.length > 1 && bag[0] === parseInt(lg('hk_ip_design'), 10)) bag.push(bag.shift()); }
    var d = bag.shift(); ls('hk_ip_bag', JSON.stringify(bag)); ls('hk_ip_design', String(d)); return d;
  }

  /* ---------- التنسيق (مستقل بذاته — مش معتمد على ui.css) ---------- */
  var CSS = '.hk-ip{position:fixed;z-index:var(--z-nudge,90);direction:rtl;color:var(--text,#f3f3f5);font:inherit;-webkit-tap-highlight-color:transparent}.hk-ip *{box-sizing:border-box}' +
    '.hk-ip .ic{display:block;width:46px;height:46px;border-radius:12px;flex:0 0 auto;background:var(--surface-2,#222) center/cover no-repeat;box-shadow:0 0 0 1px rgba(255,255,255,.08)}' +
    '.hk-ip .t{font-weight:800;font-size:.95rem;line-height:1.4}.hk-ip .s{font-size:.8rem;line-height:1.55;color:var(--text-muted,#a9a9b3);margin-top:2px}' +
    '.hk-ip .bd{flex:1 1 auto;min-width:0}.hk-ip .row{display:flex;align-items:center;gap:6px;flex:0 0 auto}' +
    '.hk-ip .go{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 18px;border:0;border-radius:999px;background:var(--red,#e5202c);color:#fff;font:inherit;font-size:.86rem;font-weight:800;cursor:pointer;white-space:nowrap}.hk-ip .go:active{transform:scale(.97)}' +
    '.hk-ip .x{width:36px;height:36px;border:0;border-radius:50%;background:none;color:var(--text-muted,#a9a9b3);font-size:.95rem;cursor:pointer;flex:0 0 auto}.hk-ip .x:hover{background:rgba(255,255,255,.08)}' +
    '.hk-ip .lt{border:1px solid var(--line,#2f2f38);background:none;color:var(--text-muted,#a9a9b3);border-radius:999px;min-height:40px;padding:0 14px;font:inherit;font-size:.82rem;cursor:pointer}' +
    '.hk-ip-d1,.hk-ip-d3{background:var(--surface,#16161a);border:1px solid var(--line,#2f2f38);box-shadow:0 14px 40px rgba(0,0,0,.55);border-radius:18px;padding:13px;display:flex;align-items:center;gap:12px}' +
    '.hk-ip-d1{inset-inline:10px;bottom:calc(var(--bar-h,0px) + 10px + env(safe-area-inset-bottom,0px));max-width:500px;margin-inline:auto;animation:hkIpUp .5s var(--ease,cubic-bezier(.2,.7,.2,1))}' +
    '.hk-ip-d2{top:calc(env(safe-area-inset-top,0px) + 8px);inset-inline:8px;max-width:760px;margin-inline:auto;display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:14px;background:linear-gradient(100deg,var(--red,#e5202c),#a8141f);box-shadow:0 10px 30px rgba(0,0,0,.5);animation:hkIpDown .45s var(--ease,cubic-bezier(.2,.7,.2,1))}' +
    '.hk-ip-d2 .ic{width:38px;height:38px;border-radius:10px}.hk-ip-d2 .t{font-size:.88rem}.hk-ip-d2 .s{color:rgba(255,255,255,.85);font-size:.76rem}' +
    '.hk-ip-d2 .go{background:#fff;color:#a8141f;min-height:36px;padding:0 14px}.hk-ip-d2 .x{color:#fff}' +
    '.hk-ip-d3{inset-inline-start:12px;bottom:calc(var(--bar-h,0px) + 12px + env(safe-area-inset-bottom,0px));width:min(340px,calc(100vw - 96px));flex-wrap:wrap;animation:hkIpPop .5s cubic-bezier(.34,1.56,.64,1)}' +
    '.hk-ip-d3 .ic{animation:hkIpWig 1.6s ease-in-out .6s 2;box-shadow:0 0 0 0 rgba(229,32,44,.6),0 0 0 1px rgba(255,255,255,.1)}.hk-ip-d3 .bd{flex:1 1 0}.hk-ip-d3 .row{width:100%;justify-content:flex-end}' +
    '.hk-ip-d4{inset:0;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(6,6,8,.62);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);z-index:var(--z-modal,200);animation:hkIpFade .3s ease}' +
    '.hk-ip-d4 .box{width:min(380px,100%);background:var(--surface,#16161a);border:1px solid var(--line,#2f2f38);border-radius:22px;padding:22px 20px 16px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.6);animation:hkIpPop .45s cubic-bezier(.34,1.56,.64,1)}' +
    '.hk-ip-d4 .ic{width:72px;height:72px;border-radius:18px;margin:0 auto 12px}.hk-ip-d4 .t{font-size:1.1rem}.hk-ip-d4 ul{list-style:none;margin:12px 0 4px;padding:0;text-align:start;display:grid;gap:6px;font-size:.84rem}.hk-ip-d4 li::before{content:"✓";color:#2ecc71;font-weight:900;margin-inline-end:8px}' +
    '.hk-ip-d4 .acts{display:grid;gap:8px;margin-top:14px}.hk-ip-d4 .go{min-height:46px;font-size:.95rem}' +
    '.hk-ip-d5{width:min(300px,calc(100vw - 16px));background:var(--surface,#16161a);border:1px solid var(--red,#e5202c);border-radius:16px;padding:12px 12px 10px;box-shadow:0 14px 40px rgba(0,0,0,.6);animation:hkIpBounce .6s cubic-bezier(.34,1.56,.64,1)}' +
    '.hk-ip-d5 .arw{position:absolute;top:-8px;width:14px;height:14px;background:var(--surface,#16161a);border-top:1px solid var(--red,#e5202c);border-inline-start:1px solid var(--red,#e5202c);transform:rotate(45deg);margin-left:-7px}' +
    '.hk-ip-d5 .row{margin-top:8px;justify-content:space-between}' +
    '.hk-ip-ring{position:relative;z-index:var(--z-nudge,90);animation:hkIpRing 1.3s ease-in-out infinite}' +
    '@keyframes hkIpUp{from{transform:translateY(130%);opacity:0}to{transform:none;opacity:1}}@keyframes hkIpDown{from{transform:translateY(-130%);opacity:0}to{transform:none;opacity:1}}' +
    '@keyframes hkIpPop{from{transform:scale(.85) translateY(20px);opacity:0}to{transform:none;opacity:1}}@keyframes hkIpFade{from{opacity:0}to{opacity:1}}@keyframes hkIpBounce{0%{transform:translateY(-14px);opacity:0}60%{transform:translateY(4px);opacity:1}100%{transform:none}}' +
    '@keyframes hkIpWig{0%,100%{transform:rotate(0)}20%{transform:rotate(-10deg)}40%{transform:rotate(9deg)}60%{transform:rotate(-6deg)}80%{transform:rotate(4deg)}}' +
    '@keyframes hkIpRing{0%{box-shadow:0 0 0 0 rgba(229,32,44,.75)}70%{box-shadow:0 0 0 12px rgba(229,32,44,0)}100%{box-shadow:0 0 0 0 rgba(229,32,44,0)}}' +
    '.hk-ip.out{opacity:0;transform:translateY(10px);transition:opacity .25s ease,transform .25s ease}' +
    '@media (prefers-reduced-motion:reduce){.hk-ip,.hk-ip *,.hk-ip-ring{animation:none!important;transition:none!important}}';
  function ensureCss() { if (D.getElementById('hkIpCss')) return; var st = D.createElement('style'); st.id = 'hkIpCss'; st.textContent = CSS; (D.head || D.documentElement).appendChild(st); }
  function icon() { return 'icon-192.png'; }
  function mk(cls, html) { var el = D.createElement('div'); el.className = 'hk-ip ' + cls; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', TX('ipHead', 'ثبّت التطبيق')); el.innerHTML = html; return el; }

  /* ---------- إغلاق ---------- */
  function close(reason) {
    if (!cur) return; var el = cur.el, ring = cur.ring; cur = null;
    timers.forEach(clearTimeout); timers = [];
    if (ring) ring.classList.remove('hk-ip-ring');
    W.removeEventListener('resize', place); W.removeEventListener('scroll', place);
    if (el.parentNode) { el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.remove(); }, 260); }
    blockedUntil = Date.now() + 60000;                                   /* مفيش إشعار تاني قبل دقيقة */
    if (reason === 'x' || reason === 'auto') { ss('hk_ip_act', '0'); }      /* نبدأ العدّاد من الأول بعد الإغلاق/الاختفاء */
  }
  function go() {
    ls('hk_ip_go', String(Date.now()));
    try { if (typeof W.hakimInstallApp === 'function') W.hakimInstallApp(); else if (W.__hakimBIP && W.__hakimBIP.prompt) W.__hakimBIP.prompt(); } catch (e) {}
    close('go');
  }
  function bind(el, auto) {
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-ip]'); if (!b) { if (e.target === el && el.classList.contains('hk-ip-d4')) close('x'); return; } var a = b.getAttribute('data-ip'); if (a === 'go') go(); else close('x'); });
    if (auto) timers.push(setTimeout(function () { close('auto'); }, auto * 1000));
  }

  /* ---------- التصاميم ---------- */
  function place() {
    if (!cur || !cur.ring) return; var b = cur.ring, r = b.getBoundingClientRect(), el = cur.el;
    if (r.bottom < 0 || r.top > W.innerHeight) { close('auto'); return; }
    var bw = el.offsetWidth, vw = D.documentElement.clientWidth, left = Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), vw - bw - 8);
    el.style.left = left + 'px'; el.style.right = 'auto'; el.style.top = (r.bottom + 12) + 'px';
    var a = el.querySelector('.arw'); if (a) a.style.left = Math.max(14, Math.min(bw - 14, r.left + r.width / 2 - left)) + 'px';
  }
  function render(d, c) {
    ensureCss(); var el, auto = 0, ring = null;
    var ic = '<span class="ic" style="background-image:url(' + icon() + ')"></span>';
    var btn = '<button type="button" class="go" data-ip="go">' + esc(c.btn) + '</button>', x = '<button type="button" class="x" data-ip="x" aria-label="' + esc(c.later) + '">✕</button>';
    if (d === 1) { el = mk('hk-ip-d1', ic + '<div class="bd"><div class="t">' + esc(c.t) + '</div><div class="s">' + esc(c.s) + '</div></div><div class="row">' + btn + x + '</div>'); auto = 15; }
    else if (d === 2) { el = mk('hk-ip-d2', ic + '<div class="bd"><div class="t">' + esc(c.t) + '</div><div class="s">' + esc(c.s) + '</div></div><div class="row">' + btn + x + '</div>'); auto = 11; }
    else if (d === 3) { el = mk('hk-ip-d3', ic + '<div class="bd"><div class="t">' + esc(c.t) + '</div><div class="s">' + esc(c.s) + '</div></div><div class="row"><button type="button" class="lt" data-ip="x">' + esc(c.later) + '</button>' + btn + '</div>'); auto = 17; }
    else if (d === 4) { el = mk('hk-ip-d4', '<div class="box">' + ic + '<div class="t">' + esc(c.t) + '</div><div class="s">' + esc(c.s) + '</div><ul><li>' + esc(c.b1) + '</li><li>' + esc(c.b2) + '</li><li>' + esc(c.b3) + '</li></ul><div class="acts">' + btn + '<button type="button" class="lt" data-ip="x">' + esc(c.later) + '</button></div></div>'); }
    else { var b = instBtn(); if (!b) return false; ring = b; el = mk('hk-ip-d5', '<i class="arw"></i><div class="t">' + esc(c.t) + '</div><div class="s">' + esc(c.s) + '</div><div class="row"><button type="button" class="lt" data-ip="x">' + esc(c.later) + '</button>' + btn + '</div>'); auto = 13; el.style.position = 'fixed'; }
    D.body.appendChild(el); cur = { el: el, ring: ring, d: d };
    if (ring) { ring.classList.add('hk-ip-ring'); place(); W.addEventListener('resize', place); W.addEventListener('scroll', place, { passive: true }); }
    bind(el, auto);
    if (d === 4) { var g = el.querySelector('.go'); if (g) try { g.focus({ preventScroll: true }); } catch (e) {} el.addEventListener('keydown', function (e) { if (e.key === 'Escape') close('x'); }); }
    ls('hk_ip_last_ts', String(Date.now()));
    return true;
  }

  /* ---------- المحرّك ---------- */
  function trigger(reason, force) {
    var c = cfg(); if (!force) {
      if (c.mode !== 'visit' && c.mode !== 'visit_timer') return;
      if (installed() || shown >= c.max || Date.now() < blockedUntil || !c.designs.length) return;
      if (cur) return;
      if (!canPrompt()) { if (reason === 'entry') pendingEntry = true; return; }
      if (D.fullscreenElement || D.querySelector('.hk-auth-ov.show,#installHelpOverlay,.hk-ip,#hkSnack')) { if (retries++ < 3) timers.push(setTimeout(function () { trigger(reason); }, 15000)); return; }
    }
    retries = 0; ensureCss();
    var d = force || pickDesign(c); if (!d) return;
    if (!render(d, pickCopy())) { var rest = c.designs.filter(function (x) { return x !== d && allowed(x); }); if (!rest.length || !render(rest[0], pickCopy())) return; }
    shown++; ss('hk_ip_n', String(shown));
  }
  var pendingEntry = false;

  function start() {
    var c = cfg();
    var pv = parseInt((/[?&]ip_preview=(\d)/.exec(location.search) || [])[1], 10);
    if (pv >= 1 && pv <= 5) { setTimeout(function () { var el = D.querySelector('.hk-ip'); if (!el) { if (!render(pv, pickCopy())) alert('التصميم ' + pv + ' محتاج زر التثبيت ظاهر في الهيدر'); } }, 700); return; }
    if (c.mode === 'off' || c.mode === 'weekly') return;       /* weekly = النظام القديم في engage.js (مرة كل 7 أيام على الرئيسية) */
    if (installed()) return;
    var now = Date.now(), seen = parseInt(lg('hk_ip_seen'), 10) || 0, fresh = !sg('hk_ip_sess') || (now - seen > 30 * 60000);
    ss('hk_ip_sess', '1'); ls('hk_ip_seen', String(now));
    if (fresh) { ss('hk_ip_n', '0'); ss('hk_ip_act', '0'); }
    shown = parseInt(sg('hk_ip_n'), 10) || 0;
    var act = parseFloat(sg('hk_ip_act')) || 0;
    ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'].forEach(function (ev) { W.addEventListener(ev, function () { lastInteract = Date.now(); }, { passive: true }); });
    /* 1) كل دخول جديد */
    if (fresh) setTimeout(function () { trigger('entry'); }, c.delay * 1000 + Math.random() * 1500);
    /* 2) بعد كل مدة نشاط فعلي (الصفحة ظاهرة + الزائر بيتفاعل) — الدقيقة مستمرة بين الصفحات في نفس الزيارة */
    var limit = c.everyMin * 60, tick = 0;
    setInterval(function () {
      tick++; var vis = D.visibilityState === 'visible', active = vis && (Date.now() - lastInteract < 45000);
      if (vis && tick % 10 === 0) ls('hk_ip_seen', String(Date.now()));
      if (!active) return;
      act++; if (tick % 5 === 0) ss('hk_ip_act', String(act));
      if (c.mode === 'visit_timer' && limit > 0 && act >= limit) { act = 0; ss('hk_ip_act', '0'); trigger('timer'); }
    }, 1000);
    /* لو حدث التثبيت اتأخر عن لحظة الدخول */
    W.addEventListener('hakim-bip', function () { if (pendingEntry) { pendingEntry = false; setTimeout(function () { trigger('entry'); }, 1200); } });
  }
  W.addEventListener('appinstalled', function () { ls('hk_ip_installed', '1'); if (cur) close('go'); });
  W.addEventListener('beforeinstallprompt', function (e) { try { e.preventDefault(); } catch (x) {} W.__hakimBIP = e; try { W.dispatchEvent(new Event('hakim-bip')); } catch (x) {} });

  W.HakimInstallPrompt = { trigger: function (d) { trigger('manual', d || 0); }, close: function () { close('x'); }, cfg: cfg, designs: 5, state: function () { return { shown: shown, open: !!cur, design: cur && cur.d }; } };

  /* ننتظر وصول إعدادات الموقع (site-settings.js بيتحمّل async) عشان نقرا radical.install الحقيقي */
  var tries = 0; (function wait() { if (W.SITE_SETTINGS || tries++ > 40) { try { start(); } catch (e) {} } else setTimeout(wait, 250); })();
})();
