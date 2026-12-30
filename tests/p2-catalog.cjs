#!/usr/bin/env node
// Run from the project after the canonical localhost:7777 server is healthy.
// node tests/p2-catalog.cjs --output catalog.jsonl
// Resume: node tests/p2-catalog.cjs --output catalog.jsonl --resume
// Subsets use zero-based catalog indices, with --end exclusive.
// --start 0 --end 20 --only terrain-history,fft-playground --frames 8
const fs = require('node:fs');
const {chromium} = require('../lab-src/node_modules/playwright');
const origin = 'http://localhost:7777';
const width = 800, height = 450;

function options(argv) {
  const o = {start: 0, end: Infinity, frames: 8, output: null, resume: false,
    retryFailed: false, only: null, quality: 'auto', timeout: 20000};
  const fields = {'--start':'start','--end':'end','--frames':'frames',
    '--output':'output','--only':'only','--quality':'quality','--timeout':'timeout'};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--resume') { o.resume = true; continue; }
    if (arg === '--retry-failed') { o.retryFailed = true; continue; }
    if (arg === '--help') {
      console.error('Usage: node tests/p2-catalog.cjs [--output FILE --resume --retry-failed] [--start N --end N --only SLUG,SLUG --frames N --quality VALUE --timeout MS]');
      process.exit(0);
    }
    const field = fields[arg];
    if (!field || i + 1 >= argv.length) throw Error('Unknown or incomplete option ' + arg);
    const value = argv[++i];
    o[field] = ['start','end','frames','timeout'].includes(field) ? Number(value) : value;
  }
  for (const field of ['start','end','frames','timeout']) {
    if (field === 'end' && o.end === Infinity) continue;
    if (!Number.isSafeInteger(o[field]) || o[field] < 0) throw Error('Invalid ' + field);
  }
  if (!o.frames || !o.timeout || o.end < o.start) throw Error('Invalid range or sample size');
  if ((o.resume || o.retryFailed) && !o.output) throw Error('Resume requires --output');
  if (o.retryFailed && !o.resume) throw Error('--retry-failed requires --resume');
  if (o.only) o.only = new Set(o.only.split(',').map(x => x.trim()).filter(Boolean));
  return o;
}

function readPrevious(file) {
  if (!fs.existsSync(file)) throw Error('Resume file does not exist: ' + file);
  const content = fs.readFileSync(file, 'utf8');
  const records = content.split('\n').filter(x => x.trim()).map((line, i) => {
    try { return JSON.parse(line); } catch { throw Error('Invalid JSONL record ' + (i + 1)); }
  });
  if (content && !content.endsWith('\n')) throw Error('Resume file must end with a newline');
  return records;
}

