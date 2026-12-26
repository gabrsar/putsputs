// @putsputs-sharp-canvas
/* global p, a, s */
const {width: w, height: h} = p;
const t = a.time;
const dt = Math.min(a.dt ?? 1/60, .06);
// Keep both the source and the history bounded independently of the viewport.
const scale = Math.min(1, 640 / Math.max(w, h));
const iw = Math.max(1, Math.round(w * scale)), ih = Math.max(1, Math.round(h * scale));
if (!s.ink) {
  s.ink = document.createElement('canvas');
  s.dispose = () => { s.ink.width = s.ink.height = 0; };
}
const ink = s.ink;
if (ink.width !== iw || ink.height !== ih) {
  ink.width = iw;
  ink.height = ih;
}
const ctx = ink.getContext('2d');
ctx.clearRect(0, 0, iw, ih);
const radius = Math.min(iw, ih) * (.29 + .11 * a.bass);
const wave = a.waveform;
const points = 240;
const model = a.presetParams?.model ?? 0;
const spinSpeed = a.presetParams?.vortexSpin ?? .37;
if(s.spinTime===undefined||t<s.spinTime) s.spinAngle=t*spinSpeed;
else s.spinAngle+=(t-s.spinTime)*spinSpeed;
s.spinTime=t;
const waveDistortion = a.presetParams?.waveDistortion ?? .22;
const lobes = ((model&1)!==0) ? 5 : 3;
const strands = ((model&2)!==0) ? 4 : 3;
for (let strand = 0; strand < strands; strand++) {
  ctx.beginPath();
  const phase = strand * 2 * Math.PI / strands;
  const spin = ((model&2)!==0) && strand % 2 ? -1 : 1;
  for (let j = 0; j <= points; j++) {
    const u = j / points;
    const angle = u * Math.PI * 2;
    const sample = wave[Math.floor((1 - Math.abs(2 * u - 1)) * (wave.length - 1))] || 0;
    const loop = radius * (.69 + (a.presetParams?.vortexLobeDepth??.27) * Math.cos(lobes * angle - spin * t * (a.presetParams?.vortexRipplePace??.74) + phase) + waveDistortion * sample);
    const rotation = angle + spin * s.spinAngle + phase * .15;
    const x = iw / 2 + Math.cos(rotation) * loop;
    const y = ih / 2 + Math.sin(rotation) * loop;
    if (j === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const hue = (193 + strand * 86 + t * 13) % 360;
  const sheen = .5 + .5 * Math.sin(t * .42 + phase);
  ctx.strokeStyle = `hsla(${hue},98%,55%,${.30 + .48 * a.mid})`;
  ctx.lineWidth = 2.5 + sheen + 4 * a.treble;
  ctx.stroke();
  ctx.strokeStyle = `hsla(${hue},97%,${77 + 12 * sheen}%,.85)`;
  ctx.lineWidth = 1;
  ctx.stroke();
}
window.avsCompositeFeedback(p, a, s, {canvas: ink}, (a.presetParams?.vortexTrail??0.73), 7, dt, .72, {
  rotation: .64 + a.bass * .8,
  x: .43 + a.bass * .46,
  y: .43 + a.bass * .46,
});
