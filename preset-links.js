// Only known bundled identifiers enter links; URL data never becomes executable code.
(() => {
 const $=id=>document.getElementById(id);
 const byKey=new Map(),byValue=new Map();
 for(const entry of window.presetLibrary.entries({includeMerged:true})){
  const lab=entry.value.startsWith('lab-published:');
  if(!lab&&!entry.value.startsWith('file:'))continue;
  const key=lab?'lab-'+entry.value.slice('lab-published:'.length)
   :entry.value==='file:visual.js'?'visual':entry.value.replace(/^file:presets\//,'').replace(/\.(?:js|frag)$/,'');
  byKey.set(key,entry.value);byValue.set(entry.value,key);
 }
 byKey.set('zen-line-studies',byKey.get('zen-string-spiral'));
 byKey.set('fractal-mandelbrot',byKey.get('fractal-julia'));
 byKey.set('kaleido-petals',byKey.get('kaleido-liquid'));
 byKey.set('shader-laser-direct',byKey.get('shader-laser'));
 byKey.set('shader-tunnel',byKey.get('shader-aperture-run'));
 byKey.set('handdrawn-rhythm',byKey.get('handdrawn-garden'));
 for(const shape of ['sphere','torus','cube'])byKey.set('wireframe-'+shape,byKey.get('wireframe-orbital'));
 const oldMoGraph=["mograph-recursive-array","mograph-cubic-ocean","mograph-helical-machine","mograph-radial-bloom","mograph-kinetic-lattice","mograph-infinite-corridor","mograph-morphing-swarm","mograph-mechanical-mandala"];
 for(const name of oldMoGraph)byKey.set(name,byKey.get('mograph'));
 const tubes=window.PutsVFD?.models??[];
 if(byKey.has('vfd'))for(const id of tubes)byKey.set('vfd-'+id,byKey.get('vfd'));
 const settings=['visual-speed','visual-brightness','render-quality','preset-seed'];
 const buttons=[$('share-current'),$('share-visual')].filter(Boolean);
 let current=null,resetTimer;
 const readKey=()=>new URL(location.href).searchParams.get('preset');
 const read=()=>byKey.get(readKey())||null;
 const legacyLook=()=>{
  const key=readKey(),model=new URL(location.href).searchParams.get('fractal-model');
  const tube=tubes.indexOf(key==='vfd'?new URL(location.href).searchParams.get('vfd-model'):key?.startsWith('vfd-')?key.slice(4):null);
  if(tube>=0)return tube;
  if(key==='relativistic-odyssey'){
   const journey=new URL(location.href).searchParams.get('odyssey-model');
   if(/^[0-8]$/.test(journey))return Number(journey);
  }
  if(oldMoGraph.includes(key)){
   const index=oldMoGraph.indexOf(key);
   return index===0?0:1<<(index+4);
  }
  if(key==='mograph'){
   const raw=new URL(location.href).searchParams.get('mog-model'),value=Number(raw);
   if(/^(0|[1-9]\d{0,5})$/.test(raw)&&value<524288&&[4064|262144,14,12288,49152].every(mask=>{
    const group=value&mask;return !(group&(group-1));
   }))return value;
  }
  if(key==='zen-line-studies')return 2;
  if(key==='mandelbrot-dive'){
   const dive=new URL(location.href).searchParams.get('dive-model');
   if(dive==='0'||dive==='1'||dive==='2')return Number(dive);
  }
  if(key==='arrays'){
   const flags=new URL(location.href).searchParams.get('array-model');
   const value=Number(flags);
   if(/^(0|[1-9]\d{0,5})$/.test(flags)&&value<262144&&[63,448,3584].every(mask=>{
    const group=value&mask;return !(group&(group-1));
   }))return value;
  }
  const variant=new URL(location.href).searchParams.get('zen-model');
  if(key==='zen-string-spiral'&&/^[0-9]{1,7}$/.test(variant)&&Number(variant)<2**22){
   const drawing=Number(variant)&131071;
   if(drawing<=65535||(drawing&~240)===65536)return Number(variant);
  }
  if((key==='fractal-julia'||key==='fractal-mandelbrot')&&/^(0|[1-9]\d{0,6})$/.test(model)){
   const value=Number(model),shape=value&1020,response=value&523264;
   if(value<1048576&&!(shape&(shape-1))&&(!(response&8192)||response===8192))return value;
  }
  return ({'fractal-mandelbrot':4,'shader-tunnel':2048|240,'handdrawn-rhythm':1,'wireframe-sphere':0,'wireframe-torus':4,'wireframe-cube':8})[key];
 };
 function restoreSettings(){
  const params=new URL(location.href).searchParams;
  for(const id of settings){
   const field=$(id),value=params.get(id);
   if(!field||value===null||value.length>80)continue;
   if(field.type==='range'&&!Number.isFinite(Number(value)))continue;
   const previous=field.value;field.value=value;
   if(!field.value)field.value=previous;
  }
 }
 function address(){
  const url=new URL(location.href),key=byValue.get(current);
  if(key==='vfd'&&typeof PresetSettings!=='undefined')url.searchParams.set('vfd-model',tubes[PresetSettings.modelFor(current)??0]);
  else url.searchParams.delete('vfd-model');
  const camera=key==='vfd'&&typeof PresetSettings!=='undefined'&&PresetSettings.tubeCamera;
  if(camera){
   url.searchParams.set('vfd-camera','rithym');
   if(PresetSettings.tubeRoute)url.searchParams.set('vfd-route','single');
   else url.searchParams.delete('vfd-route');
  }else if(key!=='vfd'||camera===0){
   url.searchParams.delete('vfd-camera');url.searchParams.delete('vfd-route');
  }
  if(key==='relativistic-odyssey'&&typeof PresetSettings!=='undefined')url.searchParams.set('odyssey-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('odyssey-model');
  if(key==='mandelbrot-dive'&&typeof PresetSettings!=='undefined')url.searchParams.set('dive-model',String(PresetSettings.model||0));
  else url.searchParams.delete('dive-model');
  if(key==='zen-string-spiral'&&typeof PresetSettings!=='undefined')url.searchParams.set('zen-model',PresetSettings.model);
  else url.searchParams.delete('zen-model');
  if(key==='mograph'&&typeof PresetSettings!=='undefined')url.searchParams.set('mog-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('mog-model');
  if(key==='arrays'&&typeof PresetSettings!=='undefined')url.searchParams.set('array-model',PresetSettings.model);
  else url.searchParams.delete('array-model');
  const model=key==='fractal-julia'&&typeof PresetSettings!=='undefined'?PresetSettings.model:undefined;
  if(key==='fractal-julia'&&Number.isInteger(model))url.searchParams.set('fractal-model',model);
  else url.searchParams.delete('fractal-model');
  if(key){
   url.searchParams.set('preset',key);
   for(const id of settings)url.searchParams.set(id,$(id).value);
  }else{
   url.searchParams.delete('preset');
   for(const id of settings)url.searchParams.delete(id);
  }
  return url;
 }
 function sync(){
  const url=address();
  // Shuffle and arrows update in place without flooding browser Back history.
  if(url.href!==location.href)history.replaceState(history.state,'',url.href);
  for(const button of buttons){
   button.disabled=!byValue.has(current);
   button.title=button.disabled?'Escolha um visual integrado para compartilhar.':'Compartilhar visual';
  }
 }
 function status(text){
  if($('share-status'))$('share-status').textContent=text;
  if($('share-visual'))$('share-visual').textContent=text||'Compartilhar';
  clearTimeout(resetTimer);
  if(text)resetTimer=setTimeout(()=>{if($('share-status'))$('share-status').textContent='';if($('share-visual'))$('share-visual').textContent='Compartilhar';},2500);
 }
 async function share(){
  if(!byValue.has(current))return;
  sync();
  const url=address().href;
  const entry=window.presetLibrary.entries({includeMerged:true}).find(item=>item.value===current);
  if(navigator.share){
   try{await navigator.share({title:entry?.name||'putsputs',url});window.putsMetrics?.event('visual_share','shared');return;}
   catch(error){if(error.name==='AbortError'){window.putsMetrics?.event('visual_share','cancelled');return;}}
  }
  try{await navigator.clipboard.writeText(url);window.putsMetrics?.event('visual_share','copied');status('Link copiado');}
  catch{window.putsMetrics?.event('visual_share','manual');window.prompt('Copie o link do visual:',url);}
 }
 for(const button of buttons){button.disabled=true;button.onclick=share;}
 document.addEventListener('avs-preset-loaded',event=>{current=event.detail.value;sync();});
 document.addEventListener('avs-preset-model-change',()=>{if(current)sync();});
 const clear=()=>{current=null;sync();};
 document.addEventListener('avs-preset-draft',clear);
 document.addEventListener('avs-editor-user-edit',clear);
 $('codefile')?.addEventListener('change',event=>{if(event.target.files?.length)clear();});
 for(const id of settings)$(id)?.addEventListener('change',()=>{if(current)sync();});
 // New-seed applies synchronously in the app, so read the resulting field value.
 $('new-seed')?.addEventListener('click',()=>{if(current)sync();});
 window.addEventListener('popstate',()=>{
  const value=read();if(!value)return;
  restoreSettings();
  $('visual-speed').oninput?.();$('visual-brightness').oninput?.();
  window.presetLibrary.hold();window.presetLibrary.load(value,{requestedModel:legacyLook()});
 });
 window.PresetLinks={initialPreset:read(),initialModel:legacyLook(),restoreSettings,share};
})();
