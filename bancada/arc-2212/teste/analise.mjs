// Teste de analisar.mjs com dado simulado e resultado calculado à mão. Uso: node analise.mjs
//  rodada  portão (A1 A2 A3 | B)          A1   A2   A3   B      diferença de B contra a média dos A
//    1     todos abertos                  30   30   30   33     +10%   (+3 ms)    aquecimento de B fechado: não pode excluir
//    2     todos abertos                  20   20   20   21     +5%    (+1 ms)
//    3     todos fechados                 10   10   10    9     -10%   (-1 ms)
//    4     todos fechados                 10   10   10   10,2   +2%    (+0,2 ms)
//    5     aberto fechado fechado | ab.   12    9    9   13     +30%   (+3 ms)    contra A1, o único de mesmo portão: +8,33%
//    6     fechados | B misto             10   10   10   10,4   +4%    (+0,4 ms)
//    7     completa, mas sem registro de validação: não conta
// (a) 6 rodadas: -10 2 4 5 10 30 -> +4,50%; ms: -1 0,2 0,4 1 3 3 -> +0,700; contra 5/6; sinal 2*(6+1)/64 = 0,219
// (b) fechado, rodadas 3 e 4: (-10+2)/2 = -4,00%, contra 1/2    (c) aberto, rodadas 1 e 2: (10+5)/2 = +7,50%, contra 2/2
// mesmo portão, aberto (1, 2, 5): 5 8,33 10 -> +8,33%, 3/3      fechado (3, 4): -4,00%, 1/2
// Fisher dos 4 curtos todos abertos: B 3/6 x A 7/18. Pesos C(10,x)*C(14,6-x), total C(24,6) = 134596:
//   x=0 3003, 1 20020, 2 45045, 3 43680, 4 19110, 5 3528, 6 210. Soma dos <= 43680: 89551 -> p = 0,6653
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const analisar = fileURLToPath(new URL("../analisar.mjs", import.meta.url)), dir = mkdtempSync(path.join(tmpdir(), "gude-analise-"));
const fase = (ms, portao) => ({ total: portao.map(() => ms), ima: portao.map(() => 0.2), montagem: portao.map(() => ms / 2), desenho: portao.map(() => ms / 4), msEncontros: portao.map((p) => (p ? 3 : 0)), portao });
const cheio = (n, e) => (e === "m" ? Array.from({ length: n }, (_, i) => (i < n / 2 ? 1 : 0)) : Array(n).fill(e));
const tomada = (rodada, posicao, lado, ms, e, frio = e) => ({ tipo: "tomada", rodada, tentativa: 1, posicao, lado, cpuTotalPct: 14,
  curta: { msIma: 0.2, msQuadro: ms, frio: fase(ms, cheio(2, frio)), quadros: fase(ms, cheio(4, e)) }, longa: { aquecimento: 60, estavel: true, quadros: fase(ms, [...Array(60).fill(1), ...cheio(120, e)]) } });
