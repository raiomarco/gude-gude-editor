// 02/12 — Uma amostra por processo do Chromium. O servidor é estático e
// serve só esta cópia do editor. PLAYWRIGHT pode apontar para index.mjs.
import { pathToFileURL } from "node:url";
import { readFile } from "node:fs/promises";
import { strict as assert } from "node:assert";
import { tempos } from "./parede-cenarios.mjs";

const [url, caso, pista, visual, metodo, camera = "toda", quantasArg = "1000"] = process.argv.slice(2);
const quantas = Number(quantasArg);
const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : "playwright");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  const raiz = new URL(url);
  const externo = await readFile(new URL("../externo.js", import.meta.url), "utf8");
  const desenhoFonte = await readFile(new URL("../desenho.js", import.meta.url), "utf8");
  const partes = desenhoFonte
    .replace("  const { p, x, y, nx, ny } = pontoDaParede", "  const tRota = performance.now();\n  const { p, x, y, nx, ny } = pontoDaParede")
    .replace("  desenharRastro(ctx, parede, sim.pista, cam, w, h, p);",
      "  const tRastro = performance.now();\n  desenharRastro(ctx, parede, sim.pista, cam, w, h, p);\n  window.f8Partes?.(tRastro - tRota, performance.now() - tRastro);");
  assert.notEqual(partes, desenhoFonte);
  // A Maratona oficial excede o limite do código de pistas. Abrimos pelo
  // mesmo aoTestar que o botão chama e exportamos só na cópia da bancada.
  const fonte = externo.replace('    if (teste.modo === "3d") {\n      if (!teste.desenho)',
    '    window.f8InicioDoDesenho?.();\n    if (teste.modo === "3d") {\n      if (!teste.desenho)')
    .replace("    desenharBandeirasDoTeste(sim, dpr);", "    window.f8FimDoDesenho?.();\n    desenharBandeirasDoTeste(sim, dpr);");
  assert.notEqual(fonte, externo);
  await page.route("**/*", (route) => {
    const uri = new URL(route.request().url());
    if (uri.origin !== raiz.origin) return route.abort();
    if (uri.pathname === "/externo.js") return route.fulfill({ contentType: "text/javascript",
      body: fonte + "\nexport { aoTestar, desenharSimples };\n" });
    if (uri.pathname === "/desenho.js") return route.fulfill({ contentType: "text/javascript", body: partes });
    return route.continue();
  });
  await page.goto(new URL("/?parede=1", raiz).href);
  const amostras = await page.evaluate(async ({ caso, pista, visual, metodo, camera, quantas }) => {
    const { aoTestar, desenharSimples } = await import("/externo.js");
    const { definicao, opcoesDaParede, PASSOS_DO_ESTRESSE, SEMENTE } = await import("/bancada/parede-cenarios.mjs");
    const F = await import("/fisica.js");
    const D = await import("/desenho.js");
    const P = await import("/parede.js");
    const { DURACAO_DA_FRENTE, progressoDaFrente } = await import("/progresso.js");
    const RAPIER = (await import("/rapier2d-compat-0.14.0.es.js")).default;
    const corrida = caso === "corrida" || caso === "corrida-real";
    const teste = window.testeDoEditor;
    const canvas = document.querySelector("#teste-tela"), ctx = canvas.getContext("2d");
    const pedidoOriginal = window.requestAnimationFrame.bind(window);
    let callbackDoTeste;
    window.requestAnimationFrame = (fn) => { callbackDoTeste = fn; };
    const erro = aoTestar(definicao(pista), () => {});
    if (erro) throw Error(erro);
    document.querySelector("#editor").hidden = true;
    while (!teste.sim) await new Promise((ok) => setTimeout(ok, 10));
    const sim = F.criarSimulacao(RAPIER, teste.pista, {
      quantas, semente: SEMENTE,
      parede: corrida ? { ...opcoesDaParede(teste.pista, metodo, caso === "corrida-real"), rota: "indice", rastro: "ladrilhos" } : {},
    });
    if (sim.bolinhas.length !== quantas) throw Error("Largada incompleta");
    F.liberar(teste.sim);
    teste.sim = sim;
    teste.modo = visual;
    sim.bolinhas.forEach((b) => { b.skin = 1 + (b.id % 5); });
    const { cam } = teste, parede = sim.parede;
    const vista = teste.pista.vistaDaLargada;
    if (corrida) {
      cam.zoom = 0.59; cam.x = (vista.x1 + vista.x2) / 2 + 420; cam.y = (vista.y1 + vista.y2) / 2 + 160;
    } else if (camera === "segue") cam.zoom = 0.55;
    const desenho = visual === "3d" ? D.criarDesenho(teste.pista, { ...D.VISUAL_PADRAO, tema: teste.pista.tema }) : null;
    teste.desenho = desenho;
    if (caso === "rota") {
      parede.rota = metodo === "a" || metodo === "so-rastro" ? "linear" : "indice";
      parede.rastro = metodo === "a" || metodo === "so-rota" ? "inteiro" : "ladrilhos";
    }
    const paredeDaCamera = { ...parede, rota: "indice" };
    // Roda o desenho real dos dois modos, com a mesma interface do Testar.
    const desenhar = (agora) => {
      if (visual === "simples") desenharSimples(sim, 1, 1, agora);
      else D.desenharQuadro(desenho, ctx, cam, canvas.width, canvas.height, 1, sim, 1, agora,
        (g) => D.desenharParedeDaMorte(g, sim, cam, canvas.width / cam.zoom, canvas.height / cam.zoom, 1));
    };
    if (caso === "fade") {
      parede.fade = metodo === "f" ? "sprite" : "original";
      sim.mortes = sim.bolinhas.slice(0, 300).map((b) => ({ id: b.id, passo: 0 }));
      for (const b of sim.bolinhas) {
        b.ax = ((b.id % 25) - 12) * 26; b.ay = ((Math.floor(b.id / 25)) - 6) * 26; b.ag = b.id % 6;
      }
    }
    const duracoes = [], desenhos = [], intervalos = [], comeco = [], fim = [];
    const rotas = [], rastros = [];
    let ultimo, anterior, tDesenho, medindo = false;
    if (caso === "rota") window.f8Partes = (r, t) => { if (medindo) { rotas.push(r); rastros.push(t); } };
    if (corrida) {
      window.f8InicioDoDesenho = () => { tDesenho = performance.now(); };
      window.f8FimDoDesenho = () => { desenhos.push(performance.now() - tDesenho); };
      teste.ultimo = performance.now();
      callbackDoTeste(teste.ultimo); // primeiro quadro e preenchimento dos caches
      desenhos.length = 0;
      document.querySelector("#teste-largar").click();
      if (!sim.largou) throw Error("O botão não largou a corrida");
      anterior = sim.passos;
    } else if (caso === "rota") desenhar(performance.now());

    const passosFilmados = [1, 54, 125, PASSOS_DO_ESTRESSE - 24].flatMap((de) => Array.from({ length: 25 }, (_, i) => de + i));
    const total = corrida ? passosFilmados.length : caso === "rota" ? 80 : 72;
    await new Promise((pronto, falhou) => {
      const frame = (agora) => {
        try {
          const k = duracoes.length;
          const novaJanela = caso === "rota" ? k % 16 === 0 : corrida && k % 25 === 0;
          if (ultimo !== undefined && !novaJanela) intervalos.push(agora - ultimo);
          ultimo = agora;
          if (caso === "rota") {
            sim.passos = k;
            parede.visivel = true;
            parede.anterior = parede.atual;
            // Cinco janelas do começo ao fim do minuto. Dentro de cada
            // uma, a parede avança um passo com a regra da pista.
            const amostra = Math.floor(k / 16);
            const passosDaTravessia = Math.round(DURACAO_DA_FRENTE / F.PASSO);
            const passo = Math.floor((passosDaTravessia - 16) * amostra / 4) + k % 16 + 1;
            parede.atual = progressoDaFrente(parede.fim, passo, F.PASSO);
            // Mantém a densidade de 1000 bolinhas durante todo o percurso.
            // É uma carga de desenho controlada, sem passo do Rapier.
            paredeDaCamera.atual = parede.atual;
            const p = P.pontoDaParede(paredeDaCamera, 1);
            if (camera === "segue") { cam.x = p.x; cam.y = p.y; }
            for (const b of sim.bolinhas) {
              const frente = (Math.floor(b.id / 16) - 18) * 24, lado = ((b.id % 16) - 7.5) * 24;
              b.x = b.ax = p.x + p.ny * frente + p.nx * lado;
              b.y = b.ay = p.y - p.nx * frente + p.ny * lado;
            }
            if (novaJanela) desenhar(agora); // leva a câmera e aquece os ladrilhos do local
          }
          if (corrida) {
            const ate = anterior + passosFilmados[k] - 1;
            while (sim.passos < ate) F.passo(sim);
          }
          const inicio = performance.now();
          medindo = true;
          if (corrida) {
            // Mesmo passo e fracao de vídeo em todos os métodos. A cadência
            // real do rAF é medida em separado do tempo dentro do quadro.
            teste.acumulado = F.PASSO / 2;
            callbackDoTeste(teste.ultimo + 1000 * F.PASSO);
            if (sim.passos !== anterior + passosFilmados[k]) throw Error("Mais ou menos de um passo por quadro");
          } else if (caso === "rota") {
            if (metodo === "invalidar") desenho.ladrilhos.clear();
            desenhar(agora);
          } else {
            sim.passos = Math.floor(k % 42);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            D.desenharMortes(ctx, sim, 500, 320, visual === "3d", { x1: 0, y1: 0, x2: 1280, y2: 800 }, 0.5, visual === "simples");
          }
          const ms = performance.now() - inicio;
          medindo = false;
          duracoes.push(ms);
          if (k < (caso === "rota" ? 16 : total / 4)) comeco.push(ms);
          if (k >= (caso === "rota" ? total - 16 : total * 0.75)) fim.push(ms);
          if (duracoes.length === total) pronto();
          else pedidoOriginal(frame);
        } catch (e) { falhou(e); }
      };
      pedidoOriginal(frame);
    });
    const assinatura = F.assinatura(sim), mortes = sim.mortes?.length || 0;
    const ladrilhos = desenho?.ladrilhos.size, ladrilhosDoRastro = parede.ladrilhos && [...parede.ladrilhos.values()].filter((t) => t.canvas).length;
    F.liberar(sim);
    return { duracoes, intervalos, desenhos, comeco, fim, rotas, rastros, assinatura, mortes, ladrilhos, ladrilhosDoRastro };
  }, { caso, pista, visual, metodo, camera, quantas });
  assert.deepEqual(erros, []);
  const { duracoes, intervalos, desenhos, comeco, fim, rotas, rastros, ...estado } = amostras;
  console.log(JSON.stringify({ caso, pista, visual, metodo, camera, quantas, ...estado, ...tempos(duracoes),
    intervalos: tempos(intervalos), desenhos: desenhos.length ? tempos(desenhos) : undefined,
    rota: rotas.length ? tempos(rotas) : undefined, rastro: rastros.length ? tempos(rastros) : undefined,
    rastroComeco: rastros.length ? tempos(rastros.slice(0, 16)) : undefined,
    rastroFim: rastros.length ? tempos(rastros.slice(-16)) : undefined,
    comeco: tempos(comeco), fim: tempos(fim) }));
} finally {
  await browser.close();
}
