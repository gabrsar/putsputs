// Run with ./dev.sh on localhost:7777. Use isolated, muted Chrome profiles.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url='http://localhost:7777/?preset=fft-playground';
const key='putsputs-playback-v1';
const endpoint='http://localhost:7777/__putsputs__/audio-selection';

async function selection(source){
  const response=await fetch(endpoint,{
    method:'POST',
    headers:{'Origin':new URL(url).origin,'Content-Type':'application/json'},
    body:JSON.stringify({automated:true,source})
  });
  assert.equal(response.status,200);
  return response.json();
}

async function select(page,source){
  const saved=page.waitForResponse(r=>r.url()===endpoint&&r.request().postDataJSON().source!==undefined);
  await page.evaluate(()=>document.querySelector('#source-panel').hidden&&document.querySelector('#track-picker').click());
  if(source.startsWith('[data-sample-key')&&!await page.locator('#sample-audio').evaluate(node=>node.open)){
    await page.locator('#sample-audio summary').click();
  }
  await page.locator(source).click();
  assert.ok((await saved).ok());
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});
  const errors=[];
  async function open(profile,extra=''){
    const page=await profile.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url+extra,{waitUntil:'domcontentloaded'});
    return page;
  }
  const playing=p=>p.waitForFunction(()=>window.avsPlayer?.isPlaying && outputGain.gain.value>.01 && a.level>0);
  const silent=p=>p.waitForFunction(()=>window.avsPlayer?.visualPaused && media?.paused && outputGain.gain.value===0);
  const current=p=>p.evaluate(()=>media.currentTime);
  const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const profile=async()=>{
    const context=await browser.newContext({viewport:{width:720,height:480},reducedMotion:'reduce'});
    await context.route(/^https:/,route=>route.abort());
    return context;
  };
  const reload=p=>p.reload({waitUntil:'domcontentloaded'});
  try {
    await selection(null);
    const shared=await profile();
    const first=await open(shared);
    await first.waitForFunction(()=>window.avsPlayer?.audioKind==='synthetic');
    await first.evaluate(k=>localStorage.setItem(k,JSON.stringify({kind:'example',key:'cipher',volume:.28,time:54})),key);
    await reload(first);
    await playing(first);
    assert.equal(await first.inputValue('#music-volume'),'28');
    assert.ok(await current(first)>=54);
    assert.equal((await read(first)).key,'cipher');
    const second=await open(shared);
    await silent(second);
    await second.mouse.move(300,200);
    await second.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyN'})));
    assert.ok(await first.evaluate(()=>avsPlayer.isPlaying));
    await first.evaluate(()=>{media.currentTime=88;});
    await second.mouse.click(350,246);
    await playing(second);
    await silent(first);
    assert.ok(Math.abs(await current(first)-await current(second))<.8);
    await first.keyboard.press('n');
    await playing(first);
    await silent(second);
    await first.evaluate(()=>avsPlayer.toggle());
    await second.keyboard.press('n');
    await second.waitForTimeout(350);
    assert.ok((await read(second)).paused);
    assert.ok(await second.evaluate(()=>media.paused));
    await second.keyboard.press('Space');
    await playing(second);
    await silent(first);
    console.log('Local history, no takeover on open or hover, click, keyboard and pause passed');

    const linked=await open(shared,'&track=funkorama');
    await silent(linked);
    assert.ok(await second.evaluate(()=>avsPlayer.isPlaying));
    const linkedSaved=linked.waitForResponse(r=>r.url()===endpoint&&r.request().postDataJSON().source?.key==='funkorama');
    await linked.click('#music-mute');
    assert.ok((await linkedSaved).ok());
    await playing(linked);
    await silent(second);
    assert.equal((await read(linked)).key,'funkorama');
    await linked.close();
    await first.keyboard.press('n');
    await playing(first);
    assert.ok(await first.evaluate(()=>avsPlayer.currentTrack===PutsTracks.funkorama));
    await first.evaluate(()=>$('music-mute').click());
    await reload(first);
    await first.waitForFunction(()=>window.avsPlayer?.isMuted && media && !media.paused);
    assert.ok(await first.evaluate(()=>outputGain.gain.value===0));
    await first.click('#music-mute');
    await playing(first);
    console.log('Linked track, stale tab recovery and mute on reload passed');

    const isolated=await profile();
    const other=await open(isolated);
    await silent(other);
    assert.ok(await other.evaluate(()=>avsPlayer.currentTrack===PutsTracks.funkorama));
    assert.equal(await read(other),null);
    assert.ok(await first.evaluate(()=>avsPlayer.isPlaying));
    await select(other,'[data-sample-key="cipher"]');
    await playing(other);
    await silent(first);
    await first.mouse.click(350,246);
    await playing(first);
    await silent(other);
    assert.equal((await read(first)).key,'cipher');
    assert.equal((await read(other)).key,'cipher');
    assert.equal((await read(first)).volume,.28);
    assert.equal((await read(other)).volume,.4);
    console.log('Fresh profiles share the latest choice, retain separate volume, and yield in both directions');
    await shared.close();
    await isolated.close();

    // Simultaneous opens can both pass the initial availability check.
    // Only one may keep playing, even if both finish decoding together.
    const pair=await Promise.all([profile(),profile()]);
    const pages=await Promise.all(pair.map(async context=>{
      await context.addInitScript(k=>localStorage.setItem(k,JSON.stringify({
        kind:'example',key:'cipher',volume:.25,time:35
      })),key);
      return open(context);
    }));
    await Promise.all(pages.map(p=>p.waitForFunction(()=>window.avsPlayer?.visualPaused || window.avsPlayer?.isPlaying)));
    await Promise.race(pages.map(silent));
    const audible=await Promise.all(pages.map(p=>p.evaluate(()=>avsPlayer.isPlaying)));
    assert.equal(audible.filter(Boolean).length,1);
    const winner=pages[audible.indexOf(true)];
    await pages[audible.indexOf(false)].close();
    await winner.addInitScript(()=>{
      const play=HTMLMediaElement.prototype.play;
      let allowed=false;
      addEventListener('keydown',()=>{allowed=true;},{capture:true,once:true});
      HTMLMediaElement.prototype.play=function(){
        if (!allowed) {
          window.denied=true;
          return Promise.reject(new DOMException('Blocked','NotAllowedError'));
        }
        return play.call(this);
      };
    });
    await reload(winner);
    await silent(winner);
    assert.ok(await winner.evaluate(()=>window.denied));
    await winner.keyboard.press('n');
    await playing(winner);
    assert.ok(await current(winner)>=35);
    console.log('Concurrent startup and autoplay recovery passed');

    await winner.evaluate(()=>avsPlayer.toggleSound('rain'));
    const mixSaved=winner.waitForResponse(r=>r.url()===endpoint&&r.request().postDataJSON().source?.layers?.length===2);
    await winner.evaluate(()=>avsPlayer.toggleSound('sea'));
    assert.ok((await mixSaved).ok());
    await winner.waitForFunction(()=>avsPlayer.hasSound('rain')&&avsPlayer.hasSound('sea'));
    const ambient=await open(await profile());
    await ambient.waitForFunction(()=>avsPlayer.hasSound('rain')&&avsPlayer.hasSound('sea'));

    await select(ambient,'#synthetic');
    assert.deepEqual(await selection(),{kind:'synthetic'});
    await reload(winner);
    await winner.waitForFunction(()=>avsPlayer.audioKind==='synthetic');

    await winner.keyboard.press('n');
    const fileSaved=winner.waitForResponse(r=>r.url()===endpoint&&r.request().postDataJSON().source?.kind==='file');
    await winner.locator('#upload').setInputFiles(path.join(__dirname,'../assets/audio/neon-128.wav'));
    assert.ok((await fileSaved).ok());
    const returning=await open(await profile());
    await returning.locator('#resume-audio').waitFor({state:'visible'});
    assert.equal(await returning.locator('#capture-notice').textContent(),'neon-128.wav');
    await returning.locator('#resume-audio').click();
    await returning.locator('#personal-audio').waitFor({state:'visible'});
    assert.deepEqual(await returning.evaluate(()=>PutsLocalMusic.list()),[]);
    console.log('Ambient mix, intentional silence and file reselection cross profiles');
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
    await selection(null);
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
