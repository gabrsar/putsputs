const test=require('node:test'),assert=require('node:assert/strict');
require('../fenolite-circuit.js');
const circuit = global.FenoliteCircuit;
const { encode, drive, detector } = circuit;
test('24 saídas estéreo independentes e ativas em nível baixo',()=>{
 for(let v=0;v<4096;v++){
  assert.equal(drive(v,0),v);
  assert.equal(drive(0,v),v*4096);
  assert.equal(drive(v,4095-v),v+(4095-v)*4096);
 }
 const ports=[];
 assert.equal(drive(4095,4095,ports),0xffffff);assert.deepEqual(ports,[0,0]);
 for(let i=0;i<12;i++){
  assert.equal(drive(1<<i,0,ports),1<<i);
  assert.deepEqual(ports,[0xfff^(1<<i),0xfff]);
  assert.equal(drive(0,1<<i,ports),1<<(i+12));
  assert.deepEqual(ports,[0xfff,0xfff^(1<<i)]);
 }
});
test('Limiar inclusivo e saturação em barra e ponto',()=>{
 for(const [i,x] of [-20,-10,-7,-5,-3,-1,0,1,2,3,4,5].entries()){
  assert.equal(encode(x-.001,false),2**i-1);
  assert.equal(encode(x,false),2**(i+1)-1);
  assert.equal(encode(x,true),2**i);
 }
 for(const db of [-Infinity,NaN,-21])assert.equal(encode(db,false),0);
 assert.equal(encode(20,false),4095);assert.equal(encode(20,true),2048);
});
test('Detector do app, silêncio, L/R e queda após o corte',()=>{
 const read=detector(),o={ledGain:1};
 const frame=(l,r)=>({stereo:{available:true,left:{rms:l},right:{rms:r}}});
 assert.equal(read(frame(.35,0),o,.02),127);
 for(let i=0;i<60;i++)read({},o,1/60);
 assert.equal(read(frame(0,.7),o,.02),4095<<12);
 assert.equal(read({}, {ledTest:1,ledDb:5},0),0xffffff);
 assert.equal(read({}, {ledTest:1,ledDb:-21},0),0);
 assert.equal(detector()({level:.35},o,.02),127|(127<<12));
});
const PAD_RADIUS = 0.88;
const CLEARANCE = 0.32;
const MOUNT_RADIUS = 3.85;
const EPSILON = 1e-6;

function segment(a, b, radius, net) {
 return {
  a, b, radius, net,
  left: Math.min(a[0], b[0]), right: Math.max(a[0], b[0]),
  bottom: Math.min(a[1], b[1]), top: Math.max(a[1], b[1])
 };
}

function distanceToSegment([x, y], [ax, ay], [bx, by]) {
 const dx = bx - ax, dy = by - ay;
 const lengthSquared = dx * dx + dy * dy;
 const projection = lengthSquared ? ((x - ax) * dx + (y - ay) * dy) / lengthSquared : 0;
 const t = Math.max(0, Math.min(1, projection));
 return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
}

