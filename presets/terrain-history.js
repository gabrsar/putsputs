// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-stage
// @element-color 203
// TERRENO MUSICAL / faces opacas, arestas e objetos low poly esparsos.
/* global p, a, s */
// Accumulate only the extra travel so leaving the tutorial never rewinds the grid.
if(a.introActivated||a.introHeat!=null){
  s.extraTravel=(s.extraTravel??0)+.5*Math.max(0,a.time-(s.lastTerrainTime??a.time));
}
s.lastTerrainTime=a.time;
const dt=Math.min(a.dt||1/60,.06),t=a.time+(s.extraTravel??0),w=p.width,h=p.height;
const clamp=v=>Math.max(0,Math.min(1,v));
const HISTORY=24,RATE=12,COLS=48,WIDTH=Math.max(1500,2*(1180-400)*Math.tan(Math.PI*.20)*(w/h)*1.18),LENGTH=12600,FRONT=400;
const centerSegments=32,sideSegments=22;
if(!s.g){
  s.noise=createTerrainNoise(a.seed??1337);
  s.g=createTerrainRenderer();s.dispose=()=>{s.g.remove();};
  // Compile the grid during worker preparation, before its first visible frame.
  if(!a.terrainLegacy)s.g.prepareRows(centerSegments+2*sideSegments+1);
  s.rows=[];s.objects=[];s.lastSample=-Infinity;s.lastSpawn=-10;s.nextSpawn=t+6;s.previous=0;
}
// Resolução da malha independente das bandas: sem colunas demarcando frequências.

