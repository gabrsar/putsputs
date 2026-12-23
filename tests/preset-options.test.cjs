const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../preset-settings.js'),'utf8');
const section=source.slice(source.indexOf(' const meters='),source.indexOf(' const variations='));
const {models,layouts,modelOptions,restoreModel}=new Function(section+';return {models,layouts,modelOptions,restoreModel}')();
const options=(key,record)=>modelOptions(key,models[key].slice(1),record,false);

test('Every model has one control and older single selections survive',()=>{
 const seen=new Set();
 for(const [key,[field,...labels]] of Object.entries(models)){
  for(let model=0;model<labels.length;model++){
   const {packed,value,rows,effects}=options(key,key.endsWith("shader-storm.js")?{mods:model?1<<(model-1):0}:{model});
   if(packed)seen.add(key.slice(5).split('/').pop().split('.')[0]);
   const ids=rows.flat().filter(Boolean).concat(effects).sort((a,b)=>a-b);
   assert.deepEqual(ids,labels.flatMap((label,i)=>i&&label?[i]:[]),key);
   if(!packed)assert.equal(value,model);
   else if(model&&labels[model])assert.ok(value&(1<<(model-1)),key);
   else assert.equal(value,key.endsWith("shader-aperture-run.js")?240:0);
  }
 }
 assert.deepEqual(seen,new Set(Object.keys(layouts)));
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
});

test('Camera and material have independent defaults in Menger',()=>{
 const {rows,selected,value}=options('file:presets/shader-menger.frag',{mods:15});
 assert.equal(selected(value,rows[0]),1);
 assert.equal(selected(value,rows[1]),3);
 assert.equal(value,5);
});

test('Odyssey effect switches default on and preserve the saved visor and camera',()=>{
 const key='file:presets/relativistic-odyssey.js';
 const definitions=source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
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

test('Style, intensity and common edits carry across presets',()=>{
 const definitions=source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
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
 const definitions=source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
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

test('Fixed shuffle intervals ignore musical changes and only randomize at the boundary',()=>{
 const vm=require('node:vm');
 const librarySource=fs.readFileSync(require.resolve('../preset-library.js'),'utf8');
 const clock=librarySource.slice(librarySource.indexOf('  let revision=0,loading='),librarySource.indexOf("  const credit=document.getElementById('visual-credit')"));
 let now=0;
 const events=[],timers=new Map(),picker={value:'15',style:{setProperty(){}}};
 const features={revision:1,db:-15,shape:[0,1]};
 const context={
  performance:{now:()=>now},window:{},a:{features},select:{value:'a'},
  library:['a','b','c'],entryValue:value=>value,included:()=>true,available:()=>true,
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
  timers.get(500)();
 }
 assert.deepEqual(events.map(([time,,randomized])=>[time,randomized]),[[0,true],[15000,true],[30000,true]]);
 assert.notEqual(events[0][1],events[1][1]);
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
 const definitions=source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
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
