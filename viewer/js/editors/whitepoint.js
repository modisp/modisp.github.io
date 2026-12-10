/*
 * MOD-ISP white point editor: CIE 1931 xy chromaticity diagram.
 *   MODISP.editors.whitepoint.mount(el, {value:[x,y], fileValue:[x,y], onChange(v,{final}), illuminants?:[{xy,label}], color?})
 *     -> {update(value), setHistogram(h), destroy()}
 * Also exposes the colour maths for testing: MODISP.editors.whitepoint.math = {cct, planckXY, isothermPoint, ...}.
 * CCT/Duv: nearest point on the Planckian locus in CIE 1960 uv (Ohno 2013 definition, dense log-spaced table with segment
 * interpolation), locus from Robertson's CIE 1960 uv table (cubic Hermite in mired; Kim et al. 2002 kept as a cross-check).
 * The panel's "DNG temperature/tint" is Color.xyToTempTint (SDK dng_temperature) and is labelled separately.
 */
(function (G) {
    'use strict';
    const MODISP = G.MODISP = G.MODISP || {};
    MODISP.editors = MODISP.editors || {};
    const U = MODISP.editors.util;

    // ---- colour maths ---------------------------------------------------------------------------------------
    const T_MIN = 1667, T_MAX = 25000;
    /** Kim et al. cubic spline approximation of the Planckian locus, xy for T in [1667, 25000] K. */
    function kimXY(T) {
        T = Math.max(T_MIN, Math.min(T_MAX, T));
        const t1 = 1e3 / T, t2 = t1 * t1, t3 = t2 * t1;
        const x = T <= 4000 ? -0.2661239 * t3 - 0.2343589 * t2 + 0.8776956 * t1 + 0.179910
            : -3.0258469 * t3 + 2.1070379 * t2 + 0.2226347 * t1 + 0.240390;
        const y = T <= 2222 ? -1.1063814 * x * x * x - 1.34811020 * x * x + 2.18555832 * x - 0.20219683
            : T <= 4000 ? -0.9549476 * x * x * x - 1.37418593 * x * x + 2.09137015 * x - 0.16748867
                : 3.0817580 * x * x * x - 5.87338670 * x * x + 3.75112997 * x - 0.37001483;
        return [x, y];
    }
    // Robertson (1968) isotemperature table, CIE 1960 uv of the Planckian locus at mired r (r, u, v)
    const RT = [[0, 0.18006, 0.26352], [10, 0.18066, 0.26589], [20, 0.18133, 0.26846], [30, 0.18208, 0.27119], [40, 0.18293, 0.27407],
        [50, 0.18388, 0.27709], [60, 0.18494, 0.28021], [70, 0.18611, 0.28342], [80, 0.18740, 0.28668], [90, 0.18880, 0.28997],
        [100, 0.19032, 0.29326], [125, 0.19462, 0.30141], [150, 0.19962, 0.30921], [175, 0.20525, 0.31647], [200, 0.21142, 0.32312],
        [225, 0.21807, 0.32909], [250, 0.22511, 0.33439], [275, 0.23247, 0.33904], [300, 0.24010, 0.34308], [325, 0.24792, 0.34655],
        [350, 0.25591, 0.34951], [375, 0.26400, 0.35200], [400, 0.27218, 0.35407], [425, 0.28039, 0.35577], [450, 0.28863, 0.35714],
        [475, 0.29685, 0.35823], [500, 0.30505, 0.35907], [525, 0.31320, 0.35968], [550, 0.32129, 0.36011], [575, 0.32931, 0.36038],
        [600, 0.33724, 0.36051]];
    const RN = RT.length;
    // Catmull-Rom style tangents for non-uniform spacing, cubic Hermite in mired
    const RM = RT.map((p, i) => {
        const a = RT[Math.max(0, i - 1)], b = RT[Math.min(RN - 1, i + 1)], dr = b[0] - a[0];
        return [(b[1] - a[1]) / dr, (b[2] - a[2]) / dr];
    });
    /** CIE 1960 uv of the Planckian locus at temperature T (1667 K to infinity), cubic Hermite through Robertson's table. */
    function planckUV(T) {
        const r = Math.max(0, Math.min(600, 1e6 / T));
        let i = 0; while (i < RN - 2 && r > RT[i + 1][0]) i++;
        const a = RT[i], b = RT[i + 1], h = b[0] - a[0], t = (r - a[0]) / h, t2 = t * t, t3 = t2 * t;
        const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
        return [h00 * a[1] + h10 * h * RM[i][0] + h01 * b[1] + h11 * h * RM[i + 1][0], h00 * a[2] + h10 * h * RM[i][1] + h01 * b[2] + h11 * h * RM[i + 1][1]];
    }
    const xyToUV = (x, y) => { const d = -2 * x + 12 * y + 3; return [4 * x / d, 6 * y / d]; };
    const uvToXY = (u, v) => { const d = 2 * u - 8 * v + 4; return [3 * u / d, 2 * v / d]; };
    const planckXY = T => { const q = planckUV(T); return uvToXY(q[0], q[1]); };

    // dense table, log-spaced
    const NT = 1800, LOCUS = [];
    for (let i = 0; i <= NT; i++) { const T = T_MIN * Math.pow(T_MAX / T_MIN, i / NT); const uv = planckUV(T); LOCUS.push({ T, u: uv[0], v: uv[1] }); }

    /** Unit normal (pointing to +v, "above" the locus) of the Planckian locus in uv at T. */
    function locusNormal(T) {
        const a = planckUV(T * 0.995), b = planckUV(T * 1.005);
        const du = b[0] - a[0], dv = b[1] - a[1], n = Math.hypot(du, dv);
        return [dv / n, -du / n];
    }
    /** uv of the point at signed distance duv from the locus along the isotherm of T. */
    function isothermUV(T, duv) { const p = planckUV(T), n = locusNormal(T); return [p[0] + duv * n[0], p[1] + duv * n[1]]; }
    const isothermPoint = (T, duv) => { const q = isothermUV(T, duv); return uvToXY(q[0], q[1]); };

    /** CCT (K) and signed Duv (+ above the locus) of an xy chromaticity. inRange false when outside 1667-25000 K or |Duv| > 0.05. */
    function cct(xy) {
        const q = xyToUV(xy[0], xy[1]);
        let bi = 0, bd = Infinity;
        for (let i = 0; i <= NT; i++) { const d = (LOCUS[i].u - q[0]) ** 2 + (LOCUS[i].v - q[1]) ** 2; if (d < bd) { bd = d; bi = i; } }
        let best = { d: Math.sqrt(bd), lt: Math.log(LOCUS[bi].T), i: bi };
        for (const j of [bi - 1, bi + 1]) {
            if (j < 0 || j > NT) continue;
            const a = LOCUS[Math.min(bi, j)], b = LOCUS[Math.max(bi, j)];
            const sx = b.u - a.u, sy = b.v - a.v, L2 = sx * sx + sy * sy;
            const t = Math.max(0, Math.min(1, ((q[0] - a.u) * sx + (q[1] - a.v) * sy) / L2));
            const px = a.u + t * sx, py = a.v + t * sy, d = Math.hypot(q[0] - px, q[1] - py);
            if (d < best.d) best = { d, lt: Math.log(a.T) + t * (Math.log(b.T) - Math.log(a.T)), i: bi };
        }
        // refine on the exact spline (the table segments are chords)
        let T = Math.exp(best.lt);
        for (let it = 0; it < 4; it++) {
            const p = planckUV(T), a = planckUV(T * 0.999), b = planckUV(T * 1.001);
            const tx = b[0] - a[0], ty = b[1] - a[1], dT = 0.002 * T;
            const s = ((q[0] - p[0]) * tx + (q[1] - p[1]) * ty) / (tx * tx + ty * ty);
            T = Math.max(T_MIN, Math.min(T_MAX, T + s * dT));
        }
        const p = planckUV(T), n = locusNormal(T);
        const duv = (q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1];
        return { T, duv, inRange: best.i > 0 && best.i < NT && Math.abs(duv) <= 0.05 };
    }


    // gamut primaries (CIE 1931 xy) and the reference whites offered in the menu
    const SRGB = [[0.64, 0.33], [0.30, 0.60], [0.15, 0.06]];
    const PROPHOTO = [[0.7347, 0.2653], [0.1596, 0.8404], [0.0366, 0.0001]];
    const REFERENCE = [['D50', 'D50, 5003 K, ICC profile connection space white', [0.34567, 0.35850]], ['D55', 'D55, 5503 K, mid-morning daylight', [0.33242, 0.34743]],
        ['D65', 'D65, 6504 K, average daylight, sRGB white', [0.31271, 0.32902]]];
    const inv = [[3.2404542, -1.5371385, -0.4985314], [-0.9692660, 1.8760108, 0.0415560], [0.0556434, -0.2040259, 1.0572252]]; // XYZ -> linear sRGB, for the diagram fill
    const ISOTHERMS = [2000, 2500, 3000, 3500, 4000, 5000, 6500, 8000, 10000];
    const LABEL_ORDER = [2000, 3000, 4000, 5000, 6500, 10000, 2500, 3500, 8000];

    function mount(root, opts) {
        opts = opts || {};
        let cur = (opts.value || [0.3127, 0.3290]).slice();
        let fileV = opts.fileValue ? opts.fileValue.slice() : null;
        const cb = () => opts.onChange || (() => {});
        const em = U.emitter(cb);
        const CM = () => opts.color || (typeof Color !== 'undefined' ? Color : null);
        const shortLab = (il, i) => { const m = /\(([^)]+)\)/.exec(il.label || ''); return m ? m[1] : (il.label || 'Illuminant ' + (i + 1)); };

        // ---- DOM: plot (fills the window), legend, tools, readouts. Nothing scrolls.
        const host = U.el('div', { class: 'ed-root ed-wp' });
        const wrap = U.el('div', { class: 'ed-wp-plot' });
        const cv = U.makeCanvas(wrap, { focusable: true });
        cv.canvas.setAttribute('role', 'application');
        cv.canvas.setAttribute('aria-label', 'CIE 1931 xy chromaticity diagram. Drag or use the arrow keys to move the white point. Shift keeps the correlated color temperature.');
        host.append(wrap);

                const legend = U.el('div', { class: 'ed-legend ed-wp-legend', 'aria-label': 'Legend' }, [
            U.el('span', { class: 'ed-lg' }, [U.el('i', { class: 'ed-sw dotted' }), 'sRGB']),
            U.el('span', { class: 'ed-lg' }, [U.el('i', { class: 'ed-sw dashed' }), 'ProPhoto RGB']),
            U.el('span', { class: 'ed-lg' }, [U.el('i', { class: 'ed-sw solid' }), 'Planckian locus']),
            U.el('span', { class: 'ed-lg' }, [U.el('i', { class: 'ed-sw ring' }), 'As shot']),
            U.el('span', { class: 'ed-lg' }, [U.el('i', { class: 'ed-sw dot' }), 'Current']),
            (opts.illuminants || []).length ? U.el('span', { class: 'ed-lg', title: 'CalibrationIlluminant1 and CalibrationIlluminant2 of the profile' }, [U.el('i', { class: 'ed-sw diamond' }), 'Calibration']) : null
        ]);
        host.append(legend);

        const fitBtn = U.button('Zoom to fit', () => { fitView(); redraw(); }, 'Show the whole spectral locus', 'ed-btn-sm');
        const refSel = U.select([['', 'Set to D50, D55 or D65']].concat(REFERENCE.map(r => [r[0], r[1]])), v => {
            const r = REFERENCE.find(q => q[0] === v); if (r) commit(r[2].slice(), true); refSel.value = '';
        }, 'Set the white point to a reference white');
        refSel.classList.add('ed-select-wide');

        // readouts: two small tables on the shared label | value | unit | reset grid
        const reset = () => { if (fileV) commit(fileV.slice(), true); };
        const fx = U.numField({ label: 'CIE x', decimals: 4, step: 0.001, onCommit: v => commit([v, cur[1]], true) });
        const fy = U.numField({ label: 'CIE y', decimals: 4, step: 0.001, onCommit: v => commit([cur[0], v], true) });
        const outCCT = U.el('output', { class: 'ed-out', 'aria-label': 'Correlated color temperature' });
        const outDuv = U.el('output', { class: 'ed-out', 'aria-label': 'Duv' });
        const fT = U.numField({ label: 'Temperature', decimals: 0, step: 10, onCommit: v => {
            const C = CM(); if (!C) return; const tt = C.xyToTempTint(cur); commit(C.tempTintToXY(Math.max(2000, Math.min(50000, v)), tt[1]), true); } });
        const fTint = U.numField({ label: 'Tint', decimals: 0, step: 1, signed: true, onCommit: v => {
            const C = CM(); if (!C) return; const tt = C.xyToTempTint(cur); commit(C.tempTintToXY(tt[0], v), true); } });
        const rows = {
            x: U.ctlRow({ label: 'CIE x', tip: 'CIE 1931 x chromaticity of the white point', control: fx.el, onReset: reset }),
            y: U.ctlRow({ label: 'CIE y', tip: 'CIE 1931 y chromaticity of the white point', control: fy.el, onReset: reset }),
            cct: U.ctlRow({ label: 'CCT', tip: 'Correlated color temperature: nearest point on the Planckian locus (Ohno)', control: outCCT, unit: 'K' }),
            duv: U.ctlRow({ label: 'Duv', tip: 'Signed distance from the Planckian locus in CIE 1960 uv; positive above the locus', control: outDuv }),
            t: U.ctlRow({ label: 'Temperature', tip: 'Temperature slider value of the panel (DNG SDK dng_temperature)', control: fT.el, unit: 'K', onReset: reset }),
            ti: U.ctlRow({ label: 'Tint', tip: 'Tint slider value of the panel (DNG SDK dng_temperature)', control: fTint.el, onReset: reset }),
        };
        host.append(U.el('div', { class: 'ed-readouts' }, [
            U.el('div', { class: 'ed-group' }, [U.el('div', { class: 'ed-gtitle', text: 'Chromaticity' }), rows.x.el, rows.y.el, rows.cct.el, rows.duv.el]),
            U.el('div', { class: 'ed-group' }, [U.el('div', { class: 'ed-gtitle', text: 'Panel values' }), rows.t.el, rows.ti.el, U.el('div', { class: 'ed-gtitle ed-gtitle-gap', text: 'Reference white' }), refSel])
        ]));
        root.append(host);

        // ---- view transform
        const M = { l: 56, r: 14, t: 12, b: 44 };
        const VW = 0.86, VH = 0.92, VX = 0.37, VY = 0.45; // default view: x -0.06..0.80, y -0.01..0.91
        const view = { cx: VX, cy: VY, s: 500, fit: 500 };
        // the plot rectangle is exactly the default view (x -0.06 to 0.80, y -0.01 to 0.91), centered in the space the controls leave
        function plotRect() {
            const aw = cv.w - M.l - M.r, ah = cv.h - M.t - M.b, s = Math.min(aw / VW, ah / VH);
            return { x: M.l + (aw - VW * s) / 2, y: M.t + (ah - VH * s) / 2, w: VW * s, h: VH * s };
        }
        function fitView() {
            const p = plotRect();
            view.fit = p.w / VW; view.s = view.fit; view.cx = VX; view.cy = VY;
        }
        const px = (x, y) => { const p = plotRect(); return [p.x + p.w / 2 + (x - view.cx) * view.s, p.y + p.h / 2 - (y - view.cy) * view.s]; };
        const unpx = (X, Y) => { const p = plotRect(); return [view.cx + (X - p.x - p.w / 2) / view.s, view.cy - (Y - p.y - p.h / 2) / view.s]; };
        fitView();
        cv.onResize = () => { const f = view.s / view.fit; fitView(); view.s = view.fit * f; redraw(); };

        // ---- spectral locus
        const locus = (MODISP.editors.cie1931 && MODISP.editors.cie1931.locus) ? MODISP.editors.cie1931.locus() : [];
        let cx0 = 0, cy0 = 0; for (const r of locus) { cx0 += r[1]; cy0 += r[2]; } cx0 /= locus.length || 1; cy0 /= locus.length || 1;

        // ---- gamut fill (cached offscreen)
        const off = document.createElement('canvas'), offCtx = off.getContext('2d');
        let fillKey = '';
        function buildFill() {
            const p = plotRect(), key = [cv.w, cv.h, view.cx.toFixed(5), view.cy.toFixed(5), view.s.toFixed(3)].join();
            if (key === fillKey) return;
            fillKey = key;
            const W = Math.max(8, Math.min(220, Math.round(p.w / 2))), H = Math.max(8, Math.min(240, Math.round(p.h / 2)));
            off.width = W; off.height = H;
            const img = offCtx.createImageData(W, H), d = img.data;
            for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
                const xy = unpx(p.x + (i + 0.5) / W * p.w, p.y + (j + 0.5) / H * p.h), x = xy[0], y = xy[1];
                const o = (j * W + i) * 4;
                if (y <= 0.001 || x <= 0 || x + y >= 1) continue;
                const X = x / y, Z = (1 - x - y) / y;
                let r = inv[0][0] * X + inv[0][1] + inv[0][2] * Z, g = inv[1][0] * X + inv[1][1] + inv[1][2] * Z, b = inv[2][0] * X + inv[2][1] + inv[2][2] * Z;
                r = Math.max(0, r); g = Math.max(0, g); b = Math.max(0, b);
                const m = Math.max(r, g, b); if (m <= 0) continue;
                const enc = v => { v /= m; return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); };
                d[o] = enc(r); d[o + 1] = enc(g); d[o + 2] = enc(b); d[o + 3] = 255;
            }
            offCtx.putImageData(img, 0, 0);
        }

        // ---- drawing
        const draw = U.frame(render);
        function label(ctx, C, txt, x, y) { ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = U.alpha(C['bg-2'], 0.85); ctx.strokeText(txt, x, y); ctx.fillText(txt, x, y); }
        function redraw() { draw(); }
        let hover = null, dragging = false, panning = null, keyHeld = {};

        function niceStep() {
            const target = 56 / view.s;
            for (const s of [0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005]) if (s <= target * 1.4) return s;
            return 0.0005;
        }

        function render() {
            const C = U.colors(host), ctx = cv.begin(), p = plotRect();
            ctx.font = '11px ' + C['font-ui'];
            ctx.textBaseline = 'middle';

            // grid (clipped to the plot)
            ctx.save(); ctx.beginPath(); ctx.rect(p.x, p.y, p.w, p.h); ctx.clip();
            const st = niceStep(), dec = st >= 0.1 ? 1 : st >= 0.01 ? 2 : 3;
            const tl = unpx(p.x, p.y + p.h), tr = unpx(p.x + p.w, p.y);
            ctx.lineWidth = 1; ctx.strokeStyle = C['line'];
            ctx.beginPath();
            for (let x = Math.ceil(tl[0] / st) * st; x <= tr[0]; x += st) { const X = Math.round(px(x, 0)[0]) + 0.5; ctx.moveTo(X, p.y); ctx.lineTo(X, p.y + p.h); }
            for (let y = Math.ceil(tl[1] / st) * st; y <= tr[1]; y += st) { const Y = Math.round(px(0, y)[1]) + 0.5; ctx.moveTo(p.x, Y); ctx.lineTo(p.x + p.w, Y); }
            ctx.stroke();

            const lp = new Path2D();
            locus.forEach((r, i) => { const q = px(r[1], r[2]); if (i) lp.lineTo(q[0], q[1]); else lp.moveTo(q[0], q[1]); });
            lp.closePath();

            // approximate sRGB-clamped colors inside the locus (always on)
            if (locus.length) {
                buildFill();
                ctx.save(); ctx.clip(lp); ctx.globalAlpha = U.parseColor(C['bg-2'])[0] > 128 ? 0.34 : 0.24; ctx.imageSmoothingEnabled = true;
                ctx.drawImage(off, p.x, p.y, p.w, p.h); ctx.restore();
            }

            // gamut triangles: outlines only, labeled at a vertex
            const tris = [[PROPHOTO, [6, 4], C['fg-2'], 'ProPhoto RGB', 0, 'right'], [SRGB, [1.5, 3], C['fg-1'], 'sRGB', 0, 'left']];
            for (const [tri, dash, col] of tris) {
                ctx.beginPath(); tri.forEach((q, i) => { const a = px(q[0], q[1]); i ? ctx.lineTo(a[0], a[1]) : ctx.moveTo(a[0], a[1]); }); ctx.closePath();
                ctx.setLineDash(dash); ctx.lineWidth = 1; ctx.strokeStyle = col; ctx.stroke(); ctx.setLineDash([]);
            }
            ctx.lineWidth = 1.5; ctx.strokeStyle = C['fg-1']; ctx.stroke(lp);
            ctx.fillStyle = C['fg-1'];
            { const a = px(SRGB[0][0], SRGB[0][1]); ctx.textAlign = 'right'; label(ctx, C, 'sRGB', a[0] - 6, a[1] + 11); }
            { const a = px(PROPHOTO[0][0], PROPHOTO[0][1]); ctx.fillStyle = C['fg-2']; ctx.textAlign = 'right'; label(ctx, C, 'ProPhoto RGB', a[0] + 4, a[1] + 14); }

            // Planckian locus
            ctx.beginPath();
            for (let i = 0; i <= 160; i++) { const T = T_MIN * Math.pow(T_MAX / T_MIN, i / 160), q = planckXY(T), a = px(q[0], q[1]); i ? ctx.lineTo(a[0], a[1]) : ctx.moveTo(a[0], a[1]); }
            ctx.lineWidth = 1; ctx.strokeStyle = C['fg-0']; ctx.globalAlpha = 0.85; ctx.stroke(); ctx.globalAlpha = 1;

            // isotherms
            const placed = [];
            const duvHalf = view.s > view.fit * 2.5 ? 0.008 : 0.014;
            for (const T of ISOTHERMS) {
                const a = isothermPoint(T, duvHalf), b = isothermPoint(T, -duvHalf);
                const A = px(a[0], a[1]), B = px(b[0], b[1]);
                ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineWidth = 1; ctx.strokeStyle = C['fg-1']; ctx.stroke();
            }
            ctx.fillStyle = C['fg-2']; ctx.textAlign = 'left';
            (opts.illuminants || []).forEach((il, i) => { const q = px(il.xy[0], il.xy[1]); placed.push([q[0] - 6, q[1] - 8, ctx.measureText(shortLab(il, i)).width + 16, 16]); });
            for (const T of LABEL_ORDER) {
                const b = isothermPoint(T, -duvHalf), B = px(b[0], b[1]);
                const txt = T + ' K', w = ctx.measureText(txt).width;
                const rect = [B[0] - 2, B[1] + 2, w + 4, 14];
                if (placed.some(r => rect[0] < r[0] + r[2] && rect[0] + rect[2] > r[0] && rect[1] < r[1] + r[3] && rect[1] + rect[3] > r[1])) continue;
                placed.push(rect);
                label(ctx, C, txt, B[0], B[1] + 9);
            }
            ctx.restore();

            // wavelength ticks and labels (nm), outside the locus
            ctx.save();
            ctx.fillStyle = C['fg-2'];
            for (const r of locus) {
                if (![460, 470, 480, 490, 500, 510, 520, 540, 560, 580, 600, 620].includes(r[0])) continue;
                const q = px(r[1], r[2]);
                if (q[0] < p.x || q[0] > p.x + p.w || q[1] < p.y || q[1] > p.y + p.h) continue;
                const dx = r[1] - cx0, dy = r[2] - cy0, n = Math.hypot(dx, dy);
                const ux = dx / n, uy = -dy / n;
                ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + ux * 4, q[1] + uy * 4); ctx.strokeStyle = C['fg-1']; ctx.lineWidth = 1; ctx.stroke();
                ctx.textAlign = ux < -0.3 ? 'right' : ux > 0.3 ? 'left' : 'center';
                label(ctx, C, String(r[0]), q[0] + ux * 7, q[1] + uy * 8);
            }
            ctx.restore();

            // axes: ticks and numbers outside the plot, titles outside the numbers
            ctx.strokeStyle = C['line-strong']; ctx.lineWidth = 1; ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);
            ctx.fillStyle = C['fg-2']; ctx.textAlign = 'center';
            ctx.beginPath();
            for (let x = Math.ceil(tl[0] / st) * st; x <= tr[0]; x += st) {
                const X = px(x, 0)[0]; if (X < p.x - 1 || X > p.x + p.w + 1) continue;
                const Xc = Math.round(X) + 0.5; ctx.moveTo(Xc, p.y + p.h); ctx.lineTo(Xc, p.y + p.h + 4);
                ctx.fillText(x.toFixed(dec), X, p.y + p.h + 12);
            }
            ctx.textAlign = 'right';
            for (let y = Math.ceil(tl[1] / st) * st; y <= tr[1]; y += st) {
                const Y = px(0, y)[1]; if (Y < p.y - 1 || Y > p.y + p.h + 1) continue;
                const Yc = Math.round(Y) + 0.5; ctx.moveTo(p.x, Yc); ctx.lineTo(p.x - 4, Yc);
                ctx.fillText(y.toFixed(dec), p.x - 7, Y);
            }
            ctx.strokeStyle = C['line-strong']; ctx.stroke();
            ctx.fillStyle = C['fg-1']; ctx.textAlign = 'center';
            ctx.fillText('CIE x', p.x + p.w / 2, cv.h - 9);
            ctx.save(); ctx.translate(11, p.y + p.h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('CIE y', 0, 0); ctx.restore();

            ctx.save(); ctx.beginPath(); ctx.rect(p.x, p.y, p.w, p.h); ctx.clip();

            // calibration illuminants of the profile
            (opts.illuminants || []).forEach((il, i) => {
                const q = px(il.xy[0], il.xy[1]); ctx.beginPath();
                ctx.moveTo(q[0], q[1] - 5); ctx.lineTo(q[0] + 5, q[1]); ctx.lineTo(q[0], q[1] + 5); ctx.lineTo(q[0] - 5, q[1]); ctx.closePath();
                ctx.lineWidth = 1.2; ctx.strokeStyle = C['fg-1']; ctx.stroke();
                ctx.fillStyle = C['fg-2']; ctx.textAlign = 'left'; label(ctx, C, shortLab(il, i), q[0] + 8, q[1] + 1);
            });

            const cc = cct(cur), curPx = px(cur[0], cur[1]);
            if (dragging || hover === 'point') {
                const foot = isothermPoint(cc.T, 0), F = px(foot[0], foot[1]);
                ctx.beginPath(); ctx.moveTo(curPx[0], curPx[1]); ctx.lineTo(F[0], F[1]);
                ctx.setLineDash([2, 2]); ctx.strokeStyle = C['accent']; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
            }
            // as-shot marker
            if (fileV) {
                const q = px(fileV[0], fileV[1]);
                const moved = Math.hypot(q[0] - curPx[0], q[1] - curPx[1]) > 12;
                if (moved) {
                    const ang = Math.atan2(q[1] - curPx[1], q[0] - curPx[0]);
                    ctx.beginPath(); ctx.moveTo(curPx[0] + Math.cos(ang) * 7, curPx[1] + Math.sin(ang) * 7); ctx.lineTo(q[0] - Math.cos(ang) * 6, q[1] - Math.sin(ang) * 6);
                    ctx.setLineDash([1, 3]); ctx.strokeStyle = C['fg-2']; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
                }
                ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, 7); ctx.lineWidth = 1.5; ctx.strokeStyle = C['fg-0']; ctx.stroke();
                ctx.fillStyle = C['fg-0'];
                // label in the first free corner around the marker (not over a calibration label, the current point or the frame)
                const lab = 'As shot', lw = ctx.measureText(lab).width, ils = (opts.illuminants || []).map((il, i) => { const a = px(il.xy[0], il.xy[1]); return [a[0] - 6, a[1] - 8, ctx.measureText(shortLab(il, i)).width + 16, 16]; });
                ils.push([curPx[0] - 8, curPx[1] - 8, 16, 16]);
                let spot = null;
                for (const [dx, dy] of [[1, -1], [-1, -1], [1, 1], [-1, 1], [1, -2.2], [-1, -2.2]]) {
                    const lx = q[0] + dx * 9, ly = q[1] + dy * 10, r = [dx > 0 ? lx : lx - lw, ly - 7, lw, 14];
                    if (r[0] < p.x + 2 || r[0] + r[2] > p.x + p.w - 2 || r[1] < p.y + 2 || r[1] + r[3] > p.y + p.h - 2) continue;
                    if (ils.some(o => r[0] < o[0] + o[2] && r[0] + r[2] > o[0] && r[1] < o[1] + o[3] && r[1] + r[3] > o[1])) continue;
                    spot = { lx, ly, dx }; break;
                }
                if (!spot) spot = { lx: q[0] + 9, ly: q[1] - 10, dx: 1 };
                ctx.textAlign = spot.dx < 0 ? 'right' : 'left';
                label(ctx, C, lab, spot.lx, spot.ly);
            }
            // current point
            ctx.beginPath(); ctx.arc(curPx[0], curPx[1], 5.5, 0, 7);
            ctx.fillStyle = C['accent']; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = C['bg-2']; ctx.stroke();
            ctx.restore();
            readouts();
        }

        function readouts() {
            const cc = cct(cur);
            fx.set(cur[0]); fy.set(cur[1]);
            outCCT.textContent = cc.inRange ? String(Math.round(cc.T)) : (cc.T <= T_MIN * 1.01 ? '< 1667' : cc.T >= T_MAX * 0.99 ? '> 25000' : '—');
            outDuv.textContent = (cc.duv >= 0 ? '+' : '−') + Math.abs(cc.duv).toFixed(4);
            rows.cct.el.title = cc.inRange ? '' : 'Outside 1667 to 25000 K or |Duv| above 0.05: no CCT';
            const C = CM(); if (C) { const tt = C.xyToTempTint(cur); fT.set(tt[0]); fTint.set(tt[1]); }
            const mod = !!fileV && (Math.abs(cur[0] - fileV[0]) > 1e-6 || Math.abs(cur[1] - fileV[1]) > 1e-6);
            for (const k of ['x', 'y', 't', 'ti']) rows[k].setModified(mod);
        }

        // ---- interaction
        function clampXY(xy) { let x = U.clamp(xy[0], 0.0005, 0.8), y = U.clamp(xy[1], 0.0005, 0.9); if (x + y > 0.999) { const s = 0.999 / (x + y); x *= s; y *= s; } return [x, y]; }
        function commit(xy, final) {
            cur = clampXY(xy);
            redraw();
            if (final) em.final(() => cur.slice()); else em.push(() => cur.slice());
        }
        const evPos = e => { const r = cv.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        let lockT = 6500;
        function dragTo(e) {
            const P = evPos(e); let xy = unpx(P[0], P[1]);
            if (e.shiftKey) {
                const uv = xyToUV(xy[0], xy[1]), p0 = planckUV(lockT), n = locusNormal(lockT);
                const duv = (uv[0] - p0[0]) * n[0] + (uv[1] - p0[1]) * n[1];
                xy = isothermPoint(lockT, U.clamp(duv, -0.08, 0.08));
            } else lockT = cct(xy).T;
            commit(xy, false);
        }
        cv.canvas.addEventListener('pointerdown', e => {
            cv.canvas.focus({ preventScroll: true });
            const P = evPos(e);
            if (e.button === 1 || (e.button === 0 && keyHeld[' '])) {
                panning = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy }; cv.canvas.setPointerCapture(e.pointerId); e.preventDefault(); return;
            }
            if (e.button !== 0) return;
            if (fileV) { const q = px(fileV[0], fileV[1]); if (Math.hypot(q[0] - P[0], q[1] - P[1]) < 9 && Math.hypot(px(cur[0], cur[1])[0] - P[0], px(cur[0], cur[1])[1] - P[1]) > 9) { commit(fileV.slice(), true); return; } }
            const p = plotRect(); if (P[0] < p.x || P[0] > p.x + p.w || P[1] < p.y || P[1] > p.y + p.h) return;
            dragging = true; lockT = cct(cur).T; cv.canvas.setPointerCapture(e.pointerId);
            dragTo(e); cv.canvas.classList.add('dragging');
        });
        cv.canvas.addEventListener('pointermove', e => {
            if (panning) {
                view.cx = panning.cx - (e.clientX - panning.x) / view.s; view.cy = panning.cy + (e.clientY - panning.y) / view.s; redraw(); return;
            }
            const P = evPos(e);
            if (dragging) { dragTo(e); return; }
            const q = px(cur[0], cur[1]);
            hover = Math.hypot(q[0] - P[0], q[1] - P[1]) < 9 ? 'point' : P;
            cv.canvas.style.cursor = hover === 'point' ? 'grab' : 'crosshair';
            showHover(P);
            redraw();
        });
        const hoverLine = U.el('div', { class: 'ed-hoverline', text: '' });
        host.insertBefore(U.el('div', { class: 'ed-hoverrow' }, [hoverLine, fitBtn]), legend.nextSibling);
        function showHover(P) {
            const p = plotRect();
            if (!P || P === 'point' || P[0] < p.x || P[0] > p.x + p.w || P[1] < p.y || P[1] > p.y + p.h) { hoverLine.textContent = 'Drag to set the white point. Wheel zooms. Shift keeps the temperature.'; return; }
            const xy = unpx(P[0], P[1]), c2 = cct(xy);
            hoverLine.textContent = 'Cursor  CIE x ' + xy[0].toFixed(4) + '  CIE y ' + xy[1].toFixed(4) + (c2.inRange ? '  CCT ' + Math.round(c2.T) + ' K' : '');
        }
        showHover(null);
        const endDrag = e => {
            if (panning) { panning = null; return; }
            if (!dragging) return;
            dragging = false; cv.canvas.classList.remove('dragging');
            dragTo(e); em.final(() => cur.slice()); redraw();
        };
        cv.canvas.addEventListener('pointerup', endDrag);
        cv.canvas.addEventListener('pointercancel', endDrag);
        cv.canvas.addEventListener('lostpointercapture', endDrag);
        G.addEventListener('pointerup', endDrag, true);
        cv.canvas.addEventListener('pointerleave', () => { if (!dragging) { hover = null; showHover(null); redraw(); } });
        cv.canvas.addEventListener('wheel', e => {
            e.preventDefault();
            const P = evPos(e), before = unpx(P[0], P[1]);
            const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016));
            view.s = U.clamp(view.s * f, view.fit, view.fit * 40);
            const p = plotRect();
            view.cx = before[0] - (P[0] - p.x - p.w / 2) / view.s; view.cy = before[1] + (P[1] - p.y - p.h / 2) / view.s;
            if (view.s <= view.fit * 1.0001) { view.cx = VX; view.cy = VY; }
            redraw();
        }, { passive: false });
        cv.canvas.addEventListener('dblclick', () => { fitView(); redraw(); });
        let keyTimer = 0;
        cv.canvas.addEventListener('keydown', e => {
            if (e.key === ' ') { keyHeld[' '] = true; e.preventDefault(); return; }
            const st = e.altKey ? 0.0002 : e.shiftKey ? 0.005 : 0.001;
            const d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[e.key];
            if (!d) return;
            e.preventDefault();
            commit([cur[0] + d[0], cur[1] + d[1]], false);
            clearTimeout(keyTimer); keyTimer = setTimeout(() => em.final(() => cur.slice()), 250);
        });
        cv.canvas.addEventListener('keyup', e => { if (e.key === ' ') keyHeld[' '] = false; });

        redraw();
        return {
            update(v) { if (v && (v[0] !== cur[0] || v[1] !== cur[1])) { cur = v.slice(); redraw(); } },
            setFileValue(v) { fileV = v ? v.slice() : null; redraw(); },
            setHistogram() { /* not used */ },
            destroy() { G.removeEventListener('pointerup', endDrag, true); em.cancel(); draw.cancel(); cv.destroy(); host.remove(); }
        };
    }

    MODISP.editors.whitepoint = { mount, math: { planckXY, kimXY, planckUV, xyToUV, uvToXY, cct, isothermPoint, locusNormal, REFERENCE } };
})(typeof window !== 'undefined' ? window : self);
