/*
 * MOD-ISP UI: the single store.
 *
 *   store.state            the one state object
 *   store.set(patch)       shallow-merge into top-level keys; `ui`, `backend`, `zoom`, `timing`, `soft` merge one level deeper
 *   store.edit(key, v)     set a parameter override; deleting it when v equals the file value ("modified" == "differs from file")
 *   store.editTable(id,v)  table override (null clears)
 *   store.setStage(id, on) stage on/off override
 *   store.reset(scope, k)  'field' (keys) | 'section' (stage id) | 'all'
 *   store.dispatch(n, p)   emit a named event (alias of emit)
 *   store.on(n, fn)        subscribe, returns an unsubscribe function
 *   store.undo()/redo()    snapshots of `edits`, depth 100, drags coalesced
 *   Control display value:  store.value(key) = edits.params[key] ?? fileMeta.fields[key].value
 */
(function (G) {
    'use strict';
    const MODISP = G.MODISP = G.MODISP || {};
    MODISP.ui = MODISP.ui || {};
    const MERGE = new Set(['ui', 'backend', 'zoom', 'timing', 'soft', 'busy']);

    const emptyEdits = () => ({ params: {}, tables: {}, stages: {}, pipeline: { inserted: [], removed: [], order: [] } });
    const snap = e => ({ params: Object.assign({}, e.params), tables: Object.assign({}, e.tables), stages: JSON.parse(JSON.stringify(e.stages)),
                         pipeline: JSON.parse(JSON.stringify(e.pipeline)) });

    function create() {
        const handlers = new Map();
        const undoStack = [], redoStack = [];
        let lastEditKey = null, lastEditAt = 0;
        const S = {
            fileMeta: null,
            edits: emptyEdits(),
            backend: { mode: 'local', status: 'ready', address: null, capabilities: { stages: [], modules: [], optimise: false, gradient: false, softness: false, wizard: false }, skipped: [] },
            viewStage: 'orientation_flip',
            zoom: { mode: 'fit', scale: 1, cx: 0, cy: 0 },
            ui: { theme: 'dark', panelTab: 'metadata', panelOpen: true, stripOpen: true, pipelineEditorOpen: false, compare: { mode: 'off', baseline: null },
                  inspector: { on: true, pinned: null }, before: false, beforeLock: false, tour: { step: 0, active: false }, editors: { openId: null, pinned: false },
                  selection: null, hist: false, viewGamma: true, orientUncorrected: true, cfaColor: false, fullscreen: false, resolution: 'auto' },
            busy: null,
            timing: { total: 0, fromStage: null, parts: {}, label: '' },
            soft: { on: false, value: 0.3 },
        };
        const api = { state: S };

        api.on = (name, fn) => { if (!handlers.has(name)) handlers.set(name, new Set()); handlers.get(name).add(fn); return () => handlers.get(name).delete(fn); };
        api.emit = api.dispatch = (name, payload) => {
            const hs = handlers.get(name);
            if (hs) for (const fn of [...hs]) { try { fn(payload || {}); } catch (e) { console.error('store handler', name, e); } }
        };
        api.set = patch => {
            const keys = [];
            for (const k in patch) {
                const v = patch[k];
                if (MERGE.has(k) && v && S[k] && typeof v === 'object' && !Array.isArray(v)) {
                    for (const kk in v) S[k][kk] = v[kk];
                } else S[k] = v;
                keys.push(k);
            }
            api.emit('change', { keys, patch });
            for (const k of keys) api.emit('change:' + k, { patch: patch[k] });
        };

        // ---- file values and edits -------------------------------------------------------------
        api.field = key => S.fileMeta && S.fileMeta.fields[key];
        api.fileValue = key => { const f = api.field(key); return f ? f.value : undefined; };
        api.value = key => key in S.edits.params ? S.edits.params[key] : api.fileValue(key);
        api.isModified = key => key in S.edits.params;
        const same = (a, b, eps) => {
            if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i], eps));
            if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= eps;
            return a === b;
        };
        function history(key, final) {
            const now = performance.now();
            const coalesce = key && key === lastEditKey && now - lastEditAt < 600;
            lastEditKey = key; lastEditAt = now;
            if (!coalesce) { undoStack.push(snap(S.edits)); if (undoStack.length > 100) undoStack.shift(); redoStack.length = 0; }
            if (final) lastEditKey = null;
        }
        api.edit = (key, value, opts = {}) => {
            const f = api.field(key);
            const eps = f && f.eps != null ? f.eps : 1e-6;
            const fileV = f ? f.value : undefined;
            history(key, opts.final);
            if (f && fileV !== undefined && same(value, fileV, eps)) delete S.edits.params[key];
            else S.edits.params[key] = value;
            for (const k of opts.drop || []) delete S.edits.params[k];                // related overrides superseded by this edit
            for (const k in opts.also || {}) {
                const ff = api.field(k), e2 = ff && ff.eps != null ? ff.eps : 1e-6;
                if (ff && same(opts.also[k], ff.value, e2)) delete S.edits.params[k]; else S.edits.params[k] = opts.also[k];
            }
            api.emit('edit:changed', { keys: [key].concat(opts.drop || [], Object.keys(opts.also || {})), source: opts.source || 'ui', final: !!opts.final });
        };
        api.editTable = (id, value, opts = {}) => {
            history('table:' + id, opts.final);
            if (value == null) delete S.edits.tables[id]; else S.edits.tables[id] = value;
            api.emit('edit:changed', { keys: ['table:' + id], source: opts.source || 'ui', final: !!opts.final });
        };
        api.setStage = (id, enabled, opts = {}) => {
            history('stage:' + id, true);
            const st = S.fileMeta && S.fileMeta.stages.find(s => s.id === id);
            if (enabled === (st ? st.enabled !== false : true)) delete S.edits.stages[id];
            else S.edits.stages[id] = { enabled };
            api.emit('stage:toggled', { id, enabled });
            api.emit('edit:changed', { keys: ['stage:' + id], source: opts.source || 'ui', final: true });
        };
        api.stageEnabled = id => {
            const o = S.edits.stages[id];
            if (o && o.enabled !== undefined) return o.enabled;
            const st = S.fileMeta && S.fileMeta.stages.find(s => s.id === id);
            return st ? st.enabled !== false : true;
        };
        /** Keys (params, tables, stage override) belonging to a stage. */
        api.stageKeys = id => {
            const keys = Object.keys(S.edits.params).filter(k => k.startsWith(id + '.'));
            if (id in S.edits.tables) keys.push('table:' + id);
            if (id in S.edits.stages) keys.push('stage:' + id);
            for (const m of S.edits.pipeline.inserted) if (m.id === id) keys.push('module:' + id);
            return keys;
        };
        api.modifiedKeys = () => Object.keys(S.edits.params).concat(Object.keys(S.edits.tables).map(k => 'table:' + k),
            Object.keys(S.edits.stages).map(k => 'stage:' + k));
        api.modifiedCount = () => api.modifiedKeys().length + S.edits.pipeline.inserted.length + S.edits.pipeline.removed.length;
        api.stageModified = id => api.stageKeys(id).length > 0;
        api.reset = (scope, arg, opts = {}) => {
            let keys;
            if (scope === 'field') keys = [].concat(arg);
            else if (scope === 'section') keys = api.stageKeys(arg);
            else keys = api.modifiedKeys();
            if (!keys.length && !(scope === 'all' && api.modifiedCount())) return 0;
            history(null, true);
            for (const k of keys) {
                if (k.startsWith('table:')) delete S.edits.tables[k.slice(6)];
                else if (k.startsWith('stage:')) delete S.edits.stages[k.slice(6)];
                else if (k.startsWith('module:')) S.edits.pipeline.inserted = S.edits.pipeline.inserted.filter(m => m.id !== k.slice(7));
                else delete S.edits.params[k];
            }
            if (scope === 'all') S.edits = Object.assign(emptyEdits(), { params: {}, tables: {}, stages: {} });
            api.emit('edit:reset', { scope, keys });
            api.emit('edit:changed', { keys, source: 'reset', final: true });
            return keys.length;
        };
        api.clearEdits = () => { S.edits = emptyEdits(); undoStack.length = 0; redoStack.length = 0; api.emit('edit:changed', { keys: ['*'], source: 'clear', final: true }); };

        /** Pipeline structure changes (used by the pipeline editor): fn mutates a draft of edits.pipeline. */
        api.editPipeline = (fn, info = {}) => {
            history(null, true);
            fn(S.edits.pipeline);
            api.emit('pipeline:changed', Object.assign({ op: 'edit' }, info));
            api.emit('edit:changed', { keys: ['pipeline'], source: 'pipeline', final: true });
        };

        api.undo = () => {
            if (!undoStack.length) return false;
            redoStack.push(snap(S.edits)); S.edits = undoStack.pop(); lastEditKey = null;
            api.emit('edit:changed', { keys: ['*'], source: 'undo', final: true }); api.emit('pipeline:changed', { op: 'undo' }); return true;
        };
        api.redo = () => {
            if (!redoStack.length) return false;
            undoStack.push(snap(S.edits)); S.edits = redoStack.pop(); lastEditKey = null;
            api.emit('edit:changed', { keys: ['*'], source: 'redo', final: true }); api.emit('pipeline:changed', { op: 'redo' }); return true;
        };
        api.canUndo = () => undoStack.length > 0;
        api.canRedo = () => redoStack.length > 0;

        api.selectStage = (id, source) => {
            const SC = MODISP.ui.schema; if (SC && SC.LEGACY && SC.LEGACY[id]) id = SC.LEGACY[id];     // panel sections still use renderer ids (raw_cfa, final)
            if (S.viewStage === id && source !== 'panel') { return; }
            S.viewStage = id;
            api.emit('stage:selected', { id, source: source || 'ui' });
        };
        return api;
    }
    MODISP.ui.createStore = create;
    MODISP.store = create();
})(window);
