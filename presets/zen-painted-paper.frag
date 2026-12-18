#version 300 es
precision highp float;

uniform vec3 iResolution;
uniform float iTime;
uniform vec2 iCellInk[24];
uniform vec4 iInk; // Integrated drawing time and slowly smoothed bass, mid and treble.
uniform vec4 iLook;
uniform float velocidade; // @slider 0.007 0.15 0.001 0.027
uniform float pigmento; // @slider 0 1 0.01 0.81
out vec4 color;

const float TAU = 6.28318531;
const int MARKS = 9;
const float STROKE_TIME = 6.4;
const float WAX_PASSES = 12.;

float paperHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

mat2 rotation(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c);
}

vec3 pigment(float order, float sheet, bool wax) {
  float hue = order * 2.39996 + sheet * 1.17 + (wax ? .05 : -.4);
  vec3 rgb = cos(hue + vec3(0., -2.0944, 2.0944));
  vec3 waxTone = vec3(.50, .42, .39) + vec3(.255, .17, .205) * rgb;
  vec3 paintTone = vec3(.38, .33, .32) + vec3(.22, .159, .16) * rgb;
  return wax ? waxTone : paintTone;
}

// Each mark uses a stable path, so already deposited pigment stays put.
void markGeometry(float serial, bool wax, out vec2 center, out float turn,
                  out float span, out float breadth, out float curve) {
  float page = floor(serial / float(MARKS));
  float order = mod(serial, float(MARKS));
  float seed = paperHash(vec2(order, mod(page, 101.)));
  float twist = .7 * sin(page * 1.69);
  if (wax) {
    float study = mod(page, 3.);
    float sweep = study < 1. ? TAU : (study < 2. ? 3.84 : 4.8);
    turn = (order / float(MARKS) - .5) * sweep + twist;
    span = .23 + .09 * seed;
    center = rotation(turn) * vec2(.37 + .07 * seed, 0.);
    breadth = .09 + .025 * seed;
    curve = .055 + .03 * seed;
    if (study >= 1. && study < 2.) {
      center = rotation(turn) * vec2(.51, .02) - vec2(.19, .06);
      turn += .58;
      span *= .80;
      breadth *= .78;
    }
    if (study >= 2.) {
      center *= vec2(.79, 1.07);
      turn += .28 * sin(order * 1.41);
      span *= .75 + .35 * seed;
      curve *= 1.35;
    }
  } else {
    turn = .35 * sin(order * 1.68 + page) + .42 * sin(page * 1.2);
    span = .52 + .25 * seed;
    center = vec2(.18 * sin(order * 2.15 + page), (order / 8. - .5) * 1.29);
    breadth = .041 + .050 * seed;
    curve = .05 + .068 * seed;
  }
}

float bendAt(float x, float curve, float serial, bool wax) {
  float phase = mod(serial, 137.) * 1.7;
  return wax ? curve * sin(3.14159 * x) * (1. + .34 * sin(4.2 * x + phase))
             : curve * sin(5.2 * x + phase) + .036 * sin(10.8 * x - phase);
}

float breadthAt(float x, float breadth, bool wax) {
  float taper = max(0., sin(3.14159 * clamp(x, 0., 1.)));
  return breadth * (wax ? taper * (.68 + .62 * x) : taper * (.62 + .9 * x));
}

