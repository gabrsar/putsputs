// Color Mix · sirenes na noite — Reflexos vermelhos e azuis como luzes de polícia através de vidro, alternância musical e manchas de luz.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),t=a.time||0,w=p.width,h=p.height,TAU=Math.PI*2;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const rand=(lo=0,hi=1)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const value=i=>strengths.length?strengths[((i%strengths.length)+strengths.length)%strengths.length]:0;
const region=(lo,hi)=>{let sum=0,n=0;bands.forEach((g,i)=>{if(g.low<hi&&g.high>lo){sum+=strengths[i];n++;}});return sum/Math.max(1,n);};
const low=region(25,250),mid=region(250,4000),high=region(4000,22000),loud=Math.max(0,...strengths);
const music=a.music||{},trend=music.trend||0,mouse=a.mouse||{},hit=bands.some(g=>g.enabled&&g.hit);
const wave=u=>{const v=a.waveform||[];return v.length?v[Math.min(v.length-1,Math.floor(clamp(u)*v.length))]||0:0;};
const weather=Math.max(0,Math.sin(t*.11+(a.seed||1337)*.001));
const layer=key=>{
 s.layers??={};let g=s.layers[key];
 if(!g){g=s.layers[key]=p.createGraphics(w,h);g.pixelDensity(a.pixelDensity??1);g.clear();s.dispose=()=>{for(const v of Object.values(s.layers))v.remove();};}
 if(g.width!==w||g.height!==h){const copy=g.get();g.resizeCanvas(w,h);g.image(copy,0,0,w,h);}
 return g;
};
const fresh=()=>{const g=layer('ink');g.clear();g.resetMatrix();g.blendMode(p.BLEND);g.colorMode(p.RGB,255);return g;};
const present=(g,ttl=.7,bloom=4)=>window.avsCompositeFeedback(p,a,s,g,ttl,bloom,dt);

const g=fresh();g.noStroke();g.blendMode(p.ADD);
for(let side=0;side<2;side++){
 const phase=t*(2.1+low*.8)+side*Math.PI,flash=.26+.74*Math.pow(Math.max(0,Math.sin(phase)),3),v=side?high:low;
 const x=w*(side?.70:.30)+Math.sin(t*.24+side)*w*.13,y=h*(.48+Math.sin(t*.31+side)*.17);
 const c=g.drawingContext,rad=Math.hypot(w,h)*(.44+v*.26),gradient=c.createRadialGradient(x,y,0,x,y,rad);
 gradient.addColorStop(0,side?'rgba(72,132,255,'+(flash*.8)+')':'rgba(255,40,65,'+(flash*.8)+')');gradient.addColorStop(.18,side?'rgba(25,65,245,'+(flash*.40)+')':'rgba(220,12,30,'+(flash*.40)+')');gradient.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gradient;c.fillRect(0,0,w,h);
 // As manchas do desenho original viram reflexos que chegam a zero antes das bordas.
 for(let k=0;k<5;k++){
  const px=x+Math.sin(k*9)*w*.12,py=y+Math.cos(k*7)*h*.20;
  const tint=side?'50,115,255':'255,35,65',alpha=flash*(.11+v*.17);
  c.save();c.translate(px,py);c.scale(w*(.13+k*.053),h*(.063+k*.008));
  const reflection=c.createRadialGradient(0,0,0,0,0,1);
  reflection.addColorStop(0,'rgba('+tint+','+alpha+')');
  reflection.addColorStop(.30,'rgba('+tint+','+alpha*.77+')');
  reflection.addColorStop(.68,'rgba('+tint+','+alpha*.19+')');
  reflection.addColorStop(1,'rgba('+tint+',0)');
  c.fillStyle=reflection;c.fillRect(-1,-1,2,2);c.restore();
 }
}
const c=g.drawingContext;
for(let pair=0;pair<3;pair++){
 const gate=Math.pow(Math.max(0,Math.sin(t*(.13+pair*.043)+pair*2.7)),3)*(.15+mid*.34);
 if(gate<.015)continue;
 const spacing=.15+.16*Math.sin(t*.38+pair*2);
 for(let side=0;side<2;side++){
  const x=w*(.5+(side?1:-1)*spacing)+w*.1*Math.sin(t*.28+pair);
  const y=h*(.28+pair*.22+.09*Math.cos(t*.31+side));
  const radius=Math.min(w,h)*(.24+pair*.06);
  const glow=c.createRadialGradient(x,y,0,x,y,radius);
  const color=side?'66,120,255':'255,42,78';
  glow.addColorStop(0,'rgba('+color+','+gate+')');
  glow.addColorStop(1,'rgba('+color+',0)');
  c.fillStyle=glow;c.fillRect(x-radius,y-radius,2*radius,2*radius);
 }
}
present(g,.30+weather*.35,12);
