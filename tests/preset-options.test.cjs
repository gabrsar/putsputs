const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const modeSource=fs.readFileSync(require.resolve('../preset-modes.js'),'utf8');
const source=fs.readFileSync(require.resolve('../preset-settings.js'),'utf8');
const section=source.slice(source.indexOf(' const meters='),source.indexOf(' const variations='));
const {models,layouts,modelOptions,restoreModel}=new Function(section+';return {models,layouts,modelOptions,restoreModel}')();
const options=(key,record)=>modelOptions(key,models[key].slice(1),record,false);

test('Factory parameters are bounded, link-aware and independent of Travessia styling',()=>{
 const definitions=modeSource+source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
 const sceneSettings=source.slice(source.indexOf(' const worlds='),source.indexOf(' // Named choices are variants by default.'));
 const binding=source.slice(source.indexOf(' function bind('),source.indexOf(' const defaultTint='));
 const key='file:presets/fabrica.js',saved={[key]:{factory:{bots:.5},edits:{}}};
 const stageLook={style:0};
 const location={search:'?preset=fabrica&factory-density=0&factory-attacks=2&factory-pollution=NaN&factory-cycle=0&factory-events=4'};
 const bind=new Function('saved','stageLook','location',definitions+sceneSettings+binding+';return bind')(saved,stageLook,location);
 const look=bind(key);
 assert.deepEqual(look.values.journey,{traveler:'1',character:'male',pace:'walk',action:'auto'});
 location.search='?preset=fabrica&pace=music';
 assert.equal(bind(key).values.journey.pace,'walk');
 const factory={density:0,attacks:2,bots:.5,pollution:1,cycle:0,events:3};
 assert.deepEqual(look.values.factory,factory);
 assert.deepEqual(look.fields.filter(field=>field.factory).map(field=>field.name),Object.keys(factory));
 stageLook.style=1;look.load();
 assert.equal(look.fieldValue('bots'),.5);
 assert.deepEqual(look.values.factory,factory);
 location.search='?preset=fabrica&world=jade&travel=shuffle&character=alien&pace=jog&action=push&traveler=0';
 assert.deepEqual(bind(key).values.journey,{traveler:'0',character:'alien',pace:'jog',action:'push'});
 saved[key].journey={traveler:'1',character:'neutral',pace:'sprint',action:'carry'};
 location.search='?preset=travessia&world=fabrica&character=female&pace=walk&action=think';
 assert.deepEqual(bind(key).values.journey,saved[key].journey);
 const journey=bind('file:presets/travessia.js');
 assert.equal(journey.values.journey.world,'fabrica');
 assert.equal(journey.values.journey.character,'female');
 assert.equal(journey.values.journey.action,'think');
 assert.equal(journey.values.journey.travel,'auto');
 assert.equal(journey.values.factory,undefined);
});

test('Every model has one control and older single selections survive',()=>{
 const seen=new Set();
 for(const [key,[field,...labels]] of Object.entries(models)){
  for(let model=0;model<labels.length;model++){
   const {packed,value,rows,effects}=options(key,key.endsWith("shader-storm.js")?{mods:model?1<<(model-1):0}:{model});
   if(packed)seen.add(key.slice(5).split('/').pop().split('.')[0]);
   const ids=rows.flat().filter(Boolean).concat(effects).sort((a,b)=>a-b);
   if(key.endsWith('/relativistic-odyssey.js')){
    assert.deepEqual(ids,[7,9,12,13,15]);
    assert.equal(value,model||12);
    continue;
   }
   assert.deepEqual(ids,labels.flatMap((label,i)=>i&&label?[i]:[]),key);
   // Nebula Fall opens Mandala for the legacy Nebular Afterglow selection (0).
   if(!packed)assert.equal(value,key.endsWith('/shader-nebula-family.js')&&model===0?1:model,key);
   else if(model&&labels[model])assert.ok(value&(1<<(model-1)),key);
   else assert.equal(value,key.endsWith("shader-aperture-run.js")?240:0);
  }
 }
 assert.deepEqual(seen,new Set(Object.keys(layouts)));
});

