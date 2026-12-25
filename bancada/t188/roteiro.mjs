// T188: paridade v2.97 (d0b95eca) vs candidata (d9377623) em celular e tablet com toque real pelo CDP.
// Lados: V (base), V2 (base de novo: ruído), C (candidata), X (1 pixel plantado),
//        G (1 gesto com 1 px de diferença), M (erro plantado no editor/física).
// uso: node bancada/t188/roteiro.mjs <g1|g2|g3|g4|g5> <saida.jsonl> --tela <chave> --pista <cima1|tudo-caro> [--png <pasta>]
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./png.mjs";
import {
  CAND, TELAS, abrirPagina, abrirPista, arrastarDedo, chrome, esconderAba,
  foto, gerarCodigoPista, mostrarAba, pontoElemento, rodar, servir,
  tocar, tocarPonto, toque, toqueDuplo, toqueLongo,
} from "./comum.mjs";

const { values: o, positionals: [grupo, saida] } = parseArgs({
  allowPositionals: true,
  options: {
    tela: { type: "string", default: "cel390-pe" },
    pista: { type: "string", default: "cima1" },
    png: { type: "string", default: "" },
  },
});

const telaCfg = TELAS[o.tela];
if (!telaCfg) throw new Error(`tela desconhecida: ${o.tela}`);
writeFileSync(saida, "");
const anotar = (x) => appendFileSync(saida, JSON.stringify({ grupo, tela: o.tela, pista: o.pista, dpr: telaCfg.dpr, candidata: CAND, ...x }) + "\n");
const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

async function alvoNaArea(page, p0, dx, dy) {
  const a = await page.evaluate(() => i160.areaLivre());
  const tx = clamp(p0[0] + dx, a.x1 + 10, a.x2 - 10);
  const ty = clamp(p0[1] + dy, a.y1 + 10, a.y2 - 10);
  // Se o clamp reduziu demais o deslocamento, inverte o sentido para escapar do ímã.
  const fx = Math.abs(tx - p0[0]) < Math.abs(dx) * 0.6 ? clamp(p0[0] - dx, a.x1 + 10, a.x2 - 10) : tx;
  const fy = Math.abs(ty - p0[1]) < Math.abs(dy) * 0.6 ? clamp(p0[1] - dy, a.y1 + 10, a.y2 - 10) : ty;
  return [fx, fy];
}

async function acharVazio(page) {
  let pt = await page.evaluate(() => i160.pontoVazio());
  if (pt) return pt;
  await page.evaluate(() => { i160.verTudo(); const c = i160.cam(); i160.setCam(c[0], c[1], c[2] * 0.7); });
  await rodar(page, 2);
  pt = await page.evaluate(() => i160.pontoVazio());
  if (pt) return pt;
  const a = await page.evaluate(() => i160.areaLivre());
  return [a.x1 + 14, a.y1 + 14];
}

async function puxarDaBiblioteca(p, seletor, destino, { soltar = true, id = 1 } = {}) {
  const { page, cdp } = p;
  const ini = await pontoElemento(page, seletor);
  const a = await page.evaluate(() => i160.areaLivre());
  // .ed-peca-h tem touch-action: pan-x no toque: puxar primeiro na vertical para sair da prateleira sem virar rolagem lateral.
  const meio = [ini[0], clamp(Math.min(ini[1] - 75, (a.y1 + a.y2) / 2), a.y1 + 12, a.y2 - 12)];
  await toque(cdp, "touchStart", [{ x: ini[0], y: ini[1], id }]);
  await rodar(page, 1);
  for (let k = 1; k <= 4; k++) {
    const y = ini[1] + ((meio[1] - ini[1]) * k) / 4;
    await toque(cdp, "touchMove", [{ x: ini[0], y, id }]);
    await rodar(page, 1);
  }
  for (let k = 1; k <= 5; k++) {
    const x = meio[0] + ((destino[0] - meio[0]) * k) / 5;
    const y = meio[1] + ((destino[1] - meio[1]) * k) / 5;
    await toque(cdp, "touchMove", [{ x, y, id }]);
    await rodar(page, 1);
  }
  if (soltar) {
    await toque(cdp, "touchEnd", [{ x: destino[0], y: destino[1], id }]);
    await rodar(page, 2);
  }
}

