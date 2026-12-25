// G194: roteiros das cenas da I184 (testar, extras, editor) e classificação de grupos.
import { abrirPista, apertar, clicar, foto, mouse, rodar, soltarTecla, tecla } from "./comum.mjs";

const longe = [3, 400];
const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };

// Lotes na ordem de prioridade do brief: Testar (3D e 2D), Extras, Editor/Abertura.
export const LOTES = [
  // Prioridade 1: Testar (inclui 3D e 2D)
  { id: "testar-cima1-1", grupo: "testar", pista: "cima1", dpr: 1 },
  { id: "testar-tudo-caro-1", grupo: "testar", pista: "tudo-caro", dpr: 1 },
  { id: "testar-cima4-corte-1", grupo: "testar", pista: "cima4-corte", dpr: 1 },
  { id: "testar-canhoes-198-1", grupo: "testar", pista: "canhoes-198", dpr: 1 },
  { id: "testar-cima1-2", grupo: "testar", pista: "cima1", dpr: 2 },
  { id: "testar-tudo-caro-2", grupo: "testar", pista: "tudo-caro", dpr: 2 },
  // Prioridade 2: Extras (temas 2x, 3D com 2+1 temas LRU, pos-Testar, 1000 bolinhas 3D em 2+1 zooms)
  { id: "extras-cima1-1", grupo: "extras", pista: "cima1", dpr: 1 },
  { id: "extras-tudo-caro-1", grupo: "extras", pista: "tudo-caro", dpr: 1 },
  { id: "extras-cima1-2", grupo: "extras", pista: "cima1", dpr: 2 },
  { id: "extras-tudo-caro-2", grupo: "extras", pista: "tudo-caro", dpr: 2 },
  // Prioridade 3: Editor e abertura
  { id: "editor-cima1-1", grupo: "editor", pista: "cima1", dpr: 1 },
  { id: "editor-tudo-caro-1", grupo: "editor", pista: "tudo-caro", dpr: 1 },
  { id: "editor-cima4-1", grupo: "editor", pista: "cima4", dpr: 1 },
  { id: "editor-canhoes-198-1", grupo: "editor", pista: "canhoes-198", dpr: 1 },
  { id: "editor-cima1-2", grupo: "editor", pista: "cima1", dpr: 2 },
  { id: "editor-tudo-caro-2", grupo: "editor", pista: "tudo-caro", dpr: 2 },
];

export function subgrupoDaCena(grupo, nome) {
  if (grupo === "editor") {
    if (nome === "tela inicial" || nome === "de volta à tela inicial") return "Abertura";
    return "Editor";
  }
  if (grupo === "testar") {
    if (/3D/.test(nome)) return "Testar 3D";
    if (/2D|pausado|de volta da pausa|recomeçado|chegada pela bandeira/.test(nome)) return "Testar 2D";
    return "Editor (pós-Testar)";
  }
  if (grupo === "extras") {
    if (/3D/.test(nome)) return "Extras 3D";
    return "Extras Editor";
  }
  return grupo;
}

