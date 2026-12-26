import milkUtils from 'milkdrop-preset-utils';
import { baseDefaults, emptyPreset, shapeDefaults, waveDefaults, type Preset, type Values } from './preset';

const milkBase = {
  decay: 'fDecay', gammaadj: 'fGammaAdj', echo_zoom: 'fVideoEchoZoom', echo_alpha: 'fVideoEchoAlpha',
  echo_orient: 'nVideoEchoOrientation', wave_mode: 'nWaveMode', additivewave: 'bAdditiveWaves',
  wave_dots: 'bWaveDots', wave_thick: 'bWaveThick', modwavealphabyvolume: 'bModWaveAlphaByVolume',
  wave_brighten: 'bMaximizeWaveColor', wrap: 'bTexWrap', darken_center: 'bDarkenCenter',
  red_blue: 'bRedBlueStereo', brighten: 'bBrighten', darken: 'bDarken', solarize: 'bSolarize',
  invert: 'bInvert', wave_a: 'fWaveAlpha', wave_scale: 'fWaveScale', wave_smoothing: 'fWaveSmoothing',
  wave_mystery: 'fWaveParam', modwavealphastart: 'fModWaveAlphaStart', modwavealphaend: 'fModWaveAlphaEnd',
  warpanimspeed: 'fWarpAnimSpeed', warpscale: 'fWarpScale', zoomexp: 'fZoomExponent', fshader: 'fShader',
  mv_x: 'nMotionVectorsX', mv_y: 'nMotionVectorsY',
} as Record<string, string>;
const milkWave: Record<string, string> = {
  spectrum: 'bSpectrum', usedots: 'bUseDots', thick: 'bDrawThick', additive: 'bAdditive',
};

type Data = Record<string, unknown>;
function object(value: unknown): Data {
  if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error('Estrutura de preset inválida.');
  return value as Data;
}

function numbers(input: unknown, defaults: Values): Values {
  return Object.fromEntries(Object.entries(object(input ?? {})).filter(([key, value]) =>
    Object.hasOwn(defaults, key) && typeof value === 'number' && Number.isFinite(value))) as Values;
}
const str = (value: unknown) => typeof value === 'string' ? value : '';

export function fromJson(text: string): Preset {
  const source = object(JSON.parse(text));
  const parts = source.presetParts ? object(source.presetParts) : undefined;
  if (typeof source.init_eqs_eel !== 'string' && !(parts && typeof parts.presetInit === 'string')) {
    throw new Error('Este JSON não contém equações EEL. Exporte EEL do Butterchurn 3 ou importe o .milk original. Strings JavaScript não são executadas.');
  }
  if (source.version != null && source.version !== 1 && source.version !== 2) throw new Error('Versão EEL desconhecida.');
  const layer = (value: unknown, defaults: Values, native: boolean) => {
    const row = object(value ?? {});
    return {
      baseVals: numbers(row.baseVals, defaults),
      init_eqs_eel: str(native ? row.init_eqs_eel : row.init_eqs_str),
      frame_eqs_eel: str(native ? row.frame_eqs_eel : row.frame_eqs_str),
      point_eqs_eel: str(native ? row.point_eqs_eel : row.point_eqs_str),
    };
  };
  const native = typeof source.init_eqs_eel === 'string';
  const list = (key: 'shapes' | 'waves') => {
    const raw = native ? source[key] : parts?.[key];
    if (raw != null && (!Array.isArray(raw) || raw.length > 4)) throw new Error('Você pode usar até quatro camadas de cada tipo.');
    return raw as unknown[] | undefined;
  };
  return {
    version: (native ? source.version : parts?.presetVersion) === 1 ? 1 : 2,
    baseVals: numbers(source.baseVals ?? parts?.baseVals, baseDefaults),
    init_eqs_eel: str(native ? source.init_eqs_eel : parts?.presetInit),
    frame_eqs_eel: str(native ? source.frame_eqs_eel : parts?.perFrame),
    pixel_eqs_eel: str(native ? source.pixel_eqs_eel : parts?.perVertex),
    warp: str(source.warp), comp: str(source.comp),
    shapes: emptyPreset().shapes.map((_, i) => {
      const { point_eqs_eel: _unused, ...shape } = layer(list('shapes')?.[i], shapeDefaults, native);
      return shape;
    }),
    waves: emptyPreset().waves.map((_, i) => layer(list('waves')?.[i], waveDefaults, native)),
  };
}

