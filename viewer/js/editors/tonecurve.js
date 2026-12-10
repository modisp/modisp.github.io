/*
 * MOD-ISP tone curve editor: a Lightroom-style point curve.
 *
 *   MODISP.editors.tonecurve.mount(el, {
 *       base: Float32Array(N),            the selected source curve (file curve, Adobe default, preset ...), x_i = i/(N-1)
 *       basePoints: [[x, y], ...],        the source's own control points when it has at most MAX_OWN of them (else it is fitted)
 *       points: [[x, y], ...],            the edited control points (omit: start from the source)
 *       sources: [[id, label], ...], source, onSource(id),
 *       onChange(curve Float32Array, {final, points, modified, maxDiff}),
 *       histogram: {counts, clippedHigh}, exposure: {total, baselineRender, user, black, white, slope, radius, qscale} })
 *     -> {update(base, points), setBase(base, points, basePoints), setHistogram(h), setExposure(e), setSources(list, id), points(), destroy()}
 *
 * Model. A handful of control points (x, y) joined by the DNG SDK's cubic spline (dng_spline_solver, js/color.js
 * splineSlopes/splineEval), the interpolant the pipeline uses for ProfileToneCurve points. It is C1 and passes through every
 * point. A tone curve must be non-decreasing (the DNG ProfileToneCurve is), so a point's y is kept between the y of its two
 * neighbours while it is dragged, nudged or typed (Lightroom lets the curve go down, this editor does not, and no other point
 * ever moves). On such points the spline's slopes are limited segment by segment (Fritsch-Carlson, see monotoneSpline) so it
 * cannot overshoot between points. The result is still clamped to [0, 1] with a running maximum as a safeguard for non-monotone
 * source points; clamped samples are underlined in the plot.
 * Start. A source with at most MAX_OWN points (the typical DNG ProfileToneCurve, presets, Linear) is edited through its own
 * points, so the unedited curve is exact. A denser source (the 1025-sample Adobe default, 64 to 257-point profile curves) is
 * fitted greedily: points are added where the spline is farthest from the source until the maximum error is below FIT_TOL or
 * MAX_FIT points are used, and the maximum error is shown. Nothing is committed until a point is touched.
 * Interaction. Click the curve to add a point, drag to move it, drag it off the plot or double-click to delete it, arrow keys
 * nudge (Shift coarse, Alt fine), [ and ] select the previous and next point, Delete removes. The bracket under the plot marks
 * the input range the selected point can change (where moving it by 0.02 changes the curve by more than 0.0005).
 * Histogram. Gray bars along the bottom: input histogram of this curve (image after the exposure ramp and LookTable, linear
 * ProPhoto). Outlined bars along the right edge: output histogram, the input histogram pushed through the curve, so it follows
 * every edit live.
 * Exposure. The curve's input is taken after the exposure ramp (BaselineExposure + BaselineExposureOffset + Exposure). The
 * dotted line is the effective curve from the pre-ramp input: ramp, then (for negative total exposure) the folded toe, then the curve.
 */
