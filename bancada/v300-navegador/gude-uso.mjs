// Prova 2 (USO): gesto real de mouse e teclado por CDP, comparando v3.0 pura vs v300-integracao:
// - puxar peça da biblioteca (inclusive freio e barreira, além de portal e botão+porta)
// - arrastar duas vezes seguidas uma pista com freio e barreira (regressão arrasto-reuso)
// - copiar o par (porta -> traz botão; portal rosa -> traz azul; freio + barreira)
// - segurar seta, Ctrl+Z e Ctrl+Y (inclusive Ctrl+Z durante arrasto)
// - trocar de tema
// - Testar em 1x a 8x mudando no meio (botões e teclas 1..4)
// - «Gerar código» só liberando depois do teste completo (bloqueia sem testar, bloqueia checkpoint,
//   bloqueia <300 bolinhas, libera com 300 do Começo ao fim, rebloqueia ao mexer e relibera com Ctrl+Z)
// Estado final, histórico, seleção, código gerado e fotos RGBA idênticos à v3.0 pura (sem e com ?worker=1).
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./gude-png.mjs";
import {
  BASE, CAND, abrirPagina, abrirPista, apertar, chrome, clicar, foto, load1,
  mouse, rodar, servir, soltarTecla, tecla,
} from "./gude-comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    worker: { type: "boolean", default: false },
    mutante: { type: "boolean", default: false },
    png: { type: "string", default: "" },
  },
});
if (!saida) throw new Error("uso: node gude-uso.mjs <saida.jsonl> [--worker] [--mutante]");

const longe = [3, 400];
const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };

async function puxarDaBiblioteca(p, grupo, tipo, destino) {
  const { page, cdp } = p;
  await clicar(p, `.ed-aba[data-grupo="${grupo}"]`);
  await rodar(page, 1);
  const q = await page.evaluate((t) => {
    const el = [...document.querySelectorAll(".ed-peca-h")].find((x) => !x.hidden && x.dataset.tipo === t);
    if (!el) throw new Error("peça não visível na biblioteca: " + t);
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }, tipo);
  const n0 = await page.evaluate(() => v300.quantas());
  await mouse(cdp, "mouseMoved", q);
  await mouse(cdp, "mousePressed", q, 1);
  for (let k = 1; k <= 8; k++) {
    await mouse(cdp, "mouseMoved", [q[0] + ((destino[0] - q[0]) * k) / 8, q[1] + ((destino[1] - q[1]) * k) / 8], 1);
    await rodar(page, 1);
  }
  await mouse(cdp, "mouseReleased", destino);
  await mouse(cdp, "mouseMoved", longe);
  await rodar(page, 2);
  const n1 = await page.evaluate(() => v300.quantas());
  exigir(n1 > n0, `puxar ${tipo} não adicionou peça (${n0} -> ${n1})`);
  return n1 - n0;
}

async function arrastarPeca(p, id, dx, dy) {
  const { page, cdp } = p;
  const p0 = await page.evaluate((id) => v300.pegavel(id), id);
  exigir(p0, `sem ponto pegável para peça ${id}`);
  await mouse(cdp, "mouseMoved", p0); await rodar(page, 1);
  await mouse(cdp, "mousePressed", p0, 1);
  for (let k = 1; k <= 5; k++) {
    await mouse(cdp, "mouseMoved", [p0[0] + (dx * k) / 5, p0[1] + (dy * k) / 5], 1);
    await rodar(page, 1);
  }
  const a = await page.evaluate(() => v300.arraste());
  exigir(a && a.tipo === "mover" && a.moveu, `arraste não moveu: ${JSON.stringify(a)}`);
  await mouse(cdp, "mouseReleased", [p0[0] + dx, p0[1] + dy]);
  await mouse(cdp, "mouseMoved", longe);
  await rodar(page, 2);
}

