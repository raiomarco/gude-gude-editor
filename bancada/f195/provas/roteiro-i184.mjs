// I160: base contra a junção de todos os PRs, em imagem (página inteira) e estado. Um Chrome por processo.
// Lados: V (base), C (candidata), V2 (base de novo: o ruído), X (candidata com 1 pixel plantado) e, com --mutante, M (candidata com 2 erros plantados).
// uso: node roteiro.mjs <editor|testar|salvar> <saida.jsonl> [--pista cima1] [--dpr 1] [--mutante] [--png <pasta>] [--todas]
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./png.mjs";
import { BASE, CAND, abrirPagina, abrirPista, apertar, chrome, clicar, foto, mouse, rodar, servir, soltarTecla, tecla } from "./comum-i184.mjs";
const { values: o, positionals: [prova, saida] } = parseArgs({ allowPositionals: true, options: { pista: { type: "string", default: "cima1" }, dpr: { type: "string", default: "1" }, png: { type: "string", default: "" }, mutante: { type: "boolean", default: false }, todas: { type: "boolean", default: false } } });
const dpr = +o.dpr, anotar = (x) => appendFileSync(saida, JSON.stringify({ prova, pista: o.pista, dpr, base: BASE, candidata: CAND, ...x }) + "\n");
const longe = [3, 400], exigir = (ok, texto) => { if (!ok) throw new Error(texto); };

