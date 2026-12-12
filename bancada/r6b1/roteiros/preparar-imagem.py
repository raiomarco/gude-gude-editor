from pathlib import Path
import shutil
import sys

raiz = Path(sys.argv[1])
roteiros = Path(__file__).resolve().parent
r5 = raiz / "bancada295/bancada/rodada-v2.9"
f85 = raiz / "f85/prova/f81/3d"

def trocar(texto, velho, novo):
    assert velho in texto, velho
    return texto.replace(velho, novo, 1)

def substituir_intervalo(texto, inicio, fim, novo):
    de = texto.index(inicio)
    ate = texto.index(fim, de)
    return texto[:de] + novo + texto[ate:]

for pasta in (r5, f85):
    shutil.copyfile(roteiros / "comparar-imagem.mjs", pasta / "comparar-imagem.mjs")

pixels = (r5 / "pixels.mjs").read_text()
pixels = 'import { compararImagem } from "./comparar-imagem.mjs";\n' + pixels
pixels = trocar(pixels, '"a174470"', '"b340a53"')
pixels = substituir_intervalo(pixels, "const grupos =", "const porta =", '''const fisica = ["grade-fina", "preparar-pista", "codificar", "ima-editor", "combinada"];
const grupos = [2, 9].flatMap(custo => [
  { cena: "portas", nomes: fisica, modo: "3d", custo },
  { cena: "portas", nomes: fisica, modo: "simples", custo },
  { cena: "abertura", nomes: fisica, pista: "cima4", custo },
  { cena: "f52", nomes: fisica, pista: "cima1", n: 200, modo: "simples", queda: true, custo },
  { cena: "f52", nomes: fisica, pista: "cima4", n: 1000, modo: "3d", queda: true, custo },
  { cena: "editor", nomes: ["codificar"], gesto: "gerar", custo },
  { cena: "editor", nomes: ["codificar"], gesto: "colar", custo },
  { cena: "editor", nomes: ["codificar", "ima-editor"], gesto: "peca", custo },
]);
const versoes = new Map([["base", orig]]);
for (const nome of fisica) {
  const ref = nome === "combinada" ? process.env.R6B1_COMBINADA : "v295/" + nome;
  versoes.set(nome, execFileSync("git", ["rev-parse", ref], { encoding: "utf8" }).trim());
}
const ativas = new Set((process.env.R6B1_ALVOS ?? fisica.join(",")).split(","));
const bloqueadas = new Set();
''')
pixels = trocar(pixels, '''  .replace("ctx.getImageData(0, 0, el.width, el.height).data", "window.r5Pixels(el)");''', '''  .replace("ctx.getImageData(0, 0, el.width, el.height).data", "window.r5Pixels(el)")
  .replace("const def = preparar(n, B, mistura);", `const def = { ...preparar(n, B, mistura), jogo: "2.95" };
  if (mistura) {
    const reta = def.blocos[27], portal = def.blocos.find(b => b.tipo === "portal");
    if (!portal) throw Error("Fita sem portal");
    reta.tipo = "reta";
    reta.params = B.blocoNovo("reta", reta.id, reta.x, reta.y, 0).params;
    reta.params.corredor = 800;
    B.encaixar(portal, "entrada", 0, B.conexoesDoBloco(reta).saida);
    portal.params.corredor = 160;
  }`)
  .replace("    if (perto) {", `    if (mistura && gesto === "peca") {
      const p = editor.analise.pista.blocos.find(b => b.tipo === "portal"), { x1, y1, x2, y2 } = p.caixa;
      const m = editor.analise.pista.portais.find(a => a.bloco === p.id);
      if (m.W !== 160 || Math.hypot(m.centro[0] - p.entrada.p[0], m.centro[1] - p.entrada.p[1]) < 600) {
        throw Error("A fita não montou o S inteiro de 800 para 160");
      }
      Object.assign(editor.cam, { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: .42 });
    }
    if (perto) {`)
  .replace("      if (!b.caixa || b.tipo !== 'reta') continue;", "      if (!b.caixa || b.tipo !== (mistura && gesto === 'peca' ? 'portal' : 'reta')) continue;")
  .replace("      const [u, v] = ed.paraTela(wx, wy);",
    `      if (mistura && gesto === "peca") {
        for (const dx of [0, -90, 90, -180, 180, -270, 270]) {
          for (const dy of [0, -55, 55, -110, 110]) {
            const [u, v] = ed.paraTela(wx + dx, wy + dy);
            if (naTela(u, v) && ed.blocoEm(wx + dx, wy + dy) === b.id && ed.pontoArrastavel(u, v)) {
              peca = { x: x + u, y: y + v, id: b.id };
              break;
            }
          }
          if (peca) break;
        }
        if (peca) break;
        continue;
      }
      const [u, v] = ed.paraTela(wx, wy);`)
  .replace("perfil ? 59 : 67", "mistura ? 212 : perfil ? 59 : 67")
  .replace("perfil ? 37 : 52", "mistura ? 132 : perfil ? 37 : 52")
  .replace("if (original) moveu ||= original.x !== ox || original.y !== oy;", `if (original) {
    const atual = editor.rascunho.blocos.find(b => b.id === original.id);
    moveu ||= atual.x !== ox || atual.y !== oy;
  }`);
''')
pixels = trocar(pixels, "areaLivre, blocoEm, numerosNaTela, arraste:", """areaLivre, blocoEm, numerosNaTela,
        pontoArrastavel: (u, v) => !numeroEm(u, v) && !alcaEm(u, v) && !botaoDoBlocoEm(u, v) && !juntaEm(u, v), arraste:""")
