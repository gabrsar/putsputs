// @putsputs-sharp-canvas
// AVS ROTO BLITTER / releitura de rotação, escala e realimentação.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.06)),t=a.time||0,w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const low=region(25,250),high=region(4000,22000);
const valueAt=i=>strengths.length?strengths[((i%strengths.length)+strengths.length)%strengths.length]:0;
const waveform=a.waveform||[];
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);
if(!s.buffers){s.buffers=[p.createGraphics(w,h),p.createGraphics(w,h)];for(const g of s.buffers){g.pixelDensity(a.pixelDensity??1);g.background(0);}s.front=0;s.dispose=()=>s.buffers.forEach(g=>g.remove());}
for(const g of s.buffers)if(g.width!==w||g.height!==h){g.resizeCanvas(w,h);g.background(0);}
const front=s.buffers[s.front],back=s.buffers[1-s.front];
// Bounded rocking for the source and its echoes, without accumulated full turns.
const angleAt=time=>.32*Math.sin(time*.22)+.10*Math.sin(time*.49);
const angle=angleAt(t),turn=angle-angleAt(t-dt);
back.resetMatrix();back.colorMode(p.RGB,255);back.blendMode(p.BLEND);back.background(0);
back.drawingContext.filter='blur(.45px)';back.push();back.translate(w/2,h/2);back.rotate(turn+dt*(.19+low*.62));
// Stretch echoes away from the live core, especially across the bar's thickness.
back.scale(Math.exp(dt*(.27+low*.10)),Math.exp(dt*(.43+low*.18)));
back.tint(255,255*Math.exp(-dt/2.2));back.imageMode(p.CENTER);back.image(front,0,0,w,h);back.noTint();back.pop();back.drawingContext.filter='none';
const drawRibbons=(g,core)=>{
 g.push();g.blendMode(p.BLEND);g.colorMode(p.HSB,360,100,100,255);g.noFill();g.translate(w/2,h/2);g.rotate(angle);
 g.strokeWeight(core?1.35:2.2);
 for(let ribbon=0;ribbon<9;ribbon++){
  const value=valueAt(ribbon*7);
  const hue=(185+ribbon*32+t*8+40*Math.sin(t*.12))%360;
  // Only dim, saturated color enters history. The bright live core never feeds back.
  const alpha=core?50+value*180:255*(1-Math.exp(-dt*(5+value*11)));
  const start=.035+(ribbon/6)*.18+.05*(1+Math.sin(t*.47+ribbon*.92));
  const end=.965-(ribbon/6)*.12-.08*(1+Math.sin(t*.36-ribbon*.81));
  g.stroke(hue,core?61-high*8:73,core?100:68,alpha);g.beginShape();
  for(let j=0;j<=128;j++){
   const u=start+(end-start)*j/128,x=w*(u-.5)*.96,wave=waveform[Math.floor(u*(waveform.length-1))]||0;
   const arch=Math.sin(u*Math.PI)*h;
   const y=Math.sin(u*7+t*.57+ribbon*.43)*arch*(.08+value*.18)+wave*h*.14
    +(ribbon-4)*arch*.044+Math.sin(u*15-t*.79+ribbon*.67)*arch*(.032+high*.06);
   g.vertex(x,y);
  }
  g.endShape();
 }
 g.pop();
};
drawRibbons(back,false);
s.front=1-s.front;p.background(0);p.imageMode(p.CORNER);
const ctx=p.drawingContext;ctx.save();try{ctx.filter='blur(5px)';ctx.globalAlpha=.4;p.image(back,0,0,w,h);ctx.filter='none';ctx.globalAlpha=1;p.image(back,0,0,w,h);}finally{ctx.restore();}
ctx.save();
ctx.globalCompositeOperation='screen';
const glow=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.min(w,h)*.69);
glow.addColorStop(0,'#17213d');glow.addColorStop(.6,'#100b26');glow.addColorStop(1,'#02030a');
ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
ctx.restore();
drawRibbons(p,true);
