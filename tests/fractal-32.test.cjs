const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8');
const draw=new Function('p','a','s','window',source);
function setup(model=32,seed=1337,width=1920,height=1080){
 const s={curves:{draw(){}}};
 const a={dt:1/60,analysisDt:1/60,presetParams:{model},seed,shaderScale:1};
 const sound={body:[0,0,0],attack:[0,0,0],phrase:0,pan:0};
 const api={avsShaderAudio:()=>sound};
 function tick(frames=1){
  for(let i=0;i<frames;i++)draw({width,height},a,s,api);
  return s.tree32;
 }
 return {s,a,sound,tick};
}
test('32 · shared vertices and path lengths survive growth, light and stereo bending',()=>{
 const {s,tick,sound}=setup();
 const tree=tick(),lines=tree.lines,x=lines[14];
 sound.body=[1,.92,.6];sound.phrase=1;sound.pan=.74;
 for(let frame=0;frame<300;frame++){
  tick();assert.equal(tree.lines,lines);
  assert.equal(lines[0],0);assert.equal(lines[1],Math.fround(-.845));
  for(let i=2;i<=tree.count;i++){
   const j=(i-1)*12,k=((i>>1)-1)*12;
   assert.equal(lines[j],lines[k+2]);assert.equal(lines[j+1],lines[k+3]);
   assert.equal(lines[j+9],lines[k+5]);
   assert.ok(Math.abs(lines[j+5]-lines[j+9]-Math.hypot(lines[j+2]-lines[j],lines[j+3]-lines[j+1]))<2e-7);
  }
 }
 assert.notEqual(lines[14],x);assert.equal(s.order,11);
 sound.body=[0,0,0];sound.phrase=0;tick(600);assert.equal(s.order,7);
});
test('32 · held bass does not retrigger, rare reflection keeps its route across syncopation',()=>{
 const {tick,sound}=setup();
 sound.body=[1,0,0];sound.attack=[1,0,0];
 const tree=tick(),route=tree.address;
 tick(30);assert.equal(tree.sap[5],0);assert.equal(tree.sap[3],-1);
 for(let i=0;i<6;i++){
  sound.attack[0]=0;tick(9);sound.attack[0]=.8;tick();
 }
 assert.equal(tree.sap[18],route);assert.ok(tree.sap[19]>1.3);
 sound.body=[0,0,0];sound.attack[0]=0;tick(40);
 sound.attack[0]=.8;tick();assert.notEqual(tree.address,route);
 tick(150);for(let i=1;i<20;i+=4)assert.equal(tree.sap[i],0);
});
test('32 · pollen starts at live tips only, then detaches and expires',()=>{
 const {tick,sound}=setup();
 sound.attack[2]=.88;
 const tree=tick(),v=tree.lines;
 assert.ok(tree.count>127);assert.equal(tree.sap[1],0);
 const tips=new Set();
 for(let j=63*12;j<127*12;j+=12)tips.add([v[j+2],v[j+3]].join());
 for(let j=127*12;j<tree.count*12;j+=12)assert.ok(tips.has([v[j],v[j+1]].join()));
 tick(100);assert.equal(tree.count,127);
});
test('32 · seeded camera locks to a branch, reduced motion and mute suppress impulses',()=>{
 for(const model of [34,34|8192,32]){
  const {tick,a,sound}=setup(model);
  sound.body=[.75,.7,.84];sound.attack=[.84,.6,.8];sound.phrase=.9;
  const tree=tick(),route=tree.route;
  tick(335);
  assert.equal(tree.route,route);
  if(model&2){
   assert.ok(tree.zoom>1.8);
   const j=(((1024+route)>>5)-1)*12;
   assert.ok(Math.hypot(tree.eyeX-tree.lines[j+2],tree.eyeY-tree.lines[j+3])<.002);
  }else assert.equal(tree.zoom,1);
  if(model&8192)assert.equal(tree.emitted,0);
  a.reducedMotion=true;tick();
  assert.equal(tree.zoom,1);assert.equal(tree.count,127);
  assert.equal(tree.sap[1],0);assert.equal(tree.eyeX,0);
  a.presetParams.model=16;assert.equal(tick(),null);
 }
});
test('32 · phototropism moves the crown without shifting the trunk or reading muted input',()=>{
 const rest=setup(32|8192),loud=setup(32|8192);
 loud.sound.body=[1,.95,.97];loud.sound.pan=-.9;
 loud.sound.attack=[.87,.7,.84];loud.sound.phrase=.9;
 const first=rest.tick().lines.slice(0,16);
 const tree=rest.tick(600);
 assert.deepEqual(tree.lines,loud.tick(601).lines);
 assert.deepEqual(first.slice(0,4),tree.lines.slice(0,4));
 assert.notEqual(first[14],tree.lines[14]);
 assert.equal(tree.emitted,0);assert.equal(tree.sap[1],0);
});
