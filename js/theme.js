/* Theme toggle in the nav. The inline script in <head> sets the theme before first paint; this wires the button,
   saves an explicit choice and follows the system setting until the visitor has chosen. */
(function () {
  'use strict';
  var KEY = 'modisp-theme', root = document.documentElement, btns = [document.getElementById('theme-toggle'), document.getElementById('theme-fab')].filter(Boolean);
  var mq = null; try { mq = matchMedia('(prefers-color-scheme: dark)'); } catch (e) {}
  function saved() { try { var v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : null; } catch (e) { return null; } }
  function apply(t) {
    root.setAttribute('data-theme', t);
    root.style.colorScheme = t;   /* inline so it beats the system scheme */
    var cs = document.querySelector('meta[name="color-scheme"]'); if (cs) cs.setAttribute('content', t);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t === 'dark' ? '#121315' : '#FBFBFA');
    var next = t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    btns.forEach(function (btn) {
      btn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      btn.setAttribute('aria-label', next); btn.setAttribute('data-tip', next);
      var tip = document.getElementById('tip'); if (tip && tip.classList.contains('is-on') && btn.matches(':hover, :focus-visible')) tip.textContent = next;
    });
  }
  apply(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  btns.forEach(function (btn) { btn.addEventListener('click', function (e) {
    e.stopPropagation();
    var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    apply(t); try { localStorage.setItem(KEY, t); } catch (err) {}
  }); });
  /* iOS Safari restores from the back/forward cache without running scripts: pick up a choice made elsewhere */
  window.addEventListener('pageshow', function (e) { var s = saved(); if (e.persisted && s) apply(s); });
  if (mq) {
    var onSys = function (e) { if (!saved()) apply(e.matches ? 'dark' : 'light'); };
    if (mq.addEventListener) mq.addEventListener('change', onSys); else if (mq.addListener) mq.addListener(onSys);
  }
})();
