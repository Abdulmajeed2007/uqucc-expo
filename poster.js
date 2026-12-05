/* Builds the exhibition model from data.js and draws each project's poster (preview card). */
(function () {
  'use strict';
  var D = window.EXPO_DATA;

  /* poster palettes from the joint identity: cc = Computer Club teal, tw = Tuwaiq purple */
  var PAL = {
    tint:   { bg: '#E8F0F1', ink: '#0C272C', mute: '#1F4B53', a: '#2A636D', b: '#358B9A', c: '#FFFFFF', edge: 'rgb(12 39 44 / .12)' },
    teal:   { bg: '#2A636D', ink: '#FFFFFF', mute: '#E8F0F1', a: '#1F4B53', b: '#358B9A', c: '#E8F0F1', edge: 'rgb(255 255 255 / .16)' },
    white:  { bg: '#FFFFFF', ink: '#0C272C', mute: '#1F4B53', a: '#2A636D', b: '#358B9A', c: '#0C272C', edge: 'rgb(12 39 44 / .12)' },
    /* tw = the cyber hall, from the Cyber Week design system (Tuwaiq violet night, lavender, cyan signal) */
    lav:    { bg: '#A380FF', ink: '#07050F', mute: '#17103A', a: '#4F29B7', b: '#17103A', c: '#FFFFFF', edge: 'rgb(7 5 15 / .16)' },
    violet: { bg: '#4F29B7', ink: '#FFFFFF', mute: '#E6E0FF', a: '#17103A', b: '#57E3D8', c: '#FFFFFF', edge: 'rgb(255 255 255 / .18)' },
    night:  { bg: '#17103A', ink: '#FFFFFF', mute: '#B9B0E0', a: '#4F29B7', b: '#57E3D8', c: '#A380FF', edge: 'rgb(255 255 255 / .16)' }
  };

  /* sub-camp icons (24px grid, stroke 2) */
  var ICON = {
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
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

  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function f(n) { return n.toFixed(1); }

  /* Each art draws inside a 300×400 box, between y≈60 and y≈285, so the labels and the name stay clear. */
  var ART = {
    qr: function (c) {
      var r = rng(7), n = 11, s = 16, x0 = 62, y0 = 74, out = '', i, j;
      function finder(cx, cy) {
        return '<rect x="' + (x0 + cx * s) + '" y="' + (y0 + cy * s) + '" width="' + 5 * s + '" height="' + 5 * s + '" fill="' + c.c + '"/>' +
          '<rect x="' + (x0 + cx * s + s) + '" y="' + (y0 + cy * s + s) + '" width="' + 3 * s + '" height="' + 3 * s + '" fill="' + c.bg + '"/>' +
          '<rect x="' + (x0 + cx * s + 2 * s) + '" y="' + (y0 + cy * s + 2 * s) + '" width="' + s + '" height="' + s + '" fill="' + c.b + '"/>';
      }
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
        var inF = (i < 5 && j < 5) || (i > n - 6 && j < 5) || (i < 5 && j > n - 6);
        if (!inF && r() > .5) out += '<rect x="' + (x0 + i * s) + '" y="' + (y0 + j * s) + '" width="' + (s - 2) + '" height="' + (s - 2) + '" fill="' + (r() > .8 ? c.b : c.c) + '"/>';
      }
      return out + finder(0, 0) + finder(n - 5, 0) + finder(0, n - 5);
    },
    chat: function (c) {
      return '<rect x="40" y="76" width="170" height="58" rx="20" fill="' + c.a + '"/>' +
        '<path d="M58 98h110M58 114h74" stroke="' + c.c + '" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="90" y="150" width="170" height="58" rx="20" fill="' + c.b + '"/>' +
        '<path d="M108 172h110M108 188h60" stroke="' + c.c + '" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="40" y="224" width="120" height="44" rx="18" fill="' + c.a + '"/>' +
        '<circle cx="76" cy="246" r="5" fill="' + c.c + '"/><circle cx="100" cy="246" r="5" fill="' + c.c + '"/><circle cx="124" cy="246" r="5" fill="' + c.c + '"/>';
    },
    map: function (c) {
      return '<rect x="40" y="70" width="70" height="60" fill="' + c.a + '"/><rect x="126" y="70" width="48" height="96" fill="' + c.b + '"/>' +
        '<rect x="190" y="70" width="72" height="44" fill="' + c.a + '"/><rect x="40" y="146" width="70" height="104" fill="' + c.a + '"/>' +
        '<rect x="126" y="182" width="136" height="68" fill="' + c.a + '"/><rect x="190" y="130" width="72" height="36" fill="' + c.b + '"/>' +
        '<path d="M75 262V140H150V196H232" fill="none" stroke="' + c.c + '" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>' +
        '<circle cx="232" cy="196" r="13" fill="' + c.ink + '"/><circle cx="232" cy="196" r="5" fill="' + c.bg + '"/>' +
        '<circle cx="75" cy="262" r="6" fill="' + c.c + '"/>';
    },
    pulse: function (c) {
      var bars = '', h = [30, 52, 38, 70, 46, 84, 58, 40], i;
      for (i = 0; i < h.length; i++) bars += '<rect x="' + (44 + i * 28) + '" y="' + (262 - h[i]) + '" width="16" height="' + h[i] + '" fill="' + c.b + '" opacity=".55"/>';
      return bars + '<polyline points="34,150 96,150 116,100 138,208 162,70 186,178 204,150 268,150" fill="none" stroke="' + c.a + '" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<circle cx="162" cy="70" r="9" fill="' + c.a + '"/>';
    },
    shield: function (c) {
      return '<path d="M150 66L240 98V172C240 222 202 252 150 276C98 252 60 222 60 172V98Z" fill="' + c.a + '"/>' +
        '<path d="M150 90L218 114V172C218 208 192 230 150 250C108 230 82 208 82 172V114Z" fill="' + c.c + '"/>' +
        '<circle cx="150" cy="158" r="16" fill="' + c.a + '"/><rect x="144" y="164" width="12" height="34" rx="5" fill="' + c.a + '"/>';
    },
    calendar: function (c) {
      var out = '', r = rng(3), i, j;
      for (i = 0; i < 5; i++) for (j = 0; j < 5; j++) {
        var v = r(), x = 56 + i * 40, y = 70 + j * 40;
        out += v > .62 ? '<rect x="' + x + '" y="' + y + '" width="30" height="30" rx="6" fill="' + (v > .82 ? c.b : c.a) + '"/>'
          : '<rect x="' + (x + .75) + '" y="' + (y + .75) + '" width="28.5" height="28.5" rx="6" fill="none" stroke="' + c.mute + '" stroke-opacity=".4" stroke-width="1.5"/>';
      }
      return out;
    },
    compass: function (c) {
      var t = '', k;
      for (k = 0; k < 24; k++) t += '<line x1="150" y1="' + (k % 6 === 0 ? 62 : 68) + '" x2="150" y2="76" stroke="' + c.c + '" stroke-width="' + (k % 6 === 0 ? 4 : 2) + '" transform="rotate(' + k * 15 + ' 150 160)"/>';
      return '<circle cx="150" cy="160" r="102" fill="none" stroke="' + c.b + '" stroke-width="5"/>' + t +
        '<polygon points="150,98 164,160 150,172 136,160" fill="' + c.ink + '" transform="rotate(35 150 160)"/>' +
        '<polygon points="150,222 164,160 150,172 136,160" fill="' + c.b + '" transform="rotate(35 150 160)"/>' +
        '<circle cx="150" cy="160" r="7" fill="' + c.bg + '" stroke="' + c.ink + '" stroke-width="3"/>';
    },
    venn: function (c) {
      return '<circle cx="116" cy="164" r="76" fill="' + c.a + '"/><circle cx="188" cy="164" r="76" fill="' + c.b + '" fill-opacity=".9"/>' +
        '<path d="M152 98a76 76 0 0 1 0 132a76 76 0 0 1 0-132Z" fill="' + c.c + '"/>' +
        '<circle cx="152" cy="164" r="8" fill="' + c.a + '"/>';
    },
    rays: function (c) {
      var out = '', k, a, len;
      for (k = 0; k < 13; k++) {
        a = (-66 + k * 11) * Math.PI / 180; len = k % 2 ? 112 : 160;
        out += '<line x1="150" y1="266" x2="' + f(150 + Math.sin(a) * len) + '" y2="' + f(266 - Math.cos(a) * len) + '" stroke="' + (k % 2 ? c.b : c.ink) + '" stroke-width="' + (k % 2 ? 5 : 8) + '" stroke-linecap="round"/>';
      }
      return out + '<circle cx="150" cy="266" r="30" fill="' + c.a + '"/><circle cx="150" cy="266" r="12" fill="' + c.c + '"/>';
    },
    lock: function (c) {
      return '<path d="M112 160V128a38 38 0 0 1 76 0V160" fill="none" stroke="' + c.ink + '" stroke-width="16" stroke-linecap="round"/>' +
        '<rect x="82" y="156" width="136" height="112" rx="20" fill="' + c.a + '"/>' +
        '<rect x="96" y="170" width="108" height="84" rx="12" fill="' + c.c + '"/>' +
        '<circle cx="150" cy="204" r="13" fill="' + c.a + '"/><rect x="144" y="210" width="12" height="30" rx="5" fill="' + c.a + '"/>';
    },
    network: function (c) {
      var N = [[150, 168], [68, 96], [168, 72], [244, 118], [52, 214], [226, 230], [108, 270], [196, 286]];
      var L = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [2, 3], [4, 6], [5, 7], [0, 6], [3, 5]], out = '', i;
      for (i = 0; i < L.length; i++) out += '<line x1="' + N[L[i][0]][0] + '" y1="' + N[L[i][0]][1] + '" x2="' + N[L[i][1]][0] + '" y2="' + N[L[i][1]][1] + '" stroke="' + c.b + '" stroke-width="3"/>';
      for (i = 1; i < N.length; i++) out += '<circle cx="' + N[i][0] + '" cy="' + N[i][1] + '" r="11" fill="' + c.ink + '"/><circle cx="' + N[i][0] + '" cy="' + N[i][1] + '" r="4" fill="' + c.bg + '"/>';
      return out + '<circle cx="150" cy="168" r="24" fill="' + c.a + '" stroke="' + c.ink + '" stroke-width="3"/><circle cx="150" cy="168" r="9" fill="' + c.c + '"/>';
    },
    radar: function (c) {
      return '<circle cx="150" cy="170" r="104" fill="none" stroke="' + c.b + '" stroke-width="4"/>' +
        '<circle cx="150" cy="170" r="68" fill="none" stroke="' + c.b + '" stroke-width="3" opacity=".7"/>' +
        '<circle cx="150" cy="170" r="32" fill="none" stroke="' + c.b + '" stroke-width="3" opacity=".5"/>' +
        '<path d="M150 170L150 66A104 104 0 0 1 240 118Z" fill="' + c.b + '" opacity=".35"/>' +
        '<line x1="150" y1="170" x2="240" y2="118" stroke="' + c.ink + '" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="196" cy="110" r="7" fill="' + c.ink + '"/><circle cx="96" cy="216" r="6" fill="' + c.b + '"/><circle cx="182" cy="238" r="5" fill="' + c.b + '"/>' +
        '<circle cx="150" cy="170" r="7" fill="' + c.ink + '"/>';
    }
  };

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }

  /* model: data.js lists projects under each sub-camp; the poster art and colour are chosen here */
  var ART_BY_ICON = { activity: ['pulse', 'rays'], sparkles: ['chat', 'network'], cursor: ['map', 'calendar'], chart: ['venn', 'pulse'],
    briefcase: ['compass', 'rays'], crosshair: ['radar', 'shield'], key: ['lock', 'qr'] };
  var PAL_BY_THEME = { cc: ['tint', 'teal', 'white'], tw: ['lav', 'violet', 'night'] };
  var camps = [], projects = [];
  (D.camps || []).forEach(function (c, ci) {
    var camp = { idx: ci, id: c.id, name: c.name, short: c.short || c.name, theme: c.theme === 'tw' ? 'tw' : 'cc', subs: [] };
    camps.push(camp);
    var k = 0;
    (c.subs || []).forEach(function (s, si) {
      camp.subs.push({ name: s.name, icon: s.icon || '' });
      (s.projects || []).forEach(function (p, pi) {
        if (!p || !String(p.name || '').trim()) return;
        var arts = ART_BY_ICON[s.icon] || ['venn', 'rays'], pals = PAL_BY_THEME[camp.theme];
        projects.push({
          name: String(p.name).trim(), team: String(p.team || '').trim(), link: String(p.link || '').trim(), desc: String(p.desc || '').trim(), img: p.img || '',
          camp: camp, sub: si, subLabel: s.name, art: ART[p.art] ? p.art : arts[pi % arts.length], pal: PAL[p.pal] ? p.pal : pals[k % pals.length]
        });
        k++;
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

  function poster(p) {
    var c = PAL[p.pal];
    var len = Array.from(p.name).length;
    var media = p.img
      ? '<img class="poster-img" src="' + esc(p.img) + '" alt="" loading="lazy" decoding="async">'
      : '<svg class="poster-art" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + ART[p.art](c) + '</svg>';
    return '<div class="poster t-' + p.camp.theme + (p.img ? ' has-img' : '') + (p.pal === 'white' ? ' is-white' : '') + '" style="--pbg:' + c.bg + ';--pink:' + c.ink + ';--pmute:' + c.mute + ';--pedge:' + c.edge + ';--len:' + Math.max(len, 1) + '">' +
      media +
      '<span class="poster-com"><bdi>' + esc(p.subLabel || p.camp.short) + '</bdi></span><span class="poster-no">' + two(p.id) + '</span>' +
      '<strong class="poster-name">' + esc(p.name) + '</strong><span class="poster-by">' + esc(p.maker) + '</span></div>';
  }

  window.EXPO = { data: D, camps: camps, projects: projects, poster: poster, label: label, where: where, url: url, site: site, icon: icon, esc: esc, two: two };
})();
