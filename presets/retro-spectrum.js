// @putsputs-sharp-canvas
/* global p, a, s */
const ctx = p.drawingContext;
const {width: w, height: h} = p;
const model=a.presetParams?.model??0,mirror=((model&1)!==0),peaksOnly=((model&2)!==0);
const modelChanged=s.model!==model;
s.model=model;
// Hold each painted frame while audio analysis continues at the host rate.
const phosphor=Boolean(model&32),amber=Boolean(model&64),continuous=Boolean(model&128);
const frameInterval = 1 / 30;
const columns = 40, rows = 28;
const analysisDt = Math.max(0, a.analysisDt ?? a.dt ?? 1/60);
s.frameElapsed = (s.frameElapsed ?? 0) + analysisDt;
const resized = s.width !== p.canvas.width || s.height !== p.canvas.height;

// Keep a transient that falls between two phosphor refreshes.
const fft = a.spectrum ?? [];
const binHz = a.binHz || 23.4375;
if (!s.pending || s.binHz !== binHz || s.fftLength !== fft.length) {
  s.binHz = binHz;
  s.fftLength = fft.length;
  s.pending = new Float32Array(columns);
  s.binEdges = Array.from({length: columns + 1}, (_, i) => 34 * 440 ** (i / columns) / binHz);
}
if (analysisDt > 0 || resized || modelChanged) {
  for (let column = 0; column < columns; column++) {
    const start = Math.min(fft.length - 1, Math.floor(s.binEdges[column]));
    const end = Math.min(fft.length, Math.max(start + 1, Math.ceil(s.binEdges[column + 1])));
    let peak = s.pending[column];
    for (let bin = start; bin < end; bin++) peak = Math.max(peak, fft[bin] || 0);
    s.pending[column] = peak;
  }
}
if (!resized && !modelChanged && s.frameElapsed < frameInterval - 1e-6) return;
const dt = Math.min(s.frameElapsed, .08);
s.frameElapsed = 0;
s.width = p.canvas.width;
s.height = p.canvas.height;
const stepX = w * .93 / columns, stepY = h * (mirror?.40:.83) / rows;
const bottom = h * (mirror?.50:.92), left = w * .035;
s.levels ??= new Float32Array(columns);
s.afterglow ??= new Float32Array(columns);
s.peaks ??= new Float32Array(columns);
s.holds ??= new Float32Array(columns);

