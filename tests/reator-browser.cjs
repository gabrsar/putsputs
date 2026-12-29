// ./dev.sh && node tests/reator-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const base='http://localhost:7777/',key='file:presets/reator.js';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},locale:'pt-BR'});
  const errors=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('reator'))errors.push(r.url());});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
  async function ready(model){
   await page.waitForFunction(m=>typeof state!=='undefined'&&state.unit?.model===m&&
    PresetSettings.model===m&&!visualTransition.active,model);
   assert.equal(await page.inputValue('#preset'),key);
   assert.equal(new URL(page.url()).searchParams.get('reator-model'),String(model));
   assert.equal(await page.textContent('#error'),'');
  }
  const kept=[1,3,4,9,11,12,14,15],all=[0,...kept];
  const shared='&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337';
  await page.goto(base+'?preset=reator'+shared,{waitUntil:'domcontentloaded'});
  await ready(0);
  for(const m of [2,5,19,25,...all]){
   await page.goto(base+'?preset=reator&reator-model='+m+shared,{waitUntil:'domcontentloaded'});
   await ready(all.includes(m)?m:1);
  }
  const catalog=await page.evaluate(key=>PresetSettings.cardVariants(key,true).map(v=>v.model),key);
  assert.deepEqual(catalog,all);
  const summary=page.locator('.model-summary[aria-controls=quick-model]');
  const variants=page.locator('#quick-model .variant-choice');
  await summary.click();
  assert.deepEqual(await variants.evaluateAll(list=>list.map(b=>b.ariaLabel)),[
   'Rhythm','OSC Reactor','Ruptura','Leitura hexadecimal','Triangulação','Fase estéreo','Frequências em fuga',
   'Colisor de partículas','Espectrômetro de massa']);
  assert(await variants.evaluateAll(list=>list.every(b=>b.querySelector('span').offsetWidth)));
  await page.locator('#quick-model [aria-label="Leitura hexadecimal"]').hover();
  await page.waitForTimeout(320);await ready(15);
  await page.locator('#quick-model [aria-label="OSC Reactor"]').click();await ready(1);
  await page.click('#variant-prev');await ready(0);
  await page.click('#variant-prev');await ready(15);
  for(const m of [...all,0]){
   await page.keyboard.press('ArrowDown');await ready(m);
   assert.equal(new URL(page.url()).searchParams.get('preset-seed'),'1337');
  }
  await page.keyboard.press('ArrowUp');await ready(15);
  await summary.click();
  await page.locator('#quick-model [aria-label="Leitura hexadecimal"]').click();await ready(4);
  await page.reload({waitUntil:'domcontentloaded'});await ready(4);
  const pick=label=>page.locator('#model-picker button[aria-label="'+label+'"]').evaluate(el=>el.click());
  for(const [width,height] of [[390,844],[844,390],[680,680],[1280,720]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(r=>Math.abs(state.base.width/state.base.height-r)<.02,width/height);
  }
  await pick('OSC Reactor');await pick('Triangulação');await pick('Ruptura');await ready(3);
  await page.waitForFunction(()=>state.unit.clock>0&&document.querySelectorAll('#stage canvas.direct-webgl-stage').length===1);
  await page.evaluate(()=>$('library-toggle').click());
  await page.fill('#preset-search','reator');
  await page.locator('.preset-card[data-preset="'+key+'"] .has-preview').first().waitFor();
  await page.keyboard.press('Escape');
  const checks=await page.evaluate(async({key,kept})=>{
   const source=await presetLibrary.getCode(key);
   const render=new Function('p','a','s',source);
   const canvas=document.createElement('canvas');canvas.width=320;canvas.height=180;
   const p={width:320,height:180,drawingContext:canvas.getContext('2d',{willReadFrequently:true})};
   const checks={},images=new Set();
   for(const model of kept){
    const s={},frame={presetParams:{model,reactorGain:1},dt:1/30,analysisDt:1/30,
     spectrum:new Float32Array(512),binHz:40,level:0,bass:0,mid:0,treble:0,rhythm:{onset:0}};
    function step(n=1,state=s){for(let i=0;i<n;i++)render(p,frame,state);return state.unit;}
    const unit=step(2),empty=canvas.toDataURL();
    checks['idle'+model]=!unit.waves.length&&unit.heat===0&&unit.clock===0;
    frame.level=.2;frame.bass=.47;frame.spectrum[3]=.69;
    step(5);
    const live=canvas.toDataURL();images.add(live);
    checks['hit'+model]=unit.heat>.2&&unit.waves.length===1&&live!==empty&&unit.envelope[0]>unit.envelope[2];
    const time=unit.t,clock=unit.clock,head=unit.head;
    frame.dt=frame.analysisDt=0;step(3);
    checks['paused'+model]=unit.clock===clock&&unit.t===time&&unit.head===head;
    // A cut rewrites only the tip of each trace, leaving its previous shape downstream.
    frame.dt=frame.analysisDt=1/30;unit.director=2.64;unit.fire=-2;frame.rhythm.onset=.98;
    const oldSample=unit.lines[0][head];step();
    checks['cut'+model]=unit.mode===1&&unit.shot===1&&oldSample!==0&&unit.lines[0][head]===oldSample;
    frame.rhythm.onset=0;
    frame.dt=frame.analysisDt=1/30;frame.bass=0;frame.treble=.61;
    frame.spectrum.fill(0);frame.spectrum[230]=.88;step(12);
    checks['release'+model]=unit.t>time&&unit.envelope[2]>unit.envelope[0];
    const low={},high={};
    frame.presetParams.reactorGain=.25;step(5,low);
    frame.presetParams.reactorGain=2.5;frame.reducedMotion=true;step(5,high);
    checks['gain'+model]=high.unit.level>low.unit.level&&high.unit.rms===low.unit.rms;
    checks['reduced'+model]=high.unit.clock<low.unit.clock;
    low.dispose();high.dispose();
    frame.level=frame.treble=0;frame.spectrum.fill(0);frame.dt=frame.analysisDt=.1;step(44);
    checks['rest'+model]=unit.waves.length===0&&unit.heat<.002&&unit.lines.every(row=>row.every(x=>Math.abs(x)<.06));
    // A full display FFT still needs independent reactions to the linear band magnitudes.
    frame.detailMagnitude=new Float32Array(1024);frame.detailBinHz=20;
    frame.spectrum.fill(.97);frame.level=.34;frame.detailMagnitude[4]=.24;step(4);
    const first=unit.envelope[0];frame.detailMagnitude.fill(0);frame.detailMagnitude[312]=.09;step(5);
    checks['dynamics'+model]=first>.4&&unit.envelope[0]<.07&&unit.envelope[2]>.22;
    for(let i=0;i<3;i++){
     unit.director=5.26;unit.fire=-2;frame.rhythm.onset=.95;step();
     if(unit.scene!==model-1)throw Error('Unexpected display change');
    }
    s.dispose();checks['dispose'+model]=!s.base&&!s.unit;
   }
   checks.distinct=images.size===kept.length;
   // Drive each tick with the same input in repeatable 100 ms slots.
   const s={},fft=new Float32Array(512);
   const frame={presetParams:{model:4},dt:.1,analysisDt:.1,spectrum:fft,binHz:25,seed:1337,rhythm:{onset:0},level:0};
   const tick=(level,attack=0,slot=4,run=s)=>{
    fft.fill(0);fft[slot]=level;frame.level=.41*level;frame.rhythm.onset=attack;
    render(p,frame,run);return run.unit.mem;
   };
   for(let i=0;i<90;i++)tick(i<12?0:.34);
   checks.steady=s.unit.mem.registry.length===0;
   // A predicted tempo may coast over a held note. It must not invent motifs.
   frame.rhythm.phaseConfidence=.8;
   for(let i=0;i<35;i++){frame.rhythm.beatPulse=i%5?0:1;tick(.34);}
   checks.coasting=s.unit.mem.registry.length===0;
   frame.rhythm.beatPulse=0;
   const format=new Function('p','a','s',source+'\nreturn [0,1,2].map(i=>digits(166,i));');
   checks.format=format(p,frame,s).join('/')==='A6/10100110/166';
   const sets=new Set();
   for(let i=0;i<8;i++){
    frame.presetParams.reactorRail=i+1;
    frame.stereo={available:true,left:{spectrum:fft},right:{spectrum:fft}};
    tick(.44);sets.add(s.unit.rail);
   }
   checks.rails=sets.size===8;
   const before=s.glass.toDataURL();
   frame.presetParams.model=9;tick(.45);
   const other=s.glass.toDataURL();frame.presetParams.model=4;tick(.45);
   checks.glass=before!==other&&before===s.glass.toDataURL();
   // A collision retains its tracks, even while the bands and shot change.
   frame.presetParams={model:14};frame.stereo={available:false};
   tick(.62,1,3);const tracks=s.unit.waves.at(-1).tracks;
   const path=tracks[0].points.slice();tick(.54,0,213);
   checks.collider=tracks.length>8&&path.every((n,i)=>n===tracks[0].points[i]);
   // A peak has to wait for the arc to reach its slot. A high band arrives first.
   frame.presetParams.model=15;tick(.73,1,270);
   const ions=s.unit.sector;
   checks.inFlight=ions.cloud.length>0&&ions.peaks.every(x=>x===0);
   const first=ions.cloud[0];
   checks.slower=first.duration>.37;
   for(let i=0;i<3;i++)tick(0);
   checks.pending=!first.hit;
   for(let i=0;i<12&&!first.hit;i++)tick(0);
   checks.arrival=first.hit&&ions.peaks[first.i]>0;
   frame.presetParams.model=3;
   checks.tunnel=[[320,180],[180,320],[320,180]].map(([width,height])=>{
    p.width=canvas.width=width;p.height=canvas.height=height;
    tick(.7,.99);
    const tunnel=s.unit.tunnel;
    return tunnel.width>0&&tunnel.height>0&&Math.abs(tunnel.width/tunnel.height-width/height)<.02;
   }).every(Boolean);
   frame.presetParams.model=11;
   const left=Float32Array.from({length:1024},(_,i)=>.82*Math.sin(.027*i));
   const right=left.map((_,i)=>.87*Math.cos(.027*i));
   const hot=new Float32Array(1024).fill(1);
   frame.stereo={available:true,left:{waveform:left,spectrum:hot},right:{waveform:right,spectrum:hot}};
   for(let i=0;i<10;i++)tick(.83,.27);
   const scope=s.unit.phaseScope,rail=s.unit.phaseBands;
   checks.headroom=rail.every(n=>n>0&&n<.93)&&scope.traces.length<=6&&scope.traces.every(q=>q.samples.every(n=>Math.abs(n*q.gain)<=.9));
   frame.presetParams.model=12;tick(.68,.97);
   const drift=s.unit.drift;
   checks.liveSpectrum=drift.n===1&&drift.rows[0].amp>0;
   for(let i=0;i<132;i++)tick(.6,0,40+i%24);
   checks.history=drift.n===112&&drift.rows[0].id===drift.id-111;
   const grid=[.95,.075,.38,.018,.63,.035,.052,.012];
   const play=(i,change=false)=>tick(grid[i%8],i%8===0||i%8===4?.93:0,change?201:i%8===4?37:4);
   frame.presetParams.model=4;
   for(let i=0;i<16;i++)play(i);
   const m=s.unit.mem;
   checks.lock=m.pid>0&&m.marks.length>0;
   const pid=m.pid,ids=new Set();
   for(let i=0;i<8;i++){if(i===4)tick(0);else play(i);if(m.pid)ids.add(m.pid);}
   checks.miss=m.marks.some(x=>x.result===-1)&&m.lastMiss>0;
   checks.sticky=!!pid&&ids.has(pid);
   const marker=m.rows[3],stored=Array.from(marker.bytes).join();
   for(let i=0;i<20;i++)tick(0);
   checks.releaseLock=!m.pid;
   checks.immutable=Array.from(marker.bytes).join()===stored;
   const bases=new Set();
   for(let i=0;i<80;i++){play(i,true);bases.add(m.base);}
   checks.bases=bases.size===1&&bases.has(0);
   const peek={},peekTick=(level,attack=0)=>tick(level,attack,4,peek);
   const memory=peekTick(.12),initialCrash=memory.crash;
   const restPeek=n=>{for(let i=0;i<n;i++)peekTick(.12);};
   const peak=()=>{restPeek(2);peekTick(1,1);};
   checks.noEarlyCrash=memory.crashCount===0;
   checks.crash=true;
   for(let trio=1;trio<=11;trio++){
    restPeek(55);
    const previousCrash=memory.crash;
    peak();peak();
    checks.noEarlyCrash&&=memory.crashCount===trio-1&&memory.crash===previousCrash;
    peak();
    checks.crash&&=memory.crashCount===trio&&memory.crash===(trio===10?peek.unit.t:previousCrash);
    if(trio===1){
     peak();peak();peak();
     checks.crashCooldown=memory.crashCount===1&&memory.crash===initialCrash;
    }
    if(trio===10){
     const crash=memory.crash;
     restPeek(45);
     checks.latched=peek.unit.latchedW>0&&memory.resetPending;
     restPeek(10);
     checks.reboot=!memory.resetPending&&memory.total<6&&!peek.unit.latchedW;
     for(let i=0;i<12;i++)peekTick(1,i%3===0?1:0);
     checks.heldNoCrash=memory.crash===crash&&memory.crashCount===10;
    }
   }
   peek.dispose();
   const focus=m.focus;frame.dt=frame.analysisDt=0;const total=m.total,base=m.base;
   tick(1);checks.freeze=m.focus===focus&&total===m.total&&base===m.base;
   // Spaced attacks offer faults between cuts. Every tenth eligible attack stamps the fault.
   const osc={},oscTick=(level,attack=0)=>tick(level,attack,4,osc);
   frame.presetParams={model:1};frame.dt=frame.analysisDt=.1;
   oscTick(0);
   const oscillator=osc.unit;
   let opportunities=0,lastOpportunity=-Infinity;
   checks.faultCadence=oscillator.faultCount===0;
   for(let i=0;opportunities<21&&i<100;i++){
    const fault=oscillator.fault;
    for(let j=0;j<3;j++)oscTick(0);
    oscTick(1,1);
    const now=oscillator.t;
    const eligible=now-oscillator.edit>.28&&now-oscillator.cut>.34&&now-lastOpportunity>.91;
    if(eligible){opportunities++;lastOpportunity=now;}
    const triggersFault=eligible&&opportunities%10===0;
    checks.faultCadence&&=oscillator.faultCount===opportunities&&oscillator.fault===(triggersFault?now:fault);
    if(triggersFault&&opportunities===10){
     // Only the projected frame repeats. The music history must keep advancing.
     const stuck=canvas.toDataURL(),head=oscillator.head;
     frame.dt=frame.analysisDt=1/30;
     oscTick(.38);oscTick(.48);
     checks.frameLoss=canvas.toDataURL()===stuck&&oscillator.head!==head;
     for(let j=0;j<6;j++)oscTick(.38);
     const line=canvas.toDataURL();
     for(let j=0;j<15;j++)oscTick(.43);
     checks.signalReturn=line!==stuck&&canvas.toDataURL()!==line&&oscillator.t-now>.72;
     frame.dt=frame.analysisDt=.1;
    }
   }
   checks.faultCadence&&=opportunities===21;
   for(let i=0;i<12;i++)oscTick(0);
   const fault=oscillator.fault,time=oscillator.t,count=oscillator.faultCount;
   frame.dt=frame.analysisDt=0;oscTick(1,1);
   checks.pausedFault=oscillator.t===time&&oscillator.fault===fault&&oscillator.faultCount===count;
   frame.dt=frame.analysisDt=.1;frame.reducedMotion=true;
   for(let i=0;i<32;i++)oscTick(i%4?0:1,i%4?0:1);
   checks.reducedFault=oscillator.t>time&&oscillator.fault===fault&&oscillator.faultCount===count;
   frame.reducedMotion=false;
   osc.dispose();
   // The same audio history runs throughout a Rhythm reel, with a cut every third cue.
   frame.presetParams={model:0};frame.dt=frame.analysisDt=.1;
   frame.rhythm={confidence:.92,bpm:130};
   for(let i=0;i<40;i++)tick(0,1);
   const director=s.unit;
   checks.quietReel=director.take===0&&director.cue===0;
   const effects=director.effects,leads=new Set();
   checks.quietEffects=effects.time===0&&effects.peakAt===-100;
   checks.effectLevels=true;checks.effectClock=true;checks.effectPeaks=true;
   let stillImpact=false,lightImpact=false,strongImpact=false;
   let effectTime=effects.time,peakAt=effects.peakAt;
   const visits=new Set([1]),stocks=new Set(),views=new Set();
   const plates=new Map([[1,s.glass]]);
   let cue=0,take=0,lastCut=director.t,shortest=Infinity;
   for(let i=0;take<16&&i<810;i++){
    const accent=i%4===0;
    tick(accent?.96:.25,accent?.97:0,accent?7:132);
    const {time,lead,levels,peakAt:latestPeak}=director.effects;
    checks.effectClock&&=Math.abs(time-effectTime-.1)<1e-6;
    effectTime=time;
    checks.effectLevels&&=typeof lead==='string'&&lead.length>0
     &&levels.length===6&&Array.from(levels).every(value=>Number.isFinite(value)&&value>=0&&value<=1);
    leads.add(lead);
    const impact=levels[0];
    stillImpact||=lead==='rest'&&levels.every(n=>n===0);
    lightImpact||=director.effects.beats>=director.effects.fade&&impact>0&&impact<.30;
    strongImpact||=impact>.48;
    if(latestPeak!==peakAt){
     checks.effectPeaks&&=latestPeak>=0&&latestPeak<=time&&latestPeak-peakAt>=18-1e-6;
     peakAt=latestPeak;
    }
    if(director.cue<cue||director.cue>cue+1||director.take!==Math.floor(director.cue/3)){
     throw Error(`Invalid Rhythm cadence at cue ${director.cue}, take ${director.take}`);
    }
    cue=director.cue;
    if(take===director.take)continue;
    shortest=Math.min(shortest,director.t-lastCut);lastCut=director.t;
    take=director.take;
    const id=director.scene+1;
    if(!kept.includes(id)||s.unit!==director||visits.has(id))throw Error('Invalid Rhythm reel '+id);
    if(plates.has(id)&&s.glass!==plates.get(id))throw Error('Glass changed on cut');
    plates.set(id,s.glass);visits.add(id);views.add(director.view);stocks.add(director.stock);
    if(visits.size===8)visits.clear();
   }
   checks.cutSpacing=shortest>=1.65;
   checks.rotation=cue===48&&take===16&&plates.size===8&&stocks.size>=3&&views.size>=5;
   checks.effectLeads=leads.size===7;
   checks.effectPeaks&&=peakAt>0;
   checks.impactRange=stillImpact&&lightImpact&&strongImpact;
   frame.dt=frame.analysisDt=0;tick(.97,1);
   const frozen=canvas.toDataURL();tick(.97,1);
   checks.holdCut=director.cue===cue&&director.take===take&&frozen===canvas.toDataURL();
   checks.pausedEffects=director.effects.time===effectTime;
   frame.dt=frame.analysisDt=.1;frame.reducedMotion=true;
   for(let i=0;i<48;i++)tick(i%4?.21:.97,i%4?0:.98);
   checks.slowCuts=director.cue===cue&&director.take===take;
   checks.reducedEffects=director.effects.time===effectTime;
   frame.reducedMotion=false;
   for(let i=0;i<25;i++)tick(0,1);
   checks.silentCuts=director.cue===cue&&director.take===take;
   checks.silentEffects=director.effects.time===effectTime;
   frame.seed=29;tick(.9,1);
   checks.resetGlass=[...plates.values()].every(c=>c.width===0)&&s.plates.size===1;
   const lastGlass=s.glass;
   s.dispose();checks.releaseGlass=!s.plates&&lastGlass.width===0;
   return checks;
  },{key,kept});
  assert.deepEqual(errors,[]);
  assert.deepEqual(Object.keys(checks).filter(key=>!checks[key]),[]);
  console.log('Ícaro passed. Links, switching, rotation, library and '+Object.keys(checks).length+' render checks.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
