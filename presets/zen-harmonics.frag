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

float silk(float phase) {
  // Raised-cosine folds keep all crests rounded and avoid hard edges.
  float crest = .5 + .5 * cos(phase);
  float narrow = crest * crest;
  return narrow * narrow * (.66 + .34 * narrow);
}

// Zero speed and acceleration at both ends, including the return to rest.
float silkEase(float x) {
  x = clamp(x, 0., 1.);
  return x*x*x*(10. + x*(6.*x - 15.));
}

// One gesture per window of the integrated musical clock. The asymmetric
// envelope leaves about three quarters of each phrase completely untouched.
// Local coordinates follow the fabric (along a crest, across the folds).
// Return only the displacement so each scene can bend its own geometry.
float silkGesture(vec2 q, float phase, float amplitude, float bass, float mid, out float sheen) {
  float shift = 0.;
  sheen = 0.;
  float slot = floor(iInk.x/36.);
  float index = mod(slot, 6.);
  float phrase = floor(slot/6.);
  bool rare = index == 5.;
  float drift = sin(2.37*slot + .71*phrase);
  float duration = rare ? 20. : 6.8 + 1.35*drift;
  float start = rare ? 8. + 4.*drift : 12. + 8.*sin(4.13*slot - .42);
  float u = (mod(iInk.x,36.) - start)/duration;
  if (u <= 0. || u >= 1.) return shift;

  float breath = silkEase(u/.42)*silkEase((1.-u)/.58);
  float travel = mix(-1.28,1.28,u);
  float direction = cos(slot*2.13) < 0. ? -1. : 1.;
  float dx = q.x - direction*travel;
  float dy = q.y - .32*drift;
  float touch = exp(-2.7*dx*dx - 1.65*dy*dy);
  float strength = waveDepth*breath;
  float treble = clamp(iInk.w,0.,1.)*audioAmount;
  float pressure = .85 + .48*bass;
  sheen = breath*touch*(.72 + .28*treble);
  // Rotate the order and reverse the sweep without repeating a short loop.
  float gesture = mod(index*3. + floor(phrase*1.618),5.);
  if (rare) {
    // Draw several crests together, then open a broad, pearly valley.
    float d = dy - .42*travel - .14*sin(2.3*q.x + phrase);
    float ribbon = exp(-4.6*d*d);
    float release = silkEase((u-.38)/.36);
    shift += strength*pressure*mix(1.05,-.52,release)*d*ribbon;
    sheen = breath*ribbon*(.78 + .22*treble);
  } else if (gesture == 0.) {
    // A fingertip presses into the fabric. A softer wake follows.
    float tail = dx + .45*direction;
    float wake = exp(-5.*tail*tail - 2.*dy*dy);
    shift += strength*pressure*direction*(.19*touch - .08*wake);
  } else if (gesture == 1.) {
    // A small capillary ripple runs along a fold.
    shift += strength*(.067 + .046*treble)*touch*sin(11.*dx + 2.*dy + direction*3.*u);
  } else if (gesture == 2.) {
    // Tension shifts from one shoulder of the wave to the other.
    float bend = (.56 + .21*mid)*sin(phase + .85*q.y + drift);
    shift += strength*amplitude*(sin(phase + bend) - sin(phase));
  } else if (gesture == 3.) {
    // Neighbouring folds lean together around a moving seam.
    float d = dy + .13*sin(2.6*q.x - direction*3.*u);
    float seam = exp(-15.*d*d - .72*dx*dx);
    shift += strength*pressure*1.25*d*seam;
    sheen = breath*seam;
  } else {
    // Satin: only the light travels.
    sheen = breath*exp(-4.*dx*dx - .64*dy*dy)*(.89 + .11*treble);
  }
  return shift;
}

