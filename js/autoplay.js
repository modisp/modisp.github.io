/* One clock for every self-playing component. A timeline is a list of entries:
     { t, run(ap) }                        fires once
     { t, dur, ease, begin(), tick(p), end() }   a tween, p eased 0..1
     { t, gate(): Promise, timeout, skipTo }     pauses the clock until the promise settles
   States: idle -> armed -> playing <-> paused -> finished | stopped. Any pointer, key (not Tab), touch, drop or
   keyboard focus inside `root` stops it for good; page scroll never does. `events` replaces that list of event types,
   and `ignore` (a selector, or a function of the event returning true) lets some through. With `hoverRoot`,
   a mouse or pen pointer entering that element also stops it. `interrupt(e)` stops it from outside through the same filter.
   `loop` restarts the timeline after the last beat instead of finishing; `onCycle` fires at each restart. */
(function () {
  'use strict';
  var NS = window.MODISP = window.MODISP || {};
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var all = [];
  var EASE = {
    linear: function (p) { return p; },
    inout: function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
    out: function (p) { return 1 - Math.pow(1 - p, 3); }
  };

  function Autoplay(o) {
    this.o = o; this.root = o.root; this.tl = o.timeline.slice().sort(function (a, b) { return a.t - b.t; });
    this.duration = o.duration; this.state = 'idle'; this.t = 0; this.i = 0; this.tweens = []; this.gated = false;
    this.inView = false; this.hold = {}; this.last = 0; this.raf = 0; this.startTimer = 0;
    var self = this;
    this._stop = function (e) { self._onEvent(e); };
    this.loop = !!o.loop; this.cycle = 0;
    if (o.hoverRoot) o.hoverRoot.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') self._onEvent({ type: 'hover', target: o.hoverRoot, pointerType: e.pointerType }); });
    (o.events || ['pointerdown', 'keydown', 'touchstart', 'drop', 'focusin']).forEach(function (n) { self.root.addEventListener(n, self._stop, true); });
    if (window.IntersectionObserver) {
      this.io = new IntersectionObserver(function (es) { self.inView = es[es.length - 1].isIntersecting; self._sync(); }, { threshold: o.threshold != null ? o.threshold : 0.35 });
      this.io.observe(this.root);
    } else this.inView = true;
    document.addEventListener('visibilitychange', function () { self.hold.hidden = document.hidden; self._sync(); });
    var lastY = scrollY, lastT = performance.now(), settle = 0;
    window.addEventListener('scroll', function () {
      var n = performance.now(), v = Math.abs(scrollY - lastY) / Math.max(1, n - lastT) * 1000 / innerHeight; lastY = scrollY; lastT = n;
      if (self.o.ownScroll && self.o.ownScroll()) return;     // a scroll the component makes itself never pauses it
      if (v > 1.5) { self.hold.fast = true; clearTimeout(settle); settle = setTimeout(function () { self.hold.fast = false; self._sync(); }, 250); }
    }, { passive: true });
    all.push(this);
  }
  var P = Autoplay.prototype;

  P._onEvent = function (e) {
    if (this.state === 'finished' || this.state === 'stopped' || this.state === 'idle') return;
    if (e.type === 'keydown' && e.key === 'Tab') return;
    if (e.type === 'focusin' && !(e.target.matches && e.target.matches(':focus-visible'))) return;
    if (typeof this.o.ignore === 'function') { if (this.o.ignore(e)) return; }
    else if (e.type !== 'hover' && this.o.ignore && e.target.closest && e.target.closest(this.o.ignore)) return;
    if (e.type === 'keydown' && this.o.ignoreKey && this.o.ignoreKey(e)) return;
    this.stop(e);
  };

  /** Arm: wait for the view, for `ready` (a promise) and a 300ms delay, then play. */
  P.arm = function () {
    if (reduce.matches) { this._set('finished'); return; }
    this.state = 'armed'; this.armedAt = 0; this._sync();
  };
  P._count = function () { return all.filter(function (a) { return a.state === 'playing'; }).length; };

  P._sync = function () {
    var self = this;
    if (this.state === 'armed') {
      if (!this.inView || this.hold.hidden || this.hold.away) { clearTimeout(this.startTimer); this.startTimer = 0; return; }
      if (this.startTimer || this.starting) return;
      this.starting = true;
      var ready = this.o.ready ? Promise.race([this.o.ready.then(function () { return true; }), new Promise(function (r) { setTimeout(function () { r(false); }, 8000); })]) : Promise.resolve(true);
      ready.then(function (ok) {
        self.starting = false;
        if (self.state !== 'armed') return;
        if (!ok) { self._set('idle'); return; }
        self.startTimer = setTimeout(function () { self.startTimer = 0; if (self.state === 'armed' && self.inView && !self.hold.away && self._count() < 2) self._play(); else if (self.state === 'armed') self._sync(); }, self.o.delay != null ? self.o.delay : 300);
      });
      return;
    }
    var off = !this.inView || this.hold.hidden || this.hold.away || this.hold.fast || this.hold.user;
    if (this.state === 'playing' && off) { this.state = 'paused'; cancelAnimationFrame(this.raf); this._emit(); }
    else if (this.state === 'paused' && !off) { this.state = 'playing'; this.last = performance.now(); this._loop(); this._emit(); }
  };

  P._set = function (s) { this.state = s; this._emit(); };
  P._emit = function () { if (this.o.onState) this.o.onState(this.state, this); };

  P._play = function () { this.cycle = 0; this.t = 0; this.i = 0; this.tweens = []; this.gated = false; this.hold.user = false; this.state = 'playing'; this.last = performance.now(); this._emit(); this._loop(); };

  /** Start from t = 0 now (Replay). */
  P.restart = function () {
    clearTimeout(this.startTimer); this.startTimer = 0; this._cancelGate();
    if (reduce.matches) return;
    this._play();
  };

  P._loop = function () { var self = this; cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(function (n) { self._frame(n); }); };

  P._frame = function (now) {
    if (this.state !== 'playing') return;
    Autoplay.frames++; this.nframes = (this.nframes || 0) + 1;
    var dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000)); this.last = now;
    if (!this.gated) {
      this.t += dt;
      while (this.i < this.tl.length && this.tl[this.i].t <= this.t + 1e-6 && !this.gated) {
        var e = this.tl[this.i++];
        if (e.gate) this._gate(e);
        else if (e.dur) { e._p0 = this.t; if (e.begin) e.begin(); this.tweens.push(e); }
        else if (e.run) e.run(this);
      }
      for (var k = this.tweens.length - 1; k >= 0; k--) {
        var w = this.tweens[k], p = Math.min(1, (this.t - w.t) / w.dur), f = EASE[w.ease || 'inout'];
        if (w.tick) w.tick(f(p));
        if (p >= 1) { this.tweens.splice(k, 1); if (w.end) w.end(); }
      }
      if (this.o.onProgress) this.o.onProgress(this.t / this.duration);
      if (this.t >= this.duration && !this.tweens.length && this.i >= this.tl.length) {
        if (this.loop) { this.t = 0; this.i = 0; this.tweens = []; this.cycle++; this.last = now; if (this.o.onCycle) this.o.onCycle(this); }
        else { this._set('finished'); return; }
      }
    }
    this._loop();
  };

  P._gate = function (e) {
    var self = this, done = false; this.gated = true; this.gateEntry = e;
    function open(ok) {
      if (done) return; done = true; clearTimeout(timer); self.gateEntry = null;
      if (self.state === 'stopped') return;
      if (!ok && e.skipTo != null) {
        self.t = e.skipTo; self.tweens = [];
        while (self.i < self.tl.length && self.tl[self.i].t < e.skipTo - 1e-6) self.i++;
      }
      self.gated = false; self.last = performance.now();
    }
    var timer = setTimeout(function () { open(false); }, (e.timeout || 4) * 1000);
    var pr = e.gate(); (pr && pr.then ? pr : Promise.resolve()).then(function () { open(true); }, function () { open(false); });
    this._cancelGate = function () { done = true; clearTimeout(timer); self.gated = false; };
  };
  P._cancelGate = function () {};

  /** Stop for good (a user interaction). */
  P.stop = function (e) {
    if (this.state === 'stopped' || this.state === 'finished') return;
    cancelAnimationFrame(this.raf); clearTimeout(this.startTimer); this.tweens = [];
    var wasGate = !!this.gated; this._cancelGate();
    this._set('stopped'); if (this.o.onStop) this.o.onStop(e, { gated: wasGate });
  };

  /** Stop requested from outside the listened events (e.g. a long hover). */
  P.interrupt = function (e) { this._onEvent(e); };
  /** Pause / play from the button (not a stop). */
  /** An owner outside this clock (the demo's visibility gate) says the component is away: no frames run meanwhile. */
P.setAway = function (on) { on = !!on; if (this.hold.away === on) return; this.hold.away = on; this._sync(); };
P.userPause = function (on) { this.hold.user = !!on; this._sync(); };
  P.dispose = function () { cancelAnimationFrame(this.raf); this.io && this.io.disconnect(); all.splice(all.indexOf(this), 1); };

  Autoplay.frames = 0;      // frames run by any clock (read by the visibility log)
  Autoplay.reduced = function () { return reduce.matches; };
  NS.Autoplay = Autoplay;
})();
