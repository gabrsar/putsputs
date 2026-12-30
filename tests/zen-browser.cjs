// Run against the local server with node tests/zen-browser.cjs.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 const errors=[];
 try{
  for(const shortcut of [false,true]){
   const page=await browser.newPage({locale:'pt-BR',viewport:{width:shortcut?375:1180,height:740},
    reducedMotion:shortcut?'reduce':'no-preference'});
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(10000);
   const mode=()=>page.evaluate(()=>presetLibrary.mode);
   const waitMode=key=>page.waitForFunction(key=>presetLibrary.mode===key,key);
   const click=selector=>page.click(selector);
   const warning=page.locator('#mode-warning');
   const zen=shortcut?'#relaxation-zen':'#mode-options [data-mode=zen]';
   await page.goto(url+(shortcut?'':'?preset=terrain-history'));
   await page.waitForFunction(()=>typeof drawCode==='function'&&!!displayedPreset);
   const initial=shortcut?'zen':'all',next=shortcut?'all':'zen';
   assert.equal(await mode(),initial);
   if(shortcut){
    await click('#track-picker');
    await click('#relaxation-options summary');
   }else{
    await click('#library-toggle');
    const catalog=await page.evaluate(()=>presetLibrary.entries().map(e=>({
     value:e.value,zen:presetLibrary.allows(e.value,'zen'),bright:presetLibrary.isIntense(e.value),milk:e.milkdrop
    })));
    assert.ok(catalog.length>100);
    assert.ok(catalog.every(e=>e.zen!==e.bright&&(!e.milk||e.bright)));
    assert.equal(await page.locator('.preset-card .mode-icon[data-intensity=zen]').count(),catalog.filter(e=>e.zen).length);
    assert.equal(await page.locator('.preset-card .mode-icon[data-intensity=intense]').count(),catalog.filter(e=>e.bright).length);
    await page.selectOption('#preset-category','intense');
    // The grouped Mandala card can be calm in All yet represent an intense
    // variant in this collection. Match full membership, grouping it once.
    const intense=await page.evaluate(()=>{
     const values=presetLibrary.entries({expandMandalas:true}).filter(e=>!e.archive&&!e.blocked&&presetLibrary.isIntense(e.value));
     const group=k=>presetLibrary.mandalas.has(k)?'mandala':k;
     const cards=[...document.querySelectorAll('.preset-card')].map(e=>e.dataset.preset);
     return {
      allIntense:cards.every(k=>presetLibrary.isIntense(k)),
      expected:[...new Set(values.map(e=>group(e.value)))].sort(),shown:cards.map(group).sort()
     };
    });
    assert.ok(intense.allIntense);
    assert.deepEqual(intense.shown,intense.expected);
   }
   await click(zen);
   await warning.waitFor();
   assert.equal(await mode(),initial);
   assert.match(await warning.innerText(),/Luzes brilhantes e efeitos estroboscópicos/);
   assert.equal(await warning.locator('svg').evaluate(el=>el.getAnimations({subtree:true}).some(a=>a.animationName==='trace-signal')),!shortcut);
   await page.keyboard.press('Escape');
   await warning.waitFor({state:'hidden'});
   assert.equal(await mode(),initial);
   await click(zen);
   await click('#mode-accept');
   await waitMode(next);
   if(!shortcut){
    assert.equal(await page.inputValue('#preset-category'),'all');
    assert.equal(await page.locator('.preset-card[data-preset*="milkdrop-"]').count(),0);
    assert.ok(await page.locator('.preset-card').count()>0);
   }
   await page.reload();
   await page.waitForFunction(()=>typeof drawCode==='function'&&!!displayedPreset);
   assert.equal(await mode(),next);
   await click('#library-toggle');
   await click('#mode-options [data-mode=zen]');
   await waitMode('zen');
   assert.equal(await warning.isVisible(),false);
   await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Zen classification, first click, cancellation, reduced motion and persistence passed.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
