#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform float depth; // @slider 0 1 0.01 0.72
out vec4 color;

float band(float hz) {
  return texture(iAudio, vec2(hz, .5)).r;
}

void main() {
  vec2 p = (gl_FragCoord.xy * 2. - iResolution.xy) / iResolution.y;
  float t = iTime;
  float bass = band(.004), mids = band(.042), treble = band(.28);
  p -= vec2(.19 * sin(t * .16), .12 * cos(t * .21));
  p.y *= 1.21;
  float r = max(length(p), .001);
  float a = atan(p.y, p.x);
  float bend = .12 * sin(3. * a + t * .55 + r * 3.);
  float rings = mix(r * 10., log(1. + r * 10.) * 7., depth);
  float track = rings - t * .77 + bend * (1. + mids * 1.8);
  float lane = a / 6.2831853 * 113. + 7. * log(1. + r) + 2. * sin(r * 4. - t * .45);
  float row = floor(track + .5);
  float laneOffset = fract(lane + .5 * mod(row, 2.) + .5) - .5;
  vec2 cell = vec2(fract(track + .5) - .5, laneOffset);
  float dotShape = length(cell * vec2(3.7 - bass * .8, 2.55));
  float edge = max(.02, min(.34, fwidth(dotShape) * .72));
  float core = 1. - smoothstep(.77 - edge, .77 + edge, dotShape);
  float halo = exp(-dotShape * dotShape * 2.4);
  float crest = pow(.5 + .5 * cos(a * 3. + r * 6. - t * .64), 3.);
  vec3 ink = mix(vec3(.09,.34,.68), vec3(.36,.92,.77), crest);
  ink = mix(ink, vec3(1.,.48,.21), pow(.5 + .5 * cos(row * .96 + a * 2.), 9.) * .72);
  float visibility = smoothstep(.075,.23,r) * (1. - smoothstep(1.15,2.25,r) * .68);
  vec3 glow = ink * (core * (.44 + .41 * crest + .34 * treble) + halo * .27) * visibility;
  color = vec4(vec3(.007,.011,.028) + glow, 1.);
}
