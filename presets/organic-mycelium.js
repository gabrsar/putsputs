// @putsputs-full-resolution
// Micélio · cada faixa do FFT alimenta uma família de raízes.
const dt=Math.min(.08,a.dt??1/60),analysisDt=Math.min(.1,a.analysisDt??dt);
const {width:w,height:h}=p,t=a.time??0,tau=Math.PI*2,size=Math.max(1,Math.min(w,h));
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const rand=(lo,hi)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const groups=Object.values(a.groups??{}).sort((x,y)=>x.low-y.low);
const detail=a.detailMagnitude?.length?a.detailMagnitude:null;
const fft=detail??a.spectrum??[],hz=(detail?a.detailBinHz:a.binHz)||23.4375;
const bandCount=32,density=a.pixelDensity??1;
if(!s.ink){
 s.ink=p.createGraphics(w,h);s.ink.pixelDensity(density);
 s.dispose=()=>s.ink.remove();
 s.bands=Array.from({length:bandCount},(_,i)=>({lo:28*Math.pow(620,i/bandCount),hi:28*Math.pow(620,(i+1)/bandCount),level:0,slow:0,hit:false}));
 s.roots=s.bands.map((_,band)=>({
  band,x:rand(.15,.85),y:rand(.14,.86),angle:rand(0,tau),seed:rand(0,500),cooldown:0,age:0,child:false,heading:0,
 }));
}
const g=s.ink;
if(g.pixelDensity()!==density)g.pixelDensity(density);
if(g.width!==w||g.height!==h)g.resizeCanvas(w,h);
const rise=1-Math.exp(-analysisDt/.055),fall=1-Math.exp(-analysisDt/.22),reference=1-Math.exp(-analysisDt/.95);
let groupIndex=0;
for(const band of s.bands){
 const center=Math.sqrt(band.lo*band.hi);
 while(groupIndex<groups.length-1 && groups[groupIndex].high<=center)groupIndex++;
 const group=groups[groupIndex],matches=group&&group.low<=center&&group.high>=center;
 const first=Math.max(1,Math.floor(band.lo/hz+.5)),end=Math.min(fft.length,Math.max(first+1,Math.floor(band.hi/hz+.5)));
 let peak=0,squares=0;
 for(let bin=first;bin<end;bin++){
  const sample=fft[bin]??0;
  peak=Math.max(peak,sample);squares+=sample*sample;
 }
 const magnitude=peak*.6+Math.sqrt(squares/Math.max(1,end-first))*.4;
 const tilt=clamp(Math.log2(center/260)/6);
 const trim=matches?(group.enabled?(group.gain??1):0):1;
 let signal=detail?clamp((20*Math.log10(Math.max(1e-7,magnitude*trim))+78+tilt*14)/54):clamp((magnitude*trim-.05)*(1.5+tilt*2.35));
 if(!fft.length)signal=matches&&group.enabled?(a.visualLevel?.(group.db??-120)??clamp(((group.db??-120)+80)/55)):0;
 band.level+=(signal-band.level)*(signal>band.level?rise:fall);
 band.slow+=(signal-band.slow)*reference;
 band.hit=band.level>.30&&band.level-band.slow>.15;
}

g.clear();g.resetMatrix();g.blendMode(p.BLEND);g.colorMode(p.HSB,360,100,100,255);g.noFill();
const children=[],mouse=a.mouse??{};
const margin=Math.min(size*.45,Math.max(6,size*.17));
const edgeBias=(coordinate,span)=>{
 const strength=clamp(1-Math.min(coordinate,span-coordinate)/margin);
 return (coordinate<span*.5?1:-1)*strength*strength*(3-2*strength);
};
const forks=new Set(s.roots.filter(root=>root.child).map(root=>root.band));
for(const root of s.roots){
 const band=s.bands[root.band],v=band.level;
 root.age+=dt;root.cooldown-=dt;
 if(mouse.clicked&&!root.child){
  root.x=clamp((mouse.nx??.5)+rand(-.13,.13));root.y=clamp((mouse.ny??.5)+rand(-.13,.13));
 }
 if(root.child){
  root.weak=v<.16?(root.weak??0)+dt:Math.max(0,(root.weak??0)-dt*2);
  if(root.weak>.85||root.age>16){root.dead=true;continue;}
 }
 if(v<.043)continue;
 const rank=root.band/(bandCount-1),prev=s.bands[Math.max(0,root.band-1)],next=s.bands[Math.min(bandCount-1,root.band+1)];
 const neighbor=Math.max(prev.level,next.level);
 const directionBias=(next.level-prev.level)*1.7,oldX=root.x,oldY=root.y;
 root.heading+=(.24+neighbor*.80)*dt;
 // O ruído fornece o lado da curva. Só a faixa vizinha abre ou fecha a curva.
 const yaw=(p.noise(root.seed,root.heading,rank*3)-.5)*2;
 root.angle+=dt*(yaw*(.22+neighbor*3.9)+directionBias);
 const px=root.x*w,py=root.y*h,edgeX=edgeBias(px,w),edgeY=edgeBias(py,h);
 const pressure=Math.max(Math.abs(edgeX),Math.abs(edgeY));
 if(pressure>0){
  const desired=Math.atan2(edgeY,edgeX);
  let turn=Math.atan2(Math.sin(desired-root.angle),Math.cos(desired-root.angle));
  if(Math.abs(turn)>Math.PI-.035)turn=(yaw<0?-1:1)*Math.PI;
  root.angle+=turn*(1-Math.exp(-dt*pressure*6.8));
 }
 const speed=v*(36+rank*32)*dt;
 root.x+=Math.cos(root.angle)*speed/w;root.y+=Math.sin(root.angle)*speed/h;
 const overshoot=Math.max(3,size*.022);
 if(root.x*w<-overshoot||root.x*w>w+overshoot||root.y*h<-overshoot||root.y*h>h+overshoot){
  if(root.child){root.dead=true;continue;}
  root.x=clamp(root.x,margin*.18/w,1-margin*.18/w);
  root.y=clamp(root.y,margin*.18/h,1-margin*.18/h);
  root.angle=Math.atan2(edgeY,edgeX);
  continue;
 }
 const hue=(141+rank*266)%360;
 const alpha=(46+v*152)*(root.child?.66:1);
 g.stroke(hue,57+v*15,58+v*36,alpha);g.strokeWeight(.57+v*1.16);
 g.line(oldX*w,oldY*h,root.x*w,root.y*h);
 if(band.hit&&!root.child&&root.cooldown<=0&&!forks.has(root.band)&&pressure<.82){
  const sign=next.level>=prev.level?1:-1;
  children.push({...root,angle:root.angle+sign*rand(.48,.88),seed:root.seed+17,child:true,age:0,weak:0});
  root.angle-=sign*.14;
  root.cooldown=2.4;forks.add(root.band);
 }
}
s.roots=s.roots.filter(root=>!root.dead).concat(children);
window.avsCompositeFeedback(p,a,s,g,11,1.55,dt,1/9,null,true);
