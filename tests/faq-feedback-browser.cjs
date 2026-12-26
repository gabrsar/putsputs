// ./dev.sh && node tests/faq-feedback-browser.cjs
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');
const home = 'http://localhost:7777/';
const importedCode = 'window.faqFeedbackExecuted = true;\r\n// <b>shader</b>\r\n';

(async () => {
  const browser = await chromium.launch({channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-gpu']});
  try {
    const context = await browser.newContext({locale: 'pt-BR', viewport: {width: 390, height: 780}});
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], {origin: home});
    const externalNavigations = [];
    await context.route('**/*', route => {
      const request = route.request();
      if (request.url().startsWith(home)) return route.continue();
      if (request.isNavigationRequest()) externalNavigations.push(request.url());
      return route.fulfill({contentType: 'text/plain', body: ''});
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(12000);
    await page.addInitScript(() => {
      document.cookie = 'putsputs-intro-v1=done; Path=/';
      localStorage.setItem('putsputs-analytics', 'no');
    });
    await page.goto(home + '?preset=fft-playground');
    await page.waitForFunction(() => {
      const preset = document.getElementById('preset').value;
      return displayedPreset === preset && presetLibrary.matchesSource(preset, codeEditor.getValue());
    });

    const dialog = page.locator('#faq-shader-dialog');
    const trigger = page.locator('.about-faq button[data-faq-shader]');
    const payload = page.locator('#faq-shader-payload');
    const copy = dialog.locator('[data-copy]');
    const form = dialog.locator('.faq-shader-form');
    const selectFile = dialog.locator('input[type=file]');
    const open = () => trigger.click();
    const read = async () => JSON.parse(await payload.inputValue());

    await page.locator('#about-toggle').click();
    await page.locator('details:has(button[data-faq-shader]) > summary').click();
    await open();
    assert.equal(await dialog.locator('[data-editor]').evaluate(button => document.activeElement === button), true);
    await dialog.locator('[data-editor]').click();
    const current = await read();
    assert.equal(current.code, await page.evaluate(() => codeEditor.getValue()));
    assert.equal(current.settings.controls['visual-speed'], await page.inputValue('#visual-speed'));
    assert.equal(current.settings.controls['stage-palette'], await page.inputValue('#stage-palette'));
    await page.keyboard.press('Escape');
    await dialog.waitFor({state: 'hidden'});
    assert.equal(await trigger.evaluate(button => document.activeElement === button), true);
    await page.locator('#about-close').click();

    const original = await page.evaluate(() => {
      document.getElementById('preset-seed').value = 'visao-42';
      document.getElementById('new-shader').click();
      document.getElementById('local-preset-name').value = 'Meu efeito';
      return codeEditor.getValue();
    });
    await page.waitForFunction(code => !!window.PutsShaderFeedbackState(code, ''), original);
    const edited = await page.evaluate(() => {
      const ondas = document.querySelector('#shader-controls input');
      ondas.value = '13';
      ondas.dispatchEvent(new Event('input', {bubbles: true}));
      const speed = document.getElementById('visual-speed');
      speed.value = '1.4';
      speed.dispatchEvent(new Event('input', {bubbles: true}));
      localStorage.setItem('putsputs-playback-v1', '{"private":"private-track.mp3"}');
      return codeEditor.getValue();
    });
    assert.notEqual(edited, original);
    await page.locator('#about-toggle').click();
    await open();
    await dialog.locator('[data-editor]').click();
    const local = await read();
    assert.equal(local.name, 'Meu efeito');
    assert.equal(local.language, 'glsl');
    assert.equal(local.code, edited);
    assert.equal(local.settings.seed, 'visao-42');
    assert.equal(local.settings.controls['visual-speed'], '1.4');
    assert.equal(local.settings.parameters['uniform:ondas'], 13);
    assert.doesNotMatch(await payload.inputValue(), /private-track/);

    await copy.click();
    await page.waitForFunction(() => document.querySelector('[data-action-status]').textContent.includes('copiado'));
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await payload.inputValue());
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      dialog.locator('[data-download]').click()
    ]);
    assert.equal(download.suggestedFilename(), 'Meu-efeito-feedback.json');
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString('utf8'), await payload.inputValue());

    const target = await page.locator('#feedback-form').getAttribute('href');
    assert.equal(await form.getAttribute('href'), target);
    assert.equal(externalNavigations.length, 0);
    const [popup] = await Promise.all([page.waitForEvent('popup'), form.click()]);
    await popup.waitForLoadState();
    assert.deepEqual(externalNavigations, [target]);
    await popup.close();

    await selectFile.setInputFiles({name: 'efeito.js', mimeType: 'text/javascript', buffer: Buffer.from(importedCode)});
    await page.waitForFunction(() => document.querySelector('#faq-shader-payload').value.includes('faqFeedbackExecuted'));
    assert.equal((await read()).code, importedCode);
    assert.equal(await page.evaluate(() => typeof window.faqFeedbackExecuted), 'undefined');
    assert.equal(await page.evaluate(() => codeEditor.getValue()), edited);
    assert.equal(await dialog.locator('pre b').count(), 0);

    const library = {format: 'avs-lab-presets', version: 1, presets: [
      {name: 'Primeiro', code: 'p.background(0)', seed: '12', id: 'private-id'},
      {name: 'Segundo', code: 'p.background(10)', seed: '433', id: 'private-id-2'}
    ]};
    const json = data => ({name: 'visual.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data))});
    await selectFile.setInputFiles(json(library));
    await dialog.locator('[data-library] select').selectOption({label: 'Segundo'});
    const second = await read();
    assert.equal(second.code, 'p.background(10)');
    assert.deepEqual(second.settings, {seed: '433'});
    assert.doesNotMatch(await payload.inputValue(), /private-id|Primeiro/);

    const complex = {
      version: 2, baseVals: {decay: 0.96}, init_eqs_eel: 'q1=1;', frame_eqs_eel: '', pixel_eqs_eel: '',
      shapes: [{baseVals: {enabled: 1}, init_eqs_eel: '', frame_eqs_eel: 'ang=ang+0.1;'}],
      waves: [], warp: 'shader_body { ret = vec3(0.0); }', comp: '', history: ['private-draft']
    };
    await selectFile.setInputFiles(json(complex));
    await page.waitForFunction(() => document.querySelector('#faq-shader-payload').value.includes('butterchurn-json'));
    const milk = JSON.parse((await read()).code);
    assert.deepEqual(milk.baseVals, {decay: 0.96});
    assert.equal(milk.shapes[0].frame_eqs_eel, 'ang=ang+0.1;');
    assert.equal(milk.warp, complex.warp);
    assert.doesNotMatch(await payload.inputValue(), /private-draft/);

    await selectFile.setInputFiles(json({private: 42}));
    await page.waitForFunction(() => document.querySelector('[data-source-status]').textContent.includes('compatível'));
    assert.equal(await payload.isVisible(), false);
    assert.equal(await payload.inputValue(), '');

    await page.evaluate(() => codeEditor.setValue('// rascunho sem aplicar'));
    await dialog.locator('[data-editor]').click();
    assert.equal((await read()).settings, null);
    assert.match(await dialog.locator('[data-source-status]').textContent(), /ainda não foi aplicado/);
    await page.evaluate(() => {
      const control = document.getElementById('language-select');
      control.value = 'en';
      control.dispatchEvent(new Event('change', {bubbles: true}));
    });
    assert.equal(await form.getAttribute('href'), await page.locator('#feedback-form').getAttribute('href'));
    assert.notEqual(await form.getAttribute('href'), target);
    assert.equal(externalNavigations.length, 1);
    assert.deepEqual(errors, []);

    console.log('FAQ shader feedback OK · editor, uniforms, copy, download, localized form, imports, drafts and privacy');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
