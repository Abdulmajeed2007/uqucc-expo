/* معرض المشاريع: corridor (grid tunnel + projector show), project card with QR, room (card deck) and hash routes.
   Routes: #corridor, #projector, #room, #room-<camp id>, #p<number>. */
(function () {
  'use strict';
  var X = window.EXPO, D = X.data, C = X.camps, P = X.projects, E = X.esc, two = X.two;
  var body = document.body, root = document.documentElement;
  function $(id) { return document.getElementById(id); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function listen(mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else mq.addListener(fn); }
  function plural(n, one, pair, few, many) { return n === 1 ? one : n === 2 ? pair : n <= 10 ? n + ' ' + few : n + ' ' + many; }
  function nProjects(n) { return plural(n, 'مشروع واحد', 'مشروعان', 'مشاريع', 'مشروعًا'); }
  function nSubs(n) { return plural(n, 'معسكر واحد', 'معسكران', 'معسكرات', 'معسكرًا'); }
  function setHash(h) { try { history.replaceState(null, '', '#' + h); } catch (e) { /* some viewers refuse */ } }
  var CI = function (d) { return '<svg class="ci" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var ICO_CAMP = { all: CI('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'), cc: CI('<rect x="3" y="4" width="18" height="13" rx="3"/><path d="M8 21h8M9 10.5h6"/>'), tw: CI('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>') };
  var SEL = '<span class="sel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  var ICO_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  var reduce = window.matchMedia('(prefers-reduced-motion:reduce)');
  /* the corridor needs a wide, tall screen and motion: phones (even sideways) get the room */
  var wide = window.matchMedia('(min-width:821px) and (min-height:561px) and (prefers-reduced-motion:no-preference)');
  var view = '';

  /* shared text */
  if (D.sample) $('sample').hidden = false;
  var partner = D.partner || {};
  function partnerHTML(light) {
    var src = light && partner.logoLight ? partner.logoLight : partner.logo;
    return src ? '<img src="' + E(src) + '" alt="' + E(partner.name || '') + '">' : E(partner.name || '');
  }
  $$('[data-event]').forEach(function (el) { el.textContent = D.event || ''; });
  $$('[data-partner]').forEach(function (el) { el.innerHTML = partnerHTML(); });
  $$('[data-partner-name]').forEach(function (el) { el.textContent = partner.name || ''; });

  function qr(url) { if (!url) return ''; try { return window.QR.svg(url, '#0C272C'); } catch (e) { console.error(e); return ''; } }
  function qrInto(el, url) {
    var s = qr(url);
    el.classList.toggle('qr-gap', !s);
    el.innerHTML = s || 'يظهر الرمز بعد إضافة الرابط';
  }

  /* ═════════════ corridor: plan ═════════════ */
  /* The eye sits 900px (the CSS perspective) in front of the hall: at depth d = cam - 900.
     A project is "in front of you" when it is about 800px ahead of the eye, where a poster reads best. */
  var STEP = 520, IN = 900, OUT = 380, LOBBY0 = -600, LOBBY = 900, FOCUS = -100, EYE = 900, PXU = 1.1;
  var RING = 300, FOG0 = 3400, FOG1 = 5400;
  var LOOK = 650, CARD = 8500, GATE = 3800, INTRO = 4500, END = 9000;
  var hall = $('hall'), track = $('track'), zones = [], total = 0;

  /* museum: the corridor shows the winners only (ranked); the room holds every project. With no winners set it shows everything. */
  var PC = P.filter(function (p) { return p.winner > 0; }).sort(function (a, b) { return a.winner - b.winner; });
  var WONLY = PC.length > 0; if (!WONLY) PC = P.slice();
  var SP = 640, RANK = ['', 'المركز الأول', 'المركز الثاني', 'المركز الثالث'];
  function nWin(n) { return WONLY ? plural(n, 'فائز واحد', 'فائزان', 'فائزين', 'فائزًا') : nProjects(n); }
  (function plan() {
    var d = LOBBY;
    C.forEach(function (c) {
      var ps = PC.filter(function (p) { return p.camp === c; });
      if (!ps.length) return;
      var z = { camp: c, start: d, len: IN + ps.length * SP + OUT, projects: ps };
      ps.forEach(function (p, k) { p.d = d + IN + 120 + k * SP; p.left = k % 2 === 0; p.zone = zones.length; });
      zones.push(z); d += z.len;
    });
    total = d;
  })();
  var CAMMAX = Math.max(0, total - 200);

  /* ═════════════ corridor: build ═════════════ */
  var objs = []; /* every moving object with its depth range; it fades with distance instead of popping */
  function reg(kind, a, b) { objs.push({ kind: kind, a: a, b: b, mid: (a + b) / 2, v: true, o: 1, el: null }); return ' data-o="' + (objs.length - 1) + '"'; }
  function tf(x, y, z, rot) { return 'transform:translate3d(' + x + 'px,' + y + 'px,' + (-z) + 'px)' + (rot || '') + ' translate(-50%,-50%)'; }
  /* each ring is four thin strips, each its own small 3D layer, so only the lines are drawn */
  function rings(t, a, b) {
    var h = '', z;
    for (z = a + RING / 2; z < b; z += RING) {
      h += '<i class="rs h ' + t + '"' + reg('fog', z, z) + ' style="' + tf(0, 320, z) + '"></i>';
    }
    return h;
  }
  function lockupHTML(colour) {
    return '<span class="lockup"><img src="img/logo-' + (colour ? 'colour' : 'white') + '.png" alt="" width="130" height="120"><i class="sep"></i><span class="partner">' + partnerHTML(colour) + '</span></span>';
  }

  /* Cyber Week «RingDial»: concentric rings with the alphabet, hex pairs and ticks around a bright centre (board colours) */
  function ringDial() {
    var R = 92, o = '', i, a, AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', HX = '0123456789ABCDEF';
    for (i = 0; i < 26; i++) { a = i * 360 / 26; o += '<text x="100" y="' + (100 - R + 9) + '" transform="rotate(' + a.toFixed(1) + ' 100 100)">' + AB[i] + '</text>'; }
    var mid = '';
    for (i = 0; i < 16; i++) { a = i * 22.5; mid += '<text x="100" y="' + (100 - 62 + 8) + '" transform="rotate(' + a + ' 100 100)">' + HX[(i * 7) % 16] + HX[(i * 11 + 3) % 16] + '</text>'; }
    var tk = '';
    for (i = 0; i < 60; i++) tk += '<line x1="100" y1="' + (i % 5 ? 58 : 55) + '" x2="100" y2="61" transform="rotate(' + i * 6 + ' 100 100)"/>';
    return '<svg class="ring" viewBox="0 0 200 200" aria-hidden="true" focusable="false">' +
      '<circle cx="100" cy="100" r="97" class="r1"/><circle cx="100" cy="100" r="76" class="r1"/><circle cx="100" cy="100" r="50" class="r2"/>' +
      '<g class="spin a">' + o + '</g><g class="spin b">' + mid + '</g><g class="tk">' + tk + '</g>' +
      '<circle cx="100" cy="100" r="18" class="r3"/><circle cx="100" cy="100" r="6" class="core"/></svg>';
  }
  /* Cyber Week «HexColumn»: a fading wall of two-digit hex values with one highlighted cell, from a fixed seed */
  function hexWall(seed) {
    var s = seed * 9973 + 17, cells = '', i, r, c, v, hi = 4 + (seed % 5) * 4 + 2;
    function rnd() { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }
    for (r = 0; r < 12; r++) for (c = 0; c < 5; c++) {
      i = r * 5 + c; v = Math.floor(rnd() * 256).toString(16).toUpperCase(); if (v.length < 2) v = '0' + v;
      cells += '<i' + (i === hi ? ' class="hi"' : '') + ' style="--f:' + (1 - Math.abs(r - 5.5) / 7).toFixed(2) + '">' + v + '</i>';
    }
    return '<div class="hx">' + cells + '</div><p class="hx-cap">0x' + (seed * 4093 % 65535).toString(16).toUpperCase() + ' · DUMP</p>';
  }

  (function build() {
    var h = rings('z-lobby', LOBBY0, LOBBY);
    zones.forEach(function (z, zi) {
      var c = z.camp, t = 'z-' + c.theme;
      var meta = nWin(z.projects.length) + (c.subs.length ? ' · ' + nSubs(c.subs.length) : '');
      h += rings(t, z.start, z.start + z.len);
      /* the portal: a selection frame around the whole tunnel, drawn as dashed strips and square handles (small layers) */
      [[0, -320, 'h'], [0, 320, 'h'], [-500, 0, 'v'], [500, 0, 'v']].forEach(function (q) {
        h += '<i class="ps ' + q[2] + ' ' + t + '"' + reg('portal', z.start, z.start) + ' style="' + tf(q[0], q[1], z.start) + '"></i>';
      });
      [[-500, -320, 't', 'tl'], [-500, 0, 't', 'ml'], [-500, 320, 't', 'bl'], [500, -320, 'c', 'tr'], [500, 0, 'c', 'mr'], [500, 320, 'c', 'br']] /* board: purple handles left, teal right; the cyber hall turns them into corner ticks */.forEach(function (q) {
        h += '<i class="ph ph-' + q[2] + ' ph-' + q[3] + ' ' + t + '"' + reg('portal', z.start, z.start) + ' style="' + tf(q[0], q[1], z.start - 1) + '"></i>';
      });
      var keys = '<span class="keys" aria-hidden="true">' + c.subs.map(function (s) { return '<img src="' + X.keySrc(s.icon, 't') + '" alt="">'; }).join('') + '</span>';
      if (c.theme === 'tw') {
        /* cyber hall gate (Cyber Week signatures in the board's Tuwaiq colours): the cipher wheel turns, a status strip, and the name decrypts */
        var bld = '<span class="bbuild" aria-hidden="true"><i>+ camp/' + E(c.id) + '</i><i>+ ' + z.projects.length + ' projects</i><i>+ ' + c.subs.length + ' sub-camps</i><i class="ok">✓ mounted</i></span>';
        h += '<div class="banner ' + t + '"' + reg('banner', z.start, z.start) + ' data-zone="' + zi + '" style="' + tf(0, -178, z.start - 2) + '">' + bld + ringDial() +
          '<div class="btxt"><span class="status"><i aria-hidden="true"></i>ENTERING · CAMP 0' + (zi + 1) + '</span><b><bdi data-dec="' + E(c.name) + '">' + E(c.name) + '</bdi></b><span>' + E(meta) + '</span>' +
          '<span class="tags">' + c.subs.map(function (s) { return '<i>' + X.icon(s.icon) + '<bdi>' + E(s.name) + '</bdi></i>'; }).join('') + '</span></div></div>';
        /* hex walls on both sides, just past the gate */
        [-1, 1].forEach(function (sd) {
          h += '<div class="hexwall"' + reg('fog', z.start + 300, z.start + 300) + ' style="' + tf(sd * 470, -20, z.start + 300, ' rotateY(' + (sd < 0 ? 72 : -72) + 'deg)') + '">' + hexWall(zi * 7 + (sd + 2)) + '</div>';
        });
      } else {
        h += '<div class="banner ' + t + '"' + reg('banner', z.start, z.start) + ' style="' + tf(0, -178, z.start - 2) + '"><span class="bbuild" aria-hidden="true"><i>+ camp/' + E(c.id) + '</i><i>+ ' + z.projects.length + ' projects</i><i>+ ' + c.subs.length + ' sub-camps</i><i class="ok">✓ mounted</i></span>' + SEL +
          '<span class="eyebrow-m">CAMP 0' + (zi + 1) + '</span><b><bdi>' + E(c.name) + '</bdi></b><span>' + E(meta) + '</span>' + keys +
          '<span class="badge-sel bsel">' + z.projects.length + ' selected</span></div>';
      }
    });
    h += '<div class="endwall"' + reg('end', total, total) + ' style="' + tf(0, 0, total) + '" aria-hidden="true"><b>10100101001101</b><b>01101001010011</b><b>11010010100110</b><b>00101101001011</b><b>10010110100101</b></div>';
    PC.forEach(function (p, i) {
      h += '<figure class="art ' + (p.left ? 'l' : 'r') + ' z-' + p.camp.theme + '"' + reg('fog', p.d - 160, p.d + 160) + ' style="' + tf(p.left ? -372 : 372, -40, p.d, ' rotateY(' + (p.left ? 24 : -24) + 'deg)') + '">' +
        (WONLY ? '<span class="medal r' + p.winner + '" aria-hidden="true"><i></i>' + RANK[p.winner] + '</span>' : '') +
        '<button class="frame" type="button" data-i="' + P.indexOf(p) + '" aria-label="' + E(p.name + '، ' + p.team + '، ' + X.label(p)) + '. افتح البطاقة">' + SEL + X.poster(p) + '</button>' +
        '<figcaption class="plaque"><span class="num">' + two(p.id) + '</span><b>' + E(p.name) + '</b><small>' + E(p.team) + '</small>' +
        '<span class="pl-load"><i class="pl-f">' + fileOf(p) + '</i><i class="pl-pc">0%</i><i class="pl-b">' + asciiBar(0) + '</i></span></figcaption></figure>';
    });
    hall.innerHTML = h;
    $$('[data-o]', hall).forEach(function (el) { objs[+el.dataset.o].el = el; });
    $('zones').innerHTML = '<ul>' + zones.map(function (z, i) {
      return '<li><button class="zbtn t-' + z.camp.theme + '" type="button" data-z="' + i + '" aria-current="false">' + ICO_CAMP[z.camp.theme] + '<bdi>' + E(z.camp.short) + '</bdi><span class="num">' + z.projects.length + '</span></button></li>';
    }).join('') + '</ul>';
  })();

  if ($('msub')) $('msub').hidden = !WONLY;
  var arts = $$('.art', hall), zbtns = $$('.zbtn', $('zones'));

  /* shell: the tunnel's walls, floor and ceiling as one flat picture of converging lines per hall, drawn once.
     Looking straight down a uniform tunnel, it looks the same from every point. Beyond each portal ahead,
     a clipped copy in the next hall's colours shows everything farther than that portal. */
  /* the void: black ground, violet on the left wall, teal on the right, the dominant colour changes with the hall */
  var SHELL = {
    lobby: { bg: '#05040B', L: '#7159B8', R: '#2FA3B3', M: '#B1B2DA', op: .42, edge: .9, run: '#57E3D8', runOp: .6, glow: '#4F29B7', glowOp: .32, glow2: '#2FA3B3', glow2Op: .2 },
    cc: { bg: '#041014', L: '#5A44B0', R: '#3FB7C7', M: '#BFE3E8', op: .5, edge: 1, run: '#57E3D8', runOp: .7, glow: '#2FA3B3', glowOp: .4, glow2: '#4F29B7', glow2Op: .26 },
    tw: { bg: '#07050F', L: '#8A6BFF', R: '#2FA3B3', M: '#A380FF', op: .56, edge: 1, run: '#57E3D8', runOp: .85, glow: '#4F29B7', glowOp: .5, glow2: '#2FA3B3', glow2Op: .22 }
  };
  var themes = ['lobby'].concat(zones.map(function (z) { return z.camp.theme; }));
  var shellsEl = $('shells'), beyondEl = $('beyond'), SW = 0, SH = 0, OY = 0, cz = -1, shells = [], bys = [], gid = 0;
  /* KS grows the whole tunnel on big screens (projectors, 4K) so it fills them; the eye stays at the vanishing point */
  var KS = 1, sceneEl = $('scene'), stageEl = $('stage'), fxEl = $('fx');
  var fx = { on: false, raf: 0, last: 0, cam: 0, vel: 0, dpr: 1, W: 0, H: 0, pulses: [], dust: [], mx: 0, my: 0, px: 0, py: 0, acc: 0, frames: 0, q: 1 };
  /* pad: the walls are drawn a little past the screen's edges, so the mouse sway never shows an empty strip */
  function shellSVG(t, pad) {
    var c = SHELL[t], vx = SW / 2, vy = OY, K = 60, k0 = .16, fy = SH * .04 + 320, cy = SH * .04 - 320, out = '', x, y, id = 'gl' + (gid++);
    pad = pad || 0;
    var box = 'x="' + (-pad) + '" y="' + (-pad) + '" width="' + (SW + 2 * pad) + '" height="' + (SH + 2 * pad) + '"';
    function ln(dx, dy, col, w, op) {
      return '<line x1="' + (vx + dx * k0).toFixed(1) + '" y1="' + (vy + dy * k0).toFixed(1) + '" x2="' + (vx + dx * K).toFixed(1) + '" y2="' + (vy + dy * K).toFixed(1) +
        '" stroke="' + col + '" stroke-width="' + w + '" stroke-opacity="' + op + '"/>';
    }
    function side(x) { return x < 0 ? c.L : x > 0 ? c.R : c.M; }
    for (x = -1600; x <= 1600; x += 100) { out += ln(x, fy, side(x), x % 400 ? 1 : 1.6, x % 400 ? c.op * .7 : c.op); }
    out += ln(-500, fy, c.L, 3, c.edge) + ln(500, fy, c.R, 3, c.edge);
    out += ln(0, fy, c.run, 2.5, c.runOp);
    out += '<line x1="0" x2="' + SW + '" y1="' + vy.toFixed(1) + '" y2="' + vy.toFixed(1) + '" stroke="' + c.M + '" stroke-opacity=".35" stroke-width="1"/>';
    var R = Math.min(SW, SH) * .5;
    return '<svg viewBox="' + (-pad) + ' ' + (-pad) + ' ' + (SW + 2 * pad) + ' ' + (SH + 2 * pad) + '" width="' + (SW + 2 * pad) + '" height="' + (SH + 2 * pad) + '" aria-hidden="true" focusable="false">' +
      '<defs><radialGradient id="' + id + '" cx="' + vx + '" cy="' + vy + '" r="' + R.toFixed(0) + '" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0" stop-color="' + c.glow + '" stop-opacity="' + c.glowOp + '"/><stop offset=".35" stop-color="' + c.glow + '" stop-opacity="' + (c.glowOp * .3).toFixed(2) + '"/>' +
      '<stop offset="1" stop-color="' + c.glow + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + 'b" cx="' + (vx + SW * .26) + '" cy="' + (vy + SH * .12) + '" r="' + (R * 1.1).toFixed(0) + '" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0" stop-color="' + c.glow2 + '" stop-opacity="' + c.glow2Op + '"/><stop offset="1" stop-color="' + c.glow2 + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect ' + box + ' fill="' + c.bg + '"/>' + out + '<rect ' + box + ' fill="url(#' + id + ')"/><rect ' + box + ' fill="url(#' + id + 'b)"/></svg>';
  }
  function buildShell() {
    var st = $('stage');
    SW = st.clientWidth; SH = st.clientHeight; OY = SH * .46;
    if (!SW || !SH) return;
    KS = clamp(Math.min(SW / 1440, SH / 900), 1, 2.2);
    stageEl.style.setProperty('--ks', KS.toFixed(3)); sceneEl.style.transform = KS > 1.01 ? 'scale(' + KS.toFixed(3) + ')' : '';
    gid = 0; cz = -1;
    var pad = Math.ceil(16 * KS) + 6;
    shellsEl.style.inset = -pad + 'px';
    shellsEl.innerHTML = themes.map(function (t) { return '<div class="shell">' + shellSVG(t, pad) + '</div>'; }).join('');
    shells = $$('.shell', shellsEl);
    beyondEl.innerHTML = zones.map(function (z, i) { return '<div class="by" hidden><div class="by-in">' + shellSVG(themes[i + 1]) + '</div></div>'; }).join('');
    bys = $$('.by', beyondEl).map(function (el) { return { el: el, inner: el.firstChild, on: false, r: null }; });
    fxSize();
  }
  function shellPaint(eye) {
    var n = 0, i, Z, s, L, T, R, B, by;
    for (i = 0; i < zones.length; i++) if (zones[i].start - eye < 150) n = i + 1;
    if (n !== cz) { cz = n; shells.forEach(function (el, k) { el.classList.toggle('on', k === n); }); }
    for (i = 0; i < bys.length; i++) {
      by = bys[i]; Z = zones[i].start - eye;
      var on = i >= n && Z >= 150;
      if (on !== by.on) { by.on = on; by.el.hidden = !on; }
      if (!on) { by.r = null; continue; }
      /* the tunnel's whole cross-section at the portal's depth: everything beyond it is the next hall */
      s = EYE / Z * KS;
      L = Math.round(SW / 2 - 500 * s); R = Math.round(SW / 2 + 500 * s);
      T = Math.round(OY + (SH * .04 - 320) * s); B = Math.round(OY + (SH * .04 + 320) * s);
      by.r = [L, T, R, B];
      by.el.style.cssText = 'left:' + L + 'px;top:' + T + 'px;width:' + (R - L) + 'px;height:' + (B - T) + 'px';
      by.inner.style.transform = 'translate(' + (-L) + 'px,' + (-T) + 'px)';
    }
  }
  buildShell();

  /* ═════════════ corridor: camera ═════════════ */
  var cam = 0, camT = 0, tw = null, raf = 0, active = -1, zone = -1, auto = false, endOn = false, capT = 0;
  var flags = {};
  function flag(name, v) { if (flags[name] === v) return; flags[name] = v; body.classList.toggle(name, v); }

  function fillCap(p) {
    var card = $('cap-card');
    $('cap-no').textContent = two(p.id);
    $('cap-name').textContent = p.name;
    $('cap-by').textContent = p.team;
    $('cap-where').textContent = (WONLY && p.winner ? RANK[p.winner] + ' · ' : '') + X.label(p);
    card.classList.toggle('tw', p.camp.theme === 'tw');
    card.setAttribute('aria-label', 'افتح بطاقة ' + p.name + '، ' + p.team);
  }
  function setActive(i) {
    var first = active < 0, card = $('cap-card');
    if (active > -1) arts[active].classList.remove('on');
    active = i; arts[i].classList.add('on');
    if (first) { fillCap(PC[i]); return; }
    voidGlitch();
    card.classList.add('swap'); clearTimeout(capT);
    capT = setTimeout(function () { fillCap(PC[active]); card.classList.remove('swap'); }, 140);
  }
  function endShow(v) {
    endOn = v;
    var el = $('end');
    el.classList.toggle('on', v); el.setAttribute('aria-hidden', v ? 'false' : 'true');
    flag('atend', v);
    endFx(v);
  }
  /* «شكرًا لزيارتكم»: the hall collapses into a spiral of 0/1, then the digits fly back out and the words appear among them */
  var endCv = $('endfx'), endS = null;
  function endFx(on) {
    var el = $('end');
    if (!endCv) { el.classList.toggle('rev', on); return; }
    if (!on) { if (endS) { cancelAnimationFrame(endS.raf); endS = null; } el.classList.remove('rev'); endCv.getContext('2d').clearRect(0, 0, endCv.width, endCv.height); return; }
    if (endS) return;
    if (reduce.matches) { el.classList.add('rev'); return; }
    var W = endCv.clientWidth, H = endCv.clientHeight; if (!W || !H) { el.classList.add('rev'); return; }
    var ctx = endCv.getContext('2d'), CW = W > 1500 ? 24 : W > 700 ? 19 : 15, CH = Math.round(CW * 1.45), cols = Math.ceil(W / CW), rows = Math.ceil(H / CH), n = cols * rows, i, r, c;
    endCv.width = W; endCv.height = H;
    /* the words, as a mask: which cells sit inside the letters */
    var m = document.createElement('canvas'); m.width = W; m.height = H;
    var mc = m.getContext('2d'), fs = clamp(W / 6.4, 44, 170), cy = H * .47;
    mc.font = '700 ' + fs + 'px ' + (getComputedStyle(document.querySelector('.end-thanks')).fontFamily || 'sans-serif'); mc.textAlign = 'center'; mc.textBaseline = 'middle'; mc.direction = 'rtl';
    mc.fillText('شكرًا لزيارتكم', W / 2, cy);
    var md = mc.getImageData(0, 0, W, H).data, inM = new Uint8Array(n), rn = new Float32Array(n), ch = new Uint8Array(n);
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
      i = r * cols + c; rn[i] = Math.random(); ch[i] = Math.random() < .5 ? 1 : 0;
      var px = Math.min(W - 1, c * CW + CW / 2 | 0), py = Math.min(H - 1, r * CH + CH / 2 | 0);
      inM[i] = md[(py * W + px) * 4 + 3] > 90 ? 1 : 0;
    }
    ctx.font = '500 ' + (CW * .95) + 'px "IBM Plex Mono",ui-monospace,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var cx = W / 2, cyy = H / 2, rmax = Math.hypot(cx, cyy), t0 = 0, A = 2600, B = 5800, st = { raf: 0 }; endS = st;
    function f(t) {
      if (endS !== st) return;
      if (!t0) t0 = t;
      var el2 = t - t0, a = clamp(el2 / A, 0, 1), k = clamp((el2 - A) / B, 0, 1), x, y, d, th, rr, loc, al, bright;
      ctx.clearRect(0, 0, W, H);
      for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
        i = r * cols + c; x = c * CW + CW / 2; y = r * CH + CH / 2;
        if (rn[i] < .02 && k > .2) ch[i] ^= 1;
        if (el2 < A) {
          d = Math.hypot(x - cx, y - cyy); th = Math.atan2(y - cyy, x - cx);
          loc = clamp(a * 1.5 - (1 - d / rmax) * .5, 0, 1); loc = loc * loc * loc;
          rr = d * (1 - loc); th += loc * 2.6;
          al = (.5 - loc * .5) * (rn[i] < .55 ? 1 : .5); if (al < .02) continue;
          ctx.globalAlpha = al; ctx.fillStyle = loc > .6 ? '#B1B2DA' : (c % 2 ? '#7159B8' : '#2FA3B3');
          ctx.fillText(ch[i] ? '1' : '0', cx + rr * Math.cos(th), cyy + rr * Math.sin(th));
        } else {
          d = Math.hypot(x - cx, y - cyy); loc = clamp(k * 3 - (d / rmax) * .9, 0, 1); loc = 1 - Math.pow(1 - loc, 3);
          if (inM[i]) {
            bright = clamp(k * 1.5 - rn[i] * .6, 0, 1); al = bright * .95 + .06;
            ctx.globalAlpha = al * loc; ctx.fillStyle = bright > .55 ? '#E8FFFC' : '#57E3D8';
          } else {
            al = .5 * loc * (1 - .3 * k) * (.5 + .5 * Math.sin(el2 / 700 + rn[i] * 9)); if (al < .02) continue;
            ctx.globalAlpha = al; ctx.fillStyle = c % 3 ? '#7159B8' : '#2FA3B3';
          }
          ctx.fillText(ch[i] ? '1' : '0', cx + (x - cx) * loc, cyy + (y - cyy) * loc);
        }
      }
      ctx.globalAlpha = 1;
      if (k > .72 && !el.classList.contains('rev')) el.classList.add('rev');
      st.raf = requestAnimationFrame(f);
    }
    st.raf = requestAnimationFrame(f);
  }
  var artLoaded = [];
  function paint() {
    hall.style.transform = 'translateZ(' + cam.toFixed(1) + 'px)';
    var eye = cam - EYE, i, o, v, op, Z, best = 0, bd = 1e9, zi = 0, g = false;
    shellPaint(eye);
    for (i = 0; i < objs.length; i++) {
      o = objs[i]; Z = o.mid - eye; v = o.b > eye + 30; op = 1;
      if (o.kind === 'fog') op = Z <= FOG0 ? 1 : Z >= FOG1 ? 0 : 1 - (Z - FOG0) / (FOG1 - FOG0);
      else if (o.kind === 'banner') op = clamp((Z - 700) / 250, 0, 1);
      else if (o.kind === 'end') op = clamp((2800 - Z) / 1000, 0, 1);
      else if (o.kind === 'portal') v = v && Z > 120;
      if (op <= .005) v = false;
      if (v !== o.v) { o.v = v; o.el.style.visibility = v ? '' : 'hidden'; }
      if (v && Math.abs(op - o.o) > .01) { o.o = op; o.el.style.opacity = op >= .995 ? '' : op.toFixed(3); }
      if (o.kind === 'banner') {
        var lit = v && op > .6;
        if (lit !== !!o.lit) { o.lit = lit; o.el.classList.toggle('lit', lit); if (o.dec === undefined) o.dec = o.el.querySelector('[data-dec]'); if (o.dec) decrypt(o.dec, lit); }
      }
    }
    for (i = 0; i < PC.length; i++) { v = Math.abs(PC[i].d - cam - FOCUS); if (v < bd) { bd = v; best = i; } }
    if (best !== active) setActive(best);
    hudPaint();
    /* each project loads as you walk toward it: 0% far away, 100% about 1300 ahead of you (progress follows the camera, not a timer) */
    for (i = 0; i < PC.length; i++) {
      var st2 = artLoaded[i];
      if (st2 && st2.done) continue;
      Z = PC[i].d - eye;
      if (Z > 4200 || PC[i].d + 200 < eye) { if (!(PC[i].d + 200 < eye)) continue; }
      if (!st2) {
        st2 = artLoaded[i] = { p: 0, last: -1, done: false, ctl: null, el: arts[i].querySelector('.pl-load') };
        st2.ctl = asciiLoad(arts[i].querySelector('.frame'), { tw: PC[i].camp.theme === 'tw', manual: true });
        st2.pc = st2.el.querySelector('.pl-pc'); st2.bar = st2.el.querySelector('.pl-b');
      }
      var np = PC[i].d + 200 < eye ? 1 : clamp((3600 - Z) / 2200, 0, 1);
      if (np > st2.p) st2.p = np;
      if (st2.p - st2.last > .006 || (st2.p >= 1 && st2.last < 1)) {
        st2.last = st2.p; st2.ctl.set(st2.p);
        st2.pc.textContent = st2.p >= 1 ? 'READY ✓' : Math.round(st2.p * 100) + '%'; st2.bar.textContent = asciiBar(st2.p);
        arts[i].classList.toggle('ready', st2.p >= 1);
        if (st2.p >= 1) st2.done = true;
      }
    }
    for (i = 0; i < zones.length; i++) {
      if (cam + 100 >= zones[i].start) zi = i;
      v = zones[i].start - eye; if (v >= 600 && v <= 1250) g = true;
    }
    if (zi !== zone) { zone = zi; zbtns.forEach(function (b, k) { b.setAttribute('aria-current', k === zi ? 'true' : 'false'); }); }
    flag('intro', cam < 110);
    flag('atgate', g);
    if (!auto && (cam >= CAMMAX - 30) !== endOn) endShow(!endOn);
  }
  /* the cyber gate's name decrypts once it comes into view (Cyber Week «Decrypted Text»), and resets when it leaves */
  var GLYPHS = 'ابتثجحخدسشصطعفقكلمنهوي0123456789ABCDEF';
  function decrypt(el, on) {
    var final = el.dataset.dec, chars = Array.from(final), t0 = 0;
    cancelAnimationFrame(el._raf);
    if (!on || reduce.matches) { el.textContent = final; return; }
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 1100), done = Math.floor(k * chars.length), out = '', i;
      for (i = 0; i < chars.length; i++) out += i < done || chars[i] === ' ' ? chars[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      el.textContent = out;
      if (k < 1) el._raf = requestAnimationFrame(step);
    }
    el._raf = requestAnimationFrame(step);
  }
  function ease(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function frame(t) {
    raf = 0;
    if (tw) {
      var k = clamp((t - tw.t0) / tw.dur, 0, 1);
      cam = tw.a + (tw.b - tw.a) * ease(k);
      if (k >= 1) { tw = null; cam = camT; }
    } else {
      cam += (camT - cam) * .12;
      if (Math.abs(camT - cam) < .3) cam = camT;
    }
    paint();
    if (tw || cam !== camT) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function glide(v) { /* eased, time-based move (projector); returns its duration */
    v = clamp(v, 0, CAMMAX);
    if (Math.abs(v - cam) < 1) { camT = v; return 0; }
    camT = v;
    tw = { a: cam, b: camT, t0: performance.now(), dur: clamp(900 + Math.abs(camT - cam) * 1.1, 1400, 3200) };
    kick(); return tw.dur;
  }
  function sizeTrack() { track.style.height = (window.innerHeight + CAMMAX * PXU) + 'px'; }
  function readScroll() { camT = clamp(window.scrollY / PXU, 0, CAMMAX); }

  window.addEventListener('scroll', function () {
    if (view !== 'corridor' || auto) return;
    tw = null; readScroll(); kick();
  }, { passive: true });
  var rsT = 0;
  window.addEventListener('resize', function () {
    if (view !== 'corridor') return;
    clearTimeout(rsT);
    rsT = setTimeout(function () { sizeTrack(); buildShell(); paint(); if (!auto) { readScroll(); kick(); } }, 120);
  });

  function walkTo(c) { window.scrollTo({ top: Math.round(clamp(c, 0, CAMMAX) * PXU), behavior: reduce.matches ? 'auto' : 'smooth' }); }
  function stationOf(test) { for (var k = 0; k < stations.length; k++) if (test(stations[k])) return k; return 0; }
  function goProject(i) {
    if (auto) { visit(stationOf(function (s) { return s.i === P.indexOf(PC[i]); })); return; }
    walkTo(PC[i].d - FOCUS);
  }
  function goZone(zi) {
    if (auto) { visit(stationOf(function (s) { return s.t === 'gate' && s.zone === zi; })); return; }
    walkTo(zones[zi].start - 50);
  }
  $('zones').addEventListener('click', function (e) { var b = e.target.closest('.zbtn'); if (b) goZone(+b.dataset.z); });
  hall.addEventListener('focusin', function (e) { var f = e.target.closest('.frame'); if (f && f.matches(':focus-visible') && !auto) goProject(PC.indexOf(P[+f.dataset.i])); });
  $('again').addEventListener('click', function (e) { e.preventDefault(); walkTo(0); });

  /* ═════════════ effects ═════════════
     Light pulses run along the tunnel's rails (the same lines the shell draws), dust drifts toward you,
     and the vanishing point sways a little with the mouse (or slowly by itself in the projector).
     They sit behind the posters, skip the next hall seen through a portal, speed up with the scroll,
     and stop with «reduce motion». If the machine is slow they thin themselves out. */
  var RAILS = (function () {
    var r = [], x, y;
    for (x = -1200; x <= 1200; x += 100) { r.push([x, 320, x % 500 ? 0 : 1]); }
    return r;
  })();
  var HOT = [255, 46, 126];
  var FXC = { lobby: { p: [[87, 227, 216], [163, 128, 255], HOT], d: [185, 176, 224], s: [163, 128, 255], g: [87, 227, 216] },
    cc: { p: [[87, 227, 216], [163, 128, 255], HOT], d: [191, 227, 232], s: [87, 227, 216], g: [191, 227, 232] },
    tw: { p: [[163, 128, 255], [87, 227, 216], HOT], d: [185, 176, 224], s: [163, 128, 255], g: [163, 128, 255] } };
  var GL = '01ABCDEF<>/\\|+=#アイウエカキ'; /* void glyphs (hex, symbols, katakana) */
  var U0 = .16, U1 = 2.1, DZ0 = 200, DZ1 = 3600;
  function fxCount() { return Math.round((SW >= 1700 ? 34 : 26) * fx.q); }
  function fxSeed() {
    var n = fxCount(), m = Math.round(70 * fx.q), i;
    fx.pulses = []; fx.dust = [];
    fx.shards = []; fx.glyphs = [];
    for (i = 0; i < Math.round(12 * fx.q); i++) fx.shards.push({ x: (Math.random() - .5) * 1500, y: (Math.random() - .5) * 560, z: DZ0 + Math.random() * (DZ1 - DZ0), r: Math.random() * 6.28, vr: (Math.random() - .5) * 1.2, w: 26 + Math.random() * 60, k: Math.random() });
    for (i = 0; i < Math.round(26 * fx.q); i++) fx.glyphs.push(glyphNew(true));
    for (i = 0; i < n; i++) fx.pulses.push({ r: RAILS[Math.floor(Math.random() * RAILS.length)], u: U0 + Math.random() * (U1 - U0), c: Math.random(), a: .8 + Math.random() * .2 });
    for (i = 0; i < m; i++) fx.dust.push({ x: (Math.random() - .5) * 940, y: (Math.random() - .5) * 600, z: DZ0 + Math.random() * (DZ1 - DZ0), s: .6 + Math.random() * 1.4 });
  }
  function glyphNew(init) {
    var wall = Math.random() < .7;
    return { x: wall ? (Math.random() < .5 ? -1 : 1) * (360 + Math.random() * 640) : (Math.random() - .5) * 900, y: -300 + Math.random() * 300, z: init ? DZ0 + Math.random() * (DZ1 - DZ0) : DZ1, n: 4 + Math.floor(Math.random() * 6), c: Math.floor(Math.random() * GL.length), s: 90 + Math.random() * 120 };
  }
  function fxSize() {
    if (!fxEl || !SW) return;
    fx.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    fx.W = fxEl.width = Math.round(SW * fx.dpr); fx.H = fxEl.height = Math.round(SH * fx.dpr);
    fxSeed();
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }
  function fxDraw(dt, boost, t) {
    var ctx = fxEl.getContext('2d'), d = fx.dpr, W = fx.W, H = fx.H, vx = SW / 2 * d, vy = OY * d, ky = SH * .04, th = FXC[themes[Math.max(cz, 0)]] || FXC.lobby;
    var i, p, q, hx, hy, tx, ty, s, g, al, ut, any = false, b;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    for (i = 0; i < bys.length; i++) if (bys[i].on && bys[i].r) { any = true; break; }
    if (any) { /* keep out of the next hall seen through the portal */
      ctx.beginPath(); ctx.rect(0, 0, W, H);
      for (i = 0; i < bys.length; i++) { b = bys[i]; if (b.on && b.r) ctx.rect(b.r[0] * d, b.r[1] * d, (b.r[2] - b.r[0]) * d, (b.r[3] - b.r[1]) * d); }
      ctx.clip('evenodd');
    }
    /* dust */
    for (i = 0; i < fx.dust.length; i++) {
      p = fx.dust[i]; p.z -= (120 + boost * 900) * dt;
      if (p.z < DZ0) { p.z = DZ1; p.x = (Math.random() - .5) * 940; p.y = (Math.random() - .5) * 600; }
      s = EYE / p.z * KS;
      al = (1 - (p.z - DZ0) / (DZ1 - DZ0)) * Math.min(1, (p.z - DZ0) / 300) * .55;
      if (al < .02) continue;
      ctx.fillStyle = rgba(th.d, al);
      ctx.beginPath(); ctx.arc(vx + p.x * s * d, vy + (ky + p.y) * s * d, Math.min(3.2, .6 + p.s * s * 1.6) * d, 0, 6.2832); ctx.fill();
    }
    /* shards: wireframe fragments tumbling toward you out of the void */
    ctx.lineWidth = 1.4 * d; ctx.lineJoin = 'round';
    for (i = 0; i < fx.shards.length; i++) {
      p = fx.shards[i]; p.z -= (70 + boost * 700) * dt; p.r += p.vr * dt;
      if (p.z < DZ0) { p.z = DZ1; p.x = (Math.random() - .5) * 1500; p.y = (Math.random() - .5) * 560; }
      s = EYE / p.z * KS;
      al = (1 - (p.z - DZ0) / (DZ1 - DZ0)) * Math.min(1, (p.z - DZ0) / 400) * (.45 + .25 * Math.sin(t / 380 + p.k * 20));
      if (al < .02) continue;
      hx = vx + p.x * s * d; hy = vy + (ky + p.y) * s * d; var rw = p.w * s * d;
      ctx.beginPath();
      for (g = 0; g < 3; g++) { tx = hx + Math.cos(p.r + g * 2.094) * rw; ty = hy + Math.sin(p.r + g * 2.094) * rw * (g === 1 ? 1.25 : 1); if (g) ctx.lineTo(tx, ty); else ctx.moveTo(tx, ty); }
      ctx.closePath();
      q = th.s;
      ctx.fillStyle = rgba(q, al * .12); ctx.fill(); ctx.strokeStyle = rgba(q, al); ctx.stroke();
    }
    /* glyph rain: short falling streams on the walls */
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (i = 0; i < fx.glyphs.length; i++) {
      p = fx.glyphs[i]; p.z -= (100 + boost * 800) * dt; p.y += p.s * dt;
      if (p.z < DZ0 || p.y > 330) { fx.glyphs[i] = glyphNew(false); continue; }
      s = EYE / p.z * KS;
      al = (1 - (p.z - DZ0) / (DZ1 - DZ0)) * Math.min(1, (p.z - DZ0) / 300);
      if (al < .04) continue;
      ctx.font = '500 ' + Math.max(7, Math.round(15 * s * d)) + 'px "IBM Plex Mono",ui-monospace,monospace';
      for (g = 0; g < p.n; g++) {
        ctx.fillStyle = rgba(g === 0 ? [232, 240, 241] : th.g, al * (g === 0 ? .9 : .5 * (1 - g / p.n)));
        ctx.fillText(GL[(p.c + g * 7 + Math.floor(t / 160)) % GL.length], vx + p.x * s * d, vy + (ky + p.y - g * 24) * s * d);
      }
    }
    /* pulses */
    ctx.lineCap = 'round';
    for (i = 0; i < fx.pulses.length; i++) {
      p = fx.pulses[i]; p.u *= Math.exp((.85 + boost * 1.7) * dt);
      if (p.u > U1) { p.u = U0; p.r = RAILS[Math.floor(Math.random() * RAILS.length)]; p.c = Math.random(); p.a = (p.r[2] ? 1 : .8) + Math.random() * .2; }
      al = p.a * Math.min(1, (p.u - U0) / .22) * Math.min(1, (U1 - p.u) / .5);
      if (al < .02) continue;
      ut = p.u / 1.9;
      s = p.u * KS; hx = vx + p.r[0] * s * d; hy = vy + (ky + p.r[1]) * s * d;
      s = ut * KS; tx = vx + p.r[0] * s * d; ty = vy + (ky + p.r[1]) * s * d;
      q = th.p[p.c < .35 ? 1 : 0];
      g = ctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, rgba(q, 0)); g.addColorStop(1, rgba(q, Math.min(1, al)));
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy);
      ctx.strokeStyle = g; ctx.globalAlpha = .28; ctx.lineWidth = Math.min(14, 4 + p.u * 6) * d; ctx.stroke(); /* soft glow */
      ctx.globalAlpha = 1; ctx.lineWidth = Math.min(5, 1.8 + p.u * 2) * d; ctx.stroke();
    }
    /* scan: the tunnel's cross-section, lit, sweeping from the far end toward you */
    fx.scan = (fx.scan || 0) + (.16 + boost * .5) * dt;
    var sk = fx.scan % 1, sz = DZ1 - sk * (DZ1 - DZ0 - 300), q0 = th.p[0];
    al = 0;
    if (al > .02) {
      s = EYE / sz * KS;
      var x0 = vx - 500 * s * d, x1 = vx + 500 * s * d, y0 = vy + (ky - 320) * s * d, y1 = vy + (ky + 320) * s * d;
      ctx.strokeStyle = rgba(q0, al * .35); ctx.lineWidth = 10 * d; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = rgba(q0, al); ctx.lineWidth = 2 * d; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    }
    ctx.restore();
  }
  function fxFrame(t) {
    fx.raf = 0;
    if (!fx.on) return;
    var dt = Math.min(.05, (t - fx.last) / 1000 || .016), v, boost, tx, ty;
    fx.last = t;
    v = Math.abs(cam - fx.cam) / Math.max(dt, .001); fx.cam = cam;
    fx.vel += (v - fx.vel) * Math.min(1, dt * 6);
    boost = clamp(fx.vel / 700, 0, 2);
    fx.acc += dt; fx.frames++;
    if (fx.frames >= 90) { if (fx.acc / 90 > .027 && fx.q > .4) { fx.q *= .6; fxSeed(); } fx.frames = 0; fx.acc = 0; }
    /* sway: toward the mouse, or a slow drift in the projector */
    if (auto) { tx = Math.sin(t / 4300) * 9; ty = Math.cos(t / 5200) * 5; } else { tx = fx.mx; ty = fx.my; }
    fx.px += (tx - fx.px) * Math.min(1, dt * 4); fx.py += (ty - fx.py) * Math.min(1, dt * 4);
    sceneEl.style.perspectiveOrigin = 'calc(50% + ' + fx.px.toFixed(2) + 'px) calc(46% + ' + fx.py.toFixed(2) + 'px)';
    stageEl.style.setProperty('--sx', (fx.px * KS).toFixed(2) + 'px'); stageEl.style.setProperty('--sy', (fx.py * KS).toFixed(2) + 'px');
    fxDraw(dt, boost, t);
    if (t > (fx.nextG || 0)) { if (fx.nextG) voidGlitch(); fx.nextG = t + 3800 + Math.random() * 6500; }
    fx.raf = requestAnimationFrame(fxFrame);
  }
  /* a short RGB tear across the whole hall: now and then, and whenever a new project comes up */
  var glT = 0;
  function voidGlitch() {
    return; /* retired: the hall stays calm */
    if (reduce.matches || view !== 'corridor') return;
    stageEl.classList.add('glitch'); clearTimeout(glT);
    glT = setTimeout(function () { stageEl.classList.remove('glitch'); }, 170);
  }
  /* corner readouts + depth ruler */
  var hud = { d: $('hud-d'), s: $('hud-s'), z: $('hud-z'), p: $('hud-p'), dv: '', sv: '', zv: '' };
  function hudPaint() {
    var pr = clamp(cam / Math.max(1, CAMMAX), 0, 1), d = ('0000' + Math.round(cam / 4)).slice(-4), s = ('000' + Math.round(60 + 39 * pr)).slice(-3),
      z = zone < 0 || cam < 110 ? 'LOBBY' : zones[zone].camp.id.toUpperCase().slice(0, 14) + ' · 0' + (zone + 1);
    if (d !== hud.dv) { hud.dv = d; hud.d.textContent = d; }
    if (s !== hud.sv) { hud.sv = s; hud.s.textContent = s; }
    if (z !== hud.zv) { hud.zv = z; hud.z.textContent = z; }
    hud.p.style.transform = 'scaleY(' + pr.toFixed(3) + ')';
  }
  function fxGo() {
    var want = view === 'corridor' && !reduce.matches && !document.hidden && !!fxEl.getContext;
    if (want === fx.on) return;
    fx.on = want;
    if (want) { fx.last = performance.now(); fx.cam = cam; if (!fx.raf) fx.raf = requestAnimationFrame(fxFrame); }
    else {
      if (fx.raf) { cancelAnimationFrame(fx.raf); fx.raf = 0; }
      fxEl.getContext('2d').clearRect(0, 0, fx.W, fx.H);
      sceneEl.style.perspectiveOrigin = ''; stageEl.style.removeProperty('--sx'); stageEl.style.removeProperty('--sy'); fx.px = fx.py = 0;
    }
  }
  stageEl.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    fx.mx = -(e.clientX / SW - .5) * 28; fx.my = -(e.clientY / SH - .5) * 16;
  });
  stageEl.addEventListener('pointerleave', function () { fx.mx = fx.my = 0; });
  document.addEventListener('visibilitychange', fxGo);
  listen(reduce, fxGo);

  /* ═════════════ project card (shared by the show and the site's dialog) ═════════════ */
  function cardHTML(p, extra, inDialog) {
    var q = qr(X.url(p));
    return '<article class="pcard t-' + p.camp.theme + '">' + SEL +
      (inDialog ? '<button class="dlg-x" type="button" aria-label="إغلاق" data-x>' + ICO_X + '</button>' : '') +
      '<div class="pcard-poster">' + X.poster(p) + (inDialog ? '<span class="pl-dlg" aria-hidden="true"><i class="pl-f">' + fileOf(p) + '</i><i class="pl-pc">0%</i><i class="pl-b">' + asciiBar(0) + '</i></span>' : '') + '</div>' +
      '<div class="pcard-info">' +
      '<p class="pcard-top"><span class="tag-pill"><bdi>' + E(p.camp.short) + '</bdi></span>' + (p.winner ? '<span class="win-chip"><i aria-hidden="true">★</i>' + RANK[p.winner] + '</span>' : '') + '<span class="pnum num">' + two(p.id) + ' / ' + two(P.length) + '</span></p>' +
      '<h2 class="pcard-name"' + (inDialog ? ' id="pc-name"' : '') + '>' + E(p.name) + '</h2>' +
      (p.desc ? '<p class="pcard-desc">' + E(p.desc) + '</p>' : '') +
      '<dl><dt>' + (p.solo ? 'المشارك' : 'الفريق') + '</dt><dd>' + E(p.team) + '</dd><dt>المعسكر</dt><dd><bdi>' + E(p.subLabel || p.camp.name) + '</bdi></dd></dl>' +
      '<div class="pqr"><div class="pqr-code' + (q ? '' : ' qr-gap') + '">' + (q || 'يظهر الرمز بعد إضافة الرابط') + '</div>' +
      '<p>امسح الرمز لتفتح المشروع في جوالك</p></div>' +
      (extra || '') + '</div></article>';
  }
  function posterRect(i) { var ci = PC.indexOf(P[i]), el = ci > -1 && arts[ci] && arts[ci].querySelector('.poster'); return el ? el.getBoundingClientRect() : null; }
  /* the card grows out of the poster on the wall */
  function flip(card, from) {
    if (reduce.matches || !from || !card || !card.animate) return;
    var ps = card.querySelector('.pcard-poster'), r = ps.getBoundingClientRect(), cr = card.getBoundingClientRect();
    if (!r.width || !from.width) return;
    var s = from.width / r.width, dx = from.left + from.width / 2 - (r.left + r.width / 2), dy = from.top + from.height / 2 - (r.top + r.height / 2);
    card.style.transformOrigin = (r.left - cr.left + r.width / 2) + 'px ' + (r.top - cr.top + r.height / 2) + 'px';
    card.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: .35 }, { transform: 'none', opacity: 1 }],
      { duration: 680, easing: 'cubic-bezier(.23,1,.32,1)' });
  }

  /* projector spotlight */
  var spot = $('spot'), spotI = -1, spotT = 0;
  function spotOpen(i) {
    var p = P[i];
    clearTimeout(spotT); spotI = i;
    spot.className = 'spot t-' + p.camp.theme;
    spot.innerHTML = cardHTML(p, '', false);
    spot.hidden = false; void spot.offsetWidth;
    spot.classList.add('on'); flag('carded', true);
    flip(spot.querySelector('.pcard'), posterRect(i));
  }
  function spotClose() {
    if (spotI < 0) return;
    spotI = -1; spot.classList.remove('on'); flag('carded', false);
    clearTimeout(spotT);
    spotT = setTimeout(function () { if (spotI < 0) { spot.hidden = true; spot.innerHTML = ''; } }, 450);
  }

  /* site dialog */
  var dlg = $('dlg'), dbody = $('dlg-body'), cursor = 0, lastFocus = null;
  function dlgLoad(p) {
    var host = dbody.querySelector('.pcard-poster'), info = dbody.querySelector('.pcard-info'), row = host && host.querySelector('.pl-dlg');
    if (!host || !row) return;
    var pc = row.querySelector('.pl-pc'), bar = row.querySelector('.pl-b');
    info.classList.add('is-ld'); row.classList.add('on');
    asciiLoad(host, { tw: p.camp.theme === 'tw', dur: 1300, onProgress: function (v) { pc.textContent = Math.round(v * 100) + '%'; bar.textContent = asciiBar(v); },
      onDone: function () { pc.textContent = 'READY ✓'; bar.textContent = asciiBar(1); row.classList.add('ok'); info.classList.remove('is-ld'); } });
  }
  function dlgFill(i, anim) {
    cursor = (i + P.length) % P.length;
    var p = P[cursor];
    var nav = '<div class="pnav">' + (p.link ? '<a class="btn" href="' + E(p.link) + '" target="_blank" rel="noopener">افتح المشروع</a>' : '') +
      '<button class="btn' + (p.link ? ' ghost' : '') + '" type="button" data-nav="1">المشروع التالي</button><button class="btn ghost" type="button" data-nav="-1">المشروع السابق</button></div>';
    dbody.innerHTML = cardHTML(p, nav, true);
    if (anim) dlgLoad(p);
    if (view === 'room') setHash('p' + p.id);
  }
  function dlgOpen(i, fromRect) {
    if (auto) return;
    lastFocus = document.activeElement;
    var from = fromRect || posterRect(i);
    dlgFill(i);
    if (!dlg.open) dlg.showModal();
    flip(dbody.querySelector('.pcard'), from);
  }
  hall.addEventListener('click', function (e) { var b = e.target.closest('.frame'); if (b) dlgOpen(+b.dataset.i); });
  $('cap-card').addEventListener('click', function () { if (active > -1) dlgOpen(P.indexOf(PC[active])); });
  dbody.addEventListener('click', function (e) {
    if (e.target.closest('[data-x]')) { dlg.close(); return; }
    var n = e.target.closest('[data-nav]'); if (n) dlgFill(cursor + +n.dataset.nav, true);
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () {
    if (view === 'room') setHash('room'); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); });

  /* ═════════════ projector show ═════════════
     intro → for each camp: its portal, then each project (walk, then its card opens with a QR) → «شكرًا لزيارتكم» → again */
  var stations = [{ t: 'intro', cam: 0, dwell: INTRO }];
  zones.forEach(function (z, zi) {
    stations.push({ t: 'gate', cam: z.start - 50, dwell: GATE, zone: zi });
    z.projects.forEach(function (p) { stations.push({ t: 'proj', cam: p.d - FOCUS, i: P.indexOf(p), zone: zi }); });
  });
  stations.push({ t: 'end', cam: CAMMAX });

  var timers = [], st = 0, paused = false, idleT = 0, prog = $('prog'), veil = $('veil');
  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function clearAll() { timers.forEach(clearTimeout); timers = []; }
  function runProg(delay, dwell, theme) {
    prog.classList.remove('run'); void prog.offsetWidth;
    prog.style.setProperty('--delay', delay + 'ms'); prog.style.setProperty('--dwell', dwell + 'ms');
    prog.style.setProperty('--prog', theme === 'tw' ? '#57E3D8' : '#358B9A');
    prog.classList.add('run');
  }
  function stopProg() { prog.classList.remove('run'); }
  function themeOf(s) { return s.zone != null ? zones[s.zone].camp.theme : 'cc'; }
  function cardPhase(s) {
    runProg(0, CARD, themeOf(s));
    later(CARD, function () { spotClose(); later(450, function () { visit(st + 1); }); });
  }
  function visit(k) {
    clearAll(); setPaused(false);
    st = clamp(k, 0, stations.length - 1);
    var s = stations[st];
    if (s.t !== 'proj' || spotI !== s.i) spotClose();
    if (s.t !== 'end' && endOn) endShow(false);
    var d = glide(s.cam);
    if (s.t === 'proj') {
      stopProg();
      if (spotI === s.i) { cardPhase(s); return; }
      later(d + LOOK, function () { spotOpen(s.i); cardPhase(s); });
    } else if (s.t === 'end') {
      stopProg();
      later(d + 600, function () { endShow(true); runProg(0, END, 'cc'); later(END, restart); });
    } else {
      runProg(d, s.dwell, themeOf(s));
      later(d + s.dwell, function () { visit(st + 1); });
    }
  }
  function restart() {
    clearAll(); veil.classList.add('on');
    later(650, function () {
      endShow(false); spotClose(); stopProg();
      tw = null; cam = camT = 0; paint();
      veil.classList.remove('on'); visit(0);
    });
  }
  function setPaused(v) {
    paused = v; body.classList.toggle('paused', v);
    var b = $('p-pause');
    b.setAttribute('aria-pressed', v ? 'true' : 'false');
    b.setAttribute('aria-label', v ? 'متابعة العرض' : 'إيقاف مؤقت');
    b.querySelector('.i-pause').toggleAttribute('hidden', v);
    b.querySelector('.i-play').toggleAttribute('hidden', !v);
  }
  function togglePause() {
    if (!paused) { clearAll(); setPaused(true); }
    else visit(st);
  }
  function wake() {
    body.classList.remove('idle'); clearTimeout(idleT);
    idleT = setTimeout(function () { if (auto) body.classList.add('idle'); }, 2600);
  }
  function startAuto() {
    if (auto) return;
    auto = true; if (dlg.open) dlg.close();
    body.classList.add('projector'); root.style.overflow = 'hidden';
    if (endOn) endShow(false);
    tw = null; cam = camT = 0; paint(); setPaused(false);
    visit(0);
    wake(); document.addEventListener('pointermove', wake);
  }
  function stopAuto() {
    if (!auto) return;
    auto = false; clearAll(); clearTimeout(idleT);
    document.removeEventListener('pointermove', wake);
    spotClose(); stopProg();
    if (endOn) endShow(false);
    body.classList.remove('projector', 'idle', 'paused'); veil.classList.remove('on');
    root.style.overflow = '';
    tw = null; cam = camT; window.scrollTo(0, Math.round(camT * PXU)); paint();
  }
  $('proj').addEventListener('click', function () {
    try { var r = root.requestFullscreen && root.requestFullscreen(); if (r && r.catch) r.catch(function () {}); } catch (e) { /* not allowed here */ }
    if (location.hash === '#projector') route(); else location.hash = 'projector';
  });
  $('p-full').addEventListener('click', function () {
    try {
      var r = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen();
      if (r && r.catch) r.catch(function () {});
    } catch (e) { /* not allowed here */ }
  });
  $('p-pause').addEventListener('click', togglePause);
  qrInto($('cqr'), X.site ? X.site + '#room' : '');

  document.addEventListener('keydown', function (e) {
    if (view !== 'corridor' || dlg.open || e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (auto) {
      wake();
      if (k === 'Escape') location.hash = 'corridor';
      else if ((k === ' ' && !e.target.closest('button,a')) || k === 'k') { e.preventDefault(); togglePause(); }
      else if (k === 'ArrowLeft' || k === 'ArrowDown' || k === 'PageDown') { e.preventDefault(); visit(st + 1); }
      else if (k === 'ArrowRight' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); visit(st - 1); }
      return;
    }
    if (k === 'ArrowLeft') { e.preventDefault(); goProject(Math.min(active + 1, PC.length - 1)); }
    else if (k === 'ArrowRight') { e.preventDefault(); goProject(Math.max(active - 1, 0)); }
  });

  /* ═════════════ room: a flowing gallery ═════════════
     Inspora-style masonry that drifts as you scroll (columns move at different speeds), cards rise in one after
     another, a ticker speeds up with your scroll (ScrollVelocity idea), «Ctrl + A» selects every card (Ctrl + A system). */
  var R = { camp: 0, sub: -1, list: [], sel: false, cols: 0, q: '' };
  var roomEl = $('v-room'), tabsEl = $('tabs'), subsEl = $('subs'), colsEl = $('cols'), galEl = $('gallery');

  function inCamp(c) { return P.filter(function (p) { return p.camp === c; }); }
  tabsEl.innerHTML = '<button class="tab" role="tab" type="button" id="tab-all" data-c="-1" data-theme="cc" aria-selected="false" tabindex="-1">' + ICO_CAMP.all + '<bdi>الكل</bdi><span class="num">' + P.length + '</span></button>' +
    C.map(function (c, i) {
      return '<button class="tab" role="tab" type="button" id="tab-' + E(c.id) + '" data-c="' + i + '" data-theme="' + c.theme + '" aria-selected="false" tabindex="-1">' + ICO_CAMP[c.theme] + '<bdi>' + E(c.short) + '</bdi><span class="num">' + inCamp(c).length + '</span></button>';
    }).join('');
  var tabs = $$('.tab', tabsEl);

  $('idx').innerHTML = C.map(function (c) {
    var ps = inCamp(c);
    if (!ps.length) return '';
    return '<div class="grp t-' + c.theme + '"><h3>' + ICO_CAMP[c.theme] + '<bdi>' + E(c.name) + '</bdi><span class="num">' + ps.length + '</span></h3><ol>' + ps.map(function (p) {
      return '<li><button type="button" data-id="' + p.id + '"><span class="ixk"><img src="' + X.keySrc(p.icon, p.camp.theme === 'tw' ? 'p' : 't') + '" alt="" loading="lazy" width="56" height="56" draggable="false"><i class="num">' + two(p.id) + '</i></span><b>' + E(p.name) + '</b><span class="m">' + E(p.team) + '</span><span class="c"><bdi>' + E(p.subLabel) + '</bdi></span></button></li>';
    }).join('') + '</ol></div>';
  }).join('');
  /* desktop: the hovered row's poster peeks beside it */
  var peek = document.createElement('div'); peek.className = 'peek'; peek.setAttribute('aria-hidden', 'true');
  $('idx').parentNode.appendChild(peek);
  $('idx').addEventListener('pointerover', function (e) {
    var b = e.target.closest('button'); if (!b || e.pointerType === 'touch') return;
    var p = P[+b.dataset.id - 1], host = peek.parentNode.getBoundingClientRect(), r = b.getBoundingClientRect();
    if (peek.dataset.id !== b.dataset.id) { peek.innerHTML = X.poster(p); peek.dataset.id = b.dataset.id; }
    peek.style.top = Math.round(r.top - host.top + r.height / 2 - 120) + 'px'; peek.classList.add('on');
  });
  $('idx').addEventListener('pointerleave', function () { peek.classList.remove('on'); });

  /* hero stats: numbers count up whenever the scope changes */
  var statsEl = $('stats'), statN = [];
  statsEl.innerHTML = ['مشاريع', 'فرق', 'معسكرات'].map(function (l) { return '<div class="stat"><b class="num">0</b><span>' + l + '</span></div>'; }).join('');
  var statB = $$('b', statsEl);
  function fillStats() {
    var teams = {}; R.list.forEach(function (p) { teams[p.team] = 1; });
    var v = [R.list.length, Object.keys(teams).length, R.camp < 0 ? C.length : (C[R.camp].subs.length || 1)];
    statB.forEach(function (b, i) { countUp(b, v[i], '', 120 + i * 80); });
  }

  function renderTabs() {
    var c = R.camp < 0 ? null : C[R.camp], th = c ? c.theme : 'cc';
    tabs.forEach(function (t, i) { var on = i === R.camp + 1; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
    roomEl.classList.toggle('t-tw', th === 'tw'); roomEl.classList.toggle('t-cc', th !== 'tw');
    $('rstatus-t').textContent = (c ? (th === 'tw' ? 'CYBER WEEK' : 'CTRL + A') : 'ALL CAMPS') + ' · ' + two(R.list.length) + ' PROJECTS';
    placeTabSel(); ambient();
    if (!c || !c.subs.length) { subsEl.hidden = true; subsEl.innerHTML = ''; return; }
    subsEl.hidden = false; subsEl.scrollLeft = 0;
    subsEl.innerHTML = '<button class="sub" type="button" data-s="-1" aria-pressed="' + (R.sub < 0) + '">كل المعسكرات</button>' +
      c.subs.map(function (s, i) { return '<button class="sub" type="button" data-s="' + i + '" aria-pressed="' + (R.sub === i) + '">' + X.icon(s.icon) + '<bdi>' + E(s.name) + '</bdi></button>'; }).join('');
  }

  /* masonry: 2 columns on phones, 3 on tablets and laptops, 4 on wide screens; the shortest column takes the next card */
  function colCount() { var w = galEl.clientWidth || window.innerWidth; return w >= 1080 ? 4 : w >= 640 ? 3 : 2; }
  var cardEls = [], colEls = [], io = null;
  function cardEl(p, k) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'gc t-' + p.camp.theme; b.dataset.id = p.id; b.style.setProperty('--n', k);
    b.setAttribute('aria-label', p.name + '، ' + p.team + '، ' + X.label(p));
    b.style.setProperty('--n', k); b.dataset.k = k;
    b.dataset.dec = p.name;
    b.innerHTML = SEL + '<span class="gc-art"><span class="tilt"><i class="gc-grid"></i>' +
      '<span class="gc-no num">' + two(p.id) + '</span>' + (p.winner ? '<span class="gc-win"><i aria-hidden="true">★</i>' + RANK[p.winner] + '</span>' : '') + '<span class="gc-sub"><bdi>' + E(p.subLabel || p.camp.short) + '</bdi></span>' +
      '<span class="gc-stage"><i class="gc-pool"></i><img class="gc-key" src="' + X.keySrc(p.icon, p.camp.theme === 'tw' ? 'p' : 't') + '" alt="" loading="lazy" decoding="async" draggable="false"></span>' +
      '<b class="gc-name">' + E(p.name) + '</b><span class="gc-by">' + (p.solo ? '<i class="solo">فردي</i> ' : '') + E(p.team) + '</span>' +
      '<span class="gc-load"><span class="gc-row"><span class="gc-file">' + fileOf(p) + '</span><span class="gc-st">QUEUED</span><span class="gc-pc">0%</span></span><span class="gc-bar">' + asciiBar(0) + '</span></span></span></span>';
    return b;
  }
  /* bento: one CSS grid of compact tiles; winners take the big and wide tiles, the rest fill in (grid-auto-flow: dense) */
  function layoutCols(force) {
    if (!force && colsEl.children.length) return;
    colsEl.innerHTML = ''; colEls = [];
    cardEls.forEach(function (b) { colsEl.appendChild(b); });
    watch();
  }
  function watch() {
    if (io) io.disconnect();
    if (reduce.matches || !('IntersectionObserver' in window)) { cardEls.forEach(function (b) { b.classList.add('in'); loadCard(b, 0); }); return; }
    io = new IntersectionObserver(function (es) {
      var k = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in'); loadCard(e.target, k++ * 320); io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    cardEls.forEach(function (b) { if (!b.classList.contains('in')) io.observe(b); });
  }
  var bxNc = 0;
  function ncNow() { var w = window.innerWidth; return w >= 1080 ? 6 : w >= 640 ? 4 : 2; }
  function bitc(m) { var n = 0; while (m) { n += m & 1; m >>= 1; } return n; }
  function fitTiles() {
    var nc = bxNc = ncNow(), items = cardEls.map(function (b) { return { b: b, c: b.dataset.bx || '', keep: b.dataset.keep === '1' }; });
    function holes() {
      var g = [], R = 0;
      function free(r, c, w, h) { for (var y = r; y < r + h; y++) for (var x = c; x < c + w; x++) if (g[y] && g[y][x]) return false; return true; }
      items.forEach(function (it) {
        var w = (it.c === 'bx-big' || it.c === 'bx-wide') ? Math.min(2, nc) : 1, h = (it.c === 'bx-big' || it.c === 'bx-tall') ? 2 : 1, r = 0, c, done = false;
        for (; !done; r++) for (c = 0; c + w <= nc && !done; c++) if (free(r, c, w, h)) {
          for (var y = r; y < r + h; y++) { g[y] = g[y] || []; for (var x = c; x < c + w; x++) g[y][x] = 1; }
          R = Math.max(R, r + h); done = true;
        }
      });
      var n = 0, last = 0; for (var y = 0; y < R; y++) for (var x = 0; x < nc; x++) if (!(g[y] && g[y][x])) { if (y < R - 1) n++; else last++; }
      return n * 1000 + last * 10;
    }
    var sp = []; items.forEach(function (it, i) { if (!it.keep && it.c) sp.push(i); });
    sp = sp.slice(-11);
    var orig = sp.map(function (i) { return items[i].c; }), best = 1e9, bm = 0, m, j, sc;
    for (m = 0; m < (1 << sp.length); m++) {
      for (j = 0; j < sp.length; j++) items[sp[j]].c = (m >> j & 1) ? orig[j] : '';
      sc = holes() + sp.length - bitc(m);
      if (sc < best) { best = sc; bm = m; }
    }
    for (j = 0; j < sp.length; j++) items[sp[j]].c = (bm >> j & 1) ? orig[j] : '';
    items.forEach(function (it) { it.b.classList.remove('bx-big', 'bx-wide', 'bx-tall'); if (it.c) it.b.classList.add(it.c); });
  }
  window.addEventListener('resize', function () { if (ncNow() !== bxNc && cardEls.length) fitTiles(); });
  function rebuild() {
    R.list = P.filter(function (p) { return (R.camp < 0 || p.camp === C[R.camp]) && (R.sub < 0 || p.sub === R.sub) && (!R.q || (p.name + ' ' + p.team + ' ' + (p.subLabel || '')).toLowerCase().indexOf(R.q) > -1); })
      .map(function (p, i) { return [p, i]; }).sort(function (a, b) { var wa = a[0].winner || 9, wb = b[0].winner || 9; return wa - wb || a[1] - b[1]; }).map(function (x) { return x[0]; });
    var TILE = ['', 'bx-tall', '', '', 'bx-wide', '', '', '', 'bx-tall', ''], nw = 0;
    cardEls = R.list.map(function (p, k) {
      var b = cardEl(p, k), t = p.winner === 1 ? 'bx-big' : p.winner > 0 ? 'bx-wide' : TILE[nw++ % TILE.length];
      b.dataset.bx = t; b.dataset.keep = p.winner > 0 ? '1' : '';
      return b;
    });
    fitTiles();
    colsEl.classList.toggle('all-sel', R.sel);
    cardEls.forEach(function (b) { b.classList.toggle('is-sel', R.sel); });
    layoutCols(true);
    $('empty').hidden = !!R.list.length;
    renderTabs(); fillStats(); fillCount(); par(); termReset();
  }
  function fillCount() {
    var el = $('gcount'); el.classList.toggle('on', R.sel);
    if (R.sel) countUp(el, R.list.length, ' selected', 200); else { cancelAnimationFrame(el._cu); el.textContent = R.list.length + ' projects'; }
  }
  function setSel(v) {
    R.sel = v; var b = $('selall');
    b.setAttribute('aria-pressed', v ? 'true' : 'false'); $('selall-t').textContent = v ? 'ألغِ التحديد' : 'حدّد الكل';
    colsEl.classList.toggle('all-sel', v);
    cardEls.forEach(function (c, i) { c.style.setProperty('--sd', (i * 45) + 'ms'); c.classList.toggle('is-sel', v); });
    fillCount();
  }
  $('selall').addEventListener('click', function () { setSel(!R.sel); });
  document.addEventListener('keydown', function (e) {
    if (view !== 'room' || dlg.open || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'a') return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || ''))) return;
    e.preventDefault(); keyDown($('selall')); setSel(!R.sel);
  });

  /* scroll: columns drift at alternating speeds; the ticker follows scroll speed */
  var parOn = false;
  function par() {
    if (reduce.matches || view !== 'room' || !colEls.length) return;
    var g = galEl.getBoundingClientRect(), vh = window.innerHeight, pr = clamp((vh / 2 - (g.top + g.height / 2)) / (g.height / 2 + vh / 2), -1, 1);
    colEls.forEach(function (c, i) { c.style.setProperty('--py', (pr * (i % 2 ? 1 : -1) * (14 + i * 4)).toFixed(1) + 'px'); });
  }
  window.addEventListener('scroll', function () { if (parOn) return; parOn = true; requestAnimationFrame(function () { parOn = false; par(); }); }, { passive: true });
  window.addEventListener('resize', function () { clearTimeout(plT2); plT2 = setTimeout(function () { tkSize(); par(); }, 120); });
  var plT2 = 0;

  var tkEl = $('tk'), tkX = 0, tkW = 0, tkV = 0, tkY = window.scrollY, tkRaf = 0;
  tkEl.innerHTML = (function () { var h = P.map(function (p) { return '<span class="tki"><bdi>' + E(p.name) + '</bdi><i class="tks"></i></span>'; }).join(''); return h + h; })();
  function tkSize() { tkW = tkEl.scrollWidth / 2; }
  function tkFrame() {
    tkRaf = requestAnimationFrame(tkFrame);
    if (view !== 'room' || document.hidden || !tkW) return;
    var y = window.scrollY, d = y - tkY; tkY = y; tkV += (d - tkV) * .12;
    tkX -= .5 + tkV * .35;
    if (tkX <= -tkW) tkX += tkW; else if (tkX > 0) tkX -= tkW;
    tkEl.style.transform = 'translate3d(' + tkX.toFixed(1) + 'px,0,0) skewX(' + clamp(-tkV * .25, -8, 8).toFixed(2) + 'deg)';
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tkSize);
  tkSize();
  if (!reduce.matches) tkRaf = requestAnimationFrame(tkFrame);

  /* hover tilt on desktop (Cyber Week TiltedCard idea) */
  if (window.matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches) {
    colsEl.addEventListener('pointermove', function (e) {
      var a = e.target.closest('.gc-art'); if (!a) return;
      var r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, tl = a.firstElementChild;
      tl.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg'); tl.style.setProperty('--rx', (-y * 12).toFixed(2) + 'deg');
      tl.style.setProperty('--mx', (x * -18).toFixed(1) + 'px'); tl.style.setProperty('--my', (y * -14).toFixed(1) + 'px');
    });
    /* the name scrambles and settles when you point at a card (Cyber Week «Decrypted Text») */
    colsEl.addEventListener('pointerover', function (e) {
      var g = e.target.closest('.gc'); if (!g || g.contains(e.relatedTarget)) return;
      var n = g.querySelector('.gc-name'); n.dataset.dec = g.dataset.dec; decrypt(n, true);
    });
    colsEl.addEventListener('pointerout', function (e) {
      var a = e.target.closest('.gc-art'); if (!a || a.contains(e.relatedTarget)) return;
      var t = a.firstElementChild; t.style.setProperty('--ry', '0deg'); t.style.setProperty('--rx', '0deg'); t.style.setProperty('--mx', '0px'); t.style.setProperty('--my', '0px');
    });
  }

  function setCamp(ci, touched) { var changed = ci !== R.camp; R.camp = ci; R.sub = -1; rebuild(); if (touched && changed) enterHero(); }
  function focusCard(id, open) {
    var b = cardEls.filter(function (c) { return +c.dataset.id === id; })[0];
    if (!b) return;
    b.classList.add('in');
    if (open) { var art = b.querySelector('.poster'), rc = art ? art.getBoundingClientRect() : null; if (rc && (rc.bottom < 0 || rc.top > window.innerHeight)) rc = null; dlgOpen(id - 1, rc); }
    else { b.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' }); b.classList.add('pulse'); setTimeout(function () { b.classList.remove('pulse'); }, 1400); }
  }
  function openInRoom(id) {
    var p = P[id - 1]; if (!p) return false;
    if (!cardEls.some(function (c) { return +c.dataset.id === id; })) { R.camp = p.camp.idx; R.sub = -1; rebuild(); }
    setTimeout(function () { focusCard(id, true); }, 350);
    return true;
  }

  tabsEl.addEventListener('click', function (e) { var t = e.target.closest('.tab'); if (t && +t.dataset.c !== R.camp) setCamp(+t.dataset.c, true); });
  tabsEl.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : e.key === 'Home' ? -99 : e.key === 'End' ? 99 : 0;
    if (!d) return; e.preventDefault();
    var cur = R.camp + 1, i = Math.abs(d) === 99 ? (d < 0 ? 0 : tabs.length - 1) : (cur + d + tabs.length) % tabs.length;
    setCamp(i - 1, true); tabs[i].focus();
  });
  subsEl.addEventListener('click', function (e) { var b = e.target.closest('.sub'); if (!b) return; R.sub = +b.dataset.s; rebuild(); });
  colsEl.addEventListener('click', function (e) { var b = e.target.closest('.gc'); if (b) focusCard(+b.dataset.id, true); });
  $('idx').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    openInRoom(+b.dataset.id);
  });
  $('to-top').addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' }); });  /* title: «Ctrl + A» selects the words once on arrival; a click or Enter selects or clears them again */
  var h1 = $('title');
  $('selbadge').textContent = P.length + ' selected';
  $('intro-count').textContent = P.length + ' selected';
  function selectTitle(v) { h1.classList.toggle('selected', v); if (v) countUp($('selbadge'), P.length, ' selected', 350); }
  setTimeout(function () { selectTitle(true); }, reduce.matches ? 0 : 500);
  h1.addEventListener('click', function () { selectTitle(!h1.classList.contains('selected')); });
  h1.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectTitle(!h1.classList.contains('selected')); } });

  /* ═════════════ v2: Ctrl + A selection motion, Cyber Week rhythm, React Bits ideas (own vanilla builds) ═════════════ */
  var heroEl = document.querySelector('.hero');
  /* entrance: fade and 8px rise, 80ms apart (CSS), once per arrival or camp switch; the lead words then focus in */
  function enterHero() {
    if (!reduce.matches) { heroEl.classList.remove('enter'); void heroEl.offsetWidth; heroEl.classList.add('enter'); }
    blurLead();
  }
  /* CountUp: the «N selected» badge counts up as the bar closes on the title */
  function countUp(el, n, suffix, delay) {
    cancelAnimationFrame(el._cu);
    if (reduce.matches) { el.textContent = n + suffix; return; }
    var t0 = 0; el.textContent = '0' + suffix;
    function step(t) {
      if (!t0) t0 = t + (delay || 0);
      var k = clamp((t - t0) / 700, 0, 1);
      el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))) + suffix;
      if (k < 1) el._cu = requestAnimationFrame(step);
    }
    el._cu = requestAnimationFrame(step);
  }
  /* Keycap: the arrow keys press down for real when you use the keyboard */
  function keyDown(b) { b.classList.add('is-down'); setTimeout(function () { b.classList.remove('is-down'); }, 160); }

  /* PillNav idea in the Ctrl + A bar: one selection slides to the chosen camp */
  var tabSel = document.createElement('span');
  tabSel.className = 'tab-sel'; tabSel.setAttribute('aria-hidden', 'true'); tabsEl.appendChild(tabSel);
  function placeTabSel() {
    var a = tabs[R.camp + 1];
    if (!a || !a.offsetWidth) return;
    tabSel.style.width = a.offsetWidth + 'px'; tabSel.style.height = a.offsetHeight + 'px';
    tabSel.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
    if (!tabSel.classList.contains('ready')) requestAnimationFrame(function () { tabSel.classList.add('ready'); });
  }
  var plT = 0;
  window.addEventListener('resize', function () { clearTimeout(plT); plT = setTimeout(function () { placeTabSel(); ambient(); }, 100); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeTabSel(); });

  /* BlurHighlight: the lead's words focus in one by one (45ms apart), then the camp names are selected.
     Arabic is split on spaces only, so letters stay joined; Latin runs stay inside one LTR piece. */
  var leadEl = $('lead');
  (function () {
    var h = '<span class="bw">مشاريع</span> ';
    C.forEach(function (c, i) { h += (i ? '<span class="bw bw-w">و</span>' : '') + '<span class="bw bm"><bdi>' + E(c.name) + '</bdi></span> '; });
    h += ['اختر', 'المعسكر', 'ثم', 'قلّب', 'البطاقات'].map(function (w) { return '<span class="bw">' + w + '</span>'; }).join(' ') + '.';
    leadEl.innerHTML = h; leadEl.classList.add('bl');
  })();
  var blT = 0;
  function blurLead() {
    var ws = $$('.bw', leadEl);
    clearTimeout(blT); leadEl.classList.remove('is-in', 'is-marked'); void leadEl.offsetWidth;
    ws.forEach(function (w, i) { w.style.transitionDelay = (reduce.matches ? 0 : i * 45) + 'ms'; });
    leadEl.classList.add('is-in');
    blT = setTimeout(function () { leadEl.classList.add('is-marked'); }, reduce.matches ? 0 : ws.length * 45 + 450);
  }

  /* Ambient (≥1000px): the Ctrl + A hall gets a quiet glyph wall with a few selected words (TypographicWall);
     the cyber hall gets a hex wall (HexColumn). One canvas; only the changed cells repaint. */
  var ambEl = $('amb'), ambT = 0, ambKey = '';
  function ambient() {
    var tw = roomEl.classList.contains('t-tw'), W = heroEl.clientWidth, H = heroEl.clientHeight, key = (tw ? 't' : 'c') + W + 'x' + H;
    if (key === ambKey) return;
    ambKey = key; clearInterval(ambT);
    var ctx = ambEl.getContext && ambEl.getContext('2d');
    if (!ctx || W < 1000 || !H) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), CW = 14, CH = 24, cols = Math.floor(W / CW), rows = Math.floor(H / CH), r, c, i;
    ambEl.width = W * dpr; ambEl.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var G = tw ? '0123456789ABCDEF' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#+=/<>{}[]_*';
    var WORDS = tw ? ['DEAD', 'BEEF', 'C0DE', 'FACE', 'CAFE', 'F00D'] : ['WEB', 'AI', 'DATA', 'UI', 'CAMP', 'UQU', 'CTRL+A', 'BUILD'];
    var ink = tw ? 'rgba(185,176,224,.9)' : 'rgba(232,240,241,.9)', bar = tw ? 'rgba(87,227,216,.95)' : 'rgba(42,99,109,.95)', onBar = tw ? '#07050F' : '#fff';
    var seed = tw ? 11 : 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var grid = [], hit = {}, k, w, row, col;
    for (r = 0; r < rows; r++) { grid.push([]); for (c = 0; c < cols; c++) grid[r].push(G[Math.floor(rnd() * G.length)]); }
    for (k = 0; k < Math.max(5, Math.round(rows * cols / 380)); k++) {
      w = WORDS[Math.floor(rnd() * WORDS.length)]; row = Math.floor(rnd() * rows); col = Math.floor(rnd() * Math.max(1, cols - w.length));
      for (i = 0; i < w.length; i++) { grid[row][col + i] = w[i]; hit[row + ':' + (col + i)] = 1; }
    }
    ctx.font = '500 15px "IBM Plex Mono",ui-monospace,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    function cell(rr, cc) {
      var x = cc * CW, y = rr * CH, h = hit[rr + ':' + cc];
      ctx.clearRect(x, y, CW, CH);
      if (h) { ctx.fillStyle = bar; ctx.fillRect(x, y + 2, CW, CH - 4); }
      ctx.fillStyle = h ? onBar : ink; ctx.globalAlpha = h ? 1 : .55;
      ctx.fillText(grid[rr][cc], x + CW / 2, y + CH / 2 + 1); ctx.globalAlpha = 1;
    }
    ctx.clearRect(0, 0, W, H);
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) cell(r, c);
    if (reduce.matches) return;
    var n = Math.max(6, Math.round(rows * cols * .008));
    ambT = setInterval(function () {
      if (document.hidden || view !== 'room') return;
      for (var j = 0; j < n; j++) {
        var rr = Math.floor(Math.random() * rows), cc = Math.floor(Math.random() * cols);
        if (hit[rr + ':' + cc]) continue;
        grid[rr][cc] = G[Math.floor(Math.random() * G.length)]; cell(rr, cc);
      }
    }, 130);
  }

  /* ═════════════ v6: ASCII load (inspora «upload progress» as text), agent build log, ghost search, crosshair ═════════════ */
  var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], RAMP = '@%#*+=-:. ';
  function fileOf(p) { return 'proj-' + two(p.id) + '.key'; }
  function asciiBar(k) { var n = 20, f = Math.floor(k * n); return new Array(f + 1).join('█') + (f < n ? '▒' + new Array(n - f).join('░') : ''); }
  /* the panel is covered by a field of characters; a diagonal dither front clears it and the real card shows through */
  function asciiLoad(host, o) {
    o = o || {};
    var W = host && host.clientWidth, H = host && host.clientHeight;
    if (reduce.matches || !W || !H || !host.isConnected) { if (o.onProgress) o.onProgress(1); if (o.onDone) o.onDone(); return { set: function () {} }; }
    var manual = !!o.manual;
    var cv = document.createElement('canvas'); cv.className = 'asc'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
    var CW = 8, CH = 13, cols = Math.ceil(W / CW), rows = Math.ceil(H / CH), dpr = Math.min(window.devicePixelRatio || 1, 2), ctx = cv.getContext('2d'), r, c, i;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '500 11px "IBM Plex Mono",ui-monospace,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var th = new Float32Array(cols * rows), chs = [], dim = o.tw ? 'rgba(138,107,255,.5)' : 'rgba(63,183,199,.45)', hot = o.tw ? '#D8CCFF' : '#CFEFF3', dur = o.dur || 1500, t0 = 0;
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
      i = r * cols + c; th[i] = .6 * (((cols - 1 - c) / cols + r / rows) / 2) + .4 * (BAY[(r & 3) * 4 + (c & 3)] / 16);
      chs[i] = Math.random() < .5 ? '01'[Math.floor(Math.random() * 2)] : '.:+=#'[Math.floor(Math.random() * 5)];
    }
    function draw(k, e) {
      var p = e * 1.22, v, a;
      ctx.clearRect(0, 0, W, H);
      for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
        i = r * cols + c; v = (p - th[i]) / .16;
        if (v >= 1) continue;
        a = v < 0 ? .96 : (1 - v) * .96;
        ctx.fillStyle = 'rgba(5,4,11,' + a.toFixed(2) + ')'; ctx.fillRect(c * CW, r * CH, CW, CH);
        if (v < 0) { ctx.fillStyle = dim; ctx.fillText(chs[i], c * CW + CW / 2, r * CH + CH / 2); }
        else { ctx.fillStyle = hot; ctx.fillText(RAMP[Math.floor(v * (RAMP.length - 1))], c * CW + CW / 2, r * CH + CH / 2); }
      }
    }
    function step(t) {
      if (!t0) t0 = t + (o.delay || 0);
      var k = clamp((t - t0) / dur, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      draw(k, e);
      if (o.onProgress) o.onProgress(k);
      if (k < 1) requestAnimationFrame(step); else { cv.remove(); if (o.onDone) o.onDone(); }
    }
    if (manual) {
      draw(0, 0);
      return { set: function (k) { if (!cv.isConnected) return; draw(k, k); if (k >= 1) { cv.remove(); if (o.onDone) o.onDone(); } } };
    }
    requestAnimationFrame(step);
  }

  /* agent build log: a Cyber Week terminal that adds the gallery's components one by one (Ctrl + A AgentBuild idea) */
  var termB = $('term-b'), termN = $('term-n'), seriesEl = $('series'), doneN = 0;
  $('term-hex').innerHTML = hexWall(5);
  function termLog(h) {
    var p = document.createElement('p'); p.innerHTML = h; termB.appendChild(p);
    while (termB.children.length > 5) termB.removeChild(termB.firstChild);
  }
  function termReset() {
    doneN = 0; termB.innerHTML = '';
    termLog('<span class="tp">$</span> ctrl-a add gallery --camp ' + (R.camp < 0 ? 'all' : C[R.camp].id) + (R.q ? ' --find "' + E(R.q) + '"' : ''));
    termLog('<span class="tm">resolving ' + R.list.length + ' components…</span>');
    seriesEl.innerHTML = R.list.map(function () { return '<i></i>'; }).join('');
    termN.textContent = '0/' + R.list.length;
  }
  function loadCard(b, delay) {
    var p = P[+b.dataset.id - 1], pc = b.querySelector('.gc-pc'), bar = b.querySelector('.gc-bar'), st = b.querySelector('.gc-st'), host = b.querySelector('.tilt'), k = +b.dataset.k;
    function done() {
      pc.textContent = '100%'; bar.textContent = asciiBar(1); st.textContent = 'READY ✓'; b.classList.add('ready'); doneN++;
      termLog('<span class="tg">✓</span> ' + fileOf(p) + ' <span class="tm">—</span> <bdi>' + E(p.name) + '</bdi>');
      termN.textContent = doneN + '/' + R.list.length;
      if (seriesEl.children[k]) seriesEl.children[k].className = 'on';
    }
    setTimeout(function () {
      if (!b.isConnected) return;
      st.textContent = 'LOADING'; termLog('<span class="ta">+</span> ' + fileOf(p) + ' <span class="tm">…</span>');
      asciiLoad(host, { tw: p.camp.theme === 'tw', dur: 2800, onProgress: function (v) { pc.textContent = Math.round(v * 100) + '%'; bar.textContent = asciiBar(v); }, onDone: done });
    }, delay || 0);
  }

  /* GhostType: the search box suggests project names in dim ghost text; Tab takes the suggestion */
  var qEl = $('q'), ghEl = $('ghost'), names = P.map(function (p) { return p.name; }), gi = 0, gt = 0, gtimer = 0;
  function ghostSet(typed, rest) { ghEl.innerHTML = '<span class="g-t">' + E(typed) + '</span><span class="g-s">' + E(rest) + '</span>'; }
  function ghostSuggest() {
    var v = qEl.value;
    if (!v) return '';
    var m = names.filter(function (n) { return n.toLowerCase().indexOf(v.toLowerCase()) === 0; })[0];
    return m || '';
  }
  function ghostIdle() {
    clearTimeout(gtimer);
    if (qEl.value || document.activeElement === qEl || reduce.matches) { if (reduce.matches && !qEl.value) ghostSet('', 'ابحث: ' + names[0]); return; }
    var n = names[gi % names.length], k = 0, dir = 1;
    (function tick() {
      if (qEl.value || document.activeElement === qEl) return;
      k += dir; ghostSet('', 'ابحث: ' + n.slice(0, k));
      if (dir === 1 && k >= n.length) { dir = -1; gtimer = setTimeout(tick, 1400); }
      else if (dir === -1 && k <= 0) { gi++; gtimer = setTimeout(ghostIdle, 400); }
      else gtimer = setTimeout(tick, dir === 1 ? 90 : 40);
    })();
  }
  var qT = 0;
  qEl.addEventListener('input', function () {
    var s = ghostSuggest(); ghostSet(qEl.value, s && qEl.scrollWidth <= qEl.clientWidth ? s.slice(qEl.value.length) : '');
    clearTimeout(qT); qT = setTimeout(function () { R.q = qEl.value.trim().toLowerCase(); rebuild(); }, 220);
  });
  qEl.addEventListener('keydown', function (e) {
    if (e.key === 'Tab') { var s = ghostSuggest(); if (s && s !== qEl.value) { e.preventDefault(); qEl.value = s; qEl.dispatchEvent(new Event('input')); } }
  });
  qEl.addEventListener('focus', function () { clearTimeout(gtimer); if (!qEl.value) ghostSet('', ''); });
  qEl.addEventListener('blur', ghostIdle);
  ghostIdle();

  /* hero: RingDial turns behind the keycaps */
  var hkEl = document.querySelector('.stats-col .hk');
  if (hkEl) hkEl.insertAdjacentHTML('afterbegin', '<span class="hk-ring">' + ringDial() + '</span>');


  /* ═════════════ boot: a terminal loads the exhibition before the site appears ═════════════ */
  (function boot() {
    var el = $('boot'); if (!el) return;
    var bb = $('boot-b'), bbar = $('boot-bar'), bpc = $('boot-pc'), bst = $('boot-st'), done = false, t0 = 0, shown = 0, loaded = document.readyState === 'complete', fontsOk = !(document.fonts && document.fonts.ready);
    try { sessionStorage.setItem('expo.boot', '1'); } catch (e) { /* private mode */ }
    if (reduce.matches) { el.remove(); body.classList.remove('booting'); return; }
    var icons = {}; C.forEach(function (c) { c.subs.forEach(function (s) { icons[s.icon] = 1; }); });
    var L = [
      ['p', '$ ctrl-a boot --exhibition'],
      ['a', '+ identity/selection-bar'],
      ['a', '+ keycaps × ' + Math.max(7, Object.keys(icons).length)],
      ['a', '+ camps/' + C.map(function (c) { return c.id; }).join(' · ')],
      ['a', '+ projects × ' + P.length],
      ['a', '+ corridor/' + (WONLY ? 'winners' : 'all') + ' × ' + PC.length],
      ['a', '+ room/bento-grid'],
      ['g', '✓ all components mounted']
    ];
    if (!loaded) window.addEventListener('load', function () { loaded = true; });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fontsOk = true; });
    $('boot-hex').innerHTML = hexWall(3); $('boot-hex2').innerHTML = hexWall(8);
    var BN = 40;
    function bar(k) { var f = Math.floor(k * BN); return '[' + new Array(f + 1).join('█') + (f < BN ? '▒' + new Array(BN - f).join('░') : '') + ']'; }
    function line(k) {
      var p = document.createElement('p'); p.className = 'b-' + L[k][0]; p.textContent = L[k][1]; bb.appendChild(p);
      if (L[k][0] === 'a') { var ok = document.createElement('i'); ok.textContent = ' ✓'; p.appendChild(ok); }
    }
    function finish() {
      if (done) return; done = true;
      bbar.textContent = bar(1); bpc.textContent = '100%'; bst.textContent = 'ACCESS GRANTED';
      while (shown < L.length) line(shown++);
      el.classList.add('ok');
      setTimeout(function () {
        el.classList.add('out');
        setTimeout(function () { el.remove(); body.classList.remove('booting'); enterHero(); }, 760);
      }, 420);
    }
    function tick(t) {
      if (done) return;
      if (!t0) t0 = t;
      var k = clamp((t - t0) / 3000, 0, 1), e = 1 - Math.pow(1 - k, 2);
      var v = k >= 1 && !(loaded && fontsOk) ? .97 : e;
      bbar.textContent = bar(v); bpc.textContent = Math.round(v * 100) + '%';
      while (shown < L.length && v >= shown / L.length * .98) line(shown++);
      bst.textContent = v < 1 ? 'LOADING ' + (L[Math.max(0, shown - 1)][1].replace(/^[+$✓] ?/, '').split(' ')[0]).toUpperCase() : 'READY';
      if (k >= 1 && loaded && fontsOk) { finish(); return; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    $('boot-skip').addEventListener('click', finish);
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.key === 'Enter') finish(); });
    $('boot-skip').focus({ preventScroll: true });
    setTimeout(finish, 9000);
  })();

  /* ═════════════ views and routes ═════════════ */
  function setView(v) {
    if (v !== 'corridor') stopAuto();
    if (v === view) return;
    view = v; body.dataset.view = v;
    $('v-corridor').hidden = v !== 'corridor';
    $('v-room').hidden = v !== 'room';
    $('to-corridor').setAttribute('aria-current', v === 'corridor' ? 'page' : 'false');
    $('to-room').setAttribute('aria-current', v === 'room' ? 'page' : 'false');
    if (v === 'corridor') { sizeTrack(); buildShell(); window.scrollTo(0, Math.round(camT * PXU)); readScroll(); cam = camT; paint(); }
    else window.scrollTo(0, 0);
    fxGo();
  }
  function route() {
    var h = decodeURIComponent((location.hash || '').slice(1)), m;
    if (h === 'projector' && wide.matches) { setView('corridor'); startAuto(); return; }
    stopAuto();
    if (h === 'corridor' && wide.matches) { setView('corridor'); return; }
    if ((m = /^p(\d+)$/.exec(h)) && openInRoom(+m[1])) { setView('room'); return; }
    if ((m = /^room(?:-([\w-]+))?$/.exec(h))) {
      var ci = -1; C.forEach(function (c, i) { if (c.id === m[1]) ci = i; });
      setCamp(ci, false); setView('room'); return;
    }
    setView(wide.matches ? 'corridor' : 'room');
  }
  setCamp(-1, false);
  enterHero();
  window.addEventListener('hashchange', route);
  listen(wide, route);
  route();
})();
