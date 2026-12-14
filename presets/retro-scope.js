// @putsputs-sharp-canvas
/* global p, a, s */
const ctx = p.drawingContext;
const {width: w, height: h} = p;
const wave = a.waveform;
ctx.fillStyle = '#010308';
ctx.fillRect(0, 0, w, h);
const margin = w * .035, width = w - 2 * margin;
ctx.lineWidth = 1;
ctx.strokeStyle = '#0a1726';
ctx.beginPath();
for (let i = 0; i <= 12; i++) {
  const x = margin + i * width / 12;
  ctx.moveTo(x, h * .06);
  ctx.lineTo(x, h * .94);
}
for (let i = 0; i <= 8; i++) {
  const y = h * (.06 + .88 * i / 8);
  ctx.moveTo(margin, y);
  ctx.quadraticCurveTo(w/2,y+.16*(y-h/2),w-margin,y);
}
ctx.stroke();
const span=Math.floor(wave.length*.72);
let offset=0,peak=0,travel=0,lastY=0;
for(let j=1;j<wave.length-span;j++){
 if(wave[j-1]<0&&wave[j]>=0){offset=j;break;}
}
const path=new Path2D();
for(let j=0;j<span;j++){
 const t=j/(span-1),value=wave[offset+j];
 peak=Math.max(peak,Math.abs(value));
 const x=margin+t*width,y=h*(.5-value*.43*(1-.08*(2*t-1)**2));
 if(j>0)travel+=Math.abs(y-lastY);
 lastY=y;
 if(j===0)path.moveTo(x,y);else path.lineTo(x,y);
}
window.avsScopeTrace(p,a,s,path,peak,'#0dd4f4','#e1ffff','crt',travel/h);
