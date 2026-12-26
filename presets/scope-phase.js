// @putsputs-sharp-canvas
// @putsputs-native-host-v1
/* global p, a, s */
const c=p.drawingContext, w=p.width, h=p.height;
const size=Math.min(w,h), r=size*(a.presetParams?.phaseGridSize??0.445), cx=w/2, cy=h*.5;
const left=a.stereo?.left?.waveform, right=a.stereo?.right?.waveform;
const stereo=Boolean(a.stereo?.available && left?.length && right?.length);
const l=stereo ? left : a.waveform, rr=stereo ? right : l;
const delay=stereo ? 0 : Math.min(Math.round(a.presetParams?.phaseDelay??16),Math.floor(l.length/8));
c.save();
c.fillStyle='#171817';
c.fillRect(0,0,w,h);
const lens=c.createRadialGradient(cx-r*.22,cy-r*.32,0,cx,cy,Math.hypot(w,h)*.57);
lens.addColorStop(0,'#090602');
lens.addColorStop(.84,'#050301');
lens.addColorStop(1,'#010100');
c.fillStyle=lens;c.fillRect(0,0,w,h);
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
c.lineWidth=Math.max(.7,size*(a.presetParams?.phaseGridThickness??.001));
c.strokeStyle='#261c0d';
c.stroke();
c.textAlign='center';
c.font=Math.max(9,size*.018)+'px monospace';
c.fillStyle='#79613e';
c.fillText(stereo ? 'M' : 'Σ',cx,cy-r*1.045);
c.fillText(stereo ? 'S' : 'Δ',cx+r*1.08,cy+size*.006);
// Rotate the stereo axes: identical channels rise vertically, opposite channels horizontally.
const path=new Path2D();
let peak=0,travel=0,lastX=0,lastY=0;
for (let i=delay;i<Math.min(l.length,rr.length);i++) {
  const lv=l[i], rv=rr[i-delay];
  const gain=r*(a.presetParams?.phaseGain??0.88)/Math.sqrt(1+.32*(lv*lv+rv*rv));
  const xx=cx+(rv-lv)*gain, yy=cy-(rv+lv)*gain;
  peak=Math.max(peak,Math.abs(lv),Math.abs(rv));
  if (i===delay) path.moveTo(xx,yy);
  else {
    travel+=Math.hypot(xx-lastX,yy-lastY);
    path.lineTo(xx,yy);
  }
  lastX=xx;lastY=yy;
}
window.avsScopeTrace(p,a,s,path,peak,'#ff992c','#fff2cf',stereo?'stereo':'mono',travel/size);
c.restore();
