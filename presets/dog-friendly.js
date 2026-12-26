// @putsputs-sharp-canvas
// @putsputs-native-host-v1
// Ruby · Brinquedos no palco azul. Clique para lançar o próximo.
const {width:w,height:h}=p;
const ctx=p.drawingContext, size=Math.min(w,h), tau=Math.PI*2;
const dt=Math.max(0,Math.min(.1,a.analysisDt??1/60));
const step=1/120, gravity=2.65;
const random=()=>a.rand?a.rand(0,1):Math.random();
const calm=(t)=>t*t*(3-2*t);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const project=(x,z,height=0)=>{
  const scale=1/(1+1.63*z);
  return {x:w*(.5+x*scale),y:h*(.32+.48*scale)-height*size*scale,scale};
};
const palettes=s.palettes??={
  yellow:['#fff6be','#ffe66f','#dca622','#9a6613'],
  blue:['#d5f7ff','#76d0ff','#3686d1','#184476'],
  cream:['#fff8de','#f0d6a1','#c39360','#845137'],
  aqua:['#dbfcf4','#8adfd2','#459f9f','#285b7c']
};
// Each throw has its own material, launch speed and route across the floor.
const scenes=s.scenes??=[
  {kind:'ball',color:'yellow',route:'run',up:1.22,speed:.72,bounce:.61,drag:.32},
  {kind:'ball',color:'blue',route:'run',up:.78,speed:.72,bounce:.77,drag:.27},
  {kind:'ball',color:'yellow',route:'hole',depth:.56,x:.13,up:.74,speed:.97,bounce:.46,drag:.28},
  {kind:'plush',color:'cream',route:'run',up:.46,speed:.94,bounce:.12,drag:.36},
  {kind:'ball',color:'blue',route:'rest',depth:.37,x:.18,up:.88,speed:.69,bounce:.51,drag:.54},
  {kind:'ball',color:'cream',route:'hole',depth:.69,x:.19,up:.92,speed:.94,bounce:.33,drag:.26},
  {kind:'plush',color:'aqua',route:'hole',depth:.52,x:.19,up:.58,speed:1.03,bounce:.11,drag:.43}
];
const shutter=s.shutter??={openness:0,opening:false,x:0,z:0};
s.index??=0;
s.direction??=1;
s.pause??=0;
s.carry??=0;
s.glow??=0;
s.glow+=(clamp(a.level??0,0,1)-s.glow)*(1-Math.exp(-dt*1.35));

function launch(direction){
  s.index=(s.index+1+Math.floor(random()*(scenes.length-1)))%scenes.length;
  const scene={...scenes[s.index]};
  scene.up*=.8+.26*random();
  scene.speed*=.88+.18*random();
  if(scene.kind==='ball' && random()<.30){
    Object.assign(scene,{route:'rest',depth:.42,x:.28,up:.62,speed:.59,drag:.42});
  }else if(scene.route==='hole'){
    scene.x=random()*.44-.14;
    scene.depth=.32+random()*.42;
  }else{
    Object.assign(scene,{route:'run',depth:.22+random()*.14,speed:.41,drag:0});
  }
  s.direction=-direction;
  const startX=-direction*(.62+.10*size/w), startZ=.045;
  const endX=direction*(scene.route==='run'?1.04:scene.x);
  const endZ=scene.depth;
  s.body={
    ...scene,direction,startX,startZ,dx:endX-startX,dz:endZ-startZ,
    progress:0,y:.035,vy:scene.up,
    angle:0,spin:direction*(scene.kind==='plush'?1.8:5),compression:0,
    radius:scene.kind==='plush'?.084:.070,age:0,rest:0,falling:false
  };
  Object.assign(shutter,{openness:0,opening:scene.route==='hole',x:endX,z:endZ});
}

function position(body,progress=body.progress){
  return {x:body.startX+body.dx*progress,z:body.startZ+body.dz*progress};
}

function mouth(){
  const {x,z,openness}=shutter;
  const open=openness*openness*(3-2*openness);
  const near=project(x,z-.145*open),far=project(x,z+.145*open),center=project(x,z);
  return {x:center.x,y:(near.y+far.y)/2,rx:.158*size*center.scale*open,ry:(near.y-far.y)/2};
}

