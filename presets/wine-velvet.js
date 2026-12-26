// VELUDO / lounge vinho: bordô profundo, luz de vela e ouro envelhecido.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.06)),w=p.width,h=p.height;
const analysisDt=Math.max(0,Math.min(a.analysisDt??dt,.1));
const model=a.presetParams?.model??0;
const counterflow=((model&1)!==0),loops=((model&2)!==0);
const response=(a.presetParams?.velvetResponse??0.1);
const original=1-response;
const clamp=v=>Math.max(0,Math.min(1,v));
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const strengths=bands.map(g=>g.enabled?(a.visualLevel?.(g.db??-120)??clamp(((g.db??-120)+80)/55)):0);
const average=(lo,hi)=>{
 let sum=0,count=0;
 for(let i=0;i<bands.length;i++){
  if(bands[i].low>=hi||bands[i].high<=lo)continue;
  sum+=strengths[i];count++;
 }
 return sum/Math.max(1,count);
};
const region=(lo,hi)=>{
 let body=0,accent=0;
 for(let i=0;i<bands.length;i++){
  const g=bands[i];
  if(!g.enabled||g.low>=hi||g.high<=lo)continue;
  const level=clamp(g.level??g.energy??0);
  body=Math.max(body,(level+strengths[i])*.5);
  const attack=clamp(((g.attack??0)-.24)/.76);
  accent=Math.max(accent,(g.hit?Math.max(.68,attack):attack*.66)*Math.min(1,3*level));
 }
 return {body,accent};
};
const lows=region(25,220),mids=region(220,3500),highs=region(3500,12000);
const envelope=(current,target,attack,release)=>current+(target-current)*-Math.expm1(-analysisDt/(target>current?attack:release));
const onset=clamp((a.rhythm?.onset??0)*3);
s.kick=Math.max(lows.accent,s.kick??0)*Math.exp(-analysisDt/.17);
s.accent=Math.max(mids.accent,highs.accent*.75,onset,s.accent??0)*Math.exp(-analysisDt/.095);
s.bass=envelope(s.bass??0,lows.body,.035,.23);
s.mid=envelope(s.mid??0,mids.body,.055,.25);
s.treble=envelope(s.treble??0,highs.body,.025,.16);
const kick=s.kick*response,accent=s.accent*response,treble=s.treble*response;
const rand=(lo=0,hi=1)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
s.phase??=rand(0,5);
// Desenha os fios em mais pixels e reduz a imagem com filtragem no palco.
const scale=(a.renderScale??1)<=.6?1:Math.min(1.7,Math.sqrt(3600000/(w*h)));
const rw=Math.max(1,Math.round(w*scale)),rh=Math.max(1,Math.round(h*scale));
if(!s.ribbon){
 s.ribbon=p.createGraphics(rw,rh);
 s.ribbon.pixelDensity(1);
 s.dispose=()=>s.ribbon.remove();
}
const g=s.ribbon;
if(g.width!==rw||g.height!==rh)g.resizeCanvas(rw,rh);
if(s.ribbonModel!==model){
 if(s.ribbonModel!==undefined)g.clear();
 s.ribbonModel=model;
}
// Keep the feedback cadence at 60 Hz even when the stage draws more often.
s.paintTime=(s.paintTime??0)+dt;
const paintDt=Math.floor((s.paintTime+1e-7)*60)/60;
if(paintDt>0){
 s.paintTime=Math.max(0,s.paintTime-paintDt);
 const ink=alpha=>255*(1-Math.pow(1-alpha/255,paintDt*60));
 const ease=1-Math.exp(-paintDt/.24);
 const low=average(25,250),mid=average(250,4000);
 s.baseBass??=low;
 s.baseMid??=mid;
 s.baseBass+=(low-s.baseBass)*ease;
 s.baseMid+=(mid-s.baseMid)*ease;
 s.energy??=Array(11).fill(0);
 s.phase+=paintDt*((a.presetParams?.velvetTempo??0.19)+original*s.baseBass*.09+response*(s.bass*.58+s.mid*.33)+kick*1.7+(counterflow?s.mid*.21:0));

 g.blendMode(p.BLEND);g.colorMode(p.RGB,255);
 g.background(13,3,5,255*(1-Math.exp(-paintDt/(.20-kick*.12))));window.avsDecayHistory?.(g,paintDt);
 g.resetMatrix();g.scale(rw/w,rh/h);g.noFill();
 const ribbon=g.drawingContext,ripplePhase=s.phase*2.2;
 // A long swell travels through the stacked cloth while the accents stay local.
 const drape=a.reducedMotion?.24:1;
 const billow=(.5+.5*Math.sin(s.phase*.64))**2*drape;
 for(let layer=0;layer<11;layer++){
  const depth=layer/10,glow=.5+.5*Math.sin(s.phase*.55+layer*.53);
  const target=strengths[Math.floor(layer/11*strengths.length)]??0;
  const baseEnergy=(s.energy[layer]+=(target-s.energy[layer])*ease)*original;
  const energy=(s.mid*(1-depth)+s.bass*depth)*response;
  const red=122+layer*7+glow*12,green=14+layer*3+glow*4,blue=32+layer*3+glow*4;
  const direction=counterflow&&layer%2?-1:1;
  const layerPhase=s.phase*direction;
  const shine=.5+.43*Math.sin(layerPhase*.66-layer*.21+accent*.8);
  const reflection=ribbon.createLinearGradient(0,0,w,0);
  reflection.addColorStop(0,`rgba(${red},${green},${blue},.32)`);
  reflection.addColorStop(Math.max(0,shine-.24),`rgba(${red},${green},${blue},.38)`);
  reflection.addColorStop(shine,`rgba(255,${95+layer*6+accent*52},${104+layer*4+accent*24},${ink(Math.min(255,138+baseEnergy*90+energy*78+kick*55+accent*45))/255})`);
  reflection.addColorStop(Math.min(1,shine+.24),'rgba(124,23,63,.38)');
  reflection.addColorStop(1,'rgba(124,23,63,.32)');
  const sweepSize=.073+baseEnergy*.04+energy*.056+kick*.095
   +billow*(.012+.028*s.bass)*(.55+.45*depth);
  const foldSize=(a.presetParams?.velvetFolds??1)*(.017+baseEnergy*.012+response*s.mid*.044+accent*.030)*(.4+depth*.6)*(1+.13*billow*s.mid);
  const rippleSize=kick*(.026+depth*.034)*(1+.32*billow);
  const path=new Path2D();
  for(let j=0;j<=100;j++){
   const u=j/100,x=u*w,center=Math.sin(Math.PI*u);
   const sweep=Math.sin(u*5+layerPhase+layer*.18);
   const fold=Math.sin(u*(a.presetParams?.velvetFoldFrequency??11)-layerPhase*.72+layer*.37)*center;
   const ripple=Math.sin(u*13-ripplePhase*direction-layer*.36)*center;
   let px=x,py=h*(.25+layer*.045+sweep*sweepSize+fold*foldSize+ripple*rippleSize);
   if(loops){
    const angle=u*Math.PI*2;
    const waist=1+Math.cos(angle*2-layerPhase)*(.18+s.mid*.19);
    const bend=Math.sin(angle*3+layerPhase*.82-layer*.15);
    px=w*(.5+Math.cos(angle)*waist*(.15+depth*.195+s.bass*.04));
    py=h*(.5+Math.sin(angle)*(.065+depth*.205)+.051*bend+Math.cos(angle)*.085);
   }
   if(j===0)path.moveTo(px,py);
   else path.lineTo(px,py);
  }
  if(loops)path.closePath();
  ribbon.save();
  ribbon.strokeStyle=reflection;
  ribbon.lineWidth=1.3+baseEnergy*.85+energy*1.4+kick*1.3;
  ribbon.stroke(path);
  ribbon.translate(0,-h*(.003+baseEnergy*.002+energy*.003));
  const edge=(7*original+baseEnergy*12)*(.65+glow*.35)+7*response+energy*17+treble*36+accent*44;
  ribbon.strokeStyle=`rgba(${192+layer*4},${48+layer*3+accent*39},${59+layer*2},${ink(edge)/255})`;
  ribbon.lineWidth=.65+accent*.75;
  ribbon.stroke(path);
  ribbon.restore();
 }
 g.stroke(198+response*15,151+response*10,98+response*6,ink(40+original*s.baseMid*60+response*s.mid*84+treble*48+accent*75));g.strokeWeight(.7+accent*1.4);g.beginShape();
 for(let j=0;j<=100;j++){
  const u=j/100;
  if(loops){
   const angle=u*Math.PI*2;
   g.vertex(w*(.5+.37*Math.cos(angle)),h*(.5+.287*Math.sin(angle)+.085*Math.cos(angle)+.045*Math.sin(angle*(a.presetParams?.velvetClosedShape??3)+s.phase)));
  }else{
   const amplitude=.1+kick*.068+billow*.024;
   g.vertex(u*w,h*(.6+Math.sin(u*5+s.phase*.8)*amplitude+Math.sin(u*10-s.phase*.43)*(.007+response*s.mid*.033)*Math.sin(Math.PI*u)));
  }
 }
 g.endShape();
}

