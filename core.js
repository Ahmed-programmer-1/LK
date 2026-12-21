/* ============================================================
   core.js — الدوال المشتركة بين كل صفحات الموقع (مصدر واحد).
   كانت منسوخة حرفيًا جوّه كل صفحة (≈28KB في كل HTML)؛ دلوقتي بتتحمّل مرة وتتكاشى.
   بيتحمّل بعد urls.js وقبل أي سكربت في الصفحة. أي تعديل هنا بيتطبّق على كل الصفحات.
   (course.js ليه نسخته الخاصة لصفحات الكورسات المولّدة.)
   ============================================================ */
/* 📋 قايمة «قوائمي»: حجم أصغر + ارتفاع محدود مع تمرير (لو اتضافت قوائم كتير ما تطوّلش النافذة وتكسر الصفحة). الأزرار الثابتة (العرض/المفضلة) وفورم الإنشاء بيفضلوا ظاهرين والقوائم بس هي اللي بتتمرّر. */
(function () {
  if (document.getElementById('hkMyListsCap')) return;
  var s = document.createElement('style'); s.id = 'hkMyListsCap';
  s.textContent = '.mylists-dropdown{min-width:200px;max-width:min(300px,calc(100vw - 20px));max-height:min(72vh,340px);display:flex;flex-direction:column;padding:6px}' +
    '.mylists-dropdown .mylists-rows{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}' +
    '.mylists-dropdown .mylists-divider,.mylists-dropdown .mylists-new-form{flex:0 0 auto}' +
    '.mylists-dropdown .mylists-row{padding:7px 10px;font-size:.82rem}' +
    '.mylists-dropdown .mylists-row .name{max-width:200px}' +
    '@media (max-width:640px){.mylists-dropdown{max-width:none;max-height:min(64vh,320px)}}';
  (document.head || document.documentElement).appendChild(s);
})();
const __hakimLoadedScripts = {};
const HAKIM_MYLISTS_KEY = 'hakim_mylists';

function registerCourse(id, data) {
  window.__HAKIM_COURSES = window.__HAKIM_COURSES || {};
  window.__HAKIM_COURSES[id] = data;
}

function hakimEscapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str == null ? '' : String(str);
  return d.innerHTML;
}

function hakimVersioned(src) {
  if (/^vendor\//.test(src) || /^media-utils\.js/.test(src) || /[?&]v=/.test(src)) return src;
  return src + (src.indexOf('?') > -1 ? '&' : '?') + 'v=' + (window.hakimVer ? hakimVer() : Math.floor(Date.now() / 600000));
}

function hakimLoadScript(src) {
  if (__hakimLoadedScripts[src]) return __hakimLoadedScripts[src];
  __hakimLoadedScripts[src] = new Promise((resolve) => {
    const s = document.createElement('script');
    let done = false, tm = null;
    /* المهلة: سكربت بيتحمّل ببطء/واقف كان بيعلّق كل اللي بعده؛ بعد 12 ثانية بنكمّل (false) ونسمح بمحاولة تانية */
    const fin = (ok) => { if (done) return; done = true; clearTimeout(tm); if (!ok) delete __hakimLoadedScripts[src]; resolve(ok); };
    tm = setTimeout(() => fin(false), 12000);
    s.src = hakimVersioned(src);
    s.onload = () => fin(true);
    s.onerror = () => fin(false);
    document.head.appendChild(s);
  });
  return __hakimLoadedScripts[src];
}

async function hakimLoadCourseCard(id) {
  window.__HAKIM_COURSES = window.__HAKIM_COURSES || {};
  if (window.__HAKIM_COURSES[id]) return true;
  await hakimLoadScript('courses-index.js');
  const c = window.COURSES_INDEX && window.COURSES_INDEX[id];
  if (c) {
    const d = Object.assign({}, c);
    d.videos = new Array(c.videosCount || 0).fill({});
    window.__HAKIM_COURSES[id] = d;
    return true;
  }
  return hakimLoadScript(`${id}.js`);
}

function hakimIsStandalone() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }

function hakimIsIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }

function hakimSyncInstallButton() { document.querySelectorAll('#installAppBtn').forEach(b => { b.style.display = hakimIsStandalone() ? 'none' : ''; }); }

