const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=['ink-sketches.js','ink-sheet.js'].map(file=>fs.readFileSync(require.resolve('../'+file),'utf8')).join('\n');

// Record the nib and the start of each physical pass separately. A split
// brush can draw several bristles for a single pass.
function paper(mode,seed=1337,onGuide=()=>{},onStep=()=>{},dynamicColor=false){
  class Path2D {moveTo(){} lineTo(){} closePath(){}}
  function context(){
    let pen,points;
    return {
      lines:[],pages:0,
      save(){},restore(){},rotate(){},scale(){},clip(){},setLineDash(){},drawImage(){},
      arc(x,y,r,a,b){points.push([x+r*Math.cos(b),y+r*Math.sin(b)])},
      fillRect(){this.pages++},
      translate(x,y){pen=x+','+y},
      beginPath(){points=[]},
      moveTo(x,y){points.push([x,y])},
      lineTo(x,y){points.push([x,y])},
      stroke(){this.lines.push({pen,points,width:this.lineWidth})}
    };
  }
  const document={createElement(){const ctx=context();return {getContext:()=>ctx}}};
  const create=vm.runInNewContext(source+`
    const guide=inkGuide;
    inkGuide=(...args)=>{onGuide(args[0]);return guide(...args)};
    const advance=inkStep;
    inkStep=(pen,...args)=>{
      const delta=advance(pen,...args);
      onStep(pen,delta);
      return delta;
    };
    createInkSheet`,{document,Path2D,onGuide,onStep,ShaderStudio:{elementHue:(_,id)=>id}});
  const sheet=create(1280,800,seed,mode);
  assert.equal(sheet.preview,sheet.canvas);
  const ctx=sheet.canvas.getContext(),spectrum=new Float32Array(512);
  return (bins,dt=1/60,speed=1)=>{
    spectrum.fill(0);
    for(const [bin,level] of Object.entries(bins))spectrum[bin]=level;
    ctx.lines=[];
    sheet.advance({dt,analysisDt:dt,spectrum,binHz:24000/512,presetParams:{dynamicColor}},speed);
    assert.equal(ctx.pages,1);
    return ctx.lines;
  };
}

