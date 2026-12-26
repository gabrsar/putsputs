// @putsputs-sharp-canvas
// @putsputs-native-host-v1
// Psicodélico · túnel cromático — Anéis luminosos em perspectiva e dobras fluidas.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),t=a.time||0,w=p.width,h=p.height,TAU=Math.PI*2;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const rand=(lo=0,hi=1)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
s.envelope??=[];
 for(let i=0;i<strengths.length;i++){
  const old=s.envelope[i]??0;
  strengths[i]=s.envelope[i]=old+(strengths[i]-old)*(1-Math.exp(-dt/(strengths[i]>old?.22:.45)));
 }
const value=i=>strengths.length?strengths[((i%strengths.length)+strengths.length)%strengths.length]:0;
const region=(lo,hi)=>{let sum=0,n=0;bands.forEach((g,i)=>{if(g.low<hi&&g.high>lo){sum+=strengths[i];n++;}});return sum/Math.max(1,n);};
const low=region(25,250),mid=region(250,4000),high=region(4000,22000),loud=Math.max(0,...strengths);
const music=a.music||{},trend=music.trend||0,mouse=a.mouse||{},hit=bands.some(g=>g.enabled&&g.hit);
const wave=u=>{const v=a.waveform||[];return v.length?v[Math.min(v.length-1,Math.floor(clamp(u)*v.length))]||0:0;};
const weather=Math.max(0,Math.sin(t*.11+(a.seed||1337)*.001));
const c=p.drawingContext,R=Math.hypot(w,h)*.62,unit=Math.max(.6,Math.min(w,h)/820);
c.fillStyle='#040511';c.fillRect(0,0,w,h);
c.save();c.translate(w/2,h/2);c.globalCompositeOperation='lighter';
const paint=(path,hue,alpha,thickness)=>{
 for(const [spread,opacity,sat,light] of [[7,.08,92,50],[2.7,.38,93,55],[1,.83,64,74]]){
  c.strokeStyle='hsla('+hue+','+sat+'%,'+light+'%,'+opacity*alpha+')';
  c.lineWidth=unit*spread*thickness;c.stroke(path);
 }
};
// Equal intervals in log depth keep the distant folds legible.
const rails=Array.from({length:24},()=>new Path2D());
const model=a.presetParams?.model??0;
if(!s.tunnelTravel||t<s.tunnelTravel.time){
 s.tunnelTravel={time:t,drift:t*.083,speed:.083,depthRange:3.85};
}
const travel=s.tunnelTravel,direction=(model&1)!==0?-1:1;
// The aperture lengthens and relaxes over several musical phrases.
const tides=(.5+.5*Math.sin(t*.19+Math.sin(t*.071)))**2;
const breadth=a.reducedMotion?.22:1;
const speed=(a.presetParams?.tunnelSpeed??0.083)+breadth*(low*.023+tides*.013);
travel.speed+=(direction*speed-travel.speed)*-Math.expm1(-dt/.48);
const depthTarget=3.85+breadth*tides*(.30+mid*.32);
travel.depthRange+=(depthTarget-travel.depthRange)*-Math.expm1(-dt/.64);
travel.drift+=(t-travel.time)*travel.speed;
travel.time=t;
const {drift,depthRange}=travel;
const ringPhase=drift*68-Math.floor(drift*68);
for(let k=0;k<68;k++){
 const z=(k+ringPhase)/68,depth=Math.exp(depthRange*(z-1));
 const r=R*depth,twist=(a.presetParams?.tunnelTwist??1.22)*(1-z)+t*.095;
 const cx=Math.sin(t*.32+z*2)*w*(a.presetParams?.tunnelYawReach??.115)*(1-z),cy=Math.cos(t*.23+z)*h*(a.presetParams?.tunnelPitchReach??.13)*(1-z);
 const path=new Path2D();
 for(let j=0;j<144;j++){
  const u=j*TAU/144;
  const fold=1+(.09+.07*low)*Math.sin(3*u+z*6+t*.3)+(.034+.04*mid)*Math.cos(7*u-z*9);
  const x=cx+r*fold*Math.cos(u+twist),y=cy+r*fold*Math.sin(u+twist);
  path.lineTo(x,y);if(j%6===0)rails[j/6].lineTo(x,y);
 }
 path.closePath();
 const flare=(.5+.5*Math.cos((a.presetParams?.tunnelFlareSpacing??26)*(z-drift)))**(a.presetParams?.tunnelFlareProfile??6)*breadth;
 paint(path,178+z*158+t*3,Math.min(1,z*11)*(.27+.33*z+flare*.28+high*.12),.52+depth*1.2+flare*.32);
}
for(const [i,rail] of rails.entries())paint(rail,(a.presetParams?.railHue??185)+i*6,.14+value(i)*.23,.76);
c.restore();