function fitsHole(body,progress=body.progress){
  if(shutter.openness===0)return false;
  const opening=mouth(), point=position(body,progress), foot=project(point.x,point.z);
  const insetX=opening.rx-body.radius*size*foot.scale;
  const insetY=opening.ry*.72;
  return insetX>0 && ((foot.x-opening.x)/insetX)**2+((foot.y-opening.y)/insetY)**2<=1;
}

function finish(pause){
  s.body=null;
  s.pause=pause;
  shutter.opening=false;
}

function advance(){
  const goal=shutter.opening?1:0;
  shutter.openness+=clamp(goal-shutter.openness,-step*1.9,step*1.9);
  if(!s.body){
    s.pause-=step;
    if(s.pause<=0)launch(s.direction);
    return;
  }
  const body=s.body;
  if(body.pickup){
    body.pickup.time+=step;
    if(body.pickup.time>=body.pickup.approach+body.pickup.depart)finish(2.6);
    return;
  }

  const next=body.progress+body.speed*step;
  if(body.falling){
    // The far wall of the opening can catch horizontal motion during the fall.
    if(fitsHole(body,next))body.progress=next;
    else body.speed=0;
    body.vy-=gravity*step;
    body.y+=body.vy*step;
    body.angle+=body.spin*step;
    if(body.y<-body.radius*2.6)finish(1.6);
    return;
  }

  body.progress=next;
  if(body.route==='run' && next>=1){finish(1.8);return;}
  body.compression*=Math.exp(-step*29);
  if(body.y>0 || body.vy>0){
    body.angle+=body.spin*step;
    body.vy-=gravity*step;
    body.y+=body.vy*step;
    if(body.y<=0){
      body.y=0;
      if(fitsHole(body)){
        body.falling=true;
        return;
      }
      const impact=-body.vy;
      body.vy=impact*body.bounce>.17?impact*body.bounce:0;
      body.compression=Math.min(body.kind==='plush'?.24:.11,impact*.11);
      body.speed*=body.kind==='plush'?.93:.96;
    }
  }else{
    if(fitsHole(body)){
      body.falling=true;
      return;
    }
    body.speed=Math.max(0,body.speed-body.drag*step);
    const rolling=body.direction*body.speed*Math.hypot(body.dx*w/size,body.dz)/body.radius;
    body.spin=body.kind==='ball'?rolling:body.direction*body.speed;
    body.angle+=body.spin*step;
  }

  if(body.speed===0 && body.y===0 && body.vy===0){
    body.rest+=step;
    if(body.rest<1.25)return;
    const point=position(body);
    if(body.route==='rest'){
      // Approach the ball from the opposite edge, then carry it across the scene.
      const from=-body.direction*(.66+.815*point.z);
      const to=-from;
      body.pickup={
        time:0,point,from,to,
        approach:Math.abs(point.x-from)/.17,
        depart:Math.abs(to-point.x)/.15
      };
    }else{
      // A toy that misses the hatch rolls all the way offstage.
      shutter.opening=false;
      Object.assign(body,{route:'run',startX:point.x,startZ:point.z,progress:0,
        dx:body.direction*(.72+.815*point.z)-point.x,dz:0,speed:.26,drag:0});
    }
  }
}

const travel=Math.max(0,Math.min(.15,a.dt??dt));
s.ambientTime=(s.ambientTime??0)+travel*(a.reducedMotion?.35:1)*(a.presetParams?.ambientPace??1);
if(a.mouse?.clicked)launch((a.mouse.nx??.5)>.5?-1:1);
s.carry+=travel;
while(s.carry>=step){advance();s.carry-=step;}

function ellipse(x,y,rx,ry,color,angle=0){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,tau);
  ctx.fillStyle=color;ctx.fill();
}

function shade(radius,colors){
  const gradient=ctx.createRadialGradient(-radius*.35,-radius*.43,0,0,0,radius*1.1);
  gradient.addColorStop(0,colors[0]);gradient.addColorStop(.39,colors[1]);
  gradient.addColorStop(.78,colors[2]);gradient.addColorStop(1,colors[3]);
  return gradient;
}

