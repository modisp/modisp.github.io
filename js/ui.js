/* Small shared kit: icons, element helper, tooltip, Auto / Advanced / Pause-Replay buttons, segmented switch.
   Exposed as MODISP.kit. */
(function () {
  'use strict';
  var NS = window.MODISP = window.MODISP || {};
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  var ICON = {
    upload: ['M12 15V4.5', 'M7.5 9L12 4.5 16.5 9', 'M5 15v3.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V15'],
    split: ['M4 5.5h16v13H4z', 'M12 5.5v13'],
    close: ['M6.5 6.5l11 11', 'M17.5 6.5l-11 11'],
    chevR: ['M9 6l6 6-6 6'], chevL: ['M15 6l-6 6 6 6'], chevU: ['M6 15l6-6 6 6'], chevD: ['M6 9l6 6 6-6'],
    sliders: ['M4 7h9', 'M17 7h3', 'M4 17h3', 'M11 17h9', 'M15 4.5v5', 'M9 14.5v5'],
    pause: ['M7.6 5.6h2.8v12.8H7.6z', 'M13.6 5.6h2.8v12.8h-2.8z'], play: ['M8.4 5.6v12.8L18.6 12z'], stop: ['M6.6 6.6h10.8v10.8H6.6z'],
    replay: ['M4.2 12a7.8 7.8 0 1 0 2.4-5.6', 'M4.2 4.4v4.6h4.6'],
    // pointing hand that moves the controls, with two motion strokes
    auto: ['M9 14.5V5.5a1.5 1.5 0 0 1 3 0v5a1.5 1.5 0 0 1 3 0v.5a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0V16c0 3.5-2.5 6-6 6h-1.6c-2 0-3.3-.8-4.3-2.2L4.6 15.6a1.5 1.5 0 0 1 2.4-1.8z', 'M2.6 5.2l2.2 1.3', 'M2.2 9.4h2.5'],
    err: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M12 8v5', 'M12 16.2v.1'],
    check: ['M5 12.5l4.5 4.5L19 7.5'],
    copy: ['M10 8.5h8a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-8a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 10 8.5z', 'M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5']
  };
  function icon(name) {
    var s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    ICON[name].forEach(function (d) { var p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', d); s.appendChild(p); });
    return s;
  }

  /* ------------------------------------------------------------ tooltip (one node, delegated) */
  var tipEl = null, tipTimer = 0, tipFor = null, hoverOK = matchMedia('(hover: hover)').matches;
  function tipNode() {
    if (tipEl) return tipEl;
    tipEl = el('div', 'tip'); tipEl.id = 'tip'; tipEl.setAttribute('role', 'tooltip'); document.body.appendChild(tipEl); return tipEl;
  }
  function tipShow(t) {
    var text = t.getAttribute('data-tip'); if (!text) return;
    var n = tipNode(); n.textContent = text; tipFor = t; t.setAttribute('aria-describedby', 'tip');
    n.style.left = '0px'; n.style.top = '0px';
    var r = t.getBoundingClientRect(), w = n.offsetWidth, h = n.offsetHeight;
    var x = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8), y = r.top - h - 8;
    if (y < 8) y = r.bottom + 8;
    n.style.left = Math.round(x) + 'px'; n.style.top = Math.round(y) + 'px'; n.classList.add('is-on');
  }
  function tipHide() {
    clearTimeout(tipTimer); if (!tipEl) return; tipEl.classList.remove('is-on');
    if (tipFor) { tipFor.removeAttribute('aria-describedby'); tipFor = null; }
  }
  document.addEventListener('pointerover', function (e) {
    if (!hoverOK || e.pointerType === 'touch') return;
    var t = e.target.closest && e.target.closest('[data-tip]'); if (!t || t === tipFor) return;
    tipHide(); tipTimer = setTimeout(function () { tipShow(t); }, 500);
  });
  document.addEventListener('pointerout', function (e) { if (e.pointerType === 'touch') return; var t = e.target.closest && e.target.closest('[data-tip]'); if (t) tipHide(); });
  document.addEventListener('focusin', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t && e.target.matches(':focus-visible')) { tipHide(); tipShow(t); } });
  document.addEventListener('focusout', tipHide);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') tipHide(); });
  document.addEventListener('pointerdown', tipHide, true);
  window.addEventListener('scroll', tipHide, { passive: true });

  /* ------------------------------------------------------------ buttons */
  /* Reset: set(true) means the control already shows the file's value, so the button is dimmed and does nothing */
  function autoBtn(tip) {
    var b = el('button', 'auto-btn', 'Reset'); b.type = 'button'; b.setAttribute('aria-disabled', 'true'); if (tip) b.setAttribute('data-tip', tip);
    return { el: b, set: function (atFile) { b.setAttribute('aria-disabled', atFile ? 'true' : 'false'); } };
  }
  function advBtn(label) {
    var b = el('button', 'adv-btn'); b.type = 'button'; b.setAttribute('aria-label', label); b.setAttribute('aria-expanded', 'false');
    b.appendChild(icon('sliders')); b.appendChild(el('span', null, 'Advanced')); return b;
  }
  var RING = '<svg class="play-btn__ring" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><circle class="trk" cx="14" cy="14" r="12.5"/><circle class="arc" cx="14" cy="14" r="12.5"/></svg>';
  var MODES = { pause: ['Pause', 'pause'], play: ['Play', 'play'], replay: ['Replay', 'replay'], stop: ['Stop', 'stop'], resume: ['Resume', 'play'], auto: ['Auto interact', 'auto'] };
  /* o.names: {mode: accessible name and tooltip}, for buttons whose short label needs context */
  function playBtn(o) {
    var names = (o && o.names) || {};
    var b = el('button', 'play-btn'); b.type = 'button';
    var ic = el('span', 'play-btn__ic'); ic.innerHTML = RING; var lab = el('span');
    b.appendChild(ic); b.appendChild(lab);
    var cur = null;
    function mode(m) {
      if (m === cur) return; cur = m; b.setAttribute('data-mode', m); lab.textContent = MODES[m][0]; b.setAttribute('aria-label', names[m] || MODES[m][0]);
      if (names[m]) b.setAttribute('data-tip', names[m]); else b.removeAttribute('data-tip');
      var old = ic.querySelector('svg:not(.play-btn__ring)'); if (old) old.remove(); ic.appendChild(icon(MODES[m][1]));
    }
    return { el: b, mode: mode, progress: function (p) { b.style.setProperty('--p', clamp(p, 0, 1).toFixed(4)); } };
  }

  /* roving radiogroup helper: arrows, Home/End move and select */
  function roving(items, onPick, opts) {
    opts = opts || {};
    items.forEach(function (b, i) {
      b.addEventListener('keydown', function (e) {
        var n = items.length, j = null, k = e.key;
        if (k === 'ArrowRight' || (!opts.horizontalOnly && k === 'ArrowDown')) j = opts.wrap ? (i + 1) % n : Math.min(n - 1, i + 1);
        else if (k === 'ArrowLeft' || (!opts.horizontalOnly && k === 'ArrowUp')) j = opts.wrap ? (i + n - 1) % n : Math.max(0, i - 1);
        else if (k === 'Home') j = 0; else if (k === 'End') j = n - 1;
        if (j != null) { e.preventDefault(); e.stopPropagation(); onPick(j); items[j].focus(); }
      });
    });
  }

  /* segmented switch: items [{id,label}], returns {el, set(id)}; role is tablist or radiogroup */
  function segmented(items, onPick, o) {
    o = o || {}; var tabs = o.role === 'tablist';
    var root = el('div', 'switch'); root.style.setProperty('--cols', items.length); root.setAttribute('role', tabs ? 'tablist' : 'radiogroup'); if (o.label) root.setAttribute('aria-label', o.label);
    var thumb = el('span', 'switch__thumb'); thumb.setAttribute('aria-hidden', 'true'); root.appendChild(thumb);
    var btns = items.map(function (it, i) {
      var b = el('button', 'switch__tab', it.label); b.type = 'button'; b.setAttribute('role', tabs ? 'tab' : 'radio'); b.dataset.id = it.id;
      b.addEventListener('click', function () { set(it.id); onPick(it.id); }); root.appendChild(b); return b;
    });
    function set(id) {
      btns.forEach(function (b, i) { var on = b.dataset.id === id; b.setAttribute(tabs ? 'aria-selected' : 'aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; if (on) root.style.setProperty('--col', i); });
    }
    roving(btns, function (j) { set(items[j].id); onPick(items[j].id); }, { horizontalOnly: true, wrap: true });
    set(o.selected || items[0].id);
    return { el: root, set: set, btns: btns };
  }

  NS.kit = { el: el, clamp: clamp, icon: icon, autoBtn: autoBtn, advBtn: advBtn, playBtn: playBtn, roving: roving, segmented: segmented, tipHide: tipHide, tipShow: tipShow };
})();
