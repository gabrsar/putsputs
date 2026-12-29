const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../preset-links.js'),'utf8');
function setup(href='http://127.0.0.1:8791/?other=kept#stage',navigator={},PresetSettings){
 class Element extends EventTarget{constructor(value=''){super();this.value=value;this.textContent='';this.disabled=false;this.type='text';}}
 const ids={'share-current':'','share-visual':'','share-status':'','visual-speed':'1','visual-brightness':'1','render-quality':'auto','preset-seed':'1337','new-seed':''};
 const elements=Object.fromEntries(Object.entries(ids).map(([id,value])=>[id,new Element(value)]));
 const document=new EventTarget();document.getElementById=id=>elements[id]||null;
 const events=new EventTarget(),loaded=[],copied=[],prompts=[],replaced=[];
 const entries=[{value:'file:presets/arrays.js',name:'Arrays'},{value:'file:presets/fractal-julia.js',name:'Fractal'},{value:'file:visual.js',name:'History'},{value:'file:presets/negroni-amber.js',name:'Negroni'},{value:'file:presets/shader-warp-stars.js',name:'Warp'},{value:'local:private',name:'Custom'}];
 entries.push({value:'file:presets/relativistic-odyssey.js',name:'Relativistic Odyssey'});
 entries.push({value:'file:presets/mograph.js',name:'Procedural MoGraph'});
 entries.push({value:'file:presets/cosmic-pop.frag',name:'Cosmic Pop'});
 entries.push({value:'file:presets/motion-study-15.frag',name:'Pontes de Fótons'});
 entries.push({value:'file:presets/motion-studies.frag',name:'Motion Studies'});
 entries.push({value:'file:presets/zen-harmonics.frag',name:'Zen · Ondas harmônicas'});
 entries.push({value:'file:presets/shader-club-fog.js',name:'Laser na fumaça'});
 entries.push({value:'file:presets/shader-fire.js',name:'Fire'});
 entries.push({value:'file:presets/mandelbrot-dive.js',name:'Mandelbrot'});
 entries.push({value:'file:presets/shader-nebula-drift.js',name:'Stellar Drift'});
 entries.push({value:'file:presets/shader-nebula-family.js',name:'Nebular Afterglow'});
 entries.push({value:'file:presets/asas-de-luz.js',name:'Asas de luz'});
 entries.push({value:'file:presets/reator.js',name:'Ícaro'});
 entries.push({value:'file:presets/antese.js',name:'Antese'});
 entries.push({value:'file:presets/fabrica.js',name:'A Fábrica'},{value:'file:presets/travessia.js',name:'Travessia'});
 for(const slug of ['shader-nebular-afterglow','shader-nebula-mandala','shader-fractal-halo'])entries.push({value:'file:presets/'+slug+'.js',name:slug});
 const location={href};const history={state:{keep:true},replaceState(state,title,url){this.state=state;location.href=url;replaced.push(url);}};
 const window={presetLibrary:{entries:()=>entries,hold(){loaded.push('hold');},load(value){loaded.push(value);}},addEventListener:events.addEventListener.bind(events),prompt:(...args)=>prompts.push(args)};
 navigator={clipboard:{async writeText(text){copied.push(text);}},...navigator};
 vm.runInNewContext(source,{window,document,location,history,URL,navigator,PresetSettings,setTimeout:()=>1,clearTimeout(){}});
 const announce=value=>document.dispatchEvent(new CustomEvent('avs-preset-loaded',{detail:{value}}));
 return {window,document,elements,location,history,events,loaded,copied,prompts,replaced,announce};
}
test('photon bridge links map old combinations to one or two trails',()=>{
 const href='http://localhost:7777/?preset=motion-study-15';
 for(const [id,count] of [0,1,1,0,1,1].entries()){
  assert.equal(setup(href+'&bridge-model='+id).window.PresetLinks.initialModel,count);
 }
 for(const model of [0,1]){
  const f=setup(href,{},{modelFor:()=>model,factoryOptions:()=>({})});
  f.announce('file:presets/motion-study-15.frag');
  assert.equal(setup(f.location.href).window.PresetLinks.initialModel,model);
  f.announce('file:presets/arrays.js');
  assert(!new URL(f.location.href).searchParams.has('bridge-model'));
 }
 assert.equal(setup(href+'&bridge-model=6').window.PresetLinks.initialModel,0);
});

