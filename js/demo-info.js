/* Demo "Information" view: read-only facts about the open DNG, as compact titled groups. Only tags the file has are shown.
   MODISP.demoInfo.render(el, ctx): ctx = { meta: fileMeta, dng: raw DNG tags, file: { name, size } }.
   Every field is optional; render rebuilds el from scratch, so it can run on every scene change. */
(function (global) {
  'use strict';
  var MODISP = global.MODISP = global.MODISP || {};

  var CFA_LETTER = { 0: 'R', 1: 'G', 2: 'B', 3: 'C', 4: 'M', 5: 'Y', 6: 'W' };
  var LIGHT = { 1: 'Daylight', 2: 'Fluorescent', 3: 'Tungsten', 4: 'Flash', 9: 'Fine weather', 10: 'Cloudy', 11: 'Shade', 12: 'Daylight fluorescent',
    13: 'Day white fluorescent', 14: 'Cool white fluorescent', 15: 'White fluorescent', 17: 'A (2856 K)', 18: 'B (4874 K)', 19: 'C (6774 K)', 20: 'D55 (5503 K)', 21: 'D65 (6504 K)', 22: 'D75 (7504 K)', 23: 'D50 (5003 K)',
    24: 'ISO studio tungsten', 255: 'Other' };
  var PREDICTOR = { 2: 'Horizontal difference', 3: 'Floating point' };
  var ORIENT = { 1: 'Normal', 2: 'Mirrored', 3: 'Rotated 180', 4: 'Flipped vertically', 5: 'Transposed', 6: 'Rotated 90 CW', 7: 'Transversed', 8: 'Rotated 90 CCW' };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function has(v) { return v != null && !(typeof v === 'number' && !isFinite(v)) && !(typeof v === 'string' && !v.trim()) && !(v.length === 0); }
  function arr(v) { return v == null ? null : (typeof v.length === 'number' && typeof v !== 'string') ? Array.prototype.slice.call(v) : [v]; }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? (Number.isInteger(v) ? String(v) : v.toFixed(d == null ? 3 : d)) : String(v); }
  function list(v, d) { var a = arr(v); if (!a || !a.length) return null; var u = a.filter(function (x, i) { return a.indexOf(x) === i; }); return (u.length === 1 && a.length > 1 ? num(u[0], d) : a.map(function (x) { return num(x, d); }).join(' ')); }
  function bytes(n) { return !(n > 0) ? null : n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function dims(w, h) { return has(w) && has(h) ? w + ' × ' + h : null; }
  function fv(fm, key) { var f = fm && fm.fields && fm.fields[key]; return f && f.value != null ? f.value : null; }

  /** Build the group list as plain data, then draw it. */
  function collect(ctx) {
    ctx = ctx || {};
    var fm = ctx.meta || ctx.fileMeta || null, m = ctx.dng || ctx.raw || null, file = ctx.file || {};
    var g = [];
    function group(title) { var o = { title: title, rows: [], blocks: [] }; g.push(o); return o; }
    function row(o, label, val, extra) { if (has(val) || (val && val.nodeType)) o.rows.push({ label: label, value: val, extra: extra || null }); }

    /* ---- Camera and file */
    var cam = group('Camera and file');
    var model = (m && (m.uniqueModel || ((m.make || '') + ' ' + (m.model || '')).trim())) || (fm && fm.model) || '';
    row(cam, 'Camera', model);
    row(cam, 'File', file.name || (fm && fm.name), bytes(file.size || file.bytes || (fm && fm.bytes)));
    row(cam, 'DNG version', (m && m.dngVersion) || (fm && fm.dngVersion));
    row(cam, 'Profile', m && m.profileName);
    var ori = m ? m.orientation : null; if (ori == null && fm) { var of = fv(fm, 'orientation_flip.orientation'); ori = of ? parseInt(of, 10) : null; }
    row(cam, 'Orientation', has(ori) ? ORIENT[ori] ? ORIENT[ori] : String(ori) : null, has(ori) && ORIENT[ori] ? 'EXIF ' + ori : null);

    /* ---- Sensor */
    var sen = group('Sensor');
    var cfa = cfaBlock(m, fm); if (cfa) sen.blocks.push(cfa);
    var rawSize = m ? dims(m.width, m.height) : null; if (!rawSize && fm) rawSize = fv(fm, 'raw_cfa.size');
    var A = m && m.active, aa = A ? [A.t, A.l, A.b, A.r] : fv(fm, 'default_crop.active_area');
    var actSize = aa && aa.length === 4 ? dims(aa[3] - aa[1], aa[2] - aa[0]) : null;
    if (actSize && rawSize && actSize !== rawSize) { row(sen, 'Raw size', rawSize); row(sen, 'Active area', actSize, aa[1] || aa[0] ? 'at ' + aa[1] + ', ' + aa[0] : null); }
    else row(sen, 'Image size', actSize || rawSize);
    var co = (m && m.cropOrigin) || fv(fm, 'default_crop.default_crop_origin'), cs = (m && m.cropSize) || fv(fm, 'default_crop.default_crop_size');
    if (cs && cs.length === 2 && cs[0] > 0 && cs[1] > 0 && (m ? m.cropSize : true)) row(sen, 'Default crop', dims(+cs[0], +cs[1]), co && (co[0] || co[1]) ? 'at ' + num(+co[0], 0) + ', ' + num(+co[1], 0) : null);
    var bps = m ? m.bps : null; if (bps == null && fm) bps = parseInt(fv(fm, 'raw_cfa.bits'), 10) || null;
    var bits = m ? bps + '-bit' + (m.sampleFormat === 3 ? ' float' : '') : fv(fm, 'raw_cfa.bits');
    row(sen, 'Bit depth', has(bps) ? bits : null);
    row(sen, 'Black level', list((m && m.blackLevel) || fv(fm, 'linearization.black_level'), 1));
    var wl = (m && m.whiteLevel) || fv(fm, 'linearization.white_level');
    row(sen, 'White level', list(wl, 0));
    var comp = fv(fm, 'raw_cfa.compression'); row(sen, 'Compression', comp);
    if (m) {
      if (m.predictor > 1) row(sen, 'Predictor', PREDICTOR[m.predictor] || String(m.predictor));
      if (m.spp > 1 && !m.isCFA) row(sen, 'Samples per pixel', String(m.spp));
      if (m.blackRepeat && (m.blackRepeat[0] > 1 || m.blackRepeat[1] > 1)) row(sen, 'Black level pattern', m.blackRepeat[1] + ' × ' + m.blackRepeat[0] + ' repeat');
      if (has(m.blackDeltaH) || has(m.blackDeltaV)) row(sen, 'Black level deltas', [has(m.blackDeltaH) ? 'per column' : '', has(m.blackDeltaV) ? 'per row' : ''].filter(Boolean).join(', '));
      var lt = arr(m.linearizationTable); if (lt && lt.length) row(sen, 'Linearization', lt.length + '-entry table');
      var ds = arr(m.defaultScale); if (ds && ds.length === 2 && (Math.abs(ds[0] - 1) > 1e-6 || Math.abs(ds[1] - 1) > 1e-6)) row(sen, 'Default scale', num(ds[0], 3) + ' × ' + num(ds[1], 3), 'non-square pixels');
    }

    /* ---- Colour */
    var col = group('Colour');
    var il = []; if (m) [m.calibrationIlluminant1, m.calibrationIlluminant2, m.calibrationIlluminant3].forEach(function (c, i) { if (c != null) il.push((il.length ? '' : '') + (LIGHT[c] || 'Code ' + c)); });
    if (il.length) row(col, il.length > 1 ? 'Illuminants' : 'Illuminant', il.join('  ·  '));
    var asn = arr(m ? m.asShotNeutral : fv(fm, 'white_balance.as_shot_neutral'));
    if (asn && asn.length >= 3) row(col, 'As-shot neutral', neutral(asn));
    var wxy = fv(fm, 'white_balance.xy'), wt = fv(fm, 'white_balance.temperature'), wti = fv(fm, 'white_balance.tint');
    if (wt != null) row(col, 'As-shot white', Math.round(wt) + ' K' + (wti != null ? ', tint ' + (wti > 0 ? '+' : '') + Math.round(wti) : ''), wxy && wxy.length === 2 ? 'xy ' + (+wxy[0]).toFixed(3) + ' ' + (+wxy[1]).toFixed(3) : null);
    var ab = m && arr(m.analogBalance); if (ab && ab.length && ab.some(function (x) { return Math.abs(x - 1) > 1e-6; })) row(col, 'Analog balance', list(ab, 3));
    if (m && m.colorimetricReference != null) row(col, 'Reference', m.colorimetricReference === 1 ? 'Output-referred' : 'Scene-referred');
    if (m && m.defaultBlackRender != null) row(col, 'Default black render', m.defaultBlackRender === 1 ? 'None' : 'Auto');
    if (m && has(m.shadowScale) && Math.abs(m.shadowScale - 1) > 1e-6) row(col, 'Shadow scale', num(m.shadowScale, 3));
    row(col, 'Camera calibration signature', m && m.cameraCalibrationSignature);
    row(col, 'Profile calibration signature', m && m.profileCalibrationSignature);
    if (m && has(m.baselineExposure) || (m && m.baselineExposureOffset)) {
      var be = m.baselineExposure || 0, bo = m.baselineExposureOffset || 0;
      if (be || bo || m.baselineExposure != null) row(col, 'Baseline exposure', (be > 0 ? '+' : '') + be.toFixed(2) + ' EV', bo ? 'offset ' + (bo > 0 ? '+' : '') + bo.toFixed(2) : null);
    }
    var tags = [];
    if (m) {
      [['ColorMatrix1', m.colorMatrix1], ['ColorMatrix2', m.colorMatrix2], ['ColorMatrix3', m.colorMatrix3], ['ForwardMatrix1', m.forwardMatrix1], ['ForwardMatrix2', m.forwardMatrix2],
        ['ForwardMatrix3', m.forwardMatrix3], ['CameraCalibration1', m.cameraCalibration1], ['CameraCalibration2', m.cameraCalibration2], ['CameraCalibration3', m.cameraCalibration3],
        ['ReductionMatrix1', m.reductionMatrix1], ['ReductionMatrix2', m.reductionMatrix2], ['AnalogBalance', m.analogBalance]].forEach(function (t) { if (t[1] && t[1].length) tags.push(t[0]); });
    }
    if (tags.length) col.blocks.push(chips('Matrices in file', tags));

    /* ---- Profile data (look and tone) */
    var pro = group('Profile');
    var hs = m ? m.hueSatMap1 : null, lk = m ? m.lookTable : null, tc = m && m.toneCurve;
    if (hs) row(pro, 'HueSatMap', hs.hues + ' × ' + hs.sats + ' × ' + hs.vals, (m.hueSatMap2 ? '2 tables' : '') + (m.hueSatMap2 && m.hueSatEncoding ? ', ' : '') + (m.hueSatEncoding ? 'sRGB gamma' : '') || null);
    else if (!m) { var hd = fv(fm, 'hue_sat_map.dims'); if (hd && hd !== 'none') row(pro, 'HueSatMap', hd.replace(/,.*$/, '')); }
    if (lk) row(pro, 'LookTable', lk.hues + ' × ' + lk.sats + ' × ' + lk.vals, m.lookTableEncoding ? 'sRGB gamma' : null);
    else if (!m) { var ld = fv(fm, 'profile_lut.dims'); if (ld && ld !== 'none') row(pro, 'LookTable', ld.replace(/,.*$/, '')); }
    if (tc && tc.length >= 4) row(pro, 'ToneCurve', (tc.length >> 1) + ' points');
    if (m && m.pgtm) row(pro, 'GainTableMap', m.pgtm.pointsV + ' × ' + m.pgtm.pointsH + ' × ' + m.pgtm.pointsN);
    else if (!m && fm && fm.pgtm) row(pro, 'GainTableMap', fm.pgtm);
    if (m && m.rgbTables && m.rgbTables.tables) row(pro, 'RGBTables', m.rgbTables.tables.length + (m.rgbTables.tables.length === 1 ? ' table' : ' tables'));
    /* ---- Opcodes: one entry per opcode, with a sentence and, where it helps, a picture of what it does */
    var ops = fm && fm.opcodes, opg = group('Opcodes');
    [[1, 'OpcodeList1, before linearization (stage 1)'], [2, 'OpcodeList2, after linearization (stage 3)'], [3, 'OpcodeList3, after demosaicing (stage 5)']].forEach(function (p) {
      var l = ops && ops[p[0]];
      if (l && l.length) opg.blocks.push(opList(p[1], l, m));
    });
    /* ---- This render: what the demo did with the file */
    var rn = group('This render');
    var inf = fm && fm.info;
    if (inf) { row(rn, 'Rendered at', inf.rendered); if (inf.decodeMs > 0) row(rn, 'Decode time', Math.round(inf.decodeMs) + ' ms'); }
    var wr = fm && fm.warnings; if (wr && wr.length) rn.blocks.push(chips('Warnings', wr.map(String), true));
    if (fm && fm.preview) row(rn, 'Note', 'Only the embedded preview could be decoded');
    return g.filter(function (x) { return x.rows.length || x.blocks.length; });
  }

  /* ---- pieces */
  function cfaBlock(m, fm) {
    if (m && !m.isCFA) return null;
    var pat = m && arr(m.cfaPattern); if (!pat || !pat.length) return null;
    var rep = (m.cfaRepeat && m.cfaRepeat.length === 2) ? [m.cfaRepeat[0] | 0, m.cfaRepeat[1] | 0] : [2, 2];
    if (!(rep[0] > 0 && rep[1] > 0) || rep[0] * rep[1] !== pat.length) { var s = Math.round(Math.sqrt(pat.length)); rep = [s, s]; }
    var pc = arr(m.cfaPlaneColor) || [0, 1, 2];
    var letters = pat.map(function (i) { var c = pc[i]; return CFA_LETTER[c != null ? c : i] || '?'; });
    var box = el('div', 'di-cfa'), grid = el('div', 'di-cfa__grid' + (rep[1] > 3 ? ' is-big' : ''));
    grid.style.setProperty('--di-cols', rep[1]);
    grid.setAttribute('role', 'img');
    var name = letters.length <= 4 ? letters.join('') : (rep[0] === 6 && rep[1] === 6 ? 'X-Trans' : 'Mosaic');
    grid.setAttribute('aria-label', 'CFA pattern ' + name + ', ' + rep[1] + ' by ' + rep[0] + ' repeat');
    letters.forEach(function (L) { grid.appendChild(el('span', 'di-cfa__cell di-c-' + L, L)); });
    box.appendChild(grid);
    var cap = el('div', 'di-cfa__cap');
    cap.appendChild(el('span', 'di-cfa__name', name));
    cap.appendChild(el('span', 'di-cfa__sub', rep[1] + ' × ' + rep[0] + ' repeat'));
    box.appendChild(cap);
    return box;
  }

  function neutral(a) {
    var box = el('span', 'di-neutral'), mx = Math.max(a[0], a[1], a[2]) || 1;
    var sw = el('span', 'di-neutral__sw');
    sw.style.background = 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(Math.max(0, Math.min(1, a[i] / mx)) * 255); }).join(',') + ')';
    sw.setAttribute('aria-hidden', 'true');
    box.appendChild(sw); box.appendChild(el('span', null, [0, 1, 2].map(function (i) { return (+a[i]).toFixed(3); }).join(' ')));
    return box;
  }

  /* ---- opcodes */
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }
  // image size the opcode coordinates refer to: the active area, else the raw size
  function frame(m) {
    var A = m && m.active; if (A && A.r > A.l && A.b > A.t) return [A.r - A.l, A.b - A.t];
    return m && m.width > 0 && m.height > 0 ? [m.width, m.height] : [3, 2];
  }
  function rFar(W, H, cx, cy) { var X = cx * W, Y = cy * H; return Math.max(Math.hypot(X, Y), Math.hypot(W - X, Y), Math.hypot(X, H - Y), Math.hypot(W - X, H - Y)) || 1; }
  function poly(kr, x) { var p = 0; for (var j = kr.length - 1; j >= 0; j--) p = kr[j] + x * p; return p; }
  function warpRatio(set, rec) { var lo = set.valid ? set.valid[0] : 0, hi = set.valid ? set.valid[1] : 1; return function (r) { var v = poly(set.kr, Math.min(hi, Math.max(lo, r))); return rec ? 1 / v : v; }; }
  function px(v) { return v < 10 ? v.toFixed(1) : String(Math.round(v)); }
  var RAMP = [[28, 40, 84], [56, 140, 150], [240, 226, 150]];
  function ramp(t) { t = Math.min(1, Math.max(0, t)); var a = t < 0.5 ? RAMP[0] : RAMP[1], b = t < 0.5 ? RAMP[1] : RAMP[2], f = t < 0.5 ? t * 2 : (t - 0.5) * 2; return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * f); }); }
  /** Heat map of gain(u, v) over the frame (u, v in 0..1), with the range under it. */
  function heat(W, H, gain) {
    var cw = 96, ch = Math.max(24, Math.round(96 * H / W)), c = document.createElement('canvas'); c.width = cw; c.height = ch; c.className = 'di-op__heat';
    var g = new Float32Array(cw * ch), lo = Infinity, hi = -Infinity;
    for (var y = 0; y < ch; y++) for (var x = 0; x < cw; x++) { var v = gain((x + 0.5) / cw, (y + 0.5) / ch); g[y * cw + x] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
    var cx = c.getContext('2d'), im = cx.createImageData(cw, ch);
    for (var i = 0; i < g.length; i++) { var col = ramp(hi - lo > 1e-6 ? (g[i] - lo) / (hi - lo) : 0.5); im.data[4 * i] = col[0]; im.data[4 * i + 1] = col[1]; im.data[4 * i + 2] = col[2]; im.data[4 * i + 3] = 255; }
    cx.putImageData(im, 0, 0);
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Gain over the frame, from ' + lo.toFixed(2) + ' to ' + hi.toFixed(2));
    var f = el('figure', 'di-op__fig'); f.appendChild(c);
    var leg = el('figcaption', 'di-op__leg'); var sw = el('span', 'di-op__ramp'); leg.appendChild(el('span', null, '×' + lo.toFixed(2))); leg.appendChild(sw); leg.appendChild(el('span', null, '×' + hi.toFixed(2)));
    f.appendChild(leg); return { fig: f, lo: lo, hi: hi };
  }
  /** The warp drawn as the grid it samples from: straight lines in the output come from these curves in the camera image. */
  function warpFig(p, W, H) {
    var sets = p.sets, rmax = rFar(W, H, p.cx, p.cy), N = 101, disp = sets.map(function (st) {
      var f = warpRatio(st, p.reciprocal), mx = 0; for (var i = 0; i < N; i++) { var r = i / (N - 1); mx = Math.max(mx, Math.abs(r * (f(r) - 1))); } return mx * rmax; });
    var main = sets[Math.min(1, sets.length - 1)], f = warpRatio(main, p.reciprocal), dmax = disp[Math.min(1, sets.length - 1)];
    var ex = dmax > 0.05 ? Math.max(1, Math.round(0.06 * rmax / dmax)) : 1;
    var SW = 240, SH = Math.round(240 * H / W), X = p.cx * W, Y = p.cy * H;
    var svg = svgEl('svg', { viewBox: '-6 -6 ' + (SW + 12) + ' ' + (SH + 12), class: 'di-op__warp', role: 'img', 'aria-label': 'Lens distortion grid' });
    function pt(u, v) { var dx = u * W - X, dy = v * H - Y, r = Math.hypot(dx, dy) / rmax, k = 1 + (f(r) - 1) * ex; return ((X + dx * k) / W * SW).toFixed(1) + ',' + ((Y + dy * k) / H * SH).toFixed(1); }
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: SW, height: SH, class: 'di-op__frame' }));
    for (var a = 0; a <= 8; a++) {
      var vl = [], hl = [];
      for (var b = 0; b <= 24; b++) { vl.push(pt(a / 8, b / 24)); hl.push(pt(b / 24, a / 8)); }
      svg.appendChild(svgEl('polyline', { points: vl.join(' '), class: 'di-op__grid' }));
      svg.appendChild(svgEl('polyline', { points: hl.join(' '), class: 'di-op__grid' }));
    }
    var fig = el('figure', 'di-op__fig'); fig.appendChild(svg);
    if (ex > 1) fig.appendChild(el('figcaption', 'di-op__leg', 'Distortion drawn ' + ex + ' times larger'));
    var spread = sets.length >= 3 ? Math.abs(disp[0] - disp[2]) : 0;
    return { fig: dmax >= 0.5 ? fig : null, dmax: Math.max.apply(null, disp), spread: spread, planes: sets.length };
  }
  var SAY = {
    WarpRectilinear: 'Corrects lens distortion by moving pixels along lines from the optical centre.',
    WarpRectilinear2: 'Corrects lens distortion by moving pixels along lines from the optical centre.',
    WarpFisheye: 'Maps a fisheye lens image to a rectilinear one.',
    FixVignetteRadial: 'Brightens the image towards the edges to undo lens vignetting.',
    GainMap: 'Multiplies each pixel by a smoothly varying gain, usually to flatten lens shading.',
    FixBadPixelsConstant: 'Replaces pixels the camera marked as defective with an average of their neighbours.',
    FixBadPixelsList: 'Replaces a listed set of defective pixels with an average of their neighbours.',
    TrimBounds: 'Trims the image to a smaller rectangle.',
    MapTable: 'Remaps pixel values through a lookup table.',
    MapPolynomial: 'Remaps pixel values through a polynomial.',
    DeltaPerRow: 'Adds a per-row offset, for example to remove banding.', DeltaPerColumn: 'Adds a per-column offset, for example to remove banding.',
    ScalePerRow: 'Scales each row by its own factor.', ScalePerColumn: 'Scales each column by its own factor.'
  };
  function opList(label, list, m) {
    var b = el('div', 'di-ops'); b.appendChild(el('div', 'di-tags__label', label));
    var WH = frame(m), W = WH[0], H = WH[1];
    list.forEach(function (o) {
      var row = el('div', 'di-op'), head = el('div', 'di-op__head');
      head.appendChild(el('span', 'di-chip', o.name || 'Opcode'));
      if (o.applied === false) head.appendChild(el('span', 'di-note', 'not applied here'));
      row.appendChild(head);
      var say = [SAY[o.name] || ''], fig = null, p = o.params;
      try {
        if (p && (o.name === 'WarpRectilinear' || o.name === 'WarpRectilinear2') && p.sets && p.sets.length) {
          var w = warpFig(p, W, H); fig = w.fig;
          if (w.dmax < 0.05) say.push('In this file it moves pixels by less than 0.1 px, too little to see.');
          else if (w.dmax < 0.5) say.push('In this file it moves pixels by at most ' + px(w.dmax) + ' px, too little to see.');
          else say.push('In this file it moves pixels by up to ' + px(w.dmax) + ' px at the edges.');
          if (w.planes >= 3 && w.spread >= 0.5) say.push('Red and blue move by different amounts (up to ' + px(w.spread) + ' px apart), which removes colour fringes.');
        } else if (p && o.name === 'FixVignetteRadial' && p.k) {
          var rm = rFar(W, H, p.cx, p.cy), h = heat(W, H, function (u, v) { var r2 = (Math.pow(u * W - p.cx * W, 2) + Math.pow(v * H - p.cy * H, 2)) / (rm * rm); return 1 + r2 * (p.k[0] + r2 * (p.k[1] + r2 * (p.k[2] + r2 * (p.k[3] + r2 * p.k[4])))); });
          fig = h.fig; say.push('In this file the corners get up to ' + Math.round((h.hi - 1) * 100) + '% brighter.');
        } else if (p && o.name === 'GainMap' && p.gains && p.pointsV > 0 && p.pointsH > 0) {
          var a = p.area || {}, aT = (a.top || 0) / H, aL = (a.left || 0) / W, aB = a.bottom > 0 ? a.bottom / H : 1, aR = a.right > 0 ? a.right / W : 1, mp = p.mapPlanes || 1;
          var hg = heat(W, H, function (u, v) {
            var gv = ((v - aT) / Math.max(1e-6, aB - aT) - p.originV) / (p.spacingV || 1), gh = ((u - aL) / Math.max(1e-6, aR - aL) - p.originH) / (p.spacingH || 1);
            gv = Math.min(p.pointsV - 1, Math.max(0, gv)); gh = Math.min(p.pointsH - 1, Math.max(0, gh));
            var y0 = Math.floor(gv), x0 = Math.floor(gh), y1 = Math.min(p.pointsV - 1, y0 + 1), x1 = Math.min(p.pointsH - 1, x0 + 1), fy = gv - y0, fx = gh - x0;
            var G = function (yy, xx) { return p.gains[(yy * p.pointsH + xx) * mp]; };
            return (G(y0, x0) * (1 - fx) + G(y0, x1) * fx) * (1 - fy) + (G(y1, x0) * (1 - fx) + G(y1, x1) * fx) * fy;
          });
          fig = hg.fig;
          var who = a.rowPitch === 2 && a.colPitch === 2 && m && m.isCFA ? ' on the ' + cfaName(m, a.top, a.left) + ' samples' : '';
          say.push('In this file the gain runs from ×' + hg.lo.toFixed(2) + ' to ×' + hg.hi.toFixed(2) + who + '.');
        } else if (p && o.name === 'FixBadPixelsList') {
          say.push('This file lists ' + p.points.length + ' pixel' + (p.points.length === 1 ? '' : 's') + (p.rects.length ? ' and ' + p.rects.length + ' rectangle' + (p.rects.length === 1 ? '' : 's') : '') + '.');
        } else if (p && o.name === 'FixBadPixelsConstant') {
          say.push('Pixels with the value ' + p.constant + ' are treated as defective.');
        }
      } catch (e) { fig = null; }
      row.appendChild(el('p', 'di-op__say', say.filter(Boolean).join(' ')));
      if (fig) row.appendChild(fig);
      b.appendChild(row);
    });
    return b;
  }
  function cfaName(m, top, left) {
    var pat = arr(m.cfaPattern), rep = m.cfaRepeat && m.cfaRepeat.length === 2 ? m.cfaRepeat : [2, 2], pc = arr(m.cfaPlaneColor) || [0, 1, 2];
    if (!pat) return 'matching';
    var A = m.active || { t: 0, l: 0 }, i = pat[((top + (A.t || 0)) % rep[0]) * rep[1] + ((left + (A.l || 0)) % rep[1])];
    return ({ R: 'red', G: 'green', B: 'blue' })[CFA_LETTER[pc[i] != null ? pc[i] : i]] || 'matching';
  }

  function chips(label, names, mono) {
    var b = el('div', 'di-tags'); b.appendChild(el('div', 'di-tags__label', label));
    var ul = el('ul', 'di-tags__list');
    names.forEach(function (n) { ul.appendChild(el('li', 'di-chip', n)); });
    b.appendChild(ul); return b;
  }

  function draw(host, groups) {
    groups.forEach(function (gr) {
      var s = el('section', 'di-group'); s.appendChild(el('h3', 'di-group__title', gr.title));
      gr.blocks.forEach(function (b) { if (b.classList.contains('di-cfa')) s.appendChild(b); });
      if (gr.rows.length) {
        var dl = el('dl', 'di-list');
        gr.rows.forEach(function (r) {
          dl.appendChild(el('dt', null, r.label));
          var dd = el('dd'); if (r.value && r.value.nodeType) dd.appendChild(r.value); else dd.appendChild(el('span', null, String(r.value)));
          if (r.extra) dd.appendChild(el('span', 'di-note', r.extra));
          dl.appendChild(dd);
        });
        s.appendChild(dl);
      }
      gr.blocks.forEach(function (b) { if (!b.classList.contains('di-cfa')) s.appendChild(b); });
      host.appendChild(s);
    });
  }

  function render(host, ctx) {
    if (!host) return;
    host.textContent = ''; host.classList.add('di');
    var groups = [];
    try { groups = collect(ctx); } catch (e) { groups = []; if (global.console) console.warn('demoInfo:', e); }
    if (!groups.length) { host.appendChild(el('p', 'di-empty', 'No file information yet. Open a DNG to see it here.')); return; }
    draw(host, groups);
  }

  MODISP.demoInfo = { render: render };
})(window);
