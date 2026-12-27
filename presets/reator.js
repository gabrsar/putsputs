// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// ÍCARO / performance HUD • the signal, its flight through the reactor and its optical print.
/* global p, a, s */
const {sin,cos,PI,exp,min,max,abs,floor,round,pow}=Math,tau=PI*2;
const opts=a.presetParams??{},gain=opts.reactorGain??1;
const dt=min(.1,max(0,a.analysisDt??a.dt??0)),quiet=!(a.level>.0001),calm=!!a.reducedMotion;
const clamp=x=>min(1,max(0,x)),mix=(x,y,t)=>x+(y-x)*t;
const follow=(x,y,rise,fall)=>mix(x,y,-Math.expm1(-dt/(y>x?rise:fall)));
const scale=min(p.width,p.height)/1000,W=p.width/scale,H=p.height/scale,port=H>W*1.16;
const red='#ff2418',acid='#ff5336',white='#fff8e8',steel='#677377',dark='#20292b';
const count=64,history=320,rate=220,faultInterval=10;
// The URL numbers are stable, including gaps left by retired scenes.
const displays={
 // legend, title, renderer, side rail, fault, glass, roll, perspective, pitch
 1:['OSC','',oscillators,1,0,[744,316,.02,1],.065,-.09,-.042],
 3:['RFT','',rupture,4,0,[272,614,-.79,.84],.015,-.035,.022],
 4:['DUMP','MEMORY',dump,6,3,[313,334,.52,.84],-.05,-.101,.062],
 9:['FIX','VECTOR',triangulate,1,4,[686,688,-.96,.71],.056,-.052,.022],
 11:['X/Y','PHASE',phaseOrbit,3,1,[740,352,1.21,.71],.017,.007,.02],
 12:['DRIFT','SPECTRUM',frequencyDrift,8,5,[278,765,.19,1.04],.05,-.07,.054],
 14:['LHC','COLLIDER',collider,4,6,[288,364,1.47,.69],-.036,.033,-.022],
 15:['MASS','SPECTRUM',massSector,1,5,[672,714,.78,.86],-.018,-.044,.029]
};
const modelId=Number(opts.model??0);
const requested=modelId===0||Object.hasOwn(displays,modelId)?modelId:1;
const rhythm=requested===0;
const names=['REACTOR','SQUARE','TRIANGLE','SAWTOOTH','SINE'];
if(!s.base){
 s.base=document.createElement('canvas');s.paper=document.createElement('canvas');
 s.lens=makeLens();
 s.dispose=()=>{
  s.lens?.dispose();
  for(const tile of [s.paper,s.base,...(s.plates?.values()??[])])if(tile)tile.width=tile.height=0;
  s.base=s.paper=s.glass=s.glassKey=s.plates=s.letters=s.lens=s.unit=null;
 };
}
if(s.unit?.model!==requested){
 s.unit={model:requested,mem:newMemory(),effects:newEffects(),fault:-10,faultCount:0,lastOpportunity:-10,kind:0,scene:(requested||1)-1,
  viewAge:0,view:0,edit:-10,take:0,cue:0,cueAge:0,stock:0,stockSince:0,force:0,
  reel:Object.keys(displays).map(Number).filter(id=>id!==1),
  t:0,clock:0,live:0,level:0,rms:0,heat:0,hit:0,previous:0,fire:-5,waves:[],
  bands:new Float32Array(count),envelope:[0,0,0],mean:[0,0,0],old:[0,0,0],reference:[.13,.082,.052],
  lines:Array.from({length:3},()=>new Float32Array(history)),energy:new Float32Array(history),
  head:0,carry:0,phase:[0,.22,.68],serial:0,mode:0,cut:-5,shot:0,director:0,beat:0};
}
const v=s.unit;
if(dt>0)advance();
const model=v.scene,selected=model+1;
const [code,tag,drawScene,rail,,wear,bank,slope,pitch]=displays[selected];
const scaleStyle=opts.reactorRail||rail;
const power=v.heat,hit=v.hit,[bass,mid,high]=v.envelope,T=v.clock;
const flash=calm?0:exp(-max(0,v.t-v.fire)*12)*v.beat,turn=calm?0:exp(-(v.t-v.cut)*8);
const eye=calm?0:clamp(v.live*2);
function wave(id,t){
 if(id===1)return t<.5?1:-1;
 if(id===2)return 1-4*abs(t-.5);
 if(id===3)return 2*t-1;
 if(id===4)return sin(t*tau);
 return sin(t*tau)*.74+sin(t*tau*3)*.17+sin(t*tau*5)*.09;
}
// Share the beat grid, but give the lens a slower phrase than the instrument.
// Columns are impact, camera drift, focus, colour separation, light and scan.
function newEffects(){
 const looks={
  impact:[.76,.09,.08,0,.12,0],
  drift: [.12,.86,.16,0,.04,0],
  focus: [0,.22,.82,.05,0,0],
  prism: [.08,0,.04,.76,.12,0],
  light: [.21,.05,0,0,.86,.12],
  scan:  [0,.09,0,.12,.1,.83],
  rest:  [0,0,0,0,0,0]
 };
 const lead=({3:'light',4:'scan',9:'drift',11:'prism',12:'focus',14:'drift',15:'scan'})[requested]??'impact';
 return {looks,lead,remaining:Object.keys(looks).filter(name=>name!==lead),round:0,energy:0,
  time:0,beats:0,span:6,fade:1.4,amount:.88,peakAt:-100,peakIndex:0,
  from:new Float32Array(6),levels:new Float32Array(6)};
}
function directEffects(strike,onset){
 if(quiet||calm)return;
 const e=v.effects,r=a.rhythm??{};
 const beat=r.confidence>.42&&r.bpm>0?max(.31,min(.76,60/r.bpm)):.48;
 // Smooth the background motion separately from the sharp beat response.
 e.energy=follow(e.energy,v.heat,.36,.72);
 e.time+=dt;e.beats+=dt/beat;
 const [lo,body,hi]=v.envelope;
 // Draw without replacement. Spectral accents bias the next look without
 // letting a bass-heavy track keep the same treatment for the whole song.
 if(e.beats>=e.span&&(strike||e.beats>=e.span+1)){
  if(!e.remaining.length)e.remaining=Object.keys(e.looks);
  const rand=labRandom(Math.imul(++e.round,0x9e3779b1)^Math.imul(requested,0x85ebca6b));
  const trend=r.energyTrend||0;
  const bias={impact:lo,drift:body,focus:1-hi,prism:hi,light:lo+trend,scan:hi+body*.25,rest:1-v.heat-trend};
  let best=-Infinity,index=0;
  for(let i=0;i<e.remaining.length;i++){
   const name=e.remaining[i];
   const score=rand()+.48*clamp(bias[name]);
   if(name!==e.lead&&score>best){best=score;index=i;}
  }
  e.from.set(e.levels);e.lead=e.remaining.splice(index,1)[0];
  e.beats=0;e.span=e.lead==='rest'?4:rand()<.36?4:rand()<.78?6:8;
  e.fade=1.1+.9*rand();e.amount=.72+.26*rand();
 }
 const target=e.looks[e.lead];
 // A full-strength accent is reserved for a real transient, between cuts.
 // Give the tenfold-rarer signal failures the entire screen when they fire.
 const clear=v.t-v.fault>.95&&v.t-v.mem.crash>6.3&&v.t-v.edit>.48;
 if(clear&&strike&&onset>.8&&v.heat>.45&&e.beats>e.fade&&e.beats<e.span-.5&&
    e.lead!=='rest'&&e.time>4&&e.time-e.peakAt>=18){
  e.peakAt=e.time;e.peakIndex=target.indexOf(max(...target));
 }
 const x=clamp(e.beats/e.fade),blend=x*x*(3-2*x);
 const since=e.time-e.peakAt;
 const accent=!clear?0:e.peakIndex===0?exp(-since*7):since<.54?sin(PI*since/.54)**2:0;
 for(let i=0;i<target.length;i++){
  const level=mix(e.from[i],target[i]*e.amount,blend);
  e.levels[i]=i===e.peakIndex?mix(level,1,accent):level;
 }
}
// Cuts follow measured attacks. Use the shared phase only when it is reliable.
// Hold a wide shot across a rest. A sustained note earns a slower change of view.
function direct(strike,onset,leader){
 if(quiet)return;
 const r=a.rhythm??{},locked=r.confidence>.42&&r.bpm>0;
 const beat=locked?max(.31,min(.76,60/r.bpm)):.46;
 const punch=clamp(v.heat*.75+onset*.43+max(0,r.energyTrend||0)*.44);
 v.viewAge+=dt;
 const age=v.viewAge;
 const accents=strike&&(onset>.35||r.beatPulse>.28);
 if(calm){
  if(!rhythm||age<7)return;
  v.cueAge=0;v.cue=0;
 }else if(rhythm){
  // Keep the original musical cues, but cut on every third one. The camera
  // continues its move through the other two without restarting the shot.
  v.cueAge+=dt;
  const beats=[3,2,1,2,1,2,1,2,2,1,2,1,2.5][v.cue%13];
  const target=beat*beats*(1.13-.35*punch);
  const earliest=max(.55,target*.85);
  const downbeat=locked&&r.phaseConfidence>.51&&r.beatPulse>.42&&r.activity>.17;
  if(!((accents||downbeat)&&v.cueAge>=earliest)&&v.cueAge<max(2.4,target+1.25))return;
  v.cueAge=0;
  if(++v.cue%3!==0)return;
 }else if(!(accents&&age>2.35)&&age<5.35)return;
 v.viewAge=0;v.take++;v.edit=v.t;
 if(rhythm){
  // Exhaust each reel once, using the leading frequency to choose the next lens.
  if(!v.reel.length)v.reel=Object.keys(displays).map(Number);
  const reel=v.reel;
  const preferred=leader<16?[14,3,15]:leader<40?[1,9,11]:[4,12,11];
  const phase=v.take+(a.seed>>>0);
  let slot=reel.indexOf(preferred[phase%3]);
  if(slot<0||reel[slot]===v.scene+1)slot=(leader+phase*5)%reel.length;
  if(reel[slot]===v.scene+1)slot=(slot+1)%reel.length;
  v.scene=reel.splice(slot,1)[0]-1;
 }
 const seq=v.take;
 v.view=calm?0:rhythm?[0,1,3,2,4,0,5,2,1,0,4,3,2][seq%13]:[0,2,0,1,4,0,3][seq%7];
 const stock=calm?0:rhythm?[0,1,1,2,0,0,3,1,0,2,0][seq%11]:[0,1,0,0,2,0,3,0][seq%8];
 if(stock!==v.stock){v.stock=stock;v.stockSince=v.t;}
 v.force=punch;
}
function advance(){
 const fft=a.spectrum??[],bin=a.binHz||23.4375,peaks=[0,0,0],levels=[a.bass||0,a.mid||0,a.treble||0];
 // The display FFT is logarithmic and can be nearly solid on mastered music.
 // Integrate the linear magnitudes for dynamics, with an independent decay per band.
 const detailed=a.audioMode!=='demo'&&a.detailMagnitude?.length&&a.detailBinHz;
 const powerBins=[0,0,0];
 let leader=0,best=0;
 for(let j=0;j<count;j++){
  const lo=28*pow(580,j/count),hi=28*pow(580,(j+1)/count);
  let value=0;
  if(!quiet)for(let k=max(1,round(lo/bin));k<=min(fft.length-1,round(hi/bin));k++)value=max(value,fft[k]);
  const b=lo<230?0:lo<3600?1:2;
  peaks[b]=max(peaks[b],value);
  let target;
  if(detailed){
   let sum=0;
   const first=max(1,Math.ceil(lo/detailed)),last=min(a.detailMagnitude.length,Math.ceil(hi/detailed));
   if(!quiet)for(let k=first;k<last;k++)sum+=a.detailMagnitude[k]**2;
   powerBins[b]+=sum;
   const binPower=last>first?Math.sqrt(sum):quiet?0:a.detailMagnitude[first]||0;
   const weight=[3.6,5.3,6.1][b];
   target=1-exp(-gain*weight*binPower/max(.005,v.reference[b]));
  }else target=1-exp(-gain*value*(2.5+b*.85));
  if(target-v.bands[j]>best){leader=j;best=target-v.bands[j];}
  v.bands[j]=follow(v.bands[j],target,.012,.112);
 }
 const volume=quiet?0:clamp(1-exp(-gain*4.15*a.level));
 const onset=quiet?0:clamp(max((volume-v.previous)*2.7,best*.94,a.rhythm?.onset??0,
  (a.rhythm?.phaseConfidence??0)>.3?(a.rhythm.beatPulse??0)*.78:0));
 v.previous=volume;v.rms=follow(v.rms,quiet?0:a.level,.026,.16);
 v.level=follow(v.level,volume,.013,.14);
 v.live=follow(v.live,quiet?0:clamp(volume*2.1+.15),.018,.38);
 for(let j=0;j<3;j++){
  const amplitude=Math.sqrt(powerBins[j]);
  v.reference[j]=follow(v.reference[j],max(.004,amplitude),.053,2.8);
  const raw=quiet?0:detailed?clamp(gain*amplitude/(v.reference[j]*1.06)):
    1-exp(-gain*(levels[j]+peaks[j]*.58)*(2.81+j*1.34));
  const edge=clamp(.22+4*(raw-v.mean[j])+onset*.47);
  v.mean[j]=follow(v.mean[j],raw,.27,.43);
  v.old[j]=v.envelope[j];
  const accent=j===1?.1+.92*edge:j===0?.49+.64*edge:.27+.91*edge;
  v.envelope[j]=follow(v.old[j],clamp(raw*accent*1.24),.011,[.145,.077,.069][j]);
 }
 v.heat=follow(v.heat,clamp(.51*v.level+.34*v.envelope[0]+.20*v.envelope[1]),.046,.26);
 v.hit=max(onset,v.hit*exp(-dt/.108));
 v.t+=dt;
 // The host has already integrated tempo into visual time. Use real time for stored audio.
 const travel=min(.25,max(0,a.dt??dt))*(.63+v.heat*.92+v.hit*.45)*(quiet?v.live:1);
 v.clock+=travel*(calm?.18:1);
 if(!quiet)v.director+=dt;
 const strike=onset>.23&&v.t-v.fire>.185;
 if(strike){
  v.fire=v.t;v.serial++;v.beat=onset;
  v.waves.push({born:v.t,band:leader,force:onset,shape:v.mode,angle:v.serial*2.39996});
 }
 // A cut changes only the pen. The old shape must be allowed to run off the glass.
 const hold=v.shot?5.28:2.65;
 if(!quiet&&v.director>=hold&&(strike||v.director>hold+1.1)){
  v.cut=v.t;v.shot++;v.director=0;v.mode=(v.mode+1)%names.length;
 }
 sampleMusic(onset);
 direct(strike,onset,leader);
 if(v.scene===3){
  const m=v.mem;
  if(m.resetPending&&v.t-m.crash>=5.2){
   Object.assign(m,newMemory(),{average:m.average,crash:m.crash,crashCount:m.crashCount,lastCluster:m.lastCluster,resetPending:false});
   v.view=v.viewAge=v.stock=0;
   v.edit=v.fault=-10;
  }
  m.base=0;m.focus=null;m.changed=-9;
  const level=quiet?0:a.level;
  const loud=level>max(.035,m.average*1.62);
  const spike=loud&&onset>.48;
  m.average=follow(m.average,level,2.4,3.2);
  if(calm)m.cluster.length=0;
  if(!calm&&spike&&!m.above&&v.t-m.lastPeak>.115&&v.t-m.lastCluster>5&&!m.resetPending){
   m.lastPeak=v.t;
   m.cluster=m.cluster.filter(t=>v.t-t<1.06);
   m.cluster.push(v.t);
   if(m.cluster.length===3){
    m.lastCluster=v.t;m.cluster.length=0;
    if(++m.crashCount%faultInterval===0){
     m.crash=v.t;m.resetPending=true;m.pointer=m.total*8;
    }
   }
  }
  m.above=loud&&(m.above||spike);
 }
 // Count eligible events on their original cooldown, including the nine we skip.
 if(!calm&&!quiet&&v.t-v.edit>.28&&v.t-v.cut>.34&&v.t-v.lastOpportunity>.91){
  const kind=displays[v.scene+1][4];
  if((kind===3&&v.mem.lastMiss===v.t)||
     (kind!==3&&strike&&(kind===5?v.envelope[2]>.2:kind===6?v.envelope[0]>.26:onset>.38))){
   v.lastOpportunity=v.t;
   if(++v.faultCount%faultInterval===0){
    v.kind=kind;v.fault=v.t;v.faultScene=v.scene;v.faultPos=.17+.63*(leader/63);
   }
  }
 }
 directEffects(strike,onset);
 while(v.waves.length&&v.t-v.waves[0].born>1.9)v.waves.shift();
 v.carry+=dt*rate;
 const n=floor(v.carry);v.carry-=n;
 for(let i=1;i<=n;i++){
  v.head=(v.head+1)%history;v.energy[v.head]=clamp(.26*v.level+.31*v.envelope[0]+.21*v.envelope[1]+.22*v.envelope[2]+.15*v.hit);
  for(let b=0;b<3;b++){
   v.phase[b]=(v.phase[b]+[4.6,2.55,6.2][b]*(.68+.51*v.level+.26*v.hit)/rate)%1;
   const e=mix(v.old[b],v.envelope[b],i/n);
   v.lines[b][v.head]=e<.001?0:e*wave(v.mode,v.phase[b]);
  }
 }
}
function read(b,j){return v.lines[b][(v.head+history-j)%history];}
const density=a.directWebGL?(a.shaderScale??1):(p.drawingContext?.canvas.width/p.width||1);
const width=max(1,round(p.width*density)),height=max(1,round(p.height*density));
const overscan=1.24;
const elapsed=v.t-v.mem.crash;
const interrupted=selected===4&&!calm&&elapsed<6.15;
const panic=interrupted&&elapsed<5.2?1:0;
const reboot=interrupted&&!panic;
const damage=panic*floor(clamp((elapsed-.46)/3.25)*16)/16;
const print=selected===4?min(720*overscan/min(width,height),1588/max(width,height)):min(1.28,2450/max(width,height));
const sw=max(1,round(width*print)),sh=max(1,round(height*print));
let g=s.base.getContext('2d',{alpha:false});
function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
function ink(path,col,k=1,alpha=1){
 if(alpha<.002)return;
 const prev=g.globalAlpha;g.globalAlpha=prev*min(1,alpha);g.lineWidth=k;g.strokeStyle=col;g.stroke(path);g.globalAlpha=prev;
}
function seg(x,y,u,w,col,k=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(u,w);g.strokeStyle=col;g.lineWidth=k;g.stroke();
}
function arc(x,y,r,t,u,col,k=1){
 g.beginPath();g.arc(x,y,r,t,u);g.strokeStyle=col;g.lineWidth=k;g.stroke();
}
// Single-stroke industrial lettering. One set of paths for both the glass
// legends and the drum counters, with proportional spacing only in titles.
function lettering(){
 const strokes={
  A:'M0 10L3 0H4L7 10M1.4 6.3H5.6',B:'M0 0H4Q6.2 0 6.2 2.3Q6.2 4.8 4 4.8H0M0 0V10H4Q6.6 10 6.6 7.4Q6.6 4.8 4 4.8',
  C:'M6.5 2.6Q6.5 0 3.4 0Q0 0 0 3.4V6.6Q0 10 3.4 10Q6.5 10 6.5 7.4',
  D:'M0 0H3Q6.5 0 6.5 3.6V6.4Q6.5 10 3 10H0Z',E:'M6 0H0V10H6M0 4.8H5.1',F:'M6 0H0V10M0 4.8H5.1',
  G:'M6.6 2.5Q6.6 0 3.3 0Q0 0 0 3.2V6.8Q0 10 3.3 10Q6.6 10 6.6 7V5.5H3.9',
  H:'M0 0V10M6.5 0V10M0 4.8H6.5',I:'M0 0V10',J:'M5.8 0V7Q5.8 10 2.8 10Q0 10 0 7.5',
  K:'M0 0V10M0 6.3L6 0M2.4 3.9L6.4 10',L:'M0 0V10H5.8',M:'M0 10V0L4 7.5L8 0V10',N:'M0 10V0L6.6 10V0',
  O:'M0 3.5Q0 0 3.5 0Q7 0 7 3.5V6.5Q7 10 3.5 10Q0 10 0 6.5Z',
  P:'M0 10V0H3.5Q6.4 0 6.4 2.9Q6.4 5.8 3.5 5.8H0',Q:'M4.4 7L7.7 10.5',
  R:'M0 10V0H3.8Q6.4 0 6.4 2.7Q6.4 5.4 3.8 5.4H0M3.6 5.4L6.6 10',
  S:'M6.3 2.3Q6.1 0 3.2 0Q.1 0 .1 2.5C.1 6.1 6.5 3.5 6.5 7.4Q6.5 10 3.3 10Q.1 10 0 7.4',
  T:'M0 0H7M3.5 0V10',U:'M0 0V6.8Q0 10 3.3 10Q6.6 10 6.6 6.8V0',V:'M0 0L3.5 10L7 0',
  W:'M0 0L2 10L4.7 1.1L7.4 10L9.4 0',X:'M0 0L6.6 10M0 10L6.6 0',Y:'M0 0L3.5 5.5L7 0M3.5 5.5V10',Z:'M0 0H6.6L0 10H6.6',
  0:'M5.9 1.2L1.1 8.8',1:'M.7 2.3L4 0V10M1 10H7',2:'M0 2.6Q0 0 3.3 0Q6.5 0 6.5 2.5C6.5 5.5 0 6.3 0 10H6.5',
  3:'M0 0H6.2L2.6 4.3H3.6Q6.5 4.3 6.5 7.1Q6.5 10 3.3 10Q.2 10 0 7.5',4:'M5.3 10V0H4L0 6.7H7',
  5:'M6.3 0H.6L.2 5Q1.5 4 3.3 4Q6.5 4 6.5 7Q6.5 10 3.3 10Q.3 10 0 7.7',
  6:'M6.2 1.9Q6 0 3.4 0Q0 0 0 3.7V7Q0 10 3.2 10Q6.4 10 6.4 7Q6.4 4.1 3.4 4.1Q0 4.1 0 6.8',
  7:'M0 0H6.6L2.2 10',8:'M3.2 4.8Q.3 4.8 .3 2.4Q.3 0 3.2 0Q6.1 0 6.1 2.4Q6.1 4.8 3.2 4.8Q0 4.8 0 7.4Q0 10 3.2 10Q6.4 10 6.4 7.4Q6.4 4.8 3.2 4.8',
  9:'M.1 7.9Q.5 10 3.1 10Q6.4 10 6.4 6.4V3Q6.4 0 3.2 0Q0 0 0 3Q0 5.9 3.2 5.9Q6.4 5.9 6.4 3',
  '/':'M0 10.6L5.4 -.6',':':'M0 2.1V3M0 7.3V8.2','.':'M0 9V10',' ':'','+':'M0 5H6M3 2V8','-':'M.3 5H5.8','Í':'M0 0V10M-.5 -1.8L1 -3'
 };
 strokes.Q=strokes.O+strokes.Q;strokes[0]=strokes.O+strokes[0];
 const widths={I:0,'Í':0,M:8,W:9.4,L:5.8,F:6,T:7,O:7,Y:7,'/':5.4,' ':2,':':0,'.':0};
 return Object.fromEntries(Object.entries(strokes).map(([c,d])=>[c,{path:new Path2D(d),w:widths[c]??6.6}]));
}
function legend(str,x,y,size,col,weight,align='left',tabular=false){
 const letters=s.letters??=lettering(),unit=size*(tabular?.063:.068);
 const spacing=tabular?9.55:3.05;
 const len=tabular?str.length*spacing:Array.from(str).reduce((w,k)=>w+letters[k].w+spacing,0);
 g.save();g.translate(x-(align==='right'?1:align==='center'?.5:0)*len*unit,y-size*.34);
 g.scale(unit,size*.068);g.lineCap='square';g.lineJoin='round';g.strokeStyle=col;
 g.lineWidth=weight>=700?1.84:weight>=600?1.57:1.3;
 for(const k of str){
  const glyph=letters[k],advance=tabular?spacing:glyph.w+spacing;
  const pad=(advance-glyph.w)*.5;
  g.translate(pad,0);g.stroke(glyph.path);g.translate(advance-pad,0);
 }
 g.restore();
 return x+len*unit;
}
function type(str,x,y,size,col=steel,align='left',bold=500){
 if(size>=18&&/^[A-ZÍ0-9 .:+/\-]+$/.test(str))
  return legend(String(str),x,y,size,col,bold,align,true);
 g.font=bold+' '+size+'px Menlo, monospace';g.textBaseline='middle';g.textAlign=align;g.fillStyle=col;g.fillText(str,x,y);
}
function glow(x,y,r,color,alpha=1,h=r){
 if(alpha<.002)return;
 g.save();g.translate(x,y);g.scale(1,h/r);g.globalAlpha*=alpha;
 const f=g.createRadialGradient(0,0,0,0,0,r);
 f.addColorStop(0,color);f.addColorStop(.18,color+'73');f.addColorStop(.55,color+'1c');f.addColorStop(1,color+'00');
 box(-r,-r,2*r,2*r,f);g.restore();
}
function beam(path,col,k,alpha=1){
 ink(path,col,k*7,alpha*.042);ink(path,col,k*2.6,alpha*.13);ink(path,col,k,alpha);
}
function cross(x,y,r,col){
 seg(x-r,y,x+r,y,col,1.3);seg(x,y-r,x,y+r,col,1.3);
}
function marks(x,y,w,h,n,col,thick=1){
 const path=new Path2D();
 for(let j=0;j<=n;j++){
  const xx=x+j*w/n;
  path.moveTo(xx,y);path.lineTo(xx,y+h*(j%10===0?1:j%5===0?.62:.22));
 }
 ink(path,col,thick);
}
function backdrop(){
 if(s.base.width===sw&&s.base.height===sh&&s.seed===a.seed&&s.paper.width===sw)return;
 s.base.width=s.paper.width=sw;s.base.height=s.paper.height=sh;s.seed=a.seed;
 const output=g;g=s.paper.getContext('2d',{alpha:false});
 g.setTransform(sw/W,0,0,sh/H,0,0);
 box(0,0,W,H,'#030507');
 glow(W*.79,H*.28,670,'#a9aea5',.115,617);
 glow(W*.13,H*.72,419,'#344354',.14);
 g=output;
}
function writingHead(x,y,r,alpha){
 g.save();g.globalAlpha*=alpha;
 glow(x,y,r*4,'#ff753e',.42);arc(x,y,r,0,tau,white,3.15);
 arc(x,y,r*.19,0,tau,white,2);g.restore();
}
function banner(x,y,limit,size){
 if(macro)return;
 const name=names[v.mode],age=v.t-v.cut;
 const letters=calm?name.length:min(name.length,1+floor(age*22));
 const h=min(size,limit/(2.33+name.length*.66));
 g.save();g.shadowColor='#020303';g.shadowBlur=5;
 const xx=legend(code,x,y,h,white,600)+h*.19;
 const end=legend(name.slice(0,letters),xx,y,h,v.mode%2?red:white,500);
 if(letters<name.length)box(end+3,y-h*.38,4,h*.76,red);
 g.restore();
}
function strip(x,y,w,h,n){
 const path=new Path2D(),hot=new Path2D();
 for(let j=0;j<n;j++){
  const value=v.energy[(v.head+history-floor((n-j-1)*(history-1)/n))%history];
  const length=2+h*clamp(value*1.27),xx=x+j*w/n;
  const line=value>.62?hot:path;line.moveTo(xx,y);line.lineTo(xx,y-length);
 }
 ink(path,'#c4c9bf',max(1.2,.52*w/n));ink(hot,red,max(1.2,.52*w/n));
 seg(x+w+3,y+2,x+w+3,y-h-5,white,2);
}
function clockLabel(){
 const mins=floor(v.t/60)%100,secs=floor(v.t)%60,sub=floor(v.t*100)%100;
 return [mins,secs,sub].map(x=>String(x).padStart(2,'0')).join(' ').replace(' ',':').replace(' ','.');
}
function modeLine(x,y,w){
 const slot=w/5;
 for(let i=0;i<5;i++){
  const l=names[i],on=i===v.mode;
  const size=min(22,slot/5.9);
  type(l,x+i*slot,y,size,on?(i%2?red:white):'#393e40','left',on?700:400);
  if(on)seg(x+i*slot,y+size*.72,x+i*slot+size*.605*l.length,y+size*.72,i%2?red:white,2);
 }
}
// OSC. A new shape enters at each ring, leaving its predecessor intact downstream.
function oscillators(){
 const x=port?W*.168:W*.122,Y=H*.272,dy=H*.209;
 const end=W*.855,span=end-x,amp=dy*.466;
 const top=port?H*.165:H*.164;
 const lift=port?0:clamp((angle-.031)*6)*H*.034;
 g.save();g.translate(0,lift);
 type(clockLabel(),x-21,H*(port?.066:.09),port?29:24,white);
 strip(x+(port?-21:139),H*(port?.097:.097),min(W*.45,785),H*.028,port?100:180);
 if(port)type('ÍCARO    /    FUSION DRIVE     +     2274',x-19,top-H*.041,15,'#a4aba9');
 banner(x-23,top,W*.672,port?84:78);
 g.restore();
 marks(x-22,H*.223,span+16,8,100,'#445254');
 // The pen flight and the far echo have different velocities.
 for(let b=0;b<3;b++){
  const y=Y+dy*(b+.31),d=amp*(b===1?.92:1);
  const yu=y-d,lo=y+d;
  seg(x-49,yu,x-49,lo,'#465252',1.1);
  cross(x-49,y,5,'#67716c');
  seg(x-24,y,end,y,'#46504d',.85);
  g.save();g.translate(x-70,lo-5);g.rotate(-PI/2);
  const value=digits(round(255*v.envelope[b]));
  type('OSC '+['A','B','C'][b]+'  /  '+value,0,0,min(17,dy*.069),v.envelope[b]>.69?white:'#636d70');
  g.restore();
  const N=port?232:296;
  const curve=new Path2D(),hue=g.createLinearGradient(x,y,end,y);
  const lead=clamp(.068+flash*.043+v.envelope[b]*.039);
  for(const [u,col] of [[0,white],[lead,'#fff9ee'],[lead+.068,b===1?'#ffcfb4':'#ff3824'],
   [.39,b===1?'#899996':'#bf2216'],[.62,b===1?'#424e52':'#551110'],[1,'#14181b']])hue.addColorStop(u,col);
  let last=0;
  for(let j=0;j<N;j++){
   const q=j/(N-1),val=read(b,j);
   const xx=x+q*span,yy=y-val*d;
   if(j&&abs(val-last)>.31)curve.lineTo(xx,y-last*d);
   curve.lineTo(xx,yy);last=val;
  }
  beam(curve,hue,port?3.46:3.08,.21+.79*v.live);
  const head=y-d*read(b,0),r=port?14:10.8;
  if(!calm){
   let prev=head;
   for(let j=1;j<18;j++){
    const yy=y-d*read(b,j),n=min(9,Math.ceil(abs(prev-yy)/(1.7*r)));
    for(let i=1;i<=n;i++){
     g.globalAlpha=.58*(1-j/18)*v.live;
     arc(x+.28*j,mix(prev,yy,i/n),r,0,tau,white,2);
    }
    prev=yy;
   }
   g.globalAlpha=1;
  }
  writingHead(x,head,r,.4+.6*v.live);
  for(let j=0;j<18;j++){
   const h=(j+3)*.92;
   box(end-82+4*j,yu+17-h,2.56,h,v.envelope[b]*18>j?(b===1?white:red):dark);
  }
  // Fast accents send a small tracking bracket down the recorded trace.
  for(const q of v.waves){
   const u=(v.t-q.born)*rate/N;
   if(u>=1||q.band%3!==b||calm)continue;
   const k=round(u*(N-1)),xx=x+u*span,yy=y-d*read(b,k);
   g.globalAlpha=sin(u*PI)*q.force;
   cross(xx,yy,10,white);arc(xx,yy,15,-.8,2.3,acid,1.4);g.globalAlpha=1;
  }
 }
 sideScale(scaleStyle);
 modeLine(x-23,H*.905,min(W*.76,1030));
 // A rolling memory column recedes just beyond the left edge of the projection.
 const offset=T*48%18;
 for(let i=0;i<floor(H/18);i++){
  const t=(v.head+history-i*3)%history;
  type(digits(round(v.energy[t]*255)),x-111,i*18+offset,12.6,'#374043','right');
 }
}
function heading(){
 const x=W*.107,y=H*(port?.144:.164);
 // Scatter the beams into darkness locally so the title survives a passing white gate.
 glow(x+115,y,410,'#010205',.94,120);
 glow(x+207,y,330,'#010205',.75,87);
 type('ÍCARO    /    '+clockLabel(),x,y-42,18,white);
 banner(x,y,W*(port?.68:.46),port?63:54);
 strip(W*.736,y-8,W*.187,H*.034,72);
 type('RX  0'+(model+1)+'     '+String(round(power*100)).padStart(2,'0')+' %',W*.921,y+18,17,white,'right');
 modeLine(x,H*.884,min(W*.69,844));
}
// Integer gates are the loud transients. Interpolate three contours between
// them. Keep the receding contours in focus and soften the ones passing us.
function rupture(){
 const vx=W*.51+eye*W*.12*sin(T*.68),vy=H*.493+eye*H*.079*cos(T*.92);
 const flight=T*1.52;
 g.save();g.translate(vx,vy);g.rotate(eye*(.145*sin(.59*T)+.11*cos(.28*T)));
 glow(0,0,525,red,.18*power,247);glow(0,0,340,white,.35*hit,3);
 const hx=port?342:610,hy=port?490:280,step=4;
 // The foreground reaches the edges of the overscanned frame. Use the same
 // projection as the sharp layer so the two strokes stay registered in a turn.
 const res=min(.246,660/max(W,H)),w=round(W*res),h=round(H*res);
 const near=v.tunnel??=signalTile(w,h),haze=v.haze??=signalTile(w,h);
 if(near.width!==w||near.height!==h){
  near.width=haze.width=w;near.height=haze.height=h;
 }
 const pen=near.getContext('2d'),hazePen=haze.getContext('2d'),front=g;
 const m=front.getTransform();
 pen.clearRect(0,0,w,h);pen.save();
 pen.scale(w/sw,h/sh);pen.transform(m.a,m.b,m.c,m.d,m.e,m.f);
 pen.lineJoin=pen.lineCap='round';
 const ease=x=>x*x*(3-2*x);
 function gates(soft){
  for(let j=0;j<98;j++){
   const z=(j*.619+flight*(.17+.025*(j%6)))%1;
   const blur=ease(clamp((z-.48)/.38));
   const opacity=(soft?blur:1-blur)*clamp((1-z)*4.1);
   if(opacity<.01)continue;
   const t=2.39996*j,x=cos(t)*(port?.8:1.63),y=sin(t)*(port?1.68:.85);
   const r=59+z*z*z*840,d=r+z*z*(21+v.bands[j%64]*217);
   g.globalAlpha=opacity;
   seg(x*r,y*r,x*d,y*d,j%6?red:white,(.62+z*z*3+(soft?2:0))*(.3+.7*v.live));
  }
  g.globalAlpha=1;
  for(let i=step*(soft?6:21);i>=-3;i--){
   const k=i/step,z=k+1-flight%1;
   if(z<=.6)continue;
   const blur=ease(clamp((5.8-z)/3.15));
   const fade=ease(clamp((z-.6)/2.9));
   const depth=2.24/(z+.16),main=i%step===0;
   const alpha=(soft?blur:1-blur)*fade*clamp(22-z)*(.22+.78*v.live);
   if(alpha<.012)continue;
   const id=floor(flight)+k,x=sin(id*.73)*45*depth,y=sin(id*.443)*60*depth;
   // Leave the full 113-sample span inside the circular history at the horizon.
   const axis=min(z*10,history-114),idx=floor(axis),blend=axis-idx;
   g.save();g.translate(x,y);g.rotate(eye*.25*sin(id*.55));g.scale(depth,depth);
   g.globalAlpha=alpha;
   const nearHot=abs(id-5*round(id/5)),hot=nearHot===0;
   const w=hx*(1+.19*clamp(1-nearHot)),curve=new Path2D();
   for(const d of [-1,1]){
    curve.moveTo(d*(w-124),-hy);curve.lineTo(d*w,-hy+121);
    curve.lineTo(d*w,hy-121);curve.lineTo(d*(w-124),hy);
    if(main&&z<11)for(let j=0;j<13;j++){
     const yy=-118+j*19.7,amp=v.bands[(j*4+id)%count];
     seg(d*(w+18),yy,d*(w+18+amp*103),yy,hot?red:'#83322b',soft?10:7.2);
    }
    const row=d<0?2:0;
    curve.moveTo(-w+124,d*hy);
    for(let j=0;j<=112;j+=soft?4:main?1:z>10?4:2){
     const u=j/112,X=(u*2-1)*(w-124);
     const sample=mix(read(row,idx+j),read(row,idx+j+1),blend);
     curve.lineTo(X,d*(hy+108*sample*sin(u*PI)));
    }
   }
   // A distant gate still needs a fine, continuous stroke. Keep the intervening
   // contours faint so they do not merge into a solid patch at the vanishing point.
   const line=soft?(main?8.5:5.8):max(hot?3.8:main?2.8:2.05,(hot?2.25:main?1.5:.88)/depth);
   ink(curve,hot?white:nearHot<.51?acid:red,line,main?1:soft?.3:.24*min(1,9/z));
   if(hot&&!soft){
    ink(curve,white,10,.095);
    type('RX / '+String(id%1000).padStart(3,'0'),-hx+72,-hy+62,23,white);
    cross(hx-78,hy-61,18,acid);
   }
   g.restore();
  }
 }
 gates(false);
 g=pen;gates(true);pen.restore();g=front;
 hazePen.clearRect(0,0,w,h);
 hazePen.filter='blur(1.65px)';hazePen.drawImage(near,0,0);
 g.save();g.resetTransform();g.imageSmoothingEnabled=true;
 g.globalCompositeOperation='lighter';g.drawImage(haze,0,0,sw,sh);g.restore();
 // Keep the reference trace, aiming mark and legend on the HUD plane.
 const f=new Path2D();
 for(let j=0;j<200;j++){
  const u=j/199;
  f.lineTo((u-.5)*W*1.4,read(1,j)*H*(.14+.12*power));
 }
 beam(f,white,2.1,.37+.55*v.live);cross(0,0,31,white);
 arc(0,0,48+hit*19,0,tau,white,1.65);
 g.restore();heading();
}

