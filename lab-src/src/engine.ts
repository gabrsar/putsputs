import butterchurn from 'butterchurn';
import { compileModule } from 'eel-wasm';
import { addressKey, type Diagnostic, type Preset, type Values } from './preset';

export const engineVersion = '3.0.0-beta.5';
export const meshWidth = 48;
export const meshHeight = 36;
export const bands = ['bass', 'mid', 'treb'] as const;
type AudioBytes = { timeByteArray: Uint8Array; timeByteArrayL: Uint8Array; timeByteArrayR: Uint8Array };
type Levels = { val: Float32Array; att: Float32Array; updateAudioLevels(fps: number, frame: number): void };
type ShaderStage = { shaderProgram: WebGLProgram };
type Blur = { blurVerticalFrameBuffer: WebGLFramebuffer; blurHorizontalFrameBuffer: WebGLFramebuffer };
type Runner = { mdVSQAfterFrame?: Values; preset: { globalPools?: { perFrame: Record<string, WebAssembly.Global> } } };
type Renderer = {
  fps: number; frameNum: number; time: number; timeHist: number[]; lastTime: number;
  texsizeX: number; texsizeY: number;
  targetFrameBuffer: WebGLFramebuffer; prevFrameBuffer: WebGLFramebuffer; compFrameBuffer: WebGLFramebuffer;
  blurShader1: Blur; blurShader2: Blur; blurShader3: Blur;
  audioLevels: Levels; globalVars?: Values; mdVSFrame?: Values; presetEquationRunner: Runner;
  warpUVs: Float32Array;
  prevWarpShader: ShaderStage; prevCompShader: ShaderStage;
};
type Visualizer = {
  gl: WebGL2RenderingContext;
  internalCanvas: OffscreenCanvas | HTMLCanvasElement;
  renderer: Renderer;
  audio: AudioBytes & { freqArray?: Float32Array };
  loadPreset(preset: Preset, blendTime: number): Promise<void>;
  createPerFramePool(base:Values): Record<string,WebAssembly.Global>;
  render(options: { elapsedTime: number; audioLevels?: AudioBytes }): void;
  setRendererSize(width: number, height: number, options: { pixelRatio: number }): void;
  connectAudio(node: AudioNode): void;
  disconnectAudio(node: AudioNode): void;
};

export type AudioMode = 'synth' | 'file' | 'mic' | 'manual';
export type RenderMetrics = { fps: number; width: number; height: number };
export type AudioFrame = { waveform: Uint8Array; spectrum: Float32Array };

export function validateEquations(preset: Preset): Diagnostic[] {
  const blocks = [['init', preset.init_eqs_eel], ['frame', preset.frame_eqs_eel], ['pixel', preset.pixel_eqs_eel]];
  for (const tab of ['shapes', 'waves'] as const) {
    preset[tab].forEach((item, slot) => {
      blocks.push([addressKey({ tab, slot, part: 'init' }), item.init_eqs_eel]);
      blocks.push([addressKey({ tab, slot, part: 'frame' }), item.frame_eqs_eel]);
      if ('point_eqs_eel' in item && typeof item.point_eqs_eel === 'string') blocks.push([addressKey({ tab, slot, part: 'point' }), item.point_eqs_eel]);
    });
  }
  return blocks.flatMap(([page, code]) => {
    if (!code.trim()) return [];
    try {
      compileModule({ pools: { local: new Set() }, functions: { check: { pool: 'local', code } }, eelVersion: preset.version });
      return [];
    } catch (failure) {
      const error = failure as Error & { loc?: { first_line: number; first_column: number } };
      return [{ page, line: error.loc?.first_line ?? 1, column: (error.loc?.first_column ?? 0) + 1, message: error.message }];
    }
  });
}

