// W202 — Prova 2 (USO): gesto real de mouse e teclado cross-browser (Firefox e WebKit, sem CDP).
// Uso: node gude-uso.mjs <saida.jsonl> --motor <firefox|webkit> [--worker] [--mutante] [--png pasta]
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./gude-png.mjs";
import {
  BASE, CAND, abrirNavegador, abrirPagina, abrirPista, apertar, clicar, foto, load1,
  longe, mouseDown, mouseMove, mouseUp, preencherCampo, rodar, servir, soltarTecla, tecla,
} from "./gude-comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    motor: { type: "string", default: "firefox" },
    worker: { type: "boolean", default: false },
    mutante: { type: "boolean", default: false },
    png: { type: "string", default: "" },
  },
});
if (!saida) throw new Error("uso: node gude-uso.mjs <saida.jsonl> --motor <firefox|webkit> [--worker] [--mutante]");

const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };

async function puxarDaBiblioteca(p, grupo, tipo, destino) {
  const { page } = p;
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
  await mouseDown(p, q);
  for (let k = 1; k <= 8; k++) {
    await mouseMove(p, [q[0] + ((destino[0] - q[0]) * k) / 8, q[1] + ((destino[1] - q[1]) * k) / 8]);
    await rodar(page, 1);
  }
  await mouseUp(p, destino);
  await mouseMove(p, longe);
  await rodar(page, 2);
  const n1 = await page.evaluate(() => v300.quantas());
  exigir(n1 > n0, `puxar ${tipo} não adicionou peça (${n0} -> ${n1})`);
  return n1 - n0;
}

async function arrastarPeca(p, id, dx, dy) {
  const { page } = p;
  const p0 = await page.evaluate((id) => v300.pegavel(id), id);
  exigir(p0, `sem ponto pegável para peça ${id}`);
  await mouseMove(p, p0); await rodar(page, 1);
  await mouseDown(p, p0);
  for (let k = 1; k <= 5; k++) {
    await mouseMove(p, [p0[0] + (dx * k) / 5, p0[1] + (dy * k) / 5]);
    await rodar(page, 1);
  }
  const a = await page.evaluate(() => v300.arraste());
  exigir(a && a.tipo === "mover" && a.moveu, `arraste não moveu: ${JSON.stringify(a)}`);
  await mouseUp(p, [p0[0] + dx, p0[1] + dy]);
  await mouseMove(p, longe);
  await rodar(page, 2);
}

