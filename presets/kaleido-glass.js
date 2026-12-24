// @element-color 202
// CALEIDOSCÓPIO / vitral de polígonos, cada faixa vira uma peça.
/* global p, a, s */
const dt=Math.min(a.dt||1/60,.06),t=a.time,w=p.width,h=p.height;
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
s.glintAge=(s.glintAge??2)+audioDt;
if(onset>.28&&(s.previousOnset??0)<=.28&&s.glintAge>.45){
  s.glintAge=0;s.glintStrength=onset;
}
s.previousOnset=onset;
s.haze=(s.haze??high)+(high-(s.haze??high))*(1-Math.exp(-audioDt/1.1));
const valueAt=i=>strengths[((i%strengths.length)+strengths.length)%strengths.length]||0;
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);

if(!s.surface){s.surface=p.createGraphics(w,h);s.surface.pixelDensity(Math.max(a.pixelDensity??1,(a.renderScale??1)>.6?Math.min(1.65,Math.sqrt(2000000/(w*h))):1));s.dispose=()=>s.surface.remove();}
const g=s.surface;if(g.width!==w||g.height!==h)g.resizeCanvas(w,h);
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
g.translate(w/2,h/2);g.rotate(t*.012+Math.sin(t*.045)*.25*(a.presetParams?.glassSpin??1));
g.colorMode(p.HSB,360,100,100,255);g.noStroke();
const motion=4.+8.*clamp(.5+.34*Math.sin(t*.42)+low*.16);
const lowCount=((model&1)!==0)?Math.floor(motion):10;
const mixCount=((model&1)!==0)?motion-lowCount:0,R=Math.hypot(w,h)*.53;
function renderSectors(sectors,weight){
 const step=Math.PI*2/sectors;
 // Batch all rotated copies of a pane into three fills per band.
 const ctx=g.drawingContext;
 for(const mirror of [-1,1]){
    for(let cell=0;cell<16;cell++){
      // Mantém os gomos centrais conectados quando a primeira faixa está baixa.
      const value=cell===0?Math.max(valueAt(0),loud*.52):valueAt(cell*3);
      if(value<.01)continue;
      const ring=((model&2)!==0)&&mirror<0?15-cell:cell;
      const inner=R*(ring/18),outer=inner+R/18*.965;
      const neighbour=cell<15?valueAt((cell+1)*3):0;
      // A reflexão atravessa as peças do centro para a borda.
      const arrival=s.glintAge-ring*.028,phase=clamp(arrival/.24);
      const glint=(a.reducedMotion?0:s.glintStrength??0)*4*phase*(1-phase);
      const angle=step*(.12+.10*Math.sin(t*.22+cell*.5)-.038*glint);
      const a1=angle,a2=step*.47;
      const hue=a.elementHue?.(cell,cell===3)??(cell*21+t*4+(((model&2)!==0)&&mirror<0?62:0))%360;
      const alpha=value*Math.min(1,dt*60)*weight;
      const edge=ring===cell?outer:inner;
      const inset=edge+(ring===cell?-1:1)*R*(.002+.004*neighbour);
      const face=new Path2D(),bevel=new Path2D(),shadow=new Path2D();
      for(let sector=0;sector<sectors;sector++){
        const a=sector*step+mirror*a1,b=sector*step+mirror*a2;
        const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
        face.moveTo(ca*inner,sa*inner);face.lineTo(cb*inner,sb*inner);
        face.lineTo(cb*outer,sb*outer);face.lineTo(ca*outer,sa*outer);face.closePath();
        bevel.moveTo(ca*edge,sa*edge);bevel.lineTo(cb*edge,sb*edge);
        bevel.lineTo(cb*inset,sb*inset);bevel.lineTo(ca*inset,sa*inset);bevel.closePath();
        shadow.moveTo(ca*inner,sa*inner);shadow.lineTo(cb*inner,sb*inner);
        shadow.lineTo(ca*outer,sa*outer);shadow.closePath();
      }
      g.fill(hue,74+value*21,38+value*52,alpha*104);ctx.fill(face);
      g.fill((hue+neighbour*16)%360,48-28*high,100,alpha*(38+110*neighbour+74*glint));ctx.fill(bevel);
      g.fill(hue,88,22,alpha*47);ctx.fill(shadow);
    }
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
  ctx.globalCompositeOperation='lighter';
  ctx.filter='blur(7px)';
  ctx.globalAlpha=(a.presetParams?.glassHalo??.38);
  ctx.drawImage(g.canvas,0,0,w,h);
}finally{ctx.restore();}
