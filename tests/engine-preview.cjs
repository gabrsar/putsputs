const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  for(const mode of ['worker','unsupported','failed']){
   const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
   await page.addInitScript(mode=>{
    if(mode==='unsupported')window.Worker=undefined;
    if(mode==='failed')window.Worker=class{constructor(){throw Error('disabled')}};
   },mode);
   await page.goto(url+'?renderer=webgl&preset=shader-space-grid');
   await page.waitForFunction(()=>typeof drawCode==='function'&&drawCode.analyticsPreset.endsWith('shader-space-grid.frag'));
   const unexpected=[];
   await page.evaluate(()=>{$('watch-script').checked=false;});
   page.on('request',r=>{
    if(/\/(?:presets\/|shader-preview-worker|p5\.min\.js)/.test(r.url()))unexpected.push(r.url());
   });
   await page.evaluate(()=>{$('demo').click();$('library-toggle').click();});
   for(const name of ['Menger','Laser','Opal']){
    await page.fill('#preset-search',name==='Laser'?'difração de pista':name);
    // Search also returns variants whose labels contain the same word.
    const card=page.locator('[data-preset="file:presets/shader-'+name.toLowerCase()+'.'+(name==='Laser'?'js':'frag')+'"] .preset-art').first();
    await card.waitFor();
    const image=card.locator('img');
    await image.evaluate(img=>img.decode());
    const base=await image.getAttribute('src');
    assert.ok(base.includes('shader-'+name.toLowerCase()+'.webp'),base);
    await card.scrollIntoViewIfNeeded();
    const box=await card.boundingBox();
    await page.mouse.move(box.x+3,box.y+8);
    await page.waitForTimeout(250);
    const first=await image.getAttribute('src');
    await page.mouse.move(box.x+box.width-5,box.y+8);
    await page.waitForTimeout(1050);
    await image.evaluate(img=>img.decode());
    // Opal now exposes only effects. Hover excludes effects from its carousel.
    if(name==='Opal')assert.equal(await image.getAttribute('src'),base);
    else assert.notEqual(await image.getAttribute('src'),first);
    assert.equal(await card.locator('canvas').count(),0);
    await page.mouse.move(1,1);
    assert.equal(await image.getAttribute('src'),base);
   }
   assert.deepEqual(await page.evaluate(()=>[ShaderStudio.stageStats().users,ShaderStudio.stageStats().misses,$('error').textContent]),[1,1,'']);
   if(mode==='worker'){
    await page.fill('#preset-search','Ninho de Néon');
    // Explicit locale-independent selection of a shader with @choices.
    if(!await page.locator('.preset-art').count())await page.fill('#preset-search','Neon Nest');
    const card=page.locator('[data-preset="file:presets/motion-study-13.frag"] .preset-art').first();
    await card.locator('img').evaluate(img=>img.decode());
    await card.scrollIntoViewIfNeeded();
    const box=await card.boundingBox();
    await page.mouse.move(box.x+box.width-4,box.y+box.height/2);
    await card.locator('img[src$="--u-Arranjo-1.webp"]').waitFor();
    await card.locator('img').evaluate(img=>img.decode());
    assert.deepEqual(unexpected,[]);
    await page.mouse.click(box.x+box.width-4,box.y+box.height/2);
    await page.waitForFunction(()=>drawCode?.analyticsPreset?.endsWith('motion-study-13.frag')&&a.presetParams?.['uniform:Arranjo']===1);
    assert.equal(await page.locator('.preset-card').count(),0);
   }else await page.keyboard.press('Escape');
   if(mode!=='worker')assert.deepEqual(await page.evaluate(()=>[ShaderStudio.stageStats().users,ShaderStudio.stageStats().misses,$('error').textContent]),[1,1,'']);
   if(mode!=='worker')assert.deepEqual(unexpected,[]);
   assert.deepEqual(errors,[]);
   console.log(mode,'ok');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message,e.stack?.slice(-400));process.exitCode=1});
