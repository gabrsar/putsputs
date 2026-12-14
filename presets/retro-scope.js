// @putsputs-sharp-canvas
/* global p, a, s */
const ctx = p.drawingContext;
const {width: w, height: h} = p;
const wave = a.waveform;
const points = 192;
s.traces ??= Array.from({length: 5}, () => new Float32Array(points));
s.elapsed = (s.elapsed ?? 1) + (a.analysisDt ?? a.dt ?? 1/60);
if (s.elapsed >= 1/45) {
  const trace = s.traces.pop();
  // Align to a rising zero crossing so the display holds steady on tonal inputs.
  let offset = 0;
  const span = Math.floor(wave.length * .72);
  for (let j = 1; j < wave.length - span; j++) {
    if (wave[j-1] < 0 && wave[j] >= 0) {
      offset = j;
      break;
    }
  }
  for (let j = 0; j < points; j++) trace[j] = wave[offset + Math.floor(j * span / points)] || 0;
  s.traces.unshift(trace);
  s.elapsed %= 1/45;
}
ctx.fillStyle = '#030a1a';
ctx.fillRect(0, 0, w, h);
const margin = w * .035, width = w - 2 * margin;
ctx.lineWidth = 1;
ctx.strokeStyle = '#173753';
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
for (let i = s.traces.length - 1; i >= 0; i--) {
  ctx.beginPath();
  for (let j = 0; j < points; j++) {
    const x = margin + j * width / (points - 1);
    const y = h * (.5 - s.traces[i][j] * .43*(1-.08*(2*j/(points-1)-1)**2));
    if (j === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = i === 0 ? '#adfff1' : `rgba(37,179,255,${.46 / i})`;
  ctx.lineWidth = Math.max(1, h / (i === 0 ? 440 : 210));
  ctx.stroke();
}

window.avsPhosphor(p,a,s,false);
