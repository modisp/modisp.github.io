/* Demo. Mirrors the advanced demo: scene row on top, viewer over the stage strip on the left, metadata panel on the
   right. Side A is the live WebGL render of the file, side B a pre-rendered baseline. The panel is built from the
   editor's schema and edits through the editor's store; the two advanced editors are the editor's own scripts mounted
   in the panel. A short tour moves the controls by itself until the first interaction. */
(function () {
  'use strict';
  var NS = window.MODISP = window.MODISP || {};
  var D = window.MODISP_SCENES, STAGES = (window.MODISP_STAGES || { stages: [] }).stages;
  // an unnumbered first cell: the values stored in the file, before stage 1, to compare with what the opcodes and linearization do
  STAGES = [{ n: 0, raw: true, name: 'Raw', short: 'Raw', role: 'The sensor values as stored in the file, before any processing.', lib: 'raw_cfa', editor: 'Raw CFA' }].concat(STAGES);
  /** 'Stage 3' or 'Raw' (lower: 'stage 3' or 'raw'). */
  function stLab(s, lower) { return s.raw ? (lower ? 'raw' : 'Raw') : (lower ? 'stage ' : 'Stage ') + s.n; }
  var section = document.getElementById('demo'), frame = document.getElementById('demo-frame'), after = document.getElementById('demo-after');
  if (!frame || !D || !NS.live || !NS.kit) return;
  var L = NS.live, K = NS.kit, el = K.el, clamp = K.clamp, icon = K.icon;
  var FINAL = STAGES.length - 1;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var mqT = matchMedia('(max-width: 1023px)'), mqS = matchMedia('(max-width: 639px)');
  var editorBase = window.MODISP_EDITOR_URL || 'editor/index.html';
  var KEY_T = 'white_balance.temperature', KEY_TINT = 'white_balance.tint', KEY_XY = 'white_balance.xy', KEY_E = 'exposure_curve.exposure', KEY_SH = 'exposure_curve.shadows';
  var MODES = ['off', 'split', 'side', 'diff'];

  /** Count a result dropped because a newer scene or file was requested after it started. */
  function stale() { S.stale++; frame.setAttribute('data-stale', S.stale); }
  var live = el('p', 'sr-only'); live.setAttribute('aria-live', 'polite'); document.body.appendChild(live);
  function announce(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }

  var S = {
    scene: 0, stage: FINAL, file: null, up: -1, fileModel: '', state: 'idle', started: false, queued: false, tok: 0, applied: 0, stale: 0, applies: 0, replays: 0, failKind: '',
    cmp: 'off', rid: 'rawpy', split: 0.5, vGamma: true, vOrient: true, vCfa: false, noop: {}, prevStage: FINAL, adv: null, panelOpen: true, more: false, collapsed: {}, tab: 'meta'
  };

  /* ---------------------------------------------------------------- visibility gate
     The demo only runs while a visitor can see it. `act.on` is true when at least a fifth of the frame (or half the window)
     is in view and the tab is visible. While it is false there is no render, thumbnail pass, auto-play frame or cursor shadow frame,
     the cursor sprites are paused (CSS, `.is-away` on the section), and pending work is remembered (S.dirty, backend._thumbDirty)
     and done on return. The viewer scripts load only when the section is within 400px of the window. */
  var act = { near: false, view: false, hidden: document.hidden, force: false, on: false };

  /* ---------------------------------------------------------------- skeleton */
  frame.textContent = '';
  frame.setAttribute('role', 'group'); frame.setAttribute('aria-label', 'MOD-ISP demo');

  /* scene row */
  var scenesRow = el('div', 'd-scenes');
  var sLabel = el('span', 'd-scenes__label', 'Choose a DNG'); sLabel.id = 'demo-samples-label';
  var thumbsEl = el('div', 'd-thumbs'); thumbsEl.setAttribute('role', 'radiogroup'); thumbsEl.setAttribute('aria-labelledby', 'demo-samples-label');
  var tiles = D.scenes.map(function (s, i) {
    var b = el('button', 'd-thumb'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', s.label); b.setAttribute('data-tip', s.label);
    var im = el('img'); im.alt = ''; im.width = 160; im.height = 107; im.decoding = 'async'; im.src = s.thumb; b.appendChild(im); b.appendChild(el('span', 'd-thumb__bar')); b.appendChild(el('span', 'd-thumb__tick'));
    b.addEventListener('click', function () { openScene(i, true); revealThumb(i, true); });
    thumbsEl.appendChild(b); return b;
  });
  K.roving(tiles, function (j) { openScene(j, true); }, { horizontalOnly: true });
  /* No camera in the phone pickers, since a camera never records a DNG. Browsers have no flag for that; the menu follows `accept`
     (there is no `capture` attribute). iOS offers Take Photo for any image type and counts .dng as one, so on iOS the only accepted
     type is a generic binary one: the Files picker opens directly and any .dng in it can be chosen. Chrome on Android adds its
     camera entry to the generic chooser it shows for several types, while one specific image type opens the system photo
     picker (with Browse for Files). Desktop pickers filter by extension. The name is checked on open. */
  var UA = navigator.userAgent || '', isIOS = /iPad|iPhone|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), isAndroid = /Android/i.test(UA);
  var fileIn = el('input'); fileIn.type = 'file'; fileIn.hidden = true;
  fileIn.accept = isIOS ? 'application/octet-stream' : isAndroid ? 'image/x-adobe-dng' : '.dng,.DNG,image/x-adobe-dng';
  var upWrap = el('div', 'd-up'), up = el('button', 'd-up__btn'); up.type = 'button';
  var upNote = el('span', 'sr-only', 'Opens a DNG from your computer. The file stays in this browser.'); upNote.id = 'demo-up-note'; up.setAttribute('aria-describedby', 'demo-up-note');
  up.appendChild(icon('upload')); var mqUp = matchMedia('(pointer: coarse), (max-width: 700px)'), UP_IDLE = function () { return mqUp.matches ? 'Upload DNG' : 'Try your own DNG'; };
  var upLabel = el('span', 'd-up__label', UP_IDLE()); up.appendChild(upLabel);
  var upX = el('button', 'd-up__x'); upX.type = 'button'; upX.setAttribute('aria-label', 'Close your file and return to the samples'); upX.appendChild(icon('close')); upX.hidden = true;
  upWrap.appendChild(up); upWrap.appendChild(upX); upWrap.appendChild(upNote);
  var sSep = el('span', 'd-scenes__sep'); sSep.setAttribute('aria-hidden', 'true');
  /* desktop: arrow buttons either side of the sideways-scrolling thumbnails (touch layouts swipe instead) */
  var thPrev = el('button', 'd-nav d-thnav d-thnav--prev'); thPrev.type = 'button'; thPrev.setAttribute('aria-label', 'Earlier samples'); thPrev.appendChild(icon('chevL'));
  var thNext = el('button', 'd-nav d-thnav d-thnav--next'); thNext.type = 'button'; thNext.setAttribute('aria-label', 'More samples'); thNext.appendChild(icon('chevR'));
  scenesRow.appendChild(sLabel); scenesRow.appendChild(upWrap); scenesRow.appendChild(sSep); scenesRow.appendChild(thPrev); scenesRow.appendChild(thumbsEl); scenesRow.appendChild(thNext); scenesRow.appendChild(el('span', 'd-scenes__fill')); scenesRow.appendChild(fileIn);

  /* viewer */
  var view = el('div', 'd-view'); view.tabIndex = 0; view.setAttribute('role', 'group');
  view.setAttribute('aria-label', 'Image viewer'); view.setAttribute('aria-keyshortcuts', 'C + - 0 1');
  var paneA = el('div', 'd-pane'), zA = el('div', 'd-zoomer'), ghost = el('canvas', 'd-ghost'), canvas = el('canvas', 'd-live');
  ghost.hidden = true; ghost.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Rendered image of the selected pipeline stage'); canvas.hidden = true;
  var imgA = el('img'); imgA.alt = ''; imgA.draggable = false; imgA.hidden = true;
  zA.appendChild(canvas); zA.appendChild(ghost); zA.appendChild(imgA); paneA.appendChild(zA);
  var paneB = el('div', 'd-pane'), zB = el('div', 'd-zoomer'), imgB = el('img'), diffCv = el('canvas');
  imgB.alt = ''; imgB.draggable = false; diffCv.hidden = true; diffCv.setAttribute('role', 'img'); diffCv.setAttribute('aria-label', 'Difference between the two renders');
  zB.appendChild(imgB); zB.appendChild(diffCv); paneB.appendChild(zB); paneB.hidden = true;
  var labA = el('div', 'd-label d-label--a', 'MOD-ISP'), labB = el('div', 'd-label d-label--b');
  paneA.appendChild(labA); paneB.appendChild(labB); labA.hidden = true;
  // the baselines are stored downsampled, so past their own size the browser enlarges them and they look softer than the live render
  var labZ = el('div', 'd-label d-label--b d-label--note'); labZ.hidden = true; paneB.appendChild(labZ);
  var divider = el('div', 'd-divider'); divider.tabIndex = 0; divider.setAttribute('role', 'slider'); divider.setAttribute('aria-label', 'Comparison divider');
  divider.setAttribute('aria-valuemin', '0'); divider.setAttribute('aria-valuemax', '100'); divider.hidden = true;
  divider.innerHTML = '<span class="d-grip"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 7l-5 5 5 5"/><path d="M14 7l5 5-5 5"/></svg></span>';

  var stateBox = el('div', 'd-state');
  var cmpBtn = el('button', 'hud-btn hud-surface d-cmp'); cmpBtn.type = 'button'; cmpBtn.setAttribute('aria-pressed', 'false'); cmpBtn.setAttribute('aria-keyshortcuts', 'C');
  var cmpIcon = icon('split'), cmpIconX = icon('close'), cmpText = el('span', null, 'Compare with other ISPs'); cmpIconX.style.display = 'none'; cmpBtn.appendChild(cmpIcon); cmpBtn.appendChild(cmpIconX); cmpBtn.appendChild(cmpText); cmpBtn.setAttribute('aria-label', 'Compare with other ISPs');
  var chip = el('div', 'chip-read hud-surface d-chip'), chipText = el('span', null, ''); chip.appendChild(chipText);
  var dropEl = el('div', 'd-drop'); dropEl.innerHTML = '<div class="d-drop__box"><strong>Drop a DNG to render it</strong><span>Convert other raw formats to DNG with Adobe DNG Converter first.</span></div>';
  var errEl = el('div', 'd-err'); errEl.setAttribute('role', 'alert'); errEl.hidden = true;
  var errText = el('p'), errX = el('button', 'd-err__x'); errX.type = 'button'; errX.setAttribute('aria-label', 'Dismiss'); errX.appendChild(icon('close'));
  var errIc = icon('err'); errIc.setAttribute('class', 'd-err__ic'); errEl.appendChild(errIc); errEl.appendChild(errText); errEl.appendChild(errX);
  var reopen = el('button', 'd-reopen'); reopen.type = 'button'; reopen.setAttribute('aria-label', 'Show panel'); reopen.setAttribute('data-tip', 'Show panel'); reopen.setAttribute('aria-controls', 'demo-panel'); reopen.appendChild(icon('chevL')); reopen.appendChild(el('span', null, 'Metadata'));

  /* compare bars */
  var barR = el('div', 'd-bar d-bar--r hud-surface'), barM = el('div', 'd-bar d-bar--m hud-surface');
  barR.setAttribute('role', 'radiogroup'); barR.setAttribute('aria-label', 'Compare MOD-ISP with'); barR.hidden = true;
  barR.appendChild(el('span', 'd-bar__pre', 'MOD-ISP vs'));
  var rBtns = D.renderers.map(function (r, i) {
    var b = el('button', 'd-bar__btn'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.id = r.id; b.appendChild(el('span', null, r.label));
    b.addEventListener('click', function () { setRenderer(r.id, true); }); barR.appendChild(b); return b;
  });
  K.roving(rBtns, function (j) { setRenderer(D.renderers[j].id, true); }, { wrap: true });
  barM.setAttribute('role', 'radiogroup'); barM.setAttribute('aria-label', 'Comparison view'); barM.hidden = true;
  var mBtns = [['split', 'Split'], ['side', 'Side by side'], ['diff', 'Difference']].map(function (m) {
    var b = el('button', 'd-bar__btn', m[1]); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.mode = m[0];
    b.addEventListener('click', function () { setCompare(m[0], true); }); barM.appendChild(b); return b;
  });
  K.roving(mBtns, function (j) { setCompare(['split', 'side', 'diff'][j], true); }, { wrap: true });

  /* shown only when the open file is binned to fit this device; the tooltip says why (see updateRes) */
  var resChip = el('div', 'd-res hud-surface'); resChip.tabIndex = 0; resChip.setAttribute('role', 'note'); resChip.hidden = true;
  var resText = el('span'); resChip.appendChild(resText);
  [paneA, paneB, divider, stateBox, barR, barM, cmpBtn, chip, resChip, dropEl, errEl, reopen].forEach(function (n) { view.appendChild(n); });

  /* stage strip */
  var strip = el('div', 'd-strip'), sHead = el('div', 'd-strip__head');
  var sTitle = el('div', 'd-strip__title'); sTitle.setAttribute('aria-live', 'polite');
  var sNum = el('span', 'd-strip__num'), sName = el('span', 'd-strip__name'), sRole = el('p', 'd-strip__role'), sNote = el('span', 'd-strip__note');
  sTitle.appendChild(sNum); sTitle.appendChild(sName);
  var navBtns = el('div', 'd-strip__nav');
  var prevBtn = el('button', 'd-nav'); prevBtn.type = 'button'; prevBtn.setAttribute('aria-label', 'Earlier stages'); prevBtn.appendChild(icon('chevL'));
  var nextBtn = el('button', 'd-nav'); nextBtn.type = 'button'; nextBtn.setAttribute('aria-label', 'Later stages'); nextBtn.appendChild(icon('chevR'));
  navBtns.appendChild(prevBtn); navBtns.appendChild(nextBtn);
  sRole.appendChild(document.createTextNode('')); sRole.appendChild(sNote);
  /* what the strip is, for a first-time visitor: a heading and a one-line instruction (touch screens say "Tap") */
  var sLab = el('div', 'd-strip__label'), sLabT = el('span', 'd-strip__label-t', 'Stages of the ISP');
  sLabT.id = 'demo-strip-label'; sLab.appendChild(sLabT);
  sLab.appendChild(el('span', 'd-strip__hint', (matchMedia('(hover: none)').matches ? 'Tap' : 'Click') + ' one to see the image after it'));
  /* Gamma (16) and orientation (17) are display steps, and every earlier preview gets both so it looks like a photo. These two
     checkboxes turn that off for the stages before them: linear values as they are, or the image as stored, unrotated. */
  var sOpts = el('div', 'd-strip__opts');
  function viewOpt(txt, tip, key) {
    var lab = el('label', 'd-opt'), cb = el('input'); cb.type = 'checkbox'; cb.checked = !!S[key]; lab.setAttribute('data-tip', tip);
    lab.appendChild(cb); lab.appendChild(el('span', null, txt)); sOpts.appendChild(lab);
    cb.addEventListener('change', function () { S[key] = cb.checked; heatHide(); beginXfade(); scheduleRender(); });
    lab._cb = cb; return lab;
  }
  var optGamma = viewOpt('Apply gamma', 'Stages before 16 hold linear values. On, this preview is gamma encoded for display. Off, the linear values are shown as they are.', 'vGamma');
  var optOrient = viewOpt('Apply orientation', 'Stages before 17 are not rotated yet. On, this preview is rotated upright for display. Off, it is shown as stored.', 'vOrient');
  // stages 1 to 3 are a mosaic (one colour sample per pixel): grey by default, tinted with the sample's CFA colour when this is on
  var optCfa = viewOpt('Show CFA colours', 'Before demosaicing each pixel holds one colour sample. Off, each sample is shown as grey. On, it is tinted with its color filter (red, green or blue).', 'vCfa');
  var MOSAIC = { raw_cfa: 1, pre_linearization_operations: 1, linearization: 1, post_linearization_operations: 1 };
  sHead.appendChild(sLab); sHead.appendChild(sTitle); sHead.appendChild(sOpts); sHead.appendChild(sRole); sHead.appendChild(navBtns);
  var sBox = el('div', 'd-strip__box'), sScroll = el('div', 'd-strip__scroll'), sGrid = el('div', 'd-cells');
  sGrid.setAttribute('role', 'radiogroup'); sGrid.setAttribute('aria-label', 'Stages of the ISP. Choose one to see the image after it');
  var cells = STAGES.map(function (s, i) {
    var b = el('button', 'd-cell'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', s.raw ? s.name : 'Stage ' + s.n + ', ' + s.name);
    var box = el('span', 'd-cell__img'), cv = el('canvas'); cv.width = 180; cv.height = 120; box.appendChild(cv);
    if (!s.raw) box.appendChild(el('span', 'd-cell__n', (s.n < 10 ? '0' : '') + s.n)); box.appendChild(el('span', 'd-cell__noop', 'Stage excluded by this DNG'));
    b.appendChild(box); b.appendChild(el('span', 'd-cell__name', s.short));
    b.addEventListener('click', function (e) { if (pressTip) { pressTip = false; e.preventDefault(); return; } selectStage(i, true); });
    sGrid.appendChild(b); b._cv = cv; b._lib = s.lib; b.setAttribute('data-tip', stageTip(i)); return b;
  });
  K.roving(cells, function (j) { selectStage(j, true); });
  /* the full definition of a stage: a tooltip on hover (after a short delay) and keyboard focus (ui.js), and on long press on touch */
  function stageTip(i) {
    var s = STAGES[i], t = (s.raw ? s.name : 'Stage ' + s.n + ', ' + s.name) + '. ' + s.role + (s.lib === 'gamma_correction' ? '' : fusedNote(s));
    return S.noop[s.lib] ? t + ' Stage excluded by this DNG, which has no metadata for it.' : t;
  }
  var pressT = 0, pressAt = null, pressTip = false;
  sGrid.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return;
    var c = e.target.closest('.d-cell'); if (!c) return;
    clearTimeout(pressT); pressTip = false; pressAt = [e.clientX, e.clientY];
    pressT = setTimeout(function () { pressTip = true; K.tipShow(c); }, 450);
  });
  sGrid.addEventListener('pointermove', function (e) { if (pressAt && Math.hypot(e.clientX - pressAt[0], e.clientY - pressAt[1]) > 8) { clearTimeout(pressT); pressAt = null; } });
  ['pointerup', 'pointercancel'].forEach(function (n) { sGrid.addEventListener(n, function () { clearTimeout(pressT); pressAt = null; }); });
  sGrid.addEventListener('contextmenu', function (e) { if (e.target.closest('.d-cell')) e.preventDefault(); });
  sScroll.addEventListener('scroll', function () { if (pressTip || pressAt) { clearTimeout(pressT); K.tipHide(); } }, { passive: true });
  sScroll.appendChild(sGrid); sBox.appendChild(sScroll); strip.appendChild(sHead); strip.appendChild(sBox);

  /* panel (built later) */
  var panel = el('aside', 'd-panel'); panel.id = 'demo-panel'; panel.setAttribute('aria-label', 'Metadata');

  frame.appendChild(scenesRow); frame.appendChild(view); frame.appendChild(strip); frame.appendChild(panel);

  /* the pointer that performs the auto-play; it takes no input */
  var cursor = el('div', 'd-cursor'); cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<span class="d-cursor__ring"></span><span class="d-cursor__ring d-cursor__ring--2"></span><span class="d-cursor__body">' +
    '<img class="d-cursor__shadow" src="assets/cursor/hand-shadow.svg" alt="" draggable="false">' +
    '<img class="d-cursor__hand" src="assets/cursor/hand.svg" alt="" draggable="false">' +
    '<img class="d-cursor__hand d-cursor__hand--down" src="assets/cursor/hand-down.svg" alt="" draggable="false"></span>';
  frame.appendChild(cursor);
  /* under the frame */
  var AUTO_NAMES = { pause: 'Pause the automatic adjustment', resume: 'Resume the automatic adjustment', auto: 'Replay the automatic adjustment of the controls', stop: 'Stop the automatic adjustment' };
  var note = el('p', 'd-note'), playC = K.playBtn({ names: AUTO_NAMES }), play = playC.el; play.classList.add('d-play');
  var stopC = K.playBtn({ names: AUTO_NAMES }), stopBtn = stopC.el; stopBtn.classList.add('d-stop'); stopC.mode('stop');
  var ctl = el('div', 'd-ctl'); ctl.hidden = true; ctl.setAttribute('role', 'group'); ctl.setAttribute('aria-label', 'Automatic adjustment'); ctl.appendChild(play); ctl.appendChild(stopBtn);
  var editorLink = el('a', 'btn d-open', 'Open advanced demo'); editorLink.setAttribute('data-advanced-demo', ''); editorLink.hidden = !window.MODISP_ADVANCED_DEMO;
  after.textContent = ''; after.appendChild(note); after.appendChild(editorLink);
  // "Try me" beside the title while the automatic adjustment runs: an invitation to take over
  var tryMe = el('span', 'demo-head__try'); tryMe.hidden = true; tryMe.setAttribute('aria-hidden', 'true'); tryMe.appendChild(icon('auto')); tryMe.appendChild(el('span', null, 'Try me'));
  var headLead = section && section.querySelector('.demo-head__lead'); if (headLead) headLead.appendChild(tryMe);
  // the auto-adjust controls sit in the heading row, before Tutorial
  var tools = document.getElementById('demo-tools'); if (tools) tools.insertBefore(ctl, tools.firstChild); else after.appendChild(ctl);
  // on a phone the heading row and the picture are pinned at the top (css: .d-view top), so the picture needs its height
  var headRow = section && section.querySelector('.demo-head');
  if (headRow && window.ResizeObserver) new ResizeObserver(function () { section.style.setProperty('--demo-head-h', headRow.offsetHeight + 'px'); }).observe(headRow);
  // the title's toggletip (see aboutTip) explains what runs here, so the default note is empty
  var noteDefault = '';
  var noteFile = 'Your file stays in this browser. Comparisons with other ISPs are pre-rendered for the sample DNGs only.';
  function setNote(t) { note.textContent = t || (S.file ? noteFile : noteDefault); after.hidden = !note.textContent && editorLink.hidden; }

  /* title toggletip: hover or keyboard focus shows it, click or tap pins it open, Esc or a click elsewhere closes it */
  (function aboutTip() {
    var b = document.getElementById('demo-about-btn'), t = document.getElementById('demo-about'); if (!b || !t) return;
    var pinned = false;
    function show(on) { t.hidden = !on; b.setAttribute('aria-expanded', on ? 'true' : 'false'); if (!on) pinned = false; }
    b.addEventListener('click', function () { pinned = !pinned || t.hidden; show(pinned); });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') show(true); });
    b.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch' && !pinned) show(false); });
    b.addEventListener('focus', function () { if (b.matches(':focus-visible')) show(true); });
    b.addEventListener('blur', function () { show(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !t.hidden) show(false); });
    document.addEventListener('pointerdown', function (e) { if (!t.hidden && e.target !== b && !b.contains(e.target)) show(false); }, true);
  })();
  function editorHref() {
    var q = [];
    if (!S.file) q.push('scene=' + encodeURIComponent(D.scenes[S.scene].id));
    if (!STAGES[S.stage].raw) q.push('stage=' + STAGES[S.stage].n);
    editorLink.href = editorBase + (editorBase.indexOf('?') < 0 ? '?' : '&') + q.join('&');
  }

  /* ---------------------------------------------------------------- geometry, zoom and pan */
  function sceneData() { return D.scenes[S.scene]; }
  function imgSize() {
    var b = L.backend;
    if (b && b.hasImage && b.imageSize) { var z = b.imageSize(); if (z && z[0] > 1) return z; }
    var s = sceneData(), k = s.sizes && (s.sizes[S.rid] || s.sizes.dng_sdk);
    return k || [1600, 1200];
  }
  function geo() {
    var vw = view.clientWidth || 1, vh = view.clientHeight || 1, pw = S.cmp === 'side' ? vw / 2 : vw, sz = imgSize();
    var k = Math.min(pw / sz[0], vh / sz[1], 1);
    return { vw: vw, vh: vh, pw: pw, fw: Math.max(1, sz[0] * k), fh: Math.max(1, sz[1] * k), ow: sz[0], oh: sz[1] };
  }
  var T = { k: 1, x: 0, y: 0 };
  function applyT() {
    var tf = 'translate(calc(-50% + ' + T.x.toFixed(2) + 'px), calc(-50% + ' + T.y.toFixed(2) + 'px)) scale(' + T.k.toFixed(4) + ')';
    zA.style.transform = tf; zB.style.transform = tf;
  }
  function layout() {
    var g = geo(), side = S.cmp === 'side';
    [zA, zB].forEach(function (z) { z.style.width = g.fw + 'px'; z.style.height = g.fh + 'px'; });
    paneA.style.left = '0'; paneA.style.width = (side ? g.pw : g.vw) + 'px';
    paneB.style.left = side ? g.pw + 'px' : '0'; paneB.style.width = (side ? g.pw : g.vw) + 'px';
    paneA.style.clipPath = ''; paneB.style.clipPath = '';
    var d = S.split * g.vw;
    if (S.cmp === 'split') {
      paneA.style.clipPath = 'inset(0 ' + (g.vw - d) + 'px 0 0)'; paneB.style.clipPath = 'inset(0 0 0 ' + d + 'px)';
      divider.style.left = d + 'px';
      divider.setAttribute('aria-valuenow', String(Math.round(S.split * 100)));
      divider.setAttribute('aria-valuetext', 'MOD-ISP on the left ' + Math.round(S.split * 100) + ' percent, ' + rinfo(S.rid).label + ' on the right');
    }
    var on = S.cmp !== 'off';
    divider.hidden = S.cmp !== 'split'; paneB.hidden = !on;
    view.classList.toggle('is-side', side); view.classList.toggle('is-diff', S.cmp === 'diff');
    labA.hidden = !(S.cmp === 'split' || side);
    labB.classList.toggle('is-left', side);
    paneA.style.visibility = S.cmp === 'diff' ? 'hidden' : '';
    view.classList.toggle('is-pix', zp && zp.abs() >= 2);
    view.classList.toggle('is-zoomed', !!zp && zp.zoomed());
    applyT(); zoomNote();
  }
  function zoomNote() {
    var s = sceneData(), bz = S.cmp !== 'off' && s && s.sizes && s.sizes[S.rid], show = false;
    if (bz) {
      var g = geo(), dpr = window.devicePixelRatio || 1;
      show = g.fw * T.k * dpr > bz[0] * 1.05;
      if (show) labZ.textContent = 'The ' + rinfo(S.rid).label + ' render is stored ' + bz[0] + ' pixels wide, so zoomed in it looks softer than MOD-ISP';
    }
    labZ.hidden = !show; labZ.classList.toggle('is-left', S.cmp === 'side');
  }
  var lastZr = 1, hiTimer = 0;
  function curZr() {
    var g = geo(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    return Math.max(1, Math.min(zp ? zp.k : 1, 3200 / (g.fw * dpr)));
  }
  var zp = new NS.ZoomPan({
    root: frame, surface: view, hud: view, keyRoot: view,
    ignore: '.hud-surface, .d-divider, .d-reopen, .d-bar, .d-err, .zoom-pill',
    geo: geo,
    anchor: function (cx, cy) {
      var r = view.getBoundingClientRect(), vw = view.clientWidth, x = cx - r.left;
      return { x: S.cmp === 'side' ? (x % (vw / 2)) - vw / 4 : x - vw / 2, y: cy - r.top - view.clientHeight / 2 };
    },
    apply: function (k, x, y) { T.k = k; T.x = x; T.y = y; view.classList.toggle('is-pix', zp.abs() >= 2); view.classList.toggle('is-zoomed', zp.zoomed()); applyT(); zoomNote(); },
    onSettle: function () { if (Math.abs(curZr() - lastZr) > 0.08) scheduleRender(); },
    canZoom: function () { return S.state === 'ready'; },
    keyFilter: function (e) { return !(S.cmp !== 'off' && /^[1-4]$/.test(e.key)); }
  });

  /* split divider */
  function moveDivider(e) { var r = view.getBoundingClientRect(); S.split = clamp((e.clientX - r.left) / r.width, 0.02, 0.98); layout(); }
  divider.addEventListener('pointerdown', function (e) { e.preventDefault(); divider.focus(); divider.setPointerCapture(e.pointerId); divider.addEventListener('pointermove', moveDivider); divider.classList.add('is-drag'); });
  divider.addEventListener('pointerup', function () { divider.removeEventListener('pointermove', moveDivider); divider.classList.remove('is-drag'); });
  divider.addEventListener('keydown', function (e) {
    var k = e.key, st = (e.shiftKey ? 0.10 : 0.02);
    if (k === 'ArrowLeft' || k === 'ArrowRight') S.split = clamp(S.split + (k === 'ArrowLeft' ? -st : st), 0.02, 0.98);
    else if (k === 'Home') S.split = 0.02; else if (k === 'End') S.split = 0.98; else return;
    e.stopPropagation(); e.preventDefault(); layout();
  });

  /* ---------------------------------------------------------------- compare */
  function rinfo(id) { return D.renderers.filter(function (r) { return r.id === id; })[0]; }
  function canCompare() { return !S.file && (S.state === 'ready' || S.state === 'failed'); }
  function availRenderers() { var s = sceneData(); return D.renderers.filter(function (r) { return s.renders[r.id] && !(S.state === 'failed' && r.id === 'dng_sdk'); }).map(function (r) { return r.id; }); }
  function applyB() {
    var s = sceneData(), r = rinfo(S.rid), url = s.renders[S.rid];
    var avail = availRenderers(); if (avail.indexOf(S.rid) < 0) { S.rid = avail[0]; r = rinfo(S.rid); url = s.renders[S.rid]; }
    rBtns.forEach(function (b) { var on = b.dataset.id === S.rid, ok = avail.indexOf(b.dataset.id) >= 0; b.hidden = !ok; b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    labB.textContent = S.cmp === 'diff' ? 'Squared difference ×16' : r.label;
    imgB.alt = 'Render by ' + r.label;
    if (url && imgB.getAttribute('src') !== url) {
      imgB.classList.add('is-out');
      imgB.onload = function () { layout(); if (S.cmp === 'diff') drawDiff(); requestAnimationFrame(function () { imgB.classList.remove('is-out'); }); };
      imgB.src = url;
    } else if (imgB.complete && S.cmp === 'diff') drawDiff();
  }
  function setRenderer(id, user) {
    if (!sceneData().renders[id]) return;
    S.rid = id; applyB(); compareNote();
    if (user) announce('Comparing MOD-ISP with ' + rinfo(id).label);
  }
  function compareNote() { if (S.cmp !== 'off') setNote(rinfo(S.rid).note); }
  function setCompare(mode, user, quiet) {
    if (mode !== 'off' && !canCompare()) return;
    if (user && mode !== 'off') stopTour(cmpBtn);      // opening compare is the visitor taking over; the tour's own steps never pass user
    var was = S.cmp;
    if (mode !== 'off') { heatHide(); flipHide(); }
    if (mode !== 'off' && was === 'off') { S.prevStage = S.stage; if (S.stage !== FINAL) selectStage(FINAL, false, true); }
    S.cmp = mode;
    if (mode === 'off' && was !== 'off' && !quiet) { if (S.stage !== S.prevStage) selectStage(S.prevStage, false, true); }
    var on = mode !== 'off';
    cmpBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); view.classList.toggle('is-cmp', on); strip.classList.toggle('is-cmp', on);
    cmpIcon.style.display = on ? 'none' : ''; cmpIconX.style.display = on ? '' : 'none'; cmpText.textContent = on ? 'Exit compare' : 'Compare with other ISPs'; cmpBtn.setAttribute('aria-label', cmpText.textContent);
    barR.hidden = !on; barM.hidden = !on;
    mBtns.forEach(function (b) { var s = b.dataset.mode === mode; b.setAttribute('aria-checked', s ? 'true' : 'false'); b.tabIndex = s ? 0 : -1; });
    if (on) { applyB(); compareNote(); } else setNote();
    diffCv.hidden = mode !== 'diff'; imgB.hidden = mode === 'diff';
    layout(); stageHeader();
    if (mode === 'diff') scheduleRender();
    if (user) announce(on ? ({ split: 'Split view', side: 'Side by side', diff: 'Difference view' })[mode] : 'Comparison closed');
  }
  function cycleCompare() {
    if (!canCompare() && S.cmp === 'off') return;
    setCompare(MODES[(MODES.indexOf(S.cmp) + 1) % MODES.length], true);
  }
  cmpBtn.addEventListener('click', function () { if (S.cmp === 'off') setCompare('split', true); else setCompare('off', true); });

  function drawDiff() {
    var srcA = S.state === 'failed' ? imgA : canvas, aw = S.state === 'failed' ? imgA.naturalWidth : canvas.width, ah = S.state === 'failed' ? imgA.naturalHeight : canvas.height;
    if (!imgB.naturalWidth || !aw) return;
    var w = Math.min(aw, 1800), h = Math.max(1, Math.round(w * ah / aw));
    try {
      var a = el('canvas'), b = el('canvas'); a.width = b.width = w; a.height = b.height = h;
      var ga = a.getContext('2d', { willReadFrequently: true }), gb = b.getContext('2d', { willReadFrequently: true });
      ga.drawImage(srcA, 0, 0, w, h); gb.drawImage(imgB, 0, 0, w, h);
      var da = ga.getImageData(0, 0, w, h), db = gb.getImageData(0, 0, w, h);
      var out = ga.createImageData(w, h), A = da.data, B = db.data, O = out.data;
      for (var i = 0; i < A.length; i += 4) {
        var e0 = (A[i] - B[i]) / 255, e1 = (A[i + 1] - B[i + 1]) / 255, e2 = (A[i + 2] - B[i + 2]) / 255;
        var v = Math.min(255, 255 * 16 * (e0 * e0 + e1 * e1 + e2 * e2) / 3);      // mean squared error, shown 16 times larger (4 times the error)
        O[i] = O[i + 1] = O[i + 2] = v; O[i + 3] = 255;
      }
      diffCv.width = w; diffCv.height = h; diffCv.getContext('2d').putImageData(out, 0, 0);
      diffCv.style.width = '100%'; diffCv.style.height = '100%';
    } catch (e) {
      // pixel readback is blocked for images opened from file://
      mBtns[2].hidden = true; setCompare('split', false);
    }
  }

  /* ---------------------------------------------------------------- notice: an edit that the shown stage cannot show */
  // Control -> first stage whose output it changes. Field keys start with the editor's stage id ('white_balance.tint'); table and stage
  // edits are 'table:<id>' / 'stage:<id>'; the (read-only) matrices all feed white balance.
  var MATRIX_KEYS = /^(color_matrix_|forward_matrix_|camera_calibration_|analog_balance)/;
  function stageIndex(id) { for (var i = 0; i < STAGES.length; i++) if (STAGES[i].lib === id) return i; return -1; }
  function editStage(key) {
    var id = key.indexOf('table:') === 0 || key.indexOf('stage:') === 0 ? key.slice(6) : key.split('.')[0];
    if (id === 'huesat_map') id = 'hue_sat_map'; else if (id === 'raw_cfa') id = 'pre_linearization_operations'; else if (MATRIX_KEYS.test(id)) id = 'white_balance';
    return stageIndex(id);
  }
  var noteEl = el('div', 'd-sn hud-surface'), noteTxt = el('span', 'd-sn__t'), noteBtn = el('button', 'd-sn__b', 'Show final image'), noteIdx = -1, noteTimer = 0, noteMute = false;
  noteEl.setAttribute('role', 'status'); noteEl.setAttribute('aria-live', 'polite'); noteEl.hidden = true; noteBtn.type = 'button';
  noteEl.appendChild(noteTxt); noteEl.appendChild(noteBtn); view.appendChild(noteEl);
  noteBtn.addEventListener('click', function () { selectStage(FINAL, true); });
  function noteHide() { clearTimeout(noteTimer); noteIdx = -1; noteEl.classList.remove('is-on'); noteEl.hidden = true; noteTxt.textContent = ''; }
  function noteSync() { if (noteIdx >= 0 && (S.stage >= noteIdx || S.cmp !== 'off')) noteHide(); }
  function noteEdit(ev) {
    if (noteMute || !ev || (ev.source !== 'page' && ev.source !== 'editor') || (ap && ap.state === 'playing') || S.cmp !== 'off') return;
    var hit = -1; (ev.keys || []).forEach(function (k) { var i = editStage(String(k)); if (i > S.stage && (hit < 0 || i < hit)) hit = i; });
    if (hit < 0) return;
    var c = STAGES[hit], v = STAGES[S.stage];
    noteIdx = hit; noteTxt.textContent = 'Editing ' + c.short + ' (' + stLab(c, true) + '), but this view is ' + (v.raw ? 'the raw data' : stLab(v, true) + ', ' + v.short) + ', which comes before it.';
    noteEl.hidden = false; noteEl.classList.add('is-on');
    clearTimeout(noteTimer); noteTimer = setTimeout(noteHide, 6000);
  }

  /* ---------------------------------------------------------------- stages, strip and header */
  function fusedNote(s) {
    var SC = NS.ui && NS.ui.schema, f = SC && SC.FUSED && SC.FUSED[s.lib]; if (!f) return '';
    var nb = STAGES.filter(function (x) { return x.lib === f[0]; })[0]; if (!nb) return '';
    return ' In the browser port this view is combined with ' + nb.short.toLowerCase() + '.';
  }
  function stageHeader(swap) {
    var s = STAGES[S.stage], cmp = S.cmp !== 'off';
    sNum.textContent = cmp || s.raw ? '' : 'Stage ' + s.n; sName.textContent = cmp ? '' : s.name;
    sTitle.hidden = cmp;
    sRole.firstChild.nodeValue = cmp ? 'Compare shows the final output of MOD-ISP (stage ' + STAGES[FINAL].n + ').' : '';
    sNote.textContent = ''; sRole.classList.toggle('is-cmp', cmp); sRole.hidden = !cmp;     // the definition is in its tooltip
    optGamma.hidden = cmp || S.stage >= FINAL - 1;                                            // before gamma (16)
    optOrient.hidden = cmp || S.stage >= FINAL || !fileOrient();                              // before orientation (17), and only for a rotated file
    optCfa.hidden = cmp || !MOSAIC[s.lib];
    sOpts.hidden = optGamma.hidden && optOrient.hidden && optCfa.hidden;
    sTitle.setAttribute('aria-label', cmp ? '' : s.raw ? s.name : 'Stage ' + s.n + ', ' + s.name);
    if (swap) { sHead.classList.remove('is-swap'); void sHead.offsetWidth; sHead.classList.add('is-swap'); }
    noteSync();
  }
  /** The file's Orientation tag needs correcting (anything but 1). */
  function fileOrient() { var r = L.backend && L.backend.renderer; return !!(r && L.backend.session && (r.orient || 1) !== 1); }
  /** Grey out the stages that do nothing for this DNG (backend.noOpStages); their tooltips say so. */
  function markNoOps() {
    var n = L.noOps ? L.noOps() : {}, k = Object.keys(n).sort().join();
    if (k === S.noopKey) return; S.noopKey = k; S.noop = n;
    cells.forEach(function (b, i) { var on = !!n[b._lib]; b.classList.toggle('is-noop', on); b.setAttribute('data-tip', stageTip(i)); b.setAttribute('aria-label', (STAGES[i].raw ? STAGES[i].name : 'Stage ' + STAGES[i].n + ', ' + STAGES[i].name) + (on ? ', stage excluded by this DNG' : '')); });
    stageHeader(false);
  }
  function paintCells() { cells.forEach(function (b, i) { b.setAttribute('aria-checked', i === S.stage ? 'true' : 'false'); b.tabIndex = i === S.stage ? 0 : -1; }); }
  function keepInView(c, smooth) {
    var l = c.offsetLeft, r = l + c.offsetWidth, v0 = sScroll.scrollLeft, v1 = v0 + sScroll.clientWidth, m = 24, to = null;
    if (l - m < v0) to = Math.max(0, l - m); else if (r + m > v1) to = r + m - sScroll.clientWidth;
    if (to != null) sScroll.scrollTo({ left: to, behavior: smooth && !reduce.matches ? 'smooth' : 'auto' });
  }
  function selectStage(i, user, quiet) {
    heatHide();
    if (user && S.cmp === 'off') flipNote(S.stage, i);
    if (user && S.cmp !== 'off') { S.prevStage = i; setCompare('off', false, true); }
    if (i !== S.stage) beginXfade();
    S.stage = i; paintCells(); editorHref(); if (!quiet || user) stageHeader(true); else stageHeader(false);
    if (user) { stripPinned = false; keepInView(cells[i], true); }
    scheduleRender();
    if (user) announce(STAGES[i].raw ? STAGES[i].name : 'Stage ' + STAGES[i].n + ', ' + STAGES[i].name);
  }

  /* ---------------------------------------------------------------- difference between two stages
     Only reachable this way: after a visitor flips between the same two stages a few times, a box above them offers a heat map of
     what changed. Any stage click, compare, scene change or view option closes the map. */
  var flips = [], flipMute = {}, flipPair = null;
  var hp = el('div', 'd-hp hud-surface'), hpTxt = el('span', 'd-hp__t'), hpBtn = el('button', 'd-hp__b', 'Show difference'), hpX = el('button', 'd-hp__x');
  hp.setAttribute('role', 'status'); hp.hidden = true; hpBtn.type = 'button'; hpX.type = 'button'; hpX.setAttribute('aria-label', 'Dismiss'); hpX.appendChild(icon('close'));
  hp.appendChild(hpTxt); hp.appendChild(hpBtn); hp.appendChild(hpX); view.appendChild(hp);
  var heatCv = el('canvas', 'd-heat'); heatCv.hidden = true; heatCv.setAttribute('role', 'img'); zA.appendChild(heatCv);
  var heatKey = el('div', 'd-hk hud-surface'), hkTxt = el('span', 'd-hk__t'), hkLeg = el('span', 'd-hk__leg'), hkX = el('button', 'd-hp__x');
  hkX.type = 'button'; hkX.setAttribute('aria-label', 'Close the difference map'); hkX.appendChild(icon('close'));
  hkLeg.innerHTML = '<span>none</span><span class="d-hk__ramp"></span><span class="d-hk__max"></span>';
  heatKey.appendChild(hkTxt); heatKey.appendChild(hkLeg); heatKey.appendChild(hkX); heatKey.hidden = true; view.appendChild(heatKey);
  var HEAT = [[28, 40, 84], [56, 140, 150], [240, 226, 150]];     // same ramp as the gain maps in the Information tab

  function flipNote(from, to) {
    if (from === to || tourBusy()) return;
    if (!flips.length || flips[flips.length - 1] !== from) flips = [from];
    flips.push(to); if (flips.length > 4) flips.shift();
    var f = flips, a = f[0], b = f[1];
    if (f.length === 4 && a !== b && f[2] === a && f[3] === b && !flipMute[Math.min(a, b) + ':' + Math.max(a, b)]) { flipPair = [Math.min(a, b), Math.max(a, b)]; requestAnimationFrame(flipShow); }
    else if (flipPair && (flipPair.indexOf(to) < 0)) flipHide();
  }
  /** Pixel size of a stage's view, read without drawing it (the view is put back to the stage on screen). */
  function stageSize(i) {
    var bk = L.backend; if (!bk || !bk.setView || !bk.imageSize) return null;
    bk.setView(STAGES[i].lib, S.vOrient); var z = bk.imageSize();
    return z && z[0] > 1 ? [z[0], z[1]] : null;
  }
  function flipShow() {
    if (!flipPair || S.state !== 'ready' || S.cmp !== 'off') return;
    var p = flipPair, x = STAGES[p[0]], y = STAGES[p[1]], za = stageSize(p[0]), zb = stageSize(p[1]);
    stageSize(S.stage);
    // Demosaicing, the crop and the orientation change the layout (mosaic to colour, size, rotation), so a pixel difference across
    // them says little. A pair that goes through one of them is not offered, nor is a pair whose two views differ in size.
    var LAYOUT = { demosaic: 1, default_crop: 1, orientation_flip: 1 };
    for (var k = p[0] + 1; k <= p[1]; k++) if (LAYOUT[STAGES[k].lib]) { flipPair = null; return; }
    if (!za || !zb || za[0] !== zb[0] || za[1] !== zb[1]) { flipPair = null; return; }
    hpTxt.textContent = 'See what changes between ' + stLab(x, true) + ' and ' + stLab(y, true) + '?';
    hp.hidden = false; hp.classList.add('is-on');
  }
  function flipHide(mute) {
    if (mute && flipPair) flipMute[flipPair.join(':')] = true;      // offered once per pair and scene
    flipPair = null; hp.hidden = true; hp.classList.remove('is-on');
  }
  function flipReset() { flips = []; flipMute = {}; flipHide(); heatHide(); }
  hpX.addEventListener('click', function () { flipHide(true); });
  hpBtn.addEventListener('click', function () { var p = flipPair; flipHide(true); if (p) heatShow(p[0], p[1]); });
  hkX.addEventListener('click', function () { heatHide(); });

  function heatHide() { if (heatCv.hidden && heatKey.hidden) return; heatCv.hidden = true; heatKey.hidden = true; heatCv.width = 1; heatCv.height = 1; }
  /** Render both stages at the size on screen, read them back and draw |b - a| normalized, so the largest change is the top of the ramp. */
  function heatShow(a, b) {
    var bk = L.backend;
    if (S.state !== 'ready' || S.cmp !== 'off' || !bk || !bk.hasImage) return;
    var g = geo(), zr = curZr(), opts = { gamma: S.vGamma, orient: S.vOrient, cfa: S.vCfa }, gen = S.tok, tok = ++renderTok, A;
    var live = function () { return tok === renderTok && gen === S.tok && S.cmp === 'off'; };
    var grab = function () {
      var w = Math.min(canvas.width, 1600), h = Math.max(1, Math.round(w * canvas.height / canvas.width)), c = el('canvas');
      c.width = w; c.height = h; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(canvas, 0, 0, w, h);
      return x.getImageData(0, 0, w, h);
    };
    beginXfade();       // the snapshot covers the live canvas while the two stages are drawn into it
    L.draw(STAGES[a].lib, g.fw * zr, g.fh * zr, opts).then(function () {
      if (!live()) return null;
      A = grab(); return L.draw(STAGES[b].lib, g.fw * zr, g.fh * zr, opts);
    }).then(function (r) {
      if (!r || !live()) return;
      var B = grab();
      ++renderTok; scheduleRender();      // put the stage on view back
      if (B.width !== A.width || B.height !== A.height) { announce('These two stages have different sizes, so there is no difference map'); return; }
      heatPaint(A, B, a, b);
    }).catch(function () { scheduleRender(); });
  }
  function heatPaint(A, B, a, b) {
    var n = A.width * A.height, d = new Float32Array(n), hist = new Uint32Array(1024), P = A.data, Q = B.data, i, j;
    for (i = 0, j = 0; i < n; i++, j += 4) {
      var e0 = (P[j] - Q[j]) / 255, e1 = (P[j + 1] - Q[j + 1]) / 255, e2 = (P[j + 2] - Q[j + 2]) / 255;
      var v = (e0 * e0 + e1 * e1 + e2 * e2) / 3;                      // mean squared error over R, G and B, as in the paper's error maps
      d[i] = v; hist[Math.min(1023, Math.floor(Math.sqrt(v) * 1024))]++;
    }
    // top of the scale: the 99.5th percentile (binned on the square root), so a few extreme pixels don't wash out the rest
    var lim = n * 0.995, acc = 0, top = 0;
    for (i = 0; i < 1024; i++) { acc += hist[i]; if (acc >= lim) { top = Math.pow((i + 1) / 1024, 2); break; } }
    var x = STAGES[a], y = STAGES[b];
    if (top < 4e-6) { hkTxt.textContent = stLab(x) + ' and ' + stLab(y, true) + ' look the same for this file'; announce(hkTxt.textContent); hkLeg.hidden = true; heatKey.hidden = false; return; }
    heatCv.width = A.width; heatCv.height = A.height;
    var g = heatCv.getContext('2d'), out = g.createImageData(A.width, A.height), O = out.data;
    for (i = 0, j = 0; i < n; i++, j += 4) {
      var t = Math.min(1, d[i] / top), lo = t < 0.5 ? HEAT[0] : HEAT[1], hi = t < 0.5 ? HEAT[1] : HEAT[2], f = t < 0.5 ? t * 2 : t * 2 - 1;
      O[j] = lo[0] + (hi[0] - lo[0]) * f; O[j + 1] = lo[1] + (hi[1] - lo[1]) * f; O[j + 2] = lo[2] + (hi[2] - lo[2]) * f; O[j + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    hkTxt.textContent = isMob() ? 'Change from ' + stLab(x, true) + ' to ' + stLab(y, true) : 'What changes from ' + (x.raw ? 'raw' : stLab(x, true) + ', ' + x.short) + ' to ' + stLab(y, true) + ', ' + y.short;
    hkLeg.hidden = false; hkLeg.lastChild.textContent = (top >= 0.1 ? top.toFixed(2) : top >= 0.01 ? top.toFixed(3) : top.toPrecision(2)) + ' MSE';
    heatCv.setAttribute('aria-label', 'Difference map between ' + stLab(x, true) + ' and ' + stLab(y, true) + '. Brighter means a larger change.');
    heatCv.hidden = false; heatKey.hidden = false;
    announce('Showing what changes between ' + stLab(x, true) + ' and ' + stLab(y, true));
  }

  function paintThumbs() {
    markNoOps();
    cells.forEach(function (b) {
      var d = L.thumb(b._lib), st = L.stageInfo(b._lib), off = L.meta && !d && st && !st.viewable;
      var g = b._cv.getContext('2d'), box = b._cv.parentNode;
      if (d) { if (b._cv.width !== d.width || b._cv.height !== d.height) { b._cv.width = d.width; b._cv.height = d.height; } g.putImageData(d, 0, 0); }
      else g.clearRect(0, 0, b._cv.width, b._cv.height);
      box.classList.toggle('has-img', !!d); box.classList.toggle('is-off', !!off); b.disabled = !!off;
    });
  }
  var thumbQueued = false;
  function paintThumbsSoon() {
    if (thumbQueued) return; thumbQueued = true;
    requestAnimationFrame(function () {
      thumbQueued = false; if (S.applied !== S.tok) { stale(); return; }
      if (holdOn) {      // scene switch: keep the old strip until every new cell is ready, then change all at once
        if (!thumbsComplete()) return;
        releaseThumbHold(true); if (fadeWait) { clearTimeout(fadeWait); fadeWait = 0; endXfade(); }
      } else paintThumbs();
      if (stripPinned) pinRight();
    });
  }
  function thumbsComplete() {
    return cells.every(function (b) { var st = L.stageInfo(b._lib); return !!L.thumb(b._lib) || (L.meta && st && !st.viewable); });
  }
  function holdThumbs() { holdOn = true; clearTimeout(holdT); holdT = setTimeout(function () { releaseThumbHold(true); }, 1200); }
  function releaseThumbHold(paint) { clearTimeout(holdT); if (!holdOn) return; holdOn = false; if (paint) paintThumbs(); }
  /* The editor's thumbnail pump renders two stages per frame in strip order. A drag changes a stage's input every frame, which marks
     everything after it stale again, so the later cells (colour space, gamma, orientation) only got their turn once the drag stopped.
     This pump does the same work with a bigger per-frame budget and backs off when a frame is slow. */
  function installThumbPump(b) {
    var r = b.renderer, queued = false, skip = 0;
    b.kickThumbs = function () { if (!b.session || queued) return; if (!act.on) { b._thumbDirty = true; return; } queued = true; requestAnimationFrame(pump); };
    function pump() {
      queued = false; if (!b.session) return;
      if (!act.on) { b._thumbDirty = true; return; }
      if (skip > 0) { skip--; b.kickThumbs(); return; }
      var taps = b._thumbTaps(), t0 = performance.now();
      r.thumbStep(taps, 6).forEach(function (th) {
        var ids = b.thumbIds ? b.thumbIds(th.tap) : b.stageList.filter(function (x) { return x.tap === th.tap; }).map(function (x) { return x.id; });
        ids.forEach(function (id) { b.thumbData[id] = th.data; if (b.onThumb) b.onThumb(id, th.data); });
      });
      b.thumbMs = performance.now() - t0; if (b.thumbMs > 9) skip = 1;
      if (r.thumbBusy(taps)) b.kickThumbs(); else if (b.onThumbsIdle) b.onThumbsIdle();
    }
  }

  /* strip scrolling */
  var stripPinned = true; // stays scrolled fully right until the visitor moves it
  // desktop: scrolled to the far end so the last stages show; phones (about 3 cells wide): scrolled to the start so stage 1 onward is reachable
  function pinRight() { sScroll.scrollLeft = isMob() ? 0 : sScroll.scrollWidth - sScroll.clientWidth; }
  function stripEdges() {
    var max = sScroll.scrollWidth - sScroll.clientWidth;
    sBox.classList.toggle('can-left', sScroll.scrollLeft > 2); sBox.classList.toggle('can-right', sScroll.scrollLeft < max - 2);
    prevBtn.hidden = sScroll.scrollLeft <= 2; nextBtn.hidden = sScroll.scrollLeft >= max - 2;
  }
  sScroll.addEventListener('scroll', stripEdges, { passive: true });
  ['wheel', 'pointerdown', 'touchstart'].forEach(function (n) { sScroll.addEventListener(n, function () { stripPinned = false; }, { passive: true }); });
  sScroll.addEventListener('wheel', function (e) {
    var max = sScroll.scrollWidth - sScroll.clientWidth; if (max <= 0) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !e.shiftKey) return; // sideways swipes scroll natively
    var d = (e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 16 : 1); if (!d) return;
    e.preventDefault(); sScroll.scrollLeft = clamp(sScroll.scrollLeft + d, 0, max);   // scrolling the stages does not stop the tour
  }, { passive: false });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (stripPinned) pinRight(); });
  window.addEventListener('load', function () { if (stripPinned) pinRight(); });
  function pageStrip(dir) { stripPinned = false; sScroll.scrollBy({ left: dir * 0.8 * sScroll.clientWidth, behavior: reduce.matches ? 'auto' : 'smooth' }); }
  prevBtn.addEventListener('click', function () { pageStrip(-1); }); nextBtn.addEventListener('click', function () { pageStrip(1); });
  if (window.ResizeObserver) { var sro = new ResizeObserver(function () { if (stripPinned) pinRight(); stripEdges(); }); sro.observe(sScroll); sro.observe(sGrid); }

  /* ---------------------------------------------------------------- rendering, cross-fade and states */
  /** The first frame of the first file is drawn even before the demo is on screen, so it is ready on arrival. */
  function firstFramePending() { return !!readyRes; }
  var renderTok = 0, readyRes, readyP = new Promise(function (r) { readyRes = r; }), fadeTimer = 0;
  var xfadeGuard = 0;
  function abortXfade() { if (!xfadeOn) return; xfadeOn = false; clearTimeout(xfadeGuard); clearTimeout(fadeTimer); ghost.style.transition = 'none'; ghost.style.opacity = '0'; ghost.hidden = true; ghost.width = 1; ghost.height = 1; releaseThumbHold(true); }
  // Atomic scene swap. A snapshot of the scene on screen sits on top of the live canvas (opaque) from the moment a switch starts.
  // The live canvas is never hidden or faded, so whatever it holds meanwhile (old frame, resize, the new file's first draws) is covered.
  // Once the new scene's first finished frame and its stage thumbnails are ready, the snapshot fades out over the correct canvas
  // and is hidden only when fully transparent, so no layer change shows.
  function beginXfade() {
    if (xfadeOn) return;
    if (canvas.hidden || canvas.width < 2 || S.state !== 'ready') return;
    try {
      ghost.width = canvas.width; ghost.height = canvas.height; ghost.getContext('2d').drawImage(canvas, 0, 0);
      var cw = parseFloat(zA.style.width) || 0, ch = parseFloat(zA.style.height) || 0;
      ghost.style.width = cw + 'px'; ghost.style.height = ch + 'px';
      ghost.style.transition = 'none'; ghost.style.opacity = '1'; ghost.hidden = false; clearTimeout(fadeTimer);
      xfadeOn = true; clearTimeout(xfadeGuard); xfadeGuard = setTimeout(abortXfade, 8000);
      holdThumbs();
    } catch (e) { xfadeOn = false; }
  }
  var xfadeOn = false, holdT = 0, holdOn = false, fadeWait = 0;
  function endXfade() {
    if (!xfadeOn) return;
    // wait (at most 350 ms) for the new scene's stage thumbnails so the strip and the image change together
    if (holdOn && !thumbsComplete()) { if (!fadeWait) fadeWait = setTimeout(function () { fadeWait = 0; releaseThumbHold(true); endXfade(); }, 350); return; }
    clearTimeout(fadeWait); fadeWait = 0; releaseThumbHold(true);
    xfadeOn = false; clearTimeout(xfadeGuard);
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      ghost.style.transition = 'opacity var(--dur-base) var(--ease-std)'; ghost.style.opacity = '0';
      clearTimeout(fadeTimer); fadeTimer = setTimeout(function () { ghost.hidden = true; ghost.width = 1; ghost.height = 1; }, 300);
    }); });
  }
  var thumbKick = 0;
  function kickThumbs() {
    var b = L.backend; if (!b || !b.kickThumbs) return;
    if (!tourBusy()) { b.kickThumbs(); return; }
    var n = performance.now(); if (n - thumbKick > 350) { thumbKick = n; b.kickThumbs(); }
  }
  function scheduleRender() {
    if (S.queued || S.state !== 'ready') return;
    if (!act.on && !firstFramePending()) { S.dirty = true; return; }       // away: remember it, draw on return
    S.queued = true;
    requestAnimationFrame(function () {
      S.queued = false;
      if (!act.on && !firstFramePending()) { S.dirty = true; return; }
      if (!L.backend || !L.backend.hasImage) return;
      // the backend can hold a scene opened for an older request; drawing it would flash that scene
      if (S.applied !== S.tok) { stale(); return; }
      var id = S.cmp !== 'off' ? STAGES[FINAL].lib : STAGES[S.stage].lib;
      if (L.backend.setView) L.backend.setView(id, S.vOrient);      // an unrotated view of a rotated file has the other aspect
      var tok = ++renderTok, gen = S.tok, g = geo(), zr = curZr();
      lastZr = zr;
      L.draw(id, g.fw * zr, g.fh * zr, { gamma: S.vGamma, orient: S.vOrient, cfa: S.vCfa }).then(function () {
        if (tok !== renderTok || gen !== S.tok) { stale(); return; }
        canvas.style.width = '100%'; canvas.style.height = '100%';
        layout(); endXfade(); kickThumbs(); if (upThumbFor && S.stage === FINAL && S.cmp === 'off') grabThumb();
        if (S.cmp === 'diff') drawDiff();
        if (readyRes) { readyRes(); readyRes = null; }
      });
    });
  }
  /* A panel or editor transition resizes the viewer every frame. The picture is only laid out again (the canvas is scaled by CSS and
     letterboxed); the one real render waits for the end of the transition. */
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); clearTimeout(hiTimer); if (!S.anim) hiTimer = setTimeout(scheduleRender, 120); }).observe(view);

  function showState(title, text, progress, dim) {
    stateBox.hidden = false; stateBox.textContent = '';
    var card = el('div', 'd-state__card');
    if (title) card.appendChild(el('strong', null, title));
    if (text) card.appendChild(el('p', null, text));
    stateBox._fill = null;
    if (progress != null) {
      var pr = el('div', 'd-progress'); pr.setAttribute('role', 'progressbar'); pr.setAttribute('aria-valuemin', '0'); pr.setAttribute('aria-valuemax', '100');
      var f = el('span'); pr.appendChild(f); card.appendChild(pr); stateBox._fill = f; stateBox._bar = pr; setProgress(progress);
    }
    stateBox.appendChild(card);
    view.classList.add('is-loading'); view.classList.toggle('is-dim', !!dim);
  }
  function setProgress(p) { if (stateBox._fill) { stateBox._fill.style.transform = 'scaleX(' + clamp(p, 0, 1) + ')'; stateBox._bar.setAttribute('aria-valuenow', String(Math.round(p * 100))); } }
  function hideState() { stateBox.hidden = true; canvas.hidden = false; if (S.state !== 'failed') imgA.hidden = true; view.classList.remove('is-loading', 'is-dim'); }

  function showError(msg) { errText.textContent = msg; errEl.hidden = false; announce(msg); }
  function hideError() { errEl.hidden = true; }
  errX.addEventListener('click', hideError);

  function setChip(text) {
    if (chipText.textContent === text) return;
    if (reduce.matches || !chipText.textContent) { chipText.textContent = text; return; }
    chipText.style.opacity = '0';
    setTimeout(function () { chipText.textContent = text; chipText.style.opacity = '1'; }, 100);
  }

  /* ---------------------------------------------------------------- tooltips text, field helpers */
  var SC = function () { return NS.ui.schema; };
  function fileVal(key) { return L.store.fileValue(key); }
  function curVal(key) {
    var b = L.backend, d = b && b.derived ? b.derived(key, L.store.state.edits) : undefined;
    return d !== undefined ? d : L.store.value(key);
  }
  function modified(key) {
    var st = L.store;
    if (key === KEY_T || key === KEY_TINT) return st.isModified(key) || st.isModified(KEY_XY);
    if (key === 'tone_map.source') return st.isModified(key) || ('tone_map' in st.state.edits.tables);
    return st.isModified(key);
  }
  /* Every control's button reads Reset and goes back to the value stored in this DNG; the tooltip names the tag
     (for white balance, the camera's as-shot value). Dimmed while the control already shows that value. */
  var WORD_WB = 'Reset', WORD_DEF = 'Reset', WORD_DNG = 'Reset';
  var TIP = function (tag) { return 'Reset returns to the value stored in this DNG (' + tag + ').'; };
  function autoBtn(tip, word) { var a = K.autoBtn(tip); a.el.textContent = word || WORD_DEF; return a; }
  /** Names of the pre-extracted curve / table choices: the file's own, or a preset taken from another profile. */
  function optLabel(t) { return t === 'From this DNG' ? 'This DNG (embedded)' : t === 'From this DNG (none)' ? 'This DNG (none stored)' : t; }
  var FROM_TIP = 'Choose where the starting values come from, either this DNG or a preset taken from another camera profile.';
  var glides = [];
  /** Glide numeric keys to their file values, then clear the edits. */
  function glideToFile(keys, ms, done) {
    var st = L.store, jobs = []; noteMute = true;
    keys.forEach(function (k) {
      var f = fileVal(k), c = curVal(k);
      if (typeof f === 'number' && typeof c === 'number' && st.isModified(k) && !st.isModified(KEY_XY)) jobs.push({ k: k, a: c, b: f });
    });
    var rest = keys.filter(function (k) { return !jobs.some(function (j) { return j.k === k; }); });
    function finish() { noteMute = false; var m = keys.filter(function (k) { return st.isModified(k) || (k.indexOf('table:') === 0 && k.slice(6) in st.state.edits.tables); }); if (m.length) st.reset('field', m); if (done) done(); }
    if (!jobs.length || reduce.matches) { finish(); return; }
    var t0 = performance.now();
    (function step(n) {
      var p = clamp((n - t0) / ms, 0, 1), e = 1 - Math.pow(1 - p, 3);
      jobs.forEach(function (j) { st.edit(j.k, j.a + (j.b - j.a) * e, { final: false, source: 'page' }); });
      if (p < 1) requestAnimationFrame(step); else finish();
    })(t0);
  }

  /* ---------------------------------------------------------------- metadata panel */
  var refs = [], pMain, pHeadReset, pBody, pInfo, pTabs, pMore, pMoreBtn, sheet, sheetHost, sheetTitle, sheetAuto, adv;
  function fmtNum(v, f) {
    var d = f.decimals != null ? f.decimals : 2, s = (+v).toFixed(d);
    if (f.signed && v > 0) s = '+' + s;
    return f.unit ? s + ' ' + f.unit : s;
  }
  function fmtVal(key, v) {
    var f = SC().FIELDS[key] || {}, d = f.decimals != null ? f.decimals : 2;
    var one = function (x) { return typeof x === 'number' ? (Number.isInteger(x) && !d ? String(x) : x.toFixed(d)) : String(x); };
    return Array.isArray(v) ? v.map(one).join(', ') : v == null ? 'none' : one(v);
  }

  /** Number field that reads as text: Enter commits, Esc cancels, arrows step, Shift x10, Alt x0.1. */
  function numField(f, label, get, commit) {
    var inp = el('input', 'num-field'); inp.type = 'text'; inp.inputMode = 'decimal'; inp.spellcheck = false; inp.autocomplete = 'off'; inp.setAttribute('aria-label', label);
    function show() { inp.value = fmtNum(get(), f); }
    function parse() { var v = parseFloat(inp.value.replace(/[^0-9eE+\-.]/g, '')); return isFinite(v) ? v : null; }
    function put(v, final) {
      var c = clamp(v, f.min, f.max); if (c !== v) { inp.classList.add('is-clamped'); setTimeout(function () { inp.classList.remove('is-clamped'); }, 900); }
      var q = f.step ? Math.round(c / f.step) * f.step : c; commit(+q.toFixed(6), final);
    }
    inp.addEventListener('focus', function () { setTimeout(function () { inp.select(); }, 0); });
    inp.addEventListener('blur', function () { var v = parse(); if (v != null && fmtNum(v, f) !== fmtNum(get(), f)) put(v, true); show(); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var v = parse(); if (v != null) put(v, true); show(); inp.select(); e.stopPropagation(); }
      else if (e.key === 'Escape') { show(); inp.blur(); e.stopPropagation(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault(); e.stopPropagation();
        var cur = parse(); if (cur == null) cur = get();
        var st = (f.step || 1) * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1);
        put(cur + (e.key === 'ArrowUp' ? st : -st), false); show(); inp.select();
      }
    });
    return { el: inp, refresh: function (changed) { inp.classList.toggle('is-changed', !!changed); if (document.activeElement !== inp) show(); } };
  }

  /** One slider row. cfg: key, label, tag, mapping (toPos/fromPos), color, auto, hasAuto */
  function sliderRow(cfg) {
    var st = L.store, f = SC().FIELDS[cfg.key]; if (!L.meta.fields[cfg.key] || fileVal(cfg.key) == null) return null;
    var row = el('div', 'm-row m-row--num'); row.setAttribute('data-key', cfg.key);
    var top = el('div', 'm-row__top'), lab = el('label', 'm-lab', cfg.label); top.appendChild(lab); top.appendChild(el('span', 'm-row__fill'));
    var nf = numField(f, cfg.label, function () { return curVal(cfg.key); }, function (v, final) { st.edit(cfg.key, v, { final: final, source: 'page' }); });
    top.appendChild(nf.el);
    var rowAuto = null, ctl = el('div', 'm-ctl');
    if (cfg.auto) {
      // every slider has its Auto to its right; the two white balance sliders share one (it resets both)
      rowAuto = autoBtn(cfg.autoTip || TIP(f.tag, cfg.autoWord), cfg.autoWord); rowAuto.el.setAttribute('aria-label', cfg.autoLabel || 'Reset ' + cfg.label.toLowerCase() + ' to the DNG value');
      rowAuto.el.addEventListener('click', function () { if (rowAuto.el.getAttribute('aria-disabled') === 'true') return; glideToFile(cfg.groupKeys || [cfg.key], 240); announce((cfg.autoName || cfg.label) + ' set to the value in this DNG'); });
    }
    var wrap = el('div', 'm-slider' + (cfg.color ? ' m-slider--' + cfg.color : '')), tr = el('span', 'm-track'), fill = el('span', 'm-fill'), tick = el('span', 'm-tick'), inp = el('input');
    row._toPos = null;
    inp.type = 'range'; inp.min = 0; inp.max = 1000; inp.step = 1; inp.setAttribute('aria-label', cfg.label); lab.htmlFor = (inp.id = 'm-' + cfg.key.replace(/\W/g, '-'));
    var toPos = cfg.toPos || function (v) { return (v - f.min) / (f.max - f.min); };
    var fromPos = cfg.fromPos || function (p) { return f.min + p * (f.max - f.min); };
    tr.appendChild(fill); wrap.appendChild(tr); wrap.appendChild(tick); wrap.appendChild(inp);
    inp.addEventListener('input', function () {
      var v = fromPos(inp.value / 1000), q = f.step ? Math.round(v / f.step) * f.step : v; st.edit(cfg.key, +clamp(q, f.min, f.max).toFixed(6), { final: false, source: 'page' });
    });
    inp.addEventListener('change', function () {
      var v = fromPos(inp.value / 1000), q = f.step ? Math.round(v / f.step) * f.step : v; st.edit(cfg.key, +clamp(q, f.min, f.max).toFixed(6), { final: true, source: 'page' });
    });
    inp.addEventListener('keydown', function (e) {
      var k = e.key, d = 0, s = f.step * (e.shiftKey ? 10 : 1);
      if (k === 'ArrowRight' || k === 'ArrowUp') d = s; else if (k === 'ArrowLeft' || k === 'ArrowDown') d = -s; else if (k === 'PageUp') d = s * 10; else if (k === 'PageDown') d = -s * 10;
      else if (k === 'Home' || k === 'End') { e.preventDefault(); st.edit(cfg.key, k === 'Home' ? f.min : f.max, { final: true, source: 'page' }); return; }
      else return;
      e.preventDefault(); st.edit(cfg.key, +clamp(curVal(cfg.key) + d, f.min, f.max).toFixed(6), { final: true, source: 'page' });
    });
    inp.addEventListener('pointerdown', function (e) { if (e.altKey) { e.preventDefault(); autoKeys(cfg.groupKeys || [cfg.key]); } });
    touchDrag(wrap, inp, row);
    lab.addEventListener('dblclick', function () { autoKeys(cfg.groupKeys || [cfg.key]); });
    row._toPos = toPos; ctl.appendChild(wrap); if (rowAuto) ctl.appendChild(rowAuto.el);
    row.appendChild(top); row.appendChild(ctl);
    function refresh() {
      var v = curVal(cfg.key), m = modified(cfg.key), p = clamp(toPos(v), 0, 1), pf = clamp(toPos(fileVal(cfg.key)), 0, 1);
      if (document.activeElement !== inp || true) inp.value = Math.round(p * 1000);
      nf.refresh(m); wrap.style.setProperty('--pos', p.toFixed(4)); tick.style.setProperty('--pos', pf.toFixed(4));
      if (!cfg.color) { fill.style.setProperty('--a', Math.min(p, pf).toFixed(4)); fill.style.setProperty('--b', Math.max(p, pf).toFixed(4)); }
      if (rowAuto) rowAuto.set(cfg.autoPressed ? cfg.autoPressed() : !m);
      row.classList.toggle('is-changed', m);
    }
    refs.push({ refresh: refresh }); return row;
  }
  function autoKeys(keys) { glideToFile(keys, 240); }
  /* On touch screens (css: pointer coarse) the range input is out of hit testing, because a native range jumps to the finger on
     touch down and a page scroll starting on one of the stacked sliders would change it. The slider's own box handles the finger:
     a sideways move drags the value from where it was (no jump), a vertical move is left to the page scroll (touch-action: pan-y),
     a plain tap changes nothing. The drag goes through the input (value, then input and change events), so every listener, the
     tour's stop included, sees a normal edit. Keyboard and assistive technology still use the input itself. */
  function touchDrag(wrap, inp, row) {
    var g = null;
    function setFrom(x) {
      var w = Math.max(1, wrap.getBoundingClientRect().width - 20), p = clamp(g.p0 + (x - g.x0) / w, 0, 1), v = String(Math.round(p * 1000));
      if (inp.value !== v) { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); }
    }
    wrap.addEventListener('pointerdown', function (e) {
      if (e.target === inp || (e.pointerType === 'mouse' && e.button !== 0)) return;   // fine pointer: native behaviour
      g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: inp.value / 1000, on: false, touch: e.pointerType === 'touch' };
      if (!g.touch) { g.on = true; wrap.setPointerCapture(e.pointerId); row.classList.add('is-drag'); }
    });
    wrap.addEventListener('pointermove', function (e) {
      if (!g || e.pointerId !== g.id) return;
      var dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (!g.on) {
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { g = null; return; }
        if (Math.abs(dx) < 6) return;
        g.on = true; g.x0 = e.clientX; try { wrap.setPointerCapture(e.pointerId); } catch (er) {} row.classList.add('is-drag');
      }
      setFrom(e.clientX);
    });
    function end(e) {
      if (!g || e.pointerId !== g.id) return;
      var was = g.on; g = null; row.classList.remove('is-drag');
      if (was) inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
    wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
  }
  function add(body, row) { if (row) body.appendChild(row); }

  function selectRow(key, label, opts) {
    var st = L.store, meta = L.meta.fields[key]; if (!meta) return null;
    var row = el('div', 'm-row m-row--sel'); row.setAttribute('data-key', key);
    var top = el('div', 'm-row__top'), lab = el('label', 'm-lab', label); top.appendChild(lab); top.appendChild(el('span', 'm-row__fill'));
    if (opts && opts.bare) { lab.className = 'sr-only'; top = null; }
    var au = null, ctl = el('div', 'm-ctl');
    if (!opts || !opts.noAuto) {
      au = autoBtn(TIP((SC().FIELDS[key] || {}).tag || key, opts && opts.autoWord), opts && opts.autoWord); au.el.setAttribute('aria-label', 'Reset ' + (opts && opts.name || label).toLowerCase() + ' to the DNG value');
      au.el.addEventListener('click', function () { if (au.el.getAttribute('aria-disabled') === 'true') return; st.reset('field', [key]); announce(label + ' set to the value in this DNG'); });
    }
    var sel = el('select', 'm-select'); sel.id = 'm-' + key.replace(/\W/g, '-'); lab.htmlFor = sel.id;
    (meta.options || []).forEach(function (o) { var op = el('option', null, optLabel(o[1])); op.value = o[0]; sel.appendChild(op); });
    sel.disabled = !meta.editable;
    if (opts && opts.tip) lab.setAttribute('data-tip', opts.tip);
    sel.addEventListener('change', function () { st.edit(key, sel.value, { final: true, source: 'page' }); });
    if (top) row.appendChild(top); else row.appendChild(lab);
    ctl.appendChild(sel); if (au) ctl.appendChild(au.el); row.appendChild(ctl);
    refs.push({ refresh: function () {
      var m = modified(key), v = key === 'tone_map.source' && st.state.edits.tables.tone_map ? 'custom' : st.value(key);
      if (!Array.prototype.some.call(sel.options, function (o) { return o.value === v; })) v = sel.options[0] && sel.options[0].value;
      sel.value = v; sel.classList.toggle('is-changed', m); if (au) au.set(!m);
    } });
    return row;
  }

  /* Section id -> the library stage(s) whose input it is (content/stages.js 'lib'). The output section holds stage 15 (color space)
     and stage 16 (gamma). */
  var SEC_STAGE = { levels: ['linearization'], wb: ['white_balance'],
    hue_sat_map: ['hue_sat_map'], pgtm: ['profile_gain_table_map'], exposure: ['exposure_curve'], profile_lut: ['profile_lut'], tone: ['tone_map'],
    rgbt: ['rgb_tables'], output: ['color_space_transform', 'gamma_correction'] };
  function sectionEl(id, title, o) {
    o = o || {};
    var s = el('section', 'm-sec' + (o.primary ? ' m-sec--primary' : '')); s.setAttribute('data-sec', id);
    var head = el('div', 'm-sec__head'), tg = el('button', 'm-sec__toggle'); tg.type = 'button';
    var bodyId = 'm-body-' + id; tg.setAttribute('aria-controls', bodyId);
    tg.appendChild(icon('chevD'));
    /* the first pipeline stage that uses this metadata; buildPanel sorts the sections by it */
    var sg = (SEC_STAGE[id] || []).map(function (lib) { return STAGES.filter(function (x) { return x.lib === lib; })[0]; }).filter(Boolean);
    s._stage = sg.length ? sg[0].n : 99;
    tg.appendChild(el('span', 'm-sec__name', title));
    head.appendChild(tg); s.appendChild(head);
    var body = el('div', 'm-sec__body'); body.id = bodyId; s.appendChild(body);
    var collapsed = id in S.collapsed ? S.collapsed[id] : !!o.collapsed;
    function setC(c, user) {
      collapsed = c; S.collapsed[id] = c; s.classList.toggle('is-collapsed', c); tg.setAttribute('aria-expanded', c ? 'false' : 'true'); body.hidden = c;
      if (!c && user) { body.classList.remove('is-in'); void body.offsetWidth; body.classList.add('is-in'); }
    }
    tg.addEventListener('click', function () { if (o.primary && mqT.matches) return; setC(!collapsed, true); });
    setC(collapsed);
    s._head = head; s._body = body;
    return s;
  }

  /** Run fn at most once per `ms` while calls keep coming (first call at once, last call always), so a drag never starves it. */
  var thr = {};
  function throttle(id, fn, ms) {
    var t = thr[id] || (thr[id] = { last: 0, h: 0 }), now = performance.now();
    if (t.h) return;
    var wait = Math.max(0, t.last + ms - now);
    t.h = setTimeout(function () { t.h = 0; t.last = performance.now(); fn(); }, wait);
  }
  function toneSection() {
    var st = L.store, b = L.backend, sec = sectionEl('tone', 'Tone curve', { primary: true });
    var au = autoBtn(TIP('ProfileToneCurve', WORD_DNG), WORD_DNG); au.el.setAttribute('aria-label', 'Reset tone curve to the DNG value');
    var adBtn = K.advBtn('Open the tone curve editor'); adBtn.setAttribute('data-adv', 'tonecurve');
    sec._head.appendChild(au.el); sec._head.appendChild(adBtn);
    au.el.addEventListener('click', function () {
      if (au.el.getAttribute('aria-disabled') === 'true') return;
      var keys = ['table:tone_map', 'tone_map.source'].filter(function (k) { return k.indexOf('table:') === 0 ? 'tone_map' in st.state.edits.tables : st.isModified(k); }); st.reset('field', keys); announce('Tone curve set to the value in this DNG');
    });
    var srcRow = selectRow('tone_map.source', 'Curve from', { noAuto: true, tip: FROM_TIP }); if (srcRow) sec._body.appendChild(srcRow);
    var cv = el('canvas', 'm-curve'); cv.width = 536; cv.height = 200;
    var pv = el('button', 'm-curve__btn'); pv.type = 'button'; pv.setAttribute('aria-label', 'Open the tone curve editor'); pv.setAttribute('data-adv', 'tonecurve'); pv.appendChild(cv);
    sec._body.appendChild(pv);
    var hist = null, hq = 0, hv = 0;
    function draw() {
      if (!cv.isConnected) return;
      var m = L.meta, ctx = cv.getContext('2d'), W = cv.width, H = cv.height, css = getComputedStyle(frame);
      var c = function (n) { return css.getPropertyValue(n).trim(); };
      ctx.clearRect(0, 0, W, H); ctx.lineWidth = 1; ctx.strokeStyle = c('--hairline');
      for (var i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(W * i / 4, 0); ctx.lineTo(W * i / 4, H); ctx.moveTo(0, H * i / 4); ctx.lineTo(W, H * i / 4); ctx.stroke(); }
      if (hist) {
        var n = hist.counts.length, mx = 1; for (var j = 0; j < n; j++) mx = Math.max(mx, hist.counts[j]);
        ctx.fillStyle = c('--surface-2');
        for (j = 0; j < n; j++) { var hh = H * Math.min(1, hist.counts[j] / mx * 1.6); ctx.fillRect(j / n * W, H - hh, W / n + 0.5, hh); }
      }
      function plot(arr, color, wd, dash) {
        if (!arr) return; ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = wd; ctx.setLineDash(dash || []);
        for (var i = 0; i < arr.length; i++) { var x = i / (arr.length - 1) * W, y = H - clamp(arr[i], 0, 1) * H; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke(); ctx.setLineDash([]);
      }
      plot(m.luts.toneCurve, c('--ink-4'), 3, [10, 8]);
      plot(b.toneCurveFor ? b.toneCurveFor(st.state.edits, 256) : null, c('--ink-1'), 4);
    }
    function loadHist() { var mine = ++hv; try { var h = b.toneHistogram && b.toneHistogram(64); if (mine === hv && h) { hist = h; draw(); } } catch (e) {} }
    refs.push({ refresh: function (keys) {
      var m = modified('tone_map.source'); au.set(!m); draw();
      var onlyTone = keys && keys.length && keys.every(function (k) { return k === 'table:tone_map'; });
      if (!onlyTone) { throttle('t', loadHist, tourBusy() ? 260 : 120); }
    } });
    setTimeout(loadHist, 60);
    return sec;
  }


  /* ---------------------------------------------------------------- optional sections (shown only when the DNG has the tag) */
  var ILLUM = { 1: 'Daylight', 2: 'Fluorescent', 3: 'Tungsten', 4: 'Flash', 9: 'Fine weather', 10: 'Cloudy', 11: 'Shade', 12: 'Daylight fluorescent', 13: 'Day white fluorescent', 14: 'Cool white fluorescent', 15: 'White fluorescent',
    16: 'Warm white fluorescent', 17: 'Standard light A (tungsten)', 18: 'Standard light B', 19: 'Standard light C', 20: 'D55 daylight', 21: 'D65 daylight', 22: 'D75 daylight', 23: 'D50 daylight', 24: 'ISO studio tungsten' };
  function rawMeta() { var s = L.backend && L.backend.session; return (s && s.meta) || null; }
  function fmtEV(v) { return (v > 0 ? '+' : '') + (+v).toFixed(2) + ' EV'; }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v.toFixed(d == null ? 4 : d) : String(v); }
  function has(a) { return !!(a && a.length); }
  /** Read-only label / value list in the panel's compact mono style. */
  function roList(pairs) {
    var dl = el('dl', 'readouts m-read');
    pairs.forEach(function (p) { if (!p || p[1] == null || p[1] === '') return; dl.appendChild(el('dt', null, p[0])); dl.appendChild(el('dd', null, p[1])); });
    return dl;
  }
  function stageRef(id) { var m = L.meta; return m && m.stages.filter(function (x) { return x.id === id; })[0] || null; }
  /** On / off switch for a library stage, in the section head: the editor's own stage switch (store.setStage). */
  function stageSwitch(sec, id, label) {
    var st = L.store, b = el('button', 'm-tog'); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-label', label + ' on or off'); b.setAttribute('data-tip', 'Switch this stage on or off');
    b.appendChild(el('span', 'm-tog__knob'));
    b.addEventListener('click', function () { var on = !st.stageEnabled(id); st.setStage(id, on, { source: 'page' }); announce(label + (on ? ' on' : ' off')); });
    sec._head.appendChild(b);
    refs.push({ refresh: function () { var on = st.stageEnabled(id); b.setAttribute('aria-checked', on ? 'true' : 'false'); sec.classList.toggle('is-off', !on); } });
    return b;
  }
  /** Hue-saturation map and look table: the editor's source choice, the stage switch and the stored grid. */
  function tableSection(kind) {
    var meta = L.meta, raw = rawMeta(); if (!raw) return null;
    var hsm = kind === 'hsm', t = hsm ? meta.luts.hsm1 : meta.luts.look, id = hsm ? 'hue_sat_map' : 'profile_lut', key = id + '.source';
    if (!t || !stageRef(id) || !meta.fields[key]) return null;
    var name = hsm ? 'Hue/sat map' : 'Look table', tag = hsm ? 'ProfileHueSatMap' : 'ProfileLookTable', sec = sectionEl(id, name, { collapsed: true });
    stageSwitch(sec, id, name);
    var r = selectRow(key, hsm ? 'Map from' : 'Look from', { autoWord: WORD_DNG, name: name, tip: FROM_TIP }); if (r) sec._body.appendChild(r);
    var enc = hsm ? raw.hueSatEncoding : raw.lookTableEncoding, two = hsm && meta.luts.hsm2;
    sec._body.appendChild(roList([['Stored as', tag + 'Data' + (two ? '1/2' : '')], ['Grid (hue × sat × val)', t.hues + ' × ' + t.sats + ' × ' + t.vals], ['Encoding', enc ? 'sRGB gamma' : 'linear'], two ? ['Tables', '2, blended'] : null]));
    return sec;
  }
  function pgtmSection() {
    var meta = L.meta; if (!meta.pgtm || !stageRef('profile_gain_table_map')) return null;
    var sec = sectionEl('pgtm', 'Gain table map', { collapsed: true }); stageSwitch(sec, 'profile_gain_table_map', 'Gain table map');
    sec._body.appendChild(roList([['Stored as', 'ProfileGainTableMap'], ['Grid (V × H × N)', meta.pgtm]]));
    sec._body.appendChild(el('p', 'm-note', 'A spatial gain map for local tone mapping. It is applied from the file; the switch turns it off.'));
    return sec;
  }
  function rgbtSection() {
    var meta = L.meta, r = meta.rgbt; if (!r || !stageRef('rgb_tables')) return null;
    var sec = sectionEl('rgbt', 'RGB tables', { collapsed: true }); stageSwitch(sec, 'rgb_tables', 'RGB tables');
    sec._body.appendChild(roList([['Stored as', 'RGBTables'], ['Tables', String(r.tables)], ['Applied', r.sequential ? 'one after another' : 'as a weighted sum']]));
    var ul = el('ul', 'm-list'); (r.names || []).forEach(function (n) { ul.appendChild(el('li', null, n)); }); if (ul.children.length) sec._body.appendChild(ul);
    return sec;
  }
  function outputSection() {
    var out = sectionEl('output', 'Output', { collapsed: true });
    var r1 = selectRow('color_space_transform.output', 'Output space'); if (r1) out._body.appendChild(r1);
    add(out._body, sliderRow({ key: 'gamma_correction.gamma', label: 'Gamma', auto: true }));
    if (!out._body.children.length) return null;
    return out;
  }
  function levelsSection() {
    var meta = L.meta, bl = meta.fields['linearization.black_level'], wl = meta.fields['linearization.white_level']; if (!bl || !wl || bl.value == null || wl.value == null) return null;
    var sec = sectionEl('levels', 'Black and white level', { collapsed: true });
    sec._body.appendChild(roList([['BlackLevel', fmtVal('linearization.black_level', bl.value)], ['WhiteLevel', fmtVal('linearization.white_level', wl.value)]]));
    return sec;
  }
  /** A 3 x n (or n x n) matrix as a small grid. */
  function matGrid(a, cols) {
    var g = el('div', 'm-mat'); g.style.setProperty('--cols', cols);
    for (var i = 0; i < a.length; i++) g.appendChild(el('span', null, num(a[i])));
    return g;
  }
  function illumName(c) { return c == null ? '' : ILLUM[c] || ('code ' + c); }
  /** "Color Matrix 1 at 2850 K": the tag's number and the temperature the renderer uses for its calibration illuminant. */
  function matName(word, n, code) { var d = code != null && LIGHT_K[code]; return word + ' ' + n + (d ? ' at ' + d[1] + ' K' : code != null ? ' (' + illumName(code) + ')' : ''); }
  function matBlock(title, sub, a, cols) {
    var w = el('div', 'm-matblk'), h = el('div', 'm-matblk__h'); h.appendChild(el('span', 'm-matblk__t', title)); if (sub) h.appendChild(el('span', 'm-matblk__s', sub));
    w.appendChild(h); w.appendChild(matGrid(a, cols)); return w;
  }
  /* EXIF LightSource code -> [name, temperature in K]. The temperatures are the ones the renderer interpolates with: the viewer's
     color.js ILLUM_T, which copies dng_camera_profile::IlluminantToTemperature of the DNG SDK (A 2850 K, D65 6500 K, not the CIE 2856 and 6504 K). */
  var LIGHT_K = {}; [[1, 5500], [2, 4150], [3, 2850], [4, 5500], [9, 5500], [10, 6500], [11, 7500], [12, 6400], [13, 5050], [14, 4150], [15, 3525], [16, 2925], [17, 2850], [18, 5500],
    [19, 6500], [20, 5500], [21, 6500], [22, 7500], [23, 5000], [24, 3200]].forEach(function (p) { LIGHT_K[p[0]] = [ILLUM[p[0]], p[1]]; });
  function illumAvail() { var raw = rawMeta(); return !!raw && [1, 2, 3].some(function (n) { var c = raw['calibrationIlluminant' + n]; return c != null && LIGHT_K[c]; }); }
  /** The "Details" badge: opens the read-only view of the calibration illuminants. Same chip as Advanced, with an information icon. */
  function detBtn(label, focus) {
    var b = el('button', 'adv-btn det-btn'); b.type = 'button'; b.setAttribute('aria-label', label); b.setAttribute('aria-expanded', 'false'); b.setAttribute('data-adv', 'illum'); b.setAttribute('data-focus', focus);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    svg.innerHTML = '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 7.9v.1"/>';
    b.appendChild(svg); b.appendChild(el('span', null, 'Details')); return b;
  }
  function matrixSection(id, title, tag, pairs, rows) {
    var raw = rawMeta(); if (!raw) return null;
    var items = pairs.map(function (p, i) { return has(raw[p[0]]) ? { n: i + 1, a: raw[p[0]], ill: raw[p[1]] } : null; }).filter(Boolean); if (!items.length) return null;
    var sec = sectionEl(id, title, { collapsed: true });
    items.forEach(function (it) { sec._body.appendChild(matBlock(matName(tag, it.n, it.ill), null, it.a, Math.max(1, Math.round(it.a.length / rows)))); });
    if (illumAvail()) sec._head.appendChild(detBtn('Show where the calibration illuminants of the ' + title.toLowerCase() + ' lie', id));
    return sec;
  }
  function calibSection() {
    var raw = rawMeta(); if (!raw) return null;
    var cc = [1, 2, 3].map(function (n) { return has(raw['cameraCalibration' + n]) ? { n: n, a: raw['cameraCalibration' + n], ill: raw['calibrationIlluminant' + n] } : null; }).filter(Boolean);
    var ab = has(raw.analogBalance) ? raw.analogBalance : null, asn = has(raw.asShotNeutral) ? raw.asShotNeutral : null, rm = [1, 2].filter(function (n) { return has(raw['reductionMatrix' + n]); });
    if (!cc.length && !ab && !asn && !rm.length) return null;
    var sec = sectionEl('calib', 'Calibration', { collapsed: true });
    var pairs = []; if (asn) pairs.push(['AsShotNeutral', Array.from(asn).map(function (v) { return num(v, 4); }).join('  ')]); if (ab) pairs.push(['AnalogBalance', Array.from(ab).map(function (v) { return num(v, 4); }).join('  ')]);
    if (pairs.length) sec._body.appendChild(roList(pairs));
    cc.forEach(function (it) { sec._body.appendChild(matBlock(matName('Camera Calibration', it.n, it.ill), null, it.a, Math.max(1, Math.round(Math.sqrt(it.a.length))))); });
    rm.forEach(function (n) { var a = raw['reductionMatrix' + n]; sec._body.appendChild(matBlock(matName('Reduction Matrix', n, raw['calibrationIlluminant' + n]), null, a, Math.max(1, Math.round(a.length / 3)))); });
    if (illumAvail()) sec._head.appendChild(detBtn('Show where the calibration illuminants lie', 'calib'));
    return sec;
  }

  /* ---------------------------------------------------------------- Metadata | Information */
  function infoCtx() {
    var m = L.meta, b = L.backend; if (!m || !b) return null;
    var sz = null; try { sz = b.imageSize(); } catch (e) {}
    var sc = S.file ? null : sceneData();
    return { meta: m, dng: rawMeta(), viewer: L, file: { name: m.name || S.file || (sc && sc.id) || '', size: m.bytes == null ? null : m.bytes, user: !!S.file, scene: sc },
      width: sz ? sz[0] : null, height: sz ? sz[1] : null };
  }
  /** The contract with js/demo-info.js. A failure there never breaks the metadata tab. */
  function renderInfo() {
    var host = document.getElementById('demo-info'); if (!host) return;
    var di = window.MODISP && MODISP.demoInfo; if (!di || !di.render) return;
    try { di.render(host, infoCtx()); } catch (e) { if (window.console) console.error('demoInfo', e); }
  }
  function setTab(id, user, quiet) {
    S.tab = id === 'info' ? 'info' : 'meta';
    if (pTabs) pTabs.set(S.tab);
    if (pBody) pBody.hidden = S.tab !== 'meta'; if (pInfo) pInfo.hidden = S.tab !== 'info';
    if (pHeadReset) pHeadReset.hidden = !(L.store && L.store.modifiedCount() > 0) || S.tab !== 'meta';
    if (S.tab === 'info') { if (adv) closeAdvanced(false, true); renderInfo(); }
    if (user) announce(S.tab === 'info' ? 'Information view' : 'Metadata view');
  }
  var tutBtn = document.getElementById('demo-tutorial'); if (tutBtn) tutBtn.addEventListener('click', function () { if (S.tab !== 'meta') setTab('meta'); }, true);

  function buildPanel() {
    var meta = L.meta, st = L.store, raw = rawMeta(); refs = []; panel.textContent = '';
    /* head: the Metadata | Information switch, a quiet reset, the hide pill */
    var head = el('div', 'm-head');
    pTabs = K.segmented([{ id: 'meta', label: 'Metadata' }, { id: 'info', label: 'Information' }], function (id) { setTab(id, true); }, { role: 'tablist', label: 'Panel view', selected: S.tab });
    pTabs.el.classList.add('m-tabs'); pTabs.btns[0].id = 'm-tab-meta'; pTabs.btns[1].id = 'm-tab-info';
    pTabs.btns[0].setAttribute('aria-controls', 'm-pane-meta'); pTabs.btns[1].setAttribute('aria-controls', 'm-pane-info');
    head.appendChild(pTabs.el); head.appendChild(el('span', 'm-head__fill'));
    pHeadReset = el('button', 'm-reset'); pHeadReset.type = 'button'; pHeadReset.hidden = true; pHeadReset.setAttribute('aria-label', 'Reset all values to this DNG'); pHeadReset.setAttribute('data-tip', 'Reset all values to this DNG');
    pHeadReset.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M5 4.5v4h4"/></svg>';
    pHeadReset.addEventListener('click', function () { glideToFile(Object.keys(st.state.edits.params).filter(function (k) { return typeof fileVal(k) === 'number'; }), 240, function () { st.reset('all'); }); });
    /* a labelled pill with a double chevron pointing the way the panel leaves (right on desktop, up when it stacks under the viewer) */
    var hideBtn = el('button', 'm-hide'); hideBtn.type = 'button'; hideBtn.setAttribute('aria-controls', 'demo-panel');
    var hideIc = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); hideIc.setAttribute('viewBox', '0 0 24 24'); hideIc.setAttribute('aria-hidden', 'true'); hideIc.setAttribute('focusable', 'false');
    hideIc.innerHTML = '<path d="M6 6l6 6-6 6"/><path d="M13 6l6 6-6 6"/>';
    var hideTx = el('span', 'm-hide__t'); hideBtn.appendChild(hideIc); hideBtn.appendChild(hideTx);
    function hideLabel() {
      var t = mqT.matches ? (S.panelOpen ? 'Collapse' : 'Expand') : 'Hide', a = mqT.matches ? (S.panelOpen ? 'Collapse the metadata panel' : 'Expand the metadata panel') : 'Hide panel';
      hideTx.textContent = t; hideBtn.setAttribute('aria-label', a); hideBtn.setAttribute('data-tip', a); hideBtn.setAttribute('aria-expanded', S.panelOpen ? 'true' : 'false');
    }
    hideLabel(); mqT.addEventListener('change', hideLabel); S.hideLabel = hideLabel;
    hideBtn.addEventListener('click', function () { setPanel(mqT.matches ? !S.panelOpen : false, true); });
    head.appendChild(pHeadReset); head.appendChild(hideBtn);
    pMain = el('div', 'm-main'); pMain.appendChild(head);
    pBody = el('div', 'm-body'); pBody.id = 'm-pane-meta'; pBody.setAttribute('role', 'tabpanel'); pBody.setAttribute('aria-labelledby', 'm-tab-meta'); pMain.appendChild(pBody);
    pInfo = el('div', 'm-body m-body--info'); pInfo.id = 'm-pane-info'; pInfo.setAttribute('role', 'tabpanel'); pInfo.setAttribute('aria-labelledby', 'm-tab-info'); pInfo.hidden = true;
    var infoHost = el('div', 'm-info'); infoHost.id = 'demo-info'; pInfo.appendChild(infoHost);
    /* the read-only matrices and calibration tags sit under the facts in the Information tab; renderInfo rebuilds only infoHost */
    var infoMat = el('div', 'm-info-mat');
    [matrixSection('cm', 'Color matrices', 'Color Matrix', [['colorMatrix1', 'calibrationIlluminant1'], ['colorMatrix2', 'calibrationIlluminant2'], ['colorMatrix3', 'calibrationIlluminant3']], 3),
      matrixSection('fm', 'Forward matrices', 'Forward Matrix', [['forwardMatrix1', 'calibrationIlluminant1'], ['forwardMatrix2', 'calibrationIlluminant2'], ['forwardMatrix3', 'calibrationIlluminant3']], 3), calibSection()]
      .forEach(function (x) { if (x) infoMat.appendChild(x); });
    pInfo.appendChild(infoMat); pMain.appendChild(pInfo);
    /* each panel body scrolls inside the frame at desktop width; a bottom fade says there is more below */
    [pBody, pInfo].forEach(function (bd) {
      var raf = 0;
      function fade() { raf = 0; bd.classList.toggle('is-fade', !bd.hidden && bd.scrollHeight - bd.scrollTop - bd.clientHeight > 2); }
      function soon() { if (!raf) raf = requestAnimationFrame(fade); }
      bd.addEventListener('scroll', soon, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(soon).observe(bd);
      if (window.MutationObserver) new MutationObserver(soon).observe(bd, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
      soon();
    });

    var primary = el('div', 'm-cols');
    /* 1 white balance */
    var wb = sectionEl('wb', 'White balance', { primary: true }); wb.classList.add('m-sec--wb');
    var wbKeys = [KEY_XY, KEY_T, KEY_TINT];
    var wbRow = { auto: true, groupKeys: wbKeys, autoWord: WORD_WB, autoLabel: 'Reset white balance to the as-shot value in this DNG', autoName: 'White balance', autoTip: 'Reset returns temperature and tint together to the as-shot white balance the camera recorded in this DNG (AsShotNeutral).', autoPressed: function () { return !wbKeys.some(modified); } };
    var hasXY = !!(meta.fields[KEY_XY] && meta.fields[KEY_XY].value);
    var wbAdv = null;
    if (hasXY) { wbAdv = K.advBtn('Open the white point editor'); wbAdv.setAttribute('data-adv', 'whitepoint'); wb._head.appendChild(wbAdv); }
    var TMIN = 2000, TMAX = 15000, M0 = 1e6 / TMIN, M1 = 1e6 / TMAX;
    add(wb._body, sliderRow(Object.assign({ key: KEY_T, label: 'Temperature', color: 'temp',
      toPos: function (v) { return (M0 - 1e6 / clamp(v, TMIN, TMAX)) / (M0 - M1); }, fromPos: function (p) { return 1e6 / (M0 - p * (M0 - M1)); } }, wbRow)));
    add(wb._body, sliderRow(Object.assign({ key: KEY_TINT, label: 'Tint', color: 'tint' }, wbRow)));
    if (wb._body.children.length) primary.appendChild(wb);
    /* 2 exposure */
    var ex = sectionEl('exposure', 'Exposure', { primary: true });
    add(ex._body, sliderRow({ key: KEY_E, label: 'Exposure', auto: true }));
    add(ex._body, sliderRow({ key: KEY_SH, label: 'Shadows', auto: true }));
    var bx = raw && raw.baselineExposure, bo = raw && raw.baselineExposureOffset;
    if (bx || bo) ex._body.appendChild(roList([['Baseline exposure', fmtEV(bx || 0) + (bo ? ' + offset ' + fmtEV(bo) : '')]]));
    if (ex._body.children.length) primary.appendChild(ex);
    /* 3 tone curve */
    primary.appendChild(toneSection());

    /* the optional sections exist only when this DNG carries the tag (or the pipeline has the control), so a file without an
       RGB table or look table has no such section. buildPanel runs again on every scene and file change. */
    var extra = [levelsSection(), tableSection('hsm'), pgtmSection(), tableSection('look'), rgbtSection(), outputSection()].filter(Boolean);
    extra.forEach(function (x) { x.classList.add('m-sec--extra'); primary.appendChild(x); });
    /* All sections in the order of the pipeline stage that uses them (sectionEl reads the number from content/stages.js).
       The sort is stable, so white balance leads the other stage 7 sections. */
    Array.prototype.map.call(primary.children, function (x, i) { return [x, i]; }).sort(function (a, b) { return a[0]._stage - b[0]._stage || a[1] - b[1]; })
      .forEach(function (p) { primary.appendChild(p[0]); });
    primary.id = 'm-secs'; pMore = primary; pBody.appendChild(primary);
    /* Desktop shows every section (optional ones start collapsed). Stacked layouts keep the optional ones hidden until
       More sections is pressed, so the panel stays short above the stage strip. */
    var nMore = extra.length, moreTx = el('span', null, S.more ? 'Fewer sections' : 'More sections');
    pMoreBtn = el('button', 'm-morebtn'); pMoreBtn.type = 'button'; pMoreBtn.appendChild(moreTx); pMoreBtn.appendChild(el('span', 'm-morebtn__n', String(nMore))); pMoreBtn.appendChild(icon('chevD'));
    pMoreBtn.setAttribute('aria-expanded', S.more ? 'true' : 'false'); pMoreBtn.setAttribute('aria-controls', 'm-secs');
    pMoreBtn.addEventListener('click', function () { S.more = !S.more; moreTx.textContent = S.more ? 'Fewer sections' : 'More sections'; pMoreBtn.setAttribute('aria-expanded', S.more ? 'true' : 'false'); panel.classList.toggle('is-more', S.more); });
    if (nMore) pBody.appendChild(pMoreBtn);
    panel.classList.toggle('is-more', S.more && nMore > 0);

    /* sheet for the advanced editors */
    sheet = el('div', 'm-sheet'); sheet.hidden = true;
    var sh = el('div', 'm-sheet__head'), back = el('button', 'm-back'); back.type = 'button'; back.appendChild(icon('chevL')); back.appendChild(el('span', null, 'Metadata')); back.setAttribute('aria-label', 'Back to metadata');
    sheetTitle = el('span', 'm-sheet__title'); sheetAuto = autoBtn('', WORD_DNG); sheetAuto.el.setAttribute('aria-label', 'Reset this editor to the value in this DNG');
    var xb = el('button', 'm-hide'); xb.type = 'button'; xb.appendChild(icon('close')); xb.setAttribute('aria-label', 'Close the editor'); xb.setAttribute('data-tip', 'Close the editor');
    sh.appendChild(back); sh.appendChild(sheetTitle); sh.appendChild(sheetAuto.el); sh.appendChild(xb);
    sheetHost = el('div', 'demo-adv edwin'); sheetHost.appendChild(el('div', 'edwin-body'));
    sheet.appendChild(sh); sheet.appendChild(sheetHost);
    back.addEventListener('click', function () { closeAdvanced(true); }); xb.addEventListener('click', function () { closeAdvanced(true); });
    sheetAuto.el.addEventListener('click', function () { if (adv && adv.reset) adv.reset(); });

    panel.appendChild(pMain); panel.appendChild(sheet);
    Array.prototype.forEach.call(panel.querySelectorAll('[data-adv]'), function (b) { b.addEventListener('click', function () { openAdvanced(b.getAttribute('data-adv'), b); }); });
    setTab(S.tab, false, true); if (S.tab !== 'info') renderInfo();
    refreshPanel();
  }
  function refreshPanel(keys) {
    refs.forEach(function (r) { r.refresh(keys); });
    if (pHeadReset) pHeadReset.hidden = !(L.store && L.store.modifiedCount() > 0) || S.tab !== 'meta';
    if (sheetAuto && adv) sheetAuto.set(!adv.modified());
  }
  function tourBusy() { return !!ap && ap.state === 'playing'; }

  /* Layout transitions (panel and advanced editors). While one runs, S.anim is true: the picture is only laid out again and the
     real render happens once at the end (transitionend, with a timer as backstop). Stacked layouts and reduced motion change instantly. */
  var animT = 0, animWait = [];
  function beginAnim() {
    if (reduce.matches || mqT.matches) { endAnim(); return; }
    S.anim = true; clearTimeout(animT); animT = setTimeout(endAnim, 400);
  }
  function endAnim() {
    clearTimeout(animT); var was = S.anim; S.anim = false;
    var w = animWait; animWait = []; w.forEach(function (f) { f(); });
    if (was) { layout(); clearTimeout(hiTimer); scheduleRender(); }
  }
  function settled() { return S.anim ? new Promise(function (r) { animWait.push(r); }) : Promise.resolve(); }
  frame.addEventListener('transitionend', function (e) { if (e.target === frame && S.anim && /^grid-template/.test(e.propertyName)) endAnim(); });

  function setPanel(o, user) {
    var changed = o !== S.panelOpen;
    if (changed) beginAnim();
    S.panelOpen = o; frame.classList.toggle('is-panel-closed', !o); panel.inert = !o && !mqT.matches;
    reopen.hidden = o || mqT.matches; reopen.setAttribute('aria-expanded', o ? 'true' : 'false');
    if (S.hideLabel) S.hideLabel();
    if (user && !o) closeAdvanced(false);
  }
  reopen.addEventListener('click', function () { setPanel(true, true); });
  mqT.addEventListener('change', function () { setPanel(S.panelOpen); });

  /* ---------------------------------------------------------------- advanced editors in the panel */
  /** The short explanation at the top of each advanced view. It goes in before the editor mounts so the editor measures the room left. */
  function advIntro(host, text) { var p = el('p', 'm-advintro', text); host.appendChild(p); return p; }
  function whitePointBinding() {
    var st = L.store, meta = L.meta, fv = meta.fields[KEY_XY].value;
    function cur() {
      if (st.isModified(KEY_XY)) return st.value(KEY_XY);
      if (typeof Color !== 'undefined' && (st.isModified(KEY_T) || st.isModified(KEY_TINT))) return Color.tempTintToXY(curVal(KEY_T), curVal(KEY_TINT));
      return fv;
    }
    var host = sheetHost.firstChild;
    advIntro(host, 'A white point is a pair of coordinates (x, y) on this CIE xy diagram. The curve is the Planckian locus, the color of a glowing black body at each temperature. The Temperature slider moves the white point along this curve, Tint moves it off the curve, and As shot is the white point the camera stored in the DNG.');
    var ed = NS.editors.whitepoint.mount(host, { value: cur(), fileValue: fv, illuminants: meta.illuminants, color: typeof Color !== 'undefined' ? Color : null,
      onChange: function (v, o) { st.edit(KEY_XY, v, { source: 'editor', final: !!(o && o.final), drop: [KEY_T, KEY_TINT] }); } });
    return {
      refresh: function (source) { if (source !== 'editor') ed.update(cur()); },
      reset: function () { st.reset('field', [KEY_XY, KEY_T, KEY_TINT].filter(function (k) { return st.isModified(k); })); ed.update(cur()); },
      modified: function () { return st.isModified(KEY_XY) || st.isModified(KEY_T) || st.isModified(KEY_TINT); },
      destroy: function () { ed.destroy(); }
    };
  }
  /** Read-only view of the calibration illuminants: a zoomable CIE xy diagram (js/illum-plot.js) and a plain account of how the
      renderer picks the matrix for this photo. It follows the viewer's color.js (ColorSpec.weight, a copy of the DNG SDK's
      FindXYZtoCamera_SingleOrDual) and DNG 1.7 p100: the white point's temperature comes from dng_temperature (Robertson, along
      isotherms) and the two calibrations are mixed linearly in 1/T, the nearer one alone outside their range. Edits nothing. */
  function illumBinding(opener) {
    var meta = L.meta, raw = rawMeta(), host = sheetHost.firstChild, C = typeof Color !== 'undefined' ? Color : null;
    var fv = meta.fields[KEY_XY] && meta.fields[KEY_XY].value, list = [];
    [1, 2, 3].forEach(function (n) { var c = raw['calibrationIlluminant' + n], d = c != null && LIGHT_K[c]; if (d) list.push({ n: n, code: c, name: d[0], T: d[1], xy: C.tempTintToXY(d[1], 0) }); });
    var focus = (opener && opener.getAttribute('data-focus')) || 'cm';
    var word = { cm: 'Color Matrix', fm: 'Forward Matrix', calib: 'Camera Calibration' }[focus] || 'Color Matrix';
    var key = { cm: 'colorMatrix', fm: 'forwardMatrix', calib: 'cameraCalibration' }[focus] || 'colorMatrix';
    var asT = fv ? C.xyToTempTint(fv)[0] : null, foot = asT ? C.tempTintToXY(asT, 0) : null;
    var two = list.filter(function (q) { return q.n <= 2; }).sort(function (a, b) { return a.T - b.T; });
    var dual = has(raw.colorMatrix2) && two.length === 2 && two[0].T !== two[1].T, triple = dual && has(raw.colorMatrix3);
    var stored = [1, 2, 3].filter(function (n) { return has(raw[key + n]); });
    var plural = { cm: 'Color Matrices', fm: 'Forward Matrices', calib: 'Camera Calibration matrices' }[focus] || 'matrices';
    var by = function (n) { return list.find(function (q) { return q.n === n; }); };
    sheetHost.classList.add('is-illum');
    var box = el('div', 'm-det');
    host.appendChild(box);
    /* the short explanation at the top: what Illuminant 1 and 2 are, what As Shot is, how the two matrices are mixed */
    var shot = fv ? ' As Shot is the white point the camera recorded for this photo' + (asT ? ', at ' + Math.round(asT) + ' K' : '') + '.' : '';
    var intro;
    if (dual && !triple) {
      intro = 'Illuminant 1 (' + by(1).T + ' K) and Illuminant 2 (' + by(2).T + ' K) are the two lights the matrices stored in this DNG were calibrated under.' + shot +
        (stored.length >= 2 ? ' The renderer blends ' + word + ' 1 and 2 by how close As Shot is to each light in inverse temperature (1/T).'
          : stored.length ? ' This file has only one ' + word + ', so it applies at every white point.' : ' This file has no ' + plural + ', so the bar shows the Color Matrix mix.');
    } else if (triple) intro = 'This file has calibrations for three illuminants.' + shot + ' The renderer weights all three by how close each is to As Shot in temperature and tint.';
    else intro = 'This file has one calibration that the renderer can use, so the same ' + word + ' applies at every white point.' + shot;
    box.appendChild(el('p', 'm-advintro', intro));
    /* compact legend for the marks the canvas does not label, with the canvas's own shapes, strokes and fills */
    var SW = { locus: '<path d="M1 7h16" stroke="var(--ink-2)" stroke-width="1.25"/>', range: '<path d="M3 7h12" stroke="rgb(var(--ink-rgb) / .3)" stroke-width="5" stroke-linecap="round"/><path d="M1 7h16" stroke="var(--ink-2)" stroke-width="1.25"/>',
      ill: '<path d="M9 1l6 6-6 6-6-6z" fill="var(--surface-0)" stroke="var(--ink-1)" stroke-width="1.5"/>', as: '<circle cx="9" cy="7" r="5" fill="var(--ink-1)" stroke="var(--surface-0)" stroke-width="1.5"/>',
      foot: '<path d="M0 7h7.5" stroke="var(--ink-1)" stroke-width="1.25" stroke-dasharray="2 1.75"/><circle cx="12" cy="7" r="4.5" fill="var(--surface-0)" stroke="var(--ink-1)" stroke-width="1.5"/>' };
    var sw = function (k) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 18 14'); s.setAttribute('class', 'm-det__sw'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = SW[k]; return s; };
    var leg = el('ul', 'm-det__legend'); leg.setAttribute('aria-label', 'Legend');
    [['locus', 'Planckian locus'], dual && !triple ? ['range', 'Between the illuminants'] : null, fv ? ['foot', 'Temperature of As Shot'] : null]
      .filter(Boolean).forEach(function (it) { var li = el('li'); li.appendChild(sw(it[0])); li.appendChild(document.createTextNode(it[1])); leg.appendChild(li); });
    box.appendChild(leg);
    var plot = NS.illumPlot.mount(box, { lights: list.map(function (q) { return { xy: q.xy, label: 'Illuminant ' + q.n + ', ' + q.T + ' K' }; }),
      asShot: fv || null, foot: foot, footLabel: asT ? Math.round(asT) + ' K' : '', range: dual && !triple ? [two[0].T, two[1].T] : null });
    /* the mix for this photo: g is ColorSpec.weight (linear in 1/T, the nearer set alone outside the range) */
    if (dual && !triple && asT) {
      var lo = two[0], hi = two[1], g = asT <= lo.T ? 1 : asT >= hi.T ? 0 : (1 / asT - 1 / hi.T) / (1 / lo.T - 1 / hi.T);
      var wm = stored.length >= 2 ? word : 'Color Matrix', pc = function (v) { return Math.round(v * 100) + '%'; };
      var mix = el('div', 'm-det__mix'), bar = el('div', 'm-det__bar'), mk = el('i', 'm-det__mk'); mk.style.left = (g * 100).toFixed(1) + '%'; bar.appendChild(mk);
      var val = pc(1 - g) + ' ' + wm + ' ' + hi.n + ' and ' + pc(g) + ' ' + wm + ' ' + lo.n;
      bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', val);
      var head = el('div', 'm-det__mixhead'); head.appendChild(el('span', 'm-det__mixlab', 'Mix at As Shot')); head.appendChild(el('span', 'm-det__mixval', val)); mix.appendChild(head);
      mix.appendChild(bar);
      var ends = el('div', 'm-det__ends'); ends.appendChild(el('span', null, 'Illuminant ' + hi.n + ', ' + hi.T + ' K')); ends.appendChild(el('span', null, 'Illuminant ' + lo.n + ', ' + lo.T + ' K'));
      mix.appendChild(ends);
      box.appendChild(mix);
    }
    var rows = el('dl', 'm-det__list');
    list.forEach(function (q) {
      var dt = el('dt'); dt.appendChild(sw('ill')); dt.appendChild(document.createTextNode('Illuminant ' + q.n));
      var dd = el('dd', null, q.T + ' K, ' + q.name); rows.appendChild(dt); rows.appendChild(dd);
    });
    if (fv) {
      var dt2 = el('dt'); dt2.appendChild(sw('as')); dt2.appendChild(document.createTextNode('As Shot'));
      var dd2 = el('dd', null, Math.round(asT) + ' K'); dd2.appendChild(el('span', 'm-det__xy', 'x ' + fv[0].toFixed(4) + ', y ' + fv[1].toFixed(4))); rows.appendChild(dt2); rows.appendChild(dd2);
    }
    box.appendChild(rows);
    var sig = focus === 'calib' && stored.length && raw.cameraCalibrationSignature !== raw.profileCalibrationSignature ? ' The camera and profile calibration signatures differ, so the renderer does not use these matrices.' : '';
    box.appendChild(el('p', 'm-note', 'Read only. The illuminants are drawn on the locus at the temperatures the renderer uses.' + sig));
    return {
      refresh: function () {}, reset: function () {}, modified: function () { return false; },
      destroy: function () { sheetHost.classList.remove('is-illum'); plot.destroy(); }
    };
  }
  function toneBinding() {
    var st = L.store, b = L.backend, meta = L.meta, file = meta.luts.toneCurve, N = file.length;
    var srcField = meta.fields['tone_map.source'];
    var sources = (srcField && srcField.options && srcField.options.filter(function (o) { return o[0] !== 'custom'; })) || [['profile', 'From this DNG'], ['acr3', 'Adobe default (ACR3)'], ['identity', 'Linear']];
    sources = sources.map(function (o) { return [o[0], optLabel(o[1])]; });
    var tableOf = function () { return st.state.edits.tables.tone_map || null; };
    var srcId = function () { var t = tableOf(); return t && t.base ? t.base : (st.value('tone_map.source') || 'profile'); };
    function baseFor(id) {
      if (id === 'profile') return Float32Array.from(file);
      var curve = id === 'acr3' || id === 'identity' ? id : (typeof Presets !== 'undefined' && Presets.curve(id)) || null;
      return curve ? Color.toneTable(curve, 0, N - 1) : Float32Array.from(file);
    }
    function ownFor(id) {
      var flat = null;
      if (id === 'profile') { var m = b.session && b.session.meta; flat = m && Color.curveValid(m.toneCurve) ? m.toneCurve : null; }
      else if (typeof Presets !== 'undefined' && id.indexOf('curve:') === 0) flat = Presets.curve(id);
      if (!flat || flat.length < 4 || flat.length > 48) return null;
      var out = []; for (var i = 0; i < flat.length; i += 2) out.push([flat[i], flat[i + 1]]);
      return out;
    }
    /* black: null tells the editor not to draw its dotted "with exposure" curve, which readers found confusing. The total still
       folds a negative exposure into the output histogram, as the renderer does. */
    function expo() { if (b.exposureInfo) { var e = b.exposureInfo(st.state.edits); return Object.assign({}, e, { user: e.total - e.baselineRender, black: null }); } return { total: 0, baselineRender: 0, user: 0 }; }
    var host = sheetHost.firstChild, ed = null, hq = 0, hv = 0;
    advIntro(host, 'The tone curve maps scene brightness (input, horizontal axis) to display brightness (output, vertical axis). Drag a point to reshape the curve, click the curve to add a point, and double-click a point to remove it.');
    ed = NS.editors.tonecurve.mount(host, { base: baseFor(srcId()), basePoints: ownFor(srcId()), points: (tableOf() && tableOf().points) || [], sources: sources, source: srcId(), exposure: expo(),
      onSource: function (id) {
        var base = baseFor(id);
        st.editTable('tone_map', null, { source: 'editor', final: true }); st.edit('tone_map.source', id, { final: true, source: 'editor' });
        ed.setBase(base, [], ownFor(id)); ed.setSources(sources, id);
      },
      onChange: function (curve, o) {
        var pts = (o && o.points) || [], mod = pts.some(function (q) { return Math.abs(q[1]) > 1e-6; }), id = srcId();
        if (mod) st.editTable('tone_map', { curve: curve, points: pts, base: id }, { source: 'editor', final: !!(o && o.final) });
        else st.editTable('tone_map', null, { source: 'editor', final: !!(o && o.final) });
      } });
    /* The editor's captions, hover line and "With exposure" entry are hidden (css). The page adds the two histograms to the legend,
       a one-line readout for the selected point (fixed, so selecting never changes the layout) and a line on the keyboard. */
    var lab = host.querySelector('.ed-srcrow .ed-lab'); if (lab) { lab.textContent = 'Curve from'; lab.title = FROM_TIP; }
    var lgd = host.querySelector('.ed-legend');
    Array.prototype.forEach.call(host.querySelectorAll('.ed-legend .ed-lg'), function (g) {
      var t = g.lastChild; if (t && t.nodeType === 3 && t.nodeValue === 'Source') t.nodeValue = 'Starting curve';
      else if (t && t.nodeType === 3 && t.nodeValue === 'Histograms') g.remove();
    });
    if (lgd) [['in', 'Input histogram (bottom)'], ['out', 'Output histogram (right)']].forEach(function (r) {
      var g = el('span', 'ed-lg'); g.appendChild(el('i', 'm-tckey__sw m-tckey__sw--' + r[0])); g.appendChild(document.createTextNode(r[1])); lgd.appendChild(g);
    });
    var grp = host.querySelector('.ed-readouts .ed-group');
    if (grp) { grp.insertBefore(el('span', 'm-tcpt', 'Selected point'), grp.firstChild); grp.setAttribute('role', 'group'); grp.setAttribute('aria-label', 'Selected control point'); }
    var ro = host.querySelector('.ed-root');
    if (ro) ro.appendChild(el('p', 'm-tckeys', 'With the keyboard, [ and ] select a point, the arrow keys move it, and Delete removes it.'));
    function refreshHist() { var mine = ++hv; try { var h = b.toneHistogram(128); if (mine === hv) { if (h) ed.setHistogram(h); ed.setExposure(expo()); } } catch (e) {} }
    refreshHist();
    return {
      refresh: function () {
        var t = tableOf(), id = srcId();
        ed.setSources(sources, id); ed.update(baseFor(id), (t && t.points) || [], ownFor(id));
        throttle('a', refreshHist, 120);
      },
      reset: function () {
        st.reset('field', ['table:tone_map', 'tone_map.source'].filter(function (k) { return k.indexOf('table:') === 0 ? 'tone_map' in st.state.edits.tables : st.isModified(k); }));
        ed.setBase(baseFor('profile'), [], ownFor('profile')); ed.setSources(sources, 'profile');
      },
      modified: function () { return 'tone_map' in st.state.edits.tables || st.isModified('tone_map.source'); },
      destroy: function () { clearTimeout(hq); if (thr.a) { clearTimeout(thr.a.h); thr.a.h = 0; } hv++; ed.destroy(); }
    };
  }
  var ADV_TITLE = { whitepoint: 'White point', tonecurve: 'Tone curve', illum: 'Calibration illuminants' };
  var advQueued = 0, advKeys = [], advSource = '';
  function openAdvanced(kind, opener) {
    if (S.state !== 'ready' || !L.meta) return;
    if (adv && adv.kind === kind) return;
    if (adv) closeAdvanced(false, true);
    var btn = opener || panel.querySelector('[data-adv="' + kind + '"]');
    var body = S.tab === 'info' ? pInfo : pBody, scroll = body ? body.scrollTop : 0;
    L.editors().then(function () {
      if (S.state !== 'ready' || adv) return;
      var host = sheetHost.firstChild; host.textContent = '';
      sheetTitle.textContent = ADV_TITLE[kind];
      sheetAuto.el.hidden = kind === 'illum'; sheetAuto.el.textContent = kind === 'whitepoint' ? WORD_WB : WORD_DNG;
      sheetAuto.el.setAttribute('data-tip', kind === 'whitepoint' ? 'Reset returns to the as-shot white point the camera recorded in this DNG (AsShotNeutral).' : 'Reset returns to the tone curve stored in this DNG (ProfileToneCurve) and removes your control points.');
      sheetAuto.el.setAttribute('aria-label', kind === 'whitepoint' ? 'Reset the white point to the as-shot value in this DNG' : 'Reset the tone curve to the curve stored in this DNG');
      adv = { kind: kind, opener: btn, scroll: scroll, body: body }; var bk = sheet.querySelector('.m-back'), bw = S.tab === 'info' ? 'Information' : 'Metadata'; bk.lastChild.textContent = bw; bk.setAttribute('aria-label', 'Back to ' + bw.toLowerCase()); beginAnim(); pMain.classList.add('is-out'); sheet.hidden = false; sheet.classList.add('is-in'); frame.classList.add('is-adv');
      Array.prototype.forEach.call(panel.querySelectorAll('[data-adv]'), function (b) { if (b.classList.contains('adv-btn')) b.setAttribute('aria-expanded', b.getAttribute('data-adv') === kind ? 'true' : 'false'); });
      void sheetHost.offsetWidth;
      floatUi();
      settled().then(function () {      // the editors measure their box on mount, so wait for the panel's final size
        if (!adv || adv.kind !== kind) return;
        try { var b = kind === 'whitepoint' ? whitePointBinding() : kind === 'illum' ? illumBinding(btn) : toneBinding(); Object.assign(adv, b); sheetAuto.set(!adv.modified()); }
        catch (e) { closeAdvanced(false); showError('The editor could not be opened (' + (e && e.message ? e.message : 'unknown error') + ').'); return; }
        if (mqT.matches) setTimeout(function () { panel.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' }); }, 60);
      });
      announce(ADV_TITLE[kind] + (kind === 'illum' ? ' details open' : ' editor open'));
    }).catch(function () { showError('The editor could not be loaded.'); });
  }
  function closeAdvanced(focusBack, silent) {
    if (!adv) return;
    var a = adv; adv = null; beginAnim();
    try { a.destroy && a.destroy(); } catch (e) {}
    sheetHost.firstChild.textContent = ''; sheet.hidden = true; sheet.classList.remove('is-in'); pMain.classList.remove('is-out'); frame.classList.remove('is-adv');
    Array.prototype.forEach.call(panel.querySelectorAll('.adv-btn'), function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (a.body) a.body.scrollTop = a.scroll || 0;
    floatUi();
    if (focusBack && a.opener && a.opener.isConnected) a.opener.focus();
  }

  /* ---------------------------------------------------------------- scenes, files, drop */
  var chain = Promise.resolve();
  /** The binned-preview chip. It states only what the viewer did: the editor's backend averages d x d blocks when the file has more
      pixels than the device budget (backend.autoMaxPixels) or is wider than the GPU texture limit; otherwise nothing shows. */
  function updateRes() {
    var r = L.resolution(); resChip.hidden = !r;
    if (!r) { resChip.removeAttribute('data-tip'); return; }
    var m = /^(\d+) × (\d+)/.exec(r.full || ''), fw = m ? +m[1] : 0, fh = m ? +m[2] : 0, mp = function (n) { return Math.round(n / 1e6) + ' MP'; };
    var over = fw * fh > r.maxPixels, wide = Math.max(fw, fh) > r.maxTexture;
    var why = !fw ? 'because it is larger than this device is set up to decode at full size' : over ? 'because it has ' + mp(fw * fh) + ', above the ' + mp(r.maxPixels) + ' this browser decodes at full size on this device' + (L.limits && L.limits.pageCap ? ' (the page lowers that limit on devices with 4 or fewer cores)' : '')
      : wide ? 'because its longest side is above this GPU\'s ' + r.maxTexture + ' px texture limit' : '(a lower resolution was selected)';
    var fullTxt = fw ? fw + '\u2009×\u2009' + fh : '';
    resText.textContent = 'Preview ' + r.w + '\u2009×\u2009' + r.h + (fullTxt ? ' (from ' + fullTxt + ')' : '');
    var tip = 'Shown at 1/' + r.scale + ' resolution ' + why + '. Every ' + r.scale + '×' + r.scale + ' block of pixels is averaged into one.' + (window.MODISP_ADVANCED_DEMO ? ' The advanced demo can open this file at full resolution (Resolution: Full 1:1).' : '');
    resChip.setAttribute('data-tip', tip); resChip.setAttribute('aria-label', resText.textContent + '. ' + tip);
  }
  function afterFileChange() {
    hideState(); updateRes(); buildPanel(); paintCells(); markNoOps(); zp.reset(); layout(); scheduleRender(); stageHeader(false); L.backend.kickThumbs();
    editorHref(); setNote(); pinRight(); stripPinned = true;
  }
  /** The live viewer is not available: show the pre-rendered images and the stored renderer comparisons instead.
      `info` is { kind, title, text } from Live.describe(), so the message names the real cause. */
  function fallback(info) {
    S.state = 'failed'; S.failKind = info.kind; view.classList.add('is-failed'); frame.classList.add('is-failed');
    canvas.hidden = true; ghost.hidden = true; imgA.hidden = false; paneA.hidden = false; S.rid = 'rawpy'; applyFallbackA();
    barR.querySelector('.d-bar__pre').textContent = 'DNG SDK vs'; barR.setAttribute('aria-label', 'Compare the DNG SDK render with');
    showState(info.title || null, info.text, null);
    if (info.kind === 'crashed') {
      var again = el('button', 'btn btn--sm d-state__again', 'Try the live viewer again'); again.type = 'button';
      again.addEventListener('click', function () { L.retry(); location.reload(); });
      stateBox.querySelector('.d-state__card').appendChild(again);
    }
    stateBox.classList.add('is-corner'); hideDim();
    sHead.hidden = true; sBox.hidden = true; strip.classList.add('is-off');
    if (!strip.querySelector('.d-strip__off')) strip.appendChild(el('p', 'd-strip__off', 'Stage thumbnails need the live viewer.'));
    panel.textContent = ''; panel.appendChild(el('p', 'd-note d-note--panel', 'Metadata controls need the live viewer.'));
    setNote(); updateUpload(); layout();
  }
  function hideDim() { view.classList.remove('is-dim', 'is-loading'); }
  /** Fallback only: side A is the stored DNG SDK render of the scene (the reference MOD-ISP is measured against). */
  function applyFallbackA() {
    var s = sceneData(); imgA.src = s.renders.dng_sdk || s.thumb; imgA.alt = 'Pre-rendered image of ' + s.label + ' (DNG SDK)';
    labA.textContent = 'DNG SDK';
    var av = availRenderers(); if (av.indexOf(S.rid) < 0) S.rid = av[0];
    if (S.cmp !== 'off') applyB();
  }
  function fbScene(i) {
    var g = D.scenes[i]; if (!g) return;
    S.scene = i; S.file = null; S.up = -1; paintTiles(); setChip(g.label); applyFallbackA(); editorHref(); layout();
    if (S.cmp !== 'off' && imgB.complete) drawDiff();
  }
  function updateUpload() {
    var f = !!S.file;
    upWrap.classList.toggle('is-active', f); upX.hidden = !f;
    upLabel.textContent = f ? truncName(S.file, 22) : UP_IDLE();
    thumbsEl.classList.toggle('is-quiet', f);
    cmpBtn.hidden = f;
    tiles.forEach(function (b, n) { var cur = f ? -1 : S.scene; b.setAttribute('aria-checked', n === cur ? 'true' : 'false'); b.tabIndex = n === (cur < 0 ? 0 : cur) ? 0 : -1; });
    uploads.forEach(function (u, n) { u.tile.setAttribute('aria-checked', n === S.up ? 'true' : 'false'); });
    if (f && S.up >= 0) revealEl(uploads[S.up].tile, thumbsReady); else if (!f && S.scene >= 0) revealThumb(S.scene, thumbsReady);
    thumbsReady = true;
  }
  // phone and tablet: the scene row scrolls sideways in its own box; bring the chosen thumbnail into view without moving the page
  var thumbsReady = false;
  function revealThumb(i, smooth) { revealEl(tiles[i], smooth); }
  function revealEl(b, smooth) {
    if (!b || thumbsEl.scrollWidth <= thumbsEl.clientWidth + 1) return;
    var l = b.offsetLeft, w = b.offsetWidth, vw = thumbsEl.clientWidth, x = thumbsEl.scrollLeft, pad = 36;
    var to = l < x + pad ? l - pad : (l + w > x + vw - pad ? l + w - vw + pad : x);
    to = Math.max(0, Math.min(thumbsEl.scrollWidth - vw, to));
    if (Math.abs(to - x) < 1) return;
    try { thumbsEl.scrollTo({ left: to, behavior: smooth && !reduce.matches ? 'smooth' : 'auto' }); } catch (e) { thumbsEl.scrollLeft = to; }
  }
  function thumbEdges() {
    var m = thumbsEl.scrollWidth - thumbsEl.clientWidth;
    thumbsEl.classList.toggle('can-left', thumbsEl.scrollLeft > 2); thumbsEl.classList.toggle('can-right', m > 2 && thumbsEl.scrollLeft < m - 2);
    scenesRow.classList.toggle('has-more', m > 2); thPrev.disabled = !(thumbsEl.scrollLeft > 2); thNext.disabled = !(m > 2 && thumbsEl.scrollLeft < m - 2);
  }
  thumbsEl.addEventListener('scroll', thumbEdges, { passive: true });
  function thumbPage(dir) { var d = dir * Math.max(80, thumbsEl.clientWidth * 0.8); try { thumbsEl.scrollBy({ left: d, behavior: reduce.matches ? 'auto' : 'smooth' }); } catch (e) { thumbsEl.scrollLeft += d; } }
  thPrev.addEventListener('click', function () { thumbPage(-1); }); thNext.addEventListener('click', function () { thumbPage(1); });
  // a vertical mouse wheel scrolls the row sideways while it overflows (trackpads already scroll horizontally)
  thumbsEl.addEventListener('wheel', function (e) {
    var m = thumbsEl.scrollWidth - thumbsEl.clientWidth; if (m <= 2 || e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    var x = thumbsEl.scrollLeft; if ((e.deltaY < 0 && x <= 0) || (e.deltaY > 0 && x >= m - 1)) return;   // at an end: let the page scroll
    e.preventDefault(); thumbsEl.scrollLeft = x + (e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY);
  }, { passive: false });
  addEventListener('resize', function () { thumbEdges(); if (S.scene >= 0 && !S.file) revealThumb(S.scene, false); });
  if (window.ResizeObserver) new ResizeObserver(thumbEdges).observe(thumbsEl);
  setTimeout(function () { thumbEdges(); if (S.scene >= 0 && !S.file) revealThumb(S.scene, false); }, 400);
  function truncName(n, max) {
    if (n.length <= max) return n; var h = Math.ceil((max - 1) / 2), t = Math.floor((max - 1) / 2); return n.slice(0, h) + '…' + n.slice(n.length - t);
  }
  function paintTiles() { updateUpload(); }

  /** Open a gallery scene. Resolves once its first frame is on the way to the screen. */
  function openScene(i, user, o) {
    o = o || {};
    var g = D.scenes[i]; if (!g) return Promise.resolve();
    if (S.state === 'failed') { fbScene(i); return Promise.resolve(); }
    if (S.state !== 'ready') { S.scene = i; paintTiles(); setChip(g.label); if (S.state === 'idle') setPoster(); return Promise.resolve(); }
    if (i === S.scene && !S.file && L.current && L.current.gallery === g.id && !o.force) { return Promise.resolve(); }
    closeAdvanced(false, true); if (S.cmp !== 'off') setCompare('off', false, true);
    upThumbFor = null;
    var tok = ++S.tok; S.scene = i; S.file = null; S.up = -1; hideError(); paintTiles(); setChip(g.label); flipReset();
    tiles.forEach(function (b, n) { b.classList.toggle('is-loading', n === i); });
    var hadImage = !canvas.hidden;
    if (!hadImage) showState('Opening ' + g.label, 'Reading the file', 0, true); else beginXfade();
    chain = chain.then(function () {
      if (tok !== S.tok) { stale(); return; }
      return L.openGallery(g.id, g.label).then(function () {
        if (tok !== S.tok) { stale(); return; }
        S.applied = tok; S.applies++;
        tiles[i].classList.remove('is-loading'); beginXfade(); afterFileChange();
        if (user) announce(g.label + ' loaded');
      });
    }).catch(function (e) { if (tok === S.tok) { S.applied = tok; abortXfade(); } tiles.forEach(function (b) { b.classList.remove('is-loading'); }); if (!hadImage) fallback({ kind: 'file', title: 'The sample could not be opened', text: 'The example file could not be read (' + (e && e.message ? e.message : 'unknown error') + ').' }); else showError('The sample could not be opened (' + (e && e.message ? e.message : 'unknown error') + ').'); });
    return chain;
  }
  /* Files the visitor opened this visit get their own tile in the scene row, newest first. The File stays in memory, so a tile
     reopens it without another upload. Its picture is the first rendered frame (grabThumb). */
  var uploads = [], upThumbFor = null;
  function sameFile(a, b) { return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified; }
  function addUpload(file) {
    for (var n = 0; n < uploads.length; n++) if (sameFile(uploads[n].file, file)) return n;
    var name = file.name.replace(/\.dng$/i, ''), b = el('button', 'd-thumb d-thumb--up'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', name); b.setAttribute('data-tip', name);
    var im = el('img'); im.alt = ''; im.width = 160; im.height = 107; b.appendChild(im); b.appendChild(el('span', 'd-thumb__bar')); b.appendChild(el('span', 'd-thumb__tick'));
    var u = { file: file, tile: b, img: im };
    b.addEventListener('click', function () { openUserFile(u.file); });
    thumbsEl.insertBefore(b, thumbsEl.firstChild); uploads.unshift(u); upThumbFor = u;
    return 0;
  }
  /** The first frame of an opened file, as a small picture for its tile. */
  function grabThumb() {
    var u = upThumbFor; if (!u || canvas.width < 2) return; upThumbFor = null;
    try {
      var c = el('canvas'), w = 160, h = 107, k = Math.max(w / canvas.width, h / canvas.height); c.width = w; c.height = h;
      c.getContext('2d').drawImage(canvas, (w - canvas.width * k) / 2, (h - canvas.height * k) / 2, canvas.width * k, canvas.height * k);
      u.img.src = c.toDataURL('image/jpeg', 0.8);
    } catch (e) {}
  }
  function openUserFile(file) {
    hideError();
    if (!/\.dng$/i.test(file.name)) { showError('This file is not a DNG. Convert it with Adobe DNG Converter and try again.'); return; }
    if (S.state !== 'ready') {
      showError(S.state === 'failed' ? (S.failKind === 'webgl2' ? "Opening your own file needs WebGL 2, which this browser doesn't support." : 'Opening your own file needs the live viewer, which did not load.') : 'The live viewer is still loading. Try again in a moment.');
      return;
    }
    if (S.file === file.name && S.up >= 0 && sameFile(uploads[S.up].file, file)) return;
    closeAdvanced(false, true); if (S.cmp !== 'off') setCompare('off', false, true);
    var tok = ++S.tok; flipReset();
    upWrap.classList.add('is-active', 'is-loading'); upLabel.textContent = truncName(file.name, 22); thumbsEl.classList.add('is-quiet');
    tiles.forEach(function (b) { b.setAttribute('aria-checked', 'false'); }); uploads.forEach(function (u) { u.tile.setAttribute('aria-checked', 'false'); });
    beginXfade(); showState('Opening ' + file.name, 'Starting', 0, true);
    chain = chain.then(function () {
      if (tok !== S.tok) { stale(); return; }
      return L.openFile(file).then(function () {
        if (tok !== S.tok) { stale(); return; }
        S.applied = tok; S.applies++;
        S.file = file.name; S.up = addUpload(file); S.fileModel = ((L.meta && L.meta.model) || '').replace(/^(\S+) \1\b/, '$1'); upWrap.classList.remove('is-loading');
        setChip(S.fileModel || 'Unknown camera'); beginXfade(); afterFileChange(); updateUpload(); announce(file.name + ' loaded');
      });
    }).catch(function (e) {
      if (tok !== S.tok) return;
      S.applied = tok; abortXfade();
      upWrap.classList.remove('is-loading'); hideState(); updateUpload();
      showError('This file could not be read as a DNG (' + (e && e.message ? e.message : 'unknown error') + '). Convert it with Adobe DNG Converter and try again.');
    });
  }
  up.addEventListener('click', function () { fileIn.click(); });
  fileIn.addEventListener('change', function () { if (fileIn.files[0]) openUserFile(fileIn.files[0]); fileIn.value = ''; });
  upX.addEventListener('click', function () { openScene(S.scene, true, { force: true }); });
  var dragN = 0;
  function hasFiles(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; }
  frame.addEventListener('dragenter', function (e) { if (!hasFiles(e)) return; dragN++; dropEl.classList.add('is-on'); });
  frame.addEventListener('dragover', function (e) { if (hasFiles(e)) e.preventDefault(); });
  frame.addEventListener('dragleave', function (e) { if (!hasFiles(e)) return; dragN = Math.max(0, dragN - 1); if (!dragN) dropEl.classList.remove('is-on'); });
  frame.addEventListener('drop', function (e) { if (!hasFiles(e)) return; e.preventDefault(); dragN = 0; dropEl.classList.remove('is-on'); var f = e.dataTransfer.files[0]; if (f) openUserFile(f); });

  /** Before the viewer loads: the scene's pre-rendered image, dimmed under a short note. Loaded lazily. */
  function setPoster() { var g = sceneData(); imgA.loading = 'lazy'; imgA.hidden = false; imgA.src = g.renders.dng_sdk || g.thumb; layout(); }
  function startLive() {
    if (S.started) return; S.started = true; S.state = 'loading';
    if (!L.hasWebGL2()) { fallback(L.describe({ kind: 'webgl2' })); return; }      // the viewer cannot run here
    showState('Loading the live viewer', 'The in-browser renderer loads on first use.', 0.02, true);
    if (D.scenes[S.scene]) L.preload(D.scenes[S.scene].id);      // the first image loads alongside the viewer scripts
    L.load().then(function () {
      L.start(canvas);
      S.state = 'ready';
      L.store.on('file:loading', function (p) {
        var line = stateBox.querySelector('p'); if (!stateBox.hidden) { if (line) line.textContent = p.text || ''; setProgress(p.pct || 0); }
      });
      var q = 0, qk = [], qs = '';
      L.store.on('edit:changed', function (ev) {
        qk = qk.concat(ev.keys || []); qs = ev.source;
        noteEdit(ev);
        if (!q) q = requestAnimationFrame(function () { q = 0; var k = qk, s = qs; qk = []; refreshPanel(k); if (adv && adv.refresh) adv.refresh(s, k); scheduleRender(); });
      });
      L.store.on('edit:reset', function () { refreshPanel(); });
      L.store.on('pipeline:changed', function () { scheduleRender(); });
      L.store.on('gl:failed', function () { S.state = 'failed'; fallback(L.describe({ kind: 'crashed' })); });
      installThumbPump(L.backend);
      L.backend.onThumb = function () { if (S.applied !== S.tok) { stale(); return; } paintThumbsSoon(); };
      openScene(S.scene, false, { force: true });
    }).catch(function (e) { fallback(L.describe(e)); });
  }

  /** Work only worth doing once the visitor is looking at the demo: the next tour scenes' data and the advanced editors' scripts. */
  function warm() {
    if (S.warmed || S.state !== 'ready') return; S.warmed = true;
    var go = function () { L.preload(D.scenes[tourIds()[1]].id); L.preload(D.scenes[tourIds()[2]].id); L.editors().catch(function () {}); };
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 200);
  }
  function recompute() {
    var on = (act.view || act.force) && !act.hidden; if (on === act.on) return;
    act.on = on; section.classList.toggle('is-away', !on);
    if (ap) ap.setAway(!on);
    floatUi();
    if (!on) return;
    warm();
    if (S.dirty) { S.dirty = false; scheduleRender(); }
    var b = L.backend; if (b && b._thumbDirty) { b._thumbDirty = false; b.kickThumbs(); }
    shadowKick(false);
  }
  panel.addEventListener('pointerover', function (e) { if (e.target.closest && e.target.closest('[data-adv]')) L.editors().catch(function () {}); });

  /* ---------------------------------------------------------------- tour */
  function tourIds() { var t = D.tourScenes || ['g1', 'g4', 'g6']; return t.map(function (id) { var i = D.scenes.map(function (s) { return s.id; }).indexOf(id); return i < 0 ? 0 : i; }); }
  var ap = null, curTimer = 0;

  /* ---- the cursor. Positions are in frame coordinates; it never receives events. */
  var cur = { x: 0, y: 0, on: false };
  var cs = { x: 0, y: 0, press: 0, raf: 0, hand: cursor.querySelector('.d-cursor__body') };
  var shadowEl = cursor.querySelector('.d-cursor__shadow');
  var sched = requestAnimationFrame;
  // frame animation: when the press ends, play the release frames once
  if (window.MutationObserver) { var wasDown = false, relT = 0; new MutationObserver(function () {
    var d = cursor.classList.contains('is-down'); if (wasDown && !d && cursor.classList.contains('is-on')) { cursor.classList.add('is-release'); clearTimeout(relT); relT = setTimeout(function () { cursor.classList.remove('is-release'); }, 220); } wasDown = d;
  }).observe(cursor, { attributes: true, attributeFilter: ['class'] }); }
  /** The shadow trails the hand (a lerp) and tightens toward it while pressed; the hand itself is placed instantly. */
  function shadowTick() {
    var down = cursor.classList.contains('is-down'), tx = cur.x, ty = cur.y;
    cs.press += ((down ? 1 : 0) - cs.press) * 0.3;
    if (!cs.freeze) { cs.x += (tx - cs.x) * 0.16; cs.y += (ty - cs.y) * 0.16; }
    var lag = Math.min(1, Math.hypot(tx - cs.x, ty - cs.y) / 14);   // 0 at rest
    var off = 1 - 0.7 * cs.press, bx = 8 * off, by = 12 * off;
    shadowEl.style.transform = 'translate(' + (cs.x - tx + bx).toFixed(2) + 'px,' + (cs.y - ty + by).toFixed(2) + 'px)';
    shadowEl.style.opacity = (0.25 + 0.06 * cs.press - 0.05 * lag).toFixed(3);
    var busy = cur.on || Math.abs(tx - cs.x) + Math.abs(ty - cs.y) > 0.1 || Math.abs(cs.press) > 0.01;
    cs.raf = busy && !cs.freeze && act.on ? sched(shadowTick) : 0;
  }
  function shadowKick(snap) { if (cs.freeze || !act.on) return; if (snap) { cs.x = cur.x; cs.y = cur.y; cs.press = 0; } if (!cs.raf) cs.raf = requestAnimationFrame(shadowTick); }
  /** Phones: the hand never leaves the window. Positions are frame coordinates; the frame's place in the window turns them into window ones. */
  function curPlace(x, y) {
    if (isMob() && frame.isConnected) {
      var fr = frame.getBoundingClientRect(), hb = headRow ? headRow.getBoundingClientRect().bottom : 0, vv = window.visualViewport;
      var vw = vv ? vv.width : innerWidth, vh = vv ? vv.height : innerHeight, vt = vv ? vv.offsetTop : 0;
      x = clamp(x, 6 - fr.left, vw - 6 - fr.left); y = clamp(y, Math.max(vt, hb) + 4 - fr.top, vt + vh - 8 - fr.top);
    }
    curPlaceRaw(x, y);
  }
  function curPlaceRaw(x, y) { cur.x = x; cur.y = y; cursor.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; shadowKick(false); }
  function curShow(x, y) {
    clearTimeout(curTimer); cursor.classList.remove('is-on', 'is-pop', 'is-down', 'is-click'); void cursor.offsetWidth;
    curPlace(x, y); cur.on = true; shadowKick(true); cursor.classList.add('is-on', 'is-in');
    curTimer = setTimeout(function () { cursor.classList.remove('is-in'); }, 360);
  }
  /** Pop and vanish. Instant when motion is reduced. */
  function curPop() {
    if (!cur.on) return; cur.on = false; clearTimeout(curTimer);
    cursor.classList.remove('is-in', 'is-down'); cursor.classList.add('is-pop');
    curTimer = setTimeout(function () { cursor.classList.remove('is-on', 'is-pop'); }, 320);
  }
  function curClick() { cursor.classList.remove('is-click'); void cursor.offsetWidth; cursor.classList.add('is-click'); }
  function pointIn(elm, fx, fy) {
    var fr = frame.getBoundingClientRect(), r = elm.getBoundingClientRect();
    return { x: r.left - fr.left + r.width * (fx == null ? 0.5 : fx), y: r.top - fr.top + r.height * (fy == null ? 0.5 : fy), w: r.width };
  }
  function rowFor(key) { return panel.querySelector('.m-row[data-key="' + key + '"]'); }
  /** Where the slider thumb sits for value v: the cursor's tip rests on it. */
  function thumbPt(row, v) {
    var inp = row && row.querySelector('input[type=range]'); if (!inp) return null;
    var p = pointIn(inp, 0, 0.5), r = inp.getBoundingClientRect(); if (r.width < 24 || !rowSeen(r)) return null;
    return { x: p.x + 10 + (r.width - 20) * clamp(row._toPos(v), 0, 1), y: p.y };
  }
  /** The slider can be seen: the panel is open, the row is inside the frame and, on a phone, neither under the pinned
      picture and heading nor below the window. Otherwise the cursor waits on the picture while the value still changes. */
  function rowSeen(r) {
    if (!S.panelOpen) return false;
    var fr = frame.getBoundingClientRect(); if (r.left < fr.left - 1 || r.right > fr.right + 1 || r.top < fr.top || r.bottom > fr.bottom) return false;
    if (mqS.matches) { var vr = view.getBoundingClientRect(); if (r.top < vr.bottom || r.bottom > innerHeight - 8) return false; }
    return true;
  }
  /** The cursor rides the slider thumb. When the visitor scrolls the row out of sight (on a phone: under the pinned picture or below
      the window) it glides onto the picture instead of hanging over the heading, and glides back when the row shows again. */
  function follow(tp) {
    if (!tp && mqS.matches) tp = viewPt(0.5, 0.62);
    if (!tp) return;
    var d = Math.hypot(tp.x - cur.x, tp.y - cur.y);
    if (d > 40) curPlace(cur.x + (tp.x - cur.x) * 0.22, cur.y + (tp.y - cur.y) * 0.22); else curPlace(tp.x, tp.y);
  }
  function viewPt(fx, fy) { var p = pointIn(view, fx, fy); return { x: p.x, y: p.y }; }

  var TOUR_END = 0;
  /* Phones (coarse pointer or narrow window): the tour follows its controls by scrolling the page, and any touch or scroll by the
     visitor stops it. Scrolls made here are timed (autoScrollUntil) so they are not mistaken for the visitor's. */
  var mqM = matchMedia('(pointer: coarse), (max-width: 700px)'), autoScrollUntil = 0, scrollAnim = 0;
  function isMob() { return mqM.matches; }
  function autoScrollTo(y) {
    y = clamp(y, 0, document.documentElement.scrollHeight - innerHeight); var y0 = scrollY, d = y - y0; if (Math.abs(d) < 2) return;
    var ms = Math.max(450, Math.abs(d) / innerHeight * 900), t0 = performance.now(); cancelAnimationFrame(scrollAnim);
    (function f(n) {
      var p = Math.min(1, (n - t0) / ms), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      autoScrollUntil = performance.now() + 250; window.scrollTo({ top: y0 + d * e, behavior: 'instant' });
      if (p < 1 && ap && (ap.state === 'playing' || ap.state === 'paused')) scrollAnim = requestAnimationFrame(f); else scrollBusy = false;
    })(t0); scrollBusy = true;
  }
  var scrollBusy = false;
  /** Resolves once the page has stopped scrolling (the tour's own scroll is over and the position held for two frames), after
      asking again for the element to be brought into view if it still is not. The tour measures and presses only after this. */
  function settled(elm, tile) {
    return new Promise(function (res) {
      var n = 0, last = -1, tries = 0;
      (function f() {
        var y = scrollY;
        if (scrollBusy || Math.abs(y - last) > 0.5) { n = 0; last = y; }
        else if (++n >= 2) {
          if (elm && tries++ < 2 && isMob() && !tile && S.panelOpen && !rowSeen(elm.getBoundingClientRect())) { keepInView(elm, tile); n = 0; }
          else return res();
        }
        requestAnimationFrame(f);
      })();
    });
  }
  /** Phones: bring the element the cursor is about to work on out from under the pinned heading and picture (and above the window edge). */
  function keepInView(elm, tile) {
    if (!isMob() || !elm || !headRow) return;
    var hb = headRow.getBoundingClientRect().bottom, r = elm.getBoundingClientRect(), vr = view.getBoundingClientRect();
    if (tile) { if (r.top >= hb + 6 && r.bottom <= vr.top - 4) return; autoScrollTo(scrollY + r.top - (hb + 6)); return; }
    if (r.top >= vr.bottom + 4 && r.bottom <= innerHeight - 8 && vr.top <= hb + 1) return;
    autoScrollTo(scrollY + r.top - (hb + vr.height + 12));
  }
  /** One cycle of the choreography: the cursor travels to a control, presses it, drags or clicks, and moves on. Every value
      change is the control's own edit, so the viewer, number fields and Auto buttons react as for a visitor.
      Beats are slow on purpose (travel about a second, drags two to three) so a first-time visitor can follow. */
  function tourStays() { return !!S.file || S.scene !== tourIds()[0]; }
  function buildTimeline() {
    var ids = tourIds(), tl = [], c = 0, gates = [], starts = [], marks = {}, st = function () { return L.store; };
    var stay = tourStays();      // on any scene but the startup one, and on an uploaded file, the tour stays on it
    function run(t, fn) { tl.push({ t: t, run: fn }); }
    function tween(t, dur, begin, tick, end) { tl.push({ t: t, dur: dur, ease: 'inout', begin: begin, tick: tick, end: end }); }
    function travel(t, dur, target) {
      var a, b, nx, ny;
      tween(t, dur, function () {
        a = { x: cur.x, y: cur.y }; b = target() || a;
        var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1; nx = -dy / d; ny = dx / d;   // a small arc, like a hand
        a.bow = Math.min(36, d * 0.12);
      }, function (p) { b = target() || b; var k = Math.sin(Math.PI * p) * a.bow; curPlace(a.x + (b.x - a.x) * p + nx * k, a.y + (b.y - a.y) * p + ny * k); }, function () { curPlace(b.x, b.y); });
    }
    var T0 = function () { return fileVal(KEY_T); }, E0 = function () { return fileVal(KEY_E); };
    var Tc = function () { return Math.max(2500, T0() - 2000); }, Tw = function () { return Math.min(12000, T0() + 3000); };
    function toThumb(t, key) { run(t, function () { keepInView(rowFor(key)); }); travel(t, 1.0, function () { return thumbPt(rowFor(key), curVal(key)) || viewPt(0.5, 0.5); }); return t + 1.15; }
    /** Press a slider, drag it through the steps [target, seconds, pause], release. Returns the time after the release. */
    function drag(t, key, steps, name) {
      tl.push({ t: t, gate: function () { var r = rowFor(key); return isMob() ? settled(r && r.querySelector('input[type=range]')) : Promise.resolve(); }, timeout: 3 });   // scroll first, press once it settles
      run(t, function () { var r = rowFor(key); keepInView(r); var tp = thumbPt(r, curVal(key)); if (tp) curPlace(tp.x, tp.y); if (r) r.classList.add('is-drag'); cursor.classList.add('is-down'); });   // measured again just before the press
      var k = t + 0.3;
      steps.forEach(function (sp, n) {
        var a, b, row;
        if (name && n === 1) marks[name] = k + sp[1] * 0.5;
        tween(k, sp[1], function () { a = curVal(key); b = sp[0](); row = rowFor(key); }, function (p) {
          var v = key === KEY_T ? 1e6 / (1e6 / a + (1e6 / b - 1e6 / a) * p) : a + (b - a) * p;
          st().edit(key, v, { final: false, source: 'tour' });
          follow(thumbPt(row, v));
        }, function () { st().edit(key, b, { final: true, source: 'tour' }); var tp = thumbPt(row, b); if (tp) curPlace(tp.x, tp.y); });
        k += sp[1] + (sp[2] || 0);
      });
      run(k, function () { var r = rowFor(key); if (r) r.classList.remove('is-drag'); cursor.classList.remove('is-down'); });
      return k + 0.3;
    }
    /** Travel to a scene thumbnail, click it, wait for the scene to open. On a phone the page first scrolls the scene bar into view
        under the pinned heading; if the thumbnail is outside the bar's visible part, the hand grips the bar and drags it sideways
        (the bar's scrollLeft follows the hand), then moves to the thumbnail. */
    function pick(t, idx, name) {
      starts.push(t);
      var mob = function () { return isMob() && !!headRow; }, plan = null;
      run(t, function () { if (mob()) keepInView(thumbsEl, true); });
      var t1 = t + (mob() ? 0.5 : 0);
      // the bar's visible middle: the hand hovers over the thumbnails there
      var barPt = function (fx) { var p = pointIn(thumbsEl, fx, 0.5); return { x: p.x, y: p.y }; };
      travel(t1, 1.0, function () {
        if (!mob() || thumbsEl.scrollWidth <= thumbsEl.clientWidth + 1) { var q = pointIn(tiles[idx], 0.5, 0.5); return { x: q.x, y: q.y }; }
        return barPt(0.5);
      });
      var t2 = t1 + 1.0;
      if (mob()) tween(t2, 1.5, function () {
        var vw = thumbsEl.clientWidth, x0 = thumbsEl.scrollLeft, b = tiles[idx], max = thumbsEl.scrollWidth - vw;
        var to = clamp(b.offsetLeft + b.offsetWidth / 2 - vw / 2, 0, Math.max(0, max)), d = to - x0;
        plan = { x0: x0, d: d, n: Math.max(1, Math.ceil(Math.abs(d) / (vw * 0.55))), vw: vw, down: false, snap: thumbsEl.style.scrollSnapType };
        thumbsEl.style.scrollSnapType = 'none';
      }, function (p) {
        if (!plan) return;
        if (Math.abs(plan.d) < 2) { var q = pointIn(tiles[idx], 0.5, 0.5); curPlace(cur.x + (q.x - cur.x) * 0.2, cur.y + (q.y - cur.y) * 0.2); return; }
        var n = plan.n, k = Math.min(n - 1, Math.floor(p * n)), lp = p * n - k;       // stroke k of n; each starts with a short return, then the drag
        var grip = lp < 0.2 ? 0 : (lp - 0.2) / 0.8, e = grip * grip * (3 - 2 * grip);
        var dir = plan.d > 0 ? 1 : -1, a = plan.vw * (dir > 0 ? 0.78 : 0.22), len = Math.min(Math.abs(plan.d) / n, plan.vw * 0.56);
        var down = lp >= 0.2; if (down !== plan.down) { plan.down = down; cursor.classList.toggle('is-down', down); }
        var moved = plan.d / n * (k + e); thumbsEl.scrollLeft = plan.x0 + moved;
        var hx = lp < 0.2 ? (k > 0 ? a - dir * len * (1 - lp / 0.2) : a) : a - dir * len * e;                      // the hand moves against the scroll, the content follows
        var bp = pointIn(thumbsEl, 0, 0.5); curPlace(bp.x + hx, bp.y);
      }, function () {
        if (!plan) return; thumbsEl.scrollLeft = plan.x0 + plan.d; thumbsEl.style.scrollSnapType = plan.snap; cursor.classList.remove('is-down'); thumbEdges();
      });
      if (mob()) t2 += 1.5;
      travel(t2, mob() ? 0.7 : 0.01, function () { var q = pointIn(tiles[idx], 0.5, 0.5); return { x: q.x, y: q.y }; });
      t2 += mob() ? 0.7 : 0;
      marks[name] = t2 + 0.1;
      tl.push({ t: t2 + 0.1, gate: function () { return isMob() ? settled(tiles[idx], true) : Promise.resolve(); }, timeout: 3 });
      run(t2 + 0.1, function () { var q = pointIn(tiles[idx], 0.5, 0.5); curPlace(q.x, q.y); cursor.classList.add('is-down'); tiles[idx].classList.add('is-tour-press'); });
      run(t2 + 0.3, function () { cursor.classList.remove('is-down'); tiles[idx].classList.remove('is-tour-press'); curClick(); });
      var g = { t: t2 + 0.32, gate: function () { return openScene(idx, false); }, timeout: 5 }; gates.push(g); tl.push(g);
      return t2 + 0.32 + 0.6;
    }

    run(0, function () { if (!stay) { L.preload(D.scenes[ids[1]].id); L.preload(D.scenes[ids[2]].id); } var p = viewPt(0.66, 0.7); curShow(p.x, p.y); });
    c = 0.9;
    c = toThumb(c, KEY_T) + 0.1;
    marks.press = c + 0.1;
    c = drag(c, KEY_T, [[Tc, 2.2, 0.35], [Tw, 2.8, 0.35], [T0, 1.8, 0]], 'dragT') + 0.3;
    c = toThumb(c, KEY_E) + 0.1;
    c = drag(c, KEY_E, [[function () { return E0() + 1.3; }, 1.8, 0.35], [function () { return E0() - 1.3; }, 2.6, 0.35], [E0, 1.4, 0]]) + 0.4;
    if (!stay) c = pick(c, ids[1], 'click');
    c = toThumb(c, KEY_T) + 0.1;
    c = drag(c, KEY_T, [[Tw, 2.2, 0.35], [T0, 1.6, 0]]) + 0.4;
    if (!stay) c = pick(c, ids[2], 'click2');
    c = toThumb(c, KEY_E) + 0.1;
    c = drag(c, KEY_E, [[function () { return E0() - 0.7; }, 2.0, 0.35], [E0, 1.2, 0]]) + 0.4;
    if (!stay) c = pick(c, ids[0], 'click3');
    c += 0.5; run(c, function () { curPop(); });
    c += 0.9; TOUR_END = c; marks.end = c;
    // a gate that times out jumps to the next click, so a slow scene load never leaves the cursor mid-air
    gates.forEach(function (g, n) { g.skipTo = n + 1 < starts.length ? starts[n + 1] : TOUR_END - 1.4; });
    tl.marks = marks; tl.end = TOUR_END;
    return tl;
  }
  function tourKeys() { return [KEY_T, KEY_TINT, KEY_E, KEY_XY].filter(function (k) { return L.store && L.store.isModified(k); }); }
  /** The visitor changed a metadata control, opened another scene or file, or pressed Stop: the cursor pops away and sliders return to Auto. */
  function onTourStop(e, info) {
    var t = e && e.target && e.target.closest ? e.target : null, keep = null;
    S.replays++;
    cursor.classList.remove('is-down'); curPop();
    Array.prototype.forEach.call(panel.querySelectorAll('.is-drag'), function (r) { r.classList.remove('is-drag'); });
    tiles.forEach(function (b) { b.classList.remove('is-tour-press'); });
    if (!L.store) return;
    if (t && (t.closest('.d-scenes') || e.type === 'drop')) return;   // a scene or file is opening anyway
    var rowEl = t && e.type !== 'stop' && t.closest('[data-key]'); if (rowEl) keep = rowEl.getAttribute('data-key');
    var keys = [KEY_T, KEY_TINT, KEY_XY, KEY_E].filter(function (k) { return k !== keep && L.store.isModified(k); });
    if (keys.length) glideToFile(keys, 240);
  }
  var Autoplay_reduced = NS.Autoplay.reduced();
  function setPlayUi(state) {
    if (Autoplay_reduced) return;
    if (state === 'armed' || (state === 'idle' && S.state !== 'ready')) { ctl.hidden = true; return; }
    ctl.hidden = false;
    var live = state === 'playing' || state === 'paused';
    playC.mode('auto');                                  // Auto interact, or Stop while it runs (no Pause)
    play.hidden = live; stopBtn.hidden = !live;
    if (!live) playC.progress(0);
    if (state === 'finished') curPop();
    tryMe.hidden = !live; floatLive = live; floatUi();
  }
  /* Phones: while it runs, a large Stop button floats at the bottom of the window so it stays in reach wherever the page is scrolled. */
  var floatLive = false, floatStop = el('button', 'btn btn--primary d-autostop'); floatStop.type = 'button'; floatStop.hidden = true;
  floatStop.setAttribute('aria-label', AUTO_NAMES.stop); floatStop.appendChild(icon('stop')); floatStop.appendChild(el('span', null, 'Stop auto interact'));
  document.body.appendChild(floatStop);
  /* Phones: while the Tone curve or White point editor is open, the same kind of floating button closes it, since the sheet's own Back
     button scrolls out of view and the plot takes every touch on it. */
  var floatClose = el('button', 'btn btn--primary d-autostop d-advclose'); floatClose.type = 'button'; floatClose.hidden = true;
  floatClose.setAttribute('aria-label', 'Close the editor and go back to the metadata'); floatClose.appendChild(icon('close')); floatClose.appendChild(el('span', null, 'Close editor'));
  document.body.appendChild(floatClose);
  floatClose.addEventListener('click', function () { closeAdvanced(true); });
  function floatUi() {
    if (floatStop) floatStop.hidden = !(floatLive && isMob() && act.on);
    floatClose.hidden = !(adv && isMob() && act.on);
  }
  /* What takes the demo over from the tour: changing a metadata control (press, key, changed value or tap there), opening another
     scene or file, or the Stop buttons. Hovering, scrolling the page, switching stages, clicking or panning the picture and the rest
     of the panel (tabs, section headings, More sections) leave it running. A touch counts only as a tap (click) or when it moves
     a control (input), never as the start of a page scroll. */
  var TOUR_EVENTS = ['pointerdown', 'keydown', 'drop', 'click', 'input', 'change'];
  var META_CTL = '.m-row, .m-tog, .m-reset, .m-sheet, [data-adv]';
  function tourIgnore(e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return true;
    if (e.type === 'drop') return false;
    if (t.closest('.d-ctl, .d-autostop, .m-hide, .m-back, .d-reopen, .demo-head__tag')) return true;
    if (t === fileIn) return false;
    if (t.closest('.d-thumb, .d-up__x')) return e.type !== 'click' && e.type !== 'keydown';        // opening a scene, or leaving your own file
    if (e.type === 'pointerdown' && e.pointerType === 'touch') return true;            // its click or input decides
    return !(panel.contains(t) && t.closest(META_CTL));
  }
  function startTour() {
    if (Autoplay_reduced) { ctl.hidden = true; return; }
    ap = new NS.Autoplay({
      // threshold 0: the demo's visibility gate (setAway) decides when it may run; a ratio of the section would never be reached
      // on a phone once the open panel makes the section several windows tall
      root: section, timeline: [], duration: 40, ready: readyP, ownScroll: function () { return performance.now() < autoScrollUntil; }, events: TOUR_EVENTS, ignore: tourIgnore, threshold: 0, delay: 0,
      ignoreKey: function (e) { return e.key === ' ' && e.target === view; },
      onState: function (s) { setPlayUi(s); }, onProgress: function (p) { stopC.progress(p); }, onStop: onTourStop,
      onCycle: function () { if (L.store && L.store.modifiedCount()) L.store.reset('all'); }
    });
    function load() {
      var tl = buildTimeline(); ap.tl = tl.sort(function (a, b) { return a.t - b.t; }); ap.duration = tl.end; ap.marks = tl.marks;
    }
    // the timeline reads file values when each beat starts, so it is built once the viewer is ready
    readyP.then(load);
    ap.setAway(!act.on);
    readyP.then(function () { if (ap.state === 'idle') setPlayUi('idle'); });
    // Desktop starts it once, after the viewer has been mostly in view for a second; on phones only the visitor's press starts it.
    // The timeline is rebuilt then, since the scene it works on may no longer be the startup one.
    if (!isMob()) armOnView();
    ap.rebuild = load;
  }
  function armOnView() {
    var go = function () { if (ap.state !== 'idle') return; ap.rebuild(); ap.arm(); };
    if (!window.IntersectionObserver) { readyP.then(go); return; }      // old browsers: don't wait for the scroll position
    var t = 0, io = new IntersectionObserver(function (es) {
      var e = es[es.length - 1]; clearTimeout(t);
      if (!(e.isIntersecting && (e.intersectionRatio >= 0.6 || e.intersectionRect.height >= innerHeight * 0.6))) return;
      t = setTimeout(function () { io.disconnect(); readyP.then(go); }, 1000);
    }, { threshold: [0, 0.3, 0.6, 0.8, 1] });
    io.observe(frame);
  }
  function replay() {
    if (!ap) return;
    closeAdvanced(false, true); if (S.cmp !== 'off') setCompare('off', false, true);
    zp.reset(); if (L.store && L.store.modifiedCount()) L.store.reset('all');
    var gen = ++S.replays;
    Promise.resolve().then(function () {
      if (gen !== S.replays) { stale(); return; }
      if (S.stage !== FINAL) selectStage(FINAL, false, true);
      stripPinned = true; pinRight(); if (pBody) pBody.scrollTop = 0;
      ap.rebuild(); ap.loop = true;                  // Replay runs until Stop or the visitor takes over
      setTimeout(function () { if (gen === S.replays) ap.restart(); else stale(); }, 300);
    });
  }
  play.addEventListener('click', function () {
    if (!ap) return;
    if (ap.state !== 'playing' && ap.state !== 'paused') { autoScrollUntil = performance.now() + 1500; replay(); }
  });
  function stopTour(from) { if (ap && (ap.state === 'playing' || ap.state === 'paused')) ap.stop({ type: 'stop', target: from }); }
  stopBtn.addEventListener('click', function () { stopTour(stopBtn); });
  floatStop.addEventListener('click', function () { stopTour(floatStop); });

  /* ---------------------------------------------------------------- keys */
  frame.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, k = e.key;
    if (t.matches && t.matches('input, select, textarea')) return;
    if (k === 'Escape') {
      if (adv) { closeAdvanced(true); e.preventDefault(); }
      else if (S.cmp !== 'off') { setCompare('off', true); e.preventDefault(); }
      else if (zp.zoomed()) { zp.fit(true); e.preventDefault(); }
      return;
    }
        if (!view.contains(t) && !sheet.contains(t) && !(k === 'c' || k === 'C')) return;
    if (view.contains(t) || k === 'c' || k === 'C') {
      if (k === 'c' || k === 'C') { e.preventDefault(); cycleCompare(); return; }
      if (S.cmp !== 'off') {
        var ids = availRenderers(), i = ids.indexOf(S.rid), n = +k;
        if (n >= 1 && n <= D.renderers.length) { var r = D.renderers[n - 1]; if (r && ids.indexOf(r.id) >= 0) { e.preventDefault(); setRenderer(r.id, true); } }
        else if (k === '[') { e.preventDefault(); setRenderer(ids[(i + ids.length - 1) % ids.length], true); }
        else if (k === ']') { e.preventDefault(); setRenderer(ids[(i + 1) % ids.length], true); }
      }
    }
  });

  /* ---------------------------------------------------------------- start */
  setPanel(S.panelOpen); updateUpload(); paintCells(); stageHeader(false); layout(); editorHref(); setNote(); setChip(sceneData().label);
  pinRight(); stripEdges();
  panel.appendChild(el('p', 'd-note d-note--panel', 'The controls appear when the viewer has loaded a file.'));
  canvas.hidden = true; setPoster(); showState('Live viewer', 'The in-browser renderer loads when this section scrolls into view.', null, true);
  startTour();
  document.addEventListener('visibilitychange', function () { act.hidden = document.hidden; recompute(); });
  if (!window.IntersectionObserver) {
    act.force = true; recompute(); startLive();      // old browsers: don't wait for the scroll position
  } else {
    // Load the viewer scripts and start compiling shaders once the page is idle, before the demo is near: compiling
    // runs in the background and can take seconds on Windows. The image itself still waits for the demo to come near.
    window.addEventListener('load', function () {
      (window.requestIdleCallback || function (f) { setTimeout(f, 1500); })(function () {
        if (S.started || !L.hasWebGL2()) return;
        L.load().then(function () { try { L.start(canvas); } catch (e) {} }).catch(function () {});
      });
    });
    var ioNear = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      act.near = true; ioNear.disconnect(); startLive();
    }, { rootMargin: '400px 0px' });
    ioNear.observe(section);
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      act.view = e.isIntersecting && (e.intersectionRatio >= 0.2 || e.intersectionRect.height >= innerHeight * 0.5); recompute();
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.5, 0.75, 1] }).observe(frame);
  }
  NS.demo = { stale: function () { return S.stale; }, tour: function () { return ap; }, state: S, zoom: zp, setCompare: setCompare, openScene: openScene, selectStage: selectStage, geo: geo, canvas: canvas, imgB: imgB };
})();
