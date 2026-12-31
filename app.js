'use strict';
const $=id=>document.getElementById(id);
const presets={
'01 · Órbita / feedback':`p.background(5, 8, 14, 24);
p.translate(p.width/2, p.height/2);
p.rotate(a.time * 0.12);
p.noFill();
for (let i=0; i<180; i++) {
  const angle = i / 180 * p.TWO_PI;
  const energy = a.spectrum[Math.floor(i/180*a.spectrum.length*0.3)] || 0;
  const r = 80 + a.bass*130 + energy*170;
  p.stroke(100+155*energy, 255, 130+100*Math.sin(angle+a.time), 180);
  p.line(Math.cos(angle)*r, Math.sin(angle)*r,
    Math.cos(angle+.025)*(r+15+energy*80),
    Math.sin(angle+.025)*(r+15+energy*80));
}`,
'02 · Osciloscópio':`p.background(4, 10, 18, 35);
p.noFill();
p.stroke(110, 255, 175);
p.strokeWeight(2);
p.beginShape();
for (let i=0; i<a.waveform.length; i+=2) {
  p.vertex(i/a.waveform.length*p.width,
    p.height/2+a.waveform[i]*p.height*.4);
}
p.endShape();`,
'03 · Túnel AVS':`p.background(5, 5, 15, 45);
p.translate(p.width/2, p.height/2);
p.noFill();
for(let j=0;j<30;j++) {
  const z=(j/30+a.time*.16)%1;
  const r=z*z*p.width;
  p.push();
  p.rotate(a.time*.3+j*.08+a.bass*.4);
  p.stroke(90+160*z, 100+a.mid*155, 255, z*255);
  p.strokeWeight(1+a.treble*4);
  p.rectMode(p.CENTER);
  p.rect(0,0,r,r);
  p.pop();
}`,
'04 · Partículas':`p.background(3, 8, 12, 30);
s.dots ||= Array.from({length:240},()=>({
  x:p.random(p.width), y:p.random(p.height), t:p.random(p.TWO_PI)
}));
p.noStroke();
for(const d of s.dots) {
  d.t += (p.noise(d.x*.004,d.y*.004,a.time*.1)-.5)*.2;
  const speed=(20+a.bass*180)*a.dt;
  d.x=(d.x+Math.cos(d.t)*speed+p.width)%p.width;
  d.y=(d.y+Math.sin(d.t)*speed+p.height)%p.height;
  p.fill(120+a.treble*135,255,170,200);
  p.circle(d.x,d.y,1+a.level*6);
}`};
const groupEngine=new AudioGroups($('audio-groups'));
let detailMagnitude=new Float32Array(2048);
const magnitudeTable = new Float64Array(256);
let magnitudeMinDb, magnitudeMaxDb;
function magnitudeByByte(minDb,maxDb){
 if(minDb!==magnitudeMinDb||maxDb!==magnitudeMaxDb){
  for(let byte=1;byte<256;byte++)magnitudeTable[byte]=Math.pow(10,(minDb+byte/255*(maxDb-minDb))/20);
  magnitudeMinDb=minDb;magnitudeMaxDb=maxDb;
 }
 return magnitudeTable;
}
const inputMagnitude=new Float32Array(2048);
let detailAnalyser,detailRaw=new Uint8Array(2048),detailSpectrum=new Float32Array(2048);
let stereoAnalysis;
let context,analyser,source,stream,media,url,outputGain,mode='silence',generation=0;
window.AntesePCM?.setFallback(()=>mode==='preview'?'limited':mode==='demo'?'synthetic':'idle');
let raw=new Uint8Array(1024),wave=new Float32Array(2048),demoMagnitude=new Float32Array(1024);
const a={spectrum:new Float32Array(1024),waveform:wave,bass:0,mid:0,treble:0,level:0,time:0,dt:0,sampleRate:48000,binHz:48000/2048};
// Radar tones use the output device directly so they cannot enter the FFT.
function playRadarBleep(pitch,strength,delay){
 if(mode==='demo'||!context||context.state!=='running'||document.hidden)return;
 if((media||mode==='preview')&&window.avsPlayer?.isMuted)return;
 const volume=Number($('music-volume').value)/100;
 if(!(volume>0))return;
 const start=context.currentTime+Math.max(0,delay);
 const length=.06+.10*strength;
 const tone=context.createOscillator(),envelope=context.createGain();
 const frequency=145*11**pitch;
 tone.frequency.setValueAtTime(frequency*1.11,start);
 tone.frequency.exponentialRampToValueAtTime(frequency,start+.039);
 envelope.gain.setValueAtTime(.0001,start);
 envelope.gain.exponentialRampToValueAtTime(.08*volume*strength**1.25+.0001,start+.008);
 envelope.gain.exponentialRampToValueAtTime(.0001,start+length);
 tone.connect(envelope);envelope.connect(context.destination);
 tone.onended=()=>{tone.disconnect();envelope.disconnect();};
 tone.start(start);tone.stop(start+length+.012);
}
$('stage').addEventListener('pointerdown',()=>{
 if(mode==='demo'||$('preset').value!=='file:presets/retro-scope.js'||!(a.presetParams?.model&16))return;
 const AudioEngine=window.AudioContext||window.webkitAudioContext;
 if(!AudioEngine)return;
 context??=new AudioEngine();
 if(context.state==='suspended')context.resume().catch(()=>{});
});
// Visual compression of normalized levels; not a calibrated dB measurement.
a.amplitude=value=>{
  const v=Math.max(0,Math.min(1,Number(value)||0));
  const scale=$('amplitude-scale').value;
  if(scale==='linear')return v;
  if(scale==='sqrt')return Math.sqrt(v);
  const curve=+$('amplitude-curve').value;
  return Math.log1p(curve*v)/Math.log1p(curve);
};
// Curvas aplicadas à amplitude física: não apenas ao percentual de uma FFT em dB.
a.visualLevel=db=>{
  if(!Number.isFinite(db)||db<=-80)return 0;
  const floor=1e-4,reference=Math.pow(10,-25/20);
  return a.amplitude(Math.max(0,Math.min(1,(Math.pow(10,db/20)-floor)/(reference-floor))));
};
a.energy=(lo,hi)=>{let start=Math.max(0,Math.ceil(lo/a.binHz)),end=Math.min(a.spectrum.length-1,Math.floor(hi/a.binHz)),sum=0;for(let i=start;i<=end;i++)sum+=a.spectrum[i];return sum/Math.max(1,end-start+1)};
// One transient message at a time. Recovery controls stay available independently.
let messageTimer;
function message(text,level='info'){
 clearTimeout(messageTimer);
 const error=level==='error';
 $('stage-alert').textContent=error?text:'';
 $('status').textContent=error?'':text;
 if(text)messageTimer=setTimeout(()=>message(''),error?9000:3000);
}
const liveAnalysis=createLiveAnalysis(a);
function resizeFFT(){const n=+$('fft').value;if(analyser)analyser.fftSize=n;if(wave.length!==n){liveAnalysis.stop();raw=new Uint8Array(n/2);wave=new Float32Array(n);a.spectrum=new Float32Array(n/2);demoMagnitude=new Float32Array(n/2);a.waveform=wave;}a.binHz=a.sampleRate/n}
function disconnect({preserveRemote=false}={}){interruptedCapture=null;liveAnalysis.stop();window.AntesePCM?.setLocal();window.avsPlayer?.onDisconnect();$('example-player').replaceChildren();$('example-player').hidden=true;window.avsMusic?.reset();window.avsRhythm?.reset();if(!preserveRemote)window.remoteAudio?.detach();generation++;groupEngine.reset();visualGain=1;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;if(source)source.disconnect();source=null;if(media){media.pause();media.removeAttribute('src');media.load();media=null}if(url)URL.revokeObjectURL(url);url=null;mode='silence'}
async function init(){const AudioEngine=window.AudioContext||window.webkitAudioContext;context ||= new AudioEngine();if(!outputGain){outputGain=context.createGain();outputGain.connect(context.destination);}if(!analyser){analyser=context.createAnalyser();analyser.maxDecibels=0;}if(!detailAnalyser){detailAnalyser=context.createAnalyser();detailAnalyser.fftSize=4096;detailAnalyser.smoothingTimeConstant=0.05;detailAnalyser.minDecibels=-110;detailAnalyser.maxDecibels=0;}stereoAnalysis ||= new StereoAnalysis(context);a.sampleRate=context.sampleRate;resizeFFT();await context.resume();}
let captureRequest=0,interruptedCapture;
async function capture(kind,preferredSurface){
 window.putsMetrics?.request(kind);
 const request=++captureRequest;
 let ticket=generation,captured,nextSource;
 try{
  const devices=navigator.mediaDevices;
  const blocked=window.captureGuide?.blockedReason(kind);
  if(blocked){window.putsMetrics?.event('capture_result','unsupported');message(blocked,'error');return;}
  if(kind==='system'&&!devices?.getDisplayMedia){window.putsMetrics?.event('capture_result','unsupported');message('O compartilhamento de áudio precisa de um navegador compatível e uma conexão segura.','error');return;}
  if(kind==='mic'&&!devices?.getUserMedia){window.putsMetrics?.event('capture_result','unsupported');message('O acesso ao microfone precisa de um navegador compatível e uma conexão segura.','error');return;}
  const pending=kind==='system'?window.captureBrowser.shareDisplay(preferredSurface,true):devices.getUserMedia({audio:true});
  let engineError;
  init().catch(error=>{engineError=error;});
  captured=await pending;
  if(ticket!==generation||request!==captureRequest)return;
  const tracks=captured.getTracks(),audioTracks=captured.getAudioTracks();
  if(!audioTracks.length)throw Object.assign(new Error('no-audio-track'),{code:'no-audio-track'});
  if(!analyser||!detailAnalyser||!stereoAnalysis)throw engineError||new Error('O motor de áudio não foi iniciado.');
  if(tracks.some(track=>track.readyState==='ended'))throw new Error('O compartilhamento foi encerrado antes de conectar.');
  nextSource=context.createMediaStreamSource(new MediaStream(audioTracks));
  nextSource.connect(analyser);nextSource.connect(detailAnalyser);stereoAnalysis.connect(nextSource);
  disconnect();ticket=generation;
  stream=captured;captured=null;a.captureKind=kind;source=nextSource;nextSource=null;mode='live';
  window.AntesePCM?.setLocal(context,source,{tracks:audioTracks});
  window.putsMetrics?.connected(kind);
  window.putsMetrics?.event('capture_result','connected');
  const ended=()=>{if(ticket===generation){window.putsMetrics?.event('capture_result','ended');disconnect();interruptedCapture=kind;message('Captura encerrada.');}};
  tracks.forEach(track=>track.addEventListener('ended',ended,{once:true}));
  $('source-close').click();document.dispatchEvent(new Event('puts-audio-selected'));
  window.avsPlayer?.externalStarted();message(kind==='system'?'Áudio compartilhado conectado nesta página.':'Microfone conectado.');
 }catch(error){
  if(ticket!==generation||request!==captureRequest)return;
  const canceled=error.name==='NotAllowedError';
  window.putsMetrics?.event('capture_result',canceled?'cancel_or_denied':error.code==='no-audio-track'?'no_audio':'failed');
  if(kind==='system'&&error.code==='no-audio-track'){
   message('');
   window.showMissingTrack(captured.getVideoTracks()[0]?.getSettings().displaySurface,surface=>capture('system',surface));
  }else message(window.captureGuide?.describeError(error,kind)||'Captura não iniciada: '+error.message,'error');
 }finally{
  nextSource?.disconnect();captured?.getTracks().forEach(track=>track.stop());
 }
}
// Saved tracks are listed by metadata. Read the audio and create a URL only for playback.
let localMusic=[];
let temporaryMusic=[];
let localPlayback;
const localRows=new WeakMap();
function syncLocalSelection(){
 const current=localPlayback?.ticket===generation?localPlayback.track:null;
 for(const row of document.querySelectorAll('.local-track')){
  const track=localRows.get(row);
  if(current&&(track===current||(current.id!=null&&track?.id===current.id)))row.setAttribute('aria-current','true');
  else row.removeAttribute('aria-current');
 }
}
document.addEventListener('puts-source-panel',event=>{if(event.detail.open)syncLocalSelection();});
const savedMusic=window.PutsLocalMusic;
const storageStatus=$('local-storage-status');
const isAudioFile=f=>f.type.startsWith('audio/')||/\.(mp3|wav|ogg|oga|m4a|aac|flac|opus|weba|aiff?|wma)$/i.test(f.name);
function updateLocalNavigation(track){
 const index=localMusic.indexOf(track);
 $('local-prev').disabled=index<=0;
 $('local-next').disabled=index>=localMusic.length-1;
 $('local-prev').onclick=()=>playLocalFile(index-1);
 $('local-next').onclick=()=>playLocalFile(index+1);
}
function localMusicState(live){
 const track=localPlayback?.ticket===generation&&localPlayback.track;
 if(!track)return;
 if(track.id!=null)return {id:track.id};
 if(live)return {queue:localMusic,index:localMusic.indexOf(track)};
}
async function restoreLocalFile(state,ticket){
 const tracks=state.queue??await savedMusic.list();
 if(ticket!==generation)return;
 const track=state.queue?tracks[state.index]:tracks.find(item=>item.id===state.id);
 if(!track)throw Error('Saved track unavailable');
 localMusic=tracks;
 if(state.queue){
  temporaryMusic=tracks;
  renderLocalMusic($('local-track-list'),tracks);
 }
 await prepareLocalFile(track,ticket);
 return track;
}
async function prepareLocalFile(track,ticket){
 localPlayback={track,ticket};
 const audio=track.file??await savedMusic.audio(track.id);
 if(ticket!==generation)return;
 url=URL.createObjectURL(audio);media=new Audio(url);media.loop=false;
 media.onended=()=>{
  if(ticket!==generation||window.avsPlayer?.visualPaused||window.avsPlayer?.pausing)return;
  const next=localMusic.indexOf(track)+1;
  if(next<localMusic.length)playLocalFile(next);
  else stopLocalPlayback('Sua lista chegou ao fim.');
 };
 media.onerror=()=>{if(ticket===generation){stopLocalPlayback('');reportLocalFailure(track);}};
 window.avsPlayer.connectSource(context.createMediaElementSource(media),media);
 outputGain.gain.cancelScheduledValues(context.currentTime);
 outputGain.gain.setValueAtTime(0,context.currentTime);
 updateLocalNavigation(track);
 syncLocalSelection();
 $('audio-list-status').textContent=localMusic.length>1?localMusic.length+' músicas · reprodução em sequência':'';
}
async function playLocalFile(index){
 const track=localMusic[index];if(!track)return;
 message('');
 // Keep a prepared element after an autoplay denial. A second tap must
 // start playback before an IndexedDB read can consume the gesture.
 const pending=localPlayback?.retry&&localPlayback.ticket===generation&&
  (localPlayback.track===track||track.id!=null&&track.id===localPlayback.track.id);
 if(!pending)disconnect();
 const ticket=generation;
 window.putsMetrics?.request('local');
 try{
  const ready=init();
  ready.catch(()=>{});
  if(!pending){
   await prepareLocalFile(track,ticket);if(ticket!==generation)return;
  }else{
   localPlayback={track,ticket};
   updateLocalNavigation(track);
   $('audio-list-status').textContent='';
  }
  // resume() can remain pending even after play() succeeds. Bound only
  // context startup, never the time needed to decode the user's file.
  let timer;
  const activation=new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(new DOMException('Playback needs a gesture','NotAllowedError')),1500);
  });
  try{
   await Promise.all([Promise.race([ready,activation]),media.play()]);
  }finally{clearTimeout(timer);}
  if(ticket!==generation)return;
  mode='live';window.putsMetrics?.connected('local');window.avsPlayer?.fileStarted(track.name);message('');
  $('source-close').click();document.dispatchEvent(new Event('puts-audio-selected'));
 }catch(err){
  if(ticket!==generation)return;
  if(err.name==='NotAllowedError'&&media){
   media.pause();localPlayback.retry=true;
   const hint=window.PutsI18n.t('Toque no nome da faixa');
   $('audio-list-status').textContent=hint;
   if(!$('capture-guide').open)window.captureGuide.openFiles();
   $('audio-list-status').scrollIntoView({block:'nearest'});
   return;
  }
  window.putsMetrics?.failure('local_read',undefined,err);
  disconnect();
  syncLocalSelection();
  reportLocalFailure(track);
 }
}
function reportLocalFailure(track){
 const status=$('audio-list-status');
 status.textContent='Não foi possível tocar: '+track.name;
 if($('capture-guide').open&&!$('personal-audio').hidden){
  status.scrollIntoView({block:'nearest'});
 }else message('Não foi possível tocar este arquivo. Escolha outro formato ou outra música.','error');
}
function stopLocalPlayback(status){
 window.avsPlayer?.forgetMusic();
 disconnect();
 syncLocalSelection();
 window.avsPlayer?.refresh();
 message(status);
}
function renderLocalMusic(container,tracks,{saved=false}={}){
 const fragment=document.createDocumentFragment();
 for(const [index,track] of tracks.entries()){
  const play=document.createElement('button');play.type='button';play.className='audio-choice local-track';
  const name=document.createElement('strong');name.textContent=track.name;name.dataset.i18nIgnore='';
  play.append(name);
  if(track.path){
   const path=document.createElement('small');path.textContent=track.path;path.dataset.i18nIgnore='';
   play.append(path);
  }
  localRows.set(play,track);
  play.onclick=()=>{localMusic=tracks;playLocalFile(index);};
  if(!saved){fragment.append(play);continue;}
  const row=document.createElement('div');row.className='saved-track-row';
  const remove=document.createElement('button');remove.type='button';remove.className='saved-track-remove';
  remove.textContent='Remover';remove.setAttribute('aria-describedby','saved-track-'+track.id);
  name.id='saved-track-'+track.id;
  remove.onclick=async()=>{
   remove.disabled=true;
   try{
    await savedMusic.remove(track.id);
    localMusic=localMusic.filter(queued=>queued.id!==track.id);
    if(localPlayback?.ticket===generation){
     if(localPlayback.track.id===track.id)stopLocalPlayback('Áudio parado.');
     else updateLocalNavigation(localPlayback.track);
    }
    const focus=container.contains(document.activeElement)||document.activeElement===document.body;
    await restoreSavedMusic();
    if(focus&&$('capture-guide').open)(container.querySelector('.local-track')||$('file')).focus();
    storageStatus.textContent='Música removida do navegador.';
   }catch{
    remove.disabled=false;
    storageStatus.textContent='Não foi possível remover a música salva.';
   }
  };
  row.append(play,remove);fragment.append(row);
 }
 container.replaceChildren(fragment);
 syncLocalSelection();
}
async function restoreSavedMusic(){
 const tracks=await savedMusic.list();
 renderLocalMusic($('saved-track-list'),tracks,{saved:true});
 $('saved-music').hidden=!tracks.length;
}
async function saveLocalFiles(files,tracks){
 storageStatus.textContent='Salvando músicas…';
 try{
  if(!await savedMusic.add(files,tracks)){
   storageStatus.textContent='Limite de músicas salvas atingido. Os arquivos desta seleção ficam disponíveis só nesta sessão.';
   return;
  }
  window.avsPlayer?.saveMusic();
  await restoreSavedMusic();
  if(temporaryMusic===tracks){
   temporaryMusic=[];
   $('local-track-list').replaceChildren();
  }
  storageStatus.textContent='Músicas salvas neste navegador.';
 }catch{
  storageStatus.textContent='Não foi possível guardar as músicas neste navegador.';
 }
}
function importLocalFiles(files,save){
 const selected=Array.from(files).filter(isAudioFile).sort((a,b)=>(a.webkitRelativePath||a.name).localeCompare(b.webkitRelativePath||b.name,undefined,{numeric:true}));
 if(!selected.length){
  const error='Nenhum arquivo de áudio encontrado.';
  $('audio-list-status').textContent=error;
  if(files.length&&document.body.dataset.repriseControls==='hidden')message(error,'error');
  return;
 }
 const tracks=selected.map(file=>({file,name:file.name,path:file.webkitRelativePath}));
 localMusic=temporaryMusic=tracks;
 renderLocalMusic($('local-track-list'),tracks);
 $('audio-list-status').textContent='Carregando…';
 playLocalFile(0);
 if(save)saveLocalFiles(selected,tracks);
}
$('file').onclick=()=>$('upload').click();$('folder').onclick=()=>$('upload-folder').click();
for(const id of ['upload','upload-folder'])$(id).onchange=e=>{
 // The compact analyzer offers temporary playback, with no storage checkbox.
 const save=document.body.dataset.repriseControls!=='hidden'&&$('save-local-music').checked;
 importLocalFiles(e.target.files,save);
 e.target.value='';
};
// The stage accepts music and presets. The gallery also accepts MilkDrop files.
const dropHint=document.createElement('div');
dropHint.id='music-drop';dropHint.hidden=true;
$('visual-screen').append(dropHint);
const dropLibrary=$('library-dialog');
function musicDrop(event){
 return document.body.dataset.mode!=='studio'&&!window.PutsOnboarding?.active&&
  !document.querySelector('dialog[open]')&&!event.target.closest('input,textarea,.ace_editor');
}
function clearDropHint(){
 dropHint.hidden=true;
 dropLibrary.removeAttribute('data-file-drag');
}
document.addEventListener('dragover',event=>{
 if(!event.dataTransfer?.types.includes('Files'))return;
 event.preventDefault();
 if(dropLibrary.open){
  dropLibrary.setAttribute('data-file-drag','');
  event.dataTransfer.dropEffect='copy';
 }else if(musicDrop(event)){
  event.dataTransfer.dropEffect='copy';
  if(dropHint.hidden){
   dropHint.textContent=window.PutsI18n.t('Solte aqui sua música ou presets .milk');
   dropHint.hidden=false;
  }
 }else clearDropHint();
});
document.addEventListener('dragleave',event=>{if(!event.relatedTarget)clearDropHint();});
document.addEventListener('dragend',clearDropHint);
document.addEventListener('drop',event=>{
 clearDropHint();
 const files=Array.from(event.dataTransfer?.files||[]);
 if(!files.length)return;
 event.preventDefault();
 const presets=files.filter(file=>/\.milk$/i.test(file.name));
 if(presets.length&&!document.querySelector('dialog[open]:not(#library-dialog)')){
  // A deliberate preset drop starts the gallery, whose controls the intro hides.
  if(window.PutsOnboarding?.active)$('intro-skip')?.click();
  if(!dropLibrary.open)$('library-toggle').click();
  window.localPresets.importMilkDrop(presets);
  return;
 }
 if(!musicDrop(event))return;
 if(!files.some(isAudioFile)){
  window.captureGuide.openFiles();
 }else if(!$('source-panel').hidden)$('source-close').click();
 importLocalFiles(files,false);
});
restoreSavedMusic().catch(error=>{window.putsMetrics?.failure('storage',undefined,error);storageStatus.textContent='O armazenamento de músicas está indisponível neste navegador.';});
$('fft').onchange=resizeFFT;
let drawCode,state={},sketch,displayedPreset;
// A draft in the editor may no longer match the visual on stage.
window.PutsShaderFeedbackState=(code,value)=>{
 // Live slider edits also update the applied shader's source annotations.
 const source=state?.stageShader?.source??drawCode?.feedbackSource;
 if(!drawCode||source!==code||drawCode.analyticsPreset!==value)return null;
 return {seed:drawCode.feedbackSeed,settings:window.ControlStudio?.feedbackSettings()};
};
function canTurnInkPage(){
 return drawCode?.usagePreset==='file:presets/zen-string-spiral.frag'&&
  ShaderStudio.isDoodleModel(PresetSettings.model)&&typeof state.stageShader?.turnInkPage==='function';
}
function turnInkPage(){
 if(!canTurnInkPage())return false;
 PresetSettings.closeChoices(true);
 return state.stageShader.turnInkPage();
}
// A drawing owns its marks. Clearing them must never reapply the preset.
function clearDrawing(){
 if(canTurnInkPage())return false;
 const clear=state.clearDrawing??state.stageShader?.clearDrawing;
 if(typeof clear!=='function')return false;
 clear();
 return true;
}
function markPresented(value){
 if(displayedPreset===value)return;
 displayedPreset=value;
 document.dispatchEvent(new CustomEvent('avs-preset-presented',{detail:{value}}));
}
const defaultRenderMode={directWebGL:false,canBlend:true,sharpCanvas:false,nativeShader:false,fullResolutionCanvas:false};
let renderMode=defaultRenderMode;
a.presentWebGL=(canvas,overlay=false)=>{
 if(!overlay)canvas=StageColor.present(canvas);
 if(canvas.parentElement===$('stage')&&canvas.classList.contains('direct-webgl-stage'))return;
 canvas.classList.add('direct-webgl-stage');
 canvas.classList.toggle('direct-webgl-overlay',overlay);
 canvas.setAttribute('aria-hidden','true');
 $('stage').append(canvas);
};
const qualityControl=$('render-quality'),libraryDialog=$('library-dialog');
const renderQuality=createRenderQuality(qualityControl,libraryDialog,a);
function disposeCurrentState(){
 // Some presets release the GL context but leave its opaque canvas on stage.
 if(renderMode.directWebGL){StageColor.reset();$('stage').querySelectorAll('.direct-webgl-stage').forEach(canvas=>canvas.remove());}
 const dispose=state.dispose;state.dispose=null;
 if(typeof dispose==='function')try{dispose()}catch(error){console.warn('Preset cleanup:',error.message)}
}