// A row is a measurement, never a later reinterpretation of the music.
function newMemory(){
 return {rows:Array(192),total:0,period:.1,carry:0,peaks:new Float32Array(64),attack:0,
  hold:new Float32Array(64),average:.04,above:false,cluster:[],lastPeak:-10,crash:-10,crashCount:0,lastCluster:-10,
  registry:[],serial:0,pid:0,lastLock:-100,lastMiss:-100,lag:0,score:0,
  span:0,marks:[],active:0,base:0,changed:-9,nextBase:2.02,focus:null};
}
function past(j){
 const m=v.mem;
 if(j<0||j>=min(m.total,192))return null;
 return m.rows[(m.total-1-j)%192];
}
function similarity(left,right){
 if(!left||!right)return 0;
 let d=0;
 for(let b=0;b<8;b++)d+=abs(left.bytes[b]-right.bytes[b]);
 return 1-clamp(d/920+.35*abs(left.amp-right.amp)+.13*abs(left.attack-right.attack));
}
function recognise(m,r){
 const n=min(192,m.total);
 // A prediction is evaluated after the slot closes, including genuine rests.
 for(const q of m.marks)if(q.id===r.id){
  q.result=r.pulse>max(.19,q.expected*.53)?1:-1;
  if(q.result<0){m.lastMiss=v.t;m.score*=.52;m.strikes=(m.strikes||0)+1;}
  else m.strikes=0;
 }
 while(m.marks.length&&m.marks[0].id<r.id-12)m.marks.shift();
 if(v.t-m.lastLock>max(.8,m.period*m.span*1.1)||m.strikes>=2)m.pid=0;
 const steady=a.rhythm?.confidence>.45&&a.rhythm?.bpm>0;
 let best=0,lag=0,span=0;
 // Require contrast and a recurring accent in each candidate phrase. A held note and
 // a uniform train of noise cannot create a lock just by matching themselves.
 for(const length of [16,12,8,6,4]){
  if(n<2*length)continue;
  let low=1,high=0,edges=0,movement=0;
  for(let i=0;i<length;i++){
   const p=past(i);low=min(low,p.pulse);high=max(high,p.pulse);
   if(p.pulse>.46&&(!i||past(i-1).pulse<.46))edges++;
   if(i<length-1)movement=max(movement,p.delta);
  }
  // The beat tracker can keep running over a sustained note. A real
  // recurrence also needs a change of measured energy within both spans.
  if(high-low<.24||high<.48||edges<1||movement<6)continue;
  for(let offset=length;offset<=min(112,n-length);offset++){
   let distance=0,transients=0,overlap=0,variation=0;
   for(let i=0;i<length;i++){
    const x=past(i),y=past(i+offset);
    if(y.pulse>.46)transients++;
    if(i<length-1)variation=max(variation,y.delta);
    if(x.pulse>.46&&y.pulse>.46)overlap++;
    distance+=1-similarity(x,y);
    if(distance>length*.34)break;
   }
   if(!transients||!overlap||variation<6||distance>=length*.34)continue;
   const score=1-distance/length-.002*(16-length)
     -(steady&&offset%4!==0?.018:0)-(offset>2*length?.016:0)+(overlap>=2?.02:0);
   if(score>best){best=score;lag=offset;span=length;}
  }
 }
 best=clamp(best);m.active=best;
 if(best<.855||m.lastMiss>v.t-.22||quiet){
  if(!m.pid){m.lag=lag;m.span=span;m.score=best;}
  return;
 }
 const ongoing=m.pid&&abs(m.lag-lag)<=1;
 if(m.pid&&!ongoing&&v.t-m.lastLock<max(.55,m.period*m.span*.6))return;
 m.lag=lag;m.span=span;m.score=best;
 if(ongoing&&v.t-m.lastLock<m.period*(span-.6))return;
 let proc=ongoing?m.registry.find(p=>p.id===m.pid):null;
 // A repeated passage keeps its identity even when a different passage
 // intervenes, or the matching window starts on a different step.
 if(!proc)proc=m.registry.find(p=>abs(p.lag-lag)<=1&&
   (abs(p.start+lag-r.id)<=1||abs(p.start+2*lag-r.id)<=1||
    p.rows.reduce((total,x,i)=>total+similarity(x,past(i)),0)/p.rows.length>.875));
 if(!proc){
  proc={id:++m.serial,lag,rows:Array.from({length:span},(_,i)=>past(i)),count:1};
  m.registry.push(proc);
  if(m.registry.length>32)m.registry.shift();
 }
 proc.start=r.id;proc.count++;proc.t=v.t;
 m.pid=proc.id;m.lastLock=v.t;m.strikes=0;
 // Look only into recorded history. Draw empty targets for the next accents.
 for(let i=1;i<=min(lag,span);i++){
  const p=past(lag-i),prior=past(lag-i+1);
  if(p&&p.pulse>.45&&p.pulse>(prior?.pulse||0)+.07&&!m.marks.some(q=>q.id===r.id+i))
   m.marks.push({id:r.id+i,expected:p.pulse,result:0});
 }
}
function sampleMusic(onset){
 const m=v.mem;
 const bpm=a.rhythm?.bpm;
 const division=a.rhythm?.confidence>.45&&bpm>0?min(.17,max(.075,15/bpm)):.10;
 m.period=follow(m.period,division,.55,.55);
 m.carry+=dt;
 m.attack=max(m.attack,onset);
 for(let i=0;i<64;i++){
  m.peaks[i]=max(m.peaks[i],v.bands[i]);
  m.hold[i]=max(v.bands[i],m.hold[i]-dt*.62);
 }
 if(m.carry+1e-6>=m.period||!m.total){
  m.carry=m.total?max(0,m.carry-m.period):0;
  const bins=m.peaks.slice(),bytes=new Uint8Array(8);
  let largest=0,mean=0;
  for(let k=0;k<8;k++){
   let sum=0,top=0;
   for(let j=0;j<8;j++){const x=bins[k*8+j];sum+=x;top=max(top,x);}
   const f=clamp(.52*top+.06*sum);bytes[k]=round(f*255);
   mean+=f;largest=max(largest,f);
  }
  const r={bins,bytes,id:m.total,t:v.t,attack:m.attack,amp:clamp(mean*.075+.4*largest)};
  const prior=past(0);
  r.delta=0;
  if(prior)for(let i=0;i<8;i++)r.delta=max(r.delta,abs(bytes[i]-prior.bytes[i]));
  const rise=max(0,r.amp-(prior?.amp||0));
  r.pulse=clamp(max(0,r.attack-.12)*1.61+rise*1.07);
  m.rows[m.total%192]=r;m.total++;m.peaks.fill(0);m.attack=0;
  recognise(m,r);
 }
 // Latch a complete row before a change of radix. Its address travels with it.
 if(v.scene!==3&&!quiet&&v.t>=m.nextBase&&v.t-v.cut>.48){
  m.changed=v.t;m.base=(m.base+1)%3;m.nextBase=v.t+2.38;
  m.focus=past(0);m.column=dominant(m.focus);
 }
}
function dominant(row){
 let b=0;
 if(row)for(let j=1;j<8;j++)if(row.bytes[j]>row.bytes[b])b=j;
 return b;
}
function digits(n,base=v.mem.base){
 const radix=[16,2,10][base];
 return (n&255).toString(radix).toUpperCase().padStart([2,8,3][base],'0');
}
function readout(n,salt=0){
 const m=v.mem,f=calm?1:clamp((v.t-m.changed)/.42),end=digits(n);
 if(f>=1)return end;
 return [...end].map((c,j)=>j<end.length*f?c:digits(n+salt+floor(v.t*43)*13)[j]).join('');
}

