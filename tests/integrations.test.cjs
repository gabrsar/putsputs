const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../integrations.js'), 'utf8');
function run(origin='https://putsputs.com', choice=null, active=false, referrer='') {
  const buttons = [{value:'no',focus(){}}, {value:'yes'}];
  const scripts = [];
  const notice = {hidden:true,querySelector:()=>buttons[0],querySelectorAll:()=>buttons};
  const settings = {hidden:true};
  const cookie = {hidden:true};
  const nodes = {'analytics-notice':notice,'analytics-settings':settings,'analytics-cookie':cookie,'about-dialog':{close(){}}};
  const events = new EventTarget();
  nodes['library-dialog']=new EventTarget();
  nodes['library-toggle']=new EventTarget();
  nodes['visual-feedback']={hidden:true};
  let now=0;
  const document = {referrer,
    getElementById:k=>nodes[k],createElement:()=>({}),head:{append:s=>scripts.push(s)},
    addEventListener:events.addEventListener.bind(events)
  };
  const window = Object.assign(new EventTarget(),{PutsOnboarding:{active}});
  let expireCookie;
  vm.runInNewContext(source,
    {window,document,URL,performance:{now:()=>now},location:Object.assign(new URL(origin),{reload(){window.reloaded=true}}),localStorage:{getItem:()=>choice,setItem(){}},
      setTimeout(callback){expireCookie=callback},clearTimeout(){expireCookie=undefined}});
  const finishIntro = () => {
    window.PutsOnboarding.active = false;
    events.dispatchEvent(new Event('puts-intro-finished'));
  };
  const frame=(value,ms=100,audible=true,completed,...detail)=>{
    now+=ms;
    window.putsMetrics?.frame(value,audible,1920,completed,...detail);
  };
  const hide=hidden=>{document.hidden=hidden;events.dispatchEvent(new Event('visibilitychange'));};
  const collect=name=>Array.from(window.dataLayer).filter(a=>a[1]===name).map(a=>a[2]);
  return {frame,advance:ms=>{now+=ms;},hide,collect,nodes,scripts,notice,buttons,window,settings,finishIntro,cookie,expireCookie:()=>expireCookie()};
}
test('intro starts cookieless and refusal stops collection',()=>{
  const {buttons,scripts,notice,window,finishIntro}=run(undefined,null,true);
  assert.equal(notice.hidden,true);
  assert.equal(window.dataLayer[0][2].analytics_storage,'denied');
  assert.equal(window.dataLayer.at(-1)[1],'tutorial_begin');
  assert.equal(scripts.length,1);
  finishIntro();
  assert.equal(notice.hidden,false);
  const metrics=window.putsMetrics;
  buttons[0].onclick();
  assert.equal(window['ga-disable-G-CX70ZVEJPF'],true);
  const count=window.dataLayer.length;
  metrics.request('mic');
  assert.equal(window.dataLayer.length,count);
  assert.equal(window.putsMetrics,undefined);
});
test('one tag after opt-in, events stop on withdrawal',()=>{
  const {buttons,scripts,window,settings}=run();
  buttons[0].onclick();
  settings.onclick();
  buttons[1].onclick();
  assert.equal(scripts.length,1);
  assert.match(scripts[0].src,/gtm\.js\?id=GTM-PJ3JHMZ6$/);
  assert.equal(window.dataLayer.at(-1)[2].analytics_storage,'granted');
  const metrics=window.putsMetrics;
  metrics.request('mic');
  assert.equal(window.dataLayer.at(-1)[1],'audio_request');
  buttons[0].onclick();
  const count=window.dataLayer.length;
  metrics.request('mic');
  assert.equal(window.dataLayer.length,count);
  assert.equal(window.dataLayer.at(-1)[2].analytics_storage,'denied');
});
test('active time requires real signal, deduplicates errors and excludes private values',()=>{
  const {window,frame}=run();
  const m=window.putsMetrics;
  m.failure('draw');m.failure('draw');
  m.connected('local');
  for(let i=0;i<1250;i++)frame('local:private.mp3',100,false);
  const events=name=>window.dataLayer.filter(a=>a[1]===name);
  assert.equal(events('experience_active').length,0);
  for(let i=0;i<1250;i++)frame('local:private.mp3');
  assert.equal(events('audio_live').length,1);
  assert.equal(events('app_error').length,1);
  assert.equal(events('experience_active').length,2);
  assert.equal(events('visual_ready').length,1);
  assert.equal(JSON.stringify(window.dataLayer).includes('private'),false);
});
test('a saved decision suppresses the post-intro invitation',()=>{
  for (const choice of ['yes','no']) {
    const {notice,scripts,finishIntro,cookie}=run(undefined,choice,true);
    finishIntro();
    assert.equal(notice.hidden,true);
    assert.equal(scripts.length,choice==='yes'?1:0);
    assert.equal(cookie.hidden,true);
  }
});
test('only production origins load GTM',()=>{
  const local=run('http://localhost:7777',null,true);
  local.finishIntro();
  assert.equal(local.notice.hidden,false);
  local.buttons[1].onclick();
  assert.equal(local.notice.hidden,true);
  assert.equal(local.cookie.hidden,false);
  local.expireCookie();
  assert.equal(local.cookie.hidden,true);
  assert.equal(local.scripts.length,0);
  assert.equal(run().scripts.length,1);
  assert.equal(run('https://www.putsputs.com','yes').scripts.length,1);
});
test('saved refusal leaves no data layer and stale callbacks cannot send after refusal',()=>{
  const denied=run(undefined,'no');
  assert.equal(denied.window.dataLayer,undefined);
  assert.equal(denied.window.putsMetrics,undefined);
  const {window,buttons}=run(undefined,'yes');
  const stale=window.putsMetrics;
  buttons[0].onclick();
  const count=window.dataLayer.length;
  stale.request('mic');
  stale.failure('draw');
  assert.equal(window.dataLayer.length,count);
});
test('previews during tutorial do not activate the experience',()=>{
  const {window,frame}=run(undefined,null,true);
  for(let i=0;i<1300;i++)frame('file:presets/terrain-history.js');
  assert.equal(window.dataLayer.some(a=>a[1]==='audio_live'||a[1]==='experience_active'),false);
});

