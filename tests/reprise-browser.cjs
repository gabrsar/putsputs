// ./dev.sh && node tests/reprise-browser.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('../lab-src/node_modules/playwright');

const base = 'http://localhost:7777/';

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--mute-audio'] });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 }, locale: 'pt-BR', serviceWorkers: 'block', hasTouch: true,
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && response.url().includes('reprise')) errors.push(response.url());
    });
    await page.context().addCookies([{ name: 'putsputs-intro-v1', value: 'done', url: base }]);
    await page.addInitScript(() => {
      localStorage.setItem('putsputs-analytics', 'no');
      const graph = new WeakMap();
      const { connect, disconnect } = AudioNode.prototype;
      AudioNode.prototype.connect = function (target, ...ports) {
        const result = connect.call(this, target, ...ports);
        if (target instanceof AudioNode) {
          if (!graph.has(this)) graph.set(this, new Set());
          graph.get(this).add(target);
        }
        return result;
      };
      AudioNode.prototype.disconnect = function (...args) {
        const result = disconnect.apply(this, args);
        if (!args.length) graph.delete(this);
        else if (args[0] instanceof AudioNode) graph.get(this)?.delete(args[0]);
        return result;
      };
      window.repriseReachesOutput = start => {
        const seen = new Set();
        const pending = [start];
        while (pending.length) {
          const node = pending.pop();
          if (node instanceof AudioDestinationNode) return true;
          if (seen.has(node)) continue;
          seen.add(node);
          pending.push(...(graph.get(node) ?? []));
        }
        return false;
      };
      const createStreamSource = AudioContext.prototype.createMediaStreamSource;
      AudioContext.prototype.createMediaStreamSource = function (...args) {
        const source = createStreamSource.apply(this, args);
        window.repriseMicSource = source;
        return source;
      };
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        configurable: true,
        value: async () => {
          const audio = new AudioContext();
          const output = audio.createMediaStreamDestination();
          const tone = audio.createOscillator();
          const gain = audio.createGain();
          tone.frequency.value = 750;
          gain.gain.value = .2;
          tone.connect(gain).connect(output);
          tone.start();
          await audio.resume();
          window.repriseTone = gain.gain;
          return output.stream;
        },
      });
    });
    await page.goto(base + '?preset=reprise&track=pulso-v11', { waitUntil: 'domcontentloaded' });

    const waitAction = id => page.waitForFunction(key => state.reprise?.actions.some(action => action.id === key), id);
    async function point(id, xRatio = .5, yRatio = .5) {
      await waitAction(id);
      return page.evaluate(({ id, xRatio, yRatio }) => {
        const view = state.reprise;
        const action = view.actions.find(item => item.id === id);
        const rect = shaderHost.canvas.getBoundingClientRect();
        return [
          rect.left + (action.x + action.w * xRatio) * rect.width / view.width,
          rect.top + (action.y + action.h * yRatio) * rect.height / view.height,
        ];
      }, { id, xRatio, yRatio });
    }

    async function click(id, { touch = false } = {}) {
      const [x, y] = await point(id);
      if (touch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    }

    const waitPage = name => page.waitForFunction(value => state.reprise?.page === value, name);
    const waitChapter = index => page.waitForFunction(value => state.reprise?.page === 'anatomy' && state.reprise.doc?.subject?.scene === value, index);
    async function chapter(index, options) {
      await click('chapter' + index, options);
      await waitChapter(index);
      assert.equal(await page.evaluate(() => state.reprise.page), 'anatomy');
    }

    await page.waitForFunction(() => state.reprise?.profile?.complete && !visualTransition.active);
    const waitControls = mode => page.waitForFunction(mode =>
      state.reprise?.controls === mode && document.body.dataset.repriseControls === mode, mode);
    await waitControls('hidden');
    await page.mouse.move(1100, 520);
    for (const key of ['h','i','k','o']) await page.keyboard.press(key);
    assert.ok(await page.evaluate(() => {
      const pin = $('pin-ui').getBoundingClientRect(), eye = $('reprise-toggle').getBoundingClientRect();
      return $('source-panel').hidden && $('play-panel').hidden && document.querySelector('.preset-deck').inert &&
        Math.abs(pin.x + pin.width/2 - eye.x - eye.width/2) < 1 &&
        Math.abs(pin.y + pin.height/2 - eye.y - eye.height/2) < 1;
    }), 'only the eye at the pin position unlocks Reprise');
    assert.ok(await page.isHidden('#reprise-source') && await page.isHidden('#reprise-exit'));
    await page.keyboard.press('l');
    await page.waitForSelector('#library-dialog[open]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#library-dialog', { state: 'hidden' });
    assert.equal(await page.locator('#reprise-toggle').getAttribute('aria-expanded'), 'false');
    await page.click('#reprise-toggle');
    await waitControls('shown');
    await waitAction('chapter0');
    assert.ok(await page.evaluate(() => {
      const { doc, profile } = state.reprise;
      return state.reprise.page === 'intro' && profile.rate === 48000 && profile.rows.length > 3000 &&
        profile.end > 70 && doc.frame?.mix.spectral > 0;
    }), 'decoded PCM and the initial guided chapter are available');
    await page.waitForFunction(() => performance.now() - state.reprise.introStart > 12500, null, { timeout: 18000 });
    assert.ok(await page.evaluate(() => state.reprise.page === 'intro' &&
      !state.reprise.actions.some(o => ['auto','chapter2'].includes(o.id))), 'manual navigation stays on the introduction');

    assert.equal(await page.locator('#reprise-toggle').getAttribute('aria-expanded'), 'true');
    assert.ok(await page.locator('#full').isVisible(), 'menus stay visible while the chapter plays');
    const controlsY = await page.evaluate(() => state.reprise.actions.find(o => o.id === 'chapter0').y);
    await page.click('#reprise-toggle');
    await waitControls('hidden');
    await chapter(0);
    assert.ok(await page.evaluate(y => state.reprise.actions.find(o => o.id === 'chapter0').y < y && document.querySelector('.preset-deck').inert, controlsY));
    async function guideTerm(key, touch = false) {
      await page.waitForFunction(key => state.reprise.doc?.outgoing == null && state.reprise.guide.targets.some(o => o.key === key), key);
      const xy = await page.evaluate(key => {
        const v = state.reprise;
        // Header tabs can share a definition with the graph. Inspect the
        // reading below the tabs, away from the click's dismissal radius.
        const bottom = Math.max(...v.actions.filter(o => o.id.startsWith('chapter')).map(o => o.y+o.h));
        const item = v.guide.targets.find(o => o.key === key && o.y > bottom);
        if (!item) throw Error('Missing guide term ' + key);
        return [(item.x + item.w/2) * innerWidth / v.width, item.y * innerHeight / v.height];
      }, key);
      if (touch) await page.touchscreen.tap(...xy);
      else await page.mouse.move(...xy);
      await page.waitForFunction(key => {
        const { guide, width, height } = state.reprise, b = guide.box;
        return guide.key === key && b && b.x >= 0 && b.x+b.w <= width && b.y>=0 && b.y+b.h<=height;
      }, key);
    }
    await guideTerm('oitavas');
    await page.mouse.move(...await point('guide3'));
    await page.waitForFunction(() => state.reprise.hoverBand === 6 && shaderHost.canvas.style.cursor === 'pointer');
    await click('guide2');
    await page.waitForFunction(() => state.reprise?.band === 5);
    await click('axis1');
    await page.waitForFunction(() => state.reprise?.axis === 1 && state.reprise.axisMap.linear === 1);
    await guideTerm('três lás');
    await page.evaluate(() => avsPlayer.toggle());
    await page.waitForFunction(() => avsPlayer.visualPaused);
    await page.click('#reprise-toggle');
    await waitControls('shown');
    await page.keyboard.press('h');
    await waitControls('hidden');
    await page.evaluate(() => { window.scaleBefore = state.reprise.doc.frame; });
    await click('scaleExample');
    await page.waitForFunction(() => {
      const v = state.reprise;
      return v.axisMap.linear > 0 && v.axisMap.linear < 1 && v.caption?.key === 'scale0';
    });
    await page.waitForFunction(() => state.reprise.axisMap.octaves === 1);
    assert.ok(await page.evaluate(() => state.reprise.doc.frame === scaleBefore && state.reprise.band === 5),
      'changing axes preserves the selected region and paused PCM frame');
    await click('compareAxis');
    await page.waitForFunction(() => state.reprise.axisMap.linear > 0);
    await page.evaluate(() => avsPlayer.toggle());
    await page.waitForFunction(() => !avsPlayer.visualPaused);
    await click('axis2');
    await page.waitForFunction(() => state.reprise?.axis === 2 && state.reprise.band === 0);
    await page.waitForFunction(() => state.reprise.axisMap.octaves === 2.25);
    assert.ok(await page.evaluate(() => !state.reprise.actions.some(a => a.id === 'guide3')), 'out of range targets are hidden');
    await click('axis0');
    await page.waitForFunction(() => state.reprise.axisMap.octaves === 1);
    await click('guide3');
    await page.waitForFunction(() => state.reprise?.axis === 0 && state.reprise.band === 6);
    await click('floor1');
    await page.waitForFunction(() => state.reprise?.floor === 48);
    await click('floor0');
    await page.waitForFunction(() => state.reprise?.floor === 78);
    await chapter(1);
    await guideTerm('graves');
    assert.ok(await page.evaluate(()=>Math.abs(state.reprise.doc.frame.shares.reduce((a,b)=>a+b,0)-1)<1e-6));
    await chapter(4);
    await page.mouse.move(3, 3);
    await page.mouse.move(...await point('chapter4'));
    await page.waitForFunction(()=>state.reprise.guide.box?.key==='bpm');
    await page.mouse.move(3, 3);
    await page.waitForFunction(()=>!state.reprise.guide.box);
    await guideTerm('bpm');
    assert.ok(await page.evaluate(() => Array.isArray(state.reprise.doc.frame.attacks)), 'BPM chapter is using the PCM attack timeline');
    await chapter(3);
    const waitMonitor = mode => page.waitForFunction(m => state.reprise.insert?.rack.monitorMode === m, mode);
    if (!await page.evaluate(() => avsPlayer.canAudition)) await click('listenStereo');
    await page.waitForFunction(() => avsPlayer.canAudition && state.reprise.doc?.scene === 3);
    await guideTerm('fft');
    for (const [i, mode] of ['left', 'side', 'right'].entries()) {
      await page.mouse.move(...await point('lane0' + i));
      await waitMonitor(mode);
      await page.mouse.move(...await point('lane1' + i));
      await waitMonitor(mode);
    }
    await page.mouse.move(...await point('lane13'));
    await waitMonitor('mono');
    assert.ok(await page.evaluate(() => {
      const v = state.reprise;
      return v.spatial.length === 4 * RepriseProfile.B && v.spatial.subarray(3 * RepriseProfile.B).some(n => n > 0);
    }), 'the sum lane has its own measured signal');
    await page.mouse.move(1, 1);
    await waitMonitor(null);
    await click('listenMono');
    await waitMonitor('mono');
    await guideTerm('diferença');
    await page.mouse.move(...await point('lane01'));
    await waitMonitor('side');
    await page.mouse.move(1, 1);
    await waitMonitor('mono');
    await click('explain');
    await waitMonitor(null);
    await page.waitForFunction(() => {
      const view = state.reprise;
      return view.page === 'stats' && view.caption?.key === 'stat11' && view.trace?.points.length > 10;
    });
    await chapter(3);

    await page.evaluate(() => avsPlayer.toggle());
    await page.waitForFunction(() => avsPlayer.visualPaused);
    const pauseTime = await page.evaluate(() => avsPlayer.playbackTime);
    await click('info');
    await waitPage('info');
    await waitAction('qualityDetail');
    await guideTerm('khz');
    await click('qualityDetail');
    await waitAction('rate1');
    await page.keyboard.press('Escape');
    await waitAction('qualityDetail');
    await page.keyboard.press('Escape');
    await waitPage('anatomy');
    assert.ok(Math.abs(await page.evaluate(() => avsPlayer.playbackTime) - pauseTime) < .15, 'changing panels preserves the paused transport');
    await click('intro');
    await waitPage('intro');
    await page.evaluate(() => { avsPlayer.sequenceTrack.currentTime = 19.2; });
    await page.waitForFunction(() => {
      const { doc, profile } = state.reprise;
      const row = doc.frame?.rows.at(-1);
      const delay = RepriseProfile.observedTime(profile, 19.2) - row?.end;
      return avsPlayer.visualPaused && row?.wave.length === 128 && delay >= 0 && delay < RepriseProfile.H/profile.rate;
    });
    await page.evaluate(t => { avsPlayer.sequenceTrack.currentTime = t; }, pauseTime);
    await page.waitForFunction(t => Math.abs(state.reprise.doc.frame.end - t) < .1, pauseTime);
    await page.evaluate(() => avsPlayer.toggle());
    await page.waitForFunction(time => !avsPlayer.visualPaused && avsPlayer.playbackTime > time + .1, pauseTime);

    await click('stats');
    await waitPage('stats');
    for (const index of [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 4]) {
      await click('stat' + index);
      await page.waitForFunction(i => {
        const view = state.reprise;
        return view.reveal?.index === i && view.caption?.key === 'stat' + i &&
          view.caption.lines.length === 2 && view.caption.lines.every(Boolean);
      }, index);
    }
    await page.waitForFunction(() => {
      const view = state.reprise;
      return view.stat === 4 && view.summary?.rolloff85 > 32 && view.summary.rolloff85 <= 16384 &&
        Math.abs(view.summary.seconds - view.profile.duration) < .01;
    });
    await page.evaluate(() => { avsPlayer.sequenceTrack.currentTime = 35; });
    await click('window30');
    await page.waitForFunction(() => {
      const seconds = state.reprise.doc.measurement?.seconds;
      return seconds > 29.97 && seconds <= 30;
    });
    await click('window5');
    await page.waitForFunction(() => {
      const seconds = state.reprise.doc.measurement?.seconds;
      return seconds > 4.94 && seconds <= 5;
    });
    assert.deepEqual(await page.evaluate(() => state.reprise.actions.map(o=>o.id)
      .filter(id => id.startsWith('window') || id === 'resetStats')), ['window5','window30','windowTotal']);
    await click('windowTotal');
    await page.waitForFunction(() => {
      const v = state.reprise;
      return v.windowMode === 'total' && v.doc.measurement?.seconds > 34;
    });
    await page.evaluate(() => avsPlayer.toggle());
    await page.waitForFunction(() => avsPlayer.visualPaused);
    const pausedAt = await page.evaluate(() => avsPlayer.playbackTime);
    await click('window30');
    await page.waitForFunction(() => state.reprise.doc.measurement?.seconds > 29.97);
    assert.ok(await page.evaluate(t => avsPlayer.visualPaused && Math.abs(avsPlayer.playbackTime-t) < .15 && state.reprise.stat===4,
      pausedAt), 'changing the window preserves playback position and selected statistic');
    await page.evaluate(() => avsPlayer.toggle());
    await page.waitForFunction(() => !avsPlayer.visualPaused);
    await click('studio');
    await waitPage('studio');
    const [eqX, eqStartY] = await point('eq5', .5, .5);
    const [, eqEndY] = await point('eq5', .5, .2);
    const roomPoint = await point('room2');
    await page.mouse.move(eqX, eqStartY);
    await page.mouse.down();
    await page.mouse.move(eqX, eqEndY, { steps: 8 });
    await page.waitForFunction(() => state.reprise?.fx.eq[5] >= 6);
    const eqGain = await page.evaluate(() => state.reprise.fx.eq[5]);
    await page.mouse.up();
    await page.mouse.click(...roomPoint);
    await page.waitForFunction(() => state.reprise?.insert?.rack.settings.room === 2);
    assert.equal(await page.evaluate(() => state.reprise.fx.eq[5]), eqGain, 'a quick room tap after EQ release does not reapply the drag');
    assert.ok(await page.evaluate(() => state.reprise.insert.rack.settings.trimDb < -5));
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(gain => state.reprise?.fx.eq[5] === gain - 1, eqGain);
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(gain => state.reprise?.fx.eq[5] === gain, eqGain);
    await click('room3');
    await page.waitForFunction(() => state.reprise?.insert?.rack.settings.room === 3);
    await click('bypass');
    await page.waitForFunction(gain => {
      const settings = state.reprise?.insert?.rack.settings;
      return settings?.bypass && !settings.active && settings.room === 3 && settings.eq[5] === gain;
    }, eqGain);
    await click('bypass');
    await page.waitForFunction(() => state.reprise?.insert?.rack.settings.active);
    await click('reset');
    await page.waitForFunction(() => {
      const settings = state.reprise?.insert?.rack.settings;
      return settings && !settings.active && !settings.bypass && settings.room === 0 &&
        settings.pitch == null && settings.eq.every(gain => gain === 0);
    });
    await click('room2');
    await page.waitForFunction(() => state.reprise?.insert?.rack.settings.active);
    await chapter(0);

    await page.mouse.move(20, 20);
    await page.click('#reprise-toggle');
    await waitControls('shown');
    await page.click('#full');
    await page.waitForSelector('#fullscreen-track-picker');
    await page.keyboard.press('h');
    await waitControls('hidden');
    await chapter(4);
    await page.click('#reprise-toggle');
    await waitControls('shown');
    await page.click('#full');
    await page.waitForSelector('#fullscreen-track-picker', { state: 'hidden' });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => state.reprise?.width < 500);
    await page.tap('#reprise-toggle');
    await waitControls('hidden');
    await chapter(0, { touch: true });
    await click('help', { touch: true });
    await page.waitForFunction(() => state.reprise.help);
    await guideTerm('voz', true);
    assert.equal(await page.evaluate(() => state.reprise.band), null, 'touch guide does not activate a control');
    await click('help', { touch: true });
    await chapter(3, { touch: true });
    await click('speakerLeft', { touch: true });
    await waitMonitor('left');
    await click('speakerRight', { touch: true });
    await waitMonitor('right');
    await click('speakerRight', { touch: true });
    await waitMonitor(null);
    await chapter(1, { touch: true });
    await click('speaker0', { touch: true });
    await waitMonitor('bass');
    await click('speaker2', { touch: true });
    await waitMonitor('treble');
    await click('speaker2', { touch: true });
    await waitMonitor(null);
    await chapter(3, { touch: true });
    await click('lane13', { touch: true });
    await waitMonitor('mono');
    await click('lane11', { touch: true });
    await waitMonitor('side');
    await click('listenStereo', { touch: true });
    await waitMonitor(null);
    assert.equal(await page.evaluate(() => state.reprise.insert.rack.settings.room), 2);
    await chapter(0, { touch: true });
    await click('guide0', { touch: true });
    await page.waitForFunction(() => state.reprise?.band === 3);
    await click('stats', { touch: true });
    await waitPage('stats');
    await click('stat3', { touch: true });
    await page.waitForFunction(() => state.reprise?.stat === 3);
    await click('window5', { touch: true });
    await page.waitForFunction(() => state.reprise.windowMode === '5');
    await click('measures1', { touch: true });
    await click('stat5', { touch: true });
    await page.waitForFunction(()=>state.reprise.envelopes?.energy);
    await click('measures2', { touch: true });
    await waitAction('stat11');
    await click('windowTotal', { touch: true });
    await page.waitForFunction(() => state.reprise.windowMode === 'total');
    await click('info', { touch: true });
    await click('qualityDetail', { touch: true });
    await waitAction('rate1');
    assert.ok(await page.evaluate(() => {
      const {format, profile} = state.reprise;
      return format.rate === 44100 && format.bits === 24 && format.channels === 2 &&
        profile.rate === 48000 && format.frames / format.rate > 76;
    }), 'the native FLAC header and the analysis clock are distinct');
    await click('rate1', { touch: true });
    await page.waitForFunction(() => state.reprise?.insert?.rack.settings.rate === 24000);
    await click('bits2', { touch: true });
    await page.waitForFunction(() => state.reprise?.insert?.rack.settings.bits === 8);
    await click('bypass', { touch: true });
    await page.waitForFunction(() => !state.reprise?.insert?.rack.settings.active);
    await click('bypass', { touch: true });
    await page.waitForFunction(() => state.reprise?.insert?.rack.settings.active);
    await click('reset', { touch: true });
    await page.waitForFunction(() => {
      const settings = state.reprise?.insert?.rack.settings;
      return settings && !settings.rate && !settings.bits && !settings.active;
    });
    await click('rate2', { touch: true });
    await page.waitForFunction(() => state.reprise?.insert?.rack.settings.rate === 8000);
    await chapter(0, { touch: true });
    await page.evaluate(() => { window.previousRepriseInsert = state.reprise.insert; });
    await page.setInputFiles('#upload', path.resolve(__dirname, '../assets/audio/neon-128.wav'));
    await page.waitForFunction(() => state.reprise?.url?.startsWith('blob:') && state.reprise.profile?.complete);
    assert.ok(await page.evaluate(() => {
      return previousRepriseInsert && !previousRepriseInsert.connected &&
        !repriseReachesOutput(previousRepriseInsert.rack.output) && !state.reprise.insert &&
        state.reprise.profile.duration > 1 && state.reprise.profile.rows.some(row => row.power > 1e-6);
    }), 'replacing the track closes the previous insert and loads actual file PCM');
    await click('studio', { touch: true });
    await waitPage('studio');
    await click('room2', { touch: true });
    await page.waitForFunction(() => state.reprise?.insert?.rack.settings.active);

    await page.evaluate(() => {
      window.previousRepriseInsert = state.reprise.insert;
      return capture('mic');
    });
    await page.waitForFunction(() => state.reprise?.profile?.origin === 'live' && state.reprise.profile.end > .45);
    await waitPage('studio');
    assert.ok(await page.evaluate(() => {
      const view = state.reprise;
      return !avsPlayer.canAudition && !view.insert && !previousRepriseInsert.connected &&
        !view.actions.some(action => action.id.startsWith('eq') || action.id.startsWith('room')) &&
        repriseMicSource && !repriseReachesOutput(repriseMicSource);
    }), 'mic PCM reaches analysis without exposing studio controls or reaching the audio destination');
    const hz = await page.evaluate(() => RepriseProfile.describe(state.reprise.profile.rows.at(-1)).centroid);
    assert.ok(Math.abs(hz - 750) < 3, '750 Hz simulated microphone tone');
    await page.evaluate(() => { repriseTone.value = 0; });
    await page.waitForFunction(() => state.reprise.profile.rows.at(-1).power < 1e-10);
    await chapter(0, { touch: true });
    await page.waitForFunction(() => state.reprise?.doc?.frame?.quiet, null, { timeout: 10000 });
    await click('stats', { touch: true });
    await waitAction('window5');
    await click('window5',{touch:true});
    await page.waitForFunction(() => state.reprise.doc.measurement?.quiet && state.reprise.doc.measurement.seconds>.1);
    await waitAction('windowTotal');

    await page.evaluate(() => { window.previousReprise = state.reprise; });
    await page.selectOption('#preset', 'file:presets/fft-playground.js', { force: true });
    await page.waitForFunction(() => !previousReprise.worker && !previousReprise.unsubscribe &&
      !previousReprise.profile && !previousReprise.insert && !visualTransition.active);
    await page.selectOption('#preset', 'file:presets/reprise.js', { force: true });
    await page.waitForFunction(() => state.reprise?.profile?.end > .25);
    assert.equal(await page.locator('#error').textContent(), '');
    await page.tap('#reprise-toggle');
    await waitControls('shown');
    await page.tap('#reprise-exit');
    await page.waitForFunction(() => !document.body.dataset.repriseControls && !visualTransition.active);
    assert.ok(await page.locator('#reprise-tools').isHidden());
    assert.ok(await page.evaluate(() => !document.querySelector('.preset-deck').inert));
    assert.deepEqual(errors, []);
    console.log('Reprise browser checks passed for the guide, BPM, sample rate, bit depth, catalog, studio, transport, touch, fullscreen, file PCM, mic and cleanup.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
