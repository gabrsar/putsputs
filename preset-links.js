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
 byKey.set('zen-infinity-drawing',byKey.get('zen-painted-paper'));
 const zenGroups=new Set(['zen-string-spiral','zen-painted-paper']);
 byKey.set('fractal-mandelbrot',byKey.get('fractal-julia'));
 byKey.set('kaleido-petals',byKey.get('kaleido-liquid'));
 byKey.set('shader-laser-direct',byKey.get('shader-laser'));
 byKey.set('shader-tunnel',byKey.get('shader-aperture-run'));
 byKey.set('handdrawn-rhythm',byKey.get('handdrawn-garden'));
 for(const shape of ['sphere','torus','cube'])byKey.set('wireframe-'+shape,byKey.get('wireframe-orbital'));
 const settings=['visual-speed','visual-brightness','render-quality','preset-seed'];
 const buttons=[$('share-current'),$('share-visual')].filter(Boolean);
 let current=null,resetTimer;
 const readKey=()=>new URL(location.href).searchParams.get('preset');
 const read=()=>byKey.get(readKey())||null;
 const legacyLook=()=>{
  const key=readKey(),model=new URL(location.href).searchParams.get('fractal-model');
  if(key==='zen-line-studies'||key==='zen-infinity-drawing')return 2;
  const variant=new URL(location.href).searchParams.get('zen-model');
  if(zenGroups.has(key)&&/^[0-9]{1,3}$/.test(variant))return Number(variant);
  if((key==='fractal-julia'||key==='fractal-mandelbrot')&&/^[0-7]$/.test(model))return Number(model);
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
  if(zenGroups.has(key)&&typeof PresetSettings!=='undefined')url.searchParams.set('zen-model',PresetSettings.model);
  else url.searchParams.delete('zen-model');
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
   try{await navigator.share({title:entry?.name||'putsputs',url});return;}
   catch(error){if(error.name==='AbortError')return;}
  }
  try{await navigator.clipboard.writeText(url);status('Link copiado');}
  catch{window.prompt('Copie o link do visual:',url);}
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
