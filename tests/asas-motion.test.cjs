const assert=require('node:assert/strict');
const test=require('node:test');
require('../preset-details.js');
const fields=[...PresetDetails.asasCommon,...PresetDetails.fieldsFor('file:presets/asas-de-luz.js')];
const base=Object.fromEntries(fields.map(f=>[f.name,f.factoryValue]));
const wave=(mode,amplitude=1,period=4,phase=0)=>({mode,amplitude,period,phase});
const create=(overrides={})=>PresetDetails.createAsasMotion({...base,...overrides},{edits:{}},()=>0);
test('six motion sources share animation time, including slow motion and paused edits',()=>{
 const osc=create({animationSpan:4});
 for(const mode of Object.keys(PresetDetails.motionModes)){
  osc.set('wingTwist',wave(mode));
  assert.equal(osc.sample(0).wingTwist,1+({sin:0,cos:1,iTime:0,triangle:-1,saw:-1,square:1})[mode]);
 }
 osc.set('wingTwist',wave('sin'));
 assert.equal(osc.sample(4).wingTwist,2);
 assert.equal(osc.sample(0).wingTwist,2);
 osc.set('wingTwist',wave('sin',2,4,180));
 assert.equal(osc.sample(0).wingTwist,-1);
 osc.set('wingTwist',wave('iTime',2,1));
 assert.equal(osc.sample(2).wingTwist,4);
 osc.set('wingTwist',null);
 assert.equal(osc.sample(0).wingTwist,base.wingTwist);
});
test('modulation respects every hard limit, wraps angles and preserves the base',()=>{
 const osc=create();
 for(const f of fields)osc.set(f.name,wave('cos',1e7));
 for(const dt of [0,1,2,125,5000]){
  const params=osc.sample(dt);
  for(const f of fields){
   const v=params[f.name];
   assert.ok(v>=f.min&&v<=f.max,f.name);
   if(f.step===1)assert.ok(Number.isInteger(v));
  }
 }
 osc.replace({hue:wave('iTime',360,1),wingStrands:wave('bad'),terrainRate:wave('cos',1,0)});
 assert.ok(!osc.read().wingStrands&&!osc.read().terrainRate);
 osc.replace({});
 assert.deepEqual(osc.sample(0),base);
 const hue=create({hue:170});
 hue.set('hue',wave('cos',30));
 assert.equal(hue.sample(0).hue,-160);
});
test('style-specific overrides can return to fixed even with a moving project default',()=>{
 const previous=globalThis.PutsAsasDefaults;
 try{
  globalThis.PutsAsasDefaults={modulations:{wingTwist:wave('cos')}};
  let style=0;
  const record={edits:{}};
  const osc=PresetDetails.createAsasMotion({...base},record,()=>style);
  assert.equal(osc.sample(0).wingTwist,2);
  osc.set('wingTwist',null);
  assert.equal(osc.sample(0).wingTwist,1);
  assert.ok(!osc.matches(osc.defaults()));
  style=1;
  assert.ok(osc.matches(osc.defaults()));
  assert.equal(osc.sample(0).wingTwist,2);
 }finally{globalThis.PutsAsasDefaults=previous}
});
test('moving spectral grid holds between samples, including on pause, but accepts edits',()=>{
 const osc=create();
 osc.set('terrainRate',wave('iTime',1,1));
 const first=osc.sample(.01).terrainRate;
 assert.equal(osc.sample(.05).terrainRate,first);
 assert.equal(osc.sample(0).terrainRate,first);
 osc.set('terrainRate',wave('iTime',2,1));
 assert.equal(osc.sample(0).terrainRate,base.terrainRate+.12);
 assert.equal(osc.sample(.1).terrainRate,base.terrainRate+.32);
});
