// F149, a medida que decide. A tecla fica segurada 2 s por entrada real do Chrome, e a página anota quando cada evento nasceu, quando foi tratado e o que cada quadro pintou.
// uso: node bancada/f149/medir.mjs <saida.jsonl> [--lados V] [--pistas tudo-caro,cima1,canhoes-198] [--cpu 1,4] [--rodadas 3] [--tecla ArrowRight] [--motor placa] [--quantas 1]
//      --controle   confere o instrumento antes de medir (100 ms plantados por tecla têm de dar fila; tecla sem peça escolhida não pode dar)
// Lados: V = v2.97, C = candidata. Com mais de um lado a ordem espelha: V C | C V | V C...
import { appendFileSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { abrir, chrome, dormir, load1, segurar, servir } from "./navegador.mjs";
const { values: o, positionals: [saida] } = parseArgs({ allowPositionals: true, options: { lados: { type: "string", default: "V" }, pistas: { type: "string", default: "tudo-caro,cima1,canhoes-198" }, cpu: { type: "string", default: "1,4" }, rodadas: { type: "string", default: "3" }, tecla: { type: "string", default: "ArrowRight" }, motor: { type: "string", default: "placa" }, quantas: { type: "string", default: "1" }, controle: { type: "boolean", default: false }, resumo: { type: "boolean", default: false } } });
if (!saida) throw new Error("uso: node medir.mjs <saida.jsonl> [opções]");
const med = (l) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length ? +(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(1) : null; }, p95 = (l) => +[...l].sort((a, b) => a - b)[Math.floor(l.length * 0.95)]?.toFixed(1);
// Repetição ATRASADA: esperou mais de um intervalo (33,3 ms) para ser tratada. PENDENTE: nasceu antes de a tecla ser solta e só foi tratada depois.
function contas({ teclas, quadros, montagens, solta }) {
  const atraso = teclas.map((t) => t.ini - t.ts), pendentes = teclas.filter((t) => t.ts <= solta.ts && t.ini > solta.ts).length;
  const igual = (a, b) => a && b && a.every((v, i) => v === b[i]), meio = (l) => [(l[0] + l[2]) / 2, (l[1] + l[3]) / 2];
  const naHora = quadros.filter((q) => q.fim <= solta.ts).at(-1), fim = quadros.at(-1); let ultimoQueMudou = null;
  quadros.forEach((q, i) => { if (i && !igual(q.lugar, quadros[i - 1].lugar)) ultimoQueMudou = q; });
  const de = naHora && meio(naHora.lugar), ate = meio(fim.lugar), dist = de ? Math.hypot(ate[0] - de[0], ate[1] - de[1]) : null;
  const vaos = quadros.filter((q) => q.fim >= teclas[1].ts && q.ini <= solta.ts).map((q, i, l) => (i ? q.fim - l[i - 1].fim : 0)).slice(1);
  return { repeticoes: teclas.filter((t) => t.repete).length, reais: teclas.every((t) => t.real), eventoMs: med(teclas.slice(1).map((t) => t.fim - t.ini)), eventoP95: p95(teclas.slice(1).map((t) => t.fim - t.ini)),
    montagens: montagens.length, montagemMs: med(montagens.map(([a, b]) => b - a)), quadroMs: med(quadros.map((q) => q.fim - q.ini)), entreQuadrosMs: med(vaos), entreQuadrosP95: vaos.length ? p95(vaos) : null,
    atrasoInicio: med(atraso.slice(1, 11)), atrasoFim: med(atraso.slice(-10)), atrasadas: atraso.filter((a) => a > 1000 / 30).length, pendentesAoSoltar: pendentes,
    andouDepoisPx: dist === null ? null : +dist.toFixed(1), parouDepoisMs: ultimoQueMudou ? +Math.max(0, ultimoQueMudou.fim - solta.ts).toFixed(1) : 0 };
}
async function tomada(srv, lado, pista, cpu, { plantado = 0, semPeca = false } = {}) {
  const { b, info } = await chrome(o.motor);
  try {
    const { page, cdp, erros } = await abrir(b, srv.origem, lado, { pista, quantas: Number(o.quantas) });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    if (semPeca) await page.evaluate(() => f149.soltarEscolha());
    await segurar(cdp, o.tecla, { atraso: 200, duracao: 300 }); await dormir(1500);   // (aquecimento, descartado)
    await page.evaluate((ms) => { f149.limpar(); F.atrasoPlantado = ms; F.antes = f149.estado().passos; }, plantado);
    const antes = load1(), envio = await segurar(cdp, o.tecla);   // (só volta quando a página tratou tudo)
    await dormir(1000);
    const cru = await page.evaluate(() => ({ teclas: F.teclas, quadros: F.quadros, montagens: F.montagens, solta: F.solta, estado: f149.estado(), antes: F.antes }));
    if (erros.length) throw new Error("erro na página: " + erros.join("; "));
    const r = contas(cru), { blocos, ...estado } = cru.estado; let h = 5381; for (const c of blocos) h = (Math.imul(h, 33) + c.charCodeAt(0)) | 0;
    const valida = r.reais && r.repeticoes === envio.mandados - 1 && envio.vaoP95 <= 50;
    return { lado, pista, cpu, tecla: o.tecla, motor: o.motor, quantas: +o.quantas, valida, ...r, passosDoDesfazer: estado.passos - cru.antes, estadoFinal: `${estado.x},${estado.y},${estado.giro},${h >>> 0}`, situacao: estado.situacao, envio, load1: [antes, load1()], hora: new Date().toISOString(), ...info };
  } finally { await b.close(); }
}
const mostrar = (r) => console.log(`${r.pista} CPU ${r.cpu}x ${r.lado}${r.valida ? "" : " INVÁLIDA"}: evento ${r.eventoMs} ms, montagem ${r.montagemMs} ms (${r.montagens}), entre quadros ${r.entreQuadrosMs} ms, atraso ${r.atrasoInicio} → ${r.atrasoFim} ms, atrasadas ${r.atrasadas}/${r.repeticoes}, pendentes ao soltar ${r.pendentesAoSoltar}, andou depois ${r.andouDepoisPx} px por ${r.parouDepoisMs} ms, load ${r.load1}`);
// A REGRA: há fila numa célula (pista × CPU) quando 2 ou mais repetições ficam pendentes ao soltar, na maioria das tomadas válidas.
// (1 pendente é o evento que nasceu durante o último quadro: acontece com qualquer montagem e não é fila.)
function decidir(linhas) {
  const celulas = new Map(); for (const r of linhas.filter((x) => x.lado === "V" && !x.controle)) { const k = `${r.pista} CPU ${r.cpu}x ${r.tecla}`; (celulas.get(k) || celulas.set(k, []).get(k)).push(r); }
  let comFila = 0, incompletas = 0;
  for (const [k, l] of celulas) { const v = l.filter((r) => r.valida), f = v.filter((r) => r.pendentesAoSoltar >= 2).length; if (v.length < 3) { incompletas++; console.log(`${k}: só ${v.length} válidas, faltam tomadas`); continue; } if (f * 2 > v.length) comFila++; console.log(`${k}: ${f * 2 > v.length ? "FILA" : "sem fila"} (${f} de ${v.length})`); }
  console.log(incompletas ? "DECISÃO: incompleta, repita as células que faltam" : comFila ? `DECISÃO: há fila em ${comFila} de ${celulas.size} células; a candidata pode ser medida` : "DECISÃO: ARQUIVAR. Sem fila de eventos em nenhuma célula");
}
if (!o.resumo) {
  const lados = o.lados.split(","), srv = await servir(lados);
  try {
    if (o.controle) {
      const a = await tomada(srv, "V", "cima1", 1, { plantado: 100 }), b = await tomada(srv, "V", "cima1", 1, { semPeca: true });
      for (const [nome, r] of [["100 ms plantados", a], ["sem peça escolhida", b]]) { mostrar(r); appendFileSync(saida, JSON.stringify({ controle: nome, ...r }) + "\n"); }
      const ok = a.valida && b.valida && a.pendentesAoSoltar >= 20 && b.pendentesAoSoltar <= 1;
      console.log(ok ? "CONTROLE OK: o roteiro vê a fila e não inventa fila" : "CONTROLE FALHOU: não meça"); process.exitCode = ok ? 0 : 1;
    } else for (const pista of o.pistas.split(",")) for (const cpu of o.cpu.split(",").map(Number)) for (let k = 1; k <= Number(o.rodadas); k++) for (const lado of k % 2 ? lados : [...lados].reverse()) {
      const r = { rodada: k, ...await tomada(srv, lado, pista, cpu) }; mostrar(r); appendFileSync(saida, JSON.stringify(r) + "\n");
    }
  } finally { srv.fechar(); }
}
if (!o.controle) {
  const linhas = readFileSync(saida, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((r) => r.tecla === o.tecla && r.motor === o.motor);
  decidir(linhas);
  // (com os dois lados: o fim tem de ser o mesmo)
  if (linhas.some((r) => r.lado === "C")) { const fins = new Map(); for (const r of linhas.filter((x) => x.valida && !x.controle)) { const k = `${r.pista}|${r.quantas}`; (fins.get(k) || fins.set(k, new Set()).get(k)).add(`${r.estadoFinal}|${r.passosDoDesfazer}|${r.situacao}`); }
    const ruins = [...fins].filter(([, s]) => s.size > 1); console.log(ruins.length ? "ESTADO FINAL DIFERENTE: " + JSON.stringify(ruins.map(([k, s]) => [k, [...s]])) : "estado final, passos do desfazer e situação: iguais nos dois lados"); if (ruins.length) process.exitCode = 1; }
}
