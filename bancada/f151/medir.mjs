// F152, a medida que decide: a tecla fica segurada 2 s por entrada real do Chrome, e a página anota quando cada evento nasceu, quando foi tratado e o que cada quadro pintou.
// uso: node bancada/f151/medir.mjs <saida.jsonl> [--gestos desfazer,refazer] [--lados V] [--pistas cima1,tudo-caro,canhoes-198] [--cpu 1,4] [--rodadas 3] [--motor placa]
//      --controle   confere o instrumento antes (100 ms plantados por tecla têm de dar fila; pilha vazia não pode dar)      --resumo   só relê o arquivo e decide
// Gestos: desfazer e refazer saem da mesma tomada (81 fotos distintas prontas; Ctrl+Z por 2 s, espera esvaziar, Ctrl+Y por 2 s). e, q e barra: uma tomada cada, só para informar.
// Lados: V = v2.97, D = a F152. Com mais de um a ordem espelha: V D | D V | V D...
import { appendFileSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { GESTOS, abrir, chrome, dormir, load1, segurar, servir } from "./navegador.mjs";
const texto = (d) => ({ type: "string", default: d }), sim = { type: "boolean", default: false };
const { values: o, positionals: [saida] } = parseArgs({ allowPositionals: true, options: { gestos: texto("desfazer,refazer"), lados: texto("V"), pistas: texto("cima1,tudo-caro,canhoes-198"), cpu: texto("1,4"), rodadas: texto("3"), motor: texto("placa"), controle: sim, resumo: sim } });
if (!saida) throw new Error("uso: node medir.mjs <saida.jsonl> [opções]");
const FOTOS = 80, med = (l) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length ? +(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(1) : null; };
// Repetição ATRASADA: esperou mais de um intervalo (33,3 ms) para ser tratada. PENDENTE: nasceu antes de a tecla ser solta e só foi tratada depois.
function contas({ teclas, quadros, montagens, conta, solta }) {
  const atraso = teclas.map((t) => t.ini - t.ts), naHora = quadros.filter((q) => q.fim <= solta.ts).at(-1), fim = quadros.at(-1), completas = montagens.filter((m) => m.completa);
  let mudou = null; quadros.forEach((q, i) => { if (i && q.foto !== quadros[i - 1].foto) mudou = q; });
  return { repeticoes: teclas.filter((t) => t.repete).length, reais: teclas.every((t) => t.real), eventoMs: med(teclas.slice(1).map((t) => t.fim - t.ini)), montagens: completas.length, rapidas: montagens.length - completas.length, montagemMs: med(completas.map((m) => m.ms)), quadros: quadros.length, quadroMs: med(quadros.map((q) => q.fim - q.ini)),
    atrasoInicio: med(atraso.slice(1, 11)), atrasoFim: med(atraso.slice(-10)), atrasadas: atraso.filter((a) => a > 1000 / 30).length, pendentesAoSoltar: teclas.filter((t) => t.ts <= solta.ts && t.ini > solta.ts).length,
    passosDepois: naHora && fim ? Math.abs(fim.foto - naHora.foto) : null, parouDepoisMs: mudou ? +Math.max(0, mudou.fim - solta.ts).toFixed(1) : 0, ...conta };
}
async function tomada(srv, lado, pista, cpu, gestos, { plantado = 0, semFotos = false } = {}) {
  const { b, info } = await chrome(o.motor), linhas = [];
  try {
    const { page, cdp, erros } = await abrir(b, srv.origem, lado, { pista });
    await page.evaluate(() => f151.escolher());
    const fotos = semFotos ? { fotos: 0, distintas: 0 } : await page.evaluate((n) => f151.preparar(n), FOTOS), barra = gestos[0] === "barra" ? await page.evaluate(() => f151.barra()) : undefined;
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    // (aquecimento, descartado: 5 repetições; na barra não há, para não andar para perto do limite)
    if (!semFotos && gestos[0] === "desfazer") { await segurar(cdp, GESTOS.desfazer, { atraso: 200, vezes: 5 }); await segurar(cdp, GESTOS.refazer, { atraso: 200, vezes: 5 }); } else if (!semFotos && gestos[0] !== "barra") await segurar(cdp, GESTOS[gestos[0]], { atraso: 200, vezes: 5 });
    await dormir(1200);
    for (const gesto of gestos) {
      const antes = await page.evaluate((ms) => { F.limpar(); F.atrasoPlantado = ms; return { passos: f151.estado().passos, valor: f151.valorDaBarra() }; }, plantado), carga = load1();
      const envio = await segurar(cdp, GESTOS[gesto]); await dormir(800);
      const cru = await page.evaluate(() => ({ teclas: F.teclas, quadros: F.quadros, montagens: F.montagens, conta: F.conta, solta: F.solta, estado: f151.estado(), valor: f151.valorDaBarra() }));
      if (erros.length) throw new Error("erro na página: " + erros.join("; "));
      const r = contas(cru), andou = Math.abs(cru.estado.passos - antes.passos), certo = semFotos || gesto === "barra" ? true : andou === envio.mandados;
      linhas.push({ gesto, lado, pista, cpu, motor: o.motor, valida: r.reais && r.repeticoes === envio.mandados - 1 && envio.vaoP95 <= 50 && certo && (semFotos || fotos.distintas === FOTOS + 1), ...r, passosDaPilha: andou, fotos, ...(barra && { barra, valor: [antes.valor, cru.valor] }), estadoFinal: cru.estado, envio, load1: [carga, load1()], hora: new Date().toISOString(), ...info });
    }
    return linhas;
  } finally { await b.close(); }
}
const mostrar = (r) => console.log(`${r.pista} CPU ${r.cpu}x ${r.gesto} ${r.lado}${r.valida ? "" : " INVÁLIDA"}: evento ${r.eventoMs} ms, montagem ${r.montagemMs} ms (${r.montagens} completas, ${r.rapidas} rápidas), quadros ${r.quadros}, atraso ${r.atrasoInicio} → ${r.atrasoFim} ms, atrasadas ${r.atrasadas}/${r.repeticoes}, PENDENTES ${r.pendentesAoSoltar}, seguiu ${r.passosDepois} passos por ${r.parouDepoisMs} ms, keydown/input/change ${r.keydown}/${r.input}/${r.change}${r.barra ? `, barra ${r.barra.tipo}.${r.barra.param} ${r.valor.join(" → ")}` : ""}, load ${r.load1}`);
// A REGRA (a da F149): há fila numa célula (pista × CPU × gesto) quando 2 ou mais comandos ficam pendentes ao soltar em mais da metade de 3 ou mais tomadas válidas da v2.97.
function decidir(linhas) {
  const celulas = new Map(), esperadas = 12; let comFila = 0, incompletas = 0;
  for (const r of linhas.filter((x) => x.lado === "V" && !x.controle)) { const k = `${r.pista} CPU ${r.cpu}x ${r.gesto}`; (celulas.get(k) || celulas.set(k, []).get(k)).push(r); }
  const decide = (k) => /(desfazer|refazer)$/.test(k);
  for (const [k, l] of celulas) { const v = l.filter((r) => r.valida), f = v.filter((r) => r.pendentesAoSoltar >= 2).length; if (v.length < 3) { if (decide(k)) incompletas++; console.log(`${k}: só ${v.length} válidas, faltam tomadas`); continue; } const fila = f * 2 > v.length; if (fila && decide(k)) comFila++; console.log(`${k}: ${fila ? "FILA" : "sem fila"} (${f} de ${v.length}; pendentes ${v.map((r) => r.pendentesAoSoltar).join(", ")})${decide(k) ? "" : " [só informa]"}`); }
  const feitas = [...celulas.keys()].filter(decide).length;
  console.log(comFila ? `DECISÃO: há fila em ${comFila} de ${feitas} células; a F152 segue` : incompletas || feitas < esperadas ? `DECISÃO: incompleta (${feitas - incompletas} de ${esperadas} células prontas)` : "DECISÃO: ARQUIVAR. Sem fila em nenhuma célula");
  const fins = new Map(); for (const r of linhas.filter((x) => x.valida && !x.controle)) { const k = `${r.pista}|${r.gesto}`; (fins.get(k) || fins.set(k, new Map()).get(k)).set(JSON.stringify(r.estadoFinal), r.lado); }
  const ruins = [...fins].filter(([, s]) => s.size > 1); if (linhas.some((r) => r.lado === "D")) { console.log(ruins.length ? "ESTADO FINAL DIFERENTE: " + JSON.stringify(ruins.map(([k, s]) => [k, [...s]])).slice(0, 1500) : "estado final (pilhas, peças, escolha, análise e situação): igual nos dois lados"); if (ruins.length) process.exitCode = 1; }
}
if (!o.resumo) {
  const lados = o.lados.split(","), srv = await servir(lados), gestos = o.gestos.split(","), juntos = gestos.filter((g) => /fazer$/.test(g)), grupos = [...(juntos.length ? [["desfazer", "refazer"]] : []), ...gestos.filter((g) => !/fazer$/.test(g)).map((g) => [g])];
  const anotar = (r) => { mostrar(r); appendFileSync(saida, JSON.stringify(r) + "\n"); };
  try {
    if (o.controle) {
      const [a] = await tomada(srv, "V", "cima1", 1, ["desfazer"], { plantado: 100 }), [b] = await tomada(srv, "V", "cima1", 1, ["desfazer"], { semFotos: true });
      anotar({ controle: "100 ms plantados", ...a }); anotar({ controle: "pilha vazia", ...b });
      const ok = a.valida && b.valida && a.pendentesAoSoltar >= 20 && b.pendentesAoSoltar <= 1;
      console.log(ok ? "CONTROLE OK: o roteiro vê a fila e não inventa fila" : "CONTROLE FALHOU: não meça"); process.exitCode = ok ? 0 : 1;
    } else for (const pista of o.pistas.split(",")) for (const cpu of o.cpu.split(",").map(Number)) for (const g of grupos) for (let k = 1; k <= Number(o.rodadas); k++) for (const lado of k % 2 ? lados : [...lados].reverse()) for (const r of await tomada(srv, lado, pista, cpu, g)) anotar({ rodada: k, ...r });
  } finally { srv.fechar(); }
}
if (!o.controle) decidir(readFileSync(saida, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((r) => r.motor === o.motor));
