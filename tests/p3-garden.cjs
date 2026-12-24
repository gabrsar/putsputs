// Validate the accelerated path against the same editable shader without the index.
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
   const source=await presetLibrary.getCode('file:presets/zen-pond-garden.frag');
   const ref=ShaderStudio.compile(source.replaceAll('iGardenTiles','unusedTiles'));
   const fast=ShaderStudio.compile(source);
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
   const reports=[];
   const audio={dt:1/30,analysisDt:1/30,shaderScale:1,shaderTier:3,bass:.55,mid:.24,treble:.46,
    presetParams:{model:0},groups:[],stereo:{available:false},seed:1337};
   for(let i=0;i<36;i++){
    const width=canvas.width=i<14?720:i<24?360:i<32?960:3840,height=canvas.height=i<14?405:i<24?640:i<32?540:2160;
    const tier=i===33?1:i===34?0:3;
    const host={width,height,drawingContext:ctx};
    const values={Cenario:i<4?0:1,Vento:i<4?0:3,Estacao:i>=7&&i<13?1:0,Agua:i<9?1:2,Ceu:i<5?0:5};
    function read(shader){
     if(i===0||i===4||i===10||i===16)shader.setUniform('iSceneSeed',[.11+i*.03,.78,.33,.45]);
     for(const slider of shader.sliders)if(slider.name in values)shader.set(slider,values[slider.name]);
     shader.draw(host,{...audio,shaderTier:tier,dt:i<14?1/30:1.22,time:i/30});
     return ctx.getImageData(0,0,width,height).data;
    }
    const original=read(ref),pixels=read(fast);
    let sum=0,max=0,light=0;
    for(let k=0;k<pixels.length;k++)if(k%4!==3){
     const diff=Math.abs(original[k]-pixels[k]);sum+=diff;max=Math.max(max,diff);light+=pixels[k];
    }
    reports.push({i,tier,mae:sum/(width*height*3),max,light:light/(width*height*3)});
   }
   ref.dispose();fast.dispose();return reports;
  });
  console.table(result);
  for(const r of result)assert.ok(r.mae<(r.tier===3?.05:1)&&r.light>1,JSON.stringify(r));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
