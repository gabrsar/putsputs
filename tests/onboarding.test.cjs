const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../onboarding.js'),'utf8');
function setup(cookie='',search=''){
 const document={cookie,documentElement:{dataset:{}},addEventListener(){}};
 const window={PutsTracks:{'sem-chao':{},funkorama:{preview:false}}};
 vm.runInNewContext(source,{document,window,location:{search},URLSearchParams});
 assert.equal(window.PutsOnboarding.track,'pulso-v11');
 return {api:window.PutsOnboarding,step:document.documentElement.dataset.intro};
}
function boot(cookie,search){
 const {api,step}=setup(cookie,search);
 return {active:api.active,step};
}
test('home uses the last available favorite or an enabled Terrain / VFD scene',()=>{
 const {chooseHomeVisual}=setup().api;
 const terrain='file:presets/terrain-history.js',vfd='file:presets/vfd.js';
 const a='file:presets/analog-rhythm.js',b='file:presets/shader-opal.frag';
 const entries=[terrain,vfd,a,b].map(value=>({value,enabled:true}));
 assert.equal(chooseHomeVisual(entries,new Set([a,b,'removed'])),b);
 entries[3].enabled=false;
 assert.equal(chooseHomeVisual(entries,[a,b]),a);
 assert.ok([terrain,vfd].includes(chooseHomeVisual(entries,[])));
 entries[0].enabled=false;
 assert.equal(chooseHomeVisual(entries,[b,'removed']),vfd);
 entries[0].enabled=true;
 entries[1].enabled=false;
 assert.equal(chooseHomeVisual(entries,[]),terrain);
 assert.equal(chooseHomeVisual([],[]),terrain);
});
test('first visit waits for interaction; unrelated or partial cookies do not suppress it',()=>{
 for(const cookie of ['', 'other=done', 'putsputs-intro-v1=started','prefix-putsputs-intro-v1=done'])assert.deepEqual(boot(cookie),{active:true,step:'welcome'});
});
test('completion persists, and explicit replay overrides the cookie',()=>{
 assert.deepEqual(boot('other=value; putsputs-intro-v1=done'),{active:false,step:undefined});
 assert.deepEqual(boot('putsputs-intro-v1=done','?intro=1'),{active:true,step:'welcome'});
 assert.equal(boot('putsputs-intro-v1=done','?preset=see-sound').active,false);
});

test('sample links skip the welcome on a first visit only for catalog tracks',()=>{
 for(const key of ['sem-chao','funkorama']){
  const query='?track='+key;
  assert.equal(boot('',query).active,false);
  assert.equal(boot('',query+'&preset=fft-playground').active,false);
  assert.equal(boot('',query+'&intro=1').active,true);
 }
 for(const invalid of ['','unknown','constructor','__proto__','https://example.test/song.mp3']){
  assert.equal(boot('','?track='+invalid).active,true);
 }
});

test('Reprise links reach the visual on a first visit and still allow replay',()=>{
 assert.equal(boot('','?preset=reprise').active,false);
 assert.equal(boot('','?preset=reprise&intro=1').active,true);
});

test('Travessia links open on the walk and allow explicit onboarding',()=>{
 assert.equal(boot('','?preset=travessia').active,false);
 assert.equal(boot('','?preset=travessia&intro=1').active,true);
});

test('The Saturn flight opens directly unless the tutorial is explicitly requested',()=>{
 const link='?preset=shader-saturn';
 assert.equal(boot('',link).active,false);
 assert.equal(boot('',link+'&intro=1').active,true);
});

test('Shared Odyssey flights open directly while the tutorial remains available',()=>{
 const link='?preset=relativistic-odyssey&odyssey-model=8';
 assert.equal(boot('',link).active,false);
 for(let model=0;model<=15;model++)assert.equal(boot('','?preset=relativistic-odyssey&odyssey-model='+model).active,false);
 for(const invalid of [16,-1,'09','010','1.5',''])assert.equal(boot('','?preset=relativistic-odyssey&odyssey-model='+invalid).active,true);
 assert.equal(boot('',link+'&intro=1').active,true);
 assert.equal(boot('',link+'9').active,true);
});

test('Pulso has a looping audio file and a matching silent entrance',()=>{
 const window={};
 for(const file of ['tracks','preview-analysis']){
  vm.runInNewContext(fs.readFileSync(require.resolve('../'+file+'.js'),'utf8'),{window});
 }
 const key='pulso-v11';
 const track=window.PutsTracks[key];
 assert.equal(track.loop,true);
 assert.equal(track.name,'Pulso');
 const audio=fs.readFileSync(require.resolve('../'+track.file));
 assert.equal(audio.toString('ascii',0,4),'fLaC');
 // FLAC STREAMINFO packs the sample rate, channel count, bit depth and frame count.
 const info=audio.readBigUInt64BE(18);
 const duration=Number(info&((1n<<36n)-1n))/Number(info>>44n);
 assert.ok(Math.abs(duration-track.duration)<1e-5);
 const packed=fs.readFileSync(require.resolve('../assets/audio/'+key+'-analysis.bin.gz'));
 const bytes=require('node:zlib').gunzipSync(packed);
 const preview=new window.PreviewAnalysis(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
 assert.ok(Math.abs(preview.duration-duration)<1e-5);
 assert.equal(preview.frames,Math.ceil(duration*preview.fps));
 assert.ok(preview.read(0).rms>.01);
 assert.ok(preview.read(46).bins.some(value=>value>100));
});

test('A shared VFD opens on the selected instrument without intercepting its controls',()=>{
 for(const query of ['vfd-model=azure','vfd-camera=rithym','vfd-model=azure&vfd-camera=rithym']){
  const link='?preset=vfd&'+query;
  assert.equal(boot('',link).active,false);
  assert.equal(boot('',link+'&intro=1').active,true);
 }
 assert.equal(boot('','?preset=vfd').active,true);
});
