const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
require('../preset-details.js');
require('../control-scale.js');
const shader=vm.runInNewContext(read('shader-studio.js')+'\nShaderStudio');
const milk=vm.runInNewContext(read('milkdrop.js')+'\nMilkDrop');
const settings=read('preset-settings.js');
const part=(start,end)=>settings.slice(settings.indexOf(start),settings.indexOf(end,settings.indexOf(start)));
const bindWith=new Function('saved','stageLook','MilkDrop','location','save=()=>{}','storageKey="avs-preset-looks-v1"',
 read('preset-modes.js')+'const document={documentElement:{dataset:{}}},reducedMotion={matches:false},mix=(a,b,t)=>a+(b-a)*t;'+part(' const gardenChoices=', ' const gardenOptionHints=')+
 part(' const slider=',' function refreshFilter')+part(' const worlds=',' // Named choices are variants by default.')+
 part(' const uniformNames=',' function renderControls(')+
 part(' function bind(',' const defaultTint=')+';return bind;');
const stage={style:0,levels:{}};
const entries=vm.runInNewContext(read('presets/lab-catalog.js')+'\n'+
  ((src)=>src.slice(src.indexOf('const retiredPresets='),src.indexOf('select.replaceChildren(')))(read('preset-library.js'))+
  ';library.filter(e=>e.path&&!retiredPresets.has("file:"+e.path))',
  {window:{},location:{hostname:"localhost"},document:{createElement:()=>({append(){}})},Option:class{},MilkDrop:milk});
