// Decodificação PNG 8-bit RGB/RGBA (sem entrelaçar) e métricas de diferença entre dois quadros.
import { inflateSync } from "node:zlib";

export function pixels(png) {
  let i = 8, w = 0, h = 0, n = 0;
  const idat = [];
  while (i < png.length) {
    const t = png.readUInt32BE(i);
    const k = png.toString("latin1", i + 4, i + 8);
    const d = png.subarray(i + 8, i + 8 + t);
    if (k === "IHDR") {
      w = d.readUInt32BE(0);
      h = d.readUInt32BE(4);
      n = d[9] === 6 ? 4 : 3;
    } else if (k === "IDAT") {
      idat.push(d);
    }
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
      s[y * L + x] = (z[y * (L + 1) + 1 + x] + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
    }
  }
  return { w, h, n, s };
}

export function diferencaPixels(a, b) {
  if (a.w !== b.w || a.h !== b.h) return { n: -1, maior: -1, soma: -1, caixa: null };
  let n = 0, maior = 0, soma = 0;
  let x1 = 1e9, y1 = 1e9, x2 = -1, y2 = -1;
  const total = a.w * a.h;
  const as = a.s, bs = b.s, an = a.n, bn = b.n;
  for (let i = 0; i < total; i++) {
    const ia = i * an, ib = i * bn;
    const dr = Math.abs(as[ia] - bs[ib]);
    const dg = Math.abs(as[ia + 1] - bs[ib + 1]);
    const db = Math.abs(as[ia + 2] - bs[ib + 2]);
    if (dr || dg || db) {
      n++;
      const m = dr > dg ? (dr > db ? dr : db) : (dg > db ? dg : db);
      if (m > maior) maior = m;
      soma += dr + dg + db;
      const x = i % a.w;
      const y = (i / a.w) | 0;
      if (x < x1) x1 = x;
      if (x > x2) x2 = x;
      if (y < y1) y1 = y;
      if (y > y2) y2 = y;
    }
  }
  return { n, maior, soma, caixa: n ? [x1, y1, x2, y2] : null };
}

export function diferenca(p, q) {
  return diferencaPixels(pixels(p), pixels(q));
}
