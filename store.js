/* Data layer: data.js is the default; the admin dashboard (admin.html) saves its own copy in this browser
   (localStorage) and every page reads that copy first, so edits show up on the site at once.
   To publish for everyone: in the dashboard use «تصدير data.js» and replace data.js in the project. */
(function () {
  'use strict';
  var KEY = 'expo.data.v1', base = window.EXPO_DATA || { camps: [] };
  var defaults = JSON.parse(JSON.stringify(base));
  function load() { try { var r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  var ov = load();
  if (ov && ov.camps && ov.camps.length) window.EXPO_DATA = ov;
  window.EXPO_STORE = {
    key: KEY,
    defaults: defaults,
    get: function () { return JSON.parse(JSON.stringify(window.EXPO_DATA)); },
    save: function (d) { localStorage.setItem(KEY, JSON.stringify(d)); },
    reset: function () { localStorage.removeItem(KEY); },
    isCustom: function () { return !!load(); },
    toJs: function (d) { return 'window.EXPO_DATA = ' + JSON.stringify(d, null, 2) + ';\n'; }
  };
  window.addEventListener('storage', function (e) {
    if (e.key === KEY && !document.body.classList.contains('admin')) location.reload();
  });
})();
