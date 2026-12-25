const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=['ink-sketches.js','ink-sheet.js'].map(f=>fs.readFileSync(require.resolve('../'+f),'utf8')).join('\n');
const {inkArtist,inkSketchFigure,inkSceneLayout,inkPoseRandom,inkDrawingPlan,inkContourRoute,inkSketchThemes}=
  vm.runInNewContext(source+'\n({inkArtist,inkSketchFigure,inkSceneLayout,inkPoseRandom,inkDrawingPlan,inkContourRoute,inkSketchThemes})');

test('A stallion can start at the face or back, move in either direction and leave a small gap',()=>{
  const routes=new Set(),directions=new Set(),faces=new Set(),tailTiming=new Set();
  let gaps=0;
  for(let seed=1;seed<=96;seed++){
    const slots=inkSceneLayout(1200,800,0,inkPoseRandom(seed*3511),'sample',{
      kind:'horse',skill:.34,finish:.34,artist:{variant:'stallion',guided:true,error:.05}
    });
    const plan=inkDrawingPlan(slots);
    const sketch=plan.filter(p=>p.pass==='sketch'),coat=plan.filter(p=>p.pass==='paint');
    assert.equal(sketch.length,slots.length);
    assert.equal(coat.filter(p=>!p.fur).length,slots.length);
    assert.equal(coat.filter(p=>p.fur).length,1);
    assert.ok(coat.at(-1).fur);
    assert.deepEqual(coat.at(-1).lines,slots.find(p=>p.role==='body').lines);
    assert.deepEqual(plan,sketch.concat(coat));
    assert.equal(plan.filter(p=>p.guides.length).length,1);
    assert.equal(plan[0].guides.length,slots[0].guides.length);
    assert.ok(!coat.some(p=>p.guides.length||p.mistakes||p.hesitate));
    routes.add(sketch.map(p=>p.role).join(','));
    directions.add(sketch[0].travel.backward);
    faces.add(sketch[0].figure.mirror);
    const body=sketch.find(p=>p.role==='body');
    assert.ok(body.lines.length>=body.tailCount);
    const spine=slots.find(p=>p.role==='body').lines[0];
    const tail=body.lines.findIndex(line=>line.includes(spine[0])&&line.includes(spine.at(-1)));
    assert.ok(tail>=0,'The tail is already on paper before the first coat');
    tailTiming.add(tail===0);
    const broken=sketch.filter(p=>p.travel.open);
    assert.ok(broken.length<=1);
    if(broken.length)gaps++;
  }
  assert.ok(routes.size>=4);
  for(const options of [directions,faces,tailTiming])assert.equal(options.size,2);
  assert.ok(gaps>3&&gaps<48);
});

test('Coat changes bind one brush to each pigment, without rerolling the pencil drawing',()=>{
  const modes=new Set();
  for(const [kind,variant] of [['horse','stallion'],['dog','terrier'],['cat','tabby'],
    ['cow','dairy'],['cow','highland'],['pig','boar']]){
    for(let i=0;i<18;i++){
      const plan=furStyle=>inkDrawingPlan(inkSceneLayout(1200,800,0,inkPoseRandom(i*5297),'sample',{
        kind,skill:i/18,finish:i/18,artist:{variant,furStyle}
      }));
      let draft;
      for(const mode of ['match','colour','both',undefined]){
        const slots=plan(mode),colour=slots.filter(p=>p.pass==='paint');
        const sketch=slots.filter(p=>p.pass==='sketch').map(p=>[p.points,p.lines,p.travel]);
        draft??=sketch;
        assert.deepEqual(sketch,draft);
        const hair=colour.filter(p=>p.fur),first=hair[0];
        assert.ok(first&&hair.every(p=>p.lineOnly&&p.lines.length&&p.tone===first.tone&&p.coatBrush===first.coatBrush),variant);
        const brushes=new Map();
        for(const p of colour){
          if(brushes.has(p.tone))assert.equal(brushes.get(p.tone),p.coatBrush,variant);
          brushes.set(p.tone,p.coatBrush);
        }
        const body=colour.find(p=>p.role==='body'&&!p.fur);
        if(body){
          const sameColour=first.tone===body.tone,sameNib=first.coatBrush.nib===body.coatBrush.nib;
          const actual=sameColour?'match':sameNib?'colour':'both';
          if(mode)assert.equal(actual,mode,variant);
          else modes.add(actual);
        }
      }
    }
  }
  assert.equal(modes.size,3);
});

test('Reversing an outline or lifting early leaves the closed paint mask unchanged',()=>{
  const square=[[0,0],[100,0],[100,100],[0,100]];
  const travel={start:.25,backward:true};
  const route=inkContourRoute(square,travel);
  assert.deepEqual(Array.from(route),[square[1],square[0],square[3],square[2],square[1]]);
  const open=inkContourRoute(square,{...travel,open:.05});
  assert.ok(Math.abs(open.at(-1)[1]-20)<1e-6);
  assert.deepEqual(square,[[0,0],[100,0],[100,100],[0,100]]);
});