async function apagarUmaPecaSeCheia(p) {
  const { page } = p;
  if ((await page.evaluate(() => i160.quantas())) < 200) return false;
  const id = await page.evaluate(() => i160.mirarLivre(0, 1, 0.3));
  await rodar(page, 2);
  const p0 = await page.evaluate((id) => i160.pegavel(id), id);
  exigir(p0, "apagar peça para abrir vaga: sem ponto pegável");
  const bib = await page.evaluate(() => {
    const r = document.getElementById("ed-biblioteca").getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  await arrastarDedo(p, p0, bib, 6);
  exigir((await page.evaluate(() => i160.quantas())) < 200, "arrastar para biblioteca não apagou peça");
  return true;
}

// ---------- GRUPO 1: gestos básicos no editor com toque ----------
async function g1(p, l) {
  const { page, cdp } = p, f = (n, opt) => foto(p, n, l, opt), ler = (fn, a) => page.evaluate(fn, a);
  const desvio = p.desvioGesto || 0;
  await abrirPista(page, o.pista);
  await f("pista aberta");

  // 1. Escolher peça por toque
  const id = await ler(() => i160.mirarLivre(0, 1, 0.35));
  await rodar(page, 2);
  const p0 = await ler((id) => i160.pegavel(id), id);
  exigir(p0, "escolher peça: sem ponto pegável");
  await tocarPonto(p, p0);
  exigir((await ler(() => i160.marcados())).includes(id), "toque não escolheu a peça");
  await f("peça escolhida por toque");

  // 2. Barras do painel com o dedo (#ed-opcoes-lado)
  const btSel = "#ed-opcoes-lado .ed-opcao-botao";
  await tocar(p, btSel);
  const sliderSel = "#ed-opcoes-lado .ed-opcao-slider:not([hidden]) input[type=range]";
  exigir(await ler((s) => !!document.querySelector(s), sliderSel), "barra do painel não abriu");
  await f("barra do painel aberta");
  const valAntes = await ler((s) => document.querySelector(s).value, sliderSel);
  const rectSlider = await ler((s) => {
    const r = document.querySelector(s).getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }, sliderSel);
  const sy = rectSlider.top + rectSlider.height / 2;
  const xIni = rectSlider.left + rectSlider.width * 0.25;
  const xFim = rectSlider.left + rectSlider.width * 0.85;
  await arrastarDedo(p, [xIni, sy], [xFim, sy], 5);
  const valDepois = await ler((s) => document.querySelector(s).value, sliderSel);
  // Se o valor inicial já estava no topo da faixa, arrasta para o outro lado
  if (valDepois === valAntes) {
    await arrastarDedo(p, [xFim, sy], [rectSlider.left + rectSlider.width * 0.12, sy], 5);
  }
  const valFinal = await ler((s) => document.querySelector(s).value, sliderSel);
  exigir(valFinal !== valAntes, `barra do painel não mudou valor (${valAntes})`);
  await f("barra do painel arrastada");
  await tocar(p, "#ed-desfazer-toque");

  // 3. Arrastar peça com um dedo (desliga o ímã brevemente se necessário? Mantém ímã ligado para testar ima-grade!)
  await ler((id) => { i160.soltarEscolha(); i160.mirarBloco(id, 0.35); }, id);
  await rodar(page, 2);
  const pArr = await ler((id) => i160.pegavel(id), id);
  exigir(pArr, "arrastar peça: sem ponto pegável");
  const lAntes = await ler((id) => i160.lugar(id), id);
  const pDest = await alvoNaArea(page, pArr, 82 + desvio, -32);
  await arrastarDedo(p, pArr, pDest, 6, { soltar: false });
  const aMeio = await ler(() => i160.arraste());
  exigir(aMeio && aMeio.tipo === "mover" && aMeio.moveu, `arrasto peça falhou: ${JSON.stringify(aMeio)}`);
  await f("arrasto peça, meio");
  await toque(cdp, "touchEnd", [{ x: pDest[0], y: pDest[1], id: 1 }]);
  await rodar(page, 2);
  const lDepois = await ler((id) => i160.lugar(id), id);
  exigir(lDepois[0] !== lAntes[0] || lDepois[1] !== lAntes[1], "peça não mudou de lugar após arrasto");
  await f("arrasto peça, solta");
  await tocar(p, "#ed-desfazer-toque");

  // 4. Selecionar e arrastar grupo com o dedo (#ed-grupo-toque)
  // Registra se #ed-opcoes-lado cobriu #ed-grupo-toque com peça selecionada (bug pré-existente em celular deitado), depois desmarca tocando no vazio.
  const grupoCobertoComSelecao = await ler(() => {
    const e = document.getElementById("ed-grupo-toque");
    const r = e.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !(r.width && r.height && hit && e.contains(hit));
  });
  await ler(() => i160.soltarEscolha());
  await rodar(page, 2);
  const rg = await ler(() => i160.retanguloGrupo());
  await rodar(page, 2);
  await tocar(p, "#ed-grupo-toque");
  exigir(await ler(() => i160.dedosEPinca().grupoNoToque), "botão grupo no toque não acendeu");
  await arrastarDedo(p, rg.de, rg.para, 6, { soltar: false });
  await f("retângulo de grupo");
  await toque(cdp, "touchEnd", [{ x: rg.para[0], y: rg.para[1], id: 1 }]);
  await rodar(page, 2);
  const marcs = await ler(() => i160.marcados());
  exigir(marcs.length >= 2, `seleção em grupo pegou só ${marcs.length} peças`);
  await f("grupo selecionado");
  await ler((id) => i160.mirarBloco(id, 0.28), marcs[0]);
  await rodar(page, 2);
  const pG = await ler((id) => i160.pegavel(id), marcs[0]);
  exigir(pG, "arrastar grupo: sem ponto pegável");
  const pGDest = await alvoNaArea(page, pG, 76, 26);
  await arrastarDedo(p, pG, pGDest, 6, { soltar: false });
  const aGrupo = await ler(() => i160.arraste());
  exigir(aGrupo && aGrupo.tipo === "mover" && aGrupo.moveu && aGrupo.ids >= 2, `arrasto grupo falhou: ${JSON.stringify(aGrupo)}`);
  await f("arrasto grupo, meio");
  await toque(cdp, "touchEnd", [{ x: pGDest[0], y: pGDest[1], id: 1 }]);
  await rodar(page, 2);
  await f("arrasto grupo, solta");
  await tocar(p, "#ed-desfazer-toque");

  // 5. Puxar da biblioteca com o dedo (reta + ligacao) e arrastar alça ponta da ligacao com o dedo
  const apagou = await apagarUmaPecaSeCheia(p);
  if (apagou) await f("peça apagada na biblioteca");
  await tocar(p, '.ed-aba[data-grupo="Pista"]');
  const area = await ler(() => i160.areaLivre());
  const centro = [(area.x1 + area.x2) / 2, (area.y1 + area.y2) / 2];
  const nAntes = await ler(() => i160.quantas());
  await puxarDaBiblioteca(p, '.ed-peca-h[data-tipo="reta"]', centro, { soltar: false });
  exigir((await ler(() => i160.quantas())) === nAntes + 1, "peça reta da biblioteca não entrou");
  await f("biblioteca reta na mão");
  await toque(cdp, "touchEnd", [{ x: centro[0], y: centro[1], id: 1 }]);
  await rodar(page, 2);
  await f("biblioteca reta solta");
  await tocar(p, "#ed-desfazer-toque");

  // Puxa Ligação e arrasta a alça verde (ponta) com o dedo (única alça ativa quando ehCelular=true)
  await puxarDaBiblioteca(p, '.ed-peca-h[data-tipo="ligacao"]', centro);
  const ligId = await ler(() => i160.blocoPorTipo("ligacao"));
  exigir(ligId !== null, "ligação não entrou da biblioteca");
  await ler((id) => { i160.marcar(id); i160.mirarBloco(id, 0.25); }, ligId);
  await rodar(page, 2);
  let alcas = await ler(() => i160.alcas());
  let ponta = alcas.find((a) => a.tipo === "ponta");
  exigir(ponta, `sem alça ponta na ligação: ${JSON.stringify(alcas)}`);
  await ler((m) => i160.mirarPonto(m[0], m[1], 0.25), ponta.mundo);
  await rodar(page, 2);
  alcas = await ler(() => i160.alcas());
  ponta = alcas.find((a) => a.tipo === "ponta");
  const paramsLigAntes = await ler((id) => i160.paramsDe(id), ligId);
  const pontaDest = await alvoNaArea(page, ponta.tela, 32, -24);
  await arrastarDedo(p, ponta.tela, pontaDest, 6, { soltar: false });
  const aAlca = await ler(() => i160.arraste());
  exigir(aAlca && aAlca.tipo === "alca", `arrasto alça falhou: ${JSON.stringify(aAlca)}`);
  await f("alça ponta, meio");
  await toque(cdp, "touchEnd", [{ x: pontaDest[0], y: pontaDest[1], id: 1 }]);
  await rodar(page, 2);
  const paramsLigDepois = await ler((id) => i160.paramsDe(id), ligId);
  exigir(paramsLigDepois.fim_x !== paramsLigAntes.fim_x || paramsLigDepois.fim_y !== paramsLigAntes.fim_y, "alça não mudou ligação");
  await f("alça ponta, solta");
  await tocar(p, "#ed-desfazer-toque");
  await tocar(p, "#ed-desfazer-toque");

  // 6. Mover a vista (pan) com um dedo no vazio (+desvio de 1 px para controle G!)
  const pVazio = await acharVazio(page);
  const camAntes = await ler(() => i160.cam());
  const panDest = await alvoNaArea(page, pVazio, 34 + desvio, -20);
  await arrastarDedo(p, pVazio, panDest, 6);
  const camDepois = await ler(() => i160.cam());
  exigir(camDepois[0] !== camAntes[0] || camDepois[1] !== camAntes[1], "pan no vazio não moveu câmera");
  await f("vista movida com um dedo");

  // 7. Pinça para zoom (2 dedos)
  const aP = await ler(() => i160.areaLivre());
  const cx = (aP.x1 + aP.x2) / 2, cy = (aP.y1 + aP.y2) / 2;
  const dx0 = Math.min(35, (aP.x2 - aP.x1) * 0.12);
  const dx1 = Math.min(80, (aP.x2 - aP.x1) * 0.30);
  const z0 = (await ler(() => i160.cam()))[2];
  await toque(cdp, "touchStart", [{ x: cx - dx0, y: cy, id: 1 }]);
  await rodar(page, 1);
  await toque(cdp, "touchStart", [{ x: cx - dx0, y: cy, id: 1 }, { x: cx + dx0, y: cy, id: 2 }]);
  await rodar(page, 1);
  for (let k = 1; k <= 5; k++) {
    const d = dx0 + ((dx1 - dx0) * k) / 5;
    await toque(cdp, "touchMove", [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }]);
    await rodar(page, 1);
  }
  const zIn = (await ler(() => i160.cam()))[2];
  exigir(zIn > z0 * 1.15, `pinça zoom-in não aumentou zoom: ${z0} -> ${zIn}`);
  await f("pinça zoom in");
  for (let k = 1; k <= 5; k++) {
    const d = dx1 - ((dx1 - dx0 * 0.8) * k) / 5;
    await toque(cdp, "touchMove", [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }]);
    await rodar(page, 1);
  }
  await toque(cdp, "touchEnd", [{ x: cx + dx0 * 0.8, y: cy, id: 2 }]);
  await rodar(page, 1);
  await toque(cdp, "touchEnd", [{ x: cx - dx0 * 0.8, y: cy, id: 1 }]);
  await rodar(page, 2);
  const zOut = (await ler(() => i160.cam()))[2];
  exigir(zOut < zIn * 0.85, `pinça zoom-out não reduziu zoom: ${zIn} -> ${zOut}`);
  const dp = await ler(() => i160.dedosEPinca());
  exigir(dp.dedos === 0 && !dp.pinca, `pinça deixou estado preso: ${JSON.stringify(dp)}`);
  await f("pinça zoom out");

  // 8. Toque duplo e toque longo (confirma que editor não usa gesto especial nem abre menu de contexto)
  const pV2 = await acharVazio(page);
  await toqueDuplo(p, pV2);
  const ctxBloq = await toqueLongo(p, pV2);
  exigir(ctxBloq, "toque longo (contextmenu) não foi bloqueado no canvas");
  await f("após toque duplo e longo");
  return { ehCelular: dp.ehCelular, alcasCelular: alcas.map((a) => a.tipo), ctxBloq, grupoCobertoComSelecao };
}

