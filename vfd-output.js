(()=>{
 const V=window.PutsVFD;
 // Extended presentation is separate from the floating-point scene buffers.
 V.presenter=source=>{
  const canvas=document.createElement('canvas'),screen=matchMedia('(dynamic-range: high)');
  let device,ctx,pipe,input,group,pending,disposed=false,status='SDR';
  function fail(error){
   if(disposed)return;
   console.warn('VFD HDR unavailable',error);
   status='failed';canvas.remove();device?.destroy();device=null;
  }
  async function prepare(){
   status='pending';
   const adapter=await navigator.gpu.requestAdapter();
   if(!adapter||disposed)throw Error('No GPU adapter');
   device=await adapter.requestDevice();
   if(disposed){device.destroy();return;}
   device.lost.then(info=>{if(device)fail(info.message);});
   device.onuncapturederror=e=>fail(e.error);
   ctx=canvas.getContext('webgpu');
   ctx.configure({device,colorSpace:'srgb',format:'rgba16float',toneMapping:{mode:'extended'},alphaMode:'opaque'});
   if(ctx.getConfiguration?.()?.toneMapping?.mode!=='extended')throw Error('Extended canvas unavailable');
   const module=device.createShaderModule({code:`
    @group(0) @binding(0) var scene:texture_2d<f32>;
    @vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f {
     return vec4f(f32((i<<1u)&2u)*2.-1.,f32(i&2u)*2.-1.,0.,1.);
    }
    @fragment fn fs(@builtin(position) p:vec4f)->@location(0) vec4f {
     let c=textureLoad(scene,vec2i(p.xy),0).rgb;
     // Extended sRGB retains its transfer curve, even on a float canvas.
     let linear=8.*c*c;
     let encoded=select(12.92*linear,1.055*pow(linear,vec3f(1./2.4))-.055,linear>vec3f(.0031308));
     return vec4f(encoded,1.);
    }`});
   pipe=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs'},
    fragment:{module,entryPoint:'fs',targets:[{format:'rgba16float'}]}});
   if(device)status='extended';
  }
  return {canvas,get pending(){return pending;},submitted:()=>device?.queue.onSubmittedWorkDone().catch(fail),get status(){return status;},ready(enabled){
   if(!enabled||!screen.matches||!navigator.gpu)return false;
   if(status==='SDR')pending=prepare().catch(fail);
   return status==='extended';
  },show(){
   try{
    const {width,height}=source;
    if(!input||canvas.width!==width||canvas.height!==height){
     canvas.width=width;canvas.height=height;input?.destroy();
     input=device.createTexture({size:[width,height],format:'rgba8unorm',
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});
     group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:input.createView()}]});
    }
    device.queue.copyExternalImageToTexture({source},{texture:input},[width,height]);
    const encoder=device.createCommandEncoder();
    const pass=encoder.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),
     loadOp:'clear',storeOp:'store'}]});
    pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.draw(3);pass.end();
    device.queue.submit([encoder.finish()]);
   }catch(e){fail(e);return source;}
   return canvas;
  },dispose(){disposed=true;canvas.remove();input?.destroy();ctx?.unconfigure();device?.destroy();}};
 };
 function mount(s,id,seed){
  const fresh=!s.renderer||s.renderer.gl.isContextLost();
  if(!fresh&&s.seed===seed&&s.id===id)return;
  const g=V.makePlate(id,seed);
  const hw=V.hardware(g.cells,seed);
  if(fresh){
   s.dispose?.();
   s.renderer=V.renderer(g.cells,hw);
   s.dispose=()=>s.renderer.dispose();
   s.motion=matchMedia('(prefers-reduced-motion: reduce)');
  }else s.renderer.replace(g.cells,hw);
  s.seed=seed;s.id=id;s.cells=g.cells;s.hardware=hw;
  s.signals??=V.signals();
  s.signals.useMatrix=id==='pixel-matrix';
  s.newPlate=true;
 }
 V.prepare=async(p,a,s,id)=>{
  mount(s,id,a.seed??1337);
  const {gl,hdr,floating}=s.renderer;
  // No visible SDR canvas while negotiating the extended presentation path.
  hdr.ready(floating&&!a.presetParams.tubeSDR);
  await hdr.pending;
  V.draw(p,{...a,directWebGL:true,presentWebGL(){},mouse:null},s,id,a.shaderScale??1);
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  gl.flush();
  if(fence){
   while(!gl.isContextLost()&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)
    await new Promise(requestAnimationFrame);
   gl.deleteSync(fence);
  }
  await hdr.submitted();
 };
 V.draw=(p,a,s,id,scale)=>{
  mount(s,id,a.seed??1337);
  const v=a.presetParams||{},dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
  const [wear,fault,power,coupling,fx]=V.profiles[v.tubeProfile??1];
  const calm=s.motion.matches||a.reducedMotion||!!v.tubeCalm;
  const casing=v.tubeFace===6?0:(v.tubeRim??.55)*((id==='observatory'||id==='pixel-matrix')?.65:1);
  const o={scale,zoom:2**-(v.tubeZoom??0),calm,casing,backlight:v.tubeBacklight??0,face:V.faces[id],material:v.tubeFace,
   age:(v.tubeWorn?1.15:wear)*(v.tubeAge??1),
   loose:!!v.tubeLoose,instability:(v.tubeLoose?1.2:fault)*(v.tubeFault??1),
   vibration:coupling*(v.tubeVibration??1),persistence:v.tubePersistence??1,
   override:V.colors[['','mint','ice','gold','coral'][v.tubeColor]],
   power:power*(v.tubePower??2.5),real:v.tubeDetail??1,bloom:v.tubeBloom??1,
   reflections:v.tubeGlass??1,tint:v.tubeTint??.85,exposure:v.tubeExposure??1,
   astigmatism:v.tubeAstigmatism??0,glassBlur:v.tubeGlassBlur??0,
   headroom:v.tubeHDR??6,boost:v.tubeBoost??1,sdr:v.tubeSDR,burst:calm?0:(v.tubeFX??1)*((v.tubeBurst??0)+fx),
   wave:calm?0:(v.tubeFX??1)*((v.tubeWave??0)+fx)};
  s.signals.update(a,dt,v.tubeGain??1,calm);
  s.hardware.update(s.signals,s.newPlate?Math.max(dt,.048):dt,o);
  s.newPlate=false;
  const extended=s.renderer.render(p,a,s.signals,o,dt);
  if(!s.preparing&&a.presetParams?.tubeSDR!==undefined){
   if(!s.indicator?.isConnected)s.indicator=document.getElementById('vfd-output-status');
   const status=extended?'HDR':o.sdr?'SDR':s.renderer.hdr.status==='pending'?'…':'HDR → SDR';
   if(s.indicator&&s.indicator.textContent!==status)s.indicator.textContent=status;
  }
 };
})();
