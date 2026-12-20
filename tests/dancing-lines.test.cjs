const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../ink-sheet.js'),'utf8');

test('dancing lines travel across the stage, fold with sound and relax in silence',()=>{
  const paths=[];
  const ctx={scale(){},fillRect(){paths.length=0;},beginPath(){paths.push([]);},
    moveTo(x,y){paths.at(-1).push([x,y]);},lineTo(x,y){this.moveTo(x,y);},stroke(){}};
  const document={createElement:()=>({getContext:()=>ctx})};
  const sheet=vm.runInNewContext(source+'\ncreateInkSheet(1200,800,1337,8)',{document});
  function play(level,seconds){
    const counts=new Set();
    let reversed=false;
    for(let i=0;i<seconds*60;i++){
      sheet.advance({dt:1/60,bass:level,mid:level,treble:level,rhythm:{onset:i%30===0?level:0}},1);
      assert.ok(paths.length>=3&&paths.length<=232);
      for(const p of paths){
        assert.ok(p.length>=2&&p.length<=9);
        assert.ok(p.every(([x,y])=>x>=0&&x<=1200&&y>=0&&y<=800));
        if(p[0][0]>p.at(-1)[0])reversed=true;
        counts.add(p.length);
      }
    }
    assert.ok(reversed);
    return counts;
  }
  const counts=play(1,6);
  assert.ok(counts.has(9)&&counts.size>=6);
  const full=paths.length;
  assert.ok(full>120);
  play(0,9);
  assert.ok(paths.length<35&&paths.length<full/4);
  assert.ok(paths.some(p=>p.length===2));
  assert.ok(paths.every(p=>p.length<=4));
});
