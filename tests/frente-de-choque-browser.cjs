// ./dev.sh && node tests/frente-de-choque-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/?preset=frente-de-choque&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540},locale:'pt-BR'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('frente-de-choque'))errors.push(r.url());});
  page.setDefaultTimeout(10000);
  const ready=()=>page.waitForFunction(()=>typeof state!=='undefined'&&state.shock?.ready&&state.shock.frames>2);
  await page.goto(url);await ready();
  const result=await page.evaluate(async()=>{
   const code=await (await fetch('/presets/frente-de-choque.js')).text();
   const draw=new Function('p','a','s',code),s={},p={width:416,height:234};
   let time=0;
   function tick(bass=0,onset=0,opts={},dt=1/60,rhythm={},reducedMotion=false){
    time+=dt;
    draw(p,{analysisTime:time,analysisDt:dt,time,dt,seed:1337,bass,rhythm:{onset,...rhythm},
     presetParams:opts,reducedMotion,directWebGL:true,presentWebGL(){}},s);
   }
   tick();
   const z=s.shock;
   const silent=z.launched;
   tick(.82,.76);
   const first=z.waves[0],launch=first.radius;
   for(let i=0;i<24;i++)tick(.82,0);
   const sustained=z.launched,radius=first.radius;
   tick();
   tick(.21,.16);
   const second=z.waves[1];
   const overlap=z.waves.length;
   for(let i=0;i<5;i++)tick();
   const travelled=first.radius>radius&&second.radius>0;
   const distinct=second.force<first.force&&second.speed<first.speed;
   // Replay the same instant with and without visible condensation.
   const {gl}=z;
   function pixels(vapor,rainfall=1){
    tick(0,0,{condensation:vapor,rainfall},0);
    const bytes=new Uint8Array(p.width*p.height*4);
    gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    return bytes;
   }
   const full=pixels(1),bare=pixels(0);
   const changed=full.reduce((n,v,i)=>n+(v>bare[i]+4),0);
   for(let i=0;i<12;i++){
    tick(.67,.6,{force:2,propagation:.5},.1);
    tick(0,0,{},.1);
    tick(0,0,{},.05);
   }
   const bounded=z.waves.length;
   for(let i=0;i<140;i++)tick(0,0,{},.1);
   const settled=z.waves.length;
   // At two seconds the shell should still be visible and displaced drops
   // should catch more light on their way down than untouched rain.
   function highlights(){
    const water=pixels(0),dry=pixels(0,0);
    let sum=0;
    for(let i=0;i<water.length;i+=4)sum+=water[i]-dry[i];
    return sum;
   }
   const stillRain=highlights();
   tick(.9,.72);
   for(let i=0;i<120;i++)tick();
   const lateRadius=z.waves[0]?.radius;
   const fallingRain=highlights();
   const late=pixels(1),clear=pixels(0);
   const lateMist=late.reduce((n,v,i)=>n+(v>clear[i]+3),0);
   for(let i=0;i<22;i++)tick(0,0,{},.1);
   const dissipated=z.waves.length===0;
   // Isolate surface motion from rain and vapor. Even a very soft onset at
   // minimum force and speed must carry a crest all the way to the lens.
   const quiet=pixels(0,0);
   const low={force:.2,propagation:.5,rainfall:0,condensation:0};
   tick(.04,.065,low);
   const ripple=z.waves.at(-1);
   function nearEdge(){
    const frame=pixels(0,0);
    let difference=0;
    for(let y=0;y<4;y++)for(let x=160;x<256;x++){
     const i=4*(p.width*y+x);
     difference+=Math.abs(frame[i]-quiet[i]);
    }
    return difference/(96*4);
   }
   let contact=-1,arrival=-1,earlyWater=-1,nearWater=-1;
   for(let i=1;i<=110;i++){
    tick(0,0,low,1/30);
    if(contact<0&&ripple.radius>=.28){contact=i;earlyWater=nearEdge();}
    if(arrival<0&&ripple.radius>=.46){arrival=i;nearWater=nearEdge();}
   }
   // The camera responds at the leading edge, after the initial splash.
   function impact(options,reduced=false){
    let start=-1,early=0,down=0,up=0,rest=0;
    for(let i=0;i<=90;i++){
     tick(i?0:.90,i?0:.72,options,1/60,{},reduced);
     const [x,y,scale,roll]=z.camera;
     const movement=Math.abs(x)+Math.abs(y)+Math.abs(scale-1)+Math.abs(roll);
     if(movement>0&&start<0)start=i;
     if(z.waves.at(-1)?.radius<.46)early+=movement;
     up=Math.max(up,y);down=Math.min(down,y);rest=movement;
    }
    return {start,early,down,up,rest};
   }
   const camera=impact({}),fast=impact({propagation:2});
   const weak=impact({force:.2}),reduced=impact({},true);
   const before=z.launched;
   tick(.04,0,{},.05,{phaseConfidence:.8,beatPhase:.95,beatPulse:.5});
   tick(.04,.034,{},.05,{phaseConfidence:.8,beatPhase:.01,beatPulse:.92});
   tick(.06,.31);
   const merged=z.launched-before;
   const error=gl.getError();
   s.dispose();
   return {silent,launch,sustained,radius,overlap,travelled,distinct,changed,bounded,settled,lateRadius,stillRain,fallingRain,lateMist,dissipated,contact,arrival,earlyWater,nearWater,camera,fast,weak,reduced,merged,error};
  });
  assert.equal(result.silent,0);
  assert.equal(result.launch,0);
  assert.equal(result.sustained,1);
  assert.ok(result.radius>.28);
  assert.equal(result.overlap,2);
  assert.ok(result.travelled&&result.distinct);
  assert.ok(result.changed>1000);
  assert.equal(result.bounded,10);
  assert.equal(result.settled,0);
  assert.ok(result.lateRadius>.6&&result.lateRadius<.89);
  assert.ok(result.lateMist>300);
  assert.ok(result.fallingRain>result.stillRain*1.3);
  assert.ok(result.dissipated);
  assert.equal(result.camera.early,0);
  assert.ok(result.camera.start>25&&result.camera.start<40);
  assert.ok(result.fast.start>0&&Math.abs(result.fast.start*2-result.camera.start)<=1);
  assert.ok(result.camera.down<-.007&&result.camera.up>.002);
  assert.equal(result.camera.rest,0);
  assert.ok(result.contact>0&&result.arrival>result.contact);
  assert.ok(result.earlyWater<6&&result.nearWater>result.earlyWater+8);
  assert.ok(result.weak.start>result.camera.start);
  assert.ok(result.weak.down<0&&result.weak.down>result.camera.down);
  assert.equal(result.weak.early,0);
  assert.equal(result.reduced.start,-1);
  assert.equal(result.merged,1);
  assert.equal(result.error,0);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>state.shock.canvas.width<state.shock.canvas.height);
  await page.evaluate(()=>presetLibrary.load('file:presets/terrain-history.js'));
  await page.waitForFunction(()=>!state.shock&&!visualTransition.active);
  await page.locator('#library-toggle').click();
  await page.locator('#preset-search').fill('Frente de Choque');
  const pick=page.locator('.preview-pick').filter({hasText:'Frente de Choque'});
  await pick.locator('img').evaluate(el=>el.decode());
  await pick.click();await ready();
  await page.waitForFunction(()=>!visualTransition.active&&state.shock.canvas.isConnected);
  assert.equal(await page.locator('#stage .direct-webgl-stage').count(),1);
  assert.deepEqual(errors,[]);
  console.log('Frente de Choque OK',result);
 }finally{await browser.close();}
})();
