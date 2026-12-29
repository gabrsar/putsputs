// bash dev.sh, then node tests/color-catalog.cjs before|after|extended|compat [name filter]
// Same sampler, dependencies and catalog (including hidden aliases) as the gallery.
const {chromium}=require('../lab-src/node_modules/playwright');
const fs=require('node:fs');
const [run='after',filter='']=process.argv.slice(2),root='.dev/color-audit';
const url='http://localhost:7777/';
if(!/^[\w-]+$/.test(run))throw Error('Invalid run name');
fs.mkdirSync(root+'/'+run,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:768,height:432}});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=fft-playground');
  await page.waitForFunction(()=>typeof drawCode==='function');
  await page.evaluate(()=>{document.getElementById('watch-script').checked=false;sketch.noLoop();});
  await page.addScriptTag({path:'scripts/preview-renderer.js'});
  const files=await page.evaluate(()=>presetLibrary.entries({includeMerged:true}).map(e=>e.value));

  const results=[],list=[...new Set(files)].filter(x=>new RegExp(filter).test(x)).sort();
  if(!list.length)throw Error('Empty catalog');
  for(const value of list){
   const name=value.split('/').pop(),path=root+'/'+run+'/'+name;
   try{
    const result=await page.evaluate(async ({value,run})=>{
     const code=await presetLibrary.getCode(value);
     const route=ShaderStudio.isShader(code)?'GLSL':MilkDrop.isPreset(code)?'MilkDrop':/drawFinishedShader/.test(code)?'finish':/webgl|finishGeometry|Wireframe\./i.test(code)?'GL':'2D';
     const frames=[],random=Math.random,original=window.drawFinishedShader;
     let seed=1337,peak=0,over=0,errors=[],outputPeak=0,output=0;
     Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     window.drawFinishedShader=(s,w,h,...args)=>{
      original(s,w,h,...args);
      const {gl}=s,pool=s.pool||s,target=pool.lens?.layers?.[0]||pool.finish;
      if(!target)return;
      gl.bindFramebuffer(gl.FRAMEBUFFER,target.framebuffer);
      if(gl.getParameter(gl.RED_BITS)===16){
       const data=new Float32Array(w*h*4);
       gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,data);
       let hot=0;
       for(let j=0;j<data.length;j+=4){
        const v=Math.max(data[j],data[j+1],data[j+2]);peak=Math.max(peak,v);hot+=v>1;
       }
       over=Math.max(over,hot/(w*h));
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      const error=gl.getError();if(error)errors.push(error);
     };
     try{
      await renderPreview(value,undefined,{
       input(f,i,p){
        f.audioMode='demo';f.visualHistory=[];f.timbre=null;f.elementHue=null;f.visualLevel=null;f.input={crestDb:6};
        f.introHeat=undefined;f.introActivated=false;f.introBeat=0;
        f.colorOutput=run==='extended'?3:run==='compat'?4:1;
        if(run==='extended'&&['GLSL','finish'].includes(route)){
         f.directWebGL=true;
         f.presentWebGL=canvas=>{
          output=canvas.colorOutput||0;
          if(output===3){
           const gl=canvas.getContext('webgl2');
           const data=new Float32Array(4*canvas.width*canvas.height);
           gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.FLOAT,data);
           for(let j=0;j<data.length;j+=4)outputPeak=Math.max(outputPeak,data[j],data[j+1],data[j+2]);
           const error=gl.getError();if(error)errors.push(error);
          }
          p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
         };
        }
        const k=i<2||i===9?0:i===2?1.8:1;
        for(const key of ['level','bass','mid','treble'])f[key]*=k;
        for(const arr of [f.spectrum,f.waveform])for(let j=0;j<arr.length;j++)arr[j]*=k;
        for(const g of Object.values(f.groups)){delete g.recordedLevel;g.level*=k;g.energy*=k;g.magnitude*=k;if(!k)g.db=-100;}
        f.rhythm={energy:k*.5,beatPulse:i===2?1:0,onset:i===2?1:0,speed:1};
       },
       sample(p,i){
        if(![1,2,8,9,11].includes(i)&&i%12!==11)return;
        const c=document.createElement('canvas');c.width=192;c.height=108;
        const d=c.getContext('2d');d.drawImage(p.canvas,0,0,192,108);
        frames.push(c.toDataURL().split(',')[1]);
       }
      });
     }finally{Math.random=random;window.drawFinishedShader=original;}
     return {frames,route,lens:/iLensHDR/.test(code),peak,over,outputPeak,output,errors};
    },{value,run});
    const {frames,...row}=result;
    if(row.errors.length)throw Error('GL '+row.errors);
    for(const [i,png] of frames.entries())fs.writeFileSync(path+'.'+i+'.png',Buffer.from(png,'base64'));
    results.push({name,...row,count:frames.length});
   }catch(e){console.warn(name,e.message.slice(0,180));results.push({name,error:e.message.slice(0,120)});process.exitCode=1;}
   if(results.length%25===0)console.log(results.length,list.length);
  }
  fs.writeFileSync(root+'/'+run+'.json',JSON.stringify(results,null,1));
  console.log(results.length,'tested',results.filter(r=>r.error).length,'failed');
 }finally{await browser.close();}
})();
