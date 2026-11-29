// Ruby: cenas amplas de rastreamento visual, sem flashes ou movimentos bruscos.
/* global p, a, s */
const w=p.width,h=p.height,u=Math.min(w,h);
const dt=Math.min(.05,Math.max(0,a.dt||1/60));
s.ruby??={clock:0};
s.ruby.clock+=dt;
const clock=s.ruby.clock, sceneLength=24, phase=(clock%sceneLength)/sceneLength;
const scene=Math.floor(clock/sceneLength)%3, next=(scene+1)%3;
const fade=Math.max(0,Math.min(1,(phase-.87)/.13));
const blend=fade*fade*(3-2*fade);
const bass=Math.max(0,Math.min(1,a.bass||0));
const ctx=p.drawingContext;
p.colorMode(p.RGB,255);p.blendMode(p.BLEND);p.noStroke();
function backdrop(sky,ground){
  p.fill(...sky);p.rect(0,0,w,h);
  p.fill(...ground);p.rect(0,h*.73,w,h*.27);
  p.fill(28,68,110,105);p.ellipse(w*.22,h*.79,w*.73,h*.20);
  p.ellipse(w*.83,h*.82,w*.85,h*.24);
}
function ball(q){
  backdrop([8,27,60],[12,47,88]);
  const x=w*(-.10+1.20*q),y=h*(.48+.07*Math.sin(q*Math.PI*4));
  const r=Math.max(35,u*.095);
  p.fill(255,209,51);p.circle(x,y,r*2);
  p.fill(255,238,148);p.circle(x-r*.25,y-r*.27,r*.42);
  // O objeto continua atrás da coluna.
  p.fill(20,64,112);p.rect(w*.48,h*.28,w*.065,h*.50,u*.012);
  p.fill(41,98,144);p.rect(w*.49,h*.29,w*.013,h*.48);
}
function bird(q){
  backdrop([12,35,72],[14,53,95]);
  const x=w*(-.12+1.24*q),y=h*(.35+.11*Math.sin(q*Math.PI*3));
  const flap=Math.sin(q*Math.PI*11)*u*.034;
  p.fill(244,198,67);
  p.ellipse(x,y,u*.19,u*.105);
  p.triangle(x-u*.015,y-u*.01,x-u*.055,y-u*.14-flap,x+u*.035,y-u*.025);
  p.triangle(x+u*.025,y-u*.005,x+u*.065,y-u*.11+flap,x+u*.09,y+u*.01);
  p.triangle(x-u*.09,y,x-u*.15,y-u*.035,x-u*.12,y+u*.035);
  p.fill(252,221,116);p.triangle(x+u*.085,y-u*.006,x+u*.15,y+u*.013,x+u*.085,y+u*.026);
  p.fill(10,35,67);p.circle(x+u*.045,y-u*.016,u*.012);
}
function dog(q){
  backdrop([9,31,66],[17,57,97]);
  const x=w*(-.18+1.34*q),y=h*.64;
  const step=Math.sin(q*Math.PI*14)*u*.023;
  p.fill(245,202,69);
  p.ellipse(x,y-u*.075,u*.27,u*.14);
  p.ellipse(x+u*.13,y-u*.145,u*.105,u*.11);
  p.triangle(x+u*.13,y-u*.18,x+u*.10,y-u*.27,x+u*.17,y-u*.21);
  p.ellipse(x+u*.18,y-u*.12,u*.075,u*.04);
  p.rect(x-u*.09,y-u*.03,u*.038,u*.12+step,u*.012);
  p.rect(x+u*.07,y-u*.03,u*.038,u*.12-step,u*.012);
  p.triangle(x-u*.12,y-u*.10,x-u*.21,y-u*.20,x-u*.16,y-u*.055);
  p.fill(12,36,68);p.circle(x+u*.15,y-u*.16,u*.012);
}
const scenes=[ball,bird,dog];
const progress=Math.max(0,Math.min(1,phase+Math.sin(phase*Math.PI)*bass*.012));
ctx.save();ctx.globalAlpha=1;scenes[scene](progress);
if(blend>0){ctx.globalAlpha=blend;scenes[next](0);}
ctx.restore();
