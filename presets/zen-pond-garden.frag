#version 300 es
precision highp float;

uniform vec3 iResolution;
uniform vec3 iBands;
uniform vec4 iInk;
out vec4 color;

const vec3 paper = vec3(.79, .78, .70);
const vec3 ink = vec3(.19, .23, .21);
const vec3 moss = vec3(.33, .40, .31);
const vec3 rose = vec3(.58, .30, .32);
const float shore = -.13;
const vec2 branchTips[6] = vec2[6](
  vec2(.301, .349), vec2(.162, .324), vec2(.014, .288),
  vec2(.677, .224), vec2(.60, .299), vec2(.548, .348)
);

float hash(vec2 p) {
  vec3 h = fract(vec3(p.xyx) * .1031);
  h += dot(h, h.yzx + 33.33);
  return fract((h.x + h.y) * h.z);
}

float noise(vec2 p) {
  vec2 id = floor(p);
  vec2 f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(id), hash(id + vec2(1, 0)), f.x),
    mix(hash(id + vec2(0, 1)), hash(id + 1.), f.x), f.y);
}

float brush(vec2 p, vec2 a, vec2 b, float base, float tip) {
  vec2 delta = b - a;
  float u = clamp(dot(p - a, delta) / dot(delta, delta), 0., 1.);
  return length(p - a - u * delta) - mix(base, tip, u);
}

float oval(vec2 p, vec2 axes, float aa) {
  return 1. - smoothstep(1. - aa, 1. + aa, length(p / axes));
}

float treeSway(float height, float t, float energy) {
  float flex = clamp((height - shore) / .48, 0., 1.);
  float wind = .027 * sin(t * .59 - flex * 1.25) + .01 * sin(t * .98 - flex * 2.1);
  return flex * flex * (wind + energy * .010 * sin(t * 1.31 - flex * 1.7));
}

