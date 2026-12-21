const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../integrations.js'), 'utf8');
function run(origin='https://putsputs.com', choice=null, paypal='https://www.paypal.com/donate/test', active=false) {
  const buttons = [{value:'no',focus(){}}, {value:'yes'}];
  const scripts = [];
  const donate = {hidden:true, setAttribute(k,v){this[k]=v}, addEventListener(k,f){this[k]=f}};
  const notice = {hidden:true,querySelector:()=>buttons[0],querySelectorAll:()=>buttons};
  const settings = {hidden:true};
  const cookie = {hidden:true};
  const nodes = {donate,'analytics-notice':notice,'analytics-settings':settings,'analytics-cookie':cookie,'about-dialog':{close(){}}};
  const events = new EventTarget();
  const document = {
    getElementById:k=>nodes[k],createElement:()=>({}),head:{append:s=>scripts.push(s)},
    addEventListener:events.addEventListener.bind(events)
  };
  const window = {PutsOnboarding:{active}};
  let expireCookie;
  vm.runInNewContext(source.replace(/paypalUrl = '[^']*'/,"paypalUrl = '"+paypal+"'"),
    {window,document,location:Object.assign(new URL(origin),{reload(){window.reloaded=true}}),localStorage:{getItem:()=>choice,setItem(){}},
      setTimeout(callback){expireCookie=callback},clearTimeout(){expireCookie=undefined}});
  const finishIntro = () => {
    window.PutsOnboarding.active = false;
    events.dispatchEvent(new Event('puts-intro-finished'));
  };
  return {scripts,donate,notice,buttons,window,settings,finishIntro,cookie,expireCookie:()=>expireCookie()};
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
  const {window}=run();
  const m=window.putsMetrics,draw=()=>{};
  m.failure('draw');m.failure('draw');
  m.connected('local');
  for(let i=0;i<1250;i++)m.frame(draw,'local:private.mp3',.1,false,1920);
  const events=name=>window.dataLayer.filter(a=>a[1]===name);
  assert.equal(events('experience_active').length,0);
  for(let i=0;i<1250;i++)m.frame(draw,'local:private.mp3',.1,true,1920);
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
  const {window}=run(undefined,null,undefined,true);
  const draw=()=>{};
  for(let i=0;i<1300;i++)window.putsMetrics.frame(draw,'file:presets/terrain-history.js',.1,true,1920);
  assert.equal(window.dataLayer.some(a=>a[1]==='audio_live'||a[1]==='experience_active'),false);
});
