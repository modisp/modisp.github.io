window.MODISP = window.MODISP || {};
MODISP.galleryManifest = {
 "version": 1,
 "images": [
  {
   "id": "dsc02172",
   "file": "dsc02172.dng",
   "camera": "SONY ILCE-7RM4",
   "description": "Sony A7R IV (ILCE-7RM4): lantern under cherry blossoms; lens-correction warp, hue/sat map and look table. The authors added lens shading opcodes, a gain table map and RGB tables to this file for demonstration.",
   "cfa": "RGGB",
   "size_mb": 9.4,
   "license": "Photo by the authors",
   "source_url_text": "the authors' own photograph",
   "features": [
    "OpcodeList1: MapTable, GainMap",
    "OpcodeList2: GainMap",
    "OpcodeList3: WarpRectilinear",
    "ProfileHueSatMap 90x30x1",
    "ProfileLookTable 36x8x16",
    "ForwardMatrix1+2",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1067",
   "sdk_full_size": "3120x2080",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 3152x2090 -> 3120x2080 (same aspect)",
     "psnr_vs_sdk_db": 14.64
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 25.96
    }
   },
   "thumb": "dsc02172/thumb.jpg"
  },
  {
   "id": "pixel8pro",
   "file": "pixel8pro.dng",
   "camera": "Google Pixel 8 Pro",
   "description": "Google Pixel 8 Pro: sunset reflections; tone curve, profile gain table map, GainMap and warp opcodes. The authors added sky and water RGB tables to this file for demonstration.",
   "cfa": "RGGB",
   "size_mb": 15.8,
   "license": "CC0 (raw.pixls.us)",
   "source_url_text": "raw.pixls.us, camera sample archive, file name as listed in LICENSES.md",
   "features": [
    "OpcodeList2: GainMap",
    "OpcodeList3: WarpRectilinear",
    "ProfileLookTable 72x64x32",
    "ProfileToneCurve",
    "ForwardMatrix1+2",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1204",
   "sdk_full_size": "2714x2042",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 2720x2048 -> 2714x2042 (same aspect)",
     "psnr_vs_sdk_db": 14.51
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 23.69
    }
   },
   "thumb": "pixel8pro/thumb.jpg"
  },
  {
   "id": "walnuts",
   "file": "walnuts.dng",
   "camera": "HUAWEI AUM-L29",
   "description": "Huawei AUM-L29 phone: bowl of walnuts with a nutcracker on a patterned tablecloth. The authors added a gain table map, a look table and RGB tables to this file for demonstration.",
   "cfa": "GBRG",
   "size_mb": 3.8,
   "license": "CC0 (raw.pixls.us)",
   "source_url_text": "raw.pixls.us, camera sample archive, file name as listed in LICENSES.md",
   "features": [
    "OpcodeList2: GainMap",
    "ProfileLookTable 36x8x3",
    "ForwardMatrix1+2",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1185",
   "sdk_full_size": "2096x1552",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 2104x1560 -> 2096x1552 (same aspect)",
     "psnr_vs_sdk_db": 9.34
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 24.82
    }
   },
   "thumb": "walnuts/thumb.jpg"
  },
  {
   "id": "flower",
   "file": "flower.dng",
   "camera": "SONY ILCE-7RM4",
   "description": "Sony A7R IV (ILCE-7RM4): butterfly on a yellow flower at ISO 1000 with a 2x teleconverter. The authors added a small shading opcode and subject and background RGB tables to this file for demonstration.",
   "cfa": "RGGB",
   "size_mb": 7.5,
   "license": "Photo by the authors",
   "source_url_text": "the authors' own photograph",
   "features": [
    "OpcodeList1: MapTable, GainMap",
    "OpcodeList3: WarpRectilinear",
    "ProfileHueSatMap 90x30x1",
    "ProfileLookTable 36x8x16",
    "ForwardMatrix1+2",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1067",
   "sdk_full_size": "3120x2080",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 3152x2090 -> 3120x2080 (same aspect)",
     "psnr_vs_sdk_db": 16.45
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 21.09
    }
   },
   "thumb": "flower/thumb.jpg"
  },
  {
   "id": "bird",
   "file": "bird.dng",
   "camera": "NIKON CORPORATION COOLPIX P1000",
   "description": "Nikon Coolpix P1000 superzoom: red-crested turaco on a branch.",
   "cfa": "RGGB",
   "size_mb": 4.4,
   "license": "Photo by the authors",
   "source_url_text": "the authors' own photograph",
   "features": [
    "OpcodeList3: WarpRectilinear",
    "ProfileHueSatMap 90x30x1",
    "ProfileLookTable 36x8x16",
    "ForwardMatrix1+2",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1200",
   "sdk_full_size": "2304x1728",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 2312x1734 -> 2304x1728 (same aspect)",
     "psnr_vs_sdk_db": 15.54
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 19.74
    }
   },
   "thumb": "bird/thumb.jpg"
  },
  {
   "id": "hasselblad",
   "file": "hasselblad.dng",
   "camera": "Hasselblad L2D-20c",
   "description": "Hasselblad L2D-20c (DJI Mavic 3) aerial beach; hue/sat map, tone curve, GainMap and warp opcodes.",
   "cfa": "RGGB",
   "size_mb": 7.8,
   "license": "CC0 (raw.pixls.us)",
   "source_url_text": "raw.pixls.us, camera sample archive, file name as listed in LICENSES.md",
   "features": [
    "OpcodeList3: GainMap, WarpRectilinear",
    "ProfileHueSatMap 18x6x1",
    "ProfileToneCurve",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1198",
   "sdk_full_size": "2636x1974",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 2640x1978 -> 2636x1974 (same aspect)",
     "psnr_vs_sdk_db": 11.63
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 12.4
    }
   },
   "thumb": "hasselblad/thumb.jpg"
  },
  {
   "id": "kitten",
   "file": "kitten.dng",
   "camera": "Xiaomi Redmi Note 7",
   "description": "Xiaomi Redmi Note 7 phone: sleeping kitten indoors.",
   "cfa": "GRBG",
   "size_mb": 2.3,
   "license": "CC0 (raw.pixls.us)",
   "source_url_text": "raw.pixls.us, camera sample archive, file name as listed in LICENSES.md",
   "features": [
    "OpcodeList2: GainMap",
    "ForwardMatrix1+2",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1198",
   "sdk_full_size": "1992x1492",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 2000x1500 -> 1992x1492 (same aspect)",
     "psnr_vs_sdk_db": 12.78
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 25.05
    }
   },
   "thumb": "kitten/thumb.jpg"
  },
  {
   "id": "mountain_goat",
   "file": "mountain_goat.dng",
   "camera": "SONY ILCE-7M4",
   "description": "Sony A7 IV (ILCE-7M4): mountain goat against a deep blue sky. The authors added lens shading opcodes to this file for demonstration.",
   "cfa": "RGGB",
   "size_mb": 7.6,
   "license": "Photo by the authors",
   "source_url_text": "the authors' own photograph",
   "features": [
    "OpcodeList1: MapTable, GainMap",
    "OpcodeList2: GainMap",
    "OpcodeList3: WarpRectilinear",
    "ProfileHueSatMap 90x30x1",
    "ProfileLookTable 36x8x16",
    "ForwardMatrix1+2",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1067",
   "sdk_full_size": "3504x2336",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 3518x2342 -> 3504x2336 (same aspect)",
     "psnr_vs_sdk_db": 14.82
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 29.36
    }
   },
   "thumb": "mountain_goat/thumb.jpg"
  },
  {
   "id": "lantern",
   "file": "lantern.dng",
   "camera": "OLYMPUS IMAGING CORP. E-M1",
   "description": "Olympus E-M1: paper lanterns at dusk; portrait orientation tag (rotate 270), hue/sat map and look table.",
   "cfa": "BGGR",
   "size_mb": 11.7,
   "license": "Photo by the authors",
   "source_url_text": "the authors' own photograph",
   "features": [
    "ProfileHueSatMap 90x30x1",
    "ProfileLookTable 36x8x16",
    "ForwardMatrix1+2",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "Adobe DNG Converter",
   "display_size": "1200x1600",
   "sdk_full_size": "3456x4608",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 3472x4640 -> 3456x4608 (same aspect)",
     "psnr_vs_sdk_db": 19.89
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 23.83
    }
   },
   "thumb": "lantern/thumb.jpg"
  },
  {
   "id": "facade",
   "file": "facade.dng",
   "camera": "PENTAX RICOH IMAGING PENTAX MX-1",
   "description": "Ricoh Pentax MX-1 compact: colourful panelled building facade.",
   "cfa": "RGGB",
   "size_mb": 2.7,
   "license": "CC0 (raw.pixls.us)",
   "source_url_text": "raw.pixls.us, camera sample archive, file name as listed in LICENSES.md",
   "features": [
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1200",
   "sdk_full_size": "2000x1500",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 2008x1504 -> 2000x1500 (same aspect)",
     "psnr_vs_sdk_db": 22.01
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 26.04
    }
   },
   "thumb": "facade/thumb.jpg"
  },
  {
   "id": "dji_fc6310",
   "file": "dji_fc6310.dng",
   "camera": "DJI FC6310",
   "description": "DJI FC6310 (Phantom 4 Pro) aerial village; vignette and warp opcodes.",
   "cfa": "RGGB",
   "size_mb": 7.7,
   "license": "CC0 (raw.pixls.us)",
   "source_url_text": "raw.pixls.us, camera sample archive, file name as listed in LICENSES.md",
   "features": [
    "OpcodeList3: FixVignetteRadial, WarpRectilinear",
    "ProfileHueSatMap 6x6x3",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1066",
   "sdk_full_size": "2732x1820",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 2736x1824 -> 2732x1820 (same aspect)",
     "psnr_vs_sdk_db": 11.43
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 15.4
    }
   },
   "thumb": "dji_fc6310/thumb.jpg"
  },
  {
   "id": "indian_dancer",
   "file": "indian_dancer.dng",
   "camera": "SONY ILCE-7RM4A",
   "description": "Sony A7R IVA (ILCE-7RM4A): Bharatanatyam dancer on a dark stage at ISO 12800. The authors added lens shading opcodes to this file for demonstration.",
   "cfa": "RGGB",
   "size_mb": 7.8,
   "license": "Photo by the authors",
   "source_url_text": "the authors' own photograph",
   "features": [
    "OpcodeList1: MapTable, GainMap",
    "OpcodeList2: GainMap",
    "OpcodeList3: WarpRectilinear",
    "ProfileHueSatMap 90x30x1",
    "ProfileLookTable 36x8x16",
    "ForwardMatrix1+2",
    "dual illuminant",
    "BaselineExposure",
    "DefaultCrop"
   ],
   "preview_source": "dng_validate",
   "display_size": "1600x1067",
   "sdk_full_size": "3168x2112",
   "baselines": {
    "dng_sdk": {
     "status": "ok",
     "note": "DNG SDK 1.7.1 build 2768 (dng_validate -16 -tif) on the shipped DNG; 8-bit = round(16bit/257); reference for all PSNRs",
     "psnr_vs_sdk_db": null
    },
    "rawpy": {
     "status": "ok",
     "note": "rawpy 0.27 / LibRaw 0.22: use_camera_wb, 8-bit, adjust_maximum_thr=0.75; other args default; not the paper wrapper; resized 3200x2124 -> 3168x2112 (same aspect)",
     "psnr_vs_sdk_db": 19.95
    },
    "darktable": {
     "status": "ok",
     "note": "darktable-cli default settings, empty config dir; not the paper wrapper",
     "psnr_vs_sdk_db": 27.4
    }
   },
   "thumb": "indian_dancer/thumb.jpg"
  }
 ]
};
