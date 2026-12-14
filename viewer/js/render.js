/*
 * MOD-ISP: single-pass WebGL2 renderer.
 *
 * One fragment shader runs the whole render for each output pixel, so no
 * full-resolution intermediate buffers exist on the GPU:
 *
 *   stage 2 (uint16 CFA / RGB texture; a 2x2 Bayer CFA is demosaiced on the CPU by AHD, pipeline.js) -> demosaic (SDK integer bilinear for other CFAs)
 *   -> white balance + camera->ProPhoto -> HueSatMap -> ProfileGainTableMap
 *   -> exposure ramp -> LookTable -> tone curve (RGBTone) -> output colour
 *   space -> sRGB gamma -> orientation
 *
 * `tap` stops after a stage and writes its float value (for the stage views
 * and tests). Ported from the modisp Python modules.
 */
const Renderer = (function () {
    'use strict';

    const STAGES = ['final', 'demosaic', 'white_balance', 'huesat_map', 'profile_gain_table_map',
                    'exposure_curve', 'profile_lut', 'tone_mapping', 'color_space_transform', 'gamma_correction',
                    'rgb_tables', 'semantic_mask'];

    const VS = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

    const FS = `#version 300 es
#define PREP __PREP__
#define PREP_UINT __PREP_UINT__
precision highp float;
precision highp int;
precision highp usampler2D;
precision highp sampler2D;
precision highp sampler3D;

uniform highp usampler2D u_rawU;   // integer stage 2
uniform sampler2D u_rawF;          // float stage 2
uniform bool u_float;
uniform int u_mode;                // 0 Bayer CFA, 1 other CFA, 2 RGB (LinearRaw or binned)
uniform ivec4 u_pat;               // Bayer colours at (0,0) (0,1) (1,0) (1,1) of the texture
uniform ivec2 u_rawSize;
uniform ivec2 u_cropOrigin;        // texture coords of the crop's (0, 0)
uniform ivec2 u_cropSize;          // unoriented output size (texture resolution)
uniform int u_orient;              // EXIF orientation 1-8
uniform ivec2 u_regionOrigin;      // region of the (oriented or unoriented) output rendered
uniform vec2 u_regionScale;        // output pixels per fragment
uniform bool u_oriented;
uniform int u_flipH;                // > 0: canvas output, flip rows (viewport height)
uniform int u_tap;
uniform int u_start;                // > 0: start after pipeline position u_start, reading u_cache
uniform sampler2D u_cache;           // view-resolution output of that position
uniform highp usampler2D u_pre;      // pre-demosaic stage views (taps 20-24): R raw, G linearized, B raw after OpcodeList1, A after OpcodeList2
uniform float u_rawScale;            // 1 / white level of the unlinearized sensor values
uniform ivec4 u_cfaP[9]; uniform ivec2 u_cfaDim;     // CFA plane (0 R, 1 G, 2 B, 3 other) per pattern position, 4 per vector
uniform ivec4 u_preCrop;             // default crop in active-area texels (x, y, w, h)
uniform bool u_viewGamma;            // sRGB-encode intermediate (linear) stages for viewing
uniform bool u_cfaColor;             // mosaic views (taps 20-24): tint each sample with its CFA colour (else grey, the sample value)
uniform int u_enable;              // bit per module
// generic CFA kernels: per phase, per colour, up to 12 taps (dRow, dCol, w16)
uniform sampler2D u_kernels;
uniform ivec2 u_cfaRepeat;           // scaled-grid pattern size
uniform int u_layout;                // CFALayout (2-5 staggered)
uniform ivec2 u_s3Size;              // stage-3 size (demosaiced grid, or the binned texture)

uniform vec3 u_camWhite;
uniform mat3 u_camToRGB;

uniform sampler3D u_hsm; uniform ivec3 u_hsmDims; uniform int u_hsmEnc; uniform float u_hsmAmount;
uniform sampler3D u_look; uniform ivec3 u_lookDims; uniform int u_lookEnc; uniform float u_lookAmount;

uniform sampler3D u_pgtm; uniform ivec3 u_pgtmDims;   // (N, H, V)
uniform vec4 u_pgtmSpacing;   // spacingV, spacingH, originV, originH
uniform vec4 u_pgtmW[2];      // weights r, g, b, min, max (packed: uniform vectors are scarce on phones)
uniform float u_pgtmGamma; uniform float u_pgtmExpGain;
uniform vec2 u_stage3Size; uniform vec2 u_stage3Offset; uniform float u_stage3Step;

uniform vec4 u_expo;          // black, white, slope, radius
uniform float u_expoQ;
uniform sampler2D u_tone;     // 4097 x 1
uniform mat3 u_outMat;
uniform int u_outMode;             // 0: RGB output space (matrix, clip), 1: CIELAB (D50), encoded L/100, (a+128)/255, (b+128)/255
uniform int u_xfer;                // stage 16 transfer: 0 sRGB curve, 1 ROMM (ProPhoto), 2 none, 3 power law
uniform float u_gamma;             // exponent of the power law
uniform vec3 u_labWhite;           // PCS white (D50) XYZ
uniform float u_saturation;

#if PREP && PREP_UINT
out uvec4 o_u;
#else
out vec4 o_color;
#endif

const int EN_WB = 1, EN_HSM = 2, EN_PGTM = 4, EN_EXPO = 8, EN_LOOK = 16, EN_TONE = 32, EN_CST = 64, EN_GAMMA = 128, EN_RGBT = 256;
bool on(int m) { return (u_enable & m) != 0; }

// ---------------- stage 2 / demosaic ----------------
int reflect2(int v, int n) { return v < 0 ? v + 2 : (v >= n ? v - 2 : v); }   // CFA-aware (period 2) padding
uint rawAt(int y, int x) { return texelFetch(u_rawU, ivec2(reflect2(x, u_rawSize.x), reflect2(y, u_rawSize.y)), 0).r; }
float rawAtF(int y, int x) { return texelFetch(u_rawF, ivec2(reflect2(x, u_rawSize.x), reflect2(y, u_rawSize.y)), 0).r; }
int patAt(int y, int x) { int i = ((y & 1) << 1) | (x & 1); return i == 0 ? u_pat.x : (i == 1 ? u_pat.y : (i == 2 ? u_pat.z : u_pat.w)); }

vec3 demosaicBayer(ivec2 p) {
    int y = p.y, x = p.x;
    int col = patAt(y, x);
    if (u_float) {
        float c = rawAtF(y, x);
        float n = rawAtF(y - 1, x), s = rawAtF(y + 1, x), w = rawAtF(y, x - 1), e = rawAtF(y, x + 1);
        float a4 = (n + s + e + w) * 0.25, ans = (n + s) * 0.5, aew = (e + w) * 0.5;
        float a4c = (rawAtF(y - 1, x - 1) + rawAtF(y - 1, x + 1) + rawAtF(y + 1, x - 1) + rawAtF(y + 1, x + 1)) * 0.25;
        if (col == 0) return vec3(c, a4, a4c);
        if (col == 2) return vec3(a4c, a4, c);
        bool redRow = patAt(y, x + 1) == 0;
        return redRow ? vec3(aew, c, ans) : vec3(ans, c, aew);
    }
    uint c = rawAt(y, x);
    uint n = rawAt(y - 1, x), s = rawAt(y + 1, x), w = rawAt(y, x - 1), e = rawAt(y, x + 1);
    // SDK integer bilinear: (128 + 64 * sum) >> 8 and (128 + 128 * sum) >> 8
    uint a4 = (n + s + e + w + 2u) >> 2;
    uint ans = (n + s + 1u) >> 1, aew = (e + w + 1u) >> 1;
    uint a4c = (rawAt(y - 1, x - 1) + rawAt(y - 1, x + 1) + rawAt(y + 1, x - 1) + rawAt(y + 1, x + 1) + 2u) >> 2;
    vec3 r;
    if (col == 0) r = vec3(float(c), float(a4), float(a4c));
    else if (col == 2) r = vec3(float(a4c), float(a4), float(c));
    else {
        bool redRow = patAt(y, x + 1) == 0;
        r = redRow ? vec3(float(aew), float(c), float(ans)) : vec3(float(ans), float(c), float(aew));
    }
    return r / 65535.0;
}

int reflectP(int v, int n, int period) { return v < 0 ? v + period : (v >= n ? v - period : v); }
ivec2 gridToRaw(int gy, int gx) {          // a staggered grid position that holds a raw sample
    if (u_layout == 2 || u_layout == 3) return ivec2(gx, gy >> 1);
    if (u_layout == 4 || u_layout == 5) return ivec2(gx >> 1, gy);
    return ivec2(gx, gy);
}
uniform int u_planes;                // CFA planes (3, or 4 for CMYG / RGBE)
uniform bool u_four;                 // 4-plane camera: WB uses the 3x4 matrix on the prepass output
uniform mat4x3 u_camToRGB4; uniform vec4 u_camWhite4;
vec4 demosaicGeneric4(ivec2 p) {
    // kernels texture: row = phase * planes + plane, 12 texels of (dRow, dCol, w16); CFA-period edge repeat
    int phase = (p.y % u_cfaRepeat.x) * u_cfaRepeat.y + (p.x % u_cfaRepeat.y);
    vec4 r = vec4(0.0);
    for (int c = 0; c < min(u_planes, 4); c++) {
        float acc = 0.0;
        uint iacc = 128u;
        for (int k = 0; k < 12; k++) {
            vec4 t = texelFetch(u_kernels, ivec2(k, phase * u_planes + c), 0);
            if (t.z == 0.0) break;
            int yy = reflectP(p.y + int(t.x), u_s3Size.y, u_cfaRepeat.x), xx = reflectP(p.x + int(t.y), u_s3Size.x, u_cfaRepeat.y);
            ivec2 q = clamp(gridToRaw(yy, xx), ivec2(0), u_rawSize - 1);
            if (u_float) acc += t.z / 256.0 * texelFetch(u_rawF, q, 0).r;
            else iacc += uint(t.z) * texelFetch(u_rawU, q, 0).r;
        }
        r[c] = u_float ? acc : float(min(iacc >> 8, 65535u)) / 65535.0;
    }
    return r;
}
vec3 demosaicGeneric(ivec2 p) { return demosaicGeneric4(p).rgb; }
vec4 stage3_4(ivec2 p) {         // 4-plane stage 3 (prepass input)
    if (u_mode == 1) return demosaicGeneric4(p);
    ivec2 q = clamp(p, ivec2(0), u_rawSize - 1);
    if (u_float) return texelFetch(u_rawF, q, 0);
    return vec4(texelFetch(u_rawU, q, 0)) / 65535.0;
}

vec3 stage3(ivec2 p) {
    if (u_mode == 0) return demosaicBayer(p);
    if (u_mode == 1) return demosaicGeneric(p);
    ivec2 q = clamp(p, ivec2(0), u_rawSize - 1);
    if (u_float) return texelFetch(u_rawF, q, 0).rgb;
    return vec3(texelFetch(u_rawU, q, 0).rgb) / 65535.0;
}

// ---------------- HSV (dng_reference RGBtoHSV / HSVtoRGB) ----------------
vec3 rgb2hsv(vec3 c) {
    float v = max(max(c.r, c.g), c.b), mn = min(min(c.r, c.g), c.b), gap = v - mn;
    float s = (gap > 0.0 && v > 0.0) ? gap / v : 0.0, h = 0.0;
    if (gap > 0.0) {
        if (c.r == v) { h = (c.g - c.b) / gap; if (h < 0.0) h += 6.0; }
        else if (c.g == v) h = 2.0 + (c.b - c.r) / gap;
        else h = 4.0 + (c.r - c.g) / gap;
    }
    return vec3(h, s, v);
}
vec3 hsv2rgb(float h, float s, float v) {
    if (s <= 0.0) return vec3(v);
    h = mod(h, 6.0); if (h < 0.0) h += 6.0;
    int i = int(floor(h)); float f = h - float(i);
    float p = v * (1.0 - s), q = v * (1.0 - s * f), t = v * (1.0 - s * (1.0 - f));
    if (i == 0 || i >= 6) return vec3(v, t, p);
    if (i == 1) return vec3(q, v, p);
    if (i == 2) return vec3(p, v, t);
    if (i == 3) return vec3(p, q, v);
    if (i == 4) return vec3(t, p, v);
    return vec3(v, p, q);
}
float srgbEnc(float x) { return x <= 0.0031308 ? x * 12.92 : 1.055 * pow(x, 1.0 / 2.4) - 0.055; }
float rommEnc(float x) {            // ProPhoto: spline toe of slope 32 up to x1, then x^(1/1.8) (the library's reference constants)
    const float x1 = 8.2118790552e-4, y1 = 0.019310851, s0 = 32.0, s1 = 13.064306598;
    x = clamp(x, 0.0, 1.0);
    if (x > x1) return clamp(pow(x, 1.0 / 1.8), 0.0, 1.0);
    float B = x / x1, C = (x1 - x) / x1;
    return clamp((s0 * x1 * B) * (C * C) + (y1 * (2.0 - B + C) - s1 * x1 * C) * (B * B), 0.0, 1.0);
}
float xferEnc(float x) {
    if (u_xfer == 1) return rommEnc(x);
    if (u_xfer == 2) return clamp(x, 0.0, 1.0);
    if (u_xfer == 3) return pow(clamp(x, 0.0, 1.0), 1.0 / u_gamma);
    return srgbEnc(clamp(x, 0.0, 1.0));
}
vec3 xyzToLabEnc(vec3 xyz) {
    const float EPS = 216.0 / 24389.0, SLOPE = 841.0 / 108.0;
    vec3 t = xyz / u_labWhite;
    vec3 f = vec3(t.x > EPS ? pow(t.x, 1.0 / 3.0) : t.x * SLOPE + 4.0 / 29.0, t.y > EPS ? pow(t.y, 1.0 / 3.0) : t.y * SLOPE + 4.0 / 29.0,
                  t.z > EPS ? pow(t.z, 1.0 / 3.0) : t.z * SLOPE + 4.0 / 29.0);
    return clamp(vec3((116.0 * f.y - 16.0) / 100.0, (500.0 * (f.x - f.y) + 128.0) / 255.0, (200.0 * (f.y - f.z) + 128.0) / 255.0), 0.0, 1.0);
}
float srgbDec(float y) { return y <= 0.0031308 * 12.92 ? y / 12.92 : pow((y + 0.055) / 1.055, 2.4); }

#define LUT_FETCH(T, s, h, v) texelFetch(T, ivec3(s, h, v), 0).rgb
#define DEFINE_LUT(NAME, T) \\
vec3 NAME(vec3 rgb, ivec3 dims, int enc) { \\
    rgb = clamp(rgb, 0.0, 1.0); \\
    vec3 hsv = rgb2hsv(rgb); \\
    int hd = dims.x, sd = dims.y, vd = dims.z; \\
    float hS = hd < 2 ? 0.0 : float(hd) / 6.0, sS = float(sd - 1), vS = float(vd - 1); \\
    bool hasEnc = enc == 1; \\
    float vEnc = (hasEnc && vd >= 2) ? srgbEnc(clamp(hsv.z, 0.0, 1.0)) : hsv.z; \\
    float hs = hsv.x * hS, ss = hsv.y * sS, vs = vEnc * vS; \\
    int h0 = clamp(int(floor(hs)), 0, hd - 1), s0 = clamp(int(floor(ss)), 0, max(0, sd - 2)), v0 = clamp(int(floor(vs)), 0, max(0, vd - 2)); \\
    int h1 = (h0 + 1) % hd; \\
    float hf = hs - float(h0), sf = ss - float(s0), vf = vs - float(v0); \\
    vec3 b; \\
    if (vd < 2) { \\
        vec3 a0 = LUT_FETCH(T, s0, h0, 0) * (1.0 - hf) + LUT_FETCH(T, s0, h1, 0) * hf; \\
        vec3 a1 = LUT_FETCH(T, s0 + 1, h0, 0) * (1.0 - hf) + LUT_FETCH(T, s0 + 1, h1, 0) * hf; \\
        b = a0 * (1.0 - sf) + a1 * sf; \\
    } else { \\
        vec3 a00 = LUT_FETCH(T, s0, h0, v0) * (1.0 - hf) + LUT_FETCH(T, s0, h1, v0) * hf; \\
        vec3 a01 = LUT_FETCH(T, s0, h0, v0 + 1) * (1.0 - hf) + LUT_FETCH(T, s0, h1, v0 + 1) * hf; \\
        vec3 a10 = LUT_FETCH(T, s0 + 1, h0, v0) * (1.0 - hf) + LUT_FETCH(T, s0 + 1, h1, v0) * hf; \\
        vec3 a11 = LUT_FETCH(T, s0 + 1, h0, v0 + 1) * (1.0 - hf) + LUT_FETCH(T, s0 + 1, h1, v0 + 1) * hf; \\
        vec3 a0 = a00 * (1.0 - vf) + a01 * vf, a1 = a10 * (1.0 - vf) + a11 * vf; \\
        b = a0 * (1.0 - sf) + a1 * sf; \\
    } \\
    float h = hsv.x + b.x * (6.0 / 360.0); \\
    float s = min(hsv.y * b.y, 1.0); \\
    float v = clamp(vEnc * b.z, 0.0, 1.0); \\
    if (hasEnc) v = srgbDec(v); \\
    return hsv2rgb(h, s, v); \\
}
DEFINE_LUT(applyHSM, u_hsm)
DEFINE_LUT(applyLook, u_look)

// ---------------- ProfileGainTableMap ----------------
vec3 applyPGTM(vec3 c, ivec2 p) {
    vec2 pos = u_stage3Offset + (vec2(p) + 0.5) * u_stage3Step;    // stage-3 pixel centre
    vec2 uv = pos / u_stage3Size;                                   // (x, y) relative
    float xm = clamp((uv.x - u_pgtmSpacing.w) / u_pgtmSpacing.y, 0.0, float(u_pgtmDims.y - 1));
    float ym = clamp((uv.y - u_pgtmSpacing.z) / u_pgtmSpacing.x, 0.0, float(u_pgtmDims.z - 1));
    int x0 = int(floor(xm)), y0 = int(floor(ym));
    int x1 = min(x0 + 1, u_pgtmDims.y - 1), y1 = min(y0 + 1, u_pgtmDims.z - 1);
    float xf = xm - float(x0), yf = ym - float(y0);
    float mn = min(min(c.r, c.g), c.b), mx = max(max(c.r, c.g), c.b);
    float w = u_pgtmW[0].x * c.r + u_pgtmW[0].y * c.g + u_pgtmW[0].z * c.b + u_pgtmW[0].w * mn + u_pgtmW[1].x * mx;
    w = clamp(w * u_pgtmExpGain, 0.0, 1.0);
    if (u_pgtmGamma != 1.0) w = pow(w, u_pgtmGamma);
    float ws = w * float(u_pgtmDims.x);
    int w0 = clamp(int(floor(ws)), 0, u_pgtmDims.x - 1), w1 = min(w0 + 1, u_pgtmDims.x - 1);
    float wf = ws - float(w0);
    #define G(yy, xx, ww) texelFetch(u_pgtm, ivec3(ww, xx, yy), 0).r
    float g00 = mix(G(y0, x0, w0), G(y0, x0, w1), wf), g01 = mix(G(y0, x1, w0), G(y0, x1, w1), wf);
    float g10 = mix(G(y1, x0, w0), G(y1, x0, w1), wf), g11 = mix(G(y1, x1, w0), G(y1, x1, w1), wf);
    float g = mix(mix(g00, g01, xf), mix(g10, g11, xf), yf);
    return clamp(c * g, 0.0, 1.0);
}

// ---------------- tone ----------------
float toneLookup(float x) {
    float y = clamp(x, 0.0, 1.0) * 4096.0;
    int i = clamp(int(y), 0, 4095);
    float f = y - float(i);
    return texelFetch(u_tone, ivec2(i, 0), 0).r * (1.0 - f) + texelFetch(u_tone, ivec2(i + 1, 0), 0).r * f;
}
vec3 applyTone(vec3 c) {
    c = clamp(c, 0.0, 1.0);
    // RGBTone: tone max and min, keep mid's relative position
    float r = c.r, g = c.g, b = c.b;
    int rr = int(!(r >= g)) + int(!(r >= b)), rg = int(r >= g) + int(!(g >= b)), rb = int(r >= b) + int(g >= b);
    float mx = rr == 0 ? r : (rg == 0 ? g : b);
    float md = rr == 1 ? r : (rg == 1 ? g : b);
    float mn = rr == 2 ? r : (rg == 2 ? g : b);
    float mxT = toneLookup(mx), mnT = toneLookup(mn);
    float mdT = mnT + (mxT - mnT) * (mx != mn ? (md - mn) / (mx - mn) : 0.0);
    return vec3(rr == 0 ? mxT : (rr == 1 ? mdT : mnT), rg == 0 ? mxT : (rg == 1 ? mdT : mnT), rb == 0 ? mxT : (rb == 1 ? mdT : mnT));
}


// ---------------- OpcodeList3 ----------------
uniform vec2 u_s3Origin; uniform float u_s3Step;      // stage-3 coords of stage texel t: origin + t * step + (step - 1) / 2
uniform bool u_warp;
uniform highp usampler2D u_s3U; uniform sampler2D u_s3F;   // prepass output (stage 3 before the warp)
uniform vec2 u_wCenter; uniform float u_wNorm; uniform int u_wPlanes; uniform int u_wFlags;
uniform vec4 u_wKr[12];              // 15 radial coefficients per plane, 4 per vector (element o + j at [(o + j) >> 2][(o + j) & 3])
uniform vec4 u_wKtValid[3];          // per plane: tangential kt (xy), valid radius range (zw)
#define L3N __L3N__
uniform int u_l3Count; uniform ivec4 u_l3Type[L3N / 4]; uniform ivec4 u_l3After[L3N / 4];   // slot k at [k >> 2][k & 3]
uniform vec4 u_l3A[L3N]; uniform vec4 u_l3B[L3N]; uniform vec4 u_l3C[L3N]; uniform vec4 u_l3D[L3N];
uniform sampler2D u_gainAtlas; uniform int u_atlasW;

uniform bool u_resample; uniform vec4 u_rsCrop; uniform vec2 u_rsOut;   // DefaultScale render resample
vec2 s3coord(ivec2 t) { return u_s3Origin + vec2(t) * u_s3Step + (u_s3Step - 1.0) * 0.5; }

// pointwise OpcodeList3 ops, generated from the registry in js/opcodes.js
/*__OPCODE_GLSL__*/

vec3 l3Apply(vec3 c, vec2 s, int which) {     // which: 0 all, 1 before the warp, 2 after
    for (int k = 0; k < min(u_l3Count, L3N); k++) {
        int after = u_l3After[k >> 2][k & 3];
        if (which == 1 && after != 0) continue;
        if (which == 2 && after == 0) continue;
        c = l3Op(u_l3Type[k >> 2][k & 3], c, s, u_l3A[k], u_l3B[k], u_l3C[k], u_l3D[k]);
    }
    return c;
}

float wKr(int i) { return u_wKr[i >> 2][i & 3]; }
float warpRatio(float rr, int pl) {
    int o = pl * 15;
    if ((u_wFlags & 1) != 0) {             // fisheye
        if (rr < 1.0e-12) return 1.0;
        float r = sqrt(rr), t = atan(r), t2 = t * t;
        return t * (wKr(o) + t2 * (wKr(o + 1) + t2 * (wKr(o + 2) + t2 * wKr(o + 3)))) / r;
    }
    vec2 v = u_wKtValid[pl].zw;
    rr = clamp(rr, v.x * v.x, v.y * v.y);
    float r = sqrt(rr), poly = wKr(o + 14);
    for (int j = 13; j >= 0; j--) poly = poly * r + wKr(o + j);
    return (u_wFlags & 2) != 0 ? 1.0 / poly : poly;
}
vec2 warpSrc(vec2 s, int pl) {
    vec2 diff = s - u_wCenter, dn = diff / u_wNorm;
    float rr = min(dot(dn, dn), 1.0);
    if ((u_wFlags & 8) != 0) return u_wCenter + diff * warpRatio(rr, pl);           // radial only
    vec2 kt = u_wKtValid[pl].xy;
    float tv = kt.x * (rr + 2.0 * dn.y * dn.y) + 2.0 * kt.y * dn.x * dn.y;
    float th = kt.y * (rr + 2.0 * dn.x * dn.x) + 2.0 * kt.x * dn.x * dn.y;
    if ((u_wFlags & 4) != 0) return u_wCenter + diff + u_wNorm * vec2(th, tv);     // tangential only
    return u_wCenter + u_wNorm * (dn * warpRatio(rr, pl) + vec2(th, tv));
}
float keys(float x) {
    x = abs(x);
    if (x >= 2.0) return 0.0;
    if (x >= 1.0) return ((-0.75 * x + 3.75) * x - 6.0) * x + 3.0;
    return (1.25 * x - 2.25) * x * x + 1.0;
}
vec3 s3Fetch(ivec2 t) {
    t = clamp(t, ivec2(0), u_s3Size - 1);
    return u_float ? texelFetch(u_s3F, t, 0).rgb : vec3(texelFetch(u_s3U, t, 0).rgb) / 65535.0;
}
uniform bool u_usePrep;              // read stage 3 from the prepass texture (else compute it per tap)
// PER_TAP 0 (Direct3D): the filter only reads the prepass texture. Stage 3 inside the filter loop took Direct3D about
// 40 s to compile on a laptop; the prepass programs compile in about 1 s.
#define PER_TAP __PERTAP__
vec3 s3At(ivec2 t) {
#if PER_TAP
    if (u_usePrep) return s3Fetch(t);
    t = clamp(t, ivec2(0), u_s3Size - 1);
    return l3Apply(stage3(t), s3coord(t), 1);
#else
    return s3Fetch(t);
#endif
}
vec4 s3Fetch4(ivec2 t) {
    t = clamp(t, ivec2(0), u_s3Size - 1);
    return u_float ? texelFetch(u_s3F, t, 0) : vec4(texelFetch(u_s3U, t, 0)) / 65535.0;
}
// Stage 3 filtered at a source position: bicubic through the lens warp (one pass per warped plane, 1/32 px) or
// dng_render ResampleImage(DefaultCropArea -> final size), bicubic, 1/128 px, kernel widened when shrinking (with a warp,
// the resample position goes through the warp). Direct3D pastes a copy of a function at every call, so s3At (all of
// stage 3) is called from this one loop only: three bicubic and one resample call site took minutes to compile there.
vec3 filterS3(ivec2 q, vec2 s) {
    vec2 src = u_resample ? (vec2(q) + 0.5) * u_rsCrop.zw / u_rsOut - 0.5 + u_rsCrop.xy : s;
    vec2 lim = u_s3Origin + vec2(u_s3Size) * u_s3Step - 1.0;
    int passes = u_warp && u_wPlanes > 1 ? 3 : 1;
    vec3 c = vec3(0.0);
    for (int pl = 0; pl < passes; pl++) {
        vec2 tc, scale = vec2(1.0), fq = vec2(32.0);
        ivec2 rad = ivec2(2);
        if (u_warp) tc = (clamp(warpSrc(src, pl), vec2(0.0), lim) - u_s3Origin - (u_s3Step - 1.0) * 0.5) / u_s3Step;
        else {
            tc = (src - u_s3Origin - (u_s3Step - 1.0) * 0.5) / u_s3Step;
            scale = min(u_rsOut * u_s3Step / u_rsCrop.zw, vec2(1.0));
            rad = min(ivec2(ceil(2.0 / scale)), ivec2(8));
            fq = vec2(128.0);
        }
        vec2 fl = floor(tc), f = floor((tc - fl) * fq) / fq;
        highp float wx[16], wy[16]; float sx = 0.0, sy = 0.0;
        for (int i = 0; i < 16; i++) {
            wx[i] = i < 2 * rad.x ? keys((float(i - rad.x + 1) - f.x) * scale.x) : 0.0;
            wy[i] = i < 2 * rad.y ? keys((float(i - rad.y + 1) - f.y) * scale.y) : 0.0;
            sx += wx[i]; sy += wy[i];
        }
        vec3 acc = vec3(0.0);
        ivec2 b = ivec2(fl) - rad + 1;
        for (int j = 0; j < min(2 * rad.y, 16); j++) {
            vec3 row = vec3(0.0);
            for (int i = 0; i < min(2 * rad.x, 16); i++) {
                vec3 v = s3At(b + ivec2(i, j));
                if (u_warp) acc += wx[i] * wy[j] * v; else row += wx[i] * v;     // the summation order of each original
            }
            if (!u_warp) acc += wy[j] * row;
        }
        vec3 v = acc / (sx * sy);
        if (pl == 0) c = v; else if (pl == 1) c.g = v.g; else c.b = v.b;
    }
    c = clamp(c, 0.0, 1.0);
    return u_float ? c : floor(c * 65535.0 + 0.5) / 65535.0;    // stored back into the uint16 stage image
}


// ---------------- RGBTables (DNG 1.6) ----------------
uniform int u_rtCount; uniform bool u_rtSeq;
uniform ivec4 u_rtInfo[5];          // divisions, atlas row, gamma row (-1 linear), mask index (-1 background)
uniform ivec4 u_rtFlags[2];         // table k at [k >> 2][k & 3]; 1: matrix to the table's primaries, 2: gamut extension
uniform mat3 u_rtEnc[5]; uniform mat3 u_rtDec[5];
uniform sampler2D u_rtAtlas;        // table k texel (g * D + b, row + r), 16-bit sample values
uniform sampler2D u_rtGamma;        // 4098-entry encode / decode tables, two rows per gamma
uniform sampler2D u_rtW;            // 16-bit bicubic weights: row (2 * mask + axis) * 128 + subsample
uniform sampler2D u_rtMasks;        // masks stacked vertically, 8-bit
uniform ivec4 u_rtMaskInfo[4];      // width, height, atlas row, unused
uniform ivec4 u_rtMaskRad[4];       // radius vertical, horizontal
uniform vec2 u_rtStage3;            // W3, H3 the masks are resampled to

int roundAway(float t) { return int(t > 0.0 ? floor(t + 0.5) : ceil(t - 0.5)); }
int maskTexel(int k, int x, int y) {
    ivec4 mi = u_rtMaskInfo[k];
    return int(texelFetch(u_rtMasks, ivec2(clamp(x, 0, mi.x - 1), mi.z + clamp(y, 0, mi.y - 1)), 0).r * 255.0 + 0.5);
}
// ResampleImage(mask -> stage-3 size): RefResampleDown16 then RefResampleAcross16, pixel range 255
float rtMask(int k, vec2 s) {
    ivec4 mi = u_rtMaskInfo[k];
    int rv = u_rtMaskRad[k].x, rh = u_rtMaskRad[k].y;
    int ry = roundAway(((s.y + 0.5) * float(mi.y) / u_rtStage3.y - 0.5) * 128.0);
    int rx = roundAway(((s.x + 0.5) * float(mi.x) / u_rtStage3.x - 0.5) * 128.0);
    int row0 = (ry >> 7) + 1 - rv, fr = ry & 127;
    int col0 = (rx >> 7) + 1 - rh, fc = rx & 127;
    int acc = 0;
    for (int i = 0; i < min(2 * rh, 16); i++) {
        int v = 8192;
        for (int j = 0; j < min(2 * rv, 16); j++) {
            v += int(texelFetch(u_rtW, ivec2(j, (2 * k) * 128 + fr), 0).r) * maskTexel(k, col0 + i, row0 + j);
        }
        int tv = clamp(v >> 14, 0, 255);
        acc += int(texelFetch(u_rtW, ivec2(i, (2 * k + 1) * 128 + fc), 0).r) * tv;
    }
    return float(clamp((acc + 8192) >> 14, 0, 255)) * (1.0 / 255.0);
}
float rtGamma(int row, float x) {
    float y = clamp(x, 0.0, 1.0) * 4096.0;
    int i = clamp(int(y), 0, 4095);
    float f = y - float(i);
    return texelFetch(u_rtGamma, ivec2(i, row), 0).r * (1.0 - f) + texelFetch(u_rtGamma, ivec2(i + 1, row), 0).r * f;
}
vec3 rtFetch(int D, int row, ivec3 i) { return texelFetch(u_rtAtlas, ivec2(i.g * D + i.b, row + i.r), 0).rgb; }
// RefRGBtoRGBTable3D for table k (mask applied by the caller)
vec3 rtTable(int k, vec3 c) {
    ivec4 inf = u_rtInfo[k];
    int D = inf.x;
    int fl = u_rtFlags[k >> 2][k & 3];
    bool mat = (fl & 1) != 0, gamut = (fl & 2) != 0;
    vec3 x = c, delta = vec3(0.0);
    if (mat) { vec3 e = u_rtEnc[k] * c; x = clamp(e, 0.0, 1.0); if (gamut) delta = e - x; }
    if (inf.z >= 0) x = vec3(rtGamma(2 * inf.z, x.r), rtGamma(2 * inf.z, x.g), rtGamma(2 * inf.z, x.b));
    vec3 xs = x * float(D - 1);
    ivec3 i = clamp(ivec3(xs), ivec3(0), ivec3(D - 2));
    vec3 f = xs - vec3(i);
    ivec3 o1, o2; float f1, f2, f3;
    if (f.g >= f.r) {
        if (f.b >= f.g) { o1 = ivec3(0, 0, 1); o2 = ivec3(0, 1, 1); f1 = f.b; f2 = f.g; f3 = f.r; }
        else if (f.b >= f.r) { o1 = ivec3(0, 1, 0); o2 = ivec3(0, 1, 1); f1 = f.g; f2 = f.b; f3 = f.r; }
        else { o1 = ivec3(0, 1, 0); o2 = ivec3(1, 1, 0); f1 = f.g; f2 = f.r; f3 = f.b; }
    } else {
        if (f.b >= f.r) { o1 = ivec3(0, 0, 1); o2 = ivec3(1, 0, 1); f1 = f.b; f2 = f.r; f3 = f.g; }
        else if (f.b >= f.g) { o1 = ivec3(1, 0, 0); o2 = ivec3(1, 0, 1); f1 = f.r; f2 = f.b; f3 = f.g; }
        else { o1 = ivec3(1, 0, 0); o2 = ivec3(1, 1, 0); f1 = f.r; f2 = f.g; f3 = f.b; }
    }
    vec3 y = ((1.0 - f1) * rtFetch(D, inf.y, i) + (f1 - f2) * rtFetch(D, inf.y, i + o1)
            + (f2 - f3) * rtFetch(D, inf.y, i + o2) + f3 * rtFetch(D, inf.y, i + ivec3(1))) * (1.0 / 65535.0);
    y = clamp(y, 0.0, 1.0);
    if (inf.z >= 0) y = vec3(rtGamma(2 * inf.z + 1, y.r), rtGamma(2 * inf.z + 1, y.g), rtGamma(2 * inf.z + 1, y.b));
    if (mat) y = clamp(u_rtDec[k] * (y + delta), 0.0, 1.0);
    return y;
}
vec3 applyRGBT(vec3 src, vec2 s) {
    // one rtMask and one rtTable call (Direct3D inlines every call site)
    highp float m[5]; float tot = 0.0; int bg = -1;
    for (int k = 0; k < min(u_rtCount, 5); k++) {
        if (u_rtInfo[k].w >= 0) { m[k] = rtMask(u_rtInfo[k].w, s); tot += m[k]; } else { bg = k; m[k] = 1.0; }
    }
    if (u_rtSeq && bg >= 0 && u_rtCount > 1) m[bg] = 1.0 - min(1.0, tot);
    vec3 c = src, sum = vec3(0.0), bgc = src;
    float ms = 0.0;
    for (int k = 0; k < min(u_rtCount, 5); k++) {
        vec3 tk = rtTable(k, u_rtSeq ? c : src);
        if (u_rtSeq) c = c + m[k] * (tk - c);
        else if (u_rtInfo[k].w >= 0) { sum += tk * m[k]; ms += m[k]; }
        else bgc = src + (tk - src);
    }
    if (u_rtSeq) return c;
    float bgw = 1.0 - min(1.0, ms);
    return (sum + bgc * bgw) / (ms + bgw);
}

vec4 tapOut(vec3 c) { return (u_viewGamma && !(u_outMode == 1 && u_tap == 8)) ? vec4(srgbEnc(clamp(c.r, 0.0, 1.0)), srgbEnc(clamp(c.g, 0.0, 1.0)), srgbEnc(clamp(c.b, 0.0, 1.0)), 1.0) : vec4(c, 1.0); }

ivec2 unorient(ivec2 q) {
    int W = u_cropSize.x, H = u_cropSize.y;
    if (u_orient == 2) return ivec2(W - 1 - q.x, q.y);
    if (u_orient == 3) return ivec2(W - 1 - q.x, H - 1 - q.y);
    if (u_orient == 4) return ivec2(q.x, H - 1 - q.y);
    if (u_orient == 5) return ivec2(q.y, q.x);
    if (u_orient == 6) return ivec2(q.y, H - 1 - q.x);
    if (u_orient == 7) return ivec2(W - 1 - q.y, H - 1 - q.x);
    if (u_orient == 8) return ivec2(W - 1 - q.y, q.x);
    return q;
}


// ---------------- pre-demosaic views: 20 raw CFA, 22 after OpcodeList1 (raw values, before linearization), 21 linearized (after
// OpcodeList1), 23 after OpcodeList2, 24 active area + crop ----------------
vec3 cfaTint(ivec2 t) {
    int i = (t.y % u_cfaDim.x) * u_cfaDim.y + (t.x % u_cfaDim.y);
    int c = u_cfaP[i >> 2][i & 3];
    return c == 0 ? vec3(1.0, 0.0, 0.0) : (c == 1 ? vec3(0.0, 1.0, 0.0) : (c == 2 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.6)));
}
float preValue(int tap, ivec2 t) {
    t = clamp(t, ivec2(0), u_rawSize - 1);
    if (tap == 20) return float(texelFetch(u_pre, t, 0).r) * u_rawScale;
    if (tap == 21) return float(texelFetch(u_pre, t, 0).g) * (1.0 / 65535.0);
    if (tap == 22) return float(texelFetch(u_pre, t, 0).b) * u_rawScale;          // raw values, scaled by the white level for display only
    return float(texelFetch(u_pre, t, 0).a) * (1.0 / 65535.0);           // after OpcodeList2 (also for a binned mosaic)
}
// colourised mosaic; when the view is smaller than the sensor the samples under a pixel are averaged per colour
vec3 preTap(ivec2 p) {
    bool area = u_tap == 24;
    vec2 k = area ? vec2(u_rawSize) / vec2(u_cropSize) : vec2(1.0);
    vec2 st = u_regionScale * k;
    int n = clamp(int(ceil(max(st.x, st.y))), 1, 4);
    vec2 ctr = vec2(p) + 0.5 - 0.5 * u_regionScale;                 // footprint of this view pixel, output coordinates
    vec2 base = area ? ctr * k : ctr + vec2(u_cropOrigin);
    vec3 acc = vec3(0.0), w = vec3(0.0);
    int src = area ? 23 : u_tap;
    if (u_cfaDim == ivec2(2) && max(st.x, st.y) > 1.01) {
        // Bayer view smaller than the sensor: draw a Bayer mosaic at the view's own resolution. This pixel takes the CFA
        // colour of its screen pixel's 2 x 2 phase, and its value is the mean of that colour's samples under the footprint (whole 2 x 2
        // blocks, up to 4 x 4 of them). Averaging all colours over a footprint that does not line up with the pattern
        // beats against it and draws large blocks.
        ivec2 f = ivec2(gl_FragCoord.xy), ph = ivec2(f.x & 1, f.y & 1), s0 = max(ivec2(floor(base * 0.5)) * 2, ivec2(0));
        vec2 m = max(vec2(1.0), ceil((base + st - vec2(s0)) * 0.5));
        ivec2 nb = clamp(ivec2(m), ivec2(1), ivec2(4));
        float v = 0.0;
        for (int j = 0; j < 4; j++) { if (j >= nb.y) break; for (int i = 0; i < 4; i++) { if (i >= nb.x) break;
            v += preValue(src, s0 + ph + 2 * ivec2(floor((vec2(i, j) + 0.5) * m / vec2(nb))));
        } }
        v /= float(nb.x * nb.y);
        vec3 tint = u_cfaColor ? cfaTint(s0 + ph) : vec3(1.0);
        acc = tint * v; w = tint;
    } else {
        for (int j = 0; j < min(n, 4); j++) for (int i = 0; i < min(n, 4); i++) {
            ivec2 t = ivec2(floor(base + (vec2(i, j) + 0.5) * st / float(n)));
            vec3 tint = u_cfaColor ? cfaTint(clamp(t, ivec2(0), u_rawSize - 1)) : vec3(1.0);
            acc += tint * preValue(src, t); w += tint;
        }
    }
    vec3 c = acc / max(w, vec3(1.0e-6));
    if (area) {
        vec2 ct = (vec2(p) + 0.5) * k;                                  // texel coordinates of this output pixel
        vec4 cr = vec4(u_preCrop);
        bool inside = ct.x >= cr.x && ct.y >= cr.y && ct.x < cr.x + cr.z && ct.y < cr.y + cr.w;
        vec2 e = min(ct - cr.xy, cr.xy + cr.zw - ct);
        if (inside && min(e.x, e.y) < 1.5 * max(k.x, k.y)) return vec3(1.0, 0.85, 0.1);   // crop outline
        if (!inside) c *= 0.3;
    }
    return c;
}

#if !PREP
void main() {
    ivec2 frag = ivec2(gl_FragCoord.xy);
    if (u_flipH > 0) frag.y = u_flipH - 1 - frag.y;
    ivec2 q = u_regionOrigin + ivec2(floor((vec2(frag) + 0.5) * u_regionScale));
    ivec2 p = u_oriented ? unorient(q) : q;              // unoriented output pixel
    p = clamp(p, ivec2(0), u_cropSize - 1);
    ivec2 t = p + u_cropOrigin;
    vec2 s3 = u_resample ? (vec2(p) + 0.5) * u_rsCrop.zw / u_rsOut - 0.5 + u_rsCrop.xy : s3coord(t);
    if (u_tap == 11) { o_color = vec4(vec3(u_rtCount > 0 && u_rtInfo[0].w >= 0 ? rtMask(u_rtInfo[0].w, s3) : 0.0), 1.0); return; }
    if (u_tap >= 20) { o_color = tapOut(preTap(p)); return; }
    vec3 c;
    if (u_start > 0) c = texelFetch(u_cache, ivec2(gl_FragCoord.xy), 0).rgb;
    else if (u_four) {
        vec4 c4 = u_usePrep ? s3Fetch4(t) : stage3_4(clamp(t, ivec2(0), u_s3Size - 1));
        if (u_tap == 1) { o_color = tapOut(c4.rgb); return; }
        c = (u_start < 2 && on(EN_WB)) ? clamp(u_camToRGB4 * min(c4, u_camWhite4), 0.0, 1.0) : c4.rgb;
    }
    else if (u_resample) c = filterS3(p, vec2(0.0));
    else c = l3Apply(u_warp ? filterS3(p, s3coord(t)) : stage3(t), s3coord(t), u_warp ? 2 : 0);
    if (u_tap == 1) { o_color = tapOut(c); return; }
    if (u_start < 2 && on(EN_WB) && !u_four) c = clamp(u_camToRGB * min(c, u_camWhite), 0.0, 1.0);
    if (u_tap == 2) { o_color = tapOut(c); return; }
    if (u_start < 3 && on(EN_HSM)) c = mix(c, applyHSM(c, u_hsmDims, u_hsmEnc), u_hsmAmount);
    if (u_tap == 3) { o_color = tapOut(c); return; }
    if (u_start < 4 && on(EN_PGTM)) c = applyPGTM(c, p);
    if (u_tap == 4) { o_color = tapOut(c); return; }
    if (u_start < 5 && on(EN_EXPO)) {
        vec3 x = clamp(c, 0.0, 1.0);
        vec3 y = (x - u_expo.x) * u_expo.z;
        if (u_expo.w > 0.0) {
            vec3 t = max(x - (u_expo.x - u_expo.w), 0.0);
            vec3 toe = u_expoQ * t * t;
            y = mix(y, toe, vec3(lessThan(x, vec3(u_expo.x + u_expo.w))));
        }
        c = clamp(y, 0.0, 1.0);
    }
    if (u_tap == 5) { o_color = tapOut(c); return; }
    if (u_start < 6 && on(EN_LOOK)) c = mix(c, applyLook(c, u_lookDims, u_lookEnc), u_lookAmount);
    if (u_tap == 6) { o_color = tapOut(c); return; }
    if (u_start < 7 && on(EN_TONE)) c = applyTone(c);
    if (u_start < 7 && u_saturation != 1.0) { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = clamp(l + (c - l) * u_saturation, 0.0, 1.0); }
    if (u_tap == 7) { o_color = tapOut(c); return; }
    if (u_start < 8 && on(EN_RGBT) && u_rtCount > 0) c = applyRGBT(c, s3);
    if (u_tap == 10) { o_color = tapOut(c); return; }
    if (u_start < 9 && on(EN_CST)) c = u_outMode == 1 ? xyzToLabEnc(u_outMat * c) : clamp(u_outMat * c, 0.0, 1.0);
    if (u_tap == 8) { o_color = tapOut(c); return; }
    if (u_start < 10 && on(EN_GAMMA)) c = vec3(xferEnc(c.r), xferEnc(c.g), xferEnc(c.b));
    o_color = vec4(clamp(c, 0.0, 1.0), 1.0);
}
#else
void main() {        // prepass: stage 3 with the ops before the warp, at stage resolution
    ivec2 t = ivec2(gl_FragCoord.xy);
    vec4 c4 = u_four ? stage3_4(t) : vec4(l3Apply(stage3(t), s3coord(t), 1), 1.0);
#if PREP_UINT
    o_u = uvec4(floor(clamp(c4, 0.0, 1.0) * 65535.0 + 0.5));
#else
    o_color = c4;
#endif
}
#endif`;

    // tap id -> position in the pipeline order (tone, RGBTables, output colour space, gamma); 11 = final
    const TAP_POS = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 10: 8, 8: 9, 9: 10, 0: 11 };
    const POS_TAP = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 10, 9: 8, 10: 9 };

    // strip order of the stage chain (each thumbnail starts from the previous one's cache); other taps render on their own
    const CHAIN = [1, 2, 3, 4, 5, 6, 7, 10, 8, 0];
    const isDirect = tap => tap === 11 || tap >= 20;
    // Thumbnail-only pseudo tap: the final image drawn oriented while the other thumbnails are unoriented (thumbOrient false).
    // Never sent to the shader as such; it renders tap 0 from scratch, oriented, at its own size.
    const TAP_FINAL_O = 12;
    // Stage views drawn by the main program with other uniforms (the shader has no code of its own for them): 13 demosaic and
    // 14 after OpcodeList3 are tap 1 over the whole stage-3 area, before the default crop and its DefaultScale resample;
    // 13 skips the OpcodeList3 ops and the warp. 15 is the white balance stage: tap 2 with the camera -> XYZ D50 matrix
    // (library stage 7); tap 2 itself is stage 8, after XYZ -> ProPhoto.
    const TAP_DEMOSAIC = 13, TAP_OL3 = 14, TAP_XYZ = 15;
    const UNCROPPED = { 13: true, 14: true };
    const SHADER_TAP = { 13: 1, 14: 1, 15: 2 };

    const EN = { white_balance: 1, huesat_map: 2, profile_gain_table_map: 4, exposure_curve: 8, profile_lut: 16,
                 tone_mapping: 32, color_space_transform: 64, gamma_correction: 128, rgb_tables: 256 };

    function compile(gl, type, src, deferCheck) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src + '\n');      // strict phone drivers (Mali, Adreno) reject a source ending inside a directive like a final #endif
        gl.compileShader(s);
        if (!deferCheck && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
        return s;
    }

    const L3_SLOTS = 8;      // pointwise OpcodeList3 ops per image (uniform array size; a multiple of 4, packed in ivec4s)

    const UNITS = { u_cache: 15, u_rawU: 0, u_rawF: 1, u_hsm: 2, u_look: 3, u_pgtm: 4, u_tone: 5, u_kernels: 6, u_s3U: 8, u_s3F: 9, u_gainAtlas: 10, u_pre: 16,
                    u_rtAtlas: 11, u_rtGamma: 12, u_rtW: 13, u_rtMasks: 14 };

    class Renderer {
        constructor(canvas) { this._init(canvas); }

        _init(canvas) {
            const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true, depth: false, stencil: false });
            if (!gl) throw new Error('WebGL2 is not available');
            this.gl = gl;
            this.canvas = canvas;
            this.floatTargets = !!gl.getExtension('EXT_color_buffer_float');
            this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
            // Windows browsers run WebGL on Direct3D 11 (ANGLE), where one texture may be only 128 MB on GPUs with little
            // dedicated memory (most laptops). A bigger one fails and takes the GPU process down, so hosts keep every
            // texture under this many bytes there.
            const dbg = gl.getExtension('WEBGL_debug_renderer_info');
            const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
            this.d3d = /Direct3D|D3D1/i.test(gpu) || (!gpu && /Windows/i.test(navigator.userAgent));
            this.maxTexBytes = this.d3d ? 120e6 : Infinity;
            // Start compiling the three programs. On Windows (Direct3D) that can take many seconds, and Chrome kills a GPU
            // process blocked that long (Edge then closes). With KHR_parallel_shader_compile the compile runs in the background
            // and nothing asks for the result until it is done; `ready` resolves when the renderer is usable.
            this.main = this.prepU = this.prepF = null;
            this.progs = [];
            const vs = compile(gl, gl.VERTEX_SHADER, VS, true);
            const start = (prep, uint) => {
                const prog = gl.createProgram();
                const fs = compile(gl, gl.FRAGMENT_SHADER, FS.replace('__PREP__', prep).replace('__PREP_UINT__', uint).replace('__PERTAP__', this.d3d ? 0 : 1).replace(/__L3N__/g, String(L3_SLOTS)).replace('/*__OPCODE_GLSL__*/', Opcodes.glslBlock()), true);
                gl.attachShader(prog, vs);
                gl.attachShader(prog, fs);
                gl.bindAttribLocation(prog, 0, 'a_pos');
                gl.linkProgram(prog);
                return { prog, fs };
            };
            const pending = [start(0, 0), start(1, 1), start(1, 0)];
            const par = gl.getExtension('KHR_parallel_shader_compile');
            this.ready = new Promise((resolve, reject) => {
                const poll = () => {
                    if (gl.isContextLost()) { reject(new Error('The WebGL context was lost while the shaders compiled')); return; }
                    if (par && !pending.every(q => gl.getProgramParameter(q.prog, par.COMPLETION_STATUS_KHR))) { setTimeout(poll, 50); return; }
                    try { this._finishInit(pending, vs); resolve(this); } catch (e) { reject(e); }
                };
                // never synchronously: with cached shaders the first poll already finds them done, and _finishInit needs the
                // fields set below (and the ones restore() puts back after _init returns)
                setTimeout(poll, 0);
            });
            this.ready.catch(() => {});                  // callers get the error through open()
            this.tex = {};
            this.warpActive = false;
            this.prepDirty = true;
            this.base = this.work = null;
            this.cacheGeom = '';
            this.dirtyPos = 1;
            this._viewGamma = true;
            this._thumbOrient = true;
            this._cfaColor = false;
            this.pre = null;
            this.usePrep = false;
            this.stage = null;
            this._thumbReset();
            // defaults that do not need the programs (hosts may change them before `ready`)
            // Bytes allowed for the full-resolution stage-3 prepass texture (warp / resample / 4-colour files).
            // Above it, stage 3 is computed per tap from the raw texture: slower, but no big intermediate.
            this.prepBudget = Math.min(160e6, this.maxTexBytes);
            this.syncTiming = false;       // gl.finish() after each draw (timing only)
            // Large draws are split into horizontal bands of about this many pixels (weighted by the per-pixel cost of the
            // pass), with a flush after each band. One full-resolution draw of a heavy pass can run for seconds, and Windows
            // resets the GPU (TDR, about 2 s) when one batch takes that long, losing the WebGL context.
            this.bandPixels = 1.5e6;
        }

        /** The programs are compiled: check them, read their uniform locations and set up buffers and textures. */
        _finishInit(pending, vs) {
            const gl = this.gl;
            const finish = q => {
                if (!gl.getShaderParameter(q.fs, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(q.fs));
                if (!gl.getProgramParameter(q.prog, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(q.prog));
                const locs = {};
                const n = gl.getProgramParameter(q.prog, gl.ACTIVE_UNIFORMS);
                for (let i = 0; i < n; i++) {
                    const info = gl.getActiveUniform(q.prog, i);
                    locs[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(q.prog, info.name);
                }
                return { prog: q.prog, locs };
            };
            if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(vs));
            this.main = finish(pending[0]);
            this.progs = [this.main];
            try { this.prepU = finish(pending[1]); this.progs.push(this.prepU); } catch (e) { this.prepU = null; }
            try { this.prepF = finish(pending[2]); this.progs.push(this.prepF); } catch (e) { this.prepF = null; }
            const vbo = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            for (const k in UNITS) this.uni(k, 'uniform1i', UNITS[k]);
            this.uni('u_cfaColor', 'uniform1i', this._cfaColor ? 1 : 0);
            this._placeholder();
        }

         /**
          * After webglcontextrestored: rebuild the programs, buffers and placeholder textures on this same object (hosts
          * may hold a reference to it). The image is gone with the old context and must be uploaded again. Resolves when
          * the programs are compiled.
          */
        restore() {
            const keep = { prepBudget: this.prepBudget, bandPixels: this.bandPixels, syncTiming: this.syncTiming, _viewGamma: this._viewGamma, _thumbOrient: this._thumbOrient, _cfaColor: this._cfaColor,
                           displayTap: this.displayTap, orientView: this.orientView, cacheEnabled: this.cacheEnabled };
            // the old context's objects are invalid: forget them, don't delete
            this.th = { items: {}, disp: null, dispO: null, dispU: null, pending: [], free: [], tw: this.th ? this.th.tw : 220, th: this.th ? this.th.th : 150 };
            this._init(this.canvas);
            Object.assign(this, keep);
            return this.ready;
        }

        get viewGamma() { return this._viewGamma; }
        set viewGamma(v) { if (v !== this._viewGamma) { this._viewGamma = v; this._thumbMarkAll(true); } }
        /**
         * Whether stage thumbnails before the orientation stage are drawn oriented (true, the default) or as the stage is,
         * unrotated (false). The final image is always oriented: with false, thumbStep also renders TAP_FINAL_O for it.
         */
        get thumbOrient() { return this._thumbOrient; }
        /** Mosaic views (stages before demosaic): false (default) shows each sample's value as grey, true tints it with its CFA colour. */
        get cfaColor() { return this._cfaColor; }
        set cfaColor(v) { v = !!v; if (v !== this._cfaColor) { this._cfaColor = v; this.uni('u_cfaColor', 'uniform1i', v ? 1 : 0); this._thumbMarkAll(true); } }
        set thumbOrient(v) { v = v !== false; if (v !== this._thumbOrient) { this._thumbOrient = v; this._thumbMarkAll(true); } }

        /** A parameter of pipeline position `pos` changed: cached stages from there on are stale. */
        invalidate(pos) {
            this.dirtyPos = Math.min(this.dirtyPos, pos);
            for (const tap of CHAIN) if (TAP_POS[tap] >= pos && this.th.items[tap]) this.th.items[tap].stale = true;
            if (this.th.items[TAP_FINAL_O]) this.th.items[TAP_FINAL_O].stale = true;
            if (pos <= 2 && this.th.items[TAP_XYZ]) this.th.items[TAP_XYZ].stale = true;     // white balance, read from stage 1
        }

        _cacheTarget(old, w, h) {
            const gl = this.gl;
            if (old) { gl.deleteTexture(old.tex); gl.deleteFramebuffer(old.fb); }
            const tex = this._texture(15, gl.TEXTURE_2D);
            // display-only cache: half floats (8 B/px) are plenty for viewing and halve the memory
            gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
            const fb = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            return { tex, fb, pos: 0 };
        }

        /** Set a uniform on every program (each has its own locations). */
        uni(name, fn, ...args) {
            const gl = this.gl;
            if (!this.main) return;                                 // still compiling: _finishInit sets the state it needs
            for (const p of this.progs) {
                const loc = p.locs[name];
                if (loc == null) continue;
                gl.useProgram(p.prog);
                gl[fn](loc, ...args);
            }
            gl.useProgram(this.main.prog);
        }

        _texture(unit, target) {
            const gl = this.gl, t = gl.createTexture();
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(target, t);
            for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(target, p, gl.NEAREST);
            gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            return t;
        }
        _set(name, unit, target, upload) {
            const gl = this.gl;
            if (this.tex[name]) gl.deleteTexture(this.tex[name]);
            this.tex[name] = this._texture(unit, target);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
            upload(gl);
        }
        /**
         * Upload a w x h image into a new immutable texture, in bands of rows. This avoids one huge texImage2D, which ANGLE on
         * Windows stages (and converts 3-channel formats for) in a single allocation of the whole image.
         */
        _set2D(name, unit, internal, format, type, w, h, data, channels) {
            this._set(name, unit, this.gl.TEXTURE_2D, g => {
                g.texStorage2D(g.TEXTURE_2D, 1, internal, w, h);
                const rows = Math.max(1, Math.floor(4194304 / w));
                for (let y = 0; y < h; y += rows) {
                    const n = Math.min(rows, h - y);
                    g.texSubImage2D(g.TEXTURE_2D, 0, 0, y, w, n, format, type, data.subarray(y * w * channels, (y + n) * w * channels));
                }
            });
        }

        /** Relative per-pixel cost of a pass that computes stage 3 (start 0): sets the band height of large draws. */
        _passCost(tap = 0, start = 0) {
            if (!this.stage) return 1;
            const rt = start < 8 ? this.rtCost || 0 : 0;                   // RGBTables masks are resampled per pixel
            if (tap === 11) return 1 + (this.rtCost || 0);
            if (start > 0) return 1 + rt;                                  // from a cached stage: one texture fetch
            if (tap >= 20) return 2;                                       // pre-demosaic views: up to 16 samples
            if (tap === TAP_DEMOSAIC) return this.mode === 1 ? 2 : 1;      // the demosaic alone, no filter
            let taps = 0;
            if (this.warpActive) taps = 16 * (this.warpPlanes || 1);       // bicubic per plane
            else if (this.resampleActive) taps = this.rsTaps || 16;
            if (!taps) return (this.mode === 1 ? 2 : 1) + rt;
            return (this.usePrep ? 1 + taps / 8 : taps * (this.mode === 1 ? 2 : 1)) + rt;   // per tap: the demosaic (and OpcodeList3) again
        }

        /** Draw the full-screen triangle over rows [0, h) of the bound w-wide target, in bands (see bandPixels). */
        _drawBands(w, h, cost = 1) {
            const gl = this.gl;
            const rows = Math.max(1, Math.floor(this.bandPixels / (w * cost)));
            if (rows >= h) { gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
            gl.enable(gl.SCISSOR_TEST);
            for (let y = 0; y < h; y += rows) {
                gl.scissor(0, y, w, Math.min(rows, h - y));
                gl.drawArrays(gl.TRIANGLES, 0, 3);
                gl.flush();
            }
            gl.disable(gl.SCISSOR_TEST);
        }

        _placeholder() {
            const gl = this.gl;
            const u16 = (name, unit) => this._set(name, unit, gl.TEXTURE_2D, g => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16UI, 1, 1, 0, g.RGBA_INTEGER, g.UNSIGNED_SHORT, new Uint16Array(4)));
            const f32 = (name, unit) => this._set(name, unit, gl.TEXTURE_2D, g => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, 1, 1, 0, g.RGBA, g.FLOAT, new Float32Array(4)));
            u16('rawU', 0); u16('pre', 16); f32('rawF', 1); u16('s3U', 8); f32('s3F', 9); f32('kernels', 6); f32('gainAtlas', 10);
            f32('rtAtlas', 11); f32('rtGamma', 12); f32('rtW', 13);
            this._set('rtMasks', 14, gl.TEXTURE_2D, g => g.texImage2D(g.TEXTURE_2D, 0, g.R8, 1, 1, 0, g.RED, g.UNSIGNED_BYTE, new Uint8Array(1)));
            this.uni('u_rtCount', 'uniform1i', 0);
            this.setLut('hsm', null); this.setLut('look', null);
            this._set('pgtm', 4, gl.TEXTURE_3D, g => g.texImage3D(g.TEXTURE_3D, 0, g.R32F, 1, 1, 1, 0, g.RED, g.FLOAT, new Float32Array([1])));
            this.setToneTable(Color.toneTable('identity', 0));
            this.uni('u_warp', 'uniform1i', 0);
            this.uni('u_resample', 'uniform1i', 0);
            this.uni('u_four', 'uniform1i', 0);
            this.uni('u_usePrep', 'uniform1i', 0);
            this.uni('u_planes', 'uniform1i', 3);
            this.uni('u_l3Count', 'uniform1i', 0);
            this.l3Count = 0;
        }

        /** Upload stage 2 (from DNG.readStage2, then Pipeline's AHD demosaic for 2x2 Bayer, which makes it an RGB image). */
        setStage2(st, meta, resample = null) {
            const gl = this.gl;
            this.stage = { width: st.width, height: st.height, kind: st.kind, float: st.float, scale: st.scale, origin: st.origin };
            this._thumbReset();
            this.pre = null;
            if (st.width > this.maxTex || st.height > this.maxTex) throw new Error(`Image ${st.width}x${st.height} exceeds GPU texture limit ${this.maxTex}: use a larger downsample factor`);
            const rgb = st.kind === 'rgb';
            const ch = st.channels || (rgb ? 3 : 1);
            this._placeholder();
            if (st.float) {
                const [fi, ff] = ch === 4 ? [gl.RGBA32F, gl.RGBA] : rgb ? [gl.RGB32F, gl.RGB] : [gl.R32F, gl.RED];
                this._set2D('rawF', 1, fi, ff, gl.FLOAT, st.width, st.height, st.data, ch);
            } else {
                const [ui, uf] = ch === 4 ? [gl.RGBA16UI, gl.RGBA_INTEGER] : rgb ? [gl.RGB16UI, gl.RGB_INTEGER] : [gl.R16UI, gl.RED_INTEGER];
                this._set2D('rawU', 0, ui, uf, gl.UNSIGNED_SHORT, st.width, st.height, st.data, ch);
            }
            this.uni('u_float', 'uniform1i', st.float ? 1 : 0);
            this.uni('u_rawSize', 'uniform2i', st.width, st.height);
            let mode = 2;
            const layout = st.kind === 'cfa' ? (meta.cfaLayout || 1) : 1;
            const [gsv, gsh] = Demosaic.fullScale(layout);
            this.s3Size = [st.width * gsh, st.height * gsv];
            this.uni('u_s3Size', 'uniform2i', ...this.s3Size);
            this.uni('u_layout', 'uniform1i', layout);
            const planes = DNG.cfaPlanes(meta);
            this.uni('u_planes', 'uniform1i', planes);
            this.fourActive = planes === 4 && !!(st.float ? (this.prepF && this.floatTargets) : this.prepU);
            this.uni('u_four', 'uniform1i', this.fourActive ? 1 : 0);
            if (st.kind === 'cfa') {
                const [pr, pc] = meta.cfaRepeat;
                const color = DNG.cfaColorFn(meta);
                if (pr === 2 && pc === 2 && layout === 1 && planes === 3) {
                    mode = 0;
                    this.uni('u_pat', 'uniform4i', color(0, 0), color(0, 1), color(1, 0), color(1, 1));
                } else {
                    mode = 1;
                    this.setKernels(Demosaic.genericKernels(meta), pr * gsv, pc * gsh);
                }
            }
            this.uni('u_mode', 'uniform1i', mode);
            this.mode = mode;
            const crop = st.crop;
            if (st.scale === 1) { this.cropOrigin = [crop.x, crop.y]; this.cropSize = [crop.w, crop.h]; }
            else { this.cropOrigin = [0, 0]; this.cropSize = [st.width, st.height]; }
            this.resampleActive = !!resample && !!(st.float ? (this.prepF && this.floatTargets) : this.prepU);
            this.uni('u_resample', 'uniform1i', this.resampleActive ? 1 : 0);
            if (this.resampleActive) {
                const k = st.scale;
                this.cropSize = [Math.max(1, Math.round(resample.outW / k)), Math.max(1, Math.round(resample.outH / k))];
                this.uni('u_rsCrop', 'uniform4f', resample.x, resample.y, resample.w, resample.h);
                this.uni('u_rsOut', 'uniform2f', ...this.cropSize);
                // filter taps of filterS3 (for band sizes)
                const rad = (out, cw) => Math.min(Math.ceil(2 / Math.min(out * k / cw, 1)), 8);
                this.rsTaps = 4 * rad(this.cropSize[0], resample.w) * rad(this.cropSize[1], resample.h);
            }
            this.uni('u_cropOrigin', 'uniform2i', ...this.cropOrigin);
            this.uni('u_cropSize', 'uniform2i', ...this.cropSize);
            // stage-3 coordinates of stage texel t: origin + t * step + (step - 1) / 2
            this.uni('u_s3Origin', 'uniform2f', st.origin.x, st.origin.y);
            this.uni('u_s3Step', 'uniform1f', st.scale);
            // PGTM positions: stage-3 coords of output pixel p = offset + (p + 0.5) * step
            const A = meta.active;
            this.stage3Size = [A.r - A.l, A.b - A.t];
            this.uni('u_stage3Size', 'uniform2f', A.r - A.l, A.b - A.t);
            this.uni('u_stage3Offset', 'uniform2f', crop.x, crop.y);
            this.uni('u_stage3Step', 'uniform1f', st.scale);
            this.orient = meta.orientation || 1;
            this.uni('u_orient', 'uniform1i', this.orient);
            this.prepDirty = true;
            this.warpActive = false;
            this.dirtyPos = 1;
            if (st.pre) this._setPre(st, meta);
        }

        /**
         * Keep the raw and linearized CFA (CPU copies from DNG.readStage2) for the pre-demosaic views; they are uploaded
         * to R16UI textures the first time a view asks. Returns { raw, linearized, opcode1, opcode2 } availability.
         */
        _setPre(st, meta) {
            const pre = st.pre, A = meta.active, aw = A.r - A.l, ah = A.b - A.t;
            // OpcodeList1 runs on the raw values before linearization: its bad pixel repairs go into both the stage-1 view (raw)
            // and the stage-2 view (linearized). A binned mosaic (phones) has no repairs.
            // pre.raw1 is the raw after OpcodeList1's point ops (MapTable, GainMap...), kept only when the list has them
            let r1 = pre.raw1 || null, l1 = null;
            if (pre.bad && pre.bad.length) {
                r1 = (pre.raw1 || pre.raw).slice(); l1 = pre.lin.slice();
                Opcodes.repairBadPixels(r1, aw, ah, pre.bad, DNG.cfaColorFn(meta));
                Opcodes.repairBadPixels(l1, aw, ah, pre.bad, DNG.cfaColorFn(meta));
            }
            // stage 3 (after OpcodeList2): the stage-2 CFA itself, or for a binned image its colour planes read back as a mosaic
            // (AHD: st.data is the demosaiced RGB, the CFA is st.mosaic)
            let l2 = st.mosaic || (st.kind === 'cfa' && st.data instanceof Uint16Array && st.data.length === pre.raw.length ? st.data : null);
            if (!l2 && pre.binned && st.data instanceof Uint16Array) {
                const W = st.width, H = st.height, nc = st.channels || 3, color = DNG.cfaColorFn(meta);
                l2 = new Uint16Array(W * H);
                for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; l2[i] = st.data[i * nc + Math.min(nc - 1, color(y, x))]; }
            }
            this.pre = { cpu: { 20: pre.raw, 21: l1 || pre.lin, 22: r1 || pre.raw, 23: l2 || l1 || pre.lin }, up: {}, badCount: pre.bad ? pre.bad.length : 0, binned: pre.binned || 1 };
            const wl = meta.whiteLevel && meta.whiteLevel.length ? Math.max(...meta.whiteLevel) : (meta.bps >= 16 ? 65535 : 2 ** meta.bps - 1);
            this.uni('u_rawScale', 'uniform1f', 1 / wl);
            const color = DNG.cfaColorFn(meta), [pr, pc] = meta.cfaRepeat, P = new Int32Array(36);      // ivec4[9]
            for (let y = 0; y < Math.min(6, pr); y++) for (let x = 0; x < Math.min(6, pc); x++) P[y * pc + x] = color(y, x);
            this.uni('u_cfaP', 'uniform4iv', P);
            this.uni('u_cfaDim', 'uniform2i', pr, pc);
            if (pre.binned) this.uni('u_preCrop', 'uniform4i', 0, 0, st.width, st.height);     // the binned mosaic is the crop
            else this.uni('u_preCrop', 'uniform4i', st.crop.x, st.crop.y, st.crop.w, st.crop.h);
        }

        /** Is this pre-demosaic view (tap 20-24) ready to draw from the data kept at load? */
        hasPre(tap) { return !!this.pre; }

        /** Upload the pre-demosaic data on first use, packed into one RGBA16UI texture (raw, linearized after OpcodeList1, raw after OpcodeList1). */
        _preEnsure(tap) {
            const pre = this.pre;
            if (!pre || pre.uploaded) return false;
            const gl = this.gl, st = this.stage, W = st.width, H = st.height;
            const [raw, lin, l1, l2] = [pre.cpu[20], pre.cpu[21], pre.cpu[22], pre.cpu[23]];
            // interleaved a band of rows at a time: a whole-image staging copy would be 8 bytes per pixel
            const rows = Math.max(1, Math.floor(1048576 / W)), px = new Uint16Array(rows * W * 4);
            this._set('pre', 16, gl.TEXTURE_2D, g => {
                g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA16UI, W, H);
                for (let y = 0; y < H; y += rows) {
                    const nr = Math.min(rows, H - y), i0 = y * W, n = nr * W;
                    for (let i = 0, j = 0; i < n; i++, j += 4) { px[j] = raw[i0 + i]; px[j + 1] = lin[i0 + i]; px[j + 2] = l1[i0 + i]; px[j + 3] = l2[i0 + i]; }
                    g.texSubImage2D(g.TEXTURE_2D, 0, 0, y, W, nr, g.RGBA_INTEGER, g.UNSIGNED_SHORT, px.subarray(0, n * 4));
                }
            });
            pre.uploaded = true; pre.cpu = {};
            return true;
        }


        /** OpcodeList3 from Opcodes.stage3Params (call after setStage2). */
        setOpcodes3(p3) {
            const gl = this.gl;
            const N = L3_SLOTS, n = Math.min(N, p3.points.length);
            this.uni('u_l3Count', 'uniform1i', n);
            this.l3Count = n;
            const types = new Int32Array(N), after = new Int32Array(N), V = [0, 1, 2, 3].map(() => new Float32Array(4 * N));
            p3.points.slice(0, N).forEach((e, k) => {
                types[k] = e.id; after[k] = (e.afterWarp && p3.warp) ? 1 : 0;
                e.pack.forEach((v, j) => V[j].set(v, 4 * k));
            });
            this.uni('u_l3Type', 'uniform4iv', types);         // ivec4[N / 4]
            this.uni('u_l3After', 'uniform4iv', after);
            this.uni('u_l3A', 'uniform4fv', V[0]); this.uni('u_l3B', 'uniform4fv', V[1]); this.uni('u_l3C', 'uniform4fv', V[2]); this.uni('u_l3D', 'uniform4fv', V[3]);
            this.uni('u_atlasW', 'uniform1i', 2048);
            if (p3.atlas) {
                const g = p3.atlas;
                this._set('gainAtlas', 10, gl.TEXTURE_2D, gg => gg.texImage2D(gg.TEXTURE_2D, 0, gg.R32F, g.width, g.rows, 0, gg.RED, gg.FLOAT, g.data));
            }
            const w = p3.warp;
            this.warpActive = !!w && !!(this.stage.float ? (this.prepF && this.floatTargets) : this.prepU);
            this.uni('u_warp', 'uniform1i', this.warpActive ? 1 : 0);
            if (w) {
                const kr = new Float32Array(48), ktv = new Float32Array(12);       // vec4[12], vec4[3] (kt, valid)
                w.planes.slice(0, 3).forEach((pl, i) => { kr.set(pl.kr, 15 * i); ktv.set(pl.kt, 4 * i); ktv.set(pl.valid, 4 * i + 2); });
                this.uni('u_wCenter', 'uniform2f', w.ch, w.cv);
                this.uni('u_wNorm', 'uniform1f', w.normRadius);
                this.uni('u_wPlanes', 'uniform1i', Math.min(3, w.planes.length));
                this.warpPlanes = Math.min(3, w.planes.length);
                this.uni('u_wFlags', 'uniform1i', (w.fisheye ? 1 : 0) | (w.reciprocal ? 2 : 0) | (w.radNop ? 4 : 0) | (w.tanNop ? 8 : 0));
                this.uni('u_wKr', 'uniform4fv', kr);
                this.uni('u_wKtValid', 'uniform4fv', ktv);
            }
            this.prepDirty = true;
        }

        /** Stage 3 before the warp into an integer (or float) texture, once per image. */
        _prep() {
            if (!this._wantPrep() || !this.prepDirty) return;
            const gl = this.gl, st = this.stage;
            const P = st.float ? this.prepF : this.prepU;
            const name = st.float ? 's3F' : 's3U', unit = st.float ? 9 : 8;
            if (this.tex[name]) gl.deleteTexture(this.tex[name]);
            const tex = this.tex[name] = this._texture(unit, gl.TEXTURE_2D);
            gl.texStorage2D(gl.TEXTURE_2D, 1, st.float ? gl.RGBA32F : gl.RGBA16UI, this.s3Size[0], this.s3Size[1]);
            const fb = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
            gl.useProgram(P.prog);
            gl.viewport(0, 0, this.s3Size[0], this.s3Size[1]);
            this._drawBands(this.s3Size[0], this.s3Size[1], this.mode === 1 ? 2 : 1);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.deleteFramebuffer(fb);
            gl.useProgram(this.main.prog);
            // the raw upload stays: the demosaic view (TAP_DEMOSAIC) demosaics it without the prepass's OpcodeList3 ops
            this.prepDirty = false;
        }

        /** RGBTables state from RGBTables.prepare (or null). */
        setRGBTables(rt) {
            const gl = this.gl;
            this.rtCost = 0;
            if (!rt) { this.uni('u_rtCount', 'uniform1i', 0); return; }
            const n = Math.min(5, rt.entries.length);
            const info = new Int32Array(20), flags = new Int32Array(8), enc = new Float32Array(45), dec = new Float32Array(45);
            const m3 = m => [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]];
            rt.entries.slice(0, 5).forEach((e, k) => {
                info.set([e.D, e.row, e.gamma, e.mask], 4 * k);
                flags[k] = (e.mats ? 1 : 0) | (e.gamut ? 2 : 0);
                if (e.mats) { enc.set(m3(e.mats.enc), 9 * k); dec.set(m3(e.mats.dec), 9 * k); }
            });
            this.uni('u_rtCount', 'uniform1i', n);
            this.uni('u_rtSeq', 'uniform1i', rt.sequential ? 1 : 0);
            this.uni('u_rtInfo', 'uniform4iv', info);
            this.uni('u_rtFlags', 'uniform4iv', flags);         // ivec4[2]
            this.uni('u_rtEnc', 'uniformMatrix3fv', false, enc);
            this.uni('u_rtDec', 'uniformMatrix3fv', false, dec);
            this.uni('u_rtStage3', 'uniform2f', rt.stage3[0], rt.stage3[1]);
            const A = rt.atlas, G = rt.gamma;
            this._set('rtAtlas', 11, gl.TEXTURE_2D, g => g.texImage2D(g.TEXTURE_2D, 0, g.RGB32F, A.width, A.height, 0, g.RGB, g.FLOAT, A.data));
            this._set('rtGamma', 12, gl.TEXTURE_2D, g => g.texImage2D(g.TEXTURE_2D, 0, g.R32F, G.width, G.height, 0, g.RED, g.FLOAT, G.data));
            if (rt.masks.length) {
                const ms = rt.masks.slice(0, 4);
                const mw = Math.max(...ms.map(m => m.width)), mh = ms.reduce((t, m) => t + m.height, 0);
                const atlas = new Uint8Array(mw * mh);
                const ww = Math.max(...ms.flatMap(m => [m.wv.width, m.wh.width]));
                const wt = new Float32Array(ww * 128 * 2 * ms.length);
                const mi = new Int32Array(16), mr = new Int32Array(16);
                let row = 0;
                ms.forEach((m, k) => {
                    for (let y = 0; y < m.height; y++) atlas.set(m.data.subarray(y * m.width, (y + 1) * m.width), (row + y) * mw);
                    mi.set([m.width, m.height, row, 0], 4 * k);
                    mr.set([m.wv.radius, m.wh.radius, 0, 0], 4 * k);
                    for (const [axis, w] of [[0, m.wv], [1, m.wh]])
                        for (let sub = 0; sub < 128; sub++) for (let j = 0; j < w.width; j++)
                            wt[((2 * k + axis) * 128 + sub) * ww + j] = w.data[sub * w.width + j];
                    row += m.height;
                });
                this._set('rtMasks', 14, gl.TEXTURE_2D, g => g.texImage2D(g.TEXTURE_2D, 0, g.R8, mw, mh, 0, g.RED, g.UNSIGNED_BYTE, atlas));
                this._set('rtW', 13, gl.TEXTURE_2D, g => g.texImage2D(g.TEXTURE_2D, 0, g.R32F, ww, 128 * 2 * ms.length, 0, g.RED, g.FLOAT, wt));
                this.uni('u_rtMaskInfo', 'uniform4iv', mi);
                this.rtCost = ms.reduce((t, m) => t + m.wv.radius * m.wh.radius, 0);      // (2 rv x 2 rh) taps per mask, / 4
                this.uni('u_rtMaskRad', 'uniform4iv', mr);
            }
        }

        _wantPrep() {
            if (!(this.warpActive || this.resampleActive || this.fourActive)) { this.usePrep = false; return false; }
            const bytes = this.s3Size[0] * this.s3Size[1] * (this.stage.float ? 16 : 8);
            // Direct3D has no per-tap path (PER_TAP 0): always the prepass, which the texture byte cap keeps small enough
            const use = (this.d3d || bytes <= this.prepBudget) && Math.max(...this.s3Size) <= this.maxTex;
            this.uni('u_usePrep', 'uniform1i', use ? 1 : 0);
            this.usePrep = use;
            return use;
        }

        setKernels(k, pr, pc) {
            const gl = this.gl;
            this._set('kernels', 6, gl.TEXTURE_2D, g => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, Demosaic.MAX_TAPS, k.length / (4 * Demosaic.MAX_TAPS), 0, g.RGBA, g.FLOAT, k));
            this.uni('u_cfaRepeat', 'uniform2i', pr, pc);
        }

        /** lut: {hues, sats, vals, data (v,h,s,3)} or null (identity). */
        setLut(which, lut, encoding = 0) {
            const gl = this.gl;
            const unit = which === 'hsm' ? 2 : 3;
            const L = lut || { hues: 1, sats: 2, vals: 1, data: new Float32Array([0, 1, 1, 0, 1, 1]) };
            this._set(which, unit, gl.TEXTURE_3D, g => g.texImage3D(g.TEXTURE_3D, 0, g.RGB32F, L.sats, L.hues, L.vals, 0, g.RGB, g.FLOAT, L.data));
            this.uni(`u_${which}Dims`, 'uniform3i', L.hues, L.sats, L.vals);
            this.uni(`u_${which}Enc`, 'uniform1i', encoding);
        }

        setPGTM(p) {
            const gl = this.gl;
            if (!p) return;
            this._set('pgtm', 4, gl.TEXTURE_3D, g => g.texImage3D(g.TEXTURE_3D, 0, g.R32F, p.pointsN, p.pointsH, p.pointsV, 0, g.RED, g.FLOAT, p.table));
            this.uni('u_pgtmDims', 'uniform3i', p.pointsN, p.pointsH, p.pointsV);
            this.uni('u_pgtmSpacing', 'uniform4f', p.spacingV, p.spacingH, p.originV, p.originH);
            const w = new Float32Array(8); w.set(Array.from(p.weights).slice(0, 5));
            this.uni('u_pgtmW', 'uniform4fv', w);               // vec4[2]
            this.uni('u_pgtmGamma', 'uniform1f', p.gamma);
        }

        setToneTable(t) {
            this._set('tone', 5, this.gl.TEXTURE_2D, g => g.texImage2D(g.TEXTURE_2D, 0, g.R32F, t.length, 1, 0, g.RED, g.FLOAT, t));
        }

        /** Per-render scalars (cheap; call on every slider move). Main program only. */
        setUniforms(p) {
            const gl = this.gl, u = this.main.locs;
            gl.useProgram(this.main.prog);
            const m3 = m => new Float32Array([m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]]);
            const m43 = M => new Float32Array([0, 1, 2, 3].flatMap(j => [M[0][j], M[1][j], M[2][j]]));
            const four = p.camToRGB[0].length === 4, mk = four ? m43 : m3;
            // camera -> ProPhoto, and camera -> XYZ D50 for the white balance view (_region picks one per tap)
            this.wb = { four, rgb: mk(p.camToRGB), xyz: mk(p.camToXYZ || p.camToRGB) };
            if (four) {
                gl.uniformMatrix4x3fv(u.u_camToRGB4, false, this.wb.rgb);
                gl.uniform4f(u.u_camWhite4, ...p.cameraWhite);
            } else {
                gl.uniform3f(u.u_camWhite, ...p.cameraWhite);
                gl.uniformMatrix3fv(u.u_camToRGB, false, this.wb.rgb);
            }
            gl.uniformMatrix3fv(u.u_outMat, false, m3(p.outMat));
            gl.uniform1i(u.u_outMode, p.outLab ? 1 : 0);
            gl.uniform1i(u.u_xfer, p.xfer || 0);
            gl.uniform1f(u.u_gamma, p.gamma || 2.2);
            gl.uniform3f(u.u_labWhite, ...(p.labWhite || [0.9642, 1, 0.8249]));
            gl.uniform4f(u.u_expo, p.expo.black, p.expo.white, p.expo.slope, p.expo.radius);
            gl.uniform1f(u.u_expoQ, p.expo.qscale);
            gl.uniform1f(u.u_pgtmExpGain, Math.pow(2, p.expo.baselineRender));
            gl.uniform1i(u.u_enable, p.enable);
            gl.uniform1f(u.u_hsmAmount, p.hsmAmount);
            gl.uniform1f(u.u_lookAmount, p.lookAmount);
            gl.uniform1f(u.u_saturation, p.saturation);
        }

        /** Output size of `tap` (default the displayed one): oriented, or (orientView === false) as the stage is before the orientation stage. */
        outputSize(tap = this.displayTap || 0) {
            const [w, h] = this._cropFor(tap);
            return this.orient >= 5 && this.orientView !== false ? [h, w] : [w, h];
        }
        /** Unoriented size of a tap's view: the whole stage-3 area for the views before the default crop, else the crop. */
        _cropFor(tap) { return UNCROPPED[tap] ? this.s3Size : this.cropSize; }

        _region(tap, oriented, x0, y0, sx, sy, flipH, start = 0, viewGamma = false) {
            const gl = this.gl, u = this.main.locs;
            gl.useProgram(this.main.prog);
            gl.uniform1i(u.u_start, start);
            gl.uniform1i(u.u_viewGamma, viewGamma ? 1 : 0);
            gl.uniform1i(u.u_tap, tap in SHADER_TAP ? SHADER_TAP[tap] : tap);
            gl.uniform1i(u.u_oriented, oriented ? 1 : 0);
            gl.uniform2i(u.u_regionOrigin, x0, y0);
            gl.uniform2f(u.u_regionScale, sx, sy);
            gl.uniform1i(u.u_flipH, flipH);
            // the TAP_DEMOSAIC, TAP_OL3 and TAP_XYZ views set these per draw, so every other tap gets the image's own values back
            const full = !!UNCROPPED[tap], bare = tap === TAP_DEMOSAIC;
            gl.uniform2i(u.u_cropOrigin, ...(full ? [0, 0] : this.cropOrigin));
            gl.uniform2i(u.u_cropSize, ...this._cropFor(tap));
            gl.uniform1i(u.u_resample, !full && this.resampleActive ? 1 : 0);
            gl.uniform1i(u.u_warp, !bare && this.warpActive ? 1 : 0);
            gl.uniform1i(u.u_l3Count, bare ? 0 : this.l3Count);
            const wb = this.wb;
            if (wb) gl[wb.four ? 'uniformMatrix4x3fv' : 'uniformMatrix3fv'](wb.four ? u.u_camToRGB4 : u.u_camToRGB, false, tap === TAP_XYZ ? wb.xyz : wb.rgb);
        }

        /**
         * Draw (displayTap of) the image into the canvas at (cw, ch), fitting the oriented output.
         * Stage outputs are cached at this resolution: after a parameter change only the stages from the first changed
         * one on are recomputed, from the cached output of the stage before it.
         * Returns the pipeline position the render started from.
         */
        draw(cw, ch, view) {
            const gl = this.gl;
            this._prep();
            if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
            const [ow, oh] = this.outputSize();
            const geom = `${cw}x${ch}`;
            if (this.cacheGeom !== geom) {
                this.base = this._cacheTarget(this.base, cw, ch);
                this.work = this._cacheTarget(this.work, cw, ch);
                this.cacheGeom = geom;
                this.cacheView = '';
            }
            // optional view: the canvas shows the oriented-output rectangle starting at (x0, y0), sx x sy output pixels per canvas pixel
            const vw = view || { x0: 0, y0: 0, sx: ow / cw, sy: oh / ch };
            const vkey = `${vw.x0},${vw.y0},${vw.sx.toFixed(5)},${vw.sy.toFixed(5)}`;
            const B = this.base, Wk = this.work;
            if (this.cacheView !== vkey + (this.orientView === false ? 'u' : '')) { B.pos = 0; Wk.pos = 0; this.cacheView = vkey + (this.orientView === false ? 'u' : ''); }
            if (this.dirtyPos <= 1) B.pos = 0;
            if (Wk.pos >= this.dirtyPos) Wk.pos = 0;
            const tapPos = this.displayTap === TAP_XYZ ? 1 : TAP_POS[this.displayTap || 0];      // white balance starts from stage 1
            const pass = (target, tap, start, src) => {
                gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
                gl.viewport(0, 0, cw, ch);
                gl.activeTexture(gl.TEXTURE15);
                gl.bindTexture(gl.TEXTURE_2D, src ? src.tex : null);
                this._region(tap, this.orientView !== false, vw.x0, vw.y0, vw.sx, vw.sy, ch, start, !target && this.viewGamma);
                this._drawBands(cw, ch, this._passCost(tap, start));
            };
            let src = null, start = 0, filled = [];
            if (isDirect(this.displayTap || 0)) { this._preEnsure(this.displayTap); pass(null, this.displayTap, 0, null); this.stats = { start: 0, filled }; this.dirtyPos = 99; return 0; }
            // the views before the default crop: one pass from the stage-2 data (different geometry than the cached stages)
            if (UNCROPPED[this.displayTap]) { pass(null, this.displayTap, 0, null); this.stats = { start: 0, filled }; return 0; }
            if (this.cacheEnabled !== false) {
                // base: stage 1 (demosaic + OpcodeList3 + resample), the expensive part; no parameter touches it
                if (!B.pos) { pass(B, 1, 0, null); B.pos = 1; filled.push(1); }
                src = B; start = 1;
                // work: the last stage before the first changed one (or the viewed stage)
                const want = Math.min(Math.max(1, this.dirtyPos - 1, Wk.pos), tapPos === 11 ? 10 : tapPos);
                if (want > 1) {
                    if (Wk.pos !== want) { pass(Wk, POS_TAP[want], 1, B); Wk.pos = want; filled.push(want); }
                    src = Wk; start = want;
                }
            }
            pass(null, this.displayTap || 0, start, src);          // canvas rows are bottom-up (flipH)
            this.stats = { start, filled };
            this.dirtyPos = 99;
            return start;
        }

        // ------------------------------------------------------------------
        // Thumbnails. Each chain stage keeps a small half-float cache texture (thumbnail size) that the next stage
        // starts from, so after a parameter change only the stale stages are re-run, a couple per call. Results
        // are read back through pixel-pack buffers with fences (no blocking readPixels) and handed to the caller.
        // ------------------------------------------------------------------

        _thumbReset() {
            const gl = this.gl, old = this.th;
            if (old && gl) {
                for (const k in old.items) { gl.deleteTexture(old.items[k].tex); gl.deleteFramebuffer(old.items[k].fb); }
                for (const d of [old.disp, old.dispO, old.dispU]) if (d) { gl.deleteTexture(d.tex); gl.deleteFramebuffer(d.fb); }
                for (const p of old.pending) { gl.deleteSync(p.sync); old.free.push(p.pbo); }
            }
            this.th = { items: {}, w: 0, h: 0, tw: old ? old.tw : 220, th: old ? old.th : 150, disp: null, dispO: null, dispU: null, pending: [], free: old ? old.free : [] };
        }
        /** Mark every thumbnail stale; `drop` also discards read-backs in flight (they show the old view setting). */
        _thumbMarkAll(drop) {
            const T = this.th;
            for (const k in T.items) T.items[k].stale = true;
            if (drop && this.gl && !this.gl.isContextLost()) { for (const p of T.pending) { this.gl.deleteSync(p.sync); T.free.push(p.pbo); } T.pending = []; }
        }
        /** Output size [w, h] of the oriented output, or of the output as it is before the orientation stage (of `tap`'s view). */
        _sizeFor(oriented, tap = 0) { const [w, h] = this._cropFor(tap); return this.orient >= 5 && oriented ? [h, w] : [w, h]; }

        /** Thumbnail cell size (fit box); changing it discards the thumbnail caches. */
        thumbSize(tw, th) {
            if (tw !== this.th.tw || th !== this.th.th) { this._thumbReset(); this.th.tw = tw; this.th.th = th; }
        }

        _thumbItem(tap, w, h) {
            const gl = this.gl, T = this.th;
            if (T.items[tap]) return T.items[tap];
            const mk = fmt => {
                const tex = this._texture(15, gl.TEXTURE_2D);
                gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
                const fb = gl.createFramebuffer();
                gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
                gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
                gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                return { tex, fb };
            };
            if (!T.disp) T.disp = mk(gl.RGBA8);
            return (T.items[tap] = Object.assign(isDirect(tap) ? {} : mk(gl.RGBA16F), { stale: true }));
        }

        /** Number of requested thumbnails that are stale or still being read back. */
        thumbBusy(taps) { if (!this.stage || this.gl.isContextLost()) return false; return this.th.pending.length > 0 || taps.some(t => !this.th.items[t] || this.th.items[t].stale); }

        /**
         * Advance the thumbnails of `taps` (in strip order): render up to `budget` stale stages and return the
         * finished ones as [{ tap, data: ImageData }]. Call once per animation frame.
         */
        thumbStep(taps, budget = 2) {
            if (!this.stage || this.gl.isContextLost()) return [];         // no image (or lost context): nothing to render or read back
            const gl = this.gl, T = this.th, oriented = this._thumbOrient !== false, [ow, oh] = this._sizeFor(oriented);
            const sc = Math.min(T.tw / ow, T.th / oh), w = Math.max(1, Math.round(ow * sc)), h = Math.max(1, Math.round(oh * sc));
            if (T.w !== w || T.h !== h) { const tw = T.tw, th = T.th; this._thumbReset(); this.th.tw = tw; this.th.th = th; this.th.w = w; this.th.h = h; return this.thumbStep(taps, budget); }
            const ready = [];
            // finished read-backs
            for (let i = T.pending.length - 1; i >= 0; i--) {
                const p = T.pending[i], r = gl.clientWaitSync(p.sync, 0, 0);
                if (r === gl.TIMEOUT_EXPIRED || r === gl.WAIT_FAILED) continue;
                gl.deleteSync(p.sync);
                const px = new Uint8ClampedArray(p.w * p.h * 4);         // the oriented final image can have its own size
                gl.bindBuffer(gl.PIXEL_PACK_BUFFER, p.pbo);
                gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px);
                gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
                T.free.push(p.pbo);
                T.pending.splice(i, 1);
                ready.unshift({ tap: p.tap, data: new ImageData(px, p.w, p.h) });
            }
            if (!taps.length) return ready;
            this._prep();
            const scale = [ow / w, oh / h];
            const readback = (tap, item, d = T.disp, rw = w, rh = h) => {
                if (T.pending.length >= 6) return false;
                const pbo = T.free.pop() || gl.createBuffer();
                gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
                gl.bufferData(gl.PIXEL_PACK_BUFFER, rw * rh * 4, gl.STREAM_READ);
                gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb);
                gl.readPixels(0, 0, rw, rh, gl.RGBA, gl.UNSIGNED_BYTE, 0);
                gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
                const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
                gl.flush();
                T.pending.push({ tap, pbo, sync, w: rw, h: rh });
                return true;
            };
            const drawTo = (fb, tap, start, srcTex, gamma, ori = oriented, dw = w, dh = h, dsc = scale) => {
                gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
                gl.viewport(0, 0, dw, dh);
                gl.activeTexture(gl.TEXTURE15);
                gl.bindTexture(gl.TEXTURE_2D, srcTex);
                this._region(tap, ori, 0, 0, dsc[0], dsc[1], 0, start, gamma);
                this._drawBands(dw, dh, this._passCost(tap, start));
            };
            // display target of a thumbnail with its own size (T.dispO the oriented final image, T.dispU the uncropped views)
            const sized = (key, fw, fh) => {
                const fs = Math.min(T.tw / fw, T.th / fh), dw = Math.max(1, Math.round(fw * fs)), dh = Math.max(1, Math.round(fh * fs));
                if (!T[key] || T[key].w !== dw || T[key].h !== dh) {
                    if (T[key]) { gl.deleteTexture(T[key].tex); gl.deleteFramebuffer(T[key].fb); }
                    const tex = this._texture(15, gl.TEXTURE_2D);
                    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, dw, dh);
                    const fb = gl.createFramebuffer();
                    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
                    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
                    T[key] = { tex, fb, w: dw, h: dh };
                }
                return T[key];
            };
            const render = tap => {                     // false: out of budget
                if (tap === TAP_FINAL_O) {
                    // oriented final image next to unoriented stage thumbnails: tap 0 in one pass from the raw data, at the oriented size
                    const item = T.items[tap] || (T.items[tap] = { stale: true });
                    if (!item.stale) return true;
                    if (budget <= 0 || T.pending.length >= 6) return false;
                    const [fw, fh] = this._sizeFor(true), d = sized('dispO', fw, fh);
                    drawTo(d.fb, 0, 0, null, false, true, d.w, d.h, [fw / d.w, fh / d.h]);
                    if (!readback(tap, item, d, d.w, d.h)) return false;
                    item.stale = false; budget--;
                    return true;
                }
                if (UNCROPPED[tap] || tap === TAP_XYZ) {
                    const item = T.items[tap] || (T.items[tap] = { stale: true });
                    if (!item.stale) return true;
                    if (budget <= 0 || T.pending.length >= 6) return false;
                    if (tap === TAP_XYZ) {
                        // white balance: one pass from the cached stage-1 thumbnail
                        if (!render(1)) return false;
                        if (budget <= 0) return false;
                        drawTo(T.disp.fb, tap, 1, T.items[1].tex, this.viewGamma);
                        if (!readback(tap, item)) return false;
                    } else {
                        // demosaic and OpcodeList3 before the default crop: from the stage-2 data, at their own size
                        const [fw, fh] = this._sizeFor(oriented, tap), d = sized('dispU', fw, fh);
                        drawTo(d.fb, tap, 0, null, this.viewGamma, oriented, d.w, d.h, [fw / d.w, fh / d.h]);
                        if (!readback(tap, item, d, d.w, d.h)) return false;
                    }
                    item.stale = false; budget--;
                    return true;
                }
                const item = this._thumbItem(tap, w, h);
                if (!item.stale) return true;
                if (budget <= 0 || T.pending.length >= 6) return false;
                if (isDirect(tap)) {
                    if (this.pre && tap >= 20 && this._preEnsure(tap)) budget--;
                    if (!this.pre && tap >= 20) { item.stale = false; return true; }
                    drawTo(T.disp.fb, tap, 0, null, this.viewGamma);
                } else {
                    const idx = CHAIN.indexOf(tap);
                    let prev = null, start = 0;
                    if (idx > 0) {
                        if (!render(CHAIN[idx - 1])) return false;
                        prev = this.th.items[CHAIN[idx - 1]]; start = TAP_POS[CHAIN[idx - 1]];
                        if (budget <= 0) return false;
                    }
                    drawTo(item.fb, tap, start, prev ? prev.tex : null, false);
                    drawTo(T.disp.fb, tap, tap === 0 ? 11 : TAP_POS[tap], item.tex, this.viewGamma);
                }
                if (!readback(tap, item)) return false;
                item.stale = false;
                budget--;
                return true;
            };
            for (const tap of taps) if (!render(tap)) break;
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            return ready;
        }

        _offscreen(format, w, rows, tap, y0, oriented, x0 = 0, sx = 1, sy = 1) {
            const gl = this.gl;
            this._prep();
            const tex = gl.createTexture();
            gl.activeTexture(gl.TEXTURE7);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, rows);
            const fb = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
            gl.viewport(0, 0, w, rows);
            this._region(tap, oriented, x0, y0, sx, sy, 0);
            this._drawBands(w, rows, this._passCost(tap, 0));
            return { tex, fb };
        }
        _release({ tex, fb }) {
            const gl = this.gl;
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.deleteFramebuffer(fb);
            gl.deleteTexture(tex);
        }

        /** Final (displayTap) image rows [y0, y0 + rows) of the oriented output as RGBA8, top-down. */
        readFinal8(y0, rows) {
            const gl = this.gl, [ow] = this.outputSize();
            const t = this._offscreen(gl.RGBA8, ow, rows, this.displayTap || 0, y0, true);
            const px = new Uint8ClampedArray(ow * rows * 4);
            gl.readPixels(0, 0, ow, rows, gl.RGBA, gl.UNSIGNED_BYTE, px);
            this._release(t);
            return px;
        }

        /** One pixel (x, y of the oriented output) of `tap` as [r, g, b] floats (stage value; 8-bit/255 without float targets). */
        readPixel(tap, x, y, oriented = this.orientView !== false) {
            const gl = this.gl;
            const float = this.floatTargets;
            const t = this._offscreen(float ? gl.RGBA32F : gl.RGBA8, 1, 1, tap, y, oriented, x);
            let out;
            if (float) { const px = new Float32Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); out = [px[0], px[1], px[2]]; }
            else { const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out = [px[0] / 255, px[1] / 255, px[2] / 255]; }
            this._release(t);
            return out;
        }

        /**
         * `tap` of the whole oriented output sampled on a w x h grid (linear stage values, no display encoding):
         * Float32Array w * h * 3. Used for histograms of a stage's input (the tone curve editor).
         */
        readTapGrid(tap, w, h) {
            const gl = this.gl;
            if (!this.floatTargets) throw new Error('EXT_color_buffer_float not available');
            const [ow, oh] = this.outputSize(tap);
            const t = this._offscreen(gl.RGBA32F, w, h, tap, 0, true, 0, ow / w, oh / h);
            const px = new Float32Array(w * h * 4);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, px);
            this._release(t);
            const out = new Float32Array(w * h * 3);
            for (let i = 0, j = 0; i < out.length; i += 3, j += 4) { out[i] = px[j]; out[i + 1] = px[j + 1]; out[i + 2] = px[j + 2]; }
            return out;
        }

        /**
         * Render `tap` for rows [y0, y0 + rows) of the unoriented (or oriented) output
         * at full output resolution; returns Float32Array rows * width * 3 (top-down).
         */
        readTap(tap, y0, rows, oriented = false) {
            const gl = this.gl;
            if (!this.floatTargets) throw new Error('EXT_color_buffer_float not available');
            const [ow] = oriented ? this.outputSize(tap) : this._cropFor(tap);
            const t = this._offscreen(gl.RGBA32F, ow, rows, tap, y0, oriented);
            const px = new Float32Array(ow * rows * 4);
            gl.readPixels(0, 0, ow, rows, gl.RGBA, gl.FLOAT, px);
            this._release(t);
            const out = new Float32Array(ow * rows * 3);
            for (let i = 0, j = 0; i < out.length; i += 3, j += 4) { out[i] = px[j]; out[i + 1] = px[j + 1]; out[i + 2] = px[j + 2]; }
            return out;
        }
    }

    return { Renderer, STAGES, EN, TAP_POS, POS_TAP, TAP_FINAL_O, TAP_DEMOSAIC, TAP_OL3, TAP_XYZ };
})();
