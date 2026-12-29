// ./dev.sh && node tests/reprise-experience-browser.cjs
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:1200,height:760},locale:'en',serviceWorkers:'block'});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const point=async id=>{
   await p.waitForFunction(id=>state.reprise?.actions.some(a=>a.id===id),id);
   return p.evaluate(id=>{
    const v=state.reprise,o=v.actions.find(a=>a.id===id),r=shaderHost.canvas.getBoundingClientRect();
    return [r.left+r.width*(o.x+o.w/2)/v.width,r.top+r.height*(o.y+o.h/2)/v.height];
   },id);
  };
  const click=async id=>p.mouse.click(...await point(id));
  const hover=async id=>p.mouse.move(...await point(id));
  const wait=fn=>p.waitForFunction(fn);
  const capture=async name=>{
   if(process.env.REPRISE_CAPTURES)await p.screenshot({path:process.env.REPRISE_CAPTURES+'/rp-'+name+'.png'});
  };
  await wait(()=>state.reprise?.profile?.complete&&!visualTransition.active);
  assert(await p.evaluate(()=>avsPlayer.currentTrack===PutsTracks['visual-huricane'] &&
    state.reprise.url===new URL(PutsTracks['visual-huricane'].file,location.href).href));
  await wait(()=>state.reprise.doc?.frame?.rows.length>0);
  assert(await p.evaluate(()=>{
   const {profile,doc}=state.reprise,row=doc.frame.rows.at(-1);
   return profile.rows.includes(row)&&row.wave.length===128&&row.wave.some(x=>x!==0)&&
     row.peakHz>0&&row.bands.filter(x=>x>0).length>3;
  }),'the waveform and FFT use the same analyzed PCM frame');
  assert.equal(await p.locator('.reprise-access a[data-action="fftWiki"]').getAttribute('href'),'https://en.wikipedia.org/wiki/Fast_Fourier_transform');
  await click('skipIntro');
  await wait(()=>state.reprise.page==='anatomy'&&state.reprise.actions.some(o=>o.id==='probe'));
  await click('playExample');
  await wait(()=>avsPlayer.canAudition&&!avsPlayer.isMuted);
  assert(await p.evaluate(()=>avsPlayer.sequenceTrack.src===state.reprise.url &&
    avsPlayer.currentTrack===PutsTracks['visual-huricane']));
  await click('chapter0');
  await hover('guide2');
  await wait(()=>state.reprise.preview==='band5'&&state.reprise.insert.rack.settings.band.lo===1000);
  assert(await p.evaluate(()=>!state.reprise.fx.band&&state.reprise.groups.length<=18));
  await click('guide2');
  await wait(()=>state.reprise.zoom&&state.reprise.lens.span<.7&&!state.reprise.insert.rack.settings.band);
  await p.mouse.click(8,140);
  await wait(()=>!state.reprise.zoom&&state.reprise.lens.span===1);
  await click('studio');
  await click('preset1');
  await wait(()=>state.reprise.fx.eq.join(',')==='4,5,3,1,-1,-2,1,3,4,3');
  await click('echo');await wait(()=>state.reprise.fx.echo);await click('lowpass');
  await wait(()=>state.reprise.insert.rack.settings.echo&&state.reprise.insert.rack.settings.lowpass);
  await capture('rack');
  const monitor=mode=>p.waitForFunction(mode=>state.reprise.insert.rack.monitorMode===mode,mode);
  await click('chapter1');
  await wait(()=>!state.reprise.doc.outgoing);
  for(const [i,mode] of ['bass','mid','treble'].entries()){
   await hover('speaker'+i);await monitor(mode);
   await p.waitForFunction(k=>state.reprise.speakerMotion['band'+k].value===1,i);
   assert(await p.evaluate(()=>shaderHost.canvas.style.cursor==='pointer'));
  }
  await p.mouse.move(5,5);await monitor(null);
  assert(await p.evaluate(()=>state.reprise.insert.rack.settings.echo&&state.reprise.insert.rack.settings.eq[0]===4));
  await click('chapter3');await wait(()=>!state.reprise.doc.outgoing);
  await click('listenMono');await monitor('mono');
  await hover('speakerLeft');await monitor('left');
  await hover('speakerRight');await monitor('right');
  await p.mouse.move(5,5);await monitor('mono');
  await click('chapter1');await monitor(null);
  await hover('speaker0');await monitor('bass');
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await monitor(null);
  await click('help');await wait(()=>state.reprise.help);await hover('speaker2');
  assert(await p.evaluate(()=>state.reprise.help&&state.reprise.insert.rack.monitorMode===null));
  await p.keyboard.press('Escape');await wait(()=>!state.reprise.help);

  await click('info');await wait(()=>state.reprise.prepared);
  assert(await p.evaluate(()=>!state.reprise.actions.some(a=>a.id==='sweepLevels')&&state.reprise.trackShape.peak>0));
  await click('qualityDetail');
  await wait(()=>state.reprise.qualityDetail&&state.reprise.actions.some(a=>a.id==='bits1'));
  assert(await p.evaluate(()=>!state.reprise.preview&&!state.reprise.insert.rack.settings.bits));
  await hover('rate1');
  await wait(()=>state.reprise.insert.rack.settings.rate===24000&&state.reprise.fx.rate===0);
  await click('rate1');
  await wait(()=>state.reprise.fx.rate===24000);
  await hover('bits1');
  await wait(()=>state.reprise.preview==='bits1'&&state.reprise.insert.rack.settings.bits===16);
  await p.mouse.move(9,100);
  await wait(()=>!state.reprise.preview&&state.reprise.insert.rack.settings.rate===24000);
  assert(await p.evaluate(()=>state.reprise.insert.rack.settings.echo&&state.reprise.insert.rack.settings.eq[0]===4));
  await capture('quality-detail');
  const sweep = async (id, u) => {
   const [x,y] = await point(id);
   const w = await p.evaluate(id => {
    const v = state.reprise;
    return v.actions.find(a => a.id === id).w * shaderHost.canvas.getBoundingClientRect().width / v.width;
   }, id);
   const prior = await p.evaluate(()=>state.reprise.sweep?.key);
   await p.mouse.move(x + (u-.5)*w, y);
   await p.waitForFunction(key=>state.reprise.sweep?.key!==key,prior);
   await p.waitForFunction(id => state.reprise.sweep?.playing &&
     state.reprise.sweep.key.startsWith(id === 'sweepLevels' ? 'level' : 'sample'), id);
   return p.evaluate(() => state.reprise.sweep);
  };
  const first = await sweep('sweepLevels',.01);
  const last = await sweep('sweepLevels',.99);
  assert(first.hz < last.hz && first.gain < last.gain && last.hz === 440);
  await wait(()=>state.reprise.sweep?.playing===false);
  const high = await sweep('sweepSamples',.25);
  await wait(()=>state.reprise.sweep?.hz>400);
  await sweep('sweepSamples',.6);
  await wait(()=>state.reprise.sweep?.hz<260);
  assert.equal(high.gain,await p.evaluate(()=>state.reprise.sweep.gain));
  await p.mouse.move(9,100);
  await wait(()=>!state.reprise.sweep);
  assert(await p.evaluate(()=>state.reprise.insert.rack.settings.rate===24000&&state.reprise.insert.rack.settings.echo));
  await click('reset');await wait(()=>!state.reprise.insert.rack.settings.active);await click('chapter4');
  await p.evaluate(()=>{
   const original=avsRhythm.update.bind(avsRhythm);
   window.testBpm=120;window.testTrend='unknown';window.testPhase=.8;
   avsRhythm.update=a=>({...original(a),beatPhase:window.testPhase,bpm:window.testBpm,confidence:1,sampleCount:300,trendReady:testTrend!=='unknown',direction:testTrend});
   state.reprise.tempoLock={};state.reprise.beatTrace=null;
  });
  await wait(()=>state.reprise.tempoLock.fixed===120);
  await wait(()=>state.reprise.tempoDirection==='unknown'&&state.reprise.tempoImage?.height===36);
  assert.equal(await p.evaluate(()=>state.reprise.beatTrace.beats.length),0);
  await p.evaluate(()=>window.testPhase=.03);
  await wait(()=>state.reprise.beatTrace.beats.length===1);
  const firstBeat=await p.evaluate(()=>state.reprise.beatTrace.beats[0]);
  await p.evaluate(()=>{window.testBpm=127;window.testTrend='accelerating';});
  await wait(()=>state.reprise.tempoLock.dwell>.35&&state.reprise.tempoDirection==='accelerating');
  await p.evaluate(()=>window.testBpm=120);
  await wait(()=>state.reprise.tempoLock.candidate==null&&state.reprise.tempoLock.fixed===120);
  await p.evaluate(()=>window.testBpm=135);
  await wait(()=>state.reprise.tempoLock.dwell>1.3);
  await capture('candidate');
  await wait(()=>state.reprise.tempoLock.fixed===135&&!state.reprise.tempoLock.candidate);
  await p.evaluate(()=>window.testTrend='decelerating');
  await wait(()=>state.reprise.tempoDirection==='decelerating');
  assert.deepEqual(await p.evaluate(()=>state.reprise.beatTrace.beats),[firstBeat]);
  await p.evaluate(()=>window.testPhase=.94);
  await wait(()=>state.reprise.beatTrace.phase===.94);
  await p.evaluate(()=>window.testPhase=.02);
  await wait(()=>state.reprise.beatTrace.beats.length===2);
  for(const n of [0,1,2,3,4]){await capture('fixed'+n);await p.waitForTimeout(160);}
  assert.equal(await p.locator('#error').textContent(),'');
  assert.deepEqual(errors,[]);
  console.log('OK · hover restoration, zoom, EQ, effects, quality selection, tempo handoff');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
