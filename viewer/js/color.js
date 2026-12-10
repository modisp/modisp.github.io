/*
 * MOD-ISP: colour and tone parameters (CPU side, per image / per slider move).
 *
 * Port of modisp metadata/color_spec.py (dng_color_spec), the exposure-curve
 * parameters of metadata/derived.py, and the tone table of
 * modules/tone_mapping.py (exposure tone + ProfileToneCurve spline / ACR3).
 */
const Color = (function () {
    'use strict';

    // ------------------------------------------------------------------
    // Small matrix helpers (row-major arrays of rows)
    // ------------------------------------------------------------------
    const M = {
        mul(a, b) {
            const n = a.length, k = b.length, m = b[0].length;
            const out = [];
            for (let i = 0; i < n; i++) {
                const row = new Array(m).fill(0);
                for (let j = 0; j < m; j++) { let s = 0; for (let t = 0; t < k; t++) s += a[i][t] * b[t][j]; row[j] = s; }
                out.push(row);
            }
            return out;
        },
        vec(a, v) { return a.map(r => r.reduce((s, x, i) => s + x * v[i], 0)); },
        T(a) { return a[0].map((_, j) => a.map(r => r[j])); },
        scale(a, s) { return a.map(r => r.map(x => x * s)); },
        add(a, b) { return a.map((r, i) => r.map((x, j) => x + b[i][j])); },
        diag(v) { return v.map((x, i) => v.map((_, j) => (i === j ? x : 0))); },
        eye(n) { return M.diag(new Array(n).fill(1)); },
        inv(a) {
            const n = a.length, m = a.map((r, i) => r.concat(M.eye(n)[i]));
            for (let c = 0; c < n; c++) {
                let p = c;
                for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
                [m[c], m[p]] = [m[p], m[c]];
                const d = m[c][c];
                if (d === 0) throw new Error('singular matrix');
                for (let j = 0; j < 2 * n; j++) m[c][j] /= d;
                for (let r = 0; r < n; r++) if (r !== c) { const f = m[r][c]; for (let j = 0; j < 2 * n; j++) m[r][j] -= f * m[c][j]; }
            }
            return m.map(r => r.slice(n));
        },
        /** dng_matrix Invert: square inverse, else pseudo-inverse (optionally with a hint). */
        sdkInv(a, hint) {
            if (hint && a.length !== a[0].length && a.length === hint[0].length && a[0].length === hint.length)
                return M.mul(M.inv(M.mul(hint, a)), hint);
            if (a.length === a[0].length) return M.inv(a);
            const b = M.T(a);
            return M.mul(M.inv(M.mul(b, a)), b);
        },
        reshape(flat, cols) {
            if (!flat || !flat.length || flat.length % cols) return null;
            const out = [];
            for (let i = 0; i < flat.length; i += cols) out.push(Array.from(flat.slice(i, i + cols)));
            return out;
        },
        max(v) { return Math.max(...v); },
    };

    const sdkRoundS = (x, f) => { const t = x * f; return (t > 0 ? Math.trunc(t + 0.5) : Math.trunc(t - 0.5)) / f; };
    const sdkRound = (a, f) => a.map(r => (Array.isArray(r) ? r.map(x => sdkRoundS(x, f)) : sdkRoundS(r, f)));

    // ------------------------------------------------------------------
    // Illuminants, xy, temperature
    // ------------------------------------------------------------------
    const D50_XY = [0.3457, 0.3585], D55_XY = [0.3324, 0.3474];
    const ILLUM_T = { 17: 2850, 3: 2850, 24: 3200, 23: 5000, 20: 5500, 1: 5500, 9: 5500, 4: 5500, 18: 5500,
                      21: 6500, 19: 6500, 10: 6500, 22: 7500, 11: 7500, 12: (5700 + 7100) / 2, 13: (4600 + 5500) / 2,
                      14: (3800 + 4500) / 2, 2: (3800 + 4500) / 2, 15: (3250 + 3800) / 2, 16: (2600 + 3250) / 2 };
    const ILLUM_XY = { 17: [0.4476, 0.4074], 3: [0.4476, 0.4074], 18: [0.348483, 0.351747], 19: [0.310061, 0.316150],
                       23: [0.3457, 0.3585], 20: [0.3324, 0.3474], 1: [0.3324, 0.3474], 9: [0.3324, 0.3474], 4: [0.3324, 0.3474],
                       21: [0.3127, 0.3290], 10: [0.3127, 0.3290], 22: [0.2990, 0.3149], 11: [0.2990, 0.3149],
                       12: [0.31310, 0.33727], 13: [0.34588, 0.35875], 14: [0.37417, 0.37281], 2: [0.37208, 0.37529],
                       15: [0.40910, 0.39430], 16: [0.44018, 0.40329] };

    function xyToXYZ(xy) {
        let x = Math.min(Math.max(xy[0], 0.000001), 0.999999), y = Math.min(Math.max(xy[1], 0.000001), 0.999999);
        if (x + y > 0.999999) { const s = 0.999999 / (x + y); x *= s; y *= s; }
        return [x / y, 1, (1 - x - y) / y];
    }
    function xyzToXY(v) { const t = v[0] + v[1] + v[2]; return t > 0 ? [v[0] / t, v[1] / t] : D50_XY.slice(); }
    const PCS_XYZ = xyToXYZ(D50_XY);

    // dng_temperature locus table (r = 1e6/T, u, v, slope)
    const TT = [[0, 0.18006, 0.26352, -0.24341], [10, 0.18066, 0.26589, -0.25479], [20, 0.18133, 0.26846, -0.26876],
        [30, 0.18208, 0.27119, -0.28539], [40, 0.18293, 0.27407, -0.30470], [50, 0.18388, 0.27709, -0.32675],
        [60, 0.18494, 0.28021, -0.35156], [70, 0.18611, 0.28342, -0.37915], [80, 0.18740, 0.28668, -0.40955],
        [90, 0.18880, 0.28997, -0.44278], [100, 0.19032, 0.29326, -0.47888], [125, 0.19462, 0.30141, -0.58204],
        [150, 0.19962, 0.30921, -0.70471], [175, 0.20525, 0.31647, -0.84901], [200, 0.21142, 0.32312, -1.0182],
        [225, 0.21807, 0.32909, -1.2168], [250, 0.22511, 0.33439, -1.4512], [275, 0.23247, 0.33904, -1.7298],
        [300, 0.24010, 0.34308, -2.0637], [325, 0.24702, 0.34655, -2.4681], [350, 0.25591, 0.34951, -2.9641],
        [375, 0.26400, 0.35200, -3.5814], [400, 0.27218, 0.35407, -4.3633], [425, 0.28039, 0.35577, -5.3762],
        [450, 0.28863, 0.35714, -6.7262], [475, 0.29685, 0.35823, -8.5955], [500, 0.30505, 0.35907, -11.324],
        [525, 0.31320, 0.35968, -15.628], [550, 0.32129, 0.36011, -23.325], [575, 0.32931, 0.36038, -40.770],
        [600, 0.33724, 0.36051, -116.45]];
    const TINT_SCALE = -3000;

    /** dng_temperature(xy): [temperature, tint] (SDK tint units). */
    function xyToTempTint(xy) {
        const den = 1.5 - xy[0] + 6 * xy[1];
        const u = 2 * xy[0] / den, v = 3 * xy[1] / den;
        let lastDt = 0, lastDu = 0, lastDv = 0;
        for (let i = 1; i < TT.length; i++) {
            let du = 1, dv = TT[i][3];
            const nrm = Math.hypot(du, dv); du /= nrm; dv /= nrm;
            let uu = u - TT[i][1], vv = v - TT[i][2];
            let dt = -uu * dv + vv * du;
            if (dt <= 0 || i === TT.length - 1) {
                dt = Math.max(0, -dt);
                const f = i === 1 ? 0 : dt / (lastDt + dt);
                const temp = 1e6 / (TT[i - 1][0] * f + TT[i][0] * (1 - f));
                uu = u - (TT[i - 1][1] * f + TT[i][1] * (1 - f));
                vv = v - (TT[i - 1][2] * f + TT[i][2] * (1 - f));
                let du2 = du * (1 - f) + lastDu * f, dv2 = dv * (1 - f) + lastDv * f;
                const n2 = Math.hypot(du2, dv2); du2 /= n2; dv2 /= n2;
                return [temp, (uu * du2 + vv * dv2) * TINT_SCALE];
            }
            lastDt = dt; lastDu = du; lastDv = dv;
        }
        return [0, 0];
    }
    const xyToTemp = xy => xyToTempTint(xy)[0];

    /** dng_temperature::Get_xy_coord. */
    function tempTintToXY(temp, tint) {
        const r = 1e6 / temp, offset = tint / TINT_SCALE;
        for (let i = 0; i < 30; i++) {
            if (r < TT[i + 1][0] || i === 29) {
                const f = (TT[i + 1][0] - r) / (TT[i + 1][0] - TT[i][0]);
                let u = TT[i][1] * f + TT[i + 1][1] * (1 - f), v = TT[i][2] * f + TT[i + 1][2] * (1 - f);
                let uu1 = 1, vv1 = TT[i][3], uu2 = 1, vv2 = TT[i + 1][3];
                const l1 = Math.sqrt(1 + vv1 * vv1), l2 = Math.sqrt(1 + vv2 * vv2);
                uu1 /= l1; vv1 /= l1; uu2 /= l2; vv2 /= l2;
                let uu3 = uu1 * f + uu2 * (1 - f), vv3 = vv1 * f + vv2 * (1 - f);
                const l3 = Math.hypot(uu3, vv3); uu3 /= l3; vv3 /= l3;
                u += uu3 * offset; v += vv3 * offset;
                return [1.5 * u / (u - 4 * v + 2), v / (u - 4 * v + 2)];
            }
        }
        return D50_XY.slice();
    }

    function illuminantTemp(code) { return code == null ? 0 : (ILLUM_T[code] || 0); }
    function illuminantXY(code) {
        const xy = code === 24 ? tempTintToXY(3200, 0) : (ILLUM_XY[code] || D50_XY);
        return xyzToXY(xyToXYZ(xy));
    }

    function mapWhiteMatrix(w1, w2) {
        const mb = [[0.8951, 0.2664, -0.1614], [-0.7502, 1.7135, 0.0367], [0.0389, -0.0685, 1.0296]];
        const a = M.vec(mb, xyToXYZ(w1)).map(x => Math.max(x, 0)), b = M.vec(mb, xyToXYZ(w2)).map(x => Math.max(x, 0));
        const s = [0, 1, 2].map(i => Math.min(Math.max(a[i] > 0 ? b[i] / a[i] : 10, 0.1), 10));
        return M.mul(M.mul(M.inv(mb), M.diag(s)), mb);
    }
    function normalizeColorMatrix(m) {
        const c = M.vec(m, PCS_XYZ), mx = M.max(c);
        if (mx > 0 && (mx < 0.99 || mx > 1.01)) m = M.scale(m, 1 / mx);
        return sdkRound(m, 10000);
    }
    function normalizeForwardMatrix(m) {
        const xyz = m.map(r => r.reduce((s, x) => s + x, 0));
        return M.mul(M.diag(PCS_XYZ.map((p, i) => p / xyz[i])), m);
    }
    function tripleWeights(white, l1, l2, l3) {
        const pt = xy => { const [t, tint] = xyToTempTint(xy); return [t > 0 ? Math.min(1500 / t, 1) : 1, tint / 200]; };
        const p = pt(white);
        let ws = [l1, l2, l3].map(l => { const q = pt(l); return 1 / ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + 1e-8); });
        let tot = ws.reduce((a, b) => a + b);
        ws = ws.map(w => w / tot).map(w => w * w * (3 - 2 * w)).map(w => Math.min(Math.max((w - 0.02) / 0.98, 0), 1));
        tot = ws.reduce((a, b) => a + b);
        const w1 = ws[0] / tot, w2 = ws[1] / tot;
        return [w1, w2, Math.max(1 - w1 - w2, 0)];
    }

    // ------------------------------------------------------------------
    // dng_color_spec
    // ------------------------------------------------------------------
    class ColorSpec {
        constructor(meta) {
            let cm1 = M.reshape(meta.colorMatrix1, 3);
            if (!cm1) throw new Error('ColorMatrix1 missing');
            const n = cm1.length;
            this.channels = n;
            cm1 = normalizeColorMatrix(cm1);
            let cm2 = M.reshape(meta.colorMatrix2, 3);
            cm2 = cm2 && cm2.length === n ? normalizeColorMatrix(cm2) : null;
            let cm3 = M.reshape(meta.colorMatrix3, 3);
            cm3 = cm3 && cm3.length === n ? normalizeColorMatrix(cm3) : null;
            const fmOf = v => { const m = M.reshape(v, n); return m && m.length === 3 ? sdkRound(m, 10000) : null; };
            let fm1 = fmOf(meta.forwardMatrix1), fm2 = fmOf(meta.forwardMatrix2), fm3 = fmOf(meta.forwardMatrix3);
            let rm1 = fmOf(meta.reductionMatrix1), rm2 = fmOf(meta.reductionMatrix2);
            let t1 = illuminantTemp(meta.calibrationIlluminant1), t2 = illuminantTemp(meta.calibrationIlluminant2);
            this.lights = [illuminantXY(meta.calibrationIlluminant1), illuminantXY(meta.calibrationIlluminant2), illuminantXY(meta.calibrationIlluminant3)];
            let cc1 = M.eye(n), cc2 = M.eye(n), cc3 = M.eye(n);
            if (meta.cameraCalibrationSignature === meta.profileCalibrationSignature) {
                const cc = v => { const m = M.reshape(v, n); return m && m.length === n ? m : null; };
                cc1 = cc(meta.cameraCalibration1) || cc1; cc2 = cc(meta.cameraCalibration2) || cc2; cc3 = cc(meta.cameraCalibration3) || cc3;
            }
            let ab = new Array(n).fill(1);
            const b = meta.analogBalance;
            if (b && b.length >= n && Math.min(...b.slice(0, n)) > 0) {
                const mn = Math.min(...b.slice(0, n));
                ab = sdkRound(b.slice(0, n).map(x => x / mn), 1000000);
            }
            this.ab = M.diag(ab);
            if (fm1) fm1 = normalizeForwardMatrix(fm1);
            cm1 = M.mul(M.mul(this.ab, cc1), cm1);
            this.num = 2;
            if (!cm2 || t1 <= 0 || t2 <= 0 || t1 === t2) {
                t1 = t2 = 5000; cm2 = cm1; fm2 = fm1; rm2 = rm1; cc2 = cc1; this.num = 1;
            } else if (cm3) {
                this.num = 3;
                if (fm2) fm2 = normalizeForwardMatrix(fm2);
                if (fm3) fm3 = normalizeForwardMatrix(fm3);
                cm2 = M.mul(M.mul(this.ab, cc2), cm2);
                cm3 = M.mul(M.mul(this.ab, cc3), cm3);
            } else {
                if (fm2) fm2 = normalizeForwardMatrix(fm2);
                cm2 = M.mul(M.mul(this.ab, cc2), cm2);
                if (t1 > t2) { [t1, t2] = [t2, t1]; [cm1, cm2] = [cm2, cm1]; [fm1, fm2] = [fm2, fm1]; [rm1, rm2] = [rm2, rm1]; [cc1, cc2] = [cc2, cc1]; }
            }
            Object.assign(this, { t1, t2, cm: [cm1, cm2, cm3], fm: [fm1, fm2, fm3], rm: [rm1, rm2, null], cc: [cc1, cc2, cc3] });
        }
        weight(white) {
            const t = xyToTemp(white);
            if (t <= this.t1) return 1;
            if (t >= this.t2) return 0;
            return (1 / t - 1 / this.t2) / (1 / this.t1 - 1 / this.t2);
        }
        findXYZtoCamera(white) {
            if (this.num === 3) {
                const w = tripleWeights(white, ...this.lights);
                const blend = t => (t.some(m => !m) ? null : M.add(M.add(M.scale(t[0], w[0]), M.scale(t[1], w[1])), M.scale(t[2], w[2])));
                return [blend(this.cm), blend(this.fm), null, blend(this.cc)];
            }
            const g = this.weight(white);
            const interp = (a, b) => (a && b ? (g >= 1 ? a : g <= 0 ? b : M.add(M.scale(a, g), M.scale(b, 1 - g))) : (a || b));
            return [interp(this.cm[0], this.cm[1]), interp(this.fm[0], this.fm[1]), interp(this.rm[0], this.rm[1]), interp(this.cc[0], this.cc[1])];
        }
        neutralToXY(neutral) {
            let last = D50_XY.slice();
            for (let p = 0; p < 30; p++) {
                const cm = this.findXYZtoCamera(last)[0];
                let nxt = xyzToXY(M.vec(M.sdkInv(cm), neutral));
                if (Math.abs(nxt[0] - last[0]) + Math.abs(nxt[1] - last[1]) < 1e-7) return nxt;
                if (p === 29) nxt = [(last[0] + nxt[0]) / 2, (last[1] + nxt[1]) / 2];
                last = nxt;
            }
            return last;
        }
        /** SetWhiteXY: { cameraWhite, cameraToPCS } */
        setWhiteXY(white) {
            const [cm, fm, rm, cc] = this.findXYZtoCamera(white);
            let cw = M.vec(cm, xyToXYZ(white));
            const mx = M.max(cw);
            cw = cw.map(x => Math.min(Math.max(x / mx, 0.001), 1));
            let pcsToCam = M.mul(cm, mapWhiteMatrix(D50_XY, white));
            const s = M.max(M.vec(pcsToCam, PCS_XYZ));
            pcsToCam = M.scale(pcsToCam, 1 / s);
            let camToPCS;
            if (fm) {
                const itr = M.sdkInv(M.mul(this.ab, cc));
                const ref = M.vec(itr, cw);
                camToPCS = M.mul(M.mul(fm, M.inv(M.diag(ref))), itr);
            } else camToPCS = M.sdkInv(pcsToCam, rm);
            return { cameraWhite: cw, cameraToPCS: camToPCS };
        }
    }

    // ProPhoto MatrixFromPCS (SetMatrixToPCS rescales rows so device white -> PCS white)
    const PROPHOTO_FROM_PCS = (() => {
        const m = [[0.7977, 0.1352, 0.0313], [0.2880, 0.7119, 0.0001], [0.0000, 0.0000, 0.8249]];
        const w = m.map(r => r[0] + r[1] + r[2]);
        return M.inv(M.mul(M.diag(PCS_XYZ.map((p, i) => p / w[i])), m));
    })();

    // Output spaces, the same registry as modisp.color.OUTPUT_SPACES (library, color/spaces.py). xfer: 'srgb' (IEC 61966-2-1 curve),
    // 'romm' (ProPhoto 1.8 gamma with the reference spline toe), 'linear' (none), 'lab' (CIELAB, D50; stage 15 encodes, no curve).
    const SPACE_TO_PCS = {
        srgb: [[0.4361, 0.3851, 0.1431], [0.2225, 0.7169, 0.0606], [0.0139, 0.0971, 0.7141]],
        p3: [[0.5151, 0.2920, 0.1571], [0.2412, 0.6922, 0.0666], [-0.0010, 0.0419, 0.7843]],
        prophoto: [[0.7977, 0.1352, 0.0313], [0.2880, 0.7119, 0.0001], [0.0000, 0.0000, 0.8249]],
    };
    const OUTPUT_SPACES = {
        srgb: { label: 'sRGB', primaries: 'srgb', xfer: 'srgb', lab: false, note: 'sRGB primaries, D65 white, sRGB curve (default)' },
        p3: { label: 'Display P3', primaries: 'p3', xfer: 'srgb', lab: false, note: 'P3 primaries, D65 white, sRGB curve' },
        prophoto: { label: 'ProPhoto RGB', primaries: 'prophoto', xfer: 'romm', lab: false, note: 'ROMM RGB, D50 white, 1.8 gamma' },
        linear_srgb: { label: 'Linear sRGB', primaries: 'srgb', xfer: 'linear', lab: false, note: 'sRGB primaries, no transfer function' },
        linear_p3: { label: 'Linear Display P3', primaries: 'p3', xfer: 'linear', lab: false, note: 'P3 primaries, no transfer function' },
        linear_prophoto: { label: 'Linear ProPhoto', primaries: 'prophoto', xfer: 'linear', lab: false, note: 'ProPhoto primaries, no transfer function' },
        lab: { label: 'CIE LAB (D50)', primaries: null, xfer: 'lab', lab: true, note: 'L* a* b*, D50 white. Shown encoded as L/100, (a+128)/255, (b+128)/255.' },
    };
    /** MatrixToPCS of a space, rows rescaled so device white maps to the PCS white (D50). */
    function matrixToPCS(name) {
        const m = SPACE_TO_PCS[name], w = m.map(r => r[0] + r[1] + r[2]);
        return M.mul(M.diag(PCS_XYZ.map((p, i) => p / w[i])), m);
    }
    /** Linear ProPhoto -> the space's linear primaries (identity for ProPhoto; ProPhoto -> XYZ D50 for CIELAB). The library's recipe, in float64. */
    function outputMatrix(id) {
        const sp = OUTPUT_SPACES[id] || OUTPUT_SPACES.srgb, pp = matrixToPCS('prophoto');
        if (sp.lab) return pp;
        if (sp.primaries === 'prophoto') return M.eye(3);
        return M.mul(M.inv(matrixToPCS(sp.primaries)), pp);
    }
    const OUTPUT_MATRICES = {};
    for (const id in OUTPUT_SPACES) OUTPUT_MATRICES[id] = outputMatrix(id);

    /** As-shot white xy (CameraNeutral, else AsShotWhiteXY, else D55). */
    function asShotWhite(spec, meta) {
        const n = meta.asShotNeutral;
        if (n && n.length >= spec.channels && Math.max(...n.slice(0, spec.channels)) > 0) {
            const nn = n.slice(0, spec.channels), mx = Math.max(...nn);
            return spec.neutralToXY(sdkRound(nn.map(x => x / mx), 1000000));
        }
        const w = meta.asShotWhiteXY;
        if (w && w.length >= 2 && w[0] > 0 && w[1] > 0) return [sdkRoundS(w[0], 1e6), sdkRoundS(w[1], 1e6)];
        return D55_XY.slice();
    }

    /**
     * HueSatMapForWhite_Dual weight for table 1 (tag order), with the quantities it came from:
     * { weight, temp (K of the white), t1, t2 (K of CalibrationIlluminant1/2), dual }. dual false: one table applies in full.
     */
    function hueSatBlend(white, meta) {
        let t1 = illuminantTemp(meta.calibrationIlluminant1), t2 = illuminantTemp(meta.calibrationIlluminant2);
        const k1 = t1, k2 = t2, t = xyToTemp(white);
        if (t1 <= 0 || t2 <= 0 || t1 === t2) return { weight: 1, temp: t, t1: k1, t2: k2, dual: false };
        const rev = t1 > t2;
        if (rev) [t1, t2] = [t2, t1];
        const g = t <= t1 ? 1 : t >= t2 ? 0 : (1 / t - 1 / t2) / (1 / t1 - 1 / t2);
        return { weight: rev ? 1 - g : g, temp: t, t1: k1, t2: k2, dual: true };
    }
    /** HueSatMapForWhite_Dual weight for table 1 (tag order). */
    function hueSatWeight(white, meta) { return hueSatBlend(white, meta).weight; }

    // ------------------------------------------------------------------
    // Exposure ramp (calculate_exposure_curve_params)
    // ------------------------------------------------------------------
    function exposureParams(meta, userExposure = 0, shadowsOverride = null) {
        const tag = meta.baselineExposure || 0;
        let shadows = (meta.colorimetricReference !== 0 || meta.defaultBlackRender === 1) ? 0 : 5;
        if (shadowsOverride != null) shadows = shadowsOverride;
        const multi = meta.isCFA && meta.whiteLevel && meta.whiteLevel.length > 1;
        const stage3Gain = multi ? Math.pow(2, tag) : 1;
        const baselineRender = tag + (meta.baselineExposureOffset || 0) - Math.log2(stage3Gain);
        const total = userExposure + baselineRender;
        const white = 1 / Math.pow(2, Math.max(0, total));
        let black = Math.min(shadows * (meta.shadowScale || 1) * stage3Gain * 0.001, 0.99 * white);
        const slope = white > black ? 1 / (white - black) : 1;
        const radius = slope > 0 ? Math.min(0.5 * black, (1 / 16) / slope) : 0;
        const qscale = radius > 0 ? slope / (4 * radius) : 0;
        return { black, white, slope, radius, qscale, total, baselineRender };
    }

    // ------------------------------------------------------------------
    // Tone curve
    // ------------------------------------------------------------------
    function splineSlopes(X, Y) {
        const n = X.length, S = new Array(n).fill(0);
        let A = X[1] - X[0], B = (Y[1] - Y[0]) / A;
        S[0] = B;
        for (let j = 2; j < n; j++) {
            const C = X[j] - X[j - 1], Dd = (Y[j] - Y[j - 1]) / C;
            S[j - 1] = (B * C + Dd * A) / (A + C);
            A = C; B = Dd;
        }
        S[n - 1] = 2 * B - S[n - 2];
        S[0] = 2 * S[0] - S[1];
        if (n > 2) {
            const E = new Array(n).fill(0), F = new Array(n).fill(0), G = new Array(n).fill(0);
            F[0] = 0.5; E[n - 1] = 0.5;
            G[0] = 0.75 * (S[0] + S[1]); G[n - 1] = 0.75 * (S[n - 2] + S[n - 1]);
            for (let j = 1; j < n - 1; j++) {
                const a = (X[j + 1] - X[j - 1]) * 2;
                E[j] = (X[j + 1] - X[j]) / a; F[j] = (X[j] - X[j - 1]) / a; G[j] = 1.5 * S[j];
            }
            for (let j = 1; j < n; j++) {
                const a = 1 - F[j - 1] * E[j];
                if (j !== n - 1) F[j] /= a;
                G[j] = (G[j] - G[j - 1] * E[j]) / a;
            }
            for (let j = n - 2; j >= 0; j--) G[j] = G[j] - F[j] * G[j + 1];
            return G;
        }
        return S;
    }
    function splineEval(X, Y, S, q) {
        if (q <= X[0]) return Y[0];
        if (q >= X[X.length - 1]) return Y[Y.length - 1];
        let j = 1;
        while (j < X.length - 1 && X[j] < q) j++;
        const A = X[j] - X[j - 1], B = (q - X[j - 1]) / A, C = (X[j] - q) / A;
        return ((Y[j - 1] * (2 - C + B) + S[j - 1] * A * B) * C * C) + ((Y[j] * (2 - B + C) - S[j] * A * C) * B * B);
    }
    /** dng_tone_curve::IsValid on flat [x0, y0, x1, y1, ...] points. */
    function curveValid(pts) {
        if (!pts || pts.length < 4 || pts.length % 2) return false;
        for (let i = 0; i < pts.length; i++) if (!isFinite(pts[i]) || pts[i] < 0 || pts[i] > 1) return false;
        for (let i = 2; i < pts.length; i += 2) if (pts[i] <= pts[i - 2]) return false;
        return true;
    }

    /**
     * 4097-entry tone table: exposure tone (negative total exposure), clamp,
     * then the profile curve (spline), the ACR3 default, or identity.
     * curve: flat points | 'acr3' | 'identity'
     */
    function toneTable(curve, totalExposure, count = 4096) {
        const t = new Float32Array(count + 1);
        const neg = totalExposure < 0;
        const slope = Math.pow(2, totalExposure), a = 16 / 9 * (1 - slope), b = slope - 0.5 * a, c = 1 - a - b;
        let X, Y, S;
        const useSpline = Array.isArray(curve) || ArrayBuffer.isView(curve);
        if (useSpline) { X = []; Y = []; for (let i = 0; i < curve.length; i += 2) { X.push(curve[i]); Y.push(curve[i + 1]); } S = splineSlopes(X, Y); }
        for (let i = 0; i <= count; i++) {
            const x = i / count;
            let y = neg ? (x <= 0.25 ? x * slope : (a * x + b) * x + c) : x;
            y = Math.min(1, Math.max(0, y));
            if (useSpline) y = splineEval(X, Y, S, y);
            else if (curve === 'acr3') {
                const f = y * 1024, k = Math.min(1023, Math.floor(f));
                y = ACR3_CURVE[k] + (ACR3_CURVE[k + 1] - ACR3_CURVE[k]) * (f - k);
            }
            t[i] = y;
        }
        return t;
    }

    /** The profile's tone curve as the renderer uses it: flat points, 'acr3', or 'identity'. */
    function profileCurve(meta) {
        if (meta.colorimetricReference !== 0) return 'identity';
        return curveValid(meta.toneCurve) ? Array.from(meta.toneCurve) : 'acr3';
    }

    return { M, ColorSpec, asShotWhite, hueSatWeight, hueSatBlend, exposureParams, toneTable, profileCurve, curveValid,
             splineSlopes, splineEval, xyToTempTint, tempTintToXY, PROPHOTO_FROM_PCS, OUTPUT_MATRICES, OUTPUT_SPACES, PCS_XYZ, D50_XY };
})();
