import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { writeFileSync } from "node:fs";
import { homedir, loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [, perfil, candidataArg, filtro = process.env.F79_FILTRO] = process.argv.slice(2);
const base = process.env.F79_BASE || "505db40";
const candidata = candidataArg || base;
const perfis = {
  a: { taxa: 4, gpu: true },
  b: { taxa: 4, gpu: false },
  c: { taxa: 6, gpu: false },
};
assert(perfil in perfis, `Perfil desconhecido: ${perfil}`);
const { taxa, gpu } = perfis[perfil];
const raiz = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const escopo = process.env.F79_SCOPE;
const tipos = { html: "text/html", js: "text/javascript", mjs: "text/javascript",
  css: "text/css", svg: "image/svg+xml", json: "application/json", woff2: "font/woff2", png: "image/png" };
const cache = new Map();
const ler = (ref, caminho) => execFileSync("git", ["show", ref + ":" + caminho], {
  cwd: raiz, maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"],
});
const emitir = d => console.log(JSON.stringify({ modo: "editor", perfil, ...d }));

function instrumentarEditor(arquivo, texto) {
  if (arquivo === "externo.js") {
    return texto + "\nwindow.f79Ex = { aoTestar };\n";
  }
  if (arquivo === "editor.js") {
    texto = texto.replace(/function quadro\(agora = performance\.now\(\)\) \{/,
      '$&\n  const inicioF79 = performance.now();\n  console.timeStamp("f79-ed-quadroInicio");');
    texto = texto.replace(/  requestAnimationFrame\(quadro\);\n\}\n\n\/\/ O CANHÃO no editor/,
      '  console.timeStamp("f79-ed-quadroFim");\n  window.f79EdQuadro?.(agora, performance.now() - inicioF79);\n$&');
    const pontos = [
      ["reanálise", "    reanalisarRapido(daBiblioteca);"],
      ["camadas", "    const camadas = camadasDaPista"],
      ["destaques", "    const destacar = (id"],
      ["turbos", "    for (const t of p.turbos) {"],
      ["paredes", "    if (camadas) ctx.drawImage(camadas.paredes"],
      ["especiais", "    desenharSoltosSimples(ctx, p, paleta, cam.zoom, true);"],
      ["conexões", "    // As conexões:"],
      ["seleção e setas", "    if (setas.length) {"],
      ["interface", "\n  desenharBotoesDoBloco();"],
    ];
    const i = texto.indexOf("function quadro(agora");
    let q = texto.slice(i);
    for (const [etapa, linha] of pontos) {
      assert(q.includes(linha), `Gancho ausente em editor.js: ${etapa}`);
      q = q.replace(linha, `\n    console.timeStamp("f79-ed-${etapa}");\n` + linha);
    }
    texto = texto.slice(0, i) + q;
    return texto + `
window.f79Ed = {
  abrirDefinicao, paraTela, paraMundo, areaLivre, blocoEm,
  arraste: () => arraste,
};
`;
  }
  return texto;
}

const servidor = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost").pathname;
  if (url === "/") return res.setHeader("Content-Type", "text/html").end("<!doctype html><body>");
  const [, id, ...partes] = url.split("/");
  const arquivo = partes.join("/");
  if (!/^[\w./-]+$/.test(arquivo) || partes.includes("..") || id !== "base") {
    return res.writeHead(404).end();
  }
  try {
    if (!cache.has(url)) {
      let corpo = ler(candidata, arquivo);
      if (["editor.js", "externo.js"].includes(arquivo)) {
        corpo = instrumentarEditor(arquivo, corpo.toString());
      }
      cache.set(url, corpo);
    }
    res.setHeader("Content-Type", tipos[arquivo.split(".").at(-1)] ?? "application/octet-stream").end(cache.get(url));
  } catch (erro) {
    if (erro.status !== 128) console.error(erro);
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const origem = "http://127.0.0.1:" + servidor.address().port;
const launcher = fileURLToPath(new URL("chromium.sh", import.meta.url));

const dprs = (process.env.F79_ED_DPRS ?? "1").split(",").map(Number);
const cenarios = [];
for (const dpr of dprs) {
  for (const acao of ["abrir", "arrastar", "zoom", "abrir-testar", "abrir-testar-3d"]) {
    const nome = `${acao}-dpr${dpr}`;
    if (!filtro || new RegExp(filtro).test(nome)) cenarios.push({ acao, dpr, nome });
  }
}
assert(cenarios.length, "Sem cenários de editor selecionados");

async function prepararPistaGrande(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const B = await import("./blocos.js");
    const C = await import("./codigo.js");
    const n = 200;
    const largura = 14, px = 2150, py = 2050;
    const pos = i => [(i % largura - largura / 2) * px + 1000, (Math.floor(i / largura) - 7) * py];
    const tipos = ["curva", "turbo", "roleta", "bumper", "caixa", "funil3d", "canhao", "bifurcacao", "portal", "portal_saida"];
    const blocos = Array.from({ length: n }, (_, i) => {
      const tipo = i === 0 ? "comeco" : i === n - 1 ? "final" :
        i % 3 === 0 && i > 25 ? tipos[Math.floor(i / 3) % tipos.length] : "reta";
      return B.blocoNovo(B.BLOCOS[tipo] ? tipo : "reta", i + 1, ...pos(i), (i % 8) * 45);
    });
    const def = { nome: "Grande 200 mista", autor: "Bancada", tema: "classico", blocos };
    window.f79DefGrande = def;
    window.f79CodigoGrande = C.codificar(def, def.autor);
  });
}

