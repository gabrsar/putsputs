// Run with ./dev.sh && node tests/antese-browser.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('../lab-src/node_modules/playwright');

const base = 'http://localhost:7777/';
const key = 'file:presets/antese.js';
const names = ['Rhythm', 'Antese', 'Persistência', 'Varredura', 'Pontos', 'Predomínio', 'Carta estelar',
 'Voltas', 'Recorrência', 'Estatísticas da sessão', 'Balanço de potência', 'Relatório 95', 'Grade de pulsos', 'Cromagrama', 'Sustentação', 'FFT aberta'];

function fixture() {
 const rate = 24000, frames = 90 * rate;
 const wav = Buffer.alloc(44 + 2 * frames);
 wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
 wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
 wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28);
 wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
 wav.write('data', 36); wav.writeUInt32LE(frames * 2, 40);
 const beat = new Int16Array(rate / 2);
 for (let i = 0; i < beat.length; i++) {
  const t = i / rate, p = 2 * Math.PI * t;
  beat[i] = 32767 * (.15 * Math.sin(750 * p) + .21 * Math.exp(-14 * t) * Math.sin(100 * p)
   + .07 * Math.exp(-7 * t) * Math.sin(2750 * p));
 }
 for (let i = 0; i < frames; i++) wav.writeInt16LE(beat[i % beat.length], 44 + i * 2);
 return { name: 'antese-test.wav', mimeType: 'audio/wav', buffer: wav };
}

