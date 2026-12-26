#version 300 es
// @putsputs-parallel-compile
precision highp float;
uniform float pondCalmFrequency; // @slider -550 1050 0.1 242
uniform float pondCalmSpeed; // @slider -12 12 0.1 0.82
uniform float pondCalmDisplacement; // @slider -0.046 0.05 0.0001 0.0027
uniform float pondMediumFrequency; // @slider -475 925 0.1 205
uniform float pondMediumSpeed; // @slider -13.5 14.5 0.1 1.28
uniform float pondCrossFrequency; // @slider -700 1300 0.1 304
uniform float pondCrossSpeed; // @slider -12 12 0.1 0.81
uniform float pondWindFrequency; // @slider -362.5 697.5 0.1 117
uniform float pondWindSpeed; // @slider -16 16 0.1 1.63
uniform float pondCurrentSpeed; // @slider -4.8 4.8 0.01 0.45
uniform float pondMirrorStretch; // @slider -4 7.2 0.01 1.45
uniform float pondNearReflect; // @slider -1.5 2.5 0.01 0.76
uniform float pondFarReflect; // @slider -1.05 1.75 0.01 0.12
uniform float pondNearGlint; // @slider -0.45 0.75 0.001 0.091
uniform float pondFarGlint; // @slider -0.375 0.625 0.001 0.041
uniform float pondDistantReflectionR; // @slider -1.5 2.5 0.01 0.61
uniform float pondDistantReflectionG; // @slider -1.5 2.5 0.01 0.69
uniform float pondDistantReflectionB; // @slider -1.5 2.5 0.01 0.65
uniform float pondShallowsDayR; // @slider -1.5 2.5 0.01 0.64
uniform float pondShallowsDayG; // @slider -1.5 2.5 0.01 0.72
uniform float pondShallowsDayB; // @slider -1.5 2.5 0.01 0.64
uniform float pondDeepDayR; // @slider -1.5 2.5 0.01 0.23
uniform float pondDeepDayG; // @slider -1.5 2.5 0.01 0.39
uniform float pondDeepDayB; // @slider -1.5 2.5 0.01 0.41
uniform float pondShallowsNightR; // @slider -1.5 2.5 0.01 0.2
uniform float pondShallowsNightG; // @slider -1.5 2.5 0.01 0.32
uniform float pondShallowsNightB; // @slider -1.5 2.5 0.01 0.47
uniform float pondDeepNightR; // @slider -1.5 2.5 0.01 0.075
uniform float pondDeepNightG; // @slider -1.5 2.5 0.01 0.17
uniform float pondDeepNightB; // @slider -1.5 2.5 0.01 0.32
uniform float pondShallowsWarmR; // @slider -1.5 2.5 0.01 0.67
uniform float pondShallowsWarmG; // @slider -1.5 2.5 0.01 0.49
uniform float pondShallowsWarmB; // @slider -1.5 2.5 0.01 0.43
uniform float pondDeepWarmR; // @slider -1.5 2.5 0.01 0.36
uniform float pondDeepWarmG; // @slider -1.5 2.5 0.01 0.29
uniform float pondDeepWarmB; // @slider -1.5 2.5 0.01 0.38
uniform float pondRippleGlintR; // @slider -1.5 2.5 0.01 0.033
uniform float pondRippleGlintG; // @slider -1.5 2.5 0.01 0.04
uniform float pondRippleGlintB; // @slider -1.5 2.5 0.01 0.034
// @element-color 162
precision highp int;
uniform highp sampler2D iGardenTiles;
uniform bool iGardenIndexed;
uniform vec2 iGardenSize;

uniform vec3 iResolution;
uniform vec4 iInk;
uniform sampler2D iScene;
uniform float iScenePass;
uniform vec2 iWaterMotion;
uniform vec3 iSkyMotion;
uniform vec4 iSceneSeed;
uniform vec4 iSeasonMotion;
// @choices Cenario Fixo | Dinâmico
// @choices Estacao Copa cheia | Sem folhas
// @choices Arvores Árvore solitária | Bosque
// @choices Ceu Poente | Alvorada | Lua | Encoberto | Variável | Noite estrelada | Poente rubro
// @choices Agua Espelho | Correnteza | Chuva | Variável
// @choices Ondulacoes Espelho com brisa | Margens vivas | Água batida
// @choices Pintura Aguada | Sumi-e | Pincel seco | Papel molhado
// @choices Filtro Sem filtro | Índigo | Outono | Xilogravura | Luz difusa | Papel antigo
// @choices Vento Brisa musical | Vento de outono | Quase calmo | Rajadas fortes
uniform float Cenario; // @slider 0 1 1 0
uniform float Estacao; // @slider 0 1 1 0
uniform float Arvores; // @slider 0 1 1 1
float Troncos, Porte, Galhos, Copa;
uniform float Ceu; // @slider 0 6 1 0
uniform float Agua; // @slider 0 3 1 1
uniform float Ondulacoes; // @slider 0 2 1 1
uniform float Pintura; // @slider 0 3 1 0
uniform float Detalhe; // @slider 0 2 1 2
uniform float Peixes; // @slider 0 6 1 2
float Folhas, Flores, leafGrowth;
uniform float Filtro; // @slider 0 5 1 0
uniform float Intensidade; // @slider 0 1 0.05 0.85
uniform float Vento; // @slider 0 3 1 0
uniform float paperTexture; // @slider 0 3 0.05 1
uniform float lakeRipples; // @slider 0 2 0.01 1
out vec4 color;

const vec3 paper = vec3(.88,.81,.68);
const vec3 ink = vec3(.13,.18,.18);
const vec3 moss = vec3(.28,.38,.26);
const vec3 rose = vec3(.78,.38,.40);
const float shore = -.13;
vec2 viewCenter;
vec2 viewSize;
vec2 treePlacement;
float treeScaleX, treeScaleY, treeBend, treeLean;
float sceneSky, sceneWater;

float hash(vec2 p) {
  vec3 h = fract(vec3(p.xyx) * .1031);
  h += dot(h, h.yzx + 33.33);
  return fract((h.x + h.y) * h.z);
}

bool variableGarden() {
  return Cenario == 1.;
}

float skyMode() {
  if (Ceu != 4.) return Ceu;
  float pick = floor(min(.9999,iSceneSeed.z) * 6.);
  return pick < 4. ? pick : pick + 1.;
}

float waterMode() {
  return Agua < 3. ? Agua : floor(min(.9999,iSceneSeed.w) * 3.);
}

float sceneDraw(float channel) {
  return hash(vec2(iSceneSeed.x * 41. + channel * 4.73,iSceneSeed.y * 29. + iSceneSeed.z * 17.));
}

// When the canopy opens to the other side, move the island with the root.
vec2 treeMap() {
  if (!variableGarden()) return vec2(.405,1.);
  float hand = iSceneSeed.x < .48 ? -1. : 1.;
  float root = hand * mix(.29,.47,sceneDraw(1.));
  return vec2(root,hand * mix(.78,1.04,sceneDraw(2.)));
}

float lanternBankX(vec2 placement) {
  return variableGarden() ? -sign(placement.y) * mix(.40,.56,sceneDraw(5.)) : -.459;
}

float treeHeight() {
  float height = Porte == 1. ? .83 : (Porte == 2. ? .69 : 1.);
  return height * (variableGarden() ? mix(.75,1.06,sceneDraw(3.)) : 1.);
}

float treeWidth() {
  return Porte == 3. ? .62 : (Porte == 2. ? .79 : 1.);
}

float canopyBend(float height) {
  float u = max(0.,(height - shore) * 1.83);
  return treeBend * u * u - treeLean * u;
}

vec2 worldToTree(vec2 p, vec2 placement) {
  if (!variableGarden() && Porte == 0.) return p;
  p.y = shore + (p.y - shore) / treeScaleY;
  p.x = .405 + (p.x - placement.x - canopyBend(p.y)) / treeScaleX;
  return p;
}

