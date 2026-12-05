import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { readFile, writeFile } from "node:fs/promises";
import { readFileSync, readdirSync } from "node:fs";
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
  "hash-gestos": { type: "boolean" },
  "janela-x11": { type: "boolean" },
  "pixels-sem-raf": { type: "boolean" },
  "pausa-pixels": { type: "string", default: "32" },
  "pausa-tempos": { type: "string", default: "32" },
  memoria: { type: "boolean" },
  queda: { type: "string", default: "nao" },
  controle: { type: "boolean" },
  base: { type: "string", default: "40fba21" },
  candidato: { type: "string" },
  perfil: { type: "boolean" },
  lados: { type: "string" },
  anterior: { type: "string" },
  terceiro: { type: "string" },
  "verificar-ladrilhos": { type: "boolean" },
  diagnostico: { type: "boolean" },
  "hashes-fontes": { type: "boolean" },
  abertura: { type: "boolean" },
  rastro: { type: "boolean" },
  sonda: { type: "boolean" },
  "historico-telas": { type: "boolean" },
  "base-canvas-novo": { type: "boolean" },
} });
const raiz = fileURLToPath(new URL("../..", import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const quedas = op.queda.split(",");
if (quedas.some(q => q !== "sim" && q !== "nao")) throw new Error("--queda aceita sim,nao");
const git = (...args) => execFileSync("git", args, { cwd: raiz, maxBuffer: 12e6 });
const base = git("rev-parse", op.base).toString().trim();
const candidato = op.candidato && git("rev-parse", op.candidato).toString().trim();
const anterior = op.anterior && git("rev-parse", op.anterior).toString().trim();
const terceiro = op.terceiro && git("rev-parse", op.terceiro).toString().trim();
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
      else if (versao === "anterior" && anterior) fonte = git("show", anterior + ":" + nome);
      else if (versao === "terceiro" && terceiro) fonte = git("show", terceiro + ":" + nome);
      else if (versao === "spike" && candidato) fonte = git("show", candidato + ":" + nome);
      else if (versao === "spike") fonte = await readFile(join(raiz, nome));
      else throw new Error("Versão desconhecida");
      if (nome === "externo.js") fonte += "\nexport { aoTestar, desenharSimples, verPistaToda };\n";
      if (op["base-canvas-novo"] && versao === "base" && nome === "desenho.js") {
        const reuso = "let c = livres.pop(), g;";
        fonte = fonte.toString();
        if (!fonte.includes(reuso)) throw new Error("Pintor da base sem o ponto esperado de reuso");
        fonte = fonte.replace(reuso, "let c, g;");
      }
      if (op["historico-telas"] && nome === "desenho.js") {
        fonte = fonte.toString().replace("m.set(chave, t);\n  while (m.size", `
          (globalThis.historicoDasTelas ??= []).push({ chave, anterior: t.canvas.ultimoLadrilho ?? null,
            cpu: t.canvas.getContext("2d").getContextAttributes().willReadFrequently });
          t.canvas.ultimoLadrilho = chave;
          m.set(chave, t);
          while (m.size`);
      }
      if (op.rastro && nome === "desenho.js") {
        fonte = fonte.toString();
        const inicio = fonte.indexOf("function desenharPlataforma(");
        const fim = fonte.indexOf("\n}", inicio);
        let pintor = fonte.slice(inicio, fim);
        const etapas = ["// O material do piso", "// As sombras no piso", "// A rampa junto das paredes", "// FUNIL 3D:"];
        for (const [i, etapa] of etapas.entries()) pintor = pintor.replace(etapa, `rastrear(ctx, ${i}); ${etapa}`);
        fonte = fonte.slice(0, inicio) + pintor + "\n  rastrear(ctx, 4);" + fonte.slice(fim);
        fonte += `
          function rastrear(ctx, etapa) {
            if (ctx.canvas.width !== 520 || ctx.canvas.height !== 520 || !globalThis.document?.body) return;
            const T = ctx.getTransform(), S = T.a, i = (4 - T.e) / 512, j = (4 - T.f) / 512;
            if (!((S === 0.03125 && ((i === 0 && j === 0) || (i === -1 && j === 1))) || (S === 4 && j === 17 && (i === 2 || i === -1)))) return;
            const pixels = ctx.getImageData(0, 0, 520, 520).data;
            let hash = 2166136261;
            for (const byte of pixels) hash = Math.imul(hash ^ byte, 16777619);
            (globalThis.rastroDosLadrilhos ??= []).push([S, i, j, etapa, hash >>> 0]);
          }
        `;
      }
      if ((op.diagnostico || op.sonda) && nome === "desenho.js") {
        fonte = fonte.toString().replace("if (d.direto || pula.size) desenharPlataforma",
          "if (globalThis.provaSemPlataforma) {} else if (d.direto || pula.size) desenharPlataforma")
          .replace("function copiarLadrilho(ctx, t, z) {", "function copiarLadrilho(ctx, t, z) { globalThis.provaCopias?.push(t);");
        fonte = fonte.replace(/function desenharPlataforma\([^\n]+\) \{/, "$& pula = globalThis.provaPulos ?? pula;");
        fonte += `
          export function provarCopia(d, S, i, j, dpr, variante) {
            const copia = { ...d, ladrilhos: new Map(), rampasDosLadrilhos: new Map(), telasLivres: [], telasSaindo: [] };
            globalThis.provaPulos = variante ? new Set([variante]) : null;
            try { return ladrilho(copia, Math.log2(S), i, j, dpr, true).canvas; }
            finally { globalThis.provaPulos = null; }
          }
          export function sondaDoPincel(d, k, i, j, dpr, estado) {
            const c = document.createElement("canvas");
            c.width = c.height = 520;
            const g = c.getContext("2d", {willReadFrequently: true});
            const pintar = () => pintarLadrilho(d, g, k, i, j, dpr);
            const limpar = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 520, 520); };
            if (estado === "reuso") { pintar(); limpar(); }
            if (estado === "limpo") limpar();
            if (estado === "selo") { g.fillRect(0, 0, 10, 10); limpar(); }
            if (estado === "reset") { pintar(); g.reset(); }
            if (estado === "resize") { pintar(); c.width = c.width; }
            if (estado === "selo-textura") {
              g.setTransform(2 ** k, 0, 0, 2 ** k, 4 - i * 512, 4 - j * 512);
              g.fillStyle = g.createPattern(d.texturaDoChao, "repeat");
              g.fillRect(i * 512 / 2 ** k, j * 512 / 2 ** k, 512 / 2 ** k, 512 / 2 ** k);
              limpar();
            }
            if (estado === "redonda") g.lineCap = "round";
            if (estado === "sem-filtro") g.imageSmoothingEnabled = false;
            if (estado === "alto") g.imageSmoothingQuality = "high";
            if (estado.startsWith("escala:")) {
              const kk = Number(estado.split(":")[1]), s = 2 ** (kk - k);
              pintarLadrilho(d, g, kk, Math.floor(i * s), Math.floor(j * s), dpr);
              limpar();
            }
            pintar();
            return g;
          }
        `;
      }
      if (op["verificar-ladrilhos"] && versao === "spike" && nome === "desenho.js") {
        fonte = fonte.toString().replace("p.exatos.set(chave, ladrilho);", `
          globalThis.provaDosLadrilhos ??= [];
          if (!globalThis.provaDosLadrilhos.some(a => a.S === ladrilho.S) || globalThis.provaDosLadrilhos.length < 8) {
            const { S, i, j } = ladrilho;
            const local = pintarLadrilho(d, new OffscreenCanvas(520, 520).getContext("2d", {willReadFrequently:true}), Math.log2(S), i, j, dpr, chave);
            const ler = imagem => {
              const g = new OffscreenCanvas(520, 520).getContext("2d", {willReadFrequently:true});
              g.drawImage(imagem,0,0); return g.getImageData(0,0,520,520).data;
            };
            const a = ler(local.canvas), b = ler(ladrilho.canvas);
            let canais = 0, maximo = 0;
            for (let x = 0; x < a.length; x++) {
              if (a[x] !== b[x]) { canais++; maximo = Math.max(maximo, Math.abs(a[x] - b[x])); }
            }
            globalThis.provaDosLadrilhos.push({ chave, S, canais, maximo });
          }
          p.exatos.set(chave, ladrilho);
        `);
      }
      if (op.perfil && nome === "desenho.js") {
        fonte = fonte.toString();
        const marcos = ["const nitidez =", "const queda = d.queda &&", "if (d.direto || pula.size)",
          "if (queda) desenharQuedaDosBlocos", "const pulso = 0.6 +", "// FUNIL 3D: quem acabou",
          "for (const [b, x0, y0, esc, hq] of vivas)", "// QUEM CHEGOU some", "const linear = z <"];
        const inicio = fonte.indexOf(fonte.includes("function desenharQuadro3d") ?
          "function desenharQuadro3d" : "export function desenharQuadro");
        const fim = fonte.indexOf("\n}", inicio);
        let quadro = fonte.slice(inicio, fim).replace("const { pista, visual: v, paleta: p, L } = d;", `
          const { pista, visual: v, paleta: p, L } = d;
          let anterior = performance.now();
          const marco = nome => {
            const agora = performance.now();
            (globalThis.perfilDoDesenho ??= {})[nome] = { ms: agora - anterior };
            anterior = agora;
          };`);
        for (const [i, marco] of marcos.entries()) quadro = quadro.replace(marco, `marco("trecho${i}");\n  ${marco}`);
        fonte = fonte.slice(0, inicio) + quadro + "\n  marco('fim');" + fonte.slice(fim);
        fonte += `\nfor (const nome of ["preparar", "atlasDasBolinhas", "ladrilho", "avancarLadrilho", "desenharLadrilhos", "desenharPlataforma", "desenharRampa", "copiarPiramide"]) {
          if (eval("typeof " + nome) !== "function") continue;
          const original = eval(nome);
          const medir = function (...args) {
            if (nome === "ladrilho" && !args[5]) return original(...args);
            const antes = performance.now();
            try { return original(...args); }
            finally {
              const perfil = globalThis.perfilDoDesenho ??= {};
              const parte = perfil[nome] ??= { ms: 0, chamadas: 0 };
              parte.ms += performance.now() - antes;
              parte.chamadas++;
            }
          };
          eval(nome + " = medir");
        }`;
      }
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
const lados = op.lados?.split(",") ?? ["base", ...(anterior ? ["anterior"] : []),
  ...(terceiro ? ["terceiro"] : []), "spike"];
const chamar = (p, metodo, ...args) => p.evaluate(([m, a]) => window.bancada[m](...a), [metodo, args]);
const emitir = r => console.log(JSON.stringify(r));
const carga = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).map(Number);
const cpusDoProcesso = pid => readFileSync(`/proc/${pid}/status`, "utf8").match(/^Cpus_allowed_list:\s*(.*)$/m)?.[1];

function memoriaGpu(pid) {
  const leituras = execFileSync("nvidia-smi", ["pmon", "-s", "m", "-c", "1"], { encoding: "utf8" })
    .split("\n").map(linha => linha.trim().split(/\s+/))
    .filter(([, processo, , mib]) => Number(processo) === pid && /^\d+$/.test(mib))
    .map(([, , , mib]) => Number(mib));
  return leituras.length ? leituras.reduce((total, mib) => total + mib, 0) : null;
}

function conferirEscopo(pid) {
  const cgroup = readFileSync(`/proc/${pid}/cgroup`, "utf8").trim().split("::")[1];
  const cpus = cpusDoProcesso(pid);
  const escopo = join("/sys/fs/cgroup", cgroup);
  const limite = Number(readFileSync(join(escopo, "memory.max"), "utf8").trim());
  if (cpus !== "16-17" || limite !== 4 * 1024 ** 3)
    throw new Error(`Isolamento do Chromium: CPU ${cpus}, limite ${limite}, escopo ${cgroup}`);
  return { cpus, limite, escopo };
}

async function medirMemoria(p, cdp, gpuPid, escopo, quadro) {
  const lerEscopo = nome => readFileSync(join(escopo, nome), "utf8").trim();
  const procs = pasta => [
    ...readFileSync(join(pasta, "cgroup.procs"), "utf8").trim().split(/\s+/).filter(Boolean),
    ...readdirSync(pasta, { withFileTypes: true }).filter(e => e.isDirectory()).flatMap(e => procs(join(pasta, e.name))),
  ];
  const processos = [];
  const pids = [...new Set(procs(escopo))];
  for (const pid of pids) {
    try {
      const dados = readFileSync(`/proc/${pid}/smaps_rollup`, "utf8");
      const ler = campo => 1024 * Number(dados.match(new RegExp(`^${campo}:[ \\t]+(\\d+) kB$`, "m"))?.[1]);
      if (!Number.isFinite(ler("Pss"))) throw new Error(`PSS indisponível no PID ${pid}`);
      processos.push({ pid: Number(pid), rss: ler("Rss"), pss: ler("Pss") });
    } catch (erro) {
      if (erro.code !== "ENOENT" && erro.code !== "ESRCH") throw erro;
    }
  }
  const heap = await cdp.send("Runtime.getHeapUsage");
  const dom = await cdp.send("Memory.getDOMCounters");
  const ua = await p.evaluate(async () => {
    if (!performance.measureUserAgentSpecificMemory) return { disponivel: false, isolada: crossOriginIsolated };
    try {
      const total = await Promise.race([performance.measureUserAgentSpecificMemory(),
        new Promise(resolve => setTimeout(() => resolve(null), 500))]);
      return { disponivel: true, bytes: total?.bytes ?? null };
    } catch (erro) { return { disponivel: true, erro: String(erro) }; }
  });
  return {
    passo: quadro.passo, pose: quadro.pose, nativa: quadro.nativa,
    processos, pidsEncerrados: pids.length - processos.length,
    rss: processos.reduce((total, proc) => total + proc.rss, 0),
    pss: processos.reduce((total, proc) => total + proc.pss, 0),
    heap, dom, ua, vramMiB: memoriaGpu(gpuPid), rgba: await chamar(p, "bytesDoDesenho"),
    current: Number(lerEscopo("memory.current")), peak: Number(lerEscopo("memory.peak")),
    eventos: Object.fromEntries(lerEscopo("memory.events").split("\n").map(linha => {
      const [nome, valor] = linha.split(" ");
      return [nome, Number(valor)];
    })),
  };
}

async function medir(browser, versao, pista, dpr, queda, repeticao, gpuPid, escopo) {
  const p = await browser.newPage({ viewport, deviceScaleFactor: dpr, hasTouch: true });
  p.on("pageerror", erro => console.error(erro));
  try {
    const cdp = await p.context().newCDPSession(p);
    await p.route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
    await p.goto(`${url}/${versao}/index.html`);
    if (op.abertura) {
      await p.evaluate(async ({ pista, definicao }) => {
        const { aoTestar } = await import("./externo.js");
        const { PISTAS_OFICIAIS } = await import("./blocos.js");
        document.querySelector("#teste-quantas").value = 1000;
        const erro = aoTestar(definicao ?? PISTAS_OFICIAIS[pista], () => {});
        if (erro) throw new Error(erro);
      }, { pista, definicao: pista === "longa" ? longa : undefined });
      await p.waitForFunction(() => window.testeDoEditor.sim?.bolinhas.length === 1000);
      const abertura = await p.evaluate(async () => {
        const teste = window.testeDoEditor, quadros = [];
        const inicio = performance.now();
        document.querySelector('[data-modo="3d"]').click();
        let anterior = inicio;
        for (let i = 0; i < 60; i++) {
          const ts = await new Promise(requestAnimationFrame);
          const agora = performance.now();
          const d = teste.desenho, p = d?.piramide;
          quadros.push({ intervalo: agora - anterior, acumulado: agora - inicio, raf: ts - inicio,
            pronta: !!p?.niveis, sombraPronta: p?.sombraProntaMs,
            nativa: !!d?.ladrilhos?.size && !p?.emUso && !p?.emMovimento && !p?.aproximado,
            perfil: globalThis.perfilDoDesenho });
          if (globalThis.perfilDoDesenho) globalThis.perfilDoDesenho = {};
          anterior = agora;
        }
        return { quadros, modo: teste.modo, erro: !!teste.erro, montagemMs: teste.desenho?.piramide?.montagemMs };
      });
      if (abertura.erro || abertura.modo !== "3d") throw new Error("Falha ao abrir o Testar 3D");
      await p.locator('[data-modo="simples"]').click();
      const liberada = await p.evaluate(() => !window.testeDoEditor.desenho);
      await p.keyboard.press("Escape");
      const fechada = await p.locator("#teste-externo").isHidden();
      emitir({ versao, pista, dpr, abertura, liberada, fechada });
      if (!fechada || (!liberada && abertura.montagemMs !== undefined))
        throw new Error("O Testar não liberou o desenho ao fechar");
      return;
    }
    await p.evaluate(async () => { window.bancada = await import("./pagina-camera.mjs"); });
    await chamar(p, "preparar", { pista, definicao: pista === "longa" ? longa : undefined,
      bolinhas: 1000, queda, modo: "3d", pixels: op["hash-gestos"] ? "variavel" : !!op.imagens,
      hashGestos: op["hash-gestos"], semRafNaPausa: op["pixels-sem-raf"],
      montaraPiramide: !op.sonda && !queda });
    if (op.sonda) { emitir(await chamar(p, "sondaDosPinceis")); return; }
    const piramide = queda ? null : await chamar(p, "montarPiramide");
    if (piramide) emitir({ versao, pista, dpr, repeticao, piramide });
    for (const roteiro of op.roteiros.split(",")) {
      const loadInicio = carga();
      if (op.memoria && roteiro !== "zoom") throw new Error("--memoria usa --roteiros zoom");
      await p.keyboard.press("Home");
      const inicio = await chamar(p, "enquadramento");
      inicio.trajeto = await chamar(p, "posicionar", roteiro);
      const preparo = await chamar(p, "repetir", 10, "aquecimento", false);
      inicio.alvo = preparo.at(-1).alvo;
      const imagem = async (fase, variante) => {
        if (!op.imagens) return;
        const png = await chamar(p, "png", variante);
        await writeFile(join(op.imagens, `${pista}-${dpr}${queda ? "-queda" : ""}-${versao}-${fase}.png`), Buffer.from(png, "base64"));
      };
      const ultimoPassoPerto = preparo.at(-1).passo +
        Math.max(1, Math.ceil(Math.log(1.1 / inicio.toda[2]) / Math.log(1.15)));
      let perto, meio, memoriaPerto;
      const capturas = {}, quadrosPorFase = {};
      const passoMeio = Math.round((preparo.at(-1).passo + ultimoPassoPerto) / 2);
      const comCaptura = async (pg, metodo, ...args) => {
        const r = await chamar(pg, metodo, ...args);
        const n = quadrosPorFase[r.fase] = (quadrosPorFase[r.fase] ?? 0) + 1;
        if (op.imagens && ((roteiro === "pan" && r.fase === "pan-lento-ida" && n === 11) ||
                          (roteiro === "pinca" && r.fase === "pinca-abre" && n === 10) ||
                          (roteiro === "vai-volta" && r.fase === "vai-volta-longe" && n === 7) ||
                          (roteiro === "toda" && r.fase === "toda-enquadrar"))) {
          capturas[`${roteiro}-durante`] = r;
          await imagem(`${roteiro}-durante`);
        }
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
          }
        }
        return r;
      };
      const depoisDaPausa = async (fase, quadro) => {
        if (op.memoria && fase === "zoom-perto") memoriaPerto = await medirMemoria(p, cdp, gpuPid, escopo, quadro);
        if (op["hash-gestos"] && ["zoom-perto", "zoom-aberto", "pinca-parada"].includes(fase))
          quadro.pixelsParado = await chamar(p, "capturar");
      };
      const quadros = await executar(p, cdp, roteiro, inicio, comCaptura, true, depoisDaPausa);
      const pausa = Number(op.imagens || op["hash-gestos"] ? op["pausa-pixels"] : op["pausa-tempos"]);
      const parada = await chamar(p, "repetir", pausa, "parada-final", false);
      if (op["hash-gestos"]) parada.at(-1).pixelsParado = await chamar(p, "capturar");
      if (perto) {
        await imagem("parado-aberto");
        if (op.diagnostico) {
          for (const variante of ["fresco", "sem-plataforma"]) await imagem(`parado-aberto-${variante}`, variante);
          emitir({ versao, pista, dpr, fase: "parado-aberto", copias: await chamar(p, "hashesDasCopias") });
        }
        await chamar(p, "posar", perto.pose);
        const paradaPerto = await chamar(p, "repetir", Math.max(40, pausa), "parado-perto", false);
        await imagem("parado-perto");
        if (op.diagnostico) {
          for (const variante of ["fresco", "sem-plataforma"]) await imagem(`parado-perto-${variante}`, variante);
          emitir({ versao, pista, dpr, fase: "parado-perto", copias: await chamar(p, "hashesDasCopias") });
        }
        Object.assign(capturas, { "durante-meio": meio, "durante-perto": perto,
          "parado-aberto": parada.at(-1), "parado-perto": paradaPerto.at(-1) });
      } else if (op.imagens) {
        capturas[`${roteiro}-parado`] = parada.at(-1);
        await imagem(`${roteiro}-parado`);
      }
      if (op.imagens) emitir({ versao, pista, dpr, queda, roteiro, capturas });
      if (op.memoria) emitir({ versao, pista, dpr, queda, repeticao, roteiro,
        memoria: { perto: memoriaPerto, longe: await medirMemoria(p, cdp, gpuPid, escopo, parada.at(-1)) } });
      const assinatura = await chamar(p, "assinaturaDaFisica");
      emitir({ versao, pista, dpr, queda, roteiro, repeticao, quadros, parada, assinatura, loadInicio, load: carga() });
      if (op["hashes-fontes"]) emitir({ versao, pista, dpr, roteiro, fontes: await chamar(p, "hashesDasFontes") });
      if (op.rastro) emitir({ versao, pista, dpr, roteiro, rastro: await p.evaluate(() => globalThis.rastroDosLadrilhos) });
      if (op["historico-telas"]) emitir({ versao, pista, dpr, roteiro,
        historico: await p.evaluate(() => globalThis.historicoDasTelas?.splice(0) ?? []) });
      if (op["verificar-ladrilhos"]) emitir({ versao, pista, dpr, roteiro, prova: await p.evaluate(() => globalThis.provaDosLadrilhos) });
    }
  } finally {
    await p.close();
  }
}

