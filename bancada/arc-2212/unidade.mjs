// Contas, validação, marcação e resumo das unidades da janela da madrugada (blocos A/B/B/A e o trio 7 do PR 34).
//   node unidade.mjs validar <arquivo> <bloco>     node unidade.mjs marcar <arquivo> [ensaio]     node unidade.mjs resumir [pasta]
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const ordemDoBloco = (n) => (n % 2 ? ["A1", "B1", "B2", "A2"] : ["B1", "A1", "A2", "B2"]);
export const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const ler = (arq) => readFileSync(arq, "utf8").split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
// ganho positivo = candidata mais rápida; tudo em % da média dos A
export function contasDoBloco(tomadas) {
  const t = Object.fromEntries(tomadas.map((x) => [x.tomada, x.res]));
  return Object.fromEntries(Object.keys(t.A1).map((caso) => {
    const [A1, A2, B1, B2] = [t.A1, t.A2, t.B1, t.B2].map((r) => r[caso]), mA = (A1 + A2) / 2, mB = (B1 + B2) / 2;
    return [caso, { A1, A2, B1, B2, ganho: (100 * (mA - mB)) / mA, ruidoA: (100 * Math.abs(A1 - A2)) / mA, ruidoB: (100 * Math.abs(B1 - B2)) / mA, difB: Math.abs(B1 - B2) }];
  }));
}
export function validarBloco(linhas, n) {
  const t = linhas.filter((l) => l.tipo === "tomada"), b = linhas.filter((l) => l.tipo === "bloco");
  assert.equal(t.length, 4, "quantidade de tomadas"); assert.equal(b.length, 1, "linha do bloco");
  assert.deepEqual(t.map((x) => x.tomada), ordemDoBloco(n), "ordem das tomadas");
  for (const x of t) {
    assert.equal(x.bloco, n, "número do bloco"); assert.equal(x.lado, x.tomada[0], "lado");
    assert(x.hora && x.fimMedida && Number.isFinite(x.cpuTotalPct) && Number.isFinite(x.vmmemWSLNucleos), "carga ausente");
    assert(Object.keys(x.res).length === (x.pr === "pr35" ? 24 : 1) && Object.values(x.res).every((v) => Number.isFinite(v) && v > 0), "tempos inválidos");
  }
  assert.equal(new Set(t.map((x) => x.chrome)).size, 1, "a versão do Chrome mudou no meio do bloco");
  assert.deepEqual(b[0].contas, contasDoBloco(t), "contas do bloco");
}

const f = (x) => (x >= 0 ? "+" : "") + x.toFixed(2);
function resumir(dir) {
  const antigo = path.join(dir, "../arc-2112/pr34/bateria-unidades");   // (só lê pr34/ e pr35/; ensaio-blocos/ fica fora)
  for (const [pr, serie] of [["pr35", "pr35-ganho"], ["pr34", "pr34-canhoes-198"]]) {
    const pasta = path.join(dir, pr), arqs = existsSync(pasta) ? readdirSync(pasta).filter((a) => new RegExp(`^${serie}-\\d+\\.jsonl$`).test(a)) : [];
    const blocos = arqs.map((a) => { const l = ler(path.join(pasta, a)); validarBloco(l, l.find((x) => x.tipo === "bloco").bloco); return l; });
    const versoes = [...new Set(blocos.flat().filter((l) => l.chrome).map((l) => l.chrome))];
    console.log(`\n${serie}: ${blocos.length} de 8 blocos úteis; Chrome ${versoes.join(", ") || "-"}${versoes.length > 1 ? "  ATENÇÃO: versões misturadas" : ""}`);
    if (!blocos.length) continue;
    console.log(["caso", "A_ms", "B_ms", "ganho_med_%", "ganho_min", "ganho_max", "favor", "ruido_A_med_%", "ruido_B_med_%"].join("\t"));
    const contas = blocos.map((l) => l.find((x) => x.tipo === "bloco").contas);
    for (const caso of Object.keys(contas[0])) {
      const c = contas.map((x) => x[caso]), g = c.map((x) => x.ganho);
      console.log([caso, med(c.map((x) => (x.A1 + x.A2) / 2)).toFixed(3), med(c.map((x) => (x.B1 + x.B2) / 2)).toFixed(3), f(med(g)), f(Math.min(...g)), f(Math.max(...g)), `${g.filter((x) => x > 0).length}/${g.length}`, med(c.map((x) => x.ruidoA)).toFixed(2), med(c.map((x) => x.ruidoB)).toFixed(2)].join("\t"));
    }
  }
  // PR 34 na Tudo Caro: os 6 trios de 22/12 e, se der para juntar, o 7º, de outro dia
  const trio = (arq) => { const t = ler(arq).filter((l) => l.tipo === "tomada"), v = Object.fromEntries(t.map((x) => [x.lado, x.ms])), m = (v.A + v.Ap) / 2; return { ganho: (100 * (m - v.B)) / m, ruido: (100 * Math.abs(v.A - v.Ap)) / m, m, B: v.B, chrome: [...new Set(t.map((x) => x.chrome))].join("+") }; };
  const seis = readdirSync(antigo).filter((a) => /tudo-caro-primeira-\d+\.jsonl$/.test(a)).map((a) => trio(path.join(antigo, a)));
  const mostrar = (v, rot) => console.log(`  ${rot}: ${med(v.map((x) => x.m)).toFixed(1)} -> ${med(v.map((x) => x.B)).toFixed(1)} ms, ganho mediano ${f(med(v.map((x) => x.ganho)))}%, a favor ${v.filter((x) => x.ganho > 0).length}/${v.length}, ruído A/A mediano ${med(v.map((x) => x.ruido)).toFixed(2)}%`);
  const versao = [...new Set(seis.map((x) => x.chrome))].join(", "), novo = path.join(dir, "pr34/pr34-tudo-caro-07.jsonl");
  console.log(`\npr34-tudo-caro (trios A/B/A'); Chrome ${versao}`); mostrar(seis, `com ${seis.length} trios`);
  if (!existsSync(novo)) console.log("  trio 7: não medido");
  else { const s = trio(novo); if (s.chrome !== versao) { mostrar([s], `trio 7 sozinho, Chrome ${s.chrome}`); console.log("  NÃO juntado: a versão do Chrome mudou"); } else mostrar([...seis, s], "com 7 trios (o 7º é de outro dia e sem o monitor de pwsh)"); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [modo, arq, n] = process.argv.slice(2);
  if (modo === "validar") validarBloco(ler(arq), Number(n));
  else if (modo === "marcar") writeFileSync(arq, ler(arq).map((l) => JSON.stringify(n === "ensaio" ? { ensaio: true, ...l } : { ...l, outroDia: true, monitorPwsh: false })).join("\n") + "\n");
  else if (modo === "resumir") resumir(path.resolve(arq || import.meta.dirname));
  else { console.error("Uso: node unidade.mjs <validar|marcar|resumir> ..."); process.exit(2); }
}
