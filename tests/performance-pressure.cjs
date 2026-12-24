const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
 const url='http://localhost:7777/';
 const page=await b.newPage({viewport:{width:1540,height:880}});
 await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
 await page.goto(url+'?preset=wireframe-orbital');
 await page.waitForFunction(()=>typeof state!=='undefined'&&state.mesh);
 await page.evaluate(()=>$('demo').click());
 const cdp=await page.context().newCDPSession(page);
 for(const [rate,seconds]of [[1,4],[6,10],[1,25]]){
  await cdp.send('Emulation.setCPUThrottlingRate',{rate});
  for(let i=0;i<seconds;i++){
   const stats=await page.evaluate(async()=>{
    const t=performance.now(),n=sketch.frameCount,seq=a.analysisSequence;
    await new Promise(r=>setTimeout(r,1000));
    const dt=performance.now()-t;
    return {fps:Math.round(1000*(sketch.frameCount-n)/dt),reads:Math.round(1000*(a.analysisSequence-seq)/dt),scale:+a.renderScale.toFixed(2),quality:a.shaderTier,reason:a.qualityReason,cap:a.presentationLimit,error:$('error').textContent};
   });
   assert.equal(stats.error,'');console.log(JSON.stringify({rate,...stats}));
  }
 }
 await page.evaluate(()=>presetLibrary.load('file:presets/avs-dot-plane.js'));
 await page.waitForFunction(()=>state.batch&&!visualTransition.active);
 await page.evaluate(()=>state.batch.gl.getExtension('WEBGL_lose_context').loseContext());
 await page.waitForTimeout(1000);
 assert.ok(await page.evaluate(()=>state.batch.gl.isContextLost()&&drawCode.analyticsPreset.endsWith('avs-dot-plane.js')&&!$('error').textContent));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
