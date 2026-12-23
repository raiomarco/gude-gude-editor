// Validação, marcação e resumo da etapa extra (F121).
//   node dados.mjs validar <arquivo> <bloco>    node dados.mjs marcar <arquivo>    node dados.mjs resumir
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { contasDoBloco, ler, med, ordemDoBloco } from "../unidade.mjs";

export function conferirPerfil(motor, { renderer, canvas }) {
  const ok = motor === "placa" ? /RTX/.test(renderer) && /^enabled/.test(canvas) : /SwiftShader/.test(renderer) && canvas === "disabled_software";
  assert(ok, `renderizador errado para "${motor}": ${renderer}, canvas ${canvas}`);
}
export function validar(linhas, n) {
  const t = linhas.filter((l) => l.tipo === "tomada"), b = linhas.filter((l) => l.tipo === "bloco");
  assert.equal(t.length, 4, "quantidade de tomadas"); assert.equal(b.length, 1, "linha do bloco");
  assert.deepEqual(t.map((x) => x.tomada), ordemDoBloco(n), "ordem das tomadas");
  for (const x of t) {
    assert.equal(x.bloco, n, "número do bloco"); assert.equal(x.sha, { A: "d0b95eca", B: "217e8843" }[x.tomada[0]], "SHA do lado");
    conferirPerfil(x.motor, x);
    assert(x.hora && x.fimMedida && Number.isFinite(x.cpuTotalPct) && Number.isFinite(x.vmmemWSLNucleos), "carga ausente");
    assert(Object.keys(x.res).length === 4 && Object.values(x.res).every((v) => Number.isFinite(v) && v > 0), "tempos inválidos");
    assert.deepEqual(x.tela, [1280, 720], "tamanho da tela"); assert.equal(x.bolinhas, 200, "bolinhas");
  }
  for (const k of ["chrome", "renderer", "pedras", "cpu", "pista"]) assert.equal(new Set(t.map((x) => x[k])).size, 1, `${k} mudou no meio do bloco`);
  assert.equal(new Set(t.map((x) => JSON.stringify(x.cam))).size, 1, "a câmera mudou no meio do bloco");
  const blob = (l) => [...new Set(t.filter((x) => x.lado === l).map((x) => x.desenho))];
  assert(blob("A").length === 1 && blob("B").length === 1 && blob("A")[0] !== blob("B")[0], "desenho.js dos dois lados");
  assert.deepEqual(b[0].contas, contasDoBloco(t), "contas do bloco");
}
const f = (x) => (x >= 0 ? "+" : "") + x.toFixed(2);
function resumir(dir) {
  for (const c of JSON.parse(readFileSync(path.join(dir, "cenarios.json"), "utf8"))) {
    const pasta = path.join(dir, "blocos"), arqs = existsSync(pasta) ? readdirSync(pasta).filter((a) => a.startsWith(`${c.serie}-`) && /-\d\d\.jsonl$/.test(a)) : [];
    const blocos = arqs.map((a) => { const l = ler(path.join(pasta, a)); validar(l, l.at(-1).bloco); return l; }), t = blocos.flat().filter((l) => l.tipo === "tomada");
    console.log(`\n${c.serie}${c.pista === "cima4" ? " [só teste do desenho: não cabe no campo do editor]" : " [decide a F121]"}: ${blocos.length} de ${c.blocos} blocos úteis${t.length ? `; ${[...new Set(t.map((x) => x.renderer))].join(" + ")}; Chrome ${[...new Set(t.map((x) => x.chrome))].join(" + ")}; ${t[0].pedras} pedras` : ""}`);
    if (!blocos.length) continue;
    console.log(["medida", "A_ms", "B_ms", "ganho_med_%", "min", "max", "favor", "ruido_A_med_%", "ruido_B_med_%"].join("\t"));
    const contas = blocos.map((l) => l.at(-1).contas);
    for (const k of Object.keys(contas[0])) {
      const v = contas.map((x) => x[k]), g = v.map((x) => x.ganho);
      console.log([k, med(v.map((x) => (x.A1 + x.A2) / 2)).toFixed(1), med(v.map((x) => (x.B1 + x.B2) / 2)).toFixed(1), f(med(g)), f(Math.min(...g)), f(Math.max(...g)), `${g.filter((x) => x > 0).length}/${g.length}`, med(v.map((x) => x.ruidoA)).toFixed(2), med(v.map((x) => x.ruidoB)).toFixed(2)].join("\t"));
    }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [modo, arq, n] = process.argv.slice(2);
  if (modo === "validar") validar(ler(arq), Number(n));
  else if (modo === "marcar") writeFileSync(arq, ler(arq).map((l) => JSON.stringify({ ensaio: true, ...l })).join("\n") + "\n");
  else if (modo === "resumir") resumir(path.resolve(arq || import.meta.dirname));
  else { console.error("Uso: node dados.mjs <validar|marcar|resumir> ..."); process.exit(2); }
}