void putStroke(inout vec3 sheet, vec2 p, float serial, float head, float opacity,
               float tooth, float pixel, bool wax) {
  vec2 center;
  float turn, span, breadth, curve;
  markGeometry(serial, wax, center, turn, span, breadth, curve);
  vec2 q = rotation(-turn) * (p - center);
  if (abs(q.x) > span + .026 || abs(q.y) > curve * 1.34 + breadth * 1.25 + .04) return;

  float x = .5 + .5 * q.x / span;
  float bend = bendAt(x, curve, serial, wax);
  float y = q.y - bend;
  float width = breadthAt(x, breadth, wax);
  float edge = abs(y) - width;
  float ends = smoothstep(-.015, .015, x) * (1. - smoothstep(.985, 1.015, x));
  vec3 ink = pigment(mod(serial, float(MARKS)), floor(serial / float(MARKS)), wax);
  float opacityHere;
  if (wax) {
    // Wax passes are laid in order, alternating directions across the mark.
    float pass = clamp(x * WAX_PASSES, 0., WAX_PASSES - .001);
    float row = floor(pass);
    float cross = clamp(.5 + .5 * y / max(width, .009), 0., 1.);
    if (mod(row, 2.) > .5) cross = 1. - cross;
    float written = 1. - smoothstep(head * WAX_PASSES - .065, head * WAX_PASSES + .075, row + cross);
    float shift = .072 * sin(cross * 10. + row * 2.1) + .07 * sin(cross * 2.5 + row * 6.);
    float hatch = abs(fract(pass + shift) - .5);
    float overlap = 1. - smoothstep(.32, .60 + pixel * 11., hatch);
    float pits = smoothstep(.15, .60, tooth);
    float density = .34 + .51 * pits + .12 * sin(cross * 26. + row * 9.);
    ink = mix(ink, vec3(.77, .68, .59), .13 + .13 * sin(row * 2.1 + serial));
    opacityHere = written * overlap * density * (1. - smoothstep(-pixel, pixel + .004, edge));
  } else {
    float bristle = (.45 * sin(y * 269. + x * 5.) + .24 * sin(y * 599. - x * 13.))
                  * (1. - smoothstep(.003, .009, pixel));
    float ridge = 1. - smoothstep(-pixel, pixel + .004, edge + .007 * bristle + .01 * (tooth - .5));
    float wash = 1. - smoothstep(-.015, .028, edge);
    float written = 1. - smoothstep(head - .016, head + .007, x + .009 * bristle);
    float finish = .68 + (.25 + .07 * iInk.y) * smoothstep(head - .095, head, x);
    opacityHere = written * finish * (.14 * wash + .86 * ridge * (.76 + .24 * bristle));
  }
  sheet = mix(sheet, ink, clamp(opacity * opacityHere * ends, 0., 1.));
}

vec3 putTip(vec3 sheet, vec2 p, float serial, float head, bool wax, float pixel) {
  vec2 center;
  float turn, span, breadth, curve;
  markGeometry(serial, wax, center, turn, span, breadth, curve);
  float x = head;
  float cross = 0.;
  float direction = 1.;
  if (wax) {
    float pass = min(head * WAX_PASSES, WAX_PASSES - .0001);
    x = (floor(pass) + .5) / WAX_PASSES;
    direction = mod(floor(pass), 2.) < .5 ? 1. : -1.;
    cross = direction * (2. * fract(pass) - 1.) * breadthAt(x, breadth, wax);
  }
  vec2 point = center + rotation(turn) * vec2(span * (2. * x - 1.), bendAt(x, curve, serial, wax) + cross);
  vec2 q = rotation(-1.06 - .16 * direction - .12 * iInk.z) * (p - point);
  float tipWidth = wax ? .014 : .010;
  float shape = max(abs(q.y) - tipWidth * smoothstep(-.006, .033, q.x), max(-q.x, q.x - .136));
  float shadow = 1. - smoothstep(-.008, .019, shape + .006 * q.y);
  vec3 ink = pigment(mod(serial, float(MARKS)), floor(serial / float(MARKS)), wax);
  vec3 shaft = wax ? mix(ink, vec3(.88, .78, .66), smoothstep(.023, .083, q.x) * .48)
                   : mix(ink * .64, vec3(.50, .35, .23), smoothstep(.023, .038, q.x));
  float reach = smoothstep(0., .035, head) * (1. - smoothstep(.963, 1., head));
  return mix(sheet * (1. - .13 * reach * shadow), shaft,
             reach * (1. - smoothstep(-pixel, pixel, shape)));
}

void paint() {
  float unit = min(iResolution.y, iResolution.x * .74);
  float pixel = 2. / unit;
  vec2 p = (2. * gl_FragCoord.xy - iResolution.xy) / unit;
  float tooth = paperHash(floor(p * min(280., .59 / pixel)));
  float fiber = paperHash(floor(p * vec2(24., 94.)));
  float shade = 1. - .12 * smoothstep(.16, 1.74, length(p * vec2(.66, .91)));
  vec3 paper = vec3(.91, .86, .78) * shade + .044 * (tooth - .5) + .018 * (fiber - .5);
  bool wax = (int(iLook.x) & 1) != 0;

  float stroke = ((iInk.x > 0. ? iInk.x : iTime) + 43.) / STROKE_TIME;
  float serial = floor(stroke);
  float head = fract(stroke);
  // Fixed-size history, drawn oldest first and never allocated in memory.
  for (int k = MARKS; k >= 0; --k) {
    float age = float(k) + head;
    float opacity = (1. - smoothstep(5.5, 9., age)) * (wax ? .94 : .87);
    putStroke(paper, p, serial - float(k), clamp(age, 0., 1.), opacity, tooth, pixel, wax);
  }
  paper = putTip(paper, p, serial, head, wax, pixel);
  color = vec4(paper, 1.);
}

