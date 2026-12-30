// Run with the local server up: node tests/reprise-alignment-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const dir=process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'reprise-pulses-'));
const signals=require('./reprise-signals.cjs')(dir);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 const reports=[],errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},locale:'pt-BR',serviceWorkers:'block'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   localStorage.setItem('putsputs-analytics','no');
   // Observe actual canvas paths and texture bounds without overriding the player or rhythm analysis.
   for(const proto of [CanvasRenderingContext2D.prototype,OffscreenCanvasRenderingContext2D.prototype]){
   const tips=[],paths=new WeakMap();
   for(const key of ['moveTo','lineTo','closePath','drawImage']){
    const original=proto[key];
    proto[key]=function(...args){
     const result=original.apply(this,args);
     if(key==='moveTo')paths.set(this,[args]);
     if(key==='lineTo'&&paths.get(this)?.length<4)paths.get(this).push(args);
     if(key==='closePath'){
      const points=paths.get(this);
      if(points?.length===3){
       const [[x,y],[u,t],[px,py]]=points;
       if(y===t&&py>y&&Math.abs((x+u)/2-px)<.01)tips.push([px,py]);
       if(tips.length>80)tips.shift();
      }
     }
     if(key==='drawImage'&&args.length===9&&args[0]===state.reprise?.tempoImage){
      // Under sustained load the chart can display the original FFT rows
      // instead of the denser worker image. A partial strip is followed by
      // the detailed image and must not consume its marker coordinates.
      if(args[0]===state.reprise.tempoBase&&args[1]!==0)return result;
      const v=state.reprise,rows=v.doc.frame.rows;
      const [, , ,columns, ,left,top,width]=args;
      // Markers use the attack detector's native hop, independent of the denser display.
      const dt=RepriseProfile.H/v.profile.rate,duration=args[0]===v.tempoBase?
       v.doc.frame.end-rows[0].start:columns/v.spectrum.columns;
      const times=tips.splice(0).filter(([,y])=>top-y>0&&top-y<10).map(([x])=>rows[0].start+(x-left)*duration/width);
      window.lastChart={times,dt,height:args[0].height,end:v.beatTrace.playhead,bpm:v.tempoLock.fixed,linear:v.tempoLinear};
     }
     return result;
    };
   }
  } });
  await page.route('**/__putsputs__/audio',route=>route.abort());
  await page.goto('http://localhost:7777/?preset=reprise',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>state.reprise?.doc?.frame&&!visualTransition.active);
  await page.evaluate(()=>{document.getElementById('watch-script').checked=false;});
  const press=id=>page.locator('.reprise-access [data-action="'+id+'"]').press('Enter');
  for(const signal of signals){
   await page.setInputFiles('#upload',path.resolve(dir,signal.file));
   await page.waitForFunction(()=>state.reprise?.url?.startsWith('blob:')&&state.reprise.profile?.complete&&avsPlayer.playbackTime<5);
   await press('chapter4');
   await page.waitForFunction(()=>state.reprise.doc?.scene===4&&avsPlayer.isPlaying&&avsPlayer.playbackTime>.8);
   for(const linear of [false,true]){
    await press('tempoScale'+Number(linear));
    await page.waitForFunction(l=>state.reprise.tempoLinear===l&&state.reprise.tempoImage?.height>=RepriseProfile.spectrumRows,linear);
    // An onset and its rounded FFT column must be on the same side of
    // the five-second crop. Wait for a frame with both edges between beats.
    const sample=await page.waitForFunction(({linear,onsets})=>{
     const c=window.lastChart;
     return c?.linear===linear&&c.end>(linear?15:13)&&c.end<17&&Math.abs(c.end-avsPlayer.playbackTime)<.2&&
      onsets.every(t=>Math.min(Math.abs(c.end-4.95-t),Math.abs(c.end-.12-t))>c.dt/2+1e-6)&&c;
    },{linear,onsets:signal.onsets});
    // Keep this exact frame even if the next one crosses the crop edge.
    const chart=await sample.jsonValue();
    await sample.dispose();
    const {end,times,dt,bpm}=chart;
    const visible=t=>t>end-4.95&&t<end-.12;
    const expected=signal.onsets.filter(visible),actual=times.filter(visible);
    const tolerance=dt/2+1e-6;
    const missing=expected.filter(t=>!actual.some(a=>Math.abs(t-a)<=tolerance));
    const offsets=actual.map(a=>1000*(a-signal.onsets.reduce((x,y)=>Math.abs(a-x)<Math.abs(a-y)?x:y)));
    const maxMs=offsets.length?Math.max(...offsets.map(Math.abs)):null;
    const pass=expected.length===actual.length&&!missing.length&&Math.abs(bpm-signal.bpm)<2;
    const result={file:signal.file,linear,height:chart.height,bpm,expected:expected.length,actual:actual.length,maxMs,toleranceMs:tolerance*1000,pass};
    reports.push({...result,expectedTimes:expected,triangleTimes:actual,offsetsMs:offsets});
    console.log(JSON.stringify(result));
    // Let Chrome encode the canvas off the display path. A synchronous
    // screenshot between the two scales can stall the rhythm clock.
    const png=await page.evaluate(()=>new Promise(resolve=>shaderHost.canvas.toBlob(blob=>{
     const reader=new FileReader();
     reader.onload=()=>resolve(reader.result.split(',')[1]);
     reader.readAsDataURL(blob);
    })));
    fs.writeFileSync(path.join(dir,signal.file+'-'+(linear?'linear':'log')+'.png'),Buffer.from(png,'base64'));
   }
  }
 }finally{
  fs.writeFileSync(path.join(dir,'resultado.json'),JSON.stringify({errors,reports},null,2));
  await browser.close();
 }
 if(errors.length)console.error(errors.slice(0,3));
 if(errors.length||reports.some(r=>!r.pass))process.exitCode=1;
})();
