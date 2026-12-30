// Smoke the actual model buttons, in a disposable profile with motion reduced.
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:800,height:450},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=terrain-history');
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.rows?.length);
  const keys=await page.evaluate(()=>{
   $('demo').click();
   qualityControl.value='performance';
   return presetLibrary.entries({includeMerged:true}).map(e=>e.value).filter(value=>value.startsWith('file:'));
  });
  const requested=process.argv.slice(2);
  for(const key of keys){
   if(requested.length&&!requested.includes(key.split('/').pop().split('.')[0]))continue;
   try{
    await page.evaluate(key=>{window.lastDraw=drawCode;presetLibrary.load(key)},key);
    await page.waitForFunction(key=>drawCode!==window.lastDraw&&drawCode?.analyticsPreset===key&&!visualTransition.active,key,{timeout:12000});
    const result=await page.evaluate(async()=>{
     delete window.lastDraw;
     // Mandala slots swap the entire preset. Only in-place models should
     // keep this renderer. Exercise each slot as its own catalog entry.
     const buttons=[...document.querySelectorAll('.model-options:not(#mandala-models) button')];
     const first=drawCode;
     const painted=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     const clicks=[];
     for(const button of buttons){
      if(!button.isConnected||button.disabled)continue;
      const t=performance.now();
      button.click();
      await painted();
      clicks.push({name:button.getAttribute('aria-label')||button.title||button.textContent,model:PresetSettings.model,elapsed:Math.round(performance.now()-t)});
      if($('error').textContent||drawCode!==first)break;
     }
     return {clicks,rendererChanged:drawCode!==first,error:$('error').textContent};
    });
    if(errors.length)process.exitCode=1;console.log(JSON.stringify({key,...result,errors:errors.splice(0)}));
    if(result.error||result.rendererChanged)process.exitCode=1;
   }catch(error){console.error(key,error.message);process.exitCode=1;}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