vec3 waves(int options, vec2 p, float t, float palettePhase, float bass, float mid) {
  float sway = (silkSwayBase + .36 * waveDepth) * sin(silkSwayFrequency * p.x - t);
  sway += (.038 + .092 * waveDepth + silkSwaySecond * bass) * sin(3.30 * p.x + .67 * t);
  sway += .025 * waveDepth * sin(4.95 * p.x + t + .90 * p.y);
  float sheen = 0.;
  float sheet = p.y + sway;
  vec2 local = vec2(p.x, sheet);
  float phase = silkSwayFrequency*p.x - t;
  float density = silkPlainFoldDensity;
  float amplitude = .36;

  float fold = sheet * silkPlainFoldDensity + .64 * sin(2.1 * p.x + .76 * t + 1.3 * p.y) - silkPlainFoldRate * t;
  if ((options & 1) != 0) {
    // A moving waist spreads the folds into a fan on either side.
    float x = p.x - .50 * sin(.57*t);
    float spread = inversesqrt(.48 + .64*x*x);
    sheet = (p.y + waveDepth*(.31*sin(2.*x - t) + .11*cos(3.6*x + .69*t))) * spread;
    local = vec2(x, sheet);
    phase = 2.*x - t;
    density = 21.;
    fold = 21.*sheet + 1.5*sin(2.8*x + 2.*sheet + .56*t) - .65*t;
  } else if ((options & 4) != 0) {
    vec2 center = vec2(.30 * sin(.48 * t), .20 * cos(.54 * t));
    vec2 q = p - center;
    sheet = sqrt(dot(q, q) + .018) - .70;
    local = vec2(q.x, sheet);
    phase = 4.*sheet - t;
    density = 18. - 5.*bass;
    fold = density * sheet + waveDepth * sin(3. * q.x - 2. * q.y + t) - .9 * t;
  } else if ((options & 8) != 0) {
    float mirroredY = sqrt(p.y * p.y + .004);
    sheet = mirroredY - .34 + (.12 + .27 * waveDepth) * sin(2.4 * p.x - t);
    local = vec2(p.x, sheet);
    phase = 2.4*p.x - t;
    density = silkMirrorDensity;
    fold = silkMirrorDensity * sheet + 1.1 * sin(3.2 * p.x + .8 * t) - .55 * t;
  } else if ((options & 16) != 0) {
    vec2 q = vec2(.82 * p.x + .57 * p.y, -.57 * p.x + .82 * p.y);
    phase = 2.2*q.x + t;
    amplitude = .15 + .34*waveDepth;
    sheet = q.y + amplitude*sin(phase);
    local = vec2(q.x, sheet);
    density = silkTiltDensity;
    fold = silkTiltDensity * sheet + 1.6 * sin(2.6 * q.x - .72 * t + 2.4 * q.y);
  } else if ((options & 32) != 0) {
    float offset = .58 + .18 * sin(.46 * t);
    float left = length(p - vec2(-offset, .18));
    float right = length(p - vec2(offset, -.18));
    sheet = .64 * (left + right) - .83;
    local = vec2(left - right, sheet);
    phase = 4.*local.x - t;
    density = silkBifocalDensity;
    fold = silkBifocalDensity * sheet + (1. + 3. * waveDepth) * cos(4. * (left - right) - t)
      - 1.2 * t + 1.8 * bass * sin(3. * sheet);
  }
  float shift = silkGesture(local, phase, amplitude, bass, mid, sheen);
  sheet += shift;
  fold += density*shift;
  float veil = 1. - .58 * smoothstep(.10, 1.23, abs(sheet));
  // Stretch the shoulder, keeping crests and valleys in place.
  float weave = .5 + .5 * sin(.43 * t + .65 * sin(.19 * t));
  float bands = silk(fold + (.38 * weave - .19) * sin(fold));
  float width = max(.055, .65*fwidth(fold));
  float rim = smoothstep(.39-width,.39+width,bands);
  bands = mix(bands, rim, .5372*sheen);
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
  vec3 contrast = shade*.82 + light*veil*(.15 + .14*valley + (.70 + .16*mid)*bands);
  painted = mix(painted,contrast,.24 + .76*sheen);
  // Softly light just one shoulder of each silk fold.
  float roll=sin(fold)*bands*(1.-smoothstep(.35,1.4,fwidth(fold)));
  painted+=mix(light,vec3(.94,.84,.68),.36)*roll*veil*.17;
  painted*=1.-.11*veil*(1.-bands)*valley;
  if ((options & 2) != 0) {
    float crossFold = silkCrossDensity * (p.y - .38 * p.x - .55*shift) + 1.8 * sin(1.65 * p.x + .32 * t) + .31 * t;
    vec3 crossLight = dynamicColors() ? .64*elementColor(floor(crossFold/TAU+.5),true) : light;
    painted += crossLight * silk(crossFold) * silkCrossGain * (1. - .58 * bands);
  }
  float lace = .8 + .2*cos(3.*p.x - 6.*t*silkLaceRate);
  float glint = silk(fold - .42)*veil*sheen*lace;
  return painted + mix(light,vec3(1.,.85,.74),.54)*glint*.26;
}

// Broad translucent folds with a finer, offset reflection on each shoulder.
// Differentiate the unit circle to keep the reflection continuous across atan's cut.
vec3 satin(float phase, vec3 dye, float glint, float treble, float sheen) {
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
  // Draw the highlight tighter only where the gesture passes.
  body = mix(body, .59*smoothstep(.68,.96,crest), .58*sheen);
  return dye * (.075 + mix(body, .17, smoothstep(.7, 1.9, width)))
    + mix(dye, vec3(1., .97, .94), .62) * edge * (.065 + (.20 + .25 * treble) * glint + .18*sheen);
}