// ---------- GRUPO 2: 2 dedos no arrasto, 2º dedo entra/sai, pointercancel, girar tela no meio ----------
async function g2(p, l) {
  const { page, cdp } = p, f = (n, opt) => foto(p, n, l, opt), ler = (fn, a) => page.evaluate(fn, a);
  const desvio = p.desvioGesto || 0;
  await abrirPista(page, o.pista);

  // 1. Dois dedos no meio de um arrasto de peça + 2º dedo entra e sai
  const id = await ler(() => i160.mirarLivre(0, 1, 0.35));
  await rodar(page, 2);
  const p0 = await ler((id) => i160.pegavel(id), id);
  exigir(p0, "g2 arrasto 2 dedos: sem ponto pegável");
  const l0 = await ler((id) => i160.lugar(id), id);
  const p1 = await alvoNaArea(page, p0, 82, -28);
  await arrastarDedo(p, p0, p1, 5, { soltar: false, id: 1 });
  exigir((await ler(() => i160.arraste()))?.moveu, "g2: peça não começou a mover");
  await f("arrasto antes do 2o dedo");

  // Entra o 2º dedo dentro da área livre
  const a = await ler(() => i160.areaLivre());
  const d2Ini = [clamp(p1[0] + 70, a.x1 + 12, a.x2 - 12), clamp(p1[1] + 20, a.y1 + 12, a.y2 - 12)];
  if (Math.hypot(d2Ini[0] - p1[0], d2Ini[1] - p1[1]) < 35) d2Ini[0] = clamp(p1[0] - 70, a.x1 + 12, a.x2 - 12);
  await toque(cdp, "touchStart", [{ x: p1[0], y: p1[1], id: 1 }, { x: d2Ini[0], y: d2Ini[1], id: 2 }]);
  await rodar(page, 1);
  const estPinca = await ler(() => i160.dedosEPinca());
  exigir(estPinca.pinca && estPinca.dedos === 2 && !estPinca.arraste, `2o dedo não virou pinça: ${JSON.stringify(estPinca)}`);
  const lVoltou = await ler((id) => i160.lugar(id), id);
  exigir(lVoltou[0] === l0[0] && lVoltou[1] === l0[1] && lVoltou[2] === l0[2], `peça não voltou ao lugar original: ${l0} vs ${lVoltou}`);

  // Move ambos afastando
  const p1b = [clamp(p1[0] - 15, a.x1 + 8, a.x2 - 8), p1[1]];
  const d2b = [clamp(d2Ini[0] + 15, a.x1 + 8, a.x2 - 8), d2Ini[1]];
  await toque(cdp, "touchMove", [{ x: p1b[0], y: p1b[1], id: 1 }, { x: d2b[0], y: d2b[1], id: 2 }]);
  await rodar(page, 2);
  await f("2o dedo entrou (pinça)");

  // 2º dedo sai, 1º dedo continua e mexe sozinho
  await toque(cdp, "touchEnd", [{ x: d2b[0], y: d2b[1], id: 2 }]);
  await rodar(page, 1);
  const estSaiu = await ler(() => i160.dedosEPinca());
  exigir(estSaiu.dedos === 1 && !estSaiu.pinca && !estSaiu.arraste, `2o dedo saiu com estado estranho: ${JSON.stringify(estSaiu)}`);
  const p1c = [clamp(p1b[0] + 14, a.x1 + 8, a.x2 - 8), clamp(p1b[1] + 8, a.y1 + 8, a.y2 - 8)];
  await toque(cdp, "touchMove", [{ x: p1c[0], y: p1c[1], id: 1 }]);
  await rodar(page, 2);
  await f("2o dedo saiu, 1o mexeu");

  // 2º dedo entra de novo (id: 3) -> nova pinça (+desvio px no lado G!)
  const d3Ini = [clamp(d2b[0], a.x1 + 12, a.x2 - 12), d2b[1]];
  await toque(cdp, "touchStart", [{ x: p1c[0], y: p1c[1], id: 1 }, { x: d3Ini[0], y: d3Ini[1], id: 3 }]);
  await rodar(page, 1);
  const d3Fim = [clamp(d3Ini[0] - 16 + desvio, a.x1 + 8, a.x2 - 8), d3Ini[1]];
  await toque(cdp, "touchMove", [{ x: p1c[0], y: p1c[1], id: 1 }, { x: d3Fim[0], y: d3Fim[1], id: 3 }]);
  await rodar(page, 2);
  await f("2o dedo entrou de novo");

  // Solta os dois dedos
  await toque(cdp, "touchEnd", [{ x: d3Fim[0], y: d3Fim[1], id: 3 }]);
  await rodar(page, 1);
  await toque(cdp, "touchEnd", [{ x: p1c[0], y: p1c[1], id: 1 }]);
  await rodar(page, 2);
  const estFimPinca = await ler(() => i160.dedosEPinca());
  exigir(estFimPinca.dedos === 0 && !estFimPinca.pinca, `dedos presos no fim da pinça: ${JSON.stringify(estFimPinca)}`);
  await f("após 2 dedos entra e sai");

  // 2. pointercancel no meio de um arrasto de peça
  const id2 = await ler(() => i160.mirarLivre(1, 2, 0.35));
  await rodar(page, 2);
  const q0 = await ler((id) => i160.pegavel(id), id2);
  exigir(q0, "g2 pointercancel: sem ponto pegável");
  const lAntesCancel = await ler((id) => i160.lugar(id), id2);
  const histAntesCancel = await ler(() => i160.historico());
  const q1 = await alvoNaArea(page, q0, 82, 26);
  await arrastarDedo(p, q0, q1, 5, { soltar: false, id: 1 });
  exigir((await ler(() => i160.arraste()))?.moveu, "g2 pointercancel: não moveu");
  await toque(cdp, "touchCancel", []);
  await rodar(page, 2);
  const estAposCancel = await ler(() => i160.dedosEPinca());
  const lAposCancel = await ler((id) => i160.lugar(id), id2);
  const histAposCancel = await ler(() => i160.historico());
  await f("após pointercancel no arrasto");

  // 3. pointercancel no meio de arrasto da biblioteca
  await apagarUmaPecaSeCheia(p);
  await tocar(p, '.ed-aba[data-grupo="Pista"]');
  const aBib = await ler(() => i160.areaLivre());
  const nAntesBib = await ler(() => i160.quantas());
  await puxarDaBiblioteca(p, '.ed-peca-h[data-tipo="reta"]', [(aBib.x1 + aBib.x2) / 2, (aBib.y1 + aBib.y2) / 2], { soltar: false, id: 1 });
  exigir((await ler(() => i160.quantas())) === nAntesBib + 1, "g2 biblioteca: peça não entrou antes do cancel");
  await toque(cdp, "touchCancel", []);
  await rodar(page, 2);
  exigir((await ler(() => i160.quantas())) === nAntesBib, "g2 biblioteca: pointercancel não removeu a peça");
  await f("após pointercancel na biblioteca");

  // 4. Girar a tela no meio de um arrasto
  const id3 = await ler(() => i160.mirarLivre(0, 2, 0.35));
  await rodar(page, 2);
  const r0 = await ler((id) => i160.pegavel(id), id3);
  exigir(r0, "g2 girar: sem ponto pegável");
  const r1 = await alvoNaArea(page, r0, 76, -24);
  await arrastarDedo(p, r0, r1, 5, { soltar: false, id: 1 });
  exigir((await ler(() => i160.arraste()))?.moveu, "g2 girar: não moveu antes de girar");
  await page.setViewportSize({ width: telaCfg.height, height: telaCfg.width });
  await rodar(page, 3);
  await f("girada no meio do arrasto");
  const aGir = await ler(() => i160.areaLivre());
  const r2 = [clamp(r1[0] + 18 + desvio, aGir.x1 + 10, aGir.x2 - 10), clamp(r1[1] + 10, aGir.y1 + 10, aGir.y2 - 10)];
  await toque(cdp, "touchMove", [{ x: r2[0], y: r2[1], id: 1 }]);
  await rodar(page, 1);
  await toque(cdp, "touchEnd", [{ x: r2[0], y: r2[1], id: 1 }]);
  await rodar(page, 2);
  exigir(!(await ler(() => i160.arraste())), "g2 girar: arrasto não encerrou após girar");
  await f("arrasto solto após girar");
  await page.setViewportSize({ width: telaCfg.width, height: telaCfg.height });
  await rodar(page, 3);
  await f("girada de volta");

  return {
    pointerCancelPeca: {
      estAposCancel,
      moveuEFicouSemVoltar: lAposCancel[0] !== lAntesCancel[0] || lAposCancel[1] !== lAntesCancel[1],
      historicoMudou: histAposCancel[0] !== histAntesCancel[0],
    },
  };
}

