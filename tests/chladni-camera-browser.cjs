// Integration against the local server, independent of the user's player.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1280,height:720}});
  await page.addInitScript(()=>localStorage.setItem('putsputs-short-links','off'));
  const url='http://localhost:7777/';
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=science-chladni&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&sand-stage=lab&sand-camera=cinematic');
  const ready=()=>page.waitForFunction(()=>typeof state!=='undefined'&&state.stageShader?.completed>3,null,{timeout:12000});
  await ready();
  const settings=()=>page.evaluate(()=>[PresetSettings.sandStage,PresetSettings.sandCamera,$('error').textContent]);
  assert.deepEqual(await settings(),['lab','cinematic','']);
  const click=title=>page.locator('#model-picker button[aria-label="'+title+'"]').first().evaluate(el=>el.click(),null,{timeout:3000});
  await click('Macro');
  await click('Conjunto');
  assert.match(page.url(),/sand-camera=macro/);
  assert.match(page.url(),/sand-stage=ensemble/);
  await page.reload();await ready();
  assert.deepEqual(await settings(),['ensemble','macro','']);
  await click('Câmera fixa');
  await click('Solo');
  assert.deepEqual(await settings(),['solo','fixed','']);
  await click('Cinemática');
  await page.evaluate(()=>$('demo').click());
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>state.stageShader?.completed>25);
  assert.deepEqual(await settings(),['solo','cinematic','']);
  assert.deepEqual(errors,[]);
  console.log('Chladni stage, camera, share links and portrait playback passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
