// @putsputs-sharp-canvas
// Sofá · trama setentista / Tecido retro de chevrons entrelaçados, fios e cores de estofado. Os graves franzem a trama; clique troca a paleta.
/* global p, a, s */
// Standalone AVS-Lab draw body: p = p5, a = audio/inputs, s = persistent state.
const dt=Math.max(0,Math.min(a.dt??1/60,.05)),w=p.width,h=p.height;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const groups=Object.values(a.groups||{}).filter(g=>g.enabled).sort((x,y)=>x.low-y.low);
const level=g=>clamp(a.visualLevel?a.visualLevel(g.db??-120):((g.db??-120)+80)/55);
const band=(lo,hi)=>{let sum=0,n=0;for(const g of groups)if(g.low<hi&&g.high>lo){sum+=level(g);n++;}return n?sum/n:0;};
const music=a.music||{},mouse=a.mouse||{inside:false,nx:.5,ny:.5,clicked:false,pressed:false,vx:0,vy:0};
const keys=a.keyboard||{pressed:()=>false,down:()=>false};
s.motion??={time:0,low:0,mid:0,high:0,energy:0,pulse:0};
const m=s.motion;m.time+=dt;
for(const [key,target]of [['low',band(20,250)],['mid',band(250,4000)],['high',band(4000,22000)],['energy',Math.max(music.energy??0,Math.min(1,(a.level??0)*3))]])m[key]+=(target-m[key])*(1-Math.exp(-dt/.24));
m.pulse=Math.max(music.pulse??0,m.pulse*Math.exp(-dt/.35));
const t=m.time,low=m.low,mid=m.mid,high=m.high,energy=m.energy;
const hint=text=>{if(!a.showHUD)return;p.push();p.resetMatrix();p.colorMode(p.RGB,255);p.noStroke();p.fill(12,17,25,150);p.rect(10,h-29,Math.min(w-20,text.length*6+18),20,5);p.fill(220,225,230,180);p.textFont('monospace');p.textSize(10);p.textAlign(p.LEFT,p.CENTER);p.text(text,18,h-19);p.pop();};
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);p.rectMode(p.CORNER);p.ellipseMode(p.CENTER);


s.palette??=0;if(mouse.clicked||keys.pressed('KeyC'))s.palette=(s.palette+1)%3;
const palettes=[['#293e39','#b76742','#c9a05d','#d8c9a0','#63735d'],['#302e3b','#82627d','#bc8d83','#dfc5a0','#687b85'],['#382d28','#9b4b32','#c17c3a','#d4b66c','#64725c']];
const colors=palettes[s.palette],unit=Math.max(68,Math.min(w,h)*.23)*((a.presetParams?.weaveScale??.23)/.23),stripe=unit/7;
const ctx=p.drawingContext,crease=Math.max(0,Math.min(1,low*1.35+m.pulse*.30));
// Slow pressure moves across the upholstery without parting adjacent bands.
const settle=Math.sin(t*.12)*.68+Math.sin(t*.061+1.7)*.32;
const tension=(a.reducedMotion?.18:1)*(.46+.54*mid);
ctx.save();
ctx.fillStyle=colors[0];ctx.fillRect(0,0,w,h);
ctx.lineJoin='round';
// Both bands use the same edge samples, including the chevron corners.
const edgeCount=Math.ceil(w/Math.max(2,unit/60))+2,step=w/(edgeCount-2);
const samples=Array.from({length:edgeCount+1},(_,i)=>{
 const x=(i-1)*step,u=x/unit;
 return {x,u,chevron:Math.asin(Math.sin(u*Math.PI))*unit*.66/Math.PI};
});
const foldDepth=(a.presetParams?.foldDepth??1);
const weave=(row,edge)=>{
 for(let i=0;i<samples.length;i++){
  const {u,chevron}=samples[i];
  const fold=Math.sin(u*(a.presetParams?.jacquardFoldFrequency??1.7)+row*.48-t*(a.presetParams?.jacquardFoldPace??.47))*unit*(.025+crease*.043)
   +Math.sin(u*2.6-row*.29+t*.58)*unit*mid*.027;
  const pull=Math.cos(u*.88+row*.17+t*.24)*unit*energy*.018;
  const compression=Math.sin(u*.74-row*.29+settle*1.4)*stripe*.16*tension;
  edge[i]=row*stripe+chevron+fold*foldDepth+pull+compression;
 }
};
let upper=new Float32Array(samples.length),lower=new Float32Array(samples.length);
weave(-9,upper);
for(let row=-9;row<h/stripe+10;row++){
 weave(row+1,lower);
 const color=colors[((row%colors.length)+colors.length)%colors.length];
 ctx.beginPath();ctx.moveTo(samples[0].x,upper[0]);
 for(let i=1;i<samples.length;i++)ctx.lineTo(samples[i].x,upper[i]);
 for(let i=samples.length-1;i>=0;i--)ctx.lineTo(samples[i].x,lower[i]);
 ctx.closePath();ctx.fillStyle=color;ctx.fill();
 ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();

 ctx.beginPath();ctx.moveTo(samples[0].x,upper[0]+1);
 for(let i=1;i<samples.length;i++)ctx.lineTo(samples[i].x,upper[i]+1);
 const sheen=(27+19*Math.pow(.5+.5*Math.sin(row*.51-t*(a.presetParams?.jacquardSheenPace??.65)+settle*.64*tension),3)+mid*35+m.pulse*15)/255;
 ctx.strokeStyle='rgba(240,217,171,'+sheen+')';ctx.lineWidth=.8;ctx.stroke();
 [upper,lower]=[lower,upper];
}
// Batched yarn marks leave a continuous cloth at the viewport edges.
ctx.lineWidth=.65;
ctx.strokeStyle='rgba(18,17,15,.15)';
ctx.beginPath();
for(let y=0;y<h;y+=5){ctx.moveTo(0,y);ctx.lineTo(w,y);}
ctx.stroke();
ctx.strokeStyle='rgba(251,228,184,.098)';
ctx.beginPath();
for(let x=0;x<w;x+=6){ctx.moveTo(x,0);ctx.lineTo(x,h);}
ctx.stroke();
ctx.strokeStyle='rgba(253,235,200,.094)';
ctx.beginPath();
for(let y=0;y<h;y+=12)for(let x=0;x<w;x+=12){
 const mark=x+(Math.floor(y/12)%2)*6;
 ctx.moveTo(mark,y);ctx.lineTo(mark+5,y-4);
}
ctx.stroke();
const grazing=ctx.createLinearGradient(0,h*.14,w,h*.79);
grazing.addColorStop(0,'rgba(255,210,161,0)');
grazing.addColorStop(.5,'rgba(255,210,161,'+(.035+energy*.10+high*.08)+')');
grazing.addColorStop(1,'rgba(255,210,161,0)');
ctx.fillStyle=grazing;ctx.fillRect(0,0,w,h);
ctx.restore();
hint((globalThis.PutsI18n?.t('C / clique: paleta do estofado')??'C / clique: paleta do estofado'));
