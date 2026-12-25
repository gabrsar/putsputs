// Sample a clear strip of the upper fascia as the real wide shot moves.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({reducedMotion:'no-preference'});
  await page.goto('http://localhost:7777/tests/vfd.html');
  const results=await page.evaluate(()=>{
   a.seed=1337;
   a.presetParams={tubeCamera:1,tubeRoute:1,tubeSDR:1,tubeProfile:0,tubeVibration:0,tubeGlass:0,tubeAge:0};
   plate('prism');
   a.dt=a.analysisDt=0;
   const gl=s.renderer.gl;
   const tests=[];
   for(const [w,h,zoom] of [[640,360,1],[960,540,0],[1920,1080,0]]){
    p.width=w;p.height=h;a.presetParams.tubeZoom=zoom;
    for(let face=1;face<=5;face++){
     a.presetParams.tubeFace=face;
     s.camera.progress=.42;draw();
     const prog=gl.getParameter(gl.CURRENT_PROGRAM);
     const scale=gl.getUniform(prog,gl.getUniformLocation(prog,'frame'))[2];
     // This strip avoids the glass, screws, and perimeter at both zooms.
     const width=Math.floor(scale*540),height=Math.floor(scale*38);
     const x=Math.round(w/2-330*scale),y=Math.round(h/2+(zoom?321:291)*scale);
     function scan(progress){
      s.camera.progress=progress;draw();
      const pixels=new Uint8Array(width*height*4);
      gl.readPixels(x,y,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      if(gl.getError())throw Error('WebGL readback failed');
      return pixels;
     }
     const first=scan(.42);
     let prev=first,diff=0,detail=0,max=0;
     const count=12;
     for(let i=1;i<=count;i++){
      const frame=scan(.42+i/360);
      for(let j=face===2?0:1;j<frame.length;j+=4){
       const delta=frame[j]-prev[j];
       diff+=delta*delta;max=Math.max(max,Math.abs(delta));
       if(j>=width*4)detail+=Math.abs(frame[j]-frame[j-width*4]);
      }
      prev=frame;
     }
     const n=width*height*count,scanAgain=scan(.42);
     tests.push({w,face,rms:+Math.sqrt(diff/n).toFixed(3),max,detail:+(detail/n).toFixed(3),
      repeat:first.every((v,i)=>v===scanAgain[i])});
    }
   }
   // Register the same patch after a 21 px vertical pan at 150% zoom.
   // The physical texture must travel with the housing, not with the eye.
   const box=PutsVFD.cabinets.prism;
   p.width=box.shotW;p.height=Math.round(box.shotW*9/16);
   Object.assign(a.presetParams,{tubeCamera:0,tubeCalm:1,tubeZoom:3,tubeAperture:0});
   // Set 1 pixel/plate unit before zoom, irrespective of the artwork's crop.
   const reach=(box.h-p.height/1.5)/2;
   const row=Math.round(p.height/2+(box.cy-60+310)*1.5);
   function patch(cy,offset){
    a.mouse={inside:true,nx:.5,ny:.5+.46*cy/reach};
    draw();
    const pixels=new Uint8Array(600*26*4);
    gl.readPixels(300,row+offset,600,26,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    if(gl.getError())throw Error('WebGL pan failed');
    return pixels;
   }
   const registered=[];
   for(const face of [1,2,3,5]){
    a.presetParams.tubeFace=face;
    const before=patch(-60,0);
    const difference=after=>before.reduce((sum,v,i)=>sum+Math.abs(v-after[i]),0)/before.length;
    registered.push({face,aligned:difference(patch(-74,-21)),stationary:difference(patch(-74,0))});
   }
   return {tests,registered};
  });
  for(const t of results.tests){
   const context=JSON.stringify(t);
   assert(t.repeat,context);
   assert(t.rms<.6&&t.max<=3,context);
   if(t.w>=960&&t.face<=2)assert(t.detail>.4,context);
  }
  for(const t of results.registered){
   assert(t.aligned<.05&&t.stationary>.12,JSON.stringify(t));
  }
  console.log('Moving fascia, 5 materials at 3 sizes. Maximum step',Math.max(...results.tests.map(t=>t.max)),
   'Registered pan error',Math.max(...results.registered.map(t=>t.aligned)).toFixed(4));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
