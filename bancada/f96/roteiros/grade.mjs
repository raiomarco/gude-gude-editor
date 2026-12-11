import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { definicaoDaPista } from "./bancada/pista.mjs";

const [lado, pistaId, ...argumentos] = process.argv.slice(2);
const modulo = nome => import(new URL(`${lado}/${nome}.js`, import.meta.url));
const F = await modulo("fisica");
const B = await modulo("blocos");
const R = (await modulo("rapier2d-compat-0.14.0.es")).default;
await R.init();

function sintetica(quantidade) {
  const zonas = Array.from({length: quantidade}, (_, i) => {
    const x = (i % 182) * 120, y = Math.floor(i / 182) * 120;
    const poligono = [[x, y], [x + 60, y], [x + 60, y + 60], [x, y + 60]];
    return {poligono, tipo: "fixa", dir: [1, 0]};
  });
  return {zonas, pisos: zonas.map(z => z.poligono), paredes: [], limites: {x1: -120, y1: -120, x2: 22000, y2: 22000}};
}

const pista = pistaId === "sintetica" ? sintetica(Number(argumentos[0])) :
  B.montarPista(definicaoDaPista(B, pistaId), {quantas: 1000}).pista;
globalThis.gc();
const antes = process.memoryUsage();
const mundo = F.criarMundo(R, pista);
const c = mundo.celulas;
globalThis.gc();
const depois = process.memoryUsage();
const indices = c.valores ?? c.zona;
const bytes = indices.byteLength + (c.piso?.byteLength ?? 0);
const alvo = lado.startsWith("grade");
const limite = c.valores ? 32767 : 32768;
assert.equal(indices.BYTES_PER_ELEMENT, alvo && pista.zonas.length <= limite ? 2 : 4);
const hash = createHash("sha256");
const lote = new Int32Array(16384);
for (let i = 0; i < indices.length; i += lote.length) {
  const fatia = indices.subarray(i, i + lote.length);
  lote.set(fatia);
  hash.update(Buffer.from(lote.buffer, 0, fatia.length * 4));
}
if (c.piso) hash.update(c.piso);
const resultado = {
  lado, pista: pistaId, zonas: pista.zonas.length, indices: indices.constructor.name,
  celulas: indices.length, bytes, arrayBuffers: depois.arrayBuffers - antes.arrayBuffers,
  rss: depois.rss - antes.rss, picoRss: process.resourceUsage().maxRSS * 1024, hash: hash.digest("hex")
};
if (pistaId === "sintetica") {
  const ultimo = pista.zonas.length - 1;
  const x = (ultimo % 182) * 120 + 22.5, y = Math.floor(ultimo / 182) * 120 + 22.5;
  const i = Math.floor((x - c.x1) / 15), j = Math.floor((y - c.y1) / 15);
  if (c.valores) {
    const ix = i + c.dx, iy = j + c.dy;
    const base = c.blocos.get(Math.floor(iy / 8) * c.colunas + Math.floor(ix / 8));
    resultado.ultimo = c.valores[base + (iy % 8) * 8 + ix % 8];
    assert.equal(resultado.ultimo, ((ultimo + 1) << 1) | 1);
    assert.equal(c.valores[0], 0);
  } else {
    resultado.ultimo = c.zona[j * c.nx + i];
    assert.equal(resultado.ultimo, ultimo);
    assert.equal(c.piso[j * c.nx + i], 1);
    assert.equal(c.zona[0], -1);
  }
  F.colocarBolinhas(mundo, {quantas: 1, lugares: [[x, y]], semente: 123456789});
  F.largar(mundo);
  const corrida = createHash("sha256");
  for (let passo = 0; passo < 300; passo++) {
    F.passo(mundo);
    const bolinha = mundo.bolinhas[0];
    corrida.update(JSON.stringify([mundo.passos, bolinha.x, bolinha.y, bolinha.viva, F.assinatura(mundo)]));
  }
  assert.equal(mundo.passos, 300);
  assert.notEqual(mundo.bolinhas[0].x, x);
  resultado.corrida = corrida.digest("hex");
}
console.log(JSON.stringify({...resultado, tomada: argumentos.at(-1)}));
F.liberar(mundo);
