const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const context=vm.createContext({window:{},Path2D:class{ellipse(){}}});
for(const file of ['core','plates']){
 vm.runInContext(fs.readFileSync(require.resolve('../vfd-'+file+'.js'),'utf8'),context);
}
const {PutsVFD:V}=context.window;
const binHz=48000/4096,dt=1/60;
const update=(f,input,n=90)=>{
 for(let i=0;i<n;i++)f.update(input,dt,1,false);
};
function tone(frequency){
 const detailMagnitude=new Float32Array(2048);
 detailMagnitude[Math.round(frequency/binHz)]=.2;
 return {detailMagnitude,detailBinHz:binHz};
}
function art(id){
 const graphics={boxes:[],labels:[],characters:[],paths:[],arcs:[]};
 for(const [name,group] of [['box','boxes'],['label','labels'],['character','characters'],['path','paths'],['arc','arcs']]){
  graphics[name]=(...args)=>graphics[group].push(args);
 }
 for(const name of ['segment','poly'])graphics[name]=()=>{};
 V.plates[id](graphics);
 return graphics;
}
const mark=(plate,name)=>plate.labels.find(([text])=>text===name)?.[5]??plate.labels.find(([text])=>text===name)?.[4];
const sample=(plate,x,y)=>plate.boxes.find(([left,top])=>left===x&&top===y)?.[5];
const stereo=(left,right,correlation=0)=>({level:Math.max(left,right),stereo:{available:true,left:{rms:left},right:{rms:right},correlation}});

test('Each printed centre owns exactly one band with an unbroken geometric crossover',()=>{
 for(const [id,centres] of Object.entries(V.panelCenters)){
  function levels(hz){
   const f=V.signals();
   f.setModel(id);
   update(f,tone(hz));
   return f.panel[id].bands;
  }
  centres.forEach((hz,i)=>{
   const values=levels(hz);
   assert.ok(values[i]>.9,id+' '+hz);
   assert.equal(values.filter(v=>v>0).length,1,id+' '+hz+' leaked onto a neighbour');
   if(i===0)return;
   const midpoint=Math.sqrt(centres[i-1]*hz);
   assert.ok(levels((Math.ceil(midpoint/binHz)-1)*binHz)[i-1]>.9,id+' left edge');
   assert.ok(levels(Math.ceil(midpoint/binHz)*binHz)[i]>.9,id+' right edge');
  });
 }
});

test('Spectral filters add bin power in their own range and clear local state on mount',()=>{
 const f=V.signals();
 f.setModel('five');
 const detailMagnitude=new Float32Array(2048);
 const centre=Math.round(400/binHz);
 detailMagnitude[centre]=.005;
 update(f,{detailMagnitude,detailBinHz:binHz});
 const single=f.panel.five.bands[1];
 detailMagnitude[centre+1]=.005;
 update(f,{detailMagnitude,detailBinHz:binHz});
 assert.ok(f.panel.five.bands[1]>single);
 assert.equal(f.panel.five.bands.filter(v=>v>0).length,1);
 f.setModel('azure');
 f.setModel('five');
 assert.ok(f.panel.five.bands.every(v=>v===0));
 assert.ok(f.panel.five.peaks.every(v=>v===0));
});

test('Sustained signals retain headroom across spectrum, RMS and peak displays',()=>{
 const f=V.signals();
 f.setModel('five');
 f.useMatrix=true;
 const input=tone(400);
 input.level=.30;
 const gain=1.5;
 for(let i=0;i<90;i++)f.update(input,dt,gain,false);
 const hotBand=f.panel.five.bands[1],hotMatrix=Math.max(...f.matrix);
 assert.ok(hotBand>.9&&hotBand<.99);
 assert.ok(hotMatrix>.9&&hotMatrix<.99);
 assert.ok(f.vu[0]>.9&&f.vu[0]<1);
 update(f,input);
 assert.ok(f.panel.five.bands[1]<hotBand);
 assert.ok(Math.max(...f.matrix)<hotMatrix);
 assert.ok(f.vu[0]>.5&&f.vu[0]<.75);
 assert.ok(f.bar[0]>.5&&f.bar[0]<1);
 assert.ok(f.bands[32]>.65&&f.bands[32]<1);
 update(f,{},240);
 assert.ok(f.panel.five.peaks[1]<.001&&f.bar[0]<.001&&f.vu[0]===0);
});

