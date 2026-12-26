const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {scan,link,additions}=require('../scripts/parameter-sources.cjs');
require('../control-scale.js');
require('../controls-scenes.js');
require('../controls-variants.js');
require('../dj-controls.js');

test('source inventory finds a new embedded coefficient even if the field list stays identical',()=>{
 const fields=[{name:'uniform:amount'}];
 const source='uniform float amount; // @slider 0 4 .1 1\nvoid main(){ color=vec4(amount); }';
 const before=scan('a.frag',source);
 const changed=scan('a.frag',source.replace('vec4(amount)','vec4(amount*sin(.437*iTime))'));
 assert.deepEqual(link({fields},[before]).unused,[]);
 assert.deepEqual(link({fields},[changed]).unused,[]);
 assert.equal(before.candidates.length,0);
 assert.equal(changed.candidates[0][2],'.437');
 assert.equal(changed.candidates[0][0],2);
 const inventory=doc=>({files:{'a.frag':doc}});
 const added=additions(inventory(before),inventory(changed));
 assert.deepEqual(added.map(c=>[c.file,c.line,c.literal]),[['a.frag',2,'.437']]);
 const duplicate=scan('a.frag','float x=sin(.437*iTime)+cos(.437*iTime);');
 assert.equal(additions(inventory(changed),inventory(duplicate)).length,1);
});
test('a declaration and a comment do not constitute a consumer',()=>{
 const doc=scan('a.frag','uniform float power; // @slider 0 4 .1 2\n// power\nuniform float missing;\nvoid main(){ color=vec4(missing); }');
 const result=link({fields:[{name:'uniform:power'}]},[doc]);
 assert.deepEqual(result.unused,['uniform:power']);
 assert.equal(result.missing[0].name,'uniform:missing');
});
test('both outside regions stay reversible and precise even when the drag step is 1',()=>{
 const field=SceneControls.fields('aurora').find(f=>f.name==='lakeFrequency');
 const scale=ControlScale.create(field);
 for(const value of [-1973,-180,0,30,180,320,900,17212]){
  scale.include(value);
  assert.equal(scale.normalize(value),value);
  assert.equal(scale.value(scale.position(value)),value);
 }
 assert.ok(scale.expand(-1)<-1973);
 assert.ok(scale.expand(1)>17212);
 assert.equal(scale.normalize(-180.1234),-180.1234);
 assert.equal(scale.normalize(Infinity),undefined);
});
test('the useful interval is distinct from real limits and from the initial rail',()=>{
 const height=SceneControls.decorate('aurora',{name:'curtainHeight',min:.5,max:1.75,value:1,step:.01,detail:true});
 assert.equal(ControlScale.constrain(height,2),2);
 assert.equal(ControlScale.constrain(height,40),40);
 assert.ok(ControlScale.constrain(height,-2)>0);
 assert.ok(height.suggested.max<2);
 const count={min:2,max:160,suggested:{min:12,max:80},step:1,value:40};
 assert.deepEqual([1,8,95.6,800].map(v=>ControlScale.constrain(count,v)),[2,8,96,160]);
});
test('conditional fields follow variant and effect selection',()=>{
 const check=PutsPerformance.visible;
 assert.ok(check('shader-opal','uniform:ringSpeed',{model:2}));
 assert.ok(!check('shader-opal','uniform:ringSpeed',{model:1}));
 const values={'uniform:Arranjo':2,model:0};
 assert.ok(check('motion-studies','uniform:motionRosetteRate',values));
 assert.ok(!check('motion-studies','uniform:motionRosetteRate',{...values,model:22}));
});
test('MilkDrop multiplies or offsets the current equation and restores movement',()=>{
 const module=vm.runInNewContext(fs.readFileSync(require.resolve('../milkdrop.js'),'utf8')+'\nMilkDrop');
 const run=(dx,edits)=>{
  const frame={dx},computed={};
  module.applyControls(frame,module.normalizeControls(edits),computed);
  if(Object.keys(edits).length)assert.equal(computed.dx,dx);
  return frame.dx;
 };
 const multiply={'factor:dx':-3};
 assert.equal(run(.25,multiply),-.75);
 assert.equal(run(.125,multiply),-.375);
 assert.equal(run(.25,{'offset:dx':-1}),-.75);
 assert.equal(run(.25,{...multiply,dx:1}),1);
 assert.equal(run(.25,{}),.25);
 assert.equal(run(.125,{}),.125);
});
