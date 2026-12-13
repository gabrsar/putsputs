// @putsputs-full-resolution
// Infinity · desenho por frequência — Inspirado no seu Infinity Hand Drawer: uma linha por faixa, centro e tamanho em Perlin, traços acumulados e reversão de sentido.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),t=a.time||0,w=p.width,h=p.height,TAU=Math.PI*2;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const rand=(lo=0,hi=1)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const trend=a.music?.trend??0;
const density=a.pixelDensity??1;
if(!s.ink){
 s.ink=p.createGraphics(w,h);
 s.ink.pixelDensity(density);s.ink.clear();
 s.age={};s.dispose=()=>s.ink.remove();
}
const g=s.ink;
if(g.width!==w||g.height!==h||g.pixelDensity()!==density){
 const ink=g.get();
 if(g.pixelDensity()!==density)g.pixelDensity(density);
 g.resizeCanvas(w,h);g.clear();g.image(ink,0,0,w,h);
 if(s.pens)for(const pen of s.pens)pen.x=null;
}
window.avsAgeInk(g,s.age,a.analysisDt??dt,{
 interval:2.4,halfLife:320,blur:.42*density,saturation:.993,stretchX:.0013,stretchY:.00037,
});
if(!s.pens||s.pens.length!==bands.length)s.pens=bands.map((g,i)=>({phase:i*.03,x:null,y:null,seed:rand(0,1000)}));
g.resetMatrix();g.blendMode(p.BLEND);g.colorMode(p.HSB,360,100,100,255);g.noFill();
for(let i=0;i<s.pens.length;i++){
 const pen=s.pens[i],v=strengths[i];if(!bands[i].enabled||v<.018){pen.x=null;continue;}
 const rate=.7+v*2.4+i/Math.max(1,bands.length)*.5;
 pen.phase+=dt*rate;const direction=Math.floor(pen.phase/TAU)%2?-1:1;
 const rx=w*(.26+v*.12+(p.noise(pen.seed+10,t*.08)-.5)*.11),ry=h*(.20+v*.10);
 // O ruído segue movendo a figura toda. A margem disponível acompanha o tamanho do laço.
 const travelX=Math.min(w*.19,Math.max(0,w*.483-rx));
 const travelY=Math.min(h*.18,Math.max(0,h*.483-ry));
 const cx=w*.5+(2*p.noise(pen.seed,t*.055)-1)*travelX;
 const cy=h*.5+(2*p.noise(pen.seed+40,t*.07)-1)*travelY;
 const x=cx+direction*rx*Math.cos(pen.phase),y=cy+direction*ry*Math.sin(pen.phase*2);
 const hue=(185+i/Math.max(1,bands.length)*220+trend*15)%360;
 g.stroke(hue,66+v*30,78+v*22,39+v*139);g.strokeWeight(.85+v*1.45);
 if(pen.x!==null&&Math.hypot(x-pen.x,y-pen.y)<Math.hypot(w,h)*.3)g.line(pen.x,pen.y,x,y);
 pen.x=x;pen.y=y;
 if(bands[i].hit&&v>.65){g.noStroke();g.fill(hue,35,100,160);g.circle(x,y,2+v*3);}
}
p.blendMode(p.BLEND);p.background(0);p.imageMode(p.CORNER);p.image(g,0,0,w,h);
