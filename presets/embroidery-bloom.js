// Bordado · picos de linha / A agulha varre o pano em fileiras próximas. Os picos da música viram pontos e puxam o fio colorido. Clique começa outro pano.
/* global p, a, s */
// Standalone AVS-Lab draw body: p = p5, a = audio/inputs, s = persistent state.
const dt = Math.max(0, Math.min(a.dt ?? 1 / 60, .05));
const w = p.width;
const h = p.height;
const size = Math.max(1, Math.min(w, h));
const clamp = value => Math.max(0, Math.min(1, value));

const left = .10;
const right = .90;
const top = .18;
const rowCount = 19;
const rowPitch = .60 / (rowCount - 1);
const sweep = right - left;
const turn = .06;
const spoolLength = 4.6;
const stepTime = 1 / 40;
const stitchLife = 59;

if (!s.raster || a.mouse?.clicked) {
  s.clearDrawing=()=>{s.raster.stitches.length=0;};
  s.raster = {
    time: 0, accumulator: 0, row: 0, across: 1, down: 1, distance: 0,
    x: left, y: top, serial: 0, used: 0, energy: 0, color: 0, stitches: [],
  };
}
const raster = s.raster;
raster.time += dt;

const groups = Object.values(a.groups || {}).filter(group => group.enabled).sort((a, b) => a.low - b.low);
let strongest = 0;
let frequency = 0;
let fallbackEnergy = 0;
for (const [index, group] of groups.entries()) {
  const db = group.db ?? -120;
  const magnitude = group.magnitude ?? Math.pow(10, db / 20);
  if (magnitude > strongest) {
    strongest = magnitude;
    frequency = index / Math.max(1, groups.length - 1);
  }
  fallbackEnergy = Math.max(fallbackEnergy, a.visualLevel ? a.visualLevel(db) : clamp((db + 80) / 55));
}
const music = a.music || {};
const response = 1 - Math.exp(-dt / .24);
raster.energy += (clamp(music.energy ?? fallbackEnergy) - raster.energy) * response;
raster.color += (frequency * 124 + (music.trend ?? 0) * 15 - raster.color) * response;
const threadHue = length => (390 + raster.color + length * 132 + Math.sin(length * 7) * 20) % 360;

const waveform = a.waveform || [];
let squares = 0;
let peak = 0;
for (let i = 0; i < waveform.length; i += 4) {
  const value = waveform[i];
  squares += value * value;
  peak = Math.max(peak, Math.abs(value));
}
const rms = Math.sqrt(squares / Math.max(1, Math.ceil(waveform.length / 4)));
const envelope = waveform.length ? clamp(Math.sqrt(rms) * 1.52 + peak * .36) : raster.energy;

raster.accumulator += dt;
while (raster.accumulator >= stepTime) {
  raster.accumulator -= stepTime;
  raster.distance += .0037 + raster.energy * .0015;
  if (raster.distance >= sweep + turn) {
    raster.distance -= sweep + turn;
    raster.row += raster.down;
    raster.across *= -1;
    if (raster.row === 0 || raster.row === rowCount - 1) raster.down *= -1;
  }

  const rowY = top + raster.row * rowPitch;
  let x;
  let y;
  if (raster.distance < sweep) {
    const start = raster.across > 0 ? left : right;
    const edge = clamp(Math.min(raster.distance, sweep - raster.distance) / .045);
    x = start + raster.across * raster.distance;
    y = rowY - (raster.serial % 2) * envelope * rowPitch * .93 * edge;
  } else {
    // The scan turns in a small semicircle and enters the adjacent row at the same edge.
    const angle = Math.PI * (raster.distance - sweep) / turn;
    const end = raster.across > 0 ? right : left;
    const radius = Math.min(.043, rowPitch * h / (2 * Math.max(1, w)));
    x = end + raster.across * radius * Math.sin(angle);
    y = rowY + raster.down * rowPitch * (1 - Math.cos(angle)) / 2;
  }

  const length = Math.hypot((x - raster.x) * w, (y - raster.y) * h) / size;
  raster.stitches.push({
    x0: raster.x, y0: raster.y, x1: x, y1: y,
    hue: threadHue(raster.used + length / 2),
    born: raster.time, peak: envelope, serial: raster.serial,
  });
  raster.used += length;
  raster.x = x;
  raster.y = y;
  raster.serial++;
}
while (raster.stitches.length && raster.time - raster.stitches[0].born >= stitchLife) {
  raster.stitches.shift();
}

p.blendMode(p.BLEND);
p.colorMode(p.RGB, 255);
p.ellipseMode(p.CENTER);
p.background(222, 214, 193);
p.strokeWeight(.5);
p.stroke(90, 75, 50, 15);
for (let x = 0; x < w; x += 6) p.line(x, 0, x, h);
p.stroke(90, 75, 50, 23);
for (let y = 0; y < h; y += 6) p.line(0, y, w, y);

