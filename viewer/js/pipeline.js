/*
 * MOD-ISP: parameters -> renderer state.
 *
 * Pipeline.load(buffer, {downsample})  decode a DNG into a session
 * Pipeline.defaults(session)           user parameters as the DNG specifies them
 * Pipeline.apply(session, renderer, p) upload what changed and set uniforms
 */
const Pipeline = (function () {
    'use strict';
    const C = Color;

    /** table + sparse additive delta { nodeIndex: [dHue, dSat, dVal] } (editor layout, 3 floats per node). */
    function addDelta(t, d) {
        if (!t || !d) return t;
        const data = Float32Array.from(t.data);
        for (const k in d) { const i = k * 3; data[i] += d[k][0]; data[i + 1] += d[k][1]; data[i + 2] += d[k][2]; }
        return { hues: t.hues, sats: t.sats, vals: t.vals, data };
    }

    function blendTables(a, b, g) {
        if (!a) return b;
        if (!b || g >= 1) return a;
        if (g <= 0) return b;
        if (a.data.length !== b.data.length) return a;
        const data = new Float32Array(a.data.length);
        for (let i = 0; i < data.length; i++) data[i] = a.data[i] * g + b.data[i] * (1 - g);
        return { hues: a.hues, sats: a.sats, vals: a.vals, data };
    }

    /** Pick a downsample factor so the output fits `maxPixels` and the GPU texture limit. */
    function autoDownsample(meta, maxPixels, maxTex) {
        const crop = DNG.cropRect(meta);
        const aw = meta.active.r - meta.active.l, ah = meta.active.b - meta.active.t;
        if (aw * ah <= maxPixels && Math.max(aw, ah) <= maxTex) return 1;
        let d = Math.max(DNG.minBinFactor(meta), Math.ceil(Math.sqrt(crop.w * crop.h / maxPixels)));
        while (Math.max(crop.w, crop.h) / d > maxTex) d++;
        return d;
    }

    // js/jxl/jxl-oxide.js (2.3 MB) is only loaded when a JPEG XL DNG is opened. It defines a factory
    // (self.JxlOxideFactory); the decode workers evaluate its source, and the main thread instantiates the wasm
    // decoder only when there is no worker pool.
    const JXL_SRC = (() => {
        const sc = typeof document !== 'undefined' && document.querySelector('script[src*="pipeline.js"]');
        return sc ? sc.src.replace(/pipeline\.js.*$/, 'jxl/jxl-oxide.js') : 'js/jxl/jxl-oxide.js';
    })();
    let jxlLoading = null;
    function loadJXL(instantiate) {
        const finish = () => {
            if (!instantiate) return true;
            if (!self.JxlOxide) self.JxlOxide = self.JxlOxideFactory();
            return self.JxlOxide.ready;
        };
        if (self.JxlOxideFactory) return Promise.resolve(finish());
        if (!jxlLoading) jxlLoading = new Promise((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = JXL_SRC;
            sc.onload = () => resolve();
            sc.onerror = () => reject(new Error('could not load the JPEG XL decoder (' + JXL_SRC + ')'));
            document.head.appendChild(sc);
        });
        return jxlLoading.then(finish);
    }

    /**
     * Bytes the raw + linearized CFA may take for the pre-demosaic stage views (4 B per pixel, 8 B while a binned mosaic is
     * summed). Phones bin the image, and keep the binned mosaic (1/d, same CFA pattern) within a smaller budget.
     */
    function defaultPreBytes() {
        if (typeof navigator === 'undefined') return 0;
        const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
        if (mobile) return (navigator.deviceMemory || 4) >= 3 ? 48e6 : 0;
        return (navigator.deviceMemory || 8) >= 4 ? 160e6 : 0;
    }

    /**
     * Pixels of full-resolution 2x2 Bayer the AHD demosaic is run for (it keeps the mosaic, 2 B per pixel, and the uint16 RGB result,
     * 6 B per pixel, in memory, and uploads the RGB to the GPU). Larger images, and devices low on memory, keep the SDK bilinear demosaic.
     */
    function defaultAhdPixels() {
        if (typeof navigator === 'undefined') return 0;
        const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
        if (mobile) return (navigator.deviceMemory || 4) >= 3 ? 12e6 : 0;
        return (navigator.deviceMemory || 8) >= 4 ? 64e6 : 0;
    }

    /** The demosaic of this page: options.demosaic, else ?demosaic= in the page's URL, else 'ahd' ('bilinear': the DNG SDK's). */
    function defaultDemosaic() {
        try { return new URLSearchParams(location.search).get('demosaic') === 'bilinear' ? 'bilinear' : 'ahd'; } catch (e) { return 'ahd'; }
    }

    // CPU work per AHD task: rows of about this many pixels, plus the 5-row halo
    const AHD_BAND_PIXELS = 0.4e6;

    /**
     * AHD demosaic of a 2x2 Bayer stage 2 (the mosaic as DNG.readStage2 returns it), in horizontal bands on the decode pool (or in
     * this thread). Replaces stage2.data by the RGB image (kind 'rgb') and keeps the mosaic as stage2.mosaic for the pre-demosaic views.
     * `neutral` is the camera white (the library's camera_neutral); the mosaic is white-balanced with it before interpolation.
     */
    async function ahdDemosaic(st, meta, neutral, options) {
        const W = st.width, H = st.height, AHD = Demosaic.ahd, M = AHD.margin;
        const color = DNG.cfaColorFn(meta), pat = [color(0, 0), color(0, 1), color(1, 0), color(1, 1)];
        const gains = AHD.gainsOf(neutral), isFloat = !!st.float, cfa = st.data;
        const rgb = isFloat ? new Float32Array(W * H * 3) : new Uint16Array(W * H * 3);
        const rows = Math.max(32, Math.floor(AHD_BAND_PIXELS / W)), n = Math.max(1, Math.round(H / rows)), pool = options.pool;
        const task = k => {
            const y0 = Math.floor(H * k / n), y1 = Math.floor(H * (k + 1) / n), r0 = Math.max(0, y0 - M), r1 = Math.min(H, y1 + M);
            return { y0, y1, r0, r1 };
        };
        const put = (t, out) => rgb.set(out, t.y0 * W * 3);
        let done = 0;
        const report = () => { if (options.onDemosaic) options.onDemosaic(++done / n); };
        if (pool) {
            let next = 0;
            const lane = async () => {
                while (next < n) {
                    const t = task(next++), src = cfa.slice(t.r0 * W, t.r1 * W);
                    put(t, await pool.exec({ op: 'ahd', src, W, H, y0: t.y0, y1: t.y1, r0: t.r0, pat, gains, isFloat }, [src.buffer]));
                    report();
                }
            };
            await Promise.all(Array.from({ length: pool.size * 2 }, lane));
        } else {
            for (let k = 0; k < n; k++) {
                const t = task(k);
                put(t, AHD.band(cfa.subarray(t.r0 * W, t.r1 * W), W, H, t.y0, t.y1, t.r0, pat, gains, isFloat));
                report();
                await new Promise(r => setTimeout(r, 0));
            }
        }
        st.mosaic = st.pre ? cfa : null;                // the pre-demosaic views read the CFA; nothing else does
        st.data = rgb; st.kind = 'rgb'; st.channels = 3;
    }

    async function load(buffer, options = {}) {
        const t0 = performance.now();
        const dng = DNG.open(buffer);
        const meta = dng.meta;
        let d = options.downsample || 1;
        if (d > 1) d = Math.max(d, DNG.minBinFactor(meta));
        const t1 = performance.now();
        let spec = null;
        try { spec = new C.ColorSpec(meta); } catch (e) { spec = null; }
        const asShot = spec ? C.asShotWhite(spec, meta) : C.D50_XY;
        let stage2, failure = null, tAhd = 0;
        try {
            if (meta.compression === 52546) await loadJXL(!options.pool);
            stage2 = await DNG.readStage2(dng, { downsample: d, onProgress: options.onProgress, pool: options.pool,
                                                 preBytes: options.preBytes === undefined ? defaultPreBytes() : options.preBytes });
            // AHD for full-resolution 2x2 Bayer (what the library uses); binned images are RGB already, other CFAs stay on the SDK's kernels
            const [pr, pc] = meta.cfaRepeat || [0, 0];
            const bayer = stage2.kind === 'cfa' && stage2.scale === 1 && pr === 2 && pc === 2 && (meta.cfaLayout || 1) === 1 && DNG.cfaPlanes(meta) === 3
                && stage2.width > 16 && stage2.height > 16;
            stage2.demosaic = bayer ? 'bilinear' : stage2.kind === 'cfa' ? 'generic' : 'none';
            if (bayer && (options.demosaic || defaultDemosaic()) === 'ahd') {
                const cap = options.ahdPixels === undefined ? defaultAhdPixels() : options.ahdPixels;
                if (stage2.width * stage2.height > cap) stage2.demosaic = 'bilinear-size';
                else {
                    const ta = performance.now();
                    try {
                        await ahdDemosaic(stage2, meta, spec && spec.channels === 3 ? spec.setWhiteXY(asShot).cameraWhite : null, options);
                        stage2.demosaic = 'ahd';
                    } catch (e) { console.warn('AHD demosaic failed, using the SDK bilinear:', e); stage2.demosaic = 'bilinear-failed'; }     // stage2 is untouched until it succeeds
                    tAhd = performance.now() - ta;
                }
            }
        } catch (e) {
            // always show something: fall back to the embedded preview
            failure = e.message;
            stage2 = await DNG.readPreview(dng);
            if (!stage2) throw e;
        }
        const t2 = performance.now();
        if (failure) {
            return { meta, stage2, spec: null, asShot: C.D50_XY, op3: { warp: null, points: [], atlas: null, skipped: [], warnings: [] },
                     resample: null, rgbt: null, preview: failure, timing: { parse: t1 - t0, decode: t2 - t1 } };
        }
        const A = meta.active;
        const op3 = Opcodes.stage3Params(Opcodes.parse(meta.opcodeLists[51022]), A.b - A.t, A.r - A.l, 8);
        const resample = DNG.renderResample(meta, stage2.scale);
        let rgbt = null, maskImages = null;
        if (meta.rgbTables) {
            const masks = RGBTables.readMasks(dng, meta.rgbTables.tables.map(t => t.name));
            rgbt = RGBTables.prepare(meta.rgbTables, masks, A.b - A.t, A.r - A.l);
            if (rgbt) rgbt.found = Object.keys(masks);
            maskImages = masks;
        }
        const warnings = DNG.opcodeWarnings(meta, stage2.scale).concat(op3.warnings);
        return { meta, stage2, spec, asShot, op3, resample, rgbt, maskImages, warnings, timing: { parse: t1 - t0, decode: t2 - t1 - tAhd, demosaic: tAhd } };
    }

    /** Upload a loaded session's image to the renderer (then drop the CPU copy if you like). */
    function upload(s, r) {
        r.setStage2(s.stage2, s.meta, s.resample);
        r.setOpcodes3(s.op3);
        r.setRGBTables(s.rgbt);
        s._applied = null;
    }

    function defaults(s) {
        const [temp, tint] = C.xyToTempTint(s.asShot);
        return {
            wbMode: 'as_shot', temperature: Math.round(temp), tint: Math.round(tint),
            exposure: 0, shadows: null,
            hsm: 'profile', hsmAmount: 1,
            look: 'profile', lookAmount: 1,
            tone: 'profile', toneCustom: null,
            pgtm: true, saturation: 1, output: 'srgb', gammaMode: 'space', gamma: 2.2,
            enable: 511,
        };
    }

    /** Everything derived from parameters; cached per session so only changed tables are re-uploaded. */
    function apply(s, r, p) {
        const meta = s.meta;
        const cache = s._applied || (s._applied = {});
        const white = p.wbMode === 'as_shot' ? s.asShot : p.wbMode === 'xy' && p.whiteXY ? p.whiteXY : C.tempTintToXY(p.temperature, p.tint);
        let cameraWhite = [1, 1, 1], camToRGB = C.M.eye(3), camToXYZ = camToRGB;
        if (s.spec && (s.spec.channels === 3 || s.spec.channels === 4)) {
            const w = s.spec.setWhiteXY(white);
            cameraWhite = w.cameraWhite;
            camToXYZ = w.cameraToPCS;                       // the white balance stage's output space (XYZ D50), for its view
            camToRGB = C.M.mul(C.PROPHOTO_FROM_PCS, w.cameraToPCS);
        }
        // HueSatMap: profile (blended by white), a preset, or none
        const g = C.hueSatWeight(white, meta);
        let hsm = null, hsmEnc = 0;
        // p.hsmEdit / p.lookEdit: { d1, d2, ver } sparse edits of the file's own tables (see MODISP editors)
        const he = p.hsm === 'profile' && p.hsmEdit;
        if (p.hsm === 'profile') {
            if (he && cache.hsmEditVer !== he.ver) { cache.hsmT = [addDelta(meta.hueSatMap1, he.d1), addDelta(meta.hueSatMap2, he.d2)]; cache.hsmEditVer = he.ver; }
            hsm = he ? blendTables(cache.hsmT[0], cache.hsmT[1], g) : blendTables(meta.hueSatMap1, meta.hueSatMap2, g);
            hsmEnc = meta.hueSatEncoding;
        }
        else if (p.hsm && p.hsm !== 'none' && typeof Presets !== 'undefined') { const t = Presets.table(p.hsm); if (t) { hsm = t.table; hsmEnc = t.encoding; } }
        const hsmKey = p.hsm + ':' + (p.hsm === 'profile' ? g.toFixed(6) + (he ? ':' + he.ver : '') : '');
        if (cache.hsmKey !== hsmKey) { r.setLut('hsm', hsm, hsmEnc); cache.hsmKey = hsmKey; }
        let look = null, lookEnc = 0;
        const le = p.look === 'profile' && p.lookEdit;
        if (p.look === 'profile') {
            if (le && cache.lookEditVer !== le.ver) { cache.lookT = addDelta(meta.lookTable, le.d); cache.lookEditVer = le.ver; }
            look = le ? cache.lookT : meta.lookTable; lookEnc = meta.lookTableEncoding;
        }
        else if (p.look && p.look !== 'none' && typeof Presets !== 'undefined') { const t = Presets.table(p.look); if (t) { look = t.table; lookEnc = t.encoding; } }
        const lookKey = p.look + (le ? ':' + le.ver : '');
        if (cache.lookKey !== lookKey) { r.setLut('look', look, lookEnc); cache.lookKey = lookKey; }
        if (!cache.pgtmDone) { r.setPGTM(meta.pgtm); cache.pgtmDone = true; }

        const expo = C.exposureParams(meta, p.exposure, p.shadows);
        let curve;
        if (p.tone === 'custom' && p.toneCustom) curve = p.toneCustom;
        else if (p.tone === 'profile') curve = C.profileCurve(meta);
        else if (p.tone === 'acr3' || p.tone === 'identity') curve = p.tone;
        else if (typeof Presets !== 'undefined' && Presets.curve(p.tone)) curve = Presets.curve(p.tone);
        else curve = C.profileCurve(meta);
        const toneKey = JSON.stringify(curve) + ':' + expo.total.toFixed(6);
        if (cache.toneKey !== toneKey) { r.setToneTable(C.toneTable(curve, expo.total)); cache.toneKey = toneKey; }

        // stage 16: the output space's own transfer, or a pure power law when the user picks one (the library has no gamma value)
        const spc = C.OUTPUT_SPACES[p.output] || C.OUTPUT_SPACES.srgb;
        const xferId = p.gammaMode === 'power' && spc.xfer === 'srgb' ? 3 : ({ srgb: 0, romm: 1, linear: 2, lab: 2 })[spc.xfer];
        let enable = p.enable;
        if (s.preview) enable = 0;                 // embedded preview: already display-referred sRGB
        if (!hsm) enable &= ~Renderer.EN.huesat_map;
        if (!look) enable &= ~Renderer.EN.profile_lut;
        if (!meta.pgtm || !p.pgtm) enable &= ~Renderer.EN.profile_gain_table_map;
        if (!s.rgbt) enable &= ~Renderer.EN.rgb_tables;
        r.setUniforms({ cameraWhite, camToRGB, camToXYZ, outMat: C.OUTPUT_MATRICES[p.output] || C.OUTPUT_MATRICES.srgb, outLab: !!(C.OUTPUT_SPACES[p.output] || {}).lab, labWhite: C.PCS_XYZ,
                        xfer: xferId, gamma: p.gamma, expo, enable,
                        hsmAmount: p.hsmAmount, lookAmount: p.lookAmount, saturation: p.saturation });
        // tell the renderer which pipeline positions changed (its stage cache restarts there)
        const E = Renderer.EN, bit = b => (enable & b ? 1 : 0);
        const keys = {
            2: [cameraWhite, camToRGB, bit(E.white_balance)],
            3: [hsmKey, p.hsmAmount, bit(E.huesat_map)],
            4: [bit(E.profile_gain_table_map)],
            5: [expo.black, expo.white, expo.slope, expo.radius, bit(E.exposure_curve)],
            6: [lookKey, p.lookAmount, bit(E.profile_lut)],
            7: [toneKey, p.saturation, bit(E.tone_mapping)],
            8: [bit(E.rgb_tables)],
            9: [p.output, bit(E.color_space_transform)],
            10: [xferId, xferId === 3 ? p.gamma : 0, bit(E.gamma_correction)],
        };
        cache.stageKeys = cache.stageKeys || {};
        for (const pos in keys) {
            const k = JSON.stringify(keys[pos]);
            if (cache.stageKeys[pos] !== k) { r.invalidate(+pos); cache.stageKeys[pos] = k; }
        }
        return { white, cameraWhite, camToRGB, expo, curve };
    }

    /**
     * Stage descriptors, in pipeline order: [{ id, label, group, tap, available, reason, fields, toggleable, module }].
     *   group       'raw' | 'linear' | 'color' | 'output'
     *   tap         the Renderer tap that views this stage (displayTap / strip thumbnail)
     *   available   false: nothing to show for this file / mode (reason says why, e.g. binned 1/d)
     *   fields      DNG tags (names as in the DNG spec) the stage reads, for metadata panels
     *   toggleable  has an on/off module switch (Renderer.EN[module])
     *   note        optional sentence about how this file's view is made
     * `session` may be null (static list, everything available); `r` is the Renderer (for kept raw data).
     */
    function stages(s, p, r) {
        const meta = s && s.meta, st = s && s.stage2;
        const has = k => !!(meta && meta.opcodeLists[k]);
        const binned = !!(st && st.scale > 1);
        let preWhy = null;
        if (s) {
            if (s.preview) preWhy = 'raw data could not be decoded';
            else if (binned && !(r && r.pre)) preWhy = (st && st.preReason) || `binned 1/${st.scale}: the full-resolution mosaic is not kept`;
            else if (meta.isCFA === false) preWhy = 'LinearRaw: no CFA mosaic';
            else if (!r || !r.pre) preWhy = (st && st.preReason) || (s && s.preReason) || 'raw stages not kept for this image (size or device memory)';
        }
        const preOk = !s || !preWhy;
        const L1 = has(51008), L2 = has(51009), L3 = has(51022);
        // a binned image is decoded from the default crop area only, so its views before the crop are already cropped
        const cropNote = binned ? `Binned 1/${st.scale}: only the default crop area is decoded, so this view is already cropped.` : null;
        const list = [
            { id: 'raw_cfa', label: 'Raw CFA', group: 'raw', tap: 20, available: preOk, reason: preWhy,
              fields: ['CFAPattern', 'CFARepeatPatternDim', 'CFAPlaneColor', 'CFALayout', 'BitsPerSample', 'Compression', 'Predictor', 'ActiveArea', 'WhiteLevel'], toggleable: false },
            { id: 'linearized', label: 'Linearized', group: 'linear', tap: 21, available: preOk, reason: preWhy,
              fields: ['LinearizationTable', 'BlackLevel', 'BlackLevelRepeatDim', 'BlackLevelDeltaH', 'BlackLevelDeltaV', 'WhiteLevel'], toggleable: false },
            { id: 'opcode_list1', label: 'After OpcodeList1', group: 'linear', tap: 22, available: preOk && (!s || L1), reason: preWhy || (s && !L1 ? 'no OpcodeList1 in this file' : null),
              fields: ['OpcodeList1'], toggleable: false },
            { id: 'opcode_list2', label: 'After OpcodeList2', group: 'linear', tap: 23, available: preOk && (!s || L2), reason: preWhy || (s && !L2 ? 'no OpcodeList2 in this file' : null),
              fields: ['OpcodeList2'], toggleable: false },
            { id: 'demosaic', label: 'Demosaic', group: 'color', tap: Renderer.TAP_DEMOSAIC, available: true, reason: null, note: cropNote,
              fields: ['CFAPattern', 'CFARepeatPatternDim', 'CFAPlaneColor', 'CFALayout'], toggleable: false },
            { id: 'opcode_list3', label: 'After OpcodeList3', group: 'color', tap: Renderer.TAP_OL3, available: !s || L3, reason: s && !L3 ? 'no OpcodeList3 in this file' : null, note: cropNote,
              fields: ['OpcodeList3'], toggleable: false },
            { id: 'default_crop', label: 'Default crop', group: 'color', tap: 1, available: true, reason: null,
              fields: ['ActiveArea', 'DefaultCropOrigin', 'DefaultCropSize', 'DefaultScale'], toggleable: false },
            { id: 'white_balance', label: 'White balance', group: 'color', tap: Renderer.TAP_XYZ, available: true, reason: null, module: 'white_balance',
              fields: ['AsShotNeutral', 'AsShotWhiteXY', 'AnalogBalance', 'ColorMatrix1', 'ColorMatrix2', 'ColorMatrix3', 'CameraCalibration1', 'CameraCalibration2', 'CameraCalibration3',
                       'ForwardMatrix1', 'ForwardMatrix2', 'ForwardMatrix3', 'CalibrationIlluminant1', 'CalibrationIlluminant2', 'CalibrationIlluminant3', 'ReductionMatrix1', 'ReductionMatrix2'], toggleable: true },
            { id: 'xyz_to_prophoto', label: 'XYZ to ProPhoto', group: 'color', tap: 2, available: true, reason: null, fields: [], toggleable: false },
            { id: 'huesat_map', label: 'HueSatMap', group: 'color', tap: 3, available: !meta || !!meta.hueSatMap1, reason: meta && !meta.hueSatMap1 ? 'no ProfileHueSatMap in this file' : null, module: 'huesat_map',
              fields: ['ProfileHueSatMapDims', 'ProfileHueSatMapData1', 'ProfileHueSatMapData2', 'ProfileHueSatMapEncoding'], toggleable: true },
            { id: 'profile_gain_table_map', label: 'ProfileGainTableMap', group: 'color', tap: 4, available: !meta || !!meta.pgtm, reason: meta && !meta.pgtm ? 'no ProfileGainTableMap in this file' : null, module: 'profile_gain_table_map',
              fields: ['ProfileGainTableMap', 'ProfileGainTableMap2', 'BaselineExposure', 'BaselineExposureOffset'], toggleable: true },
            { id: 'exposure_curve', label: 'Exposure', group: 'color', tap: 5, available: true, reason: null, module: 'exposure_curve',
              fields: ['BaselineExposure', 'BaselineExposureOffset', 'ShadowScale', 'DefaultBlackRender', 'ColorimetricReference'], toggleable: true },
            { id: 'profile_lut', label: 'LookTable', group: 'color', tap: 6, available: !meta || !!meta.lookTable, reason: meta && !meta.lookTable ? 'no ProfileLookTable in this file' : null, module: 'profile_lut',
              fields: ['ProfileLookTableDims', 'ProfileLookTableData', 'ProfileLookTableEncoding'], toggleable: true },
            { id: 'tone_mapping', label: 'Tone curve', group: 'color', tap: 7, available: true, reason: null, module: 'tone_mapping',
              fields: ['ProfileToneCurve', 'DefaultBlackRender'], toggleable: true },
            { id: 'rgb_tables', label: 'RGBTables', group: 'color', tap: 10, available: !meta || !!meta.rgbTables, reason: meta && !meta.rgbTables ? 'no RGBTables in this file' : null, module: 'rgb_tables',
              fields: ['RGBTables'], toggleable: true },
            { id: 'color_space_transform', label: 'Color space', group: 'output', tap: 8, available: true, reason: null, module: 'color_space_transform', fields: [], toggleable: true },
            { id: 'final', label: 'Final', group: 'output', tap: 0, available: true, reason: null, module: 'gamma_correction', fields: ['Orientation'], toggleable: true },
        ];
        return list;
    }

    return { load, upload, ahdDemosaic, defaultAhdPixels, defaults, apply, autoDownsample, stages };
})();
