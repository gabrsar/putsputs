// @putsputs-full-resolution
// @element-color 327
// Polar · rosas luminosas — Rosas harmônicas com nervuras, bloom, centelhas e respiração musical. Detalhes surgem e somem com as frases.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.08)),t=a.time||0,w=p.width,h=p.height,TAU=Math.PI*2;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const rand=(lo=0,hi=1)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const strengths=bands.map(g=>g.enabled?clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55):0);
const value=i=>strengths.length?strengths[((i%strengths.length)+strengths.length)%strengths.length]:0;
const region=(lo,hi)=>{let sum=0,n=0;bands.forEach((g,i)=>{if(g.low<hi&&g.high>lo){sum+=strengths[i];n++;}});return sum/Math.max(1,n);};
const low=region(25,250),mid=region(250,4000),high=region(4000,22000),loud=Math.max(0,...strengths);
const hit=bands.some(g=>g.enabled&&g.hit);
const audioDt=Math.min(.08,Math.max(0,a.analysisDt??dt));
const target=clamp(a.rhythm?.energy??a.music?.energy??loud);
s.saturation=(s.saturation??0)+(target-(s.saturation??0))*(1-Math.exp(-audioDt/1.05));
const wave=u=>{const v=a.waveform||[],at=clamp(u)*Math.max(0,v.length-1),i=Math.floor(at);return (v[i]||0)*(1-at+i)+(v[i+1]||0)*(at-i);};
// Taper only the ends of the waveform where the closed contour joins.
const closedWave=u=>{
 const f=Math.min(1,Math.min(u,1-u)*18);
 return wave(u)*f*f*(3-2*f);
};
const model=a.presetParams?.model??0;
const clean=((model&1)!==0),spiral=((model&2)!==0),short=((model&4)!==0);
const memory=(short?1.65:8)*(a.presetParams?.roseMemory??1);
const weather=Math.max(0,Math.sin(t*.11+(a.seed||1337)*.001));
const layer=key=>{
 s.layers??={};let g=s.layers[key];
 if(!g){g=s.layers[key]=p.createGraphics(w,h);g.pixelDensity(a.pixelDensity??1);g.clear();s.dispose=()=>{for(const v of Object.values(s.layers))v.remove();};}
 if(g.width!==w||g.height!==h){const copy=g.get();g.resizeCanvas(w,h);g.image(copy,0,0,w,h);}
 return g;
};
const fresh=()=>{const g=layer('ink');g.clear();g.resetMatrix();g.blendMode(p.BLEND);g.colorMode(p.RGB,255);return g;};
const present=(g,ttl=.7,bloom=4)=>window.avsCompositeFeedback(p,a,s,g,ttl,bloom,dt,1,null,true);
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);


