window.MODISP_LIB = {
 "install": "pip install modisp",
 "examples": [
  {
   "id": "render",
   "label": "Render a DNG",
   "caption": "With a single line, MOD-ISP renders a raw DNG into an image ready for display.",
   "code": [
    "import modisp",
    "srgb_image = modisp(\"raw.dng\")  # (1, 3, H, W)",
    "",
    "from torchvision.utils import save_image",
    "save_image(srgb_image, \"out.png\")"
   ],
   "beats": [
    [
     0.4,
     1
    ],
    [
     1.0,
     2
    ],
    [
     5.5,
     4
    ],
    [
     6.3,
     5
    ]
   ],
   "end": 10.0,
   "hold": 2.5,
   "events": [
    {
     "t": 2.0,
     "id": "dng-icon",
     "a": "enter",
     "d": 0.5
    },
    {
     "t": 3.0,
     "id": "a-in",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 2.5,
     "id": "modisp",
     "a": "enter",
     "d": 0.5
    },
    {
     "t": 3.5,
     "id": "modisp-flash",
     "a": "pulse",
     "d": 0.4
    },
    {
     "t": 4.0,
     "id": "a-out",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 4.3,
     "id": "srgb",
     "a": "enter",
     "d": 0.6
    },
    {
     "t": 6.4,
     "id": "row",
     "a": "move",
     "d": 0.6,
     "to": [
      0,
      -112
     ]
    },
    {
     "t": 7.1,
     "id": "a-save",
     "a": "draw",
     "d": 0.5
    },
    {
     "t": 7.4,
     "id": "save-lbl",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 7.7,
     "id": "png-sheet",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 8.3,
     "id": "saved",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 8.4,
     "id": "cover",
     "a": "clip",
     "d": 1.3,
     "inset": [
      160,
      0,
      0,
      0
     ],
     "e": "inout"
    }
   ],
   "images": {
    "img-srgb": "assets/library/r18_render_srgb.jpg",
    "img-saved": "assets/library/r18_render_srgb.jpg"
   },
   "svg": "<svg class=\"f-fig\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 400\" role=\"img\" aria-labelledby=\"t-title t-desc\">\n<title id=\"t-title\">Rendering a DNG with MOD-ISP</title>\n<desc id=\"t-desc\">The raw mosaic of raw.dng, with a DNG icon at its corner, goes into MOD-ISP, which returns an sRGB image; the image is saved to disk as out.png, drawn as a PNG file.</desc>\n<defs>\n<marker id=\"f-ah\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-rem\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-rem\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-ins\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-ins\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<clipPath id=\"cp-mosaic\"><rect x=\"60\" y=\"34\" width=\"144\" height=\"96\" rx=\"4\"/></clipPath>\n<clipPath id=\"cp-srgb\"><rect x=\"428\" y=\"34\" width=\"144\" height=\"96\" rx=\"4\"/></clipPath>\n<clipPath id=\"cp-saved\"><rect x=\"196\" y=\"188\" width=\"244\" height=\"152\" rx=\"4\"/></clipPath>\n</defs>\n<g id=\"row\"><g transform=\"translate(0 112)\">\n<g id=\"dng-icon\" data-from=\"-16,0\">\n<image style=\"image-rendering:auto\" href=\"assets/library/r18_render_mosaic.png\" x=\"60\" y=\"34\" width=\"144\" height=\"96\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-mosaic)\" class=\"f-pix\"/>\n<rect class=\"f-frame\" x=\"60\" y=\"34\" width=\"144\" height=\"96\" rx=\"5\"/>\n<g class=\"f-dng\" transform=\"translate(48 20) scale(0.85)\"><g transform=\"translate(-1.47 -1.68) scale(0.105)\"><defs>\n    <linearGradient id=\"dng_ring_render1\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_render1\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_render1\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_render1);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_render1);\" />\n    <g clip-path=\"url(#dng_ap_clip_render1)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g>\n<text class=\"f-t\" x=\"132.0\" y=\"154\" text-anchor=\"middle\">raw.dng</text>\n</g>\n<path id=\"a-in\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M207 82H239\"/>\n<g id=\"modisp\" data-enter=\"grow\" data-from-scale=\"0.92\">\n<rect class=\"f-modisp\" x=\"256\" y=\"54\" width=\"128\" height=\"56\" rx=\"10\"/>\n<text class=\"f-modisp-t\" x=\"320\" y=\"90\" text-anchor=\"middle\">MOD-ISP</text>\n</g>\n<rect id=\"modisp-flash\" class=\"f-modisp-flash\" x=\"256\" y=\"54\" width=\"128\" height=\"56\" rx=\"10\"/>\n<path id=\"a-out\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M387 82H416\"/>\n<g id=\"srgb\" data-enter=\"grow\" data-from=\"-24,0\" data-from-scale=\"0.8\">\n<image id=\"img-srgb\" href=\"assets/library/r18_render_srgb.jpg\" x=\"428\" y=\"34\" width=\"144\" height=\"96\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#cp-srgb)\"/>\n<rect class=\"f-frame\" x=\"428\" y=\"34\" width=\"144\" height=\"96\" rx=\"5\"/>\n<text class=\"f-t\" x=\"500\" y=\"154\" text-anchor=\"middle\">sRGB image</text>\n</g>\n</g></g>\n<path id=\"a-save\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M500 170V244Q500 256 488 256H464\"/>\n<text id=\"save-lbl\" class=\"f-t\" x=\"512\" y=\"208\">save to disk</text>\n<g id=\"png-sheet\" data-from=\"0,-10\">\n<path style=\"fill:var(--fig-block-fill,#fff);stroke:var(--fig-frame,#1B2238);stroke-width:2;stroke-linejoin:round\" d=\"M184 160H428L452 184V352H184Z\"/>\n<path style=\"fill:var(--fig-stage-fill,#EAF1FF);stroke:var(--fig-frame,#1B2238);stroke-width:2;stroke-linejoin:round\" d=\"M428 160V184H452Z\"/>\n<rect class=\"f-dng-tag\" x=\"194\" y=\"148\" width=\"58\" height=\"24\" rx=\"3\"/>\n<text x=\"223\" y=\"166\" text-anchor=\"middle\" style=\"font-size:18px;font-weight:700;fill:#fff;font-family:inherit\">PNG</text>\n<text class=\"f-t\" x=\"318\" y=\"380\" text-anchor=\"middle\">out.png</text>\n</g>\n<g id=\"saved\">\n<image id=\"img-saved\" href=\"assets/library/r18_render_srgb.jpg\" x=\"196\" y=\"188\" width=\"244\" height=\"152\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#cp-saved)\"/>\n<rect id=\"cover\" style=\"fill:var(--fig-block-fill,#fff)\" x=\"194\" y=\"186\" width=\"248\" height=\"156\"/>\n<rect class=\"f-frame\" x=\"196\" y=\"188\" width=\"244\" height=\"152\" rx=\"5\"/>\n</g>\n</svg>\n"
  },
  {
   "id": "inspect",
   "label": "Inspecting intermediate stages",
   "caption": "MOD-ISP can return the intermediate image after any of its processing stages.",
   "code": [
    "import modisp",
    "srgb_image, intermediates = modisp(\"raw.dng\", return_intermediates=True)",
    "demosaiced = intermediates[\"demosaic\"]  # stage 4",
    "tone_mapped = intermediates[\"tone_map\"]  # stage 13"
   ],
   "beats": [
    [
     0,
     1
    ],
    [
     0.9,
     2
    ],
    [
     6.9,
     3
    ],
    [
     9.6,
     4
    ]
   ],
   "end": 12.6,
   "hold": 2.5,
   "events": [
    {
     "t": 0.9,
     "id": "dng",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 1.2,
     "id": "a1",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 1.7,
     "id": "mod",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 2.2,
     "id": "fl",
     "a": "pulse",
     "d": 0.5
    },
    {
     "t": 2.4,
     "id": "a3",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 2.8,
     "id": "brk",
     "a": "draw",
     "d": 0.5
    },
    {
     "t": 3.1,
     "id": "lbl",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 3.3,
     "id": "s1",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 3.3,
     "id": "fl",
     "a": "pulse",
     "d": 0.5
    },
    {
     "t": 3.5,
     "id": "s2",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 3.5,
     "id": "n2",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 3.7,
     "id": "s3",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 3.9,
     "id": "s4",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 3.9,
     "id": "n4",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 4.02,
     "id": "s5",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 4.14,
     "id": "s6",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 4.26,
     "id": "s7",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 4.38,
     "id": "s8",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 4.38,
     "id": "fl",
     "a": "pulse",
     "d": 0.46
    },
    {
     "t": 4.5,
     "id": "s9",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 4.62,
     "id": "s10",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 4.74,
     "id": "s11",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 4.86,
     "id": "s12",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 4.86,
     "id": "fl",
     "a": "pulse",
     "d": 0.5
    },
    {
     "t": 4.98,
     "id": "s13",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 5.1,
     "id": "s14",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 5.22,
     "id": "s15",
     "a": "show",
     "d": 0.15
    },
    {
     "t": 5.6,
     "id": "s16",
     "a": "show",
     "d": 0.25
    },
    {
     "t": 5.6,
     "id": "a2",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 5.9,
     "id": "fl",
     "a": "pulse",
     "d": 0.5
    },
    {
     "t": 6.1,
     "id": "s17",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 6.1,
     "id": "out",
     "a": "enter",
     "d": 0.5
    },
    {
     "t": 6.9,
     "id": "sel4",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 6.9,
     "id": "n4b",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 7.1,
     "id": "z4",
     "a": "draw",
     "d": 0.45
    },
    {
     "t": 7.6,
     "id": "im4",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 8.65,
     "id": "b4",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 9.6,
     "id": "sel13",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 9.6,
     "id": "n13",
     "a": "exit",
     "d": 0.2
    },
    {
     "t": 9.6,
     "id": "n13b",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 9.8,
     "id": "z13",
     "a": "draw",
     "d": 0.45
    },
    {
     "t": 10.25,
     "id": "im13",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 11.25,
     "id": "b13",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 7.6,
     "id": "im4",
     "a": "clip",
     "d": 1.0,
     "inset0": [
      0,
      0,
      194,
      0
     ],
     "inset": [
      0,
      0,
      0,
      0
     ],
     "e": "inout"
    },
    {
     "t": 10.25,
     "id": "im13",
     "a": "clip",
     "d": 1.0,
     "inset0": [
      0,
      0,
      194,
      0
     ],
     "inset": [
      0,
      0,
      0,
      0
     ],
     "e": "inout"
    },
    {
     "t": 6.9,
     "id": "n4",
     "a": "exit",
     "d": 0.2
    },
    {
     "t": 4.98,
     "id": "n13",
     "a": "show",
     "d": 0.2
    }
   ],
   "images": {},
   "svg": "<svg class=\"f-fig\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 480\" role=\"img\" aria-labelledby=\"t-title t-desc\">\n<title id=\"t-title\">Inspecting MOD-ISP's stage outputs</title>\n<desc id=\"t-desc\">A DNG goes through MOD-ISP and returns an sRGB image. An arrow from MOD-ISP leads to a strip of 17 numbered stage outputs. Stage 4, the demosaiced image, and stage 13, the tone-mapped image, are pulled out and enlarged.</desc>\n<defs>\n<marker id=\"f-ah\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-rem\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-rem\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-ins\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-ins\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<clipPath id=\"c-out\"><rect x=\"480\" y=\"26\" width=\"108\" height=\"72\" rx=\"4\"/></clipPath>\n<clipPath id=\"c-raw\"><rect x=\"48\" y=\"26\" width=\"108\" height=\"72\" rx=\"4\"/></clipPath>\n<clipPath id=\"c-im2\"><rect x=\"24\" y=\"250\" width=\"279\" height=\"186\" rx=\"4\"/></clipPath>\n<clipPath id=\"c-im4\"><rect x=\"337\" y=\"250\" width=\"279\" height=\"186\" rx=\"4\"/></clipPath>\n<clipPath id=\"c-s1\"><rect x=\"24\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s2\"><rect x=\"59\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s3\"><rect x=\"94\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s4\"><rect x=\"129\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s5\"><rect x=\"164\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s6\"><rect x=\"199\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s7\"><rect x=\"234\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s8\"><rect x=\"269\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s9\"><rect x=\"304\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s10\"><rect x=\"339\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s11\"><rect x=\"374\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s12\"><rect x=\"409\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s13\"><rect x=\"444\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s14\"><rect x=\"479\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s15\"><rect x=\"514\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s16\"><rect x=\"549\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n<clipPath id=\"c-s17\"><rect x=\"584\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"2\"/></clipPath>\n</defs>\n\n<g id=\"dng\"><image style=\"image-rendering:auto\" href=\"assets/library/r18_inspect_raw.png\" x=\"48\" y=\"26\" width=\"108\" height=\"72\" preserveAspectRatio=\"none\" clip-path=\"url(#c-raw)\" class=\"f-pix\"/>\n<rect class=\"f-frame\" x=\"48\" y=\"26\" width=\"108\" height=\"72\" rx=\"5\"/>\n<g class=\"f-dng\" transform=\"translate(36 12) scale(0.85)\"><g transform=\"translate(-1.47 -1.68) scale(0.105)\"><defs>\n    <linearGradient id=\"dng_ring_inspect1\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_inspect1\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_inspect1\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_inspect1);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_inspect1);\" />\n    <g clip-path=\"url(#dng_ap_clip_inspect1)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g>\n<text id=\"dngcap\" class=\"f-t\" x=\"102\" y=\"120\" text-anchor=\"middle\">raw.dng</text></g>\n<path id=\"a1\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M159 62H244\"/>\n<g id=\"mod\"><rect class=\"f-modisp\" x=\"256\" y=\"34\" width=\"128\" height=\"56\" rx=\"10\"/><text class=\"f-modisp-t\" x=\"320\" y=\"70\" text-anchor=\"middle\">MOD-ISP</text></g>\n<rect id=\"fl\" class=\"f-modisp-flash\" x=\"256\" y=\"34\" width=\"128\" height=\"56\" rx=\"10\"/>\n<path id=\"a2\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M387 62H468\"/>\n<g id=\"out\" data-enter=\"grow\"><image href=\"assets/library/r18_inspect_srgb.jpg\" x=\"480\" y=\"26\" width=\"108\" height=\"72\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#c-out)\"/>\n<rect class=\"f-frame\" x=\"480\" y=\"26\" width=\"108\" height=\"72\" rx=\"5\"/><text class=\"f-t\" x=\"534\" y=\"120\" text-anchor=\"middle\">sRGB image</text></g>\n<path id=\"a3\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M320 93V118\"/>\n<g id=\"brk\"><path class=\"f-arrow\" d=\"M226 137H24V147\"/><path class=\"f-arrow\" d=\"M414 137H616V147\"/></g>\n<g id=\"lbl\"><text class=\"f-t\" x=\"320\" y=\"143\" text-anchor=\"middle\">intermediate outputs</text></g>\n<g id=\"s1\"><svg x=\"24\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"0 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"24\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"40\" y=\"170\" text-anchor=\"middle\">1</text></g>\n<g id=\"s2\"><svg x=\"59\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"60 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"59\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/></g>\n<text id=\"n2\" class=\"f-muted\" x=\"75\" y=\"170\" text-anchor=\"middle\">2</text>\n<g id=\"s3\"><svg x=\"94\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"120 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"94\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"110\" y=\"170\" text-anchor=\"middle\">3</text></g>\n<g id=\"s4\"><svg x=\"129\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"180 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"129\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/></g>\n<text id=\"n4\" class=\"f-muted\" x=\"145\" y=\"170\" text-anchor=\"middle\">4</text>\n<g id=\"s5\"><svg x=\"164\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"240 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"164\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"180\" y=\"170\" text-anchor=\"middle\">5</text></g>\n<g id=\"s6\"><svg x=\"199\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"300 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"199\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"215\" y=\"170\" text-anchor=\"middle\">6</text></g>\n<g id=\"s7\"><svg x=\"234\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"360 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"234\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"250\" y=\"170\" text-anchor=\"middle\">7</text></g>\n<g id=\"s8\"><svg x=\"269\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"420 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"269\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"285\" y=\"170\" text-anchor=\"middle\">8</text></g>\n<g id=\"s9\"><svg x=\"304\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"480 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"304\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"320\" y=\"170\" text-anchor=\"middle\">9</text></g>\n<g id=\"s10\"><svg x=\"339\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"540 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"339\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"355\" y=\"170\" text-anchor=\"middle\">10</text></g>\n<g id=\"s11\"><svg x=\"374\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"600 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"374\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"390\" y=\"170\" text-anchor=\"middle\">11</text></g>\n<g id=\"s12\"><svg x=\"409\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"660 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"409\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"425\" y=\"170\" text-anchor=\"middle\">12</text></g>\n<g id=\"s13\"><svg x=\"444\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"720 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"444\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/></g>\n<text id=\"n13\" class=\"f-muted\" x=\"460\" y=\"170\" text-anchor=\"middle\">13</text>\n<g id=\"s14\"><svg x=\"479\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"780 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"479\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"495\" y=\"170\" text-anchor=\"middle\">14</text></g>\n<g id=\"s15\"><svg x=\"514\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"840 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"514\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"530\" y=\"170\" text-anchor=\"middle\">15</text></g>\n<g id=\"s16\"><svg x=\"549\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"900 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"549\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"565\" y=\"170\" text-anchor=\"middle\">16</text></g>\n<g id=\"s17\"><svg x=\"584\" y=\"176\" width=\"32\" height=\"21.3\" viewBox=\"960 0 60 40\" preserveAspectRatio=\"xMidYMid slice\"><image href=\"assets/library/r18_inspect_strip.jpg\" width=\"1020\" height=\"40\" preserveAspectRatio=\"xMidYMid slice\"/></svg><rect class=\"f-frame\" x=\"584\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/><text class=\"f-muted\" x=\"600\" y=\"170\" text-anchor=\"middle\">17</text></g>\n<rect id=\"sel4\" fill=\"none\" style=\"stroke:var(--fig-badge,#1D3A8A);stroke-width:3\" x=\"129\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/>\n<text id=\"n4b\" class=\"f-tb\" style=\"fill:var(--fig-badge,#1D3A8A)\" x=\"145\" y=\"170\" text-anchor=\"middle\">4</text>\n<path id=\"z4\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M145 201V226Q145 232 151 232H158Q164 232 164 236V238\"/>\n<g id=\"im4\" data-from-rect=\"129,176,32,30\"><image href=\"assets/library/r18_inspect_demosaic.jpg\" x=\"24\" y=\"250\" width=\"279\" height=\"186\" preserveAspectRatio=\"none\" clip-path=\"url(#c-im2)\"/>\n<rect class=\"f-frame\" style=\"stroke:var(--fig-badge,#1D3A8A);stroke-width:3\" x=\"24\" y=\"250\" width=\"279\" height=\"186\" rx=\"5\"/><text class=\"f-t\" x=\"163.5\" y=\"458\" text-anchor=\"middle\">demosaiced</text></g>\n<g id=\"b4\"><path style=\"fill:var(--fig-badge,#1D3A8A)\" d=\"M24 250H52V274H28Q24 274 24 270Z\"/><text class=\"f-tb\" style=\"fill:#fff\" x=\"38\" y=\"268\" text-anchor=\"middle\">4</text></g>\n<rect id=\"sel13\" fill=\"none\" style=\"stroke:var(--fig-badge,#1D3A8A);stroke-width:3\" x=\"444\" y=\"176\" width=\"32\" height=\"21.3\" rx=\"3\"/>\n<text id=\"n13b\" class=\"f-tb\" style=\"fill:var(--fig-badge,#1D3A8A)\" x=\"460\" y=\"170\" text-anchor=\"middle\">13</text>\n<path id=\"z13\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M460 201V215Q460 221 466 221H470Q476 221 476 227V238\"/>\n<g id=\"im13\" data-from-rect=\"444,176,32,30\"><image href=\"assets/library/r18_inspect_tone.jpg\" x=\"337\" y=\"250\" width=\"279\" height=\"186\" preserveAspectRatio=\"none\" clip-path=\"url(#c-im4)\"/>\n<rect class=\"f-frame\" style=\"stroke:var(--fig-badge,#1D3A8A);stroke-width:3\" x=\"337\" y=\"250\" width=\"279\" height=\"186\" rx=\"5\"/><text class=\"f-t\" x=\"476.5\" y=\"458\" text-anchor=\"middle\">tone-mapped</text></g>\n<g id=\"b13\"><path style=\"fill:var(--fig-badge,#1D3A8A)\" d=\"M337 250H365V274H341Q337 274 337 270Z\"/><text class=\"f-tb\" style=\"fill:#fff\" x=\"351\" y=\"268\" text-anchor=\"middle\">13</text></g>\n</svg>\n"
  },
  {
   "id": "modify",
   "label": "Modifying the pipeline",
   "caption": "MOD-ISP is modular: you can remove any stage or insert your own.",
   "code": [
    "import modisp",
    "",
    "pipeline = modisp.StandardPipeline()",
    "srgb_before = pipeline(\"raw.dng\")",
    "pipeline.remove(\"tone_map\")",
    "pipeline.insert_after(\"profile_lut\", my_tone_net)",
    "srgb_after = pipeline(\"raw.dng\")",
    "difference = (srgb_before - srgb_after).abs().mean(dim=1)  # per-pixel, shown as a heatmap"
   ],
   "beats": [
    [
     0,
     1
    ],
    [
     2.0,
     3
    ],
    [
     4.0,
     4
    ],
    [
     6.5,
     5
    ],
    [
     10.0,
     6
    ],
    [
     13.5,
     7
    ],
    [
     17.3,
     8
    ]
   ],
   "end": 20.9,
   "hold": 2.5,
   "events": [
    {
     "t": 2.0,
     "id": "cont",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 2.0,
     "id": "tab",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 2.0,
     "id": "tab-t",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 2.3,
     "id": "chipL",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 2.55,
     "id": "st12",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 2.8,
     "id": "st13",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 3.05,
     "id": "chipR",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 4.0,
     "id": "dng",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 4.3,
     "id": "a-in",
     "a": "draw",
     "d": 0.35
    },
    {
     "t": 4.3,
     "id": "a-in",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 4.7,
     "id": "flash",
     "a": "pulse",
     "d": 0.4
    },
    {
     "t": 5.1,
     "id": "a-out",
     "a": "draw",
     "d": 0.5
    },
    {
     "t": 5.6,
     "id": "a-in",
     "a": "exit",
     "d": 0.2
    },
    {
     "t": 5.7,
     "id": "out",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 6.3,
     "id": "a-out",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 6.35,
     "id": "out",
     "a": "move",
     "d": 0.7,
     "to": [
      -424,
      0
     ],
     "e": "inout"
    },
    {
     "t": 6.5,
     "id": "slot13",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 6.5,
     "id": "remgrp",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 6.55,
     "id": "st13",
     "a": "exit",
     "d": 0.1
    },
    {
     "t": 6.8,
     "id": "xmark",
     "a": "draw",
     "d": 0.45
    },
    {
     "t": 7.5,
     "id": "remarr",
     "a": "draw",
     "d": 0.5
    },
    {
     "t": 8.1,
     "id": "remt",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 8.4,
     "id": "remgrp",
     "a": "move",
     "d": 0.8,
     "to": [
      -110,
      38
     ],
     "e": "inout"
    },
    {
     "t": 8.4,
     "id": "remgrp",
     "a": "exit",
     "d": 0.8
    },
    {
     "t": 9.7,
     "id": "remarr",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 9.7,
     "id": "remt",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 10.3,
     "id": "insblk",
     "a": "move",
     "d": 0.01,
     "to": [
      0,
      92
     ]
    },
    {
     "t": 10.4,
     "id": "insblk",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 10.9,
     "id": "insarr",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 11.6,
     "id": "insblk",
     "a": "move",
     "d": 0.6,
     "to": [
      0,
      0
     ],
     "e": "inout"
    },
    {
     "t": 11.6,
     "id": "insarr",
     "a": "exit",
     "d": 0.2
    },
    {
     "t": 12.2,
     "id": "slot13",
     "a": "exit",
     "d": 0.1
    },
    {
     "t": 13.6,
     "id": "a-in",
     "a": "draw",
     "d": 0.35
    },
    {
     "t": 13.6,
     "id": "a-in",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 14.0,
     "id": "flash",
     "a": "pulse",
     "d": 0.4
    },
    {
     "t": 14.4,
     "id": "a-out2",
     "a": "draw",
     "d": 0.5
    },
    {
     "t": 14.45,
     "id": "a-in",
     "a": "exit",
     "d": 0.2
    },
    {
     "t": 15.0,
     "id": "out2",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 15.55,
     "id": "a-out2",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 17.4,
     "id": "out2",
     "a": "move",
     "d": 0.6,
     "to": [
      -212,
      0
     ],
     "e": "inout"
    },
    {
     "t": 18.0,
     "id": "minus",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 18.55,
     "id": "equals",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 19.1,
     "id": "diff",
     "a": "show",
     "d": 0.6
    }
   ],
   "images": {
    "img-out1": "assets/library/r18_modify_before.jpg",
    "img-out2": "assets/library/r18_modify_after.jpg",
    "img-diff": "assets/library/r18_modify_difference.jpg"
   },
   "svg": "<svg class=\"f-fig\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 400\" role=\"img\" aria-labelledby=\"t-title t-desc\">\n<title id=\"t-title\">Modifying the pipeline and comparing outputs</title>\n<desc id=\"t-desc\">Top row: the raw mosaic of raw.dng runs through a pipeline, whose sRGB output is parked below as the before image. In the same pipeline tone_map is crossed out and thrown away, and my_tone_net is inserted as stage 13. Running it again gives the after image. Bottom row: before minus after equals difference, the per-pixel difference of the two outputs.</desc>\n<defs>\n<marker id=\"f-ah\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-rem\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-rem\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-ins\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-ins\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<clipPath id=\"cl-raw\"><rect x=\"36\" y=\"52\" width=\"96\" height=\"64\" rx=\"4\"/></clipPath>\n<clipPath id=\"modify-c1\"><rect x=\"448\" y=\"210\" width=\"168\" height=\"112\" rx=\"4\"/></clipPath>\n<clipPath id=\"modify-c2\"><rect x=\"448\" y=\"210\" width=\"168\" height=\"112\" rx=\"4\"/></clipPath>\n<clipPath id=\"modify-c3\"><rect x=\"448\" y=\"210\" width=\"168\" height=\"112\" rx=\"4\"/></clipPath>\n</defs>\n\n<!-- line 3: the pipeline, edited in place from here on -->\n<rect id=\"cont\" class=\"f-cont\" x=\"170\" y=\"52\" width=\"410\" height=\"64\" rx=\"10\"/>\n<path id=\"tab\" class=\"f-tab\" d=\"M170 52V32Q170 24 178 24H250Q258 24 258 32V52Z\"/><text id=\"tab-t\" class=\"f-tab-t\" x=\"180\" y=\"44\">Pipeline</text>\n<g id=\"chipL\"><rect class=\"f-chip\" x=\"180\" y=\"60\" width=\"46\" height=\"48\" rx=\"6\"/><text class=\"f-tb\" style=\"font-size:16px\" x=\"203\" y=\"89\" text-anchor=\"middle\">1&#8211;11</text></g>\n<g id=\"st12\"><rect class=\"f-stage\" x=\"232\" y=\"60\" width=\"126\" height=\"48\" rx=\"6\"/><path class=\"f-badge\" d=\"M238 60H266V108H238Q232 108 232 102V66Q232 60 238 60Z\"/><text class=\"f-badge-t\" x=\"249\" y=\"90.0\" text-anchor=\"middle\">12</text><text class=\"f-t\" x=\"274\" y=\"90.0\">profile_lut</text></g>\n<g id=\"st13\"><rect class=\"f-stage\" x=\"364\" y=\"60\" width=\"156\" height=\"48\" rx=\"6\"/><path class=\"f-badge\" d=\"M370 60H398V108H370Q364 108 364 102V66Q364 60 370 60Z\"/><text class=\"f-badge-t\" x=\"381\" y=\"90.0\" text-anchor=\"middle\">13</text><text class=\"f-t\" x=\"406\" y=\"90.0\">tone_map</text></g>\n<g id=\"chipR\"><rect class=\"f-chip\" x=\"524\" y=\"60\" width=\"46\" height=\"48\" rx=\"6\"/><text class=\"f-tb\" style=\"font-size:16px\" x=\"547\" y=\"89\" text-anchor=\"middle\">14&#8211;17</text></g>\n<rect id=\"flash\" class=\"f-modisp-flash\" x=\"170\" y=\"52\" width=\"410\" height=\"64\" rx=\"10\"/>\n<!-- line 4: raw mosaic in, output leaves on the right and drops straight into its slot -->\n<g id=\"dng\"><image style=\"image-rendering:auto\" href=\"assets/library/r18_modify_mosaic.png\" class=\"f-pix\" x=\"36\" y=\"52\" width=\"96\" height=\"64\" preserveAspectRatio=\"none\" clip-path=\"url(#cl-raw)\"/><rect class=\"f-frame\" x=\"36\" y=\"52\" width=\"96\" height=\"64\" rx=\"4\"/><g class=\"f-dng\" transform=\"translate(28 42.67) scale(0.567)\"><g transform=\"translate(-1.47 -1.68) scale(0.105)\"><defs>\n    <linearGradient id=\"dng_ring_modify1\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_modify1\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_modify1\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_modify1);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_modify1);\" />\n    <g clip-path=\"url(#dng_ap_clip_modify1)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g><text class=\"f-t\" x=\"84.0\" y=\"140\" text-anchor=\"middle\">raw.dng</text></g>\n<path id=\"a-in\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M136 84H158\"/>\n<path id=\"a-out\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M583 84H596Q602 84 602 90V170Q602 176 596 176H538Q532 176 532 182V198\"/>\n<path id=\"a-out2\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M583 84H596Q602 84 602 90V170Q602 176 596 176H538Q532 176 532 182V198\"/>\n<g id=\"out\"><g clip-path=\"url(#modify-c1)\"><image id=\"img-out1\" x=\"448\" y=\"210\" width=\"168\" height=\"112\" preserveAspectRatio=\"xMidYMid slice\"/></g><rect class=\"f-frame\" x=\"448\" y=\"210\" width=\"168\" height=\"112\" rx=\"5\"/><text class=\"f-t\" x=\"532.0\" y=\"344\" text-anchor=\"middle\">before</text></g>\n<!-- line 5: throw tone_map out of the same pipeline -->\n<g id=\"slot13\"><rect class=\"f-dash\" x=\"364\" y=\"60\" width=\"156\" height=\"48\" rx=\"6\"/><text class=\"f-muted\" x=\"377\" y=\"90\">13</text></g>\n<g id=\"remgrp\"><g id=\"remblk\"><rect class=\"f-rem\" x=\"364\" y=\"60\" width=\"156\" height=\"48\" rx=\"6\"/><path class=\"f-rem-badge\" d=\"M370 60H398V108H370Q364 108 364 102V66Q364 60 370 60Z\"/><text class=\"f-badge-t\" x=\"381\" y=\"90.0\" text-anchor=\"middle\">13</text><text class=\"f-t\" x=\"406\" y=\"90.0\">tone_map</text></g>\n<g id=\"xmark\"><path class=\"f-strike\" style=\"stroke-width:3\" d=\"M368 64L516 104\"/><path class=\"f-strike\" style=\"stroke-width:3\" d=\"M516 64L368 104\"/></g></g>\n<path id=\"remarr\" class=\"f-arrow-rem\" marker-end=\"url(#f-ah-rem)\" d=\"M442 119Q440 176 346 178\"/>\n<text id=\"remt\" class=\"f-rem-t\" x=\"334\" y=\"184\" text-anchor=\"end\">remove</text>\n<!-- line 6: my_tone_net comes in from below -->\n<path id=\"insarr\" class=\"f-arrow-ins\" marker-end=\"url(#f-ah-ins)\" d=\"M442 150V128\"/>\n<g id=\"insblk\"><g id=\"insblk-i\"><rect class=\"f-ins\" x=\"364\" y=\"60\" width=\"156\" height=\"48\" rx=\"6\"/><path class=\"f-ins-badge\" d=\"M370 60H398V108H370Q364 108 364 102V66Q364 60 370 60Z\"/><text class=\"f-badge-t\" x=\"381\" y=\"90.0\" text-anchor=\"middle\">13</text><text class=\"f-t\" x=\"406\" y=\"90.0\">my_tone_net</text></g></g>\n<!-- line 7: run again, output drops into the after slot -->\n<g id=\"out2\"><g clip-path=\"url(#modify-c2)\"><image id=\"img-out2\" x=\"448\" y=\"210\" width=\"168\" height=\"112\" preserveAspectRatio=\"xMidYMid slice\"/></g><rect class=\"f-frame\" x=\"448\" y=\"210\" width=\"168\" height=\"112\" rx=\"5\"/><text class=\"f-t\" x=\"532.0\" y=\"344\" text-anchor=\"middle\">after</text></g>\n<!-- line 8: before - after = difference -->\n<text id=\"equals\" x=\"426\" y=\"280.0\" text-anchor=\"middle\" style=\"font-family:'STIX Two Text','Times New Roman',Times,'Liberation Serif','Noto Serif','DejaVu Serif',serif;font-size:44px;fill:var(--fig-ink,#111317)\">=</text>\n<text id=\"minus\" x=\"214\" y=\"280.0\" text-anchor=\"middle\" style=\"font-family:'STIX Two Text','Times New Roman',Times,'Liberation Serif','Noto Serif','DejaVu Serif',serif;font-size:44px;fill:var(--fig-ink,#111317)\">&#8722;</text>\n<g id=\"diff\"><g clip-path=\"url(#modify-c3)\"><image id=\"img-diff\" x=\"448\" y=\"210\" width=\"168\" height=\"112\" preserveAspectRatio=\"xMidYMid slice\"/></g><rect class=\"f-frame\" x=\"448\" y=\"210\" width=\"168\" height=\"112\" rx=\"5\"/><text class=\"f-t\" x=\"532.0\" y=\"344\" text-anchor=\"middle\">difference</text></g>\n</svg>\n"
  },
  {
   "id": "custom",
   "label": "Adding custom modules",
   "caption": "MOD-ISP lets you define your own modules and insert them at any point.",
   "code": [
    "import torch, modisp",
    "class Gain(torch.nn.Module):",
    "    def forward(self, x):",
    "        return x * 1.2",
    "pipeline = modisp.StandardPipeline()",
    "pipeline.insert_after(\"white_balance\", Gain())",
    "srgb_image = pipeline(\"raw.dng\")"
   ],
   "beats": [
    [
     0,
     1
    ],
    [
     0.4,
     2
    ],
    [
     1.5,
     3
    ],
    [
     2.3,
     4
    ],
    [
     4.0,
     5
    ],
    [
     5.4,
     6
    ],
    [
     9.2,
     7
    ]
   ],
   "events": [
    {
     "t": 0.4,
     "id": "g-big",
     "a": "enter",
     "d": 0.6
    },
    {
     "t": 1.5,
     "id": "a-in",
     "a": "draw",
     "d": 0.5
    },
    {
     "t": 1.7,
     "id": "a-in-l",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 2.4,
     "id": "mul",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 3.0,
     "id": "a-out",
     "a": "draw",
     "d": 0.5
    },
    {
     "t": 3.2,
     "id": "a-out-l",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 4.0,
     "id": "g-big",
     "a": "move",
     "d": 0.6,
     "to": [
      0,
      48
     ],
     "e": "inout"
    },
    {
     "t": 4.5,
     "id": "cont",
     "a": "show",
     "d": 0.6
    },
    {
     "t": 4.5,
     "id": "g-left",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 4.5,
     "id": "g-right",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 5.4,
     "id": "cont",
     "a": "morph",
     "d": 1.0,
     "to": "cont-to",
     "e": "inout"
    },
    {
     "t": 5.4,
     "id": "g-left",
     "a": "move",
     "d": 1.0,
     "to": [
      -48,
      0
     ],
     "e": "inout"
    },
    {
     "t": 5.4,
     "id": "g-right",
     "a": "move",
     "d": 1.0,
     "to": [
      48,
      0
     ],
     "e": "inout"
    },
    {
     "t": 5.9,
     "id": "slot",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 6.3,
     "id": "g-big",
     "a": "move",
     "d": 1.3,
     "to": [
      -8,
      -96
     ],
     "s": 0.282,
     "e": "inout"
    },
    {
     "t": 6.9,
     "id": "g-big",
     "a": "exit",
     "d": 0.7
    },
    {
     "t": 6.9,
     "id": "g-small",
     "a": "enter",
     "d": 0.7,
     "e": "inout"
    },
    {
     "t": 7.6,
     "id": "xyz-badge",
     "a": "text",
     "text": "9"
    },
    {
     "t": 7.6,
     "id": "rng-r",
     "a": "text",
     "text": "10–18"
    },
    {
     "t": 7.6,
     "id": "slot",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 7.9,
     "id": "pl",
     "a": "move",
     "d": 0.6,
     "to": [
      0,
      -16
     ],
     "e": "inout",
     "s": 0.95
    },
    {
     "t": 9.2,
     "id": "dng-in",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 9.5,
     "id": "a-dng",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 9.6,
     "id": "hl-wb",
     "a": "pulse",
     "d": 0.3
    },
    {
     "t": 9.8,
     "id": "hl-g",
     "a": "pulse",
     "d": 0.3
    },
    {
     "t": 10.0,
     "id": "hl-xyz",
     "a": "pulse",
     "d": 0.3
    },
    {
     "t": 10.5,
     "id": "a-img",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 10.9,
     "id": "img",
     "a": "show",
     "d": 0.6
    }
   ],
   "images": {
    "img-i": "assets/library/r18_custom_gain.jpg"
   },
   "svg": "<svg class=\"f-fig\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 400\" role=\"img\" aria-labelledby=\"t-title t-desc\">\n<title id=\"t-title\">Defining a custom stage and inserting it into the pipeline</title>\n<desc id=\"t-desc\">A module card named Gain: a header strip with the class name and a body in which the input goes through a multiply symbol and comes out as the output. The standard pipeline opens a gap after white_balance, the Gain card collapses into a stage named Gain at position 8, and the raw mosaic of raw.dng is rendered through the pipeline to an sRGB image.</desc>\n<defs>\n<marker id=\"f-ah\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-rem\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-rem\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-ins\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-ins\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<clipPath id=\"clip-img\"><rect x=\"357\" y=\"176\" width=\"259\" height=\"173\" rx=\"4\"/></clipPath>\n</defs>\n\n<!-- line 6: the pipeline appears; its gap and the gain stage come later -->\n<g id=\"pl\">\n<rect id=\"cont\" data-morph-of=\"cont\" x=\"80\" y=\"68\" width=\"480\" height=\"72\" rx=\"10\" class=\"f-cont\"/>\n<rect id=\"cont-to\" x=\"32\" y=\"68\" width=\"576\" height=\"72\" rx=\"10\" fill=\"none\" stroke=\"none\"/>\n<g id=\"g-left\">\n<path d=\"M80 68V48Q80 40 88 40H172Q180 40 180 48V68Z\" class=\"f-tab\"/>\n<text x=\"92\" y=\"61\" class=\"f-tab-t\">Pipeline</text>\n<rect x=\"90\" y=\"80\" width=\"46\" height=\"48\" rx=\"6\" class=\"f-chip\"/>\n<text x=\"113\" y=\"109\" text-anchor=\"middle\" class=\"f-tb\" style=\"font-size:16px\">1&#8211;6</text>\n<rect x=\"146\" y=\"80\" width=\"160\" height=\"48\" rx=\"6\" class=\"f-stage\"/><path d=\"M152 80H180V128H152Q146 128 146 122V86Q146 80 152 80Z\" class=\"f-badge\"/><text x=\"163\" y=\"110\" text-anchor=\"middle\" class=\"f-badge-t\">7</text><text class=\"f-t\" x=\"188\" y=\"110\">white_balance</text>\n</g>\n<g id=\"g-right\">\n<rect x=\"316\" y=\"80\" width=\"178\" height=\"48\" rx=\"6\" class=\"f-stage\"/><path d=\"M322 80H350V128H322Q316 128 316 122V86Q316 80 322 80Z\" class=\"f-badge\"/><text x=\"333\" y=\"110\" text-anchor=\"middle\" class=\"f-badge-t\"><tspan id=\"xyz-badge\">8</tspan></text><text class=\"f-t\" x=\"358\" y=\"110\">xyz_to_prophoto</text>\n<rect x=\"504\" y=\"80\" width=\"46\" height=\"48\" rx=\"6\" class=\"f-chip\"/>\n<text x=\"527\" y=\"109\" text-anchor=\"middle\" class=\"f-tb\" style=\"font-size:16px\"><tspan id=\"rng-r\">9&#8211;17</tspan></text>\n</g>\n<rect id=\"slot\" x=\"268\" y=\"80\" width=\"86\" height=\"48\" rx=\"6\" class=\"f-dash\"/>\n<g id=\"g-small\" data-from=\"0,10\">\n<rect class=\"f-ins\" x=\"268\" y=\"80\" width=\"86\" height=\"48\" rx=\"6\" vector-effect=\"non-scaling-stroke\"/>\n<path d=\"M274 80H298V128H274Q268 128 268 122V86Q268 80 274 80Z\" class=\"f-ins-badge\"/>\n<text x=\"283\" y=\"110\" text-anchor=\"middle\" class=\"f-badge-t\">8</text>\n<text x=\"326\" y=\"110\" text-anchor=\"middle\" class=\"f-t\">Gain</text>\n</g>\n<rect id=\"hl-wb\" x=\"98\" y=\"80\" width=\"160\" height=\"48\" rx=\"6\" fill=\"none\" style=\"stroke:var(--fig-modisp-stroke,#1D3A8A)\" stroke-width=\"3.5\"/>\n<rect id=\"hl-g\" x=\"268\" y=\"80\" width=\"86\" height=\"48\" rx=\"6\" fill=\"none\" style=\"stroke:var(--fig-ins,#1E8A4C)\" stroke-width=\"3.5\"/>\n<rect id=\"hl-xyz\" x=\"364\" y=\"80\" width=\"178\" height=\"48\" rx=\"6\" fill=\"none\" style=\"stroke:var(--fig-modisp-stroke,#1D3A8A)\" stroke-width=\"3.5\"/>\n</g>\n\n<!-- lines 2-4: the Gain module card. Header strip = the class name, body = what forward() does -->\n<g id=\"g-big\" data-enter=\"rise\" data-from=\"0,16\">\n<rect x=\"150\" y=\"118\" width=\"340\" height=\"164\" rx=\"10\" style=\"fill:var(--fig-block-fill,#fff);stroke:var(--fig-modisp-stroke,#1D3A8A);stroke-width:2.5\"/>\n<path d=\"M150 162V128Q150 118 160 118H480Q490 118 490 128V162Z\" class=\"f-tab\"/>\n<text x=\"320\" y=\"149\" text-anchor=\"middle\" class=\"f-tab-t\" style=\"font-size:24px\">Gain</text>\n<path id=\"a-in\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M150 220H284\"/>\n<text id=\"a-in-l\" x=\"217\" y=\"206\" text-anchor=\"middle\" class=\"f-muted\">input</text>\n<g id=\"mul\"><circle cx=\"320\" cy=\"220\" r=\"24\" style=\"fill:var(--fig-stage-fill,#EAF1FF);stroke:var(--fig-modisp-stroke,#1D3A8A);stroke-width:2.5\"/><path d=\"M311 211L329 229M329 211L311 229\" style=\"fill:none;stroke:var(--fig-ink,#111317);stroke-width:3;stroke-linecap:round\"/><text class=\"f-tb\" x=\"320\" y=\"266\" text-anchor=\"middle\">1.2</text></g>\n<path id=\"a-out\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M347 220H481\"/>\n<text id=\"a-out-l\" x=\"420\" y=\"206\" text-anchor=\"middle\" class=\"f-muted\">output</text>\n</g>\n\n<!-- line 7: render. pipeline on top; raw mosaic (left) enters it from the left side, the sRGB image leaves from the right side -->\n<clipPath id=\"clip-raw\"><rect x=\"60\" y=\"176\" width=\"259\" height=\"173\" rx=\"4\"/></clipPath>\n<g id=\"dng-in\"><image style=\"image-rendering:auto\" href=\"assets/library/r18_custom_mosaic.png\" class=\"f-pix\" x=\"60\" y=\"176\" width=\"259\" height=\"173\" preserveAspectRatio=\"none\" clip-path=\"url(#clip-raw)\"/><rect class=\"f-frame\" x=\"60\" y=\"176\" width=\"259\" height=\"173\" rx=\"4\"/><g class=\"f-dng\" transform=\"translate(44 157.33) scale(1.133)\"><g transform=\"translate(-1.47 -1.68) scale(0.105)\"><defs>\n    <linearGradient id=\"dng_ring_custom1\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_custom1\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_custom1\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_custom1);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_custom1);\" />\n    <g clip-path=\"url(#dng_ap_clip_custom1)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g><text class=\"f-t\" x=\"189.5\" y=\"373\" text-anchor=\"middle\">raw.dng</text></g>\n<path id=\"a-dng\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M60 262.5H34Q26 262.5 26 254.5V93Q26 87 32 87H36\"/>\n<path id=\"a-img\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M594 87H600Q606 87 606 93V146Q606 152 600 152H492.5Q486.5 152 486.5 158V167\"/>\n<g id=\"img\">\n<image id=\"img-i\" x=\"357\" y=\"176\" width=\"259\" height=\"173\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#clip-img)\" href=\"assets/library/r18_custom_gain.jpg\"/>\n<rect x=\"357\" y=\"176\" width=\"259\" height=\"173\" rx=\"5\" class=\"f-frame\"/>\n<text x=\"486.5\" y=\"373\" text-anchor=\"middle\" class=\"f-t\">sRGB image</text>\n</g>\n</svg>\n"
  },
  {
   "id": "metadata",
   "label": "Modifying metadata",
   "caption": "MOD-ISP lets you render images with modified metadata.",
   "code": [
    "import modisp",
    "raw, meta = modisp.load_raw(\"raw.dng\")",
    "original_image = modisp(raw, meta)       # as shot",
    "edited_meta = meta.replace(as_shot_neutral=[0.32, 1.0, 0.85])",
    "edited_image = modisp(raw, edited_meta)  # warmer"
   ],
   "beats": [
    [
     0.4,
     1
    ],
    [
     1.6,
     2
    ],
    [
     8.1,
     3
    ],
    [
     11.7,
     4
    ],
    [
     14.1,
     5
    ]
   ],
   "end": 16.9,
   "hold": 2.5,
   "events": [
    {
     "t": 1.8,
     "id": "file1",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 2.6,
     "id": "blkA",
     "a": "move",
     "d": 0.01,
     "to": [
      232,
      0
     ]
    },
    {
     "t": 2.6,
     "id": "blkB",
     "a": "move",
     "d": 0.01,
     "to": [
      232,
      0
     ]
    },
    {
     "t": 3.0,
     "id": "split-a",
     "a": "draw",
     "d": 0.35
    },
    {
     "t": 3.0,
     "id": "split-b",
     "a": "draw",
     "d": 0.35
    },
    {
     "t": 3.3,
     "id": "blkA",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 3.3,
     "id": "blkB",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 3.9,
     "id": "gloss",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 3.9,
     "id": "gloss",
     "a": "clip",
     "d": 0.4,
     "inset0": [
      0,
      160,
      0,
      0
     ],
     "inset": [
      0,
      0,
      0,
      0
     ],
     "e": "out"
    },
    {
     "t": 6.9,
     "id": "gloss",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 7.3,
     "id": "file1",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 7.3,
     "id": "split-a",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 7.3,
     "id": "split-b",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 7.6,
     "id": "blkA",
     "a": "move",
     "d": 0.8,
     "to": [
      0,
      0
     ],
     "e": "inout"
    },
    {
     "t": 7.6,
     "id": "blkB",
     "a": "move",
     "d": 0.8,
     "to": [
      0,
      0
     ],
     "e": "inout"
    },
    {
     "t": 8.5,
     "id": "box",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 9.1,
     "id": "a-in1r",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 9.1,
     "id": "a-in1m",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 9.5,
     "id": "box-flash",
     "a": "pulse",
     "d": 0.4
    },
    {
     "t": 9.8,
     "id": "a-out1",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 10.3,
     "id": "out1",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 11.8,
     "id": "a-in1r",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 11.8,
     "id": "a-in1m",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 11.8,
     "id": "a-out1",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 12.1,
     "id": "old-plain",
     "a": "exit",
     "d": 0.2
    },
    {
     "t": 12.1,
     "id": "old-red",
     "a": "show",
     "d": 0.2
    },
    {
     "t": 12.4,
     "id": "strike",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 12.65,
     "id": "card",
     "a": "morph",
     "d": 0.4,
     "to": "card-to",
     "e": "inout"
    },
    {
     "t": 12.65,
     "id": "more",
     "a": "move",
     "d": 0.4,
     "to": [
      0,
      22
     ],
     "e": "inout"
    },
    {
     "t": 12.9,
     "id": "card-new",
     "a": "enter",
     "d": 0.4,
     "e": "out"
    },
    {
     "t": 14.2,
     "id": "a-in2r",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 14.2,
     "id": "a-in2m",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 14.7,
     "id": "box-flash",
     "a": "pulse",
     "d": 0.4
    },
    {
     "t": 15.0,
     "id": "a-out2",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 15.5,
     "id": "out2",
     "a": "show",
     "d": 0.5
    }
   ],
   "images": {
    "img-as": "assets/library/real_meta_iphone_original.jpg",
    "img-warm": "assets/library/real_meta_iphone_edited.jpg"
   },
   "svg": "<svg class=\"f-fig\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 400\" role=\"img\" aria-labelledby=\"t-title t-desc\">\n<title id=\"t-title\">Same raw mosaic, edited metadata</title>\n<desc id=\"t-desc\">The file raw.dng is shown as its raw mosaic with the DNG icon at the corner. It splits into two separate blocks, the raw mosaic and the metadata block, which move left. MOD-ISP takes both and renders the original image. Then the AsShotNeutral value in the same metadata block is crossed out in red and a new value is written in green, and MOD-ISP renders the edited image from the same raw mosaic.</desc>\n<defs>\n<marker id=\"f-ah\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-rem\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-rem\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-ins\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-ins\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<clipPath id=\"cl-rawdng\"><rect x=\"44\" y=\"142\" width=\"176\" height=\"117\" rx=\"4\"/></clipPath>\n<clipPath id=\"cl-raw\"><rect x=\"28\" y=\"28\" width=\"176\" height=\"117\" rx=\"4\"/></clipPath>\n<clipPath id=\"cl-out1\"><rect x=\"444\" y=\"28\" width=\"168\" height=\"112\" rx=\"4\"/></clipPath>\n<clipPath id=\"cl-out2\"><rect x=\"444\" y=\"220\" width=\"168\" height=\"112\" rx=\"4\"/></clipPath>\n</defs>\n<!-- line 2: raw.dng is its raw mosaic with the DNG icon at the corner; it splits into two separate blocks -->\n<g id=\"file1\"><image style=\"image-rendering:auto\" href=\"assets/library/meta_mosaic_cfa_iphone.png\" class=\"f-pix\" x=\"44\" y=\"142\" width=\"176\" height=\"117\" preserveAspectRatio=\"none\" clip-path=\"url(#cl-rawdng)\"/><rect class=\"f-frame\" x=\"44\" y=\"142\" width=\"176\" height=\"117\" rx=\"4\"/><g class=\"f-dng\" transform=\"translate(30 130)\"><g transform=\"translate(-1.40 -1.60) scale(0.1)\"><defs>\n    <linearGradient id=\"dng_ring_metadata1\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_metadata1\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_metadata1\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_metadata1);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_metadata1);\" />\n    <g clip-path=\"url(#dng_ap_clip_metadata1)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g><text class=\"f-t\" x=\"132.0\" y=\"281\" text-anchor=\"middle\">raw.dng</text></g>\n<path id=\"split-a\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M225 200H232Q240 200 240 192V94Q240 86 248 86H251\"/>\n<path id=\"split-b\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M225 200H232Q240 200 240 208V277Q240 285 248 285H251\"/>\n<g id=\"blkA\"><image style=\"image-rendering:auto\" href=\"assets/library/meta_mosaic_cfa_iphone.png\" class=\"f-pix\" x=\"28\" y=\"28\" width=\"176\" height=\"117\" preserveAspectRatio=\"none\" clip-path=\"url(#cl-raw)\"/><rect class=\"f-frame\" x=\"28\" y=\"28\" width=\"176\" height=\"117\" rx=\"4\"/><text class=\"f-t\" x=\"116.0\" y=\"167\" text-anchor=\"middle\">raw mosaic</text></g>\n<g id=\"blkB\"><rect id=\"card\" data-morph-of=\"card\" class=\"f-block\" style=\"stroke:var(--fig-modisp-stroke,#1D3A8A)\" x=\"28\" y=\"232\" width=\"176\" height=\"106\" rx=\"6\"/><rect id=\"card-to\" x=\"28\" y=\"232\" width=\"176\" height=\"128\" fill=\"none\" stroke=\"none\"/>\n<path class=\"f-tab\" d=\"M28 258V238Q28 232 34 232H198Q204 232 204 238V258z\"/>\n<text class=\"f-tab-t\" x=\"40\" y=\"251\">metadata</text>\n<text id=\"key\" class=\"f-mono\" style=\"font-size:14px;font-weight:700;fill:var(--fig-badge,#1D3A8A)\" x=\"40\" y=\"282\">AsShotNeutral =</text>\n<text id=\"old-plain\" class=\"f-mono\" style=\"font-size:14px\" x=\"40\" y=\"304\">[0.46, 1.00, 0.57]</text>\n<text id=\"old-red\" class=\"f-mono\" style=\"font-size:14px;font-weight:700;fill:color-mix(in srgb,var(--fig-rem,#D9342B) 68%,var(--fig-ink,#111317))\" x=\"40\" y=\"304\">[0.46, 1.00, 0.57]</text>\n<path id=\"strike\" class=\"f-strike\" style=\"stroke-width:2.5\" d=\"M38 299.5H182\"/>\n<text id=\"card-new\" class=\"f-mono\" data-enter=\"rise\" style=\"font-size:14px;font-weight:700;fill:var(--fig-ins,#1E8A4C)\" x=\"40\" y=\"326\">[0.32, 1.00, 0.85]</text>\n<g id=\"more\"><path d=\"M40 316H192\" style=\"stroke:var(--fig-badge,#1D3A8A);stroke-width:1;opacity:.25\"/><rect x=\"40\" y=\"324\" width=\"66\" height=\"5\" rx=\"2.5\" style=\"fill:var(--fig-badge,#1D3A8A);opacity:.28\"/><rect x=\"114\" y=\"324\" width=\"40\" height=\"5\" rx=\"2.5\" style=\"fill:var(--fig-badge,#1D3A8A);opacity:.28\"/></g></g>\n<!-- brief gloss for the tag, only while the block first appears -->\n<g id=\"gloss\"><rect x=\"262\" y=\"267\" width=\"172\" height=\"46\" style=\"fill:var(--fig-badge,#1D3A8A);opacity:.2\"/><path class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M478 290H445\"/><text class=\"f-t\" x=\"486\" y=\"284\">white point stored</text><text class=\"f-t\" x=\"486\" y=\"305\">in the DNG</text></g>\n\n<!-- MOD-ISP takes both blocks, orthogonal arrows; run 2 gets its own copies of the input arrows -->\n<g id=\"box\"><rect class=\"f-modisp\" x=\"262\" y=\"162\" width=\"128\" height=\"56\" rx=\"10\"/><text class=\"f-modisp-t\" x=\"326\" y=\"198\" text-anchor=\"middle\">MOD-ISP</text></g>\n<rect id=\"box-flash\" class=\"f-modisp-flash\" x=\"262\" y=\"162\" width=\"128\" height=\"56\" rx=\"10\"/>\n<path id=\"a-in1r\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M208 86H222Q230 86 230 94V168Q230 176 238 176H253\"/>\n<path id=\"a-in2r\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M208 86H222Q230 86 230 94V168Q230 176 238 176H253\"/>\n<path id=\"a-in1m\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M208 285H222Q230 285 230 277V212Q230 204 238 204H253\"/>\n<path id=\"a-in2m\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M208 296H222Q230 296 230 288V212Q230 204 238 204H253\"/>\n<path id=\"a-out1\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M392 190H410Q418 190 418 182V92Q418 84 426 84H435\"/>\n<path id=\"a-out2\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M392 190H410Q418 190 418 198V268Q418 276 426 276H435\"/>\n<g id=\"out1\"><g clip-path=\"url(#cl-out1)\"><image id=\"img-as\" x=\"444\" y=\"28\" width=\"168\" height=\"112\" preserveAspectRatio=\"xMidYMid slice\"/></g><rect class=\"f-frame\" x=\"444\" y=\"28\" width=\"168\" height=\"112\" rx=\"5\"/><text class=\"f-t\" x=\"528.0\" y=\"162\" text-anchor=\"middle\">sRGB image w/ original<tspan x=\"528.0\" dy=\"20\">white point</tspan></text></g>\n<g id=\"out2\"><g clip-path=\"url(#cl-out2)\"><image id=\"img-warm\" x=\"444\" y=\"220\" width=\"168\" height=\"112\" preserveAspectRatio=\"xMidYMid slice\"/></g><rect class=\"f-frame\" x=\"444\" y=\"220\" width=\"168\" height=\"112\" rx=\"5\"/><text class=\"f-t\" x=\"528.0\" y=\"354\" text-anchor=\"middle\">sRGB image w/ edited<tspan x=\"528.0\" dy=\"20\">white point</tspan></text></g>\n</svg>\n"
  },
  {
   "id": "crop",
   "label": "Crop processing",
   "caption": "MOD-ISP can efficiently render a crop of the full image, and the result matches rendering the full image and then cropping it.",
   "code": [
    "import modisp, torch",
    "crop = modisp.Crop(top=1050, left=1900, height=1100, width=1100, frame=\"output\")  # window in output pixels",
    "patch = modisp(\"raw.dng\", crop=crop)  # renders only that window",
    "full_image = modisp(\"raw.dng\")  # whole image, for comparison",
    "cut_window = full_image[..., 1050:2150, 1900:3000]  # same window, cut from the full image",
    "torch.allclose(patch, cut_window, atol=1e-6)  # True"
   ],
   "beats": [
    [
     0.4,
     1
    ],
    [
     1.4,
     2
    ],
    [
     4.4,
     3
    ],
    [
     15.0,
     4
    ],
    [
     19.0,
     5
    ],
    [
     23.8,
     6
    ]
   ],
   "hold": 2.5,
   "events": [
    {
     "t": 1.7,
     "id": "src",
     "a": "show",
     "d": 0.6
    },
    {
     "t": 1.7,
     "id": "dng-z",
     "a": "show",
     "d": 0.6,
     "to": [
      -86.44,
      -0.97
     ],
     "s": 0.5714
    },
    {
     "t": 1.7,
     "id": "dng-name",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 2.7,
     "id": "win-m",
     "a": "draw",
     "d": 0.6
    },
    {
     "t": 3.3,
     "id": "win-m-pulse",
     "a": "pulse",
     "d": 0.6
    },
    {
     "t": 3.5,
     "id": "crop-vals",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 3.8,
     "id": "crop-def",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 4.7,
     "id": "crop-vals",
     "a": "exit",
     "d": 0.35
    },
    {
     "t": 4.7,
     "id": "crop-def",
     "a": "exit",
     "d": 0.35
    },
    {
     "t": 4.7,
     "id": "dng-name",
     "a": "exit",
     "d": 0.35
    },
    {
     "t": 5.0,
     "id": "src",
     "a": "move",
     "d": 1.3,
     "to": [
      -222,
      -90
     ],
     "s": 0.294118
    },
    {
     "t": 5.0,
     "id": "dng-z",
     "a": "move",
     "d": 1.3,
     "to": [
      -86.44,
      -0.97
     ],
     "s": 0.5714
    },
    {
     "t": 6.3,
     "id": "full-frame",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 6.3,
     "id": "win-s",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 6.7,
     "id": "tile",
     "a": "enter",
     "d": 1.0,
     "e": "inout"
    },
    {
     "t": 7.7,
     "id": "guide-m",
     "a": "draw",
     "d": 0.5
    },
    {
     "t": 7.8,
     "id": "tile-label",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 8.1,
     "id": "arrow-t1",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 8.5,
     "id": "modisp1",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 8.9,
     "id": "flash1",
     "a": "pulse",
     "d": 0.6
    },
    {
     "t": 9.6,
     "id": "arrow-t2",
     "a": "draw",
     "d": 0.6
    },
    {
     "t": 10.9,
     "id": "sq-a",
     "a": "show",
     "d": 0.6
    },
    {
     "t": 11.3,
     "id": "a-label",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 11.5,
     "id": "tx2",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 14.6,
     "id": "tx2",
     "a": "exit",
     "d": 0.4
    },
    {
     "t": 15.4,
     "id": "full",
     "a": "move",
     "d": 0.01,
     "to": [
      130,
      0
     ]
    },
    {
     "t": 15.4,
     "id": "full-label",
     "a": "move",
     "d": 0.01,
     "to": [
      130,
      0
     ]
    },
    {
     "t": 15.4,
     "id": "arrow-f1",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 15.8,
     "id": "modisp2",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 16.2,
     "id": "flash2",
     "a": "pulse",
     "d": 0.6
    },
    {
     "t": 16.9,
     "id": "arrow-f2L",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 17.3,
     "id": "full",
     "a": "show",
     "d": 0.8
    },
    {
     "t": 17.7,
     "id": "full-label",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 19.4,
     "id": "arrow-f2L",
     "a": "exit",
     "d": 0.01
    },
    {
     "t": 19.4,
     "id": "arrow-f2S",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 19.4,
     "id": "arrow-f2S",
     "a": "clip",
     "d": 0.8,
     "inset": [
      0,
      130,
      0,
      0
     ],
     "e": "inout"
    },
    {
     "t": 19.4,
     "id": "arrow-f2H",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 19.4,
     "id": "arrow-f2H",
     "a": "move",
     "d": 0.8,
     "to": [
      -130,
      0
     ],
     "e": "inout"
    },
    {
     "t": 19.4,
     "id": "full",
     "a": "move",
     "d": 0.8,
     "to": [
      0,
      0
     ],
     "e": "inout"
    },
    {
     "t": 19.4,
     "id": "full-label",
     "a": "move",
     "d": 0.8,
     "to": [
      0,
      0
     ],
     "e": "inout"
    },
    {
     "t": 20.6,
     "id": "win-f",
     "a": "draw",
     "d": 0.6
    },
    {
     "t": 21.2,
     "id": "win-f-pulse",
     "a": "pulse",
     "d": 0.6
    },
    {
     "t": 22.0,
     "id": "sq-b",
     "a": "enter",
     "d": 0.9,
     "e": "inout"
    },
    {
     "t": 22.9,
     "id": "guide-b",
     "a": "draw",
     "d": 0.5
    },
    {
     "t": 22.9,
     "id": "b-label",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 24.2,
     "id": "flash-a",
     "a": "pulse",
     "d": 0.8
    },
    {
     "t": 24.2,
     "id": "flash-b",
     "a": "pulse",
     "d": 0.8
    },
    {
     "t": 25.0,
     "id": "arrow-d1",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 25.0,
     "id": "arrow-d2",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 25.3,
     "id": "same-label",
     "a": "show",
     "d": 0.5
    }
   ],
   "images": {
    "img-tile": "assets/library/r18_crop_win.png",
    "img-mosaic": "assets/library/r18_crop_mosaic.png",
    "img-full": "assets/library/r18_crop_full.jpg",
    "img-a": "assets/library/r18_crop_patch.jpg",
    "img-b": "assets/library/r18_crop_patch.jpg"
   },
   "end": 14.4,
   "svg": "<svg class=\"f-fig\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 400\" role=\"img\" aria-labelledby=\"t-title t-desc\">\n<title id=\"t-title\">Rendering only a crop window</title>\n<desc id=\"t-desc\">The raw mosaic of raw.dng is shown with a window marked on it. The raw crop is carved out of the raw mosaic and only that raw window goes through MOD-ISP, giving the patch. Then the whole raw.dng is rendered and the same window is cut from the full image. Arrows up and down between the patch and the cut window say the two outputs are identical.</desc>\n<defs>\n<marker id=\"f-ah\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-rem\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-rem\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-ins\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-ins\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<clipPath id=\"clip-mosaic\"><rect x=\"116\" y=\"50\" width=\"408.0\" height=\"272.0\" rx=\"13.6\"/></clipPath>\n<clipPath id=\"clip-tile\"><rect x=\"38\" y=\"236\" width=\"96\" height=\"96\" rx=\"4\"/></clipPath>\n<clipPath id=\"clip-full\"><rect x=\"366\" y=\"56\" width=\"120\" height=\"80\" rx=\"4\"/></clipPath>\n<clipPath id=\"clip-b\"><rect x=\"512\" y=\"66\" width=\"96\" height=\"96\" rx=\"4\"/></clipPath>\n<clipPath id=\"clip-a\"><rect x=\"512\" y=\"236\" width=\"96\" height=\"96\" rx=\"4\"/></clipPath>\n</defs>\n\n<!-- the input: raw.dng, opened into its raw mosaic, with the crop window marked on it. Drawn k=3.4 times larger and centred; at line 3 group \"src\" shrinks to the top-left (move: s=1/k, t=F-B) -->\n<g id=\"src\"><rect x=\"116\" y=\"50\" width=\"408.0\" height=\"272.0\" fill=\"none\" stroke=\"none\"/>\n<g id=\"mosaic\"><image id=\"img-mosaic\" class=\"f-pix\" href=\"assets/library/r18_crop_mosaic.png\" style=\"image-rendering:auto\" x=\"116\" y=\"50\" width=\"408.0\" height=\"272.0\" preserveAspectRatio=\"none\" clip-path=\"url(#clip-mosaic)\"/><rect class=\"f-frame\" style=\"stroke-width:6.8\" x=\"116\" y=\"50\" width=\"408.0\" height=\"272.0\" rx=\"13.6\"/></g>\n<g id=\"win-m\"><rect style=\"fill:none;stroke:#fff;stroke-opacity:.95;stroke-width:4.5\" x=\"273.31\" y=\"137.50\" width=\"91.07\" height=\"91.67\"/><rect style=\"fill:none;stroke:#1D3A8A;stroke-width:2\" x=\"273.31\" y=\"137.50\" width=\"91.07\" height=\"91.67\"/></g>\n<rect id=\"win-m-pulse\" style=\"fill:none;stroke:#1D3A8A;stroke-width:5\" x=\"270.31\" y=\"134.50\" width=\"97.07\" height=\"97.67\"/>\n</g>\n<!-- the DNG icon is drawn small next to the zoomed mosaic and grows back to its normal size when the mosaic shrinks -->\n<g id=\"dng-z\"><g class=\"f-dng\" transform=\"translate(96.4 24.8) scale(1.4)\"><g transform=\"translate(-1.40 -1.60) scale(0.1)\"><defs>\n    <linearGradient id=\"dng_ring_crop1\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_crop1\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_crop1\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_crop1);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_crop1);\" />\n    <g clip-path=\"url(#dng_ap_clip_crop1)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g>\n</g>\n<!-- line 2: the crop window, its values written on it, and one sentence; both leave when the mosaic shrinks -->\n<g id=\"crop-vals\"><g style=\"fill:none;stroke:#fff;stroke-width:1.6\"><path d=\"M116.00 137.50L273.31 137.50\"/><path d=\"M116.00 137.50L124.00 140.50L124.00 134.50z\" style=\"fill:#fff;stroke:none\"/><path d=\"M116.00 131.50L116.00 143.50\"/><path d=\"M273.31 137.50L265.31 134.50L265.31 140.50z\" style=\"fill:#fff;stroke:none\"/><path d=\"M273.31 131.50L273.31 143.50\"/><path d=\"M273.31 50.00L273.31 137.50\"/><path d=\"M273.31 50.00L270.31 58.00L276.31 58.00z\" style=\"fill:#fff;stroke:none\"/><path d=\"M267.31 50.00L279.31 50.00\"/><path d=\"M273.31 137.50L276.31 129.50L270.31 129.50z\" style=\"fill:#fff;stroke:none\"/><path d=\"M267.31 137.50L279.31 137.50\"/><path d=\"M273.31 231.17V247.17M364.38 231.17V247.17M366.38 137.50H382.38M366.38 229.17H382.38\" style=\"stroke-width:1\"/><path d=\"M273.31 243.17L364.38 243.17\"/><path d=\"M273.31 243.17L281.31 246.17L281.31 240.17z\" style=\"fill:#fff;stroke:none\"/><path d=\"M273.31 237.17L273.31 249.17\"/><path d=\"M364.38 243.17L356.38 240.17L356.38 246.17z\" style=\"fill:#fff;stroke:none\"/><path d=\"M364.38 237.17L364.38 249.17\"/><path d=\"M378.38 137.50L378.38 229.17\"/><path d=\"M378.38 137.50L375.38 145.50L381.38 145.50z\" style=\"fill:#fff;stroke:none\"/><path d=\"M372.38 137.50L384.38 137.50\"/><path d=\"M378.38 229.17L381.38 221.17L375.38 221.17z\" style=\"fill:#fff;stroke:none\"/><path d=\"M372.38 229.17L384.38 229.17\"/></g><rect x=\"154.65\" y=\"126.50\" width=\"80\" height=\"22\" rx=\"4\" style=\"fill:var(--surface-0,#fff);fill-opacity:.94;stroke:none\"/><text class=\"f-t\" style=\"font-size:15px\" x=\"194.65\" y=\"143.00\" text-anchor=\"middle\">left 1900</text><rect x=\"236.31\" y=\"82.75\" width=\"74\" height=\"22\" rx=\"4\" style=\"fill:var(--surface-0,#fff);fill-opacity:.94;stroke:none\"/><text class=\"f-t\" style=\"font-size:15px\" x=\"273.31\" y=\"99.25\" text-anchor=\"middle\">top 1050</text><rect x=\"274.84\" y=\"245.17\" width=\"88\" height=\"22\" rx=\"4\" style=\"fill:var(--surface-0,#fff);fill-opacity:.94;stroke:none\"/><text class=\"f-t\" style=\"font-size:15px\" x=\"318.84\" y=\"261.67\" text-anchor=\"middle\">width 1100</text><rect x=\"386.38\" y=\"172.33\" width=\"96\" height=\"22\" rx=\"4\" style=\"fill:var(--surface-0,#fff);fill-opacity:.94;stroke:none\"/><text class=\"f-t\" style=\"font-size:15px\" x=\"434.38\" y=\"188.83\" text-anchor=\"middle\">height 1100</text></g>\n<text id=\"crop-def\" class=\"f-t\" x=\"320\" y=\"372\" text-anchor=\"middle\">You can define a crop by its top, left, height and width.</text>\n\n<!-- line 3: the raw window is carved out of the mosaic and rendered alone (bottom row) -->\n<g id=\"guide-m\"><path d=\"M84.27 108.70L38 236\" fill=\"none\" stroke=\"var(--fig-muted,#5A6275)\" stroke-width=\"1.5\" stroke-dasharray=\"5 4\"/><path d=\"M111.05 108.70L134 236\" fill=\"none\" stroke=\"var(--fig-muted,#5A6275)\" stroke-width=\"1.5\" stroke-dasharray=\"5 4\"/></g>\n<rect id=\"win-s\" style=\"fill:none;stroke:#fff;stroke-width:2\" x=\"84.27\" y=\"81.74\" width=\"26.79\" height=\"26.96\"/>\n<text id=\"dng-name\" class=\"f-t\" style=\"paint-order:stroke;stroke:var(--surface-0,#fff);stroke-width:6px;stroke-linejoin:round\" x=\"320\" y=\"344\" text-anchor=\"middle\">raw.dng</text>\n<text id=\"full-frame\" class=\"f-t\" x=\"158\" y=\"48\" text-anchor=\"end\">full frame</text>\n<g id=\"tile\" data-from-rect=\"84.27,81.74,26.79,26.96\"><image id=\"img-tile\" class=\"f-pix\" href=\"assets/library/r18_crop_win.png\" style=\"image-rendering:auto\" x=\"38\" y=\"236\" width=\"96\" height=\"96\" preserveAspectRatio=\"none\" clip-path=\"url(#clip-tile)\"/><rect class=\"f-frame\" x=\"38\" y=\"236\" width=\"96\" height=\"96\" rx=\"4\"/></g>\n<text id=\"tile-label\" class=\"f-t\" x=\"86\" y=\"354\" text-anchor=\"middle\">raw crop</text>\n<path id=\"arrow-t1\" class=\"f-arrow\" style=\"stroke-width:3.2\" marker-end=\"url(#f-ah)\" d=\"M137 284H189\"/>\n<g id=\"modisp1\"><rect class=\"f-modisp\" x=\"198\" y=\"256\" width=\"128\" height=\"56\" rx=\"10\"/><text class=\"f-modisp-t\" x=\"262\" y=\"292\" text-anchor=\"middle\">MOD-ISP</text></g>\n<rect id=\"flash1\" class=\"f-modisp-flash\" x=\"198\" y=\"256\" width=\"128\" height=\"56\" rx=\"10\"/>\n<path id=\"arrow-t2\" class=\"f-arrow\" style=\"stroke-width:3.2\" marker-end=\"url(#f-ah)\" d=\"M329 284H503\"/>\n<g id=\"sq-a\"><image id=\"img-a\" href=\"assets/library/r18_crop_patch.jpg\" x=\"512\" y=\"236\" width=\"96\" height=\"96\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#clip-a)\"/><rect class=\"f-frame\" x=\"512\" y=\"236\" width=\"96\" height=\"96\" rx=\"4\"/></g>\n<text id=\"a-label\" class=\"f-t\" x=\"560\" y=\"354\" text-anchor=\"middle\">crop, then<tspan x=\"560\" dy=\"20\">rendered</tspan></text>\n<rect id=\"flash-a\" class=\"f-frame-hi\" x=\"509\" y=\"233\" width=\"102\" height=\"102\" rx=\"6\"/>\n\n<text id=\"tx2\" class=\"f-t\" x=\"344\" y=\"86\" text-anchor=\"middle\">Only the crop is processed,<tspan x=\"344\" dy=\"24\">so it is cheaper than rendering the full image</tspan></text>\n<!-- line 4: only now the whole raw.dng is rendered (top row) -->\n<path id=\"arrow-f1\" class=\"f-arrow\" style=\"stroke-width:3.2\" marker-end=\"url(#f-ah)\" d=\"M161 96H189\"/>\n<g id=\"modisp2\"><rect class=\"f-modisp\" x=\"198\" y=\"68\" width=\"128\" height=\"56\" rx=\"10\"/><text class=\"f-modisp-t\" x=\"262\" y=\"104\" text-anchor=\"middle\">MOD-ISP</text></g>\n<rect id=\"flash2\" class=\"f-modisp-flash\" x=\"198\" y=\"68\" width=\"128\" height=\"56\" rx=\"10\"/>\n<path id=\"arrow-f2L\" class=\"f-arrow\" style=\"stroke-width:3.2\" marker-end=\"url(#f-ah)\" d=\"M329 96H487\"/>\n<path id=\"arrow-f2S\" class=\"f-arrow\" style=\"stroke-width:3.2\" d=\"M329 96H487\"/>\n<g id=\"arrow-f2H\"><path class=\"f-head\" transform=\"translate(486 91.5)\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></g>\n<g id=\"full\"><image id=\"img-full\" href=\"assets/library/r18_crop_full.jpg\" x=\"366\" y=\"56\" width=\"120\" height=\"80\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#clip-full)\"/><rect class=\"f-frame\" x=\"366\" y=\"56\" width=\"120\" height=\"80\" rx=\"4\"/></g>\n<text id=\"full-label\" class=\"f-t\" x=\"426\" y=\"44\" text-anchor=\"middle\">full image</text>\n\n<!-- line 5: the same window is cut from the full image -->\n<g id=\"win-f\"><rect style=\"fill:none;stroke:#fff;stroke-opacity:.95;stroke-width:5.5\" x=\"412.27\" y=\"81.74\" width=\"26.79\" height=\"26.96\"/><rect style=\"fill:none;stroke:#1D3A8A;stroke-width:2.5\" x=\"412.27\" y=\"81.74\" width=\"26.79\" height=\"26.96\"/></g>\n<rect id=\"win-f-pulse\" style=\"fill:none;stroke:#1D3A8A;stroke-width:4\" x=\"409.27\" y=\"78.74\" width=\"32.79\" height=\"32.96\"/>\n<g id=\"guide-b\"><path d=\"M439.05 81.74L512 66\" fill=\"none\" stroke=\"var(--fig-muted,#5A6275)\" stroke-width=\"1.5\" stroke-dasharray=\"5 4\"/><path d=\"M439.05 108.70L512 162\" fill=\"none\" stroke=\"var(--fig-muted,#5A6275)\" stroke-width=\"1.5\" stroke-dasharray=\"5 4\"/></g>\n<g id=\"sq-b\" data-from-rect=\"412.27,81.74,26.79,26.96\"><image id=\"img-b\" href=\"assets/library/r18_crop_patch.jpg\" x=\"512\" y=\"66\" width=\"96\" height=\"96\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#clip-b)\"/><rect class=\"f-frame\" x=\"512\" y=\"66\" width=\"96\" height=\"96\" rx=\"4\"/></g>\n<text id=\"b-label\" class=\"f-t\" x=\"560\" y=\"38\" text-anchor=\"middle\">full render,<tspan x=\"560\" dy=\"20\">then cropped</tspan></text>\n<rect id=\"flash-b\" class=\"f-frame-hi\" x=\"509\" y=\"63\" width=\"102\" height=\"102\" rx=\"6\"/>\n\n<!-- line 6: torch.allclose is True: one arrow down, one arrow up, \"identical outputs\" between the two images -->\n<path id=\"arrow-d1\" class=\"f-arrow\" style=\"stroke-width:3.2\" marker-end=\"url(#f-ah)\" d=\"M578 168V227\"/>\n<path id=\"arrow-d2\" class=\"f-arrow\" style=\"stroke-width:3.2\" marker-end=\"url(#f-ah)\" d=\"M542 233V171\"/>\n<text id=\"same-label\" class=\"f-tb\" x=\"520\" y=\"205\" text-anchor=\"end\">identical outputs</text>\n</svg>\n"
  },
  {
   "id": "batch",
   "label": "Batch processing",
   "caption": "MOD-ISP can batch multiple DNGs and then process them in a single forward pass.",
   "code": [
    "import modisp",
    "paths = [\"a.dng\", \"b.dng\", \"c.dng\", \"d.dng\"]",
    "srgb_outputs = modisp(paths)  # any mix of cameras"
   ],
   "beats": [
    [
     0.4,
     1
    ],
    [
     2.2,
     2
    ],
    [
     4.2,
     3
    ]
   ],
   "end": 8.2,
   "hold": 2.5,
   "init": [],
   "events": [
    {
     "t": 2.5,
     "id": "hdr-in",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 2.5,
     "id": "row-0",
     "a": "enter",
     "d": 0.4,
     "e": "out"
    },
    {
     "t": 2.65,
     "id": "row-1",
     "a": "enter",
     "d": 0.4,
     "e": "out"
    },
    {
     "t": 2.8,
     "id": "row-2",
     "a": "enter",
     "d": 0.4,
     "e": "out"
    },
    {
     "t": 2.95,
     "id": "row-3",
     "a": "enter",
     "d": 0.4,
     "e": "out"
    },
    {
     "t": 4.3,
     "id": "ins",
     "a": "move",
     "d": 0.7,
     "to": [
      -175,
      0
     ]
    },
    {
     "t": 5.2,
     "id": "isp",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 5.2,
     "id": "merge",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 5.3,
     "id": "s0",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 5.3,
     "id": "s1",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 5.3,
     "id": "s2",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 5.3,
     "id": "s3",
     "a": "draw",
     "d": 0.4
    },
    {
     "t": 5.6,
     "id": "main-in",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 6.0,
     "id": "isp-flash",
     "a": "pulse",
     "d": 0.4
    },
    {
     "t": 6.4,
     "id": "main-out",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 6.6,
     "id": "hdr-out",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 6.7,
     "id": "o0",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 6.7,
     "id": "o1",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 6.7,
     "id": "o2",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 6.7,
     "id": "o3",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 7.0,
     "id": "out-0",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 7.15,
     "id": "out-1",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 7.3,
     "id": "out-2",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 7.45,
     "id": "out-3",
     "a": "show",
     "d": 0.4
    }
   ],
   "images": {
    "in-0": "assets/library/r18_batch_mosaic_nikon_p1000.png",
    "in-1": "assets/library/r18_batch_mosaic_pixel_8_pro.png",
    "in-2": "assets/library/r18_batch_mosaic_hasselblad_l2d.png",
    "in-3": "assets/library/r18_batch_mosaic_iphone_15_plus.png"
   },
   "svg": "<svg class=\"f-fig\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 400\" role=\"img\" aria-labelledby=\"t-title t-desc\">\n<title id=\"t-title\">Rendering several DNGs in one call</title>\n<desc id=\"t-desc\">Four raw mosaics from four cameras, each with a DNG icon, merge into one MOD-ISP block, and four sRGB images come back in the same order.</desc>\n<defs>\n\n<marker id=\"f-ah\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-rem\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-rem\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-ins\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-ins\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<clipPath id=\"cp-i0\"><rect x=\"100\" y=\"46\" width=\"90\" height=\"56\" rx=\"3\"/></clipPath><clipPath id=\"cp-o0\"><rect x=\"502\" y=\"46\" width=\"90\" height=\"56\" rx=\"3\"/></clipPath>\n<clipPath id=\"cp-i1\"><rect x=\"100\" y=\"132\" width=\"90\" height=\"56\" rx=\"3\"/></clipPath><clipPath id=\"cp-o1\"><rect x=\"502\" y=\"132\" width=\"90\" height=\"56\" rx=\"3\"/></clipPath>\n<clipPath id=\"cp-i2\"><rect x=\"100\" y=\"218\" width=\"90\" height=\"56\" rx=\"3\"/></clipPath><clipPath id=\"cp-o2\"><rect x=\"502\" y=\"218\" width=\"90\" height=\"56\" rx=\"3\"/></clipPath>\n<clipPath id=\"cp-i3\"><rect x=\"100\" y=\"304\" width=\"90\" height=\"56\" rx=\"3\"/></clipPath><clipPath id=\"cp-o3\"><rect x=\"502\" y=\"304\" width=\"90\" height=\"56\" rx=\"3\"/></clipPath>\n</defs>\n<g id=\"isp\"><rect class=\"f-modisp\" x=\"282\" y=\"175\" width=\"128\" height=\"56\" rx=\"10\"/><text class=\"f-modisp-t\" x=\"346\" y=\"210\" text-anchor=\"middle\">MOD-ISP</text></g>\n<rect id=\"isp-flash\" class=\"f-modisp-flash\" x=\"282\" y=\"175\" width=\"128\" height=\"56\" rx=\"10\"/>\n<g id=\"ins\"><g transform=\"translate(175 0)\">\n<text id=\"hdr-in\" class=\"f-t\" x=\"145\" y=\"26\" text-anchor=\"middle\">DNG files</text>\n<g id=\"row-0\" data-from=\"-12,0\"><image id=\"in-0\" class=\"f-pix\" href=\"assets/library/r18_batch_mosaic_nikon_p1000.png\" style=\"image-rendering:auto\" x=\"100\" y=\"46\" width=\"90\" height=\"56\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#cp-i0)\"/><rect class=\"f-frame\" x=\"100\" y=\"46\" width=\"90\" height=\"56\" rx=\"3\"/><g class=\"f-dng\" transform=\"translate(89 32) scale(0.8)\"><g transform=\"translate(-1.47 -1.68) scale(0.105)\"><defs>\n    <linearGradient id=\"dng_ring_batch1\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_batch1\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_batch1\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_batch1);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_batch1);\" />\n    <g clip-path=\"url(#dng_ap_clip_batch1)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g></g>\n<g id=\"row-1\" data-from=\"-12,0\"><image id=\"in-1\" class=\"f-pix\" href=\"assets/library/r18_batch_mosaic_pixel_8_pro.png\" style=\"image-rendering:auto\" x=\"100\" y=\"132\" width=\"90\" height=\"56\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#cp-i1)\"/><rect class=\"f-frame\" x=\"100\" y=\"132\" width=\"90\" height=\"56\" rx=\"3\"/><g class=\"f-dng\" transform=\"translate(89 118) scale(0.8)\"><g transform=\"translate(-1.47 -1.68) scale(0.105)\"><defs>\n    <linearGradient id=\"dng_ring_batch2\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_batch2\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_batch2\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_batch2);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_batch2);\" />\n    <g clip-path=\"url(#dng_ap_clip_batch2)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g></g>\n<g id=\"row-2\" data-from=\"-12,0\"><image id=\"in-2\" class=\"f-pix\" href=\"assets/library/r18_batch_mosaic_hasselblad_l2d.png\" style=\"image-rendering:auto\" x=\"100\" y=\"218\" width=\"90\" height=\"56\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#cp-i2)\"/><rect class=\"f-frame\" x=\"100\" y=\"218\" width=\"90\" height=\"56\" rx=\"3\"/><g class=\"f-dng\" transform=\"translate(89 204) scale(0.8)\"><g transform=\"translate(-1.47 -1.68) scale(0.105)\"><defs>\n    <linearGradient id=\"dng_ring_batch3\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_batch3\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_batch3\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_batch3);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_batch3);\" />\n    <g clip-path=\"url(#dng_ap_clip_batch3)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g></g>\n<g id=\"row-3\" data-from=\"-12,0\"><image id=\"in-3\" class=\"f-pix\" href=\"assets/library/r18_batch_mosaic_iphone_15_plus.png\" style=\"image-rendering:auto\" x=\"100\" y=\"304\" width=\"90\" height=\"56\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#cp-i3)\"/><rect class=\"f-frame\" x=\"100\" y=\"304\" width=\"90\" height=\"56\" rx=\"3\"/><g class=\"f-dng\" transform=\"translate(89 290) scale(0.8)\"><g transform=\"translate(-1.47 -1.68) scale(0.105)\"><defs>\n    <linearGradient id=\"dng_ring_batch4\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_batch4\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_batch4\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_batch4);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_batch4);\" />\n    <g clip-path=\"url(#dng_ap_clip_batch4)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g></g>\n</g></g>\n<text id=\"hdr-out\" class=\"f-t\" x=\"547\" y=\"26\" text-anchor=\"middle\">sRGB images</text>\n<path id=\"s0\" class=\"f-arrow\" d=\"M193 74 H216Q222 74 222 80 V203\"/>\n<path id=\"s1\" class=\"f-arrow\" d=\"M193 160 H222\"/>\n<path id=\"s2\" class=\"f-arrow\" d=\"M193 246 H222\"/>\n<path id=\"s3\" class=\"f-arrow\" d=\"M193 332 H216Q222 332 222 326 V203\"/>\n<path id=\"main-in\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M222 203H270\"/>\n<circle id=\"merge\" style=\"fill:var(--fig-ink,#111317)\" cx=\"222\" cy=\"203\" r=\"5\"/>\n<path id=\"main-out\" class=\"f-arrow\" d=\"M413 203H462\"/>\n<path id=\"o0\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M462 203V80Q462 74 468 74 H490\"/>\n<path id=\"o1\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M462 160 H490\"/>\n<path id=\"o2\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M462 246 H490\"/>\n<path id=\"o3\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M462 203V326Q462 332 468 332 H490\"/>\n<g id=\"out-0\"><image href=\"assets/library/r18_batch_out_nikon_p1000.jpg\" x=\"502\" y=\"46\" width=\"90\" height=\"56\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#cp-o0)\"/><rect class=\"f-frame\" x=\"502\" y=\"46\" width=\"90\" height=\"56\" rx=\"3\"/></g>\n<g id=\"out-1\"><image href=\"assets/library/r18_batch_out_pixel_8_pro.jpg\" x=\"502\" y=\"132\" width=\"90\" height=\"56\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#cp-o1)\"/><rect class=\"f-frame\" x=\"502\" y=\"132\" width=\"90\" height=\"56\" rx=\"3\"/></g>\n<g id=\"out-2\"><image href=\"assets/library/r18_batch_out_hasselblad_l2d.jpg\" x=\"502\" y=\"218\" width=\"90\" height=\"56\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#cp-o2)\"/><rect class=\"f-frame\" x=\"502\" y=\"218\" width=\"90\" height=\"56\" rx=\"3\"/></g>\n<g id=\"out-3\"><image href=\"assets/library/r18_batch_out_iphone_15_plus.jpg\" x=\"502\" y=\"304\" width=\"90\" height=\"56\" preserveAspectRatio=\"xMidYMid slice\" clip-path=\"url(#cp-o3)\"/><rect class=\"f-frame\" x=\"502\" y=\"304\" width=\"90\" height=\"56\" rx=\"3\"/></g>\n</svg>\n"
  },
  {
   "id": "train",
   "label": "Train through MOD-ISP",
   "caption": "MOD-ISP is differentiable, so we can train a raw network (a denoiser in this example) with a loss on the rendered sRGB image.",
   "code": [
    "import modisp, torch.nn.functional as F",
    "def train_loop(denoiser, opt):",
    "    clean_raw, meta = modisp.load_raw(\"clean.dng\")",
    "    noisy_raw, _ = modisp.load_raw(\"noisy.dng\")",
    "    pred_raw = denoiser(noisy_raw)",
    "    loss = F.mse_loss(modisp(pred_raw, meta), modisp(clean_raw, meta))",
    "    loss.backward(); opt.step(); opt.zero_grad()",
    "",
    "for step in range(num_steps):",
    "    train_loop(denoiser, opt)"
   ],
   "beats": [
    [
     0,
     1
    ],
    [
     0.1,
     2
    ],
    [
     0.2,
     3
    ],
    [
     1.8,
     4
    ],
    [
     3.6,
     5
    ],
    [
     6.8,
     6
    ],
    [
     12.5,
     7
    ],
    [
     15.9,
     9,
     {
      "type": 3,
      "read": 0.3,
      "gap": 0.1,
      "scale": 1
     }
    ],
    [
     16.35,
     10,
     {
      "w": 1,
      "read": 0.15,
      "gap": 0.1,
      "scale": 1
     }
    ],
    [
     22.45,
     9,
     {
      "type": 6,
      "read": 0.45,
      "gap": 0.05,
      "scale": 1
     }
    ],
    [
     22.9,
     10,
     {
      "w": 1,
      "read": 0.15,
      "gap": 0.1,
      "scale": 1
     }
    ],
    [
     26.993,
     9,
     {
      "type": 6,
      "read": 0.45,
      "gap": 0.05,
      "scale": 1
     }
    ],
    [
     27.443,
     10,
     {
      "w": 1,
      "read": 0.15,
      "gap": 0.1,
      "scale": 1
     }
    ],
    [
     31.535,
     9,
     {
      "type": 6,
      "read": 0.45,
      "gap": 0.05,
      "scale": 1
     }
    ],
    [
     31.985,
     10,
     {
      "w": 1,
      "read": 0.15,
      "gap": 0.1,
      "scale": 1
     }
    ]
   ],
   "end": 35.98,
   "hold": 3.0,
   "events": [
    {
     "t": 0.3,
     "id": "mos-clean",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 2.0,
     "id": "mos-noisy",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 3.8,
     "id": "n2",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 3.8,
     "id": "n2",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 4.2,
     "id": "restore",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 4.8,
     "id": "n3",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 4.8,
     "id": "n3",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 5.2,
     "id": "pred",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 7.0,
     "id": "a3",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 7.0,
     "id": "a3",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 7.4,
     "id": "isp-top",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 7.45,
     "id": "isp-top-fl",
     "a": "pulse",
     "d": 0.4
    },
    {
     "t": 8.0,
     "id": "a4",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 8.0,
     "id": "a4",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 8.4,
     "id": "out-top",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 9.0,
     "id": "c1",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 9.0,
     "id": "c1",
     "a": "draw",
     "d": 0.6
    },
    {
     "t": 8.85,
     "id": "isp-bot",
     "a": "show",
     "d": 0.45
    },
    {
     "t": 9.75,
     "id": "isp-bot-fl",
     "a": "pulse",
     "d": 0.4
    },
    {
     "t": 10.3,
     "id": "a7",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 10.3,
     "id": "a7",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 10.7,
     "id": "gt-out",
     "a": "show",
     "d": 0.5
    },
    {
     "t": 11.2,
     "id": "a8",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 11.2,
     "id": "a8",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 11.2,
     "id": "a9",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 11.2,
     "id": "a9",
     "a": "draw",
     "d": 0.3
    },
    {
     "t": 11.6,
     "id": "loss",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 12.8,
     "id": "grad",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 12.8,
     "id": "grad",
     "a": "draw",
     "d": 1.5
    },
    {
     "t": 13.1,
     "id": "g-lab",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 13.4,
     "id": "isp-top-fl",
     "a": "pulse",
     "d": 0.4
    },
    {
     "t": 14.15,
     "id": "fb3",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 14.22,
     "id": "lb2",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 14.29,
     "id": "fb2",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 14.36,
     "id": "lb1",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 14.43,
     "id": "fb1",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 14.5,
     "id": "lb0",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 14.57,
     "id": "fb0",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 14.7,
     "id": "w12_0",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 14.75,
     "id": "w8_0",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 14.75,
     "id": "w9_0",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 14.75,
     "id": "w10_0",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 16.4,
     "id": "grad",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 16.4,
     "id": "n2",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 16.4,
     "id": "c1",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 16.4,
     "id": "n3",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 16.4,
     "id": "a3",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 16.4,
     "id": "a4",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 16.4,
     "id": "a7",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 16.4,
     "id": "a8",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 16.4,
     "id": "a9",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 16.4,
     "id": "g-lab",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 16.9,
     "id": "rep",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 16.9,
     "id": "st1",
     "a": "show",
     "d": 0.4
    },
    {
     "t": 16.9,
     "id": "rot",
     "a": "move",
     "d": 5.45,
     "to": [
      0,
      0
     ],
     "r": 360,
     "e": "linear"
    },
    {
     "t": 17.0,
     "id": "n2",
     "a": "draw",
     "d": 0.32
    },
    {
     "t": 17.0,
     "id": "n2",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 17.2,
     "id": "fa0",
     "a": "pulse",
     "d": 0.608
    },
    {
     "t": 17.45,
     "id": "le0",
     "a": "pulse",
     "d": 0.608
    },
    {
     "t": 17.7,
     "id": "fa1",
     "a": "pulse",
     "d": 0.608
    },
    {
     "t": 17.95,
     "id": "le1",
     "a": "pulse",
     "d": 0.608
    },
    {
     "t": 18.2,
     "id": "fa2",
     "a": "pulse",
     "d": 0.608
    },
    {
     "t": 18.45,
     "id": "le2",
     "a": "pulse",
     "d": 0.608
    },
    {
     "t": 18.7,
     "id": "fa3",
     "a": "pulse",
     "d": 0.608
    },
    {
     "t": 18.8,
     "id": "n3",
     "a": "draw",
     "d": 0.32
    },
    {
     "t": 18.8,
     "id": "n3",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 19.0,
     "id": "c1",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 19.0,
     "id": "c1",
     "a": "draw",
     "d": 0.72
    },
    {
     "t": 19.3,
     "id": "a3",
     "a": "draw",
     "d": 0.32
    },
    {
     "t": 19.3,
     "id": "a3",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 19.7,
     "id": "isp-top-fl",
     "a": "pulse",
     "d": 0.64
    },
    {
     "t": 19.9,
     "id": "isp-bot-fl",
     "a": "pulse",
     "d": 0.64
    },
    {
     "t": 20.0,
     "id": "a4",
     "a": "draw",
     "d": 0.32
    },
    {
     "t": 20.0,
     "id": "a4",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 20.3,
     "id": "a7",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 20.3,
     "id": "a7",
     "a": "draw",
     "d": 0.32
    },
    {
     "t": 20.5,
     "id": "a8",
     "a": "draw",
     "d": 0.32
    },
    {
     "t": 20.5,
     "id": "a8",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 20.6,
     "id": "a9",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 20.6,
     "id": "a9",
     "a": "draw",
     "d": 0.32
    },
    {
     "t": 20.8,
     "id": "loss-fl",
     "a": "pulse",
     "d": 0.64
    },
    {
     "t": 21.0,
     "id": "grad",
     "a": "draw",
     "d": 0.85
    },
    {
     "t": 21.0,
     "id": "g-lab",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 21.0,
     "id": "grad",
     "a": "show",
     "d": 0.01
    },
    {
     "t": 21.35,
     "id": "isp-top-fl",
     "a": "pulse",
     "d": 0.35
    },
    {
     "t": 21.65,
     "id": "fb3",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 21.72,
     "id": "lb2",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 21.79,
     "id": "fb2",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 21.85,
     "id": "w11_0",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 21.86,
     "id": "lb1",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 21.9,
     "id": "w8_1",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 21.9,
     "id": "w10_1",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 21.93,
     "id": "fb1",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 21.95,
     "id": "w3_0",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 22.0,
     "id": "lb0",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 22.0,
     "id": "w0_0",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 22.0,
     "id": "w1_0",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 22.0,
     "id": "w2_0",
     "a": "show",
     "d": 0.35
    },
    {
     "t": 22.07,
     "id": "fb0",
     "a": "pulse",
     "d": 0.28
    },
    {
     "t": 23.0,
     "id": "grad",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 23.0,
     "id": "n2",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 23.0,
     "id": "c1",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 23.0,
     "id": "n3",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 23.0,
     "id": "a3",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 23.0,
     "id": "a4",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 23.0,
     "id": "a7",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 23.0,
     "id": "a8",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 23.0,
     "id": "a9",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 23.0,
     "id": "g-lab",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 23.0,
     "id": "st1",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 23.0,
     "id": "st2",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 23.35,
     "id": "rot",
     "a": "move",
     "d": 3.543,
     "to": [
      0,
      0
     ],
     "r": 360,
     "e": "linear"
    },
    {
     "t": 23.415,
     "id": "n2",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 23.415,
     "id": "n2",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 23.545,
     "id": "fa0",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 23.708,
     "id": "le0",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 23.87,
     "id": "fa1",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 24.033,
     "id": "le1",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 24.195,
     "id": "fa2",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 24.358,
     "id": "le2",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 24.52,
     "id": "fa3",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 24.585,
     "id": "n3",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 24.585,
     "id": "n3",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 24.715,
     "id": "c1",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 24.715,
     "id": "c1",
     "a": "draw",
     "d": 0.468
    },
    {
     "t": 24.91,
     "id": "a3",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 24.91,
     "id": "a3",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 25.17,
     "id": "isp-top-fl",
     "a": "pulse",
     "d": 0.416
    },
    {
     "t": 25.3,
     "id": "isp-bot-fl",
     "a": "pulse",
     "d": 0.416
    },
    {
     "t": 25.365,
     "id": "a4",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 25.365,
     "id": "a4",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 25.56,
     "id": "a7",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 25.56,
     "id": "a7",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 25.69,
     "id": "a8",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 25.69,
     "id": "a8",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 25.755,
     "id": "a9",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 25.755,
     "id": "a9",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 25.885,
     "id": "loss-fl",
     "a": "pulse",
     "d": 0.416
    },
    {
     "t": 26.015,
     "id": "grad",
     "a": "draw",
     "d": 0.552
    },
    {
     "t": 26.015,
     "id": "g-lab",
     "a": "show",
     "d": 0.195
    },
    {
     "t": 26.015,
     "id": "grad",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 26.242,
     "id": "isp-top-fl",
     "a": "pulse",
     "d": 0.227
    },
    {
     "t": 26.438,
     "id": "fb3",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 26.483,
     "id": "lb2",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 26.529,
     "id": "fb2",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 26.568,
     "id": "w11_1",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 26.568,
     "id": "w13_0",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 26.574,
     "id": "lb1",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 26.6,
     "id": "w8_2",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 26.6,
     "id": "w9_0",
     "a": "exit",
     "d": 0.227
    },
    {
     "t": 26.62,
     "id": "fb1",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 26.633,
     "id": "w6_0",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 26.665,
     "id": "lb0",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 26.665,
     "id": "w0_1",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 26.665,
     "id": "w1_1",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 26.711,
     "id": "fb0",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 24.78,
     "id": "im-p2",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 25.625,
     "id": "im-o2",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 27.543,
     "id": "grad",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 27.543,
     "id": "n2",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 27.543,
     "id": "c1",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 27.543,
     "id": "n3",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 27.543,
     "id": "a3",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 27.543,
     "id": "a4",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 27.543,
     "id": "a7",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 27.543,
     "id": "a8",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 27.543,
     "id": "a9",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 27.543,
     "id": "g-lab",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 27.543,
     "id": "st2",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 27.543,
     "id": "st3",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 27.892500000000002,
     "id": "rot",
     "a": "move",
     "d": 3.542,
     "to": [
      0,
      0
     ],
     "r": 360,
     "e": "linear"
    },
    {
     "t": 27.957,
     "id": "n2",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 27.957,
     "id": "n2",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 28.088,
     "id": "fa0",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 28.25,
     "id": "le0",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 28.413,
     "id": "fa1",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 28.575,
     "id": "le1",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 28.738,
     "id": "fa2",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 28.9,
     "id": "le2",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 29.063,
     "id": "fa3",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 29.128,
     "id": "n3",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 29.128,
     "id": "n3",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 29.258,
     "id": "c1",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 29.258,
     "id": "c1",
     "a": "draw",
     "d": 0.468
    },
    {
     "t": 29.453,
     "id": "a3",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 29.453,
     "id": "a3",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 29.713,
     "id": "isp-top-fl",
     "a": "pulse",
     "d": 0.416
    },
    {
     "t": 29.843,
     "id": "isp-bot-fl",
     "a": "pulse",
     "d": 0.416
    },
    {
     "t": 29.907,
     "id": "a4",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 29.907,
     "id": "a4",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 30.103,
     "id": "a7",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 30.103,
     "id": "a7",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 30.233,
     "id": "a8",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 30.233,
     "id": "a8",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 30.298,
     "id": "a9",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 30.298,
     "id": "a9",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 30.428,
     "id": "loss-fl",
     "a": "pulse",
     "d": 0.416
    },
    {
     "t": 30.558,
     "id": "grad",
     "a": "draw",
     "d": 0.552
    },
    {
     "t": 30.558,
     "id": "g-lab",
     "a": "show",
     "d": 0.195
    },
    {
     "t": 30.558,
     "id": "grad",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 30.785,
     "id": "isp-top-fl",
     "a": "pulse",
     "d": 0.227
    },
    {
     "t": 30.98,
     "id": "fb3",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 31.026,
     "id": "lb2",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 31.071,
     "id": "fb2",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 31.117,
     "id": "lb1",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 31.142,
     "id": "w8_2",
     "a": "exit",
     "d": 0.227
    },
    {
     "t": 31.162,
     "id": "fb1",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 31.175,
     "id": "w6_1",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 31.207,
     "id": "lb0",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 31.207,
     "id": "w0_2",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 31.253,
     "id": "fb0",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 29.323,
     "id": "im-p3",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 30.168,
     "id": "im-o3",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 32.085,
     "id": "grad",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 32.085,
     "id": "n2",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 32.085,
     "id": "c1",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 32.085,
     "id": "n3",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 32.085,
     "id": "a3",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 32.085,
     "id": "a4",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 32.085,
     "id": "a7",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 32.085,
     "id": "a8",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 32.085,
     "id": "a9",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 32.085,
     "id": "g-lab",
     "a": "exit",
     "d": 0.25
    },
    {
     "t": 32.085,
     "id": "st3",
     "a": "exit",
     "d": 0.3
    },
    {
     "t": 32.085,
     "id": "st4",
     "a": "show",
     "d": 0.3
    },
    {
     "t": 32.435,
     "id": "rot",
     "a": "move",
     "d": 3.543,
     "to": [
      0,
      0
     ],
     "r": 360,
     "e": "linear"
    },
    {
     "t": 32.5,
     "id": "n2",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 32.5,
     "id": "n2",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 32.63,
     "id": "fa0",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 32.793,
     "id": "le0",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 32.955,
     "id": "fa1",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 33.117,
     "id": "le1",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 33.28,
     "id": "fa2",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 33.443,
     "id": "le2",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 33.605,
     "id": "fa3",
     "a": "pulse",
     "d": 0.395
    },
    {
     "t": 33.67,
     "id": "n3",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 33.67,
     "id": "n3",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 33.8,
     "id": "c1",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 33.8,
     "id": "c1",
     "a": "draw",
     "d": 0.468
    },
    {
     "t": 33.995,
     "id": "a3",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 33.995,
     "id": "a3",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 34.255,
     "id": "isp-top-fl",
     "a": "pulse",
     "d": 0.416
    },
    {
     "t": 34.385,
     "id": "isp-bot-fl",
     "a": "pulse",
     "d": 0.416
    },
    {
     "t": 34.45,
     "id": "a4",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 34.45,
     "id": "a4",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 34.645,
     "id": "a7",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 34.645,
     "id": "a7",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 34.775,
     "id": "a8",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 34.775,
     "id": "a8",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 34.84,
     "id": "a9",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 34.84,
     "id": "a9",
     "a": "draw",
     "d": 0.208
    },
    {
     "t": 34.97,
     "id": "loss-fl",
     "a": "pulse",
     "d": 0.416
    },
    {
     "t": 35.1,
     "id": "grad",
     "a": "draw",
     "d": 0.552
    },
    {
     "t": 35.1,
     "id": "g-lab",
     "a": "show",
     "d": 0.195
    },
    {
     "t": 35.1,
     "id": "grad",
     "a": "show",
     "d": 0.007
    },
    {
     "t": 35.328,
     "id": "isp-top-fl",
     "a": "pulse",
     "d": 0.227
    },
    {
     "t": 35.523,
     "id": "fb3",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 35.568,
     "id": "lb2",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 35.614,
     "id": "fb2",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 35.659,
     "id": "lb1",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 35.685,
     "id": "w7_0",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 35.705,
     "id": "fb1",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 35.718,
     "id": "w3_1",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 35.75,
     "id": "lb0",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 35.75,
     "id": "w0_2",
     "a": "exit",
     "d": 0.227
    },
    {
     "t": 35.796,
     "id": "fb0",
     "a": "pulse",
     "d": 0.182
    },
    {
     "t": 33.865,
     "id": "im-p4",
     "a": "show",
     "d": 0.227
    },
    {
     "t": 34.71,
     "id": "im-o4",
     "a": "show",
     "d": 0.227
    }
   ],
   "images": {
    "im-noisy": "assets/library/r18_train_noisy.png",
    "im-gt-raw": "assets/library/r18_train_gt_raw.png",
    "im-gt": "assets/library/r18_train_gt.jpg",
    "im-p1": "assets/library/r18_train_p1.png",
    "im-o1": "assets/library/r18_train_o1.jpg",
    "im-p2": "assets/library/r18_train_p2.png",
    "im-o2": "assets/library/r18_train_o2.jpg",
    "im-p3": "assets/library/r18_train_p3.png",
    "im-o3": "assets/library/r18_train_o3.jpg",
    "im-p4": "assets/library/r18_train_p4.png",
    "im-o4": "assets/library/r18_train_o4.jpg"
   },
   "svg": "<svg class=\"f-fig\" viewBox=\"0 0 640 400\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"Training a denoiser through MOD-ISP: forward pass to the loss in sRGB and the gradient flowing back\">\n<defs>\n<marker id=\"f-ah\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-rem\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-rem\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<marker id=\"f-ah-ins\" markerUnits=\"userSpaceOnUse\" viewBox=\"0 0 10 9\" refX=\"1\" refY=\"4.5\" markerWidth=\"10\" markerHeight=\"9\" orient=\"auto\"><path class=\"f-head-ins\" d=\"M0 0L10 4.5L0 9L1.5 4.5z\"/></marker>\n<clipPath id=\"cp-noisy\"><rect x=\"25\" y=\"30\" width=\"100\" height=\"92\" rx=\"4\"/></clipPath>\n<clipPath id=\"cp-gtraw\"><rect x=\"25\" y=\"262\" width=\"100\" height=\"92\" rx=\"4\"/></clipPath>\n<clipPath id=\"cp-pred\"><rect x=\"259\" y=\"30\" width=\"100\" height=\"92\" rx=\"4\"/></clipPath>\n<clipPath id=\"cp-out\"><rect x=\"515\" y=\"30\" width=\"100\" height=\"92\" rx=\"4\"/></clipPath>\n<clipPath id=\"cp-gt\"><rect x=\"515\" y=\"262\" width=\"100\" height=\"92\" rx=\"4\"/></clipPath>\n</defs>\n<g id=\"mos-clean\"><image id=\"im-gt-raw\" class=\"f-pix\" style=\"image-rendering:auto\" x=\"25\" y=\"262\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-gtraw)\"/><rect class=\"f-frame\" x=\"25\" y=\"262\" width=\"100\" height=\"92\" rx=\"5\"/><g transform=\"translate(18 253) scale(.8)\"><g transform=\"translate(-1.40 -1.60) scale(0.1)\"><defs>\n    <linearGradient id=\"dng_ring_train1\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_train1\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_train1\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_train1);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_train1);\" />\n    <g clip-path=\"url(#dng_ap_clip_train1)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g><text class=\"f-t\" x=\"75\" y=\"376\" text-anchor=\"middle\">clean.dng</text></g>\n<g id=\"mos-noisy\"><image id=\"im-noisy\" class=\"f-pix\" style=\"image-rendering:auto\" x=\"25\" y=\"30\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-noisy)\"/><rect class=\"f-frame\" x=\"25\" y=\"30\" width=\"100\" height=\"92\" rx=\"5\"/><g transform=\"translate(18 21) scale(.8)\"><g transform=\"translate(-1.40 -1.60) scale(0.1)\"><defs>\n    <linearGradient id=\"dng_ring_train2\" x1=\"0%\" y1=\"20%\" x2=\"100%\" y2=\"80%\">\n      <stop offset=\"0%\" stop-color=\"#8ab0ff\" />\n      <stop offset=\"50%\" stop-color=\"#6c92e6\" />\n      <stop offset=\"100%\" stop-color=\"#48b8c7\" />\n    </linearGradient>\n    <linearGradient id=\"dng_core_train2\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n      <stop offset=\"0%\" stop-color=\"#1e293b\" />\n      <stop offset=\"100%\" stop-color=\"#1e4e5f\" />\n    </linearGradient>\n    <clipPath id=\"dng_ap_clip_train2\">\n      <circle cx=\"305\" cy=\"316\" r=\"126\" />\n    </clipPath>\n  </defs>\n    \n    <path d=\"M118,16 L372,16 L482,126 L482,476 Q482,488 470,488 L130,488 Q118,488 118,476 L118,16 Z\" style=\"fill:#f8fafc;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n    <path d=\"M372,16 L372,114 Q372,126 384,126 L482,126 Z\" style=\"fill:#dbeafe;stroke:#1e293b;stroke-width:12px;stroke-linejoin:round;\" />\n\n    \n    <circle cx=\"305\" cy=\"316\" r=\"126\" style=\"fill:url(#dng_ring_train2);stroke:#1e293b;stroke-width:10px;\" />\n    <circle cx=\"305\" cy=\"316\" r=\"104\" style=\"fill:url(#dng_core_train2);\" />\n    <g clip-path=\"url(#dng_ap_clip_train2)\">\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(72, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(144, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(216, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M328,281 A128,128 0 0,0 218,216\" transform=\"rotate(288, 305, 316)\" style=\"fill:none;stroke:#ffffff;stroke-width:7px;\" />\n      <path d=\"M277.5,284.5 A128,128 0 0,1 328.0,281.0 A128,128 0 0,1 346.8,327.8 A128,128 0 0,1 307.5,359.5 A128,128 0 0,1 264.5,332.2 A128,128 0 0,1 277.5,284.5 Z\" style=\"fill:#ffffff;\" />\n    </g>\n\n    \n    <path d=\"M28,42 L336,42 Q350,42 350,56 L350,158 Q350,172 336,172 L28,172 Q14,172 14,158 L14,56 Q14,42 28,42 Z\" style=\"fill:#0f172a;stroke:#a7c4ff;stroke-width:8px;\" />\n    <g style=\"fill:#38bdf8;fill-rule:nonzero;\" transform=\"translate(-8, 4)\">\n      <path d=\"M86,60.5 L110.5,60.5 C135.5,60.5 148.5,75.5 148.5,102.5 C148.5,130.5 135.0,145.5 109.5,145.5 L86,145.5 L86,60.5 Z M103.5,131.2 L109.2,131.2 C122.8,131.2 130.2,121.0 130.2,102.5 C130.2,85.0 123.0,74.8 109.5,74.8 L103.5,74.8 L103.5,131.2 Z\" />\n      <path d=\"M161.5,145.5 L161.5,60.5 L180.5,60.5 L197.2,98.5 C201.5,108.2 205.5,118.5 208.2,126.8 L208.8,126.8 C207.8,116.2 207.2,104.0 207.2,91.0 L207.2,60.5 L223.8,60.5 L223.8,145.5 L205.8,145.5 L188.5,106.2 C184.2,96.5 179.8,86.0 177.0,77.2 L176.4,77.2 C177.2,87.8 177.8,100.5 177.8,114.5 L177.8,145.5 L161.5,145.5 Z\" />\n      <path d=\"M298.5,141.8 C293.0,144.2 283.2,146.5 273.5,146.5 C258.5,146.5 247.5,142.0 240.0,134.2 C232.8,126.8 229.2,115.5 229.2,103.2 C229.2,74.8 247.8,59.5 275.2,59.5 C284.8,59.5 292.8,61.5 296.8,63.5 L293.0,78.0 C289.0,76.0 283.2,74.2 275.5,74.2 C259.2,74.2 248.2,84.2 248.2,102.8 C248.2,121.5 258.8,131.8 274.2,131.8 C278.5,131.8 281.8,131.2 283.2,130.5 L283.2,111.0 L271.5,111.0 L271.5,97.0 L298.5,97.0 L298.5,141.8 Z\" />\n    </g>\n  </g></g><text class=\"f-t\" x=\"75\" y=\"144\" text-anchor=\"middle\">noisy.dng</text></g>\n<path id=\"n2\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M128 76H135\"/>\n<g id=\"restore\"><rect class=\"f-train\" x=\"147\" y=\"40\" width=\"92\" height=\"72\" rx=\"10\"/><path style=\"fill:none;stroke:var(--fig-muted);stroke-width:.8;opacity:.55\" d=\"M166 61L184 53.5M166 61L184 68.5M166 61L184 83.5M166 61L184 98.5M166 76L184 53.5M166 76L184 68.5M166 76L184 83.5M166 76L184 98.5M166 91L184 53.5M166 91L184 68.5M166 91L184 83.5M166 91L184 98.5M184 53.5L202 53.5M184 53.5L202 68.5M184 53.5L202 83.5M184 53.5L202 98.5M184 68.5L202 53.5M184 68.5L202 68.5M184 68.5L202 83.5M184 68.5L202 98.5M184 83.5L202 53.5M184 83.5L202 68.5M184 83.5L202 83.5M184 83.5L202 98.5M184 98.5L202 53.5M184 98.5L202 68.5M184 98.5L202 83.5M184 98.5L202 98.5M202 53.5L220 61M202 53.5L220 76M202 53.5L220 91M202 68.5L220 61M202 68.5L220 76M202 68.5L220 91M202 83.5L220 61M202 83.5L220 76M202 83.5L220 91M202 98.5L220 61M202 98.5L220 76M202 98.5L220 91\"/><path id=\"le0\" style=\"fill:none;stroke:var(--fig-ink);stroke-width:1.6\" d=\"M166 61L184 53.5M166 61L184 68.5M166 61L184 83.5M166 61L184 98.5M166 76L184 53.5M166 76L184 68.5M166 76L184 83.5M166 76L184 98.5M166 91L184 53.5M166 91L184 68.5M166 91L184 83.5M166 91L184 98.5\"/><path id=\"lb0\" style=\"fill:none;stroke:var(--fig-rem);stroke-width:1.6\" d=\"M166 61L184 53.5M166 61L184 68.5M166 61L184 83.5M166 61L184 98.5M166 76L184 53.5M166 76L184 68.5M166 76L184 83.5M166 76L184 98.5M166 91L184 53.5M166 91L184 68.5M166 91L184 83.5M166 91L184 98.5\"/><path id=\"le1\" style=\"fill:none;stroke:var(--fig-ink);stroke-width:1.6\" d=\"M184 53.5L202 53.5M184 53.5L202 68.5M184 53.5L202 83.5M184 53.5L202 98.5M184 68.5L202 53.5M184 68.5L202 68.5M184 68.5L202 83.5M184 68.5L202 98.5M184 83.5L202 53.5M184 83.5L202 68.5M184 83.5L202 83.5M184 83.5L202 98.5M184 98.5L202 53.5M184 98.5L202 68.5M184 98.5L202 83.5M184 98.5L202 98.5\"/><path id=\"lb1\" style=\"fill:none;stroke:var(--fig-rem);stroke-width:1.6\" d=\"M184 53.5L202 53.5M184 53.5L202 68.5M184 53.5L202 83.5M184 53.5L202 98.5M184 68.5L202 53.5M184 68.5L202 68.5M184 68.5L202 83.5M184 68.5L202 98.5M184 83.5L202 53.5M184 83.5L202 68.5M184 83.5L202 83.5M184 83.5L202 98.5M184 98.5L202 53.5M184 98.5L202 68.5M184 98.5L202 83.5M184 98.5L202 98.5\"/><path id=\"le2\" style=\"fill:none;stroke:var(--fig-ink);stroke-width:1.6\" d=\"M202 53.5L220 61M202 53.5L220 76M202 53.5L220 91M202 68.5L220 61M202 68.5L220 76M202 68.5L220 91M202 83.5L220 61M202 83.5L220 76M202 83.5L220 91M202 98.5L220 61M202 98.5L220 76M202 98.5L220 91\"/><path id=\"lb2\" style=\"fill:none;stroke:var(--fig-rem);stroke-width:1.6\" d=\"M202 53.5L220 61M202 53.5L220 76M202 53.5L220 91M202 68.5L220 61M202 68.5L220 76M202 68.5L220 91M202 83.5L220 61M202 83.5L220 76M202 83.5L220 91M202 98.5L220 61M202 98.5L220 76M202 98.5L220 91\"/><circle cx=\"166\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"166\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"166\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"184\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"184\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"184\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"184\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"202\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"202\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"202\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"202\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"220\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"220\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle cx=\"220\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:1.2\"/><circle id=\"w0_0\" opacity=\"0\" cx=\"166\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w0_1\" opacity=\"0\" cx=\"166\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w0_2\" opacity=\"0\" cx=\"166\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w1_0\" opacity=\"0\" cx=\"166\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w1_1\" opacity=\"0\" cx=\"166\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w1_2\" opacity=\"0\" cx=\"166\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w2_0\" opacity=\"0\" cx=\"166\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w2_1\" opacity=\"0\" cx=\"166\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w2_2\" opacity=\"0\" cx=\"166\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w3_0\" opacity=\"0\" cx=\"184\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w3_1\" opacity=\"0\" cx=\"184\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w3_2\" opacity=\"0\" cx=\"184\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w4_0\" opacity=\"0\" cx=\"184\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w4_1\" opacity=\"0\" cx=\"184\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w4_2\" opacity=\"0\" cx=\"184\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w5_0\" opacity=\"0\" cx=\"184\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w5_1\" opacity=\"0\" cx=\"184\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w5_2\" opacity=\"0\" cx=\"184\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w6_0\" opacity=\"0\" cx=\"184\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w6_1\" opacity=\"0\" cx=\"184\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w6_2\" opacity=\"0\" cx=\"184\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w7_0\" opacity=\"0\" cx=\"202\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w7_1\" opacity=\"0\" cx=\"202\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w7_2\" opacity=\"0\" cx=\"202\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w8_0\" opacity=\"0\" cx=\"202\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w8_1\" opacity=\"0\" cx=\"202\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w8_2\" opacity=\"0\" cx=\"202\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w9_0\" opacity=\"0\" cx=\"202\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w9_1\" opacity=\"0\" cx=\"202\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w9_2\" opacity=\"0\" cx=\"202\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w10_0\" opacity=\"0\" cx=\"202\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w10_1\" opacity=\"0\" cx=\"202\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w10_2\" opacity=\"0\" cx=\"202\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w11_0\" opacity=\"0\" cx=\"220\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w11_1\" opacity=\"0\" cx=\"220\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w11_2\" opacity=\"0\" cx=\"220\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w12_0\" opacity=\"0\" cx=\"220\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w12_1\" opacity=\"0\" cx=\"220\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w12_2\" opacity=\"0\" cx=\"220\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w13_0\" opacity=\"0\" cx=\"220\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w13_1\" opacity=\"0\" cx=\"220\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><circle id=\"w13_2\" opacity=\"0\" cx=\"220\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:.3\"/><g id=\"fa0\"><circle cx=\"166\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.65\"/><circle cx=\"166\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.57\"/><circle cx=\"166\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.79\"/></g><g id=\"fb0\"><circle cx=\"166\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.53\"/><circle cx=\"166\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.74\"/><circle cx=\"166\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.66\"/></g><g id=\"fa1\"><circle cx=\"184\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.53\"/><circle cx=\"184\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.73\"/><circle cx=\"184\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.52\"/><circle cx=\"184\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.70\"/></g><g id=\"fb1\"><circle cx=\"184\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.53\"/><circle cx=\"184\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.54\"/><circle cx=\"184\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.69\"/><circle cx=\"184\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.87\"/></g><g id=\"fa2\"><circle cx=\"202\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.56\"/><circle cx=\"202\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.60\"/><circle cx=\"202\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.78\"/><circle cx=\"202\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.93\"/></g><g id=\"fb2\"><circle cx=\"202\" cy=\"53.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.76\"/><circle cx=\"202\" cy=\"68.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.68\"/><circle cx=\"202\" cy=\"83.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.94\"/><circle cx=\"202\" cy=\"98.5\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.52\"/></g><g id=\"fa3\"><circle cx=\"220\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.89\"/><circle cx=\"220\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.63\"/><circle cx=\"220\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-ink);fill-opacity:0.56\"/></g><g id=\"fb3\"><circle cx=\"220\" cy=\"61\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.55\"/><circle cx=\"220\" cy=\"76\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.64\"/><circle cx=\"220\" cy=\"91\" r=\"6\" style=\"fill:var(--fig-rem);fill-opacity:0.87\"/></g><text class=\"f-tb\" x=\"193\" y=\"31\" text-anchor=\"middle\">denoiser</text></g>\n<path id=\"n3\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M242 76H247\"/>\n<g id=\"pred\"><image id=\"im-p1\" class=\"f-pix\" style=\"image-rendering:auto\" x=\"259\" y=\"30\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-pred)\"/><image id=\"im-p2\" class=\"f-pix\" style=\"image-rendering:auto\" x=\"259\" y=\"30\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-pred)\"/><image id=\"im-p3\" class=\"f-pix\" style=\"image-rendering:auto\" x=\"259\" y=\"30\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-pred)\"/><image id=\"im-p4\" class=\"f-pix\" style=\"image-rendering:auto\" x=\"259\" y=\"30\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-pred)\"/><rect class=\"f-frame\" x=\"259\" y=\"30\" width=\"100\" height=\"92\" rx=\"5\"/><text class=\"f-t\" x=\"309\" y=\"144\" text-anchor=\"middle\">pred raw</text></g>\n<path id=\"a3\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M362 76H369\"/>\n<g id=\"isp-top\"><rect class=\"f-modisp\" x=\"381\" y=\"42\" width=\"112\" height=\"68\" rx=\"10\"/><text class=\"f-modisp-t\" x=\"437\" y=\"84\" text-anchor=\"middle\">MOD-ISP</text></g><rect id=\"isp-top-fl\" class=\"f-modisp-flash\" x=\"381\" y=\"42\" width=\"112\" height=\"68\" rx=\"10\"/>\n<path id=\"a4\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M496 76H503\"/>\n<g id=\"out-top\"><image id=\"im-o1\" x=\"515\" y=\"30\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-out)\"/><image id=\"im-o2\" x=\"515\" y=\"30\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-out)\"/><image id=\"im-o3\" x=\"515\" y=\"30\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-out)\"/><image id=\"im-o4\" x=\"515\" y=\"30\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-out)\"/><rect class=\"f-frame\" x=\"515\" y=\"30\" width=\"100\" height=\"92\" rx=\"5\"/><text class=\"f-t\" x=\"565\" y=\"144\" text-anchor=\"middle\">pred sRGB</text></g>\n<path id=\"c1\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M128 308H369\"/>\n<g id=\"isp-bot\"><rect class=\"f-modisp\" x=\"381\" y=\"274\" width=\"112\" height=\"68\" rx=\"10\"/><text class=\"f-modisp-t\" x=\"437\" y=\"316\" text-anchor=\"middle\">MOD-ISP</text></g><rect id=\"isp-bot-fl\" class=\"f-modisp-flash\" x=\"381\" y=\"274\" width=\"112\" height=\"68\" rx=\"10\"/>\n<path id=\"a7\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M496 308H503\"/>\n<g id=\"gt-out\"><image id=\"im-gt\" x=\"515\" y=\"262\" width=\"100\" height=\"92\" preserveAspectRatio=\"none\" clip-path=\"url(#cp-gt)\"/><rect class=\"f-frame\" x=\"515\" y=\"262\" width=\"100\" height=\"92\" rx=\"5\"/><text class=\"f-t\" x=\"565\" y=\"376\" text-anchor=\"middle\">clean sRGB</text></g>\n<g id=\"loss\"><rect style=\"fill:var(--fig-block-fill);stroke:var(--fig-ink);stroke-width:2.5\" x=\"533\" y=\"184\" width=\"64\" height=\"36\" rx=\"18\"/><text class=\"f-tb\" x=\"565\" y=\"208\" text-anchor=\"middle\">loss</text></g>\n<rect id=\"loss-fl\" x=\"533\" y=\"184\" width=\"64\" height=\"36\" rx=\"18\" style=\"fill:none;stroke:var(--fig-ink);stroke-width:4\"/>\n<path id=\"a8\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M565 154V172\"/>\n<path id=\"a9\" class=\"f-arrow\" marker-end=\"url(#f-ah)\" d=\"M565 259V232\"/>\n<text id=\"g-lab\" class=\"f-rem-t\" x=\"281\" y=\"188\" text-anchor=\"middle\">gradient</text>\n<path id=\"grad\" class=\"f-arrow-rem\" stroke-dasharray=\"6 4\" marker-end=\"url(#f-ah-rem)\" d=\"M530 202H510Q504 202 504 196V104Q504 98 498 98H376Q370 98 370 104V156Q370 162 364 162H199Q193 162 193 156V124\"/>\n<g id=\"rep\"><rect style=\"fill:var(--fig-block-fill);stroke:var(--fig-frame);stroke-width:2\" x=\"270\" y=\"230\" width=\"100\" height=\"36\" rx=\"18\"/><g transform=\"translate(294 248)\"><g id=\"rot\"><circle r=\"11\" style=\"fill:none;stroke:none\"/><path style=\"fill:none;stroke:var(--fig-ink);stroke-width:2;stroke-linecap:round\" d=\"M-7.52 -2.74A8.0 8.0 0 0 1 6.13 -5.14M7.52 2.74A8.0 8.0 0 0 1 -6.13 5.14\"/><path style=\"fill:var(--fig-ink);stroke:none\" d=\"M9.34 -1.31L8.73 -7.33L3.52 -2.96zM-9.34 1.31L-8.73 7.33L-3.52 2.96z\"/></g></g><text class=\"f-t\" x=\"342\" y=\"254\" text-anchor=\"end\">step</text><text id=\"st1\" class=\"f-t\" x=\"346\" y=\"254\">1</text><text id=\"st2\" class=\"f-t\" x=\"346\" y=\"254\">2</text><text id=\"st3\" class=\"f-t\" x=\"346\" y=\"254\">3</text><text id=\"st4\" class=\"f-t\" x=\"346\" y=\"254\">4</text></g>\n</svg>\n"
  }
 ]
};