test('Zen retires local dithering without shifting variants or effects',()=>{
 const key='file:presets/zen-string-spiral.frag';
 const drawing=65536,effects=131072|4194304;
 const result=options(key,{mods:drawing|effects|240});
 assert.deepEqual(result.rows,[[0,10,11,12,13,14,15,16,17,1,2,9]]);
 assert.deepEqual(result.effects,[18,19,20,21,22,23]);
 assert.equal(result.value,drawing|effects);
 assert.equal(options(key,{mods:65552}).value,65536);
});

test('Orbital peaks discard retired weather flags and preserve the saved look',()=>{
 const key='file:presets/wireframe-peaks.js';
 const look=32|64|256|1024;
 const {value,rows,effects}=options(key,{mods:look|3});
 assert.equal(value,look);
 assert.deepEqual(rows,[[0,5],[0,3,9],[0,10,11]]);
 assert.deepEqual(effects,[4,6,7,8]);
});

test('Fire keeps temperature and simulation when retiring wind and sparks',()=>{
 const key='file:presets/shader-fire.js';
 const {choose,rows,effects}=options(key,{model:1});
 assert.deepEqual(effects,[]);
 const cold=choose(1,rows[1],3);
 const hot=choose(cold,rows[1],4);
 assert.equal(hot,1|8);
 assert.equal(options(key,{mods:hot|16|32,model:0}).value,hot);
 assert.equal(choose(hot,rows[0],0),8);
 assert.deepEqual(rows,[[0,1,2,7,8],[0,3,4]]);
 assert.equal(choose(hot,rows[0],7),64|8);
 assert.equal(choose(64|4,rows[0],8),128|4);
});

test('Camera and material have independent defaults in Menger',()=>{
 const {rows,selected,value}=options('file:presets/shader-menger.frag',{mods:15});
 assert.equal(selected(value,rows[0]),1);
 assert.equal(selected(value,rows[1]),3);
 assert.equal(value,5);
});

test('Odyssey effect switches default on and preserve the saved visor and camera',()=>{
 const key='file:presets/relativistic-odyssey.js';
 const definitions=modeSource+source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
 const binding=source.slice(source.indexOf(' function bind('),source.indexOf(' const defaultTint='));
 const saved={};
 const bind=new Function('saved','stageLook',definitions+binding+';return bind')(saved,{style:0,levels:{}});
 const look=bind(key);
 assert.deepEqual(look.fields.filter(f=>f.effectSwitch).map(f=>f.name),['vignette','visor']);
 assert.equal(look.values.vignette,1);
 assert.equal(look.values.visor,1);
 saved[key].model=8;
 saved[key].edits[0]={visor:0};
 const restored=bind(key);
 assert.equal(restored.values.model,8);
 assert.equal(restored.values.visor,0);
 assert.equal(restored.values.vignette,1);
 saved[key].edits[0]={vignette:0,visor:1};
 restored.load();
 assert.equal(restored.values.vignette,0);
 assert.equal(restored.values.visor,1);
 assert.equal(restored.values.model,8);
});

test('Odyssey keeps legacy cabin links outside the five journeys',()=>{
 const key='file:presets/relativistic-odyssey.js',labels=models[key].slice(1);
 const record={model:14};
 restoreModel(key,labels,record);
 const {rows,value}=options(key,record);
 assert.equal(value,14);
 assert.equal(rows[0].includes(14),false);
 assert.deepEqual(rows[0],[12,9,15,7,13]);
 assert.equal(labels[15],'Black hole scenery');
});

