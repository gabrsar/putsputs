#version 300 es
precision highp float;
uniform float pencilSpiralRipple; // @slider -0.0525 0.0875 0.001 0.009
uniform float pencilSpiralPressure; // @slider -6 10 0.1 1.7
uniform float pencilSpiralSpread; // @slider -1.5 2.5 0.01 0.36
uniform float pencilSpiralFade; // @slider -1.5 2.5 0.01 0.26
uniform float pencilSpiralGrain; // @slider -0.18 0.3 0.001 0.035
uniform float pencilThreadsGrain; // @slider -0.195 0.325 0.001 0.038
uniform float pencilPaperShadow; // @slider -0.285 0.475 0.001 0.054
uniform float pencilDayPaperR; // @slider -1.5 2.5 0.01 0.85
uniform float pencilDayPaperG; // @slider -1.5 2.5 0.01 0.8
uniform float pencilDayPaperB; // @slider -1.5 2.5 0.01 0.72
uniform float pencilNightPaperR; // @slider -1.5 2.5 0.01 0.084
uniform float pencilNightPaperG; // @slider -1.5 2.5 0.01 0.102
uniform float pencilNightPaperB; // @slider -1.5 2.5 0.01 0.113
uniform float pencilDayInkR; // @slider -1.5 2.5 0.01 0.15
uniform float pencilDayInkG; // @slider -1.5 2.5 0.01 0.114
uniform float pencilDayInkB; // @slider -1.5 2.5 0.01 0.088
uniform float pencilNightInkR; // @slider -1.5 2.5 0.01 0.61
uniform float pencilNightInkG; // @slider -1.5 2.5 0.01 0.69
uniform float pencilNightInkB; // @slider -1.5 2.5 0.01 0.7
uniform float pencilThreadPaperR; // @slider -1.5 2.5 0.01 1
uniform float pencilThreadPaperG; // @slider -1.5 2.5 0.01 0.971
uniform float pencilThreadPaperB; // @slider -1.5 2.5 0.01 0.912
uniform float pencilFinishInkR; // @slider -1.5 2.5 0.01 0.023
uniform float pencilFinishInkG; // @slider -1.5 2.5 0.01 0.022
uniform float pencilFinishInkB; // @slider -1.5 2.5 0.01 0.026
precision highp int;
// @element-color 203
uniform vec3 iResolution;
uniform sampler2D iInkSheet;
uniform highp sampler2D iInkTrace;
uniform vec4 iInk;
uniform vec3 iFold;
uniform vec4 iFoldWave;
uniform float iThreadTime;
uniform float iInkAge;
uniform vec4 iLook;
uniform float velocidade; // @slider 0.008 0.1 0.001 0.035
uniform float grafite; // @slider 0.2 1 0.01 0.76
uniform float paperTexture; // @slider 0 3 0.05 1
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
  vec3 threadInk = vec3(0.);
  for (int i = 0; i < 8; i++) {
    vec2 side = abs(q);
    float accent = 1. - step(.5, mod(level, 4.));
    // Follow the perimeter from corner to corner. Keep the thread ID
    // independent of camera wrapping so the pen never skips a square.
    float thread = level - (travel - phase);
    bool vertical = side.x > side.y;
    float along = vertical ? (q.x > 0. ? q.y : -q.y) : (q.y > 0. ? -q.x : q.x);
    float edge = vertical ? (q.x > 0. ? 1. : 3.) : (q.y > 0. ? 2. : 0.);
    float local = clamp(.5 + .5 * along / scale, 0., 1.);
    // One tip runs around the perimeter. The graphite still bends per side.
    float u = .25 * (edge + local);
    float age = mod(iThreadTime * 1.48 - thread + 3., 13.);
    vec4 note = inkAt((age-u)/1.48);
    float ripple = sin(3.14159*local)*sin(6.28318*local*(2.+7.*note.y));
    float relief = note.x * (pencilSpiralRipple + .012*note.w) * ripple;
    float distance = abs(max(side.x, side.y) - scale*(1.+relief));
    float drawn = smoothstep(-.008, .008, age - u);
    float strength = drawn * (1. - smoothstep(8., 13., age));
    float width = pixel * mix(.57, .92, accent) * (1. + pencilSpiralPressure*note.z + .8*note.x)*penWidth(note);
    float spread = effect(262144) ? pixel*pencilSpiralSpread*max(0.,age-u) : 0.;
    float stroke = 1. - smoothstep(max(0.,width*.36-spread),width+pixel*.52+spread,distance);
    stroke *= step((age-u)/1.48,iInkAge);
    stroke *= width/(width+.6*spread);
    if(effect(131072))stroke *= exp(-pencilSpiralFade*max(0.,age-u));
    float coverage = stroke * (.10 + .90 * strength);
    if (dynamicColors() && coverage > line) threadInk = elementColor(thread);
    line = max(line, coverage);
    float pigment = stroke * drawn * (1. - smoothstep(.0, .64, age - u));
    vec3 tint = mix(vec3(.62,.16,.075), vec3(.04,.32,.33),
                    mix(.5 + .5 * sin(thread * .47),note.y,note.x));
    if (dynamicColors() && pigment > 0.) tint = .75 * elementColor(thread);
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
  vec3 base = night ? vec3(pencilNightPaperR,pencilNightPaperG,pencilNightPaperB) : vec3(pencilDayPaperR,pencilDayPaperG,pencilDayPaperB);
  vec3 tint = night ? vec3(pencilNightInkR,pencilNightInkG,pencilNightInkB) : vec3(pencilDayInkR,pencilDayInkG,pencilDayInkB);
  vec3 paper = base * (1. - .19 * smoothstep(.4, 1.8, radius))
    + (grain * pencilSpiralGrain + .058 * exp(-1.6 * dot(p, p)));
  float cover = mix(.16, line, detail) * edge * grafite;
  if (dynamicColors()) tint = night ? .25 + .69 * threadInk : .54 * threadInk;
  vec3 ink = fresh / max(wet, .001);
  if (night) ink = ink * .85 + vec3(.38,.39,.35);
  color = vec4(mix(mix(paper, tint, cover), ink, min(1.,wet) * detail), 1.);
}

