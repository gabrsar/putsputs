const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../ink-sheet.js'),'utf8');

// Record the nib and the start of each physical pass separately. A split
// brush can draw several bristles for a single pass.
function paper(mode,seed=1337,onGuide=()=>{}){
  class Path2D {lineTo(){} closePath(){}}
  function context(){
    let pen,points;
    return {
      lines:[],pages:0,
      save(){},restore(){},rotate(){},scale(){},clip(){},setLineDash(){},arc(){},drawImage(){},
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
    createInkSheet`,{document,Path2D,onGuide});
  const sheet=create(1280,800,seed,mode);
  assert.equal(sheet.preview,sheet.canvas);
  const ctx=sheet.canvas.getContext(),spectrum=new Float32Array(512);
  return (bins,dt=1/60,speed=1)=>{
    spectrum.fill(0);
    for(const [bin,level] of Object.entries(bins))spectrum[bin]=level;
    ctx.lines=[];
    sheet.advance({dt,analysisDt:dt,spectrum,binHz:24000/512},speed);
    assert.equal(ctx.pages,1);
    return ctx.lines;
  };
}

const notes=Object.fromEntries([2,4,9,20,44,94,200].map(bin=>[bin,.55]));
for(const mode of [2,4]){
  const name=mode===2?'Mosaic':'Sketches';
  test(name+' draws seven incremental, independent strokes',()=>{
    const tick=paper(mode);
    let prev=tick(notes);
    assert.equal(new Set(prev.map(line=>line.pen)).size,7);
    for(const bin of Object.keys(notes)){
      const next=tick({[bin]:.96});
      assert.equal(next.length,1);
      const first=prev.find(line=>line.pen===next[0].pen);
      assert.ok(first);
      assert.deepEqual(first.points.at(-1),next[0].points[0]);
      assert.ok(next[0].width>first.width);
      prev=prev.filter(line=>line!==first);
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
        for(let frame=0;frame<220;frame++){
          const [line]=tick({[bin]:.8},.1);
          pen??=line.pen;
          if(pen!==line.pen)break;
        }
      }
      return total;
    }
    assert.ok(count(390)>1.3*count(145));
  });
  test(name+' reuses existing regions without clearing the sheet',()=>{
    const regions=new Set(),styles=new Set(),tools=new Set();
    const tick=paper(mode,1337,s=>{
      if(s.id)styles.add(s.id);
      if(s.tool)tools.add(s.tool);
    });
    let revisited=0;
    for(let i=0;i<900;i++){
      for(const line of tick(notes,.1,3)){
        if(i<320)regions.add(line.pen);
        else {
          assert.ok(regions.has(line.pen));
          revisited++;
        }
      }
    }
    assert.ok(revisited>1000);
    assert.equal(styles.size,28);
    assert.ok(tools.has('stump')&&tools.has('drag')&&tools.has('rubber'));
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
