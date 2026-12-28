// ./dev.sh && node tests/reprise-interactions-browser.cjs
// Start with empty storage so that consent and the example coexist.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337';

async function exercise(browser,width,height,locale){
 const mobile=width<900;
 const page=await browser.newPage({viewport:{width,height},locale,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(12000);
 const focus=id=>page.waitForFunction(id=>document.activeElement?.dataset.action===id,id);
 const press=async id=>page.locator('.reprise-access [data-action="'+id+'"]').press('Enter');
 const key=k=>page.keyboard.press(k);
 const point=id=>page.evaluate(id=>{
  const v=state.reprise,r=shaderHost.canvas.getBoundingClientRect(),b=v.actions.find(item=>item.id===id);
  const x=r.left+(b.x+b.w/2)*r.width/v.width,y=r.top+(b.y+b.h/2)*r.height/v.height;
  if(document.elementFromPoint(x,y)!==shaderHost.canvas||v.actions.find(o=>o.hit(b.x+b.w/2,b.y+b.h/2))!==b)
   throw Error('Obscured action '+id+' at '+[x,y]+' under '+document.elementFromPoint(x,y)?.outerHTML.slice(0,100)+' / '+v.actions.find(o=>o.hit(b.x+b.w/2,b.y+b.h/2))?.id);
  return [x,y];
 },id);
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>state.reprise?.doc&&state.reprise.actions.some(a=>a.id==='playExample')&&!visualTransition.active);
  const xy=await point('playExample');
  if(mobile)await page.touchscreen.tap(...xy);else await page.mouse.click(...xy);
  await page.waitForFunction(()=>avsPlayer.canAudition&&avsPlayer.isPlaying&&!avsPlayer.isMuted);
  const notice=page.locator('#analytics-notice');
  if(await notice.isVisible())await notice.locator('[value=no]').click();
  await page.mouse.move(1,1);
  assert(await page.evaluate(()=>state.reprise.page==='intro'&&!state.reprise.actions.some(a=>a.id==='auto'||a.id==='chapter2')));
  await press('chapter1');
  await page.waitForFunction(()=>state.reprise.doc.scene===1&&state.reprise.doc.outgoing==null);
  await focus('chapter1');
  await key('ArrowUp');await focus('chapter0');await key('Enter');
  await page.waitForFunction(()=>state.reprise.doc.scene===0&&state.reprise.doc.outgoing==null);
  await focus('chapter0');
  await press('guide0');
  await page.waitForFunction(()=>state.reprise.zoom&&state.reprise.lens.span<.8);
  await press('guide0');
  await page.waitForFunction(()=>!state.reprise.zoom&&state.reprise.lens.span===1);
  await press('probe');
  await page.waitForFunction(()=>state.reprise.probe?.locked&&document.querySelector('[data-action=guide0]').getAttribute('aria-pressed')==='false');
  const before=await page.evaluate(()=>state.reprise.probe.from);
  await key('ArrowRight');
  await page.waitForFunction(before=>state.reprise.probe.from>before,before);
  await focus('probe');await key('Tab');await focus('isolate');
  await key('Enter');await page.waitForFunction(()=>!!state.reprise.fx.band);
  await page.waitForFunction(()=>state.reprise.lens.span<.5&&!state.reprise.actions.some(a=>a.id==='zoom'));
  await point('releaseProbe');
  await page.locator('#reprise-toggle').press('Enter');
  await page.locator('#reprise-source').click();
  await page.waitForFunction(()=>!$('source-panel').hidden&&document.activeElement===$('source-close'));
  await key('Escape');
  await page.waitForFunction(()=>$('source-panel').hidden&&state.reprise.controls==='shown');
  for(const name of ['isolate','releaseProbe'])await point(name);
  await press('releaseProbe');
  await page.waitForFunction(()=>!state.reprise.fx.band&&!state.reprise.probe&&state.reprise.lens.span===1);
  await focus('probe');
  await press('chapter4');
  await page.waitForFunction(()=>state.reprise.doc.scene===4&&state.reprise.doc.outgoing==null);
  assert(await page.evaluate(()=>!state.reprise.guide.targets.some(o=>o.id==='confidence')));
  await press('help');await key('ArrowDown');
  await focus('relatedTerm');await key('Enter');await key('Escape');
  await focus('help');await key('Tab');await focus('intro');
  assert.deepEqual(errors,[]);
  console.log('OK',locale,width,height);
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  for(const args of [[1280,800,'en'],[320,568,'pt-BR'],[568,320,'es'],[568,320,'ar']])await exercise(browser,...args);
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
