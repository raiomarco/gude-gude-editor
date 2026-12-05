import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, appendFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { loadavg } from "node:os";
import { parseArgs } from "node:util";

const { values: op } = parseArgs({ options: {
  saida: { type: "string" },
  prova: { type: "boolean" },
  janelas: { type: "boolean" },
  camada: { type: "boolean" },
  visual: { type: "string", default: "{}" },
  perfil: { type: "boolean" },
  perfilLadrilhos: { type: "boolean" },
  perfilRampa: { type: "boolean" },
  semQueda: { type: "boolean" },
  cameraFracionaria: { type: "boolean" },
  zoomMovel: { type: "boolean" },
  orcamentoVariavel: { type: "boolean" },
  trilha: { type: "boolean" },
  comparar: { type: "string", default: "base,candidata" },
  daRodada: { type: "string", default: "1" },
  casos: { type: "string", default: "." },
  retomar: { type: "boolean" },
  repeticoes: { type: "string", default: "3" },
  quadros: { type: "string", default: "3600" },
  pistas: { type: "string", default: "cima1,cima4,longa,diagonal" },
  bolinhas: { type: "string", default: "0,1000" },
  vistas: { type: "string", default: "toda,segue" },
  dpr: { type: "string", default: "1" },
  navegador: { type: "string", default: "lotes" },
  lados: { type: "string", default: "base,candidata" },
  base: { type: "string", default: "6e572f1" },
  candidata: { type: "string" },
  "fisica-da-candidata": { type: "boolean" },
  guardada: { type: "boolean" },
  aquecimento: { type: "string", default: "20" },
} });
assert(op.saida && process.env.CHROMIUM, "Informe --saida e o CHROMIUM da bancada.");
assert(["lotes", "raf"].includes(op.navegador) && [op.perfil, op.perfilLadrilhos, op.perfilRampa, op.prova, op.camada].filter(Boolean).length <= 1);
assert(!(op.janelas || op.trilha || op.orcamentoVariavel) || op.prova, "As janelas, a trilha e o relógio simulado são só para a prova de pixels.");
assert(!op.prova || op.comparar.split(",").length === 2, "Informe os dois lados da prova em --comparar.");
assert(!op["fisica-da-candidata"] || (!op.prova && op.candidata), "Informe --candidata para medir sua física no A/B.");
assert([op.repeticoes, op.quadros, op.aquecimento, op.daRodada].every(v => /^\d+$/.test(v)) && +op.repeticoes > 0 && +op.quadros > 0);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const git = (...args) => execFileSync("git", args, { maxBuffer: 8e6, encoding: "utf8" });
const fontes = new Map();
const limite = Number(op.quadros);
const chave = ({ id, n, vista, dpr, lado, rodada }) => JSON.stringify([id, n, vista, dpr, lado, rodada]);
const feitos = new Set();
if (op.retomar) for (const linha of (await readFile(op.saida, "utf8")).split("\n").filter(Boolean)) {
  const r = JSON.parse(linha);
  assert.equal(r.navegador, op.navegador);
  assert.equal(r.limite ?? r.cortes.length, limite);
  feitos.add(chave(r));
}
async function fonte(caminho) {
  if (fontes.has(caminho)) return fontes.get(caminho);
  const [, lado, arquivo] = caminho.split("/");
  let texto;
  if (lado === "bancada") texto = await readFile("." + caminho, "utf8");
  else if (lado === "pistas") texto = await readFile("bancada/pistas-estresse/" + arquivo, "utf8");
  else {
    const controleDoCanvas = lado === "candidata-canvas-padrao";
    const ref = (lado === "candidata" || controleDoCanvas) && op.candidata ? op.candidata : arquivo !== "desenho.js" ? op.base :
      { base: op.base, sombra: "c6d4a33", candidata: op.candidata ?? null, f23: "e0cadbd", isolada: "pr/queda-rampa", ladrilhos: "pr/queda-ladrilhos",
        "sombra-v27": "5b96bea", "rampa-v27": "0d429dc" }[lado];
    assert(!controleDoCanvas || op.candidata, "Informe --candidata para o controle dos canvas dos ladrilhos.");
    assert.notEqual(ref, undefined, lado);
    texto = ref ? git("show", ref + ":" + arquivo) : await readFile(arquivo, "utf8");
    if (arquivo === "desenho.js") {
      if (controleDoCanvas) texto = usarContextoPadraoNosLadrilhos(texto);
      if (op.perfil) texto = instrumentar(texto);
      if (op.perfilLadrilhos || op.perfilRampa) texto = instrumentarLadrilhos(instrumentar(texto));
      if (op.perfilRampa && lado === "f23") texto = instrumentarRampa(texto);
      if (op.trilha) {
        const inicio = "function copiarLadrilho(ctx, t, z) {";
        assert(texto.includes(inicio));
        texto = texto.replace(inicio, inicio + '\n  globalThis.trilha.push([t.S, t.i, t.j, !!t.velho]);');
      }
      if (op.camada) texto += "\nexport { tirarBlocoDoDesenho };\n";
    }
  }
  fontes.set(caminho, texto);
  return texto;
}