p.colorMode(p.HSB, 360, 100, 100, 255);
for (const stitch of raster.stitches) {
  const fade = clamp((stitchLife - (raster.time - stitch.born)) / 11);
  const x0 = stitch.x0 * w;
  const y0 = stitch.y0 * h;
  const x1 = stitch.x1 * w;
  const y1 = stitch.y1 * h;
  p.strokeWeight(2.5);
  p.stroke(30, 35, 20, fade * 72);
  p.line(x0 + 1, y0 + 1.4, x1 + 1, y1 + 1.4);
  p.strokeWeight(1.9 + stitch.peak * .6);
  p.stroke(stitch.hue, 73, 55 + stitch.peak * 23, fade * 245);
  p.line(x0, y0, x1, y1);
  p.strokeWeight(.65);
  p.stroke(stitch.hue, 35, 99, fade * 185);
  p.line(x0, y0 - .5, x1, y1 - .5);
}

const nx = raster.x * w;
const ny = raster.y * h;
const needleLength = Math.min(36, Math.max(28, size * .052));
const handleX = nx + needleLength * .62;
const handleY = ny - needleLength * .78;
const eyeX = nx + needleLength * .55;
const eyeY = ny - needleLength * .69;

const remaining = spoolLength - raster.used % spoolLength;
const maxTail = Math.min(size * .54, 560);
const tailLength = maxTail * (.14 + .86 * remaining / spoolLength) * (.66 + envelope * .48);
const across = clamp((raster.x - .23) / .54);
const heading = Math.PI * (across - clamp((raster.y - .33) / .38) * Math.sin(Math.PI * across));
const segments = 54;
const strand = [];
let tailX = eyeX;
let tailY = eyeY;
for (let i = 0; i < segments; i++) {
  const u = (i + .5) / segments;
  const angle = heading + Math.sin(u * 8 - raster.time * 3.2) * (.24 + (.28 + envelope * .30) * u)
    + Math.sin(u * 4.8) * .65 * u;
  const nextX = tailX + Math.cos(angle) * tailLength / segments;
  const nextY = tailY + Math.sin(angle) * tailLength / segments;
  strand.push({ x0: tailX, y0: tailY, x1: nextX, y1: nextY, hue: threadHue(raster.used + u * remaining) });
  tailX = nextX;
  tailY = nextY;
}

const fabric = p.drawingContext;
const blurPasses = [0, .65, 1.3, 2.4, 4.1, 7.2, 11];
fabric.save();
for (let pass = 0; pass < blurPasses.length; pass++) {
  const begin = Math.floor(pass * segments / blurPasses.length);
  const end = Math.floor((pass + 1) * segments / blurPasses.length);
  const blur = blurPasses[pass] * (a.pixelDensity ?? 1);
  fabric.filter = blur ? "blur(" + blur + "px)" : "none";
  p.strokeWeight(3.6);
  p.stroke(28, 42, 26, 90);
  const shadow = fabric.strokeStyle;
  fabric.beginPath();
  fabric.moveTo(strand[begin].x0 + .8, strand[begin].y0 + 1.6);
  for (let i = begin; i < end; i++) fabric.lineTo(strand[i].x1 + .8, strand[i].y1 + 1.6);
  fabric.strokeStyle = shadow;
  fabric.stroke();
  const thread = fabric.createLinearGradient(strand[begin].x0, strand[begin].y0, strand[end-1].x1, strand[end-1].y1);
  thread.addColorStop(0, "hsl(" + strand[begin].hue + ", 76%, 43%)");
  thread.addColorStop(1, "hsl(" + strand[end-1].hue + ", 79%, 51%)");
  fabric.beginPath();
  fabric.moveTo(strand[begin].x0, strand[begin].y0);
  for (let i = begin; i < end; i++) fabric.lineTo(strand[i].x1, strand[i].y1);
  fabric.strokeStyle = thread;
  fabric.lineWidth = 2.7;
  fabric.stroke();
}
fabric.restore();

p.stroke(0, 0, 23, 125);
p.strokeWeight(4);
p.line(nx + 1, ny + 1.3, handleX + 1, handleY + 1.3);
p.stroke(45, 5, 44, 250);
p.strokeWeight(2.8);
p.line(nx, ny, handleX, handleY);
p.stroke(45, 7, 95, 250);
p.strokeWeight(1.25);
p.line(nx - .35, ny - .35, handleX - .35, handleY - .35);
p.noStroke();
p.fill(32, 34, 28, 230);
p.ellipse(eyeX, eyeY, 3.9, 3.9);
p.fill(threadHue(raster.used), 71, 95, 255);
p.ellipse(eyeX, eyeY, 2.1, 2.1);
p.fill(35, 40, 20, 145);
p.ellipse(nx, ny, 2.6, 2.6);

if (a.showHUD) {
  const hint = (globalThis.PutsI18n?.t('N / clique: outro pano · a agulha puxa o fio a cada ponto')??'N / clique: outro pano · a agulha puxa o fio a cada ponto');
  p.push();
  p.resetMatrix();
  p.colorMode(p.RGB, 255);
  p.rectMode(p.CORNER);
  p.noStroke();
  p.fill(12, 17, 25, 150);
  p.rect(10, h - 29, Math.min(w - 20, hint.length * 6 + 18), 20, 5);
  p.fill(220, 225, 230, 180);
  p.textFont('monospace');
  p.textSize(10);
  p.textAlign(p.LEFT, p.CENTER);
  p.text(hint, 18, h - 19);
  p.pop();
}
