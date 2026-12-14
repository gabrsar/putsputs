// @putsputs-native-host-v1
// Substrate Watercolor, Jared Tarbell (2004). Canvas adaptation with mineral washes.
// https://github.com/jaredstarbell/GenerativeSpaces/blob/master/Substrate/Substrate.pde
const {width:w,height:h,drawingContext:c}=p;
const random=()=>a.rand?a.rand(0,1):Math.random();
const scale=Math.max(1,Math.min(w,h)/500);
const cols=Math.ceil(w/scale),rows=Math.ceil(h/scale);
const palette=['#234457','#9f402c','#397f76','#bc843c','#384048','#647c88'];
const initialBranches=12,maxBranches=18;
function branch(band,cell=s.occupied[Math.floor(random()*s.occupied.length)]){

 const angle=s.grid[cell]+(random()<.5?-1:1)*Math.PI/2+(random()-.5)*.07;
 const u=Math.cos(angle),v=Math.sin(angle);
 return {band,credit:0,x:cell%cols+.5+.61*u,y:Math.floor(cell/cols)+.5+.61*v,u,v,angle,
  pigment:palette[Math.floor(random()*palette.length)],gain:.03+random()*.07};
}
if(!s.layer||s.w!==w||s.h!==h||a.mouse?.clicked){
 s.w=w;s.h=h;s.forkWait=14;
 s.layer??=document.createElement('canvas');
 s.layer.width=c.canvas.width;s.layer.height=c.canvas.height;
 s.ink=s.layer.getContext('2d');
 s.ink.setTransform(s.layer.width/w*scale,0,0,s.layer.height/h*scale,0,0);
 s.grid=new Float32Array(cols*rows).fill(NaN);
 s.occupied=[];
 for(let i=0;i<initialBranches;i++){
  const x=Math.floor((i%4+.15+.70*random())*cols/4);
  const y=Math.floor((Math.floor(i/4)+.15+.70*random())*rows/3);
  const cell=y*cols+x;
  s.grid[cell]=random()*Math.PI*2;s.occupied.push(cell);
 }
 s.levels=new Float32Array(maxBranches);
 s.cracks=s.occupied.map((cell,i)=>branch(i,cell));
 s.dispose=()=>{s.layer.width=0;};
}
const ink=s.ink;
const dt=Math.min(.1,a.dt??1/60);
const detail=a.detailMagnitude?.length?a.detailMagnitude:null;
const fft=detail??a.spectrum??[];
const hz=(detail?a.detailBinHz:a.binHz)||23.4375;
// Interleave the six later voices between the original logarithmic bands.
function bandLevel(band){
 const index=band<initialBranches?band:2*(band-initialBranches)+.5;
 const center=55*Math.pow(240,index/11);
 const first=Math.max(1,Math.round(center*.89/hz));
 const end=Math.min(fft.length,Math.max(first+1,Math.ceil(center*1.12/hz)));
 let peak=0;
 for(let i=first;i<end;i++)peak=Math.max(peak,fft[i]);
 const value=detail?(20*Math.log10(Math.max(peak,1e-7))+80)/58:peak;
 const target=Math.min(1,Math.max(0,value));
 const response=target>s.levels[band] ? .18 : .85;
 s.levels[band]+=(target-s.levels[band])*(1-Math.exp(-(a.analysisDt??dt)/response));
 return s.levels[band];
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
  const wash=ink.createLinearGradient(x,y,x+extent*q.v,y-extent*q.u);
  wash.addColorStop(0,q.pigment+'54');wash.addColorStop(.3,q.pigment+'24');wash.addColorStop(1,q.pigment+'00');
  ink.strokeStyle=wash;ink.globalAlpha=.48+.22*energy;ink.lineWidth=.84;
  ink.beginPath();ink.moveTo(x,y);ink.lineTo(x+extent*q.v,y-extent*q.u);ink.stroke();
 }
 ink.globalAlpha=.78;ink.strokeStyle='#242427';ink.lineWidth=.7;ink.lineCap='round';
 ink.beginPath();ink.moveTo(q.x,q.y);ink.lineTo(x,y);ink.stroke();
 q.x=x;q.y=y;
 return true;
}
// A collision renews its own voice. Only occasional collisions add a new one.
s.forkWait-=dt;
if(s.occupied.length<s.grid.length*.145){
 const count=s.cracks.length;
 for(let j=0;j<count;j++){
  const q=s.cracks[j],energy=bandLevel(q.band);
  q.credit+=dt*(12+17*energy);
  while(q.credit>=1){
   q.credit--;
   if(advance(q,energy))continue;
   s.cracks[j]=branch(q.band);
   if(s.forkWait<=0&&s.cracks.length<maxBranches){
    s.cracks.push(branch(s.cracks.length));
    s.forkWait=14+random()*8;
   }
   break;
  }
 }
}
c.fillStyle='#aa9f89';c.fillRect(0,0,w,h);c.drawImage(s.layer,0,0,w,h);
