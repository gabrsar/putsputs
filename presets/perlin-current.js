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
 s.ink=p.createGraphics(w,h);s.ink.pixelDensity(a.pixelDensity??1);
 s.dispose=()=>s.ink.remove();
 s.currents=Array.from({length:40},(_,i)=>({x:(i%8+rand(.1,.9))/8*w,y:(Math.floor(i/8)+rand(.1,.9))/5*h,
  band:i%Math.max(1,bands.length),depth:(i%4)/3,seed:rand(0,TAU),vx:0,vy:0,charge:0}));
 s.clock=0;s.oldWidth=w;s.oldHeight=h;
}
if(s.oldWidth!==w||s.oldHeight!==h){
 for(const d of s.currents){d.x*=w/s.oldWidth;d.y*=h/s.oldHeight;}
 s.ink.resizeCanvas(w,h);s.oldWidth=w;s.oldHeight=h;s.field=null;
}
s.clock+=dt;s.sampleClock=(s.sampleClock||0)+dt;const sample=s.sampleClock>=.18;if(sample)s.sampleClock%=.18;const t=s.clock;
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
const g=s.ink;g.clear();g.resetMatrix();g.blendMode(p.BLEND);g.colorMode(p.HSB,360,100,100,255);
const velocityEase=1-Math.exp(-dt/.24);
for(const d of s.currents){
 const energy=level(d.band),source=bands[d.band%Math.max(1,bands.length)];
 if(source?.enabled&&source.hit)d.charge=Math.max(d.charge,energy);
 d.charge*=Math.exp(-dt/.45);
 const v=vector(d.x,d.y),turn=.12*Math.sin(d.seed+t*.16)*(energy-.25);
 const speed=(24+energy*78+d.charge*24)*(.72+d.depth*.36),cos=Math.cos(turn),sin=Math.sin(turn);
 d.vx+=((v[0]*cos-v[1]*sin)*speed-d.vx)*velocityEase;
 d.vy+=((v[0]*sin+v[1]*cos)*speed-d.vy)*velocityEase;
 const x=d.x,y=d.y;d.x+=d.vx*dt;d.y+=d.vy*dt;
 if(d.x< -24||d.x>w+24||d.y< -24||d.y>h+24){
  if(d.x< -24)d.x=w+12;else if(d.x>w+24)d.x=-12;
  if(d.y< -24)d.y=h+12;else if(d.y>h+24)d.y=-12;
  d.tail=null;continue;
 }
 if(!d.tail){
  d.tail=new Float32Array(18);let bx=d.x,by=d.y;
  for(let k=8;k>=0;k--){d.tail[k*2]=bx;d.tail[k*2+1]=by;const f=vector(bx,by);bx-=f[0]*18;by-=f[1]*18;}
 }else if(sample){d.tail.copyWithin(0,2);d.tail[16]=d.x;d.tail[17]=d.y;}
 const length=Math.max(.001,Math.hypot(d.vx,d.vy)),nx=-d.vy/length,ny=d.vx/length;
 const width=.65+d.depth*.85+energy*.45;
 const hue=d.band%11===0?30:186+(d.band/Math.max(1,bands.length))*68,opacity=(.50+d.depth*.50)*(55+energy*115);
 // A complete short streamline stays visible independently of pixel rounding
 // in the older history. Its cached spine costs no additional noise samples.
 const drawPath=(offset)=>{g.beginShape();for(let k=0;k<8;k++)g.vertex(d.tail[k*2]+nx*offset,d.tail[k*2+1]+ny*offset);g.vertex(d.x+nx*offset,d.y+ny*offset);g.endShape();};
 g.noFill();g.stroke(hue,58,57+energy*27,opacity*.55);g.strokeWeight(width*3.2);drawPath(0);
 g.stroke(hue+8,47,74+energy*24,opacity);g.strokeWeight(.75+energy*.30);drawPath(width*.7);
 g.stroke(hue-8,21,95,opacity*.9);g.strokeWeight(.55+d.depth*.35);drawPath(-width*.25);
}
window.avsCompositeFeedback(p,a,s,g,2.4,2.5,dt);