function verify(field){
 const {name,label,min,max,step,value,hint,group}=field;
 assert.ok(label&&hint&&['motion','shader','color','sound','filter'].includes(group),name);
 assert.ok(Number.isFinite(min)&&Number.isFinite(max)&&min<max&&min<=value&&value<=max&&step>0,name);
 assert.equal(ControlScale.free(field),false,name);
 assert.equal(ControlScale.create(field).normalize(max+10),max,name);
}
test('Bundled creative fields have safe ranges, a source consumer and an exact original value',()=>{
 const bind=bindWith({},stage,milk,{search:''});
 for(const {path:file,sourcePath} of entries){
  const key='file:'+file,source=read(sourcePath||file);
  const isShader=shader.isShader(source);
  if(!isShader)assert.doesNotThrow(()=>new Function('p','a','s',source),file);
  const sliders=isShader?shader.parameters(source):[];
  const look=bind(key,{sliders});
  const names=look.fields.map(f=>f.name);
  assert.equal(new Set(names).size,names.length,file);
  const helper={'wireframe-orbital':'wireframe.js','shader-fire':'fire-pilot.js',vfd:'vfd-core.js'}[path.basename(file,'.js')];
  const drawing=source+(helper?read(helper):'')+(file.includes('milkdrop-')?read('milkdrop.js'):'');
  for(const field of look.fields.filter(f=>f.detail)){
   verify(field);
   const name=field.name.replace(/^uniform:/,'');
   assert.ok(drawing.split(name).length>(isShader?2:1),file+' → '+name);
   assert.equal(look.fieldValue(field.name),field.value,file+' → '+name);
  }
 }
});
test('Style changes preserve native defaults, hard bounds, explicit zero and per-visual edits',()=>{
 const key='file:presets/terrain-history.js';
 const saved={[key]:{edits:{0:{starCount:0,skyDrift:30,starSize:NaN},1:{starCount:300.7}}}};
 const style={style:0,levels:{}};
 const bind=bindWith(saved,style,milk,{search:''});
 const terrain=bind(key);
 assert.equal(terrain.values.starCount,0);
 assert.equal(terrain.values.skyDrift,4);
 assert.equal(terrain.values.starSize,1);
 for(const id of [1,2,3,4,0]){
  style.style=id;terrain.load();
  assert.equal(terrain.values.starCount,[0,301,120,120,120][id]);
 }
 assert.equal(bind('file:presets/retro-scope.js').values.starCount,undefined);
 assert.deepEqual(PresetDetails.fieldsFor('local:terrain-history'),[]);
 assert.equal(PresetDetails.describe('local:my-project','sceneZoom'),undefined);
});
test('Antese keeps the visualization controls across Rhythm and fifteen readings',()=>{
 const key='file:presets/antese.js';
 const values={historySec:64,cutoffDb:-42,halo:0,cycles:1};
 const initial=bindWith({},stage,milk,{search:''})(key);
 assert.equal(initial.values.model,0);
 assert.deepEqual(initial.models,['Rhythm','Antese','Persistência','Varredura','Pontos','Predomínio','Carta estelar',
  'Voltas','Recorrência','Estatísticas da sessão','Balanço de potência','Relatório 95','Grade de pulsos','Cromagrama','Sustentação','FFT aberta']);
 assert.deepEqual(Object.fromEntries(Object.keys(values).map(name=>[name,initial.values[name]])),
  {historySec:16,cutoffDb:-35,halo:1,cycles:0});
 const look=bindWith({[key]:{model:7,edits:{0:values}}},stage,milk,{search:''})(key);
 for(const model of [...initial.models.keys(),7]){
  look.options.value=model;look.applyModel();look.commitModel();
  assert.equal(look.values.model,model);
  assert.equal(PresetDetails.visible('antese','cycles',look.values),model===7);
  for(const [name,value] of Object.entries(values))assert.equal(look.values[name],value);
 }
});
test('Antese migrates Comic Sans to a persistent independent switch across all styles and palettes',()=>{
 const key='file:presets/antese.js',style={style:0,levels:{}};
 const saved={[key]:{model:14,palette:6,edits:{}}},writes=[];
 const bind=search=>bindWith(saved,style,milk,{search},(key,value)=>writes.push([key,structuredClone(value)]))(key);
 const look=bind(''),field=look.fields.find(field=>field.name==='palette');
 const comic=look.fields.find(field=>field.name==='comic');
 assert.deepEqual(field.options,['Ícaro + VFD','Paper Day','Paper Night','P&B','Scientific Article','Legacy Software']);
 assert.equal(comic.effectSwitch,true);
 assert.equal(comic.value,0);
 assert.equal(writes.length,1);
 assert.equal(writes[0][1][key].palette,5);
 assert.equal(writes[0][1][key].comic,1);
 for(const id of [0,1,2,3,4,0]){
  style.style=id;look.load();
  assert.equal(look.fieldValue('palette'),5);
  assert.equal(look.fieldValue('comic'),1);
 }
 for(let palette=0;palette<=5;palette++)for(const comic of [0,1]){
  const linked=bind('?preset=antese&antese-palette='+palette+'&antese-comic='+comic);
  assert.equal(linked.fieldValue('palette'),palette);
  assert.equal(linked.fieldValue('comic'),comic);
 }
 const legacy=bind('?preset=antese&antese-palette=6');
 assert.equal(legacy.fieldValue('palette'),5);
 assert.equal(legacy.fieldValue('comic'),1);
 for(const value of ['', '7','6.0','03']){
  const invalid=bind('?preset=antese&antese-palette='+value+'&antese-comic='+value);
  assert.equal(invalid.fieldValue('palette'),0);
  assert.equal(invalid.fieldValue('comic'),0);
 }
 const other=bind('?preset=arrays&antese-palette=4');
 assert.equal(other.fieldValue('palette'),5);
 assert.equal(other.fieldValue('comic'),1);
 assert.equal(writes.length,1);
});
test('MilkDrop discovers imports, unlocks dependent axes and rejects invalid saved overrides',()=>{
 const visible=PresetDetails.milkVisible;
 assert.equal(visible('my-import','wave_x',{}),true);
 assert.equal(visible('milkdrop-oozing-resistance','wave_x',{}),false);
 assert.equal(visible('milkdrop-oozing-resistance','wave_x',{wave_a:.8}),true);
 assert.equal(visible('milkdrop-glass-eddy','wave_x',{wave_a:0}),false);
 assert.equal(visible('milkdrop-glass-eddy','warpscale',{warp:0}),false);
 assert.equal(visible('milkdrop-glass-eddy','wave_x',{wave_a:0,wave_x:.4}),true);
 const safe=milk.normalizeControls({sx:0,warpscale:0,wave_x:0,rot:NaN,gammaadj:1.2,bad:25});
 assert.deepEqual({...safe},{sx:.01,warpscale:.001,wave_x:0,gammaadj:1.2});
});

test('Odyssey follows the selected scene, flight path, cabin and optical filter',()=>{
 const show=PresetDetails.odysseyVisible;
 assert.equal(show('oceanDistance',{model:10}),true);
 assert.equal(show('oceanDistance',{model:10,flightPath:2}),false);
 assert.equal(show('waves',{model:12}),false);
 assert.equal(show('glass',{model:12,cockpit:2}),true);
 assert.equal(show('projectionLevel',{cockpit:2,visor:0}),false);
 assert.equal(show('explosions',{model:7,opticalFilter:1}),false);
 assert.equal(show('alertPulse',{model:9}),true);
 assert.equal(show('holdEnd',{model:12,flightPath:6}),true);
 assert.equal(show('holdEnd',{model:9,flightPath:3}),false);
 assert.equal(show('syncEcho',{diskMusic:0}),false);
 assert.equal(show('jetLight',{jets:0}),false);
});