p.background(3,6,4);
ctx.save();
ctx.beginPath();ctx.roundRect(w*.011,h*.014,w*.978,h*.972,Math.min(w,h)*.072);ctx.clip();
ctx.fillStyle = '#08130d';
ctx.fillRect(0, 0, w, h);
const shape=(x,y,width,height)=>{
 const u=2*x/w-1,v=2*y/h-1;
 if(model&4){
  const k=1.02, projected=w*(.5+.5*Math.sin(k*u)/Math.sin(k));
  const edge=Math.cos(k*u);
  ctx.fillRect(projected,h*.5+(y-h*.5)*(.75+.25*edge),width*edge,height);
  if(mirror)ctx.fillRect(projected,h*.5-(y+height-h*.5)*(.75+.25*edge),width*edge,height);
  return;
 }
 if(model&8){
  const radius=Math.hypot(u,v),theta=radius*.82;
  const scale=radius>.0001?Math.sin(theta)/theta:1;
  const px=w*.5+(x-w*.5)*scale,py=h*.5+(y-h*.5)*scale;
  ctx.fillRect(px,py,width*scale,height*scale);
  if(mirror)ctx.fillRect(px,h-py-height*scale,width*scale,height*scale);
  return;
 }
 const curve=Math.pow(Math.abs(y/h-.5)*2,2);
 const bend=(.5-x/w)*w*curve*.074;
 const yShift=(h*.5-y)*Math.pow(Math.abs(2*x/w-1),2)*.062;
 ctx.fillRect(x+bend,y+yShift,width*(1-curve*.07),height);
 if(mirror)ctx.fillRect(x+bend,h-(y+yShift+height),width*(1-curve*.07),height);
};
const color = ctx.createLinearGradient(0, bottom, 0, bottom - rows * stepY);
color.addColorStop(0, amber?'#ff951f':phosphor?'#13aaff':'#36f171');
color.addColorStop(.57, amber?'#ffc14b':phosphor?'#6064ff':'#aafa47');
color.addColorStop(.79, amber?'#ffdb77':phosphor?'#ec44ff':'#ffda4b');
color.addColorStop(1, amber?'#fff7ad':phosphor?'#f7baff':'#ff5056');
for (let column = 0; column < columns; column++) {
  const response = Math.min(1, s.pending[column] * (a.presetParams?.spectrumGain??1.24));
  s.pending[column] = 0;
  const level = s.levels[column] = Math.max(response, s.levels[column] - dt * (a.presetParams?.barRelease??2.5));
  const afterglow = s.afterglow[column] = Math.max(level, s.afterglow[column] - dt * (a.presetParams?.phosphorFade??0.88));
  if (level >= s.peaks[column]) {
    s.peaks[column] = level;
    s.holds[column] = .46;
  } else if (s.holds[column] > 0) {
    s.holds[column] -= dt;
  } else {
    s.peaks[column] = Math.max(level, s.peaks[column] - dt * 1.12);
  }
  const x = left + column * stepX;
  if(peaksOnly){
    ctx.fillStyle='#142b20';
    for(let row=0;row<rows;row+=7)shape(x,bottom-row*stepY,stepX*.66,1);
    if(level>.012){
      ctx.fillStyle='#6effaf';
      ctx.globalAlpha=Math.min(1,level*4.2);
      ctx.shadowColor='#63ffad';ctx.shadowBlur=stepY*.45;
      shape(x,bottom-level*rows*stepY,stepX*.75,Math.max(1.4,stepY*.31));
      ctx.shadowBlur=0;
    }
    ctx.globalAlpha=1;
  }
  if(continuous&&!peaksOnly){
   ctx.fillStyle=color;ctx.globalAlpha=.38;shape(x,bottom-afterglow*rows*stepY,stepX*.84,afterglow*rows*stepY);
   ctx.globalAlpha=1;shape(x,bottom-level*rows*stepY,stepX*.84,level*rows*stepY);
  }
  for (let row = 0; !peaksOnly && !continuous && row < rows; row++) {
    const y = bottom - (row + 1) * stepY;
    const live = Math.min(1, Math.max(0, level * rows - row));
    const trail = Math.min(1, Math.max(0, (afterglow * rows - row) / 6));
    const opacity = Math.max(live, trail * trail * .48);
    if (opacity < 1) {
      ctx.fillStyle = '#111e18';
      shape(x, y, stepX * .84, stepY * .74);
    }
    if (opacity > 0) {
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.shadowColor = row>rows*.76?'#ed7830':'#53f960';
      ctx.shadowBlur = Math.min(w,h)*.006*(a.pixelDensity??1);
      shape(x, y, stepX * .84, stepY * .74);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }
  if (s.peaks[column] > .02) {
    ctx.fillStyle = '#ecffba';
    const peakY = bottom - s.peaks[column] * rows * stepY;
    const hold = Math.max(0, s.holds[column]) / .46;
    ctx.globalAlpha = Math.min(1, s.peaks[column] * 5) * (.45 + .55 * hold);
    shape(x, peakY, stepX * .84, stepY * (peaksOnly?.24+.23*hold:.18+.18*hold));
    ctx.globalAlpha = 1;
  }
}

const step=Math.max(2.6,h/390);
const scanline=.5+.5*Math.sin(a.time*(a.presetParams?.spectrumScanPace??.42));
ctx.fillStyle=`rgba(0,12,4,${.25+.085*scanline})`;
for(let y=0;y<h;y+=step)ctx.fillRect(0,y,w,step*.36);
ctx.save();
ctx.translate(w*.5,h*.53);ctx.scale(w*.57,h*.59);
const vignette=ctx.createRadialGradient(0,0,.40,0,0,1.35);
vignette.addColorStop(0,'rgba(0,0,0,0)');
vignette.addColorStop(.72,'rgba(0,4,2,.20)');
vignette.addColorStop(1,'rgba(0,2,1,.87)');
ctx.fillStyle=vignette;ctx.fillRect(-1,-1,2,2);
ctx.restore();
const glass=ctx.createLinearGradient(0,0,w*.45,h*.58);
glass.addColorStop(0,'rgba(165,233,196,.070)');glass.addColorStop(.66,'rgba(165,233,196,0)');
ctx.fillStyle=glass;ctx.fillRect(0,0,w,h);
ctx.restore();
