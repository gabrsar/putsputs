// Run against the local app with a fresh browser profile.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1120,height:630}});
  const url='http://localhost:7777/';
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=vfd&vfd-model=prototype&vfd-camera=macro');
  await page.waitForSelector('#stage canvas.direct-webgl-stage',{timeout:10000});
  await page.waitForFunction(()=>PresetSettings.tubeCamera===1&&PresetSettings.tubeRoute===1);
  assert.equal(await page.locator('button[title="Ultra Macro"]').count(),0);
  await page.evaluate(()=>document.querySelector('button[title="Variar"]').click());
  assert.match(page.url(),/vfd-camera=rithym/);
  assert.doesNotMatch(page.url(),/vfd-route=single/);
  await page.evaluate(()=>document.querySelector('button[title="Manter componente"]').click());
  assert.match(page.url(),/vfd-route=single/);
  await page.goto(url+'tests/vfd.html');
  const stats=await page.evaluate(async()=>{
   const gl=s.renderer.gl,seen=[],times=[];
   p.width=640;p.height=360;
   a.presetParams.tubeCamera=1;
   let i=0;
   function step(){
    sample(++i,1);draw();
    if(gl.getError()||gl.isContextLost())throw Error('Failed on '+s.id);
   }
   step();
   const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   for(let j=0;j<PutsVFD.models.length;j++){
    seen.push(s.id);
    s.camera.age=2.5;step();
    await new Promise(resolve=>requestIdleCallback(()=>resolve()));
    if(!s.next)throw Error('Next instrument missing '+JSON.stringify([j,s.pending,s.camera]));
    s.camera.age=30;step();
    s.camera.elapsed=s.camera.span;
    const start=performance.now();step();sync();times.push(performance.now()-start);
    s.camera.elapsed=s.camera.span;step();
   }
   if(s.id!==key||new Set(seen).size!==PutsVFD.models.length)throw Error('Incomplete tour');
   key='mirror';a.presetParams.tubeRoute=1;step();
   const info=s.signals.info;
   for(const [side,x] of [[0,144],[1,1056]]){
    for(const row of [1,2,3,0,0]){
     const [gw,gh,,rim]=PutsVFD.faces.mirror;
     const fit=Math.min(p.width/(gw+2*rim+44),p.height/(gh+2*rim+44));
     const fw=p.width/fit,fh=p.height/fit;
     a.mouse={clicked:true,inside:true,nx:.5+(x-600)/fw,ny:.5+(101+row*45-270)/fh};
     step();
     const value=s.signals[side?'mirrorDSP':'mirrorEQ'];
     if(row&&value!==row||s.signals.info!==info)throw Error('Selector missed');
    }
   }
   a.mouse=null;
   const macros=new Set();
   const hardware=s.hardware;
   for(let j=0;j<6;j++){
    s.camera.age=30;step();
    s.camera.elapsed=s.camera.span;step();
    s.camera.elapsed=s.camera.span;step();
    if(s.camera.point)macros.add(s.camera.point);
    if(s.id!==key||s.hardware!==hardware||s.next&&s.next.id!==key)throw Error('Single instrument escaped');
   }
   if(macros.size!==5)throw Error('Automatic close-ups missing');
   const age=s.camera.age,progress=s.camera.progress;
   a.level=0;s.signals.activity=0;a.detailMagnitude.fill(0);
   draw();
   if(s.camera.age!==age||s.camera.progress!==progress)throw Error('Motion during silence');
   if(s.signals.mirrorDSP!==3||s.signals.mirrorEQ!==3)throw Error('Mirror selection lost');
   a.presetParams.tubeCamera=1;a.presetParams.tubeCalm=1;
   step();s.camera.age=30;step();
   if(s.camera.pass||s.camera.clock)throw Error('Reduced motion');
   a.presetParams.tubeCamera=0;step();
   if(s.camera)throw Error('Fixed mode');
   times.sort((a,b)=>a-b);
   return {plates:seen.length,medianSwitchMs:times[Math.floor(times.length/2)],maxSwitchMs:times.at(-1)};
  });
  console.log(stats);
 }finally{await browser.close()}
})();
