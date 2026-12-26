// @putsputs-full-resolution
// @element-color 326
// Infinity · desenho por frequência — Inspirado no seu Infinity Hand Drawer: uma linha por faixa, centro e tamanho em Perlin, traços acumulados e reversão de sentido.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),t=a.time||0,w=p.width,h=p.height,TAU=Math.PI*2;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const rand=(lo=0,hi=1)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const trend=a.music?.trend??0,model=a.presetParams?.model??0;
const historyDt=clamp(a.analysisDt??dt,0,.08);
const hw=Math.max(1,Math.ceil(w*.5)),hh=Math.max(1,Math.ceil(h*.5));
if(!s.buffers){
 s.buffers=Array.from({length:2},()=>{
  const layer=p.createGraphics(hw,hh);
  layer.pixelDensity(1);layer.background(0);
  return layer;
 });
 s.front=0;s.dispose=()=>s.buffers.forEach(layer=>layer.remove());
 s.clearDrawing=()=>{
  s.live=[];
  for(const pen of s.pens??[])pen.x=null;
  for(const layer of s.buffers){layer.resetMatrix();layer.background(0);}
 };
}
const front=s.buffers[s.front],back=s.buffers[1-s.front];
if(s.model!==model){
 s.model=model;s.pens=null;s.clearDrawing();
}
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
ctx.rotate(historyDt*(a.presetParams?.historySpin??1)*(.022+.030*bass));
ctx.scale(Math.exp(historyDt*(a.presetParams?.ribbonHorizontalSpread??.027)),Math.exp(historyDt*(a.presetParams?.ribbonVerticalSpread??.043)));
ctx.globalAlpha=Math.exp(-historyDt/(a.presetParams?.ribbonMemory??6));
ctx.drawImage(front.canvas,-hw*.5,-hh*.5,hw,hh);
ctx.restore();
if(!s.pens||s.pens.length!==bands.length)s.pens=bands.map((g,i)=>({phase:i*.03,x:null,y:null,seed:rand(0,1000)}));
const strokes=[];
s.strokeSerial??=0;
const maxJumpSquared=(w*w+h*h)*.09;
p.push();
p.colorMode(p.HSB,360,100,100,255);
const color=(hue,saturation,brightness)=>p.color(hue,saturation,brightness).toString('#rrggbb');
for(let i=0;i<s.pens.length;i++){
 const pen=s.pens[i],v=strengths[i];if(!bands[i].enabled||v<.018){pen.x=null;pen.strokeId=null;pen.hit=false;pen.pressure=0;continue;}
 const hit=Boolean(bands[i].hit);
 const accent=hit&&!pen.hit&&!a.reducedMotion?v:0;
 pen.hit=hit;
 pen.pressure=Math.max(accent,(pen.pressure??0)*Math.exp(-historyDt/.34));
 const rate=.7+v*2.4+i/Math.max(1,bands.length)*.5;
 pen.phase+=dt*rate;
 const rx=w*(.26+v*.12+(p.noise(pen.seed+10,t*.08)-.5)*.11),ry=h*(.20+v*.10);
 // O ruído segue movendo a figura toda. A margem disponível acompanha o tamanho do laço.
 const travelX=Math.min(w*.19,Math.max(0,w*.483-rx));
 const travelY=Math.min(h*.18,Math.max(0,h*.483-ry));
 const cx=w*.5+(2*p.noise(pen.seed,t*.055)-1)*travelX;
 const cy=h*.5+(2*p.noise(pen.seed+40,t*.07)-1)*travelY;
 const theta=pen.phase;
 // Reverse along the same curve. Ease the turn so the pen never jumps
 // from one lobe to the other at the end of a revolution.
 const arc=TAU-Math.abs(theta%(2*TAU)-TAU);
 const end=Math.min(arc,TAU-arc),u=Math.min(1,end/.42);
 const eased=end*u*(2-u);
 const travel=arc>Math.PI?TAU-eased:eased;
 let x=cx+rx*Math.cos(travel),y=cy+ry*Math.sin(travel*2);
 if(model===1){
  const phase=theta+i*.078,petal=.45+.55*Math.cos(5.*phase+t*.24);
  x=w*.5+rx*1.44*petal*Math.cos(phase);
  y=h*.5+ry*1.71*petal*Math.sin(phase);
 }else if(model===2){
  const at=theta/(Math.PI*2),u=at-Math.floor(at);
  x=w*(.06+.88*(Math.floor(at)%2?1-u:u));
  y=h*.5+ry*.91*Math.sin(3.*theta+i*.24+t*.19);
 }

 const dx=x-pen.x,dy=y-pen.y;
 const connected=pen.x!==null&&dx*dx+dy*dy<maxJumpSquared;
 if(!connected||pen.strokeId==null)pen.strokeId=s.strokeSerial++;
 const hue=a.elementHue?.(pen.strokeId)??(185+i/Math.max(1,bands.length)*220+trend*15)%360;
 if(connected){
  // A slower hand leaves more ink per unit of travel.
  const pace=Math.hypot(dx,dy)/Math.max(1,Math.min(w,h)*dt);
  const deposit=.76+.30/(1+pace*2)+pen.pressure*.38;
  const path=new Path2D();
  path.moveTo(pen.x,pen.y);path.lineTo(x,y);
  strokes.push({path,width:(.85+v*1.45)*deposit,
   live:color(hue,66+v*30,78+v*22),liveAlpha:(95+v*140)/255,
   trail:color(hue,66+v*30,72),trailAlpha:(36+v*90)/255});
 }
 if(accent>.65){
  const path=new Path2D();
  path.arc(x,y,1+v*1.5,0,TAU);
  strokes.push({path,live:color(hue,35,100),liveAlpha:160/255,
   trail:color(hue,72,72),trailAlpha:74/255});
 }
 pen.x=x;pen.y=y;
}
p.pop();
// Paths and styles are created once. Redrawing the live trail only changes its opacity.
function drawStrokes(context,segments,live,opacity){
 for(const {path,width,live:liveColor,liveAlpha,trail,trailAlpha} of segments){
  const paint=live?liveColor:trail;
  context.globalAlpha=opacity*(live?liveAlpha:trailAlpha);
  if(width){
   context.lineWidth=width;context.strokeStyle=paint;context.stroke(path);
  }else{
   context.fillStyle=paint;context.fill(path);
  }
 }
}
// Keep the recent path in place as it fades into the slower moving history.
const liveDuration=.75;
s.historyTime=(s.historyTime??0)+historyDt;
if(strokes.length&&historyDt>0)s.live.push({time:s.historyTime,segments:strokes});
while(s.live.length&&s.historyTime-s.live[0].time>=liveDuration)s.live.shift();
p.push();p.blendMode(p.BLEND);p.background(0);p.imageMode(p.CORNER);
p.noTint();
const out=p.drawingContext;
out.save();
out.globalAlpha=.42;p.image(back,0,0,w,h);
out.lineCap='round';
for(const {time,segments} of s.live){
 const fade=1-(s.historyTime-time)/liveDuration;
 drawStrokes(out,segments,true,fade);
}
out.restore();
p.pop();
ctx.save();
ctx.scale(hw/w,hh/h);ctx.lineCap='round';
drawStrokes(ctx,strokes,false,1);
ctx.restore();
s.front=1-s.front;