test('a visual change excludes the initial selection and repeated selections',()=>{
 const {window}=run(undefined,'yes');
 const choose=id=>window.putsMetrics.select('file:presets/'+id+'.js','manual');
 choose('stereo');choose('stereo');choose('vfd');choose('vfd');
 const changes=window.dataLayer.filter(args=>args[1]==='visual_select');
 assert.equal(changes.length,1);
 assert.equal(changes[0][2].visual_id,'vfd');
});

const A='file:presets/shader-opal.frag',B='file:presets/analog-rhythm.js';
test('visible exposure uses wall time even at 4 fps, hidden and pagehide close it only once',()=>{
 const {window,collect,frame,hide}=run('https://putsputs.com/?preset=shader-opal','yes');
 window.putsMetrics.select(A,'link');
 frame(A,0);
 for(let i=0;i<9;i++)frame(A,250);
 frame(A,250,false);
 hide(true);
 frame(A,60000);
 window.dispatchEvent(new Event('pagehide'));
 hide(false);
 frame(A,0);frame(A,150);
 window.putsMetrics.select(B,'manual');
 frame(B,100);frame(B,750);
 window.dispatchEvent(new Event('pagehide'));
 assert.deepEqual(collect('visual_end').map(e=>[e.visual_id,e.visible_seconds,e.active_seconds,e.selection_kind]),
  [['shader-opal',2.5,2.25,'link'],['shader-opal',.25,.15,'resume'],['analog-rhythm',.75,.75,'manual']]);
 assert.equal(collect('visual_ready').length,3);
 assert.equal(collect('app_ready').length,1);
 assert.equal(collect('visual_select').length,1);
});
test('tutorial, library and stalled draws cannot create active time or fake high worker FPS',()=>{
 const {window,frame,collect,nodes,finishIntro,hide}=run(undefined,'yes',true);
 frame(A,0);
 for(let i=0;i<30;i++)frame(A);
 finishIntro();
 frame(A);nodes['library-dialog'].open=true;
 for(let i=0;i<150;i++)frame(A);
 nodes['library-dialog'].open=false;
 frame(A,5000);
 for(let i=0;i<600;i++)frame(A,20,true,Math.floor(i/10));
 hide(true);
 assert.deepEqual(collect('visual_end').map(e=>[e.in_tutorial,e.active_seconds]),[[1,0],[0,12]]);
 assert.equal(collect('audio_live').length,1);
 assert.equal(collect('visual_performance')[0].fps_band,'low');
 assert.equal(collect('experience_active').length,0);
});
test('saved visual, radio, share and explicit feedback have separate results and private names never leave',()=>{
 const {window,frame,nodes,collect}=run(undefined,'yes');
 const m=window.putsMetrics;
 for(let i=0;i<340;i++)frame(A);
 m.favorite(B,true);m.favorite(B,false);m.radioFavorite(true);
 m.share('file:visual.js','copied');m.share('local:private','invalid');
 nodes['library-toggle'].dispatchEvent(new Event('click'));
 const feedback=nodes['visual-feedback'];
 assert.equal(feedback.hidden,false);
 feedback.onclick({target:{value:'yes'}});feedback.onclick({target:{value:'no'}});
 assert.deepEqual(collect('favorite_change').map(e=>[e.visual_id,e.result]),[['analog-rhythm','added'],['analog-rhythm','removed']]);
 assert.equal(collect('radio_favorite_change').length,1);
 assert.deepEqual(collect('visual_share').map(e=>e.visual_id),['visual']);
 assert.deepEqual(collect('feedback_answer').map(e=>[e.visual_id,e.result]),[['shader-opal','yes']]);
 assert.ok(!JSON.stringify(window.dataLayer).includes('private'));
});
test('revocation drops the open interval and a failed load belongs to the attempted preset',()=>{
 const {window,buttons,frame,hide,collect}=run(undefined,'yes');
 frame(A);frame(A,900);
 window.putsMetrics.failure('visual_load',B);
 assert.equal(collect('app_error')[0].visual_id,'analog-rhythm');
 buttons[0].onclick();hide(true);hide(false);frame(A,60000);
 buttons[1].onclick();frame(A);frame(A,900);hide(true);
 assert.deepEqual(collect('visual_end').map(e=>e.visible_seconds),[.9]);
});
test('organic attribution keeps only a known search origin and fixed page metadata',()=>{
 for(const [referrer,expected] of [
  ['https://www.google.com.br/search?q=private','https://www.google.com.br/'],
  ['https://www.google.com.private/path',''],['https://private.example/path','']
 ]){
  const {window}=run('https://putsputs.com/?lab=private','yes',false,referrer);
  const config=window.dataLayer.find(entry=>entry[0]==='set')[1];
  assert.equal(config.page_referrer,expected);
  assert.equal(config.page_location,'https://putsputs.com/');
  assert.equal(config.page_title,'PutsPuts');
  assert.ok(!JSON.stringify(window.dataLayer).includes('private'));
 }
});

