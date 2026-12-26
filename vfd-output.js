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
 // Keep the authored cuts in their original order, skipping retired slots.
 const tour=V.modelSlots.map((_,i,slots)=>slots[i*13%slots.length]).filter(id=>V.models.includes(id));
 const nextId=c=>tour[(tour.indexOf(c.origin)+c.shot+1)%tour.length];
 function strength(f,k){
  if(k===undefined)return f.energy;
  if(k<32)return Math.max(f.bands[k],.85*f.bands[Math.max(0,k-1)],.85*f.bands[Math.min(31,k+1)]);
  if(k<34)return f.bands[k];
  if(k<36)return f.peak[k-2];
  if(k<38)return f.bar[k-36];
  if(k<40)return f.barPeak[k-38];
  return f.vu[k-40];
 }
 // Rank fresh views by recent energy and lock the choice before warming the mask.
 function plan(s){
  const c=s.camera,shot=c.shot+1,id=c.single?c.origin:nextId(c);
  const points=V.cameraMap[id];
  if(shot%6===0)return {id,point:null};
  const used=c.visits[id]||[];
  // A quiet passage can put every active band below the usual threshold.
  const floor=Math.min(.018,s.signals.energy*.5);
  const viable=points.filter(p=>!(p.panel&&!c.physical)&&
   (c.idle||p.band===undefined||p.band>=40||c.energy[p.band]>floor));
  const fresh=viable.filter(p=>!used.includes(p));
  const pool=fresh.length?fresh:viable;
  if(!pool.length)return {id,point:null};
  const opening=c.origin==='trilogy'&&!c.single&&shot<6?V.firstSequence[id]:undefined;
  if(opening!==undefined&&pool.includes(points[opening])&&(!points[opening].foreground||c.physical)){
   return {id,point:points[opening]};
  }
  if(c.single&&id==='trilogy'&&shot<6&&pool.includes(points[shot-1]))return {id,point:points[shot-1]};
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
  if(!c||c.fixed||c.age<Math.min(2,c.duration*.35)||c.pass||s.pending||s.next||!window.requestIdleCallback)return;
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
   s.renderer=V.renderer(g.cells,hw,!!s.waitForPrograms);
   s.dispose=()=>{
    if(s.pending)cancelIdleCallback(s.pending);
    s.pending=s.next=null;
    s.renderer.dispose();
   };
   s.motion=matchMedia('(prefers-reduced-motion: reduce)');
  }else s.renderer.replace(g.cells,hw);
  s.seed=seed;s.id=id;s.cells=g.cells;s.hardware=hw;
  s.signals??=V.signals();
  s.signals.setModel(id);
  s.signals.useMatrix=id==='pixel-matrix';
  s.newPlate=true;
 }
 V.prepare=async(p,a,s,id)=>{
  mount(s,id,a.seed??1337);
  const {gl,hdr,floating}=s.renderer;
  // No visible SDR canvas while negotiating the extended presentation path.
  hdr.ready(floating&&!a.presetParams.tubeSDR);
  if(!await s.renderer.prepare(s.waitForPrograms))return;
  await hdr.pending;
  if(s.isCurrent&&!s.isCurrent())return;
  V.draw(p,{...a,directWebGL:true,presentWebGL(){},mouse:null},s,id,a.shaderScale??1);
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  gl.flush();
  if(fence){
   while((!s.isCurrent||s.isCurrent())&&!gl.isContextLost()&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)
    await new Promise(requestAnimationFrame);
   gl.deleteSync(fence);
  }
  await hdr.submitted();
 };
 // Keep the three legacy option indices stable in saved looks.
 // Tight arrays use a rectangular grid. Character and graphic tubes with
 // larger apertures use etched honeycomb or a diagonal mesh.
 const rectangular=new Set(['pixel-matrix','fine','terrain','prototype','bank','tower','azure','five','prism','wide','iso']);
 const diamond=new Set(['orbital','magnetic','tunnel','reactor','horizon','fan','silver','duplex','scope']);
 const stockMesh=id=>rectangular.has(id)?2:diamond.has(id)?1:3;
 const zoomFactors=[1,.5,.25,1.5,2,3,.65,.75,.85];
 // Gallery renders have no studio fields. Match the stage's glass-only
 // setting while still allowing the standalone hardware bench to opt in.
 const housing=v=>v.tubeFace!==6&&(v.tubeFace!=null||window.PresetDetails?.vfdHousing!==false);
 function camera(s,a,id,v,dt,travel){
  const mode=v.tubeCamera||0;
  if(!mode){s.camera=null;return id}
  const single=!!v.tubeRoute,fixed=!!v.tubeCalm;
  let c=s.camera;
  if(!c||c.origin!==id||c.single!==single||c.fixed!==fixed){
   c=s.camera={origin:id,id,single,fixed,age:0,clock:0,shot:0,pass:0,point:null,visits:{},energy:new Float32Array(42),progress:0};
  }
  const physical=housing(v)&&(v.tubeRim??.55)>0&&!!(v.tubeControls??1);
  // A queued close-up is only valid for the hardware that was visible
  // when the atlas was prepared. Keep the current take and its audio age.
  if(c.physical!==physical){
   c.physical=physical;s.next=null;
   if(s.pending){window.cancelIdleCallback(s.pending);s.pending=null;}
   if(!physical&&c.point?.panel)c.point=V.cameraMap[c.id][0];
  }
  const f=s.signals,r=a.rhythm||{};
  // Start travelling while the input warms up. Once audio has arrived,
  // a pause in a connected source still holds the shot.
  const active=f?.activity>.08||a.level>.002;
  if(active)c.heardAudio=true;
  c.idle=a.audioMode==='silence'||!c.heardAudio;
  const playing=!fixed&&(c.idle||active);
  // Cut on the audio clock even in slow motion. Only the movement within
  // each shot follows visual speed, including the stage motion reduction.
  if(playing){
   c.clock+=travel;
   // The incoming shutter tail already belongs to the new shot. Omitting
   // it here pushes every subsequent cut one beat past its intended bar.
   if(c.pass!==1)c.age+=dt;
   if(f){
    const ease=1-Math.exp(-dt/.68);
    for(let k=0;k<c.energy.length;k++)c.energy[k]+=ease*(strength(f,k)-c.energy[k]);
   }
  }
  if(!fixed){
   const period=r.confidence>.4&&r.bpm>0?240/r.bpm:0;
   const shotSeconds=v.tubeShot??8;
   const seconds=shotSeconds*(1.25-.55*Math.min(1,(f?.energy||0)*1.8));
   const hold=Math.max(4,period?Math.round(seconds/period)*period:seconds);
   if(c.shotSeconds!==shotSeconds||c.age<.45){
    c.duration=hold;c.shotSeconds=shotSeconds;
   }
   // The outgoing lens keeps moving through the shutter lead.
   if(playing)c.progress+=travel/c.duration;
   const lead=r.nextBeatIn,locked=period>0&&lead!=null&&lead>.045&&lead<=.145;
   // Once established, a shot's duration cannot be shortened by a spike.
   if(playing&&!c.pass&&(locked&&c.age+lead>=c.duration-.015||
     c.age>=c.duration+(period?.35:-.125))){
    c.pass=1;c.span=locked?lead:.125;c.elapsed=-dt;
   }
   if(c.pass&&playing){
    c.elapsed+=dt;
    if(c.elapsed+1e-7>=c.span){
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
      c.tracking=undefined;c.follow=null;
     }else c.pass=0;
    }
   }
  }
  return c.id;
 }
 // Follow the moving subject on its own axis, never individual beat jitter.
 function subject(s,c){
  const p=c.point;
  const f=s.signals;
  let target=p.band>=40?s.hardware.needles[p.band-40]:strength(f,p.band);
  if(p.panelBand!==undefined)target=f.panel[c.id].bands[p.panelBand];
  if(c.id==='prism')target=V.prismLevel(f,p.panelBand);
  if(c.id==='pixel-matrix'&&f.useMatrix){
   const k=Math.round((p.x-75)*78/1050);
   target=Math.max(f.matrix[k-1]||0,f.matrix[k]||0,f.matrix[k+1]||0);
  }
  // Mirrored bars grow from the middle. Track their leading edge instead of the base.
  const mirrored=f.bars===2&&(c.id==='pixel-matrix'||c.id==='observatory');
  return mirrored?.5+.5*target:target;
 }
 // Use the same field in the projection and the follower. A high zoom or
 // narrow portrait frame must not make a small signal change into a whip pan.
 V.shotSpan=(point,aspect)=>point.span*Math.max(.68,Math.min(1.32,1.78/aspect));
 V.followMeter=(c,target,dt,field)=>{
  const p=c.point,length=p.r?p.r*Math.abs(p.sweep):Math.hypot(p.dx,p.dy);
  const unit=field/Math.max(1,length);
  if(!c.follow){
   c.tracking=target;
   c.follow={high:target,low:target,mean:target,time:0,goal:target,speed:0,rest:0,open:0};
  }
  if(dt<=0||c.pass)return;
  const m=c.follow;
  // Collect a short interval rather than reacting to each attack. Repeated
  // peaks park the lens just below their crest, even when a trough escapes.
  m.high=Math.max(m.high,target);m.low=Math.min(m.low,target);
  m.mean+=(target-m.mean)*-Math.expm1(-dt/.36);
  m.time+=dt;
  if(m.time>=.5-1e-7){
   const swing=(m.high-m.low)/unit;
   if(swing>.42)m.rest=1;
   else if(swing<.24)m.rest=Math.max(0,m.rest-.5);
   const next=m.rest?Math.max(m.mean,m.high-.14*unit):m.mean;
   if(Math.abs(next-m.goal)>unit*(m.rest?.16:.095))m.goal=next;
   m.time=Math.max(0,m.time-.5);
   m.high=m.low=target;
  }
  // One gentle pullback at most per shot. Never breathe back in on a dip.
  if(m.rest)m.open+=(1-m.open)*-Math.expm1(-dt/.95);
  const cap=unit*(m.rest?.125:.18);
  const desired=Math.max(-cap,Math.min(cap,(m.goal-c.tracking)*1.5));
  m.speed+=(desired-m.speed)*-Math.expm1(-dt/.21);
  c.tracking=V.clamp(c.tracking+m.speed*dt);
 };
 function followSubject(s,dt,p,o){
  const c=s.camera,point=c?.point;
  if(!point||point.band===undefined||c.idle)return;
  const aspect=p.width&&p.height?p.width/p.height:16/9;
  const field=V.shotSpan(point,aspect)*Math.min(1,aspect)/(o.magnify*o.zoom);
  V.followMeter(c,subject(s,c),s.signals.activity<.08?0:dt,field);
 }
 V.draw=(p,a,s,id,scale)=>{
  const v=a.presetParams||{},dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
  const [wear,fault,power,coupling,fx]=V.profiles[v.tubeProfile??1];
  const calm=!!v.tubeCalm||(a.reducedMotion??s.motion?.matches??matchMedia('(prefers-reduced-motion: reduce)').matches);
  const previous=s.camera;
  // The stage softens motion and suppresses flashes. OS reduced motion
  // uses discrete shots like Analog Rhythm. Only the local VFD switch
  // holds the selected instrument in a fixed view.
  const travel=calm&&s.motion?.matches?0:Math.max(0,a.dt??dt);
  id=camera(s,a,id,v,dt,travel);
  if(previous!==s.camera)s.next=null;
  mount(s,id,a.seed??1337);
  const casing=!housing(v)?0:Math.max(0,v.tubeRim??.55)*((id==='observatory'||id==='pixel-matrix')?.65:1);
  // Inspection locks the shot, not the meters or the aperture.
  const spot=(!s.camera||s.camera.fixed)&&V.cameraMap[id][v.tubeInspect-1];
  if(!spot)s.inspection=null;
  else if(s.inspection?.point!==spot)s.inspection={id,point:spot,inspection:true,shot:v.tubeInspect,progress:.5,pass:0};
  const shot=s.inspection||s.camera;
  const o={scale,id,camera:shot,magnify:v.tubeMagnify??1,zoom:zoomFactors[v.tubeZoom]??.85,calm,casing,backlight:v.tubeBacklight??0,face:V.faces[id],material:v.tubeFace,
   controls:casing>0&&!!(v.tubeControls??1),focus:v.tubeFocus??0,mesh:v.tubeMesh||stockMesh(id),
   focusDistance:v.tubeFocusDistance??1,aperture:v.tubeAperture??1,inkSpread:v.tubeInkSpread??1,
   age:(v.tubeWorn?1.15:wear)*(v.tubeAge??1),
   loose:!!v.tubeLoose,instability:(v.tubeLoose?1.2:fault)*(v.tubeFault??1),
   vibration:coupling*(v.tubeVibration??1),persistence:v.tubePersistence??1,
   scope:id==='scope',lcd:id==='amber',
   vuMask:v.vuMask,palette:V.palettes[v.tubeColor],instrument:id==='studio'?1:id==='nocturne'?2:0,
   power:power*(v.tubePower??2.5),real:v.tubeDetail??1,bloom:v.tubeBloom??1,
   reflections:v.tubeGlass??1,tint:v.tubeTint??.85,exposure:v.tubeExposure??1,
   astigmatism:v.tubeAstigmatism??0,glassBlur:v.tubeGlassBlur??0,
   headroom:v.tubeHDR??6,boost:v.tubeBoost??1,sdr:v.tubeSDR,burst:calm?0:(v.tubeFX??1)*((v.tubeBurst??0)+fx),
   wave:calm?0:(v.tubeFX??1)*((v.tubeWave??0)+fx)};
  let input=a;
  if(a.mouse?.inside&&a.mouse.clicked){
   const point=s.renderer.pick(a.mouse.nx,a.mouse.ny,o.face);
   // Keys on the housing are physical props. They never seek, record or
   // change the time display.
   if(!point||s.camera?.pass||
      (id==='prism'&&V.prismSelect(s.signals,...point)))input={...a,mouse:null};
  }
  s.signals.update(input,dt,v.tubeGain??1,calm);
  s.hardware.update(s.signals,s.newPlate?Math.max(dt,.048):dt,o);
  if(s.inspection&&shot.tracking===undefined){
   // Latch the actual meter position once. A quiet bar can start a long way
   // from the midpoint of the scale, particularly on a narrow display.
   shot.tracking=spot.band===undefined?.5:subject(s,shot);
  }
  followSubject(s,Math.min(dt,travel),p,o);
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
