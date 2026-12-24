// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Nebulosa / halo fractal, adapted from the shader supplied by the user.
// Based on the original cloud and inversion-fractal shader provided as a reference.
// Original source: https://www.shadertoy.com/view/fcBcR3
// Nebular Afterglow by Geckoo1337.
// Original and this adaptation: CC BY-NC-SA 4.0.
// https://creativecommons.org/licenses/by-nc-sa/4.0/
// PutsPuts changes: audio-reactive travel, curved camera, dust extinction, stellar parallax and light echoes.
// AUDIO MAP (normalized 0..1, using the shared analyzer):
// Bass: forward travel and light echoes in the gas.
// Mids: blend in the finest turbulence octave.
// Treble: 6..8 fractal folds, corona and starlight.
// Fractional loop limits crossfade the final iteration, avoiding integer pops.
// Edit the ranges in musicalParameters() and the exposure constants below.
const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform int iModel;
uniform int iPalette;
uniform vec3 iBands;     // Fast shared envelopes: bass, mids, treble.
uniform vec3 iControls;  // Slower envelopes for geometry.
uniform int iBungee;
uniform float iTime;    // Already scaled by the shared rhythm clock.
uniform vec3 iTravel; // Depth, unscaled clock, forward speed.
uniform int iQuality, iPass;
uniform float iPadding;
uniform vec2 iCloudSize;
uniform float iRimAttack;
uniform vec4 iCamera; // Optical axis xy, scaled cosine and sine of the bank.
uniform vec2 iEye;    // Transverse position in the volume.
uniform vec4 iOptics; // Star light, echo gain, core light, camera motion.
uniform vec4 iEvents[8]; // Age, strength, band and stereo position from the shared analyzer.
uniform highp sampler2D iCloud;
out vec4 outputColor;

const int MAX_SAMPLES = 90;
const float MAX_CLOUD_STEP = .12;
const int MAX_OCTAVES = 6;
const int MAX_FOLDS = 8;
const float CLOUD_NORMALIZATION = 19000.;
const float HIGHLIGHT_CEILING = .98;

struct Parameters {
  float warpAmplitude;
  float warpFrequency;
  float warpOctaves;
  float fractalFolds;
  float cloudEmission;
  float haloEmission;
};

Parameters musicalParameters() {
  vec3 shape = clamp(iControls, 0., 1.);
  vec3 energy = clamp(iBands, 0., 1.);

  if ((iModel & 1) != 0) return Parameters(.47, 6.2, 5., mix(7., 8., shape.z), .72, mix(.34, .50, energy.z));
  if ((iModel & 2) != 0) return Parameters(.92, 3.8, 4., mix(4., 6., shape.z), mix(.88, 1.13, energy.y), .10);
  return Parameters(
    .66,
    5.0,
    mix(5., 6., shape.y),
    mix(6., 8., shape.z),
    mix(.82, 1.04, energy.x * .6 + energy.y * .4),
    mix(.18, .28, energy.z)
  );
}

// A smoothly enabled last octave keeps each integer transition continuous.
vec3 warpCloud(vec3 position, float time, Parameters params) {
  float whole = floor(params.warpOctaves);
  float frequency = params.warpFrequency;
  float amplitude = params.warpAmplitude / frequency;
  float phase = -.2 * time;
  for (int octave = 0; octave < MAX_OCTAVES; ++octave) {
    if (octave >= int(whole)) break;
    position += amplitude * sin(frequency * position.yzx + phase);
    frequency *= 2.;
    amplitude *= .5;
  }
  float amount = smoothstep(0., 1., params.warpOctaves - whole);
  if (amount > 0.) position += amount * amplitude * sin(frequency * position.yzx + phase);
  return position;
}

vec3 foldPoint(vec3 position) {
  return abs(position) / max(dot(position, position), .001) - .659;
}

