// Exercise the actual resident and streamed paths with the same frozen signal.
// node tests/p2-geometry.cjs (make dev must already be running)
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
  try{
    const page=await browser.newPage();
    await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
    await page.goto(url+'?preset=terrain-history');
    await page.waitForFunction(()=>typeof state!=='undefined'&&state.geometry?.completed>3);
    const result=await page.evaluate(async()=>{
      sketch.noLoop();
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const host={drawingContext:ctx};
      const groups=Array.from({length:12},(_,i)=>({low:25*1.6**i,high:25*1.6**(i+1),enabled:true,db:-43+i,recordedLevel:.28+.02*i}));
      const history=Array.from({length:287},(_,i)=>({time:(i+1)/12,groups,analysisDt:1/12}));
      const signal={groups,analysisDt:1/60,dt:1/60,visualLevel:db=>(db+60)/60,
        detailMagnitude:new Float32Array(2048).fill(.002),detailBinHz:48000/4096,
        stereo:{available:false},rhythm:{energy:.42},waveform:new Float32Array(2048),input:{crestDb:6},
        seed:1337,renderScale:1,shaderScale:1,shaderTier:3,pixelDensity:1};
      const rows=[];
      for(const terrain of [true,false]){
        const name=terrain?'terrain-history':'wireframe-orbital';
        const code=await presetLibrary.getCode('file:presets/'+name+'.js');
        const draw=new Function('p','a','s',code);
        const baseline={},current={orbitalGPU:!terrain};
        const models=terrain?[0,8,2,4,12,0,0]:[0,1,4,8,32,128,512,2048,8192,16384,32768,4096];
        for(const [i,model] of models.entries()){
          const w=terrain?(i<4?640:720):1920,h=terrain?360:1080;
          host.width=canvas.width=w;host.height=canvas.height=h;
          const time=24+i*.1;
          const input={...signal,time,analysisTime:time,visualHistory:terrain?history:[],presetParams:{model,terrainMode:model}};
          function render(state,legacy){
            ctx.clearRect(0,0,w,h);
            ctx.save();draw(host,{...input,terrainLegacy:legacy},state);ctx.restore();
            return ctx.getImageData(0,0,w,h).data;
          }
          const reference=render(baseline,true),pixels=render(current,false);
          let total=0;
          for(let k=0;k<pixels.length;k++)total+=Math.abs(reference[k]-pixels[k]);
          rows.push({name,i,model,mae:total/(w*h*3),bytes:current.renderStats.uploadBytes,
            reference:baseline.renderStats.uploadBytes,history:current.rows?.length});
        }
        if(!terrain){
          // A failed layer must repaint through Canvas within the same frame.
          current.layer.dispose();
          current.layer={tile(){},lines(){},discs(){},present(){return false;},dispose(){}};
          draw(host,{...signal,time:26,presetParams:{model:0}},current);
          if(current.layer!==null||current.renderStats.uploadBytes!==0)throw Error('Canvas recovery failed');
        }
        current.dispose?.();baseline.dispose?.();
      }
      return rows;
    });
    console.table(result);
    for(const row of result){
      assert.ok(row.mae<1,JSON.stringify(row));
      if(row.history){
        assert.ok(row.history>270);
        assert.ok(row.bytes<row.reference*.5);
      }else assert.ok(row.bytes>0,'WebGL not exercised');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
