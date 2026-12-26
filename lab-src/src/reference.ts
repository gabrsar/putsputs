import { getLocale, translate, type Locale } from './i18n';
import { referenceText as copy } from './referenceText';
import { baseDefaults, shapeDefaults, waveDefaults, type Address } from './preset';

export type Entry = { name: string; group: string; syntax: string; description: string; typical: string; example?: string; address: Address; family?: string; call?: string };
const frame = { tab: 'frame' } as const;
const pixel = { tab: 'pixel' } as const;
const shader = { tab: 'comp' } as const;

const families: Record<string, readonly string[]> = {
  trig: ["sin","cos","tan","asin","acos","atan","atan2","radians","degrees"],
  curves: ["abs","sqr","sqrt","pow","exp","log","log10","sigmoid","exp2","log2","inversesqrt"],
  limits: ["min","max","clamp","mix","smoothstep","step"],
  numbers: ["floor","ceil","int","sign","rand","mod","div","round","trunc","fract"],
  conditions: ["if","above","below","equal","bnot","band","bor"],
  flow: ["exec2","exec3","assign","loop","while","megabuf","gmegabuf"],
  vectors: ["length","distance","dot","normalize","texture","dFdx","dFdy","fwidth"],
};

function createReference(locale: Locale): Entry[] {
  const tr = (row: readonly string[]) => translate(row, locale);
  const group = Object.fromEntries(Object.entries(copy.group).map(([id, row]) => [id, tr(row)])) as Record<keyof typeof copy.group, string>;
  const isolate = (value: string) => locale === 'ar' ? '\u2066' + value + '\u2069' : value;
  const fill = (template: string, value: string | number) => template.replace('{v}', isolate(String(value)));
  const range = (a: string, b: string) => group.range.replace('{a}', isolate(a)).replace('{b}', isolate(b));
  const familyOf = (name: string) => {
    const family = Object.keys(families).find(key => families[key].includes(name));
    return family ? group[family as keyof typeof group] : undefined;
  };
  const channel = (name: string) => tr(copy.other[name as 'r' | 'g' | 'b' | 'a']);
  function describeBase(name: string) {
    if (Object.hasOwn(copy.other, name)) return tr(copy.other[name as keyof typeof copy.other]);
    if (/^b[123][nx]$/.test(name)) return fill(tr(name[2] === 'n' ? copy.other.blurMin : copy.other.blurMax), name[1]);
    const [subject, component] = name.split('_');
    return tr(copy.other[subject as 'wave' | 'mv' | 'ib' | 'ob']).replace('{v}', channel(component));
  }
  function describeLayer(name: string) {
    if (Object.hasOwn(copy.layer, name)) return tr(copy.layer[name as keyof typeof copy.layer]);
    const part = name.endsWith('2') ? 'secondary' : name.startsWith('border_') ? 'outline' : 'primary';
    return tr(copy.other[part]).replace('{v}', channel(name.replace('border_', '')[0]));
  }

  const inputs = [
    ["time", "≥ 0", "rot = 0.02 * sin(time);"],
    ["frame", "1, 2, 3…", "rot = 0.02 * sin(frame * 0.05);"],
    ["fps", "30–120", "q1 = fps;"],
    ["meshx", "48", "q1 = meshx;"],
    ["meshy", "36", "q1 = meshy;"],
    ["aspectx", group.atLeastOne, "q1 = aspectx;"],
    ["aspecty", group.atLeastOne, "q1 = aspecty;"],
    ["pixelsx", "480–1100 px", "q1 = pixelsx;"],
    ["pixelsy", "300–1100 px", "q1 = pixelsy;"],
    ["old_wave_mode", "0–7", "q1 = old_wave_mode;"],
  ] as const;
  const feedback: Record<string, [string, number]> = {
    zoom: ["0.95–1.05", 1.02],
    decay: ["0.90–0.99", 0.94],
    rot: [range('−0.1', '0.1'), 0.025],
    warp: ["0–2", 0.2],
    zoomexp: ["0.5–2", 1.1],
    cx: ["0–1", 0.45],
    cy: ["0–1", 0.55],
    dx: [range('−0.05', '0.05'), 0.01],
    dy: [range('−0.05', '0.05'), 0.01],
    sx: ["0.8–1.2", 1.05],
    sy: ["0.8–1.2", 1.05],
    gammaadj: ["1–2", 1.2],
    echo_zoom: ["0.5–2", 1.1],
    echo_alpha: ["0–1", 0.3],
    echo_orient: ["0–3", 1],
    wrap: [group.offOn, 1],
    warpscale: ["0.5–4", 2],
    warpanimspeed: ["0–3", 0.5],
    darken_center: [group.offOn, 1],
    brighten: [group.offOn, 1],
    darken: [group.offOn, 1],
    solarize: [group.offOn, 1],
    invert: [group.offOn, 1],
    fshader: ["0–1", 0.4],
    bmotionvectorson: [group.offOn, 1],
  };
  const coordinates = [
    ["x", fill(group.center, '0.5'), "zoom = 1 + 0.04 * x;"],
    ["y", fill(group.center, '0.5'), "zoom = 1 + 0.04 * y;"],
    ["rad", fill(group.center, '0'), "rot = 0.06 * sin(rad * 8);"],
    ["ang", range('−π', 'π'), "zoom = 1 + 0.03 * sin(ang * 6);"],
  ] as const;
  // Keep runnable expressions separate from localized argument hints.
  const functions = [
    ["sin", "x", "sin(time)"],
    ["cos", "x", "cos(time)"],
    ["tan", "x", "tan(0.3)"],
    ["asin", "x", "asin(0.5)"],
    ["acos", "x", "acos(0.5)"],
    ["atan", "x", "atan(1)"],
    ["atan2", "y, x", "atan2(1, 1)"],
    ["abs", "x", "abs(-0.5)"],
    ["sqr", "x", "sqr(0.5)"],
    ["sqrt", "x", "sqrt(0.25)"],
    ["pow", "x, y", "pow(0.5, 2)"],
    ["exp", "x", "exp(-1)"],
    ["log", "x", "log(2)"],
    ["log10", "x", "log10(100)"],
    ["min", "a, b", "min(bass, 2)"],
    ["max", "a, b", "max(bass, 1)"],
    ["floor", "x", "floor(1.7)"],
    ["ceil", "x", "ceil(1.2)"],
    ["int", "x", "int(1.7)"],
    ["sign", "x", "sign(-4)"],
    ["above", "a, b", "above(bass, 1.2)"],
    ["below", "a, b", "below(bass, 0.8)"],
    ["equal", "a, b", "equal(1, 1)"],
    ["if", "cond, a, b", "if(above(bass, 1), 1, 0)"],
    ["bnot", "x", "bnot(0)"],
    ["band", "a, b", "band(1, 1)"],
    ["bor", "a, b", "bor(1, 0)"],
    ["rand", "max", "rand(1)"],
    ["exec2", "a, b", "exec2(q2 = 1, q2 + 1)"],
    ["exec3", "a, b, c", "exec3(q2 = 1, q3 = 2, q2 + q3)"],
    ["loop", "n, expr", "loop(3, q2 = q2 + 1)"],
    ["while", "expr", "while((q2 = q2 + 1; below(q2, 3);))"],
    ["megabuf", "index", "megabuf(10)"],
    ["gmegabuf", "index", "gmegabuf(10)"],
    ["assign", group.destination, "assign(q2, 0.4)"],
    ["mod", "a, b", "mod(7, 3)"],
    ["div", "a, b", "div(7, 3)"],
    ["sigmoid", "x, y", "sigmoid(0.5, 1)"],
  ] as const;
  const glslCalls = [
    ["sin", "x", "sin(time)"],
    ["cos", "x", "cos(time)"],
    ["tan", "x", "tan(0.3)"],
    ["asin", "x", "asin(0.5)"],
    ["acos", "x", "acos(0.5)"],
    ["atan", "y, x", "atan(uv.y, uv.x)"],
    ["radians", group.angleDeg, "radians(45.0)"],
    ["degrees", group.angleRad, "degrees(0.01)"],
    ["abs", "x", "abs(sin(time))"],
    ["sqrt", "x", "sqrt(uv.x)"],
    ["pow", "x, y", "pow(uv.x, 2.0)"],
    ["exp", "x", "exp(-rad)"],
    ["log", "x", "log(1.0 + rad)"],
    ["exp2", "x", "exp2(-rad)"],
    ["log2", "x", "log2(1.0 + rad)"],
    ["inversesqrt", "x", "inversesqrt(1.0 + rad)"],
    ["min", "a, b", "min(bass, 1.0)"],
    ["max", "a, b", "max(uv.x, 0.4)"],
    ["clamp", group.lowHigh, "clamp(bass, 0.0, 1.0)"],
    ["mix", "a, b, t", "mix(0.2, 1.0, uv.x)"],
    ["smoothstep", "a, b, x", "smoothstep(0.2, 0.8, rad)"],
    ["step", group.threshold, "step(0.5, uv.x)"],
    ["floor", "x", "floor(uv.x * 5.0) / 5.0"],
    ["ceil", "x", "ceil(uv.x * 5.0) / 5.0"],
    ["sign", "x", "sign(sin(time))"],
    ["mod", "x, y", "mod(time, 1.0)"],
    ["round", "x", "round(uv.x)"],
    ["trunc", "x", "trunc(time)"],
    ["fract", "x", "fract(uv.x * 5.0)"],
    ["length", "v", "length(uv - 0.5)"],
    ["distance", "a, b", "distance(uv, vec2(0.5))"],
    ["dot", "a, b", "dot(uv, vec2(0.5))"],
    ["normalize", "v", "normalize(uv + 0.01).x"],
    ["dFdx", "x", "dFdx(uv.x)"],
    ["dFdy", "x", "dFdy(uv.y)"],
    ["fwidth", "x", "fwidth(rad)"],
  ] as const;
  const shaderEntries = [
    ["uv","vec2","ret = texture(sampler_main, uv).rgb;"],
    ["uv_orig","vec2","ret = vec3(uv_orig, 0.0);"],
    ["ret","vec3","ret = vec3(uv, 0.2);"],
    ["sampler_main","sampler2D","ret = texture(sampler_main, uv).rgb;"],
    ["resolution","vec2","ret = vec3(gl_FragCoord.xy / resolution, 0.0);"],
    ["vol","float","ret = vec3(clamp(vol * 0.3, 0.0, 1.0));"],
    ["vol_att","float","ret = vec3(clamp(vol_att * 0.3, 0.0, 1.0));"],
    ["time","float","ret = vec3(0.5 + 0.5 * sin(time));"],
    ["texsize","vec4","ret = texture(sampler_main, uv + texsize.zw).rgb;"],
    ["hue_shader","vec3","ret = hue_shader;"],
    ["decay","float","ret = texture(sampler_main, uv).rgb * decay;"],
    ["texture","vec4 texture(sampler2D, vec2)","ret = texture(sampler_main, uv).rgb;"],
    ["rad","float","ret = vec3(rad);"],
    ["ang","float","ret = vec3(0.5 + 0.5 * sin(ang));"],
  ] as const;
  const shaderValues: Partial<Record<typeof shaderEntries[number][0], string>> = {
    resolution: group.dimensions, sampler_main: group.inputTexture, texsize: group.sizeVector,
    time: '≥ 0', ang: range('−π', 'π'), vol: group.audioRange, vol_att: group.audioRange, decay: feedback.decay[0],
  };
  const layerInputs: Entry[] = [
    { name: 'instance', syntax: 'instance', group: group.shapeInputs, description: tr(copy.layer.instance), typical: range('0','num_inst − 1'), example: 'ang = instance * 0.5;', address: { tab: 'shapes', slot: 0, part: 'frame' } },
    ...(['sample','value1','value2','x','y','r','g','b','a'] as const).map((name): Entry => ({
      name, syntax: name, group: group.point,
      description: name === 'x' ? tr(copy.layer.pointX) : name === 'y' ? tr(copy.layer.pointY)
        : name === 'sample' || name === 'value1' || name === 'value2' ? tr(copy.layer[name])
        : tr(copy.other.output).replace('{v}', channel(name)),
      typical: name.startsWith('value') ? group.signal : '0–1',
      example: name === 'x' || name === 'sample' ? 'x = sample;' : name === 'y' || name.startsWith('value') ? 'y = 0.5 + 0.25 * (value1 + value2);' : `${name} = 0.5 + 0.5 * sin(sample * 6.28);`,
      address: { tab: 'waves', slot: 0, part: 'point' },
    })),
  ];
  return [
    ...Object.entries(baseDefaults).filter(([name]) => name !== 'red_blue').map(([name, value]): Entry => ({
      name, syntax: `${name} = ${group.value};`, group: feedback[name] ? group.feedback : group.parameters,
      description: feedback[name] ? tr(copy.feedback[name as keyof typeof copy.feedback]) : describeBase(name), typical: feedback[name]?.[0] ?? fill(group.defaultValue, value),
      example: `${name} = ${feedback[name]?.[1] ?? value};`, address: feedback[name] && name !== 'bmotionvectorson' ? frame : { tab: 'base' },
    })),
    ...inputs.map(([name,typical,example]): Entry => ({ name, syntax:name, group:group.inputs, description:tr(copy.inputs[name]), typical, example, address:frame })),
    ...(['bass','mid','treb','bass_att','mid_att','treb_att'] as const).map((name): Entry => ({
      name, syntax: name, group: group.audio,
      description: tr(copy.audio[name]),
      typical: group.audioRange, example: `zoom = 1 + 0.02 * (${name} - 1);`, address: frame,
    })),
    ...coordinates.map(([name,typical,example]): Entry => ({ name, syntax:name, group:group.coordinates, description:tr(copy.audio[name]), typical, example, address:pixel })),
    ...functions.map(([name,args,call]): Entry => ({name, family:familyOf(name), call, syntax:`${name}(${args})`,group:group.eel,description:tr(copy.functions[name]),typical:fill(group.tryCall, call),example:`q1 = ${call};`,address:frame})),
    ...Array.from({length:32}, (_, i): Entry => ({
      name:`q${i + 1}`, syntax:`q${i + 1} = ${group.expression};`, group:group.scope,
      description:tr(copy.guides.q),
      typical:group.initial, example:`q${i + 1} = sin(time);`, address:frame,
    })),
    ...Array.from({length:8}, (_, i): Entry => ({
      name:`t${i + 1}`, syntax:`t${i + 1} = ${group.expression};`, group:group.scope,
      description:tr(copy.guides.t),
      typical:group.initial, example:`t${i + 1} = 0.12;\nrad = t${i + 1};`, address:{tab:'shapes',slot:0,part:'frame'},
    })),
    ...(['shapes', 'waves'] as const).flatMap(tab => Object.entries(tab === 'shapes' ? shapeDefaults : waveDefaults).map(([name, value]): Entry => ({
      name, syntax:`${name} = ${group.value};`, group:tab === 'shapes' ? group.shapes : group.waves,
      description:describeLayer(name),
      typical:fill(group.defaultValue, value), example:`${name} = ${name === 'enabled' ? 1 : value};`, address:{tab,slot:0,part:'base'},
    }))),
    ...layerInputs,
    ...glslCalls.map(([name,args,call]): Entry => ({
      name, syntax:`${name}(${args})`, group:'GLSL', family:familyOf(name), call,
      description:tr(name in copy.glsl ? copy.glsl[name as keyof typeof copy.glsl] : copy.functions[name as keyof typeof copy.functions]),
      typical:fill(group.tryCall, call), example:`shader_body {\n  ret = vec3(${call});\n}`, address:shader,
    })),
    ...shaderEntries.map(([name,syntax,example]): Entry => ({
      name,syntax,description:tr(copy.shader[name]),group:'GLSL',family:familyOf(name),call:name==='texture'?'texture(sampler_main, uv)':undefined,typical:shaderValues[name] ?? group.typical,
      example:`shader_body {\n  ${example}\n}`,address:name === 'decay' ? {tab:'warp'} : shader,
    })),
    { name:tr(copy.guides.cycle), syntax:tr(copy.guides.order), group:group.guides,
      description:tr(copy.guides.cycleHelp),
      typical:tr(copy.guides.cycleTypical), example:'zoom = 1 + 0.01 * sin(time);', address:pixel },
    { name:group.scope, syntax:'contador = contador + 1;', group:group.guides,
      description:tr(copy.guides.scopeHelp),
      typical:tr(copy.guides.scopeTypical), example:'contador = contador + 1;\nq1 = contador;', address:frame },
    { name:tr(copy.guides.compat), syntax:'EEL · HLSL · GLSL ES 3.00', group:group.guides,
      description:tr(copy.guides.compatHelp),
      typical:tr(copy.guides.compatTypical), example:'shader_body {\n  ret = texture(sampler_main, uv).rgb;\n}', address:shader },
  ];
}

