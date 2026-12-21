/* وحدات الأدمن: أي تبويب/ميزة جديدة للأدمن = ملف جديد + سطر هنا، من غير ما نعدّل admin.html */
window.ADMIN_MODULES = ['admin-future.js', 'admin-health.js'];
(function () { var l = (window.ADMIN_MODULES || []).slice(), next = function () { var f = l.shift(); if (!f) return; var s = document.createElement('script'); s.src = f + '?v=' + (window.HAKIM_V || 1); s.onload = next; s.onerror = next; document.head.appendChild(s); }; next(); })();
