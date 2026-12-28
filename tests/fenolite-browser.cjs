// ./dev.sh && node tests/fenolite-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},locale:'pt-BR'});
  const base='http://localhost:7777/',key='file:presets/vfd.js',errors=[];
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('fenolite'))errors.push(r.url())});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-analytics','no');localStorage.setItem('putsputs-controls-intro','1')});
  const choose=async name=>page.locator('#model-picker button:is(.variant-choice,.instrument-style)[aria-label="'+name+'"]').evaluate(el=>el.click());
  const ready=async m=>{
   await page.waitForFunction(m=>typeof state!=='undefined'&&state.fenolite?.model===m&&state.fenolite.gl.canvas.isConnected&&!visualTransition.active,m);
   assert.equal(await page.inputValue('#preset'),key);
   assert.equal(await page.locator('#stage .direct-webgl-stage').count(),1);
   assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#model-picker .model-options')].filter(group=>!group.closest('.look-row').hidden).map(group=>group.ariaLabel)),['Variante','Vista']);
   assert.equal(new URL(page.url()).searchParams.get('vfd-model'),['fenolite','fenolite-macro','fenolite-cobre','fenolite-estereo'][m]);
   assert.ok(await page.evaluate(()=>state.fenolite.up[0]>.5),'Red LEDs must face the top edge');
   if(m!==2)assert.ok(await page.evaluate(()=>state.fenolite.right[1]<-.5),'L must be left of R');
   assert.equal(await page.textContent('#error'),'');
   assert.equal(await page.evaluate(()=>state.fenolite.gl.getError()),0);
  };
  const model=async i=>{
   await choose(['Placa','Macro','Cobre','Estéreo'][i]);
   await ready(i);
  };
  await page.goto(base+'?preset=fenolite&led-model=2');await ready(2);
  assert.ok(!new URL(page.url()).searchParams.has('led-model'));
  await page.goto(base+'?preset=vfd&vfd-model=observatory');
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.id==='observatory'&&state.renderer.canvas.isConnected);
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('/assets/fenolite/')).length),0);
  await choose('Fenolite');await ready(0);
  await choose('VU');
  await page.waitForFunction(()=>state.id==='studio'&&!state.fenolite.gl.canvas.isConnected);
  await choose('Fenolite');await ready(0);
  assert.ok(!new URL(page.url()).searchParams.has('vfd-camera'));
  const counts=await page.evaluate(async()=>{
   const levels=new Set();
   for(let i=0;i<80;i++){await new Promise(requestAnimationFrame);levels.add(state.fenolite.bits&4095)}
   return Array.from(levels);
  });
  assert.ok(counts.length>1);
  await model(1);
  await page.mouse.move(790,520);
  await page.waitForFunction(()=>state.fenolite.target[0]<-10);
  await page.mouse.down();
  const x=await page.evaluate(()=>state.fenolite.target[0]);
  await page.mouse.move(620,125,{steps:12});await page.waitForFunction(()=>state.fenolite.forward[0]>.2);
  assert.ok(Math.abs(await page.evaluate(()=>state.fenolite.target[0])-x)<2);
  await page.mouse.up();await page.waitForFunction(()=>state.fenolite.target[0]>10);
  await model(2);assert.ok(await page.evaluate(()=>state.fenolite.forward[2]<0));
  await model(3);
  await page.evaluate(()=>{
   const select=[...document.querySelectorAll('#preset-filters select')].find(el=>el.textContent.includes('Teste manual'));
   select.value='1';select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));
  });
  await page.waitForFunction(()=>state.fenolite.bits===0x3ff3ff);
  for(const [db,mask] of [[5,0xffffff],[-21,0],[0,0x07f07f]]){
   await page.evaluate(db=>{
    const field=document.querySelector('#preset-filters input[aria-label="Nível de teste"]');
    field.value=db;field.dispatchEvent(new Event('input',{bubbles:true}));
   },db);
   await page.waitForFunction(bits=>state.fenolite.bits===bits,mask);
   if(db===5)assert.deepEqual(await page.evaluate(()=>Array.from(state.fenolite.ports)),[0x3c00,0x3c00]);
  }
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>state.fenolite.gl.canvas.width<state.fenolite.gl.canvas.height);
  await model(0);
  const frames=await page.evaluate(async()=>{
   const draw=new Function('p','a','s',await presetLibrary.getCode('file:presets/vfd.js'));
   const s={preparing:true},p={width:960,height:540};
   const wave=Float32Array.from({length:960},(_,i)=>.35*Math.SQRT2*Math.sin(i*Math.PI/24));
   const frame={analysisDt:1/60,dt:1/60,directWebGL:true,presentWebGL(){},audioMode:'live',presetParams:{model:35,ledGain:1,ledAngle:0},
    stereo:{available:true,left:{waveform:wave,rms:.35},right:{rms:0}}};
   await draw(p,frame,s);s.preparing=false;
   try{
    draw(p,frame,s);
    const f=s.fenolite,gl=f.gl,lit=[];
    // Sample both rows through the actual projection of the LED apices.
    for(const b of FenoliteCircuit.branches){
     const scale=540/f.width*(f.eye[2]-f.target[2])/(f.eye[2]-9.15);
     const pixel=new Uint8Array(4);
     gl.readPixels(Math.round(480-scale*b.y),Math.round(270+scale*b.x),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     if(pixel[1]>120)lit.push(b.id);
    }
    const mask=f.bits;
    frame.audioMode='silence';for(let j=0;j<8;j++){frame.analysisDt=.1;draw(p,frame,s)}
    const quiet=f.bits;
    // Verify actual top and bottom lens colours at full scale, in both orientations.
    for(const [width,height] of [[960,540],[390,844]]){
     p.width=width;p.height=height;
     frame.presetParams.ledTest=1;frame.presetParams.ledDb=5;draw(p,frame,s);
     const scale=height/f.width*(f.eye[2]-f.target[2])/(f.eye[2]-9.15);
     for(const side of [-1,1]){
      const rgb=dy=>{
       // The emitting die can clip to white. Sample the surrounding lens as well.
       const radius=Math.floor(1.43*scale),w=radius*2+1,pixels=new Uint8Array(4*w*w);
       gl.readPixels(Math.round(width/2+side*4.2*scale)-radius,Math.round(height/2+dy*scale)-radius,w,w,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
       const sum=[0,0,0];
       for(let j=0;j<pixels.length;j+=4)for(let c=0;c<3;c++)sum[c]+=pixels[j+c];
       return sum.map(v=>Math.round(v/(w*w)));
      };
      const top=rgb(41.91),bottom=rgb(-41.91);
      if(top[0]<160||top[1]>=top[0]||bottom[1]<160||bottom[0]>=bottom[1])throw Error('LED order '+[width,top,bottom]);
     }
    }
    frame.presetParams.ledTest=0;
    frame.audioMode='live';[frame.stereo.left,frame.stereo.right]=[frame.stereo.right,frame.stereo.left];
    draw(p,frame,s);
    return {mask,lit,quiet,swap:f.bits,error:gl.getError()};
   }finally{s.dispose()}
  });
  assert.deepEqual(frames,{mask:127,lit:[0,1,2,3,4,5,6],quiet:0,swap:127<<12,error:0});
  await page.goto(base+'?preset=vfd&vfd-model=fenolite-macro');
  await ready(1);
  await page.setViewportSize({width:1280,height:720});
  await page.evaluate(()=>document.getElementById('library-toggle').click());
  await page.fill('#preset-search','Fenolite');
  await page.locator('.preset-card[data-preset="'+key+'"] .has-preview').first().waitFor();
  const result=page.locator('.preset-card[data-preset="'+key+'"][data-variant="35"] .preview-pick');
  await result.click();await ready(0);
  assert.deepEqual(errors,[]);console.log('Fenolite OK',counts.length,'níveis na demonstração, 4 modelos, câmera, placa L/R e manual');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
