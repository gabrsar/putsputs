// No external sends. Uses the real app and SDK in an isolated browser context.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const page=await browser.newPage(),reports=[];
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin===new URL(url).origin){
    if(u.pathname==='/app.js'){
     const response=await r.fetch();
     return r.fulfill({response,body:await response.text()+'\nwindow.testSentry=function testSentry(){throw new TypeError("private-file.mp3")};'});
    }
    return r.continue();
   }
   if(u.hostname==='o4512651570642944.ingest.us.sentry.io'&&u.pathname.endsWith('/envelope/')){
    const raw=r.request().postData();
    assert.doesNotMatch(raw,/private-file|private-query|private_token|secret-example|#version 300|memory-secret/);
    assert.equal(r.request().headers().referer,undefined);
    const event=JSON.parse(raw.split('\n')[2]);
    reports.push(event);
    return r.fulfill({status:200,body:'{}'});
   }
   return r.abort();
  });
  await page.goto(url+'?preset=shader-space-grid&test=private-query',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof displayedPreset==='string'&&displayedPreset.length);
  await page.evaluate(()=>{
   if(window.putsMetrics)throw Error('Unexpected localhost tracking');
   putsErrors.capture('draw','custom','unknown','dev');
   if(window.Sentry)throw Error('Consent required');
   putsErrors.consent(true);
   putsErrors.note('memory-secret');
   document.dispatchEvent(new Event('avs-preset-model-change'));
   putsErrors.note('transition_started');
   window.addEventListener('error',event=>putsErrors.capture('script','shader-space-grid','unknown','dev',event.error),{once:true});
   setTimeout(window.testSentry,0);
  });
  await page.waitForFunction(()=>window.Sentry?.getClient());
  await page.evaluate(()=>Sentry.flush(5000));
  assert.equal(reports.length,1);
  const event=reports[0];
  assert.equal(event.environment,'development');
  assert.equal(event.release,'putsputs@dev');
  assert.equal(event.exception.values[0].value,'PutsPuts script');
  assert.ok(event.exception.values[0].stacktrace.frames.some(f=>f.filename===url+'app.js'));
  assert.equal(event.tags.visual_id,'shader-space-grid');
  assert.equal(event.tags.recovery,'unknown');
  const stage=event.contexts.rendering;
  console.log('Stage',stage);
  assert.equal(stage.scope,'current_stage');
  assert.ok(Number.isFinite(stage.fps)&&Number.isFinite(stage.scale));
  assert.ok(['webgl','webgl_worker'].includes(stage.renderer));
  assert.deepEqual(event.breadcrumbs.map(item=>item.message),['model_changed','transition_started']);
  await page.evaluate(async()=>{
   for(let i=0;i<20;i++)putsErrors.note('quality_auto');
   await putsErrors.capture('shader_compile','secret-example','private-file','dev',
    new Error("ERROR: 0:42: 'private_token': undeclared identifier"),'fallback');
   await Sentry.flush(2000);
   putsErrors.consent(false);
   putsErrors.consent(true);
   await putsErrors.capture('draw','shader-space-grid','example','dev',new TypeError('Cannot read properties of null (private-file)'),'stopped');
   await Sentry.flush(2000);
  });
  assert.equal(reports.length,3);
  const compile=reports[1],draw=reports[2];
  assert.equal(compile.tags.visual_id,'custom');
  assert.equal(compile.tags.audio_kind,'unknown');
  assert.equal(compile.level,'warning');
  assert.equal(compile.contexts.diagnosis.glsl_line,42);
  assert.equal(compile.tags.reason,'undeclared_identifier');
  assert.equal(compile.breadcrumbs.length,12);
  assert.equal(draw.level,'fatal');
  assert.equal(draw.tags.reason,'missing_object');
  assert.equal(draw.breadcrumbs?.length??0,0);
  await page.evaluate(async()=>{
   putsErrors.consent(false);
   await putsErrors.capture('draw','custom','unknown','dev');
   await Sentry.flush(2000);
  });
  assert.equal(reports.length,3);
  console.log('OK',event.event_id,event.exception.values[0]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
