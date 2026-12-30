// ./dev.sh then node tests/sample-links-browser.cjs [optional evidence directory]
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('../lab-src/node_modules/playwright');
const base = 'http://localhost:7777/';
const output = process.argv[2];

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--mute-audio']});
  const errors = [];
  async function open(link, touch = false) {
    const page = await browser.newPage({locale:touch ? 'en-US' : 'pt-BR', hasTouch:touch, reducedMotion:touch?'reduce':'no-preference',
      viewport:touch ? {width:390,height:844} : {width:1280,height:720}});
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(10000);
    await page.route(/^https:/, route => route.abort());
    await page.route('**/__putsputs__/audio', route => route.abort());
    // Capture the link without writing to the system clipboard or opening the share sheet.
    await page.addInitScript(mobile => {
      localStorage.setItem('putsputs-short-links','off');
      localStorage.setItem('putsputs-analytics','no');
      Object.defineProperty(navigator,'share',{value:mobile ? async ({url})=>{window.link=url;} : undefined});
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>{window.link=url;}}});
    }, touch);
    await page.goto(link, {waitUntil:'domcontentloaded'});
    assert.equal(await page.evaluate(()=>PutsOnboarding.active),false);
    await page.waitForFunction(()=>!$('share-current').disabled && $('visual-loading').hidden);
    return page;
  }
  const shot = async (page,name) => {
    if (output) await page.screenshot({path:path.join(output,name+'.png')});
  };
  const selected = (page,key) => page.waitForFunction(key=>avsPlayer.currentTrack===PutsTracks[key] &&
    new URL(location.href).searchParams.get('track')===key && $('track-title').textContent===PutsTracks[key].name,key);
  const playing = page => page.waitForFunction(()=>avsPlayer.isPlaying && media.currentTime>.15 && a.level>0);
  try {
    const page = await open(base+'?preset=fft-playground&audio=auto&track=pulso-v11&preset-seed=987');
    await selected(page,'pulso-v11');
    await page.waitForFunction(()=>mode==='preview');
    await page.click('#music-mute');
    await playing(page);
    await page.click('#track-picker');
    await page.click('#sample-audio summary');
    const sample = page.locator('[data-sample-key="sem-chao"]');
    await sample.hover();
    await page.waitForFunction(()=>avsPlayer.previewing);
    assert.equal(new URL(page.url()).searchParams.get('track'),'pulso-v11');
    await sample.click();
    await selected(page,'sem-chao');
    await playing(page);
    await page.click('#share-current');
    const link = await page.evaluate(()=>window.link);
    assert.equal(link,page.url());
    assert.equal(new URL(link).searchParams.get('preset-seed'),'987');
    assert.equal(new URL(link).searchParams.get('preset'),'fft-playground');
    assert.equal(await page.textContent('#share-status'),'Link copiado');
    await shot(page,'copied');
    const phone = await open(link,true);
    await selected(phone,'sem-chao');
    await phone.waitForFunction(()=>mode==='preview');
    await shot(phone,'received');
    await phone.tap('#unmute-stage');
    await playing(phone);
    assert(await phone.isVisible('#track-title'));
    assert.match(await phone.evaluate(()=>media.currentSrc),/\/sem-chao\.mp3$/);
    await phone.tap('#deck-more');
    assert.equal(await phone.getAttribute('#share-current','aria-label'),'Share visual and sample track');
    await phone.tap('#share-current');
    assert.equal(new URL(await phone.evaluate(()=>window.link)).searchParams.get('track'),'sem-chao');
    await shot(phone,'playing');
    await phone.close();

    await page.mouse.move(450,100);
    await page.click('#track-picker');
    await page.click('#synthetic');
    await page.waitForFunction(()=>avsPlayer.audioKind==='synthetic');
    await page.click('#share-current');
    assert.equal(await page.getAttribute('#share-current','aria-label'),'Compartilhar visual');
    assert(!new URL(await page.evaluate(()=>window.link)).searchParams.has('track'));
    await page.close();

    // Check local playback, a saved session, and a track without preview analysis.
    const audio = await open(base+'?preset=audio-only&variant=1&track=sem-chao');
    await selected(audio,'sem-chao');
    await audio.waitForFunction(()=>!$('audio-info').hidden && $('audio-info-title').textContent==='Sem chão');
    for (const [width,height] of [[1280,720],[390,844],[740,360]]) {
      await audio.setViewportSize({width,height});
      await shot(audio,'audio-only-'+width);
      assert.deepEqual(await audio.evaluate(()=>[sketch.canvas.width,sketch.canvas.height]),[1,1]);
      const info = await audio.locator('#audio-info').boundingBox();
      const invite = await audio.locator('#unmute-stage').boundingBox();
      assert(invite.y > info.y+info.height && invite.y+invite.height<=height, JSON.stringify({width,info,invite}));
    }
    await audio.setViewportSize({width:1280,height:720});
    await audio.click('#music-mute');
    // Audio-only intentionally stops the FFT loop. Check the media clock and gain instead.
    await audio.waitForFunction(()=>avsPlayer.isPlaying && media.currentTime>.2 && outputGain.gain.value>0);
    // Keep the normal reveal and the player alive while hidden decorations rest.
    await audio.mouse.move(600,400);
    const start = await audio.evaluate(()=>[media.currentTime,sketch.frameCount,a.analysisSequence]);
    await audio.waitForFunction(()=>document.body.classList.contains('chrome-idle'),null,{timeout:7500});
    const rest = await audio.evaluate(()=>({
      at:media.currentTime, frame:sketch.frameCount, seq:a.analysisSequence,
      moving:document.getAnimations().filter(anim=>anim.playState==='running'&&
        ['party-glow','cta-beacon','discovery-pulse'].includes(anim.animationName)).length
    }));
    assert.ok(rest.at>start[0]);
    assert.deepEqual([rest.frame,rest.seq,rest.moving],[start[1],start[2],0]);
    await audio.mouse.move(650,420,{steps:4});
    await audio.waitForFunction(()=>!document.body.classList.contains('chrome-idle'));
    await audio.goto(base+'?preset=fft-playground&track=funkorama',{waitUntil:'domcontentloaded'});
    await selected(audio,'funkorama');
    await audio.waitForFunction(()=>media?.src.endsWith('/funkorama.mp3'));
    await audio.close();
    const silent = await open(base+'?track=funkorama&audio=auto&preset=fft-playground');
    await selected(silent,'funkorama');
    await silent.click('#music-mute');
    await playing(silent);
    assert.match(await silent.evaluate(()=>media.currentSrc),/\/funkorama\.mp3$/);
    await silent.setInputFiles('#upload','assets/audio/sem-chao.mp3');
    await silent.waitForFunction(()=>avsPlayer.audioKind==='local');
    await silent.click('#share-current');
    const fileLink = await silent.evaluate(()=>window.link);
    assert(!new URL(fileLink).searchParams.has('track') && !fileLink.includes('sem-chao'));
    await silent.close();
    assert.deepEqual(errors,[]);
    console.log('Sample selection, preview, copy, first mobile visit, native share and source switch passed');
  } finally { await browser.close(); }
})();
