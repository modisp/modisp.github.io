/*
 * MOD-ISP UI: namespace, DOM helpers, icons, safe storage.
 * Everything is a classic script attached to the MODISP namespace.
 */
(function (G) {
    'use strict';
    const MODISP = G.MODISP = G.MODISP || {};
    MODISP.ui = MODISP.ui || {};
    MODISP.backends = MODISP.backends || {};

    /** Element builder: h('div', {class, text, onclick, ...}, children). */
    function h(tag, attrs, kids) {
        const e = document.createElement(tag);
        if (attrs) for (const k in attrs) {
            const v = attrs[k];
            if (v == null || v === false) continue;
            if (k === 'class') e.className = v;
            else if (k === 'text') e.textContent = v;
            else if (k === 'html') e.innerHTML = v;
            else if (k === 'style' && typeof v === 'object') { for (const sk in v) { if (sk.startsWith('--')) e.style.setProperty(sk, v[sk]); else e.style[sk] = v[sk]; } }
            else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
            else e.setAttribute(k, v === true ? '' : v);
        }
        if (kids != null) for (const c of [].concat(kids)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
        return e;
    }
    /** Inline SVG icon from the sprite in index.html. */
    function icon(name, cls) {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
        s.setAttribute('aria-hidden', 'true');
        const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        u.setAttribute('href', '#i-' + name);
        s.appendChild(u);
        return s;
    }
    function iconButton(name, label, onclick, cls) {
        const b = h('button', { type: 'button', class: 'ibtn' + (cls ? ' ' + cls : ''), 'aria-label': label, title: label, onclick });
        b.appendChild(icon(name));
        return b;
    }
    /** The one select: native menu behavior, token-styled closed state with the shared chevron.
     *  select(options [[value, label]], value, onChange(value), { label, cls, disabled }) -> wrapper element; `.control` is the <select>. */
    function select(options, value, onChange, o) {
        o = o || {};
        const s = h('select', { class: 'selbox', 'aria-label': o.label || null, title: o.title || null, disabled: o.disabled ? true : null });
        for (const [v, l] of options) s.append(h('option', { value: v, text: l }));
        if (value != null) s.value = String(value);
        if (onChange) s.addEventListener('change', () => onChange(s.value, s));
        const w = h('span', { class: 'selwrap' + (o.cls ? ' ' + o.cls : '') }, [s, icon('chev-down', 'selchev')]);
        w.control = s;
        return w;
    }
    const store = {
        get(k) { try { return G.localStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { G.localStorage.setItem(k, v); return true; } catch (e) { return false; } },
        del(k) { try { G.localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } },
    };
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const raf = fn => G.requestAnimationFrame(fn);
    /** Leading + trailing throttle. */
    function throttle(fn, ms) {
        let last = 0, timer = null, args;
        return function (...a) {
            args = a;
            const now = performance.now(), wait = ms - (now - last);
            if (wait <= 0) { last = now; fn(...args); }
            else if (!timer) timer = setTimeout(() => { timer = null; last = performance.now(); fn(...args); }, wait);
        };
    }
    function fmtMs(ms) { return ms < 10 ? ms.toFixed(1) : ms.toFixed(0); }
    function fmtBytes(n) { return n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : (n / 1e3).toFixed(0) + ' kB'; }
    /** The single stored copy of a gallery asset: gallery/<id>/data.js (DNG as base64) and baselines.js (data: URIs), loaded with a <script> (works on file:// and http). */
    function galleryData(key) {
        MODISP.galleryData = MODISP.galleryData || {};
        if (MODISP.galleryData[key] != null) return Promise.resolve(MODISP.galleryData[key]);
        const id = key.split('/')[0], file = key.indexOf('/') > 0 ? 'baselines.js' : 'data.js';
        return new Promise((res, rej) => {
            const el = document.createElement('script'); el.src = 'gallery/' + id + '/' + file;
            el.onload = () => { el.remove(); MODISP.galleryData[key] != null ? res(MODISP.galleryData[key]) : rej(new Error('no data in ' + file)); };
            el.onerror = () => { el.remove(); rej(new Error('gallery/' + id + '/' + file + ' is not present')); };
            document.head.appendChild(el);
        });
    }
    function b64ToBytes(b64) { const bin = atob(b64), n = bin.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = bin.charCodeAt(i); return a; }
    MODISP.ui.util = { galleryData, b64ToBytes, h, icon, iconButton, select, ls: store, clamp, raf, throttle, fmtMs, fmtBytes };
})(window);
