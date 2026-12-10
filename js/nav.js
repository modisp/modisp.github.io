/* Nav: a full-width bar until the header buttons have scrolled under it, a pill after. Visible at first paint and while the page rests at the top.
   Once scrolled it shows on scroll, pointer move near its edge or keyboard focus, and fades out after a short idle (not while hovered or focused).
   Marks the section under the 35% line and draws a progress line along its button as that section scrolls past. */
(function () {
  'use strict';
  var nav = document.getElementById('nav');
  var links = Array.prototype.slice.call(nav.querySelectorAll('.nav__link'));
  var list = nav.querySelector('.nav__list');
  var pill = nav.querySelector('.nav__pill');
  var track = nav.querySelector('.nav__track');
  var fill = nav.querySelector('.nav__fill');
  var tog = document.getElementById('nav-tog'), fab = document.getElementById('theme-fab');
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var tops = [], ends = [], rects = [], linksW = 0, linksEnd = 56;   // linksEnd: page y of the bottom of the header's Code / Paper / BibTeX buttons
  var hdrLinks = document.getElementById('site-links');
  var active = -1, queued = false, shown = false, hideTimer = 0, lastAct = 0;
  var IDLE_MS = 2500;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');

  function measure() {
    var y = window.scrollY, vh = window.innerHeight;
    tops = secs.map(function (s) { return s.getBoundingClientRect().top + y; });
    ends = tops.map(function (t, i) { return i + 1 < tops.length ? tops[i + 1] : document.documentElement.scrollHeight - vh * 0.65; });
    if (hdrLinks) linksEnd = hdrLinks.getBoundingClientRect().bottom + y;
    var lr = list.getBoundingClientRect();
    rects = links.map(function (a) { var r = a.getBoundingClientRect(); return { x: r.left - lr.left, w: r.width }; });
    list.style.setProperty('--w', lr.width + 'px');
    // the theme toggle has collapsed by then, so the pill is only as wide as the links
    var lastR = rects[rects.length - 1], padX = parseFloat(getComputedStyle(list).paddingLeft) || 0;
    linksW = lastR.x + lastR.w + padX;
    pill.style.width = linksW + 'px';
    nav.style.setProperty('--pill-w', Math.ceil(linksW + 2) + 'px');
  }

  function place(i, instant) {
    var r = rects[i]; if (!r) return;
    var inset = Math.round(r.x), right = Math.round(linksW - r.x - r.w);
    if (instant) { pill.style.transition = 'none'; track.style.transition = 'none'; }
    pill.style.clipPath = 'inset(0 ' + right + 'px 0 ' + inset + 'px round 999px)';
    track.style.transform = 'translateX(' + r.x + 'px) scaleX(' + r.w + ')';
    if (instant) { void pill.offsetWidth; pill.style.transition = ''; track.style.transition = ''; }
  }

  function update() {
    queued = false;
    var y = window.scrollY, vh = window.innerHeight;
    // bar until the header's Code / Paper / BibTeX buttons have scrolled up under it, then pill;
    // the switch point is the bar's bottom edge crossing the buttons' bottom edge, with 48px hysteresis on the way back
    var navH = nav.offsetHeight || 56, switchY = linksEnd - navH;
    var wantBar = nav.classList.contains('is-bar') ? y < switchY : y < switchY - 48;
    if (matchMedia('(max-width: 639px)').matches) wantBar = false;
    if (wantBar !== nav.classList.contains('is-bar')) { nav.classList.toggle('is-bar', wantBar); if (wantBar) show(); }
    if (tog) { var hideTog = !nav.classList.contains('is-bar') || matchMedia('(max-width: 639px)').matches; tog.inert = hideTog; if (hideTog) tog.setAttribute('aria-hidden', 'true'); else tog.removeAttribute('aria-hidden'); }
    // phone: the round theme button follows the same rule (shown up to 80px, back at 56px)
    if (fab) {
      var phone = matchMedia('(max-width: 639px)').matches, wantFab = phone && (fab.classList.contains('is-on') ? y <= 80 : y <= 56);
      if (wantFab !== fab.classList.contains('is-on')) fab.classList.toggle('is-on', wantFab);
      fab.inert = !wantFab; if (wantFab) fab.removeAttribute('aria-hidden'); else fab.setAttribute('aria-hidden', 'true');
    }
    var line = y + vh * 0.35, i = 0;
    for (var k = 0; k < tops.length; k++) if (line >= tops[k]) i = k;
    var p = Math.min(1, Math.max(0, (line - tops[i]) / Math.max(1, ends[i] - tops[i])));
    // the title block has no content to scroll through: its line runs from the top until the demo reaches the 35% line
    if (i === 0) p = Math.min(1, Math.max(0, y / Math.max(1, tops[1] - vh * 0.35)));
    if (y + vh >= document.documentElement.scrollHeight - 2) { i = tops.length - 1; p = 1; }
    if (i !== active) {
      var first = active < 0;
      active = i;
      links.forEach(function (a, n) { if (n === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      place(i, first);
    }
    fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }

  // any activity shows the nav and restarts the idle timer
  function holds() { return nav.matches(':hover') || !!nav.querySelector(':focus-visible'); }
  function arm() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { if (performance.now() - lastAct < IDLE_MS - 50 || holds() || window.scrollY < 8 || (nav.classList.contains('is-bar') && !matchMedia('(max-width: 639px)').matches)) arm(); else hide(); }, IDLE_MS);
  }
  function show() { lastAct = performance.now(); if (!shown || !nav.classList.contains('is-shown')) { shown = true; nav.classList.add('is-shown'); } arm(); }
  function hide() { shown = false; nav.classList.remove('is-shown'); }
  function nearEdge(e) {
    var r = nav.getBoundingClientRect(), pad = 56;
    return e.clientY < r.bottom + pad && e.clientY > r.top - pad && e.clientX > r.left - pad && e.clientX < r.right + pad;
  }
  function edgeBand(e) {
    var phone = matchMedia('(max-width: 639px)').matches;
    return phone ? e.clientY > innerHeight - 96 : e.clientY < 96;
  }

  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }

  function remeasure() { measure(); if (active >= 0) place(active, true); queue(); }

  addEventListener('scroll', function () { queue(); show(); }, { passive: true });
  addEventListener('wheel', show, { passive: true });
  addEventListener('touchmove', show, { passive: true });
  addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; if (shown ? nearEdge(e) : edgeBand(e)) show(); }, { passive: true });
  nav.addEventListener('pointerenter', show);
  nav.addEventListener('focusin', show);
  nav.addEventListener('focusout', arm);
  addEventListener('resize', remeasure);
  if (window.ResizeObserver) new ResizeObserver(function () { remeasure(); }).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  addEventListener('load', remeasure);

  links.forEach(function (a, n) {
    a.addEventListener('click', function (e) {
      var t = secs[n]; if (!t) return;
      e.preventDefault();
      if (t.id === 'top') scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
      else t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', a.getAttribute('href'));
      show();
    });
  });

  measure(); queue();
  show();      // visible from the top of the page
})();
