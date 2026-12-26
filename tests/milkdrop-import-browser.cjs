// Run with ./dev.sh active. Chrome starts with an empty temporary profile.
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { chromium } = require('../lab-src/node_modules/playwright');

const url = 'http://localhost:7777/';
const initialUrl = url + '?preset=fft-playground';
const title = 'PP Browser';
const amber = title + ' Âmbar';
const plume = title + ' Pluma';
const blue = title + ' Azul';
const invalid = title + ' Inválido.milk';

// Original fixture with just enough settings to exercise conversion and animation.
function preset(name, green, extension = '.milk') {
  return [name + extension, `[preset00]
fRating=3.0
fDecay=0.96
nWaveMode=0
wave_r=1.0
wave_g=${green}
wave_b=0.2
per_frame_1=zoom=1.005+0.01*sin(time);
per_frame_2=wave_x=0.5+0.15*cos(time);
`];
}

const amberFile = preset(amber, 0.4);
const plumeFile = preset(plume, 0.6, '.MILK');
const blueFile = preset(blue, 0.9);

async function dropPresets(page, target, files) {
  const previousStatus = await page.textContent('#milkdrop-status');
  const accepted = await page.locator(target).evaluate((element, files) => {
    const dataTransfer = new DataTransfer();
    for (const [name, contents] of files) dataTransfer.items.add(new File([contents], name));
    return ['dragenter', 'dragover', 'drop'].map(type =>
      !element.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer })));
  }, files);
  assert.ok(accepted[1] && accepted[2], `Dragover and drop on ${target} must prevent default file handling`);
  await page.waitForFunction(previous => {
    const status = document.querySelector('#milkdrop-status');
    return !status.hidden && status.textContent !== previous && !document.querySelector('#milkdrop-import').disabled;
  }, previousStatus);
  return page.textContent('#milkdrop-status');
}

const openLibrary = async page => {
  await page.locator('#library-toggle').click();
  await page.locator('#library-dialog[open]').waitFor();
};

const importedCards = page => page.locator('#preset-cards article[data-preset^="local:"]');

async function checkCollection(page, category, names) {
  await page.locator('#preset-category').selectOption(category);
  await page.locator('#preset-search').fill(title);
  const labels = await importedCards(page).locator('.preset-card-name').allTextContents();
  assert.deepEqual(labels.sort(), [...names].sort(), `Imported presets in ${category}`);
}

function presetCard(page, name) {
  const caption = page.locator('.preset-card-name').getByText(name, { exact: true });
  return importedCards(page).filter({ has: caption });
}

async function checkRendering(page, id) {
  await page.waitForFunction(id => displayedPreset === id && state.milkdrop?.ready, id);
  const frame = await page.evaluate(() => state.milkdrop.visualizer.renderer.frameNum);
  await page.waitForFunction(frame => state.milkdrop?.visualizer.renderer.frameNum > frame, frame);
  assert.equal(await page.inputValue('#preset'), id);
  assert.equal(await page.textContent('#error'), '');
}

async function playPreset(page, name) {
  const card = presetCard(page, name);
  const id = await card.getAttribute('data-preset');
  await card.locator('.preview-pick').click();
  await checkRendering(page, id);
  return id;
}

