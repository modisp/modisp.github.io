window.MODISP_EXP = window.MODISP_EXP || {};
window.MODISP_EXP["augment"] = {
 "id": "augment",
 "legend": "Error map of the per-pixel mean squared error over R, G and B against the ground truth",
 "note": "",
 "panels": [
  {
   "id": "base",
   "label": "{model} w/ no augmentation",
   "tag": "No augmentation",
   "kind": "baseline",
   "col": 2,
   "row": 1
  },
  {
   "id": "base_err",
   "label": "Error map",
   "kind": "neutral",
   "heat": true,
   "of": "base",
   "col": 2,
   "row": 2
  },
  {
   "id": "ours",
   "label": "{model} w/ online augmentation",
   "tag": "Online augmentation (MOD-ISP)",
   "kind": "ours",
   "col": 3,
   "row": 1
  },
  {
   "id": "ours_err",
   "label": "Error map",
   "kind": "neutral",
   "heat": true,
   "of": "ours",
   "col": 3,
   "row": 2
  },
  {
   "id": "input",
   "label": "Input",
   "kind": "neutral",
   "col": 1,
   "row": 1
  },
  {
   "id": "gt",
   "label": "Ground truth",
   "kind": "neutral",
   "col": 4,
   "row": 1
  }
 ],
 "scenes": [
  {
   "id": "deno-restormer-1",
   "thumb": "assets/experiments/augment/deno-restormer-1/thumb.jpg",
   "alt": "sRGB denoising crop from SIDD-CC, Restormer",
   "caption": "",
   "dir": "assets/experiments/augment/deno-restormer-1",
   "ext": "png",
   "size": [
    96,
    64
   ],
   "model": "Restormer",
   "pixelated": true,
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "PSNR 23.22 dB",
    "base": "PSNR 32.39 dB",
    "ours": "PSNR 37.64 dB"
   },
   "source": "sidd_denoising/restormer_0135_95__b01"
  },
  {
   "id": "deno-nafnet-1",
   "thumb": "assets/experiments/augment/deno-nafnet-1/thumb.jpg",
   "alt": "sRGB denoising crop from SIDD-CC, NAFNet",
   "caption": "",
   "dir": "assets/experiments/augment/deno-nafnet-1",
   "ext": "png",
   "size": [
    96,
    64
   ],
   "model": "NAFNet",
   "pixelated": true,
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "PSNR 15.87 dB",
    "base": "PSNR 24.42 dB",
    "ours": "PSNR 29.31 dB"
   },
   "source": "sidd_denoising/nafnet_0036_14__b22"
  },
  {
   "id": "deno-restormer-2",
   "thumb": "assets/experiments/augment/deno-restormer-2/thumb.jpg",
   "alt": "sRGB denoising crop from SIDD-CC, Restormer",
   "caption": "",
   "dir": "assets/experiments/augment/deno-restormer-2",
   "ext": "png",
   "size": [
    96,
    64
   ],
   "model": "Restormer",
   "pixelated": true,
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "PSNR 19.16 dB",
    "base": "PSNR 28.25 dB",
    "ours": "PSNR 34.00 dB"
   },
   "source": "sidd_denoising/restormer_0157_57__b19"
  },
  {
   "id": "deno-nafnet-2",
   "thumb": "assets/experiments/augment/deno-nafnet-2/thumb.jpg",
   "alt": "sRGB denoising crop from SIDD-CC, NAFNet",
   "caption": "",
   "dir": "assets/experiments/augment/deno-nafnet-2",
   "ext": "png",
   "size": [
    96,
    64
   ],
   "model": "NAFNet",
   "pixelated": true,
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "PSNR 21.71 dB",
    "base": "PSNR 28.35 dB",
    "ours": "PSNR 33.96 dB"
   },
   "source": "sidd_denoising/nafnet_0157_57__b04"
  },
  {
   "id": "deno-restormer-3",
   "thumb": "assets/experiments/augment/deno-restormer-3/thumb.jpg",
   "alt": "sRGB denoising crop from SIDD-CC, Restormer",
   "caption": "",
   "dir": "assets/experiments/augment/deno-restormer-3",
   "ext": "png",
   "size": [
    96,
    64
   ],
   "model": "Restormer",
   "pixelated": true,
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "PSNR 20.67 dB",
    "base": "PSNR 33.46 dB",
    "ours": "PSNR 39.78 dB"
   },
   "source": "sidd_denoising/restormer_0047_16__b29"
  },
  {
   "id": "deno-nafnet-3",
   "thumb": "assets/experiments/augment/deno-nafnet-3/thumb.jpg",
   "alt": "sRGB denoising crop from SIDD-CC, NAFNet",
   "caption": "",
   "dir": "assets/experiments/augment/deno-nafnet-3",
   "ext": "png",
   "size": [
    96,
    64
   ],
   "model": "NAFNet",
   "pixelated": true,
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "PSNR 23.59 dB",
    "base": "PSNR 28.09 dB",
    "ours": "PSNR 32.94 dB"
   },
   "source": "sidd_denoising/nafnet_0106_4__b31"
  },
  {
   "id": "deno-restormer-4",
   "thumb": "assets/experiments/augment/deno-restormer-4/thumb.jpg",
   "alt": "sRGB denoising crop from SIDD-CC, Restormer",
   "caption": "",
   "dir": "assets/experiments/augment/deno-restormer-4",
   "ext": "png",
   "size": [
    96,
    64
   ],
   "model": "Restormer",
   "pixelated": true,
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "PSNR 17.73 dB",
    "base": "PSNR 25.95 dB",
    "ours": "PSNR 29.91 dB"
   },
   "source": "sidd_denoising/restormer_0036_14__b00"
  },
  {
   "id": "deno-nafnet-4",
   "thumb": "assets/experiments/augment/deno-nafnet-4/thumb.jpg",
   "alt": "sRGB denoising crop from SIDD-CC, NAFNet",
   "caption": "",
   "dir": "assets/experiments/augment/deno-nafnet-4",
   "ext": "png",
   "size": [
    96,
    64
   ],
   "model": "NAFNet",
   "pixelated": true,
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "PSNR 20.25 dB",
    "base": "PSNR 28.44 dB",
    "ours": "PSNR 31.93 dB"
   },
   "source": "sidd_denoising/nafnet_0169_65__b16"
  },
  {
   "id": "deno-restormer-5",
   "thumb": "assets/experiments/augment/deno-restormer-5/thumb.jpg",
   "alt": "sRGB denoising crop from SIDD-CC, Restormer",
   "caption": "",
   "dir": "assets/experiments/augment/deno-restormer-5",
   "ext": "png",
   "size": [
    96,
    64
   ],
   "model": "Restormer",
   "pixelated": true,
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "PSNR 18.45 dB",
    "base": "PSNR 32.26 dB",
    "ours": "PSNR 36.35 dB"
   },
   "source": "sidd_denoising/restormer_0023_21__b11"
  },
  {
   "id": "deno-nafnet-5",
   "thumb": "assets/experiments/augment/deno-nafnet-5/thumb.jpg",
   "alt": "sRGB denoising crop from SIDD-CC, NAFNet",
   "caption": "",
   "dir": "assets/experiments/augment/deno-nafnet-5",
   "ext": "png",
   "size": [
    96,
    64
   ],
   "model": "NAFNet",
   "pixelated": true,
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "PSNR 25.28 dB",
    "base": "PSNR 33.27 dB",
    "ours": "PSNR 38.69 dB"
   },
   "source": "sidd_denoising/nafnet_0135_95__b00"
  },
  {
   "id": "wb-deepwb-nus-1",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-1/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-1",
   "ext": "webp",
   "size": [
    480,
    320
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "source": "white_balance/NUS_FujifilmXM1__FujifilmXM1_0196__wb4"
  },
  {
   "id": "wb-deepwb-nus-2",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-2/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-2",
   "ext": "webp",
   "size": [
    360,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "source": "white_balance/NUS_OlympusEPL6__OlympusEPL6_0008__wb4"
  },
  {
   "id": "wb-deepwb-cube-1",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-1/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-1",
   "ext": "webp",
   "size": [
    480,
    320
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "source": "white_balance/cube_rendered_1255__AS"
  },
  {
   "id": "wb-deepwb-cube-2",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-2/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-2",
   "ext": "webp",
   "size": [
    480,
    320
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "source": "white_balance/cube_rendered_199__F"
  },
  {
   "id": "wb-deepwb-nus-3",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-3/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-3",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 20.71°",
    "base": "Angular error 23.92°",
    "ours": "Angular error 7.68°"
   },
   "source": "white_balance/NUS_OlympusEPL6__OlympusEPL6_0128__wb1"
  },
  {
   "id": "wb-deepwb-nus-4",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-4/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-4",
   "ext": "webp",
   "size": [
    460,
    460
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 5.42°",
    "base": "Angular error 7.75°",
    "ours": "Angular error 1.35°"
   },
   "source": "white_balance/NUS_SonyA57__SonyA57_0062__wb1"
  },
  {
   "id": "wb-deepwb-nus-5",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-5/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-5",
   "ext": "webp",
   "size": [
    400,
    400
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 5.61°",
    "base": "Angular error 8.08°",
    "ours": "Angular error 2.86°"
   },
   "source": "white_balance/NUS_NikonD40__NikonD40_0074__wb1"
  },
  {
   "id": "wb-deepwb-nus-6",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-6/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-6",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 46.78°",
    "base": "Angular error 10.18°",
    "ours": "Angular error 5.14°"
   },
   "source": "white_balance/NUS_NikonD5200__NikonD5200_0059__wb0"
  },
  {
   "id": "wb-deepwb-nus-7",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-7/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-7",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 26.39°",
    "base": "Angular error 6.42°",
    "ours": "Angular error 1.68°"
   },
   "source": "white_balance/NUS_Canon1DsMkIII__Canon1DsMkIII_0208__wb3"
  },
  {
   "id": "wb-deepwb-nus-8",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-8/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-8",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 35.44°",
    "base": "Angular error 7.41°",
    "ours": "Angular error 3.78°"
   },
   "source": "white_balance/NUS_SonyA57__SonyA57_0046__wb2"
  },
  {
   "id": "wb-deepwb-nus-9",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-9/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-9",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 12.82°",
    "base": "Angular error 5.15°",
    "ours": "Angular error 2.34°"
   },
   "source": "white_balance/NUS_SonyA57__SonyA57_0176__wb3"
  },
  {
   "id": "wb-deepwb-nus-10",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-10/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-10",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 6.18°",
    "base": "Angular error 2.65°",
    "ours": "Angular error 0.95°"
   },
   "source": "white_balance/NUS_SamsungNX2000__SamsungNX2000_0183__wb4"
  },
  {
   "id": "wb-deepwb-nus-11",
   "thumb": "assets/experiments/augment/wb-deepwb-nus-11/thumb.jpg",
   "alt": "NUS test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-nus-11",
   "ext": "webp",
   "size": [
    400,
    400
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 3.13°",
    "base": "Angular error 2.80°",
    "ours": "Angular error 1.39°"
   },
   "source": "white_balance/NUS_NikonD40__NikonD40_0034__wb0"
  },
  {
   "id": "wb-deepwb-cube-3",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-3/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-3",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 32.62°",
    "base": "Angular error 13.20°",
    "ours": "Angular error 4.26°"
   },
   "source": "white_balance/cube_rendered_225__T"
  },
  {
   "id": "wb-deepwb-cube-4",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-4/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-4",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 11.89°",
    "base": "Angular error 12.26°",
    "ours": "Angular error 4.54°"
   },
   "source": "white_balance/cube_rendered_725__AS"
  },
  {
   "id": "wb-deepwb-cube-5",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-5/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-5",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 19.48°",
    "base": "Angular error 9.87°",
    "ours": "Angular error 2.59°"
   },
   "source": "white_balance/cube_rendered_616__F"
  },
  {
   "id": "wb-deepwb-cube-6",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-6/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-6",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 33.82°",
    "base": "Angular error 11.48°",
    "ours": "Angular error 4.77°"
   },
   "source": "white_balance/cube_rendered_532__T"
  },
  {
   "id": "wb-deepwb-cube-7",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-7/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-7",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 16.52°",
    "base": "Angular error 11.11°",
    "ours": "Angular error 4.69°"
   },
   "source": "white_balance/cube_rendered_70__F"
  },
  {
   "id": "wb-deepwb-cube-8",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-8/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-8",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 16.58°",
    "base": "Angular error 9.05°",
    "ours": "Angular error 4.01°"
   },
   "source": "white_balance/cube_rendered_1690__F"
  },
  {
   "id": "wb-deepwb-cube-9",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-9/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-9",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 19.03°",
    "base": "Angular error 7.69°",
    "ours": "Angular error 2.95°"
   },
   "source": "white_balance/cube_rendered_1193__F"
  },
  {
   "id": "wb-deepwb-cube-10",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-10/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-10",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 20.82°",
    "base": "Angular error 7.19°",
    "ours": "Angular error 2.95°"
   },
   "source": "white_balance/cube_rendered_548__F"
  },
  {
   "id": "wb-deepwb-cube-11",
   "thumb": "assets/experiments/augment/wb-deepwb-cube-11/thumb.jpg",
   "alt": "rendered Cube+ test image",
   "caption": "",
   "dir": "assets/experiments/augment/wb-deepwb-cube-11",
   "ext": "webp",
   "size": [
    480,
    480
   ],
   "model": "DeepWB",
   "panels": [
    "input",
    "base",
    "base_err",
    "ours",
    "ours_err",
    "gt"
   ],
   "metrics": {
    "input": "Angular error 24.36°",
    "base": "Angular error 6.58°",
    "ours": "Angular error 3.79°"
   },
   "source": "white_balance/cube_rendered_541__F"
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
  "label": "Task",
  "options": [
   {
    "id": "denoise",
    "label": "sRGB denoising",
    "dataset": "SIDD-CC",
    "scenes": [
     "deno-restormer-1",
     "deno-nafnet-1",
     "deno-restormer-2",
     "deno-nafnet-2",
     "deno-restormer-3",
     "deno-nafnet-3",
     "deno-restormer-4",
     "deno-nafnet-4",
     "deno-restormer-5",
     "deno-nafnet-5"
    ]
   },
   {
    "id": "wb",
    "label": "White balance",
    "dataset": "NUS (training)",
    "scenes": [
     "wb-deepwb-nus-1",
     "wb-deepwb-nus-2",
     "wb-deepwb-cube-1",
     "wb-deepwb-cube-2",
     "wb-deepwb-nus-3",
     "wb-deepwb-nus-4",
     "wb-deepwb-nus-5",
     "wb-deepwb-nus-6",
     "wb-deepwb-nus-7",
     "wb-deepwb-nus-8",
     "wb-deepwb-nus-9",
     "wb-deepwb-nus-10",
     "wb-deepwb-nus-11",
     "wb-deepwb-cube-3",
     "wb-deepwb-cube-4",
     "wb-deepwb-cube-5",
     "wb-deepwb-cube-6",
     "wb-deepwb-cube-7",
     "wb-deepwb-cube-8",
     "wb-deepwb-cube-9",
     "wb-deepwb-cube-10",
     "wb-deepwb-cube-11"
    ],
    "note": "To test generalization, we also evaluate on rendered Cube+, which comes from a different ISP and a camera not seen in training.",
    "switch": {
     "label": "Test set",
     "options": [
      {
       "id": "nus",
       "label": "NUS",
       "dataset": "NUS test split",
       "scenes": [
        "wb-deepwb-nus-1",
        "wb-deepwb-nus-2",
        "wb-deepwb-nus-3",
        "wb-deepwb-nus-4",
        "wb-deepwb-nus-5",
        "wb-deepwb-nus-6",
        "wb-deepwb-nus-7",
        "wb-deepwb-nus-8",
        "wb-deepwb-nus-9",
        "wb-deepwb-nus-10",
        "wb-deepwb-nus-11"
       ]
      },
      {
       "id": "cube",
       "label": "Rendered Cube+",
       "dataset": "rendered Cube+",
       "scenes": [
        "wb-deepwb-cube-1",
        "wb-deepwb-cube-2",
        "wb-deepwb-cube-3",
        "wb-deepwb-cube-4",
        "wb-deepwb-cube-5",
        "wb-deepwb-cube-6",
        "wb-deepwb-cube-7",
        "wb-deepwb-cube-8",
        "wb-deepwb-cube-9",
        "wb-deepwb-cube-10",
        "wb-deepwb-cube-11"
       ]
      }
     ]
    },
    "heatMetric": "mae",
    "legend": "Error map of the per-pixel mean absolute error over R, G and B against the ground truth"
   }
  ]
 }
};