// Full folds replace the previous radiance. Only the last partial fold blends.
float fractalGlow(vec3 position, int complete, float amount) {
  for (int fold = 0; fold < MAX_FOLDS; ++fold) {
    if (fold >= complete) break;
    position = foldPoint(position);
  }
  float glow = exp(-2.5 * length(position.xy));
  if (amount <= 0.) return glow;
  vec3 folded = foldPoint(position);
  return mix(glow, exp(-2.5 * length(folded.xy)), amount);
}

vec3 cloudSample(vec3 position, float density, float stepSize, float time) {
  // The original cyclic pigment remains available as the third palette.
  float phase = position.x + density / .07 + .35 * time;
  vec3 pigment = 1.4 + cos(phase - vec3(.2, 1.8, 3.8));
  vec3 palette = pigment;
  if (iPalette == 0) {
    palette = mat3(1.09,.42,.09, .01,.86,.75, .12,.025,.65) * pigment;
  } else if (iPalette == 1) {
    // Stylized H-alpha and O III emission. The most exposed gas glows
    // blue-green while hydrogen traces the cooler outskirts.
    float oxygen = smoothstep(.09,.31,density + .05 * position.x);
    palette = vec3(2.35,.43,.69) * (1. - oxygen)
            + vec3(.24,1.77,2.15) * oxygen;
  }
  return palette * exp(10. * density) / stepSize;
}

// Each pocket is anchored along the path. Its influence vanishes before the
// next cell, so crossing the boundary never snaps the shape.
float bendAroundPocket(inout vec3 point) {
  float cell = floor((point.z + 1.8) / 3.6);
  float along = point.z - cell * 3.6;
  float influence = 1. - smoothstep(.18, 1.25, abs(along));
  if (influence <= 0.) return 0.;

  vec2 center = vec2(.48 * sin(cell * 2.39 + .9), .39 * cos(cell * 1.73 + .4));
  vec2 delta = point.xy - center;
  float radius2 = dot(delta, delta);
  float pressure = influence * exp(-radius2 * 2.6);
  vec2 tangent = vec2(-delta.y, delta.x);
  point.xy -= pressure * (.30 * delta + .56 * cos(cell * 2.1) * tangent);
  return influence * exp(-radius2 * 7.);
}

vec4 integrateCloud(vec2 uv, float time, Parameters params, int samples, float stride) {
  vec3 cloudRay = normalize(vec3(uv, -.5));
  float transmission = 1.;
  vec3 clouds = vec3(0.);
  float depth = 0.;
  float weather = iTravel.y * .72;
  vec2 weatherPhase = vec2(weather, -weather * .81);
  float warpTime = .085 * iTravel.y;

  for (int sampleIndex = 0; sampleIndex < MAX_SAMPLES; ++sampleIndex) {
    if (sampleIndex >= samples) break;
    vec3 pathPoint = depth * cloudRay + vec3(iEye, -iTravel.x);
    // A curved, tilted cross section breaks up the straight four-way silhouette.
    float bend = .38 * sin(.77 * pathPoint.z + .6);
    float roll = .34 * sin(.44 * pathPoint.z + .8);
    pathPoint.xy += vec2(bend, .23 * cos(pathPoint.z * .59));
    float rollCos = cos(roll), rollSin = sin(roll);
    pathPoint.xy *= mat2(rollCos, rollSin, -rollSin, rollCos);
    float pocket = bendAroundPocket(pathPoint);
    // Slow internal currents keep moving even when musical travel is subdued.
    pathPoint.xy += .105 * sin(vec2(1.1, .73) * pathPoint.z
      + weatherPhase + pathPoint.yx);
    vec3 position = warpCloud(pathPoint, warpTime, params);
    // Fold the broad sheets into strands before measuring their thickness.
    vec2 fibers = position.xy + .032 * sin(21. * position.yz + 7. * position.zx);
    float density = .3 - abs(fibers.x * fibers.y);
    // Off-axis rays can make abs(x*y) grow quadratically with depth.
    // Bound the step before coordinates reach infinity and poison the pixel.
    float stepSize = min(MAX_CLOUD_STEP, .0075 + .25 * max(density, -.2 * density));
    depth += stepSize * stride;
    vec3 emission = cloudSample(position, density, stepSize, time);
    if (pocket > 0.) {
      // Keep a thin veil of scattered light inside each pocket.
      vec3 scattered = vec3(.55, .72, 1.) * (24. + 48. * exp(2. * density));
      emission = mix(emission, scattered, .40 * pocket);
    }
    // Near-side dust cuts into distant folds. Keep the same optical depth
    // when a lower quality tier covers the ray in fewer samples.
    float dust = max(0., 1. - 14. * abs(density - .092));
    float rim = max(0., 1. - 39. * abs(density - .155));
    emission += vec3(210., 118., 55.) * rim * rim * (.6 + iBands.y);
    clouds += stride * transmission * emission;
    float opacity = .086 * dust * dust + .008 * max(0., density * 3.);
    transmission *= 1. - opacity * stride;
  }

  vec3 normalized = clouds / CLOUD_NORMALIZATION;
  vec3 cloudLight = normalized * normalized
    + .023 * normalized / (1. + normalized);
  return vec4(1.40 * cloudLight * params.cloudEmission, transmission);
}

