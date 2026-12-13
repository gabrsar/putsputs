// @putsputs-sharp-canvas
// Perlin · correntes musicais — Bundled silk filaments carried by a cached flow field.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),w=p.width,h=p.height,TAU=Math.PI*2;
const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
const rand=(lo=0,hi=1)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const levels=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const level=i=>levels.length?levels[i%levels.length]:0;
const trend=Number.isFinite(a.music?.trend)?a.music.trend:0;
if(!s.ink){
 s.ink=p.createGraphics(w,h);s.ink.pixelDensity(a.pixelDensity??1);s.ink.background(0);
 s.dispose=()=>s.ink.remove();
 s.currents=Array.from({length:40},(_,i)=>({x:(i%8+rand(.1,.9))/8*w,y:(Math.floor(i/8)+rand(.1,.9))/5*h,
  lane:i,depth:(i%4)/3,seed:rand(0,TAU),vx:0,vy:0,charge:0,veer:0,cooldown:0,age:0}));
 s.clock=0;s.inkAge={};s.oldWidth=w;s.oldHeight=h;
}
if(s.oldWidth!==w||s.oldHeight!==h||s.ink.pixelDensity()!==(a.pixelDensity??1)){
 for(const d of s.currents){d.x*=w/s.oldWidth;d.y*=h/s.oldHeight;}
 const history=s.ink.get();
 if(s.ink.pixelDensity()!==(a.pixelDensity??1))s.ink.pixelDensity(a.pixelDensity??1);
 s.ink.resizeCanvas(w,h);s.ink.background(0);s.ink.image(history,0,0,w,h);
 s.oldWidth=w;s.oldHeight=h;s.field=null;
}
s.clock+=dt;const t=s.clock;
// Sample Perlin vectors on a small lattice at 7 Hz, interpolate in space/time.
const cols=Math.max(10,Math.min(30,Math.ceil(w/70)+2)),rows=Math.max(8,Math.min(24,Math.ceil(h/70)+2));
if(!s.field||s.field.cols!==cols||s.field.rows!==rows)s.field={cols,rows,at:-1,current:new Float32Array(cols*rows*2),target:new Float32Array(cols*rows*2)};
const field=s.field;
if(t-field.at>=.14){
 const first=field.at<0;field.at=t;
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const x=col/(cols-1)*w,y=row/(rows-1)*h;
  const angle=p.noise(x*.0017,y*.0017,t*.028)*TAU*2.5+trend*.22,at=(row*cols+col)*2;
  field.target[at]=Math.cos(angle);field.target[at+1]=Math.sin(angle);
  if(first){field.current[at]=field.target[at];field.current[at+1]=field.target[at+1];}
 }
}
const settle=1-Math.exp(-dt/.22);
for(let i=0;i<field.current.length;i++)field.current[i]+=(field.target[i]-field.current[i])*settle;
const vector=(x,y)=>{
 const gx=Math.max(0,Math.min(cols-1.001,x/w*(cols-1))),gy=Math.max(0,Math.min(rows-1.001,y/h*(rows-1)));
 const col=Math.floor(gx),row=Math.floor(gy),u=gx-col,v=gy-row,at=(row*cols+col)*2,stride=cols*2,f=field.current;
 return [0,1].map(k=>(f[at+k]*(1-u)+f[at+2+k]*u)*(1-v)+(f[at+stride+k]*(1-u)+f[at+stride+2+k]*u)*v);
};
const g=s.ink;
// A tinta antiga se espalha um pouco antes de perder contraste.
window.avsAgeInk(g,s.inkAge,a.analysisDt??dt,{
 interval:2.2,halfLife:128,blur:.34*(a.pixelDensity??1),saturation:.997,
});
g.colorMode(p.HSB,360,100,100,255);
const velocityEase=1-Math.exp(-dt/.24),shortSide=Math.min(w,h);
const margin=Math.min(shortSide*.45,Math.max(12,shortSide*.17));
const edgeBias=(coordinate,span)=>{
 const strength=clamp(1-Math.min(coordinate,span-coordinate)/margin);
 return (coordinate<span*.5?1:-1)*strength*strength*(3-2*strength);
};
const forks=[];
for(const d of s.currents){
 const edgeX=edgeBias(d.x,w),edgeY=edgeBias(d.y,h);
 const band=d.lane%Math.max(1,bands.length),energy=level(band),source=bands[band];
 d.cooldown-=dt;d.age+=dt;
 const attack=source?.attack??0;
 const intense=source?.enabled&&energy>.48&&((source.hit&&attack>.15)||energy-(d.previous??energy)>.16);
 if(intense&&d.cooldown<=0){
  const direction=Math.sin(d.seed+t*.83)>0?1:-1;
  d.veer=direction*(.85+energy*1.05);d.cooldown=1.45;
  d.charge=Math.max(d.charge,energy);
  if(!d.branch&&Math.max(Math.abs(edgeX),Math.abs(edgeY))<.79&&s.currents.length+forks.length<76&&Math.cos(d.seed+t*.32)>.06){
   forks.push({...d,branch:true,seed:d.seed+2.39,age:0,depth:d.depth*.83,veer:-d.veer*1.08});
  }
 }
 d.previous=energy;
 d.charge*=Math.exp(-dt/.45);d.veer*=Math.exp(-dt/1.8);
 const v=vector(d.x,d.y),turn=.12*Math.sin(d.seed+t*.16)*(energy-.25)+d.veer;
 const speed=(24+energy*78+d.charge*24)*(.72+d.depth*.36),cos=Math.cos(turn),sin=Math.sin(turn);
 const targetX=(v[0]*cos-v[1]*sin)*(1-Math.abs(edgeX))+edgeX*.97;
 const targetY=(v[0]*sin+v[1]*cos)*(1-Math.abs(edgeY))+edgeY*.97;
 d.vx+=(targetX*speed-d.vx)*velocityEase;
 d.vy+=(targetY*speed-d.vy)*velocityEase;
 const x=d.x,y=d.y;d.x+=d.vx*dt;d.y+=d.vy*dt;
 const overshoot=Math.max(3,shortSide*.026);
 if(d.x<-overshoot||d.x>w+overshoot||d.y<-overshoot||d.y>h+overshoot){
  // Ramos podem se perder na borda. A corrente principal volta pelo mesmo lado.
  if(d.branch){d.dead=true;continue;}
  if(d.x<0||d.x>w){d.x=Math.max(margin*.16,Math.min(w-margin*.16,d.x));d.vx=edgeX*speed;}
  if(d.y<0||d.y>h){d.y=Math.max(margin*.16,Math.min(h-margin*.16,d.y));d.vy=edgeY*speed;}
  continue;
 }
 const length=Math.max(.001,Math.hypot(d.vx,d.vy)),nx=-d.vy/length,ny=d.vx/length;
 const width=.65+d.depth*.85+energy*.45;
 const hue=band%11===0?30:186+(band/Math.max(1,bands.length))*68;
 const opacity=(.50+d.depth*.50)*(15+energy*116)*Math.min(1,d.branch?Math.max(0,1-d.age/9)*1.6:1);
 // Só o deslocamento novo recebe tinta, em três fios paralelos.
 const drawThread=offset=>g.line(x+nx*offset,y+ny*offset,d.x+nx*offset,d.y+ny*offset);
 g.stroke(hue,58,57+energy*27,opacity*.55);g.strokeWeight(width*3.2);drawThread(0);
 g.stroke(hue+8,47,74+energy*24,opacity);g.strokeWeight(.75+energy*.30);drawThread(width*.7);
 g.stroke(hue-8,21,95,opacity*.9);g.strokeWeight(.55+d.depth*.35);drawThread(-width*.25);
}
s.currents=s.currents.filter(d=>!d.dead&&(!d.branch||d.age<9)).concat(forks);
p.blendMode(p.BLEND);p.imageMode(p.CORNER);p.image(g,0,0,w,h);
