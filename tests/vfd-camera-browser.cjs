// Run against the local app with a fresh browser profile.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1120,height:630}});
  await page.addInitScript(()=>localStorage.setItem('putsputs-short-links','off'));
  const url='http://localhost:7777/';
  // Start with a fresh profile. A shared camera must survive both hover and
  // commit, while an intentional change to Fixed must override the link.
  const linked=await browser.newPage({locale:'pt-BR',viewport:{width:1280,height:720},reducedMotion:'no-preference'});
  await linked.addInitScript(()=>{localStorage.setItem('putsputs-analytics','no');localStorage.setItem('putsputs-short-links','off')});
  const rithym=model=>url+'?preset=vfd&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&vfd-model='+model+'&vfd-camera=rithym';
  await linked.goto(rithym('azure'));
  await linked.waitForFunction(()=>typeof state!=='undefined'&&state.camera?.origin==='azure');
  await linked.evaluate(()=>$('demo').click());
  // Measure the rendered field, not just the selected mode or shot number.
  const fieldHeight=(tab=linked)=>tab.evaluate(()=>{
   const a=state.renderer.pick(.5,.45),b=state.renderer.pick(.5,.55);
   return 10*Math.hypot(b[0]-a[0],b[1]-a[1]);
  });
  const wide=await fieldHeight();
  await linked.waitForFunction(()=>state.camera?.shot===1&&!state.camera.pass&&state.camera.progress>.05);
  const close=await fieldHeight();
  assert(close<wide*.5,'first take must be a real close-up');
  const before=await linked.evaluate(()=>state.camera.clock);
  await linked.mouse.move(1100,220);
  await linked.locator('#settings-toggle').click();
  await linked.locator('#quick-model .variant-choice').first().hover();
  await linked.waitForTimeout(250);
  assert(await linked.evaluate(t=>state.camera?.clock>t&&state.camera.origin==='azure',before));
  assert.match(linked.url(),/vfd-model=azure/);
  console.log('Azure → first close-up, vertical field',Math.round(wide),Math.round(close));
  const styles=linked.locator('#quick-variation button');
  await styles.nth(1).hover();
  await linked.waitForFunction(()=>PresetSettings.styleIndex===1&&a.presetParams.light<.71);
  await linked.mouse.move(1100,220);
  await linked.waitForFunction(()=>PresetSettings.styleIndex===0&&a.presetParams.light>.99);
  await linked.waitForFunction(()=>state.camera?.age>0);
  for(const index of [1,0]){
   await styles.nth(index).click();
   assert.equal(await linked.evaluate(()=>PresetSettings.tubeCamera),1);
   assert.match(linked.url(),/vfd-camera=rithym/);
  }
  const cameraChoice=async name=>{
   await linked.locator('#quick-slots [data-quick="tubeCamera"]').click();
   await linked.locator('#quick-editor').getByRole('button',{name,exact:true}).click();
  };
  await cameraChoice('Fixa');
  await linked.waitForFunction(()=>!state.camera);
  assert.doesNotMatch(linked.url(),/vfd-camera=/);
  await cameraChoice('VFD Rithym');
  await linked.waitForFunction(()=>state.camera?.age>0);
  while(!await linked.locator('#control-studio').isVisible())await linked.locator('#settings-toggle').click();
  await linked.locator('[data-tab=shader]').click();
  await linked.locator('#control-studio [data-group="tubeRoute"]')
   .getByRole('button',{name:'Manter componente',exact:true}).click();
  await linked.locator('#studio-basic').click();
  await linked.waitForFunction(()=>state.camera?.single);
  await styles.nth(1).click();
  await linked.waitForFunction(()=>state.camera?.age>0);
  assert.match(linked.url(),/vfd-camera=rithym/);
  await linked.goto(url+'?preset=analog-rhythm');
  await linked.waitForSelector('#stage canvas');
  await linked.goto(url+'?preset=vfd&vfd-model=azure');
  await linked.waitForFunction(()=>typeof state!=='undefined'&&state.camera?.origin==='azure'&&state.camera.age>0);
  assert(await linked.evaluate(()=>state.camera.single&&PresetSettings.styleIndex===1));
  await linked.close();

  // A saved stage reduction used to leave Rithym selected while both the
  // director and the optical projection stayed frozen on the first view.
  const saved=await browser.newPage({locale:'en-US',viewport:{width:1100,height:620},reducedMotion:'no-preference'});
  await saved.addInitScript(()=>{
   localStorage.setItem('putsputs-short-links','off');
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('putsputs-stage-motion','reduced');
   localStorage.setItem('avs-preset-looks-v1',JSON.stringify({'file:presets/vfd.js':{edits:{0:{tubeMagnify:1.9,tubeFace:6}}}}));
  });
  await saved.goto(rithym('trilogy'));
  await saved.waitForFunction(()=>typeof state!=='undefined'&&state.camera?.origin==='trilogy'&&a.presetParams);
  assert(await saved.evaluate(()=>$('reduce-stage-motion').checked&&!a.presetParams.tubeCalm&&a.presetParams.tubeMagnify===1.9));
  await saved.evaluate(()=>$('demo').click());
  const total=await fieldHeight(saved);
  await saved.waitForFunction(()=>state.camera?.shot===1&&!state.camera.pass&&state.camera.age>.2);
  const start=await fieldHeight(saved);
  await saved.waitForFunction(()=>state.camera?.shot===1&&state.camera.age>3);
  const end=await fieldHeight(saved);
  assert(start<total*.5&&Math.abs(end/start-1)>.02,'stage reduction must preserve the macro and its slow movement');
  assert(await saved.evaluate(()=>$('reduce-stage-motion').checked));
  console.log('Trilogy → reduced stage, vertical fields',[total,start,end].map(Math.round));
  await saved.close();
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=vfd&vfd-model=prototype&vfd-camera=macro');
  await page.waitForSelector('#stage canvas.direct-webgl-stage',{timeout:10000});
  await page.waitForFunction(()=>PresetSettings.tubeCamera===1&&PresetSettings.tubeRoute===1);
  assert.equal(await page.locator('button[title="Ultra Macro"]').count(),0);
  await page.evaluate(()=>document.querySelector('button[title="Variar"]').click());
  assert.match(page.url(),/vfd-camera=rithym/);
  assert.doesNotMatch(page.url(),/vfd-route=single/);
  await page.evaluate(()=>document.querySelector('button[title="Manter componente"]').click());
  assert.match(page.url(),/vfd-route=single/);
  const picker=page.locator('#model-picker');
  const click=selector=>page.locator(selector).first().click({timeout:3000});
  const notice=page.locator('#analytics-notice button[value=no]');
  if(await notice.isVisible())await notice.click();
  for(const [width,height] of [[844,390],[568,320],[320,568],[390,844]]){
   await page.setViewportSize({width,height});
   await page.waitForSelector('.preset-deck[data-compact] #settings-toggle',{timeout:3000});
   assert.ok(await page.locator('.preset-deck').evaluate(el=>el.offsetHeight<=56&&el.scrollWidth<=el.clientWidth));
   assert.equal(await picker.isVisible(),false);
   await click('#settings-toggle');
   assert.ok(await page.locator('#quick-look').isVisible());
   const variant='[aria-controls="quick-model"].model-summary';
   await click(variant);
   assert.ok(await page.locator('#quick-model').isVisible());
   assert.ok(await page.locator('#settings-toggle').isVisible());
   assert.ok(await page.locator('.visual-heading').evaluate(el=>el.getBoundingClientRect().top>=0&&el.scrollWidth<=el.clientWidth+1));
   await page.locator(variant).press('ArrowUp');
   assert.ok(await page.locator('#quick-model button[aria-pressed=true]').evaluate(el=>el===document.activeElement));
   await page.keyboard.press('Escape');
   assert.equal(await page.getAttribute(variant,'aria-expanded'),'false');
   assert.ok(await page.locator(variant).evaluate(el=>el===document.activeElement));
   await page.keyboard.press('Escape');
  }
  await click('#settings-toggle');
  while(!await page.locator('#control-studio').isVisible())await click('#settings-toggle');
  await click('[data-tab=shader]');
  const zoom=page.locator('#control-studio [data-group="tubeZoom"] button[data-option]');
  assert.equal(await zoom.count(),10);
  const selectedZoom=()=>zoom.evaluateAll(items=>items.find(item=>item.ariaPressed==='true').textContent);
  let previous=await selectedZoom();
  assert.equal(previous,'85%');
  const shuffle=page.locator('#control-studio [data-group="tubeZoom"] button[data-option="9"]');
  for(let i=0;i<4;i++){
   await shuffle.click();
   const value=await selectedZoom();
   assert.ok(['65%','75%','85%'].includes(value)&&value!==previous);
   previous=value;
  }
  assert.equal(await zoom.locator('svg').count(),0);
  await zoom.filter({hasText:/^150%$/}).click();
  assert.equal(await zoom.filter({hasText:/^150%$/}).getAttribute('aria-pressed'),'true');
  const hdr=await page.evaluate(()=>matchMedia('(dynamic-range: high)').matches&&!!navigator.gpu);
  assert.equal(await page.locator('.effect-switch[aria-label="HDR"]').evaluate(el=>!el.hidden),hdr);
  const lens=page.locator('#control-studio button[aria-label="Astigmatismo"]');
  await lens.hover();
  await page.waitForFunction(()=>a.presetParams?.tubeAstigmatism===1);
  await page.mouse.move(1100,220);
  await page.waitForFunction(()=>a.presetParams.tubeAstigmatism===0);
  await lens.click();
  await page.waitForFunction(()=>a.presetParams.tubeAstigmatism===1);
  await click('#studio-basic');
  const modelSummary=page.locator('[aria-controls="quick-model"].model-summary');
  assert.ok(await modelSummary.isVisible());
  await modelSummary.click();
  assert.ok(await page.locator('#quick-model').isVisible());
  await page.keyboard.press('Escape');
  for(const key of ['tubeCamera','tubeColor','tubeCalm']){
   const slot=page.locator('#quick-slots [data-quick="'+key+'"]');
   assert.ok(await slot.isVisible());
   await slot.click();
   assert.ok(await page.locator('#quick-editor').isVisible());
   assert.ok(await page.locator('#quick-editor button').first().isVisible());
   await page.keyboard.press('Escape');
  }
  await page.keyboard.press('Escape');
  await click('#deck-more');
  assert.ok(await page.locator('#full').isVisible());
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:1120,height:630});
  await page.waitForSelector('.visual-tools #full',{timeout:3000});
  await page.goto(url+'tests/vfd.html');
  // Compare the projected image size, not just the director's clock.
  // The first shot and the incoming macro start moving before audio arrives.
  const motion=await page.evaluate(()=>{
   key='studio';p.width=800;p.height=450;sample(0,0);s.signals.activity=0;
   a.audioMode='live';a.dt=a.analysisDt=1/60;
   a.presetParams={tubeCamera:1,tubeRoute:1,tubeFace:6,tubeSDR:1};
   const height=()=>{
    draw();
    const top=s.renderer.pick(.5,.45),bottom=s.renderer.pick(.5,.55);
    return Math.hypot(top[0]-bottom[0],top[1]-bottom[1]);
   };
   const first=height(),second=height();
   s.camera.age=s.camera.duration;
   const lead=height(),outgoing=height();
   s.camera.elapsed=s.camera.span;
   const cut=height(),incoming=height();
   if(s.camera.shot!==1||!s.camera.point)throw Error('Missing VU macro');
   const deltas=[second/first-1,outgoing/lead-1,incoming/cut-1];
   a.presetParams={tubeSDR:1};delete a.audioMode;key='prototype';draw();
   return deltas;
  });
  assert.ok(motion.every(delta=>Math.abs(delta)>.0001),'Static VU frame '+motion);
  const pan=await page.evaluate(()=>{
   p.width=640;p.height=360;
   a.presetParams.tubeCamera=0;
   plate('azure');
   function step(zoom,x,dt=1/60,inside=true){
    a.analysisDt=dt;a.presetParams.tubeZoom=zoom;
    a.mouse={nx:x,ny:.5,inside};
    draw();
    return s.renderer.pick(.5,.5)[0];
   }
   const initial=[0,1,2].map(z=>step(z,1));
   const response=[];
   for(const hz of [30,60,120]){
    step(0,.5);
    for(let i=0;i<hz/5;i++)step(5,1,1/hz);
    response.push(s.renderer.pick(.5,.5)[0]);
   }
   const end=step(5,1),left=[];
   for(let i=0;i<14;i++)left.push(step(5,0,.1));
   const held=step(5,.5,.1,false);
   const extents=[];
   for(const z of [3,4,5]){
    for(let i=0;i<14;i++)step(z,1,.1);
    extents.push(s.renderer.pick(.5,.5)[0]);
   }
   a.presetParams.tubeCalm=1;
   const calm=step(5,0);
   a.presetParams.tubeCalm=0;step(0,.5);a.mouse=null;
   return {initial,response,end,left,held,extents,calm};
  });
  assert(pan.initial.every(x=>Math.abs(x-600)<5));
  assert(Math.max(...pan.response)-Math.min(...pan.response)<3);
  assert(pan.response[0]>630&&pan.end<pan.extents[2]);
  assert(pan.left.every((x,i)=>!i||x<=pan.left[i-1]+1));
  assert(Math.abs(pan.held-pan.left.at(-1))<2);
  assert(pan.extents[0]>700&&pan.extents[0]<pan.extents[1]&&pan.extents[1]<pan.extents[2]);
  // Picking includes glass parallax (up to 3.5 units in each direction).
  assert(Math.abs(pan.calm-pan.held)<7);
  console.log('Zoom pan at 30/60/120 Hz',pan.response,'limits',pan.extents);
  const stats=await page.evaluate(async()=>{
   const gl=s.renderer.gl,seen=[],times=[];
   p.width=640;p.height=360;
   a.presetParams.tubeCamera=1;
   let i=0;
   function step(){
    sample(++i,1);draw();
    if(gl.getError()||gl.isContextLost())throw Error('Failed on '+s.id);
   }
   step();
   const initialAge=s.camera.age,initialClock=s.camera.clock;
   a.dt=.04;a.analysisDt=.01;step();
   if(Math.abs(s.camera.age-initialAge-.01)>1e-6)throw Error('Cut timing must follow audio');
   if(Math.abs(s.camera.clock-initialClock-.04)>1e-6)throw Error('Visual speed ignored');
   a.dt=a.analysisDt=1/60;
   const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   for(let j=0;j<PutsVFD.models.length;j++){
    seen.push(s.id);
    s.camera.age=2.5;step();
    await new Promise(resolve=>requestIdleCallback(()=>resolve()));
    if(!s.next)throw Error('Next instrument missing '+JSON.stringify([j,s.pending,s.camera]));
    s.camera.age=30;step();
    s.camera.elapsed=s.camera.span;
    const start=performance.now();step();sync();times.push(performance.now()-start);
    s.camera.elapsed=s.camera.span;step();
   }
   if(s.id!==key||new Set(seen).size!==PutsVFD.models.length)throw Error('Incomplete tour');
   key='prism';a.presetParams.tubeRoute=1;step();
   const info=s.signals.info;
   for(const [side,x] of [[0,144],[1,1056]]){
    for(const row of [1,2,3,0,0]){
     // Project from the actual resting shot, independent of the chassis width.
     const [nx,ny]=s.renderer.project(x-600,196+row*48-270,7);
     a.mouse={clicked:true,inside:true,nx,ny};
     step();
     const value=s.signals[side?'prismDSP':'prismEQ'];
     if(row&&value!==row||s.signals.info!==info)throw Error('Selector missed');
    }
   }
   a.mouse=null;
   const macros=new Set();
   const field=()=>{
    const a=s.renderer.pick(.5,.45),b=s.renderer.pick(.5,.55);
    return 10*Math.hypot(a[0]-b[0],a[1]-b[1]);
   };
   const full=field();
   const hardware=s.hardware;
   for(let j=0;j<12;j++){
    s.camera.age=30;step();
    s.camera.elapsed=s.camera.span;step();
    s.camera.elapsed=s.camera.span;step();
    if(s.camera.shot%6===0){
     if(s.camera.point||field()<.8*full)throw Error('Missing wide shot');
    }else{
     if(!s.camera.point||field()>.45*full)throw Error('Missing macro on take '+s.camera.shot);
     macros.add(s.camera.point);
    }
    if(s.id!==key||s.hardware!==hardware||s.next&&s.next.id!==key)throw Error('Single instrument escaped');
   }
   if(macros.size!==5)throw Error('Automatic close-ups missing');
   const age=s.camera.age,progress=s.camera.progress;
   a.audioMode='live';a.level=0;s.signals.activity=0;a.detailMagnitude.fill(0);
   draw();
   if(s.camera.age!==age||s.camera.progress!==progress)throw Error('Motion during silence');
   a.audioMode='silence';draw();
   if(s.camera.age<=age||s.camera.progress<=progress)throw Error('Disconnected preview stalled');
   if(s.signals.prismDSP!==3||s.signals.prismEQ!==3)throw Error('Prism selection lost');
   a.presetParams.tubeCamera=1;a.presetParams.tubeCalm=1;
   step();s.camera.age=30;step();
   if(s.camera.pass||s.camera.clock)throw Error('Reduced motion');
   a.presetParams.tubeCamera=0;step();
   if(s.camera)throw Error('Fixed mode');
   times.sort((a,b)=>a-b);
   return {plates:seen.length,medianSwitchMs:times[Math.floor(times.length/2)],maxSwitchMs:times.at(-1)};
  });
  console.log(stats);
 }finally{await browser.close()}
})();
