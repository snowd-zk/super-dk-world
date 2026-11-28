// 앱 아이콘 생성: 게임 속 DK 도트를 그대로 사용한다.  실행: node tools/make_icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { PAL, DK_HEAD, DK_SMALL_BODY, THEME_SLOTS } = require('../js/sprites.js');

const GRID = 20;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const dk = DK_HEAD.concat(DK_SMALL_BODY.idle);
const [grassHi, grass, grassLo, , dirt] = THEME_SLOTS.grass;

function logicalColor(gx, gy) {
  const sx = gx - 2;
  const sy = gy - 1;
  if (sx >= 0 && sx < 16 && sy >= 0 && sy < 16) {
    const ch = dk[sy][sx];
    if (ch !== '.') return PAL[ch];
  }
  if (gy === 17) return gx % 4 === 1 ? grassHi : grass;
  if (gy === 18) return gx % 3 === 0 ? grassLo : dirt;
  if (gy >= 19) return dirt;
  if (gy < 5) return '#3f9cf5';
  if (gy < 10) return '#5fb4fa';
  return '#86cbfd';
}

function crc32(buf) {
  let c;
  let crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function makePng(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b] = hex(logicalColor(Math.floor((x * GRID) / size), Math.floor((y * GRID) / size)));
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]);
}

const root = path.join(__dirname, '..');
fs.writeFileSync(path.join(root, 'icon-192.png'), makePng(192));
fs.writeFileSync(path.join(root, 'icon-512.png'), makePng(512));

let rects = '';
for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${logicalColor(x, y)}"/>`;
fs.writeFileSync(path.join(root, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GRID} ${GRID}" shape-rendering="crispEdges">${rects}</svg>\n`);
console.log('icons written');