p.blendMode(p.BLEND);p.colorMode(p.RGB,255);p.background(13,3,5);
const ctx=p.drawingContext;
if(!s.velvetNoise){
 const tile=document.createElement('canvas');tile.width=tile.height=128;
 const surface=tile.getContext('2d'),pixels=surface.createImageData(128,128);
 let seed=0x51a7c3d9;
 for(let i=0;i<pixels.data.length;i+=4){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
  const shade=seed>>>31;
  pixels.data[i]=shade?197:8;pixels.data[i+1]=shade?104:2;pixels.data[i+2]=shade?91:5;
  pixels.data[i+3]=28+(seed>>>24&31);
 }
 surface.putImageData(pixels,0,0);s.velvetNoise=tile;
}
ctx.save();
try{
 const wash=ctx.createLinearGradient(0,0,0,h);
 wash.addColorStop(0,'#090405');wash.addColorStop(.42,'#160608');wash.addColorStop(.73,'#120507');wash.addColorStop(1,'#070304');
 ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
 const light=(x,y,r,color)=>{const halo=ctx.createRadialGradient(x,y,0,x,y,r);halo.addColorStop(0,color);halo.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=halo;ctx.fillRect(x-r,y-r,r*2,r*2);};
 light(w*(.25+.018*Math.sin(s.phase*.34)),h*.48,w*.52,`rgba(155,18,49,${.17+kick*.17})`);
 light(w*(.77+.014*Math.sin(s.phase*.27)),h*.38,w*.45,'rgba(119,23,60,.12)');
 light(w*.53,h*.78,w*.39,'rgba(157,83,34,.08)');
 // Broad translucent folds make the background read as velvet.
 ctx.lineCap='round';
 for(let i=0;i<7;i++){
  const x=w*(i+.35)/7,drift=Math.sin(s.phase*.38+i*1.3)*w*.012;
  const fold=ctx.createLinearGradient(x-w*.11,0,x+w*.11,0);
  fold.addColorStop(0,'rgba(8,1,3,0)');fold.addColorStop(.5,i%2?'rgba(8,1,3,.14)':'rgba(118,29,48,.025)');fold.addColorStop(1,'rgba(8,1,3,0)');
  ctx.fillStyle=fold;ctx.beginPath();ctx.moveTo(x+drift-w*.12,0);
  ctx.bezierCurveTo(x+w*.04,h*.33,x-w*.08,h*.69,x+drift-w*.13,h);
  ctx.lineTo(x+drift+w*.13,h);
  ctx.bezierCurveTo(x+w*.17,h*.69,x+w*.01,h*.33,x+drift+w*.12,0);
  ctx.closePath();ctx.fill();
 }
 for(let i=0;i<3;i++){
  const y=h*(.32+i*.18),wave=h*(.025+i*.008);
  const silk=ctx.createLinearGradient(0,y-wave,0,y+h*.18);
  silk.addColorStop(0,'rgba(116,20,39,0)');
  silk.addColorStop(.38,i===1?'rgba(151,34,54,.025)':'rgba(106,20,39,.02)');
  silk.addColorStop(1,'rgba(36,5,14,0)');
  ctx.fillStyle=silk;ctx.beginPath();ctx.moveTo(0,y);
  for(let j=0;j<=24;j++){const x=w*j/24;ctx.lineTo(x,y+Math.sin(j*.42+s.phase*.55+i)*wave);}
  for(let j=24;j>=0;j--){const x=w*j/24;ctx.lineTo(x,y+h*.15+Math.sin(j*.42+s.phase*.55+i)*wave);}
  ctx.closePath();ctx.fill();
 }
 // Fine, fixed grain keeps the shadows soft instead of looking digitally flat.
 ctx.globalAlpha=.22;ctx.fillStyle=ctx.createPattern(s.velvetNoise,'repeat');ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
 // Sparse reflections drift slowly, as if seen through a glass of wine.
 for(let i=0;i<12;i++){
  const x=w*((i*.61803398875+.17)%1)+Math.sin(s.phase*.43+i)*w*.006;
  const y=h*((i*.38196601125+.31)%1)+Math.cos(s.phase*.37+i*1.7)*h*.008;
  const flicker=.7+.3*Math.sin(s.phase*.55+i*2.1);
  light(x,y,w*(i%5===0?.009:.004)*(1+accent*.7),`rgba(214,154,96,${(.13+original*(s.baseMid??0)*.25+treble*.28+accent*.37)*flicker})`);
 }
 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='high';
 ctx.globalCompositeOperation='screen';
 ctx.drawImage(g.canvas,0,0,w,h);
 ctx.globalCompositeOperation='source-over';
 const vignette=ctx.createRadialGradient(w*.5,h*.48,w*.18,w*.5,h*.48,w*.76);
 vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(5,2,1,.68)');
 ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
}finally{ctx.restore();}
