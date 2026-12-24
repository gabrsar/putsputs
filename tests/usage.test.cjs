const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(require.resolve('../usage.js'),'utf8');
function setup(data=new Map()){
 let now=0,interval;
 const nodes={},window=new EventTarget(),document=new EventTarget();
 const get=id=>nodes[id]??=Object.assign(new EventTarget(),{textContent:'',hidden:true});
 get('donate').href='https://www.paypal.com/donate/test';
 Object.assign(document,{getElementById:get,body:{dataset:{}},hidden:false});
 window.avsPlayer={isPlaying:false};
 const localStorage={getItem:key=>data.get(key),setItem:(k,v)=>data.set(k,v)};
 vm.runInNewContext(code,{document,window,performance:{now:()=>now},localStorage,
  MutationObserver:class{observe(){}},setInterval:fn=>interval=fn});
 const step=ms=>{now+=ms;interval()};
 const show=value=>document.dispatchEvent(new CustomEvent('avs-preset-presented',{detail:{value}}));
 const hide=hidden=>{document.hidden=hidden;document.dispatchEvent(new Event('visibilitychange'))};
 const read=()=>{window.dispatchEvent(new Event('pagehide'));return JSON.parse(data.get('putsputs-usage-v1'))};
 return {step,show,hide,get,read,window,data,document};
}
test('usage excludes hidden time, counts listening separately and resumes across reloads',()=>{
 const {step,show,hide,window,read,data}=setup();
 show('A');step(1000);show('A');window.avsPlayer.isPlaying=true;
 hide(true);step(7000);hide(false);show('B');step(3000);window.avsPlayer.isPlaying=false;step(500);
 const state=read();
 assert.equal(state.changes,1);assert.equal(state.visible,4500);assert.equal(state.listening,10000);
 assert.deepEqual(state.times,{A:1000,B:3500});
 const next=setup(data);next.show('C');assert.equal(next.read().visits,2);assert.equal(next.read().changes,1);
});
test('donation is available in both locations strictly after ten visible minutes',()=>{
 const {step,get,data}=setup();
 for(const [ms,hidden] of [[599000,true],[1000,true],[1000,false]]){
  step(ms);
  for(const id of ['donate','stats-donate'])assert.equal(get(id).hidden,hidden);
 }
 const reload=setup(data);reload.step(1);assert.equal(reload.get('donate').hidden,false);
});
test('a selected preset that never rendered gets neither time nor a change',()=>{
 const {show,step,read,document}=setup();
 show('A');step(1200);
 document.dispatchEvent(new CustomEvent('avs-preset-loaded',{detail:{value:'failed'}}));
 step(600);show('B');step(200);
 const stats=read();
 assert.deepEqual(stats.times,{A:1800,B:200});
 assert.equal(stats.changes,1);
});
test('saving in another tab preserves previous increments without duplicating them',()=>{
 const first=setup(),second=setup(first.data);
 first.show('A');second.show('B');
 first.step(10000);second.step(10000);first.step(500);
 const stats=first.read();
 assert.equal(stats.visits,2);assert.equal(stats.visible,20500);
 assert.deepEqual(stats.times,{A:10500,B:10000});
});