// ---------- GRUPO 3: teclado virtual (campo de código e de nome focados, tela encolhe) ----------
async function g3(p, l) {
  const { page, cdp } = p, f = (n, opt) => foto(p, n, l, opt), ler = (fn, a) => page.evaluate(fn, a);
  const desvio = p.desvioGesto || 0;
  const codigo = await gerarCodigoPista(page, o.pista);

  // 1. Campo de código na tela inicial (.ext-campo) focado + tela encolhe
  await ler(async () => { const e = document.getElementById("ed-lista"); e.style.display = "none"; await F.pintar(); e.style.display = ""; await F.pintar(); });
  await tocar(p, ".ext-campo");
  exigir(await ler(() => document.activeElement === document.querySelector(".ext-campo")), "campo de código não recebeu foco");
  await page.setViewportSize({ width: telaCfg.width, height: telaCfg.tecladoH });
  await rodar(page, 2);
  await cdp.send("Input.insertText", { text: codigo });
  await rodar(page, 2);
  await f("teclado aberto no campo de código", { manterFoco: true });
  // Fecha teclado (restaura altura) e abre a pista
  await page.setViewportSize({ width: telaCfg.width, height: telaCfg.height });
  await rodar(page, 2);
  await f("teclado fechado com código colado");
  await tocar(p, ".ext-abrir button");
  exigir(await ler(() => !document.getElementById("ed-construcao").hidden), "código não abriu a pista");
  await f("pista aberta pelo código");

  // Pequeno pan com +desvio px para garantir controle G (1 px de gesto)
  const pv = await acharVazio(page);
  const pd = await alvoNaArea(page, pv, 20 + desvio, -12);
  await arrastarDedo(p, pv, pd, 4);
  await f("pan antes de gerar código");

  // 2. Campo de nome da pista e autor focados + tela encolhe (janela Gerar código)
  await tocar(p, "#ed-salvar");
  exigir(await ler(() => !document.getElementById("nomes-externo").hidden), "janela de nomes não abriu");
  await tocar(p, "#nomes-pista");
  await page.setViewportSize({ width: telaCfg.width, height: telaCfg.tecladoH });
  await rodar(page, 2);
  await ler(() => document.getElementById("nomes-pista").select());
  await cdp.send("Input.insertText", { text: "Pista Toque" });
  await rodar(page, 2);
  await f("teclado aberto no nome da pista", { manterFoco: true });

  await tocar(p, "#nomes-autor");
  await ler(() => document.getElementById("nomes-autor").select());
  await cdp.send("Input.insertText", { text: "Bancada" });
  await rodar(page, 2);
  await f("teclado aberto no autor", { manterFoco: true });

  // Em telas deitadas muito baixas (ex.: 740x195 com teclado), .centro-ext não rola e #nomes-ok sai abaixo da viewport.
  const okAlcanceComTeclado = await ler(() => {
    const e = document.getElementById("nomes-ok");
    const r = e.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!(r.width && r.height && hit && e.contains(hit));
  });
  if (!okAlcanceComTeclado) {
    await page.setViewportSize({ width: telaCfg.width, height: telaCfg.height });
    await rodar(page, 2);
  }
  await tocar(p, "#nomes-ok");
  exigir(await ler(() => !document.getElementById("codigo-externo").hidden), "não gerou o código");
  await f(okAlcanceComTeclado ? "código gerado com teclado aberto" : "código gerado após fechar teclado", { manterFoco: okAlcanceComTeclado });

  if (okAlcanceComTeclado) {
    await page.setViewportSize({ width: telaCfg.width, height: telaCfg.height });
    await rodar(page, 2);
  }
  await tocar(p, "#codigo-fechar");
  await f("teclado fechado e código fechado");
  return { tamanhoCodigo: codigo.length, okAlcanceComTeclado };
}

