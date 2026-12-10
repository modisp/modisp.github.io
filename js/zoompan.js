/* Implicit zoom and pan for an image box, after the editor's viewport.js. Pinch or Ctrl/Cmd + wheel always zoom at the pointer,
   plain wheel zooms only once the image is pressed or already zoomed, drag pans, double-click toggles fit and 100%.
   The caller owns the DOM: it supplies geometry and applies the transform. Scale k is relative to the fit size (k = 1 at fit);
   the readout shows image pixels per CSS pixel. */
(function () {
  'use strict';
  var NS = window.MODISP = window.MODISP || {};
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = matchMedia('(pointer: fine)');
  var HINT = 'Click the image, then scroll to zoom. Or pinch.';

  /* o: root, surface, hud (parent of the pill and hint), ignore (selector), keyRoot,
        geo() -> { vw, vh, fw, fh, ow, oh }, anchor(clientX, clientY) -> { x, y } from the pane centre,
        apply(k, x, y), resetLabel, dblReset (double-click only resets, never zooms in), onSettle(), onConsume(), canZoom(), keyFilter(e), maxAbs, dblTarget(fitAbs) */
  function ZoomPan(o) {
    var self = this; this.o = o; this.k = 1; this.x = 0; this.y = 0; this.engaged = false; this.hinted = false;
    this.maxAbs = o.maxAbs || 16; this.anim = 0; this.settleT = 0; this.leaveT = 0; this.pointers = new Map(); this.drag = null; this.pinch = null;
    var s = o.surface, root = o.root;

    this.pill = el('div', 'zoom-pill hud-surface'); this.pill.hidden = true;
    this.pct = el('span', 'zoom-pill__pct'); this.pct.setAttribute('aria-hidden', 'true');
    var sep = el('span', 'zoom-pill__sep'); sep.setAttribute('aria-hidden', 'true');
    this.fitBtn = el('button', 'zoom-pill__fit', o.resetLabel || 'Fit'); this.fitBtn.type = 'button'; this.fitBtn.setAttribute('aria-label', o.resetLabel ? 'Reset zoom to 100% (0)' : 'Fit image to view (0)');
    this.pill.appendChild(this.pct); this.pill.appendChild(sep); this.pill.appendChild(this.fitBtn);
    this.live = el('span', 'sr-only'); this.live.setAttribute('aria-live', 'polite'); this.pill.appendChild(this.live);
    this.hint = el('div', 'zoom-hint hud-surface', HINT); this.hint.setAttribute('role', 'status'); this.hint.hidden = true;
    (o.hud || s).appendChild(this.pill); (o.hud || s).appendChild(this.hint);
    this.fitBtn.addEventListener('click', function () { self.fit(true); });

    s.style.touchAction = 'pan-y';
    s.addEventListener('wheel', function (e) { self._wheel(e); }, { passive: false });
    s.addEventListener('pointerdown', function (e) { self._down(e); });
    s.addEventListener('pointermove', function (e) { self._move(e); });
    s.addEventListener('pointerup', function (e) { self._up(e); });
    s.addEventListener('pointercancel', function (e) { self._up(e); });
    s.addEventListener('dblclick', function (e) { self._dbl(e); });
    root.addEventListener('pointerleave', function () { clearTimeout(self.leaveT); self.leaveT = setTimeout(function () { self.engaged = false; self._touch(); }, 600); });
    root.addEventListener('pointerenter', function () { clearTimeout(self.leaveT); });
    root.addEventListener('focusout', function (e) { if (!e.relatedTarget || !root.contains(e.relatedTarget)) { self.engaged = false; self._touch(); } });
    (o.keyRoot || root).addEventListener('keydown', function (e) { self._key(e); });
  }
  var P = ZoomPan.prototype;

  P.zoomed = function () { return this.k > 1.001; };
  P._ok = function () { return !this.o.canZoom || this.o.canZoom(); };
  P._touch = function () { this.o.surface.style.touchAction = this.engaged || this.zoomed() ? 'none' : 'pan-y'; };   // pan-y: browser keeps vertical scroll, we get pinch; when zoomed we own every gesture
  P.abs = function () { var g = this.o.geo(); return this.k * g.fw / g.ow; };
  P.fitAbs = function () { var g = this.o.geo(); return g.fw / g.ow; };

  /* pan limit: at least 64 CSS px of the image stays visible */
  P._clamp = function () {
    var g = this.o.geo(), W = g.fw * this.k, H = g.fh * this.k;
    var mx = Math.max(0, W / 2 + g.vw / 2 - 64), my = Math.max(0, H / 2 + g.vh / 2 - 64);
    this.x = clamp(this.x, -mx, mx); this.y = clamp(this.y, -my, my);
  };
  P._commit = function (quiet) {
    if (this.k <= 1.001) { this.k = 1; this.x = 0; this.y = 0; } else this._clamp();
    this.o.apply(this.k, this.x, this.y); this._pill(); this._touch();
    var self = this; clearTimeout(this.settleT); this.settleT = setTimeout(function () { if (self.o.onSettle) self.o.onSettle(); }, 120);
  };
  P._pill = function () {
    var z = this.zoomed(); this.pill.classList.toggle('is-on', z);
    if (z) { this.pill.hidden = false; this.pct.textContent = Math.round(this.abs() * 100) + '%'; this._say(); }
    else { var self = this; clearTimeout(this.hideT); this.hideT = setTimeout(function () { if (!self.zoomed()) self.pill.hidden = true; }, 160); }
  };
  P._say = function () { var self = this; clearTimeout(this.sayT); this.sayT = setTimeout(function () { self.live.textContent = self.pct.textContent + ' zoom'; }, 400); };

  /* zoom to absolute-or-relative k, keeping the point (ax, ay) from the pane centre fixed */
  P.zoomAt = function (nk, ax, ay) {
    var min = 1, max = Math.max(1, this.maxAbs / Math.max(1e-6, this.fitAbs()));
    nk = clamp(nk, min, max); var r = nk / this.k;
    this.x = ax - (ax - this.x) * r; this.y = ay - (ay - this.y) * r; this.k = nk; this._commit();
  };
  P.fit = function (animate) { this._to(1, 0, 0, animate); };
  P.reset = function () { cancelAnimationFrame(this.anim); this.k = 1; this.x = 0; this.y = 0; this._commit(); };
  P.toAbs = function (abs, ax, ay, animate) {
    var g = this.o.geo(), nk = clamp(abs * g.ow / g.fw, 1, Math.max(1, this.maxAbs * g.ow / g.fw)), r = nk / this.k;
    this._to(nk, ax - (ax - this.x) * r, ay - (ay - this.y) * r, animate);
  };
  P._to = function (k, x, y, animate) {
    var self = this; cancelAnimationFrame(this.anim);
    if (!animate || reduce.matches) { this.k = k; this.x = x; this.y = y; this._commit(); return; }
    var k0 = this.k, x0 = this.x, y0 = this.y, t0 = performance.now();
    (function step(n) {
      var p = clamp((n - t0) / 240, 0, 1), e = 1 - Math.pow(1 - p, 3);
      self.k = k0 + (k - k0) * e; self.x = x0 + (x - x0) * e; self.y = y0 + (y - y0) * e; self._commit();
      if (p < 1) self.anim = requestAnimationFrame(step);
    })(t0);
  };

  P._anchor = function (e) { return this.o.anchor ? this.o.anchor(e.clientX, e.clientY) : (function (s) { var r = s.getBoundingClientRect(); return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 }; })(this.o.surface); };

  P._wheel = function (e) {
    if (!this._ok()) return;
    var mod = e.ctrlKey || e.metaKey;
    if (e.shiftKey && !mod && this.zoomed()) { e.preventDefault(); this.x -= (e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 16 : 1); this._commit(); if (this.o.onConsume) this.o.onConsume(e); return; }
    if (!mod && !this.engaged && !this.zoomed()) { this._showHint(); return; }
    e.preventDefault();
    var dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1), a = this._anchor(e);
    this.zoomAt(this.k * Math.exp(-dy * (mod ? 0.012 : 0.0018)), a.x, a.y);
    if (this.o.onConsume) this.o.onConsume(e);
  };
  P._showHint = function () {
    if (this.hinted || !finePointer.matches) return; this.hinted = true;
    var h = this.hint, self = this; h.hidden = false; void h.offsetWidth; h.classList.add('is-on');
    setTimeout(function () { h.classList.remove('is-on'); setTimeout(function () { h.hidden = true; }, 240); }, 1400);
  };

  P._ignored = function (e) { return this.o.ignore && e.target.closest && e.target.closest(this.o.ignore); };
  P._down = function (e) {
    if (this._ignored(e)) return;
    if (e.pointerType !== 'touch') this.engaged = true;       // touch never engages: at fit a swipe keeps scrolling the page
    this._touch(); this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) {
      var p = Array.from(this.pointers.values()); this.drag = null;
      this.pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, k: this.k }; return;
    }
    if (e.button !== 0 || !this.zoomed() || !this._ok()) return;
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: this.x, oy: this.y, on: false };
  };
  P._move = function (e) {
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pinch && this.pointers.size === 2) {
      var p = Array.from(this.pointers.values()), d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
      var a = this._anchor({ clientX: (p[0].x + p[1].x) / 2, clientY: (p[0].y + p[1].y) / 2 });
      this.zoomAt(this.pinch.k * d / this.pinch.d, a.x, a.y); if (this.o.onConsume) this.o.onConsume(e); return;
    }
    var d = this.drag; if (!d || e.pointerId !== d.id) return;
    var dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (Math.hypot(dx, dy) < 4) return; d.on = true; try { this.o.surface.setPointerCapture(e.pointerId); } catch (x) {} this.o.root.classList.add('is-drag'); }
    this.x = d.ox + dx; this.y = d.oy + dy; this._commit(); if (this.o.onConsume) this.o.onConsume(e);
  };
  P._up = function (e) {
    this.pointers.delete(e.pointerId); if (this.pointers.size < 2) this.pinch = null;
    if (this.drag && e.pointerId === this.drag.id) { this.drag = null; this.o.root.classList.remove('is-drag'); }
  };
  P._dbl = function (e) {
    if (this._ignored(e) || !this._ok()) return;
    if (this.zoomed()) { this.fit(true); return; }
    if (this.o.dblReset) return;          // reset-only: double-click never zooms in
    var a = this._anchor(e), fit = this.fitAbs();
    this.toAbs(this.o.dblTarget ? this.o.dblTarget(fit) : (fit >= 0.999 ? 2 : 1), a.x, a.y, true);
  };
  P._key = function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !this._ok()) return;
    var t = e.target; if (t.matches && t.matches('input, select, textarea, [role="slider"]')) return;
    if (this.o.keyFilter && !this.o.keyFilter(e)) return;
    var k = e.key, used = true;
    if (k === '+' || k === '=') this.zoomAt(this.k * 1.25, 0, 0);
    else if (k === '-' || k === '_') this.zoomAt(this.k / 1.25, 0, 0);
    else if (k === '0') this.fit(true);
    else if (k === '1') this.toAbs(1, 0, 0, true);
    else if (this.zoomed() && t === this.o.surface && /^Arrow/.test(k)) { this.x += k === 'ArrowLeft' ? 60 : k === 'ArrowRight' ? -60 : 0; this.y += k === 'ArrowUp' ? 60 : k === 'ArrowDown' ? -60 : 0; this._commit(); }
    else used = false;
    if (used) { e.preventDefault(); if (this.o.onConsume) this.o.onConsume(e); }
  };

  NS.ZoomPan = ZoomPan;
})();
