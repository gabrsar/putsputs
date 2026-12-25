// Run with ./dev.sh active. Check the live uniforms, including atlas reuse
// after switching models, and compare visible keys against the same bare plate.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 const errors=[];
 try{
  const page=await browser.newPage({reducedMotion:'no-preference',locale:'pt-BR'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
  await page.goto('http://localhost:7777/tests/vfd.html');
  const report=await page.evaluate(()=>{
   const V=PutsVFD,gl=s.renderer.gl;
   a.seed=1337;
   const same=(u,v)=>u.every((c,i)=>c===v[i]);
   let shots=0,movingShots=0,visibleKeys=0;
   function frame(settings,groups,body){
    Object.assign(a.presetParams,settings);draw();
    const prog=gl.getParameter(gl.CURRENT_PROGRAM);
    const read=name=>gl.getUniform(prog,gl.getUniformLocation(prog,name));
    if(read('partCount')!==groups||!!read('body')[1]!==body)throw Error(key+' stale housing or keys');
    const pixels=new Uint8Array(p.width*p.height*4);
    gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    if(gl.isContextLost()||gl.getError())throw Error(key+' WebGL');
    shots++;
    return pixels;
   }
   for(const id of V.models){
    const panel=V.panels[id],box=V.cabinets[id],count=panel?.groups.length??0;
    a.dt=a.analysisDt=1/60;
    Object.assign(p,{width:960,height:540});
    a.presetParams={tubeSDR:1,tubeProfile:0,tubeVibration:0};
    plate(id);a.dt=a.analysisDt=0;
    const sizes=[[960,540,0],[960,540,1]];
    if(box.trim)sizes.push([540,960,0],[540,960,1]);
    for(const [width,height,tubeZoom] of sizes){
     Object.assign(p,{width,height});
     const visible=frame({tubeZoom,tubeFace:0,tubeRim:.55,tubeControls:1},count,true);
     // Project before switching to the glass-only camera. A photographed
     // row recedes in perspective and is no longer parallel to screen X.
     const caps=panel?.parts.map(k=>{
      const [u,v]=s.renderer.project(k.x,k.y);
      const [right]=s.renderer.project(k.x+k.w/2,k.y);
      const [,bottom]=s.renderer.project(k.x,k.y+k.h/2);
      return {k,x:Math.round(width*u),y:Math.round(height*(1-v)),
       r:Math.max(1,Math.floor(.64*Math.min(width*Math.abs(right-u),height*Math.abs(bottom-v))))};
     });
     const hidden=frame({tubeControls:0},0,true);
     const glass=frame({tubeRim:0},0,false);
     if(same(visible,hidden)===!!panel||same(hidden,glass))throw Error(id+' housing state '+[width,height,tubeZoom]);
     if(!same(glass,frame({tubeControls:1},0,false))||
        !same(glass,frame({tubeFace:6,tubeRim:.55},0,false)))throw Error(id+' keys leaked onto glass');
     if(box.trim){
      // Freeze signal evolution and sample two actual wide-shot poses.
      // The camera projection must advance even when the fascia is hidden.
      Object.assign(a.presetParams,{tubeCamera:1,tubeRoute:1,tubeFace:0});
      draw();
      let previous;
      for(const progress of [.15,.85]){
       s.camera.progress=progress;
       const on=frame({tubeControls:1,tubeRim:.55},count,true);
       const off=frame({tubeControls:0},0,true);
       const bare=frame({tubeRim:0},0,false);
       if(same(on,off)||same(off,bare)||!same(bare,frame({tubeControls:1},0,false)))throw Error(id+' moving switches');
       if(previous&&[on,off,bare].some((pixels,i)=>same(pixels,previous[i])))throw Error(id+' frozen camera');
       previous=[on,off,bare];
       movingShots+=4;
      }
      a.presetParams.tubeCamera=0;
     }
     if(!panel)continue;
     for(const {k,x,y,r} of caps){
      if(x-r<0||y-r<0||x+r>=width||y+r>=height){
       if(tubeZoom)throw Error(id+' truncated '+k.label);
       continue;
      }
      let peak=0;
      for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++){
       const g=4*(j*width+i)+1;
       peak=Math.max(peak,Math.abs(visible[g]-hidden[g]));
      }
      if(peak<3)throw Error(id+' missing cap '+k.label+' '+[width,height,tubeZoom,peak]);
      visibleKeys++;
     }
    }
   }
   return {models:V.models.length,shots,movingShots,visibleKeys};
  });
  assert.equal(report.models,33);
  assert.equal(report.movingShots,4*4*2*4);
  console.log(report);
  const base='http://localhost:7777/?preset=vfd&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&vfd-model=';
  for(const id of ['pixel-matrix','prism','receiver','deck']){
   await page.goto(base+id+'&vfd-camera=rithym&vfd-route=single',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(id=>typeof state!=='undefined'&&state.camera?.single&&state.id===id&&
    state.camera.progress>0&&document.querySelector('#stage .direct-webgl-stage'),id,{timeout:12000});
   const live=await page.evaluate(()=>{
    const gl=state.renderer.gl,program=gl.getParameter(gl.CURRENT_PROGRAM);
    const read=name=>gl.getUniform(program,gl.getUniformLocation(program,name));
    return [read('partCount'),read('body')[1],gl.getError()];
   });
   assert.deepEqual(live,[0,0,0],id);
   console.log(id,live[0],'groups in app');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