// Replay only the incoming strip calculation. No GL draws, RNG, objects or beat events.
function sampleStrip(a){
  const audioDt=Math.max(0,Math.min(.1,a.analysisDt??dt));
  const bands=Object.values(a.groups||{}).sort((x,y)=>x.low-y.low);
  // Leitura local reduzida, sem mudar os grupos dos outros presets.
  const inputLevels=bands.map(g=>g.enabled?g.recordedLevel??(a.visualLevel?a.visualLevel(g.db??-120):clamp(((g.db??-120)+80)/55)):0);
  const bandCount=Math.min(32,bands.length),ceiling=Math.max(250,...bands.map(g=>g.high));
  // Sparse log-band overlaps depend only on editable boundaries.
  if(s.bandEdges?.length!==bands.length*2||bands.some((g,i)=>s.bandEdges[2*i]!==g.low||s.bandEdges[2*i+1]!==g.high)){
    s.bandEdges=bands.flatMap(g=>[g.low,g.high]);
    s.bandWeights=Array.from({length:bandCount},(_,i)=>{
      const lo=25*Math.pow(ceiling/25,i/bandCount),hi=25*Math.pow(ceiling/25,(i+1)/bandCount);
      const entries=[];let weight=0;
      bands.forEach((g,k)=>{
        const overlap=Math.log(Math.min(hi,g.high)/Math.max(lo,g.low));
        if(overlap>0){entries.push({k,overlap});weight+=overlap;}
      });
      for(const entry of entries)entry.overlap/=weight;
      return entries;
    });
  }
  const levels=s.bandWeights.map(entries=>{
    let sum=0;
    for(const entry of entries)sum+=inputLevels[entry.k]*entry.overlap;
    return sum;
  });
  const loud=levels.length?Math.max(...levels):0;
  const musicEnergy=Math.sqrt(inputLevels.reduce((sum,v)=>sum+v*v,0)/Math.max(1,inputLevels.length));
  const average=clamp(a.rhythm?.energy??a.music?.energy??musicEnergy);
  // Follow sustained changes in the musical average before lighting each new slice.
  const rising=Math.min(.18,Math.max(0,(a.rhythm?.energyTrend??a.music?.trend??0)*.35));
  const targetActivity=clamp((average+rising-.06)/.55);
  s.sceneActivity??=targetActivity;
  s.sceneActivity+=(targetActivity-s.sceneActivity)*(1-Math.exp(-audioDt/2.5));
  const heat=a.introHeat;
  const introPulse=(a.introBeat||0)*(heat??0);
  const groundLight=heat==null ? .32+.68*s.sceneActivity:.48+.38*heat+.24*introPulse;
  // Timbre drives the palette; silence holds its last color instead of cycling.
  let total=0,centroid=0,secondMoment=0;
  levels.forEach((v,i)=>{
    const position=i/Math.max(1,levels.length-1),energy=v*v;
    total+=energy;centroid+=energy*position;secondMoment+=energy*position*position;
  });
  const mean=total>.001?centroid/total:.47;
  const spread=total>.001?Math.sqrt(Math.max(0,secondMoment/total-mean*mean)):.24;
  // Only incoming samples respond to the source. Keep preview/mono fallbacks neutral.
  const spatial=a.stereo?.available?a.stereo.width??0:0;
  s.stereoWidth=(s.stereoWidth??0)+(spatial-(s.stereoWidth??0))*(-Math.expm1(-audioDt/.25));
  const brightness=a.timbre?clamp(Math.log2(a.timbre.centroidHz/80)/7):mean;
  // New samples only. Old slices keep the hue recorded at their birth.
  const dawn=a.presetParams?.paletteMode===1;
  const palette=dawn?[268,292,318,341,365,383,401]:[154,183,205,231,258,286,321];
  const colorIndex=clamp((mean+.18*(brightness-mean)-.10)/.76+(spread-.23)*.28)*(palette.length-1);
  const paletteStart=Math.floor(colorIndex),paletteEnd=Math.min(palette.length-1,paletteStart+1);
  const timbreHue=palette[paletteStart]+(palette[paletteEnd]-palette[paletteStart])*(colorIndex-paletteStart);
  const hueDelta=(from,to)=>((to-from+540)%360)-180;
  const warmth=clamp((average-.18)/.55);
  const targetHue=(timbreHue+hueDelta(timbreHue,dawn?36:338)*warmth*.72+360)%360;
  s.hue??=targetHue;
  // A deliberate palette change should reach the next ridge promptly, even
  // in silence. Keep the slow timbre response at all other times.
  if(s.dawn!=null&&s.dawn!==dawn)s.paletteFade=.95;
  s.dawn=dawn;
  if(total>.001||s.paletteFade>0){
    const response=s.paletteFade>0?.22:5.2;
    s.hue=(s.hue+hueDelta(s.hue,targetHue)*(1-Math.exp(-audioDt/response))+360)%360;
    if(s.paletteFade>0)s.paletteFade-=audioDt;
  }
  // Only new rows take the pointer color. Recorded rows retain their own hue.
  // The tutorial terrain travels from green through cyan to blue.
  if(a.introActivated)s.introAge=(s.introAge??0)+audioDt;
  const hue=a.introActivated?142+76*clamp((s.introAge-.65)/3.3):heat==null?s.hue:222+138*heat;
  // Fixed logarithmic axis shared by the relief and generation line.
  const bandAt=u=>u*Math.max(0,levels.length-1);
  // Filter the incoming relief before recording a row, using real audio time.
  if(s.reliefLevels?.length!==levels.length)s.reliefLevels=levels.slice();
  const attack=1-Math.exp(-audioDt/.055),release=1-Math.exp(-audioDt/.16);
  for(let i=0;i<levels.length;i++){
    const held=s.reliefLevels[i];
    s.reliefLevels[i]=held+(levels[i]-held)*(levels[i]>held?attack:release);
  }
  const sideWeight=.25*(1-.8*s.stereoWidth)*(1-.8*clamp((musicEnergy-.22)/.62));
  const terrainSamples=s.reliefLevels.map((v,i)=>{
    const left=s.reliefLevels[Math.max(0,i-1)];
    const right=s.reliefLevels[Math.min(levels.length-1,i+1)];
    return (sideWeight*left+4*v+sideWeight*right)/(4+2*sideWeight);
  });
  const terrainSample=index=>terrainSamples[Math.max(0,Math.min(levels.length-1,index))]??0;
  const values=Array.from({length:COLS+1},(_,i)=>{
    if(!levels.length)return 0;
    const pos=bandAt(i/COLS),lo=Math.floor(pos),f=pos-lo;
    // Cubic interpolation preserves slope across frequency samples, avoiding flat steps.
    const v0=terrainSample(lo-1),v1=terrainSample(lo),v2=terrainSample(lo+1),v3=terrainSample(lo+2);
    const interpolated=.5*((2*v1)+(-v0+v2)*f+(2*v0-5*v1+4*v2-v3)*f*f+(-v0+3*v1-3*v2+v3)*f*f*f);
    const note=Math.pow(clamp(interpolated),1.1);
    const response=heat==null?1:.22+.78*heat;
    return clamp(note*response);
  });
  s.liftEnergy??=musicEnergy;
  s.liftEnergy+=(musicEnergy-s.liftEnergy)*(1-Math.exp(-audioDt/.18));
  const transient=clamp(((a.input?.crestDb??6)-6)/12);
  const accent=heat==null?loud*(a.rhythm?.beatPulse??0):0;
  const rowLift=s.liftEnergy*95-150+accent*(6+9*transient);
  return {audioDt,bands,inputLevels,loud,musicEnergy,heat,introPulse,groundLight,hue,values,rowLift,bandAt,terrainSample};
}
if(!s.rows.length&&a.visualHistory?.length){
  for(const frame of a.visualHistory){
    if(frame.time<=t-HISTORY||frame.time>t-1/RATE)continue;
    const strip=sampleStrip(frame);
    s.rows.push({born:frame.time,values:strip.values,hue:strip.hue,lift:strip.rowLift,light:strip.groundLight});
    s.lastSample=frame.time;
  }
}
if(s.preparing)return;
const {audioDt,bands,inputLevels,loud,musicEnergy,heat,introPulse,groundLight,hue,values,rowLift,bandAt,terrainSample}=sampleStrip(a);
if(t-s.lastSample>=1/RATE){
  // Lay down the hue gradually across a bank of rows, then keep it fixed.
  const pigment=heat==null&&!a.introActivated?a.elementHue?.(t*.65)??hue:hue;
  s.rows.push({born:t,values,hue:pigment,lift:rowLift,light:groundLight});
  s.lastSample=t;
}
while(s.rows.length&&t-s.rows[0].born>=HISTORY)s.rows.shift();
const strongBeat=bands.some((g,i)=>g.enabled&&g.hit&&(inputLevels[i]||0)>.72);
// Stable non-musical foothills fill only the missing past. The join inherits
// the oldest real contour and scrolls out naturally with the recorded rows.
if(!s.foothills&&s.rows.length){
  const first=s.rows[0];
  s.foothills=[];
  for(let age=.25;age<HISTORY-(t-first.born);age+=.25){
    const weight=clamp(age/1.8),blend=weight*weight*(3-2*weight);
    const relief=first.values.map((value,i)=>{
      const ridge=s.noise(11+i*.085,23+age*.38);
      return value+(Math.max(0,ridge-.24)*.96-value)*blend;
    });
    s.foothills.unshift({born:first.born-age,values:relief,hue:first.hue,
      lift:first.lift,light:first.light+(.62-first.light)*blend});
  }
}
while(s.foothills.length&&s.foothills[0].born<=t-HISTORY)s.foothills.shift();
const abnormal=loud>.88&&s.previous<.70;s.previous=loud;
if(loud>.10&&t-s.lastSpawn>3&&((strongBeat||abnormal)||t>s.nextSpawn)){
  const col=3+Math.floor(Math.random()*(COLS-6));
  s.objects.push({born:t,col,hue,ground:30-values[col]*350+rowLift,
    kind:Math.floor(Math.random()*6),turn:Math.random()*Math.PI*2,seed:Math.random()});
  s.lastSpawn=t;s.nextSpawn=t+5+Math.random()*10;
}
while(s.objects.length&&(s.objects.length>12||t-s.objects[0].born>=HISTORY))s.objects.shift();
const scale=a.shaderScale??1;
const g=s.g,rw=Math.max(1,Math.round(w*scale)),rh=Math.max(1,Math.round(h*scale));
if(g.width!==rw||g.height!==rh)g.resizeCanvas(rw,rh);
g.terrainWidth=WIDTH;
g.clear();g.resetMatrix();g.colorMode('hsb',360,100,100,255);g.background(heat==null&&!a.introActivated?225:hue,60,4+4*introPulse);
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
const bassLevels=inputLevels.filter((_,i)=>bands[i].low<180);
const bassEnergy=bassLevels.reduce((sum,v)=>sum+v,0)/Math.max(1,bassLevels.length);
const calmStarBoost=1+.55*(1-s.sceneActivity);
const sky=a.presetParams??{};
const skyDt=Math.max(0,Math.min(.2,t-(s.skyTime??t)))*(sky.skyDrift??1);s.skyTime=t;
const skyScale=Math.max(.7,scale),starBuckets=32;
// Bucket centers stay fixed in Hz when the audio groups change or are muted.
const starBucket=i=>Math.floor(hash(i+2071)*starBuckets);
const starLevels=Array.from({length:starBuckets},(_,i)=>{
  const hz=25*800**((i+.5)/starBuckets);
  return inputLevels[bands.findIndex(band=>band.low<=hz&&hz<band.high)]??0;
});
const starReach=2*Math.tan(fov*.5)/rh;
// Keep stars alive when thinning the sky so existing points never jump.
const starCount=Math.min(360,Math.max(0,Math.round(sky.starCount??120)));
s.stars??=[];
while(s.stars.length<starCount){
 const i=s.stars.length;
 s.stars.push({
  travel:hash(i+11)*11500,cycle:0,bucket:starBucket(i),
  speed:(85+hash(i+41)*260)*(.65+musicEnergy*.9),
  x:(hash(i+301)-.5)*14500,y:-900-hash(i+601)*4500,
  size:1.2+hash(i+71)*1.4,phase:hash(i+81)*Math.PI*2,
  frequency:1.4+hash(i+91)*4
 });
}
g.noFill();g.beginSky();
// Broad, faint lobes recede along Z in the same light batch as the stars.
const nebulaDistance=14500;
s.nebulas??=Array.from({length:3},(_,i)=>({
  travel:(.14+i*.37)*nebulaDistance,
  speed:180+hash(2501+i)*100,
  x:(i-1)*3900+(hash(2511+i)-.5)*1000,
  y:-2050-hash(2521+i)*1800,
  span:1840+hash(2531+i)*850,
  width:1850+hash(2541+i)*950,
  hue:218+i*27
}));
for(const cloud of s.nebulas){
  cloud.travel=(cloud.travel+skyDt*cloud.speed)%nebulaDistance;
  const distance=cloud.travel/nebulaDistance;
  const alpha=ease(distance/.10)*(1-ease((distance-.42)/.58));
  const z=-3000-cloud.travel,depth=cameraZ-z;
  const width=Math.min(.45*rh,cloud.width/(starReach*depth));
  for(const [dx,dy,extent,thickness,opacity]of [[0,0,1,1,3.4],[-.38,-.22,.67,.82,2.7],[.35,.18,.61,.76,2.5]]){
    const x=cloud.x+dx*cloud.span,y=cloud.y+dy*cloud.width,span=cloud.span*extent;
    g.stroke(cloud.hue,57,83,alpha*opacity*(sky.nebulaGlow??1));
    g.strokeWeight(width*thickness);
    g.line(x-span,y-span*.10,z,x+span,y+span*.10,z);
  }
}
for(let i=0;i<starCount;i++){
  const star=s.stars[i];star.travel+=skyDt*star.speed;
  star.bucket??=starBucket(i);
  if(star.travel>=11500){
    star.travel%=11500;star.cycle++;
    star.speed=(85+hash(i+41+star.cycle*151)*260)*(.65+musicEnergy*.9);
  }
  if((a.shaderTier??3)<2&&i%2!==0)continue;
  const depth=star.travel/11500,z=600-star.travel,x=star.x,y=star.y;
  const fade=(1-depth)**(a.presetParams?.terrainStarFade??.64),sizing=1-depth*.52,signal=starLevels[star.bucket];
  const wave=Math.sin(t*star.frequency+star.phase)*Math.sin(t*star.frequency*.63+star.phase*1.7);
  const treble=i%3===0?ease((star.bucket-18)/13):0;
  const glint=i%9===0||treble>.36?signal*Math.max(0,wave)**4:0;
  const proximity=(1-depth)**2;
  const alpha=Math.min(255,fade*(62+proximity*110+signal*(138+wave*42+treble*78)+glint*24)*calmStarBoost);
  const skyDepth=cameraZ-z;
  const horizon=1-ease(Math.abs(y-cameraY)/(skyDepth*.30));
  const tint=(a.presetParams?.terrainStarHue??215)+(hash(i+101)-.5)*54;
  const color=tint+horizon*(wave*(13+signal*21)+(hue-tint)*.15);
  const size=star.size*sizing*Math.max(1,scale)*(sky.starSize??1);
  if(glint>.05){
    g.stroke(color,42,100,alpha*glint*.16);
    g.strokeWeight(size+1.5*glint*sizing*skyScale);g.point(x,y,z);
  }
  if(glint>.25){
    const reach=glint*2.2*sizing*skyScale*skyDepth*starReach;
    g.stroke(color,27,100,alpha*glint*.36);g.strokeWeight(.68*sizing*skyScale);
    g.line(x-reach,y,z,x+reach,y,z);g.line(x,y-reach*.78,z,x,y+reach*.78,z);
  }
  g.stroke(color,34,100,alpha*.24);
  g.strokeWeight(.72*sizing*skyScale);g.line(x,y,z,x,y,z+star.speed*.11);
  g.stroke(color,15+19*horizon,100,alpha);
  g.strokeWeight(size);g.point(x,y,z);
}
// Rare bass explosions, gated by attack, loudness and a long real-audio cooldown.
const audioNow=a.analysisTime??t;
s.nextMeteor??=audioNow+8;s.boomFloor??=bassEnergy;s.boomPrevious??=bassEnergy;
const boom=bassEnergy>.62&&loud>.78&&bassEnergy-s.boomPrevious>.14&&
  bassEnergy>s.boomFloor*1.25&&(strongBeat||(a.rhythm?.onset??0)>.3);
const highLevels=inputLevels.filter((_,i)=>bands[i].low>=1200);
const highPeak=highLevels.length?Math.max(...highLevels):0;
s.highPrevious??=highPeak;s.highFloor??=highPeak;s.nextFireMeteor??=audioNow+14;
const extreme=(loud>.94&&musicEnergy>.56&&strongBeat&&bassEnergy-s.boomPrevious>.18)||
  (highPeak>.95&&highPeak-s.highPrevious>.20&&highPeak>s.highFloor*1.32&&musicEnergy>.45);