// The tree, island and lantern share the same geometry in the water reflection.
vec4 garden(vec2 p, float aa, float tooth, float t, float energy) {
  vec3 pigment = ink;
  float cover = 0.;
  if (p.y < shore + .07 && p.x > -.16 && p.x < .76) {
    vec2 island = p - vec2(.31, shore + .006);
    float bank = oval(island + vec2(0., .008 * tooth), vec2(.418, .036), .08);
    float top = oval(island - vec2(.11, .013), vec2(.23, .038), .09);
    cover = max(bank * .91, top * .85);
    pigment = mix(ink, moss, smoothstep(-.018, .037, island.y) * .73);
    float rock = min(brush(island, vec2(-.245, .009), vec2(-.178, .023), .011, .018),
      brush(island, vec2(.23, .027), vec2(.275, .009), .019, .011));
    float rockMask = 1. - smoothstep(-aa, aa * 2., rock);
    pigment = mix(pigment, ink + .11, rockMask * .72);
    cover = max(cover, rockMask);
    if (island.y > .007 && island.y < .068) {
      float grass = brush(island, vec2(-.14, .025), vec2(-.164, .053), .003, .0009);
      grass = min(grass, brush(island, vec2(-.14, .025), vec2(-.141, .063), .0026, .0007));
      grass = min(grass, brush(island, vec2(-.14, .025), vec2(-.121, .051), .0025, .0007));
      grass = min(grass, brush(island, vec2(.285, .015), vec2(.276, .043), .0029, .0007));
      grass = min(grass, brush(island, vec2(.285, .015), vec2(.305, .039), .0027, .0007));
      float tuft = 1. - smoothstep(-aa, aa, grass);
      pigment = mix(pigment, moss, tuft);
      cover = max(cover, tuft * .85);
    }
  }
  vec2 shorePoint = p;
  p.x -= treeSway(p.y, t, energy);
  // Broken ink contours along the trunk, fading out before the launch points.
  float wood = smoothstep(-.13, -.06, p.y) * (1. - smoothstep(.09, .21, p.y));
  p.x += wood * (.012 * sin(68. * p.y + 9. * p.x) + .004 * sin(167. * p.y));
  p.y += wood * .007 * sin(45. * p.x + 20. * p.y);
  if (p.x > -.17 && p.x < .70 && p.y > shore - .002) {
    vec2 root = vec2(.46, -.105);
    vec2 elbow = vec2(.51, .015);
    vec2 fork = vec2(.48, .105);
    vec2 left = vec2(.32, .168);
    vec2 lower = vec2(.17, .173);
    vec2 high = vec2(.242, .265);
    vec2 right = vec2(.57, .196);
    float bark = 1.;
    if (p.x > .11 && p.x < .55 && p.y < .20) {
      bark = brush(p, root, vec2(.422, -.049), .031, .025);
      bark = min(bark, brush(p, vec2(.422, -.049), elbow, .024, .020));
      bark = min(bark, brush(p, elbow, fork, .02, .012));
      bark = min(bark, brush(p, fork, left, .013, .009));
      bark = min(bark, brush(p, left, lower, .009, .0038));
      bark = min(bark, brush(p, root, vec2(.30, -.116), .02, .002));
      bark = min(bark, brush(p, root, vec2(.54, -.109), .015, .002));
    }
    if (p.x < .34 && p.y > .09) {
      bark = min(bark, brush(p, left, high, .009, .005));
      bark = min(bark, brush(p, high, branchTips[0], .005, .0013));
      bark = min(bark, brush(p, high, branchTips[1], .003, .0013));
      bark = min(bark, brush(p, lower, vec2(.063, .22), .004, .002));
      bark = min(bark, brush(p, vec2(.063, .22), branchTips[2], .002, .0012));
      bark = min(bark, brush(p, lower, vec2(.039, .134), .004, .0011));
      bark = min(bark, brush(p, vec2(.063, .22), vec2(-.089, .249), .0019, .0008));
    }
    if (p.x > .39 && p.y > .07 && p.y < .39) {
      bark = min(bark, brush(p, fork, right, .009, .004));
      bark = min(bark, brush(p, right, branchTips[4], .004, .0015));
      bark = min(bark, brush(p, right, branchTips[3], .003, .001));
      bark = min(bark, brush(p, vec2(.545, .165), vec2(.448, .234), .006, .0015));
      bark = min(bark, brush(p, branchTips[4], branchTips[5], .0017, .0009));
    }
    if (p.y > .13 && p.y < .36) {
      // Short side shoots connect the blossom clusters to the boughs.
      bark = min(bark, brush(p, vec2(.117,.196), vec2(.085,.281), .0027,.0007));
      bark = min(bark, brush(p, vec2(.102,.235), vec2(.151,.268), .0018,.0006));
      bark = min(bark, brush(p, vec2(.22,.171), vec2(.177,.244), .0024,.0008));
      bark = min(bark, brush(p, vec2(.205,.198), vec2(.25,.222), .0017,.0005));
      bark = min(bark, brush(p, vec2(.498,.199), vec2(.50,.299), .0024,.0007));
      bark = min(bark, brush(p, vec2(.50,.267), vec2(.459,.285), .0015,.0006));
      bark = min(bark, brush(p, vec2(.583,.24), vec2(.652,.309), .002,.0005));
    }
    float lacquer = 1. - smoothstep(-aa, aa * 1.5, bark + tooth * .0019);
    pigment = mix(pigment, ink * (.66 + .38 * smoothstep(-.014, 0., bark) + .35 * tooth) + .13 * exp(-abs(bark + .008) * 430.), lacquer);
    cover = max(cover, lacquer);

    // Sparse groups of five petals around the outer twigs.
    float crown = max(oval(p - vec2(.115, .239), vec2(.206, .119), .2),
      oval(p - vec2(.556, .270), vec2(.136, .104), .23));
    if (crown > .01 && p.y > .122) {
      float cluster = noise(p * 24.);
      vec2 grid = p * 48. + vec2(4.1, 7.8);
      vec2 id = floor(grid);
      float seed = hash(id);
      if (seed < crown * (.24 + .81 * cluster)) {
        vec2 cell = fract(grid) - vec2(.36 + .23 * seed, .36 + .23 * hash(id + 5.));
        float r = length(cell);
        float lobes = .24 + .061 * cos(atan(cell.y, cell.x + .0001) * 5. + seed * 20.);
        float petals = (1. - smoothstep(lobes - aa * 52., lobes + aa * 70., r)) * (.64 + seed * .6);
        vec3 blossom = mix(rose, vec3(.86, .50, .48), smoothstep(.034, .12, r));
        pigment = mix(pigment, blossom, petals);
        cover = max(cover, petals);
      }
    }
    if (p.y > .20 && p.y < .37) {
      for (int i = 0; i < 6; i++) {
        vec2 tip = p - branchTips[i];
        if (abs(tip.x) > .026 || abs(tip.y) > .022) continue;
        float mark = oval(tip, vec2(.009, .005), .22);
        mark = max(mark, oval(tip - vec2(.008, .008), vec2(.007, .004), .28));
        mark = max(mark, oval(tip - vec2(-.009, .008), vec2(.007, .004), .28));
        vec3 bud = i % 3 == 1 ? moss : rose;
        pigment = mix(pigment, bud, mark * .84);
        cover = max(cover, mark * .84);
      }
    }
  }
  p = shorePoint;
  if (abs(p.x + .42) < .065 && p.y > shore && p.y < -.007) {
    vec2 l = p - vec2(-.42, shore + .009);
    float roof = 1. - smoothstep(.005, .007, abs(l.y - .088 + .77 * abs(l.x)));
    roof *= 1. - smoothstep(.041, .043, abs(l.x));
    float cap = 1. - smoothstep(.009, .011, abs(l.y - .100) + abs(l.x) * .55);
    float post = 1. - smoothstep(-aa, aa,
      brush(l, vec2(0., .012), vec2(0., .057), .008, .006));
    float box = 1. - smoothstep(.019, .022, max(abs(l.x), 1.2 * abs(l.y - .062)));
    float window = oval(l - vec2(0., .060), vec2(.010, .012), .1);
    float ledge = oval(l - vec2(0., .043), vec2(.027, .005), .11);
    float base = oval(l, vec2(.029, .009), .12);
    float lantern = max(max(max(cap, roof), box * (1. - window)), max(max(ledge, post), base));
    pigment = mix(pigment, ink, .86);
    cover = max(cover, lantern * .78);
  }
  return vec4(pigment, cover);
}

