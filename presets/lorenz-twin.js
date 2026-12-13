// @putsputs-full-resolution
// Lorenz Stereo · duas asas no mesmo atrator, alimentadas pelos canais do estéreo.
const DUAL=true;
const {width:w,height:h}=p,ctx=p.drawingContext;
// O controle de movimento continua ativo. A reação ao ritmo fica nas partículas.
const dt=Math.max(0,Math.min(.06,(a.dt??a.analysisDt??1/60)/Math.max(.1,a.rhythm?.speed??1)));
const size=Math.min(w,h),tau=Math.PI*2;
const clamp=v=>Math.max(0,Math.min(1,v));
const rand=(lo=0,hi=1)=>a.rand?a.rand(lo,hi):lo+Math.random()*(hi-lo);
const count=192,pointsPerBand=13,length=count*pointsPerBand;
if(!s.field){
 const orbitCount=DUAL?2:1;
 s.field={
  phase:0,carry:0,tempo:0,impact:0,rotation:0,trailClock:0,
  orbit:{x:.1,y:0,z:0,head:0,points:new Float32Array(length*3),
   projected:new Float32Array(length*2),smooth:new Float32Array(length*2)},
  voices:Array.from({length:orbitCount},()=>({
   spectrum:new Float32Array(count),attack:new Float32Array(count),baseline:new Float32Array(count),
   low:0,mid:0,high:0,energy:0,
  })),
  dust:Array.from({length:410},()=>({x:rand(-.8,.8),y:rand(-.8,.8),z:rand(),size:rand(.34,1.24),hue:Math.floor(rand(0,3))})),
  motes:Array.from({length:DUAL?376:290},(_,i)=>({
   u:rand(),phase:rand(0,tau),radius:rand(.29,1),channel:i%orbitCount,kick:0,
   tail:new Float32Array(35*3),head:0,used:0,
  })),
 };
 s.dispose=()=>{if(s.field.sky)s.field.sky.width=s.field.sky.height=0;};
}
const field=s.field,{orbit,voices}=field;
field.phase+=dt;
const rhythm=a.rhythm;
const confidence=clamp(((rhythm?.confidence??0)-.32)/.39);
const loose=confidence*clamp(((rhythm?.bpm??90)-102)/75+Math.max(0,rhythm?.tempoTrend??0)*.65);
field.tempo+=(loose-field.tempo)*(1-Math.exp(-dt/1.1));
const openness=field.tempo;
field.rotation+=dt*.077;
field.impact=Math.max((a.music?.pulse??0)*.73,(rhythm?.onset??0)*.48,field.impact*Math.exp(-dt/.32));
const detail=a.detailMagnitude?.length?a.detailMagnitude:null;
const mono=detail??a.spectrum??[];
const stereo=DUAL&&a.stereo?.available?[a.stereo.left,a.stereo.right]:null;
const dtFast=1-Math.exp(-dt/.060),dtSlow=1-Math.exp(-dt/.26),dtBaseline=1-Math.exp(-dt/.65);
for(const [channelIndex,voice] of voices.entries()){
 const channel=stereo?.[channelIndex];
 const target=[channel?.low??a.bass??0,channel?.mid??a.mid??0,channel?.high??a.treble??0,channel?.energy??a.music?.energy??0];
 for(const [index,key]of ['low','mid','high','energy'].entries())voice[key]+=(clamp(target[index])-voice[key])*dtSlow;
 const separate=channel?.spectrum?.length?channel.spectrum:null;
 const bins=separate??mono;
 const hz=separate?channel.binHz:detail?a.detailBinHz:a.binHz;
 const end=Math.max(0,Math.min(bins.length-1,Math.floor(18000/(hz||23.4))));
 const stride=Math.max(0,end-count);
 const edge=i=>Math.min(end+1,i+1+Math.floor(stride*(i/count)**2.6));
 for(let band=0;band<count;band++){
  let max=0;
  for(let i=edge(band);i<edge(band+1);i++)max=Math.max(max,bins[i]||0);
  let level=detail&&!separate?clamp((20*Math.log10(Math.max(1e-7,max))+78)/56):separate?clamp((max/255-.15)*1.32)*clamp((channel.energy??0)*8):clamp((max-.06)*1.36);
  if(channel&&!separate){
   const bin=edge(band)*(hz||23.4);
   const presence=bin<250?voice.low:bin<4000?voice.mid:voice.high;
   level*=clamp(presence*2+voice.energy*.52);
  }
  voice.spectrum[band]+=(level-voice.spectrum[band])*(level>voice.spectrum[band]?dtFast:dtSlow);
  voice.baseline[band]+=(level-voice.baseline[band])*dtBaseline;
  voice.attack[band]=Math.max(clamp((voice.spectrum[band]-voice.baseline[band]-.055)*3),voice.attack[band]*Math.exp(-dt/.25));
 }
}

