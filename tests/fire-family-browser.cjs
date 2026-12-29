// ./dev.sh && node tests/fire-family-browser.cjs
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
const params='&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&controls=1';
const key='file:presets/shader-fire.js';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1080,height:720}});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');
   localStorage.setItem('putsputs-analytics','no');
   if(!localStorage.getItem('avs-preset-looks-v1')){
    localStorage.setItem('avs-preset-looks-v1',JSON.stringify({
     'file:presets/doom-fire.js':{edits:{0:{heatLoss:.7,emberRate:0}}},
     'file:presets/fire-pilot.js':{edits:{0:{emberBass:95}}}
    }));
   }
  });
  async function ready(model){
   await page.waitForFunction(({key,model})=>typeof drawCode==='function'&&drawCode.analyticsPreset===key&&
    a.presetParams?.model===model&&!visualTransition.active&&
    !!state.pilot===!!(model&128)&&$('stage').querySelectorAll('.direct-webgl-stage').length===1,
    {key,model});
   const address=new URL(page.url()).searchParams;
   assert.equal(address.get('preset'),'shader-fire');
   assert.equal(address.get('fire-model'),String(model));
   assert.equal(await page.evaluate(()=>state.surface.gl.getError()),0);
   assert.equal(await page.textContent('#error'),'');
  }
  await page.goto(url+'?preset=doom-fire'+params);
  await ready(64);
  assert.deepEqual(await page.evaluate(()=>[a.presetParams.heatLoss,a.presetParams.emberRate,a.presetParams.emberBass]),[.7,0,95]);
  const entries=await page.evaluate(()=>presetLibrary.entries({includeMerged:true}).map(e=>e.value));
  assert.deepEqual(entries.filter(v=>/\/(shader-fire|fire-pilot|doom-fire)\.js$/.test(v)),[key]);
  const click=label=>page.locator('#control-studio').getByRole('button',{name:label,exact:true}).click();
  for(const [label,model] of [['Fogo frio',68],['Braseiro experimental',132],['Fogo quente',136],['Fogo em pixels',9],['Vórtices de ar',10],['Fogo volumétrico',8],['Braseiro',72]]){
   await click(label);
   await ready(model);
  }
  await page.reload();await ready(72);
  await page.goto(url+'?preset=fire-pilot'+params);
  await ready(128);
  assert.deepEqual(errors,[]);
  console.log('Fire links, saved controls, simulation switches and shared temperature passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
