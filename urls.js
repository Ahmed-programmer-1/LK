/* مولّد روابط الأعمال والحلقات — مصدر واحد لكل الصفحات.
   الشكل:  /course/<العمل>/            ← صفحة العمل (الموسم الأول)
           /course/<العمل>/s2/          ← صفحة الموسم الثاني
           /course/<العمل>/s1/ep5.html   ← صفحة الحلقة
   كلمة "course" في الرابط = إعداد urlWord (الأدمن ← محرر النصوص). لو غيّرتها لازم "إعادة توليد كل الصفحات". */
(function () {
  var W = window;
  /* 🎨 لون الموقع المختار (من الملف الشخصي) — بيتطبّق فورًا قبل الرسم عشان ما يبقاش فيه وميض */
  try { var __ac = localStorage.getItem('hakim_accent'); if (/^(blue|green|purple|orange|pink)$/.test(__ac)) document.documentElement.setAttribute('data-accent', __ac); } catch (e) {}
  /* رقم نسخة الموقع الواحد (site-version.js): الأدمن بيزوّده تلقائيًا مع كل حفظ → روابط الملفات ?v=<الرقم> بتفضل ثابتة والكاش شغّال لحد أول تعديل فعلي،
     بدل ?v= اللي كان بيتغيّر كل 30 ثانية ويلغي الكاش. بيتحمّل هنا بشكل متزامن قبل أي سكربت تاني. */
  if (!W.HAKIM_V && !W.__HK_NOVER) { try { document.write('<script src="site-version.js"><\/script>'); } catch (e) {} }
  W.hakimVer = function () { return W.HAKIM_V || Math.floor(Date.now() / 600000); };   /* لو الملف مش موجود: نسخة بتتجدد كل 10 دقايق بدل 30 ثانية */
  /* 🔄 نبض النسخة: بعد ما الصفحة تفتح بنسأل السيرفر (من غير كاش) عن رقم النسخة الحالي. لو اتغيّر (الأدمن عمل حفظ/تحديث شامل) بنجبر المتصفح
     يجيب أحدث نسخة: نحدّث كاش الصفحة وكل سكربتاتها وتنسيقاتها بـcache:'reload' ونمسح كاش الـservice worker ونعمل reload. ده بيحصل تلقائيًا أول
     ما الزائر يفتح الصفحة؛ ولو رجع للتبويب بعد وقت بنعرض شريط "تحديث الآن" بدل ما نقاطعه (ممكن يكون بيشاهد حلقة). */
  (function () {
    try {
      if (W.top !== W || W.__HK_NOHEARTBEAT || /bot|crawl|spider|slurp|lighthouse|pagespeed|gtmetrix|ptst/i.test(navigator.userAgent || '') ||   /* زواحف محركات البحث وأدوات القياس: ما نعملش لهم reload ولا نغيّر الصفحة اللي بيفهرسوها */
           /(^|\/)admin(\.html)?$/i.test(W.location.pathname) || !W.fetch) return;
      var lastCheck = 0, busy = false, touched = false;   /* لو الزائر لمس/ضغط أي حاجة قبل الفحص ما نعملش reload تلقائي (بنعرض شريط التحديث بدلها) */
      ['pointerdown','keydown','touchstart','wheel'].forEach(function (ev) { W.addEventListener(ev, function () { touched = true; }, { passive: true, capture: true }); });   /* رقم النسخة بيتقري وقت الفحص (ملف site-version.js بيتنفّذ بعد urls.js) */
      function sameOrigin(u) { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return false; } }
      function refreshAll(cb) {
        var urls = [location.href.split('#')[0], 'site-version.js'];
        [].forEach.call(document.querySelectorAll('script[src],link[rel="stylesheet"]'), function (el) { var s = el.src || el.href; if (s && sameOrigin(s)) urls.push(s); });
        var jobs = urls.map(function (s) { return fetch(s, { cache: 'reload' }).catch(function () {}); });
        if (W.caches && caches.keys) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }).catch(function () {}));
        Promise.all(jobs).then(cb, cb);
      }
      function banner(latest) {
        if (document.getElementById('hkUpdBar')) return;
        var d = document.createElement('div'); d.id = 'hkUpdBar';
        d.style.cssText = 'position:fixed;left:50%;bottom:calc(76px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:3000;background:#1b1b1e;color:#fff;border:1px solid #e5202c;border-radius:999px;padding:9px 16px;font:600 .85rem/1.4 inherit;display:flex;gap:10px;align-items:center;box-shadow:0 8px 30px rgba(0,0,0,.5);max-width:92vw';
        d.innerHTML = '<span>🔄 في نسخة جديدة من الموقع</span><button type="button" style="background:#e5202c;color:#fff;border:0;border-radius:999px;padding:5px 12px;font:inherit;cursor:pointer">تحديث الآن</button>';
        d.querySelector('button').onclick = function () { d.firstChild.textContent = 'جارٍ التحديث...'; refreshAll(function () { location.reload(); }); };
        document.body.appendChild(d);
      }
      function check(auto) {
        var cur = W.HAKIM_V; if (!cur || busy) return; busy = true; lastCheck = Date.now();
        fetch('site-version.js?c=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
          busy = false; var m = /HAKIM_V\s*=\s*"([^"]+)"/.exec(t || ''); if (!m || m[1] === cur) return;
          var k = 'hakim_upd_' + m[1], tried = 0; try { tried = +(sessionStorage.getItem(k) || 0); } catch (e) {}
          if (tried >= 1) { return; }   /* حماية من حلقة reload لو السيرفر لسه بيقدّم نسخة قديمة */
          if (auto && !touched) { try { sessionStorage.setItem(k, '1'); } catch (e) {} refreshAll(function () { location.reload(); }); } else banner(m[1]);
        }).catch(function () { busy = false; });
      }
      function start() { setTimeout(function () { check(true); }, 1800); }
      if (document.readyState === 'complete') start(); else W.addEventListener('load', start);
      document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - lastCheck > 300000) check(false); });
    } catch (e) {}
  })();
  function word() {
    var w = W.__HK_URLWORD || (W.SITE_TEXT && W.SITE_TEXT.urlWord) || (W.SITE_SETTINGS && W.SITE_SETTINGS.urlWord) || 'course';
    w = String(w).toLowerCase().replace(/[^a-z0-9-]/g, '');
    return w || 'course';
  }
  function parts(id) {
    var e = (W.COURSES_INDEX || {})[id] || null;
    var root = (e && e.seriesId) || id, s = e ? (parseInt(e.seasonNumber, 10) || 1) : 1;
    return { root: root, s: s };
  }
  function eps() { return !(W.SITE_SETTINGS && W.SITE_SETTINGS.episodePages === false); }
  W.hakimUrlWord = word;
  /* المسارات نسبية لجذر الموقع (من غير / في الأول) عشان تشتغل على جذر دومين وكمان تحت اسم الريبو على GitHub Pages (/REPO/).
     الصفحات الجذرية بتحلّها نسبةً لمكانها، والصفحات المتداخلة فيها <base href> فبتتحل نسبةً لجذر الموقع. */
  W.hakimCoursePath = function (id) { var p = parts(id); return word() + '/' + encodeURIComponent(p.root) + '/' + (p.s > 1 ? 's' + p.s + '/' : ''); };
  W.hakimEpPath = function (id, n) { var p = parts(id); return word() + '/' + encodeURIComponent(p.root) + '/s' + p.s + '/ep' + n + '.html'; };
  /* رابط مطلق (للـpushState والـcanonical): بيتحل نسبةً لـ document.baseURI */
  W.hakimAbsUrl = function (rel) { try { return new URL(rel, document.baseURI).href; } catch (e) { return rel; } };
  /* href جاهز: بدون n = صفحة العمل، ومعاه n = صفحة الحلقة (أو ?ep= لو صفحات الحلقات مقفولة / أكتر من 300) */
  W.hakimCourseHref = function (id, n) {
    n = parseInt(n, 10);
    if (!n || n < 1) return W.hakimCoursePath(id);
    return (eps() && n <= 300) ? W.hakimEpPath(id, n) : W.hakimCoursePath(id) + '?ep=' + n;
  };
})();
/* حاجز مانع الإعلانات (مجلد adwall/ المستقل): بيتحمّل في كل الصفحات الحالية والجديدة، ويقرر بنفسه حسب إعداد الأدمن */
(function () { var go = function () { var s = document.createElement('script'); s.src = new URL('adwall/adwall.js', document.baseURI).href; s.defer = true; document.head.appendChild(s); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); })();
/* ⚡ التجهيز بالخلفية (prefetch.js) */
(function () { var add = function () { var s = document.createElement('script'); s.src = new URL('prefetch.js', document.baseURI || location.href).href; s.async = true; (document.head || document.documentElement).appendChild(s); };
  if (document.readyState === 'complete') add(); else window.addEventListener('load', add, { once: true }); })();
