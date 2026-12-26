// @putsputs-native-host-v1
// @element-color 218
// Superposed angular harmonics. Nested contours share a continuous phase.
const {width:w,height:h,drawingContext:c}=p,unit=Math.min(w,h)*(a.presetParams?.mandalaScale??.365);
const model=a.presetParams?.model??0;
const smooth=(key,value)=>s[key]=(s[key]??0)+((value||0)-(s[key]??0))*(1-Math.exp(-a.dt*4));
const spectrum=a.spectrum??[];
const ringEnergy=s.energy??=new Float32Array(12);
for(let index=0;index<12;index++){
 const lo=35*500**(index/12),hi=35*500**((index+1)/12);
 let peak=0;
 for(let bin=Math.max(1,Math.floor(lo/(a.binHz||24)));bin<Math.min(spectrum.length,Math.ceil(hi/(a.binHz||24)));bin++)peak=Math.max(peak,spectrum[bin]??0);
 ringEnergy[index]=smooth('ring'+index,Math.min(1,4*peak));
}
const bass=smooth('b',a.bass),mid=smooth('m',a.mid),treble=smooth('h',a.treble);
const fixed=model&4?5:model&8?8:model&16?12:0;
s.shapePhase=(s.shapePhase??0)+a.dt*(.04+mid*.34+treble*.12);
const n=s.shapePhase+3,k=fixed||3+Math.floor(n)%8,next=fixed||(k===10?3:k+1);
const f=(1-Math.cos(2*Math.PI*(n%1)*.5))*.5;
c.fillStyle='#000';c.fillRect(0,0,w,h);
c.save();c.translate(w/2,h/2);s.turn=(s.turn??0)+a.dt*(a.presetParams?.mandalaSpin??1)*(.022+bass*.39+mid*.11);
c.rotate(model&2?0:s.turn);
// Track attacks in audio time. Overlapping fronts keep their own age.
const dt=Math.min(.1,Math.max(0,a.analysisDt??a.dt));
const pulses=s.pulses??=[];
for(const pulse of pulses)pulse.age+=dt;
while(pulses.length&&pulses[0].age>.86)pulses.shift();
const hit=Math.min(1,Math.max(a.rhythm?.onset??0,2*((a.bass??0)-bass)));
if(hit>.2&&!a.reducedMotion&&(!pulses.length||pulses.at(-1).age>.16))pulses.push({age:0,hit});
const filigree=model&64?new Path2D():null;
// The nib opens first on the outer petals. A thin second edge tapers
// back into the main stroke at the valleys, without changing symmetry.
s.brush=(s.brush??0)+(a.reducedMotion?0:a.dt*(.16+.095*mid+.045*treble));
const wash=a.reducedMotion?0:Math.sin(s.brush*.61)**2;
const lobeDepth=(a.presetParams?.lobeDepth??1);
const path=new Path2D();
for(let layer=0;layer<12;layer++){
 const r=1-layer*.077,energy=ringEnergy[layer];
 let front=0;
 for(const pulse of pulses){
  const d=(pulse.age-(11-layer)*(model&128?.049:.031))/.092;
  front+=pulse.hit*Math.exp(-d*d);
 }
 if(a.reducedMotion)front=0;
 const hue=a.elementHue?.(layer,layer===0);
 const ring=new Path2D();
 const split=a.reducedMotion?0:(.5-.5*Math.cos(Math.max(0,s.brush-layer*.16)))**2;
 const nib=split>.015?new Path2D():null;
 const direction=layer%2?-1:1;
 const spin=((model&2)!==0)?direction*(s.turn*.75+layer*.14):0;
 for(let j=0;j<480;j++){
  const u=j*Math.PI/240;
  const wave=(1-f)*Math.cos(k*(u-spin))+f*Math.cos(next*(u-spin));
  const lobe=(.05+energy*.28+mid*.08)*lobeDepth*wave*(model&256?direction:1);
  const hatching=model&1?(.005+treble*.009)*Math.cos(u*(a.presetParams?.hatchFrequency??72)+layer*1.4):0;
  const radius=unit*r*(1+lobe+(.03+treble*.08+energy*.09)*(2*wave*wave-1)+bass*.12+hatching+front*(model&128?.135:.05)*(.65+.35*wave));
  const x=radius*Math.cos(u),y=radius*Math.sin(u);
  if(nib){
   const pressure=(.5+.5*wave)**2;
   const tip=1+split*(.008+(.038+.018*energy)*pressure);
   if(j)nib.lineTo(x*tip,y*tip);else nib.moveTo(x*tip,y*tip);
  }
  if(model&64){
   // Interlace the companion thread with the parent at each lobe.
   const lace=1+(.032+.018*front)*((1-f)*Math.sin(3*k*(u-spin))+f*Math.sin(3*next*(u-spin)));
   if(!j)filigree.moveTo(x*lace,y*lace);else filigree.lineTo(x*lace,y*lace);
  }
  if(!j)ring.moveTo(x,y);else ring.lineTo(x,y);
 }
 if(model&64)filigree.closePath();
 ring.closePath();path.addPath(ring);
 if(nib){
  nib.closePath();
  c.lineWidth=Math.max(.6,unit*(.0017+.002*energy));
  c.strokeStyle='rgba(219,236,255,'+(.72*(split-.015))+')';
  c.stroke(nib);
 }
 if(model&128&&front>.025){
  c.strokeStyle='rgba(217,238,255,'+Math.min(.8,front*.78)+')';
  c.lineWidth=Math.max(1,unit*(.003+.011*front));c.stroke(ring);
 }
 c.strokeStyle=hue==null?`rgba(171,203,255,${.14+energy*.54+front*.31})`:
  `hsl(${hue} 93% 63% / ${.76+energy*.21+front*.15})`;
 c.lineWidth=Math.max(.65,unit*((a.presetParams?.inkContourWidth??.0025)+energy*.006+front*.003));
 c.stroke(ring);
}
if(model&64){
 c.strokeStyle='#d3e6ffbf';c.lineWidth=Math.max(.65,unit*.0024);c.stroke(filigree);
}
if(model&32){
 c.strokeStyle='#9bc5ff45';c.shadowColor='#b3d8ff';c.shadowBlur=unit*.09;
 c.lineWidth=unit*.04;c.stroke(path);c.shadowBlur=0;
}
if(a.elementHue){
 // Keep the coloured contours visible through the translucent wash.
 if(!(model&1)){c.fillStyle='#ffffff19';c.fill(path,'evenodd');}
}else if(((model&1)!==0)){
 c.strokeStyle='#dfebf7';c.lineWidth=Math.max(.75,unit*.004);c.stroke(path);
 c.strokeStyle='#748a9e21';c.lineWidth=unit*.020;c.stroke(path);
}else{
 c.fillStyle=model&64?'rgba(197,218,255,.14)':'rgba(255,255,255,.38)';c.fill(path,'evenodd');
 c.strokeStyle='#ffffff49';c.lineWidth=unit*(.009+.008*wash);c.stroke(path);
 c.strokeStyle='#ffffff1f';c.lineWidth=unit*(model&64?.012:.026);c.stroke(path);
}
c.restore();
