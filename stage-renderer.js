// The worker sends a transferable bitmap. Keep a drawable copy for model
// snapshots and transitions without reading pixels back into JavaScript.
const StageRenderer=(()=>{
 const version=new URL(document.currentScript.src).search;
 const renderer=new URLSearchParams(location.search).get('renderer');
 const scenes=new Map();
 let serial=0,worker,idle,disabled=false;
 function close(){
  worker?.terminate();worker=null;
 }
 function fail(){
  disabled=true;
  close();
  for(const scene of scenes.values())scene.fail();
  scenes.clear();
 }
 function start(){
  clearTimeout(idle);
  if(worker)return;
  worker=new Worker('./stage-worker.js'+version);
  worker.onerror=e=>{e.preventDefault();fail();};
  // Some browsers dispatch messageerror without exposing an onmessageerror property.
  worker.addEventListener('messageerror',fail);
  worker.onmessage=({data})=>{
   const scene=scenes.get(data.id);
   if(!scene){data.bitmap?.close();return;}
   if(data.op==='error'){
    if(data.reason==='WebGL context lost')window.putsMetrics?.failure('context_lost',undefined,Error(data.reason),'retrying');
    else if(data.reason==='Frame unavailable')window.putsMetrics?.failure('draw',undefined,Error(data.reason),'retrying');
    fail();return;
   }
   try{scene.receive(data);}catch{data.bitmap?.close();fail();}
  };
 }
 function compile(code,options={stage:true,measure:true}){
  const geometry=options.geometry;
  if(!geometry&&!options.warm&&warming?.code===code)
   return warming.task.then(()=>options.isCurrent&&!options.isCurrent()?null:compile(code,options));
  if(!options.warm&&warming&&warming.code!==code)cancelPending(true);
  const local=()=>geometry||options.warm?null:ShaderStudio.compile(code,options);
  if(disabled||renderer==='webgl'||renderer==='canvas'||typeof Worker!=='function'||
     typeof OffscreenCanvas!=='function'||!OffscreenCanvas.prototype.transferToImageBitmap||
     /\biInk(?:Sheet|Trace)\b/.test(code))return local();
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('bitmaprenderer');
  if(!context)return local();
  canvas.dataset.renderer='worker';
  const sliders=geometry?[]:ShaderStudio.parameters(code);
  for(const slider of sliders)slider.applied=slider.value;
  const id=++serial;
  const wave=/\bi(?:WaveLR|PulseLR|TraceLR)\b/.test(code);
  const sand=/\biSandBed\b/.test(code);
  const spectrum=sand||/\bi(?:Audio|SpectrumHistory|Rain|PulseTint|BandAdvance)\b/.test(code);
  const stereoAudio=/\biStereoAudio\b/.test(code);
  const cacheAudio=!geometry&&(wave||spectrum||stereoAudio);
  const uniforms=new Map();
  let ready=false,disposed=false,busy=false,dirty=false,dirtyUniforms=false;
  let dt=0,elapsed=0,onset=0,beat=0,submitted=0,localShader,watchdog;
  let count=0,lastReport=0,frames=0;
  let pendingSample,pendingSequence,receivedSample,receivedSequence,marked=0;
  let lastSpectrum,lastWave,lastLeft,lastRight,lastLeftWave,lastRightWave;
  function notePresented(now){
   if(!frames||marked===frames)return;
   marked=frames;
   shader.presentedSequence=receivedSequence;
   shader.audioToImageMs=Number.isFinite(receivedSample)?Math.max(0,now-receivedSample):undefined;
  }
  const channel=side=>side&&{rms:side.rms,waveform:wave?side.waveform:null,spectrum:stereoAudio?side.spectrum:null};
  function dispose(){
   if(disposed)return;
   disposed=true;
   clearTimeout(watchdog);
   localShader?.dispose();
   canvas.remove();
   if(scenes.delete(id)&&worker){
    worker.postMessage({id,op:'close'});
    if(!scenes.size)idle=setTimeout(close,30000);
   }
  }
  function restore(){
   if(localShader)return;
   canvas.remove();
   localShader=geometry?geometry.restore():ShaderStudio.compile(code,{stage:true,measure:true});
   for(let i=0;i<sliders.length;i++)localShader.set(localShader.sliders[i],sliders[i].applied);
   for(const [name,value] of uniforms)localShader.setUniform(name,value);
   shader.lastWorkerCpuMs=shader.workerCpuMs=shader.workerFps=undefined;
  }
  let pendingLook;
  const shader={
   source:code,sliders,dispose,
   get offscreen(){return !disabled&&!localShader;},
   get contextLost(){return localShader?.contextLost??false;},
   get gpuFrameMs(){return localShader?localShader.gpuFrameMs:shader.workerGpuMs;},
   get completed(){return shader.offscreen?frames:undefined;},
   setUniform(name,value){
    uniforms.set(name,value);dirtyUniforms=true;
    localShader?.setUniform(name,value);
   },
   set(slider,value){
    if(slider.applied===value)return;
    slider.applied=value;dirty=true;
    if(localShader)localShader.set(localShader.sliders[sliders.indexOf(slider)],value);
   },
   draw(p,a){
    if(disposed)return;
    if(busy&&performance.now()-submitted>3000)fail();
    if(disabled){restore();localShader.draw(p,a);return;}
    geometry?.accumulate(a);
    dt+=a.dt;elapsed+=a.analysisDt;
    onset=Math.max(onset,a.rhythm?.onset||0);
    beat=Math.max(beat,a.rhythm?.beatPulse||0);
    if(!busy){
     const stereo=a.stereo;
     const signal=sand&&a.detailMagnitude||a.spectrum;
     // The analysis clock may tick less often than the display. Keep
     // animation, uniforms and transients live, clone each audio block once.
     const reuseAudio=cacheAudio&&Number.isFinite(a.analysisSequence)&&pendingSequence===a.analysisSequence&&
      lastSpectrum===signal&&lastWave===a.waveform&&lastLeft===stereo?.left?.spectrum&&
      lastRight===stereo?.right?.spectrum&&lastLeftWave===stereo?.left?.waveform&&lastRightWave===stereo?.right?.waveform;
     const frame={dt:Math.min(dt,.3),analysisDt:Math.min(elapsed,.1),time:a.time,steadyTime:a.steadyTime,
      colorOutput:a.directWebGL?a.colorOutput:1,analysisSequence:a.analysisSequence,compactBloom:a.compactBloom,renderBudgetBytes:a.renderBudgetBytes,temporalBloom:a.temporalBloom,shaderScale:a.shaderScale,shaderTier:a.shaderTier,
      seed:a.seed,bass:a.bass,mid:a.mid,treble:a.treble,level:a.level,reducedMotion:a.reducedMotion,
      input:{crestDb:a.input?.crestDb},rhythm:{onset,beatPulse:beat},presetParams:{model:a.presetParams?.model,dynamicColor:a.presetParams?.dynamicColor,paletteMode:a.presetParams?.paletteMode},
      rainLimit:a.rainLimit,binHz:a.binHz,sampleRate:a.sampleRate,spectrum:!reuseAudio&&spectrum?signal:null,waveform:!reuseAudio&&wave?a.waveform:null,
      stereo:stereo&&{available:stereo.available,width:stereo.width,balance:stereo.balance,
       left:reuseAudio?null:channel(stereo.left),right:reuseAudio?null:channel(stereo.right)}};
     if(sand){
      const rhythm=a.rhythm||{};
      Object.assign(frame.rhythm,{bpm:rhythm.bpm,confidence:rhythm.confidence,
       nextBeatIn:rhythm.nextBeatIn,energyTrend:rhythm.energyTrend});
      frame.sandMagnitude=!!a.detailMagnitude;
      frame.binHz=frame.sandMagnitude?a.detailBinHz:a.binHz;
     }
     geometry?.sample(frame,a);
     pendingSample=a.sampleTime*1000;pendingSequence=a.analysisSequence;
     lastSpectrum=signal;lastWave=a.waveform;
     lastLeft=stereo?.left?.spectrum;lastRight=stereo?.right?.spectrum;
     lastLeftWave=stereo?.left?.waveform;lastRightWave=stereo?.right?.waveform;
     pendingLook=shader.usageLook?.usage;
     submitted=performance.now();
     worker.postMessage({id,op:'draw',cacheAudio,reuseAudio,width:p.width,height:p.height,frame,
      values:dirty?sliders.map(s=>s.applied):null,uniforms:dirtyUniforms?uniforms:null});
     busy=true;dirty=dirtyUniforms=false;
     dt=elapsed=onset=beat=0;
    }
    if(!frames)return;
    if(geometry)geometry.present(p,a,canvas);
    else if(a.directWebGL)a.presentWebGL(canvas);
    else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
    if(marked!==frames)notePresented(performance.now());
   }
  };
  return new Promise((resolve,reject)=>{
   try{start();}catch{fail();resolve(null);return;}
   scenes.set(id,{
    cancel(includeWarm){
     if(ready||(!includeWarm&&options.warm))return;
     dispose();resolve(null);
    },
    fail(){
     clearTimeout(watchdog);
     if(!ready)resolve(null);
    },
    receive(data){
     if(data.op==='skipped'){dispose();resolve(null);return;}
     if(data.op==='compile-error'){
      dispose();reject(Error(data.reason));return;
     }
     if(data.op==='open'){
      clearTimeout(watchdog);
      ready=true;
      shader.initialPixels=data.initialPixels;
      shader.textureLimit=data.textureLimit;
      shader.openStats=data.stats;
      resolve(shader);return;
     }
     const {bitmap,filter,cpu,gpu}=data;
     const started=performance.now();
     if(canvas.width!==bitmap.width)canvas.width=bitmap.width;
     if(canvas.height!==bitmap.height)canvas.height=bitmap.height;
     context.transferFromImageBitmap(bitmap);
     canvas.colorOutput=data.colorOutput;
     canvas.colorInternal=data.colorInternal;
     canvas.colorCurve=data.colorCurve;
     canvas.colorSequence=frames+1;
     if(canvas.style.filter!==filter)canvas.style.filter=filter;
     geometry?.receive(data);
     shader.presentedLook=pendingLook;
     busy=false;
     const now=performance.now();
     shader.lastWorkerCpuMs=cpu;
     shader.workerCpuMs=frames?shader.workerCpuMs+.1*(cpu-shader.workerCpuMs):cpu;
     shader.workerGpuMs=gpu;
     shader.presentCpuMs=now-started;
     if(!frames||now-lastReport>1500){lastReport=now;count=0;}
     else count++;
     receivedSample=pendingSample;receivedSequence=pendingSequence;
     shader.workerDeliveryMs=now-submitted;
     frames++;
     if(canvas.isConnected)notePresented(now);
     if(now-lastReport>=550){
      shader.workerFps=1000*count/(now-lastReport);
      count=0;lastReport=now;
     }
    }
   });
   watchdog=setTimeout(fail,12000);
   worker.postMessage({id,op:'open',code,warm:options.warm,kind:geometry?.kind,initial:geometry?.initial});
   if(geometry)geometry.initial=null;
  }).then(result=>{
   if(disposed)return null;
   if(options.isCurrent&&!options.isCurrent()){dispose();return null;}
   return result??local();
  });
 }
 // At most one speculative link, and only on a worker the stage already owns.
 // A matching selection waits for the cache handoff instead of linking twice.
 let warming;
 function warm(code){
  if(!worker||disabled||warming||!ShaderStudio.isShader(code))return;
  const task=Promise.resolve(compile(code,{warm:true})).then(shader=>shader?.dispose())
   .catch(()=>{}).finally(()=>{warming=null;});
  warming={code,task};
  return task;
 }
 function cancelPending(includeWarm=false){
  for(const scene of scenes.values())scene.cancel(includeWarm);
 }
 return {compile,warm,cancelPending};
})();
