/* 🧩 مركز التحكم في الخدمات — بيكلّم Edge Function اسمها services. مفيش أي مفتاح سري في المتصفح. */
(function () {
  const actions = document.querySelector('.header-actions'), after = document.getElementById('changeDomainBtn');
  if (!actions) return;
  const btn = document.createElement('button');
  btn.className = 'icon-btn'; btn.id = 'servicesBtn'; btn.title = 'مركز التحكم في الخدمات'; btn.setAttribute('aria-label', 'مركز الخدمات'); btn.style.cssText = 'font-size:18px;line-height:1'; btn.textContent = '🧩';
  actions.insertBefore(btn, after || null);

  const h = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const FIELDS = {
    supabase: [
      ['site_url', 'رابط الموقع (Site URL)', 'text'], ['uri_allow_list', 'روابط الرجوع المسموحة (كل رابط في سطر)', 'list'],
      ['smtp_sender_name', 'اسم مرسل الإيميلات', 'text'], ['mailer_subjects_confirmation', 'عنوان إيميل تأكيد الحساب', 'text'],
      ['mailer_templates_confirmation_content', 'نص إيميل تأكيد الحساب (HTML)', 'area'], ['mailer_subjects_recovery', 'عنوان إيميل استعادة كلمة السر', 'text'],
      ['mailer_templates_recovery_content', 'نص إيميل استعادة كلمة السر (HTML)', 'area'], ['rate_limit_email_sent', 'أقصى عدد إيميلات في الساعة', 'number'],
      ['password_min_length', 'أقل طول لكلمة سر المستخدم', 'number'], ['disable_signup', 'إيقاف التسجيل الجديد', 'check']],
    secrets: [['SITE_URL', 'رابط الموقع لدالة Patreon (SITE_URL)', 'text'], ['ALLOWED_ORIGIN', 'العناوين المسموح لها بالأدمن (ALLOWED_ORIGIN)', 'text']],
    onesignal: [['site_name', 'اسم الموقع في الإشعارات', 'text'], ['chrome_web_origin', 'رابط الموقع للإشعارات', 'text'], ['chrome_web_default_notification_icon', 'أيقونة الإشعارات (رابط png)', 'text'], ['name', 'اسم التطبيق الداخلي', 'text']],
    github: [['cname', 'الدومين الخاص', 'text'], ['https_enforced', 'فرض HTTPS', 'check']]
  };
  const TITLES = { supabase: 'Supabase — التسجيل والإيميلات', secrets: 'Supabase — أسرار رابط الموقع', onesignal: 'OneSignal — إشعارات الجهاز', github: 'GitHub Pages — الدومين' };
  const SETUP = { supabase: 'HK_SUPABASE_TOKEN', secrets: 'HK_SUPABASE_TOKEN', onesignal: 'HK_ONESIGNAL_ORG_KEY', github: 'HK_GITHUB_PAGES_TOKEN' };
  const ORDER = ['supabase', 'secrets', 'onesignal', 'github'];
  let modal, cur = {}, busy = false;
  const $m = (s) => modal.querySelector(s);

  async function api(body) {
    if (!(await secLoadPublicCfg())) throw new Error('رابط Supabase مش متضبط في إعدادات الموقع');
    let res;
    try { res = await __nativeFetch(`${SEC.url}/functions/v1/services`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SEC.anon, Authorization: `Bearer ${SEC.anon}`, 'x-admin-token': SEC.token }, body: JSON.stringify(body) }); }
    catch (e) { throw new Error('تعذّر الاتصال بالدالة services — اتأكد إنها منشورة'); }
    if (res.status === 404) throw new Error('الدالة services لسه مش منشورة على Supabase');
    let j = {}; try { j = await res.json(); } catch (e) {}
    if (res.status === 401) throw new Error('جلسة الأدمن انتهت — اعمل تسجيل خروج وادخل تاني');
    if (!res.ok || j.ok === false) throw new Error(j.error || `فشل الاتصال (${res.status})`);
    return j;
  }

  const norm = (type, v) => type === 'check' ? !!v : type === 'list' ? String(v || '').split(/[,\n]/).map((s) => s.trim()).filter(Boolean).join('\n') : String(v == null ? '' : v).replace(/\r\n/g, '\n').trim();
  function fieldHtml(svc, [key, label, type]) {
    const v = norm(type, cur[svc][key]), id = `sv_${svc}_${key}`;
    if (type === 'check') return `<div class="field"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="${id}" ${v ? 'checked' : ''} ${svc === 'github' && v ? 'disabled' : ''}> ${h(label)}</label></div>`;
    if (type === 'area' || type === 'list') return `<div class="field"><label>${h(label)}</label><textarea id="${id}" dir="${type === 'list' ? 'ltr' : 'auto'}" rows="${type === 'area' ? 6 : 4}">${h(v)}</textarea></div>`;
    return `<div class="field"><label>${h(label)}</label><input type="text" id="${id}" dir="auto" inputmode="${type === 'number' ? 'numeric' : 'text'}" value="${h(v)}"></div>`;
  }
  function changesOf(svc) {
    const out = {};
    if (!cur[svc]) return out;
    for (const [key, , type] of FIELDS[svc]) {
      const el = $m(`#sv_${svc}_${key}`); if (!el) continue;
      const now = norm(type, type === 'check' ? el.checked : el.value);
      if (now === norm(type, cur[svc][key])) continue;
      out[key] = type === 'number' ? Number(now) : type === 'list' ? now.split('\n').join(',') : now;
    }
    return out;
  }
  function mark() {
    if (!modal) return;
    let total = 0;
    for (const svc of ORDER) {
      const ch = changesOf(svc), n = Object.keys(ch).length; total += n;
      for (const [key] of FIELDS[svc]) { const el = $m(`#sv_${svc}_${key}`); if (el) el.style.borderColor = key in ch ? 'var(--red)' : ''; }
      const b = $m(`[data-apply="${svc}"]`); if (b) { b.disabled = busy || !n; b.textContent = n ? `طبّق (${n})` : 'مفيش تغيير'; }
    }
    const all = $m('#svApplyAll'); if (all) { all.disabled = busy || !total; all.textContent = total ? `✅ طبّق كل التغييرات (${total})` : 'مفيش تغييرات'; }
  }

  function render(st) {
    cur = {};
    if (st.supabase.values) { cur.supabase = st.supabase.values; cur.secrets = st.secrets; }
    if (st.onesignal.values) cur.onesignal = st.onesignal.values;
    if (st.github.values) cur.github = st.github.values;
    const src = { supabase: st.supabase, secrets: st.supabase, onesignal: st.onesignal, github: st.github };
    const card = (svc) => {
      const s = src[svc];
      let body;
      if (!s.configured) body = `<p class="hint">مش متفعّلة: ضيف السر <b dir="ltr">${SETUP[svc]}</b> في Supabase → Edge Functions → Secrets.</p>`;
      else if (s.error) body = `<p class="hint" style="color:var(--red)">تعذّرت القراءة: ${h(s.error)}</p>`;
      else {
        let extra = '';
        if (svc === 'onesignal' && st.onesignal.values.subscribers != null) extra = `<p class="hint">المشتركين في الإشعارات: ${h(st.onesignal.values.subscribers)} — تغيير الرابط معناه إنهم لازم يشتركوا من جديد.</p>`;
        if (svc === 'github') extra = `<p class="hint">حالة النشر: ${h(st.github.values.status || '—')} • الشهادة: ${h(st.github.values.certificate || '—')} ${h(st.github.values.certificate_expires || '')}</p>`;
        body = extra + FIELDS[svc].map((f) => fieldHtml(svc, f)).join('') + `<button type="button" class="btn-primary" data-apply="${svc}">طبّق</button><div data-result="${svc}"></div>`;
      }
      return `<details ${s.configured ? '' : 'open'} style="border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px"><summary style="cursor:pointer;font-weight:700">${h(TITLES[svc])} ${s.configured && !s.error ? '🟢' : s.error ? '🔴' : '⚪'}</summary><div style="margin-top:12px">${body}</div></details>`;
    };
    $m('#svCards').innerHTML = ORDER.map(card).join('') +
      `<details style="border:1px solid var(--line);border-radius:12px;padding:12px"><summary style="cursor:pointer;font-weight:700">Patreon — للعرض فقط</summary><div style="margin-top:12px"><p class="hint">Patreon ما بيتغيّرش من هنا، ومش محتاج تعديل لما الدومين يتغيّر.</p><button type="button" class="btn-secondary" id="svPatreon">اعرض الباقات من Patreon</button><div id="svPatreonOut"></div></div></details>`;
    mark();
  }

  /* يجهّز القيم لدومين جديد في الخانات — من غير ما يطبّق حاجة */
  function fillDomain() {
    let u; try { const raw = $m('#svDomain').value.trim(); u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw); } catch (e) { u = null; }
    if (!u || !u.hostname.includes('.')) { toast('اكتب دومين صحيح، مثال: example.com', 'error'); return; }
    const origin = 'https://' + u.host, url = origin + '/';
    const set = (svc, key, v) => { const el = $m(`#sv_${svc}_${key}`); if (el && !el.disabled) { if (el.type === 'checkbox') el.checked = !!v; else el.value = v; const d = el.closest('details'); if (d) d.open = true; } };
    const list = (s, sep) => String(s || '').split(sep).map((x) => x.trim()).filter(Boolean);
    set('supabase', 'site_url', url);
    set('supabase', 'uri_allow_list', [...new Set([...list(cur.supabase && cur.supabase.uri_allow_list, /[,\n]/), origin + '/**'])].join('\n'));
    set('secrets', 'SITE_URL', url);
    set('secrets', 'ALLOWED_ORIGIN', [...new Set([...list(cur.secrets && cur.secrets.ALLOWED_ORIGIN, ',').map((x) => x.replace(/\/$/, '')), location.origin, origin])].join(','));
    set('onesignal', 'chrome_web_origin', origin);
    const icon = cur.onesignal && cur.onesignal.chrome_web_default_notification_icon;
    set('onesignal', 'chrome_web_default_notification_icon', url + (String(icon || '').split('?')[0].split('/').pop() || 'icon-512.png'));
    if (cur.github && cur.github.cname !== u.host) set('github', 'cname', u.host);
    $m('#svDns').style.display = '';
    mark();
    toast('القيم اتجهّزت — راجعها، وبعدين اكتب كلمة السر ودوس «طبّق»', 'info');
  }

  async function apply(services) {
    if (busy) return;
    const password = $m('#svPass').value;
    const plan = services.map((svc) => [svc, changesOf(svc)]).filter(([, c]) => Object.keys(c).length);
    if (!plan.length) return;
    if (!password) { toast('اكتب كلمة سر الأدمن للتأكيد', 'error'); $m('#svPass').focus(); return; }
    const lines = plan.map(([svc, c]) => `• ${TITLES[svc]}:\n` + Object.keys(c).map((k) => { const f = FIELDS[svc].find((x) => x[0] === k); const short = (v) => { const s = String(v).replace(/\s+/g, ' '); return s.length > 60 ? s.slice(0, 60) + '…' : s || '(فاضي)'; }; return f[2] === 'area' ? `   - ${f[1]}: نص جديد` : `   - ${f[1]}: ${short(cur[svc][k])} ← ${short(c[k])}`; }).join('\n')).join('\n');
    if (!confirm('هيتغيّر الآتي:\n\n' + lines + '\n\nمتأكد؟')) return;
    busy = true; mark();
    const summary = [];
    try {
      for (const [svc, changes] of plan) {
        const out = $m(`[data-result="${svc}"]`);
        out.innerHTML = '<p class="hint">جارٍ التطبيق…</p>';
        try {
          const j = await api({ action: 'apply', service: svc, changes, password });
          out.innerHTML = j.results.map((r) => { const f = FIELDS[svc].find((x) => x[0] === r.field); return `<p class="hint">${r.ok ? '✅' : '❌'} ${h(f ? f[1] : r.field)}${r.error ? ' — ' + h(r.error) : ''}</p>`; }).join('');
          j.results.forEach((r) => { summary.push(r.ok); if (r.ok) { const f = FIELDS[svc].find((x) => x[0] === r.field); if (f) { const el = $m(`#sv_${svc}_${r.field}`); cur[svc][r.field] = f[2] === 'check' ? el.checked : el.value; } } });
          out.closest('details').open = true;
        } catch (e) {
          out.innerHTML = `<p class="hint" style="color:var(--red)">❌ ${h(e.message)}</p>`; out.closest('details').open = true; summary.push(false);
          if (/كلمة سر|محاولات/.test(e.message)) break;   /* ما نكررش كلمة سر غلط على باقي الخدمات */
        }
      }
    } finally { busy = false; mark(); }
    const bad = summary.filter((x) => !x).length;
    toast(bad ? `تم مع ${bad} خطأ — راجع النتائج تحت كل خدمة` : 'تم تطبيق كل التغييرات ✅', bad ? 'error' : 'success');
  }

  async function patreon() {
    const out = $m('#svPatreonOut'); out.innerHTML = '<p class="hint">جارٍ القراءة…</p>';
    try {
      await secLoadPublicCfg();
      const r = await __nativeFetch(SEC.url + '/functions/v1/patreon/check', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', apikey: SEC.anon, Authorization: 'Bearer ' + SEC.anon, 'x-admin-token': SEC.token }, body: '{}' });
      const j = await r.json();
      if (!j.ok) { out.innerHTML = `<p class="hint">تعذّرت القراءة (${h(j.reason || j.error || r.status)})</p>`; return; }
      out.innerHTML = `<p class="hint">الصفحة: <b dir="ltr">${h(j.vanity)}</b> • ${j.published ? 'منشورة' : 'غير منشورة'} • ${h(j.currency)}</p>` + j.tiers.map((t) => `<p class="hint">• <span dir="auto">${h(t.title)}</span> — ${(t.amount_cents / 100).toFixed(2)} ${h(j.currency)} ${t.published ? '' : '(مخفية)'}</p>`).join('');
    } catch (e) { out.innerHTML = `<p class="hint">❌ ${h(e.message)}</p>`; }
  }

  async function load() {
    $m('#svCards').innerHTML = '<p class="hint">جارٍ قراءة الإعدادات من الخدمات…</p>';
    try { render(await api({ action: 'status' })); }
    catch (e) { $m('#svCards').innerHTML = `<p class="hint" style="color:var(--red)">❌ ${h(e.message)}</p><button type="button" class="btn-secondary" id="svRetry">إعادة المحاولة</button>`; }
  }

  function open() {
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'admin-overlay'; modal.id = 'servicesModal';
      modal.innerHTML = `<div class="admin-card" style="max-width:640px;width:94vw;margin:0;max-height:92vh;overflow:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2 style="margin:0">🧩 مركز الخدمات</h2><button type="button" class="btn-secondary" id="svClose">إغلاق</button></div>
        <div class="field" style="margin-top:14px"><label>🚚 تغيير الدومين لكل الخدمات</label><div style="display:flex;gap:8px"><input type="text" id="svDomain" dir="ltr" placeholder="example.com" style="flex:1"><button type="button" class="btn-secondary" id="svFill">جهّز القيم</button></div></div>
        <div id="svDns" style="display:none"><p class="hint">⚠️ قبل «طبّق»: ضيف عند شركة الدومين 4 سجلات A على <b dir="ltr">@</b>: <b dir="ltr">${['108', '109', '110', '111'].map((n) => '185.199.' + n + '.153').join(' , ')}</b> وسجل CNAME لـ<b dir="ltr">www</b>. وبعد التطبيق دوس 🌐 لتحديث ملفات الموقع.</p><button type="button" class="btn-secondary" id="svFiles">🌐 تحديث ملفات الموقع</button></div>
        <div class="field"><label>كلمة سر الأدمن (مطلوبة للتطبيق بس)</label><input type="password" id="svPass" dir="ltr" autocomplete="off"></div>
        <div id="svCards"></div>
        <div style="margin-top:12px"><button type="button" class="btn-primary" id="svApplyAll" disabled>مفيش تغييرات</button></div>
      </div>`;
      document.body.appendChild(modal);
      modal.addEventListener('input', mark); modal.addEventListener('change', mark);
      modal.addEventListener('click', (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.id === 'svClose') { modal.style.display = 'none'; $m('#svPass').value = ''; }
        else if (t.id === 'svFill') fillDomain();
        else if (t.id === 'svRetry') load();
        else if (t.id === 'svPatreon') patreon();
        else if (t.id === 'svFiles') { modal.style.display = 'none'; const b = document.getElementById('changeDomainBtn'); if (b) b.click(); }
        else if (t.id === 'svApplyAll') apply(ORDER);
        else if (t.dataset.apply) apply([t.dataset.apply]);
      });
    }
    modal.style.display = 'flex';
    load();
  }
  btn.addEventListener('click', open);
})();