// ---------- GRUPO 4: abrir por código, temas, desfazer/refazer por botão, checkpoint, Testar 2D/3D, Recomeçar, sair ----------
async function g4(p, l) {
  const { page, cdp } = p, f = (n, opt) => foto(p, n, l, opt), ler = (fn, a) => page.evaluate(fn, a);
  const desvio = p.desvioGesto || 0;
  const codigo = await gerarCodigoPista(page, o.pista);

  // 1. Abrir por código
  await ler((c) => { document.querySelector(".ext-campo").value = c; }, codigo);
  await tocar(p, ".ext-abrir button");
  exigir(await ler(() => !document.getElementById("ed-construcao").hidden), "g4: código não abriu");
  await f("aberta por código");

  // 2. Temas por toque
  await tocar(p, "#ed-tema");
  exigir(await ler(() => !document.getElementById("ed-temas").hidden), "g4: temas não abriu");
  await f("temas abertos");
  const outro = await ler(() => [...document.querySelectorAll("#ed-temas button")].find((b) => !b.classList.contains("escolhido") && !b.disabled).dataset.tema);
  await tocar(p, `#ed-temas button[data-tema="${outro}"]`);
  await f("tema trocado, lista aberta");
  await tocar(p, "#ed-tema");
  await f("tema trocado, lista fechada");

  // 3. Arrasto curto + desfazer e refazer pelos botões de toque
  const id = await ler(() => i160.mirarLivre(0, 1, 0.35));
  await rodar(page, 2);
  const p0 = await ler((id) => i160.pegavel(id), id);
  exigir(p0, "g4 arrasto: sem ponto pegável");
  const l0 = await ler((id) => i160.lugar(id), id);
  const p1 = await alvoNaArea(page, p0, 82 + desvio, -28);
  await arrastarDedo(p, p0, p1, 5);
  await f("peça movida antes de desfazer");
  await tocar(p, "#ed-desfazer-toque");
  const lDesf = await ler((id) => i160.lugar(id), id);
  exigir(lDesf[0] === l0[0] && lDesf[1] === l0[1], "g4: botão desfazer não voltou peça");
  await f("peça desfeita pelo botão");
  await tocar(p, "#ed-desfazer-toque");
  await f("tema desfeito pelo botão");
  await tocar(p, "#ed-refazer-toque");
  await f("tema refeito pelo botão");
  await tocar(p, "#ed-refazer-toque");
  await f("peça refeita pelo botão");
  await tocar(p, "#ed-desfazer-toque"); // devolve a peça para manter pista válida pro Testar

  // 4. Checkpoint com o dedo (arrastando #ed-checkpoint)
  const pb = await ler(() => i160.pontoBandeira());
  exigir(pb, "g4: sem peça válida para checkpoint");
  await rodar(page, 2);
  const pFlag = await pontoElemento(page, "#ed-checkpoint");
  await arrastarDedo(p, pFlag, pb.tela, 8);
  exigir((await ler(() => i160.checkpoints())).length === 1, "g4: arrastar checkpoint com dedo não colocou bandeira");
  await f("checkpoint posto com dedo");

  // 5. Testar em 2D e 3D, pinça/pan no Testar, Recomeçar, sair
  await tocar(p, "#ed-testar");
  await page.waitForFunction(() => window.testeDoEditor?.sim, null, { polling: 50, timeout: 60000 });
  await rodar(page, 2);
  await f("Testar 2D checkpoint, largada");

  await tocar(p, '[data-modo="3d"]');
  await f("Testar 3D checkpoint, largada");

  await tocar(p, "#teste-largar");
  await ler(() => F.ate(120));
  await f("Testar 3D checkpoint, correndo");

  // Pinça e pan no canvas do Testar
  const rt = await ler(() => {
    const b = document.getElementById("teste-barra").getBoundingClientRect();
    return { x1: 20, y1: b.bottom + 14, x2: innerWidth - 20, y2: innerHeight - 60 };
  });
  const tcx = (rt.x1 + rt.x2) / 2, tcy = (rt.y1 + rt.y2) / 2;
  const tdx = Math.min(40, (rt.x2 - rt.x1) * 0.14);
  await toque(cdp, "touchStart", [{ x: tcx - tdx, y: tcy, id: 1 }]);
  await rodar(page, 1);
  await toque(cdp, "touchStart", [{ x: tcx - tdx, y: tcy, id: 1 }, { x: tcx + tdx, y: tcy, id: 2 }]);
  await rodar(page, 1);
  await toque(cdp, "touchMove", [{ x: tcx - tdx * 1.7, y: tcy, id: 1 }, { x: tcx + tdx * 1.7, y: tcy, id: 2 }]);
  await rodar(page, 2);
  await toque(cdp, "touchEnd", [{ x: tcx + tdx * 1.7, y: tcy, id: 2 }]);
  await rodar(page, 1);
  await toque(cdp, "touchEnd", [{ x: tcx - tdx * 1.7, y: tcy, id: 1 }]);
  await rodar(page, 2);
  await f("Testar 3D após pinça");

  await tocar(p, '[data-modo="simples"]');
  await f("Testar 2D após pinça");

  await tocar(p, "#teste-recomecar");
  await rodar(page, 3);
  await f("Testar recomeçado");
  await tocar(p, "#teste-largar");
  await ler(() => F.ate(120));
  await f("Testar recomeçado correndo");

  await tocar(p, "#teste-voltar");
  await rodar(page, 2);
  exigir(await ler(() => !document.getElementById("ed-construcao").hidden), "g4: não voltou ao editor");
  await f("de volta ao editor");

  // 6. Sair (1º toque confirma se houve mudança, 2º sai)
  await tocar(p, "#ed-sair");
  if (await ler(() => document.getElementById("ed-lista").hidden)) {
    await f("confirmação de sair");
    await tocar(p, "#ed-sair");
  }
  exigir(await ler(() => !document.getElementById("ed-lista").hidden), "g4: não voltou à tela inicial");
  await f("saiu para tela inicial");
  return { bandeira: pb.tipo };
}

