const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../ink-sheet.js'),'utf8');

function frames(){
  const origins=[],angles=[];
  class Path2D{moveTo(){}lineTo(){}closePath(){}}
  const ctx={scale(){},fillRect(){},save(){},restore(){},clip(){},fill(){},stroke(){},
    beginPath(){},arc(){},closePath(){},moveTo(){},drawImage(){},
    translate(x,y){origins.push([x,y]);},rotate(angle){angles.push(angle);}};
  const document={createElement:()=>({getContext:()=>ctx})};
  const sheet=vm.runInNewContext(source+'\ncreateInkSheet(1200,800,1337,5)',{document,Path2D});
  return (bass=0,onset=0,mid=0)=>{
    origins.length=angles.length=0;
    sheet.advance({dt:1/60,bass,mid,rhythm:{onset}},1);
    return {positions:new Set(origins.map(String)),angle:angles.at(-1)};
  };
}

test('strong beats add independent frames, sustained bass and weak hits do not retrigger',()=>{
  const tick=frames();
  assert.equal(tick().positions.size,1);
  assert.equal(tick(.1,.2).positions.size,1);
  const first=tick(.85,.9).positions;
  assert.equal(first.size,2);
  assert.ok(first.has('600,400'));
  for(let i=0;i<24;i++)assert.deepEqual(tick(.85).positions,first);
  tick();
  assert.equal(tick(.9,.9).positions.size,3);
});

test('mids accelerate the spiral without spawning random frames',()=>{
  const quiet=frames(),music=frames();
  const start=quiet().angle;
  music();
  let end;
  for(let i=0;i<45;i++){
    quiet();
    end=music(0,0,.85);
    assert.equal(end.positions.size,1);
  }
  assert.ok(Math.abs(end.angle-start)>.2);
  assert.equal(quiet().angle,start);
});
