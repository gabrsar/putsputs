// AVS DOT PLANE / releitura: horizonte de pontos, ondas e espectro.
/* global p, a, s */
const dt=Math.min(a.dt||1/60,.06),t=a.time,w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
const loud=strengths.length?Math.max(...strengths):0;
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const low=region(25,250);
const high=region(4000,22000);
const valueAt=i=>strengths[((i%strengths.length)+strengths.length)%strengths.length]||0;
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);


p.background(2,3,12);
const ctx=p.drawingContext;
ctx.save();
const sky=ctx.createLinearGradient(0,0,0,h);
sky.addColorStop(0,'#070a1d');sky.addColorStop(.38,'#21234d');sky.addColorStop(.53,'#0e2436');sky.addColorStop(1,'#030615');
ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
const horizon=ctx.createRadialGradient(w*.5,h*.42,0,w*.5,h*.42,Math.min(w,h)*.54);
horizon.addColorStop(0,`rgba(241,110,151,${.13+low*.24})`);
horizon.addColorStop(1,'rgba(241,110,151,0)');
ctx.fillStyle=horizon;ctx.fillRect(0,0,w,h);ctx.restore();
p.colorMode(p.HSB,360,100,100,255);p.noStroke();
const rows=44,cols=64,R=Math.min(w,h);
const turn=Math.sin(t*.045)*.15;
for(let row=rows-1;row>=0;row--){
 const z=60+row*29,fade=Math.pow(1-row/rows,.65);
 for(let col=0;col<cols;col++){
  const u=col/(cols-1),v=valueAt(Math.floor(u*Math.max(0,strengths.length-1)));
  const x=(u-.5)*Math.max(1380,w*1.35);
  const ripple=Math.sin(row*.32-t*2.4+u*8)*(.16+low);
  const y=72-v*(54+fade*98)-ripple*66;
  const hue=(177+u*159+row*.6+t*.7)%360;
  const xx=x*Math.cos(turn)-z*Math.sin(turn),zz=z*Math.cos(turn)+x*Math.sin(turn);
  const perspective=500/(zz+500),px=w/2+xx*perspective,py=h*.37+y*perspective+R*.35*perspective;
  const diameter=Math.max(.85,(2.0+v*6.2)*perspective);
  p.fill(hue,76,90,fade*(11+v*30));
  p.ellipse(px,py,diameter*3.2,diameter*2.2);
  p.fill(hue,52,69+v*31,fade*(95+v*150));
  p.circle(px,py,diameter);
  if(v>.48&&row%4===0&&col%3===0){
   p.fill(hue,19,100,fade*v*210);
   p.circle(px,py,diameter*.38);
  }
 }
}
p.colorMode(p.RGB,255);