const notes=Object.fromEntries([2,4,9,20,44,94,200].map(bin=>[bin,.55]));
test('A full chord shares five drawing places without interrupting a sketch between parts',()=>{
  const select=vm.runInNewContext(source+'\ncreateSketchVoices()');
  const pens=Array(7).fill(null),jobs=pens.map(()=>[]);
  const play=(...levels)=>[...select(levels.map(level=>({level})),pens,jobs,.1)];
  const chord=[.9,.8,.7,.6,.5,.4,.3];
  assert.deepEqual(play(...chord),[0,1,2,3,4]);
  pens.fill({},0,4);
  jobs[4].push({pass:'paint'});
  for(let i=0;i<25;i++)assert.deepEqual(play(...chord),[0,1,2,3,4]);
  jobs[4].pop();
  assert.deepEqual(play(...chord),[0,1,2,3,5]);
  pens[5]={};
  assert.deepEqual(play(0,...chord.slice(1)),[1,2,3,5,6]);
  assert.deepEqual(play(0,0,0,0,.2,0,0),[4]);
});
for(const mode of [2,4]){
  const name=mode===2?'Mosaic':'Sketches';
  const simultaneous=mode===2?7:5;
  test(name+' keeps one pigment for all hatch passes in a region',()=>{
    const regions=new Map();
    const tick=paper(mode,3881873095,undefined,pen=>{
      const {slot,run}=pen;
      if(!run?.paint)return;
      if(!regions.has(slot))regions.set(slot,{paint:run.paint,passes:new Set()});
      const region=regions.get(slot);
      assert.equal(run.paint,region.paint);
      region.passes.add(run);
    },true);
    // With fewer simultaneous sketches the first few can all be line studies.
    for(let i=0;i<(mode===2?150:540);i++)tick(notes,1/60);
    assert.ok([...regions.values()].some(r=>r.passes.size>=3));
    assert.ok(new Set([...regions.values()].map(r=>r.paint)).size>=2);
  });
  test(name+' resumes each of the seven registers from its own last point',()=>{
    const tick=paper(mode);
    const prev=Object.keys(notes).map(bin=>tick({[bin]:.55})[0]);
    assert.equal(new Set(prev.map(line=>line.pen)).size,7);
    for(const bin of Object.keys(notes)){
      const next=tick({[bin]:.96});
      assert.equal(next.length,1);
      const first=prev.find(line=>line.pen===next[0].pen);
      assert.ok(first);
      assert.deepEqual(first.points.at(-1),next[0].points[0]);
      assert.ok(next[0].width>first.width);
      prev.splice(prev.indexOf(first),1);
    }
    assert.equal(prev.length,0);
  });
  test(name+' stops immediately in silence and resumes at the last point',()=>{
    const tick=paper(mode);
    assert.deepEqual(tick({}),[]);
    const [before]=tick({4:.8});
    for(let i=0;i<20;i++)assert.deepEqual(tick({}),[]);
    assert.deepEqual(tick(notes,0),[]);
    assert.deepEqual(tick(notes,.08,0),[]);
    const [after]=tick({4:.12});
    assert.deepEqual(before.points.at(-1),after.points[0]);
    assert.equal(before.pen,after.pen);
  });
  test(name+' makes more brush passes at higher pitch inside one register',()=>{
    function count(bin){
      let total=0;
      for(let seed=1;seed<=5;seed++){
        const tick=paper(mode,seed,()=>total++);
        let pen;
        for(let frame=0;frame<510;frame++){
          const [line]=tick({[bin]:.8},.1);
          if(!line)continue;
          pen??=line.pen;
          if(pen!==line.pen)break;
        }
      }
      return total;
    }
    assert.ok(count(390)>1.3*count(145));
  });
  if(mode===4)test('Sketches give each register its own idea and never start a scheduled cleaning pass',()=>{
    const first=[],shapes=new Set(),studies=new Set(),tools=new Set(),moving=new Set();
    let returns=0;
    const tick=paper(mode,1337,undefined,p=>{
      moving.add(p);
      if(p.progress)return;
      const {slot}=p;
      if(first.length<simultaneous)first.push(slot.figure);
      shapes.add(slot.figure.kind);
      if(slot.lineOnly&&!slot.fur)studies.add(slot.figure);
      if(slot.tool)tools.add(slot.tool);
      if(slot.retrace)returns++;
    });
    for(let i=0;i<1500;i++){
      moving.clear();
      tick(notes,.1,3);
      assert.ok(moving.size<=simultaneous);
    }
    assert.equal(new Set(first).size,simultaneous);
    assert.ok(shapes.size>25&&studies.size>2&&returns>0);
    assert.equal(tools.size,0);
  });
  else test(name+' rebuilds shapes under moving tools and revisits them without clearing',()=>{
    const styles=new Set(),tools=new Set(),outlines=new Set(),revisited=new Set();
    const grounds=new Set(),underprints=new Set();
    let direct=0,renewals=0,switched=0,slips=0,pauses=0,divides=0,merges=0,smears=0;
    const tick=paper(mode,1337,s=>{
      if(s.id)styles.add(s.id);
      if(s.tool)tools.add(s.tool);
      if(s.shape==='wash'&&!s.negative&&!s.tool){
        if(s.underprint)underprints.add(s.ground);
        else{
          assert.equal(s.id,'solid');
          grounds.add(s.ground);
        }
      }else assert.equal(s.ground,undefined);
    },(pen,step)=>{
      const {slot,stage,run}=pen;
      if(!step)pauses++;
      if(stage.tree){
        styles.add(stage.id);
        assert.equal(stage.id,'subdivisions');
        assert.ok(stage.tree.start>=0&&stage.tree.start<=1);
      }
      if(stage.divide){
        assert.equal(slot.operation,'split');
        assert.equal(run.points.length,2);
        divides++;
      }
      if(slot.operation==='merge'&&pen.progress===0){
        assert.ok(stage.rebuild&&stage.tool==='rubber');
        assert.ok(pen.stages[0].outline);
        merges++;
      }
      if(slot.tool==='blur'){
        assert.equal(stage.id,'blurStroke');
        assert.ok(stage.sample&&slot.style);
        assert.equal(pen.stages.length,0);
        smears++;
      }
      if(run?.slip)slips++;
      if(run?.nib&&run.nib!==stage.nib)switched++;
      if(pen.progress===0&&slot.generation>0){
        renewals++;
        if(slot.tool==='direct')direct++;
        if(!slot.style){
          assert.equal(stage.outline===true,slot.tool==='direct');
          if(slot.tool!=='direct')assert.equal(stage.rebuild,true);
        }else if(outlines.has(slot))revisited.add(slot);
      }
      if(stage.outline&&slot.generation>0){
        assert.ok(stage.start>0||slot.tool==='direct');
        assert.equal(run.start,stage.start);
        outlines.add(slot);
      }
    });
    for(let i=0;i<1500;i++){
      for(const line of tick(notes,.1,3)){
        assert.ok(line.points.length>=2&&line.points.flat().every(Number.isFinite));
      }
    }
    assert.ok(outlines.size>25&&revisited.size>10);
    assert.ok(renewals>100&&direct/renewals>.02&&direct/renewals<.08);
    assert.ok(pauses&&switched&&slips);
    assert.equal(styles.size,41);
    assert.deepEqual(underprints,new Set(['spray','impasto','wax','coal']));
    assert.ok(grounds.size>0&&[...grounds].every(g=>underprints.has(g)));
    assert.ok(divides&&merges&&smears);
    assert.ok(tools.has('stump')&&tools.has('drag')&&tools.has('rubber')&&tools.has('ghost'));
  });
  test(name+' spreads the seven hands across the full tempo range without skipping stages',()=>{
    const rates=new Set();
    const tick=paper(mode,19,()=>{},(pen,step)=>{
      rates.add(pen.hand.rate);
      assert.ok(step<=(pen.stage.end-pen.stage.start)*.2);
    });
    tick(notes,.12,4);
    assert.equal(rates.size,simultaneous);
    if(mode===4)for(const bin of Object.keys(notes))tick({[bin]:.55},1/60);
    assert.equal(rates.size,7);
    const ratio=Math.max(...rates)/Math.min(...rates);
    assert.ok(ratio>=16&&ratio<=20);
  });
  test(name+' protects a paused hand while other regions are rebuilt',()=>{
    let resting,rebuilds=0;
    // The bass hand must own the same stroke across this entire pause.
    const tick=paper(mode,72,()=>{},pen=>{
      resting??=pen;
      if(!pen.slot.generation||pen.progress!==0)return;
      const [l,t,r,b]=resting.slot.box;
      const [x,y,u,v]=pen.slot.box;
      assert.ok(x>=r||u<=l||y>=b||v<=t);
      rebuilds++;
    });
    const [before]=tick(notes);
    const playing={...notes,2:0};
    for(let i=0;i<720;i++)tick(playing,.1,3);
    assert.ok(rebuilds>20);
    const [after]=tick({2:.56});
    assert.equal(before.pen,after.pen);
    assert.deepEqual(before.points.at(-1),after.points[0]);
  });
  test(name+' staggers pen changes and leaves finished regions alone',()=>{
    const tick=paper(mode),slots=new Set(),changes=new Set();
    for(let frame=0;frame<120;frame++){
      for(const line of tick(notes,.1)){
        if(!slots.has(line.pen))changes.add(frame);
        slots.add(line.pen);
        assert.ok(line.points.length>=2&&line.points.flat().every(Number.isFinite));
      }
    }
    assert.ok(slots.size>=14);
    assert.ok(changes.size>=7);
  });
}

