// Run in isolated Chrome against ./dev.sh. JSONL can be resumed by passing slugs.
const fs=require('node:fs');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
const args=process.argv.slice(2),variants=args.includes('--variants'),milk=args.includes('--milk');
const inputs=args.includes('--inputs'),legacy=args.includes('--legacy');
const extended=args.includes('--extended'),activated=args.includes('--activated');
const scenes={
 ocean:[{model:10},'mountains waves oceanDistance',12],
 cabin:[{model:12,cockpit:2,visor:1,hudMode:4},'hudLight projectionLevel glass',12],
 dive:[{model:9,flightPath:6,flight:4},'fallDuration holdEnd',76],
 ship:[{model:10},'ship',16],
 plasma:[{model:4,magnetism:1,jets:1,diskMusic:1,flight:3},'plasmaResponse shake echo syncEcho explosions strands detail adaptation',24],
 close:[{model:2,magnetism:1,jets:1,diskMusic:1,flight:4,quality:3},'shake echo syncEcho explosions strands detail adaptation',38],
 skim:[{model:8,flight:4,visor:1},'alertPulse gForce',49],
 burst:[{model:2,rocks:0,flight:1},'explosions',18],
 budget:[{model:0,quality:0},'adaptive',21],
 sky:[{},'meteorTrail phaseRate spacingScale blurStrength',15]
};
const sceneName=args.find(x=>x.startsWith('--scene='))?.slice(8);
if(sceneName&&!scenes[sceneName])throw Error('Unknown scene '+sceneName);
const scene=scenes[sceneName],isolated=!!scene||args.includes('--isolated');
const only=args.filter(x=>!x.startsWith('--'));
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:900,height:540},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,200)));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
  await page.goto(url+'?preset=terrain-history');
  await page.waitForFunction(()=>typeof sketch!=='undefined'&&!!sketch&&!!drawCode);
  await page.evaluate(()=>{sketch.noLoop();$('watch-script').checked=false;});
  // Inspect raw pixels before lossy WebP compression. Keep the production
  // preview sampler, dependencies, disposal and WebGL programs.
  const source=fs.readFileSync(require.resolve('../scripts/preview-renderer.js'),'utf8')
    .replace("return p.canvas.toDataURL('image/webp',.79);","return p.drawingContext.getImageData(0,0,p.canvas.width,p.canvas.height).data;")
    .replace('let limit=frames;',scene?'let limit='+scene[2]+';':extended?'let limit=value.endsWith("shader-warp-stars.js")?16:72;':'let limit=frames;')
    .replace('if(i===0||i%4===3)',isolated?'if(false)':'if(i===0)')
    .replace("const input=typeof a==='undefined'?{}:a;",isolated?'const input={};':"$&")
    .replace('frame.presetParams=params;',`frame.presetParams=params;
     if(${!!scene}){
      frame.energy=(lo)=>i%4===0?.91:i%4===1?.51:.012;
      if(value.endsWith('relativistic-odyssey.js')){frame.dt=.25;frame.shaderScale=${sceneName==='budget'?7:2};}
      if(value.endsWith('moire-fluid.js'))frame.dt=.05;
      if(value.endsWith('terrain-history.js'))for(const band of Object.values(frame.groups))band.db=i===8?-1:-88;
     }
     frame.reducedMotion=false;frame.visualHistory=[];frame.introHeat=undefined;
     frame.visualLevel=db=>Math.min(1,Math.max(0,(db+80)/55));
     if(value.endsWith('terrain-history.js')&&i===0){
      state.nextMeteor=0;state.nextFireMeteor=0;state.boomPrevious=0;state.boomFloor=0;
     }
     if(value.endsWith('shader-saturn.js')&&params.saturnTrip===0)frame.time=i*.36;
     if(value.endsWith('shader-warp-stars.js')&&i===12)for(const band of Object.values(frame.groups)){band.hit=true;band.level=1;}
     if(i%12>=8){frame.spectrum.fill(.001);frame.level=.001;}
     if(i>12&&i%12===4){frame.spectrum.fill(.94);frame.bass=.95;frame.mid=.8;frame.treble=.7;frame.level=.9;}
     frame.rhythm={energy:.54,energyTrend:.2,beatPulse:i%4===0?1:0,onset:i%4===0?.9:0,confidence:.95,bpm:120};`);
  await page.addScriptTag({content:source});
  const entries=await page.evaluate(()=>presetLibrary.entries({includeMerged:true}).map(e=>e.value));
  for(const key of entries){
   const slug=key.replace(/^file:(presets\/)?/,'').replace(/\.(js|frag)$/,'');
   if(only.length&&!only.includes(slug))continue;
   if(!variants&&milk!==slug.startsWith('milkdrop-'))continue;
   try{
    const result=await page.evaluate(async({key,variants,slug,inputs,legacy,extended,activated,scene})=>{
     const code=await presetLibrary.getCode(key);
     const sliders=ShaderStudio.isShader(code)?ShaderStudio.parameters(code):[];
     const look=PresetSettings.bind(key,{sliders});
     const fields=look.fields.filter(f=>f.detail);
     const base={...look.values};
     if(slug==='shader-storm')base.model|=256;
     if(slug==='retro-scope')base.model=extended?0:16;
     if(slug==='wireframe-orbital')base.model=2048;
     if(slug==='psychedelic-liquid')base.model=2;
     if(slug==='analog-rhythm')base.shot=5;
     if(slug==='vfd')base.model=extended?18:1;
     if(extended&&slug==='mandelbrot-dive')base.model=1;
     if(extended&&slug==='shader-saturn')Object.assign(base,{saturnTrip:0,route:4});
     if(extended&&slug==='shader-menger')base.model=2;
     if(extended&&inputs&&slug.startsWith('milkdrop-'))base.milkAdjustments={wave_a:1,wave_scale:1.4};
     if(slug==='fabrica'||slug==='travessia')base.journey={...base.journey,travel:'hold'};
     if(activated){
      base.milkAdjustments={wave_a:.85,warp:1.2,echo_alpha:.45,rot:.022,zoom:1.025};
      fields.length=0;
      for(const [key,min,max] of [['wave_x',0,1],['wave_y',0,1],['wave_scale',0,3],['wave_smoothing',0,1],['cx',0,1],['cy',0,1],['warpscale',.1,12],['warpanimspeed',-4,4],['echo_zoom',.5,2]]){
       fields.push({key,name:'milk:'+key,min,max});
      }
     }else if(legacy){
      fields.length=0;
      for(const [key,min,max] of [['decay',0,.99],['zoom',.9,1.1],['rot',-.2,.2],['warp',0,2],['echo_zoom',.5,2],['echo_alpha',0,1],['wave_a',0,1],['wave_scale',0,3],['wave_smoothing',0,1],['gammaadj',0,3]]){
       fields.push({key,name:'milk:'+key,min,max});
      }
     }else if(!inputs&&slug.startsWith('milkdrop-'))for(const f of MilkDrop.controlRanges)fields.push({...f,name:'milk:'+f.key});
     if(slug==='relativistic-odyssey')fields.push(...look.fields.filter(f=>!['motion','light','saturation','hue','reactivity','diskPalette','visor','vignette','bloom','blur','grain','exposure','astigmatism','retention','flight','diskMusic','cockpit','spin','charge'].includes(f.name)));
     if(scene){
      Object.assign(base,scene[0]);
      for(let i=fields.length-1;i>=0;i--)if(!scene[1].split(' ').includes(fields[i].name))fields.splice(i,1);
     }
     async function render(params){
      let seed=1337;
      const old=Math.random;
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      try{return await renderPreview(key,params);}finally{Math.random=old;}
     }
     const diff=(a,b)=>{
      if(a.length!==b.length)throw Error('frame size');
      let count=0,total=0;
      for(let i=0;i<a.length;i+=4){
       const v=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
       total+=v;if(v)count++;
      }
      return [count,Math.round(total*1000/(a.length*.75))/1000];
     };
     if(variants){
      const cases=PresetSettings.cardVariants(key,true).map(({model,params})=>[String(model),params]);
      for(const f of sliders.filter(s=>s.labels))for(let value=f.min;value<=f.max;value++)cases.push([f.name+'='+value,{uniform:f.name,value}]);
      const tests={};
      for(const [id,params] of cases){
       try{
        const pixels=await render({...base,...params});
        let lit=0;
        for(let i=0;i<pixels.length;i+=4)if(pixels[i]+pixels[i+1]+pixels[i+2]>9)lit++;
        tests[id]=lit;
       }catch(e){tests[id]=e.message.slice(0,160);}
      }
      return {tests};
     }
     // Warm the same GPU programs and p5 drawing context before comparison.
     await render(base);
     const reference=await render(base);
     const tests={};
     for(const f of fields){
      const run=v=>render({...base,...(f.name==='metricModel'?{spin:v?.78:0,charge:v?.58:0}:f.name.startsWith('uniform:')?{uniform:f.name.slice(8),value:v}:
       f.name.startsWith('milk:')?{milkAdjustments:{...base.milkAdjustments,[f.key]:v}}:{[f.name]:v})});
      const low=await run(f.min),high=await run(f.max);
      const span=diff(low,high);
      // Cyclic parameters can have identical endpoints.
      tests[f.name]=span[0]?span:diff(low,reference);
     }
     return {repeat:diff(reference,await render(base)),tests};
    },{key,variants,slug,inputs,legacy,extended,activated,scene});
    console.log(JSON.stringify({slug,...result,errors:errors.splice(0)}));
   }catch(e){console.log(JSON.stringify({slug,error:e.message.slice(0,320),errors:errors.splice(0)}));}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
