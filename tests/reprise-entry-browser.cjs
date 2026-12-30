// ./dev.sh && node tests/reprise-entry-browser.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('../lab-src/node_modules/playwright');
const base = 'http://localhost:7777/';
const links = ['?p=AA3dLW0VRClyd', '?preset=reprise&reprise-tab=intro&track=pulso-v11'];

async function check(browser, mobile) {
  const page = await browser.newPage({
    locale: mobile ? 'pt-BR' : 'en',
    viewport: mobile ? {width:320,height:568} : {width:1280,height:800},
    isMobile: mobile, hasTouch: mobile, reducedMotion: mobile ? 'reduce' : 'no-preference'
  });
  const errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/__putsputs__/audio', route => route.abort());
  const press = id => mobile ? page.tap('#reprise-'+id) : page.click('#reprise-'+id);
  const choose = async files => {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), press('source')]);
    await picker.setFiles(files);
  };
  const ready = () => page.waitForFunction(() => state.reprise?.profile?.complete && !visualTransition.active);
  const file = () => choose(path.resolve(__dirname,'../assets/audio/neon-128.wav'));
  const local = () => page.waitForFunction(() => avsPlayer.audioKind==='local' && avsPlayer.isPlaying &&
    state.reprise.media===avsPlayer.sequenceTrack && state.reprise.url.startsWith('blob:') && state.reprise.profile?.complete);
  try {
    await page.goto(base+links[+mobile],{waitUntil:'domcontentloaded'});
    await ready();
    assert.equal(await page.locator('#reprise-source').innerText(),mobile?'Sua música':'Your music');
    assert.equal(await page.locator('#reprise-brand .brand-word').count(),2);
    assert.equal(await page.locator('#reprise-brand').evaluate(b=>b.getAnimations({subtree:true})
      .filter(a=>a.animationName==='brand-pulse' && a.playState==='running').length),mobile?0:2);
    if(!mobile) {
      await page.hover('#reprise-brand');
      await page.waitForSelector('#reprise-brand[data-near]');
      await page.mouse.move(520,320);
      await page.waitForSelector('#reprise-brand:not([data-near])');
    }
    await choose([]);
    assert(await page.evaluate(()=>!avsPlayer.isPlaying && $('source-panel').hidden && document.querySelector('.app-header').inert));
    await file();
    await local();
    assert(await page.evaluate(()=>document.body.dataset.repriseControls==='hidden' && $('source-panel').hidden));
    await press('play');
    await page.waitForFunction(()=>avsPlayer.isPaused);
    const paused = await page.evaluate(()=>avsPlayer.playbackTime);
    await press('play');
    await page.waitForFunction(t=>avsPlayer.isPlaying && avsPlayer.playbackTime>t+.1,paused);
    await press('toggle');
    await page.waitForFunction(()=>state.reprise.controls==='shown');
    await press('toggle');
    await page.waitForFunction(()=>state.reprise.controls==='hidden');
    await page.locator('[data-action="chapter0"]').press('Enter');
    await page.waitForFunction(()=>state.reprise.doc?.scene===0 && state.reprise.actions.some(a=>a.id==='probe'));
    assert(await page.evaluate(()=>$('reprise-tools').getBoundingClientRect().top<innerHeight*.1 && !$('error').textContent));
    await choose({name:'broken.wav',mimeType:'audio/wav',buffer:Buffer.from('invalid')});
    await page.waitForFunction(()=>$('stage-alert').textContent && state.reprise.actions.some(o=>o.id==='playExample'));
    await file();
    await local();
    assert.equal(await page.evaluate(()=>state.reprise.doc.scene),0);
    await page.evaluate(()=>window.testMedia=avsPlayer.sequenceTrack);
    await press('exit');
    await page.waitForFunction(()=>!document.body.dataset.repriseControls && !visualTransition.active);
    assert(await page.evaluate(()=>$('preset').value==='file:presets/terrain-history.js' &&
      !$('library-dialog').open && !$('reprise-tools').checkVisibility() &&
      testMedia===avsPlayer.sequenceTrack && avsPlayer.isPlaying && !document.querySelector('.app-header').inert));
    // The library shortcut remains available even if a search hides the card.
    await page.click('#library-toggle');
    await page.fill('#preset-search','no-matching-visual');
    const shortcut=page.locator('#library-reprise');
    const lab=page.locator('#library-reprise + a[href="/lab/"]');
    const [a,b]=await Promise.all([shortcut.boundingBox(),lab.boundingBox()]);
    assert(a && b && Math.abs(a.y-b.y)<4 && a.x+a.width<=b.x && b.x-a.x-a.width<15);
    if(mobile)await shortcut.tap();
    else {await shortcut.hover();await shortcut.press('Enter');}
    await page.waitForFunction(()=>!$('library-dialog').open && state.reprise?.controls==='hidden' && !visualTransition.active);
    assert(await page.evaluate(()=>avsPlayer.sequenceTrack===testMedia && avsPlayer.isPlaying));
    if(!mobile)assert(await page.evaluate(()=>!state.reprise.guide.box && !document.querySelector('.reprise-hover:not([hidden])')),
      'closing the library under a stationary pointer should not show a chapter hint');
    await press('exit');
    await page.waitForFunction(()=>$('preset').value==='file:presets/terrain-history.js' && !document.body.dataset.repriseControls);
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try {
    for(const mobile of [false,true])await check(browser,mobile);
    console.log('Reprise entry: both links, wordmark, file chooser, cancel, pause, recovery, exit with continuous playback.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
