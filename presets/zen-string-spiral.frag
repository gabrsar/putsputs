#version 300 es
precision highp float;
precision highp int;
precision highp int;
uniform vec3 iResolution;
uniform sampler2D iInkSheet;
uniform highp sampler2D iInkTrace;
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

// Fetch the sound at deposition, not the sound currently at the pen.
// Channels are peak, log frequency center, low end, and treble/transients.
vec4 inkAt(float age) {
  float clock = min(floor(iThreadTime * 16.), (iThreadTime - max(age,0.)) * 16.);
  return textureLod(iInkTrace,vec2((clock+.5)/1024.,.5),0.);
}

bool effect(int bit) { return (int(iLook.x) & bit) != 0; }
float penWidth(vec4 note) {
  return effect(524288) ? 1.+note.x*(.22+1.5*note.y) : 1.;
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
    float accent = 1. - step(.5, mod(level, 4.));
    // Follow the perimeter from corner to corner. Keep the thread ID
    // independent of camera wrapping so the pen never skips a square.
    float thread = level - (travel - phase);
    float along = side.x > side.y
      ? (q.x > 0. ? q.y : -q.y)
      : (q.y > 0. ? -q.x : q.x);
    float u = clamp(.5 + .5 * along / scale, 0., 1.);
    float age = mod(iThreadTime * 1.48 - thread + 3., 13.);
    vec4 note = inkAt((age-u)/1.48);
    float ripple = sin(3.14159*u)*sin(6.28318*u*(2.+7.*note.y));
    float relief = note.x * (.009 + .012*note.w) * ripple;
    float distance = abs(max(side.x, side.y) - scale*(1.+relief));
    float drawn = smoothstep(-.008, .008, age - u);
    float strength = drawn * (1. - smoothstep(8., 13., age));
    float width = pixel * mix(.57, .92, accent) * (1. + 1.7*note.z + .8*note.x)*penWidth(note);
    float spread = effect(262144) ? pixel*.36*max(0.,age-u) : 0.;
    float stroke = 1. - smoothstep(max(0.,width*.36-spread),width+pixel*.52+spread,distance);
    stroke *= width/(width+.6*spread);
    if(effect(131072))stroke *= exp(-.26*max(0.,age-u));
    line = max(line, stroke * (.10 + .90 * strength));
    float pigment = stroke * drawn * (1. - smoothstep(.0, .64, age - u));
    vec3 tint = mix(vec3(.62,.16,.075), vec3(.04,.32,.33),
                    mix(.5 + .5 * sin(thread * .47 + clock * .1),note.y,note.x));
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
  vec4 note = inkAt((age-u)/max(.01,velocidade*72.));
  float wave = sin(6.28318*u*(2.+8.*note.y)+index);
  float fold = mix(wave,abs(wave)*2.-1.,style);
  float traced = curve + note.x*(.12+.26*note.y)*fold;
  float deposit = smoothstep(-.015,.015,age-u) * (1. - smoothstep(24.,36.,age));
  float width = min(.43,(mix(.085,.14,style)+.105*note.z+.05*note.x)*penWidth(note));
  float spread = effect(262144) ? .31*smoothstep(1.,22.,age) : 0.;
  float silk = hatch(traced,width)*deposit;
  if(effect(262144)){
    silk = mix(silk,2.*width*deposit,spread*2.8);
  }
  if(effect(131072))silk *= exp(-.145*max(0.,age-u));
  float wash = smoothstep(0.,.8,age) * (1. - smoothstep(15.,36.,age));
  float fan = hatch(ray+note.y*note.x*.35, mix(.035, .07, style)+.08*note.w);
  float rim = exp(-max(edge, 0.) * mix(23., 34., style));
  return mask * min(1., .018 + .83 * silk + mix(.19, .37, style) * fan * (.35 + .65 * wash) + mix(.12, .39, style) * rim);
}

