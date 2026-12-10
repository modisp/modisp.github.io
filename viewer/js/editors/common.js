/*
 * MOD-ISP editors: shared helpers (DOM builders, canvas setup, theme colours, rAF-throttled change emitter).
 * Classic script; attaches to MODISP.editors.util.
 */
(function (G) {
    'use strict';
    const MODISP = G.MODISP = G.MODISP || {};
    MODISP.editors = MODISP.editors || {};

    // ---- DOM ---------------------------------------------------------------------------------
    function el(tag, attrs, kids) {
        const e = document.createElement(tag);
        if (attrs) for (const k in attrs) {
            const v = attrs[k];
            if (v == null || v === false) continue;
            if (k === 'class') e.className = v;
            else if (k === 'text') e.textContent = v;
            else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
            else e.setAttribute(k, v === true ? '' : v);
        }
        if (kids) for (const c of [].concat(kids)) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
        return e;
    }

    /** Numeric field: shows fixed decimals, commits on Enter/blur, arrow keys step. */
    function numField(opts) {
        const input = el('input', { type: 'text', inputmode: 'decimal', class: 'ed-num', spellcheck: 'false',
            'aria-label': opts.label || null, size: opts.size || 7 });
        const dec = opts.decimals == null ? 3 : opts.decimals;
        let val = null;
        const fmt = v => { const t = Math.abs(v).toFixed(dec), neg = v < 0 && +t !== 0; return (neg ? '\u2212' : opts.signed && +t !== 0 ? '+' : '') + t; };
        function set(v) {
            val = v;
            if (document.activeElement !== input) input.value = v == null || !isFinite(v) ? '' : fmt(v);
        }
        function commit() {
            const v = parseFloat(input.value.replace(/\u2212/g, '-'));
            if (isFinite(v)) { opts.onCommit(opts.min != null ? Math.max(opts.min, Math.min(opts.max, v)) : v); }
            input.value = val == null ? '' : fmt(val);
        }
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') { commit(); input.blur(); }
            else if (e.key === 'Escape') { input.value = val == null ? '' : fmt(val); input.blur(); e.stopPropagation(); }
            else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                const st = (opts.step || Math.pow(10, -dec)) * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
                const v = parseFloat(input.value.replace(/\u2212/g, '-'));
                if (isFinite(v)) { input.value = fmt(v + st); commit(); }
            }
        });
        input.addEventListener('blur', () => { input.value = val == null ? '' : fmt(val); });
        input.addEventListener('focus', () => input.select());
        input.addEventListener('change', commit);
        return { el: input, set };
    }

    // ---- icons (same 16 px, 1.5 px stroke glyphs as the sprite in index.html) --------------------------
    const ICONS = {
        reset: '<path d="M3.2 8a4.8 4.8 0 1 0 1.6-3.6"/><path d="M3 2.6v3h3"/>',
        plus: '<path d="M8 3.4v9.2M3.4 8h9.2"/>',
        chev: '<path d="M4 6.25l4 4 4-4"/>',
    };
    function icon(name) {
        const w = document.createElement('span'); w.className = 'ed-ic';
        w.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
        return w;
    }
    function iconButton(name, label, onClick) { return el('button', { type: 'button', class: 'ed-ibtn', 'aria-label': label, title: label, onclick: onClick }, [icon(name)]); }

    /**
     * One control row on the shared grid: label (80 px) | value (64 px) | unit (24 px) | reset (24 px).
     * opts: { label, tip, control (element), unit, wide (control spans value and unit), onReset }.
     * The reset slot is always reserved; it is hidden with visibility until setModified(true).
     */
    function ctlRow(opts) {
        const rst = opts.onReset ? iconButton('reset', 'Reset ' + opts.label.toLowerCase() + ' to the file value', opts.onReset) : el('span', { class: 'ed-ibtn ed-ibtn-ph' });
        rst.classList.add('ed-rst'); rst.style.visibility = 'hidden';
        const lab = el('span', { class: 'ed-lab', text: opts.label, title: opts.tip || opts.label });
        const val = el('span', { class: 'ed-cell' + (opts.wide ? ' wide' : '') }, opts.control ? [opts.control] : []);
        const kids = [lab, val];
        if (!opts.wide) kids.push(el('span', { class: 'ed-unit', text: opts.unit || '' }));
        kids.push(rst);
        const row = el('div', { class: 'ed-row' + (opts.wide ? ' wide' : '') }, kids);
        return { el: row, value: val, setModified(m) { if (opts.onReset) rst.style.visibility = m ? 'visible' : 'hidden'; } };
    }

    /** Labelled field row: <label><span>text</span>control</label>. */
    function row(label, control, cls) {
        return el('label', { class: 'ed-field ' + (cls || '') }, [el('span', { class: 'ed-lab', text: label }), control]);
    }

    /** Segmented control: items [{id,label,title}], onSelect(id). Returns {el, set(id)}. */
    function segmented(items, onSelect, aria) {
        const root = el('div', { class: 'ed-seg', role: 'radiogroup', 'aria-label': aria || null });
        const btns = items.map(it => el('button', { type: 'button', class: 'ed-seg-btn', role: 'radio', 'aria-checked': 'false',
            title: it.title || null, 'data-id': it.id, text: it.label, onclick: () => { set(it.id); onSelect(it.id); } }));
        btns.forEach(b => root.append(b));
        function set(id) { btns.forEach(b => { const on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }); }
        return { el: root, set };
    }

    function toggle(label, onChange, title) {
        const input = el('input', { type: 'checkbox' });
        input.addEventListener('change', () => onChange(input.checked));
        const lab = el('label', { class: 'ed-check', title: title || null }, [input, el('span', { text: label })]);
        return { el: lab, set: v => { input.checked = !!v; }, input };
    }

    function button(label, onClick, title, cls) {
        return el('button', { type: 'button', class: 'ed-btn ' + (cls || ''), title: title || null, text: label, onclick: onClick });
    }

    /** The shared select (same markup and classes as MODISP.ui.util.select); value, disabled and replaceChildren (options) act on the <select>. */
    function select(items, onChange, aria) {
        const s = el('select', { class: 'selbox', 'aria-label': aria || null }, items.map(i => el('option', { value: i[0], text: i[1] })));
        s.addEventListener('change', () => onChange(s.value));
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        svg.setAttribute('class', 'ic selchev'); svg.setAttribute('aria-hidden', 'true'); use.setAttribute('href', '#i-chev-down'); svg.appendChild(use);
        const w = el('span', { class: 'selwrap' }, [s, svg]);
        Object.defineProperties(w, { value: { get: () => s.value, set: v => { s.value = v; } }, disabled: { get: () => s.disabled, set: v => { s.disabled = !!v; } } });
        w.replaceChildren = (...k) => s.replaceChildren(...k);
        w.control = s;
        return w;
    }

    // ---- theme colours for canvas ------------------------------------------------------------------
    const FALLBACK = { 'bg-2': '#222222', 'bg-3': '#2b2b2b', 'bg-4': '#353535', 'line': '#333333', 'line-strong': '#474747',
        'fg-0': '#ececec', 'fg-1': '#b8b8b8', 'fg-2': '#909090', 'fg-3': '#5e5e5e', 'accent': '#5aa0f2', 'accent-soft': 'rgba(90,160,242,.16)',
        'warn': '#d6a329', 'err': '#e5645c', 'data-neg': '#4f8fd8', 'data-pos': '#e0903a',
        'font-ui': 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' };
    let themeGen = 0;
    try { new MutationObserver(() => themeGen++).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] }); } catch (e) { /* ignore */ }
    if (G.matchMedia) try { G.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => themeGen++); } catch (e) { /* ignore */ }

    /** Resolved token values (cached; refreshed when the theme attribute changes). */
    function colors(node) {
        if (colors._gen === themeGen && colors._c) return colors._c;
        const cs = getComputedStyle(node || document.documentElement), c = {};
        for (const k in FALLBACK) c[k] = (cs.getPropertyValue('--' + k) || '').trim() || FALLBACK[k];
        colors._c = c; colors._gen = themeGen;
        return c;
    }

    function parseColor(s) {
        s = String(s).trim();
        let m = /^#([0-9a-f]{3,8})$/i.exec(s);
        if (m) {
            let h = m[1];
            if (h.length === 3) h = h.replace(/./g, '$&$&');
            return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
        }
        m = /rgba?\(([^)]+)\)/.exec(s);
        if (m) { const p = m[1].split(/[,\s/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
        return [128, 128, 128, 1];
    }
    const alpha = (c, a) => { const p = parseColor(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + (p[3] * a).toFixed(3) + ')'; };
    function mix(a, b, t) {
        const p = parseColor(a), q = parseColor(b);
        return 'rgb(' + Math.round(p[0] + (q[0] - p[0]) * t) + ',' + Math.round(p[1] + (q[1] - p[1]) * t) + ',' + Math.round(p[2] + (q[2] - p[2]) * t) + ')';
    }

    // ---- canvas ------------------------------------------------------------------------------------
    /**
     * HiDPI canvas filling its wrapper. draw callback gets (ctx, w, h) in CSS pixels.
     * opts.aspect fixes width:height; otherwise the wrapper's height is used (or opts.height).
     */
    function makeCanvas(wrap, opts) {
        opts = opts || {};
        const canvas = el('canvas', { class: 'ed-canvas', tabindex: opts.focusable ? '0' : null });
        wrap.append(canvas);
        const ctx = canvas.getContext('2d');
        const st = { canvas, ctx, w: 0, h: 0, dpr: 1, onResize: null };
        function size() {
            const r = wrap.getBoundingClientRect();
            let w = Math.max(40, Math.floor(r.width)), h = opts.aspect ? Math.round(w / opts.aspect) : Math.max(40, Math.floor(r.height || opts.height || 200));
            if (opts.maxH && h > opts.maxH) { h = opts.maxH; if (opts.aspect) w = Math.round(h * opts.aspect); }
            const dpr = Math.min(3, G.devicePixelRatio || 1);
            if (w === st.w && h === st.h && dpr === st.dpr) return false;
            st.w = w; st.h = h; st.dpr = dpr;
            canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
            canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
            return true;
        }
        st.begin = function () { ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); ctx.clearRect(0, 0, st.w, st.h); return ctx; };
        let ro = null;
        if (G.ResizeObserver) { ro = new ResizeObserver(() => { if (size() && st.onResize) st.onResize(); }); ro.observe(wrap); }
        size();
        st.destroy = () => { if (ro) ro.disconnect(); canvas.remove(); };
        st.size = size;
        return st;
    }

    // ---- scheduling / change emission ------------------------------------------------------------------
    const raf = G.requestAnimationFrame ? G.requestAnimationFrame.bind(G) : f => setTimeout(f, 16);
    const caf = G.cancelAnimationFrame ? G.cancelAnimationFrame.bind(G) : clearTimeout;

    /** Coalesce calls into one per animation frame. */
    function frame(fn) {
        let id = 0;
        const req = () => { if (!id) id = raf(() => { id = 0; fn(); }); };
        req.cancel = () => { if (id) { caf(id); id = 0; } };
        return req;
    }

    /** onChange throttled to rAF during drags; final() flushes immediately with {final:true}. */
    function emitter(getCb) {
        let pending = null, id = 0;
        const flush = () => { id = 0; if (pending) { const p = pending; pending = null; getCb()(p.v(), { final: false }); } };
        return {
            push(valueFn) { pending = { v: valueFn }; if (!id) id = raf(flush); },
            final(valueFn) { if (id) { caf(id); id = 0; } pending = null; getCb()(valueFn(), { final: true }); },
            cancel() { if (id) { caf(id); id = 0; } pending = null; }
        };
    }

    // ---- falloff ---------------------------------------------------------------------------------------
    const E45 = Math.exp(-4.5);
    /** Weight for normalised distance d = |x - x0| / r. Cosine and gaussian are C1 at d = 0 and reach 0 at d = 1. */
    function falloff(kind, d) {
        if (d >= 1) return 0;
        if (d < 0) d = -d;
        if (kind === 'linear') return 1 - d;
        if (kind === 'gaussian') return (Math.exp(-4.5 * d * d) - E45) / (1 - E45);
        return 0.5 * (1 + Math.cos(Math.PI * d));
    }

    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const FALLOFFS = [['cosine', 'Cosine'], ['gaussian', 'Gaussian'], ['linear', 'Linear']];

    MODISP.editors.util = { el, numField, row, icon, iconButton, ctlRow, segmented, toggle, button, select, colors, parseColor, alpha, mix, makeCanvas,
        raf, caf, frame, emitter, falloff, clamp, FALLOFFS };
})(typeof window !== 'undefined' ? window : self);
