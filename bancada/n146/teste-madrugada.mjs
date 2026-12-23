// A decisão do madrugada.mjs num mundo de mentira, com relógio simulado. Sem Chrome, sem fila, sem rede. uso: node bancada/n146/teste-madrugada.mjs
import assert from "node:assert/strict";
import { conduzir, escreverResumo } from "./madrugada.mjs";
import { efeitoDe, inventar } from "./bloco-falso.mjs";
const MIN = 60000, DE = Date.parse("2026-12-24T04:05:00-03:00"), ATE = Date.parse("2026-12-24T06:00:00-03:00");
async function cena({ inicio = DE - 60 * MIN, condutorAte = 0, fila = () => 0, bloco, cenario = "completo", minutosPorBloco = 2, igualVezes = 1, sairFalha = false, caiRapido = false } = {}) {
  let t = inicio, dentro = false; const arq = {}, e = { blocos: [], log: [], entrou: null, sair: 0 };
  const m = { agora: () => t, dormir: async (ms) => { assert(ms > 0); t += ms; }, anotar: (x) => e.log.push(x), linhas: (a) => arq[a] || [], condutor: async () => (t < condutorAte ? "180596 node.exe" : null),
    entrar: async (min, esperar) => { assert(min > 0 && esperar >= 0); const c = fila(t, esperar); if (c === 0) { dentro = true; e.entrou = t; } else if (!caiRapido) t += esperar * MIN; return c; },
    sair: async () => { e.sair++; dentro = false; if (sairFalha) throw new Error("ssh caiu"); return "ok"; },
    bloco: async (c, lim) => { assert(dentro, "bloco fora da fila"); assert(t >= DE && lim <= ATE - 2 * MIN); e.blocos.push([c.id, t]); const r = bloco?.(c, e.blocos.length, t); if (r) { t = Math.min(lim, t + (r.min ?? 1) * MIN); if (r.linhas) (arq[c.arquivo] ??= []).push(...r.linhas); return { codigo: r.codigo, texto: r.texto || "" }; }
      if (t + minutosPorBloco * MIN > lim) { t = lim; return { codigo: -1, texto: "" }; } t += minutosPorBloco * MIN; (arq[c.arquivo] ??= []).push(...inventar(c, { efeito: efeitoDe(c, cenario) })); return { codigo: 0, texto: "" }; },
    resumo: (s, f) => { e.resumo = escreverResumo(s, f, (a) => arq[a] || []); }, guardar: async () => { e.guardou = true; } };
  Object.assign(e, await conduzir(m, { de: DE, ate: ATE, igualVezes }), { fimEm: t }); assert(e.sair === 1 && !dentro && e.guardou && e.resumo.includes(e.fim), "toda saída libera a fila, resume e guarda"); assert(t <= ATE, "passou das 06h00"); return e;
}
const medidos = (e) => e.blocos.filter(([id]) => !id.startsWith("controle")).map(([id]) => id), provas = {
  "tudo certo: a ordem do brief, nada antes das 04h05": async () => { const e = await cena(); assert.equal(e.fim, "COMPLETO"); assert(e.entrou >= DE); assert.deepEqual(e.blocos.map((x) => x[0]), ["controle igual", "controle atraso", "F147 cima1 CPU 4x", "F147 cima1 CPU 1x", "F146 cima1 CPU 4x", "F146 tudo-caro CPU 4x", "F146 canhoes-198 CPU 4x", "F147 tudo-caro CPU 4x", "F147 canhoes-198 CPU 4x", "F145 maratona CPU 4x", "F145 tudo-caro CPU 4x", "F145 longa CPU 4x"]); assert(/GANHO/.test(e.resumo)); },
  "igual reprovado: nada é medido": async () => { const e = await cena({ cenario: "reprovado" }); assert(/^CONTROLE REPROVADO: o controle igual/.test(e.fim)); assert.equal(medidos(e).length, 0); },
  "atraso cego: nada é medido": async () => { const e = await cena({ cenario: "cego" }); assert(/^CONTROLE REPROVADO: o controle atraso/.test(e.fim)); assert.equal(medidos(e).length, 0); },
  "igual repetido só quando pedido": async () => { let v = 0; const bloco = (c) => (c.controle === "igual" ? { codigo: 0, linhas: inventar(c, { efeito: v++ ? 0 : 5 }) } : null); assert.equal((await cena({ bloco, igualVezes: 2 })).fim, "COMPLETO"); v = 0; assert(/REPROVADO/.test((await cena({ bloco })).fim)); },
  "condutor vivo até 04h40: espera": async () => { const ate = Date.parse("2026-12-24T04:40:00-03:00"), e = await cena({ condutorAte: ate }); assert(e.entrou >= ate); assert.equal(e.fim, "COMPLETO"); },
  "condutor que nunca acaba: não mede nem entra na fila": async () => { const e = await cena({ condutorAte: Infinity }); assert(/^PRAZO/.test(e.fim)); assert(e.entrou === null && !e.blocos.length); },
  "prazo no meio: para e fica incompleto": async () => { const e = await cena({ minutosPorBloco: 3.9, inicio: ATE - 30 * MIN }); assert(/^PRAZO/.test(e.fim)); assert(medidos(e).length > 0 && /0 de 8 rodadas válidas/.test(e.resumo)); },
  "fila ocupada até o fim": async () => { const e = await cena({ fila: () => 3 }); assert(/^PRAZO/.test(e.fim)); assert(!e.blocos.length); },
  "ssh cai e volta": async () => { let k = 0; const e = await cena({ fila: () => (k++ ? 0 : 255), caiRapido: true }); assert.equal(e.fim, "COMPLETO"); assert.equal(k, 2); },
  "CPU alheia o tempo todo: só espera, nunca vira indício": async () => { const e = await cena({ bloco: () => ({ codigo: 3 }) }); assert(/^PRAZO/.test(e.fim)); assert.equal(medidos(e).length, 0); },
  "rodada inválida é refeita e contada": async () => { let k = 0; const e = await cena({ bloco: (c) => (c.id === "F147 cima1 CPU 4x" && k++ === 0 ? { codigo: 0, linhas: inventar(c, { invalidas: true }) } : null) }); assert.equal(e.fim, "COMPLETO"); assert.equal(e.blocos.filter(([id]) => id === "F147 cima1 CPU 4x").length, 2); assert(/\| cima1 \| 4× \| girar: .*\| 8 \| GANHO/.test(e.resumo)); },
  "jogo abre: espera e volta": async () => { let k = 0; const e = await cena({ bloco: (c) => (c.frente && k++ < 5 ? { codigo: -3, texto: "Roblox" } : null) }); assert.equal(e.fim, "COMPLETO"); assert(e.log.some((x) => /esperando, Roblox/.test(x))); },
  "estado diferente na F147: larga a F147, mede as outras": async () => { const e = await cena({ bloco: (c) => (c.frente === "F147" ? { codigo: 2, texto: "ESTADO DIFERENTE entre V e C" } : null) }); assert(/COM ERRO/.test(e.fim)); assert.equal(medidos(e).filter((x) => x.startsWith("F147")).length, 1); assert.equal(medidos(e).filter((x) => x.startsWith("F146")).length, 3); },
  "erro solto: tenta de novo; dois seguidos, pula": async () => { let k = 0; assert.equal((await cena({ bloco: (c) => (c.frente === "F146" && k++ === 0 ? { codigo: 2, texto: "Chrome não abriu" } : null) })).fim, "COMPLETO"); const e = await cena({ bloco: (c) => (c.id === "F146 cima1 CPU 4x" ? { codigo: 997, texto: "x" } : null) }); assert(/COM ERRO/.test(e.fim)); assert.equal(e.blocos.filter(([id]) => id === "F146 cima1 CPU 4x").length, 2); },
  "exceção no lançador": async () => { const e = await cena({ bloco: () => { throw new Error("quebrou"); } }); assert(/^ERRO do lançador.*quebrou/s.test(e.fim)); },
  "a saída da fila falha: ainda resume e guarda": async () => { const e = await cena({ sairFalha: true }); assert(e.log.some((x) => /ssh caiu/.test(x))); },
};
let falhas = 0; for (const [nome, f] of Object.entries(provas)) try { await f(); console.log("ok   " + nome); } catch (e) { falhas++; console.log("FALHOU " + nome + "\n  " + (e.message || e).split("\n").slice(0, 4).join("\n  ")); }
console.log(falhas ? `${falhas} falharam` : `${Object.keys(provas).length} passaram`); process.exitCode = falhas ? 1 : 0;
