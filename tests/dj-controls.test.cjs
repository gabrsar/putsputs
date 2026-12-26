const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
require('../dj-controls.js');
require('../dj-presets.js');
require('../preset-details.js');
const milk=vm.runInNewContext(fs.readFileSync(require.resolve('../milkdrop.js'),'utf8')+'\nMilkDrop');
test('declarative controls retain the original binding and respect dependencies',()=>{
 const profile={lead:['wind'],fields:[{name:'wind',min:-2,max:2,step:.01,value:0,group:'motion',label:'Vento',hint:'Sopra as folhas.'}],when:{wind:{season:2}}};
 PutsPerformance.register('test-leaves',profile);
 assert.throws(()=>PutsPerformance.register('test-leaves',profile));
 const key='file:presets/test-leaves.js';
 const original={name:'season',options:['A','B','C'],min:0,max:2,value:0,step:1};
 const fields=PutsPerformance.fieldsFor(key,[original]);
 assert.equal(fields[0],original);
 assert.equal(fields[1].bounded,true);
 assert.equal(PresetDetails.visible('test-leaves','wind',{season:0}),false);
 assert.equal(PresetDetails.visible('test-leaves','wind',{season:2}),true);
 assert.deepEqual(PutsPerformance.motionFields(fields,key).map(f=>f.name),['wind']);
 assert.equal(PutsPerformance.fieldsFor('local:other',[original]).length,1);
});
test('a momentary gesture overrides one frame stream and never writes a preset or a saved wave',()=>{
 const fields=[{name:'uniform:phase',min:-180,max:180,step:.1,unit:'°'},{name:'uniform:ink',min:0,max:1,step:.01},
  {name:'resolution',min:1,max:2,step:.1},{name:'samples',step:1},{name:'uniform:Mode',options:['A','B']}];
 const values={'uniform:phase':165,'uniform:ink':.3,light:1};
 const record={edits:{}};
 const osc=PresetDetails.createMotion(values,record,()=>0,PutsPerformance.motionFields(fields,'local:probe'));
 assert.equal(osc.sample(0),values);
 for(const name of ['resolution','samples','uniform:Mode'])assert.equal(osc.accepts(name),false);
 osc.set('uniform:phase',{mode:'sin',amplitude:30,phase:0,period:4});
 const before=JSON.stringify(record);
 assert.equal(osc.sample(1)['uniform:phase'],-165);
 osc.hold('uniform:phase',42);
 assert.equal(osc.sample(0)['uniform:phase'],42);
 assert.equal(osc.sample(1)['uniform:phase'],42);
 osc.hold();
 assert.equal(osc.sample(0)['uniform:phase'],165);
 assert.equal(JSON.stringify(record),before);
 assert.equal(values['uniform:phase'],165);
 assert.equal(PresetDetails.originalValues.get(osc.sample(0)),values);
 assert.equal('animationStep' in osc.sample(0),false);
});
test('offsets follow MilkDrop formulas, zero stays neutral, legacy fixed values win on import',()=>{
 const saved=milk.normalizeControls({'offset:rot':-.04,'offset:warp':0,zoom:1.012,'offset:zoom':.1,'offset:bad':.2,unknown:.6});
 assert.deepEqual({...saved},{'offset:rot':-.04,'offset:warp':0,zoom:1.012});
 for(const rot of [.3,.12,-.3]){
  const frame={rot,warp:10,zoom:1.1},computed={};
  milk.applyControls(frame,saved,computed);
  assert.equal(frame.rot,rot-.04);
  assert.equal(frame.warp,10);
  assert.equal(frame.zoom,1.012);
  assert.equal(computed.rot,rot);
 }
 const zero={decay:.92};
 milk.applyControls(zero,{'offset:decay':.3},{});
 assert.equal(zero.decay,1);
 assert.equal(milk.normalizeControls({wave_a:0}).wave_a,0);
 assert.equal(PresetDetails.milkVisible('milkdrop-acid-wiring','wave_scale',{'offset:wave_a':.4}),true);
 assert.equal(PresetDetails.milkVisible('local:test','wave_scale',{wave_a:0}),false);
 assert.equal(PresetDetails.milkVisible('local:test','wave_scale',{wave_a:0,'offset:wave_scale':.4}),true);
});
test('a specialized control follows the active algorithm',()=>{
 assert.equal(PresetDetails.visible('shader-opal','uniform:opalSpectralGain',{model:0}),false);
 assert.equal(PresetDetails.visible('shader-opal','uniform:opalSpectralGain',{model:6}),true);
 assert.equal(PresetDetails.visible('shader-aperture-run','flightPace',{model:2048}),false);
});
test('live accents stay in the musical range and make small moves on feedback',()=>{
 const wing={name:'wingStretch',min:-1e5,max:1e5,step:.01,suggested:{min:.2,max:1.6}};
 const press=v=>PutsPerformance.accent(wing,v,'file:presets/asas-de-luz.js');
 assert.equal(press(1),1.5);
 assert.equal(press(1.5),1.5);
 for(const v of [-1e5,0,1,1.59,1e5])assert.ok(press(v)>=.2&&press(v)<=1.6);
 const rot={name:'milk:rot',min:-.2,max:.2,step:.001};
 assert.equal(PutsPerformance.accent(rot,.01,'local:eddy'),.028);
 assert.equal(PutsPerformance.accent(rot,.2,'local:eddy'),.182);
});
test('explicit accents follow the playing note, including reductions and zero',()=>{
 const configured=(id,name)=>PutsPerformance.profileFor(id).accent[name];
 assert.equal(configured('zen-string-spiral','uniform:grafite'),.96);
 assert.equal(configured('motion-study-11','uniform:midSwing'),-1);
 assert.equal(configured('kaleido-liquid','flowRate'),0);
 assert.ok(configured('quinta-fundicao','descent')<1/3);
 for(const [slug,name] of [['visual','orbitSweep'],['shader-saturn','lensZoom'],['asas-de-luz','wingStretch']]){
  const profile=PutsPerformance.profileFor(slug);
  assert.ok(profile.lead.includes(name));
  assert.ok(Number.isFinite(profile.accent[name]));
 }
});
test('momentary factory values and discrete controls never modify the authoring object or accept a wave',()=>{
 const values={factory:{events:1,pollution:.6},count:3};
 const fields=[{name:'events',min:0,max:3,factory:true},{name:'count',min:0,max:6,step:1}];
 const m=PresetDetails.createMotion(values,{edits:{}},()=>0,[],false,fields);
 assert.ok(m.canHold('events')&&!m.accepts('events')&&m.canHold('count')&&!m.accepts('count'));
 m.hold('events',2.55);
 const frame=m.sample(.1);
 assert.deepEqual(frame.factory,{events:2.55,pollution:.6});
 assert.equal(frame.events,undefined);
 assert.equal(values.factory.events,1);
 m.hold();assert.equal(m.sample(0),values);
 m.hold('count',5);
 assert.equal(m.sample(.1).count,5);
 assert.equal(m.sample(.1).factory,values.factory);
 m.hold();assert.equal(m.sample(.1).count,3);
});
test('a MilkDrop pad follows the equation, respects existing offsets and keeps inversions bounded',()=>{
 const rotation={delta:.02};
 for(const value of [-.1,.1,.2]){
  const frame={rot:value};
  milk.applyControls(frame,{'offset:rot':-.01},{});
  assert.ok(Math.abs(milk.cueValue('rot',frame.rot,rotation)-value-.01)<1e-10);
  assert.equal(frame.rot,value-.01);
 }
 assert.equal(milk.cueValue('rot',.08,{invert:.018}),-.08);
 assert.equal(milk.cueValue('rot',0,{invert:.018}),-.018);
 assert.equal(milk.cueValue('zoom',.66,{delta:.018}),.678);
 assert.equal(milk.cueValue('decay',.99,{delta:.05}),1);
 assert.equal(milk.cueValue('warp',.4,{delta:NaN}),.4);
});
