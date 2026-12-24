// @element-color 278
// ACUMULAÇÃO / tinta de pontos. C limpa o papel sem mover a caneta.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.06)),t=a.time,w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
const loud=strengths.length?Math.max(...strengths):0;
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const low=region(25,250);
const high=region(4000,22000);
const valueAt=i=>strengths[((i%strengths.length)+strengths.length)%strengths.length]||0;
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);



const music=a.music||{energy:loud,trend:0,brightness:high,volatility:0,pulse:0,hue:190,flow:{x:0,y:0}};
const random=(lo,hi)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
if(!s.paper){
  s.paper=p.createGraphics(w,h);s.paper.pixelDensity(a.pixelDensity??1);s.paper.clear();s.dispose=()=>s.paper.remove();
  s.clearDrawing=()=>s.paper.clear();
  s.phase=0;s.carry=180;s.center={x:w/2,y:h/2};s.breath=random(0,6);
}
const g=s.paper;
if(g.width!==w||g.height!==h){
 const oldWidth=g.width,oldHeight=g.height,copy=g.get();
 g.resizeCanvas(w,h);g.clear();g.image(copy,0,0,w,h);
 s.center.x*=w/oldWidth;s.center.y*=h/oldHeight;
}
s.phase+=dt*(.10+music.energy*.8+music.volatility*.3);
s.breath+=dt*(.09+music.energy*.12);
// A frase crescente abre e sobe o desenho; a decrescente recolhe e desce.
const desiredX=w*(.08+p.noise(s.phase*.08,13)*.84);
const desiredY=h*(.08+p.noise(s.phase*.09,71)*.84);
s.center.x+=(desiredX-s.center.x)*(1-Math.exp(-dt/2));s.center.y+=(desiredY-s.center.y)*(1-Math.exp(-dt/2));
s.carry+=dt*(140+music.energy*1100+music.pulse*400);
const count=Math.min(120,Math.floor(s.carry));s.carry-=count;
const peak=bands.reduce((power,band,i)=>band.hit?Math.max(power,strengths[i]):power,0);
s.spray=Math.max((s.spray||0)*Math.exp(-dt/.14),peak>.55&&!a.reducedMotion?peak:0);
// Alternate dry marks and small pools on newly deposited ink only.
const saturation=.5+.5*Math.sin(s.breath*.62+.4);
const soak=.5+.5*Math.sin(s.breath*.46-1.1);
const pigmentSize=(a.presetParams?.pigmentSize??1);
g.colorMode(p.HSB,360,100,100,255);g.noStroke();
if(loud>.01)for(let i=0;i<count;i++){
  const u=random(0,1),theta=s.phase+u*Math.PI*2;
  const band=Math.floor(u*strengths.length),value=valueAt(band);
  const breathing=.84+.16*Math.sin(s.breath);
  const spread=(.05+value*.31+music.energy*.10+music.trend*.035)*Math.min(w,h)*breathing;
  const x=s.center.x+Math.sin(theta*3+s.phase*.13)*spread+random(-1,1)*music.volatility*7;
  const y=s.center.y+Math.cos(theta*2-s.phase*.11)*spread;
  const hue=a.elementHue?.(s.phase*2,s.spray>.30&&i%3===0)??(150+u*290+music.trend*15+360)%360;
  const brightness=40+value*35+music.brightness*15+music.pulse*10;
  const size=(1+value*value*10+music.pulse*4)*(.94+.12*saturation)*pigmentSize;
  g.fill(hue,55+music.energy*30,Math.min(100,brightness),25+value*65+music.energy*35);
  if(s.spray>.30&&i%3===0){
    const direction=theta+.65+s.phase*.2,reach=(8+52*s.spray)*(.35+value);
    const dx=Math.cos(direction)*reach,dy=Math.sin(direction)*reach;
    g.stroke(hue,70,Math.min(100,brightness+20),35+s.spray*130);
    g.strokeWeight(.8+value*3);
    g.line(x,y,x+dx,y+dy);
    g.noStroke();
    for(let drop=0;drop<5;drop++){
      const drift=random(.45,1.6),scatter=random(-.24,.24);
      g.circle(x+dx*drift-dy*scatter,y+dy*drift+dx*scatter,random(.6,2.8)*pigmentSize);
    }
  }else{
    g.fill(hue,68,brightness,(8+value*18)*(.82+.29*soak));
    g.circle(x,y,size*(2.5+.5*soak));
    g.fill(hue,55+music.energy*30,Math.min(100,brightness),25+value*65+music.energy*35);
    g.circle(x,y,size);
  }
}
// A composição preserva a tinta depositada.
p.blendMode(p.BLEND);p.background(3,4,12);p.imageMode(p.CORNER);
const ctx=p.drawingContext,density=a.pixelDensity??1;
const driftX=Math.sin(t*.074)*w*.018,driftY=Math.sin(t*.063+.8)*h*.018;
const spread=.019+.024*(.5+.5*Math.sin(t*.067));
ctx.save();
try{
 ctx.globalCompositeOperation='screen';
 ctx.globalAlpha=.56;
 ctx.filter='blur('+(3.2*density)+'px)';
 ctx.drawImage(g.canvas,driftX-w*spread,driftY-h*spread,w*(1+spread*2),h*(1+spread*2));
 ctx.globalAlpha=(a.presetParams?.chromaFringe??.32);
 ctx.filter='sepia(1) saturate(4) hue-rotate(306deg) blur('+density+'px)';
 ctx.drawImage(g.canvas,2+driftX*.16,-2,w,h);
 ctx.filter='sepia(1) saturate(3) hue-rotate(164deg) blur('+density+'px)';
 ctx.drawImage(g.canvas,-2,2+driftY*.16,w,h);
 ctx.filter='none';
 ctx.globalAlpha=.86;
 ctx.drawImage(g.canvas,0,0,w,h);
}finally{ctx.restore();}
