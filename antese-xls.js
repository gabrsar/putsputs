// Excel 97–2003 (MS-XLS in an MS-CFB v3 container). The first supplied row
// is the header. Cell values are data only, including strings beginning with "=".
(() => {
 const maxRows = 100, maxColumns = 5, maxCharacters = 500;
 const sectorSize = 512, streamCutoff = 4096;
 const freeSector = 0xffffffff, endOfChain = 0xfffffffe, fatSector = 0xfffffffd;
 const cellStyle = 15, headerStyle = 16;
 const columnWidths = [36, 18, 15, 75, 22];

 const u16 = (view, offset, value) => view.setUint16(offset, value, true);
 const u32 = (view, offset, value) => view.setUint32(offset, value, true);
 function writeText(view, offset, text) {
  for (let i = 0; i < text.length; i++) u16(view, offset + 2 * i, text.charCodeAt(i));
 }
 function shortText(view, offset, text) {
  view.setUint8(offset, text.length);
  view.setUint8(offset + 1, 1); // UTF-16LE
  writeText(view, offset + 2, text);
 }

 function workbook(rows) {
  if (!Array.isArray(rows) || rows.length > maxRows) throw new RangeError('Expected up to 100 worksheet rows');
  const stringIds = new Map();
  let stringCount = 0, numColumns = 0;
  for (const row of rows) {
   if (!Array.isArray(row) || row.length > maxColumns) throw new RangeError('Expected up to 5 worksheet columns');
   numColumns = Math.max(numColumns, row.length);
   for (const value of row) {
    if (typeof value === 'string') {
     if (value.length > maxCharacters * 2 || value.length > maxCharacters && [...value].length > maxCharacters)
      throw new RangeError('Expected no more than 500 characters per worksheet cell');
     if (!stringIds.has(value)) stringIds.set(value, stringIds.size);
     stringCount++;
    } else if (value !== null && !Number.isFinite(value)) {
     throw new TypeError('Expected worksheet text, a finite number, or null');
    }
   }
  }

  const records = [];
  let offset = 0;
  function record(type, size) {
   const data = new Uint8Array(4 + size);
   const header = new DataView(data.buffer);
   u16(header, 0, type);
   u16(header, 2, size);
   records.push(data);
   offset += data.length;
   return new DataView(data.buffer, 4);
  }
  function words(type, ...values) {
   const view = record(type, values.length * 2);
   values.forEach((value, index) => u16(view, index * 2, value));
  }
  function bof(type) {
   words(0x0809, 0x0600, type, 0x0dbb, 1997, 0, 0, 6, 0);
  }
  function font(weight) {
   const name = 'Arial', view = record(0x0031, 16 + name.length * 2);
   u16(view, 0, 200); // 10 points in twips
   u16(view, 4, 0x7fff); // automatic color
   u16(view, 6, weight);
   shortText(view, 14, name);
  }
  function format(isStyle, bold = false) {
   const view = record(0x00e0, 20);
   u16(view, 0, Number(bold));
   u16(view, 4, isStyle ? 0xfff5 : 1);
   view.setUint8(6, 0x20); // bottom alignment, general horizontal alignment
   if (bold) view.setUint8(9, 0x08); // use the cell's font
   u16(view, 18, 0x20c0); // automatic foreground and background
  }
  function sharedStrings() {
   const strings = [...stringIds.keys()], buckets = [];
   let start = 0;
   // Start each Continue at a string boundary, so no string needs a second
   // encoding flag when it crosses a BIFF record's 8,224-byte payload limit.
   do {
    let end = start, size = start === 0 ? 8 : 0;
    while (end < strings.length && size + 3 + strings[end].length * 2 <= 8224) {
     size += 3 + strings[end].length * 2;
     end++;
    }
    const base = offset;
    const view = record(start === 0 ? 0x00fc : 0x003c, size);
    let position = 0;
    if (start === 0) {
     u32(view, 0, stringCount);
     u32(view, 4, strings.length);
     position = 8;
    }
    for (let i = start; i < end; i++) {
     const text = strings[i];
     if (i % 8 === 0) buckets.push([base + 4 + position, 4 + position]);
     u16(view, position, text.length);
     view.setUint8(position + 2, 1);
     writeText(view, position + 3, text);
     position += 3 + text.length * 2;
    }
    start = end;
   } while (start < strings.length);
   const index = record(0x00ff, 2 + 8 * buckets.length);
   u16(index, 0, 8);
   buckets.forEach(([absolute, relative], i) => {
    u32(index, 2 + 8 * i, absolute);
    u16(index, 6 + 8 * i, relative);
   });
  }

  bof(0x0005); // workbook globals
  words(0x00e1, 1200); // BIFF8 interface code page
  record(0x00e2, 0);
  const author = record(0x005c, 112);
  new Uint8Array(author.buffer, author.byteOffset, author.byteLength).fill(0x20);
  u16(author, 0, 6);
  author.setUint8(2, 0);
  for (const [i, code] of [...'Antese'].entries()) author.setUint8(3 + i, code.charCodeAt(0));
  words(0x0042, 1200); // Unicode code page
  words(0x0161, 0); // one BIFF stream
  words(0x013d, 1); // worksheet tab ID
  words(0x003d, 0, 0, 0x3fcf, 0x2a4e, 0x0038, 0, 0, 1, 600); // Workbook window
  words(0x0022, 0); // 1900 date system
  words(0x000e, 1); // calculate at full precision
  font(400);
  font(700);
  for (let i = 0; i < cellStyle; i++) format(true);
  format(false);
  format(false, true);
  words(0x0293, 0x8000, 0xff00); // Normal built-in style references XF 0
  const sheetName = 'Antese', sheet = record(0x0085, 8 + 2 * sheetName.length);
  shortText(sheet, 6, sheetName);
  words(0x008c, 55, 55); // country codes
  sharedStrings();
  record(0x000a, 0);

  u32(sheet, 0, offset);
  bof(0x0010); // worksheet
  const rowCount = numColumns ? rows.length : 0;
  const index = record(0x020b, 16 + 4 * Math.ceil(rowCount / 32));
  u32(index, 8, rowCount);
  words(0x000d, 1); // automatic calculation
  words(0x000c, 100); // iteration limit
  words(0x000f, 1); // A1 reference mode
  words(0x0011, 0); // disable iteration
  record(0x0010, 8).setFloat64(0, 0.001, true);
  words(0x005f, 1); // recalculate before saving
  words(0x002a, 0); // omit printed row/column headers
  words(0x002b, 0); // omit printed gridlines
  words(0x0082, 1); // print-grid setting is valid
  words(0x0080, 0, 0, 0, 0); // no outlines
  words(0x0225, 0, 255); // default row height, in twips
  words(0x0081, 0x04c1); // worksheet options
  record(0x0014, 0); // print header
  record(0x0015, 0); // print footer
  words(0x0083, 0); // print horizontal centering
  words(0x0084, 0); // print vertical centering
  const setup = record(0x00a1, 34);
  [9, 100, 1, 1, 1, 0x0080, 300, 300].forEach((value, i) => u16(setup, i * 2, value));
  setup.setFloat64(16, 0.3, true);
  setup.setFloat64(24, 0.3, true);
  u16(setup, 32, 1);
  u32(index, 12, offset);
  words(0x0055, 8); // default column width
  columnWidths.slice(0, Math.max(numColumns, 4)).forEach((width, column) => {
   words(0x007d, column, column, width * 256, cellStyle, 0x0002, 0);
  });
  const dimensions = record(0x0200, 14);
  u32(dimensions, 4, rowCount);
  u16(dimensions, 10, numColumns);
  for (let start = 0; start < rowCount; start += 32) {
   const end = Math.min(rowCount, start + 32), firstRow = offset;
   for (let row = start; row < end; row++) {
    words(0x0208, row, 0, numColumns, 255, 0, 0, 0x0100, cellStyle);
   }
   let previous = firstRow + 20; // end of the first Row record
   const rowOffsets = [];
   for (let row = start; row < end; row++) {
    rowOffsets.push(offset - previous);
    previous = offset;
    for (let column = 0; column < numColumns; column++) {
     const value = rows[row][column] ?? null;
     let cell;
     if (typeof value === 'string') {
      cell = record(0x00fd, 10); // LabelSst, never a formula
      u32(cell, 6, stringIds.get(value));
     } else if (value === null) {
      cell = record(0x0201, 6); // Blank
     } else {
      cell = record(0x0203, 14); // Number
      // BIFF8 Xnum excludes both subnormals and negative zero.
      cell.setFloat64(6, Math.abs(value) < 2 ** -1022 ? 0 : value, true);
     }
     u16(cell, 0, row);
     u16(cell, 2, column);
     u16(cell, 4, row === 0 ? headerStyle : cellStyle);
    }
   }
   u32(index, 16 + 4 * (start / 32), offset);
   const dbCellOffset = offset - firstRow;
   const dbCell = record(0x00d7, 4 + rowOffsets.length * 2);
   u32(dbCell, 0, dbCellOffset);
   rowOffsets.forEach((distance, i) => u16(dbCell, 4 + 2 * i, distance));
  }
  words(0x023e, 0x02b6, 0, 0, 0x0040, 0, 0, 0, 0, 0); // worksheet window
  record(0x000a, 0);

  return { records, length: offset };
 }

 function compoundFile({ records, length }) {
  // Pad small workbooks to use regular sectors instead of the mini stream.
  const workbookSize = Math.max(length, streamCutoff);
  const directorySector = Math.ceil(workbookSize / sectorSize);
  const firstFatSector = directorySector + 1;
  const fatCount = Math.ceil(firstFatSector / (sectorSize / 4 - 1));
  const file = new Uint8Array(sectorSize * (1 + firstFatSector + fatCount));
  const view = new DataView(file.buffer);
  file.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  u16(view, 24, 0x003e); // CFB minor version
  u16(view, 26, 3);
  u16(view, 28, 0xfffe); // little endian
  u16(view, 30, 9); // 512-byte sectors
  u16(view, 32, 6); // 64-byte mini sectors
  u32(view, 44, fatCount);
  u32(view, 48, directorySector);
  u32(view, 56, streamCutoff);
  u32(view, 60, endOfChain); // no mini FAT
  u32(view, 68, endOfChain); // all FAT sectors fit in the header's DIFAT
  for (let i = 0; i < 109; i++) u32(view, 76 + i * 4, i < fatCount ? firstFatSector + i : freeSector);

  let position = sectorSize;
  for (const block of records) {
   file.set(block, position);
   position += block.length;
  }
  const directory = (1 + directorySector) * sectorSize;
  function entry(index, name, type, child, start, size) {
   const offset = directory + index * 128;
   writeText(view, offset, name);
   u16(view, offset + 64, 2 * (name.length + 1)); // UTF-16 terminator included
   view.setUint8(offset + 66, type);
   view.setUint8(offset + 67, 1); // black tree node
   u32(view, offset + 68, freeSector);
   u32(view, offset + 72, freeSector);
   u32(view, offset + 76, child);
   u32(view, offset + 116, start);
   u32(view, offset + 120, size);
  }
  entry(0, 'Root Entry', 5, 1, endOfChain, 0);
  entry(1, 'Workbook', 2, freeSector, 0, workbookSize);
  for (const i of [2, 3]) {
   const offset = directory + i * 128;
   for (const field of [68, 72, 76]) u32(view, offset + field, freeSector);
  }

  const fatOffset = (1 + firstFatSector) * sectorSize;
  file.fill(0xff, fatOffset);
  for (let i = 0; i < directorySector - 1; i++) u32(view, fatOffset + i * 4, i + 1);
  u32(view, fatOffset + (directorySector - 1) * 4, endOfChain);
  u32(view, fatOffset + directorySector * 4, endOfChain);
  for (let i = 0; i < fatCount; i++) u32(view, fatOffset + (firstFatSector + i) * 4, fatSector);
  return file;
 }

 window.anteseXls = rows => compoundFile(workbook(rows));
})();
