// The converter and renderer are only loaded when a MilkDrop preset is used.
const MilkDrop = (() => {
 const marker='// @putsputs-milkdrop-v1';
 const pending=new Map();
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
 const isPreset=code=>code.split('\n',4).some(line=>line.trim()===marker);
 const ready=()=>!!window.butterchurn;
 const preload=()=>load('butterchurn-2.6.7.min.js','butterchurn');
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
   entries.sort((left,right)=>left.name.localeCompare(right.name));
   return {entries,source:'projectM'};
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
   return {entries,source:'Cópia local'};
  }
 }
 async function archivePreset(value){
  const url=archiveFiles.get(value);
  if(!url)throw Error('Arquivo MilkDrop indisponível.');
  const response=await fetch(url,{cache:'force-cache',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Arquivo MilkDrop indisponível (HTTP '+response.status+').');
  return importFile(await response.blob());
 }
 function copySamples(target,samples){
  for(let i=0;i<target.length;i++){
   const sample=samples?.[Math.floor(i*samples.length/target.length)]??0;
   target[i]=128+Math.round(Math.max(-1,Math.min(1,sample))*127);
  }
 }
 function draw(p,a,s,preset,variant){
  const scale=a.shaderScale??1;
  const width=Math.max(1,Math.round(p.width*scale)),height=Math.max(1,Math.round(p.height*scale));
  if(!s.milkdrop){
   const canvas=document.createElement('canvas');
   canvas.width=width;canvas.height=height;
   const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,
    stencil:false,premultipliedAlpha:false});
   if(!gl)throw Error('MilkDrop requer WebGL 2.');
   s.dispose=()=>{canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();};
   try{
    const engine=window.butterchurn.default??window.butterchurn;
    const visualizer=engine.createVisualizer(null,canvas,{width,height,pixelRatio:1,textureRatio:1});
    visualizer.loadPreset(preset,0);
    const audioLevels=Object.fromEntries(['timeByteArray','timeByteArrayL','timeByteArrayR']
     .map(key=>[key,new Uint8Array(1024)]));
    s.milkdrop={canvas,visualizer,audioLevels,width,height,variant};
   }catch(error){s.dispose();throw error;}
  }
  const render=s.milkdrop;
  if(variant!==undefined&&render.variant!==variant){render.visualizer.loadPreset(preset,.3);render.variant=variant;}
  if(width!==render.width||height!==render.height){
   render.canvas.width=width;render.canvas.height=height;
   render.visualizer.setRendererSize(width,height);
   render.width=width;render.height=height;
  }
  const {audioLevels}=render;
  const left=a.stereo?.left?.waveform??a.waveform;
  const right=a.stereo?.right?.waveform??a.waveform;
  copySamples(audioLevels.timeByteArray,a.waveform);
  copySamples(audioLevels.timeByteArrayL,left);
  copySamples(audioLevels.timeByteArrayR,right);
  render.visualizer.render({audioLevels,elapsedTime:Math.max(.001,a.dt||1/60)});
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(render.canvas);
  else p.drawingContext.drawImage(render.canvas,0,0,p.width,p.height);
 }
 return {isPreset,ready,preload,importFile,archiveCatalog,archivePreset,draw};
})();
