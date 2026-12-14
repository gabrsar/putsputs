// @putsputs-native-host-v1
// Substrate Watercolor, Jared Tarbell (2004). Canvas adaptation with mineral washes.
// https://github.com/jaredstarbell/GenerativeSpaces/blob/master/Substrate/Substrate.pde
const {width:w,height:h,drawingContext:c}=p;
const random=()=>a.rand?a.rand(0,1):Math.random();
const scale=Math.max(1,Math.min(w,h)/500);
const cols=Math.ceil(w/scale),rows=Math.ceil(h/scale);
const palette=['#234457','#9f402c','#397f76','#bc843c','#384048','#647c88'];
function branch(){
 const cell=s.occupied[Math.floor(random()*s.occupied.length)];
 const angle=s.grid[cell]+(random()<.5?-1:1)*Math.PI/2+(random()-.5)*.07;
 const u=Math.cos(angle),v=Math.sin(angle);
 return {x:cell%cols+.5+.61*u,y:Math.floor(cell/cols)+.5+.61*v,u,v,angle,
  pigment:palette[Math.floor(random()*palette.length)],gain:.03+random()*.07};
}
if(!s.layer||s.w!==w||s.h!==h||a.mouse?.clicked){
 s.w=w;s.h=h;s.credit=0;
 s.layer??=document.createElement('canvas');
 s.layer.width=c.canvas.width;s.layer.height=c.canvas.height;
 s.ink=s.layer.getContext('2d');
 s.ink.setTransform(s.layer.width/w*scale,0,0,s.layer.height/h*scale,0,0);
 s.grid=new Float32Array(cols*rows).fill(NaN);
 s.occupied=[];
 for(let i=0;i<16;i++){
  const cell=Math.floor(random()*s.grid.length);
  s.grid[cell]=random()*Math.PI*2;s.occupied.push(cell);
 }
 s.cracks=Array.from({length:3},branch);
 s.dispose=()=>{s.layer.width=0;};
}
const ink=s.ink;
const energy=Math.min(1,Math.max(0,a.music?.energy??a.level??0));
function advance(q){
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
// Cap total deposition as the network grows. A finished print stays on screen.
s.credit+=Math.min(.1,a.dt??1/60)*42;
while(s.credit>=1){
 s.credit--;
 if(s.occupied.length>s.grid.length*.145)continue;
 const count=s.cracks.length;
 for(let j=0;j<count;j++){
  if(!advance(s.cracks[j])){
   s.cracks[j]=branch();
   if(s.cracks.length<18)s.cracks.push(branch());
  }
 }
}
c.fillStyle='#faf7ef';c.fillRect(0,0,w,h);c.drawImage(s.layer,0,0,w,h);
