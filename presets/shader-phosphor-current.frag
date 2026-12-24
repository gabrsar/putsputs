#version 300 es
precision highp float;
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
  p -= orbitDrift * vec2(.19 * sin(t * .16), .12 * cos(t * .21));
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
  float track = rings - t * .77 + bend * (1. + audio.y * 1.8) + .5;
  if (hasOption(1)) track = r * 5.2 - t * .78 - a / 6.2831853 + bend;
  track += compression * (.24 + .36 * audio.x);
  float density=hasOption(4)?4.:hasOption(3)?3.:hasOption(2)?2.:(hasOption(1)?1.:0.);
  float lane = a / 6.2831853 * (113.+density*11.) + 7. * log(1. + r) + 2. * sin(r * 4. - t * .45);
  float row = floor(track);
  float laneOffset = fract(lane + .5 * mod(row, 2.) + .5) - .5;
  vec2 cell = vec2(track - row - .5, laneOffset);
  vec2 dotPosition = cell * vec2(3.7 - audio.x * .8 + .30 * compression, 2.55-.85*iLook.w);
  float dotDistanceSq = dot(dotPosition, dotPosition);
  const float dotRadius = .77;
  // Convert the squared-distance derivative to distance at the dot edge.
  float edge = clamp(fwidth(dotDistanceSq) * (.72 / (2. * dotRadius)), .02, .34);
  vec2 edgeRadii = vec2(dotRadius - edge, dotRadius + edge);
  vec2 edgeLimits = edgeRadii * edgeRadii;
  float core = 1. - smoothstep(edgeLimits.x, edgeLimits.y, dotDistanceSq);
  float halo = exp(-dotDistanceSq * 2.4);
  float crestWave = .5 + .5 * cos(a * 3. + r * 6. - t * .64);
  float crest = crestWave * crestWave * crestWave;
  if (hasOption(1)) crest = .5 + .5 * cos(a - r * 8.17 + t * 1.23);
  vec3 ink = mix(vec3(.09,.34,.68), vec3(.36,.92,.77), crest);
  float amberWave = .5 + .5 * cos(row * .96 + a * 2.);
  float amberSquared = amberWave * amberWave;
  float amberFourth = amberSquared * amberSquared;
  float amber = amberFourth * amberFourth * amberWave;
  ink = mix(ink, vec3(1.,.48,.21), amber * .72);
  float visibility = smoothstep(.075,.23,r) * (1. - smoothstep(1.15,2.25,r) * .68);
  // Keep the immediate treble hit on the dot and let its edge decay separately.
  float afterlight = max(0.,iBands.z-audio.z);
  vec3 glow = ink * (core * (.44 + .41 * crest + .28 * audio.z)
    + halo * (.27 + .14 * afterlight)) * visibility;
  // A subpixel triad fades into white when the dot is too small to resolve.
  float coverage=1.-smoothstep(.045,.18,length(fwidth(cell)));
  vec3 triad=cos(cell.x*13.+vec3(0.,2.0944,4.1888));
  glow*=1.+triad*coverage*.16;
  glow+=ink.zxy*afterlight*halo*visibility*.12;
  color = vec4(vec3(.007,.011,.028) + glow, 1.);
}
