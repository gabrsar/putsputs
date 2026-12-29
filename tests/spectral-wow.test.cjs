const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
require('../controls-variants.js');
require('../dj-controls.js');
require('../preset-details.js');
const draw=new Function('p','a','s',fs.readFileSync(require.resolve('../presets/spectral-wow.js'),'utf8'));

test('Graphite controls follow the selected geometry without hiding the shared dimensions',()=>{
  const visible=(name,model)=>PresetDetails.visible('spectral-wow',name,{model});
  for(const model of [0,1,2]){
    for(const name of ['graphiteDelay','graphiteReflection','motion'])assert.equal(visible(name,model),model===2);
    for(const name of ['wowRidgeProfile','wowGlintDecay'])assert.equal(visible(name,model),model!==2);
    for(const name of ['fieldWidth','traceRelief'])assert.equal(visible(name,model),true);
  }
});

// Record the actual paths at a fixed sample rate, independent of rasterization.
function string(params={}){
  let path,paths;
  const point=(x,y)=>path.push([x,y]);
  const drawingContext={
    getTransform:()=>({d:1}),save(){},restore(){},fillRect(){},
    createLinearGradient:()=>({addColorStop(){}}),
    beginPath(){path=[];},moveTo:point,lineTo:point,stroke(){paths.push(path);}
  };
  const a={seed:1337,binHz:24,dt:1/60,analysisDt:1/60,spectrum:new Float32Array(1024),
    presetParams:{model:2,...params}};
  const state={};
  return (frame,low=0,mid=0,high=0)=>{
    paths=[];
    a.analysisTime=frame/60;
    a.spectrum[3]=low;a.spectrum[30]=mid;a.spectrum[300]=high;
    draw({width:720,height:400,drawingContext},a,state);
    return paths;
  };
}

test('Two low hits open a delayed fan with fixed tips, then converge to the resting line',()=>{
  const frame=string();
  const [tips,rest]=frame(0);
  assert.ok(rest.every(([,y])=>y===tips[0][1]));
  let opened=false,paths;
  for(let i=1;i<=180;i++){
    paths=frame(i,i===5 ? .9 : i===45 ? .48 : 0);
    assert.deepEqual(paths[0],tips);
    for(const trace of paths.slice(1)){
      assert.deepEqual(trace[0],rest[0]);
      assert.deepEqual(trace.at(-1),rest.at(-1));
    }
    if(paths.length===23&&paths[1].some(([,y],j)=>Math.abs(y-paths.at(-1)[j][1])>5))opened=true;
  }
  assert.ok(opened);
  assert.deepEqual(paths,[tips,rest]);
});

test('The reflected low pulse is inverted, moves left and vanishes at zero reflection',()=>{
  const on=string({graphiteDelay:0,graphiteReflection:60});
  const off=string({graphiteDelay:0,graphiteReflection:0});
  let previous=Infinity;
  for(let i=0;i<=68;i++){
    const low=i===3 ? .85 : 0;
    const a=on(i,low),b=off(i,low);
    assert.equal(a.length,2);
    // During the first third of a second the outgoing pulse is still clear of the tip.
    if(i<=20)assert.deepEqual(a,b);
    if(i===49||i===63){
      const delta=a[1].map(([,y],k)=>y-b[1][k][1]);
      const peak=Math.min(...delta);
      assert.ok(peak < -8);
      const x=delta.indexOf(peak);
      assert.ok(x<previous);
      previous=x;
    }
  }
});

test('Repeated analysis timestamps do not advance the string or its history',()=>{
  const frame=string({graphiteDelay:12});
  for(let i=0;i<40;i++)frame(i,0,.55);
  const held=frame(40,0,.55,.8);
  assert.deepEqual(frame(40,1,0,0),held);
  assert.notDeepEqual(frame(41,0,.55),held);
});
