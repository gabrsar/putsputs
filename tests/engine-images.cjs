const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('../lab-src/node_modules/playwright');

const record = process.argv.includes('--record-missing');
const root = path.join(__dirname, '../.dev/engine-images');
const origin = 'http://localhost:7777';
const cases = ['shader-menger', 'shader-opal', 'shader-space-grid', 'zen-string-spiral'];

(async () => {
  if (record) fs.mkdirSync(root, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] });
  try {
    const page = await browser.newPage();
    for (const preset of cases) {
      const params = new URLSearchParams({
        preset, stage: record ? '0' : '1', model: '0', times: '0,2', audio: 'pulse', width: '480',
        height: '270', fps: '12', seed: '1337'
      });
      await page.goto(origin + '/tests/shader-render.html?' + params);
      await page.waitForFunction(() => document.querySelector('pre')?.textContent.length > 0, null, { timeout: 180000 });
      const result = JSON.parse(await page.locator('pre').textContent());
      if (result.error || result.frames?.length !== 2) throw Error(result.error || 'Missing frames');
      for (const { time, png, raw } of result.frames) {
        const stem = path.join(root, preset + '-' + time);
        const bytes = Buffer.from(raw, 'base64');
        if (!fs.existsSync(stem + '.rgba')) {
          if (!record) throw Error('Missing reference ' + stem);
          fs.writeFileSync(stem + '.rgba', bytes, { flag: 'wx' });
          fs.writeFileSync(stem + '.png', Buffer.from(png, 'base64'), { flag: 'wx' });
          console.log(preset, time, 'reference saved');
          continue;
        }
        const reference = fs.readFileSync(stem + '.rgba');
        if (reference.length !== bytes.length) throw Error('Dimensions differ');
        let difference = 0;
        for (let i = 0; i < bytes.length; i += 4)
          for (let c = 0; c < 3; c++) difference += Math.abs(bytes[i+c] - reference[i+c]);
        const mae = difference / (bytes.length * .75);
        console.log(preset, time, 'RGB MAE', mae.toFixed(4));
        if (mae > 1) process.exitCode = 1;
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
