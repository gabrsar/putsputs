const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

// Drive the editable scene callbacks with exact event times, without a GL context.
function instrument(name){
 const source=fs.readFileSync(path.join(__dirname,'..','presets',name+'.js'),'utf8');
 let scene;
 new Function('p','a','s','window',source)(null,{},null,{HudInstruments:{draw(p,a,s,cb){scene=cb;}}});
 const noop=()=>{},g={rect:noop,plate:noop,ring:noop,line:noop,cross:noop,glow:noop,label:noop,
  portrait:noop,sat:x=>Math.max(0,Math.min(1,x))};
 let t=0;
 const m={};
 function frame(dt,events={}){
  t+=dt;
  scene(g,m,{dt,t,seed:1337,rhythm:{},kick:0,hat:0,snare:0,low:0,mid:0,high:0,
   quiet:false,calm:false,...events},1600,900);
 }
 return {m,frame};
}
test('Crossfire contacts keep their positions and count across frame rates',()=>{
 for(const fps of [30,60,120])for(const delta of [-.2,0,.2]){
  const {m,frame}=instrument('crossfire');
  for(let k=0;k<=fps;k++)frame(1/fps,{kick:+(k===Math.max(0,-delta*fps)),snare:+(k===Math.max(0,delta*fps))});
  assert.equal(m.total,6);
  const x=m.marks.reduce((sum,mark)=>sum+mark.pos,0)/6;
  assert.ok(Math.abs(x-(.5+delta/2))<.0001);
  frame(0);assert.equal(m.total,6);
  for(let i=0;i<25;i++)frame(.1,{quiet:true});
  assert.equal(m.marks.length+m.shots.length,0);
 }
});
test('Crossfire cannot stamp an isolated hit and a long frame does not lose a contact',()=>{
 const {frame,m}=instrument('crossfire');
 frame(.01,{kick:1});
 for(let i=0;i<14;i++)frame(.1,{hat:1});
 assert.equal(m.total,0);
 frame(.01,{snare:1,kick:1});
 for(let i=0;i<8;i++)frame(.1);
 assert.equal(m.total,6);
});
test('Black Box counts matching holes only and leaves sealed punches intact',()=>{
 const {frame,m}=instrument('black-box');
 for(let i=1;i<=63;i++){
  frame(1/12,{hat:+([1,4,7,10,49,52,55].includes(i)),snare:+(i===58)});
  if(i<=49)assert.equal(m.lit,0);
 }
 assert.equal(m.lit,3);
 const sealed=m.tape.slice(0,60);
 const pos=m.pos;frame(0);assert.equal(m.pos,pos);
 for(let k=0;k<20;k++)frame(.1,{quiet:true});
 assert.equal(m.lit,0);assert.deepEqual(m.tape.slice(0,60),sealed);
 const stopped=m.pos;frame(.1,{quiet:true});assert.equal(m.pos,stopped);
});
test('Overload requires a charged circuit and a new bass attack, then recovers',()=>{
 const {frame,m}=instrument('overload');
 frame(.02,{kick:1,low:.5});assert.equal(m.trips,0);
 for(let i=0;i<50;i++)frame(.1,{low:.9,hat:1});
 assert.equal(m.trips,0);
 frame(.02,{kick:.9,low:.8});assert.equal(m.trips,1);
 const saved=JSON.stringify(m);frame(0);assert.equal(JSON.stringify(m),saved);
 for(let i=0;i<35;i++)frame(.1,{quiet:true});
 frame(.02,{kick:.9,low:.8});assert.equal(m.trips,1);
 assert.equal(m.packets.length,1);
 for(let i=0;i<100;i++)frame(.1,{low:1,kick:1,calm:true});
 assert.equal(m.trips,1);
});
