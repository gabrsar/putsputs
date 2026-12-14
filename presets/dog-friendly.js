// @putsputs-sharp-canvas
// Ruby · Brinquedos no palco azul. Clique para lançar o próximo.
const {width:w,height:h}=p;
const ctx=p.drawingContext, size=Math.min(w,h), tau=Math.PI*2;
const dt=Math.max(0,Math.min(.1,a.analysisDt??1/60));
const step=1/120, gravity=2.65, backDepth=1.09;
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
  {kind:'ball',color:'yellow',route:'back',up:1.22,speed:.72,bounce:.61,drag:.32},
  {kind:'ball',color:'blue',route:'back',up:.78,speed:.72,bounce:.77,drag:.27},
  {kind:'ball',color:'yellow',route:'hole',depth:.56,x:.13,up:.74,speed:.97,bounce:.46,drag:.28},
  {kind:'bird',color:'cream',depth:.29,speed:.48,lift:.20,flap:4.6},
  {kind:'plush',color:'cream',route:'back',up:.46,speed:.94,bounce:.12,drag:.36},
  {kind:'ball',color:'blue',route:'rest',depth:.37,x:.18,up:.88,speed:.69,bounce:.51,drag:.54},
  {kind:'ball',color:'cream',route:'hole',depth:.69,x:.19,up:.92,speed:.94,bounce:.33,drag:.26},
  {kind:'bird',color:'aqua',depth:.44,speed:.59,lift:.27,flap:5.4},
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
  const random=()=>a.rand?a.rand(0,1):Math.random();
  s.index=(s.index+1+Math.floor(random()*(scenes.length-1)))%scenes.length;
  const scene={...scenes[s.index]};
  const roll=random();
  if(scene.kind==='bird'){
    scene.lift=.12+.19*random();scene.depth=.16+.38*random();
    scene.flap=3.4+3*random();scene.speed=.33+.28*random();
    scene.route=roll<.33?'dive':roll<.66?'skip':'glide';
  }else{
    scene.up*=.8+.42*random();scene.speed*=.88+.26*random();
    if(roll<.4){
      scene.route='run';scene.depth=.13+.28*random();scene.speed=.43+.26*random();scene.drag=0;
    }else if(scene.route==='hole'){
      scene.x=random()*.44-.14;scene.depth=.32+random()*.42;
    }
  }
  s.direction=-direction;
  const startX=-direction*(scene.kind==='bird'?1.42:.62);
  const startZ=scene.kind==='bird'?scene.depth:.045;
  const endX=scene.route==='dive'?direction*(random()*.5-.2):
    scene.route==='run'?direction*1.35:scene.kind==='bird'?-startX:direction*(scene.x??0);
  const endZ=scene.kind==='bird'?scene.depth+.18:(scene.depth??1.24);
  s.body={
    ...scene,direction,startX,startZ,dx:endX-startX,dz:endZ-startZ,
    progress:0,y:scene.kind==='bird'?.31:.035,vy:scene.up??0,
    angle:0,spin:direction*(scene.kind==='plush'?1.8:5),compression:0,
    radius:scene.kind==='plush'?.084:.070,age:0,rest:0,falling:false
  };
  Object.assign(shutter,{openness:0,opening:scene.route==='hole'||scene.route==='dive',x:endX,z:endZ});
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
  body.age+=step;
  if(body.age>12){finish(.35);return;}
  if(body.kind==='bird'&&!body.falling){
    body.progress+=body.speed*step;
    const u=clamp(body.progress,0,1);
    body.y=.31-body.lift*Math.sin(Math.PI*u)+.16*u;
    body.angle=body.direction*(-body.lift*Math.PI*Math.cos(Math.PI*u)+.16)*.42;
    if(body.route==='dive'){
      body.y=.34*(1-u*u)+.07*Math.sin(2*Math.PI*u);
      if(u===1){body.progress=1;body.falling=true;body.vy=-.32;body.speed=0;}
    }else{
      if(body.route==='skip')body.y=.025+.26*Math.abs(Math.cos(3*Math.PI*u));
      if(u===1)finish(.22+body.depth*.9);
    }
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
    if(body.y<-body.radius*2.6)finish(.70);
    return;
  }

  body.progress=next;
  if(body.route==='run'){
    if(next>=1){finish(.32);return;}
    if(!body.y&&!body.vy){
      body.speed=Math.min(1.12,body.speed+step*.85);
      if(body.kind==='plush')body.vy=.39;
    }
  }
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

  if(body.route==='back' && body.progress>=1)finish(.32);
  if(body.speed===0 && body.y===0 && body.vy===0){
    body.rest+=step;
    if(body.rest>=.85 && !body.restHatch){
      body.restHatch=true;
      shutter.opening=false;
    }
    if(body.restHatch && shutter.openness===0){
      Object.assign(shutter,position(body),{opening:true});
    }
  }
}

if(a.mouse?.clicked)launch((a.mouse.nx??.5)>.5?-1:1);
s.carry+=dt;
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
  ctx.restore();
}

function drawScreen(){
  const back=project(0,backDepth),base=size*back.scale;
  const width=base*.34,height=base*.55,x=back.x-width/2;
  ellipse(back.x,back.y+base*.014,width*.60,base*.044,'rgba(9,20,55,.38)');
  const cloth=ctx.createLinearGradient(x,0,x+width,0);
  cloth.addColorStop(0,'#244a8f');cloth.addColorStop(.16,'#446bb0');
  cloth.addColorStop(.32,'#263e78');cloth.addColorStop(.68,'#344e91');
  cloth.addColorStop(.87,'#486fb4');cloth.addColorStop(1,'#233f81');
  ctx.beginPath();ctx.roundRect(x,back.y-height,width,height,base*.028);
  ctx.fillStyle=cloth;ctx.fill();ctx.strokeStyle='#6d93ce';ctx.lineWidth=Math.max(1,base*.007);ctx.stroke();
}

ctx.save();
const sky=ctx.createLinearGradient(0,0,0,h);
sky.addColorStop(0,'#111b54');sky.addColorStop(.32,'#192d6b');
sky.addColorStop(.72,'#1a3778');sky.addColorStop(1,'#233d68');
ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
const pool=ctx.createRadialGradient(w*.5,h*.54,0,w*.5,h*.54,Math.max(w,h)*.54);
pool.addColorStop(0,'rgba(106,163,252,'+(.19+s.glow*.065)+')');
pool.addColorStop(1,'rgba(106,163,252,0)');
ctx.fillStyle=pool;ctx.fillRect(0,0,w,h);

if(shutter.openness>0){
  const {x,y,rx,ry}=mouth();
  ellipse(x,y,rx*1.09,ry*1.12,'#5678ad');
  ellipse(x,y,rx,ry,'#0b173c');
  ellipse(x,y+ry*.19,rx*.90,ry*.70,'#070e27');
}

const behindScreen=s.body && position(s.body).z>backDepth;
if(behindScreen)drawBody(s.body);
drawScreen();
if(s.body && !behindScreen)drawBody(s.body);
ctx.restore();
