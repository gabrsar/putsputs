const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../integrations.js'), 'utf8');
function run(origin='https://putsputs.com', choice=null, paypal='https://www.paypal.com/donate/test') {
  const buttons = [{value:'no'}, {value:'yes'}];
  const scripts = [];
  const donate = {hidden:true, setAttribute(k,v){this[k]=v}, addEventListener(k,f){this[k]=f}};
  const notice = {querySelectorAll:()=>buttons};
  const nodes = {donate,'analytics-notice':notice,'analytics-settings':{}};
  const document = {getElementById:k=>nodes[k],createElement:()=>({}),head:{append:s=>scripts.push(s)}};
  const window = {};
  vm.runInNewContext(source.replace(/paypalUrl = '[^']*'/,"paypalUrl = '"+paypal+"'"),
    {window,document,location:Object.assign(new URL(origin),{reload(){window.reloaded=true}}),localStorage:{getItem:()=>choice,setItem(){}}});
  return {scripts,donate,notice,buttons,window};
}
test('no Google request before opt-in, one tag after opt-in, clicks stop on withdrawal',()=>{
  const {buttons,scripts,notice,donate,window}=run();
  assert.equal(notice.hidden,false);
  buttons[0].onclick();
  assert.equal(scripts.length,0);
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
test('local preview never loads GTM and missing PayPal link stays hidden in production',()=>{
  const local=run('http://localhost:7777','yes','');
  assert.equal(local.donate['aria-disabled'],'true');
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
