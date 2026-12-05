/* لوحة إدارة المعرض v2: تعدّل بيانات الموقع وتحفظها في هذا المتصفح (EXPO_STORE). للنشر للجميع: «تصدير data.js».
   كل نص يدخله المستخدم يمرّ عبر EXPO.esc قبل أي innerHTML. */
(function () {
  'use strict';
  var A = window.AUTH, E = window.EXPO, S = window.EXPO_STORE, esc = E.esc;
  if (!A || !A.session()) { location.replace('login.html'); return; }

  var VIEWS = ['overview', 'projects', 'camps', 'settings'];
  var RANK = ['', 'الأول', 'الثاني', 'الثالث'];
  var MAX_UNDO = 100, MAX_LOG = 60, LOGKEY = 'expo.admin.log';
  var KEYCAPS = ['activity', 'sparkles', 'cursor', 'chart', 'briefcase', 'crosshair', 'key'];
  var KEYCAP_LABEL = { activity: 'مراقبة (activity)', sparkles: 'ذكاء (sparkles)', cursor: 'واجهات (cursor)', chart: 'بيانات (chart)', briefcase: 'بورتفوليو (briefcase)', crosshair: 'اختراق (crosshair)', key: 'تشفير (key)' };

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function normText(s) { return String(s || '').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه'); }
  function slug(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function pref(k, v) { try { return localStorage.getItem('expo.admin.' + k) || v; } catch (e) { return v; } }
  function setPref(k, v) { try { localStorage.setItem('expo.admin.' + k, v); } catch (e) { /* ignore */ } }

  /* ---------- icon library (24px grid, stroke 2, round caps) ---------- */
  var UI = {
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="1"/><path d="M5 15V5h10"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    reset: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/>', ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    grid: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
    list: '<path d="M4 6h16M4 12h16M4 18h16"/>', menu: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    home: '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>', folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>',
    logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    chev: '<path d="M6 9l6 6 6-6"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>', auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 3a9 9 0 0 1 0 18" fill="currentColor"/>',
    dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>', empty: '<rect x="3" y="4" width="18" height="16" stroke-dasharray="3 3"/><path d="M8 12h8M12 8v8"/>'
  };
  var GL = {
    activity: ['نبض', '<path d="M3 12h4l3-8 4 16 3-8h4"/>'], shield: ['درع', '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'],
    code: ['برمجة', '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>'], cpu: ['معالج', '<rect x="6" y="6" width="12" height="12"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'],
    database: ['قاعدة بيانات', '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'],
    cloud: ['سحابة', '<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5 4 4 0 0 1 17.5 18z"/>'], lock: ['قفل', '<rect x="5" y="11" width="14" height="10"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>'],
    key: ['مفتاح', '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M17 6l3 3M14 9l2 2"/>'],
    bug: ['ثغرة', '<rect x="8" y="8" width="8" height="12" rx="4"/><path d="M9 8a3 3 0 0 1 6 0M3 13h5M16 13h5M4 6l4 3M20 6l-4 3M4 20l4-3M20 20l-4-3M12 12v8"/>'],
    terminal: ['طرفية', '<rect x="3" y="4" width="18" height="16"/><path d="M7 9l3 3-3 3M13 15h4"/>'],
    bot: ['روبوت', '<rect x="4" y="8" width="16" height="12"/><path d="M12 4v4M9 13v2M15 13v2M2 13v3M22 13v3"/><circle cx="12" cy="3.5" r="1"/>'],
    brain: ['دماغ', '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V4a3 3 0 0 0-3 0zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>'],
    chart: ['رسم بياني', '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'], briefcase: ['حقيبة', '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'],
    rocket: ['صاروخ', '<path d="M12 3c3 2 5 5 5 9l-2 4H9l-2-4c0-4 2-7 5-9z"/><circle cx="12" cy="10" r="1.5"/><path d="M9 16l-3 2 1 3 3-2M15 16l3 2-1 3-3-2"/>'],
    globe: ['عالم', '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'], wifi: ['شبكة', '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5v.01"/>'],
    camera: ['كاميرا', '<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="3.5"/>'], music: ['موسيقى', '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'],
    palette: ['ألوان', '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.3.2-2.3 1.5-2.3H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5z"/><path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01" stroke-width="3"/>'],
    pen: ['قلم', '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'], book: ['كتاب', '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>'],
    flask: ['مختبر', '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3M7.5 15h9"/>'], bolt: ['برق', '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'],
    star: ['نجمة', '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'], heart: ['قلب', '<path d="M12 20s-8-4.8-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.2-8 11-8 11z"/>'],
    flag: ['علم', '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>'], users: ['فريق', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>'],
    user: ['شخص', '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'], target: ['هدف', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'],
    trophy: ['كأس', '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 20h8"/>'],
    map: ['خريطة', '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>'], mic: ['ميكروفون', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'],
    gamepad: ['ألعاب', '<path d="M7 7h10a4 4 0 0 1 4 4v3a3 3 0 0 1-5.5 1.6L15 14H9l-.5 1.6A3 3 0 0 1 3 14v-3a4 4 0 0 1 4-4z"/><path d="M8 10v3M6.5 11.5h3M15.5 11h.01M17.5 12.5h.01"/>'],
    server: ['خادم', '<rect x="3" y="4" width="18" height="6"/><rect x="3" y="14" width="18" height="6"/><path d="M7 7h.01M7 17h.01"/>'], layers: ['طبقات', '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'],
    sparkles: ['ذكاء', '<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M19 3v4M17 5h4"/>'],
    cursor: ['واجهات', '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 8h18"/><path d="M12 11l7 2.5-3 1-1 3z"/>'], crosshair: ['اختراق', '<circle cx="12" cy="12" r="8"/><path d="M22 12h-4M6 12H2M12 6V2M12 22v-4"/>'],
    monitor: ['شاشة', '<rect x="3" y="4" width="18" height="12"/><path d="M12 16v4M8 20h8"/>'], mail: ['بريد', '<rect x="3" y="5" width="18" height="14"/><path d="M3 7l9 6 9-6"/>'],
    calendar: ['تقويم', '<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/>']
  };
  var GKEYS = Object.keys(GL);
  /* keycap that matches a glyph on the public site (separate from the glyph used in the dashboard) */
  var KEYMAP = { activity: 'activity', monitor: 'activity', sparkles: 'sparkles', bot: 'sparkles', brain: 'sparkles', cursor: 'cursor', pen: 'cursor', palette: 'cursor', chart: 'chart', database: 'chart', briefcase: 'briefcase', book: 'briefcase', crosshair: 'crosshair', shield: 'crosshair', target: 'crosshair', bug: 'crosshair', key: 'key', lock: 'key' };
  function svg(inner) { return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  function ic(n) { return svg(UI[n] || (GL[n] ? GL[n][1] : '')); }
  function glyph(g, cls) {
    g = String(g || '');
    if (GL[g]) return '<span class="gl ' + (cls || '') + '">' + svg(GL[g][1]) + '</span>';
    if (g.indexOf('data:image/') === 0) return '<span class="gl ' + (cls || '') + '"><img src="' + esc(g) + '" alt="" draggable="false"></span>';
    if (g) return '<span class="gl gtx ' + (cls || '') + '" aria-hidden="true">' + esc(Array.from(g).slice(0, 2).join('')) + '</span>';
    return '<span class="gl ' + (cls || '') + '">' + svg(GL.layers[1]) + '</span>';
  }

  /* ---------- state ---------- */
  var D, F = [], byKey = {}, kc = 0;
  var undoSt = [], redoSt = [], logs = [];
  var ui = { q: '', camp: '', sub: '', kind: '', win: false, mode: 'list', sel: new Set(), more: null, dirty: false, err: false, saveAt: null };
  var dlgState = null, touched = {}, dlg;
  function nk() { return 'k' + (++kc); }

  function normalize(d) {
    d = d || {};
    d.siteUrl = typeof d.siteUrl === 'string' ? d.siteUrl : '';
    d.sample = !!d.sample; d.event = typeof d.event === 'string' ? d.event : '';
    d.camps = Array.isArray(d.camps) ? d.camps : [];
    var ids = {};
    d.camps.forEach(function (c, ci) {
      c.name = String(c.name || 'معسكر ' + (ci + 1)); c.short = String(c.short || c.name); c.theme = c.theme === 'tw' ? 'tw' : 'cc';
      var id = slug(c.id) || 'camp-' + (ci + 1), base = id, n = 2; while (ids[id]) id = base + '-' + (n++);
      ids[id] = 1; c.id = id;
      c.glyph = c.glyph ? String(c.glyph) : (c.theme === 'tw' ? 'shield' : 'terminal');
      c.subs = Array.isArray(c.subs) ? c.subs : [];
      if (!c.subs.length) c.subs.push({ name: 'عام', icon: 'sparkles', projects: [] });
      var seen = {};
      c.subs.forEach(function (s) {
        s.name = String(s.name || 'عام'); s.icon = KEYCAPS.indexOf(s.icon) > -1 ? s.icon : 'sparkles';
        s.glyph = s.glyph ? String(s.glyph) : s.icon;
        s.projects = (Array.isArray(s.projects) ? s.projects : []).filter(function (p) { return p && typeof p === 'object'; });
        s.projects.forEach(function (p) {
          p.name = String(p.name || ''); p.team = String(p.team || ''); p.link = String(p.link || ''); p.desc = String(p.desc || '');
          p.kind = p.kind === 'solo' ? 'solo' : 'team';
          if (p.img != null && p.img !== '') p.img = String(p.img); else delete p.img;
          var w = Math.max(0, Math.min(3, parseInt(p.winner, 10) || 0));
          if (w && !seen[w]) { p.winner = w; seen[w] = 1; } else delete p.winner;
          p._k = nk();
        });
      });
    });
    return d;
  }
  function cleanData() { return JSON.parse(JSON.stringify(D, function (k, v) { return k === '_k' ? undefined : v; })); }
  function flat() {
    var out = [], n = 0; byKey = {};
    D.camps.forEach(function (c, ci) { c.subs.forEach(function (s, si) { s.projects.forEach(function (p, pi) {
      var e = { p: p, c: c, s: s, ci: ci, si: si, pi: pi, n: ++n }; out.push(e); byKey[p._k] = e;
    }); }); });
    F = out; return out;
  }
  function uniqueId(base, except) {
    base = slug(base) || 'camp'; var id = base, n = 2;
    while (D.camps.some(function (c) { return c !== except && c.id === id; })) id = base + '-' + (n++);
    return id;
  }
  function labelTeam(kind) { return kind === 'solo' ? 'المشارك' : 'اسم الفريق'; }

  /* ---------- activity log ---------- */
  function loadLog() { try { logs = JSON.parse(localStorage.getItem(LOGKEY) || '[]'); if (!Array.isArray(logs)) logs = []; } catch (e) { logs = []; } }
  function L(sign, msg) {
    var d = new Date();
    logs.push({ t: pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()), s: sign, m: msg });
    if (logs.length > MAX_LOG) logs.splice(0, logs.length - MAX_LOG);
    try { localStorage.setItem(LOGKEY, JSON.stringify(logs)); } catch (e) { /* ignore */ }
  }
  function pid(e) { return 'proj-' + pad(e.n); }

  /* ---------- save / history ---------- */
  function persist() {
    try { S.save(cleanData()); ui.err = false; ui.dirty = false; ui.saveAt = new Date(); }
    catch (e) { ui.err = true; toast('تعذّر الحفظ في هذا المتصفح (التخزين ممتلئ أو معطّل). صدّر البيانات للاحتفاظ بها.', { kind: 'err' }); }
    chip();
  }
  function chip() {
    var c = $('#chip'), st = ui.err ? 'err' : ui.dirty ? 'dirty' : 'saved';
    c.setAttribute('data-state', st);
    $('#chipT').textContent = st === 'err' ? 'تعذّر الحفظ' : st === 'dirty' ? 'تغييرات غير محفوظة' : 'محفوظ';
    c.title = ui.saveAt ? 'آخر حفظ ' + pad(ui.saveAt.getHours()) + ':' + pad(ui.saveAt.getMinutes()) + ':' + pad(ui.saveAt.getSeconds()) : (S.isCustom() ? 'نسخة معدّلة محفوظة في هذا المتصفح' : 'بيانات data.js الافتراضية');
  }
  function commit(label, fn, opts) {
    var before = JSON.stringify(D);
    fn();
    if (JSON.stringify(D) === before) return false;
    undoSt.push({ s: before, label: label }); if (undoSt.length > MAX_UNDO) undoSt.shift();
    redoSt.length = 0; persist(); renderAll(opts); return true;
  }
  function restore(json) { D = JSON.parse(json); persist(); flat(); ui.sel.forEach(function (k) { if (!byKey[k]) ui.sel.delete(k); }); renderAll({ force: true }); }
  function doUndo(silent) {
    if (!undoSt.length) { if (!silent) toast('لا يوجد ما يمكن التراجع عنه'); return; }
    var st = undoSt.pop(); redoSt.push({ s: JSON.stringify(D), label: st.label });
    L('↶', 'undo: ' + st.label); restore(st.s); toast('تراجعت عن: ' + st.label);
  }
  function doRedo() {
    if (!redoSt.length) { toast('لا يوجد ما يمكن إعادته'); return; }
    var st = redoSt.pop(); undoSt.push({ s: JSON.stringify(D), label: st.label });
    L('↷', 'redo: ' + st.label); restore(st.s); toast('أعدت: ' + st.label);
  }

  /* ---------- toasts / confirm ---------- */
  function toast(msg, o) {
    o = o || {};
    var box = $('#toasts'), t = document.createElement('div');
    t.className = 'toast' + (o.kind ? ' ' + o.kind : '');
    var sp = document.createElement('span'); sp.textContent = msg; t.appendChild(sp);
    if (o.undo) { var b = document.createElement('button'); b.type = 'button'; b.className = 'tbtn'; b.textContent = 'تراجع'; b.addEventListener('click', function () { doUndo(true); t.remove(); }); t.appendChild(b); }
    var x = document.createElement('button'); x.type = 'button'; x.className = 'tbtn tx'; x.setAttribute('aria-label', 'إغلاق الإشعار'); x.innerHTML = ic('x');
    x.addEventListener('click', function () { t.remove(); }); t.appendChild(x);
    box.appendChild(t); while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { if (t.parentNode) t.remove(); }, o.undo ? 7000 : 4500);
  }
  function ask(title, body, okText, danger) {
    return new Promise(function (res) {
      var d = $('#cfm'), yes = $('#cfmYes'), no = $('#cfmNo'), done = false;
      $('#cfmT').textContent = title; $('#cfmB').textContent = body; yes.textContent = okText || 'تأكيد';
      yes.className = 'btn ' + (danger ? 'danger solid' : 'primary');
      function fin(v) { if (done) return; done = true; yes.onclick = no.onclick = null; d.removeEventListener('close', onc); if (d.open) d.close(); res(v); }
      function onc() { fin(false); }
      yes.onclick = function () { fin(true); }; no.onclick = function () { fin(false); };
      d.addEventListener('close', onc); d.showModal(); (danger ? no : yes).focus();
    });
  }

  /* ---------- render ---------- */
  function fingerprint(el) {
    if (!el || el === document.body || !el.getAttribute) return null;
    var s = el.tagName.toLowerCase();
    ['id', 'data-act', 'data-k', 'data-ci', 'data-si', 'data-f', 'data-th'].forEach(function (n) { var v = el.getAttribute(n); if (v != null) s += '[' + n + '="' + String(v).replace(/"/g, '\\"') + '"]'; });
    return s;
  }
  function renderAll(o) {
    o = o || {};
    var act = document.activeElement, fp = fingerprint(act), a2 = act && act.getAttribute ? act.getAttribute('data-act') : null, k2 = act && act.getAttribute ? act.getAttribute('data-k') : null;
    flat(); ui.sel.forEach(function (k) { if (!byKey[k]) ui.sel.delete(k); });
    renderStats(); renderWinners(); renderDist(); renderLog(); renderFilters(); renderList(); renderChrome();
    if (o.force || o.keep !== 'camps') renderCamps();
    if (o.force || o.keep !== 'settings') renderSettings();
    if (act && !act.isConnected && fp) {
      var el = null; try { el = $(fp); } catch (e) { el = null; }
      if ((!el || el.disabled) && k2 && (a2 === 'up' || a2 === 'down')) el = $('[data-act="' + (a2 === 'up' ? 'down' : 'up') + '"][data-k="' + k2 + '"]:not(:disabled)');
      if (el && !el.disabled) el.focus({ preventScroll: true });
    }
  }
  function renderChrome() { $('#btnUndo').disabled = !undoSt.length; $('#btnRedo').disabled = !redoSt.length; $('#navCount').textContent = F.length; chip(); }
  function hexcol(v) { var h = ''; for (var i = 0; i < 3; i++) { var n = (v * 37 + i * 91 + 17) & 255; h += (n < 16 ? '0' : '') + n.toString(16).toUpperCase() + ' '; } return h.trim(); }
  function stat(label, val, note, tag) {
    return '<article class="stat"><i class="tk tl" aria-hidden="true"></i><i class="tk br" aria-hidden="true"></i><p class="mono sl">' + tag + '</p><p class="sv num">' + val + '</p><p class="sn"><strong>' + label + '</strong>' + (note ? ' <span>' + note + '</span>' : '') + '</p><span class="hexcol mono" aria-hidden="true">' + hexcol(+val || 0) + '</span></article>';
  }
  function renderStats() {
    var teams = {}, solo = 0, wins = 0, subs = 0, tcount = 0;
    F.forEach(function (e) { if (e.p.winner) wins++; if (e.p.kind === 'solo') solo++; else { var t = normText(e.p.team.trim()); if (!teams[t]) { teams[t] = 1; tcount++; } } });
    D.camps.forEach(function (c) { subs += c.subs.length; });
    $('#stats').innerHTML = stat('المشاريع', F.length, '', 'PROJECTS') + stat('الفائزون', wins, 'في ' + D.camps.length + ' معسكر', 'WINNERS') +
      stat('المعسكرات', D.camps.length, subs + ' فرعي', 'CAMPS') + stat('المشاركون', tcount + solo, tcount + ' فريق · ' + solo + ' فردي', 'TEAMS');
  }
  function winBadge(r, camp) {
    if (!r) return '';
    return '<span class="win" title="المركز ' + RANK[r] + (camp ? ' · ' + esc(camp) : '') + '">' + ic('trophy') + '<b class="num">' + r + '</b><span class="sr">المركز ' + RANK[r] + '</span></span>';
  }
  function renderWinners() {
    var h = '';
    D.camps.forEach(function (c) {
      var by = {}; F.forEach(function (e) { if (e.c === c && e.p.winner) by[e.p.winner] = e; });
      h += '<div class="wc t-' + c.theme + '"><p class="wh">' + glyph(c.glyph, 'sm') + '<strong>' + esc(c.name) + '</strong></p><ol class="wl">';
      [1, 2, 3].forEach(function (r) {
        var e = by[r];
        h += '<li class="wr' + (e ? '' : ' none') + '">' + winBadge(r) + (e ? '<button type="button" class="wn" data-act="preview" data-k="' + e.p._k + '">' + esc(e.p.name) + '</button><span class="wt">' + esc(e.p.team) + '</span>' : '<span class="wn">لم يُحدَّد بعد</span>') + '</li>';
      });
      h += '</ol></div>';
    });
    $('#winners').innerHTML = h || '<p class="hint">لا توجد معسكرات.</p>';
  }
  function renderDist() {
    var max = 1, h = '';
    D.camps.forEach(function (c) { c.subs.forEach(function (s) { max = Math.max(max, s.projects.length); }); });
    D.camps.forEach(function (c) {
      h += '<li class="dc t-' + c.theme + '"><span class="mono">' + esc(c.short) + '</span></li>';
      c.subs.forEach(function (s) {
        h += '<li class="dr t-' + c.theme + '">' + glyph(s.glyph, 'sm') + '<span class="dn">' + esc(s.name) + '</span><span class="db" aria-hidden="true"><i style="width:' + Math.round(s.projects.length / max * 100) + '%"></i></span><span class="num dv">' + s.projects.length + '</span></li>';
      });
    });
    $('#dist').innerHTML = h;
  }
  function renderLog() {
    var box = $('#log'), h = '';
    logs.forEach(function (l) {
      var kind = l.s === '+' ? 'add' : l.s === '−' ? 'del' : 'mod';
      h += '<li class="ll k-' + kind + '"><time class="lt">' + esc(l.t) + '</time><b class="ls" aria-hidden="true">' + esc(l.s) + '</b><span class="lm">' + esc(l.m).replace(/«([^»]*)»/g, '«<bdi>$1</bdi>»') + '</span></li>';
    });
    if (!logs.length) h = '<li class="ll k-mod"><span class="lm">no activity yet</span></li>';
    box.innerHTML = h + '<li class="ll cur" aria-hidden="true"><span class="lp">$</span><span class="caret"></span></li>';
    $('#logCount').textContent = logs.length; box.scrollTop = box.scrollHeight;
  }
  function renderFilters() {
    var fc = $('#fCamp'), fs = $('#fSub'), h = '<option value="">كل المعسكرات</option>';
    D.camps.forEach(function (c, i) { h += '<option value="' + i + '">' + esc(c.name) + '</option>'; });
    fc.innerHTML = h; if (ui.camp !== '' && !D.camps[+ui.camp]) ui.camp = ''; fc.value = ui.camp;
    h = '<option value="">كل المعسكرات الفرعية</option>';
    D.camps.forEach(function (c, ci) {
      if (ui.camp !== '' && String(ci) !== ui.camp) return;
      c.subs.forEach(function (s, si) { h += '<option value="' + ci + ':' + si + '">' + (ui.camp === '' ? esc(c.short) + ' › ' : '') + esc(s.name) + '</option>'; });
    });
    fs.innerHTML = h; if (!$('option[value="' + ui.sub + '"]', fs)) ui.sub = ''; fs.value = ui.sub;
    $('#fKind').value = ui.kind;
    var mv = '<option value="">نقل إلى معسكر فرعي…</option>';
    D.camps.forEach(function (c, ci) { mv += '<optgroup label="' + esc(c.name) + '">'; c.subs.forEach(function (s, si) { mv += '<option value="' + ci + ':' + si + '">' + esc(s.name) + '</option>'; }); mv += '</optgroup>'; });
    $('#bMove').innerHTML = mv;
  }
  function visible() {
    var q = normText(ui.q).trim();
    return F.filter(function (e) {
      if (ui.camp !== '' && String(e.ci) !== ui.camp) return false;
      if (ui.sub !== '' && (e.ci + ':' + e.si) !== ui.sub) return false;
      if (ui.kind && e.p.kind !== ui.kind) return false;
      if (ui.win && !(e.p.winner > 0)) return false;
      if (q && normText([e.p.name, e.p.team, e.p.desc, e.s.name, e.c.name, e.c.short, 'proj-' + pad(e.n)].join(' ')).indexOf(q) < 0) return false;
      return true;
    });
  }
  function linkBadge(p) { return p.link ? '<span class="lk ok" title="' + esc(p.link) + '">' + ic('link') + 'رابط</span>' : '<span class="lk no" title="رمز QR يشير إلى الموقع">بلا رابط</span>'; }
  function kindBadge(p) { return '<span class="kd">' + ic(p.kind === 'solo' ? 'user' : 'users') + (p.kind === 'solo' ? 'فردي' : 'فريق') + '</span>'; }
  function selFrame(on) { return on ? '<span class="sel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>' : ''; }
  function chkBox(e, sel) { return '<label class="chk"><input type="checkbox" data-act="sel" data-k="' + e.p._k + '"' + (sel ? ' checked' : '') + '><span class="box" aria-hidden="true"></span><span class="sr">تحديد ' + esc(e.p.name) + '</span></label>'; }
  function btn(act, e, icn, label, o) {
    o = o || {};
    return '<button type="button" class="btn ico-only' + (o.cls ? ' ' + o.cls : '') + '" data-act="' + act + '" data-k="' + e.p._k + '" aria-label="' + esc(label + ' ' + e.p.name) + '" title="' + esc(label) + '"' + (o.dis ? ' disabled' : '') + (o.pressed != null ? ' aria-pressed="' + o.pressed + '"' : '') + (o.exp != null ? ' aria-haspopup="menu" aria-expanded="' + o.exp + '"' : '') + '>' + ic(icn) + '</button>';
  }
  function mitem(act, e, icn, label, dis, cls) {
    return '<button type="button" role="menuitem" class="mi' + (cls ? ' ' + cls : '') + '" data-act="' + act + '" data-k="' + e.p._k + '"' + (dis ? ' disabled' : '') + '>' + ic(icn) + '<span>' + label + '</span></button>';
  }
  function actions(e) {
    var first = e.pi === 0, last = e.pi === e.s.projects.length - 1, open = ui.more === e.p._k;
    return '<div class="ra">' + btn('preview', e, 'eye', 'معاينة') + btn('edit', e, 'edit', 'تعديل') +
      btn('win', e, 'trophy', e.p.winner ? 'إلغاء الفائز' : 'تعيين كفائز', { pressed: !!e.p.winner, cls: 'tw' + (e.p.winner ? ' on' : '') }) +
      '<span class="more">' + btn('more', e, 'dots', 'المزيد', { exp: open }) +
      (open ? '<div class="menu" role="menu" aria-label="المزيد عن ' + esc(e.p.name) + '">' + mitem('dup', e, 'copy', 'تكرار') + mitem('up', e, 'up', 'نقل لأعلى', first) + mitem('down', e, 'down', 'نقل لأسفل', last) + mitem('del', e, 'trash', 'حذف', false, 'bad') + '</div>' : '') + '</span></div>';
  }
  function rowHTML(e) {
    var p = e.p, sel = ui.sel.has(p._k);
    return '<li class="row t-' + e.c.theme + (sel ? ' is-sel' : '') + (ui.more === p._k ? ' has-menu' : '') + '" data-k="' + p._k + '">' + selFrame(sel) + chkBox(e, sel) +
      '<span class="rk">' + glyph(e.s.glyph, 'tile') + '<span class="no mono">' + pad(e.n) + '</span></span>' +
      '<div class="rm"><button type="button" class="rn" data-act="preview" data-k="' + p._k + '">' + esc(p.name) + '</button><span class="rd">' + (p.desc ? esc(p.desc) : '<em>بلا وصف</em>') + '</span></div>' +
      '<div class="rt">' + esc(p.team || '—') + '</div>' +
      '<div class="rw"><span class="mono cs">' + esc(e.c.short) + '</span><span class="ss">' + esc(e.s.name) + '</span></div>' +
      '<div class="rb">' + winBadge(p.winner, e.c.name) + kindBadge(p) + linkBadge(p) + '</div>' + actions(e) + '</li>';
  }
  function cardHTML(e) {
    var p = e.p, sel = ui.sel.has(p._k);
    return '<li class="card t-' + e.c.theme + (sel ? ' is-sel' : '') + (ui.more === p._k ? ' has-menu' : '') + '" data-k="' + p._k + '">' + selFrame(sel) +
      '<div class="ch">' + chkBox(e, sel) + '<span class="no mono">#' + pad(e.n) + '</span>' + winBadge(p.winner, e.c.name) + '</div>' +
      '<div class="ck">' + glyph(e.s.glyph, 'big') + '</div>' +
      '<button type="button" class="rn" data-act="preview" data-k="' + p._k + '">' + esc(p.name) + '</button>' +
      '<p class="rd">' + (p.desc ? esc(p.desc) : '<em>بلا وصف</em>') + '</p>' +
      '<p class="cm"><span class="rt">' + esc(p.team || '—') + '</span><span class="rw"><span class="mono cs">' + esc(e.c.short) + '</span><span class="ss">' + esc(e.s.name) + '</span></span></p>' +
      '<div class="rb">' + kindBadge(p) + linkBadge(p) + '</div>' + actions(e) + '</li>';
  }
  function filtersActive() { return !!(ui.q.trim() || ui.camp !== '' || ui.sub !== '' || ui.kind || ui.win); }
  function renderList() {
    var V = visible(), list = $('#plist'), h = '';
    list.className = 'plist ' + ui.mode;
    if (ui.mode === 'list' && V.length) h += '<li class="row head" aria-hidden="true"><span></span><span></span><span>المشروع</span><span>الفريق</span><span>المعسكر</span><span>الحالة</span><span>إجراءات</span></li>';
    V.forEach(function (e) { h += ui.mode === 'grid' ? cardHTML(e) : rowHTML(e); });
    if (!V.length) {
      h = '<li class="empty"><span class="eico" aria-hidden="true">' + ic('empty') + '</span><p class="et">' + (F.length ? 'لا توجد مشاريع تطابق البحث' : 'لا توجد مشاريع بعد') + '</p><p class="hint">' + (F.length ? 'جرّب كلمة أخرى أو امسح التصفية.' : 'أضف أول مشروع ليظهر في الممر.') + '</p>' +
        (filtersActive() ? '<button type="button" class="btn" data-act="clear-filters">مسح التصفية</button>' : '<button type="button" class="btn primary" data-act="add">' + ic('plus') + 'مشروع جديد</button>') + '</li>';
    }
    list.innerHTML = h;
    $('#count').textContent = V.length === F.length ? F.length + ' مشروع' : 'عرض ' + V.length + ' من ' + F.length;
    var n = ui.sel.size, all = $('#selAll'), vs = V.filter(function (e) { return ui.sel.has(e.p._k); }).length;
    all.checked = V.length > 0 && vs === V.length; all.indeterminate = vs > 0 && vs < V.length; all.disabled = !V.length;
    var sb = $('#selBadge'); sb.hidden = !n; sb.textContent = n + ' محدّد';
    $('#bulk').hidden = !n; $('#selbar').classList.toggle('has-sel', n > 0);
    $$('.seg [data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === ui.mode)); });
  }

  function campHTML(c, ci) {
    var h = '<article class="camp t-' + c.theme + '" aria-label="' + esc(c.name) + '"><i class="tk tl" aria-hidden="true"></i><i class="tk br" aria-hidden="true"></i>' +
      '<header class="camp-h"><button type="button" class="gbtn" data-act="pick-camp" data-ci="' + ci + '" aria-label="تغيير أيقونة ' + esc(c.name) + '" title="تغيير الأيقونة">' + glyph(c.glyph, 'tile lg') + '</button>' +
      '<div class="ct"><h3>' + esc(c.name) + '</h3><p class="mono cid">' + esc(c.id) + ' · ' + c.subs.reduce(function (a, s) { return a + s.projects.length; }, 0) + ' PROJECTS</p></div>' +
      '<div class="ord"><button type="button" class="btn ico-only" data-act="camp-up" data-ci="' + ci + '" aria-label="نقل المعسكر لأعلى"' + (ci === 0 ? ' disabled' : '') + '>' + ic('up') + '</button>' +
      '<button type="button" class="btn ico-only" data-act="camp-down" data-ci="' + ci + '" aria-label="نقل المعسكر لأسفل"' + (ci === D.camps.length - 1 ? ' disabled' : '') + '>' + ic('down') + '</button>' +
      '<button type="button" class="btn ico-only bad" data-act="camp-del" data-ci="' + ci + '" aria-label="حذف المعسكر ' + esc(c.name) + '">' + ic('trash') + '</button></div></header>' +
      '<div class="cf"><label class="fld"><span class="fl">اسم المعسكر</span><input type="text" data-f="camp-name" data-ci="' + ci + '" value="' + esc(c.name) + '" maxlength="60"></label>' +
      '<label class="fld"><span class="fl">الاسم المختصر</span><input type="text" data-f="camp-short" data-ci="' + ci + '" value="' + esc(c.short) + '" maxlength="30"></label>' +
      '<label class="fld"><span class="fl">المعرّف (id)</span><input type="text" dir="ltr" data-f="camp-id" data-ci="' + ci + '" value="' + esc(c.id) + '" maxlength="40" spellcheck="false"></label>' +
      '<div class="fld"><span class="fl" id="th' + ci + '">اللون</span><div class="themes" role="radiogroup" aria-labelledby="th' + ci + '">' +
      ['cc', 'tw'].map(function (t) { return '<button type="button" role="radio" aria-checked="' + (c.theme === t) + '" class="th' + (c.theme === t ? ' on' : '') + '" data-act="camp-theme" data-th="' + t + '" data-ci="' + ci + '"><i class="sw sw-' + t + '" aria-hidden="true"></i>' + (t === 'cc' ? 'تركوازي · Ctrl+A' : 'بنفسجي · Cyber') + '</button>'; }).join('') + '</div></div></div>' +
      '<div class="sh"><h4>المعسكرات الفرعية <span class="num">' + c.subs.length + '</span></h4></div><ul class="subs">';
    c.subs.forEach(function (s, si) {
      h += '<li class="sub"><button type="button" class="gbtn" data-act="pick-sub" data-ci="' + ci + '" data-si="' + si + '" aria-label="تغيير أيقونة ' + esc(s.name) + '" title="تغيير الأيقونة">' + glyph(s.glyph, 'tile') + '</button>' +
        '<label class="fld grow"><span class="sr">اسم المعسكر الفرعي</span><input type="text" data-f="sub-name" data-ci="' + ci + '" data-si="' + si + '" value="' + esc(s.name) + '" maxlength="80"></label>' +
        '<label class="fld kcs"><span class="fl">مفتاح الموقع</span><select data-f="sub-key" data-ci="' + ci + '" data-si="' + si + '" aria-label="مفتاح الكيبورد على ملصق الموقع">' +
        KEYCAPS.map(function (k) { return '<option value="' + k + '"' + (s.icon === k ? ' selected' : '') + '>' + KEYCAP_LABEL[k] + '</option>'; }).join('') + '</select></label>' +
        '<span class="subc num">' + s.projects.length + '</span><div class="sa">' +
        '<button type="button" class="btn ico-only" data-act="sub-up" data-ci="' + ci + '" data-si="' + si + '" aria-label="نقل لأعلى ' + esc(s.name) + '"' + (si === 0 ? ' disabled' : '') + '>' + ic('up') + '</button>' +
        '<button type="button" class="btn ico-only" data-act="sub-down" data-ci="' + ci + '" data-si="' + si + '" aria-label="نقل لأسفل ' + esc(s.name) + '"' + (si === c.subs.length - 1 ? ' disabled' : '') + '>' + ic('down') + '</button>' +
        '<button type="button" class="btn ico-only bad" data-act="sub-del" data-ci="' + ci + '" data-si="' + si + '" aria-label="حذف ' + esc(s.name) + '">' + ic('trash') + '</button></div></li>';
    });
    return h + '</ul><button type="button" class="btn" data-act="sub-add" data-ci="' + ci + '">' + ic('plus') + 'معسكر فرعي جديد</button></article>';
  }
  function renderCamps() {
    $('#camps').innerHTML = D.camps.length ? D.camps.map(campHTML).join('') :
      '<div class="empty"><span class="eico" aria-hidden="true">' + ic('empty') + '</span><p class="et">لا توجد معسكرات</p><button type="button" class="btn primary" data-act="camp-add">' + ic('plus') + 'معسكر جديد</button></div>';
  }
  function renderSettings() {
    $('#sEvent').value = D.event || ''; $('#sSite').value = D.siteUrl || ''; $('#sSample').checked = !!D.sample; $('#sSiteE').textContent = ''; $('#sSite').removeAttribute('aria-invalid');
    $('#whoami').textContent = A.user();
    $$('input[name=theme]').forEach(function (r) { r.checked = r.value === pref('theme', 'system'); });
    $$('input[name=dens]').forEach(function (r) { r.checked = r.value === pref('density', 'comfortable'); });
    $('#sMotion').checked = pref('motion', 'full') === 'reduce';
  }

  /* ---------- routing / appearance ---------- */
  function route(focusHead) {
    var v = location.hash.slice(1); if (VIEWS.indexOf(v) < 0) v = 'overview';
    $$('.view').forEach(function (s) { s.hidden = s.getAttribute('data-view') !== v; });
    $$('#nav a').forEach(function (a) { if (a.getAttribute('data-view') === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = $('#v-' + v + ' h1').textContent + ' · لوحة إدارة المعرض';
    if (focusHead) { window.scrollTo(0, 0); $('#h-' + v).focus({ preventScroll: true }); }
  }
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
  function applyTheme() {
    var t = pref('theme', 'system'); if (t === 'system') t = mq && mq.matches ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    var m = $('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'light' ? '#F6F7FB' : '#05040B');
  }
  function applyPrefs() { document.documentElement.setAttribute('data-density', pref('density', 'comfortable')); document.documentElement.setAttribute('data-motion', pref('motion', 'full')); applyTheme(); }

  /* ---------- project actions ---------- */
  function setWinner(e, r) {
    if (r > 0) F.forEach(function (o) { if (o !== e && o.c === e.c && o.p.winner === r) { delete o.p.winner; L('~', 'rank ' + r + ' cleared ' + pid(o) + ' «' + o.p.name + '»'); } });
    if (r > 0) e.p.winner = r; else delete e.p.winner;
  }
  function toggleWin(k) {
    var e = byKey[k]; if (!e) return;
    var r = 0;
    if (!e.p.winner) { var used = {}; F.forEach(function (o) { if (o.c === e.c && o.p.winner) used[o.p.winner] = 1; }); r = [1, 2, 3].filter(function (x) { return !used[x]; })[0] || 1; }
    commit(r ? 'تعيين فائز' : 'إلغاء فائز', function () { setWinner(e, r); L(r ? '★' : '~', (r ? 'winner #' + r + ' ' : 'winner removed ') + pid(e) + ' «' + e.p.name + '»'); });
  }
  function placeInto(moving, target, targetCamp) {
    moving.forEach(function (p) {
      if (p.winner && D.camps.some(function (c) { return c === targetCamp && c.subs.some(function (s) { return s.projects.some(function (o) { return o !== p && moving.indexOf(o) < 0 && o.winner === p.winner; }); }); })) { L('~', 'rank cleared «' + p.name + '» (taken in target camp)'); delete p.winner; }
      target.projects.push(p);
    });
  }
  function dupProj(k) {
    var e = byKey[k]; if (!e) return;
    commit('تكرار مشروع', function () { var c = clone(e.p); delete c.winner; c._k = nk(); c.name = e.p.name + ' (نسخة)'; e.s.projects.splice(e.pi + 1, 0, c); flat(); L('+', 'duplicated ' + pid(byKey[c._k]) + ' «' + c.name + '»'); });
  }
  function delProj(k) {
    var e = byKey[k]; if (!e) return; var name = e.p.name;
    commit('حذف «' + name + '»', function () { L('−', 'deleted ' + pid(e) + ' «' + name + '»'); e.s.projects.splice(e.pi, 1); ui.sel.delete(k); });
    toast('حُذف «' + name + '»', { undo: true });
  }
  function moveProj(k, dir) {
    var e = byKey[k]; if (!e) return; var j = e.pi + dir; if (j < 0 || j >= e.s.projects.length) return;
    commit('تغيير الترتيب', function () { var a = e.s.projects, t = a[e.pi]; a[e.pi] = a[j]; a[j] = t; flat(); L('~', 'moved ' + pid(byKey[k]) + ' «' + e.p.name + '» ' + (dir < 0 ? 'up' : 'down')); });
  }
  function selKeys() { return Array.from(ui.sel).filter(function (k) { return byKey[k]; }); }
  function bulkDelete() {
    var ks = selKeys(); if (!ks.length) return;
    ask('حذف ' + ks.length + ' مشروع؟', 'سيُحذف المحدّد من المعرض. يمكنك التراجع بعدها بـ Ctrl+Z.', 'حذف', true).then(function (ok) {
      if (!ok) return;
      commit('حذف ' + ks.length + ' مشاريع', function () {
        ks.forEach(function (k) { var e = byKey[k]; if (e) L('−', 'deleted ' + pid(e) + ' «' + e.p.name + '»'); });
        D.camps.forEach(function (c) { c.subs.forEach(function (s) { s.projects = s.projects.filter(function (p) { return ks.indexOf(p._k) < 0; }); }); }); ui.sel.clear();
      });
      toast('حُذف ' + ks.length + ' مشروع', { undo: true });
    });
  }
  function bulkWinner(v) {
    var ks = selKeys(), r = parseInt(v, 10); if (!ks.length) return;
    if (r > 0) { var per = {}, dup = false; ks.forEach(function (k) { var ci = byKey[k].ci; if (per[ci]) dup = true; per[ci] = 1; }); if (dup) { toast('الترتيب فريد داخل كل معسكر: حدّد مشروعًا واحدًا من كل معسكر.', { kind: 'err' }); return; } }
    commit('تغيير ترتيب الفائز', function () { ks.forEach(function (k) { var e = byKey[k]; setWinner(e, r); L(r ? '★' : '~', (r ? 'winner #' + r + ' ' : 'winner removed ') + pid(e) + ' «' + e.p.name + '»'); }); });
  }
  function bulkMove(v) {
    var m = String(v).split(':'), ci = +m[0], si = +m[1], tc = D.camps[ci], t = tc && tc.subs[si], ks = selKeys(); if (!t || !ks.length) return;
    commit('نقل ' + ks.length + ' مشاريع', function () {
      var moved = F.filter(function (e) { return ks.indexOf(e.p._k) > -1; }).map(function (e) { return e.p; });
      D.camps.forEach(function (c) { c.subs.forEach(function (s) { s.projects = s.projects.filter(function (p) { return moved.indexOf(p) < 0; }); }); });
      placeInto(moved, t, tc); L('→', 'moved ' + moved.length + ' project(s) to «' + t.name + '»');
    });
    toast('نُقل ' + ks.length + ' مشروع إلى «' + t.name + '»', { undo: true });
  }

  /* ---------- project dialog ---------- */
  function fillCampSel(ci, si) {
    var h = ''; D.camps.forEach(function (c, i) { h += '<option value="' + i + '">' + esc(c.name) + '</option>'; });
    $('#fCampSel').innerHTML = h; $('#fCampSel').value = String(ci); fillSubSel(si);
  }
  function fillSubSel(si) {
    var c = D.camps[+$('#fCampSel').value], ss = $('#fSubSel'), h = '';
    (c ? c.subs : []).forEach(function (s, i) { h += '<option value="' + i + '">' + esc(s.name) + '</option>'; });
    ss.innerHTML = h; ss.disabled = !h; if (h) ss.value = String(si == null || si >= c.subs.length ? 0 : si);
  }
  function curKind() { var r = $('input[name="kind"]:checked'); return r && r.value === 'solo' ? 'solo' : 'team'; }
  function curWinner() { var r = $('input[name="win"]:checked'); return r ? +r.value : 0; }
  function syncKind() { $('#lTeam').textContent = labelTeam(curKind()); }
  function winHint() {
    var r = curWinner(), c = D.camps[+$('#fCampSel').value], h = $('#winHint'); h.textContent = '';
    if (!r || !c) { if (c) h.textContent = 'الترتيب خاص بمعسكر «' + c.name + '».'; return; }
    var holder = F.filter(function (e) { return e.c === c && e.p.winner === r && !(dlgState && dlgState.k === e.p._k); })[0];
    h.textContent = holder ? 'المركز ' + RANK[r] + ' في «' + c.name + '» عند «' + holder.p.name + '» وسيُنقل إلى هذا المشروع.' : 'المركز ' + RANK[r] + ' في «' + c.name + '» شاغر.';
  }
  function openProject(k) {
    flat(); if (!D.camps.length) { toast('أضف معسكرًا أولًا', { kind: 'err' }); return; }
    var e = k ? byKey[k] : null, p = e ? e.p : { name: '', team: '', kind: 'team', link: '', desc: '', img: '', winner: 0 };
    var ci = e ? e.ci : (ui.sub !== '' ? +ui.sub.split(':')[0] : (ui.camp !== '' ? +ui.camp : 0)), si = e ? e.si : (ui.sub !== '' ? +ui.sub.split(':')[1] : 0);
    dlgState = { k: k || null, opener: fingerprint(document.activeElement) }; touched = {};
    $('#dlgTitle').textContent = e ? 'تعديل المشروع' : 'مشروع جديد'; $('#dlgKick').textContent = e ? 'EDIT / ' + pid(e) : 'NEW PROJECT';
    $('#dlgSave').textContent = e ? 'حفظ التعديلات' : 'إضافة المشروع';
    $('#fName').value = p.name; $('#fTeam').value = p.team; $('#fLink').value = p.link || ''; $('#fDesc').value = p.desc || ''; $('#fImg').value = p.img || '';
    $$('input[name="kind"]').forEach(function (r) { r.checked = r.value === (p.kind || 'team'); });
    fillCampSel(ci, si); syncKind();
    $$('input[name="win"]').forEach(function (r) { r.checked = r.value === String(p.winner || 0); });
    $$('.err', dlg).forEach(function (x) { x.textContent = ''; }); $$('[aria-invalid]', dlg).forEach(function (x) { x.removeAttribute('aria-invalid'); });
    descCount(); preview(); winHint(); dlg.showModal(); $('#fName').focus();
  }
  function descCount() { var n = $('#fDesc').value.length, c = $('#descCnt'); c.textContent = n + '/140'; c.classList.toggle('warn', n >= 130); }
  function modelOf(name, team, link, desc, img, c, si, s, winner, id) {
    return { id: id, name: name, team: team, maker: team, link: link, desc: desc, img: img, camp: { theme: c.theme === 'tw' ? 'tw' : 'cc', short: c.short || c.name, name: c.name }, sub: si, subLabel: s ? s.name : '', icon: s ? s.icon : '', winner: winner };
  }
  function preview() {
    var c = D.camps[+$('#fCampSel').value], si = +$('#fSubSel').value, s = c && c.subs[si], box = $('#prevBox');
    if (!c) { box.innerHTML = ''; return; }
    var cur = dlgState && dlgState.k ? byKey[dlgState.k] : null;
    box.innerHTML = E.poster(modelOf($('#fName').value.trim() || 'اسم المشروع', $('#fTeam').value.trim() || labelTeam(curKind()), $('#fLink').value.trim(), $('#fDesc').value.trim(), $('#fImg').value.trim(), c, si, s, curWinner(), cur ? cur.n : F.length + 1)) +
      (curWinner() ? '<span class="pv-win">' + winBadge(curWinner()) + '</span>' : '');
    var im = $('.poster-img', box); if (im) im.addEventListener('error', function () { im.style.display = 'none'; });
  }
  function validProj() {
    var er = {}, v;
    if (!$('#fName').value.trim()) er.Name = 'اسم المشروع مطلوب.';
    if (!$('#fTeam').value.trim()) er.Team = (curKind() === 'solo' ? 'اسم المشارك' : 'اسم الفريق') + ' مطلوب.';
    if ($('#fSubSel').disabled) er.Sub = 'هذا المعسكر بلا معسكرات فرعية.';
    v = $('#fLink').value.trim();
    if (v) { var u = null; try { u = new URL(v); } catch (x) { u = null; } if (!u || !/^https?:$/.test(u.protocol) || /\s/.test(v)) er.Link = 'رابط غير صالح. يجب أن يبدأ بـ https:// أو http://'; }
    if ($('#fDesc').value.length > 140) er.Desc = 'الوصف أطول من 140 حرفًا.';
    v = $('#fImg').value.trim();
    if (v && !/^(https?:\/\/\S+|[\w\-؀-ۿ./%]+\.(png|jpe?g|webp|gif|svg|avif))$/i.test(v)) er.Img = 'مسار صورة غير صالح، مثل img/nabd.png';
    return er;
  }
  function showErrs(all) {
    var er = validProj(), first = null;
    ['Name', 'Team', 'Sub', 'Link', 'Desc', 'Img'].forEach(function (f) {
      var msg = (all || touched[f]) ? (er[f] || '') : '', el = $('#e' + f), inp = $('#' + (f === 'Sub' ? 'fSubSel' : 'f' + f));
      el.textContent = msg; if (msg) { inp.setAttribute('aria-invalid', 'true'); if (!first) first = inp; } else inp.removeAttribute('aria-invalid');
    });
    return { er: er, first: first };
  }
  function saveProject() {
    var r = showErrs(true);
    if (Object.keys(r.er).length) { if (r.first) r.first.focus(); return; }
    var ci = +$('#fCampSel').value, si = +$('#fSubSel').value, tc = D.camps[ci], tgt = tc.subs[si], w = curWinner();
    var vals = { name: $('#fName').value.trim(), team: $('#fTeam').value.trim(), kind: curKind(), link: $('#fLink').value.trim(), desc: $('#fDesc').value.trim(), img: $('#fImg').value.trim() };
    var k = dlgState.k, e = k ? byKey[k] : null, newKey = null;
    commit(e ? 'تعديل «' + vals.name + '»' : 'إضافة «' + vals.name + '»', function () {
      var p;
      if (e) { p = e.p; if (e.ci !== ci || e.si !== si) { e.s.projects.splice(e.pi, 1); if (e.ci !== ci) delete p.winner; tgt.projects.push(p); } }
      else { p = { _k: nk() }; newKey = p._k; tgt.projects.push(p); }
      p.name = vals.name; p.team = vals.team; p.kind = vals.kind; p.link = vals.link; p.desc = vals.desc;
      if (vals.img) p.img = vals.img; else delete p.img;
      flat(); setWinner(byKey[p._k], w); flat(); L(e ? '~' : '+', (e ? 'edited ' : 'added ') + pid(byKey[p._k]) + ' «' + vals.name + '»');
    });
    ui.dirty = false; closeProject(); toast(e ? 'حُفظت التعديلات' : 'أُضيف المشروع «' + vals.name + '»');
    if (newKey) { ui.q = ''; $('#q').value = ''; renderAll({ keep: 'settings' }); var row = $('[data-k="' + newKey + '"]'); if (row) row.scrollIntoView({ block: 'nearest' }); }
  }
  function closeProject() {
    if (dlg.open) dlg.close(); ui.dirty = false; chip();
    var op = dlgState && dlgState.opener; dlgState = null; var el = null; try { el = op && $(op); } catch (x) { el = null; }
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }

  /* ---------- preview (read-only) dialog ---------- */
  var pvKey = null;
  function siteUrlFor(e) { return e.p.link || (D.siteUrl ? D.siteUrl.replace(/#.*$/, '') + '#p' + e.n : ''); }
  function openPreview(k) {
    var e = byKey[k]; if (!e) return; pvKey = k; var p = e.p, d = $('#pvd');
    $('#pvdT').textContent = p.name; $('#pvdK').textContent = 'PREVIEW / ' + pid(e);
    var url = siteUrlFor(e), qr = '';
    try { if (window.QR && url) qr = window.QR.svg(url, '#0C272C'); } catch (x) { qr = ''; }
    function row(l, v) { return '<div><dt>' + l + '</dt><dd>' + v + '</dd></div>'; }
    $('#pvdB').innerHTML = '<div class="pvp"><div class="pv">' + E.poster(modelOf(p.name, p.team, p.link, p.desc, p.img || '', e.c, e.si, e.s, p.winner || 0, e.n)) + '</div></div>' +
      '<div class="pvi"><dl class="dl">' + row('النوع', kindBadge(p)) + row(labelTeam(p.kind), esc(p.team || '—')) + row('المعسكر', esc(e.c.name)) + row('المعسكر الفرعي', glyph(e.s.glyph, 'sm') + ' ' + esc(e.s.name)) +
      row('ترتيب الفائز', p.winner ? winBadge(p.winner, e.c.name) + ' <span class="hint">في ' + esc(e.c.short) + '</span>' : 'لا يوجد') +
      row('الوصف', p.desc ? esc(p.desc) : '<span class="hint">بلا وصف</span>') + row('الرابط', p.link ? '<bdi dir="ltr" class="url">' + esc(p.link) + '</bdi>' : '<span class="hint">بلا رابط</span>') + '</dl>' +
      '<div class="qrb">' + (qr ? '<div class="qr" aria-label="رمز QR">' + qr + '</div><p class="hint">يفتح: <bdi dir="ltr">' + esc(url) + '</bdi></p>' : '<p class="hint">لا يوجد رمز QR: أضف رابط المشروع أو حدّد رابط الموقع في الإعدادات.</p>') + '</div></div>';
    var a = $('#pvdOpen'); if (/^https?:\/\//i.test(p.link)) { a.href = p.link; a.hidden = false; } else { a.hidden = true; a.removeAttribute('href'); }
    dlgState = dlgState || null; d.showModal(); $('#pvdEdit').focus();
  }

  /* ---------- import / export ---------- */
  function download(name, text, type) {
    var b = new Blob([text], { type: type + ';charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }
  function stamp() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function validShape(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return 'الملف ليس كائن بيانات صالحًا.';
    if (!Array.isArray(o.camps) || !o.camps.length) return 'الحقل camps مفقود أو فارغ.';
    for (var i = 0; i < o.camps.length; i++) {
      var c = o.camps[i];
      if (!c || typeof c !== 'object' || typeof c.name !== 'string' || !c.name.trim()) return 'المعسكر رقم ' + (i + 1) + ' بلا اسم.';
      if (!Array.isArray(c.subs)) return 'المعسكر «' + c.name + '» بلا قائمة subs.';
      for (var j = 0; j < c.subs.length; j++) {
        var s = c.subs[j];
        if (!s || typeof s !== 'object' || typeof s.name !== 'string' || !s.name.trim()) return 'معسكر فرعي بلا اسم داخل «' + c.name + '».';
        if (!Array.isArray(s.projects)) return 'المعسكر الفرعي «' + s.name + '» بلا قائمة projects.';
        for (var k = 0; k < s.projects.length; k++) { var p = s.projects[k]; if (!p || typeof p !== 'object' || typeof p.name !== 'string' || !p.name.trim()) return 'مشروع بلا اسم داخل «' + s.name + '».'; }
      }
    }
    return null;
  }
  function parseImport(text) { return JSON.parse(String(text).trim().replace(/^\/\*[\s\S]*?\*\/\s*/, '').replace(/^window\.EXPO_DATA\s*=\s*/, '').replace(/;\s*$/, '')); }
  function onImportFile(f) {
    if (!f) return; var rd = new FileReader();
    rd.onerror = function () { toast('تعذّرت قراءة الملف', { kind: 'err' }); };
    rd.onload = function () {
      var o; try { o = parseImport(rd.result); } catch (x) { toast('الملف ليس JSON صالحًا: ' + x.message, { kind: 'err' }); return; }
      var err = validShape(o); if (err) { toast('بنية غير صالحة: ' + err, { kind: 'err' }); return; }
      var np = 0; o.camps.forEach(function (c) { c.subs.forEach(function (s) { np += s.projects.length; }); });
      ask('استبدال البيانات الحالية؟', 'سيُستبدل المعرض الحالي بالملف «' + f.name + '»: ' + o.camps.length + ' معسكر و' + np + ' مشروع. يمكنك التراجع بعدها بـ Ctrl+Z.', 'استبدال', true).then(function (ok) {
        if (!ok) return;
        commit('استيراد ' + f.name, function () { D = normalize(o); ui.sel.clear(); L('⇣', 'imported «' + f.name + '» ' + np + ' project(s)'); }, { force: true });
        toast('تم الاستيراد: ' + np + ' مشروع');
      });
    };
    rd.readAsText(f);
  }
  function doReset() {
    ask('إعادة التعيين للافتراضي؟', 'ستُحذف كل تعديلاتك المحفوظة في هذا المتصفح ويعود الموقع إلى بيانات data.js الأصلية. يمكنك التراجع بعدها بـ Ctrl+Z.', 'إعادة التعيين', true).then(function (ok) {
      if (!ok) return;
      undoSt.push({ s: JSON.stringify(D), label: 'إعادة التعيين' }); redoSt.length = 0;
      S.reset(); D = normalize(clone(S.defaults)); ui.sel.clear(); ui.dirty = false; ui.err = false; ui.saveAt = null;
      L('↺', 'reset to default data.js'); renderAll({ force: true }); toast('أُعيدت البيانات للافتراضي', { undo: true });
    });
  }

  /* ---------- icon picker ---------- */
  var ipkCb = null, ipkCur = '', ipkOpener = null;
  function renderIpk() {
    var q = normText($('#ipkQ').value).trim(), h = '';
    GKEYS.forEach(function (k) {
      if (q && normText(k + ' ' + GL[k][0]).indexOf(q) < 0) return;
      h += '<button type="button" role="radio" aria-checked="' + (ipkCur === k) + '" class="ik' + (ipkCur === k ? ' on' : '') + '" data-act="ipk-pick" data-g="' + k + '">' + svg(GL[k][1]) + '<span>' + GL[k][0] + '</span><small class="mono">' + k + '</small></button>';
    });
    $('#ipkGrid').innerHTML = h || '<p class="hint">لا نتائج. جرّب أيقونتك الخاصة بالأسفل.</p>';
  }
  function pickGlyph(cur, cb) {
    ipkCb = cb; ipkCur = cur; ipkOpener = fingerprint(document.activeElement); $('#ipkQ').value = ''; $('#ipkErr').textContent = ''; $('#ipkTx').value = '';
    renderIpk(); $('#ipk').showModal(); $('#ipkQ').focus();
  }
  function ipkDone(g) { var cb = ipkCb; ipkCb = null; closeIpk(); if (cb && g) cb(g); }
  function closeIpk() { var d = $('#ipk'); if (d.open) d.close(); var el = null; try { el = ipkOpener && $(ipkOpener); } catch (x) { el = null; } if (el) el.focus({ preventScroll: true }); }
  function fileToGlyph(f) {
    return new Promise(function (res, rej) {
      if (/svg/.test(f.type)) {
        if (f.size > 100 * 1024) { rej(new Error('ملف SVG أكبر من 100KB.')); return; }
        var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = function () { rej(new Error('تعذّرت قراءة الملف.')); }; r.readAsDataURL(f); return;
      }
      if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { rej(new Error('الصيغ المدعومة: SVG وPNG وJPG وWEBP.')); return; }
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), s = Math.min(64 / im.width, 64 / im.height);
        x.drawImage(im, (64 - im.width * s) / 2, (64 - im.height * s) / 2, im.width * s, im.height * s); URL.revokeObjectURL(url); res(c.toDataURL('image/png'));
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('تعذّر فتح الصورة.')); }; im.src = url;
    });
  }

  /* ---------- camps manager ---------- */
  function swap(a, i, j) { var t = a[i]; a[i] = a[j]; a[j] = t; }
  function addCamp() {
    commit('إضافة معسكر', function () {
      var c = { id: uniqueId('camp'), name: 'معسكر جديد', short: 'جديد', theme: 'cc', glyph: 'layers', subs: [{ name: 'عام', icon: 'sparkles', glyph: 'sparkles', projects: [] }] };
      D.camps.push(c); L('+', 'added camp «' + c.name + '» id=' + c.id);
    });
    var inp = $('[data-f="camp-name"][data-ci="' + (D.camps.length - 1) + '"]'); if (inp) { inp.focus(); inp.select(); inp.scrollIntoView({ block: 'center' }); }
  }
  function delCamp(ci) {
    var c = D.camps[ci]; if (!c) return;
    if (D.camps.length < 2) { toast('لا يمكن حذف المعسكر الوحيد. أضف معسكرًا آخر أولًا.', { kind: 'err' }); return; }
    var n = c.subs.reduce(function (a, s) { return a + s.projects.length; }, 0), d = $('#dcamp'), op = fingerprint(document.activeElement);
    $('#dcT').textContent = 'حذف «' + c.name + '»؟';
    $('#dcB').textContent = n ? 'يحتوي هذا المعسكر على ' + n + ' مشروع. اختر ما يحدث لها. يمكنك التراجع بعد الحذف بـ Ctrl+Z.' : 'المعسكر فارغ. يمكنك التراجع بعد الحذف بـ Ctrl+Z.';
    $('#dcOpts').hidden = !n;
    var h = ''; D.camps.forEach(function (o, oi) { if (o === c) return; o.subs.forEach(function (s, si) { h += '<option value="' + oi + ':' + si + '">' + esc(o.short) + ' › ' + esc(s.name) + '</option>'; }); });
    $('#dcTo').innerHTML = h; $$('input[name=dcm]')[0].checked = true; $('#dcTo').disabled = false;
    var done = false;
    function fin(ok) {
      if (done) return; done = true; $('#dcYes').onclick = $('#dcNo').onclick = null; d.removeEventListener('close', onc); if (d.open) d.close();
      var el = null; try { el = op && $(op); } catch (x) { el = null; } if (el) el.focus({ preventScroll: true });
      if (!ok) return;
      var mode = n ? $('input[name=dcm]:checked').value : 'del', to = $('#dcTo').value.split(':');
      commit('حذف معسكر', function () {
        var moving = []; c.subs.forEach(function (s) { moving = moving.concat(s.projects); });
        if (mode === 'move' && moving.length) { var tc = D.camps[+to[0]], t = tc.subs[+to[1]]; placeInto(moving, t, tc); L('→', 'moved ' + moving.length + ' project(s) to «' + t.name + '»'); }
        else if (moving.length) L('−', 'deleted ' + moving.length + ' project(s) of «' + c.name + '»');
        D.camps.splice(D.camps.indexOf(c), 1); L('−', 'deleted camp «' + c.name + '»'); ui.sel.clear();
      }, { force: true });
      toast('حُذف المعسكر «' + c.name + '»', { undo: true });
    }
    function onc() { fin(false); }
    $('#dcYes').onclick = function () { fin(true); }; $('#dcNo').onclick = function () { fin(false); }; d.addEventListener('close', onc);
    d.showModal(); $('#dcNo').focus();
  }
  function campAct(act, ci, si, th) {
    var c = D.camps[ci], s = c && c.subs[si];
    if (act === 'camp-up' || act === 'camp-down') {
      var j = ci + (act === 'camp-up' ? -1 : 1); if (j < 0 || j >= D.camps.length) return;
      commit('ترتيب المعسكرات', function () { swap(D.camps, ci, j); L('~', 'moved camp «' + c.name + '» ' + (j < ci ? 'up' : 'down')); });
    } else if (act === 'camp-theme') {
      if (c.theme === th) return; commit('تغيير لون المعسكر', function () { c.theme = th; L('~', 'theme «' + c.name + '» → ' + th); });
    } else if (act === 'sub-up' || act === 'sub-down') {
      var j2 = si + (act === 'sub-up' ? -1 : 1); if (j2 < 0 || j2 >= c.subs.length) return;
      commit('ترتيب المعسكرات الفرعية', function () { swap(c.subs, si, j2); L('~', 'moved sub-camp «' + s.name + '» ' + (j2 < si ? 'up' : 'down')); });
    } else if (act === 'sub-add') {
      commit('إضافة معسكر فرعي', function () { c.subs.push({ name: 'معسكر فرعي جديد', icon: 'sparkles', glyph: 'sparkles', projects: [] }); L('+', 'added sub-camp «معسكر فرعي جديد» in «' + c.short + '»'); });
      var inp = $('[data-f="sub-name"][data-ci="' + ci + '"][data-si="' + (c.subs.length - 1) + '"]'); if (inp) { inp.focus(); inp.select(); }
    } else if (act === 'sub-del') {
      var n = s.projects.length;
      ask('حذف «' + s.name + '»؟', (n ? 'سيُحذف معه ' + n + ' مشروع. ' : '') + (c.subs.length === 1 ? 'سيُنشأ معسكر فرعي «عام» بدلًا منه لأن المعسكر لا يبقى بلا معسكرات فرعية. ' : '') + 'يمكنك التراجع بـ Ctrl+Z.', 'حذف', true).then(function (ok) {
        if (!ok) return;
        commit('حذف معسكر فرعي', function () {
          L('−', 'deleted sub-camp «' + s.name + '» (' + n + ' project(s))'); c.subs.splice(c.subs.indexOf(s), 1);
          if (!c.subs.length) { c.subs.push({ name: 'عام', icon: 'sparkles', glyph: 'sparkles', projects: [] }); L('+', 'added sub-camp «عام»'); }
        });
        toast('حُذف «' + s.name + '»', { undo: true });
      });
    } else if (act === 'pick-camp') {
      pickGlyph(c.glyph, function (g) { commit('تغيير أيقونة المعسكر', function () { c.glyph = g; L('~', 'glyph «' + c.name + '»'); }); });
    } else if (act === 'pick-sub') {
      pickGlyph(s.glyph, function (g) { commit('تغيير أيقونة المعسكر الفرعي', function () { var auto = KEYMAP[s.glyph] === s.icon || s.glyph === s.icon; s.glyph = g; if (KEYMAP[g] && auto) s.icon = KEYMAP[g]; L('~', 'glyph «' + s.name + '»'); }); });
    }
  }
  function onFieldChange(t) {
    var f = t.getAttribute('data-f'); if (!f) return;
    var ci = +t.getAttribute('data-ci'), si = +t.getAttribute('data-si'), c = D.camps[ci], v = t.value.trim(); if (!c) return;
    if (f === 'camp-name' || f === 'camp-short') {
      if (!v) { t.value = f === 'camp-name' ? c.name : c.short; toast('الاسم لا يمكن أن يكون فارغًا', { kind: 'err' }); return; }
      var key = f === 'camp-name' ? 'name' : 'short';
      commit('إعادة تسمية معسكر', function () { var old = c[key]; c[key] = v; L('~', 'renamed camp «' + old + '» → «' + v + '»'); }, { keep: 'camps' });
      if (f === 'camp-name') { var h = t.closest('.camp'); if (h) { $('h3', h).textContent = v; h.setAttribute('aria-label', v); } }
    } else if (f === 'camp-id') {
      var id = slug(v);
      if (!id) { t.value = c.id; toast('المعرّف: أحرف إنجليزية صغيرة وأرقام وشرطة فقط', { kind: 'err' }); return; }
      if (D.camps.some(function (o) { return o !== c && o.id === id; })) { t.value = c.id; toast('المعرّف «' + id + '» مستخدم في معسكر آخر', { kind: 'err' }); return; }
      t.value = id; commit('تغيير معرّف المعسكر', function () { L('~', 'camp id ' + c.id + ' → ' + id); c.id = id; }, { keep: 'camps' });
      var cid = t.closest('.camp'); if (cid) { var p = $('.cid', cid); p.textContent = id + p.textContent.slice(p.textContent.indexOf(' · ')); }
    } else if (f === 'sub-name') {
      var s = c.subs[si]; if (!s) return;
      if (!v) { t.value = s.name; toast('الاسم لا يمكن أن يكون فارغًا', { kind: 'err' }); return; }
      commit('إعادة تسمية معسكر فرعي', function () { var old = s.name; s.name = v; L('~', 'renamed sub-camp «' + old + '» → «' + v + '»'); }, { keep: 'camps' });
    } else if (f === 'sub-key') {
      var s2 = c.subs[si]; if (!s2) return;
      commit('تغيير مفتاح الموقع', function () { s2.icon = t.value; L('~', 'site keycap «' + s2.name + '» → ' + t.value); }, { keep: 'camps' });
    }
  }
  function onSetting(id) {
    if (id === 'sSite') {
      var v = $('#sSite').value.trim(), er = $('#sSiteE');
      if (v) { var u = null; try { u = new URL(v); } catch (x) { u = null; } if (!u || !/^https?:$/.test(u.protocol)) { er.textContent = 'رابط غير صالح. يجب أن يبدأ بـ https://'; $('#sSite').setAttribute('aria-invalid', 'true'); chip(); return; } }
      er.textContent = ''; $('#sSite').removeAttribute('aria-invalid');
      commit('تغيير رابط الموقع', function () { D.siteUrl = v; L('~', 'siteUrl = ' + (v || '(empty)')); }, { keep: 'settings' });
    } else if (id === 'sEvent') { var ev = $('#sEvent').value.trim(); commit('تغيير اسم الفعالية', function () { D.event = ev; L('~', 'event = «' + ev + '»'); }, { keep: 'settings' }); }
    else if (id === 'sSample') { var on = $('#sSample').checked; commit('تبديل البيانات التجريبية', function () { D.sample = on; L('~', 'sample = ' + on); }, { keep: 'settings' }); }
    ui.dirty = false; chip();
  }
  function changePw(e) {
    e.preventDefault(); var er = $('#pwErr'), o = $('#pwOld').value, n = $('#pwNew').value, n2 = $('#pwNew2').value; er.textContent = '';
    if (!o) { er.textContent = 'أدخل كلمة المرور الحالية.'; $('#pwOld').focus(); return; }
    if (n.length < 6) { er.textContent = 'كلمة المرور الجديدة أقصر من 6 أحرف.'; $('#pwNew').focus(); return; }
    if (n !== n2) { er.textContent = 'تأكيد كلمة المرور غير مطابق.'; $('#pwNew2').focus(); return; }
    A.change(o, n).then(function () { $('#pwForm').reset(); L('~', 'password changed'); renderLog(); toast('تم تغيير كلمة المرور'); }, function (x) { er.textContent = x && x.bad ? 'كلمة المرور الحالية غير صحيحة.' : ((x && x.message) || 'تعذّر التغيير.'); });
  }

  /* ---------- events ---------- */
  function menu(open) { $('#top').classList.toggle('menu-open', open); $('#menuBtn').setAttribute('aria-expanded', String(open)); }
  function onAct(t) {
    var act = t.getAttribute('data-act'), k = t.getAttribute('data-k'), ci = +t.getAttribute('data-ci'), si = +t.getAttribute('data-si');
    if (t.closest('#tbActions')) menu(false);
    if (act === 'more') { ui.more = ui.more === k ? null : k; renderList(); var f = $('[data-act="more"][data-k="' + k + '"]'); if (f && ui.more) { var first = $('.menu .mi:not(:disabled)', f.parentNode); if (first) first.focus(); else f.focus(); } else if (f) f.focus(); return; }
    if (ui.more && !t.closest('.menu')) { ui.more = null; }
    switch (act) {
      case 'undo': doUndo(); break;
      case 'redo': doRedo(); break;
      case 'export-js': download('data.js', '/* data.js · ' + stamp() + ' · مُصدَّر من لوحة الإدارة. استبدل به ملف data.js في المشروع ثم انشر. */\n' + S.toJs(cleanData()), 'text/javascript'); L('⇡', 'exported data.js (' + F.length + ' projects)'); renderLog(); toast('نُزِّل data.js. استبدل به الملف في المشروع لنشره للجميع.'); break;
      case 'export-json': download('expo-data-' + stamp() + '.json', JSON.stringify(cleanData(), null, 2) + '\n', 'application/json'); L('⇡', 'exported JSON'); renderLog(); toast('نُزِّل ملف JSON'); break;
      case 'import': $('#fileIn').click(); break;
      case 'reset': doReset(); break;
      case 'signout': A.end(); location.replace('login.html'); break;
      case 'add': openProject(null); break;
      case 'edit': if ($('#pvd').open) $('#pvd').close(); openProject(k); break;
      case 'preview': openPreview(k); break;
      case 'dup': ui.more = null; dupProj(k); break;
      case 'del': ui.more = null; delProj(k); break;
      case 'up': moveProj(k, -1); break;
      case 'down': moveProj(k, 1); break;
      case 'win': toggleWin(k); break;
      case 'sel-clear': ui.sel.clear(); renderList(); break;
      case 'bulk-delete': bulkDelete(); break;
      case 'clear-filters': ui.q = ''; ui.camp = ''; ui.sub = ''; ui.kind = ''; ui.win = false; $('#q').value = ''; $('#fWin').checked = false; renderFilters(); renderList(); break;
      case 'clear-log': logs = []; try { localStorage.removeItem(LOGKEY); } catch (e) { /* ignore */ } renderLog(); break;
      case 'dlg-close': closeProject(); break;
      case 'pvd-close': $('#pvd').close(); break;
      case 'ipk-close': ipkCb = null; closeIpk(); break;
      case 'ipk-pick': ipkDone(t.getAttribute('data-g')); break;
      case 'camp-add': addCamp(); break;
      case 'camp-del': delCamp(ci); break;
      default: campAct(act, ci, si, t.getAttribute('data-th'));
    }
    if (ui.more === null && $('#plist .menu')) renderList();
  }

  function init() {
    dlg = $('#dlg');
    $$('[data-i]').forEach(function (el) { el.innerHTML = ic(el.getAttribute('data-i')); });
    applyPrefs(); if (mq && mq.addEventListener) mq.addEventListener('change', applyTheme);
    D = normalize(clone(S.get())); loadLog(); flat();
    if (!logs.length) L('$', 'session started · ' + F.length + ' projects loaded');
    var lo = pref('logopen', '0') === '1'; $('#logBody').hidden = !lo; $('#logTgl').setAttribute('aria-expanded', String(lo));

    document.addEventListener('click', function (ev) {
      var tg = ev.target, t = tg.closest ? tg.closest('[data-act]') : null;
      if (ui.more && !(tg.closest && tg.closest('.more'))) { ui.more = null; renderList(); }
      if (t && t.getAttribute('data-act') !== 'sel' && !t.disabled) { onAct(t); return; }
      var m = tg.closest && tg.closest('.seg [data-mode]'); if (m) { ui.mode = m.getAttribute('data-mode'); renderList(); return; }
      if (tg.closest && tg.closest('#logTgl')) { var o = $('#logTgl').getAttribute('aria-expanded') !== 'true'; $('#logTgl').setAttribute('aria-expanded', String(o)); $('#logBody').hidden = !o; setPref('logopen', o ? '1' : '0'); if (o) $('#log').scrollTop = $('#log').scrollHeight; return; }
      if (tg.closest && tg.closest('#menuBtn')) { menu(!$('#top').classList.contains('menu-open')); return; }
      if (!(tg.closest && tg.closest('#tbActions'))) menu(false);
    });
    document.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.getAttribute('data-act') === 'sel') { var kk = t.getAttribute('data-k'); if (t.checked) ui.sel.add(kk); else ui.sel.delete(kk); renderList(); var again = $('input[data-act="sel"][data-k="' + kk + '"]'); if (again) again.focus({ preventScroll: true }); return; }
      if (t.id === 'selAll') { var V = visible(), all = V.every(function (e) { return ui.sel.has(e.p._k); }); V.forEach(function (e) { if (all) ui.sel.delete(e.p._k); else ui.sel.add(e.p._k); }); renderList(); return; }
      if (t.id === 'fCamp') { ui.camp = t.value; ui.sub = ''; renderFilters(); renderList(); return; }
      if (t.id === 'fSub') { ui.sub = t.value; renderList(); return; }
      if (t.id === 'fKind') { ui.kind = t.value; renderList(); return; }
      if (t.id === 'fWin') { ui.win = t.checked; renderList(); return; }
      if (t.id === 'bWin') { var v = t.value; t.value = ''; if (v !== '') bulkWinner(v); return; }
      if (t.id === 'bMove') { var mv = t.value; t.value = ''; if (mv !== '') bulkMove(mv); return; }
      if (t.id === 'fileIn') { onImportFile(t.files[0]); t.value = ''; return; }
      if (t.id === 'ipkFile') { var f = t.files[0]; t.value = ''; if (f) fileToGlyph(f).then(function (g) { ipkDone(g); }, function (x) { $('#ipkErr').textContent = x.message; }); return; }
      if (t.id === 'sSite' || t.id === 'sEvent' || t.id === 'sSample') { onSetting(t.id); return; }
      if (t.name === 'theme') { setPref('theme', t.value); applyTheme(); return; }
      if (t.name === 'dens') { setPref('density', t.value); applyPrefs(); return; }
      if (t.id === 'sMotion') { setPref('motion', t.checked ? 'reduce' : 'full'); applyPrefs(); return; }
      if (t.getAttribute('data-f')) { onFieldChange(t); return; }
      if (t.closest('#dlg')) {
        if (t.name === 'win') { preview(); winHint(); }
        if (t.name === 'kind') { syncKind(); preview(); showErrs(false); }
        if (t.id === 'fCampSel') { fillSubSel(0); preview(); winHint(); showErrs(false); }
        if (t.id === 'fSubSel') preview();
      }
    });
    var qt; $('#q').addEventListener('input', function (e) { clearTimeout(qt); var v = e.target.value; qt = setTimeout(function () { ui.q = v; renderList(); }, 120); });
    $('#ipkQ').addEventListener('input', renderIpk);
    $('#ipkUp').addEventListener('click', function () { $('#ipkFile').click(); });
    $('#ipkUse').addEventListener('click', function () {
      var v = $('#ipkTx').value.trim(), n = Array.from(v).length;
      if (!v || n > 4) { $('#ipkErr').textContent = 'اكتب إيموجي أو حرفًا إلى 4 رموز.'; $('#ipkTx').focus(); return; }
      ipkDone(v);
    });
    $('#ipkTx').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('#ipkUse').click(); } });
    $('#ipk').addEventListener('close', function () { ipkCb = null; });
    $('#pvdEdit').addEventListener('click', function () { $('#pvd').close(); openProject(pvKey); });
    document.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t.closest('#setForm') && (t.id === 'sSite' || t.id === 'sEvent')) { ui.dirty = true; chip(); }
      if (t.closest('#dlg')) { ui.dirty = true; chip(); descCount(); preview(); var f = t.id.replace(/^f/, ''); if (touched[f]) showErrs(false); }
    });
    dlg.addEventListener('focusout', function (e) { var id = e.target.id || ''; if (/^f(Name|Team|Link|Desc|Img)$/.test(id)) { touched[id.slice(1)] = true; showErrs(false); } });
    $('#pf').addEventListener('submit', function (e) { e.preventDefault(); saveProject(); });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); closeProject(); });
    $('#setForm').addEventListener('submit', function (e) { e.preventDefault(); });
    $('#pwForm').addEventListener('submit', changePw);

    document.addEventListener('keydown', function (e) {
      var t = e.target, mod = e.ctrlKey || e.metaKey, anyDlg = $('dialog[open]');
      var inText = t.closest && t.closest('textarea,select,input:not([type=checkbox]):not([type=radio])');
      if (e.key === 'Escape' && !anyDlg) {
        if (ui.more) { var mk = ui.more; ui.more = null; renderList(); var mb = $('[data-act="more"][data-k="' + mk + '"]'); if (mb) mb.focus(); }
        else if ($('#top').classList.contains('menu-open')) { menu(false); $('#menuBtn').focus(); }
        else if (ui.sel.size && location.hash === '#projects') { ui.sel.clear(); renderList(); }
        return;
      }
      if (e.key === 'Tab' && ui.more && !(t.closest && t.closest('.more'))) { ui.more = null; renderList(); }
      if (anyDlg || inText) return;
      if (mod && e.code === 'KeyA' && location.hash === '#projects') { e.preventDefault(); visible().forEach(function (x) { ui.sel.add(x.p._k); }); renderList(); toast(ui.sel.size + ' محدّد'); return; }
      if (mod && e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
      if (mod && e.code === 'KeyY') { e.preventDefault(); doRedo(); return; }
      if (e.key === 'Delete' && ui.sel.size && location.hash === '#projects' && !(t.closest && t.closest('button,a'))) { e.preventDefault(); bulkDelete(); }
    });
    window.addEventListener('hashchange', function () { route(true); });
    window.addEventListener('beforeunload', function (e) { if (ui.dirty) { e.preventDefault(); e.returnValue = ''; } });
    /* header height for the sticky bars (the header's own min-height is a literal, so this cannot feed back) */
    var tbm = function () { var h = $('.top-in').offsetHeight + 1; if (Math.abs(h - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tb')) || 0)) > 0.5) document.documentElement.style.setProperty('--tb', h + 'px'); };
    tbm(); window.addEventListener('resize', tbm); if (window.ResizeObserver) new ResizeObserver(tbm).observe($('.top-in'));
    renderAll({ force: true }); route(false);
  }
  init();
})();