const float SECTORS = 11.;
const float LEVELS = 9.;

float line(float distance, float width, float aa) {
  return 1. - smoothstep(max(0., width - aa), width + aa, abs(distance));
}

float hatch(float phase, float footprint) {
  float aa = max(.025, footprint);
  return line(fract(phase + .5) - .5, .124, aa) * (1. - smoothstep(.19, .48, footprint));
}

// Each panel draws one pattern with its coarse geometry and fine hatch.
float motif(vec2 p, float aa, float kind) {
  if (kind < 1.) {
    vec2 cell = vec2(p.x * 2., p.y * 3.);
    vec2 id = floor(cell);
    vec2 q = fract(cell) - .5;
    if (mod(id.x + id.y, 2.) >= 1.) q = q.yx;
    float ribbon = abs(q.y) - (.31 + .11 * q.x * q.x);
    float weave = 1. - smoothstep(-aa * 3., aa * 3., ribbon);
    return .30 * line(ribbon, .014, aa * 3.) +
           weave * (.10 + .43 * hatch((q.y + .35 * q.x * q.x * q.y) * 8., aa * 25.));
  }
  if (kind < 2.) {
    vec2 cell = vec2(p.x * 2., p.y * 3.);
    cell.x += .5 * mod(floor(cell.y), 2.);
    vec2 q = vec2(fract(cell.x) - .5, fract(cell.y) - .18);
    float arc = length(q * vec2(.88, 1.)) - .46;
    float fan = smoothstep(.015, .11, q.y) * (1. - smoothstep(-aa * 3., aa * 3., arc));
    float ray = q.x / (max(q.y, .07) + .11);
    return fan * (.095 + .48 * hatch(ray * 7., aa * 26. / (q.y + .22))) +
           .54 * line(arc, .023, aa * 3.) * smoothstep(-.03, .06, q.y);
  }
  if (kind < 3.) {
    vec2 q = abs(fract(p * vec2(2., 3.)) - .5);
    float diamond = q.x + q.y;
    float border = line(diamond - .48, .028, aa * 5.);
    return .55 * border + .39 * hatch(diamond * 5., aa * 23.) *
           (1. - smoothstep(.33, .47, diamond));
  }
  if (kind < 4.) {
    vec2 q = fract(p * vec2(3., 4.)) - .5;
    float radius = length(q);
    float ring = line(radius - .32, .022, aa * 4.);
    float seed = 1. - smoothstep(.09 - aa * 2., .09 + aa * 2., radius);
    float ribbon = hatch(p.x * 7. + .42 * cos(p.y * 23.), aa * 18.);
    return .59 * ring + .33 * seed + .27 * ribbon * smoothstep(.33, .47, radius);
  }
  if (kind < 5.) {
    vec2 q = fract(p * vec2(2., 3.)) - .5;
    float radius = length(q);
    float angle = atan(q.y, q.x + 1.e-6);
    float curls = hatch(radius * 8. - angle / TAU, aa * 29.);
    return (.1 + .53 * curls) * (1. - smoothstep(.35, .48, radius));
  }
  float bend = p.x * 5. + .58 * sin(p.y * 14.);
  float braid = cos(bend * TAU);
  float tooth = hatch(p.y * 33. + 2. * p.x, aa * 35.);
  return .66 * line(fract(bend + .5) - .5, .05, aa * 14.) +
         .49 * smoothstep(.14, .85, -braid) * (.30 + .70 * tooth);
}

// Reveal marks in successive passes. At the end of a pass the nib
// rounds the edge and continues in the opposite direction.
float nibPath(float x, float band) {
  return (band + .50 + .11 * sin(x * TAU + band * .83)) / 5.;
}

