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

function assertProgressiveMp4(bytes,expectedSeconds){
 const uint32=offset=>bytes.readUInt32BE(offset);
 function boxes(start,end){
  const result=[];
  for(let offset=start;offset<end;){
   assert(end-offset>=8,'Incomplete MP4 box header');
   const size=uint32(offset);
   const type=bytes.toString('ascii',offset+4,offset+8);
   const header=size===1?16:8;
   const length=size===1?Number(bytes.readBigUInt64BE(offset+8)):size||end-offset;
   assert(length>=header&&length<=end-offset,`Invalid ${type} box size`);
   result.push({type,start:offset+header,end:offset+length});
   offset+=length;
  }
  return result;
 }
 function find(list,type){
  const box=list.find(box=>box.type===type);
  assert(box,`Missing ${type} box`);
  return box;
 }
 const children=box=>boxes(box.start,box.end);
 function version(box){
  const value=bytes[box.start];
  assert(value===0||value===1,`Unsupported ${box.type} version ${value}`);
  return value;
 }
 function duration(box,offset,scale){
  assert(scale>0,`${box.type} timescale must be positive`);
  const ticks=version(box)?Number(bytes.readBigUInt64BE(offset)):uint32(offset);
  const seconds=ticks/scale;
  const maximum=expectedSeconds===1?2:expectedSeconds+.9;
  assert(seconds>=expectedSeconds-.4&&seconds<maximum,
   `${box.type} duration ${seconds}s outside the expected range for a ${expectedSeconds}s recording`);
 }
 function readClock(box){
  const offset=box.start+(version(box)?20:12);
  const scale=uint32(offset);
  duration(box,offset+4,scale);
  return scale;
 }
 const file=boxes(0,bytes.length);
 const movie=find(file,'moov');
 const movieChildren=children(movie);
 const movieScale=readClock(find(movieChildren,'mvhd'));
 assert.equal(file[0].type,'ftyp');
 assert(file.indexOf(movie)<file.indexOf(find(file,'mdat')),'MP4 metadata must precede media data');
 assert(!file.some(box=>box.type==='moof'),'MP4 contains movie fragments');
 assert(!movieChildren.some(box=>box.type==='mvex'),'MP4 still declares movie fragments');
 const tracks=movieChildren.filter(box=>box.type==='trak').map(track=>{
  const trackChildren=children(track);
  const header=find(trackChildren,'tkhd');
  duration(header,header.start+(version(header)?28:20),movieScale);
  const media=children(find(trackChildren,'mdia'));
  readClock(find(media,'mdhd'));
  const table=children(find(children(find(media,'minf')),'stbl'));
  for(const type of ['stts','stsc'])assert(uint32(find(table,type).start+4)>0,`Empty ${type} table`);
  assert(uint32(find(table,'stsz').start+8)>0,'Missing MP4 samples');
  const offsets=table.find(box=>box.type==='co64')||find(table,'stco');
  assert(uint32(offsets.start+4)>0,'Missing MP4 chunk offsets');
  const handler=find(media,'hdlr').start+8;
  return bytes.toString('ascii',handler,handler+4);
 });
 assert.deepEqual(tracks.sort(),['soun','vide']);
}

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
   const deckActions=page.locator('#deck-actions');
   const deckMore=page.locator('#deck-more');
   const stop=page.locator('#record-stop');
   if(mobile){
    assert(await deckActions.isHidden());
    await deckMore.click();
    await deckActions.waitFor({state:'visible'});
    assert.equal(await deckMore.getAttribute('aria-expanded'),'true');
    assert(await deckActions.locator('#record-visual').isVisible());
   }else{
    assert(await record.evaluate(el=>el.parentElement.nextElementSibling.id==='track-picker'&&el.getBoundingClientRect().right<=innerWidth));
   }
   if(renderer==='worker'){
    await page.click('#full');
    await page.waitForSelector('#fullscreen-audio #record-visual');
    assert(await record.evaluate(el=>el.parentElement.nextElementSibling.id==='fullscreen-track-picker'));
   }
   if(renderer==='canvas')await page.evaluate(()=>document.getElementById('stage').style.filter='grayscale(1)');
   if(renderer!=='canvas')await page.evaluate(blocked=>{
    window.storedBytes=0;
    const open=indexedDB.open.bind(indexedDB);
    indexedDB.open=(name,...args)=>{
     if(blocked&&name==='putsputs-recording'){
      window.storageBlocked=true;
      throw new DOMException('Storage blocked','SecurityError');
     }
     return open(name,...args);
    };
    const get=IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get=function(key){
     const request=get.call(this,key);
     if(this.transaction.db.name==='putsputs-recording'){
      this.transaction.addEventListener('complete',()=>window.storedBytes+=request.result.size);
     }
     return request;
    };
   },mobile);
   assert.equal(await record.getAttribute('aria-label'),'Gravar visual com áudio em '+format);
   await record.click();
   await page.waitForFunction(()=>document.querySelector('#record-time').textContent==='00:01');
   assert.equal(await record.getAttribute('aria-pressed'),'true');
   if(mobile){
    assert(await deckActions.isHidden());
    assert.equal(await deckMore.getAttribute('aria-expanded'),'false');
    assert(await record.isHidden());
    assert(await stop.isVisible());
    assert(await stop.evaluate(el=>{
     const picker=document.getElementById('track-picker');
     const a=el.getBoundingClientRect(),b=picker.getBoundingClientRect();
     return !el.closest('#deck-actions')&&el.parentElement.nextElementSibling===picker&&
      a.left>=0&&a.right<=b.left&&b.right<=innerWidth&&a.top>=0&&a.bottom<=innerHeight&&
      a.top<b.bottom&&b.top<a.bottom;
    }),'Stop must stay visible beside the track picker with the deck menu closed');
   }else{
    assert(await record.evaluate(el=>{const timer=document.getElementById('record-stop');const a=timer.getBoundingClientRect(),b=el.getBoundingClientRect();return timer.nextElementSibling===el&&a.width>0&&a.right<=b.left&&Math.abs(a.y-b.y)<2;}));
   }
   assert.equal(await record.getAttribute('aria-label'),'Parar e baixar '+format);
   assert.equal(await page.locator('#record-stop').getAttribute('aria-label'),'Parar e baixar '+format);
   // Run past Chrome's first keyframe interval and also test genuinely short clips.
   const expectedSeconds=renderer==='canvas'?1:5;
   if(expectedSeconds===5)await page.waitForFunction(()=>document.querySelector('#record-time').textContent==='00:05');
   const [download]=await Promise.all([page.waitForEvent('download'),page.click(mobile?'#record-stop':'#record-visual')]);
   assert.match(download.suggestedFilename(),new RegExp('^putsputs-.*\\.'+format.toLowerCase()+'$'));
   const bytes=await fs.readFile(await download.path());
   if(renderer==='worker'){
    assert(await page.evaluate(()=>storedBytes>0),'Expected a completed part before stop');
    const count=await page.evaluate(()=>new Promise((resolve,reject)=>{
     const open=indexedDB.open('putsputs-recording');
     open.onerror=()=>reject(open.error);
     open.onsuccess=()=>{
      const db=open.result,request=db.transaction('parts').objectStore('parts').count();
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      db.close();
     };
    }));
    assert.equal(count,0,'Temporary recording entries remained after download');
   }
   if(mobile)assert(await page.evaluate(()=>window.storageBlocked),'Storage fallback was not exercised');
   if(format==='MP4'){
    assertProgressiveMp4(bytes,expectedSeconds);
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
   const frame=await page.evaluate(async seekNearEnd=>{
    const video=document.createElement('video');
    video.muted=true;
    video.src=document.querySelector('#record-status a').href;
    if(seekNearEnd){
     await new Promise((resolve,reject)=>{video.onloadedmetadata=resolve;video.onerror=reject;});
     video.currentTime=video.duration-.4;
     await new Promise((resolve,reject)=>{video.onseeked=resolve;video.onerror=reject;});
    }
    const presented=new Promise(resolve=>video.requestVideoFrameCallback((_,frame)=>resolve(frame.mediaTime)));
    await video.play();
    const mediaTime=await presented;
    video.pause();
    const canvas=document.createElement('canvas');
    const w=canvas.width=video.videoWidth,h=canvas.height=video.videoHeight;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(video,0,0);
    const pixels=ctx.getImageData(0,0,w,h).data;
    // Allow for video compression and antialiasing around both lines.
    let white=0,mint=0,whiteY=0,mintY=0,other=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=4*(y*w+x),r=pixels[i],g=pixels[i+1],b=pixels[i+2];
     if(x<=w*.8||y<=h*.9){if(r>=135)other++;continue;}
     if(g<180||b<150)continue;
     if(r>180&&Math.abs(g-r)<45){white++;whiteY+=y;}
     if(g-r>65){mint++;mintY+=y;}
    }
    const lineGap=mintY/mint-whiteY/white;
    const center=4*((h>>1)*w+(w>>1));
    return {white,mint,lineGap,other,w,h,mediaTime,red:pixels[center],blue:pixels[center+2]};
   },expectedSeconds===5);
   if(expectedSeconds===5)assert(frame.mediaTime>4,'Could not decode a frame near the end of the MP4');
   assert.equal(frame.w,width-width%2);
   assert.equal(frame.h,height-height%2);
   assert(frame.white>10&&frame.mint>10&&frame.lineGap>Math.min(width,height)*.02,JSON.stringify(frame));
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
   // The header reflows during startup.
   // Hold the pointer over the disabled control only once it has settled.
   await page.waitForFunction(()=>{
    const button=document.querySelector('#record-visual');
    const x=button.getBoundingClientRect().left;
    if(button.testLeft!==x){
     button.testLeft=x;button.testSince=performance.now();
    }
    return performance.now()-button.testSince>=350;
   });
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