function orientation([ax, ay], [bx, by], [cx, cy]) {
 return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function segmentDistance(a, b) {
 if (orientation(a.a, a.b, b.a) * orientation(a.a, a.b, b.b) < 0 &&
     orientation(b.a, b.b, a.a) * orientation(b.a, b.b, a.b) < 0) return 0;
 return Math.min(
  distanceToSegment(a.a, b.a, b.b), distanceToSegment(a.b, b.a, b.b),
  distanceToSegment(b.a, a.a, a.b), distanceToSegment(b.b, a.a, a.b)
 );
}

test('Geometria do cobre de face simples, montagem, continuidade e isolamento', () => {
 const { width, height, holes, traces, pads, jumpers, buses = [] } = circuit;
 assert.ok(Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0);
 assert.equal(holes.length, 4);
 assert.equal(new Set(holes.map(hole => hole.join(','))).size, 4);
 assert.ok(pads.length > 0, 'Placa sem ilhas');
 assert.ok(traces.length > 0, 'Placa sem trilhas');
 assert.ok(jumpers.length > 0, 'Placa sem jumpers');

 function checkPoint(point) {
  assert.equal(point.length, 2);
  assert.ok(point.every(Number.isFinite), JSON.stringify(point));
 }
 for (const hole of holes) {
  checkPoint(hole);
  assert.ok(Math.abs(hole[0]) + MOUNT_RADIUS <= width / 2 + EPSILON);
  assert.ok(Math.abs(hole[1]) + MOUNT_RADIUS <= height / 2 + EPSILON);
 }

 const padIndex = new Map(pads.map((pad, i) => [pad, i]));
 const positions = new Set();
 const shapes = pads.map(({ x, y, net }) => {
  const point = [x, y];
  checkPoint(point);
  const coordinates = point.join(',');
  assert.ok(!positions.has(coordinates), `Furo duplicado em ${coordinates}`);
  positions.add(coordinates);
  return segment(point, point, PAD_RADIUS, net);
 });
 for (const trace of traces) {
  assert.ok(Number.isFinite(trace.width) && trace.width > 0);
  assert.ok(trace.points.length >= 2);
  trace.points.forEach(checkPoint);
  for (let i = 1; i < trace.points.length; i++) {
   const a = trace.points[i - 1], b = trace.points[i];
   const dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
   assert.ok(Math.max(dx, dy) > EPSILON, `Trilha vazia de ${trace.net} em ${a}`);
   assert.ok(dx <= EPSILON || dy <= EPSILON || Math.abs(dx - dy) <= EPSILON,
    `Trilha de ${trace.net} fora dos ângulos de 45° e 90° entre ${a} e ${b}`);
   shapes.push(segment(a, b, trace.width / 2, trace.net));
  }
 }

 const parent = shapes.map((_, i) => i);
 function find(i) {
  while (i !== parent[i]) {
   parent[i] = parent[parent[i]];
   i = parent[i];
  }
  return i;
 }
 function connect(i, j) {
  parent[find(i)] = find(j);
 }

 for (let i = 0; i < shapes.length; i++) {
  const a = shapes[i];
  assert.ok(typeof a.net === 'string' && a.net.length > 0, `Rede ausente no cobre em ${a.a}`);
  assert.ok(a.left - a.radius >= -width / 2 - EPSILON && a.right + a.radius <= width / 2 + EPSILON &&
            a.bottom - a.radius >= -height / 2 - EPSILON && a.top + a.radius <= height / 2 + EPSILON,
   `Cobre de ${a.net} entre ${a.a} e ${a.b} ultrapassa a placa`);
  for (const hole of holes) {
   assert.ok(distanceToSegment(hole, a.a, a.b) - a.radius >= MOUNT_RADIUS - EPSILON,
    `Cobre de ${a.net} entre ${a.a} e ${a.b} invade a montagem em ${hole}`);
  }
  for (let j = 0; j < i; j++) {
   const b = shapes[j];
   const dx = Math.max(0, a.left - b.right, b.left - a.right);
   const dy = Math.max(0, a.bottom - b.top, b.bottom - a.top);
   const maxDistance = a.radius + b.radius + CLEARANCE + EPSILON;
   if (dx > maxDistance || dy > maxDistance) continue;
   const gap = segmentDistance(a, b) - a.radius - b.radius;
   if (gap <= EPSILON) connect(i, j);
   if (a.net !== b.net) {
    assert.ok(gap >= CLEARANCE - EPSILON,
     `Folga de ${gap.toFixed(3)} mm entre ${a.net} (${a.a} → ${a.b}) e ${b.net} (${b.a} → ${b.b})`);
   }
  }
 }
 for (const { net, a, b } of jumpers) {
  assert.ok(padIndex.has(a) && padIndex.has(b) && a !== b, `Terminais do jumper de ${net}`);
  assert.equal(a.net, net);
  assert.equal(b.net, net);
  connect(padIndex.get(a), padIndex.get(b));
 }

 for (const bus of buses) {
  assert.ok(bus.length >= 2 && new Set(bus).size === bus.length, 'Terminais do barramento');
  for (const pad of bus) {
   assert.ok(padIndex.has(pad), 'Terminal do barramento sem furo');
   assert.equal(pad.net, bus[0].net);
   connect(padIndex.get(bus[0]), padIndex.get(pad));
  }
 }

 const physicalToNet = new Map();
 const netToPhysical = new Map();
 for (const [i, { net, a }] of shapes.entries()) {
  const physical = find(i);
  if (physicalToNet.has(physical)) {
   assert.equal(physicalToNet.get(physical), net, `Curto em ${net} no ponto ${a}`);
  }
  if (netToPhysical.has(net)) {
   assert.equal(netToPhysical.get(net), physical, `Rede ${net} aberta no ponto ${a}`);
  }
  physicalToNet.set(physical, net);
  netToPhysical.set(net, physical);
 }
 const rootsWithPads = new Set(pads.map((_, i) => find(i)));
 for (let i = pads.length; i < shapes.length; i++) {
  assert.ok(rootsWithPads.has(find(i)), `Trilha de ${shapes[i].net} sem terminal`);
 }
});

test('Todos os terminais pertencem a componentes passantes e furos da placa', () => {
 const { branches, chips, controllers, ground, jumpers, negative, pads, parts, power } = circuit;
 const footprints = new Set(['resistor', 'diode', '100n', '1u', '10u', '47u', 'header']);
 const references = new Set();
 const terminals = [power, ground, negative];
 for (const part of [...parts, ...chips]) {
  assert.ok(part.ref && !references.has(part.ref), `Referência duplicada: ${part.ref}`);
  references.add(part.ref);
 }
 assert.equal(chips.filter(c => c.model === 'LM339N').length, 6);
 assert.equal(chips.filter(c => c.model === 'LM324N').length, 2);
 assert.equal(chips.length, 8);
 for (const { a, b, middle, kind, value } of parts) {
  assert.ok(footprints.has(kind), kind);
  const pitch = { resistor: 10.16, diode: 7.62, '100n': 5.08, '1u': 2.54, '10u': 2.54, '47u': 3.81 }[kind];
  if (pitch) assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - pitch) < EPSILON, kind);
  if (kind === 'resistor') assert.ok(Number.isFinite(value) && value > 0);
  terminals.push(a, b);
  if (middle) {
   assert.equal(kind, 'header');
   assert.equal(middle.x, (a.x + b.x) / 2);
   assert.ok(Math.abs(middle.y - (a.y + b.y) / 2) < EPSILON);
   terminals.push(middle);
  }
 }
 for (const { pins, ref, s, x, y } of chips) {
  assert.equal(pins.length, 15);
  assert.equal(pins[0], null);
  for (let n = 1; n <= 14; n++) {
   const pin = pins[n];
   assert.ok(Math.abs(pin.x - (x + s * 2.54 * ((n <= 7 ? n - 1 : 14 - n) - 3))) < EPSILON,
    `${ref} pino ${n}: X`);
   assert.ok(Math.abs(pin.y - (y + s * (n <= 7 ? -3.81 : 3.81))) < EPSILON, `${ref} pino ${n}: Y`);
   terminals.push(pin);
  }
 }
 for (const { a, c, id } of branches) {
  assert.ok(Math.abs(Math.hypot(a.x - c.x, a.y - c.y) - 2.54) < EPSILON, `LED ${id + 1}`);
  terminals.push(a, c);
 }
 for (const { input, shield } of controllers) terminals.push(input, shield);
 for (const { a, b } of jumpers) terminals.push(a, b);
 const assigned = new Set(terminals);
 assert.equal(assigned.size, terminals.length, 'Terminais físicos compartilhando o mesmo furo');
 assert.deepEqual(new Set(pads), assigned);
});

