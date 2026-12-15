window.MODISP_EXP = window.MODISP_EXP || {};
window.MODISP_EXP["losses"] = {
 "id": "losses",
 "legend": "Error map of the per-pixel mean squared error over R, G and B against the ground truth",
 "note": "",
 "panels": [
  {
   "id": "base",
   "label": "{model} w/ raw loss",
   "tag": "Raw loss",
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
   "label": "{model} w/ sRGB loss (MOD-ISP)",
   "tag": "sRGB loss (MOD-ISP)",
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
   "label": "Input (raw)",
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
   "id": "deno-nafnet-1",
   "thumb": "assets/experiments/losses/deno-nafnet-1/thumb.jpg",
   "alt": "raw denoising crop from SIDD-CC, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/deno-nafnet-1",
   "ext": "png",
   "size": [
    85,
    85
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
    "base": "PSNR 25.52 dB",
    "ours": "PSNR 26.74 dB"
   },
   "source": "loss_functions/denoising_nafnet_w32_sidd_cc_all_0182_blk6"
  },
  {
   "id": "deno-erirnet-1",
   "thumb": "assets/experiments/losses/deno-erirnet-1/thumb.jpg",
   "alt": "raw denoising crop from SIDD-CC, ERIRNet",
   "caption": "",
   "dir": "assets/experiments/losses/deno-erirnet-1",
   "ext": "png",
   "size": [
    85,
    85
   ],
   "model": "ERIRNet",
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
    "base": "PSNR 28.17 dB",
    "ours": "PSNR 31.03 dB"
   },
   "source": "loss_functions/denoising_erirnet_t_sidd_cc_all_0193_blk0"
  },
  {
   "id": "demo-nafnet-1",
   "thumb": "assets/experiments/losses/demo-nafnet-1/thumb.jpg",
   "alt": "Nona-Bayer demosaicing crop from HDD, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/demo-nafnet-1",
   "ext": "png",
   "size": [
    32,
    32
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
    "base": "PSNR 32.25 dB",
    "ours": "PSNR 36.23 dB"
   },
   "source": "loss_functions/demosaicing_nafnet_viewsplit_demosaic_iso100_Scene6_View_13_DSC01941_PSMS__r17_c28_p1.0_gt"
  },
  {
   "id": "demo-erirnet-1",
   "thumb": "assets/experiments/losses/demo-erirnet-1/thumb.jpg",
   "alt": "Nona-Bayer demosaicing crop from HDD, ERIRNet",
   "caption": "",
   "dir": "assets/experiments/losses/demo-erirnet-1",
   "ext": "png",
   "size": [
    44,
    44
   ],
   "model": "ERIRNet",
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
    "base": "PSNR 29.16 dB",
    "ours": "PSNR 31.97 dB"
   },
   "source": "loss_functions/demosaicing_erirnet_t_viewsplit_demosaic_iso100_Scene16_View_5_DSC04935_PSMS__r8_c25_p1.0_gt"
  },
  {
   "id": "deno-erirnet-2",
   "thumb": "assets/experiments/losses/deno-erirnet-2/thumb.jpg",
   "alt": "raw denoising crop from SIDD-CC, ERIRNet",
   "caption": "",
   "dir": "assets/experiments/losses/deno-erirnet-2",
   "ext": "png",
   "size": [
    85,
    85
   ],
   "model": "ERIRNet",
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
    "base": "PSNR 21.35 dB",
    "ours": "PSNR 28.52 dB"
   },
   "source": "loss_functions/denoising_erirnet_t_sidd_cc_all_0036_blk4"
  },
  {
   "id": "deno-restormer-1",
   "thumb": "assets/experiments/losses/deno-restormer-1/thumb.jpg",
   "alt": "raw denoising crop from SIDD-CC, Restormer",
   "caption": "",
   "dir": "assets/experiments/losses/deno-restormer-1",
   "ext": "png",
   "size": [
    85,
    85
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
    "base": "PSNR 28.98 dB",
    "ours": "PSNR 33.68 dB"
   },
   "source": "loss_functions/denoising_restormer_sidd_cc_all_0036_blk17"
  },
  {
   "id": "deno-nafnet-2",
   "thumb": "assets/experiments/losses/deno-nafnet-2/thumb.jpg",
   "alt": "raw denoising crop from SIDD-CC, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/deno-nafnet-2",
   "ext": "png",
   "size": [
    85,
    85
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
    "base": "PSNR 20.79 dB",
    "ours": "PSNR 24.08 dB"
   },
   "source": "loss_functions/denoising_nafnet_w32_sidd_cc_all_0036_blk6"
  },
  {
   "id": "deno-nafnet-3",
   "thumb": "assets/experiments/losses/deno-nafnet-3/thumb.jpg",
   "alt": "raw denoising crop from SIDD-CC, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/deno-nafnet-3",
   "ext": "png",
   "size": [
    85,
    85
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
    "base": "PSNR 20.03 dB",
    "ours": "PSNR 24.87 dB"
   },
   "source": "loss_functions/denoising_nafnet_w32_sidd_cc_all_0036_blk29"
  },
  {
   "id": "demo-erirnet-2",
   "thumb": "assets/experiments/losses/demo-erirnet-2/thumb.jpg",
   "alt": "Nona-Bayer demosaicing crop from HDD, ERIRNet",
   "caption": "",
   "dir": "assets/experiments/losses/demo-erirnet-2",
   "ext": "png",
   "size": [
    44,
    44
   ],
   "model": "ERIRNet",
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
    "base": "PSNR 33.37 dB",
    "ours": "PSNR 40.14 dB"
   },
   "source": "loss_functions/demosaicing_erirnet_t_viewsplit_demosaic_iso100_Scene8_View_31_DSC03118_PSMS__r17_c23_p1.0_gt"
  },
  {
   "id": "demo-nafnet-2",
   "thumb": "assets/experiments/losses/demo-nafnet-2/thumb.jpg",
   "alt": "Nona-Bayer demosaicing crop from HDD, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/demo-nafnet-2",
   "ext": "png",
   "size": [
    32,
    32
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
    "base": "PSNR 32.38 dB",
    "ours": "PSNR 39.01 dB"
   },
   "source": "loss_functions/demosaicing_nafnet_viewsplit_demosaic_iso100_Scene6_View_9_DSC01905_PSMS__r19_c14_p1.0_gt"
  },
  {
   "id": "demo-nafnet-3",
   "thumb": "assets/experiments/losses/demo-nafnet-3/thumb.jpg",
   "alt": "Nona-Bayer demosaicing crop from HDD, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/demo-nafnet-3",
   "ext": "png",
   "size": [
    32,
    32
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
    "base": "PSNR 26.40 dB",
    "ours": "PSNR 30.37 dB"
   },
   "source": "loss_functions/demosaicing_nafnet_viewsplit_demosaic_iso100_Scene17_View_26_DSC05351_PSMS__r27_c17_p1.0_gt"
  },
  {
   "id": "demo-nafnet-4",
   "thumb": "assets/experiments/losses/demo-nafnet-4/thumb.jpg",
   "alt": "Nona-Bayer demosaicing crop from HDD, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/demo-nafnet-4",
   "ext": "png",
   "size": [
    44,
    44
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
    "base": "PSNR 34.21 dB",
    "ours": "PSNR 38.89 dB"
   },
   "source": "loss_functions/demosaicing_nafnet_viewsplit_demosaic_iso100_Scene5_View_1_DSC01593_PSMS__r23_c31_p1.0_gt"
  },
  {
   "id": "deno-restormer-2",
   "thumb": "assets/experiments/losses/deno-restormer-2/thumb.jpg",
   "alt": "raw denoising crop from SIDD-CC, Restormer",
   "caption": "",
   "dir": "assets/experiments/losses/deno-restormer-2",
   "ext": "png",
   "size": [
    85,
    85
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
    "base": "PSNR 29.52 dB",
    "ours": "PSNR 33.05 dB"
   },
   "source": "loss_functions/denoising_restormer_sidd_cc_all_0193_blk19"
  },
  {
   "id": "deno-nafnet-4",
   "thumb": "assets/experiments/losses/deno-nafnet-4/thumb.jpg",
   "alt": "raw denoising crop from SIDD-CC, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/deno-nafnet-4",
   "ext": "png",
   "size": [
    85,
    85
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
    "base": "PSNR 25.10 dB",
    "ours": "PSNR 28.14 dB"
   },
   "source": "loss_functions/denoising_nafnet_w32_sidd_cc_all_0036_blk1"
  },
  {
   "id": "deno-nafnet-5",
   "thumb": "assets/experiments/losses/deno-nafnet-5/thumb.jpg",
   "alt": "raw denoising crop from SIDD-CC, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/deno-nafnet-5",
   "ext": "png",
   "size": [
    85,
    85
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
    "base": "PSNR 28.75 dB",
    "ours": "PSNR 32.37 dB"
   },
   "source": "loss_functions/denoising_nafnet_w32_sidd_cc_all_0036_blk19"
  },
  {
   "id": "deno-erirnet-3",
   "thumb": "assets/experiments/losses/deno-erirnet-3/thumb.jpg",
   "alt": "raw denoising crop from SIDD-CC, ERIRNet",
   "caption": "",
   "dir": "assets/experiments/losses/deno-erirnet-3",
   "ext": "png",
   "size": [
    85,
    85
   ],
   "model": "ERIRNet",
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
    "base": "PSNR 32.03 dB",
    "ours": "PSNR 36.92 dB"
   },
   "source": "loss_functions/denoising_erirnet_t_sidd_cc_all_0020_blk16"
  },
  {
   "id": "demo-esum-1",
   "thumb": "assets/experiments/losses/demo-esum-1/thumb.jpg",
   "alt": "Nona-Bayer demosaicing crop from HDD, ESUM",
   "caption": "",
   "dir": "assets/experiments/losses/demo-esum-1",
   "ext": "png",
   "size": [
    32,
    32
   ],
   "model": "ESUM",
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
    "base": "PSNR 28.50 dB",
    "ours": "PSNR 33.60 dB"
   },
   "source": "loss_functions/demosaicing_esum_viewsplit_demosaic_iso100_meanshift_Scene5_View_16_DSC01741_PSMS__r11_c27_p1.0_gt"
  },
  {
   "id": "demo-nafnet-5",
   "thumb": "assets/experiments/losses/demo-nafnet-5/thumb.jpg",
   "alt": "Nona-Bayer demosaicing crop from HDD, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/demo-nafnet-5",
   "ext": "png",
   "size": [
    32,
    32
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
    "base": "PSNR 28.20 dB",
    "ours": "PSNR 32.59 dB"
   },
   "source": "loss_functions/demosaicing_nafnet_viewsplit_demosaic_iso100_Scene6_View_13_DSC01941_PSMS__r17_c13_p1.0_gt"
  },
  {
   "id": "demo-nafnet-6",
   "thumb": "assets/experiments/losses/demo-nafnet-6/thumb.jpg",
   "alt": "Nona-Bayer demosaicing crop from HDD, NAFNet",
   "caption": "",
   "dir": "assets/experiments/losses/demo-nafnet-6",
   "ext": "png",
   "size": [
    32,
    32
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
    "base": "PSNR 31.55 dB",
    "ours": "PSNR 37.50 dB"
   },
   "source": "loss_functions/demosaicing_nafnet_viewsplit_demosaic_iso100_Scene8_View_4_DSC02898_PSMS__r2_c23_p1.0_gt"
  },
  {
   "id": "demo-esum-2",
   "thumb": "assets/experiments/losses/demo-esum-2/thumb.jpg",
   "alt": "Nona-Bayer demosaicing crop from HDD, ESUM",
   "caption": "",
   "dir": "assets/experiments/losses/demo-esum-2",
   "ext": "png",
   "size": [
    32,
    32
   ],
   "model": "ESUM",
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
    "base": "PSNR 28.30 dB",
    "ours": "PSNR 31.51 dB"
   },
   "source": "loss_functions/demosaicing_esum_viewsplit_demosaic_iso100_meanshift_Scene8_View_31_DSC03118_PSMS__r16_c22_p1.0_gt"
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
    "id": "denois",
    "label": "Denoising",
    "dataset": "SIDD-CC",
    "scenes": [
     "deno-nafnet-1",
     "deno-erirnet-1",
     "deno-erirnet-2",
     "deno-restormer-1",
     "deno-nafnet-2",
     "deno-nafnet-3",
     "deno-restormer-2",
     "deno-nafnet-4",
     "deno-nafnet-5",
     "deno-erirnet-3"
    ]
   },
   {
    "id": "demosa",
    "label": "Demosaicing",
    "dataset": "HDD (Nona-Bayer)",
    "scenes": [
     "demo-nafnet-1",
     "demo-erirnet-1",
     "demo-erirnet-2",
     "demo-nafnet-2",
     "demo-nafnet-3",
     "demo-nafnet-4",
     "demo-esum-1",
     "demo-nafnet-5",
     "demo-nafnet-6",
     "demo-esum-2"
    ]
   }
  ]
 }
};
