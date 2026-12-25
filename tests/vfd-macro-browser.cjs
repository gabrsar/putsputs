// Chrome + /tests/vfd.html, run against the local PutsPuts server.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({reducedMotion:'no-preference'});
  await page.goto('http://localhost:7777/tests/vfd.html');
  const data=await page.evaluate(()=>{
   a.seed=1337;
   p.width=1440;p.height=810;
   a.presetParams={tubeCamera:1,tubeRoute:1,tubeMesh:3,tubeZoom:5,tubeMagnify:2,
    tubeSDR:1,tubeGlass:0,tubeBloom:0,tubeAge:0,tubeVibration:0};
   plate('trilogy');
   a.dt=a.analysisDt=0;
   const gl=s.renderer.gl;
   const pose=(x,y,span)=>Object.assign(s.camera,{point:{x,y,span,bearing:-42},shot:2,progress:.5,age:1,pass:0,tracking:.5});
   function frame(settings){
    Object.assign(a.presetParams,settings);draw();
    const pixels=new Uint8Array(p.width*p.height*4);
    gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    if(gl.getError())throw Error('WebGL readback failed');
    return pixels;
   }
   const identical=(a,b)=>a.every((v,i)=>v===b[i]);
   // Across the white segment. Measure only its interior, far from its ends.
   pose(485,70,93);
   function web(k,opening){
    const img=frame({tubeFocus:k,tubeAperture:opening,tubeDetail:1});
    const contrasts=[];
    for(let j=270;j<=530;j+=20){
     const line=[];
     for(let i=95;i<1345;i++)line.push(img[(j*p.width+i)*4+1]);
     line.sort((a,b)=>a-b);
     contrasts.push(line[875]-line[50]);
    }
    return Math.round(contrasts.reduce((a,b)=>a+b,0)/contrasts.length);
   }
   const wire=[web(1,1),web(2,1),web(2,0)];
   const closed=identical(frame({tubeFocus:1,tubeAperture:0}),frame({tubeFocus:2}));
   const manual=identical(frame({tubeFocus:2,tubeAperture:1}),frame({tubeFocus:4,tubeFocusDistance:1}));
   const samePose=identical(frame({tubeFocus:1}),frame({}));
   // The same aperture, isolating the edge under the wire. Average across
   // the top edge of the white bar to suppress single-grain deviations.
   function edge(k){
    const img=frame({tubeDetail:0,tubeFocus:k,tubeInkSpread:0});
    const profile=[];
    for(let y=0;y<280;y++){
     let sum=0;
     for(let x=640;x<800;x++)sum+=img[((p.height-1-y)*p.width+x)*4+1];
     profile.push(sum/160);
    }
    const low=profile[0],range=profile.at(-1)-low;
    if(range<100)throw Error('Missing phosphor edge');
    const at=t=>profile.findIndex(v=>v>=low+range*t);
    return at(.9)-at(.1);
   }
   const width=[edge(1),edge(2)];
   pose(946,162,68);
   const area=spread=>frame({tubeDetail:0,tubeInkSpread:spread,tubeFocus:1}).reduce((n,v,i)=>n+Number(i%4===1&&v>128),0);
   const ink=[area(0),area(1),area(2)];
   // Remove the mesh to isolate the top of the E in STEREO. A bilinear
   // enlargement can have a sufficiently wide edge yet visible slope jumps
   // at each coarse texel. Compare successive two-pixel slopes in 8-bit G.
   pose(965,163,156);
   const slopeJumps=[.28,1].map(tubeAperture=>{
    const img=frame({tubeDetail:0,tubeInkSpread:0,tubeFocus:2,tubeAperture});
    const ramp=[];
    for(let y=24;y<222;y++){
     let total=0;
     for(let x=420;x<560;x++)total+=img[((p.height-1-y)*p.width+x)*4+1];
     ramp.push(total/140);
    }
    if(ramp.at(-1)-ramp[0]<120)throw Error('Missing STEREO edge');
    let jump=0;
    for(let j=2;j<ramp.length-2;j++)
     jump=Math.max(jump,Math.abs(ramp[j+2]+ramp[j-2]-2*ramp[j]));
    return +jump.toFixed(2);
   });
   // Read the actual plane across a take. Manual selections still override auto.
   const plane=()=>gl.getUniform(gl.getParameter(gl.CURRENT_PROGRAM),
    gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM),'assembly'))[0];
   for(const progress of [0,.25,.5,.75,1]){
    s.camera.progress=progress;
    frame({tubeFocus:0});
    if(plane()!==0)throw Error('Automatic focus left phosphor');
   }
   const material={};
   p.width=720;p.height=405;
   for(const id of ['amber','studio','nocturne','trilogy','deck']){
    a.dt=a.analysisDt=1/60;
    a.presetParams={tubeSDR:1,tubeInspect:id==='deck'?5:1,tubeFocus:2,tubeAperture:1.3,tubeMagnify:1.6};
    plate(id);
    a.dt=a.analysisDt=0;
    const first=frame({tubeMesh:1}),other=frame({tubeMesh:3});
    // The very top of the deck shot can still include the glass above
    // PLAY. Check only the button and legend in the middle of the shot.
    const crop=img=>id==='deck'?img.subarray(p.width*4*94,p.width*4*318):img;
    material[id]=!identical(crop(first),crop(other));
    if(id==='deck'){
     const before=s.signals.info;
     a.mouse={inside:true,nx:.5,ny:.65,clicked:true};draw();a.mouse=null;
     if(s.signals.info!==before)throw Error('Panel clicks changed readout');
    }
   }
   for(const id of Object.keys(PutsVFD.panels)){
    a.presetParams={tubeSDR:1};plate(id);
    const full=frame({tubeControls:1}),hidden=frame({tubeControls:0});
    const bare=frame({tubeRim:0}),forced=frame({tubeControls:1});
    if(identical(full,hidden)||identical(hidden,bare)||!identical(bare,forced)||
      !identical(bare,frame({tubeRim:1,tubeFace:6})))throw Error('Housing switch '+id);
    if(id==='deck'){
     frame({tubeInspect:5,tubeFace:0,tubeRim:0});
     if(s.renderer.pick(.5,.5)[1]>475)throw Error('Camera visited hidden transport');
    }
   }
   return {wire,width,closed,manual,samePose,ink,slopeJumps,material};
  });
  console.log(JSON.stringify(data));
  assert(data.closed&&data.manual&&data.samePose,'Deep focus, manual focus or stillness failed');
  assert(data.wire[1]>data.wire[0]+60&&data.wire[2]>80,'Metal must occlude the bright segment');
  assert(data.width[1]>data.width[0]+7,'Rack focus must also blur the phosphor');
  assert(data.slopeJumps[0]<9&&data.slopeJumps[1]<5,'Block edges visible in the defocused phosphor');
  assert(data.ink[0]<data.ink[1]&&data.ink[1]<data.ink[2]&&data.ink[2]<data.ink[0]*1.13,'Spread must be subtle and measurable without bloom');
  assert.deepEqual(data.material,{amber:false,studio:false,nocturne:false,trilogy:true,deck:false});
 }finally{await browser.close()}
})();
