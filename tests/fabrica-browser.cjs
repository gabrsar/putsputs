// Run after ./dev.sh. Sweep every district and accelerate time to the first dangerous crossing.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}});
  await p.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:'http://localhost:7777/'}]);
  await p.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message.slice(0,130)));
  p.on('response',r=>{if(r.status()>=400&&/fabrica|travessia/.test(r.url()))errors.push(r.url())});
  // Reopening the same held Travessia link must change the first district.
  const openings=new Set();
  for(let i=0;i<3;i++){
   if(i)await p.reload();
   else await p.goto('http://localhost:7777/?preset=travessia&world=fabrica&travel=hold&preset-seed=1337');
   await p.waitForFunction(()=>state.world===8&&state.works?.elapsed>.2);
   openings.add(await p.evaluate(()=>state.works.route.stretches.get(0)[0]));
   const params=new URL(p.url()).searchParams;
   for(const [key,value] of Object.entries({world:'fabrica',travel:'hold','preset-seed':'1337'}))
    assert.equal(params.get(key),value);
  }
  assert.deepEqual(openings,new Set(['forest','assembly','mine']));
  await p.goto('http://localhost:7777/?preset=fabrica');
  await p.waitForFunction(()=>state.world===8&&state.works?.elapsed>1);
  assert.equal(await p.evaluate(()=>document.getElementById('preset').value),'file:presets/fabrica.js');
  // Test the standalone UI and the URL separately from the renderer sweep.
  const field=name=>p.locator('#journey-'+name);
  assert.equal(await field('stay').count(),0);
  assert.equal(await field('pace').inputValue(),'walk');
  assert.deepEqual(await field('pace').locator('option').evaluateAll(rows=>rows.map(row=>row.value)),
   ['slow','walk','jog','run','sprint']);
  while(!await p.locator('#control-studio').isVisible())await p.locator('#settings-toggle').click();
  await p.locator('[data-tab=shader]').click();
  const choose=async (name,value)=>{
   const source=p.locator('#journey-'+name);
   const label=await source.locator('option[value="'+value+'"]').textContent();
   await p.locator('#control-studio [data-group="journey-'+name+'"]').getByRole('button',{name:label,exact:true}).click();
  };
  const clock=await p.evaluate(()=>state.time);
  await choose('character','alien');
  await choose('pace','jog');
  await choose('action','push');
  await p.waitForFunction(()=>state.actor.character==='alien'&&state.actor.action==='push'&&state.walk.pace.mode==='jog');
  assert.ok(await p.evaluate(t=>state.time>=t&&state.world===8&&!state.cut,clock));
  const link=new URL(p.url());
  assert.equal(link.searchParams.get('character'),'alien');
  assert.equal(link.searchParams.get('pace'),'jog');
  assert.equal(link.searchParams.get('action'),'push');
  assert.equal(link.searchParams.has('world'),false);
  assert.equal(link.searchParams.get('factory-attacks'),'1');
  await p.reload();
  await p.waitForFunction(()=>state.actor?.character==='alien'&&state.actor.action==='push');
  await p.goto('http://localhost:7777/?preset=fabrica&traveler=0&factory-attacks=0');
  for(const name of ['character','action','pace'])assert.ok(await field(name).isDisabled());
  assert.equal(await field('character').inputValue(),'alien');
  assert.equal(new URL(p.url()).searchParams.get('factory-attacks'),'0');
  const stats=await p.evaluate(async()=>{
   const code=await (await fetch('/presets/travessia.js')).text();
   const draw=new Function('p','a','s',code+'\nreturn {lane,railOrigin,roadU,collision,strideBoost,region:district(Math.floor(distance/lane+.5)),fight};');
   const c=document.createElement('canvas');c.width=960;c.height=540;
   const p={width:c.width,height:c.height,drawingContext:c.getContext('2d')};
   const regions=new Set(),guns=new Set();let frames=0,crashes=0;
   for(const n of [0,1,3]){
    const factory=Object.fromEntries(['density','bots','attacks','pollution','cycle','events'].map(k=>[k,n]));
    const a={seed:1337,dt:.11,presetParams:{factory}},s={};
    const initial=draw(p,a,s);
    for(let i=-2;i<64;i++)for(let j=0;j<4;j++){
     s.distance=(i+j*.24)*initial.lane;s.works.day=i/64;
     a.bass=Math.max(0,Math.sin(i*4+j));
     const k=draw(p,a,s);frames++;regions.add(k.region);
     if(k.fight)guns.add(+k.fight.laser);
     if(!Number.isFinite(k.roadU)||!Number.isFinite(k.strideBoost))throw Error('positions');
     if(n===0&&(k.fight||k.collision||k.region!=='forest'))throw Error('disabled');
    }
   }
   const s={},a={dt:1/30,presetParams:{factory:{}}};
   let k=draw(p,a,s);s.distance=k.railOrigin-1320;s.works.elapsed=535;
   for(let i=0;i<525;i++){
    k=draw(p,a,s);frames++;
    if(k.collision)crashes++;
    if(i%31===1){
     const age=s.works.elapsed,dist=s.distance,shot=s.works.shots;
     draw(p,{...a,dt:0},s);
     if(age!==s.works.elapsed||dist!==s.distance||s.works.shots!==shot)throw Error('pause');
    }
   }
   return {frames,regions:[...regions],guns:[...guns],crashes,resumed:!k.collision&&k.roadU>k.railOrigin};
  });
  console.log(stats);
  assert.ok(stats.crashes>90&&stats.resumed&&stats.regions.length===13&&stats.guns.length===2);assert.deepEqual(errors,[]);
 }finally{await b.close();}
})();
