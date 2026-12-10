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
    var pro = group('Profile and opcodes');
    var hs = m ? m.hueSatMap1 : null, lk = m ? m.lookTable : null, tc = m && m.toneCurve;
    if (hs) row(pro, 'HueSatMap', hs.hues + ' × ' + hs.sats + ' × ' + hs.vals, (m.hueSatMap2 ? '2 tables' : '') + (m.hueSatMap2 && m.hueSatEncoding ? ', ' : '') + (m.hueSatEncoding ? 'sRGB gamma' : '') || null);
    else if (!m) { var hd = fv(fm, 'hue_sat_map.dims'); if (hd && hd !== 'none') row(pro, 'HueSatMap', hd.replace(/,.*$/, '')); }
    if (lk) row(pro, 'LookTable', lk.hues + ' × ' + lk.sats + ' × ' + lk.vals, m.lookTableEncoding ? 'sRGB gamma' : null);
    else if (!m) { var ld = fv(fm, 'profile_lut.dims'); if (ld && ld !== 'none') row(pro, 'LookTable', ld.replace(/,.*$/, '')); }
    if (tc && tc.length >= 4) row(pro, 'ToneCurve', (tc.length >> 1) + ' points');
    if (m && m.pgtm) row(pro, 'GainTableMap', m.pgtm.pointsV + ' × ' + m.pgtm.pointsH + ' × ' + m.pgtm.pointsN);
    else if (!m && fm && fm.pgtm) row(pro, 'GainTableMap', fm.pgtm);
    if (m && m.rgbTables && m.rgbTables.tables) row(pro, 'RGBTables', m.rgbTables.tables.length + (m.rgbTables.tables.length === 1 ? ' table' : ' tables'));
    var ops = fm && fm.opcodes;
    [[1, 'OpcodeList1'], [2, 'OpcodeList2'], [3, 'OpcodeList3']].forEach(function (p) {
      var l = ops && ops[p[0]];
      if (l && l.length) pro.blocks.push(chips(p[1] + ' (' + l.length + ')', l.map(function (o) { return (o.name || 'Opcode') + (o.optional ? ' (optional)' : ''); }), true));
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
