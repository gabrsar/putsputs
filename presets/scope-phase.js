// @putsputs-sharp-canvas
// @putsputs-native-host-v1
/* global p, a, s */
const c=p.drawingContext, w=p.width, h=p.height;
const size=Math.min(w,h), r=size*.385, cx=w/2, cy=h*.49;
const left=a.stereo?.left?.waveform, right=a.stereo?.right?.waveform;
const stereo=Boolean(a.stereo?.available && left?.length && right?.length);
const l=stereo ? left : a.waveform, rr=stereo ? right : l;
const delay=stereo ? 0 : Math.min(16,Math.floor(l.length/8));
c.save();
c.fillStyle='#171817';
c.fillRect(0,0,w,h);
const lens=c.createRadialGradient(cx-r*.22,cy-r*.32,0,cx,cy,r*1.18);
lens.addColorStop(0,'#302719');
lens.addColorStop(.84,'#211c13');
lens.addColorStop(1,'#0d0d0a');
c.beginPath();
c.arc(cx,cy,r*1.17,0,Math.PI*2);
c.fillStyle=lens;
c.fill();
c.lineWidth=size*.009;
c.strokeStyle='#383732';
c.stroke();
c.clip();
c.beginPath();
for (let i=1;i<=4;i++) {
  c.moveTo(cx+r*i/4,cy);
  c.arc(cx,cy,r*i/4,0,Math.PI*2);
}
for (let i=0;i<72;i++) {
  const angle=i*Math.PI/36, dx=Math.cos(angle), dy=Math.sin(angle);
  const inner=i%9===0 ? 0 : i%3===0 ? .955 : .98;
  c.moveTo(cx+dx*r*inner,cy+dy*r*inner);
  c.lineTo(cx+dx*r,cy+dy*r);
}
c.lineWidth=Math.max(.7,size*.001);
c.strokeStyle='#685239';
c.stroke();
c.textAlign='center';
c.font=Math.max(9,size*.018)+'px monospace';
c.fillStyle='#ad9068';
c.fillText(stereo ? 'M' : 'Σ',cx,cy-r*1.045);
c.fillText(stereo ? 'S' : 'Δ',cx+r*1.08,cy+size*.006);
// Rotate the stereo axes: identical channels rise vertically, opposite channels horizontally.
const path=new Path2D();
let peak=0;
for (let i=delay;i<Math.min(l.length,rr.length);i++) {
  const lv=l[i], rv=rr[i-delay];
  const xx=cx+(rv-lv)*r*.85, yy=cy-(rv+lv)*r*.85;
  peak=Math.max(peak,Math.abs(lv),Math.abs(rv));
  if (i===delay) path.moveTo(xx,yy);
  else path.lineTo(xx,yy);
}
if (s.w!==w || s.h!==h || s.stereo!==stereo) {
  s.last=null;
  s.w=w;
  s.h=h;
  s.stereo=stereo;
}
c.lineJoin='round';
c.lineCap='round';
if (s.last) {
  c.strokeStyle='rgba(241,155,58,'+(.24*Math.exp(-(a.analysisDt ?? 1/60)/.042))+')';
  c.lineWidth=Math.max(1,size*.0025);
  c.stroke(s.last);
}
s.last=path;
c.lineWidth=Math.max(2,size*.007);
c.strokeStyle='rgba(255,168,59,.17)';
c.stroke(path);
c.lineWidth=Math.max(.8,size*.0015);
c.strokeStyle='#ffd48b';
c.stroke(path);
if (peak<.0001) {
  c.fillStyle='#ffd48b';
  c.beginPath();
  c.arc(cx,cy,Math.max(.85,size*.0015),0,2*Math.PI);
  c.fill();
}
c.restore();
c.save();
c.textAlign='center';
c.font=Math.max(9,size*.015)+'px monospace';
c.fillStyle='#bcb8ab';
c.fillText(stereo ? 'FASE   /   L · R' : 'MONO   /   ATRASO '+delay+' AMOSTRAS',cx,h*.975);
c.restore();