s.meteors??=[];s.meteorCount??=0;
if(extreme&&audioNow>s.nextFireMeteor){
  const seed=++s.meteorCount,side=hash(seed+911)>.5?1:-1;
  s.meteors.push({born:t,duration:.94,seed,fire:true,x:-side*(2800+hash(seed+921)*900),
    y:-3200-hash(seed+931)*900,z:-3000-hash(seed+941)*1700,
    vx:side*(6800+hash(seed+951)*1400),vy:1200+hash(seed+961)*600});
  s.nextFireMeteor=audioNow+55+hash(seed+971)*35;
  s.nextMeteor=Math.max(s.nextMeteor,audioNow+12);
}
if(boom&&audioNow>s.nextMeteor){
  const seed=++s.meteorCount,side=hash(seed+401)>.5?1:-1;
  s.meteors.push({born:t,duration:.72,seed,x:-side*(2500+hash(seed+411)*1400),
    y:-2500-hash(seed+421)*900,z:-2600-hash(seed+431)*2200,
    vx:side*(5000+hash(seed+441)*1300),vy:1000+hash(seed+451)*750});
  s.nextMeteor=audioNow+22+hash(seed+461)*28;
}
s.boomPrevious=bassEnergy;s.boomFloor+=(bassEnergy-s.boomFloor)*(1-Math.exp(-dt/2));
s.highPrevious=highPeak;s.highFloor+=(highPeak-s.highFloor)*(1-Math.exp(-dt/2));
s.meteors=s.meteors.filter(m=>t-m.born<m.duration);
for(const meteor of s.meteors){
  const age=t-meteor.born,life=age/meteor.duration;
  const fade=ease(life/.10)*(1-ease((life-.59)/.41)),tail=Math.min(age,(meteor.fire?.68:.42)*(sky.meteorTrail??1));
  const headX=meteor.x+meteor.vx*age,headY=meteor.y+meteor.vy*age;
  for(const [width,opacity]of meteor.fire?[[34,34],[16,91],[7,175],[2.5,255]]:[[13,40],[5,106],[1.6,238]]){
    g.strokeWeight(width*skyScale);g.beginShape();
    for(let i=10;i>=0;i--){
      const u=i/10,behind=u*tail;
      g.stroke(meteor.fire?42-34*u:188+62*u,meteor.fire?75-42*u:14+55*u,100,opacity*fade*(1-u)**2);
      g.vertex(headX-meteor.vx*behind,headY-meteor.vy*behind,meteor.z);
    }
    g.endShape();
  }
  g.stroke(meteor.fire?36:191,meteor.fire?38:13,100,fade*243);g.strokeWeight((meteor.fire?8:3.5)*skyScale);g.point(headX,headY,meteor.z);
  for(let i=0;i<(meteor.fire?12:6);i++){
    const seed=(meteor.seed??0)*19+i,behind=tail*(.18+hash(seed+514)*.78);
    g.stroke(meteor.fire?12+hash(seed+519)*40:190+hash(seed+519)*62,meteor.fire?85:50,100,fade*(1-behind/.72)*110);
    g.strokeWeight((.8+hash(seed+521)*(meteor.fire?2.8:1.4))*skyScale);
    g.point(headX-meteor.vx*behind,headY-meteor.vy*behind+(hash(seed+527)-.5)*220*behind,meteor.z);
  }
}
// Cache the fracture for one attack. Its afterglow follows real audio time.
g.mode=a.presetParams?.terrainMode??0;
if(((g.mode&2)!==0)){
  const onset=a.rhythm?.onset??0;
  const attack=(strongBeat&&!s.wasHit)||(onset>.28&&!s.wasOnset&&loud>.25)||boom;
  s.wasHit=strongBeat;s.wasOnset=onset>.28;
  const interval=a.rhythm?.confidence>.45&&a.rhythm.bpm>0?60/a.rhythm.bpm:.5;
  const cooldown=Math.max(.34,Math.min(.55,interval*.78));
  s.stormAge=(s.stormAge??Infinity)+audioDt;
  if(attack&&s.stormAge>=cooldown){
    s.stormAge=0;
    s.strikeIndex=(s.strikeIndex??0)+1;
    let seed=79001+s.strikeIndex*1024;
    const random=()=>hash(seed++);
    s.stormPower=clamp(.48+.32*bassEnergy+.32*onset+(boom?.18:0));
    s.strikeX=.19+.62*random();
    s.forks=[];
    // Midpoint displacement at progressively finer scales, in screen heights.
    function fracture(start,end,depth,weight){
      const path=[start];
      function split(from,to,n){
        if(!n){path.push(to);return;}
        const dx=to[0]-from[0],dy=to[1]-from[1],offset=(random()-.5)*.63;
        const mid=[from[0]+dx*.5+dy*offset,from[1]+dy*.5-dx*offset];
        split(from,mid,n-1);split(mid,to,n-1);
      }
      split(start,end,depth);
      s.forks.push({path,weight});
      return path;
    }
    const trunk=fracture([0,-.025],[(random()-.5)*.33,.53],7,1);
    for(let i=0;i<7;i++){
      const root=trunk[12+i*13+Math.floor(random()*12)];
      const side=random()<.5?-1:1,len=.055+random()*.15;
      const branch=fracture(root,[root[0]+side*len,root[1]+len*(random()+.24)],5,.52);
      const twig=branch[10+Math.floor(random()*12)];
      fracture(twig,[twig[0]+side*len*.42,twig[1]+len*.15],3,.26);
    }
  }
  g.flash=(s.stormPower??0)*Math.exp(-s.stormAge/.155);
  if(g.flash>.035){
    // Project onto a plane behind the terrain, using the existing additive line batch.
    const depth=16000,span=2*depth*Math.tan(fov*.5),cs=Math.cos(pitch),sn=Math.sin(pitch);
    const strength=g.flash*Math.exp(-s.stormAge/.36);
    for(const {path,weight} of s.forks){
      for(const [width,sat,alpha] of [[25,74,42],[7,56,132],[1.9,9,255]]){
        g.strokeWeight(width*weight*Math.max(.7,rh/900));g.beginShape();
        for(let i=0;i<path.length;i++){
          const [x,y]=path[i],v=(y-.5)*span;
          const taper=weight===1?1:1-i/path.length;
          g.stroke(226,sat,100,alpha*strength*taper*(1-ease((y-.38)/.14)));
          g.vertex(((s.strikeX-.5)*w/h+x)*span,cameraY+depth*sn+v*cs,cameraZ-depth*cs+v*sn);
        }
        g.endShape();
      }
    }
  }
}else{
  s.stormAge=Infinity;s.wasHit=s.wasOnset=false;
}
g.blendMode('blend');
const far={born:t-HISTORY,values:new Array(COLS+1).fill(0),hue,empty:true,lift:-160};
// A sparse, dim scaffold occupies only the part that has no musical history yet.
const first=s.foothills[0]??s.rows[0];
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
const current={born:t,values,hue,lift:rowLift,light:groundLight};
// Every recorded slice keeps its own color boundary in the surface.
// Absolute sample ticks determine which crosswise lines fade first at a distance.
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const rowDetail=(age,tick)=>{
  const cutoff=tick%2?.53:tick%4?.72:tick%8?.89:1;
  return 1-smooth((age-(cutoff-.07))/.07);
};
const rows=s.visibleRows??=[];
let visibleCount=0;
function include(row,edge){
  const slot=rows[visibleCount++]??={};
  slot.row=row;slot.edge=edge;
}
include(far,0);
for(const row of ghostRows)include(row,0);
for(const sequence of [s.foothills,s.rows])for(const row of sequence){
  const seconds=t-row.born;
  if(seconds<=1/RATE)continue;
  include(row,rowDetail(seconds/HISTORY,Math.round(row.born*RATE)));
}
include(current,1);
rows.length=visibleCount;
// New strips stand out through radiance, with their original musical hue intact.
const freshAt=age=>Math.exp(-Math.max(0,age)*HISTORY/5.5);
const rowHue=base=>(base+360)%360;
// Each recorded slice owns its elevation; incoming audio never moves older terrain.
const fogAt=age=>Math.exp(-Math.max(0,age-.22)*3.4)*(1-smooth((age-.87)/.13));
const gridSaturation=80,gridWeight=age=>.95-.55*smooth((age-.16)/.76);
// Lateral spacing matches the main strip at each seam, then opens up gradually.
const seamTangent=sideSegments/centerSegments;
// Preserve the original curve as the main strip grows to fill wider viewports.
const bend=x=>Math.pow(Math.max(0,Math.abs(x)/WIDTH-.30)*1500,2)*.000085;
// Only unrecorded space fluctuates; recorded slices remain geometrically fixed.
const uncertainty=(row,x)=>{
  if(!row.empty)return 0;
  const z=FRONT-(t-row.born)/HISTORY*LENGTH;
  const join=first?smooth((first.born-row.born)/.8):1;
  const drift=Math.sin(t*.17)*130;
  const cloud=(s.noise(50+(x+drift)*.003,40+z*.0015+t*.11,t*.13)-.5)*2;
  const ripple=Math.sin(x*.014-z*.004+t*.9+cloud*4)*.25;
  return (cloud+ripple)*(36+musicEnergy*20)*join;
};
const heightAt=(row,index)=>{
  // Ease the signal to a horizontal tangent at both side seams.
  const edge=3,d=Math.min(index,COLS-index);
  if(d<edge){const eased=d*d*(2*edge-d)/(edge*edge);index=index<COLS/2?eased:COLS-eased;}
  const lo=Math.floor(index),hi=Math.min(COLS,lo+1),f=index-lo;
  return row.values[lo]*(1-f)+row.values[hi]*f;
};
const position=(tile,i,row)=>{
  const u=i/COLS;
  const x=tile===0?(u-.5)*WIDTH:tile*(.5+seamTangent*u+(2-seamTangent)*u*u*u)*WIDTH;
  const sample=tile===0?i:tile<0?0:COLS;
  const age=(t-row.born)/HISTORY;
  const relief=tile===0?1:1-u*u*(3-2*u);
  const drop=row.empty?(row.lift??-160):(row.lift??(Math.max(...row.values)*350-160));
  return [x,30+drop-heightAt(row,sample)*350*relief-bend(x)+uncertainty(row,x),FRONT-age*LENGTH];
};
// Both tapered sides share seam vertices with the center in one continuous strip.
const columns=s.columns??=[];
if(!columns.length){
  for(let i=sideSegments;i>0;i--)columns.push([-1,i*COLS/sideSegments]);
  for(let i=0;i<=centerSegments;i++)columns.push([0,i*COLS/centerSegments]);
  for(let i=1;i<=sideSegments;i++)columns.push([1,i*COLS/sideSegments]);
}
// Only depth changes as archived rows travel. Rebuild their coordinates on resize.
if(s.pointWidth!==WIDTH){s.pointWidth=WIDTH;s.recordedPoints=new WeakMap();}
// Fixed grazing light. Bake a slope response once per recorded vertex.
function shadeSlice(slice){
  for(let i=0;i<slice.length;i++){
    const l=slice[Math.max(0,i-1)],r=slice[Math.min(slice.length-1,i+1)];
    const slope=(r[1]-l[1])/(r[0]-l[0]);
    const crest=clamp((l[1]+r[1]-2*slice[i][1])/32);
    slice[i][3]=1+.55*slope/Math.sqrt(1+slope*slope)+.68*crest;
  }
  return slice;
}
const points=s.slices??=[];
points.length=rows.length;
const resident=g.beginRows(columns.length,rows.length,!a.terrainLegacy);
for(let j=0;j<rows.length;j++){
  const row=rows[j].row;
  if(row.empty||row===current){
    points[j]=shadeSlice(columns.map(([tile,i])=>position(tile,i,row)));continue;
  }
  let slice=s.recordedPoints.get(row);
  if(!slice){
    slice=shadeSlice(columns.map(([tile,i])=>position(tile,i,row)));
    s.recordedPoints.set(row,slice);
  }
  const z=FRONT-(t-row.born)/HISTORY*LENGTH;
  if(resident)slice[0][2]=z;
  else for(const point of slice)point[2]=z;
  points[j]=slice;
}
// Opaque faces hide the triangulation: only rectangular mesh edges are drawn.
g.fadeTerrainEdges(true);
gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);g.noStroke();
if(resident)g.stageRows(points);
for(let j=0;j<rows.length-1;j++){
  const newer=rows[j+1].row,age=(t-newer.born)/HISTORY;
  const fog=fogAt(age),fresh=freshAt(age),from=points[j],to=points[j+1];
  if(newer.empty)g.fill(rowHue(hue),38,(3+fog*2.5)*groundLight,255);
  else g.fill(rowHue(newer.hue),65,(3+fog*(4+fresh*5))*(newer.light??groundLight),255);
  g.surfaceStrip(from,to,j);
}
gl.disable(gl.POLYGON_OFFSET_FILL);g.noFill();
const gridScale=Math.max(1,scale);
for(let j=0;j<rows.length-1;j++){
  const {row:newer,edge}=rows[j+1];
  if(newer.empty)continue;
  const age=(t-newer.born)/HISTORY,fresh=freshAt(age),from=points[j],to=points[j+1];
  const color=rowHue(newer.hue),brightness=(55+fresh*35)*fogAt(age)*(newer.light??groundLight);
  g.strokeWeight(gridWeight(age)*gridScale);
  g.stroke(color,gridSaturation,brightness,255);
  g.gridLines(from,to,false,j);
  if(edge>0){
    g.stroke(color,gridSaturation,brightness,255*edge);
    g.gridLines(to,to,true,j);
  }
}
// Defocused probability contours replace the rigid ghost grid with soft wisps.
// Two sparse glow layers avoid a full-screen blur or feedback buffer.
if(ghostRows.length){
  g.push();gl.depthMask(false);g.blendMode('add');g.noFill();
  const field=s.ghostField??=new Float64Array(61*(Math.ceil(HISTORY/.75)+1));
  for(let j=0;j<ghostRows.length;j++)for(let i=0;i<=60;i++){
    const x=(i/60-.5)*WIDTH*5;
    field[61*j+i]=-130-bend(x)+uncertainty(ghostRows[j],x);
  }
  for(const [width,opacity]of [[11,.12],[4,.24]]){
    g.strokeWeight(width*strokeScaleForField());g.beginShape('lines');
    for(let j=0;j<ghostRows.length;j++){
      const row=ghostRows[j],age=(t-row.born)/HISTORY;
      const join=first?smooth((first.born-row.born)/1.2):1;
      const alpha=125*fogAt(age)*join*opacity*(.65+.35*Math.sin(j*2.17+t*.63)**2);
      g.stroke((hue+18*Math.sin(j*.7+t*.2)+360)%360,45,85,alpha);
      for(let i=0;i<60;i++){
        const x=(i/60-.5)*WIDTH*5,nx=((i+1)/60-.5)*WIDTH*5;
        const z=FRONT-age*LENGTH;
        g.vertex(x,field[61*j+i],z);
        g.vertex(nx,field[61*j+i+1],z);
        if(j>0&&i%6===0){
          const previous=ghostRows[j-1],pz=FRONT-(t-previous.born)/HISTORY*LENGTH;
          g.vertex(x,field[61*j+i],z);
          g.vertex(x,field[61*(j-1)+i],pz);
        }
      }
    }
    g.endShape();
  }
  g.blendMode('blend');gl.depthMask(true);g.pop();
}
g.fadeTerrainEdges(false);
function strokeScaleForField(){return Math.max(.8,rw/Math.max(1,w));}
for(const object of s.objects){
  const age=(t-object.born)/HISTORY,fog=fogAt(age);
  if(fog<.035)continue;
  const x=(object.col/COLS-.5)*WIDTH,z=FRONT-age*LENGTH;
  g.push();g.translate(x,object.ground-bend(x),z);g.rotateY(object.turn);
  object.hue??=hue;
  g.stroke((object.hue+object.kind*18)%360,60,fog*85*groundLight,255);g.strokeWeight(.8);
  g.fill(object.hue,40,(4+fog*7)*groundLight,255);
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
s.emitterEnergy+=(loud-s.emitterEnergy)*(1-Math.exp(-audioDt/(loud>s.emitterEnergy?.075:.38)));
const emitterHit=bands.some((g,i)=>g.enabled&&g.hit&&(inputLevels[i]||0)>.25);
s.emitterPulse=Math.max(emitterHit?Math.max(.35,loud):0,(s.emitterPulse||0)*Math.exp(-audioDt/.75));
const emitter=s.emitterEnergy,pulse=s.emitterPulse,charge=s.collapseCharge,strokeScale=rw/Math.max(1,w);
g.push();
gl.depthMask(false);
try{
  g.blendMode('add');g.noFill();g.strokeJoin('round');g.strokeCap('round');
  // Unresolved waves fluctuate ahead of the birth line, even once history is full.
  const sourcePoints=Array.from({length:COLS+1},(_,i)=>position(0,i,current));
  const fieldLayers=10;
  for(let layer=1;layer<=fieldLayers;layer++){
    const spread=layer/fieldLayers;
    const wavePoints=sourcePoints.map(([x,y],i)=>{
      const cloud=(s.noise(i*.12+layer*2.7,t*.38,layer*.7)-.5)*2;
      const wave=cloud+Math.sin(i*.53+t*.75+layer)*.22;
      return [x+wave*spread*60,y+spread*(70+wave*104),FRONT+spread*(140+cloud*28)];
    });
    for(const [width,opacity]of [[13,.14],[4,.30]]){
      g.strokeWeight(width*strokeScale);
      g.stroke((hue+spread*28)%360,55,95,65*opacity*(1-spread*.55));g.beginShape();
      for(const point of wavePoints)g.vertex(...point);
      g.endShape();
    }
  }
  // Two slightly detuned carriers interfere around the instantaneous raw signal.
  // Their spatial/hue phase difference vanishes continuously at the collapse line.
  if(s.interferencePackets.length){
    const carrierBase=Array.from({length:RAW_POINTS},(_,i)=>position(0,i/(RAW_POINTS-1)*COLS,current));
    const carrierHeights=s.carrierHeights??=[new Float64Array(RAW_POINTS),new Float64Array(RAW_POINTS)];
    for(const packet of s.interferencePackets){
      const progress=clamp((t-packet.born)/TRANSIT),spread=1-smooth(progress);
      const envelope=Math.sin(progress*Math.PI*.5)*(.45+packet.energy);
      const detune=(13+Math.sin(t*.7)*3)*spread;
      for(const carrier of [-1,1]){
        const heights=carrierHeights[(carrier+1)/2];
        for(let i=0;i<RAW_POINTS;i++){
          const u=i/(RAW_POINTS-1);
          const phase=u*Math.PI*14-progress*9+carrier*(.55+u*.28)*spread;
          const raw=packet.raw[i],other=packet.raw[Math.min(RAW_POINTS-1,i+1)];
          const beat=Math.sin(phase)+Math.sin(phase*1.075+carrier*.8*spread);
          const perturb=(raw*64+beat*(10+packet.energy*15)+(other-raw)*22)*spread*2;
          heights[i]=carrierBase[i][1]+spread*42+perturb;
        }
      }
      for(const [width,opacity]of [[6,.19],[1.2,.72]]){
        g.strokeWeight(width*strokeScale);
        for(const carrier of [-1,1]){
          const heights=carrierHeights[(carrier+1)/2];
          const xShift=carrier*spread*5,z=FRONT+spread*175+carrier*spread*3;
          g.stroke((hue+carrier*detune+360)%360,75,100,110*envelope*opacity);g.beginShape();
          for(let i=0;i<RAW_POINTS;i++)g.vertex(carrierBase[i][0]+xShift,heights[i],z);
          g.endShape();
        }
      }
    }
  }
  // A small seeded swarm diffuses toward the collapse front and vanishes into it.
  for(let particle=0;particle<56;particle++){
    const speed=.13+hash(particle+1501)*.23;
    const phase=1-((t*speed+hash(particle+1601))%1);
    const i=hash(particle+1701)*COLS,point=position(0,i,current);
    const drift=(s.noise(particle*.7,t*.3)-.5)*2;
    const x=point[0]+drift*phase*70,y=point[1]+phase*74+drift*phase*40;
    const z=FRONT+phase*170,alpha=Math.sin(phase*Math.PI)*(.6+emitter)*85;
    g.stroke((hue+hash(particle+1801)*55)%360,55,100,alpha*.22);
    g.strokeWeight((5+hash(particle+1901)*5)*strokeScale);g.point(x,y,z);
    g.stroke((hue+hash(particle+1801)*55)%360,30,100,alpha*.7);
    g.strokeWeight(1.4*strokeScale);g.point(x,y,z);
  }
  // Radiance modulated locally by the mean amplitude in each log band.
  // Color is attached to each vertex so loud frequencies light up their own segment.
  const lineAmplitudes=Array.from({length:centerSegments+1},(_,i)=>{
    const bin=bandAt(i/centerSegments),lo=Math.floor(bin),f=bin-lo;
    return clamp(terrainSample(lo)*(1-f)+terrainSample(lo+1)*f);
  });
  const LINE_GAIN=a.presetParams?.lineGain??1.25;
  const generationLine=points[points.length-1];
  for(const [width,alpha,saturation]of [[42,10,90],[27,18,85],[16,34,75],[8,64,60],[3.5,145,30],[1.3,245,5]]){
    g.strokeWeight(width*(1+emitter*.35+pulse*.22+charge*.35)*strokeScale);
    g.beginShape();
    for(let i=0;i<=centerSegments;i++){
      // Leave a narrow white core. The wider halo follows local energy.
      const localGain=LINE_GAIN*(width<2?1:.58+lineAmplitudes[i]*1.28);
      const radiance=alpha*(.90+emitter*1.4+pulse*.90+charge*1.4)*localGain*(.55+.45*s.sceneActivity);
      g.stroke(rowHue(hue),saturation,100,Math.min(255,radiance));
      const point=generationLine[sideSegments+i];g.vertex(point[0],point[1]-.7,generationLine[0][2]);
    }
    g.endShape();
  }
  // The newest grid shines continuously, with every third slice lingering farther back.
  for(let j=rows.length-2;j>=0;j--){
    const {row}=rows[j],seconds=t-row.born;
    if(row.empty||seconds>=7.5)break;
    const linger=Math.round(row.born*RATE)%3===0?1:1-smooth((seconds-1.4)/1.9);
    if(linger<=0)continue;
    const fade=linger*Math.exp(-seconds/2.85)*(1-smooth((seconds-5.7)/1.8));
    const color=rowHue(row.hue),slice=points[j];
    for(const [width,opacity]of [[4.8,38],[1.4,122]]){
      g.strokeWeight(width*strokeScale);g.beginShape();
      for(let i=sideSegments;i<=sideSegments+centerSegments;i++){
        const [x,y,,light]=slice[i],z=slice[0][2];
        g.stroke(color,gridSaturation,100,opacity*fade*(row.light??groundLight)*(.48+.42*light));
        g.vertex(x,y-.7,z);
      }
      g.endShape();
    }
  }

}finally{
  gl.depthMask(true);g.blendMode('blend');g.pop();
}
g.drive=(g.drive??0)+(bassEnergy-(g.drive??0))*(1-Math.exp(-audioDt/.27));
g.spark=Math.max(strongBeat?1:0,(g.spark??0)*Math.exp(-audioDt/.55));
g.clock=t;
g.roll=(g.roll??0)+dt*(.14+.32*g.drive);
g.flush();s.renderStats=g.stats;s.gpuFrameMs=g.gpuMs;
const overlay=p.drawingContext;
overlay?.clearRect(0,0,w,h);
if(a.directWebGL && a.presentWebGL)a.presentWebGL(g.canvas,true);
else overlay.drawImage(g.canvas,0,0,w,h);
if(a.showHUD){
  overlay.save();overlay.font='10px sans-serif';overlay.textBaseline='top';
  overlay.fillStyle='rgba(130,185,180,.667)';overlay.fillText((globalThis.PutsI18n?.t('MUNDO MUSICAL')??'MUNDO MUSICAL'),12,12);overlay.restore();
}

// Native WebGL2 backend. All storage/programs are created once per preset lifecycle.
function createTerrainRenderer(){
  const canvas=typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl)throw new Error('Terreno musical requer WebGL 2.');
  const resources={programs:[],textures:[],buffers:[],vaos:[],queries:[]};
  const vignette=`float vignette(){
    vec2 p=(gl_FragCoord.xy/uResolution-vec2(.5,.54))*vec2(1.,.94);
    return 1.-.88*smoothstep(.23,.72,length(p));
  }`;
  const dither=`float dither(vec2 pixel){
    return (fract(52.9829189*fract(dot(pixel,vec2(.06711056,.00583715))))-.5)*3./255.;
  }`;
  const edgeFade=`uniform float uTerrainInvWidth;
  float terrainVisibility(float x){return 1.-smoothstep(.86,2.5,abs(x)*uTerrainInvWidth);}`;
  function program(vs,fs){
    const result=gl.createProgram();resources.programs.push(result);
    for(const [type,source]of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw new Error(error);}
      gl.attachShader(result,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(result);if(!gl.getProgramParameter(result,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(result));
    return result;
  }
  const perspectiveWarp=`uniform vec4 uWarp;
  vec4 projectPoint(vec3 point){
    vec4 pos=uMatrix*vec4(point,1.);
    // Reflect the projected terrain geometry before both copies enter the same spiral.
    if(uWarp.w!=0.)pos.y=uWarp.w*(pos.y*.85-.11*pos.w);
    if((int(uWarp.x)&4)!=0){
      float angle=uWarp.y+1.2*log(max(1.,pos.w/760.));
      vec2 xy=pos.xy*vec2(uWarp.z,1.);
      pos.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*xy/vec2(uWarp.z,1.);
    }
    return pos;
  }`;
  const triangleVertex=`#version 300 es
  precision highp float;
  #ifdef ROWS
  uniform highp sampler2D uSlices;
  layout(location=0)in vec4 pair;
  layout(location=1)in vec4 baseColor;
  #else
  layout(location=0)in vec3 aPosition;layout(location=1)in vec4 aColor;
  #endif
  uniform mat4 uMatrix;out vec4 vColor;out float vWorldX;
  ${perspectiveWarp}
  void main(){
    #ifdef ROWS
    int side=gl_VertexID&1;
    vec3 p=texelFetch(uSlices,ivec2(gl_VertexID/2,int(pair[side])),0).xyz;
    vec3 aPosition=vec3(p.xy,pair[side+2]);
    vec4 aColor=baseColor;
    aColor.rgb*=p.z;
    #endif
    gl_Position=projectPoint(aPosition);vColor=aColor;vWorldX=aPosition.x;}`;
  const triangleFragment=`#version 300 es
  precision highp float;uniform vec2 uResolution;uniform vec3 uBackground;
  in vec4 vColor;in float vWorldX;out vec4 color;${vignette}${edgeFade}${dither}
  void main(){
    vec3 rgb=vColor.a<0.?mix(uBackground,vColor.rgb,terrainVisibility(vWorldX)):vColor.rgb;
    float alpha=abs(vColor.a);
    color=vec4(max(rgb+vec3(dither(gl_FragCoord.xy)/max(alpha,.08)),0.)*vignette(),alpha);
  }`;
  const triangleProgram=program(triangleVertex,triangleFragment);
  const lineVertex=`#version 300 es
  precision highp float;

  #ifdef ROWS
  uniform highp sampler2D uSlices;
  layout(location=0)in vec4 pair;
  layout(location=2)in vec4 gridColor;
  layout(location=3)in vec4 style;
  #else
  layout(location=0)in vec3 aStart;layout(location=1)in vec4 aStartColor;
  layout(location=2)in vec3 aEnd;layout(location=3)in vec4 aEndColor;layout(location=4)in float aWidth;
  #endif
  uniform mat4 uMatrix;uniform vec2 uResolution;
  out vec4 vColor;out vec2 vLocal;out float vWorldX;flat out float vLength;flat out float vRadius;
  ${perspectiveWarp}
  const vec2 corners[4]=vec2[4](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(1,1));
  void main(){
    #ifdef ROWS
    const int n=ROW_WIDTH;
    int k=gl_InstanceID%(n*2-1);
    bool across=k>=n;
    if(style.x==0.||(across&&style.y==0.)){gl_Position=vec4(2.,2.,2.,1.);return;}
    float aWidth=style.x;
    vec4 aStartColor=gridColor;
    if(across)aStartColor.a=style.y;
    vec4 aEndColor=aStartColor;
    int col=across?k-n:k;
    vec3 aStart=vec3(texelFetch(uSlices,ivec2(col,int(across?pair.y:pair.x)),0).xy,across?pair.w:pair.z);
    vec3 aEnd=vec3(texelFetch(uSlices,ivec2(col+int(across),int(pair.y)),0).xy,pair.w);
    #endif
    vec4 c0=projectPoint(aStart),c1=projectPoint(aEnd);
    float d0=c0.z+c0.w,d1=c1.z+c1.w;
    if(d0<=0.&&d1<=0.){gl_Position=vec4(2.,2.,2.,1.);vColor=vec4(0);vLocal=vec2(0);vWorldX=0.;vLength=0.;vRadius=0.;return;}
    if(d0<0.)c0=mix(c0,c1,d0/(d0-d1));else if(d1<0.)c1=mix(c1,c0,d1/(d1-d0));
    vec2 p0=c0.xy/c0.w*uResolution*.5,p1=c1.xy/c1.w*uResolution*.5;
    vec2 delta=p1-p0;float len=length(delta);vec2 dir=len>.001?delta/len:vec2(1.,0.);
    vec2 normal=vec2(-dir.y,dir.x),corner=corners[gl_VertexID];float end=corner.x*.5+.5;
    float radius=max(.15,abs(aWidth)*.5),extent=radius+1.;
    vec2 pixel=mix(p0,p1,end)+dir*corner.x*extent+normal*corner.y*extent;
    gl_Position=vec4(pixel*2./uResolution,mix(c0.z/c0.w,c1.z/c1.w,end),1.);
    vLocal=vec2(end*len+corner.x*extent,corner.y*extent);vLength=len;vRadius=aWidth<0.?-radius:radius;
    vColor=mix(aStartColor,aEndColor,end);vWorldX=mix(aStart.x,aEnd.x,end);
  }`;
  const lineFragment=`#version 300 es
  precision highp float;uniform vec2 uResolution;in vec4 vColor;in vec2 vLocal;in float vWorldX;
  flat in float vLength;flat in float vRadius;out vec4 color;${vignette}${edgeFade}${dither}
  void main(){
    float radius=abs(vRadius),cap=vLocal.x-clamp(vLocal.x,0.,vLength);
    float distance=vRadius<0.?abs(vLocal.y):length(vec2(cap,vLocal.y));
    float coverage=(1.-smoothstep(max(0.,radius-.75),radius+.75,distance))*min(1.,2.*radius);
    float blur=smoothstep(1.,3.,radius),falloff=distance/radius;
    coverage*=mix(1.,exp2(-4.*falloff*falloff),blur);
    if(vRadius<0.){
      // Complementary end fades keep neighboring glow segments from doubling at joints.
      float overlap=max(.25,min(radius,vLength*.5));
      coverage*=smoothstep(-overlap,overlap,min(vLocal.x,vLength-vLocal.x));
    }
    if(vColor.a<0.)coverage*=terrainVisibility(vWorldX);
    if(coverage<=0.)discard;
    float alpha=abs(vColor.a)*coverage;
    vec3 rgb=max(vColor.rgb+vec3(dither(gl_FragCoord.xy)/max(alpha,.08)),0.)*vignette();
    color=vec4(rgb,alpha);}`;
  const lineProgram=program(lineVertex,lineFragment);
  const backgroundProgram=program(`#version 300 es
  void main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(q*2.-1.,1.,1.);}`,
  `#version 300 es
  precision highp float;uniform vec2 uResolution;uniform vec3 uBackground;out vec4 color;${vignette}${dither}
  uniform vec4 uSky;
  uniform vec2 uStrike;
  float stormNoise(vec2 p){
    vec2 cell=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    vec4 h=fract((dot(cell,vec2(.1031,.11369))+vec4(0.,.1031,.11369,.21679)));
    h=fract(h*(h+33.33)*(h+h));
    return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
  }
  void main(){
    vec3 sky=uBackground*vignette()+vec3(dither(gl_FragCoord.xy));
    vec2 uv=gl_FragCoord.xy/uResolution;
    float x=uv.x*uResolution.x/uResolution.y;
    float time=uSky.y,energy=uSky.z,pulse=uSky.w;
    if((int(uSky.x)&1)!=0){
      float bend=.07*sin(5.*x+time*.42)+.034*sin(11.*x-time*.3);
      float y=uv.y-.62-bend-.07*energy;
      float veil=exp(-abs(y)*mix(27.,6.,smoothstep(-.02,.03,y)));
      float stripes=.76+.18*sin(132.*x+54.*bend+time)+.06*sin(311.*x+time*2.);
      vec3 tint=mix(vec3(.02,.68,.47),vec3(.39,.09,.76),smoothstep(.01,.31,y));
      sky+=veil*stripes*tint*(.25+.69*energy+.21*pulse);
    }
    if((int(uSky.x)&2)!=0&&uv.y>.45){
      float y=uv.y-.5;
      vec2 p=vec2(x*4.+time*.08,y*9.);
      float cloud=.55*stormNoise(p)+.27*stormNoise(p*2.13-time*.12)
                 +.13*stormNoise(p*4.67)+.05*stormNoise(p*10.7);
      float mist=smoothstep(-.05,.16,y);
      float dx=(uv.x-uStrike.x)*uResolution.x/uResolution.y;
      float halo=exp(-4.*length(vec2(dx,y-.39)));
      vec3 vapor=mix(vec3(.028,.026,.093),vec3(.24,.098,.41),cloud*cloud);
      sky+=mist*vapor*(.56+.78*energy);
      sky+=mist*uStrike.y*(.38+cloud)*(vec3(.09,.11,.24)+vec3(.46,.54,.82)*halo);
    }
    color=vec4(clamp(sky,0.,1.),1.);
  }`);
  function locations(pr){return {warp:gl.getUniformLocation(pr,'uWarp'),matrix:gl.getUniformLocation(pr,'uMatrix'),resolution:gl.getUniformLocation(pr,'uResolution'),terrain:gl.getUniformLocation(pr,'uTerrainInvWidth')};}
  const tl=locations(triangleProgram),ll=locations(lineProgram),bl=locations(backgroundProgram);
  const strikeLoc=gl.getUniformLocation(backgroundProgram,'uStrike');
  const skyLoc=gl.getUniformLocation(backgroundProgram,'uSky');
  const bgLoc=gl.getUniformLocation(backgroundProgram,'uBackground'),faceBgLoc=gl.getUniformLocation(triangleProgram,'uBackground');
  function batch(stride,lines,capacity){
    const result={data:new Float32Array(stride*capacity),count:0,stride,slots:[],slot:0};
    for(let i=0;i<3;i++){
      const buffer=gl.createBuffer(),vao=gl.createVertexArray();resources.buffers.push(buffer);resources.vaos.push(vao);
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      const specs=lines?[[0,3,0],[1,4,3],[2,3,7],[3,4,10],[4,1,14]]:[[0,3,0],[1,4,3]];
      for(const [loc,size,offset]of specs){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride*4,offset*4);if(lines)gl.vertexAttribDivisor(loc,1);}
      result.slots.push({buffer,vao,capacity:0});
    }
    gl.bindVertexArray(null);return result;
  }
  // Immutable (x,y,light) per archived sample. Each adjacent pair has only
  // four instanced attributes: slots/depths, face, grid, width/cross alpha.
  const maxRows=512,styles=new Float32Array(maxRows*16);
  let cache,activePairs=0,rowBytes=0,gridCount=0;
  function rowCache(cols){
    const buffer=gl.createBuffer();resources.buffers.push(buffer);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,styles.byteLength,gl.DYNAMIC_DRAW);
    const handle=gl.createTexture();resources.textures.push(handle);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,handle);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,cols,maxRows);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    function pass(vertex,fragment,indices,divisor){
      const pr=program(vertex.replace('#version 300 es','#version 300 es\n#define ROWS\n#define ROW_WIDTH '+cols),fragment);
      gl.useProgram(pr);gl.uniform1i(gl.getUniformLocation(pr,'uSlices'),0);
      const vao=gl.createVertexArray();resources.vaos.push(vao);gl.bindVertexArray(vao);
      for(const i of indices){
        gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);
        gl.vertexAttribDivisor(i,divisor);
      }
      gl.bindVertexArray(null);
      return {...locations(pr),pr,vao,bg:gl.getUniformLocation(pr,'uBackground')};
    }
    // All segments from a strip share a single record, even in the mirrored pass.
    const surface=pass(triangleVertex,triangleFragment,[0,1],1);
    const grid=pass(lineVertex,lineFragment,[0,2,3],2*cols-1);
    if(gl.getError()!==gl.NO_ERROR)throw Error('Terrain row cache unavailable');
    const owners=new Map(),used=new Set(),free=Array.from({length:maxRows},(_,i)=>maxRows-i-1);
    const data=new Float32Array(cols*4*maxRows);
    function stage(points){
      used.clear();
      for(const slice of points)used.add(slice);
      for(const slice of owners.keys())if(!used.has(slice)){free.push(owners.get(slice));owners.delete(slice);}
      gl.activeTexture(gl.TEXTURE0);
      let lo=maxRows,hi=-1;
      function send(){
        if(hi<lo)return;
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,lo,cols,hi-lo+1,gl.RGBA,gl.FLOAT,data,lo*cols*4);
        rowBytes+=(hi-lo+1)*cols*16;
      }
      for(let i=0;i<points.length;i++){
        const slice=points[i];
        let slot=owners.get(slice);
        if(slot===undefined){
          slot=free.pop();owners.set(slice,slot);
          if(slot<lo-1||slot>hi+1){send();lo=hi=slot;}
          lo=Math.min(lo,slot);hi=Math.max(hi,slot);
          let at=slot*cols*4;
          for(const p of slice){data[at]=p[0];data[at+1]=p[1];data[at+2]=p[3];at+=4;}
        }
        const at=i*16,z=slice[0][2];
        if(i){styles[at-15]=slot;styles[at-13]=z;}
        if(i<activePairs){styles[at]=slot;styles[at+2]=z;}
      }
      send();
    }
    return {cols,surface,grid,stage,buffer};
  }
  const faces=batch(7,false,512),normalLines=batch(15,true,512),lightLines=batch(15,true,2048),skyLines=batch(15,true,1024);
  let stripCount=0,stripTriangles=0;
  function surfacePoint(point){
    const offset=faces.count++*7,data=faces.data;
    data[offset]=point[0];data[offset+1]=point[1];data[offset+2]=point[2];
    const light=point[3];
    data[offset+3]=fill[0]*light;data[offset+4]=fill[1]*light;data[offset+5]=fill[2]*light;data[offset+6]=fill[3]*edgeSign;
  }
  const matrix=new Float32Array(16),projection=new Float32Array(16),view=new Float32Array(16),model=new Float32Array(16);
  const stack=new Float32Array(32*27),ring=new Float64Array(33),direct=new Float64Array(22),fill=new Float32Array(4),stroke=new Float32Array(4),background=new Float32Array(4);
  let depth=0,transform=false,fillOn=true,strokeOn=true,weight=1,additive=false,kind=null,shapeCount=0,queue=normalLines,frameIndex=0,edgeSign=1;
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2'),pending=[],freeQueries=[];
  function identity(m){m.fill(0);m[0]=m[5]=m[10]=m[15]=1;}
  identity(model);identity(view);identity(projection);
  function multiply(out,a,b){for(let c=0;c<4;c++)for(let r=0;r<4;r++)out[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];}
  function hsb(out,h=0,s=0,b=0,alpha=255){
    h=((h%360)+360)%360/60;s=Math.max(0,Math.min(1,s*.01));b=Math.max(0,b*.01);
    const c=b*s,x=c*(1-Math.abs(h%2-1)),m=b-c;
    const region=h|0;out[0]=(region===0||region===5?c:region===1||region===4?x:0)+m;
    out[1]=(region===1||region===2?c:region===0||region===3?x:0)+m;
    out[2]=(region===3||region===4?c:region===2||region===5?x:0)+m;out[3]=Math.max(0,Math.min(1,alpha/255));
  }
  hsb(fill,0,0,100);hsb(stroke,0,0,100);hsb(background,225,60,4);
  function reserve(b,records){const size=(b.count+records)*b.stride;if(size<=b.data.length)return;let capacity=b.data.length;while(capacity<size)capacity*=2;const data=new Float32Array(capacity);data.set(b.data);b.data=data;}
  function writeVertex(target,offset,x,y,z){
    if(transform){target[offset]=model[0]*x+model[4]*y+model[8]*z+model[12];target[offset+1]=model[1]*x+model[5]*y+model[9]*z+model[13];target[offset+2]=model[2]*x+model[6]*y+model[10]*z+model[14];}
    else{target[offset]=x;target[offset+1]=y;target[offset+2]=z;}
    for(let k=0;k<3;k++){target[offset+3+k]=fill[k];target[offset+7+k]=stroke[k];}
    // The alpha sign tags terrain vertices without growing the GPU buffers.
    target[offset+6]=fill[3]*edgeSign;target[offset+10]=stroke[3]*edgeSign;
  }
  function triangle(v,a,b,c){
    if((v[a]===v[b]&&v[a+1]===v[b+1]&&v[a+2]===v[b+2])||(v[b]===v[c]&&v[b+1]===v[c+1]&&v[b+2]===v[c+2]))return;
    reserve(faces,3);
    const at=faces.count*7,data=faces.data;
    for(let k=0;k<7;k++){data[at+k]=v[a+k];data[at+7+k]=v[b+k];data[at+14+k]=v[c+k];}
    faces.count+=3;
  }
  function segment(v,a,b,connected=false){
    if(!strokeOn)return;
    reserve(queue,1);
    const at=queue.count*15,data=queue.data;
    for(let k=0;k<3;k++){data[at+k]=v[a+k];data[at+7+k]=v[b+k];}
    for(let k=0;k<4;k++){data[at+3+k]=v[a+7+k];data[at+10+k]=v[b+7+k];}
    data[at+14]=connected&&additive?-weight:weight;queue.count++;
  }
  function rotate(axis,angle){
    const c=Math.cos(angle),s=Math.sin(angle),u=axis===0?1:0,v=axis===2?1:2;
    for(let r=0;r<4;r++){const a=model[u*4+r],b=model[v*4+r];model[u*4+r]=a*c+b*s;model[v*4+r]=b*c-a*s;}
    transform=true;
  }
  function polygon(vertices,indices,edges){
    for(let i=0;i<indices.length;i+=3){for(let k=0;k<3;k++){const at=indices[i+k]*3;writeVertex(ring,k*11,vertices[at],vertices[at+1],vertices[at+2]);}if(fillOn)triangle(ring,0,11,22);}
    if(strokeOn)for(let i=0;i<edges.length;i+=2){for(let k=0;k<2;k++){const at=edges[i+k]*3;writeVertex(direct,k*11,vertices[at],vertices[at+1],vertices[at+2]);}segment(direct,0,11);}
  }
  const primitiveCache=new Map();
  function radial(type,r,h,n,detail=3){
    const key=type+':'+r+':'+h+':'+n+':'+detail;let mesh=primitiveCache.get(key);if(mesh)return mesh;
    const v=[],indices=[],edges=[];
    if(type==='sphere'){
      for(let j=0;j<=detail;j++)for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=j/detail*Math.PI;v.push(Math.sin(b)*Math.cos(a)*r,Math.cos(b)*r,Math.sin(b)*Math.sin(a)*r);}
      for(let j=0;j<detail;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;indices.push(a,c,b,b,c,d);edges.push(a,b,a,c);}
    }else{
      for(let j=0;j<2;j++)for(let i=0;i<n;i++){const a=i/n*Math.PI*2,rr=type==='cone'&&j===0?0:r;v.push(Math.cos(a)*rr,(j-.5)*h,Math.sin(a)*rr);}
      for(let i=0;i<n;i++){const a=i,b=(i+1)%n,c=i+n,d=b+n;indices.push(a,c,b,b,c,d);edges.push(a,b,a,c,c,d);if(i>0&&i<n-1){indices.push(0,i,i+1,n,n+i+1,n+i);}}
    }
    mesh=[v,indices,edges];primitiveCache.set(key,mesh);return mesh;
  }
  const g={canvas,drawingContext:gl,width:64,height:64,gpuMs:undefined,stats:{},
    pixelDensity(){},setAttributes(){},colorMode(){},noFill(){fillOn=false;},noStroke(){strokeOn=false;},
    fill(...c){fillOn=true;hsb(fill,...c);},stroke(...c){strokeOn=true;hsb(stroke,...c);},strokeWeight(v){weight=v;},strokeJoin(){},strokeCap(){},
    blendMode(mode){additive=mode==='add';queue=additive?lightLines:normalLines;},
    beginSky(){additive=true;queue=skyLines;},
    clear(){stripCount=stripTriangles=faces.count=normalLines.count=lightLines.count=skyLines.count=0;depth=0;additive=false;queue=normalLines;shapeCount=0;edgeSign=1;},
    fadeTerrainEdges(enabled){edgeSign=enabled?-1:1;},
    background(...c){hsb(background,...c);},resetMatrix(){identity(model);transform=false;},
    resizeCanvas(w,h){if(canvas.width===w&&canvas.height===h)return;canvas.width=this.width=w;canvas.height=this.height=h;},
    perspective(fov,aspect,near,far){projection.fill(0);const f=1/Math.tan(fov*.5);projection[0]=f/aspect;projection[5]=-f;projection[10]=(far+near)/(near-far);projection[11]=-1;projection[14]=2*far*near/(near-far);},
    camera(ex,ey,ez,tx,ty,tz,ux,uy,uz){
      let zx=ex-tx,zy=ey-ty,zz=ez-tz,len=Math.hypot(zx,zy,zz);zx/=len;zy/=len;zz/=len;
      let xx=uy*zz-uz*zy,xy=uz*zx-ux*zz,xz=ux*zy-uy*zx;len=Math.hypot(xx,xy,xz);xx/=len;xy/=len;xz/=len;
      const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
      view[0]=xx;view[1]=yx;view[2]=zx;view[3]=0;view[4]=xy;view[5]=yy;view[6]=zy;view[7]=0;view[8]=xz;view[9]=yz;view[10]=zz;view[11]=0;
      view[12]=-(xx*ex+xy*ey+xz*ez);view[13]=-(yx*ex+yy*ey+yz*ez);view[14]=-(zx*ex+zy*ey+zz*ez);view[15]=1;multiply(matrix,projection,view);
    },
    push(){const at=depth++*27;if(depth>32)throw new Error('Terrain transform stack overflow');stack.set(model,at);stack.set(fill,at+16);stack.set(stroke,at+20);stack[at+24]=weight;stack[at+25]=(fillOn?1:0)+(strokeOn?2:0)+(additive?4:0);stack[at+26]=transform?1:0;},
    pop(){const at=--depth*27;model.set(stack.subarray(at,at+16));fill.set(stack.subarray(at+16,at+20));stroke.set(stack.subarray(at+20,at+24));weight=stack[at+24];const flags=stack[at+25];fillOn=!!(flags&1);strokeOn=!!(flags&2);additive=!!(flags&4);transform=!!stack[at+26];queue=additive?lightLines:normalLines;},
    translate(x,y,z=0){for(let r=0;r<4;r++)model[12+r]+=model[r]*x+model[4+r]*y+model[8+r]*z;transform=true;},
    rotateX(a){rotate(0,a);},rotateY(a){rotate(1,-a);},rotateZ(a){rotate(2,a);},
    // The terrain grid is already in world coordinates. Bypass transforms,
    // per-vertex style copies and CPU triangle expansion for these rows.
    prepareRows(cols){
      try{cache=rowCache(cols);}catch(error){cache=null;console.warn('Terrain using streamed vertices',error);}
    },
    beginRows(cols,count,enabled){
      rowBytes=gridCount=activePairs=0;
      if(!enabled||count<2||count>maxRows||cache?.cols!==cols)return false;
      activePairs=count-1;styles.fill(0,0,activePairs*16);return true;
    },
    stageRows(points){cache.stage(points);},
    surfaceStrip(from,to,j){
      if(activePairs){
        styles.set(fill,j*16+4);styles[j*16+7]*=edgeSign;
        stripTriangles+=2*(from.length-1);return;
      }
      reserve(faces,2*from.length+2);
      if(stripCount){surfacePoint(from[from.length-1]);surfacePoint(from[0]);}
      for(let i=0;i<from.length;i++){surfacePoint(from[i]);surfacePoint(to[i]);}
      stripCount=faces.count;stripTriangles+=2*(from.length-1);
    },
    gridLines(from,to,across,j){
      if(activePairs){
        const at=j*16;
        if(across)styles[at+13]=stroke[3]*edgeSign;
        else{styles.set(stroke,at+8);styles[at+11]*=edgeSign;styles[at+12]=weight;}
        gridCount+=from.length-(across?1:0);return;
      }
      const skip=across?1:0,count=from.length-skip;
      reserve(normalLines,count);
      const data=normalLines.data;
      let offset=normalLines.count*15;
      for(let i=0;i<count;i++,offset+=15){
        const start=from[i],end=to[i+skip];
        data[offset]=start[0];data[offset+1]=start[1];data[offset+2]=start[2];
        data[offset+7]=end[0];data[offset+8]=end[1];data[offset+9]=end[2];
        data[offset+3]=data[offset+10]=stroke[0];
        data[offset+4]=data[offset+11]=stroke[1];
        data[offset+5]=data[offset+12]=stroke[2];
        data[offset+6]=data[offset+13]=stroke[3]*edgeSign;
        data[offset+14]=weight;
      }
      normalLines.count+=count;
    },
    beginShape(type){kind=type;shapeCount=0;},
    vertex(x,y,z){const slot=shapeCount%3,at=slot*11;writeVertex(ring,at,x,y,z);if(kind==='triangle_strip'){if(shapeCount>=2&&fillOn)triangle(ring,((shapeCount-2)%3)*11,((shapeCount-1)%3)*11,at);}else if(kind==='lines'){if(shapeCount%2)segment(ring,((shapeCount-1)%3)*11,at);}else if(shapeCount)segment(ring,((shapeCount-1)%3)*11,at,true);shapeCount++;},
    endShape(){kind=null;shapeCount=0;},
    line(x,y,z,xx,yy,zz){writeVertex(direct,0,x,y,z);writeVertex(direct,11,xx,yy,zz);segment(direct,0,11);},
    point(x,y,z){writeVertex(direct,0,x,y,z);segment(direct,0,0);},
    box(w,h,d){const key='box:'+w+':'+h+':'+d;let mesh=primitiveCache.get(key);if(!mesh){const v=[];for(let i=0;i<8;i++)v.push((i&1?.5:-.5)*w,(i&2?.5:-.5)*h,(i&4?.5:-.5)*d);mesh=[v,[0,1,2,1,3,2,4,6,5,5,6,7,0,4,1,1,4,5,2,3,6,3,7,6,0,2,4,2,6,4,1,5,3,3,5,7],[0,1,0,2,0,4,1,3,1,5,2,3,2,6,3,7,4,5,4,6,5,7,6,7]];primitiveCache.set(key,mesh);}polygon(...mesh);},
    cone(r,h,n){polygon(...radial('cone',r,h,n));},cylinder(r,h,n){polygon(...radial('cylinder',r,h,n));},sphere(r,n,d){polygon(...radial('sphere',r,0,n,d));},
    flush(){
      while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
        const query=pending.shift();if(!gl.getParameter(timer.GPU_DISJOINT_EXT))g.gpuMs=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;freeQueries.push(query);
      }
      let query;if(timer&&pending.length<4){query=freeQueries.pop()||gl.createQuery();if(!resources.queries.includes(query))resources.queries.push(query);gl.beginQuery(timer.TIME_ELAPSED_EXT,query);}
      gl.viewport(0,0,canvas.width,canvas.height);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(backgroundProgram);
      if(((g.mode&2)!==0))gl.uniform2f(strikeLoc,s.strikeX??.5,g.flash);
      gl.uniform4f(skyLoc,g.mode,g.clock,g.drive,g.spark);gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.uniform2f(bl.resolution,canvas.width,canvas.height);gl.uniform3fv(bgLoc,background.subarray(0,3));gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
      let uploads=0,draws=1;
      function upload(b,pr,loc){
        if(!b.count)return false;const slot=b.slots[frameIndex%3],used=b.count*b.stride;
        gl.bindVertexArray(slot.vao);gl.bindBuffer(gl.ARRAY_BUFFER,slot.buffer);
        if(slot.capacity<b.data.byteLength){gl.bufferData(gl.ARRAY_BUFFER,b.data.byteLength,gl.DYNAMIC_DRAW);slot.capacity=b.data.byteLength;}
        gl.bufferSubData(gl.ARRAY_BUFFER,0,b.data,0,used);uploads+=used*4;
        gl.useProgram(pr);gl.uniformMatrix4fv(loc.matrix,false,matrix);gl.uniform2f(loc.resolution,canvas.width,canvas.height);
        gl.uniform1f(loc.terrain,1/g.terrainWidth);return true;
      }
      function paint(loc,draw,terrain=true){
        const mirrored=terrain&&(g.mode&8)!==0;
        gl.uniform4f(loc.warp,g.mode,g.roll,canvas.width/canvas.height,mirrored?1:0);
        draw();draws++;
        if(mirrored){
          gl.uniform4f(loc.warp,g.mode,g.roll,canvas.width/canvas.height,-1);
          draw();draws++;
        }
      }
      gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);
      function drawRows(loc,vertices,instances){
        gl.bindVertexArray(loc.vao);gl.useProgram(loc.pr);
        gl.uniformMatrix4fv(loc.matrix,false,matrix);gl.uniform2f(loc.resolution,canvas.width,canvas.height);
        gl.uniform1f(loc.terrain,1/g.terrainWidth);
        if(loc.bg)gl.uniform3fv(loc.bg,background.subarray(0,3));
        paint(loc,()=>gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,vertices,instances));
      }
      if(activePairs){
        gl.bindBuffer(gl.ARRAY_BUFFER,cache.buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,styles,0,activePairs*16);
        uploads+=rowBytes+activePairs*64;
        drawRows(cache.surface,cache.cols*2,activePairs);
      }
      if(upload(faces,triangleProgram,tl)){
        gl.uniform3fv(faceBgLoc,background.subarray(0,3));
        if(stripCount)paint(tl,()=>gl.drawArrays(gl.TRIANGLE_STRIP,0,stripCount));
        if(faces.count>stripCount)paint(tl,()=>gl.drawArrays(gl.TRIANGLES,stripCount,faces.count-stripCount));
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      if(gridCount)drawRows(cache.grid,4,activePairs*(2*cache.cols-1));
      if(upload(normalLines,lineProgram,ll)){paint(ll,()=>gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,normalLines.count));}
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
      if(upload(skyLines,lineProgram,ll)){paint(ll,()=>gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,skyLines.count),false);}
      if(upload(lightLines,lineProgram,ll)){paint(ll,()=>gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,lightLines.count));}
      gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
      if(query){gl.endQuery(timer.TIME_ELAPSED_EXT);pending.push(query);}
      frameIndex++;g.stats.drawCalls=draws;g.stats.uploadBytes=uploads;g.stats.triangles=stripTriangles+(faces.count-stripCount)/3;g.stats.lineInstances=gridCount+normalLines.count+lightLines.count+skyLines.count;
    },
    remove(){for(const texture of resources.textures)gl.deleteTexture(texture);for(const q of resources.queries)gl.deleteQuery(q);for(const vao of resources.vaos)gl.deleteVertexArray(vao);for(const buffer of resources.buffers)gl.deleteBuffer(buffer);for(const pr of resources.programs)gl.deleteProgram(pr);canvas.remove?.();gl.getExtension('WEBGL_lose_context')?.loseContext();}
  };
  canvas.width=canvas.height=64;return g;
}

// Seeded cosine-interpolated value noise with the original four octave weights.
function createTerrainNoise(seed){
  const table=new Float64Array(4096);
  for(let i=0;i<table.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    table[i]=seed/4294967296;
  }
  const smooth=x=>.5*(1-Math.cos(Math.PI*x));
  const mix=(a,b,v)=>a+v*(b-a);
  return (x,y=0,z=0)=>{
    x=Math.abs(x);y=Math.abs(y);z=Math.abs(z);
    let sum=0,weight=.5;
    for(let octave=0;octave<4;octave++){
      const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
      const offset=ix+iy*16+iz*256,fx=smooth(x-ix),fy=smooth(y-iy);
      const row=k=>mix(table[k&4095],table[(k+1)&4095],fx);
      const plane=k=>mix(row(k),row(k+16),fy);
      sum+=weight*mix(plane(offset),plane(offset+256),smooth(z-iz));
      weight*=.5;x*=2;y*=2;z*=2;
    }
    return sum;
  };
}
