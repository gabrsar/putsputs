// 1833
const g=p.drawingContext,W=p.width,H=p.height;
const {sin,cos,PI,min,max,exp}=Math;
const halo=(c,x,y,r,rgb,intensity)=>{
 const light=c.createRadialGradient(x,y,0,x,y,r);
 for(const [d,k] of [[0,1],[.09,.65],[.32,.2],[1,0]])light.addColorStop(d,'rgba('+rgb+','+intensity*k+')');
 c.fillStyle=light;c.fillRect(x-r,y-r,2*r,2*r);
};
if(!s.sky)s.sky={t:0,weather:0,last:-1,lastBolide:-10,level:0,meteors:[],idle:0};
const f=s.sky,dt=min(.1,max(0,a.time-(f.prev??a.time)));
// The meteor stream has its own sequence. Rebuilding the fixed sky
// on a resize must not consume any draws from the shower.
f.stream??=(a.seed??3819)>>>0;
const random=()=>((f.stream=Math.imul(f.stream,1664525)+1013904223>>>0)/4294967296);
const analysisDt=dt?min(.1,max(0,a.analysisDt??dt)):0;
f.prev=a.time;f.t+=dt;
const reduced=!!(a.reducedMotion||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
f.weather+=dt*(reduced?0:1);
const t=f.t,bass=min(1,a.bass||0),hi=min(1,(a.treble||0)*3);
const power=bass+.55*(a.mid||0)+.22*hi;
const attack=max(a.rhythm?.onset||0,(power-f.level)*3);
f.level+=(power-f.level)*(1-exp(-analysisDt*8));
// Fast attacks and a slower reference keep the drum and cymbal accents distinct.
const bands=[bass,min(1,(a.mid||0)*1.85),hi];
f.mean??=[0,0,0];
const accents=bands.map((v,i)=>{
 const rise=max(0,v-f.mean[i]);
 f.mean[i]+=(v-f.mean[i])*(1-exp(-analysisDt*4));
 return min(1,rise*3.4);
});
const [kick,body,shimmer]=accents;
const impulse=max(kick,body,shimmer,min(1,a.rhythm?.onset||0));
const unit=max(.65,H/900),fit=min(H,W*1.8);
// Princeton, NJ • 1833-11-13 09:36 UT. Cylindrical panorama, azimuth clockwise from north.
// Angles are geometric. See 1833.md for the epoch, sources and artistic time scale.
const rad=PI/180,span=min(224,max(103,99*W/H)),azStart=155-span/2;
const altitude=y=>81-96*y/H;
const airMass=alt=>1/(sin(max(0,alt)*rad)+.50572*(max(0,alt)+6.07995)**-1.6364);
const direction=(az,el)=>[sin(az*rad)*cos(el*rad),cos(az*rad)*cos(el*rad),sin(el*rad)];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const northGalactic=direction(79.3321,32.8858),ecliptic=direction(12.7851,19.6274);
const sun=direction(93.6074,-24.1474);
if(f.w!==W||f.h!==H){
 f.w=W;f.h=H;f.meteors=[];
 let seed=3819;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const layer=()=>{
  const c=document.createElement('canvas');c.width=W;c.height=H;return c.getContext('2d');
 };
 const sky=layer(),land=layer();
 f.bg=sky.canvas;f.land=land.canvas;
 // Sample the galactic bulge and dust only on resize. Keep stars at native resolution.
 const grid=Float32Array.from({length:65536},rand);
 const noise=(x,y)=>{
  const i=Math.floor(x),j=Math.floor(y),k=(i+256*j)&65535;
  let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
  return (1-v)*(grid[k]*(1-u)+grid[(k+1)&65535]*u)+v*(grid[(k+256)&65535]*(1-u)+grid[(k+257)&65535]*u);
 };
 const cloud=(x,y)=>{
  let sum=0,w=.51;
  for(let i=0;i<7;i++){
   sum+=w*noise(x,y);w*=.57;
   const nx=1.71*x+1.24*y+37;y=1.71*y-1.24*x;x=nx;
  }
  return sum-.58;
 };
 // Evaluate the celestial planes in the local east/north/up frame.
 const fog=document.createElement('canvas').getContext('2d'),scale=min(1,Math.sqrt(610000/(W*H)));
 const w=fog.canvas.width=Math.ceil(W*scale),h=fog.canvas.height=Math.ceil(H*scale);
 const pixels=fog.createImageData(w,h),data=pixels.data;
 const directions=Array.from({length:w},(_,i)=>direction(azStart+span*i/w,0));
 for(let j=0,k=0;j<h;j++){
  const alt=altitude(H*j/h),air=airMass(alt),z=sin(alt*rad),xy=cos(alt*rad);
  // Broadband optical depths: molecular extinction at red/green/blue + aerosols.
  const tr=exp(-air*.087),tg=exp(-air*.14),tb=exp(-air*.245);
  const horizon=exp(-((alt-4)**2)/110);
  for(let i=0;i<w;i++){
   const az=azStart+span*i/w;
   const ray=[directions[i][0]*xy,directions[i][1]*xy,z];
   const d=dot(ray,northGalactic),r=az*.013+alt*.009;
   let band=0;
   if(Math.abs(d)<.58){
    // Winter Milky Way, looking out from the disk. No Sagittarius bulge.
    const n=cloud(d*5,r*4),fine=cloud(d*24+17,r*19),wisps=cloud(d*87+fine,r*71);
    const lane=d+.21*n+.085*fine+.03*wisps;
    const dust=exp(-max(0,(1.08+.85*sin(r*14))*exp(-((lane-.03)**2)*720)+fine*2+wisps*1.68));
    band=exp(-((d+.08*n)**2)*23)*dust*max(.12,1+n*2+fine*1.4+wisps*.85)*(.76+rand()*.6);
   }
   const beta=Math.abs(dot(ray,ecliptic)),mu=dot(ray,sun);
   const elong=Math.acos(min(1,max(-1,mu)));
   const zodiac=exp(-beta/(.062+.13*max(0,mu)))*exp(-max(0,elong-.5)*2.7);
   const rayleigh=.75*(1+mu*mu);
   const mie=.51/(1.49-1.4*mu)**1.5;
   const haze=(1-exp(-.052*air))*mie;
   const grain=rand()*2.7;
   const airglow=exp(-((alt-12)**2)/56)*(.68+.32*sin(az*.11+z*9));
   data[k++]=3+grain+tr*(58*band+87*zodiac)+(1-tr)*rayleigh*16+12*haze+10*horizon;
   data[k++]=6+grain+tg*(69*band+80*zodiac)+(1-tg)*rayleigh*20+11*haze+8*horizon+6*airglow;
   data[k++]=14+grain+tb*(103*band+66*zodiac)+(1-tb)*rayleigh*19+9*haze+6*horizon+3*airglow;
   data[k++]=255;
  }
 }
 fog.putImageData(pixels,0,0);sky.drawImage(fog.canvas,0,0,W,H);
 sky.globalCompositeOperation='lighter';
 // Only the unresolved stellar background is statistical.
 for(let i=0;i<min(56000,W/H*21500);i++){
  const x=rand()*W,y=rand()*H*.82,alt=altitude(y);
  const d=dot(direction(azStart+x/W*span,alt),northGalactic);
  if(rand()>.24+.75*exp(-d*d*30))continue;
  sky.globalAlpha=(.2+.53*rand())*exp(-airMass(alt)*.16);
  sky.fillStyle=i%5?'#cbddff':'#ffdda9';
  const radius=max(.46,unit*(.5+rand()*.67));
  sky.fillRect(x,y,radius,radius);
 }
 sky.globalAlpha=1;
 f.stars=[];
 const catalog=atob(starCatalog());
 const byte=i=>catalog.charCodeAt(i);
 for(let i=0;i<catalog.length;i+=6){
  const az=(byte(i)*256+byte(i+1))/200,alt=(byte(i+2)*256+byte(i+3))/200;
  const x=(az-azStart)*W/span,y=(81-alt)*H/96;
  if(x<0||x>=W||y<0||y>=H)continue;
  const mag=byte(i+4)/20-5,air=airMass(alt),bv=byte(i+5)/90-.5+.045*air;
  const rgb=bv>1.24?'255,189,139':bv>.72?'255,227,192':bv>.22?'245,245,255':'188,218,255';
  const radius=max(.42,unit*(.45+2.22*exp(-.4*(mag+1))));
  const brightness=min(1,3.25*exp(-.28*mag-.135*air));
  if(mag<3.25){
   halo(sky,x,y,radius*8,rgb,brightness*.37);
   f.stars.push([x,y,radius,rand()*70,rgb,brightness,min(.4,.08*air)]);
  }else{
   sky.fillStyle='rgba('+rgb+','+brightness+')';
   sky.beginPath();sky.arc(x,y,radius,0,2*PI);sky.fill();
  }
 }
 // Pine canopy. Distant trees merge into the mist, near branches frame the clearing.
 const pine=(x,y,height,spread)=>{
  land.save();land.translate(x,y);land.rotate((rand()-.5)*.13);
  land.beginPath();land.moveTo(-height*.014,0);land.lineTo(0,-height);
  land.lineTo(height*.014,0);land.fill();
  const tiers=height>60?35:15;
  for(const side of [-1,1]){
   land.beginPath();
   for(let i=1;i<=tiers;i++){
    const q=(i+rand())/(tiers+3),top=height*(q-1);
    const reach=side*height*spread*(.06+q**.79)*(.47+rand()*.59);
    const sag=height*(.01+rand()*.06+q*.054);
    land.moveTo(0,top-height*.027);
    const steps=height>60?10:3;
    for(let k=1;k<=steps;k++){
     const u=k/steps;
     land.lineTo(reach*u,top+sag*u+height*(rand()-.6)*.049);
    }
    for(let k=steps;k>=0;k--){
     const u=k/steps;
     land.lineTo(reach*u,top+sag*u+height*(.046*rand()+.035*(1-u)));
    }
    land.closePath();
   }
   land.fill();
  }
  land.restore();
 };
 for(let j=0;j<4;j++){
  const floor=u=>H*(.85+j*.052+.021*sin(8*u+4*j)-.105*(2*u-1)**2+.018*noise(11*u,12+j)+.019*noise(22*u+4,31+j)+.024*sin(u*17+1.4*j));
  const ground=land.createLinearGradient(0,H*.52,0,H);
  const coats=[
   ['#2a3445','#1a2535','#12202d'],
   ['#223340','#131f2f','#0b1623'],
   ['#15232b','#0b1520','#080f18'],
   ['#090f16','#050910','#03070c']
  ][j];
  ground.addColorStop(0,coats[0]);ground.addColorStop(.74,coats[1]);ground.addColorStop(1,coats[2]);
  land.fillStyle=ground;
  land.beginPath();land.moveTo(0,H);
  for(let i=0;i<=W;i++)land.lineTo(i,floor(i/W));
  land.lineTo(W,H);land.fill();
  const step=H*[.004,.008,.015,.024][j];
  for(let x=-step;x<W+step;x+=step*(.55+rand())){
   const u=x/W,edge=Math.abs(2*u-1);
   const height=H*(.035+.04*j+edge**4*j*.115)*(.45+.62*rand());
   pine(x,floor(u)+height*.06,height,.13+rand()*.13);
  }
 }
 // Upper canopy envelope: retain a margin around the glowing head and the drift.
 const canopy=land.getImageData(0,0,W,H).data;
 f.ceiling=new Float32Array(W);
 for(let x=0;x<W;x++){
  let y=0;
  while(y<H&&canopy[(y*W+x)*4+3]<100)y++;
  f.ceiling[x]=y-max(7,H*.025);
 }
 // Expand the silhouette horizontally to cover luminous fragments and wind drift.
 const tops=f.ceiling.slice(),margin=Math.ceil(14*unit);
 for(let x=0;x<W;x++){
  for(let j=max(0,x-margin);j<=min(W-1,x+margin);j++)f.ceiling[x]=min(f.ceiling[x],tops[j]);
 }
 // March through a turbulent 3-D cloud. Integrate transmittance from front to back.
 // Cache the projected volumes; the banks at different depths advect independently.
 const volume=(x,y,z)=>{
  const iz=Math.floor(z),frac=z-iz,b=frac*frac*(3-2*frac);
  return noise(x+37*iz,y+53*iz)*(1-b)+noise(x+37*(iz+1),y+53*(iz+1))*b;
 };
 const cloudLight=document.createElement('canvas');
 cloudLight.width=320;cloudLight.height=88;f.cloudLight=cloudLight.getContext('2d');
 f.banks=[0,1].map(index=>{
  const c=document.createElement('canvas');c.width=400;c.height=112;
  const ctx=c.getContext('2d'),img=ctx.createImageData(c.width,c.height);
  for(let y=0,k=0;y<c.height;y++)for(let x=0;x<c.width;x++){
   const u=x/c.width,v=y/c.height;
   let trans=1,light=0;
   const envelope=1-(2*u-1)**2-(2*v-1+.23*sin(6*u))**2;
   for(let j=0;j<12;j++){
    const z=(j+.5)/12;
    let n=0,amp=.55;
    for(let freq=1;freq<=16;freq*=2){
     n+=(volume((u*6+index*17)*freq,v*2.7*freq,z*2.5*freq)-.5)*amp;
     amp*=.53;
    }
    const rho=max(0,envelope-(2*z-1)**2+n*3.6-.32);
    const opacity=1-exp(-rho*.38);
    light+=trans*opacity*(.33+.77*exp(-rho*1.8)+.26*v);
    trans*=1-opacity;
   }
   const luminance=light/max(.001,1-trans);
   img.data[k++]=(index?52:37)*luminance;img.data[k++]=(index?65:53)*luminance;img.data[k++]=(index?94:73)*luminance;
   img.data[k++]=214*(1-trans)*(sin(PI*u)*sin(PI*v))**.65;
  }
  ctx.putImageData(img,0,0);return c;
 });
}
g.save();g.drawImage(f.bg,0,0);
g.globalCompositeOperation='lighter';
const point=(x,y,r,color,k)=>{
 halo(g,x,y,6*r,color,k*.42);
 g.fillStyle='rgba('+color+','+k+')';g.beginPath();g.arc(x,y,r,0,2*PI);g.fill();
};
for(const [x,y,r,phase,rgb,brightness,variation] of f.stars){
 const twinkle=sin(phase+f.weather*(2+phase%4))*.65+sin(f.weather*8+phase)*.35;
 point(x,y,r,rgb,min(1,brightness*(.9+variation*twinkle+(reduced?0:.045*hi))));
}
g.globalAlpha=1;
// Leonids, November 1833. Compress the storm into a swell and a quiet interval.
const hit=dt>0&&max(attack,impulse)>.32&&power>.025&&t-f.last>.19;
const phase=(t+1)%64;
// Keep the 14 s maximum and the quiet sky. On later crossings let a
// narrow band of debris arrive in a quicker or more drawn-out wave.
const cycle=Math.floor((t+1)/64);
const breadth=cycle?sin(cycle*2.4+(a.seed??3819)%127):0;
const storm=exp(-(((phase-15)/(phase<15?5.2+1.4*breadth:7.4+1.9*breadth))**2));
const pathSteps=12;
const clamp01=v=>min(1,max(0,v));
const smooth=v=>{const u=clamp01(v);return u*u*(3-2*u);};
f.meteors=f.meteors.filter(m=>t-m.born<m.life+m.train);
// Sample an atmospheric track in kilometres. All members travel nearly parallel.
// Vary the point of incandescence without moving the shower's radiant.
const launch=(strength,delay,accent=false,allowBolide=true)=>{
 const weight=accent?1:.42;
 const low=min(1,bass*.88+kick*.72),mid=min(1,bands[1]+body*.55),high=min(1,hi+shimmer*.55);
 const energy=min(1,.68*low+.52*mid+.42*high);
 const punch=weight*max(low,impulse*.42);
 const sustain=weight*min(1,.78*mid+.42*energy+.24*high);
 const bolide=allowBolide&&!reduced&&strength>.74&&t-f.lastBolide>5.8&&(punch>.60||!accent&&random()<.27);
 const padding=unit*(bolide?32:6);
 const capacity=reduced?28:bolide||accent?62:56;
 if(f.meteors.length>=capacity)return;

 // A beat colors the matter that is born on it. Each small member of a chord
 // follows one of the active bands, and every existing train keeps its pigment.
 const tones=bands.map((v,i)=>{
  const delta=(v-f.mean[i])/(.09+f.mean[i]);
  return (v/(.24+f.mean[i]))**2*(1+max(0,delta)*3)**2;
 });
 const total=tones[0]+tones[1]+tones[2];
 if(total>.001){
  const draw=random()*total;
  const lead=accent?tones.indexOf(max(...tones)):draw<tones[0]?0:draw<tones[0]+tones[1]?1:2;
  tones[lead]+=total*4;
 }
 const sum=tones[0]+tones[1]+tones[2]+.004;
 const mix=min(1,energy*2.9)*(accent?1:.92);
 const colorAt=(base,palette)=>base.map((c,i)=>{
  const value=(tones[0]*palette[0][i]+tones[1]*palette[1][i]+tones[2]*palette[2][i]+.004*c)/sum;
  return Math.round(c+(value-c)*mix);
 }).join(',');

 for(let attempt=0;attempt<(bolide?24:14);attempt++){
  const az=azStart+span*random(),alt=10+66*random();
  const sight=direction(az,alt);
  const spread=Math.sqrt(random()),theta=random()*2*PI;
  const radiant=direction(116.77+2*spread*cos(theta),59.88+spread*sin(theta));
  const start=119+random()*13,end=98-10*strength+random()*3;
  const length=(start-end)/radiant[2],range=start/sight[2];
  const path=[];
  let clear=true;
  for(let i=0;i<=pathSteps;i++){
   const travel=i*length/pathSteps;
   const east=sight[0]*range-travel*radiant[0],north=sight[1]*range-travel*radiant[1];
   const elevation=Math.atan2(start-travel*radiant[2],Math.hypot(east,north))/rad;
   const bearing=(Math.atan2(east,north)/rad+360)%360;
   const x=(bearing-azStart)*W/span,y=(81-elevation)*H/96;
   if(x<padding||x>W-padding||y<padding){clear=false;break}
   const prev=i?path[i-1]:[x,y];
   const extra=bolide?Math.ceil(padding*.55):0;
   const left=max(0,Math.floor(min(x,prev[0]))-extra),right=min(W-1,Math.ceil(max(x,prev[0]))+extra);
   for(let col=left;col<=right;col++){
    if(max(y,prev[1])+padding>f.ceiling[col]){clear=false;break}
   }
   if(!clear)break;
   path.push([x,y]);
  }
  if(!clear)continue;
  const [first,last]=[path[0],path[pathSteps]];
  if(bolide&&Math.hypot(last[0]-first[0],last[1]-first[1])<min(.13*fit,W*.155))continue;
  const size=(.69+.44*random()+.89*strength)*(1+.68*punch)*(reduced?.78:1);
  const life=length/71*1.72*(reduced?1.55:1);
  const air=airMass(alt);
  const base=air>3.1||random()<.2?[255,195,143]:random()<.43?[160,244,212]:[174,215,255];
  const color=colorAt(base,[[255,131,49],[77,247,185],[98,171,255]]);
  const ember=colorAt([255,213,170],[[255,179,76],[149,255,214],[171,198,255]]);
  const trainRoll=random();
  const train=bolide?min(6,3.9+trainRoll*.59+sustain*2.3):reduced
   ?.44+trainRoll*.45+strength*.68+sustain*1.68
   :min(6,.48+trainRoll*.46+strength**2*2.25+sustain*3.45+punch*.87);
  const stormLight=storm*(.72+.28*energy);
  const flare=.56+random()*.14,seed=random()*90;
  // The fragments are born at the flare. Their separate drag, lifetime and
  // lateral velocity do not depend on the next drum hit or on the camera.
  const shards=bolide?Array.from({length:3+(random()<.7)},(_,i)=>({
   drag:max(3.1,1/((.97-flare)*life))+.92*i+random()*1.3,
   spread:(i%2?1:-1)*(9+i*2.5+random()*7)*unit,
   life:.52+random()*.45,
   size:(.59-i*.063+random()*.1)*size*unit
  })):[];
  f.meteors.push({path,born:t+delay,life,size:size*unit,train,color,ember,
   tail:.58+.56*sustain+.28*high,shine:.9+.35*high+.12*punch,
   strength,stormLight,reduced,trans:exp(-.115*(air-1)),flare,seed,bolide,shards});
  if(bolide)f.lastBolide=t;
  return;
 }
 return false;
};
if(hit){
 f.last=t;
 const strength=min(1,.36+.4*bass+.24*impulse);
 if(launch(strength,0,true)===false)launch(strength,0,true,false);
 if(!reduced&&bass>.48&&storm>.48)launch(.32,.08);
}
if(t>=f.idle){
 launch(.29,t===0?-.12:0);f.idle=t+2.2+random()*3.5;
}
// The historical zenithal rate is not a literal count for this field of view.
// Leave the fireball and its first fragments readable. Do not store
// the missing background meteors for a burst at the end of its tail.
const space=.34+.66*smooth((t-f.lastBolide-.56)/1.16);
f.flux=(f.flux||0)+dt*storm*(11+min(1,f.level)*5)*span/176*(reduced?.32:space);
while(f.flux>=1){
 launch(random()**2.7*.84,-random()*dt);
 f.flux--;
}
const position=(path,q)=>{
 const step=clamp01(q)*pathSteps,i=min(pathSteps-1,Math.floor(step)),frac=step-i;
 const [x1,y1]=path[i],[x2,y2]=path[i+1];
 return [x1+(x2-x1)*frac,y1+(y2-y1)*frac];
};
const flares=[];
for(const m of f.meteors){
 const age=t-m.born;if(age<=0)continue;
 const u=min(1,age/m.life),cool=max(0,age-m.life)/m.train;
 const r=m.size*(.45+.64*u);
 const flash=m.bolide?exp(-(((u-m.flare)/.083)**2))*sin(PI*u)**2:0;
 const burn=min(1,u*5)*(1-u**7)*(.91+.09*sin(u*23+m.seed)+flash*1.15)*m.trans*m.shine;
 const [x0,y0]=m.path[0],[x,y]=position(m.path,u);
 if(flash*burn>.04)flares.push([x,y,flash*burn,m.ember]);
 g.save();
 g.lineCap='round';g.lineJoin='round';
 // A wake ages from the time each height was crossed. The upper air leads
 // the shear, while the opposite lower flow bends the end into a fold.
 const wake=(q,branch)=>{
  const [px,py]=position(m.path,q);
  const old=max(0,age-q*m.life);
  const dilation=smooth(old/(m.train*.78));
  const slip=m.bolide?dilation:reduced?0:dilation*.22;
  const bend=sin(q*9+m.seed)*7+sin(q*17+m.seed*.4)*2.4;
  const opening=branch*slip*sin(PI*q)**1.2*9;
  return [px+unit*slip*(13-25*q+bend)+unit*opening*.34,
   py+unit*slip*(bend+q*5)+unit*opening];
 };
 const trace=(branch,steps)=>{
  g.beginPath();g.moveTo(...wake(0,branch));
  for(let i=1;i<=steps;i++)g.lineTo(...wake(u*i/steps,branch));
 };
 const trainLight=m.bolide?.9:.32+.48*m.strength+.25*m.stormLight;
 const persistence=(1-cool)**(m.bolide?1.45:2.1)*min(1,u*3)*m.trans*trainLight;
 const [wx0,wy0]=wake(0,0),[wx1,wy1]=wake(u,0);
 if(persistence>.009&&Math.hypot(wx1-wx0,wy1-wy0)>1){
  const trail=g.createLinearGradient(wx0,wy0,wx1,wy1);
  trail.addColorStop(0,'transparent');trail.addColorStop(.26,'rgb('+m.color+')');
  trail.addColorStop(.68,'rgb('+m.ember+')');trail.addColorStop(1,'transparent');
  g.strokeStyle=trail;
  trace(0,m.bolide?25:10);
  g.globalAlpha=persistence*(m.bolide?.41:.87);g.lineWidth=max(.64,r*(.88+cool*.9));g.stroke();
  if(!m.bolide&&persistence>.114&&m.stormLight>.22){
   g.globalAlpha=persistence*.16;g.lineWidth=r*(3.5+cool*3.4);g.stroke();
  }
  if(m.bolide){
   g.globalAlpha=persistence*.17;g.lineWidth=r*(3.4+cool*3);g.stroke();
   const split=smooth((age-.23)/1.15);
   if(split>.015){
    g.globalAlpha=persistence*split*.64;g.lineWidth=max(.7,r*.65);
    trace(-1,25);g.stroke();
    g.globalAlpha*=.76;g.lineWidth*=.74;
    trace(1,25);g.stroke();
   }
  }
 }

 if(u<1&&burn>.015){
  const [tailX,tailY]=position(m.path,max(0,u-(m.bolide?.37:.26+.16*m.stormLight)*m.tail));
  const hot=g.createLinearGradient(tailX,tailY,x,y);
  hot.addColorStop(0,'transparent');hot.addColorStop(.66,'rgb('+m.color+')');hot.addColorStop(.88,'rgb('+m.ember+')');hot.addColorStop(1,'#fffceb');
  g.strokeStyle=hot;
  g.beginPath();g.moveTo(tailX,tailY);g.lineTo(x,y);
  g.globalAlpha=min(1,burn*(.18+.12*m.stormLight));g.lineWidth=r*(3.4+flash*3);g.stroke();
  g.globalAlpha=min(1,burn*.92);g.lineWidth=max(.64,r*(.83+flash*.85));g.stroke();
  g.globalAlpha=min(1,burn);
  if(m.bolide)halo(g,x,y,r*(8+flash*9),m.color,.27+flash*.26);
  else if(!m.reduced&&m.stormLight>.25)halo(g,x,y,r*6,m.color,m.stormLight*.25);
  point(x,y,r*(.92+flash*.64),'255,250,226',.88);
 }

 const elapsed=age-m.flare*m.life;
 if(elapsed>0&&m.shards.length){
  const [sx,sy]=position(m.path,m.flare),[nextX,nextY]=position(m.path,m.flare+.05);
  const normal=Math.atan2(nextY-sy,nextX-sx)+PI/2;
  for(const shard of m.shards){
   const progress=elapsed/shard.life;
   if(progress>=1)continue;
   const q=m.flare+(1-exp(-shard.drag*elapsed))/(shard.drag*m.life);
   const [px,py]=position(m.path,q);
   const separation=shard.spread*(1-exp(-2.6*elapsed));
   const opacity=m.trans*smooth(progress*12)*(1-progress)**1.38;
   const fx=px+separation*cos(normal),fy=py+separation*sin(normal);
   const [tx,ty]=position(m.path,max(m.flare,q-.052*(1-progress)));
   g.strokeStyle='rgb('+m.ember+')';g.lineWidth=shard.size*.76;
   g.globalAlpha=opacity*.42;g.beginPath();g.moveTo(tx+separation*.8*cos(normal),ty+separation*.8*sin(normal));
   g.lineTo(fx,fy);g.stroke();
   g.globalAlpha=opacity;point(fx,fy,max(.4,shard.size*(1-progress*.59)),m.ember,.79);
  }
 }
 g.restore();
}
g.globalCompositeOperation='source-over';
for(let i=0;i<2;i++){
 const crossing=((f.weather+(i?36:5))%(i?73:51))/(i?45:29);
 if(crossing>=1)continue;
 const width=min(W*1.9,H*(i?1.38:1.52)),height=width*(i?.205:.19);
 const x=crossing*(W+width)-width;
 const y=H*((i?.24:.49)+.032*sin(crossing*5+i));
 const bank=f.banks[i];
 g.drawImage(bank,x,y,width,height);
 // Illuminate only the portion of the projected cloud that intersects the
 // meteor's aureole. Reuse a cloud-sized buffer even at full stage resolution.
 const light=f.cloudLight;
 for(const [fx,fy,power,color] of flares){
  const radius=fit*.14;
  if(fx+radius<x||fx-radius>x+width||fy+radius<y||fy-radius>y+height)continue;
  const cw=light.canvas.width,ch=light.canvas.height;
  light.clearRect(0,0,cw,ch);
  light.globalCompositeOperation='source-over';
  light.drawImage(bank,0,0,cw,ch);
  light.globalCompositeOperation='source-in';
  light.save();
  light.setTransform(cw/width,0,0,ch/height,0,0);
  const glow=light.createRadialGradient(fx-x,fy-y,0,fx-x,fy-y,radius);
  glow.addColorStop(0,'rgba('+color+','+min(.74,power*.73)+')');
  glow.addColorStop(.46,'rgba('+color+','+min(.29,power*.22)+')');
  glow.addColorStop(1,'transparent');
  light.fillStyle=glow;light.fillRect(0,0,width,height);
  light.restore();
  g.globalCompositeOperation='lighter';g.drawImage(light.canvas,x,y,width,height);
  g.globalCompositeOperation='source-over';
 }
}
// The aerosol aureole is close to the flare, including in a narrow viewport.
g.globalCompositeOperation='lighter';
for(const [x,y,power,color] of flares){
 const air=airMass(altitude(y));
 halo(g,x,y,fit*.095,color,min(.17,.059*power*air));
}
g.globalCompositeOperation='source-over';
g.drawImage(f.land,0,0);
g.restore();
// BSC5 + Saturn and Venus. Six bytes: az,alt (big-endian 1/200 deg), V, B-V.
function starCatalog(){
 return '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';
}
