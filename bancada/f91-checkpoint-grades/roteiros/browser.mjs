import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createServer} from "node:http";
import {homedir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {abrirPerfilSoftware, conferirPerfilSoftware} from "./gpu.mjs";
import {relogio} from "../refs/bancada/rodada-v2.9/pagina.mjs";

const {chromium} = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const catalogo = JSON.parse(readFileSync(new URL("../pistas.json", import.meta.url)));
const [modo, filtro = "cima1|cima4|tudo-caro", dprs = "1,2"] = process.argv.slice(2);
assert(["pixels","tempos"].includes(modo));
const idDePixel = (base,id,{dpr,custo,modo,worker}) => [base,id,dpr,custo,modo,worker].join("/");
const confirmados = new Set();
if (modo === "pixels" && process.env.F91_RETOMAR === "1") {
  const anterior = readFileSync(new URL("../logs/pixels.jsonl", import.meta.url), "utf8");
  for (const linha of anterior.trim().split("\n").filter(Boolean)) {
    const registro = JSON.parse(linha);
    if (registro.tipo !== "pixels") continue;
    assert.deepEqual(registro.a.dados, registro.aa.dados);
    assert.deepEqual(registro.a.dados, registro.b.dados);
    confirmados.add(idDePixel(registro.base, registro.id, registro));
  }
}
const tipos = {js:"text/javascript",mjs:"text/javascript",html:"text/html",css:"text/css",svg:"image/svg+xml",woff2:"font/woff2"};
function instrumentar(nome, fonte) {
  if (process.env.F91_REDE) {
    if (nome === "bolinhas.js") {
      fonte = fonte.replace('const g = c.getContext("2d"), r = TAMANHO_DO_ADESIVO / 2;', 'console.info("F91 antes de criar o Canvas do adesivo"); $& console.info("F91 Canvas do adesivo criado");');
      fonte = fonte.replace('g.beginPath(); g.arc(r, r, r - 1, 0, Math.PI * 2); g.fill();', 'console.info("F91 antes de pintar o adesivo"); $& console.info("F91 adesivo pintado");');
    }
    fonte = 'console.info("F91 módulo ' + nome + '");\n' + fonte;
    if (nome === "editor.js" || nome === "externo.js") {
      fonte = fonte.replace(/^(const (?:tela = .+?, ctx = |ctx = )tela.getContext\("2d"\);)$/m,
        'console.info("F91 antes do Canvas ' + nome + '");\n$1\nconsole.info("F91 depois do Canvas ' + nome + '");');
    }
  }
  if (nome === "externo.js") {
    fonte = fonte.replace(/^( +)\$\("teste-tempo"\)\.textContent = .+;$/m,
      "$&\n$1window.f91Quadro?.(sim);");
    if (modo === "pixels") {
      fonte = fonte.replace(/^function desenharSimples\(sim, fracao, dpr, agora(, cam = teste.cam)?\) \{/m,
        (_, cam) => _ + "\n  window.f91CapturarCamera(" + (cam ? "cam" : "teste.cam") + ");");
    }
    return fonte + "\nwindow.f91 = { aoTestar, bandeiraNoTeste };";
  }
  if (modo === "pixels" && nome === "desenho.js") return fonte.replace(
    /^export function desenharQuadro\(d, ctx, cam, .+\) \{/m,
    "$&\n  if (ctx.canvas.id === 'teste-tela') window.f91CapturarCamera(cam);");
  if (modo === "pixels" && nome === "blocos.js") return fonte.replace(
    "pista.msDosEncontros = encontros ? performance.now() - t0 : 0;",
    "pista.msDosEncontros = encontros ? (window.r5Custo ?? performance.now() - t0) : 0;");
  return fonte;
}
const servidor = createServer((req, res) => {
  try {
    if (process.env.F91_REDE) console.error("HTTP", req.url);
    const [, dir, ...partes] = new URL(req.url, "http://localhost").pathname.split("/");
    assert(/^[abcd]$/.test(dir) && !partes.includes("..") && partes.every(p => /^[\w.-]+$/.test(p)));
    const nome = partes.join("/");
    const referente = nome === "f91.mjs" ? new URL("pagina.mjs", import.meta.url) : new URL("../" + dir + "/" + nome, import.meta.url);
    let conteudo = readFileSync(referente);
    if (nome.endsWith(".js")) conteudo = instrumentar(nome, conteudo.toString());
    res.setHeader("Content-Type", tipos[nome.split(".").at(-1)] ?? "application/octet-stream").end(conteudo);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const url = "http://127.0.0.1:" + servidor.address().port;
const log = objeto => console.log(JSON.stringify(objeto));
let browser, paginaDoPerfil, cdpPerfil;
const swiftshader = process.env.F91_GL === "swiftshader";
async function renderer() {
  if (!cdpPerfil) return conferirPerfilSoftware(paginaDoPerfil, swiftshader);
  const {gpu} = await cdpPerfil.send("SystemInfo.getInfo");
  const rotulo = gpu.auxAttributes.glRenderer;
  assert.equal(rotulo, "Disabled");
  const {"2d_canvas":canvas, rasterization:raster, gpu_compositing:composicao} = gpu.featureStatus;
  assert.equal(canvas, "disabled_software");
  assert.equal(raster, "disabled_software");
  assert.equal(composicao, "disabled_software");
  return {renderer:rotulo, canvas, raster, composicao};
}
async function tomar(dir, def, opcao) {
  const perfil = await renderer();
  log({tipo:"renderer-tomada", dir, pista:def.nome, ...opcao, ...perfil});
  const page = await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:opcao.dpr});
  const erros = [];
  if (process.env.F91_REDE) {
    page.on("response", r => console.error("RESPOSTA", r.status(), r.url()));
    page.on("requestfailed", r => console.error("FALHA", r.failure()?.errorText, new URL(r.url()).pathname));
    page.on("domcontentloaded", () => console.error("DOM carregado"));
  }
  page.on("pageerror", e => { erros.push(e.message); if (process.env.F91_REDE) console.error("PÁGINA", e.message); });
  page.on("console", m => { if (process.env.F91_REDE && m.text().startsWith("F91 ")) console.error(m.text()); if (m.type() === "error" && /TESTE|WebGL/.test(m.text())) erros.push(m.text()); });
  try {
    page.setDefaultTimeout(20000);
    await page.context().route("**/*", r => {
      const endereco = r.request().url();
      const local = endereco.startsWith(url + "/");
      if (process.env.F91_REDE) console.error("ROTA", local ? endereco : new URL(endereco).origin);
      return local ? r.continue() : r.abort();
    });
    await page.addInitScript(relogio, {custo:opcao.custo, instalarRAF:modo === "pixels"});
    if (modo === "tempos") {
      const session = await page.context().newCDPSession(page);
      await session.send("Emulation.setCPUThrottlingRate", {rate:4});
    }
    await page.goto(url + "/" + dir + "/index.html" + (opcao.worker ? "?worker=1" : ""), {waitUntil:"commit"});
    if (process.env.F91_REDE) console.error("Navegação confirmada");
    await page.waitForFunction(() => Boolean(window.f91 && window.testeDoEditor), undefined, {polling:20,timeout:20000});
    if (process.env.F91_REDE) console.error("Módulo do Testar disponível");
    const dados = await page.evaluate(async ({def, opcao, modo}) => {
      await document.fonts.ready;
      window.f91CapturarCamera = ({x,y,zoom}) => { window.f91Camera = [x,y,zoom]; };
      const {pixels, tempos} = await import("./f91.mjs");
      return (modo === "pixels" ? pixels : tempos)({def, ...opcao});
    }, {def, opcao, modo});
    assert.deepEqual(erros, []);
    return {perfil, dados};
  } finally {
    await page.close();
  }
}
let ganhosConfirmados = true;
const mediana = a => [...a].sort((a,b) => a-b)[Math.floor(a.length/2)];
try {
  const headless = modo === "pixels" && process.env.F91_HEADLESS === "1";
  const gl = swiftshader
    ? ["--enable-gpu","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
    : ["--disable-gpu","--use-gl=disabled","--disable-gpu-compositing","--disable-webgl","--disable-software-rasterizer"];
  browser = await chromium.launch({executablePath:fileURLToPath(new URL("chromium.sh", import.meta.url)), headless,
    args:[headless ? "--ozone-platform=headless" : "--ozone-platform=x11","--window-size=1366,800",...gl,
      ...(process.env.F91_CPU_ESTRITA ? ["--disable-zero-copy","--disable-native-gpu-memory-buffers"] : []),
      "--no-proxy-server","--disable-accelerated-video-decode","--disable-accelerated-2d-canvas","--disable-gpu-rasterization"]});
  if (headless) {
    const inicial = await browser.newPage();
    await inicial.goto("about:blank");
    cdpPerfil = await browser.newBrowserCDPSession();
    await renderer();
    await inicial.close();
  } else paginaDoPerfil = await abrirPerfilSoftware(browser, swiftshader);
  log({tipo:"ambiente", modo, headless, chromium:browser.version(), cpu:modo === "tempos" ? 4 : 1, ...await renderer()});
  for (const [base, candidata] of [["a","b"],["c","d"]]) {
    for (const {id, def} of catalogo.filter(x => new RegExp("^(?:" + filtro + ")$").test(x.id))) {
      if (modo === "pixels") {
        const pistaGrande = id !== "cima1";
        for (const dpr of dprs.split(",").map(Number)) for (const custo of pistaGrande ? [dpr === 1 ? 2 : 9] : [2,9]) {
          const fimDaPista = pistaGrande && !(base === "a" && id === "cima4" && dpr === 1);
          for (const visual of pistaGrande ? ["3d"] : ["3d","simples"]) for (const worker of base === "a" ? [false] : [false,true]) {
            const opcao = {dpr,custo,modo:visual,worker,fimDaPista};
            if (confirmados.has(idDePixel(base,id,opcao))) continue;
            const [a, aa, b] = process.env.F91_PIXELS_PARALELO === "1"
              ? await Promise.all([tomar(base,def,opcao), tomar(base,def,opcao), tomar(candidata,def,opcao)])
              : [await tomar(base,def,opcao), await tomar(base,def,opcao), await tomar(candidata,def,opcao)];
            log({tipo:"pixels",base,candidata,id,...opcao,a,aa,b});
            assert.deepEqual(a.dados, aa.dados, "Controle de imagem A/A divergente");
            assert.deepEqual(a.dados, b.dados, "Imagem, câmera ou estado divergente");
          }
        }
      } else {
        const pares = [];
        for (let par = 0; par < Number(process.env.F91_PARES ?? 5); par++) {
          const ordem = par % 2 ? ["aa","b","a"] : ["a","b","aa"];
          const tomadas = {};
          for (const lado of ordem) tomadas[lado] = await tomar(lado === "b" ? candidata : base, def, {dpr:1,amostras:Number(process.env.F91_AMOSTRAS ?? 3)});
          log({tipo:"tempo", base,candidata,id,par,ordem,...tomadas});
          const [a,b,aa] = ["a","b","aa"].map(lado => mediana(tomadas[lado].dados.map(m => m.quadro)));
          pares.push({base:a,candidata:b,ganho:a-b,aa:Math.abs(a-aa)});
        }
        const resumo = Object.fromEntries(["base","candidata","ganho","aa"].map(k => [k, mediana(pares.map(p => p[k]))]));
        const acimaAA = resumo.ganho > resumo.aa && pares.filter(p => p.ganho > p.aa).length > pares.length/2;
        ganhosConfirmados &&= acimaAA;
        log({tipo:"resumo", comparacao:base+candidata,id,pares,resumo,acimaAA});
      }
    }
  }
  if (!ganhosConfirmados) process.exitCode = 3;
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