function address(r){
 return r?(r.id*8%0x100000).toString(16).toUpperCase().padStart(5,'0'):'-----';
}
function focusByte(){
 const m=v.mem,r=m.focus&&v.t-m.changed<.78?m.focus:past(0);
 const col=r===m.focus?m.column:dominant(r);
 return {r,col,val:r?.bytes[col]||0};
}
function peekWindows(){
 const size=min(1,W/1250),w=520*size,h=135*size;
 const events=['CRITICAL  /  BAD WRITE','PAGE FAULT','CORRUPT STACK'];
 g.save();
 for(let i=0;i<3;i++){
  const age=elapsed-i*.32;
  if(age<0)break;
  const x=W*[.36,.18,.45][i],y=H*[.24,.52,.39][i];
  const ptr=((v.mem.pointer+4096*i)&65535).toString(16).toUpperCase().padStart(4,'0');
  g.globalAlpha=panic*clamp(age*14+.2);
  box(x-3,y-3,w+6,h+6,white);
  box(x,y,w,h,'#090807');
  box(x,y,w,43*size,red);
  type('PEEK 0x'+ptr,x+14*size,y+22*size,26*size,white,'left',700);
  type('['+(i+1)+']',x+w-14*size,y+22*size,24*size,white,'right');
  type(events[i],x+14*size,y+87*size,34*size,white,'left',700);
  box(x+14*size,y+116*size,(w-28*size)*clamp(age*2.8),5*size,red);
 }
 g.restore();
}
// DUMP. The vertical read head peels a single value into eight bright gates.
function dump(){
 const m=v.mem,{r,col,val}=focusByte(),x=W*.096,w=W*.75,end=x+w;
 const shift=clamp(m.carry/m.period),rowH=port?60:38,cy=H*.497;
 const cols=x+w*.144,pitch=w*.105,lines=floor(H*.325/rowH);
 const y0=cy-rowH*1.38;
 g.save();
 glow(cols+pitch*(col+.5),y0,220,red,.23+.24*hit,330);
 for(let i=0;i<lines;i++){
  const row=past(i);
  if(!row)continue;
  const y=y0-(i+shift)*rowH;
  const fade=1-i/lines;
  g.globalAlpha=fade*.58;
  type(address(row),x,y,port?18:20,steel);
  for(let j=0;j<8;j++){
   const value=row.bytes[j],hot=value>135;
   const xx=cols+pitch*(j+.5);
   const base=m.base===1?0:m.base;
   if(hot){
    g.globalAlpha=fade*value/1100;
    box(xx-pitch*.41,y-rowH*.46,pitch*.82,rowH*.88,red);
   }
   g.globalAlpha=fade*(.18+value/436);
   type(digits(value,base),xx,y,port?26:27,hot?acid:white,'center',hot?700:500);
   if(value>187)box(xx+pitch*.30,y-rowH*.33,3,rowH*.66,white);
  }
 }
 g.globalAlpha=1;
 const h=port?58:41;
 box(x-16,cy-h,w+32,2*h,'#0a0608');
 seg(x-16,cy-h,end+16,cy-h,red,2.1);
 seg(x-16,cy+h,end+16,cy+h,white,1.2);
 type(address(r),x,cy,port?22:30,acid);
 for(let j=0;j<8;j++){
  const xx=cols+pitch*(j+.5),hot=j===col;
  if(hot){
   box(xx-pitch*.46,cy-h+4,pitch*.92,h*2-8,'#b3140c');
   glow(xx,cy,132,acid,.28,80);
  }
  type(digits(r?.bytes[j]||0,m.base===1?0:m.base),xx,cy,port?32:47,hot?white:'#a9aba6','center',600);
 }
 const anchor=cols+pitch*(col+.5),yy=cy+h+H*.062;
 const start=x+w*.32,step=(end-start)/8;
 seg(anchor,cy+h,anchor,yy,red,2);seg(anchor,yy,start,yy,red,2);
 writingHead(anchor,cy+h,7,1);
 const bits=digits(val,1),path=new Path2D(),mid=H*.734,range=H*.063,amp=range*val/255;
 const text=readout(val),wide=m.base===1;
 type(['HEX','BIN','DEC'][m.base]+'  /  '+String(col+1).padStart(2,'0'),x,yy,22,steel);
 type(text,x,mid,min(w*(wide?.058:.13),H*.145),white,'left',600);
 type('0x'+digits(val,0)+'  '+bits.slice(0,4)+' '+bits.slice(4)+'  '+digits(val,2),x,mid+range*1.4,port?14:19,red);
 for(let i=0;i<8;i++){
  const xx=start+i*step,b=Number(bits[i]),y=mid+(b?-1:1)*amp;
  if(i)path.lineTo(xx,y);
  else path.moveTo(xx,y);
  path.lineTo(xx+step,y);
  seg(xx,yy+12,xx,mid+range+38,'#363334',1);
  type(bits[i],xx+step*.5,yy,port?20:23,b?white:steel,'center');
  if(b)box(xx+5,mid+range+20,step-11,6,red);
 }
 beam(path,red,7,.7);beam(path,white,2.4);
 const scan=clamp(shift),u=(floor(scan*8)+.5)/8;
 writingHead(start+u*8*step,mid+(bits[min(7,floor(scan*8))]==='1'?-amp:amp),9,1);
 g.restore();
}

