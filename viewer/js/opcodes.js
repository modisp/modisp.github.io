/*
 * MOD-ISP: DNG opcode lists.
 *
 * One registry (REGISTRY, keyed by opcode id) describes every opcode: its name, the lists it may appear in,
 * how its parameters are parsed and where it runs:
 *
 *   point   pointwise ops (GainMap, FixVignetteRadial, MapTable, MapPolynomial, Delta/ScalePerRow/Column):
 *           cpu(params, H, W) -> (x, row, col, plane) => x   used by OpcodeList1 (raw values) and
 *                                                            OpcodeList2 (linearized values), per row, in the workers
 *           glsl + pack(params, ctx)                          used by OpcodeList3 on the GPU (render.js)
 *   repair  FixBadPixelsConstant / FixBadPixelsList (OpcodeList1, repaired on the stage-2 CFA)
 *   warp    WarpRectilinear / WarpRectilinear2 / WarpFisheye (OpcodeList3, GPU, one warp)
 *   trim    TrimBounds (any list, applied in DNG.open)
 *
 * plan(list, ops) sorts a parsed list into those groups and reports what cannot be applied. An op that is
 * unknown, not allowed in that list, unreadable or over a GPU budget is skipped: as a warning when its `optional`
 * flag is set, otherwise as an error (the image may then be wrong).
 *
 * Adding an opcode: see "How to add an opcode" in README.md.
 *
 * Follows the modisp Python opcode modules (dng_misc_opcodes, dng_gain_map, dng_lens_correction); not bit
 * exact (no SDK tiling, no 1/65536 gain tables).
 *
 * Self-contained factory (also run inside the decode workers).
 */