vec3 landscape(vec2 p, float t, float aa, float tooth, float energy) {
  vec3 wash = paper + vec3(.019, .022, .036) * sin(p.y * 4. + .3);
  vec2 sun = p - vec2(-.23, .231);
  float disk = oval(sun, vec2(.105), .025);
  wash = mix(wash, vec3(.70, .45, .37), disk * (.65 + .065 * tooth));

  float clouds = noise(vec2(p.x * 2.9 - t * .044, p.y * 36. + .9));
  float veil = smoothstep(.46, .81, clouds) * smoothstep(-.1, .19, p.y);
  wash = mix(wash, paper + .065, veil * .53);
  float distant = -.022 + .105 * noise(vec2(p.x * 2.3 + 8., 7.))
    + .036 * noise(vec2(p.x * 8. + 2., 4.));
  float near = -.074 + .092 * noise(vec2(p.x * 3.1 - 5., 1.))
    + .028 * noise(vec2(p.x * 10., 12.));
  wash = mix(wash, vec3(.47, .53, .49),
    (1. - smoothstep(distant - .06, distant + .009, p.y)) * .33);
  wash = mix(wash, vec3(.40, .49, .47),
    (1. - smoothstep(near - .043, near + .009, p.y)) * .32);
  wash = mix(wash, paper, (1. - smoothstep(shore, -.031, p.y)) * .54);
  vec4 scene = garden(p, aa, tooth, t, energy);
  return mix(wash, scene.rgb, scene.a);
}

float glide(float age, float seed) {
  return .026 * age + .033 * (sin(age * 1.8 + seed) - sin(seed));
}

