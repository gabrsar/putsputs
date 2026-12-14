// @putsputs-native-host-v1
// Superposed angular harmonics. Nested contours share a continuous phase.
const {width:w,height:h,drawingContext:c}=p,t=a.time,unit=Math.min(w,h)*.365;
const smooth=(key,value)=>s[key]=(s[key]??0)+((value||0)-(s[key]??0))*(1-Math.exp(-a.dt*4));
const bass=smooth('b',a.bass),mid=smooth('m',a.mid),treble=smooth('h',a.treble);
const n=t*.085+3,k=3+Math.floor(n)%8,next=k===10?3:k+1;
const f=(1-Math.cos(2*Math.PI*(n%1)*.5))*.5;
c.fillStyle='#fff';c.fillRect(0,0,w,h);
c.save();c.translate(w/2,h/2);c.rotate(.065*t);
const path=new Path2D();
for(let layer=0;layer<6;layer++){
 const r=[.96,.78,.59,.48,.25,.11][layer];
 for(let j=0;j<480;j++){
  const u=j*Math.PI/240;
  const wave=(1-f)*Math.cos(k*u)+f*Math.cos(next*u);
  const lobe=Math.cos(t*.52+layer*.68)*(.13+mid*.22)*wave;
  const radius=unit*r*(1+lobe+(.04+treble*.12)*(2*wave*wave-1)*Math.sin(t*.4)+bass*.15);
  const x=radius*Math.cos(u),y=radius*Math.sin(u);
  if(!j)path.moveTo(x,y);else path.lineTo(x,y);
 }
 path.closePath();
}
c.fillStyle='#070707';c.fill(path,'evenodd');
c.strokeStyle='#08080849';c.lineWidth=unit*.014;c.stroke(path);
c.strokeStyle='#0808081f';c.lineWidth=unit*.035;c.stroke(path);
c.restore();
