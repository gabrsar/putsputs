const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../integrations.js'), 'utf8');
function run(origin='https://putsputs.com', choice=null, paypal='https://www.paypal.com/donate/test', active=false, referrer='') {
  const buttons = [{value:'no',focus(){}}, {value:'yes'}];
  const scripts = [];
  const donate = {hidden:true, setAttribute(k,v){this[k]=v}, addEventListener(k,f){this[k]=f}};
  const notice = {hidden:true,querySelector:()=>buttons[0],querySelectorAll:()=>buttons};
  const settings = {hidden:true};
  const cookie = {hidden:true};
  const nodes = {donate,'analytics-notice':notice,'analytics-settings':settings,'analytics-cookie':cookie,'about-dialog':{close(){}}};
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
  vm.runInNewContext(source.replace(/paypalUrl = '[^']*'/,"paypalUrl = '"+paypal+"'"),
    {window,document,URL,performance:{now:()=>now},location:Object.assign(new URL(origin),{reload(){window.reloaded=true}}),localStorage:{getItem:()=>choice,setItem(){}},
      setTimeout(callback){expireCookie=callback},clearTimeout(){expireCookie=undefined}});
  const finishIntro = () => {
    window.PutsOnboarding.active = false;
    events.dispatchEvent(new Event('puts-intro-finished'));
  };
  const frame=(value,ms=100,audible=true,completed)=>{
    now+=ms;
    window.putsMetrics?.frame(value,audible,1920,completed);
  };
  const hide=hidden=>{document.hidden=hidden;events.dispatchEvent(new Event('visibilitychange'));};
  const collect=name=>Array.from(window.dataLayer).filter(a=>a[1]===name).map(a=>a[2]);
  return {frame,hide,collect,nodes,scripts,donate,notice,buttons,window,settings,finishIntro,cookie,expireCookie:()=>expireCookie()};
}
test('intro starts cookieless and refusal stops collection',()=>{
  const {buttons,scripts,notice,window,finishIntro,donate}=run(undefined,null,undefined,true);
  assert.equal(notice.hidden,true);
  assert.equal(window.dataLayer[0][2].analytics_storage,'denied');
  assert.equal(window.dataLayer.at(-1)[1],'tutorial_begin');
  assert.equal(scripts.length,1);
  finishIntro();
  assert.equal(notice.hidden,false);
  buttons[0].onclick();
  assert.equal(window['ga-disable-G-CX70ZVEJPF'],true);
  const count=window.dataLayer.length;
  donate.click();
  assert.equal(window.dataLayer.length,count);
  assert.equal(window.putsMetrics,undefined);
});
test('one tag after opt-in, clicks stop on withdrawal',()=>{
  const {buttons,scripts,donate,window,settings}=run();
  buttons[0].onclick();
  settings.onclick();
  buttons[1].onclick();
  assert.equal(scripts.length,1);
  assert.match(scripts[0].src,/gtm\.js\?id=GTM-PJ3JHMZ6$/);
  assert.equal(window.dataLayer.at(-1)[2].analytics_storage,'granted');
  donate.click();
  assert.equal(window.dataLayer.at(-1)[1],'donation_click');
  buttons[0].onclick();
  donate.click();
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
    const {notice,scripts,finishIntro,cookie}=run(undefined,choice,undefined,true);
    finishIntro();
    assert.equal(notice.hidden,true);
    assert.equal(scripts.length,choice==='yes'?1:0);
    assert.equal(cookie.hidden,true);
  }
});
test('local preview never loads GTM and missing PayPal link stays hidden in production',()=>{
  const local=run('http://localhost:7777',null,'',true);
  assert.equal(local.donate['aria-disabled'],'true');
  local.finishIntro();
  assert.equal(local.notice.hidden,false);
  local.buttons[1].onclick();
  assert.equal(local.notice.hidden,true);
  assert.equal(local.cookie.hidden,false);
  local.expireCookie();
  assert.equal(local.cookie.hidden,true);
  assert.equal(local.scripts.length,0);
  const prod=run(undefined,null,'');
  assert.equal(prod.donate.hidden,true);
  assert.equal(prod.scripts.length,1);
});
test('only PayPal HTTPS links are enabled, independently of analytics',()=>{
  assert.equal(run().donate.href,'https://www.paypal.com/donate/test');
  assert.equal(run(undefined,'yes','https://paypal.com.example.org/test').donate.hidden,true);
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
  const {window,frame}=run(undefined,null,undefined,true);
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
 const {window,frame,collect,nodes,finishIntro,hide}=run(undefined,'yes',undefined,true);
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
  const {window}=run('https://putsputs.com/?lab=private','yes',undefined,false,referrer);
  const config=window.dataLayer.find(entry=>entry[0]==='set')[1];
  assert.equal(config.page_referrer,expected);
  assert.equal(config.page_location,'https://putsputs.com/');
  assert.equal(config.page_title,'PutsPuts');
  assert.ok(!JSON.stringify(window.dataLayer).includes('private'));
 }
});
