// F146: puxa todas as peças da biblioteca em todas as pistas, nos dois lados, e compara o estado depois de CADA movimento.
// uso: node prova.mjs <base> <cand> <semente> [--pistas a,b] [--pecas canhao,...] [--voltas 1] [--imagem] [--solto]
// Compara: posição, giro e parâmetros da peça, a pista montada, erros, avisos, cruzados, ligações, choques e rascunho; --imagem soma os comandos do canvas.
// Tudo por texto exato (-0, NaN e undefined contam), equivalente a Object.is em cada número.
// Reprova (sai com 1): qualquer diferença, menos a do choque no ar quando a peça puxada NÃO é canhão. Essa a tela não mostra
// (o editor só desenha o choque do canhão escolhido, e a escolhida é a peça puxada) e sai contada em `choqueForaDaTela`.
// --solto: relógio de verdade. Só descreve quantos movimentos mudam por causa das regras de 8 e 120 ms; sai sempre com 0.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { PECAS, TODAS, carregar, definicaoPara, h, mouseParaPonta, pista, pontas, sorteio, texto } from "./editor-falso.mjs";
const { values: o, positionals: a } = parseArgs({ allowPositionals: true, options: { pistas: { type: "string", default: ["vazia", ...TODAS].join() }, pecas: { type: "string", default: "" }, voltas: { type: "string", default: "1" }, imagem: { type: "boolean", default: false }, solto: { type: "boolean", default: false }, lado: { type: "boolean", default: false } } });
if (!o.lado) {
  const [base, cand, semente] = a;
  if (!semente) throw new Error("uso: node prova.mjs <base> <cand> <semente> [opções]");
  const rodar = (pasta) => new Promise((ok, erro) => {
    const f = spawn(process.execPath, [fileURLToPath(import.meta.url), pasta, semente, "--lado", "--pistas", o.pistas, "--pecas", o.pecas, "--voltas", o.voltas, ...(o.imagem ? ["--imagem"] : []), ...(o.solto ? ["--solto"] : [])], { stdio: ["ignore", "pipe", "inherit"] });
    const partes = []; f.stdout.on("data", (d) => partes.push(d)); f.on("error", erro);
    f.on("close", (c) => (c ? erro(new Error(`${pasta}: saiu com ${c}`)) : ok(Buffer.concat(partes).toString().trim().split("\n").map((l) => JSON.parse(l)))));
  });
  const [x, y] = await Promise.all([rodar(base), rodar(cand)]), dif = [], porCampo = {}, conta = { movimentos: 0, soltar: 0, primeiros: 0, comDoisDedos: 0, encaixes: 0, encaixesNoPrimeiro: 0, comChoque: 0, comErroIgual: 0, choqueForaDaTela: 0 }, montagens = [{}, {}];
  if (x.length !== y.length) dif.push(`número de estados: ${x.length} e ${y.length}`);
  x.forEach((p, i) => {
    const q = y[i] || {}; conta[p.passo === "soltar" ? "soltar" : "movimentos"]++; conta.comDoisDedos += !!p.dois; conta.primeiros += p.primeiro; conta.encaixes += p.encaixou; conta.encaixesNoPrimeiro += p.primeiro && p.encaixou; conta.comChoque += p.nChoques > 0; conta.comErroIgual += !!p.erro && p.erro === q.erro;
    [p, q].forEach((v, k) => { montagens[k][v.montagens] = (montagens[k][v.montagens] || 0) + 1; });
    for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) {
      if (k === "montagens" || p[k] === q[k]) continue;
      if (["choques", "avisosDoChoque", "nChoques"].includes(k) && p.tipo !== "canhao") { if (k === "choques") conta.choqueForaDaTela++; continue; }
      porCampo[k] = (porCampo[k] || 0) + 1;
      if (dif.length < 6) dif.push({ i, onde: [p.pista, p.tipo, p.passo], k, base: String(p[k]).slice(0, 160), cand: String(q[k]).slice(0, 160) });
    }
  });
  console.log(JSON.stringify({ semente, relogio: o.solto ? "solto" : "fixo", pistas: o.pistas, ...conta, montagensPorMovimento: { base: montagens[0], cand: montagens[1] }, porCampo, diferentes: Object.values(porCampo).reduce((s, n) => s + n, 0) + (x.length !== y.length), dif }));
  process.exit(!o.solto && dif.length ? 1 : 0);
}
// ---------- um lado ----------
const [pasta, semente] = a, { E, B, R, conta, ev, imagem } = await carregar(pasta, { relogioFixo: !o.solto });
const { rnd, ri } = sorteio(semente), GIRO = 45;   // (GIRO_DO_EDITOR)
const saida = [], filtro = o.pecas ? new Set(o.pecas.split(",")) : null;
for (const id of o.pistas.split(",")) for (const { tipo, extra } of PECAS(B)) for (let volta = 0; volta < Number(o.voltas); volta++) {
  if (filtro && !filtro.has(tipo)) continue;
  const vazia = id === "vazia", def = definicaoPara(vazia ? { nome: "vazia", tema: "natal", blocos: [], jogo: "2.97" } : pista(id, B), tipo, B, vazia);
  // (nas pistas prontas quase toda ponta está ocupada: três peças a menos abrem pontas livres para o ímã)
  for (let k = 0; k < 3; k++) { const c = def.blocos.filter((b) => !B.BLOCOS[b.tipo].unico); if (c.length > 3) { const fora = c[ri(c.length)]; def.blocos = def.blocos.filter((b) => b !== fora); } }
  E.abrirDefinicao(def); E.encontros = rnd() < 0.15 ? 20 : 0;   // (20: a regra dos 8 ms já desligou os encontros)
  const ps = pontas(E.rascunho.blocos, B), zonas = E.analise.pista.zonas, z = [0.2, 0.45, 1][ri(3)];
  const livres = ps.filter((p) => !ps.some((q) => q.id !== p.id && Math.hypot(q.k.p[0] - p.k.p[0], q.k.p[1] - p.k.p[1]) < 40));
  // O destino do mouse, no mundo
  const longe = () => [E.cam.x + (rnd() - 0.5) * 900 / z, E.cam.y + (rnd() - 0.5) * 500 / z];
  const naPonta = (folga) => {
    if (B.BLOCOS[tipo].solto) { if (!zonas.length) return longe(); const q = zonas[ri(zonas.length)].poligono, m = q.reduce((t, v) => [t[0] + v[0] / q.length, t[1] + v[1] / q.length], [0, 0]); return [m[0] + (rnd() - 0.5) * folga, m[1] + (rnd() - 0.5) * folga]; }
    for (let k = 0; k < 20 && ps.length; k++) { const l = livres.length && rnd() < 0.75 ? livres : ps, p = l[ri(l.length)], w = mouseParaPonta(tipo, extra, p.lado, p.k.p, GIRO, B); if (w) return [w[0] + (rnd() - 0.5) * folga / z, w[1] + (rnd() - 0.5) * folga / z]; }
    return longe();
  };
  // (o empate: o mesmo tanto de duas pontas do mesmo lado, as mais próximas entre si de um sorteio)
  const empate = () => {
    const p = ps[ri(ps.length || 1)]; if (!p || B.BLOCOS[tipo].solto) return naPonta(0);
    let q = null, d = Infinity; for (const u of ps) { if (u === p || u.lado !== p.lado || u.id === p.id) continue; const e = Math.hypot(u.k.p[0] - p.k.p[0], u.k.p[1] - p.k.p[1]); if (e < d) { d = e; q = u; } }
    return (q && mouseParaPonta(tipo, extra, p.lado, [(p.k.p[0] + q.k.p[0]) / 2, (p.k.p[1] + q.k.p[1]) / 2], GIRO, B)) || naPonta(0);
  };
  // Metade dos gestos já encaixa no PRIMEIRO movimento, o que a análise ainda não conhece
  const roteiro = [rnd() < 0.5 ? () => naPonta(40) : longe, () => naPonta(40), () => naPonta(0), empate, "fora", () => naPonta(80), () => naPonta(20), longe];
  // DOIS DEDOS: um arrasta uma peça parada, outro puxa a nova, sem quadro no meio
  const dois = rnd() < 0.25 && !vazia;
  E.cam.zoom = z; E.marcados = new Set();
  if (dois) {
    const b = E.rascunho.blocos.find((q) => { const f = E.infoDe(q.id)?.formas[0]; if (!f || rnd() < 0.7) return false; const m = f.reduce((t, v) => [t[0] + v[0] / f.length, t[1] + v[1] / f.length], [0, 0]); [E.cam.x, E.cam.y] = m; return E.blocoEm(...m) === q.id; });
    if (b) { const [x, y] = E.paraTela(E.cam.x, E.cam.y); ev("pointerdown", x, y, { shiftKey: true }); }
  }
  const de = new PointerEvent("pointerdown", { clientX: 5, clientY: 5 }); if (!dois) dispatchEvent(de);
  E.comecarArrasteDaBiblioteca(tipo, de, extra);
  const antes = E.rascunho.blocos.length; let primeiro = true, x = 0, y = 0;
  roteiro.forEach((alvo, passo) => {
    R.agora += rnd() < 0.2 ? 130 : 17;
    if (alvo === "fora") { x = ri(1280); y = 790; }   // (em cima da biblioteca, fora da área)
    else { const w = alvo(); if (!dois) { [E.cam.x, E.cam.y] = [w[0] + (rnd() - 0.5) * 400 / z, w[1] + (rnd() - 0.5) * 200 / z]; } [x, y] = E.paraTela(...w); }
    const m0 = conta.montagens; let erro = "";
    try { ev("pointermove", x, y); } catch (e) { erro = e.message; }
    const an = E.analise, novo = E.rascunho.blocos.length > antes ? E.rascunho.blocos.at(-1) : null, { msDosEncontros, ...p } = an.pista, doChoque = an.avisos.filter((v) => v.choque);
    saida.push(JSON.stringify({ pista: id, tipo, passo, primeiro, dois: E.arraste?.tipo === "mover", erro, montagens: conta.montagens - m0, encaixou: !!novo && an.ligacoes.some(([u, v]) => u === novo.id || v === novo.id),
      lugar: novo ? texto([novo.x, novo.y, novo.params]) : "nenhum", peca: h(p), erros: h([an.ok, an.erros, [...an.cruzados], an.foraDoCampo]), avisos: h(an.avisos.filter((v) => !v.choque)), ligacoes: h(an.ligacoes),
      nChoques: an.choques.length, choques: h(an.choques), avisosDoChoque: h(doChoque), rascunho: h(E.rascunho.blocos), ...(o.imagem ? { tela: imagem() } : {}) }));
    primeiro = false;
  });
  R.agora += 17; ev("pointerup", x, y); const an = E.analise, { msDosEncontros, ...p } = an.pista;
  saida.push(JSON.stringify({ pista: id, tipo, passo: "soltar", primeiro: false, erro: "", montagens: "soltar", encaixou: false, lugar: "", peca: h(p), erros: h([an.ok, an.erros, an.avisos]), nChoques: an.choques.length, choques: h(an.choques), rascunho: h(E.rascunho.blocos) }));
}
process.stdout.write(saida.join("\n") + "\n");
