// ./dev.sh && node tests/osc-afterimage-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const base='http://localhost:7777/',key='file:presets/osc-afterimage.js';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('osc-afterimage'))errors.push(r.url());});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
  page.setDefaultTimeout(8500);
  async function ready(id){
   await page.waitForFunction(i=>typeof state!=='undefined'&&state.osc?.model===i&&
    PresetSettings.model===i&&!visualTransition.active,id);
   assert.equal(await page.inputValue('#preset'),key);
   assert.equal(new URL(page.url()).searchParams.get('osc-model'),String(id));
   assert.equal(await page.textContent('#error'),'');
   assert.equal(await page.locator('#model-picker button[aria-label="Triangular"]').isVisible(),id!==1);
  }
  for(const m of [2,0,1]){
   await page.goto(base+'?preset=osc-afterimage&osc-model='+m,{waitUntil:'domcontentloaded'});
   await ready(m);
  }
  const select=async name=>page.evaluate(label=>{
   const button=[...document.querySelectorAll('#model-picker button')].find(b=>b.getAttribute("aria-label")===label||b.innerText===label);
   if(!button)throw Error('Missing '+label);button.click();
  },name);
  await select('Return Path');await ready(0);
  await select('Triangular');await page.waitForFunction(()=>state.osc?.wave===2);
  await select('Phase Aperture');await ready(1);
  await select('Strata');await ready(2);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>sketch.height>sketch.width&&state.osc.rows.length>0);
  await select('Return Path');await select('Strata');await select('Phase Aperture');await ready(1);
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>sketch.width>sketch.height);
  await page.evaluate(()=>document.getElementById('library-toggle').click());
  await page.fill('#preset-search','afterimage');
  await page.locator('.preset-card[data-preset="'+key+'"] .has-preview').first().waitFor();
  await page.keyboard.press('Escape');
  const checks=await page.evaluate(async key=>{
   const draw=new Function('p','a','s',await presetLibrary.getCode(key));
   const canvas=document.createElement('canvas');canvas.width=384;canvas.height=216;
   const p={width:384,height:216,drawingContext:canvas.getContext('2d',{willReadFrequently:true})};
   const frame={waveform:new Float32Array(512),spectrum:new Float32Array(512),binHz:25,
    dt:1/30,analysisDt:1/30,bass:.55,mid:.34,treble:.16,sampleRate:48000,level:0,
    rhythm:{confidence:.8,onset:.55},presetParams:{model:0,scopeWaveform:1}};
   const result={},s={},step=(n=1)=>{for(let i=0;i<n;i++)draw(p,frame,s);return s.osc;};
   const initial=step();
   const blank=canvas.toDataURL();step(6);
   result.silent=blank===canvas.toDataURL()&&!initial.pulses.length;
   frame.spectrum[18]=.75;frame.level=.18;
   const circuit=step(16),pulse=circuit.pulses[0];
   result.repeatedPitch=circuit.pulses.some(q=>q!==pulse&&q.pad===pulse.pad&&q.repeat);
   const sample=circuit.curves[0][circuit.head],idx=circuit.head;
   frame.presetParams.scopeWaveform=2;step(2);
   result.oldWave=circuit.wave===2&&sample!==0&&circuit.curves[0][idx]===sample;
   const pixels=()=>p.drawingContext.getImageData(0,0,p.width,p.height).data;
   const still=pixels(),age=pulse.age,clock=circuit.t,head=circuit.head;
   frame.dt=frame.analysisDt=0;step();
   // Separate subpixel rasterization noise from a change in the actual signal history.
   const frozen=pixels();
   result.paused=age===pulse.age&&circuit.head===head&&clock===circuit.t&&
    still.reduce((sum,x,i)=>sum+Math.abs(x-frozen[i]),0)/still.length<.02;
   frame.dt=frame.analysisDt=1/30;frame.level=0;step(140);
   result.release=!circuit.pulses.length&&circuit.lit<.001;
   const left=Float32Array.from(frame.waveform,(_,j)=>.24*Math.sin(j*Math.PI/48));
   const right=Float32Array.from(left,(_,j)=>.24*Math.cos(j*Math.PI/48));
   frame.stereo={available:true,left:{waveform:left},right:{waveform:left}};
   frame.level=.14;frame.presetParams.model=1;
   const pair=step().scope;
   result.identical=pair.length>8&&pair.every((x,j)=>j%2||x===pair[j+1]);
   frame.stereo.right.waveform=right;
   const circle=step(32).scope;
   result.quadrature=circle.every((x,j)=>j%2||Math.abs(Math.hypot(x,circle[j+1])-.935)<.006);
   frame.stereo.available=false;frame.waveform=left;
   result.mono=step().delay===48&&!s.osc.stereo;
   frame.presetParams.model=2;frame.reducedMotion=true;
   const first=step().rows[0],old=first.profile.slice();
   frame.spectrum.fill(0);frame.spectrum[61]=1;frame.presetParams.scopeGain=2.5;step(16);
   result.ridges=s.osc.rows.includes(first)&&old.every((x,i)=>x===first.profile[i])&&
    s.osc.rows[0].profile.some((x,i)=>x!==old[i]);
   frame.level=0;step(102);result.expiry=!s.osc.rows.length;
   s.dispose();return result;
  },key);
  assert.deepEqual(errors,[]);
  for(const [name,pass] of Object.entries(checks))assert.ok(pass,name);
  console.log('OSC / Afterimage passed. Links, gallery, switches, resize and '+Object.keys(checks).length+' signal checks.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