export async function executarEditor(p, l, pista) {
  const { page, cdp } = p, f = (nome) => foto(p, nome, l), ler = (e, a) => page.evaluate(e, a);
  await ler(async () => { const e = document.getElementById("ed-lista"); e.style.display = "none"; await F.pintar(); e.style.display = ""; await F.pintar(); });
  await f("tela inicial");
  await abrirPista(page, pista); await mouse(cdp, "mouseMoved", longe); await f("pista aberta");
  await clicar(p, "#ed-tema"); exigir(!(await ler(() => document.getElementById("ed-temas").hidden)), "a lista de temas não abriu"); await mouse(cdp, "mouseMoved", longe); await f("lista de temas aberta");
  const outro = await ler(() => [...document.querySelectorAll("#ed-temas button")].find((b) => !b.classList.contains("escolhido") && !b.disabled).dataset.tema);
  await clicar(p, `#ed-temas button[data-tema="${outro}"]`); await mouse(cdp, "mouseMoved", longe); await f("tema trocado, lista aberta");
  await clicar(p, "#ed-tema"); await mouse(cdp, "mouseMoved", longe); await f("tema trocado, lista fechada");
  await clicar(p, "#ed-salvar");
  if (await ler(() => !document.getElementById("nomes-externo").hidden)) {
    for (const [c, t] of [["nomes-pista", "Outro nome"], ["nomes-autor", "Bancada"]]) {
      await clicar(p, "#" + c);
      await ler((c) => document.getElementById(c).select(), c);
      await cdp.send("Input.insertText", { text: t });
    }
    await f("janela do nome");
    await clicar(p, "#nomes-ok");
    exigir(!(await ler(() => document.getElementById("codigo-externo").hidden)), "não gerou o código");
    await mouse(cdp, "mouseMoved", longe);
    await f("código gerado");
    await clicar(p, "#codigo-fechar");
  } else {
    await f("Gerar código recusado");
    await ler(() => { const c = document.getElementById("ed-nome"); c.value = "Outro nome"; c.dispatchEvent(new Event("input", { bubbles: true })); });
  }
  await mouse(cdp, "mouseMoved", longe); await f("renomeada");
  await tecla(p, "z"); await f("tema desfeito"); await tecla(p, "y"); await f("tema refeito");

  async function arrastar(rotulo, id, alvos, minimo) {
    const p0 = await ler((id) => i160.pegavel(id), id); exigir(p0, `${rotulo}: sem ponto para pegar`);
    await mouse(cdp, "mouseMoved", p0); await rodar(page, 1); await mouse(cdp, "mousePressed", p0, 1);
    const antes = l.length; let ult = p0;
    for (const [i, [dx, dy]] of alvos.entries()) {
      const de = ult, para = [p0[0] + dx, p0[1] + dy];
      for (let k = 1; k <= 4; k++) {
        await mouse(cdp, "mouseMoved", [de[0] + ((para[0] - de[0]) * k) / 4, de[1] + ((para[1] - de[1]) * k) / 4], 1);
        await rodar(page, 1);
      }
      ult = para;
      const a = await ler(() => i160.arraste());
      exigir(a && a.tipo === "mover" && a.moveu && a.ids >= minimo, `${rotulo}: o arrasto não vale: ${JSON.stringify(a)}`);
      await f(`${rotulo}, momento ${i + 1}`);
    }
    exigir(new Set(l.slice(antes).map((x) => x.sha)).size === alvos.length, `${rotulo}: momentos com a mesma imagem`);
    await mouse(cdp, "mouseReleased", ult); await mouse(cdp, "mouseMoved", longe); await rodar(page, 2); await f(`${rotulo}, solta`);
  }

  let id = await ler(() => i160.escolher(0, 1, 0.35)); await f("peça escolhida"); await ler(() => i160.soltarEscolha()); await rodar(page, 2);
  await arrastar("peça", id, [[37, 21], [-120, -47], [83, -90]], 1);
  await tecla(p, "z"); await f("peça, desfeito"); await tecla(p, "y"); await f("peça, refeito"); await tecla(p, "z");
  await ler(() => i160.escolher(1, 3, 0.35)); await tecla(p, "e"); await f("girada"); await tecla(p, "z"); await f("giro desfeito");
  id = await ler(() => i160.grupo(0, 2, 4, 0.35)); await rodar(page, 2);
  await arrastar("grupo", id, [[45, -30], [-90, 66], [128, 71]], 2); await tecla(p, "z"); await f("grupo, desfeito");
  id = await ler(() => i160.escolher(1, 2, 0.35)); const x0 = await ler((id) => i160.lugar(id), id);
  await apertar(p, "ArrowRight", 11); await f("seta segurada");
  const x1 = await ler((id) => i160.lugar(id), id);
  exigir(Math.abs(x1[0] - x0[0] - 120) < 1e-6, `a seta segurada não andou 12 passos: ${x0} ${x1}`);
  await soltarTecla(p, "ArrowRight"); await f("seta solta");
  await apertar(p, "z", 11); await f("desfazer segurado"); await soltarTecla(p, "z");
  exigir(Math.abs((await ler((id) => i160.lugar(id), id))[0] - x0[0]) < 1e-6, "desfazer segurado não voltou ao lugar");
  await apertar(p, "y", 4); await soltarTecla(p, "y"); await f("refazer segurado");
  await tecla(p, "Delete"); await f("peça apagada");
  if ((await ler(() => i160.quantas())) < 200) {
    await clicar(p, '.ed-aba[data-grupo="Pista"]'); await rodar(page, 1);
    const q = await ler(() => {
      const r = [...document.querySelectorAll(".ed-peca-h")].find((x) => !x.hidden && x.dataset.tipo === "reta").getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    const n0 = await ler(() => i160.quantas());
    await mouse(cdp, "mouseMoved", q); await mouse(cdp, "mousePressed", q, 1);
    for (let k = 1; k <= 8; k++) {
      await mouse(cdp, "mouseMoved", [q[0] + ((700 - q[0]) * k) / 8, q[1] + ((330 - q[1]) * k) / 8], 1);
      await rodar(page, 1);
    }
    exigir((await ler(() => i160.quantas())) === n0 + 1, "a peça da biblioteca não veio");
    await f("peça da biblioteca na mão");
    await mouse(cdp, "mouseReleased", [700, 330]); await mouse(cdp, "mouseMoved", longe); await f("peça da biblioteca solta");
    await tecla(p, "z"); await f("biblioteca desfeita");
  }
  await tecla(p, "z"); await f("apagar desfeito");
  exigir(!(await ler(() => document.getElementById("ed-setas").checked)), "Sentido da Pista já veio marcado");
  await clicar(p, "#ed-setas"); await mouse(cdp, "mouseMoved", longe);
  exigir((await ler(() => i160.setas())) > 0, "sem setas");
  await f("Sentido da Pista, perto");
  await ler(() => i160.verTudo());
  await f("Sentido da Pista, pista toda");
  let recusa = null;
  if (pista === "cima4") {
    await clicar(p, "#ed-testar");
    recusa = await ler(() => [document.getElementById("ed-recados").textContent, document.getElementById("teste-externo").hidden]);
    exigir(recusa[1], "a cima4 inteira abriu no Testar");
    await f("Testar recusado (não cabe no campo)");
  }
  await clicar(p, "#ed-sair"); await rodar(page, 2);
  if (await ler(() => document.getElementById("ed-lista").hidden)) { await clicar(p, "#ed-sair"); await rodar(page, 2); }
  exigir(!(await ler(() => document.getElementById("ed-lista").hidden)), "não voltou ao começo");
  await f("de volta à tela inicial");
  return { recusa };
}

export async function executarTestar(p, l, pista) {
  const { page, cdp } = p, f = (nome) => foto(p, nome, l), ler = (e, a) => page.evaluate(e, a), marcos = {};
  const abrir = async () => { await clicar(p, "#ed-testar"); await page.waitForFunction(() => window.testeDoEditor.sim, null, { polling: 50, timeout: 60000 }); await mouse(cdp, "mouseMoved", longe); await rodar(page, 2); };
  const modo = async (m) => { await clicar(p, `[data-modo="${m}"]`); await mouse(cdp, "mouseMoved", longe); await rodar(page, 1); };
  const ate = async (passos, chegaram) => { for (;;) { const r = await ler(([a, b]) => F.ate(a, b), [passos, chegaram ?? 1e9]); if (r[0] >= passos || r[1] >= (chegaram ?? 1e9)) return r; } };
  async function momento(nome) {
    marcos[nome] = await ler(() => { const s = testeDoEditor.sim; return [s.passos, s.chegaram.length, s.sairam.length]; });
    await f(`${nome}, 2D`); await modo("3d"); await f(`${nome}, 3D`);
    await ler(() => { const t = testeDoEditor, v = t.sim.bolinhas.filter((b) => b.viva), b = v[v.length >> 1]; F.cam = { ...t.cam }; if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.8 }); });
    await f(`${nome}, 3D de perto`); await modo("simples"); await f(`${nome}, 2D de perto`); await ler(() => { Object.assign(testeDoEditor.cam, F.cam); });
  }
  await abrirPista(page, pista); await abrir(); await momento("largada");
  await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe); await rodar(page, 45);
  exigir(await ler(() => testeDoEditor.sim.largou), "não largou"); await momento("logo depois de largar");
  await ate({ cima1: 900, "canhoes-198": 480 }[pista] ?? 1800); await momento("meio");
  const pausar = () => ler(() => document.querySelector('[data-teste="pausar"]').click());
  await pausar(); const a = await ler(() => testeDoEditor.sim.passos); await f("pausado");
  await rodar(page, 30); exigir((await ler(() => testeDoEditor.sim.passos)) === a && (await ler(() => testeDoEditor.pausado)), "andou pausado");
  await pausar(); await rodar(page, 10); exigir((await ler(() => testeDoEditor.sim.passos)) > a, "não voltou da pausa");
  await f("de volta da pausa");
  if (pista === "cima1") { await ate(9000, 100); await momento("perto do fim"); }
  if (pista === "canhoes-198") { await ate(840); await momento("perto do fim"); }
  await clicar(p, "#teste-recomecar"); await rodar(page, 3); await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe); await ate(240); await f("recomeçado");
  await clicar(p, "#teste-voltar"); await rodar(page, 2); await f("de volta ao editor");
  const bandeira = await ler(() => i160.bandeira());
  if (bandeira) {
    await f("bandeira no editor");
    await abrir(); await momento("largada da bandeira");
    await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe);
    await ate(pista === "cima1" ? 60 : 180); await momento("fim da pista, pela bandeira");
    const fim = await ate(2400, 15); marcos.chegadaPelaBandeira = fim; await f("chegada pela bandeira");
    await clicar(p, "#teste-voltar"); await rodar(page, 2);
  }
  await ler(() => { i160.semBandeira(); i160.escolher(1, 2, 0.35); }); await rodar(page, 1);
  const antes = await ler(() => i160.pista()), blocosAntes = await ler(() => i160.conteudo());
  for (const t of ["ArrowDown", "ArrowDown", "ArrowRight"]) await tecla(p, t);
  exigir((await ler(() => i160.pista())) !== antes, "a peça não mexeu na pista");
  marcos.errosDepoisDeMover = await ler(() => [i160.podeTestar(), i160.erros()]);
  await f("peça movida antes de testar de novo");
  await abrir(); await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe);
  await momento("de novo, largada"); await ate(600); await momento("de novo, com a peça movida");
  await clicar(p, "#teste-voltar"); await rodar(page, 2);
  for (let k = 0; k < 3; k++) await tecla(p, "z");
  marcos.desfazerDevolveu = (await ler(() => i160.pista())) === antes;
  marcos.desfazerDevolveuAsPecas = (await ler(() => i160.conteudo())) === blocosAntes;
  await f("desfeito depois do Testar");
  const cv = await ler(() => i160.canhaoEVizinha()); marcos.canhao = cv;
  if (cv) {
    const ver3D = async (nome) => {
      await abrir(); await modo("3d");
      await ler((id) => { const c = testeDoEditor.pista.canhoes.find((q) => q.bloco === id); Object.assign(testeDoEditor.cam, { x: c.de[0], y: c.de[1], zoom: 1.2 }); }, cv.canhao);
      await f(nome); await modo("simples"); await clicar(p, "#teste-voltar"); await rodar(page, 2);
    };
    const parado = async (id) => { await ler((id) => i160.marcar(id), id); await rodar(page, 1); for (const t of ["ArrowDown", "ArrowRight", "ArrowDown"]) await tecla(p, t); };
    await ver3D("canhão em 3D");
    await parado(cv.vizinha); await ver3D("canhão em 3D, vizinha movida");
    await parado(cv.canhao); await ver3D("canhão em 3D, ele movido");
    for (let k = 0; k < 3; k++) await tecla(p, "z"); await ver3D("canhão em 3D, ele desfeito");
    for (let k = 0; k < 3; k++) await tecla(p, "z"); await ver3D("canhão em 3D, tudo desfeito");
  }
  return { marcos, bandeira };
}