(async () => {
  const profile = await mkdtemp(join(tmpdir(), 'putsputs-milkdrop-'));
  let chrome;
  const errors = [];
  async function launch(startUrl) {
    chrome = await chromium.launchPersistentContext(profile, {
      channel: 'chrome', headless: true, locale: 'pt-BR', serviceWorkers: 'block',
      reducedMotion: 'reduce', viewport: { width: 1000, height: 640 },
      args: ['--disable-background-networking', '--mute-audio', '--disable-audio-output', '--autoplay-policy=no-user-gesture-required']
    });
    await chrome.route('**/*', route => route.request().url().startsWith(url) ? route.continue() : route.abort());
    await chrome.addCookies([{ name: 'putsputs-intro-v1', value: 'done', url }]);
    await chrome.addInitScript(() => localStorage.setItem('putsputs-analytics', 'no'));
    const page = chrome.pages()[0] || await chrome.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(startUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.localPresets && typeof drawCode === 'function' && displayedPreset);
    return page;
  }

  try {
    let page = await launch(initialUrl);
    const firstStatus = await dropPresets(page, '#stage', [amberFile, [invalid, 'bad file'], plumeFile]);
    assert.ok(firstStatus.includes(invalid), 'The status identifies the invalid file');
    assert.match(firstStatus, /salv[^·]*\b2\b/i, 'The status reports two saved presets');
    await page.locator('#library-dialog[open]').waitFor();
    await checkCollection(page, 'milkdrop', [amber, plume]);
    await checkCollection(page, 'local', [amber, plume]);
    await page.locator('#preset-search').fill('ambar');
    assert.deepEqual(await importedCards(page).locator('.preset-card-name').allTextContents(), [amber]);
    const amberId = await playPreset(page, amber);

    await page.setInputFiles('#upload', join(__dirname, '../assets/audio/brown-noise.mp3'));
    await page.waitForFunction(() => avsPlayer.isPlaying && media.currentTime > 0);
    const before = await page.evaluate(() => {
      window.testMediaInterruptions = [];
      for (const type of ['pause', 'seeking', 'emptied', 'loadstart']) {
        media.addEventListener(type, event => window.testMediaInterruptions.push(event.type));
      }
      return { src: media.currentSrc, time: media.currentTime };
    });
    await openLibrary(page);
    const secondStatus = await dropPresets(page, '#library-dialog', [amberFile, blueFile]);
    assert.match(secondStatus, /salv[^·]*\b1\b/i, 'The status reports one save');
    assert.match(secondStatus, /já na biblioteca[^·]*\b1\b/i, 'The status reports one existing preset');
    const duplicateStatus = await dropPresets(page, '#library-dialog', [amberFile]);
    assert.match(duplicateStatus, /já na biblioteca[^·]*\b1\b/i, 'A drop with only an existing preset reports the duplicate');
    await checkCollection(page, 'local', [amber, plume, blue]);
    await checkCollection(page, 'milkdrop', [amber, plume, blue]);
    assert.equal(await page.inputValue('#preset'), amberId, 'Importing preserves the selected local preset');
    await page.waitForFunction(time => avsPlayer.isPlaying && media.currentTime > time, before.time);
    assert.deepEqual(await page.evaluate(() => ({
      src: media.currentSrc, interruptions: window.testMediaInterruptions, visual: displayedPreset
    })), { src: before.src, interruptions: [], visual: amberId });
    const plumeId = await playPreset(page, plume);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.localPresets && typeof drawCode === 'function' && displayedPreset);
    await openLibrary(page);
    await checkCollection(page, 'local', [amber, plume, blue]);
    await chrome.close();

    page = await launch(url);
    await openLibrary(page);
    await checkCollection(page, 'milkdrop', [amber, plume, blue]);
    await checkCollection(page, 'local', [amber, plume, blue]);
    assert.equal(await page.evaluate(() => presetLibrary.mode), 'zen');
    const beforeWarning = await page.inputValue('#preset');
    const savedPlume = presetCard(page, plume);
    assert.equal(await savedPlume.getAttribute('data-preset'), plumeId);
    const pick = savedPlume.locator('.preview-pick');
    await pick.click();
    const warning = page.locator('#mode-warning');
    await warning.waitFor();
    await warning.locator('button[value="cancel"]').click();
    await warning.waitFor({ state: 'hidden' });
    assert.equal(await page.inputValue('#preset'), beforeWarning);
    assert.equal(await page.evaluate(() => presetLibrary.mode), 'zen');
    await pick.click();
    await warning.locator('#mode-accept').click();
    await checkRendering(page, plumeId);
    assert.equal(await page.evaluate(() => presetLibrary.mode), 'all');

    // Simulate a storage failure on the next import only, then retry.
    await openLibrary(page);
    await page.locator('#preset-search').fill('Pluma');
    const revised = preset(plume, 0.15);
    const originalRecords = await page.evaluate(() => {
      const key = 'avs-local-presets-v1';
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name !== key) return write.call(this, name, value);
        Storage.prototype.setItem = write;
        throw new DOMException('Simulated quota', 'QuotaExceededError');
      };
      return localStorage.getItem(key);
    });
    const storageError = await dropPresets(page, '#library-dialog', [revised]);
    assert.match(storageError, /sem espaço/i);
    assert.equal(await page.inputValue('#preset-search'), 'Pluma');
    assert.equal(await page.evaluate(() => localStorage.getItem('avs-local-presets-v1')), originalRecords);
    assert.equal(await page.evaluate(() => localPresets.count()), 3);
    await dropPresets(page, '#library-dialog', [revised, revised]);
    await checkCollection(page, 'local', [amber, plume, plume + ' (2)', blue]);
    assert.equal(await page.inputValue('#preset'), plumeId);

    await page.goto(url + '?intro=1', {waitUntil: 'domcontentloaded'});
    await page.locator('#intro-start').waitFor();
    await dropPresets(page, '#intro-start', [amberFile]);
    await page.locator('#library-close').waitFor();
    assert.equal(await page.evaluate(() => PutsOnboarding.active), false);
    await checkCollection(page, 'local', [amber, plume, plume + ' (2)', blue]);
    assert.deepEqual(errors, []);
    console.log('OK: .milk drops, invalid file, deduplication, search, uninterrupted audio, rendering, Chrome restart, Zen confirmation and storage recovery');
  } finally {
    try { await chrome?.close(); }
    finally { await rm(profile, { recursive: true, force: true }); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