vec3 drawPanel(vec2 uv, float cycle, float aa) {
  float progress = smoothstep(.04, .66, cycle) * 5.;
  float row = min(floor(progress), 4.);
  float pass = clamp(progress - row, 0., 1.);
  float direction = 1. - 2. * mod(row, 2.);
  float rowY = uv.y * 5.;
  float band = floor(rowY);
  float across = mix(uv.x, 1. - uv.x, mod(band, 2.));
  float seen = smoothstep(-.10, .10, progress - (band + across));
  float dry = smoothstep(.645, .70, cycle);
  float age = 1. - smoothstep(.83, 1., cycle);
  float deposition = mix(.07, 1., max(seen, dry) * age);

  float tipX = mix(pass, 1. - pass, step(direction, 0.));
  vec2 tip = vec2(tipX, nibPath(tipX, row));
  vec2 offset = (uv - tip) * vec2(1., .72);
  float width = .021 + aa;
  float nib = 1. - smoothstep(width * .37, width, length(offset));
  // The nib travels between rows in the white margin.
  float moving = smoothstep(.08, .15, pass) * (1. - smoothstep(.85, .95, pass));
  float trail = line(uv.y - nibPath(uv.x, band), .004, aa)
              * smoothstep(-.015, .018, progress - (band + across)) * age;
  return vec3(deposition, nib * moving, trail);
}

