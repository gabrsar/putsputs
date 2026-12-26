// @putsputs-full-resolution
// AVS · Bass Spin néon — Lâminas guiadas pelos graves, memória de rotação, bloom e pequenos ecos nas viradas.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),t=a.time||0,w=p.width,h=p.height,TAU=Math.PI*2;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const value=i=>strengths.length?strengths[((i%strengths.length)+strengths.length)%strengths.length]:0;
const region=(lo,hi)=>{let sum=0,n=0;bands.forEach((g,i)=>{if(g.low<hi&&g.high>lo){sum+=strengths[i];n++;}});return sum/Math.max(1,n);};
const low=region(25,250),mid=region(250,4000),high=region(4000,22000),loud=Math.max(0,...strengths);
const music=a.music||{},trend=music.trend||0,hit=bands.some(g=>g.enabled&&g.hit);
const wave=u=>{const v=a.waveform||[];return v.length?v[Math.min(v.length-1,Math.floor(clamp(u)*v.length))]||0:0;};
const weather=Math.max(0,Math.sin(t*.11+(a.seed||1337)*.001));
const layer=key=>{
 s.layers??={};let g=s.layers[key];
 if(!g){g=s.layers[key]=p.createGraphics(w,h);g.pixelDensity(a.pixelDensity??1);g.clear();s.dispose=()=>{for(const v of Object.values(s.layers))v.remove();};}
 if(g.width!==w||g.height!==h){const copy=g.get();g.resizeCanvas(w,h);g.image(copy,0,0,w,h);}
 return g;
};
const fresh=()=>{const g=layer('ink');g.clear();g.resetMatrix();g.blendMode(p.BLEND);g.colorMode(p.RGB,255);return g;};
const present=(g,ttl=.7,bloom=4)=>window.avsCompositeFeedback(p,a,s,g,ttl,bloom,dt,.65,{rotation:.08+low*.17,x:.12+low*.21,y:.08+high*.14},true);
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);


s.rotation=(s.rotation||0)+dt*((a.presetParams?.bladeIdleSpin??.22)+low*(a.presetParams?.bassTorque??1.8)+trend*.38);
s.unfold??=0;
s.unfold+=(clamp(.24+mid*.6+high*.43-low*.2)-s.unfold)*(1-Math.exp(-dt/.63));
s.impact=Math.max(hit?loud:0,(s.impact||0)*Math.exp(-dt/.20));
const options=a.presetParams?.model??0;
const blades=options&1?4:options&2?9:6;
const g=fresh(),R=Math.hypot(w,h)*(a.presetParams?.bladeReach??0.66);
g.translate(w/2,h/2);
g.colorMode(p.HSB,360,100,100,255);
for(let layer=0;layer<4;layer++){
 const hue=(360+(a.presetParams?.bladeHue??208)+layer*31+67*Math.sin(t*.11+mid*1.6)+high*45)%360;
 const energy=layer===0?low:layer===3?high:mid;
 g.push();
 g.rotate(s.rotation*(layer%2?-1:1)*(1+layer*.12)+layer*.4);
 for(let blade=0;blade<blades;blade++){
  const note=value(blade+layer*4),tip=R*(.80+energy*.21+note*.16+s.impact*.14)*(1-layer*.13);
  const split=tip*(.043+note*.094+high*.093+s.unfold*.027);
  const root=tip*(.035+s.unfold*.13),sweep=split*(Math.sin(t*(a.presetParams?.bladeSweepPace??.35)+layer+blade*.7)*s.unfold);
  g.push();
  g.rotate(blade/blades*TAU);
  if(options&4)g.noFill();else g.fill(hue,80,52,20+energy*56);
  g.stroke(hue,67,100,65+energy*166);
  g.strokeWeight(1+note*1.7);
  g.beginShape();g.vertex(root,0);
  g.bezierVertex(tip*.24,sweep,tip*.65,-split,tip,split*.08);
  g.bezierVertex(tip*.66,split*.74,tip*.23,-sweep,root,0);g.endShape(p.CLOSE);
  g.stroke((hue+22)%360,42,100,40+energy*140);
  g.line(tip*.33,0,tip*.89,split*.08);
  const incidence=t*.49+blade*.64+layer*1.2;
  for(let notch=0;notch<5;notch++){
   const x=tip*(.43+notch*.085);
   const shine=.5+.5*Math.sin(incidence-notch*.72);
   g.stroke((hue+22)%360,42,79+21*shine,31+energy*126+shine*30);
   g.line(x,-split*.24,x,split*(.17+wave((blade+notch/5)/blades)*.43));
  }
  g.stroke(hue,76,92,22+energy*75);
  g.noFill();g.strokeWeight(.7);
  g.bezier(tip*.56,0,tip*.75,-split,tip*.90,split*1.5,tip*1.22,split*.24);
  g.pop();
 }
 g.pop();
}
g.noFill();
for(let ring=0;ring<3;ring++){
 g.stroke((185+ring*37+mid*120+t*3)%360,47,95,40+mid*122+s.impact*68);
 g.strokeWeight(1.0+ring*.38+low);
 const radius=Math.min(w,h)*(.03+ring*.024+s.impact*.034);
 g.beginShape();
 for(let pt=0;pt<=96;pt++){
  const theta=pt/96*TAU;
  const r=radius*(1+.34*Math.sin(theta*blades+s.rotation*(ring+1))*(.35+mid)+wave(pt/96)*(a.presetParams?.bladeRingWave??.42));
  g.vertex(Math.cos(theta)*r,Math.sin(theta)*r);
 }
 g.endShape(p.CLOSE);
}
present(g,.74+weather*.64+mid*.3,9+high*4);