const look=(variant='m1',effects={},style=0)=>({model:variant,variant,style,effects});
const sum=(rows,field='duration_seconds')=>rows.reduce((s,r)=>s+r[field],0);

test('60 s: exclusive shader, variants and audio, independent overlapping effects',()=>{
 const {window,frame,hide,collect}=run(undefined,'yes');
 window.putsMetrics.select(A,'link');
 const first=look('m1',{X:true,Y:false}),both={...look('m1',{X:true,Y:true}),manual:'Y'};
 const second=look('m2',{X:true,Y:false}),off=look('m2',{X:false,Y:false});
 for(let t=0;t<=60;t++){
  const chosen=t<10?first:t<30?both:t<40?second:off;
  frame(A,t?1000:0,true,undefined,chosen,t<45?'radio':'mic','manual');
 }
 hide(true);
 const slices=collect('usage_slice'),fx=collect('effect_slice'),ends=collect('usage_end');
 assert.equal(collect('visual_ready').length,1);
 assert.deepEqual(collect('visual_end').map(e=>[e.visible_seconds,e.active_seconds,e.duration_band]),[[60,60,'d_60_119']]);
 assert.deepEqual(slices.map(e=>[e.variant_id,e.audio_kind,e.duration_seconds]),[['m1','radio',30],['m2','radio',15],['m2','mic',15]]);
 assert.equal(sum(slices,'signal_seconds'),60);
 for(const [id,total] of [['X',40],['Y',20]]){
  const rows=fx.filter(e=>e.effect_id===id);
  assert.equal(sum(rows),60);
  assert.equal(sum(rows.filter(e=>e.effect_state==='on')),total);
  assert.equal(sum(rows.filter(e=>e.effect_state==='on'),'signal_seconds'),total);
 }
 const runs=type=>ends.filter(e=>e.use_kind===type);
 assert.deepEqual(runs('audio').map(e=>[e.audio_kind,e.duration_seconds]),[['radio',45],['mic',15]]);
 assert.deepEqual(runs('variant').map(e=>e.duration_seconds),[30,30]);
 assert.deepEqual(runs('effect').map(e=>[e.effect_id,e.duration_seconds,e.use_origin]),[['Y',20,'manual'],['X',40,'link']]);
 assert.equal(runs('style').length,1);
 assert.ok([...slices,...fx,...ends].every(e=>Object.keys(e).length<=25));
});