function drawToy(body,r){
  const colors=palettes[body.color];
  if(body.kind==='ball'){
    ellipse(0,0,r,r,shade(r,colors));
    ctx.save();ctx.clip();ctx.rotate(body.angle);
    ctx.strokeStyle=colors[3];ctx.globalAlpha=.41;ctx.lineWidth=r*.075;
    ctx.beginPath();ctx.ellipse(-r*.35,0,r*.40,r*1.23,.40,0,tau);ctx.stroke();
    ctx.restore();
    return;
  }
  if(body.kind==='plush'){
    ctx.rotate(Math.sin(body.angle)*.34);
    for(const side of [-1,1]){
      ellipse(side*r*.49,-r*.57,r*.26,r*.23,colors[2]);
      ellipse(side*r*.50,-r*.58,r*.15,r*.13,colors[1]);
      ellipse(side*r*.59,r*.17,r*.37,r*.23,colors[2],side*.52);
      ellipse(side*r*.37,r*.64,r*.32,r*.29,colors[1],side*.22);
    }
    ellipse(0,r*.34,r*.53,r*.51,shade(r,colors));
    ellipse(0,-r*.27,r*.59,r*.51,shade(r,colors));
    ellipse(0,-r*.09,r*.29,r*.21,colors[0]);
    for(const side of [-1,1])ellipse(side*r*.23,-r*.34,r*.054,r*.069,'#252640');
    ellipse(0,-r*.16,r*.087,r*.059,'#493450');
    ctx.strokeStyle=colors[3];ctx.lineWidth=r*.024;
    ctx.setLineDash([r*.035,r*.040]);
    ctx.beginPath();ctx.ellipse(0,r*.40,r*.26,r*.30,0,.15,Math.PI-.15);ctx.stroke();
    return;
  }

  ctx.scale(body.direction,1);
  ctx.rotate(-body.direction*body.angle);
  const wing=Math.sin(body.age*tau*body.flap);
  ctx.fillStyle=colors[2];ctx.beginPath();
  ctx.moveTo(-r*.37,.16*r);ctx.lineTo(-r*1.31,.10*r);ctx.lineTo(-r*.93,.49*r);ctx.fill();
  ellipse(-r*.21,r*.25,r*.83,r*.48,shade(r,colors),-.12);
  ellipse(r*.43,.01*r,r*.40,r*.37,colors[0]);
  ctx.fillStyle='#ebc456';ctx.beginPath();ctx.moveTo(r*.72,-r*.06);
  ctx.lineTo(r*1.12,r*.03);ctx.lineTo(r*.73,r*.15);ctx.fill();
  ellipse(r*.54,-r*.07,r*.056,r*.063,'#17274c');
  ctx.fillStyle=colors[2];ctx.beginPath();ctx.moveTo(r*.23,r*.10);
  ctx.quadraticCurveTo(-r*.10,r*(.20-wing*.95),-r*.88,r*(.28-wing*1.66));
  ctx.quadraticCurveTo(-r*.74,r*(.47-wing*.74),-r*.29,r*.48);
  ctx.quadraticCurveTo(r*.04,r*.45,r*.23,r*.10);ctx.fill();
}

function drawBody(body){
  const point=position(body);
  const foot=project(point.x,point.z),r=body.radius*size*foot.scale;
  if(!body.falling){
    const lift=Math.max(0,body.y);
    const opacity=body.kind==='bird'?.15:.48;
    ellipse(foot.x,foot.y,r*(1+.95*lift),r*(.18+.21*lift),
      'rgba(6,13,43,'+(opacity*Math.exp(-2.9*lift))+')');
  }
  ctx.save();
  if(body.falling && body.y<0){
    // Keep the portion above floor level visible while the rest passes inside.
    const {x,y,rx,ry}=mouth();
    ctx.beginPath();
    ctx.rect(0,0,w,foot.y);
    ctx.moveTo(x+rx,y);
    ctx.ellipse(x,y,rx,ry,0,0,tau);
    ctx.clip();
  }
  const squish=1-body.compression;
  const y=foot.y-body.y*size*foot.scale-r*squish;
  ctx.translate(foot.x,y);ctx.scale(1/Math.sqrt(squish),squish);
  drawToy(body,r);
  if(body.payload){
    ctx.translate(r*1.03,body.payload.radius*size*foot.scale+r*.03);
    drawToy(body.payload,body.payload.radius*size*foot.scale);
  }
  ctx.restore();
}