void threads() {
  vec2 p = (2. * gl_FragCoord.xy - iResolution.xy) / min(iResolution.x, iResolution.y);
  float time = iInk.x * velocidade * 2.63;
  // One continuous gesture lingers at both graphite and angular extremes.
  float style = smoothstep(-.88, .88, sin(time * .84 - .43 + .46 * sin(.31 * time)));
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
  if (screen==4 && (int(iLook.x)&5120)!=0) {
    // Smooth both edges of the engraved stripe. Keep a continuous tone
    // under the screen so a fine pencil line cannot fall between stripes.
    vec2 q = gl_FragCoord.xy / max(1.,iResolution.y/800.);
    float stripe = abs(fract((q.x+2.*q.y)/7.)-.5)*2.;
    float aa = .32 / max(1.,iResolution.y/800.);
    float hatch = smoothstep(-aa,aa,shade*(1.+2.*aa)-aa-stripe);
    float paper = clamp((dot(source,vec3(.299,.587,.114))-.025)/.96,0.,1.);
    return vec3(mix(paper,hatch,.48));
  }
  return vec3(step(threshold,shade));
}

void paperDrawing(bool thread) {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;
  uv.y = 1. - uv.y;
  vec2 px = 1. / iResolution.xy;
  // A fixed rotated grid samples four different rows and columns along
  // thin diagonal strokes. Keep the existing grid on the other sheets.
  bool sketch = (int(iLook.x) & 5120) != 0;
  vec2 d = px * (sketch ? vec2(.125,.375) : vec2(.25));
  vec2 e = px * (sketch ? vec2(.375,-.125) : vec2(.25,-.25));
  float light = .25 * (texture(iInkSheet,uv+d).r + texture(iInkSheet,uv-d).r
    + texture(iInkSheet,uv+e).r + texture(iInkSheet,uv-e).r);
  float shadow = 1. - texture(iInkSheet,uv-px*vec2(.8,1.4)).r;
  float grain = paperGrain(floor(gl_FragCoord.xy))-.5;
  vec3 paper = vec3(.994,.988,.967) - .054*shadow + .024*grain;
  vec3 ink = vec3(.023,.022,.026) + .037*grain;
  if(thread){
    float radius=length((2.*gl_FragCoord.xy-iResolution.xy)/min(iResolution.x,iResolution.y));
    paper=vec3(.91,.873,.805)-.055*radius+.03*grain;
    ink=vec3(.16,.12,.09);
  }
  color = vec4(mix(paper,ink,(1.-light)*min(1.,grafite*1.26)),1.);
}

void main() {
  int model = int(iLook.x) & 131071;
  if ((model & ~240) == 0 || (model & 97792) != 0) paperDrawing(false);
  else if ((model & 256) != 0) paperDrawing(true);
  else if ((model & 14) != 0) threads();
  else spiral();
  if(effect(1048576)||effect(2097152)){
    vec2 p=gl_FragCoord.xy/max(1.,floor(iResolution.y/800.));
    bool night=(model&1)!=0;
    float tone=dot(color.rgb,vec3(.299,.587,.114));
    float ink=smoothstep(.04,.94,night?tone:1.-tone);
    float signInk=night?1.:-1.;
    if(effect(1048576)){
      // Charcoal catches on the high fibres of a stationary paper grain.
      float dust=paperGrain(floor(p));
      float fibre=paperGrain(floor(p*vec2(.29,.72)));
      color.rgb+=signInk*(dust+.65*fibre-1.)*(.055+.54*ink);
    }
    if(effect(2097152)){
      // A second set of strokes appears only in the darker passages.
      float a=hatch((p.x+.72*p.y)/6.,.09+.1*ink);
      float b=hatch((p.x-.85*p.y)/7.,.12);
      float marks=max(a,b*smoothstep(.28,.68,ink));
      color.rgb+=signInk*ink*(marks-.76)*.86;
    }
    color.rgb=clamp(color.rgb,0.,1.);
  }
  int screen = (model >> 4) & 15;
  if (screen != 0) color.rgb = engraving(color.rgb,screen);
}