function frameIdentifiers(preset:Preset) {
  const code=(preset.init_eqs_eel+'\n'+preset.frame_eqs_eel)
    .replace(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g,' ');
  return new Set([...code.matchAll(/\b[a-z_]\w*\b/gi)]
    .filter(match=>!/^\s*\(/.test(code.slice(match.index+match[0].length)))
    .map(match=>match[0].toLowerCase()));
}

const tag = 'MILKDROP_LAB_SOURCE';
function markShader(code: string, page: 'warp' | 'comp') {
  if (!code.trim()) return code;
  const begin = (line: number) => `\n// ${tag} ${page} ${line}\n`;
  const end = `\n// ${tag} END\n`;
  const index = code.indexOf('shader_body');
  if (index < 0) return begin(1) + code + end;
  const brace = code.indexOf('{', index);
  const close = code.lastIndexOf('}');
  if (brace < 0 || close < brace || code.slice(close + 1).replace(/\/\/[^\n]*/g, '').trim()) {
    throw new ShaderFailure([{ page, line: code.slice(0, index).split('\n').length, column: 1, message: 'Use shader_body { … } com chaves delimitando o corpo.' }]);
  }
  return begin(1) + code.slice(0, index) + end + code.slice(index, brace + 1)
    + begin(code.slice(0, brace).split('\n').length) + code.slice(brace + 1, close) + end + '}';
}

class ShaderFailure extends Error {
  constructor(readonly diagnostics: Diagnostic[]) { super(diagnostics[0]?.message); }
}

function shaderDiagnostics(source: string, log: string): Diagnostic[] {
  const positions = source.split('\n');
  const segments = positions.flatMap((text, i) => {
    const match = new RegExp(`${tag} (warp|comp|END)(?: (\\d+))?`).exec(text);
    return match ? [{ at: i + 1, page: match[1], line: Number(match[2] ?? 1) }] : [];
  });
  const fallback = segments.find(marker => marker.page !== 'END')?.page ?? 'warp';
  const errors = [...log.matchAll(/(?:ERROR|WARNING):\s*\d+:(\d+)(?::\s*\d+)?\s*:\s*([^\n]+)/g)];
  return (errors.length ? errors : [[log, '1', log]]).map(([, glLine, message]) => {
    const position = Number(glLine);
    const marker = [...segments].reverse().find(mark => mark.at < position);
    return {
      page: marker && marker.page !== 'END' ? marker.page : fallback,
      line: marker && marker.page !== 'END' ? marker.line + position - marker.at - 1 : 1,
      column: 1, message: message.trim(),
    };
  });
}

export function sampleSignal(target: Uint8Array, time: number, levels?: readonly number[], rate = 44100) {
  const pulse = .25 + .75 * Math.pow(.5 + .5 * Math.sin(time * Math.PI * 3.3), 3);
  const low = levels ? levels[0] * .20 : .23 + pulse * .3;
  const middle = levels ? levels[1] * .11 : .13 + .06 * Math.sin(time * 2.9);
  const high = levels ? levels[2] * .045 : .045 + .04 * pulse;
  const offset = time % 600;
  for (let i = 0; i < target.length; i++) {
    const t = offset + i / rate;
    const v = low * Math.sin(t * 2 * Math.PI * 88)
      + middle * (.68 * Math.sin(t * 2 * Math.PI * 450) + .32 * Math.sin(t * 2 * Math.PI * 921))
      + high * Math.sin(t * 2 * Math.PI * 4147);
    target[i] = Math.max(0, Math.min(255, Math.round(128 + 116 * v)));
  }
}

export class LabEngine {
  private visualizer: Visualizer;
  private context: AudioContext;
  private input?: AudioNode;
  private monitor: GainNode;
  private file?: HTMLAudioElement;
  private fileUrl?: string;
  private stream?: MediaStream;
  private audioRequest = 0;
  private disposed = false;
  private audioBytes = new Uint8Array(1024);
  private lastDraw = 0;
  private applyQueue = Promise.resolve();
  private mode: AudioMode = 'synth';
  manual = [1, .8, .6];
  paused = false;
  speed = 1;
  fps = 0;
  applied?: Preset;

  constructor(private canvas: HTMLCanvasElement) {
    this.context = new AudioContext();
    this.visualizer = butterchurn.createVisualizer(this.context, canvas, {
      width: 480, height: 360, pixelRatio: 1, meshWidth, meshHeight,
    }) as Visualizer;
    this.monitor = this.context.createGain();
    this.monitor.connect(this.context.destination);
    const levels = this.visualizer.renderer.audioLevels;
    const update = levels.updateAudioLevels.bind(levels);
    // Pinned Butterchurn renderer internals. Override the inputs before EEL and shaders read them.
    levels.updateAudioLevels = (fps, frame) => {
      if (this.mode !== 'manual') { update(fps, frame); return; }
      for (let i = 0; i < 3; i++) {
        levels.val[i] = this.manual[i];
        levels.att[i] += (levels.val[i] - levels.att[i]) * .18;
      }
    };
  }

  setSize(width: number, height: number) {
    const scale = Math.min(1, 1100 / Math.max(width, height));
    const w = Math.max(2, Math.round(width * scale));
    const h = Math.max(2, Math.round(height * scale));
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.visualizer.setRendererSize(w, h, { pixelRatio: 1 });
    if (this.paused && this.applied) this.canvas.getContext('2d')?.drawImage(this.visualizer.internalCanvas,0,0);
  }

  apply(preset: Preset, reset = false): Promise<Diagnostic[]> {
    const job = this.applyQueue.then(async () => {
      if (this.disposed) return [];
      const errors = validateEquations(preset);
      if (errors.length) return errors;
      const renderer = this.visualizer.renderer;
      const snapshot = { ...renderer };
      const { gl } = this.visualizer;
      const { createProgram, createShader, compileShader, linkProgram } = gl;
      const programs: WebGLProgram[] = [];
      const shaders: WebGLShader[] = [];
      const stages = [renderer.prevWarpShader, renderer.prevCompShader];
      const oldPrograms = stages.map(stage => stage.shaderProgram);
      let loaded = false;
      try {
        const enginePreset = { ...preset, warp: markShader(preset.warp, 'warp'), comp: markShader(preset.comp, 'comp') };
        if (reset) Object.assign(renderer, { time: 0, frameNum: 0, timeHist: [0], fps: 30, lastTime: performance.now() });
        gl.createProgram = () => {
          const program = createProgram.call(gl);
          if (program) programs.push(program);
          return program;
        };
        gl.createShader = type => {
          const shader = createShader.call(gl, type);
          if (shader) shaders.push(shader);
          return shader;
        };
        gl.compileShader = shader => {
          compileShader.call(gl, shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            throw new ShaderFailure(shaderDiagnostics(gl.getShaderSource(shader) ?? '', gl.getShaderInfoLog(shader) || 'Falha de compilação GLSL.'));
          }
        };
        gl.linkProgram = program => {
          linkProgram.call(gl, program);
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            const source = (gl.getAttachedShaders(program) ?? []).map(shader => gl.getShaderSource(shader)).join('\n');
            throw new ShaderFailure(shaderDiagnostics(source, gl.getProgramInfoLog(program) || 'Falha ao vincular shader.'));
          }
        };
        const visualizer=this.visualizer;
        const createPool=visualizer.createPerFramePool;
        const names=frameIdentifiers(preset);
        // Butterchurn normally leaves custom identifiers inside the module. Give
        // those globals explicit bindings so the Lab can read them after a frame.
        visualizer.createPerFramePool=function(base){
          const pool=createPool.call(this,base);
          for(const name of names){
            if(!Object.hasOwn(pool,name)&&!/^q(?:[1-9]|[12]\d|3[0-2])$/.test(name)){
              Object.defineProperty(pool,name,{value:new WebAssembly.Global({value:'f64',mutable:true},0),enumerable:true});
            }
          }
          return pool;
        };
        try { await visualizer.loadPreset(enginePreset, 0); }
        finally { visualizer.createPerFramePool=createPool; }
        this.applied = preset;
        loaded = true;
      } catch (error) {
        Object.assign(renderer, snapshot);
        stages.forEach((stage, i) => { stage.shaderProgram = oldPrograms[i]; });
        return error instanceof ShaderFailure ? error.diagnostics
          : [{ page: 'init', line: 1, column: 1, message: error instanceof Error ? error.message : String(error) }];
      } finally {
        gl.createProgram = createProgram;
        gl.createShader = createShader;
        gl.compileShader = compileShader;
        gl.linkProgram = linkProgram;
        shaders.forEach(shader => gl.deleteShader(shader));
        (loaded ? oldPrograms : programs).forEach(program => gl.deleteProgram(program));
      }
      if (this.paused) this.draw(performance.now(), true);
      return [];
    });
    this.applyQueue = job.then(() => {}, () => {});
    return job;
  }

  draw(now: number, force = false) {
    if (!this.applied || (this.paused && !force)) return;
    const elapsed = this.lastDraw ? Math.max(.001, Math.min(.05, (now - this.lastDraw) / 1000)) : 1 / 60;
    this.lastDraw = now;
    if (!force) this.fps = this.fps ? this.fps * .9 + .1 / elapsed : 1 / elapsed;
    const renderer = this.visualizer.renderer;
    // Butterchurn adds 1/fps to time before updating its FPS estimate.
    // Apply a separate clock so speed doesn't skew FPS or audio smoothing.
    renderer.time += (force ? 0 : elapsed * this.speed) - 1 / renderer.fps;
    const generated = this.mode === 'synth' || this.mode === 'manual';
    if (generated) sampleSignal(this.audioBytes, now / 1000, this.mode === 'manual' ? this.manual : undefined, this.context.sampleRate);
    const samples = { timeByteArray: this.audioBytes, timeByteArrayL: this.audioBytes, timeByteArrayR: this.audioBytes };
    this.visualizer.render({ elapsedTime: elapsed, audioLevels: generated ? samples : undefined });
  }

  readVariables(): Values {
    const { renderer } = this.visualizer;
    const runner = renderer.presetEquationRunner;
    const values = { ...renderer.globalVars, ...renderer.mdVSFrame, ...runner.mdVSQAfterFrame };
    for (const [key, value] of Object.entries(runner.preset.globalPools?.perFrame ?? {})) values[key] ??= Number(value.value);
    return values;
  }

  readMetrics(): RenderMetrics {
    const { texsizeX, texsizeY } = this.visualizer.renderer;
    return { fps: Math.round(this.fps), width: texsizeX, height: texsizeY };
  }

  readAudio(): AudioFrame | undefined {
    const { audio } = this.visualizer;
    if (!audio.freqArray) return;
    return { waveform: audio.timeByteArray, spectrum: audio.freqArray };
  }

  readBands() {
    const values = this.visualizer.renderer.globalVars;
    return bands.map(band => values?.[band] ?? NaN);
  }

  drawMesh(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) return;
    const { width: w, height: h } = canvas;
    const uv = this.visualizer.renderer.warpUVs;
    context.clearRect(0, 0, w, h);
    context.strokeStyle = '#c3fa7280';
    context.lineWidth = .65;
    context.beginPath();
    const point = (x: number, y: number, move: boolean) => {
      const index = (y * (meshWidth + 1) + x) * 2;
      const u = this.applied ? uv[index] : x / meshWidth;
      const v = this.applied ? 1 - uv[index + 1] : y / meshHeight;
      if (move) context.moveTo(u * w, v * h);
      else context.lineTo(u * w, v * h);
    };
    for (let y = 0; y <= meshHeight; y++) for (let x = 0; x <= meshWidth; x++) point(x, y, x === 0);
    for (let x = 0; x <= meshWidth; x++) for (let y = 0; y <= meshHeight; y++) point(x, y, y === 0);
    context.stroke();
  }

  clearFeedback() {
    const { gl, renderer } = this.visualizer;
    const previous = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    const blurs = [renderer.blurShader1, renderer.blurShader2, renderer.blurShader3];
    const buffers = [renderer.targetFrameBuffer, renderer.prevFrameBuffer, renderer.compFrameBuffer,
      ...blurs.flatMap(blur => [blur.blurVerticalFrameBuffer, blur.blurHorizontalFrameBuffer])].filter(Boolean);
    for (const buffer of buffers) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, previous);
    this.canvas.getContext('2d')?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private releaseInput() {
    if (this.input) {
      this.visualizer.disconnectAudio(this.input);
      this.input.disconnect();
    }
    this.stream?.getTracks().forEach(track => track.stop());
    this.file?.pause();
    if (this.fileUrl) URL.revokeObjectURL(this.fileUrl);
    this.input = undefined;
    this.stream = undefined;
    this.file = undefined;
    this.fileUrl = undefined;
  }

  async changeAudio(mode: AudioMode, file?: File) {
    const request = ++this.audioRequest;
    if (mode === 'synth' || mode === 'manual') {
      this.releaseInput();
      this.mode = mode;
      return true;
    }
    await this.context.resume();
    if (request !== this.audioRequest) return false;
    if (mode === 'mic') {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microfone indisponível neste navegador.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (request !== this.audioRequest) {
        stream.getTracks().forEach(track => track.stop());
        return false;
      }
      this.releaseInput();
      this.stream = stream;
      this.input = this.context.createMediaStreamSource(stream);
    } else if (file) {
      const url = URL.createObjectURL(file);
      const audio = new Audio(url);
      audio.loop = true;
      try { await audio.play(); } catch (failure) { URL.revokeObjectURL(url); throw failure; }
      if (request !== this.audioRequest) { audio.pause(); URL.revokeObjectURL(url); return false; }
      this.releaseInput();
      this.file = audio;
      this.fileUrl = url;
      this.input = this.context.createMediaElementSource(audio);
      this.input.connect(this.monitor);
    } else return false;
    this.visualizer.connectAudio(this.input);
    this.mode = mode;
    return true;
  }

  setMuted(muted: boolean) {
    this.monitor.gain.setValueAtTime(muted ? 0 : 1, this.context.currentTime);
  }

  dispose() {
    this.disposed = true;
    this.audioRequest++;
    this.releaseInput();
    void this.applyQueue.then(() => this.visualizer.gl.getExtension('WEBGL_lose_context')?.loseContext());
    void this.context.close();
  }
}