async function editor(p, l) {
  const { page, cdp } = p, f = (nome) => foto(p, nome, l), ler = (e, a) => page.evaluate(e, a);
  // 1. Abertura (a tela inicial é escondida e mostrada de novo: crua, em DPR 1, a base já difere dela mesma em 11 pixels; ver bancada/i156)
  await ler(async () => { const e = document.getElementById("ed-lista"); e.style.display = "none"; await F.pintar(); e.style.display = ""; await F.pintar(); }); await f("tela inicial");
  await abrirPista(page, o.pista); await mouse(cdp, "mouseMoved", longe); await f("pista aberta");
  await clicar(p, "#ed-tema"); exigir(!(await ler(() => document.getElementById("ed-temas").hidden)), "a lista de temas não abriu"); await mouse(cdp, "mouseMoved", longe); await f("lista de temas aberta");
  // 2. Editor
  const outro = await ler(() => [...document.querySelectorAll("#ed-temas button")].find((b) => !b.classList.contains("escolhido") && !b.disabled).dataset.tema);
  await clicar(p, `#ed-temas button[data-tema="${outro}"]`); await mouse(cdp, "mouseMoved", longe); await f("tema trocado, lista aberta");
  await clicar(p, "#ed-tema"); await mouse(cdp, "mouseMoved", longe); await f("tema trocado, lista fechada");
  // (no editor público o nome só muda na janela do Gerar código; a cima4 inteira não gera, então vai pelo campo escondido)
  await clicar(p, "#ed-salvar");
  if (await ler(() => !document.getElementById("nomes-externo").hidden)) {
    for (const [c, t] of [["nomes-pista", "Outro nome"], ["nomes-autor", "Bancada"]]) { await clicar(p, "#" + c); await ler((c) => document.getElementById(c).select(), c); await cdp.send("Input.insertText", { text: t }); }
    await f("janela do nome"); await clicar(p, "#nomes-ok"); exigir(!(await ler(() => document.getElementById("codigo-externo").hidden)), "não gerou o código"); await mouse(cdp, "mouseMoved", longe); await f("código gerado"); await clicar(p, "#codigo-fechar");
  } else { await f("Gerar código recusado"); await ler(() => { const c = document.getElementById("ed-nome"); c.value = "Outro nome"; c.dispatchEvent(new Event("input", { bubbles: true })); }); }
  await mouse(cdp, "mouseMoved", longe); await f("renomeada");
  await tecla(p, "z"); await f("tema desfeito"); await tecla(p, "y"); await f("tema refeito");

  async function arrastar(rotulo, id, alvos, minimo) {
    const p0 = await ler((id) => i160.pegavel(id), id); exigir(p0, `${rotulo}: sem ponto para pegar`);
    await mouse(cdp, "mouseMoved", p0); await rodar(page, 1); await mouse(cdp, "mousePressed", p0, 1);
    const antes = l.length; let ult = p0;
    for (const [i, [dx, dy]] of alvos.entries()) { const de = ult, para = [p0[0] + dx, p0[1] + dy]; for (let k = 1; k <= 4; k++) { await mouse(cdp, "mouseMoved", [de[0] + ((para[0] - de[0]) * k) / 4, de[1] + ((para[1] - de[1]) * k) / 4], 1); await rodar(page, 1); } ult = para;
      const a = await ler(() => i160.arraste()); exigir(a && a.tipo === "mover" && a.moveu && a.ids >= minimo, `${rotulo}: o arrasto não vale: ${JSON.stringify(a)}`);
      await f(`${rotulo}, momento ${i + 1}`); }
    exigir(new Set(l.slice(antes).map((x) => x.sha)).size === alvos.length, `${rotulo}: momentos com a mesma imagem`);
    await mouse(cdp, "mouseReleased", ult); await mouse(cdp, "mouseMoved", longe); await rodar(page, 2); await f(`${rotulo}, solta`);
  }
  let id = await ler(() => i160.escolher(0, 1, 0.35)); await f("peça escolhida"); await ler(() => i160.soltarEscolha()); await rodar(page, 2);
  await arrastar("peça", id, [[37, 21], [-120, -47], [83, -90]], 1); await tecla(p, "z"); await f("peça, desfeito"); await tecla(p, "y"); await f("peça, refeito"); await tecla(p, "z");
  await ler(() => i160.escolher(1, 3, 0.35)); await tecla(p, "e"); await f("girada"); await tecla(p, "z"); await f("giro desfeito");
  id = await ler(() => i160.grupo(0, 2, 4, 0.35)); await rodar(page, 2);
  await arrastar("grupo", id, [[45, -30], [-90, 66], [128, 71]], 2); await tecla(p, "z"); await f("grupo, desfeito");
  id = await ler(() => i160.escolher(1, 2, 0.35)); const x0 = await ler((id) => i160.lugar(id), id);
  await apertar(p, "ArrowRight", 11); await f("seta segurada"); const x1 = await ler((id) => i160.lugar(id), id);
  exigir(Math.abs(x1[0] - x0[0] - 120) < 1e-6, `a seta segurada não andou 12 passos: ${x0} ${x1}`);
  await soltarTecla(p, "ArrowRight"); await f("seta solta");
  await apertar(p, "z", 11); await f("desfazer segurado"); await soltarTecla(p, "z"); exigir(Math.abs((await ler((id) => i160.lugar(id), id))[0] - x0[0]) < 1e-6, "desfazer segurado não voltou ao lugar");
  await apertar(p, "y", 4); await soltarTecla(p, "y"); await f("refazer segurado");
  // apaga a peça e puxa uma da biblioteca até a tela (a frente biblioteca-uma)
  await tecla(p, "Delete"); await f("peça apagada");
  if ((await ler(() => i160.quantas())) < 200) {   // (a cima4 já passa do limite de peças)
  await clicar(p, '.ed-aba[data-grupo="Pista"]'); await rodar(page, 1);
  const q = await ler(() => { const r = [...document.querySelectorAll(".ed-peca-h")].find((x) => !x.hidden && x.dataset.tipo === "reta").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }), n0 = await ler(() => i160.quantas());
  await mouse(cdp, "mouseMoved", q); await mouse(cdp, "mousePressed", q, 1);
  for (let k = 1; k <= 8; k++) { await mouse(cdp, "mouseMoved", [q[0] + ((700 - q[0]) * k) / 8, q[1] + ((330 - q[1]) * k) / 8], 1); await rodar(page, 1); }
  exigir((await ler(() => i160.quantas())) === n0 + 1, "a peça da biblioteca não veio"); await f("peça da biblioteca na mão");
  await mouse(cdp, "mouseReleased", [700, 330]); await mouse(cdp, "mouseMoved", longe); await f("peça da biblioteca solta"); await tecla(p, "z"); await f("biblioteca desfeita"); }
  await tecla(p, "z"); await f("apagar desfeito");
  exigir(!(await ler(() => document.getElementById("ed-setas").checked)), "Sentido da Pista já veio marcado"); await clicar(p, "#ed-setas"); await mouse(cdp, "mouseMoved", longe);
  exigir((await ler(() => i160.setas())) > 0, "sem setas"); await f("Sentido da Pista, perto"); await ler(() => i160.verTudo()); await f("Sentido da Pista, pista toda");
  let recusa = null;
  if (o.pista === "cima4") { await clicar(p, "#ed-testar"); recusa = await ler(() => [document.getElementById("ed-recados").textContent, document.getElementById("teste-externo").hidden]); exigir(recusa[1], "a cima4 inteira abriu no Testar"); await f("Testar recusado (não cabe no campo)"); }
  await clicar(p, "#ed-sair"); await rodar(page, 2); if (await ler(() => document.getElementById("ed-lista").hidden)) { await clicar(p, "#ed-sair"); await rodar(page, 2); }
  exigir(!(await ler(() => document.getElementById("ed-lista").hidden)), "não voltou ao começo"); await f("de volta à tela inicial");
  return { recusa };
}