function triangulate(){
 const pid=v.mem?.pid??0,range=605;
 const rx=port?.65:min(1.20,W/1500),ry=port?.86:.53;
 const tilt=port?-.37:-.24,ct=cos(tilt),st=sin(tilt);
 const sx=W*.49,sy=H*.52;
 const project=({x,y})=>[sx+rx*x*ct-ry*y*st,sy+rx*x*st+ry*y*ct];
 const emit=[{x:-418,y:155},{x:-145,y:-385},{x:405,y:154}];
 const target={x:105*sin(pid*2.37)-43,y:142*sin(pid*3.77+.51)+25};
 const distances=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const speeds=emit.map(c=>distances(c,target)/.72);
 const pulses=[[],[],[]],indices=[[0,1],[2,3,4],[5,6,7]];
 const levels=(record,b)=>max(...indices[b].map(i=>record.bytes[i]/255));
 for(let j=0;j<28;j++){
  const sample=past(j),before=past(j+1);
  if(!sample || v.t-sample.t>2.12)break;
  for(let b=0;b<3;b++){
   const current=levels(sample,b),pre=before?levels(before,b):0;
   const gain=current-pre;
   if(current>.12 && (gain>max(.062,pre*.15) || sample.attack>.52 && gain>.025) &&
    (!pulses[b].length || pulses[b][pulses[b].length-1].time-sample.t>.20)){
    pulses[b].push({time:sample.t,force:clamp(.27+gain*1.8+sample.attack*.18),radius:(v.t-sample.t)*speeds[b]});
   }
  }
 }

 const state=v.fixScope??={};
 const intersections=new Path2D(),solutions=new Path2D();
 let focus=null,score=-Infinity;
 function evaluate(point){
  const [x,y]=project(point);
  if(x<W*.11||x>W*.89||y<H*.18||y>H*.84)return;
  const strengths=emit.map((station,b)=>{
   const delay=distances(point,station)/speeds[b];
   let strength=0;
   for(const pulse of pulses[b]){
    const elapsed=v.t-pulse.time-delay;
    if(elapsed>=-.028&&elapsed<=.49)strength=max(strength,pulse.force*exp(-abs(elapsed)*13));
   }
   return strength;
  });
  const triple=min(...strengths);
  if(triple<=.18){
   intersections.moveTo(x-3,y);intersections.lineTo(x+3,y);
   intersections.moveTo(x,y-3);intersections.lineTo(x,y+3);
   return;
  }
  solutions.moveTo(x+3.8,y);solutions.arc(x,y,3.8,0,tau);
  const priority=triple-distances(point,target)*.0028;
  if(priority>score){focus=point;score=priority;}
 }
 for(let i=0;i<emit.length;i++){
  for(let j=i+1;j<emit.length;j++){
   const left=emit[i],right=emit[j],base=distances(left,right);
   const dx=(right.x-left.x)/base,dy=(right.y-left.y)/base;
   for(const a of pulses[i])for(const b of pulses[j]){
    if(a.radius+b.radius<base||abs(a.radius-b.radius)>base)continue;
    const along=(base*base+a.radius*a.radius-b.radius*b.radius)/(2*base);
    const cross=Math.sqrt(max(0,a.radius*a.radius-along*along));
    const x=left.x+along*dx,y=left.y+along*dy;
    evaluate({x:x-cross*dy,y:y+cross*dx});
    if(cross>1)evaluate({x:x+cross*dy,y:y-cross*dx});
   }
  }
 }
 if(focus && (pid===0||distances(focus,target)<155)&&(!state.lock||state.pid!==pid||v.t-state.locked>.27)){
  state.lock=pid>0?target:focus;
  state.locked=v.t;state.pid=pid;
 }
 const fade=state.pid===pid&&state.lock?exp(-max(0,v.t-state.locked)*2.7):0;
 v.targetGlow=fade;
 const ease=1-exp(-min(.12,max(0,v.t-(state.frame??v.t)))*6);
 state.frame=v.t;
 state.zoom=mix(state.zoom??1,1+(calm?0:.14*fade),ease);
 const aim=state.lock??target,[ax,ay]=project(aim);
 state.x=mix(state.x??sx,ax,ease);state.y=mix(state.y??sy,ay,ease);
 const ellipse=(path,x,y,r,from=0,to=tau)=>{
  const [cx,cy]=project({x,y});
  path.moveTo(cx+rx*r*cos(from)*ct-ry*r*sin(from)*st,cy+rx*r*cos(from)*st+ry*r*sin(from)*ct);
  path.ellipse(cx,cy,rx*r,ry*r,tilt,from,to);
 };
 const line=(path,a,b)=>{path.moveTo(...project(a));path.lineTo(...project(b));};

 g.save();g.translate(state.x,state.y);g.scale(state.zoom,state.zoom);g.translate(-state.x,-state.y);
 const orbit=new Path2D(),rims=new Path2D(),grid=new Path2D(),ticks=new Path2D(),cardinals=new Path2D(),dust=new Path2D();
 ellipse(orbit,0,0,range);
 const wash=g.createLinearGradient(sx-W*.31,sy-H*.19,sx+W*.26,sy+H*.25);
 wash.addColorStop(0,'#0a0b0e');wash.addColorStop(.52,'#090809');wash.addColorStop(1,'#130e0d');
 g.fillStyle=wash;g.fill(orbit);
 ink(orbit,'#995044',1.65,.72);
 for(const radius of [205,353,493])ellipse(grid,0,0,radius);
 for(const radius of [range+17,range+54,range+201])ellipse(rims,0,0,radius,-2.77,.50);
 ellipse(rims,0,0,range+28,.84,2.87);
 ellipse(rims,0,0,range+102,.88,2.54);
 ink(rims,'#56403d',1.25,.64);
 for(let k=0;k<72;k++){
  const theta=k*tau/72;
  const point=r=>({x:r*cos(theta),y:r*sin(theta)});
  if(k%9===0){
   line(grid,point(112),point(range-33));line(cardinals,point(range-24),point(range+15));
  }else line(ticks,point(range-(k%3===0?15:7)),point(range-3));
 }
 ink(grid,'#695957',1,.32);ink(ticks,'#d78e77',1,.64);ink(cardinals,'#f0b2a0',1.55,.73);
 for(let k=1;k<=127;k++){
  const radial=range*.98*Math.sqrt((k*.57987)%1),theta=k*2.399963;
  const [x,y]=project({x:radial*cos(theta),y:radial*sin(theta)});
  const r=k%11===0?1.7:k%4===0?1:.65;
  dust.moveTo(x+r,y);dust.arc(x,y,r,0,tau);
 }
 g.fillStyle='#6b5555';g.fill(dust);
 const scan=new Path2D(),theta=(T*.31-.72)%tau;
 ellipse(scan,0,0,range-4,theta-.19,theta);
 line(scan,{x:48*cos(theta),y:48*sin(theta)},{x:(range-4)*cos(theta),y:(range-4)*sin(theta)});
 beam(scan,'#fa806c',1.25,.39);

 const guides=new Path2D();
 for(let i=0;i<3;i++)line(guides,emit[i],emit[(i+1)%3]);
 g.setLineDash([2,9]);ink(guides,'#9a817b',1.16,.49);g.setLineDash([]);
 const tones=['#ed4735','#d48074','#ead4cb'];
 g.save();g.clip(orbit);
 for(let i=0;i<3;i++){
  const c=emit[i];
  for(const pulse of pulses[i]){
   const age=v.t-pulse.time;
   if(pulse.radius<8)continue;
   const wave=new Path2D();
   ellipse(wave,c.x,c.y,pulse.radius);
   const shine=pulse.force*exp(-age*.72)*(1-.44*fade);
   if(i===2)g.setLineDash([9,5]);
   beam(wave,tones[i],i===0?2.25:i===1?1.75:1.5,shine);
   g.setLineDash([]);
   if(pulse.radius>22){
    const echo=new Path2D();
    ellipse(echo,c.x,c.y,pulse.radius-15);
    ink(echo,tones[i],.9,shine*.29);
   }
  }
 }
 g.restore();
 ink(intersections,'#ffb49a',1.15,.70);
 beam(solutions,white,2.15,.85);
 if(fade>.03){
  glow(ax,ay,194,red,.75*fade,153);
  for(const node of emit){
   const [x,y]=project(node),length=Math.hypot(x-ax,y-ay)||1;
   const dx=(x-ax)/length,dy=(y-ay)/length;
   const link=new Path2D();link.moveTo(ax+9*dx,ay+9*dy);link.lineTo(x-18*dx,y-18*dy);
   beam(link,'#ff987b',2.4,fade*.87);
  }
  const reticle=new Path2D(),sweep=new Path2D(),core=new Path2D();
  const radius=48+70*(1-fade);
  ellipse(sweep,aim.x,aim.y,radius);
  for(let k=0;k<4;k++){
   const a=k*PI*.5+.30;
   reticle.moveTo(ax+29*cos(a),ay+29*sin(a));reticle.arc(ax,ay,29,a,a+.73);
  }
  reticle.moveTo(ax-53,ay);reticle.lineTo(ax-35,ay);reticle.moveTo(ax+35,ay);reticle.lineTo(ax+53,ay);
  reticle.moveTo(ax,ay-43);reticle.lineTo(ax,ay-34);reticle.moveTo(ax,ay+34);reticle.lineTo(ax,ay+43);
  core.arc(ax,ay,5.8,0,tau);
  beam(sweep,red,3.1,fade);beam(reticle,white,2.15,fade);
  g.fillStyle='rgba(255,248,233,'+min(1,fade*1.55)+')';g.fill(core);
 }
 const envelopes=[bass,mid,high],names=['A / LOW','B / MID','C / HIGH'];
 for(let i=0;i<3;i++){
  const [x,y]=project(emit[i]),energy=envelopes[i];
  glow(x,y,78,tones[i],.13+.46*energy);
  const ring=new Path2D(),pin=new Path2D();
  ring.arc(x,y,16,0,tau);
  g.fillStyle='#180d10';g.fill(ring);beam(ring,tones[i],1.9,.78+.22*energy);
  if(i===0)pin.rect(x-5,y-5,10,10);
  if(i===1){pin.moveTo(x,y-6);pin.lineTo(x+6,y+4);pin.lineTo(x-6,y+4);pin.closePath();}
  if(i===2)pin.arc(x,y,4.8,0,tau);
  ink(pin,white,2.1,.78+.22*energy);
  const offset=i===1?-31:33;
  type(names[i],x,y+offset,port?16:14,white,'center',600);
 }
 g.restore();
}

