// @putsputs-sharp-canvas
// @putsputs-native-host-v1
/* global p, a, s */
const c = p.drawingContext, w = p.width, h = p.height;
const unit = Math.min(w, h);
const x = w * .065, y = h * .10, width = w - 2*x, height = h - 2*y;
const mid = h/2;
const amber=a.presetParams?.paletteMode===1;
const model=a.presetParams?.model??0;
c.save();

const glass = c.createRadialGradient(w*.44, h*.38, 0, w*.5, mid, Math.hypot(w,h)*.53);
glass.addColorStop(0, amber?'#0d0702':'#030906');
glass.addColorStop(.74, amber?'#070401':'#020503');
glass.addColorStop(1, amber?'#020100':'#000201');
c.fillStyle=glass;c.fillRect(0,0,w,h);
const bend=x=>1-(a.presetParams?.glassBend??0.09)*(2*x/w-1)**2;
c.beginPath();
for (let i=0; i<=50; i++) {
  const xx=x+width*i/50, major=i%5===0;
  c.moveTo(xx, major ? mid-height*.5*bend(xx) : mid-unit*.005);
  c.lineTo(xx, major ? mid+height*.5*bend(xx) : mid+unit*.005);
}
for (let i=0; i<=40; i++) {
  const yy=y+height*i/40, major=i%5===0;
  if(major){
   c.moveTo(x,mid+(yy-mid)*bend(x));
   c.quadraticCurveTo(w/2,mid+(yy-mid)*(2-bend(x)),w-x,mid+(yy-mid)*bend(x));
  }else{c.moveTo(w/2-unit*.005,yy);c.lineTo(w/2+unit*.005,yy);}
}
c.strokeStyle = amber?'#2a190b':'#11221b';
c.lineWidth = Math.max(.7, unit*(a.presetParams?.scopeGridThickness??.0011));
c.stroke();
if(((model&1)!==0)){
 c.beginPath();
 for(const offset of [-.24,.24]){
  c.moveTo(x,mid+height*offset);c.lineTo(w-x,mid+height*offset);
 }
 c.strokeStyle=amber?'#57311c':'#254238';c.stroke();
}

const left=a.stereo?.left?.waveform,right=a.stereo?.right?.waveform;
const stereo=a.stereo?.available&&left?.length>2&&right?.length>2;
const samples=((model&1)!==0)&&stereo?left:a.waveform;
const curves=((model&1)!==0)?[samples,stereo?right:samples]:[samples];
const available=Math.min(...curves.map(curve=>curve?.length??0));
const span=Math.min(Math.floor(available*(((model&2)!==0)?.92:.62)),Math.max(2,Math.round((a.sampleRate||48000)*(((model&2)!==0)?.03:.01)*(a.presetParams?.scopeTimebase??1))));
let start = 0;
for (let i=1; i<available-span; i++) {
  if (samples[i-1]<0 && samples[i]>=0) {
    start = i-1 - samples[i-1]/(samples[i]-samples[i-1]);
    break;
  }
}
let peak=0,travel=0;
const trace=new Path2D();
for(const [channel,curve] of curves.entries()){
 let lastY=0;
 const offset=((model&1)!==0)?(channel===0?-.24:.24):0;
 const gain=(((model&1)!==0)?.22:.48)*(a.presetParams?.scopeGain??1);
 for(let i=0;i<span&&span>1;i++){
  const pos=start+i,j=Math.floor(pos);
  const v=curve[j]+(pos-j)*(curve[j+1]-curve[j]);
  peak=Math.max(peak,Math.abs(v));
  const xx=x+width*i/(span-1),yy=mid+height*offset-v*height*gain*bend(xx);
  if(i){travel+=Math.abs(yy-lastY);trace.lineTo(xx,yy);}
  else trace.moveTo(xx,yy);
  lastY=yy;
 }
}
window.avsScopeTrace(p,a,s,trace,peak,amber?'#ff9b28':'#26efac',amber?'#fff1c7':'#e5fff7','bench/'+model+(amber?'/amber':''),travel/h);
c.restore();
