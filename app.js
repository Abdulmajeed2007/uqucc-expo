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
  $('lead').textContent = 'مشاريع ' + C.map(function (c) { return c.name; }).join(' و') + '. اختر المعسكر ثم قلّب البطاقات.';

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
  var RING = 300, FOG0 = 2400, FOG1 = 4000;
  var LOOK = 650, CARD = 8500, GATE = 3800, INTRO = 4500, END = 9000;
  var hall = $('hall'), track = $('track'), zones = [], total = 0;

  (function plan() {
    var d = LOBBY;
    C.forEach(function (c) {
      var ps = P.filter(function (p) { return p.camp === c; });
      if (!ps.length) return;
      var z = { camp: c, start: d, len: IN + Math.ceil(ps.length / 2) * STEP + OUT, projects: ps };
      ps.forEach(function (p, k) { p.d = d + IN + Math.floor(k / 2) * STEP + (k % 2 ? 260 : 0); p.left = k % 2 === 0; p.zone = zones.length; });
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
      h += '<i class="rs h ' + t + '"' + reg('fog', z, z) + ' style="' + tf(0, -320, z) + '"></i>' +
        '<i class="rs h ' + t + '"' + reg('fog', z, z) + ' style="' + tf(0, 320, z) + '"></i>' +
        '<i class="rs v ' + t + '"' + reg('fog', z, z) + ' style="' + tf(-500, 0, z) + '"></i>' +
        '<i class="rs v ' + t + '"' + reg('fog', z, z) + ' style="' + tf(500, 0, z) + '"></i>';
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
      var meta = nProjects(z.projects.length) + (c.subs.length ? ' · ' + nSubs(c.subs.length) : '');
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
        h += '<div class="banner ' + t + '"' + reg('banner', z.start, z.start) + ' data-zone="' + zi + '" style="' + tf(0, -178, z.start - 2) + '">' + ringDial() +
          '<div class="btxt"><span class="status"><i aria-hidden="true"></i>ENTERING · CAMP 0' + (zi + 1) + '</span><b><bdi data-dec="' + E(c.name) + '">' + E(c.name) + '</bdi></b><span>' + E(meta) + '</span>' +
          '<span class="tags">' + c.subs.map(function (s) { return '<i>' + X.icon(s.icon) + '<bdi>' + E(s.name) + '</bdi></i>'; }).join('') + '</span></div></div>';
        /* hex walls on both sides, just past the gate */
        [-1, 1].forEach(function (sd) {
          h += '<div class="hexwall"' + reg('fog', z.start + 300, z.start + 300) + ' style="' + tf(sd * 470, -20, z.start + 300, ' rotateY(' + (sd < 0 ? 72 : -72) + 'deg)') + '">' + hexWall(zi * 7 + (sd + 2)) + '</div>';
        });
      } else {
        h += '<div class="banner ' + t + '"' + reg('banner', z.start, z.start) + ' style="' + tf(0, -178, z.start - 2) + '">' + SEL +
          '<span class="eyebrow-m">CAMP 0' + (zi + 1) + '</span><b><bdi>' + E(c.name) + '</bdi></b><span>' + E(meta) + '</span>' + keys +
          '<span class="badge-sel bsel">' + z.projects.length + ' selected</span></div>';
      }
    });
    h += '<div class="endwall"' + reg('end', total, total) + ' style="' + tf(0, 0, total) + '">' + lockupHTML(true) + '<p>' + SEL + 'شكرًا لزيارتكم</p></div>';
    P.forEach(function (p, i) {
      h += '<figure class="art ' + (p.left ? 'l' : 'r') + ' z-' + p.camp.theme + '"' + reg('fog', p.d - 160, p.d + 160) + ' style="' + tf(p.left ? -443 : 443, -34, p.d, ' rotateY(' + (p.left ? 72 : -72) + 'deg)') + '">' +
        '<button class="frame" type="button" data-i="' + i + '" aria-label="' + E(p.name + '، ' + p.team + '، ' + X.label(p)) + '. افتح البطاقة">' + SEL + X.poster(p) + '</button>' +
        '<figcaption class="plaque"><span class="num">' + two(p.id) + '</span><b>' + E(p.name) + '</b><small>' + E(p.team) + '</small></figcaption></figure>';
    });
    hall.innerHTML = h;
    $$('[data-o]', hall).forEach(function (el) { objs[+el.dataset.o].el = el; });
    $('zones').innerHTML = '<ul>' + zones.map(function (z, i) {
      return '<li><button class="zbtn t-' + z.camp.theme + '" type="button" data-z="' + i + '" aria-current="false"><span class="dot" aria-hidden="true"></span><bdi>' + E(z.camp.short) + '</bdi><span class="num">' + z.projects.length + '</span></button></li>';
    }).join('') + '</ul>';
  })();

  var arts = $$('.art', hall), zbtns = $$('.zbtn', $('zones'));

  /* shell: the tunnel's walls, floor and ceiling as one flat picture of converging lines per hall, drawn once.
     Looking straight down a uniform tunnel, it looks the same from every point. Beyond each portal ahead,
     a clipped copy in the next hall's colours shows everything farther than that portal. */
  var SHELL = {
    lobby: { bg: '#0A1A1E', line: '#E8F0F1', op: .16, edge: .34, run: '#E8F0F1', runOp: .28, glow: '#E8F0F1', glowOp: .3 },
    cc: { bg: '#0C272C', line: '#358B9A', op: .5, edge: .95, run: '#E8F0F1', runOp: .45, glow: '#BFE3E8', glowOp: .42 },
    tw: { bg: '#07050F', line: '#6A5BC0', op: .6, edge: 1, run: '#57E3D8', runOp: .8, glow: '#4F29B7', glowOp: .55 }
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
    for (x = -400; x <= 400; x += 100) { out += ln(x, fy, c.line, 1.5, c.op) + ln(x, cy, c.line, 1.5, c.op); }
    for (y = -240; y <= 240; y += 80) { out += ln(-500, SH * .04 + y, c.line, 1.5, c.op) + ln(500, SH * .04 + y, c.line, 1.5, c.op); }
    out += ln(-500, fy, c.line, 3, c.edge) + ln(500, fy, c.line, 3, c.edge) + ln(-500, cy, c.line, 3, c.edge) + ln(500, cy, c.line, 3, c.edge);
    out += ln(0, fy, c.run, 2.5, c.runOp);
    var R = Math.min(SW, SH) * .5;
    return '<svg viewBox="' + (-pad) + ' ' + (-pad) + ' ' + (SW + 2 * pad) + ' ' + (SH + 2 * pad) + '" width="' + (SW + 2 * pad) + '" height="' + (SH + 2 * pad) + '" aria-hidden="true" focusable="false">' +
      '<defs><radialGradient id="' + id + '" cx="' + vx + '" cy="' + vy + '" r="' + R.toFixed(0) + '" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0" stop-color="' + c.glow + '" stop-opacity="' + c.glowOp + '"/><stop offset=".35" stop-color="' + c.glow + '" stop-opacity="' + (c.glowOp * .3).toFixed(2) + '"/>' +
      '<stop offset="1" stop-color="' + c.glow + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect ' + box + ' fill="' + c.bg + '"/>' + out + '<rect ' + box + ' fill="url(#' + id + ')"/></svg>';
  }
  function buildShell() {
    var st = $('stage');
    SW = st.clientWidth; SH = st.clientHeight; OY = SH * .46;
    if (!SW || !SH) return;
    KS = clamp(Math.min(SW / 1440, SH / 900), 1, 2.2);
    sceneEl.style.transform = KS > 1.01 ? 'scale(' + KS.toFixed(3) + ')' : '';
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
    $('cap-where').textContent = X.label(p);
    card.classList.toggle('tw', p.camp.theme === 'tw');
    card.setAttribute('aria-label', 'افتح بطاقة ' + p.name + '، ' + p.team);
  }
  function setActive(i) {
    var first = active < 0, card = $('cap-card');
    if (active > -1) arts[active].classList.remove('on');
    active = i; arts[i].classList.add('on');
    if (first) { fillCap(P[i]); return; }
    card.classList.add('swap'); clearTimeout(capT);
    capT = setTimeout(function () { fillCap(P[active]); card.classList.remove('swap'); }, 140);
  }
  function endShow(v) {
    endOn = v;
    var el = $('end');
    el.classList.toggle('on', v); el.setAttribute('aria-hidden', v ? 'false' : 'true');
    flag('atend', v);
  }
  function paint() {
    hall.style.transform = 'translateZ(' + cam.toFixed(1) + 'px)';
    var eye = cam - EYE, i, o, v, op, Z, best = 0, bd = 1e9, zi = 0, g = false;
    shellPaint(eye);
    for (i = 0; i < objs.length; i++) {
      o = objs[i]; Z = o.mid - eye; v = o.b > eye + 30; op = 1;
      if (o.kind === 'fog') op = Z <= FOG0 ? 1 : Z >= FOG1 ? 0 : 1 - (Z - FOG0) / (FOG1 - FOG0);
      else if (o.kind === 'banner') op = clamp((Z - 700) / 250, 0, 1);
      else if (o.kind === 'portal') v = v && Z > 120;
      if (op <= .005) v = false;
      if (v !== o.v) { o.v = v; o.el.style.visibility = v ? '' : 'hidden'; }
      if (v && Math.abs(op - o.o) > .01) { o.o = op; o.el.style.opacity = op >= .995 ? '' : op.toFixed(3); }
      if (o.kind === 'banner') {
        var lit = v && op > .6;
        if (lit !== !!o.lit) { o.lit = lit; o.el.classList.toggle('lit', lit); if (o.dec === undefined) o.dec = o.el.querySelector('[data-dec]'); if (o.dec) decrypt(o.dec, lit); }
      }
    }
    for (i = 0; i < P.length; i++) { v = Math.abs(P[i].d - cam - FOCUS); if (v < bd) { bd = v; best = i; } }
    if (best !== active) setActive(best);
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
    if (auto) { visit(stationOf(function (s) { return s.i === i; })); return; }
    walkTo(P[i].d - FOCUS);
  }
  function goZone(zi) {
    if (auto) { visit(stationOf(function (s) { return s.t === 'gate' && s.zone === zi; })); return; }
    walkTo(zones[zi].start - 50);
  }
  $('zones').addEventListener('click', function (e) { var b = e.target.closest('.zbtn'); if (b) goZone(+b.dataset.z); });
  hall.addEventListener('focusin', function (e) { var f = e.target.closest('.frame'); if (f && f.matches(':focus-visible') && !auto) goProject(+f.dataset.i); });
  $('again').addEventListener('click', function (e) { e.preventDefault(); walkTo(0); });

  /* ═════════════ effects ═════════════
     Light pulses run along the tunnel's rails (the same lines the shell draws), dust drifts toward you,
     and the vanishing point sways a little with the mouse (or slowly by itself in the projector).
     They sit behind the posters, skip the next hall seen through a portal, speed up with the scroll,
     and stop with «reduce motion». If the machine is slow they thin themselves out. */
  var RAILS = (function () {
    var r = [], x, y;
    for (x = -400; x <= 400; x += 100) { r.push([x, 320, 0], [x, -320, 0]); }
    for (y = -240; y <= 240; y += 80) { r.push([-500, y, 0], [500, y, 0]); }
    r.push([-500, 320, 1], [500, 320, 1], [-500, -320, 1], [500, -320, 1]); /* the four bright corners */
    return r;
  })();
  var FXC = { lobby: { p: [[232, 240, 241]], d: [232, 240, 241] }, cc: { p: [[191, 227, 232]], d: [191, 227, 232] },
    tw: { p: [[87, 227, 216], [163, 128, 255]], d: [185, 176, 224] } };
  var U0 = .16, U1 = 2.1, DZ0 = 200, DZ1 = 3600;
  function fxCount() { return Math.round((SW >= 1700 ? 34 : 26) * fx.q); }
  function fxSeed() {
    var n = fxCount(), m = Math.round(70 * fx.q), i;
    fx.pulses = []; fx.dust = [];
    for (i = 0; i < n; i++) fx.pulses.push({ r: RAILS[Math.floor(Math.random() * RAILS.length)], u: U0 + Math.random() * (U1 - U0), c: Math.random(), a: .8 + Math.random() * .2 });
    for (i = 0; i < m; i++) fx.dust.push({ x: (Math.random() - .5) * 940, y: (Math.random() - .5) * 600, z: DZ0 + Math.random() * (DZ1 - DZ0), s: .6 + Math.random() * 1.4 });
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
      q = th.p[th.p.length > 1 ? (p.c < .35 ? 1 : 0) : 0];
      g = ctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, rgba(q, 0)); g.addColorStop(1, rgba(q, Math.min(1, al)));
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy);
      ctx.strokeStyle = g; ctx.globalAlpha = .28; ctx.lineWidth = Math.min(14, 4 + p.u * 6) * d; ctx.stroke(); /* soft glow */
      ctx.globalAlpha = 1; ctx.lineWidth = Math.min(5, 1.8 + p.u * 2) * d; ctx.stroke();
    }
    /* scan: the tunnel's cross-section, lit, sweeping from the far end toward you */
    fx.scan = (fx.scan || 0) + (.16 + boost * .5) * dt;
    var sk = fx.scan % 1, sz = DZ1 - sk * (DZ1 - DZ0 - 300), q0 = th.p[0];
    al = Math.min(1, sk / .15) * Math.min(1, (1 - sk) / .25) * .55;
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
    fx.raf = requestAnimationFrame(fxFrame);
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
      '<div class="pcard-poster">' + X.poster(p) + '</div>' +
      '<div class="pcard-info">' +
      '<p class="pcard-top"><span class="tag-pill"><bdi>' + E(p.camp.short) + '</bdi></span><span class="pnum num">' + two(p.id) + ' / ' + two(P.length) + '</span></p>' +
      '<h2 class="pcard-name"' + (inDialog ? ' id="pc-name"' : '') + '>' + E(p.name) + '</h2>' +
      (p.desc ? '<p class="pcard-desc">' + E(p.desc) + '</p>' : '') +
      '<dl><dt>الفريق</dt><dd>' + E(p.team) + '</dd><dt>المعسكر</dt><dd><bdi>' + E(p.subLabel || p.camp.name) + '</bdi></dd></dl>' +
      '<div class="pqr"><div class="pqr-code' + (q ? '' : ' qr-gap') + '">' + (q || 'يظهر الرمز بعد إضافة الرابط') + '</div>' +
      '<p>امسح الرمز لتفتح المشروع في جوالك</p></div>' +
      (extra || '') + '</div></article>';
  }
  function posterRect(i) { var el = arts[i] && arts[i].querySelector('.poster'); return el ? el.getBoundingClientRect() : null; }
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
  function dlgFill(i) {
    cursor = (i + P.length) % P.length;
    var p = P[cursor];
    var nav = '<div class="pnav">' + (p.link ? '<a class="btn" href="' + E(p.link) + '" target="_blank" rel="noopener">افتح المشروع</a>' : '') +
      '<button class="btn' + (p.link ? ' ghost' : '') + '" type="button" data-nav="1">المشروع التالي</button><button class="btn ghost" type="button" data-nav="-1">المشروع السابق</button></div>';
    dbody.innerHTML = cardHTML(p, nav, true);
  }
  function dlgOpen(i) {
    if (auto) return;
    lastFocus = document.activeElement;
    var from = posterRect(i);
    dlgFill(i);
    if (!dlg.open) dlg.showModal();
    flip(dbody.querySelector('.pcard'), from);
  }
  hall.addEventListener('click', function (e) { var b = e.target.closest('.frame'); if (b) dlgOpen(+b.dataset.i); });
  $('cap-card').addEventListener('click', function () { if (active > -1) dlgOpen(active); });
  dbody.addEventListener('click', function (e) {
    if (e.target.closest('[data-x]')) { dlg.close(); return; }
    var n = e.target.closest('[data-nav]'); if (n) dlgFill(cursor + +n.dataset.nav);
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); });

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
    if (k === 'ArrowLeft') { e.preventDefault(); goProject(Math.min(active + 1, P.length - 1)); }
    else if (k === 'ArrowRight') { e.preventDefault(); goProject(Math.max(active - 1, 0)); }
  });

  /* ═════════════ room ═════════════ */
  var R = { camp: 0, sub: -1, list: [], order: [], cards: [], busy: false, moved: false, qr: false };
  var roomEl = $('v-room'), tabsEl = $('tabs'), subsEl = $('subs'), cardsEl = $('cards'), dotsEl = $('dots'), infoEl = $('info');

  function inCamp(c) { return P.filter(function (p) { return p.camp === c; }); }
  tabsEl.innerHTML = C.map(function (c, i) {
    return '<button class="tab" role="tab" type="button" id="tab-' + E(c.id) + '" data-c="' + i + '" data-theme="' + c.theme + '" aria-controls="rstage" aria-selected="false" tabindex="-1"><span class="dot" aria-hidden="true"></span><bdi>' + E(c.short) + '</bdi><span class="num">' + inCamp(c).length + '</span></button>';
  }).join('');
  var tabs = $$('.tab', tabsEl);

  $('idx').innerHTML = C.map(function (c) {
    var ps = inCamp(c);
    if (!ps.length) return '';
    return '<div class="grp t-' + c.theme + '"><h3><span class="dot" aria-hidden="true"></span><bdi>' + E(c.name) + '</bdi><span class="num">' + ps.length + '</span></h3><ol>' + ps.map(function (p) {
      return '<li><button type="button" data-id="' + p.id + '"><span class="num">' + two(p.id) + '</span><b>' + E(p.name) + '</b><span class="m">' + E(p.team) + '</span><span class="c"><bdi>' + E(p.subLabel) + '</bdi></span></button></li>';
    }).join('') + '</ol></div>';
  }).join('');
  var rows = $$('button', $('idx'));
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

  function renderTabs() {
    var c = C[R.camp];
    tabs.forEach(function (t, i) { var on = i === R.camp; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
    roomEl.classList.toggle('t-tw', c.theme === 'tw'); roomEl.classList.toggle('t-cc', c.theme !== 'tw');
    if (!c.subs.length) { subsEl.hidden = true; subsEl.innerHTML = ''; return; }
    subsEl.hidden = false;
    subsEl.innerHTML = '<button class="sub" type="button" data-s="-1" aria-pressed="' + (R.sub < 0) + '">كل المعسكرات</button>' +
      c.subs.map(function (s, i) { return '<button class="sub" type="button" data-s="' + i + '" aria-pressed="' + (R.sub === i) + '">' + X.icon(s.icon) + '<bdi>' + E(s.name) + '</bdi></button>'; }).join('');
  }
  function layoutDeck() {
    R.order.forEach(function (ci, k) {
      var c = R.cards[ci];
      c.style.setProperty('--k', k); c.dataset.top = k === 0 ? '1' : '0';
      c.tabIndex = k === 0 ? 0 : -1; c.setAttribute('aria-hidden', k === 0 ? 'false' : 'true');
    });
    var top = R.list[R.order[0]];
    $$('button', dotsEl).forEach(function (d, i) { d.setAttribute('aria-current', i === R.order[0] ? 'true' : 'false'); });
    rows.forEach(function (r) { r.setAttribute('aria-current', top && +r.dataset.id === top.id ? 'true' : 'false'); });
  }
  function fillQR() {
    var p = R.list[R.order[0]], btn = $('qr-btn');
    btn.setAttribute('aria-expanded', R.qr ? 'true' : 'false');
    $('qrp').hidden = !R.qr || !p;
    if (!R.qr || !p) return;
    var u = X.url(p);
    qrInto($('qrp-code'), u);
    $('qrp-url').textContent = u;
  }
  function fillInfo() {
    var p = R.list[R.order[0]];
    infoEl.hidden = !p; if (!p) return;
    $('i-now').textContent = two(R.order[0] + 1);
    $('i-all').textContent = two(R.list.length);
    $('i-name').textContent = p.name;
    var dsc = $('i-desc'); dsc.textContent = p.desc || ''; dsc.hidden = !p.desc;
    $('i-by').textContent = p.team;
    $('i-camp').textContent = p.subLabel || p.camp.name;
    $('i-in').textContent = p.camp.name;
    var a = $('i-link'); a.hidden = !p.link; if (p.link) { a.href = p.link; a.target = '_blank'; a.rel = 'noopener'; }
    fillQR();
  }
  function show(swap, touched) {
    layoutDeck();
    if (touched && R.list.length && view === 'room') setHash('p' + R.list[R.order[0]].id);
    if (!swap) { fillInfo(); return; }
    infoEl.classList.add('swap');
    setTimeout(function () { fillInfo(); infoEl.classList.remove('swap'); }, 160);
  }
  function rebuild(focusId, touched) {
    var c = C[R.camp];
    R.list = P.filter(function (p) { return p.camp === c && (R.sub < 0 || p.sub === R.sub); });
    R.cards = []; R.busy = false; cardsEl.innerHTML = '';
    var many = R.list.length > 1;
    R.list.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'card'; b.dataset.i = i;
      b.setAttribute('aria-label', p.name + '، ' + p.team + '، ' + X.label(p) + (many ? '. المشروع التالي' : ''));
      b.innerHTML = SEL + '<div class="tilt">' + X.poster(p) + '</div>';
      cardsEl.appendChild(b); R.cards.push(b);
    });
    R.order = R.list.map(function (_, i) { return i; });
    var t = -1;
    R.list.forEach(function (p, i) { if (p.id === focusId) t = i; });
    if (t > 0) R.order = R.order.slice(t).concat(R.order.slice(0, t));
    dotsEl.innerHTML = R.list.map(function (p, i) { return '<button type="button" data-i="' + i + '" aria-label="' + E(p.name) + '"></button>'; }).join('');
    cardsEl.hidden = !R.list.length; $('empty').hidden = !!R.list.length; $('ctl').hidden = !many;
    renderTabs(); show(false, touched);
    if (!reduce.matches) { cardsEl.classList.remove('enter'); void cardsEl.offsetWidth; cardsEl.classList.add('enter'); }
  }
  function next() {
    if (R.busy || R.list.length < 2) return; R.busy = true;
    var top = R.cards[R.order[0]]; top.classList.add('fly');
    setTimeout(function () { R.order.push(R.order.shift()); show(true, true); top.classList.remove('fly'); R.busy = false; }, 380);
  }
  function prev() {
    if (R.busy || R.list.length < 2) return; R.busy = true;
    var c = R.cards[R.order[R.order.length - 1]];
    c.style.transition = 'none'; c.classList.add('fly'); void c.offsetWidth; c.style.transition = '';
    R.order.unshift(R.order.pop()); show(true, true); c.classList.remove('fly');
    setTimeout(function () { R.busy = false; }, 450);
  }
  function jump(i) {
    if (R.busy) return;
    var t = R.order.indexOf(i); if (t <= 0) return;
    R.order = R.order.slice(t).concat(R.order.slice(0, t)); show(true, true);
  }
  function setCamp(ci, touched) { R.camp = ci; R.sub = -1; rebuild(0, touched); }
  function openInRoom(id) {
    var p = P[id - 1]; if (!p) return false;
    R.camp = p.camp.idx; R.sub = -1; rebuild(p.id, false); return true;
  }

  tabsEl.addEventListener('click', function (e) { var t = e.target.closest('.tab'); if (t && +t.dataset.c !== R.camp) setCamp(+t.dataset.c, true); });
  tabsEl.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : e.key === 'Home' ? -99 : e.key === 'End' ? 99 : 0;
    if (!d) return; e.preventDefault();
    var i = Math.abs(d) === 99 ? (d < 0 ? 0 : C.length - 1) : (R.camp + d + C.length) % C.length;
    setCamp(i, true); tabs[i].focus();
  });
  subsEl.addEventListener('click', function (e) { var b = e.target.closest('.sub'); if (!b) return; R.sub = +b.dataset.s; rebuild(0, true); });
  $('qr-btn').addEventListener('click', function () { R.qr = !R.qr; fillQR(); });
  $('next').onclick = next;
  $('prev').onclick = prev;
  cardsEl.addEventListener('click', function (e) { var c = e.target.closest('.card'); if (c && c.dataset.top === '1' && !R.moved) next(); });
  dotsEl.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) jump(+b.dataset.i); });
  $('idx').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    openInRoom(+b.dataset.id); setHash('p' + b.dataset.id);
    $('rstage').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' });
  });
  $('rstage').addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); next(); } else if (e.key === 'ArrowRight') { e.preventDefault(); prev(); }
  });
  var sx = null;
  cardsEl.addEventListener('pointerdown', function (e) { sx = e.clientX; R.moved = false; });
  window.addEventListener('pointerup', function (e) {
    if (sx === null) return; var dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 48) { R.moved = true; if (dx < 0) next(); else prev(); setTimeout(function () { R.moved = false; }, 60); }
  });
  if (window.matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches) {
    cardsEl.addEventListener('pointermove', function (e) {
      var t = R.cards[R.order[0]]; if (!t) return;
      var r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, tl = t.querySelector('.tilt');
      tl.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg'); tl.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
    });
    cardsEl.addEventListener('pointerleave', function () {
      var t = R.cards[R.order[0]]; if (!t) return; var tl = t.querySelector('.tilt');
      tl.style.setProperty('--ry', '0deg'); tl.style.setProperty('--rx', '0deg');
    });
  }
  /* title: «Ctrl + A» selects the words once on arrival; a click or Enter selects or clears them again */
  var h1 = $('title');
  $('selbadge').textContent = P.length + ' selected';
  $('intro-count').textContent = P.length + ' selected';
  function selectTitle(v) { h1.classList.toggle('selected', v); }
  setTimeout(function () { selectTitle(true); }, reduce.matches ? 0 : 500);
  h1.addEventListener('click', function () { selectTitle(!h1.classList.contains('selected')); });
  h1.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectTitle(!h1.classList.contains('selected')); } });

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
  /* on phones the open/QR buttons dock at the bottom of the screen while the cards are in view */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { body.classList.toggle('dock-on', es[es.length - 1].isIntersecting); }, { threshold: .3 }).observe($('rstage'));
  }
  function route() {
    var h = decodeURIComponent((location.hash || '').slice(1)), m;
    if (h === 'projector' && wide.matches) { setView('corridor'); startAuto(); return; }
    stopAuto();
    if (h === 'corridor' && wide.matches) { setView('corridor'); return; }
    if ((m = /^p(\d+)$/.exec(h)) && openInRoom(+m[1])) { setView('room'); return; }
    if ((m = /^room(?:-([\w-]+))?$/.exec(h))) {
      var ci = 0; C.forEach(function (c, i) { if (c.id === m[1]) ci = i; });
      setCamp(ci, false); setView('room'); return;
    }
    setView(wide.matches ? 'corridor' : 'room');
  }
  setCamp(0, false);
  window.addEventListener('hashchange', route);
  listen(wide, route);
  route();
})();
