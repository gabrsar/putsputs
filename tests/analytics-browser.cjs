// Run with make dev on localhost. Only this isolated browser gets the test
// version of integrations.js. Block all outbound traffic, including GA hits.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1024,height:640}});
  const errors=[],tags=[],hits=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>{
   localStorage.setItem('putsputs-analytics','yes');
   window.presentations=[];
   document.addEventListener('avs-preset-presented',e=>presentations.push(e.detail.value));
  });
  await page.context().route('**/*',async route=>{
   const request=route.request(),u=new URL(request.url());
   if(u.origin===new URL(url).origin){
    if(u.pathname==='/integrations.js'){
     const source=fs.readFileSync('integrations.js','utf8').replace('const production = ', 'const production = true || ');
     return route.fulfill({contentType:'application/javascript',body:source});
    }
    return route.continue();
   }
   if(u.hostname==='www.googletagmanager.com'&&u.pathname==='/gtm.js'){
    tags.push(u.searchParams.get('id'));
    return route.fulfill({contentType:'application/javascript',body:process.env.PUTS_TEST_GTM?fs.readFileSync(process.env.PUTS_TEST_GTM,'utf8'):''});
   }
   if(u.pathname.endsWith('/collect')){
    const lines=(request.postData()||'').split('\n');
    for(const line of lines){
     const params=new URLSearchParams(u.search+'&'+line);
     hits.push([params.get('en'),params.get('ep.visual_id'),params.get('ep.result'),params.get('epn.visible_seconds')]);
    }
    return route.fulfill({status:204});
   }
   return route.abort();
  });
  await page.goto(url+'?preset=shader-space-grid',{waitUntil:'domcontentloaded'});
  const A='file:presets/shader-space-grid.frag', B='file:presets/terrain-history.js';
  const waitForVisual=value=>page.waitForFunction(id=>window.presentations.at(-1)===id,value,{timeout:20000});
  await waitForVisual(A);
  await page.waitForFunction(()=>!visualTransition.active);
  await page.evaluate(()=>{
   $('stage-star').click();$('stage-star').click();
   $('render-quality').dispatchEvent(new Event('change'));
  });
  await page.waitForTimeout(1200);
  await page.evaluate(value=>presetLibrary.load(value,{selectionKind:'manual'}),B);
  await waitForVisual(B);
  await page.waitForTimeout(process.env.PUTS_TEST_GTM?5500:300);
  const result=await page.evaluate(()=>{
   const events=dataLayer.filter(a=>a[0]==='event').map(a=>[a[1],a[2].visual_id,a[2].result||a[2].selection_kind,a[2].visible_seconds]);
   const usage=JSON.parse(localStorage.getItem('putsputs-usage-v1'));
   return {events,usage,presentations};
  });
  const named=name=>result.events.filter(a=>a[0]===name);
  assert.deepEqual(tags,['GTM-PJ3JHMZ6']);
  assert.deepEqual(errors,[]);
  assert.deepEqual(result.presentations,[A,B]);
  assert.equal(result.usage.changes,1);
  assert.equal(named('app_ready').length,1);
  assert.deepEqual(named('visual_ready').map(e=>e.slice(1,3)),[['shader-space-grid','link'],['terrain-history','manual']]);
  assert.deepEqual(named('favorite_change').map(e=>e.slice(1,3)),[['shader-space-grid','added'],['shader-space-grid','removed']]);
  assert.equal(named('visual_end').length,1);
  const seconds=named('visual_end')[0][3];
  assert.ok(seconds>=1 && Math.abs(seconds-result.usage.times[A]/1000)<.1);
  if(process.env.PUTS_TEST_GTM){
   const wire=name=>hits.filter(h=>h[0]===name);
   assert.equal(wire('page_view').length,1);
   assert.deepEqual(wire('favorite_change').map(h=>h.slice(1,3)),[['shader-space-grid','added'],['shader-space-grid','removed']]);
   assert.deepEqual(wire('visual_end').map(h=>[h[1],Number(h[3])]),[['shader-space-grid',seconds]]);
   console.log('Intercepted GTM hits validated:',hits.length);
  }
  await page.evaluate(()=>{codeEditor.setValue(codeEditor.getValue()+'\n// user edit');$('run').click();});
  await waitForVisual('');
  assert.equal(await page.evaluate(()=>dataLayer.filter(e=>e[1]==='visual_ready').at(-1)[2].visual_id),'custom');
  // Exercise the real controls and draw/commit ordering, including a worker
  // preset above and an independently switchable group of effects below.
  const firstSlice=await page.evaluate(()=>dataLayer.find(a=>a[1]==='usage_slice')[2]);
  assert.equal(firstSlice.visual_id,'shader-space-grid');
  assert.match(firstSlice.variant_id,/^m\d/);
  assert.equal(firstSlice.duration_seconds,seconds);
  const storm='file:presets/shader-storm.js';
  await page.goto(url+'?preset=shader-storm',{waitUntil:'domcontentloaded'});
  await waitForVisual(storm);
  await page.waitForFunction(()=>!visualTransition.active);
  const totals=await page.evaluate(async()=>{
   const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
   async function frames(count){for(let i=0;i<count;i++)await next();}
   const events=name=>dataLayer.filter(a=>a[1]===name).map(a=>a[2]);
   const rain=document.querySelector('#model-picker .effect-switch');
   const other=[...$('quick-model').querySelectorAll('.variant-choice')].find(b=>b.ariaPressed!=='true');
   const samples=[];
   await frames(5);
   if(rain.ariaPressed==='true'){rain.click();await frames(6);}
   rain.click();
   await frames(8);
   samples.push(rain.ariaPressed);
   other.click();
   await frames(8);
   samples.push(other.ariaPressed);
   $('quick-variation').children[2].click();
   await frames(8);
   rain.click();
   await frames(8);
   samples.push(rain.ariaPressed);
   window.dispatchEvent(new Event('pagehide'));
   return {samples,slices:events('usage_slice'),effects:events('effect_slice'),
    runs:events('usage_end'),visuals:events('visual_end')};
  });
  assert.deepEqual(totals.samples,['true','true','false']);
  assert.equal(totals.visuals.length,1);
  assert.equal(totals.slices.length,3,JSON.stringify(totals.slices));
  assert.notEqual(totals.slices[0].variant_id,totals.slices[1].variant_id);
  assert.equal(totals.slices[2].style_id,'vivid');
  const manual=totals.runs.filter(e=>e.effect_id==='fx5_chuva'&&e.use_origin==='manual');
  assert.equal(manual.length,1,JSON.stringify(totals.runs));
  const sum=rows=>rows.reduce((sum,e)=>sum+e.duration_seconds,0);
  const activeRain=totals.effects.filter(e=>e.effect_id==='fx5_chuva'&&e.effect_state==='on');
  assert.equal(activeRain.length,4);
  assert.equal(activeRain[0].use_origin,'link');
  assert.ok(activeRain[0].duration_seconds>0);
  assert.ok(Math.abs(sum(activeRain.filter(e=>e.use_origin==='manual'))-manual[0].duration_seconds)<.003);
  assert.ok(Math.abs(sum(totals.slices)-totals.visuals[0].visible_seconds)<.003);
  // Inject a generated test tone into the normal capture path. Never
  // ask for permission to use a physical microphone or a desktop stream.
  await page.evaluate(async()=>{
   const engine=new AudioContext();
   await engine.resume();
   const output=engine.createMediaStreamDestination(),tone=engine.createOscillator();
   tone.connect(output);tone.start();
   navigator.mediaDevices.getUserMedia=async()=>output.stream;
   await capture('mic');
  });
  await page.waitForFunction(()=>dataLayer.some(a=>a[1]==='audio_live'&&a[2].audio_kind==='mic'),null,{timeout:12000});
  await page.evaluate(()=>disconnect());
  await page.waitForFunction(()=>dataLayer.some(a=>a[1]==='usage_end'&&a[2].audio_kind==='mic'));
  const mic=await page.evaluate(()=>dataLayer.find(a=>a[1]==='usage_end'&&a[2].audio_kind==='mic')[2]);
  assert.equal(mic.end_reason,'disconnect');
  assert.ok(mic.signal_seconds>=2&&mic.signal_seconds<=mic.duration_seconds+.001);
  await page.goto(url+'?preset=travessia&world=bruma&travel=hold',{waitUntil:'domcontentloaded'});
  await waitForVisual('file:presets/travessia.js');
  await page.evaluate(()=>$('quick-model').querySelectorAll('.variant-choice')[1].click());
  await page.waitForFunction(()=>state.cut&&!state.cut.switched);
  assert.equal(await page.evaluate(()=>dataLayer.filter(a=>a[1]==='usage_slice').length),0);
  await page.waitForFunction(()=>state.world===1&&!state.cut);
  const worlds=await page.evaluate(()=>{
   window.dispatchEvent(new Event('pagehide'));
   return dataLayer.filter(a=>a[1]==='usage_slice').map(a=>[a[2].variant_id,a[2].variant_origin]);
  });
  assert.deepEqual(worlds,[['journey_world_0','link'],['journey_world_1','manual']]);
  assert.deepEqual(errors,[]);
  console.log('OK: Travessia waits for the actual cut');
  console.log('OK: synthetic microphone, active signal and disconnect');
  console.log('OK: committed effects, model, style, worker and one shader exposure');
  console.log('OK: first frame, reload, favorite +/-, manual switch, local and GA duration',seconds);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
