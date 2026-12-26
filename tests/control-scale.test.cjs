const assert=require('node:assert/strict');
const test=require('node:test');
require('../control-scale.js');
const field={name:'strength',min:0,max:2,value:1,step:.01};
test('80% suggested, 15% acceptable, 5% expanding, with direct entry beyond the rail',()=>{
 const s=ControlScale.create(field);
 assert.equal(s.value(.8),2);
 assert.equal(s.value(.95),4);
 assert.equal(s.position(2),.8);
 assert.ok(Math.abs(s.position(4)-.95)<1e-12);
 assert.equal(s.zone(2),0);
 assert.equal(s.zone(4),1);
 assert.equal(s.zone(8),2);
 assert.equal(s.value(s.position(8)),8);
 assert.equal(s.normalize(12345.678),12345.678);
 assert.equal(s.normalize(Infinity),undefined);
 assert.equal(s.normalize(NaN),undefined);
 assert.equal(s.normalize(1e80),undefined);
});
test('signed ranges keep zero centered with expansion at both ends',()=>{
 const s=ControlScale.create({...field,min:-1});
 assert.equal(s.position(0),.5);
 for(const n of [-6,-2,-1,-.3,0,1,2,4,7])assert.equal(s.value(s.position(n)),n);
});
test('frequency and resource controls enforce their real limits',()=>{
 const s=ControlScale.create({...field,min:20,max:20000,bounded:true,log:true,step:1});
 assert.equal(s.value(.5),632);
 assert.equal(s.normalize(-10),20);
 assert.equal(s.normalize(40000),20000);
 assert.equal(s.value(1),20000);
});
test('a single remaining FFT cutoff maps to a finite position',()=>{
 const s=ControlScale.create({min:20,max:20,step:1,value:20,log:true,bounded:true});
 assert.equal(s.position(20),0);
 assert.equal(s.value(.75),20);
 assert.deepEqual(s.picks,[20]);
});
test('suggestions on bipolar controls stay inside the central range',()=>{
 const s=ControlScale.create({...field,min:-1,max:1,value:0});
 assert.deepEqual(s.picks,[-1,-.5,0,.5,1]);
});

test('Asas carries precise signed YOLO values through both finite rail ends',()=>{
 require('../preset-details.js');
 const fields=[...PresetDetails.asasCommon,...PresetDetails.fieldsFor('file:presets/asas-de-luz.js')];
 assert.equal(fields.length,68);
 for(const f of fields){
  const s=ControlScale.create(f);
  assert.equal(s.normalize(1e100),f.max,f.name);
  assert.equal(s.normalize(-1e100),f.min,f.name);
  assert.equal(s.value(0),f.min,f.name);
  assert.equal(s.value(1),f.max,f.name);
  if(!f.yolo)continue;
  assert.equal(s.zone(f.max),2,f.name);
  assert.equal(s.zone(f.factoryValue),0,f.name);
  if(f.min<0){
   assert.equal(s.zone(f.min),2,f.name);
   assert.equal(s.value(.5),0,f.name);
   assert.equal(s.position(0),.5,f.name);
  }
  let previous=f.min;
  for(let tick=0;tick<=1000;tick++){
   const v=s.value(tick/1000);
   assert.ok(Number.isFinite(v)&&v>=previous&&v<=f.max,f.name+' @ '+tick);
   assert.ok(Math.abs(s.value(s.position(v))-v)<=f.step+1e-8,f.name);
   previous=v;
  }
 }
});