// Keep the parser's canonical Portuguese groups stable. A localized item can be
// selected in the UI and translated again without using its display name as an ID.
const catalogs = new Map<Locale, Entry[]>();
const indexOf = new WeakMap<Entry, number>();
function catalog(locale: Locale): Entry[] {
  let entries = catalogs.get(locale);
  if (!entries) {
    entries = createReference(locale);
    entries.forEach((entry, index) => indexOf.set(entry, index));
    catalogs.set(locale, entries);
  }
  return entries;
}
export const reference = catalog('pt-BR');

export function localEntry(item: Entry, locale: Locale = getLocale()): Entry {
  const index = indexOf.get(item);
  return index === undefined ? item : catalog(locale)[index];
}

const byName = new Map<string,Entry[]>();
for (const item of reference) {
  const key=item.name.toLowerCase();
  byName.set(key,[...byName.get(key)??[],item]);
}
export function entryFor(word: string, address: Address) {
  const candidates = byName.get(word.toLowerCase()) ?? [];
  if (address.tab === 'warp' || address.tab === 'comp') return candidates.find(item => item.group === 'GLSL' && (item.name === 'decay' ? address.tab === 'warp' : item.name !== 'hue_shader' || address.tab === 'comp')) ?? candidates.find(item => item.group === 'Áudio' || /^q\d+$/.test(item.name));
  if (address.tab === 'pixel') return candidates.find(item => item.address.tab === 'pixel') ?? candidates.find(item=>item.group!=='GLSL');
  return candidates.find(item => item.address.tab === address.tab && item.address.part === address.part)
    ?? (address.tab === 'waves' || address.tab === 'shapes' ? candidates.find(item => item.address.tab === address.tab) : undefined)
    ?? candidates.find(item => !['Coordenadas','GLSL'].includes(item.group));
}
