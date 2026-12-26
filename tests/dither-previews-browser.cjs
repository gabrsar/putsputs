// Run with ./dev.sh && node tests/dither-previews-browser.cjs
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1280,height:720},reducedMotion:'reduce'});
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().addCookies([{url,name:'putsputs-intro-v1',value:'done'}]);
  await page.addInitScript(()=>{
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('putsputs-ui-pinned','yes');
   localStorage.setItem('putsputs-controls-intro','true');
   const prototype=CanvasRenderingContext2D.prototype;
   window.ditherThumbnailWrites={createImageData:0,putImageData:0,fillRect:0};
   for(const method of Object.keys(window.ditherThumbnailWrites)){
    const original=prototype[method];
    prototype[method]=function(...args){
     if(this.canvas.closest('.dither-picker'))window.ditherThumbnailWrites[method]++;
     return original.apply(this,args);
    };
   }
  });
  await page.goto(url+'?preset=fft-playground',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof drawCode==='function'&&$('visual-loading').hidden&&a.presetParams);

  const settings=page.locator('#settings-toggle');
  const trigger=page.locator('#quick-colors [data-palette=dither]');
  const quick=page.locator('#quick-colors .dither-picker');
  const studio=page.locator('#control-studio .dither-picker');
  const stageTile=page.locator('#stage-dither feImage');
  const thumbnail=(picker,kind)=>picker.locator('[data-pattern='+kind+']');
  const writes=()=>page.evaluate(()=>({...window.ditherThumbnailWrites}));
  const pixels=(picker,kind)=>thumbnail(picker,kind).locator('canvas').evaluate(canvas=>
   Array.from(canvas.getContext('2d').getImageData(0,0,40,32).data));
  const referenceBayer=colors=>page.evaluate(colors=>{
   const canvas=document.createElement('canvas');
   canvas.width=40;canvas.height=32;
   const ctx=canvas.getContext('2d'),bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
   for(let y=0;y<32;y++)for(let x=0;x<40;x++){
    const threshold=(bayer[(y%4)*4+x%4]+.5)/16,light=.08+.84*x/39;
    ctx.fillStyle=colors[Math.floor(light*(colors.length-1)+threshold)];
    ctx.fillRect(x,y,1,1);
   }
   return Array.from(ctx.getImageData(0,0,40,32).data);
  },colors);

  await settings.click();
  await trigger.hover();
  await quick.waitFor();
  const original=await pixels(quick,'bayer');
  assert.deepEqual(original,await referenceBayer(['#000000','#ffffff']));
  assert.deepEqual(await writes(),{createImageData:10,putImageData:10,fillRect:0});
  const defaultTile=await stageTile.getAttribute('href');
  await thumbnail(quick,'lines').hover();
  assert.notEqual(await stageTile.getAttribute('href'),defaultTile);
  assert.equal(await thumbnail(quick,'bayer').getAttribute('aria-pressed'),'true');
  await thumbnail(quick,'lines').click();
  assert.equal(await thumbnail(quick,'lines').getAttribute('aria-pressed'),'true');
  assert.equal(await page.inputValue('#stage-palette'),'dither');
  assert.deepEqual(await pixels(quick,'bayer'),original);
  assert.deepEqual(await writes(),{createImageData:10,putImageData:10,fillRect:0});

  await trigger.focus();
  await page.keyboard.press('ArrowUp');
  assert(await thumbnail(quick,'lines').evaluate(button=>button===document.activeElement));
  await page.keyboard.press('Escape');
  assert(await trigger.evaluate(button=>button===document.activeElement));

  await settings.click();
  await page.locator('#control-studio [data-tab=palette]').click();
  await studio.waitFor();
  assert.equal(await thumbnail(studio,'lines').getAttribute('aria-pressed'),'true');
  assert.deepEqual(await pixels(studio,'bayer'),original);
  assert.deepEqual(await writes(),{createImageData:10,putImageData:20,fillRect:0});
  await studio.locator('input[type=color]').first().evaluate(field=>{
   field.value='#123456';
   for(const type of ['input','change'])field.dispatchEvent(new Event(type,{bubbles:true}));
  });
  const edited=await referenceBayer(['#123456','#ffffff']);
  assert.notDeepEqual(edited,original);
  assert.deepEqual(await pixels(studio,'bayer'),edited);
  assert.deepEqual(await pixels(quick,'bayer'),edited);
  assert.deepEqual(await writes(),{createImageData:20,putImageData:40,fillRect:0});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({dither:'ok',pixels:'Bayer 4×4 before and after ink edit',selection:'hover, click, keyboard and second picker',writes:await writes()}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
