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
  console.log('OK: first frame, reload, favorite +/-, manual switch, local and GA duration',seconds);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
