/*
 * MOD-ISP: kernels for non-2x2 CFAs (X-Trans 6x6, 2x4, 8x2, ...).
 *
 * Port of modisp modules/utils/general_demosaic.py (dng_mosaic_info kernel
 * construction, rectangular layout): per CFA phase and colour, a list of taps
 * (dRow, dCol, w16) with 16-bit weights summing to 256. The shader evaluates
 * (128 + sum(pixel * w16)) >> 8 (RefBilinearRow16).
 */
/*
 * MOD-ISP: AHD demosaic for 2x2 Bayer mosaics (Hirakawa & Parks 2005, after dcraw), on the CPU.
 *
 * Port of modisp modules/standard/demosaic_ahd.py (the library's default for Bayer). Self-contained, like the decoders:
 * the factory's source also runs in the decode workers. Arithmetic follows the library's float32: every operation is
 * rounded with Math.fround (a float64 operation on float32 operands, rounded once, equals the float32 operation), so
 * only the CIELAB cube root and matrix product can differ from torch in the last bits.
 *
 * band(src, ...) interpolates rows [y0, y1) of the image from the rows it is given: the real rows up to 5 either side
 * (the receptive field: green 2, colour differences 1, homogeneity 1, 3x3 sum 1). Past the image edge the mosaic is
 * reflected without repeating the edge sample, which keeps the CFA phase, as the library pads.
 */
