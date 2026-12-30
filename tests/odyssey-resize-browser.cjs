// Run independently with node tests/odyssey-resize-browser.cjs.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('../lab-src/node_modules/playwright');

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const source=fs.readFileSync(require.resolve('../presets/relativistic-odyssey.js'),'utf8');
  const results=await page.evaluate(async source=>{
   const draw=new Function('p','a','s',source);
   const p={width:640,height:360},s={},frames=[];
   const proto=WebGL2RenderingContext.prototype,check=proto.checkFramebufferStatus;
   let queries=0,gl;
   proto.checkFramebufferStatus=function(...args){queries++;return check.apply(this,args);};
   const a={
    time:0,dt:1/60,analysisDt:1/60,level:.6,binHz:23.4375,seed:1337,
    spectrum:new Float32Array(1024).fill(.03),energy:()=>.3,bass:.6,mid:.4,treble:.3,
    shaderTier:3,shaderScale:1,presetParams:{model:0,adaptive:0},
    directWebGL:true,presentWebGL(canvas){
     if(!gl){document.body.append(canvas);gl=canvas.getContext('webgl2');}
    }
   };
   try{
    for(const [w,h,scale] of [[640,360,1],[640,360,.5],[640,360,1],[360,640,1],[360,640,.75],[960,540,1]]){
     p.width=w;p.height=h;a.presetParams.resolution=scale;queries=0;
     for(let i=0;i<3;i++){
      await new Promise(requestAnimationFrame);
      a.analysisSequence=(a.analysisSequence??0)+1;a.time+=a.dt;
      draw(p,a,s);
     }
     const pixels=new Uint8Array(w*h*4);
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     frames.push({queries,error:gl.getError(),lit:pixels.some((v,i)=>i%4!==3&&v>36)});
    }
    return frames;
   }finally{proto.checkFramebufferStatus=check;s.dispose?.();}
  },source);
  for(const frame of results){
   assert.equal(frame.error,0);
   assert.ok(frame.lit);
  }
  // Shrinking and returning to an already validated extent use the same
  // level-zero attachments. Rotation can grow just one dimension.
  assert.deepEqual(results.map(x=>x.queries>0),[true,false,false,true,false,true]);
  console.log('Odyssey HDR targets passed resize, return and rotation');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
