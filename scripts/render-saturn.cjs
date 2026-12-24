const { execFileSync, spawn } = require('node:child_process');
const { once } = require('node:events');
const { mkdir, mkdtemp, link, lstat, rm } = require('node:fs/promises');
const { dirname, join, resolve } = require('node:path');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { parseArgs } = require('node:util');

const audioFile = resolve(__dirname, '../assets/audio/cipher.mp3');
const artist = 'Kevin MacLeod (incompetech.com)';
const source = 'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100844';
const license = 'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/';
const sampleRate = 48000;
const baseUrl = 'http://localhost:7777';

function settings() {
  const { values } = parseArgs({ options: {
    highlights: { type: 'boolean' }, clean: { type: 'boolean' }, start: { type: 'string' }, end: { type: 'string' },
    resolution: { type: 'string' }, fps: { type: 'string' }, output: { type: 'string' },
    help: { type: 'boolean', short: 'h' }
  }});
  if (values.help) {
    console.log(`Usage: node scripts/render-saturn.cjs [--clean] [--highlights] [--start SEC] [--end SEC]
       [--resolution WIDTHxHEIGHT] [--fps FPS] [--output PATH.mp4]

Defaults: 1600x900 at 30 fps with the original stereo soundtrack.
Highlight reel: --highlights (102 s). Standard export: 0–32 s, Saturno-V3.mp4. Clean export: 14–22 s, Saturno-V3-clean.mp4.
The end time is rounded to the nearest frame. Existing files are preserved.`);
    return null;
  }
  const clean = values.clean ?? false, highlights = values.highlights ?? false;
  const start = Number(values.start ?? (clean ? 14 : 0));
  const end = Number(values.end ?? (highlights ? 102 : clean ? 22 : 32));
  const fps = Number(values.fps ?? 30);
  const resolution = (values.resolution ?? '1600x900').match(/^(\d+)x(\d+)$/i);
  const width = Number(resolution?.[1]);
  const height = Number(resolution?.[2]);
  const output = resolve(values.output ?? (clean ? 'Saturno-V3-clean.mp4' : 'Saturno-V3.mp4'));
  const frameCount = Math.round((end - start) * fps);
  if (!Number.isInteger(fps) || fps < 1 || fps > 120) throw Error('Use an integer --fps between 1 and 120.');
  if (!width || !height || width % 2 || height % 2) throw Error('Use positive, even dimensions in --resolution WIDTHxHEIGHT.');
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || frameCount < 1) {
    throw Error('Set non-negative start and end times at least one frame apart.');
  }
  if (!/\.mp4$/i.test(output)) throw Error('Set an .mp4 output path.');
  return { clean, highlights, start, fps, width, height, output, frameCount, duration: frameCount / fps };
}

function run(program, args, options = {}) {
  try {
    return execFileSync(program, args, { stdio: ['ignore', 'pipe', 'pipe'], ...options });
  } catch (error) {
    throw Error(`${program}: ${error.stderr?.toString().trim() || error.message}`);
  }
}

function analyzeAudio(end) {
  // Isolate the same three frequency regions used by avsShaderAudio.
  const filters = [
    '[0:a]aformat=sample_rates=48000:channel_layouts=mono,asplit=3[b][m][t]',
    '[b]highpass=f=25,lowpass=f=250[bass]',
    '[m]highpass=f=250,lowpass=f=4000[mid]',
    '[t]highpass=f=4000,lowpass=f=20000[treble]',
    '[bass][mid][treble]join=inputs=3:channel_layout=3.0:map=0.0-FL|1.0-FR|2.0-FC[bands]'
  ].join(';');
  const pcm = run('ffmpeg', ['-v', 'error', '-i', audioFile, '-filter_complex', filters,
    '-map', '[bands]', '-t', (end + .025).toFixed(6), '-f', 'f32le', '-'], {
    maxBuffer: Math.ceil((end + .1) * sampleRate * 12)
  });
  const sampleCount = Math.floor(pcm.length / 12);
  if (sampleCount < end * sampleRate - 1) throw Error('The requested export extends past the end of Cipher.');

  return time => {
    const center = Math.round(time * sampleRate);
    const first = Math.max(0, center - 960);
    const last = Math.min(sampleCount, center + 960);
    const squared = [0, 0, 0];
    for (let pos = first * 12; pos < last * 12; pos += 12) {
      for (let band = 0; band < 3; band++) squared[band] += pcm.readFloatLE(pos + band * 4) ** 2;
    }
    // Fixed gains preserve identical measurements at a timecode in either cut.
    return squared.map((sum, band) => Math.min(1, Math.sqrt(sum / (last - first)) * [3.2, 4, 9][band]));
  };
}