test('checkpoints, changing styles, secondary choices and shader switches keep one audio run',()=>{
 const {window,frame,collect,hide}=run(undefined,'yes');
 let chosen={...look('m1',{X:true}),choices:{camera:'camera_1'}};
 for(let t=0;t<=601;t++){
  if(t===122)chosen={...chosen,style:2,choices:{camera:'camera_2'}};
  frame(t<305?A:B,t?1000:0,true,undefined,chosen,'example','auto');
 }
 hide(true);
 window.dispatchEvent(new Event('pagehide'));
 const ends=collect('usage_end'),slices=collect('usage_slice');
 assert.equal(sum(slices),601);
 assert.equal(sum(slices,'signal_seconds'),sum(collect('visual_end'),'active_seconds'));
 assert.deepEqual(ends.filter(e=>e.use_kind==='audio').map(e=>[e.visual_id,e.duration_seconds,e.audio_start_kind,e.duration_band]),
  [['all',601,'auto','g_600_plus']]);
 assert.deepEqual(ends.filter(e=>e.use_kind==='effect').map(e=>e.duration_seconds),[305,296]);
 assert.deepEqual(ends.filter(e=>e.use_kind==='choice').map(e=>e.duration_seconds),[122,183,296]);
 assert.equal(slices.filter(e=>e.end_reason==='checkpoint').length,4);
 assert.deepEqual(collect('effect_slice').map(e=>e.duration_seconds),[120,2,120,63,120,120,56]);
});

