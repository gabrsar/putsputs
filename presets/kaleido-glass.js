// @element-color 202
// CALEIDOSCÓPIO / vitral de polígonos, cada faixa vira uma peça.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.06)),t=a.time,w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
const loud=strengths.length?Math.max(...strengths):0;
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const low=region(25,250);
const model=a.presetParams?.model??0;
const high=region(4000,22000);
const audioDt=Math.min(.08,Math.max(0,a.analysisDt??dt));
const onset=clamp(a.rhythm?.onset??0);
// Keep the direction and strength of a reflection until it clears the glass.
// Treble-led attacks travel inward, the bass sends light back to the rim.
const spacing=a.presetParams?.glassGlintSpacing??.028;
const duration=a.presetParams?.glassGlintDuration??.24;
s.glints??=[];
s.glintAge=(s.glintAge??2)+audioDt;
for(const front of s.glints)front.age+=audioDt;
while(s.glints.length&&s.glints[0].age>=15*spacing+duration)s.glints.shift();
if(a.reducedMotion)s.glints.length=0;
else if(audioDt>0&&onset>.28&&(s.previousOnset??0)<=.28&&s.glintAge>.45){
 s.glintAge=0;
 if(s.glints.length>=2)s.glints.shift();
 s.glints.push({age:0,strength:onset,inward:high>low+.12});
}
s.previousOnset=onset;
const glints=s.ringLight??=new Float32Array(16);
glints.fill(0);
for(const front of s.glints)for(let ring=0;ring<16;ring++){
 const phase=clamp((front.age-(front.inward?15-ring:ring)*spacing)/duration);
 glints[ring]=Math.max(glints[ring],front.strength*4*phase*(1-phase));
}
s.haze=(s.haze??high)+(high-(s.haze??high))*(1-Math.exp(-audioDt/1.1));
const valueAt=i=>strengths[((i%strengths.length)+strengths.length)%strengths.length]||0;
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);

if(!s.surface){s.surface=p.createGraphics(w,h);s.surface.pixelDensity(Math.max(a.pixelDensity??1,(a.renderScale??1)>.6?Math.min(1.65,Math.sqrt(2000000/(w*h))):1));s.dispose=()=>s.surface.remove();}
const g=s.surface,resized=g.width!==w||g.height!==h;
if(resized)g.resizeCanvas(w,h);
// A newly selected preset gets one still at dt=0. Paint the empty canvas
// once without advancing the animation or depositing more ink on a repaint.
const inkWeight=dt===0&&(resized||s.model!==model)?1:Math.min(1,dt*60);
const fog=(model&4)?1:.16+.37*s.haze;
if(s.model!==model){g.clear();s.model=model;}
g.resetMatrix();g.colorMode(p.RGB,255);g.background(3,3,12,255*(1-Math.exp(-dt/((.72+.63*fog)*(a.presetParams?.glassMemory??1)))));window.avsDecayHistory?.(g,dt);
if(((model&4)!==0)){
  const history=g.drawingContext;
  history.save();
  try{
    history.globalAlpha=Math.min(.25,dt*10.)*fog;
    history.filter='blur(2.5px)';
    history.drawImage(g.canvas,0,0,w,h);
  }finally{history.restore();}
}
p.background(3,3,12);
g.translate(w/2,h/2);g.rotate(t*(a.presetParams?.glassBaseSpin??.012)+Math.sin(t*.045)*.25*(a.presetParams?.glassSpin??1));
g.colorMode(p.HSB,360,100,100,255);g.noStroke();
const motion=4.+8.*clamp(.5+.34*Math.sin(t*.42)+low*.16);
const lowCount=((model&1)!==0)?Math.floor(motion):10;
const mixCount=((model&1)!==0)?motion-lowCount:0,R=Math.hypot(w,h)*.53;
function renderSectors(sectors,weight){
 const step=Math.PI*2/sectors;
 for(let sector=0;sector<sectors;sector++){
  g.push();g.rotate(sector*step);
  for(const mirror of [-1,1]){
    g.push();g.scale(1,mirror);
    for(let cell=0;cell<16;cell++){
      // Mantém os gomos centrais conectados quando a primeira faixa está baixa.
      const value=cell===0?Math.max(valueAt(0),loud*.52):valueAt(cell*3);
      if(value<.01)continue;
      const ring=((model&2)!==0)&&mirror<0?15-cell:cell;
      const inner=R*(ring/18),outer=inner+R/20*(.4+value);
      const glint=glints[ring];
      const angle=step*(.12+.10*Math.sin(t*.22+cell*.5)-.038*glint);
      const a1=angle,a2=step*.47;
      g.fill(a.elementHue?.(cell,cell===3)??(cell*21+t*4+(((model&2)!==0)&&mirror<0?62:0))%360,70+value*25-16*glint,45+value*55+glint*13,value*(112+24*glint)*inkWeight*weight);
      g.quad(Math.cos(a1)*inner,Math.sin(a1)*inner,
        Math.cos(a2)*inner,Math.sin(a2)*inner,
        Math.cos(a2)*outer,Math.sin(a2)*outer,
        Math.cos(a1)*outer,Math.sin(a1)*outer);
    }
    g.pop();
  }
  g.pop();
 }
}
renderSectors(lowCount,1-mixCount);
if(mixCount>.01)renderSectors(lowCount+1,mixCount);
g.colorMode(p.RGB,255);

p.blendMode(p.BLEND);p.colorMode(p.RGB,255);p.imageMode(p.CORNER);
const ctx=p.drawingContext;ctx.save();
try{
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(g.canvas,0,0,w,h);
  const halo=a.presetParams?.glassHalo??.68;
  if(halo>0){
    ctx.globalCompositeOperation='lighter';
    ctx.filter='blur(7px)';
    ctx.globalAlpha=halo;
    ctx.drawImage(g.canvas,0,0,w,h);
  }
}finally{ctx.restore();}
