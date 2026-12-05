// @putsputs-sharp-canvas
// Psicodélico · túnel cromático — Anéis luminosos em perspectiva e dobras fluidas.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),t=a.time||0,w=p.width,h=p.height,TAU=Math.PI*2;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const rand=(lo=0,hi=1)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const value=i=>strengths.length?strengths[((i%strengths.length)+strengths.length)%strengths.length]:0;
const region=(lo,hi)=>{let sum=0,n=0;bands.forEach((g,i)=>{if(g.low<hi&&g.high>lo){sum+=strengths[i];n++;}});return sum/Math.max(1,n);};
const low=region(25,250),mid=region(250,4000),high=region(4000,22000),loud=Math.max(0,...strengths);
const music=a.music||{},trend=music.trend||0,mouse=a.mouse||{},hit=bands.some(g=>g.enabled&&g.hit);
const wave=u=>{const v=a.waveform||[];return v.length?v[Math.min(v.length-1,Math.floor(clamp(u)*v.length))]||0:0;};
const weather=Math.max(0,Math.sin(t*.11+(a.seed||1337)*.001));
const layer=key=>{
 s.layers??={};let g=s.layers[key];
 if(!g){g=s.layers[key]=p.createGraphics(w,h);g.pixelDensity(a.pixelDensity??1);g.clear();s.dispose=()=>{for(const v of Object.values(s.layers))v.remove();};}
 if(g.width!==w||g.height!==h){const copy=g.get();g.resizeCanvas(w,h);g.image(copy,0,0,w,h);}
 return g;
};
const fresh=()=>{const g=layer('ink');g.clear();g.resetMatrix();g.blendMode(p.BLEND);g.colorMode(p.RGB,255);return g;};
const present=g=>{
 const width=p.canvas.width,height=p.canvas.height,ratio=Math.min(.88,Math.sqrt(2000000/(width*height)));
 const sw=Math.max(1,Math.round(width*ratio)),sh=Math.max(1,Math.round(height*ratio));
 let memory=s.depthHistory;
 if(!memory||memory.width!==sw||memory.height!==sh){
  const canvas=()=>{const c=document.createElement('canvas');c.width=sw;c.height=sh;return c;};
  memory=s.depthHistory={width:sw,height:sh,front:canvas(),back:canvas()};
  const dispose=s.dispose;s.dispose=()=>{memory.front.width=memory.back.width=0;dispose?.();};
 }
 const previous=memory.front,next=memory.back,c=next.getContext('2d');
 c.clearRect(0,0,sw,sh);
 const sink=Math.exp(-dt*.82),fade=Math.exp(-dt/1.05);
 c.globalAlpha=fade;c.drawImage(previous,(sw-sw*sink)/2,(sh-sh*sink)/2,sw*sink,sh*sink);
 c.globalAlpha=.085;c.drawImage(g.canvas,0,0,sw,sh);c.globalAlpha=1;
 memory.front=next;memory.back=previous;
 const ctx=p.drawingContext;ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle='#030309';ctx.fillRect(0,0,width,height);ctx.globalAlpha=.30;ctx.drawImage(next,0,0,width,height);ctx.globalAlpha=1;ctx.drawImage(g.canvas,0,0,width,height);}finally{ctx.restore();}
};
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);


