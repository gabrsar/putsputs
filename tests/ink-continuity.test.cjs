const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=['ink-sketches.js','ink-sheet.js'].map(file=>fs.readFileSync(require.resolve('../'+file),'utf8')).join('\n');
const load=expr=>vm.runInNewContext(source+'\n('+expr+')');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);

test('A ruler stays straight and freehand drift follows the gesture at any resolution',()=>{
  const {inkSketchFigure,inkArtist,inkGuide}=load('{inkSketchFigure,inkArtist,inkGuide}');
  for(let seed=1;seed<=50;seed++){
    const r=rng(seed),a=inkArtist(r,0,0);
    a.gesture='ruler';a.omission=false;
    const wall=inkSketchFigure('house',96000,r,a,true).parts.find(p=>p.role==='wall');
    const edges=wall.points.map((p,i)=>[p,wall.points[(i+1)%wall.points.length]]);
    assert.ok(edges.some(([[x,y],[u,v]])=>Math.abs(y-v)<1e-7&&Math.abs(x-u)>40));
    const line=inkGuide({shape:'reed'},null,0,480,0,6,.5,r);
    let turns=0,sign=0;
    for(let i=1;i<line.length;i++){
      const d=Math.sign(line[i][1]+line[i][2]-line[i-1][1]-line[i-1][2]);
      if(d&&sign&&d!==sign)turns++;
      if(d)sign=d;
    }
    assert.ok(turns<=2,'Repeated reversals in a single stroke: '+turns);
  }
});

test('Free marks stay independent, with occasional local scenes and no page-wide script',()=>{
  const {inkSketchLayout,inkExerciseNames}=load('{inkSketchLayout,inkExerciseNames}');
  const random=rng(551),recent=[];
  let local=0,studies=0;const names=new Set();
  for(let n=0;n<320;n++){
    const plan=inkSketchLayout(1280,800,n,random,.52,{recent});
    const fig=plan[0].figure;
    if(fig.scene){
      local++;
      assert.ok(plan.every(s=>s.figure.scene===fig.scene));
      assert.ok(Math.max(...plan.map(s=>s.box[2]))-Math.min(...plan.map(s=>s.box[0]))<1000);
    }else{
      assert.ok(plan.every(s=>s.figure===fig));
      if(inkExerciseNames.includes(fig.kind))studies++;
    }
    names.add(fig.kind);
    assert.ok(plan.every(s=>s.box.every(Number.isFinite)));
    assert.ok(recent.length<12);
  }
  assert.ok(local>0&&local<32);
  assert.ok(studies>10&&studies<110);
  assert.ok(names.size>50);
});

test('The local eraser leaves clear paper, faint guides and a hole untouched',()=>{
  const {inkLocalRub,inkCell}=load('{inkLocalRub,inkCell}');
  const slot=inkCell([[0,0],[100,0],[100,100],[0,100]],0);
  slot.holes=[[[-20,-20],[20,-20],[20,20],[-20,20]]];
  const probe=(level,holeOnly=false)=>({dx:10,dy:10,density(_,visit){
    for(let i=5;i<100;i+=10)for(let j=5;j<100;j+=10){
      const inHole=i>30&&i<70&&j>30&&j<70;
      visit(i,j,!holeOnly||inHole?level:0);
    }
  }});
  for(const light of [0,.14,.29])assert.equal(inkLocalRub(probe(light),slot),undefined);
  assert.equal(inkLocalRub(probe(.95,true),slot),undefined);
  const rub=inkLocalRub(probe(.8),slot);
  assert.ok(rub.lines.length>10);
  for(const line of rub.lines)for(const [x,y] of line)assert.ok(Math.abs(x)>20||Math.abs(y)>20);
  assert.equal(inkLocalRub(probe(.9),{...slot,lineOnly:true}),undefined);
});