test('VU starts in motion on its own dial unless the camera was explicitly set',()=>{
 const key='file:presets/vfd.js';
 for(const model of [16,17]){
  const record={model,edits:{}},bind=bindWith({[key]:record},stage,milk,{search:''});
  const look=bind(key);
  assert.equal(look.values.tubeCamera,1);
  assert.equal(look.values.tubeRoute,1);
  assert.equal(record.tubeCamera,undefined);
  look.options.value=15;look.applyModel();
  assert.equal(look.values.tubeCamera,0);
  record.tubeCamera=0;
  assert.equal(bind(key).values.tubeCamera,0);
 }
});

test('URL settings survive style previews without changing stored looks or shader defaults',()=>{
 for(const [slug,query,expected] of [
  ['vfd','vfd-model=azure&vfd-camera=rithym',{tubeCamera:1,tubeRoute:0}],
  ['vfd','vfd-camera=macro',{tubeCamera:1,tubeRoute:1}],
  ['shader-saturn','saturn-trip=cassini&saturn-speed=15',{saturnTrip:2,ringSpeed:15}],
  ['relativistic-odyssey','odyssey-cabin=on&odyssey-hud=4',{cockpit:2,visor:1,hudMode:4}],
  ['science-chladni','sand-stage=lab&sand-camera=macro',{'uniform:Palco':2,'uniform:Camera':2}],
  ['motion-study-22','crystal-geometria=1',{'uniform:Geometria':1}]
 ]){
  const key='file:presets/'+slug+(/^(science|motion)/.test(slug)?'.frag':'.js');
  const sliders=shader.parameters(read(key.slice(5))),defaults=structuredClone(sliders);
  const saved={},bind=bindWith(saved,{style:0},milk,{search:'?preset='+slug+'&'+query});
  const look=bind(key,{sliders});
  for(const style of [undefined,1,2,undefined]){
   look.previewStyle(style);
   for(const [name,value] of Object.entries(expected))assert.equal(look.values[name],value,slug+' '+name);
  }
  assert.deepEqual(saved[key].edits,{});
  assert.equal(JSON.stringify(sliders),JSON.stringify(defaults));
 }
});

test('Inactive controls follow the selected source, camera, palette and flight',()=>{
 const show=PresetDetails.visible;
 for(const [slug,name,off,on] of [
  ['vfd','tubeMagnify',{tubeCamera:0},{tubeCamera:1}],
  ['vfd','tubeShot',{tubeCamera:1,tubeCalm:1},{tubeCamera:1,tubeCalm:0}],
  ['vfd','tubeBars',{model:32},{model:1}],
  ['vfd','tubeInfo',{model:32},{model:0}],
  ['vfd','tubeFX',{tubeProfile:1},{tubeProfile:1,tubeBurst:.5}],
  ['science-chladni','uniform:Sintonia',{'uniform:Escuta':1},{'uniform:Escuta':2}],
  ['science-duet','uniform:ganho',{'uniform:Fontes':0},{'uniform:Fontes':1}],
  ['zen-pond-garden','uniform:Intensidade',{'uniform:Filtro':0},{'uniform:Filtro':1}],
  ['zen-string-spiral','hue',{model:0},{model:4194304}],
  ['motion-study-02','saturation',{'uniform:Arranjo':0},{dynamicColor:true}],
  ['shader-fire','heatLoss',{model:0},{model:68}],
  ['shader-fire','emberFuel',{model:64},{model:136}],
  ['shader-fire','emberLight',{model:128},{model:64}],
  ['shader-saturn','warp',{saturnTrip:0,route:1},{saturnTrip:0,route:0}],
  ['shader-saturn','targets',{saturnTrip:1,visor:2},{saturnTrip:0,route:4,visor:2}],
  ['shader-saturn','scanStyle',{saturnTrip:2,musicMode:1,scans:1},{saturnTrip:1,musicMode:1,scans:1}],
  ['analog-rhythm','trail',{shot:5},{shot:4}]
 ]){
  assert.equal(show(slug,name,off),false,slug+' '+name);
  assert.equal(show(slug,name,on),true,slug+' '+name);
 }
 for(const key of ['fft-playground','see-sound','spectral-stereo','spectral-weave','spectral-wow','scope-bench','scope-phase']){
  assert.equal(show(key,'motion',{}),false,key);
  assert.equal(show(key,'light',{}),true,key);
 }
});

