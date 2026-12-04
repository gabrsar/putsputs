// @putsputs-canvas-webgl
// @putsputs-blendable
// LORENZ / integração RK4 com trajetória limitada.
/* global p, a, s */
const dt=Math.min(a.dt||1/60,.06),t=a.time,w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
const strengths=bands.map(g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
const loud=strengths.length?Math.max(...strengths):0;
const region=(lo,hi)=>{const selected=strengths.filter((_,i)=>bands[i].low<hi&&bands[i].high>lo);return selected.reduce((n,x)=>n+x,0)/Math.max(1,selected.length);};
const low=region(25,250);
const high=region(4000,22000);
const valueAt=i=>strengths[((i%strengths.length)+strengths.length)%strengths.length]||0;
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);

const DUAL=false;
if(!s.g){
  s.g=p.createGraphics(64,64,p.WEBGL);s.g.pixelDensity(1);s.g.setAttributes('antialias',true);s.dispose=()=>{s.g.canvas.remove();s.g.remove();};
  s.orbits=Array.from({length:DUAL?2:1},(_,i)=>({x:.1+i*.0002,y:0,z:0,points:[],channel:i}));
  s.clock=0;s.particleClock=0;s.low=0;s.high=0;s.mid=0;s.power=0;s.rotation=0;s.hue=195;s.impact=0;
  s.particles=[];s.active=64;s.warmed=false;
}
const mid=region(250,4000);
for(const [key,value]of [['low',low],['high',high],['mid',mid],['power',loud]])s[key]+=(value-s[key])*(1-Math.exp(-dt/.16));
const strongHit=bands.some(g=>g.enabled&&g.hit&&(a.visualLevel?a.visualLevel(g.db??-120):loud)>.25);
s.impact=Math.max(strongHit?s.power:0,s.impact*Math.exp(-dt/.3));
s.rotation+=dt*(.055+s.mid*.09);s.hue+=dt*(1.8+s.high*9+(a.music?.trend||0)*3);
// A música altera também o campo, em uma faixa estreita que preserva o atrator.
s.channels??=[{low:0,mid:0,high:0,energy:0},{low:0,mid:0,high:0,energy:0}];
for(let channel=0;channel<2;channel++){
 const input=DUAL&&a.stereo?.available?(channel?a.stereo.right:a.stereo.left):{low:s.low,mid:s.mid,high:s.high,energy:s.power};
 for(const key of ['low','mid','high','energy'])s.channels[channel][key]+=((input?.[key]||0)-s.channels[channel][key])*(1-Math.exp(-dt/.15));
}
// RK4 escalar: evita criar milhares de arrays por frame nas partículas.
const advance=(o,step)=>{
  const channel=s.channels[DUAL?(o.orbit??o.channel??0):0];
  const tone=o.seed===undefined?channel.mid:valueAt(Math.floor(o.seed*strengths.length));
  const rho=30+channel.low*10+s.impact*(2+tone*7),sigma=8+channel.mid*6+tone*4;
  const bend=(o.seed??.5)*2-1;
  const x=o.x,y=o.y,z=o.z,beta=2.25+channel.high*.7+tone*.35;
  const ax=sigma*(y-x),ay=x*(rho-z)-y,az=x*y-beta*z;
  const x2=x+ax*step/2,y2=y+ay*step/2,z2=z+az*step/2;
  const bx=sigma*(y2-x2),by=x2*(rho-z2)-y2,bz=x2*y2-beta*z2;
  const x3=x+bx*step/2,y3=y+by*step/2,z3=z+bz*step/2;
  const cx=sigma*(y3-x3),cy=x3*(rho-z3)-y3,cz=x3*y3-beta*z3;
  const x4=x+cx*step,y4=y+cy*step,z4=z+cz*step;
  const dx=sigma*(y4-x4),dy=x4*(rho-z4)-y4,dz=x4*y4-beta*z4;
  o.x=x+step/6*(ax+2*bx+2*cx+dx)+step*bend*(tone*4+s.impact*8);
  o.y=y+step/6*(ay+2*by+2*cy+dy);
  o.z=z+step/6*(az+2*bz+2*cz+dz);
};
if(!s.warmed){
  for(let j=0;j<2000;j++)for(const orbit of s.orbits){advance(orbit,.008);if(j>=600)orbit.points.push([orbit.x,orbit.y,orbit.z,0,s.hue]);}
  for(let j=0;j<(DUAL?260:200);j++){
    const orbit=s.orbits[j%s.orbits.length],point=orbit.points[Math.floor(Math.random()*orbit.points.length)];
    s.particles.push({x:point[0]+Math.random()*.03,y:point[1],z:point[2],orbit:j%s.orbits.length,trail:[],seed:Math.random()});
  }
  s.warmed=true;
}
s.clock+=dt*(105+s.low*37+s.impact*65);let steps=0;
while(s.clock>=1&&steps++<14){
  s.clock--;
  for(const orbit of s.orbits){advance(orbit,.008);orbit.points.push([orbit.x,orbit.y,orbit.z,s.power,s.hue]);if(orbit.points.length>1400)orbit.points.shift();}
}
s.active+=((64+s.power*(s.particles.length-64))-s.active)*(1-Math.exp(-dt/.7));
const active=Math.floor(s.active);
s.particleClock+=dt*(75+s.low*125+s.impact*230);let iterations=0;
while(s.particleClock>=1&&iterations++<14){
  s.particleClock--;
  for(let j=0;j<active;j++){
    const dot=s.particles[j];advance(dot,.006+valueAt(Math.floor(dot.seed*strengths.length))*.004);
    if(!Number.isFinite(dot.x)||Math.hypot(dot.x,dot.y,dot.z)>100){dot.x=.1;dot.y=0;dot.z=0;dot.trail=[];}
  }
}
const g=s.g,rw=Math.max(64,Math.round(w*(a.renderScale??1))),rh=Math.max(64,Math.round(h*(a.renderScale??1)));if(g.width!==rw||g.height!==rh)g.resizeCanvas(rw,rh);
g.clear();g.resetMatrix();g.colorMode(p.HSB,360,100,100,255);g.background(225,65,3);
const zoom=72-s.low*6+s.high*3;
g.perspective(Math.PI/3,w/h,1,5000);g.camera(0,0,Math.max(zoom,(DUAL?84:73)*h/w),0,0,0,0,1,0);
g.rotateY(s.rotation);g.rotateX(-.22+.16*Math.sin(t*.16));g.scale(1.24,1.14,1.05);g.noFill();
for(let k=0;k<s.orbits.length;k++){
  const points=s.orbits[k].points,offset=DUAL?(k?6:-6):0;
  g.strokeWeight(1.1);
  for(let j=1;j<points.length;j++){
    const age=j/points.length,a1=points[j-1],a2=points[j];
    g.stroke((a2[4]+k*125+age*40)%360,65,93,Math.pow(age,1.1)*(59+a2[3]*108));
    g.line(a1[0]+offset,a1[1]*.9,-a1[2]+25,a2[0]+offset,a2[1]*.9,-a2[2]+25);
  }
}
// Partículas com caudas curtas e brilho limitado; sem nuvem branca no centro.
for(let j=0;j<active;j++){
  const dot=s.particles[j],offset=DUAL?(dot.orbit?6:-6):0;
  const hue=(s.hue+dot.orbit*125+dot.seed*45)%360;
  dot.trail.push({position:[dot.x+offset,dot.y*.9,-dot.z+25],hue,power:s.power});
  if(dot.trail.length>10)dot.trail.shift();
  g.strokeWeight(1.1+s.impact*1.6);
  for(let k=1;k<dot.trail.length;k++){
    const sample=dot.trail[k];
    g.stroke(sample.hue,75,90,(k/dot.trail.length)*(24+sample.power*65+s.impact*50));
    g.line(...dot.trail[k-1].position,...sample.position);
  }
  g.stroke(hue,83,88,32+s.impact*55);
  g.strokeWeight(5+dot.seed*3+s.impact*8);
  g.point(dot.x+offset,dot.y*.9,-dot.z+25);
  g.stroke(hue,39,100,145+s.high*55+s.impact*50);
  g.strokeWeight(1.4+dot.seed+s.high*1.8+s.impact*3.2);
  g.point(dot.x+offset,dot.y*.9,-dot.z+25);
}
p.blendMode(p.BLEND);if(a.directWebGL&&a.presentWebGL)a.presentWebGL(g.canvas);
else{p.background(2,3,10);p.imageMode(p.CORNER);p.image(g,0,0,w,h);}