test('Trilogy lights the correct signed threshold at reference and holds a right-channel peak',()=>{
 const trilogy=art('trilogy');
 const zero=sample(trilogy,869,64),rightZero=sample(trilogy,869,115);
 const rightPeak=sample(trilogy,874,131),leftPeak=sample(trilogy,874,80);
 const hold=mark(trilogy,'HOLD');
 for(const [level,on] of [[V.referenceLevel-.00001,0],[V.referenceLevel,1],[V.referenceLevel+.00001,1]]){
  const f=V.signals();
  f.setModel('trilogy');
  update(f,stereo(level,0),300);
  assert.equal(zero(f),on);
  assert.equal(rightZero(f),0);
 }
 const f=V.signals();
 update(f,stereo(0,V.referenceLevel),1);
 assert.equal(rightZero(f),1);
 update(f,stereo(0,0),14);
 assert.equal(zero(f),0);
 assert.equal(rightZero(f),0);
 assert.equal(leftPeak(f),0);
 assert.equal(rightPeak(f),1);
 assert.ok(hold(f)>.5);
 update(f,stereo(0,0),180);
 assert.equal(rightPeak(f),0);
 assert.ok(hold(f)<.2);
});

test('VU measures RMS and peak programs respond to a short transient independently',()=>{
 const f=V.signals();
 const waveform=new Float32Array(1024);
 waveform[150]=1;
 update(f,{stereo:{available:true,left:{rms:0},right:{waveform,rms:1/32},correlation:0}},1);
 assert.equal(f.peakDb[0],-Infinity);
 assert.ok(f.peakDb[1]>6);
 assert.ok(f.vu[1]<.2);
 assert.equal(f.balance,1);
 const receiver=art('receiver'), tuner=art('tuner');
 assert.ok(mark(receiver,'PEAK')(f)>.7);
 assert.equal(sample(tuner,995,178)(f),1);
});

test('Trilogy reads all 19 dominant centre frequencies with units and delayed history',()=>{
 const trilogy=art('trilogy');
 const read=trilogy.characters.filter(([,y])=>y===216).map(([, , , ,value])=>value);
 const decimal=sample(trilogy,1013,260);
 for(const hz of V.panelCenters.trilogy){
  const f=V.signals();
  f.setModel('trilogy');
  update(f,tone(hz),6);
  assert.equal(read.map(digit=>digit(f)).join(''),'----');
  update(f,tone(hz),90);
  const number=hz>=1000?(hz/1000).toFixed(1).replace('.',''):String(hz);
  assert.equal(read.map(digit=>digit(f)).join('').trim(),number,String(hz));
  assert.equal(decimal(f),+(hz>=1000));
  assert.equal(mark(trilogy,'k')(f),+(hz>=1000));
  update(f,tone(0),150);
  assert.equal(read.map(digit=>digit(f)).join(''),'----');
  assert.equal(decimal(f),0);
 }
});

test('Transport respects pause, seek to zero and sources without a playback counter',()=>{
 const f=V.signals();
 context.window.avsPlayer={playbackTime:26,sequenceTrack:{},isPaused:false,isPlaying:true};
 update(f,{audioMode:'live'},1);
 assert.equal(f.transportState,'playing');
 assert.equal(f.transport,26);
 Object.assign(context.window.avsPlayer,{isPaused:true,isPlaying:false});
 update(f,{audioMode:'live'},1);
 assert.equal(f.transportState,'paused');
 assert.equal(f.transport,26);
 context.window.avsPlayer.playbackTime=0;
 update(f,{audioMode:'live'},1);
 assert.equal(f.transport,0);
 update(f,{audioMode:'remote',level:1},90);
 assert.equal(f.transportState,'idle');
 assert.equal(f.transport,0);
 delete context.window.avsPlayer;
});

test('Channel mode and phase distinguish an absent source, a shared signal and an L/R measurement',()=>{
 const f=V.signals();
 update(f,{},1);
 assert.equal(f.channelMode,'');
 assert.equal(f.phaseValid,false);
 update(f,{level:.15},1);
 assert.equal(f.channelMode,'MONO');
 assert.equal(f.phaseValid,false);
 update(f,stereo(.15,0,1),1);
 assert.equal(f.channelMode,'STEREO');
 assert.equal(f.phaseValid,false);
 for(const rho of [1,0,-1]){
  update(f,stereo(.15,.15,rho));
  assert.equal(f.phaseValid,true);
  assert.ok(Math.abs(f.correlation-rho)<.001);
 }
});