async function convertShader(code: string) {
  if (!code.trim()) return '';
  const { default: hlsl } = await import('hlslparser-js');
  const entry = 'main_shader_sentinel';
  const prepared = milkUtils.prepareShader(code).replace('float4 shader_body (', `float4 ${entry} (`);
  const glsl = await hlsl.convertHLSLShader(prepared, entry, 'fs');
  if (!glsl) throw new Error('O conversor HLSL não retornou GLSL.');
  return milkUtils.processUnOptimizedShader(glsl);
}

export async function fromMilk(text: string): Promise<Preset> {
  const header = /^\s*\[preset00\][\t ]*\r?$/im.exec(text.replace(/^\uFEFF/, ''));
  if (!header) throw new Error('Arquivo .milk sem seção [preset00].');
  const normalized = text.replace(/^\uFEFF/, '');
  // Keep the upstream section marker and ensure sparse files reach its equation parser.
  const versionHeader = /^MILKDROP_PRESET_VERSION\s*=\s*(\d+)/im.exec(normalized)?.[1];
  const body = normalized.slice(header.index + header[0].length);
  const parsed = milkUtils.splitPreset(`${versionHeader ? `MILKDROP_PRESET_VERSION=${versionHeader}\n` : ''}[preset00]\n${body.replace(/^(?=per_pixel_\d+=)/m, 'per_frame_init_0=\n')}`);
  const [warp, comp] = await Promise.all([convertShader(parsed.warp), convertShader(parsed.comp)]);
  const result = fromJson(JSON.stringify({ warp, comp, presetParts: parsed }));
  if (/^\s*bMotionVectorsOn\s*=\s*[01]/im.test(body)) {
    result.baseVals.bmotionvectorson = Number(/^\s*bMotionVectorsOn\s*=\s*([01])/im.exec(body)?.[1]);
  }
  return result;
}

export function toMilk(preset: Preset) {
  if (preset.warp.trim() || preset.comp.trim()) {
    throw new Error('A exportação .milk requer shaders vazios. Use JSON para manter GLSL.');
  }
  const rows = preset.version === 2 ? ['MILKDROP_PRESET_VERSION=201', 'PSVERSION=0', '[preset00]'] : ['[preset00]'];
  const values = (input: Values, aliases: Record<string, string>, prefix = '') =>
    Object.entries(input).forEach(([name, val]) => rows.push(`${prefix}${aliases[name] ?? name}=${val}`));
  const numbered = (prefix: string, code: string, separator = '_') => {
    code.split(/\r?\n/).filter(line => line.trim()).forEach((line, i) => rows.push(`${prefix}${separator}${i + 1}=${line}`));
  };
  values(preset.baseVals, { ...milkBase, bmotionvectorson: 'bMotionVectorsOn' });
  numbered('per_frame_init', preset.init_eqs_eel);
  numbered('per_frame', preset.frame_eqs_eel);
  numbered('per_pixel', preset.pixel_eqs_eel);
  preset.shapes.forEach((item, i) => {
    values(item.baseVals, {}, `shapecode_${i}_`);
    numbered(`shape_${i}_init`, item.init_eqs_eel, '');
    numbered(`shape_${i}_per_frame`, item.frame_eqs_eel, '');
  });
  preset.waves.forEach((item, i) => {
    values(item.baseVals, milkWave, `wavecode_${i}_`);
    numbered(`wave_${i}_init`, item.init_eqs_eel, '');
    numbered(`wave_${i}_per_frame`, item.frame_eqs_eel, '');
    numbered(`wave_${i}_per_point`, item.point_eqs_eel, '');
  });
  return rows.join('\r\n') + '\r\n';
}
