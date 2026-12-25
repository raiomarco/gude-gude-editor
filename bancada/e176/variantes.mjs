// Constrói a partir de d0b95eca cada parte isolada de origin/pr/desenho-cache
// (texturas, atlas, miniaturas) ou combinações delas, e valida fidelidade exata.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

export const BASE = "d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b";
export const PR13 = "origin/pr/desenho-cache";

export function git(...args) {
  return execFileSync("git", args, {
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

export function trocar(texto, de, para, vezes = 1) {
  const n = texto.split(de).length - 1;
  assert.equal(n, vezes, `Esperava ${vezes}x "${de.slice(0, 60)}...", achei ${n}`);
  return texto.replaceAll(de, () => para);
}

export function montarFontes({ texturas = false, atlas = false, miniaturas = false } = {}) {
  let desenho = git("show", `${BASE}:desenho.js`).toString("utf8");
  let editor = git("show", `${BASE}:editor.js`).toString("utf8");

  if (texturas) {
    desenho = trocar(
      desenho,
      `// ---------- Texturas (feitas uma vez; o sorteio tem semente: sempre igual) ----------
function textura(tipo, p) {
  const T = 256, c = document.createElement("canvas");
  c.width = c.height = T;
  const g = c.getContext("2d"), sorte = sorteador(tipo === "placas" ? 7 : tipo === "granulado" ? 11 : 3);`,
      `// ---------- Texturas (feitas uma vez; o sorteio tem semente: sempre igual) ----------
// São fontes de desenho. Mantém a aceleração quando alguém lê os pixels de
// uma textura compartilhada, como no cálculo da cor média do cenário.
function textura(tipo) {
  const T = 256, c = document.createElement("canvas");
  c.width = c.height = T;
  const g = c.getContext("2d", { willReadFrequently: false }), sorte = sorteador(tipo === "placas" ? 7 : tipo === "granulado" ? 11 : 3);`
    );
    desenho = trocar(
      desenho,
      `// fotos): um ladrilho feito uma vez por pista (sorteio com semente: igual em`,
      `// fotos): um ladrilho feito uma vez por tema (sorteio com semente: igual em`
    );
    desenho = trocar(
      desenho,
      `  const g = c.getContext("2d"), r = sorteador(1234 + id.length * 17);`,
      `  const g = c.getContext("2d", { willReadFrequently: false }), r = sorteador(1234 + id.length * 17);`
    );
    desenho = trocar(
      desenho,
      `  const g = c.getContext("2d"), rr = sorteador(4321 + id.length * 31);`,
      `  const g = c.getContext("2d", { willReadFrequently: false }), rr = sorteador(4321 + id.length * 31);`
    );
    desenho = trocar(
      desenho,
      `  const g = c.getContext("2d"), sorte = sorteador(tipo === "grade" ? 5 : 9);`,
      `  const g = c.getContext("2d", { willReadFrequently: false }), sorte = sorteador(tipo === "grade" ? 5 : 9);`
    );
    desenho = trocar(
      desenho,
      `  return c;
}

// ---------- Caminhos ----------`,
      `  return c;
}

// (02/12) A textura não muda quando troca a pista ou abre o Teste de novo.
// Só os padrões pertencem ao canvas da tela.
const TEXTURAS_DO_PISO = new Map(), TEXTURAS_DO_TEMA = new Map(), TEXTURAS_DO_CENARIO = new Map();
const LIMITE_DE_TEMAS = 2;
function prepararTexturas(d, v) {
  if (!TEXTURAS_DO_PISO.has(v.chao)) TEXTURAS_DO_PISO.set(v.chao, textura(v.chao));
  d.texturaDoChao = TEXTURAS_DO_PISO.get(v.chao);
  if (d.arte.chao) {
    d.texturaDoCenario = d.arte.chao;
    d.manchasDoChao = null;
    return;
  }
  const doTema = TEXTURAS_DO_TEMA.get(v.tema) || { base: texturaDoChaoDoTema(v.tema), manchas: manchasDoChaoDoTema(v.tema) };
  // Ficam só os dois últimos temas usados. O que sai não é zerado: um desenho
  // aberto ainda pode usar a textura, e ela vai embora junto com ele.
  TEXTURAS_DO_TEMA.delete(v.tema); TEXTURAS_DO_TEMA.set(v.tema, doTema);
  if (TEXTURAS_DO_TEMA.size > LIMITE_DE_TEMAS) TEXTURAS_DO_TEMA.delete(TEXTURAS_DO_TEMA.keys().next().value);
  const { base, manchas } = doTema;
  if (!base && !TEXTURAS_DO_CENARIO.has(v.cenario)) TEXTURAS_DO_CENARIO.set(v.cenario, texturaDoCenario(v.cenario));
  d.texturaDoCenario = base || TEXTURAS_DO_CENARIO.get(v.cenario);
  d.manchasDoChao = manchas;
}

// ---------- Caminhos ----------`
    );
    desenho = trocar(
      desenho,
      `  d.texturaDoChao = textura(v.chao, p);
  d.texturaDoCenario = d.arte.chao || texturaDoChaoDoTema(v.tema) || texturaDoCenario(v.cenario);
  d.manchasDoChao = d.arte.chao ? null : manchasDoChaoDoTema(v.tema);`,
      `  prepararTexturas(d, v);`
    );
  }

  if (atlas) {
    desenho = trocar(
      desenho,
      `  d.ladrilhos = new Map();
  d.atlas = null;`,
      `  d.ladrilhos = new Map();
  d.atlas = null;
  d.atlasPorZoom = new Map();
  d.skinsDoAtlas = null;`
    );
    desenho = trocar(
      desenho,
      `  d.liberado = true;
  const zerar = (c) => { if (c && c.width !== undefined) { c.width = 0; c.height = 0; } };
  for (const m of [d.ladrilhos, d.ladrilhosFixos]) if (m) { for (const t of m.values()) zerar(t.canvas); m.clear(); }`,
      `  d.liberado = true;
  const zerar = (c) => { if (c && c.width !== undefined) { c.width = 0; c.height = 0; } };
  for (const m of [d.ladrilhos, d.ladrilhosFixos, d.atlasPorZoom]) if (m) { for (const t of m.values()) zerar(t.canvas); m.clear(); }`
    );
    desenho = trocar(
      desenho,
      `const GIROS = 128;
function atlasDasBolinhas(d, z) {
  const s = Math.ceil(RAIO * 2 * z) + 2;
  if (s > 48) return null;
  const chave = \`\${s}|\${Object.keys(adesivosDeImagem).sort().join(",")}\`;
  if (d.atlas && d.atlas.chave === chave) return d.atlas;
  const colunas = 16, linhas = GIROS / colunas, skins = [1, 2, 3, 4, 5], r = RAIO * z;
  const c = document.createElement("canvas");
  c.width = colunas * s; c.height = linhas * s * skins.length;
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  const linha = {};
  skins.forEach((skin, n) => {
    linha[skin] = n;
    const adesivo = adesivoDaSkin(skin);
    for (let f = 0; f < GIROS; f++) {
      const cx = (f % colunas) * s + s / 2, cy = (n * linhas + Math.floor(f / colunas)) * s + s / 2;
      g.setTransform(1, 0, 0, 1, cx, cy); g.rotate((f / GIROS) * Math.PI * 2);
      g.drawImage(adesivo, -r, -r, r * 2, r * 2);
      g.setTransform(1, 0, 0, 1, cx, cy);
      g.drawImage(luzDaBolinha, -r, -r, r * 2, r * 2);
    }
  });
  d.atlas = { chave, canvas: c, s, colunas, linhas, linha, lado: s / z, meio: s / z / 2 };
  return d.atlas;
}`,
      `const GIROS = 128, SKINS_DO_ATLAS = [1, 2, 3, 4, 5], LIMITE_DE_ATLAS = 2;
function descartarAtlas(guardados, z) {
  const { canvas } = guardados.get(z);
  guardados.delete(z);
  canvas.width = 0; canvas.height = 0;
}
// Depois da restauração, até o mesmo adesivo pode ter sido repintado.
// Uma geração invalida os atlas sem prender os desenhos aos adesivos.
let geracaoDosAtlas = 0;
function esquecerAtlas() { geracaoDosAtlas++; }
function atlasDasBolinhas(d, z) {
  const s = Math.ceil(RAIO * 2 * z) + 2;
  if (s > 48) return null;
  const chave = \`\${s}|\${Object.keys(adesivosDeImagem).sort().join(",")}\`;
  if (d.geracaoDoAtlas !== geracaoDosAtlas) {
    for (const zoom of d.atlasPorZoom.keys()) descartarAtlas(d.atlasPorZoom, zoom);
    d.atlas = null;
    d.geracaoDoAtlas = geracaoDosAtlas;
  }
  if (d.atlas && d.atlas.chave === chave) return d.atlas;
  // (02/12) Se volta ao zoom anterior, usa o mesmo atlas. O tamanho
  // arredondado só vale para o atlas ativo: a imagem e a posição usam o z exato.
  const adesivos = SKINS_DO_ATLAS.map(adesivoDaSkin), guardados = d.atlasPorZoom;
  if (!d.skinsDoAtlas || adesivos.some((a, i) => a !== d.skinsDoAtlas[i])) {
    for (const zoom of guardados.keys()) descartarAtlas(guardados, zoom);
  }
  d.skinsDoAtlas = adesivos;
  const pronto = guardados.get(z);
  if (pronto && pronto.chave === chave) {
    guardados.delete(z); guardados.set(z, pronto);
    return d.atlas = pronto;
  }
  const colunas = 16, linhas = GIROS / colunas, r = RAIO * z;
  const c = document.createElement("canvas");
  for (const fonte of [...adesivos, luzDaBolinha, c]) fonte.addEventListener("contextrestored", esquecerAtlas);
  c.width = colunas * s; c.height = linhas * s * adesivos.length;
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  const linha = {};
  adesivos.forEach((adesivo, n) => {
    linha[SKINS_DO_ATLAS[n]] = n;
    for (let f = 0; f < GIROS; f++) {
      const cx = (f % colunas) * s + s / 2, cy = (n * linhas + Math.floor(f / colunas)) * s + s / 2;
      g.setTransform(1, 0, 0, 1, cx, cy); g.rotate((f / GIROS) * Math.PI * 2);
      g.drawImage(adesivo, -r, -r, r * 2, r * 2);
      g.setTransform(1, 0, 0, 1, cx, cy);
      g.drawImage(luzDaBolinha, -r, -r, r * 2, r * 2);
    }
  });
  d.atlas = { chave, canvas: c, s, colunas, linhas, linha, lado: s / z, meio: s / z / 2 };
  if (pronto) descartarAtlas(guardados, z);
  guardados.set(z, d.atlas);
  if (guardados.size > LIMITE_DE_ATLAS) descartarAtlas(guardados, guardados.keys().next().value);
  return d.atlas;
}`
    );
  }

  if (miniaturas) {
    desenho = trocar(
      desenho,
      `export function desenharPistaPequena(g, p, w, h, margem) {`,
      `const MINIATURAS = new Map(), IDS_DAS_MINIATURAS = new WeakMap();
const LIMITE_DE_MINIATURAS = 64, LIMITE_DE_PIXELS_DAS_MINIATURAS = 4_000_000;
const MINIMO_DE_SEGMENTOS_PARA_CACHE = 1_000;
let proximaMiniatura = 0, pixelsDasMiniaturas = 0;
// (02/12) Nos cartões, a tela acabou de ser limpa. Se voltamos à mesma
// definição (ou à mesma geometria já montada), basta copiar o desenho pronto.
export function desenharPistaPequena(g, p, w, h, margem, definicao = null) {
  // Nas pistas pequenas, desenhar direto custa menos que copiar o primeiro quadro.
  if (definicao === null || p.paredes.length < MINIMO_DE_SEGMENTOS_PARA_CACHE ||
      g.canvas.width !== w || g.canvas.height !== h || w * h > LIMITE_DE_PIXELS_DAS_MINIATURAS) {
    return pintarPistaPequena(g, p, w, h, margem);
  }
  let id = definicao;
  if (typeof definicao === "object") {
    if (!IDS_DAS_MINIATURAS.has(definicao)) IDS_DAS_MINIATURAS.set(definicao, ++proximaMiniatura);
    id = IDS_DAS_MINIATURAS.get(definicao);
  }
  // A mesma definição pode ter outra caixa conforme o número de bolinhas na largada.
  const { x1, y1, x2, y2 } = p.caixa;
  const chave = JSON.stringify([id, p.jogo, p.tema || "classico", x1, y1, x2, y2, w, h, margem]);
  const pronta = MINIATURAS.get(chave);
  if (pronta) {
    MINIATURAS.delete(chave); MINIATURAS.set(chave, pronta);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(pronta, 0, 0);
    return;
  }
  pintarPistaPequena(g, p, w, h, margem);
  while (MINIATURAS.size && (MINIATURAS.size >= LIMITE_DE_MINIATURAS || pixelsDasMiniaturas + w * h > LIMITE_DE_PIXELS_DAS_MINIATURAS)) {
    const [antiga, tela] = MINIATURAS.entries().next().value;
    pixelsDasMiniaturas -= tela.width * tela.height;
    MINIATURAS.delete(antiga);
    tela.width = 0; tela.height = 0;
  }
  const tela = document.createElement("canvas");
  tela.width = w; tela.height = h;
  // Guarda a miniatura pronta em memória da CPU. Se o destino também estiver
  // na CPU, as próximas cópias não esperam pela GPU.
  tela.getContext("2d", { willReadFrequently: true }).drawImage(g.canvas, 0, 0);
  MINIATURAS.set(chave, tela);
  pixelsDasMiniaturas += w * h;
}
function pintarPistaPequena(g, p, w, h, margem) {`
    );

    editor = trocar(
      editor,
      `    desenharPistaPequena(previa.getContext("2d"), a.pista, w, h, 10 * dpr);`,
      `    desenharPistaPequena(previa.getContext("2d"), a.pista, w, h, 10 * dpr, JSON.stringify([p.jogo, p.blocos]));`
    );
    editor = trocar(
      editor,
      `    desenharPistaPequena(c.getContext("2d"), { ...analise.pista, tema: b.dataset.tema }, w, h, 6 * dpr);`,
      `    desenharPistaPequena(c.getContext("2d"), { ...analise.pista, tema: b.dataset.tema }, w, h, 6 * dpr, analise.pista);`
    );
  }

  if (texturas || atlas || miniaturas) {
    const linhas = [
      `  PADROES_DAS_LISTRAS.clear();`,
      `  TELA_DO_CANHAO = camadaDaRampa = camadaDoChao = camadaDasPontas = null;`,
    ];
    if (texturas) linhas.push(`  TEXTURAS_DO_PISO.clear(); TEXTURAS_DO_TEMA.clear(); TEXTURAS_DO_CENARIO.clear();`);
    if (miniaturas) linhas.push(`  MINIATURAS.clear(); pixelsDasMiniaturas = 0;`);
    if (atlas) linhas.push(`  esquecerAtlas();`);
    desenho = trocar(
      desenho,
      `export function esquecerDesenhosProntos() { PADROES_DAS_LISTRAS.clear(); TELA_DO_CANHAO = camadaDaRampa = camadaDoChao = camadaDasPontas = null; }`,
      `export function esquecerDesenhosProntos() {\n${linhas.join("\n")}\n}`
    );

    editor = trocar(
      editor,
      `import { COR_DO_PORTAL, desenharBandeira, desenharBotoesEPortasSimples, desenharCanhaoDeCima, desenharFaixasDaChegada, desenharFunilSimples, desenharPistaPequena, desenharPortaisSimples, desenharSoltosSimples, paletaDoTema } from "./desenho.js";`,
      `import { COR_DO_PORTAL, desenharBandeira, desenharBotoesEPortasSimples, desenharCanhaoDeCima, desenharFaixasDaChegada, desenharFunilSimples, desenharPistaPequena, desenharPortaisSimples, desenharSoltosSimples, esquecerDesenhosProntos, paletaDoTema } from "./desenho.js";`
    );
    editor = trocar(
      editor,
      `  const refazer = () => { camadasDoEditor = fazerCamadas(); ultimoDesenho = { chave: "", quando: 0, analise: null }; if (aberto && rascunho && !$("ed-construcao").hidden && !$("editor").hidden) redesenharPrevias(); };`,
      `  const refazer = () => { esquecerDesenhosProntos(); camadasDoEditor = fazerCamadas(); ultimoDesenho = { chave: "", quando: 0, analise: null }; if (aberto && rascunho && !$("ed-construcao").hidden && !$("editor").hidden) redesenharPrevias(); };`
    );
  }

  return { desenho, editor };
}

if (process.argv[1]?.endsWith("variantes.mjs")) {
  const tudo = montarFontes({ texturas: true, atlas: true, miniaturas: true });
  const refDesenho = git("show", `${PR13}:desenho.js`).toString("utf8");
  const refEditor = git("show", `${PR13}:editor.js`).toString("utf8");
  assert.equal(tudo.desenho, refDesenho, "desenho.js reconstruído difere de origin/pr/desenho-cache");
  assert.equal(tudo.editor, refEditor, "editor.js reconstruído difere de origin/pr/desenho-cache");
  console.log("OK: texturas + atlas + miniaturas reproduz origin/pr/desenho-cache byte a byte.");
}