pixels = trocar(pixels, '''      + "\\nwindow.f46 = { aoTestar, desenharQuadroDoTeste };";''', '''      .replace(/(\\s+)(desenharQuadro\\(teste\\.desenho, ctx, teste\\.cam,)/g,
        "$1window.f46.camera = { ...teste.cam };$1$2")
      .replace(/^(function desenharSimples\\([^\\n]+\\) \\{)$/m, "$1\\n  window.f46.camera = { ...teste.cam };")
      + "\\nwindow.f46 = { aoTestar, desenharQuadroDoTeste };";''')
pixels = trocar(pixels, 'obter("57958d7", "bancada/worker-rtx/pagina.mjs").toString("base64")',
    '''Buffer.from(obter("57958d7", "bancada/worker-rtx/pagina.mjs").toString().replace(
      "fase, i, ...amostra, rgba,", "fase, i, ...amostra, camera: { ...window.f46.camera }, rgba,")).toString("base64")''')
pixels = trocar(pixels, '''  if (etapa === "pixel" && nome === "teste-worker.js")''', '''  if (nome === "desenho.js") {
    return codigo
      .replace("agora - d.inicioDoQuadro > TEMPO_DOS_LADRILHOS", "(window.r5Custo ?? agora - d.inicioDoQuadro) > TEMPO_DOS_LADRILHOS")
      .replace("performance.now() - (d.inicioDoQuadro ?? agora) < TEMPO_DOS_LADRILHOS / 2",
        "(window.r5Custo ?? performance.now() - (d.inicioDoQuadro ?? agora)) < TEMPO_DOS_LADRILHOS / 2");
  }
  if (etapa === "pixel" && nome === "teste-worker.js")''')
pixels = trocar(pixels, '''assert.match(renderer, rtx ? /NVIDIA/i : /SwiftShader/i);''',
               '''assert.match(renderer, rtx ? /ANGLE \\(NVIDIA, Vulkan/ : /SwiftShader/i);''')
pixels = substituir_intervalo(pixels, "    const candidatas = nomes.filter", "\n  }\n} finally", '''    const candidatas = nomes.filter(n => ativas.has(n) && new RegExp(filtro).test(campo + " " + n));
    if (!candidatas.some(n => !bloqueadas.has(n))) continue;
    try {
      await compararImagem({
        nomes: candidatas,
        bloqueadas,
        rtx,
        minimo: rtx && caso.cena === "abertura" ? 5 : 2,
        emitir: dados => anotar({ caso: campo, ...dados }),
        tomar: async id => (await tomar(id, caso)).map(q => ({ hash: imagem(q), estado: estado(q) })),
      });
    } catch (e) {
      anotar({ tipo: "erro", caso: campo, erro: e.stack });
      throw e;
    }
''')
pixels = trocar(pixels, "\n} finally {\n  await browser", "\n  if (bloqueadas.size) process.exitCode = 1;\n} finally {\n  await browser")
(r5 / "pixels-r6b1.mjs").write_text(pixels)
pagina = (r5 / "pagina.mjs").read_text()
pagina = trocar(pagina, 'nome: "carregamento/" + i, rgba:', 'nome: "carregamento/" + i, camera: { ...window.f46.camera }, rgba:')
pagina = trocar(pagina, 'nome, passo: sim.passos, rgba:', 'nome, camera: { ...window.f46.camera }, passo: sim.passos, rgba:')
(r5 / "pagina.mjs").write_text(pagina)

medir = (f85 / "medir-f85.mjs").read_text()
medir = 'import { compararImagem } from "./comparar-imagem.mjs";\n' + medir
medir = trocar(medir, 'const base = "a174470", v27 = base;', '''const base = process.env.R6B1_BASE ?? "b340a53", v27 = base;
const alvos = Object.fromEntries(JSON.parse(process.env.R6B1_REFS));
const bloqueadas = new Set();
const usarWorker = process.env.R6B1_WORKER === "1";''')
medir = trocar(medir, 'const copias = { base, aa: base, candidata, v27 };', 'const copias = { base, aa: base, candidata, v27, ...alvos };')
medir = trocar(medir, 'const worker = ["candidata", "otimizado"].includes(id) && !process.env.F73_SEM_WORKER?.split(",").includes(id);',
               'const worker = usarWorker;')