test('paused, disconnected, failed request, hidden, revoked and restored playback',()=>{
 const {buttons,frame,window,advance,hide,collect}=run(undefined,'yes');
 const m=window.putsMetrics,chosen=look();
 frame(A,0,true,0,chosen,'local','restore');
 m.request('mic');m.failure('capture',A);
 frame(A,500,true,1,chosen,'local','restore');
 advance(500);m.paused('local','restore');
 advance(1000);m.paused('none');
 frame(A,500,false,1,chosen,'none');
 hide(true);advance(30000);hide(false);
 frame(A,0,true,2,chosen,'system');
 frame(A,100,true,2,chosen,'system');
 buttons[0].onclick();advance(9000);buttons[1].onclick();
 frame(A,0,false,3,chosen,'ambient');
 frame(A,700,false,4,chosen,'ambient');
 hide(true);
 assert.deepEqual(collect('usage_slice').map(e=>[e.audio_kind,e.duration_seconds,e.signal_seconds]),
  [['local',2,.5],['none',.5,0],['ambient',.7,0]]);
 assert.equal(collect('usage_end').filter(e=>e.use_kind==='audio').length,3);
 assert.deepEqual(collect('usage_slice').map(e=>e.quiet_seconds),[1.5,.5,.7]);
});

test('a first loud sample belongs to the new connection and a manual switch does not replay on return',()=>{
 const {frame,hide,collect}=run(undefined,'yes');
 const chosen={...look('m1',{X:true}),manual:'X'};
 frame(A,0,false,1,look('m1',{X:false}),'none');
 frame(A,500,true,2,chosen,'mic');
 frame(A,500,true,3,chosen,'mic');
 hide(true);hide(false);
 frame(A,0,true,4,chosen,'mic');frame(A,500,true,5,chosen,'mic');
 hide(true);
 assert.deepEqual(collect('usage_slice').map(e=>[e.audio_kind,e.signal_seconds]),[['none',0],['mic',.5],['mic',.5]]);
 assert.deepEqual(collect('usage_end').filter(e=>e.use_kind==='effect').map(e=>e.use_origin),['manual','resume']);
});

test('custom edits, tutorial and never presented changes cannot leak into usage',()=>{
 const {frame,collect,finishIntro,hide}=run(undefined,'yes',true);
 const privateLook=look('private',{secret:true});
 frame(A,0,true,1,privateLook,'mic');
 frame(A,100,true,2,privateLook,'mic');
 finishIntro();
 frame('',100,false,3,privateLook,'private.wav');
 frame('',100,false,4,privateLook,'private.wav');
 frame(A,100,true,5,look('m2',{X:false}),'system');
 frame(A,10,true,6,look('m3',{X:true}),'system');
 frame(A,10,true,7,look('m2',{X:false}),'system');
 hide(true);
 assert.doesNotMatch(JSON.stringify([collect('usage_slice'),collect('effect_slice'),collect('usage_end')]),/private|secret|mic/);
 assert.deepEqual(collect('usage_end').filter(e=>e.use_kind==='effect').map(e=>e.duration_seconds),[.01]);
});

const reprise='file:presets/reprise.js';
function visit(choice='yes',origin='link',page='anatomy'){
 const session=run(undefined,choice);
 const {window,frame}=session;
 const v={page,axis:0,doc:{scene:0},fx:{eq:Array(10).fill(0)},guide:{},url:'private-name.mp3'};
 const hooks=window.PutsRepriseAnalytics.create();
 const tick=(ms=100,a={})=>{frame(reprise,ms);hooks.frame(v,a);};
 const act=id=>hooks.action(id,v);
 window.putsMetrics?.select(reprise,origin);
 tick(0);
 return {...session,v,hooks,tick,act};
}

