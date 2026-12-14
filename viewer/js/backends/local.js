/*
 * MOD-ISP backend: the browser renderer (WebGL2). Implements the Backend interface on top of
 * DNG / Pipeline / Renderer / DecodePool. The UI talks only to this object and the store.
 *
 *   id, label, capabilities            what the UI may offer
 *   surface                            the element the viewport shows (the WebGL canvas)
 *   open(src)  -> fileMeta             src: File | { url, name }
 *   render({viewStage, before, cw, ch, view}) -> { timing, fromStage }   draws into `surface`
 *   imageSize() -> [w, h]              size of the viewed stage in image pixels
 *   onThumb = (stageId, ImageData) => {}; kickThumbs(); thumbnails()
 *   probe({x, y, stage}) -> { stage, rgb, kind }, histogram({stage}) -> Uint32Array(256)
 *   validatePipeline(pipeline), exportPng(), stageTimings()
 */
(function (G) {
    'use strict';
    const MODISP = G.MODISP = G.MODISP || {};
    MODISP.backends = MODISP.backends || {};
    const U = MODISP.ui.util, SC = MODISP.ui.schema;

    // renderer descriptor id -> library stage id used everywhere in the UI
    const CANON = { raw_cfa: 'raw_cfa', linearized: 'linearization', opcode_list1: 'pre_linearization_operations', opcode_list2: 'post_linearization_operations',
                    demosaic: 'demosaic', opcode_list3: 'post_demosaic_operations', default_crop: 'default_crop', white_balance: 'white_balance',
                    xyz_to_prophoto: 'xyz_to_prophoto', huesat_map: 'hue_sat_map',
                    profile_gain_table_map: 'profile_gain_table_map', exposure_curve: 'exposure_curve', profile_lut: 'profile_lut', tone_mapping: 'tone_map',
                    rgb_tables: 'rgb_tables', color_space_transform: 'color_space_transform', final: 'orientation_flip', semantic_mask: 'semantic_mask' };
    const COMP = { raw: 1, linear: 1, color: 1, output: 1 };
    const SAT_MODULE = { name: 'saturation', label: 'Saturation', group: 'color', kind: 'insert', builtin: true, local: true, maxInstances: 1, input_space: 'prophoto', in_channels: 3,
        in_space: 'prophoto', out_space: 'same', channels: 3, after: 'tone_map', range: ['xyz_to_prophoto', 'color_space_transform'],
        doc: 'Luma-weighted saturation, applied after the tone curve.',
        params: [{ name: 'amount', label: 'Amount', default: 1, min: 0, max: 2, step: 0.05 }] };

    const COMPRESSION = { 1: 'uncompressed', 7: 'lossless JPEG', 8: 'deflate', 34892: 'lossy JPEG', 52546: 'JPEG XL' };
    const CFA_NAMES = ['R', 'G', 'B', 'C', 'M', 'Y'];

    class LocalBackend {
        constructor(store, canvas) {
            this.id = 'local';
            this.label = 'Browser';
            this.store = store;
            this.surface = canvas;
            this.renderer = new Renderer.Renderer(canvas);          // throws when WebGL2 is unavailable
            this.pool = typeof DecodePool !== 'undefined' ? DecodePool.create() : null;
            const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 700;
            this.mobile = mobile;
            const mem = navigator.deviceMemory || (mobile ? 3 : 8);
            this.autoMaxPixels = mobile ? Math.min(6e6, mem * 1.5e6) : Math.min(60e6, mem * 6e6);
            // largest textures are 16 bytes per output pixel (RGBA32F), so Direct3D bins big raws like a phone does
            this.autoMaxPixels = Math.min(this.autoMaxPixels, this.renderer.maxTexBytes / 16);
            this.renderer.prepBudget = mobile ? 0 : Math.min(160e6, this.renderer.maxTexBytes);
            this.session = null; this.params = null; this.stageList = [];
            this.thumbData = {}; this.onThumb = null; this._thumbPending = false; this.thumbMs = 0;
            this.capabilities = { stages: [], modules: [SAT_MODULE], optimise: false, gradient: false, softness: false, wizard: false, tables: true, pixelProbe: true, upload: false };
            this.lastInfo = null;
            // A GPU reset (e.g. the Windows watchdog) loses the WebGL context. Ask for it back, rebuild the renderer and
            // reload the open file; the edits live in the store, so the same picture comes back.
            this.glLost = false; this._losses = [];
            canvas.addEventListener('webglcontextlost', e => this._onContextLost(e));
            canvas.addEventListener('webglcontextrestored', () => this._onContextRestored());
        }

        // ------------------------------------------------------------------ WebGL context loss
        //   store events: 'gl:lost' { count }, 'gl:restored', 'gl:failed' { reason, message }
        _onContextLost(e) {
            if (this.glLost) return;
            this.glLost = true;
            const now = performance.now();
            this._losses = this._losses.filter(t => now - t < 120e3).concat(now);
            // Lost before the first picture had been on screen for 5 s, or a second time within two minutes: the GPU process most
            // likely crashed on our shaders and rebuilding would crash it again. Chrome closes the whole browser after a few GPU
            // crashes in a row, so give up and leave the context lost.
            if (!this._firstDraw || now - this._firstDraw < 5000 || this._losses.length >= 2) {
                this.store.emit('gl:failed', { reason: 'crash', message: 'The graphics driver stopped while the viewer was starting.' });
                return;
            }
            e.preventDefault();                                     // without this the browser never restores the context
            clearTimeout(this._restoreTimer);
            this._restoreTimer = setTimeout(() => { if (this.glLost) this.store.emit('gl:failed', { reason: 'not-restored', message: 'The browser did not give the graphics context back.' }); }, 10000);
            this.store.emit('gl:lost', { count: this._losses.length });
        }
        _onContextRestored() {
            clearTimeout(this._restoreTimer);
            const r = this.renderer;                                // rebuilt in place: hosts may keep a reference to it
            r.restore().then(() => this._afterRestore(), err => { console.error(err); this.store.emit('gl:failed', { reason: 'rebuild', message: err.message }); });
        }
        _afterRestore() {
            const r = this.renderer;
            // reset again within two minutes: use smaller GPU batches from now on
            if (this._losses.length >= 2) r.bandPixels = Math.max(1.5e5, r.bandPixels / 4);
            this.glLost = false;
            this._stale = true; this.thumbData = {};             // the session's textures went with the old context
            if (!this.file) { this.store.emit('gl:restored', {}); return; }
            // a third reset within two minutes: stop instead of looping, the visitor decides (reload)
            if (this._losses.length >= 3) { this.store.emit('gl:failed', { reason: 'repeated', message: 'The graphics driver was reset several times while rendering this image.' }); return; }
            this.reload();
        }
        /** Decode the open file again into the (rebuilt) renderer and ask the host to redraw. */
        async reload() {
            const file = this.file;
            if (!file || this.glLost) return false;
            try { await this.open(file); }
            catch (err) { console.error(err); this.store.emit('gl:failed', { reason: 'reload', message: err.message }); return false; }
            if (this.glLost) return false;
            this.store.emit('gl:restored', {});
            this.store.emit('edit:changed', { keys: ['*'], source: 'restore', final: true });
            return true;
        }

        // ------------------------------------------------------------------ open
        async open(src, opts = {}) {
            const store = this.store, loading = (step, pct, text) => store.emit('file:loading', { step, pct, text });
            // shaders compile in the background (slow on Windows): wait for them before using the renderer
            let compiled = false;
            this.renderer.ready.then(() => { compiled = true; });
            await Promise.resolve();
            if (!compiled) loading('gpu', 0.02, 'Preparing the GPU renderer (the first time can take a minute on Windows)');
            await this.renderer.ready;
            let file = src;
            if (src && src.url) {
                loading('read', 0, 'Reading ' + (src.name || 'file'));
                const name = src.name || src.url.split('/').pop();
                if (src.id) {
                    // gallery example: the one stored copy is gallery/<id>/data.js (base64 of the DNG), which a <script> loads on file:// and http alike
                    try { file = new File([U.b64ToBytes(await U.galleryData(src.id))], name); }
                    catch (e) {
                        const err = new Error(`gallery/${src.id}/data.js is missing, so ${name} cannot be opened.`);
                        err.code = 'gallery_missing';
                        throw err;
                    }
                } else {
                    const res = await fetch(src.url);
                    if (!res.ok) throw Object.assign(new Error('HTTP ' + res.status), { http: res.status });
                    file = new File([await res.blob()], name);
                }
            }
            loading('read', 0, 'Reading file (' + U.fmtBytes(file.size) + ')');
            const buf = await file.arrayBuffer();
            const head = DNG.open(buf);
            const sel = store.state.ui.resolution;
            const d = sel === 'auto' ? Pipeline.autoDownsample(head.meta, this.autoMaxPixels, this.renderer.maxTex) : +sel;
            loading('decode', 0, head.meta.compression === 52546 ? 'Decoding JPEG XL (several seconds)' : 'Decoding tiles');
            await new Promise(r => setTimeout(r, 30));
            const s = await Pipeline.load(buf, { downsample: d, pool: this.pool,
                ahdPixels: Math.min(Pipeline.defaultAhdPixels(), this.renderer.maxTexBytes / 6),      // the RGB result is one 6 B/pixel texture
                onProgress: f => loading('decode', f * 0.6, head.meta.compression === 52546 ? 'Decoding JPEG XL (several seconds)' : `Decoding ${(100 * f).toFixed(0)}%`),
                onDemosaic: f => loading('demosaic', 0.6 + f * 0.3, `Demosaicing (AHD) ${(100 * f).toFixed(0)}%`) });
            loading('upload', 0.9, 'Uploading to GPU');
            await new Promise(r => setTimeout(r, 0));
            const tu = performance.now();
            Pipeline.upload(s, this.renderer);
            const st = s.stage2;
            s.stage2 = { width: st.width, height: st.height, kind: st.kind, scale: st.scale, preReason: st.preReason, demosaic: st.demosaic };
            this.session = s;
            this._stale = false;
            this.defaults = Pipeline.defaults(s);
            this.params = Object.assign({}, this.defaults);
            this.thumbData = {};
            this.uploadMs = performance.now() - tu;
            this.file = file;
            this.renderer.thumbSize(220, 150);
            return this._fileMeta(file);
        }

        _stages() {
            const s = this.session, raw = Pipeline.stages(s, this.params, this.renderer);
            const out = [];
            for (const d of raw) {
                const id = CANON[d.id] || d.id;
                const noTag = !d.available && /^no /.test(d.reason || '');
                const prev = out.find(o => o.id === id);
                if (prev) continue;
                out.push({ id, label: SC.label(id), group: SC.group(id), tap: d.tap, local: d.id, available: d.available, viewable: d.available || noTag,
                           hasEffect: !noTag, reason: d.reason, toggleable: !!d.toggleable && id !== 'orientation_flip', module: id === 'orientation_flip' ? null : d.module || null, enabled: true, fields: d.fields,
                           note: noTag ? 'none in file' : d.note || null });
            }
            // linearized stage reads black/white level; OpcodeList1 before it in the library order
            return out;
        }

        _fileMeta(file) {
            const s = this.session, m = s.meta, st = s.stage2, p = this.defaults;
            const stages = this._stages();
            this.stageList = stages;
            const F = {};
            const put = (key, value, extra) => { F[key] = SC.field(key, Object.assign({ value }, extra)); };
            const [asX, asY] = s.asShot;
            put('white_balance.temperature', p.temperature, { editable: true });
            put('white_balance.tint', p.tint, { editable: true });
            put('white_balance.xy', [asX, asY], { editable: true });
            put('white_balance.as_shot_neutral', m.asShotNeutral ? Array.from(m.asShotNeutral) : null, { editable: false });
            const shadowsDefault = (m.colorimetricReference !== 0 || m.defaultBlackRender === 1) ? 0 : 5;
            put('exposure_curve.exposure', 0, { editable: true });
            put('exposure_curve.shadows', shadowsDefault, { editable: true });
            put('exposure_curve.baseline', `${(m.baselineExposure || 0).toFixed(2)} EV + offset ${(m.baselineExposureOffset || 0).toFixed(2)}`, {});
            const opt = (id, label) => [id, label];
            const presetOpts = kind => (typeof Presets !== 'undefined' ? Presets.list(kind) : []).map(q => [q.id, q.label]);
            put('hue_sat_map.source', 'profile', { editable: !!m.hueSatMap1, options: [opt('profile', m.hueSatMap1 ? 'From this DNG' : 'From this DNG (none)'), opt('none', 'None'), ...presetOpts('hsm')] });
            put('profile_lut.source', 'profile', { editable: true, options: [opt('profile', m.lookTable ? 'From this DNG' : 'From this DNG (none)'), opt('none', 'None'), ...presetOpts('look')] });
            put('tone_map.source', 'profile', { editable: true, options: [opt('profile', Color.curveValid(m.toneCurve) ? 'From this DNG' : 'Adobe default (ACR3)'), opt('acr3', 'Adobe default (ACR3)'),
                opt('identity', 'Linear'), ...presetOpts('curve'), opt('custom', 'Custom')] });
            const dims = t => t ? `${t.hues} × ${t.sats} × ${t.vals}` : 'none';
            put('hue_sat_map.dims', dims(m.hueSatMap1) + (m.hueSatMap1 ? ', encoding ' + (m.hueSatEncoding ? 'sRGB' : 'linear') : ''), {});
            put('profile_lut.dims', dims(m.lookTable) + (m.lookTable ? ', encoding ' + (m.lookTableEncoding ? 'sRGB' : 'linear') : ''), {});
            put('color_space_transform.output', 'srgb', { editable: true, options: Object.keys(Color.OUTPUT_SPACES).map(id => opt(id, Color.OUTPUT_SPACES[id].label)) });
            put('gamma_correction.gamma', 2.2, { editable: true, eps: -1 });
            put('linearization.black_level', Array.from(m.blackLevel || [0]), { editable: false });
            put('linearization.white_level', Array.from(m.whiteLevel || [(1 << m.bps) - 1]), { editable: false });
            const A = m.active;
            put('default_crop.active_area', [A.t, A.l, A.b, A.r], {});
            const crop = DNG.cropRect(m);
            put('default_crop.default_crop_origin', m.cropOrigin ? Array.from(m.cropOrigin) : [crop.x, crop.y], {});
            put('default_crop.default_crop_size', m.cropSize ? Array.from(m.cropSize) : [crop.w, crop.h], {});
            put('default_crop.default_scale', Array.from(m.defaultScale), {});
            const rep = m.cfaRepeat || [2, 2];
            const pat = !m.isCFA ? 'LinearRaw (no CFA)' : !m.cfaPattern ? '-' : m.cfaPattern.length <= 4 ? Array.from(m.cfaPattern).map(c => CFA_NAMES[c] || '?').join('')
                : (rep[0] === 6 && rep[1] === 6 ? 'X-Trans' : 'Mosaic') + ` (${rep[0]} × ${rep[1]})`;
            put('raw_cfa.cfa_pattern', pat, {});
            put('raw_cfa.bits', `${m.bps}-bit${m.sampleFormat === 3 ? ' float' : ''}`, {});
            put('raw_cfa.compression', COMPRESSION[m.compression] || String(m.compression), {});
            put('raw_cfa.size', `${m.width} × ${m.height}`, {});
            put('demosaic.cfa_pattern', pat, {});
            const dm = st.demosaic;
            put('demosaic.algorithm', dm === 'ahd' ? 'AHD' : dm === 'bilinear-size' ? 'Bilinear (DNG SDK; image too large for AHD on this device)' : dm === 'bilinear-failed' ? 'Bilinear (DNG SDK; AHD failed)'
                : !m.isCFA ? 'None (already RGB)' : st.scale > 1 ? 'None (binned to RGB)' : 'Bilinear (DNG SDK)', {});
            put('orientation_flip.orientation', `${m.orientation} (EXIF)`, {});
            const parse = k => m.opcodeLists[k] ? Opcodes.parse(m.opcodeLists[k]) : [];
            const ops = { 1: parse(51008), 2: parse(51009), 3: parse(51022) };
            const opcodes = {};
            for (const n of [1, 2, 3]) opcodes[n] = ops[n].map(o => ({ name: o.name, optional: !!o.optional, applied: !((s.warnings || []).some(w => w.list === n && w.id === o.id)), params: o.params || null }));
            const aw = A.r - A.l, ah = A.b - A.t;
            const hasFor = id => id === 'profile_gain_table_map' ? !!m.pgtm : id === 'rgb_tables' ? !!m.rgbTables : id === 'hue_sat_map' ? !!m.hueSatMap1 : id === 'profile_lut' ? !!m.lookTable : true;
            for (const stg of stages) stg.hasEffect = stg.hasEffect && hasFor(stg.id);
            const toneFile = this._toneSamples(1024);
            return {
                name: file.name, model: `${m.make} ${m.model}`.trim() || m.uniqueModel, size: `${aw} × ${ah}`, dngVersion: m.dngVersion,
                bytes: file.size, stages, fields: F, opcodes, warnings: s.warnings || [], preview: s.preview || null,
                luts: { hsm1: m.hueSatMap1, hsm2: m.hueSatMap2, look: m.lookTable, toneCurve: toneFile, gHsm: Color.hueSatWeight(s.asShot, m),
                        encodings: { hsm: m.hueSatEncoding, look: m.lookTableEncoding } },
                info: { rendered: `${st.width} × ${st.height}${st.scale > 1 ? ` (1/${st.scale} binned)` : ''}`, scale: st.scale, profile: m.profileName || '-', decodeMs: s.timing.decode,
                        raw: `${m.width} × ${m.height}, ${pat}, ${m.bps}-bit, ${COMPRESSION[m.compression] || m.compression}` },
                rgbt: m.rgbTables ? { tables: m.rgbTables.tables.length, sequential: !!m.rgbTables.sequential,
                    names: m.rgbTables.tables.map(t => `${t.name || 'background'} (${t.divisions}³)`),
                    detail: m.rgbTables.tables.map(t => ({ name: t.name || '', divisions: t.divisions, gamma: t.gamma, primaries: t.primaries, gamutExtend: t.gamutExtend, samples: t.samples,
                        mask: s.maskImages && t.name && s.maskImages[t.name] ? s.maskImages[t.name] : null })) } : null,
                pgtm: m.pgtm ? `${m.pgtm.pointsV} × ${m.pgtm.pointsH} × ${m.pgtm.pointsN}` : null,
                illuminants: this._illuminants(m, s),
                baselines: null,
            };
        }

        _illuminants(m, s) {
            const out = [];
            try {
                const ILL = { 17: 'A', 21: 'D65', 20: 'D55', 23: 'D50', 22: 'D75' };
                for (const [i, code] of [[1, m.calibrationIlluminant1], [2, m.calibrationIlluminant2]]) {
                    if (code == null) continue;
                    const xy = Color.tempTintToXY(code === 17 ? 2856 : code === 21 ? 6504 : code === 20 ? 5503 : code === 23 ? 5003 : code === 22 ? 7504 : 5000, 0);
                    out.push({ xy, label: 'Illum. ' + i + (ILL[code] ? ' (' + ILL[code] + ')' : '') });
                }
            } catch (e) { /* diagram simply omits the markers */ }
            return out;
        }

        /** The profile's tone curve as N samples over [0,1] (what the tone curve editor edits). */
        _toneSamples(n) { return Color.toneTable(Color.profileCurve(this.session.meta), 0, n - 1); }

        // ------------------------------------------------------------------ edits -> renderer parameters
        paramsFor(edits) {
            const s = this.session, d = this.defaults, p = Object.assign({}, d);
            if (!edits) return p;
            const E = edits.params;
            if ('white_balance.xy' in E) {
                const [t, ti] = Color.xyToTempTint(E['white_balance.xy']);
                p.wbMode = 'xy'; p.whiteXY = E['white_balance.xy'].slice(); p.temperature = t; p.tint = ti;     // the diagram's xy is used as is
            }
            if ('white_balance.temperature' in E) { p.wbMode = 'custom'; p.temperature = E['white_balance.temperature']; }
            if ('white_balance.tint' in E) { p.wbMode = 'custom'; p.tint = E['white_balance.tint']; }
            if ('exposure_curve.exposure' in E) p.exposure = E['exposure_curve.exposure'];
            if ('exposure_curve.shadows' in E) p.shadows = E['exposure_curve.shadows'];
            if ('hue_sat_map.source' in E) p.hsm = E['hue_sat_map.source'];
            if ('profile_lut.source' in E) p.look = E['profile_lut.source'];
            if ('tone_map.source' in E) p.tone = E['tone_map.source'];
            if ('color_space_transform.output' in E) p.output = E['color_space_transform.output'];
            p.gammaMode = 'gamma_correction.gamma' in E ? 'power' : 'space';
            if ('gamma_correction.gamma' in E) p.gamma = E['gamma_correction.gamma'];
            const T = edits.tables;
            if (T.hue_sat_map) { const t = T.hue_sat_map; p.hsmEdit = { d1: t.d1 || null, d2: t.d2 || null, ver: t.ver }; }
            if (T.profile_lut) p.lookEdit = { d: T.profile_lut.d, ver: T.profile_lut.ver };
            if (T.tone_map && T.tone_map.curve) {
                const c = T.tone_map.curve, pts = new Array(c.length * 2);
                for (let i = 0; i < c.length; i++) { pts[2 * i] = i / (c.length - 1); pts[2 * i + 1] = Math.min(1, Math.max(0, c[i])); }
                p.tone = 'custom'; p.toneCustom = pts;
            }
            let enable = p.enable;
            for (const st of this.stageList) {
                if (!st.module) continue;
                const o = edits.stages[st.id];
                if (o && o.enabled === false) enable &= ~Renderer.EN[st.module];
            }
            p.enable = enable;
            const sat = edits.pipeline.inserted.find(mm => mm.module === 'saturation');
            if (sat && !(edits.stages[sat.id] && edits.stages[sat.id].enabled === false) && !edits.pipeline.removed.includes(sat.id)) { const v = sat.params && (sat.params.amount != null ? sat.params.amount : Object.values(sat.params)[0]); if (typeof v === 'number') p.saturation = v; }
            return p;
        }

        /** Temperature / tint shown for a white point set in the diagram. */
        derived(key, edits) {
            if (edits.params['white_balance.xy'] && (key === 'white_balance.temperature' || key === 'white_balance.tint')) {
                const [t, ti] = Color.xyToTempTint(edits.params['white_balance.xy']);
                return key === 'white_balance.temperature' ? Math.round(t) : Math.round(ti);
            }
            return undefined;
        }

        /** The white point (xy) the renderer uses for these edits. */
        whiteFor(edits) {
            const p = this.paramsFor(edits);
            return p.wbMode === 'as_shot' ? this.session.asShot.slice() : p.wbMode === 'xy' ? p.whiteXY.slice() : Color.tempTintToXY(p.temperature, p.tint);
        }
        /** HueSatMap 1/2 blend for these edits: the same Color.hueSatBlend call the renderer makes (Pipeline.apply). */
        blendInfo(edits) { return Color.hueSatBlend(this.whiteFor(edits), this.session.meta); }
        /** Exposure terms of the renderer for these edits: { total, baselineRender, black, white } (EV and ramp ends). */
        exposureInfo(edits) { const p = this.paramsFor(edits); return Color.exposureParams(this.session.meta, p.exposure, p.shadows); }
        /**
         * Histogram of the tone curve's input: the image after the exposure ramp and the LookTable (stage tap 6), linear
         * ProPhoto RGB, all three channels pooled, `bins` bins over [0, 1]. Returns { counts: Float32Array, n, clippedHigh }.
         */
        toneHistogram(bins = 128) {
            if (!this.hasImage) return null;
            const r = this.renderer;
            Pipeline.apply(this.session, r, this.paramsFor(this.store.state.edits));
            const [ow, oh] = r.outputSize(6), W = Math.min(ow, 384), H = Math.max(1, Math.round(W * oh / ow));
            const px = r.readTapGrid(6, W, H), counts = new Float32Array(bins);
            let hi = 0;
            for (let i = 0; i < px.length; i++) { const v = px[i]; if (v >= 0.9999) hi++; counts[Math.min(bins - 1, Math.max(0, Math.floor(v * bins)))]++; }
            return { counts, n: px.length, clippedHigh: hi / px.length };
        }

        /** The tone curve in effect (edit, preset or the file's) as n samples, for the section preview. */
        toneCurveFor(edits, n) {
            const m = this.session.meta, T = edits.tables.tone_map;
            if (T && T.curve) { const o = new Float32Array(n), c = T.curve; for (let i = 0; i < n; i++) o[i] = c[Math.round(i / (n - 1) * (c.length - 1))]; return o; }
            const src = edits.params['tone_map.source'] || 'profile';
            let curve = src === 'profile' ? Color.profileCurve(m) : (src === 'acr3' || src === 'identity') ? src : ((typeof Presets !== 'undefined' && Presets.curve(src)) || Color.profileCurve(m));
            return Color.toneTable(curve, 0, n - 1);
        }

        // ------------------------------------------------------------------ render
        get hasImage() { return !!this.session && !this.glLost && !this._stale; }
        /** Whether a stage is viewed oriented: the orientation stage always, the others when the display option asks for it. */
        setView(stage, orientUncorrected) { this._viewStage = stage; if (this.renderer) this.renderer.orientView = stage === 'orientation_flip' || orientUncorrected !== false; }
        stageTap(id) {
            const fused = SC.FUSED[id], legacy = SC.LEGACY[id];      // library stages the renderer fuses into a neighboring pass (gamma)
            if (fused) id = fused[0]; else if (legacy && !this.stageList.some(x => x.id === id)) id = legacy;
            const st = this.stageList.find(x => x.id === id);
            if (st) return st.tap;
            return this.stageList.find(x => x.id === 'tone_map').tap;          // an inserted module (saturation) is viewed at the tone stage
        }
        /** Size of the stage given to setView (the views before the default crop are larger than the crop). */
        imageSize() { return this.session ? this.renderer.outputSize(this._viewStage ? this.stageTap(this._viewStage) : undefined) : [1, 1]; }

        render(req) {
            if (!this.hasImage) return Promise.resolve({ timing: null });
            const t0 = performance.now(), r = this.renderer;
            const edits = req.before ? null : this.store.state.edits;
            this.params = this.paramsFor(edits);
            const info = Pipeline.apply(this.session, r, this.params);
            this.lastInfo = info;
            this.setView(req.viewStage, req.orientUncorrected);
            r.displayTap = this.stageTap(req.viewStage);
            r.viewGamma = req.viewGamma !== false;
            r.thumbOrient = req.orientUncorrected !== false;
            r.cfaColor = !!req.cfaColor;
            const start = r.draw(req.cw, req.ch, req.view);
            if (!this._firstDraw) this._firstDraw = performance.now();
            if (r.syncTiming) r.gl.finish();
            const ms = performance.now() - t0;
            const st = r.stats || { start: 0, filled: [] };
            return Promise.resolve({ timing: { total: ms, fromStage: st.start, label: `from cached stage ${st.start}`, parts: { render: ms, strip: this.thumbMs } }, fromStage: start });
        }

        // ------------------------------------------------------------------ thumbnails
        /** Taps whose thumbnails the strip needs; the oriented final image is a tap of its own while the others are unoriented. */
        _thumbTaps() {
            const t = this.stageList.filter(s => s.viewable).map(s => s.tap);
            if (this._finalApart()) t.push(Renderer.TAP_FINAL_O);
            return t;
        }
        _finalApart() { const r = this.renderer; return !!r && r.thumbOrient === false && (r.orient || 1) !== 1; }
        /**
         * Stage ids a finished thumbnail of `tap` stands for. The gamma stage (fused into the final pass) always gets its own
         * entry: the final image oriented, or unoriented when the stages before orientation are shown unoriented.
         */
        thumbIds(tap) {
            if (tap === Renderer.TAP_FINAL_O) return ['orientation_flip'];
            if (tap === 0) return this._finalApart() ? ['gamma_correction'] : ['orientation_flip', 'gamma_correction'];
            const st = this.stageList.find(s => s.tap === tap);
            return st ? [st.id] : [];
        }
        /**
         * Library stages that change nothing for this file with the current settings: { id: reason }. Decided from the decoded
         * metadata and the renderer parameters (a preset table chosen for a file without one makes that stage active).
         */
        noOpStages() {
            const s = this.session; if (!s) return {};
            const m = s.meta, p = this.params || this.defaults || {}, out = {};
            const n = s._opCount || (s._opCount = {});
            const ops = k => { if (!(k in n)) { try { n[k] = m.opcodeLists[k] ? Opcodes.parse(m.opcodeLists[k]).length : 0; } catch (e) { n[k] = 1; } } return n[k]; };
            if (!ops(51008)) out.pre_linearization_operations = 'no OpcodeList1';
            const maxV = m.sampleFormat === 3 ? 1 : Math.pow(2, m.bps) - 1, wl = m.whiteLevel ? Array.from(m.whiteLevel) : [maxV];
            const zero = a => !a || Array.from(a).every(v => !v);
            if (!m.linearizationTable && zero(m.blackLevel) && zero(m.blackDeltaH) && zero(m.blackDeltaV) && wl.every(v => v === maxV)) out.linearization = 'no LinearizationTable, zero black level, full-range white level';
            if (!ops(51009)) out.post_linearization_operations = 'no OpcodeList2';
            if (m.isCFA === false) out.demosaic = 'LinearRaw, no CFA mosaic';
            if (!ops(51022)) out.post_demosaic_operations = 'no OpcodeList3';
            const A = m.active, aw = A.r - A.l, ah = A.b - A.t, c = DNG.cropRect(m), ds = m.defaultScale || [1, 1];
            if (c.x === 0 && c.y === 0 && c.w === aw && c.h === ah && +ds[0] === 1 && +ds[1] === 1) out.default_crop = 'default crop covers the whole active area';
            if (!m.hueSatMap1 && (p.hsm || 'profile') === 'profile') out.hue_sat_map = 'no ProfileHueSatMap';
            if (!m.pgtm) out.profile_gain_table_map = 'no ProfileGainTableMap';
            if (!m.lookTable && (p.look || 'profile') === 'profile') out.profile_lut = 'no ProfileLookTable';
            if (!m.rgbTables) out.rgb_tables = 'no RGBTables';
            if ((m.orientation || 1) === 1) out.orientation_flip = 'Orientation is 1 (upright)';
            return out;
        }
        kickThumbs() {
            if (!this.hasImage || this._thumbPending) return;
            this._thumbPending = true;
            requestAnimationFrame(() => this._thumbPump());
        }
        _thumbPump() {
            this._thumbPending = false;
            if (!this.hasImage) return;
            const r = this.renderer, taps = this._thumbTaps(), t0 = performance.now();
            for (const th of r.thumbStep(taps, 2)) {
                for (const id of this.thumbIds(th.tap)) {
                    this.thumbData[id] = th.data;
                    if (this.onThumb) this.onThumb(id, th.data);
                }
            }
            this.thumbMs = performance.now() - t0;
            if (r.thumbBusy(taps)) this.kickThumbs();
            else if (this.onThumbsIdle) this.onThumbsIdle();
        }
        thumbnails() {
            this.kickThumbs();
            return new Promise(res => { this.onThumbsIdle = () => { this.onThumbsIdle = null; res(new Map(Object.entries(this.thumbData))); }; });
        }

        // ------------------------------------------------------------------ pixels
        probe({ x, y, stage }) {
            if (!this.hasImage) return Promise.resolve(null);
            const r = this.renderer, [w, h] = r.outputSize();
            x = Math.min(w - 1, Math.max(0, Math.floor(x))); y = Math.min(h - 1, Math.max(0, Math.floor(y)));
            const tap = this.stageTap(stage), pre = tap >= 20 && tap <= 23;
            const rgb = r.readPixel(tap, x, y), fin = r.readPixel(0, x, y);
            let kind = 'linear';
            if (pre) kind = 'mosaic';
            else if (stage === 'orientation_flip' || stage === 'gamma_correction') kind = 'display';
            const to8 = v => Math.round(Math.min(1, Math.max(0, v)) * 255);
            return Promise.resolve({ x, y, stage, kind, rgb, final8: fin.map(to8), display: kind === 'display' });
        }
        histogram({ stage }) {
            const own = this.stageList.find(q => q.tap === this.stageTap(stage)), data = (own && this.thumbData[own.id]) || this.thumbData[stage] || this.thumbData.orientation_flip;
            const bins = new Uint32Array(256);
            if (!data) return Promise.resolve(bins);
            const px = data.data;
            for (let i = 0; i < px.length; i += 4) bins[Math.round((0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]))]++;
            return Promise.resolve(bins);
        }

        // ------------------------------------------------------------------ pipeline structure
        validatePipeline(pipeline) {
            const reasons = [];
            for (const m of pipeline.inserted || []) {
                const mod = this.capabilities.modules.find(q => q.name === m.module);
                if (!mod) reasons.push({ id: m.id, reason: `${m.module} is not available in the browser` });
            }
            return Promise.resolve({ ok: !reasons.length, reasons });
        }
        /** Which slots accept `module`. */
        checkInsert(module) {
            const mod = this.capabilities.modules.find(q => q.name === module);
            const ids = this.stageList.map(s => s.id), a = ids.indexOf('xyz_to_prophoto'), b = ids.indexOf('color_space_transform');
            return Promise.resolve({ slots: ids.map((id, i) => ({ position: i + 1, after: id, ok: !!mod && i >= a && i < b,
                reasons: !mod ? ['Not available in the browser'] : (i >= a && i < b ? [] : [`${mod.label} works on linear ProPhoto RGB: place it between XYZ to ProPhoto and Output space.`]) })) });
        }

        // ------------------------------------------------------------------ export
        async exportPng(opts = {}) {
            if (!this.hasImage) throw new Error('the graphics context was lost, try again in a moment');
            const r = this.renderer, [ow, oh] = r.outputSize(0);
            const out = new OffscreenCanvas(ow, oh), ctx = out.getContext('2d'), band = 512;
            const p = this.paramsFor(opts.before ? null : this.store.state.edits);
            Pipeline.apply(this.session, r, p);
            r.displayTap = 0;
            for (let y0 = 0; y0 < oh; y0 += band) {
                const rows = Math.min(band, oh - y0);
                ctx.putImageData(new ImageData(r.readFinal8(y0, rows), ow, rows), 0, y0);
            }
            return out.convertToBlob({ type: 'image/png' });
        }

        close() { this.session = null; }
    }

    MODISP.backends.createLocal = (store, canvas) => new LocalBackend(store, canvas);
    MODISP.backends.CANON = CANON;
})(window);