function ModispAHD() {
    'use strict';
    const f = Math.fround, P = 5;
    // linear sRGB (D65) -> XYZ divided by the white, float32 as the library builds it; only the homogeneity test sees Lab
    const M = [[0.412453, 0.357580, 0.180423], [0.212671, 0.715160, 0.072169], [0.019334, 0.119193, 0.950227]]
        .map((r, i) => r.map(v => f(f(v) / f([0.950456, 1, 1.088754][i]))));
    const M00 = M[0][0], M01 = M[0][1], M02 = M[0][2], M10 = M[1][0], M11 = M[1][1], M12 = M[1][2], M20 = M[2][0], M21 = M[2][1], M22 = M[2][2];
    const EPS = f(216 / 24389), K1 = f(841 / 108), K2 = f(4 / 29), E3 = f(1 / 3);
    const lut = new Float32Array(65536);
    for (let v = 0; v < 65536; v++) lut[v] = f(v / 65535);

    /** round half to even (torch.round), x >= 0 */
    function rint(x) { const r = Math.floor(x), d = x - r; return d < 0.5 ? r : d > 0.5 ? r + 1 : (r & 1 ? r + 1 : r); }
    /** the 16-bit grid of a float sample in [0, 1] */
    function snap(x) { const t = f(f(x) * 65535); return f(rint(t < 0 ? 0 : t > 65535 ? 65535 : t) / 65535); }

    /** Gains (G/R, 1, G/B) from the camera neutral, as the library takes them; null if there is none. */
    function gainsOf(neutral) {
        if (!neutral || neutral.length < 3) return null;
        const n = [0, 1, 2].map(i => f(Math.max(f(+neutral[i]), 1e-6)));
        return n.some(v => !(v > 0)) ? null : [f(n[1] / n[0]), 1, f(n[1] / n[2])];
    }

    // directional green: gradient-corrected mean of the two neighbours, held to their range
    function green(m, n1, n2, a, b) {
        const g = f(f(f(n1 + n2) * 0.5) + f(f(f(f(2 * m) - a) - b) * 0.25));
        const lo = n1 < n2 ? n1 : n2, hi = n1 < n2 ? n2 : n1;
        return g < lo ? lo : g > hi ? hi : g;
    }
    // colour differences m - g at the sites of one colour around k, averaged
    function dif(m, g, k) { return f(m[k] - g[k]); }
    function mean2(m, g, k, s) { return f(f(dif(m, g, k - s) + dif(m, g, k + s)) * 0.5); }
    function mean4(m, g, k, W) {
        return f(f(f(f(dif(m, g, k - W - 1) + dif(m, g, k - W + 1)) + dif(m, g, k + W - 1)) + dif(m, g, k + W + 1)) * 0.25);
    }

    function ab2(da, db) { da = f(da); db = f(db); return f(f(da * da) + f(db * db)); }

    let ws = null;          // per-call planes, grown as needed
    function planes(n) {
        if (ws && ws.n >= n) return ws;
        const F = () => new Float32Array(n), two = make => [make(), make()];
        return ws = { n, mp: F(), g: two(F), r: two(F), b: two(F), L: two(F), a: two(F), c: two(F),
                      hom: two(() => new Uint8Array(n)), sum: two(() => new Uint8Array(n)) };
    }

    /**
     * AHD of rows [y0, y1) of a W x H image.
     *   src     the rows [r0, r0 + src.length / W) of the CFA (Uint16Array, or Float32Array in [0, 1] with isFloat); it
     *           holds at least rows max(0, y0 - 5) .. min(H, y1 + 5)
     *   pat     colours (0 R, 1 G, 2 B) of the 2x2 repeat at image rows/cols (even, even), (even, odd), (odd, even), (odd, odd)
     *   gains   (R, G, B) applied to the mosaic and divided out of the result, or null
     * Returns the (y1 - y0) x W x 3 camera RGB on the 16-bit grid (Uint16Array, or Float32Array in [0, 1] with isFloat).
     */
    function band(src, W, H, y0, y1, r0, pat, gains, isFloat) {
        const rows = y1 - y0, Hp = rows + 2 * P, Wp = W + 2 * P, w = planes(Hp * Wp), mp = w.mp;
        // site class by (row & 1, col & 1): 0 R, 1 G on a red row, 2 G on a blue row, 3 B
        const role = [0, 1, 2, 3].map(q => pat[q] === 0 ? 0 : pat[q] === 2 ? 3 : pat[q ^ 1] === 0 ? 1 : 2);
        const rp = i => (y0 + i + 1) & 1;         // parity of the source row of padded row i (5 is odd; reflection keeps parity)
        const cm = new Int32Array(Wp);
        for (let j = 0; j < Wp; j++) { const x = j - P; cm[j] = x < 0 ? -x : x >= W ? 2 * (W - 1) - x : x; }

        // snapped, white-balanced, reflect-padded mosaic
        for (let i = 0; i < Hp; i++) {
            let sy = y0 - P + i;
            sy = sy < 0 ? -sy : sy >= H ? 2 * (H - 1) - sy : sy;
            const base = (sy - r0) * W, q0 = (sy & 1) * 2, o = i * Wp;
            const g0 = gains ? gains[pat[q0]] : 1, g1 = gains ? gains[pat[q0 + 1]] : 1;
            for (let j = 0; j < Wp; j++) {
                const x = cm[j], v = src[base + x];
                let m = isFloat ? snap(v) : lut[v];
                if (gains) m = f(m * (x & 1 ? g1 : g0));
                mp[o + j] = m;
            }
        }

        // green, horizontal and vertical (green sites keep the sample)
        const gH = w.g[0], gV = w.g[1], W2 = 2 * Wp;
        for (let i = 2; i < Hp - 2; i++) {
            const q0 = rp(i) * 2;
            for (let j = 2; j < Wp - 2; j++) {
                const k = i * Wp + j, m = mp[k], rl = role[q0 + ((j + 1) & 1)];
                if (rl === 1 || rl === 2) { gH[k] = m; gV[k] = m; continue; }
                gH[k] = green(m, mp[k - 1], mp[k + 1], mp[k - 2], mp[k + 2]);
                gV[k] = green(m, mp[k - Wp], mp[k + Wp], mp[k - W2], mp[k + W2]);
            }
        }

        // red and blue from colour differences, per direction, and the candidate's CIELAB
        for (let d = 0; d < 2; d++) {
            const g = w.g[d], R = w.r[d], B = w.b[d], Lp = w.L[d], Ap = w.a[d], Cp = w.c[d];
            for (let i = 3; i < Hp - 3; i++) {
                const q0 = rp(i) * 2;
                for (let j = 3; j < Wp - 3; j++) {
                    const k = i * Wp + j, m = mp[k], gk = g[k], rl = role[q0 + ((j + 1) & 1)];
                    let r, b;
                    if (rl === 0) { r = m; b = f(gk + mean4(mp, g, k, Wp)); }
                    else if (rl === 3) { b = m; r = f(gk + mean4(mp, g, k, Wp)); }
                    else if (rl === 1) { r = f(gk + mean2(mp, g, k, 1)); b = f(gk + mean2(mp, g, k, Wp)); }
                    else { b = f(gk + mean2(mp, g, k, 1)); r = f(gk + mean2(mp, g, k, Wp)); }
                    R[k] = r; B[k] = b;
                    const X = f(f(f(M00 * r) + f(M01 * gk)) + f(M02 * b)), Y = f(f(f(M10 * r) + f(M11 * gk)) + f(M12 * b)), Z = f(f(f(M20 * r) + f(M21 * gk)) + f(M22 * b));
                    const fx = X > EPS ? f(Math.pow(X, E3)) : f(f(X * K1) + K2), fy = Y > EPS ? f(Math.pow(Y, E3)) : f(f(Y * K1) + K2),
                          fz = Z > EPS ? f(Math.pow(Z, E3)) : f(f(Z * K1) + K2);
                    Lp[k] = f(f(116 * fy) - 16); Ap[k] = f(500 * f(fx - fy)); Cp[k] = f(200 * f(fy - fz));
                }
            }
        }

        // homogeneity: neighbours (left, right, up, down) within the adaptive L and ab thresholds, counted per image
        const LH = w.L[0], AH = w.a[0], CH = w.c[0], LV = w.L[1], AV = w.a[1], CV = w.c[1], homH = w.hom[0], homV = w.hom[1];
        for (let i = 4; i < Hp - 4; i++) {
            for (let j = 4; j < Wp - 4; j++) {
                const k = i * Wp + j, lh = LH[k], ah = AH[k], ch = CH[k], lv = LV[k], av = AV[k], cv = CV[k];
                // |dL| and |dab|^2 to the left, right, up and down neighbours of each image
                const h0 = Math.abs(f(lh - LH[k - 1])), h1 = Math.abs(f(lh - LH[k + 1])), h2 = Math.abs(f(lh - LH[k - Wp])), h3 = Math.abs(f(lh - LH[k + Wp]));
                const v0 = Math.abs(f(lv - LV[k - 1])), v1 = Math.abs(f(lv - LV[k + 1])), v2 = Math.abs(f(lv - LV[k - Wp])), v3 = Math.abs(f(lv - LV[k + Wp]));
                const H0 = ab2(ah - AH[k - 1], ch - CH[k - 1]), H1 = ab2(ah - AH[k + 1], ch - CH[k + 1]), H2 = ab2(ah - AH[k - Wp], ch - CH[k - Wp]), H3 = ab2(ah - AH[k + Wp], ch - CH[k + Wp]);
                const V0 = ab2(av - AV[k - 1], cv - CV[k - 1]), V1 = ab2(av - AV[k + 1], cv - CV[k + 1]), V2 = ab2(av - AV[k - Wp], cv - CV[k - Wp]), V3 = ab2(av - AV[k + Wp], cv - CV[k + Wp]);
                const le = Math.min(Math.max(h0, h1), Math.max(v2, v3)), ae = Math.min(Math.max(H0, H1), Math.max(V2, V3));
                homH[k] = (h0 <= le && H0 <= ae ? 1 : 0) + (h1 <= le && H1 <= ae ? 1 : 0) + (h2 <= le && H2 <= ae ? 1 : 0) + (h3 <= le && H3 <= ae ? 1 : 0);
                homV[k] = (v0 <= le && V0 <= ae ? 1 : 0) + (v1 <= le && V1 <= ae ? 1 : 0) + (v2 <= le && V2 <= ae ? 1 : 0) + (v3 <= le && V3 <= ae ? 1 : 0);
            }
        }
        // 3x3 box: vertical sums first
        const sH = w.sum[0], sV = w.sum[1];
        for (let i = 5; i < Hp - 5; i++) for (let j = 4; j < Wp - 4; j++) {
            const k = i * Wp + j;
            sH[k] = homH[k - Wp] + homH[k] + homH[k + Wp]; sV[k] = homV[k - Wp] + homV[k] + homV[k + Wp];
        }

        // pick the image with more homogeneous neighbours (the mean on a tie), un-balance, clip, snap
        const out = isFloat ? new Float32Array(rows * W * 3) : new Uint16Array(rows * W * 3);
        const R0 = w.r[0], R1 = w.r[1], B0 = w.b[0], B1 = w.b[1], G0 = w.g[0], G1 = w.g[1];
        const fin = (v, c) => { if (gains) v = f(v / gains[c]); v = v < 0 ? 0 : v > 1 ? 1 : v; const t = rint(f(v * 65535)); return isFloat ? f(t / 65535) : t; };
        for (let i = P; i < Hp - P; i++) {
            let o = (i - P) * W * 3;
            for (let j = P; j < Wp - P; j++, o += 3) {
                const k = i * Wp + j, hh = sH[k - 1] + sH[k] + sH[k + 1], hv = sV[k - 1] + sV[k] + sV[k + 1];
                let r, g, b;
                if (hh > hv) { r = R0[k]; g = G0[k]; b = B0[k]; }
                else if (hv > hh) { r = R1[k]; g = G1[k]; b = B1[k]; }
                else { r = f(f(R0[k] + R1[k]) * 0.5); g = f(f(G0[k] + G1[k]) * 0.5); b = f(f(B0[k] + B1[k]) * 0.5); }
                out[o] = fin(r, 0); out[o + 1] = fin(g, 1); out[o + 2] = fin(b, 2);
            }
        }
        return out;
    }

    return { band, gainsOf, margin: P };
}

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

    return { genericKernels, fullScale, MAX_TAPS, ahd: ModispAHD() };
})();