test('Reprise counts only actual presentations and distinguishes origin, return and active chapter time',()=>{
 const {window,frame,hide,nodes,v,tick,act,collect}=visit();
 assert.deepEqual(collect('reprise_open').map(e=>[e.selection_kind,e.result]),[['link','first']]);
 tick(400);tick(600);act('axis0');tick(0);
 tick(500,{pausedRedraw:true});tick(500,{qualitySuspended:true});
 window.dispatchEvent(new Event('blur'));tick(500);act('help');
 window.dispatchEvent(new Event('focus'));tick(0);
 nodes['library-dialog'].open=true;tick(800);nodes['library-dialog'].open=false;tick(0);
 hide(true);tick(10000);hide(false);tick(0);
 tick(1100);v.doc.scene=1;act('chapter1');tick(0);
 for(let i=0;i<60;i++)tick(20,{renderScale:.6});
 v.doc.scene=0;act('chapter0');tick(0);
 frame(B,100);window.putsMetrics.select(reprise,'manual');tick(0);
 window.dispatchEvent(new Event('pagehide'));window.dispatchEvent(new Event('pagehide'));
 assert.deepEqual(collect('reprise_open').map(e=>[e.selection_kind,e.result]),[['link','first'],['manual','return']]);
 assert.deepEqual(collect('reprise_chapter').map(e=>[e.chapter_id,e.result,e.action_kind]),[
  ['spectrum','first','automatic'],['attacks','first','manual'],['spectrum','revisit','manual'],['spectrum','first','automatic']]);
 assert.deepEqual(collect('reprise_chapter_end').map(e=>e.active_seconds),[1,1.2,0,0]);
 assert.deepEqual(collect('reprise_end').map(e=>[e.result,e.active_seconds]),[['switch',2.2],['pagehide',0]]);
 assert.equal(collect('reprise_end')[0].quality_band,'reduced');
 const actions=collect('reprise_action');
 assert.deepEqual(actions.map(e=>[e.feature_id,e.first_use,e.wait_ms]),[
  ['scale',1,1000],['chapter',1,undefined],['chapter',0,undefined]]);
});

test('Reprise tracks the intro and four visible chapters, including a manual return to the intro',()=>{
 const {v,tick,act,collect}=visit('yes','link','intro');
 v.page='anatomy';v.doc.scene=0;act('chapter0');tick();
 for(const scene of [1,3,4]){v.doc.scene=scene;act('chapter'+scene);tick();}
 act('chapter2');act('auto');act('pitch0');act('key0');
 v.page='intro';act('intro');tick();
 assert.deepEqual(collect('reprise_chapter').map(e=>[e.chapter_id,e.result,e.action_kind]),[
  ['intro','first','automatic'],['spectrum','first','manual'],
  ['attacks','first','manual'],['stereo','first','manual'],['tempo','first','manual'],['intro','revisit','manual']]);
 assert.deepEqual(collect('reprise_action').map(e=>[e.feature_id,e.result]),[
  ['chapter','spectrum'],['chapter','attacks'],['chapter','stereo'],['chapter','tempo'],['intro','open']]);
 assert.deepEqual(collect('reprise_tour'),[]);
});

test('Reprise condenses gestures and hovers, aggregates effects, and never emits file names, samples or arbitrary ids',()=>{
 const {window,v,tick,act,collect}=visit();
 v.probe={lo:60,hi:100,db:-42.975};
 for(let n=0;n<130;n++){v.probe.hi++;tick(10);}
 v.probe=null;tick(50);
 v.guide.box={id:'tempo',title:'private-name.mp3'};tick();tick();
 v.guide.box={id:'private'};tick();act('term:private');act('private');act('error:private');
 act('error:analysis');act('error:analysis');
 v.page='studio';act('studio');tick();
 for(let i=0;i<100;i++){v.fx.eq[5]=i%12;act('eq5');tick(20);}
 v.fx.bypass=true;act('bypass');tick();v.fx.bypass=false;act('bypass');tick();
 v.fx.rate=16000;act('rate2');v.fx.bits=8;act('bits4');
 for(const key of ['echo','lowpass','muffle','phone']){v.fx[key]=true;act(key);v.fx[key]=false;act(key);}
 for(const id of ['window5','window30','windowTotal','windowCustom','resetStats'])act(id);
 window.putsMetrics.stopped();
 assert.deepEqual(collect('reprise_action').map(e=>[e.feature_id,e.result]),[
  ['probe','bass'],['term','tempo'],['studio','open'],['eq_1000','boost'],['bypass','original'],['bypass','apply'],
  ['rate','16000'],['bits','8'],
  ['echo','on'],['echo','off'],['lowpass','on'],['lowpass','off'],['muffle','on'],['muffle','off'],['phone','on'],['phone','off'],
  ['window','5'],['window','30'],['window','total']]);
 assert.deepEqual(collect('reprise_error').map(e=>e.error_code),['analysis']);
 assert.equal(collect('reprise_end')[0].effect_use,'compared');
 assert.doesNotMatch(JSON.stringify(window.dataLayer),/private|42\.975/);
});