function hakimShowInstallHelp() {
  const ios = hakimIsIOS();
  const inApp = /FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|MicroMessenger/i.test(navigator.userAgent);
  const body = ios
    ? '<p style="margin:0 0 8px;font-size:.88rem;color:var(--text-muted)">آبل ما بتسمحش بالتثبيت بضغطة واحدة في آيفون/آيباد — لازم 3 خطوات سريعة من سفاري:</p><ol style="margin:0 0 14px;padding-inline-start:20px;line-height:1.9;font-size:.9rem;color:var(--text-muted)"><li>اضغط زر المشاركة ⬆️</li><li>اختر "إضافة إلى الشاشة الرئيسية"</li><li>اضغط "إضافة"</li></ol>'
    : '<p style="margin:0 0 14px;line-height:1.8;font-size:.9rem;color:var(--text-muted)">' + (inApp ? 'المتصفح المدمج داخل التطبيق ده مش بيدعم التثبيت — افتح الرابط في Chrome أو Edge وجرّب تاني.' : 'المتصفح ده مش بيدعم التثبيت المباشر. افتح الموقع في Chrome أو Edge وهتلاقي التثبيت بضغطة واحدة.') + '</p>';
  const old = document.getElementById('installHelpOverlay'); if (old) old.remove();
  const ov = document.createElement('div'); ov.id = 'installHelpOverlay';
  ov.style.cssText = 'position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML = '<div role="dialog" aria-modal="true" style="background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:20px;max-width:360px;width:100%;color:var(--text);box-shadow:0 20px 50px rgba(0,0,0,.5)"><h3 style="margin:0 0 10px;font-size:1.05rem">تثبيت التطبيق على الشاشة الرئيسية</h3>' + body + '<button type="button" style="width:100%;background:var(--red);color:#fff;border:0;border-radius:10px;padding:10px;font:inherit;font-weight:700;cursor:pointer">تمام</button></div>';
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target.tagName === 'BUTTON') ov.remove(); });
  document.body.appendChild(ov);
}

function hakimWaitForInstallPrompt(ms) {
  return new Promise(resolve => {
    if (window.__hakimBIP) return resolve(window.__hakimBIP);
    const t = setTimeout(() => { window.removeEventListener('hakim-bip', on); resolve(null); }, ms);
    function on() { clearTimeout(t); resolve(window.__hakimBIP); }
    window.addEventListener('hakim-bip', on, { once: true });
  });
}

async function hakimInstallApp(btn) {
  if (hakimIsStandalone()) { if (typeof hakimToast === 'function') hakimToast('التطبيق مثبّت عندك بالفعل ✅', 'success'); return; }
  const ev = window.__hakimBIP || (hakimIsIOS() ? null : await hakimWaitForInstallPrompt(1800));
  if (!ev) { hakimShowInstallHelp(); return; }
  window.__hakimBIP = null;
  try {
    ev.prompt();
    const r = await ev.userChoice;
    if (r && r.outcome === 'accepted') btn.style.display = 'none';
  } catch (e) { hakimShowInstallHelp(); }
}

