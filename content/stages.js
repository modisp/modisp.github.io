window.MODISP_STAGES = {
 "_readme": "Paper stage numbers and names. 'lib' is the library stage id used by the viewer scripts; 'editor' is the editor's own name (shown as a tooltip).",
 "stages": [
  {
   "n": 1,
   "name": "Pre-Linearization Operations",
   "short": "Pre-linearization",
   "role": "Applies corrections to the raw sensor values, such as dead-pixel correction.",
   "lib": "pre_linearization_operations",
   "editor": "OpcodeList1"
  },
  {
   "n": 2,
   "name": "Linearization",
   "short": "Linearization",
   "role": "Maps raw values to [0, 1] using the black and white levels and linearization tables.",
   "lib": "linearization",
   "editor": "linearization"
  },
  {
   "n": 3,
   "name": "Post-Linearization Operations",
   "short": "Post-linearization",
   "role": "Applies corrections to the linear mosaic, such as lens shading gain maps.",
   "lib": "post_linearization_operations",
   "editor": "OpcodeList2"
  },
  {
   "n": 4,
   "name": "Demosaicing",
   "short": "Demosaicing",
   "role": "Reconstructs a full-color image with AHD, which fills in each missing value along edges rather than across them.",
   "lib": "demosaic",
   "editor": "demosaic"
  },
  {
   "n": 5,
   "name": "Post-Demosaicing Operations",
   "short": "Post-demosaicing",
   "role": "Applies corrections to the RGB image, such as lens distortion correction.",
   "lib": "post_demosaic_operations",
   "editor": "OpcodeList3"
  },
  {
   "n": 6,
   "name": "Default Crop",
   "short": "Default crop",
   "role": "Crops the image to the final size.",
   "lib": "default_crop",
   "editor": "default_crop"
  },
  {
   "n": 7,
   "name": "White Balance and Color Correction",
   "short": "White balance",
   "role": "Removes the illuminant's color cast and maps camera RGB into XYZ.",
   "lib": "white_balance",
   "editor": "white_balance"
  },
  {
   "n": 8,
   "name": "XYZ to ProPhoto RGB",
   "short": "XYZ to ProPhoto",
   "role": "Converts XYZ to linear ProPhoto RGB, the working color space.",
   "lib": "xyz_to_prophoto",
   "editor": "xyz_to_prophoto"
  },
  {
   "n": 9,
   "name": "Hue-Saturation Map",
   "short": "Hue-sat map",
   "role": "Applies the camera profile's hue-saturation map, a 3D look-up table in HSV space.",
   "lib": "hue_sat_map",
   "editor": "hue_sat_map"
  },
  {
   "n": 10,
   "name": "Profile Gain Table Map",
   "short": "Gain table map",
   "role": "Applies local tone mapping from a 3D look-up table indexed by 2D image position and pixel intensity.",
   "lib": "profile_gain_table_map",
   "editor": "profile_gain_table_map"
  },
  {
   "n": 11,
   "name": "Exposure Curve",
   "short": "Exposure curve",
   "role": "Adjusts brightness with a linear gain and a quadratic toe near black.",
   "lib": "exposure_curve",
   "editor": "exposure_curve"
  },
  {
   "n": 12,
   "name": "Profile LUT",
   "short": "Profile LUT",
   "role": "Applies the default look of the camera profile, stored as a 3D look-up table in HSV space.",
   "lib": "profile_lut",
   "editor": "profile_lut"
  },
  {
   "n": 13,
   "name": "Tone Mapping",
   "short": "Tone mapping",
   "role": "Applies a 1D tone curve in a hue-preserving manner.",
   "lib": "tone_map",
   "editor": "tone_map"
  },
  {
   "n": 14,
   "name": "RGB Tables",
   "short": "RGB tables",
   "role": "Applies localized 3D look-up table color adjustments weighted by semantic masks.",
   "lib": "rgb_tables",
   "editor": "rgb_tables"
  },
  {
   "n": 15,
   "name": "Color Space Transform",
   "short": "Color space",
   "role": "Converts linear ProPhoto RGB to the target display color space, sRGB or P3.",
   "lib": "color_space_transform",
   "editor": "color_space_transform"
  },
  {
   "n": 16,
   "name": "Gamma Correction",
   "short": "Gamma",
   "role": "Applies the nonlinear encoding required by the display space.",
   "lib": "gamma_correction",
   "editor": "gamma_correction"
  },
  {
   "n": 17,
   "name": "Orientation Correction",
   "short": "Orientation",
   "role": "Applies the stored orientation, rotation and mirroring, for display.",
   "lib": "orientation_flip",
   "editor": "orientation"
  }
 ]
};