test('Reprise recognizes a boolean effect alone when comparing processed and original audio',()=>{
 const {window,v,act,collect}=visit();
 v.fx.phone=true;act('phone');
 v.fx.bypass=true;act('bypass');
 window.putsMetrics.stopped();
 assert.deepEqual(collect('reprise_error'),[]);
 assert.equal(collect('reprise_end')[0].effect_use,'compared');
 assert.equal(Object.hasOwn(collect('reprise_end')[0],'tour_state'),false);
});

test('Reprise honors cookieless mode, local development, refusal, withdrawal, late consent and a blocked transport',()=>{
 assert.equal(run('http://localhost:7777','yes').window.PutsRepriseAnalytics,undefined);
 const denied=visit('no');
 denied.act('stats');denied.tick();assert.equal(denied.window.dataLayer,undefined);
 const {window,buttons,act,tick,collect,hooks}=visit(null);
 assert.equal(collect('reprise_open')[0].measurement_mode,'cookieless');
 act('eq1');buttons[0].onclick();
 const count=window.dataLayer.length;
 tick(600);act('stats');window.PutsRepriseAnalytics.controls(true);
 assert.equal(window.dataLayer.length,count);
 buttons[1].onclick();tick(0);tick(600);act('stats');
 assert.equal(collect('reprise_open').at(-1).measurement_mode,'cookies');
 assert.deepEqual(collect('reprise_action').map(e=>[e.feature_id,e.wait_ms]),[['stats',600]]);
 window.dataLayer.push=()=>{throw Error('blocked');};
 assert.doesNotThrow(()=>{tick();act('intro');hooks.dispose();tick();});
});

test('Reprise separates silent stereo inspections and audible returns',()=>{
 const {window,v,tick,collect}=visit();
 v.doc.scene=3;v.hoverLane='side';tick();tick(520);
 v.hoverLane=null;tick();tick();
 window.avsPlayer={canAudition:true,isMuted:false};
 v.hoverLane='left';tick();tick(100);v.hoverLane='side';tick();tick(520);tick(600);
 v.hoverLane=null;tick();tick();
 assert.deepEqual(collect('reprise_action').map(e=>[e.feature_id,e.result,e.action_kind]),[
  ['stereo_probe','side','hover'],['stereo','side','hover'],['stereo','restore','hover']]);
});

