const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function bench(fail) {
  const api = {}, tasks = new Map(), nodes = [];
  let loads = 0, connections = 0, serial = 0;
  const ctx = Object.assign(new EventTarget(), { state: 'running', sampleRate: 48000,
    audioWorklet: { async addModule() { if (++loads <= fail) throw Error('worklet not ready'); } } });
  ctx.createGain = () => ({connect() {}, disconnect() {}});
  const input = { connect(node) { if (node.port) connections++; }, disconnect(node) { if (node.port) connections--; } };
  class Node {
    constructor() {
      nodes.push(this);
      this.port = { postMessage() {}, close() { this.closed = true; } };
    }
  }
  const doc = { currentScript: { src: 'http://localhost:7777/antese-pcm.js' } };
  const init = new Function('window', 'document', 'AudioWorkletNode', 'setTimeout', 'clearTimeout',
    fs.readFileSync(require.resolve('../antese-pcm.js'), 'utf8'));
  init(api, doc, Node, fn => { tasks.set(++serial, fn); return serial; }, id => tasks.delete(id));
  const tap = api.AntesePCM;
  tap.setLocal(ctx, input);
  return { tap, ctx, nodes, tasks, get loads() { return loads; }, get active() { return connections; },
    async retry() {
      const [id, fn] = tasks.entries().next().value;
      tasks.delete(id); fn(); await tick();
    } };
}

const tick = () => new Promise(resolve => setImmediate(resolve));

test('no PCM processor outside Antese, one tap for two subscribers and no orphan on exit', async () => {
  const b = bench(0);
  assert.equal(b.loads, 0);
  const off1 = b.tap.subscribe(() => {}), off2 = b.tap.subscribe(() => {});
  await tick();
  assert.equal(b.active, 1);
  off1(); off1();
  assert.equal(b.active, 1);
  off2();
  assert.equal(b.active, 0);
  assert.ok(b.nodes[0].port.closed);
  assert.equal(b.nodes[0].port.onmessage, null);
  assert.equal(b.tasks.size, 0);
});

test('a transient PCM module failure can recover, and a failed processor cannot outlive its reader', async () => {
  const b = bench(1);
  const off = b.tap.subscribe(() => {});
  await tick();
  assert.equal(b.tap.status.state, 'unavailable');
  await b.retry();
  assert.equal(b.active, 1);
  b.nodes[0].port.onmessage({data: { frame: 500, samples: new Float32Array(1024) }});
  assert.equal(b.tap.status.state, 'live');
  b.nodes[0].onprocessorerror();
  assert.equal(b.active, 0);
  assert.equal(b.tasks.size, 1);
  off();
  assert.equal(b.tasks.size, 0);
});

test('a persistent worklet failure stops retrying after two retries', async () => {
  const b = bench(Infinity);
  const off = b.tap.subscribe(() => {});
  await tick();
  await b.retry();
  await b.retry();
  assert.equal(b.tasks.size, 0);
  assert.equal(b.loads, 3);
  assert.equal(b.tap.status.state, 'unavailable');
  off();
});

test('PCM packets contain only one channel layout and one uninterrupted run', () => {
  const packets = [];
  class Worklet {
    constructor() {
      this.port = {postMessage(chunk, buffers) { packets.push(structuredClone(chunk, {transfer: buffers})); }};
    }
  }
  const code = fs.readFileSync(require.resolve('../antese-pcm-worklet.js'), 'utf8');
  let node;
  const scope = {currentFrame: 0, AudioWorkletProcessor: Worklet,
    registerProcessor(_, Processor) { node = new Processor(); }};
  vm.runInNewContext(code, scope);
  function send(layout, size) {
    const channels = layout.map(value => new Float32Array(size).fill(value));
    const mono = new Float32Array(size).fill(.125);
    node.process([channels, [mono]]);
    scope.currentFrame += size;
  }
  send([1, .5], 512);
  send([.8], 1024);
  assert.equal(packets[0].frame, 512);
  assert.deepEqual(Object.keys(packets[0]).sort(), ['frame', 'samples']);
  send([1, .5], 512);
  scope.currentFrame += 128;
  send([.6, -.4], 1024);
  assert.equal(packets[1].frame, 2176);
  assert.ok(packets[1].left.every(n => n === Math.fround(.6)));
  assert.ok(packets[1].right.every(n => n === Math.fround(-.4)));
  assert.ok(packets[1].samples.every(n => n === .125));
  send([1, 2, 3, 4], 1024);
  assert.deepEqual(Object.keys(packets[2]).sort(), ['frame', 'samples']);
});
