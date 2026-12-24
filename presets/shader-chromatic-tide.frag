#version 300 es
precision highp float;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform float pigment; // @slider 0 1 0.01 0.73
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float tideBend; // @slider 0 3 0.05 1
out vec4 color;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 p = (2. * gl_FragCoord.xy - iResolution.xy) / iResolution.y;
  p /= sceneZoom;
  if(hasOption(1)) p.y+=.42*p.x*p.x;
  if(hasOption(2)) {
    float r = length(p);
    float twist = 2.55 * log(1. + 3. * r) - iTime * .12;
    p = mat2(cos(twist), sin(twist), -sin(twist), cos(twist)) * p;
  }
  if(hasOption(3)) p=vec2(p.y,p.x);
  if(hasOption(4)) p=vec2(abs(p.x),abs(p.y))-.5;
  float bass = textureLod(iAudio, vec2(.004,.5), 0.).r;
  float mids = textureLod(iAudio, vec2(.053,.5), 0.).r;
  float treble = textureLod(iAudio, vec2(.26,.5), 0.).r;
  p.y+=tideBend*(.22*iLook.y+.13*iLook.z*sin(6.*p.x)+.045*iLook.w*sin(23.*p.x));
  float t = iTime * .23;
  float crossCurrent = sin(p.y * 4.2 - t * .91);
  p.x += (.036 + .052 * mids) * crossCurrent;
  float river = p.y + .43 * sin(1.35 * p.x + t)
    + (.16 + .07 * mids) * sin(p.x * 3.15 - p.y * 2.4 - t * .83);
  river += .1 * sin(p.x * 2.6 + p.y * 5.1 + t) + bass * .055;
  float foldBend = sin(p.x * 6. - river * 7. + t);
  float folds = river * 7. + (.38 + .08 * crossCurrent) * foldBend;
  float seam = fract(folds + .5) - .5;
  float footprint = fwidth(folds);
  float edge = clamp(.55*footprint,.07,.48);
  float layer = floor(folds + .5) + smoothstep(-edge,edge,seam) - 1.;
  float phase = p.x * 2. + river * 154. + 1.5 * sin(p.x * 11. + t);
  float fibers = sin(phase)*(1.-smoothstep(1.2,3.14,fwidth(phase)));
  float grain = hash(floor(gl_FragCoord.xy * max(1., 1. / iResolution.z)));
  float blend = smoothstep(-.68,.81,river);
  vec3 cool = mix(vec3(.078,.055,.39), vec3(.24,.46,.86), .54 + .46 * cos(layer * 1.06 + t));
  vec3 warm = mix(vec3(.54,.09,.21), vec3(1.,.58,.21), .5 + .5 * sin(layer * .83 + t));
  vec3 paint = mix(cool, warm, blend);
  // Pigment gathers on one side of each fold. Fade it before the seam aliases.
  float deposit = (1.-smoothstep(.03,.19,abs(seam+.12-.045*foldBend)))
    *(1.-smoothstep(.12,.55,footprint));
  paint *= 1.-pigment*deposit*(.10+.14*iLook.z+.07*mids);
  float sheen = exp(-abs(seam) * 19.) * (.09 + .11 * treble);
  // A pearly fringe follows the local slope of each folded sheet.
  vec2 slope=vec2(dFdx(river),dFdy(river))*iResolution.y;
  float incidence=inversesqrt(1.+dot(slope,slope)*.12);
  vec3 film=.5+.5*cos(vec3(13.,16.,19.)*incidence+river*4.);
  paint+=film*(.055+.12*deposit)*(1.-incidence)*pigment;
  paint*=1.+(film-.5)*(.12+.28*deposit)*pigment;
  float ink = .86 + pigment * (.058 * fibers + .12 * (grain - .5));

  vec2 dustCell = p * 54.;
  vec2 dustId = floor(dustCell);
  float dust = 0.;
  float dustWidth=clamp(.55*length(fwidth(dustCell)),.048,.21);
  // All fragments in a dust cell share the same occupancy.
  if (hash(dustId + 12.) >= .89) {
    vec2 jitter = vec2(hash(dustId), hash(dustId + 61.)) * .56 + .22;
    dust = (1. - smoothstep(.083-dustWidth,.083+dustWidth,length(fract(dustCell) - jitter)))
      * (.13 + treble * .2) * min(1.,.11/dustWidth);
  }
  color = vec4(paint * ink + mix(paint, vec3(1.,.86,.68),.36) * sheen + dust, 1.);
}
