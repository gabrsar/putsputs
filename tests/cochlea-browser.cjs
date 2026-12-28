// ./dev.sh && node tests/cochlea-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/?preset=science-cochlea-3d&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
  try{
    const page=await browser.newPage({viewport:{width:1120,height:630}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/WebGL: (INVALID|OUT_OF_MEMORY)/.test(m.text()))errors.push(m.text());});
    await page.context().addCookies([{url,name:'putsputs-intro-v1',value:'done'}]);
    await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>typeof state!=='undefined'&&state.gl&&state.clock>.5&&!visualTransition.active);
    await page.evaluate(()=>avsPlayer.toggle({smooth:false}));
    await page.waitForFunction(()=>avsPlayer.visualPaused&&!avsPlayer.pausing);
    const now=()=>page.evaluate(()=>[state.clock,state.phase,state.spin]);
    const paused=await now();
    await page.waitForTimeout(180);
    assert.deepEqual(await now(),paused);
    await page.evaluate(()=>avsPlayer.toggle({smooth:false}));
    await page.waitForFunction(t=>state.clock>t,paused[0]);
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>state.gl.canvas.height>state.gl.canvas.width);
    await page.setViewportSize({width:1280,height:540});
    await page.waitForFunction(()=>state.gl.canvas.width>2*state.gl.canvas.height);
    assert.equal(await page.textContent('#error'),'');
    assert.equal(await page.locator('#stage .direct-webgl-overlay').count(),0);
    const result=await page.evaluate(async()=>{
      const draw=new Function('p','a','s',await presetLibrary.getCode('file:presets/science-cochlea-3d.js'));
      const s={},p={width:320,height:180,drawingContext:{clearRect(){}}};
      const frame={dt:.05,analysisDt:.05,shaderScale:1,seed:1337,time:0,level:.22,binHz:48000/2048,
        spectrum:new Float32Array(1024),presetParams:{cochleaHistory:.2},directWebGL:true,presentWebGL(){},
        rhythm:{bpm:120,confidence:.88,onset:0}};
      function step(n,onset=0){
        frame.rhythm.onset=onset;
        for(let i=0;i<n;i++){frame.time+=frame.dt;draw(p,frame,s);}
      }
      try{
        frame.spectrum[3]=.86;step(1,.8);
        const bins=s.frequency.length;
        function peak(row){return row.indexOf(Math.max(...row));}
        const bass=peak(s.data.subarray(0,bins)),attack=s.data[bass];
        frame.spectrum.fill(0);frame.spectrum[569]=.98;step(3,.8);
        const treble=peak(s.data.subarray(0,bins));
        const captured=s.history[bass];
        // Change quality on a frozen frame. This tone falls between the
        // vertices of the low quality mesh, but must remain visible.
        const saved=s.data.slice(),phase=s.phase;
        frame.dt=frame.analysisDt=0;
        let preserved=treble%4!==0;
        for(const tier of [0,1,2,3]){
          frame.shaderTier=tier;
          step(1,.8);
          const stride=tier===0?4:2;
          if(tier<2)preserved&&=s.coarse[treble-treble%stride]>=saved[treble];
          preserved&&=s.phase===phase&&s.data.every((v,i)=>v===saved[i]);
        }
        frame.analysisDt=frame.dt=.05;
        frame.dt=.1;step(4,.8);
        const recorded=s.history[bins+bass];
        step(112,.8);
        const held=s.shot===0&&s.waves[0]===2;
        const visits=[s.shot];
        for(let i=0;i<76;i++){
          step(9);step(1,.91);
          if(s.shot!==visits.at(-1))visits.push(s.shot);
        }
        frame.level=0;
        step(145);
        const quiet=Math.max(...s.data)<.001;
        // The base mesh should still reach every corner when history empties.
        const gl=s.gl,pixels=new Uint8Array(32*24*4);
        const lit=[];
        for(const x of [0,p.width-32])for(const y of [0,p.height-24]){
          gl.readPixels(x,y,32,24,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          let count=0;
          for(let k=0;k<pixels.length;k+=4)if(Math.max(pixels[k],pixels[k+1],pixels[k+2])>16)count++;
          lit.push(count);
        }
        frame.level=.22;
        frame.spectrum=new Float32Array(2048);
        frame.binHz=48000/4096;
        frame.spectrum[1138]=.98;
        step(4);
        const remapped=peak(s.data.subarray(0,bins));
        preserved&&=Math.abs(remapped-treble)<=1;
        frame.presetParams.cochleaOrbit=0;
        const spin=s.spin;
        step(8,.86);
        const fixed=s.spin===spin;
        frame.reducedMotion=true;
        const time=s.clock;
        step(10);step(1,.9);
        const calm=s.clock===time&&s.spin===spin&&s.waves.every((x,i)=>i%2===0||x===0);
        return {preserved,bass:bass/bins,treble:treble/bins,attack,captured,recorded,held,visits,quiet,lit,fixed,calm,error:s.gl.getError()};
      }finally{s.dispose?.();}
    });
    assert.ok(result.bass<.25&&result.treble>.9);
    assert.ok(result.attack>.4&&result.attack<.6,'a 50 ms attack should only partially lift the crest');
    assert.equal(result.captured,result.attack);
    assert.equal(result.recorded,result.captured);
    assert.deepEqual(result.visits.slice(0,5),[0,1,2,3,0]);
    for(const k of ['preserved','held','fixed','quiet','calm'])assert.ok(result[k],k);
    assert.ok(result.lit.every(n=>n>30),JSON.stringify(result.lit));
    assert.equal(result.error,0);
    assert.deepEqual(errors,[]);
    console.log('Cóclea 3D passed audio, history, camera, pause, ground coverage and resize checks.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