test('Pista separates presentation, responsive modes, hover, intentional selection and confirmed playback',()=>{
 const {v,window,tick,act,hooks,collect,hide}=visit('yes','link','route');
 const media={currentTime:0,loop:true,duration:60};
 const player=window.avsPlayer={sequenceTrack:media,isPlaying:false,audioKind:'local'};
 v.media=media;v.routeFull=true;
 const r=v.route={full:true,time:0,model:{runs:[{}]},ride:{quality:2}};
 tick();tick();
 assert.deepEqual(collect('reprise_step'),[]);
 assert.deepEqual(collect('reprise_action'),[]);
 player.isPlaying=true;r.time=.03;tick(30);
 r.full=v.routeFull=false;r.split=true;act('routeFull');tick();
 r.split=false;tick();
 r.preview=17.12345;tick(20);tick(490);
 assert.equal(collect('reprise_action').length,1);
 tick(30);tick(800);r.preview=null;
 r.pin=17.12345;act('routePlot');tick();
 r.pin=42.98765;act('routePlot');tick();
 hooks.action('routeListen',v,42.98765);
 r.pin=null;media.currentTime=2;tick();tick();
 assert.deepEqual(collect('reprise_playback'),[]);
 media.seeking=true;media.currentTime=43;tick();media.seeking=false;tick();
 media.currentTime+=.05;tick();
 hide(true);tick(6000);hide(false);tick(0);
 v.page='stats';act('stats');tick();v.page='route';act('route');tick();
 media.currentTime=59.9;tick();media.currentTime=.1;tick();
 window.putsMetrics.stopped();
 assert.deepEqual(collect('reprise_step').map(x=>x.result),['motion','graph','pin','played','other_chapter']);
 assert.deepEqual(collect('reprise_mode').map(x=>[x.route_mode,x.action_kind]),
  [['full','automatic'],['split','manual'],['graph','automatic'],['graph','automatic']]);
 assert.deepEqual(collect('reprise_action').filter(x=>x.feature_id==='route_part').map(x=>x.result),['preview','pin','change']);
 assert.equal(collect('reprise_transport').filter(x=>x.result==='loop').length,1);
 assert.deepEqual(collect('reprise_playback').map(x=>x.result),['seeked']);
 assert.equal(collect('reprise_chapter').length,3);
 const seconds=list=>list.reduce((sum,x)=>sum+x.active_seconds,0);
 // The chapter includes the first 100 ms of preparation before a mode is visible.
 const routeChapters=collect('reprise_chapter_end').filter(x=>x.chapter_id==='route');
 assert.ok(Math.abs(seconds(routeChapters)-seconds(collect('reprise_mode_end'))-.1)<.002);
 assert.deepEqual(routeChapters.map(x=>x.chapter_use),['explored','viewed']);
 assert.doesNotMatch(JSON.stringify(window.dataLayer),/17\.12345|42\.98765|private-name/);
});

test('Pista rejects failed or interrupted requests, records recovery and discards pending work on refusal',()=>{
 const {window,v,hooks,tick,buttons,collect}=visit(null,'link','route');
 const player=window.avsPlayer={audioKind:'preview',isPlaying:false};
 const play=()=>hooks.action('routeExample',v,0);
 play();window.putsMetrics.failure('example');tick();
 play();tick(8100);
 play();play();
 player.isPlaying=true;player.sequenceTrack={currentTime:0};tick();player.sequenceTrack.currentTime=.1;tick();
 assert.deepEqual(collect('reprise_playback').map(x=>x.result),['failed','timeout','interrupted','started']);
 assert.deepEqual(collect('reprise_error').map(x=>x.error_code),['playback']);
 assert.deepEqual(collect('reprise_recovery').map(x=>x.error_code),['playback']);
 assert.equal(collect('reprise_milestone').filter(x=>x.result==='manual').length,1);
 play();buttons[0].onclick();tick(9000);buttons[1].onclick();tick();
 assert.equal(collect('reprise_playback').length,4);
 assert.equal(collect('reprise_open').length,2);
 assert.equal(collect('reprise_open')[0].entry_view,'other');
});

test('Reprise records only known control ids across chapters',()=>{
 const {v,act,collect}=visit();
 v.speaker=1;v.tempoScale=1;v.introPin={speaker:2};v.qualityDetail=true;
 for(const key of ['introBand2','range1','speaker1','speakerRight','tempoScale1','measures2',
  'exampleHz1','qualityDetail','sweepSamples','studioEq','preset2','measureIO','studioUndo',
  'preset999','exampleHz99','introBand-secret'])act(key);
 assert.deepEqual(collect('reprise_action').map(x=>x.feature_id),['intro_band','region','speaker','stereo',
  'tempo_scale','metric_group','tone','quality_detail','sweep','studio_view','eq_profile','measure_io','effects']);
});
