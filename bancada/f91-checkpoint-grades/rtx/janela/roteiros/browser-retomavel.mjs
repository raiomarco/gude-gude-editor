import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createServer} from "node:http";
import {homedir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {conferirPerfil, flagsRTX, flagsSwiftShader} from "./perfil.mjs";
import {relogio} from "../refs/bancada/rodada-v2.9/pagina.mjs";

const {chromium} = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const catalogo = JSON.parse(readFileSync(new URL("../pistas.json", import.meta.url)));
const perfil = process.env.GUDE_RTX4_PERFIL;
assert(["a", "b"].includes(perfil));
const registrar = d => console.log(JSON.stringify({perfil, ...d}));
const historia = process.env.F91_HISTORICO
  ? readFileSync(process.env.F91_HISTORICO, "utf8").split("\n").filter(Boolean).map(JSON.parse)
  : [];
function criterio(id) { return id === "cima1" ? 7 : 3; }
function primeiraFalta(base, id) {
  const feitas = historia.filter(r => r.tipo === "tempo" && r.base === base && r.id === id);
  for (let par = 0; par < criterio(id); par++) {
    if (new Set(feitas.filter(r => r.par === par).map(r => r.lado)).size !== 3) return par;
  }
  return criterio(id);
}
const tipos = {js:"text/javascript",mjs:"text/javascript",html:"text/html",css:"text/css",svg:"image/svg+xml",woff2:"font/woff2"};
const cache = new Map();
const servidor = createServer((req, res) => {
  try {
    const [, lado, ...partes] = new URL(req.url, "http://localhost").pathname.split("/");
    assert(/^[abcd]$/.test(lado) && !partes.includes("..") && partes.every(p => /^[\w.-]+$/.test(p)));
    const nome = partes.join("/");
    const id = lado + "/" + nome;
    if (!cache.has(id)) {
      let fonte = readFileSync(nome === "f91.mjs" ? new URL("pagina.mjs", import.meta.url) : new URL("../fontes/" + id, import.meta.url));
      if (nome === "externo.js") {
        fonte = fonte.toString();
        assert.match(fonte, /\$\("teste-tempo"\)\.textContent/);
        assert(fonte.includes("function quadro(agora) {"));
        fonte = fonte.replace(/^( +)\$\("teste-tempo"\)\.textContent = .+;$/m, "$&\n$1window.f91Quadro?.(sim);")
          .replace('function quadro(agora) {', '$&\n  if (window.f91Suspenso) { window.f91Retomar = () => requestAnimationFrame(quadro); return; }') +
          "\nwindow.f91 = { aoTestar, bandeiraNoTeste };";
      }
      cache.set(id, fonte);
    }
    res.setHeader("Content-Type", tipos[nome.split(".").at(-1)] ?? "application/octet-stream").end(cache.get(id));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const url = "http://127.0.0.1:" + servidor.address().port;

let browser, cdpPerfil;
async function preparar(dir, def, lado, id) {
  const page = await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
  const erros = [];
  page.on("pageerror", e => erros.push(e.message));
  page.on("console", m => {
    if (m.type() === "error" && /TESTE|WebGL/.test(m.text())) erros.push(m.text());
    if (m.text().startsWith("F91-MARCA ")) registrar({tipo:"gesto", id, dir, lado, ...JSON.parse(m.text().slice(10))});
  });
  await page.context().route("**/*", r => r.request().url().startsWith(url + "/") ? r.continue() : r.abort());
  await page.addInitScript(relogio, {instalarRAF:false});
  await page.addInitScript(() => { Math.random = () => 0.125; });
  await page.goto(url + "/" + dir + "/index.html", {waitUntil:"commit"});
  await page.waitForFunction(() => Boolean(window.f91 && window.testeDoEditor), undefined, {polling:25, timeout:25000});
  registrar({tipo:"preparo", dir, lado, id});
  const zoom = await page.evaluate(async def => {
    await document.fonts.ready;
    const programa = await import("./f91.mjs");
    await programa.abrir({def, modo:"simples", worker:false});
    window.f91Programa = programa;
    const zoom = await programa.aquecerCamera();
    await programa.suspender();
    return zoom;
  }, def);
  const cdp = await page.context().newCDPSession(page);
  assert.deepEqual(erros, []);
  registrar({tipo:"pronto", dir, lado, id, zoom});
  return {page, cdp, erros, zoom};
}
try {
  const opcoes = perfil === "a" ? flagsRTX : flagsSwiftShader;
  browser = await chromium.launch({executablePath:fileURLToPath(new URL("chromium.sh", import.meta.url)), headless:false,
    args:["--ozone-platform=x11", "--window-size=1366,800", "--no-proxy-server", ...opcoes]});
  const inicial = await browser.newPage();
  cdpPerfil = await browser.newBrowserCDPSession();
  registrar({tipo:"ambiente", chromium:browser.version(), cpuMedicao:4, cpuPreparo:1, ...await conferirPerfil(cdpPerfil, perfil)});
  await inicial.close();
  for (const [base, candidata] of [["a","b"],["c","d"]]) {
    for (const {id, def} of catalogo.filter(x => /^(cima1|cima4|tudo-caro)$/.test(x.id))) {
      const de = primeiraFalta(base, id);
      if (de >= criterio(id)) continue;
      const paginas = {};
      try {
        for (const lado of ["a","b","aa"]) paginas[lado] = await preparar(lado === "b" ? candidata : base, def, lado, id);
        const adjacente = id !== "cima1";
        let controleAnterior = historia.find(r => r.tipo === "tempo" && r.base === base && r.id === id &&
          r.par === de - 1 && r.lado === "aa")?.dados;
        for (let par = de; par < criterio(id); par++) {
          const ordem = adjacente ? ["a","b","aa"] : par % 2 ? ["aa","b","a"] : ["a","b","aa"];
          for (const lado of ordem) {
            if (adjacente && lado === "a" && controleAnterior) {
              registrar({tipo:"tempo", base,candidata,id,worker:false,par,ordem,lado,
                controleDoParAnterior:par - 1, dados:controleAnterior});
              continue;
            }
            const origem = adjacente && lado === "aa" && par % 2 ? "a" : lado;
            const {page, cdp, erros, zoom} = paginas[origem];
            await page.bringToFront();
            await conferirPerfil(cdpPerfil, perfil);
            registrar({tipo:"inicio", base,candidata,id,par,lado,zoom});
            await cdp.send("Emulation.setCPUThrottlingRate", {rate:4});
            let limite;
            const prazo = new Promise((_, rejeitar) => {
              limite = setTimeout(() => rejeitar(Error(`Prazo do quadro: ${perfil}/${base}/${id}/${par}/${lado}`)), 120000);
            });
            const medir = page.evaluate(async ({aquecer, amostras}) => {
              const programa = window.f91Programa;
              programa.retomar();
              try { return await programa.tempos({amostras, aquecer}); }
              finally { await programa.suspender(); }
            }, {aquecer:par === 0 && id === "cima1" ? 2 : 0, amostras:id === "cima1" ? 5 : 1});
            const dados = await Promise.race([medir, prazo]).finally(() => clearTimeout(limite));
            await cdp.send("Emulation.setCPUThrottlingRate", {rate:1});
            assert.deepEqual(erros, []);
            registrar({tipo:"tempo", base,candidata,id,worker:false,par,ordem,lado,origem,dados});
            if (lado === "aa") controleAnterior = dados;
          }
        }
      } finally {
        for (const {page} of Object.values(paginas)) await page.close();
      }
    }
  }
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
