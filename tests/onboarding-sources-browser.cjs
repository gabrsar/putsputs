// Run with ./dev.sh active. All media, including radio, stays local to the test.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/?intro=1';
const fixture='assets/audio/brown-noise.mp3';

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 const errors=[];
 try{
  for(const choice of ['sample','radio','file','mic']){
   const motion=choice==='radio';
   const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,
    locale:motion?'en':'pt-BR',reducedMotion:motion?'no-preference':'reduce'});
   page.on('pageerror',error=>errors.push(error.message));
   page.setDefaultTimeout(10000);
   await page.route('**/*',route=>{
    const request=route.request();
    if(request.resourceType()==='media')return route.fulfill({
     path:fixture,contentType:'audio/mpeg',headers:{'Access-Control-Allow-Origin':'*'}
    });
    return request.url().startsWith('http://localhost:7777/')?route.continue():route.abort();
   });
   const step=name=>page.waitForFunction(name=>document.documentElement.dataset.intro===name,name);
   const tap=selector=>page.tap(selector);
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await tap('#intro-start');
   await step('listening');
   await page.touchscreen.tap(150,300);
   await step('visual');
   await tap('#deck-next');
   await step('music');
   await tap('#track-picker');
   await step('choose');
   await page.waitForSelector('.radio-station');
   assert.equal(await page.locator('.intro-note svg:visible').count(),3);
   if(choice==='sample'){
    for(const [width,height] of [[320,568],[844,390],[1366,768]]){
     await page.setViewportSize({width,height});
     const aligned=await page.evaluate(()=>[...document.querySelectorAll('.intro-note')].every(note=>{
      const text=note.querySelector('span').getBoundingClientRect();
      const target=note.nextElementSibling.getBoundingClientRect();
      const bounds=document.querySelector('#intro-sources').getBoundingClientRect();
      return !note.getAnimations({subtree:true}).length && text.top>=0 && text.left>=0 &&
       Math.max(text.bottom,target.bottom)<=bounds.bottom && target.right<=innerWidth &&
       (text.right<=target.left||text.bottom<=target.top);
     }));
     assert.ok(aligned,`Overlapping or clipped instructions at ${width} × ${height}`);
    }
    await page.keyboard.press('Escape');
    await step('music');
    assert.equal(await page.locator('.intro-note').count(),0);
    await tap('#track-picker');
    await step('choose');
    await tap('.intro-sample');
   }else if(choice==='radio'){
    assert.equal(await page.locator('.intro-note span').first().textContent(),'Quick demos! Give one a try!');
    await tap('.radio-station');
   }else{
    await tap('#system');
    await page.waitForSelector('#capture-guide[open]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#capture-guide',{state:'hidden'});
    await step('choose');
    await tap('#system');
    if(choice==='file'){
     await tap('#capture-guide-file');
     await page.setInputFiles('#upload',fixture);
    }else{
     await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>context.createMediaStreamDestination().stream;});
     await tap('#capture-guide-mic');
    }
   }
   await step(undefined);
   assert.equal(await page.locator('#intro-sources,.intro-note').count(),0);
   assert.equal(await page.isVisible('#source-panel'),false);
   await tap('#track-picker');
   assert.ok(await page.isVisible('#system'));
   assert.equal(await page.getAttribute('#system','aria-describedby'),null);
   await page.close();
   console.log('Passed:',choice);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