async function setupRenderer(page, { clean, width, height, fps }) {
  const response = await page.goto(`${baseUrl}/tests/shader-render.html`);
  if (!response?.ok()) throw Error(`Cannot load the renderer at ${baseUrl}.`);
  await page.evaluate(async ({ clean, width, height, fps }) => {
    const response = await fetch('/presets/shader-saturn.js', { cache: 'no-store' });
    if (!response.ok) throw Error(`Cannot load Saturno (${response.status}).`);
    if (typeof window.avsShaderAudio !== 'function') throw Error('The shared shader audio API is unavailable.');
    const render = new Function('p', 'a', 's', await response.text());
    const state = {};
    const p = { width, height };
    let canvas;
    const a = {
      time: 0, dt: 1 / fps, analysisDt: 1 / fps, analysisTime: 0,
      presetParams: { model: clean ? 1 : 0, visor: 2, route: 0, targets: 1, scans: 1, ship: 1, warp: 1 },
      directWebGL: true, presentWebGL: surface => { canvas = surface; }
    };
    window.saturnExportFrame = ({ time, dt, bands, contextual }, capture) => {
      a.presetParams.visor = contextual ? 1 : 2;
      a.time = a.analysisTime = time;
      a.dt = a.analysisDt = dt;
      a.shaderScale = capture ? 1 : .125;
      [a.bass, a.mid, a.treble] = bands;
      canvas = null;
      render(p, a, state);
      if (!canvas) throw Error(`The preset did not present frame at ${time.toFixed(3)} s.`);
      const gl = state.linked?.gl || canvas.getContext('webgl2');
      if (!gl || gl.isContextLost() || gl.getError() !== gl.NO_ERROR) {
        throw Error(`WebGL failed at ${time.toFixed(3)} s.`);
      }
      if (capture) {
        if (canvas.width !== width || canvas.height !== height) throw Error('Unexpected render dimensions.');
        const url = canvas.toDataURL('image/jpeg', .985);
        if (!url.startsWith('data:image/jpeg;base64,')) throw Error('Could not capture a frame.');
        return url.slice('data:image/jpeg;base64,'.length);
      }
    };
  }, { clean, width, height, fps });
}

// Output time and source flight time in seconds. Preserve each shot's own
// camera and orbital state, with a faster editorial cadence after the dive.
function montage(t) {
  const cues = [[0,0,11.875],[48,570,1.8],[58,1922,9],[64,2152.5,2.8],[72,2220,2.8],[80,2265,2.8],
    [88,2020,12],[96,2383,1.85]];
  const [inPoint, scene, rate] = cues.findLast(c => t >= c[0]);
  return scene + (t - inPoint) * rate;
}
async function* frames(page, { clean, highlights, start, fps, frameCount }, bandsAt) {
  const sample = (time, dt) => ({
    time: highlights ? montage(time) : time, dt, bands: bandsAt(time),
    contextual: highlights && time >= 48
  });
  // The preset starts its clock on the first draw and retains audio history.
  // Advance both from zero to the requested in-point before capturing frames.
  let previousTime = -1 / fps;
  for (let frame = 0; frame / fps < start - 1e-8;) {
    const warmup = [];
    while (warmup.length < 30 && frame / fps < start - 1e-8) {
      previousTime = frame++ / fps;
      warmup.push(sample(previousTime, 1 / fps));
    }
    await page.evaluate(batch => { for (const frame of batch) window.saturnExportFrame(frame, false); }, warmup);
  }
  for (let frame = 0; frame < frameCount; frame++) {
    const time = start + frame / fps;
    const image = await page.evaluate(frame => window.saturnExportFrame(frame, true), sample(time, time - previousTime));
    previousTime = time;
    yield Buffer.from(image, 'base64');
    if ((frame + 1) % (fps * 5) === 0) console.log(`Rendered ${frame + 1}/${frameCount} frames`);
  }
}

