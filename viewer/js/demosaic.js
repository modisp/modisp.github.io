/*
 * MOD-ISP: kernels for non-2x2 CFAs (X-Trans 6x6, 2x4, 8x2, ...).
 *
 * Port of modisp modules/utils/general_demosaic.py (dng_mosaic_info kernel
 * construction, rectangular layout): per CFA phase and colour, a list of taps
 * (dRow, dCol, w16) with 16-bit weights summing to 256. The shader evaluates
 * (128 + sum(pixel * w16)) >> 8 (RefBilinearRow16).
 */
const Demosaic = (function () {
    'use strict';
    const MAX_TAPS = 12;

    function lw1(d1, d2) { return d1 === d2 ? 1 : d2 / (d2 - d1); }
    function lw2(d1, d2) { return d1 === d2 ? 0 : -d1 / (d2 - d1); }

    function kernelForPhase(m, R, C, pr, pc) {
        const drow = (r, d) => ((r + R * 8 + d) % R), dcol = (c, d) => ((c + C * 8 + d) % C);
        if (m[pr][pc]) return [[0, 0, 1]];
        const n = drow(pr, -1), s = drow(pr, 1), w = dcol(pc, -1), e = dcol(pc, 1);
        const mNW = m[n][w], mN = m[n][pc], mNE = m[n][e], mW = m[pr][w], mE = m[pr][e], mSW = m[s][w], mS = m[s][pc], mSE = m[s][e];
        if (mN && mS && mW && mW) return [[-1, 0, .25], [0, -1, .25], [0, 1, .25], [1, 0, .25]];   // SDK typo kept
        if (mN && mS) return [[-1, 0, .5], [1, 0, .5]];
        if (mW && mE) return [[0, -1, .5], [0, 1, .5]];
        if (mN && mSW && mSE) return [[-1, 0, .5], [1, -1, .25], [1, 1, .25]];
        if (mS && mNW && mNE) return [[-1, -1, .25], [-1, 1, .25], [1, 0, .5]];
        if (mW && mNE && mSE) return [[-1, 1, .25], [0, -1, .5], [1, 1, .25]];
        if (mE && mNW && mSW) return [[-1, -1, .25], [0, 1, .5], [1, -1, .25]];
        if (mNW && mNE && mSE && mSW) return [[-1, -1, .25], [-1, 1, .25], [1, -1, .25], [1, 1, .25]];
        if (mNW && mSE) return [[-1, -1, .5], [1, 1, .5]];
        if (mNE && mSW) return [[-1, 1, .5], [1, -1, .5]];
        const mapV = m.map(row => row.some(Boolean));
        const mapH = m[0].map((_, k) => m.some(row => row[k]));
        const taps = [];
        const lim = Math.max(R, C);
        const search = pred => { let d1 = 0; while (!pred(d1) && d1 > -lim) d1--; let d2 = 0; while (!pred(d2) && d2 < lim) d2++; return [d1, d2]; };
        // half 1: vertical first
        let [dv1, dv2] = search(d => mapV[drow(pr, d)]);
        let w1 = lw1(dv1, dv2) * 0.5, w2 = lw2(dv1, dv2) * 0.5;
        for (const [dv, ww] of [[dv1, w1], [dv2, w2]]) {
            const v = drow(pr, dv);
            const [h1, h2] = search(d => m[v][dcol(pc, d)]);
            taps.push([dv, h1, lw1(h1, h2) * ww], [dv, h2, lw2(h1, h2) * ww]);
        }
        // half 2: horizontal first
        let [dh1, dh2] = search(d => mapH[dcol(pc, d)]);
        w1 = lw1(dh1, dh2) * 0.5; w2 = lw2(dh1, dh2) * 0.5;
        for (const [dh, ww] of [[dh1, w1], [dh2, w2]]) {
            const h = dcol(pc, dh);
            const [v1, v2] = search(d => m[drow(pr, d)][h]);
            taps.push([v1, dh, lw1(v1, v2) * ww], [v2, dh, lw2(v1, v2) * ww]);
        }
        return taps;
    }

    function quantize(taps) {
        const merged = new Map();
        for (const [dr, dc, w] of taps) if (w !== 0) { const k = dr + ',' + dc; merged.set(k, (merged.get(k) || 0) + w); }
        const keys = [...merged.keys()];
        if (!keys.length) return [];
        const w16 = keys.map(k => Math.round(merged.get(k) * 256));
        let big = 0; for (let i = 1; i < w16.length; i++) if (w16[i] > w16[big]) big = i;
        w16[big] += 256 - w16.reduce((a, b) => a + b, 0);
        return keys.map((k, i) => { const [dr, dc] = k.split(',').map(Number); return [dr, dc, w16[i]]; }).filter(t => t[2] !== 0);
    }

    /** RGBA32F texture data: MAX_TAPS x (R*C*3) texels of (dRow, dCol, w16, 0). */
    /** (rows, cols) scale of the demosaiced grid for a CFALayout (dng_mosaic_info::FullScale). */
    function fullScale(layout) { return layout === 2 || layout === 3 ? [2, 1] : layout === 4 || layout === 5 ? [1, 2] : [1, 1]; }

    function genericKernels(meta) {
        const [R0, C0] = meta.cfaRepeat;
        const layout = meta.cfaLayout || 1;
        const [sv, sh] = fullScale(layout);
        const R = R0 * sv, C = C0 * sh;
        const base = DNG.cfaColorFn(meta);
        // colour available at scaled-grid position (j, k) (_build_map), -1 = no sample
        const color = (j, k) => {
            if (layout === 2) return (j & 1) !== (k & 1) ? -1 : base(j >> 1, k);
            if (layout === 3) return (j & 1) === (k & 1) ? -1 : base(j >> 1, k);
            if (layout === 4) return (j & 1) !== (k & 1) ? -1 : base(j, k >> 1);
            if (layout === 5) return (j & 1) === (k & 1) ? -1 : base(j, k >> 1);
            return base(j, k);
        };
        for (let plane = 0; plane < DNG.cfaPlanes(meta); plane++) {
            let found = false;
            for (let j = 0; j < R; j++) for (let k = 0; k < C; k++) found = found || color(j, k) === plane;
            if (!found) throw new Error('CFA pattern does not contain every CFAPlaneColor plane');
        }
        const NP = DNG.cfaPlanes(meta);
        const out = new Float32Array(MAX_TAPS * R * C * NP * 4);
        for (let plane = 0; plane < NP; plane++) {
            const m = [];
            for (let j = 0; j < R; j++) { const row = []; for (let k = 0; k < C; k++) row.push(color(j, k) === plane); m.push(row); }
            for (let pr = 0; pr < R; pr++) for (let pc = 0; pc < C; pc++) {
                const taps = quantize(kernelForPhase(m, R, C, pr, pc));
                const row = (pr * C + pc) * NP + plane;
                taps.slice(0, MAX_TAPS).forEach((t, k) => out.set([t[0], t[1], t[2], 0], (row * MAX_TAPS + k) * 4));
            }
        }
        return out;
    }

    return { genericKernels, fullScale, MAX_TAPS };
})();
