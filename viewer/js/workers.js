/*
 * MOD-ISP: decode worker pool.
 *
 * The workers run ModispDecoders + ModispOpcodesLib + ModispDNGLib + ModispAHD (their factory sources, joined into a
 * Blob URL, so this also works from file://), and, for JPEG XL files, the jxl-oxide factory
 * (self.JxlOxideFactory, js/jxl/jxl-oxide.js), evaluated from its source text on the first JPEG XL file.
 *
 * Messages (everything big travels as a transferable typed array):
 *   init    the image metadata + options, once per file (builds the per-image context)
 *   seg     one segment's bytes -> its linearized stage-2 tile (or bin sums, raw / linearized planes)
 *   norm    binned sums of a band of output rows -> the normalized uint16 rows
 *   repair  full-resolution CFA + bad-pixel positions -> the repaired CFA
 *   ahd     a band of CFA rows (with its halo) -> the band's AHD-demosaiced RGB (js/demosaic.js, ModispAHD)
 */
const DecodePool = (function () {
    'use strict';

    function source() {
        return [ModispDecoders, ModispOpcodesLib, ModispDNGLib, ModispAHD].map(f => f.toString()).join('\n') + `
const D = ModispDecoders(), Opcodes = ModispOpcodesLib(), L = ModispDNGLib(D, Opcodes), AHD = ModispAHD();
let ctx = null;
onmessage = async e => {
    const m = e.data;
    if (m.op === 'init') {
        try {
            if (m.jxlSrc && !self.JxlOxide) self.JxlOxide = (0, eval)('(' + m.jxlSrc + ')')();
            ctx = L.makeContext(m.meta, m.opts);
            postMessage({ id: m.id, res: true });
        } catch (err) { postMessage({ id: m.id, error: String((err && err.message) || err) }); }
        return;
    }
    try {
        if (m.op === 'norm') {
            const out = L.normalizeBins(ctx, m.sums, m.oy0, m.rows);
            postMessage({ id: m.id, res: out }, [out.buffer]);
        } else if (m.op === 'ahd') {
            const out = AHD.band(m.src, m.W, m.H, m.y0, m.y1, m.r0, m.pat, m.gains, m.isFloat);
            postMessage({ id: m.id, res: out }, [out.buffer]);
        } else if (m.op === 'repair') {
            const out = L.repairStage2(ctx, m.data, m.bad);
            postMessage({ id: m.id, res: out }, [out.buffer]);
        } else {
            const res = await L.processSegment(ctx, m.seg, m.bytes);
            const tr = [];
            if (res) {
                tr.push((res.data || res.sums).buffer);
                if (res.bad) tr.push(res.bad.buffer);
                if (res.raw) tr.push(res.raw.buffer, res.lin.buffer);
                if (res.rs) tr.push(res.rs.buffer, res.ls.buffer);
                if (res.raw1) tr.push(res.raw1.buffer);
                if (res.rs0) tr.push(res.rs0.buffer);
            }
            postMessage({ id: m.id, res }, tr);
        }
    } catch (err) { postMessage({ id: m.id, error: String((err && err.message) || err) }); }
};`;
    }

    // what a worker needs of the metadata: everything except the big profile tables
    const HEAVY = ['hueSatMap1', 'hueSatMap2', 'lookTable', 'rgbTables', 'pgtm', 'toneCurve'];
    function slimMeta(meta) {
        const m = {};
        for (const k in meta) if (!HEAVY.includes(k)) m[k] = meta[k];
        return m;
    }

    class Pool {
        constructor(n) {
            this.url = URL.createObjectURL(new Blob([source()], { type: 'text/javascript' }));
            this.size = n;
            this.nextId = 1;
            this.pending = new Map();                 // message id -> { resolve, reject, worker }
            this.load = new Array(n).fill(0);          // messages in flight per worker
            this.jxl = new Array(n).fill(false);       // JPEG XL decoder shipped to this worker
            this.workers = Array.from({ length: n }, (_, i) => {
                const w = new Worker(this.url);
                w.onmessage = e => {
                    const m = e.data, p = this.pending.get(m.id);
                    if (!p) return;
                    this.pending.delete(m.id);
                    this.load[i]--;
                    if (m.error) p.reject(new Error(m.error)); else p.resolve(m.res);
                };
                w.onerror = e => {
                    const err = new Error(e.message || 'decode worker failed');
                    for (const [id, p] of this.pending) if (p.worker === i) { this.pending.delete(id); p.reject(err); }
                    this.load[i] = 0;
                };
                return w;
            });
        }

        _post(i, msg, transfer) {
            const id = this.nextId++;
            this.load[i]++;
            return new Promise((resolve, reject) => {
                this.pending.set(id, { resolve, reject, worker: i });
                this.workers[i].postMessage({ ...msg, id }, transfer || []);
            });
        }

        /** Run one message on the least busy worker; resolves with the worker's result. */
        exec(msg, transfer) {
            let best = 0;
            for (let i = 1; i < this.size; i++) if (this.load[i] < this.load[best]) best = i;
            return this._post(best, msg, transfer);
        }

        /** Process `segs` on the workers; onResult(res) for each (any order). */
        async run(meta, opts, segs, bytesOf, onResult) {
            const slim = slimMeta(meta);
            const jxlSrc = meta.compression === 52546 && self.JxlOxideFactory ? self.JxlOxideFactory.toString() : null;
            await Promise.all(this.workers.map((_, i) => {
                const withJxl = jxlSrc && !this.jxl[i];
                if (withJxl) this.jxl[i] = true;
                return this._post(i, { op: 'init', meta: slim, opts, jxlSrc: withJxl ? jxlSrc : null });
            }));
            let next = 0, failed = null, active = 0;
            await new Promise(resolve => {
                const pump = () => {
                    // up to two segments in flight per worker, each sent to the least busy one
                    while (!failed && next < segs.length && active < this.size * 2) {
                        const seg = segs[next++];
                        const bytes = bytesOf(seg).slice();          // copy: only this tile travels
                        active++;
                        this.exec({ op: 'seg', seg, bytes }, [bytes.buffer]).then(res => { onResult(res); }, e => { failed = failed || e; })
                            .then(() => { active--; pump(); });
                    }
                    if (!active && (failed || next >= segs.length)) resolve();
                };
                pump();
            });
            if (failed) throw failed;
        }
    }

    /** A pool sized to the device, or null if workers are unavailable. */
    function create() {
        try {
            if (typeof Worker === 'undefined' || typeof Blob === 'undefined') return null;
            const n = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
            return new Pool(n);
        } catch (e) { return null; }
    }

    return { create };
})();
