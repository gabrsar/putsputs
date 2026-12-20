#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform vec4 iInk;
uniform float iThreadTime;
uniform vec4 iLook;
uniform float velocidade; // @slider 0.008 0.1 0.001 0.035
uniform float grafite; // @slider 0.2 1 0.01 0.76
out vec4 color;

// Each successive square is rotated and fits strictly inside its parent.
// exp(spacing) > cos(turn) + sin(turn) leaves a gap even at the corners.
const float spacing = .063;
const float turn = .054;
const float ratio = 1.06502684;

mat2 rotation(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, s, -s, c);
}

float paperGrain(vec2 pixel) {
  vec3 q = fract(vec3(pixel.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void spiral() {
  float shortSide = min(iResolution.x, iResolution.y);
  float pixel = 2. / shortSide;
  vec2 p = (2. * gl_FragCoord.xy - iResolution.xy) / shortSide;
  float radius = max(length(p), pixel);
  // After four levels, relabeling the squares reproduces the same geometry and accents.
  float clock = iInk.x;
  float travel = clock * velocidade / spacing;
  float phase = mod(travel, 4.);
  float drift = .15 * sin(clock * .17) + .09 * sin(clock * .071);
  vec3 fresh = vec3(0.);
  float wet = 0.;

  // Only scales within sqrt(2) of this radius can draw here. Start
  // one square out so anti-aliased edges also work at interval boundaries.
  float level = ceil(log(radius) / spacing - phase);
  float scale = exp((level + phase) * spacing);
  vec2 q = rotation((level + phase) * turn + .18 + drift) * p;
  mat2 next = rotation(-turn);
  float line = 0.;
  for (int i = 0; i < 8; i++) {
    vec2 side = abs(q);
    float distance = abs(max(side.x, side.y) - scale);
    float accent = 1. - step(.5, mod(level, 4.));
    // Follow the perimeter from corner to corner. Keep the thread ID
    // independent of camera wrapping so the pen never skips a square.
    float thread = level - (travel - phase);
    float along = side.x > side.y
      ? (q.x > 0. ? q.y : -q.y)
      : (q.y > 0. ? -q.x : q.x);
    float u = clamp(.5 + .5 * along / scale, 0., 1.);
    float age = mod(iThreadTime * 1.48 - thread + 3., 13.);
    float drawn = smoothstep(-.008, .008, age - u);
    float strength = drawn * (1. - smoothstep(8., 13., age));
    float width = pixel * mix(.57, .92, accent) * (1. + .24 * iInk.y);
    float stroke = 1. - smoothstep(width * .36, width + pixel * .52, distance);
    line = max(line, stroke * (.10 + .90 * strength));
    float pigment = stroke * drawn * (1. - smoothstep(.0, .64, age - u));
    vec3 tint = mix(vec3(.62,.16,.075), vec3(.04,.32,.33),
                    .5 + .5 * sin(thread * .47 + clock * .1));
    fresh += pigment * tint;
    wet += pigment;
    q = next * q;
    scale /= ratio;
    level -= 1.;
  }

  // Merge the smallest marks into the paper before their gaps become subpixel.
  float detail = smoothstep(8., 43., radius / pixel);
  float edge = 1. - .63 * smoothstep(.86, 1.83, radius);
  float grain = paperGrain(floor(gl_FragCoord.xy)) - .5;
  bool night = (int(iLook.x) & 1) != 0;
  vec3 base = night ? vec3(.084, .102, .113) : vec3(.85, .80, .72);
  vec3 tint = night ? vec3(.61, .69, .70) : vec3(.15, .114, .088);
  vec3 paper = base * (1. - .19 * smoothstep(.4, 1.8, radius))
    + (grain * .035 + .058 * exp(-1.6 * dot(p, p)));
  float cover = mix(.16, line, detail) * edge * grafite;
  vec3 ink = fresh / max(wet, .001);
  if (night) ink = ink * .85 + vec3(.38,.39,.35);
  color = vec4(mix(mix(paper, tint, cover), ink, min(1.,wet) * detail), 1.);
}

const float TAU = 6.2831853;

mat2 rotate(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c);
}

float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// Integrate subpixel threads toward their average coverage. Thin details
// stay dark in dense folds without crawling as the camera or render size moves.
float hatch(float phase, float width) {
  float footprint = max(fwidth(phase), .0001);
  float d = abs(fract(phase + .5) - .5);
  float ink = 1. - smoothstep(max(0., width - .5 * footprint), width + .5 * footprint, d);
  ink *= min(1., width * 2. / footprint);
  return mix(ink, 2. * width, smoothstep(.35, .95, footprint));
}

float ribbon(vec2 p, float index, float time, float style) {
  float phase = index * 2.39 + time;
  float angle = .17 * sin(phase * .91) + (index - 1.4) * .39;
  vec2 offset = vec2(.25 * sin(index * 2.6) + .09 * cos(phase),
                    (index - 1.5) * .31 + .07 * sin(phase));
  vec2 q = rotate(angle) * (p - offset);
  float x = q.x / (.94 - .055 * index);
  float bend = x * 3.7 + phase;
  float angular = 1. - 4. * abs(fract(bend / TAU + .25) - .5);
  float axis = .29 * mix(sin(bend), angular, style) + .09 * sin(x * 7.4 - phase);
  float pinch = sin(x * 2.65 + phase * .51 + .8);
  float cap = max(0., 1. - x * x);
  float capShape = mix(sqrt(cap), cap, style);
  float span = max(.001, capShape * (.043 + .36 * (pinch * pinch)));
  float v = (q.y - axis) / span;
  float edge = 1. - abs(v);
  float aa = max(fwidth(v), .002);
  float mask = smoothstep(-aa, aa, edge) * (1. - smoothstep(.97, 1., abs(x)));

  // Longitudinal curve lines are overlaid with a sparse ruled fan. Both
  // are analytic, so the shader carries the same workload indefinitely.
  float curve = v * 14.5 + x * mix(2.4, 4.8, style) + .6 * sin(x * 5.4 + phase);
  float ray = x * 12. + v * (2.6 + 4.8 * x) + .45 * cos(phase);
  // Alternate the pen direction on successive threads of each fan.
  float thread = floor(curve + .5);
  float u = .5 + .5 * x;
  if (mod(thread, 2.) > .5) u = 1. - u;
  float age = mod(iThreadTime * velocidade * 72. + index * 9. - thread, 36.);
  float deposit = smoothstep(-.015,.015,age-u) * (1. - smoothstep(24.,36.,age));
  float silk = hatch(curve, mix(.085, .14, style)) * deposit;
  float wash = smoothstep(0.,.8,age) * (1. - smoothstep(15.,36.,age));
  float fan = hatch(ray, mix(.035, .07, style));
  float rim = exp(-max(edge, 0.) * mix(23., 34., style));
  return mask * min(1., .018 + .83 * silk + mix(.19, .37, style) * fan * (.35 + .65 * wash) + mix(.12, .39, style) * rim);
}

void threads() {
  vec2 p = (2. * gl_FragCoord.xy - iResolution.xy) / min(iResolution.x, iResolution.y);
  float time = iInk.x * velocidade * 2.63;
  float style = .5 + .5 * sin(time * .84 - .43);
  int model = int(iLook.x) >> 2;
  if ((model & 1) != 0) style = 0.;
  if ((model & 2) != 0) style = 1.;
  p = rotate(.11 * sin(time * .63)) * p / (1.05 + .05 * iInk.z);

  float light = 1.;
  for (int i = 0; i < 4; i++) {
    light *= 1. - ribbon(p, float(i), time, style) * min(1., grafite * 1.19 + .12 * iInk.w);
  }
  vec3 paper = mix(vec3(.82, .789, .728), vec3(.91, .889, .839),
                   1. - smoothstep(.32, 1.6, length(p)));
  paper += .026 * (grain(floor(gl_FragCoord.xy)) - .5);
  vec3 graphite = mix(vec3(.175, .183, .195), vec3(.12, .119, .114), style);
  color = vec4(mix(graphite, paper, light), 1.);
}

// Anchor the screens to physical pixels so the paper never crawls.
vec3 engraving(vec3 source, int screen) {
  const float bayer[16] = float[16](
    0.,8.,2.,10., 12.,4.,14.,6., 3.,11.,1.,9., 15.,7.,13.,5.);
  vec2 p = floor(gl_FragCoord.xy / max(1.,floor(iResolution.y / 680.)));
  ivec2 cell = ivec2(p) % 4;
  float threshold = (bayer[cell.y*4+cell.x]+.5)/16.;
  if (screen==2) {
    vec2 tile = fract((p+vec2(.5, .5)+vec2(3.*mod(floor(p.y/6.),2.),0.))/6.)-.5;
    threshold = min(.99,3.14159*dot(tile,tile));
  } else if (screen==4) {
    threshold = (mod(p.x+2.*p.y,7.)+.5)/7.;
  } else if (screen==8) {
    threshold = fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));
  }
  float shade = smoothstep(.15,.89,dot(source,vec3(.299,.587,.114)));
  return vec3(step(threshold,shade));
}

