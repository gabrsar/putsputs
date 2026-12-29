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
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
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
  // The lighting desk and the strobe switch are independent of the scene.
  const dj=page.locator('#model-picker button[data-field="laserDJ"]');
  assert.equal(await dj.getAttribute('aria-pressed'),'true');
  for(const value of [0,1]){
   await click('DJ automático');await page.mouse.move(1,1);
   await page.waitForFunction(n=>a.presetParams.laserDJ===n,value);
   assert.equal(await dj.getAttribute('aria-pressed'),String(!!value));
   assert.deepEqual(await page.evaluate(()=>[a.presetParams.model,a.presetParams.laserStrobe]),[16,1]);
  }
  const strobes=page.locator('#model-picker button[data-field="laserStrobe"]');
  assert.equal(await strobes.getAttribute('aria-pressed'),'true');
  for(const value of [0,1]){
   await click('Estrobos de palco');await page.mouse.move(1,1);
   await page.waitForFunction(n=>a.presetParams.laserStrobe===n,value);
   assert.equal(await strobes.getAttribute('aria-pressed'),String(!!value));
   assert.equal(await page.evaluate(()=>a.presetParams.model),16);
  }
  const black=page.locator('#model-picker button[data-field="laserBlackout"]');
  assert.equal(await black.getAttribute('aria-pressed'),'false');
  await click('Fundo preto');
  await page.mouse.move(1,1);
  await page.waitForFunction(()=>a.presetParams.laserBlackout===1&&state.surface.gl.getUniform(state.surface.program,state.surface.black));
  assert.equal(await page.evaluate(()=>a.presetParams.model),16);
  await click('Escrita a laser');
  await page.waitForFunction(()=>a.presetParams.model===4194304&&a.presetParams.laserBlackout===1);
  await click('Fundo preto');
  await page.mouse.move(1,1);
  await page.waitForFunction(()=>a.presetParams.laserBlackout===0&&!state.surface.gl.getUniform(state.surface.program,state.surface.black));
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
  // or wall-clock sleeps are needed to drive the show across whole cues.
  const result=await page.evaluate(async()=>{
   const render=new Function('p','a','s',await (await fetch('/presets/shader-club-fog.js')).text());
   const p={width:160,height:90},s={};
   const a={directWebGL:true,presentWebGL(){},time:0,dt:0,analysisDt:0,seed:1337,
    shaderTier:0,presetParams:{model:64},rhythm:{confidence:1,phaseConfidence:1,bpm:120,beatPhase:0,energy:.6}};
   render(p,a,s);
   const {gl,program,motor,cue}=s.surface;
   function pixels(){
    const data=new Uint8Array(p.width*p.height*4);
    gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return data;
   }
   const first=pixels();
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
    return {core:at(80,row,0),side:at(128,row,0),halo:at(80,row-2,1),dark:at(80,row-14,1),background:at(80,row-18,1)};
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
   a.presetParams.model=0;render(p,a,s);
   const opening=pixels(),pose=Array.from(gl.getUniform(program,motor));
   let movement=0,steered=false,clock=0,wake=0;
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
   const showFocal=gl.getUniform(program,s.surface.focal);
   const cues=[[s.show.scene,0,s.show.length]],previous=s.room.body.slice();
   let lastCount=s.show.count;
   let mistTime=s.room.mist[0],mistLevel=0,clearFrames=0,leftJets=0,rightJets=0;
   let left=0,right=0,blankFrames=0;
   const paths=Array.from({length:3},()=>({minX:0,maxX:0,minY:0,maxY:0,turn:0,near:false}));
   const overlaps=new Set();
   for(let i=1;i<=186*20;i++){
    a.analysisTime=i/20;a.analysisDt=.05;
    a.dt=.05*(i<=400?.55:1.25);a.time+=a.dt;
    a.rhythm.beatPhase=(i%10)/10;
    render(p,a,s);
    if(gl.getUniform(program,s.surface.focal)!==showFocal)throw Error('Automatic cue changed focal length');
    const {body,spin,mist}=s.room;
    if(Math.abs(mist[0]-mistTime-a.dt)>.0001||Math.abs(mist[3]-mistLevel)>.055)
     throw Error('Smoke jumped during the show at '+i);
    mistTime=mist[0];mistLevel=mist[3];
    if(Math.abs(mistLevel)<.04)clearFrames++;
    if(mistLevel<-.55)leftJets++;
    if(mistLevel>.55)rightJets++;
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
    if(s.show.outgoing){
     const weight=gl.getUniform(program,cue)[1];
     if(s.show.outgoing.scene>=13&&s.show.scene>=13){
      if(weight!==1||!s.surface.previousPlanes)throw Error('Two separate beams instead of one steering bank');
      overlaps.add(s.show.count);
     }else if(weight>0&&weight<1)overlaps.add(s.show.count);
     if(gl.isEnabled(gl.BLEND))throw Error('Blend state leaked');
    }
    if(i===36){
     const nextPose=gl.getUniform(program,motor);
     steered=pose.some((v,j)=>Math.abs(v-nextPose[j])>.02)&&Math.hypot(initialBody[0]-body[0],initialBody[1]-body[1])>.3;
     inspectWake();
     const next=pixels();
     for(let j=1;j<opening.length;j+=4)movement+=Math.abs(opening[j]-next[j]);
    }
    if(lastCount!==s.show.count){
     cues.push([s.show.scene,i/20,s.show.length]);
     lastCount=s.show.count;
    }
    if(s.show.clock<clock)throw Error('Motion reset at a cue boundary');
    clock=s.show.clock;
   }
   if(Math.min(clearFrames,leftJets,rightJets)<100)throw Error('Missing clear air or opposing plumes');
   gl.deleteFramebuffer(history);
   // A solo pair keeps moving in the same direction across phrase boundaries.
   a.presetParams.model=4096;
   let prev=null;
   for(let i=1;i<=330;i++){
    a.analysisDt=.05;a.dt=.05*.55;a.time+=a.dt;
    a.rhythm.beatPhase=(i%10)/10;
    render(p,a,s);
    const [x,y,u,v]=gl.getUniform(program,motor);
    if(Math.abs(x+u)+Math.abs(y+v)>.001)throw Error('Lost opposite projector');
    left=Math.min(left,x);right=Math.max(right,x);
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
   a.reducedMotion=false;a.presetParams={model:256};
   a.dt=a.analysisDt=0;
   render(p,a,s);
   s.show.beat=.45*s.show.length;render(p,a,s);
   const blackout=s.show.scene===2&&gl.getUniform(program,cue)[3]===0;
   a.presetParams.model=4194304;render(p,a,s);
   if(s.show.scene!==7||s.show.length!==16)throw Error('Missing 16-beat opening title');
   // Screen-space ink should grow along the path, hold, then change sides.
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
   s.show.beat=s.show.length;render(p,a,s);
   if(s.show.scene<13||s.show.scene>29)throw Error('The writing link must continue with a beam scene');
   // The trace grows, but the camera and projector stay at a fixed scale.
   for(const [model,variants] of [[8,32],[16,7]]){
    a.presetParams.model=model;render(p,a,s);
    const focal=gl.getUniform(program,s.surface.focal);
    const radius=gl.getUniform(program,s.surface.slide)[2];
    for(let n=0;n<variants;n++){
     s.show.variant=n;
     const frameAt=f=>{
      s.show.beat=16*f;render(p,a,s);
      if(gl.getUniform(program,s.surface.focal)!==focal||
         gl.getUniform(program,s.surface.slide)[2]!==radius)throw Error('Repeated zoom in '+model);
      const frame=pixels();let count=0;
      for(let i=0;i<frame.length;i+=4)if(Math.max(frame[i],frame[i+1],frame[i+2])>170)count++;
      return count;
     };
     frameAt(.96);
     if(frameAt(.56)<=frameAt(.07)+40)throw Error('Missing scan '+model+' / '+n);
     if(gl.getError()||gl.isEnabled(gl.BLEND))throw Error('Scanner state leaked');
    }
   }
   // Exercise every wrap, including the last drawing returning to the first.
   // The projector must stay on even with no persistence or room lighting.
   a.presetParams.laserBlackout=1;
   for(const [model,variants] of [[8,32],[16,7]]){
    a.presetParams.model=model;
    render(p,a,s);
    const pose=()=>[...gl.getUniform(program,s.surface.slide),...gl.getUniform(program,s.surface.tilt)];
    for(let i=0;i<variants;i++){
     const lit=[];
     for(const beat of [12,13,14,15,15.999,16,.001,.5]){
      const before=pose();
      s.show.beat=beat;render(p,a,s);
      if(beat===16&&pose().some((v,j)=>Math.abs(v-before[j])>.01))throw Error('Projection jumped on wrap');
      const frame=pixels();
      let count=0;
      for(let j=0;j<frame.length;j+=4)if(Math.max(frame[j],frame[j+1],frame[j+2])>120)count++;
      lit.push(count);
     }
     if(Math.min(...lit)<35||lit[5]<.5*lit[4])throw Error('Dark handoff '+model+' / '+i+' '+lit);
     if(s.show.variant!==(i+1))throw Error('Variant stalled');
    }
   }
   a.presetParams.laserBlackout=0;
   // Project one straight stroke, with just two vertices, across the right
   // return of the recessed wall. A screen-space chord cannot hit all three
   // points. Holding the camera fixed isolates the effect of room depth.
   p.width=960;p.height=540;
   a.presetParams.model=8;
   render(p,a,s);
   s.show.beat=8;
   const drawing=s.show;
   const roomSamples=[];
   for(const black of [0,1]){
    a.presetParams.laserBlackout=black;
    render(p,a,s);
    if(s.show!==drawing||s.show.beat!==8)throw Error('Backdrop restarted the cue');
    const surface=s.surface,projector=[-3.25,1.32,5.4],slide=[5,5.8,3],tilt=[0,0];
    surface.scanner.draw([{points:[-.72,.09,1.15,.09],hue:0,width:.014,air:0}],
      1,-1,{projector,slide,tilt},[0,0,.22,1.27],false,p.width,p.height,false,0);
    gl.useProgram(program);
    gl.uniform4f(surface.view,0,0,.22,0);
    gl.uniform1f(surface.focal,1.27);
    gl.uniform3fv(surface.projector,projector);
    gl.uniform3fv(surface.slide,slide);
    gl.uniform2fv(surface.tilt,tilt);
    gl.uniform4f(surface.left,0,1,1,0);
    gl.uniform4f(surface.cue,11,1,0,1);
    gl.drawArrays(gl.TRIANGLES,0,3);
    const data=pixels();
    const peak=(x,y,z)=>{
     const u=Math.floor(p.width/2+p.height*.5*1.27*x/z);
     const v=Math.floor(p.height*.5*(.78+1.27*(y-2.65)/z));
     let result=0;
     for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      result=Math.max(result,data[4*((v+i)*p.width+u+j)+1]);
     return result;
    };
    for(const [x,z] of [[4,16],[4.8,15.35],[6.1,14.7]]){
     const y=1.32+(5.8-1.32)*(z-5.4)/(16-5.4);
     if(peak(x,y,z)<120)throw Error('Missed projected surface '+[black,x,y,z]);
    }
    if(peak(6.1,2.65+(5.8-2.65)*14.7/16,14.7)>85)throw Error('False continuation across corner');
    roomSamples.push(peak(0,4.0,16));
   }
   if(roomSamples[1]!==0||roomSamples[0]<=roomSamples[1])throw Error('Backdrop leaked '+roomSamples);
   // Hold the stroke and camera fixed. Move the same smoke bank across
   // the light path: only the airborne channel should gain energy.
   const scanTarget=gl.createFramebuffer(),beforeMist=s.room.mist.slice();
   function scattered(jet){
    const optics={projector:[-3.25,1.32,5.4],slide:[0,5.8,3],tilt:[0,0],mist:[7,.18,.31,jet]};
    s.surface.scanner.draw([{points:[-.75,.09,.75,.09],hue:0,width:.014,air:.12}],
     1,-1,optics,[0,0,.22,1.27],false,p.width,p.height,false,0);
    gl.activeTexture(gl.TEXTURE3);
    const tex=gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,scanTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    const rgb=new Uint8Array(960*540*4);
    gl.readPixels(430,300,960,540,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    let ink=0,air=0;
    for(let k=0;k<rgb.length;k+=4){ink+=rgb[k];air+=rgb[k+2];}
    return {ink,air};
   }
   const clearAir=scattered(0),inside=scattered(-1),outside=scattered(1);
   gl.deleteFramebuffer(scanTarget);
   if(!clearAir.ink||clearAir.ink!==inside.ink||inside.ink!==outside.ink||
      inside.air<clearAir.air*3||inside.air<outside.air*1.15||outside.air===0)
    throw Error('Smoke detached from projection '+JSON.stringify({clearAir,inside,outside}));
   render(p,a,s);
   if(beforeMist.some((n,i)=>n!==s.room.mist[i]))throw Error('Smoke moved during pause');
   a.presetParams.laserBlackout=0;
   a.presetParams.model=8388608;render(p,a,s);
   for(const id of [10,9,8]){
    s.show.beat=16;render(p,a,s);
    if(s.show.scene!==id||!s.show.outgoing)throw Error('Missing Inferno transition');
    s.show.beat=10;render(p,a,s);
    if(gl.getError()||gl.isEnabled(gl.BLEND))throw Error('Inferno state leaked');
   }
   // A head can be dark, armed or projecting. Its pivot must stay on its
   // mount while the beam axis passes through the centre of the slide.
   a.presetParams.model=8;render(p,a,s);
   const uniform=name=>gl.getUniform(program,s.surface[name]);
   const pupils=s.surface.planes.slice();
   const poseAt=(variant,phase,pulse)=>{
    s.room.pulse=pulse;s.show.count=s.show.variant=variant;
    s.show.beat=16*phase;render(p,a,s);
    const bank=s.surface.planes,slide=uniform('slide');
    for(let i=0;i<4;i++){
     const k=i*12,u=bank[k+4],v=bank[k+5],z=bank[k+2];
     for(let j=0;j<3;j++)if(Math.abs(bank[k+j]-pupils[k+j])>.00001)
      throw Error('A scan moved the physical aperture '+i);
     if(i<2)continue;
     if(bank[k+3]>.01&&Math.hypot(bank[k]+u*(16-z)-slide[0],bank[k+1]+v*(16-z)-slide[1])>.0001)
      throw Error('Head not aimed at image '+i);
    }
    const lamp=uniform('projector');
    const at=variant%4<2?24:36;
    if(lamp.some((v,i)=>Math.abs(v-bank[at+i])>.00001))throw Error('Detached aperture');
    return [bank[3],bank[15],bank[27],bank[39]];
   };
   const solo=poseAt(0,.5,18.5),duet=poseAt(0,.5,8);
   const pass=poseAt(1,.84,29),answer=poseAt(2,.5,40);
   if(solo.filter(v=>v>0).length!==1||duet.filter(v=>v>0).length<2||
      pass[2]<.4||pass[3]<.4||Math.abs(pass[2]+pass[3]-1)>.001||answer[2]||!answer[3])
    throw Error('Unbalanced fixture relay '+JSON.stringify({solo,duet,pass,answer}));
   const checkCamera=()=>{
    const [eye]=uniform('view'),b=s.surface.planes;
    if(![0,12].some(k=>b[k+3]>.9&&Math.hypot(b[k]+b[k+2]*b[k+4]-eye,b[k+1]+b[k+2]*b[k+5]-2.65)<.001))
     throw Error('Lens flare without a head aimed at the camera');
   };
   s.show.seconds=s.show.nextContact;
   poseAt(2,.5,48);
   if(uniform('glass')[0]<.95)throw Error('Missing camera contact during drawing');
   checkCamera();
   a.reducedMotion=true;poseAt(2,.5,48);
   if(uniform('glass')[0]!==0)throw Error('Art glare in reduced motion');
   a.reducedMotion=false;
   // A screen-space crossing is not enough. The source must sweep over
   // the camera, and the white fixtures share the same refractory period.
   a.presetParams.model=0;a.shaderTier=3;p.width=480;p.height=270;
   render(p,a,s);
   for(let scene=13;scene<=29;scene++){
    s.show.scene=scene;
    for(const phase of [.04,.37,.53,.87]){
     s.show.beat=phase*s.show.length;render(p,a,s);
     const bank=s.surface.planes;
     if(!bank.every(Number.isFinite)||![3,15,27,39].some(k=>bank[k]>.05))
      throw Error('Invalid or unlit formation '+scene+' at '+phase);
    }
   }
   const sample=(offset,reduced=false)=>{
    a.reducedMotion=reduced;
    s.show.beat=s.show.length*.58+offset;
    render(p,a,s);
    if(uniform('glass')[0]>.95)checkCamera();
    return uniform('glass')[0];
   };
   if(sample(0)!==0||uniform('view')[3]!==0)throw Error('Unscheduled flash');
   s.show.encounter=true;
   if(sample(-.61)!==0||sample(0)<.95||sample(.61)!==0)throw Error('Missed a lens crossing');
   if(sample(0,true)!==0)throw Error('Glare in reduced motion');
   s.show.encounter=false;
   a.reducedMotion=false;a.presetParams.model=2097152;
   s.room.pulse=4;s.show.lastBeat=3;render(p,a,s);
   if(uniform('view')[3]>.001)throw Error('White flash immediately after glare');
   s.show.seconds+=2;s.room.pulse=8;render(p,a,s);
   if(uniform('view')[3]<.9)throw Error('Missing white fixture');
   a.reducedMotion=true;render(p,a,s);
   if(uniform('view')[3]!==0||uniform('decay')!==0)throw Error('Reduced motion leaked');
   // The strobe can run without beat wash. A phrase is two or three
   // short pulses with a dark gap, followed by a much longer clear interval.
   a.reducedMotion=false;a.presetParams.model=8;render(p,a,s);
   const pulseAt=(seconds,beat)=>{
    s.show.seconds=seconds;s.room.pulse=beat;
    render(p,a,s);
    return Array.from(uniform('strobe')).slice(0,3);
   };
   const armed=s.show.nextBurst+1;
   const firstBank=pulseAt(armed,4);
   const burst=s.show.burst;
   if(!burst||firstBank[0]<.95||firstBank[1]||firstBank[2]||uniform('view')[3])throw Error('Missing independent truss lights');
   const bright=pixels();
   if(pulseAt(armed+.22,4.4).some(Boolean))throw Error('Long strobe tail');
   const dark=pixels();
   // Check all three colour channels and every third of the room. Even
   // one pair should light the hall, leaving detail in the silhouettes.
   const flashCoverage=frame=>{
    const thirds=[0,0,0];
    let detail=0;
    for(let j=0;j<frame.length;j+=4){
     const white=Math.min(frame[j],frame[j+1],frame[j+2]);
     if(white>155&&white-dark[j]>120)thirds[Math.floor(3*j/frame.length)]++;
     if(white<190)detail++;
    }
    if(Math.min(...thirds)<.15*p.width*p.height||detail<.01*p.width*p.height)
     throw Error('Missing stage flash or lost room detail '+[...thirds,detail]);
   };
   flashCoverage(bright);
   if(uniform('decay')!==0)throw Error('Strobe leaked into scanner persistence');
   if(burst.gap<.36||burst.count!==3||s.show.nextBurst-armed<15)throw Error('Unexpected strobe timing');
   const secondBank=pulseAt(armed+burst.gap+.001,5);
   if(secondBank[0]||secondBank[1]<.7||secondBank[2]<.5)throw Error('Missing light chase');
   if(Math.min(...pulseAt(armed+burst.gap*2+.001,6))<.75)throw Error('Missing full stage accent');
   flashCoverage(pixels());
   if(pulseAt(armed+2,8).some(Boolean))throw Error('Repeated right after a burst');
   for(const control of ['laserStrobe','laserBlackout','reducedMotion']){
    if(control==='reducedMotion')a.reducedMotion=true;
    else a.presetParams[control]=Number(control==='laserBlackout');
    if(pulseAt(s.show.nextBurst+1,s.show.lastBeat+4).some(Boolean))throw Error('Strobe leaked through '+control);
    a.reducedMotion=false;a.presetParams.laserStrobe=1;a.presetParams.laserBlackout=0;
   }
   a.reducedMotion=false;a.presetParams.model=0;
   a.dt=a.analysisDt=1/60;
   for(let i=0;i<3;i++){a.time+=a.dt;render(p,a,s);}
   const tail=uniform('decay');
   a.dt=a.analysisDt=1/30;a.time+=a.dt;render(p,a,s);
   if(tail<=0||tail>=1||Math.abs(uniform('decay')-tail*tail)>.0001)throw Error('Frame-dependent persistence');
   p.width=240;render(p,a,s);
   if(uniform('decay')!==0)throw Error('Stale exposure on resize');
   // Drive the desk through an intro, a build and sustained bass. Use
   // real frame steps so shutter overlap, phase corrections and the return
   // to a solo are checked on the same path as live playback.
   p.width=160;p.height=90;a.shaderTier=0;
   a.presetParams={model:8,laserDJ:1,laserStrobe:1};render(p,a,s);
   // Switch out of a drawing between kicks. The room preserves the
   // previous phase while the cue restarts from zero.
   s.room.pulse=4.4;
   a.presetParams.model=0;
   a.groups=null;a.spectrum=null;a.dt=a.analysisDt=1/30;
   const lights=[],modes=new Set();
   let lastOn=false,peakHeads=0,ended=false;
   for(let i=0;i<18*30;i++){
    const t=i/30,f=(2*t)%1,hit=Math.exp(-7*f);
    const energy=t<3?.08:t<6?.26:t<12?.93:0;
    a.time+=a.dt;
    a.bass=energy*(.5+.5*hit);a.mid=.56*energy;a.treble=.38*energy;
    a.rhythm={confidence:1,phaseConfidence:t>=9&&t<9.15?.1:1,bpm:120,
     beatPhase:f,beatPulse:hit,onset:energy*hit,activity:energy*.38,
     energy:energy*.8,energyTrend:t>=3&&t<6?.14:t>=12?-.33:0};
    render(p,a,s);
    const dj=s.show.dj;
    modes.add(dj.mode);
    const on=uniform('strobe').slice(0,3).some(v=>v>.01);
    if(on&&!lastOn)lights.push(t);
    lastOn=on;
    const heads=[3,15,27,39].filter(k=>s.surface.planes[k]>.02).length;
    if(t>8.6&&t<11.9)peakHeads=Math.max(peakHeads,heads);
    if(t>13.75){
     if(on||s.show.burst)throw Error('DJ kept flashing in silence');
     if(heads===1)ended=true;
    }
   }
   if(!modes.has('build')||!modes.has('peak')||peakHeads!==4||!ended)
    throw Error('Missing DJ progression '+[...modes,peakHeads,ended]);
   if(lights.length<7||lights[0]<6||lights.at(-1)>12.4)
    throw Error('Unexpected strobe passage '+lights);
   if(lights.some(t=>Math.abs(2*t-Math.round(2*t))>.2))
    throw Error('Strobes shifted off the kick after changing scenes '+lights);
   for(let i=1;i<lights.length;i++){
    const gap=lights[i]-lights[i-1];
    if(gap<.36||gap>.63)throw Error('Strobe lost the beat '+lights);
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
  assert.ok(result.overlaps>=2,'Adjacent cues should render together during transitions');
  assert.ok(result.left<-.95&&result.right>.95,'Colored projectors trade sides');
  assert.ok(result.steered&&result.movement>15000,'The opening should move before the first cue change');
  assert.ok(result.shadow>50,'Objects block light beyond their own silhouettes');
  const {center,offAxis}=result;
  assert.ok(center.core>offAxis.core+40&&center.core>center.side+40,'Contact peaks at the camera axis');
  assert.ok(center.halo>center.dark+30&&center.dark<center.background+12,'Lens glow stays local');
  assert.ok(result.wake>100,'Disturbance persists away from current positions');
  assert.ok(result.bands[1]-result.bands[0]>=4,'A pitch sweep should move the lit strips');
  assert.ok(result.muted<.01,'Disabled groups must not feed the scanner');
  assert.ok(result.blackout,'The red sequence must reach black');
  const beamScenes=new Set(),beamLengths=new Set();
  for(const [i,[id,time,length]] of result.cues.entries()){
   if(id===7||id===12)assert.ok(time>=180,'Title or equation arrived early at '+time);
   else if(id===11)assert.ok(time>=60,'Drawing arrived early at '+time);
   else{
    assert.ok(id>=13&&id<=29,'Unexpected automatic beam scene '+id);
    assert.ok([32,48,64,96].includes(length),'Unexpected beam duration '+length);
    const next=result.cues[i+1];
    if(next)assert.ok(next[1]-time>=length/2-.5,'Beam scene ended early at '+next[1]);
    beamScenes.add(id);beamLengths.add(length);
   }
  }
  assert.ok(beamScenes.size>=3&&beamLengths.size>=2,'Automatic beams should vary in form and duration');
  console.log('Club fog passed');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