const R = [[[30, 1], [30, 1], [30, 1], [33, 1, 0]], [[20, 1], [20, 1], [20, 1], [21, 1]], [[10, 0], [10, 0], [10, 0], [9, 0]], [[10, 0], [10, 0], [10, 0], [10.2, 0]], [[12, 1], [9, 0], [9, 0], [13, 1]], [[10, 0], [10, 0], [10, 0], [10.4, "m"]], [[1, 1], [1, 1], [1, 1], [99, 1]]];
const nomes = ["A1", "A2", "A3", "B"], plano = { tipo: "plano", semente: 1, rodadas: 7, caso: "tudo-caro:1:sem", portao: "natural", lados: { A1: "x", A2: "x", A3: "x", B: "y" } };
const tomadas = R.flatMap((r, i) => r.map(([ms, e, frio], k) => tomada(i + 1, k + 1, nomes[k], ms, e, frio)));
const validas = [1, 2, 3, 4, 5, 6].map((rodada) => ({ tipo: "rodada", rodada, tentativa: 1 }));
const escrever = (nome, linhas, fim = "\n") => { const a = path.join(dir, nome); writeFileSync(a, linhas.map((l) => (typeof l === "string" ? l : JSON.stringify(l))).join("\n") + fim); return a; };
const rodar = (a) => execFileSync(process.execPath, [analisar, a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const secao = (txt, titulo) => { const i = txt.indexOf(`\n${titulo}`); assert(i >= 0, titulo); const j = txt.indexOf("\n\n", i + 1); return txt.slice(i, j < 0 ? undefined : j); };
let n = 0;
const confere = (txt, re, nome) => { assert.match(txt, re, nome); n++; };
try {
  const s = rodar(escrever("serie.jsonl", [plano, ...tomadas, ...validas]));
  confere(s, /: 6 rodadas úteis de 7;/, "rodada sem validação fica fora");
  for (const m of ["curta: média dos 4 quadros [B]", "longa: mediana de 120 [B]", "longa: média de 120 [B]", "curta: montagem [B]"]) {
    const x = secao(s, m);
    confere(x, /\(a\) todas: 6 rodadas .*diferença mediana \+4\.50% .*contra 5\/6 \| sinal p=0\.219/, `${m} (a)`);
    confere(x, /\(b\) portão fechado: 2 rodadas .*diferença mediana -4\.00% .*contra 1\/2/, `${m} (b)`);
    confere(x, /\(c\) portão aberto: 2 rodadas .*diferença mediana \+7\.50% .*contra 2\/2/, `${m} (c)`);
  }
  confere(secao(s, "curta: média dos 4 quadros [B]"), /PRINCIPAL.*SEM VEREDITO[\s\S]*\(a\) todas:.*\(\+0\.700 ms\)/, "principal, em ms");
  confere(s, /4 curtos, todos abertos: B 3\/6 \(50%\) x A 7\/18 \(39%\), Fisher p=0\.6653/, "Fisher");
  for (const fase of ["curta", "longa"]) {
    confere(s, new RegExp(`${fase} \\[B\\] contra os A de mesmo portão, fechado: 2 rodadas, mediana -4\\.00%, contra 1/2`), `${fase}, mesmo portão fechado`);
    confere(s, new RegExp(`${fase} \\[B\\] contra os A de mesmo portão, aberto: 3 rodadas, mediana \\+8\\.33%, contra 3/3`), `${fase}, mesmo portão aberto`);
  }
  confere(s, /B: 4 quadros curtos 3 \/ 1 \/ 2/, "B: 3 abertas, 1 mista, 2 fechadas");
  confere(s, /B: curta 14\/24 \(nos 2 de aquecimento, só informação: 5\/12\)/, "aquecimento à parte");   // (4+4+4+2 de 24; 0+2+0+0+2+1 de 12)
  confere(rodar(escrever("outra.jsonl", [plano, ...tomadas])), /: 0 rodadas úteis de 7;[\s\S]*Nenhuma rodada útil/, "série nova sem validação não conta");
  confere(rodar(escrever("ensaio.jsonl", [plano, ...tomadas])), /: 7 rodadas úteis de 7;/, "só o ensaio.jsonl aceita sem validação");
  confere(rodar(escrever("cortada.jsonl", [plano, ...tomadas, ...validas, '{"tipo":"rod'], "")), /: 6 rodadas úteis de 7;/, "linha final truncada é ignorada");
  const meio = spawnSync(process.execPath, [analisar, escrever("meio.jsonl", [plano, '{"tipo":"rod', ...tomadas, ...validas])], { encoding: "utf8" });
  assert.notEqual(meio.status, 0); confere(meio.stderr, /linha 2 inválida no meio do arquivo/, "linha ruim no meio é erro");
  console.log(`PASSOU analise | ${n} conferências contra a conta à mão`);
} finally { rmSync(dir, { recursive: true, force: true }); }
