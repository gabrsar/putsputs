// Run separately with bash dev.sh active. Optional slug regex limits a recheck.
const fs=require('node:fs');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/',root='.dev/color-audit/modes';
fs.mkdirSync(root,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:600},locale:'pt-BR',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.context().addCookies([{url,name:'putsputs-intro-v1',value:'done'}]);
  await page.goto(url+'?preset=fft-playground');
  await page.waitForFunction(()=>typeof drawCode==='function'&&a.presetParams);
  await page.evaluate(()=>{$('watch-script').checked=false;sketch.noLoop();});
  // Sample settled colors, including sepia, without intermediate CSS transitions.
  await page.addStyleTag({content:'#stage{transition:none!important;animation:none!important}'});
  await page.addScriptTag({path:'scripts/preview-renderer.js'});
  const keys=await page.evaluate(()=>presetLibrary.entries({includeMerged:true}).map(e=>e.value));
  const list=[...new Set(keys)].sort().filter(k=>new RegExp(process.argv[2]||'').test(k));
  if(!list.length)throw Error('No matching preset');
  let count=0;
  for(const key of list){
   const name=key.split('/').pop().replace(/^file:/,'');
   try{
    const result=await page.evaluate(async key=>{
     const code=await presetLibrary.getCode(key);
     await window.PresetDependencies?.load(code);
     const look=PresetSettings.bind(key,{sliders:ShaderStudio.isShader(code)?ShaderStudio.parameters(code):[]});
     look.elementColors=ShaderStudio.supportsElementColors(code);
     PresetSettings.activate(look);
     const colors=[...$('stage-palette').options].filter(o=>!o.disabled).map(o=>o.value);
     const select=id=>{
      const el=$('stage-palette');
      el.value=id;
      el.dispatchEvent(new Event('input',{bubbles:true}));
      el.dispatchEvent(new Event('change',{bubbles:true}));
     };
     const styles=look.variations.filter(v=>!v.hidden);
     const w=144,h=81,grid=document.createElement('canvas');
     grid.width=w*colors.length;grid.height=h*styles.length;
     const ctx=grid.getContext('2d',{willReadFrequently:true});
     const tile=document.createElement('canvas');
     tile.width=w;tile.height=h;
     const paint=tile.getContext('2d');
     const motion=document.createElement('canvas');
     motion.width=w*6;motion.height=h*styles.length;
     const reel=motion.getContext('2d');
     const native=colors.filter(id=>id==='dynamic'||look.modes.colors.get(id).native);
     const frameStats=[];
     for(const [row,style] of styles.entries()){
      look.controls.applyVariation(look.variations.indexOf(style),false);
      for(const id of ['original',...native]){
       select(id);
       const params={...look.values};
       const random=Math.random;
       let seed=1337,frames=0,canvas;
       Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
       const element=look.elementColors?ShaderStudio.createElementPalette(code):null;
       try{
        await renderPreview(key,params,{
         configure(shader){for(const slider of shader.sliders)shader.set(slider,params['uniform:'+slider.name]);},
         input(f,i){
          f.audioMode='demo';f.timbre=null;f.visualHistory=[];f.visualLevel=null;f.input={crestDb:6};
          f.introHeat=undefined;f.introActivated=false;f.introBeat=0;f.colorOutput=1;
          const k=i<2||i===9?0:i===2?1.8:1;
          for(const field of ['level','bass','mid','treble'])f[field]*=k;
          for(const arr of [f.spectrum,f.waveform])for(let j=0;j<arr.length;j++)arr[j]*=k;
          for(const g of Object.values(f.groups)){delete g.recordedLevel;g.level*=k;g.energy*=k;g.magnitude*=k;if(!k)g.db=-100;}
          f.rhythm={energy:k*.5,beatPulse:i===2?1:0,onset:i===2?1:0,speed:1};
          f.elementHue=element?.(f);
          f.dt*=params.motion??1;f.time*=params.motion??1;
         },
         sample(p,i){
          frames=i+1;canvas=p.canvas;
          if(id!=='original')return;
          const col=[1,2,5,8,9,11].indexOf(i);
          if(col>=0)reel.drawImage(p.canvas,col*w,row*h,w,h);
         }
        });
        // The gallery engine keeps the last sample until the next preview.
        if(!canvas)throw Error('Preview canvas missing');
        for(const [col,color] of colors.entries()){
         if(native.includes(color)?color!==id:id!=='original')continue;
         select(color);
         if($('stage-palette').value!==color)throw Error('Unavailable '+color);
         paint.clearRect(0,0,w,h);
         paint.filter=$('stage').style.getPropertyValue('--stage-filter')||'none';
         paint.drawImage(canvas,0,0,w,h);
         paint.filter='none';
         ctx.drawImage(tile,col*w,row*h);
        }
       }finally{Math.random=random;}
       frameStats.push(frames);
      }
     }
     select('original');look.controls.applyVariation(0,false);
     return {colors,styles:styles.map(s=>s.id),frameStats,grid:grid.toDataURL('image/webp',.93),motion:motion.toDataURL('image/webp',.87)};
    },key);
    for(const kind of ['grid','motion']){
     fs.writeFileSync(root+'/'+name+'.'+kind+'.webp',Buffer.from(result[kind].split(',')[1],'base64'));
     delete result[kind];
    }
    if(errors.length)throw Error(errors.splice(0).join(', '));
    fs.writeFileSync(root+'/'+name+'.json',JSON.stringify(result));
   }catch(e){console.warn(name,e.message.slice(0,300));process.exitCode=1;}
   if(++count%20===0)console.log(count,list.length);
  }
  console.log(count,'checked');
 }finally{await browser.close();}
})();
