const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');

const source=name=>readFileSync(require.resolve(`../${name}`),'utf8');
const slug='bouncing-balls-double-mindblob-neon';
const presetSource=source(`presets/milkdrop-${slug}.js`);
const samplePoints=[{x:.21,y:.52},{x:.78,y:.48},{x:.44,y:.4}];
const inputs={fps:60,aspectx:1,aspecty:1,bass_att:.6,treb_att:.5};

function playback(presetCode=presetSource){
 const visualizer={
  renderer:{},
  loadPreset(preset){
   let state=equation(preset.init_eqs_str)({...preset.baseVals});
   const frame=equation(preset.frame_eqs_str);
   const pixel=equation(preset.pixel_eqs_str);
   this.renderer.presetEquationRunner={runFrameEquations(globals){
    this.mdVSFrame=frame({...state,...globals});
    state={...this.mdVSFrame};
    for(const key of Object.keys(state))if(key.startsWith('puts_'))delete state[key];
   }};
   this.pixel=pixel;
  },
  render(){this.renderer.presetEquationRunner.runFrameEquations(inputs);}
 };
 const context=vm.createContext({structuredClone,
  window:{butterchurn:{createVisualizer:()=>visualizer}},
  document:{createElement:()=>({getContext:()=>({})})},
  div:(a,b)=>b===0?0:a/b,above:(a,b)=>+(a>b),below:(a,b)=>+(a<b),
  sqrt:Math.sqrt,sqr:v=>v*v,sigmoid:(v,gain)=>1/(1+Math.exp(-v*gain)),
  p:{width:64,height:64,drawingContext:{drawImage(){}}},a:{},s:{bundledMilkDrop:true}
 });
 const equation=body=>vm.runInContext(`a=>{${body};return a}`,context);
 vm.runInContext(source('milkdrop.js'),context);
 const draw=vm.compileFunction(presetCode,[],{parsingContext:context});
 return params=>{
  context.a.presetParams=params;
  draw();
  const {mdVSFrame:frame}=visualizer.renderer.presetEquationRunner;
  const pixels=samplePoints.map(point=>visualizer.pixel({...frame,...point}));
  return {frame,pixels,offsets:pixels.map(({dx,dy})=>[dx,dy])};
 };
}

test('vortex opening and both pixel gains are sampled independently',()=>{
 const sample=params=>playback()(params);
 const normal=sample({});
 const open=sample({vortexOpening:.23});
 assert.equal(open.pixels[0].b1,.23);
 assert.notDeepEqual(open.offsets,normal.offsets);

 const zeroFirst=sample({vortexQ16Gain:0});
 const zeroSecond=sample({vortexQ18Gain:0});
 const bothOff=sample({vortexGain:0});
 const boost=sample({vortexGain:1.75});
 const reversed=sample({vortexQ16Gain:-145,vortexQ18Gain:0});
 for(const [index,[x,y]] of normal.offsets.entries()){
  assert.ok(Math.abs(zeroFirst.offsets[index][0]+zeroSecond.offsets[index][0]-x)<1e-15);
  assert.ok(Math.abs(zeroFirst.offsets[index][1]+zeroSecond.offsets[index][1]-y)<1e-15);
  assert.ok(Math.abs(boost.offsets[index][0]-x*1.75)<1e-15);
  assert.ok(Math.abs(boost.offsets[index][1]-y*1.75)<1e-15);
  assert.equal(Math.abs(bothOff.offsets[index][0])+Math.abs(bothOff.offsets[index][1]),0);
  assert.ok(Math.abs(reversed.offsets[index][0]+zeroSecond.offsets[index][0]*(145/25))<1e-15);
  assert.ok(Math.abs(reversed.offsets[index][1]+zeroSecond.offsets[index][1]*(145/25))<1e-15);
 }
 assert.notDeepEqual(zeroFirst.offsets,normal.offsets);
 assert.notDeepEqual(zeroSecond.offsets,normal.offsets);
 assert.equal(zeroFirst.frame.q16,normal.frame.q16);
 assert.equal(zeroSecond.frame.q18,normal.frame.q18);
 assert.equal(sample({vortexQ18Gain:-145}).pixels[0].m1,-145*normal.frame.q18);
 assert.equal(sample({vortexQ18Gain:145}).pixels[0].m1,145*normal.frame.q18);
 assert.equal(sample({vortexOpening:-.05}).pixels[0].b1,-.05);
});

test('restoring all coefficients returns to the moving default equation',()=>{
 const original=playback(presetSource
  .replace('a.puts_vortexOpening??.075','.075')
  .replace('(a.puts_vortexQ16Gain??25)','25')
  .replace('(a.puts_vortexQ18Gain??25)','25'));
 const edited=playback();
 const defaults={vortexOpening:.075,vortexQ16Gain:25,vortexQ18Gain:25};
 for(let i=0;i<18;i++){
  const baseline=original({});
  const params=i===0?defaults:i<12?{vortexOpening:.2,vortexQ16Gain:0,vortexQ18Gain:-95}:{};
  const actual=edited(params);
  for(const key of ['q9','q10','q12','q13','q15','q16','q17','q18'])assert.equal(actual.frame[key],baseline.frame[key]);
  if(i===0||i>=12)assert.deepEqual(actual.offsets,baseline.offsets);
  else assert.notDeepEqual(actual.offsets,baseline.offsets);
 }
 const restored=edited({});
 const next=edited({});
 assert.notEqual(restored.frame.q10,next.frame.q10);
 assert.notDeepEqual(restored.offsets,next.offsets);
});

test('the public fields stay connected to pixel inputs when changing looks',()=>{
 const fields=vm.runInNewContext(`${source('controls-vortices.js')}\nVortexFields`);
 const defaults=Object.fromEntries(fields.map(({name,value})=>[name,value]));
 assert.deepEqual(defaults,{vortexOpening:.075,vortexQ16Gain:25,vortexQ18Gain:25});
 for(const field of fields){
  assert.ok(field.openMin&&field.openMax);
  assert.ok(field.min<field.suggested.min&&field.max>field.suggested.max);
 }
 const edited=playback(),original=playback();
 for(const model of [0,1,2,4,8,15,0]){
  const params={model,...defaults,vortexOpening:.28,vortexQ16Gain:145,vortexQ18Gain:-145};
  const adjusted=edited(params);
  for(const {name} of fields)assert.equal(adjusted.frame[`puts_${name}`],params[name]);
  assert.notDeepEqual(adjusted.offsets,original({model}).offsets);
  assert.deepEqual(edited({model,vortexOpening:Infinity,vortexQ16Gain:NaN}).offsets,original({model}).offsets);
 }
});

test('frame coefficients arrive before the equation and stay out of the globals and output',()=>{
 const draw=playback(`MilkDrop.draw(p,a,s,s.milkdropPreset??={
  putsFrameInputs:['frameProbe'],baseVals:{},init_eqs_str:'a.q2=0;',
  frame_eqs_str:'a.q1=a.puts_frameProbe??25;a.q2+=a.q1;',pixel_eqs_str:''
 });`);
 for(const [params,coefficient,accumulator] of [
  [{},25,25],[{frameProbe:-5},-5,20],[{frameProbe:0},0,20],[{},25,45],[{frameProbe:NaN},25,70]
 ]){
  const {frame}=draw(params);
  assert.equal(frame.q1,coefficient);
  assert.equal(frame.q2,accumulator);
  assert.equal(Object.hasOwn(frame,'puts_frameProbe'),false);
  assert.equal(Object.hasOwn(inputs,'puts_frameProbe'),false);
 }
});