test('all brush movements join end to end when amplitude changes mid-pass',()=>{
  const {inkGestures,inkPass,inkRun,traceInk}=vm.runInNewContext(source+'\n({inkGestures,inkPass,inkRun,traceInk})');
  assert.equal(inkGestures.length,57);
  for(const gesture of inkGestures){
    const points=inkPass(gesture,10,210,0,40,()=>.5),run=inkRun(points,0,1);
    run.spacing=7;
    let tip=points[0].slice(0,2),commands=0;
    const ctx={beginPath(){},setLineDash(){},stroke(){},
      moveTo(x,y){assert.equal(x,tip[0]);assert.equal(y,tip[1])},
      lineTo(x,y){tip=[x,y];commands++}};
    for(let i=1;i<=60;i++)traceInk(ctx,run,i/60,i%2?.25:1,3,gesture.dotted);
    const count=commands;
    traceInk(ctx,run,1,.45,5,gesture.dotted);
    assert.equal(commands,count);
    assert.ok(Math.abs(tip[0]-210)<1e-6);
    assert.ok(Math.abs(tip[1]-points.at(-1)[1])<1e-6);
  }
});

test('splitting and joining conserves the parent polygon and its area',()=>{
  const {inkCell,inkDivide,inkVertices,inkHull,inkOverlap}=vm.runInNewContext(source+
    '\n({inkCell,inkDivide,inkVertices,inkHull,inkOverlap})');
  const area=points=>Math.abs(points.reduce((sum,[x,y],i)=>{
    const [a,b]=points[(i+1)%points.length];
    return sum+x*b-a*y;
  },0)/2);
  const polygon=[[10,0],[240,10],[224,185],[40,170],[5,124]];
  for(const count of [2,3]){
    const cells=inkDivide(inkCell(polygon,9),count,()=>.63);
    assert.equal(cells.length,count);
    assert.equal(cells.filter(c=>c.divider).length,count-1);
    const pieces=cells.map(inkVertices);
    for(let i=1;i<count;i++)assert.ok(!inkOverlap(pieces[i-1],pieces[i]));
    assert.ok(Math.abs(pieces.reduce((total,cell)=>total+area(cell),0)-area(polygon))<1e-6);
    assert.ok(Math.abs(area(inkHull(pieces.flat()))-area(polygon))<1e-6);
  }
});

