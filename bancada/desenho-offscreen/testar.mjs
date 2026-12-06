import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { comNavegador } from "./navegador.mjs";
import { instalarRelogio, provar, medir, abrir } from "./roteiro.mjs";

const [etapa, filtro = "."] = process.argv.slice(2);
assert(["pixel", "tempo"].includes(etapa), "Uso: rodar.sh perfil testar /tmp/dir pixel|tempo [filtro]");
const prova = etapa === "pixel";
const diagnostico = process.env.F57_DIAGNOSTICO === "1";
const amostras = diagnostico || process.env.F58_AMOSTRAS === "1";
const sonda = process.env.F58_SONDA;
const perfil = process.env.F57_PERFIL;
const raiz = fileURLToPath(new URL("../../", import.meta.url));
const origens = { oficial: "0741412", otimizado: "316d0cf", spike: process.env.F58_REV || null, soAuxiliares: null, offscreenNaPagina: null };
if (sonda === "cauda-simples") origens.caudaLocal = origens.spike;
const opcoes = {
  padrao: {}, explicito: { alpha: true, colorSpace: "srgb", willReadFrequently: false, desynchronized: false },
  leitura: { willReadFrequently: true }, opaco: { alpha: false }, p3: { colorSpace: "display-p3" },
  dessincronizado: { desynchronized: true }, transferido: {},
};
const grupos = ["rampa", "ladrilho", "sombra", "textura", "outros"];
if (sonda === "auxiliares") {
  origens.spike = "2286a54";
  for (const nome of [...Object.keys(opcoes), ...grupos, "htmlSemClip", "offscreenSemClip"]) origens[nome] = null;
}
const tipos = { html: "text/html", js: "text/javascript", css: "text/css", woff2: "font/woff2" };
const arquivos = new Map();
const sondaHtml = ["html", "html-entrada", "referencia"].includes(sonda);
const restaurarRampa = process.env.F58_PARTES_OFICIAIS === "rampa";
const desenhoOficial = restaurarRampa ? execFileSync("git", ["show", "0741412:desenho.js"], { cwd: raiz, encoding: "utf8" }) : null;