async function executarUso(p, l, usaWorker) {
  const { page } = p;
  const f = (nome) => foto(p, nome, l);
  const ler = (e, a) => page.evaluate(e, a);
  const registro = {};

  await abrirPista(page, "freio-e-barreira");
  await mouseMove(p, longe);
  await f("01 pista freio-e-barreira aberta");

  const addFreio = await puxarDaBiblioteca(p, "Soltos", "freio", [560, 260]);
  const addBarreira = await puxarDaBiblioteca(p, "Peças", "barreira", [740, 260]);
  const addBotao = await puxarDaBiblioteca(p, "Soltos", "botao", [520, 420]);
  const addPortal = await puxarDaBiblioteca(p, "Peças", "portal", [720, 420]);
  registro.puxados = { addFreio, addBarreira, addBotao, addPortal };
  exigir(addFreio === 1 && addBarreira === 1 && addBotao === 2 && addPortal === 2, `contagem puxada inesperada: ${JSON.stringify(registro.puxados)}`);
  await f("02 pecas puxadas da biblioteca");

  // Arrastar DUAS VEZES SEGUIDAS pista com freio e barreira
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

  // Arrastar freio 2x e testar Ctrl+Z durante arrasto
  const idFreio = await ler(() => v300.escolherPorTipo("freio", 0.45));
  await arrastarPeca(p, idFreio, 30, -20);
  const p0 = await ler((id) => v300.pegavel(id), idFreio);
  await mouseDown(p, p0);
  await mouseMove(p, [p0[0] + 25, p0[1] + 15]); await rodar(page, 1);
  const histDurante = await ler(() => v300.historico());
  await tecla(p, "z");
  const histDepoisZ = await ler(() => v300.historico());
  exigir(histDurante[0] === histDepoisZ[0], "Ctrl+Z durante arrasto alterou histórico");
  await mouseUp(p, [p0[0] + 25, p0[1] + 15]);
  await mouseMove(p, longe); await rodar(page, 2);
  await f("05 freio arrastado 2x e Ctrl+Z durante arrasto");

  // Copiar o par (porta -> botão, portal rosa -> azul, freio+barreira)
  const antesPorta = await ler(() => v300.contagemTipos());
  const idPorta = await ler(() => v300.escolherPorTipo("porta", 0.35));
  exigir(idPorta, "sem porta");
  await tecla(p, "c"); await tecla(p, "v");
  const depoisPorta = await ler(() => v300.contagemTipos());
  exigir(depoisPorta.porta === antesPorta.porta + 1 && depoisPorta.botao === antesPorta.botao + 1,
    `copiar porta não trouxe botão: ${JSON.stringify(antesPorta)} -> ${JSON.stringify(depoisPorta)}`);
  await f("06 copiou porta (trouxe botao)");

  const antesPortal = await ler(() => v300.contagemTipos());
  const idRosa = await ler(() => v300.escolherPorTipo("portal_saida", 0.35));
  exigir(idRosa, "sem portal_saida");
  await tecla(p, "c"); await tecla(p, "v");
  const depoisPortal = await ler(() => v300.contagemTipos());
  exigir(depoisPortal.portal === antesPortal.portal + 1 && depoisPortal.portal_saida === antesPortal.portal_saida + 1,
    `copiar portal rosa não trouxe azul: ${JSON.stringify(antesPortal)} -> ${JSON.stringify(depoisPortal)}`);
  await f("07 copiou portal rosa (trouxe azul)");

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

  // Seta segurada, Ctrl+Z e Ctrl+Y, trocar tema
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
  await mouseMove(p, longe);
  await f("11 tema trocado");
  registro.estadoEditorAposEdicoes = {
    historico: await ler(() => v300.historico()),
    marcados: await ler(() => v300.marcados()),
    contagem: await ler(() => v300.contagemPista()),
  };

  // Reabrir freio-e-barreira para testar 1x..8x e «Gerar código» só depois do teste completo
  await abrirPista(page, "freio-e-barreira");
  await mouseMove(p, longe);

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

  const esperarTestePronto = async () => {
    await page.waitForFunction(
      () => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled,
      null,
      { polling: 50, timeout: 60000 }
    );
    await mouseMove(p, longe);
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

  // Checkpoint não libera Gerar código
  const band = await ler(() => v300.bandeira());
  exigir(band, "não colocou bandeira");
  await clicar(p, "#ed-testar");
  await esperarTestePronto();
  await clicar(p, '[data-velocidade="8"]');
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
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

  // <300 bolinhas (50) não libera Gerar código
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
  await mouseMove(p, longe);
  const res50 = await correrAteAcabar(600);
  exigir(res50.acabou && res50.bolinhas === 50 && res50.fimTexto.includes("300 bolinhas"), `teste 50 inesperado: ${JSON.stringify(res50)}`);
  await f("13 teste 50 bolinhas acabou sem liberar");
  await clicar(p, "#teste-voltar");
  await rodar(page, 2);
  await clicar(p, "#ed-salvar");
  await rodar(page, 2);
  exigir(await ler(() => !document.getElementById("falta-testar").hidden), "teste com 50 bolinhas liberou Gerar código!");

  // "Testar agora" -> 300 bolinhas -> 1x..8x mudando no meio -> libera Gerar código
  await clicar(p, "#falta-testar-ok");
  await esperarTestePronto();
  const quantasAtual = await ler(() => testeDoEditor.sim.bolinhas.length);
  exigir(quantasAtual === 300, `Testar agora não ajustou para 300 bolinhas: ${quantasAtual}`);
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  await clicar(p, '[data-velocidade="1"]');
  const pA = await ler(() => testeDoEditor.sim.passos);
  await rodar(page, 15);
  const pB = await ler(() => testeDoEditor.sim.passos);
  await clicar(p, '[data-velocidade="2"]');
  await rodar(page, 15);
  const pC = await ler(() => testeDoEditor.sim.passos);
  await f("14 testar velocidade 2x");
  await tecla(p, "3");
  await rodar(page, 15);
  const pD = await ler(() => testeDoEditor.sim.passos);
  await clicar(p, '[data-velocidade="8"]');
  await rodar(page, 15);
  const pE = await ler(() => testeDoEditor.sim.passos);
  await f("15 testar velocidade 8x");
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

  await rodar(page, 2, 600);
  const abriuNomes = await ler(() => ({
    testeEscondido: document.getElementById("teste-externo").hidden,
    nomesVisivel: !document.getElementById("nomes-externo").hidden,
  }));
  exigir(abriuNomes.testeEscondido && abriuNomes.nomesVisivel, `não voltou sozinho para nomes: ${JSON.stringify(abriuNomes)}`);
  await f("17 janela nomes aberta apos teste completo");

  for (const [idC, txt] of [["nomes-pista", "Freio Barreira V3"], ["nomes-autor", "Bancada"]]) {
    await preencherCampo(p, "#" + idC, txt);
  }
  await clicar(p, "#nomes-ok");
  await rodar(page, 2);
  exigir(await ler(() => !document.getElementById("codigo-externo").hidden), "não gerou código");
  const codigoGerado = await ler(() => ({
    codigo: document.getElementById("codigo-texto").value,
    info: document.getElementById("codigo-info").textContent,
  }));
  await mouseMove(p, longe);
  await f("18 codigo gerado");
  await clicar(p, "#codigo-fechar");
  await rodar(page, 2);

  // Mexer volta a travar; Ctrl+Z volta a liberar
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
const { b, info } = await abrirNavegador(o.motor);
const r = {};
const anotar = (x) =>
  appendFileSync(saida, JSON.stringify({ prova: "uso", motor: o.motor, worker: o.worker, candidata: CAND.slice(0, 8), ...x }) + "\n");

try {
  const limite = 2;
  for (let idx = 0; idx < lados.length; idx += limite) {
    const lote = lados.slice(idx, idx + limite);
    const fim = await Promise.allSettled(
      lote.map(async (lado) => {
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
  }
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
    ruins.push({
      idx: i, nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx,
      VC: im ? null : diferenca(v.png, q("C").png, 10),
      VV2: ri ? null : diferenca(v.png, q("V2").png, 10),
    });
    if (o.png) for (const k of ["V", "C", "V2", "X"]) writeFileSync(`${o.png}/${o.motor}-uso-w${+o.worker}-${String(i).padStart(2, "0")}-${k}.png`, q(k).png);
  }
});

const mutOk = !r.ME || c.mutanteE.imagem > 0 || c.mutanteE.estado > 0 || !!c.mutanteE.parou;
const passou = !ruins.length && c.dadosIguais && c.codigoExatoIgual && limpo.console && limpo.semErros && mutOk;
anotar({ ...info, resumo: c, ruins, limpo, passou });
console.log("uso", o.motor, o.worker ? "worker=1" : "pagina", JSON.stringify(c), JSON.stringify(limpo), passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins.slice(0, 6)) : "");
process.exitCode = passou ? 0 : 1;