function signalWindow(n){
 const rows=[];
 for(let j=0;j<n;j++){
  const row=past(j);
  if(!row)break;
  rows.push(row);
 }
 return rows.reverse();
}
function signalTile(w,h){
 const tile=document.createElement('canvas');
 tile.width=w;tile.height=h;
 return tile;
}
// Read the same short contiguous window in both channels. A triangular filter
// precedes the decimation, so adjacent points describe a curve, not long chords.
function phaseOrbit(){
 const state=v.phaseScope??={traces:[],capture:-10,ref:.18};
 const l=a.stereo?.left?.waveform,r=a.stereo?.right?.waveform;
 const stereo=!!(a.stereo?.available&&l?.length>1&&r?.length>1);
 const mono=!stereo&&a.waveform?.length>1;
 const delay=mono?min(floor(a.waveform.length/5),round((a.sampleRate||48000)*.0025)):0;
 const kind=stereo?'L × R':mono?'MONO  /  Δ '+delay+' SMP':'SYNTH  /  OSC A × B';
 const left=stereo?l:a.waveform,right=stereo?r:left;
 if(state.kind!==kind){
  state.traces=[];state.capture=-10;state.ref=.18;state.kind=kind;
 }
 const limit=stereo||mono?min(left.length,right.length)-delay:212;
 const span=min(limit,round((a.sampleRate||48000)*.0115)),n=min(288,span);
 const coords=new Float32Array(n*2);
 let peak=0,dot=0,leftSq=0,rightSq=0;
 const width=stereo||mono?6:3,divisor=(width+1)**2;
 for(let i=0;i<n;i++){
  const j=limit-span+round(i*(span-1)/(n-1));
  let x=0,y=0;
  for(let k=-width;k<=width;k++){
   const q=max(0,min(limit-1,j+k)),w=(width+1-abs(k))/divisor;
   x+=w*(stereo||mono?left[q+delay]:read(0,q));
   y+=w*(stereo||mono?right[q]:read(1,q));
  }
  coords[i*2]=x;coords[i*2+1]=y;
  peak=max(peak,abs(x),abs(y));dot+=x*y;leftSq+=x*x;rightSq+=y*y;
 }
 state.ref=follow(state.ref,max(.06,peak),.026,.19);
 const radius=min(W*(port?.382:.315),H*.342),gain=.89/max(.06,peak,state.ref);
 const cx=W*.451,cy=H*.528;
 const view=calm?0:(.5-.5*cos(T*.89))**2;
 const squeeze=1-.68*view,slide=view*radius*.58,shear=.105*view;
 const projected=(x,y,z)=>[cx+radius*(squeeze*x+shear*y)+z*slide,cy-radius*y-z*radius*.115*view];
 const axes=new Path2D(),tick=new Path2D();
 for(let d=0;d<2;d++){
  const first=projected(d?0:-1.05,d?-1.05:0,0),end=projected(d?0:1.05,d?1.05:0,0);
  axes.moveTo(...first);axes.lineTo(...end);
  for(let j=-8;j<=8;j++){
   const pt=projected(d?0:j/8,d?j/8:0,0),k=j%4?3:8;
   tick.moveTo(pt[0]-(d?k:0),pt[1]-(d?0:k));tick.lineTo(pt[0]+(d?k:0),pt[1]+(d?0:k));
  }
 }
 ink(axes,'#414748',1.2);ink(tick,'#606969',1.45);
 for(const [label,x,y] of [['X',1.05,0],['Y',0,1.05]]){
  const pt=projected(x,y,0);type(label,pt[0]+9,pt[1]-9,15,steel);
 }
 type(kind,W*.11,H*.826,17,steel);
 if(stereo&&leftSq*rightSq>.00001)type('ρ '+(dot/Math.sqrt(leftSq*rightSq)).toFixed(2),W*.81,H*.826,17,'#b9b9ad','right');
 function scopePath(samples,ampl,z,start=0){
  const path=new Path2D();
  let [x,y]=projected(samples[start]*ampl,samples[start+1]*ampl,z);
  path.moveTo(x,y);
  for(let i=start+2;i<samples.length;i+=2){
   const [u,w]=projected(samples[i]*ampl,samples[i+1]*ampl,z);
   path.quadraticCurveTo(x,y,(x+u)*.5,(y+w)*.5);x=u;y=w;
  }
  path.lineTo(x,y);return path;
 }
 const duration=.46;
 while(state.traces.length&&v.t-state.traces[0].t>duration)state.traces.shift();
 for(const q of state.traces){
  const age=(v.t-q.t)/duration;
  if(age>0)ink(scopePath(q.samples,q.gain,age),red,1.35+.63*(1-age),pow(1-age,1.25)*.4);
 }
 if(quiet||peak<.002||(!stereo&&!mono&&v.live<.01))return;
 const line=scopePath(coords,gain,0),head=projected(coords[2*n-2]*gain,coords[2*n-1]*gain,0);
 ink(line,red,7,.082);ink(line,'#ff6848',2.7,.78);
 const lead=scopePath(coords,gain,0,floor(n*.77)*2);
 ink(lead,white,2.42,.76);writingHead(head[0],head[1],4.7,.8);
 if(v.t-state.capture>.076){
  state.traces.push({samples:coords,gain,t:v.t});state.capture=v.t;
 }
}
// Build the side spectrum from a log-frequency sweep, keeping headroom for
// loud masters. Both channels use the same response and a shared zero line.
function phaseSpectrum(x,y,w,h,stereo){
 const env=v.phaseBands??=new Float32Array(128);
 const sample=v.spectrumSample??=new Float32Array(128);
 const center=x+w*.46,base=stereo?center:x+w*.06;
 let peak=.105;
 for(let channel=0;channel<(stereo?2:1);channel++){
  const bins=stereo?(channel?a.stereo.right:a.stereo.left).spectrum:null;
  for(let k=0;k<64;k++){
   const pos=28*pow(580,(k+.5)/64)/(a.binHz||23.4375),j=floor(pos);
   const mag=quiet?0:bins?mix(bins[j]||0,bins[j+1]||0,pos-j):v.bands[k];
   sample[64*channel+k]=mag;peak=max(peak,mag);
  }
 }
 v.spectrumRef=follow(v.spectrumRef??peak,peak,.032,.44);
 const reference=max(peak,v.spectrumRef);
 seg(base,y,base,y+h,'#6a6261',1.2);
 for(let channel=0;channel<(stereo?2:1);channel++){
  const sign=stereo&&!channel?-1:1,scale=w*(stereo?.405:.81);
  const trace=new Path2D(),color=channel?acid:white;
  let px=base,py=y+h;
  for(let k=0;k<64;k++){
   const index=64*channel+k;
   const ratio=clamp(sample[index]/reference);
   // The stereo analyser is already log-compressed. Expand its usable range
   // separately from the linear mono envelopes, without clipping either side.
   const target=.88*(stereo?pow(clamp((ratio-.22)/.78),2.25):pow(ratio,1.5));
   env[index]=follow(env[index],target,.034,.114);
   const xx=base+sign*scale*env[index],yy=y+h*(1-k/63);
   if(!k)trace.moveTo(xx,yy);
   else trace.quadraticCurveTo(px,py,(px+xx)*.5,(py+yy)*.5);
   px=xx;py=yy;
  }
  trace.lineTo(px,py);
  ink(trace,color,2.35,.85);
  trace.lineTo(base,y);trace.lineTo(base,y+h);trace.closePath();
  g.fillStyle=channel||!stereo?'#ff271859':'#d8d9d034';g.fill(trace);
 }
}

function spectralTips(bins){
 const candidates=[];
 for(let k=0;k<64;k++){
  const value=bins[k],lo=bins[max(0,k-1)],hi=bins[min(63,k+1)];
  if(value<.075||value<lo||value<hi||(k>0&&value===lo))continue;
  const shoulder=min(bins[max(0,k-3)],bins[min(63,k+3)]);
  const prominence=value-shoulder;
  if(prominence<.018)continue;
  const denominator=2*(2*value-lo-hi);
  const frac=k===0||k===63||denominator<.00001?0:(hi-lo)/denominator;
  candidates.push({bin:k+frac,energy:value,rank:value*.65+prominence*.85});
 }
 candidates.sort((a,b)=>b.rank-a.rank);
 const tips=[];
 for(const c of candidates){
  if(tips.every(other=>abs(c.bin-other.bin)>3.4))tips.push(c);
  if(tips.length===3)break;
 }
 return tips;
}
function frequencyDrift(){
 const last=past(0);
 if(!last)return;
 const d=v.drift??={tile:signalTile(112,64),id:-1,zoom:0,freq:31.5,last:-5};
 if(d.id!==last.id){
  const rows=signalWindow(112),c=d.tile.getContext('2d');
  // A long quiet lead-in must not spend ten seconds scrolling offscreen.
  while(rows.length>1&&rows[0].amp<.002)rows.shift();
  const img=c.createImageData(112,64),pixels=img.data,tracks=[];
  let crossing=null;
  for(let x=0;x<rows.length;x++){
   const row=rows[x],tips=spectralTips(row.bins);
   const unused=new Set(tips),used=new Set(),matches=[];
   for(const tr of tracks){
    const prior=tr.pts[tr.pts.length-1],gap=x-prior.x;
    if(gap>2)continue;
    const prediction=prior.bin+tr.speed*gap;
    for(const tip of tips){
     const distance=abs(tip.bin-prediction)+abs(tip.energy-prior.energy)*2;
     if(distance<6.7)matches.push({tr,tip,distance});
    }
   }
   matches.sort((a,b)=>a.distance-b.distance);
   for(const m of matches){
    if(!unused.has(m.tip)||used.has(m.tr))continue;
    const pts=m.tr.pts,prior=pts[pts.length-1];
    m.tr.speed=mix(m.tr.speed,(m.tip.bin-prior.bin)/(x-prior.x),.72);
    pts.push({...m.tip,x});unused.delete(m.tip);used.add(m.tr);
   }
   for(const tip of unused)tracks.push({speed:0,pts:[{...tip,x}]});
   for(const one of used)for(const two of used){
    if(one===two||one.pts.length<3||two.pts.length<3)continue;
    const a1=one.pts.at(-1).bin,b1=two.pts.at(-1).bin;
    const a0=one.pts.at(-3).bin,b0=two.pts.at(-3).bin;
    if((a0-b0)*(a1-b1)<0)crossing={bin:(a1+b1)/2,x};
   }
   for(let k=0;k<64;k++){
    const energy=clamp(row.bins[k]),neighborhood=(row.bins[max(0,k-3)]+row.bins[min(63,k+3)])*.5;
    const detail=clamp(.19*energy+.86*max(0,energy-neighborhood));
    const light=clamp(energy**1.85*.15+detail**1.07*.63)*(.57+.43*(x+1)/rows.length);
    const i=((63-k)*112+x)*4;
    pixels[i]=round(215*light);pixels[i+1]=round(43*light+51*light**2.8);pixels[i+2]=round(40*light+32*light**2.3);pixels[i+3]=255;
   }
  }
  c.putImageData(img,0,0);
  Object.assign(d,{id:last.id,n:rows.length,rows,tracks,crossing});
 }
 // The available live spectrum occupies the whole surface from sample one.
 // Expand the time range continuously instead of waiting for 96 columns.
 const head=W*.827,frac=clamp(v.mem.carry/v.mem.period);
 const view=min(96,d.n-.5+frac),slot=W*.765/view;
 const x0=head-slot*(d.n-1+frac),top=H*.224,bottom=H*.81,height=bottom-top;
 const focus=d.crossing&&d.n-1-d.crossing.x<12&&!calm;
 if(v.t-d.last>.3){d.zoom=0;d.freq=31.5;}d.last=v.t;
 d.zoom=follow(d.zoom,focus?.39:0,.14,.65);
 d.freq=follow(d.freq,focus?d.crossing.bin:31.5,.2,.7);
 const focal=clamp(d.freq/63),band0=bottom+height*d.zoom*focal,bandH=height*(1+d.zoom);
 const Y=k=>band0-bandH*(k/63),X=j=>x0+slot*j;
 g.save();g.beginPath();g.rect(W*.05,top-12,head-W*.05+39,height+24);g.clip();
 g.globalAlpha=.12+.88*clamp(v.live*3);g.imageSmoothingEnabled=true;
 g.save();g.globalCompositeOperation='screen';
 const left=x0-slot/2,dy=band0-bandH-bandH/126,dh=bandH*64/63;
 g.drawImage(d.tile,0,0,d.n,64,left,dy,slot*d.n,dh);
 // Hold only the leading half-pixel while the next measurement arrives.
 if(frac>.5)g.drawImage(d.tile,d.n-1,0,1,64,left+slot*d.n-1,dy,(frac-.5)*slot+1,dh);
 g.restore();
 // Raised threads and transverse cuts belong to the samples under them.
 const punctures=new Path2D();
 for(let j=max(0,d.n-view-1);j<d.n;j++){
  const row=d.rows[j];if(row.attack<.22)continue;
  const xx=X(j);
  for(let k=1;k<64;k++)if(row.bins[k]>.22){
   punctures.moveTo(xx,Y(k-1));punctures.lineTo(xx,Y(k));
  }
 }
 ink(punctures,'#ae7668',1.4,.43);
 const lines=[new Path2D(),new Path2D(),new Path2D()],live=spectralTips(v.bands),attached=new Set();
 for(const tr of d.tracks){
  const pts=tr.pts,lastPoint=pts.at(-1);
  if(pts[0].x===0&&d.n<97){
   const p=pts[0],line=lines[d.n<7?2:1];line.moveTo(left,Y(p.bin));line.lineTo(X(0),Y(p.bin));
  }
  if(lastPoint.x<d.n-view-1)continue;
  for(let j=1;j<pts.length;j++){
   const prev=pts[j-1],now=pts[j],age=d.n-1-now.x;
   if(age>view+1)continue;
   const path=lines[age<6?2:age<30?1:0];
   const from=X(prev.x),to=X(now.x),mid=(from+to)*.5;
   path.moveTo(from,Y(prev.bin));
   path.bezierCurveTo(mid,Y(prev.bin),mid,Y(now.bin),to,Y(now.bin));
  }
  if(lastPoint.x!==d.n-1)continue;
  let nearest=null,dist=5.5;
  for(const point of live){
   const gap=abs(point.bin-lastPoint.bin);
   if(gap<dist&&!attached.has(point)){dist=gap;nearest=point;}
  }
  if(nearest){lines[2].moveTo(X(lastPoint.x),Y(lastPoint.bin));lines[2].lineTo(head,Y(nearest.bin));attached.add(nearest);}
 }
 ink(lines[0],'#a35347',2.1,.63);beam(lines[1],'#ff5031',2.8,.78);beam(lines[2],'#ffeece',3.15,.95);
 const slit=new Path2D();slit.moveTo(head,top);slit.lineTo(head,bottom);
 ink(slit,'#ac4935',1.25,.76);
 const blade=new Path2D();
 for(let k=0;k<64;k++)blade.lineTo(head+W*.019*v.bands[k]**1.7,Y(k));
 beam(blade,white,2.15,.13+.74*v.live);
 for(const q of live){
  const yy=Y(q.bin),r=4.8+q.energy*5;
  writingHead(head,yy,r,.92);
  const hz=28*pow(580,(q.bin+.5)/64);
  type(hz>=1000?(hz/1000).toFixed(1)+'k':String(round(hz)),head-16,yy-12,14,'#ffb69a','right');
 }
 g.restore();
}
function collisionTracks(q){
 const tracks=[],energy=q.force,axis=q.angle*.37+q.band*tau/64;
 const rand=labRandom(floor(q.angle*14831));
 const count=round(23+energy*21+high*12);
 for(let j=0;j<count;j++){
  const jet=j%5<2,coil=!jet&&j%3!==0;
  const angle=jet?axis+PI*(j%2)+(rand()+rand()-1)*.76:tau*rand();
  const bin=(j*13+q.band)%64;
  const intensity=clamp(.19+.36*v.bands[bin]+.26*energy+.28*rand());
  const sign=rand()<.5?-1:1;
  const reach=jet?.79+rand()*.26:coil?.24+rand()*.48:.63+rand()*.23;
  const bend=sign*(jet?.06+rand()*.31:coil?2.6+rand()*5.8:.5+rand()*1.3);
  const lift=(j%2?1:-1)*(.28+rand()*.98);
  const steps=coil?42:24,points=new Float32Array((steps+1)*3);
  for(let i=0;i<=steps;i++){
   const u=i/steps,theta=angle+bend*u;
   const r=coil?reach*(1-exp(-5*u))*(.8+.2*u):reach*u;
   points.set([r*cos(theta),r*sin(theta),lift*u*(.88+.12*u)],3*i);
  }
  tracks.push({points,steps,jet,reach,intensity,span:.21+rand()*.29,
   lifetime:.82+rand()*.53,tower:jet&&j%3!==0?.07+rand()*.19:0});
 }
 return tracks;
}
function labRandom(seed){
 let key=(seed^(Number(a.seed)||1337))>>>0;
 return ()=>((key=Math.imul(key,1664525)+1013904223>>>0)/4294967296);
}
function collider(){
 const radius=min(W*(port?.26:.30),H*.288),cx=W*(port?.487:.474),cy=H*.524;
 const yaw=calm?-.38:-.43+sin(T*1.01-.37)*.48*eye;
 const pitch=calm?.25:.29+sin(T*.79+.46)*.36*eye;
 const co=cos(yaw),si=sin(yaw),cp=cos(pitch),sp=sin(pitch),lens=port?1390:1520;
 const zoom=1+snap*.025;
 const back=-375,fore=240,outer=378;
 const rig=v.collider??=(buildRig());
 g.save();g.translate(cx,cy);g.rotate(-.13);g.scale(zoom*radius/340,zoom*radius/340);
 function project(x,y,z){
  const side=x*co+z*si,depth=z*co-x*si;
  const height=y*cp-depth*sp,near=depth*cp+y*sp;
  const k=lens/(lens-near);
  return [side*k,height*k,near];
 }
 function polygon(path,points,z){
  for(let i=0;i<points.length;i++){
   const point=project(points[i][0],points[i][1],z);
   if(i===0)path.moveTo(point[0],point[1]);else path.lineTo(point[0],point[1]);
  }
  path.closePath();
 }
 function ringsAt(radii,z){
  const path=new Path2D();
  for(const r of radii){
   for(let j=0;j<=72;j++){
    const t=j*tau/72,[x,y]=project(r*cos(t),r*sin(t),z);
    if(j===0)path.moveTo(x,y);else path.lineTo(x,y);
   }
  }
  return path;
 }
 const array=new Path2D(),pads=new Path2D(),warm=new Path2D(),hot=new Path2D();
 const pulse=clamp(v.live*.25+(calm?.13:.78)*hit);
 for(const cell of rig.cells){
  polygon(array,cell.frame,back);
  polygon(pads,cell.pad,back);
  const front=.5+.5*sin(T*3.8-cell.phase);
  const strength=v.bands[cell.bin]*cell.gain+pulse*(.14+.45*front);
  if(strength>.36)polygon(strength>.75?hot:warm,cell.pad,back);
 }
 g.fillStyle='#292123';g.fill(pads);
 ink(array,'#805f58',1.06,.69);
 g.fillStyle='#983b2e';g.fill(warm);
 beam(hot,'#ff7050',1.68,.58);
 g.fillStyle='#ffc295';g.fill(hot);
 ink(ringsAt([351,370,383],back),'#b87b69',1.26,.62);
 const struts=new Path2D(),plates=new Path2D(),slots=new Path2D();
 for(const module of rig.stations){
  polygon(plates,module.panel,0);
  for(const [x,y] of module.anchors){
   const rear=project(x,y,back),front=project(x,y,fore);
   struts.moveTo(rear[0],rear[1]);struts.lineTo(front[0],front[1]);
  }
 }
 ink(struts,'#8c7065',1.4,.35);
 ink(ringsAt([345,outer],fore),'#ab8f7e',1.16,.36);
 ink(ringsAt([47,82,134,197,252,274,326,341,381],0),'#a6a298',1.18,.59);
 ink(plates,'#af8773',1.65,.8);
 const stationPower=new Path2D();
 for(const module of rig.stations){
  const val=v.bands[module.bin],angle=module.angle;
  for(let j=0;j<=12;j++){
   const t=angle-.233+j*.039,x=cos(t),y=sin(t);
   const [x1,y1]=project(x*278,y*278,0),[x2,y2]=project(x*324,y*324,0);
   slots.moveTo(x1,y1);slots.lineTo(x2,y2);
  }
  if(val>.025){
   for(let j=0;j<=12;j++){
    const t=angle-.18+j*.03*val,[x,y]=project(353*cos(t),353*sin(t),0);
    if(j===0)stationPower.moveTo(x,y);else stationPower.lineTo(x,y);
   }
  }
 }
 ink(slots,'#967466',1.03,.56);
 beam(stationPower,'#ff5141',3.05,.9);
 const beamline=new Path2D();
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const z=side*(((-T*580+i*165)%660+660)%660);
  const [x,y]=project(0,0,z),[X,Y]=project(0,0,z+side*48);
  beamline.moveTo(x,y);beamline.lineTo(X,Y);
 }
 beam(beamline,white,2.1,v.live*(calm?.14:.46));
 const current=v.waves.at(-1);
 let count=0;
 for(const q of v.waves){
  const age=v.t-q.born;
  if(age>1.38)continue;
  const bundle=q.tracks??=collisionTracks(q);
  if(q===current)count=bundle.length;
  const depth=Array.from({length:3},()=>({tail:new Path2D(),jet:new Path2D(),tip:new Path2D(),dots:new Path2D()}));
  const towers=new Path2D(),caps=new Path2D();
  for(const line of bundle){
   const {points,steps,span,lifetime,tower,intensity}=line;
   const vis=clamp((lifetime-age)/.26);
   if(vis<=0)continue;
   const reach=steps*clamp(age/span+.065),stop=calm?steps:max(1,Math.ceil(reach));
   const head=max(1,stop-(line.jet?5:4));
   let from=[0,0,0];
   for(let i=1;i<=stop;i++){
    const u=i*3,progress=calm?1:clamp(reach-i+1);
    const x=mix(points[u-3],points[u],progress),y=mix(points[u-2],points[u+1],progress),z=mix(points[u-1],points[u+2],progress);
    const to=project(x*340,y*340,z*340);
    const layer=depth[(to[2]+from[2])*.5<-105?0:to[2]+from[2]>210?2:1];
    const path=line.jet?layer.jet:layer.tail;
    path.moveTo(from[0],from[1]);path.lineTo(to[0],to[1]);
    if(i>=head&&(age<span+.13||calm&&age<.48)&&intensity>.44){
     layer.tip.moveTo(from[0],from[1]);layer.tip.lineTo(to[0],to[1]);
    }
    if(i%5===0&&line.jet){
     const size=1.65*lens/(lens-to[2]);
     layer.dots.rect(to[0]-size,to[1]-size,size*2,size*2);
    }
    from=to;
   }
   if(tower&&reach>=steps&&age<.82){
    const u=steps*3,x=points[u]*340,y=points[u+1]*340,z=points[u+2]*340;
    const d=1+tower*intensity*clamp((age-span)*12)*vis,dx=-y*.018,dy=x*.018;
    const quad=[[x-dx,y-dy],[d*x-dx,d*y-dy],[d*x+dx,d*y+dy],[x+dx,y+dy]];
    for(let i=0;i<quad.length;i++){
     const [sx,sy]=project(quad[i][0],quad[i][1],z);
     if(i===0)towers.moveTo(sx,sy);else towers.lineTo(sx,sy);
    }
    towers.closePath();
    const f=project(d*x-dx,d*y-dy,z),t=project(d*x+dx,d*y+dy,z);
    caps.moveTo(f[0],f[1]);caps.lineTo(t[0],t[1]);
   }
  }
  const strength=pow(clamp(1-age/1.37),1.34)*(.73+.27*q.force);
  g.save();g.globalAlpha=strength;
  for(const [j,layer] of depth.entries()){
   const scale=.67+j*.21;
   ink(layer.tail,['#bf3e34','#ff5743','#ff7c5c'][j],1.72*scale,.86);
   beam(layer.jet,'#ff422d',2.12*scale,.92);
   g.fillStyle=j===0?'#ffa086':white;g.fill(layer.dots);
   beam(layer.tip,white,2.25*scale,.64+j*.17);
  }
  g.fillStyle='#ff4b33';g.fill(towers);ink(caps,white,2.44,.92);
  g.restore();
 }
 glow(0,0,122,red,.14*v.live+flash*(.11+.47*light));
 glow(0,0,21+hit*17,white,hit*.77);
 arc(0,0,13,0,tau,white,1.6);cross(0,0,22,white);
 g.restore();
 if(!port){
  const x=W*.102;
  type('BX   '+String(v.serial).padStart(4,'0'),x,H*.705,18,white);
  type('TRK  '+String(count).padStart(4,'0'),x,H*.748,18,acid);
  marks(x,H*.78,W*.109,9,20,steel);
 }
 function buildRig(){
  const cells=[],stations=[];
  function square(x,y,r){return [[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]];}
  for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
   const x=i*45,y=j*45;
   if(x*x+y*y>338**2)continue;
   cells.push({frame:square(x,y,19.25),pad:square(x,y,6.15),
    bin:((i+7)*17+(j+7)*23)%64,phase:Math.hypot(i,j)*.68,
    gain:.23+.52*(.5+.5*sin(i*1.62+j*2.19))});
  }
  for(let j=0;j<12;j++){
   const angle=tau*j/12,co=cos(angle),si=sin(angle);
   const at=(r,w)=>[r*co-w*si,r*si+w*co];
   stations.push({angle,bin:(j*5)%64,panel:[at(355,-80),at(387,-80),at(396,-57),
    at(396,57),at(387,80),at(355,80)],anchors:[at(outer,-66),at(outer,66)]});
  }
  return {cells,stations};
 }
}

