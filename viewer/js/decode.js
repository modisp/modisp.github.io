/*
 * MOD-ISP: TIFF/DNG container parsing and raw tile decoders.
 *
 * Self-contained (no DOM): the factory's source is also used to build a Web
 * Worker from a Blob, so it must not reference anything outside itself.
 *
 * Decoders: uncompressed (1-32 bit, MSB-first packing, 16/32-bit in file byte
 * order, IEEE float 16/24/32), lossless JPEG (SOF3, predictors 1-7, any
 * component count, restart markers), Deflate (8) with horizontal and
 * floating-point predictors. Lossy JPEG (34892) is decoded by the browser in
 * dng.js (it needs createImageBitmap).
 */
function ModispDecoders() {
    'use strict';

    const TYPE_SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4, 0, 0, 8, 8, 8];

    // ------------------------------------------------------------------
    // TIFF
    // ------------------------------------------------------------------

    /** Parse every IFD (main chain, SubIFDs, EXIF) of a TIFF/DNG buffer. */
    function parseTiff(buffer) {
        const dv = new DataView(buffer);
        const bo = dv.getUint16(0, false);
        if (bo !== 0x4949 && bo !== 0x4D4D) throw new Error('Not a TIFF/DNG file');
        const le = bo === 0x4949;
        const magic = dv.getUint16(2, le);
        const big = magic === 43;
        if (magic !== 42 && !big) throw new Error('Bad TIFF magic ' + magic);
        const ifds = [];
        const seen = new Set();

        function u64(off) { return dv.getUint32(off + (le ? 0 : 4), le) + dv.getUint32(off + (le ? 4 : 0), le) * 4294967296; }

        function readIfd(off, parent, kind) {
            if (!off || off >= buffer.byteLength || seen.has(off)) return null;
            seen.add(off);
            const n = big ? u64(off) : dv.getUint16(off, le);
            const entSize = big ? 20 : 12;
            const base = off + (big ? 8 : 2);
            const ifd = { offset: off, tags: new Map(), parent, kind, children: [] };
            for (let i = 0; i < n; i++) {
                const e = base + i * entSize;
                if (e + entSize > buffer.byteLength) break;
                const tag = dv.getUint16(e, le), type = dv.getUint16(e + 2, le);
                const count = big ? u64(e + 4) : dv.getUint32(e + 4, le);
                const size = (TYPE_SIZE[type] || 1) * count;
                const inline = big ? 8 : 4;
                const voff = size <= inline ? e + (big ? 12 : 8) : (big ? u64(e + 12) : dv.getUint32(e + 8, le));
                ifd.tags.set(tag, { type, count, voff });
            }
            ifds.push(ifd);
            const nextOff = base + n * entSize;
            const next = big ? u64(nextOff) : dv.getUint32(nextOff, le);
            for (const off2 of uintArray(ifd, 330)) {
                const c = readIfd(off2, ifd, 'sub');
                if (c) ifd.children.push(c);
            }
            const exif = uintArray(ifd, 34665);
            if (exif.length) {
                const c = readIfd(exif[0], ifd, 'exif');
                if (c) ifd.exif = c;
            }
            return { ifd, next };
        }

        function uintArray(ifd, tag) {
            const t = ifd.tags.get(tag);
            if (!t) return [];
            return values(t);
        }

        function values(t) {
            const out = [];
            const { type, count, voff } = t;
            for (let i = 0; i < count; i++) {
                switch (type) {
                    case 1: case 2: case 6: case 7: out.push(type === 6 ? dv.getInt8(voff + i) : dv.getUint8(voff + i)); break;
                    case 3: out.push(dv.getUint16(voff + 2 * i, le)); break;
                    case 8: out.push(dv.getInt16(voff + 2 * i, le)); break;
                    case 4: case 13: out.push(dv.getUint32(voff + 4 * i, le)); break;
                    case 9: out.push(dv.getInt32(voff + 4 * i, le)); break;
                    case 5: { const d = dv.getUint32(voff + 8 * i + 4, le); out.push(d ? dv.getUint32(voff + 8 * i, le) / d : 0); break; }
                    case 10: { const d = dv.getInt32(voff + 8 * i + 4, le); out.push(d ? dv.getInt32(voff + 8 * i, le) / d : 0); break; }
                    case 11: out.push(dv.getFloat32(voff + 4 * i, le)); break;
                    case 12: out.push(dv.getFloat64(voff + 8 * i, le)); break;
                    case 16: case 18: out.push(u64(voff + 8 * i)); break;
                    default: out.push(0);
                }
            }
            return out;
        }

        let off = big ? u64(8) : dv.getUint32(4, le);
        const chain = [];
        while (off) {
            const r = readIfd(off, null, 'main');
            if (!r) break;
            chain.push(r.ifd);
            off = r.next;
        }
        return { buffer, dv, le, big, ifds, chain, values };
    }


    // ------------------------------------------------------------------
    // zlib inflate (PNG from the JPEG XL decoder, Deflate DNG tiles). A plain table-driven decoder, much faster
    // than DecompressionStream for multi-megabyte buffers (which pays a stream/chunk round trip per 16-64 KB).
    // ------------------------------------------------------------------

    const LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    const LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    const DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    const DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    const CLORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

    /** Full lookup table indexed by the next `maxBits` stream bits: (length << 9) | symbol, 0 = invalid code. */
    function inflateTable(lens, n, lut, maxBits) {
        lut.fill(0);
        const count = new Uint16Array(16), next = new Uint16Array(16);
        for (let i = 0; i < n; i++) count[lens[i]]++;
        count[0] = 0;
        let code = 0;
        for (let l = 1; l < 16; l++) { code = (code + count[l - 1]) << 1; next[l] = code; }
        const size = 1 << maxBits;
        for (let sym = 0; sym < n; sym++) {
            const l = lens[sym];
            if (!l) continue;
            let c = next[l]++, r = 0;
            for (let i = 0; i < l; i++) { r = (r << 1) | (c & 1); c >>= 1; }
            for (let i = r; i < size; i += 1 << l) lut[i] = (l << 9) | sym;
        }
    }

    let fixedLit = null, fixedDist = null;

    /** Inflate a zlib stream into `out` (a Uint8Array of the exact expected size). Returns the number of bytes written. */
    function inflateZlib(src, out) {
        const n = src.length, outLen = out.length;
        let pos = 2, o = 0, bitBuf = 0, bitCnt = 0, final = 0;
        const lit = new Uint16Array(32768), dist = new Uint16Array(32768), lens = new Uint8Array(320);
        while (!final) {
            while (bitCnt < 3) { bitBuf |= src[pos++] << bitCnt; bitCnt += 8; }
            final = bitBuf & 1; const type = (bitBuf >>> 1) & 3;
            bitBuf >>>= 3; bitCnt -= 3;
            if (type === 0) {
                pos -= bitCnt >> 3; bitBuf = 0; bitCnt = 0;                 // back to the byte boundary
                const len = src[pos] | (src[pos + 1] << 8);
                pos += 4;
                if (o + len > outLen || pos + len > n) throw new Error('inflate: bad stored block');
                out.set(src.subarray(pos, pos + len), o); o += len; pos += len;
                continue;
            }
            let L = lit, Dd = dist;
            if (type === 1) {
                if (!fixedLit) {
                    const l = new Uint8Array(288);
                    l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288);
                    fixedLit = new Uint16Array(32768); inflateTable(l, 288, fixedLit, 15);
                    fixedDist = new Uint16Array(32768); inflateTable(new Uint8Array(30).fill(5), 30, fixedDist, 15);
                }
                L = fixedLit; Dd = fixedDist;
            } else if (type === 2) {
                while (bitCnt < 14) { bitBuf |= src[pos++] << bitCnt; bitCnt += 8; }
                const hlit = (bitBuf & 31) + 257, hdist = ((bitBuf >>> 5) & 31) + 1, hclen = ((bitBuf >>> 10) & 15) + 4;
                bitBuf >>>= 14; bitCnt -= 14;
                const cl = new Uint8Array(19);
                for (let i = 0; i < hclen; i++) {
                    while (bitCnt < 3) { bitBuf |= src[pos++] << bitCnt; bitCnt += 8; }
                    cl[CLORDER[i]] = bitBuf & 7; bitBuf >>>= 3; bitCnt -= 3;
                }
                const clLut = new Uint16Array(128);
                inflateTable(cl, 19, clLut, 7);
                for (let i = 0; i < hlit + hdist;) {
                    while (bitCnt < 14) { bitBuf |= src[pos++] << bitCnt; bitCnt += 8; }
                    const e = clLut[bitBuf & 127];
                    if (!e) throw new Error('inflate: bad code length code');
                    const l = e >> 9, sym = e & 511;
                    bitBuf >>>= l; bitCnt -= l;
                    if (sym < 16) { lens[i++] = sym; continue; }
                    let rep, val = 0;
                    if (sym === 16) { if (!i) throw new Error('inflate: bad repeat'); val = lens[i - 1]; rep = 3 + (bitBuf & 3); bitBuf >>>= 2; bitCnt -= 2; }
                    else if (sym === 17) { rep = 3 + (bitBuf & 7); bitBuf >>>= 3; bitCnt -= 3; }
                    else { rep = 11 + (bitBuf & 127); bitBuf >>>= 7; bitCnt -= 7; }
                    if (i + rep > hlit + hdist) throw new Error('inflate: bad repeat');
                    while (rep--) lens[i++] = val;
                }
                inflateTable(lens, hlit, lit, 15);
                inflateTable(lens.subarray(hlit, hlit + hdist), hdist, dist, 15);
            } else throw new Error('inflate: bad block type');
            for (;;) {
                while (bitCnt < 15) { bitBuf |= src[pos++] << bitCnt; bitCnt += 8; }
                let e = L[bitBuf & 32767];
                if (!e) throw new Error('inflate: bad literal/length code');
                let l = e >> 9, sym = e & 511;
                bitBuf >>>= l; bitCnt -= l;
                if (sym < 256) { out[o++] = sym; continue; }
                if (sym === 256) break;
                sym -= 257;
                if (sym > 28) throw new Error('inflate: bad length symbol');
                const le = LEXT[sym];
                while (bitCnt < le + 15) { bitBuf |= src[pos++] << bitCnt; bitCnt += 8; }
                const len = LBASE[sym] + (bitBuf & ((1 << le) - 1));
                bitBuf >>>= le; bitCnt -= le;
                e = Dd[bitBuf & 32767];
                if (!e) throw new Error('inflate: bad distance code');
                l = e >> 9; sym = e & 511;
                bitBuf >>>= l; bitCnt -= l;
                if (sym > 29) throw new Error('inflate: bad distance symbol');
                const de = DEXT[sym];
                while (bitCnt < de) { bitBuf |= src[pos++] << bitCnt; bitCnt += 8; }
                const d = DBASE[sym] + (bitBuf & ((1 << de) - 1));
                bitBuf >>>= de; bitCnt -= de;
                if (d > o || o + len > outLen) throw new Error('inflate: bad match');
                if (d >= len) { out.copyWithin(o, o - d, o - d + len); o += len; }
                else for (let k = 0; k < len; k++, o++) out[o] = out[o - d];
            }
            if (pos > n + 4) throw new Error('inflate: truncated');
        }
        return o;
    }

    // ------------------------------------------------------------------
    // Uncompressed
    // ------------------------------------------------------------------

    const LITTLE_ENDIAN = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

    /** Unpack `rows` x `width*spp` integer samples (MSB-first bit packing, byte-aligned rows). */
    function unpackInts(bytes, off, rows, rowSamples, bps, le, out) {
        const dv = new DataView(bytes.buffer, bytes.byteOffset);
        let o = 0;
        if (bps === 16) {
            const n = rows * rowSamples, a = bytes.byteOffset + off;
            if (le && LITTLE_ENDIAN && (a & 1) === 0) out.set(new Uint16Array(bytes.buffer, a, n));   // bulk copy
            else for (let i = 0; i < n; i++) out[o++] = dv.getUint16(off + 2 * i, le);
        } else if (bps === 8) {
            out.set(bytes.subarray(off, off + rows * rowSamples));
        } else if (bps === 32) {
            for (let i = 0, n = rows * rowSamples; i < n; i++) out[o++] = Math.min(65535, dv.getUint32(off + 4 * i, le));
        } else {
            const rowBytes = Math.ceil(rowSamples * bps / 8);
            const mask = (1 << bps) - 1;
            for (let r = 0; r < rows; r++) {
                let p = off + r * rowBytes, acc = 0, nb = 0;
                for (let c = 0; c < rowSamples; c++) {     // bps <= 23 keeps acc within 31 bits
                    while (nb < bps) { acc = (acc << 8) | bytes[p++]; nb += 8; }
                    nb -= bps;
                    out[o++] = (acc >>> nb) & mask;
                    acc &= (1 << nb) - 1;
                }
            }
        }
        return out;
    }

    function halfToFloat(h) {
        const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 31, m = h & 1023;
        if (e === 0) return s * m * 5.960464477539063e-8;
        if (e === 31) return m ? NaN : s * Infinity;
        return s * (1 + m / 1024) * Math.pow(2, e - 15);
    }

    function fp24ToFloat(b0, b1, b2) {
        // 1 sign, 7 exponent (bias 63), 16 mantissa (dng_utils DNG_FP24ToFloat)
        const s = b0 & 0x80, e = b0 & 0x7f, m = (b1 << 8) | b2;
        if (e === 0) return 0;
        if (e === 0x7f) return m ? NaN : (s ? -Infinity : Infinity);
        const v = (1 + m / 65536) * Math.pow(2, e - 63);
        return s ? -v : v;
    }

    /** Float samples from byte planes or packed words, into a Float32Array. */
    function unpackFloats(bytes, off, n, bps, le, out) {
        const dv = new DataView(bytes.buffer, bytes.byteOffset);
        if (bps === 32) for (let i = 0; i < n; i++) out[i] = dv.getFloat32(off + 4 * i, le);
        else if (bps === 16) for (let i = 0; i < n; i++) out[i] = halfToFloat(dv.getUint16(off + 2 * i, le));
        else if (bps === 24) for (let i = 0; i < n; i++) {
            const p = off + 3 * i;
            out[i] = le ? fp24ToFloat(bytes[p + 2], bytes[p + 1], bytes[p]) : fp24ToFloat(bytes[p], bytes[p + 1], bytes[p + 2]);
        }
        return out;
    }

    // ------------------------------------------------------------------
    // Predictors (after Deflate)
    // ------------------------------------------------------------------

    /** Undo TIFF floating-point predictors (3, 34894 x2, 34895 x4) on one tile -> Float32Array. */
    function floatPredictor(bytes, rows, cols, spp, bps, factor, out) {
        const bpsB = bps / 8, rowSamples = cols * spp, rowBytes = rowSamples * bpsB;
        const stride = spp * factor;
        const tmp = new Uint8Array(rowBytes);
        for (let r = 0; r < rows; r++) {
            const p = r * rowBytes;
            for (let i = stride; i < rowBytes; i++) bytes[p + i] = (bytes[p + i] + bytes[p + i - stride]) & 255;
            // byte planes, most significant first
            for (let i = 0; i < rowSamples; i++) {
                for (let b = 0; b < bpsB; b++) tmp[i * bpsB + b] = bytes[p + b * rowSamples + i];
            }
            const o = r * rowSamples;
            for (let i = 0; i < rowSamples; i++) {
                const q = i * bpsB;
                if (bps === 32) {
                    const u = ((tmp[q] << 24) | (tmp[q + 1] << 16) | (tmp[q + 2] << 8) | tmp[q + 3]) >>> 0;
                    F32U[0] = u; out[o + i] = F32[0];
                } else if (bps === 24) out[o + i] = fp24ToFloat(tmp[q], tmp[q + 1], tmp[q + 2]);
                else out[o + i] = halfToFloat((tmp[q] << 8) | tmp[q + 1]);
            }
        }
        return out;
    }
    const F32 = new Float32Array(1), F32U = new Uint32Array(F32.buffer);

    /** Undo the TIFF horizontal integer predictor (2, 34892 x2, 34893 x4) in place. */
    function intPredictor(samples, rows, rowSamples, spp, factor, bps) {
        const stride = spp * factor, mask = bps >= 32 ? 0xffffffff : (2 ** bps) - 1;
        for (let r = 0; r < rows; r++) {
            const p = r * rowSamples;
            for (let i = stride; i < rowSamples; i++) samples[p + i] = (samples[p + i] + samples[p + i - stride]) & mask;
        }
    }

    // ------------------------------------------------------------------
    // Lossless JPEG (ITU T.81 process 14)
    // ------------------------------------------------------------------

    const lutCache = new Map();      // tables repeat for every tile of a file: build each once per worker
    function buildHuffLut(counts, symbols) {
        let key = '';
        for (let i = 0; i < 16; i++) key += counts[i] + ',';
        for (let i = 0; i < symbols.length; i++) key += symbols[i] + ',';
        let lut = lutCache.get(key);
        if (lut) return lut;
        lut = buildHuffLutRaw(counts, symbols);
        if (lutCache.size > 16) lutCache.clear();
        lutCache.set(key, lut);
        return lut;
    }
    function buildHuffLutRaw(counts, symbols) {
        // 16-bit lookahead table: (length << 8) | symbol, 0 = invalid
        const lut = new Uint16Array(65536);
        let code = 0, k = 0;
        for (let len = 1; len <= 16; len++) {
            for (let i = 0; i < counts[len - 1]; i++) {
                const shift = 16 - len, base = code << shift;
                lut.fill((len << 8) | symbols[k++], base, base + (1 << shift));
                code++;
            }
            code <<= 1;
        }
        return lut;
    }

    // Predictor-1 fast path (every DNG written by the SDK and most camera DNGs). The decoder for a given
    // component count is generated once, with the per-component Huffman lookup and the left-neighbour
    // state in locals and the bit reader inlined, which avoids the per-sample branches of the generic loop.
    const pred1Cache = {}, shortLuts = new WeakMap();
    /** 10-bit lookahead (2 KB, stays in L1) for the codes of length <= 10; 0 = use the 16-bit table. */
    function shortLut(lut) {
        let f = shortLuts.get(lut);
        if (!f) {
            f = new Uint16Array(1024);
            for (let i = 0; i < 1024; i++) { const e = lut[i << 6]; f[i] = (e >> 8) && (e >> 8) <= 10 ? e : 0; }
            shortLuts.set(lut, f);
        }
        return f;
    }
    function pred1Decoder(nf) {
        if (pred1Cache[nf] !== undefined) return pred1Cache[nf];
        let fn = null;
        try {
            const diff = c => `
                while (bitCnt <= 24) {
                    let b = 0;
                    if (!marker && pos < n) {
                        b = bytes[pos];
                        if (b === 0xFF) { if (bytes[pos + 1] === 0) pos += 2; else { marker = true; b = 0; } }
                        else pos++;
                    }
                    bitBuf = ((bitBuf << 8) | b) >>> 0;
                    bitCnt += 8;
                }
                e = fut${c}[(bitBuf >>> (bitCnt - 10)) & 0x3FF];
                if (!e) e = lut${c}[(bitBuf >>> (bitCnt - 16)) & 0xFFFF];
                len = e >> 8; ssss = e & 255;
                if (!len) throw new Error('LJPEG: bad Huffman code');
                bitCnt -= len;
                d = 0;
                if (ssss === 16) d = 32768;
                else if (ssss) {
                    if (bitCnt < ssss) {
                        while (bitCnt <= 24) {
                            let b = 0;
                            if (!marker && pos < n) {
                                b = bytes[pos];
                                if (b === 0xFF) { if (bytes[pos + 1] === 0) pos += 2; else { marker = true; b = 0; } }
                                else pos++;
                            }
                            bitBuf = ((bitBuf << 8) | b) >>> 0;
                            bitCnt += 8;
                        }
                    }
                    d = (bitBuf >>> (bitCnt - ssss)) & ((1 << ssss) - 1);
                    bitCnt -= ssss;
                    if (d < (1 << (ssss - 1))) d -= (1 << ssss) - 1;
                }`;
            let src = `let bitBuf = 0, bitCnt = 0, pos = p, marker = false, row = 0, e = 0, len = 0, ssss = 0, d = 0;
            const rowLen = X * ${nf};
            while (row < Y) {
                const rowEnd = Math.min(Y, row + rowsPerInterval), intervalStart = row;
                for (; row < rowEnd; row++) {
                    let o = row * rowLen;
                    ${Array.from({ length: nf }, (_, c) => `let v${c} = row === intervalStart ? initial : out[o - rowLen + ${c}];`).join(' ')}
                    for (let col = 0; col < X; col++, o += ${nf}) {
                        ${Array.from({ length: nf }, (_, c) => `${diff(c)}
                        v${c} = (v${c} + d) & 0xFFFF; out[o + ${c}] = v${c};`).join('\n')}
                    }
                }
                if (row < Y) {
                    bitBuf = 0; bitCnt = 0; marker = false;
                    while (pos < n - 1 && !(bytes[pos] === 0xFF && bytes[pos + 1] >= 0xD0 && bytes[pos + 1] <= 0xD7)) pos++;
                    pos += 2;
                }
            }`;
            fn = new Function('bytes', 'p', 'n', 'out', 'X', 'Y', 'luts', 'initial', 'rowsPerInterval', 'shortLut',
                `${Array.from({ length: nf }, (_, c) => `const lut${c} = luts[${c}], fut${c} = shortLut(lut${c});`).join(' ')}\n${src}`);
        } catch (err) { fn = null; }
        return (pred1Cache[nf] = fn);
    }

    /**
     * Decode one lossless JPEG stream to raster-order samples (Uint16Array of
     * Y * X * Nf). `bytes` is a Uint8Array view of the stream.
     */
    function decodeLJPEG(bytes, opts) {
        let p = 0;
        const n = bytes.length;
        if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) throw new Error('LJPEG: no SOI');
        p = 2;
        const huff = [];
        let P = 0, Y = 0, X = 0, comps = [], ri = 0, pred = 1, pt = 0, scanComps = null;
        while (p < n) {
            if (bytes[p] !== 0xFF) { p++; continue; }
            const m = bytes[p + 1];
            if (m === 0xFF) { p++; continue; }
            if (m === 0xD8 || (m >= 0xD0 && m <= 0xD7)) { p += 2; continue; }
            const L = (bytes[p + 2] << 8) | bytes[p + 3];
            const s = p + 4;
            if (m === 0xC4) {
                let q = s;
                while (q < p + 2 + L) {
                    const id = bytes[q] & 15;
                    const counts = bytes.subarray(q + 1, q + 17);
                    let tot = 0;
                    for (let i = 0; i < 16; i++) tot += counts[i];
                    huff[id] = buildHuffLut(counts, bytes.subarray(q + 17, q + 17 + tot));
                    q += 17 + tot;
                }
            } else if (m === 0xC3) {
                P = bytes[s]; Y = (bytes[s + 1] << 8) | bytes[s + 2]; X = (bytes[s + 3] << 8) | bytes[s + 4];
                const nf = bytes[s + 5];
                comps = [];
                for (let i = 0; i < nf; i++) comps.push({ id: bytes[s + 6 + 3 * i], h: bytes[s + 7 + 3 * i] >> 4, v: bytes[s + 7 + 3 * i] & 15 });
            } else if (m === 0xDD) {
                ri = (bytes[s] << 8) | bytes[s + 1];
            } else if (m === 0xDA) {
                const ns = bytes[s];
                scanComps = [];
                for (let i = 0; i < ns; i++) scanComps.push(bytes[s + 2 + 2 * i] >> 4);
                pred = bytes[s + 1 + 2 * ns];
                pt = bytes[s + 3 + 2 * ns] & 15;
                p += 2 + L;
                break;
            } else if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {
                throw new Error('LJPEG: unsupported SOF ' + m.toString(16));
            }
            p += 2 + L;
        }
        if (!scanComps) throw new Error('LJPEG: no scan');
        const nf = comps.length;
        if (comps.some(c => c.h !== 1 || c.v !== 1)) throw new Error('LJPEG: subsampled components');
        const luts = scanComps.map(t => huff[t] || huff[0]);
        const lut0 = luts[0], lut1 = luts[1] || luts[0];
        const out = new Uint16Array(Y * X * nf);
        const rowLen = X * nf;
        const initial = 1 << (P - pt - 1);
        const rowsPerInterval = ri ? ri / X : Y;
        if (ri && ri % X) throw new Error('LJPEG: restart interval not a whole number of rows');

        if (pred === 1 && nf <= 4 && !(opts && opts.generic)) {
            const fast = pred1Decoder(nf);
            if (fast) {
                fast(bytes, p, n, out, X, Y, luts, initial, rowsPerInterval, shortLut);
                if (pt) for (let i = 0; i < out.length; i++) out[i] <<= pt;
                return { data: out, width: X, height: Y, comps: nf, precision: P };
            }
        }
        // Bit reader state kept in locals; refill inline (hot loop).
        let bitBuf = 0, bitCnt = 0, pos = p, marker = false;
        let row = 0;
        while (row < Y) {
            const rowEnd = Math.min(Y, row + rowsPerInterval);
            const intervalStart = row;
            for (; row < rowEnd; row++) {
                const o0 = row * rowLen;
                const first = row === intervalStart;
                for (let col = 0; col < X; col++) {
                    const o = o0 + col * nf;
                    for (let c = 0; c < nf; c++) {
                        // refill to >= 25 bits
                        while (bitCnt <= 24) {
                            let b = 0;
                            if (!marker && pos < n) {
                                b = bytes[pos];
                                if (b === 0xFF) { if (bytes[pos + 1] === 0) pos += 2; else { marker = true; b = 0; } }
                                else pos++;
                            }
                            bitBuf = ((bitBuf << 8) | b) >>> 0;
                            bitCnt += 8;
                        }
                        const e = (c === 0 ? lut0 : c === 1 ? lut1 : luts[c])[(bitBuf >>> (bitCnt - 16)) & 0xFFFF];
                        const len = e >> 8, ssss = e & 255;
                        if (!len) throw new Error('LJPEG: bad Huffman code');
                        bitCnt -= len;
                        let diff = 0;
                        if (ssss === 16) diff = 32768;
                        else if (ssss) {
                            if (bitCnt < ssss) {
                                while (bitCnt <= 24) {
                                    let b = 0;
                                    if (!marker && pos < n) {
                                        b = bytes[pos];
                                        if (b === 0xFF) { if (bytes[pos + 1] === 0) pos += 2; else { marker = true; b = 0; } }
                                        else pos++;
                                    }
                                    bitBuf = ((bitBuf << 8) | b) >>> 0;
                                    bitCnt += 8;
                                }
                            }
                            diff = (bitBuf >>> (bitCnt - ssss)) & ((1 << ssss) - 1);
                            bitCnt -= ssss;
                            if (diff < (1 << (ssss - 1))) diff -= (1 << ssss) - 1;
                        }
                        const oc = o + c;
                        let px;
                        if (col === 0) px = first ? initial : out[oc - rowLen];
                        else if (first || pred === 1) px = out[oc - nf];
                        else if (pred === 2) px = out[oc - rowLen];
                        else {
                            const ra = out[oc - nf], rb = out[oc - rowLen], rc = out[oc - rowLen - nf];
                            px = pred === 3 ? rc : pred === 4 ? ra + rb - rc : pred === 5 ? ra + ((rb - rc) >> 1)
                                : pred === 6 ? rb + ((ra - rc) >> 1) : (ra + rb) >> 1;
                        }
                        out[oc] = (px + diff) & 0xFFFF;
                    }
                }
            }
            if (row < Y) {
                // skip to the RSTn marker and reset the bit reader
                bitBuf = 0; bitCnt = 0; marker = false;
                while (pos < n - 1 && !(bytes[pos] === 0xFF && bytes[pos + 1] >= 0xD0 && bytes[pos + 1] <= 0xD7)) pos++;
                pos += 2;
            }
        }
        if (pt) for (let i = 0; i < out.length; i++) out[i] <<= pt;
        return { data: out, width: X, height: Y, comps: nf, precision: P };
    }

    return { parseTiff, inflateZlib, unpackInts, unpackFloats, floatPredictor, intPredictor, decodeLJPEG, halfToFloat, fp24ToFloat };
}

if (typeof self !== 'undefined' && !self.ModispDecode) self.ModispDecode = ModispDecoders();