// Unwrap the angle at the nearest strand. One turn advances one ring.
void singleThread() {
  float side = min(iResolution.x, iResolution.y);
  vec2 p = (2. * gl_FragCoord.xy - iResolution.xy) / side;
  float r = max(length(p), 1. / side);
  vec2 q = rotation(.32 * log(r) + .25 * iInk.x * velocidade) * p;
  float angle = atan(q.y, q.x + 1.e-7) / TAU;
  vec2 sq = q*q;
  float radius = max(pow(dot(sq,sq), .25), 1. / side);
  float ring = log(radius / .045) / .066;
  float offset = fract(ring - angle + .5) - .5;
  float along = ring - offset;
  float head = 20. + iThreadTime * velocidade * 60.;
  // Retrace the same thread inward after reaching the outer edge.
  float turns = ceil(log(length(iResolution.xy) / (side * .045)) / .066);
  float cycle = 2. * turns;
  float age = min(mod(head - along,cycle),mod(head + along,cycle));
  float width = max(fwidth(ring),.002);
  float stroke = 1. - smoothstep(.12,1.05,abs(offset)/width);
  float history = (1. - smoothstep(12.,48.,age)) * step(along,head);
  float ink = stroke * smoothstep(.01,.07,r) * grafite * step(0.,along);
  vec3 paper = vec3(.91,.873,.805) - .055*r + .03*(paperGrain(floor(gl_FragCoord.xy))-.5);
  vec3 pigment = mix(vec3(.16,.12,.09),vec3(.025,.37,.38),1.-smoothstep(0.,2.,age));
  color = vec4(mix(paper,pigment,ink*(.045+.955*history)),1.);
}

void main() {
  int model = int(iLook.x);
  if ((model & 256) != 0) singleThread();
  else if ((model & 14) != 0) threads();
  else spiral();
  int screen = (model >> 4) & 15;
  if (screen != 0) color.rgb = engraving(color.rgb,screen);
}