test('LM339, escada de referência e diodos de seleção acendem os LEDs corretos em barra e ponto', () => {
 const { branches, controllers, ground, power, refs, scale } = circuit;
 const thresholds = [-20, -10, -7, -5, -3, -1, 0, 1, 2, 3, 4, 5];
 assert.deepEqual(scale, thresholds);
 assert.equal(branches.length, 24);
 assert.equal(controllers.length, 2);
 const comparatorSections = new Map([[1, [6, 7]], [2, [4, 5]], [13, [10, 11]], [14, [8, 9]]]);
 const allOutputs = new Set();

 for (const { comparators, divider, k, mode, parts } of controllers) {
  assert.equal(comparators.length, 3);
  assert.equal(divider.length, 13);
  const resistance = divider.reduce((sum, { value }) => sum + value, 0);
  let circuitNode = ground.net;
  let upstream = 0;
  for (const [i, resistor] of divider.entries()) {
   assert.ok(parts.includes(resistor) && resistor.kind === 'resistor');
   const nodes = [resistor.a.net, resistor.b.net];
   assert.ok(nodes.includes(circuitNode), `Canal ${k}, trecho ${i} da escada`);
   circuitNode = nodes.find(node => node !== circuitNode);
   upstream += resistor.value;
   if (i === 12) {
    assert.equal(circuitNode, power.net);
    break;
   }
   const b = branches[k * 12 + i];
   const neighbors = comparatorSections.get(b.pin);
   assert.ok(neighbors, `Saída inválida no LED ${b.id + 1}`);
   assert.deepEqual([b.minus, b.plus], neighbors);
   assert.ok(comparators.includes(b.chip));
   assert.equal(b.chip.pins[b.plus].net, circuitNode);
   assert.equal(b.chip.pins[b.minus].net, mode.middle.net);
   const voltage = 9 * upstream / resistance;
   assert.ok(Math.abs(voltage - refs[i]) < EPSILON);
   assert.ok(Math.abs(20 * Math.log10(voltage / 2.5) - thresholds[i]) < .05,
    `Limiar de ${voltage.toFixed(3)} V no LED ${b.id + 1}`);
   assert.ok(voltage < 9 - 2, `Faixa de modo comum do LM339 no LED ${b.id + 1}`);
  }
  for (const chip of comparators) {
   assert.equal(chip.pins[3].net, power.net);
   assert.equal(chip.pins[12].net, ground.net);
   assert.ok(parts.includes(chip.bypass) && chip.bypass.kind === '100n');
   assert.equal(chip.bypass.a.net, power.net);
   assert.equal(chip.bypass.b.net, ground.net);
   assert.ok(Math.hypot(chip.bypass.x - chip.x, chip.bypass.y - chip.y) < 15);
  }
  assert.equal(mode.kind, 'header');
  assert.ok(parts.includes(mode));
  assert.ok(new Set([mode.a.net, mode.middle.net, mode.b.net]).size === 3);

  for (let i = 0; i < 12; i++) {
   const id = k * 12 + i;
   const b = branches[id];
   assert.deepEqual([b.id, b.k, b.i, b.threshold], [id, k, i, thresholds[i]]);
   assert.equal(b.color, i < 7 ? 0 : i < 10 ? 1 : 2);
   assert.equal(b.chip.pins[b.pin], b.out);
   assert.equal(b.c.net, b.out.net);
   assert.ok(!allOutputs.has(b.out.net), `Saída duplicada no LED ${id + 1}`);
   allOutputs.add(b.out.net);
   assert.equal(b.a.net, b.r1.net);
   assert.equal(b.r2.net, power.net);
   assert.equal(new Set([b.a.net, b.c.net, power.net]).size, 3);
   assert.ok(parts.some(r => r.kind === 'resistor' && r.a === b.r1 && r.b === b.r2 && r.value === b.ohms));
   const minResistance = b.ohms * .95;
   assert.ok(9.45 ** 2 / minResistance < .25);
   // With dot shunts fitted a sink can carry its LED plus the preceding clamp.
   const ledCurrent = (9.45 - 1.55) / minResistance;
   const clampCurrent = (9.45 - .55) / minResistance;
   assert.ok(ledCurrent + clampCurrent < .004, `Corrente de saída no LED ${id + 1}`);

   if (i === 11) {
    assert.equal(b.clamp, undefined);
    assert.equal(b.link, undefined);
    continue;
   }
   assert.ok(parts.includes(b.clamp) && b.clamp.kind === 'diode');
   assert.ok(parts.includes(b.link) && b.link.kind === 'header');
   assert.equal(b.clamp.a.net, b.a.net);
   assert.equal(b.clamp.b.net, b.link.a.net);
   assert.notEqual(b.link.a.net, b.link.b.net);
   assert.equal(b.link.b.net, branches[id + 1].out.net);
  }
 }
 assert.equal(allOutputs.size, 24);
 assert.notEqual(controllers[0].mode.middle.net, controllers[1].mode.middle.net);
 const ports = [];
 for (const [i, db] of thresholds.entries()) {
  const levels = (1 << (i + 1)) - 1;
  assert.equal(drive(levels, 0, ports, true), 1 << i);
  assert.deepEqual(ports, [0xfff ^ levels, 0xfff]);
  assert.equal(drive(0, levels, ports, true), 1 << (12 + i));
  assert.deepEqual(ports, [0xfff, 0xfff ^ levels]);
  assert.equal(encode(db, true), 1 << i);
 }
});

