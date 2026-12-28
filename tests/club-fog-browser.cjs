// Run against the canonical development server with an isolated Chrome profile.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/?preset=shader-club-fog&controls=1&visual-speed=0.55&visual-brightness=1&render-quality=auto&preset-seed=1337';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1280,height:820}});
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
  await page.goto(url);
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.surface?.gl&&state.show);
  const click=name=>page.locator('#control-studio').getByRole('button',{name,exact:true}).click();
  const variants=['Mar de laser','Leques','Ampulheta','Cortina de luz','Cilindro de luz','Leque azul','Lasers móveis'];
  for(const [index,label] of variants.entries()){
   await click(label);
   await page.waitForFunction(i=>state.show?.scene===i&&state.show.selected===i,index);
   assert.equal(await page.evaluate(()=>state.surface.gl.getError()),0);
  }
  for(const [name,model,id] of [['Inferno²',8388608,8],['Figuras a laser',8,11],['Som em fórmulas',16,12]]){
   await click(name);
   await page.waitForFunction(([m,id])=>state.show.selected===id&&a.presetParams.model===m,[model,id]);
   assert.equal(new URL(page.url()).searchParams.get('laser-model'),String(model));
  }
  await click('Escrita a laser');
  await page.waitForFunction(()=>state.show.selected===7&&a.presetParams.model===4194304);
  assert.equal(new URL(page.url()).searchParams.get('laser-model'),'4194304');
  await click('Lasers móveis');
  await page.waitForFunction(()=>state.show.selected===6);
  // Visit every subset by changing just one axis at a time. The projector
  // choice is still exclusive and keeps running through the edits.
  const axes=page.locator('#model-picker .model-options[aria-label="Eixos do laser"] button');
  assert.deepEqual(await axes.evaluateAll(nodes=>nodes.map(b=>[b.ariaLabel,b.ariaKeyShortcuts,b.ariaPressed])),
   [['Vertical','A 5','false'],['Horizontal','S 6','false'],['Spin','D 7','false']]);
  const activeAxes=()=>page.evaluate(()=>['laserVertical','laserHorizontal','laserSpin'].map(k=>a.presetParams[k]));
  assert.deepEqual(await activeAxes(),[0,0,0]);
  for(const [name,mask] of [['Vertical',1],['Horizontal',3],['Vertical',2],['Spin',6],['Vertical',7],['Horizontal',5],['Vertical',4],['Spin',0]]){
   await click(name);
   const expected=[1,2,4].map(bit=>Number(!!(mask&bit)));
   assert.deepEqual(await activeAxes(),expected);
   assert.deepEqual(await axes.evaluateAll(nodes=>nodes.map(b=>Number(b.ariaPressed==='true'))),expected);
   assert.equal(await page.evaluate(()=>a.presetParams.model),4096);
  }
  for(const label of ['Névoa densa','Reflexo fosco','Canhões giratórios','Varredura na fumaça'])await click(label);
  await page.waitForFunction(()=>a.presetParams.model===(4096|39));
  await click('Automático');
  await page.waitForFunction(()=>state.show?.selected===-1&&a.presetParams.model===39);
  for(const [label,mask] of [['Vai e vem',8192],['Passos no grave',16384],['Órbita',32768],['Intenso',131072],['Giro suave',262144],['Dança livre',524288],['Pulso no grave',1048576],['Pisca no tempo',2097152]]){
   await click(label);
   await page.waitForFunction(mask=>!!(a.presetParams.model&mask),mask);
  }
  await page.setViewportSize({width:390,height:844});
  // The controls occupy the bottom of a phone screen. Check both layouts.
  await page.waitForFunction(()=>state.surface.canvas.width<=390&&state.surface.canvas.height>0);
  await click('Fechar ajustes');
  await page.waitForFunction(()=>state.surface.canvas.height>state.surface.canvas.width);
  assert.equal(await page.locator('#error').textContent(),'');
  assert.deepEqual(errors,[]);

  // Drive the actual program with a deterministic input. No media playback
  // or wall-clock sleeps are needed to check the 16-beat handoffs.
  const result=await page.evaluate(async()=>{
   const render=new Function('p','a','s',await (await fetch('/presets/shader-club-fog.js')).text());
   const p={width:160,height:90},s={};
   const a={directWebGL:true,presentWebGL(){},time:0,dt:0,analysisDt:0,seed:1337,
    shaderTier:0,presetParams:{model:0},rhythm:{confidence:1,phaseConfidence:1,bpm:120,beatPhase:0,energy:.6}};
   render(p,a,s);
   const {gl,program,motor,cue}=s.surface;
   function pixels(){
    const data=new Uint8Array(p.width*p.height*4);
    gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return data;
   }
   const first=pixels(),pose=Array.from(gl.getUniform(program,motor));
   // Isolate each projected shadow from the underlying smoke on the same frame.
   const initialHull=s.room.hull.slice(),initialBody=s.room.body.slice();
   const clear=initialHull.slice();
   for(let i=2;i<clear.length;i+=3)clear[i]+=20;
   gl.uniform3fv(s.surface.hull,clear);gl.drawArrays(gl.TRIANGLES,0,3);
   const exposed=pixels();
   let shadow=0;
   for(let j=1;j<first.length;j+=4){
    const y=2*Math.floor(j/(4*p.width))/p.height-1;
    if(y<-.57&&exposed[j]-first[j]>32)shadow++;
   }
   // Move the front edge across two pixel centers with no occluders or HDR.
   // Its core should brighten near the lens and spill a short distance past it.
   function edgeAt(row){
    const y=(2*row+1)/p.height-1;
    gl.uniform4f(motor,(y-.25)/2.78,0,1.8,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    const rgb=pixels();
    const at=(x,j,channel)=>rgb[4*(j*p.width+x)+channel];
    return {core:at(80,row,0),side:at(128,row,0),halo:at(80,row-2,1),dark:at(80,row-14,1)};
   }
   const center=edgeAt(45),offAxis=edgeAt(22);
   // Compare the same projection with and without a scanner dropout.
   // A wide sheet loses a strip, a focused beam and individual rays do not.
   function blankedPixels(scene,spread,bars){
    gl.uniform4f(cue,scene,1,0,1);
    gl.uniform4f(motor,-.38,0,1.8,0);
    gl.uniform4f(s.surface.left,0,spread,bars,1);
    const pass=strength=>{
     gl.uniform4f(s.surface.blankL,.24,.05,strength,0);
     gl.drawArrays(gl.TRIANGLES,0,3);
     return pixels();
    };
    const full=pass(0),gap=pass(.91);
    let count=0;
    for(let j=0;j<full.length;j+=4){
     const channel=j+(scene===0?1:2);
     if(full[channel]-gap[channel]>12)count++;
    }
    return count;
   }
   const cuts=[blankedPixels(0,0,0),blankedPixels(5,.72,0),blankedPixels(5,.15,0),blankedPixels(5,.72,1)];
   let movement=0,steered=false,blackout=false,clock=0,wake=0;
   const history=gl.createFramebuffer();
   function inspectWake(){
    gl.activeTexture(gl.TEXTURE4);
    const texture=gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,history);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    const {width,height}=s.surface.air;
    const floating=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE)!==gl.UNSIGNED_BYTE;
    const data=new (floating?Float32Array:Uint8Array)(width*height*4);
    gl.readPixels(0,0,width,height,gl.RGBA,floating?gl.FLOAT:gl.UNSIGNED_BYTE,data);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    for(let j=3;j<data.length;j+=4){
     if(data[j]<(floating?.055:14))continue;
     const x=(2*((j>>2)%width)/width-1)*p.width/p.height;
     const y=2*Math.floor(j/(width*4))/height-1;
     const b=s.room.body;
     if(Math.hypot(x-b[0],y-b[1])>.25&&Math.hypot(x-b[4],y-b[5])>.22&&Math.hypot(x-b[8],y-b[9])>.21)wake++;
    }
   }
   const cues=[],previous=initialBody.slice();
   let left=0,right=0,blankFrames=0;
   const paths=Array.from({length:3},()=>({minX:0,maxX:0,minY:0,maxY:0,turn:0,near:false}));
   const overlaps=new Set();
   for(let i=1;i<=186*20;i++){
    a.analysisTime=i/20;a.analysisDt=.05;
    a.dt=.05*(i<=400?.55:1.25);a.time+=a.dt;
    a.rhythm.beatPhase=(i%10)/10;
    render(p,a,s);
    const {body,spin}=s.room;
    if(gl.getUniform(program,s.surface.blankL)[2]>.5)blankFrames++;
    for(let id=0;id<3;id++){
     const k=4*id,x=body[k],y=body[k+1],dx=x-previous[k],dy=y-previous[k+1];
     const path=paths[id],other=4*((id+1)%3);
     const separation=Math.hypot(x-body[other],y-body[other+1]);
     if(separation<[.30,.251,.281][id])throw Error('Polygons overlap at '+i);
     if(separation<.46)path.near=true;
     if(Math.abs(x)>p.width/p.height-.16||Math.abs(y)>.89)throw Error('Piece off screen at '+i);
     if(Math.hypot(dx,dy)>1.25*a.dt)throw Error('Piece jumped at '+i);
     if(Math.hypot(dx/s.room.dt-body[k+2],dy/s.room.dt-body[k+3])>.001)throw Error('Smoke velocity detached at '+i);
     if(Math.abs(spin[id])>3.5)throw Error('Rapid spin');
     path.turn+=Math.abs(spin[id])*s.room.dt;
     path.minX=Math.min(path.minX,x);path.maxX=Math.max(path.maxX,x);
     path.minY=Math.min(path.minY,y);path.maxY=Math.max(path.maxY,y);
    }
    previous.set(body);
    if(s.show.scene===6&&s.show.count===1){
     const [x,y,u,v]=gl.getUniform(program,motor);
     if(Math.abs(x+u)+Math.abs(y+v)>.001)throw Error('Lost opposite projector');
     left=Math.min(left,x);right=Math.max(right,x);
    }
    if(s.show.outgoing){
     const weight=gl.getUniform(program,cue)[1];
     if(weight>.45&&weight<.55)overlaps.add(s.show.count);
     if(gl.isEnabled(gl.BLEND))throw Error('Blend state leaked');
    }
    if(i===36){
     const nextPose=gl.getUniform(program,motor);
     steered=pose.some((v,j)=>Math.abs(v-nextPose[j])>.02)&&Math.hypot(initialBody[0]-body[0],initialBody[1]-body[1])>.3;
     inspectWake();
     const next=pixels();
     for(let j=1;j<first.length;j+=4)movement+=Math.abs(first[j]-next[j]);
    }
    if(cues.at(-1)?.[0]!==s.show.scene)cues.push([s.show.scene,i/20]);
    if(s.show.scene===2&&gl.getUniform(program,cue)[3]===0)blackout=true;
    if(s.show.clock<clock)throw Error('Motion reset at a cue boundary');
    clock=s.show.clock;
   }
   gl.deleteFramebuffer(history);
   // A solo pair keeps moving in the same direction across phrase boundaries.
   a.presetParams.model=4096;
   let prev=null;
   for(let i=1;i<=330;i++){
    a.analysisDt=.05;a.dt=.05*.55;a.time+=a.dt;
    a.rhythm.beatPhase=(i%10)/10;
    render(p,a,s);
    const [x,y]=gl.getUniform(program,motor);
    if(prev&&Math.hypot(x-prev[0],y-prev[1])>.10)throw Error('Projector jumped at '+i);
    if(gl.getUniform(program,cue)[3]<.9)throw Error('Solo projector blacked out');
    prev=[x,y];
   }
   if(s.show.count!==2||prev[0]>-.9||prev[1]>-.5)throw Error('Incomplete solo orbit');
   // Equal energy in different bins within the same midrange group must
   // move the emphasis, and muting that group should let the strip decay.
   a.dt=a.analysisDt=1/60;a.spectrum=new Float32Array(1024);a.binHz=24;
   a.groups={mid:{low:250,high:4000,enabled:true,level:.33}};
   function tone(index){
    a.spectrum.fill(0);a.spectrum[index]=.91;
    for(let j=0;j<21;j++){a.time+=a.dt;render(p,a,s);}
    return s.room.strip.indexOf(Math.max(...s.room.strip));
   }
   const bands=[tone(16),tone(135)];
   a.groups.mid.enabled=false;
   for(let i=0;i<3;i++)tone(135);
   const muted=Math.max(...s.room.strip);
   // Compare each combination with the same frame at rest. Let translations
   // settle between changes, and keep the rotation cases together.
   const poseOfRig=()=>gl.getUniform(program,s.surface.rig);
   const atRest=()=>poseOfRig().every((value,i)=>value===(i===2?1:0));
   if(!atRest())throw Error('Unexpected motion by default');
   for(let mask=1;mask<=7;mask++){
    const [laserVertical,laserHorizontal,laserSpin]=[1,2,4].map(bit=>Number(!!(mask&bit)));
    Object.assign(a.presetParams,{laserVertical,laserHorizontal,laserSpin});
    for(let i=0;i<24;i++){a.time+=a.dt;render(p,a,s);}
    const [x,y,c,sn]=poseOfRig();
    if(!!y!==!!laserVertical||!!x!==!!laserHorizontal||!!sn!==!!laserSpin||Math.abs(c*c+sn*sn-1)>.00001)
     throw Error('Coupled axes at mask '+mask);
    const shifted=pixels();
    gl.uniform4f(s.surface.rig,0,0,1,0);gl.drawArrays(gl.TRIANGLES,0,3);
    if(!pixels().some((v,i)=>Math.abs(v-shifted[i])>30))throw Error('No visible motion at mask '+mask);
   }
   a.reducedMotion=true;
   for(let i=0;i<180;i++){
    a.time+=a.dt;render(p,a,s);
    if(!atRest())throw Error('Extra rig motion in reduced mode');
    if(gl.getUniform(program,s.surface.blankL)[2]||gl.getUniform(program,s.surface.blankR)[2])throw Error('Dropout in reduced motion');
    for(let k=0;k<12;k+=4){
     if(Math.hypot(s.room.body[k+2],s.room.body[k+3])*s.room.dt>.2*a.dt)throw Error('Fast drift in reduced motion');
    }
   }
   // Screen-space ink should grow along the path, hold, then change sides.
   a.reducedMotion=false;a.presetParams={model:4194304};
   a.dt=a.analysisDt=0;
   render(p,a,s);
   function wordAt(phase,verse=0){
    s.show.beat=16*phase;s.show.verse=verse;
    render(p,a,s);
    const rgb=pixels();
    let count=0,moment=0;
    for(let y=Math.floor(p.height*.60);y<p.height;y++)for(let x=0;x<p.width;x++){
     const j=4*(x+y*p.width);
     if(rgb[j]>85&&rgb[j+1]>140&&rgb[j+2]>140){
      if(x===0||x===p.width-1||y===p.height-1)throw Error('Clipped writing');
      count++;moment+=x;
     }
    }
    return {count,x:moment/count,word:s.surface.word};
   }
   for(const [w,h] of [[480,270],[240,520]]){
    p.width=w;p.height=h;
    const partial=wordAt(.15),full=wordAt(.28),hold=wordAt(.39),reply=wordAt(.68);
    if(partial.count<5||full.count<partial.count*1.7||hold.count<full.count*.8)throw Error('Missing write or hold');
    if(full.x<w*.61||reply.x>w*.39)throw Error('Projectors did not trade lines');
    if(full.word!=='PUTS'||reply.word!=='PUTS'||s.words.length<12)throw Error('Missing phrases');
    const select=document.getElementById('language-select');
    const first={en:'SEE',es:'MIRA','zh-CN':'看见',hi:'आवाज़',ar:'شاهد','pt-BR':'VEJA'};
    const show=s.show;
    for(const [lang,expected] of Object.entries(first)){
     select.value=lang;select.dispatchEvent(new Event('change',{bubbles:true}));
     const early=wordAt(.16,1),complete=wordAt(.3,1);
     if(complete.word!==expected||s.show!==show||s.show.beat!==4.8)throw Error('Language switch reset the cue '+lang);
     if(!early.count||early.count>=complete.count)throw Error('Missing partial scan '+lang);
     if((early.x>complete.x)!==(lang==='ar'))throw Error('Wrong scan direction '+lang);
     for(let j=0;j<s.words.length;j++)for(const [k,f] of [.28,.68].entries()){
      const frame=wordAt(f,j);
      if(frame.count<20||frame.word!==s.words[j][k])throw Error('Unlit word '+lang+' '+frame.word);
     }
    }
    a.reducedMotion=true;wordAt(.14);
    const [,progress,head]=gl.getUniform(program,s.surface.right);
    if(progress!==1||head>=0)throw Error('Scanning in reduced motion');
    a.reducedMotion=false;
   }
   // Two passes share the scanner texture during the FFT to wings dissolve.
   for(const [model,variants] of [[8,4],[16,7]]){
    a.presetParams.model=model;render(p,a,s);
    for(let n=0;n<variants;n++){
     s.show.variant=n;
     const frameAt=f=>{
      s.show.beat=16*f;render(p,a,s);
      const frame=pixels();let count=0;
      for(let i=0;i<frame.length;i+=4)if(Math.max(frame[i],frame[i+1],frame[i+2])>170)count++;
      return count;
     };
     if(frameAt(.56)<=frameAt(.07)+40)throw Error('Missing scan '+model+' / '+n);
     if(gl.getError()||gl.isEnabled(gl.BLEND))throw Error('Scanner state leaked');
    }
   }
   a.presetParams.model=8388608;render(p,a,s);
   for(const id of [10,9,8]){
    s.show.beat=16;render(p,a,s);
    if(s.show.scene!==id||!s.show.outgoing)throw Error('Missing Inferno transition');
    s.show.beat=10;render(p,a,s);
    if(gl.getError()||gl.isEnabled(gl.BLEND))throw Error('Inferno state leaked');
   }
   const error=gl.getError();s.dispose();
   return {steered,movement,shadow,wake,bands,muted,cues,blackout,error,center,offAxis,paths,blankFrames,cuts,overlaps:overlaps.size,left,right};
  });
  assert.equal(result.error,0);
  for(const path of result.paths){
   assert.ok(path.near&&path.turn>2*Math.PI,'Every piece should spin and approach a neighbour');
   assert.ok(path.maxX-path.minX>1.5&&path.maxY-path.minY>1,'Each piece should cross the stage on both axes');
  }
  assert.ok(result.blankFrames>100&&result.blankFrames<1000,'Dropouts should be intermittent');
  assert.ok(result.cuts[0]>20&&result.cuts[0]<800&&result.cuts[1]>20&&result.cuts[1]<800,'Only a slice of each wide scan should dim');
  assert.deepEqual(result.cuts.slice(2),[0,0],'Leave narrow beams and discrete rays alone');
  assert.ok(result.overlaps>=11,'Adjacent scenes should overlap through half brightness');
  assert.ok(result.left<-.95&&result.right>.95,'Colored projectors trade sides');
  assert.ok(result.steered&&result.movement>15000,'The opening should move before the first cue change');
  assert.ok(result.shadow>50,'Objects block light beyond their own silhouettes');
  const {center,offAxis}=result;
  assert.ok(center.core>offAxis.core+40&&center.core>center.side+40,'Contact peaks at the camera axis');
  assert.ok(center.halo>center.dark+30&&center.dark<10,'Lens glow stays local');
  assert.ok(result.wake>100,'Disturbance persists away from current positions');
  assert.ok(result.bands[1]-result.bands[0]>=4,'A pitch sweep should move the lit strips');
  assert.ok(result.muted<.01,'Disabled groups must not feed the scanner');
  assert.ok(result.blackout,'The red sequence must reach black');
  assert.deepEqual(result.cues.slice(0,12).map(row=>row[0]),[0,6,1,7,8,12,11,2,3,4,9,5]);
  assert.deepEqual(result.cues.slice(12,24).map(row=>row[0]).sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8,9,11,12]);
  for(const [,t] of result.cues.slice(1))assert.ok(Math.abs(t-Math.round(t/8)*8)<.12,'Off beat at '+t);
  console.log('Club fog passed');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
