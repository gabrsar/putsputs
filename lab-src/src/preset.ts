export type Values = Record<string, number>;
export type Equations = { init_eqs_eel: string; frame_eqs_eel: string };
export type Shape = Equations & { baseVals: Values };
export type Wave = Shape & { point_eqs_eel: string };
export type Preset = Equations & {
  version: 1 | 2;
  baseVals: Values;
  pixel_eqs_eel: string;
  shapes: Shape[];
  waves: Wave[];
  warp: string;
  comp: string;
};

export const tabs = [
  ['base', 'Base parameters', 'base'],
  ['init', 'Init equations', 'init'],
  ['frame', 'Per-frame equations', 'per_frame'],
  ['pixel', 'Per-pixel equations', 'per_pixel'],
  ['shapes', 'Custom shapes', 'shape'],
  ['waves', 'Custom waves', 'wave'],
  ['warp', 'Warp shader', 'warp'],
  ['comp', 'Composite shader', 'composite'],
] as const;

export const layerSlots = [0, 1, 2, 3] as const;
export const shapeParts = ['base', 'init', 'frame'] as const;
export const waveParts = [...shapeParts, 'point'] as const;
export const partLabels = { base:'Base parameters', init:'Init equations', frame:'Per-frame equations', point:'Per-point equations' };

export type Tab = typeof tabs[number][0];
export type Address = { tab: Tab; slot?: number; part?: 'base' | 'init' | 'frame' | 'point' };
export const addressKey = ({ tab, slot, part }: Address) => [tab, slot, part].filter(x => x !== undefined).join('/');
export const baseDefaults: Values = {
  decay: .98, gammaadj: 2, echo_zoom: 2, echo_alpha: 0, echo_orient: 0, red_blue: 0,
  brighten: 0, darken: 0, wrap: 1, darken_center: 0, solarize: 0, invert: 0,
  bmotionvectorson: 1, fshader: 0, b1n: 0, b2n: 0, b3n: 0, b1x: 1, b2x: 1, b3x: 1, b1ed: .25,
  wave_mode: 0, additivewave: 0, wave_dots: 0, wave_thick: 0, wave_a: .8, wave_scale: 1,
  wave_smoothing: .75, wave_mystery: 0, modwavealphabyvolume: 0, modwavealphastart: .75,
  modwavealphaend: .95, wave_r: 1, wave_g: 1, wave_b: 1, wave_x: .5, wave_y: .5, wave_brighten: 1,
  mv_x: 12, mv_y: 9, mv_dx: 0, mv_dy: 0, mv_l: .9, mv_r: 1, mv_g: 1, mv_b: 1, mv_a: 1,
  warpanimspeed: 1, warpscale: 1, zoomexp: 1, zoom: 1, rot: 0, cx: .5, cy: .5, dx: 0, dy: 0,
  warp: 1, sx: 1, sy: 1, ob_size: .01, ob_r: 0, ob_g: 0, ob_b: 0, ob_a: 0,
  ib_size: .01, ib_r: .25, ib_g: .25, ib_b: .25, ib_a: 0,
};
export const shapeDefaults: Values = {
  enabled: 0, sides: 4, additive: 0, thickoutline: 0, textured: 0, num_inst: 1,
  tex_zoom: 1, tex_ang: 0, x: .5, y: .5, rad: .1, ang: 0, r: 1, g: 0, b: 0, a: 1,
  r2: 0, g2: 1, b2: 0, a2: 0, border_r: 1, border_g: 1, border_b: 1, border_a: .1,
};
export const waveDefaults: Values = {
  enabled: 0, samples: 512, sep: 0, scaling: 1, smoothing: .5, r: 1, g: 1, b: 1, a: 1,
  spectrum: 0, usedots: 0, thick: 0, additive: 0,
};
export const defaultsFor = (tab: Tab) => tab === 'shapes' ? shapeDefaults : tab === 'waves' ? waveDefaults : baseDefaults;
const emptyEquations = (): Equations => ({ init_eqs_eel: '', frame_eqs_eel: '' });

