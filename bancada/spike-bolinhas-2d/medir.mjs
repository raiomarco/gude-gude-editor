import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { trocar, variar } from "./variantes.mjs";

const { values: op } = parseArgs({ options: {
  acao: { type: "string", default: "pixels" },
  lados: { type: "string", default: "v27,otimizado,alfa,matriz,recorte,spike" },
  pistas: { type: "string", default: "cima4,cima1" },
  bolinhas: { type: "string", default: "1000,5000" },
  dpr: { type: "string", default: "1,2" },
  modos: { type: "string", default: "3d,simples" },
  cameras: { type: "string", default: "toda,perto,gesto" },
  passos: { type: "string", default: "90" },
  quadros: { type: "string", default: "24" },
  aquecer: { type: "string", default: "12" },
  parados: { type: "string" },
  sonda: { type: "boolean" },
  relogio: { type: "boolean" },
} });
const lados = op.lados.split(",");
assert(["pixels", "medir", "parear", "perfil", "testar"].includes(op.acao));
assert(lados.every(l => /^(?:v27b?|otimizado|alfa|matriz|recorte|spike)(?:\+v27)?$/.test(l)));
const pasta = fileURLToPath(new URL(".", import.meta.url));
const raiz = fileURLToPath(new URL("../..", import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const pix = op.acao === "pixels";
const detalhar = op.acao === "perfil";
const fontes = new Map();

function instrumentar(nome, fonte, lado) {
  if (nome === "desenho.js") {
    fonte = variar(fonte, lado.split("+")[0]);
    if (pix) return fonte;
    const fase = nome => `globalThis.medirFase("${nome}");${detalhar ? `globalThis.faseBolinhas("${nome}");` : ""} `;
    const marcar = (trecho, nome) => { fonte = trocar(fonte, trecho, fase(nome) + "$&"); };
    const fim = trecho => { fonte = trocar(fonte, trecho, "$& " + fase("")); };
    if (detalhar) {
      fonte = trocar(fonte, "  const { pista, visual: v, paleta: p, L } = d;",
        '  if (globalThis.sondarCtx) ctx = globalThis.sondarCtx(ctx);\n$&');
      fonte = trocar(fonte, '  const g = c.getContext("2d");\n  g.imageSmoothingQuality = "high";\n  const linha',
        '  const g = globalThis.sondarCtx(c.getContext("2d"));\n  g.imageSmoothingQuality = "high";\n  const linha');
    }
    for (const frente of ["false", "true"]) {
      const trecho = `desenharQuedas(d, ctx, sim, alto, ${frente}, fracao);`;
      marcar(trecho, "quedas");
      fim(trecho);
    }
    marcar("for (const b of sim.bolinhas) {\n    if (!b.viva) continue;\n    const x = b.ax", "coleta");
    marcar("for (const v of voando) if (vaoCair.has(v[0]))", "voos");
    marcar("for (const [bs, x, y, esc] of vivas)", "sombras");
    marcar("const atlas = d.direto ? null : atlasDasBolinhas(d, z);", "atlas");
    marcar("for (const b of caindoNoBuraco)", "funis");
    marcar("const [cqx, cqy] = alto(-1), portas = [];", "portas");
    marcar("for (const [b, x0, y0, esc, hq] of vivas)", "corpos");
    if (detalhar) {
      fonte = trocar(fonte, "ctx.drawImage(brilhoDeSub, x - r, y - r, r * 2, r * 2);",
        'globalThis.faseBolinhas("halo"); $& globalThis.faseBolinhas("corpos");');
      fonte = trocar(fonte, "ctx.drawImage(atlas.canvas, (f % atlas.colunas)",
        'globalThis.faseBolinhas("atlas-cópia"); $&');
      fonte = trocar(fonte, "atlas.lado * esc, atlas.lado * esc);\n      continue;",
        'atlas.lado * esc, atlas.lado * esc); globalThis.faseBolinhas("corpos");\n      continue;');
      fonte = trocar(fonte, "const adesivo = adesivoDaSkin(b.skin);\n    if (v.giro",
        'globalThis.faseBolinhas("adesivo"); $&');
      fonte = trocar(fonte, "ctx.drawImage(luzDaBolinha, x - R, y - R, R * 2, R * 2);\n  }",
        'globalThis.faseBolinhas("luz"); ctx.drawImage(luzDaBolinha, x - R, y - R, R * 2, R * 2); globalThis.faseBolinhas("corpos");\n  }');
    }
    marcar('if (!pula.has("bolinhas") && sim.chegaram', "chegadas");
    marcar('if (!pula.has("bolinhas") && sim.mortes', "mortes");
    marcar("// (o topo das paredes e das pedras", "");
    const voos = "for (const v of voando) if (!jaDesenhadas.has(v[0])) desenharVoando(...v);";
    marcar(voos, "voos");
    fim(voos);
  }
  if (nome === "externo.js") {
    if (op.acao === "parear") {
      fonte = 'import { desenharQuadro as desenharBase } from "./desenho-base.js";\n' + fonte;
    }
    if (!pix) {
      fonte = trocar(fonte, "const voando = [], pulando = [], porCor = new Map();",
        'globalThis.medirFase("simples"); $&');
      fonte = trocar(fonte, "\n}\n\n// ---------- Começar ----------", '\n  globalThis.medirFase("");$&');
    }
    fonte += `
      export { aoTestar, verPistaToda };
      export function desenharVistaDoTeste(sim, fracao, dpr, agora) {
        if (teste.modo === "3d") ${op.acao === "parear" ? "(globalThis.usarBase ? desenharBase : desenharQuadro)" : "desenharQuadro"}(teste.desenho, ctx, teste.cam, tela.width, tela.height, dpr, sim, fracao, agora);
        else desenharSimples(sim, fracao, dpr, agora);
      }
    `;
  }
  return fonte;
}

const isolamento = detalhar ? {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
} : {};
const tipos = { html: "text/html", js: "text/javascript", mjs: "text/javascript", css: "text/css", woff2: "font/woff2" };
const servidor = createServer(async (req, res) => {
  const caminho = new URL(req.url, "http://127.0.0.1").pathname;
  if (caminho === "/") return res.writeHead(200, { "Content-Type": "text/html" }).end("<!doctype html><title>Spike 8</title>");
  if (caminho === "/corrida/estado") return res.writeHead(200, { "Content-Type": "application/json" }).end("{}");
  const [lado, ...pedacos] = caminho.slice(1).split("/");
  const nome = pedacos.join("/");
  if (!lados.includes(lado) || !/^[\w./-]+$/.test(nome) || pedacos.includes("..")) return res.writeHead(404).end();
  try {
    if (!fontes.has(caminho)) {
      const revisao = lado === "v27" || lado === "v27b" || lado.endsWith("+v27") ? "0741412" : lado === "spike" ? null : "40fba21";
      const fonte = nome === "pagina.mjs" ? await readFile(join(pasta, nome))
        : nome === "desenho-base.js" ? execFileSync("git", ["show", "40fba21:desenho.js"], { cwd: raiz })
        : revisao ? execFileSync("git", ["show", revisao + ":" + nome], { cwd: raiz, maxBuffer: 8e6 })
        : await readFile(join(raiz, nome));
      const modulo = nome === "desenho-base.js" ? "desenho.js" : nome;
      fontes.set(caminho, /\.(?:m?js)$/.test(nome) ? instrumentar(modulo, fonte.toString(), lado) : fonte);
    }
    res.writeHead(200, { "Content-Type": tipos[nome.split(".").at(-1)] || "application/octet-stream", ...isolamento }).end(fontes.get(caminho));
  } catch (e) {
    res.writeHead(404).end();
    console.error(caminho, e.message);
  }
});
servidor.listen(0, "127.0.0.1");
await once(servidor, "listening");
const url = "http://127.0.0.1:" + servidor.address().port;
const emitir = r => console.log(JSON.stringify(r));
let navegador;
try {
  navegador = await chromium.launch({
    headless: pix,
    executablePath: join(pasta, "chromium.sh"),
    args: ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface",
      ...(pix ? [] : ["--ozone-platform=x11", "--window-size=2600,1550"])],
  });
  const cdp = await navegador.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  emitir({ op, renderer, chromium: navegador.version(), node: process.version, gpu: gpu.featureStatus, carga: loadavg() });
  assert(gpu.featureStatus["2d_canvas"] === "enabled" && renderer.includes("Vulkan") && !/SwiftShader|llvmpipe/i.test(renderer));
  if (!pix) assert(gpu.featureStatus.gpu_compositing === "enabled");
  const abrir = async dpr => {
    const p = await navegador.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
    p.on("pageerror", e => console.error(e));
    await p.route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
    return p;
  };
  const importar = (p, lado) => p.evaluate(async l => { window.bancada = await import(`/${l}/pagina.mjs`); }, lado);
  const chamar = (p, metodo, ...args) => p.evaluate(([m, a]) => window.bancada[m](...a), [metodo, args]);
  const numero = chave => op[chave].split(",").map(Number);
  const quadros = Number(op.quadros), aquecer = Number(op.aquecer);
  let rodada = 0;
  for (const pista of op.pistas.split(",")) for (const bolinhas of numero("bolinhas"))
    for (const dpr of numero("dpr")) for (const modo of op.modos.split(",")) {
      const caso = { pista, bolinhas, dpr, modo, passos: Number(op.passos), sonda: !!op.sonda };
      if (pix) {
        const p = await abrir(dpr);
        try {
          await p.goto(url);
          const dados = await p.evaluate(async ({ lados, caso, cameras, quadros, parados, aquecer, relogio }) => {
            document.body.style.cssText = "margin:0;overflow:hidden";
            async function abrir(lado) {
              const iframe = document.createElement("iframe");
              iframe.src = `/${lado}/index.html`;
              iframe.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0";
              const pronto = new Promise(resolve => { iframe.onload = resolve; });
              document.body.append(iframe);
              await pronto;
              // Importar no próprio documento para que os módulos usem o seu Canvas e Testar.
              const js = iframe.contentDocument.createElement("script");
              js.type = "module";
              js.textContent = `import * as bancada from './pagina.mjs'; window.bancada = bancada;`;
              const carregado = new Promise((resolve, rejeitar) => {
                js.onerror = () => rejeitar(new Error("Módulo indisponível " + lado));
                const id = setInterval(() => {
                  if (iframe.contentWindow.bancada) { clearInterval(id); resolve(iframe.contentWindow.bancada); }
                }, 10);
                setTimeout(() => { clearInterval(id); rejeitar(new Error("Tempo para importar " + lado)); }, 10000);
              });
              iframe.contentDocument.head.append(js);
              const modulo = await carregado;
              return { lado, modulo, info: modulo.preparar(caso) };
            }
            const paginas = [];
            for (const lado of lados) paginas.push(await abrir(lado));
            const c = document.createElement("canvas");
            const ref = paginas[0].modulo.tela;
            c.width = ref.width; c.height = ref.height;
            const g = c.getContext("2d", { willReadFrequently: true });
            g.globalCompositeOperation = "copy";
            const rgba = tela => {
              g.drawImage(tela, 0, 0);
              return new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer);
            };
            function diferencas(esperado, real) {
              let dif = 0, max = 0;
              for (let j = 0; j < esperado.length; j++) {
                if (esperado[j] === real[j]) continue;
                dif++;
                for (let canal = 0; canal < 32; canal += 8) {
                  max = Math.max(max, Math.abs(((esperado[j] >>> canal) & 255) - ((real[j] >>> canal) & 255)));
                }
              }
              return { dif, max };
            }
            const referencias = [lados[0]];
            if (lados[0] !== "otimizado" && lados.includes("otimizado")) referencias.push("otimizado");
            const comparacoes = Object.fromEntries(referencias.map(l => [l, {}]));
            let tempo = 2500;
            for (const camera of cameras) {
              for (const lado of referencias) {
                comparacoes[lado][camera] = Object.fromEntries(lados.filter(l => l !== lado).map(l => [l, []]));
              }
              for (const { modulo, info } of paginas) modulo.mover(info[camera === "gesto" || camera === "pinca" ? "perto" : camera]);
              for (let i = -aquecer; i < (camera === "gesto" || camera === "pinca" ? quadros : parados); i++) {
                await new Promise(requestAnimationFrame);
                tempo += 1000 / 60;
                for (const { modulo, info } of paginas) {
                  if (!relogio && !caso.sonda) modulo.avancar();
                  modulo.quadro(camera, i, info[camera === "gesto" || camera === "pinca" ? "perto" : camera], relogio ? tempo : undefined);
                }
                if (i < 0) continue;
                const imagens = Object.fromEntries(paginas.map(({ lado, modulo }) => [lado, rgba(modulo.tela)]));
                for (const ref of referencias) for (const lado of lados) {
                  if (ref !== lado) comparacoes[ref][camera][lado].push(diferencas(imagens[ref], imagens[lado]));
                }
              }
            }
            const info = Object.fromEntries(paginas.map(p => [p.lado, { ...p.info, estadoFinal: p.modulo.estadoFisico() }]));
            return { info, comparacoes, w: c.width, h: c.height };
          }, { lados, caso, cameras: op.cameras.split(","), quadros, parados: Number(op.parados ?? quadros), aquecer, relogio: !!op.relogio });
          emitir({ ...caso, ...dados });
        } finally { await p.close(); }
      } else {
        const inicio = rodada++ % lados.length;
        for (const lado of [...lados.slice(inicio), ...lados.slice(0, inicio)]) {
          const p = await abrir(dpr);
          try {
            await p.goto(`${url}/${lado}/index.html`);
            await importar(p, lado);
            if (op.acao === "testar") {
              emitir({ ...caso, lado, teste: await chamar(p, "testar", pista, bolinhas) });
              continue;
            }
            const info = await chamar(p, "preparar", caso);
            for (const camera of op.cameras.split(",")) {
              if (op.acao === "parear") {
                const amostras = await chamar(p, "parear", camera, info[camera === "gesto" || camera === "pinca" ? "perto" : camera], quadros, aquecer);
                for (const [lado, medidas] of Object.entries(amostras)) emitir({ ...caso, lado, info, camera, amostras: medidas });
                continue;
              }
              const amostras = await chamar(p, "medir", camera, info[camera === "gesto" || camera === "pinca" ? "perto" : camera], quadros, aquecer, detalhar);
              emitir({ ...caso, lado, info, camera, amostras });
            }
          } finally { await p.close(); }
        }
      }
    }
} finally {
  await navegador?.close();
  servidor.close();
}
