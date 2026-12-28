// @putsputs-sharp-canvas
// @putsputs-native-host-v1
// OSC / AFTERIMAGE • three instruments on the same smoked-glass plate.
/* global p, a, s */
const c=p.drawingContext, opts=a.presetParams??{};
const model=opts.model??0, gain=opts.scopeGain??1, shape=opts.scopeWaveform??0;
const dt=Math.max(0,Math.min(.1,a.analysisDt??a.dt??0)), calm=!!a.reducedMotion;
const motion=calm?dt*.52:Math.min(.25,a.dt??dt);
const {PI,min,max,abs,round,sin,cos,exp,sqrt}=Math, tau=2*PI;
const clamp=(v,top=1)=>min(top,max(0,v)), mix=(x,y,k)=>x+(y-x)*k;
const follow=(x,y,up,down)=>mix(x,y,-Math.expm1(-dt/(y>x?up:down)));
const active=a.level>.0001, rhythm=a.rhythm??{};
const scale=min(p.width,p.height)/900, W=p.width/scale,H=p.height/scale;
const density=c.canvas.width/p.width, port=W/H<1.08;
const ivory='#fff6e6', red='#ff493a', ash='#9da8a8';
const stereo=Boolean(a.stereo?.available&&a.stereo.left?.waveform?.length&&a.stereo.right?.waveform?.length);
const rate=180, length=248, columns=80;
// The top, centre and bottom terminals lie on the left edge of the order-four curve.
const terminals=[14,21,241];
const margin=port?77:W*.065, end=W-margin, rail=end-28;
const pen=margin+(port?65:76), seat=port?.133*H:169, floor=port?.535*H:752;
const pitch=(floor-seat)/3, amp=pitch*.402, lane=i=>seat+pitch*(i+.5);
const stop=port?rail-67:W*.491;
const area={x:port?pen:W*.529,y:port?floor+29:seat+6,
 w:port?rail-pen-67:rail-65-W*.529,h:port?H*.891-floor-29:floor-seat-12};