// Magnetic sector. Frequency addresses select illustrative m/z bins. Each ion
// packet first flies the arc, then illuminates the corresponding detector slit.
function massSector(){
 const rows=30,lab=v.sector??={peaks:new Float32Array(rows),tips:new Float32Array(rows),last:-9,cloud:[],stride:-1};
 const span=port?H*.625:W*.705,rise=port?W*.415:H*.38,fall=port?W*.192:H*.153;
 const axis=port?W*.566:H*.61,start=port?H*.206:W*.116;
 const tick=lab.last<0?0:v.t-lab.last;
 if(tick>.32||tick<0){
  lab.peaks.fill(0);lab.tips.fill(0);lab.cloud.length=0;lab.stride=-1;
 }
 lab.last=v.t;
 const channel=i=>(.165+.82*(i+.5)/rows);
 const measure=i=>round(400*channel(i)**2);
 // The newest row and the previous rows use identical flight times, even
 // when a new shot starts halfway through a sustained phrase.
 for(let j=21;j>=0;j--){
  const row=past(j);
  if(!row||row.id<=lab.stride)continue;
  lab.stride=row.id;
  // Keep the attacks, but space the weaker packets out along the slower arc.
  if(row.id%2&&row.pulse<.42)continue;
  for(let i=0;i<rows;i++){
   const b=floor((rows-1-i)*64/rows);
   const value=max(row.bins[b],row.bins[b+1]||0);
   if(value<.045)continue;
   const level=clamp(value**1.7*(.6+.78*row.pulse));
   const ratio=channel(i),duration=.19+ratio*1.02;
   lab.cloud.push({i,level,t:row.t,ratio,duration,hit:false});
  }
 }
 for(let i=0;i<rows;i++){
  lab.peaks[i]*=exp(-max(0,tick)*3.35);
  lab.tips[i]=max(0,lab.tips[i]-max(0,tick)*.69);
 }
 const traces=[new Path2D(),new Path2D(),new Path2D()],dots=new Path2D(),echo=new Path2D(),slits=new Path2D();
 g.save();
 if(port)g.transform(0,1,1,0,axis,start);
 else g.translate(start,axis);
 const letter=(label,x,y,size,colour,align='left')=>{
  g.save();g.translate(x,y);if(port)g.transform(0,1,1,0,0,0);
  type(label,0,0,size,colour,align);g.restore();
 };
 const graticule=new Path2D(),mask=new Path2D();
 for(let i=0;i<rows;i++){
  const ratio=channel(i),rx=span*ratio*.5;
  if(i%3===0){
   graticule.moveTo(0,0);graticule.ellipse(rx,0,rx,rise*ratio,0,PI,tau);
  }
  mask.rect(rx*2-6,12,12,8);
 }
 ink(graticule,'#625350',1.13,.55);
 ink(mask,'#967269',1.2,.76);
 for(let i=0;i<6;i++){
  const t=PI+(i+.5)*PI/6;
  const xx=span*.5*(1+cos(t)),yy=rise*sin(t);
  cross(xx,yy,5,'#918174');
 }
 // Deflection occurs above the slit. The returning beam never bends the baseline.
 for(const ion of lab.cloud){
  const age=v.t-ion.t,rx=span*ion.ratio*.5,ry=rise*ion.ratio;
  if(age<0||age>ion.duration+.46)continue;
  const u=clamp(age/ion.duration),tip=PI+PI*u,alpha=clamp(1-(age-ion.duration)/.46);
  if(!ion.hit&&u===1){
   ion.hit=true;
   const energy=ion.level*exp(-max(0,age-ion.duration)*3.35);
   lab.peaks[ion.i]=max(lab.peaks[ion.i],energy);lab.tips[ion.i]=max(lab.tips[ion.i],energy);
  }
  const amount=ion.level*alpha;
  if(amount<.038)continue;
  const path=amount>.56?traces[2]:amount>.23?traces[1]:traces[0];
  const lo=PI+PI*max(0,u-.13-.64*ion.level);
  path.moveTo(rx*(1+cos(lo)),ry*sin(lo));path.ellipse(rx,0,rx,ry,0,lo,tip);
  if(age>=ion.duration){
   if(age-ion.duration<.12&&amount>.26)slits.rect(rx*2-6,-7,12,15);
   continue;
  }
  const x=rx*(1+cos(tip)),y=ry*sin(tip);
  if(amount>.15){
   const size=1.5+amount*1.95;
   dots.moveTo(x+size,y);dots.arc(x,y,size,0,tau);
   const a0=max(PI,tip-.055-amount*.19);
   echo.moveTo(rx*(1+cos(a0)),ry*sin(a0));echo.ellipse(rx,0,rx,ry,0,a0,tip);
  }
 }
 lab.cloud=lab.cloud.filter(ion=>v.t-ion.t<ion.duration+.46);
 ink(traces[0],'#952517',1.18,.69);
 ink(traces[1],red,1.95,.86);beam(traces[2],acid,3,.90);
 beam(echo,white,2.06,.95);g.fillStyle=white;g.fill(dots);
 seg(0,0,span+15,0,'#a69f99',1.36);
 seg(span*.13,fall+36,span+15,fall+36,'#634f4a',1.2);
 g.fillStyle=white;g.fill(slits);
 const peakPath=new Path2D(),base=fall+35;
 let strong=0;
 for(let i=0;i<rows;i++){
  if(lab.peaks[i]>lab.peaks[strong])strong=i;
  const x=channel(i)*span,mag=lab.peaks[i],ht=mag*fall;
  const dx=span*.009;
  peakPath.lineTo(x-dx,base);peakPath.lineTo(x-dx*.33,base-ht*.27);peakPath.lineTo(x,base-ht);
  peakPath.lineTo(x+dx*.33,base-ht*.27);peakPath.lineTo(x+dx,base);
  if(mag>.13)seg(x,base-ht,x,base,mag>.5?red:'#791910',4.7);
  if(lab.tips[i]>.03)seg(x-dx*.65,base-fall*lab.tips[i],x+dx*.65,base-fall*lab.tips[i],acid,2.5);
  if(i%5===4)letter(String(measure(i)),x,base+22,port?14:17,steel,port?'left':'center');
 }
 beam(peakPath,white,2.15,.92);
 if(lab.peaks[strong]>.04){
  const x=channel(strong)*span,y=base-lab.peaks[strong]*fall;
  writingHead(x,y,8,1);glow(x,y,60,red,.34);
  if(!port)letter('m/z  '+String(measure(strong)).padStart(3,'0'),0,base-14,20,white);
  else letter('m/z  '+String(measure(strong)).padStart(3,'0'),-37,4,18,white);
 }
 // An upstream focus and two split plates mark the injection point.
 const injector=new Path2D();
 for(const d of [-1,1]){
  const x=d*16;
  seg(x,-10,x,58,'#afa89f',3.5);
  seg(x*1.7,62,x,62,white,3);
  seg(x*1.7,62,x*1.7,112,'#a25446',3);
 }
 injector.moveTo(0,119);injector.lineTo(0,0);beam(injector,red,4.3,.34+.64*v.live);
 const head=116*(1-((v.mem.total%2)+clamp(v.mem.carry/v.mem.period))*.5);
 writingHead(0,head,6,v.live);glow(0,0,63,acid,.15+hit*.62);
 if(!port){
  letter('ION',-16,150,18,steel);
  letter('B ⊗',span*.83,-rise*.91,21,acid);
  letter('SECTOR   180°',span*.83,-rise*.91+32,16,steel);
 }
 g.restore();
}

