import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { loadavg } from "node:os";
import { fileURLToPath } from "node:url";
import { extname, join } from "node:path";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";
import { executar, ROTEIROS } from "./gestos.mjs";
import { alterarAgendamento, marcarSelecao } from "./experimentos.mjs";
import { marcarDegrau, trocarRaster } from "./degrau.mjs";

const { values: op } = parseArgs({ options: {
  versoes: { type: "string", default: "v2=6e572f1,queda=4c0ac7b,otimizado=otimizado-2.0,candidata=pr/camera-ladrilhos" },
  pistas: { type: "string", default: "cima4,longa" },
  bolinhas: { type: "string", default: "0,1000" },
  queda: { type: "string", default: "0,1" },
  "queda-acelerada": { type: "boolean" },
  modos: { type: "string", default: "3d,simples" },
  dpr: { type: "string", default: "1,2" },
  casos: { type: "string" },
  roteiros: { type: "string", default: ROTEIROS.join(",") },
  sequencia: { type: "boolean" },
  compacta: { type: "boolean" },
  pixels: { type: "boolean" },
  "cota-variavel": { type: "boolean" },
  perfil: { type: "string" },
  selecao: { type: "boolean" },
  experimento: { type: "string" },
  degrau: { type: "boolean" },
  raster: { type: "string" },
  repeticoes: { type: "string", default: "1" },
  "replay-f25": { type: "boolean" },
} });
const raiz = fileURLToPath(new URL("../..", import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const menu = chave => op[chave].split(",");
const filtro = op.casos ? new RegExp(op.casos) : null;
const git = (...args) => execFileSync("git", args, { cwd: raiz, maxBuffer: 12e6 });
const versoes = Object.fromEntries(menu("versoes").map(entrada => {
  const [nome, ref] = entrada.split("=");
  if (!/^\w+$/.test(nome) || !ref) throw new Error("Informe cada versão como nome=ref");
  return [nome, git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}").toString().trim()];
}));
if (op.pixels && Object.keys(versoes).length !== 2) throw new Error("Pixels precisa de duas versões");
if (menu("roteiros").some(r => !ROTEIROS.includes(r))) throw new Error("Roteiro desconhecido");
if (op.experimento && !Object.hasOwn(versoes, "exp")) throw new Error("Dê à variante experimental o nome exp");
if (op.raster && !Object.hasOwn(versoes, "exp")) throw new Error("Dê à variante de raster o nome exp");
if (op.selecao && (op.pixels || op.modos !== "3d")) throw new Error("Seleção precisa de uma medição em 3D");
if (op["replay-f25"] && (!op.sequencia || !op.compacta)) {
  throw new Error("As poses gravadas na F25 foram feitas com --sequencia --compacta");
}
const repeticoes = Number(op.repeticoes);
if (!Number.isSafeInteger(repeticoes) || repeticoes < 1) throw new Error("Use um número inteiro de repetições");
const chaveDoRoteiro = ({ pista, bolinhas, modo, dpr, queda }, roteiro) =>
  [pista, bolinhas, modo, dpr, queda, roteiro].join("/");
const gravacoes = new Map();
if (op["replay-f25"]) {
  for (const arquivo of ["foco.jsonl.gz", "ampla.jsonl.gz"]) {
    const bruto = gunzipSync(await readFile(join(raiz, "bancada/camera/resultados", arquivo)));
    for (const linha of bruto.toString().trimEnd().split("\n")) {
      const r = JSON.parse(linha);
      if (r.versao !== "v2") continue;
      const quadros = r.quadros.map(({ pose, passo, fase, blocosCaidos }) => ({ pose, passo, fase, blocosCaidos }));
      gravacoes.set(chaveDoRoteiro(r, r.roteiro), quadros);
    }
  }
}
const ponteDaCamera = await readFile(join(raiz, "bancada/camera/pagina.mjs"), "utf8");
const agendador = await readFile(join(raiz, "bancada/queda/agendador.mjs"), "utf8");
const mimes = new Map([
  [".html", "text/html; charset=utf-8"], [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"], [".mjs", "text/javascript; charset=utf-8"],
  [".woff", "font/woff"], [".woff2", "font/woff2"], [".ttf", "font/ttf"],
  [".png", "image/png"], [".webp", "image/webp"], [".svg", "image/svg+xml"],
]);
const sources = new Map();
const servidor = createServer(async (req, res) => {
  const rota = new URL(req.url, "http://127.0.0.1").pathname;
  const [, lado, ...partes] = rota.split("/");
  const nome = partes.join("/");
  const comum = lado === "bancada" && nome === "queda/agendador.mjs";
  const ponte = nome === "pagina-camera.mjs";
  if ((!comum && !Object.hasOwn(versoes, lado)) || !/^[\w./-]+$/.test(nome)) {
    res.writeHead(404).end(); return;
  }
  try {
    if (!sources.has(rota)) {
      let fonte = comum ? agendador : ponte ? ponteDaCamera : git("show", versoes[lado] + ":" + nome);
      if (nome === "externo.js") fonte = fonte.toString() + "\nexport { desenharSimples, verPistaToda };\n";
      if (nome === "desenho.js" && lado === "exp") fonte = alterarAgendamento(fonte.toString(), op.experimento);
      if (nome === "desenho.js" && lado === "exp" && op.raster) fonte = trocarRaster(fonte.toString(), op.raster);
      if (nome === "desenho.js" && op.degrau) fonte = marcarDegrau(fonte.toString());
      if (nome === "desenho.js" && op.selecao) fonte = marcarSelecao(fonte.toString());
      sources.set(rota, fonte);
    }
    res.writeHead(200, { "Content-Type": mimes.get(extname(nome)) ?? "application/octet-stream",
      "Content-Security-Policy": "default-src 'self' data: blob:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'" });
    res.end(sources.get(rota));
  } catch {
    res.writeHead(404).end();
  }
});
servidor.listen(0, "127.0.0.1");
await once(servidor, "listening");
const url = "http://127.0.0.1:" + servidor.address().port;

const chamar = (p, metodo, ...args) => p.evaluate(([m, a]) => window.bancada[m](...a), [metodo, args]);
const emitir = r => console.log(JSON.stringify(r));
const viewport = { width: 1280, height: 720 };

async function abrir(browser, versao, dpr) {
  const p = await browser.newPage({ viewport, deviceScaleFactor: dpr, hasTouch: true });
  p.on("pageerror", erro => console.error(erro));
  await p.route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
  await p.goto(`${url}/${versao}/index.html`);
  await p.evaluate(async () => { window.bancada = await import("./pagina-camera.mjs"); });
  return p;
}

async function medirCaso(browser, versao, caso, definicao, roteiros, repeticao) {
  const pagina = await abrir(browser, versao, caso.dpr);
  try {
    const cdp = await pagina.context().newCDPSession(pagina);
    if (op.perfil) {
      await cdp.send("Profiler.enable");
      await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
      await cdp.send("Profiler.start");
    }
    const resultados = [];
    for (const roteiro of roteiros) {
      if (!op.sequencia || !resultados.length) {
        const pixels = op.pixels && (op["cota-variavel"] ? "variavel" : "fixa");
        await chamar(pagina, "preparar", { ...caso, definicao, pixels, quedaAcelerada: op["queda-acelerada"] });
      } else {
        await pagina.keyboard.press("Home");
      }
      const inicio = await chamar(pagina, "enquadramento");
      if (op.compacta) inicio.trajeto = await chamar(pagina, "posicionar", roteiro);
      const preparo = await chamar(pagina, "repetir", 10, "aquecimento", false);
      inicio.alvo = preparo.at(-1).alvo;
      if (op.selecao) await pagina.evaluate(() => { window.selecoesDaBancada = []; });
      const chave = chaveDoRoteiro(caso, roteiro);
      const gravados = gravacoes.get(chave);
      if (op["replay-f25"] && !gravados) throw new Error("Roteiro da F25 ausente: " + chave);
      const quadros = gravados ? await chamar(pagina, "reproduzir", gravados, !op["queda-acelerada"])
        : await executar(pagina, cdp, roteiro, inicio, chamar, op.compacta);
      if (op.pixels) quadros.unshift(...preparo);
      const selecao = op.selecao ? await pagina.evaluate(() => window.selecoesDaBancada) : undefined;
      const registro = { versao, ...caso, roteiro, repeticao, lider: inicio.lider, load: loadavg(), quadros, selecao };
      emitir(registro);
      resultados.push(registro);
    }
    if (op.perfil) {
      const { profile } = await cdp.send("Profiler.stop");
      await writeFile(op.perfil + "-" + versao + ".cpuprofile", JSON.stringify(profile));
    }
    return resultados;
  } finally {
    await pagina.close();
  }
}

let browser;
try {
  const args = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"];
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || join(raiz, "bancada/camera/chromium.sh"), args });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  await cdp.detach();
  const canvas = gpu.featureStatus["2d_canvas"], renderer = gpu.auxAttributes.glRenderer;
  if (canvas !== "enabled" || !renderer?.includes("Vulkan") || renderer.includes("SwiftShader")) {
    throw new Error(`Canvas GPU/Vulkan indisponível (${canvas}, ${renderer})`);
  }
  emitir({ versoes, viewport, chromium: browser.version(), canvas, renderer, args, pixels: !!op.pixels,
    sequencia: !!op.sequencia, compacta: !!op.compacta, experimento: op.experimento, selecao: !!op.selecao,
    cotaVariavel: !!op["cota-variavel"], quedaAcelerada: !!op["queda-acelerada"], degrau: !!op.degrau,
    raster: op.raster, repeticoes, replayF25: !!op["replay-f25"], load: loadavg() });
  let diferencas = 0, total = 0;
  const nomes = Object.keys(versoes);
  const roteiros = menu("roteiros");
  const pistas = [];
  for (const pista of menu("pistas")) {
    const definicao = pista === "longa" ? JSON.parse(await readFile(join(raiz, "bancada/pistas-estresse/longa.json"))) : undefined;
    pistas.push([pista, definicao]);
  }
  let i = 0;
  for (const bolinhas of menu("bolinhas").map(Number)) for (const modo of menu("modos")) {
    for (const dpr of menu("dpr").map(Number)) for (const queda of menu("queda").map(Number)) {
      for (const [pista, definicao] of pistas) {
        const caso = { pista, bolinhas, modo, dpr, queda };
        if (filtro && !filtro.test([pista, bolinhas, modo, dpr, queda].join("/"))) continue;
        for (let repeticao = 0; repeticao < repeticoes; repeticao++) {
          const rodizio = op.pixels ? 0 : i % nomes.length;
          i++;
          const resultados = [];
          for (const nome of [...nomes.slice(rodizio), ...nomes.slice(0, rodizio)]) {
            resultados.push(await medirCaso(browser, nome, caso, definicao, roteiros, repeticao));
          }
          if (!op.pixels) continue;
          for (const [i, a] of resultados[0].entries()) {
            const b = resultados[1][i];
            if (a.quadros.length !== b.quadros.length) throw new Error(`${a.roteiro}: número de quadros diferente`);
            const diferentes = [];
            for (const [j, q] of a.quadros.entries()) {
              const r = b.quadros[j];
              if (q.fase !== r.fase || q.passo !== r.passo || q.nivel !== r.nivel || q.blocosCaidos !== r.blocosCaidos || q.pose.some((x, k) => x !== r.pose[k])) {
                throw new Error(`Trajetória diferente em ${JSON.stringify(caso)} ${a.roteiro} quadro ${j}\n${JSON.stringify([q, r])}`);
              }
              if (q.pixels !== r.pixels) diferentes.push(j);
            }
            total += a.quadros.length;
            diferencas += diferentes.length;
            emitir({ prova: a.roteiro, ...caso, repeticao, total: a.quadros.length, diferentes });
          }
        }
      }
    }
  }
  if (!i) throw new Error("Nenhum caso atende ao recorte solicitado");
  if (op.pixels) emitir({ fim: true, total, diferentes: diferencas });
  if (diferencas) process.exitCode = 1;
} finally {
  await browser?.close();
  servidor.close();
}
