// Hold one real GL link open long enough to exercise the loader on a warm GPU.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540},locale:'pt-BR',reducedMotion:'no-preference'});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().addCookies([{url,name:'putsputs-intro-v1',value:'done'}]);
  await page.addInitScript(()=>{
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('putsputs-ui-pinned','yes');
   const proto=WebGL2RenderingContext.prototype;
   const get=proto.getProgramParameter,extension=proto.getExtension;
   const gate={COMPLETION_STATUS_KHR:0x91b1},fallback=new WeakSet();
   proto.getExtension=function(name){
    const supported=extension.call(this,name);
    if(!supported&&name==='KHR_parallel_shader_compile'&&window.delayLink){
     fallback.add(this);return gate;
    }
    return supported;
   };
   proto.getProgramParameter=function(program,flag){
    if(flag===gate.COMPLETION_STATUS_KHR&&window.delayLink&&(!window.held||window.held===program)){
     window.held=program;
     return false;
    }
    if(flag===gate.COMPLETION_STATUS_KHR&&fallback.has(this))return true;
    return get.call(this,program,flag);
   };
  });
  await page.goto(url+'?preset=fft-playground',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof drawCode==='function'&&a.presetParams&&$('visual-loading').hidden);
  const loading=page.locator('#visual-loading');
  await page.evaluate(()=>{
   window.delayLink=true;
   window.outgoing=drawCode;
   presetLibrary.load('file:presets/shader-nebula-drift.js');
  });
  await loading.waitFor();
  await page.waitForFunction(()=>!!window.held);
  const start=await page.evaluate(()=>visualTime);
  assert.deepEqual(await loading.evaluate(el=>[getComputedStyle(el).pointerEvents,el.getAnimations({subtree:true}).length,drawCode===outgoing]),['none',4,true]);
  await page.waitForFunction(start=>visualTime>start+.05,start);
  await page.locator('#deck-next').click();
  const key=await page.inputValue('#preset');
  assert.notEqual(key,'file:presets/shader-nebula-drift.js');
  await page.evaluate(()=>window.delayLink=false);
  await page.waitForFunction(key=>drawCode.analyticsPreset===key&&$('visual-loading').hidden,key);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>drawCode.analyticsPreset),key);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{
   window.held=null;window.delayLink=true;
   presetLibrary.load('file:presets/vfd.js');
  });
  await loading.waitFor();
  await page.waitForFunction(()=>!!window.held);
  assert.equal(await loading.evaluate(el=>el.getAnimations({subtree:true}).length),0);
  await page.evaluate(()=>window.delayLink=false);
  await page.waitForFunction(()=>drawCode.analyticsPreset==='file:presets/vfd.js'&&$('visual-loading').hidden);
  // A failed compilation must leave the last usable scene navigable.
  await page.evaluate(()=>{
   codeEditor.setValue('#version 300 es\nprecision highp float;\nout vec4 color;\nvoid main(){color=unknownVariable;}');
   apply();
  });
  await page.waitForFunction(()=>$('error').textContent&&$('visual-loading').hidden);
  assert.equal(await page.evaluate(()=>drawCode.analyticsPreset),'file:presets/vfd.js');
  assert.deepEqual(errors,[]);
  console.log('OK: rendering during delayed compilation, skip, stale results, reduced motion and error recovery.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