export async function executarExtras(p, l, pista) {
  const { page, cdp } = p, f = (nome) => foto(p, nome, l), ler = (e, a) => page.evaluate(e, a);
  const abrirTeste = async () => { await clicar(p, "#ed-testar"); await page.waitForFunction(() => window.testeDoEditor.sim, null, { polling: 50, timeout: 60000 }); await mouse(cdp, "mouseMoved", longe); await rodar(page, 2); };
  const modo = async (m) => { await clicar(p, `[data-modo="${m}"]`); await mouse(cdp, "mouseMoved", longe); await rodar(page, 1); };
  const ate = async (passos) => { for (;;) { const r = await ler((a) => F.ate(a, 1e9), passos); if (r[0] >= passos) return r; } };
  const voltar = async () => { await clicar(p, "#teste-voltar"); await rodar(page, 2); };
  const escolherTema = async (tema) => {
    if (await ler(() => document.getElementById("ed-temas").hidden)) {
      await clicar(p, "#ed-tema");
      exigir(!(await ler(() => document.getElementById("ed-temas").hidden)), "lista de temas não abriu");
    }
    await clicar(p, `#ed-temas button[data-tema="${tema}"]`);
    await clicar(p, "#ed-tema"); await mouse(cdp, "mouseMoved", longe); await rodar(page, 1);
  };

  await abrirPista(page, pista); await mouse(cdp, "mouseMoved", longe);
  await clicar(p, "#ed-tema"); exigir(!(await ler(() => document.getElementById("ed-temas").hidden)), "temas 1a vez não abriu"); await mouse(cdp, "mouseMoved", longe);
  await f("lista de temas aberta (1a vez)");
  const temas = await ler(() => {
    const botoes = [...document.querySelectorAll("#ed-temas button")].filter((b) => !b.disabled);
    const atual = botoes.find((b) => b.classList.contains("escolhido"))?.dataset.tema;
    const outros = botoes.filter((b) => b.dataset.tema !== atual).map((b) => b.dataset.tema);
    return [atual, outros[0], outros[1]];
  });
  exigir(temas.every(Boolean), "menos de 3 temas disponíveis");
  await clicar(p, "#ed-tema"); await mouse(cdp, "mouseMoved", longe); await rodar(page, 1);
  await clicar(p, "#ed-tema"); exigir(!(await ler(() => document.getElementById("ed-temas").hidden)), "temas 2a vez não abriu"); await mouse(cdp, "mouseMoved", longe);
  await f("lista de temas aberta (2a vez)");
  await clicar(p, "#ed-tema"); await mouse(cdp, "mouseMoved", longe);

  const rodar3D = async (rotulo) => {
    await abrirTeste(); await modo("3d"); await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe); await ate(60);
    await ler(() => { const t = testeDoEditor, v = t.sim.bolinhas.filter((b) => b.viva), b = v[v.length >> 1]; if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.75 }); });
    await f(rotulo); await modo("simples"); await voltar();
  };
  await rodar3D("Testar 3D tema A (1a vez)");
  await rodar3D("Testar 3D tema A (2a vez)");
  await escolherTema(temas[1]); await rodar3D("Testar 3D tema B (1a vez)");
  await escolherTema(temas[0]); await rodar3D("Testar 3D tema A (alternado)");
  await escolherTema(temas[1]); await rodar3D("Testar 3D tema B (alternado)");
  await escolherTema(temas[2]); await rodar3D("Testar 3D tema C (3o tema)");
  await escolherTema(temas[0]); await rodar3D("Testar 3D tema A (apos 3o tema)");

  await escolherTema(temas[1]); await f("pos-testar: tema trocado");
  await tecla(p, "z"); await f("pos-testar: tema desfeito");
  await tecla(p, "y"); await f("pos-testar: tema refeito");

  const id = await ler(() => i160.escolher(1, 2, 0.35));
  const x0 = await ler((id) => i160.lugar(id), id);
  await apertar(p, "ArrowRight", 11); await f("pos-testar: seta segurada");
  const x1 = await ler((id) => i160.lugar(id), id);
  exigir(Math.abs(x1[0] - x0[0] - 120) < 1e-6, `pos-testar seta não andou 120: ${x0} -> ${x1}`);
  await soltarTecla(p, "ArrowRight"); await f("pos-testar: seta solta");
  await apertar(p, "z", 11); await f("pos-testar: desfazer segurado"); await soltarTecla(p, "z");
  exigir(Math.abs((await ler((id) => i160.lugar(id), id))[0] - x0[0]) < 1e-6, "pos-testar desfazer segurado não voltou");
  await apertar(p, "y", 4); await soltarTecla(p, "y"); await f("pos-testar: refazer segurado");
  for (let k = 0; k < 5; k++) await tecla(p, "z");

  await tecla(p, "Delete"); await rodar(page, 1);
  exigir((await ler(() => i160.quantas())) < 200, "pista com >= 200 peças para teste da biblioteca");
  await clicar(p, '.ed-aba[data-grupo="Pista"]'); await rodar(page, 1);
  const q = await ler(() => {
    const r = [...document.querySelectorAll(".ed-peca-h")].find((x) => !x.hidden && x.dataset.tipo === "reta").getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  const n0 = await ler(() => i160.quantas());
  await mouse(cdp, "mouseMoved", q); await mouse(cdp, "mousePressed", q, 1);
  for (let k = 1; k <= 8; k++) {
    await mouse(cdp, "mouseMoved", [q[0] + ((700 - q[0]) * k) / 8, q[1] + ((330 - q[1]) * k) / 8], 1);
    await rodar(page, 1);
  }
  exigir((await ler(() => i160.quantas())) === n0 + 1, "pos-testar biblioteca não trouxe peça");
  await f("pos-testar: biblioteca na mao");
  await mouse(cdp, "mouseReleased", [700, 330]); await mouse(cdp, "mouseMoved", longe); await f("pos-testar: biblioteca solta");
  await tecla(p, "z"); await f("pos-testar: biblioteca desfeita");
  await tecla(p, "y"); await f("pos-testar: biblioteca refeita");
  await tecla(p, "z"); await tecla(p, "z");

  await abrirTeste();
  await ler(() => {
    const campo = document.getElementById("teste-quantas");
    campo.value = "1000";
    campo.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await clicar(p, "#teste-recomecar");
  await page.waitForFunction(() => window.testeDoEditor.sim && window.testeDoEditor.sim.bolinhas.length === 1000, null, { polling: 50, timeout: 60000 });
  await rodar(page, 2); await modo("3d"); await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe); await ate(180);
  const bolinhas = await ler(() => testeDoEditor.sim.bolinhas.length);
  exigir(bolinhas === 1000, `esperava 1000 bolinhas, veio ${bolinhas}`);
  const mirarPelotao = async (z) => {
    await ler((zoom) => {
      const t = testeDoEditor, v = t.sim.bolinhas.filter((b) => b.viva);
      const b = v[v.length >> 1] || t.sim.bolinhas[0];
      Object.assign(t.cam, { x: b.x, y: b.y, zoom });
    }, z);
  };
  for (const [rotulo, z, passoAlvo] of [
    ["1000 bolinhas 3D zoom 0.55 (1a)", 0.55, 192],
    ["1000 bolinhas 3D zoom 1.05 (1a)", 1.05, 204],
    ["1000 bolinhas 3D zoom 0.55 (2a)", 0.55, 216],
    ["1000 bolinhas 3D zoom 1.05 (2a)", 1.05, 228],
    ["1000 bolinhas 3D zoom 1.45 (3o)", 1.45, 240],
    ["1000 bolinhas 3D zoom 0.55 (apos despejo)", 0.55, 252],
  ]) {
    await ate(passoAlvo); await mirarPelotao(z); await f(rotulo);
  }
  await modo("simples"); await voltar();
  return { temas, bolinhas };
}

export async function executarGrupo(grupo, p, l, pista) {
  if (grupo === "editor") return executarEditor(p, l, pista);
  if (grupo === "testar") return executarTestar(p, l, pista);
  if (grupo === "extras") return executarExtras(p, l, pista);
  throw new Error("grupo desconhecido: " + grupo);
}
