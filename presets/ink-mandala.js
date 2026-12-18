// @putsputs-native-host-v1
// Superposed angular harmonics. Nested contours share a continuous phase.
const {width:w,height:h,drawingContext:c}=p,t=a.time,unit=Math.min(w,h)*.365;
const model=a.presetParams?.model??0;
const smooth=(key,value)=>s[key]=(s[key]??0)+((value||0)-(s[key]??0))*(1-Math.exp(-a.dt*4));
const bass=smooth('b',a.bass),mid=smooth('m',a.mid),treble=smooth('h',a.treble);
const fixed=model&4?5:model&8?8:model&16?12:0;
const n=t*.085+3,k=fixed||3+Math.floor(n)%8,next=fixed||(k===10?3:k+1);
const f=(1-Math.cos(2*Math.PI*(n%1)*.5))*.5;
c.fillStyle='#000';c.fillRect(0,0,w,h);
c.save();c.translate(w/2,h/2);c.rotate(((model&2)!==0)?0:.065*t);
const path=new Path2D();
for(let layer=0;layer<6;layer++){
 const r=[.96,.78,.59,.48,.25,.11][layer];
 const direction=layer%2?-1:1;
 const spin=((model&2)!==0)?direction*(.16*t+layer*.14):0;
 for(let j=0;j<480;j++){
  const u=j*Math.PI/240;
  const wave=(1-f)*Math.cos(k*(u-spin))+f*Math.cos(next*(u-spin));
  const lobe=Math.cos(t*.52+layer*.68)*(.13+mid*.22)*wave*(model&256?direction:1);
  const hatching=((model&65)!==0)?( .007+treble*.011 )*Math.cos(u*72+layer*1.4):0;
  const radius=unit*r*(1+lobe+(.04+treble*.12)*(2*wave*wave-1)*Math.sin(t*.4)+bass*(model&128?.42:.15)+hatching);
  const x=radius*Math.cos(u),y=radius*Math.sin(u);
  if(!j)path.moveTo(x,y);else path.lineTo(x,y);
 }
 path.closePath();
}
if(model&32){
 c.strokeStyle='#9bc5ff45';c.shadowColor='#b3d8ff';c.shadowBlur=unit*.09;
 c.lineWidth=unit*.04;c.stroke(path);c.shadowBlur=0;
}
if(((model&1)!==0)){
 c.strokeStyle='#dfebf7';c.lineWidth=Math.max(.75,unit*.004);c.stroke(path);
 c.strokeStyle='#748a9e21';c.lineWidth=unit*.020;c.stroke(path);
}else{
 c.fillStyle='#fff';c.fill(path,'evenodd');
 c.strokeStyle='#ffffff49';c.lineWidth=unit*.014;c.stroke(path);
 c.strokeStyle='#ffffff1f';c.lineWidth=unit*.035;c.stroke(path);
}
c.restore();
