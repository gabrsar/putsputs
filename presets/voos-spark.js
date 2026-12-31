// PutsPuts · Voos | Faísca
if (!s.voos) {
 const step = 1 / 60;
 const samples = 136;
 const palette = [
  ['#ffbd63', '#fff3c4', '#ff743a', '#49ccff', '#c685ff', '#60deff', '#ff9262'],
  ['#ffce82', '#fff1dc', '#ff844c', '#45eeff', '#7891ff', '#65caff', '#ffbb65'],
  ['#ff996a', '#ffe9cb', '#ff567b', '#89dfff', '#de6bff', '#7edcff', '#ff9277']
 ];
 const strands = [
  [2.14, 2.36, .99], [1.47, 1.38, .86], [1.97, 1.30, .95],
  [1.81, 1.27, .96], [1.39, 1.02, .80], [1.18, 1.12, .9], [1.25, 1.07, .93]
 ];
 const {sin, cos, exp, min, max, hypot, PI} = Math;
 const clamp = value => max(0, min(1, value || 0));
 const blend = (x, y, weight) => x + (y - x) * weight;
 const ease = value => { const u = clamp(value); return u * u * (3 - 2 * u); };
 const canvas = document.createElement('canvas');
 const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true});
 const f = s.voos = {
  canvas, gl, program: null, time: 0, sky: 0, carry: 0, phase: 0,
  body: [0, 0, 0], input: [0, 0, 0, 0], kick: 0, lift: 0, accent: 0, energy: 0, width: 0,
  x: -.72, y: .16, heading: -.82, speed: .41, orbit: 0, bend: 0,
  bloom: .014, wings: .020, arc: null, lastLoop: -Infinity, cooldown: 0, armed: true, notes: 0,
  dust: [], dustCredit: 0, dustSequence: 0,
  tip: {points: new Float32Array(14)},
  trail: Array.from({length: samples}, () => ({points: new Float32Array(14)})),
  index: -1, count: 0, sequence: 0, seed: 1337, offset: 0, initialized: false
 };
 const fragment = `#version 300 es
 precision highp float;
 uniform vec2 resolution,drift;
 uniform vec3 spark;
 uniform float time,seed;
 out vec4 color;

 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float veil(vec2 p){
  mat2 turn=mat2(1.64,1.19,-1.19,1.64);
  float v=.55*noise(p);
  p=turn*p;v+=.28*noise(p);
  p=turn*p;v+=.12*noise(p);
  p=turn*p;return v+.056*noise(p);
 }
 vec3 stars(vec2 p,float w,float rarity,float gain){
  vec2 cell=floor(p);
  float antialias=max(w,fwidth(p.x)*.52);
  float chance=hash(cell+11.);
  if(chance<rarity)return vec3(0.);
  vec2 point=.17+.66*vec2(hash(cell+31.),hash(cell-57.));
  float d=length(fract(p)-point);
  float k=(chance-rarity)/(1.-rarity);
  float star=exp(-d*d/(antialias*antialias))*.82 + exp(-d/(w*2.7))*.1;
  float wink=.88+.12*sin(k*51.+cell.x*.73+cell.y*.81+time*.7);
  vec3 tint=mix(vec3(.43,.68,1.),vec3(1.,.78,.66),hash(cell+13.));
  return tint*gain*wink*star*(.33+.67*k*k);
 }
 void main(){
  float scale=min(resolution.y,resolution.x*.99);
  vec2 uv=(gl_FragCoord.xy-resolution*.5)/scale;
  vec2 screen=gl_FragCoord.xy/resolution;
  vec2 ride=vec2(time*.021,-time*.009)+seed*vec2(.094,-.067);
  mat2 slant=mat2(.88,-.48,.48,.88);
  vec2 field=slant*(uv+ride+drift);
  float weather=veil(field*vec2(1.75,3.1)+3.);
  float folds=veil(field*vec2(4.2,8.2)+vec2(weather*2.1,9.));
  float rift=(slant*uv).y+.09+.14*sin(time*.043)+.64*(weather-.5);
  float lanes=exp(-rift*rift*10.);
  float gap=smoothstep(.19,.70,veil(field*vec2(3.4,7.)-8.));
  float light=smoothstep(.21,.77,folds);
  float shore=.53+.67*screen.x-.31*screen.y+.24*sin(time*.067)-.29*weather;
  vec3 air=mix(vec3(.070,.31,.86),vec3(.71,.123,.53),smoothstep(.25,.82,shore));
  vec3 col=vec3(.010,.013,.036)+air*(.068+.59*light*light)*lanes*(.24+.87*gap);
  col+=vec3(.025,.032,.071)*weather*.65;

  // The moving core lights up nearby folds; progressively nearer dust drifts faster.
  vec2 delta=uv-spark.xy;
  float glow=exp(-dot(delta,delta)*12.)*spark.z;
  col+=vec3(.36,.118,.062)*glow*(.08+gap*light);
  col+=stars((uv+ride*.53+drift*.4)*96.,.073,.76,.32+.25*lanes);
  col+=stars((uv+ride*1.24+drift*1.5)*45.,.051,.77,.65);
  col+=stars((uv+ride*2.65+drift*3.)*22.,.038,.89,1.+glow);

  col*=1.-.53*pow(clamp(length((screen-.5)*vec2(1.03,.88)),0.,1.),1.6);
  color=vec4(max(col+(hash(gl_FragCoord.xy)-.5)*.006,0.),1.);
 }`;
 function prepareSky() {
  if (!gl || gl.isContextLost()) return;
  const program = gl.createProgram();
  for (const [type, source] of [
   [gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'],
   [gl.FRAGMENT_SHADER, fragment]
  ]) {
   const shader = gl.createShader(type);
   gl.shaderSource(shader, source);
   gl.compileShader(shader);
   if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const error = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    gl.deleteProgram(program);
    throw Error(error);
   }
   gl.attachShader(program, shader);
   gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
   const error = gl.getProgramInfoLog(program);
   gl.deleteProgram(program);
   throw Error(error);
  }
  f.program = program;
  f.uniforms = ['resolution', 'time', 'seed', 'drift', 'spark'].map(name => gl.getUniformLocation(program, name));
  f.skyFrame = -1;
 }
 const lose = event => { event.preventDefault(); f.program = null; };
 prepareSky();
 canvas.addEventListener('webglcontextlost', lose);
 canvas.addEventListener('webglcontextrestored', prepareSky);
 s.dispose = () => {
  canvas.removeEventListener('webglcontextlost', lose);
  canvas.removeEventListener('webglcontextrestored', prepareSky);
  if (gl && !gl.isContextLost()) {
   if (f.program) gl.deleteProgram(f.program);
   gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  canvas.width = canvas.height = 1;
  s.voos = null;
 };

 const gains = [1.21, 1.56, 2.10];
 function listen(audio, wall) {
  const rhythm = audio.rhythm || {};
  // Measure the fronts before boosting the bands. Dense mixes can sustain a
  // nearly full spectrum while the waveform still has very distinct kicks.
  const levels = [clamp(audio.bass), clamp(audio.mid), clamp(audio.treble), clamp(audio.level)];
  const low = clamp((levels[0] - f.input[0] - .022) * 5.6);
  const mid = clamp((levels[1] - f.input[1] - .027) * 6.2);
  const high = clamp((levels[2] - f.input[2] - .025) * 10);
  const punch = clamp((levels[3] - f.input[3] - .020) * 7.8) * ease(levels[0] / .31);
  const follow = 1 - exp(-wall / .09);
  for (let i = 0; i < levels.length; i++) f.input[i] += (levels[i] - f.input[i]) * follow;
  for (let i = 0; i < 3; i++) {
   const target = clamp(levels[i] * gains[i]);
   f.body[i] = blend(f.body[i], target, 1 - exp(-wall / (target > f.body[i] ? .065 : .28)));
  }
  const [bass, body, hi] = f.body;
  const onset = clamp(rhythm.onset);
  const beat = rhythm.phaseConfidence > .4 ? clamp(rhythm.beatPulse) : 0;
  const attack = max(low + .35 * punch, .32 * low + .86 * punch,
   (.81 * onset + .46 * punch) * ease(levels[0] / .32)) * (1 + .32 * beat);
  // Leave space between drum hits instead of cruising on small level changes.
  const weight = ease((attack - .18) / .63);
  f.kick = max(weight, f.kick * exp(-wall / .080));
  f.accent = max(mid, f.accent * exp(-wall / .16));
  f.lift = max(ease(high), f.lift * exp(-wall / .090));
  f.energy = blend(f.energy, .48 * bass + .40 * body + .12 * hi, 1 - exp(-wall / .36));
  f.width = blend(f.width, clamp(audio.stereo?.width), 1 - exp(-wall / .55));

  // Give a single attack one steering decision, even when it spans several frames.
  f.cooldown -= wall;
  const note = max(weight, .84 * mid);
  if (note < .32) f.armed = true;
  if (note > .51 && f.armed) {
   f.armed = false;
   if (f.cooldown > 0) return;
   f.cooldown = .19;
   f.notes++;
   const side = sin(f.notes * 2.4 + f.offset * 4) < 0 ? -1 : 1;
   f.bend = side * (1.8 + 4.7 * mid + 2.2 * weight);
   if (!f.reduced && weight > .58) {
    // A spray stays at the launch point as the core darts away.
    const origin = f.trail[f.index];
    for (let i = 0; i < 7 + 9 * weight; i++) shed(origin, weight, i % 3 ? 0 : 3, true);
   }
   const rise = max(0, rhythm.energyTrend || 0, audio.music?.trend || 0);
   if (!f.reduced && weight > .56 && f.energy + .20 * rise > .42 &&
       f.time - f.lastLoop > 4.6 && !f.arc && hypot(f.x, f.y) < .48) {
    const cross = f.x * sin(f.heading) - f.y * cos(f.heading);
    f.lastLoop = f.time;
    // Answer the long orbit with two smaller opposing lobes. The
    // second one starts at the crossing, with no jump in the tangent.
    const turn = Math.abs(cross) < .1 ? side : Math.sign(cross);
    const pair = f.lastOrbit === 'single' && hypot(f.x, f.y) < .39;
    f.lastOrbit = pair ? 'pair' : 'single';
    f.arc = {length: pair ? .76 + .09 * mid : .96 + .38 * weight,
     travel: 0, tint: mid > low ? 2 : 1, pair,
     angle: turn * (pair ? 2 * PI : 5.45 + 1.15 * mid)};
   }
  }
 }

 // Integrate along the flight direction. An impulse changes the distance
 // travelled, never the position of the pen or any point already laid down.
 function fly() {
  const {x, y, heading} = f;
  const forward = x * cos(heading) + y * sin(heading);
  if (!f.arc && forward > 0 && hypot(x, y) > .56 + .055 * sin(f.phase * 4.8)) {
   // Bank towards the interior before reaching the edge, with room for the wings.
   const cross = x * sin(heading) - y * cos(heading);
   const turn = Math.atan2(cross, -forward);
   const angle = turn + .76 * sin(3.5 * f.phase + f.offset);
   f.arc = {length: (.176 + .037 * cos(f.phase * 2.6) - .048 * f.kick) * Math.abs(angle), travel: 0, angle, tint: 0};
  }
  const distance = f.speed * step;
  let turn;
  if (f.arc) {
   const arc = f.arc;
   const before = arc.travel / arc.length;
   arc.travel = min(arc.length, arc.travel + distance);
   const after = arc.travel / arc.length;
   // Ease the curvature in and out without tying the radius to frame rate.
   const taper = arc.pair ? 0 : arc.tint ? .23 : .48;
   turn = arc.angle * (after - before - taper * (sin(2 * PI * after) - sin(2 * PI * before)) / (2 * PI));
   if (after >= 1) {
    f.arc = arc.pair && !f.reduced
     ? {length: arc.length * .88, travel: 0, angle: -arc.angle, tint: arc.tint}
     : null;
   }
  } else {
   const wave = sin(f.phase * 3.8 + f.offset * 3) + .67 * cos(f.phase * 6.1);
   turn = distance * (wave * (1.19 + .76 * f.body[1]) + f.bend * (f.reduced ? .25 : 1));
  }
  f.bend *= exp(-step / .125);
  f.x += cos(heading + turn * .5) * distance;
  f.y += sin(heading + turn * .5) * distance;
  f.heading += turn;
  f.phase += distance;
 }

 function shed(row, weight, index, burst = false) {
  const k = ++f.dustSequence + f.seed % 997;
  const u = .5 + .5 * sin(k * 2.399963);
  const angle = f.heading + PI + (burst ? 2.56 : 1.46) * sin(k * 5.772);
  const strength = (burst ? .98 : .078 + weight * .52) * (.27 + u * .82);
  if (f.dust.length === 200) f.dust.shift();
  f.dust.push({
   time: row.time, x: row.x, y: row.y,
   u: row.points[index * 2], v: row.points[index * 2 + 1],
   dx: cos(angle) * strength, dy: sin(angle) * strength,
   life: burst ? .33 + .31 * u : .48 + u * .96, radius: .0009 + u * .00204,
   opacity: burst ? 1 : .42 + weight * .58, tint: palette[row.tint][index]
  });
 }

 function imprint(time, emit) {
  fly();
  const [bass, mid, hi] = f.body;
  const loop = f.arc?.tint ? sin(PI * f.arc.travel / f.arc.length) : 0;
  const kick = f.kick * (f.reduced ? .30 : 1);
  const lift = f.lift * (f.reduced ? .30 : 1);
  const ux = cos(f.heading), uy = sin(f.heading);
  const row = f.trail[f.index = (f.index + 1) % samples];
  f.count = min(samples, f.count + 1);
  row.time = time;
  row.sequence = f.sequence++;
  row.x = f.x;
  row.y = f.y;
  row.z = .91 + .18 * sin(f.phase * 2.41 + f.offset) + .60 * kick + .18 * loop;
  row.heat = .14 + .35 * bass + .87 * kick;
  // The head flashes immediately. Filter the deposited light separately so
  // consecutive sections of a fast turn meet at nearly the same width.
  const previous = f.trail[(f.index + samples - 1) % samples];
  row.ink = blend(previous.ink ?? row.z, row.z, .17);
  row.glow = blend(previous.glow ?? row.heat, row.heat, .27);
  row.tx = ux;
  row.ty = uy;
  row.tint = f.arc?.tint || 0;
  row.paired = .54 + .25 * loop + .21 * lift;
  f.orbit += step * (3.30 + 2.45 * mid + 6 * kick + 4.4 * f.accent);
  // The core flashes on contact. Let its satellites fan out over several
  // samples, so a sharp hi-hat never puts a kink in the recorded ribbons.
  f.bloom += ((.014 + .013 * mid + .021 * loop + .025 * kick) * row.z - f.bloom) * .24;
  f.wings += (.020 + .012 * f.width + .046 * loop + .047 * lift + .025 * kick - f.wings) * .23;
  for (let i = 0; i < 7; i++) {
   const companion = i > 4;
   const theta = companion ? f.orbit * .72 + (i - 5) * PI : f.orbit + i * 1.82;
   const spread = companion ? f.wings : f.bloom * (.20 + .21 * i);
   const across = i ? sin(theta) * spread : 0;
   const along = (i ? cos(theta) * spread * .47 : 0) - (companion ? .024 : 0);
   row.points[i * 2] = -uy * across + ux * along;
   row.points[i * 2 + 1] = ux * across + uy * along;
  }
  if (emit) {
   const release = 4 + 28 * hi + 116 * lift + 54 * kick;
   f.dustCredit += step * release * (f.reduced ? .30 : 1);
   while (f.dustCredit >= 1) {
    f.dustCredit -= 1;
    shed(row, clamp(.23 * hi + lift + .44 * kick), f.dustSequence % 3 ? 2 : 3);
   }
  }
 }

 function advance(audio) {
  const reduced = !!(audio.reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  f.reduced = reduced;
  if (!f.initialized) {
   f.seed = Number(audio.seed) || 1337;
   f.offset = ((f.seed >>> 0) % 1009) / 1009 - .5;
   f.heading += f.offset * .65;
   for (let i = samples - 1; i >= 0; i--) imprint(-i * step, false);
   f.driftX = f.x;
   f.driftY = f.y;
   f.initialized = true;
  }
  // Reduced motion in the app is already folded into the common visual clock.
  const visual = min(.1, max(0, audio.time - (f.previous ?? audio.time)));
  const steady = min(.1, max(0, (audio.steadyTime ?? audio.time) - (f.previousSteady ?? audio.steadyTime ?? audio.time)));
  f.previous = audio.time;
  f.previousSteady = audio.steadyTime ?? audio.time;
  const systemScale = reduced && !audio.reducedMotion ? .45 : 1;
  if (visual <= 0 || audio.pausedRedraw) return;
  const wall = min(.1, max(0, audio.analysisDt ?? visual));
  if (wall > 0) listen(audio, wall);
  f.sky += systemScale * steady;
  f.carry += systemScale * visual;
  while (f.carry + 1e-8 >= step) {
   f.time += step;
   f.carry -= step;
   const speed = .41 + .30 * f.energy + (reduced ? .29 : 1) * (1.91 * f.kick + .26 * f.accent);
   f.speed = blend(f.speed, speed, speed > f.speed ? .63 : .28);
   imprint(f.time, true);
   f.driftX += (f.x - f.driftX) * .042;
   f.driftY += (f.y - f.driftY) * .042;
  }
  while (f.dust.length && f.time - f.dust[0].time > 1.49) f.dust.shift();
 }

 function drawSky(ctx, width, height, quality, x, y, heat) {
  if (!f.program) {
   ctx.fillStyle = '#0a1024';
   ctx.fillRect(0, 0, width, height);
   return;
  }
  const scale = min(1, quality || 1, Math.sqrt(1040000 / (width * height)));
  const w = max(1, Math.round(width * scale)), h = max(1, Math.round(height * scale));
  const resize = canvas.width !== w || canvas.height !== h;
  if (resize) { canvas.width = w; canvas.height = h; }
  // Parallax follows the flight. Only reuse the sky when the simulation is still.
  const frame = f.sequence;
  if (resize || frame !== f.skyFrame) {
   f.skyFrame = frame;
   gl.viewport(0, 0, w, h);
   gl.useProgram(f.program);
   const [resolution, time, seed, drift, spark] = f.uniforms;
   const skyUnit = min(height, width * .99);
   gl.uniform2f(drift, f.driftX * .032, -f.driftY * .032);
   gl.uniform3f(spark, x / skyUnit, -y / skyUnit, heat);
   gl.uniform2f(resolution, w, h);
   gl.uniform1f(time, f.sky);
   gl.uniform1f(seed, (f.seed >>> 0) % 677 / 54);
   gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  ctx.drawImage(canvas, 0, 0, width, height);
 }

 function paint(p, audio) {
  const ctx = p.drawingContext, {width, height} = p;
  if (width < 1 || height < 1) return;
  const unit = min(width, height);
  const spreadX = min(width * .465, height * 1.10);
  const spreadY = min(height * .468, width * 1.06);
  const cx = width * .50, cy = height * .50;
  // Interpolate only the live tip. The common musical clock can advance by
  // a fraction of a sample or cross two samples in a single display frame.
  const latest = f.trail[f.index], prior = f.trail[(f.index + samples - 1) % samples];
  const head = f.tip, fraction = clamp(f.carry / step);
  head.x = blend(prior.x, latest.x, fraction);
  head.y = blend(prior.y, latest.y, fraction);
  head.tx = blend(prior.tx, latest.tx, fraction);
  head.ty = blend(prior.ty, latest.ty, fraction);
  head.z = latest.z;
  head.heat = latest.heat;
  head.tint = latest.tint;
  head.paired = latest.paired;
  for (let i = 0; i < head.points.length; i++) head.points[i] = blend(prior.points[i], latest.points[i], fraction);
  function filament(index, aura) {
   const [life, thickness, light] = strands[index];
   // Each section carries the coordinates, hue and exposure of its own birth.
   // Following notes only affect sections laid down after them.
   const end = min(f.count - 1, Math.floor(life / step));
   const at = k => k ? f.trail[(f.index - k + samples) % samples] : head;
   const batch = index === 0 ? 2 : 4;
   const start = at(end);
   let px = cx + start.x * spreadX + start.points[index * 2] * unit;
   let py = cy + start.y * spreadY + start.points[index * 2 + 1] * unit;
   let mx = px, my = py;
   for (let old = end; old > 0;) {
    const sample = at(old);
    const boundary = max(0, old - (batch - sample.sequence % batch));
    let young = old - 1;
    while (young > boundary && at(young).tint === sample.tint) young--;
    // A boundary point connects two paths, each retaining its birth color.
    const age = (f.time - sample.time) / life;
    const opacity = powFalloff(age) * light * (.70 + sample.glow * .49);
    ctx.beginPath();
    ctx.moveTo(mx, my);
    for (let k = old - 1; k >= young; k--) {
     const row = at(k);
     const x = cx + row.x * spreadX + row.points[index * 2] * unit;
     const y = cy + row.y * spreadY + row.points[index * 2 + 1] * unit;
     mx = (px + x) * .5;
     my = (py + y) * .5;
     ctx.quadraticCurveTo(px, py, mx, my);
     px = x;
     py = y;
    }
    if (young === 0) ctx.lineTo(px, py);
    ctx.strokeStyle = palette[sample.tint][index];
    const width = thickness * unit / 570;
    ctx.lineWidth = max(.44, width * (aura ? 5.75 : .39 + .61 * sample.ink));
    ctx.globalAlpha = min(1, opacity * (aura ? (index === 0 ? .17 : .095) : 1));
    ctx.stroke();
    old = young;
   }
  }
  function powFalloff(age) {
   const live = 1 - clamp(age);
   return live * Math.sqrt(live);
  }
  function dot(x, y, radius, color, opacity) {
   ctx.globalAlpha = opacity;
   ctx.fillStyle = color;
   ctx.beginPath();
   ctx.arc(x, y, radius, 0, 2 * PI);
   ctx.fill();
  }
  function halo(x, y, radius, stops, opacity) {
   const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
   for (const [at, color] of stops) fill.addColorStop(at, color);
   ctx.globalAlpha = opacity;
   ctx.fillStyle = fill;
   ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  ctx.save();
  try {
   drawSky(ctx, width, height, audio.shaderScale, head.x * spreadX, head.y * spreadY, head.heat);
   ctx.globalCompositeOperation = 'lighter';
   ctx.lineJoin = 'round';
   ctx.lineCap = 'butt';
   filament(0, true);
   filament(2, true);
   filament(3, true);
   for (let i = 6; i >= 0; i--) filament(i, false);
   ctx.lineCap = 'round';
   for (const particle of f.dust) {
    const age = f.time - particle.time;
    if (age >= particle.life) continue;
    const move = age / (1 + age * 1.75);
    const x = cx + particle.x * spreadX + unit * (particle.u + particle.dx * move);
    const y = cy + particle.y * spreadY + unit * (particle.v + particle.dy * move - .006 * age * age);
    const opacity = particle.opacity * ease(age / .032) * powFalloff(age / particle.life);
    const radius = max(.4, particle.radius * unit * (1 - .38 * age));
    if (age < .32) {
     const length = unit * .037 * (1 - age / .32);
     ctx.beginPath();
     ctx.moveTo(x - particle.dx * length, y - particle.dy * length);
     ctx.lineTo(x, y);
     ctx.strokeStyle = particle.tint;
     ctx.globalAlpha = opacity * .72;
     ctx.lineWidth = radius;
     ctx.stroke();
    }
    dot(x, y, radius, particle.tint, opacity);
   }

   for (let i = 5; i < 7; i++) {
    const x = cx + head.x * spreadX + unit * head.points[i * 2];
    const y = cy + head.y * spreadY + unit * head.points[i * 2 + 1];
    const tint = palette[head.tint][i];
    const radius = max(1, unit * .00294 * head.z);
    halo(x, y, radius * 5.7, [[0, tint], [.24, tint + '73'], [1, tint + '00']], head.paired * .49);
    dot(x, y, radius, i === 5 ? '#beeaff' : '#fff0c0', head.paired);
   }
   const x = cx + head.x * spreadX, y = cy + head.y * spreadY;
   const radius = max(1.55, unit * .0065 * head.z);
   const hot = palette[head.tint][0];
   halo(x, y, radius * (12.4 + 4.6 * head.heat),
    [[0, '#fff6d2'], [.08, hot + 'c8'], [.20, hot + '64'], [.43, hot + '22'], [.72, hot + '08'], [1, hot + '00']], .69 + .22 * head.heat);
   halo(x, y, radius * 3.95, [[0, '#ffffeb'], [.27, hot + 'e6'], [1, hot + '00']], .86);

   const angle = Math.atan2(head.ty * spreadY, head.tx * spreadX);
   ctx.translate(x, y);
   // Diffraction stays aligned with the lens through the tightest curves.
   // The cymbal accent tapers off independently of the filament history.
   const glint = f.reduced ? .15 : .26 * head.heat + .81 * f.lift + .14 * f.body[2];
   ctx.save();
   ctx.rotate(-.23 + .09 * sin(f.sky * .39));
   for (let axis = 0; axis < 2; axis++) {
    const reach = radius * (axis ? 5.7 + 5.8 * glint : 9.5 + 9.2 * glint);
    const feather = radius * (.29 + .22 * glint);
    const ray = ctx.createLinearGradient(-reach, 0, reach, 0);
    ray.addColorStop(0, hot + '00');
    ray.addColorStop(.28, hot);
    ray.addColorStop(.5, '#fffbe3');
    ray.addColorStop(.72, hot);
    ray.addColorStop(1, hot + '00');
    ctx.fillStyle = ray;
    ctx.globalAlpha = min(1, .50 + .39 * glint);
    ctx.beginPath();
    ctx.moveTo(-reach, 0);
    ctx.lineTo(0, -feather);
    ctx.lineTo(reach, 0);
    ctx.lineTo(0, feather);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(PI / 2);
   }
   ctx.restore();
   ctx.rotate(angle);
   ctx.globalAlpha = .31 + .39 * head.heat;
   ctx.fillStyle = hot;
   ctx.beginPath();
   ctx.moveTo(radius * -3.3, 0);
   ctx.quadraticCurveTo(radius * -.68, radius * -1.09, radius * 1.40, 0);
   ctx.quadraticCurveTo(radius * -.58, radius * .96, radius * -3.3, 0);
   ctx.fill();
   ctx.globalAlpha = 1;
   ctx.fillStyle = '#fff9e7';
   ctx.beginPath();
   ctx.ellipse(0, 0, radius * 1.07, radius * .72, 0, 0, 2 * PI);
   ctx.fill();
  } finally {
   ctx.restore();
  }
 }
 f.draw = (p, a) => { advance(a); paint(p, a); };
}
s.voos.draw(p, a);
