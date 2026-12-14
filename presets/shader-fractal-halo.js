// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Nebulosa / halo fractal, adapted from the shader supplied by the user.
// Based on the original cloud and inversion-fractal shader provided as a reference.
// Original source: https://www.shadertoy.com/view/fcBcR3
// Nebular Afterglow by Geckoo1337.
// Original and this adaptation: CC BY-NC-SA 4.0.
// https://creativecommons.org/licenses/by-nc-sa/4.0/
// PutsPuts changes: audio-reactive travel, cloud obstacles, halo and exposure changes, and motion blur.
// AUDIO MAP (normalized 0..1, using the shared analyzer):
// Bass: cloud emission and forward travel.
// Mids: blend in the finest turbulence octave.
// Treble: 6..8 fractal folds and halo emission.
// Fractional loop limits crossfade the final iteration, avoiding integer pops.
// Edit the ranges in musicalParameters() and the exposure constants below.
const fragment = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform vec3 iBands;     // Fast shared envelopes: bass, mids, treble.
uniform vec3 iControls;  // Slower envelopes for geometry.
uniform float iTime;    // Already scaled by the shared rhythm clock.
uniform vec4 iTravel; // Depth, bass boost, unscaled clock, forward speed.
uniform int iQuality;
out vec4 outputColor;

const int MAX_SAMPLES = 90;
const float MAX_CLOUD_STEP = .12;
const int MAX_OCTAVES = 6;
const int MAX_FOLDS = 8;
const float CLOUD_NORMALIZATION = 19000.;
const float HIGHLIGHT_CEILING = .92;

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
  return Parameters(
    .66,
    5.0,
    mix(5., 6., shape.y),
    mix(6., 8., shape.z),
    mix(.78, 1.12, energy.x * .6 + energy.y * .4),
    mix(.18, .32, energy.z)
  );
}

// A smoothly enabled last octave keeps each integer transition continuous.
vec3 warpCloud(vec3 position, float time, Parameters params) {
  float frequency = params.warpFrequency;
  for (int octave = 0; octave < MAX_OCTAVES; ++octave) {
    float weight = smoothstep(0., 1., params.warpOctaves - float(octave));
    if (weight <= 0.) break;
    position += weight * params.warpAmplitude
      * sin(frequency * position.yzx - .2 * time) / frequency;
    frequency *= 2.;
  }
  return position;
}

// Blend radiance, not coordinates: inversion coordinates can be far apart.
float fractalGlow(vec3 position, float folds) {
  float glow = exp(-2.5 * length(position.xy));
  for (int fold = 0; fold < MAX_FOLDS; ++fold) {
    float weight = smoothstep(0., 1., folds - float(fold));
    if (weight <= 0.) break;
    position = abs(position) / max(dot(position, position), .001) - .659;
    glow = mix(glow, exp(-2.5 * length(position.xy)), weight);
  }
  return glow;
}

