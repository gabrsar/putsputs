// ./dev.sh && node tests/permanent-points-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/?preset=permanent-points&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337';

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540},locale:'pt-BR'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
  await page.route('**/*',r=>{
   const request=r.request();
   return request.resourceType()==='media'||new URL(request.url()).origin!=='http://localhost:7777'?r.abort():r.continue();
  });
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof state!=='undefined'&&state?.wet?.length>0);
  assert.equal(await page.inputValue('#preset'),'file:presets/permanent-points.js');
  const checks=await page.evaluate(()=>{
   $('watch-script').checked=false;
   sketch.noLoop();
   // Keep the real host, palette and controls, replacing only the analysis samples.
   // Read a copy so Chrome does not migrate the live drawing between GPU and CPU.
   const copy=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
   const digest=ctx=>{
    const {width,height}=ctx.canvas;
    copy.canvas.width=width;copy.canvas.height=height;
    copy.drawImage(ctx.canvas,0,0);
    const bytes=copy.getImageData(0,0,width,height).data;
    let hash=0;
    for(let i=0;i<bytes.length;i++)hash=Math.imul(hash^bytes[i],16777619);
    return hash;
   };
   const ink=s=>[digest(s.paper),digest(s.fringe)];
   const sample=(s,levels,options={})=>{
    const {reduced=false,dt=1/30,hit=false,enabled=true,level=Math.max(...levels),seed=1337}=options;
    const groups=levels.map((value,i)=>({low:[30,330,5100][i],high:[200,2400,16000][i],
      enabled,hit,level:value,db:value*55-80}));
    drawCode(sketch,{...a,groups,seed,level,visualLevel:db=>(db+80)/55,reducedMotion:reduced,
     dt:reduced?dt*.45:dt,analysisDt:dt,rhythm:{onset:hit?1:0},music:{energy:.6,trend:0}},s);
   };
   const quiet=s=>sample(s,[.7,.6,.4],{level:0,hit:true});
   const screen=()=>digest(sketch.drawingContext);
   const stamp=s=>sample(s,[.84,.4,.18],{hit:true});
   const test={},fresh={};
   quiet(fresh);
   const empty=screen();
   sample(fresh,[1,1,1],{enabled:false,hit:true});
   test.silence=screen()===empty&&fresh.wet.length===0&&!fresh.load.some(Boolean);
   stamp(fresh);
   const first=screen(),phase=fresh.phase,ready=fresh.ready;
   test.opening=first!==empty;
   for(let i=0;i<10;i++)stamp(fresh);
   test.heldHit=ready===fresh.ready;
   sample(fresh,[.12,.5,.9]);
   stamp(fresh);
   test.nextHit=fresh.ready>ready;
   const old=ink(fresh).join(),frozen=screen();
   for(let i=0;i<120;i++)quiet(fresh);
   test.frozen=screen()===frozen&&ink(fresh).join()===old;
   sample(fresh,[1,1,1],{dt:0,hit:true});
   test.paused=screen()===frozen;
   const params=a.presetParams;
   const controls={pigmentSize:params.pigmentSize,chromaFringe:params.chromaFringe};
   params.pigmentSize=2.2;quiet(fresh);
   test.sizeOnlyNew=screen()===frozen;
   params.chromaFringe=0;quiet(fresh);const none=screen();
   params.chromaFringe=.75;quiet(fresh);
   test.fringes=none!==screen()&&ink(fresh).join()===old;
   Object.assign(params,controls);quiet(fresh);
   test.reversible=frozen===screen();
   const repeat=(size,seed=1337,reduced=false)=>{
    const s={};params.pigmentSize=size;
    sample(s,[.84,.4,.18],{hit:true,seed,reduced});
    const result={image:screen(),phase:s.phase,load:s.load.reduce((a,b)=>a+b,0)};
    s.dispose();
    return result;
   };
   test.seed=repeat(1).image===first&&repeat(1,92).image!==first;
   test.sizes=repeat(.3).load<repeat(2.2).load;
   test.reduced=repeat(1,1337,true).phase<phase;
   params.dynamicColor=true;
   test.palette=repeat(1).image!==first;
   params.dynamicColor=false;
   // Switch registers without resetting or removing untouched earlier pigment.
   const sampleCorner=()=>{
    copy.canvas.width=300;copy.canvas.height=240;
    copy.drawImage(fresh.paper.canvas,-1140,-270);
    return copy.getImageData(0,0,300,240).data;
   };
   const reference=sampleCorner();
   for(let i=0;i<45;i++)sample(fresh,[0,0,.8]);
   const current=sampleCorner();
   test.memory=reference.some(Boolean)&&reference.every((n,i)=>n===current[i]);
   test.register=fresh.voice<0;
   for(let i=0;i<60;i++)sample(fresh,[.9,0,0]);
   test.response=fresh.voice>0&&fresh.wet.length<=480;
   fresh.dispose();
   test.dispose=fresh.paper.canvas.width===1&&fresh.fringe.canvas.height===1&&!fresh.wet.length;
   const visible=()=>{
    digest(sketch.drawingContext);
    const pixels=copy.getImageData(0,0,copy.canvas.width,copy.canvas.height).data;
    return pixels.some((value,i)=>i%4!==3&&value>65);
   };
   window.pointsTest={ink,visible,quiet,stamp,phase:state.phase,paper:ink(state).join()};
   return test;
  });
  for(const [key,ok] of Object.entries(checks))assert.ok(ok,key);
  for(const [width,height] of [[390,844],[844,390],[960,540]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(([w,h])=>sketch.width===w&&sketch.height===h,[width,height]);
   assert.ok(await page.evaluate(()=>{
    const t=pointsTest;t.quiet(state);
    return t.ink(state).join()===t.paper&&state.phase===t.phase&&t.visible();
   }),'resize '+width);
  }
  await page.keyboard.press('c');
  const cleared=await page.evaluate(()=>{
   const t=pointsTest;
   const empty=!state.wet.length&&!state.load.some(Boolean)&&t.ink(state).every(hash=>!hash);
   const same=state.phase===t.phase;
   t.stamp(state);
   return {empty,same,resumed:state.phase>t.phase&&state.wet.length>0,error:$('error').textContent};
  });
  assert.deepEqual(cleared,{empty:true,same:true,resumed:true,error:''});
  // The two models share controls but never write on the other sheet.
  await page.evaluate(()=>sketch.loop());
  const choose=label=>page.locator('#quick-model button[aria-label="'+label+'"]').evaluate(el=>el.click());
  await choose('Livre');
  await page.waitForFunction(()=>state.free?.wet.length&&a.presetParams.model===1,null,{timeout:4000});
  const link=page.url();
  assert.equal(new URL(link).searchParams.get('points-model'),'1');
  await page.evaluate(()=>{sketch.noLoop();window.originalPhase=state.phase;});
  await page.keyboard.press('c');
  assert.ok(await page.evaluate(()=>!state.free.wet.length&&state.wet.length>0&&state.phase===originalPhase));
  await page.evaluate(()=>sketch.loop());
  await choose('Original');
  await page.waitForFunction(()=>a.presetParams.model===0&&state.phase>originalPhase,null,{timeout:4000});
  assert.equal(new URL(page.url()).searchParams.has('points-model'),false);
  await page.goto(link,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.free?.wet.length>0,null,{timeout:6000});
  assert.deepEqual(errors,[]);
  console.log('OK: Pontos · tinta permanente, '+Object.keys(checks).length+' checks, rotation, C and resume');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