// RK4 mantém a estrutura do atrator mesmo quando os parâmetros se deformam.
const advance=(o,step)=>{
 const {x,y,z,sigma,rho,beta}=o;
 const ax=sigma*(y-x),ay=x*(rho-z)-y,az=x*y-beta*z;
 const x2=x+ax*step/2,y2=y+ay*step/2,z2=z+az*step/2;
 const bx=sigma*(y2-x2),by=x2*(rho-z2)-y2,bz=x2*y2-beta*z2;
 const x3=x+bx*step/2,y3=y+by*step/2,z3=z+bz*step/2;
 const bx2=sigma*(y3-x3),by2=x3*(rho-z3)-y3,bz2=x3*y3-beta*z3;
 const x4=x+bx2*step,y4=y+by2*step,z4=z+bz2*step;
 const dx=sigma*(y4-x4),dy=x4*(rho-z4)-y4,dz=x4*y4-beta*z4;
 o.x+=step*(ax+2*bx+2*bx2+dx)/6;
 o.y+=step*(ay+2*by+2*by2+dy)/6;
 o.z+=step*(az+2*bz+2*bz2+dz)/6;
};
const record=o=>{
 const j=o.head*3;
 o.points[j]=o.x;o.points[j+1]=o.y;o.points[j+2]=o.z;
 o.head=(o.head+1)%length;
};
field.carry+=dt*185;
const steps=Math.min(24,Math.floor(field.carry));
field.carry-=steps;
const clock=field.phase*.10;
orbit.rho=33+(p.noise(clock,12)-.5)*1.9;
orbit.sigma=10+(p.noise(clock,48)-.5)*.84;
orbit.beta=8/3+(p.noise(clock,74)-.5)*.24;
if(!field.warm){
 for(let j=0;j<950;j++)advance(orbit,.005);
 for(let j=0;j<length;j++){advance(orbit,.005);record(orbit);}
 field.warm=true;
}
for(let j=0;j<steps;j++){advance(orbit,.005);record(orbit);}

// History belongs to moving particles in world space. Nothing is painted onto the background.
field.trailClock+=dt;
const recordTrail=field.trailClock>=1/14;
if(recordTrail)field.trailClock%=1/14;