function hakimInitInstallButton() {
  const btn = document.getElementById('installAppBtn');
  if (!btn) return;
  hakimSyncInstallButton();
  btn.addEventListener('click', () => hakimInstallApp(btn));
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

/* ============================================================
   🎛️ التغييرات الجذرية (radical في site-settings.js) — إظهار/إخفاء/منع صفحات وأجزاء من الأدمن ← «التغييرات الجذرية»
   radical = { accounts: true|false, hiddenPages: ['polls', ...], noEmail: { on, domain }, install: {...} }
   غياب radical = كل حاجة شغّالة زي ما كانت. نسخة محفوظة في localStorage (hk_rad) عشان الإخفاء يبان من أول رسمة قبل ما site-settings.js يتحمّل.
   (الإخفاء من جهة المتصفح: الصفحة المخفية بتحوّل الزائر للرئيسية؛ زر ?hk_preview=1 بيسمح للأدمن بمعاينتها)
   ============================================================ */
const HAKIM_RAD_PAGES = { 'notifications.html': 'notifications', 'polls.html': 'polls', 'schedule.html': 'schedule', 'suggestions.html': 'suggestions', 'mylists.html': 'mylists', 'news.html': 'news', 'about.html': 'about', 'contact.html': 'contact', 'privacy.html': 'privacy', 'profile.html': 'profile', 'plans.html': 'plans' };
function hakimRadical() {
  let r = null;
  if (window.SITE_SETTINGS) r = window.SITE_SETTINGS.radical || {};
  else { try { r = JSON.parse(localStorage.getItem('hk_rad') || 'null'); } catch (e) {} }
  r = (r && typeof r === 'object') ? r : {};
  const hidden = {}; (Array.isArray(r.hiddenPages) ? r.hiddenPages : []).forEach(k => { hidden[String(k)] = true; });
  const accounts = r.accounts !== false;
  if (!accounts) { hidden.profile = true; hidden.plans = true; }   /* صفحة الملف الشخصي والاشتراكات تابعين لنظام الحسابات */
  return { accounts: accounts, hidden: hidden, noEmail: (r.noEmail && typeof r.noEmail === 'object') ? r.noEmail : {}, install: (r.install && typeof r.install === 'object') ? r.install : {} };
}
function hakimRadFile(href) { return String(href || '').split('#')[0].split('?')[0].split('/').pop().toLowerCase(); }
function hakimPageHidden(href) { const k = HAKIM_RAD_PAGES[hakimRadFile(href)]; return !!(k && hakimRadical().hidden[k]); }
function hakimRadBypass() { try { if (/[?&]hk_preview=1(&|$)/.test(location.search)) sessionStorage.setItem('hk_rad_bp', '1'); return sessionStorage.getItem('hk_rad_bp') === '1'; } catch (e) { return false; } }
function hakimApplyRadical(fresh) {
  try {
    const S = window.SITE_SETTINGS;
    if (fresh && S) { try { if (S.radical) localStorage.setItem('hk_rad', JSON.stringify(S.radical)); else localStorage.removeItem('hk_rad'); } catch (e) {} }
    const R = hakimRadical(), root = document.documentElement;
    Object.keys(HAKIM_RAD_PAGES).forEach(f => { root.classList.toggle('hk-rp-' + HAKIM_RAD_PAGES[f], !!R.hidden[HAKIM_RAD_PAGES[f]]); });
    root.classList.toggle('hk-no-acc', !R.accounts);
    if (fresh && S) root.classList.remove('hk-rad-pending');
    const me = HAKIM_RAD_PAGES[hakimRadFile(location.pathname) || 'index.html'];
    if (me && R.hidden[me] && !hakimRadBypass()) location.replace('index.html');
  } catch (e) {}
}
/* أول رسمة: لو الصفحة دي ممكن تتمنع ومفيش نسخة محفوظة، نخفيها لحظة لحد ما الإعدادات توصل (بدل ما تظهر وبعدين تتحوّل) — بمهلة أمان */
(function () { try { if (HAKIM_RAD_PAGES[hakimRadFile(location.pathname)] && !localStorage.getItem('hk_rad') && !hakimRadBypass()) { document.documentElement.classList.add('hk-rad-pending'); setTimeout(function () { document.documentElement.classList.remove('hk-rad-pending'); }, 2500); } } catch (e) {} hakimApplyRadical(false); })();

async function hakimApplySiteSettings() {
  await hakimLoadScript('site-settings.js');
  const s = window.SITE_SETTINGS || {};
  if (s.siteName) { document.querySelectorAll('.js-site-name').forEach(el => { el.textContent = s.siteName; }); const baked = s.siteNameApplied || 'منصة حكيم التعليمية'; if (baked !== s.siteName) document.title = document.title.split(baked).join(s.siteName); }
  if (s.tagline) document.querySelectorAll('.js-tagline').forEach(el => { el.textContent = s.tagline; });
  if (s.footerRights) document.querySelectorAll('.js-footer-rights').forEach(el => { el.textContent = s.footerRights; });
  if (s.footerNote) document.querySelectorAll('.js-footer-note').forEach(el => { el.textContent = s.footerNote; });
  return s;
}

async function hakimRenderSideMenu() {
  const host = document.getElementById('sideMenuItems');
  if (!host) return;
  try { await Promise.all([hakimLoadScript('menu-config.js'), hakimLoadScript('site-settings.js')]); } catch (e) {}   /* site-settings لازم يتحمّل قبل الرسم: بيحدد ظهور «ملفي الشخصي» و«الاشتراكات» في القائمة للزائر */
  const P = {
    home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-3.3 0-8 1.7-8 5v1h16v-1c0-3.3-4.7-5-8-5z',
    folder: 'M10 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V8a2 2 0 00-2-2h-8l-2-2z', mail: 'M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zm0 4l-8 5-8-5V6l8 5 8-5z',
    bell: 'M12 22a2 2 0 002-2h-4a2 2 0 002 2zm6-6V11a6 6 0 10-12 0v5l-2 2v1h16v-1l-2-2z', chart: 'M5 9h3v10H5zm5-5h3v15h-3zm5 8h3v7h-3z',
    cal: 'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V9h14z', bulb: 'M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z'
  };
  /* لو menu-config.js ما اتحمّلش (نت ضعيف / فتح من ملف محلي) القائمة ما تفضلش فاضية */
  const cfg = (window.MENU_CONFIG && window.MENU_CONFIG.length) ? window.MENU_CONFIG : [
    { label: 'الإشعارات', href: 'notifications.html', type: 'other', icon: P.bell }, { label: 'الاستطلاعات', href: 'polls.html', type: 'other', icon: P.chart },
    { label: 'مواعيد العرض', href: 'schedule.html', type: 'other', icon: P.cal }, { label: 'الاقتراحات والأفكار', href: 'suggestions.html', type: 'other', icon: P.bulb }
  ];
  const vis = cfg.filter(it => it.visible !== false);
  const link = (it, ico) => `<a class="menu-link${hakimIsHere(it.href || '#') ? ' current' : ''}" href="${hakimEscapeHtml(it.href || '#')}"><svg viewBox="0 0 24 24"><path d="${it.icon || ico}"/></svg>${hakimEscapeHtml(it.label || '')}</a>`;
  const R = hakimRadical();   /* التغييرات الجذرية: الصفحات المخفية + الحسابات المقفولة بتختفي من القائمة */
  const sections = vis.filter(it => it.type === 'section'), others = vis.filter(it => it.type !== 'section' && !hakimPageHidden(it.href));
  const accounts = !!((window.SITE_SETTINGS || {}).supabaseUrl) && R.accounts;
  const contact = [{ label: 'اتصل بنا', href: 'contact.html?tab=contact' }, { label: 'الشكاوى والبلاغات', href: 'contact.html?tab=complaint' }, { label: 'DMCA', href: 'contact.html?tab=dmca' }];
  host.innerHTML = link({ label: 'الرئيسية', href: 'index.html' }, P.home)
    + (accounts ? link({ label: 'ملفي الشخصي', href: 'profile.html' }, P.user) : '')
    + (accounts && !hakimPageHidden('plans.html') ? link({ label: 'الاشتراكات', href: 'plans.html', icon: 'M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z' }, P.user) : '')
    + (others.length ? '<h3>المزيد</h3>' + others.map(it => link(it, P.folder)).join('') : '')
    + (R.hidden.contact ? '' : `<button type="button" class="menu-group-toggle" aria-expanded="${/contact\.html$/.test(location.pathname) ? 'true' : 'false'}"><span>تواصل معنا</span><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 10l5 5 5-5z" fill="currentColor"/></svg></button><div class="menu-group-body" ${/contact\.html$/.test(location.pathname) ? '' : 'hidden'}>` + contact.map(it => link(it, P.mail)).join('') + '</div>');
}

function hakimIsHere(href) {
  try {
    const u = new URL(href, location.href), f = p => p.split('/').pop() || 'index.html';
    if (f(u.pathname) !== f(location.pathname)) return false;
    const cur = new URLSearchParams(location.search);
    for (const [k, v] of u.searchParams) if (cur.get(k) !== v) return false;
    return true;
  } catch (e) { return false; }
}

function hakimPlaceDropdown(btn, panel) {
  panel.style.left = ''; panel.style.right = '';
  if (window.matchMedia('(max-width: 640px)').matches) return;
  const wrap = btn.closest('.mylists-wrap'); if (!wrap) return;
  const vw = document.documentElement.clientWidth, w = panel.offsetWidth, wr = wrap.getBoundingClientRect();
  const left = Math.max(10, Math.min(wr.right - w, vw - w - 10));
  panel.style.right = 'auto'; panel.style.left = (left - wr.left) + 'px';
}

function hakimSetDropdownOpen(btn, panel, on) {
  panel._btn = btn;
  panel.classList.toggle('show', on); btn.classList.toggle('active-mylists', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false');
  if (on) hakimPlaceDropdown(btn, panel);
}

async function hakimRenderSectionsDropdown() {
  const host = document.getElementById('sectionsDropdown');
  if (!host) return;
  await hakimLoadScript('menu-config.js');
  const items = (window.MENU_CONFIG || []).filter(it => it.visible !== false && it.type === 'section');
  if (items.length === 0) {
    host.innerHTML = `<p class="mylists-empty-hint">لا توجد أقسام مضافة بعد.</p>`;
    return;
  }
  host.innerHTML = `<div class="mylists-rows"><a class="mylists-row is-all${hakimIsHere('index.html') ? ' current' : ''}" href="index.html"><span class="name">الصفحة الرئيسية</span></a>${items.map(it =>
    `<a class="mylists-row${hakimIsHere(it.href || '#') ? ' current' : ''}" href="${hakimEscapeHtml(it.href || '#')}"><span class="name">${hakimEscapeHtml(it.label || '')}</span></a>`
  ).join('')}</div>`;
}

function hakimInitSectionsMenu() {
  const btn = document.getElementById('sectionsBtn');
  const panel = document.getElementById('sectionsDropdown');
  if (!btn || !panel) return;
  function open() { const o = document.getElementById('myListsDropdown'), ob = document.getElementById('myListsBtn'); if (o && ob) hakimSetDropdownOpen(ob, o, false); hakimSetDropdownOpen(btn, panel, true); Promise.resolve(hakimRenderSectionsDropdown()).then(() => hakimPlaceDropdown(btn, panel)); }
  function close() { hakimSetDropdownOpen(btn, panel, false); }
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (panel.classList.contains('show')) close(); else open();
  });
  document.addEventListener('click', (e) => {
    if (panel.classList.contains('show') && !panel.contains(e.target) && !btn.contains(e.target)) close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

function hakimInitMenu() {
  const btn = document.getElementById('menuBtn');
  const overlay = document.getElementById('menuOverlay');
  const panel = document.getElementById('sideMenu');
  const closeBtn = document.getElementById('menuCloseBtn');
  if (!btn || !overlay || !panel) return;
  hakimRenderSideMenu();
  function open() { overlay.classList.add('show'); panel.classList.add('show'); }
  function close() { overlay.classList.remove('show'); panel.classList.remove('show'); }
  btn.addEventListener('click', open);
  overlay.addEventListener('click', close);
  if (closeBtn) closeBtn.addEventListener('click', close);
}

function hakimInitTheme() { /* الثيمات اتشالت: الموقع ليلي أحمر دايمًا */ }

function hakimAddTelegramButton() {
  const s = window.SITE_SETTINGS || {};
  if (!s.telegramUrl) return;
  const a = document.createElement('a');
  a.href = s.telegramUrl; a.target = '_blank'; a.rel = 'noopener';
  a.className = 'floating-telegram'; a.title = 'انضم لقناتنا على تليجرام';
  a.innerHTML = `<svg viewBox="0 0 24 24"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71l-4.14-3.05-2 1.92c-.23.23-.42.42-.82.42z"/></svg>`;
  document.body.appendChild(a);
  hakimTelegramAutoHide();
}

/* زر تيليجرام يختفي مع النزول ويظهر مع الطلوع (أو قرب أول/آخر الصفحة، أو لو خدّ تركيز لوحة المفاتيح) — كل الصفحات ما عدا صفحة الكورس (ليها زرّها الخاص)؛ حجم 46px من ui.css */
function hakimTelegramAutoHide() {
  if (window.__hkTgAuto || window.__COURSE_ID || document.getElementById('playerHost')) return; window.__hkTgAuto = true;
  let last = null, away = false, busy = false;   /* last=null: ما نقراش scrollY وقت التحميل (بيجبر المتصفح يحسب التخطيط بدري) */
  const set = (v) => { const b = document.querySelector('.floating-telegram'); if (!b || v === away) return; away = v; b.classList.toggle('tg-away', v); };
  window.addEventListener('scroll', () => {
    if (busy) return; busy = true;
    requestAnimationFrame(() => {
      const y = window.scrollY; if (last === null) { last = y; busy = false; return; }
      const d = y - last, nearEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 80;
      if (y < 160 || d < -6 || nearEnd) set(false); else if (d > 10) set(true);
      last = y; busy = false;
    });
  }, { passive: true });
  document.addEventListener('focusin', (e) => { if (e.target.closest && e.target.closest('.floating-telegram')) set(false); });
}

function hakimGetMyLists() {
  try {
    const d = JSON.parse(localStorage.getItem(HAKIM_MYLISTS_KEY) || '{}');
    return { favorites: d.favorites || [], following: d.following || [], later: d.later || [], playlists: d.playlists || [] };
  } catch (e) { return { favorites: [], following: [], later: [], playlists: [] }; }
}

function hakimSaveMyLists(d) { localStorage.setItem(HAKIM_MYLISTS_KEY, JSON.stringify(d)); }

function hakimIsFavorite(id) { return hakimGetMyLists().favorites.includes(id); }

function hakimToggleFavorite(id) {
  const d = hakimGetMyLists();
  const i = d.favorites.indexOf(id);
  if (i === -1) d.favorites.unshift(id); else d.favorites.splice(i, 1);
  hakimSaveMyLists(d);
  return i === -1;
}

function hakimIsFollowing(id) { return hakimGetMyLists().following.includes(id); }

function hakimIsLater(id) { return hakimGetMyLists().later.includes(id); }

function hakimToggleLater(id) {
  const d = hakimGetMyLists();
  const i = d.later.indexOf(id);
  if (i === -1) d.later.unshift(id); else d.later.splice(i, 1);
  hakimSaveMyLists(d);
  return i === -1;
}

function hakimToggleFollowing(id) {
  const d = hakimGetMyLists();
  const i = d.following.indexOf(id);
  if (i === -1) d.following.unshift(id); else d.following.splice(i, 1);
  hakimSaveMyLists(d);
  return i === -1;
}

function hakimCreatePlaylist(name) {
  const d = hakimGetMyLists();
  const pl = { id: 'pl_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, courseIds: [] };
  d.playlists.push(pl);
  hakimSaveMyLists(d);
  return pl.id;
}

function hakimRenamePlaylist(plId, name) {
  const d = hakimGetMyLists();
  const pl = d.playlists.find(p => p.id === plId);
  if (pl && name) { pl.name = name; hakimSaveMyLists(d); }
}

function hakimDeletePlaylist(plId) {
  const d = hakimGetMyLists();
  d.playlists = d.playlists.filter(p => p.id !== plId);
  hakimSaveMyLists(d);
}

function hakimIsInPlaylist(plId, courseId) {
  const pl = hakimGetMyLists().playlists.find(p => p.id === plId);
  return !!(pl && pl.courseIds.includes(courseId));
}

function hakimTogglePlaylistCourse(plId, courseId) {
  const d = hakimGetMyLists();
  const pl = d.playlists.find(p => p.id === plId);
  if (!pl) return false;
  const i = pl.courseIds.indexOf(courseId);
  if (i === -1) pl.courseIds.unshift(courseId); else pl.courseIds.splice(i, 1);
  hakimSaveMyLists(d);
  return i === -1;
}

function hakimTx(k, d, v) { var t = (window.SITE_TEXT && window.SITE_TEXT[k]) || d; if (v) { for (var x in v) { t = t.split('{' + x + '}').join(v[x]); } } return t; }

function hakimShareCourse(id, name) {
  var url = new URL(hakimCourseHref(id), location.href).href;
  var site = (window.SITE_SETTINGS && window.SITE_SETTINGS.siteName) || '';
  var text = hakimTx('shareText', '🎁 لقيت لك كورس هيفيدك: «{name}» — مجاني وبالترتيب على {site}. افتحه دلوقتي وابدأ من أول حلقة 👇', { name: name, site: site || 'المنصة' });
  if (navigator.share) { navigator.share({ title: name, text: text, url: url }).catch(function () {}); return; }
  var full = text + '\n' + url;
  var enc = encodeURIComponent(full);
  var old = document.getElementById('hkShareSheet'); if (old) old.remove();
  var d = document.createElement('div'); d.id = 'hkShareSheet'; d.className = 'hk-share-sheet';
  d.innerHTML = '<div class="hk-share-box" role="dialog" aria-label="مشاركة"><div class="hk-share-title">' + hakimEscapeHtml(hakimTx('shareSheetTitle', '🎁 ابعت «{name}» لحد محتاجه', { name: name })) + '</div>' +
    '<div class="hk-share-sub">' + hakimEscapeHtml(hakimTx('shareSheetSub', 'كورس واحد ممكن يغيّر مسار صاحبك — ثانية واحدة وتبعته')) + '</div>' +
    '<a class="hk-share-opt wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + enc + '">واتساب</a>' +
    '<a class="hk-share-opt tg" target="_blank" rel="noopener" href="https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text) + '">تيليجرام</a>' +
    '<a class="hk-share-opt fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">فيسبوك</a>' +
    '<button type="button" class="hk-share-opt cp">نسخ الرابط</button><button type="button" class="hk-share-close">إغلاق</button></div>';
  document.body.appendChild(d);
  function close() { d.remove(); }
  d.addEventListener('click', function (e) { if (e.target === d || e.target.classList.contains('hk-share-close')) close(); });
  d.querySelector('.cp').addEventListener('click', function () {
    var done = function () { if (typeof hakimToast === 'function') hakimToast(hakimTx('shareSheetCopied', 'تم نسخ الرابط — الصقه لصاحبك ✅'), 'success'); close(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(full).then(done, close); else close();
  });
}

function hakimToast(msg, type) {
  let el = document.getElementById('hakimToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'hakimToast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.className = 'toast show' + (type ? ' ' + type : '');
  clearTimeout(el._hakimToastT);
  el._hakimToastT = setTimeout(() => { el.classList.remove('show'); }, 2500);
}

function hakimRenderMyListsDropdown() {
  const host = document.getElementById('myListsDropdown');
  if (!host) return;
  const d = hakimGetMyLists();
  let rows = `
    <a class="mylists-row is-all" href="mylists.html"><span class="name">عرض كل قوائمي</span></a>
    <a class="mylists-row" href="mylists.html?list=favorites"><span class="name">♥ ${hakimEscapeHtml((window.SITE_TEXT && window.SITE_TEXT.favoritesLabel) || 'المفضلة')}</span><span class="count">${d.favorites.length}</span></a>
    <a class="mylists-row" href="mylists.html?list=following"><span class="name">◔ ${hakimEscapeHtml((window.SITE_TEXT && window.SITE_TEXT.followingLabel) || 'المتابعة')}</span><span class="count">${d.following.length}</span></a>
    <a class="mylists-row" href="mylists.html?list=later"><span class="name">⏱ ${hakimEscapeHtml((window.SITE_TEXT && window.SITE_TEXT.laterLabel) || 'المشاهدة لاحقًا')}</span><span class="count">${d.later.length}</span></a>`;
  if (d.playlists.length) {
    rows += `<div class="mylists-divider"></div>` + d.playlists.map(pl =>
      `<a class="mylists-row" href="mylists.html?list=${encodeURIComponent(pl.id)}"><span class="name">▶ ${hakimEscapeHtml(pl.name)}</span><span class="count">${pl.courseIds.length}</span></a>`
    ).join('');
  }
  host.innerHTML = `
    <div class="mylists-rows">${rows}</div>
    <div class="mylists-divider"></div>
    <form class="mylists-new-form" id="myListsNewForm" autocomplete="off">
      <input type="text" id="myListsNewName" placeholder="${hakimEscapeHtml((window.SITE_TEXT && window.SITE_TEXT.newPlaylistPlaceholder) || 'اسم قائمة تشغيل جديدة')}" required>
      <button type="submit">+ ${hakimEscapeHtml((window.SITE_TEXT && window.SITE_TEXT.createBtn) || 'إنشاء')}</button>
    </form>`;
  const form = document.getElementById('myListsNewForm');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const input = document.getElementById('myListsNewName');
    const name = input.value.trim();
    if (!name) return;
    if (window.hakimAuthGate && hakimAuthGate('سجّل دخولك عشان تعمل قوائم وتحفظ كورساتك')) return; hakimCreatePlaylist(name);
    input.value = '';
    hakimRenderMyListsDropdown();
    hakimToast('تم إنشاء قائمة "' + name + '"', 'success');
  });
}

function hakimInitMyListsMenu() {
  const btn = document.getElementById('myListsBtn');
  const panel = document.getElementById('myListsDropdown');
  if (!btn || !panel) return;
  function open() { const o = document.getElementById('sectionsDropdown'), ob = document.getElementById('sectionsBtn'); if (o && ob) hakimSetDropdownOpen(ob, o, false); hakimRenderMyListsDropdown(); hakimSetDropdownOpen(btn, panel, true); }
  function close() { hakimSetDropdownOpen(btn, panel, false); }
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (panel.classList.contains('show')) close(); else open();
  });
  document.addEventListener('click', (e) => {
    if (panel.classList.contains('show') && !panel.contains(e.target) && !btn.contains(e.target)) close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

async function hakimRenderHomeAlertBanner(hostId) {
  const host = document.getElementById(hostId);
  if (!host) return;
  await Promise.all([hakimLoadScript('notifications.js'), hakimLoadScript('polls.js')]);
  const notif = (window.NOTIFICATIONS || []).slice(-1)[0];
  const pollsCount = (window.POLLS || []).length;
  if (!notif && pollsCount === 0) return;
  const parts = [];
  /* كل جزء له رابطه: الإشعار → notifications.html ، الاستطلاع → polls.html (كان الاتنين بيروحوا للإشعارات) */
  const lk = 'color:inherit;text-decoration:none';
  if (notif) parts.push(`<a href="notifications.html" style="${lk}">📢 ${hakimEscapeHtml(notif.title || '')}</a>`);
  if (pollsCount > 0) parts.push(`<a href="polls.html" style="${lk}">📋 فيه ${pollsCount} استطلاع جديد</a>`);
  const moreHref = notif ? 'notifications.html' : 'polls.html';
  host.innerHTML = `
    <div class="home-alert-banner">
      <svg viewBox="0 0 24 24"><path d="M12 22a2 2 0 002-2h-4a2 2 0 002 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4a1.5 1.5 0 00-3 0v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1z"/></svg>
      <span>${parts.join(' — ')}</span>
      <a href="${moreHref}">التفاصيل ←</a>
    </div>`;
}

function hakimLazyFade(img) {
  if (img.complete && img.naturalWidth > 0) { img.classList.add('loaded'); return; }
  img.addEventListener('load', () => img.classList.add('loaded'));
  img.addEventListener('error', () => img.classList.add('loaded'));
}

function hakimSbConfig() {
  const s = window.SITE_SETTINGS || {};
  return { url: s.supabaseUrl || '', anonKey: s.supabaseAnonKey || '' };
}

function hakimSbReady() {
  const c = hakimSbConfig();
  return !!(c.url && c.anonKey);
}

async function hakimSbInsert(table, row) {
  const { url, anonKey } = hakimSbConfig();
  if (!url || !anonKey) return false;
  /* لو الزائر مسجّل دخول نبعت توكنه عشان السيرفر يربط الرسالة بحسابه (وتوصله ردود الإدارة هناك) */
  const post = (token) => hakimFetchT(`${url}/rest/v1/${table}`, {
    method: 'POST',
    headers: { 'apikey': anonKey, 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
    body: JSON.stringify(row)
  });
  try {
    let tok = '';
    try { if (window.HakimAccount && HakimAccount.token) tok = await HakimAccount.token(); } catch (e) {}
    let res = await post(tok || anonKey);
    if (!res.ok && tok && (res.status === 401 || res.status === 403)) res = await post(anonKey);
    return res.ok;
  } catch (e) { return false; }
}

async function hakimSbUpsert(table, row, conflictCols) {
  const { url, anonKey } = hakimSbConfig();
  if (!url || !anonKey) return false;
  try {
    const res = await hakimFetchT(`${url}/rest/v1/${table}?on_conflict=${conflictCols}`, {
      method: 'POST',
      headers: { 'apikey': anonKey, 'Authorization': `Bearer ${anonKey}`, 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(row)
    });
    return res.ok;
  } catch (e) { return false; }
}

function hakimFetchT(url, opts, ms) {
  if (typeof AbortController === 'undefined') return fetch(url, opts);
  const ac = new AbortController(), timer = setTimeout(() => { try { ac.abort(); } catch (e) {} }, ms || 10000);
  return fetch(url, Object.assign({}, opts, { signal: ac.signal })).finally(() => clearTimeout(timer));
}

async function hakimSbRpc(fn, params) {
  const { url, anonKey } = hakimSbConfig();
  if (!url || !anonKey) return null;
  try {
    const res = await hakimFetchT(`${url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { 'apikey': anonKey, 'Authorization': `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(params || {})
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) { return null; }
}

/* 📦 نتائج الاستطلاعات تظهر فورًا: آخر نسخة عند الزائر، وإلا اللقطة اللي الأدمن نشرها (poll-results.js)، وبعدها الحي من Supabase */
function hakimPollSeed(pid) {
  let r = null;
  try { r = JSON.parse(localStorage.getItem('hk_pr_' + pid) || 'null'); } catch (e) {}
  r = r || (window.HK_SNAP && window.HK_SNAP.polls && window.HK_SNAP.polls[pid]);
  return (r && r.votes) ? { votes: Object.assign({}, r.votes), voters: Number(r.voters) || 0 } : { votes: {}, voters: 0 };
}
function hakimPollSave(pid, res) { try { localStorage.setItem('hk_pr_' + pid, JSON.stringify(res)); } catch (e) {} }

async function hakimSbSelect(pathWithQuery) {
  const { url, anonKey } = hakimSbConfig();
  if (!url || !anonKey) return null;
  try {
    const res = await fetch(`${url}/rest/v1/${pathWithQuery}`, {
      headers: { 'apikey': anonKey, 'Authorization': `Bearer ${anonKey}` }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) { return null; }
}

function hakimShowMaintenanceIfNeeded() {
  const s = window.SITE_SETTINGS || {};
  if (!s.maintenanceMode) return false;
  location.replace('maintenance.html');
  return true;
}

async function hakimInjectCustomCode() {
  const s = window.SITE_SETTINGS || {};
  if (!s.customCode || !hakimSbReady()) return;
  try {
    const rows = await hakimSbSelect('site_config?key=eq.ads&select=value');
    const adsEnabled = !!(rows && rows[0] && rows[0].value && rows[0].value.enabled);
    if (!adsEnabled) return;
  } catch (e) { return; }
  try {
    const holder = document.createElement('div');
    holder.innerHTML = s.customCode;
    Array.from(holder.childNodes).forEach(node => {
      if (node.tagName === 'SCRIPT') {
        const s2 = document.createElement('script');
        Array.from(node.attributes || []).forEach(a => s2.setAttribute(a.name, a.value));
        if (!node.src) s2.textContent = node.textContent;
        document.body.appendChild(s2);
      } else {
        document.body.appendChild(node);
      }
    });
  } catch (e) { /* كود مخصص خاطئ — يتجاهل بصمت عشان ميكسرش باقي الصفحة */ }
}

function hakimSessionId() {
  let sid = localStorage.getItem('hakim_session_id');
  if (!sid) {
    sid = 'sid_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2);
    localStorage.setItem('hakim_session_id', sid);
  }
  return sid;
}

function hakimDetectAdblock() {
  return new Promise((resolve) => {
    const bait = document.createElement('div');
    bait.className = 'ad-banner ads ad-container adsbox'; bait.setAttribute('data-hk-bait', '');
    bait.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;';
    document.body.appendChild(bait);
    setTimeout(() => {
      const blocked = !bait.offsetParent || bait.offsetHeight === 0 || getComputedStyle(bait).display === 'none';
      bait.remove();
      resolve(blocked);
    }, 100);
  });
}

async function hakimDetectCountry() {
  try {
    const cached = sessionStorage.getItem('hakim_country');
    if (cached) return cached;
    const res = await fetch('https://ipapi.co/json/');
    if (!res.ok) return '';
    const data = await res.json();
    const country = data.country_name || '';
    sessionStorage.setItem('hakim_country', country);
    return country;
  } catch (e) { return ''; }
}

function hakimVisitMeta() {
  let m = null; try { m = JSON.parse(sessionStorage.getItem('hakim_visit_meta')); } catch (e) {}
  if (m) return m;
  const ua = navigator.userAgent || '';
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  let host = ''; try { host = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
  let source = 'direct';
  if (standalone) source = 'pwa';
  else if (host && host !== location.hostname) source = /google\./.test(host) ? 'google' : (/bing\.|yahoo\.|duckduckgo|yandex|baidu|ecosia/.test(host) ? 'search' : (/facebook|fb\.|instagram|twitter|t\.co|x\.com|tiktok|youtube|youtu\.be|telegram|t\.me|whatsapp|snapchat|reddit|pinterest/.test(host) ? 'social' : 'referral'));
  const device = (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) ? 'tablet' : (/Mobi|Android|iPhone|iPod/i.test(ua) ? 'mobile' : 'desktop');
  const os = /Android/i.test(ua) ? 'android' : (/iPhone|iPad|iPod/i.test(ua) ? 'ios' : (/Windows/i.test(ua) ? 'windows' : (/Mac OS/i.test(ua) ? 'mac' : (/Linux|CrOS/i.test(ua) ? 'linux' : 'other'))));
  m = { source, device, os, lang: String(navigator.language || '').slice(0, 20) };
  try { sessionStorage.setItem('hakim_visit_meta', JSON.stringify(m)); } catch (e) {}
  return m;
}

function hakimVisitorId() {
  try { let v = localStorage.getItem('hakim_vid'); if (!v) { v = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem('hakim_vid', v); } return v; } catch (e) { return null; }
}

async function hakimTrackPageView(page, courseId, episodeIndex, section) {
  if (!hakimSbReady()) return;
  const [country, isAdblock] = await Promise.all([hakimDetectCountry(), hakimDetectAdblock()]);
  const row = { session_id: hakimSessionId(), page, course_id: courseId || null, episode_index: episodeIndex != null ? episodeIndex : null, country, is_adblock: isAdblock };
  const m = hakimVisitMeta();
  const ext1 = { source: m.source, device: m.device, os: m.os, lang: m.lang, section: section ? String(section).slice(0, 60) : null };
  const ext2 = Object.assign({ visitor_id: hakimVisitorId() }, ext1);
  /* 3 مستويات: الكامل (hakim-database.sql) ← الإضافي (hakim-database.sql) ← الأساسي. لو العمود مش موجود بينزل مستوى ويفتكره للجلسة */
  let tier = 2; try { const s = sessionStorage.getItem('hakim_pv_tier'); if (s !== null) tier = parseInt(s, 10); } catch (e) {}
  while (tier >= 0) {
    const body = tier === 2 ? Object.assign({}, row, ext2) : (tier === 1 ? Object.assign({}, row, ext1) : row);
    if (await hakimSbInsert('page_views', body)) return;
    tier--; try { sessionStorage.setItem('hakim_pv_tier', String(tier)); } catch (e) {}
  }
}
