// @putsputs-native-host-v1
// @element-color 278
// Pontos · tinta permanente. C limpa o papel sem mover a caneta.
/* global p, a, s */
const {sin,cos,PI}=Math,clamp=v=>Math.max(0,Math.min(1,v));
const dt=Math.min(.18,Math.max(0,a.dt??1/60)),elapsed=Math.min(.1,a.analysisDt??dt);
const w=p.width,h=p.height,portrait=h>w,long=Math.max(w,h),short=Math.min(w,h);
// Each model keeps its own sheet, including during quick previews.
const free=a.presetParams?.model===1,owner=s;
if(free)s=owner.free??={};
const W=s.span??=Math.round(1000*Math.max(1.35,Math.min(2.25,long/short))),H=1000,cols=128,rows=80;
const size=a.presetParams?.pigmentSize??1,fringe=a.presetParams?.chromaFringe??.32;

// The same sheet survives quality changes and phone rotation. Only its projection changes.
if(!s.paper){
 const scale=Math.max(1,Math.min(2,long*(a.pixelDensity??1)/W));
 function sheet(resolution){
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(W*resolution);canvas.height=Math.round(H*resolution);
  const ctx=canvas.getContext('2d');
  ctx.scale(canvas.width/W,canvas.height/H);
  return ctx;
 }
 s.paper=sheet(scale);s.fringe=sheet(scale*.5);
 s.load=new Float32Array(cols*rows);
 s.wet=[];s.phase=1.12;s.next=s.phase;s.clock=0;s.bend=0;s.voice=0;s.pressure=0;
 s.seed=a.seed??1337;
 s.direction=s.seed%997;
 s.tilt=((s.seed%97)/96-.5)*.62;
 s.erase=()=>{
  for(const ctx of [s.paper,s.fringe])ctx.clearRect(0,0,W,H);
  s.load.fill(0);s.wet.length=0;
 };
 s.release=()=>{
  for(const ctx of [s.paper,s.fringe])ctx.canvas.width=ctx.canvas.height=1;
  s.wet.length=0;
 };
}
owner.clearDrawing=s.erase;
owner.dispose??=()=>{owner.release?.();owner.free?.release?.();};
const random=()=>((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296);
const groups=Object.values(a.groups||{}),bands=[0,0,0],power=[0,0,0],weights=[0,0,0];
let hit=0;
for(const g of groups){
 if(!g.enabled)continue;
 const strength=Number.isFinite(g.db)?(a.visualLevel?.(g.db)??clamp((g.db+80)/55)):clamp(g.level??0);
 const i=g.low<250?0:g.low<4000?1:2;
 bands[i]=Math.max(bands[i],strength);
 power[i]+=strength*strength;weights[i]++;
 if(g.hit)hit=Math.max(hit,strength);
}
if(groups.length){
 for(let i=0;i<3;i++)bands[i]=.45*bands[i]+.55*Math.sqrt(power[i]/Math.max(1,weights[i]));
}else{bands[0]=a.bass||0;bands[1]=a.mid||0;bands[2]=a.treble||0;}
const [bass,mid,high]=bands,loud=Math.max(...bands);
const color=(hue,light)=>'hsl('+Math.round(hue)+' 78% '+Math.round(light)+'%)';
function dot(ctx,x,y,r,fill,alpha){
 ctx.globalAlpha=alpha;ctx.fillStyle=fill;
 ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();
}

// Dry pigment never fades. In busy areas leave more gaps between the new grains.
function deposit(x,y,r,hue,accent=false,spine=false){
 if(x<0||x>=W||y<0||y>=H)return;
 const cell=Math.floor(x*cols/W)+cols*Math.floor(y*rows/H);
 const load=s.load[cell],absorb=1/(1+load*(free ? 2.2 : .7));
 if(!accent&&!spine&&random()>.18+.82*absorb)return;
 r*=size;
 // Wet highlights stay visible even after several minutes of overprinting.
 if(accent||spine||r>1.25&&random()<.54){
  s.wet.push({x,y,r,glow:color(hue,58),core:color(hue,accent?89:spine?87:77),time:s.clock});
 }
 r*=accent?.47+.53*absorb:.52+.48*absorb;
 const alpha=accent?.48+.41*absorb:free?.13+.67*absorb:.29+.54*absorb;
 const ink=color(hue,accent?25+35*absorb:16+37*absorb);
 s.load[cell]=Math.min(18,load+r*r*.034);
 if(r>1.75){
  const offset=r*.55+1.45;
  dot(s.fringe,x-offset,y+.4,r*1.08,'#009fbf',alpha*.72);
  dot(s.fringe,x+offset,y-.4,r*1.08,'#ea4469',alpha*.72);
  dot(s.paper,x,y,r*2.35,ink,alpha*.09);
 }
 dot(s.paper,x,y,r,ink,alpha);
 if(accent)dot(s.paper,x-r*.12,y-r*.14,r*.64,color(hue,30+49*absorb),.8);
}

// One narrow brush travels through the crossing. Its bristles fold and fan out locally.
function originalPath(t){
 const major=a.presetParams?.pigmentMajorBend??.097;
 const bend=major*sin(t*.247+s.tilt)+.062*sin(t*.51)+s.bend;
 const angle=3*t+1.45+bend+.32*s.voice;
 const reach=293+18*cos(t*.47)+49*s.bend-80*Math.abs(s.voice);
 // Blend seeded headings over several strokes. Rotate only the incoming ink.
 const turn=t/3.4,k=Math.floor(turn),u=turn-k;
 if(s.headingIndex!==k){
  const heading=i=>sin((i+s.direction)*78.233+4.7*sin(i*11.3+s.direction));
  s.headingIndex=k;
  s.heading=heading(k);
  s.headingDelta=heading(k+1)-s.heading;
 }
 // After the first pass, let the crossing drift across the sheet.
 const entry=clamp((t-3.4)/7);
 const driftScale=a.reducedMotion?.32:1;
 const drift=entry*entry*(3-2*entry)*driftScale;
 const driftRate=6*entry*(1-entry)/7*driftScale;
 const driftX=.113*t+4*s.tilt,driftY=.151*t-3*s.tilt;
 const offsetX=57*sin(driftX),offsetY=41*sin(driftY);
 const tilt=a.reducedMotion?.045:.15;
 const roll=(s.heading+s.headingDelta*u*u*(3-2*u))*tilt;
 const rollRate=s.headingDelta*6*u*(1-u)*tilt/3.4;
 const c=cos(roll),d=sin(roll),stretch=W/1600;
 const width=578-46*s.voice;
 const px=width*sin(2*t)+122*sin(t-.2)+24*sin(t*.26);
 const py=112*s.voice+reach*sin(angle)+96*sin(t+.6);
 const horizontal=c*px-d*py,vertical=d*px+c*py+drift*offsetY;
 // Ease into the margin, leaving room for the outer bristles.
 const edge=Math.tanh(Math.max(0,Math.abs(vertical)-348)/68);
 const y=500+(edge?Math.sign(vertical)*(348+68*edge):vertical);
 const x=W/2+stretch*(horizontal+drift*offsetX);
 // Differentiate the heading and the margin so the nib follows its curve.
 const vx=2*width*cos(2*t)+122*cos(t-.2)+6.24*cos(t*.26);
 const angleRate=3+.247*major*cos(t*.247+s.tilt)+.03162*cos(t*.51);
 const vy=reach*angleRate*cos(angle)-8.46*sin(t*.47)*sin(angle)+96*cos(t+.6);
 const dx=stretch*(c*vx-d*vy-rollRate*(d*px+c*py)+driftRate*offsetX+57*.113*drift*cos(driftX));
 const dy=(d*vx+c*vy+rollRate*horizontal+driftRate*offsetY+41*.151*drift*cos(driftY))*(1-edge*edge);
 return {x,y,dx,dy};
}

// Separate horizontal and vertical phases let a new phrase change the next crossing.
// Interpolate the pen between samples so every bristle follows the same smooth curve.
function freePath(t){
 const u=clamp((t-s.start)/(s.phase-s.start));
 const a=s.ax+s.stepX*u,b=s.ay+s.stepY*u;
 // Pull the corners inward so wide screens keep the rounded turns of a narrow stage.
 const sx=sin(a),sy=sin(b),vx=cos(a)*s.stepX,vy=cos(b)*s.stepY;
 const x=W*(.5+.398*sx*(1-.23*sy*sy)+.036*sin(2*b+.7));
 const y=500+383*sy*(1-.29*sx*sx)+53*cos(2*a-.4);
 const dx=W*(.398*(vx*(1-.23*sy*sy)-.46*sx*sy*vy)+.072*cos(2*b+.7)*s.stepY);
 const dy=383*(vy*(1-.29*sx*sx)-.58*sx*sy*vx)-106*sin(2*a-.4)*s.stepX;
 return {x,y,dx,dy};
}
function stroke(t,attack){
 const {x,y,dx,dy}=free?freePath(t):originalPath(t);
 const length=Math.max(.00001,Math.hypot(dx,dy)),nx=-dy/length,ny=dx/length;
 const fan=(.18+.82*(.5+.5*sin(t*5+.35)))*(26+66*mid+21*high+14*s.pressure);
 const hue=a.elementHue?.(t*1.7)??(246+66*sin(t-.32)+17*mid-16*high);
 if(attack){
  const warm=a.elementHue?.(t*1.7,true)??(bass>=high?22+14*bass:hue+39);
  const r=(3.6+8.6*bass+2.8*mid)*(.75+.5*attack)*(a.reducedMotion?.72:1);
  deposit(x,y,r,warm,true);
  if(!a.reducedMotion)for(let j=1;j<=3;j++){
   const side=j%2?1:-1,spread=side*r*(1.25+.74*j),trail=r*j*.56;
   deposit(x+nx*spread-ny*trail,y+ny*spread+nx*trail,r*(.47-.06*j),warm+side*10);
  }
  return;
 }
 const radius=1.94+2.83*bass+1.55*mid+.29*high+1.03*s.pressure;
 const grains=a.reducedMotion?2:4;
 for(let j=-grains;j<=grains;j++){
  const v=j/grains,edge=Math.abs(v);
  if(j&&random()>.25+.76*mid+.21*high-.15*edge)continue;
  const spread=fan*v*(.87+.17*sin(5*t+j*.55))+(random()-.5)*(1.6+edge*(2.8+high*9));
  const trail=v*v*fan*.42+(random()-.5)*4;
  const r=radius*(1-.57*edge)*(.68+random()*.57);
  deposit(x+nx*spread-ny*trail,y+ny*spread+nx*trail,r,hue+v*24+6*sin(t*4+j),false,j===0);
 }
 if(high>.06&&!a.reducedMotion&&random()<high*.68){
  const distance=(random()>.5?1:-1)*(fan+high*(7+random()*38));
  deposit(x+nx*distance,y+ny*distance,.78+high*1.6,hue-38);
 }
}

if(dt>0&&loud>.012&&a.level!==0){
 const energy=clamp(.65*loud+.35*(a.music?.energy??loud));
 const pulse=Math.max(hit,a.rhythm?.onset??0);
 const attack=pulse>.24&&!s.struck&&s.clock>=(s.ready??0)?pulse:0;
 s.struck=pulse>(s.struck ? .19 : .24);
 if(attack)s.ready=s.clock+.13;
 s.clock+=elapsed;
 s.pressure=Math.max(attack,s.pressure*Math.exp(-elapsed/(a.presetParams?.pigmentPressureDecay??.16)));
 s.bend+=((a.music?.trend||0)*.155-s.bend)*-Math.expm1(-dt/.82);
 // A sustained bass phrase sits lower and closer. Treble opens the return arc.
 const register=(bass-high)/Math.max(.42,bass+mid+high);
 s.voice+=(register-s.voice)*-Math.expm1(-dt/1.05);
 const travel=dt*(.56+energy*.65+.16*s.pressure);
 if(free){
  s.start=s.phase;
  s.ax=(s.ax??1.07)+(s.stepX||0);
  s.ay=(s.ay??3.42)+(s.stepY||0);
  // Only real attacks choose a new bias. Approach it gradually, even on hard cuts.
  if(attack)s.bias=(random()*2-1)*attack*(a.reducedMotion?.22:.78);
  const ease=-Math.expm1(-dt/.42);
  s.swing??=0;
  s.swing+=((s.bias||0)+s.voice*.9-s.swing)*ease;
  s.stepX=travel*(1.66+.4*mid+.46*s.swing);
  s.stepY=travel*(2.18+.92*high-.68*s.swing+1.2*s.bend);
 }
 s.phase+=travel;
 while(s.next<s.phase){stroke(s.next,0);s.next+=.006;}
 if(attack)stroke(s.phase,attack);
 let expired=Math.max(0,s.wet.length-480);
 while(expired<s.wet.length&&s.clock-s.wet[expired].time>1.15)expired++;
 if(expired)s.wet.splice(0,expired);
}else if(loud<=.012||a.level===0){
 s.struck=false;s.ready=0;
}

const ctx=p.drawingContext;
ctx.save();
try{
 ctx.fillStyle='#03040c';ctx.fillRect(0,0,w,h);
 if(portrait){ctx.translate(w,0);ctx.rotate(PI/2);}
 const scale=Math.min(long/W,short/H);
 ctx.translate((long-W*scale)/2,(short-H*scale)/2);
 ctx.scale(scale,scale);
 if(fringe>0){ctx.globalAlpha=fringe;ctx.drawImage(s.fringe.canvas,0,0,W,H);}
 ctx.globalAlpha=1;ctx.drawImage(s.paper.canvas,0,0,W,H);
 // Only the fresh glints settle. Both clocks stop on the last audible sample.
 for(const mark of s.wet){
  const {x,y,r,core,glow,time}=mark;
  const shine=(1-(s.clock-time)/1.15)**1.6*(a.reducedMotion?.38:1);
  dot(ctx,x,y,r*2.45,glow,shine*.20);
  dot(ctx,x,y,r*.91,core,shine*.95);
 }
}finally{ctx.restore();}
