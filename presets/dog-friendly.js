// @putsputs-sharp-canvas
// Ruby · Bola amarela com quique e truque de desaparecimento.
// Clique no palco para lançar novamente.
const {width:w,height:h}=p;
const ctx=p.drawingContext, size=Math.min(w,h);
const dt=Math.min(.05,a.analysisDt??a.dt??1/60);
const radius=size*.071, floor=h*.78, span=w*.45;
s.age??=.12;
s.direction??=1;
if(a.mouse?.clicked){
 s.age=0;
 s.direction=(a.mouse?.nx??.5)>.5?-1:1;
}
s.age+=dt;
const duration=5.2;
if(s.age>=duration){s.age-=duration;s.direction=-s.direction;}
const u=s.age/duration;
const progress=u*u*(3-2*u);
const x=w*.5+s.direction*(2*progress-1)*span;
const hop=u*4,phase=hop%1;
const height=size*(.42-.068*Math.floor(hop));
const bounce=height*4*phase*(1-phase);
const y=floor-radius-bounce;
const squeeze=1-.20*Math.pow(Math.max(0,1-Math.min(phase,1-phase)*14),2);

ctx.save();
const sky=ctx.createLinearGradient(0,0,0,h);
sky.addColorStop(0,'#111b54');
sky.addColorStop(.73,'#1a3778');
sky.addColorStop(1,'#233d68');
ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
const pool=ctx.createRadialGradient(w*.5,floor,0,w*.5,floor,w*.54);
pool.addColorStop(0,'rgba(106,163,252,.22)');pool.addColorStop(1,'rgba(106,163,252,0)');
ctx.fillStyle=pool;ctx.fillRect(0,0,w,h);
ctx.beginPath();ctx.ellipse(x,floor+radius*.13,radius*(1.15+bounce/size),radius*.22,0,0,Math.PI*2);
ctx.fillStyle='rgba(6,13,43,'+(.59-bounce/size*.8)+')';ctx.fill();

ctx.save();ctx.translate(x,y+radius*(1-squeeze));ctx.scale(1/squeeze,squeeze);
const body=ctx.createRadialGradient(-radius*.35,-radius*.43,0,0,0,radius*1.1);
body.addColorStop(0,'#fff6be');body.addColorStop(.39,'#ffe66f');
body.addColorStop(.78,'#dca622');body.addColorStop(1,'#9a6613');
ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fillStyle=body;ctx.fill();
ctx.clip();ctx.rotate(s.direction*progress*12);
ctx.strokeStyle='rgba(112,77,14,.34)';ctx.lineWidth=radius*.075;ctx.beginPath();
ctx.ellipse(-radius*.35,0,radius*.40,radius*1.23,.40,0,Math.PI*2);ctx.stroke();
ctx.restore();

const curtainWidth=Math.min(w*.13,size*.17),curtainX=w*.5-curtainWidth*.5;
const magic=ctx.createLinearGradient(curtainX,0,curtainX+curtainWidth,0);
magic.addColorStop(0,'#244a8f');magic.addColorStop(.16,'#446bb0');
magic.addColorStop(.32,'#263e78');magic.addColorStop(.68,'#344e91');
magic.addColorStop(.87,'#486fb4');magic.addColorStop(1,'#233f81');
ctx.fillStyle=magic;ctx.beginPath();
ctx.roundRect(curtainX,h*.24,curtainWidth,h*.59,radius*.16);ctx.fill();
ctx.strokeStyle='#6d93ce';ctx.lineWidth=Math.max(1,radius*.08);ctx.stroke();
const sparkle=Math.max(0,1-Math.abs(u-.58)*19);
if(sparkle>0){
 for(let i=0;i<5;i++){
  const angle=i*Math.PI*2/5+s.direction*.18;
  const spread=radius*(1.1+2.1*(1-sparkle));
  const px=w*.5+s.direction*curtainWidth*.55+Math.cos(angle)*spread;
  const py=h*.48+Math.sin(angle)*spread;
  const tip=radius*(.05+sparkle*.14);
  ctx.beginPath();ctx.moveTo(px-tip,py);ctx.lineTo(px,py-tip*1.8);
  ctx.lineTo(px+tip,py);ctx.lineTo(px,py+tip*1.8);ctx.closePath();
  ctx.fillStyle='rgba(255,231,123,'+(sparkle*.66)+')';ctx.fill();
 }
}
ctx.restore();