test('two sketches can join across clear paper but cannot engulf a resting pen',()=>{
  const {inkCell,inkRevisions}=vm.runInNewContext(source+'\n({inkCell,inkRevisions})');
  const box=x=>inkCell([[x,0],[x+48,0],[x+48,48],[x,48]],1);
  const pair=[box(0),box(100)];
  const free=inkRevisions(pair,[],false,()=>.5);
  assert.equal(free.length,1);
  assert.equal(free[0].operation,'merge');
  assert.deepEqual([...free[0].box],[0,0,148,48]);
  assert.ok(!inkRevisions(pair,[box(50)],false,()=>.5).some(s=>s.operation==='merge'));
});

test('stars lift between figures and a deeper Koch pass keeps its endpoints',()=>{
  const {inkMarks,inkFractal}=vm.runInNewContext(source+'\n({inkMarks,inkFractal})');
  const stars=inkMarks('star',0,450,10,38,.7,()=>.4);
  assert.ok(stars.filter(point=>point[3]).length>=8);
  const wave=inkFractal(0,140,25,24,()=>.5);
  assert.equal(wave.length,3*4**3+1);
  assert.equal(wave[0][0],0);
  assert.ok(Math.abs(wave.at(-1)[0]-140)<1e-6);
});

test('pressure changes ink density and edge hardness within the same pass',()=>{
  const {inkDepth,inkNibs}=vm.runInNewContext(source+'\n({inkDepth,inkNibs})');
  for(const nib of Object.values(inkNibs)){
    const tones=Array.from({length:30},(_,j)=>inkDepth(nib,.44,j/29,.4,0,.8));
    for(const prop of ['opacity','hardness']){
      const values=tones.map(t=>t[prop]);
      assert.ok(Math.min(...values)>=0&&Math.max(...values)<=1);
      assert.ok(Math.max(...values)-Math.min(...values)>.05);
    }
    const light=inkDepth(nib,.1,.5,0,0,0),firm=inkDepth(nib,.9,.5,0,0,0);
    assert.ok(firm.opacity>light.opacity&&firm.hardness>=light.hardness);
  }
});