test('Os dois retificadores e detectores usam as quatro seções do LM324', () => {
 const { controllers, ground, negative, power } = circuit;
 assert.deepEqual([power.net, ground.net, negative.net], ['+9V', 'GND', '-9V']);
 for (const { amp, ch, input, mode, parts, shield } of controllers) {
  const gnd = ground.net;
  assert.equal(input.net, ch);
  assert.equal(shield.net, gnd);
  const [, raw, sum, plusA, vcc, plusB, mix, rect, peak, hold, plusC, vee, avg, feedback, mean] =
   amp.pins.map(pin => pin?.net);
  assert.deepEqual([plusA, vcc, plusB, plusC, vee], [gnd, power.net, gnd, rect, negative.net]);
  assert.equal(mode.a.net, hold);
  assert.equal(mode.b.net, mean);
  assert.equal(new Set([raw, sum, mix, rect, peak, hold, avg, feedback, mean, mode.middle.net]).size, 10);
  function exists(kind, a, b, value) {
   assert.ok(parts.some(p => p.kind === kind && p.a.net === a && p.b.net === b &&
    (value === undefined || value === p.value)), `${ch}: ${kind} de ${a} a ${b}`);
  }
  exists('resistor', ch, sum, 10000);
  exists('diode', raw, sum);
  const steering = parts.find(p => p.kind === 'diode' && p.b.net === raw);
  assert.ok(steering, `${ch}: diodo do retificador de meia onda`);
  const half = steering.a.net;
  exists('resistor', half, sum, 10000);
  exists('resistor', ch, mix, 20000);
  exists('resistor', half, mix, 10000);
  exists('resistor', rect, mix, 20000);
  const charging = parts.find(p => p.kind === 'diode' && p.a.net === peak);
  assert.ok(charging, `${ch}: diodo de carga do detector de pico`);
  exists('resistor', charging.b.net, hold, 1000);
  exists('resistor', hold, gnd, 24000);
  exists('10u', hold, gnd);
  exists('resistor', rect, avg, 30100);
  exists('1u', avg, gnd);
  exists('resistor', feedback, gnd, 10000);
  exists('resistor', mean, feedback, 5620);
  exists('100n', power.net, gnd);
  exists('100n', gnd, negative.net);
 }
 assert.ok(circuit.parts.some(p => p.kind === '47u' && p.a.net === power.net && p.b.net === ground.net));
 assert.ok(circuit.parts.some(p => p.kind === '47u' && p.a.net === ground.net && p.b.net === negative.net));
});

