window.MODISP_SCENES = {
 "_readme": "Demo scenes. Each scene is one of the editor's gallery DNGs, rendered live as side A; renders holds the baseline images for side B (assets/compare/<scene>/<renderer>.jpg, copied from the gallery's baselines.js). tools/build_manifests fills size, checks the files and writes content/scenes.js.",
 "renderers": [
  {
   "id": "rawpy",
   "label": "RawPy",
   "short": "RawPy",
   "note": "RawPy (wraps LibRaw), as-shot white balance, auto white balance and auto brightness off, 8-bit sRGB. Ignores ForwardMatrix, the camera calibrations and DefaultCrop, so its look differs. Differences in look are not errors, because the DNG specification leaves the final look (photofinishing) to each renderer."
  },
  {
   "id": "dng_sdk",
   "label": "DNG SDK",
   "short": "DNG SDK",
   "note": "Reference. Adobe's open-source reference implementation (v1.7.1, dng_validate), unmodified, 8-bit sRGB. MOD-ISP is measured against it."
  },
  {
   "id": "darktable",
   "label": "Darktable",
   "short": "Darktable",
   "note": "Darktable (darktable-cli), shipped defaults, no style or preset, fresh config. Ignores ForwardMatrix and the camera calibrations, so its look differs. Differences in look are not errors, because the DNG specification leaves the final look (photofinishing) to each renderer."
  }
 ],
 "scenes": [
  {
   "id": "dsc02172",
   "label": "Sony ILCE-7RM4",
   "thumb": "assets/compare/dsc02172/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/dsc02172/dng_sdk.jpg",
    "rawpy": "assets/compare/dsc02172/rawpy.jpg",
    "darktable": "assets/compare/dsc02172/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1067
    ],
    "rawpy": [
     1600,
     1067
    ],
    "darktable": [
     1600,
     1067
    ]
   }
  },
  {
   "id": "iphone16_night",
   "label": "Apple iPhone 16 Pro Max",
   "thumb": "assets/compare/iphone16_night/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/iphone16_night/dng_sdk.jpg",
    "rawpy": "assets/compare/iphone16_night/rawpy.jpg",
    "darktable": "assets/compare/iphone16_night/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1200,
     1600
    ],
    "rawpy": [
     1200,
     1600
    ],
    "darktable": [
     1200,
     1600
    ]
   }
  },
  {
   "id": "flower",
   "label": "Sony ILCE-7RM4",
   "thumb": "assets/compare/flower/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/flower/dng_sdk.jpg",
    "rawpy": "assets/compare/flower/rawpy.jpg",
    "darktable": "assets/compare/flower/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1067
    ],
    "rawpy": [
     1600,
     1067
    ],
    "darktable": [
     1600,
     1067
    ]
   }
  },
  {
   "id": "pixel8pro",
   "label": "Google Pixel 8 Pro",
   "thumb": "assets/compare/pixel8pro/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/pixel8pro/dng_sdk.jpg",
    "rawpy": "assets/compare/pixel8pro/rawpy.jpg",
    "darktable": "assets/compare/pixel8pro/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1204
    ],
    "rawpy": [
     1600,
     1204
    ],
    "darktable": [
     1600,
     1204
    ]
   }
  },
  {
   "id": "walnuts",
   "label": "Huawei AUM-L29",
   "thumb": "assets/compare/walnuts/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/walnuts/dng_sdk.jpg",
    "rawpy": "assets/compare/walnuts/rawpy.jpg",
    "darktable": "assets/compare/walnuts/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1185
    ],
    "rawpy": [
     1600,
     1185
    ],
    "darktable": [
     1600,
     1185
    ]
   }
  },
  {
   "id": "bird",
   "label": "Nikon Coolpix P1000",
   "thumb": "assets/compare/bird/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/bird/dng_sdk.jpg",
    "rawpy": "assets/compare/bird/rawpy.jpg",
    "darktable": "assets/compare/bird/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1200
    ],
    "rawpy": [
     1600,
     1200
    ],
    "darktable": [
     1600,
     1200
    ]
   }
  },
  {
   "id": "hasselblad",
   "label": "Hasselblad L2D-20c",
   "thumb": "assets/compare/hasselblad/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/hasselblad/dng_sdk.jpg",
    "rawpy": "assets/compare/hasselblad/rawpy.jpg",
    "darktable": "assets/compare/hasselblad/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1198
    ],
    "rawpy": [
     1600,
     1198
    ],
    "darktable": [
     1600,
     1198
    ]
   }
  },
  {
   "id": "kitten",
   "label": "Xiaomi Redmi Note 7",
   "thumb": "assets/compare/kitten/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/kitten/dng_sdk.jpg",
    "rawpy": "assets/compare/kitten/rawpy.jpg",
    "darktable": "assets/compare/kitten/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1198
    ],
    "rawpy": [
     1600,
     1198
    ],
    "darktable": [
     1600,
     1198
    ]
   }
  },
  {
   "id": "mountain_goat",
   "label": "Sony ILCE-7M4",
   "thumb": "assets/compare/mountain_goat/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/mountain_goat/dng_sdk.jpg",
    "rawpy": "assets/compare/mountain_goat/rawpy.jpg",
    "darktable": "assets/compare/mountain_goat/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1067
    ],
    "rawpy": [
     1600,
     1067
    ],
    "darktable": [
     1600,
     1067
    ]
   }
  },
  {
   "id": "indigo_halloween",
   "label": "Apple iPhone 15 Plus",
   "thumb": "assets/compare/indigo_halloween/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/indigo_halloween/dng_sdk.jpg",
    "rawpy": "assets/compare/indigo_halloween/rawpy.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1200
    ],
    "rawpy": [
     1600,
     1200
    ]
   }
  },
  {
   "id": "lantern",
   "label": "Olympus E-M1",
   "thumb": "assets/compare/lantern/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/lantern/dng_sdk.jpg",
    "rawpy": "assets/compare/lantern/rawpy.jpg",
    "darktable": "assets/compare/lantern/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1200,
     1600
    ],
    "rawpy": [
     1200,
     1600
    ],
    "darktable": [
     1200,
     1600
    ]
   }
  },
  {
   "id": "facade",
   "label": "Ricoh Pentax MX-1",
   "thumb": "assets/compare/facade/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/facade/dng_sdk.jpg",
    "rawpy": "assets/compare/facade/rawpy.jpg",
    "darktable": "assets/compare/facade/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1200
    ],
    "rawpy": [
     1600,
     1200
    ],
    "darktable": [
     1600,
     1200
    ]
   }
  },
  {
   "id": "dji_fc6310",
   "label": "DJI FC6310",
   "thumb": "assets/compare/dji_fc6310/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/dji_fc6310/dng_sdk.jpg",
    "rawpy": "assets/compare/dji_fc6310/rawpy.jpg",
    "darktable": "assets/compare/dji_fc6310/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1066
    ],
    "rawpy": [
     1600,
     1066
    ],
    "darktable": [
     1600,
     1066
    ]
   }
  },
  {
   "id": "indian_dancer",
   "label": "Sony ILCE-7RM4A",
   "thumb": "assets/compare/indian_dancer/thumb.jpg",
   "renders": {
    "dng_sdk": "assets/compare/indian_dancer/dng_sdk.jpg",
    "rawpy": "assets/compare/indian_dancer/rawpy.jpg",
    "darktable": "assets/compare/indian_dancer/darktable.jpg"
   },
   "sizes": {
    "dng_sdk": [
     1600,
     1067
    ],
    "rawpy": [
     1600,
     1067
    ],
    "darktable": [
     1600,
     1067
    ]
   }
  }
 ],
 "tourScenes": [
  "dsc02172",
  "flower",
  "bird"
 ]
};