vec3 integrateHalo(vec2 uv, float radius, float time, Parameters params, int samples, float stride) {
  float mask = 1. - smoothstep(.035, .39, radius);
  if (mask <= 0.) return vec3(0.);
  float angle = .16 * time + .24 / (radius + .07);
  float angleCos = cos(angle), angleSin = sin(angle);
  mat2 rotation = mat2(angleCos, angleSin, -angleSin, angleCos);
  vec3 haloRay = normalize(vec3(uv, .085));
  haloRay.xz *= rotation;
  haloRay.z += 1.;
  vec3 origin = vec3(.06, .08, -1.5 - .1 * sin(.13 * time));
  int complete = int(floor(params.fractalFolds));
  float partial = smoothstep(0., 1., params.fractalFolds - float(complete));
  vec3 halo = vec3(0.);
  // Consecutive halo samples advance by a fixed angle in every channel.
  vec3 phase = 12. * radius - .24 * time + vec3(0., 1.5, 3.6);
  vec3 phaseCos = cos(phase), phaseSin = sin(phase);
  float stepCos = cos(.07 * stride), stepSin = sin(.07 * stride);
  for (int sampleIndex = 0; sampleIndex < MAX_SAMPLES; ++sampleIndex) {
    if (sampleIndex >= samples) break;
    float z = .035 * float(sampleIndex) * stride;
    vec3 folded = z * haloRay + origin;
    vec3 palette = .55 + .45 * phaseCos;
    halo += stride * .012 * fractalGlow(folded, complete, partial) * palette;
    vec3 nextCos = phaseCos * stepCos + phaseSin * stepSin;
    phaseSin = phaseSin * stepCos - phaseCos * stepSin;
    phaseCos = nextCos;
  }
  return halo * mask * params.haloEmission * 1.35;
}

// Each cell owns one star. Keep its radiance inside the cell, including
// at low resolution, so crossing the grid cannot swap a bright sample.
vec3 starField(vec2 p, float grid) {
  vec2 cell = floor(p);
  vec3 h = fract(cell.xyx * vec3(.1031, .1030, .0973));
  h += dot(h, h.yzx + 33.33);
  vec3 seed = fract((h.xxy + h.yzz) * h.zyx);
  vec2 d = fract(p) - (.22 + .56 * seed.xy);
  float r2 = dot(d,d);
  float power = seed.z * seed.z;
  power *= power;
  float size = .012 + .031 * power;
  float pixel = grid / iResolution.y;
  float variance = size * size + .22 * pixel * pixel;
  float spot = exp(-r2 / variance) * (size * size / variance);
  float haze = .096 * power * exp(-r2 * 78.);
  vec3 tint = mix(vec3(.5,.72,1.), vec3(1.,.74,.48), smoothstep(.52,.85,seed.x));
  return tint * power * (spot + haze) * (1. - smoothstep(.024,.048,r2));
}

