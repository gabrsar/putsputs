// ./dev.sh && node tests/visual-recorder-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const url='http://localhost:7777/';

// A dark blue field makes any white UI outside the watermark easy to detect.
const shader=`#version 300 es
precision highp float;
uniform float iTime;
out vec4 color;
void main(){color=vec4(.04,.24,.6+.12*sin(iTime*4.),1.);}`;

(async()=>{
 // Chrome's silent output keeps the recording clock alive on unattended hosts.
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-audio-output','--enable-gpu']});
 try{
  const errors=[];
  async function openPage(capability='normal'){
   const page=await browser.newPage({locale:'pt-BR',viewport:{width:960,height:540}});
   page.setDefaultTimeout(10000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
   await page.addInitScript(capability=>{
    localStorage.setItem('putsputs-ui-pinned','yes');
    localStorage.setItem('putsputs-analytics','no');
    if(capability==='no-recorder')window.MediaRecorder=undefined;
    if(capability==='no-capture')HTMLCanvasElement.prototype.captureStream=undefined;
    if(capability==='no-mime'||capability==='webm'){
     const supported=MediaRecorder.isTypeSupported.bind(MediaRecorder);
     MediaRecorder.isTypeSupported=type=>(capability==='webm'&&type.startsWith('video/webm')&&supported(type));
    }
    const capture=HTMLCanvasElement.prototype.captureStream;
    if(capture)HTMLCanvasElement.prototype.captureStream=function(...args){
     const stream=capture.apply(this,args);
     window.recordStream=stream;
     return stream;
    };
   },capability);
   await page.route('**/presets/shader-menger.frag*',route=>route.fulfill({body:shader,contentType:'text/plain'}));
   // Never play the opening sample.
   await page.route('**/assets/audio/*',route=>route.abort());
   return page;
  }
  let page=await openPage();
  for(const [renderer,format] of [['worker','MP4'],['webgl','MP4'],['canvas','MP4'],['canvas','WebM']]){
   if(format==='WebM'){await page.close();page=await openPage('webm');}
   const record=page.locator('#record-visual');
   const mobile=renderer==='webgl';
   const width=mobile?391:960,height=mobile?845:540;
   await page.setViewportSize({width,height});
   await page.goto(url+'?preset=shader-menger&renderer='+renderer,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof state!=='undefined'&&state.stageShader&&drawCode&&sketch.frameCount>5);
   if(renderer!=='canvas')await page.waitForSelector('#stage .direct-webgl-stage');
   if(renderer==='worker')assert(await page.locator('#stage [data-renderer=worker]').count());
   await page.setInputFiles('#upload','assets/audio/stream.mp3');
   await page.waitForFunction(()=>mode==='live'&&a.level>.001);
   assert(await record.evaluate(el=>el.parentElement.nextElementSibling.id==='track-picker'&&el.getBoundingClientRect().right<=innerWidth));
   if(renderer==='worker'){
    await page.click('#full');
    await page.waitForSelector('#fullscreen-audio #record-visual');
    assert(await record.evaluate(el=>el.parentElement.nextElementSibling.id==='fullscreen-track-picker'));
   }
   if(renderer==='canvas')await page.evaluate(()=>document.getElementById('stage').style.filter='grayscale(1)');
   assert.equal(await record.getAttribute('aria-label'),'Gravar visual com áudio em '+format);
   await record.click();
   await page.waitForFunction(()=>document.querySelector('#record-time').textContent==='00:01');
   assert.equal(await record.getAttribute('aria-pressed'),'true');
   assert(await record.evaluate(el=>{const timer=document.getElementById('record-stop');const a=timer.getBoundingClientRect(),b=el.getBoundingClientRect();return timer.nextElementSibling===el&&a.width>0&&a.right<=b.left&&Math.abs(a.y-b.y)<2;}));
   assert.equal(await record.getAttribute('aria-label'),'Parar e baixar '+format);
   assert.equal(await page.locator('#record-stop').getAttribute('aria-label'),'Parar e baixar '+format);
   const [download]=await Promise.all([page.waitForEvent('download'),page.click(mobile?'#record-stop':'#record-visual')]);
   assert.match(download.suggestedFilename(),new RegExp('^putsputs-.*\\.'+format.toLowerCase()+'$'));
   const bytes=await fs.readFile(await download.path());
   if(format==='MP4'){
    assert.equal(bytes.toString('ascii',4,8),'ftyp');
    assert(bytes.includes('avc1'));
    assert(bytes.includes('mp4a'));
   }else{
    assert.equal(bytes.subarray(0,4).toString('hex'),'1a45dfa3');
    assert(bytes.includes('webm'));
    assert(bytes.includes('A_OPUS'));
    assert(['V_VP8','V_VP9','V_AV1'].some(codec=>bytes.includes(codec)));
   }
   assert.equal(await page.locator('#record-status a').textContent(),'Baixar '+format);
   assert.equal(await record.getAttribute('aria-label'),'Gravar visual com áudio em '+format);
   assert.equal(await record.getAttribute('aria-pressed'),'false');
   assert.deepEqual(await page.evaluate(()=>recordStream.getTracks().map(t=>[t.kind,t.readyState]).sort()),
    [['audio','ended'],['video','ended']]);
   const audio=await page.evaluate(async()=>{
    const file=await fetch(document.querySelector('#record-status a').href);
    const decoded=await context.decodeAudioData(await file.arrayBuffer());
    return {channels:decoded.numberOfChannels,signal:decoded.getChannelData(0).some(value=>Math.abs(value)>.001)};
   });
   assert.deepEqual(audio,{channels:2,signal:true});

   // Decode the video offered by the fallback download link.
   const frame=await page.evaluate(async()=>{
    const video=document.createElement('video');
    video.muted=true;
    video.src=document.querySelector('#record-status a').href;
    const presented=new Promise(resolve=>video.requestVideoFrameCallback(resolve));
    await video.play();
    await presented;
    video.pause();
    const canvas=document.createElement('canvas');
    const w=canvas.width=video.videoWidth,h=canvas.height=video.videoHeight;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(video,0,0);
    const pixels=ctx.getImageData(0,0,w,h).data;
    let logo=0,other=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     if(pixels[4*(y*w+x)]<135)continue;
     if(x>w*.8&&y>h*.9)logo++;
     else other++;
    }
    const center=4*((h>>1)*w+(w>>1));
    return {logo,other,w,h,red:pixels[center],blue:pixels[center+2]};
   });
   assert.equal(frame.w,width-width%2);
   assert.equal(frame.h,height-height%2);
   assert(frame.logo>20,JSON.stringify(frame));
   assert.equal(frame.other,0,'UI leaked into the video');
   if(renderer==='canvas')assert(frame.red>25&&Math.abs(frame.red-frame.blue)<6,JSON.stringify(frame));
   else assert(frame.blue>90&&frame.red<30,JSON.stringify(frame));
   console.log(renderer,frame.w+'×'+frame.h,format+', audio, watermark and UI isolation passed');
  }
  const record=page.locator('#record-visual');
  await page.evaluate(()=>{HTMLCanvasElement.prototype.captureStream=()=>{throw Error('Capture unavailable');};});
  await record.click();
  await page.waitForFunction(()=>document.querySelector('#record-status').textContent.includes('Tente novamente'));
  assert.equal(await record.getAttribute('aria-pressed'),'false');
  assert(await record.isEnabled());
  await page.close();
  for(const capability of ['no-recorder','no-capture','no-mime']){
   page=await openPage(capability);
   await page.goto(url+'?preset=fft-playground',{waitUntil:'domcontentloaded'});
   const unavailable=page.locator('#record-visual');
   await page.waitForFunction(()=>document.querySelector('#record-visual').getAttribute('aria-disabled')==='true');
   assert.equal(await unavailable.getAttribute('aria-pressed'),'false');
   const slash=page.locator('#record-visual path').first();
   assert(await slash.isVisible(),'Unavailable icon must show a visible path');
   await unavailable.hover();
   const hint=page.locator('#puts-control-hint');
   await hint.waitFor({state:'visible'});
   assert.equal(await hint.locator('.control-hint-heading').textContent(),'Gravação indisponível');
   assert.match(await hint.locator('.control-hint-detail').textContent(),/Este navegador/i);
   await page.close();
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
