const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

require('../reprise-format.js');
const { read } = globalThis.RepriseFormat;

function inspect(buffer) {
  return read(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
}

function streamInfo(frames, isLast = true) {
  const buffer = Buffer.alloc(42);
  buffer.write('fLaC');
  buffer[4] = isLast ? 0x80 : 0;
  buffer[7] = 34;
  buffer.writeUInt16BE(4096, 8);
  buffer.writeUInt16BE(4096, 10);
  const rate = 192000n;
  const channelsMinusOne = 7n;
  const bitsMinusOne = 31n;
  const packed = (rate << 44n) | (channelsMinusOne << 41n) | (bitsMinusOne << 36n) | frames;
  buffer.writeBigUInt64BE(packed, 18);
  return buffer;
}

function chunk(id, payload) {
  const buffer = Buffer.alloc(8 + payload.length + (payload.length % 2));
  buffer.write(id);
  buffer.writeUInt32LE(payload.length, 4);
  payload.copy(buffer, 8);
  return buffer;
}

function wave(...chunks) {
  const payload = Buffer.concat([Buffer.from('WAVE'), ...chunks]);
  const buffer = Buffer.alloc(8 + payload.length);
  buffer.write('RIFF');
  buffer.writeUInt32LE(payload.length, 4);
  payload.copy(buffer, 8);
  return buffer;
}

function waveFormat({ codec = 1, channels = 2, rate = 48000, containerBits = 24, validBits }) {
  const extensible = validBits !== undefined;
  const payload = Buffer.alloc(extensible ? 40 : 16);
  const block = channels * Math.ceil(containerBits / 8);
  payload.writeUInt16LE(extensible ? 0xfffe : codec, 0);
  payload.writeUInt16LE(channels, 2);
  payload.writeUInt32LE(rate, 4);
  payload.writeUInt32LE(rate * block, 8);
  payload.writeUInt16LE(block, 12);
  payload.writeUInt16LE(containerBits, 14);
  if (extensible) {
    payload.writeUInt16LE(22, 16);
    payload.writeUInt16LE(validBits, 18);
    payload.writeUInt32LE(codec, 24);
    Buffer.from('00001000800000aa00389b71', 'hex').copy(payload, 28);
  }
  return chunk('fmt ', payload);
}

test('reads the source properties of the bundled Pulso FLAC', () => {
  const pulso = fs.readFileSync(path.join(__dirname, '../assets/audio/pulso-v11.flac'));
  assert.deepEqual(inspect(pulso), {
    format: 'FLAC', rate: 44100, bits: 24, channels: 2, frames: 3360000, bytes: pulso.length
  });
});

test('reads large FLAC frame counts and reports unspecified counts as null', () => {
  const frames = (1n << 36n) - 1n;
  assert.deepEqual(inspect(streamInfo(frames)), {
    format: 'FLAC', rate: 192000, bits: 32, channels: 8, frames: Number(frames), bytes: 42
  });
  assert.equal(inspect(streamInfo(0n)).frames, null);
});

test('rejects truncated FLAC metadata, duplicate STREAMINFO and invalid sample fields', () => {
  const header = streamInfo(10n, false);
  const padding = Buffer.from([0x81, 0, 0, 2, 0, 0]);
  const file = Buffer.concat([header, padding]);
  assert.equal(inspect(file).frames, 10);
  for (let length = 0; length < file.length; length++) {
    assert.deepEqual(inspect(file.subarray(0, length)), { bytes: length });
  }
  file[42] = 0x80;
  assert.deepEqual(inspect(file), { bytes: file.length });
  const malformed = streamInfo(10n);
  malformed.writeUInt16BE(0, 8);
  assert.deepEqual(inspect(malformed), { bytes: malformed.length });
});

test('reads WAV PCM frames and skips padded ancillary chunks', () => {
  const file = wave(
    chunk('JUNK', Buffer.alloc(3)),
    waveFormat({ channels: 1, rate: 44100, containerBits: 8 }),
    chunk('data', Buffer.alloc(5)),
    chunk('LIST', Buffer.alloc(4))
  );
  assert.deepEqual(inspect(file), {
    format: 'WAV', rate: 44100, bits: 8, channels: 1, frames: 5, bytes: file.length
  });
});

test('uses valid PCM bits and container alignment in WAV extensible', () => {
  const file = wave(
    waveFormat({ channels: 4, containerBits: 32, validBits: 24 }),
    chunk('data', Buffer.alloc(10 * 4 * 4))
  );
  assert.deepEqual(inspect(file), {
    format: 'WAV', rate: 48000, bits: 24, channels: 4, frames: 10, bytes: file.length
  });
});

test('supports direct and extensible IEEE float WAV, and empty data', () => {
  for (const [bits, validBits] of [[32, undefined], [64, 64]]) {
    const file = wave(
      waveFormat({ codec: 3, channels: 2, containerBits: bits, validBits }),
      chunk('data', Buffer.alloc(7 * 2 * bits / 8))
    );
    assert.deepEqual(inspect(file), {
      format: 'WAV', rate: 48000, bits, channels: 2, frames: 7, bytes: file.length
    });
  }
  assert.equal(inspect(wave(waveFormat({}), chunk('data', Buffer.alloc(0)))).frames, 0);
});

test('falls back to byte count for unsupported codecs and inconsistent WAV structure', () => {
  const format = waveFormat({});
  const data = chunk('data', Buffer.alloc(12));
  const valid = wave(format, data);
  for (let length = 0; length < valid.length; length++) {
    assert.deepEqual(inspect(valid.subarray(0, length)), { bytes: length });
  }
  const invalid = [
    wave(data),
    wave(format),
    wave(format, chunk('data', Buffer.alloc(11))),
    wave(waveFormat({ codec: 6 }), data),
    wave(waveFormat({ codec: 3, containerBits: 24 }), data),
    wave(waveFormat({ codec: 6, validBits: 24 }), data),
    wave(format, data, data)
  ];
  const wrongSize = Buffer.from(valid);
  wrongSize.writeUInt32LE(0xffffffff, 40);
  invalid.push(wrongSize);
  for (const file of invalid) assert.deepEqual(inspect(file), { bytes: file.length });
  assert.deepEqual(inspect(Buffer.from('OggS')), { bytes: 4 });
});
