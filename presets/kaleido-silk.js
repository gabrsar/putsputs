// @element-color 248
// CALEIDOSCÓPIO / seda espectral, simetria e reflexões.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.06)),t=a.time,w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
const silkMode=a.presetParams?.silkMode??0;
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const mid=region(250,4000),high=region(4000,22000);
const audioDt=Math.min(.08,Math.max(0,a.analysisDt??dt));
const targetTension=a.reducedMotion?0:clamp(.68*mid+.32*high);
s.tension=(s.tension??0)+(targetTension-(s.tension??0))*(1-Math.exp(-audioDt/(targetTension>(s.tension??0)?.28:1.1)));
const valueAt=i=>strengths[((i%strengths.length)+strengths.length)%strengths.length]||0;
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);

if(!s.surface){s.surface=p.createGraphics(w,h);s.surface.pixelDensity(Math.max(a.pixelDensity??1,(a.renderScale??1)>.6?Math.min(1.65,Math.sqrt(2000000/(w*h))):1));s.dispose=()=>s.surface.remove();}
const g=s.surface,resized=g.width!==w||g.height!==h;
if(resized)g.resizeCanvas(w,h);
// A newly selected preset gets one still at dt=0. Paint the empty canvas
// once without advancing the animation or depositing more ink on a repaint.
const inkWeight=dt===0&&(resized||s.silkMode!==silkMode)?1:Math.min(1,dt*60);
s.clearDrawing??=()=>s.surface.clear();
if(s.silkMode!==silkMode){g.clear();s.silkMode=silkMode;s.previousSectors=null;}
g.resetMatrix();g.blendMode(p.BLEND);g.colorMode(p.RGB,255);g.background(3,3,12,255*(1-Math.exp(-dt/(a.presetParams?.silkMemory??.36))));window.avsDecayHistory?.(g,dt);
p.background(3,3,12);
g.translate(w/2,h/2);g.rotate(t*[.035,-.07,.105,.022,.042][silkMode]+Math.sin(t*(a.presetParams?.silkSwayPace??.045))*(a.presetParams?.silkSway??.12));
g.colorMode(p.HSB,360,100,100,255);g.blendMode(p.ADD);g.noFill();
const active=bands.reduce((count,band,i)=>count+(band.enabled&&strengths[i]>.14?1:0),0);
s.activeAverage??=active;
s.activeAverage+=(active-s.activeAverage)*(1-Math.exp(-audioDt/2.5));
const desired=4+8*s.activeAverage/Math.max(1,bands.filter(band=>band.enabled).length);
s.sectors??=Math.round(desired);
s.symmetryHold=Math.max(0,(s.symmetryHold??0)-dt);
if(s.symmetryHold===0&&Math.abs(desired-s.sectors)>.69){
 // Let the old fold finish as the next symmetry takes the thread.
 s.previousSectors=s.sectors;
 s.sectors=Math.round(desired);
 s.symmetryHold=1.6;
}
const waveform=a.waveform??[];
// O tecido estica antes de recuperar a abertura.
const aperture=Math.min(w,h)*[.051,.108,.064,.082,.075][silkMode]*(1+.42*s.tension)*(a.presetParams?.silkOpening??1);
const sectorCount=[s.sectors,9,5,12,Math.floor(desired)][silkMode];
const blend=silkMode===4?desired-sectorCount:0;
const pulse=window.avsFoldPulse(a,s,mid);
const drawSectors=(count,weight)=>window.avsNestedKaleido(g,p,{
 ...pulse,silkMode,aperture,elementHue:a.elementHue,
 count,radius:Math.hypot(w,h)*.66,time:t,value:valueAt,
 mids:mid*.55+s.tension*.45,highs:high,silk:true,petals:false,frameAlpha:weight*inkWeight,
 wave:u=>waveform[Math.floor(u*Math.max(0,waveform.length-1))]||0,
});
if(silkMode===0&&s.previousSectors!=null&&s.symmetryHold>1.16&&!a.reducedMotion){
 const u=clamp((1.6-s.symmetryHold)/.44);
 const weight=u*u*(3-2*u);
 if(weight<1)drawSectors(s.previousSectors,1-weight);
 if(weight>0)drawSectors(sectorCount,weight);
}else{
 drawSectors(sectorCount,1-blend);
 if(blend>.01)drawSectors(sectorCount+1,blend);
}
g.blendMode(p.BLEND);g.colorMode(p.RGB,255);

p.blendMode(p.BLEND);p.colorMode(p.RGB,255);p.imageMode(p.CORNER);
const ctx=p.drawingContext;ctx.save();
try{
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(g.canvas,0,0,w,h);
  const halo=a.presetParams?.silkHalo??.31;
  if(halo>0){
    ctx.globalCompositeOperation='lighter';
    ctx.filter='blur(3px)';
    ctx.globalAlpha=halo;
    ctx.drawImage(g.canvas,0,0,w,h);
  }
}finally{ctx.restore();}
