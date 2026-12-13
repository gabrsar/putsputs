// AVS DOT PLANE / releitura: horizonte de pontos, ondas e espectro.
/* global p, a, s */
const t=a.time,w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const low=region(25,250);
const valueAt=i=>strengths[((i%strengths.length)+strengths.length)%strengths.length]||0;
const ctx=p.drawingContext;
const rows=68,cols=94,R=Math.min(w,h);
if(s.width!==w||s.height!==h){
 s.width=w;s.height=h;
 const sky=ctx.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,'#040612');sky.addColorStop(.38,'#10142e');sky.addColorStop(.53,'#071525');sky.addColorStop(1,'#02030b');
 s.sky=sky;
 const horizon=ctx.createRadialGradient(w*.5,h*.42,0,w*.5,h*.42,R*.54);
 horizon.addColorStop(0,'rgb(241,110,151)');
 horizon.addColorStop(1,'rgba(241,110,151,0)');
 s.horizon=horizon;
}
const color=(hue,saturation,light)=>`hsl(${hue} ${saturation}% ${light}%)`;
const span=Math.max(1380,w*1.35);
const columns=Array.from({length:cols},(_,col)=>{
 const u=col/(cols-1),level=valueAt(Math.floor(u*Math.max(0,strengths.length-1)));
 // Convert the former HSB core color to HSL once per column.
 const brightness=.87+level*.13,light=brightness*.75;
 const saturation=brightness*.5/(1-Math.abs(2*light-1));
 return {x:(u-.5)*span,level,phase:u*8-t*2.4,hue:177+u*159+t*.7,light:light*100,saturation:saturation*100};
});
const turn=Math.sin(t*.24)*.52;
const yawCos=Math.cos(turn),yawSin=Math.sin(turn),roll=Math.sin(t*.18)*.15;
const dot=(x,y,rx,ry,paint,alpha)=>{
 ctx.fillStyle=paint;ctx.globalAlpha=alpha;
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
};
ctx.save();
ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
ctx.fillStyle=s.sky;ctx.fillRect(0,0,w,h);
ctx.fillStyle=s.horizon;ctx.globalAlpha=.13+low*.24;ctx.fillRect(0,0,w,h);
ctx.translate(w*.5,h*.47);ctx.rotate(roll);ctx.translate(-w*.5,-h*.47);
for(let row=rows-1;row>=0;row--){
 const z=44+row*19,fade=Math.pow(1-row/rows,.65);
 const offsetX=z*yawSin,offsetZ=z*yawCos;
 for(let col=0;col<cols;col++){
  const {x,level:v,phase,hue:baseHue,light,saturation}=columns[col];
  const zz=offsetZ+x*yawSin;
  if(zz< -280)continue;
  const perspective=500/(zz+500),px=w/2+(x*yawCos-offsetX)*perspective;
  if(px< -18||px>w+18)continue;
  const ripple=Math.sin(row*.32+phase)*(.16+low);
  const y=72-v*(54+fade*98)-ripple*66;
  const py=h*.37+(y+R*.35)*perspective;
  if(py< -18||py>h+18)continue;
  const radius=Math.max(.9,(2.35+v*5.7)*perspective)*.5;
  const hue=(baseHue+row*.6)%360;
  dot(px,py,radius*3.2,radius*2.2,color(hue,100,61),fade*(28+v*44)/255);
  dot(px,py,radius,radius,color(hue,saturation,light),fade*(145+v*105)/255);
  if(v>.48&&row%4===0&&col%3===0)dot(px,py,radius*.38,radius*.38,color(hue,100,90.5),fade*v*210/255);
 }
}
ctx.restore();
