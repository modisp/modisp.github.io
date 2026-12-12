/* Experiment comparison. Default: a grid of every image the example has (input, baseline, MOD-ISP, ground truth, error maps)
   under one shared zoom. Optional: a 3-way slider, baseline | MOD-ISP | ground truth, with two handles.
   Mounts on every .fc[data-exp] using window.MODISP_EXP[id] (content/exp_<id>.json). */
(function () {
  'use strict';
  var NS = window.MODISP = window.MODISP || {};
  var K = NS.kit; if (!K || !NS.ZoomPan) return;
  var el = K.el, clamp = K.clamp;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var MODES = [['grid', 'Grid'], ['slider', 'Slider'], ['blink', 'Blink']];
  var CYCLE = [.4, .05, .4, .05];                  // blink: ~400 ms per frame with a short dissolve, in seconds
  var GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9.5 8l-4 4 4 4M14.5 8l4 4-4 4"/></svg>';
  var GAP = 0.04;                                  // the two handles stay at least 4% of the image apart
  var lerp = function (a, b, p) { return a + (b - a) * p; };
  var mobQ = matchMedia('(max-width: 767px)'), coarseQ = matchMedia('(pointer: coarse)');   // phone layout: 2-column grid, full-width slider
  var isMob = function () { return mobQ.matches; };
  var HELP_FINE = 'Click an image, then scroll to zoom them together. Drag to pan.', HELP_TOUCH = 'Pinch to zoom, drag to pan.', HELP_BLINK = 'Press and hold the image to see the other one.';

  /* Error maps are computed here from the served baseline, MOD-ISP and ground-truth images (lossless, same size):
     per-pixel mean squared RGB error (as in the paper), or mean absolute error where the manifest says heatMetric "mae" (white balance),
     one scale per example (0 to the larger maximum of the two maps), inferno colormap */
  var INF = ['000004', '1b0c41', '420a68', '6a176e', '932667', 'bc3754', 'dd513a', 'f37819', 'fca50a', 'f6d746', 'fcffa4'].map(function (h) { return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); });
  var LUT = new Uint8ClampedArray(256 * 3);
  for (var li = 0; li < 256; li++) { var lt = li / 255 * 10, l0 = Math.min(9, Math.floor(lt)), lf = lt - l0; for (var lc = 0; lc < 3; lc++) LUT[li * 3 + lc] = INF[l0][lc] + (INF[l0 + 1][lc] - INF[l0][lc]) * lf; }
  var heatCache = {};
  function pixels(src) {
    return new Promise(function (res, rej) {
      var im = new Image(); im.decoding = 'async';
      im.onload = function () {
        try { var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); res({ w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data }); } catch (e) { rej(e); }
      };
      im.onerror = function () { rej(new Error('load ' + src)); }; im.src = src;
    });
  }
  // srcs: { heatPanelId: imageUrl, ..., gt: imageUrl } -> Promise of { urls: { heatPanelId: blobUrl }, vmax }
  function heatmaps(key, srcs, metric) {
    key += '|' + metric;
    if (heatCache[key]) return heatCache[key];
    var ks = Object.keys(srcs).filter(function (k) { return k !== 'gt'; });
    return (heatCache[key] = Promise.all([pixels(srcs.gt)].concat(ks.map(function (k) { return pixels(srcs[k]); }))).then(function (a) {
      var g = a[0], n = g.w * g.h, vmax = 0, maps = [], mae = metric === 'mae';
      a.slice(1).forEach(function (p) {
        if (p.w !== g.w || p.h !== g.h) throw new Error('size mismatch');
        var e = new Float32Array(n), d = p.d, t = g.d;
        for (var i = 0, j = 0; i < n; i++, j += 4) { var v = mae ? (Math.abs(d[j] - t[j]) + Math.abs(d[j + 1] - t[j + 1]) + Math.abs(d[j + 2] - t[j + 2])) / 765
          : ((d[j] - t[j]) * (d[j] - t[j]) + (d[j + 1] - t[j + 1]) * (d[j + 1] - t[j + 1]) + (d[j + 2] - t[j + 2]) * (d[j + 2] - t[j + 2])) / 195075; e[i] = v; if (v > vmax) vmax = v; }
        maps.push(e);
      });
      return Promise.all(maps.map(function (e) {
        var c = document.createElement('canvas'); c.width = g.w; c.height = g.h; var x = c.getContext('2d'), o = x.createImageData(g.w, g.h), od = o.data, s = vmax > 0 ? 255 / vmax : 0;
        for (var i = 0, j = 0; i < n; i++, j += 4) { var q = Math.min(255, Math.round(e[i] * s)) * 3; od[j] = LUT[q]; od[j + 1] = LUT[q + 1]; od[j + 2] = LUT[q + 2]; od[j + 3] = 255; }
        x.putImageData(o, 0, 0);
        return new Promise(function (res) { c.toBlob(function (b) { res(b ? URL.createObjectURL(b) : c.toDataURL()); }, 'image/png'); });
      })).then(function (urls) { var u = {}; ks.forEach(function (k, i) { u[k] = urls[i]; }); return { urls: u, vmax: vmax }; });
    }));
  }
  function fmtMax(v) { return v >= 0.1 ? v.toFixed(2) : v >= 0.01 ? v.toFixed(3) : v.toPrecision(2); }

  // "L_raw" becomes L<sub>raw</sub>, built with nodes
  function label(node, text) {
    var re = /\b([A-Z])_(\w+)/g, last = 0, m;
    while ((m = re.exec(text))) {
      node.appendChild(document.createTextNode(text.slice(last, m.index) + m[1]));
      node.appendChild(el('sub', null, m[2])); last = re.lastIndex;
    }
    node.appendChild(document.createTextNode(text.slice(last)));
  }

  function mount(root, M0, expId) {
    var M = M0, V = M.views, scene = null, vIdx = 0, sIdx = 0, mode = 'grid', X = [1 / 3, 2 / 3], cur = null, xAnim = [0, 0];
    var bk = { t: 0, on: false, user: false, vis: false, shown: 0, last: 0, raf: 0 };   // blink state: clock, running, paused by user, in view, 0 = baseline / 1 = MOD-ISP
    var panelBy = {}; M.panels.forEach(function (p) { panelBy[p.id] = p; });
    var VS = M0.switch && M0.switch.options && M0.switch.options.length > 1 ? M0.switch : null;
    function noun() { return M.pickerNoun || 'example'; }
    function fill(t) { return (t || '').replace(/\{model\}/g, (scene && scene.model) || M.model || ''); }     // "{model} w/ baseline input": {model} becomes the active model's name
    // a switch option is the shared manifest with its own fields laid over it; its scenes are picked by id.
    // An option may carry its own `switch` (a second row); the child's fields then go over the parent's.
    function variantOf(opt, child) {
      var v = {}, skip = { scenes: 1, id: 1, label: 1, 'switch': 1 }; Object.keys(M0).forEach(function (k) { if (k !== 'switch') v[k] = M0[k]; });
      [opt, child].forEach(function (o) { if (o) Object.keys(o).forEach(function (k) { if (!skip[k]) v[k] = o[k]; }); });
      var want = (child || opt).scenes;
      v.scenes = M0.scenes.filter(function (sc) { return want.indexOf(sc.id) >= 0; });
      return v;
    }
    var cIdx = 0, csw = null, crow = null, heatOn = true, uid = 0;
    // an option's `dataset` shows as a tooltip on its button (hover or focus), not in the figure
    function tips(sg, opts) {
      sg.btns.forEach(function (b, i) {
        var o = opts[i]; if (!o || !o.dataset) return;
        var t = el('span', 'fc__tip', 'Dataset: ' + o.dataset); t.id = 'fc-tip-' + expId + '-' + (++uid); t.setAttribute('role', 'tooltip');
        b.appendChild(t); b.setAttribute('aria-describedby', t.id);
      });
    }
    if (VS) { M = variantOf(VS.options[0], VS.options[0]['switch'] && VS.options[0]['switch'].options[0]); V = M.views; panelBy = {}; M.panels.forEach(function (p) { panelBy[p.id] = p; }); }
    var NCOL = 1; function ncol() { return Math.max.apply(null, M.panels.map(function (p) { return p.col || 1; })); } NCOL = ncol();

    /* ---------------------------------------------------------- DOM */
    var bar = el('div', 'fc__bar');
    var head = el('div', 'fc__head');
    var pick = el('div', 'fc__pick'), pickLab = el('span', 'fc__picklab', 'Choose an ' + noun());
    pick.appendChild(pickLab);
    var scenes = el('div', 'fc__scenes'); scenes.setAttribute('role', 'radiogroup'); scenes.setAttribute('aria-label', 'Choose an ' + noun());
    var sw = K.segmented(MODES.map(function (v) { return { id: v[0], label: v[1] }; }), function (id) { setMode(id, true); }, { role: 'tablist', label: 'View' });
    sw.el.classList.add('fc__switch'); sw.btns.forEach(function (b) { b.setAttribute('aria-controls', 'fc-stage-' + expId); });
    // controls, same in every section: [switch row], view row, then the picker on its own row
    var ctl = el('div', 'fc__ctl');
    var swWrap = el('div', 'fc__tl'), viewLab = el('span', 'fc__tlab', 'View'); viewLab.id = 'fc-viewlab-' + expId;
    sw.el.setAttribute('aria-labelledby', viewLab.id); sw.el.removeAttribute('aria-label');
    swWrap.appendChild(viewLab); swWrap.appendChild(sw.el);
    var vsw = null;
    if (VS) {   // which model / experiment (swaps everything below), kept apart from the picker
      var vrow = el('div', 'fc__row fc__variant'), vlab = el('span', 'fc__rlab', VS.label || 'Experiment'); vlab.id = 'fc-vlab-' + expId;
      vsw = K.segmented(VS.options.map(function (o) { return { id: o.id, label: o.label }; }), function (id) {
        swapVariant(VS.options.map(function (o) { return o.id; }).indexOf(id), true);
      }, { role: 'radiogroup', label: VS.label || 'Experiment' });
      vsw.el.classList.add('fc__vsw', 'fc__switch'); vsw.el.setAttribute('aria-labelledby', vlab.id); vsw.el.removeAttribute('aria-label');
      tips(vsw, VS.options); vrow.appendChild(vlab); vrow.appendChild(vsw.el); ctl.appendChild(vrow);
    }
    // the active option's own switch, right under the first row; rebuilt when the parent option changes
    function buildChild() {
      if (crow) { crow.remove(); crow = null; csw = null; }
      var cs = VS && VS.options[vIdx]['switch']; if (!cs || !cs.options || cs.options.length < 2) return;
      crow = el('div', 'fc__row fc__variant fc__variant--sub'); var lab = el('span', 'fc__rlab', cs.label || 'Option'); lab.id = 'fc-clab-' + expId;
      csw = K.segmented(cs.options.map(function (o) { return { id: o.id, label: o.label }; }), function (id) {
        swapVariant(vIdx, true, cs.options.map(function (o) { return o.id; }).indexOf(id));
      }, { role: 'radiogroup', label: cs.label || 'Option' });
      csw.el.classList.add('fc__vsw', 'fc__switch'); csw.el.setAttribute('aria-labelledby', lab.id); csw.el.removeAttribute('aria-label');
      tips(csw, cs.options); crow.appendChild(lab); crow.appendChild(csw.el); vrow.after(crow); csw.set(cs.options[cIdx].id);
    }
    head.appendChild(pick);
    bar.appendChild(ctl); bar.appendChild(head); bar.appendChild(scenes);

    var foot = el('div', 'fc__foot'), card = el('div', 'fc__card'), frame = el('div', 'fc__frame'), fig = el('div', 'fc__fig'), vbar = el('div', 'fc__tools'), tr = el('div', 'fc__tr');   // toolbar under the frame
    var stage = el('div', 'fc__stage'); stage.id = 'fc-stage-' + expId; stage.setAttribute('role', 'group');
    var grid = el('div', 'fc__grid'); grid.style.setProperty('--cols', NCOL);
    var cb = el('div', 'fc__tile fc__cbar'); cb.hidden = true; cb.setAttribute('data-heat', ''); cb.tabIndex = 0; cb.setAttribute('aria-describedby', 'fc-legend-' + expId);
    var cbLab = el('div', 'fc__lab'); cbLab.appendChild(el('span', null, 'Error'));
    var cbBody = el('div', 'fc__cbar-body'), cbGrad = el('span', 'fc__cbar-grad'), cbTicks = el('span', 'fc__cbar-ticks'), cbMax = el('span'), cbMin = el('span', null, '0');
    cbTicks.appendChild(cbMax); cbTicks.appendChild(cbMin); cbBody.appendChild(cbGrad); cbBody.appendChild(cbTicks); cb.appendChild(cbLab); cb.appendChild(cbBody);
    var sbox = el('div', 'fc__sbox'); sbox.hidden = true; stage.tabIndex = 0;
    stage.appendChild(grid); stage.appendChild(sbox);
    var tags = el('div', 'fc__tags'), tagEls = [el('div', 'fc__tag'), el('div', 'fc__tag fc__tag--ours'), el('div', 'fc__tag')];
    tagEls.forEach(function (t) { tags.appendChild(t); });
    var bTag = el('div', 'fc__tag fc__btag'); bTag.hidden = true; tags.appendChild(bTag);
    var edge = el('div', 'fc__edge'), cropTag = el('span', 'fc__crop');
    function makeHandle(n, name) {
      var h = el('div', 'fc__handle'); h.tabIndex = 0; h.setAttribute('role', 'slider'); h.setAttribute('aria-orientation', 'horizontal');
      h.setAttribute('aria-valuemin', '0'); h.setAttribute('aria-valuemax', '100'); h.setAttribute('aria-label', name);
      var line = el('span', 'fc__line'), grip = el('span', 'fc__grip'); grip.innerHTML = GRIP; h.appendChild(line); h.appendChild(grip);
      h.addEventListener('keydown', function (e) {
        var k = e.key, st = e.shiftKey ? .1 : .02, v = null;
        if (k === 'ArrowLeft' || k === 'ArrowDown') v = X[n] - st; else if (k === 'ArrowRight' || k === 'ArrowUp') v = X[n] + st;
        else if (k === 'Home') v = n ? X[0] + GAP : 0; else if (k === 'End') v = n ? 1 : X[1] - GAP;
        if (v != null) { e.preventDefault(); setX(n, v, false); }
      });
      return h;
    }
    var handles = [makeHandle(0, 'Divider between baseline and MOD-ISP'), makeHandle(1, 'Divider between MOD-ISP and ground truth')];
    sbox.appendChild(edge); sbox.appendChild(tags); sbox.appendChild(handles[0]); sbox.appendChild(handles[1]); sbox.appendChild(cropTag);

    var legend = el('p', 'fc__legend', ''); legend.hidden = false;
    legend.id = 'fc-legend-' + expId;
    var chk = { el: el('label', 'fc__chk') }; chk.box = el('input'); chk.box.type = 'checkbox'; chk.box.checked = true;
    chk.el.appendChild(chk.box); chk.el.appendChild(el('span', null, 'Show heatmaps')); chk.el.hidden = true;
    chk.box.addEventListener('change', function () { heatOn = chk.box.checked; legend.classList.remove('is-on'); if (mode === 'grid') build(); });
    // the error-scale caption shows only while a heatmap or the colour bar is hovered, focused or touched
    var legTimer = 0;
    function legShow(on, ms) { clearTimeout(legTimer); legend.classList.toggle('is-on', !!on); if (on && ms) legTimer = setTimeout(function () { legend.classList.remove('is-on'); }, ms); }
    grid.addEventListener('pointerover', function (e) { if (e.pointerType !== 'touch' && e.target.closest('[data-heat]')) legShow(true); });
    grid.addEventListener('pointerout', function (e) { if (e.pointerType !== 'touch' && e.target.closest('[data-heat]') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-heat]'))) legShow(false); });
    grid.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch' && e.target.closest('[data-heat]')) legShow(true, 4000); });
    grid.addEventListener('focusin', function (e) { if (e.target.closest('[data-heat]')) legShow(true); });
    grid.addEventListener('focusout', function (e) { if (e.target.closest('[data-heat]')) legShow(false); });
    var help = el('span', 'fc__help', coarseQ.matches ? HELP_TOUCH : HELP_FINE);
    var onCoarse = function () { help.textContent = mode === 'blink' ? HELP_BLINK : coarseQ.matches ? HELP_TOUCH : HELP_FINE; };
    if (coarseQ.addEventListener) coarseQ.addEventListener('change', onCoarse);
    var bctl = el('div', 'fc__blinkctl'); bctl.hidden = true;
    var bplay = K.playBtn();
    var BT = M0.blinkTabs || ['Baseline', 'MOD-ISP'];
    var bsw = K.segmented([{ id: 'base', label: BT[0] }, { id: 'ours', label: BT[1] }], function (id) { bPick(id === 'ours' ? 1 : 0); }, { role: 'radiogroup', label: 'Show' });
    bsw.el.classList.add('switch--sm', 'fc__bsw');
    bctl.appendChild(bplay.el); bctl.appendChild(bsw.el);
    var bnote = el('span', 'sr-only'); bctl.appendChild(bnote);

    var capline = el('div', 'fc__capline'); var cap = el('p', 'caption fc__caption'); capline.appendChild(cap);
        var note = el('p', 'fc__note'); label(note, fill(M.note));
    var live = el('p', 'sr-only'); live.setAttribute('aria-live', 'polite');
    root.textContent = ''; fig.appendChild(stage); frame.appendChild(fig); foot.appendChild(chk.el); foot.appendChild(legend); frame.appendChild(foot);   // caption row under the images: error scale left, network / dataset right
    tr.appendChild(help); vbar.appendChild(swWrap); vbar.appendChild(bctl); vbar.appendChild(tr);
    card.append(bar, frame, vbar);                  // choices on top, then the figure, then the view toolbar
    root.append(card, capline, note, live);

    function cap1(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    function buildPicker() {
      scenes.textContent = ''; pickLab.textContent = 'Choose an ' + noun(); scenes.setAttribute('aria-label', 'Choose an ' + noun());
      M.scenes.forEach(function (s, i) {
        var b = el('button', 'fc__scene'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', cap1(noun()) + ' ' + (i + 1) + ' of ' + M.scenes.length + (s.model ? ', ' + s.model : ''));
        if (s.model) { var tp = el('span', 'fc__tip', s.model); tp.setAttribute('aria-hidden', 'true'); b.appendChild(tp); }   // which network made this example (on hover or focus)
        var th = el('span', 'fc__thumb'), im = el('img'); im.src = s.thumb; im.alt = ''; im.width = 144; im.height = 96; im.decoding = 'async'; th.appendChild(im);
        var ck = el('span', 'fc__check'); ck.appendChild(K.icon('check')); th.appendChild(ck);
        b.appendChild(th);
        b.addEventListener('click', function () { select(i); });
        scenes.appendChild(b);
      });
      K.roving(Array.prototype.slice.call(scenes.children), function (j) { select(j); }, { horizontalOnly: true, wrap: true });
      scenes.scrollLeft = 0; edgeFade();
    }
    // the picker is one scrolling row: keep the selected thumbnail in view and fade the edge that has more
    function edgeFade() {
      var max = scenes.scrollWidth - scenes.clientWidth;
      scenes.classList.toggle('can-prev', max > 2 && scenes.scrollLeft > 2); scenes.classList.toggle('can-next', max > 2 && scenes.scrollLeft < max - 2);
    }
    function revealScene(i, instant) {
      var b = scenes.children[i]; if (!b || scenes.scrollWidth <= scenes.clientWidth + 2) { edgeFade(); return; }
      var left = b.offsetLeft - (scenes.clientWidth - b.offsetWidth) / 2;
      try { scenes.scrollTo({ left: Math.max(0, left), behavior: instant || reduced ? 'auto' : 'smooth' }); } catch (e) { scenes.scrollLeft = Math.max(0, left); }
    }
    scenes.addEventListener('scroll', edgeFade, { passive: true });
    buildPicker();

    /* ---------------------------------------------------------- geometry and zoom (one transform for every image) */
    function box() { return { w: sbox.clientWidth, h: sbox.clientHeight }; }
    /* slider: every scene is scaled to the same image width (--fc-sw, capped by the box); the box grows to the image's height
       plus a 20px band above and below, so all slider views share one media width */
    function fitScene(sc) {
      var T = isMob() ? mobH(box().w) : viewH(), b = box(), w = sc.size[0], h = sc.size[1], cap = parseFloat(getComputedStyle(sbox).getPropertyValue('--fc-sw')) || b.w, s = Math.min(Math.min(b.w, cap) / w, (T - 40) / h);
      sbox.style.height = T + 'px';
      return { s: s, fw: w * s, fh: h * s, ow: w, oh: h };
    }
    // phones: the box is as tall as the tallest scene at the full frame width (plus the 20px bands), so the aspect ratio holds and no blank is left
    function mobH(w) { var m = 0; M.scenes.forEach(function (sc) { m = Math.max(m, w * sc.size[1] / sc.size[0]); }); return Math.max(Math.ceil(m), 120) + 40; }
    function cellBox() { var c = cur && cur.cells && cur.cells[0]; return c ? { w: c.clientWidth, h: c.clientHeight } : { w: 1, h: 1 }; }
    function geo() {
      var sc = scene ? scene.size : [1, 1];
      if (mode === 'grid') { var c = cellBox(); return { vw: c.w, vh: c.h, fw: c.w, fh: c.h, ow: sc[0], oh: sc[1] }; }
      var b = box(), g = cur && cur.g ? cur.g : { fw: 1, fh: 1, ow: 1, oh: 1 };
      return { vw: b.w, vh: b.h, fw: g.fw, fh: g.fh, ow: g.ow, oh: g.oh };
    }
    var zp = new NS.ZoomPan({
      root: root, surface: stage, hud: stage, ignore: '.fc__handle, .zoom-pill', keyRoot: root, resetLabel: 'Reset', dblReset: true,
      geo: geo,
      anchor: function (cx, cy) {
        if (mode !== 'grid') { var r = sbox.getBoundingClientRect(); return { x: cx - r.left - r.width / 2, y: cy - r.top - r.height / 2 }; }
        // grid: measured from the centre of the cell under the pointer (the nearest one between cells)
        var best = null, bd = 1e9;
        (cur ? cur.cells : []).forEach(function (c) {
          var r = c.getBoundingClientRect(), dx = Math.max(r.left - cx, 0, cx - r.right), dy = Math.max(r.top - cy, 0, cy - r.bottom), d = dx * dx + dy * dy;
          if (d < bd) { bd = d; best = { x: cx - r.left - r.width / 2, y: cy - r.top - r.height / 2 }; }
        });
        return best || { x: 0, y: 0 };
      },
      apply: function (k, x, y) { zoomed = { k: k, x: x, y: y }; layout(); },
      onConsume: function () {}
    });
    var zoomed = { k: 1, x: 0, y: 0 };
    tr.appendChild(zp.pill);                       // zoom readout and Reset sit on the toolbar, not over the image

    function layout() {
      if (!cur) return;
      var k = zoomed.k, isZ = k > 1.001;
      stage.classList.toggle('is-zoomed', isZ); help.hidden = isZ;
      if (mode === 'grid') {
        var g = geo();
        grid.style.setProperty('--zk', k.toFixed(4)); grid.style.setProperty('--zx', zoomed.x.toFixed(2) + 'px'); grid.style.setProperty('--zy', zoomed.y.toFixed(2) + 'px');
        grid.classList.toggle('is-pix', (k * g.fw / g.ow) >= 2 - 1e-6);
        return;
      }
      var b = box(), gs = cur.g, W = gs.fw * k, H = gs.fh * k;
      var left = b.w / 2 + zoomed.x - W / 2, top = b.h / 2 + zoomed.y - H / 2;
      var ws = cur.world.style; ws.width = gs.fw + 'px'; ws.height = gs.fh + 'px'; ws.left = (b.w - gs.fw) / 2 + 'px'; ws.top = (b.h - gs.fh) / 2 + 'px';
      ws.transform = 'translate(' + zoomed.x.toFixed(2) + 'px,' + zoomed.y.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')'; ws.borderRadius = (8 / k).toFixed(2) + 'px';
      cur.world.classList.toggle('is-pix', gs.s * k >= 2 - 1e-6);
      var vl = Math.max(0, left), vt = Math.max(0, top), vr = Math.min(b.w, left + W), vb = Math.min(b.h, top + H);
      var Wc = Math.max(0, vr - vl), Hc = Math.max(0, vb - vt), dxs = [left + X[0] * W, left + X[1] * W];
      sbox.classList.toggle('is-zoomed', isZ);
      edge.style.cssText = 'left:' + vl + 'px;top:' + vt + 'px;width:' + Wc + 'px;height:' + Hc + 'px;' + (isZ ? 'opacity:0' : '');
      tags.style.cssText = 'left:' + vl + 'px;top:' + vt + 'px;width:' + Wc + 'px;height:' + Hc + 'px';
      // each label sits at the centre of its own segment and fades out before a handle reaches it
      var blink = mode === 'blink';
      bTag.hidden = !blink; handles.forEach(function (h) { h.hidden = blink || h.hidden; });
      tagEls.forEach(function (t) { t.style.display = blink ? 'none' : ''; });
      if (blink) {
        bTag.style.left = isMob() ? '8px' : '12px'; bTag.style.transform = 'none';
        var cropB = !isZ && cur.sc.pixelated && (b.h - vb) >= 16; cropTag.hidden = !cropB;
        if (cropB) { cropTag.textContent = Math.abs(gs.s - 1) < .02 ? 'Crop, 1:1' : 'Crop, ' + (Math.round(gs.s * 10) / 10) + '×'; cropTag.style.cssText = 'left:' + vl + 'px;top:' + (vb + 4) + 'px'; }
        return;
      }
      var c1 = clamp(dxs[0] - vl, 0, Wc), c2 = clamp(dxs[1] - vl, 0, Wc), seg = [[0, c1], [c1, c2], [c2, Wc]];
      var mob = isMob();
      tagEls.forEach(function (t, i) {
        var a = seg[i][0], w = seg[i][1] - seg[i][0];
        if (mob) {   // phones: each tag hangs from its segment's left edge and wraps inside it
          t.style.transform = 'none'; t.style.left = (a + 4).toFixed(1) + 'px'; t.style.maxWidth = Math.max(0, w - 8).toFixed(1) + 'px'; t.style.opacity = w < 56 ? 0 : 1; return;
        }
        t.style.transform = ''; t.style.maxWidth = '';
        t.style.left = (a + w / 2).toFixed(1) + 'px'; t.style.opacity = w < t.offsetWidth + 2 * 10 ? 0 : 1;
      });
      handles.forEach(function (h, n) {
        h.hidden = dxs[n] < vl - 1 || dxs[n] > vr + 1;
        h.style.cssText = 'left:' + (dxs[n] - (mob ? 22 : 12)) + 'px;top:' + vt + 'px;height:' + Hc + 'px';
        h.setAttribute('aria-valuenow', Math.round(X[n] * 100));
        h.setAttribute('aria-valuetext', (n ? 'MOD-ISP | ground truth' : 'Baseline | MOD-ISP') + ' divider at ' + Math.round(X[n] * 100) + ' percent');
      });
      var gap = b.h - vb, showCrop = !isZ && cur.sc.pixelated && gap >= 16;
      cropTag.hidden = !showCrop;
      if (showCrop) { cropTag.textContent = Math.abs(gs.s - 1) < .02 ? 'Crop, 1:1' : 'Crop, ' + (Math.round(gs.s * 10) / 10) + '×'; cropTag.style.cssText = 'left:' + vl + 'px;top:' + (vb + 4) + 'px'; }
      if (cur.imgs && cur.imgs.gt) {
        cur.imgs.mid.style.clipPath = 'inset(0 0 0 ' + (X[0] * 100).toFixed(2) + '%)';
        cur.imgs.gt.style.clipPath = 'inset(0 0 0 ' + (X[1] * 100).toFixed(2) + '%)';
      }
    }

    function setX(n, v, animate) {
      cancelAnimationFrame(xAnim[n]);
      v = n === 0 ? clamp(v, 0, X[1] - GAP) : clamp(v, X[0] + GAP, 1);
      if (!animate || reduced) { X[n] = v; layout(); return; }
      var x0 = X[n], t0 = performance.now();
      (function step(t) { var p = clamp((t - t0) / 120, 0, 1); X[n] = lerp(x0, v, 1 - Math.pow(1 - p, 3)); layout(); if (p < 1) xAnim[n] = requestAnimationFrame(step); })(t0);
    }

    /* ---------------------------------------------------------- scenes and modes */
    function tagOf(id) { var p = panelBy[id]; return p ? fill(p.tag || p.label) : ''; }
    function fullOf(id) { var p = panelBy[id]; return p ? fill(p.label) : ''; }
    function ids(sc) { return sc.panels || M.panels.map(function (p) { return p.id; }); }
    function has(sc, id) { return id && ids(sc).indexOf(id) >= 0; }
    function blinkOk(sc) { return has(sc, V.compare[0]) && has(sc, V.compare[1]); }
    function sliderOk(sc) { return has(sc, V.compare[0]) && has(sc, V.compare[1]) && has(sc, V.gt); }
    function imgSrc(sc, id) { return sc.dir + '/' + id + '.' + (sc.ext || M.ext || 'jpg'); }
    function heatOf(sc) {
      var srcs = { gt: imgSrc(sc, V.gt) };
      ids(sc).forEach(function (id) { var p = panelBy[id]; if (p && p.heat && p.of) srcs[id] = imgSrc(sc, p.of); });
      return heatmaps(sc.dir, srcs, M.heatMetric === 'mae' ? 'mae' : 'mse');
    }
    function mkImg(sc, id) {
      var p = panelBy[id], im = el('img', 'fc__l'); im.alt = (p ? (p.heat && p.of ? 'Error map of ' + fill(panelBy[p.of].label) : fill(p.label)) : id) + ': ' + sc.alt; im.draggable = false; im.decoding = 'async';
      if (p && p.heat && p.of) heatOf(sc).then(function (h) { im.src = h.urls[id]; }, function () { im.alt = ''; im.classList.add('is-fail'); });
      else im.src = imgSrc(sc, id);
      return im;
    }
    function metricOf(sc, id) { return (sc.metrics && sc.metrics[id]) || ''; }

    function buildGrid(sc, probe) {
      grid.textContent = ''; var cells = [], hasErr = false, errRow = 2, errCol = 1;
      // row-major order, so a narrow screen without explicit columns still reads input, baseline, MOD-ISP, ground truth, errors
      var list = ids(sc).map(function (id) { return panelBy[id]; }).filter(function (p) { return p && (probe || heatOn || !p.heat); }).sort(function (a, b) { return (a.row - b.row) || (a.col - b.col); });
      var lowRow = Math.max.apply(null, list.map(function (p) { return p.row || 1; }));
      var errCols = {}; list.forEach(function (p) { if (p.heat) errCols[p.col || 1] = true; });
      var placed = [], errT0 = list.some(function (p) { return p.heat; });
      list.forEach(function (p) {
        var tile = el('div', 'fc__tile'); tile.style.gridColumn = p.col; tile.style.gridRow = p.row;
        var alone = lowRow > 1 && (p.row || 1) === 1 && !list.some(function (q) { return q !== p && q.col === p.col && q.row > 1; }) && !errCols[p.col || 1] && (p.col || 1) < NCOL && !p.heat;
        if (alone) { tile.style.gridRow = '1 / span ' + lowRow; tile.classList.add('fc__tile--span'); }
        var head = p.kind === 'ours' || p.kind === 'baseline';
        var lab = el('div', 'fc__lab' + (p.kind === 'ours' ? ' fc__lab--ours' : p.kind === 'baseline' ? ' fc__lab--base' : '') + (head ? ' fc__lab--head' : p.heat ? '' : ' fc__lab--zone')); var t = el('span');
        if (head) lab.appendChild(el('strong', 'fc__badge', p.kind === 'ours' ? BT[1] : BT[0]));
        /* a heatmap sits in its method's container under that method's patch, so its label does not repeat the method */
        var short = p.tag;
        label(t, p.heat ? 'Error heatmap (' + (M.heatMetric === 'mae' ? 'MAE' : 'MSE') + ')' : isMob() && short && !/^(Input|Ground truth)$/.test(p.label) ? fill(short) : fill(p.label)); lab.appendChild(t);
        var cell = el('div', 'fc__cell' + (p.kind === 'ours' ? ' fc__cell--ours' : '')); cell.style.aspectRatio = sc.size[0] + ' / ' + sc.size[1];
        if (!probe) cell.appendChild(mkImg(sc, p.id)); tile.appendChild(lab); tile.appendChild(cell); grid.appendChild(tile); cells.push(cell); placed.push({ p: p, tile: tile });
        var mt = metricOf(sc, p.id); if (mt) { tile.appendChild(el('div', 'fc__metric', mt)); tile.classList.add('has-m'); }   // the paper's number for this image
        if (p.heat && !probe) { cell.setAttribute('data-heat', ''); cell.tabIndex = 0; cell.setAttribute('aria-describedby', legend.id); }
        if (p.heat) { hasErr = true; errRow = p.row; errCol = Math.max(errCol, p.col || 1); }
      });
      // each method's patch and error heatmap share a container: neutral lane for the baseline, vermilion for MOD-ISP (--mr, --mc place it on phones)
      if (!probe) ['baseline', 'ours'].forEach(function (kind) {
        var m = list.filter(function (p) { return p.kind === kind; })[0]; if (!m) return;
        var lane = el('span', 'fc__lane fc__lane--' + kind); lane.setAttribute('aria-hidden', 'true'); lane.style.setProperty('--ms', errT0 ? 2 : 1); lane.style.gridColumn = m.col || 1; lane.style.gridRow = '1 / span ' + lowRow;
        var q = placed.filter(function (x) { return x.p === m; })[0]; lane.dataset.tile = placed.indexOf(q); grid.insertBefore(lane, grid.firstChild);
      });
      grid.classList.toggle('is-pixelated', !!sc.pixelated);
        /* phone placement (--mr, --mc): two equal columns, each error map under its image; images without an error map (input,
           ground truth) get their own rows, first when they pair up, last when one is left over; the error scale takes a narrow third column */
      var errT = placed.filter(function (q) { return q.p.heat; }), pairT = placed.filter(function (q) { return !q.p.heat && errCols[q.p.col || 1]; });
      var extraT = placed.filter(function (q) { return !q.p.heat && !errCols[q.p.col || 1]; });
      var groups = extraT.length % 2 === 0 ? [extraT, pairT, errT] : [pairT, errT, extraT], row = 1, mobErr = 1;
      groups.forEach(function (g) {
        if (g === errT) mobErr = row;
        g.forEach(function (q, i) { q.tile.style.setProperty('--mr', row + Math.floor(i / 2)); q.tile.style.setProperty('--mc', (i % 2) + 1); });
        row += Math.ceil(g.length / 2);
      });
      Array.prototype.forEach.call(grid.querySelectorAll('.fc__lane'), function (lane) { var q = placed[+lane.dataset.tile]; lane.style.setProperty('--mr', q.tile.style.getPropertyValue('--mr')); lane.style.setProperty('--mc', q.tile.style.getPropertyValue('--mc')); lane.removeAttribute('data-tile'); });
      return { cells: cells, hasErr: hasErr, errRow: errRow, errCol: errCol, mobErr: mobErr };
    }
    function buildSlider(sc) {
      var blink = mode === 'blink';
      var world = el('div', 'fc__world'), imgs = { base: mkImg(sc, V.compare[0]), mid: mkImg(sc, V.compare[1]), gt: blink ? null : mkImg(sc, V.gt) };
      world.appendChild(imgs.base); world.appendChild(imgs.mid); if (imgs.gt) world.appendChild(imgs.gt);
      var old = sbox.querySelector('.fc__world'); if (old) { old.style.transition = 'opacity ' + (reduced ? 0 : 420) + 'ms var(--ease-std)'; old.style.opacity = 0; setTimeout(function () { old.remove(); }, reduced ? 0 : 440); }
      sbox.insertBefore(world, sbox.firstChild);
      if (old && !reduced) { world.style.opacity = 0; void world.offsetWidth; world.style.transition = 'opacity 420ms var(--ease-std)'; world.style.opacity = 1; }
      if (!blink) [V.compare[0], V.compare[1], V.gt].forEach(function (id, i) {
        var t = tagEls[i], s = el('span'); t.textContent = ''; label(s, tagOf(id)); t.appendChild(s);
        var mt = metricOf(sc, id); if (mt) t.appendChild(el('span', 'fc__tagm', mt));
      });
      return { world: world, imgs: imgs };
    }

    function build() {
      if (!scene) return;
      var prev = cur && cur.sc === scene ? cur : null;
      cur = { sc: scene };
      if (mode === 'grid') { var gr = buildGrid(scene); cur.cells = gr.cells; cur.hasErr = gr.hasErr; cur.errRow = gr.errRow; cur.errCol = gr.errCol; cur.mobErr = gr.mobErr; }
      else { var sl = buildSlider(scene); cur.world = sl.world; cur.imgs = sl.imgs; cur.g = fitScene(scene); }
      var err = mode === 'grid' && cur.hasErr; cb.hidden = !err;
      if (err) { cb.style.gridColumn = cur.errCol + 1; cb.style.gridRow = cur.errRow; cb.style.setProperty('--mr', cur.mobErr); cb.style.setProperty('--mc', 3); cbMax.textContent = '…'; grid.appendChild(cb); }
      grid.classList.toggle('has-cbar', !!err && cur.errCol + 1 > NCOL); grid.classList.toggle('has-err', !!err);
      legend.hidden = !err; legend.classList.remove('is-on'); legend.textContent = '';
      if (err) {
        var sc0 = scene;
        heatOf(sc0).then(function (h) {
          if (scene !== sc0) return; var v = fmtMax(h.vmax); cbMax.textContent = v;
          legend.textContent = (M.legend || '') + ' (0 to ' + v + ' of full range, one scale for both maps).';
        }, function () {
          if (scene !== sc0) return; cbMax.textContent = '–';
          legend.textContent = 'The error maps could not be computed in this browser. Open the page from a web server rather than as a local file.'; legend.classList.add('is-on');
        });
      }
      chk.el.hidden = !(mode === 'grid' && ids(scene).some(function (id) { return panelBy[id] && panelBy[id].heat; }));
      sizeCbar();
      zp.reset(); layout(); reserve();
      if (mode === 'blink') { bk.t = bk.shown ? CYCLE[0] + CYCLE[1] : 0; bApply(); bSync(); }
    }

    /* every view has the Grid's height, so the View row below never moves between Grid, Slider and Blink */
    function viewH() { if (isMob() && mode !== 'grid') return mobH(box().w); return Math.max(Math.ceil(gridH()), 260); }   // Slider and Blink take the Grid's height (at least 260px)
    function gridH() {
      if (mode === 'grid') return stage.offsetHeight;
      var keep = grid.hidden; grid.hidden = false; sbox.hidden = true; var gr = buildGrid(scene, true);
      grid.classList.toggle('has-cbar', gr.hasErr && gr.errCol + 1 > NCOL);
      var h = stage.offsetHeight; grid.textContent = ''; grid.classList.remove('has-cbar'); grid.hidden = keep; sbox.hidden = !keep; return h;
    }
    function reserve() {
      if (!scene) return;
      fig.style.minHeight = viewH() + 'px';
    }

    function setMode(m, byUser) {
      if ((m === 'slider' && !sliderOk(scene)) || (m === 'blink' && !blinkOk(scene))) { sw.set(mode); return; }
      mode = m; sw.set(m);
      ['grid', 'slider', 'blink'].forEach(function (k) { stage.classList.toggle('is-' + k, k === m); });
      grid.hidden = m !== 'grid'; sbox.hidden = m === 'grid'; bctl.hidden = m !== 'blink'; help.hidden = false; onCoarse();
      stage.setAttribute('aria-label', m === 'grid' ? 'Image grid. Plus and minus zoom every image together, zero resets.' : m === 'slider' ? 'Three-way comparison. Drag the two handles, or use the arrow keys on a handle.' : 'Baseline and MOD-ISP dissolving into each other.');
      if (m !== 'blink') bStop();
      build();
      if (m === 'blink') bStart();
      if (byUser) live.textContent = m === 'grid' ? 'Grid layout' : m === 'slider' ? 'Slider layout with baseline, MOD-ISP and ground truth' : 'Blink layout, showing baseline and MOD-ISP one after the other';
    }

    function select(i) {
      var sc = M.scenes[i]; sIdx = i; scene = sc;
      Array.prototype.forEach.call(scenes.children, function (b, j) { b.setAttribute('aria-checked', j === i ? 'true' : 'false'); b.tabIndex = j === i ? 0 : -1; });
      revealScene(i, !cur);
      sw.btns[1].disabled = !sliderOk(sc); sw.btns[2].disabled = !blinkOk(sc);
      if ((mode === 'slider' && !sliderOk(sc)) || (mode === 'blink' && !blinkOk(sc))) { bStop(); mode = 'grid'; sw.set('grid'); stage.className = stage.className.replace(/ is-(slider|blink)/g, '') + ' is-grid'; grid.hidden = false; sbox.hidden = true; bctl.hidden = true; }
      cap.textContent = ''; label(cap, fill(sc.caption)); capline.hidden = !cap.textContent;
      build();
      if (mode === 'grid' && !reduced) { grid.classList.remove('is-in'); void grid.offsetWidth; grid.classList.add('is-in'); }
    }

    /* swap the model / experiment: its own scenes, captions, panels and error scale; zoom and Blink restart */
    function swapVariant(i, byUser, j) {
      if (!VS || i < 0 || i >= VS.options.length) return;
      var cs = VS.options[i]['switch'];
      vIdx = i; cIdx = cs && j > 0 && j < cs.options.length ? j : 0; vsw.set(VS.options[i].id); buildChild();
      bStop(); bk.user = false; bk.shown = 0; bk.t = 0;
      M = variantOf(VS.options[i], cs && cs.options[cIdx]); V = M.views; panelBy = {}; M.panels.forEach(function (p) { panelBy[p.id] = p; });
      NCOL = ncol(); grid.style.setProperty('--cols', NCOL);
      scene = null; cur = null; mode = 'grid'; zp.reset(); zoomed = { k: 1, x: 0, y: 0 };
      stage.classList.remove('is-zoomed', 'is-slider', 'is-blink');
      bTag.textContent = '';
      setMode('grid');
      note.textContent = ''; label(note, fill(M.note));
      buildPicker(); select(0);
      if (byUser) live.textContent = (VS.label || 'Experiment') + ': ' + VS.options[i].label + (cs ? ', ' + cs.options[cIdx].label : '') + '. ' + M.scenes.length + ' ' + noun() + (M.scenes.length === 1 ? '' : 's') + ' available.';
    }

    /* ---------------------------------------------------------- slider interaction */
    var dragging = null;
    function xFromEvent(e) {
      var r = sbox.getBoundingClientRect(), g = cur.g, W = g.fw * zoomed.k, left = r.width / 2 + zoomed.x - W / 2;
      return (e.clientX - r.left - left) / W;
    }
    stage.addEventListener('pointerdown', function (e) {
      if (mode !== 'slider' || e.button !== 0 || e.target.closest('.zoom-pill')) return;
      var h = e.target.closest('.fc__handle'), n;
      if (h) n = handles.indexOf(h);
      else if (!zp.zoomed()) { var v = xFromEvent(e); n = Math.abs(v - X[0]) <= Math.abs(v - X[1]) ? 0 : 1; setX(n, v, true); }
      else return;
      dragging = { id: e.pointerId, n: n }; sbox.classList.add('is-sliding'); handles[n].classList.add('is-on');
      try { stage.setPointerCapture(e.pointerId); } catch (x) {}
    });
    stage.addEventListener('pointermove', function (e) { if (dragging && !zp.pinch && e.pointerId === dragging.id) { cancelAnimationFrame(xAnim[dragging.n]); setX(dragging.n, xFromEvent(e), false); } });
    function endDrag(e) { if (dragging && e.pointerId === dragging.id) { handles[dragging.n].classList.remove('is-on'); dragging = null; sbox.classList.remove('is-sliding'); } }
    stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);

    if (window.ResizeObserver) new ResizeObserver(function () { if (cur) { if (mode !== 'grid') cur.g = fitScene(cur.sc); sizeCbar(); zp._commit(); reserve(); } }).observe(stage);

    /* ---------------------------------------------------------- colour bar height = one error image's height */
    function sizeCbar() { var c = cur && cur.cells && cur.cells[0]; if (c) grid.style.setProperty('--ch', c.clientHeight + 'px'); }

    /* ---------------------------------------------------------- blink: a loop between baseline and MOD-ISP */
    function ease(p) { return p * p * (3 - 2 * p); }
    function bPhase(t) {            // t in [0, total) -> MOD-ISP opacity
      var tot = CYCLE[0] + CYCLE[1] + CYCLE[2] + CYCLE[3]; t = ((t % tot) + tot) % tot;
      if (t < CYCLE[0]) return 0;
      t -= CYCLE[0]; if (t < CYCLE[1]) return ease(t / CYCLE[1]);
      t -= CYCLE[1]; if (t < CYCLE[2]) return 1;
      t -= CYCLE[2]; return 1 - ease(t / CYCLE[3]);
    }
    function bApply(o) {
      if (!cur || !cur.imgs) return;
      var a = o != null ? o : bPhase(bk.t); cur.imgs.mid.style.opacity = a.toFixed(3);
      var s2 = a >= .5 ? 1 : 0;
      if (s2 !== bk.shown || !bTag.textContent) {
        bk.shown = s2; bTag.textContent = ''; bTag.appendChild(el('strong', 'fc__btag-k', BT[s2])); var bl = el('span'); label(bl, fullOf(V.compare[s2])); bTag.appendChild(bl);
        var bm = metricOf(cur.sc, V.compare[s2]); if (bm) bTag.appendChild(el('span', 'fc__tagm', bm));
        bTag.classList.toggle('fc__tag--ours', !!s2); stage.classList.toggle('is-shown-ours', !!s2); bsw.set(s2 ? 'ours' : 'base');
      }
    }
    function bSync() {
      if (reduced) { bplay.el.hidden = true; bnote.hidden = true; return; }
      bplay.mode(bk.on ? 'pause' : 'play');
    }
    function bTick(now) {
      if (!bk.on) return;
      var dt = Math.min(.1, (now - bk.last) / 1000); bk.last = now; bk.t += dt; bApply();
      bk.raf = requestAnimationFrame(bTick);
    }
    function bRun() {
      var want = mode === 'blink' && !reduced && !bk.user && bk.vis && !document.hidden;
      if (want && !bk.on) { bk.on = true; bk.last = performance.now(); bk.raf = requestAnimationFrame(bTick); }
      else if (!want && bk.on) { bk.on = false; cancelAnimationFrame(bk.raf); }
      bSync();
    }
    function bStart() { bRun(); }
    function bStop() { bk.on = false; cancelAnimationFrame(bk.raf); }
    function bPick(s2) {            // manual pick: pause the loop and cross-fade to that render
      bk.user = true; bRun();
      var from = bk.shown ? 1 : 0, to = s2, t0 = performance.now(), cs = cur;
      bk.t = to ? CYCLE[0] + CYCLE[1] : 0;
      if (reduced) { bApply(to); return; }
      (function step(n) { if (cur !== cs || bk.on) return; var p = clamp((n - t0) / 240, 0, 1); bApply(lerp(from, to, p)); if (p < 1) requestAnimationFrame(step); })(t0);
    }
    // press and hold the image to see the other render; a quick tap switches to it and pauses
    var hold = null;
    stage.addEventListener('pointerdown', function (e) {
      if (mode !== 'blink' || e.button !== 0 || e.target.closest('.zoom-pill') || zp.zoomed()) return;
      hold = { t: performance.now(), shown: bk.shown, user: bk.user }; bk.user = true; bRun(); bApply(hold.shown ? 0 : 1);
    });
    function endHold() {
      if (!hold) return; var h = hold; hold = null;
      if (performance.now() - h.t < 300) { bk.t = h.shown ? 0 : CYCLE[0] + CYCLE[1]; return; }
      bApply(h.shown); bk.t = h.shown ? CYCLE[0] + CYCLE[1] : 0; bk.user = h.user; bRun();
    }
    window.addEventListener('pointerup', endHold); window.addEventListener('pointercancel', endHold);
    bplay.el.addEventListener('click', function () { bk.user = bk.on; bRun(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { bk.vis = es[0].isIntersecting; bRun(); }, { threshold: .35 }).observe(root); else bk.vis = true;
    document.addEventListener('visibilitychange', bRun);

    /* ---------------------------------------------------------- start */
    stage.classList.add('is-grid'); stage.setAttribute('aria-label', 'Image grid. Plus and minus zoom every image together, zero resets.');
    select(0); sw.set('grid');
    (NS.exp = NS.exp || {})[expId] = { select: select, setMode: setMode, swapVariant: swapVariant, zp: zp, state: function () { return { X: X.slice(), mode: mode, scene: sIdx, k: zoomed.k, cur: cur, blink: bk }; } };
  }

  Array.prototype.forEach.call(document.querySelectorAll('.fc[data-exp]'), function (root) {
    var id = root.getAttribute('data-exp'), M = window.MODISP_EXP && window.MODISP_EXP[id];
    if (M) mount(root, M, id);
  });
})();
