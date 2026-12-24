// @putsputs-sharp-canvas
// @putsputs-native-host-v1
/* global p, a */
const ctx = p.drawingContext;
const {width: w, height: h} = p;
const t = a.time;
const backdrop = ctx.createLinearGradient(0, 0, 0, h);
backdrop.addColorStop(0, '#030323');
backdrop.addColorStop(.54, '#101449');
backdrop.addColorStop(1, '#020312');
ctx.fillStyle = backdrop;
ctx.fillRect(0, 0, w, h);
const wave = a.waveform;
const colors = [228, 194, 273, 152, 212];
const bands = [a.bass, a.mid, a.treble, a.mid, a.bass];
ctx.globalCompositeOperation = 'screen';
for (let ribbon = 0; ribbon < colors.length; ribbon++) {
  const hue = colors[ribbon];
  const energy = bands[ribbon];
  const center = h * (.29 + ribbon * .10);
  const depth = h * (.07 + .16 * energy);
  const points = 96;
  const curve = (u, side) => {
    const envelope = Math.sin(Math.PI * u);
    const oscillation = Math.sin(8 * u + t * (.24 + ribbon * .09) + ribbon)
      + .38 * Math.sin(18 * u - t * .6 + ribbon);
    const sample = wave[Math.floor(u * (wave.length - 1))] || 0;
    const fold = .23 + .77 * Math.sin(5 * u - t * .39 + ribbon) ** 2;
    return center + envelope * (oscillation * depth + sample * h * .09 + side * fold * depth);
  };
  ctx.beginPath();
  ctx.moveTo(0, curve(0, 0));
  for (let j = 1; j <= points; j++) ctx.lineTo(w * j / points, curve(j / points, 0));
  for (let j = points; j >= 0; j--) ctx.lineTo(w * j / points, curve(j / points, 1));
  ctx.closePath();
  const sheen = ctx.createLinearGradient(0, center - depth, w, center + depth);
  sheen.addColorStop(0, `hsla(${hue},90%,48%,.04)`);
  sheen.addColorStop(.36, `hsla(${hue},96%,64%,.65)`);
  sheen.addColorStop(.63, `hsla(${hue + 22},96%,69%,.24)`);
  sheen.addColorStop(1, `hsla(${hue},90%,48%,.12)`);
  ctx.fillStyle = sheen;
  ctx.fill();
  ctx.strokeStyle = `hsla(${hue},96%,78%,.42)`;
  ctx.lineWidth = Math.max(1, h / 600);
  ctx.stroke();
}
ctx.globalCompositeOperation = 'source-over';