const frameRenderSamples=new Float64Array(120);
let renderTotal=0,renderIndex=0,renderCount=0;
let measuredState;
let shaderHost,legacyHost,legacyLoading,p5Loading,applyRevision=0;
function loadP5(){
 if(typeof p5!=='undefined')return Promise.resolve(p5);
 if(!p5Loading)p5Loading=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/p5@1.11.11/lib/p5.min.js';
   script.onerror=()=>{p5Loading=null;script.remove();reject(Error('Falha ao carregar p5.js. Tente novamente.'));};
   script.onload=()=>resolve(p5);
   document.head.append(script);
 });
 return p5Loading;
}
function loadLegacyHost(){
 if(!legacyLoading)legacyLoading=loadP5().then(P5=>new Promise(resolve=>{
   new P5(p=>{
     configureHost(p);
     const setup=p.setup;
     p.setup=()=>{setup();p.noLoop();p.canvas.hidden=true;legacyHost=p;window.avsP5=p;resolve(p);};
   },$('stage'));
 })).catch(error=>{legacyLoading=null;throw error;});
 return legacyLoading;
}
let pendingPresentation;
function releaseHost(host){
 host.resizeCanvas(1,1,true);
 host.pixelDensity(1);
}
const audioBackground=$('audio-background');
try{audioBackground.value=localStorage.getItem('avs-audio-background')||'#000000';}catch{}
const audioText=$('audio-text-color'),audioAuto=$('audio-text-auto');
try{
 audioText.value=localStorage.getItem('avs-audio-text')||'#ffffff';
 audioAuto.checked=localStorage.getItem('avs-audio-text-auto')!=='false';
}catch{}
function saveAudioText(){
 try{
  localStorage.setItem('avs-audio-text',audioText.value);
  localStorage.setItem('avs-audio-text-auto',String(audioAuto.checked));
 }catch{}
}
audioText.addEventListener('input',()=>{
 audioAuto.checked=false;
 syncAudioInfo();
});
audioText.addEventListener('change',saveAudioText);
audioAuto.addEventListener('change',()=>{
 syncAudioInfo();
 saveAudioText();
});
function syncAudioInfo(){
 const look=drawCode?.usageLook;
 const info=$('audio-info');
 info.hidden=!renderMode.audioOnly||look?.options.value!==1;
 $('audio-text-controls').hidden=info.hidden;
 if(!renderMode.audioOnly)return;
 // Static scenes have no draw pass to commit a variant change.
 if(look.modelChanged())look.commitModel();
 const channels=audioBackground.value.slice(1).match(/../g).map(hex=>{
  const c=parseInt(hex,16)/255;
  return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
 });
 info.style.color=!audioAuto.checked?audioText.value:channels[0]*.2126+channels[1]*.7152+channels[2]*.0722>.179?'black':'white';
}
document.addEventListener('avs-preset-model-change',syncAudioInfo);
audioBackground.addEventListener('input',()=>{
 syncAudioInfo();
 $('stage').style.setProperty('--audio-background',audioBackground.value);
});
audioBackground.addEventListener('change',()=>{
 try{localStorage.setItem('avs-audio-background',audioBackground.value);}catch{}
});
function activateHost(host,keepOutgoing=false){
 if(sketch===host)return;
 if(sketch){
  sketch.noLoop();sketch.canvas.hidden=true;
  // Keep the inactive host available without holding a stage-sized backing store.
  if(!keepOutgoing)releaseHost(sketch);
 }
 sketch=host;sketch.canvas.hidden=false;resizeStage();
 // p5.loop() can draw synchronously. Wait until apply has installed the
 // incoming state, or the outgoing WebGL canvas gets mounted again.
 queueMicrotask(()=>{if(sketch===host&&!renderMode.audioOnly)host.loop();});
}
// A selection owns the indicator from the source request through its first
// presented frame. The previous scene may keep drawing during that whole time.
let loadingTimer,awaitingFrame;
function finishVisualLoad(revision){
 if(revision!==applyRevision)return;
 clearTimeout(loadingTimer);
 awaitingFrame=null;
 $('visual-loading').hidden=true;
}
function beginVisualLoad(){
 finishVisualLoad(applyRevision);
 pendingPresentation?.cancel();
 pendingPresentation=null;
 StageRenderer.cancelPending?.();
 const revision=++applyRevision;
 loadingTimer=setTimeout(()=>{$('visual-loading').hidden=false;},180);
 return revision;
}
function apply({randomizeLook=false,firstVariant=false,compiledShader=null,frame=null,prepared=null,skipGeometry=false,revision=beginVisualLoad()}={}){
 if(revision!==applyRevision)return false;
 const resume=options=>apply({randomizeLook,firstVariant,revision,...options});
 const failed=(error,kind='shader_compile')=>{
  finishVisualLoad(revision);
  const value=$('preset').value;
  const id=window.presetLibrary?.matchesSource(value,codeEditor.getValue())?value:'';
  window.putsMetrics?.failure(kind,id,error,drawCode?'fallback':'stopped');
 };
 let pendingShader;
 try{
  const code=codeEditor.getValue();
  const isCurrent=()=>{
   if(revision!==applyRevision)return false;
   if(code===codeEditor.getValue())return true;
   finishVisualLoad(revision);
   return false;
  };
  // Native presets may link several passes. Querying LINK_STATUS or uniform
  // locations before completion can stall both navigation and the old scene.
  async function waitForPrograms({gl,program,parallel,programs=[program]}){
   do{
    await new Promise(requestAnimationFrame);
    if(!isCurrent())return false;
    if(gl.isContextLost())throw Error('O contexto WebGL foi perdido durante a compilação.');
   }while(parallel&&programs.some(item=>!gl.getProgramParameter(item,parallel.COMPLETION_STATUS_KHR)));
   for(const item of programs){
    if(gl.getProgramParameter(item,gl.LINK_STATUS))continue;
    const log=gl.getAttachedShaders(item)?.map(shader=>gl.getShaderInfoLog(shader)).filter(Boolean).join('\n');
    throw Error(log||gl.getProgramInfoLog(item)||'Falha ao preparar o programa WebGL.');
   }
   return true;
  }
  const dependencies=window.PresetDependencies?.load(code);
  if(dependencies){
   dependencies.then(()=>{
    if(isCurrent())resume();
   }).catch(error=>{
    if(revision!==applyRevision)return;
    failed(error,'visual_load');$('error').textContent=error.message;
   });
   return true;
  }
  if(MilkDrop.isPreset(code)&&!MilkDrop.ready(code)){
    MilkDrop.preload(code).then(()=>{
     if(isCurrent())resume();
    }).catch(error=>{if(revision===applyRevision){failed(error,'visual_load');$('error').textContent=error.message;}});
    return true;
  }
  const compiled=compiledShader??(ShaderStudio.isShader(code)
   ?StageRenderer.compile(code,{stage:true,measure:true,isCurrent})
   :null);
  if(compiled?.then){
   $('error').textContent='';
   compiled.then(shader=>{
    if(shader&&isCurrent())resume({compiledShader:shader});
    else {
     shader?.dispose();
     finishVisualLoad(revision);
    }
   }).catch(error=>{
    if(isCurrent()){failed(error);$('error').textContent=error.message;}
   });
   return true;
  }
  const shader=pendingShader=compiled;
  const render=shader?.draw??prepared?.geometry?.draw??new Function('p','a','s',code);
  if(!prepared&&!shader&&!skipGeometry){
   const feed=GeometryStage.create($('preset').value,code,render,{
    width:sketch.width,height:sketch.height,seed:window.avsInputs?.selectedSeed(),time:visualTime,visualHistory
   });
   const task=feed&&StageRenderer.compile(code,{geometry:feed,isCurrent});
   if(task){
    task.then(geometry=>{
     if(!isCurrent()){geometry?.dispose();return;}
     if(!geometry){resume({skipGeometry:true});return;}
     const candidate={geometry,directBitmap:feed.kind==='peaks'||feed.kind==='wire',dispose:geometry.dispose,
      get rows(){return feed.rows;},get mesh(){return feed.mesh;},get renderStats(){return feed.stats;}};
     resume({prepared:candidate});
    }).catch(()=>{if(isCurrent())resume({skipGeometry:true});});
    return true;
   }
  }
  // Warm up a native stage offscreen while its predecessor keeps drawing.
  if(!prepared&&!shader&&/^\/\/ @putsputs-prepare-stage\s*$/m.test(code)){
   const look=PresetSettings.bind($('preset').value,null,randomizeLook);
   const candidate={preparing:true,preparedLook:look,waitForPrograms,isCurrent};
   Promise.resolve().then(()=>render(sketch,{...a,time:visualTime,seed:window.avsInputs?.selectedSeed(),presetParams:look.values},candidate)).then(()=>{
    if(!isCurrent()){candidate.dispose?.();return;}
    candidate.preparing=false;
    delete candidate.waitForPrograms;delete candidate.isCurrent;
    resume({prepared:candidate});
   }).catch(error=>{
    candidate.dispose?.();
    if(isCurrent()){failed(error);$('error').textContent=error.message;}
   });
   return true;
  }
  // Link native programs while the current scene keeps playing.
  // Defer capturing its last frame until the new program is actually ready.
  if(!prepared&&!shader&&/^\/\/ @putsputs-prepare-program\s*$/m.test(code)){
   const candidate={preparing:true,deferSetup:true};
   try{render(sketch,a,candidate);}catch(error){candidate.dispose?.();throw error;}
   candidate.preparing=false;
   const {gl}=candidate.linked;
   $('error').textContent='';
   waitForPrograms(candidate.linked).then(ready=>{
    if(!ready||!isCurrent()){candidate.dispose();return;}
    candidate.finishLink?.();
    resume({prepared:candidate});
   }).catch(error=>{
    if(isCurrent()){
     failed(error,gl.isContextLost()?'context_lost':'shader_compile');
     $('error').textContent=error.message;
    }
    candidate.dispose?.();
   });
   return true;
  }
  const renderer=new URLSearchParams(location.search).get('renderer');
  const nextHost=shader||code.includes('// @putsputs-native-host-v1')?shaderHost:legacyHost;
  if(!nextHost){
    loadLegacyHost().then(()=>{if(isCurrent())resume();}).catch(error=>{if(revision===applyRevision){failed(error,'visual_load');$('error').textContent=error.message;}});
    return true;
  }
  // A complete worker bitmap can be displayed as soon as it arrives.
  // Keep the 2D host for model snapshots, transitions and local fallback.
  const directBitmap=!!prepared?.directBitmap;
  const direct=shader?renderer!=='canvas':directBitmap||renderer==='webgl'&&code.startsWith('// @putsputs-canvas-webgl')||renderer!=='canvas'&&code.startsWith('// @putsputs-direct-webgl');
  const milkdrop=MilkDrop.isPreset(code);
  const shaderSource=!!shader||milkdrop||/a\.shaderScale\b/.test(code);
  const usesWebGL=shaderSource||/^\/\/ @putsputs-(?:direct|canvas)-webgl/.test(code);
  const blendable=!!shader||directBitmap||!direct||/^\/\/ @putsputs-(?:direct|canvas)-webgl\r?\n\/\/ @putsputs-blendable/.test(code);
  const transition=window.visualTransition;
  const audioOnly=code.trim()==='// @putsputs-native-host-v1\n// @putsputs-audio-only';
  const wasAudioOnly=renderMode.audioOnly;
  const canTransition=!window.avsPlayer?.visualPaused&&!audioOnly&&!wasAudioOnly&&blendable&&sketch?.canvas&&drawCode&&transition&&!state?.stageShader?.contextLost;
  // Capture the outgoing MilkDrop buffer after its normal draw as well.
  // Avoid running two feedback simulations while the new context initializes.
  const milkSwap=milkdrop&&renderMode.milkdrop;
  const freeze=canTransition&&(PresetSettings.switchingModel||sketch!==nextHost||!renderMode.canBlend||
   directBitmap||renderMode.directWebGL||usesWebGL||renderMode.usesWebGL);
  if(freeze&&!frame&&renderMode.directWebGL&&!transition.active){
   // Capture after the outgoing draw, while its WebGL drawing buffer is valid.
   pendingPresentation={
    cancel:()=>{shader?.dispose();prepared?.dispose();},
    commit:()=>{
     if(!isCurrent()){shader?.dispose();prepared?.dispose();return;}
     const layers=[...$('stage').querySelectorAll('.direct-webgl-stage')];
     resume({compiledShader:shader,prepared,skipGeometry,frame:window.avsPlayer?.visualPaused?null:transition.capture(sketch.canvas,layers)});
    }
   };
   return true;
  }
  const look=prepared?.preparedLook??PresetSettings.bind($('preset').value,shader,randomizeLook);
  look.elementColors=ShaderStudio.supportsElementColors(code);
  // The sequence belongs to this scene, including during a crossfade.
  const elementPalette=look.elementColors&&!shader?ShaderStudio.createElementPalette(code):null;
  const fn=(p,a,s)=>{
   a.playRadarBleep=drawCode===fn?playRadarBleep:undefined;
   // A completed painting also holds the oscillators applied to the stage.
   const still=s.holdAppearance;
   a.presetParams=look.sampleMotion?.(still?0:a.dt,still?0:a.analysisDt)??look.values;
   a.elementHue=elementPalette?.(a);
   look.updateShader(a.presetParams);
   render(p,a,s);
  };
  const outgoing=freeze?(frame||transition.capture(sketch.canvas)):null;
  if(outgoing)PresetSettings.compositeModel(outgoing);
  const oldHost=sketch;
  const previous=canTransition?{fn:drawCode,state,mode:renderMode,host:oldHost,
   animateOutgoing:!!outgoing&&!milkSwap&&!PresetSettings.switchingModel&&renderMode.canBlend&&
    a.shaderTier!==0&&!(a.renderFrameMs>12||a.gpuFrameMs>12),
   releaseHost:oldHost===nextHost?null:()=>{if(sketch!==oldHost)releaseHost(oldHost);}}:null;
  if(previous){
   if(renderMode.directWebGL){StageColor.reset();$('stage').querySelectorAll('.direct-webgl-stage').forEach(canvas=>canvas.remove());}
   activateHost(nextHost,!!previous.animateOutgoing);
   transition.begin(sketch.canvas,previous,outgoing,$('preset').value,a);
   if(transition.active)window.putsErrors?.note('transition_started');
  }else{
   transition?.cancel();
   disposeCurrentState();
   if(audioOnly)shaderHost.setStaticMode(true);
   activateHost(nextHost);
  }
  look.milkdrop=milkdrop;
  ShaderStudio.controls(shader,field=>look.applyShaderDefault(field));
  PresetSettings.activate(look,firstVariant);
  const geometryKind=milkdrop?'milkdrop':code.includes('Wireframe.draw(')?'orbital':
   code.includes('Wireframe.peakBands(')?'peaks':false;
  // Approximate bytes per internal pixel, including presentation, color,
  // depth, feedback and the extra surfaces used during a transition.
  const adaptiveBloom=code.includes('// @optics ')||code.includes('iLensHDR');
  const bytes=milkdrop?32:adaptiveBloom?28:usesWebGL?24:geometryKind?20:12;
  const syncQuality=renderQuality.scene($('preset').value,code,look,shader??prepared?.geometry,
   shader?.initialPixels,bytes,geometryKind,{nativeShader:shaderSource,adaptiveBloom});
  renderMode={
   audioOnly,directWebGL:direct,canBlend:blendable,nativeShader:shaderSource,usesWebGL,milkdrop,
   syncQuality,adaptiveGeometry:!!geometryKind,adaptiveBloom,
   adaptiveEffects:code.includes('drawFinishedShader')||code.includes('// @optics ')||code.includes('// @adaptive-blur'),
   sharpCanvas:code.startsWith('// @putsputs-sharp-canvas'),
   fullResolutionCanvas:code.startsWith('// @putsputs-full-resolution')
  };
  fn.usageLook=look;
  if(shader?.offscreen)shader.usageLook=look;
  if(prepared?.geometry?.offscreen)prepared.geometry.usageLook=look;
  fn.analyticsPreset=$('preset').value;
  fn.feedbackSource=code;
  fn.feedbackSeed=$('preset-seed').value;
  // Applying edited or imported code can leave the original option selected.
  fn.usagePreset=window.presetLibrary?.matchesSource(fn.analyticsPreset,code)?fn.analyticsPreset:'';
  drawCode=fn;
  awaitingFrame=fn;
  state=shader?{stageShader:shader,dispose:shader.dispose}:(prepared??{});
  if(milkdrop)state.bundledMilkDrop=fn.analyticsPreset.startsWith('file:presets/milkdrop-');
  pendingShader=null;
  renderTotal=renderIndex=renderCount=0;
  a.workerCpuMs=a.workerFps=a.renderFrameMs=a.gpuFrameMs=undefined;
  a.deliveredAnalysisSequence=a.audioToImageMs=a.workerDeliveryMs=undefined;
  if(wasAudioOnly&&!audioOnly)shaderHost.setStaticMode(false);
  syncQuality(sketch,true);
  window.avsInputs?.reset(sketch);
  window.avsInputs?.setOrbit?.(code.includes('// @putsputs-orbit-drag')?sketch.canvas:null);
  sketch.canvas.setAttribute('aria-label','Animação que reage ao áudio. Clique para usar mouse e teclado.');
  // Keep the last displayed composite until the incoming renderer has drawn.
  if(!previous&&!audioOnly)sketch.background(0);
  $('error').textContent='';
  if(audioOnly||wasAudioOnly){
   audioBackground.hidden=!audioOnly;
   syncAudioInfo();
   $('stage').toggleAttribute('data-audio-only',audioOnly);
   $('stage').style.setProperty('--audio-background',audioBackground.value);
   if(audioOnly){
    sketch.noLoop();
    finishVisualLoad(revision);
    // The library announces the selection when apply returns. Even with
    // no draw loop, observers must see loaded before presented.
    queueMicrotask(()=>{
     if(drawCode===fn&&revision===applyRevision)markPresented(fn.usagePreset);
    });
   }else if(oldHost===nextHost)sketch.loop();
   pumpAnalysis();
  }
  try{localStorage.setItem('avs-code',codeEditor.getValue());}catch{}
  return true;
 }catch(error){
  failed(error);
  pendingShader?.dispose();
  prepared?.dispose();
  $('error').textContent=error.message;
  return false;
 }
}
for(const name of Object.keys(presets))$('preset').add(new Option(name,name));
$('preset').onchange=()=>{codeEditor.setValue(presets[$('preset').value]);apply()};
try{codeEditor.setValue(localStorage.getItem('avs-code')||Object.values(presets)[0])}catch{codeEditor.setValue(Object.values(presets)[0])}
$('run').onclick=()=>{window.putsMetrics?.event('editor_apply','requested');apply();};$('editor').onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('run').click()}if(e.key==='Tab'){e.preventDefault();const t=e.target,start=t.selectionStart;t.setRangeText('  ',start,t.selectionEnd,'end')}};
$('save').onclick=()=>{const u=URL.createObjectURL(new Blob([codeEditor.getValue()],{type:'text/javascript'}));const link=document.createElement('a');link.href=u;link.download=(($('local-preset-name')?.value||'visual').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,64)||'visual')+(ShaderStudio.isShader(codeEditor.getValue())?'.frag':'.js');link.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('import').onclick=()=>$('codefile').click();
async function importPreset(e){
 const file=e.target.files[0];e.target.value='';
 if(!file)return;
 const revision=beginVisualLoad();
 const previous=codeEditor.getValue();
 try{
  const code=/\.milk$/i.test(file.name)?await MilkDrop.importFile(file):await file.text();
  if(revision!==applyRevision||previous!==codeEditor.getValue())return finishVisualLoad(revision);
  codeEditor.setValue(code);
  apply({revision});
 }catch(error){if(revision===applyRevision){finishVisualLoad(revision);window.putsMetrics?.failure('visual_load','',error,drawCode?'fallback':'stopped');$('error').textContent=error.message;}}
}
$('codefile').onchange=importPreset;
function syncFullscreen(){
  const active=Boolean(document.fullscreenElement)||$('visual-screen').classList.contains('immersive');
  window.putsErrors?.note(active?'fullscreen_enter':'fullscreen_exit');
 const audioControls=$('local-player');
  const destination=$(active?'fullscreen-audio':'header-controls');
  if(audioControls.parentElement!==destination)destination.append(audioControls);
  const volumeControl=$('music-volume-control');
  const playbackStatus=$('playback-status');
  const volumeDestination=active?destination:playbackStatus.parentElement;
  if(volumeControl.parentElement!==volumeDestination){
    volumeDestination.insertBefore(volumeControl,active?audioControls:playbackStatus);
    // The start action moves into More on compact stages. The stop timer
    // always travels with the player, including during a recording.
    $(active?'fullscreen-track-picker':'track-picker').before($('record-stop').parentElement);
    volumeControl.after($('party'));
  }
  const button=$('full');
  button.setAttribute('aria-pressed',String(active));
  button.setAttribute('aria-label',active?'Sair da tela cheia':'Tela cheia');
  button.title=active?'Sair da tela cheia · Esc':'Tela cheia · F';
  $('full-icon').setAttribute('href',active?'#i-full-exit':'#i-full');
}
async function enterFullscreen(target){
  try{
    if(document.fullscreenElement===target)return;
    if(document.fullscreenElement)await document.exitFullscreen();
    await target.requestFullscreen();
  }catch(e){
    if(target===$('visual-screen')||target===document.documentElement){
      $('visual-screen').classList.add('immersive');
      syncFullscreen();
      window.dispatchEvent(new Event('resize'));
    }else message('Não foi possível abrir tela cheia: '+e.message,'error');
  }
}
$('full').onclick=async()=>{
  const screen=$('visual-screen');
  try{
    if(screen.classList.contains('immersive')){
      screen.classList.remove('immersive');
      syncFullscreen();
      window.dispatchEvent(new Event('resize'));
    }else if(document.fullscreenElement)await document.exitFullscreen();
    else await enterFullscreen(document.documentElement);
  }catch(e){message(e.message,'error');}
};
$('full-lab').onclick=()=>enterFullscreen(document.documentElement);
document.addEventListener('keydown',event=>{if(event.code==='Escape'&&$('visual-screen').classList.contains('immersive')&&!document.querySelector('dialog[open]')&&$('source-panel').hidden)$('full').click();});
document.addEventListener('fullscreenchange',syncFullscreen);
let lastSignal=-Infinity;
setInterval(()=>{
 const dot=$('audio-signal');
 const hideSignal = renderMode.audioOnly||mode!=='live'&&mode!=='remote';
 if (dot.hidden !== hideSignal) dot.hidden = hideSignal;
 if(dot.hidden){lastSignal=-Infinity;return;}
 if(a.sequenceLevel>=.001&&(mode==='remote'||audioAvailable()))lastSignal=performance.now();
 const receiving=performance.now()-lastSignal<1800;
 dot.classList.toggle('receiving',receiving);
 dot.title=window.PutsI18n.t(receiving?'Recebendo áudio da fonte.':'sem sinal audível');
},350);
function audioAvailable(){
  if(!context || context.state!=='running')return false;
  if(stream){const track=stream.getAudioTracks()[0];return !!track && track.readyState==='live' && !track.muted;}
  return !!media && (window.avsPlayer?.pausing || (!media.paused && !media.ended));
}
// Store analysed features only. Visual time sets the depth of each historical slice.
const visualHistory=[];
let historyGeneration,historyNext=-Infinity;
function rememberMusic(a){
 if(historyGeneration!==generation){
  historyGeneration=generation;visualHistory.length=0;historyNext=-Infinity;
 }
 if(a.time<historyNext)return;
 const last=visualHistory.at(-1);
 const groups=Object.values(a.groups||{}).map(({low,high,enabled,db})=>({
  low,high,enabled,recordedLevel:enabled?a.visualLevel(db??-120):0
 }));
 const {energy,energyTrend,beatPulse}=a.rhythm||{};
 visualHistory.push({time:a.time,analysisTime:a.analysisTime,analysisDt:last?a.analysisTime-last.analysisTime:a.analysisDt,
  groups,rhythm:{energy,energyTrend,beatPulse},stereo:{available:a.stereo?.available,width:a.stereo?.width},
  timbre:a.timbre&&{centroidHz:a.timbre.centroidHz},input:{crestDb:a.input?.crestDb}});
 historyNext=(historyNext+1/12>a.time?historyNext:a.time)+1/12;
 while(visualHistory.length>290||visualHistory[0].time<a.time-24)visualHistory.shift();
}
a.visualHistory=visualHistory;
let previousFrameTime,pausedSeconds=0,lastAnalysisTime,lastScopePaint=-Infinity,lastMeterLabel=-Infinity,visualTime=0,steadyTime=0,visualGain=1;
// Keep quiet passages quiet. Attenuate sustained loud input and round off peaks.
function softLimit(value,knee){
  if(value<=knee)return value;
  const excess=value-knee,headroom=1-knee;
  return knee+headroom*excess/(headroom+excess);
}
// Silent analysis only. One sixteenth-note grid keeps the spectrum and
// waveform in phase through syncopation, a steady pulse, a break and fills.
const syntheticKicks = [
  [0,6,8,14], [0,7,10], [0,6,8,11,14], [0,8,14],
  [0,4,8,12], [0,4,8,12,15], [0,4,8,12], [0,4,8,10,11,14],
  [0,10], [0,7,12], [0,6,10], [0,3,10,14],
  [0,3,7,10,14], [0,6,8,11], [0,5,8,10,15], [0,6,8,11,13,14]
];
function fillSyntheticSignal(time, binHz, spectrum, waveform) {
  const beat = time * 124 / 60;
  const step = Math.floor(beat * 4), slot = step % 16;
  const bar = Math.floor(step / 16) % syntheticKicks.length;
  const section = Math.floor(bar / 4);
  const quarter = (beat - Math.floor(beat)) * 60 / 124;
  const sixteenth = (beat * 4 - step) * 15 / 124;
  // Each bar starts on the downbeat, so the previous hit is in this bar.
  const pattern = syntheticKicks[bar];
  let hit = pattern.length - 1;
  while (pattern[hit] > slot) hit--;
  const kickAge = (slot - pattern[hit]) * 15 / 124 + sixteenth;
  const kick = Math.min(1, kickAge / .004) * Math.exp(-kickAge / .13);
  const halfTime = section === 2;
  const fill = bar % 4 === 3 && slot >= 12;
  const snareAge = fill ? sixteenth :
    ((beat + (halfTime ? 2 : 1)) % (halfTime ? 4 : 2)) * 60 / 124;
  const accent = fill ? .48 + (slot-12) * .17 : 1;
  const snare = accent * Math.min(1, snareAge / .003) * Math.exp(-snareAge / .095);
  const hatActive = slot % (halfTime ? 4 : 2) === 0 || fill || (section === 3 && slot % 4 === 3);
  const hat = hatActive ? Math.min(1, sixteenth / .002) * Math.exp(-sixteenth / .038) * (slot % 4 === 0 ? .65 : 1) : 0;
  const note = [55, 65.406, 49, 73.416][bar % 4];
  const bass = (.45 + .55 * Math.exp(-quarter / .24)) * (.8 + .2 * Math.cos(beat * Math.PI / 2));
  const peak = (hz, center, width) => Math.exp(-Math.pow((hz - center) / width, 2));
  const thump = 58 + 45 * Math.exp(-kickAge / .025);
  const shimmer = 5500 + 1800 * Math.sin(.31 * beat);
  for (let i = 0; i < spectrum.length; i++) {
    const hz = i * binHz;
    spectrum[i] = .52 * kick * peak(hz, thump, 30)
      + .25 * bass * (peak(hz, note * 2, 32) + .5 * peak(hz, note * 3, 45))
      + .32 * snare * peak(hz, 1800, 1050)
      + .22 * hat * peak(hz, shimmer, 2400);
  }
  const radians = 2 * Math.PI / (binHz * waveform.length);
  for (let i = 0; i < waveform.length; i++) {
    const x = i * radians;
    waveform[i] = .22 * kick * Math.sin(thump * x)
      + .10 * bass * Math.sin(note * x + beat * Math.PI)
      + .045 * snare * Math.sin(1800 * x)
      + .025 * hat * Math.sin(shimmer * x);
  }
}

