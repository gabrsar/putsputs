const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=['ink-sketches.js','ink-sheet.js'].map(file=>fs.readFileSync(require.resolve('../'+file),'utf8')).join('\n');
const {inkExercise,inkExerciseNames,inkSceneLayout}=
  vm.runInNewContext(`${source}\n;({inkExercise,inkExerciseNames,inkSceneLayout})`);

function rng(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

const geometry=parts=>JSON.stringify(parts.map(({lines,points,guides})=>[lines,points,guides]));
const follows=([a,b],[c,d])=>[a,b].every(([x,y])=>
  Math.abs((d[0]-c[0])*(y-c[1])-(d[1]-c[1])*(x-c[0]))<1e-8);

test('Drawing exercises are bounded, varied and repeatable even at opposite ends of the random range',()=>{
  assert.equal(new Set(inkExerciseNames).size,11);
  for(const kind of inkExerciseNames){
    const build=random=>inkExercise(kind,random,{skill:.9,connect:false});
    assert.equal(JSON.stringify(build(rng(41))),JSON.stringify(build(rng(41))),kind);
    assert.notEqual(geometry(build(()=>0)),geometry(build(()=>.999999)),kind);
    for(const random of [()=>0,rng(394),()=>.999999]){
      const parts=build(random);
      let pointCount=0;
      assert.ok(parts.length>0,kind);
      for(const {points,lines=[],guides=[],weight} of parts){
        const xs=points.map(([x])=>x),ys=points.map(([,y])=>y);
        const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
        assert.ok(r>l&&b>t,kind);
        assert.ok(weight>=.25&&weight<=1.8,kind);
        for(const path of [points,...lines,...guides]){
          assert.ok(path.length>=2,kind);
          pointCount+=path.length;
          for(const [x,y] of path)assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<500&&Math.abs(y)<500,kind);
        }
      }
      assert.ok(pointCount<3300,`${kind}: ${pointCount} points`);
    }
  }
});

test('A car continuation reuses the exact rail wheels and leaves the free circle study intact',()=>{
  const free=inkExercise('rail-circles',rng(25),{connect:false});
  const joined=inkExercise('rail-circles',rng(25),{connect:true});
  assert.equal(geometry(joined.slice(0,free.length)),geometry(free));
  const wheels=joined.find(part=>part.role==='railWheels'),car=joined.at(-1);
  assert.equal(car.role,'railCar');
  for(const wheel of wheels.lines.slice(0,2)){
    assert.ok(car.lines.some(line=>line.some(([x,y])=>wheel.some(([u,v])=>x===u&&y===v))));
  }
});

test('The child draws two exact retained sky guides on top of the finished harbor',()=>{
  const scene=inkExercise('harbor',rng(85));
  const kite=scene.at(-1),guides=scene.flatMap(part=>part.guides??[]);
  assert.equal(kite.role,'childKite');
  assert.equal(guides.length,2);
  assert.equal(kite.lines.length,7);
  for(const spar of kite.lines.slice(1,3))assert.ok(guides.some(guide=>follows(spar,guide)));
  const solo=inkExercise('kite',rng(85));
  assert.equal(solo.length,1);
  assert.equal(solo[0].role,'childKite');
});

test('The whole harbor and its retained guides fit 4:3 and square directed sheets',()=>{
  for(const [w,h] of [[1080,810],[810,810]]){
    const slots=inkSceneLayout(w,h,0,rng(85),'studio',{kind:'harbor',skill:.98});
    const project=(slot,path)=>path.map(([x,y])=>[x+slot.x,y+slot.y]);
    for(const {box:[l,t,r,b]} of slots)assert.ok(l>0&&t>0&&r<w&&b<h);
    const kite=slots.at(-1);
    assert.equal(kite.role,'childKite');
    const guides=slots.flatMap(slot=>slot.guides.map(path=>project(slot,path)));
    for(const spar of kite.lines.slice(1,3))assert.ok(guides.some(guide=>follows(project(kite,spar),guide)));
  }
});
