// Run with ./dev.sh active. Exercise the palette on both rendering paths.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
const zen='?preset=zen-string-spiral&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&zen-model=2048';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:640},locale:'pt-BR',reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
  const ready=key=>page.waitForFunction(key=>typeof drawCode==='function'&&drawCode.analyticsPreset===key&&
    a.presetParams&&(!state.stageShader?.offscreen||state.stageShader.completed>=2),key);
  const sheet='file:presets/zen-string-spiral.frag';
  await page.goto(url+zen+'&controls=1');
  await ready(sheet);
  assert.equal(await page.inputValue('#stage-palette'),'original');
  await page.locator('#cs-welcome button').first().click();
  await page.locator('[data-tab=palette]').click();
  await page.locator('[data-option=dynamic]').click();
  assert.equal(await page.inputValue('#stage-palette'),'dynamic');
  const link=new URL(page.url());
  for(const [key,val] of new URLSearchParams(zen))assert.equal(link.searchParams.get(key),val);
  assert.equal(link.searchParams.get('stage-palette'),'dynamic');
  await page.evaluate(()=>localStorage.removeItem('avs-stage-look-v1'));
  await page.reload();await ready(sheet);
  assert.equal(await page.evaluate(()=>a.presetParams.dynamicColor),true);
  assert.equal(new URL(page.url()).searchParams.get('stage-palette'),'dynamic');
  assert.equal(await page.evaluate(()=>PresetSettings.model),2048);
  const load=async key=>{
   await page.evaluate(key=>{presetLibrary.load(key)},key);
   await ready(key);
   await page.waitForFunction(()=>!visualTransition.active);
   const error=await page.textContent('#error');
   assert.equal(error,'',key+': '+error);
  };
  await load('file:presets/shader-opal.frag');
  assert.equal(await page.inputValue('#stage-palette'),'original');
  assert.equal(await page.locator('[data-palette=dynamic]').getAttribute('hidden'),'');
  assert(!new URL(page.url()).searchParams.has('stage-palette'));
  await load(sheet);
  assert.equal(await page.inputValue('#stage-palette'),'dynamic');
  assert.equal(new URL(page.url()).searchParams.get('stage-palette'),'dynamic');
  // Cool washes predominate, with occasional warm brush strokes.
  const ink=await page.evaluate(async()=>{
   const shader=ShaderStudio.compile(await presetLibrary.getCode('file:presets/zen-string-spiral.frag'));
   const canvas=document.createElement('canvas');
   const width=canvas.width=360,height=canvas.height=210;
   const drawingContext=canvas.getContext('2d',{willReadFrequently:true});
   const draw=(i,dt,dynamicColor)=>{
    shader.draw({width,height,drawingContext},{time:i/30,dt,analysisDt:dt,shaderScale:1,seed:1337,
      bass:.5,mid:.3,treble:.12,rhythm:{},spectrum:new Float32Array(512).fill(.18),presetParams:{model:2048,dynamicColor}});
    return drawingContext.getImageData(0,0,width,height).data;
   };
   try{
    for(let i=0;i<60;i++)draw(i,1/30,true);
    const first=draw(60,0,true),gray=draw(60,0,false),again=draw(60,0,true);
    let cool=0,warm=0,other=0;
    for(let i=0;i<first.length;i+=4){
     const r=first[i],g=first[i+1],b=first[i+2];
     if(Math.max(r,g,b)-Math.min(r,g,b)<=45)continue;
     if(b>r+30)cool++;
     else if(r>b+30)warm++;
     else other++;
    }
    return {cool,warm,other,gray:gray.every((v,i)=>i%4>1||Math.abs(v-gray[i+1])<=1),stable:first.every((v,i)=>Math.abs(v-again[i])<=1)};
   }finally{shader.dispose();}
  });
  assert(ink.gray&&ink.stable&&ink.cool>ink.warm&&ink.warm>50&&ink.other<.05*ink.cool,JSON.stringify(ink));
  console.log('Palette, compatibility, link and dry ink passed',ink);
  // A translucent bend must have one coat of ink on both sides of the
  // centreline. Individual rectangles leave white slits and dark overlaps.
  const bend=await page.evaluate(()=>{
   const paper=document.createElement('canvas');
   paper.width=paper.height=240;
   const ctx=paper.getContext('2d');
   ctx.fillStyle='white';ctx.fillRect(0,0,240,240);
   const sweep=inkBrushSweep(120,120,0,.5);
   const point=t=>[80*Math.cos(t),80*Math.sin(t)];
   const step=Math.PI/16;
   for(let i=0;i<16;i++){
    const a=point(i*step),b=point((i+1)*step);
    const strand=sweep.segment(a,b,a,b,point((i+2)*step),1);
    strand(0,48,'black');
   }
   sweep.draw(ctx);
   const pixels=ctx.getImageData(0,0,240,240).data;
   const tones=[];
   for(let y=130;y<230;y++)for(let x=10;x<230;x++){
    if(Math.abs(Math.hypot(x-120,y-120)-80)<16)tones.push(pixels[(y*240+x)*4]);
   }
   return [Math.min(...tones),Math.max(...tones)];
  });
  assert(bend[0]>=126&&bend[1]<=129,'Uneven ink through a turn: '+bend);
  // Change registers abruptly on a curved path. The ink should widen
  // and narrow continuously, with no vertical cut where the tool changed.
  const widths=await page.evaluate(()=>{
   const paper=document.createElement('canvas');
   paper.width=400;paper.height=160;
   const ctx=paper.getContext('2d'),sweep=inkBrushSweep(0,80,0,1);
   const point=x=>[x,18*Math.sin(x/64)];
   for(let x=0;x<400;x+=8){
    const wide=x>=64&&x<224;
    const a=point(x),b=point(x+8);
    const strand=sweep.segment(a,b,a,b,point(x+16),1,wide?0:2,wide?80:10);
    strand(0,wide?80:10,'black',true);
   }
   sweep.draw(ctx);
   const pixels=ctx.getImageData(0,0,400,160).data;
   return Array.from({length:380},(_,x)=>{
    let width=0;
    for(let y=0;y<160;y++)width+=pixels[(y*400+x+10)*4+3]/255;
    return width;
   });
  });
  assert(Math.min(...widths)>8&&Math.max(...widths)>75&&widths.at(-1)<14);
  assert(widths.every((w,i)=>!i||Math.abs(w-widths[i-1])<3),'Sudden change in brush width');
  const presets=path.join(__dirname,'../presets');
  const candidates=fs.readdirSync(presets).filter(name=>/\.(frag|js)$/.test(name)&&
   /@element-color\b|\ba\.elementHue\b/.test(fs.readFileSync(path.join(presets,name),'utf8')));
  const keys=await page.evaluate(()=>presetLibrary.entries().map(e=>e.value));
  const supported=[...new Set(candidates.map(name=>'file:presets/'+(name==='shader-tunnel.js'?'shader-aperture-run.js':name)))].filter(k=>keys.includes(k));
  for(const key of supported){
   try{
    await load(key);
    await page.waitForFunction(()=>a.presetParams.dynamicColor===true);
    assert.equal(new URL(page.url()).searchParams.get('stage-palette'),'dynamic',key);
   }catch(err){throw Error(key+' '+err.message+' '+(await page.textContent('#error'))+' '+errors.join(', '));}
  }
  assert.deepEqual(errors,[]);
  console.log(supported.length+' compatible visuals loaded in Chrome');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
