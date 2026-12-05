// @putsputs-sharp-canvas
// Psicodélico · plasma líquido — Rios cromáticos com dobras Perlin e profundidade luminosa.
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
const R=Math.hypot(w,h)*.58,scale=Math.max(.8,Math.min(w,h)/900);
const energy=clamp(a.rhythm?.energy??loud),flow=t*.035;
const ringCount=33+5*Math.sin(t*.13)+4*energy;
const smoothPath=(points,closed=true)=>{
 const path=new Path2D(),n=points.length;
 if(closed){path.moveTo((points[0][0]+points[n-1][0])/2,(points[0][1]+points[n-1][1])/2);
  for(let i=0;i<n;i++){const next=points[(i+1)%n];path.quadraticCurveTo(points[i][0],points[i][1],(points[i][0]+next[0])/2,(points[i][1]+next[1])/2);}path.closePath();}
 else{path.moveTo(...points[0]);for(let i=1;i<n-1;i++)path.quadraticCurveTo(...points[i],(points[i][0]+points[i+1][0])/2,(points[i][1]+points[i+1][1])/2);path.lineTo(...points[n-1]);}
 return path;
};
for(let k=41;k>=0;k--){
 const visible=clamp(ringCount-k,0,1);if(!visible)continue;
 const v=value(Math.floor(k/34*Math.max(1,bands.length))),hue=(225+k*7+t*3)%360;
 const depth=.28+.72*Math.pow(Math.min(1,k/34),.7);
 const points=[],shadowPoints=[],nearPoints=[];
 for(let j=0;j<240;j++){
  const angle=j/240*TAU,ca=Math.cos(angle+t*.035),sa=Math.sin(angle+t*.035);
  const noise=(p.noise(Math.cos(angle)*2+k*.1,Math.sin(angle)*2,t*.06)-.5)*(.04+mid*.08);
  const r=R*(.05+k*.029)*(1+Math.sin(angle*3+t*.17)*(.12+low*.14)+noise);
  const x=ca*r,y=sa*r*.85;
  points.push([x,y]);shadowPoints.push([x+2.5*scale,y+4*scale]);
  if(j<=120)nearPoints.push([x,y]);
 }
 const path=smoothPath(points),shadow=smoothPath(shadowPoints),near=smoothPath(nearPoints,false);
 const surge=(hit?loud:0)*(k%4===0?1:.28);
 const shimmer=Math.pow(.5+.5*Math.cos(k*.68-t*(1.1+low*.63)),5);
 const flare=clamp(v*.45+shimmer*(.13+loud*.65)+surge*.46);
 const wallHeight=(4+23*Math.min(1,k/34)+flare*8)*scale,ctx=g.drawingContext;
 for(let slice=5;slice>=1;slice--){
  g.stroke(hue,86,49-slice*6,visible*depth*(172-slice*17));g.strokeWeight((3.5+v*1.25+flare*1.4)*scale);
  ctx.save();ctx.translate(0,wallHeight*slice/5);ctx.stroke(near);ctx.restore();
 }
 g.stroke(hue,90,13,visible*depth*175);g.strokeWeight((3.7+v*1.4)*scale);g.drawingContext.stroke(shadow);
 g.stroke(hue,78,55+v*25,visible*depth*205);g.strokeWeight((3+v*1.7)*scale);g.drawingContext.stroke(path);
 g.stroke(hue,65,88+v*12,visible*depth*255);g.strokeWeight((.9+v*.8)*scale);g.drawingContext.stroke(path);
 g.stroke((hue+8)%360,32,100,visible*depth*(75+v*45));g.strokeWeight((1.5+v*.7)*scale);g.drawingContext.stroke(near);
 g.stroke((hue+23)%360,48,100,visible*depth*flare*180);
 g.strokeWeight((1.2+flare*4.6)*scale);ctx.stroke(near);
 if(weather>.7&&v>.5){const angle=t*.3+k;g.noStroke();g.fill(hue,20,100,visible*depth*120);g.circle(Math.cos(angle)*R*(.1+k*.022),Math.sin(angle)*R*(.1+k*.022)*.85,(1+high*3)*scale);g.noFill();}
}
present(g);