ctx.save();
// A névoa já é difusa. Um buffer pequeno guarda só o fundo e gira com o campo.
const skyScale=Math.min(.65,Math.sqrt(280000/Math.max(1,w*h)));
const skyWidth=Math.max(1,Math.round(w*skyScale)),skyHeight=Math.max(1,Math.round(h*skyScale));
field.sky??=document.createElement('canvas');
const resized=field.sky.width!==skyWidth||field.sky.height!==skyHeight;
if(resized){field.sky.width=skyWidth;field.sky.height=skyHeight;}
if(resized||field.nextSky===undefined||field.phase>=field.nextSky){
 const sky=field.sky.getContext('2d',{alpha:false});
 sky.setTransform(skyWidth/w,0,0,skyHeight/h,0,0);
 sky.globalCompositeOperation='source-over';
 field.nextSky=field.phase+.067;
 const backdrop=sky.createLinearGradient(0,0,w,h);
backdrop.addColorStop(0,'#080a1d');backdrop.addColorStop(.48,'#0b0e26');backdrop.addColorStop(1,'#100a1b');
sky.fillStyle=backdrop;sky.fillRect(0,0,w,h);
const sceneHues=DUAL?[185,308,34]:[195,260,326];
const roll=field.rotation*.54,rotationCos=Math.cos(roll),rotationSin=Math.sin(roll);
const backdropPoint=(x,y)=>[w*.5+x*rotationCos-y*rotationSin,h*.5+x*rotationSin+y*rotationCos];
sky.globalCompositeOperation='screen';
for(let i=0;i<5;i++){
 const [x,y]=backdropPoint(w*((i-2)*.19+.10*(p.noise(i*7,field.phase*.057)-.5)),
                          h*(.65*p.noise(i*13,field.phase*.069)-.33));
 const extent=size*(.33+i*.033),hue=sceneHues[i%sceneHues.length];
 const mist=sky.createRadialGradient(x,y,0,x,y,extent);
 mist.addColorStop(0,'hsla('+hue+',65%,31%,.32)');
 mist.addColorStop(.38,'hsla('+hue+',59%,22%,.19)');
 mist.addColorStop(1,'hsla('+hue+',50%,13%,0)');
 sky.fillStyle=mist;sky.fillRect(x-extent,y-extent,extent*2,extent*2);
}
const span=Math.hypot(w,h)*.91;
for(let family=0;family<3;family++){
 const hue=sceneHues[family];
 sky.fillStyle='hsla('+hue+',68%,74%,.34)';
 sky.beginPath();
 for(let i=0;i<field.dust.length;i++){
  const star=field.dust[i];
  if(star.hue!==family||i%23===0)continue;
  const turn=roll*(.84+star.z*.36),cs=Math.cos(turn),sn=Math.sin(turn);
  const dx=star.x*span,dy=(star.y+.012*Math.cos(star.x*17+field.phase*.29+star.z*12))*span;
  const x=w*.5+dx*cs-dy*sn,y=h*.5+dx*sn+dy*cs;
  const radius=star.size*(.63+star.z*.63);
  sky.moveTo(x+radius,y);sky.arc(x,y,radius,0,tau);
 }
 sky.fill();
}
for(let i=0;i<field.dust.length;i+=23){
 const star=field.dust[i],hue=sceneHues[star.hue];
 const [x,y]=backdropPoint(star.x*span,star.y*span);
 const r=2+star.z*size*.021;
 const focus=sky.createRadialGradient(x,y,0,x,y,r);
 focus.addColorStop(0,'hsla('+hue+',72%,74%,.18)');
 focus.addColorStop(.39,'hsla('+hue+',70%,57%,.11)');
 focus.addColorStop(1,'hsla('+hue+',70%,50%,0)');
 sky.fillStyle=focus;sky.fillRect(x-r,y-r,r*2,r*2);
}

}
ctx.drawImage(field.sky,0,0,w,h);
ctx.globalCompositeOperation='lighter';
const scale=size*(DUAL?.0190:.0167),now=field.phase;
const noise=offset=>p.noise(now*.093,offset)-.5;
const centerX=w*.5+noise(28)*size*.078,centerY=h*(.50+noise(52)*.080);
const yaw=(DUAL?Math.sin(field.rotation)*.58:field.rotation)+noise(67)*.72;
const sin=Math.sin(yaw),cos=Math.cos(yaw);
const pitch=-.24+noise(14)*.48,sy=Math.sin(pitch),cy=Math.cos(pitch);
const curl=1.17+noise(88)*1.12;
const stretched=1+noise(112)*.15,expanded=1+noise(93)*.14;
const point=new Float32Array(2);
const project=(x,y,z)=>{
 const twist=(z-24)*.024*curl;
 const c=Math.cos(twist),s=Math.sin(twist),tx=x*c-y*s,ty=x*s+y*c;
 const px=(tx+ty*.37)*stretched,pz=ty*.68,py=(z-24)*expanded;
 const rx=px*cos-pz*sin,rz=px*sin+pz*cos,dy=py*cy-rz*sy,depth=py*sy+rz*cy;
 const perspective=1/(1+depth*.0021);
 point[0]=centerX+rx*scale*perspective;
 point[1]=centerY-dy*scale*perspective;
};
const sideAt=x=>clamp(.5+x/13);
const hueAt=x=>DUAL?184+sideAt(x)*119:201;
ctx.lineCap='round';ctx.lineJoin='round';
const projected=orbit.smooth,raw=orbit.projected;
 for(let j=0;j<length;j++){
  const i=((orbit.head+j)%length)*3;
  project(orbit.points[i],orbit.points[i+1],orbit.points[i+2]);
  raw[j*2]=point[0];raw[j*2+1]=point[1];
 }
 // A média curta arredonda mudanças bruscas sem ligar os extremos do histórico.
 for(let j=0;j<length;j++){
  const before=Math.max(0,j-5)*2,after=Math.min(length-1,j+5)*2,i=j*2;
  projected[i]=raw[i]*.50+(raw[before]+raw[after])*.25;
  projected[i+1]=raw[i+1]*.50+(raw[before+1]+raw[after+1])*.25;
 }
for(let band=0;band<count;band++){
 const first=band*pointsPerBand,last=Math.min(length-1,first+pointsPerBand);
 const color=(hueAt(orbit.points[((orbit.head+first)%length)*3])+band/count*(DUAL?23:96)+now*1.45)%360;
 ctx.beginPath();
 if(first>0)ctx.moveTo((projected[first*2-2]+projected[first*2])*.5,(projected[first*2-1]+projected[first*2+1])*.5);
 else ctx.moveTo(projected[0],projected[1]);
 for(let j=first;j<last;j++){
  const b=j*2;
  ctx.quadraticCurveTo(projected[b],projected[b+1],(projected[b]+projected[b+2])*.5,(projected[b+1]+projected[b+3])*.5);
 }
 if(last===length-1)ctx.lineTo(projected[last*2],projected[last*2+1]);
 ctx.strokeStyle='hsla('+color+',73%,72%,.34)';ctx.lineWidth=.75;ctx.stroke();
}