// Eight side readings share the same low-to-high axis, including the polar scale.
function sideScale(style){
 const x=W*.862,w=W*.083,y=H*.187,h=H*.651,step=h/48;
 const m=v.mem;
 const stereo=a.stereo?.available&&a.stereo.left?.spectrum?.length&&a.stereo.right?.spectrum?.length;
 if(style===3&&selected===11){
  v.rail=style;phaseSpectrum(x,y,w,h,stereo);return;
 }
 if(style===3&&!stereo)style=1;
 v.rail=style;
 g.save();
 if(model===8)g.globalAlpha=.49-.26*(v.targetGlow||0);
 if(style===7){
  const cx=W*.425,cy=H*.535,R=min(W*.439,H*.416);
  let k=0;
  for(let j=0;j<64;j++){
   const t=.5*PI-j/63*PI,mag=v.bands[j];
   const d=R+4+mag*62;
   seg(cx+R*cos(t),cy+R*sin(t),cx+d*cos(t),cy+d*sin(t),j<21?red:white,j%4?2:4);
   if(mag>v.bands[k])k=j;
  }
  const theta=.5*PI-k/63*PI;
  arc(cx,cy,R-7,-PI/2,PI/2,'#846564',1);
  if(v.bands[k]>.08){
   g.globalAlpha=.56;
   seg(cx+R*cos(theta),cy+R*sin(theta),cx+R*.6*cos(theta),cy+R*.6*sin(theta),acid,1.2);
   writingHead(cx+R*.6*cos(theta),cy+R*.6*sin(theta),7,1);
  }
 }else if(style===8){
  for(let j=0;j<3;j++){
   const trace=new Path2D(),xx=x+(j+.5)*w/3;
   for(let i=0;i<96;i++){
    const t=read(j,i*3)*w*.23;
    trace.lineTo(xx+t,y+h*(1-i/95));
   }
   seg(xx,y,xx,y+h,'#383333',1);
   beam(trace,j===1?red:white,2.1,.84);
   writingHead(xx+read(j,0)*w*.23,y+h,5,.83);
  }
 }else{
  const line=new Path2D();
  for(let j=0;j<48;j++){
   const yy=y+h-step*(j+.5),k=floor(64*j/48),mag=v.bands[k],col=j<16?red:white;
   if(style===1){
    const alpha=g.globalAlpha;g.globalAlpha=alpha*(.29+mag*.64);
    box(x,yy,max(2,mag*w),step*.44,col);
    box(x+w*m.hold[k],yy,2.7,step*.67,acid);
    g.globalAlpha=alpha;
   }else if(style===2){
    for(let i=0;i<18;i++){
     const row=past(i);if(!row)break;
     g.globalAlpha=(1-i/20)*row.bins[k];
     box(x+w*(17-i)/18,yy,w/18+1,step*.89,i===0?white:acid);
    }
    g.globalAlpha=1;
   }else if(style===3){
    const bin=round(28*pow(580,k/64)/(a.binHz||23));
    for(const side of [-1,1]){
     const channel=side<0?a.stereo.left:a.stereo.right;
     const val=quiet?0:clamp(channel.spectrum[bin]||0);
     box(x+w*.5+side*2,yy,side*w*.45*val,step*.56,side>0?red:white);
    }
   }else if(style===4){
    for(let t=0;t<10;t++)box(x+t*w/10,yy,w*.081,step*.66,t<mag*10?(t>6?white:red):'#1e1414');
   }else if(style===5){
    let mean=0,n=0;
    for(let i=0;i<14;i++){const r=past(i);if(!r)break;mean+=r.bins[k];n++;}
    const delta=mag-mean/max(1,n);
    const xx=x+w*clamp(.5-delta*.9);
    seg(x+w*.5,yy,xx,yy,delta>0?red:steel,3);
    line.lineTo(xx,yy);
   }else if(style===6&&j%2===0){
    type(digits(round(mag*255),1),x,yy,min(w*.2,step*1.62),mag>.48?'#d1ccc0':mag>.28?red:'#59433e');
   }
  }
  if(style===5)beam(line,white,2.7);
 }
 g.restore();
}
function caption(){
 const m=v.mem,x=W*.101,y=H*.128;
 const sz=min(port?68:65,W*.61/(code.length*.8+tag.length*.67+.4));
 g.save();
 glow(x+180,y,460,'#010304',.92,100);
 type('ÍCARO   /   '+clockLabel(),x,y-sz*.8,17,steel);
 const next=legend(code,x,y,sz,white,600)+sz*.19;
 legend(tag,next,y,sz,red,500);
 const {r,col,val}=focusByte(),num=readout(val);
 const label=['HEX','BIN','DEC'][m.base];
 const edge=W*.9,base=H*.901;
 type(label+'  '+num,edge,y,port?21:28,white,'right',600);
 type('0x'+address(r)+' + '+col,edge,y-34,16,steel,'right');
 seg(x,base-22,edge,base-22,'#423c38',1.35);
 const labelSize=port?18:21;
 type('RX '+String(selected).padStart(2,'0'),x,base,labelSize,steel);
 const offset=x+W*.116;
 const last=m.total-1;
 for(let i=0;i<50;i++){
  const row=past(i);
  if(!row)continue;
  const xx=offset+W*.0098*(49-i),ht=2+H*(.009*row.amp+.023*row.pulse);
  box(xx,base+7-ht,W*.005,ht,row.pulse>.42?white:red);
 }
 for(const q of m.marks){
  const d=q.id-last;
  if(d< -8||d>9)continue;
  const xx=offset+W*.0098*(49+d);
  arc(xx,base-7,5,0,tau,q.result<0?red:white,1.6);
  if(q.result>0)box(xx-3,base-10,6,6,white);
 }
 type(m.pid?'PID '+String(m.pid).padStart(3,'0'):'LIVE',edge,base,labelSize,m.pid?acid:steel,'right',600);
 g.restore();
}
// The glass has its own coordinates, independent of the electronic signal.
// Cache actual geometry rather than re-rolling a texture on each visit.
// RGB masks for grazing reflection, diffuse residue and refracting grooves.
function glassPlate(){
 const seed=Number(a.seed??1337)>>>0;
 const prefix=seed+'/',identity=prefix+selected;
 if(s.glassKey===identity)return;
 const plates=s.plates??=new Map();
 if(!s.glassKey?.startsWith(prefix)){
  for(const tile of plates.values())tile.width=tile.height=0;
  plates.clear();
 }
 const cached=plates.get(identity);
 if(cached){
  s.glass=cached;s.glassKey=identity;
  return;
 }

 const size=1024,canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 const c=canvas.getContext('2d',{alpha:false});
 let key=(seed^Math.imul(selected,2246822519))>>>0;
 const rand=()=>((key=Math.imul(key,1664525)+1013904223>>>0)/4294967296);
 const spread=()=>rand()+rand()-1;
 c.fillStyle='#000';c.fillRect(0,0,size,size);
 c.globalCompositeOperation='lighter';
 c.lineCap='round';

 function residue(x,y,rx,ry,angle,opacity){
  c.save();
  c.translate(x,y);c.rotate(angle);c.scale(rx,ry);
  const soft=c.createRadialGradient(0,0,0,0,0,1);
  soft.addColorStop(0,'rgba(0,255,0,.65)');
  soft.addColorStop(.42,'rgba(0,255,0,.36)');
  soft.addColorStop(1,'rgba(0,255,0,0)');
  c.fillStyle=soft;c.globalAlpha=opacity;c.fillRect(-1,-1,2,2);
  c.restore();
 }
 const [zoneX,zoneY,axis,density]=wear;
 const wearX=zoneX+spread()*58,wearY=zoneY+spread()*55;
 residue(wearX,wearY,225,164,axis+.48,.21);
 residue(311+spread()*139,586+spread()*96,182,89,-.67,.09);
 residue(615+spread()*122,826+spread()*97,129,62,.29,.08);
 for(let i=0;i<22;i++){
  const scrub=i<13;
  const x=scrub?wearX+spread()*224:70+rand()*884;
  const y=scrub?wearY+spread()*169:76+rand()*872;
  residue(x,y,16+rand()*117,8+rand()*43,axis+.35+spread()*.7,.025+rand()*.15);
 }

 function groove(x,y,length,angle,sag,width,shine,depth){
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const half=length*.5;
  const x1=x-dx*half,y1=y-dy*half;
  const x2=x+dx*half,y2=y+dy*half;
  const cx=x-dy*sag,cy=y+dx*sag;
  if(depth){
   // A narrow dark edge beside the specular crest.
   const edge=.8+width*.27,ox=-dy*edge,oy=dx*edge;
   c.strokeStyle='#00f';c.globalAlpha=depth;c.lineWidth=width*.78;
   c.beginPath();c.moveTo(x1+ox,y1+oy);c.quadraticCurveTo(cx+ox,cy+oy,x2+ox,y2+oy);c.stroke();
  }
  c.strokeStyle='#f00';c.globalAlpha=shine;c.lineWidth=width;
  c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(cx,cy,x2,y2);c.stroke();
 }

 // Overlapping passes with broad bends and staggered endpoints.
 // Keep the strongest wear asymmetrical, with independent shorter fields.
 const passes=[
  [wearX-81,wearY-57, 173,94,.43,205, .24,20,.55],
  [wearX+25,wearY+45, 139,111,-.25,228,-.27,17,.48],
  [wearX+47,wearY+32, 119,105,.67,151, .17,14,.38],
  [300+spread()*75,354+spread()*93,139,73,-.49,142,.22,12,.30],
  [562+spread()*85,705+spread()*74,160,97,.19,153,-.24,14,.32],
  [249+spread()*64,773+spread()*84,109,90,.88,114,.13,9,.27]
 ];
 for(const [x,y,sx,sy,angle,length,arc,count,strength] of passes){
  for(let i=0;i<count*density;i++){
   const span=length*(.30+rand()*1.46);
   const shine=strength*(.22+rand()**1.8*.78);
   groove(x+spread()*sx,y+spread()*sy,span,axis+angle+spread()*.68,
    span*(arc+spread()*.28)*.73,.47+rand()*.69,shine,shine*(.47+rand()*.48));
  }
 }

 // A few individually legible marks, around the edge of larger rubbed areas.
 for(let i=0;i<8;i++){
  const worn=i<5;
  const x=worn?wearX+spread()*177:112+rand()*800;
  const y=worn?wearY+spread()*138:113+rand()*800;
  const span=96+rand()**1.2*302;
  groove(x,y,span,axis+spread()*1.35,span*spread()*.22,.96+rand()*.28,.34+rand()*.24,.30+rand()*.31);
 }
 for(let i=0;i<94;i++){
  const x=rand()*size,y=rand()*size,span=3+rand()**2.2*44;
  groove(x,y,span,rand()*Math.PI,span*spread()*.15,.44+rand()*.49,.07+rand()**3*.21,.07);
 }

 c.fillStyle='#0f0';
 for(let i=0;i<1040;i++){
  const patch=i<576;
  const x=patch?wearX+spread()*290:rand()*size;
  const y=patch?wearY+spread()*253:rand()*size;
  const dot=.61+rand()**5*2.06;
  c.globalAlpha=.029+rand()**3*(patch?.21:.15);
  c.fillRect(x,y,dot,dot*(.66+rand()*.41));
 }
 for(let i=0;i<18;i++){
  const x=rand()*size,y=rand()*size;
  const dust=1+rand()**2*2.15;
  residue(x,y,dust*2.4,dust*1.6,spread()*1.8,.35+rand()*.25);
  c.globalAlpha=.14+rand()*.28;
  c.beginPath();c.ellipse(x,y,dust*.62,dust*.41,spread(),0,2*Math.PI);c.fill();
 }

 // Keep coincident marks within the usable range of the masks.
 c.globalCompositeOperation='source-over';c.fillStyle='#000';c.globalAlpha=.22;
 c.fillRect(0,0,size,size);
 plates.set(identity,canvas);
 s.glass=canvas;s.glassKey=identity;
}