export function emptyPreset(): Preset {
  return {
    version: 2,
    baseVals: { decay: .94, gammaadj: 1, warp: 0, wave_a: 0, mv_a: 0, bmotionvectorson: 0 },
    ...emptyEquations(), pixel_eqs_eel: '', warp: '', comp: '',
    shapes: Array.from({ length: 4 }, () => ({ baseVals: { enabled: 0 }, ...emptyEquations() })),
    waves: Array.from({ length: 4 }, () => ({ baseVals: { enabled: 0 }, ...emptyEquations(), point_eqs_eel: '' })),
  };
}

export const orbitWarp = `shader_body {
  vec2 p = (uv_orig - 0.5) * vec2(resolution.x / resolution.y, 1.0);
  p = mat2(0.955, 0.296, -0.296, 0.955) * p;
  vec3 trail = texture(sampler_main, uv).rgb * decay * 0.68;
  vec3 light = vec3(0.0);
  float t = time * 0.22;
  float aa = max(0.0007, 0.65 / resolution.y);
  for (int i = 0; i < 29; i++) {
    float f = float(i) / 28.0;
    float tilt = (f - 0.5) * 1.65 + 0.15 * sin(t);
    vec2 v = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * p;
    v.y *= 1.5 + 0.60 * sin(f * 6.283);
    float a = atan(v.y, v.x);
    float target = 0.23 + 0.045 * sin(3.0 * a + f * 6.283 + t)
                  + 0.025 * cos(5.0 * a - f * 7.5 - t) + 0.068 * f + 0.002 * q1;
    float d = abs(length(v) - target);
    float line = exp(-d * d / (aa * aa * 1.2));
    float glow = exp(-d * 170.0) * 0.13;
    float hue = smoothstep(-0.23, 0.23, p.x + p.y * 0.62);
    vec3 shade = mix(vec3(0.67, 1.0, 0.13), vec3(0.10, 0.84, 0.59), hue);
    float shimmer = 0.47 + 0.32 * sin(a * 2.0 + f * 8.0 + t);
    light += shade * (line * shimmer + glow) * (0.8 + 0.2 * sin(f * 14.0));
  }
  float aura = 0.026 * exp(-pow((length(p) - 0.235) * 10.0, 2.0));
  ret = max(trail, 1.0 - exp(-light * 1.38)) + aura * vec3(0.38, 1.0, 0.23);
}`;

// Translate only the comments of a newly created sample. Saved pages remain user code.
export function orbitPreset(t:(text:string)=>string=text=>text): Preset {
  return {
    ...emptyPreset(),
    baseVals: { ...emptyPreset().baseVals, decay: .96, zoom: 1.012, warp: .015 },
    init_eqs_eel: 'phase = 0;',
    frame_eqs_eel: `// Órbita fosforescente
// ${t('Movimento e resposta ao áudio')}

// ${t('Fase da animação em radianos')}
phase = time * 0.35;

// ${t('Transforma a imagem do quadro anterior')}
zoom  = 1.012 + 0.008 * sin(phase);
rot   = 0.015 * cos(phase);
decay = 0.96;

// ${t('O shader Warp recebe q1 a cada quadro')}
q1 = bass;
q2 = mid;
q3 = treb;
`,
    pixel_eqs_eel: '// '+t('Deforma a amostragem da imagem anterior na malha.')+'\nrot = rot + 0.012 * sin(6 * rad - time);\n',
    warp: '// '+t('Trama orbital sobre a imagem anterior.')+'\n'+orbitWarp,
  };
}

export type Pages = Record<string, string>;

export function presetSource(pages: Pages): string {
  return tabs.map(([tab,label]) => {
    const heading = `// ── ${label} ──\n`;
    if (tab !== 'shapes' && tab !== 'waves') return heading + (pages[tab] ?? '');

    const parts = tab === 'shapes' ? shapeParts : waveParts;
    const slots = layerSlots.map(slot => {
      const blocks = parts.map(part => {
        const code = pages[addressKey({tab,slot,part})] ?? '';
        return `// ${partLabels[part]}\n` + code;
      });
      return `// ── Slot ${slot + 1} ──\n` + blocks.join('\n\n');
    });
    return heading + slots.join('\n\n');
  }).join('\n\n') + '\n';
}