void endless() {
  float scale = min(iResolution.y, iResolution.x * 1.22);
  float pixel = 2. / scale;
  vec2 p = (2. * gl_FragCoord.xy - iResolution.xy) / scale;
  p -= vec2(-.18, .065);
  float radius = max(length(p), pixel);
  float logRadius = log2(radius);
  float angle = atan(p.y, p.x + 1.e-6);

  // The camera moves continuously while the pattern indices wrap
  // every nine levels, leaving the panel geometry aligned.
  float clock = iInk.x;
  float zoom = mod(clock * velocidade + .47, LEVELS);
  float drift = TAU * fract(iTime / 313.);
  float twist = (.37 + .04 * sin(drift) + .016 * iInk.y) * logRadius;
  twist += .11 * sin(logRadius * 1.7 - zoom * TAU / LEVELS) + .075 * sin(drift + .7);
  float sector = (angle + twist) * SECTORS / TAU;
  float spoke = floor(sector);
  float panelX = fract(sector);
  float sectorId = mod(spoke, SECTORS);
  float panel = logRadius - zoom + .18 * cos(sectorId * 2.11);
  float level = floor(panel);
  float panelY = fract(panel);
  float levelId = mod(level, LEVELS);
  float kind = mod(sectorId + 2. * levelId + floor(sectorId * .4), 6.);
  float footprint = min(.19, pixel * 1.85 / radius);

  float paperShade = 1. - .12 * smoothstep(.28, 2.25, radius);
  float grain = paperHash(floor(p * min(410., .68 / pixel))) - .5;
  vec3 paper = vec3(.84, .801, .72) * paperShade + .026 * grain;
  float v = (sectorId + .12 * levelId) * TAU / SECTORS + .24 * sin(drift);
  vec3 palette = vec3(.35, .30, .295) + vec3(.18, .14, .137) *
                 cos(v + vec3(.13, 2.29, 4.10));
  vec3 ink = mix(vec3(.18, .148, .128), palette, pigmento);

  // Filter the fabric as it recedes. No texture or octaves accumulate.
  float focus = smoothstep(.014, .085, radius) * (1. - smoothstep(.045, .14, footprint));
  float panelEdge = min(panelX, 1. - panelX);
  float ringEdge = min(panelY, 1. - panelY);
  float edge = smoothstep(.014, .035 + footprint, panelEdge) *
               smoothstep(.011, .031 + footprint, ringEdge);
  float border = .56 * line(panelEdge, .010, footprint) +
                 .33 * line(ringEdge, .008, footprint);
  vec2 uv = vec2(panelX, panelY);
  float drawing = motif(uv, footprint, kind);
  float cycle = fract(clock / 49. + (sectorId * 4. + levelId * 7.) / 19. + .23);
  vec3 wetInk = drawPanel(uv, cycle, footprint);
  // Fine pencil texture emerges gradually between the stronger marks.
  float finish = smoothstep(0., 210., clock);
  float pencil = hatch(panelX * 23. - panelY * 27. + .20 * kind, footprint * 34.);
  float coverage = focus * edge * clamp(.12 + 1.19 * drawing * wetInk.x + .27 * wetInk.z +
                   .18 * pencil * finish * wetInk.x * (1. - drawing), 0., .96);
  vec3 ruledPaper = mix(paper, vec3(.40, .34, .29), focus * border);
  vec3 painted = mix(ruledPaper, ink, coverage);
  float nib = focus * edge * wetInk.y * (.66 + .10 * iInk.w);
  color = vec4(mix(painted, ink * .55, nib), 1.);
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

// The same sites first drift, then become the seeds of the engraving.
vec2 site(int index, float page, float time, vec2 extent) {
  vec2 key = vec2(float(index),page);
  vec2 jitter = vec2(paperHash(key+3.),paperHash(key+17.));
  vec2 home = (vec2(index%6,index/6)+.12+.76*jitter)/vec2(6.,4.);
  float free = 1. - smoothstep(4.,9.,time);
  vec2 orbit = vec2(sin(time*1.37+TAU*jitter.x),cos(time*1.12+TAU*jitter.y));
  vec2 drift = orbit * vec2(.15,.21) * (.74+.46*iInk.y);
  vec2 position = mix(home, .5 + .62*(home-.5) + drift, free);
  return extent * position;
}

// Map a convex cell to a square, preserving the direction from its seed.
// In these coordinates each pass has a known start and end, even in a sliver.
vec2 cellPaper(vec2 p, vec2 extent, vec2 center, vec2 sites[24], float angle) {
  vec2 d = p-center;
  vec2 screen = d / max(mix(center,extent-center,step(vec2(0.),d)),vec2(.00001));
  float gauge = max(abs(screen.x),abs(screen.y));
  for (int i=0;i<24;i++) {
    vec2 v = sites[i]-center;
    gauge = max(gauge,2.*dot(d,v)/max(dot(v,v),.000001));
  }
  vec2 q = mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*d;
  // Ease into the polygon near the perimeter. The interior stays rounder.
  float box = max(max(abs(q.x),abs(q.y)),.000001);
  float nominal = sqrt(extent.x*extent.y/24.)*.55;
  float stretch = clamp(gauge*nominal/box,.5,2.);
  return q*gauge/(box*mix(stretch,1.,gauge));
}

// Return coverage, the wet leading edge and the pressure of the nib.
vec4 pen(vec2 q, float kind, float progress, float seed, float aa) {
  float travel, distanceToStroke;
  float width = .022;
  float along = 0.;
  float localTime = progress;
  float softness = .007;
  if (kind < 1.) {
    // Unwrap the nearest turn. The start time belongs to the line itself.
    vec2 disk = q*max(abs(q.x),abs(q.y))/max(length(q),.00001);
    float angle = fract(atan(disk.y,disk.x+.000001)/TAU+.5);
    float turns = length(disk)*8.;
    float arc = floor(turns-angle+.5)+angle;
    distanceToStroke = abs(turns-arc)/8.;
    travel = max(0.,arc/8.);
    travel *= .28+.72*travel;
    width = .018;
    softness = .003;
  } else if (kind==2. || kind==4.) {
    // Serpentine rows of individual dabs or small, hand-turned circles.
    vec2 grid = clamp((q+1.)*3.,vec2(0.),vec2(5.9999));
    vec2 id = floor(grid);
    float col = mod(id.y,2.)<1. ? id.x : 5.-id.x;
    float serial = id.y*6.+col;
    vec2 d = (fract(grid)-.5)/3.;
    float size = .066+.032*sin(serial*2.4+seed*7.);
    float angle = fract(atan(d.y,d.x+.000001)/TAU+.5);
    if (kind==2.) {
      // Lay the dot down from one side with a short pressure stroke.
      along = clamp(.5+.5*d.x/size,0.,1.);
      distanceToStroke = length(d);
      width = size;
    } else {
      along = angle;
      distanceToStroke = abs(length(d)-size);
      width = .023;
    }
    travel = (serial+.08+.84*along)/36.;
    softness = .0016;
  } else {
    // One return stroke at a time. Crosshatching gets a second set of passes.
    bool grid = kind==3.;
    float pass = grid ? min(1.99999,progress*2.) : progress;
    if (grid && pass>=1.) q=q.yx;
    float x = q.x*.5+.5;
    float wave = kind==1. ? .065*sin(q.x*6.+seed*TAU) :
                 kind==5. ? .19*(abs(fract(q.x*2.)-.5)-.25) : 0.;
    float row = (q.y+wave)*5.+5.;
    float index = floor(row);
    distanceToStroke = abs(fract(row)-.5)/5.;
    along = mod(index,2.)<1. ? x : 1.-x;
    travel = (index+.04+.92*along)/10.;
    width = grid ? .014 : .025;
    localTime = grid ? fract(pass) : progress;
    softness = .002;
  }
  float behind = localTime-travel;
  float pressure = .82+.17*sin(47.*travel+seed*31.)+.09*sin(q.x*33.+q.y*19.);
  float coverage = 1.-smoothstep(width*pressure-aa,width*pressure+aa,distanceToStroke);
  float wet = 1.-smoothstep(0.,softness*4.,abs(behind));
  float mark = coverage*smoothstep(-softness,softness,behind);
  float tip = wet*(1.-smoothstep(width,width+.04,distanceToStroke));
  float wash = exp(-max(0.,distanceToStroke-width)*21.);
  wash *= smoothstep(-softness,softness,behind);
  return vec4(mark,tip,pressure,wash);
}

void voronoi() {
  float pixel = 1./min(iResolution.x,iResolution.y);
  vec2 extent = iResolution.xy*pixel;
  vec2 p = gl_FragCoord.xy*pixel;
  float time = mod(iInk.x,312.);
  float page = mod(floor(iInk.x/312.),997.);
  float nearest = 1.e6, second = 1.e6;

  vec2 sites[24];
  int id = 0;
  for (int i=0;i<24;i++) {
    sites[i] = site(i,page,time,extent);
    vec2 d = p-sites[i];
    float dist = dot(d,d);
    if (dist < nearest) {
      second = nearest;
      nearest = dist;
      id = i;
    } else second = min(second,dist);
  }
  float radius = sqrt(nearest);
  float edge = (sqrt(second)-radius)*.5;
  float seed = paperHash(vec2(float(id)+.35,page));
  float angle = TAU*seed;

  float rule = smoothstep(8.,12.,time-radius*5.);
  float border = 1.-smoothstep(.0008,.0008+1.3*pixel,edge);
  // A coprime stride visits every cell exactly once per sheet.
  float order = mod(float(id*7)+page*5.,24.);
  float progress = clamp((time-12.)/12.-order,0.,1.);
  float grain = paperHash(floor(gl_FragCoord.xy));
  vec3 paper = vec3(.977,.95,.89)-.036*grain;
  vec3 value = paper;
  vec2 q = cellPaper(p,extent,sites[id],sites,angle);
  float aa = clamp(length(fwidth(q))*.45,.003,.06);
  if (progress>0.) {
    vec2 sampleInk = iCellInk[int(order)];
    float hue = seed*.53 + sampleInk.x + .16*page;
    vec3 dye = .34 + .265*cos(TAU*(hue+vec3(0.,.32,.64)));
    dye *= 1.08-.39*sampleInk.y;
    q += .006*sin(q.yx*17.+seed*31.)+.003*sin(q.yx*41.);
    float kind = mod(order+page,6.);
    vec4 stroke = pen(q,kind,progress,seed,aa);
    if (kind==3. && progress>=.5) {
      vec4 first = pen(q,kind,.49999,seed,aa);
      stroke.x = max(stroke.x,first.x);
      stroke.w = max(stroke.w,first.w);
    }
    float pressure = clamp(.81+.17*stroke.z-.14*grain,0.,1.);
    float stain = stroke.w*(.21+.25*seed+.16*sampleInk.y);
    value = mix(paper,dye,stain);
    value = mix(value,dye*.81,stroke.x*pressure);
    value = mix(value,dye*.32,stroke.y*(1.-step(1.,progress)));
  }
  value = mix(value,vec3(.115,.10,.09),border*rule);
  float dotSize = mix(.008+.006*iInk.z,.0035,rule);
  float dotInk = 1.-smoothstep(dotSize,dotSize+pixel,radius);
  float halo = 1.-smoothstep(pixel,2.*pixel,abs(radius-dotSize*1.7));
  value = mix(mix(value,vec3(.98),halo),vec3(.015),dotInk);
  float visibility = smoothstep(0.,1.3,time)*(1.-smoothstep(305.,312.,time));
  color = vec4(mix(paper,value,visibility),1.);
}

void main() {
  int model = int(iLook.x);
  if ((model & 4) != 0) voronoi();
  else if ((model & 2) != 0) endless();
  else paint();
  int screen = (model >> 3) & 15;
  if (screen != 0) color.rgb = engraving(color.rgb,screen);
}