test('Laser links keep one scene and independent settings',()=>{
 const key='file:presets/shader-club-fog.js',href='http://localhost:7777/?preset=shader-club-fog';
 const read=url=>setup(url).window.PresetLinks.initialModel;
 assert.equal(read(href),undefined);
 for(const value of [0,8,16,128,4096,4194304,8388608,8388608|2097152|1,4194304|39|8192|131072|262144|2097152]){
  const f=setup(href,{},{modelFor:()=>value,factoryOptions:()=>({})});
  f.announce(key);
  assert.equal(read(f.location.href),value);
  f.announce('file:presets/arrays.js');
  assert(!new URL(f.location.href).searchParams.has('laser-model'));
 }
 for(const bad of ['',-1,24,128|4194304,16|8388608,8192|16384,2**24,'001']){
  assert.equal(read(href+'&laser-model='+bad),undefined);
 }
});
test('Harmonic Waves links restore one pattern with an independent vignette',()=>{
 const key='file:presets/zen-harmonics.frag';
 const href='http://localhost:7777/?preset=zen-harmonics&mundo=17&preset-seed=1337';
 assert.equal(setup(href).window.PresetLinks.initialModel,undefined);
 for(const pattern of [0,1,2,4,8,16,32,512,1024,2048,4096,8192,16384]){
  for(const value of [pattern,pattern|256]){
   const f=setup(href,{}, {modelFor:()=>value,factoryOptions:()=>({})});
   f.announce(key);
   assert.equal(setup(f.location.href).window.PresetLinks.initialModel,value);
   f.announce('file:presets/arrays.js');
   assert(!new URL(f.location.href).searchParams.has('harmonics-model'));
  }
 }
 for(const bad of ['','01','-1','1.5',3,17,64,128,512|1024,32768]){
  assert.equal(setup(href+'&harmonics-model='+bad).window.PresetLinks.initialModel,undefined);
 }
});
test('Ícaro links default to Rhythm, round-trip active scene IDs and restore retired IDs to OSC Reactor',()=>{
 const key='file:presets/reator.js',href='http://localhost:7777/?preset=reator';
 const read=url=>setup(url).window.PresetLinks;
 assert.equal(read(href).initialPreset,key);
 assert.equal(read(href).initialModel,0);
 for(const model of [0,1,3,4,9,11,12,14,15]){
  const f=setup(href,{}, {modelFor:()=>model,factoryOptions:()=>({})});
  f.announce(key);
  assert.equal(new URL(f.location.href).searchParams.get('reator-model'),String(model));
  assert.equal(read(f.location.href).initialModel,model);
  f.announce('file:presets/arrays.js');
  assert.equal(new URL(f.location.href).searchParams.has('reator-model'),false);
 }
 for(const invalid of ['',2,5,6,7,8,10,13,16,-1,'00','0.0']){
  assert.equal(read(href+'&reator-model='+invalid).initialModel,1);
 }
});
test('Antese links open all fifteen readings and fall back to Rhythm',()=>{
 const key='file:presets/antese.js',href='http://localhost:7777/?preset=antese';
 const read=url=>setup(url).window.PresetLinks;
 assert.equal(read(href).initialPreset,key);
 assert.equal(read(href).initialModel,0);
 let model=0;
 const f=setup(href,{},{modelFor:()=>model,factoryOptions:()=>({}),antesePalette:0});
 f.announce(key);
 for(model=0;model<=15;model++){
  f.document.dispatchEvent(new Event('avs-preset-model-change'));
  assert.equal(new URL(f.location.href).searchParams.get('antese-model'),String(model));
  assert.equal(read(f.location.href).initialModel,model);
 }
 for(const invalid of ['',-1,'03','8.0',16,24,'Infinity']){
  assert.equal(read(href+'&antese-model='+invalid).initialModel,0);
 }
 f.announce('file:presets/arrays.js');
 assert.equal(new URL(f.location.href).searchParams.has('antese-model'),false);
});
test('Antese links canonicalize legacy fonts and share Comic Sans independently of the palette',()=>{
 const key='file:presets/antese.js',href='http://localhost:7777/?preset=antese&antese-model=14';
 let palette,comic;
 const f=setup(href+'&antese-palette=6',{},{
  modelFor:()=>14,factoryOptions:()=>({}),get antesePalette(){return palette;},get anteseComic(){return comic;}
 });
 const params=()=>new URL(f.location.href).searchParams;
 f.announce(key);
 assert.equal(params().get('antese-palette'),'6');
 assert.equal(f.replaced.length,0);
 const change=()=>f.document.dispatchEvent(new Event('avs-antese-palette-change'));
 palette=5;comic=1;change();
 assert.equal(params().get('antese-palette'),'5');
 assert.equal(params().get('antese-comic'),'1');
 for(palette=0;palette<=5;palette++)for(comic of [0,1]){
  change();
  assert.equal(params().get('antese-palette'),palette?String(palette):null);
  assert.equal(params().get('antese-comic'),comic?'1':null);
  assert.equal(params().get('antese-model'),'14');
 }
 f.announce('file:presets/arrays.js');
 for(const name of ['antese-palette','antese-comic','antese-model'])assert.equal(params().get(name),null);
});
test('Wings of light legacy links open the single preset and discard model parameters',()=>{
 const key='file:presets/asas-de-luz.js';
 const href='http://localhost:7777/?preset=asas-de-luz';
 for(const model of ['0','1','2','','-1','3','01','1.0']){
  const f=setup(href+'&asas-model='+model,{}, {modelFor:()=>2,factoryOptions:()=>({})});
  assert.equal(f.window.PresetLinks.initialPreset,key);
  assert.equal(f.window.PresetLinks.initialModel,undefined);
  f.announce(key);
  assert.equal(new URL(f.location.href).searchParams.get('preset'),'asas-de-luz');
  assert.equal(new URL(f.location.href).searchParams.has('asas-model'),false);
 }
});
test('Factory links preserve zero settings and clear them when leaving for Travessia',()=>{
 const factory={density:0,attacks:2,bots:.5,pollution:1,cycle:0,events:1};
 const journey={world:'fabrica',travel:'auto',traveler:'1',character:'neutral',pace:'jog',action:'carry'};
 const f=setup('http://localhost:7777/?preset=fabrica&world=forja',{},{
  factory,journey,factoryOptions:()=>factory
 });
 assert.equal(f.window.PresetLinks.initialPreset,'file:presets/fabrica.js');
 f.announce('file:presets/fabrica.js');
 let url=new URL(f.location.href);
 assert.equal(url.searchParams.get('preset'),'fabrica');
 for(const name of ['world','stay','travel','journey-route'])assert.equal(url.searchParams.has(name),false);
 for(const name of ['traveler','character','pace','action'])assert.equal(url.searchParams.get(name),journey[name]);
 journey.character='alien';
 f.document.dispatchEvent(new Event('avs-preset-model-change'));
 assert.equal(new URL(f.location.href).searchParams.get('character'),'alien');
 for(const [name,value] of Object.entries(factory))assert.equal(url.searchParams.get('factory-'+name),String(value));
 factory.attacks=0;
 f.document.dispatchEvent(new Event('avs-factory-change'));
 assert.equal(new URL(f.location.href).searchParams.get('factory-attacks'),'0');
 f.announce('file:presets/travessia.js');
 url=new URL(f.location.href);
 for(const name of Object.keys(factory))assert.equal(url.searchParams.has('factory-'+name),false);
 assert.equal(url.searchParams.get('preset'),'travessia');
 assert.equal(url.searchParams.get('world'),'fabrica');
});
test('Study links match one-based recording numbers and reject out-of-range values',()=>{
 const read=id=>setup('http://localhost:7777/?preset=motion-studies&study='+id).window.PresetLinks;
 assert.equal(read('01').initialPreset,'file:presets/motion-studies.frag');
 for(const i of [5,6,8,11,13,14,15,22,25,26,27])for(const id of [String(i),String(i).padStart(2,'0')])assert.equal(read(id).initialModel,i-1);
 for(const link of [read('4'),read('04'),setup('http://localhost:7777/?preset=motion-study-04').window.PresetLinks]){
  assert.equal(link.initialPreset,'file:presets/cosmic-pop.frag');
  assert.equal(link.initialModel,undefined);
 }
 for(const retired of ['01','02','03','07','09','12','16','17','18','20','21','23'])assert.equal(read(retired).initialModel,4);
 for(const invalid of ['0','00','10','19','24','28','29','001','-1','2.0',''])assert.equal(read(invalid).initialModel,undefined);
});
test('Both brazier links open the unified fire and round-trip the simulation and temperature',()=>{
 const key='file:presets/shader-fire.js';
 for(const [slug,model] of [['doom-fire',64],['fire-pilot',128]]){
  const f=setup('http://localhost:7777/?preset='+slug+'&fire=gpu',{},{modelFor:()=>model|4,factoryOptions:()=>({})});
  assert.equal(f.window.PresetLinks.initialPreset,key);
  assert.equal(f.window.PresetLinks.initialModel,model);
  f.announce(key);
  const url=new URL(f.location.href);
  assert.equal(url.searchParams.get('preset'),'shader-fire');
  assert.equal(url.searchParams.get('fire'),'gpu');
  assert.equal(setup(url.href).window.PresetLinks.initialModel,model|4);
  f.announce('file:presets/negroni-amber.js');
  assert.equal(new URL(f.location.href).searchParams.has('fire-model'),false);
 }
 for(const invalid of [3,12,16,32,65,192,256,'01','']){
  assert.equal(setup('http://localhost:7777/?preset=shader-fire&fire-model='+invalid).window.PresetLinks.initialModel,undefined);
 }
});
test('Odyssey links open the horizon crossing and reject unknown routes',()=>{
 const read=id=>setup('http://localhost:7777/?preset=relativistic-odyssey&odyssey-model='+id).window.PresetLinks;
 assert.equal(read(9).initialPreset,'file:presets/relativistic-odyssey.js');
 assert.equal(read(9).initialModel,9);
 for(let model=0;model<=15;model++)assert.equal(read(model).initialModel,model);
 for(const invalid of [16,-1,'09','010','1.5',''])assert.equal(read(invalid).initialModel,undefined);
});
test('Mandelbrot links restore Original, Labirinto and Colossal',()=>{
 const read=value=>setup('http://localhost:7777/?preset=mandelbrot-dive&dive-model='+value).window.PresetLinks;
 assert.equal(read(1).initialPreset,'file:presets/mandelbrot-dive.js');
 assert.equal(read(1).initialModel,1);
 assert.equal(read(0).initialModel,0);
 assert.equal(read(2).initialModel,2);
 assert.equal(read(3).initialModel,undefined);
});
test('shared URLs accept only known built-ins and support the main history preset',()=>{
 assert.equal(setup('https://example.test/?preset=negroni-amber').window.PresetLinks.initialPreset,'file:presets/negroni-amber.js');
 assert.equal(setup('https://example.test/?preset=visual').window.PresetLinks.initialPreset,'file:visual.js');
 for(const id of ['../secret','local:private','https://evil.test/code.js'])assert.equal(setup('https://example.test/?preset='+encodeURIComponent(id)).window.PresetLinks.initialPreset,null);
});
test('the welcome carousel keeps the original scene and its settings in the URL',()=>{
 const href='https://putsputs.com/?preset=fractal-julia&fractal-model=4&preset-seed=99#stage';
 const f=setup(href);
 f.window.PutsOnboarding={active:true,homeVisual:f.window.PresetLinks.initialPreset};
 f.announce('file:presets/shader-warp-stars.js');
 assert.equal(f.location.href,href);
 f.window.PutsOnboarding.active=false;
 f.announce('file:presets/shader-warp-stars.js');
 assert.equal(new URL(f.location.href).searchParams.get('preset'),'shader-warp-stars');
});
test('successful manual and automatic changes replace the URL, preserving unrelated parameters and hash',()=>{
 const f=setup();f.announce('file:presets/negroni-amber.js');
 let url=new URL(f.location.href);assert.equal(url.searchParams.get('preset'),'negroni-amber');assert.equal(url.searchParams.get('other'),'kept');assert.equal(url.hash,'#stage');
 f.announce('file:presets/shader-warp-stars.js');url=new URL(f.location.href);assert.equal(url.searchParams.get('preset'),'shader-warp-stars');
 assert.equal(f.replaced.length,2);assert.equal(f.history.state.keep,true);
});
test('setting changes and seed variations are reflected in the copied URL',async()=>{
 const f=setup();f.announce('file:presets/negroni-amber.js');
 f.elements['visual-speed'].value='.65';f.elements['visual-speed'].dispatchEvent(new Event('change'));
 f.elements['preset-seed'].value='âmbar & cobre';f.elements['new-seed'].dispatchEvent(new Event('click'));
 await f.elements['share-current'].onclick();
 const url=new URL(f.copied[0]);assert.equal(url.searchParams.get('visual-speed'),'.65');assert.equal(url.searchParams.get('preset-seed'),'âmbar & cobre');assert.equal(f.copied[0],f.location.href);assert.equal(f.elements['share-status'].textContent,'Link copiado');
});
test('sharing follows the selected catalog sample and clears it for other sources',async()=>{
 const f=setup('https://putsputs.com/?track=cipher&track=older&preset=arrays#stage');
 f.window.PutsTracks={cipher:{},'sem-chao':{}};
 const select=detail=>f.document.dispatchEvent(new CustomEvent('puts-sample-change',{detail}));
 const track=()=>new URL(f.location.href).searchParams.getAll('track');
 f.announce('file:presets/arrays.js');
 assert.deepEqual(track(),['cipher']);
 select('sem-chao');
 assert.deepEqual(track(),['sem-chao']);
 f.announce('file:presets/negroni-amber.js');
 await f.elements['share-current'].onclick();
 const url=new URL(f.copied[0]);
 assert.equal(url.searchParams.get('track'),'sem-chao');
 assert.equal(url.searchParams.get('preset'),'negroni-amber');
 assert.equal(url.searchParams.get('preset-seed'),'1337');
 assert.equal(url.hash,'#stage');
 assert.equal(url.href,f.location.href);
 select(null);
 assert.deepEqual(track(),[]);
 await f.window.PresetLinks.share();
 assert(!new URL(f.copied[1]).searchParams.has('track'));
 for(const invalid of ['constructor','rain','personal.wav','https://example.test/song.mp3']){
  select(invalid);
  assert.deepEqual(track(),[]);
 }
});
test('changing audio preserves pending visual settings and clears stale tracks on drafts',()=>{
 const f=setup('https://putsputs.com/?preset=arrays&variant=4&track=cipher#stage');
 f.window.PutsTracks={cipher:{},'sem-chao':{}};
 const select=detail=>f.document.dispatchEvent(new CustomEvent('puts-sample-change',{detail}));
 select('sem-chao');
 assert.equal(f.location.href,'https://putsputs.com/?preset=arrays&variant=4&track=sem-chao#stage');
 f.announce('file:presets/arrays.js');
 f.document.dispatchEvent(new Event('avs-editor-user-edit'));
 select(null);
 assert(!new URL(f.location.href).searchParams.has('track'));
 assert(f.elements['share-current'].disabled);
});
test('native share never repeats an unrecognized incoming track',async()=>{
 const calls=[],f=setup('https://putsputs.com/?track=unknown',{share:async payload=>calls.push(payload)});
 f.window.PutsTracks={cipher:{}};
 f.announce('file:presets/arrays.js');
 await f.window.PresetLinks.share();
 assert(!new URL(calls[0].url).searchParams.has('track'));
 f.document.dispatchEvent(new CustomEvent('puts-sample-change',{detail:'cipher'}));
 await f.window.PresetLinks.share();
 assert.equal(new URL(calls[1].url).searchParams.get('track'),'cipher');
});
test('local and edited presets clear stale public identity instead of sharing another shader',()=>{
 const f=setup();f.announce('file:presets/negroni-amber.js');f.announce('local:private');assert.equal(new URL(f.location.href).searchParams.has('preset'),false);assert.equal(f.elements['share-current'].disabled,true);
 f.announce('file:presets/shader-warp-stars.js');f.document.dispatchEvent(new Event('avs-editor-user-edit'));assert.equal(new URL(f.location.href).searchParams.has('preset'),false);
});
test('native sharing uses the current visual; cancelling does not copy unexpectedly',async()=>{
 const calls=[],f=setup(undefined,{share:async payload=>calls.push(payload)});f.announce('file:presets/negroni-amber.js');await f.window.PresetLinks.share();assert.equal(calls[0].url,f.location.href);assert.equal(calls[0].title,'Negroni');assert.equal(f.copied.length,0);
 const cancelled=setup(undefined,{share:async()=>{throw Object.assign(new Error(),{name:'AbortError'});}});cancelled.announce('file:presets/negroni-amber.js');await cancelled.window.PresetLinks.share();assert.equal(cancelled.copied.length,0);
});
test('clipboard failures expose a selectable link and native sharing failures fall back',async()=>{
 const f=setup(undefined,{share:async()=>{throw new Error('unavailable');},clipboard:{writeText:async()=>{throw new Error('denied');}}});f.announce('file:presets/negroni-amber.js');await f.window.PresetLinks.share();assert.equal(f.prompts[0][1],f.location.href);
});
test('browser navigation restores settings, holds the sequence and loads the linked preset',()=>{
 const f=setup();f.location.href='https://example.test/?preset=shader-warp-stars&visual-speed=.5&preset-seed=42';f.events.dispatchEvent(new Event('popstate'));assert.deepEqual(f.loaded,['hold','file:presets/shader-warp-stars.js']);assert.equal(f.elements['visual-speed'].value,'.5');assert.equal(f.elements['preset-seed'].value,'42');
});
test('array links combine one trajectory, piece and finish with independent switches',()=>{
 const read=model=>setup('http://localhost:7777/?preset=arrays&array-model='+model).window.PresetLinks.initialModel;
 for(const path of [0,1,2,4,8,16,32]){
  for(const piece of [0,64,128,256]){
   for(const finish of [0,512,1024,2048]){
    const value=path|piece|finish|4096|8192;
    assert.equal(read(value),value);
   }
  }
 }
 assert.equal(read(0),0);
 for(const invalid of [3,192,1536,262144,-1,'1.5'])assert.equal(read(invalid),undefined);
});

