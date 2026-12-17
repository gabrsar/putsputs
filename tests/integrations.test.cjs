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
test('first visit offers a choice only after the intro and sends nothing on refusal',()=>{
  const {buttons,scripts,notice,window,settings,finishIntro,cookie}=run(undefined,null,undefined,true);
  assert.equal(notice.hidden,true);
  assert.equal(settings.hidden,true);
  assert.equal(window.dataLayer,undefined);
  finishIntro();
  assert.equal(notice.hidden,false);
  assert.equal(settings.hidden,false);
  assert.equal(window.dataLayer,undefined);
  buttons[0].onclick();
  assert.equal(notice.hidden,true);
  assert.equal(scripts.length,0);
  assert.equal(window.dataLayer,undefined);
  assert.equal(cookie.hidden,true);
});
test('no Google request before opt-in, one tag after opt-in, clicks stop on withdrawal',()=>{
  const {buttons,scripts,notice,donate,window,settings}=run();
  assert.equal(notice.hidden,false);
  buttons[0].onclick();
  assert.equal(scripts.length,0);
  settings.onclick();
  buttons[1].onclick();
  assert.equal(scripts.length,1);
  assert.match(scripts[0].src,/gtm\.js\?id=GTM-KS38DJ5D$/);
  donate.click();
  assert.equal(window.dataLayer[2].event,'donation_click');
  buttons[0].onclick();
  donate.click();
  assert.equal(window.dataLayer.length,4);
  assert.equal(window.reloaded,true);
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
  assert.equal(prod.scripts.length,0);
});
test('only PayPal HTTPS links are enabled, independently of analytics',()=>{
  assert.equal(run().donate.href,'https://www.paypal.com/donate/test');
  assert.equal(run(undefined,'yes','https://paypal.com.example.org/test').donate.hidden,true);
  assert.equal(run('https://www.putsputs.com','yes').scripts.length,1);
});
