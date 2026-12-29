// ./dev.sh && node tests/reprise-links-browser.cjs
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/?preset=reprise&track=visual-huricane&preset-seed=1337&other=keep#stage';

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,locale:'pt-BR'});
  p.setDefaultTimeout(12000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/__putsputs__/audio',r=>r.abort());
  await p.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('putsputs-quality-notices','off');
   navigator.share=async data=>{window.shared=data.url;};
  });
  const ready=()=>p.waitForFunction(()=>state.reprise?.profile?.complete&&!visualTransition.active);
  const press=id=>p.locator('.reprise-access [data-action="'+id+'"]').press('Enter');
  const params=()=>new URL(p.url()).searchParams;
  async function expect(fields){
   await p.waitForFunction(fields=>{
    const q=new URL(location.href).searchParams;
    return Object.entries(fields).every(([name,value])=>q.get('reprise-'+name)===value);
   },fields);
  }
  async function reload(check){
   const before=params();
   await p.reload({waitUntil:'domcontentloaded'});await ready();
   await p.waitForFunction(check);
   for(const [key,value] of before)if(key.startsWith('reprise-'))assert.equal(params().get(key),value,key);
  }
  async function point(id,fraction=.5){
   await p.waitForFunction(id=>state.reprise.actions.some(o=>o.id===id),id);
   return p.evaluate(({id,fraction})=>{
    const v=state.reprise,r=shaderHost.canvas.getBoundingClientRect(),o=v.actions.find(o=>o.id===id);
    return [r.left+(o.x+o.w*fraction)*r.width/v.width,r.top+(o.y+o.h*.5)*r.height/v.height];
   },{id,fraction});
  }
  try{
   await p.goto(url,{waitUntil:'domcontentloaded'});await ready();
   await expect({tab:'intro'});
   const historyLength=await p.evaluate(()=>history.length);
   await press('introBand1');await expect({speaker:'1'});
   await reload(()=>state.reprise.introPin?.speaker===1);
   await p.mouse.click(...await point('chapter0'));await expect({tab:'espectro',speaker:null});
   await press('floor1');await press('range2');await expect({floor:'48',band:'2'});
   await press('probe');await press('isolate');await expect({zoom:'1',solo:'1',band:null});
   await reload(()=>state.reprise.doc?.scene===0&&state.reprise.floor===48&&state.reprise.probe?.locked&&
    state.reprise.zoom&&state.reprise.fx.band);
   await press('chapter1');await expect({tab:'ritmo'});await press('speaker2');await expect({tab:'ritmo',speaker:'2',solo:null,zoom:null,bin:null});
   await reload(()=>state.reprise.doc?.scene===1&&state.reprise.speaker===2);
   await p.touchscreen.tap(...await point('route'));await expect({tab:'pista',speaker:null});
   await press('routeRide');await expect({ride:'0'});
   await p.mouse.click(...await point('routePlot',.36));
   await p.waitForFunction(()=>new URL(location.href).searchParams.has('reprise-pin'));
   const pinned=params().get('reprise-pin');
   await p.mouse.move(...await point('routePlot',.68));
   await p.waitForFunction(()=>state.reprise.route.preview!=null);
   assert.equal(params().get('reprise-pin'),pinned);
   await p.mouse.move(2,120);
   await press('routeFull');await expect({view:'full'});
   await reload(()=>state.reprise.route?.full&&state.reprise.route.pin!=null);
   await p.locator('[data-action="routeFull"]').press('Escape');
   await expect({view:null,ride:'0'});
   await p.waitForFunction(()=>!state.reprise.route.split);
   await press('routeFollow');await expect({pin:null});
   await press('chapter3');await press('listenMono');await expect({tab:'estereo',monitor:'mono',ride:null});
   await reload(()=>state.reprise.doc?.scene===3&&state.reprise.monitor==='mono');
   await p.locator('[data-action="chapter3"]').press('ArrowRight');
   await press('tempoScale1');await expect({tab:'bpm',scale:'linear',monitor:null});
   await reload(()=>state.reprise.doc?.scene===4&&state.reprise.tempoScale===1);
   await press('info');await press('qualityDetail');await press('exampleHz2');
   await press('rate1');await press('bits2');await press('toneLens');
   await expect({tab:'qualidade',view:'samples',tone:'2',rate:'24000',bits:'8'});
   await reload(()=>state.reprise.qualityDetail&&state.reprise.toneLens?.locked&&state.reprise.exampleKhz===2&&
    state.reprise.actions.some(o=>o.id==='exampleHz2'));
   if(!await p.evaluate(()=>avsPlayer.canAudition))await press('listen');
   await p.waitForFunction(()=>state.reprise.insert?.rack.settings.bits===8&&state.reprise.fx.rate===24000);
   await press('reset');await press('studio');await press('preset2');await press('studioPane');
   await press('room1');await press('echo');await press('studioEq');await press('measureIO');
   await p.locator('[data-action="eq3"]').press('ArrowRight');
   await expect({tab:'estudio',view:'equalizer',io:'1','eq-band':'3',echo:'1',room:'1',bits:null,rate:null,tone:null});
   await reload(()=>state.reprise.studioView==='equalizer'&&state.reprise.measureIO&&state.reprise.eqIndex===3&&
    state.reprise.fx.eq[3]===5&&state.reprise.fx.echo&&state.reprise.fx.room===1);
   await press('reset');await press('stats');
   await p.waitForFunction(()=>avsPlayer.isPlaying);
   await p.evaluate(()=>avsPlayer.toggle());
   await p.waitForFunction(()=>avsPlayer.visualPaused);
   await press('window30');await press('stat8');
   await expect({tab:'estatisticas',view:null,stat:'8',window:'30',eq:null,echo:null,room:null});
   await p.locator('#reprise-toggle').press('Enter');await expect({controls:'shown'});
   await p.evaluate(()=>PresetLinks.share());
   const link=new URL(await p.evaluate(()=>window.shared));
   for(const key of ['preset','track','preset-seed','other','reprise-tab','reprise-stat','reprise-window'])
    assert.equal(link.searchParams.get(key),params().get(key),key);
   assert.equal(link.hash,'#stage');
   await reload(()=>state.reprise.page==='stats'&&state.reprise.stat===8&&state.reprise.windowMode==='30'&&state.reprise.controls==='shown');
   await press('help');await expect({help:'1'});
   await p.locator('[data-action="help"]').press('ArrowDown');
   await p.waitForFunction(()=>new URL(location.href).searchParams.has('reprise-term'));
   await reload(()=>state.reprise.help&&state.reprise.guide.pin);
   assert.equal(await p.evaluate(()=>history.length),historyLength);
   await p.selectOption('#preset','file:presets/fft-playground.js',{force:true});
   await p.waitForFunction(()=>new URL(location.href).searchParams.get('preset')==='fft-playground');
   assert.ok(![...params().keys()].some(k=>k.startsWith('reprise-')));
   assert.equal(params().get('other'),'keep');
   await p.goto(url.replace('#stage','&reprise-tab=estatisticas&reprise-stat=999&reprise-window=-3&reprise-eq=99&reprise-view=full'));
   await ready();await expect({tab:'estatisticas',stat:null,window:null,eq:null,view:null});
   assert.ok(await p.evaluate(()=>state.reprise.stat===0&&state.reprise.windowMode==='5'&&state.reprise.fx.eq.every(n=>!n)));
   assert.deepEqual(errors,[]);
   console.log('Reprise links passed for all nine tabs, mouse, touch, keyboard, reload, sharing and preset changes.');
  }catch(error){
   console.error(p.url(),errors,await p.evaluate(()=>state.reprise?.actions.map(a=>a.id).join(',')));
   throw error;
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