test('Senoide, onda quadrada, ganho na captura e pausa com amostras antigas',()=>{
 const wave=Float32Array.from({length:960},(_,i)=>.35*Math.SQRT2*Math.sin(i*Math.PI/24));
 const square=wave.map((_,i)=>i%2?.35:-.35);
 const stereo=(waveform,gain=1)=>({available:true,left:{waveform,rms:.35*gain},right:{rms:0}});
 for(const [samples,mask] of [[wave,127],[square,15]]){
  const read=detector(),o={ledGain:1};
  const local={stereo:stereo(samples),audioMode:'live'};
  assert.equal(read(local,o,.03),mask);
  assert.equal(detector()({stereo:stereo(samples),stereoInputGain:2,audioMode:'remote'},o,.03),
   detector()({stereo:stereo(samples,2),audioMode:'live'},o,.03));
  for(let i=0;i<80;i++)read(local,{...o,ledMode:1},1/60);
  assert.equal(read(local,{...o,ledMode:1},0),64);
  global.avsPlayer={isPaused:true,sequenceTrack:{}};
  try{
   for(let i=0;i<80;i++)read(local,o,1/60);
   assert.equal(read(local,o,0),0);
  }finally{delete global.avsPlayer}
  assert.equal(read(local,o,.03),mask);
 }
});