async function testar(p, l) {
  const { page, cdp } = p, f = (nome) => foto(p, nome, l), ler = (e, a) => page.evaluate(e, a), marcos = {};
  const abrir = async () => { await clicar(p, "#ed-testar"); await page.waitForFunction(() => window.testeDoEditor.sim, null, { polling: 50, timeout: 60000 }); await mouse(cdp, "mouseMoved", longe); await rodar(page, 2); };
  const modo = async (m) => { await clicar(p, `[data-modo="${m}"]`); await mouse(cdp, "mouseMoved", longe); await rodar(page, 1); };
  const ate = async (passos, chegaram) => { for (;;) { const r = await ler(([a, b]) => F.ate(a, b), [passos, chegaram ?? 1e9]); if (r[0] >= passos || r[1] >= (chegaram ?? 1e9)) return r; } };
  // de longe em 2D, e de perto, na bolinha da vez, nos dois modos
  async function momento(nome) {
    marcos[nome] = await ler(() => { const s = testeDoEditor.sim; return [s.passos, s.chegaram.length, s.sairam.length]; });
    await f(`${nome}, 2D`); await modo("3d"); await f(`${nome}, 3D`);
    await ler(() => { const t = testeDoEditor, v = t.sim.bolinhas.filter((b) => b.viva), b = v[v.length >> 1]; F.cam = { ...t.cam }; if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.8 }); });
    await f(`${nome}, 3D de perto`); await modo("simples"); await f(`${nome}, 2D de perto`); await ler(() => { Object.assign(testeDoEditor.cam, F.cam); });
  }
  await abrirPista(page, o.pista); await abrir(); await momento("largada"); await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe); await rodar(page, 45);
  exigir(await ler(() => testeDoEditor.sim.largou), "não largou"); await momento("logo depois de largar");
  await ate({ cima1: 900, "canhoes-198": 480 }[o.pista] ?? 1800); await momento("meio");
  const pausar = () => ler(() => document.querySelector('[data-teste="pausar"]').click());
  await pausar(); const a = await ler(() => testeDoEditor.sim.passos); await f("pausado"); await rodar(page, 30); exigir((await ler(() => testeDoEditor.sim.passos)) === a && (await ler(() => testeDoEditor.pausado)), "andou pausado"); await pausar(); await rodar(page, 10);
  exigir((await ler(() => testeDoEditor.sim.passos)) > a, "não voltou da pausa"); await f("de volta da pausa");
  if (o.pista === "cima1") { await ate(9000, 100); await momento("perto do fim"); }
  if (o.pista === "canhoes-198") { await ate(840); await momento("perto do fim"); }   // (sem Final ligado: todas caem antes do passo 1800)
  await clicar(p, "#teste-recomecar"); await rodar(page, 3); await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe); await ate(240); await f("recomeçado");
  await clicar(p, "#teste-voltar"); await rodar(page, 2); await f("de volta ao editor");
  // a bandeira perto do Final: o fim da pista também nas grandes
  const bandeira = await ler(() => i160.bandeira()); if (bandeira) {   // (na pista só de canhões não há peça que aceite)
  await f("bandeira no editor");
  await abrir(); await momento("largada da bandeira"); await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe); await ate(o.pista === "cima1" ? 60 : 180); await momento("fim da pista, pela bandeira");
  const fim = await ate(2400, 15); marcos.chegadaPelaBandeira = fim; await f("chegada pela bandeira");
  await clicar(p, "#teste-voltar"); await rodar(page, 2);
  }
  // move uma peça e testa de novo: não pode sair a pista de antes
  await ler(() => { i160.semBandeira(); i160.escolher(1, 2, 0.35); }); await rodar(page, 1); const antes = await ler(() => i160.pista()), blocosAntes = await ler(() => i160.conteudo());
  for (const t of ["ArrowDown", "ArrowDown", "ArrowRight"]) await tecla(p, t); exigir((await ler(() => i160.pista())) !== antes, "a peça não mexeu na pista"); marcos.errosDepoisDeMover = await ler(() => [i160.podeTestar(), i160.erros()]); await f("peça movida antes de testar de novo");
  await abrir(); await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe); await momento("de novo, largada"); await ate(600); await momento("de novo, com a peça movida");
  await clicar(p, "#teste-voltar"); await rodar(page, 2); for (let k = 0; k < 3; k++) await tecla(p, "z"); marcos.desfazerDevolveu = (await ler(() => i160.pista())) === antes; marcos.desfazerDevolveuAsPecas = (await ler(() => i160.conteudo())) === blocosAntes; await f("desfeito depois do Testar");
  // o canhão visto em 3D, com a vizinha movida, com ele movido e tudo desfeito: a medida guardada nele não pode ficar velha
  const cv = await ler(() => i160.canhaoEVizinha()); marcos.canhao = cv;
  if (cv) {
    const ver3D = async (nome) => { await abrir(); await modo("3d"); await ler((id) => { const c = testeDoEditor.pista.canhoes.find((q) => q.bloco === id); Object.assign(testeDoEditor.cam, { x: c.de[0], y: c.de[1], zoom: 1.2 }); }, cv.canhao); await f(nome); await modo("simples"); await clicar(p, "#teste-voltar"); await rodar(page, 2); };
    const parado = async (id) => { await ler((id) => i160.marcar(id), id); await rodar(page, 1); for (const t of ["ArrowDown", "ArrowRight", "ArrowDown"]) await tecla(p, t); };
    await ver3D("canhão em 3D"); await parado(cv.vizinha); await ver3D("canhão em 3D, vizinha movida"); await parado(cv.canhao); await ver3D("canhão em 3D, ele movido");
    for (let k = 0; k < 3; k++) await tecla(p, "z"); await ver3D("canhão em 3D, ele desfeito"); for (let k = 0; k < 3; k++) await tecla(p, "z"); await ver3D("canhão em 3D, tudo desfeito");
  }
  return { marcos, bandeira };
}