medir = trocar(medir, '        if (["externo.js", "desenho.js",', '''        if (usarWorker && ["teste-no-worker.js", "teste-worker.js"].includes(arquivo)) {
          // Usa o transporte com cortes da bancada em ambos os braços.
          corpo = ler("130fb73", arquivo);
        }
        if (["externo.js", "desenho.js",''')

medir = trocar(medir, "  let workers = 0;", '''  let liberarCarga;
  const esperaDeCarga = new Promise(resolve => { liberarCarga = resolve; });
  let workers = 0;''')
medir = trocar(medir, '''  } finally {
    await context.close();
  }
}

async function fita''', '''  } finally {
    await context.unrouteAll({ behavior: "ignoreErrors" });
    liberarCarga();
    await context.close();
  }
}

async function fita''')
medir = trocar(medir, '''await context.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await context.addInitScript''', '''await pagina.exposeFunction("f69LiberarCarga", liberarCarga);
    await context.route("**/*", async r => {
      const url = new URL(r.request().url());
      if (url.origin !== origem) return r.abort();
      if (url.pathname.includes("/rapier2d-compat-") && !usarWorker) await esperaDeCarga;
      return r.continue();
    });
    await context.addInitScript''')
medir = trocar(medir, '''          corpo = instrumentar(arquivo, corpo.toString(), modo === "pixel" ? "fita" : modo, sonda);''', '''          corpo = instrumentar(arquivo, corpo.toString(), modo === "pixel" ? "fita" : modo, sonda);
          if (usarWorker && modo === "prova" && process.env.R6B1_PREVISAO !== "1" &&
              ["externo.js", "teste-no-worker.js"].includes(arquivo)) {
            // A fita avança o Worker real até o passo de cada quadro. A
            // previsão entre quadros não determina em qual passo a fita corta.
            assert(corpo.includes("motor.adiantar();"));
            corpo = corpo.replaceAll("motor.adiantar();", "");
          }''')
medir = substituir_intervalo(medir, "async function prova(browser, caso)", "async function revalidar", '''async function prova(browser, caso) {
  const nomes = Object.keys(alvos).filter(nome => !bloqueadas.has(nome));
  if (!nomes.length) return false;
  await compararImagem({
    nomes, bloqueadas, rtx: gpu, minimo: gpu && caso.pista === "cima4" ? 5 : 2,
    emitir: dados => emitir({ caso, worker: usarWorker, custo: Number(process.env.F84_CUSTO), ...dados }),
    tomarAbertura: async () => {
      const r = await emPagina(browser, "base", caso, null, true);
      return { hash: r.rgba, estado: JSON.stringify(r.cam) };
    },
    tomar: async id => {
      const r = await emPagina(browser, id, caso, provar);
      emitir({ tipo: "fita", id, caso, worker: usarWorker, custo: Number(process.env.F84_CUSTO),
        cortes: r.cortes, cameras: r.camerasPintadas, fases: r.quadros.map(q => [q.fase, q.tremendo]),
        quedas: Math.max(...r.quadros.map(q => q.quedas)) });
      return [{ hash: r.abertura, estado: JSON.stringify(r.cameraAbertura) },
        ...r.quadros.map(({ rgba, ...estado }, i) => ({ hash: rgba,
          estado: JSON.stringify({ ...estado, cameraPintada: r.camerasPintadas[i], cortes: r.cortes }) }))];
    },
  });
  return !bloqueadas.size;
}

''')
medir = trocar(medir, 'assert.match(renderer, gpu ? /NVIDIA/i : /SwiftShader/i);',
               'assert.match(renderer, gpu ? /ANGLE \\(NVIDIA, Vulkan/ : /SwiftShader/i);')
(f85 / "medir-r6b1.mjs").write_text(medir)
pagina = (f85 / "pagina-f85.mjs").read_text()
pagina = trocar(pagina, '  f69.verPistaToda();', '''  if (worker && (teste.pista.botoes?.length || teste.pista.portas?.length)) {
    throw Error("O transporte de cortes da F85 só é usado em pistas sem botão e porta");
  }
  f69.verPistaToda();''')
pagina = trocar(pagina, "f69.rgbaAbertura = new", "f69.cameraAbertura = { ...teste.cam };\n    await window.f69LiberarCarga?.();\n    f69.rgbaAbertura = new")
pagina = trocar(pagina, "rgba: f69.rgbaAbertura, cam: { ...teste.cam },", "rgba: f69.rgbaAbertura, cam: f69.cameraAbertura,")
pagina = trocar(pagina, "abertura: f69.rgbaAbertura,", "abertura: f69.rgbaAbertura, cameraAbertura: f69.cameraAbertura,")
(f85 / "pagina-f85.mjs").write_text(pagina)
