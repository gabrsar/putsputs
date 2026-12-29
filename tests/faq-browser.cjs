// Run with ./dev.sh. No form or install confirmation is submitted.
const assert = require('node:assert/strict');
const { chromium } = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/';

(async () => {
  // An ephemeral profile allows Chrome to check the actual install criteria.
  const context = await chromium.launchPersistentContext('', {
    channel: 'chrome', headless: true, args: ['--mute-audio'], locale: 'pt-BR',
    viewport: {width: 1200, height: 800}, reducedMotion: 'reduce'
  });
  try {
    await context.addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
    await context.addInitScript(() => {
      localStorage.setItem('putsputs-short-links', 'off');
      localStorage.setItem('putsputs-analytics', 'no');
      // Drive the one-use browser offer deterministically, without installing.
      window.addEventListener('beforeinstallprompt', event => {
        if (event.isTrusted) event.stopImmediatePropagation();
      }, true);
      window.installRequests = 0;
      window.offerInstall = reject => {
        const offer = new Event('beforeinstallprompt', {cancelable: true});
        offer.prompt = async () => {
          window.installRequests++;
          if (reject) throw new Error('Offer expired');
          return {outcome: 'dismissed'};
        };
        window.dispatchEvent(offer);
        return offer.defaultPrevented;
      };
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
      if (request.url().startsWith('https://docs.google.com/forms/')) errors.push('Unexpected form navigation');
    });
    await page.goto(url + '?preset=fft-playground&visual-speed=0.8', {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => window.PutsI18n && window.avsPlayer);
    const cdp = await context.newCDPSession(page);
    const manifest = await cdp.send('Page.getAppManifest');
    assert.deepEqual(manifest.errors, []);
    assert.equal(JSON.parse(manifest.data).display, 'standalone');
    assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors, []);

    await page.click('#about-toggle');
    const faq = page.locator('.about-faq');
    const questions = faq.locator('summary');
    assert.equal(await questions.count(), 18);
    assert.equal(await faq.locator('details[open]').count(), 0);
    await page.click('#faq-jump');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'faq-title');
    await page.keyboard.press('Tab');
    assert(await questions.first().evaluate(q => q === document.activeElement));
    await page.keyboard.press('Enter');
    assert(await faq.locator('details').first().evaluate(q => q.open));
    await page.keyboard.press('Space');
    assert.equal(await faq.locator('details[open]').count(), 0);

    const display = faq.locator('details').filter({hasText: 'HDR'});
    await display.locator('summary').click();
    assert(await display.locator('p').isVisible());
    await display.locator('summary').click();

    await questions.nth(1).click();
    await faq.locator('[data-faq-sound]').click();
    assert(await page.isVisible('[data-about-panel="sound"]'));
    assert.equal(await page.getAttribute('[data-about-tab="sound"]', 'aria-pressed'), 'true');
    await page.click('[data-about-tab="intro"]');
    await questions.nth(2).click();
    const install = page.locator('#faq-install');
    assert(!await install.isVisible());
    for (const reject of [false,true]) {
      const previous = await page.evaluate(() => window.installRequests);
      assert(await page.evaluate(reject => window.offerInstall(reject), reject));
      assert(await install.isVisible());
      assert.equal(await page.evaluate(() => window.installRequests), previous);
      await install.click();
      assert(!await install.isVisible());
      assert.equal(await page.evaluate(() => window.installRequests), previous + 1);
    }
    await page.evaluate(() => {
      window.offerInstall();
      dispatchEvent(new Event('appinstalled'));
      window.offerInstall();
    });
    assert(!await install.isVisible());

    assert.equal(await faq.locator('a[href="/lab/"]').count(), 1);
    const original = await questions.allTextContents();
    await faq.locator('details').evaluateAll(items => items.forEach(item => item.open = true));
    for (const width of [1200, 360]) {
      await page.setViewportSize({width, height: 740});
      for (const language of ['en','es','zh-CN','hi','ar','pt-BR']) {
        await page.selectOption('#language-select', language);
        const texts = await questions.allTextContents();
        assert.equal(new Set(texts).size, 18);
        if (language === 'pt-BR') assert.deepEqual(texts, original);
        else assert(texts.every((text, i) => text !== original[i]), 'Missing FAQ translation in ' + language);
        assert.equal(await page.getAttribute('html','dir'), language === 'ar' ? 'rtl' : 'ltr');
        const form = await page.getAttribute('#feedback-form', 'href');
        assert.equal(new URL(form).searchParams.get('hl'), language);
        const links = await faq.locator('[data-faq-feedback]').evaluateAll(list => list.map(a => a.href));
        assert.deepEqual(links, [form, form]);
        assert(await page.locator('#about-dialog, .about-body, .about-faq, .faq-actions button')
          .evaluateAll(nodes => nodes.every(el => el.scrollWidth <= el.clientWidth + 1)),
          'Horizontal overflow at ' + width + ' in ' + language);
      }
    }
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'), faq.locator('[data-faq-milkdrop]').click()
    ]);
    assert(chooser.isMultiple());
    assert.equal(await chooser.element().getAttribute('accept'), '.milk');
    assert(await page.isVisible('#library-dialog'));
    assert(!await page.isVisible('#about-dialog'));
    await chooser.setFiles([{name:'FAQ.milk', mimeType:'text/plain', buffer:Buffer.from('[preset00]\nfDecay=0.95\nzoom=1.01\n')}]);
    await page.waitForSelector('.preset-card[data-preset^="local:"]');
    assert.equal(await page.inputValue('#preset-category'), 'local');
    assert.equal(await page.locator('.preset-card-name').first().textContent(), 'FAQ');
    await page.keyboard.press('Escape');
    assert(!await page.isVisible('#library-dialog'));
    assert.equal(new URL(page.url()).searchParams.get('preset'), 'fft-playground');
    assert.equal(new URL(page.url()).searchParams.get('visual-speed'), '0.8');
    assert.deepEqual(errors, []);
    console.log('FAQ passed: keyboard, 18 questions, 6 languages, 2 layouts, links, manifest and simulated install offers.');
  } finally {
    await context.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