vec2 treeToWorld(vec2 p) {
  return vec2(treePlacement.x + (p.x - .405) * treePlacement.y * treeWidth() + canopyBend(p.y),
    shore + (p.y - shore) * treeScaleY);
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

// The larger boughs set the silhouette. Each curve bows perpendicular to its chord.
struct Branch {
  vec2 from;
  vec2 to;
  float width;
  float tip;
  float bow;
};

// Explicit indexed lookups keep ANGLE from materializing arrays of structs per fragment.
const int boughCount = 28;
Branch boughAt(int index) {
  switch (index) {
    case 0: return Branch(vec2(.405,-.104),vec2(.481,.021),.029,.018,-.028);
    case 1: return Branch(vec2(.481,.021),vec2(.410,.132),.018,.012,.016);
    case 2: return Branch(vec2(.410,.132),vec2(.225,.216),.013,.007,.025);
    case 3: return Branch(vec2(.225,.216),vec2(.030,.264),.007,.003,-.016);
    case 4: return Branch(vec2(.030,.264),vec2(-.155,.302),.003,.0013,.018);
    case 5: return Branch(vec2(.102,.260),vec2(-.035,.191),.0035,.0012,-.015);
    case 6: return Branch(vec2(.225,.216),vec2(.194,.322),.0058,.0024,.024);
    case 7: return Branch(vec2(.194,.322),vec2(.213,.393),.0024,.0010,.011);
    case 8: return Branch(vec2(.194,.322),vec2(.075,.361),.0028,.0012,-.013);
    case 9: return Branch(vec2(.410,.132),vec2(.467,.246),.011,.0058,-.020);
    case 10: return Branch(vec2(.467,.246),vec2(.535,.341),.0058,.0024,.014);
    case 11: return Branch(vec2(.535,.341),vec2(.514,.403),.0024,.0010,.012);
    case 12: return Branch(vec2(.467,.246),vec2(.617,.267),.0048,.0020,.017);
    case 13: return Branch(vec2(.617,.267),vec2(.685,.313),.0020,.0008,-.006);
    case 14: return Branch(vec2(.617,.267),vec2(.674,.225),.0020,.0009,.010);
    case 15: return Branch(vec2(.481,.021),vec2(.333,.102),.008,.0020,-.018);
    case 16: return Branch(vec2(.405,-.104),vec2(.270,-.121),.023,.0010,.007);
    case 17: return Branch(vec2(.405,-.104),vec2(.525,-.118),.016,.0010,-.008);
    case 18: return Branch(vec2(.030,.264),vec2(-.042,.328),.0031,.00095,.010);
    case 19: return Branch(vec2(.194,.322),vec2(.147,.407),.0026,.00086,-.010);
    case 20: return Branch(vec2(.467,.246),vec2(.405,.311),.0033,.00095,.007);
    case 21: return Branch(vec2(.535,.341),vec2(.639,.391),.0025,.00093,-.008);
    case 22: return Branch(vec2(.333,.102),vec2(.296,.175),.0027,.00075,.011);
    case 23: return Branch(vec2(.617,.267),vec2(.638,.184),.0023,.00070,.006);
    case 24: return Branch(vec2(-.042,.328),vec2(-.112,.355),.0017,.00065,.009);
    case 25: return Branch(vec2(.147,.407),vec2(.126,.465),.0015,.00058,-.008);
    case 26: return Branch(vec2(.405,.311),vec2(.360,.366),.0017,.00058,.010);
    case 27: return Branch(vec2(.639,.391),vec2(.698,.431),.0016,.00060,-.009);
    default: return Branch(vec2(.405,-.104),vec2(.481,.021),.029,.018,-.028);
  }
}

struct Spray {
  int bough;
  vec2 reach;
  float size;
  float fullness;
  bool leafTip;
  int forks;
  float attachment;
};

const int sprayCount = 54;
Spray sprayAt(int index) {
  switch (index) {
    case 0: return Spray(4, vec2(-.131,.036),.99,.96,false,5,1.);
    case 1: return Spray(5, vec2(-.123,-.036),.79,.59,true,3,1.);
    case 2: return Spray(3, vec2(-.071,.053),1.12,.86,false,5,1.);
    case 3: return Spray(8, vec2(-.104,.024),.98,.98,false,4,1.);
    case 4: return Spray(7, vec2(.076,.019),1.06,.88,false,4,1.);
    case 5: return Spray(6, vec2(.068,.036),.86,.69,false,3,1.);
    case 6: return Spray(11,vec2(-.071,.033),.90,.93,true,4,1.);
    case 7: return Spray(10,vec2(.075,.049),1.06,.94,false,5,1.);
    case 8: return Spray(13,vec2(.070,.021),.85,.79,false,3,1.);
    case 9: return Spray(14,vec2(.067,-.034),.77,.65,false,4,1.);
    case 10: return Spray(15,vec2(-.074,.013),.67,.43,false,2,1.);
    case 11: return Spray(2, vec2(-.043,.059),.68,.67,true,3,1.);
    case 12: return Spray(12,vec2(.016,.073),.72,.70,false,4,1.);
    case 13: return Spray(18,vec2(-.062,.027),.77,.83,false,4,1.);
    case 14: return Spray(19,vec2(-.046,.014),.74,.75,false,3,1.);
    case 15: return Spray(20,vec2(.020,.058),.78,.87,true,4,1.);
    case 16: return Spray(21,vec2(.059,.012),.82,.85,false,3,1.);
    case 17: return Spray(22,vec2(-.052,.014),.69,.58,true,3,1.);
    case 18: return Spray(23,vec2(.072,-.029),.71,.63,false,3,1.);
    case 19: return Spray(4, vec2(-.077,-.038),.59,.41,true,4,.46);
    case 20: return Spray(4, vec2(-.039,.062),.67,.52,true,4,.82);
    case 21: return Spray(5, vec2(-.052,-.044),.53,.32,true,3,.49);
    case 22: return Spray(3, vec2(-.038,-.045),.53,.39,true,3,.41);
    case 23: return Spray(3, vec2(-.022,.059),.64,.45,true,3,.69);
    case 24: return Spray(6, vec2(-.071,.006),.59,.43,true,4,.62);
    case 25: return Spray(8, vec2(-.039,.063),.61,.52,true,4,.60);
    case 26: return Spray(18,vec2(-.081,.014),.59,.35,true,3,.49);
    case 27: return Spray(19,vec2(.045,.026),.58,.51,true,4,.60);
    case 28: return Spray(7, vec2(.047,-.031),.54,.40,true,3,.56);
    case 29: return Spray(9, vec2(.037,.045),.49,.29,true,3,.48);
    case 30: return Spray(10,vec2(-.044,.041),.62,.51,true,4,.46);
    case 31: return Spray(11,vec2(.041,.034),.52,.39,true,3,.66);
    case 32: return Spray(20,vec2(-.046,.020),.66,.44,true,4,.63);
    case 33: return Spray(12,vec2(.045,-.047),.64,.46,true,4,.55);
    case 34: return Spray(13,vec2(.048,.045),.57,.52,true,3,.49);
    case 35: return Spray(14,vec2(.028,.029),.53,.41,true,3,.56);
    case 36: return Spray(21,vec2(.027,.042),.47,.38,true,3,.65);
    case 37: return Spray(22,vec2(-.034,.022),.48,.35,true,3,.53);
    case 38: return Spray(4, vec2(-.068,.028),.57,.28,true,4,.71);
    case 39: return Spray(5, vec2(-.027,.052),.53,.32,true,4,.31);
    case 40: return Spray(18,vec2(-.032,-.032),.52,.28,true,3,.74);
    case 41: return Spray(6, vec2(.038,.043),.48,.32,true,3,.37);
    case 42: return Spray(8, vec2(-.033,-.035),.49,.30,true,4,.78);
    case 43: return Spray(19,vec2(-.056,.019),.52,.30,true,4,.78);
    case 44: return Spray(9, vec2(-.030,.038),.49,.25,true,3,.72);
    case 45: return Spray(10,vec2(.055,-.018),.56,.30,true,4,.62);
    case 46: return Spray(11,vec2(-.051,.032),.57,.36,true,4,.80);
    case 47: return Spray(12,vec2(.056,.039),.53,.37,true,4,.34);
    case 48: return Spray(13,vec2(.070,-.005),.55,.32,true,4,.78);
    case 49: return Spray(23,vec2(.043,.022),.54,.28,true,4,.61);
    case 50: return Spray(24,vec2(-.045,.026),.64,.43,false,4,1.);
    case 51: return Spray(25,vec2(.023,.042),.65,.39,true,4,1.);
    case 52: return Spray(26,vec2(-.043,.020),.62,.41,false,4,1.);
    case 53: return Spray(27,vec2(.051,.015),.63,.36,true,4,1.);
    default: return Spray(4, vec2(-.131,.036),.99,.96,false,5,1.);
  }
}

// Redirect the outer limbs onto separate trunks while retaining their attachment points.
Branch gardenBough(int index) {
  if (Troncos >= 1. && index == 2)
    return Branch(vec2(.255,.055),vec2(.225,.216),.015,.007,-.033);
  if (Troncos == 2. && index == 12)
    return Branch(vec2(.58,.052),vec2(.617,.267),.013,.002,.039);
  return boughAt(index);
}

bool keepBough(int index) {
  // Prune whole terminal branches, including every spray and falling leaf attached to them.
  if (Galhos == 0. && (index >= 18 || index == 8 || index == 14)) return false;
  if (!variableGarden()) return true;
  bool terminal = index == 7 || index == 8 || index == 11 || index == 13 ||
    index == 14 || index >= 18;
  return !terminal || sceneDraw(float(index) + 177.) > .24;
}

bool keepSpray(int index, int bough) {
  if (Detalhe < 1. && index % 2 == 1) return false;
  if (Detalhe < 2. && index >= 13) return false;
  if (Copa < .68 && (index >= 19 || index % 3 == 1)) return false;
  if (variableGarden() && index > 17 && sceneDraw(float(index) + 133.) < .19) return false;
  return keepBough(bough);
}

Spray variantSpray(int index, Spray spray) {
  spray.forks = clamp(spray.forks + int(Galhos) - 1,2,6);
  spray.size *= .79 + .21 * Copa;
  spray.fullness *= .65 + .35 * Copa;
  if (!variableGarden()) return spray;
  float r = sceneDraw(float(index) + 18.);
  float s = sceneDraw(float(index) + 98.);
  float angle = (r - .5) * .79;
  float c = cos(angle), n = sin(angle);
  spray.reach = mat2(c,n,-n,c) * spray.reach * mix(.62,1.32,s);
  spray.size *= mix(.80,1.14,r);
  spray.fullness *= mix(.48,1.09,s);
  spray.forks = clamp(spray.forks + (r < .24 ? -1 : (r > .67 ? 1 : 0)),2,6);
  return spray;
}

const int sheddingSprays[12] = int[12](0, 1, 3, 4, 6, 9, 11, 17, 15, 22, 24, 33);
const vec3 leafShade = vec3(.15,.27,.24);
const vec3 leafLight = vec3(.46,.56,.32);

float stroke(float d, float aa) {
  return 1. - smoothstep(-aa * .65, aa * .85, d);
}

vec2 across(vec2 v) {
  return vec2(-v.y, v.x);
}

vec2 along(Branch twig, float u) {
  vec2 chord = twig.to - twig.from;
  return twig.from + u * chord + across(normalize(chord)) * (4. * u * (1. - u) * twig.bow);
}

vec4 brushFrame(vec2 p, Branch twig, float pad) {
  pad += abs(twig.bow) + twig.width;
  if (any(lessThan(p, min(twig.from, twig.to) - pad)) ||
      any(greaterThan(p, max(twig.from, twig.to) + pad))) return vec4(1., 0., 0., 0.);
  vec2 chord = twig.to - twig.from;
  float lengthSquared = dot(chord, chord);
  vec2 fromRoot = p - twig.from;
  float u = clamp(dot(fromRoot, chord) / lengthSquared, 0., 1.);
  vec2 normal = across(chord) * inversesqrt(lengthSquared);
  vec2 offset = fromRoot - u * chord - normal * (4. * u * (1. - u) * twig.bow);
  float slope = 4. * twig.bow * (1. - 2. * u);
  float correction = inversesqrt(1. + slope * slope / lengthSquared);
  float width = mix(twig.width, twig.tip, u);
  return vec4(length(offset) * correction - width, u,
    dot(offset, normal) * correction, width);
}

float curvedBrush(vec2 p, Branch twig, float aa) {
  return brushFrame(p,twig,aa * 2.).x;
}

// Premultiplied pigment keeps translucent washes independent of the layers below.
void paint(inout vec4 layer, vec3 pigment, float opacity) {
  layer = vec4(pigment * opacity, opacity) + layer * (1. - opacity);
}

void paintLeaf(inout vec4 layer, vec2 p, vec2 foot, vec2 axis, float size, float seed, float aa) {
  if (Folhas <= 0.) return;
  float growth = smoothstep(seed * .53,seed * .53 + .47,leafGrowth);
  if (growth <= .01) return;
  float opacity = smoothstep(seed * .58,seed * .58 + .42,Folhas) * growth;
  if (Estacao < .5) size *= mix(.24,1.,growth);
  vec2 q = p - foot;
  if (max(abs(q.x), abs(q.y)) > size * 1.34 + .003) return;
  vec2 sideAxis = across(axis) * (seed < .5 ? -1. : 1.);
  vec2 companion = axis * .63 + sideAxis * .7766;
  vec2 lower = axis * .35 - sideAxis * .93675;
  vec2 upper = axis * .80 - sideAxis * .60;
  vec2 offset = q - axis * size * .18;
  vec2 upperOffset = q - axis * size * .42;
  vec4 lengths = size * vec4(1.,mix(.68,.91,seed),.76,.88);
  // Four leaves share one brush calculation.
  vec4 alongLeaf = vec4(dot(q,axis),dot(offset,companion),dot(q,lower),dot(upperOffset,upper)) / lengths;
  vec4 crossLeaf = vec4(dot(q,across(axis)),dot(offset,across(companion)),
    dot(q,across(lower)),dot(upperOffset,across(upper))) / lengths;
  vec4 u = clamp((alongLeaf - .13) / .87,0.,1.);
  vec4 bend = .16 * u * (1. - u);
  vec4 edge = .59 * u * (1. - u) * (1.38 - .54 * u);
  vec4 side = crossLeaf - bend;
  vec4 distance = max(abs(side) - edge,max(.13 - alongLeaf,alongLeaf - 1.)) * lengths;
  float brushEdge = max(aa,.00125);
  vec2 nearest = min(distance.xz,distance.yw);
  float outline = stroke(min(nearest.x,nearest.y),brushEdge) * .89;
  float wash = noise(vec2(dot(q,axis) / size * 2.7,dot(q,across(axis)) / size * 5. + seed * 9.));
  vec2 sides = mix(side.yw,side.xz,lessThan(distance.xz,distance.yw));
  float leafSide = nearest.x < nearest.y ? sides.x : sides.y;
  vec3 tint = mix(leafShade,leafLight,.28 + .44 * seed + .12 * smoothstep(-.13,.13,leafSide));
  tint = mix(tint,leafLight,.19 * wash);
  if (dynamicColors()) {
    float blade = nearest.x < nearest.y ? (distance.x < distance.y ? 0. : 1.) : (distance.z < distance.w ? 2. : 3.);
    tint = mix(tint,elementColor(floor(seed*4096.)*4. + blade)*(.31 + .33*wash),.65);
  }
  paint(layer,tint,outline * (.81 + .19 * wash) * opacity);
}

void paintBlossom(inout vec4 layer, vec2 p, vec2 heart, float size, float seed, float aa) {
  if (Flores <= 0.) return;
  float opacity = smoothstep(seed * .57,seed * .57 + .43,Flores);
  size *= .64 + .13 * max(0.,Flores - 1.);
  vec2 offset = p - heart;
  if (max(abs(offset.x), abs(offset.y)) > size * 1.20 + aa) return;
  vec2 q = offset / size;
  float scale = mix(.59, 1., seed);
  q.y /= scale;
  float angle = atan(q.y, q.x + 1e-7);
  float r = length(q);
  float petalAngle = 1.25663706;
  float phase = (angle + seed * 7.) / petalAngle;
  float sector = floor(phase + .5);
  float a = (phase - sector) * petalAngle;
  vec2 petal = vec2(cos(a), sin(a)) * r;
  float spread = .48 + .050 * sin(sector * petalAngle + seed * 13.);
  float shape = length((petal - vec2(spread, 0.)) / vec2(.54, .36));
  float drag = noise(vec2(petal.x * 4., petal.y * 13. + seed * 11.));
  float edge = (shape - 1. + .16 * (drag - .5)) * size * .36 * scale;
  float mask = stroke(edge, aa);
  vec3 throat = mix(vec3(.53,.13,.23), vec3(.72,.27,.29), seed);
  vec3 rim = mix(vec3(.96,.61,.58), vec3(1.,.85,.73), seed);
  float light = smoothstep(.08,.91,r) * (.77 + .23 * smoothstep(-.6,.68,q.y - .35 * q.x));
  // The same blossom seed is used on the tree and in its reflection.
  if (dynamicColors()) {
    vec3 dye = elementColor(floor(seed*4096.),true);
    throat = dye * .57;
    rim = mix(dye,paper,.43);
  }
  vec3 tint = mix(throat, rim, light);
  tint = mix(tint, rim, .27 * smoothstep(.76,1.,shape) * smoothstep(.40,.82,r));
  float stain = smoothstep(.44,.82,drag) * smoothstep(.29,.82,r);
  paint(layer, tint, mask * (.94 - .23 * stain) * opacity);
  float eye = stroke((r - .155) * size * scale, aa);
  float pollen = stroke((length(petal - vec2(.218, .066)) - .039) * size * scale, aa * .65);
  paint(layer, vec3(.40,.14,.19), eye * .94 * opacity);
  paint(layer, vec3(.99,.76,.39), pollen * .91 * opacity);
}

float windStrength() {
  float song = clamp(.64 * iSkyMotion.x + .36 * iSkyMotion.y,0.,1.);
  if (Vento == 1.) return .36 + .64 * song;
  if (Vento == 2.) return .26 * song;
  if (Vento == 3.) return .58 + .42 * song;
  return song;
}

float gust(float t) {
  return .52 + .28 * sin(t * .42) + .20 * sin(t * .79 + 1.5);
}

vec2 sprayTip(vec2 restTip, float size, float t, float id, int bough) {
  float wind = windStrength();
  float limb = hash(vec2(float(bough),7.4));
  float shoot = hash(vec2(id,2.9));
  float delayed = t - (restTip.x + .2) * 2.4;
  float pulse = gust(delayed);
  float sway = sin(delayed * mix(.41,.73,limb) + limb * 6.283185);
  float flutter = sin(t * mix(1.05,2.1,shoot) + shoot * 6.283185);
  float flex = mix(1.10,.62,smoothstep(.46,1.12,size)) * (Vento == 2. ? .38 : 1.);
  float push = (Vento == 3. ? .014 : .006) * wind * pulse;
  return restTip + flex * vec2(push + (.003 + .008 * wind * pulse) * sway + .002 * flutter,
    .0035 * (sway * .7 + flutter * .3) * (.45 + wind));
}

// Five tapered growths and their short forks reuse the parent curve for attachment.
void paintBranchlets(inout vec4 layer, vec2 p, Branch shoot, vec2 axis, float seed, float aa) {
  vec2 q = p - shoot.from;
  vec2 side = across(axis);
  float span = dot(shoot.to - shoot.from,axis);
  float alongShoot = dot(q,axis);
  float acrossShoot = dot(q,side);
  if (alongShoot < -.006 || alongShoot > span + .024 ||
      abs(acrossShoot) > abs(shoot.bow) + .027) return;
  float coverage = 0.;
  for (int i = 0; i < 5; i++) {
    float index = float(i);
    float r = hash(vec2(seed * 67.1,index * 4.9 + 32.));
    float u = (index + mix(.18,.94,r)) / 5.17;
    vec2 foot = along(shoot,u);
    float hand = (i % 2 == 0 ? 1. : -1.) * (seed < .5 ? 1. : -1.);
    float reach = mix(.006,min(.023,.008 + .41 * span),r) * mix(1.,.59,u) * mix(.65,1.08,seed);
    if (max(abs(p.x - foot.x),abs(p.y - foot.y)) > reach + .006) continue;
    vec2 direction = normalize(axis * mix(.27,.94,r) + side * hand);
    vec2 tip = foot + direction * reach;
    float d = brush(p,foot,tip,.00065,.00016);
    vec2 cleft = mix(foot,tip,mix(.46,.69,r));
    vec2 fork = cleft + normalize(direction * .55 - side * hand) * reach * mix(.27,.51,r);
    d = min(d,brush(p,cleft,fork,.00034,.00012));
    coverage = max(coverage,stroke(d,aa * .92));
    if (i == 2 && r > .55) {
      paintLeaf(layer,p,tip,direction,.0085,seed,aa);
    }
    if (i == 4 && r > .72 && Flores > .5) {
      paintBlossom(layer,p,fork,.0038,r,aa);
    }
  }
  paint(layer,mix(ink,vec3(.46,.32,.25),seed * .4),coverage * .79);
}

void paintSpray(inout vec4 layer, vec2 p, Spray spray, float id, float aa, float t, bool reflected) {
  Branch parent = gardenBough(spray.bough);
  vec2 root = spray.attachment == 1. ? parent.to : along(parent,spray.attachment);
  vec2 tip = root + spray.reach;
  // Reject the whole subtree before calculating any of its descendants.
  float pad = .021 + .100 * spray.size;
  if (any(lessThan(p,min(root,tip) - pad)) ||
      any(greaterThan(p,max(root,tip) + pad))) return;
  float seed = hash(vec2(id * 2.77, 12.9));
  tip = sprayTip(tip,spray.size,t,id,spray.bough);
  vec2 forward = normalize(tip - root);
  vec2 side = across(forward);
  Branch twig = Branch(root, tip, .0019 * spray.size, .00048, (seed - .48) * .025);
  paint(layer, ink, stroke(curvedBrush(p, twig, aa), aa) * .89);
  // Each varying fork carries its own twigs and blossom stems.
  for (int j = 0; j < spray.forks - (Detalhe < 1. ? 1 : 0); j++) {
    float stepId = float(j);
    float r = hash(vec2(id * 4.17 + stepId * .93, 3.1));
    float s = hash(vec2(id * 1.77 - stepId * 2.71, 8.2));
    float signSide = (j % 2 == 0 ? 1. : -1.) * (seed > .5 ? 1. : -1.);
    float u = (stepId + mix(.20,.93,r)) / (float(spray.forks) + .24);
    vec2 foot = along(twig, u);
    float length = mix(.056,.022,u) * mix(.49,1.34,s) * spray.size;
    vec2 direction = normalize(forward * mix(.05,1.27,s) + side * signSide);
    vec2 end = foot + direction * length;
    float pad = .013 + .030 * spray.size;
    if (any(lessThan(p,min(foot,end) - pad)) ||
        any(greaterThan(p,max(foot,end) + pad))) continue;
    Branch shoot = Branch(foot, end, mix(.00112,.00072,u), .00042, signSide * (r - .28) * .010);
    paint(layer, mix(ink, leafShade, .23), stroke(curvedBrush(p, shoot, aa), aa) * .85);
    if (!reflected && Detalhe > 1. && Galhos > 0.) {
      paintBranchlets(layer,p,shoot,direction,fract(r + .41 * s),aa);
    }

    vec2 leafFoot = along(shoot, mix(.28, .57, r));
    vec2 normal = across(direction) * signSide;
    paintLeaf(layer, p, leafFoot, normalize(direction * .76 - normal), mix(.014,.028,s) * spray.size, r, aa);
    paintLeaf(layer, p, along(twig, u * .94), normalize(forward + side * signSide * mix(1.1,2.9,r)),
      mix(.014,.032,r) * spray.size, s, aa);

    if (Folhas > 0. && s < max(Folhas - 1.,Copa - 1.)) {
      paintLeaf(layer,p,along(shoot,.78),normalize(direction + normal),
        mix(.013,.023,r) * spray.size,s,aa);
    }
    if (r < spray.fullness && Flores > 0.) {
      vec2 spurFoot = along(shoot, .64);
      vec2 spurEnd = spurFoot + normalize(direction * .43 - normal) * mix(.007,.025,s) * spray.size;
      paint(layer, ink, stroke(brush(p, spurFoot, spurEnd, .0007, .00035), aa) * .77);
      paintBlossom(layer, p, spurEnd, mix(.0066,.0128,r) * spray.size, s, aa);
      paintBlossom(layer, p, end, mix(.008,.0155,s) * spray.size, r, aa);
      if (Detalhe > 0. && s < Flores - 1.) {
        vec2 bud = along(shoot,.85);
        vec2 pedicel = bud + normal * (.013 * spray.size);
        paint(layer,ink,stroke(brush(p,bud,pedicel,.00054,.00026),aa) * .84);
        paintBlossom(layer,p,pedicel,.0075 * spray.size,1. - s,aa);
      }
    } else {
      paintLeaf(layer, p, end - direction * .003, direction, mix(.015,.024,s) * spray.size, s, aa);
    }
  }
  if (spray.leafTip) {
    paintLeaf(layer, p, tip, forward, .024 * spray.size, seed, aa);
  } else {
    paintBlossom(layer, p, tip, mix(.008,.014,seed) * spray.size, seed, aa);
  }
}

// One texel per 0.025-unit cell and group of 32 candidates. These bounds
// match the rejection tests in brushFrame and paintSpray before wind motion.
// Keeping the original fine tests and order preserves translucent overlaps.
const vec2 tileOrigin = vec2(-.55,-.14);
vec4 indexGarden(float aa) {
  int plane = int(gl_FragCoord.x) / 64;
  vec2 cell = vec2(gl_FragCoord.x - float(64 * plane),gl_FragCoord.y);
  vec2 center = tileOrigin + cell * .025;
  uint mask = 0u;
  for (int bit = 0; bit < 32; bit++) {
    vec2 start, end;
    float pad;
    if (plane == 0) {
      if (bit >= boughCount) break;
      if (!keepBough(bit)) continue;
      Branch twig = gardenBough(bit);
      start = twig.from;
      end = twig.to;
      pad = .009 + 2. * aa + abs(twig.bow) + twig.width;
    } else {
      int id = (plane - 1) * 32 + bit;
      if (id >= sprayCount) break;
      Spray spray = sprayAt(id);
      if (!keepSpray(id,spray.bough)) continue;
      spray = variantSpray(id,spray);
      Branch parent = gardenBough(spray.bough);
      start = spray.attachment == 1. ? parent.to : along(parent,spray.attachment);
      end = start + spray.reach;
      pad = .021 + .100 * spray.size;
    }
    pad += .01251;
    if (all(greaterThanEqual(center,min(start,end)-pad)) &&
        all(lessThanEqual(center,max(start,end)+pad))) mask |= 1u << uint(bit);
  }
  return vec4(uvec4(mask,mask>>8u,mask>>16u,mask>>24u)&255u)/255.;
}

uint candidates(ivec2 cell,int plane) {
  uvec4 b = uvec4(texelFetch(iGardenTiles,cell+ivec2(plane*64,0),0)*255.+.5);
  return b.x | (b.y<<8u) | (b.z<<16u) | (b.w<<24u);
}

void paintTree(inout vec4 layer, vec2 p, float aa, float tooth, float t, bool reflected) {
  ivec2 cell = ivec2((p-tileOrigin)*40.);
  bool indexed = iGardenIndexed && iScenePass == 1.;
  uint branches = indexed ? candidates(cell,0) : ~0u;
  vec4 bristle = vec4(1.,0.,0.,0.);
  for (int i = 0; i < (Detalhe < 2. ? 18 : boughCount); i++) {
    if ((branches & (1u<<uint(i))) == 0u || (!indexed && !keepBough(i))) continue;
    vec4 frame = brushFrame(p,gardenBough(i),.009 + aa * 2.);
    if (frame.x < bristle.x) bristle = frame;
  }
  if (Troncos >= 1.) {
    Branch left = Branch(vec2(.385,-.108),vec2(.255,.055),.022,.015,.032);
    vec4 frame = brushFrame(p,left,.009 + aa * 2.);
    if (frame.x < bristle.x) bristle = frame;
  }
  if (Troncos == 2.) {
    Branch right = Branch(vec2(.428,-.108),vec2(.58,.052),.019,.013,-.025);
    vec4 frame = brushFrame(p,right,.009 + aa * 2.);
    if (frame.x < bristle.x) bristle = frame;
  }
  if (bristle.x < .009 + aa) {
    float u = bristle.y;
    float width = bristle.w;
    float crosswise = bristle.z;
    float broad = smoothstep(.002,.019,width);
    // The existing branch curves supply along/across coordinates for all three ink loads.
    vec2 fibers = vec2(u * 5. + p.y * 7., crosswise * 540. + p.x * 6.);
    float dry = noise(fibers);
    float caught = noise(fibers + vec2(.72,2.9));
    float pressure = .92 + .14 * noise(vec2(u * 3.1 + 1.9,p.x * 3.));
    float dryStyle = step(1.5,Pintura) * (1. - step(2.5,Pintura));
    float wetStyle = step(2.5,Pintura);
    float ragged = (dry - .47) * (.0015 + .0043 * broad) * (1. + .61 * dryStyle);
    float edge = bristle.x + width * (1. - pressure) + ragged + tooth * .0016;
    float bleed = 1. - smoothstep(-aa,.0026 + .0064 * broad + .007 * wetStyle,edge + .0012);
    float pool = smoothstep(.43,.83,caught);
    paint(layer, mix(vec3(.43,.38,.29), ink, pool * .69), bleed * (.18 + .28 * broad));
    float skip = smoothstep(.51,.90,dry) * smoothstep(.18,.65,caught);
    float body = stroke(edge,aa);
    vec3 soot = mix(vec3(.105,.138,.133),vec3(.29,.259,.202),.18 + .53 * dry);
    paint(layer, soot, body * (.98 - skip * (.53 + .29 * dryStyle) * broad));
    float rim = stroke(abs(edge + .0025) - .00085,aa) * smoothstep(.37,.78,caught);
    paint(layer, ink * .83, rim * broad * .55);
  }
  if (p.y > .060) {
    uint low = indexed ? candidates(cell,1) : ~0u;
    uint high = indexed ? candidates(cell,2) : ~0u;
    if ((low | high) == 0u) return;
    for (int i = 0; i < (Detalhe < 2. ? 13 : (reflected ? 19 : sprayCount)); i++) {
      if (((i < 32 ? low : high) & (1u<<uint(i&31))) == 0u) continue;
      Spray spray = sprayAt(i);
      if (!indexed && !keepSpray(i,spray.bough)) continue;
      paintSpray(layer,p,variantSpray(i,spray),float(i) + 1.,aa,t,reflected);
    }
  }
}

// Uneven exposed rock faces with the top edge picked out in warm dry pigment.
void stoneFace(inout vec4 layer, vec2 p, vec2 center, vec2 radius, float seed, float aa) {
  vec2 q = (p - center) / radius;
  if (max(abs(q.x),abs(q.y)) > 1.36) return;
  float grit = noise(q * vec2(4.,7.) + seed);
  float planes = max(abs(q.x) * .78 + abs(q.y) * .58,
    abs(q.y + .18 * q.x) + .19 * abs(q.x));
  float edge = (planes - .91 + .14 * (grit - .47)) * min(radius.x,radius.y);
  float bevel = smoothstep(-.16,.51,q.y + .20 * q.x);
  vec3 tone = mix(vec3(.14,.22,.20),vec3(.47,.48,.35),bevel * (.49 + .40 * grit));
  float split = smoothstep(.44,.79,noise(vec2(q.x * 5. + .9 * q.y,q.y * 1.6 + seed)));
  paint(layer,tone - vec3(.06,.07,.043) * split,stroke(edge,aa) * .98);
}

void paintLanternIsland(inout vec4 layer, vec2 l, float aa, float t, float tooth) {
  float texture = noise(vec2(l.x * 87., l.y * 183.));
  float bank = oval(l + vec2(.011,.003 + .007 * texture),vec2(.119,.021),.13);
  float rise = oval(l - vec2(.013,.012),vec2(.073,.016),.20);
  paint(layer,mix(ink,moss,smoothstep(-.01,.028,l.y) * (.7 + .23 * texture)),max(bank,rise) * .96);
  stoneFace(layer,l,vec2(-.078,.003),vec2(.043,.014),36.,aa);
  stoneFace(layer,l,vec2(-.052,.014),vec2(.032,.016),19.,aa);
  stoneFace(layer,l,vec2(.048,.008),vec2(.046,.019),4.,aa);
  stoneFace(layer,l,vec2(.087,.002),vec2(.029,.009),13.,aa);
  stoneFace(layer,l,vec2(-.005,.015),vec2(.040,.016),20.,aa);
  stoneFace(layer,l,vec2(.026,.013),vec2(.021,.010),14.,aa);
  for (int i = 0; i < 7; i++) {
    float seed = hash(vec2(float(i) + 17.,2.4));
    float x = mix(-.096,.094,seed);
    vec2 foot = vec2(x,.007 + .011 * (1. - abs(x) / .10));
    if (abs(l.x - foot.x) > .029 || l.y < .014 || l.y > .055) continue;
    float lean = mix(-.021,.016,seed) + .002 * sin(t * .8 + 7. * seed);
    float grass = brush(l,foot,foot + vec2(lean,.012 + .015 * seed),.0012,.00022);
    grass = min(grass,brush(l,foot,foot + vec2(lean * .39 - .008,.020),.00088,.00018));
    paint(layer,mix(moss,leafLight,seed * .67),stroke(grass,aa) * .88);
  }

  vec2 q = l - vec2(-.006,.019);
  if (abs(q.x) > .056 || q.y < -.016) return;
  float lamp = .89 + .045 * sin(t * 5.1) + .036 * sin(t * 7.7 + 1.0);
  vec2 window = q - vec2(0.,.054);
  float glow = exp(-length(window * vec2(1.,1.15)) * 54.);
  paint(layer,vec3(1.,.68,.34),glow * .35 * lamp);
  stoneFace(layer,q,vec2(0.,.002),vec2(.022,.008),20.,aa);
  stoneFace(layer,q,vec2(0.,.011),vec2(.014,.008),17.,aa);
  float post = brush(q,vec2(0.,.011),vec2(0.,.044),.0079,.0048);
  vec3 granite = mix(vec3(.24,.28,.25),vec3(.58,.55,.40),smoothstep(-.006,.004,-q.x));
  paint(layer,granite + tooth * .09,stroke(post,aa));
  stoneFace(layer,q,vec2(0.,.041),vec2(.024,.006),3.,aa);
  float housing = stroke(max(abs(window.x) - .017,abs(window.y) - .014),aa);
  paint(layer,granite * .83,housing);
  float opening = stroke(max(abs(window.x) - .010,abs(window.y + .001) - .008),aa);
  paint(layer,vec3(.99,.70,.35),opening * lamp);
  float wick = oval(window + vec2(0.,.001),vec2(.004,.006),.43);
  paint(layer,vec3(1.,.96,.68),wick * lamp);
  float mullion = stroke(abs(window.x + .003) - .00067,aa) * opening;
  paint(layer,granite * .52,mullion * .64);
  float eave = abs(q.x) / .037;
  float roofY = .083 - .020 * eave + .0075 * eave * eave * eave;
  float roof = stroke(max(abs(q.y - roofY) - mix(.0061,.0025,clamp(eave,0.,1.)),abs(q.x) - .037),aa);
  float upper = smoothstep(-.004,.004,q.y - roofY);
  paint(layer,mix(ink,vec3(.50,.50,.37),upper * (.69 + tooth * .24)),roof);
  stoneFace(layer,q,vec2(0.,.093),vec2(.006,.010),9.,aa);
}

// The tree, island and lantern share the same geometry in the water reflection.
vec4 garden(vec2 p, float aa, float tooth, float t, bool reflected) {
  vec4 layer = vec4(0.);
  vec2 placement = treePlacement;
  float bankX = .405 + (p.x - placement.x) / placement.y;
  if (p.y < shore + .053 && bankX > -.015 && bankX < .78) {
    vec2 island = vec2(bankX,p.y) - vec2(.385,shore + .001);
    float relief = noise(vec2(p.x * 56., p.y * 81.)) - .5;
    float bank = oval(island + vec2(0., .011 * relief), vec2(.364,.024), .063);
    float mound = oval(island - vec2(.059,.013 + .006 * relief), vec2(.214,.021), .13);
    float slope = smoothstep(-.015,.035,island.y);
    paint(layer, mix(ink, moss, slope * (.63 + .22 * relief)), max(bank, mound) * .97);
    float rocks = min(brush(island,vec2(-.261,.007),vec2(-.207,.013),.006,.013),
        brush(island,vec2(.207,.015),vec2(.257,.006),.018,.006));
    paint(layer, mix(ink, vec3(.31,.36,.31), .59 + .24 * relief), stroke(rocks, aa) * .92);
    for (int i = 0; i < 7; i++) {
      float r = hash(vec2(float(i) * 3.7, 8.2));
      vec2 foot = vec2(mix(-.153,.144,r),.017 + .011 * r);
      vec2 tip = foot + vec2(mix(-.019,.016,r),.013 + .017 * r);
      paint(layer, mix(moss, leafLight, r * .45), stroke(brush(island,foot,tip,.0018,.00032), aa) * .93);
    }
  }

  vec2 tree = worldToTree(p,placement);
  if (tree.x > -.52 && tree.x < 1. && tree.y > shore - .005 && tree.y < .65) {
    paintTree(layer,tree,aa,tooth,t,reflected);
  }

  float lanternX = lanternBankX(placement);
  vec2 lantern = p - vec2(lanternX,shore + .004);
  if (variableGarden()) lantern /= mix(.80,1.15,sceneDraw(6.));
  if (abs(lantern.x) < .147 && p.y < .015) {
    paintLanternIsland(layer,lantern,aa,t,tooth);
  }
  return layer;
}

// Short taps along the stroke model pigment dragged by a loaded brush.
float draggedPigment(vec2 bristles) {
  return .53 * noise(bristles) + .29 * noise(bristles - vec2(.61,.31))
    + .18 * noise(bristles - vec2(1.45,.48));
}

vec3 mountainWash(vec3 base, vec2 p, float height, float run, float seed, vec3 pigment, float presence) {
  float below = height - p.y;
  // Extend the body of high peaks into the lower haze, before adding fine pigment.
  float stature = smoothstep(.085,.33,height);
  run += .155 * stature * mix(.64,1.,presence);
  if (below < -.031 || below > run + .04) return base;
  vec2 contour = vec2(p.x, below);
  float deposit = draggedPigment(vec2(contour.x * 7. + seed, contour.y * 65.));
  float rough = noise(vec2(contour.x * 39. + seed, contour.y * 180.));
  float edge = below + (deposit - .50) * .031 + (rough - .5) * .008;
  float diffusion = Pintura > 2.5 ? .031 : .018;
  float wet = smoothstep(-diffusion,diffusion,edge) * (1. - smoothstep(.014,run,below));
  base = mix(base,pigment,wet * (.34 + .29 * deposit));

  // The second wash runs downslope from the crest and pools where the brush lifts.
  float slope = noise(vec2(p.x * 4.1 + seed,4.2)) - .50;
  float pull = p.x * 39. + below * (14. + 90. * slope) + seed;
  float drag = noise(vec2(pull,below * 19.));
  float breakUp = noise(vec2(p.x * 16. - seed,below * 26.));
  float dryEdge = noise(vec2(pull * 1.94 + below * 26.,below * 31. - seed));
  float broken = smoothstep(.57,.86,dryEdge) * smoothstep(.27,.69,breakUp)
    * smoothstep(-.003,.026,edge) * (1. - smoothstep(.035,run * .91,below));
  float flank = smoothstep(.53,.86,drag) * smoothstep(.29,.76,breakUp)
    * smoothstep(-.008,.014,edge) * (1. - smoothstep(.023,run * .85,below));
  float rim = smoothstep(-.007,.007,edge) * (1. - smoothstep(.011,.027,edge));
  vec3 pooled = mix(base,pigment * .70,flank * .43 + rim * .23 * smoothstep(.39,.72,deposit));
  pooled = mix(pooled,pigment * .65,broken * (Pintura == 2. ? .49 : .22));

  if (Detalhe > 0. && stature > .025 && below > .005 && below < run) {
    float descent = below / run;
    float body = smoothstep(.008,.039,below) * (1. - smoothstep(.64,1.,descent));
    float relief = stature * presence * body;
    // The brush follows the broad folds first. A second pass picks out the gullies
    // inside those folds, so the extra detail is concentrated on the taller faces.
    float foldX = p.x * (17. + 4. * stature) + seed + descent * (2.9 + 12. * slope);
    float bend = noise(vec2(foldX * .31 - 2.,descent * 4.3));
    float fold = draggedPigment(vec2(foldX + bend * descent * 2.1,descent * 4.1));
    float gullies = noise(vec2(foldX * 3.1 + bend * 2.4,descent * 6.7 + seed));
    float darkFold = smoothstep(.47,.79,fold) * (.46 + .54 * smoothstep(.42,.78,gullies));
    float paleFace = smoothstep(.45,.78,1. - fold) * (.55 + .45 * deposit);
    pooled = mix(pooled,pigment * .57,darkFold * relief * .52);
    pooled = mix(pooled,mix(pigment,base,.72) + .060,paleFace * relief * .49);

    if (Detalhe > 1.) {
      float fibers = noise(vec2(foldX * 8.4 + bend * 5.9,descent * 12. - seed));
      float dry = smoothstep(.54,.85,fibers) * smoothstep(.31,.67,gullies);
      float cracks = smoothstep(.47,.80,gullies) * dry * (.54 + .46 * breakUp);
      float rockInk = Pintura == 2. ? .48 : .29;
      pooled = mix(pooled,pigment * .55,cracks * relief * rockInk);
    }
  }
  return pooled;
}

struct DistantTree {
  vec2 root;
  float size;
  float lean;
  float distance;
};

const int groveTreeCount = 15;
DistantTree groveTreeAt(int index) {
  switch (index) {
    case 0: return DistantTree(vec2(-.72,-.026),.059,-.23,2.60);
    case 1: return DistantTree(vec2(-.58,-.028),.051,.27,2.42);
    case 2: return DistantTree(vec2(-.49,-.029),.064,-.25,2.44);
    case 3: return DistantTree(vec2(-.33,-.034),.050,.15,2.32);
    case 4: return DistantTree(vec2(-.21,-.035),.064,-.34,2.30);
    case 5: return DistantTree(vec2(.15,-.038),.067,.24,2.19);
    case 6: return DistantTree(vec2(.31,-.036),.047,-.27,2.43);
    case 7: return DistantTree(vec2(.63,-.035),.064,.16,2.34);
    case 8: return DistantTree(vec2(-.55,-.042),.083,-.23,1.78);
    case 9: return DistantTree(vec2(-.43,-.056),.099,.23,1.58);
    case 10: return DistantTree(vec2(-.28,-.066),.108,-.23,1.48);
    case 11: return DistantTree(vec2(.19,-.068),.094,.22,1.68);
    case 12: return DistantTree(vec2(.72,-.091),.123,-.19,1.22);
    case 13: return DistantTree(vec2(-.15,-.088),.137,.22,1.09);
    case 14: return DistantTree(vec2(.023,-.101),.166,-.25,.91);
    default: return DistantTree(vec2(-.72,-.026),.059,-.23,2.60);
  }
}

vec3 paintGrove(vec3 wash, vec2 p, float aa, float reveal, vec3 air) {
  if (reveal < .002 || p.y < shore - .018 || p.y > .23) return wash;
  for (int i = Detalhe < 2. ? 8 : 0; i < groveTreeCount; i++) {
    DistantTree tree = groveTreeAt(i);
    if (variableGarden()) {
      float variation = sceneDraw(float(i) + 53.);
      if (sceneDraw(float(i) + 211.) < .18) continue;
      tree.root.x += (variation - .5) * .19;
      tree.root.y += (sceneDraw(float(i) + 71.) - .5) * .025;
      tree.size *= mix(.73,1.14,variation);
      tree.lean *= variation < .5 ? -1. : 1.;
    }
    vec2 q = (p - tree.root) / tree.size;
    bool distant = tree.distance > 1.7;
    // Leave room for the reused boughs, lean, and soft foliage around the tips.
    vec2 extent = distant ? vec2(1.20,1.19) : vec2(1.80,1.30);
    if (abs(q.x) > extent.x || q.y < -.18 || q.y > extent.y) continue;
    float transmission = exp(-.49 * tree.distance);
    float detail = smoothstep(.053,.162,tree.size);
    float presence = reveal * mix(.35,1.,smoothstep(.03,.67,reveal - .13 * tree.distance));
    float seed = hash(vec2(float(i) + .31,4.9));
    float offset = tree.lean * .68;
    if (distant) {
      vec2 shoulder = vec2(offset,.47);
      vec2 tip = vec2(offset * 1.56,.94);
      float bark = brush(q,vec2(0.),shoulder,.035,.016);
      bark = min(bark,brush(q,shoulder,tip,.018,.006));
      bark = min(bark,brush(q,shoulder,vec2(offset - .35,.74),.015,.004));
      bark = min(bark,brush(q,mix(shoulder,tip,.31),vec2(offset + .27,.79),.014,.003));
      float looseInk = stroke(bark,.052 + aa / tree.size) * smoothstep(-.05,.24,q.y);
      vec3 pigment = mix(air,vec3(.19,.31,.27),transmission);
      wash = mix(wash,pigment,presence * looseInk * .64);
      continue;
    }
    float bank = oval(q - vec2(.015,-.018),vec2(.58,.100),.46);
    vec3 scrub = mix(air,vec3(.42,.49,.38),transmission);
    wash = mix(wash,scrub,presence * bank * (.17 + .26 * detail));

    // Reuse the painted tree's boughs at a smaller scale, with a minimum ink stroke.
    float scale = mix(.49,.54,seed);
    float hand = sceneDraw(float(i) + 240.) < .5 ? 1. : -1.;
    vec2 model = vec2(.405,-.104) + scale * vec2((q.x - offset * q.y) * hand,q.y);
    float inkFloor = max(.0018,aa * scale / tree.size * .63);
    float soft = max(inkFloor * .82,mix(.006,.003,detail));
    float silhouette = 0.;
    float crown = 0.;
    for (int j = 0; j < 12; j++) {
      Branch bough = boughAt(j);
      float span = length(bough.to - bough.from);
      if (span < soft * 5. || bough.width < inkFloor * .79) continue;
      bough.width = max(inkFloor,bough.width);
      bough.tip = max(inkFloor * .57,bough.tip);
      silhouette = max(silhouette,stroke(curvedBrush(model,bough,soft),soft));
      if (j == 4 || j == 7 || j == 8 || j == 11 || j == 13 || j == 14) {
        crown = max(crown,oval(model - bough.to,vec2(.088,.047),.45));
      }
    }
    vec3 wood = mix(air,vec3(.19,.31,.27),transmission);
    float fade = smoothstep(-.06,.18,q.y);
    wash = mix(wash,wood,presence * fade * silhouette * mix(.36,.83,detail));
    float pigment = noise(vec2(q.x * 13. + float(i),q.y * 24.));
    float bloom = smoothstep(.32,.79,crown * pigment) * .82 + crown * .24;
    float leafCover = Folhas * leafGrowth;
    float canopy = min(1.,max(leafCover,Flores));
    float blush = clamp(Flores / max(.01,Flores + leafCover),0.,1.);
    vec3 leaves = mix(vec3(.41,.47,.34),vec3(.74,.41,.40),blush);
    wash = mix(wash,mix(air,leaves,transmission),bloom * presence * mix(.29,.73,detail) * canopy);
  }
  return wash;
}

float starPoints(vec2 p, float aa) {
  vec2 map = p * 36. + vec2(.65 * sin(p.y * 10.),.82 * sin(p.x * 11.));
  if (variableGarden()) map += vec2(iSceneSeed.x,iSceneSeed.w) * 17.;
  vec2 cell = floor(map);
  float seed = hash(cell + vec2(3.7,11.5));
  if (seed < .79) return 0.;
  vec2 center = vec2(.20) + .60 * vec2(hash(cell + 9.14),hash(cell + 25.17));
  float radius = length(fract(map) - center) / 36.;
  float light = smoothstep(.78,.99,seed);
  float point = stroke(radius - mix(.00058,.00188,light),aa);
  return point * (.22 + .57 * light) * smoothstep(.14,.28,p.y);
}

vec4 ridgeHeights(float x) {
  float distant = -.008 + .113 * noise(vec2(x * 2.65 + 7.1, 7.3))
    + .035 * noise(vec2(x * 8.3 + 2., 4.21))
    + .008 * noise(vec2(x * 33., 16.1));
  float near = -.089 + .103 * noise(vec2(x * 3.2 - 6.1, 1.95))
    + .024 * noise(vec2(x * 13., 12.3))
    + .006 * noise(vec2(x * 48., 18.2));
  float spines = .089 * (1. - smoothstep(0.,.39,abs(x + .52)))
    + .103 * (1. - smoothstep(0.,.34,abs(x - .15)));
  distant += spines * .78;
  if (variableGarden() && sceneDraw(26.) > .63) {
    float leftPeak = 1. - smoothstep(0.,.39,abs(x + .51));
    float centerPeak = 1. - smoothstep(0.,.24,abs(x + .05));
    distant += .100 * leftPeak + .139 * centerPeak;
    near += .055 * (1. - smoothstep(0.,.33,abs(x - .18)));
  }
  if (variableGarden()) {
    float width = mix(.23,.69,sceneDraw(12.));
    vec2 peaks = vec2(sceneDraw(13.),sceneDraw(14.)) * 1.44 - .72;
    vec2 sides = abs(x - peaks);
    float ridgeA = 1. - smoothstep(0.,width,sides.x);
    float ridgeB = 1. - smoothstep(0.,width * .73,sides.y);
    float serration = noise(vec2(x * mix(11.,29.,sceneDraw(15.)) + 47. * iSceneSeed.w,6.1));
    distant = -.004 + distant * .57 + ridgeA * mix(.057,.222,iSceneSeed.y)
      + ridgeB * mix(.043,.142,iSceneSeed.w) + serration * .033;
    near += .035 * (noise(vec2(x * 6.2 + 18. * iSceneSeed.y,9.4)) - .5);
  }
  float farRidge = distant + .033 + .021 * noise(vec2(x * 14. - 8.,9.));
  vec2 headlands = (x - vec2(-.77,.07)) * vec2(5.,6.);
  float spur = dot(exp(-headlands * headlands),vec2(.071,.053));
  float headland = distant - .069 + spur;
  return vec4(Detalhe > 0. ? farRidge : distant,distant,
    Detalhe > 1. && spur > .009 ? headland : near,near);
}

float skyline(vec4 ridges) {
  return max(max(ridges.x,ridges.y),max(ridges.z,ridges.w));
}

float cloudDeposit(vec2 p, float drift) {
  float x = p.x - drift;
  float bend = noise(vec2(x * 3.2,p.y * 6.9));
  return draggedPigment(vec2(x * 4.2,p.y * 18. + 1.3 * bend));
}

float ridgeTransmission(vec2 origin, vec2 p) {
  float clearance;
  // Evaluate both samples with the same copy of the ridge code.
  for (int tap = 0; tap < 2; tap++) {
    vec2 samplePoint = mix(origin,p,tap == 0 ? .28 : .64);
    float gap = samplePoint.y - skyline(ridgeHeights(samplePoint.x));
    clearance = tap == 0 ? gap : min(clearance,gap);
  }
  return smoothstep(-.002,.018,clearance);
}

vec3 landscapeWash(vec2 p, float aa, float tooth, float reveal) {
  float sky = sceneSky;
  vec3 horizon = vec3(.95,.85,.71);
  vec3 zenith = vec3(.65,.72,.68);
  vec3 high = vec3(.30,.45,.48);
  vec3 cloudTint = vec3(.96,.89,.75);
  vec3 halo = vec3(1.,.85,.65);
  vec2 lightPosition = vec2(-.301,.258);
  float diskSize = .101;
  if (sky == 1.) {
    horizon = vec3(.99,.77,.61);
    zenith = vec3(.63,.67,.79);
    high = vec3(.37,.42,.62);
    cloudTint = vec3(1.,.84,.81);
    halo = vec3(1.,.80,.57);
    lightPosition.y = .149;
    diskSize = .082;
  } else if (sky == 2.) {
    horizon = vec3(.49,.61,.66);
    zenith = vec3(.24,.37,.52);
    high = vec3(.12,.18,.30);
    cloudTint = vec3(.64,.73,.76);
    halo = vec3(.83,.89,.78);
    lightPosition = vec2(-.39,.307);
    diskSize = .073;
  } else if (sky == 3.) {
    horizon = vec3(.85,.85,.76);
    zenith = vec3(.60,.66,.66);
    high = vec3(.40,.51,.55);
    cloudTint = vec3(.88,.91,.88);
  } else if (sky == 5.) {
    horizon = vec3(.26,.38,.52);
    zenith = vec3(.10,.19,.34);
    high = vec3(.052,.09,.20);
    cloudTint = vec3(.40,.51,.65);
    halo = vec3(.48,.61,.79);
    lightPosition = vec2(-.39,.323);
    diskSize = .064;
  } else if (sky == 6.) {
    horizon = vec3(1.,.67,.47);
    zenith = vec3(.66,.39,.48);
    high = vec3(.30,.25,.40);
    cloudTint = vec3(1.,.71,.58);
    halo = vec3(1.,.72,.40);
    lightPosition = vec2(-.375,.165);
    diskSize = .106;
  }
  if (variableGarden()) {
    lightPosition.x = -sign(treePlacement.y) * mix(.20,.57,sceneDraw(7.));
    lightPosition.y += mix(-.05,.061,sceneDraw(8.));
    diskSize *= mix(.68,1.18,sceneDraw(9.));
    horizon *= mix(vec3(.94,.99,1.06),vec3(1.05,.97,.87),sceneDraw(10.));
  }
  vec3 wash = mix(horizon,zenith,smoothstep(-.07,.63,p.y));
  wash = mix(wash,high,smoothstep(.51,1.60,p.y));
  vec2 sun = p - lightPosition;
  float radius = length(sun);
  vec4 ridges = ridgeHeights(p.x);
  float crest = skyline(ridges);
  // The ridges themselves are opaque. Their washed pigment can still feather into the sky.
  float openSky = smoothstep(0.,max(.0012,aa * 1.45),p.y - crest);
  float againstRidge = p.y - crest;
  float cloudDrift = .012 * iInk.x + iSkyMotion.z;
  if (variableGarden()) cloudDrift -= 3.7 * sceneDraw(11.);
  float deposit = cloudDeposit(p,cloudDrift);
  float cloudCover = smoothstep(.39,.82,deposit) * smoothstep(.005,.155,p.y);
  float nearLight = 0.;
  float lightPassage = 0.;
  float rimLight = 0.;
  vec3 lightTint = sky == 2. || sky == 5. ? vec3(.78,.89,1.) : vec3(1.,.89,.67);
  if (sky != 3. && radius < .52 && p.y > crest - .035) {
    float blockingRidge = skyline(ridgeHeights(lightPosition.x));
    float clearance = lightPosition.y + diskSize - blockingRidge;
    nearLight = smoothstep(.002,.039,clearance)
      * (1. - smoothstep(.032,.175,abs(lightPosition.y - blockingRidge)));
    if (nearLight > .002) {
      float sourceY = min(lightPosition.y + .92 * diskSize,max(lightPosition.y,blockingRidge + .015));
      vec2 source = vec2(lightPosition.x,sourceY);
      lightPassage = ridgeTransmission(source,p);
      float shoulder = smoothstep(-.026,-.004,againstRidge) * (1. - openSky);
      rimLight = shoulder * lightPassage * nearLight * exp(-radius * 6.1);
      // Break up the shafts with the same moving brush marks that form the clouds.
      vec2 direction = p - source;
      float azimuth = atan(direction.y,direction.x + 1e-6);
      float bands = noise(vec2(azimuth * 9.7 + 3.2,6.1));
      float openings = 1. - smoothstep(.30,.71,cloudDeposit(mix(source,p,.56),cloudDrift));
      float shafts = smoothstep(.37,.73,bands) * mix(.34,1.,openings);
      float scatter = smoothstep(diskSize * .49,diskSize * 1.11,radius)
        * (1. - smoothstep(.15,.51,radius));
      wash = mix(wash,lightTint,openSky * lightPassage * nearLight * shafts * scatter * .49);
    }
  }
  float sunlight = iSkyMotion.x;
  halo = mix(halo,vec3(1.,.91,.73),sunlight * (sky == 2. || sky == 5. ? .14 : .27));
  float glow = sky == 5. ? .25 : (sky == 3. ? .17 : .49 + .14 * sunlight);
  wash = mix(wash,halo,glow * openSky * exp(-radius * radius * (sky == 5. ? 24. : 14.)));
  if (sky == 5. && radius > diskSize + .006) {
    wash = mix(wash,vec3(.78,.85,.94),starPoints(p,aa) * openSky * (1. - cloudCover * .82));
  }
  float ochre = draggedPigment(vec2(sun.x * 22.,sun.y * 135. + .85 * sun.x));
  float disk = stroke(radius - diskSize + (ochre - .48) * .005 + tooth * .0017,aa * 1.2);
  vec3 ember = mix(vec3(.73,.29,.23),vec3(.97,.63,.36),smoothstep(-.10,.10,sun.y));
  ember = mix(ember,vec3(.99,.81,.56),smoothstep(.47,.84,ochre) * .40);
  if (sky == 1.) ember = mix(vec3(.88,.40,.30),vec3(1.,.90,.60),ochre);
  if (sky == 2.) ember = mix(vec3(.70,.79,.79),vec3(.99,.96,.81),.47 + .37 * ochre);
  if (sky == 5.) ember = mix(vec3(.72,.77,.85),vec3(.99,.94,.81),.48 + .35 * ochre);
  if (sky == 6.) ember = mix(vec3(.68,.19,.16),vec3(1.,.60,.32),smoothstep(-.10,.08,sun.y));
  ember = mix(ember,halo,sunlight * (sky == 2. || sky == 5. ? .18 : .27));
  if (sky == 3.) disk = 0.;
  disk *= openSky;
  wash = mix(wash,ember,disk * (.91 + .08 * ochre) * (1. - cloudCover * .83));

  // The cloud wash receives light along its thinner edges close to the source.
  float pale = smoothstep(.45,.82,deposit) * smoothstep(.02,.18,p.y);
  pale *= (1. - .52 * smoothstep(.54,.94,p.y)) * (1. - disk * .42);
  float cloudEdge = smoothstep(.35,.46,deposit) * (1. - smoothstep(.58,.80,deposit));
  float silver = cloudEdge * nearLight * lightPassage * openSky * exp(-radius * 5.2);
  cloudTint = mix(cloudTint,lightTint,silver * .77);
  wash = mix(wash,cloudTint,pale * (sky == 5. ? .35 : (sky == 3. ? .92 : .75)) * (.96 + .18 * iSkyMotion.y));
  wash = mix(wash,lightTint,silver * .36);

  vec3 fog = sky == 2. ? vec3(.53,.66,.70) : vec3(.80,.82,.71);
  if (sky == 5.) fog = vec3(.24,.35,.48);
  if (sky == 6.) fog = vec3(.93,.66,.49);
  vec3 air = mix(fog,horizon,.23);
  vec3 rock = sky == 2. ? vec3(.10,.22,.39) : vec3(.23,.37,.38);
  if (sky == 5.) rock = vec3(.057,.109,.23);
  if (sky == 6.) rock = vec3(.29,.24,.32);
  // Mountains sit behind every tree tier. Remote ridges carry less opaque pigment.
  if (Detalhe > 0.) {
    wash = mountainWash(wash,p,ridges.x,.081,19.2,mix(air,rock,.28),.39);
  }
  wash = mountainWash(wash,p,ridges.y,.124,7.1,mix(air,rock,.44),.82);
  vec2 headlands = (p.x - vec2(-.77,.07)) * vec2(5.,6.);
  vec2 peaks = exp(-headlands * headlands);
  float spur = dot(peaks,vec2(.071,.053));
  if (Detalhe > 1. && spur > .009) {
    vec3 secondWash = mountainWash(wash,p,ridges.z,.094,11.4,mix(air,rock,.52),.63);
    wash = mix(wash,secondWash,smoothstep(.009,.049,spur) * .82);
  }
  wash = mountainWash(wash,p,ridges.w,.112,2.7,mix(air,rock,.61),.91);
  wash = mix(wash,lightTint,rimLight * (.47 + .10 * sunlight));
  float mist = 1. - smoothstep(shore + .008,-.012,p.y);
  wash = mix(wash,fog,mist * .72);
  return paintGrove(wash,p,aa,reveal,air);
}

float glide(float age, float id, bool leaf) {
  if (!leaf) return .026 * age + .014 * (sin(age * 1.8 + id) - sin(id));
  float wind = windStrength();
  float breeze = .057 + .012 * mod(id,3.) + .091 * wind;
  if (Vento == 1.) breeze *= 1.35;
  if (Vento == 2.) breeze *= .53;
  if (Vento == 3.) breeze *= 1.98;
  float caught = smoothstep(0.,1.3,age);
  return age * breeze * (.57 + .43 * caught);
}

// A fourth 64x32 plane follows the falling leaves every frame. The cell
// extents include a small rounding margin around the original clip tests.
const vec2 fallOrigin = vec2(-1.2,-.42);
const vec2 fallCell = vec2(.05,.04);
uint fallMask;
vec3 falling(vec3 pigment, vec2 p, float t, float aa) {
  bool building = iScenePass == 4.;
  if (!building && (p.x < -1.2 || p.x > 1.74 || p.y < -.40 || p.y > .61)) return pigment;
  uint nearby = iGardenIndexed && iScenePass == 2. ? candidates(ivec2((p-fallOrigin)/fallCell),3) : ~0u;
  if (nearby == 0u) return pigment;
  for (int i = 0; i < sheddingSprays.length(); i++) {
    if (i >= 8 && Vento != 3.) break;
    if ((nearby & (1u<<uint(i))) == 0u) continue;
    float id = float(i);
    int sprayId = sheddingSprays[i];
    Spray source = sprayAt(sprayId);
    if (!keepSpray(sprayId,source.bough)) continue;
    source = variantSpray(sprayId,source);
    bool leaf = source.leafTip;
    float visible = clamp(leaf ? Folhas * leafGrowth : Flores,0.,1.);
    if (visible <= 0.) continue;
    float clock = t + .6 + id * 2.73, period = 17.5 + id * .62;
    float age = mod(clock,period);
    float flight = leaf ? 7.7 + .23 * id : 5.9 + .38 * id;
    float impact = age - flight;
    if (impact > 5.) continue;

    float birth = t - age;
    // Keep the same pigment in flight and while drifting on the water.
    float markId = id + 16. * floor(clock / period);
    float landingY = shore - .070 - .017 * mod(id * 2.,5.);
    vec2 root = along(gardenBough(source.bough),source.attachment);
    vec2 tip = sprayTip(root + source.reach,source.size,birth,float(sprayId) + 1.,source.bough);
    if (leaf) tip += normalize(tip - root) * (.013 * source.size);
    tip = treeToWorld(tip);
    vec2 center = tip;
    if (impact < 0.) {
      float u = age / flight;
      float flutter = leaf ? sin(age * 3.1 + id) * .015 * sin(3.14159 * u) : 0.;
      if (Vento == 3. && leaf) flutter *= 1.85;
      float drop = leaf ? u * (.33 + .67 * u) : u * (.64 + .36 * u);
      center.x += glide(age,id,leaf);
      center.y = mix(tip.y,landingY,drop) + flutter;
      vec2 q = p - center;
      if (building) {
        if (all(lessThanEqual(abs(q),vec2(.02301,.02001)+.5*fallCell))) fallMask |= 1u<<uint(i);
        continue;
      }
      if (abs(q.x) > .023 || abs(q.y) > .020) continue;
      float settle = smoothstep(flight - .35,flight,age);
      float angle = (.95 * sin(age * 2.1 + id) + age * .52 - .3) * (1. - settle);
      float c = cos(angle), s = sin(angle);
      q = mat2(c,s,-s,c) * q;
      q.y += q.x * q.x * (leaf ? 37. : 70.);
      vec2 size = leaf ? vec2(.013,.0048) : vec2(.0061,.0035);
      size.y = mix(size.y * (.45 + .55 * abs(cos(age * 2.3 + id))),.0029,settle);
      float mark = oval(q,size,clamp(aa / size.y,.22,.76));
      if (!leaf && settle < 1.) {
        float second = oval(q - vec2(-.003,.004),vec2(.0032,.00245),.33);
        mark = max(mark,second * (1. - settle) * .82);
      }
      vec3 tint = leaf ? mix(moss,vec3(.62,.55,.27),.37 + .19 * s) : rose;
      float exitFade = leaf ? 1. - smoothstep(1.16,1.54,center.x) : 1.;
      pigment = mix(pigment,elementColor(markId,tint,!leaf),mark * .84 * visible * exitFade * smoothstep(0.,.22,age));
    } else {
      center += vec2(glide(flight,id,leaf),landingY - tip.y);
      float slide = impact * (leaf ? .012 + .016 * iWaterMotion.x : .006);
      vec2 d = p - center;
      if (building) {
        if (d.x >= -.18501 && d.x <= max(.16,slide + .016)+.02501 && abs(d.y) <= .07501)
          fallMask |= 1u<<uint(i);
        continue;
      }
      if (d.x < -.16 || d.x > max(.16,slide + .016) || abs(d.y) > .055) continue;
      float r = length(d * vec2(1.,3.1));
      float wave = .012 + .025 * impact;
      float rings = 1. - smoothstep(.003,.013,abs(r - wave));
      rings += .45 * (1. - smoothstep(.002,.010,abs(r - wave * .67)));
      float fade = 1. - smoothstep(.08,4.9,impact);
      pigment = mix(pigment,paper + .056,rings * fade * .22 * visible);
      d.x -= slide;
      float floating = oval(d,vec2(.009,.0029),.34);
      pigment = mix(pigment,elementColor(markId,leaf ? moss : rose,!leaf),floating * fade * .81 * visible);
    }
  }
  return pigment;
}

vec3 seasonalLeaves(vec3 pigment, vec2 p, float t, float aa) {
  if (iSeasonMotion.z <= 0. || p.y > .64 || p.y < shore - .27) return pigment;
  float elapsed = iSeasonMotion.y;
  for (int i = 0; i < sprayCount; i++) {
    float id = float(i) + 1.;
    float seed = hash(vec2(id,18.7));
    float delay = .83 * seed;
    float age = elapsed - delay;
    if (age <= 0.) continue;
    Spray spray = sprayAt(i);
    if (!keepSpray(i,spray.bough)) continue;
    spray = variantSpray(i,spray);
    Branch bough = gardenBough(spray.bough);
    vec2 root = along(bough,spray.attachment);
    vec2 tip = sprayTip(root + spray.reach,spray.size,t - age,id,spray.bough);
    vec2 origin = treeToWorld(mix(root,tip,.55 + .36 * seed));
    float flight = mix(1.25,2.05,seed);
    float progress = min(age / flight,1.);
    float landed = max(0.,age - flight);
    float landingY = shore - mix(.028,.20,seed);
    vec2 center = vec2(origin.x + glide(progress * flight,id,true) + landed * .018,
      mix(origin.y,landingY,progress * mix(.38,1.,progress)));
    vec2 q = p - center;
    if (abs(q.y) > .036 || abs(q.x) > .063) continue;
    float flutter = sin(age * 9. + id) * (1. - progress);
    q.x += .013 * flutter;
    q.y += q.x * (.34 * flutter + .19);
    vec2 size = vec2(mix(.006,.012,seed),mix(.003,.0045,abs(flutter)));
    float leaves = oval(q,size,.29 + aa * 35.);
    leaves = max(leaves,oval(q - vec2(.017,-.013) * (1. + progress),size * .84,.37));
    leaves = max(leaves,oval(q + vec2(.014,-.015) * (1. + progress),size * .72,.41));
    float opacity = smoothstep(0.,.13,age) * (1. - smoothstep(2.85,3.6,elapsed));
    vec3 tint = elementColor(id,mix(leafShade,leafLight,.22 + .65 * seed));
    pigment = mix(pigment,tint,leaves * opacity * min(1.,iSeasonMotion.z * 1.6));
  }
  return pigment;
}

// Overlapping broad petals painted from the far side of the lotus to its front.
struct LotusPetal {
  vec2 foot;
  vec2 tip;
  float width;
  float light;
};

const int lotusPetalCount = 7;
LotusPetal lotusPetalAt(int index) {
  switch (index) {
    case 0: return LotusPetal(vec2(-.005,.009),vec2(-.037,.026),.0077,.30);
    case 1: return LotusPetal(vec2(-.006,.010),vec2(-.024,.041),.0086,.58);
    case 2: return LotusPetal(vec2(.002,.012),vec2(.006,.050),.0094,.79);
    case 3: return LotusPetal(vec2(.008,.011),vec2(.030,.039),.0091,.66);
    case 4: return LotusPetal(vec2(.012,.009),vec2(.043,.024),.0075,.55);
    case 5: return LotusPetal(vec2(.002,.007),vec2(-.020,.028),.0107,.77);
    case 6: return LotusPetal(vec2(.006,.006),vec2(.024,.029),.0109,.94);
    default: return LotusPetal(vec2(-.005,.009),vec2(-.037,.026),.0077,.30);
  }
}

vec3 lotusPaint(vec3 pigment, vec2 p, float t, float aa, float tooth, vec2 lotusGrowth) {
  float radius = length(p * vec2(1.,3.1));
  float ring = .5 + .5 * cos(radius * 142. - t * 1.02);
  pigment += pow(ring, 7.) * .052 * exp(-radius * 10.);
  if (abs(p.x) > .091 || abs(p.y) > .061) return pigment;

  vec2 pad = p + vec2(.004,.006);
  vec2 local = pad / vec2(.077,.018);
  float edge = (length(local) - 1.) * .018 + tooth * .002;
  float notch = pad.x - abs(pad.y) * 3.1 - .012;
  float mask = stroke(max(edge,notch),aa);
  float veins = cos(atan(local.y,local.x + 1e-7) * 13. + length(local) * 2.);
  vec3 green = mix(leafShade, leafLight, .22 + .32 * smoothstep(-.8,1.,local.y));
  green += smoothstep(.84,1.,veins) * .092 * smoothstep(.18,.54,length(local));
  green += tooth * .048;
  pigment = mix(pigment,green,mask * .96 * min(lotusGrowth.x,1.));

  for (int i = 0; i < lotusPetalCount; i++) {
    LotusPetal petal = lotusPetalAt(i);
    vec2 axis = petal.tip - petal.foot;
    vec2 offset = p - petal.foot;
    float u = dot(offset,axis) / dot(axis,axis);
    float side = dot(offset, across(normalize(axis))) - .015 * u * (1. - u);
    float spread = petal.width * sin(3.14159 * clamp(u,0.,1.)) * (1.27 - .50 * u);
    float outline = stroke(max(abs(side) - spread,max(-u,u - 1.) * length(axis)),aa);
    vec3 tint = mix(vec3(.52,.20,.31), mix(rose,vec3(1.,.85,.72),petal.light),
      smoothstep(-.06,.96,u));
    if (dynamicColors()) tint = mix(tint,elementColor(float(i),true),.65);
    tint += .10 * smoothstep(.36,.91,u) * stroke(abs(side) - .001,aa) + tooth * .039;
    pigment = mix(pigment,tint,outline * .96 * min(lotusGrowth.y,1.));
  }
  return pigment;
}

vec3 paintFish(vec3 surface, vec2 p, float t, float aa, float viewWidth) {
  if (Peixes < 1. || p.y > -.202 || p.y < -.487) return surface;
  for (int i = 0; i < int(Peixes); i++) {
    float id = float(i);
    float seed = hash(vec2(id + .7,5.7));
    bool wideRoute = i % 2 == 0;
    // A closed path on the horizontal pond plane, with its wide turns offscreen.
    // The shorter routes turn in view and fade beneath the darker water.
    float phase = t * mix(.212,.255,seed) + id * 2.18 + 1.03
      + .086 * sin(t * .47 + id * .91);
    float span = viewWidth * mix(.30,.38,seed);
    if (wideRoute) span = .5 * viewWidth + .12;
    float pondZ = .38 * sin(phase);
    float near = .50 + pondZ / .76;
    float distance = pow(near,1.34);
    vec2 center = vec2(span * cos(phase) + (wideRoute ? .035 : -.039),
      -.225 - .213 * distance - .017 * seed + .008 * sin(phase * 2. + id));
    vec2 offset = p - center;
    if (abs(offset.x) > .105 || abs(offset.y) > .044) continue;

    // Undo foreshortening to construct the fish and its bend on the water plane.
    float compression = (.213 * 1.34 / .76) * pow(max(.055,near),.34);
    vec2 velocity = vec2(-span * sin(phase),
      .38 * cos(phase) - .016 * cos(phase * 2. + id) / compression);
    vec2 acceleration = vec2(-span * cos(phase),-.38 * sin(phase));
    float speed = length(velocity);
    vec2 heading = velocity / max(speed,.001);
    vec2 planar = vec2(offset.x,-offset.y / compression);
    float size = mix(.70,1.06,near) * mix(.91,1.20,seed);
    vec2 q = vec2(dot(planar,heading),dot(planar,across(heading))) / size;
    float curvature = clamp(dot(acceleration,across(heading)) / max(.016,speed * speed),-5.6,5.6);
    float tail = clamp(-q.x,0.,.072);
    float wag = sin(t * mix(7.3,8.9,seed) - tail * 44. + id * 2.63);
    // The head holds the tangent. The bend and the swimming wave build toward the tail.
    q.y -= .53 * curvature * tail * tail
      + wag * (.003 + .013 * smoothstep(.018,.069,tail)) * smoothstep(.001,.063,tail);

    float obscure = wideRoute ? .45 + .50 * near : smoothstep(.125,.48,near);
    float seen = obscure * mix(.82,1.05,seed);
    if (seen < .006) continue;
    float soft = clamp(aa * 27. / (size * max(.3,compression)),.12,.33);
    float body = oval(q - vec2(.005,0.),vec2(.041,.014),soft);
    float peduncle = oval(q - vec2(-.034,0.),vec2(.016,.0068),soft + .08);
    body = max(body,peduncle * .90);

    // Paired translucent tail lobes and pectoral fins overlap the tapered body.
    float tailFin = max(oval(q - vec2(-.058,.0075),vec2(.020,.0063),soft + .15),
      oval(q - vec2(-.061,-.0071),vec2(.018,.0055),soft + .16));
    float finSweep = .0017 * sin(t * 4.3 + id);
    float pectoral = max(
      oval(q - vec2(.007,.014),vec2(.014,.0058),soft + .12),
      oval(q - vec2(.012 + finSweep,-.013),vec2(.014,.0054),soft + .13));
    vec2 marking = q + .0025 * vec2(sin(q.y * 280. + id),sin(q.x * 125. + id * 2.));
    float crown = oval(marking - vec2(.029,.002),vec2(.014,.0068),.37);
    float saddle = oval(marking + vec2(.002,.005 - .003 * sin(id)),vec2(.011,.009),.35);
    float rear = oval(marking + vec2(.020,-.003),vec2(.008,.0064),.42);
    vec3 ivory = vec3(.83,.75,.58);
    vec3 vermilion = elementColor(-1.-id,vec3(.66,.25,.16),true);
    vec3 koi = mix(ivory,vermilion,max(crown,max(saddle,rear)));
    if (i % 3 == 2) koi = mix(vec3(.20,.37,.42),koi,.37);
    surface = mix(surface,ivory * .78,max(tailFin,pectoral * .87) * seen * .38);
    surface = mix(surface,koi,body * seen * mix(.46,.74,near));
    float gill = oval(q - vec2(.022,0.),vec2(.0016,.0101),soft + .20) * body;
    float eye = oval(vec2(q.x,abs(q.y)) - vec2(.032,.0088),vec2(.0022,.00165),.55);
    surface = mix(surface,ink,(eye * .48 + gill * .14) * seen);
  }
  return surface;
}

vec3 rainMarks(vec3 water, vec2 p, float t, float aa) {
  for (int i = 0; i < 7; i++) {
    float id = float(i);
    float period = 2.8 + .22 * id;
    float beat = (t + id * 1.13) / period;
    float seed = floor(beat);
    float age = fract(beat);
    vec2 center = vec2(hash(vec2(seed,id + 8.)) * 1.53 - .765,
      shore - .032 - .29 * hash(vec2(id + 90.,seed)));
    vec2 delta = (p - center) * vec2(1.,3.65);
    if (max(abs(delta.x),abs(delta.y)) > .14) continue;
    float radius = length(delta);
    float line = stroke(abs(radius - .134 * age) - .0020,aa * 2.);
    float fade = smoothstep(0.,.10,age) * (1. - smoothstep(.28,.94,age));
    water = mix(water,vec3(.88,.91,.85),line * fade * .39);
  }
  return water;
}

vec3 paintedStage(vec2 p, float aa, float t, float reveal, bool reflected) {
  float tooth = noise(p * 246.) - .5;
  vec4 scene = garden(p,aa,tooth,t,reflected);
  return landscapeWash(p,aa,tooth,reveal) * (1. - scene.a) + scene.rgb;
}

vec3 printFilter(vec3 pigment, vec2 p, vec2 sheet, float tooth) {
  if (Filtro < .5 || Intensidade <= 0.) return pigment;
  float light = dot(pigment,vec3(.2126,.7152,.0722));
  vec3 filtered = pigment;
  if (Filtro == 1.) {
    vec3 cobalt = mix(vec3(.052,.097,.195),vec3(.32,.55,.70),smoothstep(.10,.70,light));
    vec3 dyed = mix(cobalt,vec3(.91,.94,.87),smoothstep(.40,.92,light));
    // Keep a little of the vermilion that the indigo wash would leave on the page.
    float red = smoothstep(.11,.40,pigment.r - pigment.b);
    filtered = mix(dyed,pigment,red * .37);
  } else if (Filtro == 2.) {
    float green = smoothstep(-.035,.11,pigment.g - .5 * (pigment.r + pigment.b));
    float saturated = smoothstep(.027,.15,max(pigment.r,pigment.g) - pigment.b);
    vec3 copper = mix(vec3(.16,.15,.13),vec3(.89,.45,.21),smoothstep(.10,.71,light));
    filtered = mix(pigment * vec3(1.04,.98,.90),copper,green * saturated * .87);
    float pooling = smoothstep(.28,.70,light) * (1. - smoothstep(.79,.97,light));
    filtered += vec3(.046,.018,-.022) * pooling;
  } else if (Filtro == 3.) {
    // Discrete ink densities with a broken, directional grain inside each pass.
    float brayer = noise(sheet * vec2(78.,410.)) - .5;
    float plate = clamp(light * 6. + .42 * brayer + .18 * tooth,0.,5.998);
    float steps = (floor(plate) + smoothstep(.30,.72,fract(plate))) / 6.;
    float vermilion = smoothstep(.095,.34,pigment.r - pigment.g);
    vec3 darkInk = mix(vec3(.075,.129,.143),vec3(.41,.14,.10),vermilion);
    filtered = mix(darkInk,vec3(.96,.89,.71),steps);
    filtered -= vec3(.040,.029,.018) * smoothstep(.20,.44,brayer) * (1. - steps);
  } else if (Filtro == 4.) {
    float silk = noise(sheet * vec2(35.,112.));
    vec2 glowCenter = sceneSky == 2. ? vec2(-.39,.307) : vec2(-.301,sceneSky == 1. ? .149 : .258);
    vec2 veil = (p - glowCenter) * vec2(1.,1.55);
    float scatter = exp(-dot(veil,veil) * 5.4);
    float mist = .13 * scatter + .045 + .075 * silk;
    vec3 lightInk = sceneSky == 2. ? vec3(.76,.86,.94) : vec3(1.,.91,.77);
    filtered = mix(pigment * vec3(1.005,1.02,1.03),lightInk,mist);
  } else {
    float stains = noise(sheet * vec2(5.3,7.7) + vec2(2.7,-.3));
    float flecks = noise(sheet * vec2(340.,490.));
    float exposed = smoothstep(.38,.87,light);
    vec3 tint = mix(vec3(.16,.11,.077),vec3(.93,.80,.58),pow(max(light,0.),.91));
    filtered = mix(tint,pigment,.29) - vec3(.079,.063,.041)
      * (smoothstep(.53,.82,stains) + .31 * smoothstep(.79,.97,flecks)) * exposed;
  }
  return mix(pigment,filtered,Intensidade);
}

vec2 shorelineRipples(vec2 p, float depth, float flow, float t, float mode) {
  float reach = Ondulacoes == 0. ? .105 : (Ondulacoes == 2. ? .345 : .220);
  if (depth > reach) return vec2(0.);
  vec2 placement = treePlacement;
  float island = 1. - smoothstep(.12,.35,abs(p.x - placement.x));
  float lantern = 1. - smoothstep(.047,.163,abs(p.x - lanternBankX(placement)));
  float bank = max(island * .84,lantern);
  float contact = smoothstep(.001,.016,depth);
  float falloff = 1. - smoothstep(.022,reach,depth);
  float amplitude = contact * falloff * (.38 + .62 * bank) * mix(.62,1.,mode);

  float rough = noise(vec2(flow * 5.3,depth * 26.));
  if (Ondulacoes == 0.) {
    // Small waves around the stones, with long calm gaps.
    float thin = smoothstep(.29,.81,rough);
    float phase = depth * pondCalmFrequency + flow * 11. + rough * 1.8 - t * pondCalmSpeed;
    float packet = amplitude * thin * mix(.38,1.,bank);
    return packet * vec2(pondCalmDisplacement * sin(phase),.58 * cos(phase));
  }

  // Unequal waves run out from the bank while the current carries them sideways.
  float phase = depth * (pondMediumFrequency + 24. * rough) + flow * 14. - t * (pondMediumSpeed + .19 * mode);
  float crossed = depth * pondCrossFrequency - flow * 9. + 2.5 * rough - t * pondCrossSpeed;
  if (Ondulacoes == 2.) {
    // A broader third wake breaks up the smaller crests as wind catches the water.
    float wake = depth * (pondWindFrequency + 27. * rough) + flow * 22. + 2.8 * rough - t * pondWindSpeed;
    float breeze = .70 + .39 * windStrength();
    float coverage = mix(.49,1.,smoothstep(.19,.74,rough));
    float height = .48 * sin(phase) + .25 * sin(crossed) + .27 * sin(wake);
    float facing = .44 * cos(phase) + .30 * cos(crossed) + .26 * cos(wake);
    return amplitude * breeze * coverage * vec2(.009 * height,1.30 * facing);
  }
  return amplitude * vec2(.0054 * (.73 * sin(phase) + .27 * sin(crossed)),
    .62 * cos(phase) + .38 * cos(crossed));
}

void main() {
  // Keep paper, falling foliage, water and fish at presentation resolution.
  bool scaled = iScenePass == 1. && iGardenSize.x > 0.;
  vec2 uv = gl_FragCoord.xy / iResolution.xy;
  if (scaled) uv.x = gl_FragCoord.x / iGardenSize.x;
  float aspect = iResolution.x / iResolution.y;
  float viewWidth = max(1.39, aspect);
  float narrow = 1. - smoothstep(1.39,1.77,aspect);
  viewSize = vec2(viewWidth,viewWidth / aspect);
  viewCenter = narrow * vec2(.074,-.04 * viewSize.y);
  vec2 p = (uv - .5) * viewSize + viewCenter;
  float aa = viewWidth / iResolution.x;
  float t = iInk.x;
  // One stable composition per scene, shared by the painting and its reflection.
  Troncos = 0.;
  Porte = 0.;
  Galhos = 1.;
  Copa = 1.;
  Folhas = 1.;
  Flores = 1.;
  float reveal = 0.;
  if (variableGarden()) {
    Troncos = floor(sceneDraw(27.) * 3.);
    Porte = floor(sceneDraw(28.) * 4.);
    Galhos = floor(sceneDraw(29.) * 3.);
    Copa = mix(.36,1.92,sceneDraw(30.));
    Folhas = mix(.48,1.65,sceneDraw(31.));
    Flores = mix(.35,1.75,sceneDraw(32.));
    if (Arvores == 1.) reveal = mix(.74,1.,sceneDraw(17.));
  }
  if (iScenePass == 3.) {
    color = indexGarden(aa);
    return;
  }
  // Reuse the scene settings in the painting, water and falling foliage.
  treePlacement = treeMap();
  treeScaleX = treePlacement.y * treeWidth();
  treeScaleY = treeHeight();
  treeBend = variableGarden() ? .16 * sceneDraw(4.) - .08 : 0.;
  treeLean = Porte == 1. ? sign(treePlacement.y) * .30 : 0.;
  sceneSky = skyMode();
  sceneWater = waterMode();
  vec2 lotusGrowth = vec2(Folhas,Flores);
  leafGrowth = iSeasonMotion.w > .5 ? iSeasonMotion.x : 1. - Estacao;
  if (iScenePass == 4.) {
    fallMask = 0u;
    vec2 cell = gl_FragCoord.xy - vec2(192.,0.);
    falling(vec3(0.),fallOrigin + cell * fallCell,t,aa);
    color = vec4(float(fallMask & 255u),float(fallMask>>8u),0.,0.)/255.;
    return;
  }
  float sceneHeight = ceil(iResolution.y * .8) * aa;
  float depth = shore - p.y;
  vec2 sourceUv = vec2(uv.x,-depth / sceneHeight);
  float mode = sceneWater == 0. ? .43 : (sceneWater == 2. ? 1.17 : 1.);
  float flow = p.x;
  vec2 ripple = vec2(0.);
  vec2 mirror = p;
  if (iScenePass != 1. && depth > 0.) {
    float lane = mix(.27,1.15,smoothstep(.014,.44,depth))
      * mix(.81,1.18,noise(vec2(depth * 15.,6.2)));
    // Integrate travel so energy changes do not move the reflection itself.
    flow -= pondCurrentSpeed * mode * lane * ((Vento == 3. ? .347 : .268) * t + iWaterMotion.y);
    ripple = lakeRipples * shorelineRipples(p,depth,flow,t * .55,mode);
    float depthShape = noise(vec2(p.x * 9.,depth * 26.)) - .5;
    mirror = vec2(p.x - mode * (.002 + .015 * depth),
      shore + depth * (pondMirrorStretch + .047 * depthShape) + ripple.x);
  }
  // Keep one call site for the painting so drivers can inline it only once.
  bool scenePass = iScenePass == 1.;
  bool sampledScene = iScenePass == 2.;
  bool reflected = !scenePass && depth > 0.;
  vec3 painted = vec3(0.);
  if (scenePass || (!reflected && (!sampledScene || sourceUv.y > 1.)) ||
      (reflected && !sampledScene && depth < .62)) {
    float row = scaled ? gl_FragCoord.y * (ceil(iResolution.y * .8) / iGardenSize.y) : gl_FragCoord.y;
    vec2 position = scenePass ? vec2(p.x,shore + row * aa) : (reflected ? mirror : p);
    float softness = reflected ? aa * 1.45 + smoothstep(0.,.18,depth) * (.0026 + depth * .021) : aa;
    painted = paintedStage(position,softness,t,reveal,reflected);
  }
  if (iScenePass == 1.) {
    color = vec4(painted,1.);
    return;
  }
  float tooth = noise(p * 246.) - .5;
  vec3 pigment;
  if (p.y >= shore) {
    pigment = sampledScene && sourceUv.y <= 1. ? texture(iScene,sourceUv).rgb : painted;
  } else {
    float current = draggedPigment(vec2(flow * 8.5,depth * 99. / (1. + depth * .51)));
    float washShift = noise(vec2(flow * 3.7,depth * 24.));
    // The underlying reflected picture stays anchored. Passing water redistributes
    // the ink into fixed downstream samples instead of shifting the whole image.
    vec3 reflection = vec3(pondDistantReflectionR,pondDistantReflectionG,pondDistantReflectionB);
    if (depth < .62) {
      vec3 mirrored;
      if (iScenePass == 2.) {
        // The visible painting and the water read the same texture before paper grain.
        vec2 reflectedUv = vec2(uv.x + (mirror.x - p.x) / viewWidth,(mirror.y - shore) / sceneHeight);
        float blur = smoothstep(.006,.29,depth) * (.62 + .38 * mode);
        vec2 spread = vec2((.005 + .009 * depth) / viewWidth,.0014 / sceneHeight) * blur;
        vec3 direct = texture(iScene,reflectedUv).rgb;
        vec3 trailing = texture(iScene,reflectedUv - spread).rgb * .58
          + texture(iScene,reflectedUv - spread * 2.2).rgb * .30
          + texture(iScene,reflectedUv + vec2(0.,spread.y)).rgb * .12;
        mirrored = mix(direct,trailing,blur * (.42 + .30 * current));
      } else mirrored = painted;
      reflection = mix(mirrored,reflection,smoothstep(.43,.62,depth));
    }
    float sky = sceneSky;
    vec3 shallows = sky == 2. ? vec3(.42,.56,.64) : vec3(pondShallowsDayR,pondShallowsDayG,pondShallowsDayB);
    vec3 deepWater = vec3(pondDeepDayR,pondDeepDayG,pondDeepDayB);
    if (sky == 5.) {
      shallows = vec3(pondShallowsNightR,pondShallowsNightG,pondShallowsNightB);
      deepWater = vec3(pondDeepNightR,pondDeepNightG,pondDeepNightB);
    }
    if (sky == 6.) {
      shallows = vec3(pondShallowsWarmR,pondShallowsWarmG,pondShallowsWarmB);
      deepWater = vec3(pondDeepWarmR,pondDeepWarmG,pondDeepWarmB);
    }
    vec3 water = mix(shallows,deepWater,smoothstep(.015,.44,depth));
    water = mix(water, vec3(.14,.27,.31), smoothstep(.47,1.34,depth));
    float bandDepth = 134. * depth / (1. + .59 * depth);
    float ribbons = draggedPigment(vec2(flow * 11.8,bandDepth + 2.3 * washShift));
    float ribbonBreaks = smoothstep(.23,.80,noise(vec2(flow * 4.6,depth * 26.)));
    float reflectance = mix(pondNearReflect,pondFarReflect,smoothstep(0.,.57,depth)) * mix(.86,1.09,current);
    if (sceneWater == 0.) reflectance = min(.93,reflectance * 1.23);
    vec3 filtered = mix(reflection,reflection * vec3(.86,.96,1.06),iWaterMotion.x * .26);
    pigment = mix(water,filtered,reflectance);
    pigment = paintFish(pigment,p,t,aa,viewWidth);
    float glint = mix(pondNearGlint,pondFarGlint,smoothstep(.4,1.2,depth)) * (.46 + .68 * ribbonBreaks);
    // A long breeze breaks the reflected ink into shorter, drier strokes.
    // Keep the mirror setting and the sampled shoreline still.
    float dry = sceneWater == 0. ? 0. : (.5 + .5 * sin(.23*t + 3.6*flow + 2.*depth)) * windStrength();
    float pools = smoothstep(.53 + .068*dry,.76 + .025*dry,ribbons)
                - (.47 + .15*dry) * smoothstep(.51,.84,1. - ribbons);
    pools += .23 * smoothstep(.59,.85,current);
    pigment += vec3(.85,.94,.92) * pools * glint * (sceneWater == 0. ? .52 : 1.);
    // Broken watercolor reflections use the existing paper and current fields.
    float glints=smoothstep(.66,.88,ribbons)*ribbonBreaks*smoothstep(.01,.14,depth);
    pigment+=mix(shallows,vec3(1.,.87,.64),.54)*glints*.105;
    pigment*=1.-.075*(1.-ribbonBreaks)*smoothstep(.38,.70,reflectance);
    pigment += ripple.y * vec3(pondRippleGlintR,pondRippleGlintG,pondRippleGlintB);
    pigment += exp(-depth * 173.) * vec3(.094,.090,.058);
    if (sceneWater == 2.) pigment = rainMarks(pigment,p,t,aa);
    vec2 padCenter = vec2(-.28,-.341);
    if (variableGarden()) padCenter = vec2(-.47 + .89 * sceneDraw(16.),-.29 - .098 * sceneDraw(24.));
    vec2 lotus = p - padCenter;
    if (abs(lotus.x) < .40 && abs(lotus.y) < .15) {
      pigment = lotusPaint(pigment,lotus,t,aa,tooth,lotusGrowth);
    }
  }
  pigment = falling(pigment,p,t,aa);
  pigment = seasonalLeaves(pigment,p,t,aa);
  float grain = hash(floor(gl_FragCoord.xy)) - .5;
  vec2 paperCoord = vec2(p.x + .73 * p.y,p.y - .25 * p.x);
  float paperFibers = noise(paperCoord * vec2(187.,650.)) - .5;
  float margin = smoothstep(.31, .74, length(uv - .5));
  float paperGrain = (.011 * grain + .031 * tooth + .027 * paperFibers) * mix(.67,1.,Detalhe * .5);
  if (Pintura == 1.) {
    float value = dot(pigment,vec3(.2126,.7152,.0722));
    pigment = mix(vec3(.067,.084,.087),vec3(.96,.92,.82),smoothstep(.060,.93,value));
  } else if (Pintura == 2.) {
    paperGrain *= 1.61;
    pigment = mix(pigment,paper,smoothstep(.15,.48,paperFibers + tooth * .37) * .18);
  } else if (Pintura == 3.) {
    paperGrain *= .76;
    pigment = mix(pigment,paper,.041 + .07 * noise(p * 38.));
  }
  pigment = printFilter(pigment,p,paperCoord,tooth);
  color = vec4(pigment * (1. - .055 * margin) + paperTexture * paperGrain * vec3(1.,.93,.82),1.);
}
