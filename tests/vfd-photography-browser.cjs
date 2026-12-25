// Run against the canonical dev server. The reference plane is the front
// sheet at depth 0. The deposit sits seven artwork units behind it.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({reducedMotion:'no-preference'});
  await page.goto('http://localhost:7777/tests/vfd.html');
  const result=await page.evaluate(()=>{
   const V=PutsVFD,gl=s.renderer.gl;
   a.seed=1337;
   const still={tubeSDR:1,tubeProfile:0,tubeAge:0,tubeVibration:0,tubeZoom:1};
   function start(id,settings={}){
    a.dt=a.analysisDt=1/60;
    a.presetParams={...still,...settings};
    plate(id);
    a.dt=a.analysisDt=0;
   }
   function pixel(u,v){
    const rgb=new Uint8Array(4);
    gl.readPixels(Math.floor(u*p.width),Math.floor((1-v)*p.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
    return Array.from(rgb.slice(0,3));
   }
   const uniform=name=>{
    const prog=gl.getParameter(gl.CURRENT_PROGRAM);
    return gl.getUniform(prog,gl.getUniformLocation(prog,name));
   };
   let checks=0,error=0;
   for(const id of V.models){
    const box=V.cabinets[id],style=V.portraits[id];
    start(id);
    for(const [width,height] of [[768,432],[432,768]]){
     Object.assign(p,{width,height});draw();
     for(const side of [-1,1])for(const vertical of [-1,1])for(const depth of [0,style.depth]){
      const xy=s.renderer.project(box.x+side*box.w/2,box.y+vertical*box.h/2,depth);
      if(!xy.every(value=>value>0&&value<1))throw Error(id+' clipped at 50% '+xy);
      checks++;
     }
     const [w,h]=V.faces[id];
     for(const [x,y] of [[0,0],[.31*w,-.29*h],[-.35*w,.22*h]]){
      const uv=s.renderer.project(x,y,7);
      const hit=s.renderer.pick(...uv,V.faces[id]);
      if(!hit)throw Error(id+' missed glass');
      error=Math.max(error,Math.hypot(hit[0]-600-x,hit[1]-270-y));
     }
     if(gl.getError()||gl.isContextLost())throw Error('WebGL '+id);
    }
   }
   // The public stage shows bare glass. Verify a centred, inset frame on
   // both axes, including the tallest instrument and an ultrawide panel.
   for(const id of ['observatory','fine','tower','prism']){
    start(id,{tubeFace:6,tubeZoom:undefined});
    const [w,h]=V.faces[id];
    for(const [width,height] of [[960,540],[390,844]]){
     Object.assign(p,{width,height});
     for(const [zoom,margin] of [[undefined,.10],[0,.04]]){
      a.presetParams.tubeZoom=zoom;draw();
      const [x,y]=s.renderer.project(-w/2,-h/2);
      if(Math.min(x,y)<margin||Math.min(x,y)>margin+.02)throw Error(id+' glass margin '+[width,height,zoom,x,y]);
     }
    }
   }
   Object.assign(p,{width:960,height:540});
   start('receiver',{tubeControls:0});draw();
   const wall=pixel(.15,.16),matrix=uniform('film');
   const volume=V.panels.receiver.parts.find(k=>k.label==='VOLUME');
   const uv=s.renderer.project(volume.x,volume.y,-volume.w*.47);
   const bare=pixel(...uv);
   a.presetParams.tubeControls=1;draw();
   const cap=pixel(...uv);
   if(pixel(.15,.16).join()!==wall.join()||matrix.join()!==uniform('film').join())throw Error('Camera or studio changed with keys');
   a.presetParams.tubeRim=0;draw();
   const black=pixel(.15,.16);
   start('trilogy',{tubeZoom:0,tubeCamera:1,tubeRoute:1});
   const tilts=[];
   for(const shot of [1,2]){
    Object.assign(s.camera,{point:V.cameraMap.trilogy[2],shot,progress:.5,tracking:.4,pass:0});
    draw();
    const [x,y]=uniform('axisZ');
    if(uniform('assembly')[0]!==0||Math.abs(y)<.05)throw Error('Lost the oblique phosphor plane');
    tilts.push(x);
   }
   // A camera can be waiting to cut to PLAY when its key is hidden.
   start('deck',{tubeZoom:0,tubeCamera:1,tubeRoute:1});
   const play=V.cameraMap.deck[4];
   s.camera.point=play;s.next={id:'deck',point:play,seed:a.seed};
   a.presetParams.tubeControls=0;draw();
   if(s.next||s.camera.point?.panel||uniform('partCount'))throw Error('Stale transport after hiding keys');
   return {checks,error,wall,black,cap,bare,tilts};
  });
  assert.equal(result.checks,33*2*8);
  assert.ok(result.error<1e-4,'Projection error '+result.error);
  assert.ok(Math.max(...result.wall)>12);
  assert.deepEqual(result.black,[0,0,0]);
  assert.notDeepEqual(result.bare,result.cap);
  assert.ok(result.tilts[0]*result.tilts[1]<0);
  console.log('All cabinet corners in frame:',result.checks,'maximum picking error:',result.error);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
