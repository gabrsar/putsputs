// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Kaleidoscopic variation of Nebulosa / halo fractal.
// Based on the original cloud and inversion-fractal shader provided as a reference.
// Original source: https://www.shadertoy.com/view/fcBcR3
// Nebular Afterglow by Geckoo1337.
// Original and this adaptation: CC BY-NC-SA 4.0.
// https://creativecommons.org/licenses/by-nc-sa/4.0/
// PutsPuts changes: audio-reactive mirrored symmetry, cloud deformation, and color and exposure changes.
// Bass morphs the mirrored symmetry from four to twelve petals.
// Self-contained so the complete preset remains editable in the playground.
// AUDIO MAP (normalized 0..1, using the shared analyzer):
// Bass: cloud emission and broad turbulence amplitude.
// Mids: 4..6 turbulence octaves and spatial frequency.
// Treble: 6..8 fractal folds and halo emission.
// Fractional loop limits crossfade the final iteration, avoiding integer pops.
// Edit the ranges in musicalParameters() and the exposure constants below.
const fragment = `#version 300 es
precision highp float;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform vec3 iResolution;
uniform float iPetalAccent;
uniform vec2 iFront;
uniform vec3 iLightBands; // Smoothed shared envelopes for the cloud and halo.
uniform vec3 iControls;  // Slower envelopes for geometry.
uniform float iTime;    // Already scaled by the shared rhythm clock.
uniform int iQuality;
uniform int iFieldPass;
uniform vec2 iFieldSize;
uniform float iFieldScale;
uniform highp sampler2D iField;
out vec4 outputColor;

const int MAX_SAMPLES = 90;
const int MAX_OCTAVES = 6;
const int MAX_FOLDS = 8;
const float CLOUD_NORMALIZATION = 19000.;
const float HIGHLIGHT_CEILING = .87;
const float MANDALA_EXPOSURE = 1.25; // Lift colors before highlight compression.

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
  vec3 energy = clamp(iLightBands, 0., 1.);
  return Parameters(
    mix(.58, .80, shape.x),
    mix(4.6, 5.5, shape.y),
    mix(4., 6., shape.y),
    mix(6., 8., shape.z),
    mix(.78, 1.12, energy.x * .6 + energy.y * .4),
    mix(.65, .90, energy.z)
  );
}

// A smoothly enabled last octave keeps each integer transition continuous.
vec3 warpCloud(vec3 position, float frequency, float amplitude, float phase,
               int completeOctaves, float partialOctave) {
  for (int octave = 0; octave < MAX_OCTAVES; ++octave) {
    if (octave >= completeOctaves) break;
    position += amplitude * sin(frequency * position.yzx + phase);
    frequency *= 2.;
    amplitude *= .5;
  }
  if (partialOctave > 0.) {
    position += partialOctave * amplitude * sin(frequency * position.yzx + phase);
  }
  return position;
}

vec3 foldPoint(vec3 position) {
  return abs(position) / max(dot(position, position), .001) - .659;
}

// Full folds replace the previous radiance. Only the last partial fold blends.
float fractalGlow(vec3 position, int completeFolds, float partialFold) {
  for (int fold = 0; fold < MAX_FOLDS; ++fold) {
    if (fold >= completeFolds) break;
    position = foldPoint(position);
  }
  float glow = exp(-2.5 * length(position.xy));
  if (partialFold <= 0.) return glow;
  vec3 folded = foldPoint(position);
  return mix(glow, exp(-2.5 * length(folded.xy)), partialFold);
}

vec3 cloudSample(vec3 position, float density, float stepSize, float time) {
  vec3 palette = 1.4 + cos(position.x + density / .07
    + .35 * time - vec3(.2, 1.8, 3.8));
  return palette * exp(10. * density) / stepSize;
}

vec3 integrateNebula(vec2 uv, float time, Parameters params) {
  if(hasOption(5)){
    float cycle=iTime/14.,phase=fract(cycle);
    float depth=smoothstep(.12,.56,phase)*(1.-smoothstep(.60,.84,phase));
    float branch=floor(cycle)+smoothstep(.84,1.,phase);
    uv=uv*exp(-3.5*depth)+.13*vec2(cos(branch*2.44),sin(branch*1.91));
  }
  float radius = length(uv);
  float angle = .16 * time + .24 / (radius + .07);
  mat2 rotation = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
  vec3 cloudRay = normalize(vec3(uv, -.5));
  vec3 haloRay = normalize(vec3(uv, .04));
  vec3 clouds = vec3(0.), halo = vec3(0.);
  float depth = 0.;
  float haloMask = 1. - smoothstep(.06, .68, radius);
  int samples = iQuality >= 2 ? MAX_SAMPLES : (iQuality == 1 ? 64 : 48);
  float stride = float(MAX_SAMPLES) / float(samples);
  // Consecutive halo samples advance by a fixed angle in every channel.
  vec3 phase = 12. * radius - .24 * time + vec3(0., 1.5, 3.6);
  vec3 phaseCos = cos(phase), phaseSin = sin(phase);
  float stepCos = cos(.07 * stride), stepSin = sin(.07 * stride);
  float warpPhase = -.2 * time;
  float warpAmplitude = params.warpAmplitude / params.warpFrequency;
  int completeOctaves = int(params.warpOctaves);
  float partialOctave = smoothstep(0., 1., fract(params.warpOctaves));
  int completeFolds = int(params.fractalFolds);
  float partialFold = smoothstep(0., 1., fract(params.fractalFolds));
  float haloOffset = 1.5 + .1 * sin(.13 * time);
  haloRay.xz *= rotation;
  haloRay.z += 1.;

  for (int sampleIndex = 0; sampleIndex < MAX_SAMPLES; ++sampleIndex) {
    if (sampleIndex >= samples) break;
    vec3 position = warpCloud(depth * cloudRay - vec3(0., 0., time),
      params.warpFrequency, warpAmplitude, warpPhase, completeOctaves, partialOctave);
    float density = .3 - abs(position.x * position.y);
    float stepSize = .0075 + .25 * max(density, -.2 * density);
    depth += stepSize * stride;
    clouds += stride * cloudSample(position, density, stepSize, time);

    if (haloMask > 0.) {
      float z = .035 * float(sampleIndex) * stride;
      vec3 folded = z * haloRay + vec3(.22, .30, -haloOffset);
      vec3 palette = .55 + .45 * phaseCos;
      halo += stride * .012 * fractalGlow(folded, completeFolds, partialFold) * palette;
      vec3 nextCos = phaseCos * stepCos + phaseSin * stepSin;
      phaseSin = phaseSin * stepCos - phaseCos * stepSin;
      phaseCos = nextCos;
    }
  }

  vec3 normalizedClouds = clouds / CLOUD_NORMALIZATION;
  vec3 cloudLight = normalizedClouds * normalizedClouds;
  // Retain the luminous convergence, with only gentle central attenuation.
  float coreMask = mix(.85, 1., smoothstep(.035, .25, radius));
  return cloudLight * params.cloudEmission * coreMask
    + halo * haloMask * params.haloEmission;
}

vec3 finishLight(vec3 light, vec2 screen, float radius) {
  // Screen-relative falloff also covers the corners of ultrawide viewports.
  float edge = smoothstep(.85, 1.42, length(screen));
  light *= MANDALA_EXPOSURE * mix(1., .88, edge);
  // Compress the TOTAL light once, preserving RGB ratios. Adding the halo
  // after tone mapping used to clip channels at the center and bright edges.
  float peak = max(light.r, max(light.g, light.b));
  // Leave shadows and midtones intact; roll off only bright highlights.
  const float shoulder = .48;
  float headroom = HIGHLIGHT_CEILING - shoulder;
  float mappedPeak = peak <= shoulder ? peak
    : shoulder + headroom * (1. - exp(-(peak - shoulder) / headroom));
  // Saturate the colors while keeping the mapped highlight peak fixed.
  vec3 hue = light / max(peak, .00001);
  vec3 petalColor = pow(hue, vec3(1.28));
  // A pale core fades into saturated petals at a fixed screen-space radius.
  float coreHaze = .11 * (1. - smoothstep(.02, .21, radius));
  return mappedPeak * mix(petalColor, vec3(1.), coreHaze);
}

// Fold the viewing plane into mirrored sectors before evaluating the nebula.
const float MIN_PETALS = 4.;
const float MAX_PETALS = 12.;
const float TAU = 6.28318530718;
float mirrorAngle(float azimuth, float petals) {
  float sector = TAU / petals;
  return abs(mod(azimuth + sector * .5, sector) - sector * .5);
}

float foldedAngle(vec2 uv, float radius, float time, out float accent) {
  float azimuth = radius > .00001 ? atan(uv.y, uv.x) : 0.;
  azimuth -= time * .08;
  if (hasOption(2)) azimuth += radius * radius * (3.6 + 1.4 * iControls.y);
  float bass = clamp(iControls.x, 0., 1.);
  float petals = mix(MIN_PETALS, MAX_PETALS, smoothstep(.05, .65, bass));
  if (hasOption(1)) petals = 10.;
  if (hasOption(2)) petals = 8.;
  if (hasOption(3)) petals = 12.;
  if (hasOption(4)) petals = 6.;
  float lower = floor(petals);
  float blend = smoothstep(0., 1., fract(petals));
  // Integer harmonics keep the two sides of the angular seam identical.
  accent=mix(cos(floor(lower*.5)*azimuth),cos(floor((lower+1.)*.5)*azimuth),blend);
  // Blend two seamless folds before sampling the clouds, with one render pass.
  return mix(mirrorAngle(azimuth, lower),
    mirrorAngle(azimuth, min(lower + 1., MAX_PETALS)), blend);
}

vec2 mandalaCoordinates(float radius, float mirrored, float time) {
  float bass = clamp(iControls.x, 0., 1.);
  // Bass opens the petals; mids bend the radial flow, using slow envelopes.
  float breath = 1. - .12 * bass;
  float radialFlow = radius * breath
    + .022 * sin(radius * 13. - time * .5) * smoothstep(0., .2, radius);
  float orientation = .65 + .18 * sin(time * .13)
    + .16 * clamp(iControls.y, 0., 1.);
  vec2 folded = radialFlow * vec2(cos(mirrored + orientation), sin(mirrored + orientation));
  // Drift through different cloud regions without moving the symmetry center.
  folded += vec2(.14 * sin(time * .17), .12 * cos(time * .11));
  return folded;
}

vec3 sampleMandala(float radius, float angle, float time, Parameters params) {
  if (iFieldPass == 2) {
    vec2 field = (radius * iResolution.y * iFieldScale) * vec2(cos(angle), sin(angle));
    return texture(iField, (field + 2.) / iFieldSize).rgb;
  }
  return integrateNebula(mandalaCoordinates(radius, angle, time), time, params);
}

void mainImage(out vec4 color, vec2 pixel) {
  vec2 uv = (pixel - .5 * iResolution.xy) / iResolution.y;
  vec2 screen = pixel / iResolution.xy * 2. - 1.;
  Parameters params = musicalParameters();
  float time = iTime * .15;
  if (iFieldPass == 1) {
    // Rasterize only the canonical wedge. Two pixels of padding keep
    // bilinear reads valid at the mirrored seams and the outer boundary.
    vec2 field = pixel - 2.;
    float fieldRadius = length(field);
    float maxFieldRadius = .5 * length(iResolution.xy) * iFieldScale;
    if (field.y > field.x + 3. || fieldRadius > maxFieldRadius + 2.) {
      color = vec4(0.);
      return;
    }
    float angle = fieldRadius > .00001 ? atan(field.y, field.x) : 0.;
    vec2 folded = mandalaCoordinates(fieldRadius / (iResolution.y * iFieldScale), angle, time);
    color = vec4(integrateNebula(folded, time, params), 1.);
    return;
  }
  if(hasOption(5)){
    float cycle=iTime/14.,phase=fract(cycle);
    float depth=smoothstep(.12,.56,phase)*(1.-smoothstep(.60,.84,phase));
    float branch=floor(cycle)+smoothstep(.84,1.,phase);
    uv=uv*exp(-3.5*depth)+.13*vec2(cos(branch*2.44),sin(branch*1.91));
  }
  float radius = length(uv);
  radius/=1.+.24*iLook.y;
  float screenRadius = radius;
  float accent;
  float angle = foldedAngle(uv, radius, time, accent);
  angle += .23*iLook.z*radius*smoothstep(0.,.19,angle);
  if ((int(iLook.x)&15)!=0) angle = min(TAU / 8., angle);
  float crown = 0.;
  if (hasOption(1)) {
    crown = smoothstep(.18,.29,radius) * (1. - smoothstep(.47,.58,radius));
    // Remap the middle crown even on the single-pass fallback.
    radius = mix(radius, .51 - radius * .67, crown * .45);
    angle = mix(angle, TAU / 8. - angle, crown * .72);
  }
  vec3 light = sampleMandala(radius, angle, time, params);
  if (hasOption(1)) {
    if (iFieldPass == 2) {
      vec3 echo = sampleMandala(radius * .83, TAU / 8. - angle, time, params);
      light = mix(light, echo * vec3(.58,.82,1.13), crown * (.27 + .19 * iLightBands.z));
    }
    float hatch = .5+.5*cos(screenRadius*210.+angle*21.+4.*sin(angle*32.));
    light *= mix(vec3(1.),vec3(.71,.92,1.19)*(.58+.48*hatch),crown);
  }
  // Light travels through the folded cloud, following its internal relief.
  float distanceToFront = screenRadius - iFront.x + .025*cos(24.*angle);
  float rim = max(0.,1.-abs(distanceToFront)*10.);
  float reveal = rim*rim*(3.-2.*rim)*max(0.,accent*iFront.y);
  light*=1.+.19*iPetalAccent*accent*smoothstep(.08,.32,screenRadius);
  light+=light.bgr*vec3(.28,.40,.51)*reveal;
  // Interference follows the mirrored sector angle, not screen position.
  vec3 pearl=.5+.5*cos(vec3(.1,2.2,4.3)+screenRadius*15.+cos(angle*16.)*2.);
  light*=1.+(pearl-.5)*(.28+.14*iPetalAccent)*smoothstep(.07,.26,screenRadius);
  float sectorEdge=1.-smoothstep(.004,.028,angle);
  light*=1.-sectorEdge*smoothstep(.06,.24,screenRadius)*(hasOption(1)?.57:.31);
  if(hasOption(3))light=pow(max(light,vec3(0.)),vec3(1.13))*1.46;
  if(hasOption(4)){
    float cavity=exp(-screenRadius*screenRadius*16.);
    float ridge=.5+.5*cos(29.*screenRadius+2.*sin(angle*31.));
    light*=mix(vec3(.48,.69,1.06),vec3(1.01,.85,.73),ridge)*(.52+.59*(1.-cavity));
    if(iFieldPass==2)light+=sampleMandala(radius*.61,angle*.71,time,params)*vec3(.29,.44,.72)*cavity*.40;
  }
  color = vec4(finishLight(light, screen, screenRadius), 1.);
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
  const lightBands = gl.getUniformLocation(program, 'iLightBands');
  const controls = gl.getUniformLocation(program, 'iControls');
  const quality = gl.getUniformLocation(program, 'iQuality');
  const field = gl.getExtension('EXT_color_buffer_float') ? {
    texture:gl.createTexture(), framebuffer:gl.createFramebuffer(),
    maxSize:gl.getParameter(gl.MAX_TEXTURE_SIZE), width:0, height:0, ready:false,
  } : null;
  if (field) {
    gl.bindTexture(gl.TEXTURE_2D, field.texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  const fieldPass = gl.getUniformLocation(program, 'iFieldPass');
  const fieldSize = gl.getUniformLocation(program, 'iFieldSize');
  const fieldScaleUniform = gl.getUniformLocation(program, 'iFieldScale');
  s.surface = {
    canvas, gl, program, resolution, time, bands, lightBands, controls, quality,
    field, fieldPass, fieldSize, fieldScaleUniform,
  };
  s.dispose = () => {
    canvas.remove();
    if (field) {
      gl.deleteTexture(field.texture);
      gl.deleteFramebuffer(field.framebuffer);
    }
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
// Presentation and audio plumbing. Keep musical timing in the common clock.
const {
  canvas, gl, program, resolution, time, lightBands, controls, quality,
  field, fieldPass, fieldSize, fieldScaleUniform,
} = s.surface;
const scale = a.shaderScale ?? 1;
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;

gl.viewport(0, 0, width, height);
gl.useProgram(program);
gl.uniform3f(resolution, width, height, 1);
gl.uniform1f(time, a.time || 0);
const tier = a.shaderTier ?? 3;
gl.uniform1i(quality, tier);

const audio = window.avsShaderUniforms(a, s, s.surface);
// Use unscaled analysis time for both envelopes. Geometry changes more
// slowly than light so a beat can register without pulling the petals around.
const dt = Math.max(0, Math.min(.1, a.analysisDt ?? a.dt ?? 1 / 60));
const now = a.time || 0;
if (!s.shapeBands || now < s.shapeTime) {
  s.shapeBands = [0, 0, 0];
  s.lightBands = [0, 0, 0];
  s.accent=0;s.cooldown=0;s.side=1;
}
const shapeResponse = 1 - Math.exp(-dt / 1.05);
const lightAttack = 1 - Math.exp(-dt / .18);
const lightRelease = 1 - Math.exp(-dt / .32);
for (let band = 0; band < 3; band++) {
  s.shapeBands[band] += (audio.body[band] - s.shapeBands[band]) * shapeResponse;
  const lightDelta = audio.body[band] - s.lightBands[band];
  s.lightBands[band] += lightDelta * (lightDelta > 0 ? lightAttack : lightRelease);
}
s.cooldown=Math.max(0,s.cooldown-dt);
s.accent*=Math.exp(-dt/.24);
s.front=(s.front??2)+dt*1.42;
const hit=Math.min(1,(a.rhythm?.onset??0)*.7+audio.attack[1]*.8);
if(!s.cooldown && hit>.34 && audio.attack[1]>.16 && !a.reducedMotion){
  s.side*=-1;
  s.accent=s.side*hit;
  s.front=.08;s.frontStrength=s.accent;
  s.cooldown=.30;
}
s.petalAccent??=gl.getUniformLocation(program,'iPetalAccent');
gl.uniform1f(s.petalAccent,s.accent);
s.frontLocation??=gl.getUniformLocation(program,'iFront');
gl.uniform2f(s.frontLocation,s.front,a.reducedMotion?0:(s.frontStrength??0)*Math.max(0,1-s.front));
s.shapeTime = now;
gl.uniform3fv(controls, s.shapeBands);
gl.uniform3fv(lightBands, s.lightBands);

// Lower tiers reuse each expensive field sample over more screen pixels.
const fieldScale = tier >= 2 ? 1 : (tier === 1 ? .8 : 2 / 3);
const fieldRadius = Math.hypot(width, height) * .5 * fieldScale;
const radialSamples = Math.ceil(fieldRadius) + 4;
const angularSamples = Math.ceil(fieldRadius * Math.SQRT1_2) + 4;
if (field && Math.max(radialSamples,angularSamples)<=field.maxSize && radialSamples*angularSamples<width*height*.8) {
  gl.bindFramebuffer(gl.FRAMEBUFFER,field.framebuffer);
  if (radialSamples!==field.width || angularSamples!==field.height) {
    field.width=radialSamples;
    field.height=angularSamples;
    gl.bindTexture(gl.TEXTURE_2D,field.texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,field.width,field.height,0,gl.RGBA,gl.HALF_FLOAT,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,field.texture,0);
    field.ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  }
  gl.bindTexture(gl.TEXTURE_2D,null);
  if (field.ready) {
    gl.viewport(0,0,field.width,field.height);
    gl.uniform2f(fieldSize,field.width,field.height);
    gl.uniform1f(fieldScaleUniform, fieldScale);
    gl.uniform1i(fieldPass,1);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,width,height);
  gl.uniform1i(fieldPass,field.ready?2:0);
  if (field.ready) gl.bindTexture(gl.TEXTURE_2D,field.texture);
} else gl.uniform1i(fieldPass,0);
gl.drawArrays(gl.TRIANGLES, 0, 3);
gl.bindTexture(gl.TEXTURE_2D,null);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
