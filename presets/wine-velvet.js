// VELUDO / lounge vinho: bordô profundo, luz de vela e ouro envelhecido.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.06)),w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const value=g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):Math.max(0,Math.min(1,((g.db??-120)+80)/55))):0;
const strengths=bands.map(value);
const region=(lo,hi)=>{const list=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return list.reduce((n,x)=>n+x,0)/Math.max(1,list.length);};
const low=region(25,250),mid=region(250,4000);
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
// Keep the feedback cadence at 60 Hz even when the stage draws more often.
s.paintTime=(s.paintTime??0)+dt;
const paintDt=Math.floor((s.paintTime+1e-7)*60)/60;
if(paintDt>0){
 s.paintTime=Math.max(0,s.paintTime-paintDt);
 const ink=alpha=>255*(1-Math.pow(1-alpha/255,paintDt*60));
 const ease=1-Math.exp(-paintDt/.24);
 s.bass??=low;
 s.mid??=mid;
 s.bass+=(low-s.bass)*ease;
 s.mid+=(mid-s.mid)*ease;
 s.phase+=paintDt*(.19+s.bass*.09);
 s.energy??=Array(11).fill(0);

 g.blendMode(p.BLEND);g.colorMode(p.RGB,255);
 g.background(13,3,5,255*(1-Math.exp(-paintDt/.20)));window.avsDecayHistory?.(g,paintDt);
 g.resetMatrix();g.scale(rw/w,rh/h);g.noFill();
 for(let layer=0;layer<11;layer++){
  const target=strengths[Math.floor(layer/11*strengths.length)]||0;
  const energy=s.energy[layer]+=(target-s.energy[layer])*ease;
  const depth=layer/10,glow=.5+.5*Math.sin(s.phase*.55+layer*.53);
  const red=122+layer*7+glow*12,green=14+layer*3+glow*4,blue=32+layer*3+glow*4;
  const ribbon=g.drawingContext;
  const shine=.5+.43*Math.sin(s.phase*.66-layer*.21);
  const reflection=ribbon.createLinearGradient(0,0,w,0);
  reflection.addColorStop(0,`rgba(${red},${green},${blue},.32)`);
  reflection.addColorStop(Math.max(0,shine-.24),`rgba(${red},${green},${blue},.38)`);
  reflection.addColorStop(shine,`rgba(255,${95+layer*6},${104+layer*4},${(ink(138+energy*90)/255).toFixed(3)})`);
  reflection.addColorStop(Math.min(1,shine+.24),'rgba(124,23,63,.38)');
  reflection.addColorStop(1,'rgba(124,23,63,.32)');
  ribbon.save();
  ribbon.strokeStyle=reflection;
  ribbon.lineWidth=1.3+energy*.85;
  ribbon.beginPath();
  for(let j=0;j<=100;j++){
   const u=j/100,x=u*w;
   const sweep=Math.sin(u*5+s.phase+layer*.18);
   const fold=Math.sin(u*11-s.phase*.72+layer*.37)*Math.sin(Math.PI*u);
   const y=h*(.25+layer*.045)+sweep*h*(.073+energy*.04)+fold*h*(.017+energy*.012)*(.4+depth*.6);
   if(j===0)ribbon.moveTo(x,y);
   else ribbon.lineTo(x,y);
  }
  ribbon.stroke();
  ribbon.restore();
  // A faint satin edge gives each ribbon a little volume without changing its path.
  g.stroke(192+layer*4,48+layer*3,59+layer*2,ink((7+energy*12)*(.65+glow*.35)));
  g.strokeWeight(.65);g.beginShape();
  for(let j=0;j<=100;j++){
   const u=j/100,x=u*w;
   const sweep=Math.sin(u*5+s.phase+layer*.18);
   const fold=Math.sin(u*11-s.phase*.72+layer*.37)*Math.sin(Math.PI*u);
   const y=h*(.25+layer*.045)+sweep*h*(.073+energy*.04)+fold*h*(.017+energy*.012)*(.4+depth*.6);
   g.vertex(x,y-h*(.003+energy*.002));
  }
  g.endShape();
 }
 g.stroke(198,151,98,ink(40+s.mid*60));g.strokeWeight(.7);g.beginShape();
 for(let j=0;j<=100;j++){const u=j/100;g.vertex(u*w,h*.6+Math.sin(u*5+s.phase*.8)*h*.1+Math.sin(u*10-s.phase*.43)*h*.007*Math.sin(Math.PI*u));}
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
 light(w*(.25+.018*Math.sin(s.phase*.34)),h*.48,w*.52,'rgba(155,18,49,.17)');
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
  light(x,y,w*(i%5===0?.009:.004),`rgba(214,154,96,${(.13+(s.mid??mid)*.25)*flicker})`);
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
