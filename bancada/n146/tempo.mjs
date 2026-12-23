// N146, tempo no Chrome com placa de vídeo. Um Chrome novo por tomada; cada rodada tem 4 tomadas espelhadas (V C C V | C V V C). Grava em JSONL e continua de onde parou.
// uso: node bancada/n146/tempo.mjs <saida.jsonl> [--frentes F146,F147] [--pistas cima1,tudo-caro,canhoes-198] [--cpu 4] [--rodadas 8] [--carga-max 10] [--esperar 0] [--minutos 0]
//      --resumo            só as contas          --controle igual|atraso   a base contra ela mesma (com 5 ms plantados por análise no lado C)
//      --esperar N         espera até N min a carga baixar, em vez de sair       --minutos N   não começa rodada nova depois de N min
//      no Windows, --carga-max não vale: a trava é --alheia-max 25 (% de CPU dos outros processos durante cada tomada; acima disso a rodada não conta)
//      --fumaca            um Chrome só, gestos curtos, os quatro lados: prova que o roteiro anda. O número dela não vale
// saída 0 = terminou; 1 = PIORA acima do ruído (no resumo); 2 = erro ou estado diferente entre V e C; 3 = recusou pela carga; 4 = o tempo do bloco acabou, falta rodada
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { med, montagensErradas, ordem, p95, resumir, rodadas } from "./contas.mjs";
import { WINDOWS, alheiaAgora, medidor } from "./cpu-alheia.mjs";
import { PECAS, abrir, botaoDoTema, chrome, clicar, dormir, hash, load1, mexer, mouse, pegar, servir, tecla, temas } from "./comum.mjs";
const { values: o, positionals: [saida] } = parseArgs({ allowPositionals: true, options: { frentes: { type: "string", default: "F146,F147" }, pistas: { type: "string", default: "cima1,tudo-caro,canhoes-198" }, cpu: { type: "string", default: "4" }, rodadas: { type: "string", default: "8" }, "carga-max": { type: "string", default: "10" }, "alheia-max": { type: "string", default: "25" }, esperar: { type: "string", default: "0" }, minutos: { type: "string", default: "0" }, segundos: { type: "string", default: "2" }, controle: { type: "string", default: "" }, resumo: { type: "boolean", default: false }, fumaca: { type: "boolean", default: false } } });
if (!saida || !["", "igual", "atraso"].includes(o.controle)) throw new Error("uso: node tempo.mjs <saida.jsonl> [opções]");
const inicio = Date.now(), QUADRO = 1000 / 60, frentes = o.frentes.split(","), lerLinhas = () => (existsSync(saida) ? readFileSync(saida, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
// F146: puxar cada peça por 2 s e soltar no vão; o Ctrl+Z devolve a pista
async function puxar({ page, cdp }, segundos) {
  const res = {}, regime = {}, estados = [], cru = {}; let valida = true; const inicial = await page.evaluate(() => n146.blocos());
  for (const tipo of Object.keys(PECAS)) {
    const caminho = await pegar(page, cdp, tipo); await dormir(300); await page.evaluate(async () => { await F.quadro(); F.eventos = []; F.quadros = []; });
    const envio = await mexer(cdp, caminho, segundos), d = await page.evaluate(async () => { const eventos = F.eventos, quadros = F.quadros; await F.quadro(); return { eventos, quadros }; });
    await mouse(cdp, "mouseReleased", caminho(envio.mandados - 1)); await page.evaluate(() => F.quadro());
    estados.push(hash(await page.evaluate(() => n146.blocos()))); await tecla(cdp, "z"); await page.evaluate(() => F.quadro());
    if ((await page.evaluate(() => n146.blocos())) !== inicial) throw new Error(`${tipo}: o Ctrl+Z não devolveu a pista`);
    const ev = d.eventos, vaos = d.quadros.slice(1).map((q, i) => q[0] - d.quadros[i][0]), ligados = ev.filter((e) => e.comEncontros).length;
    if (!ev.length || !vaos.length) throw new Error(`${tipo}: nenhum movimento ou quadro medido`);
    valida &&= ev.every((e) => e.real) && envio.vaoP95 <= 50;
    regime[tipo] = ligados >= 0.9 * ev.length ? "sempre" : ligados <= Math.max(1, 0.1 * ev.length) ? "nunca" : "misto";   // (a regra dos 8 ms: com e sem encontros, o trabalho é outro)
    Object.assign(res, { [`${tipo}: evento (ms)`]: med(ev.map((e) => e.ms)), [`${tipo}: entre quadros (ms)`]: med(vaos), [`${tipo}: entre quadros P95 (ms)`]: p95(vaos), [`${tipo}: quadros perdidos`]: vaos.reduce((s, v) => s + Math.max(0, Math.round(v / QUADRO) - 1), 0) });
    cru[tipo] = { movimentos: ev.length, juntados: ev.reduce((s, e) => s + e.juntos, 0), montagensPorMovimento: +(ev.reduce((s, e) => s + e.montagens, 0) / ev.length).toFixed(2), quadros: d.quadros.length, quadroMs: med(d.quadros.map((q) => q[1])), eventos: ev.map((e) => +e.ms.toFixed(2)), vaos: vaos.map((v) => +v.toFixed(1)), envio };
  }
  return { res, regime, estados, cru, valida };
}
// F147: girar, desfazer, refazer (e desfazer), trocar o tema e voltar. O primeiro lugar aquece e é descartado.
async function editar({ page, cdp }, lugares) {
  const l = [], estados = [];
  const acao = async (nome, k, tipo, gesto) => {
    await dormir(250); await page.evaluate(async (t) => { await F.quadro(); F.armar(t); }, tipo);   // (a camada pronta da pista é refeita 150 ms depois da mudança: fica fora)
    await gesto(); const r = await page.evaluate(() => F.medida); if (r.vezes !== 1) throw new Error(`${nome}: ${r.vezes} análises`);
    estados.push(hash(await page.evaluate(() => n146.estado()))); if (estados.at(-1) === estados.at(-2)) throw new Error(`${nome} ${k}: a ação não mudou nada`);
    if (k >= 0) l.push({ nome, k, ...r });
  };
  for (let k = -1; k < lugares; k++) {
    await page.evaluate(([i, n]) => n146.escolher(i, n), [k + 1, lugares + 1]);   // (o aquecimento é em OUTRO lugar: no mesmo, o primeiro girar medido já viria da montagem guardada)
    for (const [nome, t] of [["girar", "e"], ["desfazer", "z"], ["refazer", "y"], ["desfazer", "z"]]) await acao(nome, k, "keydown", () => tecla(cdp, t));
    const t = await temas(page, cdp);
    for (const id of [t.outro, t.atual]) { const p = await botaoDoTema(page, id); await acao("tema", k, "click", () => clicar(cdp, p)); }
    await page.evaluate(() => { document.getElementById("ed-temas").hidden = true; });
  }
  const res = {}, cru = {};
  for (const nome of ["girar", "desfazer", "refazer", "tema"]) { const x = l.filter((a) => a.nome === nome); res[`${nome}: até o quadro (ms)`] = med(x.map((a) => a.total)); res[`${nome}: análise (ms)`] = med(x.map((a) => a.analise)); cru[nome] = { montagens: x.map((a) => a.montagens), totais: x.map((a) => +a.total.toFixed(2)) }; }
  return { res, regime: {}, estados, cru, valida: true };
}
async function tomada(b, srv, frente, lado, pista, cpu, curta = false, antesDeFechar = null) {
  const p = await abrir(b, srv.origem, frente, o.controle ? "V" : lado, { pista });
  try {
    await p.cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    if (o.controle === "atraso" && lado === "C") await p.page.evaluate(() => { F.atraso = 5; });
    const r = frente === "F146" ? await puxar(p, curta ? 0.5 : Number(o.segundos)) : await editar(p, curta ? 1 : pista === "cima1" ? 6 : 2);
    if (p.erros.length) throw new Error("erro na página: " + p.erros.join("; "));
    const m = montagensErradas(frente, o.controle ? "V" : lado, r.cru); if (m.length) throw new Error(`${frente} ${lado}: montagens inesperadas em ${m.join(", ")}: ${curto(r.cru)}`);
    return r;
  } finally { await antesDeFechar?.(); await p.ctx.close(); }
}
const curto = (cru) => Object.entries(cru).map(([k, c]) => `${k} ${c.movimentos ? `${c.movimentos} mov., ${c.montagensPorMovimento} mont./mov.` : `mont. ${c.montagens.join("")}`}`).join("; ");
async function calma() {
  const ate = Date.now() + Number(o.esperar) * 60000;
  if (WINDOWS) { for (let x; (x = await alheiaAgora()) > Number(o["alheia-max"]);) { if (Date.now() >= ate) { console.log(`RECUSADA: outros processos em ${x}% da CPU`); return false; } await dormir(5000); } return true; }
  while (load1() >= Number(o["carga-max"])) { if (Date.now() >= ate) { console.log(`RECUSADA: load1 ${load1()} ≥ ${o["carga-max"]}. O que já foi gravado vale; rode de novo com folga.`); return false; } await dormir(10000); }
  return true;
}
function mostrar() {
  const linhas = lerLinhas(), r = resumir(linhas, Number(o.rodadas)), f = (x) => (x === null ? "?" : x.toFixed(2)); let c = "";
  for (const x of r) { if (x.celula !== c) console.log(`\n${c = x.celula} (${x.n} rodadas)`); console.log(`  ${x.veredito === "PIORA" ? ">>> PIORA <<< " : ""}${x.metrica}: ${f(x.base)} → ${f(x.candidata)}, ganho ${f(x.diferenca)}, ruído ${f(x.ruido)}, favoráveis ${x.favoraveis}/${x.n}, acima do ruído ${x.acima}/${x.n}${x.regime ? `, ENCONTROS DIFERENTES em ${x.regime} (não compare)` : ""}${x.veredito === "PIORA" ? "" : ` · ${x.veredito}`}`); }
  const de = (v) => r.filter((x) => x.veredito === v).map((x) => `${x.celula} ${x.metrica}`);
  console.log(`\nGANHO: ${de("GANHO").join(" | ") || "nenhum"}\nPIORA: ${de("PIORA").join(" | ") || "nenhuma"}`); if (de("PIORA").length) process.exitCode = 1;
}
if (o.resumo) mostrar();
else {
  mkdirSync(dirname(saida), { recursive: true }); const srv = await servir(frentes);
  try {
    if (o.fumaca) {
      const { b, info } = await chrome("placa"); console.log("fumaça:", JSON.stringify(info));
      try { for (const f of frentes) { const e = []; for (const lado of ["V", "C"]) { const r = await tomada(b, srv, f, lado, "cima1", 1, true); e.push(r.estados.join()); appendFileSync(saida, JSON.stringify({ fumaca: true, frente: f, lado, ...r }) + "\n"); console.log(f, lado, "|", curto(r.cru), "| encontros", JSON.stringify(r.regime)); } console.log(f, "estados V = C:", e[0] === e[1]); if (e[0] !== e[1]) process.exitCode = 2; } } finally { await b.close(); }
    } else laco: for (const frente of frentes) for (const pista of o.pistas.split(",")) for (const cpu of o.cpu.split(",").map(Number)) for (let rodada = 1; rodada <= Number(o.rodadas); rodada++) {
      const celula = `${frente}${o.controle ? "-" + o.controle : ""} ${pista} CPU ${cpu}x`; if (rodadas(lerLinhas()).has(`${celula}|${rodada}`)) continue;
      if (Number(o.minutos) && Date.now() - inicio > Number(o.minutos) * 60000) { console.log("o tempo do bloco acabou: rode o mesmo comando de novo"); process.exitCode = 4; break laco; }
      const tentativa = `${Date.now()}`, l = [];
      for (const [i, lado] of ordem(rodada).entries()) {
        if (!(await calma())) { process.exitCode = 3; break laco; }
        const antes = load1(), { b, info } = await chrome("placa");
        if (WINDOWS && !/RTX/.test(info.renderer)) { await b.close(); throw new Error("placa errada: " + info.renderer); }
        const medir = WINDOWS ? await medidor(b) : null;
        try { let cpuDosOutros = null; const r = await tomada(b, srv, frente, lado, pista, cpu, false, async () => { cpuDosOutros = medir && await medir(); });
          if (!r.valida) r.motivo = "envio irregular do mouse"; if (cpuDosOutros?.cpuAlheia > Number(o["alheia-max"])) { r.valida = false; r.motivo = `CPU alheia ${cpuDosOutros.cpuAlheia}%`; }
          const linha = { celula, rodada, tentativa, posicao: i + 1, lado, ...r, load1: [antes, load1()], ...cpuDosOutros, hora: new Date().toISOString(), ...info }; l.push(linha); appendFileSync(saida, JSON.stringify(linha) + "\n"); console.log(celula, `rodada ${rodada}.${i + 1} ${lado}${r.valida ? "" : " INVÁLIDA"} | ${curto(r.cru)} | load ${linha.load1} | alheia ${linha.cpuAlheia}% ${linha.motivo ?? ""}`); } finally { await b.close(); }
      }
      if (new Set(l.map((r) => r.estados.join())).size > 1) { console.log("ESTADO DIFERENTE entre V e C: pare e avise a liderança"); process.exitCode = 2; break laco; }
      if (!l.every((r) => r.valida)) console.log(`rodada ${rodada}: não conta; rode o mesmo comando de novo para refazê-la`);
    }
  } catch (e) { console.error(e); process.exitCode = 2; } finally { srv.fechar(); }
  if (!o.fumaca && process.exitCode !== 2) { const antes = process.exitCode; mostrar(); if (antes) process.exitCode = antes; }
}