async function executarUso(p, l, usaWorker) {
  const { page, cdp } = p;
  const f = (nome) => foto(p, nome, l);
  const ler = (e, a) => page.evaluate(e, a);
  const registro = {};

  // 1) Abrir pista com FREIO e BARREIRA
  await abrirPista(page, "freio-e-barreira");
  await mouse(cdp, "mouseMoved", longe);
  await f("01 pista freio-e-barreira aberta");

  // 2) Puxar peças da biblioteca: freio, barreira, botao (traz porta), portal (traz saida)
  const addFreio = await puxarDaBiblioteca(p, "Soltos", "freio", [560, 260]);
  const addBarreira = await puxarDaBiblioteca(p, "Peças", "barreira", [740, 260]);
  const addBotao = await puxarDaBiblioteca(p, "Soltos", "botao", [520, 420]);
  const addPortal = await puxarDaBiblioteca(p, "Peças", "portal", [720, 420]);
  registro.puxados = { addFreio, addBarreira, addBotao, addPortal };
  exigir(addFreio === 1 && addBarreira === 1 && addBotao === 2 && addPortal === 2, `contagem puxada inesperada: ${JSON.stringify(registro.puxados)}`);
  await f("02 pecas puxadas da biblioteca");

  // 3) Arrastar DUAS VEZES SEGUIDAS uma pista que tem freio e barreira (seleciona tudo com Ctrl+A e arrasta 2x)
  await tecla(p, "a");
  const idReta = await ler(() => v300.blocos().find((b) => b.tipo === "reta").id);
  await ler(() => v300.verTudo());
  await tecla(p, "a");
  const antesArrastos = await ler(() => v300.contagemPista());
  await arrastarPeca(p, idReta, 40, 25);
  const apos1 = await ler(() => v300.contagemPista());
  exigir(apos1.freios === antesArrastos.freios && apos1.barreiras === antesArrastos.barreiras, `1o arrasto perdeu freio/barreira: ${JSON.stringify(apos1)}`);
  await f("03 apos 1o arrasto com freio e barreira");

  await arrastarPeca(p, idReta, -35, 30);
  const apos2 = await ler(() => v300.contagemPista());
  exigir(apos2.freios === antesArrastos.freios && apos2.barreiras === antesArrastos.barreiras, `2o arrasto perdeu freio/barreira: ${JSON.stringify(apos2)}`);
  await f("04 apos 2o arrasto seguido com freio e barreira");
  registro.arrastosDuplos = { antes: antesArrastos, apos1, apos2 };

  // Também arrastar uma peça individual (freio) 2x seguidas e testar Ctrl+Z durante arrasto (não deve quebrar nem desfazer)
  const idFreio = await ler(() => v300.escolherPorTipo("freio", 0.45));
  await arrastarPeca(p, idFreio, 30, -20);
  const p0 = await ler((id) => v300.pegavel(id), idFreio);
  await mouse(cdp, "mouseMoved", p0); await mouse(cdp, "mousePressed", p0, 1);
  await mouse(cdp, "mouseMoved", [p0[0] + 25, p0[1] + 15], 1); await rodar(page, 1);
  const histDurante = await ler(() => v300.historico());
  await tecla(p, "z"); // Ctrl+Z durante arrasto: ignorado na v3.0
  const histDepoisZ = await ler(() => v300.historico());
  exigir(histDurante[0] === histDepoisZ[0], "Ctrl+Z durante arrasto alterou histórico");
  await mouse(cdp, "mouseReleased", [p0[0] + 25, p0[1] + 15]);
  await mouse(cdp, "mouseMoved", longe); await rodar(page, 2);
  await f("05 freio arrastado 2x e Ctrl+Z durante arrasto");

  // 4) Copiar o par:
  // 4a) Só a Porta selecionada -> Ctrl+C / Ctrl+V -> traz Botão + Porta
  const antesPorta = await ler(() => v300.contagemTipos());
  const idPorta = await ler(() => v300.escolherPorTipo("porta", 0.35));
  exigir(idPorta, "sem porta");
  await tecla(p, "c"); await tecla(p, "v");
  const depoisPorta = await ler(() => v300.contagemTipos());
  exigir(depoisPorta.porta === antesPorta.porta + 1 && depoisPorta.botao === antesPorta.botao + 1,
    `copiar porta não trouxe botão: ${JSON.stringify(antesPorta)} -> ${JSON.stringify(depoisPorta)}`);
  await f("06 copiou porta (trouxe botao)");

  // 4b) Só o Portal Rosa (portal_saida) -> Ctrl+C / Ctrl+V -> traz Portal Azul + Rosa
  const antesPortal = await ler(() => v300.contagemTipos());
  const idRosa = await ler(() => v300.escolherPorTipo("portal_saida", 0.35));
  exigir(idRosa, "sem portal_saida");
  await tecla(p, "c"); await tecla(p, "v");
  const depoisPortal = await ler(() => v300.contagemTipos());
  exigir(depoisPortal.portal === antesPortal.portal + 1 && depoisPortal.portal_saida === antesPortal.portal_saida + 1,
    `copiar portal rosa não trouxe azul: ${JSON.stringify(antesPortal)} -> ${JSON.stringify(depoisPortal)}`);
  await f("07 copiou portal rosa (trouxe azul)");

  // 4c) Par Freio + Barreira selecionados -> Ctrl+C / Ctrl+V
  const antesFB = await ler(() => v300.contagemTipos());
  const parFB = await ler(() => [
    v300.blocos().find((b) => b.tipo === "freio").id,
    v300.blocos().find((b) => b.tipo === "barreira").id,
  ]);
  await ler((ids) => v300.escolherIds(ids, 0.35), parFB);
  await tecla(p, "c"); await tecla(p, "v");
  const depoisFB = await ler(() => v300.contagemTipos());
  exigir(depoisFB.freio === antesFB.freio + 1 && depoisFB.barreira === antesFB.barreira + 1,
    `copiar freio+barreira falhou: ${JSON.stringify(antesFB)} -> ${JSON.stringify(depoisFB)}`);
  await f("08 copiou par freio+barreira");
  registro.copias = { depoisPorta, depoisPortal, depoisFB };

  // 5) Segurar seta, Ctrl+Z e Ctrl+Y, trocar de tema
  const idSeta = await ler(() => v300.escolherPorTipo("freio", 0.4));
  const pos0 = await ler((id) => v300.lugar(id), idSeta);
  await apertar(p, "ArrowRight", 11);
  await f("09 seta segurada");
  await soltarTecla(p, "ArrowRight");
  const pos1 = await ler((id) => v300.lugar(id), idSeta);
  exigir(Math.abs(pos1[0] - pos0[0] - 120) < 1e-6, `seta segurada: ${pos0} -> ${pos1}`);
  await apertar(p, "z", 11); await soltarTecla(p, "z");
  const posZ = await ler((id) => v300.lugar(id), idSeta);
  exigir(Math.abs(posZ[0] - pos0[0]) < 1e-6, `Ctrl+Z segurado não voltou: ${posZ}`);
  await apertar(p, "y", 5); await soltarTecla(p, "y");
  await f("10 Ctrl+Z e Ctrl+Y segurados");

  await clicar(p, "#ed-tema");
  const outroTema = await ler(() =>
    [...document.querySelectorAll("#ed-temas button")].find((b) => !b.classList.contains("escolhido") && !b.disabled).dataset.tema
  );
  await clicar(p, `#ed-temas button[data-tema="${outroTema}"]`);
  await clicar(p, "#ed-tema");
  await mouse(cdp, "mouseMoved", longe);
  await f("11 tema trocado");
  registro.estadoEditorAposEdicoes = {
    historico: await ler(() => v300.historico()),
    marcados: await ler(() => v300.marcados()),
    contagem: await ler(() => v300.contagemPista()),
  };

  // 6) Reabrir pista limpa `freio-e-barreira` para testar 1x..8x e «Gerar código» só depois do teste completo
  await abrirPista(page, "freio-e-barreira");
  await mouse(cdp, "mouseMoved", longe);

  // 6a) Sem testar -> Gerar código abre #falta-testar e NÃO abre #nomes-externo
  await clicar(p, "#ed-salvar");
  await rodar(page, 2);
  const bloqueioInicial = await ler(() => ({
    faltaVisivel: !document.getElementById("falta-testar").hidden,
    nomesEscondido: document.getElementById("nomes-externo").hidden,
  }));
  exigir(bloqueioInicial.faltaVisivel && bloqueioInicial.nomesEscondido, `não bloqueou antes de testar: ${JSON.stringify(bloqueioInicial)}`);
  await f("12 gerar codigo bloqueado antes do teste");
  await clicar(p, "#falta-testar-voltar");
  await rodar(page, 2);

  // Helper para abrir Testar e correr até acabar
  const esperarTestePronto = async () => {
    await page.waitForFunction(
      () => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled,
      null,
      { polling: 50, timeout: 60000 }
    );
    await mouse(cdp, "mouseMoved", longe);
    await rodar(page, 2);
    exigir((await ler(() => !!window.testeDoEditor.motor)) === usaWorker, "worker mismatch");
  };
  const correrAteAcabar = async (maxQuadros = 400) => {
    for (let k = 0; k < maxQuadros; k++) {
      const acabou = await ler(async () => {
        await F.quadro(1000 / 60);
        return !!testeDoEditor.acabou;
      });
      if (acabou) break;
    }
    await ler(() => F.pintar());
    return ler(() => ({
      acabou: !!testeDoEditor.acabou,
      passos: testeDoEditor.sim.passos,
      bolinhas: testeDoEditor.sim.bolinhas.length,
      chegaram: testeDoEditor.sim.chegaram.length,
      sairam: testeDoEditor.sim.sairam.length,
      fimTexto: document.getElementById("teste-fim").textContent,
    }));
  };

  // 6b) Teste em CHECKPOINT não libera Gerar código
  const band = await ler(() => v300.bandeira());
  exigir(band, "não colocou bandeira");
  await clicar(p, "#ed-testar");
  await esperarTestePronto();
  await clicar(p, '[data-velocidade="8"]');
  await clicar(p, "#teste-largar");
  await mouse(cdp, "mouseMoved", longe);
  // roda 120 quadros em 8x (suficiente para terminar do checkpoint perto do final)
  await ler(async () => { for (let k = 0; k < 120 && testeDoEditor.sim.chegaram.length + testeDoEditor.sim.sairam.length < testeDoEditor.sim.bolinhas.length; k++) await F.quadro(1000 / 60); await F.pintar(); });
  const cpRes = await ler(() => ({ passos: testeDoEditor.sim.passos, bolinhas: testeDoEditor.sim.bolinhas.length, chegaram: testeDoEditor.sim.chegaram.length, acabou: !!testeDoEditor.acabou }));
  exigir(cpRes.chegaram > 0 && !cpRes.acabou, `checkpoint não deveria marcar teste completo: ${JSON.stringify(cpRes)}`);
  await clicar(p, "#teste-voltar");
  await rodar(page, 2);
  await ler(() => v300.semBandeira());
  await clicar(p, "#ed-salvar");
  await rodar(page, 2);
  exigir(await ler(() => !document.getElementById("falta-testar").hidden), "checkpoint liberou Gerar código!");
  await clicar(p, "#falta-testar-voltar");
  await rodar(page, 2);

  // 6c) Teste do Começo com <300 bolinhas (50) NÃO libera Gerar código
  await clicar(p, "#ed-testar");
  await esperarTestePronto();
  await ler(() => {
    const inp = document.getElementById("teste-quantas");
    inp.value = "50";
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    inp.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await clicar(p, "#teste-recomecar");
  await page.waitForFunction(
    () => window.testeDoEditor?.sim?.bolinhas.length === 50 && !document.getElementById("teste-largar").disabled,
    null,
    { polling: 50, timeout: 60000 }
  );
  await clicar(p, '[data-velocidade="8"]');
  await clicar(p, "#teste-largar");
  await mouse(cdp, "mouseMoved", longe);
  const res50 = await correrAteAcabar(600);
  exigir(res50.acabou && res50.bolinhas === 50 && res50.fimTexto.includes("300 bolinhas"), `teste 50 inesperado: ${JSON.stringify(res50)}`);
  await f("13 teste 50 bolinhas acabou sem liberar");
  await clicar(p, "#teste-voltar");
  await rodar(page, 2);
  await clicar(p, "#ed-salvar");
  await rodar(page, 2);
  exigir(await ler(() => !document.getElementById("falta-testar").hidden), "teste com 50 bolinhas liberou Gerar código!");

  // 6d) Clicar "Testar agora" (#falta-testar-ok) -> sobe sozinho para 300 bolinhas -> testar em 1x, 2x, 4x, 8x mudando no meio (botões e teclas 1..4)!
  await clicar(p, "#falta-testar-ok");
  await esperarTestePronto();
  const quantasAtual = await ler(() => testeDoEditor.sim.bolinhas.length);
  exigir(quantasAtual === 300, `Testar agora não ajustou para 300 bolinhas: ${quantasAtual}`);
  await clicar(p, "#teste-largar");
  await mouse(cdp, "mouseMoved", longe);
  // 1x: 15 quadros -> 15 passos
  await clicar(p, '[data-velocidade="1"]');
  const pA = await ler(() => testeDoEditor.sim.passos);
  await rodar(page, 15);
  const pB = await ler(() => testeDoEditor.sim.passos);
  // 2x via botão: 15 quadros -> +30 passos
  await clicar(p, '[data-velocidade="2"]');
  await rodar(page, 15);
  const pC = await ler(() => testeDoEditor.sim.passos);
  await f("14 testar velocidade 2x");
  // 4x via tecla 3: 15 quadros -> +60 passos
  await tecla(p, "3");
  await rodar(page, 15);
  const pD = await ler(() => testeDoEditor.sim.passos);
  // 8x via botão: 15 quadros -> +120 passos
  await clicar(p, '[data-velocidade="8"]');
  await rodar(page, 15);
  const pE = await ler(() => testeDoEditor.sim.passos);
  await f("15 testar velocidade 8x");
  // Volta para 1x via tecla 1 e depois 8x via tecla 4 até o fim
  await tecla(p, "1");
  await rodar(page, 10);
  const pF = await ler(() => testeDoEditor.sim.passos);
  await tecla(p, "4");
  const passosVel = { d1: pB - pA, d2: pC - pB, d4: pD - pC, d8: pE - pD, d1b: pF - pE };
  registro.velocidades = passosVel;
  exigir(passosVel.d2 > passosVel.d1 && passosVel.d4 > passosVel.d2 && passosVel.d8 > passosVel.d4 && passosVel.d1b < passosVel.d8,
    `velocidades 1x..8x não responderam: ${JSON.stringify(passosVel)}`);

  const res300 = await correrAteAcabar(800);
  registro.teste300 = res300;
  exigir(res300.acabou && res300.bolinhas >= 300 && res300.chegaram > 0 && res300.fimTexto.includes("Teste completo"),
    `teste completo 300 falhou: ${JSON.stringify(res300)}`);
  await f("16 teste completo 300 bolinhas");

  // Avança >1000 ms no relógio: deve voltar sozinho ao editor e abrir #nomes-externo!
  await rodar(page, 2, 600);
  const abriuNomes = await ler(() => ({
    testeEscondido: document.getElementById("teste-externo").hidden,
    nomesVisivel: !document.getElementById("nomes-externo").hidden,
  }));
  exigir(abriuNomes.testeEscondido && abriuNomes.nomesVisivel, `não voltou sozinho para nomes: ${JSON.stringify(abriuNomes)}`);
  await f("17 janela nomes aberta apos teste completo");

  // Preenche nome e autor e gera o código
  for (const [idC, txt] of [["nomes-pista", "Freio Barreira V3"], ["nomes-autor", "Bancada"]]) {
    await clicar(p, "#" + idC);
    await ler((c) => document.getElementById(c).select(), idC);
    await cdp.send("Input.insertText", { text: txt });
  }
  await clicar(p, "#nomes-ok");
  await rodar(page, 2);
  exigir(await ler(() => !document.getElementById("codigo-externo").hidden), "não gerou código");
  const codigoGerado = await ler(() => ({
    codigo: document.getElementById("codigo-texto").value,
    info: document.getElementById("codigo-info").textContent,
  }));
  await mouse(cdp, "mouseMoved", longe);
  await f("18 codigo gerado");
  await clicar(p, "#codigo-fechar");
  await rodar(page, 2);

  // 6e) Mexer numa peça volta a travar Gerar código; Ctrl+Z volta a liberar!
  await ler(() => v300.escolherPorTipo("freio", 0.4));
  await tecla(p, "ArrowRight");
  await clicar(p, "#ed-salvar");
  await rodar(page, 2);
  const rebloqueou = await ler(() => !document.getElementById("falta-testar").hidden);
  exigir(rebloqueou, "mexer na pista não rebloqueou Gerar código");
  await clicar(p, "#falta-testar-voltar");
  await rodar(page, 2);
  await tecla(p, "z");
  await clicar(p, "#ed-salvar");
  await rodar(page, 2);
  const reliberou = await ler(() => !document.getElementById("nomes-externo").hidden);
  exigir(reliberou, "Ctrl+Z não reliberou Gerar código");
  await clicar(p, "#nomes-voltar");
  await rodar(page, 2);

  // Reabrir o código gerado e conferir pista
  await clicar(p, "#ed-sair"); await rodar(page, 2);
  if (await ler(() => document.getElementById("ed-lista").hidden)) { await clicar(p, "#ed-sair"); await rodar(page, 2); }
  await ler((cod) => { document.querySelector(".ext-campo").value = cod; }, codigoGerado.codigo);
  await clicar(p, ".ext-abrir button");
  await rodar(page, 2);
  exigir(await ler(() => !document.getElementById("ed-construcao").hidden), "código gerado não reabriu");
  const pistaReaberta = await ler(() => ({ pista: v300.pista(true), contagem: v300.contagemPista() }));
  await f("19 codigo reaberto");

  registro.codigoGerado = codigoGerado;
  registro.rebloqueouEReliberou = { rebloqueou, reliberou };
  registro.pistaReaberta = pistaReaberta;
  return registro;
}

const specs = {
  V: { ref: BASE },
  C: { ref: CAND, sondaWorker: o.worker },
  V2: { ref: BASE },
  X: { ref: CAND, sondaWorker: o.worker },
  ...(o.mutante ? { ME: { ref: CAND, sondaWorker: o.worker, mutantes: ["E"] } } : {}),
};

const lados = Object.keys(specs);
const srv = await servir(specs);
const { b, info } = await chrome();
const r = {};
const anotar = (x) =>
  appendFileSync(saida, JSON.stringify({ prova: "uso", worker: o.worker, candidata: CAND.slice(0, 8), ...x }) + "\n");

try {
  const fim = await Promise.allSettled(
    lados.map(async (lado) => {
      const t0 = Date.now();
      const usaWorker = o.worker && lado !== "V" && lado !== "V2";
      const p = await abrirPagina(b, srv, lado, { dpr: 1, query: usaWorker ? "?worker=1" : "" });
      p.plantar = lado === "X";
      const l = [];
      let dados, parou = null;
      try {
        dados = await executarUso(p, l, usaWorker);
      } catch (e) {
        if (lado !== "ME") throw new Error(`${lado}, depois de «${l.at(-1)?.nome}»: ${e.message}`);
        parou = e.message;
      }
      await new Promise((ok) => setTimeout(ok, 200));
      const falhas = srv.pedidos.filter(([c, s]) => s !== 200 && c.startsWith(`/${lado}/`)).map(([c]) => c.replace(`/${lado}/`, ""));
      r[lado] = { l, dados, parou, console: p.console, erros: p.erros, falhas };
      anotar({
        lado, usaWorker, ...info, load1: load1(), segundos: Math.round((Date.now() - t0) / 1000),
        dados: dados ? { ...dados, codigoGerado: { len: dados.codigoGerado.codigo.length, sha: dados.codigoGerado.codigo.slice(0, 24), info: dados.codigoGerado.info } } : null,
        parou, falhas, console: p.console, erros: p.erros,
        fotos: l.map(({ nome, sha, estado }) => ({ nome, sha, estado })),
      });
      await p.ctx.close();
    })
  );
  const errosRun = fim.filter((x) => x.status === "rejected").map((x) => x.reason.message);
  if (errosRun.length) throw new Error(errosRun.join("\n"));
} finally {
  await b.close();
  srv.fechar();
}

const V = r.V, C = r.C;
const limpo = {
  console: JSON.stringify(V.console) === JSON.stringify(C.console),
  semErros: !C.erros.length && !C.falhas.length,
  V: [V.console.length, V.erros.length, V.falhas.length],
  C: [C.console.length, C.erros.length, C.falhas.length],
};
const c = {
  cenas: V.l.length, imagem: 0, estado: 0, ruidoImagem: 0, ruidoEstado: 0, pixel: 0,
  codigoExatoIgual: V.dados.codigoGerado.codigo === C.dados.codigoGerado.codigo,
  dadosIguais: JSON.stringify(V.dados) === JSON.stringify(C.dados),
  mutanteE: r.ME ? { imagem: 0, estado: 0, parou: r.ME.parou, primeiras: [] } : undefined,
};
const ruins = [];
if (o.png) mkdirSync(o.png, { recursive: true });
V.l.forEach((v, i) => {
  const q = (k) => r[k].l[i];
  const im = q("C").sha === v.sha || diferenca(v.png, q("C").png).n === 0;
  const es = q("C").estado === v.estado;
  const ri = q("V2").sha === v.sha || diferenca(v.png, q("V2").png).n === 0;
  const re = q("V2").estado === v.estado;
  const dp = diferenca(q("C").png, q("X").png);
  const dx = dp && dp.caixa && dp.caixa[0] <= 640 && dp.caixa[2] >= 640 && dp.caixa[1] <= 400 && dp.caixa[3] >= 400 ? dp.n : 0;
  c.imagem += im; c.estado += es; c.ruidoImagem += ri; c.ruidoEstado += re; c.pixel += dx > 0;
  const m = r.ME?.l[i];
  if (m) {
    const mi = m.sha !== q("C").sha && diferenca(m.png, q("C").png).n > 0;
    const me = m.estado !== q("C").estado;
    c.mutanteE.imagem += mi; c.mutanteE.estado += me;
    if ((mi || me) && c.mutanteE.primeiras.length < 3) c.mutanteE.primeiras.push(v.nome + (mi ? " (imagem)" : " (só estado)"));
  }
  const ruim = !(im && es && ri && re && dx > 0);
  if (ruim) {
    ruins.push({ nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx, VC: im ? null : diferenca(v.png, q("C").png) });
    if (o.png) for (const k of ["V", "C", "V2", "X"]) writeFileSync(`${o.png}/uso-w${+o.worker}-${String(i).padStart(2, "0")}-${k}.png`, q(k).png);
  }
});

const mutOk = !r.ME || c.mutanteE.imagem > 0 || c.mutanteE.estado > 0 || !!c.mutanteE.parou;
const passou = !ruins.length && c.dadosIguais && c.codigoExatoIgual && limpo.console && limpo.semErros && mutOk;
anotar({ resumo: c, ruins, limpo, passou });
console.log("uso", o.worker ? "worker=1" : "pagina", JSON.stringify(c), JSON.stringify(limpo), passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins.slice(0, 4)) : "");
process.exitCode = passou ? 0 : 1;