function makeLens(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,preserveDrawingBuffer:false});
 if(!gl)return null;
 let program,tex,loc,etch,feedback,glassId,lastW,lastH,readBuffer,heldStep,echoReady;
 function prepare(){
  program=gl.createProgram();
  function compile(kind,src){
   const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER,`#version 300 es
   out vec2 uv;
   void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);
   }`);
  compile(gl.FRAGMENT_SHADER,`#version 300 es
   precision highp float;
   in vec2 uv;
   uniform sampler2D film,abrasion,echo;
   uniform vec4 fault;
   uniform vec2 spot;
   uniform vec4 panel,lightFX;
   uniform vec4 pose,drive,screen,optics,edit;
   out vec4 image;
   float noise(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
   }
   void main(){
    float t=drive.x,kick=drive.y,cut=drive.z,live=drive.w;
    float prism=lightFX.x,light=lightFX.y,sweep=lightFX.z,grade=lightFX.w;
    vec2 ratio=screen.xy/min(screen.x,screen.y);
    vec2 p=(uv-.5)*ratio;
    // Inverse projection onto tilted glass. The surface stays put when
    // the video sync slips underneath it.
    float c=cos(pose.x),s=sin(pose.x);
    p=mat2(c,-s,s,c)*p;
    vec2 skew=vec2(screen.z,fault.w);
    float depth=max(.5,1.+dot(p,skew));
    p*=sqrt(1.+skew*skew)/(depth*pose.y);
    vec2 ray=p/ratio;
    ray*=1.+optics.x*dot(ray,ray);
    vec2 coord=ray+pose.zw;
    vec2 pane=coord/1.24+.5;
    float edge=dot(uv-.5,uv-.5);
    float focus=dot(ray,vec2(optics.y,1.))-edit.z;
    float coc=optics.z*smoothstep(.092,.66,abs(focus));
    vec3 wear=texture(abrasion,pane,-.23).rgb;
    coord+=vec2(.0017,-.0026)*wear.b;
    float fx=fault.x,env=fault.y,pos=fault.z;
    float phase=1.-env,line=floor(uv.y*screen.y*.35);
    if(panel.y>0.)coord=uv-.5;
    float frame=floor(t*30.),row=floor(uv.y*49.);
    float splice=0.,tear=0.,trace=0.,fold=0.;
    if(env>0.){
     // Deflection fails on one axis. The last scan line contracts while the
     // glass, dirt and specular reflections stay in the original projection.
     float age=edit.x;
     fold=smoothstep(.094,.254,age)*(1.-smoothstep(.318,.465,age));
     float pinch=smoothstep(.213,.314,age)*(1.-smoothstep(.32,.436,age));
     float rebound=.087*sin(42.*(age-.46))*exp(-max(0.,age-.46)*14.)*step(.46,age);
     bool vertical=(fx==1.||fx==5.)&&panel.y==0.;
     vec2 d=vertical?coord.yx:coord;
     float band=noise(vec2(row,floor(age*24.)));
     tear=(band-.5)*step(.67,noise(vec2(row*.31,frame)))*env;
     float span=1.-.61*pinch;
     float lineY=.068*(pos-.5)+.008*sin(29.*d.x+age*41.)*(1.-fold);
     d.y-=lineY*fold;
     trace=smoothstep(.55,1.,fold)*(1.-smoothstep(.18*span,.54*span,abs(d.x)))*
      (exp(-abs(d.y)*500.)+.24*exp(-abs(d.y)*68.));
     d/=vec2(span,1.-.987*fold+rebound);
     d.x+=tear*.37+.045*edit.y*env*sin(26.*age+19.*d.y);
     coord=vertical?d.yx:d;
     splice=step(.57,band)*env*.89;

     if(fx==0.)coord.x+=.058*env*sin(phase*5.+coord.y*38.)*exp(-27.*abs(uv.y-pos));
     if(fx==1.)coord.x+=(mod(line,2.)-.5)*.05*env*smoothstep(phase-.24,phase+.05,1.-uv.y);
     if(fx==3.){
      float ri=floor((coord.y+.5)*18.)-floor(pos*18.);
      if(ri==0.||ri==1.)coord.y+=(1.-2.*ri)*env/18.;
     }
     if(fx==4.&&abs(uv.y-pos)<.12*env)
      coord=mix(coord,floor(coord*vec2(92.,68.))/vec2(92.,68.),env);
     if(fx==5.&&abs(uv.x-pos)<.034*env)splice=.84;
     if(fx==6.){
      vec2 d=coord*ratio-vec2(pos-.5,.04);
      float r=length(d);
      coord+=d*env*.25*sin(30.*r-phase*8.)*exp(-18.*abs(r-phase*.64));
     }
    }
    vec2 f=coord/1.24+.5;
    // Failed rows keep their addresses until the controller resets.
    float bad=0.,stuck=0.;
    if(panel.y>0.){
     float page=floor(uv.y*36.);
     float lane=floor(uv.y*360.);
     float bank=noise(vec2(page,13.));
     float word=floor(uv.x*8.+bank*5.);
     bad=step(1.-.73*panel.z,noise(vec2(word,page)));
     stuck=step(1.-.48*panel.z,bank);
     f.x+=bad*(noise(vec2(lane,7.))-.5)*.15;
     f.y=mix(f.y,.5+mod(lane,5.)*.0016,stuck);
    }
    // Lateral chromatic aberration grows off axis, and with a lens punch.
    vec2 fringe=(.00086+.0028*edge+.0037*kick+.022*cut+.003*edit.w)*ray;
    fringe=clamp(fringe,-1.12/screen.xy,1.12/screen.xy)+(.011*cut+.0018*kick+.002*edit.w)*ray;
    fringe+=prism*(.0032+.009*edge+.005*kick)*ray;
    fringe.x+=.21/screen.x+tear*.042;
    if(panel.y>0.){fringe=vec2(0.);coc=0.;splice=0.;}
    vec3 rgb=vec3(textureLod(film,f+fringe,coc).r,textureLod(film,f,coc).g,textureLod(film,f-fringe,coc).b);
    vec3 haze=textureLod(film,f,2.+coc*.57).rgb*.30+textureLod(film,f,3.85).rgb*.45+textureLod(film,f,5.6).rgb*.48;
    rgb=rgb*.9+haze*(.53+light*(.46+.32*kick)+.09*kick+cut*.18);
    if(fx==4.&&abs(uv.y-pos)<.12*env)rgb=mix(rgb,floor(rgb*4.)*.25,env);
    if(screen.w>0.&&splice>.01)rgb=mix(rgb,textureLod(echo,f+vec2(.12*tear,.018),0.).rgb,splice);

    // Phosphor slots are etched into the tube, independent of the signal.
    // Suppress the mask before its pitch falls below the pixel grid.
    vec2 cell=vec2(pane*ratio)*min(585.,min(screen.x,screen.y)*.335);
    vec2 filterWidth=fwidth(cell);
    vec2 detail=(1.-smoothstep(vec2(.32),vec2(.51),filterWidth))*(1.-smoothstep(.4,2.,coc));
    vec3 slots=cos(6.283185*cell.x+vec3(0.,2.0944,4.1888));
    rgb*=1.+detail.x*slots*(.063+.096*edit.w+.10*sweep);
    rgb*=1.+detail.y*(.08+.095*sweep)*(cos(6.283185*cell.y)-.47);
    float scanY=fract(pane.y+.195*t)-.5;
    float scan=exp(-26.*abs(scanY));
    rgb*=1.+live*sweep*(.88*scan+.3*exp(-270.*abs(scanY)));
    rgb+=sweep*scan*vec3(.046,.022,.012);
    rgb*=1.-smoothstep(.458,.5,max(abs(f.x-.5),abs(f.y-.5)));
    // The crest of each scratch reflects a swept strip light. Its buried
    // edge both occludes and refracts the phosphor one plane below it.
    float lineLight=dot(pane,vec2(1.,.53))-.88-.16*sin(t*.72)-.45*skew.x;
    float gleam=exp(-6.6*abs(lineLight));
    float pool=exp(-8.*dot(pane-spot,pane-spot));
    float glint=.24+.40*gleam+.31*pool+.09*cut+light*(.39*gleam+.21*pool+.26*kick);
    vec3 reflection=vec3(.86,.91,.93)*(wear.r*glint+wear.g*(.18+.24*gleam+.18*pool));
    rgb*=1.-min(.62,wear.b*.77+wear.g*.38);
    rgb+=reflection+(.008*gleam+.019*pool)*vec3(.78,.93,.97);
    rgb*=1.-smoothstep(.085,.56,edge)*.68;
    float y=dot(rgb,vec3(.35,.52,.13));
    // Silver print, red gel, and high contrast monochrome with red registration.
    vec3 printRGB=rgb;
    if(optics.w==1.)printRGB=vec3(y*1.13);
    if(optics.w==2.)printRGB=mix(vec3(y)*.8,vec3(y*1.54,y*.125,y*.08),smoothstep(.025,.28,y))+max(y-.72,0.)*.87;
    if(optics.w==3.)printRGB=mix(vec3(y)*1.24,rgb,smoothstep(.23,.72,rgb.r-rgb.g));
    rgb=mix(rgb,printRGB,grade);
    float grain=noise(gl_FragCoord.xy+frame*3.)-.5;
    rgb+=grain*(.017+.027*live+.043*cut);
    if(panel.x>0.){
     if(panel.y>0.){
      float pulse=.5+.5*cos(panel.w*12.);
      float ink=max(rgb.r,max(rgb.g,rgb.b));
      float bits=noise(floor(uv*vec2(640.,360.)));
      float scar=bad*step(.72,bits);
      float voltage=.22+.12*pulse+ink*1.35+scar*.55;
      voltage*=1.-.87*stuck*step(.35,bits);
      rgb=vec3(voltage,.17*ink*ink,.075*ink*ink)*(1.-smoothstep(.45,.98,fold));
     }
     // Physical RGB stripes stay fixed while the signal breaks up.
     vec2 cell=gl_FragCoord.xy/max(3.,min(screen.x,screen.y)/720.);
     vec3 mask=cos(6.283185*(cell.x-vec3(.16667,.5,.83333)));
     rgb*= (1.+.29*mask)*(.94-.115*cos(6.283185*cell.y));
    }
    rgb+=trace*vec3(1.4,.72,.51);
    image=vec4(rgb,1.);
   }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  loc=['pose','drive','screen','fault','optics','edit','spot','panel','lightFX'].map(name=>gl.getUniformLocation(program,name));
  gl.useProgram(program);
  function sampler(unit,name){
   const item=gl.createTexture();
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,item);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.uniform1i(gl.getUniformLocation(program,name),unit);
   return item;
  }
  etch=sampler(1,'abrasion');
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  feedback=sampler(2,'echo');glassId=null;lastW=lastH=0;heldStep=-1;echoReady=false;
  readBuffer=gl.createFramebuffer();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.activeTexture(gl.TEXTURE0);
 }
 function lost(e){e.preventDefault();}
 canvas.addEventListener('webglcontextlost',lost);
 canvas.addEventListener('webglcontextrestored',prepare);prepare();
 return {
  draw(image,w,h,pose,drive,slope,fx,glass,identity,optics,edit,wear,panel,lightFX){
   if(gl.isContextLost())return null;
   const resized=canvas.width!==w||canvas.height!==h;
   const ready=!resized&&glassId===identity&&lastW===image.width&&lastH===image.height;
   if(resized){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
   gl.useProgram(program);
   // Repeat the last GPU draw, including its camera and grain. The CPU keeps
   // sampling the music, so the first good frame jumps directly back to live.
   const age=edit[0],active=fx[1]>0;
   const step=!active?-1:age<.093?0:age>=.39&&age<.616?1+floor((age-.39)/.076):-1;
   if(!ready||!active)echoReady=false;
   if(ready&&step>=0&&(step===0||step===heldStep)){
    gl.drawArrays(gl.TRIANGLES,0,3);return canvas;
   }
   heldStep=step;
   if(glassId!==identity){
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,etch);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,glass);
    gl.generateMipmap(gl.TEXTURE_2D);gl.uniform2f(loc[6],wear[0]/1024,wear[1]/1024);glassId=identity;
   }
   // Read the previous input texture. The browser can discard its own drawing
   // buffer after compositing, making that buffer unsuitable for frame echoes.
   if(ready&&active&&!echoReady){
    echoReady=true;
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,feedback);
    gl.bindFramebuffer(gl.FRAMEBUFFER,readBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,lastW,lastH,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   }
   lastW=image.width;lastH=image.height;
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.uniform4fv(loc[8],lightFX);gl.uniform4fv(loc[7],panel);gl.uniform4fv(loc[3],fx);gl.uniform4fv(loc[4],optics);gl.uniform4fv(loc[5],edit);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.uniform4fv(loc[0],pose);gl.uniform4fv(loc[1],drive);gl.uniform4f(loc[2],w,h,slope,echoReady?1:0);
   gl.drawArrays(gl.TRIANGLES,0,3);return canvas;
  },
  dispose(){
   canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',prepare);
   gl.deleteFramebuffer(readBuffer);gl.deleteProgram(program);
   for(const item of [tex,etch,feedback])gl.deleteTexture(item);
   canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
 };
}
// An optical cut changes the lens, never the clock or the recorded samples.
// Coordinates below are points of interest in the instrument plane.
const side=v.take%2?1:-1;
const view=(calm||interrupted)?0:v.view,macro=(view===3||view===5)&&eye>.55;
const age=v.viewAge,settle=calm?0:clamp((v.t-v.mem.lastLock)/.47);
// The camera keeps its framing when a treatment fades out. Only its movement
// and the optical response follow the phrase, never the recorded audio data.
const effects=v.effects;
const strength=interrupted?0:eye*clamp((v.t-v.fault-.65)/.65)*(.5+.5*effects.energy);
const [impact,glide,focus,prism,light,scan]=effects.levels.map(n=>n*strength);
const drift=glide*(.33+.67*settle);
const cut=calm||interrupted?0:exp(-max(0,v.t-v.edit)*11)*(.57+.43*v.force)*(.11+.58*impact+.22*glide);
const push=1-exp(-age*(rhythm?1.7:.71)),snap=flash*impact*(rhythm?1:.72);
const velocity=eye*(rhythm?.71:.48),aspect=min(1,1.8*H/W,1.95*W/H);
const [panX,panY]=({
 1:[-.265,port?.012:-.048],3:[.11*sin(T*.68),.079*cos(T*.92)],4:[.085,.065],
 9:[-.02,.013],11:[-.054,.032],12:[.145,-.03],14:[.0,-.024],15:port?[.085,-.17]:[-.14,.018]
})[selected];
const [roll,dolly,yaw,tilt,defocus]=[
 [.017,.016,0,0,.45], [.107,.133,-.163,.087,1.3], [-.087,.105,.11,-.075,.85],
 [.19,.74,-.22,.13,2.35], [-.05,.126,-.065,-.206,1.63], [-.255,1.15,.28,-.085,2.65]
][view];
const rack=macro?1:0,span=(push-.5)*(.18+glide);
const angle=(bank+drift*.052*sin(T*.83)+side*(velocity*roll*(1+span*.45)+snap*.048+cut*.088))*aspect;
const travel=selected===4&&!macro?.62:1;
const zoom=.991+drift*(.018+.019*sin(T*1.37))+velocity*dolly*travel*(1+span*(view===2?-.89:.42)+.21*glide)+
 snap*.095+cut*(rhythm?.236:.084)+turn*.021*impact;
const offX=velocity*(panX*(macro?.92:view===4?.32:.065)+side*span*(view===1?.127:.029))
 +drift*.028*sin(T*.69)+.009*side*snap;
const offY=velocity*(panY*(macro?.87:.17)+span*(view===4?.108:.025))
 +drift*.034*cos(T*.89)+.005*snap;
const pose=[angle,zoom,offX,offY];
const ax=(slope+side*yaw*velocity*(1-.53*span))*(port?1:min(1,1.55*H/W));
const ay=(pitch+tilt*velocity*(1+.41*span))*(port?min(.73,1.02*W/H):1);
// Keep the name on the glass at medium distances. A macro shot deliberately
// fills the entire frame with the working part of the instrument.
if(!macro){
 const rx=W/1000,ry=H/1000;
 const cs=cos(angle),sn=sin(angle);
 const fx=zoom*rx/Math.sqrt(1+ax*ax),fy=zoom*ry/Math.sqrt(1+ay*ay);
 const left=selected===1&&port?-.36:-.405,top=selected<4?-.382:-.41;
 // Include the decoded byte at the lower left as well as the memory header.
 const anchors=[[left,top],[left+min(.59,600/W),top]];
 if(selected===4)anchors.push([-.408,.30]);
 for(const [x,y] of anchors){
  const u=(x-pose[2])*fx,w=(y-pose[3])*fy,z=1-u*ax-w*ay;
  pose[2]+=min(0,cs*u-sn*w+.47*rx*z)/(fx*(cs-.47*rx*ax));
  pose[3]+=min(0,sn*u+cs*w+.466*ry*z)/(fy*(cs-.466*ry*ay));
 }
}
// PEEK has its own latched alarm. Collapse it just before the memory reboot.
const faultAge=interrupted?(panic?elapsed-4.9:-1):v.faultScene===model?v.t-v.fault:-1;
const fault=calm||faultAge<0?0:clamp(1-faultAge/.72);
const stock=calm||interrupted?0:v.stock;
// Keep the same print across adjacent shots. Leave room for colour fringing
// in a prism phrase and let the silver print mute the inactive red grid.
const reveal=clamp((v.t-v.stockSince)/(stock===3?.25:.46))*(rhythm?1:clamp((2.5-age)/.87));
const colourMix=stock===1?clamp(.94+.28*light+.34*scan+.18*focus-1.12*prism):
                stock===2?clamp(.72+.27*focus-.45*prism):clamp(1.03-.6*prism);
const grade=reveal*reveal*(3-2*reveal)*colourMix;
const optics=[.017+velocity*(.02+.08*rack)+.073*prism+.06*cut,side*(.34+roll*2.1+.25*focus),
              defocus*(.36+.32*velocity)+1.8*focus+cut,stock];
const edit=[fault?faultAge:0,side,-span*.24*(macro?1:.37)+.21*focus*sin(effects.time*2.36),rack*velocity];
const lightFX=[prism*(.66+.47*high),light*(.75+.35*mid),scan*(.72+.4*high),grade];
backdrop();glassPlate();
// Latch the last readable frame. Resize invalidates the backing store.
const freeze=panic&&elapsed>=1.12;
if(!freeze||v.latchedW!==sw||v.latchedH!==sh){
 v.latchedW=freeze?sw:0;v.latchedH=sh;
 g.setTransform(1,0,0,1,0,0);g.drawImage(s.paper,0,0);
 g.save();g.scale(sw/(W*overscan),sh/(H*overscan));g.translate(W*.12,H*.12);
 g.lineCap='round';g.lineJoin='round';
 if(reboot){
  box(-W*.12,-H*.12,W*overscan,H*overscan,'#000');
  if(elapsed>5.48){
   type('MEMORY RESET',W*.5,H*.47,39,red,'center',700);
   box(W*.35,H*.53,W*.3*clamp((elapsed-5.48)/.61),5,white);
  }
 }else{
  g.save();drawScene();g.restore();
  if(model>2&&!macro)caption();
  if(panic)peekWindows();
  if(model>2||model>0&&opts.reactorRail)sideScale(scaleStyle);
 }
 g.restore();
}
const screen=s.lens?.draw(s.base,width,height,pose,[T,flash*clamp(impact+prism+light),cut,v.live],ax,
 [panic?3:v.kind,fault,v.faultPos||.5,ay],s.glass,s.glassKey,optics,edit,wear,[selected===4?1:0,panic,damage,elapsed],lightFX);
if(screen&&a.directWebGL&&a.presentWebGL)a.presentWebGL(screen);
else if(screen)p.drawingContext.drawImage(screen,0,0,p.width,p.height);
else{
 const target=p.drawingContext;
 target.save();target.fillStyle='#020507';target.fillRect(0,0,p.width,p.height);
 target.translate(p.width*.5,p.height*.5);target.rotate(angle);target.scale(zoom,zoom);
 target.drawImage(s.base,(-.62-pose[2])*p.width,(-.62-pose[3])*p.height,p.width*overscan,p.height*overscan);
 target.globalCompositeOperation='screen';target.globalAlpha=.54;
 target.filter='grayscale(1) brightness(240%)';
 target.drawImage(s.glass,(-.62-pose[2])*p.width,(-.62-pose[3])*p.height,p.width*overscan,p.height*overscan);
 target.restore();
}