// (o código guarda as peças em outra ordem, sem a dica entradaNaSequencia, e com 3 casas: a base também)
const semOrdem = (c) => { const [nome, autor, tema, blocos] = JSON.parse(c); return JSON.stringify([nome, autor, tema, blocos.map(({ entradaNaSequencia, ...b }) => JSON.stringify(b, (k, v) => (typeof v === "number" ? Math.round(v * 1e3) / 1e3 + 0 : v))).sort()]); };
// 4. Sem imagem: gera o código da pista mexida, fecha, abre o código e gera de novo
async function salvar(p) {
  const { page, cdp } = p, ler = (e, a) => page.evaluate(e, a);
  const gerar = async (autor) => { await clicar(p, "#ed-salvar"); if (await ler(() => document.getElementById("nomes-externo").hidden)) return { recusou: await ler(() => document.getElementById("ed-recados").textContent) };
    await ler((a) => { const c = document.getElementById("nomes-autor"); c.value = a; c.dispatchEvent(new Event("input", { bubbles: true })); }, autor); await clicar(p, "#nomes-ok"); exigir(!(await ler(() => document.getElementById("codigo-externo").hidden)), "não gerou: " + (await ler(() => document.getElementById("nomes-erro").textContent)));
    const r = await ler(() => ({ codigo: document.getElementById("codigo-texto").value, info: document.getElementById("codigo-info").textContent, conteudo: i160.conteudo(), pista: i160.pista(true) })); await clicar(p, "#codigo-fechar"); return r; };
  const reabrir = async (codigo) => { await clicar(p, "#ed-sair"); await rodar(page, 2); exigir(!(await ler(() => document.getElementById("ed-lista").hidden)), "saiu sem salvar?"); await ler((c) => { document.querySelector(".ext-campo").value = c; }, codigo); await clicar(p, ".ext-abrir button"); await rodar(page, 2); const e = await ler(() => document.querySelector(".ext-erro")?.textContent); exigir(!(await ler(() => document.getElementById("ed-construcao").hidden)), "o código não abriu: " + e); };
  await abrirPista(page, o.pista);
  // tema, nome e um giro feito e desfeito; e a pista inteira 30 px para o lado (sempre válida)
  await clicar(p, "#ed-tema"); await ler(() => [...document.querySelectorAll("#ed-temas button")].find((b) => !b.classList.contains("escolhido") && !b.disabled).click()); await clicar(p, "#ed-tema");
  await ler(() => { const c = document.getElementById("ed-nome"); c.value = "Salva e reaberta"; c.dispatchEvent(new Event("input", { bubbles: true })); i160.escolher(1, 2); }); await tecla(p, "e"); await tecla(p, "z");
  await cdp.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "a", code: "KeyA", windowsVirtualKeyCode: 65, modifiers: 2 }); await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "a", code: "KeyA", windowsVirtualKeyCode: 65, modifiers: 2 }); await apertar(p, "ArrowRight", 2); await soltarTecla(p, "ArrowRight");
  const um = await gerar("Bancada"); if (um.recusou) return { recusou: um.recusou };
  await reabrir(um.codigo); const aberta = await ler(() => ({ conteudo: i160.conteudo(), pista: i160.pista(true) })), dois = await gerar("Bancada"); await reabrir(dois.codigo); const outra = await ler(() => ({ conteudo: i160.conteudo(), pista: i160.pista(true) }));
  if (o.png && um.conteudo !== aberta.conteudo) { mkdirSync(o.png, { recursive: true }); writeFileSync(`${o.png}/salvar-${o.pista}-antes.json`, um.conteudo); writeFileSync(`${o.png}/salvar-${o.pista}-depois.json`, aberta.conteudo); }
  return { codigo: um.codigo, letras: um.codigo.length, info: um.info, codigoIgual: um.codigo === dois.codigo, conteudoIgual: semOrdem(um.conteudo) === semOrdem(aberta.conteudo), mesmaOrdem: um.conteudo === aberta.conteudo, pistaIgual: um.pista === aberta.pista, segundaVoltaIgual: aberta.conteudo === outra.conteudo && aberta.pista === outra.pista, pista: aberta.pista };
}