const g=fresh();g.translate(w/2,h/2);g.colorMode(p.HSB,360,100,100,255);g.noFill();
const R=Math.hypot(w,h)*.58,scale=Math.min(w,h)/900;
const energy=clamp(a.rhythm?.energy??loud),onset=clamp(a.rhythm?.onset??(hit?1:0));
const pulse=clamp(energy*.6+onset*.4),flow=t*.045;
const ringCount=33+5*Math.sin(t*.13)+4*energy;
const palette=[194,225,269,307,338,24,48,171];
const contour=k=>{
 const ring=k/33,radius=R*(.045+k*.029);
 const points=[],nearPoints=[];
 for(let j=0;j<240;j++){
  const angle=j/240*TAU,ca=Math.cos(angle),sa=Math.sin(angle);
  const fold=Math.sin(angle*3-flow*2+ring*7)*(.10+low*.055)
   +Math.sin(angle*7+flow*3-ring*11)*(.032+mid*.025);
  const noise=(p.noise(ca*2.4+ring*3.2,sa*2.4+ring*2.1,flow+ring*.8)-.5)*(.11+mid*.04);
  const ripple=Math.sin(angle*13-flow*5+ring*24)*(.008+high*.009);
  const r=radius*(1+fold+noise+ripple);
  points.push([ca*r,sa*r*.85]);if(j<=120)nearPoints.push([ca*r,sa*r*.85]);
 }
 const path=new Path2D(),n=points.length;
 path.moveTo((points[0][0]+points[n-1][0])/2,(points[0][1]+points[n-1][1])/2);
 for(let i=0;i<n;i++){const next=points[(i+1)%n];path.quadraticCurveTo(points[i][0],points[i][1],(points[i][0]+next[0])/2,(points[i][1]+next[1])/2);}
 path.closePath();
 const near=new Path2D();near.moveTo(...nearPoints[0]);
 for(let i=1;i<nearPoints.length-1;i++)near.quadraticCurveTo(...nearPoints[i],(nearPoints[i][0]+nearPoints[i+1][0])/2,(nearPoints[i][1]+nearPoints[i+1][1])/2);
 near.lineTo(...nearPoints[nearPoints.length-1]);
 return {path,near};
};
for(let k=41;k>=0;k--){
 const visible=clamp(ringCount-k,0,1);if(!visible)continue;
 const ring=k/33,v=value(Math.floor(ring*Math.max(1,bands.length)));
 const {path,near}=contour(k);
 const color=palette[Math.floor(ring*palette.length)%palette.length];
 const hue=(color+Math.sin(flow*2+ring*9)*11+360)%360;
 const depth=.25+.75*Math.pow(Math.min(1,k/34),.75);
 const brightness=clamp(.38+v*.38+pulse*.22);
 const surge=(hit?loud:0)*(k%4===0?1:.28);
 const shimmer=Math.pow(.5+.5*Math.cos(k*.68-t*(1.1+low*.63)),5);
 const flare=clamp(v*.45+shimmer*(.13+loud*.65)+surge*.46);
 const wallHeight=(4+23*Math.min(1,k/34)+flare*8)*scale,ctx=g.drawingContext;
 for(let slice=5;slice>=1;slice--){
  g.stroke(hue,86,49-slice*6,visible*depth*(172-slice*17));g.strokeWeight((3.5+v*1.25+flare*1.4)*scale);
  ctx.save();ctx.translate(0,wallHeight*slice/5);ctx.stroke(near);ctx.restore();
 }
 g.stroke(hue,90,45+brightness*48,visible*depth*(45+v*25));g.strokeWeight((7+v*5)*scale);g.drawingContext.stroke(path);
 g.stroke(hue,82,57+brightness*42,visible*depth*(130+v*50));g.strokeWeight((2.2+v*1.6)*scale);g.drawingContext.stroke(path);
 g.stroke((hue+15)%360,28,100,visible*depth*(210+v*45));g.strokeWeight((.8+v*.8)*scale);g.drawingContext.stroke(path);
 g.stroke((hue+23)%360,52,100,visible*depth*flare*178);
 g.strokeWeight((1.2+flare*4.3)*scale);ctx.stroke(near);
}
// Small glints follow the same folds; they appear in phrases, not on every frame.
if(weather>.52){
 for(let i=0;i<42;i++){
  const k=(i*17)%34,phase=i*2.39996+t*(.13+i%3*.025);
  const gate=p.noise(i*.71,t*.16);
  if(gate<.48+(.15-high*.12))continue;
  const ring=k/33,r=R*(.045+k*.029)*(1+Math.sin(phase*3-flow*2+ring*7)*(.10+low*.055));
  const x=Math.cos(phase)*r,y=Math.sin(phase)*r*.85;
  const alpha=(gate-.45)*170*weather;
  g.noStroke();g.fill((palette[Math.floor(ring*8)%8]+22)%360,35,100,alpha*.2);g.circle(x,y,(7+high*10)*scale);
  g.fill(48,12,100,alpha);g.circle(x,y,(1.1+high*2)*scale);
 }
}
present(g);
