const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=['ink-sketches.js','ink-sheet.js'].map(f=>fs.readFileSync(require.resolve('../'+f),'utf8')).join('\n');
const {inkFairPath,inkExerciseArc,inkExerciseCurve,inkSmoothSlot}=vm.runInNewContext(source+
  '\n({inkFairPath,inkExerciseArc,inkExerciseCurve,inkSmoothSlot})');

test('Large closed ellipses stay round between samples and through the closing seam',()=>{
  for(const n of [9,12,28,36])for(const h of [390,27]){
    const raw=inkExerciseArc(0,0,390,h,0,0,2*Math.PI,n+1);
    const line=inkFairPath(raw,false,4),ring=inkFairPath(raw.slice(0,-1),true,4);
    assert.deepEqual(line.slice(0,-1),ring);
    assert.deepEqual(line[0],line.at(-1));
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i-1],[u,v]=line[i];
      const error=390*4*Math.abs(1-Math.hypot((x+u)/780,(y+v)/(2*h)));
      assert.ok(error<.12,'Radial error in pixels: '+error);
      assert.ok(Math.hypot(x-u,y-v)<15,'a curve must not register as a new freehand stroke');
    }
  }
});
test('Open arcs interpolate the endpoints and survive a page-sized enlargement',()=>{
  const parabola=inkExerciseCurve([-400,0],[0,-660],[400,0],15);
  const result=inkFairPath(parabola,false,4);
  assert.deepEqual(result[0],parabola[0]);
  assert.deepEqual(result.at(-1),parabola.at(-1));
  for(let i=1;i<result.length;i++){
    const [x,y]=result[i-1],[u,v]=result[i];
    const error=Math.abs((y+v)/2+330*(1-((x+u)/800)**2));
    assert.ok(error*4<.2,'Visible flat on curve: '+error*4);
  }
});
test('Smoothing preserves perspective, sharp corners, true polygons and matching cutouts',()=>{
  for(const raw of [[[0,0],[31,3],[42,37],[1,30]],[[1,0],[42,0]],
    [[0,0],[10,0],[10,10],[20,10],[20,20],[30,20],[30,30],[0,30]],
    inkExerciseArc(0,0,230,230,0,0,2*Math.PI,9).slice(0,-1)]){
    assert.deepEqual(inkFairPath(raw,true,4),raw);
  }
  const eye=inkExerciseArc(0,0,120,63,.55).slice(0,-1);
  const mask=inkSmoothSlot({points:eye,holes:[eye],behind:[eye],lines:[],guides:[]},3);
  assert.deepEqual(mask.points,mask.holes[0]);
  assert.deepEqual(mask.points,mask.behind[0]);
  assert.ok(mask.points.length>eye.length);
});

test('More display samples refine the same looping stroke without rerolling the next one',()=>{
  const {inkGuide,inkPoseRandom}=vm.runInNewContext(source+'\n({inkGuide,inkPoseRandom})');
  for(const shape of ['scrawl','loops','orbit','vine','smear']){
    const gesture=unit=>{
      const r=inkPoseRandom(19);
      const points=inkGuide({shape},null,10,420,34,38,.5,r,.6,unit);
      return {points,next:r()};
    };
    const lo=gesture(1),hi=gesture(4);
    assert.equal(hi.next,lo.next);
    assert.ok(hi.points.length>lo.points.length);
    assert.deepEqual(hi.points[0],lo.points[0]);
    assert.deepEqual(hi.points.at(-1),lo.points.at(-1));
  }
});
