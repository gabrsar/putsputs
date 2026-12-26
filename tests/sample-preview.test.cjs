const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path');
test('every preview-eligible track has local analysis',()=>{
 const window={};
 vm.runInNewContext(fs.readFileSync(require.resolve('../tracks.js'),'utf8'),{window});
 for(const [key,track] of Object.entries(window.PutsTracks)){
  if(track.preview===false)continue;
  const analysis=path.join(__dirname,'../assets/audio',key+'-analysis.bin.gz');
  assert.ok(fs.existsSync(analysis),`Missing preview analysis for ${key}`);
 }
});
function setup(){
 const elements=new Map(),listeners={},timers=new Map(),audios=[],levels=[];
 const element=()=>({dataset:{},textContent:'',setAttribute(){},getAttribute(){},toggleAttribute(){},addEventListener(){},replaceChildren(){}});
 const $=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id);};
 const parameter=()=>({value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}});
 const outputGain={gain:parameter()};
 const context={state:'running',currentTime:0,createMediaElementSource:()=>({connect(){},disconnect(){}}),createGain:()=>{const node={gain:parameter(),connect(){},disconnect(){}};levels.push(node);return node;}};
 class Audio {constructor(){audios.push(this);this.ready=new Promise((resolve,reject)=>{this.resolve=resolve;this.reject=reject;});}play(){return this.ready;}pause(){this.paused=true;}removeAttribute(){}load(){}addEventListener(name,fn){this[name]=fn;}}
 const window={PutsTracks:{},addEventListener(){}};
 const scripts=['../pause-transition.js','../player.js'].map(file=>fs.readFileSync(require.resolve(file),'utf8'));
 vm.runInNewContext(scripts.join('\n'),{window,$,Audio,context,outputGain,media:null,stream:null,mode:'live',a:{},performance:{now:()=>0},location:{search:''},URLSearchParams,document:{body:{dataset:{}},addEventListener:(name,fn)=>listeners[name]=fn},setInterval(){},setTimeout(fn){const id=timers.size+1;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);}});
 window.PutsTracks.one={file:'one.mp3'};window.PutsTracks.two={file:'two.mp3'};
 window.avsPlayer.fileStarted('Original');
 return {player:window.avsPlayer,audios,levels,outputGain,listeners,$,tracks:window.PutsTracks};
}
test('sample fades the current track and closing the panel restores it',async()=>{
 const button={dataset:{}};
 const r=setup(),pending=r.player.previewSample('one',button);
 assert.equal(button.dataset.samplePlaying,undefined);
 r.audios[0].resolve();await pending;
 assert.equal(button.dataset.samplePlaying,'true');
 assert.equal(r.outputGain.gain.value,0);assert.equal(r.levels[0].gain.value,.4);
 r.listeners['puts-source-panel']({detail:{open:false}});
 assert.equal(button.dataset.samplePlaying,undefined);
 assert.equal(r.outputGain.gain.value,.4);assert.equal(r.levels[0].gain.value,0);
});
test('late samples cannot become audible after leaving; failed loads restore music',async()=>{
 const r=setup(),first=r.player.previewSample('one');
 r.player.stopSample();r.audios[0].resolve();await first;
 assert.equal(r.levels[0].gain.value,0);assert.equal(r.outputGain.gain.value,.4);
 const second=r.player.previewSample('two');r.audios[1].reject(Error('unavailable'));await second;
 assert.equal(r.outputGain.gain.value,.4);assert.equal(r.levels[1].gain.value,0);
});


test('the chooser shows the actual preview only after playback starts, then restores the file',async()=>{
 const {player,$,tracks,audios}=setup();
 tracks.one.name='Faixa de teste';
 const preview=player.previewSample('one');
 player.refresh();
 assert.equal($('source-name').textContent,'Original');
 assert.equal($('source-state').textContent,'Tocando agora');
 audios[0].resolve();
 await preview;
 player.refresh();
 assert.equal($('source-name').textContent,'Faixa de teste');
 assert.equal($('source-state').textContent,'Ouvindo prévia');
 player.stopSample();
 player.refresh();
 assert.equal($('source-name').textContent,'Original');
 assert.equal($('source-state').textContent,'Tocando agora');
});
