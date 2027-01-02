// ./dev.sh && node tests/publication-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const local='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
  let approved,approvedOptions;
  for(const development of [true,false]){
   const base=development?local:'https://publication.test/';
   const page=await browser.newPage({locale:'pt-BR',viewport:{width:1100,height:720}});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.setDefaultTimeout(12000);
   if(!development)await page.route(base+'**',async route=>{
    const url=route.request().url().replace(base,local);
    await route.fulfill({response:await route.fetch({url})});
   });
   await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
   await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
   await page.goto(base+'?preset='+(development?'shader-warp-stars':'zen-line-atlas'));
   await page.waitForFunction(()=>typeof drawCode==='function'&&!!window.presetLibrary);
   const values=await page.evaluate(()=>presetLibrary.entries().map(e=>e.value));
   if(development){
    approved=await page.evaluate(()=>presetLibrary.entries().filter(e=>presetLibrary.isPublished(e.value)).map(e=>e.value));
    // The select retains hidden legacy options for stable catalog positions.
    approvedOptions=await page.evaluate(()=>Array.from(document.querySelectorAll('#preset option'),o=>o.value).filter(v=>presetLibrary.isPublished(v)));
    assert.equal(approved.length,115);
    assert(approved.includes('file:presets/voos-chase.js'));
    assert(approved.includes('file:presets/motion-study-15.frag'));
    assert(approved.includes('file:presets/pista-febre.js'));
    assert(approved.includes('file:presets/pista-nadir.js'));
    assert(approved.includes('file:presets/reprise.js'));
    assert(approved.includes('file:presets/reator.js'));
    assert(values.includes('file:presets/zen-line-atlas.frag'));
    assert.equal(await page.textContent('.preset-title-row .preset-release'),'PROD');
   }else{
    assert.deepEqual(values,approved);
    assert(approved.includes(await page.inputValue('#preset')));
    assert.deepEqual(await page.evaluate(()=>Array.from(document.querySelectorAll('#preset option'),o=>o.value)),approvedOptions);
    await page.evaluate(()=>presetLibrary.load('file:presets/zen-line-atlas.frag'));
    assert(approved.includes(await page.inputValue('#preset')));
   }
   await page.evaluate(()=>{presetLibrary.setMode('all');document.getElementById('library-toggle').click();});
   await page.waitForSelector('.preset-card');
   const tags=await page.locator('.preset-card .preset-release').allTextContents();
   if(development){
    assert(tags.includes('DEV')&&tags.includes('PROD'));
    assert.equal(tags.length,await page.locator('.preset-card').count());
    for(const [key,count] of [['dev',values.length-approved.length],['prod',approved.length],['all',values.length]]){
     await page.click('#release-filter [data-release='+key+']');
     assert.equal(await page.locator('.preset-card .preset-release svg').count(),count);
     if(key!=='all')assert.equal(await page.locator('.preset-card [data-release='+key+']').count(),count);
     if(key==='dev'){
      await page.fill('#preset-search','VFD');
      assert.equal(await page.locator('.preset-card[data-preset="file:presets/vfd.js"]').count(),0);
      await page.fill('#preset-search','');
     }
    }
    for(const tag of ['DEV','PROD']){
     await page.fill('#preset-search',':'+tag+':');
     const results=await page.locator('.preset-card .preset-release').allTextContents();
     assert(results.length&&results.every(label=>label===tag));
    }
   }else{
    assert.equal(tags.length,0);
    assert.equal(await page.locator('#release-filter,.preset-release').count(),0);
    const cards=await page.locator('.preset-card').evaluateAll(cards=>cards.map(card=>card.dataset.preset));
    assert.deepEqual(new Set(cards),new Set(approved));
    await page.goto(base+'?intro=0&preset=voos-chase&voos-model=0');
    await page.waitForFunction(()=>typeof state!=='undefined'&&state.flight?.engine?.mk4Ready&&state.flight.mem.time>1);
    assert.equal(await page.inputValue('#preset'),'file:presets/voos-chase.js');
    assert.equal(await page.textContent('#error'),'');
    await page.goto(base+'?preset=pista-nadir&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&pista-model=2');
    await page.waitForFunction(()=>typeof state!=='undefined'&&state.pista?.id==='nadir'&&state.pista.model===2);
    assert.equal(await page.inputValue('#preset'),'file:presets/pista-nadir.js');
    assert.equal(await page.textContent('#error'),'');
    await page.goto(base+'?preset=pista-febre&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&pista-model=0');
    await page.waitForFunction(()=>typeof state!=='undefined'&&state.pista?.id==='febre'&&state.pista.model===0);
    assert.equal(await page.locator('#quick-model .icon-option').count(),5);
    assert.equal(await page.textContent('#error'),'');
    await page.goto(base+'?preset=spectral-weave-lateral');
    await page.waitForFunction(()=>window.PresetLinks?.initialModel===32&&typeof drawCode==='function');
    assert.equal(await page.inputValue('#preset'),'file:presets/spectral-weave.js');
    assert.equal(await page.evaluate(()=>PresetSettings.model),32);
   }
   assert.deepEqual(errors,[]);
   console.log(base,values.length);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