// ---------- GRUPO 5: visibilitychange no Testar (2D e 3D) e no meio de um arrasto ----------
async function g5(p, l) {
  const { page, cdp } = p, f = (n, opt) => foto(p, n, l, opt), ler = (fn, a) => page.evaluate(fn, a);
  const desvio = p.desvioGesto || 0;
  await abrirPista(page, o.pista);

  // 1. No Testar (2D e 3D)
  await tocar(p, "#ed-testar");
  await page.waitForFunction(() => window.testeDoEditor?.sim, null, { polling: 50, timeout: 60000 });
  await rodar(page, 2);
  await tocar(p, "#teste-largar");
  await ler(() => F.ate(120));
  const passosAntes2D = await ler(() => testeDoEditor.sim.passos);
  await f("Testar 2D antes de esconder aba");

  await esconderAba(p, 5000);
  await mostrarAba(p);
  await rodar(page, 10);
  const passosDepois2D = await ler(() => testeDoEditor.sim.passos);
  exigir(passosDepois2D > passosAntes2D && passosDepois2D - passosAntes2D <= 50, `salto de passos inesperado pós visibilitychange 2D: ${passosAntes2D} -> ${passosDepois2D}`);
  await f("Testar 2D após voltar da aba");

  await tocar(p, '[data-modo="3d"]');
  await ler((alvo) => F.ate(alvo), passosDepois2D + 80);
  const passosAntes3D = await ler(() => testeDoEditor.sim.passos);
  await f("Testar 3D antes de esconder aba");

  await esconderAba(p, 5000);
  await mostrarAba(p);
  await rodar(page, 10);
  const passosDepois3D = await ler(() => testeDoEditor.sim.passos);
  exigir(passosDepois3D > passosAntes3D && passosDepois3D - passosAntes3D <= 50, `salto de passos inesperado pós visibilitychange 3D: ${passosAntes3D} -> ${passosDepois3D}`);
  await f("Testar 3D após voltar da aba");

  await tocar(p, "#teste-voltar");
  await rodar(page, 2);

  // 2. No meio de um arrasto de peça no editor
  const id = await ler(() => i160.mirarLivre(0, 1, 0.35));
  await rodar(page, 2);
  const p0 = await ler((id) => i160.pegavel(id), id);
  exigir(p0, "g5 arrasto: sem ponto pegável");
  const p1 = await alvoNaArea(page, p0, 82 + desvio, -28);
  await arrastarDedo(p, p0, p1, 5, { soltar: false, id: 1 });
  exigir((await ler(() => i160.arraste()))?.moveu, "g5: arrasto não começou");
  await f("arrasto antes de esconder aba");

  await esconderAba(p, 5000);
  await mostrarAba(p);
  const estAposVis = await ler(() => i160.dedosEPinca());
  await f("arrasto logo após voltar da aba");

  const p2 = await alvoNaArea(page, p1, 14, 10);
  await toque(cdp, "touchMove", [{ x: p2[0], y: p2[1], id: 1 }]);
  await rodar(page, 1);
  await toque(cdp, "touchEnd", [{ x: p2[0], y: p2[1], id: 1 }]);
  await rodar(page, 2);
  exigir(!(await ler(() => i160.arraste())), "g5: arrasto não encerrou após voltar da aba");
  await f("arrasto solto após voltar da aba");
  return { passos2D: [passosAntes2D, passosDepois2D], passos3D: [passosAntes3D, passosDepois3D], estAposVis };
}