function inserir(codigo, padrao, texto) {
  assert(codigo.includes(padrao), padrao);
  return codigo.replace(padrao, padrao + "\n" + texto);
}
function instrumentar(codigo, arquivo, id) {
  if (sonda === "cauda-simples" && id === "caudaLocal" && arquivo === "teste-desenho.js") {
    const pintar = "} else pintarBaseSimples(ctx, p, dpr, agora, cam);";
    assert(codigo.includes(pintar));
    return codigo.replace(pintar, "} else if (base !== false) pintarBaseSimples(ctx, p, dpr, agora, cam);");
  }
  if (restaurarRampa && arquivo === "desenho.js" && id !== "oficial") {
    const abre = "const FADE_ANTES =", fecha = "// ---------- Cores ----------";
    const inicio = codigo.indexOf(abre), fim = codigo.indexOf(fecha, inicio);
    const a = desenhoOficial.indexOf(abre), b = desenhoOficial.indexOf(fecha, a);
    assert(inicio >= 0 && fim > inicio && a >= 0 && b > a);
    const antiga = desenhoOficial.slice(a, b);
    const rampa = id === "otimizado" ? antiga : antiga.replaceAll('document.createElement("canvas")', 'criarCanvasAuxiliar()');
    codigo = codigo.slice(0, inicio) + rampa + codigo.slice(fim);
  }
  if (sonda === "prefixo") {
    if (arquivo === "desenho.js") {
      codigo = codigo.replace("  if (antesDasBolinhas) {", "  return;\n  if (antesDasBolinhas) {");
    }
    if (arquivo === "teste-desenho.js" || (arquivo === "externo.js" && ["oficial", "otimizado"].includes(id))) {
      codigo = codigo.replace("  // BUMPER e CAIXA: a caixa só até quebrar", "  return;\n  // BUMPER e CAIXA: a caixa só até quebrar");
    }
  }
  if (sonda === "destino-cpu" && arquivo === "teste-desenho-worker.js") {
    codigo = codigo.replace('m.tela.getContext("2d")', 'm.tela.getContext("2d", { willReadFrequently: true })');
  }
  if ((sondaHtml || sonda === "base-entrada") && arquivo === "teste-desenho-remoto.js") {
    if (sonda.endsWith("entrada") || sonda === "referencia") {
      codigo = codigo.replace('telaDaBase ??= document.createElement("canvas");', 'telaDaBase ??= telaDeEntrada;');
    }
    if (sondaHtml) {
      codigo = codigo.replace("import { pintarBaseSimples }", "import { desenharSimples, pintarBaseSimples }")
        .replace("completa = recorteNoFimDo3D(pista, m);", "completa = true;")
        .replace('} else pintarBaseSimples(ctx, pista, m.dpr, m.agora, m.cam);',
          '} else { completa = true; desenharSimples(ctx, pista, sim, m.fracao, m.dpr, m.agora, m.cam); }')
        .replace('if (quadro.modo === "3d" || turboNaTela(pista.turbos, quadro))', 'if (true)');
    }
    if (sonda === "referencia") {
      codigo = codigo.replace('import { VISUAL_PADRAO, atlasDasBolinhas, criarDesenho, desenharQuadro, liberarDesenho } from "./desenho.js";',
        'import { VISUAL_PADRAO, criarDesenho, desenharQuadro, liberarDesenho } from "./desenho-oficial.js";');
      const inicio = codigo.indexOf("        const atual = atlasDasBolinhas(");
      const fim = codigo.indexOf("      } else { completa = true;", inicio);
      assert(inicio >= 0 && fim > inicio);
      codigo = codigo.slice(0, inicio) + codigo.slice(fim);
    }
    if (sondaHtml) {
      codigo = inserir(codigo, "      const base = await copiar(telaDaBase);", `      const leituraDaBase = document.createElement("canvas");
      leituraDaBase.width = m.width; leituraDaBase.height = m.height;
      const leitor = leituraDaBase.getContext("2d", { willReadFrequently: true });
      leitor.drawImage(telaDaBase, 0, 0);
      m.rgbaDaBase = new Uint8Array(await crypto.subtle.digest("SHA-256",
        leitor.getImageData(0, 0, m.width, m.height).data)).toHex();`);
    }
  }
  if (sondaHtml && arquivo === "teste-desenho-worker.js") {
    const linha = "    desenharSimples(ctx, pista, retrato, m.fracao, m.dpr, m.agora, m.cam, m.base);";
    assert(codigo.includes(linha));
    codigo = codigo.replace(linha, `    if (m.completa) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(m.base, 0, 0);
    } else {
${linha}
    }`);
  }
  if (sonda === "sufixo" && arquivo === "desenho.js") {
    const inicio = codigo.indexOf("function desenharCanhao(ctx,");
    const fim = codigo.indexOf("\nexport function desenharCanhaoDeCima(", inicio + 1);
    assert(inicio >= 0 && fim > inicio);
    codigo = codigo.slice(0, inicio) + codigo.slice(inicio, fim).replaceAll("ctx.clip();", "") + codigo.slice(fim);
  }
  if (sonda === "sufixo" && arquivo === "teste-desenho-remoto.js") {
    codigo = codigo.replace("completa = recorteNoFimDo3D(pista, m);", "completa = false;");
  }
  if (sonda === "auxiliares" && arquivo === "canvas-auxiliar.js" && !["spike", "otimizado", "oficial"].includes(id)) {
    if (id.endsWith("SemClip")) {
      return `export function criarCanvasAuxiliar() {
        const tela = ${id === "htmlSemClip" ? 'document.createElement("canvas")' : "new OffscreenCanvas(300, 150)"};
        const getContext = tela.getContext.bind(tela);
        tela.getContext = (...args) => {
          const ctx = getContext(...args);
          ctx.clip = () => {};
          return ctx;
        };
        return tela;
      }`;
    }
    return `export function criarCanvasAuxiliar() {
      const html = () => document.createElement("canvas");
      const nomes = new Error().stack.split("\\n").slice(2, 5).map(linha => linha.trim().split(" (")[0]);
      const grupo = nomes.some(nome => /telasDaRampa|at Object.criar/.test(nome)) ? "rampa"
        : nomes[0] === "at ladrilho" ? "ladrilho" : nomes[0] === "at camada" ? "sombra"
        : /textura|manchasDoChaoDoTema/i.test(nomes[0]) ? "textura" : "outros";
      if (${!Object.hasOwn(opcoes, id)} && grupo !== ${JSON.stringify(id)}) return html();
      const tela = ${id === "transferido"} ? html().transferControlToOffscreen() : new OffscreenCanvas(300, 150);
      const getContext = tela.getContext.bind(tela);
      tela.getContext = tipo => getContext(tipo, ${JSON.stringify(opcoes[id] || {})});
      return tela;
    }`;
  }
  if (arquivo === "canvas-auxiliar.js" && ["soAuxiliares", "offscreenNaPagina"].includes(id)) {
    return 'export function criarCanvasAuxiliar() { return new OffscreenCanvas(300, 150); }';
  }
  if (arquivo === "externo.js") {
    codigo += "\nwindow.f57.aoTestar = aoTestar;\n";
    if (sonda === "simples" && id === "otimizado") {
      codigo = codigo.replace("function desenharSimples(sim, fracao, dpr, agora, cam = teste.cam) {",
        "function desenharSimples(sim, fracao, dpr, agora, cam = teste.cam, ctx = contextoDoTeste) {");
      codigo += "\nconst contextoDoTeste = ctx;\nwindow.f57.desenharSimples = (g, p, sim, f, dpr, agora, cam) => desenharSimples(sim, f, dpr, agora, cam, g);\n";
    }
    if (sonda === "cauda-simples" && id === "caudaLocal") {
      codigo += '\nimport { pintarBaseSimples } from "./teste-desenho.js";\nObject.assign(window.f57, { desenharSimples, pintarBaseSimples });\n';
    }
    codigo = inserir(codigo, '$("teste-tempo").textContent = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;',
      id === "spike"
        ? `  if (remoto instanceof Promise) {
    const passo = sim.passos;
    window.f57.pintou = remoto.then(r => { if (r) window.f57.quadro?.(agora, passo, fracao, r); return r; });
  }`
        : "  window.f57.quadro?.(agora, sim.passos, fracao);");
    if (id === "offscreenNaPagina") {
      codigo = inserir(codigo, 'const tela = $("teste-tela");', 'const telaAlternativa = window.f57.telaLocal = new OffscreenCanvas(300, 150);');
      codigo = codigo.replaceAll('ctx = tela.getContext("2d")', 'ctx = telaAlternativa.getContext("2d")');
      codigo = inserir(codigo, 'tela.width = Math.max(1, Math.round(innerWidth * dpr)); tela.height = Math.max(1, Math.round(innerHeight * dpr));',
        '  telaAlternativa.width = tela.width; telaAlternativa.height = tela.height;');
    }
    if (prova) {
      let linha = "desenharQuadro(teste.desenho, ctx,";
      assert(codigo.includes(linha));
      codigo = codigo.replace(linha, "teste.desenho.queda = window.f57.queda?.(sim) || null;\n      " + linha);
      if (id === "spike") codigo = inserir(codigo, "  const remoto = teste.desenhoRemoto?.desenhar({",
        "    amostra: window.f57.amostra, queda: window.f57.queda?.(sim) || null,");
    }
  }
  if (prova && arquivo === "teste-worker.js") {
    codigo = inserir(codigo, "    numeros, extras, eventos, pedacos, totalDeChoques, ...queda,", "    prova: assinatura(sim),");
  }
  if (prova && arquivo === "teste-no-worker.js") {
    codigo = inserir(codigo, "function aplicarRetrato(sim, m) {", "  sim.prova = m.prova;");
  }
  if (!prova && arquivo === "teste-desenho-remoto.js" && id === "spike") {
    codigo = inserir(codigo, "      const base = await copiar(telaDaBase);", `      window.f57.bitmaps?.push(performance.now() - antesDoBitmap);
      if (completa && window.f57.bitmaps) window.f57.completos++;`);
    codigo = codigo.replace("      const base = await copiar(telaDaBase);", `      const antesDoBitmap = performance.now();
      const base = await copiar(telaDaBase);
    `);
  }
  if (prova && arquivo === "teste-desenho-worker.js") {
    codigo = inserir(codigo, "function pintar(m) {", "  performance.now = () => m.agora;");
    codigo = inserir(codigo, "    desenho ??= criarDesenho(pista, { ...VISUAL_PADRAO, tema: pista.tema });", "    desenho.queda = m.queda;");
    const resposta = '      self.postMessage({ tipo: "quadro", rodada, passo: sim?.passos ?? 0 });';
    assert(codigo.includes(resposta));
    codigo = codigo.replace(resposta, `      const { width, height } = ctx.canvas;
      if (copia.width !== width) copia.width = width;
      if (copia.height !== height) copia.height = height;
      leitura.globalCompositeOperation = "copy";
      leitura.drawImage(ctx.canvas, 0, 0);
      const bytes = leitura.getImageData(0, 0, width, height).data;
      const rgba = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
      const png = m.amostra ? new Uint8Array(await (await copia.convertToBlob()).arrayBuffer()).toBase64() : null;
      self.postMessage({ tipo: "quadro", rodada, passo: sim?.passos ?? 0, rgba, estado: sim?.prova, png, rgbaDaBase: m.rgbaDaBase });`);
    codigo += '\nconst copia = new OffscreenCanvas(1, 1), leitura = copia.getContext("2d", { willReadFrequently: true });\n';
  }
  return codigo;
}

