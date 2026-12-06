// @putsputs-sharp-canvas
// @putsputs-native-host-v1
/* global p, a, s */
const c = p.drawingContext, w = p.width, h = p.height;
const unit = Math.min(w, h);
const x = w * .065, y = h * .10, width = w - 2*x, height = h - 2*y;
const mid = h/2;
c.save();
c.fillStyle = '#202722';
c.fillRect(0, 0, w, h);
const glass = c.createRadialGradient(w*.44, h*.38, 0, w*.5, mid, Math.hypot(w,h)*.53);
glass.addColorStop(0, '#233e32');
glass.addColorStop(.74, '#142c24');
glass.addColorStop(1, '#06110e');
c.beginPath();
c.roundRect(w*.024, h*.04, w*.952, h*.92, unit*.055);
c.fillStyle = glass;
c.fill();
c.lineWidth = unit*.012;
c.strokeStyle = '#0e1512';
c.stroke();

c.beginPath();
for (let i=0; i<=50; i++) {
  const xx=x+width*i/50, major=i%5===0;
  c.moveTo(xx, major ? y : mid-unit*.005);
  c.lineTo(xx, major ? y+height : mid+unit*.005);
}
for (let i=0; i<=40; i++) {
  const yy=y+height*i/40, major=i%5===0;
  c.moveTo(major ? x : w/2-unit*.005, yy);
  c.lineTo(major ? x+width : w/2+unit*.005, yy);
}
c.strokeStyle = '#426052';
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
const trace = new Path2D();
for (let i=0; i<span; i++) {
  const pos=start+i, j=Math.floor(pos);
  const v=samples[j]+(pos-j)*(samples[j+1]-samples[j]);
  const xx=x+width*i/(span-1), yy=mid-v*height*.48;
  if (i===0) trace.moveTo(xx,yy);
  else trace.lineTo(xx,yy);
}
c.beginPath();
c.rect(x,y,width,height);
c.clip();
if (s.width!==w || s.height!==h) {
  s.history=[];
  s.width=w;
  s.height=h;
}
const dt = a.analysisDt ?? 1/60;
for (const old of s.history) old.age+=dt;
s.history=s.history.filter(old=>old.age<.10).slice(-7);
c.lineJoin='round';
c.strokeStyle='#7af695';
c.lineWidth=Math.max(1,unit*.0022);
for (const old of s.history) {
  c.globalAlpha=.23*Math.exp(-old.age/.034);
  c.stroke(old.trace);
}
s.history.push({trace,age:0});
c.globalAlpha=.10;
c.lineWidth=unit*.013;
c.stroke(trace);
c.globalAlpha=.40;
c.lineWidth=Math.max(2,unit*.0048);
c.stroke(trace);
c.globalAlpha=1;
c.strokeStyle='#c0ffba';
c.lineWidth=Math.max(1,unit*.00165);
c.stroke(trace);
c.restore();
