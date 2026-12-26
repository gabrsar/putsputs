// Run with the local server on port 7777. Use a fresh browser profile.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'no-preference'});
  const base='http://localhost:7777/';
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await page.goto(base+'?preset=analog-rhythm');
  await page.waitForFunction(()=>document.querySelector('#stage canvas.direct-webgl-stage')||
   document.querySelector('#error')?.textContent,null,{timeout:10000});
  assert.equal(await page.locator('#error').textContent(),'');
  await page.goto(base+'tests/vfd.html');
  const frames=await page.evaluate(async()=>{
   const draw=new Function('p','a','s',await (await fetch('/presets/analog-rhythm.js')).text());
   const p={width:480,height:270},s={preparing:true};
   let canvas;
   const a={analysisDt:.05,directWebGL:true,presentWebGL:c=>canvas=c,level:.12,
    spectrum:new Float32Array(512).fill(.55),binHz:45,waveform:Float32Array.from({length:2048},(_,i)=>Math.sin(i*.04)*.35),
    presetParams:{duration:4}};
   draw(p,a,s);s.preparing=false;
   const {gl,program}=s.linked,cam=gl.getUniformLocation(program,'cam');
   const shutter=gl.getUniformLocation(program,'shutter');
   const lens=gl.getUniformLocation(program,'lens');
   const depths=[],tilts=[];
   const visited=new Set(),directions=new Set();
   function advance(count){
    let blur=0;
    for(let j=0;j<count;j++){
     draw(p,a,s);
     const view=gl.getUniform(program,cam);
     if(view[3]===0){
      depths.push(view[2]);tilts.push(gl.getUniform(program,lens)[2]);
     }
     if(view[3]>1){
      const [x,y]=gl.getUniform(program,shutter);
      if(Math.abs(y)>.8)directions.add(y<0?'up':'down');
      if(Math.abs(x)>.25&&Math.abs(y)>.1)directions.add('diagonal');
     }else visited.add(Math.floor(view[0]/800)+4*Math.floor(view[1]/480));
     blur=Math.max(blur,view[3]);
    }
    if(!canvas||gl.getError())throw Error('WebGL failed');
    return {x:gl.getUniform(program,cam)[0],blur};
   }
   advance(1);
   const opening=gl.getUniform(program,cam)[2];
   advance(1);
   if(opening-gl.getUniform(program,cam)[2]<.2)throw Error('VU camera stalled at entry');
   const vu=advance(58),vfd=advance(60),crt=advance(105);
   const xy=advance(105);
   p.width=160;p.height=90;
   advance(1200);
   const auto=[...visited];
   const range=[Math.min(...depths),Math.max(...depths),Math.min(...tilts),Math.max(...tilts)];
   a.presetParams={angles:0,still:1,shot:5};advance(1);
   const flat=Array.from(gl.getUniform(program,lens));
   if(flat[2]||flat[5]||flat[1])throw Error('Front view is tilted');
   a.presetParams={transition:3,shot:5};advance(10);
   a.presetParams.shot=1;advance(10);
   a.presetParams={still:1,shot:2};
   const still=advance(1);
   for(let i=1;i<=8;i++){
    a.presetParams={shot:i,analogInspect:1};
    advance(1);
    const locked=Array.from(gl.getUniform(program,cam));
    a.presetParams.focalPlane=2;
    advance(3);
    const [x,y,h,blur]=locked;
    if(1+Math.floor(x/800)+4*Math.floor(y/480)!==i||h>=180||blur||
      locked.some((v,j)=>v!==gl.getUniform(program,cam)[j]))throw Error('Pinned detail '+i+' drifted');
   }
   a.presetParams={still:1,shot:2};
   // Sample just outside an isolated LED. Subtract the unlit face and glass.
   p.width=321;p.height=201;advance(1);
   const uniform=name=>gl.getUniformLocation(program,name);
   gl.uniformMatrix3fv(lens,false,[1,0,0,0,1,0,0,0,1]);
   gl.uniform3f(uniform('relief'),0,0,0);
   gl.uniform4f(uniform('optics'),1,0,0,0);
   gl.uniform4f(cam,1200,664,100.5,0);
   const levels=new Float32Array(68).fill(-1);
   function sample(peak){
    levels[65]=peak;gl.uniform2fv(uniform('band'),levels);
    gl.drawArrays(gl.TRIANGLES,0,3);
    const pixel=new Uint8Array(4);
    return [[-20,0],[20,0],[0,-44],[0,44]].map(([x,y])=>{
     gl.readPixels(160+x,100+y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     return pixel[0];
    });
   }
   const dark=sample(-1),halo=sample(.5).map((v,i)=>v-dark[i]);
   if(Math.min(...halo)<8||Math.abs(halo[0]-halo[1])>2||Math.abs(halo[2]-halo[3])>2)
    throw Error('Unbalanced halo '+halo);
   // Straight-on macro at the analyzer with a frozen emitter and fixed camera.
   // Measure one strand against its adjacent aperture and the 10–90% edge.
   p.width=960;p.height=540;
   a.presetParams={still:1,shot:23,angles:0};
   advance(1);
   const specimen=new Float32Array(68).fill(-1);
   for(let i=8;i<=12;i++){
    specimen[i*2]=.76+(i%3)*.06;
    specimen[i*2+1]=specimen[i*2]+.13;
   }
   gl.uniform2fv(uniform('band'),specimen);
   gl.uniformMatrix3fv(lens,false,[1,0,0,0,1,0,0,0,1]);
   gl.uniform3f(uniform('relief'),0,0,0);
   gl.uniform4f(cam,1870,221,91,0);
   function focusSample(target,aperture){
    gl.uniform4f(uniform('focusControl'),target,1,1,1337);
    gl.uniform4f(uniform('optics'),0,aperture,0,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    const pixels=new Uint8Array(64*26*4);
    gl.readPixels(417,257,64,26,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    const green=(x,y)=>pixels[((y-257)*64+(x-417))*4+1];
    const wire=green(465,269),opening=green(474,269);
    const profile=Array.from({length:26},(_,i)=>{
     let sum=0;
     for(let j=257;j<283;j++)sum+=green(421+i,j);
     return sum/26;
    });
    const min=Math.min(...profile),max=Math.max(...profile);
    const crossing=t=>profile.findIndex(g=>g>=min+t*(max-min));
    return {contrast:(opening-wire)/opening,edge:crossing(.9)-crossing(.1)};
   }
   const phosphor=focusSample(1,1.6),grid=focusSample(2,1.6),closed=focusSample(2,0);
   if(grid.contrast<phosphor.contrast+.25||grid.edge<phosphor.edge+3||
    closed.contrast<phosphor.contrast+.25||closed.edge>phosphor.edge+2)
    throw Error('Focus transfer mismatch '+JSON.stringify({phosphor,grid,closed}));
   // Compare active area in an identical crop with a fixed lens and no halo.
   function coveredPixels(spread){
    gl.uniform4f(uniform('focusControl'),1,1,spread,1337);
    gl.drawArrays(gl.TRIANGLES,0,3);
    const crop=new Uint8Array(512*256*4);
    gl.readPixels(224,142,512,256,gl.RGBA,gl.UNSIGNED_BYTE,crop);
    let count=0;
    for(let j=1;j<crop.length;j+=4)if(crop[j]>175)count++;
    return count;
   }
   const deposit=[0,1,2].map(coveredPixels);
   if(!(deposit[0]<deposit[1]&&deposit[1]<deposit[2]))throw Error('Deposit area '+deposit);
   // An isolated FFT bin at each engraved frequency lights only its own column.
   // Keep camera and real-time detector clocks independently controllable.
   p.width=96;p.height=54;
   a.dt=0;a.analysisDt=.05;
   a.presetParams={still:1,shot:3};
   a.detailBinHz=48000/4096;
   a.detailMagnitude=new Float32Array(2048);
   a.spectrum.fill(0);a.level=0;
   const readLevels=()=>Array.from({length:34},(_,i)=>Array.from(gl.getUniform(program,uniform('band['+i+']'))));
   const centers=[40,86,184,395,850,1830,3940,8500];
   for(let i=0;i<centers.length;i++){
    a.detailMagnitude.fill(0);
    for(let j=0;j<80;j++)draw(p,a,s);
    a.detailMagnitude[Math.round(centers[i]/a.detailBinHz)]=.2;
    for(let j=0;j<24;j++)draw(p,a,s);
    const active=readLevels().slice(0,32).flatMap(([level],j)=>level>=0?[j]:[]);
    if(active.length!==1||active[0]!==4*i)throw Error('FFT engraved center '+centers[i]+' resolved to '+active);
   }
   a.detailMagnitude.fill(0);draw(p,a,s);
   const [lower,held]=readLevels()[28];
   if(!(held<1&&held>lower))throw Error('Analyzer peak should remain above a falling column');
   // The red section begins at the engraved 0 dB mark. A one-sample
   // right-only transient reaches that mark without waking the left channel.
   const left=new Float32Array(512),right=new Float32Array(512);
   a.stereo={available:true,left:{waveform:left,rms:0},right:{waveform:right,rms:0}};
   for(let j=0;j<80;j++)draw(p,a,s);
   const reference=window.PutsVFD.referenceLevel;
   right[200]=reference*Math.SQRT2;
   draw(p,a,s);
   const [leftLevel,leftHold]=readLevels()[32],[rightLevel,rightHold]=readLevels()[33];
   if(!(leftLevel<0&&leftHold<0&&Math.abs(rightLevel-.875)<.0001&&rightLevel===rightHold))
    throw Error('PPM channel/zero mismatch '+[leftLevel,leftHold,rightLevel,rightHold]);
   right[200]=0;draw(p,a,s);
   const [release,retained]=readLevels()[33];
   if(!(retained>release))throw Error('Right peak should survive the impulse');
   // Freeze the lens and compare the same right-hand coil with and without
   // its exposure. A moving pointer must never paint over the front shield.
   a.presetParams={still:1,shot:2,angles:0,parallax:0};
   p.width=520;p.height=440;
   a.stereo.right.rms=reference;
   draw(p,a,s);
   const sweep=uniform('needleSweep');
   const [leftSweep,rightSweep]=gl.getUniform(program,sweep);
   if(leftSweep!==0||rightSweep<=0)throw Error('VU exposure did not follow the active coil');
   const pixels=()=>{
    const image=new Uint8Array(p.width*p.height*4);
    gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,image);
    return image;
   };
   const moving=pixels();
   gl.uniform2f(sweep,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
   const sharp=pixels();
   let changed=0;
   for(let j=1;j<sharp.length;j+=4){
    if(Math.abs(moving[j]-sharp[j])<4)continue;
    if(j<170*p.width*4)throw Error('VU pointer visible through lower cover');
    changed++;
   }
   if(changed<100)throw Error('VU motion blur missing');
   p.width=96;p.height=54;
   for(let i=1;i<22;i++)draw(p,a,s);
   if(gl.getUniform(program,sweep).some(v=>v!==0))throw Error('Stationary VU blurred');
   const vuLevels=Array.from(gl.getUniform(program,uniform('needle')));
   if(Math.abs(vuLevels[0]+.9)>.005||Math.abs(vuLevels[1]-.45)>.005)
    throw Error('VU channel/zero mismatch '+vuLevels);
   a.audioMode='silence';
   draw(p,a,s);
   if(gl.getUniform(program,sweep)[1]>=0)throw Error('Wrong VU return direction');
   a.reducedMotion=true;draw(p,a,s);
   if(gl.getUniform(program,sweep)[1]!==0)throw Error('VU blur with reduced motion');
   a.reducedMotion=false;
   for(let i=2;i<25;i++)draw(p,a,s);
   const resting=Array.from(gl.getUniform(program,uniform('needle')));
   if(resting.some(v=>Math.abs(v+.9)>.005))throw Error('Stale VU after disconnect '+resting);
   // A sustained loud channel still leaves room for a stronger transient.
   a.audioMode='remote';
   right[200]=.8;
   a.stereo.right.peak=.8;
   a.stereo.right.rms=.30;
   for(let i=0;i<30;i++)draw(p,a,s);
   const loudPeak=readLevels()[33][0];
   if(!(loudPeak>.875&&loudPeak<1))throw Error('Sustained PPM pinned '+loudPeak);
   a.audioMode='live';
   const player=window.avsPlayer;
   window.avsPlayer={sequenceTrack:{},isPaused:true};
   for(let i=0;i<110;i++)draw(p,a,s);
   if(readLevels()[33].some(level=>level>=0))throw Error('Paused PPM retained stale samples');
   window.avsPlayer.isPaused=false;
   draw(p,a,s);
   if(Math.abs(readLevels()[33][0]-loudPeak)>.0001)throw Error('PPM did not recover on resume');
   window.avsPlayer=player;
   // Read the CRT texture before lens, glow and camera projection.
   const framebuffer=gl.createFramebuffer();
   function traceMoments(unit){
    gl.activeTexture(gl.TEXTURE0+unit);
    const texture=gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    const pixels=new Uint8Array(1440*720*4);
    gl.readPixels(0,0,1440,720,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    const moment={width:0,height:0,diagonal:0,lit:0};
    for(let i=0;i<pixels.length;i+=4){
     if(pixels[i]<25)continue;
     const x=i/4%1440-720,y=360-Math.floor(i/4/1440);
     moment.width+=x*x;moment.height+=y*y;moment.diagonal+=x*y;moment.lit++;
    }
    return moment;
   }
   function clearTrace(){
    a.audioMode='silence';
    for(let i=0;i<9;i++)draw(p,a,s);
   }
   const input=Float32Array.from({length:512},(_,i)=>Math.sin(i*.06)*.5);
   a.analysisDt=.08;a.presetParams={still:1,shot:8};
   const orientation=[[1,0],[0,1],[1,1],[1,-1]].map(([l,r])=>{
    clearTrace();
    a.audioMode='remote';
    left.set(input.map(x=>x*l));right.set(input.map(x=>x*r));
    draw(p,a,s);
    return traceMoments(2);
   });
   const [leftTrace,rightTrace,equalTrace,opposedTrace]=orientation;
   if(leftTrace.diagonal>=0||rightTrace.diagonal<=0||equalTrace.height<equalTrace.width*50||
    opposedTrace.width<opposedTrace.height*50||orientation.some(trace=>trace.lit<100))
    throw Error('X/Y orientation mismatch '+JSON.stringify(orientation));
   a.presetParams.shot=4;
   clearTrace();
   const disconnected=traceMoments(3);
   a.audioMode='remote';a.waveform.fill(0);draw(p,a,s);
   const silence=traceMoments(3);
   if(disconnected.lit>0||silence.lit<1000||silence.width<silence.height*50)
    throw Error('CRT zero/source mismatch '+JSON.stringify({disconnected,silence}));
   gl.deleteFramebuffer(framebuffer);
   s.dispose();
   return {vu,vfd,crt,xy,still,auto,range,halo,directions:[...directions],analyzerCenters:centers.length,rightLevel,vuLevels,phosphor,grid,closed,deposit,resting,traceChecks:orientation.length+2};
  });
  assert.ok(frames.vu.x<800&&!frames.vu.blur);
  assert.ok(frames.vfd.x>1600&&frames.vfd.x<2400&&frames.vfd.blur>0);
  assert.ok(frames.crt.x>2400&&frames.crt.blur>0);
  assert.ok(frames.xy.x>2400&&frames.xy.blur>0);
  assert.equal(frames.auto.length,8);
  const [near,far,left,right]=frames.range;
  assert.ok(near<180&&far>350&&left<-.08&&right>.08);
  for(const direction of ['down','up','diagonal'])assert.ok(frames.directions.includes(direction));
  assert.equal(frames.still.x,1190);
  assert.equal(frames.still.blur,0);
  console.log(frames);
 }finally{await browser.close()}
})();