function usarContextoPadraoNosLadrilhos(texto) {
  const inicio = texto.indexOf("function ladrilho(");
  const fim = texto.indexOf("\n}", inicio);
  const trecho = texto.slice(inicio, fim);
  const contexto = 'g = c.getContext("2d", { willReadFrequently: true });';
  assert(inicio >= 0 && fim > inicio && trecho.includes(contexto), "O pintor precisa usar canvas de ladrilho em software.");
  return texto.slice(0, inicio) + trecho.replace(contexto, 'g = c.getContext("2d");') + texto.slice(fim);
}

function instrumentarRampa(texto) {
  const de = texto.indexOf("function desenharRampa("), ate = texto.indexOf("// ---------- Cores", de);
  assert(de >= 0 && ate > de);
  let trecho = texto.slice(de, ate);
  const trocar = (a, b) => {
    assert(trecho.includes(a), a);
    trecho = trecho.replace(a, b);
  };
  const medir = (nome, a, b) => {
    trocar(a, `const t${nome} = performance.now(); ${a}`);
    trocar(b, `${b} marca("${nome}", t${nome});`);
  };
  trocar("if (!indices.length) return;", `if (!indices.length) return;
  const dados = globalThis.ladrilhoEmGeracao;
  if (dados) { dados.rampaFina = {}; dados.paredes = indices.length; }
  const marca = (nome, t) => {
    if (!dados) return;
    const s = dados.rampaFina[nome] ||= [0, 0];
    s[0] += performance.now() - t;
    s[1]++;
  };`);
  medir("PontasDaPista", "const daPista = pontasSoltas(pista.paredes);", "const daPista = pontasSoltas(pista.paredes);");
  medir("MontarLinhas", "const linhas = linhasDe(paredes).linhas;", "l.fechada = n > 2 && Math.abs(l[0][0] - l[n - 1][0]) < 0.01 && Math.abs(l[0][1] - l[n - 1][1]) < 0.01; }");
  medir("AgruparELinhas", "const grupos = montarGrupos(indices.filter((i) => !esmaece(i)));", "lista.some((i) => Math.min(Math.abs(daPista.distancias[i][0] - s0), Math.abs(daPista.distancias[i][1] - s0)) <= PERTO_DA_PONTA))]);");
  medir("RecorteFechado", "if (dentroDaLinha(qx, qy, l))", 'g.clip("evenodd");');
  trocar("{ g.clip(); return; }", '{ g.clip(); marca("RecorteFechado", tRecorteFechado); return; }');
  medir("Faixa", "g.beginPath(); for (const l of linhas) faixaDeDentro(g, l, lado);", "faixaDeDentro(g, l, lado);");
  trocar('marca("Faixa", tFaixa); g.clip();', 'marca("Faixa", tFaixa); const tClip = performance.now(); g.clip(); marca("Clip", tClip);');
  medir("MontarTraco", "g.beginPath();\n      for (const l of linhas) {", "g.lineWidth = t.largura;");
  medir("Stroke", 'g.strokeStyle = `rgb(${t.absoluta.map(Math.round).join(", ")})`;', "g.stroke();");
  medir("LimparPonta", "const h = camadaLimpa();", "const h = camadaLimpa();");
  medir("Gradiente", "const grad = h.createLinearGradient(", "h.fillStyle = grad;");
  medir("PintarGradiente", "h.beginPath(); h.arc(x, y, FADE_ANTES", "h.fill();");
  medir("CopiarPonta", "g.drawImage(telas.pontas, x, y, w, altura, x, y, w, altura);", "g.drawImage(telas.pontas, x, y, w, altura, x, y, w, altura);");
  medir("MascaraChao", 'm.setTransform(T); encherPiso', "g.drawImage(telas.chao, 0, 0);");
  medir("CopiarRampa", "ctx.drawImage(telas.rampa, 0, 0);", "ctx.drawImage(telas.rampa, 0, 0);");
  return texto.slice(0, de) + trecho + texto.slice(ate);
}

