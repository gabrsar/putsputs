// Run against ./dev.sh. All edits live in a disposable Chrome context.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const url='http://localhost:7777/',dir=process.argv[2];
if(dir)fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  for(const phone of [false,true]){
   const page=await browser.newPage({locale:'pt-BR',viewport:phone?{width:390,height:844}:{width:1280,height:860},hasTouch:phone});
   const device=phone?'touch':'mouse',errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(10000);
   await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
   await page.addInitScript(()=>{localStorage.setItem('putsputs-analytics','no');localStorage.setItem('putsputs-controls-intro','1')});
   const root=page.locator('#control-studio'),search=root.locator('.cs-search');
   const box=k=>root.locator('[data-param="'+k+'"]'),input=k=>box(k).locator('.cs-input').first();
   const read=k=>page.evaluate(k=>a.presetParams?.[k],k);
   async function open(id){
    await page.goto(url+'?preset='+id+'&controls=1&preset-seed=1337');
    await search.waitFor();
    await page.waitForFunction(()=>typeof a!=='undefined'&&a.presetParams&&!!drawCode);
   }
   async function edit(k,v){
    await input(k).fill(String(v));await input(k).press('Enter');
    await page.waitForFunction(([k,v])=>a.presetParams[k]===v,[k,Number(String(v).replace(',','.'))]);
   }
   const shot=async(name)=>{if(dir)await page.screenshot({path:dir+'/'+device+'-'+name+'.png'})};
   const undo=()=>root.locator('[aria-keyshortcuts="Control+Z Meta+Z"]').click();
   const cdp=await page.context().newCDPSession(page);
   async function pointer(type,x,y){
    if(phone)return cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y}]});
    if(type==='End')return page.mouse.up();
    await page.mouse.move(x,y);
    if(type==='Start')await page.mouse.down();
   }
   const results={device};
   await open('aurora');
   await search.fill('inexistente_xyz');
   assert.ok(await root.locator('#studio-vary').isDisabled());
   await search.fill('lakeFrequency');
   assert.ok(await root.locator('#studio-vary').isEnabled());
   await edit('lakeFrequency','-180,123');
   await undo();assert.equal(await read('lakeFrequency'),180);
   await search.fill('curtainHeight');
   await edit('curtainHeight',2);
   await page.reload();await search.waitFor();
   await page.waitForFunction(()=>a.presetParams?.curtainHeight===2&&state.surface);
   assert.equal(await page.evaluate(()=>state.surface.gl.getUniform(state.surface.program,state.auroraTuningUniform)[1]),2);
   await search.fill('base das cortinas');
   const plane=root.locator('[data-color="Base das cortinas"] .cs-spectrum-color');
   await plane.scrollIntoViewIfNeeded();
   await shot('rgb');
   const r=await plane.boundingBox();
   const colors=[];
   for(const [i,x] of [.03,.4,.75].entries()){
    await pointer(i?'Move':'Start',r.x+x*r.width,r.y+8);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    colors.push(await page.evaluate(()=>[a.presetParams.auroraBaseR,a.presetParams.auroraBaseG,a.presetParams.auroraBaseB]));
   }
   await pointer('End');
   assert.equal(new Set(colors.map(v=>String(v))).size,3);
   assert.deepEqual(colors.map(c=>c.indexOf(Math.max(...c))),[0,1,2]);
   assert.equal(await read('auroraCrownR'),.3);
   await undo();assert.equal(await read('auroraBaseR'),.025);
   assert.equal(await read('curtainHeight'),2);
   results.aurora=colors;
   await open('shader-opal');
   const spectral=root.locator('.cs-body button[aria-label="Fundo espectral"]').first();
   await search.fill('anéis');
   await spectral.click();
   await box('uniform:ringSpeed').waitFor();
   await edit('uniform:ringSpeed','-2,75');await edit('uniform:ringDensity',102);
   await shot('opal');
   assert.equal(await read('uniform:opalSpectralGain'),1);
   await search.fill('');await spectral.click();
   await box('uniform:ringSpeed').waitFor({state:'detached'});
   await spectral.click();await box('uniform:ringSpeed').waitFor();
   assert.equal(await read('uniform:ringSpeed'),-2.75);
   await search.fill('halo');
   const xy=root.locator('[data-axes^="uniform:haloX"] .cs-xy-pad');
   await xy.scrollIntoViewIfNeeded();
   const pad=await xy.boundingBox();
   for(const [i,u] of [.25,.75].entries()){
    await pointer(i?'Move':'Start',pad.x+u*pad.width,pad.y+u*pad.height);
    await page.waitForFunction(i=>Math.sign(a.presetParams['uniform:haloX'])===(i?1:-1)&&Math.sign(a.presetParams['uniform:haloY'])===(i?-1:1),i);
    await shot('xy-'+i);
   }
   await pointer('End');
   await undo();assert.equal(await read('uniform:haloX'),.31);assert.equal(await read('uniform:haloY'),.21);
   results.opal=await read('uniform:ringDensity');
   await open('milkdrop-bouncing-balls-double-mindblob-neon');
   await search.fill('vortexQ16Gain');await edit('vortexQ16Gain',-145);
   assert.equal(await read('vortexQ18Gain'),25);assert.equal(await read('vortexGain'),1);
   await page.waitForFunction(()=>MilkDrop.liveControls.get(a.presetParams)?.frame?.puts_vortexQ16Gain===-145);
   results.vortex=await read('vortexQ16Gain');
   await open('motion-study-02');
   await search.fill('Arranjo');
   const selector=root.locator('[data-group="uniform:Arranjo"] .cs-sweep button');
   await selector.first().waitFor();
   await selector.first().scrollIntoViewIfNeeded();
   const seen=[];
   for(const n of [1,2,0,2]){
    const b=await selector.nth(n).boundingBox();
    await pointer(seen.length?'Move':'Start',b.x+b.width/2,b.y+b.height/2);
    await page.waitForFunction(n=>a.presetParams['uniform:Arranjo']===n,n,{timeout:1800});
    await shot('choice-'+n);
    seen.push(await read('uniform:Arranjo'));
   }
   await pointer('End');
   assert.deepEqual(seen,[1,2,0,2]);assert.equal(await read('uniform:Arranjo'),2);
   await undo();assert.equal(await read('uniform:Arranjo'),0);
   results.selector=seen;
   await open('asas-de-luz');
   await search.fill('animationSpan');await edit('animationSpan',.25);
   await search.fill('wingStrands');
   await page.waitForFunction(()=>state.stage.time>13);
   await page.evaluate(()=>document.activeElement.blur());
   await page.evaluate(()=>{if(!avsPlayer.visualPaused)avsPlayer.toggle({smooth:false});});
   await page.waitForFunction(()=>avsPlayer.visualPaused&&!avsPlayer.pausing);
   const rail=box('wingStrands').locator('input[type=range]').first();
   await rail.scrollIntoViewIfNeeded();
   const rect=await rail.boundingBox();
   await page.evaluate(()=>{
    const target=document.createElement('canvas');target.width=160;target.height=90;
    const ctx=target.getContext('2d',{willReadFrequently:true}),present=a.presentWebGL;
    window.views={};
    a.presentWebGL=canvas=>{
     present(canvas);ctx.drawImage(canvas,0,0,160,90);
     const data=ctx.getImageData(0,0,160,90).data;
     views[state.stage.config.wingStrands]=data.reduce((sum,v,i)=>sum+(i%4===3?0:v),0);
    };
   });
   for(const [idx,n] of [2,40,160,96].entries()){
    const pos=await page.evaluate(n=>ControlScale.create(PresetDetails.fieldsFor('file:presets/asas-de-luz.js').find(f=>f.name==='wingStrands')).position(n),n);
    const x=rect.x+6+(rect.width-12)*pos;
    await pointer(idx?'Move':'Start',x,rect.y+rect.height*.5);
    await page.waitForFunction(n=>views[n]!=null,n,{timeout:2200}).catch(async e=>{
     throw Error(device+' wanted '+n+' got '+await read('wingStrands')+' views '+JSON.stringify(await page.evaluate(()=>views))+' '+e.message);
    });
    await shot('wing-'+n);
   }
   await pointer('End');
   assert.equal(await read('wingStrands'),96);
   results.wings=await page.evaluate(()=>views);
   assert.equal(new Set(Object.values(results.wings)).size,4);
   await undo();await page.waitForFunction(()=>state.stage.config.wingStrands===40);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify(results));
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
