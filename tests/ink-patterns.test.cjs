const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../ink-sheet.js'),'utf8');

// Observe the real drawing commands. Each pen clips once to its outline,
// then scales the 24-unit design for each repetition inside that outline.
function sheet(mode,seed=1337){
  class Path2D {constructor(svg){this.svg=svg} lineTo(){} closePath(){}}
  function context(){
    let depth=0,marks;
    return {
      pens:[],outlines:0,
      save(){depth++},restore(){depth--;if(!depth)marks=null},
      fillRect(){},drawImage(){},rotate(){},translate(){},setLineDash(){},
      beginPath(){},rect(){},arc(){},fill(){},
      stroke(path){if(path.svg===undefined)this.outlines++},
      clip(path){if(path)this.pens.push(marks=[])},
      scale(x){if(marks)marks.push(x)}
    };
  }
  const document={createElement(){const ctx=context();return {getContext:()=>ctx}}};
  const create=vm.runInNewContext(source+'\ncreateInkSheet',{document,Path2D});
  const drawing=create(1280,800,seed,mode);
  const live=drawing.preview.getContext(),dry=drawing.canvas.getContext();
  const spectrum=new Float32Array(512);
  return (bins,level,dt=1/60,present=true)=>{
    spectrum.fill(0);
    for(const bin of bins)spectrum[bin]=level;
    live.pens=[];live.outlines=0;
    drawing.advance({dt,analysisDt:dt,spectrum,binHz:24000/512},1,present);
    assert.equal(live.outlines,live.pens.length);
    return {pens:live.pens,dried:dry.pens.length};
  };
}

const notes=[2,4,9,20,44,94,200];
for(const mode of [2,4]){
  const name=mode===2?'Mosaic':'Sketches';
  test(name+' changes mark size only in the sounding register',()=>{
    for(const [k,bin] of notes.entries()){
      const quiet=sheet(mode)([bin],.09,.1).pens;
      const loud=sheet(mode)([bin],.9,.1).pens;
      assert.equal(quiet.length,7);
      for(let i=0;i<7;i++){
        assert.ok(quiet[i].length>0);
        if(i===k)assert.ok(loud[i][0]>1.4*quiet[i][0]);
        else assert.deepEqual(loud[i],quiet[i]);
        assert.equal(loud[i].length,quiet[i].length);
      }
    }
  });
  test(name+' responds to a new attack before the current drawing finishes',()=>{
    const tick=sheet(mode);
    for(let i=0;i<6;i++)tick([4],.58,.1);
    const before=tick([4],.58,.05);
    const accent=tick([4],.73,.05);
    tick([4],.45,.1);
    const release=tick([4],.45,.1);
    assert.equal(release.dried,0);
    assert.ok(accent.pens[1][0]>before.pens[1][0]*1.1);
    assert.ok(release.pens[1][0]<before.pens[1][0]*.9);
    assert.deepEqual(accent.pens[0],before.pens[0]);
  });
  test(name+' packs more repetitions into the same area at higher pitch',()=>{
    const repeats=bin=>{
      let count=0;
      for(let seed=10;seed<18;seed++)count+=sheet(mode,seed)([bin],.8,.1).pens[6].length;
      return count;
    };
    // Both tones fall inside the highest register at the same amplitude.
    assert.ok(repeats(390)>1.45*repeats(145));
  });
  test(name+' staggers pen changes and stops drawing in silence',()=>{
    const tick=sheet(mode);
    const initial=tick([],0);
    for(let n=0;n<80;n++)assert.deepEqual(tick([],0),initial);
    const changes=new Set();
    for(let n=0;n<330;n++){
      const {dried}=tick(notes,.65,1/60,false);
      if(dried)changes.add(dried);
    }
    assert.ok(changes.size>=7);
    const before=tick(notes,.65,0);
    assert.deepEqual(tick(notes,.65,0),before);
    assert.ok(before.dried>=7);
  });
}
