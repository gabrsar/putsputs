const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../preset-settings.js'),'utf8');
const section=source.slice(source.indexOf(' const meters='),source.indexOf(' const variations='));
const {models,layouts,modelOptions}=new Function(section+';return {models,layouts,modelOptions}')();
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

test('Changing the flame preserves the simulation and both switches',()=>{
 const key='file:presets/shader-fire.js';
 const {choose,rows,effects}=options(key,{model:1});
 assert.deepEqual(effects,[5,6]);
 const cold=choose(1,rows[1],3)|16|32;
 const hot=choose(cold,rows[1],4);
 assert.equal(hot,1|8|16|32);
 assert.equal(options(key,{mods:hot,model:0}).value,hot);
 assert.equal(choose(hot,rows[0],0),8|16|32);
});

test('Camera and material have independent defaults in Menger',()=>{
 const {rows,selected,value}=options('file:presets/shader-menger.frag',{mods:15});
 assert.equal(selected(value,rows[0]),1);
 assert.equal(selected(value,rows[1]),3);
 assert.equal(value,5);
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

test('Mixing transitions inside the current look without rewriting its saved switches',()=>{
 const definitions=source.slice(source.indexOf(' const slider='),source.indexOf(' function refreshFilter'));
 const binding=source.slice(source.indexOf(' function bind('),source.indexOf(' const defaultTint='));
 const stageLook={style:0,mixing:true};
 const key='file:presets/polar-loom.js';
 const saved={[key]:{mods:2,edits:{}}};
 const bind=new Function('saved','stageLook','reducedMotion','randomItem',definitions+binding+';return bind')(
  saved,stageLook,{matches:false},items=>items[0]);
 const look=bind(key);
 for(let i=0;i<54;i++)look.advanceMix(.1);
 assert.equal(look.modelChanged(),false);
 for(let i=0;i<3;i++)look.advanceMix(.1);
 assert.equal(look.modelChanged(),true);
 look.commitModel();
 assert.notEqual(look.values.model,2);
 assert.equal(saved[key].mods,2);
 look.resetMix();
 look.commitModel();
 assert.equal(look.values.model,2);
});