function analyseAudio(now,dt,mode){
 a.time=now;a.dt=dt;
 if(lastAnalysisTime!==undefined && a.time-lastAnalysisTime>.5)groupEngine.reset();lastAnalysisTime=a.time;const gain=+$('gain').value*PresetSettings.reactivity,live=mode==='live'&&audioAvailable(),remote=mode==='remote'?window.remoteAudio.read():null;let measuredInput,silent=false;
if(mode==='preview'){
 const packet=window.avsPlayer?.read();
 if(packet){
  a.sampleRate=packet.sampleRate;a.binHz=a.sampleRate/wave.length;
  for(let i=0;i<a.spectrum.length;i++){const index=Math.min(2047,Math.floor(i*4096/wave.length));const db=-110+packet.bins[index]/255*110;a.spectrum[i]=Math.max(0,(db+100)/85);}
  for(let i=0;i<wave.length;i++){const at=i*packet.wave.length/wave.length,j=Math.floor(at);wave[i]=(packet.wave[j]+(packet.wave[Math.min(packet.wave.length-1,j+1)]-packet.wave[j])*(at-j));}
  const magnitudes=magnitudeByByte(-110,0);
  // Preview frames interpolate between bytes. Interpolate their lookup values too.
  for(let i=0;i<2048;i++){
    const byte=packet.bins[i],lo=Math.floor(byte),hi=Math.min(255,lo+1);
    detailSpectrum[i]=byte/255*gain;
    inputMagnitude[i]=magnitudes[lo]+(magnitudes[hi]-magnitudes[lo])*(byte-lo);
    detailMagnitude[i]=inputMagnitude[i]*gain;
  }
 }else{a.spectrum.fill(0);wave.fill(0);detailSpectrum.fill(0);detailMagnitude.fill(0);}
}
else if(mode==='remote'){
const packet=remote;
a.audioBackend=packet?.inputLevel?'worklet':'analyser';
if(packet){
  a.sampleRate=packet.sampleRate;
  if(wave.length!==packet.wave.length){$('fft').value=String(packet.wave.length);resizeFFT();}
  a.binHz=a.sampleRate/wave.length;
  // Older capture windows send a wider detail FFT alongside clipped main bins.
  const minDb=packet.minDb??-110,maxDb=packet.maxDb??0;
  for(let i=0;i<a.spectrum.length;i++){
    const bin=Math.min(packet.details.length-1,Math.floor(i*4096/wave.length));
    const db=packet.binMaxDb===0
      ? -100+packet.bins[i]/255*100
      : minDb+packet.details[bin]/255*(maxDb-minDb);
    a.spectrum[i]=Math.max(0,(db+100)/85);
  }
  wave.set(packet.wave);
  // Older capture windows have no worklet metadata.
  measuredInput=packet.inputLevel??AudioGroups.measureInput(wave);
  silent=measuredInput.rms<.0001;
  const magnitudes=magnitudeByByte(packet.minDb??-100,packet.maxDb??-30);
  for(let i=0;i<detailSpectrum.length;i++){
    const byte=packet.details[i];detailSpectrum[i]=silent?0:Math.min(1,byte/255*gain);
    inputMagnitude[i]=silent?0:magnitudes[byte];detailMagnitude[i]=inputMagnitude[i]*gain;
  }
}else{a.spectrum.fill(0);wave.fill(0);detailSpectrum.fill(0);detailMagnitude.fill(0);}
}
else if(live){
  analyser.smoothingTimeConstant=+$('smooth').value;
  analyser.getByteFrequencyData(raw);
  measuredInput=liveAnalysis.read(context,source,wave);
  if(!measuredInput)analyser.getFloatTimeDomainData(wave);
  for(let i=0;i<raw.length;i++)a.spectrum[i]=raw[i]/255*(100/85);
}
else if(mode==='demo'){
  fillSyntheticSignal(a.time,a.binHz,a.spectrum,wave);
}
else{a.spectrum.fill(0);wave.fill(0)}
const input=measuredInput??AudioGroups.measureInput(wave);
const inputLevel=input.rms;
silent=inputLevel<.0001;
const targetGain=.35/Math.max(.35,inputLevel*gain);
const responseTime=targetGain<visualGain?.05:1.2;
visualGain+=(targetGain-visualGain)*-Math.expm1(-a.dt/responseTime);
const displayGain=gain*visualGain;
let displayPower=0;
for(let i=0;i<wave.length;i++){
  const value=silent?0:wave[i]*displayGain;
  wave[i]=Math.sign(value)*softLimit(Math.abs(value),.8);
  displayPower+=wave[i]*wave[i];
}
for(let i=0;i<a.spectrum.length;i++)a.spectrum[i]=silent?0:softLimit(a.spectrum[i]*displayGain,.75);
ControlStudio.spectrum(a,groupEngine);
a.bass=a.energy(20,250);a.mid=a.energy(250,4000);a.treble=a.energy(4000,16000);
a.level=Math.sqrt(displayPower/wave.length);a.sequenceLevel=inputLevel;
if(live){
  detailAnalyser.getByteFrequencyData(detailRaw);if(silent)detailRaw.fill(0);
  const magnitudes=magnitudeByByte(detailAnalyser.minDecibels,detailAnalyser.maxDecibels);
  for(let i=0;i<detailRaw.length;i++){
    const byte=detailRaw[i];detailSpectrum[i]=Math.min(1,byte/255*gain);
    inputMagnitude[i]=magnitudes[byte];detailMagnitude[i]=inputMagnitude[i]*gain;
  }
  a.groups=groupEngine.update(detailSpectrum,a.sampleRate/4096,a.dt,a.time,detailMagnitude);
}else if(mode==='remote'||mode==='preview'){
  a.groups=groupEngine.update(detailSpectrum,a.sampleRate/4096,a.dt,a.time,detailMagnitude);
}else{
  if(mode==='demo')for(let i=0;i<demoMagnitude.length;i++)demoMagnitude[i]=a.spectrum[i]*.03;
  a.groups=groupEngine.update(a.spectrum,a.binHz,a.dt,a.time,mode==='demo'?demoMagnitude:null);
}
a.detailMagnitude=(live||mode==='remote'||mode==='preview')?detailMagnitude:mode==='demo'?demoMagnitude:null;
a.input=input;
a.timbre=!silent&&a.detailMagnitude===detailMagnitude?AudioGroups.timbre(inputMagnitude,a.sampleRate/4096):null;
a.detailBinHz=a.detailMagnitude===detailMagnitude?a.sampleRate/4096:a.binHz;
// Live RMS already includes sensitivity. The capture window sends raw stereo.
a.stereoInputGain=remote?.stereo?.available?gain:1;
a.stereo=live?stereoAnalysis.read(gain):remote?.stereo||{available:false};a.features=groupEngine.features();a.music=window.avsMusic?.update(a);a.rhythm=window.avsRhythm?.update(a);
}
function paintScope(){
if(!$('settings-diagnostics').open||$('play-panel').hidden||libraryDialog?.open||a.time-lastScopePaint<1/30)return;
lastScopePaint=a.time;
const c=$('scope'),g=c.getContext('2d'),ratio=Math.min(2,window.devicePixelRatio||1);
const w=Math.round(c.clientWidth*ratio),h=Math.round(120*ratio);
if(!w)return;
if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
g.clearRect(0,0,w,h);g.fillStyle='#a9ff64';for(let i=0;i<100;i++){const hz=20*Math.pow(1000,i/99),v=a.spectrum[Math.min(raw.length-1,Math.floor(hz/a.binHz))];g.fillRect(i*w/100,h,Math.max(1,w/100-2),-v*h)}g.strokeStyle='#57baff';g.beginPath();for(let i=0;i<wave.length;i+=8){const x=i/wave.length*w,y=h/2+wave[i]*h*.4;if(!i)g.moveTo(x,y);else g.lineTo(x,y)}g.stroke();if(a.time-lastMeterLabel>=.2){lastMeterLabel=a.time;$('meters').textContent=`${mode.toUpperCase()} · GRAVE ${a.bass.toFixed(2)} · MÉDIO ${a.mid.toFixed(2)} · AGUDO ${a.treble.toFixed(2)} · RMS ${a.level.toFixed(2)}`;}
}
function resizeStage(){
 const p=sketch,stage=$('stage');
 const w=stage.clientWidth,h=stage.clientHeight;
 if(!p||!w||!h||(p.width===w&&p.height===h))return;
 // Keep a paused visual visible when rotating a phone or opening a side panel.
 let frozen;
 if(!renderMode.audioOnly&&window.avsPlayer?.visualPaused){
  frozen=document.createElement('canvas');
  frozen.width=p.canvas.width;frozen.height=p.canvas.height;
  frozen.getContext('2d').drawImage(p.canvas,0,0);
 }
 p.resizeCanvas(w,h,true);
 if(renderMode.syncQuality)renderMode.syncQuality(p,true);else renderQuality.reset(p);
 if(frozen){
  const ctx=p.drawingContext;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(frozen,0,0,p.canvas.width,p.canvas.height);
  ctx.restore();
  frozen.width=frozen.height=0;
 }
}
// The analyser owns the mutable audio buffers. Publishing and consuming them
// are synchronous on the main thread. Nothing queues up behind a slow draw.
function createAnalysisClock(signal,read){
 const period=1000/60;
 let due=0,last=-Infinity,source,consumed=-Infinity,peak=0;
 function sample(now,id){
  const reset=id!==source||now-last>500;
  if(!reset&&now<due-.5)return;
  if(reset){source=id;due=now;consumed=-Infinity;peak=0;}
  const dt=reset?period/1000:Math.min(.1,(now-last)/1000);
  due+=Math.max(1,Math.floor((now+.5-due)/period)+1)*period;
  last=now;
  const started=performance.now();
  read(now/1000,dt);
  const cost=performance.now()-started;
  signal.analysisCpuMs=reset?cost:signal.analysisCpuMs+(cost-signal.analysisCpuMs)*.1;
  signal.analysisSequence=(signal.analysisSequence||0)+1;
  signal.sampleTime=now/1000;
  peak=Math.max(peak,signal.rhythm?.onset||0);
 }
 function consume(){
  // A group's refractory period exceeds the longest normal presentation
  // interval. Keep hits between frames, never replay them on faster displays.
  for(const key in signal.groups){
   const group=signal.groups[key];
   group.hit=group.enabled&&group.lastHit>=0&&group.lastHit>consumed;
  }
  consumed=signal.sampleTime;
  if(signal.rhythm)signal.rhythm.onset=peak;
  peak=0;
 }
 return {sample,consume,delay:now=>Math.max(1,Math.ceil(due-now))};
}
// Read the actual connection even after restoring playback or re-enabling
// measurement. The last request may have failed or left another source live.
function usageAudio(player){
 if(mode==='remote')return window.remoteAudio?.sourceType==='mic'?'mic':window.remoteAudio?.connected?'system':'none';
 if(mode!=='live')return 'none';
 return stream?a.captureKind:player?.audioKind??'none';
}
// Feed presets the recorded FFT at normal sensitivity, even for the silent demo.
function analysisMode(){
 return mode==='demo'&&window.avsPlayer?.analysisTrack?'preview':mode;
}
// Preview a beat in the controls without disconnecting or replacing the source.
const analysisClock=createAnalysisClock(a,(now,dt)=>analyseAudio(now,dt,ControlStudio.testSignal?'demo':analysisMode()));
let analysisTimer;
function pumpAnalysis(){
 clearTimeout(analysisTimer);
 if(renderMode.audioOnly||document.hidden){liveAnalysis.stop();return;}
 if(window.avsPlayer?.visualPaused){
  liveAnalysis.stop();
  analysisTimer=setTimeout(pumpAnalysis,100);
  return;
 }
 try{analysisClock.sample(performance.now(),generation);}
 finally{analysisTimer=setTimeout(pumpAnalysis,analysisClock.delay(performance.now()));}
}
document.addEventListener('visibilitychange',pumpAnalysis);
function configureHost(p){
 const stage=$('stage');
 const emptySpectrum=new Float32Array(0);
 let targetFps=1000;

 p.setup=()=>{
  p.frameRate(targetFps);p.pixelDensity(1);
  const wide=p.P2D&&StageColor.canvas2D();
  if(wide){
   p.createCanvas(1,1,p.P2D,wide);
   // p5 removes its default canvas but leaves a supplied canvas detached.
   if(p.canvas.parentElement!==stage)stage.append(p.canvas);
  }else p.createCanvas(1,1);
  p.smooth();p.background(0);
 };
 p.draw=()=>{
  if(sketch!==p||document.hidden)return;
  // Context recovery must not apply uncommitted editor changes.
  if(state?.stageShader?.contextLost&&!state.restarting&&!pendingPresentation&&
     state.stageShader.source===codeEditor.getValue()){
   window.putsMetrics?.failure('context_lost',drawCode?.usagePreset,undefined,'retrying');
   state.restarting=true;
   apply();
   return;
  }
  // A pause may land between scheduling a capture and the next draw.
  // There is no outgoing animation to sample while the player is frozen.
  if(pendingPresentation&&window.avsPlayer?.visualPaused){
   const pending=pendingPresentation;
   pendingPresentation=null;
   pending.commit();
   return;
  }
  const renderer=state.stageShader??state.geometry;
  if(!PresetSettings.switchingModel)renderMode.syncQuality?.(p);
  const limitShader=p===shaderHost&&['balanced','performance'].includes(qualityControl?.value);
  const desiredFps=limitShader?60:renderQuality.cadence||1000;
  if(desiredFps!==targetFps){targetFps=desiredFps;p.frameRate(targetFps);renderQuality.resetSlowFrames();}
  const player=window.avsPlayer, visualPaused=player?.visualPaused;
  // Scale only the clocks delivered to presets. The FFT and rhythm engine
  // continue to sample in real time, including the reverb tail.
  const motion=player?.motionSpeed??1;
  const frameTime=performance.now()/1000;
  pausedSeconds+=(frameTime-(previousFrameTime??frameTime))*(1-motion);
  previousFrameTime=frameTime;
  if(!visualPaused){
   renderQuality.observe(p,renderMode.nativeShader,renderMode.adaptiveEffects,PresetSettings.switchingModel,renderMode.adaptiveGeometry,renderer?.completed);
   renderQuality.apply(p,renderMode);
   // First frame, source changes or a late timer. Never sample twice per deadline.
   analysisClock.sample(performance.now(),generation);
   analysisClock.consume();
   paintScope();
  }
  const muted=mode!=='demo'&&!!player?.isMuted;
  if(stage.hasAttribute('data-audio-muted')!==muted)stage.toggleAttribute('data-audio-muted',muted);
  // Opt-in renderers can reproject a frozen frame on an inspector edit.
  // Leave the FFT, input history, media and both clocks untouched.
  // Present a newly selected scene once, including a worker's first
  // completed image. The normal presentation path retires awaitingFrame.
  const firstStill=visualPaused&&drawCode&&awaitingFrame===drawCode;
  const repaint=firstStill||(visualPaused&&
   state.needsPausedRedraw?.(PresetSettings.pausedParams()??a.presetParams));
  if(visualPaused){
   if(firstStill)renderQuality.apply(p,renderMode);
   window.putsMetrics?.paused(usageAudio(player),player?.audioStart);
   window.VisualRecorder?.pause();renderQuality.warmUp();
   if(!repaint&&(!canTurnInkPage()||!renderer?.manualPageTurning))return;
  }
  // Manual page turns remain interactive while the rest of the scene is frozen.
  const analysisDt=repaint?0:Math.min(.1,p.deltaTime/1000)*(visualPaused?1:motion);
  const sampleDt=a.dt,analysisTime=repaint&&a.analysisTime!=null?a.analysisTime:frameTime-pausedSeconds,speed=Number($('visual-speed')?.value)||1;
  a.analysisTime=analysisTime;a.analysisDt=analysisDt;
  a.dt=analysisDt;
  try{
   if(!repaint)window.avsInputs?.update(p,a);
   const intro=window.PutsOnboarding;
   a.introHeat=intro?.intensity;
   a.introActivated=!!intro?.activated;
   a.introBeat=intro?.beat||0;
   if(a.introBeat)intro.beat*=Math.exp(-analysisDt/.15);
   const introSpeed=a.introHeat==null?1:.32+1.7*a.introHeat;
   a.audioMode=analysisMode();
   a.reducedMotion=$('reduce-stage-motion').checked;
   a.showHUD=document.body.dataset.mode==='studio'&&!window.VisualRecorder?.active;
   const motionScale=a.reducedMotion ? .45 : 1;
   const musicalSpeed=(a.rhythm?.speed??1)*PresetSettings.speed*introSpeed*motionScale;
   a.dt=visualPaused?0:analysisDt*speed*musicalSpeed;
   // Constant-rate motion still respects pause, manual speed and reduced motion.
   if(!visualPaused)steadyTime+=analysisDt*speed*PresetSettings.speed*motionScale;
   a.steadyTime=steadyTime;
   visualTime+=a.dt;a.time=visualTime;
   if(!visualPaused)rememberMusic(a);
   const frame=repaint?{...a,pausedRedraw:true}:visualPaused?{...a,audioMode:'silence',spectrum:emptySpectrum,bass:0,mid:0,treble:0,level:0,rhythm:null}:a;
   frame.colorOutput=StageColor.mode();
   const frameStarted=performance.now(), frameState=state, blending=window.visualTransition.active;
   if(drawCode){
    try{
     if(blending&&renderer?.completed===0){
      // Keep the captured outgoing image until the first bitmap arrives.
      drawCode(p,frame,state);
     }else if(renderMode.directWebGL&&!blending){
      frame.directWebGL=true;
      try{drawCode(p,frame,state);}finally{frame.directWebGL=false;}
     }else window.visualTransition.render(p,frame,()=>{
      p.push();try{drawCode(p,frame,state);}finally{p.pop();}
     });
     // Outgoing and incoming scenes share audio, but only the active one
     // can report a cut to its internal rendering resolution.
     a.internalResolutionCut=!!state.internalResolutionCut;
     // Worker submission and async MilkDrop setup can precede the first image.
     if(renderer?.completed!==0 && state.milkdrop?.ready!==false){
      const value=drawCode.usagePreset;
      if(awaitingFrame===drawCode)finishVisualLoad(applyRevision);
      markPresented(value);
      window.putsMetrics?.frame(value,!visualPaused && !muted && !player?.previewing && (mode==='live'||mode==='remote') &&
       a.sequenceLevel>=.001,p.width,renderer?.completed,
       renderer?.offscreen?renderer.presentedLook:drawCode.usageLook?.journeyUsage?.(state.world)??drawCode.usageLook?.usage,
       usageAudio(player),player?.audioStart);
     }
    }catch(error){
     if(awaitingFrame===drawCode)finishVisualLoad(applyRevision);
     window.putsMetrics?.failure('draw',drawCode.usagePreset,error,window.visualTransition.canRecover?'fallback':'stopped');
     $('error').textContent=error.stack||error.message;
     disposeCurrentState();
     const previous=window.visualTransition.recover();
     drawCode=previous?.fn??null;
     if(!drawCode){markPresented('');window.putsMetrics?.stopped();}
     state=previous?.state??{};
     renderMode=previous?.mode??defaultRenderMode;
     renderMode.syncQuality?.(previous?.host??p,true);
     if(previous?.host)activateHost(previous.host);
    }
   }
   if(drawCode&&!blending&&state===frameState&&measuredState===frameState){
    const cost=performance.now()-frameStarted+(renderer?.presentCpuMs??0);
    if(renderer?.offscreen)renderer.presentCpuMs=0;
    if(renderCount===frameRenderSamples.length)renderTotal-=frameRenderSamples[renderIndex];
    else renderCount++;
    renderTotal+=cost;
    frameRenderSamples[renderIndex]=cost;
    renderIndex=(renderIndex+1)%frameRenderSamples.length;
    a.renderFrameMs=renderTotal/renderCount;
    a.gpuFrameMs=renderer?.gpuFrameMs??state.gpuFrameMs;
    a.workerCpuMs=renderer?.workerCpuMs;
    a.workerFps=renderer?.workerFps;
    if(renderer?.offscreen){
     a.deliveredAnalysisSequence=renderer.presentedSequence;
     a.audioToImageMs=renderer.audioToImageMs;
     a.workerDeliveryMs=renderer.workerDeliveryMs;
    }else{
     a.deliveredAnalysisSequence=a.analysisSequence;
     a.audioToImageMs=Math.max(0,performance.now()-1000*a.sampleTime);
     a.workerDeliveryMs=undefined;
    }
   }
   if(drawCode&&state===frameState){
    const direct=renderMode.directWebGL&&!blending;
    // Read direct WebGL before presentation discards its drawing buffer.
    if(!visualPaused&&window.VisualRecorder?.active&&renderer?.completed!==0&&state.milkdrop?.ready!==false)
     window.VisualRecorder.capture(p.canvas,direct);
    PresetSettings.afterDraw(p.canvas,direct,a.shaderTier);
   }
   measuredState=state;
  }finally{a.time=a.sampleTime;a.dt=sampleDt;}
  const presentation=pendingPresentation;
  pendingPresentation=null;
  presentation?.commit();
 };
}
shaderHost=createShaderHost($('stage'));configureHost(shaderHost);shaderHost.setup();
sketch=shaderHost;resizeStage();pumpAnalysis();shaderHost.loop();
new ResizeObserver(resizeStage).observe($('stage'));
// The library selects the initial preset after loading its saved selection.

// Quality changes rebuild only the current visual, retaining the audio connection.
$('render-quality')?.addEventListener('change',()=>apply());
