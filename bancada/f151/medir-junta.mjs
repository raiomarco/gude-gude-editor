// F151, a medida: um clique de verdade no X da junta; do clique ao primeiro quadro pintado, o tempo das tentativas e quanto dele é abrir encontros.
// uso: node bancada/f151/medir-junta.mjs <saida.jsonl> [--lados V] [--pistas cima1,tudo-caro,cima4] [--cpu 1,4] [--rodadas 1] [--cliques 7] [--casos simples,circuito,bloqueada] [--motor placa]     --resumo só relê
// Lados: V = v2.97, J = a F151. Um Chrome por lado, pista e CPU; a pista é reaberta antes de cada clique e o 1º clique de cada caso é descartado.
import { appendFileSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { abrir, chrome, clicar, dormir, load1, servir } from "./navegador.mjs";
const texto = (d) => ({ type: "string", default: d });
const { values: o, positionals: [saida] } = parseArgs({ allowPositionals: true, options: { lados: texto("V"), pistas: texto("cima1,tudo-caro,cima4"), cpu: texto("1,4"), rodadas: texto("1"), cliques: texto("7"), casos: texto("simples,circuito,bloqueada"), motor: texto("placa"), resumo: { type: "boolean", default: false } } });
if (!saida) throw new Error("uso: node medir-junta.mjs <saida.jsonl> [opções]");
const ordem = (l) => [...l].sort((a, b) => a - b), q = (l, p) => { const s = ordem(l), i = (s.length - 1) * p, k = Math.floor(i); return +(s[k] + (s[Math.min(k + 1, s.length - 1)] - s[k]) * (i - k)).toFixed(2); };
if (!o.resumo) {
  const lados = o.lados.split(","), srv = await servir(lados);
  try {
    for (const pista of o.pistas.split(",")) for (const cpu of o.cpu.split(",").map(Number)) for (let k = 1; k <= Number(o.rodadas); k++) for (const lado of k % 2 ? lados : [...lados].reverse()) {
      const { b, info } = await chrome(o.motor);
      try {
        const { page, cdp, erros, reabrir } = await abrir(b, srv.origem, lado, { pista });
        for (const caso of o.casos.split(",")) {
          const cliques = []; let onde = null, fim = null;
          for (let n = 0; n <= Number(o.cliques); n++) {
            await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 }); await reabrir(); onde = await page.evaluate((c) => f151.junta(c), caso); if (!onde) break;
            await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu }); await dormir(400); await page.evaluate(() => F.limpar());
            await clicar(cdp, onde.x, onde.y); await dormir(300);
            const r = await page.evaluate(() => { const c = F.clique, m = F.montagens, t = m.filter((x) => !x.completa), f = F.quadros.find((x) => x.ini >= c.fim), s = (l, k) => l.reduce((a, x) => a + x[k], 0); return { real: c.real, tentativas: t.length, completas: m.length - t.length, tentativasMs: s(t, "ms"), encontrosMs: s(t, "encontrosMs"), cliqueMs: c.fim - c.ini, ateOQuadroMs: f ? f.fim - c.ts : null, estado: f151.estado() }; });
            if (erros.length) throw new Error("erro na página: " + erros.join("; "));
            if (!r.real || !r.tentativas || r.ateOQuadroMs === null) throw new Error(`${pista} ${caso}: o clique não soltou a junta ${onde.junta}`);
            const { estado, ...x } = r; fim = estado; if (n) cliques.push(x);
          }
          if (!onde) { console.log(`${pista} ${caso}: sem junta assim nesta pista, ou o X não ficou à mostra`); continue; }
          const l = { rodada: k, lado, pista, cpu, caso, junta: onde.junta, zoom: onde.zoom, cliques, fim, motor: o.motor, load1: load1(), hora: new Date().toISOString(), ...info };
          appendFileSync(saida, JSON.stringify(l) + "\n"); console.log(`${pista} CPU ${cpu}x ${caso} ${lado}: ${cliques[0].tentativas} tentativa(s), ${cliques.length} cliques, load ${l.load1}`);
        }
      } finally { await b.close(); }
    }
  } finally { srv.fechar(); }
}
// A REGRA: numa célula (pista × CPU × caso), o ganho possível é o tempo de abrir encontros nas tentativas (mediana, v2.97). O ruído é a distância entre os quartis do clique ao quadro.
// Vale se o ganho passa do ruído e de 5% do clique ao quadro. Nenhuma célula assim: ARQUIVAR.
const celulas = new Map(); for (const l of readFileSync(saida, "utf8").trim().split("\n").map((x) => JSON.parse(x)).filter((x) => x.motor === o.motor)) { const k = `${l.pista} CPU ${l.cpu}x ${l.caso}`, c = celulas.get(k) || celulas.set(k, { V: [], J: [], fins: new Set() }).get(k); c[l.lado].push(...l.cliques); c.fins.add(JSON.stringify([l.junta, l.fim, l.cliques[0].tentativas])); }
let valem = 0, diferentes = 0;
for (const [k, { V, J, fins }] of celulas) {
  if (V.length) { const t = V.map((x) => x.ateOQuadroMs), e = V.map((x) => x.encontrosMs), ruido = +(q(t, 0.75) - q(t, 0.25)).toFixed(2), ganho = q(e, 0.5), vale = ganho > ruido && ganho > 0.05 * q(t, 0.5); if (vale) valem++; console.log(`${k}: ${V[0].tentativas} tentativa(s); do clique ao quadro ${q(t, 0.5)} ms (ruído ${ruido}); tentativas ${q(V.map((x) => x.tentativasMs), 0.5)} ms, das quais abrir encontros ${ganho} ms: ${vale ? "VALE" : "no ruído"}${J.length ? ` | J: ${q(J.map((x) => x.ateOQuadroMs), 0.5)} ms` : ""}`); }
  if (fins.size > 1) { diferentes++; console.log(`${k}: RESULTADO DIFERENTE ${[...fins].join(" | ").slice(0, 700)}`); }
}
console.log(valem ? `DECISÃO: vale em ${valem} de ${celulas.size} células; a F151 segue` : "DECISÃO: ARQUIVAR (se todas as pistas e CPUs pedidas estiverem acima)");
if (diferentes) process.exitCode = 1;