test('micro-hatching builds all six motifs from lifted marks and local tones',()=>{
  const {inkFields,inkScratches,inkRun,inkSegment}=vm.runInNewContext(source+
    '\n({inkFields,inkScratches,inkRun,inkSegment})');
  const drawings=new Set();
  for(const kind of inkFields){
    const marks=inkScratches({kind,x:0,y:0,scale:80},-140,140,24,3.5,.7,()=>.55);
    drawings.add(JSON.stringify(marks));
    assert.ok(marks.filter(p=>p[3]).length>65);
    const run=inkRun(marks,0,1);
    const tones=new Set();
    for(let j=1;j<=97;j++){
      const part=inkSegment(run,j/97,.7);
      for(const p of part.slice(1)){
        if(p[3])continue;
        assert.ok(Number.isInteger(p[4])&&p[4]>=0&&p[4]<=4);
        tones.add(p[4]);
      }
    }
    assert.ok(tones.size>=4);
  }
  assert.equal(drawings.size,6);
});

test('the rare page eraser is drawn once per eligible finish and has a one-in-a-thousand rate',()=>{
  const lottery=vm.runInNewContext(source+'\ninkWipeLottery');
  const a=lottery(941),b=lottery(941);
  assert.ok(a()&&b());
  let count=0;
  for(let i=0;i<100000;i++){
    const draw=a();
    assert.equal(draw,b());
    if(draw)count++;
  }
  assert.ok(count>60&&count<145);
});

test('subdivision cuts meet earlier edges and get finer at higher frequencies',()=>{
  const {inkDivisions,inkDivisionModes,inkNextDivider}=vm.runInNewContext(source+
    '\n({inkDivisions,inkDivisionModes,inkNextDivider})');
  const box=[[0,0],[240,0],[240,180],[0,180]];
  function count(mode,pitch){
    const tree=inkDivisions(box,mode,2,1337);
    const edges=box.map((p,i)=>[p,box[(i+1)%box.length]]);
    const slopes=new Set();
    let depth=0;
    while(tree.start<1){
      const run=inkNextDivider(tree,pitch);
      if(!run)break;
      const a=run.points[0],b=run.points.at(-1);
      for(const [x,y] of [a,b]){
        assert.ok(edges.some(([[u,v],[r,s]])=>
          Math.abs((x-u)*(s-v)-(y-v)*(r-u))<1e-5&&
          (x-u)*(x-r)+(y-v)*(y-s)<1e-5));
      }
      edges.push([a,b]);
      slopes.add((Math.round(Math.atan2(a[1]-b[1],a[0]-b[0])*180/Math.PI)+180)%180);
      depth=Math.max(depth,run.depth);
      assert.ok(run.start===tree.start&&run.end>run.start);
      assert.ok(run.width>0&&run.width<5);
      tree.start=run.end;
      assert.ok(edges.length<=1605);
    }
    assert.ok(depth>=7&&depth<20);
    if(mode==='orthogonal'||mode==='parallel')assert.deepEqual([...slopes].sort(),[0,90]);
    else assert.ok(slopes.size>=3);
    return edges.length-4;
  }
  assert.equal(inkDivisionModes.length,4);
  for(const mode of inkDivisionModes)assert.ok(count(mode,.94)>1.5*count(mode,.15));
});

test('a recursive cut advances only at the pen tip, then lifts before the next cut',()=>{
  const {inkDivisions,inkDrawDivisions}=vm.runInNewContext(source+'\n({inkDivisions,inkDrawDivisions})');
  const tree=inkDivisions([[0,0],[160,0],[160,100],[0,100]],'orthogonal',2,11);
  const paths=[];
  const ctx={beginPath(){paths.push([])},moveTo(x,y){paths.at(-1).push([x,y])},
    lineTo(x,y){paths.at(-1).push([x,y])},stroke(){}};
  const draw=t=>inkDrawDivisions(ctx,tree,t,.58,.6);
  draw(.0001);
  const edge=tree.run.end;
  draw(edge*.55);
  assert.equal(paths.length,2);
  assert.deepEqual(paths[0].at(-1),paths[1][0]);
  draw(edge*.55);
  assert.equal(paths.length,2);
  draw(edge);
  const last=paths.at(-1).at(-1);
  assert.ok(last[0]===0||last[0]===160||last[1]===0||last[1]===100);
  assert.ok(draw(1));
  const done=paths.length;
  draw(1);
  assert.equal(paths.length,done);
});