(function (G) {
    'use strict';
    const MODISP = G.MODISP = G.MODISP || {};
    MODISP.editors = MODISP.editors || {};
    const U = MODISP.editors.util;
    const MIN_GAP = 0.01, MAX_OWN = 24, MAX_FIT = 16, FIT_TOL = 0.002, INFL_BUMP = 0.02, INFL_TOL = 0.0005;
    const CL = () => (typeof Color !== 'undefined' ? Color : G.Color);

    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    function sample(a, x) {
        const n = a.length - 1, t = clamp(x, 0, 1) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i;
        return a[i] + (a[i + 1] - a[i]) * f;
    }
    function identity(N) { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = i / (N - 1); return a; }

    /** Evaluator of the DNG SDK spline through pts [[x, y], ...] (sorted, at least 2); constant outside [x0, xn]. */
    function spline(pts) {
        const C = CL(), X = pts.map(p => p[0]), Y = pts.map(p => p[1]), S = C.splineSlopes(X, Y);
        return x => C.splineEval(X, Y, S, x);
    }
    /** The same spline with the slopes limited segment by segment (Fritsch-Carlson) wherever it would overshoot a rising segment,
     *  so a steep point bends the curve smoothly into its neighbours instead of making a bump that is later flattened.
     *  Already monotone curves are untouched; control points never move. */
    function monotoneSpline(pts) {
        const C = CL(), X = pts.map(p => p[0]), Y = pts.map(p => p[1]), S = C.splineSlopes(X, Y).slice();
        for (let i = 0; i + 1 < X.length; i++) {
            const d = (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]);
            if (d < 0) continue;
            if (d === 0) { S[i] = 0; S[i + 1] = 0; continue; }
            let a = S[i] / d, b = S[i + 1] / d;
            if (a < 0) { S[i] = 0; a = 0; }
            if (b < 0) { S[i + 1] = 0; b = 0; }
            const r = a * a + b * b;
            if (r > 9) { const t = 3 / Math.sqrt(r); S[i] = t * a * d; S[i + 1] = t * b * d; }
        }
        return x => C.splineEval(X, Y, S, x);
    }
    /** y of point k limited to [y of the previous point, y of the next point] (tone curves are non-decreasing); also to [0, 1]. */
    function clampY(pts, k, y) {
        const lo = k > 0 ? pts[k - 1][1] : 0, hi = k < pts.length - 1 ? pts[k + 1][1] : 1;
        return clamp(y, Math.min(lo, hi), Math.max(lo, hi));
    }
    /** N samples of the spline, clamped to [0, 1] and made non-decreasing. Returns {out, clamped: Uint8Array | null}. */
    function buildCurve(pts, N) {
        const f = monotoneSpline(pts), out = new Float32Array(N), cl = new Uint8Array(N); let any = false;
        for (let i = 0; i < N; i++) {
            const v = f(i / (N - 1));
            out[i] = v < 0 ? 0 : v > 1 ? 1 : v;
            if (out[i] !== v) { cl[i] = 1; any = true; }
        }
        for (let i = 1; i < N; i++) if (out[i] < out[i - 1]) { out[i] = out[i - 1]; cl[i] = 1; any = true; }
        return { out, clamped: any ? cl : null };
    }
    /** Greedy fit of a dense curve with the spline: returns {pts, maxErr}. Own points are used as is when given. */
    function fitPoints(base, own, maxPts, tol) {
        maxPts = maxPts || MAX_FIT; tol = tol || FIT_TOL;
        const N = base.length;
        if (own && own.length >= 2 && own.length <= MAX_OWN) {
            const pts = own.map(p => [p[0], p[1]]);
            return { pts, maxErr: maxError(base, pts), own: true };
        }
        const pts = [[0, base[0]], [1, base[N - 1]]];
        for (;;) {
            const f = spline(pts); let worst = -1, we = 0;
            for (let i = 0; i < N; i++) { const e = Math.abs(f(i / (N - 1)) - base[i]); if (e > we) { we = e; worst = i; } }
            if (we <= tol || pts.length >= maxPts || worst < 0) return { pts, maxErr: we, own: false };
            const x = worst / (N - 1);
            if (pts.some(p => Math.abs(p[0] - x) < MIN_GAP / 2)) return { pts, maxErr: we, own: false };
            pts.push([x, base[worst]]); pts.sort((a, b) => a[0] - b[0]);
        }
    }
    function maxError(base, pts) {
        const f = spline(pts), N = base.length; let m = 0;
        for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(f(i / (N - 1)) - base[i]));
        return m;
    }
    /** Input range [x0, x1] that point k influences: where moving it up by INFL_BUMP changes the curve by more than INFL_TOL. */
    function influence(pts, k, N) {
        N = N || 512;
        const a = spline(pts), q = pts.map(p => p.slice()); q[k][1] += INFL_BUMP; const b = spline(q);
        let x0 = null, x1 = null;
        for (let i = 0; i < N; i++) { const x = i / (N - 1); if (Math.abs(b(x) - a(x)) > INFL_TOL) { if (x0 == null) x0 = x; x1 = x; } }
        return x0 == null ? null : [x0, x1];
    }
    /** The exposure ramp of the renderer (ExposureCurve): linear with a quadratic toe, e = {black, slope, radius, qscale}. */
    function ramp(x, e) {
        let y = (x - e.black) * e.slope;
        if (e.radius > 0 && x < e.black + e.radius) { const t = Math.max(x - (e.black - e.radius), 0); y = e.qscale * t * t; }
        return clamp(y, 0, 1);
    }
    /** Negative total exposure is folded into the table by the renderer (color.js toneTable): the input toe applied before the curve. */
    function exposureToe(x, total) {
        if (!(total < 0)) return x;
        const slope = Math.pow(2, total), a = 16 / 9 * (1 - slope), b = slope - 0.5 * a, c = 1 - a - b;
        return clamp(x <= 0.25 ? x * slope : (a * x + b) * x + c, 0, 1);
    }
    /**
     * Output histogram: the input histogram counts (bins over [0, 1]) pushed through a monotone map f. Each input bin spreads its
     * count uniformly over [f(lo), f(hi)] in the output bins, so slopes above 1 do not leave empty bins.
     */
    function pushforward(counts, f, outBins) {
        const n = counts.length, out = new Float32Array(outBins || n), m = out.length;
        for (let i = 0; i < n; i++) {
            if (!counts[i]) continue;
            const a = clamp(f(i / n), 0, 1) * m, b = clamp(f((i + 1) / n), 0, 1) * m;
            const lo = Math.min(a, b), hi = Math.max(a, b);
            if (hi - lo < 1e-9) { out[Math.min(m - 1, Math.floor(lo))] += counts[i]; continue; }
            for (let j = Math.floor(lo); j <= Math.min(m - 1, Math.floor(hi)); j++) out[j] += counts[i] * (Math.min(hi, j + 1) - Math.max(lo, j)) / (hi - lo);
        }
        return out;
    }

    const fmt4 = v => v.toFixed(4);
    const fmtEV = v => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2) + ' EV';

    function mount(root, opts) {
        opts = opts || {};
        let base = opts.base ? Float32Array.from(opts.base) : identity(1025);
        const N = () => base.length;
        let init = null, fit = null;           // the source's starting points and how well they match it
        let pts = [], curve = null, clamped = null;
        let hist = opts.histogram || null, expo = opts.exposure || null;
        let sel = -1, hover = null, drag = null, over = false, infl = null, dragStart = null;

        function normalise(p) {
            const a = (p || []).map(q => [clamp(q[0], 0, 1), clamp(q[1], 0, 1)]).filter(q => q[0] > 0 && q[0] < 1).sort((u, v) => u[0] - v[0]);
            const e0 = (p || []).find(q => q[0] === 0), e1 = (p || []).find(q => q[0] === 1);
            return [[0, e0 ? e0[1] : sample(base, 0)]].concat(a, [[1, e1 ? e1[1] : sample(base, 1)]]);
        }
        function reinit(own, given) {
            fit = fitPoints(base, own); init = fit.pts.map(q => q.slice());
            pts = given && given.length >= 2 ? normalise(given) : init.map(q => q.slice());
            sel = -1; infl = null;
        }
        const isModified = () => pts.length !== init.length || pts.some((q, i) => Math.abs(q[0] - init[i][0]) > 1e-6 || Math.abs(q[1] - init[i][1]) > 1e-6);
        const recompute = () => { const r = buildCurve(pts, N()); curve = r.out; clamped = r.clamped; };
        reinit(opts.basePoints, opts.points); recompute();

        // ---- DOM
        const host = U.el('div', { class: 'ed-root ed-fill ed-tc' });
        const srcSel = U.select([['profile', 'From this DNG']], v => { if (opts.onSource) opts.onSource(v); }, 'Curve source');
        srcSel.classList.add('ed-select-wide');
        const srcRow = U.el('div', { class: 'ed-row wide ed-srcrow' }, [U.el('span', { class: 'ed-lab', text: 'Source', title: 'Curve to start from. Its control points are edited; nothing changes until you touch one.' }), U.el('span', { class: 'ed-cell wide ed-cell-src' }, [srcSel])]);
        const wrap = U.el('div', { class: 'ed-tc-plot' });
        const cv = U.makeCanvas(wrap, { focusable: true });
        cv.canvas.setAttribute('role', 'application');
        cv.canvas.setAttribute('aria-label', 'Tone curve. Click the curve to add a point, drag a point to move it, double-click a point to delete it. Arrow keys nudge the selected point, brackets select the previous or next point, Delete removes it.');
        const legend = U.el('div', { class: 'ed-legend' }, [
            U.el('span', { class: 'ed-lg' }, [U.el('i', { class: 'ed-sw solid2' }), 'Curve']),
            U.el('span', { class: 'ed-lg' }, [U.el('i', { class: 'ed-sw dashed' }), 'Source']),
            U.el('span', { class: 'ed-lg', 'data-k': 'eff', title: 'The curve as applied to the image before the exposure ramp: ramp, then curve' }, [U.el('i', { class: 'ed-sw dotted' }), 'With exposure']),
            U.el('span', { class: 'ed-lg' }, [U.el('i', { class: 'ed-sw sq' }), 'Control point']),
            U.el('span', { class: 'ed-lg' }, [U.el('i', { class: 'ed-sw bars' }), 'Histograms'])
        ]);
        const hoverLine = U.el('div', { class: 'ed-hoverline' });
        const fIn = U.numField({ label: 'Input', decimals: 4, step: 0.001, onCommit: v => setPoint(sel, v, null, true) });
        const fOut = U.numField({ label: 'Output', decimals: 4, step: 0.001, onCommit: v => setPoint(sel, null, v, true) });
        const resetPt = () => { if (sel >= 0) { pts[sel][1] = clampY(pts, sel, sample(base, pts[sel][0])); changedAny(true); } };
        const rowIn = U.ctlRow({ label: 'Input', tip: 'Input of the selected point: linear ProPhoto RGB, after the exposure ramp and the LookTable', control: fIn.el });
        const rowOut = U.ctlRow({ label: 'Output', tip: 'Output of the selected point. Reset moves it back onto the source curve.', control: fOut.el, onReset: resetPt });
        const ptTitle = U.el('div', { class: 'ed-gtitle', text: 'Control point' });
        const ptGroup = U.el('div', { class: 'ed-group' }, [ptTitle, rowIn.el, rowOut.el]);
        fIn.el.placeholder = fOut.el.placeholder = '\u2014';
        const fitLine = U.el('div', { class: 'ed-caption' });
        const caption = U.el('div', { class: 'ed-caption' });
        const histLine = U.el('div', { class: 'ed-caption' });
        host.append(srcRow, wrap, legend, hoverLine, U.el('div', { class: 'ed-readouts' }, [ptGroup]), fitLine, caption, histLine);
        root.append(host);

        // ---- geometry: square plot, margins hold ticks and axis titles
        const M = { l: 52, r: 14, t: 10, b: 42 };
        function pr() { const aw = cv.w - M.l - M.r, ah = cv.h - M.t - M.b, s = Math.max(40, Math.min(aw, ah)); return { x: M.l + (aw - s) / 2, y: M.t, w: s, h: s }; }
        const X = x => { const p = pr(); return p.x + x * p.w; };
        const Y = y => { const p = pr(); return p.y + (1 - y) * p.h; };
        const xOf = px => (px - pr().x) / pr().w;
        const yOf = py => 1 - (py - pr().y) / pr().h;

        const redraw = U.frame(render);
        cv.onResize = () => redraw();
        /** The curve the image sees from the pre-ramp input, or null when it matches the curve within 0.003. */
        function effective() {
            if (!expo || expo.black == null) return null;
            const f = x => sample(curve, exposureToe(ramp(x, expo), expo.total));
            let d = 0; for (let i = 0; i <= 64; i++) d = Math.max(d, Math.abs(f(i / 64) - sample(curve, i / 64)));
            return d > 0.003 ? f : null;
        }
        /** The map from the curve's input bins to its output: curve after the folded toe (negative exposure only). */
        const applied = () => x => sample(curve, expo ? exposureToe(x, expo.total) : x);

        function render() {
            const C = U.colors(host), ctx = cv.begin(), p = pr();
            ctx.font = '11px ' + C['font-ui']; ctx.textBaseline = 'middle';
            // grid at the ticks, one grid
            ctx.lineWidth = 1; ctx.strokeStyle = C['line']; ctx.beginPath();
            for (let i = 0; i <= 4; i++) {
                const a = Math.round(X(i / 4)) + 0.5, b = Math.round(Y(i / 4)) + 0.5;
                ctx.moveTo(a, p.y); ctx.lineTo(a, p.y + p.h); ctx.moveTo(p.x, b); ctx.lineTo(p.x + p.w, b);
            }
            ctx.stroke();
            ctx.save(); ctx.beginPath(); ctx.rect(p.x, p.y, p.w, p.h); ctx.clip();
            // input histogram along the bottom (log count), output histogram along the right edge
            if (hist && hist.counts) {
                const c = hist.counts, n = c.length;
                const draw = (arr, horizontal, filled) => {
                    let mx = 0; for (let i = 0; i < arr.length; i++) mx = Math.max(mx, Math.log1p(arr[i]));
                    if (!(mx > 0)) return;
                    ctx.beginPath();
                    if (!horizontal) {
                        ctx.moveTo(p.x, p.y + p.h);
                        for (let i = 0; i < arr.length; i++) { const h = Math.log1p(arr[i]) / mx * p.h * 0.45; ctx.lineTo(p.x + i / arr.length * p.w, p.y + p.h - h); ctx.lineTo(p.x + (i + 1) / arr.length * p.w, p.y + p.h - h); }
                        ctx.lineTo(p.x + p.w, p.y + p.h);
                    } else {
                        ctx.moveTo(p.x + p.w, p.y + p.h);
                        for (let i = 0; i < arr.length; i++) { const w = Math.log1p(arr[i]) / mx * p.w * 0.3, yy = p.y + p.h - i / arr.length * p.h; ctx.lineTo(p.x + p.w - w, yy); ctx.lineTo(p.x + p.w - w, yy - p.h / arr.length); }
                        ctx.lineTo(p.x + p.w, p.y);
                    }
                    ctx.closePath();
                    if (filled) { ctx.globalAlpha = 0.4; ctx.fillStyle = C['fg-3']; ctx.fill(); ctx.globalAlpha = 1; }
                    ctx.lineWidth = 1; ctx.strokeStyle = C['fg-3']; ctx.stroke();
                };
                draw(c, false, true);
                draw(pushforward(c, applied(), n), true, false);
            }
            // identity
            ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1), Y(1)); ctx.setLineDash([4, 4]); ctx.strokeStyle = C['line-strong']; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
            // source curve
            ctx.beginPath(); for (let i = 0; i < base.length; i += 2) { const q = i / (base.length - 1); i ? ctx.lineTo(X(q), Y(base[i])) : ctx.moveTo(X(q), Y(base[i])); }
            ctx.setLineDash([4, 3]); ctx.lineWidth = 1; ctx.strokeStyle = C['fg-2']; ctx.stroke(); ctx.setLineDash([]);
            // effective curve with the exposure ramp
            const eff = effective();
            if (eff) {
                ctx.beginPath();
                for (let i = 0; i <= 256; i++) { const x = i / 256, y = eff(x); i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)); }
                ctx.setLineDash([1.5, 3]); ctx.lineWidth = 1.5; ctx.strokeStyle = C['fg-1']; ctx.stroke(); ctx.setLineDash([]);
            }
            // the editable curve
            const modified = isModified();
            ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.strokeStyle = modified ? C['accent'] : C['fg-0']; ctx.beginPath();
            for (let i = 0; i < curve.length; i++) { const q = i / (curve.length - 1); i ? ctx.lineTo(X(q), Y(curve[i])) : ctx.moveTo(X(q), Y(curve[i])); }
            ctx.stroke();
            if (clamped) {
                ctx.lineWidth = 1; ctx.strokeStyle = C['warn']; ctx.beginPath(); let on = false;
                for (let i = 0; i < curve.length; i++) { if (clamped[i]) { const q = i / (curve.length - 1); on ? ctx.lineTo(X(q), Y(curve[i]) + 3) : ctx.moveTo(X(q), Y(curve[i]) + 3); on = true; } else on = false; }
                ctx.stroke();
            }
            // influence bracket of the selected point, just above the bottom edge
            if (sel >= 0 && infl) {
                const yb = p.y + p.h - 5;
                ctx.beginPath(); ctx.moveTo(X(infl[0]), yb - 3); ctx.lineTo(X(infl[0]), yb); ctx.lineTo(X(infl[1]), yb); ctx.lineTo(X(infl[1]), yb - 3);
                ctx.lineWidth = 1.5; ctx.strokeStyle = C['accent']; ctx.stroke();
            }
            // control points: 8 px squares, selected = accent
            pts.forEach((q, k) => {
                const x = X(q[0]), y = Y(q[1]), s = k === sel;
                ctx.fillStyle = s ? C['accent'] : C['bg-2']; ctx.strokeStyle = s ? C['accent'] : C['fg-0']; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.rect(x - 4, y - 4, 8, 8); ctx.fill(); ctx.stroke();
            });
            if (hover && hover.k < 0 && hover.onCurve && !drag) { ctx.beginPath(); ctx.arc(X(hover.x), Y(sample(curve, hover.x)), 3.5, 0, 7); ctx.lineWidth = 1.2; ctx.strokeStyle = C['fg-0']; ctx.stroke(); }
            ctx.restore();
            // frame, ticks, numbers, titles: all outside the plot
            ctx.strokeStyle = C['line-strong']; ctx.lineWidth = 1; ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);
            ctx.beginPath();
            for (let i = 0; i <= 4; i++) { const a = Math.round(X(i / 4)) + 0.5, b = Math.round(Y(i / 4)) + 0.5; ctx.moveTo(a, p.y + p.h); ctx.lineTo(a, p.y + p.h + 4); ctx.moveTo(p.x, b); ctx.lineTo(p.x - 4, b); }
            ctx.stroke();
            ctx.fillStyle = C['fg-2']; ctx.textAlign = 'center';
            for (let i = 0; i <= 4; i++) ctx.fillText((i / 4).toFixed(2), X(i / 4), p.y + p.h + 12);
            ctx.textAlign = 'right';
            for (let i = 0; i <= 4; i++) ctx.fillText((i / 4).toFixed(2), p.x - 7, Y(i / 4));
            ctx.fillStyle = C['fg-1']; ctx.textAlign = 'center';
            ctx.fillText('Input (linear ProPhoto RGB)', p.x + p.w / 2, cv.h - 9);
            ctx.save(); ctx.translate(11, p.y + p.h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('Output (linear ProPhoto RGB)', 0, 0); ctx.restore();
            panelText(eff);
        }

        function panelText(eff) {
            legend.querySelector('[data-k="eff"]').hidden = !eff;
            if (expo) {
                const t = expo.total, u = expo.user || 0, b = expo.baselineRender || 0;
                caption.textContent = 'Exposure ' + fmtEV(t) + ' = BaselineExposure ' + fmtEV(b) + ' + Exposure ' + fmtEV(u) + ': '
                    + (t > 1e-4 ? 'applied by the exposure ramp before the curve.' : t < -1e-4 ? 'folded into the curve table, shown by the dotted line.' : 'the curve input is unchanged.')
                    + (eff ? ' Dotted line: curve as applied to the pre-ramp input.' : '');
            } else caption.textContent = '';
            histLine.textContent = 'Histograms (log count) of the curve input, linear ProPhoto RGB after the exposure ramp and the LookTable: bottom, input; right, output of this curve.'
                + (hist && hist.clippedHigh != null ? ' Input at or above 1: ' + (hist.clippedHigh * 100).toFixed(hist.clippedHigh < 0.1 ? 1 : 0) + ' %.' : '');
            const k = sel;
            if (k < 0) { ptTitle.textContent = 'Control point'; fIn.set(null); fOut.set(null); fIn.el.disabled = fOut.el.disabled = true; rowOut.setModified(false); }
            else {
                ptTitle.textContent = 'Control point ' + (k + 1) + ' of ' + pts.length + (infl ? ', changes input ' + infl[0].toFixed(2) + ' to ' + infl[1].toFixed(2) : '');
                fIn.el.disabled = k === 0 || k === pts.length - 1; fOut.el.disabled = false;
                fIn.set(pts[k][0]); fOut.set(pts[k][1]); rowOut.setModified(Math.abs(pts[k][1] - sample(base, pts[k][0])) > 1e-6);
            }
            const dev = maxError(base, pts);
            fitLine.textContent = 'Source ' + (fit.own ? 'points used as is' : 'fitted with ' + init.length + ' points, max error ' + fmt4(fit.maxErr)) + '. '
                + (isModified() ? pts.length + ' points, max difference from the source ' + fmt4(dev) + '.' : 'Unedited: the source curve is applied exactly.');
            if (hover && !drag && hover.x != null) hoverLine.textContent = 'Cursor  input ' + fmt4(hover.x) + '  curve output ' + fmt4(sample(curve, hover.x)) + '  source ' + fmt4(sample(base, hover.x));
            else if (drag && sel >= 0) hoverLine.textContent = 'Point  input ' + fmt4(pts[sel][0]) + '  output ' + fmt4(pts[sel][1]);
            else hoverLine.textContent = 'Click the curve to add a point. Drag to move, double-click to remove.';
        }

        // ---- editing
        let pend = 0;
        const payload = final => [Float32Array.from(curve), { final, points: pts.map(q => q.slice()), modified: isModified(), maxDiff: maxError(base, pts), clamped: !!clamped }];
        function emitLive() { if (!pend) pend = U.raf(() => { pend = 0; (opts.onChange || (() => {})).apply(null, payload(false)); }); }
        function emitFinal() { if (pend) { U.caf(pend); pend = 0; } (opts.onChange || (() => {})).apply(null, payload(true)); }
        function refresh() { recompute(); infl = sel >= 0 ? influence(pts, sel) : null; redraw(); }
        function changedAny(final) { refresh(); final ? emitFinal() : emitLive(); }
        function setPoint(k, x, y, final) {
            if (k < 0 || !pts[k]) return;
            if (x != null && k > 0 && k < pts.length - 1) pts[k][0] = clamp(x, pts[k - 1][0] + MIN_GAP, pts[k + 1][0] - MIN_GAP);
            if (y != null) pts[k][1] = clampY(pts, k, y);
            changedAny(final);
        }
        function addPoint(x) {
            let k = 1; while (k < pts.length - 1 && pts[k][0] < x) k++;
            if (pts[k - 1][0] > x - MIN_GAP || pts[k][0] < x + MIN_GAP) return Math.abs(pts[k - 1][0] - x) < Math.abs(pts[k][0] - x) ? k - 1 : k;
            pts.splice(k, 0, [x, sample(curve, x)]);
            return k;
        }
        function removePoint(k) { if (k > 0 && k < pts.length - 1) { pts.splice(k, 1); sel = -1; infl = null; changedAny(true); } }
        function select(k) { sel = k; infl = k >= 0 ? influence(pts, k) : null; }

        const evPos = e => { const r = cv.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        function hit(P) {
            const x = xOf(P[0]), p = pr();
            let best = -1, bd = 9;
            pts.forEach((q, k) => { const d = Math.hypot(X(q[0]) - P[0], Y(q[1]) - P[1]); if (d < bd) { bd = d; best = k; } });
            const onCurve = x >= -0.005 && x <= 1.005 && Math.abs(Y(sample(curve, clamp(x, 0, 1))) - P[1]) <= 8;
            return { k: best, x: clamp(x, 0, 1), onCurve, inside: P[0] >= p.x - 2 && P[0] <= p.x + p.w + 2 && P[1] >= p.y - 2 && P[1] <= p.y + p.h + 2 };
        }
        cv.canvas.addEventListener('pointerdown', e => {
            if (e.button !== 0) return;
            cv.canvas.focus({ preventScroll: true });
            const h = hit(evPos(e));
            let k = h.k, added = false;
            if (k < 0 && h.onCurve) { const n0 = pts.length; k = addPoint(h.x); added = pts.length > n0; }
            if (k < 0) { select(-1); redraw(); return; }
            select(k);
            drag = { k, moved: false };
            cv.canvas.setPointerCapture(e.pointerId); cv.canvas.classList.add('dragging');
            if (added) { recompute(); emitLive(); }
            redraw();
        });
        cv.canvas.addEventListener('pointermove', e => {
            const P = evPos(e), h = hit(P);
            if (drag) {
                const k = drag.k, p = pr(); drag.moved = true;
                over = !h.inside && (P[0] < p.x - 24 || P[0] > p.x + p.w + 24 || P[1] < p.y - 24 || P[1] > p.y + p.h + 24);
                cv.canvas.style.cursor = over && k > 0 && k < pts.length - 1 ? 'not-allowed' : 'grabbing';
                if (over && k > 0 && k < pts.length - 1) { redraw(); return; }
                const x = k === 0 ? 0 : k === pts.length - 1 ? 1 : clamp(xOf(P[0]), pts[k - 1][0] + MIN_GAP, pts[k + 1][0] - MIN_GAP);
                pts[k][0] = x; pts[k][1] = clampY(pts, k, yOf(P[1]));
                changedAny(false); return;
            }
            hover = h;
            cv.canvas.style.cursor = h.k >= 0 ? 'grab' : h.onCurve ? 'copy' : 'default';
            redraw();
        });
        const endDrag = () => {
            if (!drag) return; const d = drag; drag = null; cv.canvas.classList.remove('dragging');
            if (over && d.k > 0 && d.k < pts.length - 1) { over = false; removePoint(d.k); return; }
            over = false; if (d.moved || pend) changedAny(true); else redraw();
        };
        cv.canvas.addEventListener('pointerup', endDrag);
        cv.canvas.addEventListener('pointercancel', endDrag);
        cv.canvas.addEventListener('lostpointercapture', endDrag);
        G.addEventListener('pointerup', endDrag, true);
        cv.canvas.addEventListener('pointerleave', () => { if (!drag) { hover = null; redraw(); } });
        cv.canvas.addEventListener('dblclick', e => { const h = hit(evPos(e)); if (h.k > 0 && h.k < pts.length - 1) removePoint(h.k); });
        let kt = 0;
        cv.canvas.addEventListener('keydown', e => {
            if (e.key === 'Delete' || e.key === 'Backspace') { if (sel > 0 && sel < pts.length - 1) { e.preventDefault(); removePoint(sel); } return; }
            if (e.key === 'Escape') { if (sel >= 0) { select(-1); redraw(); e.stopPropagation(); } return; }
            if (e.key === '[' || e.key === ']') { e.preventDefault(); select(clamp(sel < 0 ? (e.key === ']' ? 0 : pts.length - 1) : sel + (e.key === ']' ? 1 : -1), 0, pts.length - 1)); redraw(); return; }
            const st = e.shiftKey ? 0.01 : e.altKey ? 0.0005 : 0.002;
            const d = { ArrowUp: [0, st], ArrowDown: [0, -st], ArrowLeft: [-st, 0], ArrowRight: [st, 0] }[e.key];
            if (!d) return;
            e.preventDefault();
            if (sel < 0) select(pts.length > 2 ? 1 : 0);
            const k = sel;
            setPoint(k, k === 0 || k === pts.length - 1 ? pts[k][0] : pts[k][0] + d[0], pts[k][1] + d[1], false);
            clearTimeout(kt); kt = setTimeout(() => changedAny(true), 250);
        });

        function setSources(list, id) {
            srcSel.replaceChildren(...list.map(i => U.el('option', { value: i[0], text: i[1] })));
            if (id != null) srcSel.value = id;
            srcSel.disabled = list.length < 2;
        }
        if (opts.sources) setSources(opts.sources, opts.source);
        srcRow.hidden = !opts.sources;

        redraw();
        return {
            update(b, p, own) {
                if (drag) return;
                if (b) { const changed = b.length !== base.length || b.some((v, i) => v !== base[i]); base = Float32Array.from(b); if (changed) { reinit(own || opts.basePoints, p); recompute(); redraw(); return; } }
                if (p && p.length >= 2) pts = normalise(p); else if (p) pts = init.map(q => q.slice());
                if (sel >= pts.length) sel = -1;
                recompute(); infl = sel >= 0 ? influence(pts, sel) : null; redraw();
            },
            setBase(b, p, own) { base = Float32Array.from(b); opts.basePoints = own || null; reinit(own, p); recompute(); redraw(); },
            setHistogram(h) { hist = h; redraw(); },
            setExposure(e) { expo = e; redraw(); },
            setSources, points: () => pts.map(q => q.slice()),
            destroy() { G.removeEventListener('pointerup', endDrag, true); redraw.cancel(); if (pend) U.caf(pend); clearTimeout(kt); cv.destroy(); host.remove(); }
        };
    }

    MODISP.editors.tonecurve = { mount, spline, buildCurve, fitPoints, influence, pushforward, ramp, exposureToe, sample, identity, maxError, MAX_OWN, MAX_FIT, FIT_TOL };
})(typeof window !== 'undefined' ? window : self);
