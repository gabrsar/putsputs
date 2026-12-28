// Chrome's MediaRecorder can put zero or just the first fragment's duration in
// moov. Build a progressive MP4 from its sample runs for header-only readers.
// Only metadata enters JS memory. The encoded audio and video stay in Blob slices.
(() => {
 const type = (box, offset = 4) => String.fromCharCode(...new Uint8Array(box.buffer, box.byteOffset + offset, 4));
 const flags = box => box.getUint32(8) & 0xffffff;
 const read = async (blob, start, size) => new DataView(await blob.slice(start, start + size).arrayBuffer());

 function check(valid) {
  if (!valid) throw new Error('Unsupported MediaRecorder MP4 layout');
 }

 function children(box) {
  const parts = [];
  for (let p = 8; p < box.byteLength;) {
   const size = box.getUint32(p);
   check(size >= 8 && p + size <= box.byteLength);
   parts.push(new DataView(box.buffer, box.byteOffset + p, size));
   p += size;
  }
  return parts;
 }
 const child = (box, name) => children(box).find(part => type(part) === name);

 function words(values) {
  const data = new DataView(new ArrayBuffer(values.length * 4));
  values.forEach((value, i) => data.setUint32(i * 4, value));
  return data;
 }

 function box(name, ...parts) {
  const body = new Blob(parts);
  return new Blob([words([body.size + 8]), name, body]);
 }

 // mvhd and mdhd store a timescale here. tkhd stores a track ID instead.
 const field = header => header.getUint8(8) === 1 ? 28 : 20;
 function setDuration(header, ticks) {
  const offset = field(header) + (type(header) === 'tkhd' ? 8 : 4);
  if (header.getUint8(8) === 1) header.setBigUint64(offset, BigInt(ticks));
  else {
   check(ticks <= 0xffffffff);
   header.setUint32(offset, ticks);
  }
 }

 function trackInfo(trak) {
  const tkhd = child(trak, 'tkhd'), mdia = child(trak, 'mdia');
  const mdhd = child(mdia, 'mdhd'), hdlr = child(mdia, 'hdlr'), minf = child(mdia, 'minf');
  const stbl = child(minf, 'stbl'), stsd = child(stbl, 'stsd');
  // Leave other muxers' edits and any pre-existing samples alone.
  check(!child(trak, 'edts') && !child(stbl, 'stsz').getUint32(16) && stsd.getUint32(12) === 1);
  const video = type(hdlr, 16) === 'vide';
  check(video || type(hdlr, 16) === 'soun');
  return {id: tkhd.getUint32(field(tkhd)), scale: mdhd.getUint32(field(mdhd)), video,
   tkhd, mdhd, hdlr, minf, stsd, end: 0, durations: [], sizes: [], sync: [], chunks: [], offsets: []};
 }

 function addRun(track, traf, dataStart, dataSize, payloadOffset) {
  const tfhd = child(traf, 'tfhd'), tfdt = child(traf, 'tfdt'), run = child(traf, 'trun');
  // One moof-relative run with explicit sizes and durations, no composition
  // offsets. The first sample can override the default sync flag.
  check(flags(tfhd) === 0x20020 && (flags(run) & ~4) === 0x301 && children(traf).length === 3);
  const count = run.getUint32(12), offset = run.getInt32(16) - dataStart;
  const defaultFlags = tfhd.getUint32(16), hasFirstFlags = flags(run) & 4;
  let p = hasFirstFlags ? 24 : 20;
  check(count && p + count * 8 === run.byteLength && offset >= 0);
  const start = tfdt.getUint8(8) === 1 ? Number(tfdt.getBigUint64(12)) : tfdt.getUint32(12);
  const {durations, sizes, sync, chunks, offsets} = track;
  // Use the next decode timestamp at fragment boundaries. Accumulating each
  // fragment's rounded last-sample duration would slowly desynchronize A/V.
  if (durations.length) {
   durations[durations.length - 1] += start - track.end;
   check(durations.at(-1) > 0);
  } else check(start === 0);
  track.end = start;
  offsets.push(payloadOffset + offset);
  if (chunks.at(-2) !== count) chunks.push(offsets.length, count, 1);
  let bytes = 0;
  for (let i = 0; i < count; i++, p += 8) {
   const duration = run.getUint32(p), size = run.getUint32(p + 4);
   const sampleFlags = !i && hasFirstFlags ? run.getUint32(20) : defaultFlags;
   if (track.video && !(sampleFlags & 0x10000)) sync.push(sizes.length + 1);
   durations.push(duration);
   sizes.push(size);
   track.end += duration;
   bytes += size;
  }
  check(offset + bytes <= dataSize);
 }

 function sampleTables(track) {
  const {stsd, durations, sizes, sync, chunks} = track;
  const times = [];
  for (const duration of durations) {
   if (times.at(-1) === duration) times[times.length - 2]++;
   else times.push(1, duration);
  }
  return new Blob([stsd,
   box('stts', words([0, times.length / 2]), words(times)),
   ...(track.video ? [box('stss', words([0, sync.length]), words(sync))] : []),
   box('stsc', words([0, chunks.length / 3]), words(chunks)),
   box('stsz', words([0, 0, sizes.length]), words(sizes))]);
 }

 function chunkOffsets(offsets, base, wide) {
  const positions = new DataView(new ArrayBuffer(offsets.length * (wide ? 8 : 4)));
  offsets.forEach((offset, i) => {
   if (wide) positions.setBigUint64(i * 8, BigInt(base + offset));
   else positions.setUint32(i * 4, base + offset);
  });
  return box(wide ? 'co64' : 'stco', words([0, offsets.length]), positions);
 }

 async function finalize(file) {
  const payload = [];
  let ftyp, mvhd, tracks, fragment, payloadSize = 0;
  for (let p = 0; p < file.size;) {
   const header = await read(file, p, 8), size = header.getUint32(0);
   check(size >= 8 && p + size <= file.size);
   switch (type(header)) {
    case 'ftyp': ftyp = file.slice(p, p + size); break;
    case 'moov': {
     if (mvhd) return file;
     const moov = await read(file, p, size);
     if (!child(moov, 'mvex')) return file;
     mvhd = child(moov, 'mvhd');
     tracks = children(moov).filter(part => type(part) === 'trak').map(trackInfo);
     break;
    }
    case 'moof':
     check(!fragment);
     fragment = await read(file, p, size);
     break;
    case 'mdat':
     if (!fragment) return file;
     for (const traf of children(fragment).filter(part => type(part) === 'traf')) {
      const id = child(traf, 'tfhd').getUint32(12);
      addRun(tracks.find(track => track.id === id), traf, fragment.byteLength + 8, size - 8, payloadSize);
     }
     payload.push(file.slice(p + 8, p + size));
     payloadSize += size - 8;
     fragment = null;
     break;
    case 'mfra': break; // Old fragment offsets are no longer needed.
    default: return file;
   }
   p += size;
  }
  check(ftyp && mvhd && !fragment && tracks?.length && payloadSize);
  const scale = mvhd.getUint32(field(mvhd));
  let duration = 0;
  for (const track of tracks) {
   check(scale && track.scale && track.end && (!track.video || track.sync[0] === 1));
   const ticks = Math.ceil(track.end * scale / track.scale);
   setDuration(track.mdhd, track.end);
   setDuration(track.tkhd, ticks);
   track.tables = sampleTables(track);
   duration = Math.max(duration, ticks);
  }
  setDuration(mvhd, duration);
  // Measure the index before writing absolute byte offsets into it.
  function movie(base, wide) {
   return box('moov', mvhd, ...tracks.map(track => {
    const media = children(track.minf).filter(part => type(part) !== 'stbl');
    const stbl = box('stbl', track.tables, chunkOffsets(track.offsets, base, wide));
    const minf = box('minf', ...media, stbl);
    return box('trak', track.tkhd, box('mdia', track.mdhd, track.hdlr, minf));
   }));
  }
  let base = ftyp.size + movie(0, false).size + 8;
  const wide = base + payloadSize > 0xffffffff;
  let data = [words([payloadSize + 8]), 'mdat'];
  if (wide) {
   base = ftyp.size + movie(0, true).size + 16;
   const size = new DataView(new ArrayBuffer(8));
   size.setBigUint64(0, BigInt(payloadSize + 16));
   data = [words([1]), 'mdat', size];
  }
  return new Blob([ftyp, movie(base, wide), ...data, ...payload], {type: file.type});
 }

 window.finalizeRecordingMp4 = finalize;
})();
