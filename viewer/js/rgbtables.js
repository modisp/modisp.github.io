/*
 * MOD-ISP: RGBTables (DNG 1.6, tag 52543) - CPU side.
 *
 * Masked 3-D colour tables after the tone curve, as written by phone apps
 * (Apple ProRAW, Indigo, Samsung): a background table plus tables tied to
 * semantic masks ("sky", "subject"). Port of modisp modules/rgb_tables.py and
 * metadata/tag_readers.parse_rgb_tables; the per-pixel part is in render.js.
 *
 *   RGBTables.parse(bytes, littleEndian, draft)  -> { sequential, tables } | null
 *   RGBTables.readMasks(dng, names)              -> { name: { width, height, data (Uint8 0-255) } }
 *   RGBTables.prepare(meta, masks, H3, W3)       -> renderer state, or null (nothing applies)
 */
const RGBTables = (function () {
    'use strict';
    const PRIMARIES = { 0: 'srgb', 1: 'adobe', 2: 'p3', 3: 'rec2020', 4: 'prophoto' };
    const GAMMAS = { 0: 'linear', 1: 'srgb', 2: 'gamma_1_8', 3: 'gamma_2_2', 4: 'rec2020' };
    const MAX_ENTRIES = 5;           // tables the shader takes (4 masked + background)

    // ------------------------------------------------------------------
    // Tag
    // ------------------------------------------------------------------
    function parse(bytes, le, draft = false) {
        if (!bytes || bytes.length < 4) return null;
        const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        let pos = 0;
        const need = n => { if (pos + n > bytes.length) throw new Error('Truncated RGBTables tag'); };
        try {
            need(4);
            const num = dv.getUint32(pos, le); pos += 4;
            if (num === 0 || num > 20) return null;
            let method = 0;
            if (!draft) { need(4); method = dv.getUint32(pos, le); pos += 4; if (method > 1) return null; }
            const tables = [];
            for (let i = 0; i < num; i++) {
                need(2);
                const len = dv.getUint16(pos, le); pos += 2;
                need(len);
                let name = '';
                for (let k = 0; k < len && bytes[pos + k]; k++) name += String.fromCharCode(bytes[pos + k]);
                pos += len;
                need(5);
                const [divisions, pixelType, gamma, primaries, gamut] = bytes.subarray(pos, pos + 5); pos += 5;
                if (divisions < 2 || divisions > 32 || pixelType > 2 || !(gamma in GAMMAS) || !(primaries in PRIMARIES) || gamut > 1) return null;
                const count = divisions ** 3 * 3, size = [1, 2, 4][pixelType];
                need(count * size);
                const samples = new Uint16Array(count);
                // samples are copied raw and read in host (little endian) order, as the SDK does
                const sv = new DataView(bytes.buffer, bytes.byteOffset + pos, count * size);
                for (let k = 0; k < count; k++) {
                    if (pixelType === 0) samples[k] = bytes[pos + k] * 257;
                    else if (pixelType === 1) samples[k] = sv.getUint16(2 * k, true);
                    else { const v = Math.fround(sv.getFloat32(4 * k, true) * 65535); samples[k] = (v > 0 ? Math.trunc(v + 0.5) : Math.trunc(v - 0.5)) & 0xFFFF; }
                }
                pos += count * size;
                tables.push({ name, divisions, gamma: GAMMAS[gamma], primaries: PRIMARIES[primaries], gamutExtend: !!gamut, samples });
            }
            if (tables.filter(t => !t.name).length > 1) return null;
            return { sequential: method === 1, tables };
        } catch (e) { return null; }
    }

    // ------------------------------------------------------------------
    // Semantic masks (NewSubfileType 0x10004, SemanticName 52526)
    // ------------------------------------------------------------------
    function readMasks(dng, names) {
        const out = {};
        const want = new Set(names.filter(Boolean));
        if (!want.size) return out;
        const { tiff } = dng, D = self.ModispDecode;
        const n = (ifd, c) => DNG.tagNums(tiff, ifd, c);
        for (const ifd of tiff.ifds) {
            const nst = n(ifd, 254);
            if (!nst || nst[0] !== 0x10004) continue;
            const nb = DNG.tagBytes(tiff, ifd, 52526);
            let name = '';
            if (nb) for (let k = 0; k < nb.length && nb[k]; k++) name += String.fromCharCode(nb[k]);
            if (!want.has(name) || out[name]) continue;
            try {
                const W = n(ifd, 256)[0], H = n(ifd, 257)[0], bps = (n(ifd, 258) || [8])[0], comp = (n(ifd, 259) || [1])[0];
                const tiled = ifd.tags.has(322);
                const tw = tiled ? n(ifd, 322)[0] : W, th = tiled ? n(ifd, 323)[0] : ((n(ifd, 278) || [H])[0]);
                const offs = n(ifd, tiled ? 324 : 273), cnts = n(ifd, tiled ? 325 : 279);
                const across = Math.ceil(W / tw);
                const data = new Uint8Array(W * H);
                const scale = bps > 8 ? 255 / ((2 ** bps) - 1) : 1;
                offs.forEach((off, k) => {
                    const bytes = new Uint8Array(tiff.buffer, off, cnts[k]);
                    const x0 = tiled ? (k % across) * tw : 0, y0 = tiled ? ((k / across) | 0) * th : k * th;
                    const h = tiled ? th : Math.min(th, H - y0);
                    let tile, rowLen = tw;
                    if (comp === 7) { const j = D.decodeLJPEG(bytes); tile = j.data; rowLen = j.width * j.comps; }
                    else if (comp === 1) { tile = new Uint16Array(tw * h); D.unpackInts(bytes, 0, h, tw, bps, tiff.le, tile); }
                    else throw new Error('mask compression ' + comp);
                    for (let y = 0; y < h && y0 + y < H; y++)
                        for (let x = 0; x < tw && x0 + x < W; x++) data[(y0 + y) * W + x0 + x] = Math.round(tile[y * rowLen + x] * scale);
                });
                out[name] = { width: W, height: H, data };
            } catch (e) { /* unreadable mask: its table is skipped, as for a missing mask */ }
        }
        return out;
    }

    // ------------------------------------------------------------------
    // Colour spaces and gamma tables (dng_rgb_to_rgb_table_data)
    // ------------------------------------------------------------------
    const SPACE_TO_PCS = {
        srgb: [[0.4361, 0.3851, 0.1431], [0.2225, 0.7169, 0.0606], [0.0139, 0.0971, 0.7141]],
        adobe: [[0.6097, 0.2053, 0.1492], [0.3111, 0.6257, 0.0632], [0.0195, 0.0609, 0.7446]],
        prophoto: [[0.7977, 0.1352, 0.0313], [0.2880, 0.7119, 0.0001], [0.0000, 0.0000, 0.8249]],
        p3: [[0.5151, 0.2920, 0.1571], [0.2412, 0.6922, 0.0666], [-0.0010, 0.0419, 0.7843]],
        rec2020: [[0.6735, 0.1657, 0.1251], [0.2791, 0.6753, 0.0456], [-0.0019, 0.0300, 0.7971]],
    };
    const PCS = (() => { const x = 0.3457, y = 0.3585; return [x / y, 1, (1 - x - y) / y]; })();
    function toPCS(space) {
        const M = Color.M, m = SPACE_TO_PCS[space], w = m.map(r => r[0] + r[1] + r[2]);
        return M.mul(M.diag(PCS.map((p, i) => p / w[i])), m);
    }
    function matrices(primaries) {
        if (primaries === 'prophoto') return null;
        const M = Color.M, sp = toPCS(primaries), pp = toPCS('prophoto');
        return { enc: M.mul(M.inv(sp), pp), dec: M.mul(M.inv(pp), sp) };
    }

    function spline(x, x0, y0, s0, x1, y1, s1) {
        const A = x1 - x0, B = (x - x0) / A, C = (x1 - x) / A;
        return ((y0 * (2 - C + B) + s0 * A * B) * C * C) + ((y1 * (2 - B + C) - s1 * A * C) * B * B);
    }
    function numericInverse(f, y) {
        let x0 = 0, y0 = f(0), x1 = 1, y1 = f(1);
        for (let i = 0; i < 30 && Math.abs(y1 - y0) >= 1e-10; i++) {
            const x2 = Math.min(Math.max(x1 + (y - y1) * (x1 - x0) / (y1 - y0), 0), 1);
            x0 = x1; y0 = y1; x1 = x2; y1 = f(x2);
        }
        return x1;
    }
    function powerToe(gamma, x1, y1, s1) {
        const ev = x => (x <= x1 ? spline(x, 0, 0, 32, x1, y1, s1) : Math.pow(x, gamma));
        return [ev, y => (y > 0 && y < y1 ? numericInverse(ev, y) : Math.pow(y, 1 / gamma))];
    }
    const GAMMA_FN = {
        srgb: [x => (x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055),
               y => (y <= 0.0031308 * 12.92 ? y / 12.92 : Math.pow((y + 0.055) / 1.055, 2.4))],
        gamma_1_8: powerToe(1 / 1.8, 8.2118790552e-4, 0.019310851, 13.064306598),
        gamma_2_2: powerToe(1 / 2.2, 0.0034800731, 0.0763027458, 9.9661890075),
        rec2020: (() => {
            const a = 1.0992968268094429, b = 0.0180539685108078, s = 4.5, g = 0.45;
            return [x => (x <= b ? s * x : a * Math.pow(x, g) - (a - 1)), y => (y <= s * b ? y / s : Math.pow((y + (a - 1)) / a, 1 / g))];
        })(),
    };
    const TABLE = 4096;

    // ------------------------------------------------------------------
    // Mask resampling weights (dng_resample_weights, bicubic, 16-bit)
    // ------------------------------------------------------------------
    function weights16(scale) {
        scale = Math.min(scale, 1);
        const radius = Math.ceil(2 / scale), width = 2 * radius;
        const bic = x => { x = Math.abs(x); const A = -0.75; return x >= 2 ? 0 : x >= 1 ? ((A * x - 5 * A) * x + 8 * A) * x - 4 * A : ((A + 2) * x - (A + 3)) * x * x + 1; };
        const out = new Float32Array(128 * width);
        for (let s = 0; s < 128; s++) {
            const f = s / 128;
            const w32 = [];
            for (let j = 0; j < width; j++) w32.push(Math.fround(bic(((j - radius + 1) - f) * scale)));
            const t = w32.reduce((a, b) => a + b, 0), s32 = Math.fround(1 / t);
            const row = w32.map(w => { const v = Math.fround(w * s32) * 16384; return v > 0 ? Math.trunc(v + 0.5) : Math.trunc(v - 0.5); });
            row[radius - (f >= 0.5 ? 0 : 1)] += 16384 - row.reduce((a, b) => a + b, 0);
            out.set(row, s * width);
        }
        return { radius, width, data: out };
    }

    // ------------------------------------------------------------------
    // Renderer state
    // ------------------------------------------------------------------
    /**
     * dng_masked_rgb_table_render_data::Initialize: which tables apply, with which masks.
     * H3, W3: the stage-3 size the masks are resampled to.
     */
    function prepare(rt, masks, H3, W3) {
        if (!rt || !rt.tables.length) return null;
        const entries = [];
        let background = null;
        for (const t of rt.tables) {
            if (!t.name) { background = t; if (rt.sequential) entries.push({ table: t, mask: -1 }); }
            else if (masks[t.name]) entries.push({ table: t, mask: t.name });
        }
        if (!background && !entries.length) return null;
        const masked = entries.filter(e => e.mask !== -1);
        if (masked.length > 4) masked.length = 4;
        const list = rt.sequential ? entries.slice(0, MAX_ENTRIES) : [...masked, ...(background ? [{ table: background, mask: -1 }] : [])];
        const maskNames = [...new Set(list.filter(e => e.mask !== -1).map(e => e.mask))];
        // table atlas: table k at rows [row_k, row_k + D), texel (g * D + b, row + r)
        const maxD = Math.max(...list.map(e => e.table.divisions));
        const rows = list.reduce((s, e) => s + e.table.divisions, 0);
        const atlas = new Float32Array(maxD * maxD * rows * 3);
        let row = 0;
        const gammaRows = [], gammaIndex = {};
        const shaderEntries = list.map(e => {
            const t = e.table, Dd = t.divisions;
            for (let r = 0; r < Dd; r++) for (let g = 0; g < Dd; g++) for (let b = 0; b < Dd; b++) {
                const src = ((r * Dd + g) * Dd + b) * 3, dst = (((row + r) * maxD * maxD) + g * Dd + b) * 3;
                atlas[dst] = t.samples[src]; atlas[dst + 1] = t.samples[src + 1]; atlas[dst + 2] = t.samples[src + 2];
            }
            const ent = { D: Dd, row, mats: matrices(t.primaries), gamut: t.gamutExtend, gamma: -1,
                          mask: e.mask === -1 ? -1 : maskNames.indexOf(e.mask), name: t.name || '(background)' };
            row += Dd;
            if (GAMMA_FN[t.gamma]) {
                if (!(t.gamma in gammaIndex)) { gammaIndex[t.gamma] = gammaRows.length; gammaRows.push(t.gamma); }
                ent.gamma = gammaIndex[t.gamma];
            }
            return ent;
        });
        const gammaTex = new Float32Array((TABLE + 2) * Math.max(1, gammaRows.length * 2));
        gammaRows.forEach((name, k) => {
            const [enc, dec] = GAMMA_FN[name];
            for (let j = 0; j <= TABLE; j++) {
                gammaTex[(2 * k) * (TABLE + 2) + j] = Math.fround(enc(j / TABLE));
                gammaTex[(2 * k + 1) * (TABLE + 2) + j] = Math.fround(dec(j / TABLE));
            }
            gammaTex[(2 * k) * (TABLE + 2) + TABLE + 1] = gammaTex[(2 * k) * (TABLE + 2) + TABLE];
            gammaTex[(2 * k + 1) * (TABLE + 2) + TABLE + 1] = gammaTex[(2 * k + 1) * (TABLE + 2) + TABLE];
        });
        const maskList = maskNames.map(n => {
            const m = masks[n];
            const wv = weights16(H3 / m.height), wh = weights16(W3 / m.width);
            return { name: n, ...m, wv, wh };
        });
        return { sequential: rt.sequential, hasBackground: !!background,
                 entries: shaderEntries, atlas: { width: maxD * maxD, height: rows, data: atlas },
                 gamma: { width: TABLE + 2, height: Math.max(1, gammaRows.length * 2), data: gammaTex },
                 masks: maskList, stage3: [W3, H3] };
    }

    return { parse, readMasks, prepare, MAX_ENTRIES };
})();