vec3 stellarLight(vec2 uv, float transmission, float scale) {
  if (iOptics.x <= 0.) return vec3(0.);
  vec3 stars = starField(uv * 64., 64. * scale) * transmission;
  // World-space sheets recede into the dust before the next one enters.
  // Use the absolute sheet number, never the slot, to seed its positions.
  float flight = iTravel.x * .44;
  for (int j=1; j<=3; ++j) {
    float sheet = floor(flight) + float(j);
    float z = sheet - flight;
    float fade = smoothstep(.22,.93,z) * (1. - smoothstep(2.,3.,z));
    float grid = 15. * z;
    vec2 p = grid * uv + iEye * 3.3 + sheet * vec2(17., 31.);
    stars += starField(p, grid * scale) * fade * mix(1.,transmission,min(z*.45,1.));
  }
  return stars * iOptics.x * (1.68 + .73 * iRimAttack);
}

// A bass attack leaves the source and travels through the filaments.
// The gas, rather than a luminous disk, traces the passing wave.
float lightEcho(vec2 uv, float transmission) {
  if (iOptics.y <= 0.) return 0.;
  float wave = 0.;
  float radius = length(uv) + .11 * (1. - transmission);
  for (int j=0; j<8; ++j) {
    vec4 e = iEvents[j];
    if (e.z != 0. || e.y <= 0. || e.x >= 1.55) continue;
    float front = e.x * .48 + .08 * uv.x * e.w;
    float band = max(0., 1. - abs(radius - front) / (.07 + .024 * e.x));
    wave += band * band * e.y * (1. - smoothstep(.5,1.55,e.x));
  }
  return min(wave,1.) * iOptics.y;
}

vec3 finishLight(vec3 light, vec2 screen, float radius) {
  // Screen-relative falloff also covers the corners of ultrawide viewports.
  float edge = smoothstep(.85, 1.42, length(screen));
  // A diffuse veil carries the faint cloud color through the corner falloff.
  float cloudPeak = max(light.r, max(light.g, light.b));
  float faintCloud = 1. - smoothstep(.015, .15, cloudPeak);
  light *= mix(1., .97, edge);
  light += edge * faintCloud * vec3(.021, .017, .034);
  // Compress the TOTAL light once, preserving RGB ratios. Adding the halo
  // after tone mapping used to clip channels at the center and bright edges.
  float peak = max(light.r, max(light.g, light.b));
  // Leave shadows and midtones intact; roll off only bright highlights.
  const float shoulder = .48;
  float headroom = HIGHLIGHT_CEILING - shoulder;
  float mappedPeak = peak <= shoulder ? peak
    : shoulder + headroom * (1. - exp(-(peak - shoulder) / headroom));
  // Soften bright colors at the core and give its highlights a lower ceiling.
  float core = 1. - smoothstep(.025, .20, radius);
  float glare = smoothstep(.68, 1.45, peak) * core;
  vec3 color = light * (mappedPeak / max(peak, .00001));
  float luminance = dot(color, vec3(.2126, .7152, .0722));
  return mix(color, vec3(luminance), .24 * glare);
}