async function encode(page, options, bandsAt, output) {
  const { start, fps, duration, clean, highlights } = options;
  const encoder = spawn('ffmpeg', [
    '-nostdin', '-loglevel', 'error', '-n', '-f', 'image2pipe', '-framerate', String(fps), '-vcodec', 'mjpeg', '-i', '-',
    '-ss', start.toFixed(6), '-i', audioFile, '-t', duration.toFixed(6), '-map', '0:v:0', '-map', '1:a:0', '-map_metadata', '-1',
    ...(highlights ? ['-af', 'afade=t=out:st='+Math.max(0,duration-2)+':d=2', '-vf', 'fade=t=out:st='+Math.max(0,duration-1)+':d=1'] : []),
    '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '192k',
    '-metadata', `title=Saturno${clean ? ' · observação' : ''}`,
    '-metadata', `artist=${artist}`,
    '-metadata', `comment=Music: “Cipher” by ${artist}, ${source}. ${license}. Excerpt for procedural visualization, edited to ${start}–${(start + duration).toFixed(3)} s.`,
    '-movflags', '+faststart+use_metadata_tags', output
  ], { stdio: ['pipe', 'ignore', 'inherit'] });
  const exit = once(encoder, 'exit');
  const encoded = exit.then(([code, signal]) => {
    if (code !== 0) throw Error(`ffmpeg exited with ${signal || code}.`);
  });
  try {
    await Promise.all([pipeline(Readable.from(frames(page, options, bandsAt)), encoder.stdin), encoded]);
  } catch (error) {
    encoder.kill();
    await exit.catch(() => {});
    throw error;
  }
}

function verify(output, { width, height, fps, frameCount, duration }) {
  const metadata = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', output]));
  const video = metadata.streams.find(stream => stream.codec_type === 'video');
  const audio = metadata.streams.find(stream => stream.codec_type === 'audio');
  if (video?.codec_name !== 'h264' || video.width !== width || video.height !== height ||
      video.avg_frame_rate !== `${fps}/1` || +video.nb_frames !== frameCount ||
      audio?.codec_name !== 'aac' || Math.abs(+audio.duration - duration) > .025 ||
      !metadata.format.tags?.comment?.includes(license)) {
    throw Error('The encoded file failed the video, audio or attribution checks.');
  }
}

async function main() {
  const options = settings();
  if (!options) return;
  try {
    await lstat(options.output);
    throw Error(`An output already exists at ${options.output}.`);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const trackDuration = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', audioFile]).toString());
  if (!Number.isFinite(trackDuration) || options.start + options.duration > trackDuration) {
    throw Error('The requested export extends past the end of Cipher.');
  }
  const bandsAt = analyzeAudio(options.start + options.duration);
  const { chromium } = require('../lab-src/node_modules/playwright');
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] });
  let directory;
  try {
    const page = await browser.newPage({ locale: 'pt-BR', viewport: { width: 1280, height: 720 } });
    await setupRenderer(page, options);
    await mkdir(dirname(options.output), { recursive: true });
    directory = await mkdtemp(join(dirname(options.output), '.saturn-export-'));
    const temporary = join(directory, 'render.mp4');
    await encode(page, options, bandsAt, temporary);
    verify(temporary, options);
    await link(temporary, options.output);
    console.log(`Verified ${options.frameCount} frames with soundtrack: ${options.output}`);
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true });
    await browser.close();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
