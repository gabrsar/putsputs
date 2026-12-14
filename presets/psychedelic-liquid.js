// @putsputs-sharp-canvas
// Psicodélico · plasma líquido — Rios cromáticos com dobras Perlin e profundidade luminosa.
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
// Blend whole harmonics so the closed contour never develops a seam.
const morph=2+5*p.noise(8.4,t*.079),n=Math.floor(morph),mix=(1-Math.cos(Math.PI*(morph-n)))/2;
for(let k=0;k<39;k++){
 const v=value(Math.floor(k*bands.length/39)),path=new Path2D();
 const phase=t*.31-k*.083;
 for(let j=0;j<192;j++){
  const u=j*TAU/192;
  const lobe=(1-mix)*Math.sin(n*u+phase)+mix*Math.sin((n+1)*u+phase);
  const fluid=p.noise(3+Math.cos(u)*1.6+k*.045,3+Math.sin(u)*1.6,t*.08)-.5;
  const r=R*(.036+k*.028)*(1+lobe*(.14+low*.12)+fluid*(.19+mid*.08));
  path.lineTo(Math.cos(u+t*.046)*r,Math.sin(u+t*.046)*r*.88);
 }
 path.closePath();
 const swell=(.5+.5*Math.sin(k*.63-t*1.15))**4;
 paint(path,207+k*6.6+t*4,.42+.35*v+.21*swell,.85+v*.74+swell*.54);
}
c.restore();