test('A returning subject gets a new shape even after six unrelated drawings and a failed placement',()=>{
  const {inkSketchLayout,inkSceneLayout}=load('{inkSketchLayout,inkSceneLayout}');
  const history=new Map(),recent=[];
  const draw=(kind,reserved=[])=>inkSketchLayout(1200,800,12,rng(163),.4,{kind,recent,history,reserved});
  for(const kind of ['cup','house','boat','dog','bird']){
    const first=draw(kind)[0].figure.artist;
    for(const other of ['star','leaf','pine','planet','tree','smile'])draw(other);
    assert.ok(!recent.some(r=>r.kind===kind));
    const last=history.get(kind);
    assert.equal(draw(kind,[[0,0,1200,800]]).length,0);
    assert.equal(history.get(kind),last);
    const next=draw(kind)[0].figure.artist;
    assert.notEqual(next.width,first.width,kind);
    if(first.variant)assert.notDeepEqual([first.variant,first.view],[next.variant,next.view],kind);
  }
  const coast=inkSceneLayout(1200,800,0,()=>.5,'coast');
  const boats=[...new Set(coast.map(q=>q.figure))].filter(f=>f.kind==='boat');
  assert.equal(boats.length,2);
  assert.notDeepEqual(...boats.map(({artist:a})=>[a.variant,a.view]));
});

test('Short series build distinct silhouettes with one hand and finish the pencil pass before colour',()=>{
  const {inkSeriesKinds,inkSceneLayout,inkDrawingPlan}=load('{inkSeriesKinds,inkSceneLayout,inkDrawingPlan}');
  for(const kind of inkSeriesKinds)for(const series of [2,3,4]){
    const [w,h]=series===3?[360,640]:[640,360];
    const make=()=>inkSceneLayout(w,h,7,rng(1129*series),'sample',{kind,series});
    const slots=make();
    assert.deepEqual(slots,make(),kind);
    const figures=[...new Set(slots.map(p=>p.figure))];
    assert.equal(figures.length,series,kind);
    const boxes=figures.map(f=>{
      const parts=slots.filter(p=>p.figure===f);
      return [0,1,2,3].map(i=>(i<2?Math.min:Math.max)(...parts.map(p=>p.box[i])));
    });
    for(const [i,[l,t,r,b]] of boxes.entries()){
      assert.ok(l>=0&&t>=0&&r<=w&&b<=h&&r>l&&b>t,kind);
      assert.ok(boxes.slice(0,i).every(([x,y,u,v])=>r<=x||b<=y||l>=u||t>=v),kind);
    }
    const proportions=boxes.map(([l,t,r,b])=>((r-l)/(b-t)).toFixed(5));
    assert.equal(new Set(proportions).size,series,kind);
    for(const key of ['skill','finish','gesture','medium','variant','view']){
      assert.equal(new Set(figures.map(f=>f.artist[key])).size,1,kind+' '+key);
    }
    const plan=inkDrawingPlan(slots);
    assert.ok(plan.slice(0,slots.length).every(p=>p.pass==='sketch'));
    assert.ok(plan.slice(slots.length).every(p=>p.pass==='paint'));
    const pencil=plan.slice(0,slots.length).map(p=>p.figure);
    assert.equal(pencil.filter((f,i)=>pencil[i-1]!==f).length,series,kind);
  }
});

test('Free running series are occasional, local and never become a chain of retries',()=>{
  const {inkSketchLayout}=load('{inkSketchLayout}');
  const random=rng(9512),recent=[],history=new Map(),sizes=new Set();
  let count=0;
  for(let i=0;i<360;i++){
    const slots=inkSketchLayout(1280,800,i,random,.54,{recent,history});
    const first=slots[0].figure;
    if(first.scene!=='series')continue;
    count++;
    assert.ok(slots.every(p=>p.figure.kind===first.kind&&!p.figure.retry));
    sizes.add(new Set(slots.map(p=>p.figure)).size);
  }
  assert.ok(count>0&&count<45);
  assert.deepEqual([...sizes].sort(),[2,3,4]);
});