function instrumentarLadrilhos(texto) {
  const trocar = (a, b) => {
    assert(texto.includes(a), a);
    texto = texto.replace(a, b);
  };
  const medir = (inicio, antesDe, nome) => {
    trocar(inicio, `const inicio${nome} = performance.now();\n  ${inicio}`);
    trocar(antesDe, `globalThis.perfilDaPlataforma("${nome}", inicio${nome});\n  ${antesDe}`);
  };
  medir("const fora = d.semBlocos", "// A lateral da plataforma", "Selecao");
  medir('const sb = d.sombrasDoPiso;', '// A rampa junto das paredes', "Sombra");
  medir('if (!pula.has("rampa")) desenharRampa(ctx, pista, indicesDasParedes, pisos', '// FUNIL 3D: a bacia afundando', "Rampa");
  trocar("  const S = 2 ** k, W = LADRILHO / S;",
    '  const inicioLadrilho = performance.now(), anterior = globalThis.ladrilhoEmGeracao;\n' +
    '  const dados = { k, i, j, velho: !!t, pressa: d.pressaDosLadrilhos || 0 };\n' +
    '  globalThis.ladrilhoEmGeracao = dados;\n  const S = 2 ** k, W = LADRILHO / S;');
  trocar("  t = { canvas: c, S, W, i, j };",
    '  if (globalThis.fases) (globalThis.fases.gerados ||= []).push({ ...dados, ms: performance.now() - inicioLadrilho });\n' +
    '  globalThis.ladrilhoEmGeracao = anterior;\n  t = { canvas: c, S, W, i, j };');
  trocar("  if (d.pressaDosLadrilhos > 0 && !mexendo && novos === NOVOS_POR_QUADRO) {",
    '  if (d.pressaDosLadrilhos > 0 && !mexendo && novos === NOVOS_POR_QUADRO) {\n' +
    '    if (globalThis.fases) globalThis.fases.pressa = (globalThis.fases.pressa || 0) + 1;');
  trocar("function copiarLadrilho(ctx, t, z) {",
    "function copiarLadrilho(ctx, t, z) {\n  const inicioCopia = performance.now();");
  const fimCopia = "t.W + 2 * u, t.W + 2 * u);";
  trocar(fimCopia, fimCopia + ' globalThis.somarF22("copiarLadrilho", inicioCopia);');
  return texto;
}

function instrumentar(texto) {
  const trocar = (a, b) => {
    assert(texto.includes(a), a);
    texto = texto.replace(a, b);
  };
  const trecho = (inicio, fim, chave) => {
    trocar(inicio, `{ const tF22 = performance.now(); ${inicio}`);
    trocar(fim, `${fim} globalThis.somarF22("${chave}", tF22); }`);
  };
  trecho('if (!pula.has("sombraPlataforma")) ctx.drawImage(sp.canvas, sp.x0, sp.y0, sp.w, sp.h);',
    'if (!pula.has("sombraPlataforma")) ctx.drawImage(sp.canvas, sp.x0, sp.y0, sp.w, sp.h);', "comporSombra");
  trecho("if (queda && queda.caidos) for (const id of queda.caidos)",
    "queda.agora - (queda.hora.get(id) ?? -99) < FADE_DO_BLOCO);", "tirar");
  trocar("else desenharLadrilhos(d, ctx, z, dpr, vis);",
    'else { const tF22 = performance.now(); desenharLadrilhos(d, ctx, z, dpr, vis); globalThis.somarF22("ladrilhos", tF22); }');
  trecho("if (queda) desenharQuedaDosBlocos(d, ctx, z, dpr, vis, sim, alto, fracao, queda, cam.zoom);",
    "if (queda) desenharQuedaDosBlocos(d, ctx, z, dpr, vis, sim, alto, fracao, queda, cam.zoom);", "sobreposicao");
  trecho("d.fotos.set(id, fotoDoBloco(d, id, f, z, dpr, vis));",
    "d.fotos.set(id, fotoDoBloco(d, id, f, z, dpr, vis));", "foto");
  const removerVelho = texto.includes("  if (t) m.delete(chave);") ? "  if (t) m.delete(chave);" :
    "  if (t) { m.delete(chave); saindo.push(t.canvas); }";
  trocar(removerVelho, "  const tVelhoF22 = t?.velho && performance.now();\n" + removerVelho);
  trocar("  m.set(chave, t);\n  while (m.size", '  if (tVelhoF22) globalThis.somarF22("refazerVelhos", tVelhoF22);\n  m.set(chave, t);\n  while (m.size');
  trocar("  // os que tremem (cada vez mais:", "  const tTremorF22 = performance.now();\n  // os que tremem (cada vez mais:");
  trocar('\n}\nfunction copiarLadrilho', '\n  globalThis.somarF22("tremor", tTremorF22);\n}\nfunction copiarLadrilho');
  const sombra = texto.indexOf("  const sp = d.sombraDaPlataforma, P = d.pista;");
  assert(sombra >= 0);
  texto = texto.slice(0, sombra) + texto.slice(sombra).replace("if (sp && P.blocoDoPiso) {",
    "if (sp && P.blocoDoPiso) { const tF22 = performance.now();").replace(
    "    g.restore();", '    g.restore(); globalThis.somarF22("apagar", tF22);');
  return texto;
}

