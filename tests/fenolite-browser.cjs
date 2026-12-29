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
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no');localStorage.setItem('putsputs-controls-intro','1')});
  const choose=async name=>page.locator('#model-picker button:is(.variant-choice,.instrument-style)[aria-label="'+name+'"]').evaluate(el=>el.click());
  const ready=async m=>{
   await page.waitForFunction(m=>typeof state!=='undefined'&&state.fenolite?.model===m&&state.fenolite.gl.canvas.isConnected&&!visualTransition.active,m);
   assert.equal(await page.inputValue('#preset'),key);
   assert.equal(await page.locator('#stage .direct-webgl-stage').count(),1);
   assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#model-picker .model-options')].filter(group=>!group.closest('.look-row').hidden).map(group=>group.ariaLabel)),['Variante','Vista','Iluminação da placa']);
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
  // A half-turn exposes the solder side. Hover must not undo the drag.
  await page.mouse.move(330,360);await page.mouse.down();
  await page.mouse.move(970,360,{steps:12});await page.mouse.up();
  await page.waitForFunction(()=>state.fenolite.forward[2]<-.8);
  const reverse=await page.evaluate(()=>state.fenolite.forward);
  await page.mouse.move(585,288,{steps:6});
  assert.deepEqual(await page.evaluate(()=>state.fenolite.forward),reverse);
  await page.mouse.click(585,288);
  await page.waitForFunction(()=>state.fenolite.forward[2]>.8);
  const lighting=page.locator('#model-picker .model-options[data-field="ledDark"]');
  const lightButton=lighting.locator('xpath=preceding-sibling::button[1]');
  const setLight=async i=>{
   await lightButton.click();
   await lighting.locator('button').nth(i).click();
  };
  assert.equal(await page.locator('#preset-filters select').filter({hasText:'Luzes acesas'}).count(),0);
  assert.equal(await lighting.locator('button').nth(0).getAttribute('aria-pressed'),'true');
  await setLight(1);
  await page.waitForFunction(()=>state.fenolite.dark===1);
  assert.equal(new URL(page.url()).searchParams.get('led-light'),'dark');
  await model(1);
  assert.equal(await lighting.locator('button').nth(1).getAttribute('aria-pressed'),'true');
  await page.mouse.move(790,520);
  await page.waitForFunction(()=>state.fenolite.target[0]<-10);
  await page.mouse.down();
  const x=await page.evaluate(()=>state.fenolite.target[0]);
  await page.mouse.move(620,125,{steps:12});await page.waitForFunction(()=>state.fenolite.forward[0]>.2);
  assert.ok(Math.abs(await page.evaluate(()=>state.fenolite.target[0])-x)<2);
  await page.mouse.up();await page.waitForFunction(()=>state.fenolite.target[0]>10);
  await model(2);assert.ok(await page.evaluate(()=>state.fenolite.forward[2]<0));
  await model(3);
  await page.waitForFunction(()=>state.fenolite.dark===1);
  await setLight(0);
  await page.waitForFunction(()=>state.fenolite.dark===0);
  assert.equal(new URL(page.url()).searchParams.get('led-light'),'on');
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
   if(db===5)assert.deepEqual(await page.evaluate(()=>Array.from(state.fenolite.ports)),[0,0]);
  }
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>state.fenolite.gl.canvas.width<state.fenolite.gl.canvas.height);
  await model(0);
  await page.locator('#board-light-toggle').click();
  await page.waitForFunction(()=>state.fenolite.dark===1);
  await page.locator('#board-light-toggle').click();
  await page.waitForFunction(()=>state.fenolite.dark===0);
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
    for(const [width,height,zoom=1] of [[960,540],[390,844],[360,915],[390,844,.65]]){
     p.width=width;p.height=height;frame.presetParams.ledZoom=zoom;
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
    const swap=f.bits;
    // Exercise one physical LED at a time through the two independent audio
    // inputs. Use an ascending sweep after discharging the average detector.
    p.width=960;p.height=540;
    frame.presetParams.ledZoom=1;frame.presetParams.ledMode=1;
    frame.stereo={available:true,left:{rms:0},right:{rms:0}};
    for(const channel of ['left','right']){
     for(let j=0;j<12;j++)draw(p,frame,s);
     for(const [i,db] of FenoliteCircuit.scale.entries()){
      frame.stereo[channel].rms=.35*10**((db+.4)/20);
      draw(p,frame,s);
      const id=i+(channel==='right'?12:0);
      if(f.bits!==1<<id)throw Error('Dot '+id+' mask '+f.bits);
      const pixels=new Uint8Array(48*360*4);
      gl.readPixels(456,90,48,360,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      const scale=540/f.width*(f.eye[2]-f.target[2])/(f.eye[2]-9.15);
      for(const b of FenoliteCircuit.branches){
       const pos=4*(Math.round(180+scale*b.x)*48+Math.round(24-scale*b.y));
       const intensity=Math.max(pixels[pos],pixels[pos+1],pixels[pos+2]);
       if((intensity>162)!==(id===b.id))throw Error('Dot '+id+' lens '+b.id+' intensity '+intensity);
      }
     }
     frame.stereo[channel].rms=0;
    }
    // A paused lighting edit must reach the new exposure in one frame.
    // Keep the same test pattern and compare the board with the emitting die.
    Object.assign(frame.presetParams,{ledTest:1,ledDb:5,ledMode:0});
    frame.pausedRedraw=true;frame.analysisDt=0;
    function exposure(dark){
     frame.presetParams.ledDark=dark;
     draw(p,frame,s);
     const pix=new Uint8Array(4);
     const sample=x=>{
      gl.readPixels(x,270,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);
      return pix[0]+pix[1]+pix[2];
     };
     const scale=540/f.width*(f.eye[2]-f.target[2])/(f.eye[2]-9.15);
     gl.readPixels(Math.round(480-scale*4.2),Math.round(270-3.81*scale),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);
     return {led:pix[1],room:sample(254),mask:f.bits};
    }
    const on=exposure(0),dark=exposure(1);
    if(dark.room>=on.room*.5||dark.led<180||dark.mask!==on.mask||dark.mask!==0xffffff)
     throw Error('Board lighting '+JSON.stringify({on,dark}));
    return {mask,lit,quiet,swap,error:gl.getError()};
   }finally{s.dispose()}
  });
  assert.deepEqual(frames,{mask:127,lit:[0,1,2,3,4,5,6],quiet:0,swap:127<<12,error:0});
  await page.goto(base+'?preset=vfd&vfd-model=fenolite-macro&led-light=dark');
  await ready(1);
  assert.equal(await lighting.locator('button').nth(1).getAttribute('aria-pressed'),'true');
  assert.equal(await page.evaluate(()=>state.fenolite.dark),1);
  await page.setViewportSize({width:1280,height:720});
  await page.evaluate(()=>document.getElementById('library-toggle').click());
  await page.fill('#preset-search','Fenolite');
  await page.locator('.preset-card[data-preset="'+key+'"] .has-preview').first().waitFor();
  const result=page.locator('.preset-card[data-preset="'+key+'"][data-variant="35"] .preview-pick');
  await result.click();await ready(0);
  assert.deepEqual(errors,[]);console.log('Fenolite OK',counts.length,'níveis na demonstração, 4 modelos, câmera, placa L/R e manual');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