test('Fase separates the two signs, reads the same value on the arc and digits and blanks invalid input',()=>{
 const plate=art('reactor'),f=V.signals();
 f.setModel('reactor');
 const scale=plate.arcs.filter(([, ,r])=>r===218);
 const read=()=>plate.characters.slice(0,4).map(c=>c[4](f)).join('');
 const plus=sample(plate,549,256),point=sample(plate,594,282);
 const peak=()=>scale.filter(c=>c[7](f)>1);
 for(const rho of [-1,-.5,0,.5,1]){
  update(f,{},1);
  update(f,stereo(.3,.1,rho),1);
  assert.equal(peak().length,1);
  const [, , ,start,end]=peak()[0];
  assert.ok(Math.abs((start+end)/2-(-Math.PI/2+rho*.75*Math.PI))<1e-6);
  assert.equal(read(),(rho?'-':' ')+String(Math.abs(rho)*100).padStart(3,'0'));
  assert.equal(plus(f),+(rho>0));
  assert.equal(point(f),1);
 }
 for(const input of [{level:.1},stereo(.1,0,1),stereo(.1,.1,NaN),{...stereo(.1,.1,1),audioMode:'silence'}]){
  update(f,input,1);
  assert.equal(peak().length,0);
  assert.doesNotMatch(read(),/\d/);
  assert.equal(point(f)+plus(f),0);
 }
});

test('A quiet opposite tail cannot outweigh a loud stereo transient, and silence resets the measurement',()=>{
 const f=V.signals();
 update(f,stereo(.25,.25,1),1);
 update(f,stereo(.001,.001,-1),12);
 assert.ok(f.correlation>.99);
 update(f,{audioMode:'silence'},1);
 update(f,stereo(.01,.01,-1),1);
 assert.equal(f.correlation,-1);
});


test('Trilogy counter rolls at 100 minutes and balance reaches both physical endpoints',()=>{
 const trilogy=art('trilogy');
 const read=trilogy.characters.filter(([,y])=>y===506).map(([, , , ,value])=>value);
 const counter=seconds=>read.map(digit=>digit({transport:seconds})).join('');
 assert.deepEqual([0,59,61,5999,6000].map(counter),['0000','0059','0101','9959','0000']);
 const balance=trilogy.boxes.filter(([,y])=>y===427).map(box=>box[5]);
 assert.equal(balance.length,17);
 for(const [channels,position] of [[[.5,0],0],[[.5,.5],8],[[0,.5],16]]){
  const f=V.signals();
  update(f,stereo(...channels),1);
  assert.equal(balance.findIndex(drive=>drive(f)>.8),position);
  assert.equal(balance.filter(drive=>drive(f)>.8).length,1);
 }
 const cables=new Set(trilogy.paths.map(([,path])=>path));
 assert.ok(cables.has('M771,451L829,451'));
 assert.ok(cables.has('M625,542L652,542L652,520L677,520'));
 assert.ok(cables.has('M652,542L652,564L677,564'));
 assert.deepEqual(trilogy.labels.find(([text])=>text==='0 dB REF').slice(1,4),[895,143,14]);
});

test('Every title scrolls according to the number of glyph positions on its plate',()=>{
 for(const [id,width] of Object.entries(V.captionWidths)){
  const f=V.signals();
  f.setModel(id);
  const exceedsWidth='ABCDEFGHIJKLMNOPQR'.slice(0,width+1);
  update(f,{sourceName:exceedsWidth},1);
  assert.equal(f.caption.slice(0,width),exceedsWidth.slice(0,width),id);
  update(f,{sourceName:exceedsWidth},70);
  assert.equal(f.caption.slice(0,width),exceedsWidth.slice(1),id);
  const fits='ABCDEFGHIJKLMNOPQ'.slice(0,width);
  update(f,{sourceName:fits},150);
  assert.equal(f.caption,fits,id);
  for(let i=0;i<80;i++)f.update({sourceName:exceedsWidth},dt,1,true);
  assert.equal(f.caption,exceedsWidth,id);
 }
});

test('DIN 80 switches the old 14-segment word off in the first frame of a title change',()=>{
 const f=V.signals(),plate=V.makePlate('wide',1337);
 const h=V.hardware(plate.cells,1337);
 const options={age:0,instability:0,vibration:0,calm:false,persistence:1};
 f.setModel('wide');
 const firstGlyph=plate.cells.filter(c=>c.digital&&c.bounds[0]>=270&&c.bounds[0]<302&&
  c.bounds[1]>=295&&c.bounds[1]<347);
 assert.equal(firstGlyph.length,14);
 update(f,{sourceName:'AUDIO'},1);
 h.update(f,.1,options);
 const a=firstGlyph.map(c=>c.drive(f));
 update(f,{sourceName:'KNOB'},1);
 h.update(f,1/120,options);
 const k=firstGlyph.map(c=>c.drive(f));
 assert.ok(a.some((bit,i)=>bit&&!k[i]));
 assert.ok(k.some((bit,i)=>bit&&!a[i]));
 firstGlyph.forEach((c,i)=>{
  if(k[i])assert.ok(c.level>.85,'new electrode '+i+' stays lit');
  else assert.ok(c.level<.02,'old electrode '+i+' goes out');
 });
});

