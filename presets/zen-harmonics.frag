#version 300 es
precision highp float;
uniform float silkSwayBase; // @slider -2.225 2.375 0.01 0.18
uniform float silkSwayFrequency; // @slider -7.5 12.5 0.1 1.65
uniform float silkSwaySecond; // @slider -0.645 0.675 0.01 0.035
uniform float silkPlainFoldDensity; // @slider -57.5 106.5 0.1 20
uniform float silkPlainFoldRate; // @slider -6 6 0.01 0.38
uniform float silkMirrorDensity; // @slider -62 114 0.1 24
uniform float silkTiltDensity; // @slider -65 119 0.1 25
uniform float silkBifocalDensity; // @slider -57.5 106.5 0.1 19
uniform float silkCrossDensity; // @slider -45 83 0.1 14
uniform float silkCrossGain; // @slider -1.05 1.75 0.01 0.22
uniform float silkLaceRate; // @slider -2.8 2.8 0.01 0.18
uniform float silkVignetteGain; // @slider -1.5 2.5 0.01 0.65
uniform float silkTealShadeR; // @slider -1.5 2.5 0.01 0.126
uniform float silkTealShadeG; // @slider -1.5 2.5 0.01 0.42
uniform float silkTealShadeB; // @slider -1.5 2.5 0.01 0.43
uniform float silkTealLightR; // @slider -1.5 2.5 0.01 0.29
uniform float silkTealLightG; // @slider -1.5 2.5 0.01 0.57
uniform float silkTealLightB; // @slider -1.5 2.5 0.01 0.62
uniform float silkRoseShadeR; // @slider -1.5 2.5 0.01 0.36
uniform float silkRoseShadeG; // @slider -1.5 2.5 0.01 0.21
uniform float silkRoseShadeB; // @slider -1.5 2.5 0.01 0.43
uniform float silkRoseLightR; // @slider -1.5 2.5 0.01 0.63
uniform float silkRoseLightG; // @slider -1.5 2.5 0.01 0.4
uniform float silkRoseLightB; // @slider -1.5 2.5 0.01 0.53
uniform float silkUnderShadeR; // @slider -1.5 2.5 0.01 0.029
uniform float silkUnderShadeG; // @slider -1.5 2.5 0.01 0.071
uniform float silkUnderShadeB; // @slider -1.5 2.5 0.01 0.098
uniform float silkUnderLightR; // @slider -1.5 2.5 0.01 0.079
uniform float silkUnderLightG; // @slider -1.5 2.5 0.01 0.098
uniform float silkUnderLightB; // @slider -1.5 2.5 0.01 0.147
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

