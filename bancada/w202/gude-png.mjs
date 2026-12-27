// PNG de 8 bits (RGB ou RGBA, sem entrelaçar) → pixels; e diferença RGBA completa entre dois PNGs.
import { inflateSync } from "node:zlib";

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

export function diferenca(p, q, listarAte = 0) {
  const a = pixels(p), b = pixels(q);
  if (a.w !== b.w || a.h !== b.h) return { n: -1, wA: a.w, hA: a.h, wB: b.w, hB: b.h };
  const canais = Math.max(a.n, b.n);
  let n = 0, maior = 0, x1 = 1e9, y1 = 1e9, x2 = -1, y2 = -1;
  const lista = listarAte > 0 ? [] : null;
  for (let i = 0; i < a.w * a.h; i++) {
    let dif = false;
    for (let k = 0; k < canais; k++) {
      const va = k < a.n ? a.s[i * a.n + k] : 255;
      const vb = k < b.n ? b.s[i * b.n + k] : 255;
      if (va !== vb) {
        dif = true;
        maior = Math.max(maior, Math.abs(va - vb));
      }
    }
    if (dif) {
      n++;
      const x = i % a.w, y = (i / a.w) | 0;
      x1 = Math.min(x1, x); x2 = Math.max(x2, x);
      y1 = Math.min(y1, y); y2 = Math.max(y2, y);
      if (lista && lista.length < listarAte) {
        const A = [], B = [];
        for (let k = 0; k < canais; k++) {
          A.push(k < a.n ? a.s[i * a.n + k] : 255);
          B.push(k < b.n ? b.s[i * b.n + k] : 255);
        }
        lista.push({ x, y, A, B });
      }
    }
  }
  const out = { n, maior, caixa: n ? [x1, y1, x2, y2] : null };
  if (lista && lista.length) out.pxs = lista;
  return out;
}
