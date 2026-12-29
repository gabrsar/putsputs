const {chromium}=require('../lab-src/node_modules/playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--no-first-run']});
 try{
 const page=await browser.newPage({viewport:{width:1240,height:580}});
 await page.addInitScript(()=>localStorage.setItem('putsputs-short-links','off'));
 page.on('pageerror',e=>{console.error(e);process.exitCode=1;});
 await page.goto('http://localhost:7777/tests/vfd.html');
 fs.mkdirSync('.dev/vfd',{recursive:true});
 const save=(id,url)=>fs.writeFileSync('.dev/vfd/'+id+'.png',Buffer.from(url.split(',')[1],'base64'));
 for(const id of await page.evaluate(()=>Object.keys(PutsVFD.plates))){
  save(id,await page.evaluate(id=>plate(id),id));
 }
 console.log(await page.evaluate(()=>{const gl=s.renderer.gl;return {gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),float:s.renderer.floating,hdr:matchMedia('(dynamic-range: high)').matches,status:s.renderer.hdr.status}}));
 for(const [id,width,height] of [['prototype',2560,1440],['prototype',3840,2160],['terrain',3840,2160],['fine',3840,2160],['magnetic',3840,2160],['stereo',480,900]]){
  await page.evaluate(id=>{key=id;draw();},id);
  console.log(id,width,await page.evaluate(async([width,height])=>{
   Object.assign(p,{width,height});draw();
   const gl=s.renderer.gl,buf=new Uint8Array(4);
   const sync=()=>gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
   sync();const start=performance.now();
   for(let i=0;i<30;i++){sample(i,1);draw();}
   sync();const ms=(performance.now()-start)/30;
   if(gl.getError())throw Error('Render failed');
   const next=()=>new Promise(r=>requestAnimationFrame(r));
   const then=await next();
   let now=then;
   for(let i=0;i<60;i++){sample(i,.3+.7*Math.sin(i*.12)**2);draw();now=await next();}
   return {batchMs:ms,frameHz:60000/(now-then)};
  },[width,height]));
 }
 // Exercise extended canvas configuration even on an SDR monitor. This
 // probes the API only and cannot establish physical display brightness.
 console.log('Simulated HDR media query',await page.evaluate(async()=>{
  if(!navigator.gpu)return 'WebGPU unavailable';
  const match=window.matchMedia;
  window.matchMedia=q=>q==='(dynamic-range: high)'?{matches:true}:match(q);
  s.dispose();s.renderer=null;s.dispose=null;a.presetParams.tubeSDR=0;key='prototype';
  Object.assign(p,{width:1240,height:580});
  await PutsVFD.prepare(p,a,s,key);window.matchMedia=match;
  const status=s.renderer.hdr.status;
  const sampleGlass=canvas=>{
   const ctx=document.createElement('canvas').getContext('2d');
   ctx.drawImage(canvas,120,77,100,26,0,0,100,26);
   const pixels=ctx.getImageData(0,0,100,26).data;
   let sum=0;
   for(let i=1;i<pixels.length;i+=4)sum+=pixels[i];
   return sum/2600;
  };
  draw();
  if(status==='extended'&&!s.renderer.hdr.canvas.isConnected)throw Error('Missing extended first frame');
  const extended=status==='extended'?sampleGlass(s.renderer.hdr.canvas):null;
  a.presetParams.tubeSDR=1;draw();
  const sdr=sampleGlass(s.renderer.canvas);
  if(extended!==null&&extended<sdr*.65)throw Error('HDR lost glass detail '+extended+' vs '+sdr);
  if(!s.renderer.canvas.isConnected)throw Error('Failed SDR switch');
  if(extended!==null){
   plate('observatory');
   a.presetParams.tubeSDR=0;
   const gl=s.renderer.gl,buf=new Uint8Array(p.width*p.height*4);
   // Decode the square-root transport before the display's own tone mapping.
   function brightPixels(){
    draw();
    gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    let count=0;
    for(let i=0;i<buf.length;i+=4){
     const peak=Math.max(buf[i],buf[i+1],buf[i+2])/255;
     if(8*peak*peak>4)count++;
    }
    return count;
   }
   if(brightPixels()<p.width*p.height*.001)throw Error('Lost HDR phosphor highlights');
   a.presetParams.tubeBoost=0;
   if(brightPixels())throw Error('HDR boost still active when disabled');
   if(!s.renderer.hdr.canvas.isConnected)throw Error('Boost switch disabled HDR output');
   a.presetParams.tubeBoost=1;
   if(!brightPixels())throw Error('HDR boost failed to resume');
   a.presetParams.tubeHDR=2;
   if(brightPixels())throw Error('Ignored HDR peak limit');
   delete a.presetParams.tubeHDR;
   a.presetParams.tubeSDR=1;
  }
  return {status,extended,sdr};
 }));
 await page.evaluate(()=>{
  function background(){
   a.presetParams={tubeSDR:1,tubeFace:6,tubeProfile:0,tubePower:0};
   key='observatory';draw();
   const gl=s.renderer.gl,pixels=new Uint8Array(p.width*p.height*4);
   gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   let sum=0;
   for(let i=1;i<pixels.length;i+=4)sum+=pixels[i];
   return sum/(p.width*p.height);
  }
  const normal=background();
  const get=WebGL2RenderingContext.prototype.getExtension;
  WebGL2RenderingContext.prototype.getExtension=function(name){return name==='EXT_color_buffer_float'?null:get.call(this,name);};
  s.dispose();s.renderer=null;s.dispose=null;
  const fixed=background();
  if(normal<1||Math.abs(normal-fixed)>1)throw Error('Glass brightness changed in RGBA8 '+normal+' vs '+fixed);
  a.presetParams={tubeSDR:1};plate('deck');
  if(s.renderer.floating)throw Error('Fixed-point fallback not exercised');
 });
 // Test a real library switch with a fresh, muted browser context.
 await page.context().addCookies([{url:'http://localhost:7777/',name:'putsputs-intro-v1',value:'done'}]);
 for(const query of ['vfd&vfd-model=canopy','vfd&vfd-model=mirror','vfd-mirror','vfd-canopy']){
  await page.goto('http://localhost:7777/?preset='+query+'&preset-seed=1337');
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.id==='prism'&&a.presetParams);
  const params=new URL(page.url()).searchParams;
  if(params.get('vfd-model')!=='prism'||params.get('preset-seed')!=='1337')throw Error('Retired link '+query);
 }
 await page.goto('http://localhost:7777/?preset=vfd-prototype',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#stage .direct-webgl-stage');
 if(!page.url().includes('vfd-model=prototype'))throw Error('Legacy link lost');
 const output=page.locator('#vfd-output-status');
 const selector=output.locator('..').locator('select');
 if(await selector.evaluate(el=>el.closest('#preset-parameters details')!==null))throw Error('HDR buried in advanced settings');
 const zoom=page.locator('#model-picker .model-options[aria-label="Zoom"] .zoom-choice');
 if(await page.locator('#model-picker .model-options:not([data-vfd-zoom]) button:not(:has(svg))').count())throw Error('Missing VFD icon');
 if(await zoom.locator('svg').count())throw Error('Zoom must use percentages only');
 for(const size of ['50%','25%','65%','75%','85%','150%','200%','300%','100%']){
  await zoom.and(page.locator('[title="'+size+'"]')).evaluate(b=>b.click());
  if(!(await zoom.evaluateAll(bs=>bs.find(b=>b.getAttribute('aria-pressed')==='true').textContent)).endsWith(size))throw Error('Zoom cycle failed at '+size);
 }
 const palettes=page.locator('#model-picker .palette-choice');
 if(await palettes.count()!==9)throw Error('Missing VFD palettes');
 for(const i of [1,2,3,4,5,6,7,8,0,6]){
  await palettes.nth(i).evaluate(b=>b.click());
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  if(await palettes.nth(i).getAttribute('aria-pressed')!=='true')throw Error('Palette '+i);
 }
 const hdrSwitch=page.locator('.effect-switch[aria-label="HDR"]');
 for(const label of ['Astigmatism','Glass blur']){
  const effect=page.locator('.effect-switch[aria-label="'+label+'"]');
  for(const expected of ['true','false']){
   await effect.evaluate(b=>b.click());
   if(await effect.getAttribute('aria-pressed')!==expected)throw Error(label);
  }
 }
 await hdrSwitch.evaluate(b=>b.click());
 if(await selector.inputValue()!=='1')throw Error('HDR switch did not select SDR');
 await page.waitForFunction(()=>document.querySelector('#vfd-output-status').textContent==='SDR');
 const face=page.locator('#preset-filters select').filter({has:page.locator('option[value="6"]')}).first();
 for(const value of ['1','2','3','4','5','6','0']){
  await face.selectOption(value,{force:true});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  if(await face.inputValue()!==value)throw Error('Housing selection failed');
 }
 const hardware=page.locator('#preset-filters select').filter({has:page.locator('option',{hasText:'Loose Contact'})});
 await hardware.selectOption('3',{force:true});
 const count=await page.locator('#model-picker .variant-choice').count();
 if(count!==32)throw Error('Unexpected variants '+count);
 await page.evaluate(()=>{window.firstTube=document.querySelector('#stage .direct-webgl-stage');});
 await page.locator('#model-picker .variant-choice').nth(6).evaluate(b=>b.click());
 await page.waitForFunction(()=>location.search.includes('vfd-model=horizon'));
 await page.waitForTimeout(650);
 if(!await page.evaluate(()=>firstTube===document.querySelector('#stage .direct-webgl-stage')))throw Error('Stage replaced');
 if(await selector.inputValue()!=='1')throw Error('Lost SDR selection');
 if(await palettes.nth(6).getAttribute('aria-pressed')!=='true')throw Error('Palette lost on switch');
 for(const [index,id] of [[15,'tower'],[16,'studio'],[29,'scope'],[30,'trilogy'],[16,'studio']]){
  await page.locator('#model-picker .variant-choice').nth(index).evaluate(b=>b.click());
  await page.waitForFunction(id=>location.search.includes('vfd-model='+id),id,{timeout:2500});
  if(id==='tower'){
   const bank=page.locator('.instrument-style[title="Torre 10"]');
   await bank.evaluate(b=>b.click());
   await page.waitForFunction(()=>location.search.includes('vfd-model=bank'),null,{timeout:2500});
  }
 }
 await page.locator('.instrument-style[title="VU Nocturne"]').evaluate(b=>b.click());
 await page.waitForFunction(()=>location.search.includes('vfd-model=nocturne'),null,{timeout:2500});
 await selector.selectOption('0',{force:true});
 if(await hdrSwitch.getAttribute('aria-pressed')!=='true')throw Error('HDR switch out of sync');
 await page.waitForFunction(()=>document.querySelector('#vfd-output-status').textContent.includes('HDR'));
 console.log('Output',await output.textContent());
 if(await hardware.inputValue()!=='3')throw Error('Hardware selection lost');
 await page.keyboard.press('f');
 await page.waitForFunction(()=>!!document.fullscreenElement);
 await zoom.and(page.locator('[title="50%"]')).evaluate(b=>b.click());
 await page.setViewportSize({width:950,height:625});
 await page.waitForTimeout(700);
 if(!(await zoom.evaluateAll(bs=>bs.find(b=>b.getAttribute('aria-pressed')==='true').textContent)).endsWith('50%'))throw Error('Zoom lost on resize');
 const error=await page.locator('#error').textContent();
 if(error||await page.locator('#stage .direct-webgl-stage').count()!==1)throw Error(error||'Unexpected canvas count');
 if(await page.evaluate(()=>document.querySelector('#stage .direct-webgl-stage').width<1))throw Error('Canvas lost');
 console.log('Stage switch, hardware, fullscreen, resize OK');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
