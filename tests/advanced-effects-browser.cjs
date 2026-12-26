// Run in isolated Chrome against ./dev.sh. JSONL can be resumed by passing slugs.
const fs=require('node:fs');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
const args=process.argv.slice(2),variants=args.includes('--variants'),milk=args.includes('--milk');
// --original tests the preset's built-in controls as well as GLSL sliders.
// Global look filters and timing belong to the stage, outside the raw canvas.
const original=args.includes('--original'),shared=args.includes('--shared');
const compare=args.includes('--compare'),filters=args.includes('--filters'),choices=args.includes('--choices');
const count=args.find(x=>x.startsWith('--frames='));
const frames=Number(count?.slice(9));
const seedValue=Number(args.find(x=>x.startsWith('--seed='))?.slice(7)??1337);
if(!Number.isSafeInteger(seedValue)||seedValue<0||seedValue>0xffffffff)throw Error('Invalid seed');
if(count&&(!Number.isInteger(frames)||frames<1||frames>600))throw Error('Invalid frame count');
const inputs=args.includes('--inputs'),legacy=args.includes('--legacy');
const extended=args.includes('--extended'),activated=args.includes('--activated');
const scenes={
 // 1.6x at 70 ms per frame reaches a broken door and then the first turrets.
 gate:[{flightPace:1.6},'flightPace',14],
 turret:[{flightPace:1.6},'flightPace',242],
 arches:[{},'uniform:floorSpill',24],
 orbit:[{},'orbitSweep orbitPeriod',32],
 vortices:[{},'vortexGain vortexOpening vortexQ16Gain vortexQ18Gain',52],
 opal:[{model:2},'uniform:opalSpectralGain uniform:ringDensity uniform:ringSpeed uniform:ringProfile uniform:ringTwist uniform:ringFloor uniform:ringResponse uniform:ringTintR uniform:ringTintG uniform:ringTintB uniform:ringBin uniform:ringFadeStart uniform:ringFadeSpan uniform:ringOctaves',24],
 trace:[{model:0},'scopeGain',22],
 folds:[{},'wingSurge',182],
 mesh:[{},'terrainCool waveLight nodeLight',121],
 print:[{model:0,shot:1,zoom:1.65,macro:1.3,still:1,tubeInspect:1,tubeMagnify:1.6,tubeCamera:1,tubeRoute:1,tubeFocus:2},'inkSpread tubeInkSpread',8],
 meter:[{shot:2,activity:1},'inkSpread blur pan',2],
 wings:[{},'silkTwistSpan silkTwistSpeed silkWobble silkRollAmplitude silkRollCycles silkRollSpeed silkSway silkSwaySpeed silkRipple silkRippleSpeed wingStrands wingStretch wingTwist wingBass wingTreble wingSurge wingLight wingPersistence wingEcho wingNeon wingStreak wingAngle wingRadius wingSplit wingExposure waveLight nodeLight terrainCool',163],
 glitter:[{},'releaseSweep releaseLight glitterSpeed glitterFreedom glitterRadius glitterLight glitterGold sparkDensity sparkSpeed sparkLight sparkAccent',198],
 transition:[{shot:4},'pan blur',2],
 macro:[{model:2,tubeCamera:1,tubeRoute:1,tubeFocus:0},'tubeAperture tubeInkSpread',16],
 simulation:[{model:4,magnetism:1,jets:1,diskMusic:1,flight:3,quality:3},'detail strands shake syncEcho',32],
 matter:[{},'matterBass matterSpark',255],
 wave:[{model:8,milkAdjustments:{wave_a:1,wave_scale:1.7,wave_y:.5}},'milk:wave_a milk:wave_scale milk:wave_smoothing milk:wave_color milk:wave_x milk:wave_y',32],
 fault:[{model:32,tubeLoose:1,tubeProfile:3},'tubeFault',23],
 belt:[{model:3,flight:2,quality:3},'rocks',14],
 star:[{},'echo',8],
 lamp:[{saturnTrip:1,craftCamera:0,headlight:1,ship:1,vehicle:2},'headlight',15],
 scan:[{saturnTrip:1,vehicle:2,craftCamera:1,visor:0,ringDrive:0,ringSpeed:9,ship:0,musicMode:1,scans:1},'scans scanStyle',8],
 deep:[{saturnTrip:1,vehicle:2,craftCamera:1,visor:0,ringDrive:0,ringSpeed:9,ship:0,musicMode:1,scans:1},'deepRate',148],
 target:[{saturnTrip:0,route:4,visor:2,flightStyle:2,lensZoom:.9},'targets',3],
 warp:[{saturnTrip:0,route:0,visor:2,flightStyle:2},'warp',2],
 ocean:[{model:10},'mountains waves oceanDistance',12],
 cabin:[{model:12,cockpit:2,visor:1,hudMode:4},'hudLight projectionLevel glass',12],
 dive:[{model:9,flightPath:6,flight:4},'fallDuration holdEnd',76],
 ship:[{model:10},'ship',16],
 plasma:[{model:4,magnetism:1,jets:1,diskMusic:1,flight:3},'plasmaResponse shake echo syncEcho explosions strands detail adaptation',24],
 close:[{model:2,magnetism:1,jets:1,diskMusic:1,flight:4,quality:3},'shake echo syncEcho explosions strands detail adaptation',38],
 skim:[{model:8,flight:4,visor:1},'alertPulse gForce',49],
 burst:[{model:2,rocks:0,flight:1},'explosions',18],
 budget:[{model:0,quality:0},'adaptive',21],
 azure:[{model:32,tubeCamera:1,tubeRoute:1},'tubeMagnify tubeShot tubeControls tubeFocus tubeGlassBlur tubeFace tubeMesh tubeColor',24],
 attack:[{model:32,tubeWave:.8,tubeBurst:.8},'tubeVibration tubeBurst tubeWave tubeFX',17],
 curves:[{model:8},'delay',28],
 scope:[{shot:4},'trail',24],
 cut:[{shot:4,pan:250},'blur',2],
 garden:[{'uniform:Cenario':1,'uniform:Filtro':2},'uniform:Arvores uniform:Intensidade',12],
 hilbert:[{model:64},'delay hilbertJitter',48],
 manual:[{model:2,tubeCamera:1,tubeRoute:1,tubeFocus:4,tubeMagnify:2,tubeAperture:2,shot:2,macro:1.6,focalPlane:4,aperture:2},'focusDistance tubeFocusDistance',18],
 duet:[{'uniform:Fontes':1},'uniform:ganho',12],
 chladni:[{'uniform:Escuta':2,'uniform:Camera':2},'uniform:Sintonia uniform:Ampliacao',20],
 rings:[{saturnTrip:1,vehicle:2,craftCamera:1,visor:2,ringDrive:0,ship:1},'ringSpeed ringDrive vehicle craftCamera cameraShield visor headlight units ship scans targets density fragments iceDust iceFog rockDetail scanStyle deepRate',28],
 cassini:[{saturnTrip:2,cassiniScene:3,saturnNotes:2},'cassiniScene saturnRaw saturnNotes',28],
 expedition:[{saturnTrip:0,route:1},'route',30],
 tour:[{model:32,tubeCamera:1,tubeShot:4},'tubeRoute',74],
 disk:[{model:2,flight:4,visor:1,hudMode:4,diskMusic:1,quality:3},'diskMusic diskPalette astigmatism blur retention visor',20],
 sky:[{},'meteorTrail phaseRate spacingScale blurStrength',15]
};
// A manifest maps preset IDs to field IDs needing a second sampling pass.
const file=args.find(x=>x.startsWith('--targets='))?.slice(10);
const targets=file?JSON.parse(fs.readFileSync(file,'utf8')):null;
const pulse=args.includes('--pulse');
const conditioned=args.includes('--conditioned');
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
    .replace('thumbWidth=192,thumbHeight=108,thumbDensity=2',sceneName==='print'?'thumbWidth=3840,thumbHeight=2160,thumbDensity=1':'$&')
    .replace("return p.canvas.toDataURL('image/webp',.79);","return Object.assign(p.drawingContext.getImageData(0,0,p.canvas.width,p.canvas.height).data,{width:p.canvas.width});")
    .replace('if(params?.uniform)shader.set', `if(shader)for(const f of shader.sliders){
      const n='uniform:'+f.name;
      if(params?.[n]!=null)shader.set(f,params[n]);
     }
     if(params?.uniform)shader.set`)
    .replace('let limit=frames;',frames?'let limit='+frames+';':scene?'let limit='+scene[2]+';':extended?'let limit=value.endsWith("shader-warp-stars.js")?16:72;':'let limit=frames;')
    .replace('if(i===0||i%4===3)',isolated?'if(false)':'if(i===0)')
    .replace("const input=typeof a==='undefined'?{}:a;",isolated?'const input={};':"$&")
    .replace('frame.presetParams=params;',`frame.presetParams=params;
     frame.energy=(lo,hi)=>lo<250?frame.bass:lo<4000?frame.mid:frame.treble;
     if(${!!scene}){
      frame.energy=(lo)=>i%4===0?.91:i%4===1?.51:.012;
      if(value.endsWith('relativistic-odyssey.js')){frame.dt=.25;frame.shaderScale=${sceneName==='budget'?7:2};}
      if(value.endsWith('shader-nebula-drift.js'))Object.assign(frame.mouse,{inside:true,clicked:i===3});
      if(value.endsWith('moire-fluid.js'))frame.dt=.05;
      if(value.endsWith('terrain-history.js'))for(const band of Object.values(frame.groups))band.db=i===8?-1:-88;
     }
     if(${shared}){
      // The preview sampler reuses its frame object, so reset the source clock.
      frame.analysisDt=1/previewFps;
      frame.time*=params.motion;frame.dt=frame.analysisDt*params.motion;
      // The quay only advances once the signal crosses the silence gate.
      // Let one end of the response range cross it instead of saturating both.
      const gain=params.reactivity*(value.endsWith('cais-de-uma-lasca.js') ? .075 : 1);
      for(const key of ['bass','mid','treble','level'])frame[key]*=gain;
      for(const series of [frame.spectrum,frame.waveform])for(let k=0;k<series.length;k++)series[k]*=gain;
      for(const g of Object.values(frame.groups)){
       g.level*=gain;g.energy*=gain;g.db+=20*Math.log10(gain);g.magnitude*=gain;
      }
     }
     if(${compare}&&value.endsWith('milkdrop-what-is-the-matrix.js')){
      // A smooth sine barely exercises the waveform smoothing coefficient.
      for(let j=0;j<frame.waveform.length;j++)frame.waveform[j]+=.35*Math.sin(j*2.17+i);
     }
     if(${compare}&&value.endsWith('milkdrop-tokamak-witchery.js')){
      // A steady waveform normalizes all three relative bands to the same
      // value. Vary the spectral balance between successive input packets.
      for(let j=0;j<frame.waveform.length;j++)frame.waveform[j]*=Math.sin(j*(i%7===0?.7:.06));
     }
     if(${compare}&&value.endsWith('science-chladni.frag')){
      frame.spectrum.fill(0);
      frame.spectrum[8]=i<5?.85:.28;
      frame.spectrum[43]=i<5?.15:.95;
     }
     if(${compare}&&value.endsWith('shader-space-grid.frag')){
      frame.stereo={available:true,left:{spectrum:Uint8Array.from(frame.spectrum,x=>x*255)},right:{spectrum:Uint8Array.from(frame.spectrum,x=>x*35)}};
     }
     frame.reducedMotion=false;frame.visualHistory=[];frame.introHeat=undefined;
     if(${pulse}){
      // Include a full attack followed by near silence and stereo imbalance.
      const loud=i%12<5,gain=loud?.95:.02;
      frame.bass=frame.mid=frame.treble=frame.level=gain;
      for(let bin=0;bin<frame.spectrum.length;bin++)frame.spectrum[bin]=gain*(.5+.49*Math.sin(bin*.271+i));
      frame.stereo={available:true,left:{energy:.1,spectrum:new Uint8Array(1024).fill(25)},right:{energy:.9,spectrum:new Uint8Array(1024).fill(220)}};
      for(const band of Object.values(frame.groups)){band.level=band.energy=gain;band.db=loud?-6:-75;band.hit=i%12===0;}
      if(value.endsWith('frequencia-materia.js'))frame.reducedMotion=true;
      if(value.endsWith('.frag'))frame.time+=13;
     }
     frame.visualLevel=db=>Math.min(1,Math.max(0,(db+80)/55));
     if(value.endsWith('terrain-history.js')&&i===0){
      state.nextMeteor=0;state.nextFireMeteor=0;state.boomPrevious=0;state.boomFloor=0;
     }
     if(value.endsWith('shader-saturn.js')&&${!!scene}){
      frame.time=i*(params.saturnTrip===2?.69:.36);
     }else if(value.endsWith('shader-saturn.js')&&params.saturnTrip===0)frame.time=i*.36;
     if(value.endsWith('fabrica.js')&&i===1&&state.works)state.works.day=.28;
     if(value.endsWith('shader-warp-stars.js')&&i===12)for(const band of Object.values(frame.groups)){band.hit=true;band.level=1;}
     if(i%12>=8){frame.spectrum.fill(.001);frame.level=.001;}
     if(i>12&&i%12===4){frame.spectrum.fill(.94);frame.bass=.95;frame.mid=.8;frame.treble=.7;frame.level=.9;}
     frame.rhythm={energy:.54,energyTrend:.2,beatPulse:i%4===0?1:0,onset:i%4===0?.9:0,confidence:.95,bpm:120};
     if(${compare}&&value.endsWith('shader-aperture-run.js')){
      frame.mouse.clicked=i<50;
      if(${['gate','turret'].includes(sceneName)})frame.dt=.07;
     }
     if(value.endsWith('shader-saturn.js')){
      const mode='${sceneName}';
      if(mode==='scan'||mode==='deep'){
       const hit=i%10===0, strong=i===60||i===140;
       frame.groups={};frame.dt=frame.analysisDt=.12;frame.time=i*.12;
       frame.bass=hit?(strong||mode==='scan'?1:.22):0;
       frame.mid=frame.treble=hit?(strong||mode==='scan'?.85:.1):0;
       frame.rhythm.beatPulse=frame.rhythm.onset=hit?1:0;
      }
      if(mode==='target')frame.time=i===0?0:i===1?68:70;
      if(mode==='warp')frame.time=i?1708.5:0;
     }
    `);
  await page.addScriptTag({content:source});
  const entries=await page.evaluate(()=>presetLibrary.entries({includeMerged:true}).map(e=>e.value));
  for(const key of entries){
   const slug=key.replace(/^file:(presets\/)?/,'').replace(/\.(js|frag)$/,'');
   if((targets&&!targets[slug])||(only.length&&!only.includes(slug)))continue;
   if(!variants&&!shared&&!filters&&milk!==slug.startsWith('milkdrop-'))continue;
   try{
    const result=await page.evaluate(async({key,variants,slug,inputs,legacy,extended,activated,scene,original,shared,compare,filters,choices,seedValue,conditioned,target,pulse})=>{
     const code=await presetLibrary.getCode(key);
     const sliders=ShaderStudio.isShader(code)?ShaderStudio.parameters(code):[];
     const look=PresetSettings.bind(key,{sliders});
     const fields=look.fields.filter(f=>shared?['motion','reactivity'].includes(f.name):original?!f.detail&&!['motion','light','saturation','hue','reactivity'].includes(f.name):f.detail);
     const base={...look.values};
     if(conditioned)for(let j=fields.length-1;j>=0;j--){
      if(!PutsPerformance.conditionFor(slug,fields[j].name))fields.splice(j,1);
     }
     if(slug==='shader-storm')base.model|=256;
     if(slug==='retro-scope')base.model=extended?0:16;
     if(slug==='wireframe-orbital')base.model=2048;
     if(slug==='psychedelic-liquid')base.model=2;
     if(slug==='analog-rhythm')base.shot=5;
     if(slug==='vfd')base.model=extended?18:1;
     if(slug==='vfd'&&shared)base.tubeCamera=1;
     if(extended&&slug==='mandelbrot-dive')base.model=1;
     if(extended&&slug==='shader-saturn')Object.assign(base,{saturnTrip:0,route:4});
     if(extended&&slug==='shader-menger')base.model=2;
     if(extended&&filters){
      if(slug==='zen-string-spiral')base.model|=4194304;
      if(slug==='motion-study-02')base['uniform:Arranjo']=1;
      if(slug==='spectral-wow'||slug==='milkdrop-thumb-drum')base.model=1;
     }
     if(extended&&(inputs||shared)&&slug.startsWith('milkdrop-'))base.milkAdjustments={wave_a:1,wave_scale:1.4};
     if(slug==='fabrica'||slug==='travessia')base.journey={...base.journey,travel:'hold'};
     if(activated){
      base.milkAdjustments={wave_a:.85,warp:1.2,echo_alpha:.45,rot:.022,zoom:1.025};
      fields.length=0;
      for(const [key,min,max] of [['wave_x',0,1],['wave_y',0,1],['wave_scale',0,3],['wave_smoothing',0,1],['cx',0,1],['cy',0,1],['warpscale',.1,12],['warpanimspeed',-4,4],['echo_zoom',.5,2],['wave_color',0,1],['echo_orient',0,3]]){
       fields.push({key,name:'milk:'+key,min,max});
      }
     }else if(legacy){
      fields.length=0;
      for(const [key,min,max] of [['decay',0,.99],['zoom',.9,1.1],['rot',-.2,.2],['warp',0,2],['echo_zoom',.5,2],['echo_alpha',0,1],['wave_a',0,1],['wave_scale',0,3],['wave_smoothing',0,1],['gammaadj',0,3]]){
       fields.push({key,name:'milk:'+key,min,max});
      }
     }else if(!shared&&!inputs&&slug.startsWith('milkdrop-'))for(const f of MilkDrop.controlRanges)fields.push({...f,name:'milk:'+f.key});
     if(!original&&!shared&&slug==='relativistic-odyssey')fields.push(...look.fields.filter(f=>!['motion','light','saturation','hue','reactivity','diskPalette','visor','vignette','bloom','blur','grain','exposure','astigmatism','retention','flight','diskMusic','cockpit','spin','charge'].includes(f.name)));
     if(scene){
      Object.assign(base,scene[0]);
      for(let i=fields.length-1;i>=0;i--)if(!scene[1].split(' ').includes(fields[i].name))fields.splice(i,1);
     }
     if(target)for(let j=fields.length-1;j>=0;j--)if(!target.includes(fields[j].name))fields.splice(j,1);
     if(pulse&&slug==='embroidery-hoop')base.stitchMode=1;
     async function render(params){
      let seed=seedValue;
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
     if(filters){
      // Compare all three stage filters on the exact same frame, without
      // motion, feedback or the next analyser packet contaminating the result.
      const pixels=await render(base);
      const w=pixels.width,h=pixels.length/(w*4);
      const src=new OffscreenCanvas(w,h),dst=new OffscreenCanvas(w,h).getContext('2d');
      src.getContext('2d').putImageData(new ImageData(pixels,w,h),0,0);
      const tests={};
      for(const [name,filter] of Object.entries({light:'brightness(.63)',saturation:'saturate(.5)',hue:'hue-rotate(85deg)'})){
       dst.filter=filter;
       dst.drawImage(src,0,0);
       tests[name]=diff(pixels,dst.getImageData(0,0,w,h).data);
      }
      return {tests};
     }
     if(variants||choices){
      const cases=[];
      if(choices){
       for(const f of look.fields.filter(f=>f.options&&!f.name.startsWith('uniform:')&&(!scene||scene[1].split(' ').includes(f.name)))){
        for(let v=f.min;v<=f.max;v++)cases.push([f.name+'='+v,f.name==='metricModel'?
         {metricModel:v,spin:[0,0,.93,0,.78][v],charge:[0,0,0,.88,.58][v]}:{[f.name]:v}]);
       }
      }else{
       for(const {model,params} of PresetSettings.cardVariants(key,true))cases.push([String(model),params]);
       for(const f of sliders.filter(s=>s.labels))for(let value=f.min;value<=f.max;value++)cases.push([f.name+'='+value,{uniform:f.name,value}]);
      }
      const tests={},duplicates=[],seen=new Map();
      for(const [id,params] of cases){
       try{
        const pixels=await render({...base,...params});
        let lit=0;
        for(let i=0;i<pixels.length;i+=4)if(pixels[i]+pixels[i+1]+pixels[i+2]>9)lit++;
        tests[id]=lit;
        if(compare){
         const family=id.includes('=')?id.split('=')[0]:'model';
         let hash=2166136261;
         for(const v of new Uint32Array(pixels.buffer))hash=Math.imul(hash^v,16777619);
         const token=family+'/'+hash;
         if(seen.has(token))duplicates.push([seen.get(token),id]);
         else seen.set(token,id);
        }
       }catch(e){tests[id]=e.message.slice(0,160);}
      }
      return compare?{tests,duplicates}:{tests};
     }
     if(!fields.length)return {tests:{}};
     // Warm the same GPU programs and p5 drawing context before comparison.
     await render(base);
     const reference=await render(base);
     const tests={};
     for(const f of fields){
      const mode=slug==='shader-fire'?[0,64,128].find(model=>PresetDetails.visible(slug,f.name,{model})):undefined;
      let active=mode?{...base,model:mode}:base;
      const condition=PutsPerformance.conditionFor(slug,f.name);
      if(condition&&!PutsPerformance.visible(slug,f.name,active)){
       active={...active};
       for(const [key,value] of Object.entries(condition)){
        if(key==='exceptModel'){if(active.model===value)active.model=0;}
        else if(key==='mask'||key==='requires')active.model|=value&-value;
        else if(key==='without')active.model&=~value;
        else if(key==='models')active.model=value[0];
        else active[key]=Array.isArray(value)?value.at(-1):value;
       }
      }
      if(slug==='embroidery-hoop'&&condition)active={...active,stitchMode:active.model};
      if(pulse&&slug==='cosmic-pop')active={...active,'uniform:comicPaperSpeed':(f.name.includes('Peach')?1.2:f.name.includes('Pink')?2.2:3.2)/14};
      const run=v=>render({...active,...(f.name==='metricModel'?{spin:v?.78:0,charge:v?.58:0}:f.name.startsWith('uniform:')?{uniform:f.name.slice(8),value:v}:
       f.key==='wave_color'?{milkAdjustments:{...base.milkAdjustments,wave_r:v,wave_g:1-v,wave_b:.2}}:
       f.factory?{factory:{...base.factory,[f.name]:v}}:f.name.startsWith('milk:')?{milkAdjustments:{...base.milkAdjustments,[f.key]:v}}:{[f.name]:v})});
      const low=await run(f.min),high=await run(f.max);
      const span=diff(low,high);
      // Cyclic parameters can have identical endpoints.
      const fromDefault=diff(low,active!==base?await render(active):reference);
      tests[f.name]=span[1]>fromDefault[1]||span[1]===fromDefault[1]&&span[0]>fromDefault[0]?span:fromDefault;
     }
     return {repeat:diff(reference,await render(base)),tests};
    },{key,variants,slug,inputs,legacy,extended,activated,scene,original,shared,compare,filters,choices,seedValue,conditioned,target:targets?.[slug],pulse});
    // At the end of Odyssey's fall, 'holdEnd' intentionally holds a black frame.
    if(errors.length||Object.entries(result.tests).some(([key,v])=>typeof v==='string'||
     v===0&&!(slug==='relativistic-odyssey'&&key==='holdEnd=1'&&sceneName==='dive')))process.exitCode=1;
    console.log(JSON.stringify({slug,...result,errors:errors.splice(0)}));
   }catch(e){console.log(JSON.stringify({slug,error:e.message.slice(0,320),errors:errors.splice(0)}));process.exitCode=1;}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
