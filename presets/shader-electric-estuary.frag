#version 300 es
precision highp float;
uniform vec4 iLook;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform float relief; // @slider 0 1.5 0.05 0.8
out vec4 color;

float gridLine(float coordinate, float footprint) {
  float distanceToEdge = abs(fract(coordinate + .5) - .5);
  float pixel = max(footprint, .001);
  return (1. - smoothstep(.3, 1.25, distanceToEdge / pixel))
    * (1. - smoothstep(.28, .7, pixel));
}

void main() {
  vec2 p = (2. * gl_FragCoord.xy - iResolution.xy) / iResolution.y;
  float t = iTime;
  if(iLook.x==1.) p.y+=.29*p.x*p.x;
  if(iLook.x==2.) p.y+=.21*sin(p.x*5.);
  if(iLook.x==3.) p.y+=.45*abs(p.x);
  if(iLook.x==4.) p=vec2(p.y,p.x);
  float horizon = -.12 + .14 * sin(p.x * 1.1 + t * .23) + p.x * .11;
  float bankDistance = p.y - horizon;
  float side = sign(bankDistance);
  float water = .074 + .025 * sin(p.x * 2.3 + t * .4);
  water+=.12*iLook.y+.06*iLook.z*sin(7.*p.x);
  float shoreDistance = abs(bankDistance) - water;
  float height = max(shoreDistance, .012);
  float z = 2.5 / (height + .105);
  float x = (p.x + .29 * sin(z * .23 + t * .3 + side)) * z;
  float bass = textureLod(iAudio, vec2(.005,.5), 0.).r;
  float mids = textureLod(iAudio, vec2(.08,.5), 0.).r;
  float treble = textureLod(iAudio, vec2(.29,.5), 0.).r;
  vec2 q = vec2(x * 1.9, z * .92 + t * .82);
  q += relief * vec2(.74 * sin(q.y * .46 + q.x * .48 + side),
                     (1.1 + bass * .85) * sin(q.x * .43 - q.y * .55)) * (.64 + .36 * sin(q.y * .27));
  vec2 dx = dFdx(q), dy = dFdy(q);
  vec2 footprint = abs(dx) + abs(dy);
  float diagonalFootprint = abs(dx.x + dx.y) + abs(dy.x + dy.y);
  float crossA = gridLine(q.x, footprint.x), crossB = gridLine(q.y, footprint.y);
  float diagonal = gridLine(q.x + q.y, diagonalFootprint);
  float mesh = max(max(crossA, crossB), diagonal * (.55+.45*iLook.w));
  float node = crossA * crossB;
  float pulse = .5 + .5 * sin(q.x * .35 - q.y * .44 + t * .69);
  float pulseSquared = pulse * pulse;
  float current = pulseSquared * pulseSquared;
  vec3 bank = mix(vec3(.19,.08,.51), vec3(.16,.78,.84), .45 + side * .35);
  vec3 seam = mix(bank, vec3(1.,.45,.30), current * .78);
  float fog = smoothstep(0., .16, shoreDistance) * exp(-.029 * z);
  vec3 light = seam * (mesh * (.33 + .51 * current + .18 * mids) + node * (.35 + .45 * treble)) * fog;
  float shore = exp(-abs(shoreDistance) * 19.) * (.045 + .12 * current);
  color = vec4(vec3(.014,.009,.041) + light + bank * shore, 1.);
}
