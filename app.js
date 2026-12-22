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
let raw=new Uint8Array(1024),wave=new Float32Array(2048),demoMagnitude=new Float32Array(1024);
const a={spectrum:new Float32Array(1024),waveform:wave,bass:0,mid:0,treble:0,level:0,time:0,dt:0,sampleRate:48000,binHz:48000/2048};
// Radar tones use the output device directly so they cannot enter the FFT.
function playRadarBleep(pitch,strength,delay){
 if(!context||context.state!=='running'||document.hidden)return;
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
 if($('preset').value!=='file:presets/retro-scope.js'||!(a.presetParams?.model&16))return;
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
function message(t){$('status').textContent=t}
function resizeFFT(){const n=+$('fft').value;if(analyser)analyser.fftSize=n;if(wave.length!==n){raw=new Uint8Array(n/2);wave=new Float32Array(n);a.spectrum=new Float32Array(n/2);demoMagnitude=new Float32Array(n/2);a.waveform=wave;}a.binHz=a.sampleRate/n}
function disconnect({preserveRemote=false}={}){window.avsPlayer?.onDisconnect();$('example-player').replaceChildren();$('example-player').hidden=true;window.avsMusic?.reset();window.avsRhythm?.reset();if(!preserveRemote)window.remoteAudio?.detach();generation++;groupEngine.reset();visualGain=1;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;if(source)source.disconnect();source=null;if(media){media.pause();media.removeAttribute('src');media.load();media=null}if(url)URL.revokeObjectURL(url);url=null;mode='silence'}
async function init(){const AudioEngine=window.AudioContext||window.webkitAudioContext;context ||= new AudioEngine();if(!outputGain){outputGain=context.createGain();outputGain.connect(context.destination);}if(!analyser){analyser=context.createAnalyser();analyser.maxDecibels=0;}if(!detailAnalyser){detailAnalyser=context.createAnalyser();detailAnalyser.fftSize=4096;detailAnalyser.smoothingTimeConstant=0.05;detailAnalyser.minDecibels=-110;detailAnalyser.maxDecibels=0;}stereoAnalysis ||= new StereoAnalysis(context);a.sampleRate=context.sampleRate;resizeFFT();await context.resume();}
let captureRequest=0;
async function capture(kind){
 window.putsMetrics?.request(kind);
 const request=++captureRequest;
 let ticket=generation,captured,nextSource;
 try{
  const devices=navigator.mediaDevices;
  const blocked=window.captureGuide?.blockedReason(kind);
  if(blocked){window.putsMetrics?.event('capture_result','unsupported');message(blocked);return;}
  if(kind==='system'&&!devices?.getDisplayMedia){window.putsMetrics?.event('capture_result','unsupported');message('O compartilhamento de áudio precisa de um navegador compatível e uma conexão segura.');return;}
  if(kind==='mic'&&!devices?.getUserMedia){window.putsMetrics?.event('capture_result','unsupported');message('O acesso ao microfone precisa de um navegador compatível e uma conexão segura.');return;}
  const pending=kind==='system'?devices.getDisplayMedia({video:{frameRate:{ideal:1,max:1}},audio:{suppressLocalAudioPlayback:false},systemAudio:'include',surfaceSwitching:'include'}):devices.getUserMedia({audio:true});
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
  window.putsMetrics?.connected(kind);
  window.putsMetrics?.event('capture_result','connected');
  const ended=()=>{if(ticket===generation){window.putsMetrics?.event('capture_result','ended');disconnect();message('Captura encerrada.');}};
  tracks.forEach(track=>track.addEventListener('ended',ended,{once:true}));
  $('source-close').click();document.dispatchEvent(new Event('puts-audio-selected'));
  window.avsPlayer?.refresh();message(kind==='system'?'Áudio compartilhado conectado nesta página.':'Microfone conectado.');
 }catch(error){
  if(ticket===generation&&request===captureRequest)window.putsMetrics?.event('capture_result',error.name==='NotAllowedError'?'cancel_or_denied':error.code==='no-audio-track'?'no_audio':'failed');
  if(ticket===generation&&request===captureRequest)message(window.captureGuide?.describeError(error,kind)||'Captura não iniciada: '+error.message);
 }finally{
  nextSource?.disconnect();captured?.getTracks().forEach(track=>track.stop());
 }
}
$('mic').onclick=()=>capture('mic');
$('demo').onclick=()=>{disconnect();mode='demo';message('Demo sintética visual · sem áudio real.')};
// Saved tracks are listed by metadata. Read the audio and create a URL only for playback.
let localMusic=[];
let temporaryMusic=[];
let localPlayback;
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
async function playLocalFile(index){
 const track=localMusic[index];if(!track)return;
 disconnect();const ticket=generation;
 localPlayback={track,ticket};
 window.putsMetrics?.request('local');
 try{
  await init();if(ticket!==generation)return;
  const audio=track.file??await savedMusic.audio(track.id);
  if(ticket!==generation)return;
  url=URL.createObjectURL(audio);media=new Audio(url);media.loop=false;
  media.onended=()=>{
   if(ticket!==generation)return;
   const next=localMusic.indexOf(track)+1;
   if(next<localMusic.length)playLocalFile(next);
   else stopLocalPlayback('Sua lista chegou ao fim.');
  };
  media.onerror=()=>{if(ticket===generation){stopLocalPlayback('Não foi possível tocar este arquivo. Escolha outro formato ou outra música.');$('audio-list-status').textContent='Não foi possível tocar: '+track.name;}};
  source=context.createMediaElementSource(media);source.connect(analyser);source.connect(detailAnalyser);stereoAnalysis.connect(source);source.connect(outputGain);
  await media.play();if(ticket!==generation)return;
  updateLocalNavigation(track);
  mode='live';window.putsMetrics?.connected('local');window.avsPlayer?.fileStarted(track.name);message('');
  $('source-close').click();document.dispatchEvent(new Event('puts-audio-selected'));
 }catch(err){if(ticket===generation){window.putsMetrics?.failure('local_read');disconnect();message('Não foi possível tocar: '+track.name);$('audio-list-status').textContent='Não foi possível tocar: '+track.name;}}
}
function stopLocalPlayback(status){
 disconnect();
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
    if(focus&&!$('source-panel').hidden)(container.querySelector('.local-track')||$('local-files-toggle')).focus();
    storageStatus.textContent='Música removida do navegador.';
   }catch{
    remove.disabled=false;
    storageStatus.textContent='Não foi possível remover a música salva.';
   }
  };
  row.append(play,remove);fragment.append(row);
 }
 container.replaceChildren(fragment);
}
async function restoreSavedMusic(){
 const tracks=await savedMusic.list();
 renderLocalMusic($('saved-track-list'),tracks,{saved:true});
 $('saved-music').hidden=!tracks.length;
}
async function saveLocalFiles(files,tracks){
 storageStatus.textContent='Salvando músicas…';
 try{
  if(!await savedMusic.add(files)){
   storageStatus.textContent='Limite de músicas salvas atingido. Os arquivos desta seleção ficam disponíveis só nesta sessão.';
   return;
  }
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
 if(!selected.length){$('audio-list-status').textContent='Nenhum arquivo de áudio encontrado.';return;}
 const tracks=selected.map(file=>({file,name:file.name,path:file.webkitRelativePath}));
 localMusic=temporaryMusic=tracks;
 renderLocalMusic($('local-track-list'),tracks);
 $('audio-list-status').textContent=selected.length+' músicas · reprodução em sequência';
 playLocalFile(0);
 if(save)saveLocalFiles(selected,tracks);
}
$('file').onclick=()=>$('upload').click();$('folder').onclick=()=>$('upload-folder').click();
for(const id of ['upload','upload-folder'])$(id).onchange=e=>{importLocalFiles(e.target.files,$('save-local-music').checked);e.target.value='';};
// Only accept files on the player. Leave editor and dialog drops alone.
const dropHint=document.createElement('div');
dropHint.id='music-drop';dropHint.hidden=true;
$('visual-screen').append(dropHint);
function musicDrop(event){
 return event.dataTransfer?.types.includes('Files')&&document.body.dataset.mode!=='studio'&&
  !window.PutsOnboarding?.active&&!document.querySelector('dialog[open]')&&!event.target.closest('input,textarea,.ace_editor');
}
document.addEventListener('dragover',event=>{
 if(event.dataTransfer?.types.includes('Files'))event.preventDefault();
 if(!musicDrop(event)){dropHint.hidden=true;return;}
 event.preventDefault();
 if(dropHint.hidden){
  dropHint.textContent=window.PutsI18n.t('Solte aqui sua música ou presets .milk');
  dropHint.hidden=false;
 }
});
document.addEventListener('dragleave',event=>{if(!event.relatedTarget)dropHint.hidden=true;});
document.addEventListener('drop',event=>{
 dropHint.hidden=true;
 const presets=Array.from(event.dataTransfer?.files||[]).filter(file=>/\.milk$/i.test(file.name));
 if(presets.length){
  event.preventDefault();
  if(!$('library-dialog').open)$('library-toggle').click();
  window.localPresets.importMilkDrop(presets);
  return;
 }
 if(!musicDrop(event))return;
 event.preventDefault();
 if(!Array.from(event.dataTransfer.files).some(isAudioFile)){
  if($('source-panel').hidden)$('track-picker').click();
  $('personal-options').open=true;
 }else if(!$('source-panel').hidden)$('source-close').click();
 importLocalFiles(event.dataTransfer.files,false);
});
restoreSavedMusic().catch(()=>{window.putsMetrics?.failure('storage');storageStatus.textContent='O armazenamento de músicas está indisponível neste navegador.';});
$('fft').onchange=resizeFFT;
let drawCode,state={},sketch;
const defaultRenderMode={directWebGL:false,canBlend:true,sharpCanvas:false,nativeShader:false,fullResolutionCanvas:false};
let renderMode=defaultRenderMode;
a.presentWebGL=(canvas,overlay=false)=>{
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
 if(renderMode.directWebGL)$('stage').querySelectorAll('.direct-webgl-stage').forEach(canvas=>canvas.remove());
 const dispose=state.dispose;state.dispose=null;
 if(typeof dispose==='function')try{dispose()}catch(error){console.warn('Preset cleanup:',error.message)}
}

const frameRenderSamples = [];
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
function activateHost(host,keepOutgoing=false){
 if(sketch===host)return;
 if(sketch){
  sketch.noLoop();sketch.canvas.hidden=true;
  // Keep the inactive host available without holding a stage-sized backing store.
  if(!keepOutgoing)releaseHost(sketch);
 }
 sketch=host;sketch.canvas.hidden=false;resizeStage();sketch.loop();
}
function apply({randomizeLook=false,compiledShader=null,frame=null,prepared=null}={}){
 pendingPresentation?.cancel();
 pendingPresentation=null;
 const revision=++applyRevision;
 const loading=$('visual-loading');
 loading.hidden=true;
 let pendingShader;
 try{
  const code=codeEditor.getValue();
  if(MilkDrop.isPreset(code)&&!MilkDrop.ready(code)){
    MilkDrop.preload(code).then(()=>{
     if(revision===applyRevision&&code===codeEditor.getValue())apply({randomizeLook});
    }).catch(error=>{if(revision===applyRevision)$('error').textContent=error.message;});
    return true;
  }
  const isCurrent=()=>revision===applyRevision&&code===codeEditor.getValue();
  const compiled=compiledShader??(ShaderStudio.isShader(code)
   ?ShaderStudio.compile(code,{isCurrent:(drawCode||/^\/\/ @putsputs-parallel-compile\s*$/m.test(code))?isCurrent:undefined})
   :null);
  if(compiled?.then){
   $('error').textContent='';
   loading.hidden=!!drawCode;
   compiled.then(shader=>{
    if(shader&&isCurrent())apply({randomizeLook,compiledShader:shader});
    else {
     shader?.dispose();
     if(revision===applyRevision)loading.hidden=true;
    }
   }).catch(error=>{
    if(revision!==applyRevision)return;
    loading.hidden=true;
    if(isCurrent()){window.putsMetrics?.failure('shader_compile');$('error').textContent=error.message;}
   });
   return true;
  }
  const shader=pendingShader=compiled;
  const render=shader?.draw??new Function('p','a','s',code);
  // Warm up a native stage offscreen while its predecessor keeps drawing.
  if(!prepared&&!shader&&/^\/\/ @putsputs-prepare-stage\s*$/m.test(code)){
   const look=PresetSettings.bind($('preset').value,null,randomizeLook);
   const candidate={preparing:true,preparedLook:look};
   loading.hidden=!!drawCode;
   Promise.resolve().then(()=>render(sketch,{...a,time:visualTime,seed:window.avsInputs?.selectedSeed(),presetParams:look.values},candidate)).then(()=>{
    if(!isCurrent()){candidate.dispose?.();return;}
    candidate.preparing=false;
    apply({randomizeLook,prepared:candidate});
   }).catch(error=>{
    candidate.dispose?.();
    if(isCurrent()){loading.hidden=true;$('error').textContent=error.message;}
   });
   return true;
  }
  // Link the heavy city programs while the current scene keeps playing.
  // Defer capturing its last frame until the new program is actually ready.
  if(!prepared&&!shader&&/^\/\/ @putsputs-prepare-program\s*$/m.test(code)){
   const candidate={preparing:true};
   render(sketch,a,candidate);
   candidate.preparing=false;
   const {gl,program,parallel}=candidate.linked;
   loading.hidden=!!drawCode;
   $('error').textContent='';
   const poll=()=>{
    if(!isCurrent()){
     candidate.dispose();
     if(revision===applyRevision)loading.hidden=true;
     return;
    }
    if(!gl.isContextLost()&&parallel&&!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)){
     requestAnimationFrame(poll);
     return;
    }
    if(gl.isContextLost()||!gl.getProgramParameter(program,gl.LINK_STATUS)){
     loading.hidden=true;
     $('error').textContent=gl.getProgramInfoLog(program)||'Falha ao preparar o programa WebGL.';
     candidate.dispose();
     return;
    }
    apply({randomizeLook,prepared:candidate});
   };
   requestAnimationFrame(poll);
   return true;
  }
  const renderer=new URLSearchParams(location.search).get('renderer');
  const nextHost=shader||code.includes('// @putsputs-native-host-v1')?shaderHost:legacyHost;
  if(!nextHost){
    loadLegacyHost().then(()=>{if(revision===applyRevision&&code===codeEditor.getValue())apply({randomizeLook});}).catch(error=>{if(revision===applyRevision)$('error').textContent=error.message;});
    return true;
  }
  const direct=shader?renderer!=='canvas':renderer==='webgl'&&code.startsWith('// @putsputs-canvas-webgl')||renderer!=='canvas'&&code.startsWith('// @putsputs-direct-webgl');
  const milkdrop=MilkDrop.isPreset(code);
  const shaderSource=!!shader||milkdrop||/a\.shaderScale\b/.test(code);
  const usesWebGL=shaderSource||/^\/\/ @putsputs-(?:direct|canvas)-webgl/.test(code);
  const blendable=!!shader||!direct||/^\/\/ @putsputs-(?:direct|canvas)-webgl\r?\n\/\/ @putsputs-blendable/.test(code);
  const transition=window.visualTransition;
  const canTransition=blendable&&sketch?.canvas&&drawCode&&transition;
  const freeze=canTransition&&(PresetSettings.switchingModel||sketch!==nextHost||!renderMode.canBlend||
   ((usesWebGL||renderMode.usesWebGL)&&!(milkdrop&&renderMode.milkdrop)));
  if(freeze&&!frame&&renderMode.directWebGL&&!transition.active){
   // Capture after the outgoing draw, while its WebGL drawing buffer is valid.
   pendingPresentation={
    cancel:()=>{shader?.dispose();prepared?.dispose();},
    commit:()=>{
     if(!isCurrent()){shader?.dispose();prepared?.dispose();return;}
     const layers=[...$('stage').querySelectorAll('.direct-webgl-stage')];
     apply({randomizeLook,compiledShader:shader,prepared,frame:transition.capture(sketch.canvas,layers)});
    }
   };
   return true;
  }
  const look=prepared?.preparedLook??PresetSettings.bind($('preset').value,shader,randomizeLook);
  const fn=(p,a,s)=>{a.playRadarBleep=drawCode===fn?playRadarBleep:undefined;a.presetParams=look.values;look.updateShader();render(p,a,s);};
  const outgoing=freeze?(frame||transition.capture(sketch.canvas)):null;
  if(outgoing)PresetSettings.compositeModel(outgoing);
  const oldHost=sketch;
  const previous=canTransition?{fn:drawCode,state,mode:renderMode,host:oldHost,
   animateOutgoing:!!outgoing&&!PresetSettings.switchingModel&&renderMode.canBlend,
   releaseHost:oldHost===nextHost?null:()=>{if(sketch!==oldHost)releaseHost(oldHost);}}:null;
  if(previous){
   if(renderMode.directWebGL)$('stage').querySelectorAll('.direct-webgl-stage').forEach(canvas=>canvas.remove());
   activateHost(nextHost,!!previous.animateOutgoing);
   transition.begin(sketch.canvas,previous,outgoing,$('preset').value,a);
  }else{
   transition?.cancel();
   disposeCurrentState();
   activateHost(nextHost);
  }
  ShaderStudio.controls(shader,field=>look.applyShaderDefault(field));
  PresetSettings.activate(look);
  renderMode={
   directWebGL:direct,canBlend:blendable,nativeShader:shaderSource,usesWebGL,milkdrop,
   initialPixels:shader?.initialPixels,
   sharpCanvas:code.startsWith('// @putsputs-sharp-canvas'),
   fullResolutionCanvas:code.startsWith('// @putsputs-full-resolution')
  };
  fn.analyticsPreset=$('preset').value;
  drawCode=fn;
  state=shader?{dispose:shader.dispose}:(prepared??{});
  pendingShader=null;
  frameRenderSamples.length=0;
  a.renderFrameMs=a.gpuFrameMs=undefined;
  renderQuality.reset(sketch,renderMode.initialPixels);
  window.avsInputs?.reset(sketch);
  window.avsInputs?.setOrbit?.(code.includes('// @putsputs-orbit-drag')?sketch.canvas:null);
  sketch.canvas.setAttribute('aria-label','Animação que reage ao áudio. Clique para usar mouse e teclado.');
  // Keep the last displayed composite until the incoming renderer has drawn.
  if(!previous)sketch.background(0);
  $('error').textContent='';
  try{localStorage.setItem('avs-code',codeEditor.getValue());}catch{}
  return true;
 }catch(error){
  window.putsMetrics?.failure('shader_compile');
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
 const revision=++applyRevision;
 const previous=codeEditor.getValue();
 try{
  const code=/\.milk$/i.test(file.name)?await MilkDrop.importFile(file):await file.text();
  if(revision!==applyRevision||previous!==codeEditor.getValue())return;
  codeEditor.setValue(code);
  apply();
 }catch(error){if(revision===applyRevision)$('error').textContent=error.message;}
}
$('codefile').onchange=importPreset;
function syncFullscreen(){
  const active=Boolean(document.fullscreenElement)||$('visual-screen').classList.contains('immersive');
  const audioControls=$('local-player');
  const destination=$(active?'fullscreen-audio':'header-controls');
  if(audioControls.parentElement!==destination)destination.append(audioControls);
  const volumeControl=$('music-volume-control');
  const playbackStatus=$('playback-status');
  const volumeDestination=active?destination:playbackStatus.parentElement;
  if(volumeControl.parentElement!==volumeDestination){
    volumeDestination.insertBefore(volumeControl,active?audioControls:playbackStatus);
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
    }else message('Não foi possível abrir tela cheia: '+e.message);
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
  }catch(e){message(e.message);}
};
$('full-lab').onclick=()=>enterFullscreen(document.documentElement);
document.addEventListener('keydown',event=>{if(event.code==='Escape'&&$('visual-screen').classList.contains('immersive')&&!$('library-dialog').open&&!$('stage-color-picker').open&&$('source-panel').hidden)$('full').click();});
document.addEventListener('fullscreenchange',syncFullscreen);
let lastSignal=-Infinity;
setInterval(()=>{
 const dot=$('audio-signal');
 dot.hidden=mode!=='live'&&mode!=='remote';
 if(dot.hidden){lastSignal=-Infinity;return;}
 if(a.sequenceLevel>=.001&&(mode==='remote'||audioAvailable()))lastSignal=performance.now();
 const receiving=performance.now()-lastSignal<1800;
 dot.classList.toggle('receiving',receiving);
 dot.title=window.PutsI18n.t(receiving?'Recebendo áudio da fonte.':'sem sinal audível');
},350);
function audioAvailable(){
  if(!context || context.state!=='running')return false;
  if(stream){const track=stream.getAudioTracks()[0];return !!track && track.readyState==='live' && !track.muted;}
  return !!media && !media.paused && !media.ended;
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
let lastAnalysisTime,lastScopePaint=-Infinity,lastMeterLabel=-Infinity,visualTime=0,visualGain=1;
// Keep quiet passages quiet. Attenuate sustained loud input and round off peaks.
function softLimit(value,knee){
  if(value<=knee)return value;
  const excess=value-knee,headroom=1-knee;
  return knee+headroom*excess/(headroom+excess);
}
function update(p){a.time=performance.now()/1000;a.dt=Math.min(.1,p.deltaTime/1000);if(lastAnalysisTime!==undefined && a.time-lastAnalysisTime>.5)groupEngine.reset();lastAnalysisTime=a.time;const gain=+$('gain').value*PresetSettings.reactivity,live=mode==='live'&&audioAvailable(),remote=mode==='remote'?window.remoteAudio.read():null;let silent=false;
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
  silent=Math.sqrt(wave.reduce((sum,x)=>sum+x*x,0)/wave.length)<.0001;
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
  analyser.getFloatTimeDomainData(wave);
  for(let i=0;i<raw.length;i++)a.spectrum[i]=raw[i]/255*(100/85);
}
else if(mode==='demo'){for(let i=0;i<raw.length;i++)a.spectrum[i]=(.3+.25*Math.sin(i*.03+a.time*3))*Math.exp(-i/raw.length*4)*(.6+.4*Math.sin(a.time*6));for(let i=0;i<wave.length;i++)wave[i]=Math.sin(i*.04+a.time*5)*(.15+.2*Math.sin(a.time*3))}
else{a.spectrum.fill(0);wave.fill(0)}
const input=AudioGroups.measureInput(wave);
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
a.showHUD=document.body.dataset.mode==='studio';
a.detailMagnitude=(live||mode==='remote'||mode==='preview')?detailMagnitude:mode==='demo'?demoMagnitude:null;
a.input=input;
a.timbre=!silent&&a.detailMagnitude===detailMagnitude?AudioGroups.timbre(inputMagnitude,a.sampleRate/4096):null;
a.detailBinHz=a.detailMagnitude===detailMagnitude?a.sampleRate/4096:a.binHz;
a.stereo=live?stereoAnalysis.read(gain):remote?.stereo||{available:false};a.features=groupEngine.features();a.music=window.avsMusic?.update(a);a.rhythm=window.avsRhythm?.update(a);
window.avsInputs?.update(p,a);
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
 if(window.avsPlayer?.visualPaused){
  frozen=document.createElement('canvas');
  frozen.width=p.canvas.width;frozen.height=p.canvas.height;
  frozen.getContext('2d').drawImage(p.canvas,0,0);
 }
 p.resizeCanvas(w,h,true);
 renderQuality.reset(p,renderMode.initialPixels);
 if(frozen){
  const ctx=p.drawingContext;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(frozen,0,0,p.canvas.width,p.canvas.height);
  ctx.restore();
  frozen.width=frozen.height=0;
 }
}
function configureHost(p){
 const stage=$('stage');
 let targetFps=1000;

 p.setup=()=>{
  p.frameRate(targetFps);p.pixelDensity(1);p.createCanvas(1,1);
  p.smooth();p.background(0);
 };
 p.draw=()=>{
  if(sketch!==p)return;
  const limitShader=p===shaderHost&&['balanced','performance'].includes(qualityControl?.value);
  const desiredFps=libraryDialog?.open?24:limitShader?60:1000;
  if(desiredFps!==targetFps){targetFps=desiredFps;p.frameRate(targetFps);renderQuality.resetSlowFrames();}
  const player=window.avsPlayer, visualPaused=player?.visualPaused;
  if(!visualPaused){renderQuality.observe(p,renderMode.nativeShader);renderQuality.apply(p,renderMode);update(p);}
  const muted=mode!=='demo'&&!!player?.isMuted;
  if(stage.hasAttribute('data-audio-muted')!==muted)stage.toggleAttribute('data-audio-muted',muted);
  if(visualPaused){renderQuality.warmUp();return;}
  const analysisTime=a.time,analysisDt=a.dt,speed=Number($('visual-speed')?.value)||1;
  a.analysisTime=analysisTime;a.analysisDt=analysisDt;
  const intro=window.PutsOnboarding;
  a.introHeat=intro?.intensity;
  a.introActivated=!!intro?.activated;
  a.introBeat=intro?.beat||0;
  if(a.introBeat)intro.beat*=Math.exp(-analysisDt/.15);
  const introSpeed=a.introHeat==null?1:.32+1.7*a.introHeat;
  a.reducedMotion=$('reduce-stage-motion').checked;
  const motionScale=a.reducedMotion ? .45 : 1;
  const musicalSpeed=(a.rhythm?.speed??1)*PresetSettings.speed*introSpeed*motionScale;
  visualTime+=analysisDt*speed*musicalSpeed;a.time=visualTime;a.dt=analysisDt*speed*musicalSpeed;
  rememberMusic(a);
  const frameStarted=performance.now(), frameState=state, blending=window.visualTransition.active;
  if(drawCode){
   try{
    if(renderMode.directWebGL&&!blending){
     a.directWebGL=true;
     try{drawCode(p,a,state);}finally{a.directWebGL=false;}
    }else window.visualTransition.render(p,a,()=>{
     p.push();try{drawCode(p,a,state);}finally{p.pop();}
    });
    window.putsMetrics?.frame(drawCode,drawCode.analyticsPreset,analysisDt,
      !muted && (mode==='live'||mode==='remote') && a.sequenceLevel>=.001,p.width);
   }catch(error){
    window.putsMetrics?.failure('draw');
    $('error').textContent=error.stack||error.message;
    disposeCurrentState();
    const previous=window.visualTransition.recover();
    drawCode=previous?.fn??null;
    state=previous?.state??{};
    renderMode=previous?.mode??defaultRenderMode;
    if(previous?.host)activateHost(previous.host);
   }
  }
  if(drawCode&&!blending&&state===frameState&&measuredState===frameState){
   frameRenderSamples.push(performance.now()-frameStarted);
   if(frameRenderSamples.length>120)frameRenderSamples.shift();
   a.renderFrameMs=frameRenderSamples.reduce((sum,ms)=>sum+ms,0)/frameRenderSamples.length;
   a.gpuFrameMs=state.gpuFrameMs;
  }
  if(drawCode&&state===frameState)PresetSettings.afterDraw(p.canvas,renderMode.directWebGL&&!blending);
  measuredState=state;
  a.time=analysisTime;a.dt=analysisDt;
  const presentation=pendingPresentation;
  pendingPresentation=null;
  presentation?.commit();
 };
}
shaderHost=createShaderHost($('stage'));configureHost(shaderHost);shaderHost.setup();
sketch=shaderHost;resizeStage();shaderHost.loop();
new ResizeObserver(resizeStage).observe($('stage'));
// The library selects the initial preset after loading its saved selection.

// Quality changes rebuild only the current visual, retaining the audio connection.
$('render-quality')?.addEventListener('change',()=>apply());
