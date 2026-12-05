(function () {
  'use strict';
  var A = window.AUTH, $ = function (s) { return document.querySelector(s); };
  if (A.session()) { location.replace('admin.html'); return; }
  var first = !A.hasCred(), busy = false, tm = null;
  var f = $('#f'), err = $('#err'), go = $('#go'), u = $('#u'), p = $('#p'), c2 = $('#c2');

  function setMode() {
    $('#c2w').hidden = !first; $('#hp').hidden = !first;
    $('#kick').textContent = first ? 'CREATE ADMIN' : 'SIGN IN';
    $('#ttl').textContent = first ? 'إنشاء حساب المسؤول' : 'تسجيل الدخول';
    $('#sub').textContent = first ? 'أول تشغيل: اختر اسم مستخدم وكلمة مرور (6 أحرف على الأقل). تُحفظ في هذا المتصفح فقط.' : 'أدخل بيانات حساب لوحة الإدارة.';
    $('#path').textContent = first ? 'expo --admin --init' : 'expo --admin';
    go.textContent = first ? 'إنشاء الحساب والدخول' : 'دخول';
    p.setAttribute('autocomplete', first ? 'new-password' : 'current-password');
    document.title = (first ? 'إنشاء حساب' : 'تسجيل الدخول') + ' · لوحة إدارة المعرض';
  }
  function show(msg) { err.textContent = msg || ''; }
  function tick() {
    var w = A.wait();
    if (w > 0) { show('محاولات كثيرة خاطئة. أعد المحاولة بعد ' + w + ' ثانية.'); go.disabled = true; tm = setTimeout(tick, 500); }
    else { go.disabled = false; if (tm) { tm = null; show(''); } }
  }
  $('#eye').addEventListener('click', function () {
    var on = p.type === 'password'; p.type = on ? 'text' : 'password'; c2.type = p.type;
    this.setAttribute('aria-pressed', String(on)); this.textContent = on ? 'إخفاء' : 'إظهار'; this.setAttribute('aria-label', on ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
  });
  function enter() { location.replace('admin.html'); }
  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (busy) return;
    var name = u.value.trim(), pw = p.value;
    show('');
    if (!name) { show('اسم المستخدم مطلوب.'); u.focus(); return; }
    if (first) {
      if (!/^[\w.\-؀-ۿ]{3,32}$/.test(name)) { show('اسم المستخدم من 3 إلى 32 حرفًا (حروف وأرقام ونقطة وشرطة).'); u.focus(); return; }
      if (pw.length < 6) { show('كلمة المرور أقصر من 6 أحرف.'); p.focus(); return; }
      if (pw !== c2.value) { show('تأكيد كلمة المرور غير مطابق.'); c2.focus(); return; }
    } else if (!pw) { show('كلمة المرور مطلوبة.'); p.focus(); return; }
    busy = true; go.disabled = true;
    (first ? A.create(name, pw) : A.verify(name, pw)).then(enter, function (x) {
      busy = false; go.disabled = false;
      if (x && x.wait) { tick(); return; }
      if (x && x.bad) { show('اسم المستخدم أو كلمة المرور غير صحيحة.' + (x.left && x.left < 5 ? ' (متبقي ' + x.left + ' محاولات قبل الإيقاف المؤقت)' : '')); p.value = ''; p.focus(); return; }
      show((x && x.message) || 'تعذّر إتمام العملية.');
    });
  });
  setMode(); tick(); u.focus();
})();