const cenas = { g1, g2, g3, g4, g5 }[grupo];
if (!cenas) throw new Error(`grupo desconhecido: ${grupo}`);
const mutantesPorGrupo = { g1: ["ME"], g2: ["ME"], g3: ["MN"], g4: ["ME", "MT"], g5: ["ME", "MT"] }[grupo];
const lados = ["V", "V2", "C", "X", "G", "M"];

const srv = await servir(lados, mutantesPorGrupo);
const { b, info } = await chrome();
const r = {};

try {
  // 1º: V contra V2 (v2.97 contra ela mesma primeiro), depois C/X e controles G/M em pares
  for (const lote of [["V", "V2"], ["C", "X"], ["G", "M"]]) {
    const fim = await Promise.allSettled(lote.map(async (lado) => {
      const t0 = Date.now();
      const p = await abrirPagina(b, srv, lado, telaCfg);
      const l = [];
      p.plantar = lado === "X";
      p.desvioGesto = lado === "G" ? 1 : 0;
      let dados, parou = null;
      try { dados = await cenas(p, l); }
      catch (e) {
        if (lado !== "M" && lado !== "G") throw new Error(`${lado}, depois de «${l.at(-1)?.nome}»: ${e.message}`);
        parou = e.message;
      }
      await new Promise((ok) => setTimeout(ok, 200));
      r[lado] = {
        l, dados, parou, console: p.console, erros: p.erros,
        falhas: srv.pedidos.filter(([c, s]) => s !== 200 && c.startsWith(`/${lado}/`)).map(([c]) => c.replace(`/${lado}/`, "")),
      };
      anotar({
        lado, ...info, segundos: Math.round((Date.now() - t0) / 1000), dados, parou,
        pedidos: srv.pedidos.filter(([c]) => c.startsWith(`/${lado}/`)).length,
        falhas: r[lado].falhas, console: p.console, erros: p.erros,
        fotos: l.map(({ nome, sha, estado }) => ({ nome, sha, estado })),
      });
      await p.ctx.close();
    }));
    const ruins = fim.filter((x) => x.status === "rejected").map((x) => x.reason.message);
    if (ruins.length) throw new Error(ruins.join("\n"));
  }
} finally {
  await b.close();
  srv.fechar();
}

