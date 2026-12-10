/*
 * MOD-ISP UI: what the panel knows about stages and fields. Both backends fill `fileMeta.fields[key]` with
 * Object.assign({}, FIELDS[key], { value, editable, ... }); the panel renders from this table, never from the mode.
 * Stage ids are the library's ids; the local backend maps its renderer taps onto them.
 */
(function (G) {
    'use strict';
    const MODISP = G.MODISP = G.MODISP || {};
    MODISP.ui = MODISP.ui || {};

    const LABELS = {
        raw_cfa: 'Raw CFA', pre_linearization_operations: 'OpcodeList1', linearization: 'Linearize', post_linearization_operations: 'OpcodeList2',
        demosaic: 'Demosaic', post_demosaic_operations: 'OpcodeList3', default_crop: 'Default crop', white_balance: 'White balance',
        xyz_to_prophoto: 'XYZ to ProPhoto', hue_sat_map: 'HueSatMap', profile_gain_table_map: 'ProfileGainTableMap', exposure_curve: 'Exposure',
        profile_lut: 'LookTable', tone_map: 'Tone curve', rgb_tables: 'RGBTables', color_space_transform: 'Output space',
        gamma_correction: 'Gamma', orientation_flip: 'Orientation', final: 'Final', semantic_mask: 'Semantic mask',
    };
    const GROUPS = {
        raw_cfa: 'Raw', pre_linearization_operations: 'Raw', linearization: 'Raw', post_linearization_operations: 'Raw', default_crop: 'Raw', demosaic: 'Raw',
        post_demosaic_operations: 'Raw', white_balance: 'Color', xyz_to_prophoto: 'Color', hue_sat_map: 'Color', profile_gain_table_map: 'Tone',
        exposure_curve: 'Tone', profile_lut: 'Tone', tone_map: 'Tone', rgb_tables: 'Tone', color_space_transform: 'Output', gamma_correction: 'Output',
        orientation_flip: 'Output', final: 'Output', semantic_mask: 'Tone',
    };
    /** The library's stages in order (StandardPipeline.MODULES). The strip always shows exactly these, in both modes. */
    const LIBRARY = ['pre_linearization_operations', 'linearization', 'post_linearization_operations', 'demosaic', 'post_demosaic_operations', 'default_crop',
        'white_balance', 'xyz_to_prophoto', 'hue_sat_map', 'profile_gain_table_map', 'exposure_curve', 'profile_lut', 'tone_map', 'rgb_tables',
        'color_space_transform', 'gamma_correction', 'orientation_flip'];
    /** Strip cell labels: the DNG tag where the stage is one (CamelCase breaks across two lines in the cell). */
    const SHORT = { pre_linearization_operations: 'OpcodeList1', post_linearization_operations: 'OpcodeList2', post_demosaic_operations: 'OpcodeList3',
        hue_sat_map: 'HueSatMap', profile_gain_table_map: 'ProfileGainTableMap', profile_lut: 'LookTable', rgb_tables: 'RGBTables', default_crop: 'Default crop',
        xyz_to_prophoto: 'XYZ to ProPhoto', color_space_transform: 'Output space', gamma_correction: 'Gamma', orientation_flip: 'Orientation' };
    /** The browser renderer fuses some library stages into a neighboring pass: library id -> [renderer stage it is read from, note]. */
    const FUSED = {
        gamma_correction: ['orientation_flip', 'sRGB encoding. Shown before orientation when "Apply orientation to uncorrected stages" is off.'],
    };
    /** Old renderer stage ids still used by panel sections and saved state -> library ids. */
    const LEGACY = { raw_cfa: 'pre_linearization_operations', semantic_mask: 'orientation_flip' };
    const FIELDS = {
        'white_balance.temperature': { label: 'Temperature', short: 'Temp', type: 'number', min: 2000, max: 15000, step: 10, unit: 'K', decimals: 0, eps: 0.5, tag: 'AsShotNeutral' },
        'white_balance.tint': { label: 'Tint', type: 'number', min: -150, max: 150, step: 1, decimals: 0, eps: 0.5, tag: 'AsShotNeutral', signed: true },
        'white_balance.xy': { label: 'White point (xy)', type: 'xy', eps: 1e-5, tag: 'AsShotWhiteXY', hidden: true },
        'white_balance.as_shot_neutral': { label: 'As shot neutral', type: 'vector', decimals: 3, tag: 'AsShotNeutral', readonly: true },
        'exposure_curve.exposure': { label: 'Exposure', type: 'number', min: -4, max: 4, step: 0.05, unit: 'EV', decimals: 2, eps: 1e-4, tag: 'BaselineExposure', signed: true },
        'exposure_curve.shadows': { label: 'Shadows', type: 'number', min: 0, max: 50, step: 0.5, decimals: 1, eps: 1e-3, tag: 'ShadowScale' },
        'exposure_curve.baseline': { label: 'Baseline', type: 'text', tag: 'BaselineExposure', readonly: true },
        'linearization.black_level': { label: 'Black level', type: 'vector', min: 0, max: 65535, step: 1, decimals: 0, eps: 0.5, tag: 'BlackLevel' },
        'linearization.white_level': { label: 'White level', type: 'vector', min: 1, max: 65535, step: 1, decimals: 0, eps: 0.5, tag: 'WhiteLevel' },
        'hue_sat_map.source': { label: 'Source', type: 'select', tag: 'ProfileHueSatMapData1/2' },
        'hue_sat_map.dims': { label: 'Dimensions', type: 'text', tag: 'ProfileHueSatMapDims', readonly: true },
        'profile_lut.source': { label: 'Source', type: 'select', tag: 'ProfileLookTableData' },
        'profile_lut.dims': { label: 'Dimensions', type: 'text', tag: 'ProfileLookTableDims', readonly: true },
        'tone_map.source': { label: 'Source', type: 'select', tag: 'ProfileToneCurve' },
        'color_space_transform.output': { label: 'Output space', type: 'select', tag: 'library: display_space' },
        'gamma_correction.gamma': { label: 'Gamma', type: 'number', min: 1, max: 3, step: 0.05, decimals: 2, eps: -1, tag: 'Unchanged: the output space\'s own curve. Moving it switches to a power law with this gamma; reset returns to the curve.' },
        'default_crop.active_area': { label: 'Active area', type: 'vector', tag: 'ActiveArea', readonly: true, decimals: 0 },
        'default_crop.default_crop_origin': { label: 'Crop origin', type: 'vector', tag: 'DefaultCropOrigin', readonly: true, decimals: 0 },
        'default_crop.default_crop_size': { label: 'Crop size', type: 'vector', tag: 'DefaultCropSize', readonly: true, decimals: 0 },
        'default_crop.default_scale': { label: 'Default scale', type: 'vector', tag: 'DefaultScale', readonly: true, decimals: 3 },
        'raw_cfa.cfa_pattern': { label: 'CFA pattern', type: 'text', tag: 'CFAPattern', readonly: true },
        'raw_cfa.bits': { label: 'Bit depth', type: 'text', tag: 'BitsPerSample', readonly: true },
        'raw_cfa.compression': { label: 'Compression', type: 'text', tag: 'Compression', readonly: true },
        'raw_cfa.size': { label: 'Sensor size', type: 'text', tag: 'ImageWidth / ImageLength', readonly: true },
        'demosaic.cfa_pattern': { label: 'CFA pattern', type: 'text', tag: 'CFAPattern', readonly: true },
        'demosaic.algorithm': { label: 'Algorithm', type: 'text', tag: '', readonly: true },
        'orientation_flip.orientation': { label: 'Orientation', type: 'text', tag: 'Orientation', readonly: true },
    };
    /** Rows shown in each section, in order (keys not present in fileMeta.fields are skipped). */
    const SECTION_FIELDS = {
        raw_cfa: ['raw_cfa.cfa_pattern', 'raw_cfa.bits', 'raw_cfa.compression', 'raw_cfa.size'],
        linearization: ['linearization.black_level', 'linearization.white_level'],
        default_crop: ['default_crop.active_area', 'default_crop.default_crop_origin', 'default_crop.default_crop_size', 'default_crop.default_scale'],
        demosaic: ['demosaic.cfa_pattern'],
        white_balance: ['white_balance.temperature', 'white_balance.tint', 'white_balance.as_shot_neutral'],
        hue_sat_map: ['hue_sat_map.source', 'hue_sat_map.dims'],
        exposure_curve: ['exposure_curve.exposure', 'exposure_curve.shadows', 'exposure_curve.baseline'],
        profile_lut: ['profile_lut.source', 'profile_lut.dims'],
        tone_map: ['tone_map.source'],
        color_space_transform: ['color_space_transform.output'],
        gamma_correction: ['gamma_correction.gamma'],
        orientation_flip: ['orientation_flip.orientation'],
    };
    /** Field key prefix a section reads: local ids sometimes differ from stage ids (hue_sat_map -> huesat_map). */
    const KEY_PREFIX = {};
    /** Stages that have no effect or no controls: one-line summary instead of rows. */
    const SUMMARY = { xyz_to_prophoto: 'Fixed transform, no file parameters.' };
    const MATRICES = ['color_matrix_1', 'color_matrix_2', 'forward_matrix_1', 'forward_matrix_2', 'camera_calibration_1', 'camera_calibration_2', 'analog_balance'];

    /** Stages with an advanced editor, and which editor window opens. */
    const ADVANCED = { white_balance: 'whitepoint', tone_map: 'tonecurve' };
    MODISP.ui.schema = { LIBRARY, SHORT, FUSED, LEGACY, LABELS, GROUPS, FIELDS, SECTION_FIELDS, KEY_PREFIX, ADVANCED, SUMMARY, MATRICES,
        short: id => SHORT[id] || LABELS[id] || id,
        label: id => LABELS[id] || id.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()),
        group: id => GROUPS[id] || 'Raw',
        field: (key, v) => Object.assign({}, FIELDS[key] || { label: key.split('.').pop().replace(/_/g, ' '), type: 'text', readonly: true }, v) };
})(window);
