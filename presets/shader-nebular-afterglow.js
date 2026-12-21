// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Nebular Afterglow by Geckoo1337.
// Original: https://www.shadertoy.com/view/fcBcR3
// Original and adaptation: CC BY-NC-SA 4.0.
// https://creativecommons.org/licenses/by-nc-sa/4.0/
// PutsPuts changes: musical travel and lighting, quality tiers and bounded march.
// AUDIO MAP (normalized 0..1, using the shared analyzer):
// Bass: forward drift, cloud emission and broad turbulence amplitude.
// Mids: 4..6 turbulence octaves and spatial frequency.
// Treble: 6..8 fractal folds and halo emission.
// Fractional loop limits crossfade the final iteration, avoiding integer pops.
// Edit the ranges in musicalParameters() and the exposure constants below.
const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform int iModel;
uniform vec3 iAfterglow;
uniform vec3 iBands;     // Smoothed bass, mids and treble lighting envelopes.
uniform vec3 iControls;  // Slower envelopes for geometry.
uniform float iDepth;   // Accumulated forward travel.
uniform float iTime;    // Already scaled by the shared rhythm clock.
uniform int iQuality;
out vec4 outputColor;

const int MAX_SAMPLES = 90;
const int MAX_OCTAVES = 6;
const int MAX_FOLDS = 8;
const float CLOUD_NORMALIZATION = 18000.;
const float HIGHLIGHT_CEILING = .88;
const float AFTERGLOW_EXPOSURE = 1.; // Lift colors before highlight compression.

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

  if ((iModel & 1) != 0) return Parameters(.91, 6.8, mix(5., 6., shape.y), mix(7., 8., shape.z), mix(.66, .88, energy.y), .75);
  if ((iModel & 2) != 0) return Parameters(.44, 3.8, 4., mix(4., 6., shape.z), mix(.85, 1.06, energy.x), .43);
  return Parameters(
    mix(.58, .80, shape.x),
    mix(4.6, 5.5, shape.y),
    mix(4., 6., shape.y),
    mix(6., 8., shape.z),
    mix(.78, 1.04, energy.x * .4 + energy.y * .6),
    mix(.65, .84, energy.z)
  );
}

// A smoothly enabled last octave keeps each integer transition continuous.
vec3 warpCloud(vec3 position, int complete, float amount,
               float frequency, float amplitude, float phase) {
  for (int octave = 0; octave < MAX_OCTAVES; ++octave) {
    if (octave >= complete) break;
    position += amplitude * sin(frequency * position.yzx + phase);
    frequency *= 2.;
    amplitude *= .5;
  }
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
  float phase = position.x + density / .07 + .35 * time;
  const vec3 shifts = vec3(.2, 1.8, 3.8);
  vec3 palette = 1.4 + cos(phase) * cos(shifts) + sin(phase) * sin(shifts);
  return palette * (exp(10. * density) / stepSize);
}

vec3 integrateNebula(vec2 uv, float time, Parameters params) {
  float radius = length(uv);
  float angle = .16 * time + .24 / (radius + .07);
  mat2 rotation = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
  // Twist the cloud layer around the original, stable halo.
  vec2 cloudUV = uv;
  if ((iModel & 4) != 0) {
    float curl = (1.8 + .85 * clamp(iControls.y, 0., 1.)) * smoothstep(.03, .86, radius);
    cloudUV = mat2(cos(curl), sin(curl), -sin(curl), cos(curl)) * uv;
  }
  vec3 cloudRay = normalize(vec3(cloudUV, -.5));
  vec3 clouds = vec3(0.), halo = vec3(0.);
  float depth = 0.;
  float haloMask = 1. - smoothstep(.06, .68, radius);
  int samples = iQuality >= 3 ? MAX_SAMPLES : (iQuality == 2 ? 76 : (iQuality == 1 ? 64 : 48));
  float stride = float(MAX_SAMPLES) / float(samples);
  float wholeOctaves = floor(params.warpOctaves);
  float octaveAmount = smoothstep(0., 1., params.warpOctaves - wholeOctaves);
  float warpAmplitude = params.warpAmplitude / params.warpFrequency;
  float warpPhase = -.2 * time;
  float wholeFolds = floor(params.fractalFolds);
  float foldAmount = smoothstep(0., 1., params.fractalFolds - wholeFolds);
  // Precompute the halo ray's rotation and offset once.
  vec3 haloRay = normalize(vec3(uv, .04));
  haloRay.xz *= rotation;
  haloRay.z += 1.;
  vec3 haloOrigin = vec3(.22, .30, -1.5 - .1 * sin(.13 * time));
  // Consecutive halo samples advance by a fixed angle in every channel.
  vec3 phase = 12. * radius - .24 * time + vec3(0., 1.5, 3.6);
  vec3 phaseCos = cos(phase), phaseSin = sin(phase);
  float stepCos = cos(.07 * stride), stepSin = sin(.07 * stride);

  for (int sampleIndex = 0; sampleIndex < MAX_SAMPLES; ++sampleIndex) {
    if (sampleIndex >= samples) break;
    vec3 position = warpCloud(depth * cloudRay - vec3(0., 0., iDepth),
      int(wholeOctaves), octaveAmount, params.warpFrequency, warpAmplitude, warpPhase);
    float density = .3 - abs(position.x * position.y);
    float stepSize = min(.12, .0075 + .25 * max(density, -.2 * density));
    depth += stepSize * stride;
    // At this density, even 90 skipped samples amount to less than 0.2 units
    // of the 18000-unit cloud normalization. Continue marching the ray as usual.
    if (density > -1.) clouds += stride * cloudSample(position, density, stepSize, time);

    if (haloMask > 0.) {
      float z = .035 * float(sampleIndex) * stride;
      vec3 folded = haloOrigin + z * haloRay;
      vec3 palette = .55 + .45 * phaseCos;
      halo += stride * .012 * fractalGlow(folded, int(wholeFolds), foldAmount) * palette;
      vec3 nextCos = phaseCos * stepCos + phaseSin * stepSin;
      phaseSin = phaseSin * stepCos - phaseCos * stepSin;
      phaseCos = nextCos;
    }
  }

  vec3 cloudLight = clouds / CLOUD_NORMALIZATION;
  cloudLight *= cloudLight;
  // Retain the luminous convergence, with only gentle central attenuation.
  return tanh(cloudLight * params.cloudEmission)
    + halo * haloMask * params.haloEmission + .20 * exp(-85. * radius * radius);
}

