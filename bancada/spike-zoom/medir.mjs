import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { executar } from "../camera/gestos.mjs";

const { values: op } = parseArgs({ options: {
  pistas: { type: "string", default: "cima4,longa" },
  dpr: { type: "string", default: "1,2" },
  repeticoes: { type: "string", default: "2" },
  roteiros: { type: "string", default: "pan,zoom,pinca" },
  imagens: { type: "string" },
  memoria: { type: "boolean" },
  controle: { type: "boolean" },
} });
const raiz = fileURLToPath(new URL("../..", import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const git = (...args) => execFileSync("git", args, { cwd: raiz, maxBuffer: 12e6 });
const base = git("rev-parse", "40fba21").toString().trim();
const longa = JSON.parse(await readFile(join(raiz, "bancada/pistas-estresse/longa.json")));
const ponte = await readFile(join(raiz, "bancada/camera/pagina.mjs"));
const fontes = new Map();
const servidor = createServer(async (req, res) => {
  const rota = new URL(req.url, "http://127.0.0.1").pathname;
  const [, versao, ...partes] = rota.split("/");
  const nome = partes.join("/");
  try {
    if (!/^[\w./-]+$/.test(nome) || partes.includes("..")) throw new Error("Rota inválida");
    if (!fontes.has(rota)) {
      let fonte;
      if (rota === "/bancada/queda/agendador.mjs") fonte = await readFile(join(raiz, rota.slice(1)));
      else if (nome === "pagina-camera.mjs") fonte = ponte;
      else if (versao === "base" || (versao === "spike" && op.controle)) fonte = git("show", base + ":" + nome);
      else if (versao === "spike") fonte = await readFile(join(raiz, nome));
      else throw new Error("Versão desconhecida");
      if (nome === "externo.js") fonte += "\nexport { desenharSimples, verPistaToda };\n";
      fontes.set(rota, fonte);
    }
    const tipos = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
      ".css": "text/css", ".woff2": "font/woff2" };
    res.writeHead(200, { "Content-Type": tipos[extname(nome)] || "application/octet-stream" });
    res.end(fontes.get(rota));
  } catch {
    res.writeHead(404).end();
  }
});
servidor.listen(0, "127.0.0.1");
await once(servidor, "listening");
const url = "http://127.0.0.1:" + servidor.address().port;
const viewport = { width: 1280, height: 720 };
const chamar = (p, metodo, ...args) => p.evaluate(([m, a]) => window.bancada[m](...a), [metodo, args]);
const emitir = r => console.log(JSON.stringify(r));

function memoriaGpu(pid) {
  const leituras = execFileSync("nvidia-smi", ["pmon", "-s", "m", "-c", "1"], { encoding: "utf8" })
    .split("\n").map(linha => linha.trim().split(/\s+/))
    .filter(([, processo, , mib]) => Number(processo) === pid && /^\d+$/.test(mib))
    .map(([, , , mib]) => Number(mib));
  return leituras.length ? leituras.reduce((total, mib) => total + mib, 0) : null;
}

async function medir(browser, versao, pista, dpr, repeticao, gpuPid) {
  const p = await browser.newPage({ viewport, deviceScaleFactor: dpr, hasTouch: true });
  p.on("pageerror", erro => console.error(erro));
  try {
    const cdp = await p.context().newCDPSession(p);
    await p.route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
    await p.goto(`${url}/${versao}/index.html`);
    await p.evaluate(async () => { window.bancada = await import("./pagina-camera.mjs"); });
    await chamar(p, "preparar", { pista, definicao: pista === "longa" ? longa : undefined,
      bolinhas: 1000, queda: false, modo: "3d", pixels: !!op.imagens });
    const memAntes = op.memoria ? memoriaGpu(gpuPid) : null;
    const piramide = await chamar(p, "montarPiramide");
    if (piramide) emitir({ versao, pista, dpr, repeticao, piramide });
    let memoria;
    if (op.memoria) {
      memoria = { antes: memAntes, montada: memoriaGpu(gpuPid) };
      emitir({ versao, pista, dpr, gpuPid, memoria });
    }
    for (const roteiro of op.roteiros.split(",")) {
      await p.keyboard.press("Home");
      const inicio = await chamar(p, "enquadramento");
      inicio.trajeto = await chamar(p, "posicionar", roteiro);
      const preparo = await chamar(p, "repetir", 10, "aquecimento", false);
      inicio.alvo = preparo.at(-1).alvo;
      const imagem = async fase => {
        if (!op.imagens) return;
        const png = await chamar(p, "png");
        await writeFile(join(op.imagens, `${pista}-${dpr}-${versao}-${fase}.png`), Buffer.from(png, "base64"));
      };
      const ultimoPassoPerto = preparo.at(-1).passo +
        Math.max(1, Math.ceil(Math.log(1.1 / inicio.toda[2]) / Math.log(1.15)));
      let perto, meio;
      const passoMeio = Math.round((preparo.at(-1).passo + ultimoPassoPerto) / 2);
      const comCaptura = async (pg, metodo, ...args) => {
        const r = await chamar(pg, metodo, ...args);
        if (roteiro === "zoom" && r.fase === "zoom-aproxima") {
          if (op.imagens && r.passo === passoMeio) {
            meio = r;
            await imagem("durante-meio");
          }
          if (r.passo === ultimoPassoPerto) {
            if (op.imagens) {
              perto = r;
              await imagem("durante-perto");
            }
            if (memoria) memoria.perto = memoriaGpu(gpuPid);
          }
        }
        return r;
      };
      const quadros = await executar(p, cdp, roteiro, inicio, comCaptura, true);
      const parada = await chamar(p, "repetir", 32, "parada-final", false);
      if (perto) {
        await imagem("parado-aberto");
        await chamar(p, "posar", perto.pose);
        const paradaPerto = await chamar(p, "repetir", 40, "parado-perto", false);
        await imagem("parado-perto");
        emitir({ versao, pista, dpr, capturas: [meio, perto, parada.at(-1), paradaPerto.at(-1)] });
      }
      if (memoria) emitir({ versao, pista, dpr, gpuPid, roteiro, memoria });
      emitir({ versao, pista, dpr, roteiro, repeticao, quadros, parada });
    }
  } finally {
    await p.close();
  }
}

let browser;
try {
  const args = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface"];
  browser = await chromium.launch({ executablePath: join(raiz, "bancada/camera/chromium.sh"), args });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const { processInfo } = await cdp.send("SystemInfo.getProcessInfo");
  const gpuPid = processInfo.find(p => /gpu/i.test(p.type))?.id;
  await cdp.detach();
  const canvas = gpu.featureStatus["2d_canvas"], renderer = gpu.auxAttributes.glRenderer;
  if (canvas !== "enabled" || !renderer?.includes("Vulkan") || renderer.includes("SwiftShader"))
    throw new Error(`Canvas GPU/Vulkan indisponível (${canvas}, ${renderer})`);
  emitir({ base, viewport, chromium: browser.version(), canvas, renderer, args, imagens: !!op.imagens,
    controle: !!op.controle });
  let i = 0;
  for (const pista of op.pistas.split(",")) for (const dpr of op.dpr.split(",").map(Number)) {
    for (let repeticao = 1; repeticao <= Number(op.repeticoes); repeticao++) {
      const ordem = i++ % 2 ? ["spike", "base"] : ["base", "spike"];
      for (const versao of ordem) await medir(browser, versao, pista, dpr, repeticao, gpuPid);
    }
  }
} finally {
  await browser?.close();
  servidor.close();
}
