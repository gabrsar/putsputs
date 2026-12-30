const assert = require('node:assert/strict');
const { chromium } = require('../lab-src/node_modules/playwright');

const app = 'http://localhost:7777/';
const video = 'https://www.youtube.com/watch?v=PkPSDOjhxwM';

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-gpu'] });
  try {
    const context = await browser.newContext({ locale: 'pt-BR', viewport: { width: 1280, height: 800 } });
    await context.addCookies([{ url: app, name: 'putsputs-intro-v1', value: 'done' }]);
    await context.addInitScript(() => localStorage.setItem('putsputs-analytics', 'no'));
    await context.route(video, route => route.fulfill({ body: 'VFD Displays' }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(12000);

    const trigger = page.locator('#visual-credit');
    const dialog = page.locator('#visual-credit-dialog');
    const vfdCredit = dialog.locator('#visual-credit-vfd');
    const videoLink = vfdCredit.locator('a');
    const aboutVideo = page.locator('[data-about-panel="credits"] a[href="' + video + '"]');

    async function assertVideoLink(link, label) {
      await link.waitFor({ state: 'visible' });
      assert.equal(await link.textContent(), label);
      assert.equal(await link.getAttribute('href'), video);
      assert.equal(await link.getAttribute('target'), '_blank');
      assert.deepEqual((await link.getAttribute('rel')).split(' ').sort(), ['noopener', 'noreferrer']);
    }

    async function loadPreset(path) {
      await page.evaluate(path => new Promise((resolve, reject) => {
        const value = 'file:presets/' + path + '.js';
        const timeout = setTimeout(() => {
          document.removeEventListener('avs-preset-loaded', loaded);
          reject(new Error('Preset did not load: ' + path));
        }, 10000);
        function loaded(event) {
          if (event.detail.value !== value) return;
          clearTimeout(timeout);
          document.removeEventListener('avs-preset-loaded', loaded);
          resolve();
        }
        document.addEventListener('avs-preset-loaded', loaded);
        window.presetLibrary.load(value, { randomizeLook: false });
      }), path);
    }

    await page.goto(app + '?preset=vfd&vfd-model=trilogy&vfd-camera=rithym');
    await trigger.waitFor({ state: 'visible' });
    assert.match(await page.textContent('#preset-description'), /^33 mostradores fluorescentes e a placa Fenolite com duas barras de 12 LEDs/);
    await trigger.press('Enter');
    assert.equal(await dialog.getByRole('heading').textContent(), 'VFD · PutsPuts');
    assert.match(await vfdCredit.innerText(), /Gabriel Saraiva.*Posy/);
    assert.deepEqual(await dialog.getByRole('link').allTextContents(), ['VFD Displays, de Posy']);
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Fechar créditos');
    await assertVideoLink(videoLink, 'VFD Displays, de Posy');
    await page.keyboard.press('Tab');
    assert.equal(await videoLink.evaluate(link => document.activeElement === link), true);
    const [popup] = await Promise.all([context.waitForEvent('page'), page.keyboard.press('Enter')]);
    await popup.waitForURL(video);
    assert.equal(await popup.evaluate(() => window.opener), null);
    await popup.close();
    await page.keyboard.press('Escape');
    assert.equal(await dialog.isVisible(), false);
    assert.equal(await trigger.evaluate(button => document.activeElement === button), true);

    await page.locator('#about-toggle').click();
    await page.locator('[data-about-tab="credits"]').click();
    await assertVideoLink(aboutVideo, 'VFD Displays, de Posy');
    await page.locator('[data-about-tab="intro"]').click();
    await page.locator('#language-select').selectOption('en');
    await page.locator('[data-about-tab="credits"]').click();
    await assertVideoLink(aboutVideo, 'VFD Displays by Posy');
    await page.keyboard.press('Escape');

    await trigger.press('Enter');
    await assertVideoLink(videoLink, 'VFD Displays by Posy');
    assert.match(await vfdCredit.innerText(), /Created by PutsPuts.*Gabriel Saraiva/);
    await loadPreset('shader-nebula-family');
    assert.equal(await dialog.isVisible(), false);
    await trigger.press('Enter');
    assert.equal(await dialog.getByRole('heading', { level: 2 }).textContent(), 'Nebula Fall');
    assert.equal(await vfdCredit.isVisible(), false);
    assert.equal(await dialog.getByRole('link', { name: /Shadertoy/ }).count(), 1);
    await loadPreset('reator');
    assert.equal(await dialog.isVisible(), false);
    await trigger.press('Enter');
    assert.equal(await dialog.locator('.eyebrow').textContent(), 'Original concept');
    assert.equal(await dialog.getByRole('heading').textContent(), 'Icarus Reactor');
    assert.equal(await dialog.getByRole('link').count(), 2);
    const profile = dialog.getByRole('link', { name: /GroundbreakingUse905/ });
    assert.match(await profile.textContent(), /u\/GroundbreakingUse905/);
    assert.equal(await profile.getAttribute('href'), 'https://www.reddit.com/user/GroundbreakingUse905/');
    assert.equal(await profile.getAttribute('target'), '_blank');
    assert.equal(await profile.getAttribute('rel'), 'noopener noreferrer');
    const post = dialog.getByRole('link', { name: /In love with this type of audio visualizers/ });
    assert.equal(await post.getAttribute('href'), 'https://www.reddit.com/r/vjing/comments/1ytrpap/comment/19uqmuw65xb9g/?context=3');
    assert.equal(await post.getAttribute('target'), '_blank');
    assert.equal(await post.getAttribute('rel'), 'noopener noreferrer');
    assert.match(await dialog.innerText(), /Blender.*eight instruments/);
    assert.doesNotMatch(await dialog.innerText(), /Geckoo1337|Shadertoy|Posy|CC BY/);
    await loadPreset('terrain-history');
    await trigger.waitFor({ state: 'hidden' });
    assert.equal(await dialog.isVisible(), false);

    await loadPreset('vfd');
    await trigger.press('Enter');
    await assertVideoLink(videoLink, 'VFD Displays by Posy');
    assert.equal(await dialog.getByRole('link').count(), 1);

    await page.goto(app + '?preset=vfd&vfd-model=azure');
    await trigger.waitFor({ state: 'visible' });
    await trigger.press('Enter');
    await assertVideoLink(videoLink, 'VFD Displays by Posy');
    assert.equal(await dialog.getByRole('link').count(), 1);
    assert.deepEqual(errors, []);
    console.log('OK: VFD and About credits, keyboard and link behavior, locale, and preset switches');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