vec3 cloudSample(vec3 position, float density, float stepSize, float time) {
  vec3 palette = 1.4 + cos(position.x + density / .07
    + .35 * time - vec3(.2, 1.8, 3.8));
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

vec3 integrateNebula(vec2 uv, vec2 haloUV, float time, Parameters params, float drift) {
  float radius = length(haloUV);
  float angle = .16 * time + .24 / (radius + .07);
  mat2 rotation = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
  // Brief drifts tilt the cloud field away from the halo, then ease back.

  vec2 offset = drift * vec2(.10 * cos(time * .83), .075 * sin(time * 1.21 + .8));
  vec3 cloudRay = normalize(vec3(uv + offset, -.5));
  vec3 haloRay = normalize(vec3(haloUV, .085));
  vec3 clouds = vec3(0.), halo = vec3(0.);
  float depth = 0.;
  float haloMask = 1. - smoothstep(.035, .39, radius);
  int samples = iQuality >= 2 ? MAX_SAMPLES : (iQuality == 1 ? 64 : 48);
  float stride = float(MAX_SAMPLES) / float(samples);

  for (int sampleIndex = 0; sampleIndex < MAX_SAMPLES; ++sampleIndex) {
    if (sampleIndex >= samples) break;
    vec3 pathPoint = depth * cloudRay + vec3(0., 0., -iTravel.x);
    // A curved, tilted cross section breaks up the straight four-way silhouette.
    float bend = .38 * sin(.77 * pathPoint.z + .6);
    float roll = .34 * sin(.44 * pathPoint.z + .8);
    pathPoint.xy += vec2(bend, .23 * cos(pathPoint.z * .59));
    pathPoint.xy *= mat2(cos(roll), sin(roll), -sin(roll), cos(roll));
    float pocket = bendAroundPocket(pathPoint);
    // Slow internal currents keep moving even when musical travel is subdued.
    float weather = iTravel.z * .72;
    pathPoint.xy += .105 * sin(vec2(1.1, .73) * pathPoint.z
      + vec2(weather, -weather * .81) + vec2(pathPoint.y, pathPoint.x));
    vec3 position = warpCloud(pathPoint, .085 * iTravel.z, params);
    float density = .3 - abs(position.x * position.y);
    // Off-axis rays can make abs(x*y) grow quadratically with depth.
    // Bound the step before coordinates reach infinity and poison the pixel.
    float stepSize = min(MAX_CLOUD_STEP, .0075 + .25 * max(density, -.2 * density));
    depth += stepSize * stride;
    vec3 emission = cloudSample(position, density, stepSize, time);
    // Keep a thin veil inside the pocket instead of cutting out all its light.
    vec3 scattered = vec3(.55, .72, 1.) * (24. + 48. * exp(2. * density));
    clouds += stride * mix(emission, scattered, .40 * pocket);

    if (haloMask > 0.) {
      float z = .035 * float(sampleIndex) * stride;
      vec3 folded = z * haloRay;
      folded.xz *= rotation;
      folded += vec3(.06, .08, z - 1.5 - .1 * sin(.13 * time));
      vec3 palette = .55 + .45 * cos(12. * radius - 2. * z
        - .24 * time + vec3(0., 1.5, 3.6));
      halo += stride * .012 * fractalGlow(folded, params.fractalFolds) * palette;
    }
  }

  vec3 normalized = clouds / CLOUD_NORMALIZATION;
  vec3 cloudLight = normalized * normalized
    + .023 * normalized / (1. + normalized);
  // Retain the luminous convergence, with only gentle central attenuation.
  float coreMask = mix(.85, 1., smoothstep(.035, .25, radius));
  return cloudLight * params.cloudEmission * coreMask
    + halo * haloMask * params.haloEmission;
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
  float glare = smoothstep(.26, .85, peak) * core;
  vec3 color = light * (mappedPeak / max(peak, .00001));
  float luminance = dot(color, vec3(.2126, .7152, .0722));
  return mix(color, vec3(luminance), .55 * glare) * (1. - .16 * glare);
}

void mainImage(out vec4 color, vec2 pixel) {
  vec2 uv = (pixel - .5 * iResolution.xy) / iResolution.y;
  vec2 screen = pixel / iResolution.xy * 2. - 1.;
  Parameters params = musicalParameters();
  float time = iTime * .15;
  float drift = smoothstep(.55, .95, sin(time * 1.7));
  // Keep scene time moving forward. Shake only the screen coordinates.
  float idleShake = mix(.0008, .0022, 1. - iTravel.y);
  vec2 shake = (idleShake + .008 * drift)
    * sin(iTravel.z * vec2(12.45, 16.95) + vec2(0., 1.4));
  vec2 view = uv + shake;
  vec3 light = integrateNebula(view, uv, time, params, drift);
  float fastTravel = smoothstep(.28, .60, iTravel.w);
  float blur = max(drift, .65 * fastTravel);
  if (blur > 0.) {
    // Follow the sideways drift and add a subtle outward streak at high speed.
    vec2 spread = drift * .012 * vec2(cos(time * .83), sin(time * .83))
      + .016 * fastTravel * uv;
    vec3 blurred = .5 * light + .25 * (
      integrateNebula(view - spread, uv, time, params, drift) +
      integrateNebula(view + spread, uv, time, params, drift));
    light = mix(light, blurred, blur);
  }
  color = vec4(finishLight(light, screen, length(uv)), 1.);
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
  s.surface = {canvas, gl, program, resolution, time, travel, bands, controls, quality};
  s.dispose = () => {
    canvas.remove();
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
// Presentation and audio plumbing. Keep musical timing in the common clock.
const {canvas, gl, program, resolution, time, travel, controls, quality} = s.surface;
const scale = a.shaderScale ?? 1;
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;

gl.viewport(0, 0, width, height);
gl.useProgram(program);
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
gl.uniform1i(quality, a.shaderTier ?? 3);

const audio = window.avsShaderUniforms(a, s, s.surface);
// Slower geometry envelopes prevent rapid spectral changes from snapping folds.
// Brightness still uses the faster envelopes supplied by avsShaderUniforms.
const dt = Math.max(0, Math.min(.1, a.analysisDt ?? a.dt ?? 1 / 60));
if (!s.shapeBands || (a.time || 0) < s.shapeTime) s.shapeBands = [0, 0, 0];
const response = 1 - Math.exp(-dt / .85);
for (let band = 0; band < 3; band++) {
  s.shapeBands[band] += (audio.body[band] - s.shapeBands[band]) * response;
}
// Integrate the extra forward travel. Less bass lowers speed, never depth.
const bassBoost = Math.min(1, Math.max(0, s.shapeBands[0] * 2));
const visualTime = a.time || 0;
const visualStep = Math.max(0, visualTime - (s.shapeTime ?? visualTime));
s.cloudDepth ??= .15 * visualTime;
// Maintain a small forward speed even when the rhythm clock slows down.
const forwardStep = Math.max(.75 * dt, visualStep);
// Ease the actual travel speed, including changes from the rhythm clock.
if (dt > 0) {
  // Strong passages build a surge, while the cruise speed survives silence.
  const surge = bassBoost * bassBoost;
  const targetSpeed = .19 * (forwardStep / dt) * (1 + .9 * bassBoost + 1.9 * surge);
  s.cloudSpeed ??= targetSpeed;
  const easeSeconds = targetSpeed > s.cloudSpeed ? 1.2 : 2.0;
  s.cloudSpeed += (targetSpeed - s.cloudSpeed) * (1 - Math.exp(-dt / easeSeconds));
  s.cloudDepth += s.cloudSpeed * dt;
}
s.shapeTime = visualTime;
gl.uniform4f(travel, s.cloudDepth, bassBoost, a.analysisTime ?? visualTime, s.cloudSpeed ?? 0);
gl.uniform3fv(controls, s.shapeBands);
gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
