/* Library card: one fixed-size card, eight examples. Transport (restart, back, play/pause, next) sits at the bottom-left under the
   code; a green rail along the code's left edge fills as each line runs. Every code line is a step: the code is revealed line by
   line (slowly enough to read) and the SVG on the right plays that line's visual after the reveal. Each example is a pure
   function of time (applyAt) and steps never overlap, so jumping to a line just evaluates the time at the end of that step,
   which is the state playback reaches there. The SVG artwork lives in content/library_svg/*.svg and is addressed by id only;
   swap the files and rebuild the manifests. */
(function () {
  'use strict';
  var NS = window.MODISP = window.MODISP || {};
  var K = NS.kit, LIB = window.MODISP_LIB, root = document.getElementById('lib-card');
  if (!K || !LIB || !root) return;
  var el = K.el, clamp = K.clamp;
  var reduced = NS.Autoplay.reduced();

  /* ------------------------------------------------------------ small helpers */
  var EASE = {
    linear: function (p) { return p; },
    out: function (p) { return 1 - Math.pow(1 - p, 3); },
    inout: function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  };
  var DUR = { show: .24, exit: .24, enter: .42, draw: .42, move: .6, pulse: .42, text: .16, light: .68, lift: .2, clip: .42, morph: .7 };
  var lerp = function (a, b, p) { return a + (b - a) * p; };
  var pair = function (s) { if (!s) return null; var a = String(s).split(',').map(Number); return a.length > 1 ? a : null; };

  /* syntax colour: keywords, every `modisp`, called names, keyword-argument names, strings, numbers, comments */
  var KW = { 'import': 1, 'from': 1, 'for': 1, 'in': 1, 'as': 1, 'class': 1, 'def': 1, 'return': 1, 'del': 1, 'True': 1, 'False': 1, 'None': 1 };
  function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function paint(line) {
    var out = '', re = /(#.*$)|("[^"]*")|(\b\d+(?:\.\d+)?(?:e-?\d+)?\b)|([A-Za-z_][A-Za-z_0-9]*)/g, last = 0, m;
    while ((m = re.exec(line))) {
      out += esc(line.slice(last, m.index)); last = re.lastIndex;
      var w = m[4], nx = line.charAt(re.lastIndex), nx2 = line.charAt(re.lastIndex + 1);
      if (m[1]) out += '<span class="c">' + esc(m[1]) + '</span>';
      else if (m[2]) out += '<span class="s">' + esc(m[2]) + '</span>';
      else if (m[3]) out += '<span class="n">' + m[3] + '</span>';
      else if (KW[w]) out += '<span class="k">' + w + '</span>';
      else if (w === 'modisp') out += '<span class="m">modisp</span>';
      else if (nx === '=' && nx2 !== '=') out += '<span class="kw">' + w + '</span>';   // keyword argument (name=value)
      else if (nx === '(') out += '<span class="fn">' + w + '</span>';
      else out += w;
    }
    return out + esc(line.slice(last));
  }

  /* ------------------------------------------------------------ DOM */
  var ids = LIB.examples.map(function (e) { return e.id; });
  var sw = K.segmented(LIB.examples.map(function (e) { return { id: e.id, label: e.label }; }), function (id) { choose(ids.indexOf(id)); }, { role: 'tablist', label: 'Library examples' });
  sw.btns.forEach(function (b, i) { b.id = 'lib-tab-' + ids[i]; b.setAttribute('aria-controls', 'lib-code lib-vis'); });
  /* the eight tabs sit in a 4 x 2 grid (2 x 4 on a phone); the kit sets the column, the row is set here */
  var phoneMq = window.matchMedia ? window.matchMedia('(max-width: 639px)') : null;
  function syncSw() {
    var i = Math.max(0, ids.indexOf(ex ? ex.id : ids[0])), n = (phoneMq && phoneMq.matches) ? 2 : 4;
    sw.el.style.setProperty('--cols', n); sw.el.style.setProperty('--rows', ids.length / n);
    sw.el.style.setProperty('--col', i % n); sw.el.style.setProperty('--row', Math.floor(i / n));
  }
  if (phoneMq && phoneMq.addEventListener) phoneMq.addEventListener('change', syncSw);
  var prog = el('i', 'switch__prog'); sw.el.querySelector('.switch__thumb').appendChild(prog);

  var head = el('div', 'lib-head'); head.appendChild(sw.el);

  var code = el('div', 'lib-code'); code.id = 'lib-code'; code.setAttribute('role', 'tabpanel'); code.tabIndex = 0; code.setAttribute('aria-label', 'Code. Up and down arrows step through the lines, space plays or pauses, Home restarts.');
  var codeIn = el('div', 'lib-code__in'); code.appendChild(codeIn);
  var caret = el('span', 'lib-caret'); caret.setAttribute('aria-hidden', 'true');
  var hl = el('div', 'lib-hl'); hl.setAttribute('aria-hidden', 'true');
  var rail = el('div', 'lib-rail'), railF = el('i', 'lib-rail__f'); rail.setAttribute('aria-hidden', 'true'); rail.appendChild(railF);
  var codeWrap = el('div', 'lib-codewrap'); codeWrap.appendChild(code); codeWrap.appendChild(rail);
  var vis = el('div', 'lib-vis'); vis.id = 'lib-vis'; vis.setAttribute('role', 'tabpanel');
  var fig = el('div', 'lib-fig');
  /* the caption belongs to the figure: same serif as the labels, always visible, right above the progress bar.
     Its height is measured over all examples so the card never resizes; shorter captions hug the bar. */
  var cap = el('p', 'lib-cap'), capW = el('div', 'lib-capw'); capW.appendChild(cap);
  /* scrubber: one bar for the whole example, a tick where each line starts; drag or use arrow keys */
  var scr = el('div', 'lib-scrub'); scr.setAttribute('role', 'slider'); scr.tabIndex = 0; scr.setAttribute('aria-valuemin', '0'); scr.setAttribute('aria-valuemax', '100'); scr.setAttribute('aria-valuenow', '0');
  scr.setAttribute('aria-label', 'Progress through the whole animation, with a tick at the start of each line');
  var scrT = el('i', 'lib-scrub__t'), scrF = el('i', 'lib-scrub__f'), scrH = el('i', 'lib-scrub__h'); scrT.appendChild(scrF); scr.appendChild(scrT); scr.appendChild(scrH);
  vis.appendChild(capW); vis.appendChild(fig); vis.appendChild(scr);
  var hint = el('div', 'lib-hint', 'Click a line, or use \u2190 \u2192 to step'); hint.setAttribute('aria-hidden', 'true'); codeWrap.appendChild(hint);

  /* transport: restart, back, play/pause, forward. The icons are drawn here since the kit has no skip glyphs. */
  var SVGNS = 'http://www.w3.org/2000/svg';
  function glyph(cls, parts) {
    var sv = document.createElementNS(SVGNS, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('aria-hidden', 'true'); sv.setAttribute('focusable', 'false'); sv.setAttribute('class', cls);
    parts.forEach(function (d) { var q = document.createElementNS(SVGNS, 'path'); q.setAttribute('d', d); sv.appendChild(q); }); return sv;
  }
  function tbtn(cls, label, key, ic) {
    var b = el('button', 'lib-btn ' + cls); b.type = 'button'; b.setAttribute('aria-label', label); b.setAttribute('data-tip', label + (key ? '  ·  ' + key : ''));
    if (key) b.setAttribute('aria-keyshortcuts', key === 'Space' ? ' ' : key === '↑' ? 'ArrowUp' : key === '↓' ? 'ArrowDown' : key); b.appendChild(ic); return b;
  }
  var bRe = tbtn('lib-btn--re', 'Restart from the beginning', 'Home', K.icon('replay'));
  var bPrev = tbtn('lib-btn--step', 'Previous step', '↑', glyph('g-fill', ['M7 6v12', 'M18 6.2v11.6L9.4 12z']));
  var bPlay = tbtn('lib-btn--play', 'Play', 'Space', K.icon('play'));
  var bNext = tbtn('lib-btn--step', 'Next step', '↓', glyph('g-fill', ['M17 6v12', 'M6 6.2v11.6L14.6 12z']));
  /* end-of-example Replay in the play pill: a 270-degree circular arrow with a filled head, at the weight of the other transport
     glyphs. The kit's replay paths are filled by the pill's fill rule and would read as a dot. */
  function replayGlyph() {
    var sv = glyph('g-replay', ['M5.4 13.2a6.6 6.6 0 1 0 6.6-6.6', 'M8.4 6.6L12.4 3.4V9.8z']);
    sv.lastChild.setAttribute('class', 'g-head'); return sv;
  }
  var play = { el: bPlay, mode: function (m) { var o = bPlay.querySelector('svg'); if (bPlay.getAttribute('data-m') === m) return; bPlay.setAttribute('data-m', m); bPlay.replaceChild(m === 'replay' ? replayGlyph() : K.icon(m), o); } };
  /* speed: one multiplier on the shared clock (code reveal, line timing and SVG events). 1x is BASE times the authored pace.
     A popover slider sets it; the position u (0..1) maps exponentially, rate(u) = 0.25 * 32^u, so 0.25x to 8x with
     0.5x, 1x, 2x, 4x, 8x at u = .2, .4, .6, .8, 1 (equal spacing per doubling, finest at the slow end).
     1x is marked and the thumb snaps to it softly. */
  var BASE = 1.3, RMIN = .25, RSPAN = 32, U1 = .4, SNAP = .02, rate = 1, uPos = U1;
  var rateOf = function (u) { return RMIN * Math.pow(RSPAN, u); };
  var posOf = function (r) { return Math.log(r / RMIN) / Math.log(RSPAN); };
  function fmtRate(r) { var v = r < 1 ? Math.round(r * 20) / 20 : r < 4 ? Math.round(r * 10) / 10 : Math.round(r * 4) / 4; return String(+v.toFixed(2)); }
  var spdGrp = el('div', 'lib-spd');
  var spdBtn = el('button', 'lib-spdbtn'); spdBtn.type = 'button'; spdBtn.id = 'lib-spd-btn';
  spdBtn.setAttribute('aria-haspopup', 'dialog'); spdBtn.setAttribute('aria-expanded', 'false'); spdBtn.setAttribute('aria-controls', 'lib-spd-pop');
  spdBtn.setAttribute('data-tip', 'Playback speed');
  var spdIc = glyph('lib-spdbtn__ic', ['M4.5 17a8 8 0 1 1 15 0', 'M12 14l4-4.5']);
  var spdNo = el('span', 'lib-spdbtn__v'); spdNo.setAttribute('aria-hidden', 'true');
  spdBtn.appendChild(spdIc); spdBtn.appendChild(spdNo);
  var spdPop = el('div', 'lib-spdpop'); spdPop.id = 'lib-spd-pop'; spdPop.setAttribute('role', 'dialog'); spdPop.setAttribute('aria-label', 'Playback speed'); spdPop.hidden = true;
  var spdRng = el('input', 'lib-spdrng'); spdRng.type = 'range'; spdRng.min = 0; spdRng.max = 1000; spdRng.step = 1; spdRng.id = 'lib-spd-rng';
  spdRng.setAttribute('aria-label', 'Playback speed');
  var spdScale = el('div', 'lib-spdscale'); spdScale.setAttribute('aria-hidden', 'true');
  [[.5, 0], [1, 0], [2, 0], [4, 0], [8, 0]].forEach(function (q) {
    var t = el('span', 'lib-spdtick' + (q[0] === 1 ? ' is-one' : ''), q[0] + '×'); t.style.setProperty('--u', posOf(q[0]).toFixed(3)); spdScale.appendChild(t);
  });
  var spdTrack = el('div', 'lib-spdtrack'); spdTrack.appendChild(spdRng); spdTrack.appendChild(spdScale);
  spdPop.appendChild(spdTrack); spdGrp.appendChild(spdBtn); spdGrp.appendChild(spdPop);
  function spdUi() {
    var t = fmtRate(rate) + '×'; spdNo.textContent = t;
    spdBtn.setAttribute('aria-label', 'Playback speed, ' + t);
    spdRng.value = Math.round(uPos * 1000); spdRng.setAttribute('aria-valuetext', t); spdRng.style.setProperty('--u', uPos.toFixed(4));
  }
  function spdSet(u, snap) {
    u = clamp(u, 0, 1); if (snap && Math.abs(u - U1) < SNAP) u = U1;
    uPos = u; rate = u === U1 ? 1 : +fmtRate(rateOf(u)); spdUi();      // the frame loop reads `rate` every tick
  }
  function spdOpen() { spdPop.hidden = false; spdBtn.setAttribute('aria-expanded', 'true'); spdGrp.classList.add('is-open'); spdUi(); spdRng.focus(); }
  function spdClose(refocus) {
    if (spdPop.hidden) return;
    spdPop.hidden = true; spdBtn.setAttribute('aria-expanded', 'false'); spdGrp.classList.remove('is-open'); spdUi(); if (refocus) spdBtn.focus();
  }
  spdBtn.addEventListener('click', function () { if (spdPop.hidden) spdOpen(); else spdClose(true); });
  spdBtn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); if (spdPop.hidden) spdOpen(); }
    else if (e.key === 'Escape' && !spdPop.hidden) { e.stopPropagation(); spdClose(true); }
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'Home') e.stopPropagation();
  });
  spdRng.addEventListener('input', function () { spdSet(+spdRng.value / 1000, true); });
  spdPop.addEventListener('keydown', function (e) {
    var k = e.key, d = 0, to = null;
    if (k === 'ArrowRight' || k === 'ArrowUp') d = .02; else if (k === 'ArrowLeft' || k === 'ArrowDown') d = -.02;
    else if (k === 'PageUp') d = .1; else if (k === 'PageDown') d = -.1;
    else if (k === 'Home') to = 0; else if (k === 'End') to = 1;
    else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); spdClose(true); return; }
    else if (k === 'Tab') { spdClose(false); return; }
    e.stopPropagation();                      // keys here must not reach the card (Up/Down step lines, Home restarts)
    if (d || to != null) {
      e.preventDefault(); var u = to != null ? to : uPos + d;
      /* arrows step through the ticks softly: land exactly on 1x when crossing it */
      if (d && (uPos - U1) * (u - U1) < 0) u = U1;
      spdSet(u, false);
    }
  });
  document.addEventListener('pointerdown', function (e) { if (!spdPop.hidden && !spdGrp.contains(e.target)) spdClose(false); });
  var btns = el('div', 'lib-btns'); btns.setAttribute('role', 'group'); btns.setAttribute('aria-label', 'Playback');
  btns.appendChild(bRe); btns.appendChild(bPrev); if (!reduced) btns.appendChild(bPlay); btns.appendChild(bNext);
  var stepNo = el('span', 'lib-stepno');
  var status = el('span', 'lib-status'); status.setAttribute('aria-hidden', 'true');
  var copyBtn = copyButton(function () { return ex.code.join('\n'); }, 'Copy code');
  var tr = el('div', 'lib-tr'); tr.appendChild(stepNo); tr.appendChild(btns); tr.appendChild(spdGrp); tr.appendChild(status); tr.appendChild(copyBtn.el);


  root.textContent = ''; root.appendChild(head); root.appendChild(codeWrap); root.appendChild(tr); root.appendChild(vis);
  var live = document.getElementById('lib-live');
  var chipBtn = copyButton(function () { return LIB.install; }, 'Copy install command: pip install modisp', true);
  var slot = document.getElementById('lib-install-copy'); if (slot) slot.appendChild(chipBtn.el);

  function copyButton(getText, label, withText) {
    var b = el('button', 'lib-copy'); b.type = 'button'; b.setAttribute('aria-label', label); b.setAttribute('data-tip', label); b.appendChild(K.icon('copy'));
    var tx = null; if (withText) { tx = el('span', 'lib-copy__t', 'Copy'); tx.setAttribute('aria-hidden', 'true'); b.appendChild(tx); }
    var timer = 0;
    b.addEventListener('click', function () {
      var text = getText();
      function done() {
        b.replaceChild(K.icon('check'), b.firstChild); b.classList.add('is-done'); if (tx) tx.textContent = 'Copied'; if (live) live.textContent = 'Copied';
        clearTimeout(timer); timer = setTimeout(function () { b.replaceChild(K.icon('copy'), b.firstChild); b.classList.remove('is-done'); if (tx) tx.textContent = 'Copy'; if (live) live.textContent = ''; }, 1600);
      }
      function legacy() {
        var t = el('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select();
        try { if (document.execCommand('copy')) done(); } catch (e) {} t.remove();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, legacy); else legacy();
    });
    return { el: b };
  }

  /* ------------------------------------------------------------ one example: code lines, schedule and SVG */
  var ex = null, cur = -1, lines = [], steps = [], svg = null, T = [], tgt = {}, total = 1;
  /* pacing. A line's reveal takes rev0 + revc per character; its visual starts `read` after the reveal ends;
     the next line starts `gap` after the visual has finished. Every step gets its own values:
       1. import lines are boilerplate: typed 2x faster (about .45 to .7 s at 1x), with a short read and gap (.3 s).
       0. a beat that repeats an already typed line (loops may list lines out of order or twice) is not typed again:
          rev = 0, only the highlight moves, and it gets the usual read before its visual.
       2. a step with no visual (no events, or ids not in the SVG) only gets a short read and gap.
       3. otherwise a weight w = clamp(.6 + .1 * (events) + .3 * (seconds the visual spans), .7, 2.2) scales read and gap
          (heavier visual, longer dwell) and stretches the spacing between the step's events by
          .9 + .4 * (w - .7) / 1.5 (0.9x to 1.3x); event durations never change.
     Optional overrides in library.json:
       beat[2]  (3rd element of a beat [t, line, w, type])  number: weight w, or object {w, type, read, gap, scale}
       beat[3]  number: typing speed multiplier (4 = four times faster)
       ex.pace  {"<line number>": {w, type, read, gap, scale}}  per line, applied after beat[2] / beat[3]
     w, read and gap are in seconds at authored speed (w unitless); type and scale are multipliers. */
  var LEAD = .6, REV0 = .5, REVC = .024, READ = .35, GAP = .45, HOLD = 2.6;
  var QUICK = { type: 2, rev0: .45, read: .3, gap: .3 }, NOVIS = { read: .15, gap: .2 };
  var IMPORT_RE = /^\s*(import\s+\S|from\s+\S+\s+import\s)/;
  var stopAt = null;     // set by replayLine: clock time at which playback pauses

  function pacing(s, text, beat) {
    var o = { rev0: REV0, type: 1, read: READ, gap: GAP, scale: 1, w: 1 }, n = s.ev.length, ids = ex.svg || '';
    var vis = s.ev.filter(function (x) { return ids.indexOf('id="' + x.id + '"') >= 0; });
    if (IMPORT_RE.test(text)) Object.assign(o, QUICK);
    else if (!vis.length) { o.read = NOVIS.read; o.gap = NOVIS.gap; }
    else {
      var span = 0, t0 = vis[0].t; vis.forEach(function (x) { span = Math.max(span, x.t - t0 + (x.d != null ? x.d : DUR[x.a])); });
      o.w = clamp(.6 + .1 * vis.length + .3 * span, .7, 2.2);
      o.read = READ * o.w; o.gap = GAP * o.w; o.scale = .9 + .4 * (o.w - .7) / 1.5;
    }
    var ov = [beat[2], ex.pace && ex.pace[beat[1]]];
    ov.forEach(function (q) {
      if (q == null) return;
      if (typeof q === 'number') { o.w = q; o.read = READ * q; o.gap = GAP * q; o.scale = .9 + .4 * (clamp(q, .7, 2.2) - .7) / 1.5; return; }
      if (q.w != null) { o.w = q.w; o.read = READ * q.w; o.gap = GAP * q.w; o.scale = .9 + .4 * (clamp(q.w, .7, 2.2) - .7) / 1.5; }
      ['type', 'read', 'gap', 'scale'].forEach(function (k) { if (q[k] != null) o[k] = q[k]; });
    });
    if (typeof beat[3] === 'number') o.type = beat[3];
    return o;
  }

  function plan() {
    var evs = ex.events.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return a.x.t - b.x.t || a.i - b.i; }).map(function (o) { return o.x; });
    steps = ex.beats.map(function (b) { return { line: b[1], b0: b[0], ev: [], beat: b }; });
    evs.forEach(function (x) { var k = 0; steps.forEach(function (s, j) { if (s.b0 <= x.t + 1e-6) k = j; }); steps[k].ev.push(x); });
    var D = LEAD, seen = {};
    steps.forEach(function (s, k) {
      var text = ex.code[s.line - 1], pc = pacing(s, text, s.beat); s.pc = pc; s.first = !seen[s.line]; seen[s.line] = 1;
      s.D = D; s.rev = s.first ? pc.rev0 + REVC * text.length / pc.type : 0;
      var vs = D + s.rev + pc.read, o = s.ev.length ? s.ev[0].t : 0, tau = D + s.rev;
      s.vs = vs;
      s.ev.forEach(function (x) { x.disp = vs + (x.t - o) * pc.scale; tau = Math.max(tau, x.disp + (x.d != null ? x.d : DUR[x.a])); });
      s.tau = tau; s.anim = s.ev.length > 0 && tau - vs > .05; D = tau + pc.gap;
    });
    ex.end = steps[steps.length - 1].tau; ex.hold = HOLD; total = ex.end + ex.hold;
  }

  var CHECK = 'M5 12.5l4.5 4.5L19 7.5';
  function buildCode() {
    codeIn.textContent = ''; lines = []; code.scrollTop = 0;
    var stepOf = {}; steps.forEach(function (s, k) { if (stepOf[s.line] == null) stepOf[s.line] = k; });
    codeIn.appendChild(hl);
    ex.code.forEach(function (text, i) {
      var k = stepOf[i + 1], row = el('div', 'ln' + (k == null ? ' ln--blank' : '')), no = el('span', 'ln__no'), n = el('span', 'ln__n', String(i + 1)), t = el('span', 'ln__t');
      no.setAttribute('aria-hidden', 'true'); no.appendChild(n); no.appendChild(glyph('ln__ck', [CHECK]));
      var html = paint(text) || '&#8203;', base = el('span', 'ln__b'), hot = el('span', 'ln__h'); hot.setAttribute('aria-hidden', 'true');
      base.innerHTML = html; hot.innerHTML = html; t.appendChild(base); t.appendChild(hot);
      row.appendChild(no); row.appendChild(t); codeIn.appendChild(row);
      if (k != null) { row.addEventListener('click', function () { jump(k); }); row.setAttribute('data-step', k + 1); }
      lines.push({ row: row, t: t, base: base, hot: hot, k: k, len: text.length });
    });
    codeIn.appendChild(caret); lastAct = -2; measure();
  }
  /* Line geometry in codeWrap coordinates (the code scrolls only when the window is too short). A long line soft-wraps but stays
     one numbered line; each line keeps its height (hs) and the x extents of its visual rows (from the text's client rects),
     so the wipe, caret, tint and rail cover all its rows.
     Everything comes from getBoundingClientRect relative to codeIn, never offsetTop/offsetLeft, which round to whole px and
     drift at a browser zoom. y = top in codeWrap coordinates; yi = the row's top inside codeIn; tx = text left inside codeIn. */
  var geo = { y: [], yi: [], hs: [], tx: [], off: 0, lh: 20, pad: 6, top: 0, bot: 0 }, caretH = 16;
  function measure() {
    var ci = codeIn.getBoundingClientRect(), wr = codeWrap.getBoundingClientRect();
    if (!ci.width) return;          // hidden: keep the last geometry, the observer measures again when shown
    geo.off = ci.top - wr.top + code.scrollTop; caretH = caret.getBoundingClientRect().height || 16;
    geo.yi = []; geo.hs = []; geo.tx = [];
    lines.forEach(function (l) { var r = l.row.getBoundingClientRect(), tb = l.t.getBoundingClientRect(); geo.yi.push(r.top - ci.top); geo.hs.push(r.height || 32); geo.tx.push(tb.left - ci.left); });
    geo.y = geo.yi.map(function (v) { return v + geo.off; });
    if (lines.length) { var cs = getComputedStyle(lines[0].t); geo.lh = parseFloat(cs.lineHeight) || 20; geo.pad = parseFloat(cs.paddingTop) || 0; }
    lines.forEach(function (l) {
      var tb = l.t.getBoundingClientRect(), rs = Array.prototype.slice.call(l.base.getClientRects()), rows = [];
      rs.forEach(function (r) {      // one rect per wrapped row (fragments on the same row merged)
        /* visual row index from the fragment's centre. Row k spans [pad + k lh, pad + (k+1) lh), so its centre sits at k + .5;
           floor, not round (round put row 0's centre on row 1 when zoomed font metrics pushed it past .5) */
        var y = Math.max(0, Math.floor((r.top + r.height / 2 - tb.top - geo.pad) / geo.lh)), last = rows[rows.length - 1];
        if (last && last.r === y) { last.x0 = Math.min(last.x0, r.left - tb.left); last.x1 = Math.max(last.x1, r.right - tb.left); }
        else rows.push({ r: y, x0: r.left - tb.left, x1: r.right - tb.left });
      });
      l.rows = rows.length ? rows : [{ r: 0, x0: 0, x1: 0 }];
    });
    if (steps.length) { var ys = steps.map(function (s) { return geo.y[s.line - 1]; }), bs = steps.map(function (s) { return geo.y[s.line - 1] + geo.hs[s.line - 1]; }); geo.top = Math.min.apply(null, ys); geo.bot = Math.max.apply(null, bs); }
  }
  /* the wipe of a (possibly wrapped) line at progress p: rows fill one after another, in proportion to their width */
  function wipe(l, p) {
    var tot = 0; l.rows.forEach(function (r) { tot += Math.max(0, r.x1 - r.x0); });
    var want = p * tot, k = 0, x = l.rows[0].x0;
    for (k = 0; k < l.rows.length; k++) { var r = l.rows[k], w = Math.max(0, r.x1 - r.x0); if (want <= w || k === l.rows.length - 1) { x = r.x0 + Math.min(w, want); break; } want -= w; }
    var row = l.rows[k].r, y1 = geo.pad + row * geo.lh, y2 = y1 + geo.lh;
    return { k: row, x: x, clip: 'polygon(0 0, 100% 0, 100% ' + y1.toFixed(1) + 'px, ' + x.toFixed(1) + 'px ' + y1.toFixed(1) + 'px, ' + x.toFixed(1) + 'px ' + y2.toFixed(1) + 'px, 0 ' + y2.toFixed(1) + 'px)' };
  }

  /* each target id keeps its authored (final) look; state is rebuilt from scratch on every evaluation */
  function buildSvg() {
    fig.textContent = ''; fig.insertAdjacentHTML('beforeend', ex.svg); svg = fig.querySelector('svg'); tgt = {}; T = [];
    if (!svg) return;
    svg.setAttribute('focusable', 'false');
    var vb = (svg.getAttribute('viewBox') || '').split(/[ ,]+/).map(Number); if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) svg.style.setProperty('--ar', vb[2] + ' / ' + vb[3]);
    Object.keys(ex.images || {}).forEach(function (id) { var n = svg.getElementById ? svg.getElementById(id) : svg.querySelector('#' + id); if (n) n.setAttribute('href', ex.images[id]); });
    var hidden = {};
    ex.events.forEach(function (e) { if (e.a === 'show' || e.a === 'enter' || e.a === 'pulse') hidden[e.id] = 1; });
    ex.events.map(function (e) { return Object.assign({}, e, { t: e.disp }); }).sort(function (a, b) { return a.t - b.t; }).forEach(function (e) { T.push(e); });
    T.forEach(function (e) {
      var o = tgt[e.id];
      if (!o) {
        var n = svg.querySelector('#' + CSS.escape(e.id)); if (!n) return;
        o = tgt[e.id] = { el: n, hide: !!hidden[e.id], base: n.getAttribute('opacity') != null ? parseFloat(n.getAttribute('opacity')) : 1, text: n.tagName === 'tspan' ? n.textContent : null };
        n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center';
      }
      var n = o.el;
      if (e.a === 'draw' && !o.paths) {
        o.paths = n.tagName === 'path' ? [n] : Array.prototype.slice.call(n.querySelectorAll('path, rect'));
        o.paths.forEach(function (p) { p.__len = p.getTotalLength(); p.__dash = (p.getAttribute('stroke-dasharray') || '').split(/[ ,]+/).filter(Boolean).map(Number); p.__mark = p.getAttribute('marker-end'); });
      }
      if (e.a === 'text' && o.text == null) o.text = n.textContent;
      if (e.a === 'light' && !o.kids) o.kids = Array.prototype.slice.call(n.children);
      if (e.a === 'enter' && !o.from) {
        var fr = pair(n.getAttribute('data-from-rect')), de = n.getAttribute('data-enter'), bb;
        o.from = pair(e.from ? e.from.join(',') : n.getAttribute('data-from')) || (de === 'rise' ? [0, 16] : de === 'drop' ? [0, -24] : [0, 0]);
        o.s0 = n.getAttribute('data-from-scale') ? +n.getAttribute('data-from-scale') : (de === 'grow' && !fr ? .92 : 1);
        if (fr) { bb = n.getBBox(); o.from = [fr[0] + fr[2] / 2 - (bb.x + bb.width / 2), fr[1] + fr[3] / 2 - (bb.y + bb.height / 2)]; o.s0 = fr[2] / bb.width; }
      }
      if (e.a === 'morph' && !o.parts) {
        var parts = Array.prototype.slice.call(svg.querySelectorAll('[data-morph-of="' + e.id + '"]')), t = svg.querySelector('#' + e.to);
        var b0 = parts[0], g = function (q, k) { return parseFloat(q.getAttribute(k)); };
        o.parts = parts.map(function (q) { return { q: q, x: g(q, 'x'), y: g(q, 'y'), w: g(q, 'width'), h: g(q, 'height') }; });
        o.geo0 = { x: g(b0, 'x'), y: g(b0, 'y'), w: g(b0, 'width'), h: g(b0, 'height') }; o.geo1 = { x: g(t, 'x'), y: g(t, 'y'), w: g(t, 'width'), h: g(t, 'height') };
      }
    });
    (ex.init || []).forEach(function (r) { var n = svg.querySelector('#' + r.id); if (n && tgt[r.id]) tgt[r.id].text0 = r.text; });
    ghostBuild();
  }

  /* ghost: before the first animated step starts, a faint copy of the figure's final frame, so the card shows the result that is coming.
     A clone of the svg taken at the end of the example. It fades out completely before the step's first event (about .4 s ahead, over
     up to .8 s; shorter when the lead-in is short), so the real animation starts on an empty figure and the two never overlap.
     Its opacity is a function of the clock (applyAt), so scrubbing back brings it back. */
  var ghost = null, ghostA = 0, ghostB = 0, GHOST = .26;
  function ghostBuild() {
    ghost = null; var s = steps.filter(function (q) { return q.anim; })[0];
    if (reduced || !svg || !s) return;
    evalSvg(ex.end); ghost = svg.cloneNode(true); evalSvg(0);
    ghost.removeAttribute('id'); ghost.classList.add('lib-ghost'); ghost.setAttribute('aria-hidden', 'true'); fig.appendChild(ghost);
    ghostB = Math.max(s.vs - .4, s.vs * .5); ghostA = ghostB - Math.min(.8, ghostB * .7);
  }
  function ghostAt(t) { if (ghost) ghost.style.opacity = (GHOST * (1 - EASE.inout(clamp((t - ghostA) / (ghostB - ghostA), 0, 1)))).toFixed(3); }

  function evalSvg(t) {
    var S = {}, id;
    for (id in tgt) { var o = tgt[id]; S[id] = { o: o.hide ? 0 : o.base, tx: 0, ty: 0, s: 1, r: 0, text: o.text0 != null ? o.text0 : o.text, tf: 1, dash: tgt[id].paths ? 0 : null, clip: null, light: -1, morph: null, lift: 0 }; }
    for (var i = 0; i < T.length; i++) {
      var e = T[i]; if (t < e.t) break; var o2 = tgt[e.id]; if (!o2) continue; var st = S[e.id];
      var d = e.d != null ? e.d : DUR[e.a], p = d > 0 ? clamp((t - e.t) / d, 0, 1) : 1, q = (EASE[e.e || (e.a === 'draw' || e.a === 'move' ? 'inout' : 'out')] || EASE.out)(p);
      switch (e.a) {
        case 'show': st.o = p; break;
        case 'exit': st.o = 1 - p; break;
        case 'enter': st.o = lerp(0, 1, p); st.tx = o2.from[0] * (1 - q); st.ty = o2.from[1] * (1 - q); st.s = lerp(o2.s0, 1, q); break;
        case 'move':
          var to = e.to || pair(o2.el.getAttribute('data-to')), sc = e.s != null ? e.s : (o2.el.getAttribute('data-to-scale') ? +o2.el.getAttribute('data-to-scale') : null);
          var x0 = e.tx0 != null ? e.tx0 : st.tx, y0 = e.ty0 != null ? e.ty0 : st.ty;
          st.tx = lerp(x0, to[0], q); st.ty = lerp(y0, to[1], q);
          if (sc != null) st.s = lerp(1, sc, q); if (e.r != null) st.r = lerp(0, e.r, q); break;
        case 'lift': st.lift = e.dy * q; break;
        case 'draw': st.dash = q; break;
        case 'pulse': st.o = Math.sin(Math.PI * p); break;
        case 'text': if (p >= .5) st.text = e.text; st.tf = Math.abs(1 - 2 * p); break;
        case 'light': st.light = p; break;
        case 'clip': st.clip = e.inset.map(function (v, i) { var v0 = e.inset0 ? e.inset0[i] : 0; return lerp(v0, v, q); }); break;     // inset0: start insets (e.g. a reveal from the top)
        case 'morph': st.morph = q; break;
      }
    }
    for (id in S) {
      var s = S[id], n = tgt[id].el;
      n.style.opacity = s.o;
      n.style.transform = (s.tx || s.ty || s.lift || s.s !== 1 || s.r) ? 'translate(' + s.tx.toFixed(2) + 'px,' + (s.ty + s.lift).toFixed(2) + 'px)' + (s.r ? ' rotate(' + s.r.toFixed(2) + 'deg)' : '') + (s.s !== 1 ? ' scale(' + s.s.toFixed(4) + ')' : '') : '';
      if (s.text != null && n.textContent !== s.text) n.textContent = s.text;
      if (tgt[id].text != null) { var host = n.closest('text'); if (host) host.style.opacity = s.tf; }
      if (s.clip) n.style.clipPath = 'inset(' + s.clip.map(function (v) { return v.toFixed(1) + 'px'; }).join(' ') + ')'; else if (n.style.clipPath) n.style.clipPath = '';
      if (tgt[id].paths) drawPaths(tgt[id].paths, s.dash);
      if (tgt[id].kids) tgt[id].kids.forEach(function (k, j) { k.classList.toggle('on', s.light > 0 && s.light * tgt[id].kids.length > j); });
      if (tgt[id].parts) {
        var m = tgt[id], pp = s.morph || 0, g0 = m.geo0, g1 = m.geo1;
        m.parts.forEach(function (r) {
          r.q.setAttribute('x', lerp(g0.x, g1.x, pp) + (r.x - g0.x)); r.q.setAttribute('y', lerp(g0.y, g1.y, pp) + (r.y - g0.y));
          r.q.setAttribute('width', lerp(g0.w, g1.w, pp) + (r.w - g0.w)); r.q.setAttribute('height', lerp(g0.h, g1.h, pp) + (r.h - g0.h));
        });
      }
    }
  }
  function drawPaths(paths, p) {
    paths.forEach(function (q) {
      q.style.visibility = p != null && p <= 0 ? 'hidden' : '';     // a round cap would leave a dot at the start
      if (p == null) { q.style.strokeDasharray = ''; q.style.strokeDashoffset = ''; if (q.__mark) q.setAttribute('marker-end', q.__mark); return; }
      var L = q.__len, d = q.__dash;
      if (d.length >= 2) {
        var unit = d.reduce(function (a, b) { return a + b; }, 0), n = Math.ceil(L * p / unit) + 1, arr = [];
        for (var i = 0; i < n; i++) arr = arr.concat(d);
        q.style.strokeDasharray = p >= 1 ? '' : p <= 0 ? '0 ' + Math.ceil(L + 10) : arr.join(' ') + ' 0 ' + Math.ceil(L + 10);
      } else { q.style.strokeDasharray = L + ' ' + L; q.style.strokeDashoffset = (L * (1 - p)).toFixed(2); }
      if (q.__mark) { if (p > .97) q.setAttribute('marker-end', q.__mark); else q.removeAttribute('marker-end'); }
    });
  }

  /* ------------------------------------------------------------ code: reveal, circles, trace */
  var lastAct = -2, tNow = 0, curStep = -1, userScroll = false, explicit = false;
  /* the rail fills from the top of the first step to the bottom of the line being run, in step with the reveal;
     smooth = after a jump (click, back, forward) the fill and tint glide instead of snapping */
  function evalCode(t, smooth) {
    var act = -1, sc, first = {}, mx = 0;
    steps.forEach(function (s, k) { if (t >= s.D - 1e-6) act = k; if (first[s.line] == null) first[s.line] = k; });
    /* follow the active line only when it changes while playing, or on an explicit step, click or scrub; never on a timer tick,
       resize or progress update, and not after the visitor has scrolled the pane by hand (until the next line change) */
    var changed = act !== lastAct;
    if (changed) { if (want || smooth || explicit) userScroll = false; }
    var follow = act >= 0 && changed && (smooth || explicit || (want && !userScroll));
    if (follow && code.scrollHeight > code.clientHeight + 1) {     // short pane (phone): keep the active line inside it; only the pane scrolls, not the page
      var rr = lines[steps[act].line - 1].row.getBoundingClientRect(), cr = code.getBoundingClientRect(), pad = 16;
      if (rr.bottom > cr.bottom - pad) code.scrollTop += rr.bottom - (cr.bottom - pad);
      else if (rr.top < cr.top + pad) code.scrollTop -= (cr.top + pad) - rr.top;
    }
    sc = code.scrollTop;
    var pAct = 0, last = steps.length - 1, fin = act === last && t >= ex.end - 1e-3, curLine = act >= 0 ? steps[act].line : -1;
    for (var q = 0; q <= act; q++) mx = Math.max(mx, steps[q].line);
    var botTyped = -1;          // bottom edge of the lowest line typed so far
    steps.forEach(function (s, k) {
      if (first[s.line] !== k) return;           // a revisited line is typed once, at its first beat
      var l = lines[s.line - 1], p = k < act ? 1 : k === act ? (s.rev > 0 ? clamp((t - s.D) / s.rev, 0, 1) : 1) : 0;
      if (k === act) pAct = p;
      if (p > 0) botTyped = Math.max(botTyped, geo.y[s.line - 1] + geo.hs[s.line - 1]);
      l.hot.style.clipPath = p >= 1 ? 'none' : p <= 0 ? 'inset(0 100% 0 0)' : wipe(l, p).clip;
      var cur = s.line === curLine && !fin;
      l.row.classList.toggle('is-cur', cur); l.row.classList.toggle('is-done', p >= 1 && (!cur || t >= steps[act].tau - 1e-3));   // the current line gets its check when its own animation ends
      l.row.setAttribute('aria-current', cur ? 'step' : 'false');
    });
    lines.forEach(function (l, i) {          // blank and comment-only lines are not steps; once passed they read as done
      if (l.k != null) return;
      var dn = act >= 0 && (fin || i + 1 < mx);
      l.row.classList.toggle('is-done', dn); l.hot.style.clipPath = dn ? 'none' : 'inset(0 100% 0 0)';
    });
    curStep = act;
    var snap = lastAct === -2, glide = smooth && !snap && !reduced;
    hl.classList.toggle('is-snap', snap); railF.classList.toggle('is-glide', glide);
    rail.style.top = (geo.top - sc).toFixed(2) + 'px'; rail.style.height = (geo.bot - geo.top).toFixed(2) + 'px';
    var fill = 0;
    if (act >= 0) {
      var la = steps[act].line - 1;
      fill = Math.max(botTyped, geo.top) - geo.top;
      hl.style.opacity = fin ? 0 : 1; hl.style.transform = 'translateY(' + geo.yi[la].toFixed(2) + 'px)'; hl.style.height = geo.hs[la].toFixed(2) + 'px';
    } else hl.style.opacity = 0;
    railF.style.height = fill.toFixed(1) + 'px';
    lastAct = act;
    if (act < 0) { caret.style.opacity = 0; caret.classList.remove('is-park'); return; }
    var l = lines[steps[act].line - 1];
    caret.style.opacity = steps[act].rev > 0 && (pAct < 1 || want) ? 1 : 0;
    var cw = wipe(l, pAct);
    var li = steps[act].line - 1;
    caret.style.transform = 'translate(' + (geo.tx[li] + cw.x).toFixed(2) + 'px,' + (geo.yi[li] + geo.pad + cw.k * geo.lh + (geo.lh - caretH) / 2).toFixed(2) + 'px)';
    caret.classList.toggle('is-park', pAct >= 1 && !reduced && want);
  }
  function applyAt(t, smooth) {
    tNow = t; if (!ex) return; evalCode(t, smooth); evalSvg(t); ghostAt(t); updateText(); updateScrub();
    prog.style.setProperty('--prog', clamp(t / total, 0, 1).toFixed(3));
  }

  /* ------------------------------------------------------------ playback: one clock, own state */
  var want = false, holding = false, holdT = 0, inView = false, raf = 0, last = 0, armed = false, armTimer = 0;
  var autoOn = !reduced;
  function active() { return inView && !document.hidden; }
  function kick() { if (!raf && (want || holding) && active()) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0; NS.libFrames = (NS.libFrames || 0) + 1; if (!active()) return;
    NS.libTicks = (NS.libTicks || 0) + 1;
    var dt = Math.min(.1, Math.max(0, (now - last) / 1000)) * BASE * rate; last = now;
    if (want) {
      var t = tNow + dt;
      if (stopAt != null && t >= stopAt - 1e-6) { var sa = stopAt; stopAt = null; want = false; applyAt(sa); setUi(); root.classList.remove('is-auto'); if (live) live.textContent = 'Line ' + steps[curStep].line + ' of ' + ex.code.length; }
      else if (t >= ex.end) { want = false; applyAt(ex.end); setUi(); if (autoOn) { holding = true; holdT = 0; } else root.classList.remove('is-auto'); } else applyAt(t);
    } else if (holding) { holdT += dt; prog.style.setProperty('--prog', clamp((ex.end + holdT) / total, 0, 1).toFixed(3)); if (holdT >= ex.hold) { holding = false; advance(); } }
    if (want || holding) raf = requestAnimationFrame(frame);
  }
  /* auto: 'on' while the page steps through the examples by itself, 'paused' once the visitor takes over, '' when it never runs */
  var auto = '';
  function setUi() {
    var fin = tNow >= ex.end - 1e-3;
    play.mode(want ? 'pause' : fin ? 'replay' : 'play');
    var lab = want ? 'Pause' : fin ? 'Replay' : 'Play', key = lab + '  \u00b7  Space';
    bPlay.setAttribute('aria-label', lab); bPlay.setAttribute('data-tip', key); bPlay.setAttribute('aria-pressed', want ? 'true' : 'false');
    updateText();
  }
  function updateText() {
    var fin = tNow >= ex.end - 1e-3;
    bPrev.disabled = curStep <= 0; bNext.disabled = curStep >= steps.length - 1 && fin; bRe.disabled = tNow <= 1e-3 && !want;
    root.classList.toggle('is-playing', want); root.classList.toggle('is-done', fin);
    var n = ex.code.length, k = curStep, h = k < 0 ? 'Ready' : 'Line <b>' + steps[k].line + '</b> of ' + n;
    if (k < 0) h += ' <span class="lib-stepno__m">' + n + ' lines</span>';
    if (stepNo.__h !== h) { stepNo.__h = h; stepNo.innerHTML = h; }
    /* shown only while auto-play is running; gone once the visitor takes over or it finishes */
    var st = auto === 'on' && !(cur >= LIB.examples.length - 1 && !want && tNow >= ex.end - 1e-3) ? 'Auto-play' : '';
    if (status.textContent !== st) status.textContent = st;
    status.setAttribute('data-s', st ? 'on' : ''); status.hidden = !st;
    status.title = st ? 'Steps through the examples by itself. Press any control or click the code to take over.' : '';
  }
  function autoOff() {
    if (autoOn || armed) auto = 'paused';
    autoOn = false; armed = false; holding = false; clearTimeout(armTimer); armTimer = 0; root.classList.remove('is-auto'); updateText();
  }
  function setWant(v) { stopAt = null; want = v; holding = false; if (v) kick(); setUi(); }

  function load(i) {
    cur = i; ex = LIB.examples[i]; sw.set(ex.id); syncSw(); stopAt = null; want = false; holding = false;
    cap.textContent = ex.caption || '';
    code.setAttribute('aria-labelledby', 'lib-tab-' + ex.id); vis.setAttribute('aria-labelledby', 'lib-tab-' + ex.id);
    userScroll = false; plan(); buildCode(); buildSvg(); buildTicks(); reserveCap(); applyAt(0); setUi();
    code.scrollTop = 0;
  }
  function seek(k) {                      // the end state of step k (k = -1: nothing run yet); paused there
    autoOff(); stopAt = null; want = false; var n = steps.length - 1;
    applyAt(k < 0 ? 0 : k >= n ? ex.end : steps[k].tau, true); setUi();
    if (live && k >= 0) live.textContent = 'Line ' + steps[Math.min(k, n)].line + ' of ' + ex.code.length;
  }
  /* select line k and replay its visual from the state before it: the line is not typed again (shown as written and
     highlighted), the animation plays in full and the clock stops at the end of that step (play continues from there).
     Reduced motion: the end state, as seek. */
  function replayLine(k) {
    k = clamp(k, 0, steps.length - 1); autoOff(); hintDone();
    var st = steps[k];
    if (reduced) { seek(k); return; }
    stopAt = null;
    if (!st.anim) { want = false; applyAt(st.tau, true); setUi(); return; }
    applyAt(Math.max(st.D + st.rev, st.vs - .12), true); setWant(true); stopAt = st.tau;
    if (live) live.textContent = 'Line ' + st.line + ' of ' + ex.code.length;
  }
  function jump(k) { replayLine(k); }                  // a click on a line
  function stepBy(d) {
    var c = curStep, mid = c >= 0 && tNow < steps[c].tau - 1e-3, to;
    if (d > 0) to = mid ? c : c + 1; else to = c - 1;
    replayLine(clamp(to, 0, steps.length - 1));
  }
  function toggle() {
    autoOff();
    if (want) { setWant(false); return; }
    if (tNow >= ex.end - 1e-3) applyAt(0);
    setWant(true);
  }
  function replay() { autoOff(); applyAt(0, true); setWant(true); }
  function choose(i) {                    // a segment was picked: show it and play it once
    autoOff(); load(i); if (reduced) { seek(steps.length - 1); return; } setWant(true);
  }
  function advance() {
    if (!autoOn || cur >= LIB.examples.length - 1) { root.classList.remove('is-auto'); return; }
    var kids = [code, vis]; kids.forEach(function (k) { k.classList.add('is-fade'); });
    setTimeout(function () {
      if (!autoOn) { kids.forEach(function (k) { k.classList.remove('is-fade'); }); return; }
      load(cur + 1); kids.forEach(function (k) { k.classList.remove('is-fade'); }); setWant(true);
    }, 130);
  }

  /* scrubber: maps 0..1 onto the whole example [0, ex.end]; a tick marks where each line is first typed. Dragging pauses there. */
  var scrOn = false, scrDrag = false, ticks = [];
  function buildTicks() {
    ticks.forEach(function (q) { q.remove(); }); ticks = [];
    var seen = {};
    steps.forEach(function (s) {
      if (seen[s.line]) return; seen[s.line] = 1;
      var q = el('i', 'lib-scrub__k'); q.style.left = (s.D / ex.end * 100).toFixed(3) + '%'; q.appendChild(el('b', 'lib-scrub__n', String(s.line))); scrT.appendChild(q); ticks.push(q);
    });
    thinTicks();
  }
  /* line numbers under the ticks: hide any number that would sit closer than 18px to the last one shown */
  function thinTicks() {
    var w = scrT.getBoundingClientRect().width, lastX = -1e9, n = ticks.length, xs = ticks.map(function (q) { return parseFloat(q.style.left) / 100 * w; });
    ticks.forEach(function (q, i) {      // first and last numbers always show; the ones between thin out
      var x = xs[i], ok = i === 0 || i === n - 1 || (x - lastX >= 18 && xs[n - 1] - x >= 18);
      q.classList.toggle('no-n', !ok); if (ok) lastX = x;
    });
  }
  function updateScrub() {
    var on = !!ex && !reduced;
    if (on !== scrOn) { scrOn = on; scr.setAttribute('aria-disabled', on ? 'false' : 'true'); scr.tabIndex = on ? 0 : -1; scr.classList.toggle('is-off', !on); }
    var p = on ? clamp(tNow / ex.end, 0, 1) : 0;
    scr.style.setProperty('--p', p.toFixed(4)); scr.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    scr.setAttribute('aria-valuetext', on ? Math.round(p * 100) + ' percent of the animation' + (curStep >= 0 ? ', line ' + steps[curStep].line : '') : 'Scrubbing is off');
    ticks.forEach(function (q, i) { q.classList.toggle('is-past', parseFloat(q.style.left) / 100 <= p + 1e-4); });
  }
  function scrubTo(p) {
    if (!ex) return;
    autoOff(); hintDone(); stopAt = null; want = false; holding = false; explicit = true; applyAt(clamp(p, 0, 1) * ex.end, false); explicit = false; setUi();
  }
  function scrubPos(e) { var r = scrT.getBoundingClientRect(); return (e.clientX - r.left) / Math.max(1, r.width); }
  scr.addEventListener('pointerdown', function (e) {
    if (!scrOn || e.button) return; e.preventDefault(); scrDrag = true; scr.classList.add('is-drag'); scr.focus({ preventScroll: true });
    try { scr.setPointerCapture(e.pointerId); } catch (x) {} scrubTo(scrubPos(e));
  });
  scr.addEventListener('pointermove', function (e) { if (scrDrag) scrubTo(scrubPos(e)); });
  ['pointerup', 'pointercancel'].forEach(function (n) { scr.addEventListener(n, function () { scrDrag = false; scr.classList.remove('is-drag'); }); });
  scr.addEventListener('keydown', function (e) {
    var k = e.key, p = +scr.getAttribute('aria-valuenow') / 100, to = null;
    if (k === 'ArrowRight' || k === 'ArrowUp') to = p + .02; else if (k === 'ArrowLeft' || k === 'ArrowDown') to = p - .02;
    else if (k === 'PageUp') to = p + .1; else if (k === 'PageDown') to = p - .1; else if (k === 'Home') to = 0; else if (k === 'End') to = 1;
    if (to == null) { if (k === ' ' || k === 'Enter') e.stopPropagation(); return; }
    e.preventDefault(); e.stopPropagation(); scrubTo(to);
  });
  /* hint: shown until the first line click, step or scrub */
  var hinted = false;
  try { hinted = sessionStorage.getItem('modisp-lib-hint') === '1'; } catch (x) {}
  function hintDone() { if (hinted) return; hinted = true; hint.classList.add('is-gone'); try { sessionStorage.setItem('modisp-lib-hint', '1'); } catch (x) {} }
  if (hinted) hint.classList.add('is-gone');
  /* the caption box is as tall as the tallest caption of all examples at the current width, so the card never changes size */
  function reserveCap() {
    var c = cap.textContent, h = 0;
    LIB.examples.forEach(function (e) { cap.textContent = e.caption || ''; capW.style.minHeight = '0'; h = Math.max(h, capW.offsetHeight); });
    cap.textContent = c; capW.style.minHeight = h + 'px';
  }
  spdUi();
  bPlay.addEventListener('click', toggle);
  bRe.addEventListener('click', replay);
  code.addEventListener('scroll', function () { if (ex) applyAt(tNow); }, { passive: true });
  /* re-measure whenever the layout may have moved: window resize, browser zoom (changes resolution, width only via resize),
     a late web font, or the code box changing size. One pass per frame. */
  var remeasureQ = 0;
  function relayout() { remeasureQ = 0; if (ex) { reserveCap(); thinTicks(); measure(); applyAt(tNow); } }
  function remeasure() { if (!remeasureQ) remeasureQ = requestAnimationFrame(relayout); }
  window.addEventListener('resize', remeasure);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', remeasure);
  (function watchRes() {         // a resolution query matches one dppx only, so re-arm it on each change
    if (!window.matchMedia) return;
    var mq = window.matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)'), on = function () { mq.removeEventListener ? mq.removeEventListener('change', on) : mq.removeListener(on); remeasure(); watchRes(); };
    if (mq.addEventListener) mq.addEventListener('change', on); else if (mq.addListener) mq.addListener(on);
  })();
  if (window.ResizeObserver) { var ro = new ResizeObserver(remeasure); ro.observe(codeIn); ro.observe(codeWrap); }
  if (document.fonts) { if (document.fonts.ready) document.fonts.ready.then(remeasure); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', remeasure); }
  bPrev.addEventListener('click', function () { stepBy(-1); });
  code.addEventListener('pointerdown', hintDone);
  ['touchstart', 'wheel', 'pointerdown', 'keydown'].forEach(function (n) { code.addEventListener(n, function () { userScroll = true; }, { passive: true }); });
  bNext.addEventListener('click', function () { stepBy(1); });
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (n) {
    root.addEventListener(n, function (e) { if (e.type === 'keydown' && e.key === 'Tab') return; autoOff(); }, true);
  });
  copyBtn.el.addEventListener('click', autoOff); chipBtn.el.addEventListener('click', autoOff);
  root.addEventListener('keydown', function (e) {
    var tg = e.target;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); stepBy(e.key === 'ArrowDown' ? 1 : -1); }
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !(tg.closest && tg.closest('[role="tab"], [role="slider"], input'))) { e.preventDefault(); stepBy(e.key === 'ArrowRight' ? 1 : -1); }
    else if (e.key === 'Home' && !(tg.closest && tg.closest('[role="tab"]'))) { e.preventDefault(); if (reduced) seek(-1); else replay(); }
    else if ((e.key === ' ' || e.key === 'Spacebar') && !(tg.closest && tg.closest('button, a, [role="tab"], [role="slider"]')) && !reduced) { e.preventDefault(); toggle(); }
  });
  if (window.IntersectionObserver) new IntersectionObserver(function (es) {
    inView = es[es.length - 1].isIntersecting;
    if (inView) { if (armed && !armTimer) armTimer = setTimeout(function () { armTimer = 0; if (armed && inView) { armed = false; setWant(true); } }, 300); kick(); }
    else { clearTimeout(armTimer); armTimer = 0; }
  }, { threshold: .35 }).observe(root); else inView = true;
  document.addEventListener('visibilitychange', kick);

  /* ------------------------------------------------------------ start */
  load(0);
  if (reduced) seek(steps.length - 1);
  else { root.classList.add('is-auto'); armed = true; auto = 'on'; updateText(); }
  NS.library = { scrub: scrubTo, at: applyAt, load: load, seek: seek, replayLine: replayLine, rate: function () { return rate; }, plan: function () { return steps.map(function (s) { return { line: s.line, D: +s.D.toFixed(2), tau: +s.tau.toFixed(2), rev: +s.rev.toFixed(2), read: +s.pc.read.toFixed(2), gap: +s.pc.gap.toFixed(2), w: +s.pc.w.toFixed(2), vs: +s.vs.toFixed(2), first: s.first }; }); },
    state: function () { return { cur: cur, t: tNow, want: want, step: curStep, auto: autoOn, end: ex.end }; } };
})();
