#version 300 es
precision highp float;
uniform float phosphorOrbitX; // @slider -1.6 1.6 0.01 0.19
uniform float phosphorOrbitY; // @slider -1.6 1.6 0.01 0.12
uniform float phosphorOrbitRateX; // @slider -4 4 0.01 0.16
uniform float phosphorOrbitRateY; // @slider -4 4 0.01 0.21
uniform float phosphorRingSpeed; // @slider -8 8 0.1 0.77
uniform float phosphorSpiralSpeed; // @slider -8 8 0.1 0.78
uniform float phosphorCrestFreq; // @slider -24 40 0.1 6
uniform float phosphorCrestSpeed; // @slider -8 8 0.1 0.64
uniform float phosphorHalo; // @slider -8.5 14.7 0.1 2.4
uniform float phosphorAfterlight; // @slider -0.9 1.5 0.01 0.12
uniform float phosphorDotRadius; // @slider 0.001 2.9 0.01 0.77
uniform float phosphorBaseInkR; // @slider -1.5 2.5 0.01 0.09
uniform float phosphorBaseInkG; // @slider -1.5 2.5 0.01 0.34
uniform float phosphorBaseInkB; // @slider -1.5 2.5 0.01 0.68
uniform float phosphorCrestInkR; // @slider -1.5 2.5 0.01 0.36
uniform float phosphorCrestInkG; // @slider -1.5 2.5 0.01 0.92
uniform float phosphorCrestInkB; // @slider -1.5 2.5 0.01 0.77
uniform float phosphorAmberInkR; // @slider -1.5 2.5 0.01 1
uniform float phosphorAmberInkG; // @slider -1.5 2.5 0.01 0.48
uniform float phosphorAmberInkB; // @slider -1.5 2.5 0.01 0.21
uniform float phosphorBackgroundR; // @slider -1.5 2.5 0.01 0.007
uniform float phosphorBackgroundG; // @slider -1.5 2.5 0.01 0.011
uniform float phosphorBackgroundB; // @slider -1.5 2.5 0.01 0.028
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform vec3 iResolution;
uniform vec3 iBands;
uniform float iTime;
uniform sampler2D iAudio;
uniform float depth; // @slider 0 1 0.01 0.72
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float orbitDrift; // @slider 0 3 0.05 1
uniform float orbitStretch; // @slider 0.5 2.5 0.01 1.21
out vec4 color;

float band(float hz) {
  return texture(iAudio, vec2(hz, .5)).r;
}

void main() {
  vec2 p = (gl_FragCoord.xy * 2. - iResolution.xy) / iResolution.y;
  p /= sceneZoom;
  float t = iTime;
  vec3 audio = vec3(band(.004), band(.042), band(.28));
  // Soften peaks while retaining the response to quieter passages.
  audio *= 1. - .45 * audio;
  p -= orbitDrift * vec2(phosphorOrbitX * sin(t * phosphorOrbitRateX), phosphorOrbitY * cos(t * phosphorOrbitRateY));
  p.y *= orbitStretch;
  float r = max(length(p), .001);
  float a = atan(p.y, p.x);
  if(hasOption(2)) r*=1.+(.15+.13*iLook.z)*cos(6.*a);
  if(hasOption(3)) r=max(abs(p.x),abs(p.y));
  if(hasOption(4)) r=abs(p.x)+abs(p.y);
  r/=(1.+.19*iLook.y);
  float bend = .12 * sin(3. * a + t * .55 + r * 3.);
  float rings = mix(r * 10., log(1. + r * 10.) * 7., depth);
  float compression = sin(r * 9. - t * .73) * exp(-r * 1.64);
  float track = rings - t * phosphorRingSpeed + bend * (1. + audio.y * 1.8) + .5;
  if (hasOption(1)) track = r * 5.2 - t * phosphorSpiralSpeed - a / 6.2831853 + bend;
  track += compression * (.24 + .36 * audio.x);
  float density=hasOption(4)?4.:hasOption(3)?3.:hasOption(2)?2.:(hasOption(1)?1.:0.);
  float lane = a / 6.2831853 * (113.+density*11.) + 7. * log(1. + r) + 2. * sin(r * 4. - t * .45);
  float row = floor(track);
  float laneOffset = fract(lane + .5 * mod(row, 2.) + .5) - .5;
  vec2 cell = vec2(track - row - .5, laneOffset);
  vec2 dotPosition = cell * vec2(3.7 - audio.x * .8 + .30 * compression, 2.55-.85*iLook.w);
  float dotDistanceSq = dot(dotPosition, dotPosition);
  float dotRadius = phosphorDotRadius;
  // Convert the squared-distance derivative to distance at the dot edge.
  float edge = clamp(fwidth(dotDistanceSq) * (.72 / (2. * dotRadius)), .02, .34);
  vec2 edgeRadii = vec2(max(0., dotRadius - edge), dotRadius + edge);
  vec2 edgeLimits = edgeRadii * edgeRadii;
  // An unresolved spot contributes its coverage, including at very small radii.
  float coverageRatio = min(1., dotRadius / edge);
  float core = (1. - smoothstep(edgeLimits.x, edgeLimits.y, dotDistanceSq)) * coverageRatio * coverageRatio;
  float halo = exp(-dotDistanceSq * phosphorHalo);
  float crestWave = .5 + .5 * cos(a * 3. + r * phosphorCrestFreq - t * phosphorCrestSpeed);
  float crest = crestWave * crestWave * crestWave;
  if (hasOption(1)) crest = .5 + .5 * cos(a - r * 8.17 + t * 1.23);
  vec3 ink = mix(vec3(phosphorBaseInkR,phosphorBaseInkG,phosphorBaseInkB), vec3(phosphorCrestInkR,phosphorCrestInkG,phosphorCrestInkB), crest);
  float amberWave = .5 + .5 * cos(row * .96 + a * 2.);
  float amberSquared = amberWave * amberWave;
  float amberFourth = amberSquared * amberSquared;
  float amber = amberFourth * amberFourth * amberWave;
  ink = mix(ink, vec3(phosphorAmberInkR,phosphorAmberInkG,phosphorAmberInkB), amber * .72);
  float visibility = smoothstep(.075,.23,r) * (1. - smoothstep(1.15,2.25,r) * .68);
  // Keep the immediate treble hit on the dot and let its edge decay separately.
  float afterlight = max(0.,iBands.z-audio.z);
  vec3 glow = ink * (core * (.44 + .41 * crest + .28 * audio.z)
    + halo * (.27 + .14 * afterlight)) * visibility;
  // A subpixel triad fades into white when the dot is too small to resolve.
  float coverage=1.-smoothstep(.045,.18,length(fwidth(cell)));
  vec3 triad=cos(cell.x*13.+vec3(0.,2.0944,4.1888));
  glow*=1.+triad*coverage*.16;
  glow+=ink.zxy*afterlight*halo*visibility*phosphorAfterlight;
  color = vec4(vec3(phosphorBackgroundR,phosphorBackgroundG,phosphorBackgroundB) + glow, 1.);
}
