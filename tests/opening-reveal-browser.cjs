// Run with the development server on localhost:7777.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/?intro=1&audio=auto';
async function check(autoplay){
 const policy=autoplay?'no-user-gesture-required':'document-user-activation-required';
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--autoplay-policy='+policy]});
 try{
  const page=await browser.newPage({viewport:{width:autoplay?960:390,height:720},locale:'en-US'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith('http://localhost:7777/')?r.continue():r.abort());
  await page.addInitScript(()=>{
   const connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(target,...rest){
    if(this instanceof MediaElementAudioSourceNode&&target instanceof BiquadFilterNode){
     window.welcomeFilter=target;
    }
    if(this===window.welcomeFilter&&target instanceof StereoPannerNode)window.welcomePanner=target;
    if(this===window.welcomePanner&&target instanceof GainNode)window.previewOutput=target;
    return connect.call(this,target,...rest);
   };
  });
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.PutsOnboarding?.analysis&&window.welcomeFilter);
  if(autoplay)await page.waitForFunction(()=>PutsOnboarding.bed.currentTime>.1);
  const before=await page.evaluate(()=>{
   const filter=window.welcomeFilter;
   const response=new Float32Array(2);
   filter.getFrequencyResponse(new Float32Array([80,3000]),response,new Float32Array(2));
   window.originalBed=PutsOnboarding.bed;
   return [originalBed.paused,...response,getComputedStyle($('intro-veil')).backgroundImage];
  });
  assert.equal(before[0],!autoplay);
  assert.ok(before[1]>.9&&before[2]<.02,'retain bass and heavily attenuate treble');
  assert.match(before[3],/radial-gradient/);
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.stage?.time>.12);
  const checkSpeed=()=>page.evaluate(()=>({
   visual:state.stage.time/PutsOnboarding.openingRate,audio:PutsOnboarding.openingMedia.currentTime,rate:originalBed.playbackRate
  }));
  // Asas now plays two choreography seconds per second of its transport.
  assert.equal(await page.evaluate(()=>PutsOnboarding.openingRate),2);
  const slow=await checkSpeed();
  assert.ok(Math.abs(slow.visual-.4*slow.audio)<.025,'the welcome shader runs at 40% speed');
  assert.equal(slow.rate,1);
  assert.equal(await page.isVisible('#intro-start'),false,'spectrum appears before Start');
  assert.equal(await page.isVisible('#intro-sparks'),false);
  // With no pointer the welcome waits six seconds. An early interaction
  // reveals the button after the 1.5 s spectrum preview.
  await page.mouse.move(10,120);
  await page.waitForSelector('#intro-start');
  await page.waitForFunction(()=>$('intro-start').getAnimations().some(a=>a.animationName==='start-enter'&&a.startTime!=null));
  const entrance=await page.evaluate(()=>{
   const animation=$('intro-start').getAnimations().find(a=>a.animationName==='start-enter');
   const loaded=performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd;
   return {elapsed:animation.startTime-loaded,frames:animation.effect.getKeyframes().map(f=>f.opacity)};
  });
  assert.ok(entrance.elapsed>=1400&&entrance.elapsed<1900,'show Start after the initial preview');
  assert.deepEqual(entrance.frames,['0','1','1']);
  if(autoplay){
   await page.evaluate(()=>Promise.all($('intro-start').getAnimations().map(a=>a.finished)));
   const box=await page.locator('#intro-start small').boundingBox();
   const x=box.x+box.width/2,y=box.y+box.height/2;
   const checkApproach=async (px,py,speed,alpha)=>{
    await page.mouse.move(px,py);
    await page.waitForFunction(s=>Math.abs(PutsOnboarding.openingMedia.visualSpeed-s)<.008,speed,{timeout:2500});
    const css=await page.evaluate(()=>{
     const style=getComputedStyle($('intro-veil'));
     return [style.backgroundColor,style.backgroundImage];
    });
    assert.ok(Math.abs(parseFloat(css[0].split(',').at(-1))-alpha)<.015,css[0]);
    assert.equal(css[1],before[3],'the vignette remains intact');
   };
   const follow=async (px,py,direction)=>{
    await page.mouse.move(px,py);
    await page.waitForFunction(({px,py,direction})=>{
     const particles=[...document.querySelectorAll('#intro-motes i')];
     const close=particles.filter(node=>{
      const r=node.getBoundingClientRect();
      return Math.hypot(r.x-px,r.y-py)<140;
     });
     return close.length>=10&&welcomePanner.pan.value*direction>.15&&
      (300-welcomeFilter.frequency.value)*direction>35;
    },{px,py,direction},{timeout:2000});
   };
   await follow(140,140,-1);
   await follow(820,560,1);
   await page.waitForFunction(({x,y})=>{
    const home=[...document.querySelectorAll('#intro-motes i')].every(node=>{
     const r=node.getBoundingClientRect();
     return Math.hypot(r.x-x,r.y-y)<75;
    });
    return home&&Math.abs(welcomePanner.pan.value)<.01&&Math.abs(welcomeFilter.frequency.value-300)<2;
   },{x,y},{timeout:3000});
   // At half the interaction radius, the eased approach is 0.5*(2-0.5).
   await checkApproach(x,box.y-120,.7,.109);
   await checkApproach(x,y,.8,0);
   const near=await checkSpeed();
   await checkApproach(5,5,.4,.436);
   const far=await checkSpeed();
   const rate=(far.visual-near.visual)/(far.audio-near.audio);
   assert.ok(rate>.38&&rate<.81,'moving away changes speed without rewinding');
   await checkApproach(x,y,.8,0);
  }
  if(!autoplay){
   await page.click('#intro-sound');
   await page.waitForSelector('#intro-sound',{state:'hidden'});
  }
  // A running clock alone does not prove that the preview is audible.
  await page.evaluate(()=>{
   window.previewMeter=context.createAnalyser();
   previewOutput.connect(previewMeter);
  });
  await page.waitForFunction(()=>{
   const samples=new Float32Array(previewMeter.fftSize);
   previewMeter.getFloatTimeDomainData(samples);
   return samples.some(x=>Math.abs(x)>.01);
  });
  assert.equal(await page.getAttribute('html','data-intro'),'welcome');
  assert.equal(await page.isVisible('#intro-sound'),false);
  assert.equal(await page.isVisible('#intro-hint'),false);
  assert.ok(await page.evaluate(()=>previewOutput.gain.value>=.15&&context.state==='running'));
  await page.evaluate(()=>{
   $('intro-start').addEventListener('click',()=>{
    const start=performance.now();
    window.frames=[];
    function measure(){
     const t=performance.now()-start,veil=$('intro-veil');
     frames.push({t,speed:PutsOnboarding.openingMedia.visualSpeed,opacity:veil?Number(getComputedStyle(veil).opacity):0,
      cutoff:welcomeFilter.frequency.value,gain:outputGain?.gain.value});
     if(t<950)requestAnimationFrame(measure);
    }
    requestAnimationFrame(measure);
   },{once:true});
  });
  await page.click('#intro-start');
  await page.waitForFunction(()=>window.frames?.at(-1)?.t>=950);
  const data=await page.evaluate(()=>({
   frames,live:avsPlayer.isPlaying&&originalBed===avsPlayer.sequenceTrack,
   removed:!$('intro-veil'),nyquist:context.sampleRate/2,pan:welcomePanner.pan.value
  }));
  assert.ok(data.live&&data.removed);
  assert.equal(data.pan,0);
  assert.ok(data.frames.some(f=>f.t>250&&f.t<510&&f.opacity>.15&&f.opacity<.85&&f.speed>.45&&f.speed<.95&&
   f.cutoff>400&&f.cutoff<8500&&f.gain>0&&f.gain<data.frames.at(-1).gain));
  const end=data.frames.find(f=>f.t>=800);
  assert.equal(end.opacity,0);
  assert.ok(end.speed>.99);
  const normal=await checkSpeed();
  await page.waitForTimeout(500);
  const later=await checkSpeed();
  assert.equal(later.rate,1);
  assert.ok(later.visual-normal.visual>.35&&Math.abs((later.visual-normal.visual)-(later.audio-normal.audio))<.09,
   'shader follows the unaltered music speed after the reveal');
  assert.equal(end.cutoff,data.nyquist);
  assert.equal(end.gain,data.frames.at(-1).gain);
  assert.deepEqual(errors,[]);
  console.log('Opening reveal passed with autoplay '+(autoplay?'allowed':'blocked'));
 }finally{await browser.close()}
}
(async()=>{await check(true);await check(false)})().catch(e=>{console.error(e);process.exitCode=1});
