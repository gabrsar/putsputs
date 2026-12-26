// @putsputs-sharp-canvas
// Psicodélico · plasma líquido — Rios cromáticos com dobras Perlin e profundidade luminosa.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),t=a.time||0,w=p.width,h=p.height,TAU=Math.PI*2;
const model=a.presetParams?.model??0;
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
let snapshot;
if(((model&2)!==0)){
 const now=a.analysisTime??t;
 if(!s.history||s.history.width!==w||s.history.height!==h||now<s.history.now){
  s.history={width:w,height:h,now,lastCapture:-Infinity,frames:[]};
 }
 const history=s.history;
 history.now=now;
 const lifetime=(a.presetParams?.liquidTrail??1.9);
 while(history.frames.length&&now-history.frames[0].time>=lifetime)history.frames.shift();
 for(const frame of history.frames){
  const age=(now-frame.time)/lifetime;
  c.strokeStyle='hsla('+frame.hue+',84%,64%,'+(.34*(1-age)**2)+')';
  c.lineWidth=unit*(1.2+1.8*age);
  c.stroke(frame.path);
 }
 if(now-history.lastCapture>=.16){
  snapshot=new Path2D();
  history.frames.push({time:now,hue:224+t*4,path:snapshot});
  history.lastCapture=now;
 }
}else if(s.history)s.history=null;
const paint=(path,hue,alpha,thickness)=>{
 for(const [spread,opacity,sat,light] of [[7,.08,92,50],[2.7,.38,93,55],[1,.83,64,74]]){
  c.strokeStyle='hsla('+hue+','+sat+'%,'+light+'%,'+opacity*alpha+')';
  c.lineWidth=unit*spread*thickness;c.stroke(path);
 }
};
// Blend whole harmonics so the closed contour never develops a seam.
const morph=2+5*p.noise(8.4,t*(a.presetParams?.liquidMorphPace??.079)),n=Math.floor(morph),mix=(1-Math.cos(Math.PI*(morph-n)))/2;
const shear=(a.reducedMotion?.18:1)*Math.sin(t*.19+.64*Math.sin(t*.077))*(.16+.16*mid);
const rotationSpeed=a.presetParams?.liquidRotation??.046;
if(s.rotationTime===undefined||t<s.rotationTime) s.rotation=t*rotationSpeed;
else s.rotation+=(t-s.rotationTime)*rotationSpeed;
s.rotationTime=t;
const turbulence=a.presetParams?.liquidTurbulence??1;
for(let k=0;k<39;k++){
 const v=value(Math.floor(k*bands.length/39)),path=new Path2D();
 const phase=((model&1)!==0)?t*.46-k*.16:t*.31-k*.083;
 const turn=s.rotation+(k/38-.5)*shear;
 const capture=snapshot&&k%5===0;
 for(let j=0;j<192;j++){
  const u=j*TAU/192;
  const lobe=((model&1)!==0)?Math.sin(6*u+phase):(1-mix)*Math.sin(n*u+phase)+mix*Math.sin((n+1)*u+phase);
  const fluid=p.noise(3+Math.cos(u)*1.6+k*.045,3+Math.sin(u)*1.6,t*.08)-.5;
  const r=R*(.036+k*.028)*(1+lobe*(((model&1)!==0)?.27+low*.16:.14+low*.12)+fluid*turbulence*(((model&1)!==0)?.08+mid*.05:.19+mid*.08));
  const x=Math.cos(u+turn)*r,y=Math.sin(u+turn)*r*(a.presetParams?.liquidAspect??.88);
  path.lineTo(x,y);
  if(capture&&j%4===0){
   if(j===0)snapshot.moveTo(x,y);
   else snapshot.lineTo(x,y);
  }
 }
 path.closePath();
 if(capture)snapshot.closePath();
 const swell=(.5+.5*Math.sin(k*.63-t*(a.presetParams?.liquidSwellPace??1.15)))**4;
 paint(path,(a.presetParams?.liquidHue??207)+k*6.6+t*4,.42+.35*v+.21*swell,.85+v*.74+swell*.54);
}
c.restore();
