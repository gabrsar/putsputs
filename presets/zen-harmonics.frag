#version 300 es
precision highp float;
// @element-color 192

uniform vec3 iResolution;
uniform vec4 iInk;
uniform vec4 iLook;
uniform float waveDepth; // @slider 0 1 0.01 0.68
uniform float colorDrift; // @slider 0 1 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.54
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float silkHue; // @slider -180 180 1 0
out vec4 color;

const float TAU = 6.2831853;

vec3 hueWash(vec2 uv, float phase) {
  // Opponent colors with near-zero Rec.709 luminance keep the wash level.
  vec3 amberToTeal = vec3(.82, -.27, .28);
  vec3 violetToGold = vec3(-.18, -.05, 1.);
  float turn = phase + dot(uv, vec2(.53, -.24));
  if (dynamicColors()) {
    float band = turn/TAU;
    vec3 dye = mix(elementColor(floor(band)),elementColor(floor(band)+1.),smoothstep(0.,1.,fract(band)));
    return .25 + .48*dye - .012*dot(uv,uv);
  }
  vec3 moving = .175 * (amberToTeal * cos(turn) + violetToGold * sin(turn));
  vec3 still = .175 * amberToTeal;
  float light = .225 - .012 * dot(uv, uv);
  return pow(vec3(light) + mix(still, moving, colorDrift), vec3(1. / 2.2));
}

float silk(float phase) {
  // Raised-cosine folds keep all crests rounded and avoid hard edges.
  float crest = .5 + .5 * cos(phase);
  float narrow = crest * crest;
  return narrow * narrow * (.66 + .34 * narrow);
}