const janela = process.env.GUDE_JANELA === "1";
const args = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"];
if (janela) args.push("--ozone-platform=x11", "--window-size=2600,1550");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: !janela, args });
try {
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  assert(/Vulkan/i.test(renderer) && !/swiftshader|llvmpipe|software/i.test(renderer), renderer);
  for (const k of ["2d_canvas", "gpu_compositing", "rasterization"]) assert.equal(gpu.featureStatus[k], "enabled", k);
  const casos = new RegExp(op.casos);
  for (let rodada = Number(op.daRodada); rodada < Number(op.daRodada) + Number(op.repeticoes); rodada++) {
    for (const id of op.pistas.split(",")) {
      if (op.camada) {
        await rodar({ id, dpr: 1, lado: "camada", rodada, renderer });
        continue;
      }
      for (const n of op.bolinhas.split(",").map(Number)) for (const vista of op.vistas.split(",")) {
        if (!casos.test(`${id}/${n}/${vista}`)) continue;
        for (const dpr of op.dpr.split(",").map(Number)) {
          const lados = op.prova ? ["ab"] : op.lados.split(",");
          if (!(rodada % 2)) lados.reverse();
          for (const lado of lados) await rodar({ id, n, vista, dpr, lado, rodada, renderer });
        }
      }
    }
  }
} finally { await browser.close(); }

async function rodar(caso) {
  if (feitos.has(chave(caso))) return;
  const { dpr, id, n, vista, lado, rodada } = caso;
  const cargaAntes = loadavg();
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
  const rotulo = lado === "camada" ? `${rodada} ${id}/camada` : `${rodada} ${id}/${n}/${vista}/dpr${dpr}/${lado}`;
  try {
    await p.exposeFunction("andamento", passo => console.error(rotulo, passo));
    await p.addInitScript(() => {
      globalThis.somarF22 = (chave, t) => {
        if (globalThis.fases) globalThis.fases[chave] = (globalThis.fases[chave] || 0) + performance.now() - t;
      };
      globalThis.perfilDaPlataforma = (chave, t) => {
        const dados = globalThis.ladrilhoEmGeracao;
        if (dados) dados[chave] = performance.now() - t;
        else globalThis.somarF22("foto" + chave, t);
      };
    });
    await p.route("**/*", async r => {
      const url = new URL(r.request().url()), caminho = url.pathname;
      if (url.hostname !== "localhost") return r.abort();
      if (caminho === "/") return r.fulfill({ contentType: "text/html", body: "<!doctype html><style>body{margin:0}</style>" });
      if (caminho === "/favicon.ico") return r.fulfill({ status: 404 });
      const contentType = caminho.endsWith(".json") ? "application/json" : "text/javascript";
      return r.fulfill({ contentType, body: await fonte(caminho) });
    });
    await p.goto("http://localhost");
    console.error(rotulo, "começou");
    const resultado = await p.evaluate(async opcoes => {
      const pagina = await import("/bancada/queda/cadencia-sombra-pagina.mjs");
      return opcoes.lado === "camada" ? pagina.rodarCamada(opcoes) : pagina.rodar(opcoes);
    }, { ...caso, prova: op.prova, janelas: op.janelas, perfil: op.perfil || op.perfilLadrilhos || op.perfilRampa, limite,
      comparar: op.comparar.split(","), semQueda: op.semQueda, cameraFracionaria: op.cameraFracionaria,
      zoomMovel: op.zoomMovel, orcamentoVariavel: op.orcamentoVariavel, trilha: op.trilha,
      navegador: op.navegador, visual: JSON.parse(op.visual), aquecimento: Number(op.aquecimento),
      guardada: op.guardada, fisicaDaCandidata: op["fisica-da-candidata"] });
    await appendFile(op.saida, JSON.stringify({ ...resultado, ...caso, limite, chromium: browser.version(),
      navegador: op.navegador, semQueda: !!op.semQueda, cargaAntes, cargaDepois: loadavg() }) + "\n");
    if (op.prova && resultado.pixels.some(amostra => amostra.pixels)) throw new Error(`${rotulo}: RGBA diferente`);
    console.error(rotulo, "concluiu");
  } finally { await p.close(); }
}