// A pluck takes a little over a second to reach the far end of the sheet.
float pluck(float x, vec2 hit) {
  float d = (x+1.37-2.*hit.x)*3.45;
  return hit.y * exp(-d*d) * smoothstep(0.,.12,hit.x) * (1.-smoothstep(1.1,1.58,hit.x));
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

// Average complete and partial lines inside one pixel. This keeps the
// tone continuous as a tight turn crosses the resolution limit.
float graphiteLines(float n, float radius, float pixel) {
  float duty = 2.*radius;
  vec2 ends = n+radius+vec2(-.5,.5)*pixel;
  vec2 area = floor(ends)*duty+min(fract(ends),vec2(duty));
  return mix((area.y-area.x)/pixel,duty,smoothstep(.55,1.,pixel));
}

// v identifies the same thread through both sides of the turn. The
// unequal spacing leaves a channel for one continuous sanguine pencil line.
vec4 pencil(float v, float x, float side, float valid, float fibre) {
  float u = clamp(v,-1.,1.);
  float n = 16.*(u-.23*u*(1.-u*u));
  float footprint = max(.0001,fwidth(n));
  float border = clamp(fwidth(v),.0001,.18);
  float cover = valid*(1.-smoothstep(1.-.5*border,1.+.5*border,abs(v)));
  float strand = floor(n+.5);
  float age = 2.45+1.38*x+.04*strand+.18*side;
  cover *= step(age,iInkAge);
  vec4 note = inkAt(max(0.,age));
  float pressure = .5+.5*sin(1.51*strand+.6+2.8*x);
  float sheen = .5+.5*cos(4.2*x+3.3*u+iFold.y+side);
  // Density belongs to the paper, independent of the render scale.
  float density = footprint*min(iResolution.x,iResolution.y)/720.;
  float fold = smoothstep(.05,.42,density);
  float weight = .036+.043*pressure+.066*smoothstep(10.,16.,abs(n));
  weight += .028*note.z+.032*note.w+.14*fold+.011*note.x*note.y;
  weight = min(.42,weight*penWidth(note));
  float tone = graphiteLines(n,weight,footprint);
  if(effect(262144))tone = mix(tone,2.*weight,.68*smoothstep(.3,3.4,age));
  float strength = (.74+.22*sheen+.1*side)*(1.+.12*fibre);
  if(effect(131072))strength *= exp(-.41*max(0.,age));
  float shade = .016+(.045+.12*fold)*(1.-sheen)+.11*fold;
  float groove = abs(n+4.);
  float graphite = shade+strength*tone*smoothstep(.36,1.3,groove);
  float radius = .108+.088*note.w+.13*min(1.,density);
  float red = (1.-smoothstep(max(0.,radius-.55*footprint),radius+.55*footprint,groove))
            *min(1.,2.*radius/footprint)*strength;
  return vec4(graphite*cover,cover,side,red*cover);
}

void threads() {
  vec2 screen = (2.*gl_FragCoord.xy-iResolution.xy)/min(iResolution.x,iResolution.y);
  vec2 p = screen;
  if(iResolution.y>iResolution.x)p=vec2(p.y,-p.x);
  float aspect = max(iResolution.x,iResolution.y)/min(iResolution.x,iResolution.y);
  // Linger in the turn while the second arc catches up.
  float t = iFold.x+.42*sin(iFold.x);
  float b = iFold.y-.37*sin(1.21*iFold.y);
  float breath = .5+.5*sin(.68*b+.7*sin(.54*t)+.84);
  float spread = .148+.048*sin(b*.82);
  float swing = sin(.61*b+.6);
  float drift = .24*swing+.058*cos(.84*t);
  // Ease the outer arcs back into the sheet near its margins.
  vec2 margin = p/vec2(aspect,1.);
  vec2 r2 = margin*margin;
  p += .49*p*r2*r2*r2;
  float curl = sin(.51*b-.7)*smoothstep(-.76,.82,cos(.59*t-.3));
  float whorl = 2.5*curl*exp(-1.24*dot(p,p));
  p = rotation(drift+whorl)*p;
  float scale = .92-.06*abs(swing)+.052*sin(.83*t);
  p /= scale;
  p.x /= min(1.53,.89*aspect);
  p.x += .165*sin(3.6*p.y-.81*b)+.06*p.y;
  float x = p.x;
  float wave = pluck(x,iFoldWave.xy)+pluck(x,iFoldWave.zw);
  float sweep = 3.08*x-1.08*t+.55*sin(.73*b);
  float crease = smoothstep(.05,.99,sin(.71*b-1.8*x+.42*wave));
  float arch = sin(sweep);
  float edge = 1.-2.*sqrt(.5003-.5*arch);
  float spine = (.19+.15*breath)*mix(arch,edge,crease)+.083*sin(6.4*x+.91*b)+.052*wave;
  float y = p.y-spine;
  float gap = .15+.33*sin(.77*b+.28)+.26*cos(3.7*x+.97*b)+.12*iFold.z;
  float lean = (.24+.21*breath+.045*wave)*sin((2.2+1.95*breath)*x-1.31*t+.8*cos(b)+.37*wave)
             + .058*cos(6.1*x+1.44*b);

  // Every thread is a distorted oval. Solve its implicit equation
  // x² + ((y - lean*v)/gap)² = (1 + spread*v)² for the two visible sheets.
  // The conjugate root avoids cancellation where the ribbon turns edge-on.
  float g = gap*gap;
  float A = lean*lean-g*spread*spread;
  float B = y*lean+g*spread;
  float C = y*y+g*(x*x-1.);
  // Factor out gap² before the square root. The sign change of gap
  // then exchanges front and back continuously through a figure eight.
  float h = lean+y*spread;
  float D = h*h-x*x*A;
  float disc = max(1.e-10,fwidth(D));
  float valid = smoothstep(-.5*disc,.5*disc,D);
  float root = sqrt(max(0.,D));
  float q = B+(B<0.?-1.:1.)*abs(gap)*root;
  float outer = q/(abs(A)<1.e-8?1.e-8:A);
  float inner = C/(abs(q)<1.e-8?1.e-8:q);
  bool swap = (B<0.)!=(gap<0.);
  float v0 = clamp(swap?inner:outer,-2.,2.);
  float v1 = clamp(swap?outer:inner,-2.,2.);
  float grain = paperTexture*(paperGrain(floor(gl_FragCoord.xy))-.5);
  vec2 side = abs(gap)>.01 ? (y-lean*vec2(v0,v1))/gap
              : (-gap*spread*h+vec2(-1.,1.)*lean*root)/(abs(A)<1.e-8?1.e-8:A);
  side = clamp(side,-1.,1.);
  vec4 a = pencil(v0,x,side.x,valid,grain);
  vec4 c = pencil(v1,x,side.y,valid,grain);
  float front = smoothstep(-.28,.28,a.z-c.z);
  vec2 ink = a.xw+c.xw-.82*mix(c.y*a.xw,a.y*c.xw,front);
  float wash = .964-.016*min(4.,dot(screen,screen));
  vec3 paper = vec3(pencilThreadPaperR,pencilThreadPaperG,pencilThreadPaperB)*wash+pencilThreadsGrain*grain;
  vec3 lead = vec3(.084,.092,.105)+.045*grain;
  if (dynamicColors()) {
    // Both sides of a fold refer to the same strand. Blend by visible ink,
    // preserving the overlap order and the paper between neighbouring lines.
    vec2 v = clamp(vec2(v0,v1),-1.,1.);
    vec2 ids = floor(16.*(v-.23*v*(1.-v*v))+.5);
    vec2 weights = vec2(a.x,c.x)*(1.-.82*vec2(c.y*(1.-front),a.y*front));
    lead = .64*(elementColor(ids.x)*weights.x+elementColor(ids.y)*weights.y)/max(.0001,ink.x);
  }
  vec3 pigment = mix(paper,lead,clamp(ink.x*grafite*1.32,0.,1.));
  vec3 sanguine = (dynamicColors() ? .81*elementColor(-4.,true) : vec3(.68,.17,.055))+.075*grain;
  color = vec4(mix(pigment,sanguine,clamp(ink.y*grafite*1.36,0.,1.)),1.);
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
  vec3 light = .25 * (texture(iInkSheet,uv+d).rgb + texture(iInkSheet,uv-d).rgb
    + texture(iInkSheet,uv+e).rgb + texture(iInkSheet,uv-e).rgb);
  vec3 shadow = 1. - texture(iInkSheet,uv-px*vec2(.8,1.4)).rgb;
  float grain = paperTexture*(paperGrain(floor(gl_FragCoord.xy))-.5);
  vec3 paper = vec3(.994,.988,.967) - pencilPaperShadow*shadow + .024*grain;
  vec3 ink = vec3(pencilFinishInkR,pencilFinishInkG,pencilFinishInkB) + .037*grain;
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
  if (!dynamicColors() && !effect(4194304)) color.rgb = vec3(dot(color.rgb,vec3(.299,.587,.114)));
}
