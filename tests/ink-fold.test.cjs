const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../shader-studio.js'),'utf8');
const createFoldMotion=vm.runInNewContext(source.replace('return {template,isShader,','return {createFoldMotion,template,isShader,')+'\nShaderStudio.createFoldMotion');

function loop(){
  const state={};
  const send=(key,...v)=>state[key]=v;
  const advance=createFoldMotion({uniform3f:send,uniform4f:send},'fold','waves');
  return (dt,bass=0,speed=.035,reducedMotion=false)=>{
    advance({dt,bass,reducedMotion,rhythm:{onset:bass,speed:1.2}},[0,.5,.4,.3],dt,speed);
    return {...state};
  };
}

test('fold and twist keep phase across pen speed changes and frame rates',()=>{
  const step=loop();
  const before=step(.04);
  assert.deepEqual(step(0,0,.1),before);
  const after=step(.04,0,.07);
  for(const i of [0,1])assert.ok(Math.abs(after.fold[i]-3*before.fold[i])<1e-9);
  const half=loop();
  half(.02);
  assert.deepEqual(half(.02),before);
});

test('overlapping plucks keep their own ages and dissipate in silence',()=>{
  const step=loop();
  assert.deepEqual(step(.01,1).waves,[0,1,2,0]);
  for(let i=0;i<8;i++)step(.1);
  const second=step(.05,1);
  assert.equal(second.waves[0],0);
  assert.ok(Math.abs(second.waves[2]-.85)<1e-9);
  assert.equal(second.waves[3],1);
  for(let i=0;i<20;i++)step(.1);
  assert.deepEqual(step(.1).waves,[2,1,2,1]);
});

test('reduced motion attenuates both rotation and the travelling impulse',()=>{
  const full=loop()(.02,1);
  const slow=loop()(.02,1,.035,true);
  assert.ok(slow.fold.every((v,i)=>v>0&&v<full.fold[i]/4));
  assert.ok(slow.waves[1]<full.waves[1]/4);
});