const g=fresh();g.translate(w/2,h/2);g.rotate(t*(a.presetParams?.roseBaseSpin??.035)+Math.sin(t*(a.presetParams?.roseSwayPace??.13))*mid*.15);g.colorMode(p.HSB,360,100,100,255);g.noFill();
const R=Math.hypot(w,h)*(a.presetParams?.roseScale??.62);
const sampleBand=u=>{
 const at=u*bands.length,left=Math.floor(at),f=at-left;
 return value(left)*(1-f)+value(left+1)*f;
};
if(s.roseModel!==model||t<s.lastRing){s.roseModel=model;s.rings=[];s.sparks=[];s.lastRing=-1;}
s.roseSerial??=0;
if(!clean&&!spiral&&t-s.lastRing>(short?.115:.16)){
 s.lastRing=t;
 const profile=Array.from({length:256},(_,i)=>{
  const u=i/256,angle=u*TAU;
  return 1+Math.cos(angle*5+t*.22)*(.12+low*.16)+Math.sin(angle*9-t*.13)*high*.09
      +sampleBand(u)*.12+closedWave(u)*.045;
 });
 // Flowers drawn in a quiet phrase dry sooner than well-pigmented ones.
 const ringId=s.roseSerial++;
 s.rings.push({born:t,profile,hue:a.elementHue?.(ringId)??(180+t*11)%360,power:loud,wetness:s.saturation});
}
while(s.rings.length&&t-s.rings[0].born>memory)s.rings.shift();
for(const ring of s.rings){
 const age=(t-ring.born)/memory,radius=R*(.05+age*(short?.67:1.31));
 const wetness=ring.wetness??.5;
 const fade=Math.sin(Math.PI*age*.80)*(1-age)**(short?1:1.65-.98*wetness);
 const twist=age*.53;
 g.stroke(ring.hue,79,86,fade*(63+ring.power*120));g.strokeWeight(.65+fade);
 g.beginShape();
 for(let i=0;i<ring.profile.length;i++){
  const angle=i/ring.profile.length*TAU+twist,r=radius*ring.profile[i];
  g.vertex(Math.cos(angle)*r,Math.sin(angle)*r*.89+age*h*(a.presetParams?.roseHistoryShift??.075));
 }
 g.endShape(p.CLOSE);
}
// Closed flowers share the same angular relief across all live rings.
// Preserve the original order of strokes, including the waveform at the seam.
const samples=model===0?720:384;
if(!spiral){
 const profile=s.liveProfile??=new Float64Array(721*4);
 for(let j=0;j<=samples;j++){
  const u=j/samples,angle=u*TAU,k=j*4;
  profile[k]=Math.cos(angle);profile[k+1]=Math.sin(angle);
  profile[k+2]=1+Math.cos(angle*5+t*.20)*(.12+low*.20)+Math.sin(angle*9-t*.12)*high*.10+sampleBand(u)*.18;
  profile[k+3]=closedWave(u)*R*(clean?.019:.06);
 }
}
for(let layerIndex=0;layerIndex<(clean?7:spiral?3:short?10:18);layerIndex++){
 const v=value(layerIndex*3),radius=R*(.035+layerIndex*(clean?.106:.056)),hue=a.elementHue?.(-1-layerIndex)??(175+layerIndex*10+t*.7)%360;
 const pigment=.87+.26*Math.sin(layerIndex*.58+t*.8)*s.saturation;
 g.stroke(hue,55,65+v*35,44+v*140);g.strokeWeight((layerIndex%4===0?1.5:.6)*pigment);g.beginShape();
 if(spiral){
  for(let j=0;j<=samples;j++){
   const u=j/samples,angle=u*TAU*3.5+layerIndex*TAU/3;
   const r=R*(.026+u*.91)*(1+Math.cos(angle*5+t*.20)*(.12+low*.20)+Math.sin(angle*9-t*.12)*high*.10+sampleBand(u)*.18)
     +wave(u)*R*(clean?.019:.06);
   g.vertex(Math.cos(angle)*r,Math.sin(angle)*r*.86);
  }
 }else{
  const profile=s.liveProfile;
  for(let j=0;j<=samples;j++){
   const k=j*4,r=radius*profile[k+2]+profile[k+3];
   g.vertex(profile[k]*r,profile[k+1]*r*.86);
  }
 }
 if(spiral)g.endShape();else g.endShape(p.CLOSE);
}
// A band releases droplets from its own live contour, in local coordinates.
if(!model&&hit&&!a.reducedMotion){
 for(let i=0;i<bands.length&&s.sparks.length<96;i++){
  if(!bands[i].enabled||!bands[i].hit||s.previousHits?.[i])continue;
  const u=i/bands.length,angle=u*TAU;
  const shape=1+Math.cos(angle*5+t*.20)*(.12+low*.20)+Math.sin(angle*9-t*.12)*high*.10+strengths[i]*.18;
  for(let j=0;j<3;j++){
   const layer=2+j*2;
   s.sparks.push({angle,r:(.035+layer*.056)*shape+closedWave(u)*.06,
    speed:rand(.05,.17),age:0,hue:a.elementHue?.(i,true)??(175+layer*10+t*.7)%360});
  }
 }
}
s.previousHits=bands.map(g=>g.enabled&&g.hit);
g.noStroke();
for(const spark of s.sparks){
 spark.r+=spark.speed*dt;spark.angle+=dt*(.12+high*.4);spark.age+=dt;
 g.fill(spark.hue,35,100,clamp(1-spark.age/2)*200);
 g.circle(Math.cos(spark.angle)*spark.r*R,Math.sin(spark.angle)*spark.r*R*.86,1.5+high*2);
}
s.sparks=s.sparks.filter(v=>v.age<2);
present(g,clean?.07:spiral?.38:short?.20:.7+weather*1.2,clean?1.2:short?2.5:5+high*4);