export const toBaseText = (vals: Values) => Object.entries(vals).map(([key, value]) => `${key} = ${value};`).join('\n');
export function presetPages(preset: Preset): Pages {
  const pages: Pages = {
    base: toBaseText(preset.baseVals), init: preset.init_eqs_eel, frame: preset.frame_eqs_eel,
    pixel: preset.pixel_eqs_eel, warp: preset.warp, comp: preset.comp,
  };
  for (const tab of ['shapes', 'waves'] as const) {
    preset[tab].forEach((item, slot) => {
      pages[addressKey({ tab, slot, part: 'base' })] = toBaseText(item.baseVals);
      pages[addressKey({ tab, slot, part: 'init' })] = item.init_eqs_eel;
      pages[addressKey({ tab, slot, part: 'frame' })] = item.frame_eqs_eel;
      if ('point_eqs_eel' in item && typeof item.point_eqs_eel === 'string') pages[addressKey({ tab, slot, part: 'point' })] = item.point_eqs_eel;
    });
  }
  return pages;
}

export type Diagnostic = { page: string; line: number; column: number; message: string };

const maskBaseComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, comment => comment.replace(/[^\n]/g, ' '));

export const isBaseAddress = (address: Address) => address.tab === 'base' || address.part === 'base';

export function inheritedBaseParameters(source: string, address: Address) {
  if (!isBaseAddress(address)) return [];
  const assigned = new Set(
    Array.from(maskBaseComments(source).matchAll(/(?:^|;)[ \t]*([a-z_]\w*)[ \t]*=/gim),
      match => match[1].toLowerCase()),
  );
  return Object.entries(defaultsFor(address.tab)).filter(([name]) => name !== 'red_blue' && !assigned.has(name));
}

