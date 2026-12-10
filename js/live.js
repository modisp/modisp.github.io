/* Wrapper around the editor's WebGL2 port. The viewer scripts are loaded unchanged from VIEWER_BASE
   the first time a live mode opens. */
(function () {
  'use strict';
  var NS = window.MODISP = window.MODISP || {};

  // Where the viewer lives: "viewerBase" in content/site.json, a folder next to the page.
  var VIEWER_BASE = (window.MODISP_SITE && window.MODISP_SITE.viewerBase) || 'viewer/';

  var SCRIPTS = [
    'js/decode.js', 'js/opcodes.js', 'js/dng.js', 'js/workers.js', 'js/acr3.js', 'js/color.js', 'js/demosaic.js',
    'js/rgbtables.js', 'js/presets.js', 'js/render.js', 'js/pipeline.js',
    'js/ui/util.js', 'js/ui/store.js', 'js/ui/schema.js', 'js/backends/local.js', 'gallery/manifest.js'
  ];

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = VIEWER_BASE + src; s.async = false;
      s.onload = function () { res(); };
      s.onerror = function () { var e = new Error('Could not load ' + src); e.kind = 'script'; e.src = src; rej(e); };
      document.head.appendChild(s);
    });
  }

  /** Whether this browser can create a WebGL2 context. Cached. The only test that may report "no WebGL 2". */
  var gl2 = null;
  function hasWebGL2() {
    if (gl2 != null) return gl2;
    try {
      var c = document.createElement('canvas'), g = c.getContext('webgl2');
      gl2 = !!g;
      if (g && g.getExtension) { var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    } catch (e) { gl2 = false; }
    return gl2;
  }

  /** Turn a failure into { kind, title, text } with the real cause: 'webgl2', 'script', 'init' or 'start'. */
  function describe(e) {
    var kind = (e && e.kind) || 'init', msg = (e && e.message) || 'unknown error';
    if (kind === 'webgl2') return { kind: kind, title: '', text: "This browser doesn't support WebGL 2; for the live viewer use a current Chrome, Edge, Firefox or Safari." };
    if (kind === 'script') {
      var file = location.protocol === 'file:';
      var hint = file
        ? 'This page was opened from a file. Safari and some other browsers do not let a local page load scripts from outside its own folder. Serve the site over HTTP (for example with python3 -m http.server) or open it in Chrome or Firefox.'
        : 'Check your connection and that the viewer folder (' + VIEWER_BASE + ') is deployed next to the page.';
      return { kind: kind, title: 'The live viewer could not be loaded', text: msg + '. ' + hint };
    }
    if (kind === 'crashed') return { kind: kind, title: 'The live viewer is off on this browser', text: 'The graphics driver stopped the last time the viewer started here, so the pre-rendered images are shown instead.' };
    if (kind === 'start') return { kind: kind, title: 'The live viewer could not start', text: 'WebGL 2 is available, but the renderer failed to start (' + msg + ').' };
    return { kind: kind, title: 'The live viewer could not start', text: msg };
  }

  var START_KEY = 'modisp-gl-start2';      // the crash mark, see Live.start
  try { localStorage.removeItem('modisp-gl-start'); } catch (e) {}      // old key

  var Live = {
    base: VIEWER_BASE, status: 'idle', error: null, hasWebGL2: hasWebGL2, describe: describe,
    store: null, backend: null, meta: null, current: null,
    _scripts: null, _gal: {}
  };

  /** Load the viewer scripts once. Resolves with the gallery list (id, camera, thumb url). */
  Live.load = function () {
    if (!Live._scripts) {
      Live.status = 'loading';
      // all requested at once (async = false keeps them running in list order), not one round trip after another
      Live._scripts = Promise.all(SCRIPTS.map(loadScript))
        .then(function () {
          if (!NS.ui || !NS.backends || typeof Renderer === 'undefined' || typeof Pipeline === 'undefined') throw Object.assign(new Error('The viewer scripts loaded but did not initialise'), { kind: 'init' });
          var imgs = (NS.galleryManifest && NS.galleryManifest.images) || [];
          return imgs.map(function (m) { return { id: m.id, camera: m.camera, thumb: VIEWER_BASE + 'gallery/' + m.thumb }; });
        })
        .catch(function (e) { Live.status = 'failed'; Live.error = e; throw e; });
    }
    return Live._scripts;
  };

  /** The advanced editors (white point, tone curve) and their stylesheet, loaded after the viewer and not required by it. */
  var EDITOR_SCRIPTS = ['js/editors/common.js', 'js/editors/cie1931.js', 'js/editors/whitepoint.js', 'js/editors/tonecurve.js'];
  Live.editors = function () {
    if (!Live._editors) {
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = VIEWER_BASE + 'css/editors.css'; document.head.appendChild(css);
      Live._editors = Live.load().then(function () {
        return EDITOR_SCRIPTS.reduce(function (p, s) { return p.then(function () { return loadScript(s); }); }, Promise.resolve());
      }).then(function () {
        if (!(NS.editors && NS.editors.whitepoint && NS.editors.tonecurve)) throw new Error('The editors did not initialise.');
      });
      Live._editors.catch(function () { Live._editors = null; });
    }
    return Live._editors;
  };

  /** Forget the crash mark so the next start is allowed. The caller reloads the page. */
  Live.retry = function () { try { localStorage.removeItem(START_KEY); } catch (e) {} };

  /** Create the store and the WebGL2 backend on a canvas. Throws a 'webgl2' error when WebGL2 is missing, a 'start' error otherwise. */
  Live.start = function (canvas) {
    if (Live.backend) return Live.backend;
    if (!hasWebGL2()) { var e0 = new Error('WebGL 2 is not available'); e0.kind = 'webgl2'; Live.status = 'failed'; Live.error = e0; throw e0; }
    // A start that never reached a settled first picture leaves this mark behind (GPU process or browser went down).
    // Skip the viewer on that browser until the visitor asks for it again (Live.retry).
    var mark = null; try { mark = localStorage.getItem(START_KEY); } catch (e) {}
    if (mark) { var e1 = new Error('previous start crashed'); e1.kind = 'crashed'; Live.status = 'failed'; Live.error = e1; throw e1; }
    try { localStorage.setItem(START_KEY, String(Date.now())); } catch (e) {}
    try {
      Live.store = NS.ui.createStore();
      Live.backend = NS.backends.createLocal(Live.store, canvas);
      var clear = function () { try { localStorage.removeItem(START_KEY); } catch (e) {} };      // an error the page survived to report is not a crash
      Live.backend.renderer.ready.then(clear, clear);
    } catch (e) { e.kind = 'start'; Live.status = 'failed'; Live.error = e; throw e; }
    Live.status = 'ready';
    Live.budget();
    Live.store.set({ backend: { status: 'ready', capabilities: Live.backend.capabilities } });
    return Live.backend;
  };

  /** The editor (backends/local.js) sets backend.autoMaxPixels from device memory: 60 MP on desktop capped at 6 MP per GB,
      6 MP on phones capped at 1.5 MP per GB. Larger files, or ones wider than the GPU texture limit, are binned (d x d
      blocks averaged). Chrome reports navigator.deviceMemory; Safari and Firefox do not, so the editor assumes 8 GB.
      The page adds one cap: a browser that reports 4 GB or less (or nothing) with 4 or fewer cores gets 24 MP. Never raised. */
  Live.budget = function () {
    var b = Live.backend; if (!b) return null;
    var mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency || 4, before = b.autoMaxPixels, cap = Infinity;
    if (!b.mobile && cores <= 4 && (mem == null || mem <= 4)) cap = 24e6;
    if (cap < before) b.autoMaxPixels = cap;
    Live.limits = { deviceMemory: mem == null ? null : mem, cores: cores, maxTexture: b.renderer && b.renderer.maxTex, mobile: !!b.mobile, editorMaxPixels: before, maxPixels: b.autoMaxPixels, pageCap: cap < before };
    return Live.limits;
  };

  /** What the open file is shown at: null when it is at full resolution, otherwise the binning that was applied. */
  Live.resolution = function () {
    var m = Live.meta, info = m && m.info; if (!info || !(info.scale > 1)) return null;
    var st = Live.backend && Live.backend.session && Live.backend.session.stage2;
    var r = /^(\d+) × (\d+)/.exec(info.rendered || '');
    return { scale: info.scale, w: r ? +r[1] : (st && st.width), h: r ? +r[2] : (st && st.height), full: m.size, maxPixels: Live.backend && Live.backend.autoMaxPixels, maxTexture: Live.backend && Live.backend.renderer.maxTex };
  };

  function galleryData(id) {
    NS.galleryData = NS.galleryData || {};
    if (NS.galleryData[id] != null) return Promise.resolve();
    if (!Live._gal[id]) {
      Live._gal[id] = loadScript('gallery/' + id + '/data.js');
      Live._gal[id].catch(function () { delete Live._gal[id]; });
    }
    return Live._gal[id];
  }
  Live.preload = function (id) { return galleryData(id).catch(function () {}); };

  function afterOpen(meta, label) {
    Live.meta = meta; Live.current = label;
    Live.store.set({ fileMeta: meta });
    Live.store.clearEdits();
    Live.store.set({ viewStage: 'orientation_flip' });
    return meta;
  }

  /** Open one of the editor's gallery DNGs. */
  Live.openGallery = function (id, name) {
    return galleryData(id).then(function () {
      return Live.backend.open({ id: id, url: VIEWER_BASE + 'gallery/' + id + '/' + id + '.dng', name: name || id + '.dng' });
    }).then(function (meta) { return afterOpen(meta, { gallery: id }); });
  };
  /** Open a DNG the visitor chose. */
  Live.openFile = function (file) {
    return Live.backend.open(file).then(function (meta) { return afterOpen(meta, { file: file.name }); });
  };

  /** Draw a stage into the canvas at the size that fits (cssW x cssH), never above the image's own pixels.
      opts.gamma false: stages before gamma show linear values. opts.orient false: stages before orientation (and the gamma
      stage) are shown unrotated. Both default to true. opts.cfa true tints the mosaic stages (1 to 3) with their CFA colours
      (default grey). Thumbnails follow the same settings. */
  Live.draw = function (stageId, cssW, cssH, opts) {
    var b = Live.backend; if (!b || !b.hasImage) return Promise.resolve(null);
    var gam = !(opts && opts.gamma === false), ori = !(opts && opts.orient === false), cfa = !!(opts && opts.cfa);
    if (b.setView) b.setView(stageId, ori);      // the size below depends on whether this view is oriented
    var sz = b.imageSize(), ow = sz[0], oh = sz[1];
    var k = Math.min(cssW / ow, cssH / oh, 1);
    var w = Math.max(1, Math.round(ow * k)), h = Math.max(1, Math.round(oh * k));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.max(1, Math.min(ow, Math.round(w * dpr))), ch = Math.max(1, Math.round(cw * oh / ow));
    var cv = b.surface;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    var first = !Live._drawn;
    return b.render({ viewStage: stageId, cw: cw, ch: ch, viewGamma: gam, orientUncorrected: ori, cfaColor: cfa }).then(function () {
      if (first) {
        Live._drawn = true;
        setTimeout(function () { if (!(Live.backend && Live.backend.glLost)) { try { localStorage.removeItem(START_KEY); } catch (e) {} } }, 5000);
      }
      return { w: w, h: h };
    });
  };

  /** Thumbnail ImageData for a library stage id, following the viewer's own fused-stage mapping. */
  Live.thumb = function (libId) {
    var b = Live.backend; if (!b) return null;
    var SC = NS.ui.schema, d = b.thumbData || {};
    if (d[libId]) return d[libId];
    var f = SC.FUSED[libId] || null;
    if (f && d[f[0]]) return d[f[0]];
    var l = SC.LEGACY[libId]; if (l && d[l]) return d[l];
    return null;
  };
  /** Library stages that do nothing for the open file ({ id: reason }), from the editor's own pipeline state. */
  Live.noOps = function () {
    var b = Live.backend; if (!b || !b.session || !b.noOpStages) return {};
    try { return b.noOpStages() || {}; } catch (e) { return {}; }
  };
  Live.stageInfo = function (libId) {
    if (!Live.meta) return null;
    return Live.meta.stages.find(function (s) { return s.id === libId; }) || null;
  };

  NS.live = Live;
})();
