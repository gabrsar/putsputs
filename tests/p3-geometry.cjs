// Compare the resident geometry worker with the synchronous preset host.
// Run from the repository as: node tests/p3-geometry.cjs
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/';

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--mute-audio','--enable-gpu']});
  try {
    const page = await browser.newPage({viewport:{width:960,height:540}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack));
    await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
    await page.goto(url+'?preset=terrain-history');
    await page.waitForFunction(() => typeof state !== 'undefined' && state.geometry?.completed > 3);
    const results = await page.evaluate(async () => {
      sketch.noLoop();
      const width=640, height=360;
      function surface() {
        const canvas=document.createElement('canvas');
        canvas.width=width; canvas.height=height;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        return {host:{width,height,drawingContext:ctx},ctx,
          pixels:()=>ctx.getImageData(0,0,width,height).data};
      }
      const workerSurface=surface(), localSurface=surface();
      const groups=Array.from({length:12},(_,i)=>({
        low:25*1.6**i, high:25*1.6**(i+1), enabled:true,
        db:-43+i, level:.28+.02*i
      }));
      const magnitude=Float32Array.from({length:2048},(_,i)=>.001+.004*(.5+.5*Math.sin(i*.19)));
      const waveform=Float32Array.from({length:2048},(_,i)=>.18*Math.sin(i*.023));
      const signal={
        dt:1/60, analysisDt:1/60, seed:1337, groups,
        visualLevel:db=>Math.max(0,Math.min(1,(db+60)/60)),
        detailMagnitude:magnitude, detailBinHz:48000/4096, waveform,
        rhythm:{energy:.42, onset:0, beatPulse:0}, music:{energy:.42,spectralCenter:.53},
        stereo:{available:false}, input:{crestDb:6}, shaderTier:3,
        shaderScale:1, renderScale:1, pixelDensity:1,
        drawFinishedShader:window.drawFinishedShader, temporalBloom:false, showHUD:false
      };
      // Each entry is one submitted frame. Include model changes and both
      // pointer and keyboard input, using independent state for each preset.
      const cases=[
        {name:'wireframe-peaks', models:[0,4,8,16,32,64,128,256,512,1024,2048,2048|64|256,0]},
        {name:'shader-aperture-run', models:[240,240|1,240|2,240|4,240|8,2048,2048|240|2,0,240]}
      ];
      const rows=[];
      for(const {name,models} of cases) {
        const key='file:presets/'+name+'.js';
        const code=await presetLibrary.getCode(key);
        const draw=new Function('p','a','s',code), localState={};
        GeometryStage.remember(key,code);
        if(GeometryStage.create(key,code+'\n// edited',draw,{}))
          throw Error('Edited code unexpectedly routed to worker');
        const feed=GeometryStage.create(key,code,draw,{width,height,time:0,seed:1337,visualHistory:[]});
        const worker=await StageRenderer.compile(code,{geometry:feed});
        if(!worker?.offscreen) throw Error('Worker unavailable for '+name);
        try {
          let previous;
          for(let i=0;i<=models.length;i++) {
            // draw() presents the previous worker bitmap while submitting the
            // current frame. Drain the final bitmap with an extra submission.
            const pressed=i===3?'ArrowRight':i===5?'ArrowUp':i===8?'ArrowLeft':'';
            const input={...signal,time:i/60,analysisTime:i/60,
              presetParams:{model:models[i]??0},
              mouse:{inside:true,ny:i%2?.24:.76,clicked:i===4},
              keyboard:{pressed:key=>key.toLowerCase()===pressed.toLowerCase(),down:key=>key==='KeyF'&&i===6}};
            if(i>0) {
              const limit=performance.now()+15000;
              while(worker.offscreen && worker.completed<i && performance.now()<limit)
                await new Promise(requestAnimationFrame);
              if(!worker.offscreen || worker.completed!==i)
                throw Error('Missing worker frame '+name+' '+i);
            }
            workerSurface.ctx.clearRect(0,0,width,height);
            worker.draw(workerSurface.host,input);
            if(previous) {
              const pixels=workerSurface.pixels();
              let delta=0;
              for(let j=0;j<pixels.length;j++) delta+=Math.abs(pixels[j]-previous.pixels[j]);
              rows.push({name,frame:i-1,model:previous.model,mae:delta/(width*height*3)});
            }
            if(i===models.length) break;
            localSurface.ctx.clearRect(0,0,width,height);
            localSurface.ctx.save();
            try { draw(localSurface.host,input,localState); }
            finally { localSurface.ctx.restore(); }
            previous={model:models[i],pixels:localSurface.pixels()};
          }
        } finally {
          worker.dispose();
          localState.dispose?.();
        }
      }
      sketch.loop();
      return rows;
    });
    console.table(results);
    for(const row of results) assert.ok(row.mae<1,JSON.stringify(row));
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
