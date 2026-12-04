// AVS OSCILLOSCOPE STAR / releitura de superscope com simetria.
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


if(!s.ink){
 s.ink=p.createGraphics(w,h);s.ink.pixelDensity(a.pixelDensity??1);
 s.dispose=()=>s.ink.remove();
}
const g=s.ink;
if(g.width!==w||g.height!==h)g.resizeCanvas(w,h);
g.clear();g.resetMatrix();
g.translate(w/2,h/2);g.rotate(Math.sin(t*.29)*.17);
g.noFill();g.colorMode(p.HSB,360,100,100,255);
const R=Math.min(w,h)*.68,waveform=a.waveform||[],n=waveform.length;
for(let strand=0;strand<4;strand++){
 const energy=region(25,4000);if(energy<.01)continue;
 g.stroke((190+strand*38+t*2)%360,strand?75:39,100,energy*(strand?110:235));g.strokeWeight(strand?.95:1.65);g.beginShape();
 for(let j=0;j<=360;j++){
  const theta=j/360*Math.PI*2,u=j/360,v=u<=.5?u*2:2-u*2;
  const wave=waveform[Math.min(n-1,Math.floor(v*(n-1)))]||0;
  const radius=R*(.42+.16*Math.cos(theta*6+t*.06)+wave*(.6+high*.3)+strand*.045);
  g.vertex(Math.cos(theta)*radius,Math.sin(theta)*radius);
 }
 g.endShape(p.CLOSE);
}
p.colorMode(p.RGB,255);
window.avsCompositeFeedback(p,a,s,g,.70,9,dt,.35);
const ctx=p.drawingContext;
ctx.save();
ctx.globalCompositeOperation='screen';
const radius=Math.min(w,h)*.72;
const backdrop=ctx.createRadialGradient(w*.5,h*.52,0,w*.5,h*.52,radius);
backdrop.addColorStop(0,'#161536');backdrop.addColorStop(.46,'#0d1c34');backdrop.addColorStop(1,'#02030a');
ctx.fillStyle=backdrop;ctx.fillRect(0,0,w,h);
ctx.strokeStyle='#4a699817';ctx.lineWidth=1;
for(const fraction of [.22,.39,.57]){
 ctx.beginPath();ctx.arc(w*.5,h*.52,radius*fraction,0,Math.PI*2);ctx.stroke();
}
ctx.restore();
