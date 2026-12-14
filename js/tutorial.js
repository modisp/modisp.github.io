/* Guided tour of the demo for visitors new to ISPs: a spotlight cut-out and a card, with Next, Back, Skip, arrow keys and Esc.
   It stops the self-playing cursor first. Each step names the element it describes (at) and can prepare the page so that
   element is on screen (open the metadata panel, expand a section, scroll the panel body). Laid out again on scroll and resize. */
(function () {
  'use strict';
  var btn = document.getElementById('demo-tutorial'); if (!btn) return;
  var NS = 'http://www.w3.org/2000/svg', active = null;
  (function () { var ic = document.createElementNS(NS, 'svg'); ic.setAttribute('viewBox', '0 0 24 24'); ic.setAttribute('aria-hidden', 'true'); ic.setAttribute('focusable', 'false'); ic.innerHTML = '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.75" r=".6" fill="currentColor"/>'; var in_ = btn.querySelector('.btn__in') || btn; in_.insertBefore(ic, in_.firstChild); })();
  var $ = function (s) { return document.querySelector(s); };
  var touch = function () { return matchMedia('(hover: none)').matches; };
  var stacked = function () { return matchMedia('(max-width: 1023px)').matches; };
  /** Shown: in the layout and not display:none (hidden controls are skipped). */
  function shown(el) { return !!el && el.getClientRects().length > 0; }
  /** The slider the panel steps describe: Exposure, else the first slider in the panel. */
  function slider() { return $('.d-panel .m-row[data-key="exposure_curve.exposure"]') || $('.d-panel .m-sec--primary .m-row--num') || $('.d-panel .m-row--num'); }
  /** Metadata panel steps: open the panel, leave an advanced editor, expand the section that holds the element. */
  function openPanel(el) {
    var f = $('.demo-frame');
    if (f && f.classList.contains('is-panel-closed')) { var o = stacked() ? $('.d-panel .m-hide') : $('.d-reopen'); if (o) o.click(); }
    var back = $('.d-panel .m-sheet:not([hidden]) .m-back'); if (back) back.click();
    var sec = el && el.closest('.m-sec');
    if (sec && sec.classList.contains('is-collapsed')) { var tg = sec.querySelector('.m-sec__toggle'); if (tg) tg.click(); }
  }
  var STEPS = [
    { t: 'The photo after the ISP', at: function () { return $('.d-view'); },
      b: 'An image signal processor (ISP) turns the raw data from a camera sensor into a photo you can view. It works in many small steps. This photo is the result, computed in your browser by MOD-ISP.' },
    { t: 'Stages of the ISP', at: function () { return $('.d-strip'); },
      b: function () { return 'Each thumbnail is one step of the ISP, in order from the raw sensor data to the finished photo. ' + (touch() ? 'Tap' : 'Click') + ' any stage to see the image right after that step. ' + (touch() ? 'Press and hold' : 'Hover over') + ' a stage to read what it does.'; } },
    { t: 'Choose a DNG', at: function () { return $('.d-thumbs'); },
      b: 'DNG (Digital Negative) is a standard file format for raw camera images. It stores the sensor data with the camera metadata the ISP needs. Pick one of these sample DNGs.' },
    { t: function () { return matchMedia('(pointer: coarse), (max-width: 700px)').matches ? 'Upload DNG' : 'Try your own DNG'; }, at: function () { return $('.d-up'); },
      b: 'Open a DNG from your own device to see it rendered the same way. The file is processed in this browser and is not uploaded.' },
    { t: 'Metadata sliders', at: slider, prep: openPanel,
      b: function () { return 'The panel ' + (stacked() ? 'below the photo' : 'on the right') + ' lists the camera metadata in this DNG, in the order the ISP uses it. Drag a slider, such as Exposure, to change a value and watch the photo update.'; } },
    { t: 'Reset', at: function () { var r = slider(); return r && r.querySelector('.auto-btn'); }, prep: openPanel,
      b: 'Reset returns a value to the one stored in the DNG. It is dimmed while the value already matches the file. After a change, the round arrow at the top of the panel resets every value at once.' },
    { t: 'Compare with other ISPs', at: function () { return $('.d-cmp'); }, need: shown,
      b: 'Compare puts this render next to the same DNG rendered by the Adobe DNG SDK, RawPy or Darktable. Drag the divider across the photo, or switch to side by side or a difference image, and look at color and brightness.' },
    { t: 'Auto interact', at: function () { var p = $('.d-play'); return shown(p) ? p : $('.d-ctl'); }, need: shown,
      b: function () { return 'Auto interact moves the controls by itself to show what they do. Any ' + (touch() ? 'tap' : 'click or key press') + ' hands the demo back to you.'; } },
    { t: 'Open advanced demo', adv: true, at: function () { return $('.d-open'); }, need: shown,
      b: 'Continue in the advanced demo, with every stage, the pipeline editor and your own files.' }
  ];
  /** The highest a spotlit element may sit. On a phone the heading row and picture are sticky at the top,
      so elements further down are scrolled to just below them. */
  function clearTop(el) {
    var v = $('.d-view'), h = $('.demo-head');
    if (!v || getComputedStyle(v).position !== 'sticky' || v.contains(el) || !(v.compareDocumentPosition(el) & 4)) return 70;
    return (h ? h.offsetHeight : 0) + v.offsetHeight + 8;
  }
  /** Bring el on screen: first inside a scrolling panel body (desktop), then the page. */
  function reveal(el) {
    var sc = el.closest('.m-body');
    if (sc && sc.scrollHeight > sc.clientHeight + 1) {
      var rb = sc.getBoundingClientRect(), re = el.getBoundingClientRect();
      if (re.top < rb.top + 8 || re.bottom > rb.bottom - 40) sc.scrollTop += re.top - rb.top - Math.max(8, (rb.height - re.height) / 3);
    }
    var r = el.getBoundingClientRect(), t0 = clearTop(el);
    if (r.top < t0 || r.bottom > innerHeight - 20) scrollTo({ top: scrollY + r.top - Math.max(t0 + 10, (innerHeight - r.height) / 3), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function stopAuto() { var s = $('.d-stop'); if (s && !s.hidden) s.click(); var a = window.MODISP && MODISP.demo && MODISP.demo.tour(); if (a && (a.state === 'playing' || a.state === 'paused')) a.stop({ type: 'stop', target: btn }); }
  function end() {
    if (!active) return; active.nodes.forEach(function (n) { n.remove(); }); active.timers.forEach(clearTimeout);
    document.removeEventListener('keydown', active.key, true); removeEventListener('resize', active.soon); document.removeEventListener('scroll', active.soon, true);
    if (active.ro) active.ro.disconnect();
    active = null; btn.focus({ preventScroll: true });
  }
  function run() {
    if (active) end(); stopAuto();
    var list = STEPS.filter(function (s) { if (s.adv && !window.MODISP_ADVANCED_DEMO) return false; var e = s.at(); return !!e && (!s.need || s.need(e)); }), n = 0; if (!list.length) return;
    var dim = document.createElementNS(NS, 'svg'); dim.setAttribute('class', 'coach-dim'); dim.setAttribute('aria-hidden', 'true');
    var card = document.createElement('div'); card.className = 'coach'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Demo tutorial');
    var h = document.createElement('h4'), p = document.createElement('p'), foot = document.createElement('div'); foot.className = 'coach__foot';
    h.id = 'coach-title'; p.id = 'coach-body'; card.setAttribute('aria-labelledby', 'coach-title'); card.setAttribute('aria-describedby', 'coach-body'); card.removeAttribute('aria-label');
    function mk(c, t) { var b = document.createElement('button'); b.type = 'button'; b.className = 'coach__b ' + c; b.textContent = t; return b; }
    var cnt = document.createElement('span'); cnt.className = 'coach__cnt'; var dots = document.createElement('div'); dots.className = 'coach__dots'; dots.setAttribute('aria-hidden', 'true');
    list.forEach(function () { dots.appendChild(document.createElement('i')); });
    var skip = mk('coach__b--skip', 'Skip'), back = mk('', 'Back'), next = mk('coach__b--next', 'Next');
    foot.append(cnt, skip, back, next); card.append(dots, h, p, foot); document.body.append(dim, card);
    var target = null, raf = 0;
    function lay() {
      raf = 0; var st = list[n], el = st.at(); if (!shown(el)) el = target; if (!shown(el)) return; target = el;
      var r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, pad = 6;
      var x = r.left - pad, y = r.top - pad, w = r.width + 2 * pad, hh = r.height + 2 * pad;
      dim.setAttribute('width', W); dim.setAttribute('height', H);
      dim.innerHTML = '<path fill-rule="evenodd" class="coach__dim-path" d="M0 0H' + W + 'V' + H + 'H0Z M' + (x + 6) + ' ' + y + 'H' + (x + w - 6) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + 6) + 'V' + (y + hh - 6) + 'Q' + (x + w) + ' ' + (y + hh) + ' ' + (x + w - 6) + ' ' + (y + hh) + 'H' + (x + 6) + 'Q' + x + ' ' + (y + hh) + ' ' + x + ' ' + (y + hh - 6) + 'V' + (y + 6) + 'Q' + x + ' ' + y + ' ' + (x + 6) + ' ' + y + 'Z"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" rx="6" fill="none" class="coach__ring" stroke-width="2"/>';
      var cw = card.offsetWidth, ch = card.offsetHeight, m = 12, gap = 16;
      var spots = [[x + w / 2 - cw / 2, y + hh + gap], [x + w / 2 - cw / 2, y - ch - gap], [x - cw - gap, y + hh / 2 - ch / 2], [x + w + gap, y + hh / 2 - ch / 2]];
      var best = null;
      spots.forEach(function (s) {
        var px = Math.min(Math.max(s[0], m), W - cw - m), py = Math.min(Math.max(s[1], m), H - ch - m);
        var ov = Math.max(0, Math.min(px + cw, x + w) - Math.max(px, x)) * Math.max(0, Math.min(py + ch, y + hh) - Math.max(py, y));
        if (!best || ov < best.ov) best = { px: px, py: py, ov: ov };
      });
      card.style.left = best.px + 'px'; card.style.top = best.py + 'px';
      if (active && active.ro && active.ro.el !== el) { active.ro.disconnect(); active.ro.observe(el); active.ro.el = el; }
    }
    function soon() { if (!raf) raf = requestAnimationFrame(lay); }
    function show() {
      var st = list[n]; h.textContent = typeof st.t === 'function' ? st.t() : st.t; p.textContent = typeof st.b === 'function' ? st.b() : st.b; cnt.textContent = 'Step ' + (n + 1) + ' of ' + list.length; Array.prototype.forEach.call(dots.children, function (d, k) { d.className = k === n ? 'is-on' : ''; });
      back.disabled = n === 0; next.textContent = n === list.length - 1 ? 'Done' : 'Next';
      if (st.prep) st.prep(st.at());
      active.timers.forEach(clearTimeout); active.timers = [];
      // a panel that just opened or a section that just expanded settles first, then measure, scroll and lay out again
      var el = st.at(); target = shown(el) ? el : null;
      if (target) reveal(target);
      lay(); [120, 400, 800].forEach(function (ms) { active.timers.push(setTimeout(function () { var e = st.at(); if (ms === 120 && shown(e)) reveal(e); lay(); }, ms)); });
      next.focus({ preventScroll: true });
    }
    next.addEventListener('click', function () { if (n >= list.length - 1) end(); else { n++; show(); } });
    back.addEventListener('click', function () { if (n > 0) { n--; show(); } });
    skip.addEventListener('click', end);
    var key = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } else if (e.key === 'ArrowRight') { next.click(); } else if (e.key === 'ArrowLeft') { back.click(); } };
    document.addEventListener('keydown', key, true); addEventListener('resize', soon);
    document.addEventListener('scroll', soon, { capture: true, passive: true });   // capture: the panel body scrolls on its own
    active = { nodes: [dim, card], key: key, soon: soon, timers: [], ro: window.ResizeObserver ? new ResizeObserver(soon) : null };
    active.now = function () { return { n: n, of: list.length, title: typeof list[n].t === 'function' ? list[n].t() : list[n].t, target: target }; };
    show();
  }
  /* First visit: a small bubble points at Tutorial until it is opened or closed; the choice is remembered. Above the heading row
     on a wide page (nothing there to cover), below it on a phone (the row is pinned to the top of the window). */
  (function hint() {
    var KEY = 'modisp.tutorialHint', head = btn.closest('.demo-head'); if (!head) return;
    try { if (localStorage.getItem(KEY)) return; } catch (e) {}
    var b = document.createElement('div'), x = document.createElement('button'), shownOnce = false, io;
    b.className = 'tut-hint'; b.hidden = true; b.setAttribute('role', 'note');
    b.innerHTML = '<strong>Recommended</strong><span>New here? Start with the tutorial</span>';
    x.type = 'button'; x.className = 'tut-hint__x'; x.setAttribute('aria-label', 'Dismiss the tutorial hint'); x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 7l10 10M17 7L7 17"/></svg>';
    b.appendChild(x); head.appendChild(b);
    function aim() { var r = btn.getBoundingClientRect(), h = head.getBoundingClientRect(); b.style.setProperty('--ax', Math.round(h.right - r.left - r.width / 2) + 'px'); }
    function done() {
      if (!b.parentNode) return; b.remove(); if (io) io.disconnect(); removeEventListener('resize', aim);
      try { localStorage.setItem(KEY, '1'); } catch (e) {}
    }
    x.addEventListener('click', function () { done(); });
    btn.addEventListener('click', done, true);
    var sec = head.closest('.demo'); if (sec) sec.addEventListener('pointerdown', function (e) { if (!b.contains(e.target)) done(); }, true);      // any press in the demo
    function open() {
      if (shownOnce || !shown(btn) || active) return; shownOnce = true; aim(); b.hidden = false; addEventListener('resize', aim);
    }
    if (window.IntersectionObserver) {
      var t = 0; io = new IntersectionObserver(function (es) {
        clearTimeout(t); if (es[es.length - 1].isIntersecting && !shownOnce) t = setTimeout(open, 1200);
      }, { threshold: 1 });
      io.observe(head);
    }
  })();
  btn.addEventListener('click', run);
  window.MODISP = window.MODISP || {}; MODISP.tutorial = { run: run, end: end, now: function () { return active ? active.now() : null; } };
})();
