// Teste lógico da janela, sem Chrome, sem fila e com hora simulada (menos de 5 s). uso: node teste-condutor.mjs [--tabela]
// O mundo de mentira tem um relógio que só anda quando alguém dorme ou um lote roda. --tabela: o que entra conforme a hora em que a máquina libera.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { conduzir, hora, julgarReserva, lerResultado } from "./condutor.mjs";
import { decidir, minimo } from "../f144-navegador/decidir-giro.mjs";
import { lixo, sondarLados } from "../f144-navegador/giro.mjs";
import { gravada, sortear, tomadasDoBloco } from "../f144-navegador/ordem-giro.mjs";
import { unidades as daF144 } from "../f144-navegador/lotes.mjs";
const MIN = 60000, plano = JSON.parse(readFileSync(new URL("plano.json", import.meta.url), "utf8")), INICIO = Date.parse(plano.de), FIM = Date.parse(plano.ate);
const plan = (dir, l) => JSON.parse(execFileSync(process.execPath, ["lotes.mjs", l], { cwd: new URL(`../${dir}/`, import.meta.url), encoding: "utf8", windowsHide: true })).minutos;
const MINUTOS = Object.fromEntries(plano.lotes.map((l) => [l.id, l.lote.startsWith("ensaio") ? JSON.parse(readFileSync(new URL(`../${l.dir}/${l.lote}.json`, import.meta.url), "utf8")).minutos : plan(l.dir, l.lote)]));
const PARCIAL = "COM FALHA\nde 02:00:00 a 02:10:00\nPARCIAL: tempo esgotado; repetir o comando retoma\nfila do arc: sair devolveu 0\n", ERRO = "COM FALHA\nde 02:00:00 a 02:01:00\nx: ERRO: node terminou com código 1\n", CEDO = "OK\nde 02:20:00 a 02:27:00\nPAROU CEDO: ARQUIVAR\tInício 4×\nfila do arc: sair devolveu 0\n", OK = "OK\nde 02:00:00 a 02:10:00\nfila do arc: sair devolveu 0\n";
// roteiro: por lote, a lista do que cada tentativa devolve (texto do .FIM, ou {fim, min}); sem nada = OK na duração estimada
function mundo({ agora = INICIO - 10 * MIN, roteiro = {}, entrada = () => null, ocupada = () => false, inicio = null, giro = "SEGUE O SÍTIO 1", queda = Infinity, falta = {} } = {}) {
  const m = { t: agora, log: [], ordem: [], rodando: null, maximo: 0 }, vez = {};
  return Object.assign(m, {
    agora: () => m.t, dormir: async (ms) => { m.t += ms; }, anotar: (x) => m.log.push(x), salvar: (e) => { m.estado = structuredClone(e); },
    minutos: (l) => falta[l.id] ?? MINUTOS[l.id], entrada: () => entrada(m.t), decidirInicio: () => inicio, giro: () => giro,
    lancar: (l) => { assert.equal(m.rodando, null, "dois lotes ao mesmo tempo"); if (ocupada(m.t)) return { ok: false, ocupada: true, texto: "ocupada" };
      const n = vez[l.id] = (vez[l.id] ?? -1) + 1, r = roteiro[l.id]?.[n] ?? OK, x = typeof r === "string" ? { fim: r, min: m.minutos(l) } : r; assert(m.t + m.minutos(l) * MIN <= FIM, l.id + " começou sem caber"); assert(m.t >= INICIO, l.id + " começou antes da janela");
      m.ordem.push(l.id); m.rodando = { id: l.id, acaba: Math.min(FIM, m.t + x.min * MIN), fim: x.fim }; m.t += 10000; return { ok: true }; },
    esperarFim: async (l) => { if (!m.rodando) return null; if (m.rodando.acaba > queda) { m.t = queda; throw new Error("QUEDA"); } m.t = Math.max(m.t, m.rodando.acaba); const f = m.rodando.fim; m.rodando = null; return f; },
  });
}
const rodar = async (o, estado = { lotes: {} }) => { const m = mundo(o); await conduzir(plano, estado, m); return m; };
const casos = {
  "tudo certo: a ordem do plano, sem o G2": async () => { const m = await rodar(); assert.deepEqual(m.ordem, plano.lotes.map((l) => l.id).filter((x) => x !== "F144 G2")); assert(m.t <= FIM); },
  "giro inconclusivo: o G2 entra por último": async () => { const m = await rodar({ giro: "INCONCLUSIVO" }); assert.equal(m.ordem.at(-1), "F144 G2"); },
  "atraso: máquina ocupada até 02h40; a ordem fica, e o T4 só entra no que sobra": async () => { const livre = INICIO + 40 * MIN, m = await rodar({ entrada: (t) => (t < livre ? "jogo aberto" : null) }); assert(!m.ordem.includes("F144 T2")); assert.equal(m.ordem.at(-1), "F143b T4"); assert(FIM - m.t < (MINUTOS["F144 T2"] + 1) * MIN); assert.deepEqual(m.ordem.slice(0, 4), ["F144 ensaio-giro", "F144 G1", "F143b ensaio", "F143b T1"]); assert(m.log.filter((x) => x.includes("jogo aberto")).length === 1); assert(m.t <= FIM); },
  "no aperto o T4 sai antes do T2 da F144": async () => { const m = await rodar({ entrada: (t) => (t < INICIO + 32 * MIN ? "x" : null) }); assert(m.ordem.includes("F144 T2") && !m.ordem.includes("F143b T4")); },
  "atraso grande: o que não cabe sai, o que cabe entra": async () => { const m = await rodar({ agora: FIM - 20 * MIN }); assert.deepEqual(m.ordem.slice(0, 2), ["F144 ensaio-giro", "F144 G1"]); assert(!m.ordem.includes("F143b T1")); },
  "fila ocupada: espera sem gastar tentativa": async () => { const m = await rodar({ ocupada: (t) => t < INICIO + 15 * MIN }); assert.equal(m.ordem[0], "F144 ensaio-giro"); assert.equal(m.estado.lotes["F144 ensaio-giro"].tentativas, 0); },
  "T1 parou cedo: nenhum outro lote da F143b": async () => { const m = await rodar({ roteiro: { "F143b T1": [{ fim: CEDO, min: 7 }] } }); assert.deepEqual(m.ordem, ["F144 ensaio-giro", "F144 G1", "F143b ensaio", "F143b T1", "F144 T2"]); },
  "T1 completo com ARQUIVAR: também para a F143b": async () => { const m = await rodar({ inicio: "ARQUIVAR\tInício 4×\tx" }); assert(!m.ordem.includes("F143b B0")); assert(m.ordem.includes("F144 T2")); },
  "B0 não acusou: o B1 não roda, os outros sim": async () => { const m = await rodar({ roteiro: { "F143b B0": [ERRO, ERRO] } }); assert(!m.ordem.includes("F143b B1")); assert(m.ordem.includes("F143b T2")); },
  "ensaio com erro duas vezes: a frente não roda, a outra sim": async () => { const m = await rodar({ roteiro: { "F144 ensaio-giro": [ERRO, ERRO] } }); assert.deepEqual(m.ordem.slice(0, 3), ["F144 ensaio-giro", "F144 ensaio-giro", "F143b ensaio"]); assert(!m.ordem.includes("F144 G1")); assert(m.ordem.includes("F144 T2")); },
  "parcial que ninguém espera: repete só no fim": async () => { const m = await rodar({ roteiro: { "F143b T2": [PARCIAL] } }); const i = m.ordem.indexOf("F143b T2"), j = m.ordem.lastIndexOf("F143b T2"); assert(j > i && m.ordem.indexOf("F143b T3") < j && m.ordem.indexOf("F144 T2") < j); },
  "frente desligada no plano": async () => { const p = structuredClone(plano); p.frentes.F143b = false; const m = mundo(); await conduzir(p, { lotes: {} }, m); assert.deepEqual(m.ordem, ["F144 ensaio-giro", "F144 G1", "F144 T2"]); },
  "retomada: o lote ainda vivo é esperado, não repetido": async () => {
    const queda = INICIO + 12 * MIN, a = mundo({ queda }); await assert.rejects(conduzir(plano, { lotes: {} }, a), /QUEDA/); assert.equal(a.estado.lotes["F144 G1"].situacao, "rodando");
    const b = mundo({ agora: queda + 2 * MIN }); b.rodando = a.rodando; await conduzir(plano, a.estado, b); assert(!b.ordem.includes("F144 G1") && !b.ordem.includes("F144 ensaio-giro")); assert.equal(b.ordem[0], "F143b ensaio"); assert.equal(b.estado.lotes["F144 G1"].situacao, "feito"); },
  "retomada: o lote morreu junto; repete só o que falta": async () => {
    const queda = INICIO + 12 * MIN, a = mundo({ queda }); await assert.rejects(conduzir(plano, { lotes: {} }, a), /QUEDA/);
    const b = mundo({ agora: queda + 2 * MIN, falta: { "F144 G1": 5 } }); await conduzir(plano, a.estado, b); assert.equal(b.ordem[0], "F144 G1"); assert(!b.ordem.includes("F144 ensaio-giro")); },
  "o .FIM": async () => { assert.equal(lerResultado(OK).situacao, "feito"); assert.equal(lerResultado(PARCIAL).situacao, "parcial"); assert.equal(lerResultado(ERRO).situacao, "erro"); assert(lerResultado(CEDO).cedo); assert.equal(lerResultado(null).situacao, "interrompido"); },
  "a reserva em nome de outra liderança impede": async () => { const j = (q, d = 0) => JSON.stringify({ janelas: [{ maquina: "arc", de: INICIO / 1000 + d, ate: FIM / 1000 + d, de_quem: q, motivo: "" }] }); assert.match(julgarReserva(j("busbar"), INICIO, FIM).impede, /busbar/); for (const q of ["gude", "GUDE", "gude-gude-editor"]) assert.equal(julgarReserva(j(q), INICIO, FIM).impede, null); assert(julgarReserva(j("busbar", 7200), INICIO, FIM).aviso); },
  "a ordem gravada é a da semente, e cada sítio passa 2 vezes por posição em 8 blocos": async () => { const g = gravada(); assert.deepEqual(g.ordens, sortear(g.semente)); for (const de of [0, 8]) for (let s = 0; s < 4; s++) for (let p = 0; p < 4; p++) assert.equal(g.ordens.slice(de, de + 8).filter((o) => o[p] === s).length, 2); assert.deepEqual(daF144("G2").map((u) => u.args[0]), ["9", "10", "11", "12", "13", "14", "15", "16"]); },
  "a regra do giro acusa cada caso plantado": async () => {
    assert.deepEqual([minimo(8), minimo(16)], [7, 12]);
    const g = gravada(), falso = (efeito, blocos = 8, ruido = 6) => { let a = 7; const r = () => ((a = (a * 48271) % 2147483647) / 2147483647 - 0.5) * 2 * ruido; return g.ordens.slice(0, blocos).flatMap((o, b) => tomadasDoBloco(b + 1).map((t) => ({ bloco: b + 1, lado: t[0], giros: o.map((s, p) => ({ acao: "girar", sitio: s, posicao: p, total: 320 + (t[0] === "C" ? [0, 0, -5, -73][s] + efeito(s, p) : 0) + r() })) }))); };
    const v = (...x) => decidir(falso(...x)).veredito;
    assert.equal(v((s) => (s === 1 ? 35 : 0)), "SEGUE O SÍTIO 1"); assert.equal(v((s, p) => (p === 1 ? 35 : 0)), "SEGUE A POSIÇÃO"); assert.equal(v((s, p) => (s === 1 ? 35 : 0) + (p === 1 ? 35 : 0)), "OS DOIS"); assert.equal(v(() => 0), "NÃO HÁ PIORA"); assert.equal(v(() => 0, 8, 120), "INCONCLUSIVO"); assert.equal(v(() => 0, 7), "FALTA"); assert.equal(v((s) => (s === 1 ? 35 : 0), 16), "SEGUE O SÍTIO 1"); },
  "coletas do trace: âncora, união e fio certo": async () => { const e = (name, ts, dur, tid = 1) => ({ name, cat: "v8", ph: "X", pid: 9, tid, ts: ts * 1000, dur: dur * 1000 }), marca = { name: "a", cat: "blink.user_timing", ph: "I", pid: 9, tid: 1, ts: 1000 * 1000 };
    const r = lixo([marca, e("MinorGC", 1010, 4), e("V8.GC_SCAVENGER", 1011, 2), e("MajorGC", 1019, 4), e("MinorGC", 1012, 9, 2), e("FunctionCall", 1010, 50)], { nome: "a", ms: 500 }, [[505, 520], [600, 610]]); assert.deepEqual(r, { total: 3, janelas: [{ gc: 5, gcMaior: 1, gcs: 2 }, { gc: 0, gcMaior: 0, gcs: 0 }] }); assert.equal(lixo([], { nome: "a", ms: 0 }, []), null); },
  "as sondas dos lados cabem nas duas versões": async () => { for (const [lado, sha] of [["P", "d3f4d27f"], ["C", "ba4cb599"]]) { const s = sondarLados("blocos.js", execFileSync("git", ["show", sha + ":blocos.js"], { encoding: "utf8", windowsHide: true, maxBuffer: 1e8 }), lado); execFileSync(process.execPath, ["--input-type=module", "--check", "-"], { input: s, windowsHide: true, stdio: ["pipe", "ignore", "pipe"] }); assert.equal(s.includes("S.parte('ficaram'"), lado === "C"); } },
};
if (process.argv.includes("--tabela")) {
  console.log("| A máquina libera às | Rodam | Ficam de fora | Acaba |\n|---|---|---|---|");
  for (const d of [0, 10, 20, 30, 40, 60, 75, 90, 100]) { const livre = INICIO + d * MIN, m = await rodar({ entrada: (t) => (t < livre ? "x" : null) }); console.log(`| ${hora(livre).slice(0, 5)} | ${m.ordem.join(", ")} | ${plano.lotes.map((l) => l.id).filter((x) => !m.ordem.includes(x) && x !== "F144 G2").join(", ") || "nada"} | ${hora(m.t).slice(0, 5)} |`); }
  console.log("\n" + plano.lotes.map((l) => `${l.id} ${MINUTOS[l.id]} min`).join("; "));
} else { let ruins = 0; for (const [nome, f] of Object.entries(casos)) try { await f(); console.log("ok    " + nome); } catch (e) { ruins++; console.log("FALHA " + nome + "\n      " + String(e.message).split("\n").slice(0, 6).join("\n      ")); } console.log(ruins ? `${ruins} FALHAS` : `${Object.keys(casos).length} casos, todos ok`); process.exitCode = ruins ? 1 : 0; }
