// Resolution and shader detail adapt to the measured render cadence.
function createRenderQuality(qualityControl,libraryDialog,a){
 let probeBase=0,scaleLimit=2,scaleFloor=.25,failedScale=Infinity,retryMs=0,sampleMs=0,sampleFrames=0;
 let autoScale=1,slowFrameTime=0,shaderTier=3,fastFrameTime=0,qualityWarmup=650,recoveryWait=7500,lastUpgrade=0,shaderFrameMs=1000/60;
 function reset(p,initialPixels=Infinity){
  const native=Math.max(1,window.devicePixelRatio||1);
  const area=Math.max(1,p.width*p.height);
  scaleLimit=Math.min(Math.max(2,native),Math.sqrt(3840*2160/area));
  scaleFloor=Math.min(.25,scaleLimit);
  autoScale=Math.min(native,scaleLimit,Math.sqrt(initialPixels/area));
  failedScale=Infinity;probeBase=retryMs=sampleMs=sampleFrames=0;
  slowFrameTime=fastFrameTime=0;shaderTier=shaderQualityLimit();qualityWarmup=650;recoveryWait=7500;lastUpgrade=0;shaderFrameMs=1000/60;
 }
 function shaderQualityLimit(){return ({performance:0,balanced:2})[qualityControl?.value]??3;}
 function apply(p,{nativeShader,directWebGL,sharpCanvas,fullResolutionCanvas}){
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
  a.drawFinishedShader=window.drawFinishedShader;
  a.renderTransitionCheap=nativeShader;
  const ctx=p.drawingContext;
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality=quality==='performance'||a.renderScale<.85?'low':'high';
 }
 function observe(p,nativeShader){
  const ms=p.deltaTime;
  if(document.hidden||libraryDialog?.open||window.visualTransition?.active||!(ms>0&&ms<1000)){
   sampleMs=sampleFrames=fastFrameTime=slowFrameTime=0;qualityWarmup=350;return;
  }
  if(qualityControl?.value==='auto'){
   if(qualityWarmup>0){qualityWarmup-=ms;return;}
   // Average complete frames to tolerate isolated missed refreshes.
   sampleMs+=ms;sampleFrames++;
   if(sampleMs<550||sampleFrames<4)return;
   const fps=1000*sampleFrames/sampleMs;
   fastFrameTime=fps>=57?fastFrameTime+sampleMs:0;
   retryMs=Math.max(0,retryMs-sampleMs);
   sampleMs=sampleFrames=0;
   if(fps<53&&autoScale>scaleFloor){
    failedScale=autoScale;retryMs=20000;
    // Undo an unsuccessful upgrade before cutting a previously stable resolution.
    autoScale=probeBase||Math.max(scaleFloor,autoScale*(fps<40 ? .5 : .9));
    probeBase=0;
   }else if(fastFrameTime>=1800&&autoScale<scaleLimit){
    // Approach the last slow scale from below, then wait before retesting it.
    if(!retryMs)failedScale=Infinity;
    const next=Math.min(scaleLimit,autoScale*1.2,(autoScale+failedScale)/2);
    if(next<autoScale*1.04&&next!==scaleLimit)return;
    probeBase=autoScale;autoScale=next;
   }else{probeBase=0;return;}
   shaderTier=autoScale<=.35?0:autoScale<=.6?1:autoScale<.9?2:3;
   fastFrameTime=0;qualityWarmup=350;
   return;
  }
  if(nativeShader){
   const ms=Math.min(p.deltaTime,100);
   if(qualityWarmup>0){qualityWarmup-=ms;return;}
   shaderFrameMs+=(ms-shaderFrameMs)*(1-Math.exp(-ms/240));
   slowFrameTime=shaderFrameMs>18.5?slowFrameTime+ms:0;
   fastFrameTime=shaderFrameMs<17.5?fastFrameTime+ms:0;
   if(slowFrameTime>=340&&shaderTier>0){
    if(lastUpgrade&&performance.now()-lastUpgrade<2500)recoveryWait=Math.min(60000,recoveryWait*2);
    shaderTier--;slowFrameTime=fastFrameTime=0;qualityWarmup=280;
   }else if(fastFrameTime>=recoveryWait&&shaderTier<shaderQualityLimit()){
    shaderTier++;lastUpgrade=performance.now();slowFrameTime=fastFrameTime=0;qualityWarmup=450;
   }
   return;
  }
 }

 return {reset,apply,observe,resetSlowFrames(){slowFrameTime=0;},warmUp(){qualityWarmup=650;}};
}