test('fractal links preserve one geometry, combined musical responses and both switches',()=>{
 const read=model=>setup('http://localhost:7777/?preset=fractal-julia&fractal-model='+model).window.PresetLinks.initialModel;
 for(const shape of [0,4,8,16,32,64,128,256,512]){
  for(const response of [0,1024,2048,3072,4096,8192,16384,49152,56320,65536,131072,262144,524288,1039360]){
   for(const flags of [0,1,2,3])assert.equal(read(shape|response|flags),shape|response|flags);
  }
 }
 for(const invalid of [12,9216,1048576,-1,'1.5'])assert.equal(read(invalid),undefined);
 assert.equal(setup('http://localhost:7777/?preset=fractal-mandelbrot').window.PresetLinks.initialModel,4);
});

test('MoGraph links preserve old geometry and reject conflicting variants',()=>{
 const links=query=>setup('http://localhost:7777/?preset='+query).window.PresetLinks;
 assert.equal(links('mograph-radial-bloom').initialPreset,'file:presets/mograph.js');
 assert.equal(links('mograph-radial-bloom').initialModel,128);
 assert.equal(links('mograph&mog-model=22530').initialModel,22530);
 assert.equal(links("mograph&mog-model=262144").initialModel,262144);
 for(const invalid of [96,6,12288,49152,262176,524288,-1])assert.equal(links('mograph&mog-model='+invalid).initialModel,undefined);
});

