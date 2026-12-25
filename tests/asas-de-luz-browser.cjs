// Run from the project root with ./dev.sh already running.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';

// Inspect the next rendered frame before WebGL discards its drawing buffer.
// Sampling a small copy avoids snapshots tied to one GPU or screen size.
async function sample(page,time){
 await page.evaluate(at=>{avsPlayer.sequenceTrack.currentTime=at-.28},time);
 await page.waitForFunction(at=>avsPlayer.sequenceTrack.currentTime>=at,time);
 return page.evaluate(()=>new Promise((resolve,reject)=>{
  const present=a.presentWebGL;
  const timeout=setTimeout(()=>reject(Error('No opening frame')),2500);
  a.presentWebGL=canvas=>{
   a.presentWebGL=present;
   present(canvas);
   clearTimeout(timeout);
   const small=document.createElement('canvas');
   small.width=240;small.height=144;
   const ctx=small.getContext('2d');
   ctx.drawImage(canvas,0,0,240,144);
   const pixels=ctx.getImageData(0,0,240,144).data;
   let lit=0,outer=0,warm=0;
   for(let i=0;i<pixels.length;i+=4){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    if(Math.max(r,g,b)<64)continue;
    lit++;
    if(Math.abs(Math.floor(i/960)-72)>8)outer++;
    if(r>b+20)warm++;
   }
   resolve({lit,outer,warm,same:canvas===window.openingCanvas});
  };
 }));
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:576},locale:'pt-BR'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.route('**/*',route=>{
   const src=route.request().url();
   return src.startsWith(url)&&(!src.includes('/assets/audio/')||src.includes('/pulso-v11'))?route.continue():route.abort();
  });
  await page.goto(url+'?intro=1&audio=auto',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('.direct-webgl-stage');
  assert.equal(await page.getAttribute('#intro-start','aria-label'),'Olha o som. Tocar demo');
  await page.evaluate(()=>{window.openingCanvas=document.querySelector('.direct-webgl-stage')});
  await page.locator('#intro-start small').click();
  await page.waitForFunction(()=>document.documentElement.dataset.intro==='listening');
  const wings=await sample(page,1.4);
  const thread=await sample(page,5.4);
  const peaks=await sample(page,10.4);
  const ridge=await sample(page,15.65);
  const flight=await sample(page,16.2);
  const school=await sample(page,17.8);
  for(const frame of [wings,thread,peaks,ridge,flight,school]){
   assert.ok(frame.same,'one canvas through the entire demo');
   assert.ok(frame.lit>30,'the opening should never cut to black');
  }
  assert.ok(thread.outer<wings.outer*.1,'wings collapse into a line in the break');
  assert.ok(peaks.outer>100&&ridge.outer>100&&flight.outer>100,'keep the relief visible until the particles leave');
  assert.ok(school.warm>ridge.warm+50,'particles turn warm after leaving the contours');
  assert.equal(await page.getAttribute('html','data-intro'),'listening');
  await page.evaluate(()=>{avsPlayer.sequenceTrack.currentTime=20});
  await page.waitForFunction(()=>document.documentElement.dataset.intro==='visual');
  await page.click('#deck-next');
  await page.waitForFunction(()=>document.documentElement.dataset.intro==='music');
  assert.equal(await page.inputValue('#preset'),'file:presets/zen-harmonics.frag');
  assert.equal(await page.evaluate(()=>!!(PutsOnboarding.demoMedia||PutsOnboarding.analysis)),false);
  assert.equal(await page.textContent('#error'),'');
  assert.deepEqual(errors,[]);
  console.log('Asas de luz, pause, contour release and manual handoff passed.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
