// Run with the canonical local server. The hour is sampled in simulated time.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},locale:'pt-BR'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost:7777/?preset=shader-saturn');
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.linked?.gl&&state.shaderAudio&&drawCode.analyticsPreset.endsWith('shader-saturn.js'));
  const read=()=>page.evaluate(()=>{
   const {gl,program}=state.linked;
   const get=k=>gl.getUniform(program,gl.getUniformLocation(program,k));
   return {error:gl.getError(),lens:get('lens'),forward:Array.from(get('forward')),zoom:a.orbitDrag?.zoom,ui:$('error').textContent};
  });
  assert.equal(await page.evaluate(()=>a.presetParams.saturnTrip),5);
  const before=await read();
  await page.mouse.move(465,370);await page.mouse.down();await page.mouse.move(965,300,{steps:12});await page.waitForTimeout(100);
  assert.ok(Math.abs((await read()).forward[0]-before.forward[0])>.55);
  await page.mouse.up();await page.mouse.wheel(0,-185);await page.waitForTimeout(240);
  assert.ok((await read()).zoom>1);
  await page.evaluate(()=>$('demo').click());
  await page.waitForFunction(()=>state.shaderAudio?.body.some(b=>b>.03));
  const playing=await read();
  assert.equal(playing.error,0);assert.equal(playing.ui,'');
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(500);
  assert.ok((await read()).lens>.68);
  await page.evaluate(()=>presetLibrary.load('file:presets/shader-space-ring.frag'));
  await page.waitForFunction(()=>drawCode?.analyticsPreset?.endsWith('shader-space-ring.frag')&&!visualTransition.active);
  assert.deepEqual(errors,[]);
  // Keep the everyday selector compact even on small screens.
  await page.goto('http://localhost:7777/?preset=shader-saturn&controls=1');
  const trips=page.locator('.cs-saturn-trips button');
  await trips.first().waitFor({timeout:5000});
  assert.deepEqual(await trips.allTextContents(),['Ring chase','Ring calm trip','Amaze trip','Cassini trip']);
  const details=page.locator('.cs-saturn-details');
  assert.equal(await details.evaluate(d=>d.open),true);
  await details.locator('summary').click();
  assert.equal(await details.evaluate(d=>d.open),false);
  for(const [i,id] of [1,3,5,2].entries()){
   await trips.nth(i).click({timeout:3000});
   await page.waitForFunction(value=>a.presetParams.saturnTrip===value,id,{timeout:3000});
  }
  assert.deepEqual(errors,[]);
  // Deep links have to reach the live preset, not just the saved controls.
  for(const [name,index,music,mode] of [['cassini',2,'storm',6],['chase',1,'led',3],['calm',3,'storm',0],['amaze',5,'ice',5],['racing',1,'led',3],['ice-rider',4,'vertex',4]]){
   await page.goto('http://localhost:7777/?preset=shader-saturn&saturn-trip='+name+'&saturn-music='+music);
   await page.waitForFunction(()=>typeof state!=='undefined'&&state.linked?.gl&&state.shaderAudio);
   const live=await page.evaluate(()=>{
    const {gl,program}=state.linked;
    const read=k=>gl.getUniform(program,gl.getUniformLocation(program,k));
    return [a.presetParams.saturnTrip,read('spacecraft'),read('musicMode'),gl.getError(),$('error').textContent];
   });
   assert.deepEqual(live,[index,Number(index===2),mode,0,'']);
  }
  assert.deepEqual(errors,[]);
  for(const [route,index] of [['rings',1],['skim',5],['aurora',6],['storm',7]]){
   await page.goto('http://localhost:7777/?preset=shader-saturn&saturn-trip=expedition&saturn-route='+route+'&saturn-camera-shield=off&saturn-speed=14.5&saturn-drive=manual');
   await page.waitForFunction(()=>typeof state!=='undefined'&&state.linked?.gl&&state.shaderAudio);
   assert.deepEqual(await page.evaluate(()=>[a.presetParams.route,a.presetParams.cameraShield,a.presetParams.saturnTrip,a.presetParams.ringSpeed,a.presetParams.ringDrive]),[index,0,0,14.5,0]);
  }
  await page.goto('http://localhost:7777/tests/shader-render.html');
  const result=await page.evaluate(async()=>{
   const code=await (await fetch('../presets/shader-saturn.js')).text();
   const render=new Function('p','a','s',code),s={},p={width:320,height:180};
   const a={time:0,dt:1/30,seed:1337,directWebGL:true,presentWebGL(){},presetParams:{visor:2}};
   render(p,a,s);
   const {gl,program}=s.linked;
   const read=k=>gl.getUniform(program,gl.getUniformLocation(program,k));
   const pixel=new Uint8Array(4),memory=[];
   let local=0,draws=0,peak=0;
   const check=()=>{
    render(p,a,s);draws++;
    if(read('localMix')>.5)local++;
    if(gl.getError()||gl.isContextLost())throw Error('WebGL failure at '+a.time);
    if(!Number.isFinite(read('lens')))throw Error('Lens at '+a.time);
    if(draws%60===0){
     gl.readPixels(160,90,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     peak=Math.max(peak,...pixel.subarray(0,3));
     memory.push(Math.round((performance.memory?.usedJSHeapSize||0)/1048576));
    }
   };
   for(let i=0;i<=3600;i++){
    a.time=i+.25;a.bass=i%3===0?.84:0;check();
   }
   for(let route=1;route<=7;route++){
    a.presetParams.route=route;
    for(const model of [0,1]){
     a.presetParams.model=model;
     for(let j=0;j<10;j++){
      a.time+=1;check();
      if(model===1&&(read('craft')!==0||read('warp')!==0||read('pulses[0]')[3]))throw Error('Observation overlay');
     }
    }
   }
   Object.assign(a.presetParams,{route:1,model:0,craftCamera:1,flightStyle:0,lighting:2,
    density:2,iceFog:.35,iceDust:1.8,aurora:0,rockDetail:2,scans:0});
   check();a.time+=30;check();
   const close=(key,value)=>{if(Math.abs(read(key)-value)>.001)throw Error(key+' = '+read(key));};
   close('time',17.4);close('iceFog',.35);close('iceDust',1.8);close('contrast',1.48);
   close('auroraMode',0);close('craft',1);close('craftScale',.53);close('localMix',1);
   if(read('swarm')<1.4)throw Error('High density not applied');
   a.presetParams.flightStyle=2;a.presetParams.aurora=1;a.time+=.5;check();
   close('time',17.9);close('auroraMode',1);
   const captions=[];
   const raw=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(value,...args){
    captions.push(value);return raw.call(this,value,...args);
   };
   for(let trip=0;trip<=5;trip++){
    for(let mode=0;mode<=6;mode++){
     Object.assign(a.presetParams,{saturnTrip:trip,musicMode:mode,units:mode%3,craftCamera:mode%5,fragments:mode%3,visor:2});
     a.time+=1; a.bass=mode%2?.9:0;check();
     close('spacecraft',Number(trip===2));close('musicMode',trip===3?0:mode);
    }
   }
   CanvasRenderingContext2D.prototype.fillText=raw;
   if(!captions.some(v=>v.endsWith(' mi'))||!captions.some(v=>v.endsWith(' km'))||
     captions.some(v=>/ (AU|UA)$/.test(v)))throw Error('Distance units');
   a.presetParams.saturnTrip=2;a.presetParams.musicMode=4;
   check();a.time+=387;check();
   if(read('weather')<=.1)throw Error('Aurora missing in polar shot');
   a.time+=24;check();
   close('weather',0);
   a.presetParams.craftCamera=0;
   await new Promise(r=>setTimeout(r,250));
   if(s.saturnShapeFallback)throw Error('Missing PDS geometry');
   for(let i=1;i<=19;i++){
    Object.assign(a.presetParams,{cassiniScene:i,saturnNotes:2,saturnRaw:i%2});
    check();a.time+=28;check();
    close('study',i);close('craftScale',1);
    close('craft',0);
    close('rawISS',i%2);
   }
   Object.assign(a.presetParams,{saturnTrip:1,craftCamera:0,headlight:1,ship:1,vehicle:2});
   check();a.time+=19.5;check();
   close('headlight',1);close('craftScale',.53);
   for(const o of [0,1,2]){
    a.presetParams.headlight=o;
    check();
    if(o===2)close('headlight',0);
   }
   // Check the actual fragment output of the ice and shield passes on a
   // fixed close encounter. A draw call alone can still be fully clipped.
   Object.assign(a.presetParams,{saturnTrip:0,route:1,cameraShield:1,musicMode:6,craftCamera:0,model:0,visor:0});
   a.bass=a.mid=a.treble=0;check();
   const queries=[],draw=gl.drawArrays,instanced=gl.drawArraysInstanced;
   const measure=(original,tag,pass='shardPass')=>(...args)=>{
    if(read(pass)!==tag)return original.apply(gl,args);
    const query=gl.createQuery();
    gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);
    original.apply(gl,args);
    gl.endQuery(gl.ANY_SAMPLES_PASSED);
    queries.push({tag,query});
   };
   gl.drawArrays=measure(draw,8);
   gl.drawArraysInstanced=measure(instanced,1);
   a.time+=23;a.bass=.96;a.mid=.82;a.treble=.7;check();
   gl.drawArrays=draw;gl.drawArraysInstanced=instanced;
   for(let i=0;i<60&&queries.some(({query})=>!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE));i++)
    await new Promise(requestAnimationFrame);
   for(const tag of [1,8]){
    if(!queries.some(q=>q.tag===tag&&gl.getQueryParameter(q.query,gl.QUERY_RESULT)))
     throw Error(tag===8?'Missing shield wave':'Missing shards');
   }
   queries.forEach(q=>gl.deleteQuery(q.query));
   if(!read('response').every(x=>x>.1)||read('cloudTime')<=read('time'))throw Error('Missing musical response');
   for(let i=0;i<24;i++){a.time+=a.dt;check();}
   if(read('response')[0]>.05)throw Error('Sustained bass holds the flash');
   a.presetParams.musicMode=0;check();
   close('cloudTime',23.8);close('impact',0);
   if(read('response').some(Boolean))throw Error('Natural mode reacts to music');
   a.presetParams.musicMode=6;
   a.presetParams.cameraShield=0;check();close('shieldRange',0);
   a.presetParams.cameraShield=1;
   gl.drawArrays=measure(draw,9);
   const begin=queries.length;
   for(let i=0;i<36;i++){a.time+=.125;check();}
   gl.drawArrays=draw;
   const shield=queries.slice(begin);
   for(let i=0;i<60&&shield.some(({query})=>!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE));i++)
    await new Promise(requestAnimationFrame);
   if(!shield.some(({query})=>gl.getQueryParameter(query,gl.QUERY_RESULT)))throw Error('Missing camera shield');
   shield.forEach(q=>gl.deleteQuery(q.query));
   a.presetParams.ringDrive=0;a.presetParams.ringSpeed=22;
   const prior=Array.from(read('shipM'));
   check();
   if(read('shipM').some((x,i)=>Math.abs(prior[i]-x)>.01))throw Error('Throttle teleported the craft');
   a.time+=13;check();close('flightSpeed',22);
   if(read('sizeBands[15]')[2]<.99)throw Error('Medium ice unchanged at full throttle');
   a.presetParams.ringDrive=1;a.presetParams.ringSpeed=14;
   a.rhythm={energy:.98};a.time+=10;check();close('flightSpeed',25.48);
   a.presetParams.ringDrive=0;a.presetParams.ringSpeed=2;
   for(let i=0;i<16;i++){a.time+=1;check();}
   close('flightSpeed',2);
   if(read('sizeBands[15]')[2]>.001)throw Error('Cruise terrain never recovered');
   a.presetParams.route=6;check();a.time+=35;check();
   if(!read('polarBeat').some(x=>x>.1)||read('response').some(Boolean)||read('bands').some(Boolean))
    throw Error('Aurora must have exclusive audio response');
   close('storm',0);close('impact',0);close('outbreak',0);close('shieldRange',0);
   a.presetParams.route=7;check();close('outbreak',1);
   Object.assign(a.presetParams,{saturnTrip:1,ringSpeed:9,ringDrive:0,ship:1,craftCamera:0});
   check();
   const offset=queries.length;
   gl.drawArrays=measure(measure(draw,11,'mode'),12,'mode');
   for(let i=0;i<66;i++){a.time+=.05;check();}
   gl.drawArrays=draw;
   const volleys=queries.slice(offset);
   for(let i=0;i<60&&volleys.some(({query})=>!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE));i++)
    await new Promise(requestAnimationFrame);
   for(const pass of [11,12]){
    if(!volleys.some(({tag,query})=>tag===pass&&gl.getQueryParameter(query,gl.QUERY_RESULT)))
     throw Error('No visible chase fragments in pass '+pass);
   }
   volleys.forEach(({query})=>gl.deleteQuery(query));
   a.reducedMotion=true;check();close('musicMode',0);close('vertexMix',0);
   if(read('time')!==0)throw Error('Reduced motion');
   s.dispose();
   return {draws,local,peak,heapMiB:[Math.min(...memory),Math.max(...memory),memory.at(-1)]};
  });
  assert.ok(result.local>0&&result.peak>0);
  console.log('Simulated hour, sampled once per second, plus controls and manual routes',result);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
