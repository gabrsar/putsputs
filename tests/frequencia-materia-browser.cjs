// ./dev.sh && node tests/frequencia-materia-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const base='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540},locale:'pt-BR'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('frequencia-materia'))errors.push(r.url())});
  page.setDefaultTimeout(15000);
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  const ready=()=>page.waitForFunction(()=>typeof state!=='undefined'&&!!state.matter&&
   !!document.querySelector('#stage canvas.direct-webgl-stage'));
  await page.goto(base+'?preset=frequencia-materia');
  await ready();
  assert.equal(await page.locator('#error').textContent(),'');
  await page.evaluate(()=>presetLibrary.load('file:presets/fft-playground.js'));
  await page.waitForFunction(()=>typeof state!=='undefined'&&!state.matter);
  await page.evaluate(()=>document.getElementById('library-toggle').click());
  await page.fill('#preset-search','frequencia a materia');
  const card=page.locator('.preview-pick').filter({hasText:'Da frequência à matéria'});
  await card.locator('.preset-art.has-preview').waitFor();
  await card.click();
  await ready();
  assert.equal(await page.locator('#error').textContent(),'');
  const frames=await page.evaluate(async()=>{
   const response=await fetch('/presets/frequencia-materia.js');
   if(!response.ok)throw Error('Preset HTTP '+response.status);
   const draw=new Function('p','a','s',await response.text());
   const p={width:256,height:144},s={};
   const spectrum=new Float32Array(1024);
   const a={time:0,analysisTime:0,dt:.1,analysisDt:.1,binHz:48000/2048,
    spectrum,bass:0,mid:0,treble:0,level:0,rhythm:{speed:1,confidence:1},
    directWebGL:true,presentWebGL:c=>{canvas=c;}};
   let canvas,first;
   const copy=document.createElement('canvas');
   const ctx=copy.getContext('2d',{willReadFrequently:true});
   function sample(){
    if(!canvas)return null;
    first??=canvas;
    copy.width=p.width;copy.height=p.height;
    ctx.drawImage(canvas,0,0,p.width,p.height);
    const bytes=ctx.getImageData(0,0,p.width,p.height).data;
    let lit=0,green=0,blue=0,violet=0,checksum=0;
    for(let i=0;i<bytes.length;i+=4){
     const [r,g,b]=bytes.subarray(i,i+3);
     checksum+=(r+g+b)*(1+i%251);
     if(Math.max(r,g,b)<35)continue;
     lit++;
     if(g>r*1.15&&g>b*.8)green++;
     if(b>r*1.2&&b>g*1.08)blue++;
     if(b>g*1.15&&r>g*1.12)violet++;
    }
    return {lit,green,blue,violet,checksum,same:canvas===first};
   }
   for(let i=0;i<5;i++)draw(p,a,s); // Initial silence.
   const silence=sample();
   for(let i=0;i<10;i++){a.time=a.analysisTime=i*.1;draw(p,a,s);}
   const waiting=sample();
   const phases={};
   for(let tick=1;tick<=290;tick++){
    a.time=a.analysisTime=tick*.1;
    a.bass=.65+.2*Math.sin(tick*.3);
    a.mid=.55+.2*Math.cos(tick*.23);
    a.treble=.4+.2*Math.sin(tick*.41);
    a.level=.65;
    for(let j=0;j<spectrum.length;j++)
     spectrum[j]=Math.max(0,.55*Math.exp(-j/400)+.2*Math.sin(j*.07+tick*.14));
    draw(p,a,s);
    if([30,110,180,290].includes(tick))phases[tick/10]=sample();
   }
   p.width=320;p.height=180;a.time+=.1;a.analysisTime+=.1;
   draw(p,a,s);
   const resized=sample();
   s.dispose();
   return {silence,waiting,phases,resized};
  });
  assert.ok(frames.silence?.lit>30);
  assert.equal(frames.silence.checksum,frames.waiting.checksum,'Waits motionless for audio');
  for(const [time,frame] of Object.entries(frames.phases)){
   assert.ok(frame&&frame.lit>30,'Visible frame at '+time+'s');
   assert.ok(frame.same,'Same canvas at '+time+'s');
  }
  assert.ok(frames.phases[3].green>frames.phases[3].lit*.5,'Green/cyan spectrum');
  assert.ok(frames.phases[11].blue>frames.phases[11].lit*.5,'Blue terrain');
  assert.ok(frames.phases[29].violet>frames.phases[11].violet+100,'Violet cloud');
  assert.ok(frames.resized?.lit>30&&frames.resized.same,'Resize keeps visible canvas');
  assert.deepEqual(errors,[]);
  console.log('Frequência à matéria passed.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