function ModispOpcodesLib() {
    'use strict';
    const REGISTRY = {};

    /** Register (or replace) an opcode. def: { name, lists, parse(d), point?, repair?, warp?, trim? } */
    function register(id, def) { REGISTRY[id] = Object.assign({ id, lists: [], params: '' }, def); return REGISTRY[id]; }
    const NAMES = new Proxy({}, { get: (_, k) => (REGISTRY[k] ? REGISTRY[k].name : undefined), has: (_, k) => !!REGISTRY[k] });

    /** Parse an opcode list (always big endian). */
    function parse(bytes) {
        if (!bytes || bytes.length < 4) return [];
        const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const n = dv.getUint32(0);
        const ops = [];
        let o = 4;
        for (let k = 0; k < n && o + 16 <= bytes.length; k++) {
            const id = dv.getUint32(o), flags = dv.getUint32(o + 8), size = dv.getUint32(o + 12);
            const d = new DataView(bytes.buffer, bytes.byteOffset + o + 16, Math.min(size, Math.max(0, bytes.length - o - 16)));
            o += 16 + size;
            let p = null;
            const def = REGISTRY[id];
            try { p = def && def.parse ? def.parse(d) : null; } catch (e) { p = null; }
            ops.push({ id, name: def ? def.name : ('Opcode' + id), optional: !!(flags & 1), params: p, index: k });
        }
        return ops;
    }

    function area(d, o) {
        return { top: d.getInt32(o), left: d.getInt32(o + 4), bottom: d.getInt32(o + 8), right: d.getInt32(o + 12),
                 plane: d.getUint32(o + 16), planes: d.getUint32(o + 20), rowPitch: Math.max(1, d.getUint32(o + 24)), colPitch: Math.max(1, d.getUint32(o + 28)) };
    }
    const okArea = (a, H, W) => a.rowPitch === 1 && a.colPitch === 1;

    // ------------------------------------------------------------------
    // Shared math (CPU)
    // ------------------------------------------------------------------

    /** Gain-map value at (row, col) of an image H x W (dng_gain_map_interpolator, pixel centres). */
    function gainAt(p, plane, row, col, H, W) {
        const mp = Math.min(plane, p.mapPlanes - 1);
        let rv = ((row + 0.5) / H - p.originV) / p.spacingV, rh = ((col + 0.5) / W - p.originH) / p.spacingH;
        rv = Math.min(Math.max(rv, 0), p.pointsV - 1); rh = Math.min(Math.max(rh, 0), p.pointsH - 1);
        const r0 = Math.floor(rv), c0 = Math.floor(rh);
        const r1 = Math.min(r0 + 1, p.pointsV - 1), c1 = Math.min(c0 + 1, p.pointsH - 1);
        const fr = rv - r0, fc = rh - c0;
        const G = (r, c) => p.gains[(r * p.pointsH + c) * p.mapPlanes + mp];
        const a = G(r0, c0) + (G(r0, c1) - G(r0, c0)) * fc;
        const b = G(r1, c0) + (G(r1, c1) - G(r1, c0)) * fc;
        return a + (b - a) * fr;
    }

    function vignetteSetup(p, H, W) {
        const ch = p.cx * W, cv = p.cy * H;
        const mh = Math.max(Math.abs(ch), Math.abs(ch - W)), mv = Math.max(Math.abs(cv), Math.abs(cv - H));
        return { ch, cv, inv: 1 / Math.sqrt(mh * mh + mv * mv) };
    }
    function vignetteGain(p, v, row, col) {
        const dh = (col + 0.5 - v.ch) * v.inv, dv = (row + 0.5 - v.cv) * v.inv;
        const r2 = dh * dh + dv * dv;
        const k = p.k;
        return 1 + r2 * (k[0] + r2 * (k[1] + r2 * (k[2] + r2 * (k[3] + r2 * k[4]))));
    }

    function polyEval(c, x) {
        const deg = c.length - 1;
        if (deg === 0) return c[0];
        const a = Math.abs(x);
        let h = c[deg];
        for (let j = deg - 1; j > 0; j--) h = c[j] + a * h;
        return c[0] + x * h;
    }

    // ------------------------------------------------------------------
    // GLSL (OpcodeList3). Each snippet is a function of (colour, stage-3 pixel coordinate, 4 packed vec4).
    // ------------------------------------------------------------------

    const GLSL_COMMON = `
bool l3Plane(int ch, vec4 C) { int p0 = int(C.x), p1 = min(3, int(C.x) + max(1, int(C.y))); return ch >= p0 && ch < p1; }
bool l3Inside(vec2 s, vec4 D) { return s.y >= D.x && s.y < D.z && s.x >= D.y && s.x < D.w; }   // D = top, left, bottom, right
float l3Atlas(float row, int i) { return texelFetch(u_gainAtlas, ivec2(i % u_atlasW, int(row) + i / u_atlasW), 0).r; }
`;

    // ------------------------------------------------------------------
    // The registry
    // ------------------------------------------------------------------

    const warpParse = id => d => {
        const n = d.getUint32(0); let o = 4; const sets = [];
        if (id === 2) {
            for (let i = 0; i < n; i++) {
                const kr = new Array(15).fill(0); for (let j = 0; j < 4; j++) { kr[j] = d.getFloat64(o); o += 8; }
                sets.push({ kr, kt: [0, 0], valid: [0, 1] });
            }
            return { sets, cx: d.getFloat64(o), cy: d.getFloat64(o + 8), reciprocal: 0, fisheye: true };
        }
        for (let i = 0; i < n; i++) {
            if (id === 1) {
                const v = []; for (let j = 0; j < 6; j++) { v.push(d.getFloat64(o)); o += 8; }
                const kr = new Array(15).fill(0); kr[0] = v[0]; kr[2] = v[1]; kr[4] = v[2]; kr[6] = v[3];
                sets.push({ kr, kt: [v[4], v[5]], valid: [0, 1] });
            } else {
                const kr = []; for (let j = 0; j < 15; j++) { kr.push(d.getFloat64(o)); o += 8; }
                const kt = [d.getFloat64(o), d.getFloat64(o + 8)]; o += 16;
                const valid = [d.getFloat64(o), d.getFloat64(o + 8)]; o += 16;
                sets.push({ kr, kt, valid });
            }
        }
        const cx = d.getFloat64(o), cy = d.getFloat64(o + 8);
        const reciprocal = id === 14 && o + 20 <= d.byteLength ? d.getUint32(o + 16) : 0;
        return { sets, cx, cy, reciprocal, fisheye: false };
    };
    register(1, { name: 'WarpRectilinear', lists: [3], warp: true, parse: warpParse(1), params: 'kr[4] radial, kt[2] tangential, center' });
    register(2, { name: 'WarpFisheye', lists: [3], warp: true, parse: warpParse(2), params: 'kr[4], center' });
    register(14, { name: 'WarpRectilinear2', lists: [3], warp: true, parse: warpParse(14), params: 'kr[15], kt[2], valid[2], center, reciprocal' });

    register(3, {
        name: 'FixVignetteRadial', lists: [1, 2, 3], params: 'k[5], center (cx, cy)',
        parse: d => { const k = []; for (let j = 0; j < 5; j++) k.push(d.getFloat64(8 * j)); return { k, cx: d.getFloat64(40), cy: d.getFloat64(48) }; },
        point: {
            cpu: (p, H, W) => { const v = vignetteSetup(p, H, W); return (x, row, c) => x * vignetteGain(p, v, row, c); },
            glsl: `vec3 l3_3(vec3 c, vec2 s, vec4 A, vec4 B, vec4 C, vec4 D) {
    vec2 d = (s + 0.5 - B.yz) * B.w;
    float r2 = dot(d, d);
    float g = 1.0 + r2 * (A.x + r2 * (A.y + r2 * (A.z + r2 * (A.w + r2 * B.x))));
    for (int ch = 0; ch < 3; ch++) if (l3Plane(ch, C)) c[ch] = min(c[ch] * g, 1.0);
    return c;
}`,
            pack: (p, ctx) => { const v = vignetteSetup(p, ctx.H, ctx.W); return [[p.k[0], p.k[1], p.k[2], p.k[3]], [p.k[4], v.ch, v.cv, v.inv], [0, 3, ctx.H, ctx.W], [0, 0, 0, 0]]; },
        },
    });

    register(4, { name: 'FixBadPixelsConstant', lists: [1], repair: true, params: 'constant, phase',
        parse: d => ({ constant: d.getUint32(0), phase: d.getUint32(4) }) });
    register(5, { name: 'FixBadPixelsList', lists: [1], repair: true, params: 'points[], rects[], phase',
        parse: d => {
            const phase = d.getUint32(0), np = d.getUint32(4), nr = d.getUint32(8);
            let o = 12; const points = [], rects = [];
            for (let i = 0; i < np; i++) { points.push([d.getInt32(o), d.getInt32(o + 4)]); o += 8; }
            for (let i = 0; i < nr; i++) { rects.push([d.getInt32(o), d.getInt32(o + 4), d.getInt32(o + 8), d.getInt32(o + 12)]); o += 16; }
            return { phase, points, rects };
        } });
    register(6, { name: 'TrimBounds', lists: [1, 2, 3], trim: true, params: 'top, left, bottom, right',
        parse: d => ({ top: d.getInt32(0), left: d.getInt32(4), bottom: d.getInt32(8), right: d.getInt32(12) }) });

    register(7, {
        name: 'MapTable', lists: [1, 2, 3], params: 'area, table[n] (uint16)',
        parse: d => { const a = area(d, 0), n = d.getUint32(32), t = new Uint16Array(n); for (let i = 0; i < n; i++) t[i] = d.getUint16(36 + 2 * i); return { area: a, table: t }; },
        point: {
            cpu: p => { const t = p.table; return x => t[Math.min(t.length - 1, Math.round(x * 65535))] / 65535; },
            glsl: `vec3 l3_7(vec3 c, vec2 s, vec4 A, vec4 B, vec4 C, vec4 D) {
    if (!l3Inside(s, D)) return c;
    for (int ch = 0; ch < 3; ch++) if (l3Plane(ch, C)) {
        int i = min(int(A.y) - 1, int(floor(clamp(c[ch], 0.0, 1.0) * 65535.0 + 0.5)));
        c[ch] = l3Atlas(A.x, i) / 65535.0;
    }
    return c;
}`,
            pack: (p, ctx) => {
                const a = p.area, row = ctx.alloc(Math.ceil(p.table.length / ctx.atlasW), (data, r0, W) => data.set(p.table, r0 * W));
                return [[row, p.table.length, 0, 0], [0, 0, 0, 0], [a.plane, a.planes, 0, 0], [a.top, a.left, a.bottom, a.right]];
            },
            gpuOk: p => (p.table.length > 0 ? null : 'empty table') || (okArea(p.area) ? null : 'row/column pitch > 1 (CPU lists only)'),
        },
    });

    register(8, {
        name: 'MapPolynomial', lists: [1, 2, 3], params: 'area, degree, coefficients[degree + 1]',
        parse: d => { const a = area(d, 0), deg = d.getUint32(32), c = []; for (let i = 0; i <= deg; i++) c.push(Math.fround(d.getFloat64(36 + 8 * i))); return { area: a, coeffs: c }; },
        point: {
            cpu: p => x => Math.min(1, Math.max(-1, polyEval(p.coeffs, x))),
            glsl: `vec3 l3_8(vec3 c, vec2 s, vec4 A, vec4 B, vec4 C, vec4 D) {
    if (!l3Inside(s, D)) return c;
    // coefficient j is (j < 4 ? A[j] : B[j - 4]); no local float array, which some phone drivers (Mali) refuse to compile
    int deg = int(C.z);
    for (int ch = 0; ch < 3; ch++) if (l3Plane(ch, C)) {
        float x = c[ch], a = abs(x), y = A.x;
        if (deg > 0) { float h = deg < 4 ? A[deg] : B[deg - 4]; for (int j = 7; j > 0; j--) if (j < deg) h = (j < 4 ? A[j] : B[j - 4]) + a * h; y = A.x + x * h; }
        c[ch] = clamp(y, 0.0, 1.0);
    }
    return c;
}`,
            pack: (p, ctx) => {
                const k = new Array(8).fill(0); p.coeffs.slice(0, 8).forEach((v, i) => { k[i] = v; });
                const a = p.area;
                return [k.slice(0, 4), k.slice(4), [a.plane, a.planes, p.coeffs.length - 1, 0], [a.top, a.left, a.bottom, a.right]];
            },
            gpuOk: p => (p.coeffs.length > 8 ? 'polynomial degree > 7 (CPU lists only)' : null) || (okArea(p.area) ? null : 'row/column pitch > 1 (CPU lists only)'),
        },
    });

    register(9, {
        name: 'GainMap', lists: [1, 2, 3], params: 'area, pointsV/H, spacingV/H, originV/H, mapPlanes, gains[]',
        parse: d => {
            const a = area(d, 0);
            const pv = d.getUint32(32), ph = d.getUint32(36);
            const sv = d.getFloat64(40), sh = d.getFloat64(48), ov = d.getFloat64(56), oh = d.getFloat64(64);
            const mp = Math.max(1, d.getUint32(72));
            const g = new Float32Array(pv * ph * mp);
            for (let i = 0; i < g.length; i++) g[i] = d.getFloat32(76 + 4 * i);
            return { area: a, pointsV: pv, pointsH: ph, spacingV: sv, spacingH: sh, originV: ov, originH: oh, mapPlanes: mp, gains: g };
        },
        point: {
            cpu: (p, H, W) => (x, row, c, pl) => Math.min(1, x * gainAt(p, pl, row, c, H, W)),
            glsl: `vec3 l3_9(vec3 c, vec2 s, vec4 A, vec4 B, vec4 C, vec4 D) {
    float rv = clamp(((s.y + 0.5) / C.z - B.x) / A.z, 0.0, A.x - 1.0);
    float rh = clamp(((s.x + 0.5) / C.w - B.y) / A.w, 0.0, A.y - 1.0);
    int r0 = int(floor(rv)), c0 = int(floor(rh));
    int r1 = min(r0 + 1, int(A.x) - 1), c1 = min(c0 + 1, int(A.y) - 1);
    float fr = rv - float(r0), fc = rh - float(c0);
    for (int ch = 0; ch < 3; ch++) {
        if (!l3Plane(ch, C)) continue;
        int row = int(B.z) + min(ch, int(B.w) - 1) * int(A.x);
        float a = mix(texelFetch(u_gainAtlas, ivec2(c0, row + r0), 0).r, texelFetch(u_gainAtlas, ivec2(c1, row + r0), 0).r, fc);
        float b = mix(texelFetch(u_gainAtlas, ivec2(c0, row + r1), 0).r, texelFetch(u_gainAtlas, ivec2(c1, row + r1), 0).r, fc);
        c[ch] = min(c[ch] * mix(a, b, fr), 1.0);
    }
    return c;
}`,
            pack: (p, ctx) => {
                const a = p.area || { plane: 0, planes: 3 };
                const row = ctx.alloc(p.pointsV * p.mapPlanes, (data, r0, W) => {
                    for (let pl = 0; pl < p.mapPlanes; pl++) for (let v = 0; v < p.pointsV; v++) for (let h = 0; h < p.pointsH; h++)
                        data[(r0 + pl * p.pointsV + v) * W + h] = p.gains[(v * p.pointsH + h) * p.mapPlanes + pl];
                });
                return [[p.pointsV, p.pointsH, p.spacingV, p.spacingH], [p.originV, p.originH, row, p.mapPlanes], [a.plane, a.planes || 3, ctx.H, ctx.W], [0, 0, 0, 0]];
            },
            gpuOk: p => (p.pointsH > 2048 ? 'gain map wider than 2048 points' : null),
        },
    });

    // Delta / Scale per row / column: 10 DeltaPerRow, 11 DeltaPerColumn, 12 ScalePerRow, 13 ScalePerColumn
    for (const [id, name, byRow, scale] of [[10, 'DeltaPerRow', true, false], [11, 'DeltaPerColumn', false, false], [12, 'ScalePerRow', true, true], [13, 'ScalePerColumn', false, true]]) {
        const cpuIdx = byRow ? (p, a, row) => ((row - a.top) / a.rowPitch) | 0 : (p, a, row, c) => ((c - a.left) / a.colPitch) | 0;
        register(id, {
            name, lists: [1, 2, 3], params: 'area, values[n] (float)',
            parse: d => { const a = area(d, 0), n = d.getUint32(32), v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = d.getFloat32(36 + 4 * i); return { area: a, values: v }; },
            point: {
                cpu: p => {
                    const a = p.area, v = p.values, last = v.length - 1;
                    return scale ? (x, row, c) => x * v[Math.min(last, cpuIdx(p, a, row, c))] : (x, row, c) => x + v[Math.min(last, cpuIdx(p, a, row, c))];
                },
                glsl: `vec3 l3_${id}(vec3 c, vec2 s, vec4 A, vec4 B, vec4 C, vec4 D) {
    if (!l3Inside(s, D) || A.y < 1.0) return c;
    int i = clamp(int(floor((${byRow ? 's.y - D.x' : 's.x - D.y'}) / A.z)), 0, int(A.y) - 1);
    float v = l3Atlas(A.x, i);
    for (int ch = 0; ch < 3; ch++) if (l3Plane(ch, C)) c[ch] = clamp(c[ch] ${scale ? '*' : '+'} v, 0.0, 1.0);
    return c;
}`,
                pack: (p, ctx) => {
                    const a = p.area, row = ctx.alloc(Math.ceil(p.values.length / ctx.atlasW), (data, r0, W) => data.set(p.values, r0 * W));
                    return [[row, p.values.length, byRow ? a.rowPitch : a.colPitch, 0], [0, 0, 0, 0], [a.plane, a.planes, 0, 0], [a.top, a.left, a.bottom, a.right]];
                },
                gpuOk: p => (p.values.length ? null : 'empty list'),
            },
        });
    }

    // ------------------------------------------------------------------
    // Planning
    // ------------------------------------------------------------------

    /**
     * Sort a parsed list: { point, repair, warp, trim, warnings }. `warnings`: { list, id, name, optional,
     * severity: 'warning' (optional op skipped) | 'error' (mandatory op not applied), message }.
     */
    function plan(list, ops) {
        const out = { point: [], repair: [], warp: [], trim: [], warnings: [] };
        for (const op of ops) {
            const def = REGISTRY[op.id];
            let why = null;
            if (!def) why = 'unknown opcode ' + op.id;
            else if (!def.lists.includes(list)) why = def.name + ' is not allowed in OpcodeList' + list;
            else if (!op.params) why = def.name + ': parameters could not be read';
            if (why) { out.warnings.push({ list, id: op.id, name: op.name, optional: op.optional, severity: op.optional ? 'warning' : 'error',
                message: (op.optional ? 'optional opcode skipped: ' : 'mandatory opcode NOT applied: ') + why }); continue; }
            if (def.point) out.point.push(op);
            else if (def.repair) out.repair.push(op);
            else if (def.warp) out.warp.push(op);
            else if (def.trim) out.trim.push(op);
        }
        return out;
    }

    // ------------------------------------------------------------------
    // CPU, per row (OpcodeList1 on raw values, OpcodeList2 on linearized values)
    // ------------------------------------------------------------------

    /**
     * Build a per-row applier for the pointwise ops of one image (already filtered by plan(), or any parsed list).
     * apply(row, buf, col0, n, spp, isFloat): buf holds n pixels x spp samples of ActiveArea row `row` starting at
     * column col0, values 0..65535 (or float).
     */
    function pointApplier(ops, H, W) {
        const list = ops.filter(o => o.params && REGISTRY[o.id] && REGISTRY[o.id].point);
        if (!list.length) return null;
        const evals = list.map(o => REGISTRY[o.id].point.cpu(o.params, H, W));
        return function apply(row, buf, col0, n, spp, isFloat) {
            for (let k = 0; k < list.length; k++) {
                const p = list[k].params, ev = evals[k];
                const a = p.area || { top: 0, left: 0, bottom: H, right: W, plane: 0, planes: spp, rowPitch: 1, colPitch: 1 };
                if (row < a.top || row >= a.bottom || (row - a.top) % a.rowPitch) continue;
                const cs = Math.max(a.left, col0), ce = Math.min(a.right, col0 + n);
                if (cs >= ce) continue;
                let c = cs + ((a.colPitch - ((cs - a.left) % a.colPitch)) % a.colPitch);
                const p0 = a.plane, p1 = Math.min(spp, a.plane + Math.max(1, a.planes));
                for (; c < ce; c += a.colPitch) {
                    for (let pl = p0; pl < p1; pl++) {
                        const i = (c - col0) * spp + pl;
                        const x = ev(isFloat ? buf[i] : buf[i] * (1 / 65535), row, c, pl);
                        buf[i] = isFloat ? x : Math.min(65535, Math.max(0, Math.round(x * 65535)));
                    }
                }
            }
        };
    }
    /** Alias for the OpcodeList2 applier. */
    const stage2Applier = pointApplier;

    // ------------------------------------------------------------------
    // Stage 1 bad pixels (repaired on the stage-2 CFA)
    // ------------------------------------------------------------------

    /** Positions (row * W + col, ActiveArea coordinates) listed by FixBadPixelsList ops, as an Int32Array. */
    function badListPositions(ops, A, aw, ah) {
        let n = 0;
        for (const op of ops) {
            if (op.id !== 5 || !op.params) continue;
            n += op.params.points.length;
            for (const [t, l, b, r] of op.params.rects) n += Math.max(0, Math.min(ah, b - A.t) - Math.max(0, t - A.t)) * Math.max(0, Math.min(aw, r - A.l) - Math.max(0, l - A.l));
        }
        const out = new Int32Array(n);
        let k = 0;
        for (const op of ops) {
            if (op.id !== 5 || !op.params) continue;
            for (const [r, c] of op.params.points) { const rr = r - A.t, cc = c - A.l; if (rr >= 0 && cc >= 0 && rr < ah && cc < aw) out[k++] = rr * aw + cc; }
            for (const [t, l, b, r] of op.params.rects)
                for (let rr = Math.max(0, t - A.t); rr < Math.min(ah, b - A.t); rr++)
                    for (let cc = Math.max(0, l - A.l); cc < Math.min(aw, r - A.l); cc++) out[k++] = rr * aw + cc;
        }
        return out.subarray(0, k);
    }

    /** Sorted, de-duplicated copy of Int32 positions. */
    function sortedUnique(a) {
        const s = Int32Array.from(a).sort();
        let k = 0;
        for (let i = 0; i < s.length; i++) if (i === 0 || s[i] !== s[i - 1]) s[k++] = s[i];
        return s.subarray(0, k);
    }

    /**
     * Repair `bad` positions (Int32Array of row*W + col) of a CFA plane by same-colour neighbours. Bad pixels are
     * never used as neighbours and good ones are not modified, so the order of repair does not matter.
     * `isBad` (optional) replaces the built-in sorted lookup.
     */
    function repairBadPixels(data, W, H, bad, color, isBad) {
        if (!isBad) {
            const sorted = sortedUnique(bad);
            isBad = i => {
                let lo = 0, hi = sorted.length - 1;
                while (lo <= hi) { const m = (lo + hi) >> 1, v = sorted[m]; if (v === i) return true; if (v < i) lo = m + 1; else hi = m - 1; }
                return false;
            };
        }
        const isFloat = data instanceof Float32Array;
        for (let i = 0; i < bad.length; i++) {
            const idx = bad[i], r = (idx / W) | 0, c = idx - r * W, col = color(r, c);
            let sum = 0, n = 0;
            const tryAt = (rr, cc) => {
                if (rr < 0 || cc < 0 || rr >= H || cc >= W || color(rr, cc) !== col || isBad(rr * W + cc)) return;
                sum += data[rr * W + cc]; n++;
            };
            tryAt(r - 2, c); tryAt(r + 2, c); tryAt(r, c - 2); tryAt(r, c + 2);
            if (col === 1) { tryAt(r - 1, c - 1); tryAt(r - 1, c + 1); tryAt(r + 1, c - 1); tryAt(r + 1, c + 1); }
            if (!n) { tryAt(r - 2, c - 2); tryAt(r - 2, c + 2); tryAt(r + 2, c - 2); tryAt(r + 2, c + 2); }
            if (n) data[idx] = isFloat ? sum / n : Math.round(sum / n);
        }
    }

    // ------------------------------------------------------------------
    // Stage 3 (GPU parameters)
    // ------------------------------------------------------------------

    const ATLAS_W = 2048;

    /**
     * Pack OpcodeList3 for the shader: the first warp, and up to `maxSlots` pointwise ops, each marked as before or
     * after the warp, with their array data in one float atlas. H, W: stage-3 size.
     * Returns { warp, points: [{ id, afterWarp, pack: [A, B, C, D] }], atlas, gainAtlas (= atlas), skipped, warnings }.
     */
    function stage3Params(ops, H, W, maxSlots = 4) {
        const pl = plan(3, ops);
        const out = { warp: null, points: [], atlas: null, gainAtlas: null, skipped: pl.warnings.map(w => w.name), warnings: pl.warnings.slice() };
        const items = [];
        let rows = 0;
        const ctx = { H, W, atlasW: ATLAS_W, alloc: (n, fill) => { const r0 = rows; rows += n; items.push({ r0, fill }); return r0; } };
        const skip = (op, why) => {
            out.skipped.push(op.name);
            out.warnings.push({ list: 3, id: op.id, name: op.name, optional: op.optional, severity: op.optional ? 'warning' : 'error',
                message: (op.optional ? 'optional opcode skipped: ' : 'mandatory opcode NOT applied: ') + why });
        };
        let warpSeen = false;
        for (const op of ops) {
            const def = REGISTRY[op.id];
            if (!def || !op.params || !def.lists.includes(3)) continue;       // already reported by plan()
            const p = op.params;
            if (def.warp) {
                if (out.warp) { skip(op, 'only one warp per image is supported'); continue; }
                const planes = p.sets;
                const radNop = !p.fisheye && planes.every(s => s.kr[0] === 1 && s.kr.slice(1).every(v => v === 0));
                const tanNop = planes.every(s => s.kt[0] === 0 && s.kt[1] === 0);
                if (radNop && tanNop) continue;
                // dng_filter_warp geometry (pixel aspect 1)
                const ch = p.cx * W, cv = p.cy * H;
                const mh = Math.max(Math.abs(ch), Math.abs(W - ch)), mv = Math.max(Math.abs(cv), Math.abs(H - cv));
                out.warp = { ch, cv, normRadius: Math.sqrt(mh * mh + mv * mv), planes, fisheye: p.fisheye,
                             reciprocal: !!p.reciprocal, radNop, tanNop };
                warpSeen = true;
            } else if (def.point) {
                if (out.points.length >= maxSlots) { skip(op, 'more than ' + maxSlots + ' pointwise ops in OpcodeList3'); continue; }
                const bad = def.point.gpuOk ? def.point.gpuOk(p) : null;
                if (bad) { skip(op, bad); continue; }
                out.points.push({ id: op.id, afterWarp: warpSeen, pack: def.point.pack(p, ctx) });
            }
        }
        if (rows) {
            const data = new Float32Array(ATLAS_W * rows);
            for (const it of items) it.fill(data, it.r0, ATLAS_W);
            out.atlas = out.gainAtlas = { width: ATLAS_W, rows, data };
        }
        return out;
    }

    /** GLSL for the OpcodeList3 pointwise ops: l3Op(id, colour, pixel, A, B, C, D). Needs u_gainAtlas and int u_atlasW. */
    function glslBlock() {
        const defs = Object.values(REGISTRY).filter(d => d.point && d.point.glsl);
        return GLSL_COMMON + defs.map(d => d.point.glsl).join('\n') +
            '\nvec3 l3Op(int id, vec3 c, vec2 s, vec4 A, vec4 B, vec4 C, vec4 D) {\n' +
            defs.map(d => `    if (id == ${d.id}) return l3_${d.id}(c, s, A, B, C, D);`).join('\n') + '\n    return c;\n}\n';
    }

    /** What each list does with each opcode (for documentation and the UI): [{ id, name, lists, kind, params }]. */
    function describe() {
        return Object.values(REGISTRY).sort((a, b) => a.id - b.id).map(d => ({
            id: d.id, name: d.name, lists: d.lists.slice(), params: d.params,
            kind: d.point ? 'pointwise (CPU lists 1-2, GPU list 3)' : d.repair ? 'bad pixel repair (list 1)' : d.warp ? 'lens warp (GPU)' : d.trim ? 'trim' : '',
        }));
    }

    return { parse, plan, pointApplier, stage2Applier, repairBadPixels, badListPositions, sortedUnique, stage3Params, glslBlock, describe,
             register, REGISTRY, NAMES, ATLAS_W };
}
const Opcodes = ModispOpcodesLib();
