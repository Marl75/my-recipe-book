// Fabrique les icônes PNG de My Recipe Book (assiette sauge vue de dessus sur fond terre cuite), sans dépendance.
// Usage : node tools/make-icons.mjs   (écrit icon-32.png, icon-180.png, icon-192.png, icon-512.png, icon-maskable-512.png)
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const RED = [181, 85, 58], PLATE = [233, 238, 229], FOOD = [242, 192, 120], HERB = [95, 132, 89];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, px) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// scale : taille de l'assiette par rapport à l'icône (plus petite pour l'icône « maskable », rognée en cercle)
function draw(size, scale, rounded) {
  const px = Buffer.alloc(size * size * 4);
  const SS = 4; // suréchantillonnage pour des bords lisses
  const c = size / 2;
  const rPlate = size * 0.36 * scale, rFood = size * 0.25 * scale;
  const herb = { x: c + size * 0.12 * scale, y: c - size * 0.1 * scale, r: size * 0.07 * scale };
  const corner = rounded ? size * 0.22 : 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let acc = [0, 0, 0, 0];
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const X = x + (sx + 0.5) / SS, Y = y + (sy + 0.5) / SS;
      // fond carré aux coins arrondis
      const dx = Math.max(corner - X, X - (size - corner), 0), dy = Math.max(corner - Y, Y - (size - corner), 0);
      if (corner && dx * dx + dy * dy > corner * corner) continue;
      const d = Math.hypot(X - c, Y - c);
      let col = RED;
      if (d < rPlate) col = PLATE;
      if (d < rFood) col = FOOD;
      if (Math.hypot(X - herb.x, Y - herb.y) < herb.r && d < rFood) col = HERB;
      acc[0] += col[0]; acc[1] += col[1]; acc[2] += col[2]; acc[3] += 255;
    }
    const n = SS * SS, i = (y * size + x) * 4;
    const a = acc[3] / n;
    px[i] = a ? acc[0] / (acc[3] / 255) : 0; px[i + 1] = a ? acc[1] / (acc[3] / 255) : 0; px[i + 2] = a ? acc[2] / (acc[3] / 255) : 0; px[i + 3] = a;
  }
  return png(size, px);
}

writeFileSync('icon-32.png', draw(32, 1.15, true));
writeFileSync('icon-180.png', draw(180, 1, false)); // iOS arrondit lui-même les coins
writeFileSync('icon-192.png', draw(192, 1, true));
writeFileSync('icon-512.png', draw(512, 1, true));
writeFileSync('icon-maskable-512.png', draw(512, 0.78, false));
console.log('icônes écrites');
