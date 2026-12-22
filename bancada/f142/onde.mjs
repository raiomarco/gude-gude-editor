// F142: onde estão as diferenças. Lê um .jsonl de imagem.mjs rodado com --guardar e, para cada quadro diferente, conta os pixels,
// a caixa e o maior desvio; grava um PNG (candidata esmaecida + diferença em magenta) dos --png primeiros.
// uso: node onde.mjs <saida.jsonl> <pasta rgba> <pasta png> [--png 3]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { crc32, deflateSync, gunzipSync } from "node:zlib";

const { values: o, positionals: [arq, rgba, png] } = parseArgs({ allowPositionals: true, options: { png: { type: "string", default: "3" } } });
mkdirSync(png, { recursive: true });
const linhas = readFileSync(arq, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((x) => !x.erro);
const ler = (h, w, a) => gunzipSync(readFileSync(path.join(rgba, `${h}-${w}x${a}.rgba.gz`)));
const bloco = (tipo, dados) => { const c = Buffer.concat([Buffer.from(tipo), dados]), s = Buffer.alloc(8 + c.length); s.writeUInt32BE(dados.length, 0); c.copy(s, 4); s.writeUInt32BE(crc32(c), 4 + c.length); return s; };
const gravarPng = (destino, w, a, px) => {
  const cru = Buffer.alloc((w * 3 + 1) * a); for (let y = 0; y < a; y++) px.copy(cru, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const h = Buffer.alloc(13); h.writeUInt32BE(w, 0); h.writeUInt32BE(a, 4); h[8] = 8; h[9] = 2;
  writeFileSync(destino, Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), bloco("IHDR", h), bloco("IDAT", deflateSync(cru)), bloco("IEND", Buffer.alloc(0))]));
};
let feitos = 0;
for (const b of linhas.filter((x) => x.lado === "B")) {
  const a = linhas.find((x) => x.lado === "A" && x.caso === b.caso && x.custo === b.custo && x.tomada === b.tomada && x.raster === b.raster && x.dpr === b.dpr);
  if (!a) continue;
  b.quadros.forEach((q, i) => {
    if (q.hash === a.quadros[i].hash) return;
    const [, , , w, h] = q.camera, x = ler(a.quadros[i].hash, w, h), y = ler(q.hash, w, h);
    let n = 0, max = 0, x1 = w, y1 = h, x2 = 0, y2 = 0;
    const px = Buffer.alloc(w * h * 3);
    for (let p = 0; p < w * h; p++) {
      let d = 0; for (let k = 0; k < 4; k++) d = Math.max(d, Math.abs(x[p * 4 + k] - y[p * 4 + k]));
      if (d) { n++; max = Math.max(max, d); const cx = p % w, cy = (p / w) | 0; x1 = Math.min(x1, cx); y1 = Math.min(y1, cy); x2 = Math.max(x2, cx); y2 = Math.max(y2, cy); px[p * 3] = 255; px[p * 3 + 2] = 255; }
      else for (let k = 0; k < 3; k++) px[p * 3 + k] = y[p * 4 + k] >> 1;
    }
    console.log(JSON.stringify({ caso: b.caso, custo: b.custo, quadro: q.nome, pixels: n, de: w * h, caixa: [x1, y1, x2, y2], maiorDesvio: max, camera: q.camera }));
    if (feitos < Number(o.png)) gravarPng(path.join(png, `${b.caso}-${b.custo}ms-${q.nome.replaceAll(" ", "_")}-${feitos++}.png`), w, h, px);
  });
}
