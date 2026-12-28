const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const window = {};
runInNewContext(readFileSync(join(__dirname, '../antese-xls.js'), 'utf8'), { window, Uint8Array });
const { anteseXls } = window;

function readWorkbook(bytes) {
 const file = Buffer.from(bytes);
 assert.equal(file.subarray(0, 8).toString('hex'), 'd0cf11e0a1b11ae1');
 assert.equal(file.readUInt16LE(26), 3);
 const sectorSize = 2 ** file.readUInt16LE(30);
 const sector = id => file.subarray((id + 1) * sectorSize, (id + 2) * sectorSize);
 const fatCount = file.readUInt32LE(44);
 const fat = Buffer.concat(Array.from({ length: fatCount }, (_, i) => sector(file.readUInt32LE(76 + i * 4))));
 function chain(start) {
  const blocks = new Map();
  for (let current = start; current !== 0xfffffffe; current = fat.readUInt32LE(4 * current)) {
   assert(current < fat.length / 4 && !blocks.has(current), 'valid and acyclic CFB sector chain');
   const block = sector(current);
   assert.equal(block.length, sectorSize);
   blocks.set(current, block);
  }
  return Buffer.concat([...blocks.values()]);
 }
 const directory = chain(file.readUInt32LE(48));
 const child = directory.readUInt32LE(76) * 128;
 const nameBytes = directory.readUInt16LE(child + 64);
 assert.equal(directory.toString('utf16le', child, child + nameBytes - 2), 'Workbook');
 const workbookSize = directory.readUInt32LE(child + 120);
 return {
  stream: chain(directory.readUInt32LE(child + 116)).subarray(0, workbookSize),
  fatCount
 };
}

function records(stream, offset) {
 const items = [];
 for (let position = offset; position + 4 <= stream.length;) {
  const id = stream.readUInt16LE(position);
  const size = stream.readUInt16LE(position + 2);
  assert(size <= 8224 && position + 4 + size <= stream.length);
  const body = stream.subarray(position + 4, position + 4 + size);
  items.push({ id, body });
  if (id === 0x000a) return items;
  position += 4 + size;
 }
 assert.fail('Expected BIFF end of substream');
}

function readSheet(stream) {
 const globals = records(stream, 0);
 assert.equal(globals[0].id, 0x0809);
 assert.equal(globals[0].body.readUInt16LE(0), 0x0600);
 assert.equal(globals[0].body.readUInt16LE(2), 5);
 const sheets = globals.filter(record => record.id === 0x0085);
 assert.equal(sheets.length, 1);
 const sheet = sheets[0].body;
 const name = sheet.toString('utf16le', 8, 8 + 2 * sheet[6]);
 const strings = [];
 const sst = globals.findIndex(record => record.id === 0x00fc);
 let totalStrings, uniqueStrings, continuations = 0;
 for (let i = sst; i === sst || globals[i].id === 0x003c; i++) {
  const { body } = globals[i];
  const first = i === sst;
  if (first) {
   totalStrings = body.readUInt32LE(0);
   uniqueStrings = body.readUInt32LE(4);
  } else continuations++;
  for (let position = first ? 8 : 0; position < body.length;) {
   const length = body.readUInt16LE(position);
   const wide = body[position + 2] & 1;
   const start = position + 3, end = start + length * (wide ? 2 : 1);
   assert(end <= body.length, 'string ends within its BIFF record');
   strings.push(body.toString(wide ? 'utf16le' : 'latin1', start, end));
   position = end;
  }
 }
 assert.equal(strings.length, uniqueStrings);
 const contents = records(stream, sheet.readUInt32LE(0));
 assert.equal(contents[0].id, 0x0809);
 assert.equal(contents[0].body.readUInt16LE(2), 0x10);
 assert(!contents.some(record => record.id === 0x0006), 'no Formula records');
 const dimensions = contents.find(record => record.id === 0x0200).body;
 const rows = Array.from({ length: dimensions.readUInt32LE(4) }, () => Array(dimensions.readUInt16LE(10)).fill(null));
 const fontRecords = globals.filter(record => record.id === 0x0031);
 const formatting = globals.filter(record => record.id === 0x00e0);
 const boldWeights = [];
 for (const { id, body } of contents) {
  if (![0x00fd, 0x0203, 0x0201].includes(id)) continue;
  const row = body.readUInt16LE(0), column = body.readUInt16LE(2);
  rows[row][column] = id === 0x00fd ? strings[body.readUInt32LE(6)] : id === 0x0203 ? body.readDoubleLE(6) : null;
  if (column === 0) boldWeights.push(fontRecords[formatting[body.readUInt16LE(4)].body.readUInt16LE(0)].body.readUInt16LE(6));
 }
 const widths = contents.filter(record => record.id === 0x007d).map(record => record.body.readUInt16LE(4) / 256);
 return { name, rows, totalStrings, uniqueStrings, continuations, boldWeights, widths };
}

test('writes one BIFF8 sheet with a styled header, Unicode text, native numbers, and blank cells', () => {
 const data = [
  ['Métrica', 'Valor', 'Unidade', 'Método'],
  ['中文 🎵', -19.75, null, '=HYPERLINK("https://invalid.example")'],
  ['العربية हिन्दी', 0, '', 'Métrica']
 ];
 const bytes = anteseXls(data);
 assert(bytes instanceof Uint8Array);
 const { stream, fatCount } = readWorkbook(bytes);
 const sheet = readSheet(stream);
 assert.equal(fatCount, 1);
 assert.equal(sheet.name, 'Antese');
 assert.deepEqual(sheet.rows, data);
 assert.deepEqual(sheet.boldWeights, [700, 400, 400]);
 assert(sheet.widths[0] > sheet.widths[1] && sheet.widths[3] > sheet.widths[0]);
 assert.equal(sheet.totalStrings, 9);
 assert.equal(sheet.uniqueStrings, 8);
});

test('round-trips the largest matrix through BIFF continuations and multiple FAT sectors', () => {
 const data = Array.from({ length: 100 }, (_, r) => Array.from({ length: 5 }, (_, c) =>
  '🎵'.repeat(495) + String(r).padStart(3, '0') + ':' + c));
 const { stream, fatCount } = readWorkbook(anteseXls(data));
 const sheet = readSheet(stream);
 assert(fatCount > 1);
 assert(sheet.continuations > 1);
 assert.equal(sheet.uniqueStrings, 500);
 assert.deepEqual(sheet.rows, data);
});

test('handles empty inputs, ragged rows, and numeric zeroes within BIFF8 limits', () => {
 assert.deepEqual(readSheet(readWorkbook(anteseXls([])).stream).rows, []);
 const input = [[], [1.25e75], [null, -0], [Number.MIN_VALUE, 2 ** -1022]];
 assert.deepEqual(readSheet(readWorkbook(anteseXls(input)).stream).rows, [
  [null, null], [1.25e75, null], [null, 0], [0, 2 ** -1022]
 ]);
});

test('rejects matrices outside the supported size and cell types', () => {
 for (const input of [null, [null], Array.from({ length: 101 }, () => []), [[1, 2, 3, 4, 5, 6]], [['a'.repeat(501)]]]) {
  assert.throws(() => anteseXls(input), { name: 'RangeError' });
 }
 for (const value of [true, undefined, Infinity, NaN, {}]) {
  assert.throws(() => anteseXls([[value]]), { name: 'TypeError' });
 }
});
