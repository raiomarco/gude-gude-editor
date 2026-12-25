// PNG de 8 bits (RGB ou RGBA, sem entrelaçar) -> pixels e comparação.
import { inflateSync, deflateSync } from "node:zlib";

export function pixels(png) {
  let i = 8, w, h, n;
  const idat = [];
  while (i < png.length) {
    const t = png.readUInt32BE(i);
    const k = png.toString("latin1", i + 4, i + 8);
    const d = png.subarray(i + 8, i + 8 + t);
    if (k === "IHDR") {
      w = d.readUInt32BE(0);
      h = d.readUInt32BE(4);
      n = d[9] === 6 ? 4 : 3;
    }
    if (k === "IDAT") idat.push(d);
    i += 12 + t;
  }
  const z = inflateSync(Buffer.concat(idat));
  const L = w * n;
  const s = Buffer.alloc(L * h);
  for (let y = 0; y < h; y++) {
    const f = z[y * (L + 1)];
    for (let x = 0; x < L; x++) {
      const a = x >= n ? s[y * L + x - n] : 0;
      const b = y ? s[(y - 1) * L + x] : 0;
      const c = x >= n && y ? s[(y - 1) * L + x - n] : 0;
      const p = a + b - c;
      const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      s[y * L + x] =
        z[y * (L + 1) + 1 + x] +
        (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
    }
  }
  return { w, h, n, s };
}

export function diferenca(p, q) {
  const a = pixels(p), b = pixels(q);
  if (a.w !== b.w || a.h !== b.h) return { n: -1, total: a.w * a.h, taxa: 1 };
  const total = a.w * a.h;
  let n = 0, maior = 0, soma = 0, x1 = 1e9, y1 = 1e9, x2 = -1, y2 = -1;
  for (let i = 0; i < total; i++) {
    let dif = 0;
    for (let k = 0; k < 3; k++) {
      const d = Math.abs(a.s[i * a.n + k] - b.s[i * b.n + k]);
      if (d > dif) dif = d;
    }
    if (dif > 0) {
      n++;
      soma += dif;
      if (dif > maior) maior = dif;
      const x = i % a.w, y = (i / a.w) | 0;
      if (x < x1) x1 = x;
      if (x > x2) x2 = x;
      if (y < y1) y1 = y;
      if (y > y2) y2 = y;
    }
  }
  return {
    n,
    total,
    taxa: Number((n / total).toFixed(6)),
    maior,
    mediaDif: n ? Number((soma / n).toFixed(2)) : 0,
    caixa: n ? [x1, y1, x2, y2] : null,
  };
}

// CRC32 para escrever PNG de diferença apenas quando houver divergência real
const CRC_TAB = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TAB[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TAB[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tb = Buffer.from(type, "latin1");
  const body = Buffer.concat([tb, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

export function gerarDiffPng(p, q) {
  const a = pixels(p), b = pixels(q);
  if (a.w !== b.w || a.h !== b.h) return null;
  const w = a.w, h = a.h;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const dr = Math.abs(a.s[idx * a.n] - b.s[idx * b.n]);
      const dg = Math.abs(a.s[idx * a.n + 1] - b.s[idx * b.n + 1]);
      const db = Math.abs(a.s[idx * a.n + 2] - b.s[idx * b.n + 2]);
      const out = row + 1 + x * 3;
      if (dr || dg || db) {
        const amp = Math.min(255, Math.max(dr, dg, db) * 8 + 96);
        raw[out] = 255;
        raw[out + 1] = 255 - amp;
        raw[out + 2] = 0;
      } else {
        raw[out] = a.s[idx * a.n] >> 2;
        raw[out + 1] = a.s[idx * a.n + 1] >> 2;
        raw[out + 2] = a.s[idx * a.n + 2] >> 2;
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
