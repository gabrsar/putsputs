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
 for(const key of ['shader-nebular-afterglow','shader-nebula-mandala','shader-fractal-halo'])byKey.set(key,byKey.get('shader-nebula-family'));
 byKey.set('bortle-9',byKey.get('bortle-2'));
 byKey.set('motion-study-03',byKey.get('shader-nebula-drift'));
 for(const key of ['doom-fire','fire-pilot'])byKey.set(key,byKey.get('shader-fire'));
 byKey.set('zen-line-studies',byKey.get('zen-string-spiral'));
 byKey.set('fractal-mandelbrot',byKey.get('fractal-julia'));
 byKey.set('kaleido-petals',byKey.get('kaleido-liquid'));
 byKey.set('shader-laser-direct',byKey.get('shader-laser'));
 byKey.set('shader-tunnel',byKey.get('shader-aperture-run'));
 byKey.set('handdrawn-rhythm',byKey.get('handdrawn-garden'));
 byKey.set('spectral-weave-lateral',byKey.get('spectral-weave'));
 for(const shape of ['sphere','torus','cube'])byKey.set('wireframe-'+shape,byKey.get('wireframe-orbital'));
 const oldMoGraph=["mograph-recursive-array","mograph-cubic-ocean","mograph-helical-machine","mograph-radial-bloom","mograph-kinetic-lattice","mograph-infinite-corridor","mograph-morphing-swarm","mograph-mechanical-mandala"];
 for(const name of oldMoGraph)byKey.set(name,byKey.get('mograph'));
 const tubes=window.PutsVFD?.variantSlots??window.PutsVFD?.modelSlots??[];
 if(byKey.has('vfd'))byKey.set('fenolite',byKey.get('vfd'));
 if(byKey.has('vfd'))for(const id of tubes)byKey.set('vfd-'+id,byKey.get('vfd'));
 const settings=['visual-speed','visual-brightness','render-quality','preset-seed'];
 const buttons=[$('share-current'),$('share-visual')].filter(Boolean);
 let current=null,resetTimer;
 const codec=window.PutsLinkCode;
 const readAddress=()=>codec?.read()??new URL(location.href);
 const toggle=$('short-links'),preference='putsputs-short-links';
 let shorten=true;
 try{shorten=localStorage.getItem(preference)!=='off';}catch{}
 const display=url=>shorten&&codec?codec.compact(url):url;
 if(toggle){
  toggle.checked=shorten;
  toggle.addEventListener('change',()=>{
   shorten=toggle.checked;
   try{localStorage.setItem(preference,shorten?'on':'off');}catch{}
   // Only change the representation. Keep the playing scene and pending edits.
   if(current&&!window.PutsOnboarding?.active)sync();
   else updateAddress(readAddress());
  });
 }
 // Keep the incoming sample while the player checks for a saved session.
 let sampleKey=readAddress().searchParams.get('track');
 const readKey=(params=readAddress().searchParams)=>{
  const key=params.get('preset');
  if(key==='motion-study-04'||(key==='motion-studies'&&/^0?4$/.test(params.get('study'))))return 'cosmic-pop';
  return key;
 };
 const read=()=>byKey.get(readKey())||null;
 const legacyLook=()=>{
  const params=readAddress().searchParams,key=readKey(params),model=params.get('fractal-model');
  const plate=key==='vfd'?params.get('vfd-model'):key?.startsWith('vfd-')?key.slice(4):null;
  const tube=plate?tubes.indexOf(window.PutsVFD?.canonicalModel(plate)):-1;
  if(tube>=0)return tube;
  if(key==='shader-club-fog'){
   const raw=params.get('laser-model'),value=Number(raw);
   if(/^(0|[1-9]\d{0,7})$/.test(raw)&&value<2**24){
    const exclusive=[24|8128|4194304|8388608,57344,196608,786432,3145728];
    if(exclusive.every(mask=>{const bits=value&mask;return !(bits&(bits-1));}))return value;
   }
   return undefined;
  }
  if(key==='pipes'){
   const finish=params.get('pipes-model');
   return /^[0-2]$/.test(finish)?Number(finish):null;
  }
  if(key==='osc-afterimage'){
   const mode=params.get('osc-model');
   return /^[0-2]$/.test(mode)?Number(mode):null;
  }
  if(key==='fenolite'){
   const model=params.get('led-model');
   return tubes.indexOf(window.PutsVFD.ledModels[/^[0-3]$/.test(model)?Number(model):0]);
  }
  if(key==='antese'){
   const mode=params.get('antese-model');
   return /^(?:[0-9]|1[0-5])$/.test(mode)?Number(mode):0;
  }
  if(key==='voos-dragon'){
   const mode=params.get('voos-model');
   if(mode==='7'||mode==='8')return Number(mode);
   if(/^[0-6]$/.test(mode))return mode==='1'?1:0;
  }
  if(key==='voos-chase'||key==='voos-road'){
   const mode=params.get('voos-model');
   if(/^[0-5]$/.test(mode)||(key==='voos-chase'&&mode==='6'))return Number(mode);
  }
  if(key?.startsWith('pista-')){
   const mode=params.get('pista-model');
   return /^[0-3]$/.test(mode)||(key==='pista-febre'&&mode==='4')?Number(mode):0;
  }
  if(key==='reator'){
   const mode=params.get('reator-model');
   if(mode===null)return 0;
   return /^(?:[01349]|1[1245])$/.test(mode)?Number(mode):1;
  }
  if(key==='permanent-points')return params.get('points-model')==='1'?1:0;
  if(key==='spectral-weave-lateral')return 32;
  if(key==='spectral-weave'){
   const raw=params.get('weave-model'),value=Number(raw);
   if(/^(0|[1-9]\d?)$/.test(raw)&&value<64&&((value&33)!==33)&&[0,4,8,16].includes(value&28))return value;
  }
  if(key==='relativistic-odyssey'){
   const journey=params.get('odyssey-model');
   if(/^(?:[0-9]|1[0-5])$/.test(journey))return Number(journey);
  }
  if(oldMoGraph.includes(key)){
   const index=oldMoGraph.indexOf(key);
   return index===0?0:1<<(index+4);
  }
  if(key==='mograph'){
   const raw=params.get('mog-model'),value=Number(raw);
   if(/^(0|[1-9]\d{0,5})$/.test(raw)&&value<524288&&[4064|262144,14,12288,49152].every(mask=>{
    const group=value&mask;return !(group&(group-1));
   }))return value;
  }
  if(key==='shader-nebular-afterglow')return 0;
  if(key==='shader-nebula-mandala')return 1;
  if(key==='shader-fractal-halo')return 2;
  if(key==='shader-nebula-family'){
   const model=params.get('nebula-model');
   if(/^[0-2]$/.test(model))return Number(model);
  }
  if(key==='zen-line-studies')return 2;
  if(key==='mandelbrot-dive'){
   const dive=params.get('dive-model');
   if(dive==='0'||dive==='1'||dive==='2')return Number(dive);
  }
  if(key==='arrays'){
   const flags=params.get('array-model');
   const value=Number(flags);
   if(/^(0|[1-9]\d{0,5})$/.test(flags)&&value<262144&&[63,448,3584].every(mask=>{
    const group=value&mask;return !(group&(group-1));
   }))return value;
  }
  if(key==='motion-study-03')return 4;
  if(key==='shader-nebula-drift'){
   const drift=params.get('drift-model');
   if(/^[0246]$/.test(drift))return Number(drift);
  }
  if(key==='doom-fire')return 64;
  if(key==='fire-pilot')return 128;
  if(key==='shader-fire'){
   const raw=params.get('fire-model'),value=Number(raw);
   const simulation=value&~(4|8);
   if(/^(0|[1-9]\d{0,2})$/.test(raw)&&[0,1,2,64,128].includes(simulation)&&(value&12)!==12)return value;
  }
  if(key==='motion-study-15'){
   const model=params.get('bridge-model')??params.get('variant');
   return /^[1245]$/.test(model)?1:0;
  }
  if(key==='motion-studies'){
   const study=params.get('study');
   if(/^(?:0?[12379]|1[2678]|20|21|23)$/.test(study))return 4; // Retired links open study 05.
   if(/^(?:0?[568]|1[1345]|2[125-7])$/.test(study))return Number(study)-1;
  }
  if(key==='zen-line-atlas'){
   const drawing=params.get('line-model');
   if(/^(?:[0-35-9]|1[1-6]|2[1-79])$/.test(drawing))return Number(drawing);
  }
  if(key==='zen-harmonics'){
   const raw=params.get('harmonics-model');
   // One silk pattern, optionally combined with the vignette (bit 8).
   if(/^(0|[1-9]\d{0,4})$/.test(raw)){
    const value=Number(raw),pattern=value&~256;
    if([0,1,2,4,8,16,32,512,1024,2048,4096,8192,16384].includes(pattern))return value;
   }
  }
  const variant=params.get('zen-model');
  if(key==='zen-string-spiral'&&/^[0-9]{1,7}$/.test(variant)&&Number(variant)<2**23){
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
  const params=readAddress().searchParams;
  if(typeof PresetSettings!=='undefined')PresetSettings.restoreLink?.(read(),params,legacyLook());
  for(const id of settings){
   const field=$(id),value=params.get(id);
   if(!field||value===null||value.length>80)continue;
   if(field.type==='range'&&!Number.isFinite(Number(value)))continue;
   const previous=field.value;field.value=value;
   if(!field.value)field.value=previous;
  }
 }
 function sampleAddress(){
  const url=readAddress();
  if(sampleKey==='suggested'||sampleKey&&Object.hasOwn(window.PutsTracks||{},sampleKey))url.searchParams.set('track',sampleKey);
  else url.searchParams.delete('track');
  return url;
 }
 function address(){
  const url=sampleAddress(),key=byValue.get(current);
  const journey=typeof PresetSettings!=='undefined'&&PresetSettings.journey;
  const actorFields=['traveler','pace','character','action'];
  for(const name of ['world','travel','stay','journey-route',...actorFields]){
   if(key!=='travessia'&&!(key==='fabrica'&&actorFields.includes(name)))url.searchParams.delete(name);
   else if(journey?.[name]!=null)url.searchParams.set(name,journey[name]);
  }
  if(typeof PresetSettings!=='undefined'){
   const factory=key==='fabrica'&&PresetSettings.factory;
   for(const name of Object.keys(PresetSettings.factoryOptions())){
    const param='factory-'+name;
    if(factory)url.searchParams.set(param,factory[name]);
    else if(key!=='fabrica')url.searchParams.delete(param);
   }
  }
  if(key==='shader-club-fog'&&typeof PresetSettings!=='undefined')url.searchParams.set('laser-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('laser-model');
  if(key==='pipes'&&typeof PresetSettings!=='undefined')url.searchParams.set('pipes-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('pipes-model');
  if(key==='osc-afterimage'&&typeof PresetSettings!=='undefined')url.searchParams.set('osc-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('osc-model');
  url.searchParams.delete('led-model');
  if(key==='antese'&&typeof PresetSettings!=='undefined')url.searchParams.set('antese-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('antese-model');
  const antesePalette=key==='antese'&&typeof PresetSettings!=='undefined'?PresetSettings.antesePalette:0;
  if(antesePalette)url.searchParams.set('antese-palette',antesePalette);
  else url.searchParams.delete('antese-palette');
  if(key==='antese'&&typeof PresetSettings!=='undefined'&&PresetSettings.anteseComic===1)url.searchParams.set('antese-comic','1');
  else url.searchParams.delete('antese-comic');
  if(key==='reator'&&typeof PresetSettings!=='undefined')url.searchParams.set('reator-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('reator-model');
  if(key?.startsWith('pista-')&&typeof PresetSettings!=='undefined')url.searchParams.set('pista-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('pista-model');
  if(['voos-dragon','voos-chase','voos-road'].includes(key)&&typeof PresetSettings!=='undefined')url.searchParams.set('voos-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('voos-model');
  url.searchParams.delete('asas-model');
  url.searchParams.delete('mundo');
  if(key==='permanent-points'&&typeof PresetSettings!=='undefined'&&PresetSettings.modelFor(current)===1)url.searchParams.set('points-model','1');
  else url.searchParams.delete('points-model');
  if(key==='spectral-weave'&&typeof PresetSettings!=='undefined')url.searchParams.set('weave-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('weave-model');
  if(key==='shader-nebula-family'&&typeof PresetSettings!=='undefined')url.searchParams.set('nebula-model',String(PresetSettings.modelFor(current)??0));
  else url.searchParams.delete('nebula-model');
  if(key==='shader-nebula-drift'&&typeof PresetSettings!=='undefined')url.searchParams.set('drift-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('drift-model');
  if(key==='vfd'&&typeof PresetSettings!=='undefined')url.searchParams.set('vfd-model',tubes[PresetSettings.modelFor(current)??0]);
  else url.searchParams.delete('vfd-model');
  const sand=key==='science-chladni'&&typeof PresetSettings!=='undefined'?PresetSettings:null;
  if(sand?.sandCamera)url.searchParams.set('sand-camera',sand.sandCamera);
  else if(key!=='science-chladni')url.searchParams.delete('sand-camera');
  if(sand?.sandStage)url.searchParams.set('sand-stage',sand.sandStage);
  else if(key!=='science-chladni')url.searchParams.delete('sand-stage');
  const board=window.PutsVFD?.ledModels?.includes(url.searchParams.get('vfd-model'));
  if(board&&typeof PresetSettings!=='undefined'&&PresetSettings.ledDark!=null)
   url.searchParams.set('led-light',PresetSettings.ledDark?'dark':'on');
  else if(!board)url.searchParams.delete('led-light');
  const camera=key==='vfd'&&typeof PresetSettings!=='undefined'&&PresetSettings.tubeCamera;
  if(camera&&!board){
   url.searchParams.set('vfd-camera','rithym');
   if(PresetSettings.tubeRoute)url.searchParams.set('vfd-route','single');
   else url.searchParams.delete('vfd-route');
  }else if(key!=='vfd'||board||camera===0){
   url.searchParams.delete('vfd-camera');url.searchParams.delete('vfd-route');
  }
  if(key==='relativistic-odyssey'&&typeof PresetSettings!=='undefined')url.searchParams.set('odyssey-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('odyssey-model');
  const view=key==='relativistic-odyssey'&&typeof PresetSettings!=='undefined'&&PresetSettings.odysseyView;
  for(const part of ['cabin','hud']){
   if(view?.[part])url.searchParams.set('odyssey-'+part,view[part]);
   else if(view||key!=='relativistic-odyssey')url.searchParams.delete('odyssey-'+part);
  }
  if(key==='mandelbrot-dive'&&typeof PresetSettings!=='undefined')url.searchParams.set('dive-model',String(PresetSettings.model||0));
  else url.searchParams.delete('dive-model');
  if(key==='zen-harmonics'&&typeof PresetSettings!=='undefined')url.searchParams.set('harmonics-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('harmonics-model');
  if(key==='zen-string-spiral'&&typeof PresetSettings!=='undefined')url.searchParams.set('zen-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('zen-model');
  if(key==='zen-line-atlas'&&typeof PresetSettings!=='undefined')url.searchParams.set('line-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('line-model');
  const bridge=key==='motion-study-15'&&typeof PresetSettings!=='undefined'&&PresetSettings.modelFor(current);
  if(bridge===1)url.searchParams.set('bridge-model',String(bridge));
  else url.searchParams.delete('bridge-model');
  url.searchParams.delete('falls');
  if(key==='shader-fire'&&typeof PresetSettings!=='undefined')url.searchParams.set('fire-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('fire-model');
  if(key==='motion-studies'&&typeof PresetSettings!=='undefined'){
   url.searchParams.set('study',String(1+(PresetSettings.modelFor(current)??4)).padStart(2,'0'));
  }else url.searchParams.delete('study');
  if(key==='mograph'&&typeof PresetSettings!=='undefined')url.searchParams.set('mog-model',PresetSettings.modelFor(current)??0);
  else url.searchParams.delete('mog-model');
  if(key==='arrays'&&typeof PresetSettings!=='undefined')url.searchParams.set('array-model',PresetSettings.model);
  else url.searchParams.delete('array-model');
  const model=key==='fractal-julia'&&typeof PresetSettings!=='undefined'?PresetSettings.model:undefined;
  if(key==='fractal-julia'&&Number.isInteger(model))url.searchParams.set('fractal-model',model);
  else url.searchParams.delete('fractal-model');
  for(const name of [...url.searchParams.keys()]){
   if((key!=='reprise'&&name.startsWith('reprise-'))||name.startsWith('uniform-')||name.startsWith('adjust-')||name.startsWith('dither-')||
      ['variant','stage-style','stage-intensity','stage-palette','stage-tint','stage-tempo','stage-lighting'].includes(name))
    url.searchParams.delete(name);
  }
  if(key&&typeof PresetSettings!=='undefined')PresetSettings.writeLink?.(current,url.searchParams);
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
  // A preview behind the tutorial must not replace the visitor's original link.
  if(window.PutsOnboarding?.active)return;
  // Wait for the renderer to resolve Antese's link or saved palette.
  if(byValue.get(current)==='antese'&&typeof PresetSettings!=='undefined'&&PresetSettings.antesePalette===undefined)return;
  return updateAddress(address());
 }
 function updateReprise(state){
  if(byValue.get(current)!=='reprise'||window.PutsOnboarding?.active)return false;
  const url=readAddress(),params=url.searchParams,prefix='reprise-';
  for(const name of [...params.keys()]){
   if(name.startsWith(prefix)&&name!=='reprise-exit'&&state[name.slice(prefix.length)]==null)params.delete(name);
  }
  for(const [key,value] of Object.entries(state))if(value!=null)params.set(prefix+key,value);
  updateAddress(url);
  return true;
 }
 function updateAddress(url){
  // Shuffle and arrows update in place without flooding browser Back history.
  const shown=display(url);
  if(shown.href!==location.href)history.replaceState(history.state,'',shown.href);
  const label=url.searchParams.has('track')?'Compartilhar visual e música de amostra':'Compartilhar visual';
  for(const button of buttons){
   button.disabled=!byValue.has(current);
   button.title=button.disabled?'Escolha um visual integrado para compartilhar.':label;
   button.ariaLabel=label;
  }
  return shown.href;
 }
 function status(text){
  if($('share-status'))$('share-status').textContent=text;
  if($('share-visual'))$('share-visual').textContent=text||'Compartilhar';
  clearTimeout(resetTimer);
  if(text)resetTimer=setTimeout(()=>{if($('share-status'))$('share-status').textContent='';if($('share-visual'))$('share-visual').textContent='Compartilhar';},2500);
 }
 async function share(){
  if(!byValue.has(current))return;
  const url=sync()??display(address()).href,sharedVisual=current;
  const entry=window.presetLibrary.entries({includeMerged:true}).find(item=>item.value===current);
  if(navigator.share){
   try{await navigator.share({title:entry?.name||'putsputs',url});window.putsMetrics?.share(sharedVisual,'shared');return;}
   catch(error){if(error.name==='AbortError'){window.putsMetrics?.share(sharedVisual,'cancelled');return;}}
  }
  try{await navigator.clipboard.writeText(url);window.putsMetrics?.share(sharedVisual,'copied');status('Link copiado');}
  catch{window.putsMetrics?.share(sharedVisual,'manual');window.prompt('Copie o link do visual:',url);}
 }
 for(const button of buttons){button.disabled=true;button.onclick=share;}
 document.addEventListener('puts-sample-change',event=>{
  sampleKey=event.detail;
  // Playback can change before the visual loads or while it is being edited.
  if(!window.PutsOnboarding?.active)updateAddress(sampleAddress());
 });
 document.addEventListener('avs-preset-loaded',event=>{current=event.detail.value;sync();});
 document.addEventListener('puts-intro-finished',()=>{
  if(current===window.PutsOnboarding.homeVisual)sync();
 });
 for(const event of ['avs-preset-model-change','avs-palette-ready','avs-look-change','avs-preset-presented'])document.addEventListener(event,()=>{if(current)sync();});
 document.addEventListener('avs-antese-palette-change',()=>{if(byValue.get(current)==='antese')sync();});
 document.addEventListener('avs-factory-change',()=>{if(byValue.get(current)==='fabrica')sync();});
 const clear=()=>{current=null;sync();};
 document.addEventListener('avs-preset-draft',clear);
 document.addEventListener('avs-editor-user-edit',clear);
 $('codefile')?.addEventListener('change',event=>{if(event.target.files?.length)clear();});
 for(const id of [...settings,'stage-palette','stage-tint','stage-lighting','stage-tempo'])$(id)?.addEventListener('change',()=>{if(current)sync();});
 // New-seed applies synchronously in the app, so read the resulting field value.
 $('new-seed')?.addEventListener('click',()=>{if(current)sync();});
 window.addEventListener('popstate',()=>{
  const value=read();if(!value)return;
  sampleKey=readAddress().searchParams.get('track');
  restoreSettings();
  $('visual-speed').oninput?.();$('visual-brightness').oninput?.();
  window.presetLibrary.hold();window.presetLibrary.load(value,{selectionKind:'link',requestedModel:legacyLook()});
 });
 const initialPreset=read();
 window.PresetLinks={initialPreset,initialModel:initialPreset?legacyLook():undefined,restoreSettings,share,updateReprise};
})();