test('Odyssey keeps the metric independent of styling and supports overriding Ergosphere spin',()=>{
 const key='file:presets/relativistic-odyssey.js';
 const definitions=modeSource+source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
 const binding=source.slice(source.indexOf(' function bind('),source.indexOf(' const defaultTint='));
 const saved={[key]:{model:5,edits:{}}};
 const {bind,limitPartner}=new Function('saved','stageLook',definitions+binding+';return {bind,limitPartner}')(saved,{style:2,levels:{}});
 const look=bind(key);
 assert.deepEqual([look.values.spin,look.values.charge,look.values.magnetism],[.84,0,0]);
 saved[key].edits[2]={spin:0,charge:.6,magnetism:.75};
 look.load();
 assert.deepEqual([look.values.spin,look.values.charge,look.values.magnetism],[0,.6,.75]);
 assert.equal(limitPartner(.6,-.95),-.8);
 assert.equal(limitPartner(-.8,.95),.6);
 assert.equal(limitPartner(1,.95),0);
});

test('Style, intensity and common edits carry across presets',()=>{
 const definitions=modeSource+source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
 const binding=source.slice(source.indexOf(' function bind('),source.indexOf(' const defaultTint='));
 const stageLook={style:0,levels:{}};
 const bind=new Function('saved','stageLook',definitions+binding+';return bind')({},stageLook);
 const look=bind('test');
 const original={...look.values};
 for(const [index,key,light] of [[1,'calm',.68],[2,'vivid',1.1],[3,'night',.09]]){
  look.previewStyle(index);
  assert.equal(look.values.light,light);
  stageLook.levels[key]=0;
  look.load();
  assert.deepEqual(look.values,original);
  stageLook.levels[key]=50;
  look.load();
  assert.ok(Math.abs(look.values.light-(1+light)/2)<.006);
 }
 stageLook.levels.night=100;
 look.previewStyle(1);
 assert.equal(look.values.light,.84);
 look.previewStyle(3);
 assert.equal(look.values.light,.09);
 stageLook.style=2;
 stageLook.edits={2:{light:1.3}};
 const next=bind('another-preset');
 assert.equal(next.visibleStyle,2);
 assert.equal(next.values.light,1.3);
});

test('Storm restores the old weather, including a cloud-only sky and flashes without bolts',()=>{
 const key='file:presets/shader-storm.js';
 const old=[112,16,96,64,0,97,98,100,104,496];
 old.forEach((expected,model)=>assert.equal(options(key,{model}).value,expected));
 const {choose,rows,effects}=options(key,{model:0});
 assert.deepEqual(effects,[5,6,7,8,9]);
 for(let flags=0;flags<32;flags++){
  for(const sky of rows[0]){
   const value=choose(flags<<4,rows[0],sky);
   assert.equal(value>>4,flags);
   assert.equal(options(key,{model:0,mods:value}).value,value);
  }
 }
});

test('Shuffle picks one look on load and keeps it until the next selection',()=>{
 const definitions=modeSource+source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
 const binding=source.slice(source.indexOf(' function bind('),source.indexOf(' const defaultTint='));
 const stageLook={style:0};
 const key='file:presets/polar-loom.js';
 const saved={[key]:{mods:2,edits:{}}};
 const bind=new Function('saved','stageLook','reducedMotion','randomItem',definitions+binding+';return bind')(
  saved,stageLook,{matches:false},items=>items[0]);
 const look=bind(key,null,true);
 const initial=look.values.model;
 assert.equal(look.advanceMix,undefined);
 assert.equal(look.modelChanged(),false);
 look.commitModel();
 assert.equal(look.values.model,initial);
 assert.equal(saved[key].mods,2);
 assert.equal(bind(key).values.model,2);
});

