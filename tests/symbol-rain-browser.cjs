// Run against ./dev.sh. Inject FFT bins directly, without audio playback.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
  try{
    const page=await browser.newPage();
    await page.goto('http://localhost:7777/tests/shader-render.html?preset=motion-study-09&width=320&height=180&times=0&fps=30&seed=1337');
    await page.addScriptTag({url:'/shader-finish.js'});
    const {frames,centers,hdr,entries}=await page.evaluate(async()=>{
      const source=await (await fetch('../presets/motion-study-09.frag')).text();
      const shader=ShaderStudio.compile(source,{stage:true});
      await document.fonts.ready;
      const canvas=document.createElement('canvas');
      const width=canvas.width=960,height=canvas.height=540;
      const drawingContext=canvas.getContext('2d',{willReadFrequently:true});
      const spectrum=new Float32Array(1024);
      let hdr=false;
      function drawFinishedShader(surface,w,h,a,name){
        window.drawFinishedShader(surface,w,h,a,name);
        hdr||=name==='shader-symbol-rain'&&!!surface.pool?.lens;
      }
      // Sample at 10 Hz to follow the slower drops through the entire trail exit.
      const frames=[],dt=1/10;
      for(let i=0;i<=96;i++){
        // A short, quiet bass hit and a sustained, strong high note.
        spectrum[2]=i===1 ? .28 : 0;
        spectrum[500]=((i>=1&&i<88)||i>=94) ? .98 : 0;
        shader.draw({width,height,drawingContext},{time:i*dt,dt,analysisDt:dt,
          shaderScale:1,shaderTier:3,drawFinishedShader,seed:1337,rhythm:{},binHz:24000/1024,spectrum},true);
        if(![0,16,31,57,58,59,60,61,62,87,96].includes(i))continue;
        const pixels=drawingContext.getImageData(0,0,width,height).data;
        const bounds=[height,-1,height,-1];
        for(let k=1;k<pixels.length;k+=4)if(pixels[k]>30){
          const y=Math.floor(k/(4*width)),side=k%(4*width)<2*width?0:2;
          bounds[side]=Math.min(bounds[side],y);
          bounds[side+1]=Math.max(bounds[side+1],y);
        }
        frames.push(bounds);
      }
      // Measure jitter in lane coordinates with projection disabled.
      shader.set(shader.sliders.find(s=>s.name==='Zoom'),1);
      shader.set(shader.sliders.find(s=>s.name==='Perspectiva'),0);
      // Repeated isolated hits at bin 11 (lane 10, center x=252, pitch 24).
      const centers=[];
      // Leave enough time between isolated hits for the previous trail to clear.
      let time=10;
      for(let hit=0;hit<12;hit++){
        time+=8;
        spectrum.fill(0);
        for(const step of [0,.1,.2]){
          spectrum[11]=step===.1 ? .95 : 0;
          shader.draw({width,height,drawingContext},{time:time+step,dt,analysisDt:dt,
            shaderScale:1,shaderTier:3,drawFinishedShader,seed:1337,rhythm:{},binHz:24000/1024,spectrum},true);
        }
        const pixels=drawingContext.getImageData(0,0,width,height).data;
        let left=width,right=-1;
        for(let k=1;k<pixels.length;k+=4)if(pixels[k]>30){
          const x=Math.floor(k/4)%width;
          left=Math.min(left,x);right=Math.max(right,x);
        }
        centers.push((left+right+1)/2);
      }
      // At maximum zoom even the halo must start outside the frame.
      shader.set(shader.sliders.find(s=>s.name==='Zoom'),1.3);
      const entries=[];
      for(let mode=0;mode<4;mode++){
        time+=8;
        shader.set(shader.sliders.find(s=>s.name==='Glifos'),mode);
        for(const step of [0,.1,.2]){
          spectrum.fill(step===.1 ? .95 : 0);
          shader.draw({width,height,drawingContext},{time:time+step,dt,analysisDt:dt,
            shaderScale:1,shaderTier:3,drawFinishedShader,seed:1337,rhythm:{},binHz:24000/1024,spectrum},true);
          if(step===0)continue;
          const pixels=drawingContext.getImageData(0,0,width,height).data;
          entries.push(pixels.some((v,i)=>i%4===1&&v>30));
        }
      }
      shader.dispose();
      return {frames,centers,hdr,entries};
    });
    assert.deepEqual(entries,[false,true,false,true,false,true,false,true]);
    assert.ok(hdr,'HDR lens was not active');
    const [silent,falling,fastTrail]=frames;
    const [held,retrigger]=frames.slice(-2);
    assert.deepEqual(silent,[540,-1,540,-1]);
    // At 1.5 seconds the strong hit should be halfway down the 540px frame.
    assert.ok(falling[1]>0&&falling[3]>falling[1]&&Math.abs(falling[3]-260)<15,falling.join(', '));
    assert.ok(fastTrail[2]>0&&fastTrail[3]===539&&fastTrail[1]<539);
    // Gaps between staggered glyphs can leave the bottom row dark for a frame.
    assert.ok(frames.slice(3,-2).some(([top,bottom,,right])=>top>0&&bottom===539&&right===-1));
    assert.deepEqual(held,silent);
    assert.ok(retrigger[1]===-1&&retrigger[3]>0);
    assert.ok(centers.every(x=>Math.abs(x-252)<=24),centers.join(', '));
    assert.ok(Math.max(...centers)-Math.min(...centers)>36);
    console.log('Symbol rain: HDR, jitter, frequency, velocity, trail exit and retrigger passed');
  }finally{await browser.close();}
})();