const tailLength=35,tailTiers=4;
for(let side=0;side<(DUAL?2:1);side++){
 for(let pool=0;pool<3;pool++){
  const spark=new Path2D(),energy=new Path2D();
  const tails=Array.from({length:tailTiers},()=>new Path2D());
  for(let j=pool;j<field.motes.length;j+=3){
   const dot=field.motes[j];
   if(dot.channel!==side)continue;
   const travel=(dot.u*length+now*(13+pool*2))%length;
   const first=Math.floor(travel),f=travel-first;
   const i=((orbit.head+first)%length)*3,next=(i+3)%(length*3);
   const x0=orbit.points[i]*(1-f)+orbit.points[next]*f;
   const y0=orbit.points[i+1]*(1-f)+orbit.points[next+1]*f;
   const z0=orbit.points[i+2]*(1-f)+orbit.points[next+2]*f;
   const freq=Math.min(count-1,Math.floor(dot.u*count));
   // In stereo, the two wings are in one phase portrait. Near the crossing,
   // both channels share each particle; farther out the near wing dominates.
   const right=DUAL?sideAt(x0*.84+(side?1.25:-1.25)):0;
   const power=voices[0].spectrum[freq]*(1-right)+(DUAL?voices[1].spectrum[freq]*right:0);
   const attack=voices[0].attack[freq]*(1-right)+(DUAL?voices[1].attack[freq]*right:0);
   const transfer=DUAL?Math.min(voices[0].attack[freq],voices[1].attack[freq])*(1-Math.abs(right*2-1)):0;
   const strike=attack*(.42+dot.radius*.58)+field.impact*power*(.22+dot.radius*.65)+transfer*.38;
   dot.kick=Math.max(strike,dot.kick*Math.exp(-dt/.62));
   dot.phase+=dt*(.27+power*.61+openness*.40+dot.kick*2);
   const drift=dot.radius*(.45+openness*4.8+dot.kick*7.1);
   const x=x0+Math.sin(dot.phase)*drift,y=y0+Math.cos(dot.phase*1.21)*drift,z=z0+Math.sin(dot.phase*.91+.5)*drift;
   if(recordTrail){
    const before=(dot.head+tailLength-1)%tailLength*3;
    if(dot.used&&Math.hypot(x-dot.tail[before],y-dot.tail[before+1],z-dot.tail[before+2])>9)dot.used=0;
    const at=dot.head*3;
    dot.tail[at]=x;dot.tail[at+1]=y;dot.tail[at+2]=z;
    dot.head=(dot.head+1)%tailLength;dot.used=Math.min(tailLength,dot.used+1);
   }
   // Short, finite strips are projected again with the moving field every frame.
   if(j%5===0||j%11===0||dot.kick>.36){
    let previousX,previousY;
    for(let age=dot.used-1;age>=0;age-=2){
     const at=(dot.head+tailLength-1-age)%tailLength*3;
     project(dot.tail[at],dot.tail[at+1],dot.tail[at+2]);
     if(previousX!==undefined){
      const tail=tails[Math.min(tailTiers-1,Math.floor(age*tailTiers/tailLength))];
      tail.moveTo(previousX,previousY);tail.lineTo(point[0],point[1]);
     }
     previousX=point[0];previousY=point[1];
    }
   }
   project(x,y,z);
   const r=.43+dot.radius*.45+power*.39+dot.kick*.84;
   const head=dot.kick>.24?energy:spark;
   head.moveTo(point[0]+r,point[1]);head.arc(point[0],point[1],r,0,tau);
  }
  const hue=(DUAL?(side?305:186):221)+pool*17;
  ctx.lineWidth=.61;
  for(let age=tailTiers-1;age>=0;age--){
   ctx.strokeStyle='hsla('+hue+',76%,66%,'+(.28*Math.pow(1-age/tailTiers,2.2))+')';
   ctx.stroke(tails[age]);
  }
  ctx.fillStyle='hsla('+hue+',67%,78%,.48)';ctx.fill(spark);
  ctx.fillStyle='hsla('+hue+',77%,90%,.88)';ctx.fill(energy);
 }
}
ctx.restore();
