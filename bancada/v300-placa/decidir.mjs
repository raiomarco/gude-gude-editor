// Regra fixada antes do ensaio. Um bloco por arquivo, quatro páginas A B B A.
// A = média das pontas, B = média do meio. Por bloco, d = 100 (B-A)/A e
// A/A = 100 |A1-A2|/A. Por pista e medida, comparar as medianas SEM arredondar.
// Só |mediana(d)| > mediana(A/A) dá GANHO (d<0) ou PIORA (d>0).
// Sem todos os blocos previstos, INCOMPLETO. Ensaio nunca dá veredito.
// Se em alguma tomada a CPU alheia superar 25%, sai o bloco inteiro.
// Não aparar extremos e não refazer blocos pelo tempo que deram.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { plano, versoes } from "./lotes.mjs";

function mediana(valores) {
  const s = [...valores].sort((a,b) => a-b), i = s.length >> 1;
  return s.length % 2 ? s[i] : (s[i-1] + s[i])/2;
}
function decidir(blocos, n) {
  if (!blocos.length) return { resultado: "INCOMPLETO" };
  const linhas = blocos.map(([a,b,c,d]) => {
    const antes = (a+d)/2, depois = (b+c)/2;
    return { antes, depois, delta: 100*(depois-antes)/antes, ruido: 100*Math.abs(a-d)/antes };
  });
  const med = campo => mediana(linhas.map(x => x[campo]));
  const delta = med("delta"), ruido = med("ruido");
  const resultado = linhas.length !== n ? "INCOMPLETO" : Math.abs(delta) <= ruido ? "DENTRO DO RUÍDO" : delta < 0 ? "GANHO" : "PIORA";
  return { antes: med("antes"), depois: med("depois"), delta, ruido, resultado };
}
function conferir(x, u) {
  assert.equal(x.nome, u.nome);
  assert.match(x.renderer, /RTX 5090/i);
  assert.match(x.canvas, /^enabled/);
  assert.equal(x.cpu, 1);
  assert.deepEqual(x.tomadas.map(t => t.sha), [versoes.base, versoes[u.pr], versoes[u.pr], versoes.base]);
  assert.equal(x.terceiros.length, 4);
  assert(x.terceiros.every(Number.isFinite));
  for (const t of x.tomadas) {
    assert.deepEqual(t.estado, x.tomadas[0].estado);
    for (const k of u.campos) assert(Number.isFinite(t.ms[k]) && t.ms[k] > 0, u.nome + " " + k);
  }
  return Math.max(...x.terceiros) <= 25;
}
function testes() {
  const base = [95, 100, 100, 105];
  for (const [b, esperado] of [[89,"GANHO"],[90,"DENTRO DO RUÍDO"],[110,"DENTRO DO RUÍDO"],[111,"PIORA"]]) {
    assert.equal(decidir([[95,b,b,105]],1).resultado, esperado);
  }
  assert.equal(decidir([base],2).resultado, "INCOMPLETO");
  assert.equal(decidir([base,base,[95,900,900,105]],3).resultado, "DENTRO DO RUÍDO");
  const u = plano("placa")[0];
  const x = { nome: u.nome, cpu: 1, renderer: "RTX 5090", canvas: "enabled", terceiros: [0,25,1,2],
    tomadas: ["base",u.pr,u.pr,"base"].map(lado => ({ sha: versoes[lado], ms: { quadro: 4, primeiro: 50 }, estado: [198] })) };
  assert(conferir(x,u));
  x.terceiros[0] = 25.001;
  assert(!conferir(x,u));
  for (const alterar of [v => v.tomadas.reverse().pop(), v => v.tomadas[1].sha = versoes.base,
    v => v.renderer = "SwiftShader", v => v.canvas = "disabled_software",
    v => v.tomadas[2].estado = [197], v => v.tomadas[3].ms.quadro = 0]) {
    const v = structuredClone(x);
    alterar(v);
    assert.throws(() => conferir(v,u));
  }
  console.log("OK: 14 testes com dados inventados");
}
function ler(lote) {
  const ensaio = lote.startsWith("ensaio");
  const dir = fileURLToPath(new URL(ensaio ? "ensaio/dados/" : "dados/", import.meta.url)), grupos = new Map();
  let ambiente;
  for (const u of plano(lote)) {
    const chave = u.pr + " " + u.pista;
    if (!grupos.has(chave)) grupos.set(chave, { n: 0, campos: u.campos, bons: [] });
    const g = grupos.get(chave);
    g.n++;
    const arq = join(dir, u.nome + ".json");
    if (!existsSync(arq)) continue;
    const x = JSON.parse(readFileSync(arq, "utf8"));
    const perfil = [x.chrome, x.renderer, x.canvas];
    ambiente ??= perfil;
    assert.deepEqual(perfil, ambiente, "Perfil diferente em "+u.nome);
    const vale = conferir(x, u);
    if (ensaio) {
      const pico = Math.max(...x.amostras.map(a => a[4]));
      assert(pico > 0 && pico <= 3);
      console.log(u.nome, x.segundos, "s", x.chrome, x.renderer, x.canvas, "processos Chrome", pico, "CPU alheia máxima", Math.max(...x.terceiros).toFixed(2));
    }
    if (vale) g.bons.push(x);
    else console.log("DESCARTADO POR CARGA", u.nome);
  }
  for (const [nome, g] of grupos) for (const k of g.campos) {
    const r = decidir(g.bons.map(x => x.tomadas.map(t => t.ms[k])), g.n);
    const linha = [nome, k, g.bons.length + "/" + g.n];
    if (ensaio) {
      linha.push("ENSAIO");
      if (g.bons.length !== g.n) process.exitCode = 1;
    }
    else {
      if (g.bons.length) linha.push(r.antes.toFixed(3), "→", r.depois.toFixed(3), "ms", r.delta.toFixed(2)+"%", "A/A", r.ruido.toFixed(2)+"%");
      linha.push(r.resultado);
    }
    console.log(...linha);
  }
}
if (process.argv[2] === "--teste") testes();
else ler(process.argv[2] ?? "placa");
