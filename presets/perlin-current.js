// @putsputs-native-host-v1
// Substrate Watercolor, Jared Tarbell (2004). Canvas adaptation with mineral washes.
// https://github.com/jaredstarbell/GenerativeSpaces/blob/master/Substrate/Substrate.pde
const {width:w,height:h,drawingContext:c}=p;
const random=()=>a.rand?a.rand(0,1):Math.random();
const scale=Math.max(1,Math.min(w,h)/500);
const cols=Math.ceil(w/scale),rows=Math.ceil(h/scale);
const palette=['#004966','#a12336','#006653','#b34d0b','#593373','#193b84'];
const bandCount=18;
function branch(band,cell=s.occupied[Math.floor(random()*s.occupied.length)]){

 const angle=s.grid[cell]+(random()<.5?-1:1)*Math.PI/2+(random()-.5)*.07;
 const u=Math.cos(angle),v=Math.sin(angle);
 return {band,credit:0,cell,x:cell%cols+.5+.78*u,y:Math.floor(cell/cols)+.5+.78*v,u,v,angle,
  pigment:palette[band%palette.length],gain:.03+random()*.07};
}
if(!s.layer||s.w!==w||s.h!==h||a.mouse?.clicked){
 s.w=w;s.h=h;s.forkWait=0;s.segments=0;
 s.layer??=document.createElement('canvas');
 s.layer.width=c.canvas.width;s.layer.height=c.canvas.height;
 s.ink=s.layer.getContext('2d');
 s.ink.setTransform(s.layer.width/w*scale,0,0,s.layer.height/h*scale,0,0);
 s.grid=new Float32Array(cols*rows).fill(NaN);
 s.occupied=[];
 for(let i=0;i<16;i++){
  const x=Math.floor((i%4+.15+.70*random())*cols/4);
  const y=Math.floor((Math.floor(i/4)+.15+.70*random())*rows/4);
  const cell=y*cols+x;
  s.grid[cell]=random()*Math.PI*2;s.occupied.push(cell);
 }
 s.levels=new Float32Array(bandCount);
 s.baseline=new Float32Array(bandCount);
 s.peaking=new Uint8Array(bandCount);
 s.cracks=[2,8,14].map(band=>branch(band));
 s.dispose=()=>{s.layer.width=0;};
}
const ink=s.ink;
const dt=Math.min(.1,a.dt??1/60);
const detail=a.detailMagnitude?.length?a.detailMagnitude:null;
const fft=detail??a.spectrum??[];
const hz=(detail?a.detailBinHz:a.binHz)||23.4375;
function bandLevel(band){
 const center=55*Math.pow(240,band/(bandCount-1));
 const first=Math.max(1,Math.round(center*.89/hz));
 const end=Math.min(fft.length,Math.max(first+1,Math.ceil(center*1.12/hz)));
 let peak=0;
 for(let i=first;i<end;i++)peak=Math.max(peak,fft[i]);
 const value=detail?(20*Math.log10(Math.max(peak,1e-7))+80)/58:peak;
 const target=Math.min(1,Math.max(0,value));
 const response=target>s.levels[band] ? .18 : .85;
 s.levels[band]+=(target-s.levels[band])*(1-Math.exp(-(a.analysisDt??dt)/response));
 const baseline=s.baseline[band];
 s.baseline[band]+=(target-baseline)*(1-Math.exp(-(a.analysisDt??dt)/.9));
 return target>.34 && target-baseline>.18;
}
function advance(q,energy){
 const x=q.x+.42*q.u,y=q.y+.42*q.v;
 if(x<0||y<0||x>=cols||y>=rows)return false;
 const cell=Math.floor(y)*cols+Math.floor(x),other=s.grid[cell];
 if(Number.isFinite(other)&&Math.cos(other-q.angle)<.9962)return false;
 if(!Number.isFinite(other))s.occupied.push(cell);
 s.grid[cell]=q.angle;
 // Find the neighboring vein before laying down a translucent wash.
 let reach=.81;
 for(;reach<cols+rows;reach+=.81){
  const rx=x+q.v*reach,ry=y-q.u*reach;
  if(rx<0||ry<0||rx>=cols||ry>=rows)break;
  const at=Math.floor(ry)*cols+Math.floor(rx);
  if(at!==cell&&Number.isFinite(s.grid[at]))break;
 }
 q.gain=Math.min(1,Math.max(.01,q.gain+(random()-.5)*.10));
 const extent=reach*Math.sin(Math.sin(q.gain))/20;
 if(extent>.03){
  // Tarbell's SandPainter distributes translucent grains along the open region.
  ink.fillStyle=q.pigment;
  for(let grain=0;grain<24;grain++){
   const f=grain/23;
   const distance=reach*Math.sin(Math.sin(f*q.gain))/20;
   ink.globalAlpha=(.14+.19*energy)*(1-f);
   ink.fillRect(x+distance*q.v,y-distance*q.u,.48,.48);
  }
 }
 ink.globalAlpha=.72;ink.fillStyle='#292026';
 ink.fillRect(x+(random()-.5)*.28,y+(random()-.5)*.28,.43,.43);
 q.cell=cell;s.segments++;
 q.x=x;q.y=y;
 return true;
}
// Only a new spectral peak can add a voice. The drawn network gradually slows the pen.
s.forkWait-=a.analysisDt??dt;
let newBand=-1;
for(let band=0;band<bandCount;band++){
 const peak=bandLevel(band);
 if(peak&&!s.peaking[band]&&!s.cracks.some(q=>q.band===band)
    &&(newBand<0||s.levels[band]>s.levels[newBand]))newBand=band;
 s.peaking[band]=peak;
}
if(newBand>=0&&s.forkWait<=0){
 const parent=s.cracks.reduce((best,q)=>Math.abs(q.band-newBand)<Math.abs(best.band-newBand)?q:best);
 s.cracks.push(branch(newBand,parent.cell));
 s.forkWait=.42;
}
const slowdown=1+Math.sqrt(s.segments/1800);
if(s.occupied.length<s.grid.length*.145){
 for(let j=0;j<s.cracks.length;j++){
  const q=s.cracks[j],energy=s.levels[q.band];
  q.credit+=dt*(30+24*energy)/slowdown;
  while(q.credit>=1){
   q.credit--;
   if(advance(q,energy))continue;
   s.cracks[j]=branch(q.band);
   break;
  }
 }
}
c.fillStyle='#b0a48d';c.fillRect(0,0,w,h);c.drawImage(s.layer,0,0,w,h);
