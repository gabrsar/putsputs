const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}});
 const url='http://localhost:7777/';
 await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
 await page.goto(url+'?preset=terrain-history');
 await page.waitForFunction(()=>typeof state!=='undefined'&&state.rows?.length);
 // Deliberate compile failure must leave the previous scene alive.
 await page.evaluate(()=>{document.getElementById('demo').click();codeEditor.setValue('#version 300 es\nprecision highp float;\nout vec4 color;\nvoid main(){color=unknownVariable;}');apply()});
 await page.waitForFunction(()=>document.getElementById('error').textContent,{},{timeout:5000});
 assert.equal(await page.evaluate(()=>drawCode.analyticsPreset),'file:presets/terrain-history.js');
 const cdp=await page.context().newCDPSession(page);
 for(let i=0;i<7;i++){
 for(const name of ['fft-playground','prism-tunnel','terrain-history']){
 const key='file:presets/'+name+'.js';
 await page.evaluate(key=>presetLibrary.load(key),key);
 await page.waitForFunction(key=>drawCode.analyticsPreset===key&&!visualTransition.active,key,{timeout:8000});
 await page.waitForTimeout(300);
 }
 await cdp.send('HeapProfiler.collectGarbage');
 const stats=await page.evaluate(()=>({
  rows:state.rows.length,history:visualHistory.length,stages:document.querySelectorAll('#stage .direct-webgl-stage').length,
  error:document.getElementById('error').textContent
 }));
 assert.equal(stats.error,'');
 assert.equal(stats.stages,1);
 assert.ok(stats.rows>5&&stats.history<=290);
 console.log(stats,await cdp.send('Runtime.getHeapUsage'));
 }
 }finally{await b.close()}
})();