(async () => {
 const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-gpu'] });
 let page;
 try {
  page = await browser.newPage({
   viewport: { width: 1280, height: 720 }, locale: 'pt-BR', reducedMotion: 'reduce', hasTouch: true,
   serviceWorkers: 'block'
  });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.context().addCookies([{ name: 'putsputs-intro-v1', value: 'done', url: base }]);
  await page.addInitScript(() => {localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics', 'no');localStorage.setItem('putsputs-controls-intro','1');});
  await page.goto(base + '?preset=antese&antese-model=7', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => state.antese?.scene === 7 && !visualTransition.active);
  assert.equal(await page.inputValue('#preset'), key);
  assert.equal(new URL(page.url()).searchParams.get('antese-model'), '7');

  const values = () => page.evaluate(() => Object.fromEntries(
   ['historySec', 'cutoffDb', 'halo', 'cycles'].map(name => [name, a.presetParams[name]])
  ));
  assert.deepEqual(await values(), { historySec: 16, cutoffDb: -35, halo: 1, cycles: 0 });

  await page.setInputFiles('#upload', fixture());
  await page.waitForFunction(() => state.antese?.input.analysis.frames.length > 40);
  await page.evaluate(() => {
   const { analysis, epoch } = state.antese.input;
   window.anteseHistory = { analysis, epoch, firstFrame: analysis.frames[0] };
  });
  const historyIntact = () => page.evaluate(() => {
   const { analysis, epoch } = state.antese.input;
   return analysis === anteseHistory.analysis && epoch === anteseHistory.epoch &&
    analysis.frames.includes(anteseHistory.firstFrame);
  });

  const stage = page.locator('#stage canvas[data-avs-bound]');
  await stage.focus();
  await page.keyboard.press('KeyH');
  await page.waitForFunction(() => document.body.classList.contains('chrome-manual'));
  assert.equal(await page.evaluate(() => !!state.antese.held), false);
  await page.keyboard.press('KeyH');
  await page.waitForFunction(() => !document.body.classList.contains('chrome-manual'));
  const pinned = await page.getAttribute('#pin-ui', 'aria-pressed');
  await page.keyboard.press('KeyI');
  await page.waitForFunction(value => document.querySelector('#pin-ui').getAttribute('aria-pressed') !== value, pinned);
  assert.equal(await page.evaluate(() => !!state.antese.info), false);
  await page.keyboard.press('KeyI');
  await page.keyboard.press('KeyL');
  await page.waitForFunction(() => document.querySelector('#library-dialog').open);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#library-dialog').open);

  while (!await page.locator('#control-studio').isVisible()) await page.locator('#settings-toggle').click();
  await page.locator('[data-tab=shader]').click();
  const panel = page.locator('#control-studio');
  const cycles = panel.locator('[data-group=cycles]');
  await cycles.locator('[data-option="1"]').click();
  const fill = async (name,value) => {
   const input=panel.locator('[data-param="'+name+'"] .cs-input');
   await input.fill(value); await input.press('Tab');
  };
  await fill('historySec','64');
  await fill('cutoffDb','-42');
  await fill('halo','0');
  await page.locator('#studio-basic').click();
  const quick = page.locator('#quick-model');
  assert.equal(await quick.locator('.variant-choice').count(), names.length);
  async function choose(index) {
   // Rhythm's dwell outlasts the normal stage chrome idle delay.
   if (await page.locator('body').evaluate(body => body.classList.contains('chrome-idle'))) {
    await page.mouse.move(90, 70);
    await page.mouse.move(110, 85);
   }
   const option = quick.getByRole('button', { name: names[index], exact: true });
   if (!await option.isVisible()) await page.locator('#model-picker .model-summary[aria-controls=quick-model]').click();
   await option.click();
   await page.waitForFunction(i => a.presetParams.model === i && state.antese?.model === i &&
    (i === 0 || state.antese.scene === i), index);
   assert.equal(new URL(page.url()).searchParams.get('antese-model'), String(index));
   assert(await historyIntact(), names[index] + ' kept the analysis instance and first frame');
  }
  for (const index of [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 1]) await choose(index);
  await page.locator('#settings-toggle').click();
  await page.locator('#studio-close').click();
  assert(!await cycles.isVisible());

  await page.locator('#stage canvas[data-avs-bound]').focus();
  await page.keyboard.press('KeyP');
  const held = await (await page.waitForFunction(() => state.antese?.held?.frames.at(-1)?.t)).jsonValue();
  await page.waitForFunction(t => state.antese.input.analysis.frames.at(-1)?.t > t + .2, held);
  assert.equal(await page.evaluate(() => state.antese.held.frames.at(-1).t), held);
  await page.keyboard.press('KeyP');
  await page.waitForFunction(() => state.antese && !state.antese.held);
  await page.keyboard.press('KeyU');
  await page.waitForFunction(() => state.antese?.info && state.antese.actions.some(action => action.id === 'close'));
  await page.keyboard.press('KeyU');
  await page.waitForFunction(() => state.antese && !state.antese.info);
  const band = await page.evaluate(() => state.antese.bandHz);
  await page.keyboard.press('BracketRight');
  await page.waitForFunction(hz => state.antese.bandHz > hz, band);
  await page.keyboard.press('BracketLeft');
  await page.waitForFunction(hz => state.antese.bandHz === hz, band);

  for (const [width, height] of [[844, 390], [800, 800]]) {
   await page.setViewportSize({ width, height });
   await page.mouse.move(width / 2, height / 2);
   await page.waitForFunction(() => {
    const mark = document.querySelector('#about-toggle .brand-wordmark').getBoundingClientRect();
    const time = document.querySelector('#local-time').getBoundingClientRect();
    const controls = document.querySelector('.header-controls').getBoundingClientRect();
    return mark.width > 0 && mark.left >= 0 && mark.right < controls.left &&
     time.width > 0 && time.right <= innerWidth;
   });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => {
   const { width, height, canvas } = sketch;
   const bounds = canvas.getBoundingClientRect();
   const { sheet, actions } = state.antese;
   const band = actions.find(action => action.id === 'band');
   const unit = Math.min(width / 820, height / 900);
   return width < height && sheet.width < sheet.height && bounds.right <= innerWidth + 1 &&
    band && (band.x + band.w) * unit <= width;
  });
  async function touch(action, fraction = .5) {
   await page.waitForFunction(id => state.antese.actions.some(action => action.id === id), action);
   const { x, y, before } = await page.evaluate(({ action, fraction }) => {
    const target = state.antese.actions.find(row => row.id === action);
    const { width, height } = sketch;
    const unit = Math.min(width / 820, height / 900);
    const bounds = sketch.canvas.getBoundingClientRect();
    const before = state.antese.bandHz;
    // Choose the opposite side when the automatic focus starts high.
    if (action === 'band' && before > 1000) fraction = 1 - fraction;
    const x = target.x + target.w * fraction, y = target.y + target.h / 2;
    return {
     x: bounds.left + x * unit * bounds.width / width,
     y: bounds.top + y * unit * bounds.height / height,
     before
    };
   }, { action, fraction });
   const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.outerHTML.slice(0, 200), { x, y });
   assert.match(hit ?? '', /<canvas\b/, 'Touch at ' + action + ' reached the stage at ' + Math.round(x) + ', ' + Math.round(y));
   await page.touchscreen.tap(x, y);
   if (action === 'band')
    await page.waitForFunction(hz => state.antese && state.antese.bandHz !== hz, before);
  }
  await touch('band', 0.88);
  await touch('level');
  await page.waitForFunction(() => state.antese.readClass != null);
  // A finger on the portrait histogram should keep tracking the same
  // class after touchend, without a permanent hover or a second tap.
  const finger = await page.context().newCDPSession(page);
  const levelPoint = j => page.evaluate(j => {
   const r = state.antese.actions.find(z => z.id === 'level');
   const { width, height, canvas } = sketch;
   const unit = Math.min(width / 820, height / 900), box = canvas.getBoundingClientRect();
   const x = box.left + (r.x + r.w * .5) * unit * box.width / width;
   const y = box.top + (r.y + r.h * (1 - (j + .5) / 32)) * unit * box.height / height;
   return { x, y, id: 1 };
  }, j);
  await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [await levelPoint(5)] });
  await page.waitForFunction(() => state.antese.drag?.id === 'level' && state.antese.readClass === 5);
  for (const row of [11, 20, 26, 4]) {
   await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [await levelPoint(row)] });
   await page.waitForFunction(j => state.antese.readClass === j, row);
  }
  await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => !state.antese.drag && !state.antese.hover);
  assert.equal(await page.evaluate(() => state.antese.readClass), 4);
  await finger.detach();
  await stage.focus();
  await page.keyboard.press('Period');
  await page.waitForFunction(() => state.antese.readClass === 5);
  await page.keyboard.press('Comma');
  await page.waitForFunction(() => state.antese.readClass === 4);
  // A tap wakes the player controls. The next touch must still reach the plate.
  await touch('hold');
  await page.waitForFunction(() => !!state.antese.held);
  await touch('info');
  await page.waitForFunction(() => state.antese.info);
  await touch('info');
  await page.waitForFunction(() => !state.antese.info);
  await touch('hold');
  await page.waitForFunction(() => !state.antese.held);
  await page.locator('#settings-toggle').click();
  await choose(9);
  await page.waitForFunction(() => state.antese.scene === 9 &&
   ['export', 'reset'].every(id => state.antese.actions.some(action => action.id === id)));

  await touch('groups');
  await page.waitForFunction(() => state.antese.groups && state.antese.actions.some(z => z.id === 'register3'));
  const download = page.waitForEvent('download');
  await touch('export');
  const xls = await download;
  assert.match(xls.suggestedFilename(), /\.xls$/);
  const bytes = require('node:fs').readFileSync(await xls.path());
  assert.equal(bytes.subarray(0,8).toString('hex'), 'd0cf11e0a1b11ae1');
  assert(bytes.includes(Buffer.from('Tempo analisado', 'utf16le')));
  const elapsed = await page.evaluate(() => state.antese.input.session.seconds);
  await touch('reset');
  await page.waitForFunction(() => state.antese.confirmUntil > performance.now());
  assert(await page.evaluate(t => state.antese.input.session.seconds >= t, elapsed));
  await touch('reset');
  await page.waitForFunction(t => state.antese.input.session.seconds < t, elapsed);
  assert(await historyIntact(), 'session reset preserves rolling PCM');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => !a.reducedMotion);
  await choose(1);
  await page.evaluate(() => {
   const context = state.antese.sheet.getContext('2d');
   const fillText = context.fillText;
   const framesDrawn = [];
   window.stopAnteseOpening = () => {
    context.fillText = fillText;
    return framesDrawn;
   };
   context.fillText = function (label, ...args) {
    const { turn, scene, input } = state.antese;
    if (scene === 2) {
     const count = /·\s+(\d+) janelas/.exec(label);
     const time = /^t = (\d+,\d+) s$/.exec(label);
     if (count) {
      const frames = input.analysis.frames;
      framesDrawn.push({
       opening: turn?.from === 1,
       count: Number(count[1]),
       liveCount: frames.length,
       liveTime: frames.at(-1)?.t.toFixed(2).replace('.', ',')
      });
     } else if (time && framesDrawn.length) {
      framesDrawn.at(-1).time = time[1];
     }
    }
    return fillText.call(this, label, ...args);
   };
  });
  await choose(2);
  await page.waitForFunction(() => state.antese.turn?.from === 1);
  await page.waitForFunction(() => state.antese.scene === 2 && !state.antese.turn);
  const opening = await page.evaluate(() => stopAnteseOpening());
  const moving = opening.filter(frame => frame.opening);
  assert(moving.length >= 2, 'the opening drew multiple frames with a timestamp');
  assert(moving.at(-1).count > moving[0].count, 'the displayed window count increased during the opening');
  assert.notEqual(moving.at(-1).time, moving[0].time, 'the displayed time advanced during the opening');
  for (const frame of moving) {
   assert.equal(frame.count, frame.liveCount, 'the displayed window count matched the live analysis');
   assert.equal(frame.time, frame.liveTime, 'the displayed time matched the live analysis');
  }
  const settled = opening.find(frame => !frame.opening);
  assert(settled, 'Persistence kept drawing after the opening ended');
  assert.equal(settled.count, settled.liveCount);
  await choose(0);
  await page.locator('#stage canvas[data-avs-bound]').focus();
  await page.keyboard.press('KeyY');
  await page.waitForFunction(() => state.antese.locked);
  await page.keyboard.press('KeyY');
  await page.waitForFunction(() => !state.antese.locked);
  await page.waitForFunction(() => state.antese.scene === 2 && state.antese.turn?.from === 1, null, { timeout: 30000 });
  assert(await historyIntact());

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => a.reducedMotion);
  await choose(1);
  await choose(2);
  assert.equal(await page.evaluate(() => state.antese.turn), null);

  await choose(0);
  await page.waitForFunction(() => state.antese.model === 0 && state.antese.scene === 2, null, { timeout: 30000 });
  assert.equal(await page.evaluate(() => state.antese.turn), null, 'Rhythm advances without the fold under reduced motion');
  assert(await historyIntact());

  await choose(7);
  await page.locator('#settings-toggle').click();
  await page.locator('[data-tab=shader]').click();
  assert.equal(await cycles.locator('[data-option="1"]').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await values(), { historySec: 64, cutoffDb: -42, halo: 0, cycles: 1 });

  // The player's pause normally suppresses all draws. A language change
  // must update both the DOM and the plate without a seek or another sample.
  await page.locator('#studio-close').click();
  await page.locator('#stage canvas[data-avs-bound]').focus();
  await page.keyboard.press('KeyP');
  await page.waitForFunction(() => !!state.antese.held);
  await page.keyboard.press('KeyU');
  await page.waitForFunction(() => state.antese.info);
  await page.evaluate(() => avsPlayer.toggle({ smooth: false }));
  await page.waitForFunction(() => avsPlayer.visualPaused && !avsPlayer.pausing);
  const checks = await page.evaluate(async () => {
   const v = state.antese, held = v.held, initialTime = v.clock;
   const pick = document.getElementById('language-select');
   const g = v.sheet.getContext('2d'), original = g.fillText;
   const labels = new Set(), results = {};
   g.fillText = function(label, ...args) {
    labels.add(String(label).replace(/[\u2066-\u2069]/g, ''));
    return original.call(this, label, ...args);
   };
   try {
    for (const lang of ['en', 'zh-CN', 'hi', 'es', 'ar', 'pt-BR']) {
     labels.clear();
     pick.value = lang;
     pick.dispatchEvent(new Event('change'));
     for (let i=0; i<20 && !labels.size; i++) await new Promise(requestAnimationFrame);
     const t = PutsI18n.t;
     const name = t('Voltas');
     const choices = [...document.querySelectorAll('#quick-model .variant-choice')];
     results[lang] = {
      title: labels.has(name.toLocaleUpperCase(lang)),
      transport: labels.has(t('AO VIVO · PCM')),
      key: labels.has(t('P  RETOMAR')),
      method: labels.has(t('Picos ≥ −75 dB por bin  ·  proeminência mínima de 9 dB')) ||
       [...labels].join(' ').replace(/\s*·\s*|\s+/g,' ').includes(t('Picos ≥ −75 dB por bin  ·  proeminência mínima de 9 dB').replace(/\s*·\s*|\s+/g,' ')),
      time: labels.has('t = ' + held.frames.at(-1).t.toLocaleString(lang, {minimumFractionDigits:2, maximumFractionDigits:2, useGrouping:false}) + ' s'),
      menu: choices[7].getAttribute('aria-label') === name || choices[7].textContent === name,
      paused: state.antese === v && v.held === held && v.clock === initialTime && avsPlayer.visualPaused
     };
    }
   } finally { g.fillText = original; }
   return results;
  });
  for (const [language, fields] of Object.entries(checks)) {
   for (const [name, ok] of Object.entries(fields)) assert(ok, language + ' paused ' + name);
  }
  const beforeResume = await page.evaluate(() => {
   const v = state.antese;
   window.pausedAntese = { held: v.held, analysis: v.input.analysis, band: v.bandHz, clock: v.clock };
   return v.input.analysis.frames.at(-1).center;
  });
  await touch('info');
  await page.waitForFunction(() => !state.antese.info);
  await page.keyboard.press('KeyU');
  await page.waitForFunction(() => state.antese.info);
  await page.keyboard.press('KeyU');
  await page.waitForFunction(() => !state.antese.info);
  const next = await page.evaluate(() => state.antese.bandHz < 5000 ? 'BracketRight' : 'BracketLeft');
  await page.keyboard.press(next);
  await page.waitForFunction(() => state.antese.bandHz !== pausedAntese.band);
  await page.keyboard.press(next === 'BracketRight' ? 'BracketLeft' : 'BracketRight');
  await page.waitForFunction(() => state.antese.bandHz === pausedAntese.band);
  assert(await page.evaluate(center => {
   const v = state.antese;
   return avsPlayer.visualPaused && v.clock === pausedAntese.clock && v.held === pausedAntese.held &&
    v.input.analysis.frames.at(-1).center === center;
  }, beforeResume), 'paused keyboard and touch inspect the same frozen data without resuming');
  for (const model of [1, 2, 10, 7]) {
   await page.evaluate(i => document.querySelectorAll('#quick-model .variant-choice')[i].click(), model);
   await page.waitForFunction(i => state.antese.scene === i && state.antese.model === i, model);
   assert(await page.evaluate(center => {
    const v = state.antese;
    return avsPlayer.visualPaused && !v.turn && v.held === pausedAntese.held &&
     v.clock === pausedAntese.clock && v.input.analysis.frames.at(-1).center === center;
   }, beforeResume), 'the paused menu changed projection on the same sample');
  }
  const pausedTrackTime = await page.evaluate(() => avsPlayer.sequenceTrack.currentTime);
  async function assertPausedInspection() {
   assert(await page.evaluate(({ center, time }) => {
    const v = state.antese, track = avsPlayer.sequenceTrack;
    return avsPlayer.visualPaused && track.paused && track.currentTime === time &&
     v.clock === pausedAntese.clock && v.held === pausedAntese.held &&
     v.input.analysis === pausedAntese.analysis && v.input.analysis.frames.at(-1).center === center;
   }, { center: beforeResume, time: pausedTrackTime }), 'mouse and palette choices kept the audio and frozen analysis still');
  }
  await page.locator('#settings-toggle').click();
  const paletteSummary = page.locator('#quick-slots [data-quick=palette]');
  const paletteOptions = page.locator('#quick-editor');
  async function choosePalette(index, name) {
   await page.mouse.move(90, 70);
   await page.mouse.move(110, 85);
   await paletteSummary.click();
   await paletteOptions.getByRole('button', { name, exact: true }).click();
   await page.waitForFunction(i => a.presetParams.palette === i && state.antese.palette === i, index);
   assert.equal(new URL(page.url()).searchParams.get('antese-palette'), index ? String(index) : null);
   assert((await paletteSummary.innerText()).includes(name));
   await assertPausedInspection();
  }
  await choosePalette(1, 'Paper Day');
  await choosePalette(5, 'Legacy Software');

  async function inspectPausedRows({ action, field, readout, rows, first, preview, last }) {
   await page.waitForFunction(id => state.antese.actions.some(target => target.id === id), action);
   const point = row => page.evaluate(({ action, row, rows }) => {
    const target = state.antese.actions.find(item => item.id === action);
    const { width, height, canvas } = sketch;
    const unit = Math.min(width / 820, height / 900);
    const bounds = canvas.getBoundingClientRect();
    const x = bounds.left + (target.x + target.w / 2) * unit * bounds.width / width;
    const y = bounds.top + (target.y + target.h * (1 - (row + .5) / rows)) * unit * bounds.height / height;
    return { x, y, onCanvas: document.elementFromPoint(x, y) === canvas, outsideX: bounds.left + 2 };
   }, { action, row, rows });
   async function move(row) {
    const { x, y, onCanvas } = await point(row);
    assert(onCanvas, action + ' row ' + row + ' is accessible on the canvas while paused');
    await page.mouse.move(x, y);
    await page.waitForFunction(({ readout, row }) => state.antese.hover?.[readout] === row, { readout, row });
   }
   const value = () => page.evaluate(key => state.antese[key], field);
   const previous = await value();
   await move(preview);
   assert.equal(await value(), previous, action + ' hover leaves the selection alone');
   await move(first);
   const start = await point(first);
   await page.mouse.click(start.x, start.y);
   await page.waitForFunction(({ field, first }) => state.antese[field] === first, { field, first });
   await move(preview);
   assert.equal(await value(), first, action + ' hover previews a different row');
   const outside = await point(preview);
   await page.mouse.move(outside.outsideX, outside.y);
   await page.waitForFunction(() => !state.antese.hover);
   assert.equal(await value(), first, action + ' restores the pinned row when the pointer leaves');

   await move(preview);
   await page.mouse.down();
   await page.waitForFunction(id => state.antese.drag?.id === id, action);
   await move(last);
   await page.waitForFunction(({ field, last }) => state.antese[field] === last, { field, last });
   await page.mouse.up();
   await page.mouse.move(outside.outsideX, outside.y);
   await page.waitForFunction(() => !state.antese.drag && !state.antese.hover);
   assert.equal(await value(), last, action + ' keeps the dragged row pinned');
   await assertPausedInspection();
  }
  await choose(1);
  await inspectPausedRows({ action: 'level', field: 'readClass', readout: 'j', rows: 32, first: 8, preview: 17, last: 26 });
  await choose(13);
  await inspectPausedRows({ action: 'pitch', field: 'pitch', readout: 'pitch', rows: 12, first: 0, preview: 5, last: 11 });
  await choose(7);
  assert.equal(await page.evaluate(() => state.antese.palette), 5);
  assert.equal(new URL(page.url()).searchParams.get('antese-palette'), '5');
  const comic = page.locator('#control-studio [data-choice-key=comic]');
  async function toggleComic(enabled) {
   await page.locator('#settings-toggle').click();
   await page.locator('[data-tab=shader]').click();
   assert.equal(await comic.getAttribute('aria-pressed'), String(!enabled));
   await comic.click();
   await page.waitForFunction(on => a.presetParams.comic === Number(on) && state.antese.comic === on, enabled);
   assert.equal(await comic.getAttribute('aria-pressed'), String(enabled));
   await page.locator('#studio-basic').click();
   assert.equal(new URL(page.url()).searchParams.get('antese-comic'), enabled ? '1' : null);
   await assertPausedInspection();
  }
  await choosePalette(1, 'Paper Day');
  await toggleComic(true);
  await choose(13);
  assert.equal(await page.evaluate(() => state.antese.palette), 1);
  assert.equal(await page.evaluate(() => state.antese.comic), true);
  await choosePalette(5, 'Legacy Software');
  assert.equal(await page.evaluate(() => state.antese.comic), true);
  assert.equal(new URL(page.url()).searchParams.get('antese-comic'), '1');
  await toggleComic(false);
  await choose(7);
  await choosePalette(0, 'Ícaro + VFD');

  await page.evaluate(() => avsPlayer.toggle({ smooth: false }));
  await page.waitForFunction(center => state.antese.input.analysis.frames.at(-1)?.center > center, beforeResume);
  assert(await page.evaluate(() => {
   const v = state.antese;
   return v.held === pausedAntese.held && v.input.analysis === pausedAntese.analysis &&
    v.bandHz === pausedAntese.band && v.input.analysis.missing >= 7;
  }), 'resume keeps inspection and history and rejects windows across the break');
  await page.evaluate(() => { avsPlayer.sequenceTrack.currentTime = 5; });
  await page.waitForFunction(() => state.antese.input.analysis !== pausedAntese.analysis &&
   !state.antese.held && state.antese.input.analysis.frames.length > 5);
  await page.waitForFunction(() => state.antese.input.analysis.frames.length > 55);
  assert(await page.evaluate(() => state.antese.bandHz === pausedAntese.band), 'manual frequency survived a seek');
  assert.equal(await page.textContent('#error'), '');
  assert.deepEqual(errors, []);
  console.log('Antese browser: sixteen options, retained PCM history, controls, keyboard, touch, live folds, Rhythm and six languages on pause.');
 } catch (error) {
  const stageError = await page?.locator('#error').textContent({ timeout: 1000 }).catch(() => '');
  if (stageError) console.error(stageError);
  throw error;
 } finally {
  await browser.close();
 }
})().catch(error => { console.error(error); process.exitCode = 1; });
