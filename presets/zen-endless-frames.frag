#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform vec4 iInk;
uniform float velocidade; // @slider 0.01 0.08 0.001 0.031
uniform float pigmento; // @slider 0.2 1 0.01 0.78
out vec4 color;

const float spacing = .39;

float paperGrain(vec2 pixel) {
  vec3 q = fract(vec3(pixel.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;
  float aspect = iResolution.x / iResolution.y;
  // Rectangular in both portrait and landscape, with the corners visible.
  vec2 p = (2. * uv - 1.) * vec2(clamp(aspect / 1.46, .72, 1.38), 1.);
  vec2 side = abs(p);
  float radius = max(side.x, side.y);
  float pixel = 2. / iResolution.y;
  float projectedEdge = max(fwidth(radius), pixel);
  float detail = smoothstep(5., 18., radius / projectedEdge);

  // Geometry repeats every log interval, and pigment every two intervals.
  // Wrapping the camera relabels the same rectangles, including their seams.
  float travel = iInk.x * velocidade / spacing;
  float zoom = mod(travel, 2.);
  float depth = -log(max(radius, pixel)) / spacing + zoom + .14;
  float frame = floor(depth);
  float inset = fract(depth);
  float stripe = mod(frame, 2.);
  float aa = min(.25, projectedEdge / (spacing * max(radius, pixel)));
  float seamDistance = min(inset, 1. - inset);
  float seam = 1. - smoothstep(aa * .2, aa * 1.15, seamDistance);

  // Miters separate the faces. A narrow polished inner bevel catches light.
  float face = smoothstep(-projectedEdge, projectedEdge, side.y - side.x);
  float lit = mix(.56 - .14 * sign(p.x), .56 + .23 * sign(p.y), face);
  float miterDistance = abs(side.x - side.y);
  float corner = 1. - smoothstep(.018, .30, miterDistance / max(radius, pixel));
  float miter = 1. - smoothstep(projectedEdge * .12, projectedEdge * .98, miterDistance);
  float rim = smoothstep(.69 - aa, .69 + aa, inset);
  float burnish = smoothstep(.12, .65, inset) * (1. - smoothstep(.67, .93, inset));
  vec3 warm = mix(vec3(.47, .22, .15), vec3(.74, .47, .29), lit + .25 * burnish);
  vec3 linen = mix(vec3(.39, .37, .34), vec3(.73, .68, .57), lit + .20 * burnish);
  // The miters lead a band of fresh pigment around each frame.
  float perimeter = atan(p.y, p.x + .000001) / 6.2831853;
  float trace = fract(iInk.x * .092 - perimeter - frame * .5);
  float glint = exp(-trace * 12.) * smoothstep(0., .012, trace);
  float hue = .5 + .5 * sin((frame + travel - zoom) * .77 + iInk.x * .12);
  warm = mix(warm, vec3(.19,.46,.45) * (.6 + .75 * lit), hue * .83);
  vec3 base = mix(warm, linen, stripe);
  base += glint * (.15 + .22 * iInk.z) * exp(-abs(inset - .69) * 23.);
  vec3 cornerTone = mix(vec3(.77, .50, .30), vec3(.59, .34, .23), stripe);
  base = mix(base, cornerTone, corner * .70);
  base = mix(vec3(dot(base, vec3(.28, .56, .16))), base, pigmento);
  base *= 1. + rim * (lit - .36) * .24 - miter * .20;

  float distanceFade = smoothstep(.03, .4, radius);
  float grain = (paperGrain(floor(gl_FragCoord.xy)) - .5) * .043;
  float pencilCoord = mix(p.x, p.y, 1. - face);
  float pencil = cos(pencilCoord * 460. + 1.5 * cos(radius * 32.));
  base += (grain + pencil * .012) * distanceFade;
  base = mix(base, vec3(.24, .18, .15), seam * .82);
  vec3 backdrop = vec3(.28, .23, .20);
  color = vec4(mix(backdrop, base, detail * (.69 + .31 * distanceFade)), 1.);
}
