/* Title block and BibTeX, filled from content/*.js. The HTML already holds the same text. */
(function () {
  'use strict';
  var S = window.MODISP_SITE;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }


  window.MODISP_EDITOR_URL = (S && S.editorUrl) || 'editor/index.html';

  /* "advancedDemo.enabled" in content/site.json is the one flag for everything that points to the advanced demo.
     Elements with data-advanced-demo are shown or hidden here; the demo and tutorial read window.MODISP_ADVANCED_DEMO. */
  var ADV = !!(S && S.advancedDemo && S.advancedDemo.enabled);
  window.MODISP_ADVANCED_DEMO = ADV;
  document.documentElement.dataset.advancedDemo = ADV ? 'on' : 'off';
  Array.prototype.forEach.call(document.body.querySelectorAll('[data-advanced-demo]'), function (e) { e.hidden = !ADV; });

  if (S) {
    $('site-title').textContent = S.title + ': ' + S.subtitle;
    if (S.badge) $('site-badge').textContent = S.badge;

    var ul = $('site-authors'); ul.textContent = '';
    S.authors.forEach(function (a) {
      var li = el('li'), an = el('a', 'author', a.name);
      if (a.url) { an.href = a.url; an.target = '_blank'; an.rel = 'noopener'; } else { an.href = '#'; an.setAttribute('data-placeholder', ''); }
      li.appendChild(an);
      a.aff.forEach(function (n) { li.appendChild(el('sup', null, String(n))); });
      if (a.equal) li.appendChild(el('sup', null, '*'));
      ul.appendChild(li);
    });
    var af = $('site-affils'); af.textContent = '';
    S.affiliations.forEach(function (name, i) {
      var s = el('span'); s.appendChild(el('sup', null, String(i + 1))); s.appendChild(document.createTextNode(' ' + name)); af.appendChild(s);
    });
    af.appendChild(el('span', null, S.equalContributionNote));

    Array.prototype.forEach.call(document.querySelectorAll('[data-link]'), function (a) {
      var u = S[a.getAttribute('data-link')]; if (u) a.href = u;
    });
    $('site-foot').firstElementChild.textContent = S.title + ': ' + S.subtitle + ' \u00b7 ' + S.badge;
  }

  // placeholder author links go nowhere
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[data-placeholder]'); if (a) e.preventDefault(); });

  // BibTeX badge: smooth scroll to the Cite section
  var bibBadge = document.querySelector('[data-bibtex]'), cite = $('cite');
  if (bibBadge && cite) bibBadge.addEventListener('click', function (e) {
    e.preventDefault();
    var rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    cite.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', '#cite');
    var h = cite.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  });

  // BibTeX copy button
  var well = $('bib-text'), copy = $('bib-copy'), live = $('bib-live'), timer;
  if (S && S.bibtex) { well.textContent = S.bibtex; copy.hidden = false; }      // no BibTeX yet: the well says Coming soon! and there is nothing to copy
  copy.addEventListener('click', function () {
    var text = well.textContent;
    var done = function () {
      copy.classList.add('is-done'); live.textContent = 'BibTeX copied';
      clearTimeout(timer); timer = setTimeout(function () { copy.classList.remove('is-done'); live.textContent = ''; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, legacy);
    else legacy();
    function legacy() {
      var r = document.createRange(); r.selectNodeContents(well); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { if (document.execCommand('copy')) done(); } catch (e) {}
    }
  });

  // pip install pill: copies the command
  var pip = $('pip-copy'), pipLive = $('pip-live'), pipTimer;
  if (pip) pip.addEventListener('click', function () {
    var cmd = 'pip install modisp';
    var done = function () {
      pip.classList.add('is-done'); pipLive.textContent = 'Copied ' + cmd;
      clearTimeout(pipTimer); pipTimer = setTimeout(function () { pip.classList.remove('is-done'); pipLive.textContent = ''; }, 1800);
    };
    var legacy = function () {
      var t = document.createElement('textarea'); t.value = cmd; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select();
      try { if (document.execCommand('copy')) done(); } catch (e) {}
      t.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cmd).then(done, legacy);
    else legacy();
  });
})();
