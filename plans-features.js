/* plans-features.js — مكتبة مزايا الباقات (بتتحمّل في صفحة الاشتراكات وفي الأدمن).
   live:true  = الميزة بتتفعّل فعليًا في الموقع تلقائيًا بمجرد ما تبقى في باقة المشترك (الكود: get_my_controls ← account.js ← ads.js / anti-popup.js / profile.html).
   live:false = ميزة جاهزة كنص عرض فقط (لسه ما اتبنتش في الموقع) — الأدمن بيشوف تحذير ولا تبيعها قبل ما تتبني.
   fire:true  = بتظهر داخل برواز ناري مميز (ميزة الباقة الأغلى). */
window.HK_FEATURES = [
  { k: 'noads',    icon: '🚫', live: true,  label: 'بدون إعلانات أثناء تصفّح الموقع', hint: 'يقفل إعلانات الموقع (بانرات/منبثقة/توجيه/عائمة) — منفصلة تمامًا عن إعلانات مشغّل الفيديو' },
  { k: 'vidnoads', icon: '🔥', live: true,  fire: true, label: 'لا إعلانات على مشغّل الفيديو', sub: 'بيتفعّل لك أقوى مزيل إعلانات طوال مدة اشتراكك', hint: 'ميزة منفصلة: يقفل إعلانات مشغّل المنصة ويفعّل أقوى مزيل إعلانات للفيديو طول مدة الاشتراك. يُنصح بوضعها في أغلى باقة فقط' },
  { k: 'badge',    icon: '🏅', live: true,  label: 'شارة مميزة بجانب اسمك', hint: 'تظهر في صفحة ملفك الشخصي' },
  { k: 'frame',    icon: '🖼️', live: true,  label: 'إطار مميز لصورة ملفك الشخصي', hint: 'إطار متوهّج حول صورتك في صفحة الملف' },
  { k: 'batch',    icon: '⬇️', live: true,  label: 'تحميل حتى {n} حلقة معًا', param: { name: 'n', def: 10 }, hint: 'صفحة 📦 التحميل المتعدد في الحلقة — محتاجة خدمة التحميل على الـVPS (الأدمن ← الاشتراكات ← ربط Patreon ← 📦 خدمة التحميل المتعدد)' },
  { k: 'early',    icon: '⏰', live: true, label: 'مشاهدة الحلقات الجديدة قبل الجميع (وصول مبكر)', hint: 'من الأدمن ← الاشتراكات ← ربط Patreon ← 🆔 معرّفات الفيديوهات (حماية early + تاريخ النزول)' },
  { k: 'hq',       icon: '✨', live: true, label: 'جودة عالية وسيرفرات حصرية', hint: 'سيرفر حصري = سطر بحماية hq في 🆔 معرّفات الفيديوهات' },
  { k: 'priority', icon: '⭐', live: true, label: 'أولوية في طلب الأعمال والدعم الفني', hint: 'رسايل/اقتراحات/شكاوى المشترك بتظهر في الأدمن بعلامة ⭐ وفوق' },
  { k: 'nowait',   icon: '⚡', live: true, label: 'تحميل مباشر بدون انتظار', hint: 'بيتخطّى صفحة الانتظار (شريط التقدم + الإعلانات)' },
  { k: 'devices',  icon: '📱', live: true, label: 'المشاهدة على {n} أجهزة معًا', param: { name: 'n', def: 3 }, hint: 'بيشتغل لما تحط «الحد الأساسي للأجهزة» أكبر من 0 في الأدمن' },
  { k: 'vote',     icon: '🗳️', live: true, label: 'التصويت على الأعمال القادمة', hint: 'استطلاع «🗳 للمشتركين بس» من محرر الاستطلاعات' }
];
window.HK_FEATURE = function (f) { f = f || {}; return (window.HK_FEATURES || []).filter(function (x) { return x.k === f.k; })[0] || null; };
/* نص الميزة للعرض (بدون HTML) — label المخصّص بتاع الأدمن بيغلب نص المكتبة */
window.HK_FEATURE_TEXT = function (f) { var lib = window.HK_FEATURE(f); var t = (f && f.label) || (lib && lib.label) || ''; if (f && f.v != null && f.v !== '') t = t.replace('{n}', f.v); return t; };
window.HK_FEATURE_ICON = function (f) { var lib = window.HK_FEATURE(f); return (lib && lib.icon) || '✓'; };
