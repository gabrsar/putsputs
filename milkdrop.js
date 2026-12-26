// The converter and renderer are only loaded when a MilkDrop preset is used.
const MilkDrop = (() => {
 const marker='// @putsputs-milkdrop-v1';
 const eelMarker='// @putsputs-milkdrop-eel-v1';
 let nativeRuntime,loadingNative;
 function loadNative(){
  return nativeRuntime?Promise.resolve(nativeRuntime):(loadingNative??=import('./lab/milkdrop-runtime.js')
   .then(runtime=>nativeRuntime=runtime).catch(error=>{loadingNative=undefined;throw error;}));
 }

 const pending=new Map();
 const excludedArchiveNames=new Set([
  'a bit storm effected by adamfx 2 shadowharlequin - bit storm (mashmasterfxrmx)ft martins - pendelum',
  'cope + flexi - colorful marble (ghost mix) - rand wave 1'
 ]);
 const includedInArchive=({name})=>!excludedArchiveNames.has(name.toLowerCase().trim().replace(/\s+/g,' '));
 // Variants change the geometry or feedback. Effects compose in the final pass.
 const look=(labels,changes,variants=2)=>({
  labels,changes,rows:[Array.from({length:variants},(_,index)=>index+1)]
 });
 const looks={
  'cauldron-painterly-2':look(['Redemoinho largo','Poça alongada','Pigmento granulado','Brilho difuso'],['swirl','stretch','grain','bloom']),
  'magellans-nebula':look(['Núcleo comprimido','Braços abertos','Poeira estelar','Luz difusa'],['oval','swirl','grain','bloom']),
  'acid-wiring':look(['Circuito ortogonal','Trama diagonal','Contornos neon','Degraus de cor'],['quadrant','diagonal','edges','poster']),
  'rewop':look(['Zoom respirado','Sem bordas','Câmera lenta','Vinheta','Desfoque progressivo'],['rewopZoom','rewopBorder','slow','vignette','progressive'],0),
  'smashing-fractals-acid-etching':look(['Gravura radial','Gravura em losango','Relevo gravado','Papel granulado'],['sector','diagonal','edges','grain']),
  'songflower-moss-posy':look(['Seis pétalas','Pétalas alongadas','Orvalho','Rastro de tinta'],['sector','stretch','bloom','trail']),
  'alien-fish-pond':look(['Peixes circulares','Peixes quadrados','Voronoi','Nuvens de cardumes'],['fishCircle','fishSquare','voronoi','clusters'],0),
  'bouncing-balls-double-mindblob-neon':look(['Órbitas cruzadas','Órbita oval','Contorno neon','Rastro longo'],['diagonal','ballOrbit','edges','trail']),
  'diamond-cutter-camille':look(['Corte diagonal','Corte radial','Reflexo original','Textura original','Relevo original','Bordas de vidro','Cor facetada','Halo'],['diagonal','sector','reflection','texture','relief','edges','poster','bloom']),
  'neon-mindblob-grafitti':look(['Nuvens cruzadas','Bolhas ovais','Contorno neon','Grão de tinta'],['diagonal','oval','edges','grain']),
  'swing-out-on-the-spiral':look(['Graves dominantes','Médios dominantes','Agudos dominantes','Rastro longo','Bordas de luz'],['bass','mid','treb','trail','edges'],3),
  'vector-exp-1':look(['Vetores diagonais','Malha radial','Contorno fino','Faixas de cor'],['diagonal','sector','edges','poster']),
  'sunflower-passion-enlightment-mix':look(['Coroa radial','Coroa oval','Pólen luminoso','Pétalas gravadas'],['sector','stretch','grain','edges']),
  'the-neverending-explosion-of-red-liquid-fire':look(['Explosão radial','Cinzas','Halo quente'],['sector','grain','bloom'],1),
  'what-is-the-matrix':look(['Jogo da Vida','Refração Möbius','Fluido azul','Rastro de onda'],['life','moebius','matrixFluid','matrixWave'],0),
  'sawtooth-grin-roam':look(['Dentes diagonais','Engrenagem radial','Cantos luminosos','Rastro longo'],['diagonal','sector','edges','trail'])
 };

 looks['diamond-cutter-camille'].defaults=4|8|16;
 looks.rewop.defaults=2;

 const coordinates={
  stretch:'lookPoint*vec2(.82,1.24)',
  diagonal:'mat2(.82,.57,-.57,.82)*lookPoint',
  quadrant:'abs(lookPoint)*1.65',
  swirl:'mat2(cos(2.2*lookRadius),sin(2.2*lookRadius),-sin(2.2*lookRadius),cos(2.2*lookRadius))*lookPoint',
  counter:'mat2(cos(3.4*lookRadius),-sin(3.4*lookRadius),sin(3.4*lookRadius),cos(3.4*lookRadius))*lookPoint',
  oval:'lookPoint*vec2(.89,1.13)',
  sector:'lookRadius*vec2(cos(lookSector),sin(lookSector))'
 };
 const filters={
  grain:'ret *= .86+.28*fract(sin(dot(floor(uv*texsize.xy),vec2(12.9898,78.233)))*43758.54);',
  bloom:'ret += .42*texture(sampler_blur1,uv).rgb;',
  edges:`ret += .95*abs(texture(sampler_main,uv+2.0*texsize.zw).rgb
    -texture(sampler_main,uv-2.0*texsize.zw).rgb);`,
  poster:'ret = floor(clamp(ret,0.,1.)*7.+.5)/7.;',
  vignette:'ret *= 1.-.86*smoothstep(.19,.69,length(uv-.5));',
  progressive:`float spread=smoothstep(.12,.68,length(uv-.5));
    ret=mix(ret,texture(sampler_blur1,uv).rgb,spread*.65);
    ret=mix(ret,texture(sampler_blur2,uv).rgb,spread*spread*.52);`,
  voronoi:`vec2 pond=uv*vec2(19.,12.);
    float nearest=2.,second=2.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 cell=floor(pond)+vec2(i,j);
      vec2 seed=.5+.37*sin(time*.23+vec2(1.,1.17)*dot(cell,vec2(27.13,71.79)));
      float d=length(cell+seed-pond);
      if(d<nearest){second=nearest;nearest=d;}else second=min(second,d);
    }
    ret+=vec3(.025,.18,.24)*exp(-22.*(second-nearest));`,
  clusters:`vec2 flow=uv*vec2(19.,12.);
    float cloud=sin(flow.x+cos(flow.y+time*.3))+sin(flow.y*.81-flow.x*.51-time*.22);
    ret+=vec3(.055,.13,.16)*smoothstep(.62,1.9,cloud);`
 };

 function finish(preset,geometry,output){
  if(!geometry&&!output.length)return;
  let comp=preset.comp||'shader_body { ret = texture(sampler_main, uv).rgb; }';
  if(geometry){
   const body=comp.indexOf('{',comp.indexOf('shader_body'))+1;
   const position=`vec2 lookPoint=uv-.5;
    float lookRadius=length(lookPoint);
    float lookSector=abs(mod(atan(lookPoint.y,lookPoint.x+.000001)+.523599,1.047198)-.523599);
    vec2 lookUV=1.-abs(1.-mod(.5+(${geometry}),2.));`;
   comp=comp.slice(0,body)+position+comp.slice(body).replace(/\buv\b/g,'lookUV');
  }
  const end=comp.lastIndexOf('}');
  preset.comp=comp.slice(0,end)+output.join('\n')+'\n'+comp.slice(end);
 }

 function applyLook(source,slug,changes){
  const preset=structuredClone(source);
  if(slug==='diamond-cutter-camille'){
   if(!changes.includes('reflection'))preset.comp=preset.comp.replace('pow (ret_4, vec3(0.5, 0.5, 0.5)) - (0.3 - ret2_2)','pow (ret_4, vec3(0.5))');
   if(!changes.includes('texture'))preset.comp=preset.comp.replaceAll('(dot (tmpvar_9, vec4(0.32, 0.49, 0.29, 0.0)) * 3.0)','1.0');
   if(!changes.includes('relief'))preset.comp=preset.comp.replaceAll('* 0.04','* 0.0');
  }
  const geometry=changes.find(change=>Object.hasOwn(coordinates,change));
  const output=changes.filter(change=>Object.hasOwn(filters,change)).map(change=>filters[change]);
  if(changes.includes('rewopZoom'))preset.frame_eqs_str+='a.zoom*=1.018+.016*Math.sin(a.time*.72);';
  if(changes.includes('rewopBorder'))preset.frame_eqs_str+='a.ob_size=0;a.ib_size=0;a.ob_a=0;a.ib_a=0;';
  if(changes.includes('ballOrbit'))preset.shapes.slice(0,2).forEach((shape,index)=>{
   const direction=index?-1:1;
   shape.frame_eqs_str+=`a.x=.5+.33*Math.cos(a.time*.77+${index*2.4});a.y=.5+${direction}*.22*Math.sin(a.time*.77+${index*2.4});`;
  });
  const band=changes.find(change=>['bass','mid','treb'].includes(change));
  if(band){
   for(const shader of ['warp','comp'])preset[shader]=preset[shader].replace(/\b(bass|mid|treb)(?:_att)?\b/g,
    name=>band+(name.endsWith('_att')?'_att':''));
   preset.frame_eqs_str=preset.frame_eqs_str.replace(/\ba\.(bass|mid|treb)(?:_att)?\b/g,
    name=>'a.'+band+(name.endsWith('_att')?'_att':''));
  }
  if(slug==='what-is-the-matrix'&&changes.length){
   const start=preset.comp.indexOf('  vec3 tmpvar_11;');
   // The lens changes coordinates. With no explicit layers it refracts
   // the composite instead of multiplying every channel by zero.
   const composite=changes.length===1&&changes[0]==='moebius';
   const life=composite||changes.includes('life')?'texture(sampler_pc_main,uv).r*vec3(.37,1.,.58)':'vec3(0.)';
   const fluid=composite||changes.includes('matrixFluid')?'texture(sampler_pc_main,uv).g*vec3(.13,.48,1.)':'vec3(0.)';
   const wave=composite||changes.includes('matrixWave')?'texture(sampler_pc_main,uv).b*vec3(.63,.41,1.)':'vec3(0.)';
   const lens=changes.includes('moebius')?'uv=moebius_1;':'';
   preset.comp=preset.comp.slice(0,start)+`vec2 matrixUV=${lens?'moebius_1':'uv'};
    ret=${[life,fluid,wave].join('+').replaceAll(',uv)',',matrixUV)')};}`;
  }
  if(changes.includes('trail')){
   if(preset.warp?.trim()){
    // A custom feedback shader bypasses Butterchurn's decay. Hold a fading
    // copy of the previous frame behind the moving pattern.
    const end=preset.warp.lastIndexOf('}');
    preset.warp=preset.warp.slice(0,end)+
     'ret=mix(ret,max(ret,.97*texture(sampler_main,uv_orig).rgb),.64);'+preset.warp.slice(end);
   }else{
    preset.baseVals.decay=Math.min(.996,(preset.baseVals.decay??.96)+.026);
    if(preset.frame_eqs_str)preset.frame_eqs_str+='a.decay=Math.min(.996,a.decay+.026);';
   }
  }
  if(slug==='alien-fish-pond'){
   const square=changes.includes('fishSquare'),circle=changes.includes('fishCircle');
   if(square||circle){
    const sides=square&&circle?'(Math.floor(a.instance/8)%2?4:32)':square?4:32;
    preset.shapes[3].frame_eqs_str+='a.sides='+sides+';';
   }
  }
  finish(preset,coordinates[geometry],output);
  return preset;
 }

 function drawLook(p,a,s,preset,slug){
  const model=a.presetParams?.model??looks[slug].defaults??0;
  const variants=s.milkdropLooks??=new Map();
  let variant=variants.get(model);
  if(!variant){
   const changes=looks[slug].changes.filter((_,index)=>model&(1<<index));
   variant={preset:applyLook(preset,slug,changes),speed:changes.includes('slow')?.42:1};
   variants.set(model,variant);
   if(variants.size>8)variants.delete(variants.keys().next().value);
  }
  draw(p,a,s,variant.preset,model,variant.speed);
 }

 function load(file,global){
  if(window[global])return Promise.resolve(window[global]);
  if(!pending.has(global)){
   pending.set(global,new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='./vendor/'+file;
    const fail=()=>{script.remove();reject(Error('Não foi possível carregar '+global+'.'));};
    script.onerror=fail;
    script.onload=()=>window[global]?resolve(window[global]):fail();
    document.head.append(script);
   }).catch(error=>{pending.delete(global);throw error;}));
  }
  return pending.get(global);
 }
 const isEel=code=>code?.split('\n',4).some(line=>line.trim()===eelMarker);
 const isPreset=code=>isEel(code)||code.split('\n',4).some(line=>line.trim()===marker);
 const ready=code=>isEel(code)?!!nativeRuntime:!!window.butterchurn;
 const preload=code=>isEel(code)?loadNative():load('butterchurn-2.6.7.min.js','butterchurn');
 const labCode=preset=>'// @putsputs-direct-webgl\n// @putsputs-blendable\n// @putsputs-native-host-v1\n'
  +eelMarker+'\nMilkDrop.draw(p,a,s,s.milkdropPreset??='+JSON.stringify(preset,null,2)+');\n';

 async function labDrafts(store){
  if(!Array.isArray(store?.projects))return [];
  const candidates=store.projects.filter(item=>typeof item?.id==='string'&&/^[a-f0-9-]{36}$/.test(item.id)
   &&typeof item.name==='string'&&item.history?.[0]?.pages);
  if(!candidates.length)return [];
  const {readPages}=await loadNative();
  return candidates.flatMap(({id,name,history:[revision]})=>{
   const {preset,errors}=readPages(revision.pages,revision.version);
   return errors.length?[]:[{id,name,preset}];
  });
 }
 async function importFile(file){
  if(file.size>1024*1024)throw Error('O preset MilkDrop excede 1 MB.');
  const bytes=await file.arrayBuffer();
  let text;
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
  catch{text=new TextDecoder('windows-1252').decode(bytes);}
  if(!/^\s*\[preset00\]\s*$/im.test(text))throw Error('Arquivo .milk inválido. Esperado: [preset00].');
  const converter=await load('milkdrop-preset-converter-0.1.2.min.js','milkdropPresetConverter');
  const preset=await converter.convertPreset(text);
  if(!preset?.baseVals)throw Error('Não foi possível converter o preset MilkDrop.');
  await preload();
  return '// @putsputs-direct-webgl\n// @putsputs-blendable\n// @putsputs-native-host-v1\n'
   +marker+'\nMilkDrop.draw(p,a,s,s.milkdropPreset??='+JSON.stringify(preset,null,2)+');\n';
 }
 // Pin both the directory tree and the downloads to the same projectM commit.
 const projectMRepo='projectM-visualizer/presets-cream-of-the-crop';
 const projectMCommit='0180df21f5e0bd39b9060cc5de420ed2f1f9e509';
 const archiveFiles=new Map();
 async function archiveCatalog(){
  try{
   const response=await fetch('https://api.github.com/repos/'+projectMRepo+'/git/trees/'+projectMCommit+'?recursive=1',
    {cache:'force-cache',signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error('GitHub '+response.status);
   const {tree,truncated}=await response.json();
   if(truncated||!Array.isArray(tree))throw Error('Catálogo do projectM incompleto.');
   const entries=tree.filter(item=>item.type==='blob'&&/\.milk$/i.test(item.path)).map(({path})=>{
    const parts=path.split('/'),name=parts.at(-1).slice(0,-5);
    const value='milkdrop:projectm:'+path;
    archiveFiles.set(value,'https://raw.githubusercontent.com/'+projectMRepo+'/'+projectMCommit+'/'+parts.map(encodeURIComponent).join('/'));
    return {value,name,text:parts.slice(0,-1).join('/'),milkdrop:true,archive:true};
   });
   const visible=entries.filter(includedInArchive);
   visible.sort((left,right)=>left.name.localeCompare(right.name));
   return {entries:visible,source:'projectM'};
  }catch(error){
   if(location.hostname!=='localhost')throw error;
   const response=await fetch('/__milkdrop__/catalog.json');
   if(!response.ok)throw error;
   const records=await response.json();
   const entries=records.map(record=>{
    const value='milkdrop:'+record.id;
    archiveFiles.set(value,'/__milkdrop__/'+record.id+'.milk');
    return {value,name:record.name,text:record.folder,milkdrop:true,archive:true};
   });
   return {entries:entries.filter(includedInArchive),source:'Cópia local'};
  }
 }
 async function archivePreset(value){
  const url=archiveFiles.get(value);
  if(!url)throw Error('Arquivo MilkDrop indisponível.');
  const response=await fetch(url,{cache:'force-cache',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Arquivo MilkDrop indisponível (HTTP '+response.status+').');
  return importFile(await response.blob());
 }
 function copySamples(target,samples,gain){
  if(!samples?.length){target.fill(128);return;}
  const stride=samples.length/target.length;
  for(let i=0;i<target.length;i++){
   const sample=samples[Math.floor(i*stride)]??0;
   target[i]=128+Math.round(Math.max(-1,Math.min(1,sample*gain))*127);
  }
 }
 // The JS and EEL runners return their frame in different ways. Apply
 // explicit user overrides after the equations, without editing their source.
 // Only explicit edits override an equation. Unedited values remain animated.
 const controlRanges=[
  ['dx','Deslocamento horizontal',-.08,.08,.001,'Move o quadro anterior para os lados. Cruze zero para inverter a direção.'],
  ['dy','Deslocamento vertical',-.08,.08,.001,'Desliza o rastro para cima ou para baixo a cada quadro.'],
  ['sx','Escala horizontal',.8,1.2,.001,'Estica ou comprime o rastro em torno do centro horizontal.'],
  ['sy','Escala vertical',.8,1.2,.001,'Estica ou comprime o rastro em torno do centro vertical.'],
  ['cx','Centro horizontal',0,1,.01,'Desloca o pivô da rotação e da escala para os lados.'],
  ['cy','Centro vertical',0,1,.01,'Desloca o pivô da rotação e da escala na vertical.'],
  ['warpscale','Tamanho das ondulações',.1,12,.01,'Altera o tamanho das curvas quando há distorção.'],
  ['warpanimspeed','Movimento da distorção',-4,4,.01,'Inverte ou acelera as ondulações do rastro. Requer distorção.'],
  ['wave_x','Posição horizontal da onda',0,1,.01,'Desloca o traço padrão nos modos de onda que usam posição horizontal.'],
  ['wave_y','Posição vertical da onda',0,1,.01,'Desloca o traço padrão nos modos de onda que usam posição vertical.']
 ].map(([key,label,min,max,step,hint])=>({key,label,min,max,step,hint}));
 // An offset is a signed change in the native unit, sampled after this
 // frame's equation. Store it under a separate key so old saves stay fixed.
 // Preserve hard edges for unit fractions, angles and positive divisors.
 // A feedback translation or speed may extend beyond its initial rail.
 const domains={
  dx:[-.5,.5,true,true],dy:[-.5,.5,true,true],cx:[-1,2,true,true],cy:[-1,2,true,true],
  sx:[.01,4,false,true],sy:[.01,4,false,true],warpscale:[.001,24,false,true],
  warpanimspeed:[-10,10,true,true],wave_x:[-1,2,true,true],wave_y:[-1,2,true,true],
  warp:[-8,8,true,true],wave_scale:[0,8,false,true],zoom:[.1,4,false,true],echo_zoom:[.1,4,false,true]
 };
 const limits=new Map(controlRanges.map(f=>[f.key,[f.min,f.max]]));
 for(const [key,bounds] of Object.entries({
  decay:[0,1],zoom:[.1,4],rot:[-Math.PI,Math.PI],warp:[-8,8],
  echo_zoom:[.1,4],echo_alpha:[0,1],echo_orient:[0,3],gammaadj:[0,5],
  wave_a:[0,1],wave_r:[0,1],wave_g:[0,1],wave_b:[0,1],wave_scale:[0,8],wave_smoothing:[0,1]
 }))limits.set(key,bounds);
 function domain(key,lo,hi){
  const [min,max,openMin=false,openMax=false]=domains[key]??limits.get(key);
  const suggested={min:lo,max:hi};
  if(min===lo&&max===hi&&hi-lo===1){suggested.min=.05;suggested.max=.95;}
  return {min,max,openMin,openMax,suggested,reason:openMin&&openMax?'':openMax?'Escala positiva.':min===0&&max===1?'Fração de 0 a 1.':'Limite do efeito.'};
 }
 for(const f of controlRanges)Object.assign(f,domain(f.key,f.min,f.max));
 for(const [key,[min,max,openMin,openMax]] of Object.entries(domains))
  limits.set(key,[openMin?-Infinity:min,openMax?Infinity:max]);
 function bounded(key,v){
  const [min,max]=limits.get(key);
  return Math.max(min,Math.min(max,key==='echo_orient'?Math.round(v):v));
 }
 function normalizeControls(values){
  const result={};
  for(const [id,v] of Object.entries(values??{})){
   if(!Number.isFinite(Math.fround(v))||!Number.isFinite(v))continue;
   const multiply=id.startsWith('factor:'),relative=multiply||id.startsWith('offset:'),key=relative?id.slice(7):id;
   if(!limits.has(key))continue;
   if(!relative)result[key]=bounded(key,v);
   else if(key!=='echo_orient'&&!Number.isFinite(values[key])){
    if(multiply&&Number.isFinite(values['offset:'+key]))continue;
    result[id]=v;
   }
  }
  return result;
 }
 function applyControls(frame,edits,computed){
  if(!edits)return;
  for(const id of Object.keys(edits)){
   const multiply=id.startsWith('factor:'),relative=multiply||id.startsWith('offset:'),key=relative?id.slice(7):id;
   if(!limits.has(key)||!Object.hasOwn(frame,key)||!Number.isFinite(edits[id]))continue;
   computed[key]=frame[key];
   if(relative){
    if(edits[id]===(multiply?1:0)||!Number.isFinite(frame[key]))continue;
    const result=multiply?frame[key]*edits[id]:frame[key]+edits[id];
    if(Number.isFinite(Math.fround(result)))frame[key]=bounded(key,result);
   }else frame[key]=bounded(key,edits[id]);
  }
 }
 // Apply momentary changes after any saved offsets, so moving equations
 // keep evolving under a held button. Never feed the pad into saved edits.
 function cueValue(key,current,action){
  if(!limits.has(key)||!Number.isFinite(current))return current;
  if(Number.isFinite(action?.delta))return bounded(key,current+action.delta);
  if(key==='rot'&&Number.isFinite(action?.invert))return bounded(key,Math.abs(current)<.0001?-action.invert:-current);
  return Number.isFinite(action)?bounded(key,action):current;
 }
 const liveControls=new WeakMap();
 function connectControls(render,params,preset){
  const runner=render.visualizer.renderer?.presetEquationRunner;
  if(!params||!runner?.runFrameEquations||render.controlsRunner===runner)return;
  render.controlsRunner=runner;
  const controls={computed:{},base:{...preset.baseVals},warpSource:preset.warp,customWarp:!!preset.warp?.trim(),customComp:!!preset.comp?.trim()};
  liveControls.set(params,controls);
  // A bundled look may scale a pair of pixel-equation inputs together.
  // The runner has already saved its frame variables and collision state.
  const scales=Object.entries(preset.putsScales??{}).filter(([,keys])=>
   Array.isArray(keys)&&keys.every(k=>/^q(?:[1-9]|[12][0-9]|3[0-2])$/.test(k)));
  const inputNames=names=>Array.isArray(names)
   ?names.filter(name=>typeof name==='string'&&/^[a-z][a-z0-9]*$/i.test(name)).map(name=>[name,'puts_'+name])
   :[];
  const pixelInputs=inputNames(preset.putsPixelInputs);
  const frameInputs=render.native?[]:inputNames(preset.putsFrameInputs);
  const bindInputs=(target,names)=>{
   for(const [name,key] of names){
    const value=render.sampledParams?.[name];
    if(Number.isFinite(value))target[key]=value;
   }
  };
  const evaluate=runner.runFrameEquations;
  runner.runFrameEquations=function(...args){
   // JS frame inputs arrive with the current globals. The runner's list of
   // persistent variables was established at init, with these inputs absent.
   if(frameInputs.length){
    args[0]={...args[0]};
    bindInputs(args[0],frameInputs);
   }
   const result=evaluate.apply(this,args),frame=result??this.mdVSFrame;
   if(frame){
    for(const [,key] of frameInputs)delete frame[key];
    if(scales.length)for(const [name,keys] of scales){
     const factor=render.sampledParams?.[name];
     if(!Number.isFinite(factor)||factor===1)continue;
     for(const key of keys)if(Number.isFinite(frame[key]))frame[key]*=factor;
    }
    // Pixel inputs only affect the rendered frame, after the state snapshot.
    bindInputs(frame,pixelInputs);
    controls.frame=frame;
    applyControls(frame,params.milkAdjustments,controls.computed);
    if(controls.cue){
     const {key,action}=controls.cue;
     frame[key]=cueValue(key,frame[key],action);
    }
   }
   return result;
  };
 }
 function draw(p,a,s,preset,variant,speed=1){
  // Only the bundled Butterchurn looks opt in. Imported and EEL presets
  // retain their own mesh settings. Preserve the feedback texture on changes.
  const mesh=!s.bundledMilkDrop?48:a.shaderTier===0?32:a.shaderTier===1?40:48;
  const scale=a.shaderScale??1;
  const width=Math.max(1,Math.round(p.width*scale)),height=Math.max(1,Math.round(p.height*scale));
  if(!s.milkdrop){
   const canvas=document.createElement('canvas');
   canvas.width=width;canvas.height=height;
   const native=typeof preset.init_eqs_eel==='string';
   const gl=native?null:canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,
    stencil:false,premultipliedAlpha:false});
   if(!native&&!gl)throw Error('MilkDrop requer WebGL 2.');
   const audioLevels=Object.fromEntries(['timeByteArray','timeByteArrayL','timeByteArrayR']
    .map(key=>[key,new Uint8Array(1024)]));
   let visualizer,loading,disposed=false;
   function release(){(gl??visualizer?.gl)?.getExtension('WEBGL_lose_context')?.loseContext();}
   s.dispose=()=>{
    disposed=true;canvas.remove();
    if(loading)void loading.then(release);else release();
   };
   try{
    const engine=native?nativeRuntime.butterchurn:(window.butterchurn.default??window.butterchurn);
    const options={width,height,pixelRatio:1,textureRatio:1};
    if(s.bundledMilkDrop&&!native){options.meshWidth=mesh;options.meshHeight=mesh*3/4;}
    visualizer=engine.createVisualizer(null,canvas,options);
    const render=s.milkdrop={canvas,visualizer,mesh,native,audioLevels,options:{audioLevels,elapsedTime:0},width,height,variant,ready:!native,error:null};
    const result=visualizer.loadPreset(preset,0);
    if(native)loading=Promise.resolve(result).then(()=>{if(!disposed)render.ready=true;})
      .catch(error=>{if(!disposed)render.error=error;});
   }catch(error){s.dispose();throw error;}
  }
  const render=s.milkdrop;
  if(render.error)throw render.error;
  if(!render.ready)return;
  if(variant!==undefined&&render.variant!==variant){render.visualizer.loadPreset(preset,.3);render.variant=variant;}
  if(width!==render.width||height!==render.height){
   render.canvas.width=width;render.canvas.height=height;
   render.visualizer.setRendererSize(width,height);
   render.width=width;render.height=height;
  }
  if(!render.native&&mesh!==render.mesh&&render.visualizer.setInternalMeshSize){
   render.visualizer.setInternalMeshSize(mesh,mesh*3/4);
   render.mesh=mesh;
  }
  const {audioLevels}=render;
  const left=a.stereo?.left?.waveform??a.waveform;
  const right=a.stereo?.right?.waveform??a.waveform;
  // Keep the feedback clock advancing between new analyser packets.
  const gain=a.presetParams?.milkInput??1;
  if(a.analysisSequence==null||render.sequence!==a.analysisSequence||render.inputGain!==gain){
   render.inputGain=gain;
   render.sequence=a.analysisSequence;
   copySamples(audioLevels.timeByteArray,a.waveform,gain);
   if(left===a.waveform)audioLevels.timeByteArrayL.set(audioLevels.timeByteArray);
   else copySamples(audioLevels.timeByteArrayL,left,gain);
   if(right===a.waveform)audioLevels.timeByteArrayR.set(audioLevels.timeByteArray);
   else copySamples(audioLevels.timeByteArrayR,right,gain);
  }
  render.options.elapsedTime=Math.max(.001,(a.dt||1/60)*speed);
  // The inspector follows the authored parameters, including while a
  // modulated input gain supplies a separate sampled frame to the renderer.
  render.sampledParams=a.presetParams;
  connectControls(render,globalThis.PresetDetails?.originalValues?.get(a.presetParams)??a.presetParams,preset);
  render.visualizer.render(render.options);
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(render.canvas);
  else p.drawingContext.drawImage(render.canvas,0,0,p.width,p.height);
 }
 return {liveControls,controlRanges,domain,normalizeControls,applyControls,cueValue,isPreset,ready,preload,labCode,labDrafts,importFile,archiveCatalog,archivePreset,draw,drawLook,looks,finish};
})();
