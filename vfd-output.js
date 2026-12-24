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
 const nextId=c=>V.models[(V.models.indexOf(c.origin)+13*(c.shot+1))%V.models.length];
 // Rank only unvisited views using the recent, smoothed energy in their bands.
 // A full view separates cycles. The choice is locked before warming the next mask.
 function strength(f,k){
  if(k===undefined)return f.energy;
  if(k<32)return Math.max(f.bands[k],.85*f.bands[Math.max(0,k-1)],.85*f.bands[Math.min(31,k+1)]);
  if(k<34)return f.bands[k];
  if(k<36)return f.peak[k-2];
  if(k<38)return f.bar[k-36];
  if(k<40)return f.barPeak[k-38];
  return f.vu[k-40];
 }
 function plan(s){
  const c=s.camera,shot=c.shot+1,id=c.single?c.origin:nextId(c);
  const targets=V.inscriptions[id];
  if(targets && shot%6===2)return {id,point:targets[Math.floor(shot/6)%targets.length]};
  const points=V.cameraMap[id];
  if(shot%3===0)return {id,point:null};
  const used=c.visits[id]||[];
  const viable=points.filter(p=>p.band===undefined||p.band>=40||c.energy[p.band]>.018);
  const fresh=viable.filter(p=>!used.includes(p));
  const pool=fresh.length?fresh:viable;
  if(!pool.length)return {id,point:null};
  let best=-Infinity,point;
  points.forEach((candidate,i)=>{
   if(!pool.includes(candidate)||candidate===c.point&&pool.length>1)return;
   const k=candidate.band;
   const drive=k===undefined?s.signals.energy:c.energy[k];
   const distance=c.point?Math.hypot(candidate.x-c.point.x,candidate.y-c.point.y):0;
   const scale=c.point?Math.abs(Math.log(candidate.span/c.point.span)):0;
   const turn=c.point?1-Math.cos((c.point.bearing-candidate.bearing)*Math.PI/180):0;
   const score=drive+.28*Math.min(1,distance/260)+.26*scale+.13*turn+.12*Math.cos(shot*2.4+i*3.8);
   if(score>best){best=score;point=candidate}
  });
  return {id,point};
 }
 function queueNext(s,o){
  const c=s.camera;
  if(!c||c.calm||c.age<Math.min(2,c.duration*.35)||c.pass||s.pending||s.next||!window.requestIdleCallback)return;
  const {id,point}=plan(s),seed=s.seed,shot=c.shot+1;
  s.pending=requestIdleCallback(()=>{
   s.pending=null;
   if(c!==s.camera||c.shot+1!==shot||s.seed!==seed||s.renderer.gl.isContextLost())return;
   const g=c.single?{cells:s.cells}:V.makePlate(id,seed);
   s.renderer.warm(g.cells,point,V.faces[id],o);
   s.next={id,point,seed,g,hw:c.single?s.hardware:V.hardware(g.cells,seed)};
  },{timeout:1300});
 }
 function mount(s,id,seed){
  const fresh=!s.renderer||s.renderer.gl.isContextLost();
  if(!fresh&&s.seed===seed&&s.id===id)return;
  const ready=s.next?.id===id&&s.next.seed===seed?s.next:null;
  const g=ready?.g??V.makePlate(id,seed);
  const hw=ready?.hw??V.hardware(g.cells,seed);
  s.next=null;
  if(fresh){
   s.dispose?.();
   s.renderer=V.renderer(g.cells,hw);
   s.dispose=()=>{
    if(s.pending)cancelIdleCallback(s.pending);
    s.pending=s.next=null;
    s.renderer.dispose();
   };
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
 // Keep navigation separate from the selected plate and the signal history.
 // Step by a coprime stride so every instrument appears once before repeating.
 // Keep the three legacy option indices stable in saved looks.
 const zoomFactors=[1,.5,.25,1.5,2,3];
 function camera(s,a,id,v,dt,calm){
  const mode=v.tubeCamera||0;
  if(!mode){s.camera=null;return id}
  const single=!!v.tubeRoute;
  let c=s.camera;
  if(!c||c.origin!==id||c.single!==single||c.calm!==calm){
   c=s.camera={origin:id,id,single,calm,age:0,clock:0,shot:0,pass:0,point:null,visits:{},energy:new Float32Array(42),progress:0};
  }
  const f=s.signals,r=a.rhythm||{};
  const playing=!calm&&(f?.activity>.08||a.level>.002);
  if(playing){
   c.clock+=dt;
   if(!c.pass)c.age+=dt;
   if(f){
    const ease=1-Math.exp(-dt/.68);
    for(let k=0;k<c.energy.length;k++)c.energy[k]+=ease*(strength(f,k)-c.energy[k]);
   }
  }
  if(!calm){
   const period=r.confidence>.4&&r.bpm>0?240/r.bpm:0;
   const seconds=(v.tubeShot??8)*(1.25-.55*Math.min(1,(f?.energy||0)*1.8));
   const hold=Math.max(4,period?Math.round(seconds/period)*period:seconds);
   if(!c.duration||c.age<.45)c.duration=hold;
   if(playing&&!c.pass)c.progress=Math.min(1,c.progress+dt/c.duration);
   const lead=r.nextBeatIn,locked=lead!=null&&lead>.045&&lead<=.145;
   if(playing&&!c.pass&&c.age>=4&&(c.age>hold+.65||c.age>hold-.15&&locked||
     c.age>hold*.76&&(f?.pulse>.28||Math.abs(r.energyTrend||0)>.24))){
    c.pass=1;c.span=locked?lead:.125;c.elapsed=0;
   }
   if(c.pass){
    c.elapsed+=dt;
    if(c.elapsed>=c.span){
     if(c.pass===1){
      const next=s.next||plan(s);
      c.id=next.id;c.point=next.point;
      if(single)s.next=null;
      if(c.point){
       const used=c.visits[c.id]??=[];
       if(used.includes(c.point))used.length=0;
       used.push(c.point);
      }
      c.shot++;c.age=0;c.progress=0;c.pass=2;c.elapsed=0;c.span=.145;
      c.tracking=undefined;
     }else c.pass=0;
    }
   }
  }
  return c.id;
 }
 // Follow the moving subject on its own axis, never individual beat jitter.
 function followSubject(s,dt){
  const c=s.camera,p=c?.point;
  if(!p||p.band===undefined)return;
  const f=s.signals;
  let target=p.band>=40?s.hardware.needles[p.band-40]:strength(f,p.band);
  if(c.id==='mirror')target=V.mirrorLevel(f,p.band);
  if(c.id==='pixel-matrix'&&f.useMatrix){
   const k=Math.round((p.x-75)*78/1050);
   target=Math.max(f.matrix[k-1],f.matrix[k],f.matrix[k+1]);
  }
  // Mirrored bars grow from the middle. Track their leading edge instead of the base.
  const mirrored=f.bars===2&&(c.id==='pixel-matrix'||c.id==='observatory');
  if(mirrored)target=.5+.5*target;
  if(c.tracking===undefined)c.tracking=mirrored?.5+.5*c.energy[p.band]:c.energy[p.band];
  if(c.pass||s.signals.activity<.08)return;
  const length=p.r?p.r*Math.abs(p.sweep):Math.hypot(p.dx,p.dy);
  const limit=dt*p.span*.38/Math.max(1,length);
  const delta=(target-c.tracking)*(1-Math.exp(-dt/.82));
  c.tracking+=Math.max(-limit,Math.min(limit,delta));
 }
 V.draw=(p,a,s,id,scale)=>{
  const v=a.presetParams||{},dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
  const [wear,fault,power,coupling,fx]=V.profiles[v.tubeProfile??1];
  const calm=!!(s.motion?.matches??matchMedia('(prefers-reduced-motion: reduce)').matches)||a.reducedMotion||!!v.tubeCalm;
  const previous=s.camera;
  id=camera(s,a,id,v,dt,calm);
  if(previous!==s.camera)s.next=null;
  mount(s,id,a.seed??1337);
  const casing=v.tubeFace===6?0:(v.tubeRim??.55)*((id==='observatory'||id==='pixel-matrix')?.65:1);
  const o={scale,id,camera:s.camera,magnify:v.tubeMagnify??1,zoom:zoomFactors[v.tubeZoom]??1,calm,casing,backlight:v.tubeBacklight??0,face:V.faces[id],material:v.tubeFace,
   controls:v.tubeControls??1,focus:v.tubeFocus??0,mesh:v.tubeMesh||1+V.models.indexOf(id)%3,
   age:(v.tubeWorn?1.15:wear)*(v.tubeAge??1),
   loose:!!v.tubeLoose,instability:(v.tubeLoose?1.2:fault)*(v.tubeFault??1),
   vibration:coupling*(v.tubeVibration??1),persistence:v.tubePersistence??1,
   scope:id==='scope',lcd:id==='amber',
   palette:V.palettes[v.tubeColor],instrument:id==='studio'?1:id==='nocturne'?2:0,
   power:power*(v.tubePower??2.5),real:v.tubeDetail??1,bloom:v.tubeBloom??1,
   reflections:v.tubeGlass??1,tint:v.tubeTint??.85,exposure:v.tubeExposure??1,
   astigmatism:v.tubeAstigmatism??0,glassBlur:v.tubeGlassBlur??0,
   headroom:v.tubeHDR??6,boost:v.tubeBoost??1,sdr:v.tubeSDR,burst:calm?0:(v.tubeFX??1)*((v.tubeBurst??0)+fx),
   wave:calm?0:(v.tubeFX??1)*((v.tubeWave??0)+fx)};
  let input=a;
  if(id==='mirror'&&a.mouse?.inside&&a.mouse.clicked&&!s.camera?.pass){
   const point=s.renderer.pick(a.mouse.nx,a.mouse.ny);
   if(point&&V.mirrorSelect(s.signals,...point))input={...a,mouse:null};
  }
  s.signals.update(input,dt,v.tubeGain??1,calm);
  s.hardware.update(s.signals,s.newPlate?Math.max(dt,.048):dt,o);
  followSubject(s,dt);
  s.newPlate=false;
  const extended=s.renderer.render(p,a,s.signals,o,dt);
  queueNext(s,o);
  if(!s.preparing&&a.presetParams?.tubeSDR!==undefined){
   if(!s.indicator?.isConnected)s.indicator=document.getElementById('vfd-output-status');
   const status=extended?'HDR':o.sdr?'SDR':s.renderer.hdr.status==='pending'?'…':'HDR → SDR';
   if(s.indicator&&s.indicator.textContent!==status)s.indicator.textContent=status;
  }
 };
})();