vec3 waves(int options, vec2 p, float t, float palettePhase, float bass, float mid) {
  float sway = (silkSwayBase + .36 * waveDepth) * sin(silkSwayFrequency * p.x - t);
  sway += (.038 + .092 * waveDepth + silkSwaySecond * bass) * sin(3.30 * p.x + .67 * t);
  sway += .025 * waveDepth * sin(4.95 * p.x + t + .90 * p.y);
  float sheet = p.y + sway;
  float fold = sheet * silkPlainFoldDensity + .64 * sin(2.1 * p.x + .76 * t + 1.3 * p.y) - silkPlainFoldRate * t;
  if ((options & 4) != 0) {
    vec2 center = vec2(.30 * sin(.48 * t), .20 * cos(.54 * t));
    vec2 q = p - center;
    sheet = sqrt(dot(q, q) + .018) - .70;
    fold = (18. - 5. * bass) * sheet + waveDepth * sin(3. * q.x - 2. * q.y + t) - .9 * t;
  } else if ((options & 8) != 0) {
    float mirroredY = sqrt(p.y * p.y + .004);
    sheet = mirroredY - .34 + (.12 + .27 * waveDepth) * sin(2.4 * p.x - t);
    fold = silkMirrorDensity * sheet + 1.1 * sin(3.2 * p.x + .8 * t) - .55 * t;
  } else if ((options & 16) != 0) {
    vec2 q = vec2(.82 * p.x + .57 * p.y, -.57 * p.x + .82 * p.y);
    sheet = q.y + (.15 + .34 * waveDepth) * sin(2.2 * q.x + t);
    fold = silkTiltDensity * sheet + 1.6 * sin(2.6 * q.x - .72 * t + 2.4 * q.y);
  } else if ((options & 32) != 0) {
    float offset = .58 + .18 * sin(.46 * t);
    float left = length(p - vec2(-offset, .18));
    float right = length(p - vec2(offset, -.18));
    sheet = .64 * (left + right) - .83;
    fold = silkBifocalDensity * sheet + (1. + 3. * waveDepth) * cos(4. * (left - right) - t)
      - 1.2 * t + 1.8 * bass * sin(3. * sheet);
  }
  float veil = 1. - .58 * smoothstep(.10, 1.23, abs(sheet));
  // Stretch the shoulder, keeping crests and valleys in place.
  float weave = .5 + .5 * sin(.43 * t + .65 * sin(.19 * t));
  float bands = silk(fold + (.38 * weave - .19) * sin(fold));
  float valley = .5 + .5 * sin(fold - .68);

  float glow = (.5 + .5 * cos(1.18 * p.x - 2.1 * sheet + .57 * t)) * veil;
  float tint = .5 + .5 * cos(palettePhase + .54 * p.x - .45 * sheet);
  vec3 teal = mix(vec3(silkTealShadeR,silkTealShadeG,silkTealShadeB), vec3(silkTealLightR,silkTealLightG,silkTealLightB), glow);
  vec3 rose = mix(vec3(silkRoseShadeR,silkRoseShadeG,silkRoseShadeB), vec3(silkRoseLightR,silkRoseLightG,silkRoseLightB), glow);
  vec3 light = mix(teal, rose, mix(.30, tint, colorDrift));
  if (dynamicColors()) {
    // Let each new crest emerge from the previous one through the valley.
    float strand = fold/TAU;
    vec3 dye = mix(elementColor(floor(strand)),elementColor(floor(strand)+1.),smoothstep(.22,.78,fract(strand)));
    light = (.48+.22*glow)*dye;
  }
  vec3 shade = mix(vec3(silkUnderShadeR,silkUnderShadeG,silkUnderShadeB), vec3(silkUnderLightR,silkUnderLightG,silkUnderLightB), glow);
  vec3 painted = shade + light * veil * (.27 + .13 * valley + (.45 + .18 * mid) * bands);
  // Softly light just one shoulder of each silk fold.
  float roll=sin(fold)*bands*(1.-smoothstep(.35,1.4,fwidth(fold)));
  painted+=mix(light,vec3(.94,.84,.68),.36)*roll*veil*.17;
  painted*=1.-.11*veil*(1.-bands)*valley;
  if ((options & 2) != 0) {
    float crossFold = silkCrossDensity * (p.y - .38 * p.x) + 1.8 * sin(1.65 * p.x + .32 * t) + .31 * t;
    vec3 crossLight = dynamicColors() ? .64*elementColor(floor(crossFold/TAU+.5),true) : light;
    painted += crossLight * silk(crossFold) * silkCrossGain * (1. - .58 * bands);
  }
  float lead = fract((p.x + 2.4) * .19 - t * silkLaceRate + .12 * floor(fold / TAU + .5));
  float lace = exp(-lead * 9.) * smoothstep(0.,.025,lead);
  painted += light * bands * lace * (.17 + .47 * mid);

  // Pearl and thread take turns over long phrases.
  float shimmer = silk(3.4 * p.x + 2.1 * p.y - .75 * t);
  vec3 pearl = mix(vec3(.58, .83, 1.), vec3(1., .74, .49),
    .5 + .5 * sin(palettePhase + 2.4 * p.x));
  painted += weave * weave * pearl * shimmer * (.15 + .85 * bands) * (.10 + .30 * mid);

  float thread = 3. * fold + .50 * sin(9. * p.x - .65 * t);
  float visibility = 1. - smoothstep(.45, 1.25, fwidth(thread));
  painted += (1. - weave) * (1. - weave) * mix(light, vec3(.68, .80, .91), .55) * veil * visibility
    * silk(thread) * (.10 + .11 * mid);
  return painted;
}

