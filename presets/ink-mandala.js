// @putsputs-native-host-v1
// Superposed angular harmonics. Nested contours share a continuous phase.
const {width:w,height:h,drawingContext:c}=p,unit=Math.min(w,h)*.365;
const model=a.presetParams?.model??0;
const smooth=(key,value)=>s[key]=(s[key]??0)+((value||0)-(s[key]??0))*(1-Math.exp(-a.dt*4));
const spectrum=a.spectrum??[];
const ringEnergy=Array.from({length:12},(_,index)=>{
 const lo=35*500**(index/12),hi=35*500**((index+1)/12);
 let peak=0;
 for(let bin=Math.max(1,Math.floor(lo/(a.binHz||24)));bin<Math.min(spectrum.length,Math.ceil(hi/(a.binHz||24)));bin++)peak=Math.max(peak,spectrum[bin]??0);
 return smooth('ring'+index,Math.min(1,4*peak));
});
const bass=smooth('b',a.bass),mid=smooth('m',a.mid),treble=smooth('h',a.treble);
const fixed=model&4?5:model&8?8:model&16?12:0;
s.shapePhase=(s.shapePhase??0)+a.dt*(.04+mid*.34+treble*.12);
const n=s.shapePhase+3,k=fixed||3+Math.floor(n)%8,next=fixed||(k===10?3:k+1);
const f=(1-Math.cos(2*Math.PI*(n%1)*.5))*.5;
c.fillStyle='#000';c.fillRect(0,0,w,h);
c.save();c.translate(w/2,h/2);s.turn=(s.turn??0)+a.dt*(.022+bass*.39+mid*.11);
c.rotate(model&2?0:s.turn);
s.accent=Math.max(a.rhythm?.onset??0,(s.accent??0)*Math.exp(-a.dt*4));
// The nib opens first on the outer petals. A thin second edge tapers
// back into the main stroke at the valleys, without changing symmetry.
s.brush=(s.brush??0)+(a.reducedMotion?0:a.dt*(.16+.095*mid+.045*treble));
const wash=a.reducedMotion?0:Math.sin(s.brush*.61)**2;
const path=new Path2D();
for(let layer=0;layer<12;layer++){
 const r=1-layer*.077,energy=ringEnergy[layer];
 const ring=new Path2D();
 const split=a.reducedMotion?0:(.5-.5*Math.cos(Math.max(0,s.brush-layer*.16)))**2;
 const nib=split>.015?new Path2D():null;
 const direction=layer%2?-1:1;
 const spin=((model&2)!==0)?direction*(s.turn*.75+layer*.14):0;
 for(let j=0;j<480;j++){
  const u=j*Math.PI/240;
  const wave=(1-f)*Math.cos(k*(u-spin))+f*Math.cos(next*(u-spin));
  const lobe=(.05+energy*.28+mid*.08)*wave*(model&256?direction:1);
  const hatching=((model&65)!==0)?( .007+treble*.011 )*Math.cos(u*72+layer*1.4):0;
  const radius=unit*r*(1+lobe+(.03+treble*.08+energy*.09)*(2*wave*wave-1)+bass*(model&128?.34:.12)+hatching+s.accent*.12*Math.sin(layer*.9));
  const x=radius*Math.cos(u),y=radius*Math.sin(u);
  if(nib){
   const pressure=(.5+.5*wave)**2;
   const tip=1+split*(.008+(.038+.018*energy)*pressure);
   if(j)nib.lineTo(x*tip,y*tip);else nib.moveTo(x*tip,y*tip);
  }
  if(!j)ring.moveTo(x,y);else ring.lineTo(x,y);
 }
 ring.closePath();path.addPath(ring);
 if(nib){
  nib.closePath();
  c.lineWidth=Math.max(.6,unit*(.0017+.002*energy));
  c.strokeStyle='rgba(219,236,255,'+(.72*(split-.015))+')';
  c.stroke(nib);
 }
 c.strokeStyle=`rgba(171,203,255,${.10+energy*.62})`;
 c.lineWidth=Math.max(.65,unit*(.0018+energy*.007));
 c.stroke(ring);
}
if(model&32){
 c.strokeStyle='#9bc5ff45';c.shadowColor='#b3d8ff';c.shadowBlur=unit*.09;
 c.lineWidth=unit*.04;c.stroke(path);c.shadowBlur=0;
}
if(((model&1)!==0)){
 c.strokeStyle='#dfebf7';c.lineWidth=Math.max(.75,unit*.004);c.stroke(path);
 c.strokeStyle='#748a9e21';c.lineWidth=unit*.020;c.stroke(path);
}else{
 c.fillStyle='rgba(255,255,255,.38)';c.fill(path,'evenodd');
 c.strokeStyle='#ffffff49';c.lineWidth=unit*(.009+.008*wash);c.stroke(path);
 c.strokeStyle='#ffffff1f';c.lineWidth=unit*.035;c.stroke(path);
}
c.restore();
