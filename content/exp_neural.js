window.MODISP_EXP = window.MODISP_EXP || {};
window.MODISP_EXP["neural"] = {
 "id": "neural",
 "legend": "Error map of the per-pixel mean squared error over R, G and B against the ground truth",
 "note": "",
 "panels": [
  {
   "id": "base",
   "label": "{model} w/ baseline input",
   "tag": "Baseline input",
   "kind": "baseline",
   "col": 1,
   "row": 1
  },
  {
   "id": "base_err",
   "label": "Error map",
   "kind": "neutral",
   "heat": true,
   "of": "base",
   "col": 1,
   "row": 2
  },
  {
   "id": "ours",
   "label": "{model} w/ MOD-ISP input",
   "tag": "MOD-ISP input",
   "kind": "ours",
   "col": 2,
   "row": 1
  },
  {
   "id": "ours_err",
   "label": "Error map",
   "kind": "neutral",
   "heat": true,
   "of": "ours",
   "col": 2,
   "row": 2
  },
  {
   "id": "gt",
   "label": "Ground truth",
   "kind": "neutral",
   "col": 3,
   "row": 1
  }
 ],
 "scenes": [
  {
   "id": "paramisp-1",
   "thumb": "assets/experiments/neural/paramisp-1/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, ParamISP",
   "caption": "",
   "dir": "assets/experiments/neural/paramisp-1",
   "ext": "webp",
   "size": [
    672,
    448
   ],
   "model": "ParamISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 15.87 dB",
    "ours": "PSNR 17.49 dB"
   },
   "source": "photofinishing/paramisp_a1630-CRW_0018"
  },
  {
   "id": "paramisp-2",
   "thumb": "assets/experiments/neural/paramisp-2/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, ParamISP",
   "caption": "",
   "dir": "assets/experiments/neural/paramisp-2",
   "ext": "webp",
   "size": [
    672,
    448
   ],
   "model": "ParamISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 24.83 dB",
    "ours": "PSNR 27.11 dB"
   },
   "source": "photofinishing/paramisp_a2649-jn_20071207_Xmas_House_0127"
  },
  {
   "id": "mnisp-1",
   "thumb": "assets/experiments/neural/mnisp-1/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, MNISP",
   "caption": "",
   "dir": "assets/experiments/neural/mnisp-1",
   "ext": "webp",
   "size": [
    672,
    504
   ],
   "model": "MNISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 24.01 dB",
    "ours": "PSNR 25.57 dB"
   },
   "source": "photofinishing/mnisp_a0444-kme_492"
  },
  {
   "id": "mnisp-2",
   "thumb": "assets/experiments/neural/mnisp-2/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, MNISP",
   "caption": "",
   "dir": "assets/experiments/neural/mnisp-2",
   "ext": "webp",
   "size": [
    672,
    448
   ],
   "model": "MNISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 27.88 dB",
    "ours": "PSNR 31.74 dB"
   },
   "source": "photofinishing/mnisp_a3024-07-08-11-at-16h35m32s-N0000142"
  },
  {
   "id": "paramisp-3",
   "thumb": "assets/experiments/neural/paramisp-3/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, ParamISP",
   "caption": "",
   "dir": "assets/experiments/neural/paramisp-3",
   "ext": "webp",
   "size": [
    672,
    448
   ],
   "model": "ParamISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 25.55 dB",
    "ours": "PSNR 26.75 dB"
   },
   "source": "photofinishing/paramisp_a2047-IMG_5163"
  },
  {
   "id": "paramisp-4",
   "thumb": "assets/experiments/neural/paramisp-4/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, ParamISP",
   "caption": "",
   "dir": "assets/experiments/neural/paramisp-4",
   "ext": "webp",
   "size": [
    672,
    448
   ],
   "model": "ParamISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 28.13 dB",
    "ours": "PSNR 30.47 dB"
   },
   "source": "photofinishing/paramisp_a2828-jmac_MG_0100"
  },
  {
   "id": "paramisp-5",
   "thumb": "assets/experiments/neural/paramisp-5/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, ParamISP",
   "caption": "",
   "dir": "assets/experiments/neural/paramisp-5",
   "ext": "webp",
   "size": [
    672,
    448
   ],
   "model": "ParamISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 19.81 dB",
    "ours": "PSNR 21.44 dB"
   },
   "source": "photofinishing/paramisp_a4283-20090417_at_00h57m06__MG_1696"
  },
  {
   "id": "paramisp-6",
   "thumb": "assets/experiments/neural/paramisp-6/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, ParamISP",
   "caption": "",
   "dir": "assets/experiments/neural/paramisp-6",
   "ext": "webp",
   "size": [
    672,
    448
   ],
   "model": "ParamISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 20.73 dB",
    "ours": "PSNR 22.80 dB"
   },
   "source": "photofinishing/paramisp_a3715-_MG_7773"
  },
  {
   "id": "paramisp-7",
   "thumb": "assets/experiments/neural/paramisp-7/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, ParamISP",
   "caption": "",
   "dir": "assets/experiments/neural/paramisp-7",
   "ext": "webp",
   "size": [
    672,
    447
   ],
   "model": "ParamISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 22.60 dB",
    "ours": "PSNR 24.75 dB"
   },
   "source": "photofinishing/paramisp_a3308-Ja_Pe-23"
  },
  {
   "id": "mnisp-3",
   "thumb": "assets/experiments/neural/mnisp-3/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, MNISP",
   "caption": "",
   "dir": "assets/experiments/neural/mnisp-3",
   "ext": "webp",
   "size": [
    672,
    448
   ],
   "model": "MNISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 19.37 dB",
    "ours": "PSNR 25.65 dB"
   },
   "source": "photofinishing/mnisp_a4968-Duggan_080819_1132"
  },
  {
   "id": "mnisp-4",
   "thumb": "assets/experiments/neural/mnisp-4/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, MNISP",
   "caption": "",
   "dir": "assets/experiments/neural/mnisp-4",
   "ext": "webp",
   "size": [
    672,
    448
   ],
   "model": "MNISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 24.94 dB",
    "ours": "PSNR 29.90 dB"
   },
   "source": "photofinishing/mnisp_a3590-IMG_0622"
  },
  {
   "id": "mnisp-5",
   "thumb": "assets/experiments/neural/mnisp-5/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, MNISP",
   "caption": "",
   "dir": "assets/experiments/neural/mnisp-5",
   "ext": "webp",
   "size": [
    672,
    504
   ],
   "model": "MNISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 28.77 dB",
    "ours": "PSNR 29.80 dB"
   },
   "source": "photofinishing/mnisp_a3659-jmacIMG_0118"
  },
  {
   "id": "mnisp-6",
   "thumb": "assets/experiments/neural/mnisp-6/thumb.jpg",
   "alt": "MIT-Adobe FiveK image, MNISP",
   "caption": "",
   "dir": "assets/experiments/neural/mnisp-6",
   "ext": "webp",
   "size": [
    672,
    448
   ],
   "model": "MNISP",
   "panels": [
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "base": "PSNR 12.27 dB",
    "ours": "PSNR 15.16 dB"
   },
   "source": "photofinishing/mnisp_a3343-kme_414"
  }
 ],
 "views": {
  "compare": [
   "base",
   "ours"
  ],
  "gt": "gt",
  "error": [
   "base_err",
   "ours_err"
  ]
 },
 "pickerNoun": "example",
 "switch": {
  "label": "Model",
  "options": [
   {
    "id": "paramisp",
    "label": "ParamISP",
    "model": "ParamISP",
    "dataset": "MIT-Adobe FiveK, Expert C",
    "scenes": [
     "paramisp-1",
     "paramisp-2",
     "paramisp-3",
     "paramisp-4",
     "paramisp-5",
     "paramisp-6",
     "paramisp-7"
    ]
   },
   {
    "id": "mnisp",
    "label": "MNISP",
    "model": "MNISP",
    "dataset": "MIT-Adobe FiveK, Expert C",
    "scenes": [
     "mnisp-1",
     "mnisp-2",
     "mnisp-3",
     "mnisp-4",
     "mnisp-5",
     "mnisp-6"
    ]
   }
  ]
 }
};
