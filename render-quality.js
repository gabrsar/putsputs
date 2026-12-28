// Resolution and shader detail adapt to the measured render cadence.
function createRenderQuality(qualityControl,libraryDialog,a){
 let probeBase=0,scaleLimit=2,scaleFloor=.25,failedScale=Infinity,retryMs=0,sampleMs=0,sampleFrames=0;
 let autoScale=1,shaderTier=3,fastFrameTime=0,qualityWarmup=650,recoveryWait=7500,lastUpgrade=0;
 let cadence=0,limitedMs=0,retryCadence=6000,probingCadence=false;
 let reason='initial',shortest=Infinity,longest=0,detailLimit=3,detailWait=0;
 const scaleTier=()=>autoScale<=.35?0:autoScale<=.6?1:autoScale<.9?2:3;
 let profile,previousCompleted,delivered=0,temporal=false;
 let restoreScale=0,restoreRain=0,notified=false,changedAt;
 // Compare against the level that was actually shed. A cold pixel cap, a
 // rejected supersampling probe or a manual preset isn't an overload.
 function reduction(){
  if(cadence)return 'cadence';
  if(a.internalResolutionCut||restoreScale&&autoScale<restoreScale*.999)return 'resolution';
  if(detailLimit<3||qualityControl?.value!=='auto'&&shaderTier<shaderQualityLimit()||
     rain&&a.rainLimit<restoreRain)return 'effects';
  return compactBloom||temporal?'bloom':'';
 }
 function notice(now){
  if(a.qualitySuspended||document.hidden||window.avsPlayer?.visualPaused){
   changedAt=undefined;
   return notified;
  }
  const reduced=!!reduction();
  if(reduced===notified)changedAt=undefined;
  else if(now-(changedAt??=now)>=(reduced?1500:3000)){
   notified=reduced;
   changedAt=undefined;
  }
  return notified;
 }
 let bytesPerPixel=0,geometryKind=false,compactBloom=false;
 const memory=window.navigator?.deviceMemory;
 // Conservative working set for Auto. Browser-managed resources are estimates,
 // not a query for physical video RAM. Manual resolutions remain explicit.
 const budget=(memory<=2?64:memory<=4?128:256)*1024*1024;
 const profiles=new Map();
 const rainRetry=20000,rainDrain=3000;
 let rain=false,rainWait=0,rainStable=0;
 // Adjust concurrent streams before lowering image quality. The music still
 // determines when each stream starts. Never infer headroom from silence.
 function tuneRain(fps,steady50,elapsed){
  rainWait=Math.max(0,rainWait-elapsed);
  if(!(a.level>.001||a.bass>.02||a.mid>.02||a.treble>.02)||cadence||probeBase){
   rainStable=0;
   return false;
  }
  if(!steady50&&fps<55&&a.rainLimit>40&&rainWait<=rainRetry-rainDrain){
   restoreRain=Math.max(restoreRain,a.rainLimit);
   a.rainLimit=Math.max(40,Math.floor(a.rainLimit*.7));
   rainStable=fastFrameTime=0;
   rainWait=rainRetry;
   reason='rain-backoff';
   return fps>=40;
  }
  rainStable=(fps>=57||steady50)&&!rainWait?rainStable+elapsed:0;
  if(rainStable>=1600&&a.rainLimit<200){
   a.rainLimit=Math.min(200,a.rainLimit+10);
   rainStable=fastFrameTime=0;
   reason='rain-probe';
   return true;
  }
  return false;
 }
 function scene(key,code,look,renderer,initialPixels,bytes,kind){
  // Retain only a small source fingerprint, never preset code or GL objects.
  let hash=2166136261;
  for(let i=0;i<code.length;i++)hash=Math.imul(hash^code.charCodeAt(i),16777619);
  const prefix=key+'|'+code.length+'|'+hash+'|';
  const choices=look.fields?.filter(f=>(f.options||f.step===1)&&f.name.startsWith('uniform:'))??[];
  const previous=new Array(choices.length);
  // A measuring instrument draws controls and text into its 2D host.
  // Drop supersampling and then cadence before making labels subpixel.
  const readable=code.includes('// @putsputs-readable-canvas');
  let model,active,mode;
  return function sync(p,force=false){
   const current=look.options?.value??0,quality=qualityControl?.value;
   let changed=model!==current||quality!==mode;
   for(let i=0;i<choices.length;i++){
    const value=look.values[choices[i].name];
    if(value!==previous[i]){previous[i]=value;changed=true;}
   }
   if(!changed&&!force)return;
   model=current;mode=quality;
   const id=prefix+current+'|'+previous.join(',');
   active=profiles.get(id)??{};
   profiles.delete(id);profiles.set(id,active);
   if(profiles.size>64)profiles.delete(profiles.keys().next().value);
   if(renderer)renderer.qualityProfile=active;
   rain=code.includes('// @optics shader-symbol-rain')&&quality==='auto';
   reset(p,initialPixels,active,bytes,kind,readable);
  };
 }
 function reset(p,initialPixels=Infinity,qualityProfile,bytes=0,kind=false,readable=false){
  notified=false;changedAt=undefined;restoreScale=restoreRain=0;
  a.internalResolutionCut=false;
  a.rainLimit=rain?120:undefined;
  rainStable=rainWait=0;
  bytesPerPixel=bytes;geometryKind=kind;compactBloom=false;
  a.renderBottleneck=undefined;
  const native=Math.max(1,window.devicePixelRatio||1);
  const area=Math.max(1,p.width*p.height);
  scaleLimit=Math.min(Math.max(2,native),Math.sqrt(3840*2160/area));
  if(bytesPerPixel)scaleLimit=Math.min(scaleLimit,Math.sqrt(budget/(bytesPerPixel*area)));
  scaleFloor=Math.min(readable?1:.25,scaleLimit);
  autoScale=Math.max(scaleFloor,Math.min(native,scaleLimit,Math.sqrt(initialPixels/area)));
  cadence=limitedMs=detailWait=0;retryCadence=6000;probingCadence=false;
  reason='initial';shortest=Infinity;longest=0;detailLimit=3;
  failedScale=Infinity;probeBase=retryMs=sampleMs=sampleFrames=0;
  fastFrameTime=0;shaderTier=qualityControl?.value==='auto'?scaleTier():shaderQualityLimit();qualityWarmup=650;recoveryWait=7500;lastUpgrade=0;
  // Remember only stable results for the same viewport, DPR and variant.
  // Never carry emergency frame caps or failed probes into a new scene.
  previousCompleted=undefined;delivered=0;temporal=false;
  profile=qualityControl?.value==='auto'?qualityProfile:null;
  if(profile?.scale&&profile.width===p.width&&profile.height===p.height&&
     profile.dpr===native&&performance.now()-profile.at<120000){
   // initialPixels protects a cold start. A proven setting may exceed it.
   autoScale=Math.max(scaleFloor,Math.min(scaleLimit,profile.scale));
   detailLimit=profile.detail;
   restoreScale=profile.restoreScale||0;
   detailWait=detailLimit<3?6000:0;
   shaderTier=Math.min(detailLimit,scaleTier());
   reason='remembered';
  }
 }
 function shaderQualityLimit(){return ({performance:0,balanced:2})[qualityControl?.value]??3;}
 function apply(p,{nativeShader,directWebGL,sharpCanvas,fullResolutionCanvas,adaptiveBloom=true}){
  const quality=qualityControl?.value||'auto';
  const screenDensity=Math.min(2,Math.max(1,window.devicePixelRatio||1));
  const area=Math.max(1,p.width*p.height);
  const sharpDensity=Math.max(1,Math.min(Math.max(1.5,screenDensity),Math.sqrt(3200000/area)));
  // Budget the WebGL surface itself. The 2D host only presents transitions
  // in direct mode, so it does not need a second full Retina backing store.
  const nativeDensity=Math.max(1,window.devicePixelRatio||1);
  const shaderPixels=quality==='performance'?1280*720:quality==='balanced'?1600*900:Infinity;
  const shaderDensity=quality==='auto'?autoScale:quality==='ultra'?Math.max(2,nativeDensity):Math.min(nativeDensity,Math.sqrt(shaderPixels/area));
  const density=nativeShader?(directWebGL?Math.min(1,shaderDensity):shaderDensity):quality==='auto'?autoScale:fullResolutionCanvas?nativeDensity:quality==='ultra'?2:quality==='detail'?screenDensity:
   sharpCanvas&&quality!=='performance'?sharpDensity:1;
  if(p.pixelDensity()!==density)p.pixelDensity(density);
  a.pixelDensity=density;
  a.renderScale=quality==='auto'?autoScale:
   ({performance:.55,balanced:.85,detail:screenDensity,ultra:2})[quality]||1;
  a.shaderScale=shaderDensity;
  a.shaderTier=shaderTier;
  // Try a cheaper bloom pyramid before sacrificing scene detail. The GPU
  // estimate is already smoothed. Leave headroom when returning to full rate.
  temporal=quality==='auto'&&nativeShader&&adaptiveBloom&&shaderTier===3&&!a.qualitySuspended&&
   Number.isFinite(a.gpuFrameMs)&&a.gpuFrameMs>(temporal?10:13.5);
  a.temporalBloom=temporal;
  compactBloom=quality==='auto'&&shaderTier===3&&nativeShader&&adaptiveBloom&&
   Number.isFinite(a.gpuFrameMs)&&a.gpuFrameMs>(compactBloom?12:15);
  a.compactBloom=compactBloom;
  a.renderBudgetBytes=quality==='auto'?budget:undefined;
  const internalDensity=nativeShader?shaderDensity:density;
  a.estimatedRenderBytes=Math.round(area*internalDensity*internalDensity*bytesPerPixel);
  a.qualityReason=quality==='auto'?reason:'manual';
  a.presentationLimit=quality==='auto'?cadence:0;
  a.drawFinishedShader=window.drawFinishedShader;
  a.renderTransitionCheap=nativeShader;
  const ctx=p.drawingContext;
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality=quality==='performance'||a.renderScale<.85?'low':'high';
 }
 function observe(p,nativeShader,adaptiveEffects=false,switchingModel=false,adaptiveGeometry=false,completed){
  const ms=p.deltaTime;
  // Main-thread RAF can stay at 60 Hz even if the worker is missing frames.
  const frames=completed==null||previousCompleted==null?1:Math.max(0,completed-previousCompleted);
  previousCompleted=completed;
  a.qualitySuspended=!!(document.hidden||libraryDialog?.open||window.visualTransition?.active||switchingModel||!(ms>0&&ms<1000));
  if(a.qualitySuspended){
   rainStable=delivered=sampleMs=sampleFrames=fastFrameTime=0;shortest=Infinity;longest=0;qualityWarmup=350;return;
  }
  const automatic=qualityControl?.value==='auto';
  if(!automatic&&!nativeShader)return;
  // Keep the encoder's GPU headroom instead of probing supersampling above
  // the display's native resolution. Resume normal probing after recording.
  const ceiling=automatic&&window.VisualRecorder?.active?
   Math.min(scaleLimit,Math.max(1,window.devicePixelRatio||1)):scaleLimit;
  if(automatic&&autoScale>ceiling){
   autoScale=ceiling;
   probeBase=fastFrameTime=0;
  }
  if(qualityWarmup>0){qualityWarmup-=ms;return;}
  // Average complete frames to tolerate isolated missed refreshes.
  delivered+=frames;sampleMs+=ms;sampleFrames++;shortest=Math.min(shortest,ms);longest=Math.max(longest,ms);
  if(sampleMs<550||sampleFrames<4)return;
  const fps=1000*Math.min(sampleFrames,delivered)/sampleMs;
  const host=a.renderFrameMs||0,worker=a.workerCpuMs||0,gpu=a.gpuFrameMs||0;
  const cpu=Math.max(host,worker);
  delivered=0;
  // A stable 50 Hz display has no missed refreshes. Distinguish it
  // from uneven 60 Hz delivery before cutting quality.
  const steady50=fps>=49&&fps<=51&&shortest>19&&longest-shortest<2;
  a.renderBottleneck=fps>=57||steady50?'none':gpu>=12&&gpu>=cpu?'gpu':cpu>=12?(worker>host?'worker':'main'):'unknown';
  shortest=Infinity;longest=0;
  const elapsed=sampleMs;
  fastFrameTime=fps>=57||steady50?fastFrameTime+elapsed:0;
  retryMs=Math.max(0,retryMs-sampleMs);
  sampleMs=sampleFrames=0;
  // The manual resolution stays fixed. Only shed effects after measuring
  // complete frames, with the same worker and refresh-rate checks as Auto.
  if(!automatic){
   if(!steady50&&fps<53&&shaderTier>0){
    if(lastUpgrade&&performance.now()-lastUpgrade<2500)recoveryWait=Math.min(60000,recoveryWait*2);
    shaderTier--;fastFrameTime=0;qualityWarmup=280;
   }else if(fastFrameTime>=recoveryWait&&shaderTier<shaderQualityLimit()){
    shaderTier++;lastUpgrade=performance.now();fastFrameTime=0;qualityWarmup=450;
   }
   return;
  }
  if(rain&&tuneRain(fps,steady50,elapsed))return;
  if(cadence){
   // At the pixel floor, give the main thread regular idle slots. Probe
   // uncapped periodically: a capped frame time cannot prove headroom.
   limitedMs+=elapsed;
   if(limitedMs<retryCadence&&fps<45)return;
   probingCadence=true;cadence=limitedMs=0;qualityWarmup=350;reason='cadence-probe';
   if(fps<45)return;
  }
  if(profile&&!probeBase&&!probingCadence&&fastFrameTime>=1100){
   Object.assign(profile,{width:p.width,height:p.height,dpr:Math.max(1,window.devicePixelRatio||1),
    at:performance.now(),scale:autoScale,detail:detailLimit,restoreScale});
  }
  if(fps<53&&!steady50){
   if(probingCadence)retryCadence=Math.min(60000,retryCadence*2);
   probingCadence=false;
   if(autoScale<=scaleFloor){
    if(fps<40){cadence=fps<26?24:30;reason='cadence';limitedMs=0;}
    return;
   }
   // Pixel cuts cannot remove the cost of projecting thousands of
   // vertices on the CPU. Reduce mesh density before shrinking the canvas.
   if(adaptiveGeometry&&shaderTier>0&&!probeBase&&cpu>12&&cpu>gpu){
    detailLimit=shaderTier=shaderTier>=2?1:0;
    detailWait=Math.min(30000,Math.max(4000,detailWait*2));
    qualityWarmup=600;reason='geometry';return;
   }
   // At minimum mesh density a CPU-bound renderer gets a longer deadline.
   // Keep a previously useful resolution instead of chasing subpixel gains.
   if(geometryKind&&shaderTier===0&&cpu>20&&cpu>gpu*1.5&&fps<40&&!probeBase){
    cadence=fps<26?24:30;limitedMs=0;reason='cpu-cadence';return;
   }
   // On effect-heavy scenes try shedding the most expensive pass first.
   if(adaptiveEffects&&shaderTier===3&&!probeBase&&fps>=40){
    detailLimit=shaderTier=2;detailWait=Math.min(60000,Math.max(6000,detailWait*2));qualityWarmup=350;reason='effects';return;
   }
   reason=probeBase?'rollback':'scale-down';
   // A failed upward probe is evidence for a ceiling. A forced cut
   // under severe load is not, so allow a faster recovery after it ends.
   failedScale=autoScale;retryMs=probeBase?20000:4000;
   // Undo an unsuccessful upgrade before cutting a previously stable resolution.
   if(!probeBase)restoreScale=Math.max(restoreScale,Math.min(autoScale,Math.max(1,window.devicePixelRatio||1)));
   autoScale=probeBase||Math.max(scaleFloor,autoScale*(fps<40 ? .5 : .9));
   probeBase=0;
  }else if(detailLimit<3&&fastFrameTime>=detailWait&&scaleTier()>detailLimit){
   detailLimit=shaderTier=adaptiveGeometry&&detailLimit===0?1:3;
   shaderTier=Math.min(detailLimit,scaleTier());
   qualityWarmup=350;fastFrameTime=0;probeBase=0;
   reason=adaptiveGeometry?'geometry-probe':'effects-probe';return;
  }else if(detailLimit<3&&autoScale>=1){
   // Restore native detail before spending any surplus on supersampling.
   probeBase=0;return;
  }else if(fastFrameTime>=1800&&autoScale<ceiling){
   // Approach the last slow scale from below, then wait before retesting it.
   if(!retryMs)failedScale=Infinity;
   const next=Math.min(ceiling,autoScale*1.2,(autoScale+failedScale)/2);
   if(next<autoScale*1.04&&next!==ceiling)return;
   probeBase=autoScale;autoScale=next;reason='scale-up';
  }else{probeBase=0;return;}
  shaderTier=Math.min(detailLimit,scaleTier());
  probingCadence=false;
  fastFrameTime=0;qualityWarmup=350;
  return;
 }

 return {scene,reset,apply,observe,notice,get reduction(){return reduction();},get cadence(){return cadence;},resetSlowFrames(){sampleMs=sampleFrames=delivered=0;shortest=Infinity;longest=0;},warmUp(){qualityWarmup=650;}};
}
