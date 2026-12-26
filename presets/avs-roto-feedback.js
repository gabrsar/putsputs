// @putsputs-sharp-canvas
// AVS ROTO BLITTER / releitura de rotação, escala e realimentação.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.06)),t=a.time||0,w=p.width,h=p.height;
const historyDt=Math.max(0,Math.min(a.analysisDt??dt,.06));
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const low=region(25,250),high=region(4000,22000);
const valueAt=i=>strengths.length?strengths[((i%strengths.length)+strengths.length)%strengths.length]:0;
const waveform=a.waveform||[];
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);
const ctx=p.drawingContext;
if(!s.buffers){
 s.buffers=[p.createGraphics(w,h),p.createGraphics(w,h)];
 for(const buffer of s.buffers){buffer.pixelDensity(a.pixelDensity??1);buffer.background(0);}
 const glow=document.createElement('canvas');
 s.glow=glow;s.glowContext=glow.getContext('2d');
 s.front=0;
 s.dispose=()=>{
  s.buffers.forEach(buffer=>buffer.remove());
  glow.width=glow.height=0;
 };
}
const front=s.buffers[s.front],back=s.buffers[1-s.front];
if(back.width!==w||back.height!==h)back.resizeCanvas(w,h);
if(s.width!==w||s.height!==h){
 s.width=w;s.height=h;
 const scale=Math.min(.5,Math.sqrt(140000/(w*h)));
 s.glow.width=Math.max(1,Math.round(w*scale));s.glow.height=Math.max(1,Math.round(h*scale));
 s.glowFilter=`blur(${Math.max(.6,5*scale).toFixed(2)}px)`;
 const backdrop=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.min(w,h)*.69);
 backdrop.addColorStop(0,'#17213d');backdrop.addColorStop(.6,'#100b26');backdrop.addColorStop(1,'#02030a');
 s.backdrop=backdrop;
}
// Bounded rocking for the source and its echoes, without accumulated full turns.
const options=a.presetParams?.model??0;
const lifetime=(options&1?.48:options&2?5.6:2.2)*(a.presetParams?.ribbonLifetime??1);
const direction=options&4?-.72:1;
const swing=a.presetParams?.rotoSwing??.32;
s.swing??=swing;
s.swing+=(swing-s.swing)*-Math.expm1(-dt/.12);
const angleAt=(time,amplitude)=>amplitude*Math.sin(time*(a.presetParams?.rotoSwingPace??.22))+.10*Math.sin(time*.49);
const angle=angleAt(t,s.swing),turn=angle-angleAt(t-dt,s.previousSwing??s.swing);
s.previousSwing=s.swing;
back.resetMatrix();back.colorMode(p.RGB,255);back.blendMode(p.BLEND);back.background(0);
const trail=back.drawingContext;
trail.save();trail.filter='blur(.45px)';
trail.translate(w/2,h/2);trail.rotate(turn+dt*(.19+low*.62));
// Stretch echoes away from the live core, especially across the bar's thickness.
trail.scale(Math.exp(direction*dt*(.27+low*.10)),Math.exp(direction*dt*(.43+low*.18)));
trail.globalAlpha=Math.exp(-historyDt/lifetime);
trail.drawImage(front.canvas,-w/2,-h/2,w,h);
trail.restore();
window.avsDecayHistory?.(back,historyDt*.25*(2.2/lifetime));
const waveGain=a.presetParams?.ribbonWaveGain??.14;
const drawRibbons=(g,core,age=0)=>{
 const time=t-age;
 const echo=age*(.19+low*.62);
 g.push();g.blendMode(p.BLEND);g.colorMode(p.HSB,360,100,100,255);g.noFill();g.translate(w/2,h/2);g.rotate(angle+echo);
 if(age)g.scale(Math.exp(direction*age*(.27+low*.10)),Math.exp(direction*age*(.43+low*.18)));
 if(!core)g.strokeWeight(4.4);
 for(let ribbon=0;ribbon<9;ribbon++){
  const value=valueAt(ribbon*7);
  const hue=(545+ribbon*32+time*8+40*Math.sin(time*.12))%360;
  if(core)g.strokeWeight((a.presetParams?.rotoCoreWidth??2.45)+.26*Math.cos(time*.37-ribbon*.58));
  // Only dim, saturated color enters history. The bright live core never feeds back.
  const alpha=age?60*Math.exp(-age/lifetime):core?50+value*180:255*(1-Math.exp(-dt*(5+value*11)));
  const start=.035+(ribbon/6)*.18+.05*(1+Math.sin(time*.47+ribbon*.92));
  const end=.965-(ribbon/6)*.12-.08*(1+Math.sin(time*.36-ribbon*.81));
  g.stroke(hue,core?61-high*8:73,core?100:68,alpha);g.beginShape();
  for(let j=0;j<=128;j+=age?4:1){
   const u=start+(end-start)*j/128,x=w*(u-.5)*.96,wave=age?0:waveform[Math.floor(u*(waveform.length-1))]||0;
   const arch=Math.sin(u*Math.PI)*h;
   const y=Math.sin(u*7+time*.57+ribbon*.43)*arch*(.08+value*.18)+wave*h*waveGain
    +(ribbon-4)*arch*.044+Math.sin(u*15-time*.79+ribbon*.67)*arch*(.032+high*.06);
   g.vertex(x,y);
  }
  g.endShape();
 }
 g.pop();
};
// Seed the persistent buffer once with the procedural path alone. No
// waveform is repeated, and no full-size feedback passes are needed.
if(!s.seeded){
 for(let i=10;i>0;i--)drawRibbons(back,false,i*.105);
 s.seeded=true;
}
drawRibbons(back,false);
s.front=1-s.front;
const {glow,glowContext}=s;
glowContext.clearRect(0,0,glow.width,glow.height);
glowContext.filter=s.glowFilter;
glowContext.drawImage(back.canvas,0,0,glow.width,glow.height);
glowContext.filter='none';
ctx.save();
ctx.drawImage(back.canvas,0,0,w,h);
ctx.globalCompositeOperation='screen';
ctx.fillStyle=s.backdrop;ctx.fillRect(0,0,w,h);
ctx.globalAlpha=.22;ctx.drawImage(glow,0,0,w,h);
ctx.restore();
drawRibbons(p,true);
