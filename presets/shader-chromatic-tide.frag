#version 300 es
precision highp float;
uniform float tideFlowSpeed; // @slider -3.2 3.2 0.01 0.23
uniform float tideCrossFreq; // @slider -15 25 0.1 4.2
uniform float tideCrossSpeed; // @slider -12 12 0.1 0.91
uniform float tideCrossDepth; // @slider -0.6 0.6 0.001 0.036
uniform float tideCrossAudio; // @slider -0.8 0.8 0.01 0.052
uniform float tideSwellAmp; // @slider -3.2 3.2 0.01 0.43
uniform float tideSwellFrequency; // @slider -7.5 12.5 0.1 1.35
uniform float tideFoldDensity; // @slider -20 36 0.1 7
uniform float tideFiberFrequency; // @slider -325 675 0.1 154
uniform float tideDustDensity; // @slider -125 235 0.1 54
uniform float tideSheenFalloff; // @slider -70 122 0.1 19
uniform float tideCoolShadowR; // @slider -1.5 2.5 0.01 0.078
uniform float tideCoolShadowG; // @slider -1.5 2.5 0.01 0.055
uniform float tideCoolShadowB; // @slider -1.5 2.5 0.01 0.39
uniform float tideCoolCrestR; // @slider -1.5 2.5 0.01 0.24
uniform float tideCoolCrestG; // @slider -1.5 2.5 0.01 0.46
uniform float tideCoolCrestB; // @slider -1.5 2.5 0.01 0.86
uniform float tideWarmShadowR; // @slider -1.5 2.5 0.01 0.54
uniform float tideWarmShadowG; // @slider -1.5 2.5 0.01 0.09
uniform float tideWarmShadowB; // @slider -1.5 2.5 0.01 0.21
uniform float tideWarmCrestR; // @slider -1.5 2.5 0.01 1
uniform float tideWarmCrestG; // @slider -1.5 2.5 0.01 0.58
uniform float tideWarmCrestB; // @slider -1.5 2.5 0.01 0.21
uniform float tidePearlR; // @slider -1.5 2.5 0.01 1
uniform float tidePearlG; // @slider -1.5 2.5 0.01 0.86
uniform float tidePearlB; // @slider -1.5 2.5 0.01 0.68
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
  float t = iTime * tideFlowSpeed;
  float crossCurrent = sin(p.y * tideCrossFreq - t * tideCrossSpeed);
  p.x += (tideCrossDepth + tideCrossAudio * mids) * crossCurrent;
  float river = p.y + tideSwellAmp * sin(tideSwellFrequency * p.x + t)
    + (.16 + .07 * mids) * sin(p.x * 3.15 - p.y * 2.4 - t * .83);
  river += .1 * sin(p.x * 2.6 + p.y * 5.1 + t) + bass * .055;
  float foldBend = sin(p.x * 6. - river * tideFoldDensity + t);
  float folds = river * tideFoldDensity + (.38 + .08 * crossCurrent) * foldBend;
  float seam = fract(folds + .5) - .5;
  float footprint = fwidth(folds);
  float edge = clamp(.55*footprint,.07,.48);
  float layer = floor(folds + .5) + smoothstep(-edge,edge,seam) - 1.;
  float phase = p.x * 2. + river * tideFiberFrequency + 1.5 * sin(p.x * 11. + t);
  float fibers = sin(phase)*(1.-smoothstep(1.2,3.14,fwidth(phase)));
  float grain = hash(floor(gl_FragCoord.xy * max(1., 1. / iResolution.z)));
  float blend = smoothstep(-.68,.81,river);
  vec3 cool = mix(vec3(tideCoolShadowR,tideCoolShadowG,tideCoolShadowB), vec3(tideCoolCrestR,tideCoolCrestG,tideCoolCrestB), .54 + .46 * cos(layer * 1.06 + t));
  vec3 warm = mix(vec3(tideWarmShadowR,tideWarmShadowG,tideWarmShadowB), vec3(tideWarmCrestR,tideWarmCrestG,tideWarmCrestB), .5 + .5 * sin(layer * .83 + t));
  vec3 paint = mix(cool, warm, blend);
  // Pigment gathers on one side of each fold. Fade it before the seam aliases.
  float deposit = (1.-smoothstep(.03,.19,abs(seam+.12-.045*foldBend)))
    *(1.-smoothstep(.12,.55,footprint));
  paint *= 1.-pigment*deposit*(.10+.14*iLook.z+.07*mids);
  float sheen = exp(-abs(seam) * tideSheenFalloff) * (.09 + .11 * treble);
  // A pearly fringe follows the local slope of each folded sheet.
  vec2 slope=vec2(dFdx(river),dFdy(river))*iResolution.y;
  float incidence=inversesqrt(1.+dot(slope,slope)*.12);
  vec3 film=.5+.5*cos(vec3(13.,16.,19.)*incidence+river*4.);
  paint+=film*(.055+.12*deposit)*(1.-incidence)*pigment;
  paint*=1.+(film-.5)*(.12+.28*deposit)*pigment;
  float ink = .86 + pigment * (.058 * fibers + .12 * (grain - .5));

  vec2 dustCell = p * tideDustDensity;
  vec2 dustId = floor(dustCell);
  float dust = 0.;
  float dustWidth=clamp(.55*length(fwidth(dustCell)),.048,.21);
  // All fragments in a dust cell share the same occupancy.
  if (hash(dustId + 12.) >= .89) {
    vec2 jitter = vec2(hash(dustId), hash(dustId + 61.)) * .56 + .22;
    dust = (1. - smoothstep(.083-dustWidth,.083+dustWidth,length(fract(dustCell) - jitter)))
      * (.13 + treble * .2) * min(1.,.11/dustWidth);
  }
  color = vec4(paint * ink + mix(paint, vec3(tidePearlR,tidePearlG,tidePearlB),.36) * sheen + dust, 1.);
}