test('A frozen analysis step does not poison instantaneous peak attack',()=>{
 const f=V.signals();
 f.setModel('trilogy');
 const input=stereo(.18,.25);
 f.update(input,0,1,false);
 assert.deepEqual(Array.from(f.bar),[0,0]);
 assert.ok(f.peakDb.every(db=>db===-Infinity));
 f.update(input,dt,1,false);
 const peaks=Array.from(f.peakDb);
 assert.ok(peaks.every(Number.isFinite));
 f.update(stereo(.4,.1),0,1,false);
 assert.deepEqual(Array.from(f.peakDb),peaks);
 assert.ok(f.bands.every(Number.isFinite));
});

test('Display clicks cycle only authored readouts and recover the saved mode on mount',()=>{
 const f=V.signals();
 function clickCycle(id,expected){
  f.setModel(id);
  const input={presetParams:{tubeInfo:0},mouse:{inside:true,clicked:true}};
  for(const mode of expected){
   update(f,input,1);
   assert.equal(f.info,mode,id);
  }
 }
 clickCycle('trilogy',[1,0]);
 clickCycle('observatory',[1,3,0]);
 clickCycle('deck',[1,2,3,0]);
 clickCycle('scope',[0]);
 update(f,{presetParams:{tubeInfo:3}},1);
 assert.equal(f.info,0);
 f.setModel('observatory');
 update(f,{presetParams:{tubeInfo:3}},1);
 assert.equal(f.info,3);
});

test('Phosphor clears promptly at normal speed and persistence still scales the tail',()=>{
 function tail(rate,persistence){
  const g=V.plate(42),f=V.signals();
  for(let i=0;i<32;i++)g.box(i*2,0,1,1,'mint',0);
  for(const c of g.cells)c.level=1;
  const h=V.hardware(g.cells,42);
  for(let i=0;i<rate/10;i++)h.update(f,1/rate,{age:0,instability:0,vibration:0,persistence});
  return Math.max(...g.cells.map(c=>c.level));
 }
 const normal=tail(60,1);
 assert.ok(normal>.05&&normal<.12);
 assert.ok(Math.abs(normal-tail(120,1))<1e-6);
 assert.ok(tail(60,2)>normal*2);
});

test('Fine moves both traces under a sustained signal and keeps L/R independent',()=>{
 const f=V.signals(),g=art('fine');
 f.setModel('fine');
 const input={...stereo(.22,0),bass:.38,mid:.31,treble:.23,dt};
 const dots=g.boxes.filter(([x])=>x>=408);
 assert.equal(dots.length,112*38);
 const read=()=>dots.map(box=>box[5](f));
 update(f,input);
 const first=read();
 assert.equal(sample(g,126,331)(f,{level:0}),1);
 assert.equal(sample(g,126,355)(f,{level:0}),0);
 update(f,input,12);
 const next=read();
 for(const trace of [1,.64]){
  const changed=next.filter((v,i)=>Math.abs(v-trace)<.01&&first[i]<.4);
  assert.ok(changed.length>40,trace+' moved to fresh dots');
 }
});

test('Prism EQ, held peaks and delayed DSP taps use the 19 printed bands',()=>{
 const f=V.signals();
 f.setModel('prism');
 const bank=f.panel.prism;
 bank.bands[0]=.5;
 V.prismSelect(f,144,292);
 assert.equal(V.prismLevel(f,0),.67);
 V.prismSelect(f,144,196);
 assert.equal(V.prismLevel(f,0),.5);
 bank.peaks[0]=.75;
 assert.equal(V.prismLevel(f,0,true),.75);
 V.prismSelect(f,1056,244);
 assert.equal(V.prismLevel(f,0),.72);
 V.prismSelect(f,1056,292);
 bank.history[2][0]=1;
 assert.equal(V.prismLevel(f,0),.78);
 V.prismSelect(f,1056,340);
 bank.history[1][2]=1;
 assert.equal(V.prismLevel(f,0),.85);
 f.setModel('fine');f.setModel('prism');
 assert.equal(V.prismLevel(f,0,true),0);
});