vec3 falling(vec3 pigment, vec2 p, float t, float energy, float aa) {
  if (p.x < -.1 || p.x > .99 || p.y < -.40 || p.y > .39) return pigment;
  for (int i = 0; i < 6; i++) {
    float id = float(i);
    float age = mod(t + .6 + id * 2.73, 17.5 + id * .62);
    float flight = 5.9 + id * .38;
    float impact = age - flight;
    if (impact > 5.) continue;
    bool leaf = i % 3 == 1;
    vec2 tip = branchTips[i];
    float birth = t - age;
    float landingY = shore - .070 - .017 * mod(id * 2., 5.);
    float x = tip.x + treeSway(tip.y, birth, energy * (1. - smoothstep(0., .62, age)));
    vec2 center = vec2(x, tip.y);
    if (impact < 0.) {
      float u = age / flight;
      center.x += glide(age, id);
      center.y = mix(tip.y, landingY, u * (.64 + .36 * u));
      vec2 q = p - center;
      if (abs(q.x) > .022 || abs(q.y) > .018) continue;
      float settle = smoothstep(flight - .28, flight, age);
      float angle = (.95 * sin(age * 2.1 + id) + age * .52 - .3) * (1. - settle);
      float c = cos(angle), s = sin(angle);
      q = mat2(c,s,-s,c) * q;
      q.y += q.x * q.x * (leaf ? 37. : 70.);
      vec2 size = leaf ? vec2(.012, .0043) : vec2(.0081, .0046);
      size.y = mix(size.y * (.59 + .41 * abs(cos(age * 2.3 + id))), .0029, settle);
      float mark = oval(q, size, clamp(aa / size.y, .22, .76));
      if (!leaf && settle < 1.) {
        float second = oval(q - vec2(-.003, .004), vec2(.004, .0031), .33);
        mark = max(mark, second * (1. - settle) * .82);
      }
      vec3 tint = leaf ? mix(moss, vec3(.56, .53, .27), .48) : rose;
      pigment = mix(pigment, tint, mark * .81);
    } else {
      center += vec2(glide(flight, id), landingY - tip.y);
      if (abs(p.x - center.x) > .12 || abs(p.y - center.y) > .048) continue;
      vec2 d = p - center;
      float r = length(d * vec2(1., 3.1));
      float wave = .012 + .025 * impact;
      float rings = 1. - smoothstep(.003, .013, abs(r - wave));
      rings += .45 * (1. - smoothstep(.002, .010, abs(r - wave * .67)));
      float fade = 1. - smoothstep(.08, 4.9, impact);
      pigment = mix(pigment, paper + .056, rings * fade * .22);
      d.x -= .007 * impact;
      float floating = oval(d, vec2(.009, .0029), .34);
      pigment = mix(pigment, leaf ? moss : rose, floating * fade * .81);
    }
  }
  return pigment;
}

void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;
  float aspect = iResolution.x / iResolution.y;
  vec2 p = (uv - .5) * vec2(max(1.10, aspect), 1.);
  float aa = max(1. / iResolution.y, max(1.10, aspect) / iResolution.x);
  float t = iInk.x;
  float energy = clamp(.68 * iInk.y + .32 * iInk.z, 0., 1.);
  float grain = hash(floor(gl_FragCoord.xy)) - .5;
  float tooth = noise(p * 230.) - .5;
  vec3 pigment;
  if (p.y >= shore) {
    pigment = landscape(p, t, aa, tooth, energy);
  } else {
    float depth = shore - p.y;
    float swell = (.0048 + .013 * depth + .002 * clamp(iBands.x, 0., 1.));
    float ripple = sin(depth * 172. - t * .89 + 2.1 * sin(p.x * 9. + t * .18));
    vec2 mirror = vec2(p.x + swell * ripple, shore + depth * 1.21);
    vec3 reflection = landscape(mirror, t, aa * 1.35, tooth, energy);
    vec3 water = mix(vec3(.63, .69, .65), paper, smoothstep(0., .36, depth) * .66);
    float bands = noise(vec2(p.x * 8. + t * .13, depth * 132. - t * .44));
    pigment = mix(water, reflection, (1. - .66 * smoothstep(0., .37, depth)) * .73);
    pigment += (smoothstep(.58, .85, bands) - .35) * .062;
    pigment += exp(-depth * 155.) * .052;
    // A lily pad anchors the foreground and sends gently widening rings across it.
    vec2 lotus = p - vec2(-.28, -.341);
    float pad = oval(lotus + vec2(0., .006), vec2(.076, .019), .075);
    pad *= 1. - smoothstep(.012, 0.025, lotus.x + abs(lotus.y) * 2.);
    pigment = mix(pigment, moss * .93, pad * .81);
    float radius = length(lotus * vec2(1., 3.1));
    float ring = .5 + .5 * cos(radius * 142. - t * 1.02);
    pigment += pow(ring, 7.) * .065 * exp(-radius * 8.) * (1. - pad);
    if (abs(lotus.x) < .056 && abs(lotus.y) < .052) {
      float flower = 0.;
      for (int i = -2; i <= 2; i++) {
        float leaf = float(i);
        float dist = brush(lotus, vec2(leaf * .004, .002),
            vec2(leaf * .016, .036 - abs(leaf) * .009), .009, .001);
        flower = max(flower, 1. - smoothstep(-aa, aa, dist));
      }
      pigment = mix(pigment, mix(rose, vec3(.73, .49, .42),
        smoothstep(.006, .035, lotus.y)), flower * .91);
    }
  }
  pigment = falling(pigment, p, t, energy, aa);
  float margin = smoothstep(.27, .71, length(uv - .5));
  color = vec4(pigment * (1. - .047 * margin) + .023 * grain + .028 * tooth, 1.);
}