test('Cada limiar acende o LED correspondente nos dois canais', () => {
 const levels = [-20, -10, -7, -5, -3, -1, 0, 1, 2, 3, 4, 5];
 const rms = db => .35 * 10 ** (db / 20);
 for (const [i, db] of levels.entries()) {
  for (const [channel, shift] of [['left', 0], ['right', 12]]) {
   const input = { stereo: { available: true, [channel]: { rms: rms(db + .1) } } };
   const read = detector();
   assert.equal(read(input, { ledGain: 1 }, .5), ((1 << (i + 1)) - 1) << shift);
   assert.equal(read(input, { ledGain: 1, ledMode: 1 }, .5), 1 << (i + shift));
  }
 }
});

test('Fenolite preserva a malha ao ultrapassar a capacidade inicial dos dois buffers',()=>{
 const code=require('node:fs').readFileSync(require.resolve('../fenolite.js'),'utf8');
 const build=new Function('window','FenoliteCircuit',code.replace('return {create};','return {hardware};')+
  '\nreturn window.PutsFenolite.hardware();');
 const ref=build({},circuit);
 // Extra solder pads force growth partway through the board. They cannot
 // change the geometry of the final LED array or leak spare capacity to GL.
 const more=build({},{...circuit,pads:circuit.pads.concat(circuit.pads)});
 const extra=ref.solderEnd-ref.solderStart;
 assert.ok(extra>0);
 assert.equal(more.solderEnd-ref.solderEnd,extra);
 assert.equal(more.indices.length-ref.indices.length,extra);
 assert.equal(more.base-ref.base,extra);
 const stride=10,added=(more.vertices.length-ref.vertices.length)/stride;
 assert.ok(Number.isInteger(added)&&added>0);
 assert.deepEqual(more.vertices.subarray(-stride*64),ref.vertices.subarray(-stride*64));
 assert.deepEqual(more.indices.subarray(more.base),ref.indices.subarray(ref.base).map(i=>i+added));
 for(const mesh of [ref,more]){
  assert.ok(mesh.vertices instanceof Float32Array&&mesh.indices instanceof Uint32Array);
  assert.equal(mesh.indices.length%3,0);
  assert.ok(mesh.vertices.every(Number.isFinite));
  const count=mesh.vertices.length/stride;
  assert.ok(mesh.indices.every(i=>i<count));
 }
});

test('Fenolite libera uma preparação cancelada mesmo se a aba suspender os quadros',async()=>{
 const code=require('node:fs').readFileSync(require.resolve('../fenolite.js'),'utf8');
 const doc=new EventTarget(),win={},frames=new Set();
 let current=true,uploads=0,disposed=0;
 const gl=new Proxy({
  getProgramParameter:()=>true,
  getExtension:key=>key==='WEBGL_lose_context'?{loseContext(){disposed++}}:null,
  texImage2D(){uploads++}
 },{get:(target,k)=>target[k]??(()=>{})});
 doc.createElement=()=>({getContext:()=>gl,remove(){}});
 let requested;
 const waiting=new Promise(r=>requested=r);
 const request=fn=>{frames.add(fn);requested();return fn};
 const load=new Function('window','document','FenoliteCircuit','Image','requestAnimationFrame','cancelAnimationFrame',code);
 load(win,doc,circuit,class {decode(){return Promise.resolve()}},request,fn=>frames.delete(fn));
 const view=win.PutsFenolite.create(()=>current);
 const finished=view.ready.then(()=>{if(!current)view.dispose()});
 await waiting;
 current=false;doc.hidden=true;
 doc.dispatchEvent(new Event('visibilitychange'));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(disposed,1);
 assert.equal(frames.size,0);
 assert.equal(uploads,0);
 await finished;
});