const servidor = createServer((req, res) => {
  try {
    const [, id, ...resto] = new URL(req.url, "http://localhost").pathname.split("/");
    if (!Object.hasOwn(origens, id) || resto.includes("..")) return res.writeHead(404).end();
    const arquivo = resto.join("/");
    if (!/^[\w./-]+$/.test(arquivo)) return res.writeHead(404).end();
    const chave = id + "/" + arquivo;
    if (!arquivos.has(chave)) {
      const auxiliarOficial = sonda === "referencia" && arquivo === "desenho-oficial.js";
      const rev = auxiliarOficial ? origens.oficial : origens[id];
      const dados = rev ? execFileSync("git", ["show", rev + ":" + (auxiliarOficial ? "desenho.js" : arquivo)], { cwd: raiz, maxBuffer: 6 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] })
        : readFileSync(join(raiz, arquivo));
      arquivos.set(chave, arquivo.endsWith(".js") ? instrumentar(dados.toString(), arquivo, id) : dados);
    }
    res.setHeader("Content-Type", tipos[arquivo.split(".").at(-1)] || "application/octet-stream").end(arquivos.get(chave));
  } catch (erro) {
    if (erro.status !== 128 && erro.code !== "ENOENT") console.error(erro.stack);
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const http = "http://127.0.0.1:" + servidor.address().port;
const anotar = valor => console.log(JSON.stringify(valor));
const hash = valor => createHash("sha256").update(JSON.stringify(valor)).digest("hex");

async function tomar(browser, caso, id) {
  const contexto = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: caso.dpr });
  try {
    const pagina = await contexto.newPage();
    const erros = [];
    pagina.on("pageerror", e => erros.push(e.message));
    pagina.on("console", msg => { if (/^(TESTE|Testar voltou)/.test(msg.text())) erros.push(msg.text()); });
    await contexto.route("**/*", rota => new URL(rota.request().url()).origin === http ? rota.continue() : rota.abort());
    await contexto.addInitScript(instalarRelogio, prova);
    const query = id === "oficial" ? "" : id === "spike" ? "?worker=1&desenhoWorker=1" : "?worker=1";
    await pagina.goto(http + "/" + id + "/index.html" + query);
    await pagina.evaluate(async () => {
      await document.fonts.load('44px "tabler-icons"');
      if (document.visibilityState !== "visible") throw Error("Janela invisível");
      window.f57.B = await import("./blocos.js");
      window.f57.F = await import("./fisica.js");
    });
    const entrada = { ...caso, diagnostico: amostras, dadosVisuais: process.env.F58_DADOS_VISUAIS === "1",
      sonda: sonda === "simples" && id === "otimizado" ? "simples" : sonda === "cauda-simples" && id === "caudaLocal" ? "cauda" : null,
      worker: id !== "oficial", offscreen: id === "spike" };
    await pagina.evaluate(abrir, entrada);
    if (!prova && perfil === "software") {
      const cdp = await contexto.newCDPSession(pagina);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    const r = prova ? await pagina.evaluate(provar, entrada) : await pagina.evaluate(medir, entrada);
    assert.deepEqual(erros, []);
    return r;
  } finally {
    await contexto.close();
  }
}

try {
  await comNavegador(async browser => {
    const selecionados = new RegExp(filtro);
    let n = 0;
    if (prova) {
      for (const pista of ["cima1", "cima4"]) for (const bolinhas of [200, 1000]) {
        for (const dpr of [1, 2]) for (const modo of ["simples", "3d"]) for (const queda of [false, true]) {
          if (!selecionados.test([pista, bolinhas, dpr, modo, +queda].join("/"))) continue;
          const caso = { pista, bolinhas, dpr, modo, queda };
          n++;
          try {
            const a = await tomar(browser, caso, "oficial");
            const aa = await tomar(browser, caso, "oficial");
            const b = await tomar(browser, caso, "spike");
            const comparar = (x, y, chave) => x.filter((q, i) => JSON.stringify(q[chave]) !== JSON.stringify(y[i]?.[chave]));
            const diferencas = comparar(a, b, "rgba");
            if (sondaHtml) {
              anotar({ caso, copia: b.filter(q => q.rgbaDaBase !== q.rgba).map(q => q.quadro),
                base: b.filter(q => q.rgbaDaBase !== a[q.quadro].rgba).map(q => q.quadro) });
            }
            if (process.env.F58_COMPARAR_LOCAL === "1") {
              const local = await tomar(browser, caso, "otimizado");
              anotar({ caso, local: comparar(a, local, "rgba").map(q => q.quadro),
                remoto: diferencas.map(q => q.quadro), controle: comparar(a, aa, "rgba").map(q => q.quadro),
                dadosRemotos: comparar(a, b, "dadosVisuais").map(q => q.quadro),
                dadosLocais: comparar(a, local, "dadosVisuais").map(q => q.quadro) });
            }
            if (amostras && !diagnostico) {
              for (const [nome, fotos] of Object.entries({ a, aa, b })) {
                for (const foto of fotos) if (foto.png) {
                  writeFileSync(join(process.env.TMPDIR, [pista, bolinhas, dpr, modo, +queda, nome, foto.quadro].join("-") + ".png"), Buffer.from(foto.png, "base64"));
                  delete foto.png;
                }
              }
            }
            if (sonda === "auxiliares") {
              const resultados = {};
              for (const nome of ["otimizado", ...Object.keys(opcoes), ...grupos]) {
                const fotos = await tomar(browser, caso, nome);
                resultados[nome] = { divergentes: comparar(a, fotos, "rgba").map(q => q.quadro),
                  iguaisAoWorker: fotos.length - comparar(b, fotos, "rgba").length };
              }
              const semClipHtml = await tomar(browser, caso, "htmlSemClip");
              const semClipOffscreen = await tomar(browser, caso, "offscreenSemClip");
              resultados.semClip = { divergentes: comparar(semClipHtml, semClipOffscreen, "rgba").map(q => q.quadro) };
              anotar({ caso, resultados });
            }
            if (sonda === "simples" || sonda === "cauda-simples") {
              const fotos = await tomar(browser, caso, sonda === "simples" ? "otimizado" : "caudaLocal");
              anotar({ caso, simples: fotos.filter(q => q.sonda).map(q => ({ quadro: q.quadro, ...q.sonda })) });
            }
            if (diagnostico) {
              const local = await tomar(browser, caso, "otimizado");
              const soAuxiliares = await tomar(browser, caso, "soAuxiliares");
              const offscreenNaPagina = await tomar(browser, caso, "offscreenNaPagina");
              for (const [nome, fotos] of Object.entries({ a, aa, b, local, soAuxiliares, offscreenNaPagina })) {
                for (const foto of fotos) if (foto.png) {
                  writeFileSync(join(process.env.TMPDIR, [pista, bolinhas, dpr, modo, +queda, nome, foto.quadro].join("-") + ".png"), Buffer.from(foto.png, "base64"));
                  delete foto.png;
                }
              }
              anotar({ caso, cameras: [a[0].cam, b[0].cam, local[0].cam], aaLocal: comparar(a, local, "rgba").length, offLocal: comparar(local, b, "rgba").length,
                apenasAuxiliares: comparar(local, soAuxiliares, "rgba").length,
                offscreenNaPagina: comparar(local, offscreenNaPagina, "rgba").length,
                workerVsOffscreenNaPagina: comparar(offscreenNaPagina, b, "rgba").length,
                apresentados: b.filter(q => q.apresentado).map(q => [q.quadro, q.apresentado === q.rgba, q.apresentado === a[q.quadro].rgba]) });
            }
            anotar({ ...caso, quadros: a.length,
              aa: comparar(a, aa, "rgba").length, aaFisica: comparar(a, aa, "estado").length,
              rgba: diferencas.length, fisica: comparar(a, b, "estado").length, pose: comparar(a, b, "pose").length,
              caiu: b.at(-1).caiu, hashes: [hash(a), hash(aa), hash(b)],
              primeiras: diferencas.slice(0, 3).map(q => ({ a: q, b: b[q.quadro] })),
            });
          } catch (erro) { anotar({ ...caso, erro: erro.stack }); process.exitCode = 1; }
        }
      }
    } else {
      const casos = [{ modo: "simples", dpr: 1 }, { modo: "3d", dpr: 1 }];
      if (perfil === "rtx" && process.env.F57_TEMPO_DPR2 === "1") casos.push({ modo: "3d", dpr: 2 });
      for (const visual of casos) {
        if (!selecionados.test(visual.modo + "/" + visual.dpr)) continue;
        const caso = { pista: "cima4", bolinhas: 1000, queda: false, ...visual };
        n++;
        for (let par = Number(process.env.F57_PRIMEIRO_PAR || 1); par <= Number(process.env.F57_PARES || 5); par++) {
          const series = par % 2 ? ["AA", "AB"] : ["AB", "AA"];
          for (const serie of series) {
            const lados = par % 2 ? [0, 1] : [1, 0];
            for (const lado of lados) {
              const id = lado && serie === "AB" ? "spike" : "otimizado";
              for (let tentativa = 1; tentativa <= 3; tentativa++) {
                try {
                  const r = await tomar(browser, { ...caso, ms: Number(process.env.F57_MS || 20000) }, id);
                  anotar({ ...caso, par, serie, lado, id, tentativa, carga: loadavg()[0], ...r });
                  break;
                } catch (erro) {
                  console.error(JSON.stringify({ ...caso, par, serie, lado, id, tentativa, erro: erro.message }));
                  if (tentativa === 3) throw erro;
                }
              }
            }
          }
        }
      }
    }
    assert(n > 0, "A expressão não selecionou nenhum cenário");
  });
} finally {
  servidor.close();
}