void mainImage(out vec4 color, vec2 pixel) {
  vec2 uv = (pixel - .5 * iResolution.xy) / iResolution.y;
  if(iPass==1)uv=(pixel/iCloudSize-.5)*(iResolution.xy+2.*iPadding)/iResolution.y;
  vec2 frame = uv;
  mat2 lens = mat2(iCamera.z, iCamera.w, -iCamera.w, iCamera.z);
  uv = lens * frame + iCamera.xy;
  if(iBungee!=0){
    float cycle=iTime/16.,phase=fract(cycle);
    float jump=smoothstep(.12,.54,phase)*(1.-smoothstep(.62,.84,phase));
    float branch=floor(cycle)+smoothstep(.84,1.,phase);
    float zoom = exp(-1.95*jump);
    lens *= zoom;
    uv = uv*zoom + .3*vec2(sin(branch*2.37),cos(branch*1.71));
  }
  Parameters params = musicalParameters();
  float time = iTime * .15;
  float drift = iOptics.w * smoothstep(.55, .95, sin(time * 1.7));
  int samples = iQuality >= 3 ? MAX_SAMPLES : (iQuality == 2 ? 76 : (iQuality == 1 ? 64 : 48));
  float stride = float(MAX_SAMPLES) / float(samples);
  if (iPass == 1) {
    // Each visible or overscan pixel marches its cloud ray once. The halo
    // stays in the composite because its sharp folds never enter the blur.
    color = integrateCloud(uv, time, params, samples, stride);
    return;
  }
  float fastTravel = iOptics.w * smoothstep(.28, .60, iTravel.z);
  float blur = max(drift, .50 * fastTravel);
  vec2 spread = drift * .008 * vec2(cos(time * .83), sin(time * .83))
    + .012 * fastTravel * frame;
  vec4 gas;
  if (iPass == 2) {
    vec2 targetSize = iResolution.xy + 2.*iPadding;
    vec2 at = (pixel + iPadding) / targetSize;
    vec2 offset = spread * iResolution.y / targetSize;
    gas = texture(iCloud, at);
    if (blur > 0.) {
      vec4 streak = .5 * gas + .25 * (texture(iCloud, at - offset) + texture(iCloud, at + offset));
      gas = mix(gas, streak, blur);
    }
  } else {
    gas = integrateCloud(uv, time, params, samples, stride);
    if (blur > 0.) {
      spread = lens * spread;
      vec4 trailing = integrateCloud(uv - spread, time, params, samples, stride);
      vec4 leading = integrateCloud(uv + spread, time, params, samples, stride);
      gas = mix(gas, .5 * gas + .25 * (trailing + leading), blur);
    }
  }
  float radius = length(uv);
  float echo = lightEcho(uv, gas.a);
  vec3 light = gas.rgb * (1. + echo * vec3(.92,.69,.43));
  light *= .79 + .39 * smoothstep(.13,.86,max(light.r,max(light.g,light.b)));
  light += stellarLight(uv, gas.a, length(lens[0]));
  vec2 screen = pixel / iResolution.xy * 2. - 1.;
  vec3 halo = integrateHalo(uv, radius, time, params, samples, stride);
  // A cool, hollow rim on the bright side of the corona.
  float shell=max(halo.r,max(halo.g,halo.b));
  float band=smoothstep(.04,.23,shell)*(1.-smoothstep(.23,.86,shell));
  light+=vec3(.032,.085,.15)*band*(.65+.35*iRimAttack);
  light += halo * (1. + vec3(.08,.17,.25)*iRimAttack*smoothstep(.12,.38,radius));
  // Scattering around the embedded star fades behind the foreground dust.
  float core = iOptics.z * (.48 + .52 * gas.a) * (1. + .42 * iBands.x);
  if ((iModel & 4) != 0) {
    // A dark disk obscures the core. The corona borrows its color from the cloud.
    float edge = radius - (.144 + .035 * clamp(iControls.x, 0., 1.));
    float aa = max(.0008, 1.25 / iResolution.y);
    vec3 rim = vec3(.94, .55, .24) + 1.6 * min(light, vec3(1.));
    vec2 normal = uv / max(radius,.0001);
    float crescent = pow(max(0.,dot(normal,vec2(-.8,.6))),6.);
    float grazing = exp(-abs(edge) * 180.);
    float sunlight = .46 + 1.95 * crescent + .28 * iRimAttack;
    light *= smoothstep(-aa, aa, edge);
    light += rim * core * sunlight * (grazing + .29 * exp(-abs(edge) * 30.));
    light += vec3(.9,.87,.8) * core * crescent * exp(-abs(edge) * 450.);
  } else {
    vec2 d = abs(uv);
    float rays = exp(-d.x*560. - d.y*22.) + exp(-d.y*760. - d.x*11.);
    vec3 source = vec3(1.,.86,.68) * (4.8 * exp(-radius*345.) + .46 * rays);
    source += vec3(1.,.58,.28) * (.72*exp(-radius*32.) + .18*exp(-radius*6.));
    light += core * source;
  }
  color = vec4(finishLight(light, screen, radius), 1.);
}
void main() { mainImage(outputColor, gl_FragCoord.xy); }
`;

// WebGL lifecycle: one program per preset instance, released on disposal.
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{antialias:false,depth:false});
  if (!gl) throw new Error('WebGL 2 indisponível.');
  const program = gl.createProgram();
  const compile = (kind, code) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  try {
    compile(gl.VERTEX_SHADER, `#version 300 es
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
}`);
    compile(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  const resolution = gl.getUniformLocation(program, 'iResolution');
  const time = gl.getUniformLocation(program, 'iTime');
  const travel = gl.getUniformLocation(program, 'iTravel');
  const bands = gl.getUniformLocation(program, 'iBands');
  const controls = gl.getUniformLocation(program, 'iControls');
  const quality = gl.getUniformLocation(program, 'iQuality');
  const floatTarget = gl.getExtension('EXT_color_buffer_float');
  const cloud = floatTarget ? {
    texture:gl.createTexture(), framebuffer:gl.createFramebuffer(),
    maxSize:gl.getParameter(gl.MAX_TEXTURE_SIZE), width:0, height:0, ready:false,
  } : null;
  if (cloud) {
    gl.bindTexture(gl.TEXTURE_2D, cloud.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  const pass = gl.getUniformLocation(program, 'iPass');
  const model = gl.getUniformLocation(program, 'iModel');
  const padding = gl.getUniformLocation(program, 'iPadding');
  s.surface = {canvas, gl, program, resolution, model, time, travel, bands, controls, quality, cloud, pass, padding};
  s.dispose = () => {
    canvas.remove();
    if (cloud) {
      gl.deleteTexture(cloud.texture);
      gl.deleteFramebuffer(cloud.framebuffer);
    }
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
// Presentation and audio plumbing. Keep musical timing in the common clock.
const {canvas, gl, program, resolution, model, time, travel, controls, quality, cloud, pass, padding} = s.surface;
const scale = a.shaderScale ?? 1;
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;

gl.viewport(0, 0, width, height);
gl.useProgram(program);
gl.uniform3f(resolution, width, height, 1);
const options = a.presetParams ?? {};
gl.uniform1i(model, options.model ?? 0);
s.paletteUniform ??= gl.getUniformLocation(program,'iPalette');
gl.uniform1i(s.paletteUniform, options.gasPalette ?? 0);
gl.uniform1f(time, a.time || 0);
const tier = a.shaderTier ?? 3;
gl.uniform1i(quality, tier);

const audio = window.avsShaderUniforms(a, s, s.surface);
s.bungeeUniform??=gl.getUniformLocation(program,'iBungee');
gl.uniform1i(s.bungeeUniform,Number(!a.reducedMotion && Boolean(options.model & 8)));
// Slower geometry envelopes prevent rapid spectral changes from snapping folds.
// Brightness still uses the faster envelopes supplied by avsShaderUniforms.
const dt = Math.max(0, Math.min(.1, a.analysisDt ?? a.dt ?? 1 / 60));
const visualTime = a.time || 0;
if (!s.shapeBands || visualTime < s.shapeTime) {
  s.shapeBands = [0, 0, 0];
  s.shapeTime = visualTime;
  s.cloudDepth = 1.12 + .15 * visualTime;
  s.cloudSpeed = 0;
}
const response = 1 - Math.exp(-dt / .85);
for (let band = 0; band < 3; band++) {
  s.shapeBands[band] += (audio.body[band] - s.shapeBands[band]) * response;
}
// Integrate the extra forward travel. Less bass lowers speed, never depth.
const bassBoost = Math.min(1, Math.max(0, s.shapeBands[0] * 2));
const visualStep = Math.min(.3, Math.max(0, visualTime - s.shapeTime));
const camera = a.reducedMotion ? 0 : options.camera ?? 1;
// Maintain a small forward speed even when the rhythm clock slows down.
const forwardStep = Math.max(.75 * dt, visualStep);
// Ease the actual travel speed, including changes from the rhythm clock.
if (dt > 0) {
  // Strong passages build a surge, while the cruise speed survives silence.
  const surge = bassBoost * bassBoost;
  const targetSpeed = .19 * (forwardStep / dt) * (1 + .65 * bassBoost + 1.1 * surge) * (a.reducedMotion ? .22 : 1);
  const easeSeconds = targetSpeed > s.cloudSpeed ? 1.2 : 2.0;
  s.cloudSpeed += (targetSpeed - s.cloudSpeed) * (1 - Math.exp(-dt / easeSeconds));
  s.cloudDepth += s.cloudSpeed * dt;
}
s.shapeTime = visualTime;
gl.uniform3f(travel, s.cloudDepth, a.analysisTime ?? visualTime, s.cloudSpeed ?? 0);
gl.uniform3fv(controls, s.shapeBands);
// Sample one continuous rail in distance, so changes of tempo never cut
// the shot. The eye, aim and lens move at different rates on the bends.
const z = s.cloudDepth;
const roll = camera * (.34 * Math.sin(.53*z + .7) + .16 * Math.sin(.9*z));
const lens = 1 + camera * .15 * Math.sin(.69*z - .6);
s.eyeUniform ??= gl.getUniformLocation(program,'iEye');
s.cameraUniform ??= gl.getUniformLocation(program,'iCamera');
s.opticsUniform ??= gl.getUniformLocation(program,'iOptics');
gl.uniform2f(s.eyeUniform, camera * .28 * Math.sin(.86*z), camera * .22 * Math.cos(.57*z));
gl.uniform4f(s.cameraUniform, camera * .18 * Math.min(1,width/height) * Math.sin(.56*z + 1.1),
  camera * .105 * Math.cos(.91*z), lens * Math.cos(roll), lens * Math.sin(roll));
gl.uniform4f(s.opticsUniform, options.stars ?? 1, a.reducedMotion ? 0 : options.echo ?? 1,
  options.core ?? 1, Math.min(1,camera));
const blurActive = camera > 0 && (Math.sin(visualTime * .15 * 1.7) > .55 || s.cloudSpeed > .28);
s.rimAttack??=gl.getUniformLocation(program,'iRimAttack');
gl.uniform1f(s.rimAttack,a.reducedMotion?0:audio.attack[2]);
// Keep the halo sharp. Integrate softer gas on a padded, smaller grid.
const pad = Math.ceil(Math.max(width,height)*.006+height*.008)+2;
const cloudPixels = tier === 0 ? 750000 : tier === 1 ? 1430000 : tier === 2 ? 1800000 : 3800000;
const cloudScale = Math.min(1,Math.sqrt(cloudPixels/(width*height)));
const targetWidth = Math.ceil((width+2*pad)*cloudScale);
const targetHeight = Math.ceil((height+2*pad)*cloudScale);
if (cloud && Math.max(targetWidth,targetHeight)<=cloud.maxSize && (cloudScale < .98 || blurActive)) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, cloud.framebuffer);
  if (targetWidth !== cloud.width || targetHeight !== cloud.height) {
    cloud.width = targetWidth;
    cloud.height = targetHeight;
    gl.bindTexture(gl.TEXTURE_2D, cloud.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, targetWidth, targetHeight, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cloud.texture, 0);
    cloud.ready = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  }
  gl.bindTexture(gl.TEXTURE_2D, null);
  if (cloud.ready) {
    gl.viewport(0, 0, targetWidth, targetHeight);
    gl.uniform1f(padding, pad);
    s.cloudSize??=gl.getUniformLocation(program,'iCloudSize');
    gl.uniform2f(s.cloudSize,targetWidth,targetHeight);
    gl.uniform1i(pass, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, width, height);
  gl.uniform1i(pass, cloud.ready ? 2 : 0);
  if (cloud.ready) gl.bindTexture(gl.TEXTURE_2D, cloud.texture);
} else gl.uniform1i(pass, 0);
gl.drawArrays(gl.TRIANGLES, 0, 3);
gl.bindTexture(gl.TEXTURE_2D, null);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
