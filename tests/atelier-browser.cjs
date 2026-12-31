// Start the official server first. Optional ATELIER_FRAMES points at an existing output directory.
const {chromium}=require(process.cwd()+'/lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1280,height:720}});
  const url='http://localhost:7777/';
  const errors=[];
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,140))});
  await page.goto(url+'?intro=0&preset=atelier');
  await page.waitForFunction(()=>state.paint?.art&&!visualTransition.active);
  const choices=page.locator('#quick-model .variant-choice');
  assert.deepEqual(await choices.allTextContents(),['1× · 600 s','2× · 300 s','5× · 120 s','10× · 60 s','0,5× · 20 min','0,1× · 100 min']);
  assert.equal(await page.evaluate(()=>a.presetParams.atelierSpeed),0);
  await page.evaluate(()=>{window.originalAtelier=state.paint.paper});
  for(const index of [1,3,2,4,5,0]){
   await choices.nth(index).evaluate(el=>el.click());
   await page.waitForFunction(index=>a.presetParams.atelierSpeed===index,index);
   assert.ok(await page.evaluate(()=>window.originalAtelier===state.paint.paper));
  }
  const picker=page.locator('#model-picker [data-field="atelierPainting"]');
  const paintings=picker.locator('.variant-choice');
  assert.equal(await paintings.count(),11);
  assert.equal((await paintings.nth(7).textContent()).trim(),'Abaporu');
  assert.equal(await paintings.nth(0).getAttribute('aria-pressed'),'true');
  await choices.nth(2).evaluate(el=>el.click());
  await page.locator('.model-summary:has(+ [data-field="atelierPainting"])').click();
  await paintings.nth(3).hover();
  await page.waitForTimeout(400);
  assert.ok(await page.evaluate(()=>state.paint.paper===window.originalAtelier&&a.presetParams.atelierPainting===0));
  await paintings.nth(2).click();
  await page.waitForFunction(()=>state.paint.i===1);
  assert.equal(await page.evaluate(()=>a.presetParams.atelierSpeed),2);
  assert.equal(await page.evaluate(()=>{
   const params=new URLSearchParams();
   PresetSettings.writeLink($('preset').value,params);
   return params.get('adjust-atelierPainting');
  }),'2');
  await page.evaluate(()=>{window.originalAtelier=state.paint.paper});
  await paintings.nth(0).evaluate(el=>el.click());
  await page.waitForFunction(()=>state.paint.next.i===2);
  assert.ok(await page.evaluate(()=>state.paint.paper===window.originalAtelier));
  const result=await page.evaluate(async ({capture,stress})=>{
   const start=async (band,seed=1337)=>{
    const ctx=document.createElement('canvas').getContext('2d');
    const p={width:720,height:405,drawingContext:ctx};
    ctx.canvas.width=p.width;ctx.canvas.height=p.height;
    const s={},a={seed,dt:0,analysisDt:.05,bass:.48,level:.18,mid:.4,treble:.13,
     features:{shape:[0,0,0,0,0,0]},rhythm:{onset:0,energy:.65}};
    a.features.shape[band]=1;
    const draw=()=>s.paint?s.paint.draw(p,a):drawCode(p,a,s);
    draw();
    const f=s.paint;
    const ready=async i=>{
     const loaded=()=>f.next.i===i&&f.next.art;
     for(let n=0;n<200&&!loaded();n++)await new Promise(r=>setTimeout(r,20));
     if(!loaded())throw Error('score '+i);
    };
    await ready(0);draw();a.dt=.05;draw();
    return {draw,p,f,a,ready,s};
   };
   // A newer choice supersedes an in-flight score, including while paused.
   const manual=await start(0);
   manual.a.dt=0;
   const pick=n=>{manual.a.presetParams={atelierPainting:n};manual.draw()};
   const first=manual.f.paper,clock=manual.f.clock;
   pick(8);
   const obsolete=manual.f.next.request.signal;
   pick(4);
   if(!obsolete.aborted||first!==manual.f.paper)throw Error('stale painting request');
   await manual.ready(3);manual.draw();
   if(manual.f.i!==3||manual.f.elapsed!==0||manual.f.clock!==clock)throw Error('paused selection');
   const paper=manual.f.paper;
   pick(5);await manual.ready(4);manual.draw();
   if(manual.f.i!==4||manual.f.paper===paper)throw Error('last paused choice');
   pick(0);await manual.ready(5);manual.draw();
   if(manual.f.i!==4||manual.f.next.i!==5)throw Error('sequence did not resume');
   const {draw,p,f,a,ready,s}=await start(0);
   // Exercise the selector on both sides of the fold. The full clock is
   // checked below. Here only the hand-off is advanced to its boundary.
   manual.f.phase='hold';manual.f.hold=7.98;
   pick(6);await manual.ready(5);manual.draw();
   if(manual.f.i!==5||manual.f.phase!=='paint')throw Error('select from hold');
   const oldVariant=manual.f.variant;
   manual.f.phase='hold';manual.f.hold=8;
   manual.a.dt=.05;manual.draw();
   if(manual.f.phase!=='turn')throw Error('manual turn');
   manual.f.turnTime=1.97;manual.draw();
   if(manual.f.i!==5||manual.f.variant===oldVariant||manual.f.elapsed!==0)
    throw Error('manual repeat');
   manual.f.phase='hold';manual.f.hold=8;manual.draw();
   manual.a.dt=0;pick(4);await manual.ready(3);manual.draw();
   if(manual.f.i!==3||manual.f.phase!=='paint'||manual.f.toSheet)
    throw Error('select from fold');

   const frames={},cycles=[],repairs=[],details=[];
   // The opening support and its margins should cover the entire stage.
   // Transparent seams would retain old paint when the camera returns.
   const base=p.drawingContext.getImageData(0,0,p.width,p.height).data;
   for(let j=3;j<base.length;j+=4)if(base[j]<254)throw Error('unpainted margin');
   // A dense mix can hold the shared attack envelope high. The next
   // transient must still move the brush, at both soft and loud dynamics.
   const sustained=async level=>{
    const sim=await start(0);
    sim.a.level=level;
    sim.a.groups={bass:{enabled:true,level:.94,hit:true,low:30,high:190}};
    sim.a.dt=sim.a.analysisDt=1/60;
    let hits=0,force=0,attackStep=0,restStep=0;
    for(let k=0;k<180;k++){
     sim.a.rhythm.onset=k%30===15?.62:.01;
     const before=sim.f.brushTime;
     sim.draw();
     if(sim.f.lastHit===sim.f.clock&&k>=10){
      if(k%30!==15)throw Error('false accent on a sustained sound');
      hits++;force+=sim.f.pulse;attackStep+=sim.f.brushTime-before;
     }
     if(k%30===14)restStep+=sim.f.brushTime-before;
    }
    return {hits,force,attackStep,restStep};
   };
   const forte=await sustained(.19),piano=await sustained(.018);
   const switching=await start(0);
   switching.a.dt=switching.a.analysisDt=1/60;
   for(let k=0;k<100;k++){
    const fast=k%25<20;
    switching.a.presetParams={atelierSpeed:fast?3:0};
    switching.a.rhythm.onset=k%25===17?.94:0;
    const before=switching.f.brushTime;
    switching.draw();
    const step=switching.f.brushTime-before;
    if(step<=0||step>3.701*(fast?10:1)/60)throw Error('stroke discontinuity '+[k,step]);
   }
   for(const [slot,rate] of [[4,.5],[5,.1]]){
    const sim=await start(0);
    sim.a.presetParams={atelierSpeed:slot};
    sim.a.dt=sim.a.analysisDt=.1;
    const initial=sim.f.elapsed;
    for(let n=0;n<100;n++)sim.draw();
    if(Math.abs(sim.f.elapsed-initial-10*rate)>1e-8||sim.f.paintEnd!==572)
     throw Error('incorrect slow painting clock '+slot);
    sim.a.dt=0;const paused=sim.f.elapsed;sim.draw();
    if(sim.f.elapsed!==paused)throw Error('slow painting advanced on pause');
   }
   const art=manual.f.art;
   const pencilAtRate=steps=>{
    const surface=PutsAtelierPaint.surface(art,1337);
    const pencil=PutsAtelier.pencil(art,3,1337,0,surface);
    const canvas=document.createElement('canvas');
    canvas.width=art.w;canvas.height=art.h;
    const g=canvas.getContext('2d');
    const audio={response:[.2,.2,.2,.2,.2,.2],body:[.32,.35,.32],attack:[0,0,0],
     energy:.45,accent:0,detail:.25,sustained:1};
    const frame=()=>{
     g.drawImage(surface.canvas,0,0);
     pencil.draw(g,0,0,art.w,art.h);
     return canvas.toDataURL();
    };
    for(let j=1;j<=steps;j++)pencil.advance(j/steps*2,audio);
    return {pencil,audio,frame,paper:()=>surface.canvas.toDataURL()};
   };
   const even=pencilAtRate(360),jump=pencilAtRate(1);
   if(even.frame()!==jump.frame()||even.paper()!==jump.paper())
    throw Error('pencil deposition varied with frame count');
   const moving=new Set();
   const pencilBed=even.paper();
   for(let j=1;j<=8;j++){
    even.pencil.advance(2+j*.002,even.audio);
    moving.add(even.frame());
   }
   if(moving.size<4||even.paper()!==pencilBed)throw Error('pencil tip moved in separate dabs');
   even.pencil.advance(16,even.audio);jump.pencil.advance(16,jump.audio);
   if(even.paper()!==jump.paper())throw Error('stroke duplicated pigment before lift-off');
   const shade=band=>{
    const study=PutsAtelier.pencil(f.art,0,1337,1);
    const audio={response:[0,0,0,0,0,0],body:[.35,.35,.35],attack:[0,0,0],
     energy:.45,accent:0,detail:.25,sustained:1};
    study.advance(72,audio);
    audio.response[band]=1;
    study.advance(72.1,audio);
    return study.stats.hatchBands;
   };
   const cypress=shade(0),sky=shade(2);
   // Start at the first contour with every subject eligible. Keep the
   // same seed, zoom and envelopes, then change only the spectral band.
   const firstContour=async band=>{
    const sim=await start(band);
    const {f,a}=sim;
    for(const r of f.regions){
     while(r.queue.length&&!r.queue[0].contour){
      const q=r.queue.shift();
      f.spent+=q.cost*q.n;
     }
    }
    f.sketch=null;f.wash={count:1,total:1};
    f.cursorTime=f.spent/f.total*(f.paintEnd-f.colorAt);
    f.elapsed=f.brushTime=f.cursorTime+f.colorAt;
    a.reducedMotion=true;a.rhythm.onset=.7;
    let first;
    f.onContour=(start,k,b,op)=>{first??={start,b,op}};
    for(let n=0;n<5&&!first;n++)sim.draw();
    return first;
   };
   const chosen=[];
   for(let band=0;band<6;band++)chosen.push(await firstContour(band));
   const trial=async (band,dynamic,seed,offset=0)=>{
    const sim=await start(band,seed);
    sim.a.presetParams={atelierSpeed:3};sim.a.analysisDt=.1;
    // Identical level, seed and spectrum. Move only the onset in time.
    const passage=[],velocity=[0,0,0,0];
    let peak=0;
    sim.f.onMark=(x,y)=>{if(passage.length<10)passage.push([x,y].map(v=>Math.round(v*1000)).join('/'))};
    for(let n=0;n<203;n++){
     sim.a.rhythm.onset=dynamic&&n%4===offset?.94:0;
     const previous=sim.f.brushTime;
     sim.draw();
     if(n>10)velocity[n%4]+=sim.f.brushTime-previous;
     if(n>169)peak=Math.max(peak,sim.f.pulse);
     if(capture&&!offset&&[11,29,51,106,151,159,165,173].includes(n)){
      frames['trial-'+band+'-'+(+dynamic)+'-'+seed+'-'+n]=sim.p.drawingContext.canvas.toDataURL().split(',')[1];
     }
    }
    return {passage:passage.join(),counts:sim.f.studyStats,variant:sim.f.variant,
     pulse:peak,pickup:sim.f.surface.stats.pickup,recalls:sim.f.recalls,
     beat:velocity.indexOf(Math.max(...velocity))};
   };
   const low=await trial(0,false,1337),high=await trial(5,false,1337);
   const accented=await trial(0,true,1337),alt=await trial(0,false,1338);
   const displaced=await trial(0,true,1337,2);
   if(accented.beat!==0||displaced.beat!==2)throw Error('gesture detached from offset attacks');
   if(accented.pulse<=low.pulse||accented.pickup===low.pickup||!accented.recalls||low.recalls)
    throw Error('missing physical response '+[accented.pulse,low.pulse,accented.pickup,low.pickup,accented.recalls,low.recalls]);
   if(capture){
    await ready(1);
    const art=f.next.art;
    for(const v of [0,1,2,3]){
     const pencil=PutsAtelier.pencil(art,1,1337+v,v);
     const c=document.createElement('canvas');c.width=300;c.height=447;
     const ctx=c.getContext('2d');
     for(const t of [12,32,53,71]){
      pencil.advance(t,{response:[.3,.3,.3,.3,.3,.3],body:[.3,.4,.3],attack:[.1,.2,.1],energy:.42,accent:.5,detail:.45});
      ctx.fillStyle='#eee2ce';ctx.fillRect(0,0,c.width,c.height);
      pencil.draw(ctx,0,0,c.width,c.height);
      frames['face-'+v+'-'+t]=c.toDataURL().split(',')[1];
     }
    }
   }
   const hash=()=>f.paper.canvas.toDataURL('image/png');
   const before=hash();a.dt=0;draw();draw();const pause=before===hash();
   a.dt=.1;a.audioMode='silence';const pos=f.spent;
   for(let n=0;n<10;n++)draw();
   const silent=pos===f.spent&&!f.live.length;delete a.audioMode;
   const still=hash();a.dt=0;p.width=400;p.height=800;draw();const resize=still===hash();
   p.width=720;p.height=405;
   let zoom=1,localMarks=0,issues=0,misses=0,peakDebt=0,completed=0;
   const timing=[];
   // Observe the straight paper presentation without depending on camera internals.
   const stageContext=p.drawingContext,drawImage=stageContext.drawImage.bind(stageContext);
   let paperRect=null;
   stageContext.drawImage=(...args)=>{
    if(args[0]===f.paper?.canvas&&args.length===5)paperRect=args.slice(1);
    return drawImage(...args);
   };
   const stage=name=>{
    if(capture)frames[name]=p.drawingContext.canvas.toDataURL().split(',')[1];
   };
   const snap=name=>{
    if(!capture)return;
    const c=document.createElement('canvas');c.width=540;c.height=Math.round(540*f.art.h/f.art.w);
    c.getContext('2d').drawImage(f.paper.canvas,0,0,c.width,c.height);
    frames[name]=c.toDataURL().split(',')[1];
   };
   for(let i=0;i<10;i++){
    let n=0,checked=false;
    p.width=p.drawingContext.canvas.width=stress?375:720;
    p.height=p.drawingContext.canvas.height=stress?765:405;
    const slot=stress?3:i%4,rate=[1,2,5,10][slot];
    a.presetParams={atelierSpeed:slot};
    const startTime=f.elapsed;
    if(i===6){
     const {w,h,regions}=f.art;
     if(w>=h||!['cacto','sol','perna e pé'].every(name=>regions.some(r=>r.name===name)))
      throw Error('Abaporu score does not match the painting selector');
    }
    await ready((i+1)%10);
    a.analysisDt=.1;
    const moments=[7,11,15,26,32,37,52,68,96,117,132,140,148,160,170,212,255,330,410,490,577,584,591,597,600];
    f.onMark=(x,y)=>{
     if(f.cam.close>.2){
      localMarks++;
      const X=f.cam.left+x*f.art.w*f.cam.scale,Y=f.cam.top+y*f.art.h*f.cam.scale;
      if(X<-.04*p.width||X>1.04*p.width||Y<-.04*p.height||Y>1.04*p.height)issues++;
     }
    };
    if(f.frame||f.frameTime||f.pad)throw Error('frame was not disabled');
    const routes=new Map(),voices=new Set();
    let offset=0;
    for(const [id,stage,n,band,line,body] of f.art.runs){
     if(band!=null){
      if(!f.print&&(line<6||body+line*2>n||band!==f.art.regions[id].band))throw Error('invalid subject');
      routes.set(offset,{id,n,line,body,band,next:0});
      voices.add(band);
     }
     offset+=n;
    }
    if(voices.size!==6||!routes.size||offset*6!==f.art.marks.length)throw Error('missing contour voices '+i);
    const owner=Array(6).fill(-1);
    f.onContour=(start,index,band,action)=>{
     const path=routes.get(start);
     if(!path||path.band!==band||path.next++!==index)throw Error('lost contour order');
     if(!f.print){
      if(owner[band]!==-1&&owner[band]!==path.id&&f.regions[owner[band]].queue.length)
       throw Error('switched subject before finishing it');
      owner[band]=path.id;
     }
     const {line,body,n}=path;
     const expected=index<line?'trace':index<line+body?'fill':index<n-line?'model':'reinforce';
     if(action!==expected)throw Error('unexpected operation '+[i,expected,action]);
     const j=(start+index)*6,m=f.art.marks;
     if(action==='trace'&&index){
      const jump=Math.hypot((m[j]-m[j-6])*f.art.w,(m[j+1]-m[j-5])*f.art.h)/65535;
      if(jump>9)throw Error('disconnected outline '+jump);
     }
     if(action==='reinforce'){
      const initial=(start+n-index-1)*6;
      if(m[j]!==m[initial]||m[j+1]!==m[initial+1])throw Error('lost return stroke');
     }
     if(index+1===n)completed++;
    };
    const steps=[.03,.15,.4,.72];
    while(f.phase==="paint"&&n++<6100){
     a.dt=.082;a.rhythm.onset=n%4===0?.86:.03;
     a.features.shape=[0,0,0,0,0,0];a.features.shape[Math.floor(n/15)%6]=1;
     draw();
     if(!checked&&i===0&&f.live.length&&f.cam.close>.3){
      checked=true;
      const frozen=hash(),lens=JSON.stringify(f.cam),time=f.elapsed;
      a.dt=0;draw();a.dt=.082;a.audioMode='silence';draw();delete a.audioMode;
      if(frozen!==hash()||lens!==JSON.stringify(f.cam)||time!==f.elapsed)throw Error('motion during rest');
      a.dt=0;a.reducedMotion=true;draw();delete a.reducedMotion;
      if(f.cam.zoom!==1)throw Error('motion preference');
     }
     zoom=Math.max(zoom,f.cam.zoom);
     if(f.elapsed>=moments[0]){
      const at=moments.shift();
      if(i<2||[32,132,584].includes(at))stage('w'+i+'-'+at);
     }
     if(f.elapsed>155&&f.elapsed<f.paintEnd)peakDebt=Math.max(peakDebt,f.elapsed-f.colorAt-f.cursorTime);
     if(i===0&&f.progress>steps[0])snap('step'+steps.shift());
    }
    if(!s.holdAppearance||f.phase!=='hold'||f.spent!==f.total||f.live.length||f.repairs.length)
     throw Error('unfinished '+[i,f.phase,f.spent,f.total]);
    if([...routes.values()].some(q=>q.next!==q.n))throw Error('incomplete contour '+i);
    delete f.onContour;
    if(f.cam.zoom!==1||f.frame)throw Error('incomplete finish '+[i,f.cam.zoom]);
    repairs.push(f.repaired);
    const {wrong,kept,lifted}=f.studyStats;
    if(f.fixed+f.kept!==f.errors||wrong!==kept+lifted||kept<0||lifted<0)
     throw Error('invalid material stats '+[i,f.errors,f.fixed,f.kept,wrong,kept,lifted]);
    if(!f.coda||f.coda.some(j=>j.done!==j.bank.length||j.progress<1))
     throw Error('unfinished last gestures '+i);
    if(!f.print&&!f.revisions)throw Error('missing colour revision '+i);
    if(!f.print&&f.grouped<100)throw Error('contour still drawn as separate dabs '+i);
    if(!f.print&&(rate>1)!==(f.omitted>0))throw Error('unexpected detail at this speed '+i);
    if(!f.print&&rate===10&&f.studyStats.hatching)throw Error('fast study did not skip hatching '+i);

    details.push(f.finalMarks);
    misses+=f.errors;
    snap('work'+i);
    const expected=600/rate;
    if(Math.abs(n*.1+startTime/rate-expected)>.31)
     throw Error('creation duration '+[i,n,startTime,rate,f.elapsed]);
    // Sample the rendered stage, including all margins, while sound changes.
    const sample=document.createElement('canvas');sample.width=48;sample.height=30;
    const sc=sample.getContext('2d',{willReadFrequently:true});
    const stagePixels=()=>{
     sc.drawImage(p.drawingContext.canvas,0,0,48,30);
     return Array.from(sc.getImageData(0,0,48,30).data).join(',');
    };
    paperRect=null;a.dt=0;draw();
    if(!paperRect)throw Error('missing paper presentation');
    const [left,top,width,height]=paperRect;
    if(Math.abs(width/height-f.art.w/f.art.h)>1e-6||
       Math.abs(left+width/2-p.width/2)>1||top<0||top+height>=p.height)
     throw Error('distorted or off-center paper '+[i,...paperRect]);
    const stillStage=stagePixels(),stillPaper=hash();
    // Compare every pixel at interval boundaries, in addition to the
    // smaller per-frame probe. Include margins and the stationary lens.
    const stageImage=()=>p.drawingContext.canvas.toDataURL('image/png');
    const entire=stageImage();
    const heldAt=f.hold;
    a.dt=.082;a.audioMode='silence';a.presetParams={atelierSpeed:(slot+1)%4};
    for(let j=0;j<10;j++){draw();if(stagePixels()!==stillStage)throw Error('hold changed in silence');}
    delete a.audioMode;
    if(f.phase!=='hold'||f.hold<heldAt+.9)throw Error('silent playback did not count');
    let holdFrames=0;
    while(f.phase==='hold'&&holdFrames++<100){
     a.rhythm.onset=holdFrames%3===0?.94:0;
     draw();
     if(f.phase==='hold'&&(stagePixels()!==stillStage||holdFrames%10===0&&stageImage()!==entire))
      throw Error('moving hold '+[i,holdFrames]);
    }
    if(hash()!==stillPaper)throw Error('paper changed during hold');
    const held=f.hold;
    if(s.holdAppearance||f.phase!=='turn'||held<8-.11||held>8+.21)throw Error('hold duration '+[i,held,f.phase]);
    stage('turn-start-'+i);
    a.dt=0;const turnBefore=f.turnTime;draw();
    if(f.turnTime!==turnBefore)throw Error('paused turn advanced');
    // A short musical gap may occur during an already started turn.
    a.dt=.082;a.audioMode='silence';draw();delete a.audioMode;
    let turnFrames=1;
    while(f.i===i&&turnFrames++<35){
     draw();
     if(i===0&&turnFrames===10)stage('turn-mid');
    }
    if(f.i===i||turnFrames<19||turnFrames>23)
     throw Error('turn duration '+[i,turnFrames,f.phase,f.turnTime]);
    timing.push([held,turnFrames*.1]);
    cycles.push([i,Math.round(n*.1+startTime/rate)]);
    a.presetParams={atelierSpeed:slot};
    if(i===0)stage('next');
   }
   return {details,chosen,completed,forte,piano,cypress,sky,low,high,accented,alt,localMarks,issues,misses,peakDebt,pause,silent,resize,cycles,zoom,repairs,timing,frames};
  },{capture:!!process.env.ATELIER_FRAMES,stress:!!process.env.ATELIER_STRESS});
  for(const [name,b64] of Object.entries(result.frames))fs.writeFileSync(process.env.ATELIER_FRAMES+'/'+name+'.png',Buffer.from(b64,'base64'));
  delete result.frames;
  console.log('Atelier',result.cycles,'local marks',result.localMarks,'misses',result.misses,'contours',result.completed,'final marks',result.details);
  assert.deepEqual(result.chosen.map(c=>c.b),[0,1,2,3,4,5]);
  assert.ok(result.chosen.every(c=>c.op==='trace'));
  assert.equal(new Set(result.chosen.map(c=>c.start)).size,6);
  assert.equal(result.forte.hits,6);assert.equal(result.piano.hits,6);
  assert.ok(result.forte.force>1.4*result.piano.force);
  assert.ok(result.forte.attackStep>2*result.forte.restStep);
  assert.ok(result.cypress[0]>0&&result.cypress[2]===0);
  assert.ok(result.sky[2]>0&&result.sky[0]===0);
  assert.ok(result.zoom>1.5);
  assert.equal(result.low.counts.hatching+result.accented.counts.hatching,0);
  assert.notEqual(result.low.passage,result.high.passage);
  assert.notEqual(result.low.variant,result.alt.variant);
  assert.ok(result.misses>0&&result.repairs.some(n=>n>0));
  assert.ok(result.details.some(n=>n>0));
  assert.ok(result.localMarks>1000);assert.equal(result.issues,0);
  assert.ok(result.pause&&result.silent&&result.resize);
  assert.deepEqual(result.cycles.map(x=>x[0]),Array.from({length:10},(_,i)=>i));
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
