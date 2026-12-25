// ./dev.sh && node tests/pipes-browser.cjs
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540},locale:'pt-BR'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('pipes'))errors.push(r.url());});
  for(const model of [0,1,2]){
   await page.goto('http://localhost:7777/?preset=pipes&pipes-model='+model+'&preset-seed=1337');
   await page.waitForFunction(()=>typeof state!=='undefined'&&state.pipes?.frames>2,null,{timeout:10000});
   assert.equal(await page.evaluate(()=>state.pipes.model),model);
  }
  const result=await page.evaluate(async()=>{
   const draw=new Function('p','a','s',await(await fetch('/presets/pipes.js')).text());
   const p={width:320,height:180},s={};
   function tick(dt=.1,bass=0,onset=0,treble=0,model=0,pipeRate=1){
    draw(p,{dt,bass,treble,rhythm:{onset},presetParams:{model,pipeRate},seed:1337,
     directWebGL:true,presentWebGL(){}},s);
   }
   tick();
   const z=s.pipes,{gl}=z;
   function light(){
    const pixels=new Uint8Array(p.width*p.height*4);
    gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return pixels.reduce((sum,x,i)=>sum+(i%4===3?0:x),0);
   }
   const quiet=z.distance;
   const finishes=[0,1,2].map(i=>{tick(0,0,0,0,i);return light();});
   tick(.1,0,0,1,0,0);
   const bright=light();
   tick(.1,1);
   const bass=z.distance-quiet;
   tick(.01,0,1);
   const queued=z.turn;
   tick(.15,0,0,0,0,3);
   const consumed=!z.turn;
   for(let i=0;i<100;i++)tick(.15,1,0,0,1,3);
   const cycles=z.cycles;
   p.width=180;p.height=320;tick();
   const portrait=light(),error=gl.getError();
   s.dispose();
   return {quiet,bass,finishes,bright,queued,consumed,cycles,portrait,error};
  });
  assert.ok(result.quiet>0&&result.bass>result.quiet);
  assert.ok(result.finishes.every(x=>x>0)&&new Set(result.finishes).size===3);
  assert.ok(result.bright>result.finishes[0]);
  assert.ok(result.queued&&result.consumed);
  assert.ok(result.cycles>1&&result.portrait>0);
  assert.equal(result.error,0);
  assert.deepEqual(errors,[]);
  console.log(result);
 }finally{await browser.close();}
})();