test('Optical fields preserve saved focus indices and keep defaults in every style',()=>{
 const vfd='file:presets/vfd.js',analog='file:presets/analog-rhythm.js';
 const saved={
  [vfd]:{edits:{0:{tubeFocus:2,tubeMesh:3},1:{tubeFocus:4,tubeFocusDistance:0.64,vuMask:2}}},
  [analog]:{edits:{0:{focus:0.4},1:{focalPlane:4,focusDistance:1.31,mesh:2,vuMask:4}}}
 };
 const style={style:0};
 const bind=bindWith(saved,style,milk,{search:''});
 const tube=bind(vfd),rack=bind(analog);
 assert.deepEqual(tube.fields.find(f=>f.name==='tubeFocus').options,
  ['Automático','Fósforo','Grade elétrica','Vidro','Manual']);
 assert.equal(tube.values.tubeFocus,2);
 assert.equal(tube.values.tubeMesh,3);
 assert.equal(rack.values.focus,0.4);
 assert.equal(tube.values.vuMask,0);
 assert.equal(rack.values.vuMask,0);
 style.style=1;
 tube.load();
 rack.load();
 assert.equal(tube.values.tubeFocus,4);
 assert.equal(tube.values.tubeFocusDistance,.64);
 assert.equal(rack.values.focalPlane,4);
 assert.equal(rack.values.focusDistance,1.31);
 assert.equal(rack.values.mesh,2);
 assert.equal(tube.values.vuMask,2);
 assert.equal(rack.values.vuMask,4);
 for(const [look,names] of [[tube,['tubeAperture','tubeInkSpread']],[rack,['inkSpread']]]){
  for(const name of names){
   const field=look.fields.find(f=>f.name===name);
   assert.equal(ControlScale.create(field).normalize(3),2);
   assert.equal(look.values[name],1);
  }
 }
});

test('The focus target and mesh follow each module without changing the stored choice',()=>{
 const {visible,focusLabels}=PresetDetails;
 const models=['scope','amber','studio','nocturne','trilogy','deck'];
 const previous=globalThis.PutsVFD;
 globalThis.PutsVFD={models,panels:{deck:{}}};
 try{
  const look={model:0,tubeFocus:2,tubeFace:0,tubeRim:.55};
  assert.equal(visible('vfd','tubeMesh',look),true);
  for(const [model,id] of models.entries())
   assert.equal(visible('vfd','vuMask',{model}),id==='studio'||id==='nocturne');
  assert.equal(visible('vfd','tubeFocusDistance',look),false);
  for(const model of [1,2,3])assert.equal(visible('vfd','tubeMesh',{...look,model}),false);
  assert.equal(visible('vfd','tubeInkSpread',{...look,model:1}),false);
  assert.deepEqual(focusLabels('vfd',{...look,model:1}),{1:'Máscara LCD',2:null});
  assert.deepEqual(focusLabels('vfd',{...look,model:2}),{1:'Escala do medidor',2:'Agulha'});
  assert.equal(visible('vfd','tubeControls',{...look,model:4}),false);
  for(const name of ['tubeFace','tubeRim','tubeControls']){
   assert.equal(visible('vfd',name,{...look,model:5}),false);
  }
  assert.equal(visible('vfd','tubeControls',{...look,model:5,tubeFace:6}),false);
  assert.equal(visible('vfd','tubeFocusDistance',{...look,tubeFocus:4}),true);
  assert.equal(look.tubeFocus,2);
 }finally{
  globalThis.PutsVFD=previous;
 }
 assert.deepEqual(focusLabels('analog-rhythm',{shot:1}),{1:'Escala do medidor',2:'Agulha'});
 assert.deepEqual(focusLabels('analog-rhythm',{shot:3}),{1:'Fósforo',2:'Grade elétrica'});
 for(const shot of [1,2,4,5,6,7,8])assert.equal(visible('analog-rhythm','mesh',{shot}),false);
 for(const shot of [0,3])assert.equal(visible('analog-rhythm','mesh',{shot}),true);
 for(let shot=0;shot<=8;shot++)assert.equal(visible('analog-rhythm','vuMask',{shot}),shot<=2);
 assert.equal(visible('analog-rhythm','analogInspect',{shot:0}),false);
 assert.equal(visible('analog-rhythm','analogInspect',{shot:3}),true);
 assert.equal(visible('analog-rhythm','orbit',{shot:3,analogInspect:1}),false);
 assert.equal(visible('analog-rhythm','orbit',{shot:0,analogInspect:1}),true);
 assert.equal(visible('analog-rhythm','focusDistance',{focalPlane:0}),false);
 assert.equal(visible('analog-rhythm','focusDistance',{focalPlane:4}),true);
});