test('nebula family restores each old link and shares the selected variation',()=>{
 for(const [slug,model] of [['shader-nebular-afterglow',0],['shader-nebula-mandala',1],['shader-fractal-halo',2]]){
  const f=setup('http://localhost:7777/?preset='+slug+'&controls=1');
  assert.equal(f.window.PresetLinks.initialPreset,'file:presets/shader-nebula-family.js');
  assert.equal(f.window.PresetLinks.initialModel,model);
 }
 for(let model=0;model<3;model++){
  const f=setup('http://localhost:7777/?preset=shader-nebula-family&nebula-model='+model);
  assert.equal(f.window.PresetLinks.initialModel,model);
 }
 assert.equal(setup('http://localhost:7777/?preset=shader-nebula-family&nebula-model=3').window.PresetLinks.initialModel,undefined);
});

test('Turquoise Nebula opens Stellar Drift and keeps the optional galaxies',()=>{
 const read=query=>setup('http://localhost:7777/?preset='+query).window.PresetLinks;
 const old=read('motion-study-03');
 assert.equal(old.initialPreset,'file:presets/shader-nebula-drift.js');
 assert.equal(old.initialModel,4);
 for(const model of [0,2,4,6])assert.equal(read('shader-nebula-drift&drift-model='+model).initialModel,model);
 assert.equal(read('shader-nebula-drift&drift-model=5').initialModel,undefined);
});

test('Travessia links retain character choices while hidden and clear them on exit',()=>{
 const journey={world:'bruma',traveler:'0',pace:'sprint',character:'alien',action:'second'};
 const f=setup('http://localhost:7777/?preset=travessia',{},{
  journey,factoryOptions:()=>({})
 });
 f.announce('file:presets/travessia.js');
 let url=new URL(f.location.href);
 for(const [name,value] of Object.entries(journey))assert.equal(url.searchParams.get(name),value);
 journey.action='relief';
 f.document.dispatchEvent(new Event('avs-preset-model-change'));
 assert.equal(new URL(f.location.href).searchParams.get('action'),'relief');
 f.announce('file:presets/arrays.js');
 url=new URL(f.location.href);
 for(const name of ['world','traveler','pace','character','action'])assert.equal(url.searchParams.has(name),false);
});
