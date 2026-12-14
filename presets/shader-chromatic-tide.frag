#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform float pigment; // @slider 0 1 0.01 0.73
out vec4 color;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 p = (2. * gl_FragCoord.xy - iResolution.xy) / iResolution.y;
  float bass = texture(iAudio, vec2(.004,.5)).r;
  float mids = texture(iAudio, vec2(.053,.5)).r;
  float treble = texture(iAudio, vec2(.26,.5)).r;
  float t = iTime * .23;
  float river = p.y + .43 * sin(1.35 * p.x + t)
    + (.16 + .16 * mids) * sin(p.x * 3.15 - p.y * 2.4 - t * .83);
  river += .1 * sin(p.x * 2.6 + p.y * 5.1 + t) + bass * .13;
  float folds = river * 7. + .38 * sin(p.x * 6. - river * 7. + t);
  float layer = floor(folds);
  float fibers = sin(p.x * 2. + river * 154. + 1.5 * sin(p.x * 11. + t));
  float grain = hash(floor(gl_FragCoord.xy * max(1., 1. / iResolution.z)));
  float blend = smoothstep(-.68,.81,river);
  vec3 cool = mix(vec3(.078,.055,.39), vec3(.24,.46,.86), .54 + .46 * cos(layer * 1.06 + t));
  vec3 warm = mix(vec3(.54,.09,.21), vec3(1.,.58,.21), .5 + .5 * sin(layer * .83 + t));
  vec3 paint = mix(cool, warm, blend);
  float boundary = abs(fract(folds + .5) - .5);
  float sheen = exp(-boundary * 19.) * (.09 + .23 * treble);
  float ink = .86 + pigment * (.058 * fibers + .12 * (grain - .5));
  vec2 dustCell = p * 54.;
  vec2 dustId = floor(dustCell);
  vec2 jitter = vec2(hash(dustId), hash(dustId + 61.)) * .56 + .22;
  float dust = (1. - smoothstep(.035,.13,length(fract(dustCell) - jitter)))
    * step(.89, hash(dustId + 12.)) * (.13 + treble * .52);
  color = vec4(paint * ink + mix(paint, vec3(1.,.86,.68),.36) * sheen + dust, 1.);
}
