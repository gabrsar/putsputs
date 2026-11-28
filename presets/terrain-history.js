// @putsputs-canvas-webgl
// @putsputs-blendable
// TERRENO MUSICAL / faces opacas, arestas e objetos low poly esparsos.
/* global p, a, s */
const dt=Math.min(a.dt||1/60,.06),t=a.time,w=p.width,h=p.height;
const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
const clamp=v=>Math.max(0,Math.min(1,v));
// Leitura local reduzida, sem mudar os grupos dos outros presets.
const inputLevels=bands.map(g=>g.enabled?(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
const bandCount=Math.min(32,bands.length),ceiling=Math.max(250,...bands.map(g=>g.high));
const levels=Array.from({length:bandCount},(_,i)=>{
  const lo=25*Math.pow(ceiling/25,i/bandCount),hi=25*Math.pow(ceiling/25,(i+1)/bandCount);
  let sum=0,weight=0;
  bands.forEach((g,k)=>{const overlap=Math.max(0,Math.log(Math.max(1,Math.min(hi,g.high)) / Math.max(lo,g.low)));sum+=inputLevels[k]*overlap;weight+=overlap;});
  return weight?sum/weight:0;
});
const loud=levels.length?Math.max(...levels):0;
// Timbre drives the palette; silence holds its last color instead of cycling.
let total=0,centroid=0;
levels.forEach((v,i)=>{total+=v;centroid+=v*i/Math.max(1,levels.length-1);});
const targetHue=145+190*clamp(((total>.001?centroid/total:.25)-.08)/.52);
s.hue??=targetHue;
if(total>.001)s.hue+=(targetHue-s.hue)*(1-Math.exp(-dt/1.4));
const hue=s.hue;
const HISTORY=24,RATE=12,COLS=48,WIDTH=1500,LENGTH=12600,FRONT=400;
if(!s.g){
  s.g=p.createGraphics(64,64,p.WEBGL);s.g.pixelDensity(1);s.g.setAttributes('antialias',true);s.dispose=()=>{s.g.canvas.remove();s.g.remove();};
  s.rows=[];s.objects=[];s.lastSample=-10;s.lastSpawn=-10;s.nextSpawn=t+6;s.previous=0;
}
// Resolução da malha independente das bandas: sem colunas demarcando frequências.
const terrainSample=index=>{
  let sum=0,weight=0;
  for(let offset=-2;offset<=2;offset++){
    const k=Math.max(0,Math.min(levels.length-1,index+offset));
    const mix=[0,.25,4,.25,0][offset+2];sum+=(levels[k]||0)*mix;weight+=mix;
  }
  return sum/weight;
};
const values=Array.from({length:COLS+1},(_,i)=>{
  const pos=i/COLS*Math.max(0,levels.length-1),lo=Math.floor(pos),f=pos-lo;
  // Cubic interpolation preserves slope across frequency samples, avoiding flat steps.
  const v0=terrainSample(lo-1),v1=terrainSample(lo),v2=terrainSample(lo+1),v3=terrainSample(lo+2);
  const interpolated=.5*((2*v1)+(-v0+v2)*f+(2*v0-5*v1+4*v2-v3)*f*f+(-v0+3*v1-3*v2+v3)*f*f*f);
  return Math.pow(clamp(interpolated),1.1);
});
if(t-s.lastSample>=1/RATE){s.rows.push({born:t,values,hue,lift:Math.max(...values)*350-160});s.lastSample=t;}
s.rows=s.rows.filter(row=>t-row.born<HISTORY);
const strongBeat=bands.some((g,i)=>g.enabled&&g.hit&&(inputLevels[i]||0)>.72);
const abnormal=loud>.88&&s.previous<.70;s.previous=loud;
if(loud>.10&&t-s.lastSpawn>3&&((strongBeat||abnormal)||t>s.nextSpawn)){
  const col=3+Math.floor(Math.random()*(COLS-6));
  s.objects.push({born:t,col,ground:30-values[col]*350+Math.max(...values)*350-160,
    kind:Math.floor(Math.random()*6),turn:Math.random()*Math.PI*2,seed:Math.random()});
  s.lastSpawn=t;s.nextSpawn=t+5+Math.random()*10;
}
s.objects=s.objects.filter(o=>t-o.born<HISTORY).slice(-12);
// Keep thin neon edges readable in Auto; retain explicit performance settings.
const requested=a.renderScale??1,quality=document.getElementById('render-quality')?.value;
const scale=quality==='auto'?Math.max(Math.min(requested,1),Math.min(.9,Math.sqrt(1400000/Math.max(1,w*h)))):requested;
const g=s.g,rw=Math.max(64,Math.floor(w*scale)),rh=Math.max(64,Math.floor(h*scale));
if(g.width!==rw||g.height!==rh)g.resizeCanvas(rw,rh);
g.clear();g.resetMatrix();g.colorMode(p.HSB,360,100,100,255);g.background(225,60,4);
// A slow real-time altitude cycle changes apparent ground speed, never playback speed.
s.cameraClock=(s.cameraClock??0)+Math.max(0,Math.min(.1,a.analysisDt??a.dt??1/60));
const fov=Math.PI*.40,cameraZ=1180;
const cameraY=-440+24*Math.sin(s.cameraClock*Math.PI*2/100);
// Keep the birth line framed while opening the lens and extending the view.
const sourceAngle=Math.atan(.50*Math.tan(fov*.5));
const pitch=Math.atan2(-130-cameraY,cameraZ-FRONT)-sourceAngle;
const targetY=cameraY+Math.tan(pitch)*(cameraZ+2200);
g.perspective(fov,w/h,5,24000);g.camera(0,cameraY,cameraZ,0,targetY,-2200,0,1,0);
const gl=g.drawingContext;gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
// Individual star speeds are set at birth from the current music, never from BPM.
const hash=n=>{const v=Math.sin(n*127.1+(a.seed??1337))*43758.5453;return v-Math.floor(v);};
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const musicEnergy=Math.sqrt(inputLevels.reduce((sum,v)=>sum+v*v,0)/Math.max(1,inputLevels.length));
const bassLevels=inputLevels.filter((_,i)=>bands[i].low<180);
const bassEnergy=bassLevels.reduce((sum,v)=>sum+v,0)/Math.max(1,bassLevels.length);
const skyDt=Math.max(0,Math.min(.2,t-(s.skyTime??t)));s.skyTime=t;
s.stars??=Array.from({length:120},(_,i)=>({
  travel:hash(i+11)*11500,cycle:0,
  speed:(85+hash(i+41)*260)*(.65+musicEnergy*.9),
  x:(hash(i+301)-.5)*14500,y:-900-hash(i+601)*4500,
  size:1.2+hash(i+71)*1.4,phase:hash(i+81)*Math.PI*2,
  frequency:1.4+hash(i+91)*4,shade:hash(i+101)*50
}));
g.noFill();
for(let i=0;i<s.stars.length;i++){
  const star=s.stars[i];star.travel+=skyDt*star.speed;
  if(star.travel>=11500){
    star.travel%=11500;star.cycle++;
    star.speed=(85+hash(i+41+star.cycle*151)*260)*(.65+musicEnergy*.9);
    star.shade=(hue+hash(i+101+star.cycle*151)*55)%360;
  }
  const depth=star.travel/11500,z=600-star.travel,x=star.x,y=star.y;
  const fade=ease(star.travel/900)*(1-ease((depth-.72)/.28));
  const shimmer=.08+.70*depth*depth;
  const wave=Math.sin(t*star.frequency+star.phase)*Math.sin(t*star.frequency*.63+star.phase*1.7);
  const alpha=220*fade*(1-shimmer*.5+wave*shimmer*.5);
  const color=(hue+star.shade+wave*65*shimmer+360)%360;
  const blur=ease((depth-.52)/.48),size=star.size*Math.max(1,scale);
  // Sparse concentric halos approximate defocus only on receding stars.
  if(blur>.02){
    g.stroke(color,30,100,alpha*.10);g.strokeWeight(size+blur*5*scale);g.point(x,y,z);
    g.stroke(color,22,100,alpha*.22);g.strokeWeight(size+blur*2.5*scale);g.point(x,y,z);
  }
  g.stroke(color,12+shimmer*28,100,alpha*(1-blur*.3));
  g.strokeWeight(Math.max(.7,scale));g.line(x,y,z,x,y,z+star.speed*.22);
  g.strokeWeight(size);g.point(x,y,z);
}
// Rare bass explosions, gated by attack, loudness and a long real-audio cooldown.
const audioNow=a.analysisTime??t;
s.nextMeteor??=audioNow+12;s.boomFloor??=bassEnergy;s.boomPrevious??=bassEnergy;
const boom=bassEnergy>.68&&loud>.86&&bassEnergy-s.boomPrevious>.16&&
  bassEnergy>s.boomFloor*1.25&&(strongBeat||(a.rhythm?.onset??0)>.3);
s.meteors??=[];s.meteorCount??=0;
if(boom&&audioNow>s.nextMeteor){
  const seed=++s.meteorCount,side=hash(seed+401)>.5?1:-1;
  s.meteors.push({born:t,duration:1.5,x:-side*(2200+hash(seed+411)*1800),
    y:-2500-hash(seed+421)*900,z:-2600-hash(seed+431)*2200,
    vx:side*(2400+hash(seed+441)*900),vy:700+hash(seed+451)*650});
  s.nextMeteor=audioNow+35+hash(seed+461)*35;
}
s.boomPrevious=bassEnergy;s.boomFloor+=(bassEnergy-s.boomFloor)*(1-Math.exp(-dt/2));
s.meteors=s.meteors.filter(m=>t-m.born<m.duration);
for(const meteor of s.meteors){
  const age=t-meteor.born,life=age/meteor.duration;
  const fade=ease(life/.12)*(1-ease((life-.55)/.45));
  for(let segment=0;segment<7;segment++){
    const back=segment*.045,tail=back+.045,alpha=fade*(1-segment/7);
    const x=meteor.x+meteor.vx*(age-back),y=meteor.y+meteor.vy*(age-back);
    const tx=meteor.x+meteor.vx*(age-tail),ty=meteor.y+meteor.vy*(age-tail);
    g.stroke(200+segment*7,45,100,alpha*24);g.strokeWeight(6*scale);g.line(x,y,meteor.z,tx,ty,meteor.z);
    g.stroke(205+segment*7,12,100,alpha*240);g.strokeWeight(1.6*scale);g.line(x,y,meteor.z,tx,ty,meteor.z);
  }
}
const far={born:t-HISTORY,values:new Array(COLS+1).fill(0),hue,empty:true,lift:-160};
// A sparse, dim scaffold occupies only the part that has no musical history yet.
const first=s.rows[0];
const emptyAnchor=first&&first.born>t-HISTORY+1/RATE?
  {born:first.born-1/RATE,values:far.values,hue,empty:true,lift:-160}:null;
const ghostRows=[];
if(emptyAnchor){
  // Fixed birth times make the scaffold move with the track, without rippling.
  for(let born=emptyAnchor.born-.75;born>far.born;born-=.75){
    ghostRows.push({born,values:far.values,hue,empty:true,lift:-160});
  }
  ghostRows.reverse();ghostRows.push(emptyAnchor);
}
const current={born:t,values,hue,lift:Math.max(...values)*350-160};
// Keep the complete 24-second signal; only decimate its rendered geometry.
// Absolute sample ticks make LOD stable while rows travel into the distance.
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const rows=[far,...ghostRows,...s.rows.filter(row=>{
  const age=(t-row.born)/HISTORY;
  if(t-row.born<=1/RATE)return false;
  const stride=age<.40?1:age<.65?2:age<.83?4:8;
  return Math.round(row.born*RATE)%stride===0;
}),current];
// New strips stand out through radiance, with their original musical hue intact.
const freshAt=age=>Math.exp(-Math.max(0,age)*HISTORY/5.5);
const rowHue=base=>(base+360)%360;
// Each recorded slice owns its elevation; incoming audio never moves older terrain.
const fogAt=age=>Math.exp(-Math.max(0,age-.28)*2)*(1-smooth((age-.78)/.22));
// The central history is flanked by mirrored copies curling up at the map edges.
// Distant copies use fewer rows/columns; they share the exact audio history.
const tiles=[0,-1,1,-2,2];
// One continuous bend starts inside the main strip, well before its seam.
const bend=x=>Math.pow(Math.max(0,Math.abs(x)-WIDTH*.30),2)*.000085;
// Only unrecorded space fluctuates; recorded slices remain geometrically fixed.
const uncertainty=(row,x)=>{
  if(!row.empty)return 0;
  const z=FRONT-(t-row.born)/HISTORY*LENGTH;
  const join=first?smooth((first.born-row.born)/.8):1;
  const drift=Math.sin(t*.17)*130;
  const cloud=(p.noise(50+(x+drift)*.003,40+z*.0015+t*.11,t*.13)-.5)*2;
  const ripple=Math.sin(x*.014-z*.004+t*.9+cloud*4)*.25;
  return (cloud+ripple)*(36+musicEnergy*20)*join;
};
const heightAt=(row,index)=>{
  // Ease the reflected signal to a horizontal tangent at both mirror seams.
  const edge=3,d=Math.min(index,COLS-index);
  if(d<edge){const eased=d*d*(2*edge-d)/(edge*edge);index=index<COLS/2?eased:COLS-eased;}
  const lo=Math.floor(index),hi=Math.min(COLS,lo+1),f=index-lo;
  return row.values[lo]*(1-f)+row.values[hi]*f;
};
const position=(tile,i,row)=>{
  const u=i/COLS,side=Math.sign(tile),n=Math.abs(tile);
  const x=tile===0?(u-.5)*WIDTH:side*(WIDTH*.5+(n-1+u)*WIDTH);
  const sample=tile===0?i:side>0?(n%2?COLS-i:i):(n%2?i:COLS-i);
  const age=(t-row.born)/HISTORY;
  const relief=1;
  const drop=row.empty?(row.lift??-160):(row.lift??(Math.max(...row.values)*350-160));
  return [x,30+(drop-heightAt(row,sample)*350)*relief-bend(x)+uncertainty(row,x),FRONT-age*LENGTH];
};
// All copies share row boundaries: no T-junction gaps between the surfaces.
const tileRows=()=>rows;
// Cache transformed points once; fills and grid reuse them.
const columnStep=tile=>tile?(Math.abs(tile)===1?3:6):1;
const points=new Map(tiles.map(tile=>[tile,new Map(rows.map(row=>[row,
  Array.from({length:COLS+1},(_,i)=>i%columnStep(tile)===0?position(tile,i,row):null)]))]));
const meshVertex=(tile,i,row)=>g.vertex(...points.get(tile).get(row)[i]);
// Opaque faces hide the triangulation: only rectangular mesh edges are drawn.
gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);g.noStroke();
for(const tile of tiles){
  const list=tileRows(tile),step=columnStep(tile);
  g.beginShape(p.TRIANGLE_STRIP);
  for(let j=0;j<list.length-1;j++){
    const older=list[j],newer=list[j+1],fog=fogAt((t-newer.born)/HISTORY);
    const age=(t-newer.born)/HISTORY,fresh=freshAt(age);
    if(newer.empty)g.fill(rowHue(hue),38,4+fog*1.5,255);
    else g.fill(rowHue(newer.hue??hue,age),65,4+fog*(3+fresh*5),255);
    // Degenerate connectors batch all strips without visible diagonal bridges.
    if(j>0){meshVertex(tile,COLS,older);meshVertex(tile,0,older);}
    for(let i=0;i<=COLS;i+=step){meshVertex(tile,i,older);meshVertex(tile,i,newer);}
  }
  g.endShape();
}
gl.disable(gl.POLYGON_OFFSET_FILL);g.noFill();g.strokeWeight(.95*Math.max(1,scale));
for(const tile of tiles){
  const list=tileRows(tile),step=columnStep(tile);
  g.beginShape(p.LINES);
  for(let j=0;j<list.length-1;j++){
    const older=list[j],newer=list[j+1],age=(t-newer.born)/HISTORY;
    // One material change per strip instead of one per vertex.
    const fog=fogAt(age);
    if(newer.empty)continue;
    else{
      g.stroke(rowHue(newer.hue??hue,age),65+freshAt(age)*20,(55+freshAt(age)*35)*fog,255);
    }
    for(let i=0;i<=COLS;i+=step){
      meshVertex(tile,i,older);meshVertex(tile,i,newer);
      if(i<COLS){meshVertex(tile,i,newer);meshVertex(tile,i+step,newer);}
      if(j===0&&i<COLS){meshVertex(tile,i,older);meshVertex(tile,i+step,older);}
    }
  }
  g.endShape();
}
// Defocused probability contours replace the rigid ghost grid with soft wisps.
// Two sparse glow layers avoid a full-screen blur or feedback buffer.
if(ghostRows.length){
  g.push();gl.depthMask(false);g.blendMode(p.ADD);g.noFill();
  for(const [width,opacity]of [[11,.12],[4,.24]]){
    g.strokeWeight(width*strokeScaleForField());g.beginShape(p.LINES);
    for(let j=0;j<ghostRows.length;j++){
      const row=ghostRows[j],age=(t-row.born)/HISTORY;
      const join=first?smooth((first.born-row.born)/1.2):1;
      const alpha=125*fogAt(age)*join*opacity*(.65+.35*Math.sin(j*2.17+t*.63)**2);
      g.stroke((hue+18*Math.sin(j*.7+t*.2)+360)%360,45,85,alpha);
      for(let i=0;i<60;i++){
        const x=(i/60-.5)*WIDTH*5,nx=((i+1)/60-.5)*WIDTH*5;
        const z=FRONT-age*LENGTH;
        g.vertex(x,-130-bend(x)+uncertainty(row,x),z);
        g.vertex(nx,-130-bend(nx)+uncertainty(row,nx),z);
        if(j>0&&i%6===0){
          const previous=ghostRows[j-1],pz=FRONT-(t-previous.born)/HISTORY*LENGTH;
          g.vertex(x,-130-bend(x)+uncertainty(row,x),z);
          g.vertex(x,-130-bend(x)+uncertainty(previous,x),pz);
        }
      }
    }
    g.endShape();
  }
  g.blendMode(p.BLEND);gl.depthMask(true);g.pop();
}
function strokeScaleForField(){return Math.max(.8,rw/Math.max(1,w));}
for(const object of s.objects){
  const age=(t-object.born)/HISTORY,fog=fogAt(age);
  if(fog<.035)continue;
  const x=(object.col/COLS-.5)*WIDTH,z=FRONT-age*LENGTH;
  g.push();g.translate(x,object.ground-bend(x),z);g.rotateY(object.turn);
  g.stroke((hue+object.kind*18)%360,60,fog*85,255);g.strokeWeight(.8);
  g.fill(hue,40,4+fog*7,255);
  if(object.kind===0){
    g.push();g.translate(0,-14,0);g.cylinder(4,28,5,1);g.pop();
    for(let layer=0;layer<2;layer++){g.push();g.translate(0,-36-layer*18,0);g.cone(24-layer*7,48-layer*10,6,1);g.pop();}
  }else if(object.kind===1){
    g.push();g.translate(0,-20,0);g.rotateY(object.seed+t*.06);g.box(35,40,35);g.pop();
  }else if(object.kind===2){
    g.push();g.translate(0,-26,0);g.cone(35,52,4,1);g.pop();
  }else if(object.kind===3){
    // Animal estilizado: corpo, cabeça e quatro pernas.
    g.push();g.translate(0,-23,0);g.box(34,15,14);g.pop();
    g.push();g.translate(21,-30,0);g.box(13,15,12);g.pop();
    for(const dx of [-11,11])for(const dz of [-5,5]){g.push();g.translate(dx,-9,dz);g.box(4,18,4);g.pop();}
  }else if(object.kind===4){
    g.translate(0,-90-Math.sin(t*1.8+object.seed*7)*9,0);
    const flap=Math.sin(t*3+object.seed*6)*13;
    g.line(-32,flap,0,0,0,0);g.line(0,0,0,32,flap,0);
    g.line(-32,flap,0,-15,flap+7,-12);g.line(32,flap,0,15,flap+7,-12);
  }else{
    g.push();g.translate(0,-24,0);g.rotateZ(.3);g.sphere(27,5,3);g.pop();
  }
  g.pop();
}
// Raw waveform packets bypass all terrain band averaging and cubic interpolation.
// They travel through unresolved space and deposit energy only on reaching the front.
const TRANSIT=1.2,RAW_POINTS=97;
s.interferencePackets??=[];s.collapseCharge??=0;
if(s.interferenceTime!==undefined&&(t<s.interferenceTime||t-s.interferenceTime>1.5)){
  s.interferencePackets=[];s.collapseCharge=0;s.rawLast=-Infinity;
}
s.interferenceTime=t;
if(t-(s.rawLast??-Infinity)>=1/RATE){
  const waveform=a.waveform;
  const raw=Float32Array.from({length:RAW_POINTS},(_,i)=>{
    if(waveform?.length)return Math.max(-1,Math.min(1,(waveform[Math.floor(i/(RAW_POINTS-1)*(waveform.length-1))]||0)*2.4));
    const level=inputLevels[Math.min(inputLevels.length-1,Math.floor(i/RAW_POINTS*inputLevels.length))]||0;
    return level*Math.sin(i*1.71);
  });
  let power=0,flux=0;
  for(let i=0;i<RAW_POINTS;i++){power+=raw[i]*raw[i];if(i)flux+=(raw[i]-raw[i-1])**2;}
  const energy=clamp(Math.sqrt(power/RAW_POINTS)+Math.sqrt(flux/(RAW_POINTS-1))*.35);
  if(energy>.003)s.interferencePackets.push({born:t,raw,energy});
  s.rawLast=t;
}
let deposited=0;
s.interferencePackets=s.interferencePackets.filter(packet=>{
  if(t-packet.born>=TRANSIT){deposited+=packet.energy*.14;return false;}
  return true;
});
s.collapseCharge=clamp(s.collapseCharge*Math.exp(-dt/.85)+deposited);
// Sound emitter: a bright fresh edge with soft, nested halos.
// Reuse the current row exactly, so the glow follows the mesh's birth line.
s.emitterEnergy??=0;
s.emitterEnergy+=(loud-s.emitterEnergy)*(1-Math.exp(-dt/(loud>s.emitterEnergy?.02:.30)));
const emitterHit=bands.some((g,i)=>g.enabled&&g.hit&&(inputLevels[i]||0)>.25);
s.emitterPulse=Math.max(emitterHit?Math.max(.35,loud):0,(s.emitterPulse||0)*Math.exp(-dt/.75));
const emitter=s.emitterEnergy,pulse=s.emitterPulse,charge=s.collapseCharge,strokeScale=rw/Math.max(1,w);
g.push();
gl.depthMask(false);
try{
  g.blendMode(p.ADD);g.noFill();g.strokeJoin(p.ROUND);g.strokeCap(p.ROUND);
  // A thin band of unresolved possibilities always precedes the source.
  // It fluctuates only ahead of the birth line, including once history is full.
  for(const [width,opacity]of [[13,.14],[4,.30]]){
    g.strokeWeight(width*strokeScale);
    for(let layer=1;layer<=5;layer++){
      const spread=layer/5;
      g.stroke((hue+spread*28)%360,55,95,65*opacity*(1-spread*.55));g.beginShape();
      for(let i=0;i<=COLS;i++){
        const point=position(0,i,current);
        const cloud=(p.noise(i*.12+layer*2.7,t*.38,layer*.7)-.5)*2;
        const wave=cloud+Math.sin(i*.53+t*.75+layer)*.22;
        g.vertex(point[0]+wave*spread*30,point[1]+layer*14+wave*spread*52,FRONT+layer*28+cloud*14*spread);
      }
      g.endShape();
    }
  }
  // Two slightly detuned carriers interfere around the instantaneous raw signal.
  // Their spatial/hue phase difference vanishes continuously at the collapse line.
  for(const packet of s.interferencePackets){
    const progress=clamp((t-packet.born)/TRANSIT),spread=1-smooth(progress);
    const envelope=Math.sin(progress*Math.PI*.5)*(.45+packet.energy);
    for(const [width,opacity]of [[6,.19],[1.2,.72]]){
      g.strokeWeight(width*strokeScale);
      for(const carrier of [-1,1]){
        const offset=carrier*(13+Math.sin(t*.7)*3)*spread;
        g.stroke((hue+offset+360)%360,75,100,110*envelope*opacity);g.beginShape();
        for(let i=0;i<RAW_POINTS;i++){
          const u=i/(RAW_POINTS-1),point=position(0,u*COLS,current);
          const phase=u*Math.PI*14-progress*9+carrier*(.55+u*.28)*spread;
          const raw=packet.raw[i],other=packet.raw[Math.min(RAW_POINTS-1,i+1)];
          const beat=Math.sin(phase)+Math.sin(phase*1.075+carrier*.8*spread);
          const perturb=(raw*64+beat*(10+packet.energy*15)+(other-raw)*22)*spread;
          g.vertex(point[0]+carrier*spread*5,point[1]+spread*42+perturb,
            FRONT+spread*175+carrier*spread*3);
        }
        g.endShape();
      }
    }
  }
  // A small seeded swarm diffuses toward the collapse front and vanishes into it.
  for(let particle=0;particle<56;particle++){
    const speed=.13+hash(particle+1501)*.23;
    const phase=1-((t*speed+hash(particle+1601))%1);
    const i=hash(particle+1701)*COLS,point=position(0,i,current);
    const drift=(p.noise(particle*.7,t*.3)-.5)*2;
    const x=point[0]+drift*phase*70,y=point[1]+phase*74+drift*phase*40;
    const z=FRONT+phase*170,alpha=Math.sin(phase*Math.PI)*(.6+emitter)*85;
    g.stroke((hue+hash(particle+1801)*55)%360,55,100,alpha*.22);
    g.strokeWeight((5+hash(particle+1901)*5)*strokeScale);g.point(x,y,z);
    g.stroke((hue+hash(particle+1801)*55)%360,30,100,alpha*.7);
    g.strokeWeight(1.4*strokeScale);g.point(x,y,z);
  }
  // Tenfold radiance, modulated locally by the mean amplitude in each log band.
  // Color is attached to each vertex so loud frequencies light up their own segment.
  const lineAmplitudes=Array.from({length:COLS+1},(_,i)=>{
    const bin=i/COLS*Math.max(0,levels.length-1),lo=Math.floor(bin),f=bin-lo;
    return clamp((levels[lo]||0)*(1-f)+(levels[Math.min(levels.length-1,lo+1)]||0)*f);
  });
  const LINE_GAIN=10;
  for(const [width,alpha,saturation]of [[42,10,90],[27,18,85],[16,34,75],[8,64,60],[3.5,145,30],[1.3,245,5]]){
    g.strokeWeight(width*(1+emitter*.35+pulse*.22+charge*.35)*strokeScale);
    g.beginShape();
    for(let i=0;i<=COLS;i++){
      const localGain=LINE_GAIN*(1+lineAmplitudes[i]*2);
      const radiance=alpha*(.90+emitter*1.4+pulse*.90+charge*1.4)*localGain;
      g.stroke(rowHue(hue),saturation,100,Math.min(255,radiance));
      const point=position(0,i,current);g.vertex(point[0],point[1]-.7,point[2]);
    }
    g.endShape();
  }
  // Several recent slices retain a fading radiance behind the collapse front.
  const glowRows=s.rows.filter(row=>t-row.born>1/RATE&&t-row.born<4.5);
  for(let j=0;j<glowRows.length;j+=3){
    const row=glowRows[j],seconds=t-row.born;
    g.stroke(rowHue(row.hue??hue),60,100,85*Math.exp(-seconds/1.5)*(.8+emitter+charge*.35));
    g.strokeWeight(2.5*strokeScale);g.beginShape();
    for(let i=0;i<=COLS;i++){
      const point=position(0,i,row);g.vertex(point[0],point[1]-.7,point[2]);
    }
    g.endShape();
  }

}finally{
  gl.depthMask(true);g.blendMode(p.BLEND);g.pop();
}
p.blendMode(p.BLEND);p.colorMode(p.RGB,255);if(a.directWebGL&&a.presentWebGL){p.clear();a.presentWebGL(g.canvas,true);}
else{p.background(2,3,10);p.imageMode(p.CORNER);p.image(g,0,0,w,h);}
// Elliptical screen-space falloff masks the deliberately sparse outer copies.
// The 2D layer also sits above the direct WebGL canvas, so both render paths match.
const ctx=p.drawingContext;
ctx.save();ctx.translate(w*.5,h*.46);ctx.scale(w,h);
const vignette=ctx.createRadialGradient(0,0,.16,0,0,.72);
vignette.addColorStop(0,'rgba(0,0,0,0)');
vignette.addColorStop(.48,'rgba(0,0,0,0.10)');
vignette.addColorStop(.76,'rgba(0,0,0,0.48)');
vignette.addColorStop(1,'rgba(0,0,0,0.92)');
ctx.fillStyle=vignette;ctx.fillRect(-.5,-.46,1,1);ctx.restore();
p.noStroke();p.fill(130,185,180,170);p.textSize(10);p.textAlign(p.LEFT,p.TOP);
if(a.showHUD)p.text('MUNDO MUSICAL',12,12);
