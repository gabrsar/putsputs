// Run with ./dev.sh on localhost:7777 and a disposable Chrome context.
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/';

async function check(browser, viewport, locale) {
  const context = await browser.newContext({viewport, locale, reducedMotion: 'reduce'});
  try {
    await context.addCookies([{url, name: 'putsputs-intro-v1', value: 'done'}]);
    await context.addInitScript(() => {
      localStorage.setItem('putsputs-analytics', 'no');
      window.faqMediaRequests = [];
      for (const method of ['getDisplayMedia', 'getUserMedia']) {
        navigator.mediaDevices[method] = () => {
          window.faqMediaRequests.push(method);
          return Promise.reject(new DOMException('Test canceled', 'NotAllowedError'));
        };
      }
    });
    const page = await context.newPage();
    const errors = [];
    let fileChoosers = 0;
    page.on('pageerror', error => errors.push(error.message));
    page.on('filechooser', () => fileChoosers++);
    page.setDefaultTimeout(10000);
    await page.goto(`${url}?preset=fft-playground`, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => window.PutsI18n && window.avsPlayer);
    const cookies = await context.cookies(url);
    const faq = page.locator('.about-faq [data-faq-audio]');
    const question = faq.locator('xpath=ancestor::details');
    const guide = page.locator('#faq-audio-guide');
    const exit = guide.locator('[data-faq-audio-exit]');
    const requests = () => page.evaluate(() => window.faqMediaRequests);
    const step = (name) => page.locator(`#faq-audio-guide[data-step="${name}"]`).waitFor();
    const begin = async () => {
      await page.click('#about-toggle');
      if (await question.getAttribute('open') === null) await question.locator('summary').click();
      await faq.click();
      await step('track');
    };

    await begin();
    assert.equal(await page.isVisible('#about-dialog'), false);
    assert.equal(await page.isVisible('#source-panel'), false);
    const bounds = await guide.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= viewport.width);
    assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= viewport.height);
    if (locale === 'en-US') assert.match(await guide.locator('small').innerText(), /step 1 of 3/i);
    await page.keyboard.press('Escape');
    assert.equal(await page.isVisible('#about-dialog'), true);
    assert.equal(await faq.evaluate(button => button === document.activeElement), true);

    await faq.click();
    await step('track');
    await page.keyboard.press('Tab');
    assert.equal(await guide.locator('[data-faq-audio-open]').evaluate(button => button === document.activeElement), true);
    await page.keyboard.press('Enter');
    await step('personal');
    assert.equal(await page.isVisible('#source-panel'), true);
    assert.equal(await page.getAttribute('#system', 'data-faq-audio-target'), '');
    assert((await guide.locator('h3').textContent()).includes(await page.textContent('#system b')), locale+' personal audio label');
    await page.click('#system');
    await step('capture');
    assert.equal(await page.isVisible('#capture-guide'), true);
    assert.equal(await guide.locator('li').count(), 3);
    for (const selector of ['#capture-start', '#capture-guide-file', '#capture-guide-mic']) {
      const bounds = await page.locator(selector).boundingBox();
      assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= viewport.height, `${selector} is initially in view`);
    }
    assert.deepEqual(await requests(), []);
    assert.equal(fileChoosers, 0);

    await page.click('#capture-guide-file');
    await step('files');
    assert.equal(await page.getAttribute('#file', 'data-faq-audio-target'), '');
    assert.equal(await page.getAttribute('#folder', 'data-faq-audio-target'), '');
    for (const selector of ['#file','#folder']) {
      assert((await guide.locator('p').textContent()).includes(await page.textContent(selector)),locale+' file label '+selector);
    }
    assert.equal(fileChoosers, 0);
    const chooser = page.waitForEvent('filechooser');
    await page.click('#file');
    assert.equal((await chooser).isMultiple(), true);
    const folderChooser = page.waitForEvent('filechooser');
    await page.click('#folder');
    assert.equal(await (await folderChooser).element().getAttribute('webkitdirectory'), '');
    await page.click('#capture-guide-back');
    await step('capture');
    assert.deepEqual(await requests(), []);
    await exit.click();
    assert.equal(await page.isVisible('#about-dialog'), true);
    assert.equal(await page.isVisible('#capture-guide'), false);
    assert.equal(await page.locator('[data-faq-audio-target]').count(), 0);
    assert.equal(await page.locator('#capture-main > :first-child').evaluate(el => el.classList.contains('tab-tour')), true);

    await faq.click();
    await step('track');
    await page.click('#track-picker');
    await step('personal');
    await page.click('#system');
    await step('capture');
    await page.click(locale === 'pt-BR' ? '#capture-guide-mic' : '#capture-start');
    await guide.waitFor({state: 'detached'});
    assert.deepEqual(await requests(), [locale === 'pt-BR' ? 'getUserMedia' : 'getDisplayMedia']);
    if (locale === 'en-US') await page.locator('#capture-guide[open] .tab-tour').waitFor();
    assert.deepEqual(await context.cookies(url), cookies);
    assert.deepEqual(errors, []);
    console.log(`FAQ audio tutorial passed in ${locale} at ${viewport.width}×${viewport.height}`);
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({channel: 'chrome', headless: true, args: ['--mute-audio']});
  try {
    await check(browser, {width: 1050, height: 700}, 'pt-BR');
    await check(browser, {width: 390, height: 720}, 'en-US');
    for (const locale of ['pt-BR','en-US','es','zh-CN','hi','ar']) {
      await check(browser, {width: 320, height: 568}, locale);
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
