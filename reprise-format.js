(() => {
  'use strict';

  const FLAC = 0x664c6143;
  const RIFF = 0x52494646;
  const WAVE = 0x57415645;
  const FMT = 0x666d7420;
  const DATA = 0x64617461;

  function uint24(view, offset) {
    return (view.getUint8(offset) << 16) | view.getUint16(offset + 1);
  }

  function readFlac(view) {
    const bytes = view.byteLength;
    if (bytes < 42 || (view.getUint8(4) & 0x7f) !== 0 || uint24(view, 5) !== 34) return;

    const minBlock = view.getUint16(8);
    const maxBlock = view.getUint16(10);
    const minFrame = uint24(view, 12);
    const maxFrame = uint24(view, 15);
    const packed = view.getUint32(18);
    const rate = packed >>> 12;
    const channels = ((packed >>> 9) & 7) + 1;
    const bits = ((packed >>> 4) & 31) + 1;
    // The low nibble extends the frame count to 36 bits.
    const frames = (packed & 15) * (2 ** 32) + view.getUint32(22);
    if (!rate || bits < 4 || minBlock < 16 || maxBlock < minBlock) return;
    if (minFrame && maxFrame && minFrame > maxFrame) return;

    let header = view.getUint8(4);
    let offset = 42;
    while (!(header & 0x80)) {
      if (offset + 4 > bytes) return;
      header = view.getUint8(offset);
      const type = header & 0x7f;
      if (!type || type === 127) return;
      offset += 4 + uint24(view, offset + 1);
      if (offset > bytes) return;
    }

    return { format: 'FLAC', rate, bits, channels, frames: frames || null, bytes };
  }

  function readWaveFormat(view, offset, size) {
    if (size < 16 || size === 17) return;
    const uint16 = relative => view.getUint16(offset + relative, true);
    let codec = uint16(0);
    const channels = uint16(2);
    const rate = view.getUint32(offset + 4, true);
    const byteRate = view.getUint32(offset + 8, true);
    const block = uint16(12);
    const containerBits = uint16(14);
    const extensionSize = size >= 18 ? uint16(16) : 0;
    if (size >= 18 && extensionSize > size - 18) return;

    let bits = containerBits;
    if (codec === 0xfffe) {
      if (extensionSize < 22 || containerBits % 8) return;
      // The PCM and IEEE float subtype GUIDs differ only in this first field.
      if (view.getUint32(offset + 28) !== 0x00001000 ||
          view.getUint32(offset + 32) !== 0x800000aa ||
          view.getUint32(offset + 36) !== 0x00389b71) return;
      codec = view.getUint32(offset + 24, true);
      bits = uint16(18);
    }

    if (codec !== 1 && codec !== 3) return;
    if (!channels || !rate || !bits || bits > containerBits) return;
    if (codec === 1 && containerBits > 32) return;
    if (codec === 3 && (bits !== containerBits || (bits !== 32 && bits !== 64))) return;
    if (block !== channels * Math.ceil(containerBits / 8) || byteRate !== rate * block) return;
    return { rate, bits, channels, block };
  }

  function readWave(view) {
    const bytes = view.byteLength;
    if (bytes < 12 || view.getUint32(8) !== WAVE) return;
    const end = 8 + view.getUint32(4, true);
    if (end < 12 || end > bytes) return;

    let wave;
    let frames;
    for (let offset = 12; offset < end;) {
      if (offset + 8 > end) return;
      const id = view.getUint32(offset);
      const size = view.getUint32(offset + 4, true);
      const start = offset + 8;
      offset = start + size + (size % 2);
      if (offset > end) return;
      if (id === FMT) {
        if (wave) return;
        wave = readWaveFormat(view, start, size);
        if (!wave) return;
      } else if (id === DATA) {
        if (!wave || frames !== undefined || size % wave.block) return;
        frames = size / wave.block;
      }
    }

    if (frames === undefined) return;
    const { rate, bits, channels } = wave;
    return { format: 'WAV', rate, bits, channels, frames, bytes };
  }

  function read(buffer) {
    let view;
    try {
      view = new DataView(buffer);
    } catch {
      return { bytes: 0 };
    }

    const bytes = view.byteLength;
    const signature = bytes >= 4 ? view.getUint32(0) : 0;
    if (signature === FLAC) return readFlac(view) ?? { bytes };
    if (signature === RIFF) return readWave(view) ?? { bytes };
    return { bytes };
  }

  globalThis.RepriseFormat = { read };
})();
