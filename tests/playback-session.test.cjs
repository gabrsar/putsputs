const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../playback-session.js'),'utf8');
const historyKey = 'putsputs-playback-v1';
const ownerKey = 'putsputs-player-owner-v1';

function tab(storage, opened, key='cipher') {
  const events = {};
  const window = {PutsTracks:{cipher:{},funkorama:{}},PutsAmbiences:{rain:{}},
    addEventListener(type,fn){events[type]=fn;}};
  const localStorage = {
    getItem:k=>storage.get(k)??null,
    setItem:(k,v)=>storage.set(k,v),
    removeItem:k=>storage.delete(k)
  };
  // No BroadcastChannel. The storage event fallback must work on its own.
  vm.runInNewContext(source,{window,localStorage,document:window,performance:{timeOrigin:opened},URL,File});
  const state = {kind:'example',key,volume:.4,time:21,muted:false,paused:false};
  let yielded = false;
  const session = window.PutsPlaybackSession(()=>state,()=>{yielded=true;});
  return {session,events,state,get yielded(){return yielded;}};
}

test('a standby tab cannot overwrite or clear the active player, even on close',async()=>{
  const storage = new Map();
  const first = tab(storage,1), second = tab(storage,2,'funkorama');
  first.session.take();
  assert.equal((await second.session.latest()).time,21);
  assert.equal(first.yielded,false);
  second.session.take(false);
  first.session.clear();
  first.session.save();
  first.events.storage({key:ownerKey,newValue:storage.get(ownerKey)});
  assert.equal(first.yielded,true);
  first.events.pagehide();
  assert.equal((await second.session.latest()).key,'funkorama');
  second.state.time=38;
  second.state.paused=true;
  second.events.pagehide();
  assert.equal(storage.has(ownerKey),false);
  const restored=await first.session.latest();
  assert.equal(restored.time,38);
  assert.equal(restored.paused,true);
  assert.equal(restored.liveAt,undefined);
});

test('choosing the synthetic signal replaces the previous track across reloads',async()=>{
  const storage = new Map();
  const first = tab(storage,1);
  first.session.take();
  first.state.kind = 'synthetic';
  delete first.state.key;
  first.events.pagehide();
  const restored = await tab(storage,2).session.latest();
  assert.equal(restored.kind,'synthetic');
  assert.equal(restored.key,undefined);
});

test('invalid or unsafe history is ignored and mix positions are sanitized',async()=>{
  const storage = new Map();
  const {session} = tab(storage,1);
  const read = record=>{
    storage.set(historyKey,JSON.stringify({volume:.5,...record}));
    return session.latest();
  };
  storage.set(historyKey,'invalid');
  assert.equal(await session.latest(),undefined);
  assert.equal(await read({kind:'example',key:'removed'}),undefined);
  assert.equal(await read({kind:'example',key:'cipher',volume:8}),undefined);
  assert.equal(await read({kind:'radio',station:{name:'Radio',url:'javascript:void(0)'}}),undefined);
  const mix=await read({kind:'ambient',layers:[{key:'rain',time:-2},{key:'unknown'}]});
  assert.equal(mix.layers.length,1);
  assert.equal(mix.layers[0].time,0);
});
