// ./dev.sh && node tests/instrumentos-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--autoplay-policy=no-user-gesture-required']});
 try{
  const p=await browser.newPage({viewport:{width:1200,height:780},reducedMotion:'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  const base='http://localhost:7777/';
  await p.goto(base+'tests/vfd.html');
  await p.addScriptTag({url:'/instrumentos/resposta.js'});
  await p.addScriptTag({url:'/stereo-analysis.js'});
  const latency=await p.evaluate(async()=>{
   // Excitação interna sem saída acústica. Mede até a leitura, sem GPU.
   const ctx=new AudioContext({sampleRate:48000}),meter=new StereoAnalysis(ctx);
   const src=ctx.createOscillator(),amp=ctx.createGain(),mute=ctx.createGain();
   src.frequency.value=1000;mute.gain.value=0;
   src.connect(amp).connect(mute).connect(ctx.destination);meter.connect(amp);
   amp.gain.value=0;src.start();await ctx.resume();
   const results=[];
   for(let i=0;i<10;i++){
    const t=ctx.currentTime+.051+i*.001;
    amp.gain.setValueAtTime(Math.SQRT2*.35,t).setValueAtTime(0,t+.38);
    const tick=PutsVFD.bancada();
    let last=ctx.currentTime,studio,analog;
    let first,full;
    while(ctx.currentTime<t+.43){
     await new Promise(requestAnimationFrame);
     const value=meter.read().left.rms, ms=Math.round(1000*(ctx.currentTime-t));
     const dt=ctx.currentTime-last;last=ctx.currentTime;
     if(dt>0){
      const [s,a]=tick(value/.35,Math.min(dt,.08));
      if(s>=.99)studio??=ms;
      if(a>=.99)analog??=ms;
     }
     if(value>.0001)first??=ms;
     if(value>.35*.99)full??=ms;
    }
    results.push([first,full,studio,analog]);
   }
   await ctx.close();return results;
  });
  console.log('RMS L, 1 kHz, 48 kHz [primeiro, 99%, 99% Studio, 99% Analog] ms',JSON.stringify(latency));
  assert.ok(latency.filter(([a,b])=>a!=null&&b!=null&&b>=a).length>=8);
  const error=await p.evaluate(async()=>{
   const V=window.PutsVFD,draw=new Function('p','a','s',await (await fetch('/presets/analog-rhythm.js')).text());
   const state={preparing:true},view={width:96,height:54},info={analysisDt:1/60,directWebGL:true,presentWebGL(){},presetParams:{still:1,shot:1}};
   draw(view,info,state);state.preparing=false;
   const {gl,program}=state.linked,needle=gl.getUniformLocation(program,'needle');
   const tick=V.bancada();let max=0;
   for(const hz of [60,120,30]){
    for(let i=0;i<1.4*hz;i++){
     info.analysisDt=1/hz;info.level=i<.6*hz?V.referenceLevel:0;
     draw(view,info,state);
     const model=tick(info.level/V.referenceLevel,info.analysisDt);
     max=Math.max(max,Math.abs((gl.getUniform(program,needle)[0]+.9)/1.35-model[1]));
    }
   }
   if(gl.getError())throw Error('Erro WebGL');
   return max;
  });
  assert.ok(error<1e-6);console.log('Erro máximo Analog Rhythm',error);
  await p.goto(base+'instrumentos/#vu');
  await p.locator('#scrub').evaluate(x=>{x.value=300;x.dispatchEvent(new Event('input'))});
  assert.equal(await p.locator('.legend b').last().textContent(),'99,0%');
  await p.selectOption('#duration','50');
  await p.locator('#scrub').evaluate(x=>{x.value=100;x.dispatchEvent(new Event('input'))});
  assert.equal(await p.locator('.legend b').last().textContent(),'27,7%');
  await p.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await p.goto(base+'instrumentos/#placa');
  await p.waitForFunction(()=>typeof state!=='undefined'&&state.fenolite?.model===0);
  assert.equal(await p.inputValue('#preset'),'file:presets/vfd.js');
  assert.deepEqual(errors,[]);console.log('Comparação de VU e atalho ao preset Fenolite OK');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
