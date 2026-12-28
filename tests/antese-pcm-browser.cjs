const assert = require('node:assert/strict');
const { chromium } = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/';

function fixture(rate, right = 0, channels = 2) {
  const frames = rate * 8;
  // Float WAV gives opposite channels bit-identical magnitudes. Decoding
  // signed 16-bit WAV can use different positive and negative full scales.
  const stride = channels * (right ? 4 : 2);
  const data = Buffer.alloc(44 + frames * stride);
  data.write('RIFF');
  data.writeUInt32LE(data.length - 8, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(right ? 3 : 1, 20);
  data.writeUInt16LE(channels, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * stride, 28);
  data.writeUInt16LE(stride, 32);
  data.writeUInt16LE(stride / channels * 8, 34);
  data.write('data', 36);
  data.writeUInt32LE(frames * stride, 40);
  for (let frame = 0; frame < frames; frame++) {
    const sample = Math.round(6553 * Math.sin(frame * 2 * Math.PI * 750 / rate));
    if (right) {
      data.writeFloatLE(sample / 32768, 44 + stride * frame);
      data.writeFloatLE(right * sample / 32768, 48 + stride * frame);
    } else data.writeInt16LE(sample, 44 + stride * frame);
  }
  return { name: 'antese-stereo.wav', mimeType: 'audio/wav', buffer: data };
}

async function subscribe(page) {
  await page.evaluate(() => {
    window.pcmPackets = [];
    window.unsubscribePCMTest = AntesePCM.subscribe(chunk => {
      const { samples, left, right, ...metadata } = chunk;
      const peak = data => data?.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
      pcmPackets.push({ ...metadata, size: samples.length, peak: peak(samples), leftPeak: peak(left), rightPeak: peak(right) });
    });
  });
}

async function currentPacket(page, previousSource = null) {
  const result = await page.waitForFunction(last => {
    const packet = pcmPackets.at(-1);
    return packet?.source !== last && packet?.peak > .02 && packet;
  }, previousSource);
  return result.jsonValue();
}

async function checkGap(page, source) {
  await page.evaluate(() => {
    const until = performance.now() + 460;
    while (performance.now() < until) {}
  });
  await page.waitForFunction(source => pcmPackets.some((packet, index, packets) => index > 0 &&
    packet.source === source && packets[index - 1].source === source &&
    packet.start > packets[index - 1].start + packets[index - 1].size), source);
}

async function check(browser, sampleRate) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await context.addCookies([{ name: 'putsputs-intro-v1', value: 'done', url }]);
    await context.addInitScript(rate => {
      const NativeAudioContext = AudioContext;
      window.AudioContext = class extends NativeAudioContext {
        constructor(options) { super({ ...options, sampleRate: rate }); }
      };
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        configurable: true,
        value: async () => {
          const ctx = new AudioContext();
          const oscillator = ctx.createOscillator();
          const gain = ctx.createGain();
          const destination = ctx.createMediaStreamDestination();
          oscillator.frequency.value = 750;
          gain.gain.value = .2;
          const splitTone = ctx.createChannelMerger(2);
          oscillator.connect(gain).connect(splitTone, 0, 0);
          splitTone.connect(destination);
          oscillator.start();
          await ctx.resume();
          window.testMicGain = gain.gain;
          return destination.stream;
        }
      });
    }, sampleRate);
    const page = await context.newPage();
    const worklets = [];
    context.on('request', req => { if (req.url().includes('antese-pcm-worklet.js')) worklets.push(req.url()); });
    await page.goto(url + '?preset=fft-playground');
    await page.setInputFiles('#upload', fixture(sampleRate));
    await page.waitForFunction(() => mode === 'live' && !media.paused);
    assert.equal(worklets.length, 0);
    await subscribe(page);
    const first = await currentPacket(page);
    assert.equal(first.sampleRate, sampleRate);
    assert.equal(first.size, 1024);
    assert.ok(Math.abs(first.leftPeak - .2) < .001 && first.rightPeak === 0);
    assert.ok(Math.abs(first.peak - .1) < .001, 'stereo speaker downmix halves the single channel');

    await page.evaluate(() => {
      $('gain').value = '0';
      $('music-volume').value = '0';
      $('music-volume').dispatchEvent(new Event('input'));
    });
    await page.waitForFunction(start => pcmPackets.at(-1)?.start > start, first.start + 4096);
    assert.ok(Math.abs(await page.evaluate(() => pcmPackets.at(-1).peak) - .1) < .001);
    assert.ok(await page.evaluate(() => pcmPackets.every((packet, index, packets) => index === 0 ||
      packet.start === packets[index - 1].start + packets[index - 1].size)));

    await page.evaluate(() => avsPlayer.toggle());
    await page.waitForFunction(() => AntesePCM.status.state === 'paused');
    const pausedCount = await page.evaluate(() => pcmPackets.length);
    await page.waitForTimeout(140);
    assert.equal(await page.evaluate(() => pcmPackets.length), pausedCount);
    await page.evaluate(() => avsPlayer.toggle());
    const resumed = await currentPacket(page, first.source);
    assert.equal(resumed.resumeOf, first.source);
    await page.evaluate(() => { media.currentTime = 4; });
    const afterSeek = await currentPacket(page, resumed.source);
    assert.equal(afterSeek.resumeOf, undefined);
    assert.notEqual(afterSeek.source, first.source);
    await checkGap(page, afterSeek.source);

    await page.setInputFiles('#upload', fixture(sampleRate, 1));
    const inPhase = await currentPacket(page, afterSeek.source);
    assert.ok(Math.abs(inPhase.peak - .2) < .001, 'equal channels preserve their peak');
    await page.setInputFiles('#upload', fixture(sampleRate, -1));
    await page.waitForFunction(source => pcmPackets.at(-1)?.source !== source &&
      pcmPackets.at(-1)?.start > 4096, inPhase.source);
    const cancelled = await page.evaluate(() => pcmPackets.at(-1));
    assert.equal(cancelled.peak, 0, 'opposite channels cancel before FFT');
    assert.ok(Math.abs(cancelled.leftPeak - .2) < .001 && cancelled.rightPeak === cancelled.leftPeak);
    await page.setInputFiles('#upload', fixture(sampleRate, 0, 1));
    const mono = await currentPacket(page, cancelled.source);
    assert.ok(Math.abs(mono.peak - .2) < .001);
    assert.equal(mono.leftPeak, undefined);
    assert.equal(mono.rightPeak, undefined);

    await page.evaluate(() => capture('mic'));
    const mic = await currentPacket(page, mono.source);
    assert.ok(Math.abs(mic.peak - .1) < .002);
    await page.evaluate(() => { testMicGain.value = 0; });
    await page.waitForFunction(source => pcmPackets.at(-1)?.source === source && pcmPackets.at(-1)?.peak === 0, mic.source);
    assert.equal(await page.evaluate(() => AntesePCM.status.state), 'live');

    const popup = page.waitForEvent('popup');
    await page.evaluate(() => remoteAudio.open());
    const host = await popup;
    await host.waitForURL(url + 'capture.html');
    await host.click('#pick-mic');
    await page.waitForFunction(() => mode === 'remote');
    const remote = await currentPacket(page, mic.source);
    assert.equal(remote.sampleRate, sampleRate);
    assert.ok(Math.abs(remote.leftPeak - .2) < .002 && remote.rightPeak === 0);
    assert.ok(Math.abs(remote.peak - .1) < .002);
    const idle = await context.newPage();
    await idle.goto(url + 'capture.html');
    await page.waitForFunction(t => pcmPackets.at(-1)?.start > t, remote.start + 8192);
    assert.equal(await page.evaluate(() => pcmPackets.at(-1).source), remote.source);
    await idle.close();
    await checkGap(page, remote.source);
    await host.evaluate(() => context.suspend());
    await page.waitForFunction(() => AntesePCM.status.state === 'paused');
    await host.evaluate(() => context.resume());
    await currentPacket(page, remote.source);
    await page.evaluate(() => unsubscribePCMTest());
    await host.waitForFunction(() => pcmClients.size === 0);
    assert.equal(await page.evaluate(() => mode === 'remote' && remoteAudio.connected), true);
    await host.close();
    console.log(`Antese PCM ${sampleRate} Hz passed local file, mic, and auxiliary capture`);
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: [
    '--mute-audio', '--disable-audio-output', '--autoplay-policy=no-user-gesture-required'
  ] });
  try {
    for (const rate of [44100, 48000]) await check(browser, rate);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
