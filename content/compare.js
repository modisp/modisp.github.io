window.MODISP_COMPARE = {
 "_readme": "Renderer comparison data. Add a scene: drop assets/compare/<scene>/<renderer>.jpg (all renderers of one scene must share identical pixel size and crop) plus thumb.jpg, then run tools/build_manifests (adds new folders/files to this file and rewrites compare.js). Add a renderer: append it to 'renderers' and drop <id>.jpg into the scene folders. Missing renders are omitted and shown as 'not available'. Scene fields: id, label, camera, thumb, renders {rendererId: path}, optional dng (path for live loading), optional crop [x,y,w,h] as fractions 0-1 for the zoom inset.",
 "renderers": [
  {
   "id": "modisp",
   "label": "MOD-ISP",
   "short": "Ours",
   "kind": "ours",
   "note": "MOD-ISP PyTorch library, default settings, pre-rendered offline."
  },
  {
   "id": "dng_sdk",
   "label": "DNG SDK",
   "short": "DNG SDK",
   "kind": "baseline",
   "note": "Reference. Adobe's open-source reference implementation (v1.7.1, dng_validate), unmodified, 8-bit sRGB. MOD-ISP is measured against it."
  },
  {
   "id": "rawpy",
   "label": "RawPy",
   "short": "RawPy",
   "kind": "baseline",
   "note": "RawPy (wraps LibRaw), as-shot white balance, auto white balance and auto brightness off, 8-bit sRGB. Ignores ForwardMatrix, the camera calibrations and DefaultCrop, so its look differs. Look differences are not errors: the DNG specification leaves photofinishing open."
  },
  {
   "id": "darktable",
   "label": "Darktable",
   "short": "Darktable",
   "kind": "baseline",
   "note": "Darktable (darktable-cli), shipped defaults, no style or preset, fresh config. Ignores ForwardMatrix and the camera calibrations, so its look differs. Look differences are not errors: the DNG specification leaves photofinishing open."
  },
  {
   "id": "embedded",
   "label": "Camera preview (embedded JPEG)",
   "short": "Camera JPEG",
   "kind": "baseline",
   "note": "Context only, never the reference. The JPEG preview embedded in the DNG (by the camera or Adobe DNG Converter), upsampled to the common size; not part of the paper's evaluation."
  }
 ],
 "scenes": [
  {
   "id": "nikon_d750",
   "label": "Nikon D750",
   "camera": "NIKON D750",
   "thumb": "assets/compare/nikon_d750/thumb.jpg",
   "renders": {
    "darktable": "assets/compare/nikon_d750/darktable.jpg",
    "dng_sdk": "assets/compare/nikon_d750/dng_sdk.jpg",
    "embedded": "assets/compare/nikon_d750/embedded.jpg",
    "modisp": "assets/compare/nikon_d750/modisp.jpg",
    "rawpy": "assets/compare/nikon_d750/rawpy.jpg"
   },
   "size": [
    2000,
    1335
   ]
  },
  {
   "id": "fujifilm_x100s",
   "label": "Fujifilm X100S",
   "camera": "FUJIFILM X100S",
   "thumb": "assets/compare/fujifilm_x100s/thumb.jpg",
   "renders": {
    "darktable": "assets/compare/fujifilm_x100s/darktable.jpg",
    "dng_sdk": "assets/compare/fujifilm_x100s/dng_sdk.jpg",
    "embedded": "assets/compare/fujifilm_x100s/embedded.jpg",
    "modisp": "assets/compare/fujifilm_x100s/modisp.jpg",
    "rawpy": "assets/compare/fujifilm_x100s/rawpy.jpg"
   },
   "size": [
    2000,
    1333
   ]
  },
  {
   "id": "pixel_4a",
   "label": "Google Pixel 4a",
   "camera": "Google Pixel 4a",
   "thumb": "assets/compare/pixel_4a/thumb.jpg",
   "renders": {
    "darktable": "assets/compare/pixel_4a/darktable.jpg",
    "dng_sdk": "assets/compare/pixel_4a/dng_sdk.jpg",
    "embedded": "assets/compare/pixel_4a/embedded.jpg",
    "modisp": "assets/compare/pixel_4a/modisp.jpg",
    "rawpy": "assets/compare/pixel_4a/rawpy.jpg"
   },
   "size": [
    2000,
    1498
   ]
  },
  {
   "id": "iphone_12_pro",
   "label": "Apple iPhone 12 Pro",
   "camera": "Apple iPhone 12 Pro",
   "thumb": "assets/compare/iphone_12_pro/thumb.jpg",
   "renders": {
    "darktable": "assets/compare/iphone_12_pro/darktable.jpg",
    "dng_sdk": "assets/compare/iphone_12_pro/dng_sdk.jpg",
    "embedded": "assets/compare/iphone_12_pro/embedded.jpg",
    "modisp": "assets/compare/iphone_12_pro/modisp.jpg",
    "rawpy": "assets/compare/iphone_12_pro/rawpy.jpg"
   },
   "size": [
    2000,
    1500
   ]
  },
  {
   "id": "leica_m10r",
   "label": "Leica M10-R",
   "camera": "LEICA M10-R",
   "thumb": "assets/compare/leica_m10r/thumb.jpg",
   "renders": {
    "darktable": "assets/compare/leica_m10r/darktable.jpg",
    "dng_sdk": "assets/compare/leica_m10r/dng_sdk.jpg",
    "embedded": "assets/compare/leica_m10r/embedded.jpg",
    "modisp": "assets/compare/leica_m10r/modisp.jpg",
    "rawpy": "assets/compare/leica_m10r/rawpy.jpg"
   },
   "size": [
    2000,
    1322
   ]
  }
 ]
};