const V = r.V, C = r.C;
const limpo = {
  console: JSON.stringify(V.console) === JSON.stringify(C.console),
  semErros: !C.erros.length && !C.falhas.length && !V.erros.length && !V.falhas.length,
  V: [V.console.length, V.erros.length, V.falhas.length],
  C: [C.console.length, C.erros.length, C.falhas.length],
};

exigir(["V2", "C", "X"].every((k) => r[k].l.length === V.l.length), "lados com números de cenas diferentes");

const c = {
  cenas: V.l.length,
  imagem: 0,
  estado: 0,
  ruidoImagem: 0,
  ruidoEstado: 0,
  pixel: 0,
  gesto1px: { imagem: 0, estado: 0, parou: r.G.parou || null, primeiras: [] },
  mutante: { imagem: 0, estado: 0, parou: r.M.parou || null, primeiras: [] },
  imagensDistintas: new Set(V.l.map((x) => x.sha)).size,
};
const ruins = [];
if (o.png) mkdirSync(o.png, { recursive: true });

V.l.forEach((v, i) => {
  const q = (k) => r[k].l[i];
  const im = q("C").sha === v.sha;
  const es = q("C").estado === v.estado;
  const ri = q("V2").sha === v.sha;
  const re = q("V2").estado === v.estado;
  const px = q("X").sha !== q("C").sha;
  const dp = px ? diferenca(q("C").png, q("X").png) : null;
  const [pxX, pxY, nDpr] = q("X").px;
  const dx = dp && dp.caixa[0] <= (pxX + 1) * nDpr && dp.caixa[2] >= pxX * nDpr && dp.caixa[1] <= (pxY + 1) * nDpr && dp.caixa[3] >= pxY * nDpr ? dp.n : 0;

  c.imagem += im;
  c.estado += es;
  c.ruidoImagem += ri;
  c.ruidoEstado += re;
  c.pixel += dx > 0;

  const g = r.G.l[i];
  if (g) {
    const gi = g.sha !== q("C").sha, ge = g.estado !== q("C").estado;
    c.gesto1px.imagem += gi; c.gesto1px.estado += ge;
    if ((gi || ge) && c.gesto1px.primeiras.length < 3) c.gesto1px.primeiras.push(v.nome + (gi ? " (img)" : " (est)"));
  }
  const m = r.M.l[i];
  if (m) {
    const mi = m.sha !== q("C").sha, me = m.estado !== q("C").estado;
    c.mutante.imagem += mi; c.mutante.estado += me;
    if ((mi || me) && c.mutante.primeiras.length < 3) c.mutante.primeiras.push(v.nome + (mi ? " (img)" : " (est)"));
  }

  const ruim = !(im && es && ri && re && dx > 0);
  if (ruim) {
    ruins.push({
      i, nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx,
      VC: im ? null : diferenca(v.png, q("C").png),
      VV2: ri ? null : diferenca(v.png, q("V2").png),
      CX: dx > 0 ? undefined : dp,
    });
    if (o.png) {
      for (const k of ["V", "C", "V2"]) writeFileSync(`${o.png}/${grupo}-${o.tela}-${o.pista}-${String(i).padStart(2, "0")}-${k}.png`, q(k).png);
      if (!es && v.bruto) for (const k of ["V", "C"]) writeFileSync(`${o.png}/${grupo}-${o.tela}-${o.pista}-${String(i).padStart(2, "0")}-${k}.estado.txt`, q(k).bruto);
    }
  }
});

c.dadosIguais = JSON.stringify(V.dados) === JSON.stringify(C.dados);
const ctrlPixelOk = c.pixel === c.cenas;
const ctrlGestoOk = c.gesto1px.imagem > 0 || c.gesto1px.estado > 0 || !!c.gesto1px.parou;
const ctrlMutOk = c.mutante.imagem > 0 || c.mutante.estado > 0 || !!c.mutante.parou;
const passou = !ruins.length && c.dadosIguais && limpo.console && limpo.semErros && ctrlPixelOk && ctrlGestoOk && ctrlMutOk;

anotar({ resumo: c, ruins, limpo, controles: { pixel: ctrlPixelOk, gesto1px: ctrlGestoOk, mutante: ctrlMutOk }, passou });
console.log(grupo, o.tela, o.pista, JSON.stringify(c), JSON.stringify({ pixel: ctrlPixelOk, gesto1px: ctrlGestoOk, mutante: ctrlMutOk }), passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins) : "");
process.exitCode = passou ? 0 : 1;
