const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
function fixture(mode='auto',pixels=Infinity){
 const a={},p={width:1280,height:720,drawingContext:{},pixelDensity(){}},dialog={open:false},control={value:mode};
 const env={window:{devicePixelRatio:1},performance,document:{}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../render-quality.js'),'utf8'),env);
 const q=env.createRenderQuality(control,dialog,a);
 q.reset(p,pixels);
 let time=0,complete=0;
 const run=(hz,seconds,workerHz=hz)=>{
  p.deltaTime=1000/hz;
  for(let i=0;i<hz*seconds;i++){
   complete+=workerHz/hz;
   q.observe(p,true,false,false,false,Math.floor(complete));
   q.apply(p,{nativeShader:true,directWebGL:true});
   time+=p.deltaTime;
   q.notice(time);
  }
  return q.notice(time);
 };
 return {a,q,p,dialog,run,env};
}
test('initial pixel caps, manual choices, steady 50 Hz and isolated misses stay quiet',()=>{
 for(const mode of ['auto','balanced','performance','detail','ultra']){
  const {run}=fixture(mode,320*180);
  assert.equal(run(60,3),false);
  assert.equal(run(30,.1),false);
  assert.equal(run(60,3),false);
 }
 const {run}=fixture();
 assert.equal(run(50,10),false);
});
test('report real worker cuts, hold through reduced 60 fps and clear after recovery',()=>{
 const {q,a,run,p}=fixture();
 run(60,2);
 assert.equal(run(60,1,23),false);
 assert.equal(run(60,3,23),true);
 assert.ok(a.shaderScale<1);
 assert.equal(q.simplified,true);
 assert.equal(run(60,2),true);
 assert.equal(run(60,45),false);
 assert.equal(q.reduction,'');
 assert.equal(q.simplified,false);
 run(60,4,23);
 q.reset(p);
 assert.equal(q.notice(1e6),false);
});
test('manual native resolution can reduce effects further, without counting a manual cap',()=>{
 const {run,q}=fixture('balanced');
 assert.equal(run(60,4),false);
 assert.equal(run(30,4),true);
 assert.equal(q.reduction,'effects');
 assert.equal(run(60,50),false);
});
test('GPU reductions outlive a transient change, but not a sustained recovery',()=>{
 const {run,a,q}=fixture();
 a.gpuFrameMs=16;
 assert.equal(run(60,1.4),false);
 assert.equal(run(60,.3),true);
 assert.equal(q.reduction,'bloom');
 assert.equal(q.simplified,false);
 a.gpuFrameMs=5;
 assert.equal(run(60,2.8),true);
 assert.equal(run(60,.4),false);
});
test('an open library never confirms a transient reduction or erases active pressure',()=>{
 const {run,a,dialog}=fixture();
 a.gpuFrameMs=16;
 run(60,.8);dialog.open=true;
 assert.equal(run(60,6),false);
 dialog.open=false;
 assert.equal(run(60,2),true);
 dialog.open=true;
 assert.equal(run(60,5),true);
});
test('a pause or hidden tab cannot turn a short dip into an alert',()=>{
 const {a,q,env}=fixture();
 a.internalResolutionCut=true;
 assert.equal(q.notice(1),false);
 env.window.avsPlayer={visualPaused:true};
 assert.equal(q.notice(900),false);
 env.window.avsPlayer.visualPaused=false;
 assert.equal(q.notice(9000),false);
 env.document.hidden=true;
 assert.equal(q.notice(9200),false);
 env.document.hidden=false;
 assert.equal(q.notice(60000),false);
 assert.equal(q.notice(61501),true);
});

test('a small correction stays compact unless the resulting scale is already low',()=>{
 for(const initial of [1,.8]){
  const {run,q,a}=fixture('auto',1280*720*initial**2);
  run(45,1.4);
  assert.ok(Math.abs(a.shaderScale-initial*.9)<.001);
  assert.equal(q.reduction,'resolution');
  assert.equal(q.simplified,initial===.8);
  assert.equal(run(60,1.6),true);
 }
});