void main() {
  vec2 uv = 2. * gl_FragCoord.xy / iResolution.xy - 1.;
  uv /= sceneZoom;
  float palettePhase = TAU * fract(iInk.x / 180. + .155) + radians(silkHue);
  int options = int(iLook.x);
  if (options == 1) {
    color = vec4(hueWash(uv, palettePhase), 1.);
    return;
  }

  float aspect = iResolution.x / iResolution.y;
  vec2 p = vec2(uv.x * clamp(aspect, .72, 2.3), uv.y);
  float t = iInk.x * .24;
  float bass = clamp(iInk.y, 0., 1.) * audioAmount;
  float mid = clamp(iInk.z, 0., 1.) * audioAmount;
  float sway = (.18 + .36 * waveDepth) * sin(1.65 * p.x - t);
  sway += (.038 + .092 * waveDepth + .035 * bass) * sin(3.30 * p.x + .67 * t);
  sway += .025 * waveDepth * sin(4.95 * p.x + t + .90 * p.y);
  float sheet = p.y + sway;
  float fold = sheet * 20. + .64 * sin(2.1 * p.x + .76 * t + 1.3 * p.y) - .38 * t;
  if ((options & 4) != 0) {
    vec2 center = vec2(.30 * sin(.48 * t), .20 * cos(.54 * t));
    vec2 q = p - center;
    sheet = sqrt(dot(q, q) + .018) - .70;
    fold = (18. - 5. * bass) * sheet + waveDepth * sin(3. * q.x - 2. * q.y + t) - .9 * t;
  } else if ((options & 8) != 0) {
    float mirroredY = sqrt(p.y * p.y + .004);
    sheet = mirroredY - .34 + (.12 + .27 * waveDepth) * sin(2.4 * p.x - t);
    fold = 24. * sheet + 1.1 * sin(3.2 * p.x + .8 * t) - .55 * t;
  } else if ((options & 16) != 0) {
    vec2 q = vec2(.82 * p.x + .57 * p.y, -.57 * p.x + .82 * p.y);
    sheet = q.y + (.15 + .34 * waveDepth) * sin(2.2 * q.x + t);
    fold = 25. * sheet + 1.6 * sin(2.6 * q.x - .72 * t + 2.4 * q.y);
  } else if ((options & 32) != 0) {
    float offset = .58 + .18 * sin(.46 * t);
    float left = length(p - vec2(-offset, .18));
    float right = length(p - vec2(offset, -.18));
    sheet = .64 * (left + right) - .83;
    fold = 19. * sheet + (1. + 3. * waveDepth) * cos(4. * (left - right) - t)
      - 1.2 * t + 1.8 * bass * sin(3. * sheet);
  }
  float veil = 1. - .58 * smoothstep(.10, 1.23, abs(sheet));
  // Stretch the shoulder, keeping crests and valleys in place.
  float weave = .5 + .5 * sin(.43 * t + .65 * sin(.19 * t));
  float bands = silk(fold + (.38 * weave - .19) * sin(fold));
  float valley = .5 + .5 * sin(fold - .68);

  float glow = (.5 + .5 * cos(1.18 * p.x - 2.1 * sheet + .57 * t)) * veil;
  float tint = .5 + .5 * cos(palettePhase + .54 * p.x - .45 * sheet);
  vec3 teal = mix(vec3(.126, .42, .43), vec3(.29, .57, .62), glow);
  vec3 rose = mix(vec3(.36, .21, .43), vec3(.63, .40, .53), glow);
  vec3 light = mix(teal, rose, mix(.30, tint, colorDrift));
  if (dynamicColors()) {
    // Let each new crest emerge from the previous one through the valley.
    float strand = fold/TAU;
    vec3 dye = mix(elementColor(floor(strand)),elementColor(floor(strand)+1.),smoothstep(.22,.78,fract(strand)));
    light = (.48+.22*glow)*dye;
  }
  vec3 shade = mix(vec3(.029, .071, .098), vec3(.079, .098, .147), glow);
  vec3 painted = shade + light * veil * (.27 + .13 * valley + (.45 + .18 * mid) * bands);
  // Softly light just one shoulder of each silk fold.
  float roll=sin(fold)*bands*(1.-smoothstep(.35,1.4,fwidth(fold)));
  painted+=mix(light,vec3(.94,.84,.68),.36)*roll*veil*.17;
  painted*=1.-.11*veil*(1.-bands)*valley;
  if ((options & 2) != 0) {
    float crossFold = 14. * (p.y - .38 * p.x) + 1.8 * sin(1.65 * p.x + .32 * t) + .31 * t;
    vec3 crossLight = dynamicColors() ? .64*elementColor(floor(crossFold/TAU+.5),true) : light;
    painted += crossLight * silk(crossFold) * .22 * (1. - .58 * bands);
  }
  float lead = fract((p.x + 2.4) * .19 - t * .18 + .12 * floor(fold / TAU + .5));
  float lace = exp(-lead * 9.) * smoothstep(0.,.025,lead);
  painted += light * bands * lace * (.17 + .47 * mid);

  if ((options & 1) != 0) {
    painted = hueWash(uv, palettePhase);
  }
  // Pearl and thread take turns over long phrases. The flat color
  // bath stays free of texture, including when the vignette is on.
  if ((options & 1) == 0) {
    float shimmer = silk(3.4 * p.x + 2.1 * p.y - .75 * t);
    vec3 pearl = mix(vec3(.58, .83, 1.), vec3(1., .74, .49),
      .5 + .5 * sin(palettePhase + 2.4 * p.x));
    painted += weave * weave * pearl * shimmer * (.15 + .85 * bands) * (.10 + .30 * mid);

    float thread = 3. * fold + .50 * sin(9. * p.x - .65 * t);
    float visibility = 1. - smoothstep(.45, 1.25, fwidth(thread));
    painted += (1. - weave) * (1. - weave) * mix(light, vec3(.68, .80, .91), .55) * veil * visibility
      * silk(thread) * (.10 + .11 * mid);
  }
  if ((options & 256) != 0) {
    float vignette = smoothstep(.24, 1.6, dot(uv, uv));
    painted *= 1. - .65 * vignette;
  }
  color = vec4(painted, 1.);
}
