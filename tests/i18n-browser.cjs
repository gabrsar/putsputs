// ./dev.sh && node tests/i18n-browser.cjs
// Local fixtures only. Each visit has its own storage and browser locale.
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');
const root = 'http://localhost:7777/';
const locales = ['pt-BR', 'en', 'zh-CN', 'hi', 'es', 'ar'];
const fixture = 'assets/audio/brown-noise.mp3';

async function check(browser, locale, mobile) {
  const context = await browser.newContext({
    locale, hasTouch:mobile, viewport:mobile ? {width:320,height:568} : {width:1280,height:720},
    reducedMotion:mobile ? 'no-preference' : 'reduce'
  });
  const errors = [];
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  context.setDefaultTimeout(15000);
  await context.addInitScript(() => { if (location.origin === 'http://localhost:7777') localStorage.setItem('putsputs-analytics','no'); });
  await context.route('**/*', route => {
    const req = route.request();
    if (req.resourceType() === 'media') return route.fulfill({path:fixture,contentType:'audio/mpeg'});
    return req.url().startsWith(root) ? route.continue() : route.abort();
  });
  try {
    const page = await context.newPage();
    const step = value => page.waitForFunction(value => document.documentElement.dataset.intro === value,value);
    const click = selector => mobile ? page.tap(selector) : page.click(selector);
    const capture = await context.newPage();
    await capture.goto(root+'capture.html', {waitUntil:'domcontentloaded'});
    await page.goto(root+'?audio=auto', {waitUntil:'domcontentloaded'});
    await step('welcome');
    await page.waitForSelector('#intro-start');
    const action = await page.evaluate(() => PutsI18n.t('Começar'));
    assert.equal(await page.textContent('#intro-start small'), action);
    assert.equal(await page.getAttribute('#intro-start','aria-label'), (await page.textContent('#intro-question'))+' '+action);
    assert.equal(await page.getAttribute('html','lang'), locale);
    assert.equal(await page.getAttribute('html','dir'), locale==='ar'?'rtl':'ltr');
    assert(await page.evaluate(() => {
      const q = document.querySelector('#intro-question');
      const box = q.getBoundingClientRect();
      const cta = document.querySelector('#intro-start small').getBoundingClientRect();
      return q.innerText===PutsI18n.introHeadline().label && box.left>=0 && box.right<=innerWidth &&
        box.bottom<=cta.top && cta.left>=0 && cta.right<=innerWidth;
    }), locale+' opening headline or CTA clipped');
    if(mobile){
      await click('#intro-start');
      await step('listening');
      await page.touchscreen.tap(120,230);
      await step('visual');
      assert(await page.evaluate(()=>document.querySelector('#intro-guide h2').textContent===PutsI18n.t('Troca de visual com as setas')));
      await click('#deck-next');
      await step('music');
      assert(await page.evaluate(() => {
        const box = document.querySelector('#track-picker').getBoundingClientRect();
        const labels = document.querySelectorAll('.track-picker-demo > span:first-child,.track-picker-demo > span:last-child > span');
        return box.left>=0 && box.right<=innerWidth && labels.length===2 &&
          [...labels].every(label => label.clientWidth>0 && label.scrollWidth<=label.clientWidth+1);
      }), locale+' clipped demo label');
      await click('#track-picker');
      await step('choose');
      await page.waitForFunction(()=>document.querySelectorAll('.intro-note').length===3);
      await page.waitForTimeout(1400);
      assert(await page.evaluate(() => {
        const labels=['Toca uma dessas faixas','Sintoniza uma rádio','Ou põe o seu som'];
        return [...document.querySelectorAll('.intro-note')].every((note,i)=>{
          const span=note.querySelector('span'), b=span.getBoundingClientRect();
          return span.textContent===PutsI18n.t(labels[i]) && b.left>=0 && b.right<=innerWidth && b.top>=0 && b.bottom<=innerHeight;
        });
      }),locale+' source notes');
      await click('.intro-sample');
      await step(undefined);
      await page.waitForFunction(()=>avsPlayer.sequenceTrack && avsPlayer.isPlaying);
      await page.evaluate(()=>{window.testTrack=avsPlayer.sequenceTrack;});
      assert.equal(await page.getAttribute('#track-picker','data-demo-playing'),null);
      assert.equal(await page.textContent('#intro-done'),await page.evaluate(()=>PutsI18n.t('Agora é só curtir.')));
      assert.equal(await page.textContent('#intro-more'),await page.evaluate(()=>PutsI18n.t('Como o som vira imagem?')));
      await click('#intro-more');
      assert(await page.evaluate(()=>avsPlayer.sequenceTrack===testTrack && avsPlayer.isPlaying && $('about-dialog').open));
      await page.waitForSelector('[data-about-panel=sound]');
      assert(await page.evaluate(()=>{
        const plot=document.querySelector('.sound-story canvas');
        const first=document.querySelector('.sound-labels span:first-child').getBoundingClientRect();
        const last=document.querySelector('.sound-labels span:last-child').getBoundingClientRect();
        const transform=getComputedStyle(plot).transform;
        const mirrored=transform!=='none' && new DOMMatrix(transform).a<0;
        return (first.left>last.left)===mirrored;
      }),locale+' waveform and visual labels reversed');
      await click('[data-about-tab=intro]');
    } else {
      await click('#intro-skip');
      await click('#about-toggle');
    }
    const next = locales[(locales.indexOf(locale)+1)%locales.length];
    for(const lang of [next, locale]){
      await page.selectOption('#language-select',lang);
      await capture.waitForFunction(lang=>document.documentElement.lang===lang,lang);
      if (mobile) assert(await page.evaluate(()=>avsPlayer.sequenceTrack===window.testTrack && avsPlayer.isPlaying),lang+' interrupted audio');
      assert.equal(await capture.textContent('#pick-mic'),await page.evaluate(()=>PutsI18n.t('Microfone')));
      const issues=await page.evaluate(() => {
        const missing=[];
        const check=(selector,source)=>{
          const node=document.querySelector(selector);
          if(!node?.textContent.includes(PutsI18n.t(source)))missing.push([selector,source,node?.textContent.slice(0,75)]);
        };
        check('#sample-audio summary b','Músicas de amostra');
        check('#system b','Meu som');
        check('.about-faq','Músicas de amostra');
        check('.about-faq','Meu som');
        check('#sample-credits','Vivaldi · As Quatro Estações: Primavera (Allegro)');
        check('#sample-credits','Composição de Gabriel Saraiva');
        check('[data-sample-key=cipher] small','Eletrônica');
        check('[data-sample-key="see-sound"] small','Alan Sim · transcrição');
        check('#preset','A quinta fundição');
        if(document.querySelector('[data-sound="white-noise"]').getAttribute('aria-label')!==PutsI18n.t('Ruído branco'))missing.push('white noise');
        if(document.querySelector('#about-dialog').scrollWidth>document.querySelector('#about-dialog').clientWidth+1)missing.push('dialog overflow');
        return missing;
      });
      assert.deepEqual(issues,[],lang+' in '+locale+': '+JSON.stringify(issues));
    }
    // Reload using a language different from the browser default.
    await page.selectOption('#language-select',next);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.PutsI18n && window.avsPlayer);
    assert.equal(await page.inputValue('#language-select'),next);
    assert.equal(await page.locator('#intro-panel').count(),0);
    await click('#about-toggle');
    await page.selectOption('#language-select','');
    assert.equal(await page.evaluate(()=>localStorage.getItem('putsputs-language')),null);
    assert.equal(await page.getAttribute('html','lang'),locale);
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
}

(async()=>{
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try{
    for(const locale of locales){
      for(const mobile of [true,false]){
        try {await check(browser,locale,mobile);console.log('OK',locale,mobile?'mobile':'desktop');}
        catch(e){process.exitCode=1;console.error(locale,mobile?'mobile':'desktop',e.stack.slice(0,700));}
      }
    }
  } finally {await browser.close();}
})();
