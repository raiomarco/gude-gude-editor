// F150, item 2: a conta das imagens guardadas, com as pistas e as fórmulas do código da v2.97
// (fazerCamadas, verTudo e areaLivre em editor.js; verPistaToda e ajustarTela em externo.js).
// uso: node conta.mjs <árvore da v2.97>
// CONTA: caixas, escalas, larguras × alturas × 4 bytes. HIPÓTESE: a altura das barras (BARRAS) e que o navegador gasta 4 bytes por pixel.
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const { montarPista, PISTAS_OFICIAIS } = await import(pathToFileURL(path.join(path.resolve(process.argv[2]), "blocos.js")).href);
const LADO = 2048, MB = 1e6, r = (n) => +n.toFixed(1);
// [largura, altura, y1 livre no editor, y2 livre no editor, base da barra do Testar]
const BARRAS = { "1280x800": [1280, 800, 70, 564, 56], "390x844 (celular)": [390, 844, 110, 640, 130] };
const camada = (c, e) => { const W = Math.ceil((c.x2 - c.x1 + 120) * e), H = Math.ceil((c.y2 - c.y1 + 120) * e), cabe = W <= LADO && H <= LADO; return { t: cabe ? `${W}x${H}` : "não cabe", mb: cabe ? 2 * W * H * 4 / MB : 0 }; };
const escala = (z) => 2 ** Math.ceil(Math.log2(z));
const definicao = (id) => PISTAS_OFICIAIS[id] || JSON.parse(readFileSync(new URL(`../pistas-estresse/${id}.json`, import.meta.url), "utf8"));
console.log("tela | pista | DPR | camadas do editor | camadas do Testar | uma tela | (A) testando | (B) voltou | (C) início | teto das camadas, 2 fábricas");
for (const [nome, [L, A, y1, y2, barra]] of Object.entries(BARRAS)) for (const id of ["cima1", "cima3", "tudo-caro"]) {
  const p = montarPista(definicao(id), { quantas: 1000 }).pista, c = p.caixa, xs = [], ys = [];
  for (const q of p.pisos) for (const [x, y] of q) { xs.push(x); ys.push(y); }
  const m = (v) => v.reduce((a, b) => Math.min(a, b)), M = (v) => v.reduce((a, b) => Math.max(a, b));
  let teto = 0; for (let k = -8; k <= 3; k++) teto = Math.max(teto, camada(c, 2 ** k).mb);
  for (const dpr of [1, 2]) {
    const zE = Math.max(0.02, Math.min(3, (L - 40) / (c.x2 - c.x1 + 300), (y2 - y1) / (c.y2 - c.y1 + 300)));
    const zT = Math.min(L / (M(xs) - m(xs) + 200), (A - barra - 10) / (M(ys) - m(ys) + 200));
    const e = camada(c, escala(zE * dpr)), t = camada(c, escala(zT * dpr)), tela = L * A * dpr * dpr * 4 / MB;
    // (A) mortas enquanto testa: camadas e tela do editor. (B) de volta: camadas e tela do Testar. (C) no início: as quatro.
    console.log([nome, id, dpr, `${e.t} = ${r(e.mb)}`, `${t.t} = ${r(t.mb)}`, r(tela), `${r(e.mb)} + ${r(tela)} = ${r(e.mb + tela)}`, `${r(t.mb)} + ${r(tela)} = ${r(t.mb + tela)}`, `${r(e.mb + t.mb)} + ${r(2 * tela)} = ${r(e.mb + t.mb + 2 * tela)}`, r(2 * teto)].join(" | "));
  }
}