vec3 finishLight(vec3 light, vec2 screen) {
  // Screen-relative falloff also covers the corners of ultrawide viewports.
  float edge = smoothstep(.85, 1.42, length(screen));
  light *= AFTERGLOW_EXPOSURE * mix(1., .88, edge);
  // Compress the TOTAL light once, preserving RGB ratios. Adding the halo
  // after tone mapping used to clip channels at the center and bright edges.
  float peak = max(light.r, max(light.g, light.b));
  // Leave shadows and midtones intact; roll off only bright highlights.
  const float shoulder = .48;
  float headroom = HIGHLIGHT_CEILING - shoulder;
  float mappedPeak = peak <= shoulder ? peak
    : shoulder + headroom * (1. - exp(-(peak - shoulder) / headroom));
  return light * (mappedPeak / max(peak, .00001));
}

void mainImage(out vec4 color, vec2 pixel) {
  vec2 uv = (pixel - .5 * iResolution.xy) / iResolution.y;
  vec2 screen = pixel / iResolution.xy * 2. - 1.;
  Parameters params = musicalParameters();
  vec3 light = integrateNebula(uv, iTime, params);
  float veil = 1. - smoothstep(.12,.55,max(light.r,max(light.g,light.b)));
  // Split the afterimage into colored fringes on steep cloud boundaries.
  vec3 contour=min(fwidth(light)*iResolution.y*.10,vec3(.42));
  light+=contour.brg*(.16+.31*iAfterglow.zxy)*veil;
  light *= 1. + veil * (.48*iAfterglow + .12*iAfterglow.zxy);
  color = vec4(finishLight(light, screen), 1.);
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
  const bands = gl.getUniformLocation(program, 'iBands');
  const controls = gl.getUniformLocation(program, 'iControls');
  const quality = gl.getUniformLocation(program, 'iQuality');
  const model = gl.getUniformLocation(program, 'iModel');
  const depth = gl.getUniformLocation(program, 'iDepth');
  s.surface = {canvas, gl, program, resolution, model, time, bands, controls, quality, depth};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
// Presentation and audio plumbing. Keep musical timing in the common clock.
const {canvas, gl, program, resolution, model, time, bands, controls, quality, depth} = s.surface;
const scale = a.shaderScale ?? 1;
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;

gl.viewport(0, 0, width, height);
gl.useProgram(program);
gl.uniform3f(resolution, width, height, 1);
gl.uniform1i(model, a.presetParams?.model ?? 0);
gl.uniform1i(quality, a.shaderTier ?? 3);

const audio = window.avsShaderAudio(a, s);
const visualTime = a.time || 0;
const driftRate = .12;
const dt = Math.max(0, Math.min(.1, a.analysisDt ?? a.dt ?? 1 / 60));
if (!s.shapeBands || visualTime < s.shapeTime) {
  s.shapeBands = [0, 0, 0];
  s.lightBands = [0, 0, 0];
  s.tail = new Float32Array(3);
  s.hold = new Float32Array(3);
  s.cloudDepth = driftRate * visualTime;
  s.shapeTime = visualTime;
}
// Ease brightness over a beat and let the geometry respond over several beats.
const shapeResponse = 1 - Math.exp(-dt / 1.15);
const lightAttack = 1 - Math.exp(-dt / .24);
const lightRelease = 1 - Math.exp(-dt / .72);
for (let band = 0; band < 3; band++) {
  const level = audio.body[band];
  // Only the falling part of each envelope leaves a trace.
  s.hold[band]=Math.max(level,s.hold[band]*Math.exp(-dt/1.65));
  s.tail[band]=s.hold[band]-level;
  s.shapeBands[band] += (level - s.shapeBands[band]) * shapeResponse;
  const difference = level - s.lightBands[band];
  s.lightBands[band] += difference * (difference > 0 ? lightAttack : lightRelease);
}
const forwardStep = visualTime - s.shapeTime;
s.cloudDepth += driftRate * forwardStep * (1 + .55 * s.shapeBands[0]);
s.shapeTime = visualTime;
gl.uniform1f(time, driftRate * visualTime);
gl.uniform1f(depth, s.cloudDepth);
gl.uniform3fv(bands, s.lightBands);
s.afterglow??=gl.getUniformLocation(program,'iAfterglow');
gl.uniform3fv(s.afterglow,s.tail);
gl.uniform3fv(controls, s.shapeBands);
gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