test('Mirroring moves the whole animal including early marks, corrections and cutouts',()=>{
  for(const kind of ['dog','horse','cow','cat','bird','pig','snail','fish','butterfly','car','house']){
    const draw=mirror=>{
      const random=inkPoseRandom(130727);
      const artist={...inkArtist(random,.33,.41),error:.83,correct:true,guided:false,mirror};
      return inkSketchFigure(kind,62000,random,artist,true);
    };
    const a=draw(false),b=draw(true);
    assert.equal(a.parts.length,b.parts.length);
    const all=p=>[p.points,...p.holes,...p.lines,...p.mistakes??[],...p.corrections??[]].flat();
    a.parts.forEach((part,i)=>{
      const left=all(part),right=all(b.parts[i]);
      assert.equal(left.length,right.length);
      left.forEach(([x,y],j)=>{
        const [u,v]=right[j];
        assert.ok(Math.hypot(x+u,y-v)<1e-7,kind);
      });
    });
  }
});

test('All of a scene is drawn before any subject receives paint',()=>{
  for(const theme of ['street','pasture','village','playground','coast','party','studio','orbit']){
    const slots=inkSceneLayout(1400,800,0,inkPoseRandom(2417),theme);
    const plan=inkDrawingPlan(slots);
    assert.equal(plan.findIndex(p=>p.pass==='paint'),slots.length,theme);
    assert.ok(plan.slice(0,slots.length).every(p=>p.pass==='sketch'&&(!p.lineOnly||p.pencil)),theme);
    assert.ok(plan.slice(slots.length).every(p=>p.pass==='paint'),theme);
  }
});

test('Every contour and interior stroke precedes colour, reserving shadow hatching for the finish',()=>{
  for(const kind of [...new Set(Object.values(inkSketchThemes).flat()),'portrait']){
    const slots=inkSceneLayout(1200,800,0,inkPoseRandom(8427),'sample',{kind,skill:.9,finish:.9});
    const plan=inkDrawingPlan(slots);
    const drawing=plan.slice(0,slots.length),paint=plan.slice(slots.length);
    assert.ok(drawing.length&&drawing.every(p=>p.pass==='sketch'),kind);
    assert.ok(paint.every(p=>p.pass==='paint'&&!p.outlineOnly&&p.tone!=='paper'),kind);
    for(const slot of slots){
      const draft=drawing.find(p=>p.points===slot.points);
      assert.ok(draft,kind);
      assert.equal(draft.lines.length,slot.lines.length-slot.shadowCount,kind);
      for(const path of slot.lines.slice(0,draft.lines.length)){
        assert.ok(draft.lines.some(line=>line.includes(path[0])&&line.includes(path.at(-1))),kind);
      }
      if(slot.shadowCount){
        const coat=paint.find(p=>p.points===(slot.paintPoints??slot.points));
        assert.deepEqual(coat.lines.slice(-slot.shadowCount),slot.lines.slice(-slot.shadowCount),kind);
      }
    }
  }
});

test('The corrected junction guides every cube fill, leaving the old one only in the sketch',()=>{
  const slots=inkSceneLayout(1200,800,0,inkPoseRandom(314),'sample',{
    kind:'cube',artist:{error:.91,correct:true}
  });
  const last=slots.find(p=>p.corrections);
  const at=([x,y])=>[x+last.x,y+last.y];
  const bad=at(last.mistakes[0][1]),good=at(last.corrections[0][1]);
  for(const slot of inkDrawingPlan(slots)){
    const reaches=([u,v])=>slot.points.some(([x,y])=>Math.hypot(x+slot.x-u,y+slot.y-v)<1e-6);
    assert.equal(reaches(bad),slot.pass==='sketch');
    assert.equal(reaches(good),slot.pass==='paint');
  }
});

test('The harbour starts in pencil with the whole boat, keeps the guides and ends on the kite',()=>{
  const slots=inkSceneLayout(1200,800,0,inkPoseRandom(85),'sample',{kind:'harbor'});
  const plan=inkDrawingPlan(slots),paint=plan.findIndex(p=>p.pass==='paint');
  const drawing=plan.slice(0,paint);
  assert.ok(paint>0&&drawing.every(p=>p.lineOnly&&p.pencil));
  for(const role of ['harborHull','harborRigging','harborCabin','harborDock','harborLighthouse']){
    assert.ok(drawing.some(p=>p.role===role&&p.lines.length),role);
  }
  assert.equal(plan.filter(p=>p.guides?.length).length,1);
  assert.equal(plan.at(-1).role,'childKite');
});

test('Tilting the head and lifting a foot do not fold the neck or the legs across themselves',()=>{
  const side=([x,y],[p,q],[u,v])=>(p-x)*(v-y)-(q-y)*(u-x);
  for(const kind of ['horse','dog','cow','cat'])for(let i=1;i<=32;i++){
    const r=inkPoseRandom(i*901);
    const artist={...inkArtist(r,.4,.6),error:i%2?.94:-.94,correct:false,stepping:true};
    const {parts}=inkSketchFigure(kind,60000,r,artist,true);
    const body=parts.find(p=>p.neckCount);
    if(!body)continue;
    const points=body.points;
    for(let j=0;j<points.length;j++)for(let k=j+2;k<points.length;k++){
      const a=points[j],b=points[j+1],p=points[k],q=points[(k+1)%points.length];
      if(side(a,b,p)*side(a,b,q)<-1e-7)assert.ok(side(p,q,a)*side(p,q,b)>=-1e-7,kind);
    }
    const floor=Math.max(...parts.flatMap(part=>part.points.map(p=>p[1])));
    assert.ok(body.lines.slice(0,body.tailCount).flat().every(([,y])=>y<floor));
  }
});