test('Shuffle warms only the next eligible preset and waits for the fixed boundary',async()=>{
 const vm=require('node:vm');
 const librarySource=fs.readFileSync(require.resolve('../preset-library.js'),'utf8');
 const clock=librarySource.slice(librarySource.indexOf('  let revision=0,loading='),librarySource.indexOf("  const credit=document.getElementById('visual-credit')"));
 let now=0;
 const events=[],hints=[],timers=new Map(),picker={value:'15',style:{setProperty(){}}};
 const features={revision:1,db:-15,shape:[0,1]};
 const context={
  performance:{now:()=>now},window:{navigator:{connection:{}}},a:{features},select:{value:'file:a'},
  library:['file:a','file:b','file:c'],entryValue:value=>value,included:()=>true,inDeck:()=>true,slot:value=>value,available:()=>true,
  getCode:async value=>value,MilkDrop:{isPreset:()=>false},ShaderStudio:{isShader:()=>true},
  StageRenderer:{warm:code=>hints.push([now,code])},
  matchMedia:()=>({matches:false}),CustomEvent:class{},setInterval:(fn,ms)=>timers.set(ms,fn),
  document:{hidden:false,addEventListener(){},dispatchEvent(){},
   getElementById:id=>id==='shuffle-interval'?picker:{checked:false,addEventListener(){}}},
  log:(value,detail)=>events.push([now,value,detail.randomizeLook])
 };
 vm.runInNewContext(clock+';function load(value,detail){select.value=value;log(value,detail);schedule();}',context);
 picker.onchange();
 for(now=500;now<=30500;now+=500){
  features.db=now%4000<2000?-12:-90;
  features.shape.reverse();
  context.a.gpuFrameMs=now<12000?17:5;
  context.window.navigator.connection.saveData=now>=25000;
  timers.get(500)();
  await new Promise(resolve=>setImmediate(resolve));
 }
 assert.deepEqual(events.map(([time,,randomized])=>[time,randomized]),[[0,true],[15000,true],[30000,true]]);
 assert.notEqual(events[0][1],events[1][1]);
 assert.deepEqual(hints,[[12000,events[1][1]]]);
});

test('musical switches stack, mute and restore without changing geometry',()=>{
 const f=options('file:presets/fractal-julia.js',{mods:1043});
 let v=f.value;
 for(const id of [12,13,15,16,17,18,19])v=f.toggle(v,id);
 assert.equal(v,19);
 for(const id of [11,12,13,15,16,17,18,19])assert.ok(f.enabled(v,id));
 v=f.toggle(v,14);
 assert.equal(v,8192+19);
 assert.equal(f.toggle(v,12),2048+19);
 const a=options('file:presets/arrays.js',{mods:640});
 assert.ok(a.enabled(640,15));
 assert.equal(a.toggle(a.toggle(640,15),15),640);
});

test('Card previews keep stage settings intact until a variant is selected',()=>{
 const cards=source.slice(source.indexOf(' function cardVariants('),source.indexOf(' function bind('));
 const key='file:presets/terrain-history.js';
 const saved={[key]:{mods:1,edits:{}}};
 let writes=0;
 const variants=new Function('saved','save','storageKey',section+cards+';return cardVariants')(saved,()=>writes++,'test')(key);
 assert.deepEqual(variants.map(v=>v.params.terrainMode),[1,0,3,5,9]);
 assert.equal(saved[key].mods,1);
 assert.equal(writes,0);
 variants.at(-1).select();
 assert.equal(saved[key].mods,9);
 assert.equal(writes,1);
});

test('style interruption preserves the current hue and speed and lands exactly on target',()=>{
 const definitions=modeSource+source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
 const binding=source.slice(source.indexOf(' function bind('),source.indexOf(' const defaultTint='));
 let tick,now=0;
 const stageLook={style:0,levels:{},edits:{0:{hue:170},1:{hue:-170}}};
 const bind=new Function('saved','stageLook','requestAnimationFrame','performance',`
  const reducedMotion={matches:false},$=()=>null,stage={hasAttribute:()=>false},styleDuration=780;
  const mix=(a,b,t)=>a+(b-a)*t,cancelAnimationFrame=()=>{},refreshFilter=()=>{};
  ${definitions}
  ${binding}
  return bind;
 `)({},stageLook,fn=>{tick=fn;return 1;},{now:()=>now});
 const look=bind('test');
 look.previewStyle(1,true);
 tick(now=390);
 assert.equal(look.values.hue,180);
 assert.ok(Math.abs(look.values.motion-Math.sqrt(.35))<1e-6);
 const current={...look.values};
 look.previewStyle(2,true);
 assert.deepEqual(look.values,current);
 tick(now+780);
 assert.equal(look.values.hue,20);
 assert.equal(look.values.motion,1.2);
});

