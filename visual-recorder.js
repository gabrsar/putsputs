// Only the rendered canvas and the already selected audio feed enter the recording.
window.VisualRecorder=(()=>{
 const stage=document.getElementById('stage');
 const button=document.getElementById('record-visual'),stopButton=document.getElementById('record-stop');
 const timer=document.getElementById('record-time'),status=document.getElementById('record-status');
 const failure='Não foi possível gravar o vídeo. Tente novamente.';
 const formats=[
  {name:'MP4',type:'video/mp4',ext:'mp4',codecs:['"avc1.42E028,mp4a.40.2"','"avc1,mp4a.40.2"','"avc1,opus"']},
  {name:'WebM',type:'video/webm',ext:'webm',codecs:['vp8,opus','vp9,opus']},
  {name:'MKV',type:'video/x-matroska',ext:'mkv'},
  {name:'Ogg',type:'video/ogg',ext:'ogv'}
 ];
 const fps=30,interval=1000/fps;
 let session,noticeTimer,support=detectSupport();

 // Probe without opening an audio context or capturing any frames.
 function detectSupport(){
  if(typeof window.MediaRecorder!=='function')
   return {reason:'Este navegador não permite gravar vídeo.'};
  if(typeof HTMLCanvasElement.prototype.captureStream!=='function')
   return {reason:'Este navegador não permite capturar a imagem do visual.'};
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  if(typeof AudioEngine?.prototype.createMediaStreamDestination!=='function')
   return {reason:'Este navegador não permite incluir o áudio na gravação.'};
  const options=[];
  for(const format of formats){
   for(const codecs of [...(format.codecs||[]),'']){
    const mimeType=codecs?format.type+';codecs='+codecs:format.type;
    if(MediaRecorder.isTypeSupported?.(mimeType))options.push({...format,mimeType});
   }
  }
  return {options,reason:'Este navegador não oferece um formato compatível para gravar vídeo com áudio.'};
 }

 function notice(content=''){
  clearTimeout(noticeTimer);
  status.replaceChildren();
  if(!content)return;
  status.append(content);
  noticeTimer=setTimeout(()=>notice(),content instanceof HTMLAnchorElement?15000:5000);
 }
 // A 1080p recording can add over 100 MB a minute. Let Chrome back completed
 // Blobs with temporary files. Never wait for storage to paint or to stop.
 function transaction(db,work){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('parts','readwrite');
   const request=work(tx.objectStore('parts'));
   tx.oncomplete=()=>resolve(request.result);
   tx.onabort=()=>reject(tx.error);
  });
 }
 async function storePart(s,chunks,i){
  if(s.stopping||s.writing||s.memoryOnly)return;
  s.writing=true;
  try{
   if(!s.db){
    const db=await new Promise((resolve,reject)=>{
     const open=indexedDB.open('putsputs-recording',1);
     open.onupgradeneeded=()=>open.result.createObjectStore('parts');
     open.onsuccess=()=>resolve(open.result);
     open.onerror=()=>reject(open.error);
    });
    if(session!==s)return db.close();
    s.db=db;
    db.onversionchange=()=>db.close();
    // Only an interruption between the two transactions can leave a record.
    await transaction(db,store=>store.delete(IDBKeyRange.upperBound([Date.now()-60000])));
   }
   const key=[Date.now(),Math.random()];
   await transaction(s.db,store=>store.add(chunks[i],key));
   // Read after commit to get a disk-backed Blob. Its reference stays valid
   // after deleting the entry, including during MP4 indexing and download.
   const part=await transaction(s.db,store=>{
    const read=store.get(key);
    store.delete(key);
    return read;
   });
   if(part?.size===chunks[i].size)chunks[i]=part;
  }catch{
   // Private browsing, quota failures or unavailable storage. The original
   // chunks are already in order, including any currently being written.
   s.memoryOnly=true;
  }finally{
   s.writing=false;
   if(session!==s)s.db?.close();
  }
 }
 async function download(chunks,format){
  let file=new Blob(chunks,{type:format.type});
  if(format.ext==='mp4'){
   button.disabled=true;
   // Preserve the original download if another browser uses a different layout.
   try{file=await window.finalizeRecordingMp4(file);}
   catch(error){console.warn('Keeping the original MP4 recording.',error);}
   finally{button.disabled=false;}
  }
  const link=document.createElement('a');
  const url=URL.createObjectURL(file);
  link.href=url;
  link.download='putsputs-'+new Date().toISOString().slice(0,19).replace(/[T:]/g,'-')+'.'+format.ext;
  link.textContent='Baixar '+format.name;
  // Keep a manual link available if the automatic download is blocked.
  notice(link);
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
 }
 function controls(active){
  const format=support.options?.[0];
  button.setAttribute('aria-pressed',String(active));
  stopButton.hidden=!active;
  if(!format){
   // Keep the reason reachable by hover, keyboard focus and long press.
   button.setAttribute('aria-disabled','true');
   button.setAttribute('aria-label','Gravação indisponível');
   button.setAttribute('aria-description',support.reason);
   return;
  }
  button.removeAttribute('aria-disabled');
  const stopLabel='Parar e baixar '+format.name;
  button.setAttribute('aria-label',active?stopLabel:'Gravar visual com áudio em '+format.name);
  stopButton.setAttribute('aria-label',stopLabel);
  if(!active&&format.name!=='MP4')button.setAttribute('aria-description','Este navegador não oferece gravação em MP4.');
  else button.removeAttribute('aria-description');
 }
 function clock(s){
  const seconds=Math.floor((s.elapsed+(s.runningSince==null?0:performance.now()-s.runningSince))/1000);
  const stamp=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  if(timer.textContent!==stamp)timer.textContent=stamp;
 }
 function release(s){
  clearInterval(s.clock);
  clearTimeout(s.wait);
  if(!s.writing)s.db?.close();
  s.track?.stop();
  s.external?.disconnect();
  if(s.audio){
   outputGain.disconnect(s.audio);
   s.audio.stream.getAudioTracks().forEach(track=>track.stop());
  }
  s.canvas.width=s.canvas.height=0;
  if(s.layers)s.layers.width=s.layers.height=0;
  session=null;
  controls(false);
  button.disabled=false;
 }
 function fail(s){
  if(s!==session)return;
  release(s);
  notice(failure);
 }
 function stop(){
  const s=session;
  if(!s||s.stopping)return;
  if(!s.recorder)return fail(s);
  s.stopping=true;
  button.disabled=stopButton.disabled=true;
  try{s.recorder.stop();}catch{fail(s);}
 }
 // Keep one stereo track for the whole file, including source changes. External
 // inputs bypass the speakers, so tap them separately without monitoring them.
 function syncInput(s){
  const track=mode==='remote'?window.remoteAudio.recordingTrack:stream?.getAudioTracks()[0];
  if(track===s.inputTrack)return;
  s.external?.disconnect();
  s.inputTrack=track;
  s.external=null;
  if(track?.readyState==='live'){
   s.external=context.createMediaStreamSource(new MediaStream([track]));
   s.external.connect(s.audio);
  }
 }
 async function start(){
  if(!support.options?.length)return notice(support.reason);
  if(window.avsPlayer?.visualPaused)return notice('Retome o visual para gravar.');
  if(mode==='remote'&&window.remoteAudio.connected&&!window.remoteAudio.recordingTrack)
   return notice('Reconecte a fonte de áudio nesta aba para gravar.');
  // Even dimensions for H.264. Fix the frame size across adaptive rescaling and preset changes.
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return notice(failure);
  const canvas=document.createElement('canvas');
  const scale=Math.min(window.devicePixelRatio||1,1920/Math.max(w,h),1080/Math.min(w,h));
  canvas.width=Math.max(2,2*Math.floor(w*scale/2));
  canvas.height=Math.max(2,2*Math.floor(h*scale/2));
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)return notice(failure);
  const s=session={canvas,ctx,style:getComputedStyle(stage),next:0,elapsed:0};
  notice();
  stopButton.disabled=false;
  controls(true);
  clock(s);
  s.wait=setTimeout(()=>fail(s),8000);
  try{
   await init();
   if(session!==s)return;
   const audio=context.createMediaStreamDestination();
   outputGain.connect(audio);
   s.audio=audio;
   syncInput(s);
  }catch{fail(s);}
 }
 function encode(s){
  const {canvas}=s,chunks=[];
  const manual=!!window.CanvasCaptureMediaStreamTrack?.prototype.requestFrame;
  s.stream=canvas.captureStream(manual?0:fps);
  s.track=s.stream.getVideoTracks()[0];
  s.stream.addTrack(s.audio.stream.getAudioTracks()[0]);
  const videoBitsPerSecond=Math.max(2500000,Math.round(canvas.width*canvas.height*7));
  // Some encoders reject the actual stream despite a positive MIME probe.
  while(support.options.length){
   const {mimeType}=support.options[0];
   try{
    s.recorder=new MediaRecorder(s.stream,{mimeType,videoBitsPerSecond,audioBitsPerSecond:192000});
    s.recorder.start(1000);
    break;
   }catch(error){
    if(error.name!=='NotSupportedError')throw error;
    support.options.shift();
   }
  }
  if(!support.options.length){
   release(s);
   return notice(support.reason);
  }
  const recorder=s.recorder,format=support.options[0];
  controls(true);
  recorder.ondataavailable=event=>{
   if(session!==s||!event.data.size)return;
   chunks.push(event.data);
   storePart(s,chunks,chunks.length-1);
  };
  recorder.onerror=()=>fail(s);
  recorder.onstop=()=>{
   if(session!==s)return;
   release(s);
   if(chunks.length)download(chunks,format);
   else notice(failure);
  };
  clearTimeout(s.wait);
  s.runningSince=performance.now();
  s.clock=setInterval(()=>clock(s),500);
 }
 function pause(){
  const s=session;
  if(!s||s.stopping||s.recorder?.state!=='recording')return;
  try{
   s.recorder.pause();
   s.elapsed+=performance.now()-s.runningSince;
   s.runningSince=null;
   clock(s);
  }catch{fail(s);}
 }
 function watermark(ctx){
  const {width,height}=ctx.canvas;
  const size=Math.max(12,Math.round(Math.min(width,height)*.032)),margin=Math.round(size*.85);
  ctx.save();
  ctx.font='900 '+size+'px Arial, sans-serif';
  ctx.letterSpacing=(-.075*size)+'px';
  ctx.textAlign='right';
  ctx.textBaseline='bottom';
  ctx.lineJoin='round';
  ctx.lineWidth=size*.10;
  ctx.strokeStyle='rgba(0,0,0,.36)';
  const x=width-margin,y=height-margin;
  ctx.strokeText('puts',x,y-size*.9);
  ctx.strokeText('puts',x,y);
  ctx.fillStyle='#ecfffa';
  ctx.fillText('puts',x,y-size*.9);
  ctx.fillStyle='#81ffe0';
  ctx.fillText('puts',x,y);
  ctx.restore();
 }
 function paint(s,host,direct){
  const {ctx,canvas}=s,{width,height}=canvas;
  const gl=direct&&stage.querySelector('.direct-webgl-stage');
  const source=gl||host;
  const overlay=gl&&gl.classList.contains('direct-webgl-overlay');
  const scale=Math.min(width/host.width,height/host.height);
  // Absorb rounding from odd sizes. Letterbox only when the aspect ratio changes.
  const w=width-host.width*scale<2?width:Math.round(host.width*scale);
  const h=height-host.height*scale<2?height:Math.round(host.height*scale);
  const x=Math.floor((width-w)/2),y=Math.floor((height-h)/2);
  ctx.fillStyle='#000';
  ctx.fillRect(0,0,width,height);
  // Apply stage filters once to the combined image, before adding the wordmark.
  let image=source;
  const stageFilter=s.style.filter;
  // Without a group filter or a transition, composite directly onto the
  // recording surface instead of copying a second full-size canvas.
  if((overlay&&stageFilter!=='none')||PresetSettings.switchingModel){
   const layers=s.layers??=document.createElement('canvas');
   if(layers.width!==w)layers.width=w;
   if(layers.height!==h)layers.height=h;
   const layer=layers.getContext('2d',{alpha:false});
   layer.clearRect(0,0,w,h);
   layer.filter=source.style.filter||'none';
   layer.drawImage(source,0,0,w,h);
   layer.filter='none';
   if(overlay)layer.drawImage(host,0,0,w,h);
   PresetSettings.compositeModel(layers);
   image=layers;
  }
  const filters=[image.style.filter,stageFilter].filter(value=>value&&value!=='none');
  ctx.filter=filters.join(' ')||'none';
  ctx.drawImage(image,x,y,w,h);
  ctx.filter='none';
  if(overlay&&image===source)ctx.drawImage(host,x,y,w,h);
  watermark(ctx);
 }
 function capture(host,direct){
  const s=session,now=performance.now();
  if(!s?.audio||s.stopping||now+.5<s.next||!host.width||!host.height)return;
  s.next+=(Math.floor((now+.5-s.next)/interval)+1)*interval;
  try{
   syncInput(s);
   paint(s,host,direct);
   if(!s.recorder)encode(s);
   else if(s.recorder.state==='paused'){
    s.recorder.resume();
    s.runningSince=now;
   }
   s.track.requestFrame?.();
  }catch{fail(s);}
 }
 controls(false);
 button.addEventListener('click',()=>session?stop():start());
 stopButton.addEventListener('click',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 return {get active(){return !!session&&!session.stopping;},capture,pause};
})();
