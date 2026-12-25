const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=['ink-sketches.js','ink-sheet.js'].map(f=>fs.readFileSync(require.resolve('../'+f),'utf8')).join('\n');
const {inkArtist,inkSketchShape,inkSketchLayout}=vm.runInNewContext(source+'\n({inkArtist,inkSketchShape,inkSketchLayout})');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function draw(kind,seed,options={}){
  const r=rng(seed),a=Object.assign(inkArtist(r,.36,.36),{omission:false},options);
  return {a,parts:inkSketchShape(kind,r,a)};
}
const width=p=>Math.max(...p.points.map(a=>a[0]))-Math.min(...p.points.map(a=>a[0]));
const foot=p=>Math.max(...p.points.map(a=>a[1]));
test('A dog can miss the proportions by a lot without changing its ears, head or pose',()=>{
  for(const variant of ['hound','shepherd','dachshund','terrier']){
    const attempt=error=>draw('dog',3145,{variant,error,feature:'muzzle'}).parts;
    const fine=attempt(0),oops=attempt(1);
    const by=(parts,role)=>parts.find(p=>p.role===role);
    assert.ok(width(by(oops,'muzzle'))>width(by(fine,'muzzle'))*1.55);
    assert.ok(foot(by(oops,'body'))<foot(by(fine,'body'))-6);
    for(const role of ['ear','head'])assert.deepEqual(by(fine,role),by(oops,role));
  }
});
test('Each animal has at least three distinct silhouettes with or without execution errors',()=>{
  for(const kind of ['dog','cow','cat','horse','pig']){
    const variants=new Map();
    for(let seed=1;seed<=90;seed++){
      const {a}=draw(kind,seed*971);
      const good=draw(kind,71,{variant:a.variant,error:0}).parts;
      const poor=draw(kind,71,{variant:a.variant,error:1}).parts;
      assert.notDeepEqual(good,poor,kind);
      variants.set(a.variant,JSON.stringify(good.map(p=>p.points)));
    }
    assert.ok(variants.size>=3&&new Set(variants.values()).size===variants.size,kind);
  }
});
test('Even a beginner occasionally gets it right. Practice reduces the long tail of mistakes',()=>{
  const levels=[.05,.5,.98].map(skill=>Array.from({length:340},(_,i)=>
    Math.abs(draw('dog',i*617,{variant:'hound',skill}).a.error)));
  assert.ok(levels[0].some(v=>v<.05)&&levels[0].some(v=>v>.7));
  const mean=list=>list.reduce((a,b)=>a+b)/list.length;
  assert.ok(mean(levels[0])>mean(levels[1])*1.4&&mean(levels[1])>mean(levels[2])*2);
});
test('A misguided corner stays shared by the three faces. New lines restore its true position',()=>{
  const joint=parts=>parts[0].points.find(p=>parts.every(q=>q.points.includes(p)));
  for(let i=1;i<=90;i++){
    const make=(error,correct)=>draw('cube',i*301,{error,correct}).parts;
    const good=make(0,false),bad=make(1,false),fixed=make(1,true);
    const aim=joint(good),miss=joint(bad);
    assert.ok(aim&&miss);
    assert.ok(Math.hypot(aim[0]-miss[0],aim[1]-miss[1])>.12);
    for(let face=0;face<3;face++){
      const p=bad[face].points;
      assert.deepEqual(p,fixed[face].points);
      assert.equal(p.filter((v,j)=>v[0]!==good[face].points[j][0]||v[1]!==good[face].points[j][1]).length,1);
      const turns=p.map(([x,y],j)=>{
        const [a,b]=p[(j+1)%4],[u,v]=p[(j+2)%4];
        return Math.sign((a-x)*(v-y)-(b-y)*(u-x));
      });
      assert.equal(new Set(turns).size,1);
    }
    assert.equal(fixed.at(-1).corrections.length,3);
    for(const [a,b] of fixed.at(-1).corrections){
      assert.deepEqual(b,aim);
      assert.ok(good.some(q=>q.points.some(([x,y])=>x===a[0]&&y===a[1])));
    }
  }
});

test('Live retries preserve the hand and the chosen design without scheduling a chain of copies',()=>{
  const random=rng(2817),recent=[];
  for(const kind of ['dog','bird','house','car','cube']){
    let count=0;
    for(let i=0;i<400&&count<3;i++){
      const [first]=inkSketchLayout(1200,800,i,random,.6,{kind,recent});
      const {artist,retry}=first.figure;
      if(!retry)continue;
      const [next]=inkSketchLayout(1200,800,i+1,random,.4,{recent,retry});
      assert.equal(next.figure.kind,kind);
      for(const key of ['skill','finish','variant','view','feature','lean','angle','omission']){
        assert.equal(next.figure.artist[key],artist[key],key);
      }
      assert.notEqual(next.figure.artist.error,artist.error);
      assert.equal(next.figure.retry,undefined);
      count++;
    }
    assert.equal(count,3,kind);
  }
});

test('Bad attempts revisit just one feature, without changing the pose or drawing extra random choices',()=>{
  const {inkSceneLayout,inkSmoothSlot,inkRepairStages}=vm.runInNewContext(source+
    '\n({inkSceneLayout,inkSmoothSlot,inkRepairStages})');
  for(const [kind,role,feature] of [['dog','muzzle'],['dog','ear','ears'],['car','wheel'],['house','door'],
    ['horse','muzzle'],['cow','muzzle'],['bird'],['fish'],['snail'],['cat'],['pig'],['butterfly'],['cube']]){
    for(const error of [-.72,.94]){
      const plan=correct=>{
        const random=rng(314),artist={error,correct,feature:feature??'muzzle',omission:false};
        const slots=inkSceneLayout(1300,800,0,random,'sample',{kind,artist,skill:.27,finish:.27});
        return {slots,after:random(),artist:slots[0].figure.artist};
      };
      const before=plan(false),after=plan(true);
      assert.equal(after.artist.variant,before.artist.variant);
      assert.equal(after.after,before.after,kind);
      assert.ok(!before.slots.some(s=>s.mistakes||s.hesitate),kind);
      const changed=after.slots.filter(s=>s.mistakes);
      assert.equal(changed.length,1,kind);
      const slot=inkSmoothSlot(changed[0],3);
      if(role)assert.equal(slot.role,role,kind);
      const stages=inkRepairStages(slot);
      const rub=stages.findIndex(s=>s.repair&&s.rub);
      assert.equal(rub,kind==='cube'?0:1,kind);
      assert.ok(stages.at(-1).correction);
      assert.notDeepEqual(slot.mistakes,stages.at(-1).lines,kind);
      assert.ok(stages.every(stage=>stage.lines.flat(2).every(Number.isFinite)));
      assert.equal(inkRepairStages({...slot,retrace:true}).length,0);
    }
  }
});

test('Serious errors invite more corrections while some first attempts stay as drawn',()=>{
  const corrections=error=>Array.from({length:300},(_,i)=>draw('dog',i*531,{error}).a.correct).filter(Boolean).length;
  assert.equal(corrections(.015),0);
  assert.ok(corrections(.95)>corrections(.23));
  assert.ok(corrections(.95)<290);
});