function drawPickup(body){
  const {time,point,from,to,approach,depart}=body.pickup;
  const carrying=time>=approach;
  const u=clamp(carrying?(time-approach)/depart:time/approach,0,1);
  const ease=carrying?u*u*(2-u):u+u*u*(1-u);
  const x=carrying?point.x+(to-point.x)*ease:from+(point.x-from)*ease;
  const radius=.082;
  const lift=carrying?.66*calm(Math.min(1,u*1.55)):.59*(1-calm(u));
  const direction=body.direction;
  // Align the beak with the top of the ball at contact.
  const beakOffset=radius*1.03;
  drawBody({
    kind:'bird',color:'cream',direction,
    startX:x-direction*beakOffset*size/w,startZ:point.z,dx:0,dz:0,progress:0,
    y:lift+2*body.radius-radius*1.03,radius,age:time,flap:1.15,angle:0,compression:0,
    payload:carrying?{...body,angle:0}:null
  });
  if(!carrying)drawBody(body);
}

function drawDistantBirds(time){
  ctx.save();
  ctx.globalAlpha=.59;
  for(const [offset,period,direction,depth,color,radius] of [
    [8,59,1,1.62,'aqua',.047],[31,79,-1,2.15,'cream',.040]
  ]){
    const progress=((time+offset)%period)/period;
    const edge=.65+.815*depth;
    const z=depth+.18*Math.sin(Math.PI*progress);
    drawBody({
      kind:'bird',color,direction,startX:-direction*edge,startZ:z,
      dx:2*direction*edge,dz:0,progress,
      y:.82+.09*Math.sin(tau*progress),radius,age:time,flap:.78,
      angle:.04*Math.cos(tau*progress),compression:0
    });
  }
  ctx.restore();
}

function drawAnts(time){
  const cycle=time%74;
  for(let index=0;index<5;index++){
    const x=-.85+(cycle-index*1.9)*.027;
    const z=.16+.045*Math.sin(x*5);
    const point=project(x,z);
    const r=.0058*size*point.scale;
    if(point.x<-r*6 || point.x>w+r*6)continue;
    const ahead=project(x+.01,.16+.045*Math.sin((x+.01)*5));
    ctx.save();
    ctx.translate(point.x,point.y);
    ctx.rotate(Math.atan2(ahead.y-point.y,ahead.x-point.x));
    ctx.strokeStyle='#7285a5';
    ctx.lineWidth=r*.28;
    ctx.lineCap='round';
    ctx.beginPath();
    for(let leg=-1;leg<=1;leg++){
      const stride=.48*Math.sin(time*9+leg*Math.PI+index);
      ctx.moveTo(r*(leg+stride-.35),-r*1.52);
      ctx.lineTo(r*leg,0);
      ctx.lineTo(r*(leg-stride-.35),r*1.52);
    }
    ctx.moveTo(r,r*.2);ctx.lineTo(r*2.7,r*.9);
    ctx.moveTo(r,-r*.2);ctx.lineTo(r*2.7,-r*.9);
    ctx.stroke();
    ellipse(-r*1.32,0,r*.92,r*.68,'#8999b4');
    ellipse(0,0,r*.57,r*.46,'#8394b0');
    ellipse(r*1.05,0,r*.54,r*.48,'#a2adc1');
    ctx.restore();
  }
}

ctx.save();
const sky=ctx.createLinearGradient(0,0,0,h);
sky.addColorStop(0,'#111b54');sky.addColorStop(.32,'#192d6b');
sky.addColorStop(.72,'#1a3778');sky.addColorStop(1,'#233d68');
ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
const poolX=w*(.5+(a.presetParams?.dogPoolSwayX??.014)*Math.sin(s.ambientTime*.17));
const poolY=h*(.54+(a.presetParams?.dogPoolSwayY??.009)*Math.sin(s.ambientTime*.11+1.2));
const pool=ctx.createRadialGradient(poolX,poolY,0,poolX,poolY,Math.max(w,h)*.54);
pool.addColorStop(0,'rgba(106,163,252,'+Math.min(1,(.19+s.glow*.065)*(a.presetParams?.poolLight??1))+')');
pool.addColorStop(1,'rgba(106,163,252,0)');
ctx.fillStyle=pool;ctx.fillRect(0,0,w,h);

if(shutter.openness>0){
  const {x,y,rx,ry}=mouth();
  ellipse(x,y,rx*1.09,ry*1.12,'#5678ad');
  ellipse(x,y,rx,ry,'#0b173c');
  ellipse(x,y+ry*.19,rx*.90,ry*.70,'#070e27');
}

drawDistantBirds(s.ambientTime);
drawAnts(s.ambientTime);
if(s.body?.pickup)drawPickup(s.body);
else if(s.body)drawBody(s.body);
ctx.restore();