const cenas = { editor, testar, salvar }[prova], lados = prova === "salvar" ? ["V", "C"] : ["V", "C", "V2", "X", ...(o.mutante ? ["M"] : [])];
const srv = await servir(lados), { b, info } = await chrome(), r = {};
try {
  // (os lados ao mesmo tempo, cada um na sua página: o relógio é do roteiro, então a carga não muda nada)
  const fim = await Promise.allSettled(lados.map(async (lado) => {
    const t0 = Date.now(), p = await abrirPagina(b, srv, lado, dpr), l = []; p.plantar = lado === "X"; let dados, parou = null;
    try { dados = await cenas(p, l); } catch (e) { if (lado !== "M") throw new Error(`${lado}, depois de «${l.at(-1)?.nome}»: ${e.message}`); parou = e.message; }
    await new Promise((ok) => setTimeout(ok, 300));
    r[lado] = { l, dados, console: p.console, erros: p.erros, falhas: srv.pedidos.filter(([c, s]) => s !== 200 && c.startsWith(`/${lado}/`)).map(([c]) => c.replace(`/${lado}/`, "")) };
    anotar({ lado, ...info, segundos: Math.round((Date.now() - t0) / 1000), dados, parou, pedidos: srv.pedidos.filter(([c]) => c.startsWith(`/${lado}/`)).length, falhas: r[lado].falhas, console: p.console, erros: p.erros, fotos: l.map(({ nome, sha, estado }) => ({ nome, sha, estado })) });
    await p.ctx.close();
  }));
  const ruins = fim.filter((x) => x.status === "rejected").map((x) => x.reason.message); if (ruins.length) throw new Error(ruins.join("\n"));
} finally { await b.close(); srv.fechar(); }
const V = r.V, C = r.C, limpo = { console: JSON.stringify(V.console) === JSON.stringify(C.console), semErros: !C.erros.length && !C.falhas.length, V: [V.console.length, V.erros.length, V.falhas.length], C: [C.console.length, C.erros.length, C.falhas.length] };
if (prova === "salvar") {
  const d = C.dados, passou = JSON.stringify(V.dados) === JSON.stringify(d) && limpo.console && limpo.semErros && (!!d.recusou || (d.conteudoIgual && d.segundaVoltaIgual));
  anotar({ resumo: { ...d, codigo: undefined }, igualABase: JSON.stringify(V.dados) === JSON.stringify(d), limpo, passou }); console.log(prova, o.pista, JSON.stringify({ ...d, codigo: undefined }), JSON.stringify(limpo), passou ? "PASSOU" : "REPROVOU"); process.exitCode = passou ? 0 : 1;
} else {
  const c = { cenas: V.l.length, imagem: 0, estado: 0, ruidoImagem: 0, ruidoEstado: 0, pixel: 0, imagensDistintas: new Set(V.l.map((x) => x.sha)).size, mutante: r.M ? { cenas: r.M.l.length, imagem: 0, estado: 0, primeiras: [] } : undefined }, ruins = [];
  exigir(["C", "V2", "X"].every((k) => r[k].l.length === V.l.length), "lados com números de cenas diferentes");
  if (o.png) mkdirSync(o.png, { recursive: true });
  V.l.forEach((v, i) => {
    const q = (k) => r[k].l[i], im = q("C").sha === v.sha, es = q("C").estado === v.estado, ri = q("V2").sha === v.sha, re = q("V2").estado === v.estado, px = q("X").sha !== q("C").sha, dp = px ? diferenca(q("C").png, q("X").png) : null, dx = dp && dp.caixa[0] <= 640 * dpr && dp.caixa[2] >= 640 * dpr && dp.caixa[1] <= 400 * dpr && dp.caixa[3] >= 400 * dpr ? dp.n : 0;
    c.imagem += im; c.estado += es; c.ruidoImagem += ri; c.ruidoEstado += re; c.pixel += dx > 0; if (dx > 1) c.pixelComMais = (c.pixelComMais || 0) + 1;
    const m = r.M?.l[i]; if (m) { const mi = m.sha !== q("C").sha, me = m.estado !== q("C").estado; c.mutante.imagem += mi; c.mutante.estado += me; if ((mi || me) && c.mutante.primeiras.length < 3) c.mutante.primeiras.push(v.nome + (mi ? " (imagem)" : " (só estado)")); }
    const ruim = !(im && es && ri && re && dx > 0); if (ruim) ruins.push({ nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx, VC: im ? null : diferenca(v.png, q("C").png), VV2: ri ? null : diferenca(v.png, q("V2").png), CX: dx > 0 ? undefined : dp });
    if (o.png && (ruim || o.todas)) for (const k of ruim ? ["V", "C", "V2", "X"] : ["V"]) writeFileSync(`${o.png}/${prova}-${o.pista}-${dpr}-${String(i).padStart(2, "0")}-${k}.png`, q(k).png);
    if (o.png && !es && v.bruto) for (const k of ["V", "C"]) writeFileSync(`${o.png}/${prova}-${o.pista}-${dpr}-${String(i).padStart(2, "0")}-${k}.estado.txt`, q(k).bruto);
  });
  c.dadosIguais = JSON.stringify(V.dados) === JSON.stringify(C.dados); const passou = !ruins.length && c.dadosIguais && limpo.console && limpo.semErros && (!r.M || c.mutante.imagem > 0); anotar({ resumo: c, ruins, limpo, passou });
  console.log(prova, o.pista, "DPR", dpr, JSON.stringify(c), JSON.stringify(limpo), JSON.stringify(V.dados), passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins) : ""); process.exitCode = passou ? 0 : 1;
}