// Broad translucent folds with a finer, offset reflection on each shoulder.
// Differentiate the unit circle to keep the reflection continuous across atan's cut.
vec3 satin(float phase, vec3 dye, float glint, float treble) {
  vec2 turn = vec2(cos(phase), sin(phase));
  float width = length(fwidth(turn));
  float crest = .5 + .5 * turn.x;
  float band = crest * crest;
  float rim = .5 + .49 * turn.x + .099 * turn.y;
  rim *= rim;
  rim *= rim;
  rim *= rim;
  rim *= rim;
  float edge = rim * rim * (1. - smoothstep(.13, .58, width));
  float body = .13 * crest + .38 * band * band * (1. + .42 * turn.y);
  return dye * (.075 + mix(body, .17, smoothstep(.7, 1.9, width)))
    + mix(dye, vec3(1., .97, .94), .62) * edge * (.065 + (.20 + .25 * treble) * glint);
}

vec3 silks(int pattern, vec2 p, float t, float palettePhase, float bass, float mid) {
  float treble = clamp(iInk.w, 0., 1.) * audioAmount;
  float bend = .24 + .81 * waveDepth + .09 * bass;
  float drift = colorDrift * sin(palettePhase);
  vec3 night = vec3(.032, .050, .106);

  if (pattern == 512) { // Dunas de seda
    float x = 1.84 * p.x - .78 * t;
    float sheet = p.y + bend * (.44 * sin(x + 1.36 * p.y)
      + .15 * sin(2.6 * p.x - 1.55 * p.y + .56 * t + .42 * mid));
    float phase = 19. * sheet + .85 * sin(3.5 * p.x + .64 * t) - .48 * t;
    float sun = .5 + .5 * cos(1.48 * p.x + 2.2 * sheet - .52 * t);
    float warm = smoothstep(-.9, .94, sheet + .5 * sun - .35 + .48 * drift);
    vec3 dye = elementColor(6. * sheet, mix(vec3(.25,.45,.68), vec3(.96,.55,.36), warm));
    return night + dye * (.055 + .11 * sun)
      + satin(phase, dye, sun, treble) * (.63 + .38 * sun + .12 * mid);
  }

  if (pattern == 1024) { // Véus de aurora
    float x = p.x + bend * (.34 * sin(2.1 * p.y - .81 * t + .65 * p.x)
      + .17 * sin(2.55 * p.x + .74 * t + 1.15 * p.y));
    float hem = p.y + .16 + bend * (.33 * sin(2.4 * x - .77 * t) + .11 * cos(4.4 * x + t));
    float phase = 23. * x + 1.3 * sin(4.1 * x + .49 * t + .62 * mid);
    float curtain = smoothstep(-.28, .08, hem) * exp(-1.38 * max(hem, 0.));
    float ray = silk(phase * 3. + 2.2 * hem + t);
    vec3 dye = elementColor(4. * x, mix(vec3(.19,.84,.74),vec3(.61,.41,.88),
      smoothstep(-.28, 1., hem + .26 * cos(2. * x + .46 * t) + .35 * drift)));
    return night + dye * (.19 * exp(-3.2 * abs(hem)) + .034)
      + curtain * (satin(phase, dye, 1., treble) + dye * (.09 + .15 * mid + .12 * ray));
  }

  if (pattern == 2048) { // Laço de maré
    float x = 2.38 * p.x - .73 * t + .3 * sin(.63 * t + p.x);
    float y = p.y + .12 * bend * sin(1.63 * p.x + t);
    float arch = (.25 + .36 * bend) * sin(x);
    vec2 d = vec2(y - arch, y + arch) / (.31 + .1 * mid + .065 * cos(2. * x));
    vec2 weight = exp(-1.58 * d * d);
    float front = smoothstep(-.6, .6, cos(x));
    vec3 a = elementColor(2. * p.x, mix(vec3(.16,.78,.83),vec3(.52,.56,.94), .5 + .48 * drift));
    vec3 b = elementColor(2. * p.x, mix(vec3(.85,.48,.80),vec3(.97,.64,.47), .5 - .48 * drift), true);
    vec3 over = satin(16. * d.x - t, a, front, treble) + .16 * a;
    vec3 under = satin(16. * d.y + t, b, 1. - front, treble) + .16 * b;
    return night + .06 * mix(a, b, front) * exp(-2. * y * y)
      + weight.x * over * (1. - .84 * weight.y * (1. - front))
      + weight.y * under * (1. - .84 * weight.x * front);
  }

  if (pattern == 4096 || pattern == 8192) { // Flor de água / Espiral de névoa
    vec2 q = p;
    if (pattern == 8192) {
      q -= vec2(.21 * sin(.41 * t), .09 * cos(.45 * t));
      q = vec2(.83 * q.x + .22 * q.y, 1.17 * q.y - .32 * q.x);
    }
    float r = length(q);
    float angle = atan(q.y, q.x + 1.e-6);
    float core = smoothstep(.035, .24, r);
    float petal = cos(6. * angle + .52 * t - 2.7 * r + .53 * mid);
    float swell = smoothstep(0., .55, r);
    float phase = 24. * r + bend * swell * (3.9 * petal + .54 * petal * petal) - 1.03 * t;
    float shine = .5 + .5 * core * cos(3. * angle - 3.7 * r + .42 * t);
    vec3 dye = mix(vec3(.44,.29,.70),vec3(.97,.55,.56),
      smoothstep(-.1, 1.5, 1.06 - r + .43 * shine + .42 * drift));
    if (pattern == 8192) {
      phase = 21. * r - 4. * angle - 1.28 * t
        + 2.7 * bend * sin(2. * angle - 5. * r + .51 * t + .5 * mid);
      dye = mix(vec3(.26,.35,.74),vec3(.34,.84,.82),
        smoothstep(-.36, 1., .74 * shine - .37 * r + .41 * drift));
    }
    dye = elementColor(6. * r, dye);
    float veil = 1. - .73 * smoothstep(.6, 1.96, r);
    vec3 pearl = mix(dye, vec3(.97,.92,1.), .36);
    return night + veil * (dye * (.095 + .12 * shine) + pearl * .54 * exp(-76. * r * r)
      + core * satin(phase, dye, shine, treble) * (.66 + .47 * shine + .15 * mid));
  }

  // Horizonte lunar. Project the folds more closely together at the horizon.
  float depth = .17 - p.y;
  float x = p.x - .29 * sin(.36 * t);
  float moon = length(vec2(x, depth + .30 + .026 * sin(.41 * t)));
  vec3 silver = elementColor(1., mix(vec3(.55,.80,.99),vec3(1.,.75,.64),.5 + .46 * drift));
  vec3 sky = night + silver * (.24 * exp(-2.2 * moon) + .16 * exp(-7. * abs(depth)));
  sky += silver * (.47 * exp(-7.6 * moon) + .66 * (1. - smoothstep(.115,.126,moon)));
  float z = max(0., depth);
  float ripple = sin(3.9 * p.x - .83 * t + 4. * z) + .38 * sin(7.3 * p.x + .59 * t - 6. * z);
  float phase = 17. * log(1. + 8. * z) - 1.4 * t + bend * ripple * (1.15 + 1.24 * z);
  float path = (x + .085 * ripple) / (.16 + .43 * z + .085 * mid);
  float reflection = exp(-path * path) * (1. - .32 * smoothstep(.36, 1.32, z));
  vec3 sea = elementColor(5. * z, mix(vec3(.11,.32,.58),vec3(.34,.62,.73), .5 + .5 * drift));
  vec3 water = night + silver * (.08 * exp(-3. * z) + .12 * reflection)
    + satin(phase, mix(sea, silver, .90 * reflection), reflection, treble) * (.64 + .56 * reflection);
  return mix(sky, water, smoothstep(-.015, .026, depth));
}