export function parseBase(source: string, tab: Tab, page = tab as string) {
  const values: Values = {};
  const errors: Diagnostic[] = [];
  const seen = new Set<string>();
  maskBaseComments(source).split('\n').forEach((line, i) => {
    for (const match of line.matchAll(/[^;]+/g)) {
      if (!match[0].trim()) continue;
      const parts = /^\s*([a-z_][\w]*)\s*=\s*([+-]?(?:(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?))\s*$/i.exec(match[0]);
      const key = parts?.[1].toLowerCase();
      const value = Number(parts?.[2]);
      const error = !parts || !Number.isFinite(value) ? 'Use nome = número; para um valor base.'
        : !Object.hasOwn(defaultsFor(tab), key!) ? `Parâmetro sem suporte: ${key}.`
          : seen.has(key!) ? `Parâmetro repetido: ${key}.` : '';
      if (error) errors.push({ page, line: i + 1, column: (match.index ?? 0) + 1, message: error });
      else { values[key!] = value; seen.add(key!); }
    }
  });
  return { values, errors };
}

export function readPages(pages: Pages, version: 1 | 2) {
  const preset = emptyPreset();
  const errors: Diagnostic[] = [];
  const base = (tab: Tab, page: string) => {
    const result = parseBase(pages[page] ?? '', tab, page);
    errors.push(...result.errors);
    return result.values;
  };
  preset.version = version;
  preset.baseVals = base('base', 'base');
  preset.init_eqs_eel = pages.init ?? '';
  preset.frame_eqs_eel = pages.frame ?? '';
  preset.pixel_eqs_eel = pages.pixel ?? '';
  preset.warp = pages.warp ?? '';
  preset.comp = pages.comp ?? '';
  for (const tab of ['shapes', 'waves'] as const) {
    preset[tab].forEach((item, slot) => {
      item.baseVals = base(tab, addressKey({ tab, slot, part: 'base' }));
      item.init_eqs_eel = pages[addressKey({ tab, slot, part: 'init' })] ?? '';
      item.frame_eqs_eel = pages[addressKey({ tab, slot, part: 'frame' })] ?? '';
      if ('point_eqs_eel' in item) item.point_eqs_eel = pages[addressKey({ tab, slot, part: 'point' })] ?? '';
    });
  }
  return { preset, errors };
}

export type Revision = { at: number; pages: Pages; version: 1 | 2 };
export type Project = { id: string; name: string; pages: Pages; version: 1 | 2; history: Revision[] };
export function newProject(name: string, preset: Preset = emptyPreset()): Project {
  const pages = presetPages(preset);
  return { id: crypto.randomUUID(), name, pages, version: preset.version, history: [] };
}

export function checkpoint(project: Project, pages: Pages, version: 1 | 2): Project {
  const first = project.history[0];
  if (first?.version === version && JSON.stringify(first.pages) === JSON.stringify(pages)) return project;
  return { ...project, history: [{ at: Date.now(), pages, version }, ...project.history].slice(0, 30) };
}

export function baseValueRange(source: string, name: string) {
  const separator = String.raw`(?:^|[;\n])[ \t]*`;
  const assignment = String.raw`[ \t]*=[ \t]*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?![\w.])`;
  const match = new RegExp(separator + name + assignment, 'i').exec(maskBaseComments(source));
  if (!match) return;
  const end = match.index + match[0].length;
  return { start: end - match[1].length, end };
}

export function changeBase(source: string, name: string, value: number) {
  const range = baseValueRange(source, name);
  if (!range) return `${source.trimEnd()}${source.trim() ? '\n' : ''}${name} = ${value};`;
  return source.slice(0, range.start) + value + source.slice(range.end);
}

const neutralBaseValues: Record<'base' | 'shapes' | 'waves', Values> = {
  base: {
    decay: 1, gammaadj: 1, echo_zoom: 1,
    b1x: 1, b2x: 1, b3x: 1,
    wave_scale: 1, wave_r: 1, wave_g: 1, wave_b: 1, wave_x: .5, wave_y: .5,
    modwavealphaend: 1,
    mv_x: baseDefaults.mv_x, mv_y: baseDefaults.mv_y, mv_l: 1, mv_r: 1, mv_g: 1, mv_b: 1,
    warpanimspeed: 1, warpscale: 1, zoomexp: 1, zoom: 1, cx: .5, cy: .5, sx: 1, sy: 1,
    ob_r: 1, ob_g: 1, ob_b: 1, ib_r: 1, ib_g: 1, ib_b: 1,
  },
  shapes: {
    sides: shapeDefaults.sides, num_inst: 1, tex_zoom: 1, x: .5, y: .5, rad: shapeDefaults.rad,
    r: 1, g: 1, b: 1, a: 1, r2: 1, g2: 1, b2: 1, a2: 1, border_r: 1, border_g: 1, border_b: 1,
  },
  waves: { samples: waveDefaults.samples, scaling: 1, r: 1, g: 1, b: 1, a: 1 },
};

export function neutralBaseValue(tab: Tab, name: string): number {
  const defaults = tab === 'shapes' || tab === 'waves' ? neutralBaseValues[tab] : neutralBaseValues.base;
  return defaults[name] ?? 0;
}

export function applyNeutralBaseParameters(source: string, address: Address) {
  if (!isBaseAddress(address)) return source;
  const ranges = Object.entries(parseBase(source, address.tab).values)
    .flatMap(([name,value]) => {
      const target = neutralBaseValue(address.tab, name);
      if (name === 'red_blue' || value === target) return [];
      const range = baseValueRange(source, name);
      return range ? [{...range, target}] : [];
    })
    .sort((a,b) => b.start - a.start);
  let result = source;
  for (const {start,end,target} of ranges) result = result.slice(0,start) + target + result.slice(end);
  const overrides = inheritedBaseParameters(source,address)
    .flatMap(([name,value]) => {
      const target = neutralBaseValue(address.tab, name);
      return value === target ? [] : [`${name} = ${target};`];
    });
  if (!overrides.length) return result;
  const separator = result && !result.endsWith('\n') ? '\n' : '';
  return result + separator + overrides.join('\n');
}
