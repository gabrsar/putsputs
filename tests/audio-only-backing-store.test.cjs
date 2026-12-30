const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const project = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(project, file), 'utf8');
const hostSource = read('shader-host.js');
const app = read('app.js');
const resizeSource = app.slice(app.indexOf('function resizeStage(){'), app.indexOf('// The analyser owns'));

function createHost() {
  let width = 300;
  let height = 150;
  let writes = 0;
  let snapshots = 0;
  const context = {
    save() {}, restore() {}, setTransform() {}, drawImage() {}
  };
  const canvas = {
    style: {},
    get width() { return width; },
    get height() { return height; },
    set width(pixels) { width = pixels; writes++; },
    set height(pixels) { height = pixels; writes++; },
    getContext() { return context; }
  };
  const stage = { append() {}, clientWidth: 3840, clientHeight: 2160 };
  const env = {
    document: {
      createElement() { snapshots++; return { getContext: () => context }; }
    },
    StageColor: { canvas2D: () => canvas },
    performance,
    $: () => stage,
    window: { avsPlayer: { visualPaused: true } },
    renderQuality: { reset() {} },
    renderMode: { audioOnly: false }
  };
  vm.runInNewContext(hostSource + resizeSource, env);
  const host = env.sketch = env.createShaderHost(stage);
  host.createCanvas(stage.clientWidth, stage.clientHeight);
  host.pixelDensity(2);
  return { host, stage, canvas, env, writes: () => writes, snapshots: () => snapshots };
}

test('Só áudio keeps the stage size without backing-store writes on resize', () => {
  const { host, stage, canvas, env, writes, snapshots } = createHost();
  assert.deepEqual([canvas.width, canvas.height], [7680, 4320]);
  host.setStaticMode(true);
  env.renderMode.audioOnly = true;
  assert.deepEqual([canvas.width, canvas.height], [1, 1]);
  assert.deepEqual([host.width, host.height], [3840, 2160]);

  const beforeResize = writes();
  stage.clientWidth = 2560;
  stage.clientHeight = 1440;
  env.resizeStage();
  host.setStaticMode(true);
  assert.equal(writes(), beforeResize);
  assert.equal(snapshots(), 0);
  assert.deepEqual([host.width, host.height], [2560, 1440]);
  assert.deepEqual([canvas.width, canvas.height], [1, 1]);

  env.renderMode.audioOnly = false;
  host.setStaticMode(false);
  assert.deepEqual([canvas.width, canvas.height], [5120, 2880]);
  assert.deepEqual([canvas.style.width, canvas.style.height], ['2560px', '1440px']);

  stage.clientWidth = 1024;
  env.resizeStage();
  assert.equal(snapshots(), 1);
  assert.deepEqual([canvas.width, canvas.height], [2048, 2880]);
});

test('an outgoing static host can release its logical size without reallocating the stage', () => {
  const { host, canvas, writes } = createHost();
  host.setStaticMode(true);
  const beforeRelease = writes();
  host.resizeCanvas(1, 1);
  host.pixelDensity(1);
  assert.equal(writes(), beforeRelease);
  host.setStaticMode(false);
  assert.deepEqual([canvas.width, canvas.height], [1, 1]);
});