test('The unified music wall restores both old offsets, route and instrument switches',()=>{
 const key='file:presets/shader-aperture-run.js';
 for(const id of [9,10,11]){
  const record={model:id,mods:2048|128|8|(1<<(id-1))};
  restoreModel(key,models[key].slice(1),record);
  assert.equal(record.model,9);
  assert.equal(options(key,record).value,2048|128|8|256);
 }
});

test('Stellar Drift removes the planet while preserving the saved galaxy bit',()=>{
 const key='file:presets/shader-nebula-drift.js';
 assert.deepEqual(options(key,{mods:3}).effects,[2]);
 const {rows,choose}=options(key,{mods:2});
 assert.deepEqual(rows,[[0,3]]);
 assert.equal(choose(2,rows[0],3),6);
 assert.equal(choose(6,rows[0],0),2);
 for(const mods of [0,1,2,3,4,5,6,7])assert.equal(options(key,{mods}).value,mods&6);
});

test('Travessia restores and validates character, performance and all paces',()=>{
 const definitions=source.slice(source.indexOf(' const worlds='),source.indexOf(' function journeyControls('));
 const options=new Function(definitions+';return journeyOptions')();
 const defaults=options();
 assert.equal(defaults.character,'male');
 assert.equal(defaults.action,'auto');
 assert.equal(defaults.traveler,'1');
 const characters=['male','female','neutral','alien'];
 const actions=['auto','contemplate','despair','pull','push','carry','think','fear','escape','recover','tired','stumble','relief','second'];
 const paces=['music','slow','walk','run','jog','sprint'];
 for(const [name,values] of Object.entries({character:characters,action:actions,pace:paces})){
  for(const value of values){
   const params=new URLSearchParams({[name]:value,traveler:'0'});
   const restored=options({},params);
   assert.equal(restored[name],value);
   assert.equal(restored.traveler,'0');
   assert.equal(options(restored)[name],value);
  }
  assert.equal(options({[name]:'invalid'},new URLSearchParams({[name]:'invalid'}))[name],defaults[name]);
 }
 assert.equal(options({character:'female'},new URLSearchParams('character=alien')).character,'alien');
});

test('Retired perspective displays restore Prism without renumbering other VFD looks',()=>{
 const key='file:presets/vfd.js',labels=models[key].slice(1);
 for(const model of [19,23,29,30,33,34,35,36,37,38]){
  const record={model};
  restoreModel(key,labels,record);
  assert.equal(record.model,model===19||model===23?29:model);
  const row=options(key,record).rows[0];
  assert.equal(row.length,37);
  assert.ok(!row.includes(19)&&!row.includes(23)&&row.includes(29));
 }
});

test('Ícaro opens in Rhythm, keeps eight fixed scene IDs and restores retired selections to OSC Reactor',()=>{
 const key='file:presets/reator.js',labels=models[key].slice(1),kept=[0,1,3,4,9,11,12,14,15];
 assert.equal(labels[0],'Rhythm');
 for(const model of [undefined,...Array.from({length:26},(_,i)=>i)]){
  const record={model};
  restoreModel(key,labels,record);
  const {rows,value}=options(key,record);
  assert.deepEqual(rows,[kept]);
  assert.equal(value,kept.includes(model??0)?model??0:1);
  assert.ok(labels[value]);
 }
});
