// @putsputs-sharp-canvas
// Bordado · as linhas de cada faixa de áudio costuram o mesmo desenho de linho.
const {width:w,height:h}=p;
const ctx=p.drawingContext,tau=Math.PI*2,radius=Math.min(w,h)*.39;
const cx=w*.5,cy=h*.5,dt=Math.min(.05,a.dt??1/60);
const clamp=v=>Math.max(0,Math.min(1,v));
const ranges=[[25,170],[170,540],[540,1750],[1750,5300],[5300,18000]];
const palette=[['#a85343','#e1a08a'],['#3f6b64','#96b7a1'],['#936a2e','#dfbc75'],['#4c6191','#9ba9cc'],['#72445e','#bf8da5']];
const groups=Object.values(a.groups??{}).filter(group=>group.enabled);
const energy=ranges.map(([lo,hi])=>{
 let weight=0,value=0;
 for(const group of groups){
  const overlap=Math.log(Math.max(lo,Math.min(hi,group.high))/Math.max(lo,group.low));
  if(overlap<=0)continue;
  const level=a.visualLevel?.(group.db??-120)??clamp(((group.db??-120)+80)/55);
  value+=level*overlap;weight+=overlap;
 }
 return value/Math.max(.001,weight);
});
const bezier=(from,a,b,to,t)=>{
 const u=1-t;
 return [
  u*u*u*from[0]+3*u*u*t*a[0]+3*u*t*t*b[0]+t*t*t*to[0],
  u*u*u*from[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t*t*t*to[1],
 ];
};
const design=motif=>{
 const lean=[-.10,.08,.16][motif],tip=[lean,-.52],base=[-.04,.64];
 const stem=t=>bezier(base,[-.11,.24],[.19,-.28],tip,t);
 const petal=(at,sign,width,height)=>[
  [at,[at[0]+sign*width*.38,at[1]-height*.70],[at[0]+sign*width*.86,at[1]-height*.92],[at[0]+sign*width,at[1]-height]],
  [[at[0]+sign*width,at[1]-height],[at[0]+sign*width*.98,at[1]-height*.4],[at[0]+sign*width*.48,at[1]+height*.11],at],
 ];
 const flower=(start,count,scale)=>Array.from({length:count},(_,i)=>{
  const a=start+i*Math.PI*2/count,cs=Math.cos(a),sn=Math.sin(a);
  const turn=([x,y])=>[tip[0]+scale*(x*cs-y*sn),tip[1]+scale*(x*sn+y*cs)];
  return [[tip,turn([.19,-.14]),turn([.44,-.17]),turn([.48,0])],
          [turn([.48,0]),turn([.44,.16]),turn([.18,.15]),tip]];
 }).flat();
 return [
  {curves:[[base,[-.11,.24],[.19,-.28],tip]],steps:136,delay:0},
  {curves:petal(stem(.33),-1,.39,.29),steps:92,delay:.33},
  {curves:petal(stem(.56),1,.36,.27),steps:96,delay:.56},
  {curves:flower(-.46,4,.83),steps:184,delay:1},
  {curves:flower(.35,4,.58),steps:168,delay:1},
 ];
};
const makeCloth=motif=>({
 motif,clock:0,hold:0,stitches:[],painted:0,canvas:document.createElement('canvas'),
 threads:design(motif).map((route,band)=>({band,...route,index:0,timer:0,power:0,needle:null})),
});
const nextCloth=()=>{
 const previous=s.cloth;
 s.cloth=makeCloth(previous?(previous.motif+1)%3:0);
 if(previous)previous.canvas.width=previous.canvas.height=0;
};
if(!s.cloth||a.mouse?.clicked||a.keyboard?.pressed('KeyN')){
 nextCloth();
 s.dispose=()=>{s.cloth.canvas.width=s.cloth.canvas.height=0;};
}
if(s.cloth.hold&&s.cloth.clock-s.cloth.hold>16)nextCloth();
const cloth=s.cloth;
cloth.clock+=dt;
const pointOn=(thread,u)=>{
 const step=u*thread.curves.length,segment=Math.min(thread.curves.length-1,Math.floor(step));
 return bezier(...thread.curves[segment],step-segment);
};
const needleRate=thread=>1.07+thread.power*.48;
for(const thread of cloth.threads){
 const {band}=thread;
 thread.power+=(energy[band]-thread.power)*(1-Math.exp(-dt/.46));
 if(thread.index>=thread.steps||cloth.threads[0].index/cloth.threads[0].steps<thread.delay)continue;
 thread.timer+=dt*needleRate(thread);
 while(thread.timer>=1&&thread.index<thread.steps){
  thread.timer--;
  const u=thread.index/thread.steps,v=(thread.index+1)/thread.steps;
  const [x,y]=pointOn(thread,u),[x1,y1]=pointOn(thread,v);
  const length=Math.max(.0001,Math.hypot(x1-x,y1-y)),dx=(x1-x)/length,dy=(y1-y)/length;
  const tuck=(thread.index%2?1:-1)*(.002+thread.power*.004+band*.00055);
  const lift=(thread.index%3===0?1:-.40)*(.002+length*.29+thread.power*.006);
  thread.needle={x,y,tx:x1,ty:y1,born:cloth.clock};
  cloth.stitches.push({
   x,y,x1,y1,bx:(x+x1)*.5-dy*(lift+tuck),by:(y+y1)*.5+dx*(lift+tuck),
   weight:.0033+(4-band)*.00044+thread.power*.0017,band,form:band*.14+thread.power*.33,
  });
  thread.index++;
 }
}
if(!cloth.hold&&cloth.threads.every(thread=>thread.index>=thread.steps))cloth.hold=cloth.clock;

const ink=cloth.canvas,density=a.pixelDensity??1,surface=Math.max(1,Math.ceil(radius*2*density));
if(ink.width!==surface||ink.height!==surface){ink.width=ink.height=surface;cloth.painted=0;}
const stitchContext=ink.getContext('2d');
stitchContext.setTransform(surface*.5,0,0,surface*.5,surface*.5,surface*.5);
stitchContext.lineCap='round';
for(;cloth.painted<cloth.stitches.length;cloth.painted++){
 const point=cloth.stitches[cloth.painted],colors=palette[point.band];
 for(let pass=0;pass<3;pass++){
  const shift=pass===0?.003:pass===2?-.0015:0;
  stitchContext.strokeStyle=pass===0?'rgba(65,42,25,.38)':colors[pass-1];
  stitchContext.lineWidth=point.weight*(pass===0?1.65:pass===1?1:.27);
  stitchContext.beginPath();stitchContext.moveTo(point.x,point.y+shift);
  if(point.form>.57)stitchContext.bezierCurveTo(point.bx,point.by+shift,point.bx-(point.y1-point.y)*.44,point.by+(point.x1-point.x)*.44+shift,point.x1,point.y1+shift);
  else stitchContext.quadraticCurveTo(point.bx,point.by+shift,point.x1,point.y1+shift);
  stitchContext.stroke();
 }
}
ctx.save();
const linen=ctx.createLinearGradient(0,0,w*.88,h);
linen.addColorStop(0,'#f1e4cb');linen.addColorStop(.5,'#e3d6ba');linen.addColorStop(1,'#c7b393');
ctx.fillStyle=linen;ctx.fillRect(0,0,w,h);
ctx.lineWidth=.5;ctx.strokeStyle='rgba(96,83,60,.15)';ctx.beginPath();
for(let x=0;x<=w;x+=3){ctx.moveTo(x,0);ctx.lineTo(x,h);}
for(let y=.7;y<=h;y+=3){ctx.moveTo(0,y);ctx.lineTo(w,y);}
ctx.stroke();
ctx.drawImage(ink,cx-radius,cy-radius,radius*2,radius*2);

for(const thread of cloth.threads){
 const n=thread.needle;
 if(!n||thread.index>=thread.steps)continue;
 const phase=clamp((cloth.clock-n.born)*needleRate(thread));
 const px=cx+(n.x+(n.tx-n.x)*phase)*radius,py=cy+(n.y+(n.ty-n.y)*phase)*radius;
 const turn=thread.band%2?-1:1;
 const eyeX=px+turn*radius*.032,eyeY=py-radius*(.041+.021*Math.sin(phase*Math.PI));
 ctx.strokeStyle=palette[thread.band][0];ctx.lineWidth=1+thread.power*.55;
 ctx.beginPath();ctx.moveTo(px,py);
 ctx.bezierCurveTo(px+turn*radius*.11,py+radius*.026,eyeX+turn*radius*.09,eyeY-radius*.071,eyeX,eyeY);
 ctx.stroke();
 ctx.strokeStyle='#514f4e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(eyeX,eyeY);ctx.stroke();
 ctx.strokeStyle='#fff7e6';ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(px,py-.6);ctx.lineTo(eyeX,eyeY-.6);ctx.stroke();
}
ctx.translate(cx,cy);ctx.scale(w*.5,h*.5);
const vignette=ctx.createRadialGradient(0,0,.28,0,0,1.45);
vignette.addColorStop(0,'rgba(58,36,27,0)');
vignette.addColorStop(.55,'rgba(58,36,27,.15)');
vignette.addColorStop(.79,'rgba(47,29,25,.46)');
vignette.addColorStop(1,'rgba(33,23,22,.81)');
ctx.fillStyle=vignette;ctx.fillRect(-1,-1,2,2);
ctx.restore();
