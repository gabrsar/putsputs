// Compare the exact same animation with full-rate and alternating far bloom.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage();
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=terrain-history');
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.rows?.length);
  await page.evaluate(()=>sketch.noLoop());
  for(const name of ['menger','opal','space-grid','space-planes','space-ring']){
   const report=await page.evaluate(async name=>{
    const code=await presetLibrary.getCode('file:presets/shader-'+name+'.frag');
    const full=ShaderStudio.compile(code),adaptive=ShaderStudio.compile(code);
    const width=640,height=360,canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const drawingContext=canvas.getContext('2d',{willReadFrequently:true});
    const input={shaderScale:1,shaderTier:3,dt:1/60,analysisDt:1/60,level:.25,bass:.4,mid:.25,treble:.1,
     drawFinishedShader:window.drawFinishedShader,spectrum:new Float32Array(1024).fill(.3)};
    let worst=0,changed=0,compactWorst=0;
    for(let i=0;i<10;i++){
     input.time=2+i/60;input.rhythm={onset:i===5?1:0};
     const frame=(shader,temporalBloom)=>{
      shader.draw({width,height,drawingContext},{...input,temporalBloom});
      return drawingContext.getImageData(0,0,width,height).data;
     };
     const left=frame(full,false),right=frame(adaptive,true);
     let diff=0;
     for(let j=0;j<left.length;j++)diff+=Math.abs(left[j]-right[j]);
     if(i===5&&diff)throw Error('Stale light on attack');
     if(diff)changed++;
     worst=Math.max(worst,diff/(width*height*3));
    }
    for(const compactBloom of [true,true,false]){
     input.time+=1/60;
     const pixels=(shader,compactBloom)=>{
      shader.draw({width,height,drawingContext},{...input,compactBloom});
      return drawingContext.getImageData(0,0,width,height).data;
     };
     const left=pixels(full,false),right=pixels(adaptive,compactBloom);
     let diff=0;
     for(let j=0;j<left.length;j++)diff+=Math.abs(left[j]-right[j]);
     if(!compactBloom&&diff)throw Error('Full resolution bloom did not recover');
     compactWorst=Math.max(compactWorst,diff/(width*height*3));
    }
    full.dispose();adaptive.dispose();
    return {name,worst,changed,compactWorst};
   },name);
   console.log(report);
   assert.ok(report.worst<1);
   assert.ok(report.compactWorst<1);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
