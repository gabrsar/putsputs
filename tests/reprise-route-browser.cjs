// ./dev.sh && node tests/reprise-route-browser.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1';

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,locale:'pt-BR',serviceWorkers:'block'});
    const errors=[];
    p.setDefaultTimeout(12000);
    p.on('pageerror',e=>errors.push(e.message));
    // Another automated profile may be exercising a different preset on 7777.
    // Keep the real player and PCM path, isolate only cross-profile ownership.
    await p.route('**/__putsputs__/audio',r=>r.abort());
    await p.addInitScript(()=>{
      localStorage.setItem('putsputs-analytics','no');
      // Keep the adaptive renderer, but don't cover the mobile buttons with its toast.
      localStorage.setItem('putsputs-quality-notices','off');
      navigator.mediaDevices.getUserMedia=async()=>{
        const ac=new AudioContext(),osc=ac.createOscillator(),out=ac.createMediaStreamDestination();
        osc.frequency.value=125;osc.connect(out);osc.start();await ac.resume();
        return out.stream;
      };
    });
    const wait=fn=>p.waitForFunction(fn);
    const shot=async name=>{
      if(process.env.REPRISE_CAPTURES)await p.screenshot({path:path.join(process.env.REPRISE_CAPTURES,name+'.png')});
    };
    const position=async(id,u=.5)=>{
      await p.waitForFunction(id=>state.reprise?.actions.some(o=>o.id===id),id);
      return p.evaluate(({id,u})=>{
        const v=state.reprise,r=shaderHost.canvas.getBoundingClientRect(),o=v.actions.find(o=>o.id===id);
        return [r.left+(o.x+u*o.w)*r.width/v.width,r.top+(o.y+(id==='routePlot'?.88:.5)*o.h)*r.height/v.height];
      },{id,u});
    };
    const click=async(id,u=.5,touch=false)=>{
      const xy=await position(id,u);
      if(touch)await p.touchscreen.tap(...xy);
      else{await p.mouse.click(...xy);await p.mouse.move(2,120);}
    };
    const ready=()=>wait(()=>state.reprise?.route?.art&&state.reprise.profile.complete&&!visualTransition.active);
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await wait(()=>state.reprise?.profile?.complete&&!visualTransition.active);
    assert.equal(await p.evaluate(()=>state.reprise.page),'intro');
    await click('route');await ready();
    await wait(()=>state.reprise.route.split&&state.reprise.route.ride.sky);
    const firstWidth=await p.evaluate(()=>state.reprise.route.art.w);
    // Hovering even the playing section reveals the whole key without reflow or a pin.
    const keyVisible=()=>['Subida calma','Descida forte','Largura · graves','Traços · ataques','Posição']
      .every(word=>state.reprise.readout?.includes(RepriseInterface.t(word)));
    const keyHidden=()=>!state.reprise.readout?.includes(RepriseInterface.t('Traços · ataques'));
    const currentPoint=await position('routePlot',.04);
    await p.mouse.move(...currentPoint);await wait(keyVisible);
    assert.ok(await p.evaluate(()=>state.reprise.route.pin==null&&state.reprise.route.preview==null));
    assert.deepEqual(await position('routePlot',.04),currentPoint);
    await p.mouse.move(2,120);await wait(keyHidden);
    await click('routeRide');
    await wait(()=>!state.reprise.route.split&&!state.reprise.route.ride.sky);
    assert.ok(await p.evaluate(w=>state.reprise.route.art.w>w*1.8,firstWidth));
    await p.mouse.move(...await position('routePlot',.48));await wait(keyVisible);
    await p.mouse.move(2,120);await wait(keyHidden);
    await p.locator('.reprise-access [data-action="routeRide"]').press('Enter');
    await wait(()=>state.reprise.route.split&&state.reprise.route.ride.sky);
    await click('routePlot',.304);
    await wait(()=>state.reprise.route.pin!=null&&state.reprise.readout.includes('graves quase somem'));
    await shot('route-pin');
    await click('routePlay');
    await wait(()=>avsPlayer.isPlaying&&avsPlayer.playbackTime>17&&avsPlayer.playbackTime<20&&!state.reprise.route.pin);
    await p.evaluate(()=>avsPlayer.toggle());
    await wait(()=>avsPlayer.visualPaused);
    const time=await p.evaluate(()=>avsPlayer.playbackTime);
    await click('routePlot',.304);
    await wait(()=>state.reprise.route.pin!=null);
    const pin=await p.evaluate(()=>state.reprise.route.pin);
    const full=p.locator('.reprise-access [data-action="routeFull"]');
    const inRide=()=>wait(()=>{
      const v=state.reprise;
      return v.route.full&&!v.route.split&&v.route.ride.w===v.width&&v.route.ride.h===v.height&&
        !v.actions.some(o=>o.id==='routePlot'||o.id==='chapter1'||o.id==='routeRide');
    });
    await click('routeFull');await inRide();
    await wait(keyHidden);await shot('route-full');
    await p.keyboard.press('Escape');
    await wait(()=>!state.reprise.route.full&&state.reprise.route.split);
    await full.press('Enter');await inRide();
    await full.press('Escape');
    await wait(()=>!state.reprise.route.full&&state.reprise.route.split);
    assert.equal(await p.evaluate(()=>state.reprise.route.pin),pin);
    assert.equal(await p.evaluate(()=>avsPlayer.playbackTime),time);
    const next=await p.evaluate(()=>{
      const {model,index}=state.reprise.route,p=model.parts[index+1];
      return (p.start+p.end)/2/model.end;
    });
    const follow=await position('routeFollow');
    await p.mouse.move(...await position('routePlot',next));
    await wait(()=>state.reprise.route.preview!=null&&state.reprise.readout.includes('Os graves voltam'));
    await wait(keyVisible);await shot('route-key');
    assert.deepEqual(await position('routeFollow'),follow,'the return control stays still');
    assert.equal(await p.evaluate(()=>state.reprise.route.pin),pin);
    assert.equal(await p.evaluate(()=>avsPlayer.playbackTime),time);
    await p.mouse.move(...follow);
    await wait(()=>state.reprise.route.preview==null&&state.reprise.readout.includes('graves quase somem'));
    await click('routeFollow');await wait(()=>state.reprise.route.pin==null);
    assert.ok(await p.evaluate(()=>!state.reprise.actions.some(a=>a.id==='routeBack'||a.id==='routeNext')));
    await p.evaluate(()=>{avsPlayer.sequenceTrack.currentTime=31;});
    await wait(()=>state.reprise.readout.includes('De volta com força'));
    await shot('route-peak');
    const plot=p.locator('.reprise-access [data-action="routePlot"]');
    await plot.press('ArrowLeft');
    await wait(()=>state.reprise.route.preview!=null&&state.reprise.readout.includes('Mais espaço'));
    await wait(keyVisible);
    assert.equal(await p.evaluate(()=>state.reprise.route.pin??null),null);
    await plot.press('Escape');await wait(()=>state.reprise.route.preview==null);
    await plot.press('ArrowLeft');
    await wait(()=>state.reprise.route.preview!=null);
    await plot.press('Enter');
    await wait(()=>state.reprise.route.pin!=null&&state.reprise.readout.includes('Mais espaço'));
    await plot.press('ArrowLeft');
    await wait(()=>state.reprise.route.preview!=null);
    await plot.press('Escape');await wait(()=>state.reprise.route.preview==null&&state.reprise.route.pin!=null);
    await plot.press('Escape');await wait(()=>state.reprise.route.pin==null);
    await click('routePlay');await wait(()=>avsPlayer.isPlaying);
    // Let Chrome decode through the end. Seeking into the final FLAC block
    // can fail in the media demuxer before the natural loop is reached.
    await p.evaluate(()=>{avsPlayer.sequenceTrack.currentTime=57;});
    await wait(()=>avsPlayer.playbackTime>57&&state.reprise.route?.index===state.reprise.route?.model.parts.length-1);
    await click('routePlot',.304);
    await wait(()=>state.reprise.route.pin!=null);
    const loopPin=await p.evaluate(()=>state.reprise.route.pin);
    await wait(()=>avsPlayer.playbackTime<2&&state.reprise.route.ride.build===2.3);
    assert.equal(await p.evaluate(()=>state.reprise.route.pin),loopPin);
    await click('routeFollow');await wait(()=>state.reprise.route.pin==null&&state.reprise.route.index===0);
    await p.evaluate(()=>{window.previousMap=state.reprise.route.art;});
    await click('chapter1');await wait(()=>state.reprise.page==='anatomy'&&!state.reprise.route);
    await click('route');await ready();
    assert.ok(await p.evaluate(()=>state.reprise.route.art===window.previousMap),'returning reuses the decoded map');
    await p.setViewportSize({width:390,height:844});
    await wait(()=>state.reprise.width===390);
    await click('routePlot',.305,true);
    await wait(()=>state.reprise.route.pin!=null&&state.reprise.readout.includes('graves quase somem'));
    await wait(()=>state.reprise.route.split);
    await wait(keyVisible);await shot('route-phone');
    assert.ok(await p.evaluate(()=>{
      const v=state.reprise,a=v.actions.find(o=>o.id==='routePlot');
      return v.route.split&&a.w>v.width*.8&&a.y>v.height*.42;
    }));
    await click('routeRide',.5,true);
    await wait(()=>!state.reprise.route.split&&state.reprise.route.pin!=null);
    await click('routeFull',.5,true);await inRide();
    await shot('route-full-phone');
    await click('routeFull',.5,true);
    await wait(()=>!state.reprise.route.full&&!state.reprise.route.split&&state.reprise.route.pin!=null);
    await click('routeRide',.5,true);
    await wait(()=>state.reprise.route.split&&state.reprise.route.pin!=null);
    const plotBounds=()=>p.evaluate(()=>{
      const {y,h}=state.reprise.actions.find(o=>o.id==='routePlot');
      return [y,h];
    });
    const bounds=await plotBounds();
    const session=await p.context().newCDPSession(p);
    const startPoint=await position('routePlot',.304),endPoint=await position('routePlot',next);
    const touch=async(type,xy)=>session.send('Input.dispatchTouchEvent',{
      type,touchPoints:xy?[{x:xy[0],y:xy[1]}]:[],
    });
    const mobilePin=await p.evaluate(()=>state.reprise.route.pin);
    await touch('touchStart',startPoint);
    await touch('touchMove',endPoint);
    await wait(()=>state.reprise.route.preview!=null&&state.reprise.readout.includes('Os graves voltam'));
    assert.deepEqual(await plotBounds(),bounds,'the ribbon stays still when a caption wraps');
    await touch('touchEnd');
    await wait(()=>state.reprise.route.preview==null&&state.reprise.readout.includes('graves quase somem'));
    assert.equal(await p.evaluate(()=>state.reprise.route.pin),mobilePin);
    const legend=p.locator('.reprise-access [data-action="routeLegend"]');
    await legend.press('Enter');
    await wait(()=>state.reprise.route.legend===1&&document.querySelector('.reprise-access [data-action="routeLegend"]')?.textContent.includes('ataques'));
    for(const lang of ['en','zh-CN','hi','ar','es','pt-BR']){
      await p.evaluate(lang=>{
        const el=document.querySelector('#language-select');
        el.value=lang;el.dispatchEvent(new Event('change'));
      },lang);
      await p.waitForFunction(l=>state.reprise.language===l,lang);
      assert.ok(await p.evaluate(l=>{
        const v=state.reprise,o=v.actions.filter(o=>o.id!=='routePlot');
        return v.language===l&&o.every(a=>a.x>=0&&a.x+a.w<v.width+1&&a.y>=0&&a.y+a.h<=v.height+1)&&
          v.guide.targets.some(t=>t.id==='route')&&
          (l==='pt-BR'||!v.readout.includes('graves quase somem')&&RepriseInterface.t('Ouvir trecho')!=='Ouvir trecho');
      },lang),lang);
      if(lang==='ar')await shot('route-ar');
    }
    await click('routeFollow',.5,true);
    await wait(()=>state.reprise.route.pin==null);
    await p.setViewportSize({width:1280,height:720});
    await p.evaluate(()=>avsPlayer.selectExample('pulso-v11',0));
    await wait(()=>state.reprise?.profile?.complete&&state.reprise.route?.model.end>75);
    await shot('route-other');
    await p.setInputFiles('#upload',path.resolve(__dirname,'../assets/audio/neon-128.wav'));
    await wait(()=>avsPlayer.audioKind==='local'&&state.reprise.profile?.complete&&state.reprise.route?.model.end<61);
    await click('routePlot',.72);await wait(()=>state.reprise.route.pin!=null);
    const start=await p.evaluate(()=>state.reprise.route.model.parts[state.reprise.route.index].start);
    await click('routePlay');
    await p.waitForFunction(t=>state.reprise.route.pin==null&&Math.abs(avsPlayer.playbackTime-t)<1,start);
    await p.evaluate(()=>capture('mic'));
    await wait(()=>state.reprise.route?.model.live&&state.reprise.route.model.available>1);
    assert.ok(await p.evaluate(()=>!state.reprise.actions.some(a=>a.id==='routePlay')&&
      !state.reprise.insert&&state.reprise.route.model.available<=state.reprise.profile.end));
    if(!await p.evaluate(()=>state.reprise.route.split))await click('routeRide');
    await wait(()=>state.reprise.route.split&&state.reprise.route.ride.sky);
    await shot('route-live');
    await full.press('Enter');await inRide();
    await click('routeFull');await wait(()=>state.reprise.route.split);
    const trace=await p.evaluate(async()=>{
      const samples=[];
      for(let i=0;i<48;i++){
        await new Promise(requestAnimationFrame);
        const {time,camera,art,model}=state.reprise.route;
        samples.push([time,camera,art.x(1)-art.x(0),model.available]);
      }
      return samples;
    });
    assert.ok(trace.every(([t,x,k,end])=>x===0&&Math.abs(k-trace[0][2])<1e-6&&t<=end));
    const frames=trace.slice(1).filter(([t],i)=>t>trace[i][0]);
    assert.ok(frames.length>35,'marker advances between PCM deliveries');
    assert.ok(trace.at(-1)[3]-trace.at(-1)[0]<.45,'bounded live display delay');
    assert.equal(await p.locator('#visual-error').isVisible(),false);
    await p.goto(url+'&reprise-tab=pista',{waitUntil:'domcontentloaded'});
    await ready();
    assert.equal(await p.evaluate(()=>state.reprise.page),'route');
    await p.evaluate(()=>{
      const r=state.reprise.route;
      Object.assign(r.ride,{quality:1,elapsed:1599,frames:40,time:r.time-.015,tick:performance.now()-40});
      state.reprise.dirty=true;
    });
    await wait(()=>state.reprise.route.split&&state.reprise.route.ride.quality===0&&state.reprise.route.ride.sky);
    await p.evaluate(()=>{document.getElementById('reduce-stage-motion').checked=true;state.reprise.dirty=true;});
    await wait(()=>!state.reprise.route.split);
    await click('routeRide');await wait(()=>state.reprise.route.split);
    await p.goto(url+'&track=visual-huricane&reprise-tab=pista&reprise-view=full',{waitUntil:'domcontentloaded'});
    await wait(()=>state.reprise?.profile?.complete&&state.reprise.route?.full&&!visualTransition.active);
    await inRide();
    const spins=await p.evaluate(()=>state.reprise.route.model.runs[0].spins);
    assert.ok(spins.some(s=>s.mid>11&&s.mid<14)&&spins.some(s=>s.mid>31&&s.mid<35));
    if(!await p.evaluate(()=>avsPlayer.isPlaying))await click('routePlay');
    await wait(()=>avsPlayer.isPlaying);
    await p.evaluate(()=>avsPlayer.toggle());
    await wait(()=>avsPlayer.visualPaused);
    const peak=spins.find(s=>s.mid>31&&s.mid<35).mid;
    await p.evaluate(t=>{avsPlayer.sequenceTrack.currentTime=t;},peak);
    await p.waitForFunction(t=>Math.abs(state.reprise.route.time-t)<.02,peak);
    await shot('route-spin');
    // No hover and no keyboard focus on the plot after a deep link.
    await p.mouse.move(0,0);
    await p.evaluate(()=>document.activeElement?.blur());
    await p.keyboard.press('Escape');
    await wait(()=>!state.reprise.route.full);
    assert.ok(await p.evaluate(t=>avsPlayer.visualPaused&&Math.abs(state.reprise.route.time-t)<.02,peak));
    await full.press('Enter');await inRide();
    await p.setViewportSize({width:844,height:390});
    await wait(()=>state.reprise.width===844);await inRide();
    assert.ok(await p.evaluate(t=>Math.abs(state.reprise.route.time-t)<.02,peak));
    await click('routeFull',.5,true);
    await wait(()=>!state.reprise.route.full&&state.reprise.actions.some(o=>o.id==='routePlot'));
    assert.equal(await p.locator('#visual-error').isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log('Pista passed: full ride, demo, pause, seek, replay, loop, touch, keyboard, 6 languages, other track, local file, live input and direct link.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
