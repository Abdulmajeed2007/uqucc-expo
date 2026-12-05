/* Builds the exhibition model from data.js and draws each project's poster (preview card). */
(function () {
  'use strict';
  var D = window.EXPO_DATA;

  /* Ctrl + A posters follow the identity board «التحديد الكامل»: each sub-camp is a keycap (real renders cut from the
     board, img/keys/<icon>-t.webp). The cyber week is another camp with its own identity (the Cyber Week design system):
     its posters are PixelBlocks drawn from the project's name, inside cyan corner ticks, on the violet night. */
  var GROUND = {
    cc: { bg: '#0C272C', ink: '#FFFFFF', mute: '#A9C3C7', glow: 'rgb(53 139 154 / .30)', edge: 'rgb(232 240 241 / .12)', key: 't' },
    tw: { bg: '#07050F', ink: '#FFFFFF', mute: '#B9B0E0', glow: 'rgb(79 41 183 / .55)', edge: '#2F2766' }
  };
  var KEYS = ['activity', 'sparkles', 'cursor', 'chart', 'briefcase', 'crosshair', 'key'];
  function keySrc(iconName, colour) { return 'img/keys/' + (KEYS.indexOf(iconName) > -1 ? iconName : 'sparkles') + '-' + (colour || 't') + '.webp'; }

  /* sub-camp icons (24px grid, stroke 2), the same drawings as on the keycaps, for small UI */
  var ICON = {
    activity: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 10h2l1.5-2 2 4 1.5-2h3M12 16v4M8 20h8"/>',
    sparkles: '<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M19 3v4M17 5h4"/>',
    cursor: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 8h18"/><path d="M12 11l7 2.5-3 1-1 3z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    crosshair: '<circle cx="12" cy="12" r="8"/><path d="M22 12h-4M6 12H2M12 6V2M12 22v-4"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M17 6l3 3M14 9l2 2"/>'
  };
  function icon(name) {
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICON[name] || ICON.sparkles) + '</svg>';
  }

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }

  /* model: data.js lists projects under each sub-camp; the poster art and colour are chosen here */
  var camps = [], projects = [];
  (D.camps || []).forEach(function (c, ci) {
    var camp = { idx: ci, id: c.id, name: c.name, short: c.short || c.name, theme: c.theme === 'tw' ? 'tw' : 'cc', subs: [] };
    camps.push(camp);
    (c.subs || []).forEach(function (s, si) {
      camp.subs.push({ name: s.name, icon: s.icon || '' });
      (s.projects || []).forEach(function (p, pi) {
        if (!p || !String(p.name || '').trim()) return;
        projects.push({
          name: String(p.name).trim(), team: String(p.team || '').trim(), link: String(p.link || '').trim(), desc: String(p.desc || '').trim(), img: p.img || '', winner: Math.max(0, Math.min(3, parseInt(p.winner, 10) || 0)), solo: p.kind === 'solo',
          camp: camp, sub: si, subLabel: s.name, icon: s.icon || ''
        });
      });
    });
  });
  projects.forEach(function (p, i) { p.id = i + 1; p.maker = p.team; });

  /* the QR codes point at this site: use siteUrl, else the page's own address once it's online (never localhost) */
  var site = String(D.siteUrl || '').trim().replace(/#.*$/, '');
  if (!site && /^https?:$/.test(location.protocol) && !/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname)) {
    site = location.origin + location.pathname.replace(/index\.html$/, '');
  }
  function url(p) { return p.link || (site ? site + '#p' + p.id : ''); }
  function where(p) { return p.camp.name + (p.subLabel ? ' · ' + p.subLabel : ''); }
  function label(p) { return p.camp.short + (p.subLabel ? ' · ' + p.subLabel : ''); }

  /* Cyber Week «PixelBlocks»: stepped 2px-rounded squares in violet and lavender with one third voice (cyan or amber),
     mirrored like the Tuwaiq pixel marks, seeded by the project's name so it never changes between visits */
  function pixels(p) {
    var s = 7, i, j, out = '', ch = Array.from(p.name);
    for (i = 0; i < ch.length; i++) s = (s * 31 + ch[i].codePointAt(0)) >>> 0;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    var third = p.id % 2 ? '#57E3D8' : '#F4A664', C = 6, R = 7, cs = 34, x0 = (300 - C * cs) / 2 + 2, y0 = 66;
    for (j = 0; j < R; j++) for (i = 0; i < C / 2; i++) {
      if (rnd() > .56) continue;
      var v = rnd(), col = v < .52 ? '#4F29B7' : v < .84 ? '#A380FF' : third;
      [i, C - 1 - i].forEach(function (k) { out += '<rect x="' + (x0 + k * cs) + '" y="' + (y0 + j * cs) + '" width="' + (cs - 4) + '" height="' + (cs - 4) + '" rx="3" fill="' + col + '"/>'; });
    }
    var t = 'stroke="#57E3D8" stroke-width="3" fill="none"', a = 38, b = 262, c = 56, d = 316;
    out += '<path ' + t + ' d="M' + a + ' ' + (c + 18) + 'V' + c + 'H' + (a + 18) + 'M' + (b - 18) + ' ' + c + 'H' + b + 'V' + (c + 18) + 'M' + b + ' ' + (d - 18) + 'V' + d + 'H' + (b - 18) + 'M' + (a + 18) + ' ' + d + 'H' + a + 'V' + (d - 18) + '"/>';
    return '<svg class="poster-art" viewBox="0 0 300 400" aria-hidden="true" focusable="false">' + out + '</svg>';
  }

  function poster(p) {
    var g = GROUND[p.camp.theme], len = Array.from(p.name).length;
    var media = p.img
      ? '<img class="poster-img" src="' + esc(p.img) + '" alt="" loading="lazy" decoding="async">'
      : p.camp.theme === 'tw' ? pixels(p)
      : '<img class="poster-key" src="' + keySrc(p.icon, 't') + '" alt="" loading="lazy" decoding="async" draggable="false">';
    return '<div class="poster t-' + p.camp.theme + (p.img ? ' has-img' : '') + '" style="--pbg:' + g.bg + ';--pink:' + g.ink + ';--pmute:' + g.mute + ';--pglow:' + g.glow + ';--pedge:' + g.edge + ';--len:' + Math.max(len, 1) + '">' +
      media +
      '<span class="poster-com"><bdi>' + esc(p.subLabel || p.camp.short) + '</bdi></span><span class="poster-no">' + two(p.id) + '</span>' +
      '<strong class="poster-name">' + esc(p.name) + '</strong><span class="poster-by">' + esc(p.maker) + '</span></div>';
  }

  window.EXPO = { data: D, camps: camps, projects: projects, poster: poster, keySrc: keySrc, label: label, where: where, url: url, site: site, icon: icon, esc: esc, two: two };
})();