async function abrirNavegador() {
  const janela = op["janela-x11"];
  const args = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan",
    janela ? "--enable-features=Vulkan,VulkanFromANGLE" : "--enable-features=Vulkan", "--disable-vulkan-surface"];
  if (janela) args.push("--ozone-platform=x11");
  const browser = await chromium.launch({ executablePath: join(raiz, "bancada/camera/chromium.sh"), headless: !janela, args });
  try {
    const cdp = await browser.newBrowserCDPSession();
    const { gpu } = await cdp.send("SystemInfo.getInfo");
    const { processInfo } = await cdp.send("SystemInfo.getProcessInfo");
    const gpuPid = processInfo.find(p => /gpu/i.test(p.type))?.id;
    await cdp.detach();
    const canvas = gpu.featureStatus["2d_canvas"], renderer = gpu.auxAttributes.glRenderer;
    if (canvas !== "enabled" || !renderer?.includes("Vulkan") || renderer.includes("SwiftShader"))
      throw new Error(`Canvas GPU/Vulkan indisponível (${canvas}, ${renderer})`);
    const isolamento = ["browser", "GPU"].map(tipo => conferirEscopo(processInfo.find(p => p.type.toLowerCase() === tipo.toLowerCase()).id));
    emitir({ base, anterior, terceiro, candidato, viewport, chromium: browser.version(), canvas, renderer, args, isolamento, imagens: !!op.imagens,
      controle: !!op.controle, baseCanvasNovo: !!op["base-canvas-novo"], node: process.version, cpuNode: cpusDoProcesso(process.pid),
      janelaX11: !!janela, hashGestos: !!op["hash-gestos"], load: carga() });
    return { browser, gpuPid, escopo: isolamento[0].escopo };
  } catch (erro) {
    await browser.close();
    throw erro;
  }
}

let sessao;
try {
  if (!op.memoria) sessao = await abrirNavegador();
  let i = 0;
  for (const pista of op.pistas.split(",")) for (const dpr of op.dpr.split(",").map(Number)) for (const queda of quedas) {
    for (let repeticao = 1; repeticao <= Number(op.repeticoes); repeticao++) {
      const giro = i++ % lados.length;
      const ordem = [...lados.slice(giro), ...lados.slice(0, giro)];
      for (const versao of ordem) {
        const { browser, gpuPid, escopo } = sessao ?? await abrirNavegador();
        try { await medir(browser, versao, pista, dpr, queda === "sim", repeticao, gpuPid, escopo); }
        finally { if (!sessao) await browser.close(); }
      }
    }
  }
} finally {
  await sessao?.browser.close();
  servidor.close();
}
