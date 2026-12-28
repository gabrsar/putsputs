const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(stored='yes',blocked=false){
 const sent=[],timers=[],intervals=[],events={};let channel,preview=0,disconnects=0;
 const context={mode:'silence',performance:{now:()=>100},location:{origin:'http://localhost:7777'},
 sessionStorage:{getItem(){if(blocked)throw Error('blocked');return stored;},setItem(){}},
 BroadcastChannel:class{constructor(){channel=this;}postMessage(v){sent.push(v);}},
 setTimeout:fn=>timers.push(fn),setInterval:fn=>{intervals.push(fn);return 1;},clearInterval(){},
 window:{addEventListener:(k,f)=>events[k]=f,avsPlayer:{startPreview(seek,preserve){assert.equal(preserve,true);preview++;context.mode='preview';}}},
 document:{hidden:false,addEventListener:(k,f)=>events[k]=f},
 groupEngine:{reset(){}},message(){},$:id=>({value:id==='fft'?'2048':'.5'})};
 context.disconnect=options=>{assert.equal(options.preserveRemote,true);disconnects++;context.mode='silence';};
 vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../remote-audio.js'),'utf8'),context);
 return {context,sent,timers,intervals,events,remote:context.window.remoteAudio,reply:data=>channel.onmessage({data}),get preview(){return preview;},get disconnects(){return disconnects;}};
}
test('reload reconnects to existing host without stopping capture',()=>{
 const b=boot();assert(b.remote.waitingForHost);b.reply({type:'state',active:true,running:true});
 assert.equal(b.context.mode,'remote');assert(!b.remote.waitingForHost);b.timers[0]();assert.equal(b.preview,0);assert(!b.sent.some(v=>v.type==='stop'));
});
test('late background host survives fallback and cancels preview on adoption',()=>{
 const b=boot();b.timers[0]();assert.equal(b.preview,1);b.intervals[0]();
 b.reply({type:'state',active:true,running:true});assert.equal(b.context.mode,'remote');assert.equal(b.disconnects,1);assert(!b.sent.some(v=>v.type==='stop'));
 const wave=new Float32Array(2048);b.reply({type:'data',active:true,running:true,wave});assert.equal(b.remote.read().wave,wave);
});
test('discovery works with missing or unavailable storage',()=>{
 for(const blocked of [false,true]){const b=boot(null,blocked);b.reply({type:'state',active:false});assert(b.remote.waitingForHost);b.reply({type:'state',active:true,running:true});assert.equal(b.context.mode,'remote');}
});
test('explicit stop detaches and ignores later host broadcasts',()=>{
 const b=boot();b.reply({type:'state',active:true,running:true});b.remote.detach();b.context.mode='silence';b.reply({type:'state',active:true,running:true});assert.equal(b.context.mode,'silence');assert.equal(b.sent.filter(v=>v.type==='stop').length,1);
});
test('visibility return retries discovery without opening a window',()=>{
 const b=boot();const before=b.sent.length;b.events.visibilitychange();assert.equal(b.sent.length,before+1);assert.equal(b.sent.at(-1).type,'hello');
});

test('player startup cannot replace a host that replied before player initialization',async()=>{
 const code=fs.readFileSync(path.join(__dirname,'../player.js'),'utf8');
 const start=code.indexOf('async function startPreview('),end=code.indexOf('    const ticket = generation;',start);
 assert(start>=0&&end>start);
 let disconnected=false;
 const context={initialKey:'sample',mode:'remote',window:{remoteAudio:{waitingForHost:false}},disconnect(){disconnected=true;}};
 vm.createContext(context);vm.runInContext(code.slice(start,end)+'}',context);
 await vm.runInContext('startPreview()',context);assert.equal(disconnected,false);
});

test('an idle auxiliary window cannot disconnect the selected capture host',()=>{
 const b=boot();
 b.reply({type:'state',active:true,running:true,pcmHost:'live'});
 b.reply({type:'state',active:false,running:false,pcmHost:'idle'});
 assert.equal(b.remote.connected,true);
 b.reply({type:'state',active:false,running:false,pcmHost:'live'});
 assert.equal(b.remote.connected,false);
});