async function rodarCenario(browser, cenario) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: cenario.dpr });
  const pagina = await context.newPage();
  const erros = [];
  pagina.on("pageerror", e => erros.push(e.message));
  try {
    await context.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await pagina.goto(origem + "/base/index.html");
    await pagina.waitForFunction(() => window.f79Ed && window.editorDeCima, undefined, { polling: 20, timeout: 15000 });
    await prepararPistaGrande(pagina);

    const cdp = await context.newCDPSession(pagina);
    if (cenario.acao !== "abrir" && !cenario.acao.startsWith("abrir-testar")) {
      await pagina.evaluate(async () => {
        window.f79Ed.abrirDefinicao(structuredClone(window.f79DefGrande));
        await new Promise(requestAnimationFrame);
        await new Promise(ok => setTimeout(ok, 250));
        await new Promise(requestAnimationFrame);
      });
    } else if (cenario.acao.startsWith("abrir-testar")) {
      await pagina.evaluate(async () => {
        window.f79Ed.abrirDefinicao(structuredClone(window.f79DefGrande));
        await new Promise(requestAnimationFrame);
        await new Promise(ok => setTimeout(ok, 250));
        await new Promise(requestAnimationFrame);
      });
    }

    await cdp.send("Emulation.setCPUThrottlingRate", { rate: taxa });
    const completo = new Promise(ok => cdp.once("Tracing.tracingComplete", ok));
    await cdp.send("Tracing.start", {
      categories: "devtools.timeline,disabled-by-default-devtools.timeline,cc,viz,benchmark,v8,disabled-by-default-v8.cpu_profiler",
      transferMode: "ReturnAsStream",
    });

    const resultado = await pagina.evaluate(async acao => {
      const $ = id => document.getElementById(id);
      const ed = window.f79Ed;
      const editor = window.editorDeCima;
      const tela = $("ed-tela");
      const quadros = [];
      const tInicio = performance.now();
      console.timeStamp("f69-coletaInicio");

      if (acao === "abrir") {
        window.f79EdQuadro = (agora, dur) => quadros.push({ agora, dur });
        const campo = document.querySelector(".ext-campo");
        campo.value = window.f79CodigoGrande;
        const botoes = [...document.querySelectorAll(".ext-abrir button")];
        botoes.at(-1).click();
        const t0 = Date.now();
        while (($("ed-construcao").hidden || quadros.length < 1) && Date.now() - t0 < 30000) {
          await new Promise(requestAnimationFrame);
        }
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        window.f79EdQuadro = null;
      } else if (acao === "arrastar") {
        const b = editor.analise.pista.blocos[103];
        editor.cam.x = b.caixa.x1;
        editor.cam.y = b.caixa.y1;
        editor.cam.zoom = 0.19;
        await new Promise(requestAnimationFrame);
        const r = tela.getBoundingClientRect(), a = ed.areaLivre();
        const naTela = (u, v) => u > a.x1 + 45 && u < a.x2 - 45 && v > a.y1 + 45 && v < a.y2 - 45;
        let peca;
        for (const bl of editor.analise.pista.blocos) {
          if (!bl.caixa || bl.tipo !== "reta") continue;
          const wx = (bl.caixa.x1 + bl.caixa.x2) / 2, wy = (bl.caixa.y1 + bl.caixa.y2) / 2;
          const [u, v] = ed.paraTela(wx, wy);
          if (naTela(u, v) && ed.blocoEm(wx, wy) === bl.id) {
            peca = { x: r.x + u, y: r.y + v };
            break;
          }
        }
        if (!peca) throw Error("Sem peça visível para arrastar");
        window.f79EdQuadro = (agora, dur) => quadros.push({ agora, dur });
        tela.dispatchEvent(new PointerEvent("pointerdown", {
          pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, bubbles: true,
          clientX: peca.x, clientY: peca.y, shiftKey: true,
        }));
        for (let k = 1; k <= 24; k++) {
          const dx = ((k % 6) - 2.5) * 14, dy = (Math.floor(k / 6) - 2) * 12;
          tela.dispatchEvent(new PointerEvent("pointermove", {
            pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, bubbles: true,
            clientX: peca.x + dx, clientY: peca.y + dy, shiftKey: true,
          }));
          await new Promise(requestAnimationFrame);
        }
        tela.dispatchEvent(new PointerEvent("pointerup", {
          pointerId: 1, pointerType: "mouse", button: 0, buttons: 0, bubbles: true,
          clientX: peca.x + 20, clientY: peca.y + 20, shiftKey: true,
        }));
        await new Promise(requestAnimationFrame);
        window.f79EdQuadro = null;
      } else if (acao === "zoom") {
        window.f79EdQuadro = (agora, dur) => quadros.push({ agora, dur });
        const r = tela.getBoundingClientRect();
        const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
        for (let k = 0; k < 24; k++) {
          const deltaY = k < 12 ? -120 : 120;
          tela.dispatchEvent(new WheelEvent("wheel", {
            bubbles: true, cancelable: true, clientX: cx, clientY: cy, deltaY,
          }));
          await new Promise(requestAnimationFrame);
        }
        await new Promise(requestAnimationFrame);
        window.f79EdQuadro = null;
      } else if (acao === "abrir-testar" || acao === "abrir-testar-3d") {
        const teste = window.testeDoEditor;
        $("teste-quantas").value = 1000;
        $("ed-testar").click();
        const inicio = Date.now();
        while ($("teste-externo").hidden) {
          if (Date.now() - inicio > 30000) throw Error("Erro ao abrir Testar (teste-externo oculto)");
          await new Promise(ok => setTimeout(ok, 5));
        }
        if (acao === "abrir-testar-3d") {
          document.querySelector('#teste-barra [data-modo="3d"]')?.click();
        }
        while (!teste.sim || $("teste-largar").disabled) {
          if (teste.erro || Date.now() - inicio > 60000) throw Error("Erro ao abrir Testar");
          await new Promise(ok => setTimeout(ok, 10));
        }
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
      }

      console.timeStamp("f69-coletaFim");
      const ms = performance.now() - tInicio;
      return { ms, nQuadros: quadros.length, quadros };
    }, cenario.acao);

    await cdp.send("Tracing.end");
    const { stream } = await completo;
    const pedacos = [];
    while (true) {
      const p = await cdp.send("IO.read", { handle: stream });
      pedacos.push(Buffer.from(p.data, p.base64Encoded ? "base64" : "utf8"));
      if (p.eof) break;
    }
    await cdp.send("IO.close", { handle: stream });
    const traceDir = process.env.F79_TRACE_DIR || process.env.TMPDIR;
    writeFileSync(join(traceDir, `trace-ed-${perfil}-${cenario.nome}.json`), Buffer.concat(pedacos));
    assert.deepEqual(erros, []);
    emitir({ tipo: "tomada", cenario, carga: loadavg()[0], ...resultado });
  } finally {
    await context.close();
  }
}

let browser;
try {
  const args = gpu
    ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
    : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
  args.push("--ozone-platform=x11", "--window-size=1366,800");
  browser = await chromium.launch({ executablePath: launcher, headless: false, args });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu: info } = await cdp.send("SystemInfo.getInfo");
  const canvas = info.featureStatus["2d_canvas"], raster = info.featureStatus.rasterization;
  const renderer = info.auxAttributes.glRenderer;
  const esperado = gpu ? "enabled" : "disabled_software";
  assert.equal(canvas, esperado);
  assert.equal(raster, esperado);
  assert.match(renderer, gpu ? /NVIDIA/i : /SwiftShader/i);
  emitir({ tipo: "ambiente", taxa, canvas, raster, renderer, base, candidata,
    cpus: process.env.F79_CPUS, cpuNode: 28, chromium: browser.version(), node: process.version });
  for (const cenario of cenarios) await rodarCenario(browser, cenario);
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
