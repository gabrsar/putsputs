// @putsputs-full-resolution
// Infinity · desenho por frequência — Inspirado no seu Infinity Hand Drawer: uma linha por faixa, centro e tamanho em Perlin, traços acumulados e reversão de sentido.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),t=a.time||0,w=p.width,h=p.height,TAU=Math.PI*2;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const rand=(lo=0,hi=1)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const trend=a.music?.trend??0;
const historyDt=clamp(a.analysisDt??dt,0,.08);
const hw=Math.max(1,Math.ceil(w*.5)),hh=Math.max(1,Math.ceil(h*.5));
if(!s.buffers){
 s.buffers=Array.from({length:2},()=>{
  const layer=p.createGraphics(hw,hh);
  layer.pixelDensity(1);layer.background(0);
  return layer;
 });
 s.front=0;s.dispose=()=>s.buffers.forEach(layer=>layer.remove());
}
const front=s.buffers[s.front],back=s.buffers[1-s.front];
if(s.width!==w||s.height!==h){
 if(s.pens)for(const pen of s.pens)pen.x=null;
 s.live=[];
 s.width=w;s.height=h;
}
// Resize only the destination so the source can be scaled into it once.
if(back.width!==hw||back.height!==hh)back.resizeCanvas(hw,hh);
back.resetMatrix();back.background(0);
const ctx=back.drawingContext;
const bass=strengths[0]??0;
// Move only the previous frame, with a gentler version of the Roto Feedback transform.
ctx.save();
ctx.translate(hw*.5,hh*.5);
ctx.rotate(historyDt*(.022+.030*bass));
ctx.scale(Math.exp(historyDt*.027),Math.exp(historyDt*.043));
ctx.globalAlpha=Math.exp(-historyDt/6);
ctx.drawImage(front.canvas,-hw*.5,-hh*.5,hw,hh);
ctx.restore();
if(!s.pens||s.pens.length!==bands.length)s.pens=bands.map((g,i)=>({phase:i*.03,x:null,y:null,seed:rand(0,1000)}));
const strokes=[];
for(let i=0;i<s.pens.length;i++){
 const pen=s.pens[i],v=strengths[i];if(!bands[i].enabled||v<.018){pen.x=null;continue;}
 const rate=.7+v*2.4+i/Math.max(1,bands.length)*.5;
 pen.phase+=dt*rate;const direction=Math.floor(pen.phase/TAU)%2?-1:1;
 const rx=w*(.26+v*.12+(p.noise(pen.seed+10,t*.08)-.5)*.11),ry=h*(.20+v*.10);
 // O ruído segue movendo a figura toda. A margem disponível acompanha o tamanho do laço.
 const travelX=Math.min(w*.19,Math.max(0,w*.483-rx));
 const travelY=Math.min(h*.18,Math.max(0,h*.483-ry));
 const cx=w*.5+(2*p.noise(pen.seed,t*.055)-1)*travelX;
 const cy=h*.5+(2*p.noise(pen.seed+40,t*.07)-1)*travelY;
 const x=cx+direction*rx*Math.cos(pen.phase),y=cy+direction*ry*Math.sin(pen.phase*2);
 const hue=(185+i/Math.max(1,bands.length)*220+trend*15)%360;
 const connected=pen.x!==null&&Math.hypot(x-pen.x,y-pen.y)<Math.hypot(w,h)*.3;
 const hit=bands[i].hit&&v>.65;
 if(connected||hit)strokes.push({x,y,fromX:pen.x,fromY:pen.y,hue,v,connected,hit});
 pen.x=x;pen.y=y;
}
const drawStrokes=(target,segments,live,opacity)=>{
 target.colorMode(p.HSB,360,100,100,255);
 for(const {x,y,fromX,fromY,hue,v,connected,hit} of segments){
  if(connected){
   target.stroke(hue,66+v*30,live?78+v*22:72,opacity*(live?95+v*140:36+v*90));
   target.strokeWeight(.85+v*1.45);target.line(fromX,fromY,x,y);
  }
  if(hit){
   target.noStroke();target.fill(hue,live?35:72,live?100:72,opacity*(live?160:74));
   target.circle(x,y,2+v*3);
  }
 }
};
// Keep the recent path in place as it fades into the slower moving history.
const liveDuration=.75;
s.historyTime=(s.historyTime??0)+historyDt;
if(strokes.length&&historyDt>0)s.live.push({time:s.historyTime,segments:strokes});
while(s.live.length&&s.historyTime-s.live[0].time>=liveDuration)s.live.shift();
p.push();p.blendMode(p.BLEND);p.background(0);p.imageMode(p.CORNER);
p.noTint();
p.drawingContext.globalAlpha=.42;p.image(back,0,0,w,h);p.drawingContext.globalAlpha=1;
for(const {time,segments} of s.live){
 const fade=1-(s.historyTime-time)/liveDuration;
 drawStrokes(p,segments,true,fade);
}
p.pop();
back.push();back.scale(hw/w,hh/h);drawStrokes(back,strokes,false,1);back.pop();
s.front=1-s.front;
