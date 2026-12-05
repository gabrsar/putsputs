// @putsputs-sharp-canvas
/* global p, a, s */
const ctx = p.drawingContext;
const {width: w, height: h} = p;
// Hold each painted frame while audio analysis continues at the host rate.
const frameInterval = 1 / 30;
s.frameElapsed = (s.frameElapsed ?? 0) + (a.analysisDt || a.dt || 1/60);
const resized = s.width !== p.canvas.width || s.height !== p.canvas.height;
if (!resized && s.frameElapsed < frameInterval - 1e-6) return;
const dt = Math.min(s.frameElapsed, .08);
s.frameElapsed = 0;
s.width = p.canvas.width;
s.height = p.canvas.height;
const columns = 40, rows = 28;
const stepX = w * .86 / columns, stepY = h * .67 / rows;
const bottom = h * .83, left = w * .07;
s.levels ??= new Float32Array(columns);
s.afterglow ??= new Float32Array(columns);
s.peaks ??= new Float32Array(columns);
s.holds ??= new Float32Array(columns);

ctx.fillStyle = '#060b09';
ctx.fillRect(0, 0, w, h);
const color = ctx.createLinearGradient(0, bottom, 0, bottom - rows * stepY);
color.addColorStop(0, '#36f171');
color.addColorStop(.57, '#aafa47');
color.addColorStop(.79, '#ffda4b');
color.addColorStop(1, '#ff5056');
for (let column = 0; column < columns; column++) {
  const start = Math.min(a.spectrum.length - 1, Math.floor(34 * 440 ** (column / columns) / a.binHz));
  const end = Math.min(a.spectrum.length, Math.max(start + 1, Math.ceil(34 * 440 ** ((column + 1) / columns) / a.binHz)));
  let value = 0;
  for (let bin = start; bin < end; bin++) value = Math.max(value, a.spectrum[bin] || 0);
  const response = Math.min(1, value * 1.24);
  const level = s.levels[column] = Math.max(response, s.levels[column] - dt * 2.5);
  const afterglow = s.afterglow[column] = Math.max(level, s.afterglow[column] - dt * .88);
  if (level >= s.peaks[column]) {
    s.peaks[column] = level;
    s.holds[column] = .46;
  } else if (s.holds[column] > 0) {
    s.holds[column] -= dt;
  } else {
    s.peaks[column] = Math.max(level, s.peaks[column] - dt * 1.12);
  }
  const x = left + column * stepX;
  for (let row = 0; row < rows; row++) {
    const y = bottom - (row + 1) * stepY;
    const live = Math.min(1, Math.max(0, level * rows - row));
    const trail = Math.min(1, Math.max(0, (afterglow * rows - row) / 6));
    const opacity = Math.max(live, trail * trail * .48);
    if (opacity < 1) {
      ctx.fillStyle = '#111e18';
      ctx.fillRect(x, y, stepX * .84, stepY * .69);
    }
    if (opacity > 0) {
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, stepX * .84, stepY * .69);
      ctx.globalAlpha = 1;
    }
  }
  if (s.peaks[column] > .02) {
    ctx.fillStyle = '#ecffba';
    const peakY = bottom - s.peaks[column] * rows * stepY;
    const hold = Math.max(0, s.holds[column]) / .46;
    ctx.globalAlpha = Math.min(1, s.peaks[column] * 5) * (.45 + .55 * hold);
    ctx.fillRect(x, peakY, stepX * .84, stepY * (.18 + .18 * hold));
    ctx.globalAlpha = 1;
  }
}