vec3 silks(int pattern, vec2 p, float t, float palettePhase, float bass, float mid) {
  float treble = clamp(iInk.w, 0., 1.) * audioAmount;
  float sheen;
  float bend = .24 + .81 * waveDepth + .09 * bass;
  float drift = colorDrift * sin(palettePhase);
  vec3 night = vec3(.032, .050, .106);

  if (pattern == 512) { // Dunas de seda
    float x = 1.84 * p.x - .78 * t;
    float sheet = p.y + bend * (.44 * sin(x + 1.36 * p.y)
      + .15 * sin(2.6 * p.x - 1.55 * p.y + .56 * t + .42 * mid));
    sheet += silkGesture(vec2(p.x,sheet),x,.40,bass,mid,sheen);
    float phase = 19. * sheet + .85 * sin(3.5 * p.x + .64 * t) - .48 * t;
    float sun = .5 + .5 * cos(1.48 * p.x + 2.2 * sheet - .52 * t);
    float warm = smoothstep(-.9, .94, sheet + .5 * sun - .35 + .48 * drift);
    vec3 dye = elementColor(6. * sheet, mix(vec3(.25,.45,.68), vec3(.96,.55,.36), warm));
    return night + dye * (.055 + .11 * sun)
      + satin(phase, dye, sun, treble, sheen) * (.63 + .38 * sun + .12 * mid);
  }

  if (pattern == 1024) { // Véus de aurora
    float x = p.x + bend * (.34 * sin(2.1 * p.y - .81 * t + .65 * p.x)
      + .17 * sin(2.55 * p.x + .74 * t + 1.15 * p.y));
    float hem = p.y + .16 + bend * (.33 * sin(2.4 * x - .77 * t) + .11 * cos(4.4 * x + t));
    // Lift the luminous hem and let the curtain above follow.
    float lift = silkGesture(vec2(x,hem),2.4*x-.77*t,.32,bass,mid,sheen);
    hem += lift;
    x += .54*lift;
    float phase = 23. * x + 1.3 * sin(4.1 * x + .49 * t + .62 * mid);
    float curtain = smoothstep(-.28, .08, hem) * exp(-1.38 * max(hem, 0.));
    float ray = silk(phase * 3. + 2.2 * hem + t);
    vec3 dye = elementColor(4. * x, mix(vec3(.19,.84,.74),vec3(.61,.41,.88),
      smoothstep(-.28, 1., hem + .26 * cos(2. * x + .46 * t) + .35 * drift)));
    return night + dye * (.19 * exp(-3.2 * abs(hem)) + .034)
      + curtain * (satin(phase, dye, 1., treble, sheen) + dye * (.09 + .15 * mid + .12 * ray));
  }

  if (pattern == 2048) { // Laço de maré
    float x = 2.38 * p.x - .73 * t + .3 * sin(.63 * t + p.x);
    float y = p.y + .12 * bend * sin(1.63 * p.x + t);
    float arch = (.25 + .36 * bend) * sin(x);
    // The two ribbons close and open together, keeping their over/under order.
    float pull = silkGesture(vec2(p.x,y),x,.33,bass,mid,sheen);
    arch *= 1. - 1.65*pull;
    y += .30*pull;
    vec2 d = vec2(y - arch, y + arch) / (.31 + .1 * mid + .065 * cos(2. * x));
    vec2 weight = exp(-1.58 * d * d);
    float front = smoothstep(-.6, .6, cos(x));
    vec3 a = elementColor(2. * p.x, mix(vec3(.16,.78,.83),vec3(.52,.56,.94), .5 + .48 * drift));
    vec3 b = elementColor(2. * p.x, mix(vec3(.85,.48,.80),vec3(.97,.64,.47), .5 - .48 * drift), true);
    vec3 over = satin(16. * d.x - t, a, front, treble, sheen*(.4+.6*front)) + .16 * a;
    vec3 under = satin(16. * d.y + t, b, 1. - front, treble, sheen*(1.-.6*front)) + .16 * b;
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
    // Use periodic coordinates across the polar seam. Bloom radially
    // on the flower and wind along the arms of the spiral.
    bool spiral = pattern == 8192;
    float along = spiral ? r*sin(angle - 2.*r) : r*cos(3.*angle + .26*t);
    float shift = silkGesture(vec2(along,r-.64),4.*r-t,.31,bass,mid,sheen);
    phase += core*shift*(spiral ? -17. : 19.*(.78 + .22*petal));
    dye = elementColor(6. * r, dye);
    float veil = 1. - .73 * smoothstep(.6, 1.96, r);
    vec3 pearl = mix(dye, vec3(.97,.92,1.), .36);
    return night + veil * (dye * (.095 + .12 * shine) + pearl * .54 * exp(-76. * r * r)
      + core * satin(phase, dye, shine, treble, sheen) * (.66 + .47 * shine + .15 * mid));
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
  // The wave travels through the reflected light, never through the moon.
  float tide = silkGesture(vec2(x,z-.54),3.9*p.x-.83*t,.35,bass,mid,sheen);
  ripple += 3.8*tide*smoothstep(0.,.27,z);
  float phase = 17. * log(1. + 8. * z) - 1.4 * t + bend * ripple * (1.15 + 1.24 * z);
  float path = (x + .085 * ripple) / (.16 + .43 * z + .085 * mid);
  float reflection = exp(-path * path) * (1. - .32 * smoothstep(.36, 1.32, z));
  vec3 sea = elementColor(5. * z, mix(vec3(.11,.32,.58),vec3(.34,.62,.73), .5 + .5 * drift));
  vec3 water = night + silver * (.08 * exp(-3. * z) + .12 * reflection)
    + satin(phase, mix(sea, silver, .90 * reflection), reflection, treble, sheen) * (.64 + .56 * reflection);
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
  if (pattern >= 512) {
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