void main() {
  vec2 uv = (2. * gl_FragCoord.xy / iResolution.xy - 1.) / sceneZoom;
  float palettePhase = TAU * fract(iInk.x / 180. + .155) + radians(silkHue);
  int options = int(iLook.x);
  int pattern = options & ~256;
  float aspect = iResolution.x / iResolution.y;
  vec2 p = vec2(uv.x * clamp(aspect, .72, 2.3), uv.y);
  float t = iInk.x * .24;
  float bass = clamp(iInk.y, 0., 1.) * audioAmount;
  float mid = clamp(iInk.z, 0., 1.) * audioAmount;
  vec3 painted;
  if ((pattern & 1) != 0) painted = hueWash(uv, palettePhase);
  else if (pattern >= 512) {
    // Give the flower and moon room on narrow screens without stretching them.
    vec2 scene = uv * vec2(aspect, 1.) / clamp(aspect, .74, 1.);
    painted = silks(pattern, scene, t, palettePhase, bass, mid);
  }
  else painted = waves(pattern, p, t, palettePhase, bass, mid);
  if ((options & 256) != 0) {
    float vignette = smoothstep(.24, 1.6, dot(uv, uv));
    painted *= 1. - silkVignetteGain * vignette;
  }
  color = vec4(painted, 1.);
}