(async () => {
  const opt = options(process.argv.slice(2));
  const prior = opt.resume ? readPrevious(opt.output) : [];
  const done = new Set(prior.filter(r => !opt.retryFailed || r.status === 'ok').map(r => r.key));
  const output = opt.output ? fs.openSync(opt.output, opt.resume ? 'a' : 'w') : null;
  const emit = row => {
    const line = JSON.stringify(row) + '\n';
    if (output !== null) fs.writeSync(output, line);
    else process.stdout.write(line);
  };
  let browser;
  try {
    browser = await chromium.launch({channel:'chrome', args:['--mute-audio','--enable-gpu']});
    const context = await browser.newContext({viewport:{width,height}, deviceScaleFactor:1, locale:'pt-BR'});
    await context.addCookies([{name:'putsputs-intro-v1',value:'done',url:origin + '/'}]);
    // Allow only the application and its pinned p5 runtime. Block real capture.
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === origin || url.href === 'https://cdn.jsdelivr.net/npm/p5@1.11.11/lib/p5.min.js' || ['data:','blob:'].includes(url.protocol)
        ? route.continue() : route.abort();
    });
    await context.addInitScript(() => {
      if (navigator.mediaDevices) {
        for (const name of ['getUserMedia','getDisplayMedia']) {
          if (name in navigator.mediaDevices) navigator.mediaDevices[name] = () =>
            Promise.reject(new DOMException('Capture disabled for catalog audit', 'NotAllowedError'));
        }
      }
    });
    const page = await context.newPage();
    let currentErrors = [];
    const addError = (kind, message) => {
      if (currentErrors.length < 12) currentErrors.push({kind, message:String(message).slice(0,1800)});
    };
    page.on('pageerror', e => addError('pageerror', e.message));
    page.on('console', msg => { if (msg.type() === 'error') addError('console', msg.text()); });
    page.on('requestfailed', req => {
      if (req.url().startsWith(origin + '/')) addError('requestfailed', req.url() + ' ' + req.failure()?.errorText);
    });
    await page.goto(origin + '/?preset=terrain-history', {waitUntil:'domcontentloaded', timeout:opt.timeout});
    await page.waitForFunction(() => typeof presetLibrary !== 'undefined' &&
      typeof state !== 'undefined' && !!drawCode && !!sketch, null, {timeout:opt.timeout});
    await page.addStyleTag({content:`body > #stage.ambient-stage {width:800px!important;height:450px!important;}`});
    await page.evaluate(quality => {
      $('demo').click(); // Synthetic signal only.
      if (![...qualityControl.options].some(o => o.value === quality)) throw Error('Unknown quality: ' + quality);
      qualityControl.value = quality;
      qualityControl.dispatchEvent(new Event('change', {bubbles:true}));
      // Suppress only crossfades. Normal scene draws, compilation and workers remain active.
      const begin = visualTransition.begin;
      visualTransition.cancel();
      visualTransition.begin = function(...args) {
        begin.apply(this, args);
        this.cancel();
      };
      resizeStage();
    }, opt.quality);
    const catalog = await page.evaluate(() => presetLibrary.entries({includeMerged:true})
      .map(({value,name,preparing}) => ({key:value,name,preparing}))
      .filter(e => e.key.startsWith('file:') || e.key.startsWith('lab-published:')));
    if (!catalog.length) throw Error('Built-in catalog is empty');
    const indexed = catalog.map((e,index) => ({...e,index}));
    let selected = indexed.filter(e => e.index >= opt.start && e.index < opt.end);
    if (opt.only) {
      const matches = e => opt.only.has(e.key) || opt.only.has(e.key.replace(/^file:(?:presets\/)?/,'').replace(/\.(js|frag)$/,''));
      for (const token of opt.only) {
        if (!indexed.some(e => e.key === token || e.key.replace(/^file:(?:presets\/)?/,'').replace(/\.(js|frag)$/,'') === token))
          throw Error('Unknown catalog entry: ' + token);
      }
      selected = selected.filter(matches);
    }
    console.error(JSON.stringify({catalog:catalog.length, selected:selected.length,
      chrome:browser.version(), width,height,frames:opt.frames,quality:opt.quality}));
    for (const entry of selected) {
      if (done.has(entry.key)) continue;
      currentErrors = [];
      const started = Date.now();
      try {
        await page.evaluate(key => {
          window.__catalogPreviousDraw = drawCode;
          $('error').textContent = '';
          presetLibrary.load(key);
        }, entry.key);
        const loaded = await page.waitForFunction(key => {
          if (drawCode !== window.__catalogPreviousDraw && drawCode?.analyticsPreset === key) return 'loaded';
          const error = $('error').textContent;
          const description = $('preset-description').textContent;
          return error ? 'Error: ' + error : description.startsWith('Não foi possível carregar:')
            ? description : false;
        }, entry.key, {timeout:opt.timeout, polling:100});
        const loadResult = await loaded.jsonValue();
        await loaded.dispose();
        if (loadResult !== 'loaded') throw Error(loadResult);
        const commitMs = Date.now() - started;
        // Wait for an actual worker image if this scene uses an offscreen worker.
        await page.waitForFunction(() => {
          const r = state.stageShader ?? state.geometry;
          return r?.completed == null || r.completed > 0;
        }, null, {timeout:opt.timeout, polling:100});
        const stats = await page.evaluate(async ({key, count, timeout}) => {
          const host = sketch, original = host.draw;
          // The audio-only host intentionally stops the draw and FFT loops.
          // Check the quiescent stage here, and playback in sample-links-browser.
          if (key === 'file:presets/audio-only.js') {
            const frames = host.frameCount, sequence = a.analysisSequence;
            await new Promise(resolve => setTimeout(resolve, Math.max(250, count * 1000 / 60)));
            if (!renderMode.audioOnly || !$('stage').hasAttribute('data-audio-only') ||
                sketch !== host || drawCode.analyticsPreset !== key ||
                frames !== host.frameCount || sequence !== a.analysisSequence)
              throw Error('Audio-only stage did not stay idle');
            return {frames:0, fps:null, idle:true, stageSize:[$('stage').clientWidth,$('stage').clientHeight],
              hostSize:[host.width,host.height], error:$('error').textContent || null};
          }
          if (typeof original !== 'function') throw Error('Missing application draw');
          // Time the complete host draw, including analysis and presentation.
          const cpu = [], intervals = [], workerCpu = [], gpu = [], workerGpu = [];
          let previous, initialCompleted, lastCompleted, firstTime, lastTime;
          let warm = 2;
          await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(Error('Timed out sampling application frames')), timeout);
            host.draw = function(...args) {
              const t = performance.now();
              try { return original.apply(this, args); }
              finally {
                const end = performance.now();
                if (drawCode?.analyticsPreset !== key || sketch !== host) {
                  clearTimeout(timer); reject(Error('Scene changed during sampling'));
                } else if (warm) warm--;
                else {
                  const r = state.stageShader ?? state.geometry;
                  if (firstTime == null) { firstTime = t; initialCompleted = r?.completed; }
                  if (previous != null) intervals.push(t - previous);
                  previous = t; lastTime = end;
                  if (r?.completed !== lastCompleted && Number.isFinite(r?.lastWorkerCpuMs))
                    workerCpu.push(r.lastWorkerCpuMs);
                  lastCompleted = r?.completed;
                  cpu.push(end - t);
                  if (Number.isFinite(a.gpuFrameMs)) gpu.push(a.gpuFrameMs);
                  if (Number.isFinite(r?.workerGpuMs)) workerGpu.push(r.workerGpuMs);
                  if (cpu.length >= count) { clearTimeout(timer); resolve(); }
                }
              }
            };
          }).finally(() => { host.draw = original; });
          const summary = xs => {
            if (!xs.length) return null;
            const sorted = [...xs].sort((x,y) => x-y);
            return Object.fromEntries([['p50',.5],['p95',.95],['max',1]].map(([name,q]) =>
              [name,+sorted[Math.ceil(q*sorted.length)-1].toFixed(2)]));
          };
          const elapsed = lastTime - firstTime;
          const span = intervals.reduce((s,x) => s+x,0);
          return {frames:cpu.length, fps:span ? +(1000*intervals.length/span).toFixed(1) : null,
            cpuMs:summary(cpu), intervalMs:summary(intervals),
            workerFrames:initialCompleted == null ? null : lastCompleted-initialCompleted,
            workerFps:initialCompleted == null || !elapsed ? null : +(1000*(lastCompleted-initialCompleted)/elapsed).toFixed(1),
            workerCpuMs:summary(workerCpu), gpuMs:summary(gpu), workerGpuMs:summary(workerGpu),
            stageSize:[$('stage').clientWidth,$('stage').clientHeight],
            hostSize:[host.width,host.height], error:$('error').textContent || null};
        }, {key:entry.key, count:opt.frames, timeout:opt.timeout});
        if (stats.stageSize.join('x') !== '800x450' || stats.hostSize.join('x') !== '800x450')
          addError('size','Unexpected stage or host dimensions');
        if (opt.frames > 2 && stats.workerFrames === 0)
          addError('worker','Worker delivered no new frame during sampling');
        const status = stats.error || currentErrors.length ? 'error' : 'ok';
        emit({...entry,status,commitMs,...stats,errors:currentErrors});
        if (status !== 'ok') process.exitCode = 1;
      } catch (e) {
        emit({...entry,status:'error',elapsedMs:Date.now()-started,error:e.message,errors:currentErrors});
        process.exitCode = 1;
      }
      console.error(entry.index + ' ' + entry.key);
    }
    await context.close();
  } finally {
    if (browser) await browser.close();
    if (output !== null) fs.closeSync(output);
  }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
