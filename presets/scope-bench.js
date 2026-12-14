// @putsputs-sharp-canvas
// @putsputs-native-host-v1
/* global p, a, s */
const c = p.drawingContext, w = p.width, h = p.height;
const unit = Math.min(w, h);
const x = w * .065, y = h * .10, width = w - 2*x, height = h - 2*y;
const mid = h/2;
c.save();

const glass = c.createRadialGradient(w*.44, h*.38, 0, w*.5, mid, Math.hypot(w,h)*.53);
glass.addColorStop(0, '#030906');
glass.addColorStop(.74, '#020503');
glass.addColorStop(1, '#000201');
c.fillStyle=glass;c.fillRect(0,0,w,h);
const bend=x=>1-.09*(2*x/w-1)**2;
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
c.strokeStyle = '#11221b';
c.lineWidth = Math.max(.7, unit*.0011);
c.stroke();

const samples = a.waveform;
const span = Math.min(Math.floor(samples.length*.62), Math.max(2, Math.round((a.sampleRate || 48000)*.01)));
let start = 0;
for (let i=1; i<samples.length-span; i++) {
  if (samples[i-1]<0 && samples[i]>=0) {
    start = i-1 - samples[i-1]/(samples[i]-samples[i-1]);
    break;
  }
}
let peak=0,travel=0,lastY=0;
const trace = new Path2D();
for (let i=0; i<span; i++) {
  const pos=start+i, j=Math.floor(pos);
  const v=samples[j]+(pos-j)*(samples[j+1]-samples[j]);
  peak=Math.max(peak,Math.abs(v));
  const xx=x+width*i/(span-1), yy=mid-v*height*.48*bend(xx);
  if(i>0)travel+=Math.abs(yy-lastY);
  lastY=yy;
  if (i===0) trace.moveTo(xx,yy);
  else trace.lineTo(xx,yy);
}

window.avsScopeTrace(p,a,s,trace,peak,'#26efac','#e5fff7','bench',travel/h);
c.restore();
