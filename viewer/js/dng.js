/*
 * MOD-ISP: DNG metadata extraction and streaming stage-2 raw decode.
 *
 * DNG.open(arrayBuffer)            -> { tiff, meta }  (tags only, no pixels)
 * DNG.readStage2(dng, options)     -> stage-2 image for the renderer
 *
 * Stage 2 is the SDK's linearized image: (raw - black) scaled to 0..65535
 * (dng_linearize_plane, uint16, ported from modisp linearization.py). Tiles
 * are decoded and linearized one at a time; at full resolution they are
 * written into a uint16 CFA / RGB plane, and with a downsample factor d >= 2
 * each colour is averaged over d x d blocks of the default-crop area straight
 * into a small RGB buffer, so the full raw is never held in memory.
 */
function ModispDNGLib(D, Opcodes) {
    'use strict';

    // ------------------------------------------------------------------
    // Tag access
    // ------------------------------------------------------------------

    function tagNums(tiff, ifd, code) {
        const t = ifd && ifd.tags.get(code);
        return t ? tiff.values(t) : null;
    }
    function tagBytes(tiff, ifd, code) {
        const t = ifd && ifd.tags.get(code);
        if (!t) return null;
        const size = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8][t.type] || 1;
        return new Uint8Array(tiff.buffer, t.voff, t.count * size);
    }
    function copyBytes(tiff, ifd, code) { const b = tagBytes(tiff, ifd, code); return b ? b.slice() : null; }
    function tagStr(tiff, ifd, code) {
        const b = tagBytes(tiff, ifd, code);
        if (!b) return null;
        let s = '';
        for (let i = 0; i < b.length && b[i]; i++) s += String.fromCharCode(b[i]);
        return s.trim();
    }

    /** The full-resolution raw IFD: NewSubfileType 0 with a CFA / LinearRaw photometric, largest first. */
    function findRawIfd(tiff) {
        let best = null, bestPx = -1;
        for (const ifd of tiff.ifds) {
            if (ifd.kind === 'exif') continue;
            const nst = tagNums(tiff, ifd, 254);
            const ph = tagNums(tiff, ifd, 262);
            if ((nst && nst[0] !== 0) || !ph || (ph[0] !== 32803 && ph[0] !== 34892)) continue;
            const w = tagNums(tiff, ifd, 256)[0], h = tagNums(tiff, ifd, 257)[0];
            if (w * h > bestPx) { best = ifd; bestPx = w * h; }
        }
        if (!best) throw new Error('No raw image IFD found (not a DNG?)');
        return best;
    }

    // ------------------------------------------------------------------
    // Profile tables
    // ------------------------------------------------------------------

    /** ProfileHueSatMap / ProfileLookTable as the SDK loads it: Float32 (v, h, s, 3), sat-0 value scale 1. */
    function hueSatTable(dims, data) {
        if (!dims || !data) return null;
        const [hues, sats, vals] = dims.map(v => v | 0);
        const full = hues * sats * vals * 3;
        const t = new Float32Array(full);
        if (data.length === full) t.set(data);
        else if (sats > 1 && data.length === hues * (sats - 1) * vals * 3) {
            let k = 0;
            for (let v = 0; v < vals; v++) for (let h = 0; h < hues; h++) for (let s = 1; s < sats; s++)
                for (let c = 0; c < 3; c++) t[((v * hues + h) * sats + s) * 3 + c] = data[k++];
            for (let v = 0; v < vals; v++) for (let h = 0; h < hues; h++)
                for (let c = 0; c < 3; c++) t[((v * hues + h) * sats) * 3 + c] = t[((v * hues + h) * sats + 1) * 3 + c];
        } else return null;
        for (let v = 0; v < vals; v++) for (let h = 0; h < hues; h++) t[((v * hues + h) * sats) * 3 + 2] = 1.0;
        return { hues, sats, vals, data: t };
    }

    function parsePGTM(bytes, le, version2) {
        if (!bytes || !bytes.length) return null;
        const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        try {
            let o = 0;
            const pv = dv.getUint32(o, le), ph = dv.getUint32(o + 4, le); o += 8;
            const sv = dv.getFloat64(o, le), sh = dv.getFloat64(o + 8, le); o += 16;
            const ov = dv.getFloat64(o, le), oh = dv.getFloat64(o + 8, le); o += 16;
            const pn = dv.getUint32(o, le); o += 4;
            const w = []; for (let i = 0; i < 5; i++) w.push(dv.getFloat32(o + 4 * i, le)); o += 20;
            let dtype = 3, gamma = 1, gmin = 0, gmax = 1;
            if (version2) {
                dtype = dv.getUint32(o, le); gamma = dv.getFloat32(o + 4, le);
                gmin = dv.getFloat32(o + 8, le); gmax = dv.getFloat32(o + 12, le); o += 16;
            }
            const n = pv * ph * pn, g = new Float32Array(n);
            for (let i = 0; i < n; i++) {
                if (dtype === 0) g[i] = gmin + bytes[o + i] / 255 * (gmax - gmin);
                else if (dtype === 1) g[i] = gmin + dv.getUint16(o + 2 * i, le) / 65535 * (gmax - gmin);
                else if (dtype === 2) g[i] = D.halfToFloat(dv.getUint16(o + 2 * i, le));
                else g[i] = dv.getFloat32(o + 4 * i, le);
            }
            return { pointsV: pv, pointsH: ph, pointsN: pn, spacingV: sv, spacingH: sh, originV: ov, originH: oh,
                     weights: w, gamma: gamma || 1, table: g };
        } catch (e) { return null; }
    }

    // ------------------------------------------------------------------
    // Open
    // ------------------------------------------------------------------

    function open(buffer) {
        const tiff = D.parseTiff(buffer);
        const ifd0 = tiff.chain[0];
        const raw = findRawIfd(tiff);
        const N = (c, ifd = ifd0) => tagNums(tiff, ifd, c);
        const R = c => N(c, raw) || N(c, ifd0);          // raw-image tags (may sit in IFD 0)
        const one = (arr, d) => (arr && arr.length ? arr[0] : d);

        const W = N(256, raw)[0], H = N(257, raw)[0];
        const spp = one(N(277, raw), 1);
        const bps = one(N(258, raw), 16);
        const aa = R(50829);
        const active = aa && aa.length === 4 ? { t: aa[0], l: aa[1], b: aa[2], r: aa[3] } : { t: 0, l: 0, b: H, r: W };
        const photometric = N(262, raw)[0];
        const repDim = R(33421) || [2, 2];
        const meta = {
            make: tagStr(tiff, ifd0, 271) || '', model: tagStr(tiff, ifd0, 272) || '',
            uniqueModel: tagStr(tiff, ifd0, 50708) || '',
            dngVersion: (N(50706) || []).join('.'),
            orientation: one(N(274), 1),
            width: W, height: H, spp, bps,
            sampleFormat: one(N(339, raw), 1),
            compression: one(N(259, raw), 1),
            predictor: one(N(317, raw), 1),
            photometric,
            isCFA: photometric === 32803,
            active,
            cfaRepeat: [repDim[0], repDim[1]],
            cfaPattern: R(33422),
            cfaPlaneColor: R(50710) || [0, 1, 2],
            cfaLayout: one(R(50711), 1),
            linearizationTable: R(50712),
            blackRepeat: R(50713) || [1, 1],
            blackLevel: R(50714) || [0],
            blackDeltaH: R(50715),
            blackDeltaV: R(50716),
            whiteLevel: R(50717),
            defaultScale: R(50718) || [1, 1],
            cropOrigin: R(50719),
            cropSize: R(50720),
            opcodeLists: { 51008: copyBytes(tiff, raw, 51008), 51009: copyBytes(tiff, raw, 51009), 51022: copyBytes(tiff, raw, 51022) },
            // profile (IFD 0 = default camera profile)
            colorMatrix1: N(50721), colorMatrix2: N(50722), colorMatrix3: N(52531),
            cameraCalibration1: N(50723), cameraCalibration2: N(50724), cameraCalibration3: N(52530),
            reductionMatrix1: N(50725), reductionMatrix2: N(50726),
            forwardMatrix1: N(50964), forwardMatrix2: N(50965), forwardMatrix3: N(52532),
            analogBalance: N(50727),
            asShotNeutral: N(50728), asShotWhiteXY: N(50729),
            calibrationIlluminant1: one(N(50778), null), calibrationIlluminant2: one(N(50779), null),
            calibrationIlluminant3: one(N(52529), null),
            cameraCalibrationSignature: tagStr(tiff, ifd0, 50931) || '',
            profileCalibrationSignature: tagStr(tiff, ifd0, 50932) || '',
            profileName: tagStr(tiff, ifd0, 50936) || '',
            baselineExposure: one(N(50730), 0),
            baselineExposureOffset: one(N(51109), 0),
            shadowScale: one(N(50739), 1),
            colorimetricReference: one(N(50879), 0),
            defaultBlackRender: one(N(51110), 0),
            hueSatMap1: hueSatTable(N(50937), N(50938)),
            hueSatMap2: hueSatTable(N(50937), N(50939)),
            hueSatEncoding: one(N(51107), 0),
            lookTable: hueSatTable(N(50981), N(50982)),
            lookTableEncoding: one(N(51108), 0),
            toneCurve: N(50940),
            rgbTables: typeof RGBTables === 'undefined' ? null
                : (RGBTables.parse(tagBytes(tiff, ifd0, 52543), tiff.le) || RGBTables.parse(tagBytes(tiff, ifd0, 52539), tiff.le, true)),
            pgtm: parsePGTM(tagBytes(tiff, ifd0, 52544), tiff.le, true) || parsePGTM(tagBytes(tiff, raw, 52525) || tagBytes(tiff, ifd0, 52525), tiff.le, false),
        };
        // TrimBounds (any list): crop the effective image before decoding, so later stages see the trimmed frame
        meta.trims = [];
        if (Opcodes) for (const [code, rel] of [[51008, false], [51009, true], [51022, true]]) {
            for (const op of Opcodes.parse(meta.opcodeLists[code])) {
                if (op.id !== 6 || !op.params) continue;
                const A = meta.active, p = op.params;
                const ox = rel ? A.l : 0, oy = rel ? A.t : 0;
                const t = Math.max(A.t, p.top + oy), l = Math.max(A.l, p.left + ox), b = Math.min(A.b, p.bottom + oy), r = Math.min(A.r, p.right + ox);
                if (b > t && r > l) { meta.active = { t, l, b, r }; meta.trims.push(op.params); }
            }
        }
        return { tiff, raw, ifd0, meta };
    }

    // ------------------------------------------------------------------
    // Linearization (dng_linearize_plane, uint16 destination)
    // ------------------------------------------------------------------

    function sdkRound(x) { return x > 0 ? Math.trunc(x + 0.5) : Math.trunc(x - 0.5); }

    /** Per-plane linearizer: lin(v, row, col) -> 0..65535, rows/cols relative to the ActiveArea. */
    function makeLinearizer(meta, plane, activeW, activeH) {
        const spp = meta.spp;
        const rr = Math.max(1, meta.blackRepeat[0] | 0), rc = Math.max(1, meta.blackRepeat[1] | 0);
        const bl = meta.blackLevel;
        const pat = new Float64Array(rr * rc);
        for (let i = 0; i < rr * rc; i++) {
            const k = i * spp + plane;
            pat[i] = bl.length >= rr * rc * spp ? bl[k] : bl[Math.min(bl.length - 1, plane < bl.length ? plane : 0)];
        }
        const wl = meta.whiteLevel;
        const white = wl ? (wl[Math.min(plane, wl.length - 1)]) : (meta.bps >= 16 ? 65535 : (2 ** meta.bps) - 1);
        const dv = meta.blackDeltaV, dh = meta.blackDeltaH;
        const maxDv = new Float64Array(rr), maxDh = new Float64Array(rc);
        if (dv) for (let j = 0; j < rr; j++) { let m = -Infinity; for (let i = j; i < dv.length; i += rr) m = Math.max(m, dv[i]); maxDv[j] = m === -Infinity ? 0 : m; }
        if (dh) for (let k = 0; k < rc; k++) { let m = -Infinity; for (let i = k; i < dh.length; i += rc) m = Math.max(m, dh[i]); maxDh[k] = m === -Infinity ? 0 : m; }
        let maxBlack = 0;
        for (let j = 0; j < rr; j++) for (let k = 0; k < rc; k++) maxBlack = Math.max(maxBlack, pat[j * rc + k] + maxDv[j] + maxDh[k]);
        const scale = 1.0 / (white - maxBlack);
        const lt = meta.linearizationTable;
        const lutIn = i => (lt && lt.length ? lt[Math.min(i, lt.length - 1)] : i);

        const twoD = !!dh || rc > 1;
        const oneD = !!dv || (!twoD && rr > 1);
        if (meta.sampleFormat === 3) {
            // float raw: SDK keeps stage 2 in float; same black/scale, no LUT
            const b = pat[0];
            return { float: true, f: v => (v - b) * scale };
        }
        if (!oneD && !twoD) {
            const lut = new Uint16Array(65536);
            const b = pat[0];
            for (let i = 0; i < 65536; i++) {
                const y = Math.min(1, Math.max(0, (lutIn(i) - b) * scale));
                lut[i] = Math.min(65535, Math.max(0, sdkRound(y * 65535)));
            }
            return { lut };
        }
        const K = 65535 * 256;
        const lutK = new Float64Array(65536);
        for (let i = 0; i < 65536; i++) lutK[i] = sdkRound(lutIn(i) * scale * K);
        let b2 = null, b2w = 0, b1 = null;
        if (twoD) {
            b2w = dh ? activeW : rc;
            b2 = new Float64Array(rr * b2w);
            for (let j = 0; j < rr; j++) for (let c = 0; c < b2w; c++)
                b2[j * b2w + c] = sdkRound((pat[j * rc + (c % rc)] + (dh && c < dh.length ? dh[c] : 0)) * scale * K);
        }
        if (oneD) {
            const rows = dv ? activeH : rr;
            b1 = new Float64Array(rows);
            let any = false;
            for (let r = 0; r < rows; r++) {
                const v = (twoD ? 0 : pat[(r % rr) * rc]) + (dv && r < dv.length ? dv[r] : 0);
                b1[r] = sdkRound(v * scale * K); any = any || b1[r] !== 0;
            }
            if (!any) b1 = null;
        }
        return { lutK, b1, b2, b2w, rr, b1n: b1 ? b1.length : 0 };
    }

    // ------------------------------------------------------------------
    // Tile iteration
    // ------------------------------------------------------------------

    function segments(dng) {
        const { tiff, raw, meta } = dng;
        const tiled = raw.tags.has(322);
        const n = (c) => tagNums(tiff, raw, c);
        if (tiled) {
            const tw = n(322)[0], th = n(323)[0];
            const offs = n(324), cnts = n(325);
            const across = Math.ceil(meta.width / tw);
            return offs.map((o, k) => ({ off: o, cnt: cnts[k], x: (k % across) * tw, y: ((k / across) | 0) * th, w: tw, h: th }));
        }
        const rps = Math.min((n(278) || [meta.height])[0], meta.height);
        const offs = n(273), cnts = n(279);
        return offs.map((o, k) => ({ off: o, cnt: cnts[k], x: 0, y: k * rps, w: meta.width, h: Math.min(rps, meta.height - k * rps) }));
    }

    /** zlib stream -> bytes. With a known output size the table-driven inflate (decode.js) is used, otherwise (or on any problem) the browser's. */
    async function inflate(bytes, size) {
        if (size) {
            try {
                let b = bytes;
                if (b instanceof Blob) b = new Uint8Array(await b.arrayBuffer());
                const out = new Uint8Array(size);
                if (D.inflateZlib(b, out) === size) return out;
            } catch (e) { /* fall through to the browser's inflate */ }
        }
        return inflateStream(bytes);
    }
    async function inflateStream(bytes) {
        const ds = new DecompressionStream('deflate');
        const out = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
        return new Uint8Array(out);
    }

    async function decodeLossyJPEG(bytes, jpegTables) {
        let data = bytes;
        if (jpegTables && jpegTables.length > 4) {
            // merge tables (strip their EOI) with the stream (strip its SOI)
            const t = jpegTables.subarray(0, jpegTables.length - 2);
            data = new Uint8Array(t.length + bytes.length - 2);
            data.set(t); data.set(bytes.subarray(2), t.length);
        }
        const bmp = await createImageBitmap(new Blob([data], { type: 'image/jpeg' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'none' });
        const cv = new OffscreenCanvas(bmp.width, bmp.height);
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(bmp, 0, 0);
        const px = ctx.getImageData(0, 0, bmp.width, bmp.height).data;
        const out = new Uint16Array(bmp.width * bmp.height * 3);
        for (let i = 0, j = 0; i < out.length; i += 3, j += 4) { out[i] = px[j]; out[i + 1] = px[j + 1]; out[i + 2] = px[j + 2]; }
        return { data: out, width: bmp.width, height: bmp.height };
    }

    /**
     * Decode a PNG (as jxl-oxide renders it): { data (Uint16Array, colour channels only), width, height, channels }.
     * Scanlines are unfiltered in place on the inflated buffer with typed-array loops.
     */
    async function decodePNG(png) {
        const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
        let p = 8, W = 0, H = 0, depth = 8, ctype = 0;
        const idat = [];
        while (p + 8 <= png.length) {
            const len = dv.getUint32(p), type = String.fromCharCode(png[p + 4], png[p + 5], png[p + 6], png[p + 7]);
            if (type === 'IHDR') { W = dv.getUint32(p + 8); H = dv.getUint32(p + 12); depth = png[p + 16]; ctype = png[p + 17]; }
            else if (type === 'IDAT') idat.push(png.subarray(p + 8, p + 8 + len));
            else if (type === 'IEND') break;
            p += 12 + len;
        }
        let zl = idat.length === 1 ? idat[0] : null;
        if (!zl) { zl = new Uint8Array(idat.reduce((t, c) => t + c.length, 0)); let q = 0; for (const c of idat) { zl.set(c, q); q += c.length; } }
        const raw = await inflate(zl, H * (W * ({ 0: 1, 2: 3, 4: 2, 6: 4 }[ctype] || 1) * depth / 8 + 1));
        const comps = { 0: 1, 2: 3, 4: 2, 6: 4 }[ctype] || 1, keep = ctype === 4 ? 1 : Math.min(3, comps);
        const bpp = comps * depth / 8, stride = W * bpp, rs = stride + 1;
        const zero = new Uint8Array(stride);
        for (let y = 0; y < H; y++) {
            const f = raw[y * rs], b = y * rs + 1;                 // row bytes: raw[b .. b + stride)
            const P = y ? raw : zero, pb = y ? b - rs : 0;           // previous row (all zero above the first)
            if (f === 1) { for (let x = bpp; x < stride; x++) raw[b + x] += raw[b + x - bpp]; }
            else if (f === 2) { if (y) for (let x = 0; x < stride; x++) raw[b + x] += raw[pb + x]; }
            else if (f === 3) {
                for (let x = 0; x < bpp; x++) raw[b + x] += P[pb + x] >> 1;
                for (let x = bpp; x < stride; x++) raw[b + x] += (raw[b + x - bpp] + P[pb + x]) >> 1;
            } else if (f === 4) {
                for (let x = 0; x < bpp; x++) raw[b + x] += P[pb + x];                       // a = c = 0: Paeth picks b
                for (let x = bpp; x < stride; x++) {
                    const a = raw[b + x - bpp], bb = P[pb + x], c = P[pb + x - bpp];
                    const pa = bb > c ? bb - c : c - bb, pbb = a > c ? a - c : c - a, t = a + bb - 2 * c, pc = t < 0 ? -t : t;
                    raw[b + x] += pa <= pbb && pa <= pc ? a : pbb <= pc ? bb : c;
                }
            }
        }
        const out = new Uint16Array(W * H * keep);
        for (let y = 0; y < H; y++) {
            const b = y * rs + 1, o = y * W * keep;
            if (depth === 16) {
                if (keep === comps) for (let i = 0, n = W * keep; i < n; i++) out[o + i] = (raw[b + 2 * i] << 8) | raw[b + 2 * i + 1];
                else for (let x = 0; x < W; x++) for (let k = 0; k < keep; k++) out[o + x * keep + k] = (raw[b + (x * comps + k) * 2] << 8) | raw[b + (x * comps + k) * 2 + 1];
            } else if (keep === comps) for (let i = 0, n = W * keep; i < n; i++) out[o + i] = raw[b + i];
            else for (let x = 0; x < W; x++) for (let k = 0; k < keep; k++) out[o + x * keep + k] = raw[b + x * comps + k];
        }
        return { data: out, width: W, height: H, channels: keep };
    }

    /**
     * JPEG XL tile (DNG 1.7 compression 52546) through the bundled jxl-oxide decoder (js/jxl). The wasm package
     * only gives PNG output, so the pixels go through its PNG encoder. `region` ({ top, height }, full tile width)
     * renders just those rows, so several workers can share one tile.
     */
    async function decodeJXL(bytes, region, tileW) {
        const J = self.JxlOxide;
        if (!J) throw new Error('JPEG XL decoder not loaded');
        await J.ready;
        const img = new J.JxlImage();
        try {
            img.feedBytes(bytes);
            if (!img.tryInit()) throw new Error('incomplete JPEG XL stream');
            if (region) img.renderingRegion = { left: 0, top: region.top, width: tileW, height: region.height };
            const png = img.render().encodeToPng();     // encodeToPng consumes the render result
            return await decodePNG(png);
        } finally { img.free(); }
    }

    /** Decode one segment's bytes to raster samples: Uint16Array (Float32Array for float raws), w*h*spp. */
    async function decodeSegment(ctx, seg, bytes) {
        const { meta } = ctx;
        const spp = meta.spp, n = seg.w * seg.h * spp;
        const comp = meta.compression, pred = meta.predictor;
        if (comp === 7) {
            const j = D.decodeLJPEG(bytes);
            if (j.data.length >= n) return j.data;
            const o = new Uint16Array(n); o.set(j.data); return o;
        }
        if (comp === 34892) {
            const j = await decodeLossyJPEG(bytes, ctx.jpegTables);
            if (j.width === seg.w && j.height === seg.h) return j.data;
            const o = new Uint16Array(n);
            for (let y = 0; y < Math.min(seg.h, j.height); y++)
                o.set(j.data.subarray(y * j.width * 3, y * j.width * 3 + Math.min(seg.w, j.width) * 3), y * seg.w * 3);
            return o;
        }
        if (comp === 52546) {
            const j = await decodeJXL(bytes, seg.jxlRegion, seg.w);
            if (j.width === seg.w && j.height === seg.h && j.channels === spp) return j.data;
            const o = new Uint16Array(n), ch = Math.min(spp, j.channels);
            for (let y = 0; y < Math.min(seg.h, j.height); y++) for (let x = 0; x < Math.min(seg.w, j.width); x++)
                for (let k = 0; k < spp; k++) o[(y * seg.w + x) * spp + k] = j.data[(y * j.width + x) * j.channels + Math.min(k, ch - 1)];
            return o;
        }
        let src = bytes;
        if (comp === 8 || comp === 32946) src = await inflate(bytes, seg.h * Math.ceil(seg.w * spp * meta.bps / 8));
        else if (comp !== 1) throw new Error('Unsupported raw compression ' + comp);
        if (meta.sampleFormat === 3) {
            const out = new Float32Array(n);
            if (pred === 3 || pred === 34894 || pred === 34895)
                return D.floatPredictor(src, seg.h, seg.w, spp, meta.bps, pred === 34895 ? 4 : pred === 34894 ? 2 : 1, out);
            return D.unpackFloats(src, 0, n, meta.bps, ctx.le, out);
        }
        const out = meta.bps <= 16 ? new Uint16Array(n) : new Uint32Array(n);
        D.unpackInts(src, 0, seg.h, seg.w * spp, meta.bps, ctx.le, out);
        if (pred === 2 || pred === 34892 || pred === 34893)
            D.intPredictor(out, seg.h, seg.w * spp, spp, pred === 34893 ? 4 : pred === 34892 ? 2 : 1, meta.bps);
        return out;
    }

    // ------------------------------------------------------------------
    // Geometry
    // ------------------------------------------------------------------

    /** Default crop in ActiveArea coordinates, as DefaultCrop rounds and clamps it. */
    function cropRect(meta) {
        const aw = meta.active.r - meta.active.l, ah = meta.active.b - meta.active.t;
        const o = meta.cropOrigin, s = meta.cropSize;
        if (!o || !s || s[0] <= 0 || s[1] <= 0) return { x: 0, y: 0, w: aw, h: ah };
        const ox = Math.max(0, Math.min(sdkRound(o[0]), aw - 1)), oy = Math.max(0, Math.min(sdkRound(o[1]), ah - 1));
        return { x: ox, y: oy, w: Math.min(sdkRound(s[0]), aw - ox), h: Math.min(sdkRound(s[1]), ah - oy) };
    }

    /** CFA plane at ActiveArea (row, col): the CFAPlaneColor entry matching the pattern's colour code (0 R, 1 G, 2 B for RGB). */
    function cfaColorFn(meta) {
        const [pr, pc] = meta.cfaRepeat;
        const pat = meta.cfaPattern || [0, 1, 1, 2];
        const planeColor = meta.cfaPlaneColor;
        return (r, c) => {
            const code = pat[(r % pr) * pc + (c % pc)];
            const plane = planeColor.indexOf(code);
            return plane >= 0 ? plane : code;
        };
    }
    function cfaPlanes(meta) { return meta.isCFA ? Math.max(3, Math.min(4, meta.cfaPlaneColor.length)) : 3; }

    /** Smallest d >= 2 for which every d x d block holds all three colours. */
    function minBinFactor(meta) {
        if (!meta.isCFA) return 2;
        const color = cfaColorFn(meta);
        const [pr, pc] = meta.cfaRepeat;
        for (let d = 2; d <= 12; d++) {
            let ok = true;
            const np = cfaPlanes(meta);
            for (let y0 = 0; y0 < pr && ok; y0++) for (let x0 = 0; x0 < pc && ok; x0++) {
                const seen = new Array(np).fill(0);
                for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) seen[color(y0 + y, x0 + x)] = 1;
                ok = seen.every(Boolean);
            }
            if (ok) return d;
        }
        return 12;
    }

    // ------------------------------------------------------------------
    // Stage 2, one segment at a time
    // ------------------------------------------------------------------

    /** Everything a segment needs, built once per image (also inside each worker). */
    function makeContext(meta, opts) {
        const d = opts.d;
        const A = meta.active, aw = A.r - A.l, ah = A.b - A.t;
        const crop = cropRect(meta);
        const lins = [];
        for (let p = 0; p < meta.spp; p++) lins.push(makeLinearizer(meta, p, aw, ah));
        const p1 = Opcodes.plan(1, Opcodes.parse(meta.opcodeLists[51008]));
        const p2 = Opcodes.plan(2, Opcodes.parse(meta.opcodeLists[51009]));
        const kind = d === 1 ? (meta.isCFA ? 'cfa' : 'rgb') : 'rgb';
        const isFloat = meta.sampleFormat === 3;
        return {
            meta, d, A, aw, ah, crop, lins, kind, le: opts.le, jpegTables: opts.jpegTables,
            isFloat,
            color: meta.isCFA ? cfaColorFn(meta) : null,
            merge: meta.isCFA && meta.spp > 1,       // multi-sample CFA (dual pixel / SuperCCD): the SDK keeps plane 0
            apply1: p1.point.length ? Opcodes.pointApplier(p1.point, ah, aw) : null,    // OpcodeList1 pointwise ops, on raw values
            apply2: p2.point.length ? Opcodes.pointApplier(p2.point, ah, aw) : null,    // OpcodeList2, on linearized values
            badConst: d === 1 && kind === 'cfa' ? p1.repair.filter(o => o.id === 4).map(o => o.params.constant) : [],
            keepStages: !!opts.keepStages && d === 1 && kind === 'cfa' && !isFloat && meta.bps <= 16,
            // binned image: keep a smaller mosaic for the pre-demosaic views (same CFA pattern, one d x d block per sample)
            keepBinned: !!opts.keepStages && d > 1 && !!meta.isCFA && !isFloat && meta.bps <= 16,
            outW: d === 1 ? aw : Math.floor(crop.w / d), outH: d === 1 ? ah : Math.floor(crop.h / d),
            nc: d === 1 ? 3 : cfaPlanes(meta),         // channels of a binned image (4 for CMYG / RGBE CFAs)
        };
    }

    /** Warnings about the opcode lists of a file (unsupported / skipped opcodes), for the status and info panels. */
    function opcodeWarnings(meta, d = 1) {
        const out = [];
        for (const [code, list] of [[51008, 1], [51009, 2]]) {
            const pl = Opcodes.plan(list, Opcodes.parse(meta.opcodeLists[code]));
            out.push(...pl.warnings);
            if (list === 1 && pl.repair.length && (d > 1 || !meta.isCFA))
                for (const op of pl.repair) out.push({ list, id: op.id, name: op.name, optional: op.optional, severity: 'note',
                    message: op.name + ' not applied (' + (d > 1 ? 'binned image' : 'not a CFA image') + ')' });
        }
        return out;
    }

    function linearize(ctx, lin, v, row, col) {
        if (lin.float) return lin.f(v);
        if (lin.lut) return lin.lut[v > 65535 ? 65535 : v];
        let x = lin.lutK[v > 65535 ? 65535 : v];
        if (lin.b1) x -= lin.b1[row < lin.b1n ? row : lin.b1n - 1];
        if (lin.b2) x -= lin.b2[(row % lin.rr) * lin.b2w + (lin.b2w === ctx.meta.blackRepeat[1] ? col % lin.b2w : col)];
        x = Math.floor((x + 128) / 256);
        return x < 0 ? 0 : (x > 65535 ? 65535 : x);
    }

    /**
     * Decode + linearize + OpcodeList2 one segment. Returns a partial result the
     * caller merges: d = 1 -> { r0, c0, rows, cols, data } (ActiveArea rows/cols,
     * channels per pixel 1 or 3); d > 1 -> { by0, bx0, brows, bcols, sums }
     * (per-colour sums over output blocks). `bad`: OpcodeList1 constant-bad pixels.
     * With ctx.keepStages (full-resolution CFA) also `raw` (sensor values) and `lin` (linearized, before
     * OpcodeList2), one Uint16 per pixel, for the pre-demosaic stage views.
     */
    async function processSegment(ctx, seg, bytes) {
        const { A, d, meta, crop, lins, isFloat, color } = ctx, spp = meta.spp;
        const y0 = Math.max(seg.y, A.t), y1 = Math.min(seg.y + seg.h, A.b);
        const x0 = Math.max(seg.x, A.l), x1 = Math.min(seg.x + seg.w, A.r);
        if (y0 >= y1 || x0 >= x1) return null;
        const s = await decodeSegment(ctx, seg, bytes);
        const rowSamples = seg.w * spp;
        const n = x1 - x0, c0 = x0 - A.l, r0 = y0 - A.t;
        const rowBuf = isFloat ? new Float32Array(n * spp) : new Uint16Array(n * spp);
        const rawBuf = ctx.apply1 ? new s.constructor(n * spp) : null;      // OpcodeList1 works on a copy of the raw row
        const bad = [];
        const keep = ctx.keepStages && s instanceof Uint16Array;
        const fastLut = !isFloat && !ctx.badConst.length && !rawBuf && lins.every(l => l.lut) && s instanceof Uint16Array;
        let res;
        if (d === 1) {
            const ch = ctx.kind === 'cfa' ? 1 : 3;
            res = { r0, c0, rows: y1 - y0, cols: n, ch, data: isFloat ? new Float32Array((y1 - y0) * n * ch) : new Uint16Array((y1 - y0) * n * ch) };
            if (keep) { res.raw = new Uint16Array((y1 - y0) * n); res.lin = new Uint16Array((y1 - y0) * n); }
            if (keep && rawBuf) res.raw1 = new Uint16Array((y1 - y0) * n);      // raw after OpcodeList1, for the stage-1 view
        } else {
            // output blocks touched by this segment (inside the binned crop)
            const by0 = Math.max(0, Math.floor((r0 - crop.y) / d)), by1 = Math.min(ctx.outH - 1, Math.floor((y1 - 1 - A.t - crop.y) / d));
            const bx0 = Math.max(0, Math.floor((c0 - crop.x) / d)), bx1 = Math.min(ctx.outW - 1, Math.floor((c0 + n - 1 - crop.x) / d));
            if (by1 < by0 || bx1 < bx0) return null;
            res = { by0, bx0, brows: by1 - by0 + 1, bcols: bx1 - bx0 + 1 };
            res.sums = new Float32Array(res.brows * res.bcols * ctx.nc);
            // binned mosaic: per block, the sum of the raw (after OpcodeList1) and linearized (before OpcodeList2) samples of the
            // block's own CFA colour, color(block row, block col); with OpcodeList1 point ops also the raw sum before them (rs0)
            if (ctx.keepBinned && s instanceof Uint16Array) {
                res.rs = new Float32Array(res.brows * res.bcols); res.ls = new Float32Array(res.brows * res.bcols);
                if (rawBuf) res.rs0 = new Float32Array(res.brows * res.bcols);
            }
        }
        for (let y = y0; y < y1; y++) {
            const ar = y - A.t;
            if (d > 1) { const cy = ar - crop.y; if (cy < 0 || cy >= ctx.outH * d) continue; }
            const sRow = (y - seg.y) * rowSamples + (x0 - seg.x) * spp;
            if (keep) {
                const o = (ar - r0) * n;
                if (spp === 1) res.raw.set(s.subarray(sRow, sRow + n), o);
                else for (let x = 0; x < n; x++) res.raw[o + x] = s[sRow + x * spp];
            }
            if (fastLut) {
                // common case: one LUT per plane, no per-pixel black, no constant-bad pixels
                if (spp === 1) { const lut = lins[0].lut; for (let x = 0; x < n; x++) rowBuf[x] = lut[s[sRow + x]]; }
                else for (let x = 0, i = 0; x < n; x++) for (let p = 0; p < spp; p++, i++) rowBuf[i] = lins[p].lut[s[sRow + i]];
            } else {
                let src = s, sb = sRow;
                if (rawBuf) {
                    for (let i = 0, m = n * spp; i < m; i++) rawBuf[i] = s[sRow + i];
                    ctx.apply1(ar, rawBuf, c0, n, spp, isFloat);
                    src = rawBuf; sb = 0;
                    if (res.raw1) {
                        const o = (ar - r0) * n;
                        if (spp === 1) res.raw1.set(rawBuf.subarray(0, n), o);
                        else for (let x = 0; x < n; x++) res.raw1[o + x] = rawBuf[x * spp];
                    }
                }
                for (let x = 0; x < n; x++) for (let p = 0; p < spp; p++) {
                    const v = src[sb + x * spp + p];
                    if (ctx.badConst.length && ctx.badConst.includes(v)) bad.push(ar * ctx.aw + c0 + x);
                    rowBuf[x * spp + p] = linearize(ctx, lins[p], v, ar, c0 + x);
                }
            }
            if (keep) {
                const o = (ar - r0) * n;
                if (spp === 1) res.lin.set(rowBuf.subarray(0, n), o);
                else for (let x = 0; x < n; x++) res.lin[o + x] = rowBuf[x * spp];
            }
            if (res.rs) {
                const oy = ((ar - crop.y) / d | 0), xs = Math.max(c0, crop.x), xe = Math.min(c0 + n, crop.x + ctx.outW * d);
                const src = rawBuf || s, sb = rawBuf ? 0 : sRow;
                for (let ac = xs; ac < xe; ac++) {
                    const ox = (ac - crop.x) / d | 0;
                    if (color(ar, ac) !== color(oy, ox)) continue;
                    const o = (oy - res.by0) * res.bcols + ox - res.bx0, bi = (ac - c0) * spp;
                    res.rs[o] += src[sb + bi]; res.ls[o] += rowBuf[bi];
                    if (res.rs0) res.rs0[o] += s[sRow + bi];
                }
            }
            if (ctx.apply2) ctx.apply2(ar, rowBuf, c0, n, spp, isFloat);
            if (d === 1) {
                const o = (ar - r0) * n * res.ch;
                if (ctx.kind === 'cfa') {
                    if (ctx.merge) for (let x = 0; x < n; x++) res.data[o + x] = rowBuf[x * spp];   // SDK: plane 0
                    else res.data.set(rowBuf.subarray(0, n), o);
                } else if (spp === 3) res.data.set(rowBuf.subarray(0, n * 3), o);
                else for (let x = 0; x < n; x++) for (let c = 0; c < 3; c++) res.data[o + x * 3 + c] = rowBuf[x * spp + Math.min(c, spp - 1)];
            } else {
                const oy = ((ar - crop.y) / d | 0) - res.by0;
                const xs = Math.max(c0, crop.x), xe = Math.min(c0 + n, crop.x + ctx.outW * d);
                const sums = res.sums;
                const nc = ctx.nc;
                for (let ac = xs; ac < xe; ac++) {
                    const o = (oy * res.bcols + ((ac - crop.x) / d | 0) - res.bx0) * nc;
                    const bi = (ac - c0) * spp;
                    if (meta.isCFA) {
                        sums[o + color(ar, ac)] += rowBuf[bi];              // multi-sample CFA: plane 0, as the SDK
                    } else {
                        for (let c = 0; c < 3; c++) sums[o + c] += rowBuf[bi + Math.min(c, spp - 1)];
                    }
                }
            }
        }
        res.bad = bad.length ? Int32Array.from(bad) : null;
        return res;
    }

    /**
     * Binned sums -> image rows [oy0, oy0 + rows): each colour's d x d block sum divided by the number of samples of
     * that colour the block holds (by CFA phase), rounded to uint16 (or kept float). `sums` holds just those rows.
     */
    function normalizeBins(ctx, sums, oy0, rows) {
        const { d, meta, crop, outW, nc, isFloat, color } = ctx;
        const out = isFloat ? new Float32Array(rows * outW * nc) : new Uint16Array(rows * outW * nc);
        let cnt = null, pr = 1, pc = 1;
        if (meta.isCFA) {
            [pr, pc] = meta.cfaRepeat;
            cnt = new Float64Array(pr * pc * nc);
            for (let py = 0; py < pr; py++) for (let px = 0; px < pc; px++)
                for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) cnt[(py * pc + px) * nc + color(py + y, px + x)]++;
        }
        const full = d * d;
        for (let oy = 0; oy < rows; oy++) {
            const py = (crop.y + (oy0 + oy) * d) % pr;
            for (let ox = 0; ox < outW; ox++) {
                const cb = cnt ? (py * pc + (crop.x + ox * d) % pc) * nc : 0;
                const o = (oy * outW + ox) * nc;
                for (let c = 0; c < nc; c++) {
                    const v = sums[o + c] / (cnt ? cnt[cb + c] : full);
                    out[o + c] = isFloat ? v : Math.min(65535, Math.round(v));
                }
            }
        }
        return out;
    }

    /**
     * Binned mosaic sums (one value per output block, of the block's CFA colour color(oy, ox)) -> uint16 mosaic: each sum
     * divided by the number of samples of that colour in the block. The result keeps the sensor's CFA pattern at 1/d size.
     */
    function mosaicBins(ctx, sums) {
        const { d, crop, outW, outH, color, meta } = ctx, [pr, pc] = meta.cfaRepeat, out = new Uint16Array(outW * outH);
        const cnt = new Map();
        for (let oy = 0; oy < outH; oy++) for (let ox = 0; ox < outW; ox++) {
            const by = crop.y + oy * d, bx = crop.x + ox * d, c = color(oy, ox), key = ((by % pr) * pc + bx % pc) * 16 + c;
            let k = cnt.get(key);
            if (k === undefined) { k = 0; for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) if (color(by + y, bx + x) === c) k++; cnt.set(key, k); }
            const i = oy * outW + ox;
            out[i] = k ? Math.min(65535, Math.round(sums[i] / k)) : 0;
        }
        return out;
    }

    /** OpcodeList1 bad pixels on the full-resolution CFA, in place (workers call this with a transferred buffer). */
    function repairStage2(ctx, data, bad) {
        Opcodes.repairBadPixels(data, ctx.aw, ctx.ah, bad, ctx.color);
        return data;
    }

    // ------------------------------------------------------------------
    // Stage 2, whole image (worker pool or inline)
    // ------------------------------------------------------------------

    /** Split single big segments into row bands that can be decoded in parallel (uncompressed rows; JPEG XL regions). */
    function splitSegments(meta, segs, poolSize) {
        const comp = meta.compression;
        if (segs.length >= poolSize * 2 || !poolSize) return segs;
        const jxl = comp === 52546;
        if (!jxl && comp !== 1) return segs;
        const out = [];
        const perSeg = Math.ceil(poolSize / segs.length);
        for (const sg of segs) {
            const minRows = jxl ? 64 : 256;
            const nb = Math.min(perSeg, Math.floor(sg.h / minRows));
            if (nb < 2) { out.push(sg); continue; }
            const rowBytes = Math.ceil(sg.w * meta.spp * meta.bps / 8);
            for (let k = 0; k < nb; k++) {
                const top = Math.floor(sg.h * k / nb), bot = Math.floor(sg.h * (k + 1) / nb);
                if (jxl) out.push({ ...sg, y: sg.y + top, h: bot - top, jxlRegion: { top, height: bot - top } });
                else out.push({ off: sg.off + top * rowBytes, cnt: (bot - top) * rowBytes, x: sg.x, y: sg.y + top, w: sg.w, h: bot - top });
            }
        }
        return out;
    }

    /**
     * Decode, linearize and (optionally) bin the raw.
     *
     * options.downsample: 1 = full resolution, d >= 2 = average d x d blocks of the default-crop area.
     * options.pool: a DecodePool (js/workers.js), or null to decode on this thread.
     * options.preBytes: GPU/CPU byte budget for keeping the raw and linearized CFA for the pre-demosaic stage
     *   views (4 bytes per pixel); 0 = do not keep them.
     * Returns { kind: 'cfa' | 'rgb', float, width, height, data, origin: {x, y} (ActiveArea coords of
     * pixel (0, 0)), crop (ActiveArea coords), scale: d, pre: { raw, lin, bad } | null, preReason }.
     */
    async function readStage2(dng, options = {}) {
        const meta = dng.meta;
        const d = Math.max(1, options.downsample | 0 || 1);
        const onProgress = options.onProgress || (() => {});
        const A0 = meta.active, px = (A0.r - A0.l) * (A0.b - A0.t);
        let preReason = null;
        // binned: the kept mosaic is 1/d of the crop (8 bytes per sample while it is summed); full size: raw + linearized, 4 bytes
        const cr0 = cropRect(meta), keepPx = d > 1 ? Math.floor(cr0.w / d) * Math.floor(cr0.h / d) : px;
        if (!options.preBytes) preReason = 'disabled on this device';
        else if (!meta.isCFA) preReason = 'LinearRaw: no CFA mosaic';
        else if (meta.sampleFormat === 3) preReason = 'floating-point raw';
        else if (meta.bps > 16) preReason = 'more than 16 bits per sample';
        else if (keepPx * (d > 1 ? 8 : 4) > options.preBytes) preReason = 'image too large to keep the raw stages (' + (keepPx / 1e6).toFixed(0) + ' MP)';
        const opts = { d, le: dng.tiff.le, jpegTables: copyBytes(dng.tiff, dng.raw, 347), keepStages: !preReason };
        const ctx = makeContext(meta, opts);
        const { A, aw, ah, crop, isFloat, outW, outH, kind } = ctx;
        if (outW < 1 || outH < 1) throw new Error('Downsample factor too large');
        let segs = segments(dng).filter(sg => Math.max(sg.y, A.t) < Math.min(sg.y + sg.h, A.b) && Math.max(sg.x, A.l) < Math.min(sg.x + sg.w, A.r));
        const pool = options.pool && segs.length ? options.pool : null;
        if (pool) segs = splitSegments(meta, segs, pool.size);
        let out = null, sums = null, rawFull = null, linFull = null, rsAll = null, lsAll = null, raw1Full = null, rs0All = null;
        if (d === 1) out = isFloat ? new Float32Array(aw * ah * (kind === 'cfa' ? 1 : 3)) : new Uint16Array(aw * ah * (kind === 'cfa' ? 1 : 3));
        else sums = new Float32Array(outW * outH * ctx.nc);
        if (ctx.keepBinned) { rsAll = new Float32Array(outW * outH); lsAll = new Float32Array(outW * outH); }
        if (ctx.keepStages) { rawFull = new Uint16Array(aw * ah); linFull = new Uint16Array(aw * ah); }
        const badChunks = [];
        let done = 0;
        const merge = res => {
            done++;
            if (!res) return;
            if (res.bad) badChunks.push(res.bad);
            if (d === 1) {
                if (res.r0 === 0 && res.c0 === 0 && res.rows === ah && res.cols === aw && res.data.length === out.length) {      // one segment = whole image: no copy
                    out = res.data;
                    if (res.raw) { rawFull = res.raw; linFull = res.lin; raw1Full = res.raw1 || null; }
                    return;
                }
                const rowLen = res.cols * res.ch;
                for (let r = 0; r < res.rows; r++)
                    out.set(res.data.subarray(r * rowLen, (r + 1) * rowLen), ((res.r0 + r) * aw + res.c0) * res.ch);
                if (res.raw1 && !raw1Full) raw1Full = new Uint16Array(aw * ah);
                if (res.raw) for (let r = 0; r < res.rows; r++) {
                    const so = r * res.cols, o = (res.r0 + r) * aw + res.c0;
                    rawFull.set(res.raw.subarray(so, so + res.cols), o);
                    linFull.set(res.lin.subarray(so, so + res.cols), o);
                    if (res.raw1) raw1Full.set(res.raw1.subarray(so, so + res.cols), o);
                }
            } else {
                const nc = ctx.nc;
                for (let r = 0; r < res.brows; r++) {
                    const o = ((res.by0 + r) * outW + res.bx0) * nc, so = r * res.bcols * nc;
                    for (let i = 0; i < res.bcols * nc; i++) sums[o + i] += res.sums[so + i];
                }
                if (res.rs && rsAll) for (let r = 0; r < res.brows; r++) {
                    const o = (res.by0 + r) * outW + res.bx0, so = r * res.bcols;
                    for (let i = 0; i < res.bcols; i++) { rsAll[o + i] += res.rs[so + i]; lsAll[o + i] += res.ls[so + i]; }
                    if (res.rs0) { if (!rs0All) rs0All = new Float32Array(outW * outH); for (let i = 0; i < res.bcols; i++) rs0All[o + i] += res.rs0[so + i]; }
                }
            }
        };
        const bytesOf = sg => new Uint8Array(dng.tiff.buffer, sg.off, sg.cnt);
        if (pool) {
            await pool.run(meta, opts, segs, bytesOf, res => { merge(res); onProgress(done / segs.length); });
        } else {
            for (const sg of segs) {
                merge(await processSegment(ctx, sg, bytesOf(sg)));
                if ((done & 15) === 0) { onProgress(done / segs.length); await new Promise(r => setTimeout(r, 0)); }
            }
        }

        // OpcodeList1 bad pixels (constant-bad hits from the tiles + FixBadPixelsList), repaired on the full-resolution CFA
        let badSorted = null;
        if (d === 1 && kind === 'cfa') {
            const list = Opcodes.badListPositions(Opcodes.plan(1, Opcodes.parse(meta.opcodeLists[51008])).repair, A, aw, ah);
            let total = list.length;
            for (const c of badChunks) total += c.length;
            if (total) {
                const bad = new Int32Array(total);
                let k = 0;
                for (const c of badChunks) { bad.set(c, k); k += c.length; }
                bad.set(list, k);
                badSorted = Opcodes.sortedUnique(bad);
                if (pool) out = await pool.exec({ op: 'repair', data: out, bad }, [out.buffer, bad.buffer]);
                else repairStage2(ctx, out, bad);
            }
        }

        if (d > 1) {
            // per-colour sample counts of a full d x d block, by CFA phase (typed arrays, in the workers for big images)
            const nc = ctx.nc;
            if (pool && outW * outH * nc > 1e6) {
                const nb = pool.size * 2, tasks = [];
                out = isFloat ? new Float32Array(outW * outH * nc) : new Uint16Array(outW * outH * nc);
                for (let k = 0; k < nb; k++) {
                    const oy0 = Math.floor(outH * k / nb), oy1 = Math.floor(outH * (k + 1) / nb);
                    if (oy1 <= oy0) continue;
                    const band = sums.slice(oy0 * outW * nc, oy1 * outW * nc);
                    tasks.push(pool.exec({ op: 'norm', sums: band, oy0, rows: oy1 - oy0 }, [band.buffer]).then(r => out.set(r, oy0 * outW * nc)));
                }
                await Promise.all(tasks);
            } else out = normalizeBins(ctx, sums, 0, outH);
            sums = null;
            if (rsAll) {
                linFull = mosaicBins(ctx, lsAll);
                if (rs0All) { raw1Full = mosaicBins(ctx, rsAll); rawFull = mosaicBins(ctx, rs0All); } else rawFull = mosaicBins(ctx, rsAll);
                rsAll = lsAll = rs0All = null;
            }
        }
        onProgress(1);
        return { kind, channels: d === 1 ? (kind === 'cfa' ? 1 : 3) : ctx.nc, float: isFloat, width: outW, height: outH, data: out, origin: d === 1 ? { x: 0, y: 0 } : { x: crop.x, y: crop.y },
                 crop, scale: d, badPixels: badSorted ? badSorted.length : 0,
                 pre: ctx.keepStages ? { raw: rawFull, raw1: raw1Full, lin: linFull, bad: badSorted } : rawFull ? { raw: rawFull, raw1: raw1Full, lin: linFull, bad: null, binned: d } : null,
                 preReason: ctx.keepStages || rawFull ? null : preReason || 'binned 1/' + d + ': the mosaic is not kept' };
    }

    /**
     * dng_render resample (DefaultScale != 1, or a staggered CFA): the DefaultCropArea rectangle in
     * stage-3 coordinates and the final size, or null. With d > 1 (binned) the rectangle is in
     * ActiveArea (raw) units, which is what the binned image is on.
     */
    function renderResample(meta, d = 1) {
        const layout = meta.cfaLayout || 1;
        const [sv, sh] = layout === 2 || layout === 3 ? [2, 1] : layout === 4 || layout === 5 ? [1, 2] : [1, 1];
        const c = cropRect(meta), ds = meta.defaultScale || [1, 1];
        const valid = meta.cropSize && meta.cropSize[0] > 0 && meta.cropSize[1] > 0 && meta.cropOrigin;
        const size = valid ? meta.cropSize : [c.w, c.h];
        const outW = sdkRound(size[0] * ds[0]), outH = sdkRound(size[1] * ds[1]);
        let r = c;
        if (d === 1 && (sv !== 1 || sh !== 1)) {
            const A = meta.active, W = (A.r - A.l) * sh, H = (A.b - A.t) * sv, o = meta.cropOrigin || [0, 0];
            let l = sdkRound(o[0] * sh), t = sdkRound(o[1] * sv), w = sdkRound(size[0] * sh), h = sdkRound(size[1] * sv);
            if (l + w > W) l = Math.max(0, W - w);
            if (t + h > H) t = Math.max(0, H - h);
            r = { x: l, y: t, w: Math.min(w, W - l), h: Math.min(h, H - t) };
        }
        if (outW === r.w && outH === r.h) return null;
        return { x: r.x, y: r.y, w: r.w, h: r.h, outW, outH };
    }

    /**
     * The largest embedded preview a browser can decode (baseline JPEG, or 8-bit RGB), as a stage-2-like
     * RGB image (values * 257). Used when the raw data cannot be decoded (e.g. JPEG XL).
     */
    async function readPreview(dng) {
        const { tiff } = dng;
        const n = (ifd, c) => tagNums(tiff, ifd, c);
        const cands = [];
        for (const ifd of tiff.ifds) {
            if (ifd.kind === 'exif' || ifd === dng.raw) continue;
            const ph = (n(ifd, 262) || [0])[0], comp = (n(ifd, 259) || [1])[0];
            const W = (n(ifd, 256) || [0])[0], H = (n(ifd, 257) || [0])[0];
            const offs = n(ifd, 273), cnts = n(ifd, 279);
            if (!offs || offs.length !== 1 || !W || !H) continue;
            if ((comp === 7 || comp === 6) && (ph === 6 || ph === 2)) cands.push({ W, H, jpeg: true, off: offs[0], cnt: cnts[0] });
            else if (comp === 1 && ph === 2 && (n(ifd, 258) || [8])[0] === 8) cands.push({ W, H, jpeg: false, off: offs[0], cnt: cnts[0] });
        }
        cands.sort((a, b) => b.W * b.H - a.W * a.H);
        for (const c of cands) {
            try {
                const bytes = new Uint8Array(tiff.buffer, c.off, c.cnt);
                let w = c.W, h = c.H, rgb;
                if (c.jpeg) { const j = await decodeLossyJPEG(bytes, null); w = j.width; h = j.height; rgb = j.data; }
                else rgb = Uint16Array.from(bytes.subarray(0, w * h * 3));
                const data = new Uint16Array(w * h * 3);
                for (let i = 0; i < data.length; i++) data[i] = rgb[i] * 257;
                return { kind: 'rgb', channels: 3, float: false, width: w, height: h, data, origin: { x: 0, y: 0 },
                         crop: { x: 0, y: 0, w, h }, scale: 1, preview: true };
            } catch (e) { /* try the next one */ }
        }
        return null;
    }

    return { open, readStage2, readPreview, renderResample, cfaPlanes, makeContext, processSegment, normalizeBins, repairStage2, opcodeWarnings,
             cropRect, cfaColorFn, minBinFactor, tagNums, tagBytes };
}
const DNG = ModispDNGLib(self.ModispDecode, Opcodes);
