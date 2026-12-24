// Check mesh recovery, variant reuse, feedback continuity and audio packet reuse.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=terrain-history');
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.geometry?.completed>3);
  const result=await page.evaluate(async()=>{
   sketch.noLoop();
   const canvas=document.createElement('canvas');
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const host={width:canvas.width=480,height:canvas.height=270,drawingContext:ctx};
   const results=[];
   for(const name of ['sawtooth-grin-roam','witchcraft-reloaded']){
    const source=await presetLibrary.getCode('file:presets/milkdrop-'+name+'.js');
    await MilkDrop.preload(source);
    const draw=new Function('p','a','s',source),state={bundledMilkDrop:true};
    const wave=Float32Array.from({length:2048},(_,i)=>.62*Math.sin(i*.024));
    const signal={dt:1/60,shaderScale:1,analysisSequence:1,waveform:wave,presetParams:{model:0}};
    let renderer,bytes,options;
    try{
     for(const [i,tier] of [3,0,1,2,3].entries()){
      signal.shaderTier=tier;
      if(i===3)signal.presetParams.model=1;
      if(i===4)signal.presetParams.model=0;
      if(i===1)wave.fill(0);
      if(i===2)signal.analysisSequence++;
      for(let n=0;n<6;n++)draw(host,signal,state);
      const m=state.milkdrop;
      renderer??=m.visualizer;options??=m.options;
      if(renderer!==m.visualizer||options!==m.options)throw Error('Renderer recreated');
      const array=m.audioLevels.timeByteArray;
      if(i===0)bytes=array.slice();
      if(i===1&&!array.every((v,k)=>v===bytes[k]))throw Error('Repeated packet changed');
      if(i>=2&&!array.every(v=>v===128))throw Error('Audio packet not updated');
      const mesh=m.visualizer.renderer.mesh_width,rows=m.visualizer.renderer.mesh_height;
      const pixels=ctx.getImageData(0,0,480,270).data;
      let lit=0;
      for(let k=0;k<pixels.length;k+=4)if(pixels[k]+pixels[k+1]+pixels[k+2]>9)lit++;
      results.push({name,tier,mesh,rows,lit});
     }
    }finally{state.dispose?.();}
    const local={};
    try{
     draw(host,{...signal,shaderTier:0},local);
     if(local.milkdrop.visualizer.renderer.mesh_width!==48)throw Error('Local mesh changed');
    }finally{local.dispose?.();}
   }
   return results;
  });
  console.table(result);
  for(const r of result){
   assert.equal(r.mesh,[32,40,48,48][r.tier]);
   assert.equal(r.rows,.75*r.mesh);
   assert.ok(r.lit>0,JSON.stringify(r));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