const cx=area.x+area.w/2,cy=area.y+area.h/2, side=min(area.w,area.h);
const foot=port?H*.932:823;
const tilt=port?min(.055,91/H):min(.029,52/W);
const warm=active?clamp(.29+sqrt(a.level)*1.65):0;
if(!s.osc || s.osc.model!==model){
 s.osc={model,t:0,clock:0,level:0,phase:[0,.25,.07],env:[0,0,0],mean:[0,0,0],
  head:0,carry:0,auto:1,lastChange:0,shift:0,lit:0,previous:0,returnLight:[0,0,0],
  curves:Array.from({length:3},()=>new Float32Array(length)),energy:new Float32Array(length),
  pulses:[],lastHit:-1,visited:new Set(),rows:[],xy:[],capture:0,scope:[]};
 s.dispose=()=>{if(s.plate)s.plate.width=s.plate.height=0;s.plate=null;s.key=null;s.osc=null;};
}
const v=s.osc;
const read=(buf,j)=>buf[(v.head-j+length)%length];
function oscillator(mode,ph){
 if(mode===1)return ph<.5?1:-1;
 if(mode===2)return 1-4*abs(ph-.5);
 if(mode===3)return 2*ph-1;
 return sin(ph*tau);
}
function measure(){
 const fft=a.spectrum??[], hz=a.binHz||23.4375;
 const values=[a.bass||0,a.mid||0,a.treble||0], peaks=[0,0,0], bins=[0,0,0];
 if(active)for(let j=1;j<fft.length&&j*hz<=16000;j++){
  const b=j*hz<250?0:j*hz<4000?1:2;
  if(fft[j]>peaks[b]){peaks[b]=fft[j];bins[b]=j;}
 }
 // A new high-frequency attack can lead even when a sustained bass is louder.
 const strength=peaks.map((peak,b)=>peak*(1.28-v.mean[b])*(1+b*.37));
 const band=strength.indexOf(max(...strength));
 const attack=active?max(rhythm.onset||0,clamp((a.level-v.previous)*6),v.previous<=.0001?1:0):0;
 v.previous=active?a.level:0;
 v.t+=dt;v.clock+=motion*(active?1:v.lit);v.lit=follow(v.lit,warm,.019,.35);
 v.level=follow(v.level,active?a.level:0,.024,.18);
 const old=v.wave;
 if(!shape&&active&&v.t-v.lastChange>4.9&&rhythm.confidence>.31&&
   (rhythm.beatPulse>.28||attack>.35)){
  v.auto=v.auto%4+1;v.lastChange=v.t;
 }
 v.wave=shape||v.auto;
 v.shift=old&&old!==v.wave&&model!==1&&!calm?1:v.shift*exp(-dt/.082);
 const from=v.env.slice();
 for(let b=0;b<3;b++){
  // The demo has brief, low-level upper partials. Compress peaks without lifting silence.
  const power=values[b]*.76+peaks[b]*.57;
  const raw=active?1-exp(-power*[3.7,4.7,7.2][b]):0;
  const transient=clamp((raw-v.mean[b])*3.7);
  v.mean[b]=follow(v.mean[b],raw,.24,.45);
  const target=b===1?raw*(.17+.83*transient):raw*(.79+.21*transient);
  v.env[b]=follow(v.env[b],target,.014,[.21,.125,.113][b]);
  v.returnLight[b]*=exp(-dt/.095);
 }
 // Write only the newly exposed part of the strip. Captured values survive a shape change.
 v.carry+=dt*rate;
 const count=Math.floor(v.carry);v.carry-=count;
 for(let i=0;i<count;i++){
  v.head=(v.head+1)%length;
  v.energy[v.head]=v.level;
  for(let b=0;b<3;b++){
   v.phase[b]=(v.phase[b]+[4.6,2.3,6.2][b]/rate)%1;
   const e=mix(from[b],v.env[b],(i+1)/count);
   v.curves[b][v.head]=e<.003?0:oscillator(v.wave,v.phase[b])*e;
  }
 }
 if(model===0){
  // The strongest log-frequency band always addresses the same pad on the copper.
  for(const event of v.pulses){
   const oldAge=event.age;
   event.age+=(calm?dt*.72:motion)/event.duration;
   if(oldAge<1.48&&event.age>=1.48)v.returnLight[event.b]=event.power;
  }
  v.pulses=v.pulses.filter(ev=>ev.age<1.61);
  if(active&&v.t-v.lastHit>.24&&(attack>.14||rhythm.beatPulse>.32||v.t-v.lastHit>.86)){
   const position=clamp(Math.log(max(30,bins[band]*hz)/30)/Math.log(16000/30));
   const pad=round(66+position*130);
   const duration=.79+abs(pad-terminals[band])*.009;
   v.pulses.push({pad,b:band,age:0,duration,power:clamp(.52+peaks[band]),repeat:v.visited.has(pad)});
   if(v.pulses.length>7)v.pulses.shift();
   v.visited.add(pad);v.lastHit=v.t;
  }
 }else if(model===1)measurePhase();
 else{
  v.capture-=dt;
  if(v.capture<=0){
   v.capture=1/15+max(v.capture,-1/15);
   if(active){
    // A profile is a snapshot. Even gain edits leave the existing relief intact.
    const profile=new Float32Array(columns);
    for(let j=0;j<columns;j++){
     const x=j/(columns-1),k=max(1,round((34*Math.pow(390,x))/hz));
     const width=max(1,round(k*.034));
     let peak=0;
     for(let q=max(1,k-width);q<=min(fft.length-1,k+width);q++)peak=max(peak,fft[q]);
     profile[j]=clamp((1-exp(-2.15*peak)+abs(read(v.curves[0],j))*.31)*gain)*Math.pow(sin(x*PI),.42);
    }
    v.rows.unshift({born:v.t,profile,light:clamp(.26+v.level*2.5+attack*.45)});
   }
  }
  while(v.rows.length&&v.t-v.rows.at(-1).born>3.2)v.rows.pop();
 }
}
function measurePhase(){
 const L=stereo?a.stereo.left.waveform:a.waveform,R=stereo?a.stereo.right.waveform:L;
 const n=min(L?.length||0,R?.length||0),delay=stereo?0:min(round((a.sampleRate||48000)*.001),Math.floor(n/6));
 if(v.stereo!==stereo){v.xy=[];v.scope=[];v.stereo=stereo;}
 v.delay=delay;
 v.xy=v.xy.filter(f=>v.t-f.born<.21);
 if(!active||n-delay<8){v.scope=[];return;}
 const span=min(n-delay,round((a.sampleRate||48000)*.012),Math.ceil(n*.69));
 let offset=delay;
 for(let j=delay+1;j<n-span;j++)if(L[j-1]<0&&L[j]>=0){offset=j;break;}
 let peak=.055;
 for(let j=offset;j<offset+span;j++)peak=max(peak,Math.hypot(L[j],R[j-delay]));
 v.peak=max(peak,follow(v.peak??peak,peak,.01,.16));
 const mul=min(14,.935/v.peak)*gain;
 const f=new Float32Array(2*span);
 for(let j=0;j<span;j++){
  f[j*2]=L[j+offset]*mul;f[j*2+1]=R[j+offset-delay]*mul;
 }
 v.scope=f;
 if(!v.xy.length||v.t-v.xy[0].born>=.038)v.xy.unshift({born:v.t,f});
}
if(dt>0)measure();
v.wave??=shape||1;
function line(g,x,y,X,Y,color,thick=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=color;g.lineWidth=thick;g.stroke();
}
function ring(g,x,y,r,color,thick=1){
 g.beginPath();g.arc(x,y,r,0,tau);g.lineWidth=thick;g.strokeStyle=color;g.stroke();
}
function label(g,str,x,y,size,color,align='left',weight=500,face='Menlo, monospace'){
 g.fillStyle=color;g.font=weight+' '+size+'px '+face;g.textAlign=align;g.textBaseline='middle';g.fillText(str,x,y);
}
function stroke(g,d,color,width,opacity=1){
 if(opacity<=.001)return;
 const prev=g.globalAlpha;g.globalAlpha*=opacity;g.lineWidth=width;g.strokeStyle=color;g.stroke(d);g.globalAlpha=prev;
}
function beam(d,color,width,opacity=1){
 stroke(c,d,color,width*8,opacity*.038);
 stroke(c,d,color,width*3,opacity*.13);
 stroke(c,d,color,width,opacity);
}
function gleam(g,x,y,r,color,power=1){
 if(power<.002)return;
 const gradient=g.createRadialGradient(x,y,0,x,y,r);
 gradient.addColorStop(0,color+'91');gradient.addColorStop(.28,color+'36');gradient.addColorStop(1,color+'00');
 const prev=g.globalAlpha;g.globalAlpha*=power;g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=prev;
}
function project(g){
 g.translate(W*.5,H*.5);g.transform(1,tilt,-tilt*1.24,1,0,0);g.translate(-W*.5,-H*.5);
}
function pathFor(order){
 const points=[],size=2**order;
 for(let idx=0;idx<size*size;idx++){
  let x=0,y=0,t=idx;
  for(let k=1;k<size;k*=2){
   const rx=(t>>1)&1,ry=(t^rx)&1;
   if(!ry){if(rx){x=k-1-x;y=k-1-y;}[x,y]=[y,x];}
   x+=k*rx;y+=k*ry;t>>=2;
  }
  points.push([cx+(y/(size-1)-.5)*side*.91,cy+(x/(size-1)-.5)*side*.91]);
 }
 return points;
}
function scaffold(g){
 const dim='#405055',faint='#1d2a2e';
 for(let b=0;b<3;b++){
  const y=lane(b), py=seat+pitch*b;
  line(g,margin,py,stop,py,'#293638',.85);
  line(g,pen,y,stop,y,dim,.7);
  for(let j=0;j<=40;j++){
   const x=mix(pen,stop,j/40),h=j%10===0?amp:j%5===0?7:2.5;
   line(g,x,y-h,x,y+h,j%10===0?'#192427':dim,.86);
   if(j%10===0)for(let k=-3;k<=3;k++)line(g,x-3,y+k*amp*.25,x+3,y+k*amp*.25,dim,.82);
  }
  for(const d of [-1,1])line(g,pen-14,y+d*amp,pen-7,y+d*amp,ash,1.1);
  label(g,'0'+(b+1),margin+10,py+23,16,'#b1bcb8');
 }
 line(g,margin,floor,stop,floor,'#293638',.85);
 // Corner ticks are registration marks printed directly on the plate.
 for(const sign of [-1,1])for(const dir of [-1,1]){
  const x=cx+sign*area.w*.5,y=cy+dir*area.h*.5;
  line(g,x,y,x-sign*15,y,'#81908c',1.4);line(g,x,y,x,y-dir*15,'#81908c',1.4);
 }
 if(!model){
  const grid=pathFor(4),wire=new Path2D();
  for(let j=0;j<grid.length;j++){
   const [x,y]=grid[j];wire.lineTo(x,y);
   if(j%4===0)ring(g,x,y,2.7,'#49524d',1.2);
  }
  stroke(g,wire,'#131e20',6);stroke(g,wire,'#45504c',1.15);
  v.grid=grid;
 }else if(model===1){
  const R=side*.454;
  for(let j=1;j<=5;j++)ring(g,cx,cy,R*j/5,j===5?'#61706c':'#293737',j===5?1.45:1);
  for(let j=0;j<180;j++){
   const t=j/180*tau,u=cos(t),z=sin(t),r=R*(j%15===0?0:j%5===0?.946:.981);
   line(g,cx+r*u,cy+r*z,cx+u*R,cy+z*R,j%15===0?faint:dim,1.36);
  }
  for(let j=0;j<4;j++){
   const t=PI*(j*.5+.25),u=cos(t),z=sin(t);
   line(g,cx,cy,cx+u*R,cy+z*R,'#68716b',1.28);
   label(g,['+','−','+','−'][j],cx+u*R*1.10,cy+z*R*1.10,18,ash,'center');
  }
 }else{
  for(let j=0;j<=12;j++){
   const p1=relief(j/12,0,0),p2=relief(j/12,1,0);
   line(g,...p1,...p2,faint,1);
  }
 }
}
function plate(){
 const key=[c.canvas.width,c.canvas.height,p.width,p.height,model,a.seed].join('/');
 if(s.key===key)return;
 s.key=key;
 const glass=s.plate??=document.createElement('canvas');
 glass.width=c.canvas.width;glass.height=c.canvas.height;
 const g=glass.getContext('2d');g.scale(density*scale,density*scale);
 const shade=g.createRadialGradient(W*.67,H*.36,42,W*.58,H*.43,Math.hypot(W,H)*.63);
 shade.addColorStop(0,'#101b1f');shade.addColorStop(.64,'#080d10');shade.addColorStop(1,'#010203');
 g.fillStyle=shade;g.fillRect(0,0,W,H);
 g.save();project(g);
 const x0=margin-43,y0=port?H*.035:39,x1=end+43,y1=H-y0;
 // Blackened aluminium lip and a single recessed glass plane.
 for(const [d,strokeColor,t] of [[11,'#050607',18],[12,'#2f3231',1.4],[5,'#15191c',3.5],[0,'#41484a',1.1]]){
  g.lineWidth=t;g.strokeStyle=strokeColor;g.beginPath();g.roundRect(x0-d,y0-d,x1-x0+d*2,y1-y0+d*2,16+d);g.stroke();
 }
 const bevel=g.createLinearGradient(0,y0,0,y0+29);
 bevel.addColorStop(0,'#000000a0');bevel.addColorStop(1,'#00000000');
 g.fillStyle=bevel;g.fillRect(x0,y0+1,x1-x0,28);
 const head=port?seat*.388:78;
 for(let j=0;j<3;j++)line(g,margin+j*8,head+6,margin+6+j*8,head-6,red,4);
 label(g,'A F T E R I M A G E',margin+36,head,14.5,'#a0afb1');
 line(g,margin+235,head+8,rail-142,head+8,'#475153',.9);
 const title=port?seat*.725:125;
 const ts=port?min(57,seat*.291):49;
 label(g,'OSC',margin,title,ts,'#f3f0e6','left',600,'Arial, sans-serif');
 const offset=margin+g.measureText('OSC').width;
 line(g,offset+13,title+ts*.38,offset+27,title-ts*.38,'#889391',1.7);
 label(g,['RETURN PATH','PHASE APERTURE','STRATA'][model],offset+40,title,ts*.89,red,'left',500,'Arial, sans-serif');
 if(!port)label(g,'0'+(model+1)+'  /  03',rail+20,title,17,ash,'right');
 scaffold(g);
 line(g,margin,foot-34,rail+23,foot-34,'#334143',.9);
 // Edge light, brushed coating, hairlines and the occasional speck on the glass.
 g.beginPath();g.roundRect(x0,y0,x1-x0,y1-y0,16);g.clip();g.setTransform(density*scale,0,0,density*scale,0,0);
 let seed=((a.seed??4817)|0)>>>0;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const lens=g.createLinearGradient(W*.34,0,W*.98,H*.63);
 for(const [t,color] of [[0,'#c6eff500'],[.19,'#d8e5da00'],[.36,'#dbe4dc0c'],[.43,'#dbe4dc1c'],[.44,'#d3f4ff23'],[.443,'#cde1e511'],[.64,'#8593a000'],[1,'#8db0ba04']])lens.addColorStop(t,color);
 g.fillStyle=lens;g.fillRect(0,0,W,H);
 for(let j=0;j<130;j++){
  const x=W*(.51+.54*rand()),y=H*(.12+.54*rand()),q=(rand()-.45)*2,r=10+rand()**4*W*.3;
  g.globalAlpha=.016+rand()*.094;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-r*.4,y+r*q*.42+rand()*18,x-r,y+q*r);
  g.strokeStyle='#d8dfcf';g.lineWidth=.35+rand()*.65;g.stroke();
 }
 for(let j=0;j<3200;j++){
  const x=W*rand(),y=H*rand(),r=rand()**7;
  g.globalAlpha=(.03+r*.136)*rand();
  g.fillStyle='#fff4df';g.fillRect(x,y,.6+r*1.6,.5+r);
  if(r>.96)gleam(g,x,y,3+rand()*7,'#faeada',.79);
 }
 g.globalAlpha=1;
 const edge=g.createRadialGradient(W*.48,H*.46,min(W,H)*.26,W*.48,H*.46,Math.hypot(W,H)*.52);
 edge.addColorStop(0,'#02030300');edge.addColorStop(.73,'#02030316');edge.addColorStop(1,'#000000a0');
 g.fillStyle=edge;g.fillRect(0,0,W,H);g.restore();
}
function status(){
 const head=port?seat*.388:78;
 const dB=v.level>.0002?max(-72,20*Math.log10(v.level)).toFixed(1):'−∞';
 label(c,dB+' dBFS',rail+20,head,17,ivory,'right');
 const x0=margin+235,x1=rail-142,n=min(124,Math.floor((x1-x0)/4));
 for(let j=0;j<n;j++){
  const power=clamp(read(v.energy,round((n-1-j)*1.95))*3.4);
  const x=mix(x0,x1,j/n);
  line(c,x,head+7,x,head+6-22*power,power>.46?red:'#a9b4b3',1.9);
 }
 const y0=seat+3,h=(port?area.y+area.h:floor)-y0;
 const bars=port?54:38, step=h/bars;
 for(let j=0;j<bars;j++){
  const i=round((bars-j-1)*(length-1)/bars);
  const b=min(2,Math.floor(j/bars*3)),value=clamp(sqrt(read(v.energy,i))*1.47+(model===1?0:abs(read(v.curves[b],i))*.46));
  const y=y0+j*step,bright=j>bars*.74;
  c.fillStyle='#233034';c.fillRect(rail-21,y,45,step*.5);
  c.fillStyle=bright?red:'#cbcfc4';
  c.globalAlpha=clamp(value*1.56+.08);
  c.fillRect(rail-21,y,7+value*42,step*.5);
  c.globalAlpha=1;
  if(j%4===0)line(c,rail-29,y,rail-35,y,'#87918f',1);
 }
 if(model===1){
  label(c,stereo?'L  ×  R':'MONO  /  Δ '+(1000*(v.delay||0)/(a.sampleRate||48000)).toFixed(2)+' ms',margin,foot,19,ivory);
  label(c,'X   /   Y',rail+22,foot,17,red,'right');
 }else{
  const labels=['SQUARE','TRIANGLE','SAWTOOTH','SINE'];
  const slot=min(175,(end-margin-104)/4);
  for(let j=0;j<4;j++){
   const x=margin+slot*j,hot=j+1===v.wave;
   const icon=new Path2D();
   for(let k=0;k<=32;k++)icon.lineTo(x+k*.72,foot-6*oscillator(j+1,(k/32+.001)%1));
   const ink=hot?red:'#768488';
   stroke(c,icon,ink,1.9);
   label(c,labels[j],x+33,foot+1,port?16:17,ink,'left',hot?700:500);
   if(hot)line(c,x,foot+16,x+slot*.79,foot+16,red,1.9);
  }
  label(c,shape?'MAN':'AUTO',rail+22,foot,17,shape?ash:ivory,'right');
 }
}
function writers(){
 const midLabels=stereo?['L','L − R','R']:['IN','Δ','DLY'];
 const tags=model===1?midLabels:['LOW','MID','HIGH'];
 const ink=c.createLinearGradient(pen,0,stop,0);
 for(const [t,color] of [[0,ivory],[.13,'#fff0df'],[.285,'#ff5a46'],[.52,'#fa3629'],[.82,'#a5372f'],[1,'#56403b']])ink.addColorStop(t,color);
 for(let b=0;b<3;b++){
  const y=lane(b),trace=new Path2D(),pts=v.scope;
  c.save();c.translate(margin+17,y+14);c.rotate(-PI/2);
  label(c,tags[b],0,0,15.5,'#99a5a3','center');c.restore();
  const N=model===1?max(2,pts.length/2):length;
  const sample=j=>{
   if(model!==1)return max(-1,min(1,read(v.curves[b],j)*gain));
   const l=pts[2*j]||0,r=pts[2*j+1]||0;
   return max(-1,min(1,b===0?l:b===2?r:(l-r)*.7));
  };
  const head=sample(0),yy=y-head*amp;
  let last=head;
  for(let j=0;j<N;j++){
   const k=sample(j),x=mix(pen,stop,j/(N-1));
   if(j&&model!==1&&abs(last-k)>.28)trace.lineTo(x,y-last*amp);
   trace.lineTo(x,y-k*amp);last=k;
  }
  if(!model&&!port)trace.lineTo(stop,y);
  const hot=clamp((model===1?v.level*3:v.env[b])*1.7);
  beam(trace,ink,2.56,v.lit*.87+.12);
  let prev=yy;
  if(!calm&&model!==1)for(let j=1;j<=15;j++){
   const next=y-sample(j)*amp;
   const steps=min(7,Math.ceil(abs(next-prev)/20));
   for(let k=1;k<=steps;k++)ring(c,pen,mix(prev,next,k/steps),9,'rgba(245,233,205,'+(.42*(1-j/16)*hot)+')',1.55);
   prev=next;
  }
  gleam(c,pen,yy,48,'#ff7852',.43*hot+v.returnLight[b]*.42);
  ring(c,pen,yy,9.4,'#ffe6cf26',6);
  ring(c,pen,yy,9.5,'rgba(255,245,221,'+(.34+.66*v.lit)+')',2.6);
  if(v.returnLight[b]>.01)gleam(c,pen,yy,13,'#fffbdb',v.returnLight[b]);
 }
}
function circuit(){
 const spacing=side*.91/15;
 const grid=v.grid;
 for(let b=0;b<3;b++){
  const [x,y]=grid[terminals[b]];
  if(port){
   line(c,x-13,y,x,y,'#788785',1.25);
   ring(c,x-13,y,3,'#788785',1.5);
  }else{
   const plug=new Path2D();
   plug.moveTo(stop,lane(b));plug.lineTo(stop+14,lane(b));plug.lineTo(x-14,y);plug.lineTo(x,y);
   stroke(c,plug,'#505859',1.25);
  }
 }
 for(const ev of v.pulses){
  const {age,pad,b,repeat,power}=ev;
  const start=terminals[b],distance=pad-start;
  const t=clamp((age-.11)/.68),back=clamp((age-.81)/.55);
  const f=t-back,index=start+distance*f;
  const dir=Math.sign(distance||1)*(back>0?-1:1);
  const trace=new Path2D(),front=new Path2D();
  const point=idx=>{
   const j=clamp(Math.floor(idx),254),k=idx-j;
   return [mix(grid[j][0],grid[j+1][0],k),mix(grid[j][1],grid[j+1][1],k)];
  };
  const [x,y]=point(index);
  const dirLen=min(38,abs(distance)*.68+4);
  trace.moveTo(x,y);front.moveTo(x,y);
  for(let j=0;j<dirLen;j++){
   const at=(dir===1?Math.ceil(index)-1:Math.floor(index)+1)-dir*j;
   if(at<min(pad,start)||at>max(pad,start))break;
   trace.lineTo(...grid[at]);if(j<3)front.lineTo(...grid[at]);
  }
  const intensity=power*clamp((1.4-age)*15);
  const [X,Y]=grid[pad];
  const heat=clamp(1-abs(.79-age)/(repeat?.36:.17))*power;
  if(heat>.01){
   gleam(c,X,Y,spacing*2.5,'#ff2e13',heat);
   ring(c,X,Y,spacing*.26,'rgba(255,123,82,'+heat+')',2);
  }
  if(back>0)stroke(c,trace,'#f65e40',3.2,intensity*.9);
  else beam(trace,'#ff3d2c',3.5,intensity);
  beam(front,ivory,2.34,intensity);
  gleam(c,x,y,spacing*1.67,'#ff6d32',intensity*.84);
  if(age>.11&&age<1.36)ring(c,x,y,4.1,ivory,2);
  // Pick up the travelling charge at the glass pen on both legs.
  if(age<.11||age>1.36&&age<1.48){
   const at=clamp(age<.11?age/.11:(1.48-age)/.12);
   const k=round(at*(length-1)),yHead=lane(b)-amp*max(-1,min(1,read(v.curves[b],k)*gain));
   gleam(c,mix(pen,stop,at),yHead,32,'#ff653b',power);
   ring(c,mix(pen,stop,at),yHead,3.4,ivory,1.7);
  }
  if(!port){
   const u=age<.11?clamp((age-.08)/.03):clamp((1.39-age)/.03);
   if(age>=.08&&age<.11||age>1.36&&age<1.39){
    const beamX=mix(stop,grid[start][0],u);
    gleam(c,beamX,mix(lane(b),grid[start][1],u),30,'#ff7658',.94);
   }
  }
 }
}
function aperture(){
 const R=side*.445;
 c.save();c.beginPath();c.arc(cx,cy,R*1.025,0,tau);c.clip();
 const curve=f=>{
  const path=new Path2D();
  for(let j=0;j<f.length;j+=2)path.lineTo(cx+R*f[j],cy-R*f[j+1]);
  return path;
 };
 for(let j=v.xy.length-1;j>=0;j--){
  const {born,f}=v.xy[j],fade=clamp(1-(v.t-born)/.21);
  stroke(c,curve(f),'#ff4931',1.75,.76*fade*fade);
 }
 if(v.scope.length){
  const live=curve(v.scope);
  beam(live,ivory,1.95,.97);
  const x=cx+v.scope[0]*R,y=cy-v.scope[1]*R;
  gleam(c,x,y,30,'#ff875a',.74);ring(c,x,y,5,ivory,2);
 }
 c.restore();
}
function relief(x,t,height){
 const w=area.w*(.79-.18*t);
 return [cx+area.w*(-.071+.23*t)+(x-.5)*w,
  area.y+area.h*(.887-.52*t+.109*(x-.5)-height*.343*(1-.21*t))];
}
function strata(){
 // Far-to-near contours occlude each other. Time moves the ridge as one rigid profile.
 for(let j=v.rows.length-1;j>=0;j--){
  const row=v.rows[j],t=clamp((v.t-row.born)/3.2),contour=new Path2D();
  const fade=clamp((1-t)*6)*(.72+.28*row.light);
  for(let k=0;k<columns;k++)contour.lineTo(...relief(k/(columns-1),t,row.profile[k]));
  const pane=new Path2D(contour);
  const [x,y]=relief(1,t,0),[X,Y]=relief(0,t,0);
  pane.lineTo(x,y+9);pane.lineTo(X,Y+9);pane.closePath();
  c.fillStyle='rgba(6,12,16,'+(.72*fade)+')';c.fill(pane);
  const light=clamp((.145-t)*10);
  const color=light>.64?'#fff0d9':t<.54?'#ff4936':'#d28770';
  stroke(c,contour,color,light>.64?2.5:1.8,fade*(1-.25*t));
  if(t<.16)stroke(c,contour,red,7,fade*.10);
 }
}
plate();
c.save();
c.drawImage(s.plate,0,0,p.width,p.height);
c.scale(scale,scale);project(c);
c.lineCap='round';c.lineJoin='round';
c.translate(1.2*v.shift,2.5*v.shift);
status();writers();
if(model===0)circuit();else if(model===1)aperture();else strata();
if(!calm){
 const drift=sin(v.clock*.26)*W*.04;
 gleam(c,W*.73+drift,H*.08,W*.44,'#ffeac2',.075*v.lit+.08*v.shift);
}
c.restore();
