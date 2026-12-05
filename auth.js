/* Client-side sign-in for the dashboard. Honest scope: it only gates the dashboard UI in this browser (credentials live in
   localStorage as username + salted SHA-256). It does NOT protect the published data.js or the site. */
(function () {
  'use strict';
  var CRED = 'expo.admin.cred', SESS = 'expo.admin.sess', FAIL = 'expo.admin.fail';
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function cred() { try { return JSON.parse(ls(CRED) || 'null'); } catch (e) { return null; } }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(''); }
  function rnd() { var a = new Uint8Array(16); crypto.getRandomValues(a); return hex(a); }
  function hash(salt, pw) {
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error('المتصفح لا يدعم التشفير هنا. افتح اللوحة عبر https أو localhost.'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw)).then(hex);
  }
  function fails() { try { return JSON.parse(ls(FAIL) || '{"n":0,"until":0}'); } catch (e) { return { n: 0, until: 0 }; } }
  function wait() { var f = fails(), r = f.until - Date.now(); return r > 0 ? Math.ceil(r / 1000) : 0; }
  function bad() {
    var f = fails(); f.n++;
    if (f.n >= 5) f.until = Date.now() + Math.min(300, 15 * (f.n - 4)) * 1000;
    try { localStorage.setItem(FAIL, JSON.stringify(f)); } catch (e) { /* ignore */ }
  }
  function good() { try { localStorage.removeItem(FAIL); } catch (e) { /* ignore */ } }
  function start(u) { try { sessionStorage.setItem(SESS, JSON.stringify({ u: u, t: Date.now() })); } catch (e) { /* ignore */ } }
  function session() {
    var c = cred(), s = null;
    try { s = JSON.parse(sessionStorage.getItem(SESS) || 'null'); } catch (e) { s = null; }
    return c && s && s.u === c.u ? s : null;
  }
  window.AUTH = {
    hasCred: function () { return !!cred(); },
    user: function () { var c = cred(); return c ? c.u : ''; },
    session: session,
    wait: wait,
    create: function (u, pw) {
      var salt = rnd();
      return hash(salt, pw).then(function (h) { localStorage.setItem(CRED, JSON.stringify({ u: u, s: salt, h: h })); good(); start(u); });
    },
    verify: function (u, pw) {
      var c = cred(), w = wait();
      if (w) return Promise.reject({ wait: w });
      if (!c) return Promise.reject(new Error('لا يوجد حساب.'));
      return hash(c.s, pw).then(function (h) {
        if (u.trim() === c.u && h === c.h) { good(); start(c.u); return true; }
        bad(); var w2 = wait(); return Promise.reject(w2 ? { wait: w2 } : { bad: true, left: Math.max(0, 5 - fails().n) });
      });
    },
    change: function (oldPw, newPw) {
      var c = cred(); if (!c) return Promise.reject(new Error('لا يوجد حساب.'));
      return hash(c.s, oldPw).then(function (h) {
        if (h !== c.h) return Promise.reject({ bad: true });
        var salt = rnd();
        return hash(salt, newPw).then(function (h2) { localStorage.setItem(CRED, JSON.stringify({ u: c.u, s: salt, h: h2 })); });
      });
    },
    end: function () { try { sessionStorage.removeItem(SESS); } catch (e) { /* ignore */ } }
  };
})();
