// ./dev.sh && node tests/pista-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const base='http://localhost:7777/';
const ids=['nadir','polifase','quorum','avesso','dizima','limiar','paralaxe','pressagio','febre'];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1248,height:702}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('pista'))errors.push(r.url());});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
  page.setDefaultTimeout(12000);
  async function ready(id,model){
   await page.waitForFunction(([id,m])=>typeof state!=='undefined'&&state.pista?.id===id&&
    state.pista.model===m&&PresetSettings.model===m&&!visualTransition.active,[id,model]);
   assert.equal(await page.inputValue('#preset'),'file:presets/pista-'+id+'.js');
   assert.equal(await page.textContent('#error'),'');
   assert.equal(new URL(page.url()).searchParams.get('pista-model'),String(model));
   if(id==='febre'){
    const deck=page.locator('#quick-model');
    assert.equal(await page.locator('#febre-cue,#quick-model img').count(),0);
    assert.equal(await deck.innerText(),'');
    assert.equal(await deck.locator('button[aria-label] > svg.model-icon').count(),5);
    assert.equal(await deck.locator('button[aria-pressed=true]').count(),1);
    assert.equal(await deck.locator('button').nth(model).getAttribute('aria-pressed'),'true');
   }
  }
  async function open(id,model){
   await page.goto(base+'?preset=pista-'+id+'&pista-model='+model,{waitUntil:'domcontentloaded'});
   await ready(id,model);
  }
  await open('febre',0);
  await page.keyboard.down('d');
  await page.waitForFunction(()=>state.pista.memory.lock>.88);
  await page.keyboard.up('d');
  await page.waitForFunction(()=>state.pista.memory.impact>0&&state.pista.memory.lock<.15);
  await page.evaluate(()=>avsPlayer.toggle({smooth:false}));
  await page.waitForFunction(()=>avsPlayer.visualPaused&&!avsPlayer.pausing);
  const point=()=>page.evaluate(()=>[state.pista.t,state.pista.memory.leader,state.pista.time]);
  const frozen=await point();
  await page.waitForTimeout(180);
  assert.deepEqual(await point(),frozen);
  await page.evaluate(()=>avsPlayer.toggle({smooth:false}));
  await page.waitForFunction(t=>state.pista.t>t,frozen[0]);
  for(const id of ids){
   const n=id==='febre'?4:3;
   await open(id,n);
   const buttons=page.locator('#quick-model .variant-choice');
   assert.equal(await buttons.count(),n+1,id);
   for(let i=n-1;i>=0;i--){
    await buttons.nth(i).evaluate(b=>b.click());
    await ready(id,i);
   }
   await page.setViewportSize({width:390,height:844});
   await page.waitForFunction(()=>sketch.height>sketch.width);
   await page.setViewportSize({width:1536,height:576});
   await page.waitForFunction(()=>sketch.width>sketch.height*2.5);
   assert.equal(await page.textContent('#error'),'');
  }
  // Use the bundled drawing and deterministic band envelopes. No tracks or microphone.
  // The widest bloom sample needs both adjacent mip levels. Check the
  // actual bound texture after resizing across landscape and portrait.
  const levels=await page.evaluate(async()=>{
   const run=new Function('p','a','s',await presetLibrary.getCode('file:presets/pista-febre.js'));
   const state={},result=[];
   const a={seed:123,level:.4,bass:.7,mid:.2,treble:.12,dt:1/60,shaderScale:1,
    directWebGL:true,presetParams:{model:1},presentWebGL(canvas){
     const gl=canvas.getContext('webgl2'),T=gl.TEXTURE_2D;
     result.push([canvas.width,canvas.height,gl.getTexParameter(T,gl.TEXTURE_IMMUTABLE_LEVELS),
      gl.getTexParameter(T,gl.TEXTURE_MAX_LEVEL),gl.getError()]);
    }};
   try{
    for(const [width,height] of [[1920,1080],[390,844],[240,100],[1,1],[1280,720]])run({width,height},a,state);
   }finally{state.dispose?.();}
   return result;
  });
  assert.equal(levels.length,5);
  for(const [w,h,n,last,error] of levels){
   const top=Math.floor(Math.log2(Math.max(w,h)));
   const tap=5.98+Math.log2(Math.max(.46,Math.min(h,w*1.25)/540));
   assert.ok(last>=Math.min(top,Math.ceil(tap))&&last<=top);
   assert.equal(n,last+1);
   assert.equal(error,0);
   if(w===1920)assert.equal(n,8);
  }
  const result=await page.evaluate(async()=>{
   const fn=new Function('p','a','s',await presetLibrary.getCode('file:presets/pista-febre.js'));
   const s={},p={width:272,height:153};
   const frame={seed:547,level:.35,dt:.05,analysisDt:.05,bass:.7,mid:.2,treble:.12,
    presetParams:{model:0},shaderScale:1,directWebGL:true,presentWebGL(){},rhythm:{}};
   function run(n,overrides={}){
    Object.assign(frame,overrides);
    for(let i=0;i<n;i++)fn(p,frame,s);
   }
   try{
    run(240);
    const v=s.pista,m=v.memory;
    const held=v.scene===1&&v.beats.length===0;
    const visits=[v.scene];
    run(48,{bass:0,mid:0,treble:0,level:0});
    const compressed=m.armed&&m.lock>.94&&m.impact===0;
    run(6,{treble:.85,level:.18});
    const isolated=m.armed&&m.impact===0;
    run(12,{bass:.78,level:.4});
    const burst=!m.armed&&m.impact>.6&&m.lock<.05;
    if(v.scene!==visits.at(-1))visits.push(v.scene);
    for(let k=0;k<128;k++){
     run(1,{bass:.74,mid:k%2?.51:.08});
     run(6,{bass:.055,mid:.05});
     if(v.scene!==visits.at(-1))visits.push(v.scene);
    }
    const memory=v.beats.length;
    run(210,{level:0,mid:0,bass:0,treble:0});
    const end=[v.t,v.scene,v.lastAttack];
    run(60);
    const still=end[0]===v.t&&end[1]===v.scene&&end[2]===v.lastAttack;
    run(12,{reducedMotion:true,level:.14,mid:.31,dt:.0225});
    return {held,compressed,isolated,burst,visits,memory,still,calm:v.calm&&v.step<=.0225};
   }finally{s.dispose?.();}
  });
  for(const key of ['held','compressed','isolated','burst','still','calm'])assert.ok(result[key],key);
  assert.equal(result.memory,12);
  assert.ok(result.visits.length>=6);
  assert.equal(new Set(result.visits.slice(0,4)).size,4);
  assert.deepEqual(errors,[]);
  console.log('Pista: 9 presets, 28 movements, deck, deep links, pause, resize, sustained tone, drop, silence and reduced motion passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
