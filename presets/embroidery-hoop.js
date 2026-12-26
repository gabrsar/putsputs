// @putsputs-sharp-canvas
// @element-color 161
// Bordado · as linhas de cada faixa de áudio costuram o mesmo desenho de linho.
const model=a.presetParams?.stitchMode??0;
const pace=a.presetParams?.stitchSpeed??1;
const threadWidth=(a.presetParams?.threadWidth??1);
s.clearDrawing??=()=>{
 if(s.bloom){s.raster.stitches.length=0;return;}
 const cloth=s.cloth;
 cloth.stitches.length=cloth.painted=0;
 cloth.canvas.width=0;
 if(cloth.landscape&&cloth.route===cloth.landscape.length)cloth.route=0;
};
s.bloom=!!(model&1);
if(model&1){
 drawBloom();
 return;
}
const {width:w,height:h}=p;
const ctx=p.drawingContext,tau=Math.PI*2,radius=Math.min(w,h)*.39;
const cx=w*.5,cy=h*.5,dt=Math.min(.05,a.dt??1/60);
const clamp=v=>Math.max(0,Math.min(1,v));
const ranges=[[25,170],[170,540],[540,1750],[1750,5300],[5300,18000]];
const palette=[['#a85343','#e1a08a'],['#3f6b64','#96b7a1'],['#936a2e','#dfbc75'],['#4c6191','#9ba9cc'],['#72445e','#bf8da5']];
const groups=Object.values(a.groups??{}).filter(group=>group.enabled);
const energy=ranges.map(([lo,hi])=>{
 let weight=0,value=0;
 for(const group of groups){
  const overlap=Math.log(Math.max(lo,Math.min(hi,group.high))/Math.max(lo,group.low));
  if(overlap<=0)continue;
  const level=a.visualLevel?.(group.db??-120)??clamp(((group.db??-120)+80)/55);
  value+=level*overlap;weight+=overlap;
 }
 return value/Math.max(.001,weight);
});
const bezier=(from,a,b,to,t)=>{
 const u=1-t;
 return [
  u*u*u*from[0]+3*u*u*t*a[0]+3*u*t*t*b[0]+t*t*t*to[0],
  u*u*u*from[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t*t*t*to[1],
 ];
};
const design=motif=>{
 const lean=[-.10,.08,.16,-.19,.03,.13][motif],tip=[lean,-.41],base=[-.04,.64];
 const stem=t=>bezier(base,[-.11,.24],[.19,-.28],tip,t);
 const petal=(at,sign,width,height)=>[
  [at,[at[0]+sign*width*.38,at[1]-height*.70],[at[0]+sign*width*.86,at[1]-height*.92],[at[0]+sign*width,at[1]-height]],
  [[at[0]+sign*width,at[1]-height],[at[0]+sign*width*.98,at[1]-height*.4],[at[0]+sign*width*.48,at[1]+height*.11],at],
 ];
 const flower=(start,count,scale)=>Array.from({length:count},(_,i)=>{
  const a=start+i*Math.PI*2/count,cs=Math.cos(a),sn=Math.sin(a);
  const turn=([x,y])=>[tip[0]+scale*(x*cs-y*sn),tip[1]+scale*(x*sn+y*cs)];
  return [[tip,turn([.19,-.14]),turn([.44,-.17]),turn([.48,0])],
          [turn([.48,0]),turn([.44,.16]),turn([.18,.15]),tip]];
 }).flat();
 const petals=[5,8,6,4,9,7][motif];
 const tilt=motif*.27;
 const wide=motif%2===0;
 return [
  {curves:[[base,[-.11,.24],[.19,-.28],tip]],steps:128,delay:0},
  {curves:[...petal(stem(.16),-1,wide ? .51:.33,.19),...petal(stem(.45),-1,.38,.25)],steps:150,delay:.16},
  {curves:[...petal(stem(.29),1,.44,.23),...petal(stem(.57),1,wide ? .32:.48,.17)],steps:150,delay:.29},
  {curves:flower(tilt,petals,.87),steps:petals*65,delay:.78},
  {curves:flower(tilt+Math.PI/petals,petals,wide ? .55:.42),steps:petals*41,delay:1},
 ];
};
function landscape(){
 const paths=[];
 const add=(points,band,weight=.007)=>paths.push({points,band,weight});
 const flower=(x,y,r,n,band)=>{
  const petal=theta=>r*(.72+.28*Math.cos(theta*n));
  add([[x,y+r],[x+.04,y+r+.12],[x-.03,.58]],1,.008);
  for(let j=0;j<n;j++){
   const direction=j/n*tau;
   const tip=[x+r*Math.cos(direction),y+r*Math.sin(direction)];
   const edge=Array.from({length:12},(_,k)=>{
    const theta=direction+(k/11-.5)*tau/n,reach=petal(theta)*.94;
    return [x+reach*Math.cos(theta),y+reach*Math.sin(theta)];
   });
   add(edge.flatMap((point,k)=>[point,[x+(tip[0]-x)*(.27+k*.013),y+(tip[1]-y)*(.27+k*.013)]]),band,.0048);
  }
  add(Array.from({length:61},(_,i)=>{
   const theta=i/60*tau,edge=petal(theta);
   return [x+edge*Math.cos(theta),y+edge*Math.sin(theta)];
  }),band,.005);
 };
 for(let i=0;i<7;i++)flower(-.65+i*.18,.29+.12*Math.sin(i*2.6),.064+.015*(i%3),5+i%4,i%5);
 for(let i=0;i<27;i++){
  const x=-.72+i*.055;
  add([[x,.65],[x+.04*Math.sin(i*1.7),.54-.08*(i%3)/2]],1,.004);
 }
 const sun=[-.31,-.53];
 add(Array.from({length:41},(_,i)=>[sun[0]+.11*Math.cos(i*tau/40),sun[1]+.11*Math.sin(i*tau/40)]),2);
 for(let i=0;i<11;i++){const angle=i*tau/11;add([.14,.19].map(r=>[sun[0]+r*Math.cos(angle),sun[1]+r*Math.sin(angle)]),2,.006);}
 for(let i=0;i<4;i++){
  const x=.04+i*.18,y=-.66+.06*(i%2);
  add([[x-.032,y],[x,y+.032],[x+.032,y],[x,y-.032],[x-.032,y]],2,.005);
 }
 for(let i=0;i<3;i++){const x=-.12+i*.27,y=-.41+(i%2)*.11;add([[x-.065,y],[x-.03,y-.022],[x,y+.003],[x+.04,y-.024],[x+.077,y]],3,.005);}
 for(let i=0;i<12;i++){
  const y=.087+i*.018;
  const segments=y<.17?[[.277,.503]]:[[.277,.35],[.44,.503]];
  for(const [left,right] of segments)add(i%2?[[left,y],[right,y]]:[[right,y],[left,y]],0,.012);
 }
 add([[.27,.31],[.27,.08],[.51,.08],[.51,.31],[.27,.31]],0);
 add([[.23,.08],[.39,-.07],[.56,.08],[.23,.08]],4,.009);
 add([[.36,.31],[.36,.17],[.43,.17],[.43,.31]],2);
 add([[.29,.12],[.33,.12],[.33,.18],[.29,.18],[.29,.12]],3,.005);
 return paths;
}
const makeCloth=motif=>({
 motif,clock:0,hold:0,stitches:[],painted:0,route:0,segment:0,routeTime:0,landscape:model&4?landscape():null,canvas:document.createElement('canvas'),
 threads:design(model&2?1:model&8?4:motif).map((route,band)=>({band,...route,index:0,timer:0,power:0,needle:null})),
});
const nextCloth=()=>{
 const previous=s.cloth;
 s.cloth=makeCloth(previous?(previous.motif+1)%6:0);
 if(previous)previous.canvas.width=previous.canvas.height=0;
};
if(!s.cloth||s.clothDesign!==(model&15)||a.mouse?.clicked){
 nextCloth();
 s.clothDesign=model&15;
 s.dispose=()=>{s.cloth.canvas.width=s.cloth.canvas.height=0;};
}
if(s.cloth.hold&&s.cloth.clock-s.cloth.hold>4)nextCloth();
const cloth=s.cloth;
cloth.clock+=dt;
const tugTarget=a.reducedMotion?0:clamp(a.rhythm?.onset??0);
cloth.tug=(cloth.tug??0)+(tugTarget-(cloth.tug??0))*(1-Math.exp(-dt/(tugTarget>(cloth.tug??0)?.07:.46)));
const pointOn=(thread,u)=>{
 const step=u*thread.curves.length,segment=Math.min(thread.curves.length-1,Math.floor(step));
 return bezier(...thread.curves[segment],step-segment);
};
// Alternate the needle across paired Bezier edges to build satin-filled petals.
const satin=(thread,index)=>{
 const count=thread.curves.length/2, rows=thread.steps/count;
 const pair=Math.floor(index/rows)*2;
 const u=(index%rows+.5)/rows;
 const left=bezier(...thread.curves[pair],u);
 const right=bezier(...thread.curves[pair+1],1-u);
 return index%2?[left,right]:[right,left];
};
const needleRate=thread=>pace*(thread.band>=3?2.3:1)*(12+thread.power*28);
for(const thread of cloth.landscape?[]:cloth.threads){
 const {band}=thread;
 thread.power+=(energy[band]-thread.power)*(1-Math.exp(-dt/.14));
 if(thread.index>=thread.steps||cloth.threads[0].index/cloth.threads[0].steps<thread.delay)continue;
 thread.timer+=dt*needleRate(thread);
 while(thread.timer>=1&&thread.index<thread.steps){
  thread.timer--;
  const u=thread.index/thread.steps,v=(thread.index+1)/thread.steps;
  const [[x,y],[x1,y1]]=band?satin(thread,thread.index):[pointOn(thread,u),pointOn(thread,v)];
  const length=Math.max(.0001,Math.hypot(x1-x,y1-y)),dx=(x1-x)/length,dy=(y1-y)/length;
  const tuck=(thread.index%2?1:-1)*(.002+thread.power*.004+band*.00055);
  // The new pass tightens the twist, including the visible arc between holes.
  const twist=.5+.5*Math.sin(thread.index*.67+band*2.1);
  const tension=clamp(thread.power*.55+cloth.tug*.58);
  const lift=(thread.index%3===0?1:-.40)*(.002+length*.055+thread.power*.006)*(1.2-.42*tension);
  thread.needle={x,y,tx:x1,ty:y1,born:cloth.clock,hue:a.elementHue?.(band*3,band===4)};
  cloth.stitches.push({
   x,y,x1,y1,bx:(x+x1)*.5-dy*(lift+tuck),by:(y+y1)*.5+dx*(lift+tuck),
   weight:((band ? .007:.005)+thread.power*.002)*(.88+.23*twist+.14*tension),
   band,hue:thread.needle.hue,form:thread.power*.33,twist:twist*(1-.48*tension),
  });
  thread.index++;
 }
}
if(cloth.landscape&&cloth.route<cloth.landscape.length){
 cloth.routeTime+=dt*pace*45;
 while(cloth.routeTime>=1&&cloth.route<cloth.landscape.length){
  cloth.routeTime--;
  const path=cloth.landscape[cloth.route];
  const [x,y]=path.points[cloth.segment++], [x1,y1]=path.points[cloth.segment];
  cloth.stitches.push({x,y,x1,y1,bx:(x+x1)*.5,by:(y+y1)*.5+.004,weight:path.weight,band:path.band,hue:a.elementHue?.(path.band*3,path.band===4),form:0});
  if(cloth.segment>=path.points.length-1){cloth.route++;cloth.segment=0;}
 }
}
if(!cloth.hold&&!cloth.landscape&&cloth.threads.every(thread=>thread.index>=thread.steps))cloth.hold=cloth.clock;

const ink=cloth.canvas,density=a.pixelDensity??1,surface=Math.max(1,Math.ceil(radius*2*density));
if(ink.width!==surface||ink.height!==surface||cloth.paintStyle!==(model&240)||cloth.threadWidth!==threadWidth){cloth.paintStyle=model&240;cloth.threadWidth=threadWidth;ink.width=ink.height=surface;cloth.painted=0;}
const stitchContext=ink.getContext('2d');
stitchContext.setTransform(surface*.5,0,0,surface*.5,surface*.5,surface*.5);
stitchContext.lineCap='round';
for(;cloth.painted<cloth.stitches.length;cloth.painted++){
 const point=cloth.stitches[cloth.painted],colors=palette[point.band];
 for(let pass=0;pass<3;pass++){
  const twist=point.twist??.5;
  const shift=pass===0?.003:pass===2?-.0008-.0014*twist:0;
  const rainbow=point.hue??(cloth.painted*.73+point.band*59)%360;
  const fill=point.hue!=null||model&16?`hsl(${rainbow} 78% ${pass===1?48:72}%)`:colors[pass-1];
  stitchContext.strokeStyle=pass===0?(model&32?'#37334e':'rgba(65,42,25,.38)'):fill;
  stitchContext.lineWidth=point.weight*threadWidth*(model&64?1.68:model&128?.58:1)*(pass===0?(model&32?2.2:1.65):pass===1?1:.19+.19*twist);
  stitchContext.beginPath();stitchContext.moveTo(point.x,point.y+shift);
  if(point.form>.57)stitchContext.bezierCurveTo(point.bx,point.by+shift,point.bx-(point.y1-point.y)*.44,point.by+(point.x1-point.x)*.44+shift,point.x1,point.y1+shift);
  else stitchContext.quadraticCurveTo(point.bx,point.by+shift,point.x1,point.y1+shift);
  stitchContext.stroke();
 }
}
ctx.save();
const linen=ctx.createLinearGradient(0,0,w*.88,h);
linen.addColorStop(0,'#f1e4cb');linen.addColorStop(.5,'#e3d6ba');linen.addColorStop(1,'#c7b393');
ctx.fillStyle=linen;ctx.fillRect(0,0,w,h);
ctx.lineWidth=.5;ctx.strokeStyle='rgba(96,83,60,.15)';ctx.beginPath();
for(let x=0;x<=w;x+=3){ctx.moveTo(x,0);ctx.lineTo(x,h);}
for(let y=.7;y<=h;y+=3){ctx.moveTo(0,y);ctx.lineTo(w,y);}
ctx.stroke();
// Transfer marks remain visible on the linen until covered by thread.
ctx.save();
ctx.translate(cx,cy);
ctx.scale(radius,radius);
ctx.lineWidth=.003;
ctx.strokeStyle='rgba(76,51,38,.32)';
ctx.setLineDash([.009,.008]);
ctx.beginPath();
for(const thread of cloth.landscape?[]:cloth.threads){
 for(const [start,c1,c2,end] of thread.curves){
  ctx.moveTo(...start);
  ctx.bezierCurveTo(...c1,...c2,...end);
 }
}
ctx.stroke();
ctx.restore();
ctx.drawImage(ink,cx-radius,cy-radius,radius*2,radius*2);
const center=cloth.threads[0].curves[0][3];
const flower=cloth.threads[4];
const knots=Math.floor(48*flower.index/flower.steps);
for(let i=0;i<knots;i++){
 const angle=2.39996*i,distance=.009*Math.sqrt(i);
 const x=cx+radius*(center[0]+distance*Math.cos(angle));
 const y=cy+radius*(center[1]+distance*Math.sin(angle));
 for(let pass=0;pass<2;pass++){
  ctx.fillStyle=pass?'#ffda8c':'#83451f';
  ctx.beginPath();
  ctx.arc(x,y-pass*radius*.004,radius*(pass ? .007:.011),0,tau);
  ctx.fill();
 }
}

for(const thread of cloth.threads){
 const n=thread.needle;
 if(!n||thread.index>=thread.steps)continue;
 const phase=clamp((cloth.clock-n.born)*needleRate(thread));
 const px=cx+(n.x+(n.tx-n.x)*phase)*radius,py=cy+(n.y+(n.ty-n.y)*phase)*radius;
 const turn=thread.band%2?-1:1;
 const eyeX=px+turn*radius*.032,eyeY=py-radius*(.041+.021*Math.sin(phase*Math.PI));
 ctx.strokeStyle=n.hue==null?palette[thread.band][0]:`hsl(${n.hue} 78% 48%)`;ctx.lineWidth=(1+thread.power*.55)*threadWidth;
 // Thread leaves the last puncture and pulls taut as the needle descends.
 const slack=radius*(.012+.094*Math.sin(phase*Math.PI));
 const rootX=cx+n.x*radius,rootY=cy+n.y*radius;
 ctx.beginPath();ctx.moveTo(rootX,rootY);
 ctx.bezierCurveTo(rootX+turn*slack,rootY+slack*.26,eyeX+turn*slack*.85,eyeY-slack*.67,eyeX,eyeY);
 ctx.stroke();
 ctx.strokeStyle='#514f4e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(eyeX,eyeY);ctx.stroke();
 ctx.strokeStyle='#fff7e6';ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(px,py-.6);ctx.lineTo(eyeX,eyeY-.6);ctx.stroke();
}
ctx.translate(cx,cy);ctx.scale(w*.5,h*.5);
const vignette=ctx.createRadialGradient(0,0,.28,0,0,1.45);
vignette.addColorStop(0,'rgba(58,36,27,0)');
vignette.addColorStop(.55,'rgba(58,36,27,.15)');
vignette.addColorStop(.79,'rgba(47,29,25,.46)');
vignette.addColorStop(1,'rgba(33,23,22,.81)');
ctx.fillStyle=vignette;ctx.fillRect(-1,-1,2,2);
ctx.restore();

function drawBloom(){
  // Bordado · picos de linha / A agulha varre o pano em fileiras próximas. Os picos da música viram pontos e puxam o fio colorido. Clique começa outro pano.
  /* global p, a, s */
  // Standalone AVS-Lab draw body: p = p5, a = audio/inputs, s = persistent state.
  const dt = Math.max(0, Math.min(a.dt ?? 1 / 60, .05))*pace;
  const w = p.width;
  const h = p.height;
  const size = Math.max(1, Math.min(w, h));
  const clamp = value => Math.max(0, Math.min(1, value));

  const left = .10;
  const right = .90;
  const top = .18;
  const rowCount = 19;
  const rowPitch = .60 / (rowCount - 1);
  const sweep = right - left;
  const turn = .06;
  const spoolLength = 4.6;
  const stepTime = 1 / 40;
  const stitchLife = 59;

  if (!s.raster || a.mouse?.clicked) {
    s.raster = {
      time: 0, accumulator: 0, row: 0, across: 1, down: 1, distance: 0,
      x: left, y: top, serial: 0, used: 0, energy: 0, color: 0, stitches: [],
    };
  }
  const raster = s.raster;
  raster.time += dt;

  const groups = Object.values(a.groups || {}).filter(group => group.enabled).sort((a, b) => a.low - b.low);
  let strongest = 0;
  let frequency = 0;
  let fallbackEnergy = 0;
  for (const [index, group] of groups.entries()) {
    const db = group.db ?? -120;
    const magnitude = group.magnitude ?? Math.pow(10, db / 20);
    if (magnitude > strongest) {
      strongest = magnitude;
      frequency = index / Math.max(1, groups.length - 1);
    }
    fallbackEnergy = Math.max(fallbackEnergy, a.visualLevel ? a.visualLevel(db) : clamp((db + 80) / 55));
  }
  const music = a.music || {};
  const response = 1 - Math.exp(-dt / (a.presetParams?.stitchResponse??.24));
  raster.energy += (clamp(music.energy ?? fallbackEnergy) - raster.energy) * response;
  raster.color += (frequency * 124 + (music.trend ?? 0) * 15 - raster.color) * response;
  const threadHue = length => a.elementHue?.(Math.floor(length/spoolLength)*3) ?? ((model&16?length*470:390) + raster.color + length * 132 + Math.sin(length * 7) * 20) % 360;

  const waveform = a.waveform || [];
  let squares = 0;
  let peak = 0;
  for (let i = 0; i < waveform.length; i += 4) {
    const value = waveform[i];
    squares += value * value;
    peak = Math.max(peak, Math.abs(value));
  }
  const rms = Math.sqrt(squares / Math.max(1, Math.ceil(waveform.length / 4)));
  const envelope = waveform.length ? clamp(Math.sqrt(rms) * 1.52 + peak * .36) : raster.energy;

  raster.accumulator += dt;
  while (raster.accumulator >= stepTime) {
    raster.accumulator -= stepTime;
    raster.distance += .0037 + raster.energy * .0015;
    if (raster.distance >= sweep + turn) {
      raster.distance -= sweep + turn;
      raster.row += raster.down;
      raster.across *= -1;
      if (raster.row === 0 || raster.row === rowCount - 1) raster.down *= -1;
    }

    const rowY = top + raster.row * rowPitch;
    let x;
    let y;
    if (raster.distance < sweep) {
      const start = raster.across > 0 ? left : right;
      const edge = clamp(Math.min(raster.distance, sweep - raster.distance) / .045);
      x = start + raster.across * raster.distance;
      y = rowY - (raster.serial % 2) * envelope * rowPitch * .93 * edge;
    } else {
      // The scan turns in a small semicircle and enters the adjacent row at the same edge.
      const angle = Math.PI * (raster.distance - sweep) / turn;
      const end = raster.across > 0 ? right : left;
      const radius = Math.min(.043, rowPitch * h / (2 * Math.max(1, w)));
      x = end + raster.across * radius * Math.sin(angle);
      y = rowY + raster.down * rowPitch * (1 - Math.cos(angle)) / 2;
    }

    const length = Math.hypot((x - raster.x) * w, (y - raster.y) * h) / size;
    raster.stitches.push({
      x0: raster.x, y0: raster.y, x1: x, y1: y,
      hue: threadHue(raster.used + length / 2),
      born: raster.time, peak: envelope, serial: raster.serial,
    });
    raster.used += length;
    raster.x = x;
    raster.y = y;
    raster.serial++;
  }
  while (raster.stitches.length && raster.time - raster.stitches[0].born >= stitchLife) {
    raster.stitches.shift();
  }

  p.blendMode(p.BLEND);
  p.colorMode(p.RGB, 255);
  p.ellipseMode(p.CENTER);
  p.background(222, 214, 193);
  p.strokeWeight(.5);
  p.stroke(90, 75, 50, 15);
  for (let x = 0; x < w; x += 6) p.line(x, 0, x, h);
  p.stroke(90, 75, 50, 23);
  for (let y = 0; y < h; y += 6) p.line(0, y, w, y);

  p.colorMode(p.HSB, 360, 100, 100, 255);
  for (const stitch of raster.stitches) {
    const fade = clamp((stitchLife - (raster.time - stitch.born)) / 11);
    const x0 = stitch.x0 * w;
    const y0 = stitch.y0 * h;
    const x1 = stitch.x1 * w;
    const y1 = stitch.y1 * h;
    p.strokeWeight(2.5);
    p.stroke(30, 35, 20, fade * 72);
    p.line(x0 + 1, y0 + 1.4, x1 + 1, y1 + 1.4);
    p.strokeWeight((1.9 + stitch.peak * .6)*threadWidth);
    p.stroke(stitch.hue, 73, 55 + stitch.peak * 23, fade * 245);
    p.line(x0, y0, x1, y1);
    p.strokeWeight(.65);
    p.stroke(stitch.hue, 35, 99, fade * 185);
    p.line(x0, y0 - .5, x1, y1 - .5);
  }

  const nx = raster.x * w;
  const ny = raster.y * h;
  const needleLength = Math.min(36, Math.max(28, size * .052));
  const handleX = nx + needleLength * .62;
  const handleY = ny - needleLength * .78;
  const eyeX = nx + needleLength * .55;
  const eyeY = ny - needleLength * .69;

  const remaining = spoolLength - raster.used % spoolLength;
  const maxTail = Math.min(size * .54, 560);
  const tailLength = maxTail * (.14 + .86 * remaining / spoolLength) * (.66 + envelope * .48);
  const across = clamp((raster.x - .23) / .54);
  const heading = Math.PI * (across - clamp((raster.y - .33) / .38) * Math.sin(Math.PI * across));
  const segments = 54;
  const strand = [];
  let tailX = eyeX;
  let tailY = eyeY;
  for (let i = 0; i < segments; i++) {
    const u = (i + .5) / segments;
    const angle = heading + Math.sin(u * 8 - raster.time * 3.2) * (.24 + (.28 + envelope * .30) * u)
      + Math.sin(u * 4.8) * (a.presetParams?.stitchTailCurl??.65) * u;
    const nextX = tailX + Math.cos(angle) * tailLength / segments;
    const nextY = tailY + Math.sin(angle) * tailLength / segments;
    strand.push({ x0: tailX, y0: tailY, x1: nextX, y1: nextY, hue: threadHue(raster.used + u * remaining) });
    tailX = nextX;
    tailY = nextY;
  }

  const fabric = p.drawingContext;
  const blurPasses = [0, .65, 1.3, 2.4, 4.1, 7.2, 11];
  fabric.save();
  for (let pass = 0; pass < blurPasses.length; pass++) {
    const begin = Math.floor(pass * segments / blurPasses.length);
    const end = Math.floor((pass + 1) * segments / blurPasses.length);
    const blur = blurPasses[pass] * (a.pixelDensity ?? 1);
    fabric.filter = blur ? "blur(" + blur + "px)" : "none";
    p.strokeWeight(model&32?5.4:3.6);
    p.stroke(28, 42, 26, 90);
    const shadow = fabric.strokeStyle;
    fabric.beginPath();
    fabric.moveTo(strand[begin].x0 + .8, strand[begin].y0 + 1.6);
    for (let i = begin; i < end; i++) fabric.lineTo(strand[i].x1 + .8, strand[i].y1 + 1.6);
    fabric.strokeStyle = shadow;
    fabric.stroke();
    const thread = fabric.createLinearGradient(strand[begin].x0, strand[begin].y0, strand[end-1].x1, strand[end-1].y1);
    thread.addColorStop(0, "hsl(" + strand[begin].hue + ", 76%, 43%)");
    thread.addColorStop(1, "hsl(" + strand[end-1].hue + ", 79%, 51%)");
    fabric.beginPath();
    fabric.moveTo(strand[begin].x0, strand[begin].y0);
    for (let i = begin; i < end; i++) fabric.lineTo(strand[i].x1, strand[i].y1);
    fabric.strokeStyle = thread;
    fabric.lineWidth = (model&64?4.4:model&128?1.4:2.7)*threadWidth;
    fabric.stroke();
  }
  fabric.restore();

  p.stroke(0, 0, 23, 125);
  p.strokeWeight(4);
  p.line(nx + 1, ny + 1.3, handleX + 1, handleY + 1.3);
  p.stroke(45, 5, 44, 250);
  p.strokeWeight(2.8);
  p.line(nx, ny, handleX, handleY);
  p.stroke(45, 7, 95, 250);
  p.strokeWeight(1.25);
  p.line(nx - .35, ny - .35, handleX - .35, handleY - .35);
  p.noStroke();
  p.fill(32, 34, 28, 230);
  p.ellipse(eyeX, eyeY, 3.9, 3.9);
  p.fill(threadHue(raster.used), 71, 95, 255);
  p.ellipse(eyeX, eyeY, 2.1, 2.1);
  p.fill(35, 40, 20, 145);
  p.ellipse(nx, ny, 2.6, 2.6);

  if (a.showHUD) {
    const hint = (globalThis.PutsI18n?.t('N / clique: outro pano · a agulha puxa o fio a cada ponto')??'N / clique: outro pano · a agulha puxa o fio a cada ponto');
    p.push();
    p.resetMatrix();
    p.colorMode(p.RGB, 255);
    p.rectMode(p.CORNER);
    p.noStroke();
    p.fill(12, 17, 25, 150);
    p.rect(10, h - 29, Math.min(w - 20, hint.length * 6 + 18), 20, 5);
    p.fill(220, 225, 230, 180);
    p.textFont('monospace');
    p.textSize(10);
    p.textAlign(p.LEFT, p.CENTER);
    p.text(hint, 18, h - 19);
    p.pop();
  }
}
