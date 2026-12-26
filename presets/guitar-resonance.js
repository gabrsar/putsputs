// Violão · madeira e ressonância — Bookmatched timber, lacquer, ivory and six independent strings.
/* global p, a, s */
const dt=Math.max(0,Math.min(a.dt??1/60,.05)),w=p.width,h=p.height,TAU=Math.PI*2;
const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
const groups=Object.values(a.groups||{}).filter(g=>g.enabled).sort((x,y)=>x.low-y.low);
const level=g=>clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55);
const mouse=a.mouse||{},scale=Math.min(w/2.85,h/1.12),cx=w*.28,cy=h*.50;
const seed=Number(a.seed)||1337,model=a.presetParams?.model??0;

// Grain, marquetry and studio lighting are painted once per viewport/seed.
// Per-frame material work is a cached image, not a pixel or noise loop.
if(!s.guitarStatic||s.guitarStatic.w!==w||s.guitarStatic.h!==h||s.guitarStatic.seed!==seed){
 if(s.guitarStatic)s.guitarStatic.canvas.width=s.guitarStatic.canvas.height=0;
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,w);canvas.height=Math.max(1,h);
 const c=canvas.getContext('2d');
 const bg=c.createRadialGradient(w*.36,h*.36,0,w*.44,h*.5,Math.hypot(w,h)*.72);
 bg.addColorStop(0,'#261b15');bg.addColorStop(.52,'#151211');bg.addColorStop(1,'#080b0e');c.fillStyle=bg;c.fillRect(0,0,w,h);
 c.translate(cx,cy);c.scale(scale,scale);c.rotate(Math.PI/2);
 const body=new Path2D();body.moveTo(0,-.635);
 body.bezierCurveTo(.27,-.65,.40,-.47,.34,-.29);body.bezierCurveTo(.29,-.14,.30,-.10,.40,.015);
 body.bezierCurveTo(.62,.25,.41,.605,0,.61);body.bezierCurveTo(-.41,.605,-.62,.25,-.40,.015);
 body.bezierCurveTo(-.30,-.10,-.29,-.14,-.34,-.29);body.bezierCurveTo(-.40,-.47,-.27,-.65,0,-.635);body.closePath();
 const round=(x,y,bw,bh,r)=>{c.beginPath();c.roundRect(x,y,bw,bh,r);};
 c.save();c.translate(.022,.024);c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=scale*.065;c.shadowOffsetX=scale*.015;c.shadowOffsetY=scale*.025;c.fillStyle='#2a160f';c.fill(body);c.restore();
 const wood=c.createRadialGradient(-.24,-.31,.025,.02,.10,.72);
 wood.addColorStop(0,'#d4ac73');wood.addColorStop(.35,'#b4844b');wood.addColorStop(.76,'#85542c');wood.addColorStop(1,'#4f2b18');
 c.fillStyle=wood;c.fill(body);c.save();c.clip(body);
 const grainHash=n=>{const q=Math.sin(n*127.1+seed*.013)*43758.5453;return q-Math.floor(q);};
 for(let i=0;i<122;i++){
  const x=(i/121-.5)*1.08,jitter=grainHash(i)*.004;
  c.strokeStyle=i%5===0?'rgba(57,25,11,.18)':'rgba(79,43,20,.095)';c.lineWidth=.00065+grainHash(i+5)*.0006;c.beginPath();
  for(let j=0;j<=29;j++){const y=-.74+j/29*1.5,xx=x+jitter+Math.sin(y*10.+i*.63)*.0025+Math.sin(y*2.7+i*.09)*.006;if(j)c.lineTo(xx,y);else c.moveTo(xx,y);}c.stroke();
 }
 c.strokeStyle='rgba(59,33,17,.18)';c.lineWidth=.0012;c.beginPath();c.moveTo(0,-.7);c.lineTo(0,.7);c.stroke();
 const sheen=c.createLinearGradient(-.45,-.2,.37,.16);sheen.addColorStop(0,'rgba(255,235,195,0)');sheen.addColorStop(.28,'rgba(255,236,193,.12)');sheen.addColorStop(.42,'rgba(255,239,199,.045)');sheen.addColorStop(.73,'rgba(255,232,180,0)');c.fillStyle=sheen;c.fillRect(-.7,-.8,1.4,1.6);c.restore();
 for(const [width,color]of [[.014,'#342016'],[.009,'#d2b183'],[.0035,'#6f492c']]){c.strokeStyle=color;c.lineWidth=width;c.stroke(body);}
 const bevel=c.createLinearGradient(-.15,-.31,.18,.13);bevel.addColorStop(0,'#dfbd7d');bevel.addColorStop(.5,'#6b4628');bevel.addColorStop(1,'#2b170e');c.fillStyle=bevel;c.beginPath();c.arc(0,-.11,.159,0,TAU);c.fill();
 // Alternating wood and ivory pieces keep the ornament part of the instrument.
 for(let ring=0;ring<6;ring++){c.strokeStyle=ring%2?'#d8bd86':'#43291b';c.lineWidth=ring%2?.0028:.0035;c.beginPath();c.arc(0,-.11,.163+ring*.0052,0,TAU);c.stroke();}
 for(let i=0;i<72;i++){
  const angle=i/72*TAU,delta=TAU/72*.45;c.fillStyle=i%3===0?'#e6d0a0':i%3===1?'#482b1c':'#98713f';c.beginPath();c.moveTo(Math.cos(angle)*.175,-.11+Math.sin(angle)*.175);c.lineTo(Math.cos(angle+delta)*.186,-.11+Math.sin(angle+delta)*.186);c.lineTo(Math.cos(angle+delta*2)*.175,-.11+Math.sin(angle+delta*2)*.175);c.closePath();c.fill();
 }
 const hole=c.createRadialGradient(-.035,-.155,.025,0,-.11,.151);hole.addColorStop(0,'#030303');hole.addColorStop(.78,'#080605');hole.addColorStop(1,'#28170e');c.fillStyle=hole;c.beginPath();c.arc(0,-.11,.149,0,TAU);c.fill();
 c.strokeStyle='rgba(175,118,64,.22)';c.lineWidth=.003;c.beginPath();c.arc(0,-.11,.147,Math.PI*.08,Math.PI*.88);c.stroke();
 const neck=c.createLinearGradient(-.13,0,.13,0);neck.addColorStop(0,'#160f0d');neck.addColorStop(.48,'#39291f');neck.addColorStop(1,'#130e0b');
 c.save();c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=scale*.012;c.shadowOffsetY=scale*.006;c.fillStyle=neck;c.beginPath();c.moveTo(-.085,-1.65);c.lineTo(.085,-1.65);c.lineTo(.122,-.33);c.lineTo(-.122,-.33);c.closePath();c.fill();c.restore();
 const head=c.createLinearGradient(-.14,-1.92,.14,-1.65);head.addColorStop(0,'#78482d');head.addColorStop(.5,'#a16d40');head.addColorStop(1,'#462818');c.fillStyle=head;round(-.14,-1.94,.28,.32,.035);c.fill();c.strokeStyle='#b68e5f';c.lineWidth=.003;c.stroke();
 c.fillStyle='#291b13';round(-.105,-1.909,.21,.22,.02);c.fill();c.fillStyle='#d4b77e';c.beginPath();c.moveTo(0,-1.888);c.lineTo(.022,-1.864);c.lineTo(0,-1.84);c.lineTo(-.022,-1.864);c.closePath();c.fill();
 const fretY=i=>-1.65+2.01*(1-Math.pow(2,-i/12));
 for(let i=1;i<=19;i++){
  const y=fretY(i),half=.085+(y+1.65)/1.32*.036;c.strokeStyle='#100d0a';c.lineWidth=.006;c.beginPath();c.moveTo(-half,y+.003);c.lineTo(half,y+.003);c.stroke();c.strokeStyle='#b2aa8e';c.lineWidth=.0028;c.beginPath();c.moveTo(-half,y);c.lineTo(half,y);c.stroke();
  if([3,5,7,9,12,15,17].includes(i)){const middle=(y+fretY(i-1))*.5;c.fillStyle='#a7a18a';for(const x of (i===12?[-.034,.034]:[0])){c.beginPath();c.arc(x,middle,.006,0,TAU);c.fill();}}
 }
 for(let i=0;i<6;i++){
  const x=i<3?-.158:.158,y=-1.89+(i%3)*.086;c.fillStyle='#504632';round(x-.014,y-.017,.028,.034,.006);c.fill();
  const ivory=c.createLinearGradient(x-.04,0,x+.04,0);ivory.addColorStop(0,'#84795e');ivory.addColorStop(.42,'#e5ddbd');ivory.addColorStop(1,'#a69a77');c.fillStyle=ivory;c.beginPath();c.ellipse(x,y,.034,.018,0,0,TAU);c.fill();c.fillStyle='#d9c58e';c.beginPath();c.arc((i-2.5)*.034,-1.71,.006,0,TAU);c.fill();
 }
 const bridge=c.createLinearGradient(0,.32,0,.41);bridge.addColorStop(0,'#21130f');bridge.addColorStop(.48,'#5f3921');bridge.addColorStop(1,'#29160e');c.save();c.shadowColor='rgba(0,0,0,.40)';c.shadowBlur=scale*.012;c.shadowOffsetY=scale*.006;c.fillStyle=bridge;round(-.18,.323,.36,.086,.015);c.fill();c.restore();
 c.fillStyle='#d8c79e';round(-.092,.333,.184,.009,.002);c.fill();
 for(let i=0;i<6;i++){const x=(i-2.5)*.034;c.fillStyle='#1c1510';c.beginPath();c.arc(x,.377,.0065,0,TAU);c.fill();c.fillStyle='#c0aa76';c.beginPath();c.arc(x-.0015,.375,.0022,0,TAU);c.fill();}
 c.fillStyle='#e0d3ad';round(-.088,-1.657,.176,.012,.002);c.fill();
 s.guitarStatic={canvas,w,h,seed};s.dispose=()=>{if(s.guitarStatic)s.guitarStatic.canvas.width=s.guitarStatic.canvas.height=0;s.guitarStatic=null;};
}
const out=p.drawingContext;out.save();try{out.setTransform(1,0,0,1,0,0);out.globalCompositeOperation='source-over';out.globalAlpha=1;out.filter='none';out.drawImage(s.guitarStatic.canvas,0,0,p.canvas.width,p.canvas.height);}finally{out.restore();}
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);p.translate(cx,cy);p.scale(scale);p.rotate(Math.PI/2);p.noFill();
if(!s.strings)s.strings=Array.from({length:6},(_,i)=>({energy:0,attack:0,pitchActive:false,wasHit:false,phase:i*.7}));
// Standard tuning E2 A2 D3 G3 B3 E4. Interpolate local FFT maxima,
// suppress strong overtones and prefer a compact playable fingering.
const tuning=[40,45,50,55,59,64],fft=a.detailMagnitude??a.spectrum;
const hz=a.detailMagnitude?a.detailBinHz:a.binHz;
s.until=(s.until??0)-dt;
if(s.until<=0&&fft&&hz>0){
 s.until=.055;
 const peaks=[];
 for(let j=Math.max(1,Math.floor(80/hz));j<Math.min(fft.length-1,1030/hz);j++){
  const l=fft[j-1],v=fft[j],r=fft[j+1];
  if(v<(a.detailMagnitude?.00065:.16)||v<=l||v<r)continue;
  const freq=hz*(j+.5*(l-r)/(l-2*v+r));
  const pitch=69+12*Math.log2(freq/440),note=Math.round(pitch);
  if(note<40||note>83||Math.abs(pitch-note)>.42)continue;
  peaks.push({freq,note,v});
 }
 peaks.sort((x,y)=>y.v-x.v);
 const occupied=new Set(),played=[];
 for(const string of s.strings)string.pitchActive=false;
 for(const peak of peaks){
  if(played.length===3||peak.v<peaks[0].v*.37)break;
  if(played.some(q=>Math.abs(peak.freq/q.freq-Math.round(peak.freq/q.freq))<.032))continue;
  let choice=-1,best=Infinity;
  for(let i=0;i<6;i++){
   const fret=peak.note-tuning[i];
   if(fret<0||fret>19||occupied.has(i))continue;
   const cost=Math.abs(fret-4)+fret*.12;
   if(cost<best){best=cost;choice=i;}
  }
  if(choice<0)continue;
  occupied.add(choice);played.push(peak);
  Object.assign(s.strings[choice],{pitchActive:true,frequency:peak.freq});
 }
}
const stringTravel=(a.presetParams?.stringTravel??1);
const stringDecay=(a.presetParams?.stringDecay??1);
let plucked=-1;
for(let i=0;i<6;i++){
 const string=s.strings[i],band=groups[Math.floor(i/6*groups.length)];
 const strength=band?level(band):clamp(a.music?.energy);
 const screenY=cy+(i-2.5)*.034*scale;
 const overString=mouse.pressed&&mouse.inside&&mouse.nx*w>cx-.38*scale&&mouse.nx*w<cx+1.86*scale&&Math.abs(mouse.ny*h-screenY)<scale*.022;
 const picked=overString&&s.lastPlucked!==i;
 if(overString)plucked=i;
 const hit=band?Boolean(band.hit):clamp(a.music?.pulse)>.35;
 const attack=picked?1:hit&&!string.wasHit?strength:0;
 string.wasHit=hit;
 string.attack=Math.max(attack,string.attack*Math.exp(-dt/((.33-i*.022)*stringDecay)));
 const target=Math.max(strength*.66,string.pitchActive ? .32 : 0);
 const response=target>string.energy ? .09 : .48;
 string.energy+=(target-string.energy)*(1-Math.exp(-dt/response));
 const frequency=string.frequency??440*2**((tuning[i]-69)/12);
 const strobed=Math.abs(frequency-60*Math.round(frequency/60));
 const displayHz=model&2?.4+strobed*.10:model&1?frequency*.007:3+i*.68;
 string.phase=(string.phase+dt*TAU*displayHz)%(TAU*18);
 // Let each attack ring out around the steady vibration. Both ends stay pinned.
 const amplitude=(.00025+(string.energy*.009+string.attack*.008)*(1-i*.037)*(model&3?2.7:1))*stringTravel;
 const x=(i-2.5)*.034,points=[];
 for(let j=0;j<=64;j++){
  const u=j/64,envelope=Math.sin(u*Math.PI);
  const vibration=(model&3)?envelope*Math.sin(string.phase-u*TAU*(1.2+4*Math.min(1,frequency/900)))*amplitude:envelope*(Math.sin(string.phase)*Math.sin(u*Math.PI)+.30*Math.sin(string.phase*2.003)*Math.sin(u*TAU)+(a.presetParams?.guitarThirdHarmonic??.10)*Math.sin(string.phase*3.007)*Math.sin(u*TAU*1.5))*amplitude;
  points.push([x+vibration,-1.71+u*2.046]);
 }
 p.stroke(14,9,7,95);p.strokeWeight(.0036+(5-i)*.00018);p.beginShape();for(const [xx,yy]of points)p.vertex(xx+.002,yy+.002);p.endShape();
 // The metal catches a slow-moving studio reflection, brightened by the pluck.
 const reflection=.5+.5*Math.cos(a.time*(a.presetParams?.guitarReflectionPace??.43)-i*.52);
 const shine=8*reflection+17*string.attack;
 p.stroke((i<3?226:211)+shine,(i<3?185:213)+shine,(i<3?112:203)+shine,207+reflection*20+string.attack*22);
 p.strokeWeight(.0010+(5-i)*.00023);p.beginShape();for(const [xx,yy]of points)p.vertex(xx,yy);p.endShape();
}
s.lastPlucked=plucked;
if(a.showHUD){p.push();p.resetMatrix();p.noStroke();p.fill(210,192,157,180);p.textSize(10);p.textAlign(p.LEFT,p.BOTTOM);p.text((globalThis.PutsI18n?.t('mouse pressionado: dedilhar · seis faixas excitam seis cordas')??'mouse pressionado: dedilhar · seis faixas excitam seis cordas'),14,h-13);p.pop();}
