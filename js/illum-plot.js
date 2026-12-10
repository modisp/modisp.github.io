/* Read-only CIE 1931 xy diagram for the "Details" view of the calibration illuminants. It draws the Planckian locus, the stretch
   of it between the two calibration illuminants, the illuminants, the As Shot white point and the point on the locus with the
   same color temperature. Zoom and pan come from js/zoompan.js. It opens zoomed in on those points; Reset (or 0, or a double-click)
   returns there, and zooming all the way out shows the whole diagram.
   Needs js/editors/whitepoint.js and cie1931.js from the viewer, which the demo loads first. */
(function () {
  'use strict';
  var NS = window.MODISP = window.MODISP || {};
  var VW = 0.86, VH = 0.92, VX = 0.37, VY = 0.45;          // whole diagram: x -0.06 to 0.80, y -0.01 to 0.91 (as the white point editor)
  var XYZ_TO_SRGB = [[3.2404542, -1.5371385, -0.4985314], [-0.9692660, 1.8760108, 0.0415560], [0.0556434, -0.2040259, 1.0572252]];
  var ISO = [2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6500, 7500, 8500, 10000];
  var FONT = '13px ';

  /* o: { lights: [{ xy, label }], asShot: xy|null, foot: xy|null, footLabel, range: [Tlo, Thi]|null } */
  function mount(host, o) {
    var E = NS.editors || {}, math = E.whitepoint && E.whitepoint.math, locus = E.cie1931 && E.cie1931.locus ? E.cie1931.locus() : [];
    if (!math) throw new Error('The diagram needs the white point editor.');
    var wrap = document.createElement('div'); wrap.className = 'm-ip';
    var cv = document.createElement('canvas'); cv.className = 'm-ip__cv'; cv.tabIndex = 0;
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', 'CIE 1931 xy chromaticity diagram, zoomed in on the calibration illuminants and the As Shot white point. Scroll or pinch to zoom, drag to move, 0 resets.');
    wrap.appendChild(cv); host.appendChild(wrap);
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, k = 1, zx = 0, zy = 0, home = { k: 1, x: 0, y: 0 }, raf = 0, off = document.createElement('canvas');

    var s0 = function () { return Math.min(W / VW, H / VH); };
    var toPx = function (x, y) { var s = s0() * k; return [W / 2 + zx + (x - VX) * s, H / 2 + zy - (y - VY) * s]; };
    var toXY = function (X, Y) { var s = s0() * k; return [VX + (X - W / 2 - zx) / s, VY - (Y - H / 2 - zy) / s]; };
    function tok() {
      var cs = getComputedStyle(host), g = function (n) { return cs.getPropertyValue(n).trim(); };
      return { ink1: g('--ink-1'), ink2: g('--ink-2'), ink3: g('--ink-3'), ink4: g('--ink-4'), line: g('--hairline'), lineS: g('--hairline-strong'), bg: g('--surface-0'),
        ink: g('--ink-rgb'), font: g('--font-text'), mono: g('--font-mono'), dark: document.documentElement.getAttribute('data-theme') === 'dark' };
    }

    /* the view that shows every point with room for the labels on their right */
    function computeHome() {
      var pts = o.lights.map(function (l) { return l.xy; }); if (o.asShot) pts.push(o.asShot); if (o.foot) pts.push(o.foot);
      if (!pts.length || !W) return { k: 1, x: 0, y: 0 };
      var x0 = Math.min.apply(null, pts.map(function (p) { return p[0]; })), x1 = Math.max.apply(null, pts.map(function (p) { return p[0]; }));
      var y0 = Math.min.apply(null, pts.map(function (p) { return p[1]; })), y1 = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
      var kk = 1, cx = VX, cy = VY;
      for (var it = 0; it < 4; it++) {                   // label room is fixed in pixels, so it shrinks in xy as the zoom grows
        var u = 1 / (s0() * kk), X0 = x0 - (W < 480 ? 36 : 48) * u, X1 = x1 + Math.min(160, W * 0.3) * u, Y0 = y0 - 44 * u, Y1 = y1 + 40 * u;   // room in pixels: labels on the right, axis numbers below and left
        kk = Math.max(1, Math.min(W / ((X1 - X0) * s0()), H / ((Y1 - Y0) * s0()))); cx = (X0 + X1) / 2; cy = (Y0 + Y1) / 2;
      }
      return { k: kk, x: -(cx - VX) * s0() * kk, y: (cy - VY) * s0() * kk };
    }

    var zp = new NS.ZoomPan({
      root: wrap, surface: cv, hud: wrap, ignore: '.zoom-pill', keyRoot: wrap, resetLabel: 'Reset', maxAbs: 80,
      geo: function () { var f = W && H ? Math.min(W / VW, H / VH) : 1; return { vw: W, vh: H, fw: VW * f, fh: VH * f, ow: VW * f, oh: VH * f }; },
      apply: function (kk, x, y) { k = kk; zx = x; zy = y; draw(); }
    });
    zp.hint.textContent = 'Click the diagram, then scroll to zoom. Or pinch.';
    zp.fitBtn.setAttribute('aria-label', 'Reset the zoom (0)');
    zp.fit = function (animate) { this._to(home.k, home.x, home.y, animate); };              // Reset, 0 and double-click go back to the opening view
    var basePill = zp._pill;
    zp._pill = function () { basePill.call(this); this.pill.hidden = false; this.pill.classList.add('is-on'); this.pct.textContent = Math.round(this.k * 100) + '%'; };
    zp._touch = function () { cv.style.touchAction = this.engaged ? 'none' : 'pan-y'; };   // a swipe over the diagram still scrolls the page
    /* plain wheel zooms only after a click on the diagram, so scrolling the panel past it does not zoom */
    wrap.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey && !zp.engaged && e.target === cv) { e.stopPropagation(); zp._showHint(); } }, true);

    function size() {
      var r = wrap.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height); if (!w || !h) return;
      var old = W ? s0() : 0; W = w; H = h; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var was = home; home = computeHome();
      if (!old || (Math.abs(k - was.k) < 1e-6 && Math.abs(zx - was.x) < 0.5 && Math.abs(zy - was.y) < 0.5)) { k = home.k; zx = home.x; zy = home.y; zp.k = k; zp.x = zx; zp.y = zy; zp._commit(); }
      else { var f = s0() / old; zx *= f; zy *= f; zp.x = zx; zp.y = zy; zp._commit(); }
    }
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(function () { size(); }) : null; if (ro) ro.observe(wrap);
    var mo = new MutationObserver(function () { draw(); }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });

    function draw() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; render(); }); }

    function fill(C) {
      var w = Math.max(8, Math.round(W / 3)), h = Math.max(8, Math.round(H / 3)); off.width = w; off.height = h;
      var oc = off.getContext('2d'), img = oc.createImageData(w, h), d = img.data;
      for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
        var xy = toXY((i + 0.5) / w * W, (j + 0.5) / h * H), x = xy[0], y = xy[1], q = (j * w + i) * 4;
        if (y <= 0.001 || x <= 0 || x + y >= 1) continue;
        var X = x / y, Z = (1 - x - y) / y, rgb = XYZ_TO_SRGB.map(function (m) { return Math.max(0, m[0] * X + m[1] + m[2] * Z); }), mx = Math.max(rgb[0], rgb[1], rgb[2]);
        if (mx <= 0) continue;
        for (var c = 0; c < 3; c++) { var v = rgb[c] / mx; d[q + c] = 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }
        d[q + 3] = 255;
      }
      oc.putImageData(img, 0, 0);
    }
    function planckPath(T0, T1, n) {
      var p = new Path2D();
      for (var i = 0; i <= n; i++) { var T = T0 * Math.pow(T1 / T0, i / n), q = math.planckXY(T), a = toPx(q[0], q[1]); if (i) p.lineTo(a[0], a[1]); else p.moveTo(a[0], a[1]); }
      return p;
    }
    function halo(C, txt, x, y) { ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = C.bg; ctx.strokeText(txt, x, y); ctx.fillText(txt, x, y); }
    function overlaps(r, list) { return list.some(function (q) { return r[0] < q[0] + q[2] && r[0] + r[2] > q[0] && r[1] < q[1] + q[3] && r[1] + r[3] > q[1]; }); }
    /* put a label in the first free spot around a marker: right, left, above, below */
    function place(C, txt, P, taken, col, weight) {
      ctx.font = (weight || '400') + ' ' + FONT + C.font; var w = ctx.measureText(txt).width, h = 16, g = 9;
      var cands = [[P[0] + g, P[1] - h / 2], [P[0] - g - w, P[1] - h / 2], [P[0] - w / 2, P[1] - g - h], [P[0] - w / 2, P[1] + g], [P[0] + g, P[1] - h - 4], [P[0] + g, P[1] + 4]];
      var best = cands.find(function (c) { var r = [c[0] - 2, c[1], w + 4, h]; return r[0] > 2 && r[0] + r[2] < W - 2 && r[1] > 2 && r[1] + r[3] < H - 2 && !overlaps(r, taken); }) || cands[0];
      taken.push([best[0] - 2, best[1], w + 4, h]); ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; halo(C, txt, best[0], best[1] + h / 2);
    }

    function render() {
      if (!W || !H) return;
      var C = tok(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
      // grid step that keeps about 60 px between lines
      var st = [0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001].find(function (s) { return s * s0() * k <= 110; }) || 0.001, dec = st >= 0.1 ? 1 : st >= 0.01 ? 2 : 3;
      var a = toXY(0, H), b = toXY(W, 0);
      ctx.beginPath(); ctx.lineWidth = 1; ctx.strokeStyle = C.line;
      for (var gx = Math.ceil(a[0] / st) * st; gx <= b[0]; gx += st) { var X = Math.round(toPx(gx, 0)[0]) + 0.5; ctx.moveTo(X, 0); ctx.lineTo(X, H); }
      for (var gy = Math.ceil(a[1] / st) * st; gy <= b[1]; gy += st) { var Y = Math.round(toPx(0, gy)[1]) + 0.5; ctx.moveTo(0, Y); ctx.lineTo(W, Y); }
      ctx.stroke();
      // colors inside the spectral locus, faint
      if (locus.length) {
        var lp = new Path2D(); locus.forEach(function (r, i) { var q = toPx(r[1], r[2]); if (i) lp.lineTo(q[0], q[1]); else lp.moveTo(q[0], q[1]); }); lp.closePath();
        fill(C); ctx.save(); ctx.clip(lp); ctx.globalAlpha = C.dark ? 0.22 : 0.30; ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, W, H); ctx.restore();
        ctx.lineWidth = 1; ctx.strokeStyle = C.ink3; ctx.stroke(lp);
      }
      // Planckian locus, then the stretch between the calibration illuminants
      ctx.lineWidth = 1.25; ctx.strokeStyle = C.ink2; ctx.stroke(planckPath(1667, 25000, 220));
      if (o.range) { ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgb(' + C.ink + ' / ' + (C.dark ? 0.42 : 0.30) + ')'; ctx.stroke(planckPath(o.range[0], o.range[1], 80)); ctx.restore(); }
      // isotherms: short ticks across the locus, labelled where there is room
      var taken = [], duv = Math.min(0.02, Math.max(0.002, 14 / (s0() * k * 1.4)));
      var marks = o.lights.map(function (l) { return l.xy; }).concat(o.asShot ? [o.asShot] : [], o.foot ? [o.foot] : []);
      marks.forEach(function (m) { var P = toPx(m[0], m[1]); taken.push([P[0] - 8, P[1] - 8, 16, 16]); });
      ctx.font = FONT + C.font; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      var isoLabels = [];
      ISO.forEach(function (T) {
        var p = math.isothermPoint(T, duv), q = math.isothermPoint(T, -duv), A = toPx(p[0], p[1]), B = toPx(q[0], q[1]);
        if (Math.max(A[0], B[0]) < 0 || Math.min(A[0], B[0]) > W || Math.max(A[1], B[1]) < 0 || Math.min(A[1], B[1]) > H) return;
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineWidth = 1; ctx.strokeStyle = C.ink3; ctx.stroke();
        isoLabels.push([T, B]);
      });
      // projection of the As Shot white point onto the locus, along its isotherm
      if (o.asShot && o.foot) {
        var S = toPx(o.asShot[0], o.asShot[1]), F = toPx(o.foot[0], o.foot[1]);
        ctx.beginPath(); ctx.moveTo(S[0], S[1]); ctx.lineTo(F[0], F[1]); ctx.setLineDash([3, 3]); ctx.lineWidth = 1.25; ctx.strokeStyle = C.ink1; ctx.stroke(); ctx.setLineDash([]);
      }
      // markers: illuminants (open diamonds), foot (open circle), As Shot (filled circle); same shapes as the legend
      o.lights.forEach(function (l) {
        var P = toPx(l.xy[0], l.xy[1]); ctx.beginPath(); ctx.moveTo(P[0], P[1] - 6); ctx.lineTo(P[0] + 6, P[1]); ctx.lineTo(P[0], P[1] + 6); ctx.lineTo(P[0] - 6, P[1]); ctx.closePath();
        ctx.fillStyle = C.bg; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = C.ink1; ctx.stroke();
      });
      if (o.foot) { var Fp = toPx(o.foot[0], o.foot[1]); ctx.beginPath(); ctx.arc(Fp[0], Fp[1], 4.5, 0, 7); ctx.fillStyle = C.bg; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = C.ink1; ctx.stroke(); }
      if (o.asShot) { var Sp = toPx(o.asShot[0], o.asShot[1]); ctx.beginPath(); ctx.arc(Sp[0], Sp[1], 5, 0, 7); ctx.fillStyle = C.ink1; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = C.bg; ctx.stroke(); }
      // labels: named points first, then isotherm temperatures where they fit
      o.lights.forEach(function (l) { place(C, l.label, toPx(l.xy[0], l.xy[1]), taken, C.ink1); });
      if (o.asShot) place(C, 'As Shot', toPx(o.asShot[0], o.asShot[1]), taken, C.ink1, '600');
      if (o.foot && o.footLabel) place(C, o.footLabel, toPx(o.foot[0], o.foot[1]), taken, C.ink1);
      ctx.font = FONT + C.font; ctx.fillStyle = C.ink3; ctx.textAlign = 'left';
      isoLabels.forEach(function (t) {
        var txt = t[0] + ' K', w = ctx.measureText(txt).width, r = [t[1][0] - 2, t[1][1] + 1, w + 4, 16];
        if (r[0] < 2 || r[0] + r[2] > W - 2 || r[1] < 2 || r[1] + r[3] > H - 22 || overlaps(r, taken)) return;
        taken.push(r); halo(C, txt, t[1][0], t[1][1] + 9);
      });
      // axis numbers along the left and bottom edges, inside the frame
      ctx.font = FONT + C.mono; ctx.fillStyle = C.ink3;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      for (gx = Math.ceil(a[0] / st) * st; gx <= b[0]; gx += st) { X = toPx(gx, 0)[0]; if (X > 40 && X < W - 64) halo(C, gx.toFixed(dec), X, H - 6); }
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      for (gy = Math.ceil(a[1] / st) * st; gy <= b[1]; gy += st) { Y = toPx(0, gy)[1]; if (Y > 30 && Y < H - 30) halo(C, gy.toFixed(dec), 6, Y); }
      ctx.font = FONT + C.font; ctx.fillStyle = C.ink2; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; halo(C, 'CIE x', W - 6, H - 6);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'; halo(C, 'CIE y', 6, 6);
    }

    size();
    return {
      reset: function () { zp.fit(false); },
      destroy: function () { if (ro) ro.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); wrap.remove(); }
    };
  }

  NS.illumPlot = { mount: mount };
})();
