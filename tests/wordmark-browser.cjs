// With the local server running: node tests/wordmark-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const base='http://localhost:7777/';

async function checkMark(page,selector){
 const mark=page.locator(selector);
 await mark.waitFor({state:'visible'});
 const result=await mark.evaluate(el=>{
  // The tutorial and static marks use a text node followed by a block.
  const top=el.firstChild,bottom=el.lastElementChild;
  const range=document.createRange();
  range.selectNodeContents(top);
  const a=range.getBoundingClientRect(),b=bottom.getBoundingClientRect();
  return {
   words:[top.textContent,bottom.textContent],
   colors:[getComputedStyle(top.nodeType===Node.TEXT_NODE?el:top).color,getComputedStyle(bottom).color],
   stacked:b.top>a.top+a.height*.5 && Math.abs(a.left-b.left)<2,
   fits:a.left>=0&&a.top>=0&&a.right<=innerWidth&&b.bottom<=innerHeight
  };
 });
 assert.deepEqual(result,{words:['puts','puts'],colors:['rgb(236, 255, 250)','rgb(129, 255, 224)'],stacked:true,fits:true},selector);
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
  for(const locale of ['pt-BR','ar']){
   const page=await browser.newPage({locale,reducedMotion:'reduce',viewport:{width:390,height:844},hasTouch:true});
   page.setDefaultTimeout(12000);
   await page.addInitScript(()=>{
    localStorage.setItem('putsputs-analytics','no');
    localStorage.setItem('putsputs-ui-pinned','yes');
   });
   await page.goto(base+'?intro=1',{waitUntil:'domcontentloaded'});
   await checkMark(page,'.intro-mark');
   await page.locator('#intro-skip').tap();
   await page.waitForSelector('html:not([data-intro])');
   await checkMark(page,'#about-toggle .brand-wordmark');
   assert.equal(await page.locator('#about-toggle').evaluate(el=>getComputedStyle(el).opacity),'1');
   await page.locator('#about-toggle').tap();
   await checkMark(page,'#about-title');
   await page.locator('#about-close').tap();
   await page.locator('#deck-more').tap();
   await page.locator('#full').tap();
   await page.waitForSelector('#fullscreen-audio');
   await checkMark(page,'.fullscreen-wordmark');
   const mark=await page.locator('.fullscreen-wordmark').boundingBox();
   const controls=await page.locator('#fullscreen-audio').boundingBox();
   assert(locale==='ar'?controls.x+controls.width<=mark.x:mark.x+mark.width<=controls.x,locale+' fullscreen overlap');
   await page.close();
  }
  console.log('Tutorial, header, About and fullscreen wordmarks passed in Portuguese and Arabic.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
