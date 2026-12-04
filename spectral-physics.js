(() => {
'use strict';
const TAU = Math.PI * 2;
const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
const bands = [
  [30, 110, '#ff89a3'], [110, 280, '#ffd67f'], [280, 720, '#9bf3db'],
  [720, 1800, '#84adff'], [1800, 4600, '#c2a4ff'], [4600, 14000, '#f39bf5']
];
function readBands(a, levels, dt) {
  const hz = a.binHz || 48000 / (a.spectrum.length * 2);
  const volume = Math.min(1, Math.sqrt(Math.max(0, a.level || 0) * 12));
  for (let i = 0; i < bands.length; i++) {
    const [low, high] = bands[i];
    let max = 0, sum = 0, count = 0;
    const start = Math.max(1, Math.floor(low / hz));
    const end = Math.min(a.spectrum.length, Math.max(start + 1, Math.floor(high / hz)));
    for (let j = start; j < end; j++) {
      const bin = a.spectrum[j];
      max = Math.max(max, bin); sum += bin * bin; count++;
    }
    const target = volume * Math.max(0, max * .68 + Math.sqrt(sum / Math.max(1, count)) * .32 - .025);
    levels[i] += (target - levels[i]) * (1 - Math.exp(-dt * (target > levels[i] ? 22 : 8)));
  }
}

function createMill(circuit) {
  const mode = circuit ? 'circuit' : 'mill';
  const levels = bands.map(() => 0);
  const audioBands = bands.map(([, , color]) => ({color, level:0, credit:0}));
  let ctx, mill, accumulator = 0;
  const W=560,H=620;
  const wheels=[{x:209,y:337,direction:1},{x:351,y:337,direction:-1}];
  const belt={start:44,end:167,y:114};
  const ramp={dx:95,dy:131,length:Math.hypot(95,131)};
  let balls=[], chips=[], time=0, limit=24, firstBand=0;
  let baseline=0, stable=0, fps=0, elapsed=0, frames=0, cooldown=0, slowWindows=0;
  const view={scale:1,x:0,y:0};
  function spawn(band){
    if(balls.length>=limit)return;
    const side=Math.random()<.5?1:-1;
    const route=mode==='circuit'?side:0;
    const origin=56+Math.random()*90;
    const x=route?(side===1?origin:W-origin):62+Math.random()*436;
    const r=4+band.level*10+Math.random()*1.5;
    balls.push({x,y:-view.y/view.scale-r-12-Math.random()*50,r,
      vx:route?0:(Math.random()-.5)*62,vy:20+Math.random()*40,c:band.color,route,segment:'drop'});
  }
  function resetPhysics(){
    balls=[];chips=[];time=0;limit=24;accumulator=0;
    baseline=0;elapsed=0;frames=0;stable=0;cooldown=0;slowWindows=0;
    for(const band of audioBands)band.credit=0;
  }
  function monitor(rawDt){
    if(rawDt<=0 || rawDt>.25 || document.hidden)return;
    elapsed+=rawDt;frames++;
    if(elapsed<1.2)return;
    fps=frames/elapsed;
    const interval=elapsed;
    elapsed=0;frames=0;
    if(!baseline || (!balls.length && !chips.length))baseline=Math.max(baseline,fps);
    const target=Math.min(60,baseline)*.9;
    if((balls.length || chips.length)){
      slowWindows=fps<target ? slowWindows+1 : 0;
      if(slowWindows>=2){
        limit=Math.max(8,Math.floor(limit*(fps<target*.72?.72:.86)));
        cooldown=12;stable=0;slowWindows=0;
      }else if(fps>=target && levels.some(level=>level>.025)){
        cooldown=Math.max(0,cooldown-interval);
        if(cooldown===0 && (stable+=interval)>=2.4){
          limit=Math.min(640,limit+Math.max(4,Math.ceil(limit*.12)));
          stable=0;
        }
      }
    }
  }
  function advanceRoute(b,dt){
    const side=b.route;
    const localX=side===1?b.x:W-b.x;
    if(b.segment==='drop'){
      if(b.y+b.r<belt.y)return;
      b.y=belt.y-b.r;
      b.distance=Math.max(0,localX-belt.start);
      b.speed=30;
      b.segment='belt';
    }
    if(b.segment==='belt'){
      b.speed=Math.min(b.speed+350*dt,113);
      b.distance+=b.speed*dt;
      if(b.distance>=belt.end-belt.start){
        b.distance-=belt.end-belt.start;
        b.segment='ramp';
      }else{
        b.x=side===1?belt.start+b.distance:W-belt.start-b.distance;
        b.y=belt.y-b.r;
        return;
      }
    }
    b.speed+=650*ramp.dy/ramp.length*dt;
    b.distance+=b.speed*dt;
    const t=clamp(b.distance/ramp.length,0,1), x=belt.end+t*ramp.dx;
    b.x=side===1?x:W-x;
    b.y=belt.y+t*ramp.dy-b.r;
    if(t===1){
      b.route=0;
      b.vx=side*b.speed*ramp.dx/ramp.length;
      b.vy=b.speed*ramp.dy/ramp.length;
    }
  }
  function shatter(b){
    for(let i=0;i<6;i++) chips.push({x:b.x,y:b.y,r:2+Math.random()*2.5,vx:(Math.random()-.5)*195,vy:65+Math.random()*120,a:Math.random()*TAU,spin:(Math.random()-.5)*12,c:b.c,life:3.4+Math.random()*2});
  }
  function rail(b,left,right){
    if(b.x-b.r<left){b.x=left+b.r;b.vx=Math.max(28,-b.vx*.56);}
    if(b.x+b.r>right){b.x=right-b.r;b.vx=Math.min(-28,-b.vx*.56);}
  }
  function step(dt){
    time+=dt;
    firstBand=(firstBand+1)%audioBands.length;
    for(let i=0;i<audioBands.length;i++){
      const band=audioBands[(firstBand+i)%audioBands.length];
      if(band.level<.025){band.credit=0;continue;}
      band.credit+=band.level*(3+limit*.82)*dt;
      while(band.credit>=1){
        spawn(band);
        band.credit--;
      }
    }
    for(const b of balls){
      if(!b.route || b.segment==='drop'){
        b.vy+=650*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
      }
      if(b.route){advanceRoute(b,dt);continue;}
      const taper=clamp((b.y-85)/210,0,1);
      rail(b,52+78*taper,508-78*taper);
      for(const wheel of wheels){
        const dx=b.x-wheel.x,dy=b.y-wheel.y,d=Math.hypot(dx,dy)||.001;
        const nx=dx/d,ny=dy/d;
        const tooth=Math.cos(16*(Math.atan2(dy,dx)-wheel.direction*time*2.4));
        const limit=64+3*tooth+b.r;
        if(d>=limit)continue;
        b.x=wheel.x+nx*limit;b.y=wheel.y+ny*limit;
        const vn=b.vx*nx+b.vy*ny;
        if(vn<0){b.vx-=1.12*vn*nx;b.vy-=1.12*vn*ny;}
        b.vx-=ny*wheel.direction*155*dt*11;
        b.vy+=nx*wheel.direction*155*dt*11;
      }
    }
    const cells=new Map();
    for(const b of balls){
      if(b.route)continue;
      const cx=Math.floor(b.x/32),cy=Math.floor(b.y/32);
      for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++){
        const neighbors=cells.get(x+y*64);
        if(!neighbors)continue;
        for(const a of neighbors){
          const dx=b.x-a.x,dy=b.y-a.y,limit=a.r+b.r,d2=dx*dx+dy*dy;
          if(d2>=limit*limit)continue;
          const d=Math.sqrt(d2),nx=d?dx/d:1,ny=d?dy/d:0,push=(limit-d)*.5;
          a.x-=nx*push;a.y-=ny*push;b.x+=nx*push;b.y+=ny*push;
          const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
          if(vn<0){a.vx+=vn*nx*.62;a.vy+=vn*ny*.62;b.vx-=vn*nx*.62;b.vy-=vn*ny*.62;}
        }
      }
      const key=cx+cy*64;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(b);
    }
    balls=balls.filter(b=>{
      if((b.y>311&&Math.abs(b.x-280)<24)||b.y>390){shatter(b);return false;}
      return true;
    });
    for(const c of chips){
      c.life-=dt;c.vy+=480*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.a+=c.spin*dt;
      rail(c,91,469);
      if(c.y>562-c.r){c.y=562-c.r;c.vy=-Math.abs(c.vy)*.28;c.vx*=.89;c.spin*=.89;}
    }
    chips=chips.filter(c=>c.life>0).slice(-Math.max(140,limit*6));
  }
  function path(points){
    ctx.beginPath();ctx.moveTo(...points[0]);for(const point of points.slice(1))ctx.lineTo(...point);
  }
  function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,TAU);}
  function drawMill(){
    const scale=Math.min(mill.width/W,mill.height/H);
    Object.assign(view,{scale,x:(mill.width-W*scale)/2,y:(mill.height-H*scale)/2});
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#100d1e';ctx.fillRect(0,0,mill.width,mill.height);
    ctx.setTransform(scale,0,0,scale,view.x,view.y);
    ctx.fillStyle='#252038';
    for(let y=22;y<H;y+=20)for(let x=20;x<W;x+=20)ctx.fillRect(x,y,1.5,1.5);
    ctx.lineJoin='round';ctx.lineCap='round';
    ctx.strokeStyle='#48415e';ctx.lineWidth=7;
    if(mode==='circuit'){
      for(const side of [1,-1]){
        ctx.save();
        if(side<0){ctx.translate(W,0);ctx.scale(-1,1);}
        path([[belt.start,belt.y],[belt.end,belt.y],[belt.end+ramp.dx,belt.y+ramp.dy]]);
        ctx.strokeStyle='#5b5273';ctx.lineWidth=7;ctx.stroke();
        ctx.strokeStyle='#99d2c4';ctx.lineWidth=3;
        path([[belt.start,belt.y],[belt.end,belt.y]]);
        ctx.setLineDash([4,9]);ctx.lineDashOffset=-time*113;ctx.stroke();
        ctx.setLineDash([]);
        for(const x of [belt.start,belt.end]){
          circle(x,belt.y+11,8);ctx.fillStyle='#5b5273';ctx.fill();
          circle(x,belt.y+11,3);ctx.fillStyle='#99d2c4';ctx.fill();
        }
        ctx.restore();
      }
    }else{
      path([[52,85],[130,295],[130,350]]);ctx.stroke();
      path([[508,85],[430,295],[430,350]]);ctx.stroke();
    }
    ctx.fillStyle='#211d33';ctx.strokeStyle='#48415e';ctx.lineWidth=4;
    path([[88,510],[88,548],[100,565],[460,565],[472,548],[472,510]]);ctx.fill();ctx.stroke();
    for(const wheel of wheels){
      ctx.save();ctx.translate(wheel.x,wheel.y);ctx.rotate(wheel.direction*time*2.4);
      ctx.fillStyle=wheel.direction>0?'#854eb3':'#5d63ae';
      ctx.strokeStyle='#e4b9ff';ctx.lineWidth=1.7;ctx.beginPath();
      for(let i=0;i<64;i++){
        const a=i*TAU/64,r=i%4===0||i%4===3?62:68;
        if(i===0)ctx.moveTo(r,0);else ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
      }
      ctx.closePath();ctx.fill();ctx.stroke();
      circle(0,0,47);ctx.fillStyle='#25213d';ctx.fill();ctx.stroke();
      for(let i=0;i<8;i++){ctx.rotate(TAU/8);circle(35,0,3);ctx.fillStyle='#c6a9ed';ctx.fill();}
      circle(0,0,14);ctx.fillStyle='#ac91d3';ctx.fill();
      path([[-7,0],[7,0]]);ctx.strokeStyle='#312747';ctx.lineWidth=3;ctx.stroke();
      ctx.restore();
    }
    for(const b of balls){
      circle(b.x,b.y,b.r);ctx.fillStyle=b.c;ctx.fill();
      circle(b.x-b.r*.28,b.y-b.r*.31,b.r*.22);ctx.fillStyle='#fff9';ctx.fill();
    }
    for(const c of chips){
      ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.a);
      ctx.globalAlpha=clamp(c.life,0,1);
      ctx.fillStyle=c.c;ctx.fillRect(-c.r,-c.r*.55,c.r*2,c.r*1.1);ctx.restore();
    }
  }

  return {
    render(p, a) {
      ctx = p.drawingContext;
      mill = ctx.canvas;
      const dt = Math.max(0, Math.min(.05, a.analysisDt ?? a.dt ?? 0));
      if (a.keyboard?.pressed('KeyN')) resetPhysics();
      readBands(a, levels, dt);
      for (let i = 0; i < levels.length; i++) audioBands[i].level = levels[i];
      ctx.save();
      try {
        drawMill();
        if (a.showHUD) {
          ctx.setTransform(mill.width / p.width, 0, 0, mill.height / p.height, 0, 0);
          ctx.fillStyle = '#c8bbd9';
          ctx.font = '14px system-ui';
          ctx.fillText(Math.round(fps || 0) + ' FPS · ' + balls.length + ' / ' + limit + ' bolinhas', 20, p.height - 24);
        }
      } finally { ctx.restore(); }
      accumulator += dt;
      while (accumulator >= 1/120) { step(1/120); accumulator -= 1/120; }
      monitor((p.deltaTime || 0) / 1000);
    }
  };
}
window.avsSpectralDraw = {bands, readBands, createMill};
})();
