// ./dev.sh && node tests/reprise-experience-browser.cjs
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:1200,height:760},hasTouch:true,locale:'en',serviceWorkers:'block'});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   localStorage.setItem('putsputs-analytics','no');
   // An automatic frame-rate notice can cover the Back button in headless Chrome.
   localStorage.setItem('putsputs-quality-notices','off');
  });
  await p.route('**/__putsputs__/audio',route=>route.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const point=async (id,u=.5,t=.5)=>{
   await p.waitForFunction(id=>state.reprise?.actions.some(a=>a.id===id),id);
   return p.evaluate(({id,u,t})=>{
    const v=state.reprise,o=v.actions.find(a=>a.id===id),r=shaderHost.canvas.getBoundingClientRect();
    return [r.left+r.width*(o.x+o.w*u)/v.width,r.top+r.height*(o.y+o.h*t)/v.height];
   },{id,u,t});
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
  assert(await p.evaluate(()=>state.reprise.doc.still?.rows.length&&
    state.reprise.actions.some(o=>o.id==='playExample')&&
    !state.reprise.actions.some(o=>o.id==='skipIntro'||o.id==='introBars')),
    'before playback the actual demo is already visible and the only primary action is listening');
  // A trusted first gesture unlocks the local player. Use the mirrored
  // controls here to inspect both layouts before that gesture.
  const silentTab=id=>p.locator('.reprise-access [data-action="'+id+'"]').evaluate(el=>el.click());
  await silentTab('chapter0');await wait(()=>state.reprise.actions.some(o=>o.id==='probe'));
  assert(await p.evaluate(()=>!avsPlayer.isPlaying&&state.reprise.actions.some(o=>o.id==='playExample')));
  await silentTab('intro');await wait(()=>state.reprise.actions.some(o=>o.id==='introRidge'));
  await click('playExample');
  await wait(()=>avsPlayer.isPlaying&&state.reprise.actions.some(o=>o.id==='introBand0'));
  const initial=await p.evaluate(()=>outputGain.gain.value);
  await p.waitForTimeout(450);
  assert(await p.evaluate(start=>outputGain.gain.value>start,initial),'audio fades in after playback starts');
  await wait(()=>state.reprise.doc?.frame?.rows.length>0);
  assert(await p.evaluate(()=>{
   const {profile,doc}=state.reprise,row=doc.frame.rows.at(-1);
   return profile.rows.includes(row)&&row.wave.length===128&&row.wave.some(x=>x!==0)&&
     row.peakHz>0&&row.bands.filter(x=>x>0).length>3;
  }),'the waveform and FFT use the same analyzed PCM frame');
  assert.equal(await p.locator('.reprise-access a[href*="wikipedia.org"]').count(),0,'FFT uses the in-app guide only');
  const monitor=mode=>p.waitForFunction(mode=>state.reprise.insert?.rack.monitorMode===mode,mode);
  const modes=['bass','mid','treble'];
  const fft=await p.evaluate(modes=>{
   const v=state.reprise,r=shaderHost.canvas.getBoundingClientRect();
   const rows=modes.map(id=>v.guide.targets.find(o=>o.id===id));
   const xy=(x,y)=>[r.left+r.width*x/v.width,r.top+r.height*y/v.height];
   const title=v.guide.targets.find(o=>o.id==='fft'),ridge=v.actions.find(o=>o.id==='introRidge');
   const groups=v.groups.map(({from,to})=>({
    from,to,xy:xy(ridge.x+ridge.w*(.028+.83*(from+to)/(2*RepriseProfile.B)),ridge.y+ridge.h*.935)
   }));
   return {title:xy(title.x+title.w/2,title.y),groups,ridge:xy(ridge.x+ridge.w*.45,ridge.y+ridge.h*.85),
    rows:rows.map(({x,y,w},i)=>{
     const lane=v.actions.find(a=>a.id==='introBand'+i);
     return {label:xy(x+w/2,y),wave:xy(lane.x+lane.w*.65,y),height:lane.h/ridge.h};
    })};
  },modes);
  assert(fft.rows.every(row=>Math.abs(row.height-1/3)<.001),'the three components occupy the full FFT');
  await p.mouse.move(...fft.title);await wait(()=>state.reprise.guide.box?.id==='fft');
  for(const part of ['label','wave'])for(const [i,mode] of modes.entries()){
   await p.mouse.move(...fft.rows[i][part]);await monitor(mode);
   if(part==='label'){
    await p.waitForFunction(id=>state.reprise.guide.box?.id===id,mode);
    assert(await p.evaluate(()=>{
     const {guide}=state.reprise;
     return guide.box.x+guide.box.w<guide.targets.find(o=>o.id==='bass').x;
    }),'the definition leaves all FFT rows available');
   }
  }
  const hearBin=async(xy,id,from)=>{
   await p.mouse.move(...xy);
   await p.waitForFunction(({id,from})=>{
    const v=state.reprise,b=v.hoverBin,rack=v.insert?.rack,band=rack?.settings.band;
    return b?.id===id&&(from==null||from===b.from)&&rack.monitorMode===null&&
     band?.lo===RepriseProfile.freq(b.from)&&band.hi===RepriseProfile.freq(b.to)&&
     v.readout.startsWith(Math.round(band.lo)+'–'+Math.round(band.hi)+' Hz');
   },{id,from});
  };
  for(const {from,xy} of fft.groups)await hearBin(xy,'introRidge',from);
  await hearBin(fft.ridge,'introRidge');
  await p.mouse.move(5,5);await wait(()=>!state.reprise.insert.rack.settings.band);
  assert(await p.evaluate(()=>!state.reprise.fx.band&&avsPlayer.isPlaying));
  await click('introBand0');await p.mouse.move(5,5);await monitor('bass');
  await wait(()=>state.reprise.waveComparison?.mode==='bass'&&state.reprise.introLight.amount===1);
  assert(await p.evaluate(()=>{
   const v=state.reprise,trace=v.introTrace;
   for(const key of ['source','filtered']){
    const pair=v.waveComparison[key],out=trace[key];
    if(out.length!==128)return false;
    for(let i=0;i<out.length;i++){
     let peak=0;
     for(let j=i*8;j<i*8+8;j++)for(const ch of pair)if(Math.abs(ch[j])>Math.abs(peak))peak=ch[j];
     if(out[i]!==peak)return false;
    }
   }
   return v.introLight.mask[3]===1&&v.introLight.mask.at(-1)===0;
  }),'one signed peak trace for both channels, and only the chosen region is lit');
  await hearBin(fft.groups.at(-1).xy,'introRidge');
  await wait(()=>state.reprise.waveComparison?.band?.lo===state.reprise.hoverBin?.lo);
  await p.mouse.move(5,5);await monitor('bass');
  // Dragging is an audition. A tap is a persistent choice.
  const session=await p.context().newCDPSession(p);
  const touch=(type,xy)=>session.send('Input.dispatchTouchEvent',{
   type,touchPoints:xy?[{x:xy[0],y:xy[1]}]:[]
  });
  await touch('touchStart',await point('introRidge',.22,.935));
  await touch('touchMove',await point('introRidge',.78,.935));
  await wait(()=>state.reprise.hoverBin?.id==='introRidge'&&state.reprise.waveComparison?.band);
  await touch('touchEnd');await monitor('bass');
  await p.touchscreen.tap(...await point('introClear'));await monitor(null);
  assert(await p.evaluate(()=>!state.reprise.introPin));
  await wait(()=>state.reprise.introLight.amount>0&&state.reprise.introLight.amount<1);
  await wait(()=>state.reprise.introLight.amount===0&&!state.reprise.waveComparison);
  await p.locator('.reprise-access [data-action="introRidge"]').press('ArrowRight');
  await wait(()=>state.reprise.introKey&&state.reprise.waveComparison?.band);
  await p.keyboard.press('Escape');await wait(()=>!state.reprise.introKey&&!state.reprise.preview);
  await click('chapter0');
  await wait(()=>state.reprise.page==='anatomy'&&state.reprise.actions.some(o=>o.id==='probe'));
  assert(await p.evaluate(()=>avsPlayer.sequenceTrack.src===state.reprise.url &&
    avsPlayer.currentTrack===PutsTracks['visual-huricane']));
  await click('chapter0');
  await hearBin(await point('summaryProbe'),'summaryProbe');
  await hearBin(await point('probe',.5,.86),'probe');
  await wait(()=>state.reprise.probe.lo===state.reprise.insert.rack.settings.band.lo);
  await p.mouse.move(...await point('probe',.5,.04));
  await wait(()=>!state.reprise.insert.rack.settings.band);
  await hover('guide2');
  await wait(()=>state.reprise.preview==='band5'&&state.reprise.insert.rack.settings.band.lo===1000);
  assert(await p.evaluate(()=>!state.reprise.fx.band&&state.reprise.groups.length<=18));
  await click('guide2');
  await wait(()=>state.reprise.zoom&&state.reprise.lens.span<.7&&!state.reprise.insert.rack.settings.band);
  await hearBin(await point('summaryProbe'),'summaryProbe');
  await p.mouse.move(5,5);
  await wait(()=>state.reprise.zoom&&state.reprise.band===5&&!state.reprise.insert.rack.settings.band);
  await p.mouse.click(8,140);
  await wait(()=>!state.reprise.zoom&&state.reprise.lens.span===1);
  await click('summaryProbe');await wait(()=>state.reprise.probe?.locked);
  await click('isolate');await wait(()=>state.reprise.fx.band);
  const pinned=await p.evaluate(()=>state.reprise.fx.band.lo);
  await hearBin(await point('summaryProbe',.85),'summaryProbe');
  assert(await p.evaluate(lo=>state.reprise.insert.rack.settings.band.lo!==lo&&state.reprise.fx.band.lo===lo,pinned));
  await p.mouse.move(5,5);
  await p.waitForFunction(lo=>state.reprise.insert.rack.settings.band?.lo===lo,pinned);
  await click('help');await wait(()=>state.reprise.help);
  assert(await p.evaluate(lo=>state.reprise.probe.locked&&state.reprise.zoom&&
    state.reprise.fx.band.lo===lo&&state.reprise.insert.rack.settings.band.lo===lo,pinned),
    'Help leaves a pinned band and zoom intact');
  await p.keyboard.press('Escape');await wait(()=>!state.reprise.help);
  await click('releaseProbe');
  await wait(()=>!state.reprise.zoom&&!state.reprise.fx.band&&!state.reprise.actions.some(o=>o.id==='restore'));
  await click('studio');
  await click('preset1');
  await wait(()=>state.reprise.fx.eq.join(',')==='4,5,3,1,-1,-2,1,3,4,3');
  await click('studioPane');
  await click('echo');await wait(()=>state.reprise.fx.echo);await click('lowpass');
  await wait(()=>state.reprise.insert.rack.settings.echo&&state.reprise.insert.rack.settings.lowpass);
  await capture('rack');
  await click('intro');await wait(()=>state.reprise.page==='intro');
  await p.mouse.move(...fft.rows[1].wave);await monitor('mid');
  await hearBin(fft.groups.at(-1).xy,'introRidge');
  assert(await p.evaluate(()=>state.reprise.fx.echo&&!state.reprise.insert.rack.settings.echo));
  await p.mouse.move(5,5);await wait(()=>!state.reprise.insert.rack.settings.band);
  assert(await p.evaluate(()=>state.reprise.insert.rack.settings.echo&&state.reprise.insert.rack.settings.eq[0]===4));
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
  await touch('touchStart',await point('speakerRight'));
  await touch('touchMove',await point('speakerLeft'));await monitor('left');
  await touch('touchEnd');await monitor('mono');
  // Inspect every available frame while the demo naturally wraps. Do
  // not seek directly into the last FLAC block in Chromium.
  await p.locator('.reprise-access [data-action="listenMono"]').focus();
  await p.evaluate(()=>{avsPlayer.sequenceTrack.currentTime=57.3;});
  await wait(()=>avsPlayer.playbackTime>60.5);
  const continuous=await p.evaluate(async()=>{
   const v=state.reprise,rack=v.insert.rack,control=document.activeElement,begin=performance.now();
   while(performance.now()-begin<2500){
    await new Promise(requestAnimationFrame);
    if(rack.monitorMode!=='mono'||v.monitor!=='mono'||!v.doc.frame||v.doc.frame.seconds<4.8||
       !control.isConnected||control!==document.activeElement)return false;
    if(avsPlayer.playbackTime>.2&&avsPlayer.playbackTime<1)return true;
   }
   return false;
  });
  assert(continuous,'loop retains the full measured history, active monitor and native keyboard focus');
  await click('chapter1');await monitor(null);
  await hover('speaker0');await monitor('bass');
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await monitor(null);
  await click('help');await wait(()=>state.reprise.help);await hover('speaker2');
  assert(await p.evaluate(()=>state.reprise.help&&state.reprise.insert.rack.monitorMode===null));
  await p.keyboard.press('Escape');await wait(()=>!state.reprise.help);

  await click('info');await wait(()=>state.reprise.prepared);
  assert(await p.evaluate(()=>!state.reprise.actions.some(a=>a.id==='sweepLevels')&&state.reprise.trackShape.peak>0));
  await wait(()=>state.reprise.actions.some(a=>a.id==='toneLens'));
  assert(await p.evaluate(()=>{
   const v=state.reprise,lens=v.actions.find(a=>a.id==='toneLens');
   return lens.label==='Signal magnifier'&&lens.w>v.width*.9&&v.toneLens.extent===30;
  }),'the lens spans the full waveform in the quality overview');
  // Hover alone must not leave playback. Cross a ruler boundary while
  // the pointer is still over the middle of the waveform.
  const follows=()=>{
   const {toneLens:l,renderedTime}=state.reprise;
   return !l.locked&&Math.abs(l.origin+l.seconds-renderedTime)<.005;
  };
  await hover('toneLens');
  await p.evaluate(()=>{avsPlayer.sequenceTrack.currentTime=29.6;});
  await wait(()=>state.reprise.renderedTime>=29.6&&state.reprise.toneLens.origin===0);
  assert(await p.evaluate(follows),'lens follows the track under a stationary pointer');
  await wait(()=>state.reprise.renderedTime>30&&state.reprise.toneLens.origin===30);
  assert(await p.evaluate(follows),'lens follows playback across the 30-second boundary');
  await click('toneLens');
  await wait(()=>state.reprise.qualityDetail&&state.reprise.toneLens.locked&&state.reprise.actions.some(a=>a.id==='releaseLens'));
  assert(await p.evaluate(()=>Math.abs(state.reprise.toneLens.seconds-15)<.1));
  await p.evaluate(()=>avsPlayer.toggle());
  await wait(()=>avsPlayer.visualPaused);
  await p.evaluate(()=>{avsPlayer.sequenceTrack.currentTime=8.25;});
  await wait(()=>Math.abs(state.reprise.renderedTime-8.25)<.01);
  assert(await p.evaluate(()=>state.reprise.toneLens.origin===30&&Math.abs(state.reprise.toneLens.seconds-15)<.1),
   'an explicitly pinned point survives a paused seek');
  await click('releaseLens');await wait(follows);
  await p.evaluate(()=>{avsPlayer.sequenceTrack.currentTime=35.125;});
  await wait(()=>Math.abs(state.reprise.renderedTime-35.125)<.01);
  assert(await p.evaluate(follows),'an unpinned lens follows a paused seek immediately');
  await p.evaluate(()=>avsPlayer.toggle());
  await wait(()=>!avsPlayer.visualPaused&&avsPlayer.playbackTime>35.25);
  await click('qualityBack');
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
  // The endpoint checks below need a known waveform, independent of the playhead.
  await click('exampleHz3');await wait(()=>state.reprise.readout?.includes('Example · 3 kHz'));
  assert(await p.evaluate(follows),'example tones leave the track lens on the transport');
  assert.deepEqual(await p.locator('.reprise-access [data-action^="exampleHz"]').allTextContents(),
   ['Track','Example · 1 kHz','Example · 2 kHz','Example · 3 kHz']);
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
  await wait(()=>state.reprise.tempoDirection==='unknown'&&state.reprise.tempoImage?.height>288);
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

  await click('stats');await click('stat5');
  await wait(()=>state.reprise.reveal?.index===5);
  const ringStart=await p.evaluate(()=>state.reprise.reveal.born);
  await click('stat7');await wait(()=>state.reprise.reveal.index===7);
  assert.equal(await p.evaluate(()=>state.reprise.reveal.born),ringStart,
   'switching energy bands keeps the same ring and time scale');
  await click('window30');
  await wait(()=>state.reprise.reveal.mode==='30');
  assert(await p.evaluate(t=>state.reprise.reveal.born>t&&state.reprise.stat===7,ringStart),
   'a new window refreshes the graph without losing the selected band');

  await p.evaluate(()=>{document.getElementById('reduce-stage-motion').checked=true;});
  await click('info');await click('qualityDetail');
  await wait(()=>state.reprise.qualityDetail&&state.reprise.actions.some(a=>a.id==='exampleHz0'));
  assert(await p.evaluate(()=>!state.reprise.fade&&!state.reprise.exampleKhz),
   'reopening details starts on the recording and respects reduced motion');
  assert(await p.evaluate(follows));
  await p.locator('#reprise-toggle').press('Enter');
  await wait(()=>state.reprise.controls==='shown');
  await p.setViewportSize({width:568,height:320});
  await wait(()=>state.reprise?.width===568&&state.reprise.actions.some(a=>a.id==='toneLens'&&a.h>=10));
  assert(await p.evaluate(follows),'the lens remains visible in landscape with the player open');
  assert.equal(await p.locator('#error').textContent(),'');
  assert.deepEqual(errors,[]);
  console.log('OK · hover restoration, zoom, EQ, effects, quality selection, tempo handoff');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
