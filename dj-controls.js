// Profiles describe the performance surface. The original field definitions
// still own units, defaults, hard limits, visibility and storage.
globalThis.PutsPerformance=(()=>{
 'use strict';
 const profiles=new Map();
 const slugOf=key=>key.replace(/^file:(presets\/)?/,'').replace(/\.(js|frag)$/,'');
 function register(slug,profile){
  if(profiles.has(slug))throw Error('Perfil repetido: '+slug);
  profiles.set(slug,profile);
 }
 const profileFor=key=>profiles.get(slugOf(key));
 function conditionFor(slug,name){
  if(slug==='shader-opal'&&/^uniform:(ring|opalSpectralGain)/.test(name))return {mask:2};
  if(slug==='shader-nebula-family'&&/^gasOrbit[XY]$/.test(name))return {model:2};
  const rule=profiles.get(slug)?.when?.[name]??globalThis.ControlVariants?.[slug]?.[name];
  if(slug==='motion-studies'&&/^uniform:motion(Vortex|Rosette)/.test(name))return {...rule,exceptModel:22};
  return rule;
 }
 function visible(slug,name,values){
  const condition=conditionFor(slug,name);
  if(!condition)return true;
  return Object.entries(condition).every(([key,v])=>{
   if(key==='exceptModel')return values.model!==v;
   if(key==='mask'||key==='requires')return !!(values.model&v);
   if(key==='without')return !(values.model&v);
   if(key==='models')return v.includes(values.model);
   return Array.isArray(v)?v.includes(values[key]):values[key]===v;
  });
 }
 const common=new Set(['motion','light','hue','saturation','reactivity']);
 // A mode, a buffer size, a coupled physics constraint or a switch must not
 // be sampled as though it were an independent continuous parameter.
 const structural=new Set(['spin','charge','adaptive','resolution','integration','samples','detail',
  'supersample','quality','holdEnd','shotDuration','fallDuration','tubeShot','tubeMagnify',
  'uniform:Sintonia','uniform:Duracao','uniform:Peixes','uniform:Arvores','reactivity']);
 function canAnimate(f,curated){
  if(f.options||f.labels||f.effectSwitch||f.simulationHint||f.factory||structural.has(f.name))return false;
  if(f.animate!==undefined)return f.animate;
  if(rotary(f)||f.name==='historyFov')return true;
  return f.step!==1&&(f.detail||f.name.startsWith('uniform:')||common.has(f.name)||curated);
 }
 function fieldsFor(key,source){
  if(key==='file:presets/asas-de-luz.js')return source;
  const profile=profileFor(key),overrides=profile?.controls;
  const slug=slugOf(key),scene=globalThis.SceneControls;
  const fields=source.map(f=>{
   const options=overrides?.[f.name];
   const field=options?{...f,...options}:f;
   return scene?.decorate(slug,field)??field;
  });
  for(const f of [...profile?.fields??[],...scene?.fields(slug)??[]]){
   const field={...f,detail:true,bounded:true};
   fields.push(scene?.decorate(slug,field)??field);
  }
  // Quick controls use object identity to recognize the common and VFD fields.
  return fields;
 }
 function rotary(f){
  return f.rotary||(f.unit==='°'||/Hue$/i.test(f.name))&&f.max-f.min===360;
 }
 function motionFields(fields,key){
  const lead=profileFor(key)?.lead;
  return fields.filter(f=>canAnimate(f,lead?.includes(f.name))).map(f=>rotary(f)?{...f,rotary:true}:f);
 }
 // A finite, authored destination can be triggered once even when a count
 // or a nested simulation parameter must not be sampled by an oscillator.
 function holdFields(fields,key){
  const accent=profileFor(key)?.accent;
  return fields.filter(f=>Number.isFinite(accent?.[f.name])&&!f.options&&!f.labels&&!f.effectSwitch);
 }
 // The edges of a YOLO range are never suitable targets for a momentary
 // accent. Feedback compounds every frame, so move it by a much smaller amount.
 function accent(field,current,key){
  const {min,max}=field.suggested??field,{name,step}=field;
  const target=profileFor(key)?.accent?.[name];
  const amount=({'milk:rot':.018,'milk:zoom':.012,'milk:dx':.015,'milk:dy':.015,
   'milk:sx':.035,'milk:sy':.035,'milk:decay':.035})[name]??(max-min)*.4;
  const delta=Math.max(amount,step);
  if(Number.isFinite(target))return Math.max(min,Math.min(max,target));
  const value=current+(current+delta>max&&current>min+delta/2?-delta:delta);
  const rounded=+(min+Math.round((value-min)/step)*step).toPrecision(10);
  return Math.max(min,Math.min(max,rounded));
 }
 function selection(look){
  const profile=profileFor(look.key);
  const available=look.fields.filter(f=>!f.options&&!f.factory&&!common.has(f.name));
  const lead=profile?.lead??(look.milkdrop?['milk:zoom','milk:rot','milk:decay']:available.slice(0,3).map(f=>f.name));
  const index=['pt-BR','en','zh-CN','hi','es','ar'].indexOf(globalThis.PutsI18n?.language??'pt-BR');
  const tip=profile?.tip?.[index]??profile?.tip?.[1]??profile?.tip?.[0];
  return {lead,tip,accent:profile?.accent};
 }
 return {register,profileFor,selection,fieldsFor,slugOf,conditionFor,motionFields,holdFields,rotary,visible,accent};
})();
